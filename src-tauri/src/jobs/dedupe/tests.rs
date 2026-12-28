//! Tests of the job `dedupe` (design 010 E9): only checked copies go, a changed book to keep
//! stops its group, hard links, links and changed contents are left alone, and nothing is ever
//! deleted for good. The trash is a folder here (the job gets it as a function).
//!
//! Übernommen aus files-and-folders-tauri `jobs/tests_dedupe.rs` (Design 042 E5), auf Ids und
//! Beziehungen umgestellt.

use super::*;
use crate::book::tests::build;
use crate::duplicates::tests::{Lib, cbz_stored, lib, refs, scan_pdf, testimg};
use serde_json::json;
use std::collections::HashMap;
use std::fs;
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, SystemTime};

struct Harness {
    lib: Lib,
    trash: tempfile::TempDir,
    /// The registry: book id → path.
    books: Mutex<HashMap<String, PathBuf>>,
}

struct Outcome {
    /// `relPath`-like names of the removed books, in order.
    removed: Vec<String>,
    skipped: Vec<(String, FsErrorCode)>,
    cancelled: bool,
    events: Vec<DedupeEvent>,
}

fn id_of(path: &Path) -> String {
    crate::scan::book_id(&path.to_string_lossy())
}

/// What the result showed for `path` (now).
fn shown(path: &Path) -> Shown {
    let meta = fs::metadata(path).unwrap();
    Shown {
        book_id: id_of(path),
        size: meta.len(),
        modified_ms: modified_ms(&meta),
    }
}

fn copy_of(path: &Path, relation: Relation) -> RemoveCopy {
    RemoveCopy {
        copy: shown(path),
        relation,
        twin: None,
    }
}

fn group(keep: &Path, remove: &[&Path], relation: Relation) -> DedupeGroup {
    DedupeGroup {
        keep: shown(keep),
        remove: remove.iter().map(|p| copy_of(p, relation)).collect(),
    }
}

/// Sets the mtime of `p` one hour back (a change the size does not show).
fn touch_back(p: &Path) {
    let t = SystemTime::now() - Duration::from_secs(3600);
    fs::File::options()
        .write(true)
        .open(p)
        .unwrap()
        .set_modified(t)
        .unwrap();
}

impl Harness {
    fn new() -> Self {
        Self {
            lib: lib(),
            trash: tempfile::tempdir().unwrap(),
            books: Mutex::new(HashMap::new()),
        }
    }

    /// Writes a listed book.
    fn file(&self, rel: &str, data: &[u8]) -> PathBuf {
        let path = self.lib.path(rel);
        fs::write(&path, data).unwrap();
        self.list(&path);
        path
    }

    /// Lists a book (as a scan would).
    fn list(&self, path: &Path) {
        self.books
            .lock()
            .unwrap()
            .insert(id_of(path), path.to_path_buf());
    }

    fn name(&self, id: &str) -> String {
        let books = self.books.lock().unwrap();
        match books.get(id) {
            Some(p) => p
                .strip_prefix(&self.lib.root)
                .unwrap()
                .to_string_lossy()
                // like `relPath`: `/` on every system
                .replace('\\', "/"),
            None => id.to_owned(),
        }
    }

    fn resolve(&self, id: &str) -> Option<PathBuf> {
        self.books.lock().unwrap().get(id).cloned()
    }

    /// The trash of the tests: the file moves into a folder (a link moves as a link).
    fn trash(&self, path: &Path) -> Result<(), FsError> {
        static SEQ: AtomicUsize = AtomicUsize::new(0);
        let n = SEQ.fetch_add(1, Ordering::SeqCst);
        let name = path.file_name().unwrap().to_string_lossy();
        fs::rename(path, self.trash.path().join(format!("{n}-{name}")))
            .map_err(|e| FsError::new(FsErrorCode::TrashFailed, e.to_string(), Some(path)))
    }

    fn trashed(&self) -> usize {
        fs::read_dir(self.trash.path()).unwrap().count()
    }

    fn run(&self, groups: &[DedupeGroup]) -> Outcome {
        self.run_with(
            groups,
            8,
            &|id| self.resolve(id),
            &|p| self.trash(p),
            &Control::default(),
        )
    }

    fn run_with(
        &self,
        groups: &[DedupeGroup],
        threshold: u8,
        resolve: &(dyn Fn(&str) -> Option<PathBuf> + Sync),
        trash: &(dyn Fn(&Path) -> Result<(), FsError> + Sync),
        control: &Control,
    ) -> Outcome {
        let events = Mutex::new(Vec::new());
        let away = Away {
            book: trash,
            covers: &|_| 0,
            for_good: false,
        };
        run(groups, threshold, resolve, &away, control, &|e| {
            events.lock().unwrap().push(e)
        });
        let events = events.into_inner().unwrap();
        match events.last() {
            Some(DedupeEvent::Done {
                removed,
                skipped,
                cancelled,
                ..
            }) => Outcome {
                removed: removed.iter().map(|id| self.name(id)).collect(),
                skipped: skipped
                    .iter()
                    .map(|s| (self.name(&s.book_id), s.code))
                    .collect(),
                cancelled: *cancelled,
                events: events.clone(),
            },
            other => panic!("no done: {other:?}"),
        }
    }
}

fn skipped(list: &[(&str, FsErrorCode)]) -> Vec<(String, FsErrorCode)> {
    list.iter().map(|(n, c)| ((*n).to_owned(), *c)).collect()
}

const CHANGED: FsErrorCode = FsErrorCode::DuplicateChanged;

