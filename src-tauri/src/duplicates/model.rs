//! DTOs of the duplicate search (design 010 §3). Keep in sync by hand with
//! `src/app/core/duplicates/duplicates.models.ts`; every change on both sides plus a test.

use super::align::{Gap, Verdict};
use crate::error::{FsError, FsErrorCode};
use serde::{Deserialize, Serialize};

/// Differing bits of 64 allowed between two pages: default and most.
pub const DEFAULT_THRESHOLD: u8 = 8;
pub const MAX_THRESHOLD: u8 = 16;

fn yes() -> bool {
    true
}

fn default_threshold() -> u8 {
    DEFAULT_THRESHOLD
}

/// Which stages run. Identical files are always found.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DupOptions {
    /// Stage 2: the same pages in another file (page count + pHash of the first pages).
    #[serde(default = "yes")]
    pub similar: bool,
    /// The same volume in another scan: candidates are compared page by page (design 018).
    #[serde(default = "yes")]
    pub scan: bool,
    /// Stage 3: the same normalised name.
    #[serde(default = "yes")]
    pub name: bool,
    /// Stage 2: differing bits allowed, 0–[`MAX_THRESHOLD`] (more counts as the most).
    #[serde(default = "default_threshold")]
    pub threshold: u8,
}

impl Default for DupOptions {
    fn default() -> Self {
        Self {
            similar: true,
            scan: true,
            name: true,
            threshold: DEFAULT_THRESHOLD,
        }
    }
}

impl DupOptions {
    /// The phases a search with these options goes through, in order (design 018 E14).
    pub fn phases(&self) -> Vec<DupPhase> {
        let mut out = vec![DupPhase::Listing, DupPhase::Hashing];
        // the title page of the fingerprint names the candidates of the scan stage
        if self.similar || self.scan {
            out.push(DupPhase::Fingerprinting);
        }
        if self.scan {
            out.push(DupPhase::Scanning);
        }
        out.push(DupPhase::Grouping);
        out
    }

    pub fn threshold(&self) -> u32 {
        u32::from(self.threshold.min(MAX_THRESHOLD))
    }
}

/// How two books belong together, strongest first.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Relation {
    /// The same bytes.
    Identical,
    /// The same volume, perhaps another scan: (nearly) all pages of both are the same.
    Scan,
    /// The same first pages (stage 2).
    Similar,
    /// One is (nearly) whole in the other – a volume and a complete edition. Never a copy.
    Contained,
    /// A good part of the pages is the same. Never a copy.
    Partial,
    /// The same normalised name (stage 3) – a suggestion.
    Name,
}

/// The container of a book **by content** (a `.cbr` that is a ZIP says `zip`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ContainerKind {
    #[serde(rename = "zip")]
    Zip,
    #[serde(rename = "rar")]
    Rar,
    #[serde(rename = "7z")]
    SevenZ,
    #[serde(rename = "tar")]
    Tar,
    #[serde(rename = "pdf")]
    Pdf,
}

impl From<crate::book::Container> for ContainerKind {
    fn from(c: crate::book::Container) -> Self {
        use crate::book::Container as C;
        match c {
            C::Zip => Self::Zip,
            C::Rar => Self::Rar,
            C::SevenZ => Self::SevenZ,
            C::Tar => Self::Tar,
            C::Pdf => Self::Pdf,
        }
    }
}

/// One book of a group. Size, date, path and ComicInfo are in the `BookEntry` of the scan
/// (same `bookId`) – not sent twice.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupMember {
    pub book_id: String,
    /// The strongest relation of this book to the group.
    pub relation: Relation,
    /// Books of a group with the same number have the same bytes.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub exact: Option<u32>,
    /// Another name of the same file (hard link, link to the book): the id of the book that
    /// stands for the file. Never a copy of it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub same_as: Option<String>,
    /// Hard links of the file, when more than one.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub links: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub container: Option<ContainerKind>,
    /// From the fingerprint (stage 2 only): pages, pixels of the title page.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pages: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
    /// Stage 2: largest page distance to the centre of the group (the centre has 0). Two books
    /// of a group that both have it are `similar` to each other.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub distance: Option<u32>,
    /// Stage 2: books of a group with the same number begin with the same pages.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub look: Option<u32>,
    /// From the comparison of all pages: the usual size of a page.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub median_width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub median_height: Option<u32>,
    /// Read whole: pages nobody can read (none: not told).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub broken: Option<u32>,
    /// A cancelled search did not get to reading it whole: what stage 2 found says only how
    /// the book begins.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub open: bool,
}

