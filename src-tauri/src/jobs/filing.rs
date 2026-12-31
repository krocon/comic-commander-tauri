//! Filing books into the library (design 021): job `filing`, in two runs.
//!
//! 1. [`plan`] **changes nothing**: which books there are (the import folder, or books lying
//!    loose in the library), where each belongs ([`crate::filing::layout`]), which of them the
//!    library has already ([`crate::duplicates::partners`], then the usual search) – or which
//!    folders are empty.
//! 2. [`apply`] carries out what the user decided on that plan. The request names books by id
//!    and a branch by its place in the plan, **never a path**: every path comes from the plan,
//!    which stays here.
//!
//! What may happen to a file:
//! - a book to file is renamed into its folder – never copied, never over another file;
//! - a new book the library has already is deleted (or moved to the duplicates folder): only
//!   one that lies in the import folder, only when it is `identical` or `scan`, and only after
//!   [`dedupe::run`] compared it with the book that stays, right before. **The one place where a
//!   server deletes a book** (E9);
//! - a book of the library a better new one replaces moves to the duplicates folder, after the
//!   same check, and the new one takes its place; if that fails, it moves back (E10);
//! - a folder goes when it is empty ([`crate::filing::empty`]);
//! - a whole folder of a series is renamed into another order ([`regroup`], design 022);
//! - the books of one series that lie in several folders go into one of them ([`loose`],
//!   design 023).

use super::dedupe::{self, Away, DedupeEvent, DedupeGroup, RemoveCopy, Shown, Skipped};
use super::{Control, REPORT_EVERY, Reporter};
use crate::duplicates::cache::{DupCache, Key};
use crate::duplicates::fingerprint::{Depth, Outcome};
use crate::duplicates::model::{DupEvent, DupGroup, DupOptions, Relation};
use crate::duplicates::{covers, fingerprint_cached, move_dir, parallel_map, partners};
use crate::error::{FsError, FsErrorCode};
use crate::filing::empty;
use crate::filing::journal::{Journal, Step as Moved, Writer};
use crate::filing::layout::{Hint, Layout, Place, Shape, Target};
use crate::filing::name::{self, Named};
use crate::model::BookEntry;
use crate::platform::{FileStamp, file_stamp, rename_noreplace};
use crate::{comic_info, scan};
use serde::{Deserialize, Serialize};
use std::cell::OnceCell;
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard};

pub mod loose;
pub mod regroup;

pub use loose::{LastBooks, PlanMerge, SeriesOrder};

