//! Removing duplicates (design 010 E9): job `dedupe`. The user decided which book of each group
//! stays; the copies go to the **trash** or into the **duplicates folder** (design 018 C) –
//! there is no deleting for good here. Their cover images go along ([`crate::duplicates::covers`]).
//!
//! The frontend names books only by id; the paths come from the registry of scanned books
//! (through `resolve`, with its guard against links out of the library). Right before a copy
//! is touched the job checks, **per copy**:
//! 1. both ids are listed books (else `unknown_book`), and the copy is not the book to keep;
//! 2. the book to keep exists, is a file and is unchanged (size + mtime as shown) – else the
//!    **whole group** is left alone;
//! 3. the copy is unchanged (size + mtime as shown) and is **not the same file** as the book to
//!    keep (hard link, a link to it, another mount – an identity that cannot be read counts as
//!    "the same": nothing is removed);
//! 4. the relation the search found still holds, checked anew without any cache:
//!    `identical` → the bytes are compared; `similar` → both fingerprints are read again and
//!    are within the threshold; `scan` → all pages of both are read again and aligned;
//!    `contained` and `partial` are never accepted; `name` → the name keys are equal; for `similar` and `name` the
//!    `ComicInfo.xml` of both must not name another series or number;
//! 5. the book to keep is still unchanged, and so is the copy → away with it ([`Away`]).
//!
//! Whatever fails a check stays where it is and is reported (`duplicate_changed`, `not_found`,
//! `unknown_book`, `trash_failed` …); the rest goes on. The book to keep is never touched, so a
//! group never loses its last book.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/jobs/dedupe.rs` (Design 042 E5,
//! Reviews 042 #1/#2/#8/#10) samt `jobs/expect.rs` (`changed`) und den Tests
//! `jobs/tests_dedupe.rs`. Umgestellt: Ids statt Pfade, nur Papierkorb (als übergebene
//! Funktion – der Kern kennt die Crate `trash` nicht), Prüfung je Beziehung (010 E5).

use super::{Control, REPORT_EVERY, Reporter};
use crate::comic_info;
use crate::duplicates::align::{self, Page, Verdict};
use crate::duplicates::fingerprint::{self, Fp, Outcome};
use crate::duplicates::grouping::verdict_of;
use crate::duplicates::model::{MAX_THRESHOLD, Relation};
use crate::duplicates::{hash, name_key, pages, veto};
use crate::error::{FsError, FsErrorCode};
use crate::platform::{FileStamp, file_stamp, modified_ms, possibly_same_file};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::io;
use std::path::{Path, PathBuf};

pub const KIND: &str = "dedupe";
/// Books one job may name (kept + removed).
pub const MAX_BOOKS: usize = crate::duplicates::MAX_BOOKS;
/// Longest id accepted (book ids have 16 characters).
const MAX_ID_LEN: usize = 64;

/// A book as the result showed it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shown {
    pub book_id: String,
    pub size: u64,
    /// Without a time a change cannot be seen: such a book is never removed, and nothing is
    /// removed against it.
    #[serde(default)]
    pub modified_ms: Option<i64>,
}

/// A copy to remove and how it belongs to the book that stays.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoveCopy {
    #[serde(flatten)]
    pub copy: Shown,
    pub relation: Relation,
    /// The book whose pages the search read instead of those of this copy (same size, beginning
    /// and end) – the script compares the two. The job needs it not: it reads every copy anew.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub twin: Option<Twin>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Twin {
    pub book_id: String,
    pub size: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DedupeGroup {
    /// The book that stays.
    pub keep: Shown,
    pub remove: Vec<RemoveCopy>,
}

impl DedupeGroup {
    /// Every book it names: the one that stays, the copies and those the search read for them.
    pub fn ids(&self) -> impl Iterator<Item = &str> {
        let copies = self.remove.iter().flat_map(|r| {
            let twin = r.twin.as_ref().map(|t| t.book_id.as_str());
            std::iter::once(r.copy.book_id.as_str()).chain(twin)
        });
        std::iter::once(self.keep.book_id.as_str()).chain(copies)
    }
}

