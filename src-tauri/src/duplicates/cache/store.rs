//! Where the cache of the duplicate search lies (design 020): a folder per category with
//! numbered parts, `<cache>/duplicates/<fnv64 of the category id>/00000001.json`.
//!
//! - A part is never changed once it is written. Saving while a search runs ([`Store::append`])
//!   adds a part with what is new – minutes of work, not the whole cache.
//! - Loading takes the parts in the order of their numbers; the later one wins, and what two
//!   parts know about the **same** state of a file is put together.
//! - At the end of a run ([`Store::finish`]) the parts are made one again when too much in them
//!   is out of date: first the new parts, then the old ones go. Whenever the process dies, the
//!   whole state is there.
//! - All parts of all categories stay within [`Limits::total`]. Too much: the categories not
//!   used for the longest time go, then single page sequences – never all of them at once.
//! - Parts are input like any other file: limited, a broken one is kept as `.bad` and costs only
//!   itself. Nothing is ever deleted through a link.

use super::{DupCache, EntryJson, Known, MAX_ENTRIES, VERSION, entry_from, entry_to, legacy};
use crate::categories::fnv64;
use crate::duplicates::cache::Key;
use crate::duplicates::model::CacheKept;
use crate::fs_atomic::{is_hex_name, is_real_dir};
use crate::{config_file, platform};
use serde::Deserialize;
use std::collections::HashSet;
use std::fs;
use std::io::{self, Write as _};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

pub const DIR_NAME: &str = "duplicates";
/// Files of one folder that are looked at.
const MAX_PARTS: usize = 20_000;
/// A temp file a killed process left behind is removed when it is this old.
const LEFTOVER_AGE: Duration = Duration::from_secs(24 * 3600);

/// The sizes of the store – small ones in tests.
#[derive(Debug, Clone, Copy)]
pub struct Limits {
    /// Bytes of all categories, judged at the end of a run. While it runs the parts may take half
    /// as much again: out-of-date entries go only at the end.
    pub total: u64,
    /// A part ends after so many entries …
    pub part_entries: usize,
    /// … or so many bytes.
    pub part_bytes: usize,
    /// Largest part that is read.
    pub part_read: u64,
    /// More parts are made one at the end of a run.
    pub parts: usize,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            total: 1 << 30,
            part_entries: 2_000,
            part_bytes: 8 << 20,
            part_read: 32 << 20,
            parts: 64,
        }
    }
}

/// What changed since the last save.
pub type Changed = Vec<(String, Key, Known)>;

#[derive(Debug)]
struct Part {
    path: PathBuf,
    bytes: u64,
    entries: usize,
}

#[derive(Deserialize)]
struct PartJson {
    version: u32,
    category: String,
    entries: Vec<EntryJson>,
}

/// The parts of one category.
#[derive(Debug)]
pub struct Store {
    root: PathBuf,
    dir: PathBuf,
    category: String,
    limits: Limits,
    next: u32,
    /// What this store read or wrote itself – only that is ever removed.
    parts: Vec<Part>,
    /// A part could not be read just now: what it knows must not be thrown away.
    unreadable: bool,
    /// Something of this run is on the disk.
    saved: bool,
    /// Something of this run had to be saved.
    asked: bool,
}

fn dir_name(category: &str) -> String {
    format!("{:016x}", fnv64(category.as_bytes()))
}

/// The number of a part; `None`: no part.
fn part_no(name: &str) -> Option<u32> {
    let digits = name.strip_suffix(".json")?;
    (digits.len() == 8 && digits.bytes().all(|b| b.is_ascii_digit()))
        .then(|| digits.parse().ok())
        .flatten()
}

/// The regular files of `dir` with name and size. Links are left out.
fn files(dir: &Path) -> Vec<(String, PathBuf, fs::Metadata)> {
    let Ok(read) = fs::read_dir(dir) else {
        return Vec::new();
    };
    read.take(MAX_PARTS)
        .flatten()
        .filter_map(|e| {
            let meta = fs::symlink_metadata(e.path()).ok()?;
            let name = e.file_name().into_string().ok()?;
            meta.is_file().then(|| (name, e.path(), meta))
        })
        .collect()
}

fn json(value: &impl serde::Serialize) -> io::Result<Vec<u8>> {
    serde_json::to_vec(value).map_err(io::Error::other)
}