pub const KIND: &str = "filing";
/// Books of one plan; the next plan takes the rest.
pub const MAX_ITEMS: usize = 5000;
/// Empty folders of one plan.
pub const MAX_FOLDERS: usize = 20_000;

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// What a plan is about.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Source {
    /// The books in the import folder.
    Imports,
    /// Books of the library that lie beside the folders of its order.
    Loose,
    /// Folders without books.
    Empty,
    /// Folders of series that lie in another order than the one wanted (design 022).
    Regroup,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Step {
    Listing,
    /// Title pages and `ComicInfo.xml` of new books.
    Reading,
    /// New books against those of the library.
    Comparing,
    Planning,
    /// Looking for empty folders.
    Folders,
    Filing,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanBranch {
    /// The top folder; empty: the category itself.
    pub name: String,
    pub shape: Shape,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanTarget {
    /// Folders joined with `/` – for display only.
    pub folder: String,
    pub new: bool,
    /// A file of this name is there. (Two new books for one place: the dialog lets one stay.)
    pub taken: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanItem {
    /// `relPath` is below the import folder or below the category.
    pub book: BookEntry,
    /// The branch it belongs in, when that is certain enough.
    pub branch: Option<usize>,
    /// One per branch; `null`: the name says no series.
    pub targets: Vec<Option<PlanTarget>>,
    /// Why the book stays: it cannot be read.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub problem: Option<FsErrorCode>,
}

/// A book of the library that is in a group with a new one.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanPartner {
    pub book: BookEntry,
    pub branch: Option<usize>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub id: String,
    pub category_id: String,
    pub source: Source,
    pub branches: Vec<PlanBranch>,
    /// The library has no order: this one is proposed for the new folders, nobody chose it.
    pub proposed: Option<Shape>,
    pub items: Vec<PlanItem>,
    pub partners: Vec<PlanPartner>,
    pub groups: Vec<DupGroup>,
    /// Empty folders below the category, for display. All of them go (design 023 E10).
    pub folders: Vec<String>,
    /// Of [`Source::Loose`]: folders whose books go into another folder of their series.
    pub merges: Vec<PlanMerge>,
    /// Of [`Source::Loose`]: the run that can be taken back.
    pub last: Option<LastBooks>,
    /// Of [`Source::Loose`]: the books go back to where the last run took them from.
    pub undo: bool,
    /// Books (or folders) beyond the limit of one plan.
    pub more: usize,
    /// Books of the library whose title page is not known: a new one that is the same is only
    /// noticed by its name or size.
    pub unseen: usize,
    /// There is a duplicates folder: an old book may be replaced.
    pub can_replace: bool,
    /// Of [`Source::Regroup`] only.
    pub regroup: Option<regroup::RegroupPlan>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum FilingEvent {
    #[serde(rename_all = "camelCase")]
    Progress {
        step: Step,
        done: usize,
        /// 0: not known.
        total: usize,
        current_file: Option<String>,
        elapsed_ms: u64,
        paused: bool,
    },
    Planned {
        plan: Arc<Plan>,
    },
    #[serde(rename_all = "camelCase")]
    Done {
        /// Book ids as in the plan.
        filed: Vec<String>,
        /// New books that took the place of an old one.
        replaced: Vec<String>,
        discarded: Vec<String>,
        skipped: Vec<Skipped>,
        folders_removed: usize,
        /// Empty folders that hold something by now or could not be removed.
        folders_left: usize,
        covers_left: usize,
        cancelled: bool,
    },
    Failed {
        error: FsError,
    },
}

pub type Sink = Arc<dyn Fn(FilingEvent) + Send + Sync>;

/// What happens to a new book the library has already.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Discard {
    Delete,
    /// Into the duplicates folder.
    Move,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct FileBook {
    pub book_id: String,
    pub branch: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Copy {
    pub book_id: String,
    pub relation: Relation,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Decision {
    pub keep: String,
    pub remove: Vec<Copy>,
}

/// What the user decided on a plan.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Orders {
    pub file: Vec<FileBook>,
    pub groups: Vec<Decision>,
    pub discard: Discard,
    /// Of [`Source::Regroup`]: the ids of the folders to move; of [`Source::Loose`]: those of
    /// the folders whose books go into another one.
    pub folders: Vec<String>,
    /// Of [`Source::Loose`]: books that get a series by hand.
    pub series: Vec<SeriesOrder>,
}

/// Where the job works.
pub struct Setting<'a> {
    pub base: &'a Path,
    /// The checked import folder.
    pub imports: Option<&'a Path>,
    /// The checked duplicates folder.
    pub duplicates: Option<&'a Path>,
    /// Folders that stay, empty or not.
    pub keep: HashSet<PathBuf>,
    /// The folders set aside as they are written in the configuration – also one that is not
    /// there at the moment: no book is filed into them.
    pub aside: Vec<PathBuf>,
    pub extensions: &'a [String],
    /// Which books may be read (review 016 #1).
    pub allowed: &'a (dyn Fn(&Path) -> bool + Sync),
}

impl Setting<'_> {
    /// These folders below the category lead into one the scans leave out: a book filed there
    /// would never be seen again.
    fn is_aside<'f>(&self, folders: impl Iterator<Item = &'f str>) -> bool {
        let known = [self.imports, self.duplicates];
        let mut dir = self.base.to_path_buf();
        folders.into_iter().any(|name| {
            dir.push(name);
            scan::is_marked(&dir)
                || known.contains(&Some(dir.as_path()))
                || self.aside.contains(&dir)
        })
    }
}

/// A plan with everything the client does not get.
#[derive(Debug)]
pub struct Prepared {
    pub plan: Arc<Plan>,
    /// The folder of the category the plan was made for.
    pub base: PathBuf,
    /// The books to file lie below this folder.
    source: PathBuf,
    /// Per item and branch: folders below the category.
    targets: Vec<Vec<Option<Vec<String>>>>,
    folders: Vec<PathBuf>,
    /// Folders of the import folder that are named after a branch: they stay for the next time.
    stay: Vec<PathBuf>,
    /// The folders of [`Source::Regroup`], as in the plan.
    steps: Vec<Moved>,
    /// The books of each of `plan.merges`.
    merges: Vec<Vec<loose::Going>>,
    /// The order of the library with the loose books filed, for books that get a series by hand.
    layout: Option<Layout>,
    /// For new folders.
    shape: Option<Shape>,
}

impl Prepared {
    /// A plan that moves nothing – yet.
    fn new(plan: Plan, setting: &Setting<'_>) -> Prepared {
        Prepared {
            plan: Arc::new(plan),
            base: setting.base.to_path_buf(),
            source: setting.base.to_path_buf(),
            targets: Vec::new(),
            folders: Vec::new(),
            stay: Vec::new(),
            steps: Vec::new(),
            merges: Vec::new(),
            layout: None,
            shape: None,
        }
    }
}

impl Plan {
    fn new(id: &str, category_id: &str, source: Source, setting: &Setting<'_>) -> Plan {
        Plan {
            id: id.to_owned(),
            category_id: category_id.to_owned(),
            source,
            branches: Vec::new(),
            proposed: None,
            items: Vec::new(),
            partners: Vec::new(),
            groups: Vec::new(),
            folders: Vec::new(),
            merges: Vec::new(),
            last: None,
            undo: false,
            more: 0,
            unseen: 0,
            can_replace: setting.duplicates.is_some(),
            regroup: None,
        }
    }

    fn set_branches(&mut self, layout: &Layout) {
        let shown = layout.branches.iter().map(|b| PlanBranch {
            name: b.folder.clone(),
            shape: b.shape,
        });
        self.branches = shown.collect();
    }
}

struct Progress<'a> {
    control: &'a Control,
    sink: &'a (dyn Fn(FilingEvent) + Sync),
    reporter: Mutex<Reporter>,
}

impl<'a> Progress<'a> {
    fn new(control: &'a Control, sink: &'a (dyn Fn(FilingEvent) + Sync)) -> Self {
        Self {
            control,
            sink,
            reporter: Mutex::new(Reporter::new(REPORT_EVERY)),
        }
    }

    fn tell(&self, step: Step, done: usize, total: usize, current: Option<&str>, force: bool) {
        let mut reporter = lock(&self.reporter);
        if reporter.due() || force {
            (self.sink)(FilingEvent::Progress {
                step,
                done,
                total,
                current_file: current.map(str::to_owned),
                elapsed_ms: self.control.elapsed().as_millis() as u64,
                paused: self.control.paused(),
            });
        }
    }
}

/// The folders of `path` below `base`; `None`: not below it, or a name that is no text.
fn folders_of<'p>(base: &Path, path: &'p Path) -> Option<Vec<&'p str>> {
    path.strip_prefix(base)
        .ok()?
        .parent()?
        .components()
        .map(|c| match c {
            Component::Normal(name) => name.to_str(),
            _ => None,
        })
        .collect()
}

/// The books as the order of the library is read from them.
fn places<'b>(base: &Path, library: &'b [BookEntry]) -> Vec<Place<'b>> {
    let place = |b: &'b BookEntry| {
        Some(Place {
            folders: folders_of(base, Path::new(&b.path))?,
            name: &b.name,
        })
    };
    library.iter().filter_map(place).collect()
}

fn cancelled() -> FsError {
    FsError::new(FsErrorCode::PlanExpired, "cancelled", None)
}

/// What was read of a new book.
#[derive(Default)]
struct Read {
    title: Option<u64>,
    meta: Option<comic_info::BookMeta>,
    problem: Option<FsErrorCode>,
}

fn read_new(book: &BookEntry, cache: &Mutex<DupCache>, control: &Control) -> Read {
    let path = Path::new(&book.path);
    let key = file_stamp(path).as_ref().and_then(Key::of);
    let (read, _) = fingerprint_cached(&book.path, key.as_ref(), Depth::Title, cache, control);
    let title = match read {
        Ok(Outcome::Fp(fp)) => fp.hashes.first().copied(),
        Ok(_) => None,
        Err(code) => {
            return Read {
                problem: Some(code),
                ..Read::default()
            };
        }
    };
    Read {
        title,
        meta: comic_info::outcome(path, Some(control.cancel_flag())),
        problem: None,
    }
}

