//! Duplicates of a category (design 010): which books are there more than once.
//!
//! Three stages, one group per book (E5):
//! 1. **identical** – the same bytes: size → SHA-256 of head and tail → SHA-256 of the file
//!    ([`hash`]);
//! 2. **similar** – the same pages in another file or format: page count and pHash of the
//!    first pages ([`fingerprint`]), grouped around a centre ([`phash::cluster`]);
//! 3. **name** – the same normalised name ([`name_key`]): a suggestion, nothing more.
//!
//! **Units** (042 E4): names of the same file (hard links, a link to a book and its target, a
//! share mounted twice) form one unit – read once, shown with `sameAs`, never copies of each
//! other. A group needs at least two units.
//!
//! **Veto** (E7): two books whose `ComicInfo.xml` name another series or number are never
//! similar and never the same by name – volumes of a series look alike.
//!
//! Hashes and fingerprints are remembered in [`cache`] (a file in the app cache, E3).
//! Everything here is pure of Tauri and blocks; [`crate::jobs::duplicates`] runs it as a job.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/mod.rs` (Design 042:
//! `make_units`, `regroup`, `parallel_map`, Ablauf `exact`/`similar`) – ohne `search::walk`:
//! die Bücher kommen aus dem Scan der Kategorie.

pub mod align;
pub mod cache;
pub mod candidates;
pub mod covers;
pub mod fingerprint;
pub mod grouping;
pub mod hash;
pub mod model;
pub mod move_dir;
pub mod name_key;
pub mod pace;
pub mod pages;
pub mod phash;
pub mod script;

use crate::comic_info::BookMeta;
use crate::error::{FsError, FsErrorCode};
use crate::jobs::{Control, REPORT_EVERY, Reporter};
use crate::model::BookEntry;
use crate::platform::{FileStamp, file_stamp};
use align::Verdict;
use cache::{CachedFp, CachedSeq, DupCache};
use candidates::Hint;
use fingerprint::{Fp, Outcome};
use grouping::Judge;
use hash::PART;
use model::{
    ContainerKind, DupError, DupEvent, DupGroup, DupLeft, DupMember, DupOptions, DupPair, DupPhase,
    DupStats, Relation,
};
use pace::Pace;
use pages::PageSeq;
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Mutex, MutexGuard, mpsc};
use std::time::Duration;
use unicode_normalization::UnicodeNormalization;

/// Books of one search at most (design 010 E4).
pub const MAX_BOOKS: usize = 200_000;
/// Failures listed at most.
pub const MAX_ERROR_LIST: usize = 1000;
/// Threads that open books for fingerprints (decodes are limited app-wide on top of that).
const MAX_WORKERS: usize = 4;

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// What a search found.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Found {
    pub groups: Vec<DupGroup>,
    pub stats: DupStats,
    pub error_list: Vec<DupError>,
    /// Some stage did not get to its end: the groups are the ones that were certain by then.
    pub cancelled: bool,
}

/// One physical file: its first name and further names.
struct Unit {
    /// Index of the book that stands for the file.
    primary: usize,
    aliases: Vec<usize>,
    links: u32,
    size: u64,
    /// `None`: no identity or no time – read every time, never cached.
    key: Option<cache::Key>,
}

#[derive(Default)]
struct Errors {
    list: Vec<DupError>,
}

impl Errors {
    /// A book that went away is no error; nothing is one after a cancel.
    fn note(&mut self, book: &BookEntry, code: FsErrorCode, control: &Control) {
        if code != FsErrorCode::NotFound && !control.cancelled() && self.list.len() < MAX_ERROR_LIST
        {
            self.list.push(DupError {
                rel_path: book.rel_path.clone(),
                code,
            });
        }
    }
}

/// Progress events: at most ten a second, plus one whenever the run is paused or goes on.
struct Progress<'a> {
    control: &'a Control,
    sink: &'a (dyn Fn(DupEvent) + Sync),
    /// The phases of this run, in order.
    phases: Vec<DupPhase>,
    state: Mutex<ProgressState>,
}

struct ProgressState {
    throttle: Reporter,
    /// As last sent.
    paused: bool,
    /// Phase, done and total as last told.
    last: (DupPhase, usize, usize),
    /// The speed of the phase that runs (design 018 E14).
    pace: Pace,
}

impl<'a> Progress<'a> {
    fn new(
        control: &'a Control,
        phases: Vec<DupPhase>,
        sink: &'a (dyn Fn(DupEvent) + Sync),
    ) -> Self {
        Self {
            control,
            sink,
            phases,
            state: Mutex::new(ProgressState {
                throttle: Reporter::new(REPORT_EVERY),
                paused: false,
                last: (DupPhase::Listing, 0, 0),
                pace: Pace::new(0, 0),
            }),
        }
    }

    fn now(&self) -> u64 {
        self.control.elapsed().as_millis() as u64
    }

    /// A phase begins: `total` items, `work` of any unit the caller weighs them in – without
    /// what the cache knows.
    fn begin(&self, phase: DupPhase, total: usize, work: u64) {
        lock(&self.state).pace = Pace::new(work, self.now());
        self.send(phase, 0, total, None, true);
    }

    /// `work` of the phase is done.
    fn worked(&self, work: u64) {
        lock(&self.state).pace.add(work, self.now());
    }

    /// `work` of the phase turned out not to be needed.
    fn spared(&self, work: u64) {
        lock(&self.state).pace.spare(work);
    }