#[test]
fn only_named_and_checked_copies_go_to_the_trash() {
    let h = Harness::new();
    let keep = h.file("Original ä.cbz", b"same content");
    let a = h.file("sub/Kopie von a.cbz", b"same content");
    let b = h.file("x 🎉.cbr", b"same content");
    let bystander = h.file("auch gleich.cbz", b"same content");
    let out = h.run(&[group(&keep, &[&a, &b], Relation::Identical)]);
    assert_eq!(out.removed, ["sub/Kopie von a.cbz", "x 🎉.cbr"]);
    assert!(out.skipped.is_empty() && !out.cancelled);
    assert!(
        keep.exists() && bystander.exists(),
        "nothing that was not named"
    );
    assert!(!a.exists() && !b.exists());
    assert_eq!(h.trashed(), 2, "moved to the trash, not deleted");
    // progress: from 0 of 2 to 2 of 2, the bytes of what went
    assert_eq!(
        out.events.first(),
        Some(&DedupeEvent::Progress {
            done: 0,
            total: 2,
            bytes_freed: 0,
            paused: false
        })
    );
    assert_eq!(
        out.events[out.events.len() - 2],
        DedupeEvent::Progress {
            done: 2,
            total: 2,
            bytes_freed: 24,
            paused: false
        }
    );
    // no path in any event
    let root = h.lib.root.to_string_lossy().into_owned();
    for e in &out.events {
        assert!(!serde_json::to_string(e).unwrap().contains(&root));
    }
}

/// Acceptance criterion: a book to keep that changed in between stops its group.
#[test]
fn a_changed_book_to_keep_stops_its_group() {
    let h = Harness::new();
    let (k1, c1) = (h.file("k1.cbz", b"abc"), h.file("c1.cbz", b"abc"));
    let (k2, c2) = (h.file("k2.cbz", b"xyz"), h.file("c2.cbz", b"xyz"));
    let groups = [
        group(&k1, &[&c1], Relation::Identical),
        group(&k2, &[&c2], Relation::Identical),
    ];
    touch_back(&k1); // changed after the search
    // the group is left before any of its copies is looked at (nothing is compared for it)
    let asked = Mutex::new(Vec::new());
    let out = h.run_with(
        &groups,
        8,
        &|id| {
            asked.lock().unwrap().push(h.name(id));
            h.resolve(id)
        },
        &|p| h.trash(p),
        &Control::default(),
    );
    assert!(!asked.into_inner().unwrap().contains(&"c1.cbz".to_owned()));
    assert!(c1.exists(), "group 1 is left alone");
    assert!(!c2.exists(), "group 2 goes on");
    assert_eq!(out.removed, ["c2.cbz"]);
    assert_eq!(out.skipped, skipped(&[("c1.cbz", CHANGED)]));
    // another size
    let (k3, c3) = (h.file("k3.cbz", b"abc"), h.file("c3.cbz", b"abc"));
    let g = group(&k3, &[&c3], Relation::Identical);
    fs::write(&k3, b"abcd").unwrap();
    assert_eq!(h.run(&[g]).skipped, skipped(&[("c3.cbz", CHANGED)]));
    // the book to keep is gone: nothing of its group is removed – the copy is the last one
    let g = group(&k2, &[&c1], Relation::Identical);
    fs::remove_file(&k2).unwrap();
    let out = h.run(&[g]);
    assert!(c1.exists());
    assert_eq!(out.skipped, skipped(&[("c1.cbz", CHANGED)]));
    // … or a folder now
    let (k4, c4) = (h.file("k4.cbz", b"abc"), h.file("c4.cbz", b"abc"));
    let g = group(&k4, &[&c4], Relation::Identical);
    fs::remove_file(&k4).unwrap();
    fs::create_dir(&k4).unwrap();
    assert_eq!(h.run(&[g]).skipped, skipped(&[("c4.cbz", CHANGED)]));
    assert!(c3.exists() && c4.exists());
    assert_eq!(h.trashed(), 1);
}

#[test]
fn other_bytes_hard_links_and_changed_copies_stay() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abcdef");
    // same size and time as shown, but other bytes
    let other = h.file("other.cbz", b"abcdeX");
    let hard = h.lib.path("hard.cbz");
    fs::hard_link(&keep, &hard).unwrap();
    h.list(&hard);
    let later = h.file("later.cbz", b"abcdef");
    let gone = h.file("gone.cbz", b"abcdef");
    let folder = h.file("folder.cbz", b"abcdef");
    let good = h.file("good.cbz", b"abcdef");
    // listed after the others were shown: the stamp of `keep` counts its links
    let groups = [group(
        &keep,
        &[&other, &hard, &later, &gone, &folder, &good],
        Relation::Identical,
    )];
    touch_back(&later); // changed after the search
    fs::remove_file(&gone).unwrap();
    fs::remove_file(&folder).unwrap();
    fs::create_dir(&folder).unwrap();
    let out = h.run(&groups);
    assert!(keep.exists() && other.exists() && hard.exists() && later.exists());
    assert_eq!(out.removed, ["good.cbz"], "the rest of the group goes on");
    assert_eq!(
        out.skipped,
        skipped(&[
            ("other.cbz", CHANGED),
            ("hard.cbz", CHANGED),
            ("later.cbz", CHANGED),
            ("gone.cbz", FsErrorCode::NotFound),
            ("folder.cbz", CHANGED),
        ])
    );
    assert_eq!(fs::read(&keep).unwrap(), b"abcdef");
}

/// The weakest relation is where the identity check alone stands between a second name of the
/// book to keep and the trash: for `name` nobody compares bytes (which would notice one file).
#[test]
fn a_second_name_of_the_book_to_keep_never_goes_whatever_the_relation() {
    let h = Harness::new();
    let pages = testimg::pages(1, 3, 85);
    let keep = h.lib.path("Band 01.cbz");
    build::cbz(&keep, &refs(&pages));
    h.list(&keep);
    let hard = h.lib.path("alt/Band_1.cbz");
    fs::hard_link(&keep, &hard).unwrap();
    h.list(&hard);
    for relation in [Relation::Name, Relation::Similar, Relation::Identical] {
        let out = h.run(&[group(&keep, &[&hard], relation)]);
        assert_eq!(
            out.skipped,
            skipped(&[("alt/Band_1.cbz", CHANGED)]),
            "{relation:?}"
        );
        assert!(out.removed.is_empty() && hard.exists() && keep.exists());
    }
    assert_eq!(h.trashed(), 0);
    // a real copy under that name goes
    fs::remove_file(&hard).unwrap();
    fs::copy(&keep, &hard).unwrap();
    let out = h.run(&[group(&keep, &[&hard], Relation::Name)]);
    assert_eq!(out.removed, ["alt/Band_1.cbz"]);
}

