//! The settings of the server (design 016): read once from the environment, checked strictly –
//! a container that starts with a typo in a variable should say so instead of running open.

use std::net::IpAddr;
use std::path::{Component, Path, PathBuf};

pub const DEFAULT_PORT: u16 = 8080;
/// Open books of the reader (design 016 E11): several browsers read at once, but an open PDF
/// holds its file in memory.
pub const DEFAULT_OPEN_BOOKS: usize = 8;
pub const MAX_OPEN_BOOKS: usize = 64;

/// Host names the server answers to (design 016 E10, DNS rebinding).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AllowedHosts {
    /// Addresses, `localhost`, names without a dot and private suffixes – plus these names.
    Private(Vec<String>),
    /// `CC_ALLOWED_HOSTS=*`: no check.
    Any,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Config {
    pub bind: IpAddr,
    pub port: u16,
    /// `categories.json`, `reading-state.json`, `keymap.json`.
    pub config_dir: PathBuf,
    /// Scans, covers, pages.
    pub cache_dir: PathBuf,
    /// The built frontend.
    pub web_dir: PathBuf,
    /// Categories must lie in these folders; `None` only when listening on loopback.
    pub library_roots: Option<Vec<PathBuf>>,
    pub password: Option<String>,
    pub allowed_hosts: AllowedHosts,
    pub max_open_books: usize,
    /// `CC_DUPLICATES_MOVE_DIR` (design 018 C.3): copies of books may be moved here. Not set –
    /// the default – means the server has no way to change the library.
    pub duplicates_move_dir: Option<PathBuf>,
    /// `CC_IMPORT_DIR` (design 021 E1): new books are filed from here into the library, loose
    /// books get their folders, empty folders go. Not set – the default – means none of it.
    pub import_dir: Option<PathBuf>,
}

fn absolute(name: &str, value: &str) -> Result<PathBuf, String> {
    let path = PathBuf::from(value.trim());
    if !path.is_absolute() {
        return Err(format!("{name}: {value:?} is not an absolute path"));
    }
    if path.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err(format!("{name}: {value:?} must not contain \"..\""));
    }
    // no trailing separator, no `.` segments
    Ok(path.components().collect())
}

/// One lies in the other, or they are the same.
fn overlap(a: &Path, b: &Path) -> bool {
    a.starts_with(b) || b.starts_with(a)
}