    fn send(&self, phase: DupPhase, done: usize, total: usize, current: Option<&str>, force: bool) {
        let mut st = lock(&self.state);
        st.last = (phase, done, total);
        let paused = self.control.paused();
        if !(force || paused != st.paused || st.throttle.due()) {
            return;
        }
        st.paused = paused;
        let elapsed_ms = self.now();
        // sent under the lock: the events of several threads keep their order
        (self.sink)(DupEvent::Progress {
            phase,
            done,
            total,
            current_file: current.map(str::to_owned),
            elapsed_ms,
            paused,
            phase_no: self
                .phases
                .iter()
                .position(|p| *p == phase)
                .map_or(1, |i| i + 1),
            phases: self.phases.len(),
            remaining_ms: st.pace.remaining(elapsed_ms).filter(|_| !paused),
        });
    }

    /// A paused run still tells that it is paused (and that it goes on): polled until `over`.
    fn watch(&self, over: &AtomicBool) {
        while !over.load(Ordering::SeqCst) && !self.control.cancelled() {
            let last = {
                let st = lock(&self.state);
                (self.control.paused() != st.paused).then_some(st.last)
            };
            if let Some((phase, done, total)) = last {
                self.send(phase, done, total, None, false);
            }
            std::thread::sleep(Duration::from_millis(50));
        }
    }
}

/// Makes units of the books (names of one file together), in the order of the list. Books
/// that vanished are dropped, unreadable ones are reported. `None`: cancelled.
fn make_units(
    books: &[BookEntry],
    control: &Control,
    progress: &Progress<'_>,
    errors: &mut Errors,
) -> Option<Vec<Unit>> {
    let mut by_id: HashMap<(u64, u64), usize> = HashMap::new();
    // the same share mounted twice: other device, same file number, size and time (review 042 #1)
    let mut by_mount: HashMap<(u64, u64, i64), usize> = HashMap::new();
    let mut units: Vec<Unit> = Vec::new();
    for (i, book) in books.iter().enumerate() {
        if !control.wait_while_paused() {
            return None;
        }
        progress.send(DupPhase::Listing, i, books.len(), None, false);
        let path = Path::new(&book.path);
        // links are followed, as the scan does: the file the bytes come from counts
        let meta = match std::fs::metadata(path) {
            Ok(m) if m.is_file() => m,
            Ok(_) => continue,
            Err(e) => {
                errors.note(book, FsError::from_io(&e, path).code, control);
                continue;
            }
        };
        // empty files are all "equal" and no books
        if meta.len() == 0 {
            continue;
        }
        let stamp: Option<FileStamp> = file_stamp(path);
        let mount_key = stamp
            .filter(|s| s.id.1 != 0)
            .and_then(|s| s.modified_ns.map(|m| (s.id.1, s.size, m)));
        let same = stamp
            .and_then(|s| by_id.get(&s.id))
            .or_else(|| mount_key.and_then(|k| by_mount.get(&k)))
            .copied();
        if let Some(u) = same {
            units[u].aliases.push(i);
            continue;
        }
        let u = units.len();
        units.push(Unit {
            primary: i,
            aliases: Vec::new(),
            links: stamp.map_or(1, |s| s.links),
            size: stamp.map_or(meta.len(), |s| s.size),
            key: stamp.as_ref().and_then(cache::Key::of),
        });
        // without an identity (odd file systems) the file is its own unit
        if let Some(s) = stamp {
            by_id.insert(s.id, u);
        }
        if let Some(k) = mount_key {
            by_mount.insert(k, u);
        }
    }
    Some(units)
}

/// Splits every group by `key`; groups with one member are dropped. Deterministic: the groups
/// keep the order of their first member.
fn regroup<K: std::hash::Hash + Eq>(
    groups: Vec<Vec<usize>>,
    mut key: impl FnMut(usize) -> Option<K>,
) -> Vec<Vec<usize>> {
    let mut out = Vec::new();
    for g in groups {
        let mut index: HashMap<K, usize> = HashMap::new();
        let mut split: Vec<Vec<usize>> = Vec::new();
        for i in g {
            if let Some(k) = key(i) {
                let slot = *index.entry(k).or_insert_with(|| {
                    split.push(Vec::new());
                    split.len() - 1
                });
                split[slot].push(i);
            }
        }
        out.extend(split.into_iter().filter(|v| v.len() > 1));
    }
    out
}

/// Told on the calling thread: how many are done, and the item just finished with its result.
type OnStep<'a, R> = dyn FnMut(usize, Option<(usize, &R)>) + 'a;

/// Runs `f` for every item on a few worker threads (low decode priority, pausable). Items not
/// started before a cancel give `None`.
fn parallel_map<T: Sync, R: Send>(
    items: &[T],
    control: &Control,
    f: impl Fn(&T) -> R + Sync,
    progress: &mut OnStep<'_, R>,
) -> Vec<Option<R>> {
    let workers = std::thread::available_parallelism()
        .map_or(1, |n| (n.get() / 2).max(1))
        .min(MAX_WORKERS)
        .min(items.len().max(1));
    let next = AtomicUsize::new(0);
    let mut out: Vec<Option<R>> = (0..items.len()).map(|_| None).collect();
    std::thread::scope(|s| {
        let (tx, rx) = mpsc::channel::<(usize, R)>();
        for _ in 0..workers {
            let tx = tx.clone();
            let (next, f) = (&next, &f);
            s.spawn(move || {
                // background work leaves a decode place free for the covers on screen (007 E3)
                crate::cover::image::set_low_priority(true);
                loop {
                    if next.load(Ordering::Relaxed) >= items.len() || !control.wait_while_paused() {
                        break;
                    }
                    let i = next.fetch_add(1, Ordering::Relaxed);
                    if i >= items.len() {
                        break;
                    }
                    if tx.send((i, f(&items[i]))).is_err() {
                        break;
                    }
                }
                crate::cover::image::set_low_priority(false);
            });
        }
        drop(tx);
        let mut done = 0;
        loop {
            match rx.recv_timeout(Duration::from_millis(250)) {
                Ok((i, r)) => {
                    done += 1;
                    progress(done, Some((i, &r)));
                    out[i] = Some(r);
                }
                Err(mpsc::RecvTimeoutError::Timeout) => progress(done, None),
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
            }
        }
    });
    out
}

