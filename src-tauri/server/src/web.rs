//! The frontend: the files `ng build` wrote, served from `CC_WEB_DIR` (design 016 E5). The
//! same build as in the desktop app – it finds out at run time that it talks HTTP.
//!
//! Small and strict instead of general: only `GET`/`HEAD`, only plain names (no `..`, no
//! dot-files, no backslash), only files below the folder. Files with a hash in their name never
//! change (`immutable`), `index.html` is always asked for again. A `.gz` next to a file is sent
//! to browsers that take gzip (the image is built with them) – nothing is compressed at run time.

use crate::server::Server;
use axum::body::Body;
use axum::extract::{Request, State};
use axum::http::{HeaderMap, Method, StatusCode, header};
use axum::response::{IntoResponse, Response};
use std::path::{Path, PathBuf};
use std::sync::Arc;

/// The type of a file by its extension – what an Angular build contains.
pub fn mime_of(name: &str) -> &'static str {
    match name
        .rsplit_once('.')
        .map(|(_, e)| e.to_ascii_lowercase())
        .as_deref()
    {
        Some("html") => "text/html; charset=utf-8",
        Some("js" | "mjs") => "text/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json" | "map") => "application/json",
        Some("txt") => "text/plain; charset=utf-8",
        Some("svg") => "image/svg+xml",
        Some("png") => "image/png",
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("webp") => "image/webp",
        Some("gif") => "image/gif",
        Some("ico") => "image/x-icon",
        Some("woff2") => "font/woff2",
        Some("woff") => "font/woff",
        Some("ttf") => "font/ttf",
        _ => "application/octet-stream",
    }
}

/// `main-PDB6VNL5.js`, `media/font-XYZ12345.woff2`: the build puts a hash of the content into
/// the name – such a file never changes.
pub fn is_hashed(name: &str) -> bool {
    let file = name.rsplit('/').next().unwrap_or(name);
    let Some((stem, _ext)) = file.rsplit_once('.') else {
        return false;
    };
    stem.rsplit_once('-').is_some_and(|(_, hash)| {
        hash.len() == 8
            && hash
                .bytes()
                .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit())
    })
}

/// The file a request path names, below `root` – `None` for anything that is not a plain path.
pub fn resolve(root: &Path, url_path: &str) -> Option<PathBuf> {
    let decoded = percent_encoding::percent_decode_str(url_path)
        .decode_utf8()
        .ok()?;
    // exactly one leading slash: `//host/x` is not a path of ours
    let rel = decoded.strip_prefix('/').unwrap_or(&decoded);
    if rel.is_empty() {
        return Some(root.join("index.html"));
    }
    let mut path = root.to_path_buf();
    for segment in rel.split('/') {
        let plain = !segment.is_empty()
            && !segment.starts_with('.')
            && !segment
                .chars()
                .any(|c| c == '\\' || c == ':' || c.is_control());
        if !plain {
            return None;
        }
        path.push(segment);
    }
    Some(path)
}

/// The CSP hashes (`sha256-…`) of the inline scripts of a page. Angular's build puts one into
/// `index.html` (it switches the style sheet on after the critical CSS); `script-src 'self'`
/// would block it and leave the page without styles. The desktop app gets the same hashes from
/// Tauri at build time – here they are computed when the server starts.
pub fn inline_script_hashes(html: &str) -> Vec<String> {
    use base64::Engine;
    use sha2::{Digest, Sha256};
    let lower = html.to_ascii_lowercase();
    let mut hashes = Vec::new();
    let mut at = 0;
    while let Some(start) = lower[at..].find("<script").map(|i| at + i) {
        let Some(tag_end) = lower[start..].find('>').map(|i| start + i) else {
            break;
        };
        let Some(close) = lower[tag_end..].find("</script").map(|i| tag_end + i) else {
            break;
        };
        let attributes = &lower[start + "<script".len()..tag_end];
        let content = &html[tag_end + 1..close];
        // a script with `src` is covered by `'self'`
        let external = attributes
            .split_ascii_whitespace()
            .any(|a| a.starts_with("src=") || a == "src");
        if !external && !content.trim().is_empty() {
            let digest = Sha256::digest(content.as_bytes());
            let hash = base64::engine::general_purpose::STANDARD.encode(digest);
            if !hashes.contains(&hash) {
                hashes.push(hash);
            }
        }
        at = close + "</script".len();
    }
    hashes
}

fn accepts_gzip(headers: &HeaderMap) -> bool {
    headers
        .get(header::ACCEPT_ENCODING)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| {
            v.split(',')
                .any(|e| e.split(';').next().is_some_and(|n| n.trim() == "gzip"))
        })
}

