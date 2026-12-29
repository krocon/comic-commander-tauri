//! The app without a host (design 016 E3): what Comic Commander does with its folders –
//! categories, scans, the registry of listed books, covers, the reader, reading positions and
//! jobs.
//!
//! Two thin hosts sit on top: the Tauri commands of the desktop app ([`crate::commands`]) and
//! the HTTP server for a NAS (crate `comic-commander-server`). They only translate – a
//! `Channel` or an event stream into a sink, an `AppHandle` or the environment into [`Dirs`] –
//! so both behave alike and this module is tested without either.
//!
//! Everything here blocks (files, locks): hosts call it off their async runtime.

use crate::book_registry::BookRegistry;
use crate::categories::{self, CategoriesConfig, CategoriesLoaded, Category};
use crate::cover::{self, CoverService, Reply};
use crate::duplicates::model::{DupEvent, DupOptions, KeptSearch, Relation};
use crate::duplicates::{covers, move_dir, script};
use crate::error::{FsError, FsErrorCode};
use crate::exports;
use crate::filing::empty;
use crate::folders::{self, FolderListing};
use crate::jobs::dedupe::{self, DedupeEvent, DedupeGroup};
use crate::jobs::thumbs::{self, JobEvent};
use crate::jobs::{Broadcast, JobHub, duplicates as dup_job};
use crate::keymap_file::{self, KeymapOverrides};
use crate::legacy_import::{self, LegacyImport};
use crate::model::{CacheUsage, OpenedBooks};
use crate::reader::model::OpenedBook;
use crate::reader::{self, ReaderService};
use crate::reading_state::{ReadingPosition, ReadingState};
use crate::scan_hub::{self, ScanEvent, ScanHub, Target};
use crate::settings::{self, Effective, ImportReport, LoadedSettings, SettingsWarning};
use crate::{opener, paths, scan, scan_cache};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, OnceLock};

mod filing;
mod regroup;

/// The pseudo category of files the system handed to the app (design 012 E1). Shaped like a
/// category id so every command takes it; `save_categories` never stores this id
/// (`categories::RESERVED_ID`, review 010 #4) and `find_category` does not know it – nothing is
/// scanned, no cover is served for it.
pub const OPENED_CATEGORY: &str = categories::RESERVED_ID;
/// Files taken from one hand-over.
pub const MAX_OPENED: usize = 50;

/// Where the app keeps its files – never inside the comic folders (legacy §10.2).
#[derive(Debug, Clone)]
pub struct Dirs {
    /// `categories.json`, `reading-state.json`, `keymap.json`.
    pub config: PathBuf,
    /// Scans, covers, unpacked pages.
    pub cache: PathBuf,
}

/// What differs between the hosts.
#[derive(Debug, Clone)]
pub struct Options {
    /// The folders the categories must lie in (design 016 E9). `None` = anywhere: the desktop
    /// app, where the person at the keyboard owns the files.
    pub library_roots: Option<Vec<PathBuf>>,
    /// Books the reader keeps open at once.
    pub max_open_books: usize,
    /// Covers may also be written next to the books when the user switches that on (design 009
    /// E6). `false` = never: a server writes only into its own folders.
    pub library_writes: bool,
    /// The duplicates folder of a server (design 018 C.3), checked at its start. The desktop app
    /// takes it from the settings instead; a server without it moves nothing.
    pub duplicates_move_dir: Option<PathBuf>,
    /// The import folder of a server (design 021 E1). `None` – always in the desktop app: no
    /// import, no filing, no removing of empty folders.
    pub import_dir: Option<PathBuf>,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            library_roots: None,
            max_open_books: reader::MAX_SESSIONS,
            // fail closed: a host says so when it may write next to the books (review 010)
            library_writes: false,
            duplicates_move_dir: None,
            import_dir: None,
        }
    }
}

/// The listeners of the running thumbnail job, with its id.
type ThumbsBus = (String, Arc<Broadcast<JobEvent>>);
/// The listeners of the running duplicate search, with its id (design 010 §8).
type DupBus = (String, Arc<Broadcast<DupEvent>>);
/// The listeners of the job that takes copies away, with its id (design 018 C.3).
type DedupeBus = (String, Arc<Broadcast<DedupeEvent>>);

pub struct AppCore {
    dirs: Dirs,
    options: Options,
    /// The categories as last loaded/saved.
    categories: Mutex<Option<CategoriesConfig>>,
    /// One `save_categories` at a time: file and memory stay alike (review 002 #5).
    save_lock: Mutex<()>,
    hub: ScanHub,
    /// Books the scans listed – the only ones covers, pages and downloads are served for
    /// (design 003 E1).
    registry: Arc<BookRegistry>,
    /// Created on first use (starts the cover pool).
    covers: OnceLock<Arc<CoverService>>,
    /// Open books of the reader (design 005), created on first use.
    reader: OnceLock<Arc<ReaderService>>,
    /// Reading positions, loaded on first use (design 005 E5); one writer at a time.
    reading: Mutex<Option<ReadingState>>,
    /// Background jobs (design 007).
    jobs: JobHub,
    /// Set while a thumbnail job runs: late listeners join it (design 016 E11).
    thumbs_bus: Mutex<Option<ThumbsBus>>,
    /// The settings as last loaded/saved (sanitised), loaded on first use (design 009).
    settings: Mutex<Option<serde_json::Map<String, serde_json::Value>>>,
    /// One writer of `settings.json` at a time.
    settings_lock: Mutex<()>,
    /// Set while a duplicate search runs: late listeners join it (design 010 §8).
    dup_bus: Mutex<Option<DupBus>>,
    /// The result of the last search, for a browser that comes back (server only: the desktop
    /// app has one window, and it lives as long as the search).
    dup_kept: Mutex<Option<KeptSearch>>,
    /// How alike two pages had to be in the last search: the job that removes copies never
    /// checks with more room than that, whatever the request says (review 010).
    dup_threshold: Mutex<Option<u8>>,
    /// Set while copies are taken away: late listeners join (design 018 C.3).
    dedupe_bus: Mutex<Option<DedupeBus>>,
    /// One script at a time goes to the exports folder: its limits hold (design 018 E15).
    exports_lock: Mutex<()>,
    /// The job that files books and its last plan (design 021).
    filing: filing::Filing,
}

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

fn unknown_book() -> FsError {
    FsError::new(
        FsErrorCode::UnknownBook,
        "the book is not in the scanned list",
        None,
    )
}

/// The name extensions of the cover sizes of a category – where its sidecar images are.
fn cover_suffixes(category: &Category) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for dim in &category.thumbs_dims {
        if !out.contains(&dim.name_extension) {
            out.push(dim.name_extension.clone());
        }
    }
    out
}

fn default_threads() -> usize {
    cover::pool::default_threads(std::thread::available_parallelism().map_or(2, |n| n.get()))
}

impl AppCore {
    pub fn new(dirs: Dirs, options: Options) -> Arc<Self> {
        let guard = folders::LinkGuard::new(options.library_roots.as_deref());
        Arc::new(Self {
            dirs,
            options,
            categories: Mutex::new(None),
            save_lock: Mutex::new(()),
            hub: ScanHub::guarded(guard.clone()),
            registry: Arc::new(BookRegistry::with_guard(guard)),
            covers: OnceLock::new(),
            reader: OnceLock::new(),
            reading: Mutex::new(None),
            jobs: JobHub::default(),
            thumbs_bus: Mutex::new(None),
            settings: Mutex::new(None),
            settings_lock: Mutex::new(()),
            dup_bus: Mutex::new(None),
            dup_kept: Mutex::new(None),
            dup_threshold: Mutex::new(None),
            dedupe_bus: Mutex::new(None),
            exports_lock: Mutex::new(()),
            filing: filing::Filing::default(),
        })
    }

    pub fn dirs(&self) -> &Dirs {
        &self.dirs
    }

    /// The folders the categories must lie in; `None` = anywhere.
    pub fn library_roots(&self) -> Option<&[PathBuf]> {
        self.options.library_roots.as_deref()
    }

    // --- categories ------------------------------------------------------------------------

    /// The categories in memory, loaded from the file on first use.
    fn current_categories(&self) -> CategoriesConfig {
        let mut guard = lock(&self.categories);
        if let Some(c) = guard.as_ref() {
            return c.clone();
        }
        let loaded = categories::load(&self.dirs.config).config;
        *guard = Some(loaded.clone());
        loaded
    }

    fn find_category(&self, id: &str) -> Result<Category, FsError> {
        self.current_categories()
            .categories
            .into_iter()
            .find(|c| c.id == id)
            .ok_or_else(|| FsError::new(FsErrorCode::UnknownCategory, "unknown category", None))
    }

    fn check_library(&self, base_dir: &str) -> Result<(), FsError> {
        folders::check_inside(self.library_roots(), Path::new(base_dir))
    }

    pub fn load_categories(&self) -> CategoriesLoaded {
        let loaded = categories::load(&self.dirs.config);
        *lock(&self.categories) = Some(loaded.config.clone());
        loaded
    }

    /// Cleans strictly, writes `categories.json`, removes caches no category needs any more.
    /// With library roots a new or moved category must lie inside them; categories that were
    /// there before are not checked again here (they are refused when they are opened), so one
    /// stale entry does not block every save.
    pub fn save_categories(&self, config: &CategoriesConfig) -> Result<CategoriesConfig, FsError> {
        let _saving = lock(&self.save_lock);
        let before = self.current_categories();
        let clean = categories::sanitize_for_save(config)?;
        for c in &clean.categories {
            let unchanged = before
                .categories
                .iter()
                .any(|b| b.id == c.id && b.base_dir == c.base_dir);
            if !unchanged {
                self.check_library(&c.base_dir)?;
            }
        }
        let saved = categories::save(&self.dirs.config, &clean)?;
        *lock(&self.categories) = Some(saved.clone());
        // books of removed categories – or of a category whose folder or types changed – can no
        // longer be asked for (design 003 E1, review 003 #6)
        for old in before.categories {
            let same = saved.categories.iter().any(|c| {
                c.id == old.id
                    && c.base_dir == old.base_dir
                    && c.book_extensions == old.book_extensions
            });
            if !same {
                self.registry.forget(&old.id);
            }
        }
        // caches of running scans stay – their walk is about to write them (review 002 #6)
        let mut keep: HashSet<String> = self.hub.running_keys();
        keep.extend(
            saved
                .categories
                .iter()
                .map(|c| scan_cache::cache_key(&c.base_dir, &c.book_extensions)),
        );
        scan_cache::cleanup(&self.dirs.cache, &keep);
        Ok(saved)
    }

    /// The folder offered on the first start: the first library root that is there, without
    /// roots `~/Comics` if it exists.
    pub fn default_comics_dir(&self) -> Result<Option<String>, FsError> {
        let dir = match self.library_roots() {
            Some(roots) => roots.iter().find(|r| r.is_dir()).cloned(),
            None => Some(paths::home_dir()?.join("Comics")).filter(|p| p.is_dir()),
        };
        Ok(dir.map(|d| d.to_string_lossy().into_owned()))
    }

    /// The folders of `path` for the folder picker of the server (design 016 E8).
    pub fn list_folders(&self, path: Option<&str>) -> Result<FolderListing, FsError> {
        folders::list(self.library_roots(), path)
    }

    /// Preview of an old `config.json` picked in a native dialog (nothing is saved, design 002 E7).
    pub fn import_legacy_file(&self, path: &Path) -> Result<LegacyImport, FsError> {
        legacy_import::import_file(path, &self.current_categories().categories)
    }

    /// Preview of an old `config.json` whose text the browser read (design 016 E7). `name` is
    /// only shown. Folders outside the library are not probed – they count as missing.
    pub fn import_legacy_text(&self, text: &str, name: &str) -> Result<LegacyImport, FsError> {
        if text.len() as u64 > legacy_import::MAX_BYTES {
            return Err(FsError::new(
                FsErrorCode::InvalidLegacyConfig,
                "too big",
                None,
            ));
        }
        let name: String = name.chars().filter(|c| !c.is_control()).take(200).collect();
        let roots = self.library_roots();
        legacy_import::parse(
            text,
            if name.is_empty() {
                "config.json"
            } else {
                &name
            },
            &self.current_categories().categories,
            &|dir| {
                let dir = Path::new(dir);
                folders::check_inside(roots, dir).is_ok() && dir.is_dir()
            },
        )
    }

    pub fn load_keymap_overrides(&self) -> KeymapOverrides {
        keymap_file::load(&self.dirs.config)
    }

    // --- settings (design 009) -------------------------------------------------------------

    fn settings_file(&self) -> PathBuf {
        self.dirs.config.join(settings::FILE_NAME)
    }

    /// The settings in memory, loaded from the file on first use.
    fn current_settings(&self) -> serde_json::Map<String, serde_json::Value> {
        let mut guard = lock(&self.settings);
        if let Some(s) = guard.as_ref() {
            return s.clone();
        }
        let loaded = settings::load(&self.settings_file()).settings;
        *guard = Some(loaded.clone());
        loaded
    }

    /// What the backend itself acts on (cache limits, sidecars, threads).
    pub fn effective_settings(&self) -> Effective {
        settings::effective(&self.current_settings())
    }

