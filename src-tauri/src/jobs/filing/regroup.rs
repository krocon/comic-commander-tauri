//! Series folders into another order (design 022): a plan of whole folders, old → new
//! ([`crate::filing::layout::regroup`]), and carrying it out – or taking the last run back
//! ([`crate::filing::journal`]) by the same rules.
//!
//! What may happen to a folder: it is **renamed**, with everything in it, to a place where
//! nothing is – never copied, never put together with another one, never deleted. Right before,
//! each is looked at again. Letter folders are made one by one, those left empty go
//! ([`crate::filing::empty`]).

use super::*;
use crate::filing::journal::{Journal, Kind, Writer};
use crate::filing::layout::regroup::{Disk, Move};
use std::cell::{Cell, RefCell};

/// Folders of one plan.
pub const MAX_FOLDERS: usize = 100_000;

/// A part of the library that can be chosen.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegroupArea {
    pub id: String,
    /// The top folder.
    pub name: String,
    pub shape: Shape,
    pub books: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegroupFolder {
    pub id: String,
    /// For display only, like `to`.
    pub from: String,
    pub to: String,
    pub books: usize,
    /// Something is at `to`, or on the way there: it stays.
    pub taken: bool,
}

/// The run that can be taken back.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LastRun {
    pub folders: usize,
    /// The top folder; empty: all of the category.
    pub area: String,
    pub shape: Shape,
    pub started_ms: i64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegroupPlan {
    /// The top folders with an order of their own; none: the category is one order.
    pub areas: Vec<RegroupArea>,
    /// The chosen one; `null`: all.
    pub area: Option<String>,
    /// The order wanted; `null`: only the order that is there was looked at.
    pub shape: Option<Shape>,
    /// The folders go back to where the last run took them from.
    pub undo: bool,
    pub folders: Vec<RegroupFolder>,
    /// Folders that lie right already.
    pub there: usize,
    /// Books beside the folders, folders that are none of a series and the books in them: all
    /// of it stays.
    pub loose: usize,
    pub others: usize,
    pub other_books: usize,
    pub last: Option<LastRun>,
}

/// What the plan is asked for.
pub struct Ask<'a> {
    pub id: &'a str,
    pub category_id: &'a str,
    /// Id of an area; one that is not there (any more) counts as nothing asked.
    pub area: Option<&'a str>,
    pub shape: Option<Shape>,
    pub undo: bool,
}

fn id_of(path: &Path) -> String {
    scan::book_id(&path.to_string_lossy())
}

/// Something is there – or nobody can say so for certain: a share that does not answer has no
/// free places.
fn is_there(path: &Path) -> bool {
    !matches!(fs::symlink_metadata(path), Err(e) if e.kind() == std::io::ErrorKind::NotFound)
}

impl Setting<'_> {
    /// A folder of the configuration is `dir` or lies in it: the import folder, the duplicates
    /// folder, a category.
    fn holds_one_of_the_configuration(&self, dir: &Path) -> bool {
        let known = [self.imports, self.duplicates].into_iter().flatten();
        let named = self.keep.iter().chain(&self.aside).map(PathBuf::as_path);
        known.chain(named).any(|k| k.starts_with(dir))
    }
}

/// The library as it lies there, for [`Layout::regroup`].
struct OnDisk<'a> {
    setting: &'a Setting<'a>,
    progress: &'a Progress<'a>,
    seen: Cell<usize>,
    /// Letter folders that lead into one set aside, asked once each.
    aside: RefCell<HashMap<Vec<String>, bool>>,
    /// Empty folders, which are gone before anything moves.
    empty: HashSet<PathBuf>,
}

impl OnDisk<'_> {
    fn path(&self, folders: &[String]) -> PathBuf {
        self.setting.base.join(folders.iter().collect::<PathBuf>())
    }
}

