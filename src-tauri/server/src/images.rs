//! Covers, pages and downloads (design 016 E5/E7). The desktop app serves covers and pages
//! through its own URI schemes (`cccover`, `ccpage`); here the same paths are plain routes:
//!
//! - `GET /cover/<category>.<book>.<dim>?v=<mtime>` – only books a scan listed (design 003 E1)
//! - `GET /page/<token>.<page>.<width>` – only pages of an open book (design 005 E7)
//! - `GET /download/<category>.<book>` – the book itself, as an attachment (the server's
//!   "open with the default app", legacy §6)
//!
//! No path of the file system ever comes from the browser: ids and tokens only.

use crate::server::Server;
use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::{HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Response};
use cc_lib::cover::{self, Reply};
use percent_encoding::{AsciiSet, NON_ALPHANUMERIC, utf8_percent_encode};
use std::sync::Arc;
use tokio_util::io::ReaderStream;

/// Characters RFC 5987 allows unescaped in `filename*` (attr-char).
const ATTR_CHAR: &AsciiSet = &NON_ALPHANUMERIC
    .remove(b'!')
    .remove(b'#')
    .remove(b'$')
    .remove(b'&')
    .remove(b'+')
    .remove(b'-')
    .remove(b'.')
    .remove(b'^')
    .remove(b'_')
    .remove(b'`')
    .remove(b'|')
    .remove(b'~');

