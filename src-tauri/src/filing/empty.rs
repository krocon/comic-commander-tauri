//! Folders without books (design 021 E12): what moving books leaves behind, and what has been
//! lying around. A folder is empty when nothing is in it but empty folders and the files a file
//! manager drops everywhere ([`JUNK`]).
//!
//! - Only `remove_dir`: a folder that is not empty after all stays, whatever was found before.
//! - Links are content and never followed; so are hidden folders, except the old app's `.Panels`.
//! - Marked folders (imports, duplicates) and those in `keep` stay, with everything in them.

use crate::scan;
use std::collections::HashSet;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

/// Files that make no folder worth keeping (lower case).
const JUNK: &[&str] = &[".ds_store", "._.ds_store", "thumbs.db", "desktop.ini"];
/// Folder of the old app's thumbnails: without a picture in it, it is nothing.
const PANELS: &str = ".panels";
/// Deeper trees are not looked into: they stay.
const MAX_DEPTH: usize = 64;

fn is_junk(name: &str) -> bool {
    JUNK.contains(&name.to_lowercase().as_str())
}

fn stays(dir: &Path, keep: &HashSet<PathBuf>) -> bool {
    keep.contains(dir) || scan::is_marked(dir)
}

/// What a folder holds.
enum Holds {
    /// Nothing: with the junk files and the empty folders in it, deepest first.
    Nothing(Vec<Trash>),
    Something,
}

enum Trash {
    File(PathBuf),
    Folder(PathBuf),
}

/// Looks through one folder. `found`: told every topmost empty folder below it, when it is not
/// empty itself.
struct Look<'a> {
    keep: &'a HashSet<PathBuf>,
    cancel: Option<&'a AtomicBool>,
    on_folder: &'a mut dyn FnMut(),
    found: &'a mut dyn FnMut(&Path),
    /// The answer is enough: nothing more is looked at once something was found – a letter
    /// folder may hold thousands of series.
    answer_only: bool,
}

impl Look<'_> {
    fn stopped(&self) -> bool {
        self.cancel.is_some_and(|c| c.load(Ordering::Relaxed))
    }

    fn at(&mut self, dir: &Path, depth: usize) -> Holds {
        (self.on_folder)();
        if depth > MAX_DEPTH || self.stopped() || (depth > 0 && stays(dir, self.keep)) {
            return Holds::Something;
        }
        // not readable: whatever is in it stays
        let Ok(entries) = fs::read_dir(dir) else {
            return Holds::Something;
        };
        let mut something = false;
        let mut trash = Vec::new();
        let mut empty = Vec::new();
        for entry in entries {
            if something && self.answer_only {
                break;
            }
            let Ok(entry) = entry else {
                something = true;
                continue;
            };
            let path = entry.path();
            let name = entry.file_name();
            let name = name.to_string_lossy();
            match entry.file_type() {
                Ok(t)
                    if t.is_dir() && (!name.starts_with('.') || name.to_lowercase() == PANELS) =>
                {
                    match self.at(&path, depth + 1) {
                        Holds::Nothing(inner) => {
                            trash.extend(inner);
                            trash.push(Trash::Folder(path.clone()));
                            empty.push(path);
                        }
                        Holds::Something => something = true,
                    }
                }
                Ok(t) if t.is_file() && is_junk(&name) => trash.push(Trash::File(path)),
                _ => something = true,
            }
        }
        if something || self.stopped() {
            for dir in &empty {
                (self.found)(dir);
            }
            return Holds::Something;
        }
        Holds::Nothing(trash)
    }
}

