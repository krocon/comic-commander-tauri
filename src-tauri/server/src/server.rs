//! The server: its state, the routes and the loop that accepts connections.

use crate::config::Config;
use crate::events::{self, Permit};
use crate::{api, guard, images, web};
use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::HeaderValue;
use axum::routing::{get, post};
use cc_lib::app::{AppCore, Dirs, Options};
use cc_lib::duplicates::move_dir;
use cc_lib::error::FsErrorCode;
use hyper_util::rt::{TokioIo, TokioTimer};
use std::collections::HashSet;
use std::future::Future;
use std::pin::pin;
use std::sync::atomic::AtomicUsize;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::net::TcpListener;
use tokio::sync::{Semaphore, watch};
use tower::ServiceExt;

pub const NAME: &str = "Comic Commander";
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
/// Largest request body: `categories.json` and an old config are at most 1 MiB each.
pub const MAX_BODY: usize = 2 << 20;
/// … but the commands of the duplicates name books one by one: a large library has many.
pub const MAX_BODY_BOOKS: usize = 16 << 20;
/// Connections open at once; more wait in the listen queue of the system.
pub const MAX_CONNECTIONS: usize = 512;
/// Downloads running at once; more are refused with 503.
pub const MAX_DOWNLOADS: usize = 16;
/// Time the open connections get to finish after the stop signal (event streams never do).
pub const SHUTDOWN_GRACE: Duration = Duration::from_secs(2);

pub struct Server {
    pub core: Arc<AppCore>,
    pub config: Config,
    /// Changes with every start: a page that was loaded before the restart notices it
    /// (its books and tokens are unknown to the new process).
    pub instance: String,
    /// The `Content-Security-Policy` of every answer, with the hashes of the inline scripts of
    /// the frontend's `index.html` (read once, at the start).
    pub csp: HeaderValue,
    pub wrong_password_delay: Duration,
    streams: Arc<AtomicUsize>,
    downloads: Arc<AtomicUsize>,
    refused_hosts: Mutex<HashSet<String>>,
}

fn can_be_written(dir: &std::path::Path) -> Result<(), String> {
    let probe = dir.join(format!(".write-test-{}", std::process::id()));
    std::fs::write(&probe, b"")
        .and_then(|()| std::fs::remove_file(&probe))
        .map_err(|e| with_advice(move_dir::code_of(&e), &format!("cannot be written ({e})")))
}

/// Why a folder cannot be used, and which setting changes that. A library that is mapped
/// read-only and one the user of the server may not write to look the same from outside, but
/// the permissions of a folder do nothing for the first.
pub(crate) fn with_advice(code: FsErrorCode, why: &str) -> String {
    let what_to_do = match code {
        FsErrorCode::ReadOnly => {
            "the comics are mapped read-only, whatever the permissions of the folder are. Map them \
             with write access: on Unraid edit the container and set the Access Mode of the path \
             \"Comics\" to Read/Write; with Docker leave out \":ro\""
        }
        FsErrorCode::PermissionDenied => {
            "the user this server runs as (PUID/PGID, on Unraid 99:100) may not write there. It \
             needs that in the whole collection, not only in this folder"
        }
        _ => return why.to_owned(),
    };
    format!("{why} – {what_to_do}")
}

impl Server {
    pub fn new(config: Config) -> Arc<Self> {
        let core = AppCore::new(
            Dirs {
                config: config.config_dir.clone(),
                cache: config.cache_dir.clone(),
            },
            Options {
                library_roots: config.library_roots.clone(),
                max_open_books: config.max_open_books,
                // a server writes only into its own folders (design 009 E6)
                library_writes: false,
                // … unless its operator named a folder for duplicates (design 018 C.3)
                duplicates_move_dir: config.duplicates_move_dir.clone(),
                // … or one for new books (design 021 E1)
                import_dir: config.import_dir.clone(),
            },
        );
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_or(0, |d| d.as_nanos());
        let seed = format!("{nanos}\0{}", std::process::id());
        let index = std::fs::read_to_string(config.web_dir.join("index.html")).unwrap_or_default();
        let csp = HeaderValue::from_str(&guard::csp(&web::inline_script_hashes(&index)))
            .unwrap_or_else(|_| HeaderValue::from_static("default-src 'self'"));
        Arc::new(Self {
            core,
            config,
            csp,
            instance: format!("{:016x}", cc_lib::categories::fnv64(seed.as_bytes())),
            wrong_password_delay: guard::WRONG_PASSWORD_DELAY,
            streams: Arc::new(AtomicUsize::new(0)),
            downloads: Arc::new(AtomicUsize::new(0)),
            refused_hosts: Mutex::new(HashSet::new()),
        })
    }