/// What a run read and what it found in the cache, per unit.
#[derive(Default)]
struct Usage {
    hashed: HashSet<usize>,
    fingerprinted: HashSet<usize>,
    scanned: HashSet<usize>,
    cached: HashSet<usize>,
}

/// What stage 1 found.
struct Exact {
    /// Groups of ≥ 2 units with the same bytes, in the order of their first book.
    groups: Vec<Vec<usize>>,
    /// Units whose books of the same size were not all compared to the end (after a cancel).
    left: HashSet<usize>,
}

/// Stage 1: units of the same size → partial hash → full hash. One size after the other to the
/// very end (design 018 E12), so a cancel leaves whole groups – never one from half a check.
fn exact(
    books: &[BookEntry],
    units: &[Unit],
    cache: &Mutex<DupCache>,
    control: &Control,
    progress: &Progress<'_>,
    usage: &mut Usage,
    errors: &mut Errors,
) -> Exact {
    let cancel = control.cancel_flag();
    let all: Vec<usize> = (0..units.len()).collect();
    let by_size = regroup(vec![all], |u| Some(units[u].size));
    let needs_full = |u: usize| units[u].size > 2 * PART;
    let total: usize = by_size.iter().map(Vec::len).sum();
    let path_of = |u: usize| Path::new(&books[units[u].primary].path);
    let known = |u: usize| -> Option<cache::Known> {
        let unit = &units[u];
        let key = unit.key.as_ref()?;
        lock(cache).get(&books[unit.primary].path, key).cloned()
    };
    let remember = |u: usize, f: &dyn Fn(&mut cache::Known)| {
        let unit = &units[u];
        if let Some(key) = &unit.key {
            lock(cache).update(&books[unit.primary].path, key, f);
        }
    };
    // weighed in bytes: comics of the same size are nearly always read to the end
    let work_of = |u: usize| -> u64 {
        match known(u) {
            Some(k) if k.partial.is_some() && (k.full.is_some() || !needs_full(u)) => 0,
            _ => units[u].size.max(1),
        }
    };
    let work: HashMap<usize, u64> = by_size.iter().flatten().map(|&u| (u, work_of(u))).collect();
    progress.begin(DupPhase::Hashing, total, work.values().sum());

    let mut out = Vec::new();
    // units that need no more reading
    let mut done = 0;
    for (n, size_group) in by_size.iter().enumerate() {
        let mut stopped = false;
        let mut settled: HashSet<usize> = HashSet::new();
        let mut settle = |u: usize, read: bool, done: &mut usize| {
            if settled.insert(u) {
                *done += 1;
                if read {
                    progress.worked(work[&u]);
                } else {
                    progress.spared(work[&u]);
                }
            }
        };
        // head + tail
        let mut read_now: HashSet<usize> = HashSet::new();
        let mut groups = regroup(vec![size_group.clone()], |u| {
            if stopped || !control.wait_while_paused() {
                stopped = true;
                return None;
            }
            let book = &books[units[u].primary];
            progress.send(DupPhase::Hashing, done, total, Some(&book.rel_path), false);
            if let Some(h) = known(u).and_then(|k| k.partial) {
                usage.cached.insert(u);
                return Some(h);
            }
            usage.hashed.insert(u);
            read_now.insert(u);
            match hash::partial_hash(path_of(u), units[u].size, cancel) {
                Ok(h) => {
                    remember(u, &|k| k.partial = Some(h));
                    Some(h)
                }
                Err(e) => {
                    errors.note(book, FsError::from_io(&e, path_of(u)).code, control);
                    None
                }
            }
        });
        if !(stopped || control.cancelled()) {
            // whoever is alone now, or was read whole already
            let open: HashSet<usize> = groups
                .iter()
                .flatten()
                .copied()
                .filter(|&u| needs_full(u))
                .collect();
            for &u in size_group.iter().filter(|u| !open.contains(u)) {
                settle(u, read_now.contains(&u), &mut done);
            }
            // the whole file where head + tail did not cover it
            groups = regroup(groups, |u| {
                if !needs_full(u) {
                    return Some([0u8; 32]); // the partial hash was the whole file
                }
                if stopped || !control.wait_while_paused() {
                    stopped = true;
                    return None;
                }
                let book = &books[units[u].primary];
                progress.send(DupPhase::Hashing, done, total, Some(&book.rel_path), false);
                if let Some(h) = known(u).and_then(|k| k.full) {
                    usage.cached.insert(u);
                    settle(u, false, &mut done);
                    return Some(h);
                }
                usage.hashed.insert(u);
                let read = hash::full_hash(path_of(u), cancel);
                settle(u, true, &mut done);
                match read {
                    Ok(h) => {
                        remember(u, &|k| k.full = Some(h));
                        Some(h)
                    }
                    Err(e) => {
                        errors.note(book, FsError::from_io(&e, path_of(u)).code, control);
                        None
                    }
                }
            });
        }
        if stopped || control.cancelled() {
            return Exact {
                groups: out,
                left: by_size[n..].iter().flatten().copied().collect(),
            };
        }
        out.append(&mut groups);
    }
    progress.send(DupPhase::Hashing, done, total, None, true);
    Exact {
        groups: out,
        left: HashSet::new(),
    }
}

