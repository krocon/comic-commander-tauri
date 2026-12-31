//! The import folder, loose books and empty folders (design 021): what the job
//! [`crate::jobs::filing`] needs of the app. Only a host with an import folder in its
//! configuration offers it – the server (`CC_IMPORT_DIR`, E1).
//!
//! The last plan stays here with its paths; a browser gets it without them and names it by its
//! id. It is carried out once.

use super::regroup::Follow;
use super::{AppCore, Category, cover_suffixes, lock};
use crate::duplicates::cache::DupCache;
use crate::duplicates::cache::store::{self, Limits, Store};
use crate::duplicates::{fingerprint, move_dir};
use crate::error::{FsError, FsErrorCode};
use crate::filing::journal::Kind;
use crate::filing::layout::Shape;
use crate::jobs::filing::{self as job, FilingEvent, Orders, Plan, Prepared, Setting, Source};
use crate::jobs::{Alive, Broadcast, Control, books_of, dedupe};
use crate::model::BookEntry;
use crate::platform::FileStamp;
use crate::scan::book_id;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

/// The listeners of the running job, with its id.
type Bus = (String, Arc<Broadcast<FilingEvent>>);
/// Title pages known from covers: path → size, time, pHash.
type Titles = HashMap<String, (u64, Option<i64>, u64)>;

#[derive(Default)]
pub(super) struct Filing {
    bus: Mutex<Option<Bus>>,
    plan: Mutex<Option<Arc<Prepared>>>,
    titles: Mutex<Titles>,
}

/// The folders of a run, checked.
pub(super) struct Folders {
    pub(super) base: PathBuf,
    imports: PathBuf,
    duplicates: Option<PathBuf>,
    keep: HashSet<PathBuf>,
    aside: Vec<PathBuf>,
}

impl Folders {
    pub(super) fn setting<'a>(
        &'a self,
        extensions: &'a [String],
        allowed: &'a (dyn Fn(&Path) -> bool + Sync),
    ) -> Setting<'a> {
        Setting {
            base: &self.base,
            imports: Some(&self.imports),
            duplicates: self.duplicates.as_deref(),
            keep: self.keep.clone(),
            aside: self.aside.clone(),
            extensions,
            allowed,
        }
    }
}

impl Prepared {
    /// Its category still has the folder the plan was made for.
    fn is_for(&self, category: &Category) -> bool {
        self.plan.category_id == category.id && self.base == Path::new(&category.base_dir)
    }
}

fn nothing_done(cancelled: bool) -> FilingEvent {
    FilingEvent::Done {
        filed: Vec::new(),
        replaced: Vec::new(),
        discarded: Vec::new(),
        skipped: Vec::new(),
        folders_removed: 0,
        folders_left: 0,
        covers_left: 0,
        cancelled,
    }
}

impl AppCore {
    /// The import folder of the configuration, checked against the categories of now and
    /// marked; made when it is missing.
    pub fn check_import_folder(&self) -> Result<PathBuf, FsError> {
        let dir =
            self.options.import_dir.as_deref().ok_or_else(|| {
                FsError::new(FsErrorCode::InvalidImportDir, "no import folder", None)
            })?;
        let categories: Vec<PathBuf> = self
            .current_categories()
            .categories
            .iter()
            .map(|c| PathBuf::from(&c.base_dir))
            .collect();
        let mut own: Vec<&Path> = vec![&self.dirs.config, &self.dirs.cache];
        own.extend(self.options.duplicates_move_dir.as_deref());
        move_dir::prepare_as(&move_dir::IMPORTS, dir, true, &categories, &own)
    }

    pub(super) fn filing_folders(&self, category: &Category) -> Result<Folders, FsError> {
        self.check_library(&category.base_dir)?;
        let imports = self.check_import_folder()?;
        // set but not usable (not mounted): nothing is replaced, everything else goes on
        let duplicates = self.duplicates_folder().ok();
        let mut keep = self.folders_that_stay();
        keep.insert(imports.clone());
        keep.extend(duplicates.clone());
        Ok(Folders {
            base: PathBuf::from(&category.base_dir),
            imports,
            duplicates,
            keep,
            aside: self.set_aside().cloned().collect(),
        })
    }

