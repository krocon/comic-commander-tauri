//! The commands of the app over HTTP (design 016 E5): `POST /api/<command>` with the arguments
//! as a JSON object – the same names and arguments as the Tauri commands of the desktop app, so
//! the frontend calls both hosts alike. Thin: check the arguments, run [`AppCore`] on a blocking
//! thread, turn an `FsError` into a status.
//!
//! Commands that report events (`open_category`, `open_book`, `start_generate_thumbs`,
//! `start_find_duplicates`, `attach_job`) answer with an event stream ([`crate::events`]). What
//! needs a window or a desktop (`pick_folder`, `open_book_external`, `reveal_book`,
//! `toggle_fullscreen`, `set_app_menu`, `quit_app`) does not exist here – and neither does
//! `start_dedupe` (design 010 §8): the server is a network face, it never deletes a book.

use crate::events::{self, Outbox};
use crate::server::{MAX_BODY, NAME, Server, VERSION};
use axum::Json;
use axum::body::Bytes;
use axum::extract::{Path, Request, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use cc_lib::app::AppCore;
use cc_lib::categories::CategoriesConfig;
use cc_lib::duplicates::model::DupOptions;
use cc_lib::error::{FsError, FsErrorCode};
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
        | C::OutsideLibrary => StatusCode::BAD_REQUEST,
        C::PermissionDenied => StatusCode::FORBIDDEN,
        // both only come from the job that removes copies – which the server does not offer
        C::JobRunning | C::DuplicateChanged => StatusCode::CONFLICT,
        C::ArchiveError
        | C::ArchiveTooLarge
        | C::ArchiveEncrypted
        | C::UnsupportedFormat
        | C::UnsupportedImage
        | C::NoImage => StatusCode::UNPROCESSABLE_ENTITY,
        C::Busy => StatusCode::SERVICE_UNAVAILABLE,
        C::Timeout => StatusCode::GATEWAY_TIMEOUT,
        C::NoHomeDirectory | C::Io | C::ProgramNotFound | C::TrashFailed => {
            StatusCode::INTERNAL_SERVER_ERROR
        }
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

/// The body of a command: at most [`MAX_BODY`], within [`BODY_TIMEOUT`].
async fn read_body(request: Request) -> Result<Bytes, Box<Response>> {
    let body = axum::body::to_bytes(request.into_body(), MAX_BODY);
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

#[derive(Deserialize)]
struct Kind {
    kind: String,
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
    let body = match read_body(request).await {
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
        "get_app_info" => Json(cc_lib::about::app_info(NAME, VERSION)).into_response(),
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
        "attach_job" => {
            let a = args!(Kind);
            stream(&server, move |out| {
                // the job lets this listener go when its stream is gone (a closed tab)
                let stream = out.clone();
                let alive: cc_lib::jobs::Alive = Arc::new(move || stream.is_open());
                Ok(if a.kind == cc_lib::jobs::duplicates::KIND {
                    core.attach_duplicates_while(Arc::new(move |e| out.send(&e)), Some(alive))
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
}
