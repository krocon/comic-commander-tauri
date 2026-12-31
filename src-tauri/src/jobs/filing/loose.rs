//! Loose books, more than one at a time (design 023): folders of one series are put together
//! ([`crate::filing::layout::merge`]), books without a series get one by hand, and the last run
//! is taken back ([`crate::filing::journal`]). Every book moves by the same rules as a loose one
//! ([`super::Run::file`]): renamed, never over a file that is there, with its cover images.

use super::*;
use crate::filing::journal::{Journal, Kind};
use crate::filing::layout::merge::Same;
use std::cell::OnceCell;
use unicode_normalization::UnicodeNormalization;

/// Folders that go into another one, in one plan.
pub const MAX_MERGES: usize = 5000;
/// Longest name of a series that is typed in (characters).
pub const MAX_SERIES_NAME: usize = 200;

/// The folder of a series whose books belong into another one (E6).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanMerge {
    pub id: String,
    /// For display only, like `to`.
    pub from: String,
    pub to: String,
    pub books: usize,
    /// Of these, how many stay: a file of their name is there.
    pub taken: usize,
    /// `false`: the names only look alike (E7) – nothing happens without a yes.
    pub sure: bool,
}

/// The run with books that can be taken back.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LastBooks {
    pub books: usize,
    pub started_ms: i64,
}

/// Books that get the same series, with the branch of each (E8).
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SeriesOrder {
    pub name: String,
    pub books: Vec<FileBook>,
}

/// A book and the folders below the category it goes into.
pub(super) type Going = (BookEntry, Vec<String>);

/// The folders `path` lies in and those below `from` are exchanged for `to`.
fn instead(path: &[String], from: &[String], to: &[String]) -> Option<Vec<String>> {
    let rest = path.strip_prefix(from)?;
    Some(to.iter().chain(rest).cloned().collect())
}

/// Folders joined with `/` are the id of a merge for the user, paths the one for the client.
fn id_of(base: &Path, folders: &[String]) -> String {
    let path = base.join(folders.iter().collect::<PathBuf>());
    scan::book_id(&path.to_string_lossy())
}

fn is_file_there(base: &Path, folders: &[String], name: &str) -> bool {
    let dir = base.join(folders.iter().collect::<PathBuf>());
    fs::symlink_metadata(dir.join(name)).is_ok()
}

/// The folders of one series, as they will be once the loose books are filed where the plan
/// says: those books go straight into the folder that stays.
pub(super) fn merge(
    plan: &mut Plan,
    targets: &mut [Vec<Option<Vec<String>>>],
    library: &[BookEntry],
    setting: &Setting<'_>,
    progress: &Progress<'_>,
) -> (Layout, Vec<Vec<Going>>) {
    let base = setting.base;
    let filed: HashMap<&str, &Vec<String>> = plan
        .items
        .iter()
        .zip(targets.iter())
        .filter_map(|(item, targets)| {
            Some((item.book.id.as_str(), targets.get(item.branch?)?.as_ref()?))
        })
        .collect();
    let mut stay: Vec<(&BookEntry, Vec<&str>)> = Vec::new();
    let mut places = Vec::with_capacity(library.len());
    for book in library {
        if let Some(folders) = filed.get(book.id.as_str()) {
            places.push(Place {
                folders: folders.iter().map(String::as_str).collect(),
                name: &book.name,
            });
        } else if let Some(folders) = folders_of(base, Path::new(&book.path)) {
            places.push(Place {
                folders: folders.clone(),
                name: &book.name,
            });
            stay.push((book, folders));
        }
    }
    let layout = Layout::learn(&places);
    let mut same = layout.same_series(&places);
    same.retain(|s| {
        !setting.is_aside(s.to.iter().map(String::as_str))
            && !setting.is_aside(s.from.iter().map(String::as_str))
    });
    // by the folder the books lie in
    let mut lying: BTreeMap<&[&str], Vec<&BookEntry>> = BTreeMap::new();
    for (book, folders) in &stay {
        lying.entry(folders).or_default().push(book);
    }
    let mut merges = Vec::new();
    let mut going = Vec::new();
    let mut claimed: HashSet<(Vec<String>, String)> = HashSet::new();
    for s in same.iter().filter(|_| !progress.control.cancelled()) {
        let from: Vec<&str> = s.from.iter().map(String::as_str).collect();
        let books: Vec<Going> = lying
            .range(from.as_slice()..)
            .take_while(|(folders, _)| folders.starts_with(&from))
            .flat_map(|(folders, books)| {
                let rest = folders[from.len()..].iter().map(|f| (*f).to_owned());
                let to: Vec<String> = s.to.iter().cloned().chain(rest).collect();
                books.iter().map(move |b| ((*b).clone(), to.clone()))
            })
            .collect();
        // only loose books would have gone there
        if (s.sure && books.is_empty()) || merges.len() == MAX_MERGES {
            continue;
        }
        let taken = books.iter().filter(|(book, to)| {
            is_file_there(base, to, &book.name) || !claimed.insert((to.clone(), book.name.clone()))
        });
        merges.push(PlanMerge {
            id: id_of(base, &s.from),
            from: s.from.join("/"),
            to: s.to.join("/"),
            taken: taken.count(),
            // a suggestion takes the loose ones along
            books: if s.sure { books.len() } else { s.books },
            sure: s.sure,
        });
        going.push(books);
        progress.tell(Step::Planning, merges.len(), same.len(), None, false);
    }
    drop(filed);
    straight(plan, targets, &same, base);
    plan.merges = merges;
    (layout, going)
}

