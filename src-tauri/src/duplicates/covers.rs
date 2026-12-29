//! Which cover images go with a book that leaves its folder (design 018 C.5): the thumbnails of
//! the old comiccommander next to it ([`crate::cover::sidecar::candidates`]) – regular files up
//! to [`MAX_BYTES`], and only when no other book of that folder looks at the same file:
//! `Band.cbz` and `Band.pdf` share `Band.jpg` (review 010 #5).

use crate::cover::sidecar::{MAX_BYTES, candidates};
use crate::fs_atomic::is_real_dir;
use crate::scan::FORMATS;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use unicode_normalization::UnicodeNormalization;

/// Names compared as a file system that ignores case and normalisation would: rather one image
/// too many counts as shared.
fn key(path: &Path) -> String {
    path.to_string_lossy()
        .nfc()
        .collect::<String>()
        .to_lowercase()
}

/// The books of one folder and the images they look at.
pub struct Folder {
    users: HashMap<String, Vec<PathBuf>>,
    /// Everything in the folder, as [`key`].
    entries: HashSet<String>,
}

impl Folder {
    /// Reads `dir`. `suffixes`: the name extensions of the cover sizes of the category.
    pub fn read(dir: &Path, suffixes: &[String]) -> io::Result<Self> {
        let mut users: HashMap<String, Vec<PathBuf>> = HashMap::new();
        let mut entries = HashSet::new();
        for entry in fs::read_dir(dir)? {
            let path = entry?.path();
            entries.insert(key(&path));
            let name = path.to_string_lossy().to_lowercase();
            if !FORMATS.iter().any(|(ext, _)| name.ends_with(ext)) {
                continue;
            }
            let images: HashSet<String> = suffixes
                .iter()
                .flat_map(|s| candidates(&path, s))
                .map(|c| key(&c))
                .collect();
            for image in images {
                users.entry(image).or_default().push(path.clone());
            }
        }
        Ok(Self { users, entries })
    }

    /// The same as [`images`] for a book of this folder, without asking for places that are not
    /// in it: on a NAS every file asked for in vain is a round trip, and most books have none.
    pub fn images(&self, book: &Path, suffixes: &[String]) -> Vec<PathBuf> {
        let Some(dir) = book.parent() else {
            return Vec::new();
        };
        images_where(book, suffixes, |place| {
            place
                .ancestors()
                .find(|a| a.parent() == Some(dir))
                .is_some_and(|entry| self.entries.contains(&key(entry)))
        })
    }

    /// The other books of the folder that look at `image`.
    pub fn others(&self, image: &Path, book: &Path) -> Vec<PathBuf> {
        self.users
            .get(&key(image))
            .map(|books| books.iter().filter(|b| *b != book).cloned().collect())
            .unwrap_or_default()
    }
}

/// The images of `book` that are there: regular files, not too large, no link on the way.
pub fn images(book: &Path, suffixes: &[String]) -> Vec<PathBuf> {
    images_where(book, suffixes, |_| true)
}

fn images_where(book: &Path, suffixes: &[String], may_be: impl Fn(&Path) -> bool) -> Vec<PathBuf> {
    let mut seen = HashSet::new();
    suffixes
        .iter()
        .flat_map(|s| candidates(book, s))
        .filter(|p| seen.insert(p.clone()) && may_be(p))
        .filter(|p| {
            fs::symlink_metadata(p).is_ok_and(|m| m.is_file() && m.len() <= MAX_BYTES)
                && no_link_between(book, p)
        })
        .collect()
}

/// Every folder between the one of the book and the image (`.Panels/thumbnails`) is a real one.
fn no_link_between(book: &Path, image: &Path) -> bool {
    book.parent()
        .is_some_and(|dir| is_reached_without_links(dir, image))
}

/// Every folder between `dir` and `path`, which lies below it, is a real one.
pub fn is_reached_without_links(dir: &Path, path: &Path) -> bool {
    path.ancestors()
        .skip(1)
        .take_while(|a| *a != dir)
        .all(is_real_dir)
}