impl Disk for OnDisk<'_> {
    fn exists(&self, folders: &[String]) -> bool {
        // cancelled: whatever is said, nobody hears it
        if self.progress.control.cancelled() {
            return true;
        }
        self.seen.set(self.seen.get() + 1);
        self.progress
            .tell(Step::Planning, self.seen.get(), 0, None, false);
        let path = self.path(folders);
        let goes = |p: &Path| p.starts_with(self.setting.base) && self.empty.contains(p);
        is_there(&path) && !path.ancestors().any(goes)
    }

    fn aside(&self, folders: &[String]) -> bool {
        let Some((_, above)) = folders.split_last() else {
            return true;
        };
        let known = self.aside.borrow().get(above).copied();
        let leads_there = known.unwrap_or_else(|| {
            let is = self.setting.is_aside(above.iter().map(String::as_str));
            self.aside.borrow_mut().insert(above.to_vec(), is);
            is
        });
        // the folder itself is not there: only the configuration can know it
        leads_there
            || self
                .setting
                .holds_one_of_the_configuration(&self.path(folders))
    }

    fn stays(&self, folders: &[String]) -> bool {
        self.setting
            .holds_one_of_the_configuration(&self.path(folders))
    }
}

/// How many books of the sorted `paths` lie below `dir`.
fn books_below(paths: &[&str], dir: &Path) -> usize {
    let from = format!("{}{}", dir.to_string_lossy(), std::path::MAIN_SEPARATOR);
    let start = paths.partition_point(|p| *p < from.as_str());
    paths[start..].partition_point(|p| p.starts_with(&from))
}

/// Makes a plan (blocking); changes nothing. `library`: the books as listed, `last`: the run
/// that can be taken back.
pub fn plan(
    ask: &Ask<'_>,
    setting: &Setting<'_>,
    library: &[BookEntry],
    last: Option<&Journal>,
    control: &Control,
    sink: &(dyn Fn(FilingEvent) + Sync),
) -> Result<Prepared, FsError> {
    let progress = Progress::new(control, sink);
    progress.tell(Step::Listing, 0, 0, None, true);
    let mut plan = Plan::new(ask.id, ask.category_id, Source::Regroup, setting);
    let places = places(setting.base, library);
    let layout = Layout::learn(&places);
    plan.set_branches(&layout);
    let mut books: HashMap<&str, usize> = HashMap::new();
    for p in &places {
        *books.entry(p.folders.first().unwrap_or(&"")).or_default() += 1;
    }
    let tops = layout.branches.iter().filter(|b| !b.folder.is_empty());
    let areas: Vec<RegroupArea> = tops
        .map(|b| RegroupArea {
            id: id_of(&setting.base.join(&b.folder)),
            name: b.folder.clone(),
            shape: b.shape,
            books: books.get(b.folder.as_str()).copied().unwrap_or(0),
        })
        .collect();
    let area = areas.iter().position(|a| Some(a.id.as_str()) == ask.area);
    let shape = ask
        .shape
        .filter(|_| !ask.undo && (ask.area.is_none() || area.is_some()));
    // only where something is put in order, and never when that is taken back
    let folders = if shape.is_some() {
        let top = area.map_or(setting.base.to_path_buf(), |a| {
            setting.base.join(&areas[a].name)
        });
        empty_folders(&top, setting, &mut plan, &progress)?
    } else {
        Vec::new()
    };
    let on_disk = OnDisk {
        setting,
        progress: &progress,
        seen: Cell::default(),
        aside: RefCell::default(),
        empty: folders.iter().cloned().collect(),
    };
    // a last run nothing of which is where it was put has nothing to be taken back
    let last = last
        .filter(|j| j.head.kind == Kind::Folders)
        .filter(|j| j.steps.iter().any(|s| is_there(&on_disk.path(&s.to))));
    let mut out = RegroupPlan {
        area: area.map(|a| areas[a].id.clone()),
        shape,
        undo: ask.undo,
        last: last.map(|j| LastRun {
            folders: j.steps.len(),
            area: j.head.area.clone(),
            shape: j.head.shape,
            started_ms: j.head.started_ms,
        }),
        areas,
        ..RegroupPlan::default()
    };
    progress.tell(Step::Planning, 0, 0, None, true);
    let mut moves = Vec::new();
    if let Some(shape) = out.shape {
        // areas are the branches: both have the same places, or there is one without a folder
        let found = layout.regroup(&places, area, shape, &on_disk);
        out.there = found.there;
        (out.loose, out.others) = (found.loose, found.others);
        out.other_books = found.other_books;
        moves = found.moves;
    } else if let Some(journal) = last.filter(|_| ask.undo) {
        moves = back(journal, library, &on_disk);
    }
    if control.cancelled() {
        return Err(cancelled());
    }
    plan.more = moves.len().saturating_sub(MAX_FOLDERS);
    moves.truncate(MAX_FOLDERS);
    let mut steps = Vec::with_capacity(moves.len());
    for m in moves {
        out.folders.push(RegroupFolder {
            id: id_of(&on_disk.path(&m.from)),
            from: m.from.join("/"),
            to: m.to.join("/"),
            books: m.books,
            taken: m.taken,
        });
        steps.push(Moved {
            from: m.from,
            to: m.to,
        });
    }
    plan.regroup = Some(out);
    Ok(Prepared {
        folders,
        steps,
        ..Prepared::new(plan, setting)
    })
}