/// The books in the import folder: regular files only, in natural order.
fn new_books(
    dir: &Path,
    setting: &Setting<'_>,
    control: &Control,
    progress: &Progress<'_>,
) -> Result<Vec<BookEntry>, FsError> {
    let mut books = Vec::new();
    scan::walk(
        dir,
        &scan::WalkOptions::new(setting.extensions),
        control.cancel_flag(),
        &mut |event, _| {
            if let scan::WalkEvent::Book(b) = event {
                progress.tell(Step::Listing, books.len(), 0, Some(&b.rel_path), false);
                books.push(b);
            }
        },
    )?;
    books.retain(|b| {
        let path = Path::new(&b.path);
        fs::symlink_metadata(path).is_ok_and(|m| m.is_file() && m.len() > 0)
            && (setting.allowed)(path)
    });
    scan::sort_books(&mut books);
    Ok(books)
}

/// What the plan is asked for.
pub struct Request<'a> {
    pub id: &'a str,
    pub category_id: &'a str,
    pub source: Source,
    /// For new folders; `None`: as the library has it.
    pub shape: Option<Shape>,
    /// Of [`Source::Loose`]: the last run backwards.
    pub undo: bool,
    /// What the last run moved.
    pub last: Option<&'a Journal>,
}

/// The empty folders below `dir`, for the plan and as they are shown in it.
fn empty_folders(
    dir: &Path,
    setting: &Setting<'_>,
    plan: &mut Plan,
    progress: &Progress<'_>,
) -> Result<Vec<PathBuf>, FsError> {
    let control = progress.control;
    progress.tell(Step::Folders, 0, 0, None, true);
    let mut seen = 0;
    let mut folders = empty::find(dir, &setting.keep, Some(control.cancel_flag()), &mut || {
        seen += 1;
        progress.tell(Step::Folders, seen, 0, None, false);
    });
    if control.cancelled() {
        return Err(cancelled());
    }
    // a name that is no text cannot be shown: nothing goes unseen
    let display = |f: &PathBuf| crate::paths::rel_display(setting.base, f);
    folders.retain(|f| display(f).is_some());
    if plan.source == Source::Empty {
        plan.more = folders.len().saturating_sub(MAX_FOLDERS);
    }
    folders.truncate(MAX_FOLDERS);
    plan.folders = folders.iter().filter_map(display).collect();
    Ok(folders)
}

/// Makes a plan (blocking). `library`: the books of the category as listed; `title_of`: the
/// pHash of the title page of one of them, as far as it is known without opening it.
pub fn plan(
    request: &Request<'_>,
    setting: &Setting<'_>,
    mut library: Vec<BookEntry>,
    cache: &Mutex<DupCache>,
    title_of: &(dyn Fn(&BookEntry) -> Option<u64> + Sync),
    control: &Control,
    sink: &(dyn Fn(FilingEvent) + Sync),
) -> Result<Prepared, FsError> {
    let progress = Progress::new(control, sink);
    progress.tell(Step::Listing, 0, 0, None, true);
    let mut plan = Plan::new(request.id, request.category_id, request.source, setting);
    if request.source == Source::Empty {
        let folders = empty_folders(setting.base, setting, &mut plan, &progress)?;
        return Ok(Prepared {
            folders,
            ..Prepared::new(plan, setting)
        });
    }
    // an older list may still hold what lies in the folders set aside
    let aside = [setting.imports, setting.duplicates];
    library.retain(|b| {
        let path = Path::new(&b.path);
        !aside.iter().flatten().any(|dir| path.starts_with(dir))
    });
    let loose = request.source == Source::Loose;
    if loose {
        let last = loose::last_books(request.last, setting.base);
        plan.last = last.map(|j| LastBooks {
            books: j.steps.len(),
            started_ms: j.head.started_ms,
        });
        if request.undo {
            plan.undo = true;
            let targets = loose::back(&mut plan, last, library, setting);
            return Ok(Prepared {
                targets,
                ..Prepared::new(plan, setting)
            });
        }
    }
    let mut layout = Layout::learn(&places(setting.base, &library));
    plan.set_branches(&layout);
    if request.shape.is_none() {
        plan.proposed = layout.proposal();
    }
    let shape = request.shape.or(plan.proposed);
    let imports = request.source == Source::Imports;
    let source = if imports {
        setting
            .imports
            .ok_or_else(|| FsError::new(FsErrorCode::InvalidImportDir, "no import folder", None))?
    } else {
        setting.base
    };
    let in_folders = loose && shape != Some(Shape::Flat);
    let mut books: Vec<BookEntry> = if imports {
        new_books(source, setting, control, &progress)?
    } else {
        let is_loose = |b: &&BookEntry| {
            folders_of(setting.base, Path::new(&b.path)).is_some_and(|f| layout.is_loose(&f, shape))
        };
        library.iter().filter(is_loose).cloned().collect()
    };
    // behind the others: only the user can say where these go
    let certain = books.len();
    if in_folders {
        let known: HashSet<&str> = books.iter().map(|b| b.id.as_str()).collect();
        let mut numbered = loose::without_series(setting.base, &library);
        numbered.retain(|b| !known.contains(b.id.as_str()));
        books.extend(numbered);
    }
    plan.more = books.len().saturating_sub(MAX_ITEMS);
    books.truncate(MAX_ITEMS);
    let mut problems: Vec<Option<FsErrorCode>> = vec![None; books.len()];
    if imports && !books.is_empty() {
        let read = parallel_map(
            &books,
            control,
            |b| read_new(b, cache, control),
            &mut |done, last| {
                let current = last.map(|(i, _)| books[i].rel_path.as_str());
                progress.tell(Step::Reading, done, books.len(), current, false);
            },
        );
        let mut titles = Vec::with_capacity(books.len());
        for (i, read) in read.into_iter().enumerate() {
            // `None`: cancelled
            let read = read.ok_or_else(cancelled)?;
            books[i].meta = read.meta.map(Box::new);
            problems[i] = read.problem;
            titles.push(read.title);
        }
        find_copies(
            &mut plan, &books, &titles, &problems, &library, &layout, setting, cache, title_of,
            control, &progress,
        )?;
    }
    if control.cancelled() {
        return Err(cancelled());
    }
    progress.tell(Step::Planning, 0, books.len(), None, true);
    let mut targets = Vec::with_capacity(books.len());
    let mut stay = Vec::new();
    let mut decided: HashMap<String, Option<usize>> = HashMap::new();
    let mut series: Vec<Option<String>> = Vec::with_capacity(books.len());
    for (i, book) in books.into_iter().enumerate() {
        if control.cancelled() {
            return Err(cancelled());
        }
        let path = PathBuf::from(&book.path);
        let folders = folders_of(source, &path).unwrap_or_default();
        let named = name::parse(&book.name);
        // `_Imports/_deu/Bessy/005.cbr`: the branch, then the series
        let of_folder = folders
            .first()
            .and_then(|f| layout.branch_named(f))
            .filter(|_| imports);
        if of_folder.is_some() {
            stay.push(source.join(folders[0]));
        }
        let hint = Hint {
            meta_series: book.meta.as_deref().and_then(|m| m.series.as_deref()),
            folder: folders
                .last()
                .copied()
                .filter(|_| imports && folders.len() > usize::from(of_folder.is_some())),
        };
        let own = || layout.branch_of(&folders).filter(|_| !imports);
        let branch = of_folder
            .or_else(own)
            .or_else(|| layout.guess(&book.name, &named, hint));
        let found: Vec<Option<Target>> = (0..layout.branches.len())
            .map(|b| {
                layout
                    .target(b, &named, hint, shape)
                    .filter(|_| i < certain)
            })
            .map(|t| t.filter(|t| !setting.is_aside(t.folders.iter().map(String::as_str))))
            .collect();
        let mut shown = Vec::with_capacity(found.len());
        for (b, target) in found.iter().enumerate() {
            shown.push(target.as_ref().map(|t| {
                let there = t.known && {
                    let mut p = setting.base.to_path_buf();
                    p.extend(&t.folders);
                    fs::symlink_metadata(p.join(&book.name)).is_ok()
                };
                PlanTarget {
                    folder: t.folders.join("/"),
                    new: !t.known,
                    taken: there,
                }
            }));
            if let Some(t) = target {
                layout.remember(b, t);
            }
        }
        let key = named
            .series
            .as_deref()
            .filter(|_| !named.number_first)
            .map(name::key);
        if let (Some(key), Some(b)) = (&key, branch) {
            // two books of one series in two branches: the series says nothing
            let slot = decided.entry(key.clone()).or_insert(Some(b));
            if *slot != Some(b) {
                *slot = None;
            }
        }
        series.push(key);
        targets.push(found.into_iter().map(|t| t.map(|t| t.folders)).collect());
        plan.items.push(PlanItem {
            book,
            branch,
            targets: shown,
            problem: problems[i],
        });
        progress.tell(Step::Planning, i + 1, 0, None, false);
    }
    // a book nobody is sure about goes with the others of its series
    for (item, series) in plan.items.iter_mut().zip(&series) {
        if item.branch.is_none()
            && let Some(key) = series
        {
            item.branch = decided.get(key).copied().flatten();
        }
    }
    stay.sort();
    stay.dedup();
    let mut merges = Vec::new();
    if in_folders {
        (layout, merges) = loose::merge(&mut plan, &mut targets, &library, setting, &progress);
    }
    let folders = if loose {
        empty_folders(setting.base, setting, &mut plan, &progress)?
    } else {
        Vec::new()
    };
    Ok(Prepared {
        source: source.to_path_buf(),
        targets,
        folders,
        stay,
        merges,
        layout: loose.then_some(layout),
        shape,
        ..Prepared::new(plan, setting)
    })
}