    /// The duplicates folder is usable (design 018 C.3): there, no link, no category, not
    /// full of something else, writable. Asked once before the server starts to answer – a
    /// switch that cannot work should say so at once. Then every move checks again.
    pub fn check_move_dir(&self) -> Result<(), String> {
        let Some(dir) = &self.config.duplicates_move_dir else {
            return Ok(());
        };
        let wrong = |why: String| format!("CC_DUPLICATES_MOVE_DIR ({}): {why}", dir.display());
        // the folder itself first; a category on it was made in the browser and must not keep the
        // server from starting – moving is refused until it is gone
        let own = [
            self.core.dirs().config.as_path(),
            self.core.dirs().cache.as_path(),
        ];
        move_dir::prepare(dir, false, &[], &own)
            .map_err(|e| wrong(with_advice(e.code, &e.message)))?;
        if let Err(e) = self.core.check_duplicates_folder(dir, false) {
            println!("{} – moving duplicates is refused", wrong(e.message));
        }
        can_be_written(dir).map_err(wrong)
    }

    /// The same for the import folder (design 021 E1) – which is made when it is missing, so
    /// that there is one to copy books into.
    pub fn check_import_dir(&self) -> Result<(), String> {
        let Some(dir) = &self.config.import_dir else {
            return Ok(());
        };
        let wrong = |why: String| format!("CC_IMPORT_DIR ({}): {why}", dir.display());
        let dirs = self.core.dirs();
        let mut own = vec![dirs.config.as_path(), dirs.cache.as_path()];
        own.extend(self.config.duplicates_move_dir.as_deref());
        move_dir::prepare_as(&move_dir::IMPORTS, dir, true, &[], &own)
            .map_err(|e| wrong(with_advice(e.code, &e.message)))?;
        if let Err(e) = self.core.check_import_folder() {
            println!("{} – importing is refused", wrong(e.message));
        }
        can_be_written(dir).map_err(wrong)
    }

    /// A place for an event stream, `None` when [`events::MAX_STREAMS`] are open.
    pub fn stream_permit(&self) -> Option<Permit> {
        Permit::take(&self.streams, events::MAX_STREAMS)
    }

    pub fn download_permit(&self) -> Option<Permit> {
        Permit::take(&self.downloads, MAX_DOWNLOADS)
    }

    /// One line per refused host name – the hint for `CC_ALLOWED_HOSTS` (a reverse proxy that
    /// was set up without it is the usual case).
    pub fn note_refused_host(&self, name: &str) {
        let mut seen = self.refused_hosts.lock().unwrap_or_else(|e| e.into_inner());
        if seen.len() < 16 && seen.insert(name.to_owned()) {
            println!(
                "refused a request for the host name {name:?} – to allow it set CC_ALLOWED_HOSTS={name}"
            );
        }
    }
}

/// All routes behind the guard, every answer with the security headers.
pub fn router(server: Arc<Server>) -> Router {
    Router::new()
        .route("/api/health", get(api::health))
        .route("/api/{command}", post(api::command))
        .route("/cover/{file}", get(images::cover))
        .route("/page/{file}", get(images::page))
        .route("/download/{file}", get(images::download))
        .fallback(web::serve)
        .layer(DefaultBodyLimit::max(MAX_BODY))
        .layer(axum::middleware::from_fn_with_state(
            server.clone(),
            guard::guard,
        ))
        .layer(axum::middleware::from_fn_with_state(
            server.clone(),
            guard::security_headers,
        ))
        .with_state(server)
}

