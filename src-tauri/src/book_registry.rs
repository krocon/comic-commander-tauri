//! Which books the scan listed, per category (design 003 E1): `book id → path`. Filled from the
//! events of `open_category`; the cover scheme only serves books found here – the WebView never
//! names a file.

use crate::scan::book_id;
use crate::scan_hub::ScanEvent;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Default)]
pub struct BookRegistry {
    map: Mutex<HashMap<String, HashMap<String, PathBuf>>>,
    /// Asked every time a path is handed out (review 016 #1): a listed book whose path was
    /// turned into a link out of the library since the scan is not there any more.
    guard: crate::folders::LinkGuard,
}

impl BookRegistry {
    pub fn with_guard(guard: crate::folders::LinkGuard) -> Self {
        Self {
            map: Mutex::default(),
            guard,
        }
    }

    pub fn apply(&self, category_id: &str, event: &ScanEvent) {
        let mut map = self.map.lock().unwrap_or_else(|e| e.into_inner());
        let books = map.entry(category_id.to_owned()).or_default();
        fn add(books: &mut HashMap<String, PathBuf>, list: &[crate::model::BookEntry]) {
            for b in list {
                // the id is the hash of the path – an entry that says otherwise (a tampered
                // scan cache) could never be removed again by a later scan (review 010 #4)
                if b.id == book_id(&b.path) {
                    books.insert(b.id.clone(), PathBuf::from(&b.path));
                }
            }
        }
        match event {
            ScanEvent::Cached { books: list, .. } => {
                books.clear();
                add(books, list);
            }
            ScanEvent::Started { first_scan: true } => books.clear(),
            ScanEvent::Batch { books: list } | ScanEvent::CachedMore { books: list, .. } => {
                add(books, list)
            }
            ScanEvent::Diff {
                added,
                removed,
                changed,
            } => {
                add(books, added);
                add(books, changed);
                for path in removed {
                    books.remove(&book_id(path));
                }
            }
            _ => {}
        }
    }

    /// Lists one book by hand – a file the system handed to the app (design 012 E1).
    pub fn add(&self, category_id: &str, book_id: &str, path: PathBuf) {
        self.map
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .entry(category_id.to_owned())
            .or_default()
            .insert(book_id.to_owned(), path);
    }

    pub fn path(&self, category_id: &str, book_id: &str) -> Option<PathBuf> {
        let path = self.known(category_id, book_id)?;
        self.guard.allows(&path).then_some(path)
    }

    /// The path the scan listed, **not** checked: for work that names thousands of books. It
    /// asks [`Self::allows_many`] itself before it uses one.
    pub fn known(&self, category_id: &str, book_id: &str) -> Option<PathBuf> {
        self.map
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(category_id)?
            .get(book_id)
            .cloned()
    }

    /// The guard of [`Self::path`] for a path of the scan cache (a job that reads "all books of
    /// a category" before the category was opened, design 010): a link out of the library is no
    /// book of it.
    pub fn allows_many(&self) -> impl Fn(&std::path::Path) -> bool + Sync + use<> {
        self.guard.for_many()
    }

    /// Forgets a category (removed or its folder/types changed).
    pub fn forget(&self, category_id: &str) {
        self.map
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(category_id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{BookEntry, BookFormat, ScanStats};

    fn book(p: &str) -> BookEntry {
        BookEntry {
            id: book_id(p),
            path: p.into(),
            rel_path: p.into(),
            name: p.into(),
            format: BookFormat::Cbz,
            size: 1,
            modified_ms: None,
            meta: None,
        }
    }

    #[test]
    fn follows_the_scan_events() {
        let r = BookRegistry::default();
        let a = book("/c/a.cbz");
        let b = book("/c/b.cbz");
        r.apply(
            "c1",
            &ScanEvent::Cached {
                books: vec![a.clone()],
                scanned_at: 0,
                stats: ScanStats::default(),
                complete: true,
            },
        );
        assert_eq!(r.path("c1", &a.id), Some(PathBuf::from("/c/a.cbz")));
        assert_eq!(r.path("c2", &a.id), None, "per category");
        let more = book("/c/more.cbz");
        r.apply(
            "c1",
            &ScanEvent::CachedMore {
                books: vec![more.clone()],
                complete: true,
            },
        );
        assert_eq!(r.path("c1", &more.id), Some(PathBuf::from("/c/more.cbz")));
        r.apply(
            "c1",
            &ScanEvent::Diff {
                added: vec![b.clone()],
                removed: vec![a.path.clone()],
                changed: vec![],
            },
        );
        assert_eq!(r.path("c1", &a.id), None);
        assert!(r.path("c1", &b.id).is_some());
        r.apply("c1", &ScanEvent::Started { first_scan: true });
        assert_eq!(r.path("c1", &b.id), None);
        r.apply(
            "c1",
            &ScanEvent::Batch {
                books: vec![a.clone()],
            },
        );
        assert!(r.path("c1", &a.id).is_some());
        r.forget("c1");
        assert_eq!(r.path("c1", &a.id), None);
    }

    /// Review 010 #4.
    #[test]
    fn an_entry_whose_id_is_not_the_one_of_its_path_is_not_listed() {
        let r = BookRegistry::default();
        let mut forged = book("/etc/passwd.cbz");
        forged.id = book_id("/comics/a.cbz");
        r.apply(
            "c1",
            &ScanEvent::Batch {
                books: vec![forged.clone(), book("/comics/b.cbz")],
            },
        );
        assert_eq!(r.path("c1", &forged.id), None);
        assert!(r.path("c1", &book_id("/comics/b.cbz")).is_some());
    }
}
