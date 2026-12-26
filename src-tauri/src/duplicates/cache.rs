//! Hash and fingerprint cache of the duplicate search (design 010 E3): one file in the app
//! cache, `<cache>/duplicates.json`. A second run over a library on a NAS opens no book that
//! did not change.
//!
//! An entry is valid for exactly one state of a file: identity (device + inode / volume + file
//! index), size, modification time and – on Unix – change time; any difference is a miss. A
//! stale or forged entry cannot lose data: the job that removes copies never reads this cache
//! (design 010 E9). The file itself is input like any other: at most [`MAX_BYTES`], broken →
//! kept as `.bad` and started over, every value checked.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/cache.rs` (Design 042 E3:
//! Schlüssel aus Identität, Größe, mtime, ctime – Review 042 #9) und auf eine Datei erweitert
//! (Abweichung von 042 E3, dort nur im Speicher): je Kategorie ein Abschnitt, Bücher, die der
//! Scan nicht mehr kennt, fallen beim Schreiben heraus.

use super::fingerprint::{Fp, Outcome, SAMPLES};
use super::hash::{self, Sha};
use super::model::ContainerKind;
use crate::error::FsErrorCode;
use crate::platform::FileStamp;
use crate::{config_file, fs_atomic};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::io;
use std::path::{Path, PathBuf};
use std::sync::Arc;

pub const FILE_NAME: &str = "duplicates.json";
pub const VERSION: u32 = 1;
/// Largest cache file read or written.
pub const MAX_BYTES: u64 = 64 << 20;
/// Entries kept per category.
pub const MAX_ENTRIES: usize = super::MAX_BOOKS;
/// Categories kept.
const MAX_SECTIONS: usize = 1000;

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
    /// SHA-256 of the whole file.
    pub full: Option<Sha>,
    pub fp: Option<CachedFp>,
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
#[serde(rename_all = "camelCase")]
struct EntryJson {
    path: String,
    #[serde(flatten)]
    key: Key,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    partial: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    full: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    fp: Option<FpJson>,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct FileJson {
    version: u32,
    /// Category id → entries.
    #[serde(default)]
    categories: BTreeMap<String, Vec<EntryJson>>,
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
            none: serde_json::to_value(code)
                .ok()
                .and_then(|v| v.as_str().map(str::to_owned))
                .unwrap_or_default(),
            c: None,
        },
    }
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
        FpJson::None { none, .. } => {
            serde_json::from_value::<FsErrorCode>(serde_json::Value::String(none))
                .ok()
                .filter(|code| remembered(*code))
                .map(CachedFp::Failed)
        }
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

/// The cache of one category while its search runs; the other categories are carried along.
///
/// A clone is a snapshot to write while the workers go on (design 018 D.5).
#[derive(Debug, Default, Clone)]
pub struct DupCache {
    mine: HashMap<String, (Key, Known)>,
    others: Arc<BTreeMap<String, Vec<EntryJson>>>,
    /// Counts the changes: nothing new, nothing to write.
    changes: u64,
}

pub fn cache_file(cache_dir: &Path) -> PathBuf {
    cache_dir.join(FILE_NAME)
}

impl DupCache {
    /// Reads the cache for `category_id`. Missing, too big, broken (kept as `.bad`) or of
    /// another version: empty.
    pub fn load(cache_dir: &Path, category_id: &str) -> DupCache {
        let loaded = config_file::read_config(
            &cache_file(cache_dir),
            MAX_BYTES,
            FileJson::default,
            |text| {
                let file: FileJson = serde_json::from_str(text).map_err(|e| e.to_string())?;
                // another version is no broken file: start over, it is written anew
                Ok(if file.version == VERSION {
                    file
                } else {
                    FileJson::default()
                })
            },
        );
        let mut others = loaded.value.categories;
        let mut mine = HashMap::new();
        for e in others
            .remove(category_id)
            .unwrap_or_default()
            .into_iter()
            .take(MAX_ENTRIES)
        {
            let known = Known {
                partial: e.partial.as_deref().and_then(hash::from_hex),
                full: e.full.as_deref().and_then(hash::from_hex),
                fp: e.fp.and_then(fp_from_json),
            };
            mine.insert(e.path, (e.key, known));
        }
        DupCache {
            mine,
            others: Arc::new(others),
            changes: 0,
        }
    }