#[cfg(unix)]
#[test]
fn a_link_goes_as_a_link_and_never_against_its_own_target() {
    use std::os::unix::fs::symlink;
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"the book");
    // a link to the book to keep: the same file
    let alias = h.lib.path("alias.cbz");
    symlink(&keep, &alias).unwrap();
    h.list(&alias);
    // a link to a real copy somewhere else: the link is a listed book, its target is not
    let elsewhere = h.lib.path("lager/copy.bin");
    fs::write(&elsewhere, b"the book").unwrap();
    let link = h.lib.path("link.cbz");
    symlink(&elsewhere, &link).unwrap();
    h.list(&link);
    let out = h.run(&[group(&keep, &[&alias, &link], Relation::Identical)]);
    assert_eq!(out.removed, ["link.cbz"]);
    assert_eq!(out.skipped, skipped(&[("alias.cbz", CHANGED)]));
    assert!(fs::symlink_metadata(&alias).is_ok() && keep.exists());
    assert!(fs::symlink_metadata(&link).is_err(), "the link went");
    assert_eq!(
        fs::read(&elsewhere).unwrap(),
        b"the book",
        "its target stays"
    );
    // the other way round: keep the link, remove its target – the last copy would go
    let out = h.run(&[group(&alias, &[&keep], Relation::Identical)]);
    assert_eq!(out.skipped, skipped(&[("keep.cbz", CHANGED)]));
    assert!(keep.exists());
    // a link that was turned to another file since the search: not as shown, or not the same
    let turned = h.lib.path("turned.cbz");
    let first = h.lib.path("lager/first.bin");
    fs::write(&first, b"the book").unwrap();
    symlink(&first, &turned).unwrap();
    h.list(&turned);
    let g = group(&keep, &[&turned], Relation::Identical);
    fs::remove_file(&turned).unwrap();
    symlink(&keep, &turned).unwrap();
    let out = h.run(&[g]);
    assert_eq!(out.skipped, skipped(&[("turned.cbz", CHANGED)]));
    assert!(keep.exists());
}

#[test]
fn requests_that_name_a_book_twice_are_refused_as_a_whole() {
    let h = Harness::new();
    let (k, c, d) = (
        h.file("k.cbz", b"x"),
        h.file("c.cbz", b"x"),
        h.file("d.cbz", b"x"),
    );
    let identical = |keep: &Path, remove: &[&Path]| group(keep, remove, Relation::Identical);
    let bad: Vec<Vec<DedupeGroup>> = vec![
        // nothing to remove
        vec![],
        vec![identical(&k, &[])],
        // the book to keep is also a copy (of itself)
        vec![identical(&k, &[&k])],
        vec![identical(&k, &[&c, &k])],
        // a copy twice
        vec![identical(&k, &[&c, &c])],
        // one book in two groups: kept here, removed there
        vec![identical(&k, &[&c]), identical(&c, &[&d])],
        vec![identical(&k, &[&c]), identical(&d, &[&c])],
        vec![identical(&k, &[&c]), identical(&k, &[&d])],
    ];
    for groups in &bad {
        assert_eq!(validate(groups).unwrap_err().code, CHANGED, "{groups:?}");
        // the job itself refuses too, whoever calls it
        let events = Mutex::new(Vec::new());
        run(
            groups,
            8,
            &|id| h.resolve(id),
            &Away {
                book: &|p| h.trash(p),
                covers: &|_| 0,
                for_good: false,
            },
            &Control::default(),
            &|e| events.lock().unwrap().push(e),
        );
        let events = events.into_inner().unwrap();
        assert_eq!(events.len(), 1);
        assert!(matches!(&events[0], DedupeEvent::Failed { error } if error.code == CHANGED));
    }
    assert!(k.exists() && c.exists() && d.exists());
    assert_eq!(h.trashed(), 0);
    // ids that cannot be ids
    let mut g = identical(&k, &[&c]);
    g.remove[0].copy.book_id = String::new();
    assert!(validate(&[g.clone()]).is_err());
    g.remove[0].copy.book_id = "x".repeat(65);
    assert!(validate(&[g]).is_err());
    // too many
    let mut many = identical(&k, &[&c]);
    many.remove = (0..MAX_BOOKS)
        .map(|i| RemoveCopy {
            copy: Shown {
                book_id: format!("{i:016x}"),
                size: 1,
                modified_ms: Some(1),
            },
            relation: Relation::Identical,
            twin: None,
        })
        .collect();
    assert!(validate(&[many.clone()]).is_err());
    many.remove.pop();
    assert!(validate(&[many]).is_ok());
    assert!(validate(&[identical(&k, &[&c, &d])]).is_ok());
}

#[test]
fn only_listed_books_are_touched() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abc");
    let copy = h.file("copy.cbz", b"abc");
    // a file the scan did not list – its id resolves to nothing
    let stranger = h.lib.path("stranger.cbz");
    fs::write(&stranger, b"abc").unwrap();
    let out = h.run(&[group(&keep, &[&stranger, &copy], Relation::Identical)]);
    assert_eq!(out.removed, ["copy.cbz"]);
    assert_eq!(out.skipped.len(), 1);
    assert_eq!(out.skipped[0].1, FsErrorCode::UnknownBook);
    assert!(stranger.exists());
    // the book to keep is not listed: nothing of its group goes
    let copy = h.file("copy.cbz", b"abc");
    let out = h.run(&[group(&stranger, &[&copy], Relation::Identical)]);
    assert_eq!(
        out.skipped,
        skipped(&[("copy.cbz", FsErrorCode::UnknownBook)])
    );
    assert!(copy.exists());
    // ids are ids: a path in their place resolves to nothing
    let mut g = group(&keep, &[&copy], Relation::Identical);
    g.remove[0].copy.book_id = "../copy.cbz".into();
    let out = h.run(&[g]);
    assert_eq!(out.skipped[0].1, FsErrorCode::UnknownBook);
    assert!(copy.exists());
}