/// A copy that was left where it is.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Skipped {
    pub book_id: String,
    pub code: FsErrorCode,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum DedupeEvent {
    #[serde(rename_all = "camelCase")]
    Progress {
        /// Copies dealt with (removed or left).
        done: usize,
        total: usize,
        bytes_freed: u64,
        paused: bool,
    },
    /// `removed`/`skipped`: book ids, in the order of the request.
    #[serde(rename_all = "camelCase")]
    Done {
        removed: Vec<String>,
        skipped: Vec<Skipped>,
        /// Cover images next to removed books that could not go along (a note, no error).
        covers_left: usize,
        cancelled: bool,
    },
    Failed {
        error: FsError,
    },
}

/// Where the events of a run go.
pub type Sink = std::sync::Arc<dyn Fn(DedupeEvent) + Send + Sync>;
/// Moves a file to the trash – or fails and leaves it. The desktop app passes
/// `platform::trash::move_to_trash`; the core itself cannot delete anything.
pub type Trash = std::sync::Arc<dyn Fn(&Path) -> Result<(), FsError> + Send + Sync>;

/// How a checked copy leaves its place (design 018 C): into the trash or into the duplicates
/// folder. This job never deletes for good.
pub struct Away<'a> {
    /// Takes the book away – or fails and leaves it.
    pub book: &'a (dyn Fn(&Path) -> Result<(), FsError> + Sync),
    /// Then its cover images; how many could not go.
    pub covers: &'a (dyn Fn(&Path) -> usize + Sync),
    /// What goes away is gone (design 021 E9): only the same bytes, or a scan the kept book
    /// lacks no page of.
    pub for_good: bool,
}

/// What a server moves (design 018 C.3): only copies with the same bytes and other scans that
/// all pages vouch for – never a name or the first pages.
pub fn only_certain(groups: &[DedupeGroup]) -> Result<(), FsError> {
    let certain = |r: &RemoveCopy| matches!(r.relation, Relation::Identical | Relation::Scan);
    if groups.iter().flat_map(|g| &g.remove).all(certain) {
        Ok(())
    } else {
        Err(refused("not a certain copy"))
    }
}

fn refused(message: &str) -> FsError {
    FsError::new(FsErrorCode::DuplicateChanged, message, None)
}

/// Checks a request without touching the file system: something to remove, not too much, only
/// relations that make a copy (never "contained" or "partial", design 018 C.1), every book named once – so no book is both kept and removed, in its group or across groups.
pub fn validate(groups: &[DedupeGroup]) -> Result<(), FsError> {
    if groups.iter().all(|g| g.remove.is_empty()) {
        return Err(refused("nothing to remove"));
    }
    let total: usize = groups.iter().map(|g| g.remove.len() + 1).sum();
    if total > MAX_BOOKS {
        return Err(refused("too many books"));
    }
    let copies = groups.iter().flat_map(|g| &g.remove);
    for r in copies {
        if matches!(r.relation, Relation::Contained | Relation::Partial) {
            return Err(refused("not a copy"));
        }
    }
    let mut seen: HashSet<&str> = HashSet::with_capacity(total);
    for g in groups {
        for id in std::iter::once(&g.keep.book_id).chain(g.remove.iter().map(|r| &r.copy.book_id)) {
            if id.is_empty() || id.len() > MAX_ID_LEN {
                return Err(refused("not a book id"));
            }
            if !seen.insert(id.as_str()) {
                return Err(refused("a book is named twice"));
            }
        }
    }
    Ok(())
}

/// Why a path is not (any more) the book the result showed – `Ok` if it still is.
pub(crate) fn as_shown(path: &Path, shown: &Shown) -> Result<(), FsErrorCode> {
    // links are followed, as the scan did when it listed the book
    let meta = std::fs::metadata(path).map_err(|e| FsError::from_io(&e, path).code)?;
    let unchanged = meta.is_file()
        && shown.modified_ms.is_some()
        && meta.len() == shown.size
        && modified_ms(&meta) == shown.modified_ms;
    if unchanged {
        Ok(())
    } else {
        Err(FsErrorCode::DuplicateChanged)
    }
}

/// `true` when `copy` must not be removed against `keep` because it may be the same file
/// (review 042 #1) – fail closed: without an identity on either side nothing is removed.
pub(crate) fn may_be_same_file(keep: Option<&FileStamp>, copy: Option<&FileStamp>) -> bool {
    match (keep, copy) {
        (Some(k), Some(c)) => possibly_same_file(k, c),
        _ => true,
    }
}

/// Why a copy stays: left with a code, or the run was cancelled.
enum Stop {
    Skip(FsErrorCode),
    Cancelled,
}