/// Loads the cache of `category`. A file of the versions up to 1.4.3 is taken over first – for
/// all categories in `live` – and removed once everything in it is written.
pub fn load(
    cache_dir: &Path,
    category: &str,
    live: &HashSet<&str>,
    limits: Limits,
) -> (DupCache, Store) {
    let mut store = Store::open(cache_dir, category, limits);
    let mut cache = store.read();
    if let Some(old) = legacy::read(cache_dir) {
        let mut all_written = true;
        for (id, entries) in old {
            if !live.contains(id.as_str()) && id != category {
                continue;
            }
            // what the parts know is newer: only what they lack comes from the old file
            if id == category {
                for (path, key, known) in entries.into_iter().filter_map(entry_from) {
                    if cache.is_unknown(&path) {
                        cache.update(&path, &key, |k| *k = known);
                    }
                }
                let changed = cache.take_changed();
                if store.append(&changed).is_err() {
                    cache.put_back(changed);
                    all_written = false;
                }
            } else {
                let mut other = Store::open(cache_dir, &id, limits);
                let there = other.read();
                let missing: Changed = entries
                    .into_iter()
                    .filter_map(entry_from)
                    .filter(|(path, ..)| there.is_unknown(path))
                    .collect();
                all_written &= other.append(&missing).is_ok();
            }
        }
        if all_written {
            legacy::remove(cache_dir);
        }
        // taking over is no work of this run
        (store.saved, store.asked) = (false, false);
    }
    (cache, store)
}

impl Store {
    fn open(cache_dir: &Path, category: &str, limits: Limits) -> Store {
        let root = cache_dir.join(DIR_NAME);
        Store {
            dir: root.join(dir_name(category)),
            root,
            category: category.to_owned(),
            limits,
            next: 1,
            parts: Vec::new(),
            unreadable: false,
            saved: false,
            asked: false,
        }
    }

    /// The folder itself, not a link to one: only there anything is deleted.
    fn may_delete(&self) -> bool {
        is_real_dir(&self.root) && is_real_dir(&self.dir)
    }

    fn read(&mut self) -> DupCache {
        let mut cache = DupCache::default();
        let mut found = Vec::new();
        for (name, path, meta) in files(&self.dir) {
            if let Some(no) = part_no(&name) {
                found.push((no, path, meta.len()));
            } else if name.contains(".tmp-")
                && self.may_delete()
                && meta
                    .modified()
                    .ok()
                    .and_then(|m| SystemTime::now().duration_since(m).ok())
                    .is_some_and(|age| age > LEFTOVER_AGE)
            {
                let _ = fs::remove_file(path);
            }
        }
        found.sort();
        self.next = found.last().map_or(1, |f| f.0.saturating_add(1));
        let mut total = 0u64;
        for (_, path, bytes) in found {
            total = total.saturating_add(bytes);
            if total > self.hard_total() {
                // more than the app ever writes: the rest is not read
                break;
            }
            let read = config_file::read_config(
                &path,
                self.limits.part_read,
                || None,
                |text| {
                    serde_json::from_str::<PartJson>(text)
                        .map(Some)
                        .map_err(|e| e.to_string())
                },
            );
            match read.value {
                Some(part) if part.version == VERSION && part.category == self.category => {
                    self.parts.push(Part {
                        path,
                        bytes,
                        entries: part.entries.len(),
                    });
                    for (path, key, known) in part.entries.into_iter().filter_map(entry_from) {
                        cache.merge(path, key, known);
                    }
                }
                // of a newer version, or of another category: not ours to touch
                Some(_) => {}
                None => {
                    self.unreadable |= read.warning.is_some_and(|w| w.code == "unreadable");
                }
            }
        }
        cache
    }

    fn hard_total(&self) -> u64 {
        self.limits.total + self.limits.total / 2
    }

    fn bytes(&self) -> u64 {
        self.parts.iter().map(|p| p.bytes).sum()
    }

    /// Adds `changed` as new parts. On an error some of it may be written; writing it again
    /// does no harm.
    pub fn append(&mut self, changed: &Changed) -> io::Result<()> {
        if changed.is_empty() {
            return Ok(());
        }
        self.asked = true;
        self.write(changed.iter().map(|(p, k, known)| entry_to(p, k, known)))?;
        self.saved = true;
        Ok(())
    }

