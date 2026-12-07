//! Thin Tauri command layer of the desktop app: turn an `AppHandle` into the app's folders and a
//! `Channel` into a sink, run the blocking work of [`crate::app::AppCore`] on `spawn_blocking`,
//! return `FsError` on failure. What the app does lives in `app.rs` (design 016 E3) – the HTTP
//! server for a NAS is the second host around it. Only what needs a window or the desktop stays
//! here: the native dialogs, the menu, full screen, quitting, the default app and the file manager.
//!
//! Rule (taken over from files-and-folders 029 E11): **commands are never synchronous** –
//! a synchronous command runs on the main thread in Tauri 2 and freezes the window on every
//! slow disk. The test [`command_rules`] checks this.

use crate::app::{AppCore, Dirs, Options};
use crate::categories::{CategoriesConfig, CategoriesLoaded};
use crate::cover::Reply;
use crate::duplicates::model::{DupEvent, DupOptions};
use crate::error::{FsError, FsErrorCode};
use crate::jobs::dedupe::{DedupeEvent, DedupeGroup};
use crate::jobs::thumbs::JobEvent;
use crate::legacy_import::LegacyImport;
use crate::model::AppInfo;
use crate::reader::model::{OpenedBook, ReaderEvent};
use crate::reading_state::ReadingPosition;
use crate::scan_hub::ScanEvent;
use crate::{about, opener, paths, platform};
use std::collections::HashMap;
use std::sync::{Arc, OnceLock};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

/// App-wide state: the core, created on first use (it needs the app's folders).
#[derive(Default)]
pub struct AppState {
    core: OnceLock<Arc<AppCore>>,
}

/// Runs blocking work off the async runtime.
async fn blocking<T, F>(f: F) -> Result<T, FsError>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, FsError> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| FsError::new(FsErrorCode::Io, e.to_string(), None))?
}

fn io_error(message: impl Into<String>) -> FsError {
    FsError::new(FsErrorCode::Io, message, None)
}

/// The app core with the folders of this installation (config: `app_config_dir`, cache:
/// `app_cache_dir`). The desktop app has no library roots: the person at the keyboard owns the
/// files.
pub fn core(app: &AppHandle) -> Result<Arc<AppCore>, FsError> {
    let state = app.state::<AppState>();
    if let Some(c) = state.core.get() {
        return Ok(c.clone());
    }
    let dirs = Dirs {
        config: app
            .path()
            .app_config_dir()
            .map_err(|e| io_error(e.to_string()))?,
        cache: app
            .path()
            .app_cache_dir()
            .map_err(|e| io_error(e.to_string()))?,
    };
    Ok(state
        .core
        .get_or_init(|| AppCore::new(dirs, Options::default()))
        .clone())
}

#[tauri::command]
pub async fn get_app_info(app: AppHandle) -> Result<AppInfo, FsError> {
    let pkg = app.package_info();
    Ok(about::app_info(&pkg.name, &pkg.version.to_string()))
}

/// `~/Comics` if it exists (suggestion on the first start).
#[tauri::command]
pub async fn default_comics_dir(app: AppHandle) -> Result<Option<String>, FsError> {
    blocking(move || core(&app)?.default_comics_dir()).await
}

#[tauri::command]
pub async fn load_categories(app: AppHandle) -> Result<CategoriesLoaded, FsError> {
    blocking(move || Ok(core(&app)?.load_categories())).await
}

/// Cleans strictly, writes `categories.json`, removes caches no category needs any more.
#[tauri::command]
pub async fn save_categories(
    app: AppHandle,
    config: CategoriesConfig,
) -> Result<CategoriesConfig, FsError> {
    blocking(move || core(&app)?.save_categories(&config)).await
}

/// Native folder dialog (design 002 E1: Rust API of the dialog plugin, no capability).
#[tauri::command]
pub async fn pick_folder(app: AppHandle, start: Option<String>) -> Result<Option<String>, FsError> {
    blocking(move || {
        let mut dialog = app.dialog().file();
        if let Some(dir) = start
            .as_deref()
            .and_then(|s| paths::validate_input_path(s).ok())
            .filter(|p| p.is_dir())
        {
            dialog = dialog.set_directory(dir);
        }
        let Some(picked) = dialog.blocking_pick_folder() else {
            return Ok(None);
        };
        let path = picked
            .into_path()
            .map_err(|_| FsError::new(FsErrorCode::InvalidPath, "not a local folder", None))?;
        let path = paths::validate_input_path(&path.to_string_lossy())?;
        // only an existing folder (E2E: GTK returned a half-typed path, design 002)
        if !path.is_dir() {
            return Err(FsError::new(
                FsErrorCode::NotFound,
                "folder not found",
                Some(&path),
            ));
        }
        Ok(Some(path.to_string_lossy().into_owned()))
    })
    .await
}