#[test]
fn a_book_without_a_time_is_never_removed() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abc");
    let copy = h.file("copy.cbz", b"abc");
    let mut g = group(&keep, &[&copy], Relation::Identical);
    g.remove[0].copy.modified_ms = None;
    assert_eq!(
        h.run(&[g.clone()]).skipped,
        skipped(&[("copy.cbz", CHANGED)])
    );
    g.remove[0].copy.modified_ms = shown(&copy).modified_ms;
    g.keep.modified_ms = None;
    assert_eq!(
        h.run(&[g.clone()]).skipped,
        skipped(&[("copy.cbz", CHANGED)])
    );
    // a wrong size
    g.keep = shown(&keep);
    g.remove[0].copy.size += 1;
    assert_eq!(h.run(&[g]).skipped, skipped(&[("copy.cbz", CHANGED)]));
    assert!(copy.exists() && h.trashed() == 0);
}

#[test]
fn similar_copies_must_look_like_the_book_that_stays() {
    let h = Harness::new();
    let book = |rel: &str, pages: &[(String, Vec<u8>)]| {
        let path = h.lib.path(rel);
        build::cbz(&path, &refs(pages));
        h.list(&path);
        path
    };
    let pages = testimg::pages(1, 5, 90);
    let keep = book("keep.cbz", &pages);
    // scanned again with a lower quality, in another container
    let close = h.lib.path("close.cbt");
    build::cbt(&close, &refs(&testimg::pages(1, 5, 50)));
    h.list(&close);
    let pdf = h.lib.path("as pdf.pdf");
    scan_pdf(&pdf, &pages);
    h.list(&pdf);
    // other pictures: claimed to be similar, it is not
    let far = book("far.cbz", &testimg::pages(2, 5, 90));
    // a page more at the front: another book
    let mut shifted = pages.clone();
    shifted.push(("Heft ä/page0.jpg".into(), testimg::page(9, 1, 90)));
    let shifted = book("shifted.cbz", &shifted);
    // no book at all
    let junk = h.file("junk.cbz", b"PK\x03\x04 nothing");
    let out = h.run(&[group(
        &keep,
        &[&far, &close, &shifted, &junk, &pdf],
        Relation::Similar,
    )]);
    assert_eq!(out.removed, ["close.cbt", "as pdf.pdf"]);
    assert_eq!(
        out.skipped,
        skipped(&[
            ("far.cbz", CHANGED),
            ("shifted.cbz", CHANGED),
            ("junk.cbz", CHANGED)
        ])
    );
    assert!(keep.exists() && far.exists() && shifted.exists() && junk.exists());
    // the threshold of the search counts: with none allowed only the very same pages pass
    let close = h.lib.path("close.cbt");
    build::cbt(&close, &refs(&testimg::pages(1, 5, 35)));
    let exact = h.lib.path("exact.cb7");
    build::cb7(&exact, &refs(&pages), true);
    h.list(&exact);
    let g = [group(&keep, &[&close, &exact], Relation::Similar)];
    let out = h.run_with(
        &g,
        0,
        &|id| h.resolve(id),
        &|p| h.trash(p),
        &Control::default(),
    );
    assert!(
        out.removed.contains(&"exact.cb7".to_owned()),
        "{:?}",
        out.skipped
    );
    // a book to keep without a fingerprint vouches for nothing
    let flat = image::RgbImage::from_pixel(300, 450, image::Rgb([255, 255, 255]));
    let mut blank = vec![("00.jpg".to_owned(), testimg::jpeg(&flat, 90))];
    blank.extend(testimg::pages(3, 3, 90));
    let blank_a = book("blank a.cbz", &blank);
    let blank_b = h.lib.path("blank b.cbt");
    build::cbt(&blank_b, &refs(&blank));
    h.list(&blank_b);
    let out = h.run(&[group(&blank_a, &[&blank_b], Relation::Similar)]);
    assert_eq!(out.skipped, skipped(&[("blank b.cbt", CHANGED)]));
    // … while the same two as `identical` copies of the same bytes would go
    let twin = h.lib.path("blank twin.cbz");
    fs::copy(&blank_a, &twin).unwrap();
    h.list(&twin);
    let out = h.run(&[group(&blank_a, &[&twin], Relation::Identical)]);
    assert_eq!(out.removed, ["blank twin.cbz"]);
}

fn comic_info(series: &str, number: &str) -> Vec<u8> {
    format!(
        "<?xml version=\"1.0\"?><ComicInfo><Series>{series}</Series><Number>{number}</Number></ComicInfo>"
    )
    .into_bytes()
}