/// The books of the library that are the same as a new one, and new ones that are the same.
#[allow(clippy::too_many_arguments)]
fn find_copies(
    plan: &mut Plan,
    books: &[BookEntry],
    titles: &[Option<u64>],
    problems: &[Option<FsErrorCode>],
    library: &[BookEntry],
    layout: &Layout,
    setting: &Setting<'_>,
    cache: &Mutex<DupCache>,
    title_of: &(dyn Fn(&BookEntry) -> Option<u64> + Sync),
    control: &Control,
    progress: &Progress<'_>,
) -> Result<(), FsError> {
    progress.tell(Step::Comparing, 0, 0, None, true);
    let known = if titles.iter().any(Option::is_some) {
        parallel_map(library, control, |b| title_of(b), &mut |done, _| {
            progress.tell(Step::Comparing, done, library.len(), None, false);
        })
    } else {
        Vec::new()
    };
    if control.cancelled() {
        return Err(cancelled());
    }
    let title = |i: usize| known.get(i).copied().flatten().flatten();
    plan.unseen = (0..library.len()).filter(|&i| title(i).is_none()).count();
    let near = partners::partners(books, titles, library, &title);
    let readable = books
        .iter()
        .zip(problems)
        .filter(|(_, p)| p.is_none())
        .map(|(b, _)| b);
    let mut all: Vec<BookEntry> = readable.cloned().collect();
    let new: HashSet<String> = all.iter().map(|b| b.id.clone()).collect();
    all.extend(
        near.into_iter()
            .map(|i| &library[i])
            .filter(|b| (setting.allowed)(Path::new(&b.path)))
            .cloned(),
    );
    let found = crate::duplicates::find_with(
        &all,
        &DupOptions::default(),
        cache,
        &|_| None,
        control,
        &|event| {
            if let DupEvent::Progress {
                done,
                total,
                current_file,
                ..
            } = event
            {
                progress.tell(Step::Comparing, done, total, current_file.as_deref(), false);
            }
        },
    );
    if found.cancelled || control.cancelled() {
        return Err(cancelled());
    }
    plan.groups = found
        .groups
        .into_iter()
        // old copies among themselves are the business of the duplicate search
        .filter(|g| g.members.iter().any(|m| new.contains(&m.book_id)))
        .collect();
    let named: HashSet<&str> = plan
        .groups
        .iter()
        .flat_map(|g| &g.members)
        .map(|m| m.book_id.as_str())
        .collect();
    plan.partners = all
        .into_iter()
        .filter(|b| !new.contains(&b.id) && named.contains(b.id.as_str()))
        .map(|book| PlanPartner {
            branch: folders_of(setting.base, Path::new(&book.path))
                .and_then(|f| layout.branch_of(&f)),
            book,
        })
        .collect();
    Ok(())
}