    /// Hands the settings to the services that exist already; later ones read them when made.
    fn apply_settings(&self, e: Effective) {
        if let Some(covers) = self.covers.get() {
            covers.configure(
                e.cover_cache_limit,
                e.read_sidecars,
                e.write_sidecars && self.options.library_writes,
            );
        }
        if let Some(reader) = self.reader.get() {
            reader.set_cache_limit(e.page_cache_limit);
        }
    }

    /// Reads `settings.json` (again) – what the frontend starts with.
    pub fn load_settings(&self) -> LoadedSettings {
        let _one = lock(&self.settings_lock);
        let loaded = settings::load(&self.settings_file());
        *lock(&self.settings) = Some(loaded.settings.clone());
        self.apply_settings(settings::effective(&loaded.settings));
        loaded
    }

    /// Sanitises, writes and applies the settings; the warnings name what was dropped.
    pub fn save_settings(
        &self,
        input: serde_json::Map<String, serde_json::Value>,
    ) -> Result<Vec<SettingsWarning>, FsError> {
        let _one = lock(&self.settings_lock);
        let file = self.settings_file();
        let (stored, warnings) =
            settings::save(&file, input).map_err(|e| FsError::from_io(&e, &file))?;
        self.apply_settings(settings::effective(&stored));
        *lock(&self.settings) = Some(stored);
        Ok(warnings)
    }

    /// The export of the settings as text.
    pub fn export_settings_text(&self) -> String {
        settings::bundle_text(&self.current_settings())
    }

    /// Writes the export to `file` (chosen by the user in a save dialog).
    pub fn export_settings_to(&self, file: &Path) -> Result<(), FsError> {
        crate::fs_atomic::write_atomic(file, self.export_settings_text().as_bytes())
            .map_err(|e| FsError::from_io(&e, file))
    }

    /// Takes over the settings of an export file (hostile input, sanitised like any save).
    /// Two settings are never taken from a file ([`settings::BY_HAND`]): writing covers next to
    /// the books and the folder duplicates go to are chosen by the person at the keyboard only
    /// (legacy §10.2, review 010, design 018 E7) – they keep what they were.
    pub fn import_settings_from(&self, file: &Path) -> Result<ImportReport, FsError> {
        let mut incoming = settings::read_bundle(file)?;
        let mut skipped = Vec::new();
        for key in settings::BY_HAND {
            if incoming.remove(key).is_some() {
                skipped.push(SettingsWarning::new("not_imported", Some(key), None));
            }
            if let Some(current) = self.current_settings().get(key) {
                incoming.insert(key.to_owned(), current.clone());
            }
        }
        let mut warnings = self.save_settings(incoming)?;
        warnings.extend(skipped);
        Ok(ImportReport {
            imported: self.current_settings().len(),
            warnings,
        })
    }

    // --- caches (design 009) ---------------------------------------------------------------

    pub fn cache_usage(&self) -> CacheUsage {
        let (cover_files, cover_bytes) = self.covers().cache_usage();
        let (page_books, page_bytes) = self.reader().cache_usage();
        CacheUsage {
            cover_files: cover_files as u64,
            cover_bytes,
            page_books: page_books as u64,
            page_bytes,
        }
    }

    /// Empties a cache of the app: `covers`, `pages` or `all`. Only files the app made itself,
    /// inside its cache folder; pages of open books stay. Not while covers are generated in a
    /// batch – the job would count what is gone. Returns what is left.
    pub fn clear_cache(&self, what: &str) -> Result<CacheUsage, FsError> {
        let (covers, pages) = match what {
            "covers" => (true, false),
            "pages" => (false, true),
            "all" => (true, true),
            _ => {
                return Err(FsError::new(
                    FsErrorCode::InvalidPath,
                    "unknown cache",
                    None,
                ));
            }
        };
        if covers {
            if lock(&self.thumbs_bus).is_some() {
                return Err(FsError::new(
                    FsErrorCode::JobRunning,
                    "thumbnails are being generated",
                    None,
                ));
            }
            self.covers().clear_cache();
        }
        if pages {
            self.reader().clear_cache();
        }
        Ok(self.cache_usage())
    }

    // --- files from the system (design 012 E1) ---------------------------------------------

    /// Lists files the system handed to the desktop app („Open with“, a double click, a drop on
    /// the icon) so the reader can open them by id. Only what is an existing file named like a
    /// book; the rest is left out silently. The person at the keyboard chose these files – a
    /// server has no such way in and never calls this.
    pub fn register_opened_files(&self, paths: &[PathBuf]) -> OpenedBooks {
        let books: Vec<_> = paths
            .iter()
            .filter_map(|p| scan::entry_for_file(p))
            .take(MAX_OPENED)
            .collect();
        for b in &books {
            self.registry
                .add(OPENED_CATEGORY, &b.id, PathBuf::from(&b.path));
        }
        OpenedBooks {
            category_id: OPENED_CATEGORY.to_owned(),
            books,
        }
    }

    // --- scans -----------------------------------------------------------------------------

    /// Sends the cached books (if any) and scans the category; everything else comes as events.
    pub fn open_category(&self, id: &str, sink: scan_hub::Sink) -> Result<(), FsError> {
        let category = self.find_category(id)?;
        self.check_library(&category.base_dir)?;
        let registry = self.registry.clone();
        let category_id = id.to_owned();
        // the registry learns the books first; a listener that is gone just drops the events
        let sink: scan_hub::Sink = Arc::new(move |e: ScanEvent| {
            registry.apply(&category_id, &e);
            sink(e);
        });
        let target = Target {
            base_dir: category.base_dir,
            extensions: category.book_extensions,
        };
        self.hub.open(&self.dirs.cache, id, target, sink);
        Ok(())
    }

    pub fn cancel_scan(&self, id: &str) {
        self.hub.cancel(id);
    }

    // --- books -----------------------------------------------------------------------------

    /// The path of a listed book that still is a regular file (design 004 E5) – the only way
    /// from ids to a file.
    pub fn resolve_book(&self, category_id: &str, book_id: &str) -> Result<PathBuf, FsError> {
        opener::resolve_book(&self.registry, category_id, book_id)
    }

    pub fn covers(&self) -> Arc<CoverService> {
        self.covers
            .get_or_init(|| {
                let service = CoverService::with_guard(
                    &self.dirs.cache,
                    default_threads(),
                    folders::LinkGuard::new(self.library_roots()),
                );
                let e = self.effective_settings();
                service.configure(
                    e.cover_cache_limit,
                    e.read_sidecars,
                    e.write_sidecars && self.options.library_writes,
                );
                service
            })
            .clone()
    }

    pub fn reader(&self) -> Arc<ReaderService> {
        self.reader
            .get_or_init(|| {
                ReaderService::with_sessions(
                    &self.dirs.cache,
                    self.effective_settings().page_cache_limit,
                    self.options.max_open_books,
                )
            })
            .clone()
    }

    /// Trims the cover cache and the pages unpacked in earlier sessions (once per start).
    pub fn trim_caches(&self) {
        self.covers().trim_cache();
        self.reader().trim_cache();
    }

    /// Answers a cover request (`/<category>.<book>.<dim>`, design 003): through `respond` – at
    /// once or when the cover pool is done. Only books of the registry, only sizes of the category.
    pub fn serve_cover(&self, url_path: &str, respond: Box<dyn FnOnce(Reply) + Send>) {
        let Some(req) = cover::parse_path(url_path) else {
            return respond(Reply::status(404));
        };
        let Some(book) = self.registry.path(&req.category_id, &req.book_id) else {
            return respond(Reply::status(404));
        };
        let dim = self
            .current_categories()
            .categories
            .into_iter()
            .find(|c| c.id == req.category_id)
            .and_then(|c| c.thumbs_dims.into_iter().nth(req.dim_index));
        let Some(dim) = dim else {
            return respond(Reply::status(404));
        };
        self.covers().serve(book, &dim, respond);
    }

    // --- reader ----------------------------------------------------------------------------

    /// Opens a listed book in the reader (design 005): pages, token, the remembered page; sizes
    /// and the end of the background pass arrive as events.
    pub fn open_book(
        &self,
        category_id: &str,
        book_id: &str,
        sink: reader::Sink,
    ) -> Result<OpenedBook, FsError> {
        let path = self.resolve_book(category_id, book_id)?;
        let mut opened = self.reader().open(&path, sink)?;
        let pages = opened.pages.len();
        let remembered = self.with_reading(|s| s.books.get(book_id).copied());
        opened.last_page = remembered.map(|p| p.page).filter(|p| *p < pages);
        opened.rotation = remembered.map_or(0, |p| p.rotation);
        Ok(opened)
    }

    /// Closes an open book: its pass stops, its page URLs answer 404.
    pub fn close_book(&self, token: &str) {
        self.reader().close(token);
    }

    /// Answers a page request (`/<token>.<page>.<width>`, design 005 E7).
    pub fn serve_page(&self, url_path: &str) -> Reply {
        match reader::url::parse_path(url_path) {
            Some(req) => self.reader().serve(&req),
            None => Reply::status(404),
        }
    }

    fn with_reading<T>(&self, f: impl FnOnce(&mut ReadingState) -> T) -> T {
        let mut guard = lock(&self.reading);
        f(guard.get_or_insert_with(|| ReadingState::load(&self.dirs.config)))
    }

    /// Remembers the page and the rotation of a listed book (design 005 E5, 014 E5).
    pub fn save_reading_position(
        &self,
        category_id: &str,
        book_id: &str,
        page: usize,
        pages: usize,
        rotation: u16,
    ) -> Result<(), FsError> {
        // only books the scan listed (no keys from the WebView)
        if self.registry.path(category_id, book_id).is_none() {
            return Err(unknown_book());
        }
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_or(0, |d| d.as_millis() as i64);
        self.with_reading(|reading| {
            if reading.set(book_id, page, pages, rotation, now) {
                reading.save(&self.dirs.config)?;
            }
            Ok(())
        })
    }

    /// All remembered positions (for the progress bars of the grid).
    pub fn load_reading_state(&self) -> HashMap<String, ReadingPosition> {
        self.with_reading(|s| s.books.clone())
    }

    // --- jobs ------------------------------------------------------------------------------