/// The last run backwards. What is not where the run put it is left out: it was put back, moved
/// on or removed since.
fn back(journal: &Journal, library: &[BookEntry], disk: &OnDisk<'_>) -> Vec<Move> {
    let mut paths: Vec<&str> = library.iter().map(|b| b.path.as_str()).collect();
    paths.sort_unstable();
    let mut seen: HashSet<&[String]> = HashSet::new();
    let steps = journal.steps.iter().rev();
    steps
        .filter(|s| seen.insert(&s.to) && disk.exists(&s.to) && !disk.stays(&s.to))
        .map(|s| Move {
            from: s.to.clone(),
            to: s.from.clone(),
            books: books_below(&paths, &disk.path(&s.to)),
            taken: disk.exists(&s.from) || disk.aside(&s.from),
        })
        .collect()
}

/// The folders of the orders by their place in the plan.
pub(super) fn check(prepared: &Prepared, orders: &Orders) -> Result<Vec<usize>, FsError> {
    let Some(plan) = &prepared.plan.regroup else {
        return if orders.folders.is_empty() {
            Ok(Vec::new())
        } else {
            Err(refused("this plan moves no folders"))
        };
    };
    if !orders.file.is_empty() || !orders.groups.is_empty() {
        return Err(refused("this plan moves folders only"));
    }
    let known: HashMap<&str, usize> = plan
        .folders
        .iter()
        .enumerate()
        .map(|(i, f)| (f.id.as_str(), i))
        .collect();
    let mut chosen = Vec::with_capacity(orders.folders.len().min(plan.folders.len()));
    for id in &orders.folders {
        let i = known
            .get(id.as_str())
            .ok_or_else(|| FsError::new(FsErrorCode::UnknownBook, "not in the plan", None))?;
        if plan.folders[*i].taken {
            return Err(refused("the place is taken"));
        }
        chosen.push(*i);
        if chosen.len() > plan.folders.len() {
            break;
        }
    }
    // in the order of the plan, whatever the order of the request
    chosen.sort_unstable();
    if chosen.windows(2).any(|w| w[0] == w[1]) {
        return Err(refused("a folder is named twice"));
    }
    Ok(chosen)
}

/// Looks at one folder again and moves it; `Ok(true)`: only a part of it went.
fn carry_out(
    step: &Moved,
    setting: &Setting<'_>,
    journal: &mut Option<&mut Writer>,
) -> Result<bool, Refusal> {
    let rel: PathBuf = step.to.iter().collect();
    let from = setting.base.join(step.from.iter().collect::<PathBuf>());
    let to = setting.base.join(&rel);
    let no = |code: FsErrorCode| Err(Refusal::This(code));
    match fs::symlink_metadata(&from) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return no(FsErrorCode::NotFound),
        Ok(meta) if meta.is_dir() => {}
        _ => return no(FsErrorCode::MoveFailed),
    }
    // a link on the way leads to other folders than the ones of the plan
    if below(setting.base, &from).is_none()
        || !(setting.allowed)(&from)
        || scan::is_marked(&from)
        || setting.holds_one_of_the_configuration(&from)
        || setting.holds_one_of_the_configuration(&to)
        || setting.is_aside(step.to.iter().map(String::as_str))
    {
        return no(FsErrorCode::MoveFailed);
    }
    if is_there(&to) {
        return no(FsErrorCode::AlreadyExists);
    }
    if let Some(journal) = journal {
        write_down(journal, step)?;
    }
    // an error, and yet it is there – where nothing was a moment ago: a part of it went, see below
    if let Err(e) = move_dir::carry_folder(setting.base, &rel, &from)
        && (e.code == FsErrorCode::AlreadyExists || !is_there(&to))
    {
        if let Some(journal) = journal {
            journal.did_not();
        }
        return no(e.code);
    }
    Ok(is_there(&from) && !move_dir::carry_rest(&from, &to))
}