/// A [`Reply`] of the core as an HTTP answer. A cover never changes under its URL (it holds the
/// book's mtime), a page not under its token: both may be kept – by the browser only
/// (`private`: with a password a shared cache must not hand them out).
fn image(reply: Reply) -> Response {
    let cache = if reply.status == 200 {
        "private, max-age=31536000, immutable"
    } else {
        "no-store"
    };
    Response::builder()
        .status(reply.status)
        .header(header::CONTENT_TYPE, reply.mime)
        .header(header::CACHE_CONTROL, cache)
        .body(Body::from(reply.body))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

pub async fn cover(State(server): State<Arc<Server>>, Path(file): Path<String>) -> Response {
    let (tx, rx) = tokio::sync::oneshot::channel();
    let core = server.core.clone();
    // the lookup reads files; the answer comes at once or when the cover pool is done
    tokio::task::spawn_blocking(move || {
        core.serve_cover(
            &file,
            Box::new(move |reply| {
                let _ = tx.send(reply);
            }),
        );
    });
    match rx.await {
        Ok(reply) => image(reply),
        Err(_) => image(Reply::status(500)),
    }
}

pub async fn page(State(server): State<Arc<Server>>, Path(file): Path<String>) -> Response {
    let core = server.core.clone();
    match tokio::task::spawn_blocking(move || core.serve_page(&file)).await {
        Ok(reply) => image(reply),
        Err(_) => image(Reply::status(500)),
    }
}

/// `attachment` with the file name twice: plain ASCII for old clients, the real name after it
/// (RFC 6266 / RFC 5987).
pub fn content_disposition(name: &str) -> String {
    let ascii: String = name
        .chars()
        .map(|c| match c {
            '"' | '\\' | '/' | ';' | '%' => '_',
            c if c.is_ascii() && !c.is_ascii_control() => c,
            _ => '_',
        })
        .collect();
    format!(
        "attachment; filename=\"{ascii}\"; filename*=UTF-8''{}",
        utf8_percent_encode(name, ATTR_CHAR)
    )
}

/// The book as a file for the browser to save. Always `application/octet-stream` and
/// `attachment`: a "book" with HTML inside is never shown in our origin.
pub async fn download(State(server): State<Arc<Server>>, Path(file): Path<String>) -> Response {
    // the ids are checked like those of a cover
    let Some(req) = cover::parse_path(&format!("{file}.0")) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let Some(permit) = server.download_permit() else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    let core = server.core.clone();
    let opened = tokio::task::spawn_blocking(move || {
        let path = core.resolve_book(&req.category_id, &req.book_id)?;
        let file =
            std::fs::File::open(&path).map_err(|e| cc_lib::error::FsError::from_io(&e, &path))?;
        let len = file
            .metadata()
            .map_err(|e| cc_lib::error::FsError::from_io(&e, &path))?
            .len();
        let name = path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| "book".to_owned());
        Ok::<_, cc_lib::error::FsError>((file, len, name))
    })
    .await;
    let (file, len, name) = match opened {
        Ok(Ok(found)) => found,
        // unknown ids, a book that is gone: no detail for the browser
        Ok(Err(e)) => return crate::api::status_of(e.code).into_response(),
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };
    let stream = ReaderStream::with_capacity(tokio::fs::File::from_std(file), 256 << 10);
    // the place is free again when the body was sent (or the client left)
    let body = Body::from_stream(Held {
        stream,
        _permit: permit,
    });
    let disposition = HeaderValue::from_str(&content_disposition(&name))
        .unwrap_or_else(|_| HeaderValue::from_static("attachment"));
    Response::builder()
        .header(header::CONTENT_TYPE, "application/octet-stream")
        .header(header::CONTENT_LENGTH, len)
        .header(header::CONTENT_DISPOSITION, disposition)
        .header(header::CACHE_CONTROL, "no-store")
        .body(body)
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

/// A stream that keeps its download place until it is dropped.
struct Held<S> {
    stream: S,
    _permit: crate::events::Permit,
}

impl<S: futures_core::Stream + Unpin> futures_core::Stream for Held<S> {
    type Item = S::Item;

    fn poll_next(
        self: std::pin::Pin<&mut Self>,
        cx: &mut std::task::Context<'_>,
    ) -> std::task::Poll<Option<Self::Item>> {
        std::pin::Pin::new(&mut self.get_mut().stream).poll_next(cx)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::server::MAX_DOWNLOADS;
    use crate::server::testing::*;
    use serde_json::json;

    #[test]
    fn file_names_survive_the_header() {
        assert_eq!(
            content_disposition("Hägar 🦸 01.cbz"),
            "attachment; filename=\"H_gar _ 01.cbz\"; filename*=UTF-8''H%C3%A4gar%20%F0%9F%A6%B8%2001.cbz"
        );
        // nothing that ends the quoted string or the header
        let odd = content_disposition("a\"b\\c;d\r\ne%f.cbz");
        assert!(
            odd.starts_with("attachment; filename=\"a_b_c_d__e_f.cbz\";"),
            "{odd}"
        );
        assert!(!odd.contains('\r') && !odd.contains('\n'));
        assert!(HeaderValue::from_str(&odd).is_ok());
    }

    #[tokio::test]
    async fn images_and_downloads_only_by_id() {
        let t = server();
        let book = t.lib.join("Hägar 🦸 01.cbz");
        build::cbz(&book, &[("1.jpg", build::jpeg(40, 60, 1))]);
        let bytes = std::fs::read(&book).unwrap();
        let (_, saved) = t
            .call(
                "save_categories",
                json!({ "config": { "categories": [
                    { "baseDir": t.lib.to_string_lossy(), "bookExtensions": [".cbz"] }
                ] } }),
            )
            .await;
        let cat = saved["categories"][0]["id"].as_str().unwrap().to_owned();
        let id = cc_lib::scan::book_id(&book.to_string_lossy());
        // not scanned yet: nothing is known
        let (status, _) = t.fetch(get(&format!("/download/{cat}.{id}"))).await;
        assert_eq!(status, StatusCode::NOT_FOUND);
        let (status, _) = t.fetch(get(&format!("/cover/{cat}.{id}.0"))).await;
        assert_eq!(status, StatusCode::NOT_FOUND);
        t.fetch(post("open_category", json!({ "id": cat }))).await;

        let response = t.send(get(&format!("/download/{cat}.{id}"))).await;
        assert_eq!(response.status(), StatusCode::OK);
        let headers = response.headers().clone();
        assert_eq!(headers["content-type"], "application/octet-stream");
        assert_eq!(headers["content-length"], bytes.len().to_string().as_str());
        assert_eq!(headers["cache-control"], "no-store");
        assert_eq!(headers["x-content-type-options"], "nosniff");
        let disposition = headers["content-disposition"].to_str().unwrap();
        assert!(
            disposition.contains("filename*=UTF-8''H%C3%A4gar%20%F0%9F%A6%B8%2001.cbz"),
            "{disposition}"
        );
        let (_, body) = t.fetch(get(&format!("/download/{cat}.{id}"))).await;
        assert_eq!(body, bytes);
        assert!(
            t.server.download_permit().is_some(),
            "the places are free again"
        );

        // wrong shapes are not found – never a path
        for bad in [
            format!("/download/{cat}.{id}.0"),
            format!("/download/{cat}"),
            "/download/..%2F..%2Fetc%2Fpasswd".to_owned(),
            format!("/download/{cat}.{}", "0".repeat(16)),
            format!("/cover/{cat}.{id}.99"),
            format!("/cover/{cat}.{id}"),
            "/cover/x".to_owned(),
            "/page/x".to_owned(),
            "/page/0123456789abcdef.0.0".to_owned(),
        ] {
            let response = t.send(get(&bad)).await;
            assert_eq!(response.status(), StatusCode::NOT_FOUND, "{bad}");
            assert_ne!(
                response
                    .headers()
                    .get("cache-control")
                    .map(|v| v.to_str().unwrap()),
                Some("private, max-age=31536000, immutable")
            );
        }
        // a failed image is not kept by the browser
        let missing = t.send(get("/page/0123456789abcdef.0.0")).await;
        assert_eq!(missing.headers()["cache-control"], "no-store");
    }

    #[tokio::test]
    async fn downloads_are_limited() {
        let t = server();
        let held: Vec<_> = (0..MAX_DOWNLOADS)
            .map(|_| t.server.download_permit().unwrap())
            .collect();
        let (status, _) = t
            .fetch(get("/download/c000000000000.0123456789abcdef"))
            .await;
        assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
        drop(held);
        let (status, _) = t
            .fetch(get("/download/c000000000000.0123456789abcdef"))
            .await;
        assert_eq!(status, StatusCode::NOT_FOUND);
    }
}
