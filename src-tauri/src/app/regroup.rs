//! Series folders into another order (design 022): what the job [`crate::jobs::filing::regroup`]
//! needs of the app, and what must go along with a book that lies elsewhere – here and after
//! loose books were grouped (023) – its reading
//! position, its covers, what the duplicate search and the scan know of it. All of that hangs
//! on the path; read anew for 100 000 books on a NAS it would take days.

use super::filing::Folders;
use super::{AppCore, Category, lock};
use crate::categories::ThumbsDim;
use crate::duplicates::cache::store::{self, Limits, Store};
use crate::duplicates::cache::{DupCache, Key};
use crate::error::{FsError, FsErrorCode};
use crate::filing::journal::{self, Head, Journal, Kind, Step, Writer};
use crate::filing::layout::Shape;
use crate::jobs::filing::regroup::{self, Ask};
use crate::jobs::filing::{self as job, Checked, FilingEvent, Prepared};
use crate::jobs::{Control, books_of};
use crate::model::BookEntry;
use crate::platform::{FileStamp, file_stamp};
use crate::scan::book_id;
use crate::{paths, scan_cache};
use std::collections::{HashMap, HashSet};
use std::path::{MAIN_SEPARATOR, Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// What is known is written this often while the folders move: a process that dies costs at
/// most this much of it. The positions and the covers go along at once.
const SAVE_EVERY: Duration = Duration::from_secs(60);
/// A scan that runs at the end is asked to stop, and waited for at most this long.
const SCAN_ENDS_WITHIN: Duration = Duration::from_secs(20);

/// A file right before and after it was renamed itself; `None`: a folder above it was.
type States = Option<(Key, Key)>;

/// The books of a category, and what moved of them.
struct Shelf {
    category: Category,
    /// By path.
    books: Vec<BookEntry>,
    /// Old path → the book as it is listed from now on.
    moved: HashMap<String, BookEntry>,
    /// Old and new path of what the duplicate search was not told yet; of a book that was
    /// renamed itself, its state before and after.
    news: Vec<(String, String, States)>,
    prints: Option<(Mutex<DupCache>, Store)>,
}

/// Takes what is known of the books along while they or their folders move.
pub(super) struct Follow<'a> {
    core: &'a AppCore,
    base: &'a Path,
    /// All sizes of all categories.
    dims: Vec<ThumbsDim>,
    shelves: Vec<Shelf>,
    saved: Instant,
}

impl<'a> Follow<'a> {
    /// `category` and every other one whose list may hold some of the same books.
    pub(super) fn new(
        core: &'a AppCore,
        category: &Category,
        base: &'a Path,
        control: &Control,
    ) -> Self {
        let mut dims: Vec<ThumbsDim> = Vec::new();
        let mut shelves = Vec::new();
        for c in core.current_categories().categories {
            for dim in &c.thumbs_dims {
                if !dims
                    .iter()
                    .any(|d| (d.width, d.height) == (dim.width, dim.height))
                {
                    dims.push(dim.clone());
                }
            }
            let other = Path::new(&c.base_dir);
            let books = if c.id == category.id {
                books_of(&core.dirs.cache, &c.base_dir, &c.book_extensions, control).ok()
            } else if other.starts_with(base) || base.starts_with(other) {
                scan_cache::read(&core.dirs.cache, &c.base_dir, &c.book_extensions).map(|s| s.books)
            } else {
                None
            };
            let Some(mut books) = books else { continue };
            books.sort_unstable_by(|a, b| a.path.cmp(&b.path));
            shelves.push(Shelf {
                category: c,
                books,
                moved: HashMap::new(),
                news: Vec::new(),
                prints: None,
            });
        }
        Follow {
            core,
            base,
            dims,
            shelves,
            saved: Instant::now(),
        }
    }

    /// A folder with all of its books.
    fn moved(&mut self, step: &Step, partly: bool) {
        let dir = |folders: &[String]| {
            let path = self.base.join(folders.iter().collect::<PathBuf>());
            format!("{}{MAIN_SEPARATOR}", path.to_string_lossy())
        };
        self.follow(&dir(&step.from), &dir(&step.to), partly, None);
    }

    /// One book (design 023 E12), and the state it was in right before.
    pub(super) fn book(&mut self, from: &Path, to: &Path, before: Option<&FileStamp>) {
        let now = file_stamp(to);
        let states = before.and_then(Key::of).zip(now.as_ref().and_then(Key::of));
        self.follow(
            &from.to_string_lossy(),
            &to.to_string_lossy(),
            false,
            states,
        );
    }

