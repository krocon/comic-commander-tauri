//! The commands of the app over HTTP (design 016 E5): `POST /api/<command>` with the arguments
//! as a JSON object – the same names and arguments as the Tauri commands of the desktop app, so
//! the frontend calls both hosts alike. Thin: check the arguments, run [`AppCore`] on a blocking
//! thread, turn an `FsError` into a status.
//!
//! Commands that report events (`open_category`, `open_book`, `start_generate_thumbs`,
//! `start_find_duplicates`, `attach_job`) answer with an event stream ([`crate::events`]). What
//! needs a window or a desktop (`pick_folder`, `open_book_external`, `reveal_book`,
//! `toggle_fullscreen`, `set_app_menu`, `quit_app`) does not exist here – and neither does
//! `start_dedupe` (design 010 §8): the server is a network face, it never deletes a book of the
//! library. `start_move_duplicates` exists only when the operator named a folder for duplicates
//! (`CC_DUPLICATES_MOVE_DIR`, design 018 C.3); without it the answer is that of any unknown
//! command. The same goes for `start_filing_plan`, `kept_filing_plan` and `start_filing` with the
//! folder for new books (`CC_IMPORT_DIR`, design 021): a **new** book the library has already is
//! deleted out of that folder – the one exception from the rule above. `store_dedupe_script`
//! writes into the server's own exports folder and exists only with a password (`CC_PASSWORD`).