#[test]
fn names_must_still_match_and_comic_info_must_not_object() {
    let h = Harness::new();
    let book = |rel: &str, variant: u32, info: Option<(&str, &str)>| {
        let mut pages = testimg::pages(variant, 2, 80);
        if let Some((series, number)) = info {
            pages.push(("ComicInfo.xml".into(), comic_info(series, number)));
        }
        let path = h.lib.path(rel);
        cbz_stored(&path, &refs(&pages));
        h.list(&path);
        path
    };
    let keep = book("Band 01.cbz", 1, None);
    let same = book("alt/Band_1 (Digital).cbz", 2, None);
    let copy = book("alt/Band 1 - Kopie.cbz", 3, None);
    let other = book("Band 2.cbz", 4, None);
    let out = h.run(&[group(&keep, &[&other, &same, &copy], Relation::Name)]);
    assert_eq!(
        out.removed,
        ["alt/Band_1 (Digital).cbz", "alt/Band 1 - Kopie.cbz"]
    );
    assert_eq!(out.skipped, skipped(&[("Band 2.cbz", CHANGED)]));
    assert!(other.exists() && keep.exists());
    // the same name, but the books say they are other numbers of a series
    let keep = book("Spezial.cbz", 5, Some(("Spezial", "1")));
    let two = book("neu/Spezial.cbz", 6, Some(("Spezial", "2")));
    let one = book("alt/Spezial.cbz", 7, Some(("spezial", "01")));
    let silent = book("x/Spezial.cbz", 8, None);
    let out = h.run(&[group(&keep, &[&two, &one, &silent], Relation::Name)]);
    assert_eq!(out.removed, ["alt/Spezial.cbz", "x/Spezial.cbz"]);
    assert_eq!(out.skipped, skipped(&[("neu/Spezial.cbz", CHANGED)]));
    assert!(two.exists());
    // the veto holds for similar copies too
    let pages = testimg::pages(9, 4, 85);
    let with_info = |rel: &str, number: &str| {
        let mut p = pages.clone();
        p.push(("ComicInfo.xml".into(), comic_info("Serie", number)));
        let path = h.lib.path(rel);
        cbz_stored(&path, &refs(&p));
        h.list(&path);
        path
    };
    let keep = with_info("Serie 1.cbz", "1");
    let vetoed = with_info("Serie 2.cbz", "2");
    let out = h.run(&[group(&keep, &[&vetoed], Relation::Similar)]);
    assert_eq!(out.skipped, skipped(&[("Serie 2.cbz", CHANGED)]));
    assert!(vetoed.exists());
}

#[test]
fn a_trash_that_fails_leaves_the_file_and_never_deletes() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abc");
    let a = h.file("a.cbz", b"abc");
    let b = h.file("b.cbz", b"abc");
    let c = h.file("c.cbz", b"abc");
    let g = [group(&keep, &[&a, &b, &c], Relation::Identical)];
    let calls = AtomicUsize::new(0);
    let out = h.run_with(
        &g,
        8,
        &|id| h.resolve(id),
        &|p| match calls.fetch_add(1, Ordering::SeqCst) {
            // a share without a trash
            0 => Err(FsError::new(FsErrorCode::Io, "no trash here", Some(p))),
            // a trash that crashes
            1 => panic!("the trash crashed"),
            _ => h.trash(p),
        },
        &Control::default(),
    );
    assert_eq!(out.removed, ["c.cbz"]);
    assert_eq!(
        out.skipped,
        skipped(&[
            // the code of the way, as it said it
            ("a.cbz", FsErrorCode::Io),
            ("b.cbz", FsErrorCode::TrashFailed)
        ])
    );
    assert!(
        a.exists() && b.exists() && keep.exists(),
        "no other way to delete"
    );
    assert_eq!(calls.load(Ordering::SeqCst), 3);
}

#[test]
fn a_cancel_stops_before_the_next_copy() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abc");
    let copies: Vec<PathBuf> = (0..5)
        .map(|i| h.file(&format!("c{i}.cbz"), b"abc"))
        .collect();
    let refs: Vec<&Path> = copies.iter().map(|p| p.as_path()).collect();
    let g = [group(&keep, &refs, Relation::Identical)];
    // cancelled before it starts
    let control = Control::default();
    control.cancel();
    let out = h.run_with(&g, 8, &|id| h.resolve(id), &|p| h.trash(p), &control);
    assert!(out.cancelled && out.removed.is_empty() && out.skipped.is_empty());
    // cancelled while the second copy goes
    let control = Control::default();
    let out = h.run_with(
        &g,
        8,
        &|id| h.resolve(id),
        &|p| {
            if p.ends_with("c1.cbz") {
                control.cancel();
            }
            h.trash(p)
        },
        &control,
    );
    assert!(out.cancelled);
    assert_eq!(out.removed, ["c0.cbz", "c1.cbz"]);
    assert!(
        out.skipped.is_empty(),
        "what was not reached is not skipped"
    );
    assert!(copies[2..].iter().all(|c| c.exists()) && keep.exists());
    // cancelled in the middle of a comparison of big files
    let big = vec![7u8; 24 << 20];
    let keep = h.file("big keep.cbz", &big);
    let copy = h.file("big copy.cbz", &big);
    let g = [group(&keep, &[&copy], Relation::Identical)];
    let control = Control::default();
    let out = std::thread::scope(|s| {
        let run = s.spawn(|| h.run_with(&g, 8, &|id| h.resolve(id), &|p| h.trash(p), &control));
        control.cancel();
        run.join().unwrap()
    });
    // (the comparison may have been through already – then the copy went, checked)
    assert!(out.cancelled);
    assert!(keep.exists());
    assert_eq!(out.removed.is_empty(), copy.exists());
}

#[test]
fn a_paused_run_waits_and_says_so() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abc");
    let copy = h.file("copy.cbz", b"abc");
    let g = [group(&keep, &[&copy], Relation::Identical)];
    let control = Control::default();
    control.set_paused(true);
    let out = std::thread::scope(|s| {
        let run = s.spawn(|| h.run_with(&g, 8, &|id| h.resolve(id), &|p| h.trash(p), &control));
        std::thread::sleep(Duration::from_millis(200));
        assert!(!run.is_finished() && copy.exists(), "a paused job waits");
        control.set_paused(false);
        run.join().unwrap()
    });
    assert_eq!(out.removed, ["copy.cbz"]);
    assert!(out.events.iter().any(|e| matches!(
        e,
        DedupeEvent::Progress {
            paused: true,
            done: 0,
            ..
        }
    )));
}