/// The letter folders above `step.from` that its new place does not share, deepest first, and
/// the folder above them, which stays.
fn left_behind(step: &Moved) -> (&[String], &[String]) {
    let above = &step.from[..step.from.len().saturating_sub(1)];
    let shared = above
        .iter()
        .zip(&step.to)
        .take_while(|(a, b)| a == b)
        .count();
    (above, &above[..shared])
}

/// Carries out checked orders (blocking); the last event is `done` or `failed`. `moved` is told
/// every folder that moved – `true`: only a part of it did. `journal`: where it is written down;
/// `None`: the plan takes the last run back.
pub fn apply(
    prepared: &Prepared,
    checked: &Checked,
    setting: &Setting<'_>,
    mut journal: Option<&mut Writer>,
    moved: &mut dyn FnMut(&Moved, bool),
    control: &Control,
    sink: &(dyn Fn(FilingEvent) + Sync),
) {
    let shown = prepared.plan.regroup.as_ref().map(|r| &r.folders);
    let (Some(shown), true) = (shown, prepared.base == setting.base) else {
        return sink(FilingEvent::Failed {
            error: FsError::new(FsErrorCode::PlanExpired, "another folder", None),
        });
    };
    let progress = Progress::new(control, sink);
    let empties = &prepared.folders;
    let total = empties.len() + checked.folders.len();
    let (mut filed, mut skipped, mut failed) = (Vec::new(), Vec::new(), None);
    let mut letters: HashSet<(&[String], &[String])> = HashSet::new();
    progress.tell(Step::Filing, 0, total, None, true);
    let on = |done| {
        go_on(control, &|| {
            progress.tell(Step::Filing, done, total, None, true)
        })
    };
    // before the others: one of them may get a folder of that name (design 023 E10)
    let (mut folders_removed, mut folders_left) = (0, 0);
    for (done, dir) in empties.iter().enumerate() {
        if !on(done) {
            break;
        }
        match empty::remove(dir, &setting.keep) {
            Ok(0) | Err(_) => folders_left += 1,
            Ok(n) => folders_removed += n,
        }
        progress.tell(Step::Filing, done + 1, total, None, false);
    }
    for (done, &i) in checked.folders.iter().enumerate() {
        let done = empties.len() + done;
        if !on(done) {
            break;
        }
        let (step, id) = (&prepared.steps[i], &shown[i].id);
        progress.tell(Step::Filing, done, total, Some(&shown[i].from), false);
        let mut skip = |code| {
            skipped.push(Skipped {
                book_id: id.clone(),
                code,
            });
        };
        match carry_out(step, setting, &mut journal) {
            Ok(partly) => {
                moved(step, partly);
                letters.insert(left_behind(step));
                if partly {
                    skip(FsErrorCode::MovedPartly);
                } else {
                    filed.push(id.clone());
                }
            }
            Err(Refusal::This(code)) => skip(code),
            Err(Refusal::Journal(error)) => {
                failed = Some(error);
                break;
            }
        }
    }
    let mut letters: Vec<_> = letters.into_iter().collect();
    letters.sort_by_key(|(dir, _)| std::cmp::Reverse(dir.len()));
    let path = |folders: &[String]| setting.base.join(folders.iter().collect::<PathBuf>());
    folders_removed += letters
        .into_iter()
        .map(|(dir, stays)| empty::remove_up(&path(stays), &path(dir), &setting.keep))
        .sum::<usize>();
    if let Some(error) = failed {
        return sink(FilingEvent::Failed { error });
    }
    let cancelled = control.cancelled();
    if let Some(journal) = journal.filter(|_| !cancelled) {
        journal.end();
    }
    progress.tell(Step::Filing, empties.len() + filed.len(), total, None, true);
    sink(FilingEvent::Done {
        filed,
        replaced: Vec::new(),
        discarded: Vec::new(),
        skipped,
        folders_removed,
        folders_left,
        covers_left: 0,
        cancelled,
    });
}

#[cfg(test)]
#[path = "regroup_tests.rs"]
mod tests;