/// Serves `router` on `listener` until `stop` resolves. HTTP/1 only (HTTP/2 needs TLS in
/// browsers – that is the reverse proxy's part). Unlike `axum::serve` the connections have a
/// timer – a client that never finishes its request head is dropped after hyper's 30 s – and
/// their number is limited.
pub async fn serve(listener: TcpListener, router: Router, stop: impl Future<Output = ()>) {
    let mut http = hyper::server::conn::http1::Builder::new();
    http.timer(TokioTimer::new());
    let places = Arc::new(Semaphore::new(MAX_CONNECTIONS));
    let (stopping_tx, stopping_rx) = watch::channel(false);
    let (done_tx, mut done_rx) = tokio::sync::mpsc::channel::<()>(1);
    let mut stop = pin!(stop);
    loop {
        let place = tokio::select! {
            p = places.clone().acquire_owned() => match p {
                Ok(p) => p,
                Err(_) => break,
            },
            () = &mut stop => break,
        };
        let accepted = tokio::select! {
            a = listener.accept() => a,
            () = &mut stop => break,
        };
        let stream = match accepted {
            Ok((stream, _)) => stream,
            Err(_) => {
                // out of file descriptors or a connection that died in the queue: try again soon
                tokio::time::sleep(Duration::from_millis(200)).await;
                continue;
            }
        };
        let _ = stream.set_nodelay(true);
        let router = router.clone();
        let service =
            hyper::service::service_fn(move |req: hyper::Request<hyper::body::Incoming>| {
                router.clone().oneshot(req.map(axum::body::Body::new))
            });
        let connection = http.serve_connection(TokioIo::new(stream), service);
        let mut stopping = stopping_rx.clone();
        let done = done_tx.clone();
        tokio::spawn(async move {
            let mut connection = pin!(connection);
            loop {
                tokio::select! {
                    _ = connection.as_mut() => break,
                    Ok(()) = stopping.changed() => connection.as_mut().graceful_shutdown(),
                }
            }
            drop((place, done));
        });
    }
    // stop: no new connections, the running requests may finish – briefly
    drop(listener);
    let _ = stopping_tx.send(true);
    drop(done_tx);
    let _ = tokio::time::timeout(SHUTDOWN_GRACE, done_rx.recv()).await;
}

#[cfg(test)]
pub mod testing {
    //! A server on temp folders and requests to its router without a socket.

    use super::*;
    use crate::config::AllowedHosts;
    use axum::body::Body;
    use axum::http::{Request, Response, StatusCode};
    use http_body_util::BodyExt;
    use std::path::PathBuf;

    /// Test books (as `cc_lib::book::tests::build`, which other crates cannot see).
    pub mod build {
        use std::io::Write;

        /// A JPEG of `w`×`h` with a pattern that depends on `seed`.
        pub fn jpeg(w: u32, h: u32, seed: u32) -> Vec<u8> {
            let img = image::ImageBuffer::from_fn(w, h, |x, y| {
                image::Rgb([
                    ((x * 7 + seed * 31) % 256) as u8,
                    ((y * 5 + seed * 17) % 256) as u8,
                    ((x + y + seed) % 256) as u8,
                ])
            });
            let mut out = std::io::Cursor::new(Vec::new());
            img.write_to(&mut out, image::ImageFormat::Jpeg).unwrap();
            out.into_inner()
        }

        pub fn cbz(path: &std::path::Path, entries: &[(&str, Vec<u8>)]) {
            let mut w = zip::ZipWriter::new(std::fs::File::create(path).unwrap());
            let o = zip::write::SimpleFileOptions::default()
                .compression_method(zip::CompressionMethod::Deflated);
            for (name, data) in entries {
                w.start_file(*name, o).unwrap();
                w.write_all(data).unwrap();
            }
            w.finish().unwrap();
        }
    }

    pub struct TestServer {
        pub server: Arc<Server>,
        pub router: Router,
        pub lib: PathBuf,
        pub web: PathBuf,
        _tmp: tempfile::TempDir,
    }

    pub fn config(base: &std::path::Path) -> Config {
        Config {
            bind: [127, 0, 0, 1].into(),
            port: 0,
            config_dir: base.join("config"),
            cache_dir: base.join("config").join("cache"),
            web_dir: base.join("web"),
            library_roots: Some(vec![base.join("lib")]),
            password: None,
            allowed_hosts: AllowedHosts::Private(Vec::new()),
            max_open_books: 4,
            duplicates_move_dir: None,
            import_dir: None,
        }
    }

    /// A server with `<tmp>/lib` as its library and `<tmp>/web` as its frontend.
    pub fn server_with(change: impl FnOnce(&mut Config)) -> TestServer {
        server_with_index("", change)
    }