/// What changes between the check and the trash is seen (TOCTOU): `resolve` is asked three
/// times per copy – before its check, for the book to keep and for the copy right before it
/// goes. The hook plays the user who edits a file in that moment.
#[test]
fn changes_during_the_checks_are_seen() {
    let h = Harness::new();
    let keep = h.file("keep.cbz", b"abcdef");
    let a = h.file("a.cbz", b"abcdef");
    let b = h.file("b.cbz", b"abcdef");
    let g = [group(&keep, &[&a, &b], Relation::Identical)];
    // the copy is touched after it was compared: it stays, the next one goes
    let asked = Mutex::new(HashMap::<String, usize>::new());
    let (id_keep, id_a) = (id_of(&keep), id_of(&a));
    let out = h.run_with(
        &g,
        8,
        &|id| {
            let mut asked = asked.lock().unwrap();
            let n = asked.entry(id.to_owned()).or_insert(0);
            *n += 1;
            if id == id_a && *n == 2 {
                touch_back(&a);
            }
            h.resolve(id)
        },
        &|p| h.trash(p),
        &Control::default(),
    );
    assert_eq!(out.removed, ["b.cbz"]);
    assert_eq!(out.skipped, skipped(&[("a.cbz", CHANGED)]));
    assert!(a.exists());
    // the book to keep is edited while a copy is compared: the rest of the group stays
    let b = h.file("b.cbz", b"abcdef");
    let c = h.file("c.cbz", b"abcdef");
    let g = [group(&keep, &[&a, &b, &c], Relation::Identical)];
    let asked = AtomicUsize::new(0);
    let out = h.run_with(
        &g,
        8,
        &|id| {
            // 1: keep of the group; 2: keep again after `a` was checked – it goes; 3: for `b`
            if id == id_keep && asked.fetch_add(1, Ordering::SeqCst) == 2 {
                fs::write(&keep, b"ABCDEF").unwrap();
            }
            h.resolve(id)
        },
        &|p| h.trash(p),
        &Control::default(),
    );
    assert_eq!(out.removed, ["a.cbz"]);
    assert_eq!(
        out.skipped,
        skipped(&[("b.cbz", CHANGED), ("c.cbz", CHANGED)])
    );
    assert!(b.exists() && c.exists());
    // a book that left the list in between (another scan) is not removed any more
    let keep = h.file("keep2.cbz", b"abcdef");
    let d = h.file("d.cbz", b"abcdef");
    let g = [group(&keep, &[&d], Relation::Identical)];
    let id_d = id_of(&d);
    let asked = AtomicUsize::new(0);
    let out = h.run_with(
        &g,
        8,
        &|id| {
            if id == id_d && asked.fetch_add(1, Ordering::SeqCst) == 1 {
                return None;
            }
            h.resolve(id)
        },
        &|p| h.trash(p),
        &Control::default(),
    );
    assert_eq!(out.skipped, skipped(&[("d.cbz", CHANGED)]));
    assert!(d.exists());
}

/// Review 042 #1: without an identity nothing is removed; another mount of the same file
/// (other device, same file number, size, time) is refused.
#[test]
fn unknown_or_possibly_same_identity_is_refused() {
    let k = FileStamp {
        id: (1, 42),
        links: 1,
        size: 9,
        modified_ns: Some(5),
        changed_ns: None,
    };
    assert!(may_be_same_file(Some(&k), None));
    assert!(may_be_same_file(None, Some(&k)));
    assert!(may_be_same_file(None, None));
    assert!(may_be_same_file(Some(&k), Some(&k)));
    let other_mount = FileStamp { id: (2, 42), ..k };
    assert!(may_be_same_file(Some(&k), Some(&other_mount)));
    let other = FileStamp { id: (1, 43), ..k };
    assert!(!may_be_same_file(Some(&k), Some(&other)));
}

#[test]
fn the_contract_with_the_frontend() {
    let groups: Vec<DedupeGroup> = serde_json::from_value(json!([{
        "keep": { "bookId": "0123456789abcdef", "size": 10, "modifiedMs": 5 },
        "remove": [
            { "bookId": "fedcba9876543210", "size": 10, "modifiedMs": 7, "relation": "identical" },
            { "bookId": "00000000000000aa", "size": 9, "relation": "similar" },
            { "bookId": "00000000000000bb", "size": 8, "modifiedMs": null, "relation": "name",
              "twin": { "bookId": "00000000000000cc", "size": 8 } }
        ]
    }]))
    .unwrap();
    assert_eq!(groups[0].keep.modified_ms, Some(5));
    assert_eq!(
        groups[0].remove[0],
        RemoveCopy {
            copy: Shown {
                book_id: "fedcba9876543210".into(),
                size: 10,
                modified_ms: Some(7)
            },
            relation: Relation::Identical,
            twin: None
        }
    );
    assert_eq!(
        (
            groups[0].remove[1].relation,
            groups[0].remove[1].copy.modified_ms
        ),
        (Relation::Similar, None)
    );
    assert_eq!(groups[0].remove[2].relation, Relation::Name);
    let twin = groups[0].remove[2].twin.as_ref().unwrap();
    assert_eq!((twin.book_id.as_str(), twin.size), ("00000000000000cc", 8));
    // paths, negative sizes or unknown relations are no request
    for bad in [
        json!([{ "keep": { "path": "/a", "size": 1 }, "remove": [] }]),
        json!([{ "keep": { "bookId": "a", "size": -1 }, "remove": [] }]),
        json!([{ "keep": { "bookId": "a", "size": 1 },
            "remove": [{ "bookId": "b", "size": 1, "relation": "whatever" }] }]),
        json!([{ "keep": { "bookId": "a", "size": 1 }, "remove": [{ "bookId": "b", "size": 1 }] }]),
    ] {
        assert!(
            serde_json::from_value::<Vec<DedupeGroup>>(bad.clone()).is_err(),
            "{bad}"
        );
    }
    assert_eq!(
        serde_json::to_value(DedupeEvent::Progress {
            done: 1,
            total: 3,
            bytes_freed: 1234,
            paused: false
        })
        .unwrap(),
        json!({ "kind": "progress", "done": 1, "total": 3, "bytesFreed": 1234, "paused": false })
    );
    assert_eq!(
        serde_json::to_value(DedupeEvent::Done {
            removed: vec!["fedcba9876543210".into()],
            skipped: vec![Skipped {
                book_id: "00000000000000aa".into(),
                code: FsErrorCode::DuplicateChanged
            }],
            covers_left: 2,
            cancelled: false
        })
        .unwrap(),
        json!({ "kind": "done", "removed": ["fedcba9876543210"],
            "skipped": [{ "bookId": "00000000000000aa", "code": "duplicate_changed" }],
            "coversLeft": 2, "cancelled": false })
    );
    assert_eq!(
        serde_json::to_value(DedupeEvent::Failed {
            error: FsError::new(FsErrorCode::TrashFailed, "x", None)
        })
        .unwrap(),
        json!({ "kind": "failed", "error": { "code": "trash_failed", "message": "x", "path": null } })
    );
}