    fn write(&mut self, entries: impl Iterator<Item = EntryJson>) -> io::Result<()> {
        fs::create_dir_all(&self.dir)?;
        let head = {
            let mut h = format!("{{\"version\":{VERSION},\"category\":").into_bytes();
            h.extend(json(&self.category)?);
            h.extend(b",\"entries\":[");
            h
        };
        let mut body = head.clone();
        let mut count = 0;
        for entry in entries {
            let one = json(&entry)?;
            if count > 0
                && (count >= self.limits.part_entries
                    || body.len() + one.len() > self.limits.part_bytes)
            {
                self.part(std::mem::replace(&mut body, head.clone()), count)?;
                count = 0;
            }
            if count > 0 {
                body.push(b',');
            }
            body.extend(one);
            count += 1;
        }
        if count > 0 {
            self.part(body, count)?;
        }
        Ok(())
    }

    /// One part under the next free number. It never replaces a file: a second window of the
    /// app may write here, too.
    fn part(&mut self, mut body: Vec<u8>, entries: usize) -> io::Result<()> {
        body.extend(b"]}");
        let bytes = body.len() as u64;
        if self.bytes() + bytes > self.hard_total() {
            return Err(io::Error::other("the duplicate cache would be too big"));
        }
        static SEQ: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
        let n = SEQ.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let tmp = self
            .dir
            .join(format!("part.tmp-{}-{n}", std::process::id()));
        let written = (|| {
            let mut f = fs::File::create(&tmp)?;
            f.write_all(&body)?;
            f.sync_all()?;
            drop(f);
            loop {
                if self.next > 99_999_999 {
                    return Err(io::Error::other("no number is left for a part"));
                }
                let path = self.dir.join(format!("{:08}.json", self.next));
                self.next += 1;
                match platform::rename_noreplace(&tmp, &path) {
                    Ok(()) => return Ok(path),
                    Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {}
                    Err(e) => return Err(e),
                }
            }
        })();
        match written {
            Ok(path) => {
                self.parts.push(Part {
                    path,
                    bytes,
                    entries,
                });
                Ok(())
            }
            Err(e) => {
                let _ = fs::remove_file(&tmp);
                Err(e)
            }
        }
    }

    /// The end of a run: writes what is new, or everything anew when the parts hold too much
    /// that is out of date (books not in `listed` are). Folders of categories not in `live` go.
    pub fn finish(
        &mut self,
        cache: &mut DupCache,
        listed: &HashSet<&str>,
        live: &HashSet<&str>,
    ) -> CacheKept {
        let mut others = self.others(live);
        let changed = cache.take_changed();
        self.asked |= !changed.is_empty();
        let stays = cache.count(|path| listed.contains(path)).min(MAX_ENTRIES);
        let written: usize = self.parts.iter().map(|p| p.entries).sum::<usize>() + changed.len();
        let old = written.saturating_sub(stays);
        let too_much = self.bytes() + others.iter().map(|o| o.1).sum::<u64>() > self.limits.total;
        let tidy = old > 0 && (written <= self.limits.part_entries || old * 4 > written);
        if (tidy || too_much || self.parts.len() >= self.limits.parts)
            && !self.unreadable
            && (self.parts.is_empty() || self.may_delete())
            && let Ok(whole) = self.rewrite(cache, listed, &mut others)
        {
            self.saved = true;
            return if whole {
                CacheKept::All
            } else {
                CacheKept::Partly
            };
        }
        let done = self.append(&changed);
        let total = |s: &Self, o: &[Other]| s.bytes() + o.iter().map(|o| o.1).sum::<u64>();
        while done.is_ok() && total(self, &others) > self.limits.total && drop_oldest(&mut others) {
        }
        if done.is_ok() && total(self, &others) <= self.limits.total {
            return CacheKept::All;
        }
        if done.is_ok() {
            // the new parts made it too much
            if !self.unreadable
                && self.may_delete()
                && let Ok(whole) = self.rewrite(cache, listed, &mut others)
                && whole
            {
                return CacheKept::All;
            }
            return CacheKept::Partly;
        }
        match (self.asked, self.saved) {
            (false, _) => CacheKept::All,
            (true, true) => CacheKept::Partly,
            (true, false) => CacheKept::None,
        }
    }