/// The topmost empty folders below `base` (never `base` itself), sorted.
pub fn find(
    base: &Path,
    keep: &HashSet<PathBuf>,
    cancel: Option<&AtomicBool>,
    on_folder: &mut dyn FnMut(),
) -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = Vec::new();
    let mut look = Look {
        keep,
        cancel,
        on_folder,
        found: &mut |dir| out.push(dir.to_path_buf()),
        answer_only: false,
    };
    if let Holds::Nothing(_) = look.at(base, 0)
        && let Ok(entries) = fs::read_dir(base)
    {
        // nothing at all below the base: its folders are the topmost ones
        out = entries
            .flatten()
            .filter(|e| e.file_type().is_ok_and(|t| t.is_dir()))
            .map(|e| e.path())
            .collect();
    }
    out.sort();
    out
}

/// Removes the folder `dir` if it is still empty, with the empty folders in it; the number of
/// folders that are gone. `Ok(0)`: it holds something now.
pub fn remove(dir: &Path, keep: &HashSet<PathBuf>) -> io::Result<usize> {
    if !crate::fs_atomic::is_real_dir(dir) || stays(dir, keep) {
        return Ok(0);
    }
    let mut look = Look {
        keep,
        cancel: None,
        on_folder: &mut || {},
        found: &mut |_| {},
        answer_only: true,
    };
    let Holds::Nothing(trash) = look.at(dir, 0) else {
        return Ok(0);
    };
    let mut gone = 0;
    for t in trash {
        match t {
            Trash::File(f) => fs::remove_file(f)?,
            Trash::Folder(d) => {
                fs::remove_dir(d)?;
                gone += 1;
            }
        }
    }
    fs::remove_dir(dir)?;
    Ok(gone + 1)
}