fn shown(book: &BookEntry) -> Shown {
    Shown {
        book_id: book.id.clone(),
        size: book.size,
        modified_ms: book.modified_ms,
    }
}

fn unknown() -> FsError {
    FsError::new(FsErrorCode::UnknownBook, "not in the plan", None)
}

fn refused(message: &str) -> FsError {
    FsError::new(FsErrorCode::DuplicateChanged, message, None)
}

/// A group as it is carried out.
struct Group {
    /// New books that go, against the one that stays.
    discard: Option<DedupeGroup>,
    /// The old book a new one replaces: the group for the check, item and partner.
    replace: Option<(DedupeGroup, usize, usize)>,
}

/// Orders that fit the plan.
pub struct Checked {
    /// The item, and its folders below the category.
    file: Vec<(usize, Vec<String>)>,
    groups: Vec<Group>,
    discard: Discard,
    folders: Vec<usize>,
    /// Folders whose books go into another one.
    merges: Vec<usize>,
    redirect: loose::Redirect,
}

/// Checks the orders against the plan – without touching the file system.
pub fn check(prepared: &Prepared, orders: &Orders) -> Result<Checked, FsError> {
    let plan = &prepared.plan;
    let loose = plan.source == Source::Loose && !plan.undo;
    let (folders, chosen) = if loose {
        (Vec::new(), loose::check_merges(plan, orders)?)
    } else {
        (regroup::check(prepared, orders)?, Vec::new())
    };
    if !loose && !orders.series.is_empty() {
        return Err(refused("only loose books get a series"));
    }
    if orders.file.len() > MAX_ITEMS || orders.groups.len() > MAX_ITEMS {
        return Err(refused("too many books"));
    }
    if plan.source != Source::Imports && !orders.groups.is_empty() {
        return Err(refused("only new books have copies"));
    }
    if orders.discard == Discard::Move && !plan.can_replace && !orders.groups.is_empty() {
        return Err(FsError::new(
            FsErrorCode::InvalidMoveDir,
            "no duplicates folder",
            None,
        ));
    }
    let items: HashMap<&str, usize> = by_id(plan.items.iter().map(|i| &i.book));
    let partners: HashMap<&str, usize> = by_id(plan.partners.iter().map(|p| &p.book));
    let mut leaving: HashSet<&str> = HashSet::new();
    let mut placed: HashSet<&str> = HashSet::new();
    let mut groups = Vec::new();
    let mut all = Vec::new();
    for d in &orders.groups {
        let keep_item = items.get(d.keep.as_str()).copied();
        let keep = match (keep_item, partners.get(d.keep.as_str())) {
            (Some(i), _) => &plan.items[i].book,
            (None, Some(&p)) => &plan.partners[p].book,
            (None, None) => return Err(unknown()),
        };
        let group = |remove: Vec<RemoveCopy>| DedupeGroup {
            keep: shown(keep),
            remove,
        };
        let mut discard = Vec::new();
        let mut replace = None;
        for c in &d.remove {
            let copy = |book: &BookEntry| RemoveCopy {
                copy: shown(book),
                relation: c.relation,
                twin: None,
            };
            if let Some(&i) = items.get(c.book_id.as_str()) {
                discard.push(copy(&plan.items[i].book));
                leaving.insert(&c.book_id);
            } else if let Some(&p) = partners.get(c.book_id.as_str()) {
                // an old book goes only for a new one, and one new one takes one place
                let Some(item) = keep_item.filter(|_| replace.is_none()) else {
                    return Err(refused("an old book is only replaced by a new one"));
                };
                if !plan.can_replace {
                    return Err(FsError::new(
                        FsErrorCode::InvalidMoveDir,
                        "no duplicates folder",
                        None,
                    ));
                }
                replace = Some((group(vec![copy(&plan.partners[p].book)]), item, p));
                placed.insert(&d.keep);
            } else {
                return Err(unknown());
            }
        }
        all.push(DedupeGroup {
            keep: shown(keep),
            remove: discard
                .iter()
                .cloned()
                .chain(replace.iter().flat_map(|(g, ..)| g.remove.clone()))
                .collect(),
        });
        groups.push(Group {
            discard: (!discard.is_empty()).then(|| group(discard)),
            replace,
        });
    }
    if !all.is_empty() {
        dedupe::validate(&all)?;
        dedupe::only_certain(&all)?;
    }
    let redirect = loose::Redirect::new(plan, &chosen);
    let mut file = Vec::with_capacity(orders.file.len());
    for f in &orders.file {
        let &i = items.get(f.book_id.as_str()).ok_or_else(unknown)?;
        let id = f.book_id.as_str();
        if leaving.contains(id) || !placed.insert(id) {
            return Err(refused("a book is named twice"));
        }
        if plan.items[i].problem.is_some()
            || prepared.targets[i]
                .get(f.branch)
                .is_none_or(Option::is_none)
        {
            return Err(refused("the book has no place there"));
        }
        let target = prepared.targets[i][f.branch].clone().unwrap_or_default();
        file.push((i, redirect.of(target)));
    }
    for order in &orders.series {
        if order.books.is_empty() || order.books.len() > MAX_ITEMS {
            return Err(refused("no books for a series"));
        }
        let known = OnceCell::new();
        for f in &order.books {
            let &i = items.get(f.book_id.as_str()).ok_or_else(unknown)?;
            if !placed.insert(f.book_id.as_str()) {
                return Err(refused("a book is named twice"));
            }
            let target = loose::folder_for(prepared, order, f.branch, &known)?;
            file.push((i, redirect.of(target)));
        }
    }
    if file.is_empty()
        && groups.is_empty()
        && folders.is_empty()
        && chosen.is_empty()
        && prepared.folders.is_empty()
    {
        return Err(refused("nothing to do"));
    }
    Ok(Checked {
        file,
        groups,
        discard: orders.discard,
        folders,
        merges: chosen,
        redirect,
    })
}

fn by_id<'b>(books: impl Iterator<Item = &'b BookEntry>) -> HashMap<&'b str, usize> {
    books.enumerate().map(|(i, b)| (b.id.as_str(), i)).collect()
}