    /// `from` ends with a separator: the books below it; else it is the one book.
    fn follow(&mut self, from: &str, to: &str, partly: bool, states: States) {
        let whole = from.ends_with(MAIN_SEPARATOR);
        let covers = self.core.covers();
        let mut ids = Vec::new();
        let mut names = Vec::new();
        for shelf in &mut self.shelves {
            let start = shelf.books.partition_point(|b| b.path.as_str() < from);
            let books = shelf.books[start..]
                .iter()
                .take_while(|b| b.path == from || (whole && b.path.starts_with(from)));
            for old in books {
                let path = format!("{to}{}", &old.path[from.len()..]);
                let place = Path::new(&path);
                if partly && !place.is_file() {
                    continue;
                }
                // the same book in the list of another category went along already
                covers.follow(old, place, &self.dims);
                ids.push((old.id.clone(), book_id(&path)));
                names.push((old.path.clone(), path.clone()));
                // out of a category that lies in this one: its next scan notices
                let base = Path::new(&shelf.category.base_dir);
                let Some(rel_path) = paths::rel_display(base, place) else {
                    continue;
                };
                shelf.news.push((old.path.clone(), path.clone(), states));
                shelf.moved.insert(
                    old.path.clone(),
                    BookEntry {
                        id: book_id(&path),
                        rel_path,
                        path,
                        ..old.clone()
                    },
                );
            }
        }
        self.core.positions_follow(&ids);
        self.core.titles_follow(&names);
        if self.saved.elapsed() >= SAVE_EVERY {
            self.save(false);
        }
    }

    /// Writes the lists and what the duplicate search knows. A cache that cannot be written
    /// costs time later on, nothing else.
    pub(super) fn save(&mut self, end: bool) {
        let core = self.core;
        for shelf in self.shelves.iter_mut().filter(|s| !s.moved.is_empty()) {
            let c = &shelf.category;
            if end {
                core.end_scan_of(c);
            }
            let cache = scan_cache::read(&core.dirs.cache, &c.base_dir, &c.book_extensions);
            let mut listed = Vec::new();
            if let Some(mut cache) = cache {
                scan_cache::follow(&mut cache.books, &shelf.moved);
                let _ = scan_cache::write(&core.dirs.cache, &cache);
                listed = cache.books.into_iter().map(|b| b.path).collect();
            }
            if listed.is_empty() {
                let new = |b: &BookEntry| {
                    let to = shelf.moved.get(&b.path).unwrap_or(b);
                    to.path.clone()
                };
                listed = shelf.books.iter().map(new).collect();
            }
            let (prints, mut store) = shelf.prints.take().unwrap_or_else(|| {
                let live = core.category_ids();
                let live = live.iter().map(String::as_str).collect();
                let (prints, store) =
                    store::load(&core.dirs.cache, &c.id, &live, Limits::default());
                (Mutex::new(prints), store)
            });
            for (from, to, states) in shelf.news.drain(..) {
                match states {
                    Some((before, now)) => lock(&prints).follow_renamed(&from, &to, &before, &now),
                    None => lock(&prints).follow(&from, &to),
                };
            }
            if end {
                core.save_what_was_read(&prints, store, &listed);
                core.forget_found_duplicates(&c.id);
            } else {
                let changed = lock(&prints).take_changed();
                if store.append(&changed).is_err() {
                    lock(&prints).put_back(changed);
                }
                shelf.prints = Some((prints, store));
            }
        }
        self.saved = Instant::now();
    }
}

impl AppCore {
    /// Makes a plan as [`Self::start_filing_plan`]: `shape` is the order wanted, `None`: only
    /// what is there is looked at; `area` the id of a top folder; `undo`: the last run backwards.
    pub fn start_regroup_plan(
        self: &Arc<Self>,
        category_id: &str,
        area: Option<&str>,
        shape: Option<Shape>,
        undo: bool,
        sink: job::Sink,
    ) -> Result<String, FsError> {
        if shape == Some(Shape::Flat) {
            return Err(FsError::new(
                FsErrorCode::InvalidPath,
                "series keep their folders",
                None,
            ));
        }
        let category = self.find_category(category_id)?;
        let folders = self.filing_folders(&category)?;
        let area = area.map(str::to_owned);
        self.run_filing(sink, move |me, id, control, send| {
            let Some(library) = me.listed_for_a_plan(&category, control, send) else {
                return;
            };
            let allowed = me.registry.allows_many();
            let made = regroup::plan(
                &Ask {
                    id,
                    category_id: &category.id,
                    area: area.as_deref(),
                    shape,
                    undo,
                },
                &folders.setting(&category.book_extensions, &allowed),
                &library,
                me.last_run(&category).as_ref(),
                control,
                send,
            );
            me.keep_the_plan(made, control, send);
        })
    }

