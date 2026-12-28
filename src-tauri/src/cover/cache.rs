//! Thumbnails on disk (design 003 E4): `<app cache>/covers/<xx>/<key>.jpg`, the key covers the
//! book (path, size, modification time) and the size of the thumbnail – a changed book gets new
//! thumbnails by itself. Bounded: oldest first (modification time; a served file is "touched"
//! at most once a day → a coarse LRU). Never in the comic folders.

use crate::categories::fnv64;
use crate::fs_atomic::{is_hex_name, is_real_dir, write_atomic};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::time::{Duration, SystemTime};

/// Default upper bound of the cache (setting in prompt 009).
pub const DEFAULT_LIMIT: u64 = 2 << 30;
/// After this many new thumbnails the cache is trimmed.
pub const TRIM_EVERY: usize = 500;
/// Served files are touched when older than this.
const TOUCH_AFTER: Duration = Duration::from_secs(24 * 3600);
pub const DIR_NAME: &str = "covers";

pub struct CoverCache {
    dir: PathBuf,
    /// Changed by the settings while the app runs (design 009).
    limit: AtomicU64,
    written: AtomicUsize,
}

/// The cache key of a thumbnail.
pub fn key(path: &Path, size: u64, modified_ms: i64, width: u32, height: u32) -> String {
    let mut bytes = path.to_string_lossy().into_owned().into_bytes();
    bytes.push(0);
    bytes.extend_from_slice(format!("{size}\0{modified_ms}\0{width}x{height}").as_bytes());
    format!("{:016x}", fnv64(&bytes))
}

impl CoverCache {
    pub fn new(cache_dir: &Path, limit: u64) -> Self {
        Self {
            dir: cache_dir.join(DIR_NAME),
            limit: AtomicU64::new(limit),
            written: AtomicUsize::new(0),
        }
    }

    fn file(&self, key: &str) -> PathBuf {
        self.dir.join(&key[..2]).join(format!("{key}.jpg"))
    }

    /// A thumbnail exists (without reading it).
    pub fn contains(&self, key: &str) -> bool {
        self.file(key).is_file()
    }