struct Run<'a> {
    prepared: &'a Prepared,
    setting: &'a Setting<'a>,
    keep: HashSet<PathBuf>,
    suffixes: &'a [String],
    /// Where moved books are written down first; `None`: they are not taken back.
    journal: Option<&'a mut Writer>,
    moved: &'a (dyn Fn(&Path, &Path, Option<&FileStamp>) + Sync),
    control: &'a Control,
    progress: Progress<'a>,
    done: usize,
    total: usize,
    filed: Vec<String>,
    replaced: Vec<String>,
    discarded: Vec<String>,
    skipped: Vec<Skipped>,
    folders_removed: usize,
    folders_left: usize,
    covers_left: usize,
}

/// What [`dedupe::run`] did.
#[derive(Default)]
struct Outcomes {
    removed: Vec<String>,
    skipped: Vec<Skipped>,
    covers_left: usize,
    failed: Option<FsError>,
}

impl Run<'_> {
    fn tell(&self, force: bool) {
        self.progress
            .tell(Step::Filing, self.done, self.total, None, force);
    }

    fn skip(&mut self, book_id: &str, code: FsErrorCode) {
        self.skipped.push(Skipped {
            book_id: book_id.to_owned(),
            code,
        });
    }

    fn rel(&self, path: &Path) -> Result<PathBuf, FsError> {
        below(self.setting.base, path)
            .map(Path::to_path_buf)
            .ok_or_else(|| FsError::new(FsErrorCode::MoveFailed, "not in the category", None))
    }

    /// One group through the checks of the removing job; `take` gets what passed them.
    fn checked(
        &self,
        group: &DedupeGroup,
        take: &(dyn Fn(&Path) -> Result<(), FsError> + Sync),
        for_good: bool,
    ) -> Outcomes {
        let plan = &self.prepared.plan;
        let resolve = |id: &str| -> Option<PathBuf> {
            let items = plan.items.iter().map(|i| &i.book);
            let book = items
                .chain(plan.partners.iter().map(|p| &p.book))
                .find(|b| b.id == id)?;
            let path = PathBuf::from(&book.path);
            (self.setting.allowed)(&path).then_some(path)
        };
        let away = Away {
            book: take,
            // nobody compared the images: they are moved along, never deleted
            covers: &|book| {
                covers::take_along(book, self.suffixes, &|image| {
                    !for_good && take(image).is_ok()
                })
            },
            for_good,
        };
        let out = Mutex::new(Outcomes::default());
        dedupe::run(
            std::slice::from_ref(group),
            0,
            &resolve,
            &away,
            self.control,
            &|e| match e {
                DedupeEvent::Progress { .. } => self.tell(false),
                DedupeEvent::Done {
                    removed,
                    skipped,
                    covers_left,
                    ..
                } => {
                    let mut out = lock(&out);
                    (out.removed, out.skipped, out.covers_left) = (removed, skipped, covers_left);
                }
                DedupeEvent::Failed { error } => lock(&out).failed = Some(error),
            },
        );
        out.into_inner().unwrap_or_else(|e| e.into_inner())
    }

    /// New books the library (or another new one) has already.
    fn discard(&mut self, group: &DedupeGroup, how: Discard) -> Result<(), FsError> {
        let source = &self.prepared.source;
        let imports = self.setting.imports;
        let duplicates = self.setting.duplicates;
        let plan = &self.prepared.plan;
        let books = plan.items.iter().map(|i| &i.book);
        let kept = books
            .chain(plan.partners.iter().map(|p| &p.book))
            .find(|b| b.id == group.keep.book_id);
        let still_there =
            || kept.is_some_and(|b| dedupe::as_shown(Path::new(&b.path), &group.keep).is_ok());
        let take = |path: &Path| -> Result<(), FsError> {
            // whatever the plan says: only what lies in the import folder, and no link
            let rel = imports
                .filter(|dir| *dir == source.as_path())
                .and_then(|dir| below(dir, path))
                .filter(|_| fs::symlink_metadata(path).is_ok_and(|m| m.is_file()))
                .ok_or_else(|| FsError::new(FsErrorCode::MoveFailed, "no new book", None))?;
            match how {
                Discard::Delete => delete_copy(path, &still_there),
                Discard::Move => {
                    let dir = duplicates.ok_or_else(|| {
                        FsError::new(FsErrorCode::InvalidMoveDir, "no duplicates folder", None)
                    })?;
                    let own = source.file_name().map(PathBuf::from).unwrap_or_default();
                    move_dir::move_into(dir, &own.join(rel), path)
                }
            }
        };
        let out = self.checked(group, &take, how == Discard::Delete);
        for id in &out.removed {
            let gone = self.prepared.plan.items.iter().find(|i| i.book.id == *id);
            if let Some(dir) = gone.and_then(|i| Path::new(&i.book.path).parent()) {
                self.folders_removed += empty::remove_up(source, dir, &self.keep);
            }
        }
        self.discarded.extend(out.removed);
        self.skipped.extend(out.skipped);
        self.covers_left += out.covers_left;
        out.failed.map_or(Ok(()), Err)
    }

    /// The new book `item` takes the place of the old one.
    fn replace(&mut self, group: &DedupeGroup, item: usize, partner: usize) -> Result<(), FsError> {
        let plan = &self.prepared.plan;
        let new = &plan.items[item].book;
        let old = &plan.partners[partner].book;
        let (from, old_path) = (Path::new(&new.path), Path::new(&old.path));
        let Some(duplicates) = self.setting.duplicates else {
            self.skip(&new.id, FsErrorCode::InvalidMoveDir);
            return Ok(());
        };
        // a folder on the way became a link since the plan: it leads to other books
        let known = below(&self.prepared.source, from).is_some();
        let Ok(rel) = self.rel(old_path).and_then(|rel| {
            known
                .then_some(rel)
                .ok_or_else(|| refused("the new book is not where it was"))
        }) else {
            self.skip(&new.id, FsErrorCode::DuplicateChanged);
            return Ok(());
        };
        let place = rel.parent().unwrap_or(Path::new("")).join(&new.name);
        // asked before anything moves; the same name is free once the old book is gone
        let same_name = new.name.to_lowercase() == old.name.to_lowercase();
        if !same_name && fs::symlink_metadata(self.setting.base.join(&place)).is_ok() {
            self.skip(&new.id, FsErrorCode::AlreadyExists);
            return Ok(());
        }
        // what went to the duplicates folder: below it as below the category
        let away: Mutex<Vec<PathBuf>> = Mutex::new(Vec::new());
        let take = |path: &Path| -> Result<(), FsError> {
            let rel = self.rel(path)?;
            move_dir::move_into(duplicates, &rel, path)?;
            lock(&away).push(rel);
            Ok(())
        };
        let out = self.checked(group, &take, false);
        self.covers_left += out.covers_left;
        let to = self.setting.base.join(&place);
        let away = away.into_inner().unwrap_or_else(|e| e.into_inner());
        let done = if out.removed.is_empty() {
            // the checks said no – perhaps after the old book had gone
            let skipped = out.skipped.first().map(|s| s.code);
            let failed = out.failed.as_ref().map(|e| e.code);
            let code = skipped.or(failed).unwrap_or(FsErrorCode::MoveFailed);
            bring_back(self.setting.base, duplicates, &away).and(Err(code))
        } else {
            take_place(self.setting.base, duplicates, &place, from, &away)
        };
        if let Err(code) = done {
            self.skip(&new.id, code);
            // the library is as it was: the other books go on
            return Ok(());
        }
        self.images_along(from, &place);
        (self.moved)(old_path, &to, None);
        (self.moved)(from, &to, None);
        self.replaced.push(new.id.clone());
        self.left(from);
        out.failed.map_or(Ok(()), Err)
    }

    /// The cover images of `from`, which is at `place` now.
    fn images_along(&mut self, from: &Path, place: &Path) {
        let (Some(dir), Some(to)) = (from.parent(), place.parent()) else {
            return;
        };
        self.covers_left += covers::take_along(from, self.suffixes, &|image| {
            image
                .strip_prefix(dir)
                .is_ok_and(|rel| move_dir::carry(self.setting.base, &to.join(rel), image).is_ok())
        });
    }

    /// A book left its folder: empty ones go.
    fn left(&mut self, from: &Path) {
        if let Some(dir) = from.parent() {
            self.folders_removed += empty::remove_up(&self.prepared.source, dir, &self.keep);
        }
    }

    /// One book into `folders` below the category; `reported`: the id a refusal is told with.
    /// An error: nothing may move any more.
    fn file(
        &mut self,
        book: &BookEntry,
        folders: &[String],
        reported: &str,
    ) -> Result<(), FsError> {
        let from = Path::new(&book.path);
        let before = file_stamp(from);
        match self.carry(book, folders, before.as_ref()) {
            Ok(place) => {
                self.images_along(from, &place);
                (self.moved)(from, &self.setting.base.join(&place), before.as_ref());
                self.filed.push(book.id.clone());
                self.left(from);
            }
            Err(Refusal::This(code)) => {
                let skipped = Skipped {
                    book_id: reported.to_owned(),
                    code,
                };
                // a folder is named once, however many of its books stay
                if !self.skipped.contains(&skipped) {
                    self.skipped.push(skipped);
                }
            }
            Err(Refusal::Journal(error)) => return Err(error),
        }
        Ok(())
    }

    fn carry(
        &mut self,
        book: &BookEntry,
        folders: &[String],
        before: Option<&FileStamp>,
    ) -> Result<PathBuf, Refusal> {
        let from = Path::new(&book.path);
        dedupe::as_shown(from, &shown(book))?;
        if !(self.setting.allowed)(from) || below(&self.prepared.source, from).is_none() {
            return Err(FsErrorCode::UnknownBook.into());
        }
        // asked again: a folder may have been set aside since the plan
        if self.setting.is_aside(folders.iter().map(String::as_str)) {
            return Err(FsErrorCode::MoveFailed.into());
        }
        let mut place: PathBuf = folders.iter().collect();
        place.push(&book.name);
        if let Some(journal) = &mut self.journal {
            let to = folders.iter().map(String::as_str);
            let step = folders_of(self.setting.base, from).map(|f| Moved {
                from: with_name(f.into_iter(), &book.name),
                to: with_name(to, &book.name),
            });
            write_down(journal, &step.ok_or(FsErrorCode::MoveFailed)?)?;
        }
        if let Err(e) = move_dir::carry(self.setting.base, &place, from)
            && !went(from, &self.setting.base.join(&place), before)
        {
            if let Some(journal) = &mut self.journal {
                journal.did_not();
            }
            return Err(e.code.into());
        }
        Ok(place)
    }

    /// Folders that were empty when the plan was made.
    fn empty_folders(&mut self) -> bool {
        for dir in &self.prepared.folders {
            if !go_on(self.control, &|| self.tell(true)) {
                return false;
            }
            match empty::remove(dir, &self.keep) {
                Ok(0) | Err(_) => self.folders_left += 1,
                Ok(n) => self.folders_removed += n,
            }
            self.done += 1;
            self.tell(false);
        }
        true
    }
}