/// The fingerprint of a unit: from the cache or read now. A panic in a decoder or the archive
/// code of a hostile book is an error for that book only (review 042 #5).
fn fingerprint_cached(
    path: &str,
    key: Option<&cache::Key>,
    cache: &Mutex<DupCache>,
    control: &Control,
) -> (Result<Outcome, FsErrorCode>, bool) {
    if let Some(key) = key
        && let Some(fp) = lock(cache).get(path, key).and_then(|k| k.fp.clone())
    {
        let outcome = match fp {
            CachedFp::Read(o) => Ok(o),
            CachedFp::Failed(code) => Err(code),
        };
        return (outcome, true);
    }
    let read = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        fingerprint::fingerprint(Path::new(path), Some(control.cancel_flag()))
    }))
    .unwrap_or_else(|_| {
        Err(FsError::new(
            FsErrorCode::ArchiveError,
            "the book cannot be read (failure while reading it)",
            None,
        ))
    })
    .map_err(|e| e.code);
    // what a cancel cut short says nothing about the book
    if let Some(key) = key
        && !control.cancelled()
    {
        let entry = match &read {
            Ok(o) => Some(CachedFp::Read(o.clone())),
            Err(code) if cache::remembered(*code) => Some(CachedFp::Failed(*code)),
            Err(_) => None,
        };
        if let Some(entry) = entry {
            lock(cache).update(path, key, |k| k.fp = Some(entry));
        }
    }
    (read, false)
}

/// All pages of a unit: from the cache or read now (as [`fingerprint_cached`]).
fn pages_cached(
    path: &str,
    key: Option<&cache::Key>,
    cache: &Mutex<DupCache>,
    control: &Control,
) -> (Result<PageSeq, FsErrorCode>, bool) {
    if let Some(key) = key
        && let Some(seq) = lock(cache).get(path, key).and_then(|k| k.seq.clone())
    {
        let known = match seq {
            CachedSeq::Read(s) => Ok(s),
            CachedSeq::Failed(code) => Err(code),
        };
        return (known, true);
    }
    let read = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        pages::read(Path::new(path), Some(control.cancel_flag()))
    }))
    .map_or(Err(FsErrorCode::ArchiveError), |r| r.map_err(|e| e.code));
    if let Some(key) = key
        && !control.cancelled()
    {
        let entry = match &read {
            Ok(s) => Some(CachedSeq::Read(s.clone())),
            Err(code) if cache::remembered(*code) => Some(CachedSeq::Failed(*code)),
            Err(_) => None,
        };
        if let Some(entry) = entry {
            lock(cache).update(path, key, |k| k.seq = Some(entry));
        }
    }
    (read, false)
}

fn fold(text: &str) -> String {
    text.trim().nfc().collect::<String>().to_lowercase()
}

fn number_key(text: &str) -> String {
    let t = fold(text);
    let stripped = t.trim_start_matches('0');
    // `0`, `007`, `0.5`: one zero stays in front of nothing or a point
    if stripped.is_empty() || !stripped.starts_with(|c: char| c.is_ascii_digit()) {
        format!("0{stripped}")
    } else {
        stripped.to_owned()
    }
}

/// E7: both books name series **and** number, and one of them differs – other volumes of a
/// series (or other series): never similar, never the same by name.
pub fn veto(a: Option<&BookMeta>, b: Option<&BookMeta>) -> bool {
    let (Some(a), Some(b)) = (a, b) else {
        return false;
    };
    let (Some(sa), Some(na), Some(sb), Some(nb)) = (&a.series, &a.number, &b.series, &b.number)
    else {
        return false;
    };
    fold(sa) != fold(sb) || number_key(na) != number_key(nb)
}

/// A member of a group while it is put together.
struct Member {
    unit: usize,
    relation: Relation,
    /// Its cluster of stage 2 and the distance to the centre.
    look: Option<(usize, u32)>,
}

/// How two books of a group that came together by their pages belong together: `None` = they
/// begin alike and were not compared any further.
fn relation_by_pages(verdict: Option<Verdict>) -> Relation {
    match verdict {
        Some(Verdict::Same) => Relation::Scan,
        None => Relation::Similar,
        Some(Verdict::Contained) => Relation::Contained,
        // the first pages are the same, the others are not: no copy
        Some(Verdict::Partial | Verdict::Different) => Relation::Partial,
    }
}

/// Books of a group whose pairs are told – with more the event would only be large.
const MAX_TOLD: usize = 64;

/// The keys a book is a candidate by (design 018 E2).
fn loose_keys(book: &BookEntry) -> Vec<String> {
    let mut out: Vec<String> = name_key::loose_key(&book.name).into_iter().collect();
    if let Some(meta) = book.meta.as_deref()
        && let (Some(series), Some(number)) = (&meta.series, &meta.number)
    {
        // no name has a line break: never equal to a key from one
        out.push(format!("{}\n{}", fold(series), number_key(number)));
    }
    out
}

