//! Who may talk to the server (design 016 E10). The server sits in a home network without TLS
//! and – unless a password is set – without a login, so three checks run before every handler:
//!
//! 1. **Host**: only an address, `localhost`, a name without a dot, a private suffix or a name
//!    from `CC_ALLOWED_HOSTS`. A web page somewhere else cannot point its own domain at the NAS
//!    and read the library as "same origin" (DNS rebinding).
//! 2. **Password** (optional): HTTP Basic, compared in constant time, a pause after a wrong one.
//! 3. **Same origin**: commands, covers, pages and downloads only for our own pages – a foreign
//!    page can neither send commands nor embed the images. Opening the app itself from anywhere
//!    (a bookmark, Unraid's WebUI button) is fine.
//!
//! The checks are pure functions over the headers; [`guard`] is the layer around the router.

use crate::config::{AllowedHosts, valid_host_name};
use crate::server::Server;
use axum::extract::{Request, State};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode, header};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use base64::Engine;
use std::net::{Ipv4Addr, Ipv6Addr};
use std::sync::Arc;
use std::time::Duration;

/// Every command carries it: a foreign page cannot add a header without asking first (CORS
/// preflight), and we never answer that question.
pub const REQUEST_HEADER: &str = "x-cc-request";
/// Pause before the answer to a wrong password.
pub const WRONG_PASSWORD_DELAY: Duration = Duration::from_secs(1);
/// Suffixes that never resolve outside the local network.
const PRIVATE_SUFFIXES: [&str; 6] = [
    ".local",
    ".localhost",
    ".lan",
    ".home",
    ".home.arpa",
    ".internal",
];

/// The name part of a `Host` header (`name`, `name:port`, `[v6]`, `[v6]:port`), lower case.
/// `None`: not a host at all.
pub fn host_name(host: &str) -> Option<String> {
    let host = host.trim();
    if let Some(rest) = host.strip_prefix('[') {
        let (addr, port) = rest.split_once(']')?;
        if !(port.is_empty() || port.strip_prefix(':').is_some_and(is_port)) {
            return None;
        }
        return addr.parse::<Ipv6Addr>().ok().map(|a| format!("[{a}]"));
    }
    let name = match host.rsplit_once(':') {
        Some((name, port)) if is_port(port) => name,
        Some(_) => return None,
        None => host,
    };
    let name = name.trim_end_matches('.').to_ascii_lowercase();
    valid_host_name(&name).then_some(name)
}

fn is_port(port: &str) -> bool {
    !port.is_empty() && port.len() <= 5 && port.bytes().all(|b| b.is_ascii_digit())
}

/// Whether the server answers to this `Host` header.
pub fn host_allowed(host: &str, allowed: &AllowedHosts) -> bool {
    let Some(name) = host_name(host) else {
        return false;
    };
    match allowed {
        AllowedHosts::Any => true,
        AllowedHosts::Private(extra) => {
            name.starts_with('[')
                || name.parse::<Ipv4Addr>().is_ok()
                || name == "localhost"
                // a name without a dot is resolved by the local network (`tower`); all-digit
                // names are left to the address check above
                || (!name.contains('.') && !name.bytes().all(|b| b.is_ascii_digit()))
                || PRIVATE_SUFFIXES.iter().any(|s| name.ends_with(s))
                || extra.contains(&name)
        }
    }
}

/// What a request asks for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    /// `POST /api/<command>`.
    Command,
    /// `/cover`, `/page`, `/download`.
    Resource,
    /// The frontend and `/api/health`.
    Page,
}

pub fn kind_of(method: &Method, path: &str) -> Kind {
    if path == "/api/health" && method != Method::POST {
        Kind::Page
    } else if path.starts_with("/api/") || path == "/api" {
        Kind::Command
    } else if ["/cover/", "/page/", "/download/"]
        .iter()
        .any(|p| path.starts_with(p))
    {
        Kind::Resource
    } else {
        Kind::Page
    }
}

fn header<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers.get(name).and_then(|v| v.to_str().ok())
}