    /// The import folder and the duplicates folder as they are written in the configuration.
    fn set_aside(&self) -> impl Iterator<Item = &PathBuf> {
        [&self.options.import_dir, &self.options.duplicates_move_dir]
            .into_iter()
            .flatten()
    }

    /// Folders that are never removed, however empty: as they are written in the
    /// configuration. Marked ones stay anyway ([`crate::scan::is_marked`]).
    pub(super) fn folders_that_stay(&self) -> HashSet<PathBuf> {
        let bases = self.current_categories().categories;
        self.set_aside()
            .cloned()
            .chain(bases.into_iter().map(|c| PathBuf::from(c.base_dir)))
            .collect()
    }

    /// Makes a plan in the background (E7): it changes nothing. The end is `planned` with the
    /// plan, which [`Self::start_filing`] carries out. `undo`: the last run backwards, of loose
    /// books only (design 023 E11).
    pub fn start_filing_plan(
        self: &Arc<Self>,
        category_id: &str,
        source: Source,
        shape: Option<Shape>,
        undo: bool,
        sink: job::Sink,
    ) -> Result<String, FsError> {
        if source == Source::Regroup {
            return self.start_regroup_plan(category_id, None, shape, undo, sink);
        }
        let category = self.find_category(category_id)?;
        let folders = self.filing_folders(&category)?;
        self.run_filing(sink, move |me, id, control, send| {
            let Some(library) = me.listed_for_a_plan(&category, control, send) else {
                return;
            };
            let listed: Vec<String> = library.iter().map(|b| b.path.clone()).collect();
            let live = me.category_ids();
            let live = live.iter().map(String::as_str).collect();
            let (cache, store) =
                store::load(&me.dirs.cache, &category.id, &live, Limits::default());
            let cache = Mutex::new(cache);
            let covers = me.covers();
            let title_of = |b: &BookEntry| -> Option<u64> {
                if let Some(title) = lock(&cache).title(&b.path, b.size) {
                    return Some(title);
                }
                let state = (b.size, b.modified_ms);
                if let Some((size, time, title)) = lock(&me.filing.titles).get(&b.path)
                    && (*size, *time) == state
                {
                    return Some(*title);
                }
                let cover = covers.cached(Path::new(&b.path), &category.thumbs_dims)?;
                let title = fingerprint::guess(&cover)?;
                lock(&me.filing.titles).insert(b.path.clone(), (state.0, state.1, title));
                Some(title)
            };
            let allowed = me.registry.allows_many();
            let last = me.last_run(&category).filter(|_| source == Source::Loose);
            let request = job::Request {
                id,
                category_id: &category.id,
                source,
                shape,
                undo,
                last: last.as_ref(),
            };
            let setting = folders.setting(&category.book_extensions, &allowed);
            let made = job::plan(
                &request, &setting, library, &cache, &title_of, control, send,
            );
            me.save_what_was_read(&cache, store, &listed);
            me.keep_the_plan(made, control, send);
        })
    }

    /// The books of the category for a new plan; `None`: the run is over, and that was told.
    pub(super) fn listed_for_a_plan(
        &self,
        category: &Category,
        control: &Control,
        send: &(dyn Fn(FilingEvent) + Sync),
    ) -> Option<Vec<BookEntry>> {
        // whatever was planned before: the folders may look different now
        *lock(&self.filing.plan) = None;
        let books = books_of(
            &self.dirs.cache,
            &category.base_dir,
            &category.book_extensions,
            control,
        );
        match books {
            Ok(mut library) => {
                // the list of an older scan may hold what lies there; as written in the
                // configuration
                library.retain(|b| {
                    let path = Path::new(&b.path);
                    !self.set_aside().any(|dir| path.starts_with(dir))
                });
                Some(library)
            }
            Err(_) if control.cancelled() => {
                send(nothing_done(true));
                None
            }
            Err(e) => {
                let error = FsError::new(e.code, "the category cannot be read", None);
                send(FilingEvent::Failed { error });
                None
            }
        }
    }