/// Finds the duplicates among `books` (one category, in scan order). Progress goes to `sink`
/// – the end of the run is told by the caller. Blocks; pause and cancel through `control`.
pub fn find(
    books: &[BookEntry],
    options: &DupOptions,
    cache: &Mutex<DupCache>,
    control: &Control,
    sink: &(dyn Fn(DupEvent) + Sync),
) -> Found {
    let progress = Progress::new(control, options.phases(), sink);
    let over = AtomicBool::new(false);
    std::thread::scope(|scope| {
        scope.spawn(|| progress.watch(&over));
        // also when the search panics: the watcher must end, or the scope never does
        struct Over<'a>(&'a AtomicBool);
        impl Drop for Over<'_> {
            fn drop(&mut self) {
                self.0.store(true, Ordering::SeqCst);
            }
        }
        let _over = Over(&over);
        search(books, options, cache, control, &progress)
    })
}

fn search(
    books: &[BookEntry],
    options: &DupOptions,
    cache: &Mutex<DupCache>,
    control: &Control,
    progress: &Progress<'_>,
) -> Found {
    let mut stats = DupStats {
        truncated: books.len() > MAX_BOOKS,
        ..DupStats::default()
    };
    let books = &books[..books.len().min(MAX_BOOKS)];
    stats.books = books.len();
    let mut errors = Errors::default();
    let mut usage = Usage::default();
    let meta_of = |unit: &Unit| books[unit.primary].meta.as_deref();
    // never one group by their pages (E7): ComicInfo names other volumes, or the names differ
    // only in a number – the first pages of two volumes can be the same (review 010 #1)
    let apart = |a: &Unit, b: &Unit| {
        veto(meta_of(a), meta_of(b))
            || name_key::other_volume(&books[a.primary].name, &books[b.primary].name)
    };

    progress.begin(DupPhase::Listing, books.len(), 0);
    let Some(units) = make_units(books, control, progress, &mut errors) else {
        stats.left = DupLeft {
            hashing: books.len(),
            fingerprinting: if options.similar || options.scan {
                books.len()
            } else {
                0
            },
            scanning: (!options.scan).then_some(0),
        };
        return Found {
            groups: Vec::new(),
            stats,
            error_list: errors.list,
            cancelled: true,
        };
    };
    let Exact {
        groups: exact_groups,
        left: unhashed,
    } = exact(
        books,
        &units,
        cache,
        control,
        progress,
        &mut usage,
        &mut errors,
    );
    stats.left.hashing = unhashed.len();
    // a stage that stopped: the later ones do not begin
    let mut stopped = control.cancelled();
    // units every chosen stage has dealt with – only those are suggested by their name
    let mut looked: Vec<bool> = (0..units.len()).map(|u| !unhashed.contains(&u)).collect();
    // unit → its exact group
    let mut exact_of: HashMap<usize, usize> = HashMap::new();
    for (g, group) in exact_groups.iter().enumerate() {
        for &u in group {
            exact_of.insert(u, g);
        }
    }

    // stage 2: one fingerprint per unit, of an exact group only its first unit
    let mut fps: HashMap<usize, Fp> = HashMap::new();
    let mut containers: HashMap<usize, ContainerKind> = HashMap::new();
    let mut unreadable: HashSet<usize> = HashSet::new();
    let mut fingerprints: Vec<(usize, Fp)> = Vec::new();
    // … whose title page also names the candidates of the scan stage
    let list: Vec<usize> = if options.similar || options.scan {
        let list: Vec<usize> = (0..units.len())
            .filter(|u| exact_of.get(u).is_none_or(|&g| exact_groups[g][0] == *u))
            .collect();
        let results = if stopped {
            list.iter().map(|_| None).collect()
        } else {
            let unread = |u: &&usize| {
                let unit = &units[**u];
                !unit.key.as_ref().is_some_and(|key| {
                    lock(cache)
                        .get(&books[unit.primary].path, key)
                        .is_some_and(|k| k.fp.is_some())
                })
            };
            // four pages each, whatever the size of the book
            let work = list.iter().filter(unread).count() as u64;
            progress.begin(DupPhase::Fingerprinting, list.len(), work);
            parallel_map(
                &list,
                control,
                |&u| {
                    let unit = &units[u];
                    fingerprint_cached(&books[unit.primary].path, unit.key.as_ref(), cache, control)
                },
                &mut |done, finished| {
                    if let Some((_, (_, from_cache))) = finished {
                        progress.worked(u64::from(!from_cache));
                    }
                    let current =
                        finished.map(|(i, _)| books[units[list[i]].primary].rel_path.as_str());
                    progress.send(DupPhase::Fingerprinting, done, list.len(), current, false);
                },
            )
        };
        stopped = control.cancelled();
        let mut items: Vec<(usize, Fp)> = Vec::new();
        for (&u, result) in list.iter().zip(results) {
            // not begun, or cut short by the cancel: nothing is known about this book
            let cut = |r: &(Result<Outcome, FsErrorCode>, bool)| stopped && r.0.is_err() && !r.1;
            let Some((outcome, from_cache)) = result.filter(|r| !cut(r)) else {
                stats.left.fingerprinting += 1;
                looked[u] = false;
                continue;
            };
            if from_cache {
                usage.cached.insert(u);
            } else {
                usage.fingerprinted.insert(u);
            }
            match outcome {
                Ok(Outcome::Fp(fp)) => {
                    containers.insert(u, fp.container);
                    items.push((u, fp));
                }
                Ok(Outcome::Flat(container)) => {
                    containers.insert(u, container);
                    stats.not_comparable += 1;
                }
                Err(code) => {
                    unreadable.insert(u);
                    errors.note(&books[units[u].primary], code, control);
                }
            }
        }
        fps = items.iter().cloned().collect();
        fingerprints = items;
        list
    } else {
        Vec::new()
    };
    // stage 3 (design 018 A): candidates are read whole and compared page by page
    let mut seqs: HashMap<usize, PageSeq> = HashMap::new();
    let mut candidate_pairs: Vec<(usize, usize)> = Vec::new();
    if options.scan {
        let hints: Vec<Hint> = list
            .iter()
            .map(|u| {
                if unreadable.contains(u) {
                    return Hint::default();
                }
                Hint {
                    title: fps.get(u).and_then(|f| f.hashes.first().copied()),
                    keys: loose_keys(&books[units[*u].primary]),
                }
            })
            .collect();
        candidate_pairs = candidates::pairs(&hints, &|a, b| {
            veto(meta_of(&units[list[a]]), meta_of(&units[list[b]]))
        })
        .into_iter()
        .map(|(a, b)| (list[a], list[b]))
        .collect();
        let short = |u: usize| {
            fps.get(&u)
                .is_some_and(|f| (f.pages as usize) < align::MIN_PAGES)
        };
        let mut to_read: Vec<usize> = Vec::new();
        let mut seen: HashSet<usize> = HashSet::new();
        let mut incomparable: HashSet<usize> = HashSet::new();
        for &(a, b) in &candidate_pairs {
            incomparable.extend([a, b].into_iter().filter(|&u| short(u)));
            if !short(a) && !short(b) {
                to_read.extend([a, b].into_iter().filter(|&u| seen.insert(u)));
            }
        }
        // in the order of the books – neighbours on the disk
        to_read.sort_unstable();
        if stopped {
            let all_known = unhashed.is_empty() && stats.left.fingerprinting == 0;
            if !(all_known && to_read.is_empty()) {
                stats.left.scanning = None;
            }
            for &u in &to_read {
                looked[u] = false;
            }
        } else {
            // the whole file is read: weighed in bytes
            let unread = |u: usize| {
                let unit = &units[u];
                !unit.key.as_ref().is_some_and(|key| {
                    lock(cache)
                        .get(&books[unit.primary].path, key)
                        .is_some_and(|k| k.seq.is_some())
                })
            };
            let work = to_read
                .iter()
                .filter(|&&u| unread(u))
                .map(|&u| units[u].size)
                .sum();
            progress.begin(DupPhase::Scanning, to_read.len(), work);
            let results = parallel_map(
                &to_read,
                control,
                |&u| {
                    let unit = &units[u];
                    pages_cached(&books[unit.primary].path, unit.key.as_ref(), cache, control)
                },
                &mut |done, finished| {
                    let current = finished.map(|(i, (_, from_cache))| {
                        let unit = &units[to_read[i]];
                        if !from_cache {
                            progress.worked(unit.size);
                        }
                        books[unit.primary].rel_path.as_str()
                    });
                    progress.send(DupPhase::Scanning, done, to_read.len(), current, false);
                },
            );
            stopped = control.cancelled();
            let mut left = 0;
            for (&u, result) in to_read.iter().zip(results) {
                let cut =
                    |r: &(Result<PageSeq, FsErrorCode>, bool)| stopped && r.0.is_err() && !r.1;
                let Some((read, from_cache)) = result.filter(|r| !cut(r)) else {
                    left += 1;
                    looked[u] = false;
                    continue;
                };
                if from_cache {
                    usage.cached.insert(u);
                } else {
                    usage.scanned.insert(u);
                }
                match read {
                    Ok(seq) => {
                        seqs.insert(u, seq);
                    }
                    Err(_) => {
                        incomparable.insert(u);
                    }
                }
            }
            stats.left.scanning = Some(left);
        }
        stats.scan_not_comparable = incomparable.len();
    }

    progress.begin(DupPhase::Grouping, 0, 0);
    // stage 2: which books begin with the same pages
    let mut looks: Vec<Vec<(usize, u32)>> = Vec::new();
    if options.similar {
        let found = phash::cluster(
            &fingerprints,
            // who becomes a centre first: the largest title page, then the largest file
            |a, b| {
                let pixels = |f: &Fp| u64::from(f.width) * u64::from(f.height);
                pixels(&b.1)
                    .cmp(&pixels(&a.1))
                    .then(units[b.0].size.cmp(&units[a.0].size))
                    .then(a.0.cmp(&b.0))
            },
            |a, b| {
                if apart(&units[a.0], &units[b.0]) {
                    None
                } else {
                    fingerprint::distance(&a.1, &b.1)
                }
            },
            options.threshold(),
            // the distance is the largest page distance: ≥ the title page's (never flat)
            Some(&|it: &(usize, Fp)| it.1.hashes.first().copied().unwrap_or(0)),
            // quick, and what was read is worth its groups – also after a cancel
            &|| false,
        );
        looks = found
            .into_iter()
            .map(|look| {
                look.into_iter()
                    .map(|(i, d)| (fingerprints[i].0, d))
                    .collect()
            })
            .collect();
    }
    let vetoed = |a: usize, b: usize| veto(meta_of(&units[a]), meta_of(&units[b]));
    let other_volume = |a: usize, b: usize| {
        name_key::other_volume(&books[units[a].primary].name, &books[units[b].primary].name)
    };
    let judge = Judge::new(&seqs, &vetoed, &other_volume);
    let mut judged: Vec<(usize, usize, std::rc::Rc<grouping::Judged>)> = candidate_pairs
        .iter()
        .filter_map(|&(a, b)| judge.of(a, b).map(|j| (a, b, j)))
        .collect();
    // the surest first
    let lower = |j: &grouping::Judged| {
        let (a, b) = j.alignment.cover();
        a.min(b)
    };
    judged.sort_by(|x, y| {
        lower(&y.2)
            .total_cmp(&lower(&x.2))
            .then((x.0, x.1).cmp(&(y.0, y.1)))
    });
    let same: Vec<(usize, usize)> = judged
        .iter()
        .filter(|(_, _, j)| j.verdict == Verdict::Same)
        .map(|&(a, b, _)| (a, b))
        .collect();
    let merged = grouping::merge(&same, &looks, &judge, &|a, b| apart(&units[a], &units[b]));
    let mut look_of: HashMap<usize, (usize, u32)> = HashMap::new();
    for (n, look) in looks.iter().enumerate() {
        for &(u, d) in look {
            look_of.insert(u, (n, d));
        }
    }

    // one group per book (E5): the groups take in all books with the bytes of a member …
    let mut groups: Vec<Vec<Member>> = Vec::new();
    let mut group_of: HashMap<usize, usize> = HashMap::new();
    let with_twins = |u: usize, relation: Relation| -> Vec<Member> {
        let look = look_of.get(&u).copied();
        let member = |unit: usize, relation: Relation| Member {
            unit,
            relation,
            look,
        };
        match exact_of.get(&u) {
            Some(&e) => exact_groups[e]
                .iter()
                .map(|&twin| member(twin, Relation::Identical))
                .collect(),
            None => vec![member(u, relation)],
        }
    };
    for reps in &merged {
        let mut members = Vec::new();
        for &u in reps {
            // the strongest to any other book of the group
            let relation = reps
                .iter()
                .filter(|&&v| v != u)
                .map(|&v| relation_by_pages(judge.verdict(u, v)))
                .min()
                .unwrap_or(Relation::Similar);
            members.extend(with_twins(u, relation));
        }
        group_of.extend(members.iter().map(|m| (m.unit, groups.len())));
        groups.push(members);
    }
    // … the other exact groups stand for themselves
    for group in &exact_groups {
        if !group_of.contains_key(&group[0]) {
            group_of.extend(group.iter().map(|&u| (u, groups.len())));
            groups.push(with_twins(group[0], Relation::Identical));
        }
    }

    // stage 4: single books join a group by name, or each other
    let representative = |u: usize| exact_of.get(&u).map_or(u, |&g| exact_groups[g][0]);
    // one in the other, or in part: shown as that, never offered as a copy
    let weak = |a: usize, b: usize| {
        matches!(
            judge.verdict(a, b),
            Some(Verdict::Contained | Verdict::Partial)
        )
    };
    if options.name {
        let key_of: Vec<Option<String>> = units
            .iter()
            .map(|u| name_key::name_key(&books[u.primary].name))
            .collect();
        let mut groups_of_key: HashMap<&str, Vec<usize>> = HashMap::new();
        for (g, members) in groups.iter().enumerate() {
            for m in members {
                if let Some(k) = &key_of[m.unit] {
                    let list = groups_of_key.entry(k.as_str()).or_default();
                    if !list.contains(&g) {
                        list.push(g);
                    }
                }
            }
        }
        let fits = |members: &[Member], u: usize| {
            members
                .iter()
                .all(|m| !vetoed(m.unit, u) && !weak(representative(m.unit), u))
        };
        // the same key among the singles, no vetoed pair in one group
        let mut singles: HashMap<&str, Vec<Vec<Member>>> = HashMap::new();
        let mut single_keys: Vec<&str> = Vec::new();
        for (u, key) in key_of.iter().enumerate() {
            if group_of.contains_key(&u) || !looked[u] {
                continue;
            }
            let Some(k) = key.as_deref() else {
                continue;
            };
            let member = Member {
                unit: u,
                relation: Relation::Name,
                look: None,
            };
            let joined = groups_of_key
                .get(k)
                .into_iter()
                .flatten()
                .copied()
                .find(|&g| fits(&groups[g], u));
            if let Some(g) = joined {
                groups[g].push(member);
                group_of.insert(u, g);
                continue;
            }
            let buckets = singles.entry(k).or_insert_with(|| {
                single_keys.push(k);
                Vec::new()
            });
            match buckets.iter_mut().find(|b| fits(b, u)) {
                Some(bucket) => bucket.push(member),
                None => buckets.push(vec![member]),
            }
        }
        for k in single_keys {
            for bucket in singles.remove(k).unwrap_or_default() {
                if bucket.len() > 1 {
                    groups.push(bucket);
                }
            }
        }
    }

    // last: a book in a complete edition, or partly the same – only books without a group join,
    // and only a book that is a real member (or the longer book the group was made around)
    judged.sort_by_key(|(_, _, j)| j.verdict != Verdict::Contained);
    let mut around: HashMap<usize, usize> = HashMap::new();
    for (a, b, j) in &judged {
        let relation = match j.verdict {
            Verdict::Contained => Relation::Contained,
            Verdict::Partial => Relation::Partial,
            Verdict::Same | Verdict::Different => continue,
        };
        let anchor = |u: usize| {
            let g = *group_of.get(&u)?;
            let real = groups[g]
                .iter()
                .any(|m| m.unit == u && m.relation <= Relation::Similar);
            (real || around.get(&g) == Some(&u)).then_some(g)
        };
        let free = |u: usize| !group_of.contains_key(&u);
        let (joins, group) = match (free(*a), free(*b)) {
            (true, true) => {
                let g = groups.len();
                let (long, short) = if j.alignment.len_b > j.alignment.len_a {
                    (*b, *a)
                } else {
                    (*a, *b)
                };
                groups.push(with_twins(long, relation));
                group_of.insert(long, g);
                around.insert(g, long);
                (short, Some(g))
            }
            (true, false) => (*a, anchor(*b)),
            (false, true) => (*b, anchor(*a)),
            (false, false) => continue,
        };
        if let Some(g) = group {
            groups[g].extend(with_twins(joins, relation));
            group_of.insert(joins, g);
        }
    }

    // the result: groups in the order of their first book, books in list order
    for members in &mut groups {
        members.sort_by_key(|m| units[m.unit].primary);
    }
    groups.sort_by_key(|members| units[members[0].unit].primary);
    let mut out = Vec::with_capacity(groups.len());
    for members in groups {
        // the books by their bytes, in order; the numbers of the exact groups and the looks
        let mut reps: Vec<usize> = Vec::new();
        let mut exact_number: HashMap<usize, u32> = HashMap::new();
        let mut look_size: HashMap<usize, usize> = HashMap::new();
        for m in &members {
            let rep = representative(m.unit);
            if reps.contains(&rep) {
                continue;
            }
            reps.push(rep);
            if let Some(&g) = exact_of.get(&rep) {
                let next = exact_number.len() as u32 + 1;
                exact_number.insert(g, next);
            }
            if let Some((look, _)) = m.look {
                *look_size.entry(look).or_default() += 1;
            }
        }
        let weakest = members.iter().map(|m| m.relation).max();
        let kind = if reps.len() == 1 {
            Relation::Identical
        } else if let Some(r) = weakest.filter(|r| *r > Relation::Similar) {
            r
        } else {
            // what holds between any two of them
            reps.iter()
                .enumerate()
                .flat_map(|(i, &a)| reps[i + 1..].iter().map(move |&b| (a, b)))
                .map(|(a, b)| relation_by_pages(judge.verdict(a, b)))
                .max()
                .unwrap_or(Relation::Similar)
        };
        let mut pairs = Vec::new();
        if reps.len() <= MAX_TOLD {
            for (i, &a) in reps.iter().enumerate() {
                for &b in &reps[i + 1..] {
                    // the units are in the order of the books: `a` is the first of the alignment
                    if let Some(j) = judge.of(a, b) {
                        let (cover_a, cover_b) = j.alignment.cover();
                        pairs.push(DupPair {
                            a: books[units[a].primary].id.clone(),
                            b: books[units[b].primary].id.clone(),
                            verdict: j.verdict,
                            cover_a,
                            cover_b,
                            gaps: j.alignment.gaps.clone(),
                        });
                    }
                }
            }
        }
        let mut look_number: HashMap<usize, u32> = HashMap::new();
        let mut list = Vec::new();
        for m in &members {
            let unit = &units[m.unit];
            let rep = representative(m.unit);
            let fp = fps.get(&rep);
            let seq = seqs.get(&rep);
            let exact = exact_of
                .get(&rep)
                .and_then(|g| exact_number.get(g))
                .copied();
            // alone in its look: that says nothing within the group
            let look = m.look.filter(|(l, _)| look_size.get(l) > Some(&1));
            let number = look.map(|(l, _)| {
                let next = look_number.len() as u32 + 1;
                *look_number.entry(l).or_insert(next)
            });
            // by content; books of a group the fingerprint did not open are sniffed now
            // (not after a cancel: thousands of files on a NAS are minutes)
            let container = containers.get(&rep).copied().or_else(|| {
                if stopped || control.cancelled() {
                    return None;
                }
                crate::book::detect(Path::new(&books[unit.primary].path))
                    .ok()
                    .map(ContainerKind::from)
            });
            let primary_id = books[unit.primary].id.clone();
            for (n, &b) in std::iter::once(&unit.primary)
                .chain(unit.aliases.iter())
                .enumerate()
            {
                list.push(DupMember {
                    book_id: books[b].id.clone(),
                    relation: m.relation,
                    exact,
                    same_as: (n > 0).then(|| primary_id.clone()),
                    links: (unit.links > 1).then_some(unit.links),
                    container,
                    pages: fp
                        .map(|f| f.pages)
                        .or_else(|| seq.map(|s| s.pages.len() as u32)),
                    width: fp.map(|f| f.width),
                    height: fp.map(|f| f.height),
                    distance: look.map(|(_, d)| d),
                    look: number,
                    median_width: seq.map(|s| s.width),
                    median_height: seq.map(|s| s.height),
                    broken: seq.map(PageSeq::broken).filter(|&n| n > 0),
                    open: options.scan && stopped && seq.is_none(),
                });
            }
        }
        out.push(DupGroup {
            id: out.len() as u32 + 1,
            kind,
            members: list,
            pairs,
        });
    }
    stats.hashed = usage.hashed.len();
    stats.fingerprinted = usage.fingerprinted.len();
    stats.scanned = usage.scanned.len();
    stats.from_cache = usage
        .cached
        .iter()
        .filter(|u| {
            ![&usage.hashed, &usage.fingerprinted, &usage.scanned]
                .iter()
                .any(|read| read.contains(u))
        })
        .count();
    let stats_left = stats.left != DupLeft::default();
    Found {
        groups: out,
        stats,
        error_list: errors.list,
        // a cancel that came after the last book left nothing out
        cancelled: stats_left,
    }
}

#[cfg(test)]
pub(crate) mod tests;