fn io_code(e: &io::Error, path: &Path) -> FsErrorCode {
    match e.kind() {
        // "not a regular file", "both names open the same file": not the copy that was shown
        io::ErrorKind::InvalidInput | io::ErrorKind::Other => FsErrorCode::DuplicateChanged,
        _ => FsError::from_io(e, path).code,
    }
}

/// The fingerprint of `path`, read now (never from the cache).
fn fresh_fp(path: &Path, control: &Control) -> Result<Fp, Stop> {
    let read = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        fingerprint::fingerprint(path, Some(control.cancel_flag()))
    }));
    if control.cancelled() {
        return Err(Stop::Cancelled);
    }
    match read {
        Ok(Ok(Outcome::Fp(fp))) => Ok(fp),
        // no fingerprint (flat title, broken, unreadable): its look cannot be vouched for
        _ => Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
    }
}

/// All pages of `path`, read now (never from the cache).
fn fresh_pages(path: &Path, control: &Control) -> Result<Vec<Page>, Stop> {
    let read = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        pages::read(path, Some(control.cancel_flag()))
    }));
    if control.cancelled() {
        return Err(Stop::Cancelled);
    }
    match read {
        Ok(Ok(seq)) => Ok(seq.pages),
        _ => Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
    }
}

/// What was read of the book to keep – once per group; before every step its state is checked.
#[derive(Default)]
struct KeepRead {
    fp: Option<Fp>,
    pages: Option<Vec<Page>>,
}

/// The names of the two files differ only in a number (see [`name_key::other_volume`]).
fn other_volume(keep: &Path, copy: &Path) -> bool {
    let name = |p: &Path| p.file_name().and_then(|n| n.to_str()).map(str::to_owned);
    match (name(keep), name(copy)) {
        (Some(a), Some(b)) => name_key::other_volume(&a, &b),
        // a name that is no text cannot be told apart: nothing is removed on a guess
        _ => true,
    }
}

/// E7 again, with the `ComicInfo.xml` as it is in the books now.
fn vetoed(keep: &Path, copy: &Path, control: &Control) -> Result<(), Stop> {
    let cancel = Some(control.cancel_flag());
    let a = comic_info::outcome(keep, cancel);
    let b = comic_info::outcome(copy, cancel);
    if control.cancelled() {
        return Err(Stop::Cancelled);
    }
    match (a, b) {
        (Some(a), Some(b)) if !veto(Some(&a), Some(&b)) => Ok(()),
        (Some(_), Some(_)) => Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
        // could not be read: nothing is removed on a guess
        _ => Err(Stop::Skip(FsErrorCode::Io)),
    }
}

struct Run<'a> {
    control: &'a Control,
    sink: &'a (dyn Fn(DedupeEvent) + Sync),
    reporter: Reporter,
    done: usize,
    total: usize,
    bytes_freed: u64,
    removed: Vec<String>,
    skipped: Vec<Skipped>,
    covers_left: usize,
}

impl Run<'_> {
    fn progress(&mut self, force: bool) {
        if force || self.reporter.due() {
            (self.sink)(DedupeEvent::Progress {
                done: self.done,
                total: self.total,
                bytes_freed: self.bytes_freed,
                paused: self.control.paused(),
            });
        }
    }

    fn skip(&mut self, copy: &RemoveCopy, code: FsErrorCode) {
        self.skipped.push(Skipped {
            book_id: copy.copy.book_id.clone(),
            code,
        });
        self.done += 1;
        self.progress(false);
    }

    /// Blocks while paused (and says so); `false` = cancelled.
    fn wait(&mut self) -> bool {
        if self.control.paused() {
            self.progress(true);
            let go_on = self.control.wait_while_paused();
            self.progress(true);
            return go_on;
        }
        !self.control.cancelled()
    }
}