/// File dialog for the old `config.json`, then a preview (nothing is saved, design 002 E7).
#[tauri::command]
pub async fn import_legacy_config(app: AppHandle) -> Result<Option<LegacyImport>, FsError> {
    blocking(move || {
        let Some(picked) = app
            .dialog()
            .file()
            .add_filter("JSON", &["json"])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let path = picked
            .into_path()
            .map_err(|_| FsError::new(FsErrorCode::InvalidPath, "not a local file", None))?;
        core(&app)?.import_legacy_file(&path).map(Some)
    })
    .await
}

/// Sends the cached books (if any) and scans the category; everything else comes as events.
#[tauri::command]
pub async fn open_category(
    app: AppHandle,
    id: String,
    on_event: Channel<ScanEvent>,
) -> Result<(), FsError> {
    blocking(move || {
        // a closed window just drops the events
        core(&app)?.open_category(
            &id,
            Arc::new(move |e| {
                let _ = on_event.send(e);
            }),
        )
    })
    .await
}

#[tauri::command]
pub async fn cancel_scan(app: AppHandle, id: String) -> Result<(), FsError> {
    // takes the hub lock – never on the async runtime (review 002 #10)
    blocking(move || {
        core(&app)?.cancel_scan(&id);
        Ok(())
    })
    .await
}

/// Opens a listed book with the system's default app (design 004 E5).
#[tauri::command]
pub async fn open_book_external(
    app: AppHandle,
    category_id: String,
    book_id: String,
) -> Result<(), FsError> {
    blocking(move || {
        let path = core(&app)?.resolve_book(&category_id, &book_id)?;
        opener::open_with_default_app(&path)
    })
    .await
}

/// Shows a listed book in Finder / Explorer / the file manager (design 004 E5).
#[tauri::command]
pub async fn reveal_book(
    app: AppHandle,
    category_id: String,
    book_id: String,
) -> Result<(), FsError> {
    blocking(move || {
        let path = core(&app)?.resolve_book(&category_id, &book_id)?;
        platform::desktop::reveal(&path)
    })
    .await
}

/// Opens a listed book in the reader (design 005): pages, token, the remembered page; sizes
/// and the end of the background pass arrive as events.
#[tauri::command]
pub async fn open_book(
    app: AppHandle,
    category_id: String,
    book_id: String,
    on_event: Channel<ReaderEvent>,
) -> Result<OpenedBook, FsError> {
    blocking(move || {
        core(&app)?.open_book(
            &category_id,
            &book_id,
            // a closed window just drops the events
            Arc::new(move |e| {
                let _ = on_event.send(e);
            }),
        )
    })
    .await
}

/// Closes an open book: its pass stops, its page URLs answer 404.
#[tauri::command]
pub async fn close_book(app: AppHandle, token: String) -> Result<(), FsError> {
    blocking(move || {
        core(&app)?.close_book(&token);
        Ok(())
    })
    .await
}

/// Remembers the page and the rotation of a listed book (design 005 E5, 014 E5).
#[tauri::command]
pub async fn save_reading_position(
    app: AppHandle,
    category_id: String,
    book_id: String,
    page: usize,
    pages: usize,
    rotation: Option<u16>,
) -> Result<(), FsError> {
    blocking(move || {
        core(&app)?.save_reading_position(
            &category_id,
            &book_id,
            page,
            pages,
            rotation.unwrap_or(0),
        )
    })
    .await
}

/// All remembered positions (for the progress bars of the grid).
#[tauri::command]
pub async fn load_reading_state(
    app: AppHandle,
) -> Result<HashMap<String, ReadingPosition>, FsError> {
    blocking(move || Ok(core(&app)?.load_reading_state())).await
}

/// Full screen on/off (design 005 E11: a command instead of a window permission).
#[tauri::command]
pub async fn toggle_fullscreen(window: tauri::WebviewWindow) -> Result<bool, FsError> {
    let on = !window
        .is_fullscreen()
        .map_err(|e| io_error(e.to_string()))?;
    window
        .set_fullscreen(on)
        .map_err(|e| io_error(e.to_string()))?;
    Ok(on)
}

/// Handler of the `ccpage` scheme (design 005 E7): runs on a blocking thread.
pub fn serve_page(app: &AppHandle, url_path: &str) -> Reply {
    match core(app) {
        Ok(c) => c.serve_page(url_path),
        Err(_) => Reply::status(500),
    }
}

/// Makes the missing covers of the given categories (empty = all) in the background
/// (design 007); progress arrives as events, the id names the run for pause/cancel.
#[tauri::command]
pub async fn start_generate_thumbs(
    app: AppHandle,
    category_ids: Vec<String>,
    on_event: Channel<JobEvent>,
) -> Result<String, FsError> {
    blocking(move || {
        core(&app)?.start_generate_thumbs(
            &category_ids,
            Arc::new(move |e| {
                let _ = on_event.send(e);
            }),
        )
    })
    .await
}