// --- review 010 (07.12.2026) -----------------------------------------------------------------

/// Review 010 #1: two volumes that start with the same pages look alike to the fingerprint –
/// names that differ only in a number say they are other volumes.
#[test]
fn volumes_that_differ_only_in_their_number_are_never_similar_copies() {
    let h = Harness::new();
    let book = |rel: &str, tail: u32| {
        let mut pages = testimg::pages(1, 4, 85);
        pages.push(("Heft ä/page5.jpg".into(), testimg::page(tail, 5, 85)));
        let path = h.lib.path(rel);
        build::cbz(&path, &refs(&pages));
        h.list(&path);
        path
    };
    let keep = book("Serie 01.cbz", 20);
    let other = book("Serie 02.cbz", 30);
    let again = book("alt/Serie 1 (Digital).cbz", 20);
    let out = h.run(&[group(&keep, &[&other, &again], Relation::Similar)]);
    assert_eq!(out.removed, ["alt/Serie 1 (Digital).cbz"]);
    assert_eq!(out.skipped, skipped(&[("Serie 02.cbz", CHANGED)]));
    assert!(other.exists());
}

/// Review 010 #2: for the same name alone both must be books that can be read, of about the
/// same length – a broken download named like the book vouches for nothing.
#[test]
fn a_name_match_needs_two_readable_books_of_the_same_length() {
    let h = Harness::new();
    let real = |rel: &str, variant: u32, pages: u32| {
        let path = h.lib.path(rel);
        build::cbz(&path, &refs(&testimg::pages(variant, pages, 80)));
        h.list(&path);
        path
    };
    // the book to keep is no book at all
    let junk = h.file("Downloads/Band 01.cbz", b"PK\x03\x04 nothing");
    let intact = real("Serie/Band 1.cbz", 1, 3);
    let out = h.run(&[group(&junk, &[&intact], Relation::Name)]);
    assert!(out.removed.is_empty(), "{:?}", out.removed);
    assert!(intact.exists());
    // the copy is no book: nothing to compare either
    let keep = real("Heft 7.cbz", 2, 3);
    let broken = h.file("alt/Heft 07.cbz", b"PK\x03\x04 nothing");
    let out = h.run(&[group(&keep, &[&broken], Relation::Name)]);
    assert!(out.removed.is_empty() && broken.exists());
    // the same name, a very different length: another book
    let long = real("alt/Heft_7.cbz", 3, 9);
    let near = real("neu/Heft 7.cbz", 4, 4);
    let out = h.run(&[group(&keep, &[&long, &near], Relation::Name)]);
    assert_eq!(out.removed, ["neu/Heft 7.cbz"]);
    assert_eq!(out.skipped, skipped(&[("alt/Heft_7.cbz", CHANGED)]));
    assert!(long.exists() && keep.exists());
    assert_eq!(h.trashed(), 1);
}

/// Review 010 #6: when the book to keep is gone after a copy went to the trash (two ways to one
/// file the identity check could not see), the job stops – the damage stays at one file.
#[test]
fn the_job_stops_when_the_book_to_keep_vanishes_with_a_copy() {
    let h = Harness::new();
    let keep = h.file("a/Eins.cbz", b"same content");
    let copy = h.file("b/Eins.cbz", b"same content");
    let keep2 = h.file("a/Zwei.cbz", b"other content");
    let copy2 = h.file("b/Zwei.cbz", b"other content");
    let gone = h.lib.path("gone.cbz");
    let events = Mutex::new(Vec::new());
    run(
        &[
            group(&keep, &[&copy], Relation::Identical),
            group(&keep2, &[&copy2], Relation::Identical),
        ],
        8,
        &|id| h.resolve(id),
        // a trash that takes the book to keep along (as if both names were one file)
        &Away {
            book: &|p| {
                h.trash(p)?;
                if p == copy.as_path() {
                    fs::rename(&keep, &gone).unwrap();
                }
                Ok(())
            },
            covers: &|_| panic!("no image after the job stopped"),
            for_good: false,
        },
        &Control::default(),
        &|e| events.lock().unwrap().push(e),
    );
    let events = events.into_inner().unwrap();
    assert!(
        matches!(events.last(), Some(DedupeEvent::Failed { .. })),
        "{:?}",
        events.last()
    );
    assert!(
        keep2.exists() && copy2.exists(),
        "the next group was not touched"
    );
    assert_eq!(h.trashed(), 1);
}

// --- the same volume in another scan (design 018 C.1) ----------------------------------------

fn listed(h: &Harness, rel: &str, pages: &[(String, Vec<u8>)]) -> PathBuf {
    let path = h.lib.path(rel);
    build::cbz(&path, &refs(pages));
    h.list(&path);
    path
}