/// Checks 1, 3 and 4 for one copy; `Ok` is its path and its stamp as checked.
#[allow(clippy::too_many_arguments)]
fn check_copy(
    copy: &RemoveCopy,
    keep: &Path,
    keep_stamp: Option<&FileStamp>,
    keep_read: &mut KeepRead,
    threshold: u32,
    for_good: bool,
    resolve: &(dyn Fn(&str) -> Option<PathBuf> + Sync),
    control: &Control,
) -> Result<(PathBuf, FileStamp), Stop> {
    if for_good && !matches!(copy.relation, Relation::Identical | Relation::Scan) {
        return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
    }
    // 1. a listed book, and not the one to keep
    let path = resolve(&copy.copy.book_id).ok_or(Stop::Skip(FsErrorCode::UnknownBook))?;
    if path == keep {
        return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
    }
    // 3. as shown, and another file than the one to keep
    as_shown(&path, &copy.copy).map_err(Stop::Skip)?;
    let stamp = file_stamp(&path);
    if may_be_same_file(keep_stamp, stamp.as_ref()) {
        return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
    }
    let stamp = stamp.ok_or(Stop::Skip(FsErrorCode::DuplicateChanged))?;
    // 4. the relation, anew
    match copy.relation {
        Relation::Identical => match hash::same_content(keep, &path, control.cancel_flag()) {
            Ok(true) => {}
            Ok(false) => return Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
            Err(_) if control.cancelled() => return Err(Stop::Cancelled),
            Err(e) => return Err(Stop::Skip(io_code(&e, &path))),
        },
        Relation::Similar => {
            let kept = match &keep_read.fp {
                Some(fp) => fp.clone(),
                None => keep_read.fp.insert(fresh_fp(keep, control)?).clone(),
            };
            let fp = fresh_fp(&path, control)?;
            if !fingerprint::distance(&kept, &fp).is_some_and(|d| d <= threshold) {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            // the fingerprint sees four pages: names that differ only in a number are other
            // volumes, whatever their first pages look like (review 010 #1)
            if other_volume(keep, &path) {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            vetoed(keep, &path, control)?;
        }
        // both books whole, page by page, with the limits of the search (design 018 C.1)
        Relation::Scan => {
            if keep_read.pages.is_none() {
                keep_read.pages = Some(fresh_pages(keep, control)?);
            }
            let kept = keep_read.pages.as_deref().unwrap_or_default();
            let copy = fresh_pages(&path, control)?;
            // a damaged book is never kept for a whole one
            if pages::broken(kept) > pages::broken(&copy) {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            let found = align::align(kept, &copy);
            let verdict = verdict_of(&found, || false, || other_volume(keep, &path));
            if verdict != Some(Verdict::Same) {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            if for_good && (pages::broken(kept) > 0 || !found.first_lacks_nothing()) {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            vetoed(keep, &path, control)?;
        }
        // one book in the other, or parts of it: no copy, whatever the request says
        Relation::Contained | Relation::Partial => {
            return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
        }
        Relation::Name => {
            let key = |p: &Path| {
                p.file_name()
                    .and_then(|n| n.to_str())
                    .and_then(name_key::name_key)
            };
            match (key(keep), key(&path)) {
                (Some(a), Some(b)) if a == b => {}
                _ => return Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
            }
            // a name vouches for little: both must be books that can be read, of about the
            // same length – a broken download named like the book keeps nothing (review 010 #2)
            let pages = |p: &Path| -> Result<usize, Stop> {
                let read = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                    fingerprint::page_count(p, Some(control.cancel_flag()))
                }));
                if control.cancelled() {
                    return Err(Stop::Cancelled);
                }
                match read {
                    Ok(Ok(n)) => Ok(n),
                    _ => Err(Stop::Skip(FsErrorCode::DuplicateChanged)),
                }
            };
            if pages(keep)?.abs_diff(pages(&path)?) > 1 {
                return Err(Stop::Skip(FsErrorCode::DuplicateChanged));
            }
            vetoed(keep, &path, control)?;
        }
    }
    Ok((path, stamp))
}

/// Runs the job (blocking); every event goes to `sink`. `resolve` turns a book id into the
/// path of a listed book (asked right before every use); `away` takes a file away or fails and
/// leaves it. The request passed [`validate`].
pub fn run(
    groups: &[DedupeGroup],
    threshold: u8,
    resolve: &(dyn Fn(&str) -> Option<PathBuf> + Sync),
    away: &Away<'_>,
    control: &Control,
    sink: &(dyn Fn(DedupeEvent) + Sync),
) {
    // never on a request nobody checked (the caller did already – this is the second lock)
    if let Err(error) = validate(groups) {
        return sink(DedupeEvent::Failed { error });
    }
    // the fingerprints of `similar` decode pages: behind the covers on screen (007 E3)
    crate::cover::image::set_low_priority(true);
    let threshold = u32::from(threshold.min(MAX_THRESHOLD));
    let mut run = Run {
        control,
        sink,
        reporter: Reporter::new(REPORT_EVERY),
        done: 0,
        total: groups.iter().map(|g| g.remove.len()).sum(),
        bytes_freed: 0,
        removed: Vec::new(),
        skipped: Vec::new(),
        covers_left: 0,
    };
    run.progress(true);
    let cancelled = 'groups: {
        for g in groups {
            if !run.wait() {
                break 'groups true;
            }
            // 1. + 2. the book to keep: listed, there, a file, as shown
            let keep = match resolve(&g.keep.book_id) {
                Some(path) => as_shown(&path, &g.keep)
                    .map(|()| path)
                    .map_err(|_| FsErrorCode::DuplicateChanged),
                None => Err(FsErrorCode::UnknownBook),
            };
            let keep = match keep {
                Ok(path) => path,
                Err(code) => {
                    for r in &g.remove {
                        run.skip(r, code);
                    }
                    continue;
                }
            };
            let keep_stamp = file_stamp(&keep);
            let mut keep_read = KeepRead::default();
            // set once the book to keep is not what was shown any more: the rest of its group stays
            let mut keep_lost = false;
            for r in &g.remove {
                if !run.wait() {
                    break 'groups true;
                }
                if keep_lost {
                    run.skip(r, FsErrorCode::DuplicateChanged);
                    continue;
                }
                let (path, stamp) = match check_copy(
                    r,
                    &keep,
                    keep_stamp.as_ref(),
                    &mut keep_read,
                    threshold,
                    away.for_good,
                    resolve,
                    control,
                ) {
                    Ok(checked) => checked,
                    Err(Stop::Cancelled) => break 'groups true,
                    Err(Stop::Skip(code)) => {
                        run.skip(r, code);
                        continue;
                    }
                };
                // 5. the book to keep again, after the comparison: still listed, the same file
                // as before, as shown
                let keep_ok = resolve(&g.keep.book_id).as_deref() == Some(keep.as_path())
                    && as_shown(&keep, &g.keep).is_ok()
                    && keep_stamp.is_some()
                    && file_stamp(&keep) == keep_stamp;
                if !keep_ok {
                    keep_lost = true;
                    run.skip(r, FsErrorCode::DuplicateChanged);
                    continue;
                }
                // … and the copy: the file that was compared, still listed
                let copy_ok = resolve(&r.copy.book_id).as_deref() == Some(path.as_path())
                    && file_stamp(&path) == Some(stamp);
                if !copy_ok {
                    run.skip(r, FsErrorCode::DuplicateChanged);
                    continue;
                }
                if control.cancelled() {
                    break 'groups true;
                }
                // a trash that panics has not removed anything we know of
                let trashed =
                    std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| (away.book)(&path)))
                        .unwrap_or_else(|_| {
                            Err(FsError::new(
                                FsErrorCode::TrashFailed,
                                "the trash failed",
                                None,
                            ))
                        });
                match trashed {
                    Ok(()) => {
                        run.removed.push(r.copy.book_id.clone());
                        run.bytes_freed += r.copy.size;
                        run.done += 1;
                        run.progress(false);
                        // the book to keep must still be there. If it went with the copy, both
                        // names were one file after all (two ways to one share the identity
                        // check could not see): stop everything – the damage stays at this one
                        // file, which lies in the trash (review 010 #6)
                        if as_shown(&keep, &g.keep).is_err() {
                            crate::cover::image::set_low_priority(false);
                            return sink(DedupeEvent::Failed {
                                error: FsError::new(
                                    FsErrorCode::DuplicateChanged,
                                    "the book to keep is gone after its copy went away",
                                    None,
                                ),
                            });
                        }
                        // the book is away whatever happens to its images
                        run.covers_left +=
                            std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                                (away.covers)(&path)
                            }))
                            .unwrap_or(1);
                    }
                    // the copy is still there; the code says why
                    Err(e) => run.skip(r, e.code),
                }
            }
        }
        false
    };
    crate::cover::image::set_low_priority(false);
    run.progress(true);
    sink(DedupeEvent::Done {
        removed: run.removed,
        skipped: run.skipped,
        covers_left: run.covers_left,
        cancelled: cancelled || control.cancelled(),
    });
}

#[cfg(test)]
mod tests;