use crate::events::{self, Outbox};
use crate::server::{MAX_BODY, MAX_BODY_BOOKS, NAME, Server, VERSION};
use axum::Json;
use axum::body::Bytes;
use axum::extract::{Path, Request, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use cc_lib::app::AppCore;
use cc_lib::categories::CategoriesConfig;
use cc_lib::duplicates::model::DupOptions;
use cc_lib::duplicates::script;
use cc_lib::error::{FsError, FsErrorCode};
use cc_lib::filing::layout::Shape;
use cc_lib::jobs::dedupe::{DedupeEvent, DedupeGroup};
use cc_lib::jobs::filing::{self, FilingEvent};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::sync::Arc;

/// The HTTP status of a failed command. The body is the `FsError` – the frontend goes by its
/// `code`, the status is for people with a network tab.
pub fn status_of(code: FsErrorCode) -> StatusCode {
    use FsErrorCode as C;
    match code {
        C::NotFound | C::UnknownCategory | C::UnknownBook => StatusCode::NOT_FOUND,
        C::InvalidPath
        | C::NotADirectory
        | C::InvalidCategories
        | C::InvalidLegacyConfig
        | C::InvalidSettings
        | C::InvalidMenu
        | C::InvalidExport
        | C::OutsideLibrary => StatusCode::BAD_REQUEST,
        C::PermissionDenied => StatusCode::FORBIDDEN,
        C::JobRunning
        | C::DuplicateChanged
        | C::AlreadyExists
        | C::InvalidMoveDir
        | C::InvalidImportDir
        | C::PlanExpired => StatusCode::CONFLICT,
        C::ExportTooLarge => StatusCode::PAYLOAD_TOO_LARGE,
        C::ExportsFull => StatusCode::INSUFFICIENT_STORAGE,
        C::ArchiveError
        | C::ArchiveTooLarge
        | C::ArchiveEncrypted
        | C::UnsupportedFormat
        | C::UnsupportedImage
        | C::NoImage => StatusCode::UNPROCESSABLE_ENTITY,
        C::Busy => StatusCode::SERVICE_UNAVAILABLE,
        C::Timeout => StatusCode::GATEWAY_TIMEOUT,
        C::NoHomeDirectory
        | C::Io
        | C::ProgramNotFound
        | C::TrashFailed
        | C::OtherDrive
        | C::ReadOnly
        | C::OldSetAside
        | C::MovedPartly
        | C::MoveFailed => StatusCode::INTERNAL_SERVER_ERROR,
    }
}

pub fn failure(error: FsError) -> Response {
    (status_of(error.code), Json(error)).into_response()
}

/// An answer for a request that is wrong in itself (unknown command, arguments that do not
/// fit). No `FsError` code of the app – the frontend shows it as "something went wrong".
fn refused(status: StatusCode, code: &str, message: String) -> Response {
    (
        status,
        Json(serde_json::json!({ "code": code, "message": message })),
    )
        .into_response()
}

fn io(message: impl Into<String>) -> FsError {
    FsError::new(FsErrorCode::Io, message, None)
}

/// Runs blocking work off the async runtime.
async fn blocking<T, F>(f: F) -> Result<T, FsError>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, FsError> + Send + 'static,
{
    // a panic in the work: its text (paths, internals) is not for the client (review 016 #9)
    tokio::task::spawn_blocking(f)
        .await
        .map_err(|_| io("the command failed"))?
}

/// The arguments of a command must have arrived by then. hyper's own timer only covers the
/// request head: without this, a client that announces a body and never sends it would keep
/// its connection for ever (review 016 #3).
const BODY_TIMEOUT: std::time::Duration = if cfg!(test) {
    std::time::Duration::from_millis(300)
} else {
    std::time::Duration::from_secs(30)
};

/// The largest body of a command.
fn max_body(command: &str) -> usize {
    match command {
        "start_find_duplicates"
        | "start_move_duplicates"
        | "dedupe_script"
        | "store_dedupe_script"
        | "start_filing" => MAX_BODY_BOOKS,
        _ => MAX_BODY,
    }
}

/// The body of a command: at most `max` bytes, within [`BODY_TIMEOUT`].
async fn read_body(request: Request, max: usize) -> Result<Bytes, Box<Response>> {
    let body = axum::body::to_bytes(request.into_body(), max);
    match tokio::time::timeout(BODY_TIMEOUT, body).await {
        Err(_) => Err(Box::new(refused(
            StatusCode::REQUEST_TIMEOUT,
            "timeout",
            "the request body did not arrive in time".into(),
        ))),
        Ok(Err(_)) => Err(Box::new(refused(
            StatusCode::PAYLOAD_TOO_LARGE,
            "bad_request",
            "the request body is too big".into(),
        ))),
        Ok(Ok(bytes)) => Ok(bytes),
    }
}

/// A command with a plain answer.
async fn run<T, F>(f: F) -> Response
where
    T: Serialize + Send + 'static,
    F: FnOnce() -> Result<T, FsError> + Send + 'static,
{
    match blocking(f).await {
        Ok(value) => Json(value).into_response(),
        Err(e) => failure(e),
    }
}

/// [`run`] for work that can take minutes on a NAS: `f` is told whether somebody still waits. A
/// request the browser gave up – a newer one replaced it, the dialog was closed – is dropped by
/// hyper, but not the thread that works for it.
async fn run_while_wanted<T, F>(f: F) -> Response
where
    T: Serialize + Send + 'static,
    F: FnOnce(&dyn Fn() -> bool) -> Result<T, FsError> + Send + 'static,
{
    use std::sync::atomic::{AtomicBool, Ordering::Relaxed};
    struct Gone(Arc<AtomicBool>);
    impl Drop for Gone {
        fn drop(&mut self) {
            self.0.store(true, Relaxed);
        }
    }
    let gone = Arc::new(AtomicBool::new(false));
    let _dropped = Gone(gone.clone());
    run(move || f(&|| !gone.load(Relaxed))).await
}

/// A command that reports events: `f` gets the queue of its stream. A command that fails
/// answers like any other (status + `FsError`).
async fn stream<T, F>(server: &Server, f: F) -> Response
where
    T: Serialize + Send + 'static,
    F: FnOnce(Arc<Outbox>) -> Result<T, FsError> + Send + 'static,
{
    let Some(permit) = server.stream_permit() else {
        return failure(FsError::new(
            FsErrorCode::Busy,
            "too many event streams",
            None,
        ));
    };
    let (outbox, mut stream) = events::channel(permit);
    match blocking(move || f(outbox)).await {
        Ok(value) => {
            stream.result(&value);
            events::response(stream)
        }
        Err(e) => failure(e),
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SaveCategories {
    config: CategoriesConfig,
}

#[derive(Deserialize)]
struct Id {
    id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Book {
    category_id: String,
    book_id: String,
}

#[derive(Deserialize)]
struct Token {
    token: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ReadingPosition {
    category_id: String,
    book_id: String,
    page: usize,
    pages: usize,
    #[serde(default)]
    rotation: Option<u16>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct GenerateThumbs {
    #[serde(default)]
    category_ids: Vec<String>,
}

#[derive(Deserialize)]
struct SaveSettings {
    settings: serde_json::Map<String, serde_json::Value>,
}

#[derive(Deserialize)]
struct What {
    what: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct FindDuplicates {
    category_id: String,
    #[serde(default)]
    options: DupOptions,
    /// Only these books (design 018 E8).
    #[serde(default)]
    book_ids: Option<Vec<String>>,
}

/// Where the copies go is no argument: a request that names a place is refused as a whole.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct MoveDuplicates {
    category_id: String,
    groups: Vec<DedupeGroup>,
    threshold: u8,
}

/// Nor is the name of a stored script.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct DedupeScript {
    category_id: String,
    groups: Vec<DedupeGroup>,
    options: script::Options,
    #[serde(default)]
    preview: bool,
}

/// Where new books are looked for is no argument either.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FilingPlan {
    category_id: String,
    source: filing::Source,
    /// For new folders; missing: as the library has it. `regroup`: the order wanted, missing:
    /// only what is there is looked at.
    #[serde(default)]
    layout: Option<Shape>,
    /// `regroup` only: the id of a top folder.
    #[serde(default)]
    area: Option<String>,
    /// `regroup` and `loose`: the last run is taken back.
    #[serde(default)]
    undo: bool,
}

/// Books and folders by id and branches by number: no path. The one name in it, that of a
/// series, becomes one folder where the order of the library has it (design 023 E8).
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Filing {
    plan_id: String,
    file: Vec<filing::FileBook>,
    groups: Vec<filing::Decision>,
    discard: filing::Discard,
    #[serde(default)]
    folders: Vec<String>,
    #[serde(default)]
    series: Vec<filing::SeriesOrder>,
}

/// One line in the log per run that changed something – no path, no title.
/// `folders`: whole folders moved, not books.
fn log_filing(event: &FilingEvent, folders: bool) -> Option<String> {
    match event {
        FilingEvent::Done {
            filed,
            skipped,
            folders_removed,
            ..
        } if folders => Some(format!(
            "moved {} series folders, removed {folders_removed} empty folders, {} left",
            filed.len(),
            skipped.len()
        )),
        FilingEvent::Done {
            filed,
            replaced,
            discarded,
            skipped,
            folders_removed,
            ..
        } => Some(format!(
            "filed {} books, replaced {}, discarded {} new copies, removed {folders_removed} empty folders, {} left",
            filed.len(),
            replaced.len(),
            discarded.len(),
            skipped.len()
        )),
        FilingEvent::Failed { .. } => Some("filing books failed".to_owned()),
        _ => None,
    }
}

/// One line in the log per run that moved books: how many and how much, no path, no title.
fn log_move(event: &DedupeEvent, bytes: &std::sync::atomic::AtomicU64) -> Option<String> {
    use std::sync::atomic::Ordering::Relaxed;
    match event {
        DedupeEvent::Progress { bytes_freed, .. } => {
            bytes.store(*bytes_freed, Relaxed);
            None
        }
        DedupeEvent::Done {
            removed, skipped, ..
        } => Some(format!(
            "moved {} duplicates ({} bytes) to the duplicates folder, {} left",
            removed.len(),
            bytes.load(Relaxed),
            skipped.len()
        )),
        DedupeEvent::Failed { .. } => {
            Some("moving duplicates to the duplicates folder failed".to_owned())
        }
    }
}

#[derive(Deserialize)]
struct Kind {
    kind: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct KeptDuplicates {
    category_id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PauseJob {
    job_id: String,
    paused: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct JobId {
    job_id: String,
}

#[derive(Deserialize)]
struct ListFolders {
    #[serde(default)]
    path: Option<String>,
}

#[derive(Deserialize)]
struct ImportText {
    text: String,
    #[serde(default)]
    name: String,
}

/// The arguments of a command; no body = no arguments.
fn args<T: DeserializeOwned>(body: &Bytes) -> Result<T, Box<Response>> {
    let bytes: &[u8] = if body.is_empty() { b"{}" } else { body };
    serde_json::from_slice(bytes).map_err(|e| {
        Box::new(refused(
            StatusCode::BAD_REQUEST,
            "bad_request",
            format!("arguments do not fit: {e}"),
        ))
    })
}

/// `GET /api/health`: for the container's health check and for pages that want to know whether
/// the server was started again. No password, nothing about the library.
pub async fn health(State(server): State<Arc<Server>>) -> Response {
    Json(serde_json::json!({
        "status": "ok",
        "version": VERSION,
        "instance": server.instance,
    }))
    .into_response()
}

/// `POST /api/<command>`.
pub async fn command(
    State(server): State<Arc<Server>>,
    Path(name): Path<String>,
    request: Request,
) -> Response {
    let body = match read_body(request, max_body(&name)).await {
        Ok(body) => body,
        Err(response) => return *response,
    };
    let core: Arc<AppCore> = server.core.clone();
    macro_rules! args {
        ($t:ty) => {
            match args::<$t>(&body) {
                Ok(a) => a,
                Err(response) => return *response,
            }
        };
    }
    match name.as_str() {
        "get_app_info" => {
            let mut info = cc_lib::about::app_info(NAME, VERSION);
            info.duplicates_move_dir = server
                .config
                .duplicates_move_dir
                .as_ref()
                .map(|d| d.to_string_lossy().into_owned());
            info.import_dir = server
                .config
                .import_dir
                .as_ref()
                .map(|d| d.to_string_lossy().into_owned());
            info.stores_scripts = server.config.password.is_some();
            Json(info).into_response()
        }
        "default_comics_dir" => run(move || core.default_comics_dir()).await,
        "load_categories" => run(move || Ok(core.load_categories())).await,
        "save_categories" => {
            let a = args!(SaveCategories);
            run(move || core.save_categories(&a.config)).await
        }
        "cancel_scan" => {
            let a = args!(Id);
            run(move || {
                core.cancel_scan(&a.id);
                Ok(())
            })
            .await
        }
        "close_book" => {
            let a = args!(Token);
            run(move || {
                core.close_book(&a.token);
                Ok(())
            })
            .await
        }
        "save_reading_position" => {
            let a = args!(ReadingPosition);
            run(move || {
                core.save_reading_position(
                    &a.category_id,
                    &a.book_id,
                    a.page,
                    a.pages,
                    a.rotation.unwrap_or(0),
                )
            })
            .await
        }
        "load_reading_state" => run(move || Ok(core.load_reading_state())).await,
        "pause_job" => {
            let a = args!(PauseJob);
            run(move || {
                core.pause_job(&a.job_id, a.paused);
                Ok(())
            })
            .await
        }
        "cancel_job" => {
            let a = args!(JobId);
            run(move || {
                core.cancel_job(&a.job_id);
                Ok(())
            })
            .await
        }
        "load_keymap_overrides" => run(move || Ok(core.load_keymap_overrides())).await,
        // settings of the server and its caches (design 009); what belongs to a device –
        // language, colours, the reader – stays in that browser
        "load_settings" => run(move || Ok(core.load_settings())).await,
        "save_settings" => {
            let a = args!(SaveSettings);
            run(move || core.save_settings(a.settings)).await
        }
        "cache_usage" => run(move || Ok(core.cache_usage())).await,
        "clear_cache" => {
            let a = args!(What);
            run(move || core.clear_cache(&a.what)).await
        }
        "list_folders" => {
            let a = args!(ListFolders);
            run(move || core.list_folders(a.path.as_deref())).await
        }
        "import_legacy_text" => {
            let a = args!(ImportText);
            run(move || core.import_legacy_text(&a.text, &a.name)).await
        }
        // --- with events -----------------------------------------------------------------
        "open_category" => {
            let a = args!(Id);
            stream(&server, move |out| {
                core.open_category(&a.id, Arc::new(move |e| out.send(&e)))
            })
            .await
        }
        "open_book" => {
            let a = args!(Book);
            stream(&server, move |out| {
                core.open_book(&a.category_id, &a.book_id, Arc::new(move |e| out.send(&e)))
            })
            .await
        }
        "start_generate_thumbs" => {
            let a = args!(GenerateThumbs);
            stream(&server, move |out| {
                core.start_generate_thumbs(&a.category_ids, Arc::new(move |e| out.send(&e)))
            })
            .await
        }
        "start_find_duplicates" => {
            let a = args!(FindDuplicates);
            stream(&server, move |out| {
                core.start_find_duplicates(
                    &a.category_id,
                    a.options,
                    a.book_ids,
                    Arc::new(move |e| out.send(&e)),
                )
            })
            .await
        }
        // only where the operator allowed it: else this falls through to „no command“
        "start_move_duplicates" if server.config.duplicates_move_dir.is_some() => {
            let a = args!(MoveDuplicates);
            stream(&server, move |out| {
                let bytes = std::sync::atomic::AtomicU64::new(0);
                core.start_move_duplicates(
                    &a.category_id,
                    a.groups,
                    a.threshold,
                    Arc::new(move |e| {
                        if let Some(line) = log_move(&e, &bytes) {
                            println!("{line}");
                        }
                        out.send(&e);
                    }),
                )
            })
            .await
        }
        "start_filing_plan" if server.config.import_dir.is_some() => {
            let a = args!(FilingPlan);
            stream(&server, move |out| {
                let sink: filing::Sink = Arc::new(move |e| out.send(&e));
                if a.source == filing::Source::Regroup {
                    let area = a.area.as_deref();
                    return core.start_regroup_plan(&a.category_id, area, a.layout, a.undo, sink);
                }
                core.start_filing_plan(&a.category_id, a.source, a.layout, a.undo, sink)
            })
            .await
        }
        "kept_filing_plan" if server.config.import_dir.is_some() => {
            let a = args!(KeptDuplicates);
            run(move || Ok(core.kept_filing_plan(&a.category_id))).await
        }
        "start_filing" if server.config.import_dir.is_some() => {
            let a = args!(Filing);
            let orders = filing::Orders {
                file: a.file,
                groups: a.groups,
                discard: a.discard,
                folders: a.folders,
                series: a.series,
            };
            let plan = core.planned_source(&a.plan_id);
            let folders = plan == Some(filing::Source::Regroup);
            stream(&server, move |out| {
                core.start_filing(
                    &a.plan_id,
                    &orders,
                    Arc::new(move |e| {
                        if let Some(line) = log_filing(&e, folders) {
                            println!("{line}");
                        }
                        out.send(&e);
                    }),
                )
            })
            .await
        }
        "dedupe_script" => {
            let a = args!(DedupeScript);
            run_while_wanted(move |wanted| {
                core.dedupe_script(&a.category_id, &a.groups, &a.options, a.preview, wanted)
            })
            .await
        }
        // only with a password: else anybody in the network could put a script there
        "store_dedupe_script" if server.config.password.is_some() => {
            let a = args!(DedupeScript);
            run_while_wanted(move |wanted| {
                let script =
                    core.dedupe_script(&a.category_id, &a.groups, &a.options, false, wanted)?;
                core.store_script(&script)
            })
            .await
        }
        // the result of the last search, for a page opened after its end
        "kept_duplicates" => {
            let a = args!(KeptDuplicates);
            run(move || Ok(core.kept_duplicates(&a.category_id))).await
        }
        "attach_job" => {
            let a = args!(Kind);
            stream(&server, move |out| {
                // the job lets this listener go when its stream is gone (a closed tab)
                let stream = out.clone();
                let alive: cc_lib::jobs::Alive = Arc::new(move || stream.is_open());
                Ok(if a.kind == cc_lib::jobs::duplicates::KIND {
                    core.attach_duplicates_while(Arc::new(move |e| out.send(&e)), Some(alive))
                } else if a.kind == cc_lib::jobs::dedupe::KIND {
                    core.attach_dedupe_while(Arc::new(move |e| out.send(&e)), Some(alive))
                } else if a.kind == filing::KIND {
                    core.attach_filing_while(Arc::new(move |e| out.send(&e)), Some(alive))
                } else {
                    core.attach_job_while(&a.kind, Arc::new(move |e| out.send(&e)), Some(alive))
                })
            })
            .await
        }
        other => refused(
            StatusCode::NOT_FOUND,
            "unknown_command",
            format!("no command {other:?}"),
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::server::testing::*;
    use axum::body::Body;
    use axum::http::Request;
    use http_body_util::BodyExt;
    use serde_json::{Value, json};
    use std::time::Duration;

    /// The frames of an event stream, read until it ends: `(event, data)`.
    async fn frames(response: Response) -> Vec<(String, Value)> {
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(response.headers()["content-type"], "text/event-stream");
        assert_eq!(response.headers()["x-accel-buffering"], "no");
        let body = tokio::time::timeout(Duration::from_secs(60), response.into_body().collect())
            .await
            .expect("the stream ends")
            .unwrap()
            .to_bytes();
        let text = String::from_utf8(body.to_vec()).unwrap();
        text.split("\n\n")
            .filter(|f| !f.trim().is_empty() && !f.starts_with(':'))
            .map(|frame| {
                let (mut event, mut data) = (String::new(), String::new());
                for line in frame.lines() {
                    if let Some(v) = line.strip_prefix("event: ") {
                        event = v.to_owned();
                    } else if let Some(v) = line.strip_prefix("data: ") {
                        data.push_str(v);
                    }
                }
                (event, serde_json::from_str(&data).unwrap_or(Value::Null))
            })
            .collect()
    }

    fn kinds(frames: &[(String, Value)]) -> Vec<String> {
        frames
            .iter()
            .filter(|(e, _)| e == "message")
            .map(|(_, d)| d["kind"].as_str().unwrap_or_default().to_owned())
            .collect()
    }

    /// Saves one category on the library folder and returns its id.
    async fn category(t: &TestServer) -> String {
        let (status, saved) = t
            .call(
                "save_categories",
                json!({ "config": { "version": 1, "activeId": null, "categories": [
                    { "id": "", "title": "Comics", "baseDir": t.lib.to_string_lossy(), "bookExtensions": [".cbz"] }
                ] } }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{saved}");
        saved["categories"][0]["id"].as_str().unwrap().to_owned()
    }

    #[tokio::test]
    async fn the_way_of_a_book_from_scan_to_page() {
        let t = server();
        build::cbz(
            &t.lib.join("Hägar 🦸 01.cbz"),
            &[
                ("1.jpg", build::jpeg(40, 60, 1)),
                ("2.jpg", build::jpeg(40, 60, 2)),
            ],
        );
        let (status, info) = t.call("get_app_info", json!({})).await;
        assert_eq!(
            (status, info["name"].as_str()),
            (StatusCode::OK, Some("Comic Commander"))
        );
        assert_eq!(info["version"], VERSION);
        // the first start offers the library root
        let (_, dir) = t.call("default_comics_dir", Value::Null).await;
        assert_eq!(dir, json!(t.lib.to_string_lossy()));
        let cat = category(&t).await;
        let (_, loaded) = t.call("load_categories", json!({})).await;
        assert_eq!(loaded["config"]["activeId"], json!(cat));

        // scan: result first, the events of the walk, `end` when the scan is over
        let scan = frames(t.send(post("open_category", json!({ "id": cat }))).await).await;
        assert_eq!(scan.first().unwrap(), &("result".to_owned(), Value::Null));
        assert_eq!(scan.last().unwrap().0, "end");
        let names = kinds(&scan);
        assert_eq!(&names[..2], ["started", "batch"], "{names:?}");
        assert!(names.contains(&"done".to_owned()), "{names:?}");
        let book = scan
            .iter()
            .find(|(_, d)| d["kind"] == "batch")
            .map(|(_, d)| d["books"][0].clone())
            .unwrap();
        assert_eq!(book["name"], "Hägar 🦸 01.cbz");
        let id = book["id"].as_str().unwrap();

        // cover
        let cover = t.send(get(&format!("/cover/{cat}.{id}.0?v=1"))).await;
        assert_eq!(cover.status(), StatusCode::OK);
        assert_eq!(cover.headers()["content-type"], "image/jpeg");
        assert!(
            cover.headers()["cache-control"]
                .to_str()
                .unwrap()
                .contains("immutable")
        );

        // reader: the opened book as result, sizes as events, pages by token
        let opened = frames(
            t.send(post(
                "open_book",
                json!({ "categoryId": cat, "bookId": id }),
            ))
            .await,
        )
        .await;
        let (event, book) = &opened[0];
        assert_eq!(event, "result");
        assert_eq!(book["pages"].as_array().unwrap().len(), 2);
        assert!(kinds(&opened).contains(&"done".to_owned()));
        assert_eq!(opened.last().unwrap().0, "end");
        let token = book["token"].as_str().unwrap();
        let page = t.send(get(&format!("/page/{token}.1.0"))).await;
        assert_eq!(page.status(), StatusCode::OK);
        assert_eq!(page.headers()["content-type"], "image/jpeg");
        let (status, _) = t
            .call(
                "save_reading_position",
                json!({ "categoryId": cat, "bookId": id, "page": 1, "pages": 2, "rotation": 90 }),
            )
            .await;
        assert_eq!(status, StatusCode::OK);
        let (_, state) = t.call("load_reading_state", json!({})).await;
        assert_eq!(state[id]["page"], 1);
        assert_eq!(state[id]["rotation"], 90);
        let (status, _) = t.call("close_book", json!({ "token": token })).await;
        assert_eq!(status, StatusCode::OK);
        let closed = t.send(get(&format!("/page/{token}.1.0"))).await;
        assert_eq!(closed.status(), StatusCode::NOT_FOUND);
        // every answer carries the security headers
        assert!(closed.headers().contains_key("content-security-policy"));
        assert_eq!(closed.headers()["x-content-type-options"], "nosniff");
        assert_eq!(
            closed.headers()["cross-origin-resource-policy"],
            "same-origin"
        );
    }

    #[tokio::test]
    async fn errors_have_a_status_and_the_fs_error() {
        let t = server();
        let (status, e) = t
            .call("open_category", json!({ "id": "c000000000000" }))
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::NOT_FOUND, Some("unknown_category"))
        );
        let (status, e) = t
            .call(
                "open_book",
                json!({ "categoryId": "c000000000000", "bookId": "0123456789abcdef" }),
            )
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::NOT_FOUND, Some("unknown_book"))
        );
        // a category outside the library
        let (status, e) = t
            .call(
                "save_categories",
                json!({ "config": { "categories": [{ "baseDir": t.lib.parent().unwrap().to_string_lossy(), "bookExtensions": [".cbz"] }] } }),
            )
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("outside_library"))
        );
        let (status, e) = t
            .call(
                "save_categories",
                json!({ "config": { "categories": [{ "baseDir": "relative", "bookExtensions": [".cbz"] }] } }),
            )
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("invalid_categories"))
        );
        // wrong in itself
        let (status, e) = t.call("save_categories", json!({ "config": 7 })).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("bad_request"))
        );
        let (status, e) = t.call("cancel_scan", json!({})).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("bad_request"))
        );
        let (status, _) = t.fetch(post("save_categories", json!({}))).await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
        // what needs a desktop does not exist here
        for desktop in [
            "pick_folder",
            "open_book_external",
            "reveal_book",
            "quit_app",
            "set_app_menu",
            "toggle_fullscreen",
            "import_legacy_config",
            "export_settings",
            "import_settings",
            "set_window_theme",
            "take_opened_books",
            // design 010 §8: the server never deletes a book
            "start_dedupe",
            // design 018 C.3: only with a folder for duplicates
            "start_move_duplicates",
            "save_dedupe_script",
            "nonsense",
        ] {
            let (status, e) = t.call(desktop, json!({})).await;
            assert_eq!(
                (status, e["code"].as_str()),
                (StatusCode::NOT_FOUND, Some("unknown_command")),
                "{desktop}"
            );
        }
        // commands are POST
        let (status, _) = t.fetch(get("/api/load_categories")).await;
        assert_eq!(
            status,
            StatusCode::FORBIDDEN,
            "no command without our header"
        );
        // unknown ids for jobs and scans are fine (the run is over)
        for (command, args) in [
            ("cancel_scan", json!({ "id": "c000000000000" })),
            ("pause_job", json!({ "jobId": "thumbs-9", "paused": true })),
            ("cancel_job", json!({ "jobId": "thumbs-9" })),
            ("close_book", json!({ "token": "0123456789abcdef" })),
        ] {
            let (status, value) = t.call(command, args).await;
            assert_eq!((status, value), (StatusCode::OK, Value::Null), "{command}");
        }
    }

    /// A preview that a newer one replaced must not keep the disks of a NAS busy.
    #[tokio::test]
    async fn work_nobody_waits_for_ends() {
        let (started, on_start) = std::sync::mpsc::channel();
        let (ended, on_end) = std::sync::mpsc::channel();
        let request = tokio::spawn(run_while_wanted(move |wanted| {
            started.send(wanted()).unwrap();
            let end = std::time::Instant::now() + Duration::from_secs(20);
            while wanted() && std::time::Instant::now() < end {
                std::thread::sleep(Duration::from_millis(2));
            }
            ended.send(wanted()).unwrap();
            Ok(())
        }));
        let on_start =
            tokio::task::spawn_blocking(move || on_start.recv_timeout(Duration::from_secs(10)));
        assert_eq!(on_start.await.unwrap(), Ok(true));
        request.abort();
        let on_end =
            tokio::task::spawn_blocking(move || on_end.recv_timeout(Duration::from_secs(10)));
        assert_eq!(on_end.await.unwrap(), Ok(false));
        // and an answer somebody waits for is one
        let answer = run_while_wanted(|wanted| Ok(wanted())).await;
        assert_eq!(answer.status(), StatusCode::OK);
    }

    /// Review 016 #3: a body that is announced but never arrives does not hold its place.
    #[tokio::test]
    async fn a_body_that_never_arrives_is_given_up() {
        use std::pin::Pin;
        use std::task::{Context, Poll};
        /// One byte, then silence.
        struct Stalled(bool);
        impl futures_core::Stream for Stalled {
            type Item = Result<Bytes, std::io::Error>;
            fn poll_next(
                mut self: Pin<&mut Self>,
                _: &mut Context<'_>,
            ) -> Poll<Option<Self::Item>> {
                if std::mem::replace(&mut self.0, true) {
                    Poll::Pending
                } else {
                    Poll::Ready(Some(Ok(Bytes::from_static(b"{"))))
                }
            }
        }
        let t = server();
        let mut request = post("load_categories", json!({}));
        *request.body_mut() = Body::from_stream(Stalled(false));
        let started = std::time::Instant::now();
        let (status, body) = t.fetch(request).await;
        assert_eq!(status, StatusCode::REQUEST_TIMEOUT);
        assert!(started.elapsed() < Duration::from_secs(10));
        let e: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(e["code"], "timeout");
    }

    /// Review 016 #9: what a panic says stays in the server.
    #[tokio::test]
    async fn a_panic_in_a_command_tells_the_client_nothing() {
        let e = blocking::<(), _>(|| panic!("secret /config/path"))
            .await
            .unwrap_err();
        assert_eq!(e.code, FsErrorCode::Io);
        assert!(
            !e.message.contains("secret") && !e.message.contains("panic"),
            "{}",
            e.message
        );
    }

    #[tokio::test]
    async fn a_body_that_is_too_big_is_refused() {
        let t = server();
        let text = "x".repeat(crate::server::MAX_BODY + 1);
        let (status, _) = t
            .fetch(post("import_legacy_text", json!({ "text": text })))
            .await;
        assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE);
        // an old config as text (the browser read the file)
        let config = json!({ "categories": [
            { "baseDir": t.lib.to_string_lossy(), "bookExtensions": [".cbz"], "title": "Old" }
        ] })
        .to_string();
        let (status, preview) = t
            .call(
                "import_legacy_text",
                json!({ "text": config, "name": "config.json" }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{preview}");
        assert_eq!(preview["categories"][0]["title"], "Old");
        let (status, e) = t
            .call("import_legacy_text", json!({ "text": "no json" }))
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("invalid_legacy_config"))
        );
    }

    #[tokio::test]
    async fn settings_and_caches_of_the_server() {
        let t = server();
        let (status, loaded) = t.call("load_settings", json!({})).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(loaded["settings"], json!({}));
        assert_eq!(loaded["persist"], true);
        let (status, warnings) = t
            .call(
                "save_settings",
                json!({ "settings": {
                    "covers.cacheLimitMb": 512,
                    "covers.writeSidecars": true,
                    "thumbs.threads": 999,
                } }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{warnings}");
        assert_eq!(warnings[0]["code"], "invalid_value");
        assert_eq!(warnings[0]["key"], "thumbs.threads");
        let (_, loaded) = t.call("load_settings", json!({})).await;
        assert_eq!(loaded["settings"]["covers.cacheLimitMb"], 512);
        // not an object: refused before the core sees it
        let (status, _) = t
            .fetch(post("save_settings", json!({ "settings": [] })))
            .await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
        let (status, usage) = t.call("cache_usage", json!({})).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(usage["coverFiles"], 0);
        let (status, usage) = t.call("clear_cache", json!({ "what": "all" })).await;
        assert_eq!(
            (status, usage["pageBytes"].as_u64()),
            (StatusCode::OK, Some(0))
        );
        let (status, e) = t.call("clear_cache", json!({ "what": "/etc" })).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("invalid_path"))
        );
    }

    #[tokio::test]
    async fn folders_for_the_picker() {
        let t = server();
        std::fs::create_dir(t.lib.join("Bu\u{308}cher")).unwrap();
        std::fs::create_dir(t.lib.join("manga")).unwrap();
        let (status, list) = t.call("list_folders", json!({ "path": null })).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(list["path"], json!(t.lib.to_string_lossy()));
        assert_eq!(list["parent"], Value::Null);
        assert_eq!(list["folders"].as_array().unwrap().len(), 2);
        assert_eq!(list["truncated"], false);
        let sub = list["folders"][0]["path"].as_str().unwrap();
        let (status, inner) = t.call("list_folders", json!({ "path": sub })).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(inner["parent"], json!(t.lib.to_string_lossy()));
        // above the library (a path that is absolute on every system)
        let above = t.lib.parent().unwrap().to_string_lossy().into_owned();
        let (status, e) = t.call("list_folders", json!({ "path": above })).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("outside_library"))
        );
    }

    #[tokio::test]
    async fn a_thumbnail_job_reports_to_its_stream_and_to_one_that_joins() {
        let t = server();
        // real books with a page that takes a moment to scale: the job is still at work when it
        // is paused right after its start
        let page = build::jpeg(600, 900, 1);
        for i in 0..40 {
            build::cbz(
                &t.lib.join(format!("Band {i:02}.cbz")),
                &[("1.jpg", page.clone())],
            );
        }
        category(&t).await;
        let (_, none) = t
            .fetch(post("attach_job", json!({ "kind": "thumbs" })))
            .await;
        let none = String::from_utf8(none).unwrap();
        assert!(none.contains("event: result\ndata: null"), "{none}");
        assert!(
            none.contains("event: end"),
            "nothing runs: the stream ends at once"
        );
        // start: the id is the result; the stream stays open while the job runs
        let started = t
            .send(post("start_generate_thumbs", json!({ "categoryIds": [] })))
            .await;
        let mut body = started.into_body();
        let first = body.frame().await.unwrap().unwrap().into_data().unwrap();
        let first = String::from_utf8(first.to_vec()).unwrap();
        let id = first
            .split("data: ")
            .nth(1)
            .and_then(|d| serde_json::from_str::<String>(d.trim()).ok())
            .unwrap_or_else(|| panic!("{first}"));
        assert!(id.starts_with("thumbs-"), "{id}");
        let (status, _) = t
            .call("pause_job", json!({ "jobId": id, "paused": true }))
            .await;
        assert_eq!(status, StatusCode::OK);
        let (status, e) = t.call("start_generate_thumbs", json!({})).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::CONFLICT, Some("job_running"))
        );
        // a second tab joins and gets the same id
        let joined = t
            .send(post("attach_job", json!({ "kind": "thumbs" })))
            .await;
        t.call("pause_job", json!({ "jobId": id, "paused": false }))
            .await;
        let joined = frames(joined).await;
        assert_eq!(joined[0], ("result".to_owned(), json!(id)));
        assert!(kinds(&joined).contains(&"done".to_owned()), "{joined:?}");
        assert_eq!(joined.last().unwrap().0, "end");
        // the first stream ends too
        let rest = tokio::time::timeout(Duration::from_secs(60), body.collect())
            .await
            .expect("the first stream ends")
            .unwrap()
            .to_bytes();
        let rest = String::from_utf8(rest.to_vec()).unwrap();
        assert!(
            rest.contains("\"kind\":\"done\"") && rest.ends_with("event: end\ndata: {}\n\n"),
            "{rest}"
        );
    }

    #[tokio::test]
    async fn event_streams_are_limited() {
        let t = server();
        let held: Vec<_> = (0..events::MAX_STREAMS)
            .map(|_| t.server.stream_permit().unwrap())
            .collect();
        let (status, e) = t.call("attach_job", json!({ "kind": "thumbs" })).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::SERVICE_UNAVAILABLE, Some("busy"))
        );
        drop(held);
        let (status, _) = t
            .fetch(post("attach_job", json!({ "kind": "thumbs" })))
            .await;
        assert_eq!(status, StatusCode::OK);
    }

    #[tokio::test]
    async fn health_needs_nothing() {
        let t = server_with(|c| c.password = Some("s3cret".into()));
        let (status, body) = t.fetch(get("/api/health")).await;
        assert_eq!(status, StatusCode::OK);
        let health: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(health["status"], "ok");
        assert_eq!(health["version"], VERSION);
        assert_eq!(health["instance"].as_str().unwrap().len(), 16);
        // everything else asks for the password
        let response = t.send(post("load_categories", json!({}))).await;
        assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
        assert!(
            response.headers()["www-authenticate"]
                .to_str()
                .unwrap()
                .starts_with("Basic ")
        );
        let (status, _) = t.fetch(get("/")).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        let login = |password: &str| {
            use base64::Engine;
            let token =
                base64::engine::general_purpose::STANDARD.encode(format!("marc:{password}"));
            let mut req = post("load_categories", json!({}));
            req.headers_mut()
                .insert("authorization", format!("Basic {token}").parse().unwrap());
            req
        };
        let (status, _) = t.fetch(login("wrong")).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        let (status, _) = t.fetch(login("s3cret")).await;
        assert_eq!(status, StatusCode::OK);
    }

    #[tokio::test]
    async fn foreign_hosts_and_pages_are_refused() {
        let t = server();
        let with = |name: &'static str, value: &'static str| {
            let mut req = post("load_categories", json!({}));
            req.headers_mut().insert(name, value.parse().unwrap());
            req
        };
        // DNS rebinding: the attacker's name points at the NAS
        let (status, body) = t.fetch(with("host", "evil.example.com:8080")).await;
        assert_eq!(status, StatusCode::FORBIDDEN);
        assert!(
            String::from_utf8(body)
                .unwrap()
                .contains("CC_ALLOWED_HOSTS=evil.example.com")
        );
        let (status, _) = t
            .fetch(
                Request::get("/")
                    .header("host", "evil.example.com")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await;
        assert_eq!(status, StatusCode::FORBIDDEN, "not even the page");
        let (status, _) = t
            .fetch(Request::get("/").body(Body::empty()).unwrap())
            .await;
        assert_eq!(status, StatusCode::FORBIDDEN, "no host at all");
        // another page sends a command or embeds an image
        for (name, value) in [
            ("sec-fetch-site", "cross-site"),
            ("sec-fetch-site", "same-site"),
            ("origin", "http://evil.example.com"),
        ] {
            let (status, _) = t.fetch(with(name, value)).await;
            assert_eq!(status, StatusCode::FORBIDDEN, "{name}: {value}");
        }
        let mut plain = post("load_categories", json!({}));
        plain.headers_mut().remove(crate::guard::REQUEST_HEADER);
        assert_eq!(t.fetch(plain).await.0, StatusCode::FORBIDDEN);
        let image = Request::get("/cover/c000000000000.0123456789abcdef.0")
            .header("host", "tower:8080")
            .header("sec-fetch-site", "cross-site")
            .body(Body::empty())
            .unwrap();
        assert_eq!(t.fetch(image).await.0, StatusCode::FORBIDDEN);
        // an allowed name works
        let allowed = server_with(|c| {
            c.allowed_hosts =
                crate::config::AllowedHosts::Private(vec!["comics.example.com".into()]);
        });
        let mut req = post("load_categories", json!({}));
        req.headers_mut()
            .insert("host", "comics.example.com".parse().unwrap());
        req.headers_mut()
            .insert("origin", "https://comics.example.com".parse().unwrap());
        assert_eq!(allowed.fetch(req).await.0, StatusCode::OK);
    }

    #[test]
    fn every_error_code_has_a_status() {
        // a new code must be sorted in `status_of` (the match there is exhaustive); spot checks
        assert_eq!(
            status_of(FsErrorCode::OutsideLibrary),
            StatusCode::BAD_REQUEST
        );
        assert_eq!(status_of(FsErrorCode::JobRunning), StatusCode::CONFLICT);
        assert_eq!(
            status_of(FsErrorCode::Busy),
            StatusCode::SERVICE_UNAVAILABLE
        );
        assert_eq!(
            status_of(FsErrorCode::Io),
            StatusCode::INTERNAL_SERVER_ERROR
        );
        assert_eq!(
            status_of(FsErrorCode::DuplicateChanged),
            StatusCode::CONFLICT
        );
        assert_eq!(
            status_of(FsErrorCode::TrashFailed),
            StatusCode::INTERNAL_SERVER_ERROR
        );
    }

    /// Design 010 §8: the duplicate search runs on the server, reports to its stream and to a
    /// tab that joins; removing copies is no command here, whatever is sent.
    #[tokio::test]
    async fn a_duplicate_search_reports_to_its_stream_and_to_one_that_joins() {
        let t = server();
        // real pages that take a moment to decode: the job is still at work when it is paused
        // right after its start. Every book has other bytes (the note), all have the same pages.
        let page = build::jpeg(600, 900, 1);
        // names in words: names that differ only in a number are other volumes, never copies
        let name = |i: usize| {
            let letter = |n: usize| char::from(b'a' + u8::try_from(n % 26).unwrap());
            format!("Band {}{}.cbz", letter(i / 26), letter(i))
        };
        for i in 0..40 {
            build::cbz(
                &t.lib.join(name(i)),
                &[
                    ("1.jpg", page.clone()),
                    ("2.jpg", page.clone()),
                    ("3.jpg", page.clone()),
                    ("note.txt", format!("book {i}").into_bytes()),
                ],
            );
        }
        // three names of the same bytes
        let original = t.lib.join(name(0));
        std::fs::copy(&original, t.lib.join("Kopie ä 🦸.cbz")).unwrap();
        std::fs::create_dir(t.lib.join("sub")).unwrap();
        std::fs::copy(&original, t.lib.join("sub").join("x.cbz")).unwrap();
        let cat = category(&t).await;
        let (_, none) = t
            .fetch(post("attach_job", json!({ "kind": "duplicates" })))
            .await;
        let none = String::from_utf8(none).unwrap();
        assert!(none.contains("event: result\ndata: null"), "{none}");
        // errors answer like any command
        let (status, e) = t
            .call(
                "start_find_duplicates",
                json!({ "categoryId": "c000000000000", "options": {} }),
            )
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::NOT_FOUND, Some("unknown_category"))
        );
        let (status, e) = t.call("start_find_duplicates", json!({})).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("bad_request"))
        );
        // start: the id is the result; the stream stays open while the job runs
        let started = t
            .send(post(
                "start_find_duplicates",
                json!({ "categoryId": cat, "options": { "similar": true, "name": true, "threshold": 8 } }),
            ))
            .await;
        let mut body = started.into_body();
        let first = body.frame().await.unwrap().unwrap().into_data().unwrap();
        let first = String::from_utf8(first.to_vec()).unwrap();
        let id = first
            .split("data: ")
            .nth(1)
            .and_then(|d| serde_json::from_str::<String>(d.trim()).ok())
            .unwrap_or_else(|| panic!("{first}"));
        assert!(id.starts_with("duplicates-"), "{id}");
        let (status, _) = t
            .call("pause_job", json!({ "jobId": id, "paused": true }))
            .await;
        assert_eq!(status, StatusCode::OK);
        let (status, e) = t
            .call("start_find_duplicates", json!({ "categoryId": cat }))
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::CONFLICT, Some("job_running"))
        );
        // a second tab joins and gets the same id; the thumbnail job is another kind
        let joined = t
            .send(post("attach_job", json!({ "kind": "duplicates" })))
            .await;
        let (_, thumbs) = t
            .fetch(post("attach_job", json!({ "kind": "thumbs" })))
            .await;
        assert!(String::from_utf8(thumbs).unwrap().contains("data: null"));
        t.call("pause_job", json!({ "jobId": id, "paused": false }))
            .await;
        let joined = frames(joined).await;
        assert_eq!(joined[0], ("result".to_owned(), json!(id)));
        assert_eq!(joined.last().unwrap().0, "end");
        let done = joined
            .iter()
            .find(|(_, d)| d["kind"] == "done")
            .map(|(_, d)| d.clone())
            .unwrap_or_else(|| panic!("{joined:?}"));
        assert_eq!(done["cancelled"], false);
        assert_eq!(done["stats"]["books"], 42);
        // all books have the same pages: one group; in it the three files with the same bytes
        let groups = done["groups"].as_array().unwrap();
        assert_eq!(groups.len(), 1, "{groups:?}");
        assert_eq!(groups[0]["kind"], "similar");
        let members = groups[0]["members"].as_array().unwrap();
        assert_eq!(members.len(), 42);
        let id_of = |p: &std::path::Path| cc_lib::scan::book_id(&p.to_string_lossy());
        let mut same_bytes: Vec<&str> = members
            .iter()
            .filter(|m| m["relation"] == "identical")
            .map(|m| m["bookId"].as_str().unwrap())
            .collect();
        same_bytes.sort_unstable();
        let mut expected = [
            id_of(&original),
            id_of(&t.lib.join("Kopie ä 🦸.cbz")),
            id_of(&t.lib.join("sub").join("x.cbz")),
        ];
        expected.sort_unstable();
        assert_eq!(same_bytes, expected);
        assert!(members.iter().all(|m| m["container"] == "zip"));
        // who comes later gets the result, too – and only for this category
        let (status, kept) = t
            .call("kept_duplicates", json!({ "categoryId": cat }))
            .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(kept["categoryId"], json!(cat));
        assert_eq!(kept["threshold"], 8);
        assert_eq!(kept["result"], done);
        let (_, other) = t
            .call("kept_duplicates", json!({ "categoryId": "c000000000000" }))
            .await;
        assert_eq!(other, json!(null));
        // no full path of the server in any event
        let lib = t.lib.to_string_lossy().into_owned();
        for (_, data) in &joined {
            assert!(!data.to_string().contains(&lib), "{data}");
        }
        // the first stream ends too
        let rest = tokio::time::timeout(Duration::from_secs(60), body.collect())
            .await
            .expect("the first stream ends")
            .unwrap()
            .to_bytes();
        let rest = String::from_utf8(rest.to_vec()).unwrap();
        assert!(
            rest.contains("\"kind\":\"done\"") && rest.ends_with("event: end\ndata: {}\n\n"),
            "{rest}"
        );
        // removing copies: no such command, nothing is touched
        let shown = |m: &Value| json!({ "bookId": m["bookId"], "size": 1, "modifiedMs": 1 });
        let (status, e) = t
            .call(
                "start_dedupe",
                json!({ "categoryId": cat, "threshold": 8, "groups": [{
                    "keep": shown(&members[0]),
                    "remove": [{ "bookId": members[1]["bookId"], "size": 1, "modifiedMs": 1, "relation": "identical" }]
                }] }),
            )
            .await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::NOT_FOUND, Some("unknown_command"))
        );
        assert_eq!(std::fs::read_dir(&t.lib).unwrap().count(), 42);
    }

    /// A server whose operator allowed moving, with two books of the same bytes, one more and
    /// the category scanned. `call` sends the password.
    async fn moving_server() -> (TestServer, String) {
        let t = server_with(|c| {
            let lib = c.library_roots.as_ref().unwrap()[0].clone();
            std::fs::create_dir(lib.join("_Dubletten")).unwrap();
            c.duplicates_move_dir = Some(lib.join("_Dubletten"));
            c.password = Some("s3cret".into());
        });
        t.server.check_move_dir().unwrap();
        std::fs::create_dir(t.lib.join("Serie ä")).unwrap();
        for n in ["a.cbz", "b.cbz", "c.cbz"] {
            std::fs::write(t.lib.join("Serie ä").join(n), "same content").unwrap();
        }
        let (status, saved) = t
            .call_as(
                "s3cret",
                "save_categories",
                json!({ "config": { "version": 1, "activeId": null, "categories": [{
                    "id": "", "title": "Comics", "baseDir": t.lib.to_string_lossy(),
                    "bookExtensions": [".cbz"], "icon": "", "thumbsDims": [], "dimIndex": 0,
                    "initialFilter": "" }] } }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{saved}");
        let cat = saved["categories"][0]["id"].as_str().unwrap().to_owned();
        let scanned = t
            .send(with_password(
                post("open_category", json!({ "id": cat })),
                "s3cret",
            ))
            .await;
        frames(scanned).await;
        (t, cat)
    }

    fn move_request(t: &TestServer, cat: &str, copy: &str, relation: &str) -> Value {
        let shown = |n: &str| {
            let path = t.lib.join("Serie ä").join(n);
            let meta = std::fs::metadata(&path).unwrap();
            let ms = meta
                .modified()
                .unwrap()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_millis() as u64;
            json!({ "bookId": cc_lib::scan::book_id(&path.to_string_lossy()),
                "size": meta.len(), "modifiedMs": ms })
        };
        let mut remove = shown(copy);
        remove["relation"] = json!(relation);
        json!({ "categoryId": cat, "threshold": 8,
            "groups": [{ "keep": shown("a.cbz"), "remove": [remove] }] })
    }

    fn done_of(frames: &[(String, Value)]) -> Value {
        frames
            .iter()
            .find(|(_, d)| d["kind"] == "done")
            .map(|(_, d)| d.clone())
            .unwrap_or_else(|| panic!("{frames:?}"))
    }

    /// Design 018 C.3: with the switch copies move into the folder of the configuration –
    /// not without the password, not to a place of the request, only certain copies.
    #[tokio::test]
    async fn duplicates_move_only_as_the_operator_allowed() {
        let (t, cat) = moving_server().await;
        let books = |n: &str| t.lib.join("Serie ä").join(n).is_file();
        let good = move_request(&t, &cat, "b.cbz", "identical");
        // no password, a wrong one
        let (status, _) = t.fetch(post("start_move_duplicates", good.clone())).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        let wrong = with_password(post("start_move_duplicates", good.clone()), "guess");
        assert_eq!(t.fetch(wrong).await.0, StatusCode::UNAUTHORIZED);
        // the browser is told where to
        let (_, info) = t.call_as("s3cret", "get_app_info", json!({})).await;
        assert_eq!(
            info["duplicatesMoveDir"],
            t.lib.join("_Dubletten").to_string_lossy().as_ref()
        );
        // a place in the request: refused as a whole
        for key in ["target", "moveDir", "dir"] {
            let mut bad = good.clone();
            bad[key] = json!("/tmp");
            let (status, _) = t.call_as("s3cret", "start_move_duplicates", bad).await;
            assert_eq!(status, StatusCode::BAD_REQUEST, "{key}");
        }
        // copies nobody vouches for
        for weak in ["similar", "name", "contained", "partial"] {
            let (status, e) = t
                .call_as(
                    "s3cret",
                    "start_move_duplicates",
                    move_request(&t, &cat, "b.cbz", weak),
                )
                .await;
            assert_eq!(
                (status, e["code"].as_str()),
                (StatusCode::CONFLICT, Some("duplicate_changed")),
                "{weak}"
            );
        }
        // „another scan“ that is none: checked anew, left
        let run = |body: Value| {
            let t = &t;
            async move {
                let r = t
                    .send(with_password(post("start_move_duplicates", body), "s3cret"))
                    .await;
                done_of(&frames(r).await)
            }
        };
        let done = run(move_request(&t, &cat, "b.cbz", "scan")).await;
        assert_eq!(done["removed"], json!([]));
        // an invented id
        let mut invented = good.clone();
        invented["groups"][0]["remove"][0]["bookId"] = json!("0123456789abcdef");
        let done = run(invented).await;
        assert_eq!(done["skipped"][0]["code"], "unknown_book");
        assert!(books("a.cbz") && books("b.cbz") && books("c.cbz"));
        // the real thing
        let done = run(good.clone()).await;
        assert_eq!(done["removed"].as_array().unwrap().len(), 1, "{done}");
        assert!(books("a.cbz") && !books("b.cbz") && books("c.cbz"));
        let moved = t.lib.join("_Dubletten").join("Serie ä").join("b.cbz");
        assert_eq!(std::fs::read(&moved).unwrap(), b"same content");
        // the book that stays changed meanwhile: its group is left alone
        let next = move_request(&t, &cat, "c.cbz", "identical");
        std::fs::write(t.lib.join("Serie ä").join("a.cbz"), "new content").unwrap();
        let done = run(next).await;
        assert_eq!(done["skipped"][0]["code"], "duplicate_changed");
        assert!(books("c.cbz"));
        // deleting is still no command here
        let (status, _) = t.call_as("s3cret", "start_dedupe", good).await;
        assert_eq!(status, StatusCode::NOT_FOUND);
    }

    /// A server with an import folder, `_deu/a/as/Asterix/Asterix 01.cbz` and two new books.
    async fn importing_server() -> (TestServer, String) {
        let t = server_with(|c| {
            let lib = c.library_roots.as_ref().unwrap()[0].clone();
            c.import_dir = Some(lib.join("_Imports"));
            c.password = Some("s3cret".into());
        });
        t.server.check_import_dir().unwrap();
        assert!(t.lib.join("_Imports").is_dir(), "made for the operator");
        for (n, page) in [("_Imports/Asterix 02.cbz", 1), ("_Imports/Bessy 5.cbz", 2)] {
            build::cbz(
                &t.lib.join(n),
                &[("1.jpg", build::jpeg(40 * page, 60, page))],
            );
        }
        for n in ["a/as/Asterix/Asterix 01.cbz", "b/be/Bessy/Bessy 001.cbz"] {
            let path = t.lib.join("_deu").join(n);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, n).unwrap();
        }
        let (status, saved) = t
            .call_as(
                "s3cret",
                "save_categories",
                json!({ "config": { "version": 1, "activeId": null, "categories": [{
                    "id": "", "title": "Comics", "baseDir": t.lib.to_string_lossy(),
                    "bookExtensions": [".cbz"], "icon": "", "thumbsDims": [], "dimIndex": 0,
                    "initialFilter": "" }] } }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{saved}");
        let cat = saved["categories"][0]["id"].as_str().unwrap().to_owned();
        (t, cat)
    }

    /// Design 021: a plan, then the decision on it – by ids, with the password, and none of it
    /// without the folder in the configuration.
    #[tokio::test]
    async fn new_books_are_filed_as_the_operator_allowed() {
        let (t, cat) = importing_server().await;
        let (_, info) = t.call_as("s3cret", "get_app_info", json!({})).await;
        assert_eq!(
            info["importDir"],
            t.lib.join("_Imports").to_string_lossy().as_ref()
        );
        let ask = json!({ "categoryId": cat, "source": "imports", "layout": null });
        let (status, _) = t.fetch(post("start_filing_plan", ask.clone())).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        for key in ["dir", "importDir", "target"] {
            let mut bad = ask.clone();
            bad[key] = json!("/etc");
            let (status, _) = t.call_as("s3cret", "start_filing_plan", bad).await;
            assert_eq!(status, StatusCode::BAD_REQUEST, "{key}");
        }
        let r = t
            .send(with_password(post("start_filing_plan", ask), "s3cret"))
            .await;
        let all = frames(r).await;
        let plan = all.iter().find(|(_, d)| d["kind"] == "planned").unwrap().1["plan"].clone();
        let items = plan["items"].as_array().unwrap();
        assert_eq!(items.len(), 2, "{plan}");
        assert_eq!(
            plan["branches"][0],
            json!({ "name": "_deu", "shape": "letters2" })
        );
        assert_eq!(items[0]["targets"][0]["folder"], "_deu/a/as/Asterix");
        let kept = t
            .call_as("s3cret", "kept_filing_plan", json!({ "categoryId": cat }))
            .await;
        assert_eq!(kept.1, plan);
        let order = |book: &Value, more: Value| {
            let mut o = json!({ "planId": plan["id"], "discard": "delete", "groups": [],
                "file": [{ "bookId": book["book"]["id"], "branch": 0 }] });
            for (k, v) in more.as_object().unwrap() {
                o[k] = v.clone();
            }
            o
        };
        // a folder in the request, another plan, no such branch, a path for an id
        let bad = [
            (json!({ "folder": "/etc" }), StatusCode::BAD_REQUEST),
            (json!({ "planId": "x" }), StatusCode::CONFLICT),
            (json!({ "discard": "burn" }), StatusCode::BAD_REQUEST),
            (
                json!({ "file": [{ "bookId": items[0]["book"]["id"], "branch": 9 }] }),
                StatusCode::CONFLICT,
            ),
            (
                json!({ "file": [{ "bookId": "../../etc/passwd", "branch": 0 }] }),
                StatusCode::NOT_FOUND,
            ),
            (
                json!({ "file": [{ "bookId": items[0]["book"]["id"], "branch": 0, "to": "/" }] }),
                StatusCode::BAD_REQUEST,
            ),
        ];
        for (more, expected) in bad {
            let (status, e) = t
                .call_as("s3cret", "start_filing", order(&items[0], more))
                .await;
            assert_eq!(status, expected, "{e}");
        }
        let r = post("start_filing", order(&items[0], json!({})));
        let done = done_of(&frames(t.send(with_password(r, "s3cret")).await).await);
        assert_eq!(done["filed"], json!([items[0]["book"]["id"]]), "{done}");
        assert!(t.lib.join("_deu/a/as/Asterix/Asterix 02.cbz").is_file());
        // nobody decided on the other one; the plan is used up
        assert!(t.lib.join("_Imports/Bessy 5.cbz").is_file());
        let again = order(&items[1], json!({}));
        let (status, e) = t.call_as("s3cret", "start_filing", again).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::CONFLICT, Some("plan_expired"))
        );
        // without the folder in the configuration there is no such command
        let (off, cat) = moving_server().await;
        for (command, body) in [
            (
                "start_filing_plan",
                json!({ "categoryId": cat, "source": "empty" }),
            ),
            ("kept_filing_plan", json!({ "categoryId": cat })),
            (
                "start_filing",
                json!({ "planId": "x", "file": [], "groups": [], "discard": "delete" }),
            ),
        ] {
            let (status, e) = off.call_as("s3cret", command, body).await;
            assert_eq!(
                (status, e["code"].as_str()),
                (StatusCode::NOT_FOUND, Some("unknown_command"))
            );
        }
    }

    /// Design 022: folders by the ids of the plan, an area by its id – and back again.
    #[tokio::test]
    async fn series_folders_change_their_order_by_id() {
        let (t, cat) = importing_server().await;
        let plan = async |more: Value| {
            let mut ask = json!({ "categoryId": cat, "source": "regroup" });
            for (k, v) in more.as_object().unwrap() {
                ask[k] = v.clone();
            }
            let r = post("start_filing_plan", ask);
            let all = frames(t.send(with_password(r, "s3cret")).await).await;
            all.iter().find(|(_, d)| d["kind"] == "planned").unwrap().1["plan"].clone()
        };
        let first = plan(json!({})).await;
        let area = &first["regroup"]["areas"][0];
        assert_eq!(
            (&area["name"], &area["shape"]),
            (&json!("_deu"), &json!("letters2"))
        );
        assert_eq!(first["regroup"]["folders"], json!([]));
        for bad in [
            json!({ "layout": "flat" }),
            json!({ "area": 7 }),
            json!({ "to": "/etc" }),
        ] {
            let mut ask = json!({ "categoryId": cat, "source": "regroup" });
            for (k, v) in bad.as_object().unwrap() {
                ask[k] = v.clone();
            }
            let (status, e) = t.call_as("s3cret", "start_filing_plan", ask).await;
            assert_eq!(status, StatusCode::BAD_REQUEST, "{e}");
        }
        let new = plan(json!({ "layout": "series", "area": area["id"] })).await;
        let folders = new["regroup"]["folders"].as_array().unwrap();
        let asterix = folders.iter().find(|f| f["to"] == "_deu/Asterix").unwrap();
        assert_eq!(asterix["from"], "_deu/a/as/Asterix");
        let order = |plan: &Value, folder: Value| {
            json!({ "planId": plan["id"], "discard": "delete", "groups": [], "file": [],
                "folders": [folder] })
        };
        let (status, _) = t
            .call_as(
                "s3cret",
                "start_filing",
                order(&new, json!("_deu/a/as/Asterix")),
            )
            .await;
        assert_eq!(status, StatusCode::NOT_FOUND, "a path is no id");
        let r = post("start_filing", order(&new, asterix["id"].clone()));
        let done = done_of(&frames(t.send(with_password(r, "s3cret")).await).await);
        assert_eq!(done["filed"], json!([asterix["id"]]), "{done}");
        assert!(t.lib.join("_deu/Asterix").is_dir() && !t.lib.join("_deu/a").exists());
        let back = plan(json!({ "undo": true })).await;
        let folder = &back["regroup"]["folders"][0];
        assert_eq!(folder["to"], "_deu/a/as/Asterix");
        let r = post("start_filing", order(&back, folder["id"].clone()));
        done_of(&frames(t.send(with_password(r, "s3cret")).await).await);
        assert!(t.lib.join("_deu/a/as/Asterix").is_dir());
    }

    /// Design 023: folders of one series, a series by hand, and back again.
    #[tokio::test]
    async fn folders_of_one_series_are_put_together_by_id() {
        let (t, cat) = importing_server().await;
        let write = |rel: &str| {
            let path = t.lib.join(rel);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, rel).unwrap();
        };
        write("_deu/b/be/Betty & Dodge/Betty & Dodge 07.cbz");
        write("_deu/b/be/Betty und Dodge/Betty_und_Dodge_01.cbz");
        write("_deu/b/be/Betty und Dodge/Betty_und_Dodge_02.cbz");
        write("_deu/_/__/024 - Donald/024 - Donald.cbz");
        std::fs::create_dir_all(t.lib.join("_deu/x/xy")).unwrap();
        let plan = async |undo: bool| {
            let ask = json!({ "categoryId": cat, "source": "loose", "undo": undo });
            let r = post("start_filing_plan", ask);
            let all = frames(t.send(with_password(r, "s3cret")).await).await;
            all.iter().find(|(_, d)| d["kind"] == "planned").unwrap().1["plan"].clone()
        };
        let first = plan(false).await;
        let merge = &first["merges"][0];
        assert_eq!(
            json!([
                merge["from"],
                merge["to"],
                merge["books"],
                merge["taken"],
                merge["sure"]
            ]),
            json!([
                "_deu/b/be/Betty & Dodge",
                "_deu/b/be/Betty und Dodge",
                1,
                0,
                true
            ])
        );
        assert_eq!(first["folders"], json!(["_deu/x"]));
        assert_eq!(
            (&first["last"], &first["undo"]),
            (&Value::Null, &json!(false))
        );
        let donald = &first["items"][0];
        assert_eq!(donald["targets"], json!([null]));
        let order = |more: Value| {
            let mut o = json!({ "planId": first["id"], "discard": "delete", "groups": [],
                "file": [] });
            for (k, v) in more.as_object().unwrap() {
                o[k] = v.clone();
            }
            o
        };
        let books = json!([{ "bookId": donald["book"]["id"], "branch": 0 }]);
        for (more, expected) in [
            (json!({ "folders": ["_deu/b/be/Betty & Dodge"] }), 404),
            (
                json!({ "series": [{ "name": "../..", "books": books }] }),
                409,
            ),
            (
                json!({ "series": [{ "name": "x", "books": books, "dir": "/" }] }),
                400,
            ),
            (json!({ "series": [{ "books": books }] }), 400),
        ] {
            let (status, e) = t.call_as("s3cret", "start_filing", order(more)).await;
            assert_eq!(status.as_u16(), expected, "{e}");
        }
        let all = order(json!({ "folders": [merge["id"]],
            "series": [{ "name": "Donald Duck", "books": books }] }));
        let r = post("start_filing", all);
        let done = done_of(&frames(t.send(with_password(r, "s3cret")).await).await);
        assert_eq!(done["filed"].as_array().unwrap().len(), 2, "{done}");
        assert!(
            t.lib
                .join("_deu/b/be/Betty und Dodge/Betty & Dodge 07.cbz")
                .is_file()
        );
        assert!(
            t.lib
                .join("_deu/d/do/Donald Duck/024 - Donald.cbz")
                .is_file()
        );
        assert!(!t.lib.join("_deu/x").exists() && !t.lib.join("_deu/_").exists());
        assert_eq!(plan(false).await["last"]["books"], 2);
        let back = plan(true).await;
        assert_eq!(
            (&back["undo"], back["items"].as_array().unwrap().len()),
            (&json!(true), 2)
        );
        let file: Vec<Value> = back["items"]
            .as_array()
            .unwrap()
            .iter()
            .map(|i| json!({ "bookId": i["book"]["id"], "branch": 0 }))
            .collect();
        let r = post(
            "start_filing",
            json!({ "planId": back["id"], "discard": "delete",
            "groups": [], "file": file }),
        );
        done_of(&frames(t.send(with_password(r, "s3cret")).await).await);
        assert!(
            t.lib
                .join("_deu/b/be/Betty & Dodge/Betty & Dodge 07.cbz")
                .is_file()
        );
        assert!(
            t.lib
                .join("_deu/_/__/024 - Donald/024 - Donald.cbz")
                .is_file()
        );
    }

    #[test]
    fn the_log_line_names_no_book() {
        let end = FilingEvent::Done {
            filed: vec!["0123456789abcdef".into()],
            replaced: Vec::new(),
            discarded: Vec::new(),
            skipped: Vec::new(),
            folders_removed: 2,
            folders_left: 0,
            covers_left: 0,
            cancelled: false,
        };
        assert_eq!(
            log_filing(&end, false).unwrap(),
            "filed 1 books, replaced 0, discarded 0 new copies, removed 2 empty folders, 0 left"
        );
        assert_eq!(
            log_filing(&end, true).unwrap(),
            "moved 1 series folders, removed 2 empty folders, 0 left"
        );
        let bytes = std::sync::atomic::AtomicU64::new(0);
        let progress = DedupeEvent::Progress {
            done: 1,
            total: 2,
            bytes_freed: 77,
            paused: false,
        };
        assert_eq!(log_move(&progress, &bytes), None);
        let done = DedupeEvent::Done {
            removed: vec!["0123456789abcdef".into()],
            skipped: Vec::new(),
            covers_left: 0,
            cancelled: false,
        };
        assert_eq!(
            log_move(&done, &bytes).unwrap(),
            "moved 1 duplicates (77 bytes) to the duplicates folder, 0 left"
        );
    }

    /// A category on the duplicates folder comes from the browser: it stops the moving, never the
    /// next start of the server (review 018 M3).
    #[tokio::test]
    async fn a_category_on_the_duplicates_folder_does_not_stop_the_start() {
        let (t, _) = moving_server().await;
        let dir = t.lib.join("_Dubletten");
        let (status, _) = t
            .call_as(
                "s3cret",
                "save_categories",
                json!({ "config": { "version": 1, "activeId": null, "categories": [{
                    "id": "", "title": "Aside", "baseDir": dir.to_string_lossy(),
                    "bookExtensions": [".cbz"], "icon": "", "thumbsDims": [], "dimIndex": 0,
                    "initialFilter": "" }] } }),
            )
            .await;
        assert_eq!(status, StatusCode::OK);
        assert!(t.server.check_move_dir().is_ok());
        assert!(t.server.core.check_duplicates_folder(&dir, false).is_err());
    }

    /// What the container log says must lead to the setting that is wrong: „Read-only file
    /// system“ alone sends people to the permissions of the folder.
    #[cfg(unix)]
    #[test]
    fn a_folder_that_cannot_be_written_says_what_to_do() {
        use cc_lib::error::FsErrorCode;
        use std::os::unix::fs::PermissionsExt;
        let text = crate::server::with_advice(
            FsErrorCode::ReadOnly,
            "Read-only file system (os error 30)",
        );
        assert!(text.starts_with("Read-only file system (os error 30) – "));
        for part in ["Comics", "Read/Write", ":ro"] {
            assert!(text.contains(part), "{part}: {text}");
        }
        assert_eq!(
            crate::server::with_advice(FsErrorCode::InvalidMoveDir, "the folder is not empty"),
            "the folder is not empty"
        );
        // a library the user of the server may not write to (root writes anywhere)
        for import in [true, false] {
            let t = server_with(|c| {
                let dir = c.library_roots.as_ref().unwrap()[0].join("_Imports");
                if import {
                    c.import_dir = Some(dir);
                } else {
                    std::fs::create_dir(&dir).unwrap();
                    std::fs::set_permissions(&dir, PermissionsExt::from_mode(0o555)).unwrap();
                    c.duplicates_move_dir = Some(dir);
                }
            });
            std::fs::set_permissions(&t.lib, PermissionsExt::from_mode(0o555)).unwrap();
            let checked = t.server.check_move_dir().and(t.server.check_import_dir());
            std::fs::set_permissions(&t.lib, PermissionsExt::from_mode(0o755)).unwrap();
            if std::env::var("USER").as_deref() != Ok("root") {
                let e = checked.unwrap_err();
                assert!(e.contains("PUID") && !e.contains(":ro"), "{e}");
            }
        }
    }

    /// A folder that cannot work stops the start (design 018 C.3).
    #[test]
    fn a_wrong_duplicates_folder_is_found_at_the_start() {
        let check = |make: &dyn Fn(&std::path::Path) -> std::path::PathBuf| {
            let t = server_with(|c| {
                let lib = c.library_roots.as_ref().unwrap()[0].clone();
                c.duplicates_move_dir = Some(make(&lib));
            });
            t.server.check_move_dir()
        };
        assert!(check(&|lib| lib.join("missing")).is_err());
        assert!(
            check(&|lib| {
                std::fs::write(lib.join("a.cbz"), "x").unwrap();
                lib.to_path_buf()
            })
            .unwrap_err()
            .contains("not empty")
        );
        assert!(
            check(&|lib| {
                let dir = lib.join("dup");
                std::fs::create_dir(&dir).unwrap();
                dir
            })
            .is_ok()
        );
        #[cfg(unix)]
        {
            use std::os::unix::fs::{PermissionsExt, symlink};
            assert!(
                check(&|lib| {
                    std::fs::create_dir(lib.join("real")).unwrap();
                    symlink(lib.join("real"), lib.join("link")).unwrap();
                    lib.join("link")
                })
                .is_err()
            );
            let read_only = check(&|lib| {
                let dir = lib.join("dup");
                std::fs::create_dir(&dir).unwrap();
                std::fs::write(dir.join(".cc-duplicates"), "").unwrap();
                std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o555)).unwrap();
                dir
            });
            // root writes anywhere
            if std::env::var("USER").as_deref() != Ok("root") {
                assert!(read_only.unwrap_err().contains("cannot be written"));
            }
        }
    }

    /// Without a password everybody in the network could put a script next to those of the
    /// operator: there is no such command then, the download stays (review 018 N1).
    #[tokio::test]
    async fn a_script_is_stored_only_with_a_password() {
        let t = server();
        for (command, status) in [
            ("store_dedupe_script", StatusCode::NOT_FOUND),
            ("dedupe_script", StatusCode::BAD_REQUEST),
        ] {
            let (got, _) = t.call(command, json!({})).await;
            assert_eq!(got, status, "{command}");
        }
        assert!(!t.server.config.config_dir.join("exports").exists());
        let (_, info) = t.call("get_app_info", json!({})).await;
        assert_eq!(info["storesScripts"], json!(false));
        let t = server_with(|c| c.password = Some("s3cret".into()));
        let (_, info) = t.call_as("s3cret", "get_app_info", json!({})).await;
        assert_eq!(info["storesScripts"], json!(true));
        let (got, _) = t.call_as("s3cret", "store_dedupe_script", json!({})).await;
        assert_eq!(got, StatusCode::BAD_REQUEST);
    }

    /// Design 018 C.4: the script as text and in the exports folder – the same bytes, a name of
    /// the server, nothing executable.
    #[tokio::test]
    async fn a_script_is_answered_or_stored() {
        let (t, cat) = moving_server().await;
        let mut request = move_request(&t, &cat, "b.cbz", "name");
        request.as_object_mut().unwrap().remove("threshold");
        request["options"] = json!({ "action": "move", "target": "/mnt/user/dup",
            "replace": { "from": t.lib.to_string_lossy(), "to": "/mnt/user/Comics" } });
        let (status, script) = t.call_as("s3cret", "dedupe_script", request.clone()).await;
        assert_eq!(status, StatusCode::OK, "{script}");
        let text = script["text"].as_str().unwrap();
        assert!(text.contains("copy other '/mnt/user/Comics/Serie ä/a.cbz' 12"));
        let (status, path) = t
            .call_as("s3cret", "store_dedupe_script", request.clone())
            .await;
        assert_eq!(status, StatusCode::OK, "{path}");
        let path = std::path::PathBuf::from(path.as_str().unwrap());
        assert_eq!(
            path.parent().unwrap(),
            t.server.config.config_dir.join("exports")
        );
        let stored = std::fs::read_to_string(&path).unwrap();
        let without_date = |s: &str| {
            s.lines()
                .filter(|l| !l.starts_with("# Created:"))
                .map(str::to_owned)
                .collect::<Vec<_>>()
        };
        assert_eq!(without_date(&stored), without_date(text));
        // a name or a place in the request
        for key in ["name", "path", "file"] {
            let mut bad = request.clone();
            bad[key] = json!("../../evil.sh");
            let (status, _) = t.call_as("s3cret", "store_dedupe_script", bad).await;
            assert_eq!(status, StatusCode::BAD_REQUEST, "{key}");
        }
        let mut bad = request;
        bad["options"]["target"] = json!("dup");
        let (status, e) = t.call_as("s3cret", "dedupe_script", bad).await;
        assert_eq!(
            (status, e["code"].as_str()),
            (StatusCode::BAD_REQUEST, Some("invalid_export"))
        );
        assert_eq!(
            std::fs::read_dir(path.parent().unwrap()).unwrap().count(),
            1
        );
    }
}