impl Config {
    /// Reads the settings. `get` returns a variable (unset or empty = `None`), `exe_dir` is the
    /// folder of the program (the frontend lies next to it unless `CC_WEB_DIR` says otherwise).
    pub fn from_env(
        get: &dyn Fn(&str) -> Option<String>,
        exe_dir: Option<&Path>,
    ) -> Result<Config, String> {
        let var = |name: &str| get(name).filter(|v| !v.trim().is_empty());
        let config_dir = absolute(
            "CC_CONFIG_DIR",
            &var("CC_CONFIG_DIR")
                .ok_or("CC_CONFIG_DIR is not set (the folder for categories.json and the cache)")?,
        )?;
        let cache_dir = match var("CC_CACHE_DIR") {
            Some(v) => absolute("CC_CACHE_DIR", &v)?,
            None => config_dir.join("cache"),
        };
        let web_dir = match var("CC_WEB_DIR") {
            Some(v) => absolute("CC_WEB_DIR", &v)?,
            None => exe_dir
                .map(|d| d.join("web"))
                .ok_or("CC_WEB_DIR is not set (the folder of the built frontend)")?,
        };
        let bind: IpAddr = match var("CC_BIND") {
            Some(v) => v
                .trim()
                .parse()
                .map_err(|_| format!("CC_BIND: {v:?} is not an IP address"))?,
            None => IpAddr::from([127, 0, 0, 1]),
        };
        let port = match var("CC_PORT") {
            Some(v) => v
                .trim()
                .parse::<u16>()
                .ok()
                .filter(|p| *p != 0)
                .ok_or_else(|| format!("CC_PORT: {v:?} is not a port (1–65535)"))?,
            None => DEFAULT_PORT,
        };
        let library_roots = match var("CC_LIBRARY_ROOTS") {
            Some(v) => {
                let mut roots = Vec::new();
                for part in std::env::split_paths(&v) {
                    let Some(text) = part.to_str().filter(|t| !t.trim().is_empty()) else {
                        continue;
                    };
                    let root = absolute("CC_LIBRARY_ROOTS", text)?;
                    if !roots.contains(&root) {
                        roots.push(root);
                    }
                }
                if roots.is_empty() {
                    return Err("CC_LIBRARY_ROOTS: no folder given".into());
                }
                Some(roots)
            }
            None => None,
        };
        // the server deletes in its own folders (cache trim, „clear cache“) and never in the
        // library: the two must not be the same place or lie inside each other (review 010 #3)
        if let Some(roots) = &library_roots {
            for (what, dir) in [("CC_CONFIG_DIR", &config_dir), ("CC_CACHE_DIR", &cache_dir)] {
                if let Some(root) = roots
                    .iter()
                    .find(|r| dir.starts_with(r) || r.starts_with(dir))
                {
                    return Err(format!(
                        "{what} ({}) and the library folder {} overlap: the server needs a folder of its own",
                        dir.display(),
                        root.display()
                    ));
                }
            }
        }
        // fail closed (design 016 E9): without roots every archive and PDF the server can read
        // would be one category away for everyone on the network
        if library_roots.is_none() && !bind.is_loopback() {
            return Err(format!(
                "CC_LIBRARY_ROOTS is not set: listening on {bind} needs the folders of the library (e.g. /comics)"
            ));
        }
        let allowed_hosts = match var("CC_ALLOWED_HOSTS") {
            Some(v) => {
                let names: Vec<String> = v
                    .split([',', ' ', ';'])
                    .map(|n| n.trim().trim_end_matches('.').to_ascii_lowercase())
                    .filter(|n| !n.is_empty())
                    .collect();
                if names.iter().any(|n| n == "*") {
                    AllowedHosts::Any
                } else {
                    if let Some(bad) = names.iter().find(|n| !valid_host_name(n)) {
                        return Err(format!(
                            "CC_ALLOWED_HOSTS: {bad:?} is not a host name (no scheme, no port, no path)"
                        ));
                    }
                    AllowedHosts::Private(names)
                }
            }
            None => AllowedHosts::Private(Vec::new()),
        };
        let max_open_books = match var("CC_MAX_OPEN_BOOKS") {
            Some(v) => v
                .trim()
                .parse::<usize>()
                .ok()
                .filter(|n| (1..=MAX_OPEN_BOOKS).contains(n))
                .ok_or_else(|| {
                    format!("CC_MAX_OPEN_BOOKS: {v:?} is not a number from 1 to {MAX_OPEN_BOOKS}")
                })?,
            None => DEFAULT_OPEN_BOOKS,
        };
        // not trimmed: a password may begin or end with a blank
        let password = get("CC_PASSWORD").filter(|p| !p.is_empty());
        // both let browsers change the library: a folder of their own, and only with a password –
        // whoever reaches the port could move the library about otherwise
        let writing = |name: &str, what: &str| -> Result<Option<PathBuf>, String> {
            let Some(v) = var(name) else {
                return Ok(None);
            };
            let dir = absolute(name, &v)?;
            if password.is_none() {
                return Err(format!(
                    "{name} lets browsers move books: it needs CC_PASSWORD"
                ));
            }
            for (other, own) in [("CC_CONFIG_DIR", &config_dir), ("CC_CACHE_DIR", &cache_dir)] {
                if overlap(&dir, own) {
                    return Err(format!(
                        "{name} ({}) and {other} overlap: {what} need a folder of their own",
                        dir.display()
                    ));
                }
            }
            Ok(Some(dir))
        };
        let duplicates_move_dir = writing("CC_DUPLICATES_MOVE_DIR", "the duplicates")?;
        let import_dir = writing("CC_IMPORT_DIR", "new books")?;
        if let Some(dir) = &import_dir {
            if duplicates_move_dir
                .as_ref()
                .is_some_and(|d| overlap(dir, d))
            {
                return Err(format!(
                    "CC_IMPORT_DIR ({}) and CC_DUPLICATES_MOVE_DIR overlap: new books and duplicates need a folder each",
                    dir.display()
                ));
            }
            // new books are renamed into the library, and only books of the library are read
            let inside = |root: &PathBuf| dir.starts_with(root) && dir != root;
            if !library_roots.as_ref().is_none_or(|r| r.iter().any(inside)) {
                return Err(format!(
                    "CC_IMPORT_DIR ({}) must be a folder below one of CC_LIBRARY_ROOTS",
                    dir.display()
                ));
            }
        }
        Ok(Config {
            bind,
            port,
            config_dir,
            cache_dir,
            web_dir,
            library_roots,
            password,
            allowed_hosts,
            max_open_books,
            duplicates_move_dir,
            import_dir,
        })
    }
}

/// Letters, digits, `-` and `.` – what a DNS name is made of.
pub fn valid_host_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 253
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'.')
        && !name.starts_with(['.', '-'])
        && !name.contains("..")
}