/// Two books of a group whose pages were all compared (design 018 A.2). Books with the same
/// bytes are represented by the first of them.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupPair {
    /// Book ids, `a` before `b` in the group.
    pub a: String,
    pub b: String,
    pub verdict: Verdict,
    /// The share of the pages of `a` that is in `b`, and the other way round (0–1).
    pub cover_a: f64,
    pub cover_b: f64,
    pub gaps: Vec<Gap>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupGroup {
    /// 1, 2, … in the order of the result.
    pub id: u32,
    /// The strongest relation all members share (`identical` only when all have the same bytes).
    pub kind: Relation,
    pub members: Vec<DupMember>,
    /// What the comparison of all pages said, for every two books compared.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub pairs: Vec<DupPair>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum DupPhase {
    Listing,
    Hashing,
    Fingerprinting,
    Scanning,
    Grouping,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupStats {
    /// Books looked at.
    pub books: usize,
    /// Files read for a hash in this run.
    pub hashed: usize,
    /// Books opened for a fingerprint in this run (a cover that looks like no other: not opened).
    pub fingerprinted: usize,
    /// Files known from the cache instead: hash, fingerprint or cover.
    pub from_cache: usize,
    /// Books without a fingerprint because their title page is (almost) one colour.
    pub not_comparable: usize,
    /// Books read whole in this run.
    pub scanned: usize,
    /// Candidates that could not be compared page by page (too few pages, unreadable, beyond a
    /// limit).
    pub scan_not_comparable: usize,
    /// More books than [`super::MAX_BOOKS`]: the rest was not looked at.
    pub truncated: bool,
    /// What a cancelled run did not get to (design 018 D.3); all 0 after a full one.
    pub left: DupLeft,
    /// Whether the next search finds what this one read (design 020 E8).
    pub cache_kept: CacheKept,
}

/// What is left on the disk of the work of a search.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum CacheKept {
    #[default]
    All,
    /// The next search reads some books again.
    Partly,
    /// The next search starts over.
    None,
}

/// Books a cancelled search did not look at, per stage.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupLeft {
    /// Not compared byte by byte with the books of the same size.
    pub hashing: usize,
    /// Not opened for a fingerprint.
    pub fingerprinting: usize,
    /// Candidates not read whole. Missing: the stage was due but never began – how many there
    /// are is not known.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scanning: Option<usize>,
}

impl Default for DupLeft {
    /// Nothing was left out.
    fn default() -> Self {
        Self {
            hashing: 0,
            fingerprinting: 0,
            scanning: Some(0),
        }
    }
}

/// A book that could not be read (the run goes on).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DupError {
    /// For display – never the full path.
    pub rel_path: String,
    pub code: FsErrorCode,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum DupEvent {
    #[serde(rename_all = "camelCase")]
    Progress {
        phase: DupPhase,
        done: usize,
        total: usize,
        /// `relPath` of a book in work.
        #[serde(skip_serializing_if = "Option::is_none")]
        current_file: Option<String>,
        /// Working time, pauses not counted.
        elapsed_ms: u64,
        paused: bool,
        /// The phase is number `phase_no` of `phases` (design 018 E14).
        phase_no: usize,
        phases: usize,
        /// Time left in **this phase**; missing while it would be a guess, and while paused.
        /// In the event, so that a listener who joins late shows the same.
        #[serde(skip_serializing_if = "Option::is_none")]
        remaining_ms: Option<u64>,
    },
    #[serde(rename_all = "camelCase")]
    Done {
        /// After a cancel: the groups that were certain by then (design 018 D.1).
        groups: Vec<DupGroup>,
        stats: DupStats,
        /// Some stage did not get to its end (see [`DupStats::left`]).
        cancelled: bool,
        /// Working time of the run, pauses not counted.
        elapsed_ms: u64,
        error_list: Vec<DupError>,
    },
    Failed {
        error: FsError,
    },
}

/// The result of the last search as a server keeps it: a browser that was closed meanwhile gets it
/// when the page is opened again. In memory only – a restart of the server forgets it.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KeptSearch {
    pub category_id: String,
    /// How alike two pages had to be: the job that takes copies away checks with the same.
    pub threshold: u32,
    /// Always [`DupEvent::Done`].
    pub result: DupEvent,
}