    /// What the last run moved, folders or books.
    pub(super) fn last_run(&self, category: &Category) -> Option<Journal> {
        let base = Path::new(&category.base_dir);
        journal::read(&self.dirs.config, &category.id, base)
    }

    /// Where a new run is written down.
    pub(super) fn journal_of(
        &self,
        category: &Category,
        kind: Kind,
        area: &str,
        shape: Shape,
    ) -> Writer {
        let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH);
        let head = Head {
            version: journal::VERSION,
            category: category.id.clone(),
            base: category.base_dir.clone(),
            kind,
            area: area.to_owned(),
            shape,
            started_ms: now.map_or(0, |d| d.as_millis() as i64),
        };
        Writer::new(&self.dirs.config, head)
    }

    /// After a run was taken back: what is where it was before, or gone, cannot be taken back
    /// again. A share that went away meanwhile has neither the old places nor the new ones – then
    /// everything can still be taken back.
    pub(super) fn strike_off_what_is_back(&self, category: &Category) {
        let base = Path::new(&category.base_dir);
        let place = |path: &[String]| base.join(path.iter().collect::<PathBuf>());
        let is_gone = |path: &[String]| {
            let meta = place(path).symlink_metadata();
            matches!(meta, Err(e) if e.kind() == std::io::ErrorKind::NotFound)
        };
        let Some(last) = journal::read(&self.dirs.config, &category.id, base) else {
            return;
        };
        let steps = last.steps.iter();
        let gone: HashSet<&[String]> = steps
            .map(|s| s.to.as_slice())
            .filter(|to| is_gone(to))
            .collect();
        // asked after the new places: whoever answers now answered then
        if last
            .steps
            .iter()
            .any(|s| place(&s.from).symlink_metadata().is_ok())
        {
            let stays = |s: &Step| !gone.contains(s.to.as_slice());
            let _ = journal::retain(&self.dirs.config, &category.id, base, &stays);
        }
    }

    /// Carries out a checked plan; the last event comes when everything went along.
    pub(super) fn regroup(
        &self,
        category: &Category,
        prepared: &Prepared,
        checked: &Checked,
        folders: &Folders,
        control: &Control,
        send: &(dyn Fn(FilingEvent) + Sync),
    ) {
        let Some(plan) = &prepared.plan.regroup else {
            return;
        };
        let area = plan
            .areas
            .iter()
            .find(|a| Some(&a.id) == plan.area.as_ref());
        let area = area.map_or("", |a| a.name.as_str());
        let mut writer = plan
            .shape
            .map(|shape| self.journal_of(category, Kind::Folders, area, shape));
        let allowed = self.registry.allows_many();
        let mut follow = Follow::new(self, category, &folders.base, control);
        let last = Mutex::new(None);
        regroup::apply(
            prepared,
            checked,
            &folders.setting(&category.book_extensions, &allowed),
            writer.as_mut(),
            &mut |step, partly| follow.moved(step, partly),
            control,
            &|e| match e {
                FilingEvent::Progress { .. } => send(e),
                end => *lock(&last) = Some(end),
            },
        );
        follow.save(true);
        if plan.undo {
            self.strike_off_what_is_back(category);
        }
        if let Some(end) = lock(&last).take() {
            send(end);
        }
    }

    /// Ends a running scan of `category`: it would write a list with the old places over the
    /// new one. Whoever watches it opens the category again.
    fn end_scan_of(&self, category: &Category) {
        let key = scan_cache::cache_key(&category.base_dir, &category.book_extensions);
        let since = Instant::now();
        while self.hub.running_keys().contains(&key) && since.elapsed() < SCAN_ENDS_WITHIN {
            self.hub.cancel(&category.id);
            std::thread::sleep(Duration::from_millis(50));
        }
    }
}

#[cfg(test)]
#[path = "regroup_tests.rs"]
mod tests;
