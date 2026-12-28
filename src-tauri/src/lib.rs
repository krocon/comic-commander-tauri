//! Comic Commander – the Rust backend.
//!
//! One core, two hosts (design 016): the desktop app (Tauri, feature `desktop`, on by default)
//! and the windowless HTTP server for a NAS (crate `server/`, built without that feature – no
//! Tauri, no WebKit). Everything a host needs is in [`app`].
//!
//! Module overview:
//! - [`app`]           the app without a host: categories, scans, registry, covers, reader, jobs (design 016 E3)
//! - [`folders`]       folder lists for the server's folder picker, library roots (design 016 E8/E9)
//! - [`error`]         structured, serialisable errors (`FsError { code, message, path }`)
//! - [`model`]         DTOs shared with the frontend (`src/app/core/scan/scan.models.ts`, `about.models.ts`)
//! - [`paths`]         validation of paths coming from the frontend (`~`, absolute, no NUL)
//! - [`categories`]    the user's categories (`categories.json`): sanitize, ids, icons, extensions (design 002)
//! - [`legacy_import`] import of the old comiccommander `config.json` (design 002 E7)
//! - [`scan`]          recursive walk of a category's `baseDir` (pure, cancellable)
//! - [`scan_cache`]    scan results in the app cache, diff (design 002 E5)
//! - [`scan_hub`]      one scan per target on worker threads, events to subscribers (design 002 E9)
//! - [`config_file`], [`fs_atomic`] loader of small config files / atomic writes (from files-and-folders)
//! - [`book`]          comic books by content: ZIP/RAR/7z/TAR, list + one entry with limits (design 003)
//! - [`cover`]         cover choice, decoder, sidecars, disk cache, LIFO pool, scheme `cccover` (design 003)
//! - [`book_registry`] which books the scans listed – the only ones covers are served for
//! - [`opener`]        a listed book as a file; with `desktop`: open it with the default app (design 004 E5)
//! - [`platform`]      OS functions with one signature each: file identity (design 010 E5); with `desktop`:
//!   `desktop::reveal` (design 004 E5), `trash::move_to_trash` (design 010 E9), `default_app`
//! - [`duplicates`]    duplicates of a category: identical, similar, same name (design 010)
//! - [`filing`]        where a book belongs: the order a library has, new folders, empty ones (design 020)
//! - [`pdf`]           PDF books: pages, sizes, fast way for scans, rendering with hayro (design 006)
//! - [`reader`]        open books, pages in reading order, page cache, scheme `ccpage` (design 005)
//! - [`reading_state`] last page per book in `reading-state.json` (design 005 E5)
//! - [`jobs`]          slim job engine (one run per kind, cancel, pause, throttled events); missing covers (design 007),
//!   finding duplicates and moving copies to the trash (design 010)
//! - [`app_menu`]      native menu bar of macOS from the frontend's menu model (design 008)
//! - [`keymap_file`]   the user's shortcut overrides `keymap.json` (design 008 E2)
//! - [`about`]         data for the About dialog (version, platform)
//! - `commands`        (`desktop`) thin Tauri command layer (`spawn_blocking`, never synchronous)

pub mod about;
pub mod app;
pub mod app_menu;
pub mod book;
pub mod book_registry;
pub mod categories;
pub mod comic_info;
#[cfg(feature = "desktop")]
pub mod commands;
pub mod config_file;
pub mod cover;
pub mod duplicates;
pub mod error;
pub mod exports;
pub mod filing;
pub mod folders;
pub mod fs_atomic;
pub mod jobs;
pub mod keymap_file;
pub mod legacy_import;
pub mod model;
pub mod opener;
pub mod paths;
pub mod pdf;
pub mod platform;
pub mod reader;
pub mod reading_state;
pub mod scan;
pub mod scan_cache;
pub mod scan_hub;
pub mod settings;

