//! Folders for the folder picker of the server (design 016 E8) and the check that a category
//! lies inside the library (E9).
//!
//! A browser has no native folder dialog, and a typed path does not find a folder whose name is
//! stored in another Unicode form (NFD on a share a Mac wrote, CLAUDE.md §4) – so the picker
//! shows what is there and gets every path back exactly as the file system has it. Paths stay
//! opaque strings for the frontend. Pure `std`, no Tauri.

use crate::error::{FsError, FsErrorCode};
use crate::paths;
use crate::scan::natural_cmp;
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;

/// Folders listed at most.
pub const MAX_FOLDERS: usize = 2000;
/// Entries looked at at most – a folder with a million files must not take minutes.
pub const MAX_ENTRIES: usize = 100_000;
/// `path` of the list of library roots (shown when there are several).
pub const ROOTS: &str = "";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderEntry {
    /// For display.
    pub name: String,
    /// Opaque: handed back as it is.
    pub path: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderListing {
    /// The folder listed; [`ROOTS`] = the list of library roots.
    pub path: String,
    /// One level up; `None` = this is the top.
    pub parent: Option<String>,
    /// Natural order, hidden folders left out, at most [`MAX_FOLDERS`].
    pub folders: Vec<FolderEntry>,
    pub truncated: bool,
}

fn text(path: &Path) -> String {
    path.to_string_lossy().into_owned()
}

fn outside(path: &Path) -> FsError {
    FsError::new(
        FsErrorCode::OutsideLibrary,
        "the folder is not inside the library",
        Some(path),
    )
}

/// `path` is below (or is) one of `roots` by its text: whole components, no `..`.
fn inside_by_text(roots: &[PathBuf], path: &Path) -> bool {
    !path.components().any(|c| matches!(c, Component::ParentDir))
        && roots.iter().any(|root| path.starts_with(root))
}

/// `path` lies in one of `roots`: by its text and – when it exists – by where it really is, so
/// that a link inside the library cannot lead out of it.
pub fn inside_roots(roots: &[PathBuf], path: &Path) -> bool {
    if path.components().any(|c| matches!(c, Component::ParentDir)) {
        return false;
    }
    roots.iter().any(|root| {
        if !path.starts_with(root) {
            return false;
        }
        match fs::canonicalize(path) {
            // nothing there (or not reachable): nothing can be read – the text decides
            Err(_) => true,
            Ok(real) => fs::canonicalize(root).is_ok_and(|r| real.starts_with(r)),
        }
    })
}

/// Keeps files behind links inside the library (review 016 #1). The check of a category's
/// folder ([`check_inside`]) says nothing about a link *in* it that is named like a book or a
/// cover: followed blindly, it would hand out any file the server can read. Without roots (the
/// desktop app) everything is allowed, as before.
#[derive(Clone, Default)]
pub struct LinkGuard {
    roots: Option<std::sync::Arc<[PathBuf]>>,
}

impl LinkGuard {
    pub fn new(roots: Option<&[PathBuf]>) -> Self {
        Self {
            roots: roots.map(|r| r.to_vec().into()),
        }
    }

    /// `path` – with every link on the way resolved – lies inside the roots. A path that cannot
    /// be resolved (gone, a broken link) is refused: there is nothing to read.
    pub fn allows(&self, path: &Path) -> bool {
        let Some(roots) = &self.roots else {
            return true;
        };
        let Ok(real) = fs::canonicalize(path) else {
            return false;
        };
        roots
            .iter()
            .any(|root| fs::canonicalize(root).is_ok_and(|r| real.starts_with(r)))
    }

    /// The same answer as [`Self::allows`] for many paths of one run: a folder is resolved once,
    /// not again for each of its books – on a network share or a FUSE file system every part of
    /// a path costs a round trip.
    pub fn for_many(&self) -> impl Fn(&Path) -> bool + Sync + use<> {
        let guard = self.clone();
        let folders: Mutex<HashMap<PathBuf, bool>> = Mutex::default();
        move |path| {
            if guard.roots.is_none() {
                return true;
            }
            let (Some(folder), Some(_)) = (path.parent(), path.file_name()) else {
                return guard.allows(path);
            };
            match fs::symlink_metadata(path) {
                Err(_) => return false,
                // where a link leads, only the whole way tells
                Ok(m) if m.is_symlink() => return guard.allows(path),
                Ok(_) => {}
            }
            let mut folders = folders.lock().unwrap_or_else(|e| e.into_inner());
            if let Some(known) = folders.get(folder) {
                return *known;
            }
            let inside = guard.allows(folder);
            folders.insert(folder.to_owned(), inside);
            inside
        }
    }
}

/// `Ok` without roots (the desktop app) or when `path` is inside one of them.
pub fn check_inside(roots: Option<&[PathBuf]>, path: &Path) -> Result<(), FsError> {
    match roots {
        Some(roots) if !inside_roots(roots, path) => Err(outside(path)),
        _ => Ok(()),
    }
}

/// The folders of `path`. Without a path: the only library root, the list of roots when there
/// are several, the home folder when there are none. Blocking.
pub fn list(roots: Option<&[PathBuf]>, path: Option<&str>) -> Result<FolderListing, FsError> {
    let dir = match path.map(str::trim).filter(|p| !p.is_empty()) {
        Some(p) => paths::validate_input_path(p)?,
        None => match roots {
            Some([only]) => only.clone(),
            Some(many) => return Ok(roots_listing(many)),
            None => paths::home_dir()?,
        },
    };
    check_inside(roots, &dir)?;
    let (folders, truncated) = read_folders(&dir)?;
    Ok(FolderListing {
        path: text(&dir),
        parent: parent_of(roots, &dir),
        folders,
        truncated,
    })
}

fn roots_listing(roots: &[PathBuf]) -> FolderListing {
    FolderListing {
        path: ROOTS.to_owned(),
        parent: None,
        folders: roots
            .iter()
            .filter_map(|r| r.to_str())
            .map(|r| FolderEntry {
                name: r.to_owned(),
                path: r.to_owned(),
            })
            .collect(),
        truncated: false,
    }
}

/// Where "up" leads: the parent while it is inside the library, then the list of roots (if
/// there are several), then nowhere.
fn parent_of(roots: Option<&[PathBuf]>, dir: &Path) -> Option<String> {
    let parent = dir.parent().filter(|p| !p.as_os_str().is_empty());
    match roots {
        None => parent.map(text),
        Some(roots) => match parent.filter(|p| inside_by_text(roots, p)) {
            Some(p) => Some(text(p)),
            None if roots.len() > 1 => Some(ROOTS.to_owned()),
            None => None,
        },
    }
}

fn read_folders(dir: &Path) -> Result<(Vec<FolderEntry>, bool), FsError> {
    let meta = fs::metadata(dir).map_err(|e| FsError::from_io(&e, dir))?;
    if !meta.is_dir() {
        return Err(FsError::new(
            FsErrorCode::NotADirectory,
            "not a folder",
            Some(dir),
        ));
    }
    let entries = fs::read_dir(dir).map_err(|e| FsError::from_io(&e, dir))?;
    let mut out = Vec::new();
    let mut truncated = false;
    for (seen, entry) in entries.enumerate() {
        if seen >= MAX_ENTRIES {
            truncated = true;
            break;
        }
        let Ok(entry) = entry else { continue };
        let file_name = entry.file_name();
        // names that are no UTF-8 cannot round-trip through JSON (as in the scan)
        let Some(name) = file_name.to_str() else {
            continue;
        };
        if name.starts_with('.') {
            continue;
        }
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        let path = entry.path();
        let is_dir = if file_type.is_symlink() {
            fs::metadata(&path).is_ok_and(|m| m.is_dir())
        } else {
            file_type.is_dir()
        };
        if !is_dir {
            continue;
        }
        let Some(path) = path.to_str() else { continue };
        out.push(FolderEntry {
            name: name.to_owned(),
            path: path.to_owned(),
        });
    }
    out.sort_by(|a, b| natural_cmp(&a.name, &b.name));
    if out.len() > MAX_FOLDERS {
        out.truncate(MAX_FOLDERS);
        truncated = true;
    }
    Ok((out, truncated))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn names(l: &FolderListing) -> Vec<&str> {
        l.folders.iter().map(|f| f.name.as_str()).collect()
    }

    /// The real place of a temp folder (macOS: `/var` is a link to `/private/var`).
    fn real(dir: &tempfile::TempDir) -> PathBuf {
        fs::canonicalize(dir.path()).unwrap()
    }

    /// Review 016 #1.
    #[cfg(unix)]
    #[test]
    fn the_link_guard_follows_links_only_inside_the_roots() {
        use std::os::unix::fs::symlink;
        let dir = tempfile::tempdir().unwrap();
        let base = real(&dir);
        let lib = base.join("lib");
        fs::create_dir_all(lib.join("sub")).unwrap();
        fs::create_dir(base.join("out")).unwrap();
        fs::write(lib.join("sub/a.cbz"), b"a").unwrap();
        fs::write(base.join("out/secret"), b"s").unwrap();
        symlink(lib.join("sub/a.cbz"), lib.join("in.cbz")).unwrap();
        symlink(base.join("out/secret"), lib.join("leak.cbz")).unwrap();
        symlink(base.join("out"), lib.join("dir")).unwrap();
        symlink(lib.join("gone"), lib.join("broken.cbz")).unwrap();
        // the roots as the user wrote them – here through a link (macOS: the temp folder)
        let guard = LinkGuard::new(Some(&[dir.path().join("lib")]));
        assert!(guard.allows(&lib.join("sub/a.cbz")));
        assert!(guard.allows(&lib.join("in.cbz")));
        assert!(!guard.allows(&lib.join("leak.cbz")));
        // a folder on the way that is a link out of the library
        assert!(!guard.allows(&lib.join("dir/secret")));
        assert!(!guard.allows(&lib.join("broken.cbz")));
        assert!(!guard.allows(&lib.join("sub/../../out/secret")));
        // for many books: the same answers, twice – the second time from memory
        let many = guard.for_many();
        for _ in 0..2 {
            for p in [
                "sub/a.cbz",
                "in.cbz",
                "leak.cbz",
                "dir/secret",
                "broken.cbz",
                "gone.cbz",
                "gone/a.cbz",
                "sub/../../out/secret",
            ] {
                let p = lib.join(p);
                assert_eq!(many(&p), guard.allows(&p), "{}", p.display());
            }
        }
        assert!(LinkGuard::default().for_many()(&lib.join("broken.cbz")));
        // without roots (the desktop app): everything, also what is not there
        let open = LinkGuard::default();
        assert!(open.allows(&lib.join("leak.cbz")));
        assert!(open.allows(&lib.join("broken.cbz")));
        assert!(LinkGuard::new(None).allows(&base.join("out/secret")));
    }

    #[test]
    fn lists_folders_in_natural_order_without_hidden_ones_and_files() {
        let d = tempfile::tempdir().unwrap();
        let root = real(&d);
        for name in ["Band 10", "Band 2", "asterix", ".Panels", "Zorro 🦸"] {
            fs::create_dir(root.join(name)).unwrap();
        }
        fs::write(root.join("Band 3.cbz"), b"PK").unwrap();
        let roots = [root.clone()];
        let l = list(Some(&roots), None).unwrap();
        assert_eq!(l.path, text(&root));
        assert_eq!(l.parent, None, "the only root is the top");
        assert_eq!(names(&l), ["asterix", "Band 2", "Band 10", "Zorro 🦸"]);
        assert!(!l.truncated);
        // one level down: up leads back to the root
        let sub = list(Some(&roots), Some(&l.folders[1].path)).unwrap();
        assert_eq!(sub.parent.as_deref(), Some(text(&root).as_str()));
        assert!(sub.folders.is_empty());
    }

    /// The path comes back byte for byte as the file system has it – a name in NFD stays NFD
    /// (typing „Bücher“ on a keyboard gives NFC and would not find it on Linux).
    #[test]
    fn names_keep_their_unicode_form() {
        let d = tempfile::tempdir().unwrap();
        let root = real(&d);
        let nfd = "Bu\u{308}cher";
        fs::create_dir(root.join(nfd)).unwrap();
        let on_disk = fs::read_dir(&root)
            .unwrap()
            .next()
            .unwrap()
            .unwrap()
            .file_name()
            .into_string()
            .unwrap();
        let roots = [root];
        let l = list(Some(&roots), None).unwrap();
        assert_eq!(names(&l), [on_disk.as_str()]);
        assert!(Path::new(&l.folders[0].path).is_dir());
        assert!(list(Some(&roots), Some(&l.folders[0].path)).is_ok());
    }

    #[test]
    fn several_roots_start_with_the_list_of_roots() {
        let (a, b) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        let roots = [real(&a), real(&b)];
        fs::create_dir(roots[0].join("x")).unwrap();
        let top = list(Some(&roots), None).unwrap();
        assert_eq!(top.path, ROOTS);
        assert_eq!(top.parent, None);
        assert_eq!(top.folders.len(), 2);
        assert_eq!(top.folders[0].path, text(&roots[0]));
        // an empty path means the same
        assert_eq!(list(Some(&roots), Some("  ")).unwrap(), top);
        let first = list(Some(&roots), Some(&top.folders[0].path)).unwrap();
        assert_eq!(first.parent.as_deref(), Some(ROOTS));
        assert_eq!(names(&first), ["x"]);
    }

    #[test]
    fn nothing_outside_the_roots() {
        let (lib, other) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        let (lib, other) = (real(&lib), real(&other));
        fs::create_dir(lib.join("a")).unwrap();
        let roots = [lib.clone()];
        let code = |p: &Path| list(Some(&roots), Some(&text(p))).unwrap_err().code;
        assert_eq!(code(&other), FsErrorCode::OutsideLibrary);
        assert_eq!(
            code(lib.parent().unwrap()),
            FsErrorCode::OutsideLibrary,
            "above the root"
        );
        assert_eq!(
            code(&lib.join("a").join("..").join("..")),
            FsErrorCode::OutsideLibrary
        );
        // a neighbour whose name only starts like the root
        let mut neighbour = lib.clone().into_os_string();
        neighbour.push("2");
        assert!(!inside_roots(&roots, Path::new(&neighbour)));
        // the root itself and what is below it – also what does not exist yet
        assert!(inside_roots(&roots, &lib));
        assert!(inside_roots(&roots, &lib.join("a")));
        assert!(inside_roots(&roots, &lib.join("not there")));
        assert_eq!(code(&lib.join("not there")), FsErrorCode::NotFound);
        // without roots (desktop) everything is fine
        assert!(check_inside(None, &other).is_ok());
        assert_eq!(
            check_inside(Some(&roots), &other).unwrap_err().code,
            FsErrorCode::OutsideLibrary
        );
        assert_eq!(
            list(Some(&roots), Some("relative/path")).unwrap_err().code,
            FsErrorCode::InvalidPath
        );
    }

    /// A link inside the library that points out of it is shown but cannot be entered or used.
    #[cfg(unix)]
    #[test]
    fn links_do_not_lead_out_of_the_library() {
        let (lib, other) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        let (lib, other) = (real(&lib), real(&other));
        fs::create_dir(lib.join("inside")).unwrap();
        std::os::unix::fs::symlink(&other, lib.join("out")).unwrap();
        std::os::unix::fs::symlink(lib.join("inside"), lib.join("in")).unwrap();
        let roots = [lib.clone()];
        let l = list(Some(&roots), None).unwrap();
        assert_eq!(names(&l), ["in", "inside", "out"]);
        assert!(!inside_roots(&roots, &lib.join("out")));
        assert_eq!(
            list(Some(&roots), Some(&text(&lib.join("out"))))
                .unwrap_err()
                .code,
            FsErrorCode::OutsideLibrary
        );
        assert!(inside_roots(&roots, &lib.join("in")));
    }

    #[test]
    fn files_and_missing_folders_are_errors() {
        let d = tempfile::tempdir().unwrap();
        let root = real(&d);
        fs::write(root.join("book.cbz"), b"PK").unwrap();
        let roots = [root.clone()];
        assert_eq!(
            list(Some(&roots), Some(&text(&root.join("book.cbz"))))
                .unwrap_err()
                .code,
            FsErrorCode::NotADirectory
        );
        assert_eq!(
            list(Some(&roots), Some(&text(&root.join("gone"))))
                .unwrap_err()
                .code,
            FsErrorCode::NotFound
        );
    }

    #[test]
    fn long_lists_are_cut() {
        let d = tempfile::tempdir().unwrap();
        let root = real(&d);
        for i in 0..MAX_FOLDERS + 5 {
            fs::create_dir(root.join(format!("f{i:05}"))).unwrap();
        }
        let l = list(Some(&[root]), None).unwrap();
        assert_eq!(l.folders.len(), MAX_FOLDERS);
        assert!(l.truncated);
        assert_eq!(l.folders[0].name, "f00000");
    }

    /// Without roots the list starts at home and goes up to the top of the file system.
    #[test]
    fn without_roots_up_ends_at_the_top() {
        let d = tempfile::tempdir().unwrap();
        let root = real(&d);
        let l = list(None, Some(&text(&root))).unwrap();
        assert_eq!(l.parent.as_deref(), root.parent().map(text).as_deref());
        let mut top = root.clone();
        while let Some(p) = top.parent() {
            top = p.to_path_buf();
        }
        assert_eq!(parent_of(None, &top), None);
    }
}
