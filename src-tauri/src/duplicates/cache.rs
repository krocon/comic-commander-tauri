//! Hash and fingerprint cache of the duplicate search (design 010 E3) in the app cache. A second
//! run over a library on a NAS opens no book that did not change. Here: what is remembered and
//! the checks of every value; how it lies on the disk: [`store`] (design 020).
//!
//! An entry is valid for exactly one state of a file: identity (device + inode / volume + file
//! index), size, modification time and – on Unix – change time; any difference is a miss. A
//! stale or forged entry cannot lose data: the job that removes copies never reads this cache
//! (design 010 E9). The files are input like any other, every value is checked.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/cache.rs` (Design 042 E3:
//! Schlüssel aus Identität, Größe, mtime, ctime – Review 042 #9) und auf eine Datei erweitert
//! (Abweichung von 042 E3, dort nur im Speicher); seit Design 020 in Teilen je Kategorie.

use super::align::Page;
use super::fingerprint::{Fp, Outcome, SAMPLES};
use super::hash::{self, Sha};
use super::model::ContainerKind;
use super::pages::{MAX_PAGES, PageSeq};
use crate::error::FsErrorCode;
use crate::platform::FileStamp;
use serde::{Deserialize, Serialize};
use std::cell::Cell;
use std::collections::{HashMap, HashSet};

mod legacy;
pub mod store;

pub const VERSION: u32 = 1;
/// Entries kept per category.
pub const MAX_ENTRIES: usize = super::MAX_BOOKS;

/// The state of a file an entry is valid for.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Key {
    pub file_key: (u64, u64),
    pub size: u64,
    pub mtime_ns: i64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ctime_ns: Option<i64>,
}

impl Key {
    /// `None` without a modification time: a change could not be seen – such a file is read
    /// every time.
    pub fn of(stamp: &FileStamp) -> Option<Key> {
        Some(Key {
            file_key: stamp.id,
            size: stamp.size,
            mtime_ns: stamp.modified_ns?,
            ctime_ns: stamp.changed_ns,
        })
    }
}

/// The fingerprint of a book – or why it has none (remembered, so that a broken book is not
/// opened in every run).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CachedFp {
    Read(Outcome),
    Failed(FsErrorCode),
}

/// What is known about a file.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Known {
    /// SHA-256 of size + head + tail.
    pub partial: Option<Sha>,
    pub fp: Option<CachedFp>,
    /// All pages (design 018) – of candidates only.
    pub seq: Option<CachedSeq>,
}

/// All pages of a book – or why they are not known.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CachedSeq {
    Read(PageSeq),
    Failed(FsErrorCode),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