/// Where the events of a search go (the command layer wraps a `Channel`, the server a stream).
pub type Sink = std::sync::Arc<dyn Fn(DupEvent) + Send + Sync>;

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn options_have_defaults_and_a_bounded_threshold() {
        let o: DupOptions = serde_json::from_str("{}").unwrap();
        assert_eq!(o, DupOptions::default());
        assert_eq!(
            (o.similar, o.scan, o.name, o.threshold()),
            (true, true, true, u32::from(DEFAULT_THRESHOLD))
        );
        let o: DupOptions =
            serde_json::from_value(json!({ "similar": false, "name": false, "threshold": 200 }))
                .unwrap();
        assert_eq!((o.similar, o.name, o.threshold()), (false, false, 16));
        assert!(serde_json::from_value::<DupOptions>(json!({ "threshold": -1 })).is_err());
    }

    #[test]
    fn a_stage_that_never_began_is_told_by_what_is_missing() {
        let left = DupLeft {
            scanning: None,
            ..DupLeft::default()
        };
        assert_eq!(
            serde_json::to_value(left).unwrap(),
            json!({ "hashing": 0, "fingerprinting": 0 })
        );
        let names: Vec<_> = [
            Relation::Identical,
            Relation::Scan,
            Relation::Similar,
            Relation::Contained,
            Relation::Partial,
            Relation::Name,
        ]
        .iter()
        .map(|r| serde_json::to_value(r).unwrap())
        .collect();
        assert_eq!(
            names,
            [
                "identical",
                "scan",
                "similar",
                "contained",
                "partial",
                "name"
            ]
        );
    }

    #[test]
    fn events_serialise_as_the_frontend_reads_them() {
        let member = DupMember {
            book_id: "0123456789abcdef".into(),
            relation: Relation::Similar,
            exact: None,
            same_as: None,
            links: None,
            container: Some(ContainerKind::SevenZ),
            pages: Some(52),
            width: Some(1988),
            height: Some(3056),
            distance: Some(3),
            look: Some(1),
            median_width: Some(1920),
            median_height: Some(2600),
            broken: Some(1),
            open: true,
        };
        assert_eq!(
            serde_json::to_value(&member).unwrap(),
            json!({ "bookId": "0123456789abcdef", "relation": "similar", "container": "7z",
                "pages": 52, "width": 1988, "height": 3056, "distance": 3, "look": 1,
                "medianWidth": 1920, "medianHeight": 2600, "broken": 1, "open": true })
        );
        let linked = DupMember {
            relation: Relation::Identical,
            exact: Some(1),
            same_as: Some("fedcba9876543210".into()),
            links: Some(2),
            container: None,
            pages: None,
            width: None,
            height: None,
            distance: None,
            look: None,
            median_width: None,
            median_height: None,
            broken: None,
            open: false,
            ..member.clone()
        };
        assert_eq!(
            serde_json::to_value(&linked).unwrap(),
            json!({ "bookId": "0123456789abcdef", "relation": "identical", "exact": 1,
                "sameAs": "fedcba9876543210", "links": 2 })
        );
        let progress = DupEvent::Progress {
            phase: DupPhase::Fingerprinting,
            done: 3,
            total: 9,
            current_file: Some("Serie/Band 01.cbz".into()),
            elapsed_ms: 1200,
            paused: false,
            phase_no: 3,
            phases: 4,
            remaining_ms: None,
        };
        assert_eq!(
            serde_json::to_value(&progress).unwrap(),
            json!({ "kind": "progress", "phase": "fingerprinting", "done": 3, "total": 9,
                "currentFile": "Serie/Band 01.cbz", "elapsedMs": 1200, "paused": false,
                "phaseNo": 3, "phases": 4 })
        );
        let timed = DupEvent::Progress {
            phase: DupPhase::Hashing,
            done: 1,
            total: 2,
            current_file: None,
            elapsed_ms: 1,
            paused: false,
            phase_no: 2,
            phases: 3,
            remaining_ms: Some(2_400_000),
        };
        assert_eq!(
            serde_json::to_value(&timed).unwrap()["remainingMs"],
            json!(2_400_000)
        );
        let done = DupEvent::Done {
            groups: vec![DupGroup {
                id: 1,
                kind: Relation::Name,
                members: vec![],
                pairs: vec![DupPair {
                    a: "x".into(),
                    b: "y".into(),
                    verdict: Verdict::Same,
                    cover_a: 1.0,
                    cover_b: 0.5,
                    gaps: vec![Gap {
                        at: super::super::align::At::Middle,
                        a: 1,
                        b: 0,
                        page_a: 7,
                        page_b: 7,
                    }],
                }],
            }],
            stats: DupStats {
                books: 2,
                ..DupStats::default()
            },
            cancelled: false,
            elapsed_ms: 4_320_000,
            error_list: vec![DupError {
                rel_path: "kaputt.cbz".into(),
                code: FsErrorCode::ArchiveError,
            }],
        };
        assert_eq!(
            serde_json::to_value(&done).unwrap(),
            json!({ "kind": "done",
                "groups": [{ "id": 1, "kind": "name", "members": [], "pairs": [{
                    "a": "x", "b": "y", "verdict": "same", "coverA": 1.0, "coverB": 0.5,
                    "gaps": [{ "at": "middle", "a": 1, "b": 0, "pageA": 7, "pageB": 7 }] }] }],
                "stats": { "books": 2, "hashed": 0, "fingerprinted": 0, "fromCache": 0,
                    "notComparable": 0, "scanned": 0, "scanNotComparable": 0, "truncated": false,
                    "left": { "hashing": 0, "fingerprinting": 0, "scanning": 0 },
                    "cacheKept": "all" },
                "cancelled": false, "elapsedMs": 4_320_000,
                "errorList": [{ "relPath": "kaputt.cbz", "code": "archive_error" }] })
        );
        let failed = DupEvent::Failed {
            error: FsError::new(FsErrorCode::Io, "x", None),
        };
        assert_eq!(serde_json::to_value(&failed).unwrap()["kind"], "failed");
        for (kind, text) in [
            (ContainerKind::Zip, "zip"),
            (ContainerKind::Rar, "rar"),
            (ContainerKind::Tar, "tar"),
            (ContainerKind::Pdf, "pdf"),
        ] {
            assert_eq!(serde_json::to_value(kind).unwrap(), json!(text));
        }
    }
}