    /// Everything into new parts, then the old ones go. `Ok(false)`: some page sequences did not
    /// fit. `Err`: nothing changed.
    fn rewrite(
        &mut self,
        cache: &DupCache,
        listed: &HashSet<&str>,
        others: &mut Vec<Other>,
    ) -> io::Result<bool> {
        let mut entries: Vec<(EntryJson, bool)> = cache
            .entries()
            .filter(|(path, ..)| listed.contains(path))
            .map(|(path, key, known, used)| (entry_to(path, key, known), used))
            .collect();
        entries.sort_by(|a, b| a.0.path.cmp(&b.0.path));
        entries.truncate(MAX_ENTRIES);
        // the size to come: what is known of every book, and its page sequence on its own
        let mut size = 0u64;
        let mut seqs = Vec::new();
        for (i, (entry, used)) in entries.iter_mut().enumerate() {
            let whole = json(entry)?.len() as u64 + 1;
            if let Some(seq) = entry.seq.take() {
                let bare = json(entry)?.len() as u64 + 1;
                seqs.push((!*used, i, whole - bare));
                size += bare;
                entry.seq = Some(seq);
            } else {
                size += whole;
            }
        }
        // heads and tails of the parts
        let pages: u64 = seqs.iter().map(|s| s.2).sum();
        let heads = 80 + 6 * self.category.len() as u64;
        let parts = |bytes: u64| {
            (entries.len() / self.limits.part_entries + 2) as u64
                + 2 * bytes / self.limits.part_bytes.max(1) as u64
        };
        size += parts(size + pages) * heads;
        let of_others = |o: &[Other]| o.iter().map(|o| o.1).sum::<u64>();
        while size + pages + of_others(others) > self.limits.total && drop_oldest(others) {}
        let room = self.limits.total.saturating_sub(of_others(others));
        if size > room {
            return Err(io::Error::other("the duplicate cache would be too big"));
        }
        let mut whole = true;
        if size + pages > room {
            // what this run needed first, else in the order of the paths
            seqs.sort_unstable();
            for (_, i, bytes) in seqs {
                if size + bytes <= room {
                    size += bytes;
                } else {
                    entries[i].0.seq = None;
                    whole = false;
                }
            }
        }
        let old = std::mem::take(&mut self.parts);
        if let Err(e) = self.write(entries.into_iter().map(|e| e.0)) {
            // give the room back; the old parts still hold everything
            for part in std::mem::replace(&mut self.parts, old) {
                let _ = fs::remove_file(part.path);
            }
            return Err(e);
        }
        for part in old {
            let _ = fs::remove_file(part.path);
        }
        Ok(whole)
    }

    /// The folders of the other categories in `live`; those of categories that are gone are
    /// removed.
    fn others(&self, live: &HashSet<&str>) -> Vec<Other> {
        if !is_real_dir(&self.root) {
            return Vec::new();
        }
        let live: HashSet<String> = live.iter().map(|id| dir_name(id)).collect();
        let Ok(read) = fs::read_dir(&self.root) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        for entry in read.take(MAX_PARTS).flatten() {
            let path = entry.path();
            let Ok(name) = entry.file_name().into_string() else {
                continue;
            };
            if path == self.dir || !is_hex_name(&name, 16) || !is_real_dir(&path) {
                continue;
            }
            if !live.contains(&name) {
                remove_folder(&path);
                continue;
            }
            let files = files(&path);
            let used = files.iter().filter_map(|f| f.2.modified().ok()).max();
            let bytes = files.iter().map(|f| f.2.len()).sum();
            out.push((used, bytes, path));
        }
        out
    }
}

/// Last written, bytes, folder.
type Other = (Option<SystemTime>, u64, PathBuf);

/// `false`: there is none left.
fn drop_oldest(others: &mut Vec<Other>) -> bool {
    others.sort();
    if others.is_empty() {
        return false;
    }
    remove_folder(&others.remove(0).2);
    true
}

/// Only the files in it that have a name of this store, then the empty folder.
fn remove_folder(dir: &Path) {
    for (name, path, _) in files(dir) {
        let stem = name.strip_suffix(".bad").unwrap_or(&name);
        if part_no(stem).is_some() || name.starts_with("part.tmp-") {
            let _ = fs::remove_file(path);
        }
    }
    let _ = fs::remove_dir(dir);
}

#[cfg(test)]
mod tests;