fn not_found() -> Response {
    (StatusCode::NOT_FOUND, "Not found.\n").into_response()
}

/// Everything that is no API route.
pub async fn serve(State(server): State<Arc<Server>>, req: Request) -> Response {
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return StatusCode::METHOD_NOT_ALLOWED.into_response();
    }
    let url_path = req.uri().path().to_owned();
    let Some(file) = resolve(&server.config.web_dir, &url_path) else {
        return not_found();
    };
    let gzip = accepts_gzip(req.headers());
    let head = req.method() == Method::HEAD;
    let read = tokio::task::spawn_blocking(move || {
        if !file.is_file() {
            return None;
        }
        let name = file.to_string_lossy().into_owned();
        if gzip {
            let mut packed = file.clone().into_os_string();
            packed.push(".gz");
            if let Ok(bytes) = std::fs::read(&packed) {
                return Some((name, bytes, true));
            }
        }
        std::fs::read(&file).ok().map(|bytes| (name, bytes, false))
    })
    .await;
    let Ok(Some((name, bytes, packed))) = read else {
        return not_found();
    };
    let cache = if name.ends_with("index.html") {
        "no-cache"
    } else if is_hashed(&name) {
        "public, max-age=31536000, immutable"
    } else {
        "public, max-age=3600"
    };
    let mut response = Response::builder()
        .header(header::CONTENT_TYPE, mime_of(&name))
        .header(header::CACHE_CONTROL, cache)
        .header(header::VARY, "Accept-Encoding")
        .header(header::CONTENT_LENGTH, bytes.len());
    if packed {
        response = response.header(header::CONTENT_ENCODING, "gzip");
    }
    response
        .body(if head {
            Body::empty()
        } else {
            Body::from(bytes)
        })
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::server::testing::*;
    use axum::http::Request;

    #[test]
    fn only_plain_paths_resolve() {
        let root = Path::new("/app/web");
        assert_eq!(resolve(root, "/"), Some(root.join("index.html")));
        assert_eq!(resolve(root, ""), Some(root.join("index.html")));
        assert_eq!(
            resolve(root, "/main-PDB6VNL5.js"),
            Some(root.join("main-PDB6VNL5.js"))
        );
        assert_eq!(
            resolve(root, "/media/a%20b.woff2"),
            Some(root.join("media").join("a b.woff2"))
        );
        for bad in [
            "/../etc/passwd",
            "/..",
            "/a/../../b",
            "/%2e%2e/secret",
            "/a/%2E%2E/b",
            "/.env",
            "/media/.hidden",
            "//etc/passwd",
            "/a//b",
            "/a\\b",
            "/a%5Cb",
            "/C:/Windows",
            "/a%00b",
            "/%ff",
            "/a/",
        ] {
            assert_eq!(resolve(root, bad), None, "{bad}");
        }
    }

    /// The script Angular 22 writes into `index.html`, with the hash Chrome asked for when the
    /// CSP blocked it.
    #[test]
    fn inline_scripts_get_their_csp_hash() {
        let script = "document.querySelectorAll('link[data-beasties-media]').forEach(function(l){l.media=l.getAttribute('data-beasties-media');l.removeAttribute('data-beasties-media')})";
        let html = format!(
            "<!doctype html><html><head><link rel=\"stylesheet\" href=\"styles-QJRL6UZO.css\" media=\"print\" data-beasties-media=\"all\"></head>\n\
             <body><app-root></app-root>\n<script src=\"main-2WAMXAHY.js\" type=\"module\"></script><script>{script}</script>\n\
             <SCRIPT type=\"module\">{script}</SCRIPT><script></script><script src=x.js>ignored</script></body></html>"
        );
        assert_eq!(
            inline_script_hashes(&html),
            ["LMY6wYoFV9I4wWzxaq1N/dTpl4iurQktw706UCHK3vM="],
            "one hash: the script with src and the empty one need none, the double counts once"
        );
        assert!(inline_script_hashes("<html><script src=\"a.js\"></script></html>").is_empty());
        // broken markup ends the search, it never panics
        assert!(inline_script_hashes("<script>never closed").is_empty());
        assert!(inline_script_hashes("<script").is_empty());
        assert_eq!(inline_script_hashes("<script>ä🦸</script>").len(), 1);
    }

    #[test]
    fn types_and_hashes() {
        assert_eq!(mime_of("index.html"), "text/html; charset=utf-8");
        assert_eq!(
            mime_of("main-PDB6VNL5.JS"),
            "text/javascript; charset=utf-8"
        );
        assert_eq!(mime_of("fontawesome-webfont.woff2"), "font/woff2");
        assert_eq!(mime_of("wall2.webp"), "image/webp");
        assert_eq!(mime_of("LICENSE"), "application/octet-stream");
        assert!(is_hashed("main-PDB6VNL5.js"));
        assert!(is_hashed(
            "/app/web/media/fontawesome-webfont-AB12CD34.woff2"
        ));
        for plain in [
            "index.html",
            "favicon.png",
            "logo.svg",
            "wall-2.webp",
            "main-pdb6vnl5.js",
            "a-TOOLONG123.js",
            "noext-PDB6VNL5",
        ] {
            assert!(!is_hashed(plain), "{plain}");
        }
    }

    #[tokio::test]
    async fn the_inline_script_of_the_page_may_run() {
        let page = "<!doctype html><app-root></app-root><script src=\"main.js\"></script><script>go()</script>";
        let t = server_with_index(page, |_| {});
        let hash = &inline_script_hashes(page)[0];
        // on every answer – the policy of the document is what counts
        for path in ["/", "/api/health", "/nope"] {
            let csp = t.send(get(path)).await.headers()["content-security-policy"]
                .to_str()
                .unwrap()
                .to_owned();
            assert!(
                csp.contains(&format!("script-src 'self' 'sha256-{hash}';")),
                "{path}: {csp}"
            );
        }
    }

    #[tokio::test]
    async fn serves_the_frontend_and_nothing_else() {
        let t = server();
        std::fs::write(t.web.join("index.html"), "<!doctype html><app-root>").unwrap();
        std::fs::write(t.web.join("main-PDB6VNL5.js"), "console.log(1)").unwrap();
        std::fs::write(t.web.join("main-PDB6VNL5.js.gz"), [0x1f, 0x8b, 8, 0]).unwrap();
        std::fs::write(t.web.join("favicon.png"), [0x89, b'P', b'N', b'G']).unwrap();
        std::fs::write(t.web.join(".secret"), "x").unwrap();
        std::fs::create_dir(t.web.join("media")).unwrap();
        std::fs::write(t.web.join("media").join("font-AB12CD34.woff2"), "f").unwrap();
        // a file next to the folder is out of reach
        std::fs::write(t.web.parent().unwrap().join("outside.txt"), "secret").unwrap();

        let index = t.send(get("/")).await;
        assert_eq!(index.status(), StatusCode::OK);
        // no inline script in this page: scripts only from ourselves
        assert!(
            index.headers()["content-security-policy"]
                .to_str()
                .unwrap()
                .contains("script-src 'self';")
        );
        assert_eq!(index.headers()["content-type"], "text/html; charset=utf-8");
        assert_eq!(index.headers()["cache-control"], "no-cache");
        assert!(
            index.headers()["content-security-policy"]
                .to_str()
                .unwrap()
                .contains("default-src 'self'")
        );
        assert_eq!(index.headers()["x-frame-options"], "DENY");
        let (_, body) = t.fetch(get("/index.html")).await;
        assert_eq!(body, b"<!doctype html><app-root>");

        let script = t.send(get("/main-PDB6VNL5.js")).await;
        assert_eq!(
            script.headers()["cache-control"],
            "public, max-age=31536000, immutable"
        );
        assert!(!script.headers().contains_key("content-encoding"));
        let packed = t
            .send(
                Request::get("/main-PDB6VNL5.js")
                    .header("host", "tower")
                    .header("accept-encoding", "br, gzip;q=0.8")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await;
        assert_eq!(packed.headers()["content-encoding"], "gzip");
        assert_eq!(
            packed.headers()["content-type"],
            "text/javascript; charset=utf-8"
        );
        assert_eq!(packed.headers()["content-length"], "4");
        assert_eq!(
            t.send(get("/favicon.png")).await.headers()["cache-control"],
            "public, max-age=3600"
        );
        assert_eq!(
            t.send(get("/media/font-AB12CD34.woff2")).await.status(),
            StatusCode::OK
        );

        let head = t
            .send(
                Request::head("/")
                    .header("host", "tower")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await;
        assert_eq!(head.status(), StatusCode::OK);
        assert_eq!(head.headers()["content-length"], "25");

        for missing in [
            "/nope.js",
            "/.secret",
            "/../outside.txt",
            "/%2e%2e/outside.txt",
            "/media",
            "/media/",
            "/main-PDB6VNL5.js.gz/x",
        ] {
            assert_eq!(
                t.send(get(missing)).await.status(),
                StatusCode::NOT_FOUND,
                "{missing}"
            );
        }
        let post = t
            .send(
                Request::post("/")
                    .header("host", "tower")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await;
        assert_eq!(post.status(), StatusCode::METHOD_NOT_ALLOWED);
    }
}