/// The request comes from our own pages (or from no browser at all).
///
/// - `Sec-Fetch-Site`: `same-origin` for commands; resources also with `none` (the address
///   typed, a bookmark). Browsers send it only to trustworthy origins – HTTPS and `localhost`.
///   Over plain HTTP in the home network (`http://tower:8080`) it is missing, and missing
///   counts as "no browser" (review 016 #5). There commands are still safe (the next two
///   points), and covers, pages and downloads cannot be read by another site because every
///   answer carries `Cross-Origin-Resource-Policy: same-origin` ([`security_headers`]) – the
///   browser drops the embedded answer, the server has sent it nevertheless.
/// - `Origin`, when sent, names this host.
/// - a command carries [`REQUEST_HEADER`] and JSON – both need a preflight from elsewhere.
pub fn same_origin(kind: Kind, headers: &HeaderMap, host: &str) -> bool {
    if kind == Kind::Page {
        return true;
    }
    if let Some(site) = header(headers, "sec-fetch-site") {
        let ok = site == "same-origin" || (kind == Kind::Resource && site == "none");
        if !ok {
            return false;
        }
    }
    if let Some(origin) = header(headers, "origin") {
        let Some((_, authority)) = origin.split_once("://") else {
            return false;
        };
        if !authority.eq_ignore_ascii_case(host.trim()) {
            return false;
        }
    }
    if kind == Kind::Command {
        let json = header(headers, "content-type").is_some_and(|c| {
            c.split(';')
                .next()
                .is_some_and(|m| m.trim().eq_ignore_ascii_case("application/json"))
        });
        return json && header(headers, REQUEST_HEADER) == Some("1");
    }
    true
}

/// The outcome of the password check.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Login {
    Ok,
    /// No (usable) `Authorization` header: the browser asks.
    Missing,
    Wrong,
}

/// Compares in time that depends on the lengths only.
fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    let mut diff = a.len() ^ b.len();
    for i in 0..a.len().max(b.len()) {
        let (x, y) = (
            a.get(i).copied().unwrap_or(0),
            b.get(i).copied().unwrap_or(0),
        );
        diff |= usize::from(std::hint::black_box(x ^ y));
    }
    diff == 0
}

/// `Authorization: Basic base64(user:password)` – any user name, the password must match.
pub fn check_password(headers: &HeaderMap, password: &str) -> Login {
    let Some(value) = header(headers, "authorization") else {
        return Login::Missing;
    };
    let Some(encoded) = value
        .split_once(' ')
        .filter(|(scheme, _)| scheme.eq_ignore_ascii_case("basic"))
        .map(|(_, rest)| rest.trim())
    else {
        return Login::Missing;
    };
    let Ok(decoded) = base64::engine::general_purpose::STANDARD.decode(encoded) else {
        return Login::Wrong;
    };
    // the password is what follows the first colon (RFC 7617)
    let given = match decoded.iter().position(|b| *b == b':') {
        Some(i) => &decoded[i + 1..],
        None => return Login::Wrong,
    };
    if constant_time_eq(given, password.as_bytes()) {
        Login::Ok
    } else {
        Login::Wrong
    }
}

fn refuse(status: StatusCode, text: String) -> Response {
    (
        status,
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        text,
    )
        .into_response()
}

/// The layer around every route.
pub async fn guard(State(server): State<Arc<Server>>, req: Request, next: Next) -> Response {
    let host = header(req.headers(), "host").unwrap_or_default().to_owned();
    if !host_allowed(&host, &server.config.allowed_hosts) {
        let name = host_name(&host).unwrap_or_default();
        server.note_refused_host(&name);
        return refuse(
            StatusCode::FORBIDDEN,
            format!(
                "Comic Commander does not answer to the host name \"{name}\".\n\
                 Open it by its address, or allow the name on the server: CC_ALLOWED_HOSTS={name}\n"
            ),
        );
    }
    let path = req.uri().path();
    // the health check of the container has no password
    let open = path == "/api/health";
    if let Some(password) = server.config.password.as_deref().filter(|_| !open) {
        match check_password(req.headers(), password) {
            Login::Ok => {}
            login => {
                if login == Login::Wrong {
                    tokio::time::sleep(server.wrong_password_delay).await;
                }
                let mut response =
                    refuse(StatusCode::UNAUTHORIZED, "A password is needed.\n".into());
                response.headers_mut().insert(
                    header::WWW_AUTHENTICATE,
                    HeaderValue::from_static("Basic realm=\"Comic Commander\", charset=\"UTF-8\""),
                );
                return response;
            }
        }
    }
    if !same_origin(kind_of(req.method(), path), req.headers(), &host) {
        return refuse(
            StatusCode::FORBIDDEN,
            "This request does not come from Comic Commander's own pages.\n".into(),
        );
    }
    next.run(req).await
}

