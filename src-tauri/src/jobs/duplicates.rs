//! Finding the duplicates of one category (design 010 E4): the books of the scan cache (else a
//! fresh walk, as the thumbnail job), the search of [`crate::duplicates`], the cache read
//! before and written after – also after a cancel, so nothing that was read is read again, and
//! every few minutes while it runs ([`SaveClock`], design 018 D.5): a container that dies in the
//! middle of a night costs minutes, not the night.
//! Events: progress at most ten times a second, then `Done` with the groups.

use super::Control;
use crate::duplicates::Covers;
use crate::duplicates::cache::DupCache;
use crate::duplicates::cache::store::{self, Limits, Store};
use crate::duplicates::model::{DupEvent, DupOptions, DupPhase};
use crate::error::FsError;
use crate::model::BookEntry;
use std::collections::HashSet;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, MutexGuard};
use std::time::Duration;

pub use crate::duplicates::model::Sink;

pub const KIND: &str = "duplicates";

/// The category to search.
#[derive(Debug, Clone)]
pub struct Target {
    pub category_id: String,
    pub base_dir: String,
    pub extensions: Vec<String>,
    /// The ids of all categories there are: the cache of the others is carried along, what
    /// belongs to none any more is dropped.
    pub live_categories: Vec<String>,
    /// Only these books (ids) – the open folder or series (design 018 E8). `None`: all.
    pub only: Option<HashSet<String>>,
}

/// The cache is written after so much working time.
pub const SAVE_EVERY: Duration = Duration::from_secs(180);

/// When the cache is written while the search runs: after every `every` of working time and
/// once when it is paused (whoever pauses may switch the machine off). Pure.
#[derive(Debug)]
pub struct SaveClock {
    every: Duration,
    last: Duration,
    paused: bool,
}

impl SaveClock {
    pub fn new(every: Duration) -> Self {
        Self {
            every,
            last: Duration::ZERO,
            paused: false,
        }
    }

    /// `elapsed`: working time so far.
    pub fn due(&mut self, elapsed: Duration, paused: bool) -> bool {
        let just_paused = paused && !self.paused;
        self.paused = paused;
        if just_paused || elapsed.saturating_sub(self.last) >= self.every {
            self.last = elapsed;
            return true;
        }
        false
    }
}

/// Runs the job (blocking); every event goes to `sink`. `allowed` says which books may be read
/// – a link out of the library is no book of it (review 016 #1). `covers`: the covers the app has
/// made already.
pub fn run(
    target: &Target,
    cache_dir: &Path,
    options: &DupOptions,
    allowed: &(dyn Fn(&Path) -> bool + Sync),
    covers: Covers<'_>,
    control: &Control,
    sink: &(dyn Fn(DupEvent) + Sync),
) {
    run_saving(
        target, cache_dir, options, allowed, covers, control, SAVE_EVERY, sink,
    );
}

/// Ends the thread that watches – also when the work panics, or the scope never ends.
struct Over<'a>(&'a AtomicBool);
impl Drop for Over<'_> {
    fn drop(&mut self) {
        self.0.store(true, Ordering::SeqCst);
    }
}

/// How often the time is told before the first book is counted.
const TICK: Duration = Duration::from_millis(500);

struct Prepared {
    books: Vec<BookEntry>,
    /// The whole category: the cache keeps what it knows of the others.
    listed_paths: Vec<String>,
    cache: Mutex<DupCache>,
    store: Store,
}

fn lock(cache: &Mutex<DupCache>) -> MutexGuard<'_, DupCache> {
    cache
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

fn prepare(
    target: &Target,
    cache_dir: &Path,
    allowed: &(dyn Fn(&Path) -> bool + Sync),
    control: &Control,
) -> Result<Prepared, FsError> {
    let mut books = match super::books_of(cache_dir, &target.base_dir, &target.extensions, control)
    {
        Ok(books) => books,
        Err(_) if control.cancelled() => Vec::new(),
        Err(e) => return Err(e),
    };
    crate::scan::sort_books(&mut books);
    let listed_paths = books.iter().map(|b| b.path.clone()).collect();
    if let Some(only) = &target.only {
        books.retain(|b| only.contains(&b.id));
    }
    // the list may come from an older cache. After the choice: on a network share the guard costs
    // time for every book. After a cancel nothing is read any more, so nothing is asked either.
    books.retain(|b| !control.wait_while_paused() || allowed(Path::new(&b.path)));
    let live = target.live_categories.iter().map(String::as_str).collect();
    let (cache, store) = store::load(cache_dir, &target.category_id, &live, Limits::default());
    Ok(Prepared {
        books,
        listed_paths,
        cache: Mutex::new(cache),
        store,
    })
}

#[allow(clippy::too_many_arguments)]
fn run_saving(
    target: &Target,
    cache_dir: &Path,
    options: &DupOptions,
    allowed: &(dyn Fn(&Path) -> bool + Sync),
    covers: Covers<'_>,
    control: &Control,
    save_every: Duration,
    sink: &(dyn Fn(DupEvent) + Sync),
) {
    let started = || {
        sink(DupEvent::Progress {
            phase: DupPhase::Listing,
            done: 0,
            total: 0,
            current_file: None,
            elapsed_ms: control.elapsed().as_millis() as u64,
            paused: control.paused(),
            phase_no: 1,
            phases: options.phases().len(),
            remaining_ms: None,
        });
    };
    started();
    // reading the list, the guard and the cache take a while with many books: the clock goes on
    let ready = AtomicBool::new(false);
    let prepared = std::thread::scope(|scope| {
        scope.spawn(|| {
            let mut told = std::time::Instant::now();
            while !ready.load(Ordering::SeqCst) {
                if told.elapsed() >= TICK {
                    started();
                    told = std::time::Instant::now();
                }
                std::thread::sleep(Duration::from_millis(20));
            }
        });
        let _ready = Over(&ready);
        prepare(target, cache_dir, allowed, control)
    });
    let Prepared {
        books,
        listed_paths,
        cache,
        mut store,
    } = match prepared {
        Ok(p) => p,
        Err(e) => {
            // the code says enough – no folder of the user in an event (review 007 #5)
            return sink(DupEvent::Failed {
                error: FsError::new(e.code, "the category cannot be read", None),
            });
        }
    };
    let listed: HashSet<&str> = listed_paths.iter().map(String::as_str).collect();
    let live: HashSet<&str> = target.live_categories.iter().map(String::as_str).collect();
    let over = AtomicBool::new(false);
    let mut found = std::thread::scope(|scope| {
        scope.spawn(|| {
            let mut clock = SaveClock::new(save_every);
            while !over.load(Ordering::SeqCst) {
                if clock.due(control.elapsed(), control.paused()) {
                    let changed = lock(&cache).take_changed();
                    if store.append(&changed).is_err() {
                        lock(&cache).put_back(changed);
                    }
                }
                std::thread::sleep(Duration::from_millis(100));
            }
        });
        let _over = Over(&over);
        crate::duplicates::find_with(&books, options, &cache, covers, control, sink)
    });
    // a cache that cannot be written costs the next run time, nothing else – but it is said
    found.stats.cache_kept = store.finish(&mut lock(&cache), &listed, &live);
    sink(DupEvent::Done {
        groups: found.groups,
        stats: found.stats,
        cancelled: found.cancelled,
        elapsed_ms: control.elapsed().as_millis() as u64,
        error_list: found.error_list,
    });
}

#[cfg(test)]
mod tests;
