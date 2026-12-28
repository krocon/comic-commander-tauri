//! Comic Commander without a window (design 016): the comic browser as an HTTP server for a NAS
//! – one container, one process. The same Rust core as the desktop app (`cc_lib`, built without
//! its `desktop` feature: no Tauri, no WebKit) behind HTTP instead of Tauri's IPC, the same
//! Angular frontend in a browser.
//!
//! - [`config`]  the settings from the environment (`CC_*`), checked strictly
//! - [`server`]  state, routes, the accept loop with limits and a clean stop
//! - [`guard`]   who may talk to the server: host names, password, same origin; answer headers
//! - [`api`]     `POST /api/<command>` – the commands of the app, thin around `AppCore`
//! - [`events`]  the events of a command as the answer stream of its request
//! - [`images`]  covers, pages, downloads – by id and token, never by path
//! - [`web`]     the built frontend
//!
//! Rules as in the desktop app: blocking work only on blocking threads, no logic in this host,
//! no shell, no external programs; nothing is written into the comic folders – except that
//! copies of books move into a duplicates folder when the operator named one (design 018 C.3).

mod api;
mod config;
mod events;
mod guard;
mod images;
mod server;
mod web;

use config::{AllowedHosts, Config};
use std::io::{Read, Write};
use std::net::{IpAddr, SocketAddr, TcpStream};
use std::path::Path;
use std::process::ExitCode;
use std::time::Duration;

const HELP: &str = "\
Comic Commander server – the comic browser for a NAS (Docker, Unraid)

Usage: comic-commander-server [--healthcheck | --version | --help]

Settings come from the environment:
  CC_CONFIG_DIR      folder for categories.json, reading-state.json (required)
  CC_CACHE_DIR       folder for covers, pages and scans (default: <CC_CONFIG_DIR>/cache)
  CC_LIBRARY_ROOTS   folders the categories must lie in, separated like PATH
                     (required unless the server listens on 127.0.0.1)
  CC_BIND, CC_PORT   address and port to listen on (default: 127.0.0.1, 8080)
  CC_WEB_DIR         the built frontend (default: web/ next to the program)
  CC_PASSWORD        ask for this password (HTTP Basic, any user name)
  CC_ALLOWED_HOSTS   further host names to answer to (a reverse proxy's domain), * = any
  CC_MAX_OPEN_BOOKS  books the reader keeps open at once (default: 8)
  CC_DUPLICATES_MOVE_DIR
                     lets browsers move duplicates into this folder (default: off; needs
                     CC_PASSWORD, an empty folder and a library that can be written to)
  CC_IMPORT_DIR      lets browsers file new books from this folder into the library, sort loose
                     ones and remove empty folders (default: off; needs CC_PASSWORD, a folder in
                     the library – made if missing – and a library that can be written to)
";

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.first().map(String::as_str) {
        None => run(),
        Some("--healthcheck") => healthcheck(),
        Some("--version" | "-V") => {
            println!("{} server {}", server::NAME, server::VERSION);
            ExitCode::SUCCESS
        }
        Some("--help" | "-h") => {
            print!("{HELP}");
            ExitCode::SUCCESS
        }
        Some(other) => {
            eprintln!("unknown argument {other:?}\n\n{HELP}");
            ExitCode::from(2)
        }
    }
}

fn env(name: &str) -> Option<String> {
    std::env::var(name).ok()
}

/// The folder exists and can be written to – found out now, not when the first cover fails.
fn writable(dir: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    let probe = dir.join(format!(".write-test-{}", std::process::id()));
    std::fs::write(&probe, b"")?;
    std::fs::remove_file(&probe)
}

fn run() -> ExitCode {
    let exe_dir = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(Path::to_path_buf));
    let config = match Config::from_env(&env, exe_dir.as_deref()) {
        Ok(c) => c,
        Err(e) => {
            eprintln!("Comic Commander cannot start: {e}");
            return ExitCode::from(2);
        }
    };
    for (what, dir) in [("config", &config.config_dir), ("cache", &config.cache_dir)] {
        if let Err(e) = writable(dir) {
            eprintln!(
                "Comic Commander cannot start: the {what} folder {} cannot be written ({e}) – \
                 check the mapping and its owner (PUID/PGID)",
                dir.display()
            );
            return ExitCode::from(2);
        }
    }
    if !config.web_dir.join("index.html").is_file() {
        eprintln!(
            "Comic Commander cannot start: no frontend in {} (CC_WEB_DIR)",
            config.web_dir.display()
        );
        return ExitCode::from(2);
    }
    let runtime = match tokio::runtime::Builder::new_multi_thread()
        .enable_all()
        .build()
    {
        Ok(r) => r,
        Err(e) => {
            eprintln!("Comic Commander cannot start: {e}");
            return ExitCode::FAILURE;
        }
    };
    let code = runtime.block_on(async move {
        let addr = SocketAddr::new(config.bind, config.port);
        let listener = match tokio::net::TcpListener::bind(addr).await {
            Ok(l) => l,
            Err(e) => {
                eprintln!("Comic Commander cannot start: cannot listen on {addr} ({e})");
                return ExitCode::FAILURE;
            }
        };
        let server = server::Server::new(config);
        if let Err(e) = server.check_move_dir().and(server.check_import_dir()) {
            eprintln!("Comic Commander cannot start: {e}");
            return ExitCode::from(2);
        }
        announce(&server.config, addr);
        // old covers and pages of earlier runs, in the background
        let core = server.core.clone();
        std::thread::spawn(move || core.trim_caches());
        server::serve(listener, server::router(server), stop_signal()).await;
        println!("stopped");
        ExitCode::SUCCESS
    });
    // threads still at work (a scan, a cover) are not waited for: every file is written atomically
    runtime.shutdown_background();
    code
}