/// The HTTP answer of the cover scheme: images are immutable (the URL holds the book's mtime).
#[cfg(feature = "desktop")]
fn http_reply(reply: cover::Reply) -> tauri::http::Response<Vec<u8>> {
    let cache = if reply.status == 200 {
        "public, max-age=31536000, immutable"
    } else {
        "no-store"
    };
    tauri::http::Response::builder()
        .status(reply.status)
        .header(tauri::http::header::CONTENT_TYPE, reply.mime)
        .header(tauri::http::header::CACHE_CONTROL, cache)
        // never sniffed into something else (design 005 E7)
        .header("X-Content-Type-Options", "nosniff")
        .body(reply.body)
        .unwrap_or_else(|_| {
            let mut r = tauri::http::Response::new(Vec::new());
            *r.status_mut() = tauri::http::StatusCode::INTERNAL_SERVER_ERROR;
            r
        })
}

/// Starts the desktop app.
#[cfg(feature = "desktop")]
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // only the Rust API is used (pick_folder, import_legacy_config) – the WebView gets no
        // `dialog:` permission (design 002 E1)
        .plugin(tauri_plugin_dialog::init())
        .manage(commands::AppState::default())
        // covers (design 003): asynchronous scheme, the work runs on blocking threads / the pool
        .register_asynchronous_uri_scheme_protocol(cover::SCHEME, |ctx, request, responder| {
            let app = ctx.app_handle().clone();
            let path = request.uri().path().to_owned();
            tauri::async_runtime::spawn_blocking(move || {
                commands::serve_cover(
                    &app,
                    &path,
                    Box::new(move |reply| responder.respond(http_reply(reply))),
                );
            });
        })
        // pages of the reader (design 005 E7): blocking threads, the reader limits the work
        .register_asynchronous_uri_scheme_protocol(
            reader::url::SCHEME,
            |ctx, request, responder| {
                let app = ctx.app_handle().clone();
                let path = request.uri().path().to_owned();
                tauri::async_runtime::spawn_blocking(move || {
                    responder.respond(http_reply(commands::serve_page(&app, &path)));
                });
            },
        )
        // native menu (macOS, design 008): a click is an action of the frontend
        .on_menu_event(|app, event| {
            use tauri::Emitter;
            let id = event.id().0.clone();
            // Quit works even when the webview hangs (review 008 #13)
            if id == "app.quit" {
                app.exit(0);
            } else if app_menu::valid_id(&id) {
                let _ = app.emit(app_menu::EVENT, app_menu::MenuAction { id });
            }
        })
        .setup(|app| {
            // files a file manager passed as arguments („Open with“, design 012 E1; macOS sends
            // an event instead, see below)
            {
                use tauri::Manager;
                app.state::<commands::AppState>()
                    .push_opened(commands::files_of_args(std::env::args_os()));
            }
            // trim the cover cache once per start, in the background
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                // covers, and pages unpacked in earlier sessions (design 005 E1)
                if let Ok(core) = commands::core(&handle) {
                    core.trim_caches();
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::default_comics_dir,
            commands::load_categories,
            commands::save_categories,
            commands::pick_folder,
            commands::import_legacy_config,
            commands::open_category,
            commands::cancel_scan,
            commands::open_book_external,
            commands::reveal_book,
            commands::open_book,
            commands::close_book,
            commands::save_reading_position,
            commands::load_reading_state,
            commands::toggle_fullscreen,
            commands::start_generate_thumbs,
            commands::start_find_duplicates,
            commands::start_dedupe,
            commands::start_move_duplicates,
            commands::dedupe_script,
            commands::save_dedupe_script,
            commands::pause_job,
            commands::cancel_job,
            commands::set_app_menu,
            commands::load_keymap_overrides,
            commands::quit_app,
            commands::load_settings,
            commands::save_settings,
            commands::export_settings,
            commands::import_settings,
            commands::cache_usage,
            commands::clear_cache,
            commands::set_window_theme,
            commands::get_default_app_status,
            commands::set_default_app,
            commands::take_opened_books,
        ])
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|_app, _event| {
            // macOS hands files over as an event – also before the window exists and while the
            // app runs (design 012 E1); the window asks for them with `take_opened_books`
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = _event {
                use tauri::{Emitter, Manager};
                let files: Vec<_> = urls
                    .iter()
                    .filter(|u| u.scheme() == "file")
                    .filter_map(|u| u.to_file_path().ok())
                    .collect();
                _app.state::<commands::AppState>().push_opened(files);
                let _ = _app.emit(commands::OPENED_EVENT, ());
            }
        });
}