/// The content security policy: strict as in the desktop app (`'unsafe-inline'` for styles
/// because of Angular's runtime styles). `script_hashes`: the inline scripts of `index.html`
/// (`web::inline_script_hashes`) – they run, nothing else that is not a file of ours.
pub fn csp(script_hashes: &[String]) -> String {
    let hashes: String = script_hashes
        .iter()
        .map(|h| format!(" 'sha256-{h}'"))
        .collect();
    format!(
        "default-src 'self'; script-src 'self'{hashes}; style-src 'self' 'unsafe-inline'; \
         img-src 'self' data:; font-src 'self' data:; connect-src 'self'; \
         frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    )
}

/// Headers of every answer: nothing from elsewhere runs in our pages, nothing of ours shows up
/// in someone else's.
pub async fn security_headers(
    State(server): State<Arc<Server>>,
    req: Request,
    next: Next,
) -> Response {
    let mut response = next.run(req).await;
    let headers = response.headers_mut();
    headers.insert("content-security-policy", server.csp.clone());
    for (name, value) in [
        ("x-content-type-options", "nosniff"),
        ("referrer-policy", "no-referrer"),
        ("cross-origin-resource-policy", "same-origin"),
        ("x-frame-options", "DENY"),
    ] {
        headers.insert(name, HeaderValue::from_static(value));
    }
    response
}

#[cfg(test)]
mod tests {
    use super::*;

    fn headers(list: &[(&'static str, &str)]) -> HeaderMap {
        let mut h = HeaderMap::new();
        for (k, v) in list {
            h.insert(*k, HeaderValue::from_str(v).unwrap());
        }
        h
    }

    #[test]
    fn the_policy_names_the_inline_scripts() {
        assert!(csp(&[]).contains("script-src 'self'; style-src"));
        let with = csp(&["AAA=".into(), "BBB=".into()]);
        assert!(
            with.contains("script-src 'self' 'sha256-AAA=' 'sha256-BBB='; style-src"),
            "{with}"
        );
        assert!(!with.contains("unsafe-eval") && with.contains("frame-ancestors 'none'"));
        assert!(HeaderValue::from_str(&with).is_ok());
    }

    #[test]
    fn host_names_are_parsed() {
        assert_eq!(host_name("Tower:8080").as_deref(), Some("tower"));
        assert_eq!(
            host_name("192.168.178.62:8080").as_deref(),
            Some("192.168.178.62")
        );
        assert_eq!(host_name("tower.local.").as_deref(), Some("tower.local"));
        assert_eq!(host_name("[::1]:8080").as_deref(), Some("[::1]"));
        assert_eq!(host_name("[fe80::1]").as_deref(), Some("[fe80::1]"));
        for bad in [
            "",
            "a b",
            "tower:port",
            "tower:",
            "[::1",
            "[nope]:80",
            "a/b",
            "tower:123456",
            "ex\u{e4}mple",
        ] {
            assert_eq!(host_name(bad), None, "{bad:?}");
        }
    }

    #[test]
    fn private_hosts_are_allowed_others_need_the_list() {
        let private = AllowedHosts::Private(vec!["comics.example.com".into()]);
        for ok in [
            "192.168.178.62:8080",
            "127.0.0.1",
            "[::1]:8080",
            "localhost:8080",
            "tower",
            "TOWER:8080",
            "tower.local",
            "nas.lan:8080",
            "nas.home.arpa",
            "nas.internal",
            "comics.example.com",
            "Comics.Example.COM:443",
        ] {
            assert!(host_allowed(ok, &private), "{ok}");
        }
        for bad in [
            "evil.example.com",
            "attacker.com:8080",
            "tower.fritz.box",
            "notcomics.example.com",
            "comics.example.com.evil.net",
            "",
            "8080",
            "evil.com:8080@tower",
        ] {
            assert!(!host_allowed(bad, &private), "{bad}");
        }
        assert!(host_allowed("anything.example", &AllowedHosts::Any));
        assert!(!host_allowed("not a host", &AllowedHosts::Any));
    }

    #[test]
    fn kinds() {
        assert_eq!(
            kind_of(&Method::POST, "/api/load_categories"),
            Kind::Command
        );
        assert_eq!(kind_of(&Method::GET, "/api/load_categories"), Kind::Command);
        assert_eq!(kind_of(&Method::GET, "/api/health"), Kind::Page);
        assert_eq!(kind_of(&Method::POST, "/api/health"), Kind::Command);
        assert_eq!(kind_of(&Method::GET, "/cover/c.b.0"), Kind::Resource);
        assert_eq!(kind_of(&Method::GET, "/page/t.0.0"), Kind::Resource);
        assert_eq!(kind_of(&Method::GET, "/download/c.b"), Kind::Resource);
        assert_eq!(kind_of(&Method::GET, "/"), Kind::Page);
        assert_eq!(kind_of(&Method::GET, "/main-ABCDEFGH.js"), Kind::Page);
        assert_eq!(kind_of(&Method::GET, "/covers.html"), Kind::Page);
    }

    #[test]
    fn commands_only_from_our_own_pages() {
        let host = "tower:8080";
        let ours = [
            ("content-type", "application/json"),
            (REQUEST_HEADER, "1"),
            ("sec-fetch-site", "same-origin"),
            ("origin", "http://tower:8080"),
        ];
        assert!(same_origin(Kind::Command, &headers(&ours), host));
        // no browser (curl): the headers are enough
        assert!(same_origin(Kind::Command, &headers(&ours[..2]), host));
        assert!(same_origin(
            Kind::Command,
            &headers(&[
                ("content-type", "application/json; charset=utf-8"),
                (REQUEST_HEADER, "1")
            ]),
            host
        ));
        // behind a TLS proxy the scheme differs, the name is the same
        assert!(same_origin(
            Kind::Command,
            &headers(&[ours[0], ours[1], ("origin", "https://TOWER:8080")]),
            host
        ));
        let refused: [&[(&'static str, &str)]; 8] = [
            // another page of the same NAS (another port) is another origin
            &[ours[0], ours[1], ("sec-fetch-site", "same-site")],
            &[ours[0], ours[1], ("sec-fetch-site", "cross-site")],
            &[ours[0], ours[1], ("sec-fetch-site", "none")],
            &[ours[0], ours[1], ("origin", "http://evil.example")],
            &[ours[0], ours[1], ("origin", "http://tower")],
            &[ours[0], ours[1], ("origin", "null")],
            // what a form or a plain fetch from elsewhere can send without a preflight
            &[("content-type", "text/plain"), (REQUEST_HEADER, "1")],
            &[("content-type", "application/json")],
        ];
        for h in refused {
            assert!(!same_origin(Kind::Command, &headers(h), host), "{h:?}");
        }
    }

    #[test]
    fn images_only_for_our_own_pages() {
        let host = "tower:8080";
        assert!(same_origin(Kind::Resource, &headers(&[]), host));
        assert!(same_origin(
            Kind::Resource,
            &headers(&[("sec-fetch-site", "same-origin")]),
            host
        ));
        assert!(same_origin(
            Kind::Resource,
            &headers(&[("sec-fetch-site", "none")]),
            host
        ));
        assert!(!same_origin(
            Kind::Resource,
            &headers(&[("sec-fetch-site", "cross-site")]),
            host
        ));
        assert!(!same_origin(
            Kind::Resource,
            &headers(&[("sec-fetch-site", "same-site")]),
            host
        ));
        // the app itself opens from anywhere
        assert!(same_origin(
            Kind::Page,
            &headers(&[("sec-fetch-site", "cross-site")]),
            host
        ));
    }

    #[test]
    fn password() {
        let basic = |text: &str| {
            let b = base64::engine::general_purpose::STANDARD.encode(text);
            headers(&[("authorization", &format!("Basic {b}"))])
        };
        assert_eq!(check_password(&headers(&[]), "s3cret"), Login::Missing);
        assert_eq!(
            check_password(&headers(&[("authorization", "Bearer x")]), "s3cret"),
            Login::Missing
        );
        assert_eq!(check_password(&basic("marc:s3cret"), "s3cret"), Login::Ok);
        assert_eq!(
            check_password(&basic(":s3cret"), "s3cret"),
            Login::Ok,
            "any user name"
        );
        assert_eq!(
            check_password(&basic("marc:a:b"), "a:b"),
            Login::Ok,
            "colons in the password"
        );
        assert_eq!(
            check_password(&basic("marc:Pässwört 🦸"), "Pässwört 🦸"),
            Login::Ok
        );
        for wrong in [
            "marc:s3cre",
            "marc:s3cret ",
            "marc:",
            "s3cret",
            "marc:S3CRET",
        ] {
            assert_eq!(
                check_password(&basic(wrong), "s3cret"),
                Login::Wrong,
                "{wrong}"
            );
        }
        assert_eq!(
            check_password(&headers(&[("authorization", "Basic !!!")]), "s3cret"),
            Login::Wrong
        );
        assert_eq!(
            check_password(
                &headers(&[("authorization", "basic bWFyYzpzM2NyZXQ=")]),
                "s3cret"
            ),
            Login::Ok,
            "the scheme without case"
        );
        assert!(constant_time_eq(b"", b""));
        assert!(!constant_time_eq(b"a", b""));
        assert!(!constant_time_eq(b"ab", b"ac"));
    }
}