    /// What is known for the file at `path` in the state `key`.
    pub fn get(&self, path: &str, key: &Key) -> Option<&Known> {
        self.mine
            .get(path)
            .filter(|(k, _)| k == key)
            .map(|(_, known)| known)
    }

    /// Changes (or creates) the entry of `path`; what was known for another state is dropped.
    pub fn update(&mut self, path: &str, key: &Key, f: impl FnOnce(&mut Known)) {
        let slot = self
            .mine
            .entry(path.to_owned())
            .or_insert_with(|| (*key, Known::default()));
        if slot.0 != *key {
            *slot = (*key, Known::default());
        }
        f(&mut slot.1);
        self.changes += 1;
    }

    /// Changes since the cache was loaded.
    pub fn changes(&self) -> u64 {
        self.changes
    }

    pub fn len(&self) -> usize {
        self.mine.len()
    }

    pub fn is_empty(&self) -> bool {
        self.mine.is_empty()
    }

    /// Writes the cache atomically: of this category only the books in `listed` (the scan knows
    /// them), of the others only categories in `live`. Too big for [`MAX_BYTES`]: first without
    /// the other categories, else not at all (the old file stays).
    pub fn save(
        &self,
        cache_dir: &Path,
        category_id: &str,
        listed: &HashSet<&str>,
        live: &HashSet<&str>,
    ) -> io::Result<()> {
        let mut mine: Vec<EntryJson> = self
            .mine
            .iter()
            .filter(|(path, _)| listed.contains(path.as_str()))
            .map(|(path, (key, known))| EntryJson {
                path: path.clone(),
                key: *key,
                partial: known.partial.as_ref().map(hash::to_hex),
                full: known.full.as_ref().map(hash::to_hex),
                fp: known.fp.as_ref().map(fp_to_json),
            })
            .collect();
        mine.sort_by(|a, b| a.path.cmp(&b.path));
        mine.truncate(MAX_ENTRIES);
        let mut categories: BTreeMap<String, Vec<EntryJson>> = self
            .others
            .iter()
            .filter(|(id, _)| live.contains(id.as_str()))
            .take(MAX_SECTIONS)
            .map(|(id, entries)| (id.clone(), entries.clone()))
            .collect();
        categories.insert(category_id.to_owned(), mine);
        let mut file = FileJson {
            version: VERSION,
            categories,
        };
        let mut json = serde_json::to_vec(&file).map_err(io::Error::other)?;
        if json.len() as u64 > MAX_BYTES {
            file.categories.retain(|id, _| id == category_id);
            json = serde_json::to_vec(&file).map_err(io::Error::other)?;
        }
        if json.len() as u64 > MAX_BYTES {
            return Err(io::Error::other("the duplicate cache would be too big"));
        }
        fs_atomic::write_atomic(&cache_file(cache_dir), &json)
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

    fn fp() -> Fp {
        Fp {
            pages: 52,
            width: 1988,
            height: 3056,
            hashes: vec![1, u64::MAX, 3, 4],
            flat: 0b0100,
            container: ContainerKind::SevenZ,
        }
    }

    fn all<'a>(paths: &[&'a str]) -> HashSet<&'a str> {
        paths.iter().copied().collect()
    }

    #[test]
    fn hit_miss_and_another_state() {
        let mut c = DupCache::default();
        let k = key(1);
        assert_eq!(c.get("/lib/a.cbz", &k), None);
        c.update("/lib/a.cbz", &k, |e| e.partial = Some([1; 32]));
        c.update("/lib/a.cbz", &k, |e| e.full = Some([2; 32]));
        let e = c.get("/lib/a.cbz", &k).unwrap();
        assert_eq!((e.partial, e.full), (Some([1; 32]), Some([2; 32])));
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
        assert_eq!((e.partial, e.full), (Some([9; 32]), None));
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
    fn round_trip_per_category() {
        let d = tempfile::tempdir().unwrap();
        let dir = d.path().join("cache ä");
        let mut a = DupCache::load(&dir, "cat-a");
        assert!(a.is_empty());
        a.update("/lib/Hägar 🦸 01.cbz", &key(1), |e| {
            e.partial = Some([1; 32]);
            e.full = Some([2; 32]);
            e.fp = Some(CachedFp::Read(Outcome::Fp(fp())));
        });
        a.update("/lib/flat.pdf", &key(2), |e| {
            e.fp = Some(CachedFp::Read(Outcome::Flat(ContainerKind::Pdf)));
        });
        a.update("/lib/kaputt.cbz", &key(3), |e| {
            e.fp = Some(CachedFp::Failed(FsErrorCode::ArchiveError));
        });
        a.update("/lib/gone.cbz", &key(4), |e| e.partial = Some([4; 32]));
        let listed = all(&["/lib/Hägar 🦸 01.cbz", "/lib/flat.pdf", "/lib/kaputt.cbz"]);
        a.save(&dir, "cat-a", &listed, &all(&["cat-a"])).unwrap();
        // another category joins the file
        let mut b = DupCache::load(&dir, "cat-b");
        assert!(b.is_empty());
        b.update("/other/x.cbz", &key(9), |e| e.partial = Some([9; 32]));
        b.save(
            &dir,
            "cat-b",
            &all(&["/other/x.cbz"]),
            &all(&["cat-a", "cat-b"]),
        )
        .unwrap();

        let a = DupCache::load(&dir, "cat-a");
        assert_eq!(a.len(), 3, "the book the scan no longer lists is gone");
        let e = a.get("/lib/Hägar 🦸 01.cbz", &key(1)).unwrap();
        assert_eq!(e.partial, Some([1; 32]));
        assert_eq!(e.full, Some([2; 32]));
        assert_eq!(e.fp, Some(CachedFp::Read(Outcome::Fp(fp()))));
        assert_eq!(
            a.get("/lib/flat.pdf", &key(2)).unwrap().fp,
            Some(CachedFp::Read(Outcome::Flat(ContainerKind::Pdf)))
        );
        assert_eq!(
            a.get("/lib/kaputt.cbz", &key(3)).unwrap().fp,
            Some(CachedFp::Failed(FsErrorCode::ArchiveError))
        );
        assert_eq!(a.get("/other/x.cbz", &key(9)), None, "per category");
        // a category that no longer exists leaves the file with the next save
        a.save(&dir, "cat-a", &listed, &all(&["cat-a"])).unwrap();
        assert!(DupCache::load(&dir, "cat-b").is_empty());
        assert_eq!(DupCache::load(&dir, "cat-a").len(), 3);
        // nothing else was written
        let names: Vec<_> = std::fs::read_dir(&dir)
            .unwrap()
            .map(|e| e.unwrap().file_name())
            .collect();
        assert_eq!(names, [FILE_NAME]);
    }

    #[test]
    fn a_broken_file_is_kept_aside_and_never_a_panic() {
        let d = tempfile::tempdir().unwrap();
        let file = cache_file(d.path());
        let bad = d.path().join("duplicates.json.bad");
        for text in [
            "no json",
            "[]",
            r#"{"version":1,"categories":7}"#,
            r#"{"version":1,"categories":{"c":[{"path":7}]}}"#,
            r#"{"version":1,"categories":{"c":[{"path":"/a","fileKey":[1,2],"size":-1,"mtimeNs":0}]}}"#,
            "\u{feff}{}",
        ] {
            std::fs::write(&file, text).unwrap();
            assert!(DupCache::load(d.path(), "c").is_empty(), "{text}");
            assert!(!file.exists() && bad.exists(), "{text}");
            std::fs::remove_file(&bad).unwrap();
        }
        // another version: empty, but no `.bad`
        std::fs::write(&file, r#"{"version":99,"categories":{"c":[]}}"#).unwrap();
        assert!(DupCache::load(d.path(), "c").is_empty());
        assert!(file.exists() && !bad.exists());
        // too big
        let f = std::fs::File::create(&file).unwrap();
        f.set_len(MAX_BYTES + 1).unwrap();
        drop(f);
        assert!(DupCache::load(d.path(), "c").is_empty());
        assert!(bad.exists());
    }

    /// The file is input: values that cannot be right are dropped, the rest of the entry stays.
    #[test]
    fn forged_values_are_dropped() {
        let d = tempfile::tempdir().unwrap();
        let entry = |path: &str, rest: &str| {
            format!(
                r#"{{"path":"{path}","fileKey":[7,1],"size":3,"mtimeNs":1700000000000000000,"ctimeNs":5{rest}}}"#
            )
        };
        let good_hash = "ab".repeat(32);
        let entries = [
            entry("/short-hash", r#","partial":"abc""#),
            entry("/no-hex", &format!(r#","full":"{}""#, "zz".repeat(32))),
            entry("/ok", &format!(r#","partial":"{good_hash}""#)),
            entry(
                "/no-pages",
                r#","fp":{"pages":0,"w":1,"h":1,"hashes":[1],"c":"zip"}"#,
            ),
            entry(
                "/no-size",
                r#","fp":{"pages":9,"w":0,"h":1,"hashes":[1],"c":"zip"}"#,
            ),
            entry(
                "/no-hashes",
                r#","fp":{"pages":9,"w":1,"h":1,"hashes":[],"c":"zip"}"#,
            ),
            entry(
                "/five",
                r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2,3,4,5],"c":"zip"}"#,
            ),
            entry(
                "/more-than-pages",
                r#","fp":{"pages":2,"w":1,"h":1,"hashes":[1,2,3],"c":"zip"}"#,
            ),
            entry(
                "/flat-title",
                r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2],"flat":1,"c":"zip"}"#,
            ),
            entry(
                "/flat-beyond",
                r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2],"flat":4,"c":"zip"}"#,
            ),
            entry("/unknown-code", r#","fp":{"none":"rm -rf"}"#),
            entry("/not-remembered", r#","fp":{"none":"timeout"}"#),
            entry("/flat-without-container", r#","fp":{"none":"flat"}"#),
            entry(
                "/good-fp",
                r#","fp":{"pages":9,"w":10,"h":15,"hashes":[1,2],"flat":2,"c":"rar"}"#,
            ),
            entry("/encrypted", r#","fp":{"none":"archive_encrypted"}"#),
        ];
        let text = format!(
            r#"{{"version":1,"categories":{{"c":[{}]}}}}"#,
            entries.join(",")
        );
        std::fs::write(cache_file(d.path()), text).unwrap();
        let c = DupCache::load(d.path(), "c");
        assert_eq!(c.len(), entries.len());
        let k = key(1);
        let known = |path: &str| c.get(path, &k).unwrap().clone();
        assert_eq!(known("/short-hash"), Known::default());
        assert_eq!(known("/no-hex"), Known::default());
        assert_eq!(known("/ok").partial, Some([0xab; 32]));
        for dropped in [
            "/no-pages",
            "/no-size",
            "/no-hashes",
            "/five",
            "/more-than-pages",
            "/flat-title",
            "/flat-beyond",
            "/unknown-code",
            "/not-remembered",
            "/flat-without-container",
        ] {
            assert_eq!(known(dropped).fp, None, "{dropped}");
        }
        assert!(matches!(
            known("/good-fp").fp,
            Some(CachedFp::Read(Outcome::Fp(Fp { flat: 2, .. })))
        ));
        assert_eq!(
            known("/encrypted").fp,
            Some(CachedFp::Failed(FsErrorCode::ArchiveEncrypted))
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