fn with_name<'n>(folders: impl Iterator<Item = &'n str>, name: &'n str) -> Vec<String> {
    folders
        .chain(std::iter::once(name))
        .map(str::to_owned)
        .collect()
}

/// Why something did not move.
enum Refusal {
    /// It stays; the others go on.
    This(FsErrorCode),
    /// Nothing may move any more: it could not be taken back.
    Journal(FsError),
}

impl From<FsErrorCode> for Refusal {
    fn from(code: FsErrorCode) -> Self {
        Refusal::This(code)
    }
}

/// An error, and yet the book lies at its new place: the answer of the share got lost.
fn went(from: &Path, to: &Path, before: Option<&FileStamp>) -> bool {
    let gone = matches!(
        fs::symlink_metadata(from), Err(e) if e.kind() == std::io::ErrorKind::NotFound
    );
    let is_it = |to: FileStamp| {
        before.is_some_and(|b| {
            b.modified_ns.is_some() && (b.size, b.modified_ns) == (to.size, to.modified_ns)
        })
    };
    gone && file_stamp(to).is_some_and(is_it)
}

fn write_down(journal: &mut Writer, step: &Moved) -> Result<(), Refusal> {
    journal
        .will_move(step)
        .map_err(|e| Refusal::Journal(FsError::new(FsErrorCode::Io, e.to_string(), None)))
}

