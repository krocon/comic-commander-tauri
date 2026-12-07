//! Finding the duplicates of one category (design 010 E4): the books of the scan cache (else a
//! fresh walk, as the thumbnail job), the search of [`crate::duplicates`], the cache file read
//! before and written after – also after a cancel, so nothing that was read is read again.
//! Events: progress at most ten times a second, then `Done` with the groups.

use super::Control;
use crate::duplicates::cache::DupCache;
use crate::duplicates::model::{DupEvent, DupOptions, DupPhase};
use crate::error::FsError;
use std::collections::HashSet;
use std::path::Path;
use std::sync::Mutex;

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
}

/// Runs the job (blocking); every event goes to `sink`. `allowed` says which books may be read
/// – a link out of the library is no book of it (review 016 #1).
pub fn run(
    target: &Target,
    cache_dir: &Path,
    options: &DupOptions,
    allowed: &(dyn Fn(&Path) -> bool + Sync),
    control: &Control,
    sink: &(dyn Fn(DupEvent) + Sync),
) {
    sink(DupEvent::Progress {
        phase: DupPhase::Listing,
        done: 0,
        total: 0,
        current_file: None,
        elapsed_ms: 0,
        paused: false,
    });
    let mut books = match super::books_of(cache_dir, &target.base_dir, &target.extensions, control)
    {
        Ok(books) => books,
        Err(_) if control.cancelled() => Vec::new(),
        Err(e) => {
            // the code says enough – no folder of the user in an event (review 007 #5)
            return sink(DupEvent::Failed {
                error: FsError::new(e.code, "the category cannot be read", None),
            });
        }
    };
    // from an older cache or the walk above
    books.retain(|b| allowed(Path::new(&b.path)));
    crate::scan::sort_books(&mut books);
    let cache = Mutex::new(DupCache::load(cache_dir, &target.category_id));
    let found = crate::duplicates::find(&books, options, &cache, control, sink);
    let cache = cache.into_inner().unwrap_or_else(|e| e.into_inner());
    let listed: HashSet<&str> = books.iter().map(|b| b.path.as_str()).collect();
    let live: HashSet<&str> = target.live_categories.iter().map(String::as_str).collect();
    // a cache that cannot be written costs the next run time, nothing else
    let _ = cache.save(cache_dir, &target.category_id, &listed, &live);
    sink(DupEvent::Done {
        groups: found.groups,
        stats: found.stats,
        cancelled: found.cancelled,
        error_list: found.error_list,
    });
}

#[cfg(test)]
mod tests;