/// Searches the duplicates of a category in the background (design 010); progress and the
/// groups arrive as events, the id names the run for pause/cancel.
#[tauri::command]
pub async fn start_find_duplicates(
    app: AppHandle,
    category_id: String,
    options: DupOptions,
    on_event: Channel<DupEvent>,
) -> Result<String, FsError> {
    blocking(move || {
        core(&app)?.start_find_duplicates(
            &category_id,
            options,
            Arc::new(move |e| {
                let _ = on_event.send(e);
            }),
        )
    })
    .await
}

/// Moves copies of books to the trash (design 010 E9): books by id, every copy checked again
/// right before it goes. Desktop only – the server has no such command.
#[tauri::command]
pub async fn start_dedupe(
    app: AppHandle,
    category_id: String,
    groups: Vec<DedupeGroup>,
    threshold: u8,
    on_event: Channel<DedupeEvent>,
) -> Result<String, FsError> {
    blocking(move || {
        core(&app)?.start_dedupe(
            &category_id,
            groups,
            threshold,
            Arc::new(platform::trash::move_to_trash),
            Arc::new(move |e| {
                let _ = on_event.send(e);
            }),
        )
    })
    .await
}

/// Pauses / resumes a job (unknown id: it is over).
#[tauri::command]
pub async fn pause_job(app: AppHandle, job_id: String, paused: bool) -> Result<(), FsError> {
    blocking(move || {
        core(&app)?.pause_job(&job_id, paused);
        Ok(())
    })
    .await
}

#[tauri::command]
pub async fn cancel_job(app: AppHandle, job_id: String) -> Result<(), FsError> {
    blocking(move || {
        core(&app)?.cancel_job(&job_id);
        Ok(())
    })
    .await
}

/// The native menu bar (design 008 E8): checked always, set on macOS only (Windows/Linux draw
/// an HTML menu bar).
#[tauri::command]
pub async fn set_app_menu(app: AppHandle, spec: crate::app_menu::MenuSpec) -> Result<(), FsError> {
    crate::app_menu::validate(&spec)?;
    apply_app_menu(app, spec).await
}

/// macOS: menus are built on the main thread; the answer is awaited off the async runtime.
#[cfg(target_os = "macos")]
async fn apply_app_menu(app: AppHandle, spec: crate::app_menu::MenuSpec) -> Result<(), FsError> {
    let (tx, rx) = std::sync::mpsc::channel();
    let handle = app.clone();
    app.run_on_main_thread(move || {
        let _ = tx.send(crate::app_menu::apply(&handle, &spec));
    })
    .map_err(|e| io_error(e.to_string()))?;
    blocking(move || {
        rx.recv()
            .map_err(|e| io_error(e.to_string()))?
            .map_err(|e| io_error(e.to_string()))
    })
    .await
}

/// Windows/Linux: the HTML menu bar needs nothing from the backend.
#[cfg(not(target_os = "macos"))]
async fn apply_app_menu(_app: AppHandle, _spec: crate::app_menu::MenuSpec) -> Result<(), FsError> {
    Ok(())
}

/// The user's shortcut overrides (`keymap.json`, design 008 E2).
#[tauri::command]
pub async fn load_keymap_overrides(
    app: AppHandle,
) -> Result<crate::keymap_file::KeymapOverrides, FsError> {
    blocking(move || Ok(core(&app)?.load_keymap_overrides())).await
}

/// Ends the app (action `app.quit`).
#[tauri::command]
pub async fn quit_app(app: AppHandle) -> Result<(), FsError> {
    app.exit(0);
    Ok(())
}

/// Handler of the `cccover` scheme (design 003): runs on a blocking thread, answers through
/// `respond` (at once or when the cover pool is done). Only books of the registry, only sizes of
/// the category.
pub fn serve_cover(app: &AppHandle, url_path: &str, respond: Box<dyn FnOnce(Reply) + Send>) {
    match core(app) {
        Ok(c) => c.serve_cover(url_path, respond),
        Err(_) => respond(Reply::status(500)),
    }
}

#[cfg(test)]
mod command_rules {
    /// Every `#[tauri::command]` in this file is an `async fn`.
    #[test]
    fn commands_are_async() {
        let src = include_str!("commands.rs");
        let mut lines = src.lines();
        let mut count = 0;
        while let Some(line) = lines.next() {
            if line.trim() == "#[tauri::command]" {
                let next = lines.next().unwrap_or_default().trim();
                assert!(
                    next.starts_with("pub async fn"),
                    "synchronous command: {next}"
                );
                count += 1;
            }
        }
        assert!(count >= 23);
    }
}