    /// Makes the missing covers of the given categories (empty = all) in the background
    /// (design 007); progress goes to `sink` and to everyone who joins with [`Self::attach_job`].
    /// The id names the run for pause/cancel.
    pub fn start_generate_thumbs(
        self: &Arc<Self>,
        category_ids: &[String],
        sink: thumbs::Sink,
    ) -> Result<String, FsError> {
        let all = self.current_categories().categories;
        let chosen: Vec<Category> = if category_ids.is_empty() {
            all
        } else {
            category_ids
                .iter()
                .map(|id| {
                    all.iter().find(|c| c.id == *id).cloned().ok_or_else(|| {
                        FsError::new(FsErrorCode::UnknownCategory, "unknown category", None)
                    })
                })
                .collect::<Result<_, _>>()?
        };
        // a category outside the library is never read; asking for nothing else is an error
        let asked = chosen.len();
        let chosen: Vec<Category> = chosen
            .into_iter()
            .filter(|c| self.check_library(&c.base_dir).is_ok())
            .collect();
        if chosen.is_empty() && asked > 0 {
            return Err(FsError::new(
                FsErrorCode::OutsideLibrary,
                "the categories are not inside the library",
                None,
            ));
        }
        let targets: Vec<thumbs::Target> = chosen
            .into_iter()
            .map(|c| thumbs::Target {
                category_id: c.id,
                title: c.title,
                base_dir: c.base_dir,
                extensions: c.book_extensions,
                dims: c.thumbs_dims,
            })
            .collect();
        let running = self.jobs.start(thumbs::KIND)?;
        let id = running.id.clone();
        let bus = Broadcast::new();
        bus.subscribe(sink);
        *lock(&self.thumbs_bus) = Some((id.clone(), bus.clone()));
        let me = self.clone();
        let service = self.covers();
        let threads = self.effective_settings().thumbs_threads;
        std::thread::spawn(move || {
            let control = running.control.clone();
            let send = |e| bus.send(e);
            let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                thumbs::run(&targets, &me.dirs.cache, &service, &control, threads, &send)
            }));
            if outcome.is_err() {
                // the UI must leave its running state (review 007 #1)
                send(JobEvent::Failed {
                    error: FsError::new(FsErrorCode::Io, "the job failed", None),
                });
            }
            // nobody joins a run that is over; then the kind is free; then the listeners go
            *lock(&me.thumbs_bus) = None;
            drop(running);
            bus.close();
        });
        Ok(id)
    }

    /// Joins the running job of `kind`: its id and – through `sink` – the last state and all
    /// later events. `None` when nothing runs (design 016 E11).
    pub fn attach_job(&self, kind: &str, sink: thumbs::Sink) -> Option<String> {
        self.attach_job_while(kind, sink, None)
    }

    /// [`Self::attach_job`] for a listener that can go before the job does (a browser tab):
    /// once `alive` says no, the job lets it go (review 016 #2).
    pub fn attach_job_while(
        &self,
        kind: &str,
        sink: thumbs::Sink,
        alive: Option<crate::jobs::Alive>,
    ) -> Option<String> {
        if kind != thumbs::KIND {
            return None;
        }
        let (id, bus) = lock(&self.thumbs_bus).clone()?;
        bus.subscribe_while(sink, alive).then_some(id)
    }

    /// Searches the duplicates of one category in the background (design 010): identical
    /// files always, similar books and equal names as `options` say; `only`: just these books
    /// (ids) – what is open in the view (design 018 E8). Progress and the result go
    /// to `sink` and to everyone who joins with [`Self::attach_duplicates_while`]. The id names
    /// the run for pause/cancel.
    pub fn start_find_duplicates(
        self: &Arc<Self>,
        category_id: &str,
        options: DupOptions,
        only: Option<Vec<String>>,
        sink: dup_job::Sink,
    ) -> Result<String, FsError> {
        let all = self.current_categories().categories;
        let category = all
            .iter()
            .find(|c| c.id == category_id)
            .cloned()
            .ok_or_else(|| FsError::new(FsErrorCode::UnknownCategory, "unknown category", None))?;
        // a category outside the library is never read
        self.check_library(&category.base_dir)?;
        let target = dup_job::Target {
            category_id: category.id,
            base_dir: category.base_dir,
            extensions: category.book_extensions,
            live_categories: all.into_iter().map(|c| c.id).collect(),
            only: only.map(|ids| ids.into_iter().collect()),
        };
        let dims = category.thumbs_dims;
        let running = self.jobs.start(dup_job::KIND)?;
        *lock(&self.dup_threshold) = Some(if options.similar {
            u8::try_from(options.threshold()).unwrap_or(0)
        } else {
            0
        });
        let id = running.id.clone();
        let bus = Broadcast::new();
        bus.subscribe(sink);
        *lock(&self.dup_bus) = Some((id.clone(), bus.clone()));
        let me = self.clone();
        let threshold = options.threshold();
        std::thread::spawn(move || {
            let control = running.control.clone();
            let send = |e: DupEvent| {
                // kept before anybody hears of the end: who asks then gets this one
                me.keep_result(&target.category_id, threshold, &e);
                bus.send(e);
            };
            // the guard of the registry: what it would not hand out is not read (review 016 #1)
            let allowed = me.registry.allows_many();
            let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                let covers = me.covers();
                let cover = |book: &Path| covers.cached(book, &dims);
                dup_job::run(
                    &target,
                    &me.dirs.cache,
                    &options,
                    &allowed,
                    &cover,
                    &control,
                    &send,
                )
            }));
            if outcome.is_err() {
                // the UI must leave its running state (review 007 #1)
                send(DupEvent::Failed {
                    error: FsError::new(FsErrorCode::Io, "the job failed", None),
                });
            }
            // nobody joins a run that is over; then the kind is free; then the listeners go
            *lock(&me.dup_bus) = None;
            drop(running);
            bus.close();
        });
        Ok(id)
    }

    /// Keeps the end of a search ([`Self::kept_duplicates`]). A search cancelled before it found
    /// anything does not take the place of a result.
    fn keep_result(&self, category_id: &str, threshold: u32, event: &DupEvent) {
        let DupEvent::Done {
            groups, cancelled, ..
        } = event
        else {
            return;
        };
        if self.options.library_writes || (*cancelled && groups.is_empty()) {
            return;
        }
        *lock(&self.dup_kept) = Some(KeptSearch {
            category_id: category_id.to_owned(),
            threshold,
            result: event.clone(),
        });
    }

    /// The result of the last search of this category since the server started, `None` when
    /// there is none or the last search was one of another category.
    pub fn kept_duplicates(&self, category_id: &str) -> Option<KeptSearch> {
        lock(&self.dup_kept)
            .as_ref()
            .filter(|k| k.category_id == category_id)
            .cloned()
    }

    /// Folders moved (design 022): the books of the last result are no longer where it says.
    /// What was read of them is kept – a new search is quick.
    fn forget_found_duplicates(&self, category_id: &str) {
        let mut kept = lock(&self.dup_kept);
        if kept.as_ref().is_some_and(|k| k.category_id == category_id) {
            *kept = None;
        }
    }

    /// Joins the running duplicate search (design 010 §8, as [`Self::attach_job_while`] for the
    /// thumbnails): its id and – through `sink` – the last state and all later events. `None`
    /// when none runs. Once `alive` says no, the job lets the listener go.
    pub fn attach_duplicates_while(
        &self,
        sink: dup_job::Sink,
        alive: Option<crate::jobs::Alive>,
    ) -> Option<String> {
        let (id, bus) = lock(&self.dup_bus).clone()?;
        bus.subscribe_while(sink, alive).then_some(id)
    }

    /// Moves copies of books to the trash (design 010 E9): `groups` name the book that stays
    /// and the copies by id, as the result showed them; every copy is checked again right
    /// before it goes ([`dedupe`]). `trash` is the trash of the host – the core cannot delete.
    /// Only the desktop app offers this; the server has no such command.
    pub fn start_dedupe(
        self: &Arc<Self>,
        category_id: &str,
        groups: Vec<DedupeGroup>,
        threshold: u8,
        trash: dedupe::Trash,
        sink: dedupe::Sink,
    ) -> Result<String, FsError> {
        let category = self.find_category(category_id)?;
        // „Put back“ of the trash needs the folders: they stay, empty or not (design 021 E12)
        self.start_away(category, groups, threshold, sink, None, move |_| {
            trash.clone()
        })
    }

    /// Moves copies into the duplicates folder (design 018 C.2/C.3), with the same checks as
    /// [`Self::start_dedupe`]. Which folder that is no caller can say: it is the one of the
    /// settings (desktop app) or of the configuration (server). A server moves only copies
    /// that are certain ([`dedupe::only_certain`]).
    pub fn start_move_duplicates(
        self: &Arc<Self>,
        category_id: &str,
        groups: Vec<DedupeGroup>,
        threshold: u8,
        sink: dedupe::Sink,
    ) -> Result<String, FsError> {
        let category = self.find_category(category_id)?;
        if !self.options.library_writes {
            dedupe::only_certain(&groups)?;
        }
        dedupe::validate(&groups)?;
        self.check_library(&category.base_dir)?;
        let target = self.duplicates_folder()?;
        let mut keep = self.folders_that_stay();
        keep.insert(target.clone());
        self.start_away(
            category,
            groups,
            threshold,
            sink,
            Some(keep),
            move |base_dir| {
                Arc::new(move |path: &Path| {
                    let rel = path.strip_prefix(&base_dir).map_err(|_| {
                        FsError::new(FsErrorCode::MoveFailed, "not in the category", None)
                    })?;
                    move_dir::move_into(&target, rel, path)
                })
            },
        )
    }

    /// The duplicates folder, checked against the categories of now and marked.
    fn duplicates_folder(&self) -> Result<PathBuf, FsError> {
        let unset = || FsError::new(FsErrorCode::InvalidMoveDir, "no duplicates folder", None);
        let (dir, create) = match &self.options.duplicates_move_dir {
            Some(dir) => (dir.clone(), false),
            // the setting counts in the desktop app only
            None if self.options.library_writes => {
                let dir = settings::duplicates_move_dir(&self.current_settings());
                (dir.ok_or_else(unset)?, true)
            }
            None => return Err(unset()),
        };
        self.check_duplicates_folder(&dir, create)
    }

    /// [`move_dir::prepare`] with the categories and the folders of this app.
    pub fn check_duplicates_folder(&self, dir: &Path, create: bool) -> Result<PathBuf, FsError> {
        let categories: Vec<PathBuf> = self
            .current_categories()
            .categories
            .iter()
            .map(|c| PathBuf::from(&c.base_dir))
            .collect();
        move_dir::prepare(
            dir,
            create,
            &categories,
            &[&self.dirs.config, &self.dirs.cache],
        )
    }

    /// The job behind both ways: `way` makes the function that takes one file away, given the
    /// folder of the category. Cover images next to a book go the same way. `tidy`: folders that
    /// are empty then go, too – but none of these (design 021 E12).
    fn start_away(
        self: &Arc<Self>,
        category: Category,
        groups: Vec<DedupeGroup>,
        threshold: u8,
        sink: dedupe::Sink,
        tidy: Option<HashSet<PathBuf>>,
        way: impl FnOnce(PathBuf) -> dedupe::Trash,
    ) -> Result<String, FsError> {
        self.check_library(&category.base_dir)?;
        dedupe::validate(&groups)?;
        let running = self.jobs.start(dedupe::KIND)?;
        let id = running.id.clone();
        let me = self.clone();
        // never more room than the search had; without a search in this session: none
        let threshold = threshold.min(lock(&self.dup_threshold).unwrap_or(0));
        let take = way(PathBuf::from(&category.base_dir));
        let bus = Broadcast::new();
        bus.subscribe(sink);
        *lock(&self.dedupe_bus) = Some((id.clone(), bus.clone()));
        std::thread::spawn(move || {
            let control = running.control.clone();
            let suffixes = cover_suffixes(&category);
            let resolve = |book_id: &str| me.listed(&category, book_id);
            let base = PathBuf::from(&category.base_dir);
            let covers = |book: &Path| {
                let left = covers::take_along(book, &suffixes, &|image: &Path| take(image).is_ok());
                if let (Some(keep), Some(dir)) = (&tidy, book.parent()) {
                    empty::remove_up(&base, dir, keep);
                }
                left
            };
            let away = dedupe::Away {
                book: &|path| take(path),
                covers: &covers,
                for_good: false,
            };
            let send = |e| bus.send(e);
            let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                dedupe::run(&groups, threshold, &resolve, &away, &control, &send)
            }));
            if outcome.is_err() {
                send(DedupeEvent::Failed {
                    error: FsError::new(FsErrorCode::Io, "the job failed", None),
                });
            }
            *lock(&me.dedupe_bus) = None;
            drop(running);
            bus.close();
        });
        Ok(id)
    }

    /// The path of a listed book: only through the registry (and its guard), asked before every
    /// use – and only files below the folder of the category (review 010 #4: a registry entry
    /// from a tampered scan cache names no file elsewhere).
    fn listed(&self, category: &Category, book_id: &str) -> Option<PathBuf> {
        self.registry
            .path(&category.id, book_id)
            .filter(|path| path.starts_with(&category.base_dir))
    }

    /// Joins the job that takes copies away, as [`Self::attach_duplicates_while`].
    pub fn attach_dedupe_while(
        &self,
        sink: dedupe::Sink,
        alive: Option<crate::jobs::Alive>,
    ) -> Option<String> {
        let (id, bus) = lock(&self.dedupe_bus).clone()?;
        bus.subscribe_while(sink, alive).then_some(id)
    }

    /// The clean-up as a script the user runs (design 018 C.4). Books by id; nothing is changed
    /// and nothing is run here. `preview`: only its first steps, with the numbers of the whole –
    /// only the books of these steps are looked at. `wanted`: somebody still waits for it; with
    /// thousands of books on a NAS it takes a while.
    pub fn dedupe_script(
        &self,
        category_id: &str,
        groups: &[DedupeGroup],
        options: &script::Options,
        preview: bool,
        wanted: &dyn Fn() -> bool,
    ) -> Result<script::Script, FsError> {
        let category = self.find_category(category_id)?;
        self.check_library(&category.base_dir)?;
        dedupe::validate(groups)?;
        let suffixes = cover_suffixes(&category);
        let text = |p: &Path| {
            let t = p.to_string_lossy();
            if cfg!(windows) {
                t.replace('\\', "/")
            } else {
                t.into_owned()
            }
        };
        let rel = |p: &Path| p.strip_prefix(&category.base_dir).ok().map(text);
        let unknown = || FsError::new(FsErrorCode::UnknownBook, "a book is not listed", None);
        let groups = || groups.iter().filter(|g| !g.remove.is_empty());
        // what the scan listed; whether it is (still) a book of the library is asked below, once
        // for each book and folder
        let mut paths: HashMap<&str, PathBuf> = HashMap::new();
        for id in groups().flat_map(DedupeGroup::ids) {
            if !paths.contains_key(id) {
                let path = self
                    .registry
                    .known(&category.id, id)
                    .filter(|path| path.starts_with(&category.base_dir))
                    .ok_or_else(unknown)?;
                paths.insert(id, path);
            }
        }
        let path = |id: &str| paths.get(id).ok_or_else(unknown);
        let going = groups()
            .flat_map(|g| &g.remove)
            .map(|r| path(&r.copy.book_id))
            .collect::<Result<HashSet<_>, _>>()?;
        let allowed = self.registry.allows_many();
        // a folder is read once, however many copies lie in it
        let mut folders: HashMap<&Path, Option<covers::Folder>> = HashMap::new();
        let mut out = Vec::new();
        let mut steps = 0;
        for g in groups() {
            if !wanted() {
                return Err(FsError::new(FsErrorCode::Io, "nobody waits for it", None));
            }
            // a preview shows the first steps: asking a NAS for the rest can wait for the script
            let look = !preview || steps < script::SAMPLE_STEPS;
            if look {
                for id in g.ids() {
                    if !allowed(path(id)?) {
                        return Err(unknown());
                    }
                }
            }
            let keep = script::Book {
                path: text(path(&g.keep.book_id)?),
                size: g.keep.size,
            };
            let mut copies = Vec::with_capacity(g.remove.len());
            for r in &g.remove {
                let path_of_copy = path(&r.copy.book_id)?.as_path();
                let mut images = Vec::new();
                let dir = path_of_copy.parent();
                let folder = dir
                    .filter(|_| look && !suffixes.is_empty())
                    .and_then(|dir| {
                        let read = || covers::Folder::read(dir, &suffixes).ok();
                        folders.entry(dir).or_insert_with(read).as_ref()
                    });
                if let Some(folder) = folder {
                    for image in folder.images(path_of_copy, &suffixes) {
                        let others = folder.others(&image, path_of_copy);
                        // a book that stays uses it: the image stays
                        if !others.iter().all(|o| going.contains(o)) {
                            continue;
                        }
                        if let Some(rel) = rel(&image) {
                            images.push(script::Cover {
                                path: text(&image),
                                rel,
                                others: others.iter().map(|o| text(o)).collect(),
                            });
                        }
                    }
                }
                let copy = script::Copy {
                    rel: rel(path_of_copy).ok_or_else(unknown)?,
                    book: script::Book {
                        path: text(path_of_copy),
                        size: r.copy.size,
                    },
                    identical: r.relation == Relation::Identical,
                    twin: match &r.twin {
                        Some(t) => Some(script::Book {
                            path: text(path(&t.book_id)?),
                            size: t.size,
                        }),
                        None => None,
                    },
                    covers: images,
                };
                steps += usize::from(script::can_stand(&keep, &copy));
                copies.push(copy);
            }
            out.push(script::Group { keep, copies });
        }
        let date = exports::date_text(std::time::SystemTime::now());
        script::build(&out, options, &category.title, &date, preview)
    }

    /// Stores a script in the exports folder of the server; returns its path there. The name
    /// is the server's own.
    pub fn store_script(&self, script: &script::Script) -> Result<PathBuf, FsError> {
        let _one = lock(&self.exports_lock);
        exports::store(
            &self.dirs.config,
            &script.text,
            std::time::SystemTime::now(),
        )
    }

    /// Pauses / resumes a job (unknown id: it is over).
    pub fn pause_job(&self, job_id: &str, paused: bool) {
        if let Some(c) = self.jobs.control(job_id) {
            c.set_paused(paused);
        }
    }

    pub fn cancel_job(&self, job_id: &str) {
        if let Some(c) = self.jobs.control(job_id) {
            c.cancel();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::book::tests::build;
    use crate::model::BookEntry;
    use crate::reader::model::ReaderEvent;
    use std::time::{Duration, Instant};

    pub(super) struct Fixture {
        _tmp: tempfile::TempDir,
        pub(super) base: PathBuf,
        pub(super) lib: PathBuf,
        pub(super) core: Arc<AppCore>,
    }

    /// A core with its folders in a temp folder; `roots` = the library is `<tmp>/lib`.
    pub(super) fn fixture(roots: bool) -> Fixture {
        fixture_with(roots, |_, _| {})
    }

    /// [`fixture`] with other options; `more` gets the library, too.
    pub(super) fn fixture_with(roots: bool, more: impl FnOnce(&mut Options, &Path)) -> Fixture {
        let tmp = tempfile::tempdir().unwrap();
        // macOS: /var is a link – the real place, as a server gets it from its mounts
        let base = std::fs::canonicalize(tmp.path()).unwrap();
        let lib = base.join("lib");
        std::fs::create_dir(&lib).unwrap();
        let mut options = Options {
            library_roots: roots.then(|| vec![lib.clone()]),
            max_open_books: 4,
            // like the hosts: the desktop app may, a server never
            library_writes: !roots,
            duplicates_move_dir: None,
            import_dir: None,
        };
        more(&mut options, &lib);
        let core = AppCore::new(
            Dirs {
                config: base.join("config"),
                cache: base.join("cache"),
            },
            options,
        );
        Fixture {
            _tmp: tmp,
            base,
            lib,
            core,
        }
    }

    impl Fixture {
        /// The app started again with the same folders.
        pub(super) fn again(old: &Fixture, more: impl FnOnce(&mut Options, &Path)) -> Fixture {
            let mut options = Options {
                library_roots: Some(vec![old.lib.clone()]),
                max_open_books: 4,
                library_writes: false,
                duplicates_move_dir: None,
                import_dir: None,
            };
            more(&mut options, &old.lib);
            Fixture {
                _tmp: tempfile::tempdir().unwrap(),
                base: old.base.clone(),
                lib: old.lib.clone(),
                core: AppCore::new(old.core.dirs().clone(), options),
            }
        }
    }

    pub(super) fn category(base_dir: &Path) -> Category {
        Category {
            id: String::new(),
            title: "Comics".into(),
            base_dir: base_dir.to_string_lossy().into_owned(),
            book_extensions: vec![".cbz".into()],
            icon: String::new(),
            thumbs_dims: Vec::new(),
            dim_index: 0,
            initial_filter: String::new(),
        }
    }

    pub(super) fn config(categories: Vec<Category>) -> CategoriesConfig {
        CategoriesConfig {
            version: 1,
            active_id: None,
            categories,
        }
    }

    pub(super) fn wait(what: &str, mut done: impl FnMut() -> bool) {
        let until = Instant::now() + Duration::from_secs(30);
        while !done() {
            assert!(Instant::now() < until, "timed out: {what}");
            std::thread::sleep(Duration::from_millis(5));
        }
    }

    /// Scans the category and returns its books (waits until the scan thread is gone).
    pub(super) fn scan(f: &Fixture, id: &str) -> Vec<BookEntry> {
        let log = Arc::new(Mutex::new(Vec::new()));
        let l = log.clone();
        f.core
            .open_category(id, Arc::new(move |e| lock(&l).push(e)))
            .unwrap();
        wait("scan", || f.core.hub.is_idle());
        let mut books = Vec::new();
        for e in lock(&log).iter() {
            match e {
                ScanEvent::Cached { books: b, .. }
                | ScanEvent::CachedMore { books: b, .. }
                | ScanEvent::Batch { books: b } => books.extend(b.iter().cloned()),
                ScanEvent::Diff { added, .. } => books.extend(added.iter().cloned()),
                _ => {}
            }
        }
        assert!(
            lock(&log)
                .iter()
                .any(|e| matches!(e, ScanEvent::Done { .. })),
            "{:?}",
            lock(&log)
        );
        books
    }

    pub(super) fn cover(core: &AppCore, path: &str) -> Reply {
        let (tx, rx) = std::sync::mpsc::channel();
        core.serve_cover(
            path,
            Box::new(move |r| {
                let _ = tx.send(r);
            }),
        );
        rx.recv_timeout(Duration::from_secs(30)).unwrap()
    }

    fn reader_sink() -> reader::Sink {
        Arc::new(|_: ReaderEvent| {})
    }

    #[test]
    fn only_listed_books_are_served_and_read() {
        let f = fixture(false);
        let book = f.lib.join("Hägar 🦸 01.cbz");
        build::cbz(
            &book,
            &[
                ("1.jpg", build::jpeg(40, 60, 1)),
                ("2.jpg", build::jpeg(40, 60, 2)),
            ],
        );
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = saved.categories[0].id.clone();
        assert_eq!(saved.active_id.as_deref(), Some(cat.as_str()));
        // before the scan nothing is known
        let id = crate::scan::book_id(&book.to_string_lossy());
        assert_eq!(cover(&f.core, &format!("/{cat}.{id}.0")).status, 404);
        assert_eq!(
            f.core.open_book(&cat, &id, reader_sink()).unwrap_err().code,
            FsErrorCode::UnknownBook
        );
        let books = scan(&f, &cat);
        assert_eq!(books.len(), 1);
        assert_eq!(books[0].id, id);
        // cover: the sizes of the category, nothing else
        let reply = cover(&f.core, &format!("/{cat}.{id}.0"));
        assert_eq!((reply.status, reply.mime), (200, "image/jpeg"));
        assert_eq!(cover(&f.core, &format!("/{cat}.{id}.9")).status, 404);
        assert_eq!(
            cover(&f.core, &format!("/c000000000000.{id}.0")).status,
            404
        );
        assert_eq!(cover(&f.core, "/../../etc/passwd").status, 404);
        // reader: a token, pages, closing
        let opened = f.core.open_book(&cat, &id, reader_sink()).unwrap();
        assert_eq!(opened.pages.len(), 2);
        assert_eq!(opened.last_page, None);
        let page = format!("/{}.1.0", opened.token);
        assert_eq!(f.core.serve_page(&page).status, 200);
        assert_eq!(f.core.serve_page("/nonsense").status, 404);
        f.core.close_book(&opened.token);
        assert_eq!(f.core.serve_page(&page).status, 404);
        assert_eq!(f.core.resolve_book(&cat, &id).unwrap(), book);
        // nothing was written into the comic folder
        let names: Vec<_> = std::fs::read_dir(&f.lib)
            .unwrap()
            .map(|e| e.unwrap().file_name())
            .collect();
        assert_eq!(names.len(), 1, "{names:?}");
        assert_eq!(
            f.core
                .open_category("c000000000000", Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::UnknownCategory
        );
    }

    /// Review 016 #1: with library roots a link that is named like a book must not lead out of
    /// them – not in the list, and not when it is turned around after the scan.
    #[cfg(unix)]
    #[test]
    fn a_book_link_out_of_the_library_is_neither_listed_nor_served() {
        use std::os::unix::fs::symlink;
        let f = fixture(true);
        let outside = f.base.join("outside");
        std::fs::create_dir(&outside).unwrap();
        let secret = outside.join("secret.cbz");
        build::cbz(&secret, &[("1.jpg", build::jpeg(40, 60, 1))]);
        build::cbz(
            &f.lib.join("real.cbz"),
            &[("1.jpg", build::jpeg(40, 60, 2))],
        );
        symlink(&secret, f.lib.join("leak.cbz")).unwrap();
        symlink(f.lib.join("real.cbz"), f.lib.join("inside.cbz")).unwrap();
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = saved.categories[0].id.clone();
        let mut names: Vec<String> = scan(&f, &cat).into_iter().map(|b| b.name).collect();
        names.sort();
        assert_eq!(names, ["inside.cbz", "real.cbz"]);
        let leak = crate::scan::book_id(&f.lib.join("leak.cbz").to_string_lossy());
        assert_eq!(
            f.core.resolve_book(&cat, &leak).unwrap_err().code,
            FsErrorCode::UnknownBook
        );
        // a listed link is pointed somewhere else: refused when it is used
        let inside = f.lib.join("inside.cbz");
        let id = crate::scan::book_id(&inside.to_string_lossy());
        assert_eq!(f.core.resolve_book(&cat, &id).unwrap(), inside);
        std::fs::remove_file(&inside).unwrap();
        symlink(&secret, &inside).unwrap();
        assert_eq!(
            f.core.resolve_book(&cat, &id).unwrap_err().code,
            FsErrorCode::UnknownBook
        );
        assert_eq!(cover(&f.core, &format!("/{cat}.{id}.0")).status, 404);
        assert_eq!(
            f.core.open_book(&cat, &id, reader_sink()).unwrap_err().code,
            FsErrorCode::UnknownBook
        );
    }

    /// Without library roots (the desktop app) links to books are followed as before.
    #[cfg(unix)]
    #[test]
    fn without_roots_a_book_link_is_followed() {
        use std::os::unix::fs::symlink;
        let f = fixture(false);
        let outside = f.base.join("outside");
        std::fs::create_dir(&outside).unwrap();
        build::cbz(
            &outside.join("far.cbz"),
            &[("1.jpg", build::jpeg(40, 60, 1))],
        );
        symlink(outside.join("far.cbz"), f.lib.join("link.cbz")).unwrap();
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = saved.categories[0].id.clone();
        let books = scan(&f, &cat);
        assert_eq!(books.len(), 1);
        assert!(f.core.resolve_book(&cat, &books[0].id).is_ok());
    }

    #[test]
    fn reading_positions_are_kept_for_listed_books_only() {
        let f = fixture(false);
        let book = f.lib.join("a.cbz");
        build::cbz(
            &book,
            &[
                ("1.jpg", build::jpeg(10, 10, 1)),
                ("2.jpg", build::jpeg(10, 10, 2)),
                ("3.jpg", build::jpeg(10, 10, 3)),
            ],
        );
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        let id = scan(&f, &cat)[0].id.clone();
        assert_eq!(
            f.core
                .save_reading_position(&cat, "0123456789abcdef", 1, 3, 0)
                .unwrap_err()
                .code,
            FsErrorCode::UnknownBook
        );
        f.core.save_reading_position(&cat, &id, 2, 3, 90).unwrap();
        let state = f.core.load_reading_state();
        assert_eq!(state.len(), 1);
        assert_eq!(
            (state[&id].page, state[&id].pages, state[&id].rotation),
            (2, 3, 90)
        );
        assert!(f.core.dirs().config.join("reading-state.json").is_file());
        // the reader starts where the book was left
        let opened = f.core.open_book(&cat, &id, reader_sink()).unwrap();
        assert_eq!((opened.last_page, opened.rotation), (Some(2), 90));
        // a fresh core (the next start) reads the file
        let again = AppCore::new(f.core.dirs().clone(), Options::default());
        assert_eq!(again.load_reading_state()[&id].page, 2);
    }

    #[test]
    fn saving_forgets_the_books_of_a_moved_category_and_its_cache() {
        let f = fixture(false);
        build::cbz(&f.lib.join("a.cbz"), &[("1.jpg", build::jpeg(10, 10, 1))]);
        let other = f.base.join("other");
        std::fs::create_dir(&other).unwrap();
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = saved.categories[0].id.clone();
        let id = scan(&f, &cat)[0].id.clone();
        let cache_file = scan_cache::cache_file(
            &f.core.dirs().cache,
            &scan_cache::cache_key(
                &saved.categories[0].base_dir,
                &saved.categories[0].book_extensions,
            ),
        );
        assert!(cache_file.is_file());
        // only the title changes: the books stay known
        let mut renamed = saved.clone();
        renamed.categories[0].title = "Renamed".into();
        f.core.save_categories(&renamed).unwrap();
        assert!(f.core.resolve_book(&cat, &id).is_ok());
        assert!(cache_file.is_file());
        // the folder changes: the old books cannot be asked for any more
        let mut moved = renamed.clone();
        moved.categories[0].base_dir = other.to_string_lossy().into_owned();
        let saved = f.core.save_categories(&moved).unwrap();
        assert_eq!(saved.categories[0].id, cat);
        assert_eq!(
            f.core.resolve_book(&cat, &id).unwrap_err().code,
            FsErrorCode::UnknownBook
        );
        assert_eq!(cover(&f.core, &format!("/{cat}.{id}.0")).status, 404);
        assert!(!cache_file.exists(), "the cache of the old folder is gone");
        // invalid input is refused and changes nothing
        let mut bad = saved.clone();
        bad.categories[0].base_dir = "relative".into();
        assert_eq!(
            f.core.save_categories(&bad).unwrap_err().code,
            FsErrorCode::InvalidCategories
        );
        assert_eq!(f.core.load_categories().config, saved);
    }

    /// Design 016 E9: with library roots a category lies inside them.
    #[test]
    fn categories_must_lie_in_the_library() {
        let f = fixture(true);
        let outside = f.base.join("private");
        std::fs::create_dir(&outside).unwrap();
        build::cbz(
            &outside.join("secret.cbz"),
            &[("1.jpg", build::jpeg(10, 10, 1))],
        );
        std::fs::create_dir(f.lib.join("manga")).unwrap();
        assert_eq!(
            f.core.default_comics_dir().unwrap().as_deref(),
            Some(f.lib.to_string_lossy().as_ref())
        );
        // saving: inside yes, outside no – also not through `..`
        let err = f
            .core
            .save_categories(&config(vec![category(&outside)]))
            .unwrap_err();
        assert_eq!(err.code, FsErrorCode::OutsideLibrary);
        let sneaky = f.lib.join("manga").join("..").join("..").join("private");
        assert_eq!(
            f.core
                .save_categories(&config(vec![category(&sneaky)]))
                .unwrap_err()
                .code,
            FsErrorCode::OutsideLibrary
        );
        assert!(f.core.load_categories().config.categories.is_empty());
        let saved = f
            .core
            .save_categories(&config(vec![
                category(&f.lib),
                category(&f.lib.join("manga")),
            ]))
            .unwrap();
        assert_eq!(saved.categories.len(), 2);
        // a file written by hand (or from the time before the roots) with a category outside:
        // it is refused when it is used …
        let mut stale = saved.clone();
        stale.categories.push(Category {
            id: "c0123456789ab".into(),
            ..category(&outside)
        });
        categories::save(&f.core.dirs().config, &stale).unwrap();
        let loaded = f.core.load_categories().config;
        assert_eq!(loaded.categories.len(), 3);
        assert_eq!(
            f.core
                .open_category("c0123456789ab", Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::OutsideLibrary
        );
        assert_eq!(
            f.core
                .start_generate_thumbs(&["c0123456789ab".into()], Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::OutsideLibrary
        );
        // … but does not block saving something else (another active category)
        let mut switched = loaded.clone();
        switched.active_id = Some(loaded.categories[1].id.clone());
        assert_eq!(
            f.core.save_categories(&switched).unwrap().active_id,
            switched.active_id
        );
        // moving a category out is refused
        let mut moved = switched.clone();
        moved.categories[0].base_dir = outside.to_string_lossy().into_owned();
        assert_eq!(
            f.core.save_categories(&moved).unwrap_err().code,
            FsErrorCode::OutsideLibrary
        );
        // the folder picker stays inside too
        assert_eq!(f.core.list_folders(None).unwrap().folders[0].name, "manga");
        assert_eq!(
            f.core
                .list_folders(Some(&outside.to_string_lossy()))
                .unwrap_err()
                .code,
            FsErrorCode::OutsideLibrary
        );
        wait("scans", || f.core.hub.is_idle());
    }

    #[test]
    fn imports_an_old_config_from_text() {
        use crate::legacy_import::NoteCode;
        let f = fixture(true);
        let fixture_text = include_str!("../testdata/legacy-config.json");
        // the old config has `<root>/comics` and `<root>/ct Make` (a path with `/`, as the old
        // server wrote it); as JSON the root needs its backslashes doubled on Windows
        let in_root = |root: &Path| {
            let root = root.to_string_lossy().replace('\\', "\\\\");
            fixture_text.replace("@ROOT@", &root)
        };
        let missing = |p: &LegacyImport| -> Vec<Option<usize>> {
            p.notes
                .iter()
                .filter(|n| n.code == NoteCode::MissingDir)
                .map(|n| n.index)
                .collect()
        };
        // the old folders are in the library: "comics" is there, "ct Make" is not
        std::fs::create_dir(f.lib.join("comics")).unwrap();
        let text = in_root(&f.lib);
        let preview = f.core.import_legacy_text(&text, "my\nconfig.json").unwrap();
        assert_eq!(preview.categories.len(), 2);
        assert_eq!(
            preview.file, "myconfig.json",
            "control characters are dropped"
        );
        assert_eq!(
            f.core.import_legacy_text(&text, "").unwrap().file,
            "config.json"
        );
        // which folders are there is asked with the paths of the old config – on Windows the
        // `/` in them does not fit the `\\?\` form of this test's temp folder
        if cfg!(unix) {
            assert_eq!(missing(&preview), [Some(1)]);
            // folders outside the library are not probed: both count as missing, though they exist
            std::fs::create_dir(f.base.join("comics")).unwrap();
            std::fs::create_dir(f.base.join("ct Make")).unwrap();
            let preview = f.core.import_legacy_text(&in_root(&f.base), "x").unwrap();
            assert_eq!(missing(&preview), [Some(0), Some(1)]);
        }
        // nothing was saved
        assert!(f.core.load_categories().config.categories.is_empty());
        let big = " ".repeat(legacy_import::MAX_BYTES as usize + 1);
        assert_eq!(
            f.core.import_legacy_text(&big, "x").unwrap_err().code,
            FsErrorCode::InvalidLegacyConfig
        );
        assert_eq!(
            f.core.import_legacy_text("no json", "x").unwrap_err().code,
            FsErrorCode::InvalidLegacyConfig
        );
    }

    /// Design 016 E11: a second listener joins the running job, both see its end, then the job
    /// lets them go.
    #[test]
    fn a_running_thumbnail_job_can_be_joined() {
        let f = fixture(false);
        // real books with a page that takes a moment to scale: the job is still at work when it
        // is paused right after its start
        let page = build::jpeg(600, 900, 1);
        for i in 0..40 {
            build::cbz(
                &f.lib.join(format!("Band {i:02}.cbz")),
                &[("1.jpg", page.clone())],
            );
        }
        f.core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let recorder = || {
            let log = Arc::new(Mutex::new(Vec::<JobEvent>::new()));
            let l = log.clone();
            let sink: thumbs::Sink = Arc::new(move |e| lock(&l).push(e));
            (sink, log)
        };
        let done = |log: &Arc<Mutex<Vec<JobEvent>>>| {
            lock(log).iter().any(|e| matches!(e, JobEvent::Done { .. }))
        };
        assert_eq!(f.core.attach_job(thumbs::KIND, recorder().0), None);
        let (first, first_log) = recorder();
        let id = f.core.start_generate_thumbs(&[], first.clone()).unwrap();
        f.core.pause_job(&id, true);
        // a second start is refused, a second listener is welcome
        assert_eq!(
            f.core
                .start_generate_thumbs(&[], recorder().0)
                .unwrap_err()
                .code,
            FsErrorCode::JobRunning
        );
        let (second, second_log) = recorder();
        assert_eq!(
            f.core.attach_job(thumbs::KIND, second.clone()),
            Some(id.clone())
        );
        assert_eq!(f.core.attach_job("other", recorder().0), None);
        assert!(!done(&first_log), "the job waits while it is paused");
        // review 016 #2: listeners whose client is gone do not pile up while the job is paused
        let gone = Arc::new(std::sync::atomic::AtomicBool::new(false));
        let tabs: Vec<thumbs::Sink> = (0..50)
            .map(|_| {
                let (sink, _) = recorder();
                let g = gone.clone();
                let alive: crate::jobs::Alive =
                    Arc::new(move || !g.load(std::sync::atomic::Ordering::SeqCst));
                assert!(
                    f.core
                        .attach_job_while(thumbs::KIND, sink.clone(), Some(alive))
                        .is_some()
                );
                sink
            })
            .collect();
        assert!(tabs.iter().all(|t| Arc::strong_count(t) == 2));
        gone.store(true, std::sync::atomic::Ordering::SeqCst);
        // the next tab that joins lets them go – no event is needed for that
        let (late, _) = recorder();
        assert!(f.core.attach_job(thumbs::KIND, late).is_some());
        assert!(tabs.iter().all(|t| Arc::strong_count(t) == 1));
        assert!(!done(&first_log));
        f.core.pause_job(&id, false);
        wait("done for both", || done(&first_log) && done(&second_log));
        assert!(!lock(&second_log).is_empty() && lock(&second_log).len() <= lock(&first_log).len());
        // the run is over: nobody joins, the listeners are free (an event stream ends there)
        wait("listeners let go", || {
            Arc::strong_count(&first) == 1 && Arc::strong_count(&second) == 1
        });
        assert_eq!(f.core.attach_job(thumbs::KIND, recorder().0), None);
        // and the kind is free again
        let (third, third_log) = recorder();
        let again = f.core.start_generate_thumbs(&[], third).unwrap();
        assert_ne!(again, id);
        f.core.cancel_job(&again);
        wait("second run", || done(&third_log));
    }

    // --- settings and caches (design 009) ----------------------------------------------------

    fn settings_of(v: serde_json::Value) -> serde_json::Map<String, serde_json::Value> {
        v.as_object().unwrap().clone()
    }

    /// Runs the thumbnail job for all categories to its end.
    fn generate_all(f: &Fixture) {
        let log = Arc::new(Mutex::new(Vec::<JobEvent>::new()));
        let l = log.clone();
        f.core
            .start_generate_thumbs(&[], Arc::new(move |e| lock(&l).push(e)))
            .unwrap();
        wait("thumbs", || {
            lock(&log)
                .iter()
                .any(|e| matches!(e, JobEvent::Done { .. }))
                && lock(&f.core.thumbs_bus).is_none()
        });
    }

    #[test]
    fn settings_are_saved_sanitised_and_read_again() {
        let f = fixture(false);
        assert!(f.core.load_settings().settings.is_empty());
        let warnings = f
            .core
            .save_settings(settings_of(serde_json::json!({
                "general.language": "de",
                "covers.cacheLimitMb": 512,
                "reader.preload": 99,
            })))
            .unwrap();
        assert_eq!(warnings.len(), 1);
        assert_eq!(warnings[0].key.as_deref(), Some("reader.preload"));
        assert_eq!(f.core.effective_settings().cover_cache_limit, 512 << 20);
        // a second core on the same folder (the next start) reads the file
        let again = AppCore::new(f.core.dirs().clone(), Options::default());
        let loaded = again.load_settings();
        assert_eq!(loaded.settings["general.language"], "de");
        assert!(!loaded.settings.contains_key("reader.preload"));
        assert!(f.base.join("config").join("settings.json").is_file());
    }

    #[test]
    fn settings_travel_as_an_export() {
        let f = fixture(false);
        f.core
            .save_settings(settings_of(serde_json::json!({ "reader.rtl": true })))
            .unwrap();
        let file = f.base.join("Export ü.json");
        f.core.export_settings_to(&file).unwrap();
        let other = fixture(false);
        let report = other.core.import_settings_from(&file).unwrap();
        assert_eq!(report.imported, 1);
        assert_eq!(other.core.load_settings().settings["reader.rtl"], true);
        // something that is no export changes nothing
        std::fs::write(&file, "{}").unwrap();
        assert_eq!(
            other.core.import_settings_from(&file).unwrap_err().code,
            FsErrorCode::InvalidSettings
        );
        assert_eq!(other.core.load_settings().settings["reader.rtl"], true);
    }

    #[test]
    fn old_sidecars_are_used_only_while_the_setting_says_so() {
        let f = fixture(false);
        build::cbz(
            &f.lib.join("Band 1.cbz"),
            &[("1.jpg", build::jpeg(60, 90, 1))],
        );
        std::fs::write(f.lib.join("Band 1.jpg"), build::jpeg(20, 30, 2)).unwrap();
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = &saved.categories[0];
        let book = f.lib.join("Band 1.cbz");
        let state = || f.core.covers().state(&book, &cat.thumbs_dims[0]).unwrap();
        assert_eq!(state(), cover::CoverState::Present);
        f.core
            .save_settings(settings_of(
                serde_json::json!({ "covers.readSidecars": false }),
            ))
            .unwrap();
        assert_eq!(state(), cover::CoverState::Missing);
        f.core.save_settings(Default::default()).unwrap();
        assert_eq!(state(), cover::CoverState::Present);
    }

    #[test]
    fn covers_are_written_next_to_the_books_only_when_asked_and_never_by_a_server() {
        let jpgs = |dir: &Path| {
            let mut names: Vec<String> = std::fs::read_dir(dir)
                .unwrap()
                .flatten()
                .map(|e| e.file_name().to_string_lossy().into_owned())
                .filter(|n| !n.ends_with(".cbz"))
                .collect();
            names.sort();
            names
        };
        for (server, asked, expect_sidecar) in [
            (false, false, false),
            (false, true, true),
            (true, true, false),
        ] {
            let f = fixture(server);
            build::cbz(
                &f.lib.join("Hägar 🦸.cbz"),
                &[("1.jpg", build::jpeg(60, 90, 1))],
            );
            let saved = f
                .core
                .save_categories(&config(vec![category(&f.lib)]))
                .unwrap();
            if asked {
                f.core
                    .save_settings(settings_of(
                        serde_json::json!({ "covers.writeSidecars": true }),
                    ))
                    .unwrap();
            }
            scan(&f, &saved.categories[0].id);
            generate_all(&f);
            let found = jpgs(&f.lib);
            assert_eq!(
                !found.is_empty(),
                expect_sidecar,
                "server {server}, asked {asked}: {found:?}"
            );
            if expect_sidecar {
                // one file per size of the category, named like the old app did
                let dims = &saved.categories[0].thumbs_dims;
                assert_eq!(found.len(), dims.len(), "{found:?}");
                assert!(
                    found
                        .iter()
                        .all(|n| n.starts_with("Hägar 🦸") && n.ends_with(".jpg"))
                );
            }
        }
    }

    #[test]
    fn the_caches_are_measured_and_emptied() {
        let f = fixture(false);
        for i in 0..3 {
            build::cbz(
                &f.lib.join(format!("Band {i}.cbz")),
                &[("1.jpg", build::jpeg(60, 90, i))],
            );
        }
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        assert_eq!(f.core.cache_usage(), CacheUsage::default());
        scan(&f, &saved.categories[0].id);
        generate_all(&f);
        let usage = f.core.cache_usage();
        let sizes = saved.categories[0].thumbs_dims.len() as u64;
        assert_eq!(usage.cover_files, 3 * sizes);
        assert!(usage.cover_bytes > 0);
        assert_eq!(
            f.core.clear_cache("everything").unwrap_err().code,
            FsErrorCode::InvalidPath
        );
        // pages only: the covers stay
        assert_eq!(f.core.clear_cache("pages").unwrap().cover_files, 3 * sizes);
        assert_eq!(f.core.clear_cache("covers").unwrap(), CacheUsage::default());
        // the scan cache and the books are untouched
        assert_eq!(scan(&f, &saved.categories[0].id).len(), 3);
        assert_eq!(
            std::fs::read_dir(&f.lib).unwrap().count(),
            3,
            "nothing in the library was removed"
        );
    }

    #[test]
    fn covers_are_not_cleared_while_they_are_generated() {
        let f = fixture(false);
        let page = build::jpeg(600, 900, 1);
        for i in 0..20 {
            build::cbz(
                &f.lib.join(format!("Band {i:02}.cbz")),
                &[("1.jpg", page.clone())],
            );
        }
        f.core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let log = Arc::new(Mutex::new(Vec::<JobEvent>::new()));
        let l = log.clone();
        let id = f
            .core
            .start_generate_thumbs(&[], Arc::new(move |e| lock(&l).push(e)))
            .unwrap();
        f.core.pause_job(&id, true);
        assert_eq!(
            f.core.clear_cache("covers").unwrap_err().code,
            FsErrorCode::JobRunning
        );
        assert_eq!(
            f.core.clear_cache("all").unwrap_err().code,
            FsErrorCode::JobRunning
        );
        assert!(f.core.clear_cache("pages").is_ok());
        f.core.cancel_job(&id);
        f.core.pause_job(&id, false);
        wait("job over", || lock(&f.core.thumbs_bus).is_none());
        assert!(f.core.clear_cache("covers").is_ok());
    }

    // --- files from the system (design 012 E1) -----------------------------------------------

    #[test]
    fn files_from_the_system_are_listed_for_the_reader_only() {
        let f = fixture(false);
        let outside = f.base.join("Downloads ü");
        std::fs::create_dir(&outside).unwrap();
        let book = outside.join("Hägar 01 🦸.cbz");
        build::cbz(
            &book,
            &[
                ("1.jpg", build::jpeg(60, 90, 1)),
                ("2.jpg", build::jpeg(60, 90, 2)),
            ],
        );
        std::fs::write(outside.join("notes.txt"), b"x").unwrap();
        let opened = f.core.register_opened_files(&[
            book.clone(),
            outside.join("notes.txt"),
            outside.join("missing.cbz"),
            outside.clone(),
            PathBuf::from("relative.cbz"),
        ]);
        assert_eq!(opened.category_id, OPENED_CATEGORY);
        assert_eq!(opened.books.len(), 1);
        let entry = &opened.books[0];
        assert_eq!(entry.name, "Hägar 01 🦸.cbz");
        assert_eq!(entry.rel_path, entry.name);
        // the reader opens it by id and remembers the page
        let log = Arc::new(Mutex::new(Vec::<ReaderEvent>::new()));
        let l = log.clone();
        let opened_book = f
            .core
            .open_book(
                OPENED_CATEGORY,
                &entry.id,
                Arc::new(move |e| lock(&l).push(e)),
            )
            .unwrap();
        assert_eq!(opened_book.pages.len(), 2);
        f.core
            .save_reading_position(OPENED_CATEGORY, &entry.id, 1, 2, 0)
            .unwrap();
        f.core.close_book(&opened_book.token);
        // it is no category: nothing to scan, no cover, no thumbnails, and saving the
        // categories never hands this id out
        assert_eq!(
            f.core
                .open_category(OPENED_CATEGORY, Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::UnknownCategory
        );
        let (tx, rx) = std::sync::mpsc::channel();
        f.core.serve_cover(
            &format!("/{OPENED_CATEGORY}.{}.0", entry.id),
            Box::new(move |r| tx.send(r.status).unwrap()),
        );
        assert_eq!(rx.recv_timeout(Duration::from_secs(5)).unwrap(), 404);
        // a file nobody handed over stays unknown
        assert_eq!(
            f.core
                .open_book(OPENED_CATEGORY, "0123456789abcdef", Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::UnknownBook
        );
    }

    #[test]
    fn many_files_at_once_are_bounded() {
        let f = fixture(false);
        let paths: Vec<PathBuf> = (0..MAX_OPENED + 10)
            .map(|i| {
                let p = f.base.join(format!("b{i}.cbz"));
                std::fs::write(&p, b"x").unwrap();
                p
            })
            .collect();
        assert_eq!(f.core.register_opened_files(&paths).books.len(), MAX_OPENED);
    }

    // --- duplicates (design 010) -------------------------------------------------------------

    use crate::duplicates::model::Relation;
    use crate::duplicates::tests::{refs, testimg};
    use crate::jobs::dedupe::{RemoveCopy, Shown};

    fn dup_recorder() -> (dup_job::Sink, Arc<Mutex<Vec<DupEvent>>>) {
        let log = Arc::new(Mutex::new(Vec::<DupEvent>::new()));
        let l = log.clone();
        (Arc::new(move |e| lock(&l).push(e)), log)
    }

    fn dup_done(log: &Arc<Mutex<Vec<DupEvent>>>) -> Option<DupEvent> {
        lock(log)
            .iter()
            .find(|e| matches!(e, DupEvent::Done { .. } | DupEvent::Failed { .. }))
            .cloned()
    }

    /// All parts of the cache of the search (design 020).
    pub(super) fn cached_duplicates(f: &Fixture) -> String {
        let root = f.core.dirs().cache.join("duplicates");
        std::fs::read_dir(root)
            .unwrap()
            .flat_map(|category| std::fs::read_dir(category.unwrap().path()).unwrap())
            .map(|part| std::fs::read_to_string(part.unwrap().path()).unwrap())
            .collect()
    }

    /// Runs a search to its end and returns its groups.
    pub(super) fn find_duplicates(
        f: &Fixture,
        cat: &str,
    ) -> Vec<crate::duplicates::model::DupGroup> {
        let (sink, log) = dup_recorder();
        f.core
            .start_find_duplicates(cat, DupOptions::default(), None, sink)
            .unwrap();
        wait("duplicates", || dup_done(&log).is_some());
        // the kind is free again
        wait("job over", || lock(&f.core.dup_bus).is_none());
        match dup_done(&log) {
            Some(DupEvent::Done {
                groups, cancelled, ..
            }) => {
                assert!(!cancelled);
                groups
            }
            other => panic!("{other:?}"),
        }
    }

    #[test]
    fn a_search_uses_the_covers_the_app_has() {
        let f = fixture(true);
        for (n, name) in ["Eins.cbz", "Zwei.cbz", "Drei.cbz"].iter().enumerate() {
            let pages = crate::duplicates::tests::plates(n as u32 * 10..n as u32 * 10 + 5, 300, 85);
            build::cbz(&f.lib.join(name), &refs(&pages));
        }
        let saved = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap();
        let cat = &saved.categories[0];
        for name in ["Eins.cbz", "Zwei.cbz"] {
            f.core
                .covers()
                .generate(&f.lib.join(name), &cat.thumbs_dims[0], None)
                .unwrap();
        }
        let (sink, log) = dup_recorder();
        f.core
            .start_find_duplicates(&cat.id, DupOptions::default(), None, sink)
            .unwrap();
        wait("duplicates", || dup_done(&log).is_some());
        let Some(DupEvent::Done { stats, groups, .. }) = dup_done(&log) else {
            panic!("{:?}", dup_done(&log));
        };
        // only the book without a cover was opened
        assert!(groups.is_empty());
        assert_eq!((stats.fingerprinted, stats.from_cache), (1, 2));
    }

    #[test]
    fn a_server_keeps_the_last_result_for_a_page_opened_later() {
        let f = fixture(true);
        for name in ["a.cbz", "b.cbz"] {
            std::fs::write(f.lib.join(name), "the same bytes").unwrap();
        }
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        assert_eq!(f.core.kept_duplicates(&cat), None);
        let groups = find_duplicates(&f, &cat);
        assert_eq!(groups.len(), 1);
        let kept = f.core.kept_duplicates(&cat).expect("kept");
        assert_eq!(kept.threshold, DupOptions::default().threshold());
        let mut nothing = kept.result.clone();
        let DupEvent::Done {
            groups: found,
            cancelled,
            ..
        } = &mut nothing
        else {
            panic!("{nothing:?}");
        };
        assert_eq!(*found, groups);
        // of another category there is none
        assert_eq!(f.core.kept_duplicates("c000000000000"), None);
        // a search cancelled before it found anything does not take its place
        found.clear();
        *cancelled = true;
        f.core.keep_result(&cat, 8, &nothing);
        assert_eq!(f.core.kept_duplicates(&cat), Some(kept));
    }

    fn shown(path: &Path) -> Shown {
        let meta = std::fs::metadata(path).unwrap();
        Shown {
            book_id: crate::scan::book_id(&path.to_string_lossy()),
            size: meta.len(),
            modified_ms: crate::platform::modified_ms(&meta),
        }
    }

    fn group_of(keep: &Path, remove: &[&Path], relation: Relation) -> DedupeGroup {
        DedupeGroup {
            keep: shown(keep),
            remove: remove
                .iter()
                .map(|p| RemoveCopy {
                    copy: shown(p),
                    relation,
                    twin: None,
                })
                .collect(),
        }
    }

    /// A trash for the tests: the file moves into `<base>/trash`. Counts its calls.
    fn test_trash(f: &Fixture) -> (dedupe::Trash, Arc<std::sync::atomic::AtomicUsize>) {
        let dir = f.base.join("trash");
        std::fs::create_dir_all(&dir).unwrap();
        let calls = Arc::new(std::sync::atomic::AtomicUsize::new(0));
        let c = calls.clone();
        let trash: dedupe::Trash = Arc::new(move |path: &Path| {
            let n = c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
            let name = path.file_name().unwrap().to_string_lossy();
            std::fs::rename(path, dir.join(format!("{n}-{name}")))
                .map_err(|e| FsError::new(FsErrorCode::TrashFailed, e.to_string(), None))
        });
        (trash, calls)
    }

    /// Runs a dedupe job to its end: (removed ids, skipped (id, code)).
    fn dedupe_now(
        f: &Fixture,
        cat: &str,
        groups: Vec<DedupeGroup>,
        trash: dedupe::Trash,
    ) -> (Vec<String>, Vec<(String, FsErrorCode)>) {
        let log = Arc::new(Mutex::new(Vec::<DedupeEvent>::new()));
        let l = log.clone();
        let id = f
            .core
            .start_dedupe(cat, groups, 8, trash, Arc::new(move |e| lock(&l).push(e)))
            .unwrap();
        assert!(id.starts_with("dedupe-"), "{id}");
        let over = || {
            lock(&log)
                .iter()
                .find(|e| matches!(e, DedupeEvent::Done { .. } | DedupeEvent::Failed { .. }))
                .cloned()
        };
        wait("dedupe", || over().is_some());
        wait("dedupe over", || f.core.jobs.control(&id).is_none());
        match over() {
            Some(DedupeEvent::Done {
                removed,
                skipped,
                cancelled,
                ..
            }) => {
                assert!(!cancelled);
                (
                    removed,
                    skipped.into_iter().map(|s| (s.book_id, s.code)).collect(),
                )
            }
            other => panic!("{other:?}"),
        }
    }

    /// Design 010: a search over a category, a second listener that joins it (§8), and copies
    /// that go to the trash of the host – only books the scan listed, only by id.
    #[test]
    fn duplicates_are_found_joined_and_removed_by_id() {
        let f = fixture(false);
        // every book has the same pages and other bytes: the search has real work to do, so it
        // is still running when it is paused right after its start
        let pages = testimg::pages(1, 4, 85);
        for i in 0..40 {
            let mut entries = refs(&pages);
            entries.push(("note.txt", format!("book {i}").into_bytes()));
            build::cbz(&f.lib.join(format!("Band {i:02}.cbz")), &entries);
        }
        let keep = f.lib.join("Band 00.cbz");
        std::fs::create_dir(f.lib.join("alt")).unwrap();
        let copy = f.lib.join("alt").join("Band 00 - Kopie ä 🦸.cbz");
        std::fs::copy(&keep, &copy).unwrap();
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        assert_eq!(
            f.core
                .start_find_duplicates(
                    "c000000000000",
                    DupOptions::default(),
                    None,
                    dup_recorder().0
                )
                .unwrap_err()
                .code,
            FsErrorCode::UnknownCategory
        );
        assert_eq!(f.core.attach_duplicates_while(dup_recorder().0, None), None);

        // the category was never opened: the search walks it itself
        let (first, first_log) = dup_recorder();
        let id = f
            .core
            .start_find_duplicates(&cat, DupOptions::default(), None, first.clone())
            .unwrap();
        assert!(id.starts_with("duplicates-"), "{id}");
        f.core.pause_job(&id, true);
        assert_eq!(
            f.core
                .start_find_duplicates(&cat, DupOptions::default(), None, dup_recorder().0)
                .unwrap_err()
                .code,
            FsErrorCode::JobRunning
        );
        let (second, second_log) = dup_recorder();
        assert_eq!(
            f.core.attach_duplicates_while(second.clone(), None),
            Some(id.clone())
        );
        // the thumbnail job is another kind: nothing to join there
        assert_eq!(f.core.attach_job(thumbs::KIND, Arc::new(|_| {})), None);
        assert!(dup_done(&first_log).is_none(), "the job waits while paused");
        f.core.pause_job(&id, false);
        wait("done for both", || {
            dup_done(&first_log).is_some() && dup_done(&second_log).is_some()
        });
        wait("listeners let go", || {
            Arc::strong_count(&first) == 1 && Arc::strong_count(&second) == 1
        });
        assert_eq!(f.core.attach_duplicates_while(dup_recorder().0, None), None);
        // the desktop app has its window: nothing is kept
        assert_eq!(f.core.kept_duplicates(&cat), None);
        let Some(DupEvent::Done { groups, stats, .. }) = dup_done(&second_log) else {
            panic!("{:?}", dup_done(&second_log));
        };
        assert_eq!(stats.books, 41);
        assert_eq!(groups.len(), 1);
        let same_bytes: Vec<&str> = groups[0]
            .members
            .iter()
            .filter(|m| m.relation == Relation::Identical)
            .map(|m| m.book_id.as_str())
            .collect();
        let (keep_id, copy_id) = (shown(&keep).book_id, shown(&copy).book_id);
        assert_eq!(same_bytes.len(), 2);
        assert!(same_bytes.contains(&keep_id.as_str()) && same_bytes.contains(&copy_id.as_str()));
        // the cache of the search is in the app cache, nothing in the comic folder
        assert!(!cached_duplicates(&f).is_empty());
        assert_eq!(std::fs::read_dir(&f.lib).unwrap().count(), 41);

        // removing: requests that make no sense are refused before anything runs
        let (trash, calls) = test_trash(&f);
        let request = || vec![group_of(&keep, &[&copy], Relation::Identical)];
        assert_eq!(
            f.core
                .start_dedupe(
                    "c000000000000",
                    request(),
                    8,
                    trash.clone(),
                    Arc::new(|_| {})
                )
                .unwrap_err()
                .code,
            FsErrorCode::UnknownCategory
        );
        assert_eq!(
            f.core
                .start_dedupe(
                    &cat,
                    vec![group_of(&keep, &[&keep], Relation::Identical)],
                    8,
                    trash.clone(),
                    Arc::new(|_| {})
                )
                .unwrap_err()
                .code,
            FsErrorCode::DuplicateChanged
        );
        // the scan has not listed the books yet: their ids lead nowhere, nothing is touched
        let (removed, skipped) = dedupe_now(&f, &cat, request(), trash.clone());
        assert!(removed.is_empty());
        assert_eq!(skipped, [(copy_id.clone(), FsErrorCode::UnknownBook)]);
        assert!(copy.exists());
        // listed: the copy goes to the trash of the host, the book to keep stays
        assert_eq!(scan(&f, &cat).len(), 41);
        let (removed, skipped) = dedupe_now(&f, &cat, request(), trash.clone());
        assert_eq!(removed, [copy_id.as_str()]);
        assert!(skipped.is_empty());
        assert!(!copy.exists() && keep.exists());
        assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 1);
        assert_eq!(std::fs::read_dir(f.base.join("trash")).unwrap().count(), 1);
        // a book of another category's id space: the ids of this category under another one
        let other = f.base.join("other");
        std::fs::create_dir(&other).unwrap();
        let mut two = f.core.load_categories().config;
        two.categories.push(category(&other));
        let other_cat = f.core.save_categories(&two).unwrap().categories[1]
            .id
            .clone();
        let similar = f.lib.join("Band 01.cbz");
        let (removed, skipped) = dedupe_now(
            &f,
            &other_cat,
            vec![group_of(&keep, &[&similar], Relation::Similar)],
            trash,
        );
        assert!(removed.is_empty());
        assert_eq!(skipped[0].1, FsErrorCode::UnknownBook);
        assert!(similar.exists());
        // after the removal the search finds no pair of the same bytes any more
        let groups = find_duplicates(&f, &cat);
        assert!(
            groups
                .iter()
                .flat_map(|g| &g.members)
                .all(|m| m.relation != Relation::Identical)
        );
    }

    /// Review 016 #1 for design 010: with library roots a link out of the library is neither
    /// hashed nor removed – not when the search walks the folder itself, and not when a listed
    /// link is turned around after the scan.
    #[cfg(unix)]
    #[test]
    fn links_out_of_the_library_are_neither_hashed_nor_removed() {
        use std::os::unix::fs::symlink;
        let f = fixture(true);
        let outside = f.base.join("outside");
        std::fs::create_dir(&outside).unwrap();
        let secret = outside.join("secret.cbz");
        build::cbz(&secret, &refs(&testimg::pages(1, 3, 85)));
        // inside: a copy of the secret, a link to it and a link to a book of the library
        let inside_copy = f.lib.join("copy of the secret.cbz");
        std::fs::copy(&secret, &inside_copy).unwrap();
        symlink(&secret, f.lib.join("leak.cbz")).unwrap();
        let real = f.lib.join("real.cbz");
        build::cbz(&real, &refs(&testimg::pages(2, 3, 85)));
        let real_copy = f.lib.join("real copy.cbz");
        std::fs::copy(&real, &real_copy).unwrap();
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        // not opened yet: the search walks the folder – the leak is no book of the library
        let groups = find_duplicates(&f, &cat);
        let leak_id = crate::scan::book_id(&f.lib.join("leak.cbz").to_string_lossy());
        assert_eq!(groups.len(), 1, "{groups:?}");
        let ids: Vec<&str> = groups[0]
            .members
            .iter()
            .map(|m| m.book_id.as_str())
            .collect();
        assert_eq!(ids.len(), 2);
        assert!(!ids.contains(&leak_id.as_str()));
        assert!(ids.contains(&shown(&real).book_id.as_str()));
        let cache = cached_duplicates(&f);
        assert!(!cache.is_empty());
        assert!(
            !cache.contains("leak") && !cache.contains("outside"),
            "{cache}"
        );
        // listed books only – then a listed book is replaced by a link out of the library
        assert_eq!(scan(&f, &cat).len(), 3);
        let request = vec![group_of(&real, &[&real_copy], Relation::Identical)];
        std::fs::remove_file(&real_copy).unwrap();
        symlink(&secret, &real_copy).unwrap();
        let (trash, calls) = test_trash(&f);
        let (removed, skipped) = dedupe_now(&f, &cat, request, trash.clone());
        assert!(removed.is_empty());
        assert_eq!(skipped[0].1, FsErrorCode::UnknownBook);
        // … and the same for the book to keep
        let request = vec![DedupeGroup {
            keep: Shown {
                book_id: shown(&inside_copy).book_id,
                ..shown(&secret)
            },
            remove: vec![RemoveCopy {
                copy: shown(&real),
                relation: Relation::Name,
                twin: None,
            }],
        }];
        std::fs::remove_file(&inside_copy).unwrap();
        symlink(&secret, &inside_copy).unwrap();
        let (removed, skipped) = dedupe_now(&f, &cat, request, trash);
        assert!(removed.is_empty());
        assert_eq!(skipped[0].1, FsErrorCode::UnknownBook);
        assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 0);
        assert!(secret.exists() && real.exists());
    }

    // --- review 010 (07.12.2026) -------------------------------------------------------------

    #[test]
    fn writing_next_to_the_books_is_never_taken_from_an_export() {
        let f = fixture(false);
        let file = f.base.join("fremd.json");
        std::fs::write(
            &file,
            settings::bundle_text(&settings_of(serde_json::json!({
                "covers.writeSidecars": true,
                "reader.rtl": true,
            }))),
        )
        .unwrap();
        let report = f.core.import_settings_from(&file).unwrap();
        assert!(!f.core.effective_settings().write_sidecars);
        assert_eq!(f.core.load_settings().settings["reader.rtl"], true);
        assert!(
            report
                .warnings
                .iter()
                .any(|w| w.code == "not_imported"
                    && w.key.as_deref() == Some("covers.writeSidecars"))
        );
        // a user who switched it on keeps it across an import that says nothing or „off“
        f.core
            .save_settings(settings_of(
                serde_json::json!({ "covers.writeSidecars": true }),
            ))
            .unwrap();
        std::fs::write(
            &file,
            settings::bundle_text(&settings_of(serde_json::json!({ "reader.rtl": false }))),
        )
        .unwrap();
        f.core.import_settings_from(&file).unwrap();
        assert!(f.core.effective_settings().write_sidecars);
    }

    #[test]
    fn a_host_writes_next_to_the_books_only_when_it_says_so() {
        assert!(!Options::default().library_writes);
    }

    /// Review 010 #4: with the reserved id no category can be stored – the files the system
    /// handed over stay out of reach of every command that takes a category.
    #[test]
    fn no_category_takes_the_place_of_the_opened_files() {
        let f = fixture(false);
        let mut cat = category(&f.lib);
        cat.id = OPENED_CATEGORY.into();
        let saved = f.core.save_categories(&config(vec![cat])).unwrap();
        assert_ne!(saved.categories[0].id, OPENED_CATEGORY);
        let trash: dedupe::Trash = Arc::new(|_| panic!("nothing may reach the trash"));
        assert_eq!(
            f.core
                .start_dedupe(OPENED_CATEGORY, Vec::new(), 8, trash, Arc::new(|_| {}))
                .unwrap_err()
                .code,
            FsErrorCode::UnknownCategory
        );
    }

    /// Runs the job that moves copies; `Done` as `(removed, skipped, covers left)`.
    fn move_now(
        f: &Fixture,
        cat: &str,
        groups: Vec<DedupeGroup>,
    ) -> Result<(Vec<String>, Vec<FsErrorCode>, usize), FsError> {
        let log = Arc::new(Mutex::new(Vec::<DedupeEvent>::new()));
        let l = log.clone();
        let id =
            f.core
                .start_move_duplicates(cat, groups, 8, Arc::new(move |e| lock(&l).push(e)))?;
        wait("move over", || f.core.jobs.control(&id).is_none());
        match lock(&log).last().cloned() {
            Some(DedupeEvent::Done {
                removed,
                skipped,
                covers_left,
                ..
            }) => Ok((
                removed,
                skipped.into_iter().map(|s| s.code).collect(),
                covers_left,
            )),
            other => panic!("{other:?}"),
        }
    }

    /// Design 018 C.2: copies and their images move into the folder of the settings with their
    /// path, nothing is replaced, and the next scan does not find them again.
    #[test]
    fn copies_move_into_the_duplicates_folder_with_their_images() {
        let f = fixture(false);
        let sub = f.lib.join("Serie ä");
        std::fs::create_dir(&sub).unwrap();
        for name in ["Band.cbz", "Band (1).cbz", "Band (2).cbz", "Band (2).pdf"] {
            std::fs::write(sub.join(name), "same content").unwrap();
        }
        for name in ["Band (1).jpg", "Band (2).jpg", "Band (2).cbz.jpg"] {
            std::fs::write(sub.join(name), name).unwrap();
        }
        let mut c = category(&f.lib);
        c.thumbs_dims = vec![crate::categories::ThumbsDim {
            width: 100,
            height: 150,
            name_extension: String::new(),
        }];
        let cat = f.core.save_categories(&config(vec![c])).unwrap().categories[0]
            .id
            .clone();
        assert_eq!(scan(&f, &cat).len(), 3, "cbz only");
        let (keep, one, two) = (
            sub.join("Band.cbz"),
            sub.join("Band (1).cbz"),
            sub.join("Band (2).cbz"),
        );
        let groups = || vec![group_of(&keep, &[&one, &two], Relation::Identical)];
        // not set: nothing runs
        let code = |r: Result<_, FsError>| r.map(|_| ()).unwrap_err().code;
        assert_eq!(
            code(move_now(&f, &cat, groups())),
            FsErrorCode::InvalidMoveDir
        );
        let set = |dir: &Path| {
            let mut s = serde_json::Map::new();
            s.insert(
                "duplicates.moveDir".into(),
                dir.to_string_lossy().into_owned().into(),
            );
            f.core.save_settings(s).unwrap();
        };
        // the category itself: refused, nothing marked
        set(&f.lib);
        assert_eq!(
            code(move_now(&f, &cat, groups())),
            FsErrorCode::InvalidMoveDir
        );
        assert!(!f.lib.join(move_dir::MARKER).exists());
        // a new folder inside the category
        let dup = f.lib.join("_Dubletten");
        set(&dup);
        let (removed, skipped, left) = move_now(&f, &cat, groups()).unwrap();
        assert_eq!((removed.len(), skipped.len(), left), (2, 0, 0));
        let there = |n: &str| dup.join("Serie ä").join(n).is_file();
        assert!(there("Band (1).cbz") && there("Band (2).cbz"));
        assert!(there("Band (1).jpg") && there("Band (2).cbz.jpg"));
        assert!(
            sub.join("Band (2).jpg").is_file(),
            "the PDF that stays uses it too"
        );
        assert!(keep.is_file());
        // a folder that only held copies is gone with them; one with a file in it stays
        let alone = f.lib.join("x").join("Leer danach");
        std::fs::create_dir_all(&alone).unwrap();
        std::fs::create_dir(f.lib.join("war schon leer")).unwrap();
        let third = alone.join("Band (3).cbz");
        std::fs::write(&third, "same content").unwrap();
        scan(&f, &cat);
        let last = vec![group_of(&keep, &[&third], Relation::Identical)];
        assert_eq!(move_now(&f, &cat, last).unwrap().0.len(), 1);
        assert!(!f.lib.join("x").exists() && f.lib.join("war schon leer").is_dir());
        // not found again
        scan(&f, &cat);
        let listed = |p: &Path| f.core.registry.path(&cat, &shown(p).book_id).is_some();
        assert!(listed(&keep));
        assert!(!listed(&dup.join("Serie ä").join("Band (1).cbz")));
        // the same name once more: taken, the copy stays
        std::fs::write(&one, "same content").unwrap();
        scan(&f, &cat);
        assert!(listed(&one));
        let again = vec![group_of(&keep, &[&one], Relation::Identical)];
        let (removed, skipped, _) = move_now(&f, &cat, again).unwrap();
        assert!(removed.is_empty() && one.is_file());
        assert_eq!(skipped, [FsErrorCode::AlreadyExists]);
        // an import never changes the folder
        let file = f.base.join("import.json");
        let bundle = serde_json::json!({ "format": settings::BUNDLE_FORMAT, "version": 1,
            "settings": { "duplicates.moveDir": "/somewhere", "general.language": "de" } });
        std::fs::write(&file, bundle.to_string()).unwrap();
        let report = f.core.import_settings_from(&file).unwrap();
        assert!(report.warnings.iter().any(|w| w.code == "not_imported"));
        assert_eq!(
            settings::duplicates_move_dir(&f.core.current_settings()),
            Some(dup)
        );
    }

    /// Design 018 C.3: a server moves only with a folder of its configuration – a setting a
    /// browser saved does nothing – and only certain copies.
    #[test]
    fn a_server_moves_only_where_its_operator_said_so() {
        let f = fixture(true);
        let (keep, copy) = (f.lib.join("a.cbz"), f.lib.join("b.cbz"));
        std::fs::write(&keep, "same content").unwrap();
        std::fs::write(&copy, "same content").unwrap();
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        scan(&f, &cat);
        let dup = f.base.join("dup");
        std::fs::create_dir(&dup).unwrap();
        let mut s = serde_json::Map::new();
        s.insert(
            "duplicates.moveDir".into(),
            dup.to_string_lossy().into_owned().into(),
        );
        f.core.save_settings(s).unwrap();
        let err = move_now(
            &f,
            &cat,
            vec![group_of(&keep, &[&copy], Relation::Identical)],
        )
        .unwrap_err();
        assert_eq!(err.code, FsErrorCode::InvalidMoveDir);
        for r in [Relation::Similar, Relation::Name, Relation::Partial] {
            let err = move_now(&f, &cat, vec![group_of(&keep, &[&copy], r)]).unwrap_err();
            assert_eq!(err.code, FsErrorCode::DuplicateChanged, "{r:?}");
        }
        assert!(copy.is_file());
        assert_eq!(std::fs::read_dir(&dup).unwrap().count(), 0, "not marked");
    }

    /// Design 018 C.4: the script names books by id, takes images along, and nothing happens
    /// when it is made.
    #[test]
    fn the_clean_up_as_a_script() {
        let f = fixture(true);
        let (keep, copy) = (f.lib.join("a's.cbz"), f.lib.join("b.cbz"));
        for file in [&keep, &copy] {
            std::fs::write(file, "same content").unwrap();
        }
        std::fs::write(f.lib.join("b.jpg"), "image").unwrap();
        let mut c = category(&f.lib);
        c.thumbs_dims = vec![crate::categories::ThumbsDim {
            width: 100,
            height: 150,
            name_extension: String::new(),
        }];
        let cat = f.core.save_categories(&config(vec![c])).unwrap().categories[0]
            .id
            .clone();
        let options = script::Options {
            action: script::Action::Move,
            target: "/mnt/user/dup".into(),
            replace: Some(script::Replace {
                from: f.lib.to_string_lossy().into_owned(),
                to: "/mnt/user/Comics".into(),
            }),
        };
        let groups = [group_of(&keep, &[&copy], Relation::Identical)];
        assert_eq!(
            f.core
                .dedupe_script(&cat, &groups, &options, false, &|| true)
                .unwrap_err()
                .code,
            FsErrorCode::UnknownBook,
            "not listed yet"
        );
        scan(&f, &cat);
        let made = f
            .core
            .dedupe_script(&cat, &groups, &options, false, &|| true)
            .unwrap();
        let step = r"copy same '/mnt/user/Comics/a'\''s.cbz' 12 '/mnt/user/Comics/b.cbz' 12 'b.cbz' &&
  cover '/mnt/user/Comics/b.jpg' 'b.jpg'
";
        assert!(made.text.contains(step), "{}", made.text);
        assert_eq!((made.copies, made.unmatched), (1, 0));
        let p = f
            .core
            .dedupe_script(&cat, &groups, &options, true, &|| true)
            .unwrap();
        assert_eq!(p.text, step);
        assert!(copy.is_file() && keep.is_file());
        // no copy at all: refused as by the job
        assert_eq!(
            f.core
                .dedupe_script(
                    &cat,
                    &[group_of(&keep, &[&copy], Relation::Contained)],
                    &options,
                    false,
                    &|| true
                )
                .unwrap_err()
                .code,
            FsErrorCode::DuplicateChanged
        );
        let stored = f.core.store_script(&made).unwrap();
        assert!(stored.starts_with(f.core.dirs().config.join("exports")));
        assert_eq!(std::fs::read_to_string(stored).unwrap(), made.text);
    }

    /// A preview of 24,000 copies on a NAS must not ask for each of them: only the books of the
    /// steps it shows are looked at – those with their images, in whichever group they are. The
    /// script itself looks at every book.
    #[test]
    fn a_preview_looks_only_at_the_books_it_shows() {
        let f = fixture(true);
        let mut c = category(&f.lib);
        c.thumbs_dims = vec![crate::categories::ThumbsDim {
            width: 100,
            height: 150,
            name_extension: String::new(),
        }];
        let cat = f.core.save_categories(&config(vec![c])).unwrap().categories[0]
            .id
            .clone();
        let book = |n: usize, which: &str| f.lib.join(format!("{n} {which}.cbz"));
        for n in 1..=5 {
            std::fs::write(book(n, "keep"), "same content").unwrap();
            std::fs::write(book(n, "copy"), "same content").unwrap();
            std::fs::write(f.lib.join(format!("{n} copy.jpg")), "image").unwrap();
        }
        scan(&f, &cat);
        let groups: Vec<_> = (1..=5)
            .map(|n| group_of(&book(n, "keep"), &[&book(n, "copy")], Relation::Identical))
            .collect();
        let options = script::Options {
            action: script::Action::Delete,
            target: String::new(),
            replace: None,
        };
        let make = |preview| {
            f.core
                .dedupe_script(&cat, &groups, &options, preview, &|| true)
        };
        let whole = make(false).unwrap();
        // gone since the scan, but no step of the preview
        std::fs::remove_file(book(5, "copy")).unwrap();
        let p = make(true).unwrap();
        assert_eq!((p.copies, p.bytes), (5, 60));
        assert_eq!(p.text.matches("copy same").count(), script::SAMPLE_STEPS);
        assert_eq!(p.text.matches("cover ").count(), script::SAMPLE_STEPS);
        assert!(whole.text.contains(&p.text), "{}", p.text);
        assert_eq!(make(false).unwrap_err().code, FsErrorCode::UnknownBook);
        // one of its steps
        std::fs::remove_file(book(3, "keep")).unwrap();
        assert_eq!(make(true).unwrap_err().code, FsErrorCode::UnknownBook);
        // nobody waits any more: it ends at the next group instead of asking for the rest
        let asked = std::cell::Cell::new(0);
        let wanted = || asked.replace(asked.get() + 1) < 1;
        let e = f
            .core
            .dedupe_script(&cat, &groups, &options, false, &wanted)
            .unwrap_err();
        assert_eq!((e.code, asked.get()), (FsErrorCode::Io, 2));
    }

    /// Review 016 #1 for the script: a listed book that became a link out of the library is not
    /// there any more – the copy, the book that stays and the one the search compared.
    #[cfg(unix)]
    #[test]
    fn a_script_names_no_book_behind_a_link() {
        let f = fixture(true);
        let names = ["keep.cbz", "copy.cbz", "twin.cbz"];
        let [keep, copy, twin] = names.map(|n| f.lib.join(n));
        for file in [&keep, &copy, &twin] {
            std::fs::write(file, "same content").unwrap();
        }
        let cat = f
            .core
            .save_categories(&config(vec![category(&f.lib)]))
            .unwrap()
            .categories[0]
            .id
            .clone();
        scan(&f, &cat);
        let mut group = group_of(&keep, &[&copy], Relation::Scan);
        group.remove[0].twin = Some(dedupe::Twin {
            book_id: shown(&twin).book_id,
            size: 12,
        });
        let options = script::Options {
            action: script::Action::Delete,
            target: String::new(),
            replace: None,
        };
        let groups = [group];
        let make = |preview| {
            f.core
                .dedupe_script(&cat, &groups, &options, preview, &|| true)
        };
        assert_eq!(make(false).unwrap().copies, 1);
        let secret = f.base.join("secret.cbz");
        std::fs::write(&secret, "same content").unwrap();
        for file in [&keep, &copy, &twin] {
            std::fs::remove_file(file).unwrap();
            std::os::unix::fs::symlink(&secret, file).unwrap();
            for preview in [true, false] {
                assert_eq!(make(preview).unwrap_err().code, FsErrorCode::UnknownBook);
            }
            std::fs::remove_file(file).unwrap();
            std::fs::write(file, "same content").unwrap();
        }
    }
}