enum FpJson {
    #[serde(rename_all = "camelCase")]
    Fp {
        pages: u32,
        w: u32,
        h: u32,
        hashes: Vec<u64>,
        #[serde(default)]
        flat: u8,
        c: ContainerKind,
    },
    /// `"flat"` or an error code.
    None {
        none: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        c: Option<ContainerKind>,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
enum SeqJson {
    /// `p`: every page – 16 hex digits, `-` for one of one colour, `!` for a broken one.
    Seq { p: String, w: u32, h: u32 },
    /// An error code.
    None { none: String },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EntryJson {
    path: String,
    #[serde(flatten)]
    key: Key,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    partial: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    fp: Option<FpJson>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    seq: Option<SeqJson>,
}

const FLAT: &str = "flat";

fn fp_to_json(fp: &CachedFp) -> FpJson {
    match fp {
        CachedFp::Read(Outcome::Fp(f)) => FpJson::Fp {
            pages: f.pages,
            w: f.width,
            h: f.height,
            hashes: f.hashes.clone(),
            flat: f.flat,
            c: f.container,
        },
        CachedFp::Read(Outcome::Flat(c)) => FpJson::None {
            none: FLAT.into(),
            c: Some(*c),
        },
        CachedFp::Failed(code) => FpJson::None {
            none: code_text(*code),
            c: None,
        },
    }
}

fn code_text(code: FsErrorCode) -> String {
    serde_json::to_value(code)
        .ok()
        .and_then(|v| v.as_str().map(str::to_owned))
        .unwrap_or_default()
}

/// A code that may be remembered.
fn code_of(text: String) -> Option<FsErrorCode> {
    serde_json::from_value::<FsErrorCode>(serde_json::Value::String(text))
        .ok()
        .filter(|code| remembered(*code))
}

fn seq_to_json(seq: &CachedSeq) -> SeqJson {
    use std::fmt::Write;
    match seq {
        CachedSeq::Read(s) => {
            let mut p = String::with_capacity(s.pages.len() * 16);
            for page in &s.pages {
                match page {
                    Page::Hash(h) => {
                        let _ = write!(p, "{h:016x}");
                    }
                    Page::Flat => p.push('-'),
                    Page::Broken => p.push('!'),
                }
            }
            SeqJson::Seq {
                p,
                w: s.width,
                h: s.height,
            }
        }
        CachedSeq::Failed(code) => SeqJson::None {
            none: code_text(*code),
        },
    }
}

/// Checked like the fingerprint: anything [`super::pages`] could not have written is dropped.
fn seq_from_json(json: SeqJson) -> Option<CachedSeq> {
    let (text, width, height) = match json {
        SeqJson::None { none } => return code_of(none).map(CachedSeq::Failed),
        SeqJson::Seq { p, w, h } => (p, w, h),
    };
    if width == 0 || height == 0 || !text.is_ascii() {
        return None;
    }
    let mut pages = Vec::new();
    let mut rest = text.as_str();
    while let Some(first) = rest.bytes().next() {
        let len = match first {
            b'-' => {
                pages.push(Page::Flat);
                1
            }
            b'!' => {
                pages.push(Page::Broken);
                1
            }
            _ => {
                let hex = rest.get(..16)?;
                if !hex.bytes().all(|b| b.is_ascii_hexdigit()) {
                    return None;
                }
                pages.push(Page::Hash(u64::from_str_radix(hex, 16).ok()?));
                16
            }
        };
        rest = &rest[len..];
        if pages.len() > MAX_PAGES {
            return None;
        }
    }
    let read = pages.iter().any(|p| *p != Page::Broken);
    read.then_some(CachedSeq::Read(PageSeq {
        pages,
        width,
        height,
    }))
}

/// Checked: a fingerprint that could not have come from [`super::fingerprint`] is dropped.
fn fp_from_json(json: FpJson) -> Option<CachedFp> {
    match json {
        FpJson::Fp {
            pages,
            w,
            h,
            hashes,
            flat,
            c,
        } => {
            let sound = pages >= 1
                && w >= 1
                && h >= 1
                && !hashes.is_empty()
                && hashes.len() <= SAMPLES
                && hashes.len() as u64 <= u64::from(pages)
                && flat & 1 == 0
                && u32::from(flat) < (1 << hashes.len());
            sound.then_some(CachedFp::Read(Outcome::Fp(Fp {
                pages,
                width: w,
                height: h,
                hashes,
                flat,
                container: c,
            })))
        }
        FpJson::None { none, c } if none == FLAT => c.map(|c| CachedFp::Read(Outcome::Flat(c))),
        FpJson::None { none, .. } => code_of(none).map(CachedFp::Failed),
    }
}

/// Failures that belong to the book, not to the moment: only those are remembered.
pub fn remembered(code: FsErrorCode) -> bool {
    use FsErrorCode as C;
    matches!(
        code,
        C::ArchiveError
            | C::ArchiveTooLarge
            | C::ArchiveEncrypted
            | C::UnsupportedFormat
            | C::UnsupportedImage
            | C::NoImage
    )
}

fn entry_to(path: &str, key: &Key, known: &Known) -> EntryJson {
    EntryJson {
        path: path.to_owned(),
        key: *key,
        partial: known.partial.as_ref().map(hash::to_hex),
        fp: known.fp.as_ref().map(fp_to_json),
        seq: known.seq.as_ref().map(seq_to_json),
    }
}

/// `None`: nothing in it can be used.
fn entry_from(e: EntryJson) -> Option<(String, Key, Known)> {
    let known = Known {
        partial: e.partial.as_deref().and_then(hash::from_hex),
        fp: e.fp.and_then(fp_from_json),
        seq: e.seq.and_then(seq_from_json),
    };
    (known != Known::default()).then_some((e.path, e.key, known))
}

#[derive(Debug)]
struct Slot {
    key: Key,
    known: Known,
    /// This run needed the page sequence: it is the last to go when room gets short.
    used: Cell<bool>,
}

/// The cache of one category while its search runs.
#[derive(Debug, Default)]
pub struct DupCache {
    mine: HashMap<String, Slot>,
    /// Paths of the entries that are not written yet.
    changed: HashSet<String>,
}

impl DupCache {
    /// What is known for the file at `path` in the state `key`.
    pub fn get(&self, path: &str, key: &Key) -> Option<&Known> {
        self.mine
            .get(path)
            .filter(|slot| slot.key == *key)
            .map(|slot| &slot.known)
    }

    /// The pages of `path` – the search needs them.
    pub fn seq(&self, path: &str, key: &Key) -> Option<&CachedSeq> {
        let slot = self.mine.get(path).filter(|slot| slot.key == *key)?;
        let seq = slot.known.seq.as_ref()?;
        slot.used.set(true);
        Some(seq)
    }

    /// The pHash of the title page of the file at `path`, going by its size alone: a hint which
    /// books to look at (design 021 E8), never a reason to remove one.
    pub fn title(&self, path: &str, size: u64) -> Option<u64> {
        let slot = self.mine.get(path).filter(|slot| slot.key.size == size)?;
        match &slot.known.fp {
            Some(CachedFp::Read(Outcome::Fp(fp))) => fp.hashes.first().copied(),
            _ => None,
        }
    }

    /// Changes (or creates) the entry of `path`; what was known for another state is dropped.
    pub fn update(&mut self, path: &str, key: &Key, f: impl FnOnce(&mut Known)) {
        let slot = self.slot(path, key);
        let before = slot.known.seq.is_some();
        f(&mut slot.known);
        if !before && slot.known.seq.is_some() {
            slot.used.set(true);
        }
        if !self.changed.contains(path) {
            self.changed.insert(path.to_owned());
        }
    }

    /// The file at `from` lies at `to` now (design 022): what is known goes along. For another
    /// state of the file it is of no use there either.
    pub fn follow(&mut self, from: &str, to: &str) -> bool {
        if self.mine.contains_key(to) {
            return false;
        }
        let Some(slot) = self.mine.remove(from) else {
            return false;
        };
        self.changed.remove(from);
        self.changed.insert(to.to_owned());
        self.mine.insert(to.to_owned(), slot);
        true
    }

    /// As [`Self::follow`] for a file that was renamed itself, which changes its ctime: what is
    /// known goes along only if it was true right `before`.
    pub fn follow_renamed(&mut self, from: &str, to: &str, before: &Key, now: &Key) -> bool {
        if self.mine.get(from).is_some_and(|slot| slot.key != *before) {
            self.mine.remove(from);
            self.changed.remove(from);
            return false;
        }
        let followed = self.follow(from, to);
        if let Some(slot) = self.mine.get_mut(to).filter(|_| followed) {
            slot.key = *now;
        }
        followed
    }

    fn slot(&mut self, path: &str, key: &Key) -> &mut Slot {
        let empty = || Slot {
            key: *key,
            known: Known::default(),
            used: Cell::new(false),
        };
        let slot = self.mine.entry(path.to_owned()).or_insert_with(empty);
        if slot.key != *key {
            *slot = empty();
        }
        slot
    }

    /// An entry of a later part: for the same state of the file both are right.
    fn merge(&mut self, path: String, key: Key, known: Known) {
        if self.mine.len() >= MAX_ENTRIES && !self.mine.contains_key(&path) {
            return;
        }
        let slot = self.slot(&path, &key);
        let old = std::mem::take(&mut slot.known);
        slot.known = Known {
            partial: known.partial.or(old.partial),
            fp: known.fp.or(old.fp),
            seq: known.seq.or(old.seq),
        };
    }

    fn is_unknown(&self, path: &str) -> bool {
        !self.mine.contains_key(path)
    }

    /// A copy of what is not written yet – taken under the lock, written outside: no worker
    /// waits for the disk. From now on it counts as written; if that fails: [`Self::put_back`].
    pub fn take_changed(&mut self) -> store::Changed {
        std::mem::take(&mut self.changed)
            .into_iter()
            .filter_map(|path| {
                let slot = self.mine.get(&path)?;
                Some((path, slot.key, slot.known.clone()))
            })
            .collect()
    }

    pub fn put_back(&mut self, changed: store::Changed) {
        self.changed.extend(changed.into_iter().map(|c| c.0));
    }

    fn count(&self, stays: impl Fn(&str) -> bool) -> usize {
        self.mine.keys().filter(|path| stays(path)).count()
    }

    /// Path, state, what is known, whether this run needed the pages.
    fn entries(&self) -> impl Iterator<Item = (&str, &Key, &Known, bool)> {
        self.mine
            .iter()
            .map(|(path, s)| (path.as_str(), &s.key, &s.known, s.used.get()))
    }

    pub fn len(&self) -> usize {
        self.mine.len()
    }

    pub fn is_empty(&self) -> bool {
        self.mine.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn key(n: u64) -> Key {
        Key {
            file_key: (7, n),
            size: 3,
            mtime_ns: 1_700_000_000_000_000_000,
            ctime_ns: Some(5),
        }
    }

    #[test]
    fn a_file_that_moved_keeps_what_is_known() {
        let mut c = DupCache::default();
        c.update("/lib/a/x.cbz", &key(1), |e| e.partial = Some([1; 32]));
        c.update("/lib/b/y.cbz", &key(2), |e| e.partial = Some([2; 32]));
        c.update("/lib/y.cbz", &key(2), |e| e.partial = Some([3; 32]));
        c.take_changed();
        assert!(c.follow("/lib/a/x.cbz", "/lib/x.cbz"));
        assert_eq!(c.get("/lib/a/x.cbz", &key(1)), None);
        assert_eq!(c.get("/lib/x.cbz", &key(1)).unwrap().partial, Some([1; 32]));
        // what is known of the new place already is newer
        assert!(!c.follow("/lib/b/y.cbz", "/lib/y.cbz"));
        assert_eq!(c.get("/lib/y.cbz", &key(2)).unwrap().partial, Some([3; 32]));
        assert!(!c.follow("/lib/nope.cbz", "/lib/z.cbz"));
        // and it is written
        let changed: Vec<String> = c.take_changed().into_iter().map(|c| c.0).collect();
        assert_eq!(changed, ["/lib/x.cbz"]);
    }

    /// Renaming a file changes its ctime, renaming a folder above it does not (design 023).
    #[test]
    fn a_file_that_was_renamed_itself_has_another_state_then() {
        let mut c = DupCache::default();
        let now = Key {
            ctime_ns: Some(9),
            ..key(1)
        };
        c.update("/a/x.cbz", &key(1), |e| e.partial = Some([1; 32]));
        c.update("/a/y.cbz", &key(2), |e| e.partial = Some([2; 32]));
        assert!(c.follow_renamed("/a/x.cbz", "/x.cbz", &key(1), &now));
        assert_eq!(c.get("/x.cbz", &now).unwrap().partial, Some([1; 32]));
        // it had been changed before it was renamed: nothing is known of it
        assert!(!c.follow_renamed("/a/y.cbz", "/y.cbz", &key(3), &now));
        assert_eq!((c.get("/y.cbz", &now), c.len()), (None, 1));
    }

    #[test]
    fn hit_miss_and_another_state() {
        let mut c = DupCache::default();
        let k = key(1);
        assert_eq!(c.get("/lib/a.cbz", &k), None);
        c.update("/lib/a.cbz", &k, |e| e.partial = Some([1; 32]));
        let e = c.get("/lib/a.cbz", &k).unwrap();
        assert_eq!(e.partial, Some([1; 32]));
        // any other size, time, id or path is another file
        for other in [
            Key { size: 4, ..k },
            Key {
                mtime_ns: k.mtime_ns + 1,
                ..k
            },
            Key {
                ctime_ns: Some(6),
                ..k
            },
            Key {
                ctime_ns: None,
                ..k
            },
            Key {
                file_key: (7, 2),
                ..k
            },
            Key {
                file_key: (8, 1),
                ..k
            },
        ] {
            assert_eq!(c.get("/lib/a.cbz", &other), None, "{other:?}");
        }
        assert_eq!(c.get("/lib/b.cbz", &k), None);
        // the file changed: what was known is gone
        let changed = Key { size: 4, ..k };
        c.update("/lib/a.cbz", &changed, |e| e.partial = Some([9; 32]));
        let e = c.get("/lib/a.cbz", &changed).unwrap();
        assert_eq!(e.partial, Some([9; 32]));
        assert_eq!(c.get("/lib/a.cbz", &k), None);
        assert_eq!(c.len(), 1);
    }

    #[test]
    fn a_file_without_a_time_has_no_key() {
        let stamp = FileStamp {
            id: (1, 2),
            links: 1,
            size: 3,
            modified_ns: None,
            changed_ns: Some(1),
        };
        assert_eq!(Key::of(&stamp), None);
        let stamp = FileStamp {
            modified_ns: Some(9),
            ..stamp
        };
        assert_eq!(
            Key::of(&stamp),
            Some(Key {
                file_key: (1, 2),
                size: 3,
                mtime_ns: 9,
                ctime_ns: Some(1)
            })
        );
    }

    #[test]
    fn only_failures_of_the_book_are_remembered() {
        assert!(remembered(FsErrorCode::ArchiveError));
        assert!(remembered(FsErrorCode::NoImage));
        for moment in [
            FsErrorCode::Timeout,
            FsErrorCode::Busy,
            FsErrorCode::Io,
            FsErrorCode::NotFound,
            FsErrorCode::PermissionDenied,
        ] {
            assert!(!remembered(moment), "{moment:?}");
        }
    }
}