/// Moves `from` to `place` in the library. `away`: what was moved to `duplicates` for it, below
/// it as below the category – if the place cannot be taken, all of it comes back and the library
/// is as it was.
fn take_place(
    base: &Path,
    duplicates: &Path,
    place: &Path,
    from: &Path,
    away: &[PathBuf],
) -> Result<(), FsErrorCode> {
    move_dir::carry(base, place, from)
        .or_else(|e| bring_back(base, duplicates, away).and(Err(e.code)))
}

/// Moves what went to `duplicates` back: the old book (the first one) and its images.
/// [`FsErrorCode::OldSetAside`]: the book is still there – not lost, but not in the library.
fn bring_back(base: &Path, duplicates: &Path, away: &[PathBuf]) -> Result<(), FsErrorCode> {
    let back = |rel: &PathBuf| move_dir::carry(base, rel, &duplicates.join(rel));
    let Some((book, images)) = away.split_first() else {
        return Ok(());
    };
    back(book).map_err(|_| FsErrorCode::OldSetAside)?;
    for image in images {
        let _ = back(image);
    }
    Ok(())
}

/// `path` below `dir`, when no folder between them is a link: a folder that was moved
/// elsewhere, with a link in its place, holds other books than the ones of the plan.
fn below<'p>(dir: &Path, path: &'p Path) -> Option<&'p Path> {
    let rel = path.strip_prefix(dir).ok()?;
    covers::is_reached_without_links(dir, path).then_some(rel)
}

/// Deletes a checked copy for good. It is put aside first: if the book to keep went with it,
/// both names were one file (two ways to one share, which no identity shows) and it comes back.
fn delete_copy(path: &Path, still_there: &dyn Fn() -> bool) -> Result<(), FsError> {
    let failed = |e: std::io::Error| FsError::from_io(&e, path);
    let name = format!("{}.cc-discard", scan::book_id(&path.to_string_lossy()));
    let aside = path.with_file_name(name);
    rename_noreplace(path, &aside).map_err(failed)?;
    if !still_there() {
        rename_noreplace(&aside, path).map_err(failed)?;
        return Err(refused("the book to keep is gone"));
    }
    fs::remove_file(&aside).map_err(|e| {
        let _ = rename_noreplace(&aside, path);
        failed(e)
    })
}

/// Between two books or folders: waits while the run is paused; `false`: it was cancelled.
fn go_on(control: &Control, tell: &dyn Fn()) -> bool {
    if control.paused() {
        tell();
        let on = control.wait_while_paused();
        tell();
        return on;
    }
    !control.cancelled()
}

/// Carries out checked orders (blocking); the last event is `done` or `failed`. `journal`: where
/// moved books are written down, `None`: this run is not taken back. `moved` is told every book
/// that has a new path: from, to, and the state it was in right before.
#[allow(clippy::too_many_arguments)]
pub fn apply(
    prepared: &Prepared,
    checked: &Checked,
    setting: &Setting<'_>,
    suffixes: &[String],
    journal: Option<&mut Writer>,
    moved: &(dyn Fn(&Path, &Path, Option<&FileStamp>) + Sync),
    control: &Control,
    sink: &(dyn Fn(FilingEvent) + Sync),
) {
    if prepared.base != setting.base {
        // the category has another folder by now – the caller asked already (second lock)
        return sink(FilingEvent::Failed {
            error: FsError::new(FsErrorCode::PlanExpired, "another folder", None),
        });
    }
    let mut keep = setting.keep.clone();
    keep.extend(prepared.stay.iter().cloned());
    // a book that got a series by hand does not go with its folder as well
    let items = &prepared.plan.items;
    let by_hand: HashSet<&str> = checked
        .file
        .iter()
        .map(|(i, _)| items[*i].book.id.as_str())
        .collect();
    let goes = |book: &BookEntry| !by_hand.contains(book.id.as_str());
    let merged = checked.merges.iter().flat_map(|&m| &prepared.merges[m]);
    let total = checked.file.len()
        + checked.groups.len()
        + prepared.folders.len()
        + merged.filter(|(book, _)| goes(book)).count();
    let mut run = Run {
        prepared,
        setting,
        keep,
        suffixes,
        journal,
        moved,
        control,
        progress: Progress::new(control, sink),
        done: 0,
        total,
        filed: Vec::new(),
        replaced: Vec::new(),
        discarded: Vec::new(),
        skipped: Vec::new(),
        folders_removed: 0,
        folders_left: 0,
        covers_left: 0,
    };
    run.tell(true);
    let go_on = |run: &mut Run<'_>| go_on(control, &|| run.tell(true));
    for group in &checked.groups {
        if !go_on(&mut run) {
            break;
        }
        let mut result = Ok(());
        if let Some(g) = &group.discard {
            result = run.discard(g, checked.discard);
        }
        if let (Ok(()), Some((g, item, partner))) = (&result, &group.replace)
            && !control.cancelled()
        {
            result = run.replace(g, *item, *partner);
        }
        // the book to keep went with its copy: nothing more is touched (review 010 #6)
        if let Err(error) = result {
            return sink(FilingEvent::Failed { error });
        }
        run.done += 1;
        run.tell(false);
    }
    // before the books: one of them may get a folder of that name (design 023 E10)
    let loose = checked
        .file
        .iter()
        .map(|(i, to)| (&items[*i].book, to.clone(), items[*i].book.id.as_str()));
    let merged = checked.merges.iter().flat_map(|&m| {
        let id = prepared.plan.merges[m].id.as_str();
        let books = prepared.merges[m].iter().filter(|(book, _)| goes(book));
        books.map(move |(book, to)| (book, checked.redirect.of(to.clone()), id))
    });
    if run.empty_folders() {
        for (book, to, reported) in loose.chain(merged) {
            if !go_on(&mut run) {
                break;
            }
            if let Err(error) = run.file(book, &to, reported) {
                return sink(FilingEvent::Failed { error });
            }
            run.done += 1;
            run.tell(false);
        }
    }
    if let Some(journal) = run.journal.take().filter(|_| !control.cancelled()) {
        journal.end();
    }
    run.tell(true);
    sink(FilingEvent::Done {
        filed: run.filed,
        replaced: run.replaced,
        discarded: run.discarded,
        skipped: run.skipped,
        folders_removed: run.folders_removed,
        folders_left: run.folders_left,
        covers_left: run.covers_left,
        cancelled: control.cancelled(),
    });
}

#[cfg(test)]
#[path = "tests_filing.rs"]
mod tests;