/// Takes the images of `book`, which is gone already, away with `take`; how many it could not.
pub fn take_along(book: &Path, suffixes: &[String], take: &dyn Fn(&Path) -> bool) -> usize {
    let images = images(book, suffixes);
    let Some(dir) = book.parent().filter(|_| !images.is_empty()) else {
        return 0;
    };
    // who else uses them is not known: they stay
    let Ok(folder) = Folder::read(dir, suffixes) else {
        return images.len();
    };
    images
        .iter()
        .filter(|image| folder.others(image, book).is_empty() && !take(image))
        .count()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    fn names(dir: &Path, list: &[PathBuf]) -> Vec<String> {
        list.iter()
            .map(|p| {
                p.strip_prefix(dir)
                    .unwrap()
                    .to_string_lossy()
                    .replace('\\', "/")
            })
            .collect()
    }

    fn taken(dir: &Path, book: &str, suffixes: &[&str]) -> Vec<String> {
        let suffixes: Vec<String> = suffixes.iter().map(|s| (*s).to_owned()).collect();
        let list = RefCell::new(Vec::new());
        let left = take_along(&dir.join(book), &suffixes, &|p| {
            list.borrow_mut().push(p.to_path_buf());
            true
        });
        assert_eq!(left, 0);
        names(dir, &list.into_inner())
    }

    #[test]
    fn all_places_go_along_but_nothing_another_book_uses() {
        let t = tempfile::tempdir().unwrap();
        let d = t.path();
        fs::create_dir_all(d.join(".Panels/thumbnails")).unwrap();
        for f in [
            "Bänd.jpg",
            "Bänd_x.jpg",
            "Bänd.cbz.jpg",
            ".Panels/thumbnails/Bänd.jpg",
            "Bänd andere.jpg",
            "cover.jpg",
        ] {
            fs::write(d.join(f), "image").unwrap();
        }
        // the book itself is gone, nobody else in the folder
        assert_eq!(
            taken(d, "Bänd.cbz", &["", "_x"]),
            [
                "Bänd.jpg",
                "Bänd.cbz.jpg",
                ".Panels/thumbnails/Bänd.jpg",
                "Bänd_x.jpg"
            ]
        );
        // `Bänd.pdf` shares the images with the stem – also written in other case
        fs::write(d.join("BÄND.PDF"), "book").unwrap();
        assert_eq!(taken(d, "Bänd.cbz", &["", "_x"]), ["Bänd.cbz.jpg"]);
        fs::remove_file(d.join("BÄND.PDF")).unwrap();
        // `Bänd_x.cbz` without a suffix looks at `Bänd_x.jpg` too
        fs::write(d.join("Bänd_x.cbz"), "book").unwrap();
        assert!(!taken(d, "Bänd.cbz", &["", "_x"]).contains(&"Bänd_x.jpg".to_owned()));
        // no cover size, no image
        assert!(taken(d, "Bänd.cbz", &[]).is_empty());
    }

    /// Asking a listed folder gives the same images as asking for every place.
    #[test]
    fn a_folder_knows_the_images_of_its_books() {
        let t = tempfile::tempdir().unwrap();
        let d = t.path();
        let suffixes = [String::new(), "_x".to_owned()];
        for f in ["Bänd.cbz", "Bänd_x.jpg", "Bänd.cbz.jpg", "None.cbz"] {
            fs::write(d.join(f), "x").unwrap();
        }
        fs::create_dir(d.join("Bänd.jpg")).unwrap();
        let book = d.join("Bänd.cbz");
        let same = |expected: &[&str]| {
            let folder = Folder::read(d, &suffixes).unwrap();
            assert_eq!(names(d, &folder.images(&book, &suffixes)), expected);
            assert_eq!(images(&book, &suffixes), folder.images(&book, &suffixes));
            assert!(folder.images(&d.join("None.cbz"), &suffixes).is_empty());
        };
        same(&["Bänd.cbz.jpg", "Bänd_x.jpg"]);
        fs::create_dir_all(d.join(".Panels/thumbnails")).unwrap();
        fs::write(d.join(".Panels/thumbnails/Bänd.jpg"), "x").unwrap();
        same(&["Bänd.cbz.jpg", ".Panels/thumbnails/Bänd.jpg", "Bänd_x.jpg"]);
        // what was not there when the folder was read is not asked for
        let folder = Folder::read(d, &suffixes).unwrap();
        fs::write(d.join("None.jpg"), "x").unwrap();
        assert!(folder.images(&d.join("None.cbz"), &suffixes).is_empty());
    }

    #[test]
    fn what_cannot_go_is_counted() {
        let t = tempfile::tempdir().unwrap();
        fs::write(t.path().join("a.jpg"), "image").unwrap();
        let left = take_along(&t.path().join("a.cbz"), &[String::new()], &|_| false);
        assert_eq!(left, 1);
    }

    #[test]
    fn large_files_and_folders_stay() {
        let t = tempfile::tempdir().unwrap();
        let big = fs::File::create(t.path().join("a.jpg")).unwrap();
        big.set_len(MAX_BYTES + 1).unwrap();
        fs::create_dir(t.path().join("a.cbz.jpg")).unwrap();
        assert!(taken(t.path(), "a.cbz", &[""]).is_empty());
        big.set_len(MAX_BYTES).unwrap();
        assert_eq!(taken(t.path(), "a.cbz", &[""]), ["a.jpg"]);
    }

    #[cfg(unix)]
    #[test]
    fn links_stay() {
        use std::os::unix::fs::symlink;
        let t = tempfile::tempdir().unwrap();
        let (lib, out) = (t.path().join("lib"), t.path().join("out"));
        fs::create_dir_all(out.join("thumbnails")).unwrap();
        fs::create_dir(&lib).unwrap();
        fs::write(out.join("secret.jpg"), "x").unwrap();
        fs::write(out.join("thumbnails/a.jpg"), "x").unwrap();
        symlink(out.join("secret.jpg"), lib.join("a.jpg")).unwrap();
        symlink(&out, lib.join(".Panels")).unwrap();
        assert!(taken(&lib, "a.cbz", &[""]).is_empty());
    }
}