fn announce(config: &Config, addr: SocketAddr) {
    println!("{} server {}", server::NAME, server::VERSION);
    println!("  listening on http://{addr}");
    println!("  config:   {}", config.config_dir.display());
    println!("  cache:    {}", config.cache_dir.display());
    match &config.library_roots {
        Some(roots) => {
            let list: Vec<String> = roots.iter().map(|r| r.display().to_string()).collect();
            println!("  library:  {}", list.join(", "));
            for root in roots.iter().filter(|r| !r.is_dir()) {
                println!(
                    "  warning:  {} is not there – is the folder mapped?",
                    root.display()
                );
            }
        }
        None => println!("  library:  anywhere (listening on this computer only)"),
    }
    println!(
        "  password: {}",
        if config.password.is_some() {
            "on"
        } else {
            "off"
        }
    );
    if let Some(dir) = &config.duplicates_move_dir {
        println!("  moving:   duplicates may be moved to {}", dir.display());
    }
    if let Some(dir) = &config.import_dir {
        println!("  import:   new books are filed from {}", dir.display());
    }
    match &config.allowed_hosts {
        AllowedHosts::Any => println!("  hosts:    any (CC_ALLOWED_HOSTS=*)"),
        AllowedHosts::Private(extra) if extra.is_empty() => {
            println!("  hosts:    addresses and local names")
        }
        AllowedHosts::Private(extra) => {
            println!("  hosts:    addresses, local names, {}", extra.join(", "))
        }
    }
}

/// Resolves on SIGTERM (`docker stop`) or Ctrl+C.
async fn stop_signal() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{SignalKind, signal};
        match signal(SignalKind::terminate()) {
            Ok(mut term) => {
                tokio::select! {
                    _ = term.recv() => {}
                    _ = tokio::signal::ctrl_c() => {}
                }
            }
            Err(_) => {
                let _ = tokio::signal::ctrl_c().await;
            }
        }
    }
    #[cfg(not(unix))]
    {
        let _ = tokio::signal::ctrl_c().await;
    }
}

/// `--healthcheck` (the container's `HEALTHCHECK`): asks the running server for
/// `/api/health` – the image needs no curl for it.
fn healthcheck() -> ExitCode {
    let port = env("CC_PORT")
        .and_then(|p| p.trim().parse::<u16>().ok())
        .unwrap_or(config::DEFAULT_PORT);
    // a server that listens on every address is asked on loopback
    let ip = env("CC_BIND")
        .and_then(|b| b.trim().parse::<IpAddr>().ok())
        .map(|ip| match ip {
            IpAddr::V4(v4) if v4.is_unspecified() => IpAddr::from([127, 0, 0, 1]),
            IpAddr::V6(v6) if v6.is_unspecified() => IpAddr::from([0, 0, 0, 0, 0, 0, 0, 1]),
            ip => ip,
        })
        .unwrap_or_else(|| IpAddr::from([127, 0, 0, 1]));
    let timeout = Duration::from_secs(3);
    let answer = (|| -> std::io::Result<String> {
        let mut stream = TcpStream::connect_timeout(&SocketAddr::new(ip, port), timeout)?;
        stream.set_read_timeout(Some(timeout))?;
        stream.set_write_timeout(Some(timeout))?;
        stream.write_all(
            b"GET /api/health HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
        )?;
        let mut head = [0u8; 64];
        let n = stream.read(&mut head)?;
        Ok(String::from_utf8_lossy(&head[..n]).into_owned())
    })();
    match answer {
        Ok(a) if a.starts_with("HTTP/1.1 200") => ExitCode::SUCCESS,
        Ok(a) => {
            eprintln!("unhealthy: {}", a.lines().next().unwrap_or_default());
            ExitCode::FAILURE
        }
        Err(e) => {
            eprintln!("unhealthy: {e}");
            ExitCode::FAILURE
        }
    }
}