    /// As [`server_with`], with this `index.html` in place before the server starts.
    pub fn server_with_index(index: &str, change: impl FnOnce(&mut Config)) -> TestServer {
        let tmp = tempfile::tempdir().unwrap();
        let base = std::fs::canonicalize(tmp.path()).unwrap();
        std::fs::create_dir(base.join("lib")).unwrap();
        std::fs::create_dir(base.join("web")).unwrap();
        if !index.is_empty() {
            std::fs::write(base.join("web").join("index.html"), index).unwrap();
        }
        let mut config = config(&base);
        change(&mut config);
        let mut server = Server::new(config);
        // tests do not wait a second for a wrong password
        Arc::get_mut(&mut server).unwrap().wrong_password_delay = Duration::from_millis(1);
        TestServer {
            router: router(server.clone()),
            server,
            lib: base.join("lib"),
            web: base.join("web"),
            _tmp: tmp,
        }
    }

    pub fn server() -> TestServer {
        server_with(|_| {})
    }

    /// A request as our own pages send it.
    pub fn post(command: &str, body: serde_json::Value) -> Request<Body> {
        Request::post(format!("/api/{command}"))
            .header("host", "tower:8080")
            .header("content-type", "application/json")
            .header(guard::REQUEST_HEADER, "1")
            .header("sec-fetch-site", "same-origin")
            .header("origin", "http://tower:8080")
            .body(Body::from(body.to_string()))
            .unwrap()
    }

    pub fn with_password(mut req: Request<Body>, password: &str) -> Request<Body> {
        use base64::Engine;
        let value = base64::engine::general_purpose::STANDARD.encode(format!("me:{password}"));
        req.headers_mut()
            .insert("authorization", format!("Basic {value}").parse().unwrap());
        req
    }

    pub fn get(path: &str) -> Request<Body> {
        Request::get(path)
            .header("host", "tower:8080")
            .body(Body::empty())
            .unwrap()
    }

    impl TestServer {
        pub async fn send(&self, req: Request<Body>) -> Response<Body> {
            self.router.clone().oneshot(req).await.unwrap()
        }

        /// Status and body of a request.
        pub async fn fetch(&self, req: Request<Body>) -> (StatusCode, Vec<u8>) {
            let response = self.send(req).await;
            let status = response.status();
            let body = response.into_body().collect().await.unwrap().to_bytes();
            (status, body.to_vec())
        }

        /// [`Self::call`] with a password.
        pub async fn call_as(
            &self,
            password: &str,
            command: &str,
            args: serde_json::Value,
        ) -> (StatusCode, serde_json::Value) {
            let (status, body) = self
                .fetch(with_password(post(command, args), password))
                .await;
            let json = serde_json::from_slice(&body)
                .unwrap_or_else(|_| panic!("{}", String::from_utf8_lossy(&body)));
            (status, json)
        }

        /// A command that answers with JSON.
        pub async fn call(
            &self,
            command: &str,
            args: serde_json::Value,
        ) -> (StatusCode, serde_json::Value) {
            let (status, body) = self.fetch(post(command, args)).await;
            let json = serde_json::from_slice(&body)
                .unwrap_or_else(|_| panic!("{}", String::from_utf8_lossy(&body)));
            (status, json)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::testing::*;
    use super::*;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    /// The real thing once: a socket, a request by hand, a stop that does not hang on an open
    /// event stream.
    #[tokio::test]
    async fn serves_over_a_socket_and_stops() {
        let t = server();
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let (stop_tx, stop_rx) = tokio::sync::oneshot::channel::<()>();
        let serving = tokio::spawn(serve(listener, t.router.clone(), async {
            let _ = stop_rx.await;
        }));
        let mut socket = tokio::net::TcpStream::connect(addr).await.unwrap();
        socket
            .write_all(b"GET /api/health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n")
            .await
            .unwrap();
        let mut answer = String::new();
        socket.read_to_string(&mut answer).await.unwrap();
        assert!(answer.starts_with("HTTP/1.1 200"), "{answer}");
        assert!(answer.contains("\"status\":\"ok\""), "{answer}");
        assert!(
            answer.to_lowercase().contains("content-security-policy"),
            "{answer}"
        );
        // a connection that stays open (keep-alive) does not keep the server from stopping
        let mut idle = tokio::net::TcpStream::connect(addr).await.unwrap();
        idle.write_all(b"GET /api/health HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n")
            .await
            .unwrap();
        let mut buf = [0u8; 16];
        idle.read_exact(&mut buf).await.unwrap();
        let started = std::time::Instant::now();
        stop_tx.send(()).unwrap();
        serving.await.unwrap();
        assert!(started.elapsed() < SHUTDOWN_GRACE + Duration::from_secs(2));
        assert!(
            tokio::net::TcpStream::connect(addr).await.is_err(),
            "no longer listening"
        );
    }
}