    pub(super) fn keep_the_plan(
        &self,
        made: Result<Prepared, FsError>,
        control: &Control,
        send: &(dyn Fn(FilingEvent) + Sync),
    ) {
        match made {
            Ok(prepared) => {
                let plan = prepared.plan.clone();
                // kept before anybody hears of it: who carries it out finds it
                *lock(&self.filing.plan) = Some(Arc::new(prepared));
                send(FilingEvent::Planned { plan });
            }
            Err(_) if control.cancelled() => send(nothing_done(true)),
            Err(e) => send(FilingEvent::Failed {
                error: FsError::new(e.code, "no plan could be made", None),
            }),
        }
    }

    /// What was read of the library's books saves the next search time; new books get another
    /// path anyway. Beside a search that runs now it is only added: tidying up is for its end.
    pub(super) fn save_what_was_read(
        &self,
        cache: &Mutex<DupCache>,
        mut store: Store,
        listed: &[String],
    ) {
        let mut cache = lock(cache);
        let listed: HashSet<&str> = listed.iter().map(String::as_str).collect();
        let mut changed = cache.take_changed();
        changed.retain(|(path, ..)| listed.contains(path.as_str()));
        if changed.is_empty() {
            return;
        }
        // a cache that cannot be written costs the next run time, nothing else
        if lock(&self.dup_bus).is_some() {
            let _ = store.append(&changed);
        } else {
            cache.put_back(changed);
            let live = self.category_ids();
            let live = live.iter().map(String::as_str).collect();
            let _ = store.finish(&mut cache, &listed, &live);
        }
    }

    pub(super) fn category_ids(&self) -> Vec<String> {
        let all = self.current_categories().categories;
        all.into_iter().map(|c| c.id).collect()
    }

    /// The last plan of this category that was not carried out yet.
    pub fn kept_filing_plan(&self, category_id: &str) -> Option<Arc<Plan>> {
        let category = self.find_category(category_id).ok()?;
        lock(&self.filing.plan)
            .as_ref()
            .filter(|p| p.is_for(&category))
            .map(|p| p.plan.clone())
    }

    /// What the plan `plan_id` is about, while it is kept.
    pub fn planned_source(&self, plan_id: &str) -> Option<Source> {
        let kept = lock(&self.filing.plan);
        let plan = kept.as_ref().filter(|p| p.plan.id == plan_id)?;
        Some(plan.plan.source)
    }