/// After books left `dir`: removes it and the folders above it that are empty now, up to `base`
/// (which stays). The number of folders that are gone; what cannot be removed stays silently –
/// the books are where they belong.
pub fn remove_up(base: &Path, dir: &Path, keep: &HashSet<PathBuf>) -> usize {
    let mut gone = 0;
    let mut dir = dir;
    while dir != base && dir.starts_with(base) {
        match remove(dir, keep) {
            // gone already (another book of the folder came first): go on above it
            Ok(0) if dir.symlink_metadata().is_err() => {}
            Ok(0) | Err(_) => break,
            Ok(n) => gone += n,
        }
        match dir.parent() {
            Some(up) => dir = up,
            None => break,
        }
    }
    gone
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::paths::rel_display;

    struct Place {
        _tmp: tempfile::TempDir,
        base: PathBuf,
    }

    fn place(folders: &[&str], files: &[&str]) -> Place {
        let tmp = tempfile::tempdir().unwrap();
        let base = fs::canonicalize(tmp.path()).unwrap().join("Größe 🦸");
        fs::create_dir(&base).unwrap();
        for f in folders {
            fs::create_dir_all(base.join(f)).unwrap();
        }
        for f in files {
            let f = base.join(f);
            fs::create_dir_all(f.parent().unwrap()).unwrap();
            fs::write(f, "x").unwrap();
        }
        Place { _tmp: tmp, base }
    }

    fn found(p: &Place, keep: &[&str]) -> Vec<String> {
        let keep = keep.iter().map(|k| p.base.join(k)).collect();
        find(&p.base, &keep, None, &mut || {})
            .iter()
            .map(|d| rel_display(&p.base, d).unwrap())
            .collect()
    }

    #[test]
    fn finds_the_topmost_empty_folders() {
        let p = place(
            &[
                "_deu2/comics",
                "a/ab/Leer",
                "b/be/Bessy",
                "x/y/z",
                "Panels/.Panels/thumbnails",
                ".git/refs",
            ],
            &[
                "a/ab/Asterix/1.cbz",
                "b/be/Bessy/.DS_Store",
                "c/Thumbs.db",
                "d/notes.txt",
                "e/.hidden",
            ],
        );
        assert_eq!(
            found(&p, &[]),
            ["Panels", "_deu2", "a/ab/Leer", "b", "c", "x"]
        );
        assert_eq!(
            found(&p, &["b/be", "x/y/z"]),
            ["Panels", "_deu2", "a/ab/Leer", "c"]
        );
        // looking changes nothing
        assert!(p.base.join("b/be/Bessy/.DS_Store").exists());
    }

    #[test]
    fn marked_folders_stay_empty_or_not() {
        let p = place(
            &["_Imports", "_Dublicates/a/b", "leer"],
            &["_Imports/.cc-imports", "_Dublicates/.cc-duplicates"],
        );
        assert_eq!(found(&p, &[]), ["leer"]);
        let keep = HashSet::new();
        assert_eq!(remove(&p.base.join("_Imports"), &keep).unwrap(), 0);
        assert_eq!(remove_up(&p.base, &p.base.join("_Dublicates"), &keep), 0);
        assert!(p.base.join("_Imports").is_dir() && p.base.join("_Dublicates/a/b").is_dir());
    }

    #[test]
    fn removes_an_empty_tree_and_nothing_else() {
        let p = place(
            &["x/y/z", "x/w"],
            &["x/y/.DS_Store", "voll/1.cbz", "voll/leer/desktop.ini"],
        );
        let keep = HashSet::new();
        assert_eq!(remove(&p.base.join("x"), &keep).unwrap(), 4);
        assert!(!p.base.join("x").exists());
        assert_eq!(remove(&p.base.join("voll"), &keep).unwrap(), 0);
        assert!(p.base.join("voll/1.cbz").exists() && p.base.join("voll/leer").exists());
        // gone, a file
        assert_eq!(remove(&p.base.join("x"), &keep).unwrap(), 0);
        assert_eq!(remove(&p.base.join("voll/1.cbz"), &keep).unwrap(), 0);
        assert!(p.base.join("voll/1.cbz").exists());
    }

    #[test]
    fn a_book_that_left_takes_its_empty_folders_along() {
        let p = place(&["a/ab/Serie/leer"], &["a/ac/Bessy/1.cbz"]);
        let keep = HashSet::new();
        assert_eq!(remove_up(&p.base, &p.base.join("a/ab/Serie"), &keep), 3);
        assert!(p.base.join("a/ac/Bessy/1.cbz").exists() && !p.base.join("a/ab").exists());
        // a second book of the same folder: gone already
        assert_eq!(remove_up(&p.base, &p.base.join("a/ab/Serie"), &keep), 0);
        // the category stays, even when it is empty
        fs::remove_file(p.base.join("a/ac/Bessy/1.cbz")).unwrap();
        assert_eq!(remove_up(&p.base, &p.base.join("a/ac/Bessy"), &keep), 3);
        assert!(p.base.is_dir());
        assert_eq!(remove_up(&p.base, &p.base, &keep), 0);
        // not below the base
        let outside = p.base.parent().unwrap().join("outside");
        fs::create_dir(&outside).unwrap();
        assert_eq!(remove_up(&p.base, &outside, &keep), 0);
        assert!(outside.is_dir());
    }

    #[cfg(unix)]
    #[test]
    fn links_are_content_and_not_followed() {
        let p = place(&["ziel/leer", "a"], &["ziel/x.cbz"]);
        std::os::unix::fs::symlink(p.base.join("ziel"), p.base.join("a/link")).unwrap();
        assert_eq!(found(&p, &[]), ["ziel/leer"]);
        assert_eq!(remove(&p.base.join("a"), &HashSet::new()).unwrap(), 0);
        assert_eq!(remove(&p.base.join("a/link"), &HashSet::new()).unwrap(), 0);
        assert!(p.base.join("ziel/leer").is_dir());
    }

    #[test]
    fn a_cancelled_look_calls_nothing_empty() {
        let p = place(&["x", "y"], &[]);
        let cancel = AtomicBool::new(true);
        assert!(find(&p.base, &HashSet::new(), Some(&cancel), &mut || {}).is_empty());
        cancel.store(false, Ordering::Relaxed);
        assert_eq!(
            find(&p.base, &HashSet::new(), Some(&cancel), &mut || {}).len(),
            2
        );
    }
}