/// Loose books go straight into the folder that stays, not into one that goes.
fn straight(plan: &mut Plan, targets: &mut [Vec<Option<Vec<String>>>], same: &[Same], base: &Path) {
    let sure: HashMap<&[String], &[String]> = same
        .iter()
        .filter(|s| s.sure)
        .map(|s| (s.from.as_slice(), s.to.as_slice()))
        .collect();
    for (item, targets) in plan.items.iter_mut().zip(targets) {
        for (shown, target) in item.targets.iter_mut().zip(targets) {
            let (Some(shown), Some(folders)) = (shown, target) else {
                continue;
            };
            let to = (1..=folders.len())
                .find_map(|n| instead(folders, &folders[..n], sure.get(&folders[..n])?));
            let Some(to) = to else { continue };
            let dir = base.join(to.iter().collect::<PathBuf>());
            *shown = PlanTarget {
                folder: to.join("/"),
                new: fs::symlink_metadata(dir).is_err(),
                taken: is_file_there(base, &to, &item.book.name),
            };
            *folders = to;
        }
    }
}

/// Books in folders of their own of which neither name says a series.
pub(super) fn without_series(base: &Path, library: &[BookEntry]) -> Vec<BookEntry> {
    let mut lying: BTreeMap<Vec<&str>, Vec<&BookEntry>> = BTreeMap::new();
    for book in library {
        if let Some(folders) = folders_of(base, Path::new(&book.path)) {
            lying.entry(folders).or_default().push(book);
        }
    }
    lying
        .into_iter()
        .filter_map(|(folders, books)| match (folders.last(), &books[..]) {
            (Some(folder), [book]) if name::is_only_numbered(folder, &book.name) => {
                Some((*book).clone())
            }
            _ => None,
        })
        .collect()
}

/// The last run with books, if any of it is still where it was put.
pub(super) fn last_books<'j>(last: Option<&'j Journal>, base: &Path) -> Option<&'j Journal> {
    last.filter(|j| j.head.kind == Kind::Books)
        .filter(|j| j.steps.iter().any(|s| is_there(base, &s.to)))
}

fn is_there(base: &Path, path: &[String]) -> bool {
    fs::symlink_metadata(base.join(path.iter().collect::<PathBuf>())).is_ok()
}