    /// Carries out what the user decided on the plan `plan_id` (E7–E12), once. `plan_expired`:
    /// it is not the last plan, or it was carried out.
    pub fn start_filing(
        self: &Arc<Self>,
        plan_id: &str,
        orders: &Orders,
        sink: job::Sink,
    ) -> Result<String, FsError> {
        let expired = || {
            FsError::new(
                FsErrorCode::PlanExpired,
                "the plan is not valid any more",
                None,
            )
        };
        let prepared = lock(&self.filing.plan)
            .clone()
            .filter(|p| p.plan.id == plan_id)
            .ok_or_else(expired)?;
        let category = self.find_category(&prepared.plan.category_id)?;
        if !prepared.is_for(&category) {
            return Err(expired());
        }
        let checked = job::check(&prepared, orders)?;
        let folders = self.filing_folders(&category)?;
        // two jobs that move books never run at the same time
        let moving = self.jobs.start(dedupe::KIND)?;
        let slot = prepared.clone();
        let started = self.run_filing(sink, move |me, _, control, send| {
            let _moving = moving;
            if prepared.plan.source == Source::Regroup {
                return me.regroup(&category, &prepared, &checked, &folders, control, send);
            }
            let suffixes = cover_suffixes(&category);
            let allowed = me.registry.allows_many();
            // new books bring nothing along but a position; everything that is known of a book
            // of the library goes with it (design 023 E12)
            let loose = prepared.plan.source == Source::Loose;
            let follow =
                loose.then(|| Mutex::new(Follow::new(me, &category, &folders.base, control)));
            let shape = prepared.plan.branches.first().map(|b| b.shape);
            let mut writer = (loose && !prepared.plan.undo).then(|| {
                let shape = shape.unwrap_or(Shape::Series);
                me.journal_of(&category, Kind::Books, "", shape)
            });
            let paths: Mutex<Vec<(String, String)>> = Mutex::new(Vec::new());
            let moved = |from: &Path, to: &Path, before: Option<&FileStamp>| {
                if let Some(follow) = &follow {
                    return lock(follow).book(from, to, before);
                }
                let id = |p: &Path| book_id(&p.to_string_lossy());
                lock(&paths).push((id(from), id(to)));
            };
            // told after the reading positions followed: the browser loads them then
            let last = Mutex::new(None);
            job::apply(
                &prepared,
                &checked,
                &folders.setting(&category.book_extensions, &allowed),
                &suffixes,
                writer.as_mut(),
                &moved,
                control,
                &|e| match e {
                    FilingEvent::Progress { .. } => send(e),
                    end => *lock(&last) = Some(end),
                },
            );
            me.positions_follow(&lock(&paths));
            if let Some(follow) = &follow {
                lock(follow).save(true);
            }
            if prepared.plan.undo {
                me.strike_off_what_is_back(&category);
            }
            if let Some(end) = lock(&last).take() {
                send(end);
            }
        })?;
        // carried out once; a plan made in the meantime stays
        let mut plan = lock(&self.filing.plan);
        if plan.as_ref().is_some_and(|p| Arc::ptr_eq(p, &slot)) {
            *plan = None;
        }
        Ok(started)
    }

    /// Books that have a new path keep their reading position.
    pub(super) fn positions_follow(&self, moved: &[(String, String)]) {
        self.with_reading(|reading| {
            let mut changed = false;
            for (from, to) in moved {
                changed |= reading.follow(from, to);
            }
            if changed {
                // a position that cannot be written costs a page number, no book
                let _ = reading.save(&self.dirs.config);
            }
        });
    }

    /// Joins the running job, as [`Self::attach_duplicates_while`].
    pub fn attach_filing_while(&self, sink: job::Sink, alive: Option<Alive>) -> Option<String> {
        let (id, bus) = lock(&self.filing.bus).clone()?;
        bus.subscribe_while(sink, alive).then_some(id)
    }

    /// Title pages known from covers go along with their books.
    pub(super) fn titles_follow(&self, moved: &[(String, String)]) {
        let mut titles = lock(&self.filing.titles);
        for (from, to) in moved {
            if let Some(title) = titles.remove(from) {
                titles.insert(to.clone(), title);
            }
        }
    }

    pub(super) fn run_filing(
        self: &Arc<Self>,
        sink: job::Sink,
        work: impl FnOnce(&Arc<Self>, &str, &Control, &(dyn Fn(FilingEvent) + Sync)) + Send + 'static,
    ) -> Result<String, FsError> {
        let running = self.jobs.start(job::KIND)?;
        let id = running.id.clone();
        let bus = Broadcast::new();
        bus.subscribe(sink);
        *lock(&self.filing.bus) = Some((id.clone(), bus.clone()));
        let me = self.clone();
        std::thread::spawn(move || {
            let control = running.control.clone();
            let send = |e: FilingEvent| bus.send(e);
            let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                work(&me, &running.id, &control, &send)
            }));
            if outcome.is_err() {
                // the UI must leave its running state (review 007 #1)
                send(FilingEvent::Failed {
                    error: FsError::new(FsErrorCode::Io, "the job failed", None),
                });
            }
            *lock(&me.filing.bus) = None;
            drop(running);
            bus.close();
        });
        Ok(id)
    }
}

#[cfg(test)]
#[path = "filing_tests.rs"]
pub(super) mod tests;