// the settings of a Linux container: `/config` is no absolute path on Windows
#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn config(vars: &[(&str, &str)]) -> Result<Config, String> {
        let map: HashMap<String, String> = vars
            .iter()
            .map(|(k, v)| ((*k).to_owned(), (*v).to_owned()))
            .collect();
        Config::from_env(&|name| map.get(name).cloned(), Some(Path::new("/app")))
    }

    /// The settings of the container image.
    const IMAGE: &[(&str, &str)] = &[
        ("CC_CONFIG_DIR", "/config"),
        ("CC_BIND", "0.0.0.0"),
        ("CC_LIBRARY_ROOTS", "/comics"),
        ("CC_WEB_DIR", "/app/web"),
    ];

    fn with(extra: &[(&'static str, &'static str)]) -> Result<Config, String> {
        let mut vars: Vec<(&str, &str)> = IMAGE
            .iter()
            .filter(|(k, _)| !extra.iter().any(|(e, _)| e == k))
            .copied()
            .collect();
        vars.extend_from_slice(extra);
        config(&vars)
    }

    #[test]
    fn the_image_defaults() {
        let c = config(IMAGE).unwrap();
        assert_eq!(c.bind.to_string(), "0.0.0.0");
        assert_eq!(c.port, 8080);
        assert_eq!(c.config_dir, Path::new("/config"));
        assert_eq!(c.cache_dir, Path::new("/config/cache"));
        assert_eq!(c.web_dir, Path::new("/app/web"));
        assert_eq!(c.library_roots, Some(vec![PathBuf::from("/comics")]));
        assert_eq!(c.password, None);
        assert_eq!(c.allowed_hosts, AllowedHosts::Private(vec![]));
        assert_eq!(c.max_open_books, DEFAULT_OPEN_BOOKS);
    }

    #[test]
    fn a_bare_binary_listens_on_loopback_only() {
        let c = config(&[("CC_CONFIG_DIR", "/tmp/cc")]).unwrap();
        assert!(c.bind.is_loopback());
        assert_eq!(c.library_roots, None);
        assert_eq!(c.web_dir, Path::new("/app/web"), "next to the program");
        // on the network only with library roots (fail closed)
        let err = config(&[("CC_CONFIG_DIR", "/tmp/cc"), ("CC_BIND", "0.0.0.0")]).unwrap_err();
        assert!(err.contains("CC_LIBRARY_ROOTS"), "{err}");
        assert!(config(&[("CC_CONFIG_DIR", "/tmp/cc"), ("CC_BIND", "::1")]).is_ok());
        assert!(config(&[]).unwrap_err().contains("CC_CONFIG_DIR"));
    }

    #[test]
    fn paths_are_absolute_and_plain() {
        assert!(
            with(&[("CC_CONFIG_DIR", "config")])
                .unwrap_err()
                .contains("absolute")
        );
        assert!(
            with(&[("CC_CACHE_DIR", "/config/../etc")])
                .unwrap_err()
                .contains("..")
        );
        assert!(with(&[("CC_LIBRARY_ROOTS", "comics")]).is_err());
        assert!(with(&[("CC_LIBRARY_ROOTS", "/comics/../etc")]).is_err());
        let c = with(&[
            ("CC_CACHE_DIR", "/cache/"),
            ("CC_LIBRARY_ROOTS", "/comics/:/mnt/manga:/comics"),
        ])
        .unwrap();
        assert_eq!(c.cache_dir, Path::new("/cache"));
        if cfg!(unix) {
            assert_eq!(
                c.library_roots,
                Some(vec![PathBuf::from("/comics"), PathBuf::from("/mnt/manga")]),
                "normalised, without the double"
            );
        }
        // an empty value counts as not set
        assert_eq!(
            with(&[("CC_CACHE_DIR", "  ")]).unwrap().cache_dir,
            Path::new("/config/cache")
        );
    }

    #[test]
    fn numbers_and_addresses_are_checked() {
        for bad in ["0", "65536", "http", "-1", "80 80"] {
            assert!(with(&[("CC_PORT", bad)]).is_err(), "{bad}");
        }
        assert_eq!(with(&[("CC_PORT", " 4200 ")]).unwrap().port, 4200);
        assert!(with(&[("CC_BIND", "tower")]).is_err());
        for bad in ["0", "65", "many"] {
            assert!(with(&[("CC_MAX_OPEN_BOOKS", bad)]).is_err(), "{bad}");
        }
        assert_eq!(
            with(&[("CC_MAX_OPEN_BOOKS", "16")]).unwrap().max_open_books,
            16
        );
    }

    #[test]
    fn hosts_and_password() {
        let c = with(&[("CC_ALLOWED_HOSTS", "Comics.Example.com, tower.fritz.box.")]).unwrap();
        assert_eq!(
            c.allowed_hosts,
            AllowedHosts::Private(vec!["comics.example.com".into(), "tower.fritz.box".into()])
        );
        assert_eq!(
            with(&[("CC_ALLOWED_HOSTS", "a.example, *")])
                .unwrap()
                .allowed_hosts,
            AllowedHosts::Any
        );
        for bad in [
            "https://comics.example.com",
            "tower:8080",
            "a/b",
            "ex ample",
        ] {
            // a blank separates names – "ex ample" is two valid ones
            let ok = bad == "ex ample";
            assert_eq!(with(&[("CC_ALLOWED_HOSTS", bad)]).is_ok(), ok, "{bad}");
        }
        assert_eq!(
            with(&[("CC_PASSWORD", " s3cret: ")])
                .unwrap()
                .password
                .as_deref(),
            Some(" s3cret: ")
        );
        assert_eq!(with(&[("CC_PASSWORD", "")]).unwrap().password, None);
    }

    /// Review 010 #3.
    #[test]
    fn the_folders_of_the_server_and_the_library_never_overlap() {
        for vars in [
            [("CC_CACHE_DIR", "/comics/cache")],
            [("CC_CACHE_DIR", "/comics")],
            [("CC_CONFIG_DIR", "/comics/.cc")],
            [("CC_LIBRARY_ROOTS", "/config/cache/comics")],
            [("CC_LIBRARY_ROOTS", "/config")],
            [("CC_LIBRARY_ROOTS", "/")],
        ] {
            let e = with(&vars).unwrap_err();
            assert!(e.contains("overlap"), "{vars:?}: {e}");
        }
        // names that only begin alike are other folders
        assert!(with(&[("CC_CACHE_DIR", "/comics-cache")]).is_ok());
    }

    #[test]
    fn moving_duplicates_is_off_and_needs_a_password() {
        assert_eq!(config(IMAGE).unwrap().duplicates_move_dir, None);
        let dir = ("CC_DUPLICATES_MOVE_DIR", "/comics/_Dubletten");
        let err = with(&[dir]).unwrap_err();
        assert!(err.contains("CC_PASSWORD"), "{err}");
        assert!(with(&[dir, ("CC_PASSWORD", "")]).is_err());
        let c = with(&[dir, ("CC_PASSWORD", "x")]).unwrap();
        assert_eq!(
            c.duplicates_move_dir.as_deref(),
            Some(Path::new("/comics/_Dubletten"))
        );
        for bad in [
            "Dubletten",
            "/comics/../x",
            "/config",
            "/config/dup",
            "/config/cache/x",
            "/",
        ] {
            assert!(
                with(&[("CC_DUPLICATES_MOVE_DIR", bad), ("CC_PASSWORD", "x")]).is_err(),
                "{bad}"
            );
        }
    }

    /// Design 021 E1.
    #[test]
    fn the_import_folder_is_off_needs_a_password_and_lies_in_the_library() {
        assert_eq!(config(IMAGE).unwrap().import_dir, None);
        let password = ("CC_PASSWORD", "x");
        let err = with(&[("CC_IMPORT_DIR", "/comics/_Imports")]).unwrap_err();
        assert!(err.contains("CC_PASSWORD"), "{err}");
        let c = with(&[("CC_IMPORT_DIR", "/comics/_Imports/"), password]).unwrap();
        assert_eq!(c.import_dir.as_deref(), Some(Path::new("/comics/_Imports")));
        for bad in [
            "_Imports",
            "/comics/../x",
            "/config/new",
            "/config/cache",
            "/",
            // nothing could be renamed from there, or it is the library itself
            "/downloads",
            "/comics",
        ] {
            assert!(with(&[("CC_IMPORT_DIR", bad), password]).is_err(), "{bad}");
        }
        let both = |import, duplicates| {
            with(&[
                ("CC_IMPORT_DIR", import),
                ("CC_DUPLICATES_MOVE_DIR", duplicates),
                password,
            ])
        };
        assert!(both("/comics/_Imports", "/comics/_Dublicates").is_ok());
        for (import, duplicates) in [
            ("/comics/x", "/comics/x"),
            ("/comics/x/new", "/comics/x"),
            ("/comics/x", "/comics/x/old"),
        ] {
            let e = both(import, duplicates).unwrap_err();
            assert!(e.contains("overlap"), "{e}");
        }
    }
}