/// The last run backwards (E11): its books, each to where it came from.
pub(super) fn back(
    plan: &mut Plan,
    journal: Option<&Journal>,
    library: Vec<BookEntry>,
    setting: &Setting<'_>,
) -> Vec<Vec<Option<Vec<String>>>> {
    let Some(journal) = journal else {
        return Vec::new();
    };
    plan.branches = vec![PlanBranch {
        name: String::new(),
        shape: journal.head.shape,
    }];
    let mut listed: HashMap<Vec<String>, BookEntry> = library
        .into_iter()
        .filter_map(|b| {
            let mut place = folders_of(setting.base, Path::new(&b.path))?;
            place.push(&b.name);
            Some((place.into_iter().map(str::to_owned).collect(), b))
        })
        .collect();
    // some file systems list a name in another form than it was given (macOS: `a` + `¨`)
    let nfc =
        |path: &[String]| -> Vec<String> { path.iter().map(|name| name.nfc().collect()).collect() };
    let forms: HashMap<Vec<String>, Vec<String>> =
        listed.keys().map(|k| (nfc(k), k.clone())).collect();
    let mut targets = Vec::new();
    // backwards: a book that moved twice goes back to where it was last
    for step in journal.steps.iter().rev() {
        let Some((name, folders)) = step.from.split_last() else {
            continue;
        };
        // it was moved on, or removed, since
        let other_form = || {
            // only where both are one place: on Linux and Windows, that is another book
            let is_one = is_there(setting.base, &step.to);
            forms.get(&nfc(&step.to)).filter(|_| is_one)
        };
        let found = listed.remove(&step.to);
        let Some(book) = found.or_else(|| listed.remove(other_form()?)) else {
            continue;
        };
        if setting.is_aside(folders.iter().map(String::as_str)) {
            continue;
        }
        if plan.items.len() == MAX_ITEMS {
            plan.more += 1;
            continue;
        }
        plan.items.push(PlanItem {
            book,
            branch: Some(0),
            targets: vec![Some(PlanTarget {
                folder: folders.join("/"),
                new: !is_there(setting.base, folders),
                taken: is_file_there(setting.base, folders, name),
            })],
            problem: None,
        });
        targets.push(vec![Some(folders.to_vec())]);
    }
    targets
}

/// The folders of the orders by their place in the plan.
pub(super) fn check_merges(plan: &Plan, orders: &Orders) -> Result<Vec<usize>, FsError> {
    let known: HashMap<&str, usize> = plan
        .merges
        .iter()
        .enumerate()
        .map(|(i, m)| (m.id.as_str(), i))
        .collect();
    if orders.folders.len() > plan.merges.len() {
        return Err(unknown());
    }
    let mut chosen = Vec::with_capacity(orders.folders.len());
    for id in &orders.folders {
        let &i = known.get(id.as_str()).ok_or_else(unknown)?;
        if plan.merges[i].taken >= plan.merges[i].books {
            return Err(refused("the places are taken"));
        }
        chosen.push(i);
    }
    // in the order of the plan, whatever the order of the request
    chosen.sort_unstable();
    if chosen.windows(2).any(|w| w[0] == w[1]) {
        return Err(refused("a folder is named twice"));
    }
    Ok(chosen)
}

/// Where the books get to when `chosen` folders go into others – a folder that takes others may
/// go itself.
pub(super) struct Redirect(Vec<(Vec<String>, Vec<String>)>);

impl Redirect {
    pub(super) fn new(plan: &Plan, chosen: &[usize]) -> Self {
        // names of folders have no `/`
        let split = |s: &str| s.split('/').map(str::to_owned).collect();
        let pair = |&i: &usize| (split(&plan.merges[i].from), split(&plan.merges[i].to));
        Self(chosen.iter().map(pair).collect())
    }

    pub(super) fn of(&self, mut folders: Vec<String>) -> Vec<String> {
        for _ in 0..self.0.len().min(4) {
            let next = self
                .0
                .iter()
                .find_map(|(from, to)| instead(&folders, from, to));
            match next {
                Some(next) => folders = next,
                None => break,
            }
        }
        folders
    }
}

/// The folder for books that get the series `name` by hand (E8).
pub(super) fn folder_for(
    prepared: &Prepared,
    order: &SeriesOrder,
    branch: usize,
    known: &OnceCell<Option<String>>,
) -> Result<Vec<String>, FsError> {
    let named = known.get_or_init(|| {
        let short = order.name.chars().count() <= MAX_SERIES_NAME;
        name::folder_name(&order.name).filter(|_| short)
    });
    let no = || refused("no name for a series");
    let layout = prepared.layout.as_ref().ok_or_else(no)?;
    let text = named.as_ref().ok_or_else(no)?;
    let named = Named::of_series(text);
    let mut target = layout.target(branch, &named, Hint::default(), prepared.shape);
    // the same words, and yet another series: `King Kong` was typed, `King und Kong` is there
    let is_other = target
        .as_ref()
        .and_then(|t| t.folders.last())
        .is_some_and(|f| {
            name::key(f) == name::key(text) && name::series_key(f) != name::series_key(text)
        });
    if is_other {
        target = layout.target_of(branch, text, prepared.shape);
    }
    Ok(target.ok_or_else(no)?.folders)
}