#[test]
fn another_scan_goes_only_when_all_pages_still_say_so() {
    use crate::duplicates::tests::{numbered, plates};
    let h = Harness::new();
    let keep = listed(&h, "Band 1.cbz", &plates(0..12, 150, 90));
    // another scan: other pixels, another title, one page lost
    let mut other = plates(0..12, 170, 60);
    other[0] = plates(900..901, 170, 60).remove(0);
    other.remove(6);
    let same = listed(&h, "b/Band_01_(neu).cbz", &numbered(other));
    let half = listed(&h, "b/Band 1 halb.cbz", &plates(6..18, 150, 90));
    let part = listed(&h, "b/Band 1 Teil.cbz", &plates(0..5, 150, 90));
    let few = listed(&h, "b/Band 1 kurz.cbz", &plates(0..4, 150, 90));
    let junk = h.file("b/junk.cbz", b"PK\x03\x04 nothing");
    let out = h.run(&[group(
        &keep,
        &[&half, &same, &part, &few, &junk],
        Relation::Scan,
    )]);
    assert_eq!(out.removed, ["b/Band_01_(neu).cbz"]);
    assert_eq!(
        out.skipped,
        skipped(&[
            ("b/Band 1 halb.cbz", CHANGED),
            ("b/Band 1 Teil.cbz", CHANGED),
            ("b/Band 1 kurz.cbz", CHANGED),
            ("b/junk.cbz", CHANGED),
        ])
    );
    assert!(keep.exists() && half.exists());
    // the names say another volume: 11 of 12 is sure enough, 10 of 12 is not
    for (n, gone) in [(11, true), (10, false)] {
        let mut pages = plates(0..n, 170, 60);
        pages.extend(plates(800..800 + 12 - n, 170, 60));
        let next = listed(&h, "Band 2.cbz", &numbered(pages));
        let out = h.run(&[group(&keep, &[&next], Relation::Scan)]);
        assert_eq!(out.removed.len() == 1, gone, "{n}: {:?}", out.skipped);
    }
    // ComicInfo names another number: never
    let mut told = plates(0..12, 150, 80);
    told.push(("ComicInfo.xml".into(), comic_info("Band", "2")));
    let mut told_keep = plates(0..12, 150, 90);
    told_keep.push(("ComicInfo.xml".into(), comic_info("Band", "1")));
    let (a, b) = (listed(&h, "x.cbz", &told_keep), listed(&h, "y.cbz", &told));
    let out = h.run(&[group(&a, &[&b], Relation::Scan)]);
    assert_eq!(out.skipped, skipped(&[("y.cbz", CHANGED)]));
}

/// The book to keep has pages nobody can read, the copy has them: the copy stays (review 018 H1).
#[test]
fn a_damaged_book_is_never_kept_for_a_whole_one() {
    use crate::duplicates::tests::plates;
    let h = Harness::new();
    let mut damaged = plates(0..12, 170, 60);
    damaged[11].1 = b"\xff\xd8\xff no picture".to_vec();
    let bad = listed(&h, "bad.cbz", &damaged);
    let good = listed(&h, "good.cbz", &plates(0..12, 150, 90));
    let out = h.run(&[group(&bad, &[&good], Relation::Scan)]);
    assert_eq!(out.skipped, skipped(&[("good.cbz", CHANGED)]));
    // the other way round it goes
    let out = h.run(&[group(&good, &[&bad], Relation::Scan)]);
    assert_eq!(out.removed, ["bad.cbz"]);
}

/// One in the other, or parts of it: a request that says so is refused as a whole.
#[test]
fn contained_and_partial_are_never_accepted() {
    let h = Harness::new();
    let keep = h.file("a.cbz", b"the same");
    let copy = h.file("b.cbz", b"the same");
    let good = h.file("c.cbz", b"the same");
    for relation in [Relation::Contained, Relation::Partial] {
        let groups = [
            group(&keep, &[&good], Relation::Identical),
            group(&copy, &[&h.file("d.cbz", b"the same")], relation),
        ];
        assert!(validate(&groups).is_err(), "{relation:?}");
        // the job itself refuses it too, and nothing went
        let sent = Mutex::new(Vec::new());
        run(
            &groups,
            8,
            &|id| h.resolve(id),
            &Away {
                book: &|p| h.trash(p),
                covers: &|_| 0,
                for_good: false,
            },
            &Control::default(),
            &|e| sent.lock().unwrap().push(e),
        );
        assert!(matches!(
            sent.lock().unwrap().last(),
            Some(DedupeEvent::Failed { .. })
        ));
        assert_eq!(h.trashed(), 0);
    }
    assert!(good.exists());
}

/// Design 018 C: the code of what failed is told, and the images of a book go after it – never
/// those of a book that stayed; what could not go is a note.
#[test]
fn the_way_says_why_and_images_follow_only_a_book_that_went() {
    let h = Harness::new();
    let keep = h.file("a.cbz", b"same content");
    let taken = h.file("taken.cbz", b"same content");
    let goes = h.file("goes.cbz", b"same content");
    let panics = h.file("panics.cbz", b"same content");
    let asked = Mutex::new(Vec::new());
    let events = Mutex::new(Vec::new());
    run(
        &[group(&keep, &[&taken, &goes, &panics], Relation::Identical)],
        8,
        &|id| h.resolve(id),
        &Away {
            book: &|p| {
                if p == taken.as_path() {
                    return Err(FsError::new(FsErrorCode::AlreadyExists, "x", None));
                }
                h.trash(p)
            },
            covers: &|p| {
                assert!(!p.exists(), "the book went first");
                asked.lock().unwrap().push(p.to_path_buf());
                if p == panics.as_path() {
                    panic!("an image that breaks");
                }
                2
            },
            for_good: false,
        },
        &Control::default(),
        &|e| events.lock().unwrap().push(e),
    );
    assert_eq!(*asked.lock().unwrap(), [goes.clone(), panics.clone()]);
    assert_eq!(
        events.lock().unwrap().last(),
        Some(&DedupeEvent::Done {
            removed: vec![id_of(&goes), id_of(&panics)],
            skipped: vec![Skipped {
                book_id: id_of(&taken),
                code: FsErrorCode::AlreadyExists
            }],
            covers_left: 3,
            cancelled: false
        })
    );
    assert!(taken.exists() && keep.exists());
}

#[test]
fn a_server_takes_only_certain_copies() {
    let h = Harness::new();
    let (a, b) = (h.file("a.cbz", b"x"), h.file("b.cbz", b"x"));
    let ok = |r| only_certain(&[group(&a, &[&b], r)]).is_ok();
    assert!(ok(Relation::Identical) && ok(Relation::Scan));
    for r in [
        Relation::Similar,
        Relation::Name,
        Relation::Contained,
        Relation::Partial,
    ] {
        assert!(!ok(r), "{r:?}");
    }
}