    pub fn get(&self, key: &str) -> Option<Vec<u8>> {
        let file = self.file(key);
        let data = fs::read(&file).ok()?;
        let old = fs::metadata(&file)
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.elapsed().ok())
            .is_some_and(|age| age > TOUCH_AFTER);
        if old && let Ok(f) = fs::File::options().write(true).open(&file) {
            let _ = f.set_modified(SystemTime::now());
        }
        Some(data)
    }

    /// [`Self::get`] for a job that goes through all books: does not count as a use.
    pub fn peek(&self, key: &str) -> Option<Vec<u8>> {
        fs::read(self.file(key)).ok()
    }

    /// The book of the thumbnail `from` lies elsewhere now: its key is `to` (design 022).
    pub fn follow(&self, from: &str, to: &str) -> bool {
        let (from, to) = (self.file(from), self.file(to));
        let moved = fs::rename(&from, &to);
        match moved {
            Err(e) if e.kind() == io::ErrorKind::NotFound && from.is_file() => {
                // the first one in that folder
                to.parent()
                    .is_some_and(|dir| fs::create_dir_all(dir).is_ok())
                    && fs::rename(&from, &to).is_ok()
            }
            moved => moved.is_ok(),
        }
    }

    /// Writes without the periodic trim – the batch job trims once at its end (review 007 #2:
    /// a run must not evict the covers it just made).
    pub fn put_quiet(&self, key: &str, data: &[u8]) -> io::Result<()> {
        write_atomic(&self.file(key), data)
    }

    pub fn put(&self, key: &str, data: &[u8]) -> io::Result<()> {
        write_atomic(&self.file(key), data)?;
        if self.written.fetch_add(1, Ordering::Relaxed) % TRIM_EVERY == TRIM_EVERY - 1 {
            self.trim();
        }
        Ok(())
    }

    pub fn set_limit(&self, limit: u64) {
        self.limit.store(limit, Ordering::Relaxed);
    }

    /// Every cover file with its time and size – only what this cache made itself: files named
    /// `<16 hex>.jpg` directly inside folders named by two hex digits, below a `covers` folder
    /// that is a folder and no link. Whatever else lies there is not ours to count or delete
    /// (review 009/010 #3).
    fn files(&self) -> Vec<(SystemTime, u64, PathBuf)> {
        let mut files = Vec::new();
        if !is_real_dir(&self.dir) {
            return files;
        }
        for sub in fs::read_dir(&self.dir).into_iter().flatten().flatten() {
            let ours = sub.file_type().is_ok_and(|t| t.is_dir())
                && sub.file_name().to_str().is_some_and(|n| is_hex_name(n, 2));
            if !ours {
                continue;
            }
            for f in fs::read_dir(sub.path()).into_iter().flatten().flatten() {
                let ours = f.file_type().is_ok_and(|t| t.is_file())
                    && f.file_name()
                        .to_str()
                        .and_then(|n| n.strip_suffix(".jpg"))
                        .is_some_and(|stem| is_hex_name(stem, 16));
                if ours && let Ok(m) = f.metadata() {
                    files.push((
                        m.modified().unwrap_or(SystemTime::UNIX_EPOCH),
                        m.len(),
                        f.path(),
                    ));
                }
            }
        }
        files
    }

    /// (files, bytes) in the cache.
    pub fn usage(&self) -> (usize, u64) {
        let files = self.files();
        (files.len(), files.iter().map(|f| f.1).sum())
    }

    /// Removes every cover (design 009: „Clear cache“). Returns (files removed, bytes freed).
    pub fn clear(&self) -> (usize, u64) {
        let mut removed = (0, 0);
        for (_, len, path) in self.files() {
            if fs::remove_file(&path).is_ok() {
                removed.0 += 1;
                removed.1 += len;
            }
        }
        removed
    }

    /// Deletes the oldest thumbnails until the cache is below 90 % of its limit.
    /// Returns (files removed, bytes left).
    pub fn trim(&self) -> (usize, u64) {
        let mut files = self.files();
        let mut total: u64 = files.iter().map(|f| f.1).sum();
        let limit = self.limit.load(Ordering::Relaxed);
        if total <= limit {
            return (0, total);
        }
        files.sort_by_key(|f| f.0);
        let target = limit / 10 * 9;
        let mut removed = 0;
        for (_, len, path) in files {
            if total <= target {
                break;
            }
            if fs::remove_file(&path).is_ok() {
                total -= len;
                removed += 1;
            }
        }
        (removed, total)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn key_changes_with_book_and_size() {
        let p = Path::new("/c/Hägar 01.cbz");
        let k = key(p, 10, 1, 200, 300);
        assert_eq!(k.len(), 16);
        assert_eq!(k, key(p, 10, 1, 200, 300));
        assert_ne!(k, key(p, 11, 1, 200, 300));
        assert_ne!(k, key(p, 10, 2, 200, 300));
        assert_ne!(k, key(p, 10, 1, 800, 1200));
        assert_ne!(k, key(Path::new("/c/other.cbz"), 10, 1, 200, 300));
    }

    #[test]
    fn a_thumbnail_follows_its_book() {
        let d = tempfile::tempdir().unwrap();
        let c = CoverCache::new(d.path(), 1 << 20);
        let of = |p: &str| key(Path::new(p), 10, 1, 200, 300);
        let (from, to) = (of("/lib/a/as/x.cbz"), of("/lib/a/x.cbz"));
        c.put(&from, b"cover").unwrap();
        assert!(c.follow(&from, &to));
        assert_eq!(c.get(&to).as_deref(), Some(&b"cover"[..]));
        assert!(!c.contains(&from));
        // there is none: nothing happens
        assert!(!c.follow(&from, &to));
        assert_eq!(c.usage(), (1, 5));
    }

    #[test]
    fn put_get_and_trim_oldest_first() {
        let d = tempfile::tempdir().unwrap();
        let c = CoverCache::new(d.path(), 2500);
        for i in 0..5u32 {
            let k = key(Path::new("/b"), 1, i64::from(i), 1, 1);
            c.put(&k, &[i as u8; 1000]).unwrap();
            let f = c.file(&k);
            let t = SystemTime::UNIX_EPOCH + Duration::from_secs(1_000_000 + u64::from(i));
            fs::File::options()
                .write(true)
                .open(f)
                .unwrap()
                .set_modified(t)
                .unwrap();
        }
        assert_eq!(
            c.get(&key(Path::new("/b"), 1, 4, 1, 1)).unwrap(),
            vec![4u8; 1000]
        );
        let (removed, left) = c.trim();
        assert_eq!((removed, left), (3, 2000));
        // the newest stay (4 was touched by `get`)
        assert!(c.get(&key(Path::new("/b"), 1, 0, 1, 1)).is_none());
        assert!(c.get(&key(Path::new("/b"), 1, 3, 1, 1)).is_some());
        assert!(c.get(&key(Path::new("/b"), 1, 4, 1, 1)).is_some());
        assert_eq!(c.trim(), (0, 2000));
    }

    /// Review 009/010 #3: clearing and trimming touch only what the cache made itself.
    #[test]
    fn foreign_files_and_a_linked_folder_are_never_deleted() {
        let d = tempfile::tempdir().unwrap();
        let c = CoverCache::new(d.path(), 1);
        let key = key(Path::new("/c/a.cbz"), 1, 1, 200, 300);
        c.put_quiet(&key, &[1u8; 100]).unwrap();
        let root = d.path().join(DIR_NAME);
        // things a user (or another program) put into the folder
        fs::create_dir_all(root.join("Mein Ordner")).unwrap();
        fs::write(root.join("Mein Ordner").join("a.txt"), b"mine").unwrap();
        fs::write(root.join("notes.txt"), b"mine").unwrap();
        fs::write(root.join(&key[..2]).join("photo.jpg"), b"mine").unwrap();
        fs::write(root.join(&key[..2]).join("0123456789abcdeX.jpg"), b"mine").unwrap();
        assert_eq!(c.usage(), (1, 100));
        assert_eq!(c.trim().0, 1);
        c.put_quiet(&key, &[1u8; 100]).unwrap();
        assert_eq!(c.clear(), (1, 100));
        for kept in [
            root.join("Mein Ordner").join("a.txt"),
            root.join("notes.txt"),
            root.join(&key[..2]).join("photo.jpg"),
            root.join(&key[..2]).join("0123456789abcdeX.jpg"),
        ] {
            assert!(kept.exists(), "{kept:?}");
        }
    }

    #[cfg(unix)]
    #[test]
    fn a_cache_folder_that_is_a_link_is_left_alone() {
        let d = tempfile::tempdir().unwrap();
        let elsewhere = tempfile::tempdir().unwrap();
        // looks exactly like our files – but lies behind a link someone made
        let sub = elsewhere.path().join("ab");
        fs::create_dir(&sub).unwrap();
        let file = sub.join("0123456789abcdef.jpg");
        fs::write(&file, [0u8; 50]).unwrap();
        std::os::unix::fs::symlink(elsewhere.path(), d.path().join(DIR_NAME)).unwrap();
        let c = CoverCache::new(d.path(), 1);
        assert_eq!(c.usage(), (0, 0));
        assert_eq!(c.clear(), (0, 0));
        assert_eq!(c.trim(), (0, 0));
        assert!(file.exists());
    }
}
