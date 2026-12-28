//! Tests of the job `duplicates` (design 010 §4): events, the cache file, the guard.

use super::*;
use crate::book::tests::build;
use crate::duplicates::cache::{Key, Known};
use crate::duplicates::model::{CacheKept, DupGroup, DupStats, Relation};
use crate::duplicates::tests::{EXTENSIONS, Lib, lib, refs, testimg};
use crate::error::FsErrorCode;
use crate::platform::file_stamp;
use std::fs;
use std::path::PathBuf;
use std::time::{Duration, SystemTime};

const CATEGORY: &str = "c0000000000a1";

struct Fixture {
    lib: Lib,
    cache: tempfile::TempDir,
    target: Target,
}

fn fixture() -> Fixture {
    let lib = lib();
    let target = Target {
        category_id: CATEGORY.into(),
        base_dir: lib.root.to_string_lossy().into_owned(),
        extensions: EXTENSIONS.iter().map(|e| (*e).to_owned()).collect(),
        live_categories: vec![CATEGORY.into()],
        only: None,
    };
    Fixture {
        lib,
        cache: tempfile::tempdir().unwrap(),
        target,
    }
}

fn run_job(f: &Fixture, options: &DupOptions) -> Vec<DupEvent> {
    run_guarded(f, options, &|_| true)
}

fn run_guarded(
    f: &Fixture,
    options: &DupOptions,
    allowed: &(dyn Fn(&Path) -> bool + Sync),
) -> Vec<DupEvent> {
    let events = Mutex::new(Vec::new());
    run(
        &f.target,
        f.cache.path(),
        options,
        allowed,
        &|_| None,
        &Control::default(),
        &|e| events.lock().unwrap().push(e),
    );
    events.into_inner().unwrap()
}

fn done(events: &[DupEvent]) -> (Vec<DupGroup>, DupStats, bool) {
    match events.last() {
        Some(DupEvent::Done {
            groups,
            stats,
            cancelled,
            ..
        }) => (groups.clone(), stats.clone(), *cancelled),
        other => panic!("no done: {other:?}"),
    }
}

/// Three kinds of duplicates and a broken book.
fn collection(l: &Lib) {
    let pages = testimg::pages(1, 4, 85);
    build::cbz(&l.path("Asterix 01.cbz"), &refs(&pages));
    fs::copy(l.path("Asterix 01.cbz"), l.path("alt/Kopie ä 🦸.cbz")).unwrap();
    build::cbt(&l.path("neu/Asterix 01 neu.cbt"), &refs(&pages));
    build::cbz(&l.path("Band 01.cbz"), &refs(&testimg::pages(2, 4, 85)));
    build::cb7(
        &l.path("Band_1.cb7"),
        &refs(&testimg::pages(3, 4, 85)),
        false,
    );
    build::cbz(&l.path("Einzeln.cbz"), &refs(&testimg::pages(4, 4, 85)));
    fs::write(l.path("kaputt.cbz"), b"PK\x03\x04 nothing").unwrap();
}

fn all_files(dir: &Path) -> Vec<PathBuf> {
    let mut out = Vec::new();
    let mut todo = vec![dir.to_path_buf()];
    while let Some(d) = todo.pop() {
        for e in fs::read_dir(d).unwrap() {
            let p = e.unwrap().path();
            if p.is_dir() {
                todo.push(p);
            } else {
                out.push(p);
            }
        }
    }
    out.sort();
    out
}

/// The files the cache lies in.
fn parts(f: &Fixture) -> Vec<PathBuf> {
    let Ok(categories) = fs::read_dir(f.cache.path().join(store::DIR_NAME)) else {
        return Vec::new();
    };
    let mut out: Vec<PathBuf> = categories
        .flat_map(|c| fs::read_dir(c.unwrap().path()).unwrap())
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .collect();
    out.sort();
    out
}

fn cached_text(f: &Fixture) -> String {
    let parts = parts(f);
    parts
        .iter()
        .map(|p| fs::read_to_string(p).unwrap())
        .collect()
}

#[test]
fn from_listing_to_done_with_no_full_path_in_any_event() {
    let f = fixture();
    collection(&f.lib);
    let before = all_files(&f.lib.root);
    let events = run_job(&f, &DupOptions::default());
    assert!(
        matches!(
            events[0],
            DupEvent::Progress {
                phase: DupPhase::Listing,
                done: 0,
                ..
            }
        ),
        "{:?}",
        events[0]
    );
    let (groups, stats, cancelled) = done(&events);
    assert!(!cancelled);
    assert_eq!(stats.books, 7);
    let kinds: Vec<(Relation, usize)> = groups.iter().map(|g| (g.kind, g.members.len())).collect();
    assert_eq!(kinds, [(Relation::Similar, 3), (Relation::Name, 2)]);
    let Some(DupEvent::Done { error_list, .. }) = events.last() else {
        unreachable!()
    };
    assert_eq!(error_list.len(), 1);
    assert_eq!(
        (error_list[0].rel_path.as_str(), error_list[0].code),
        ("kaputt.cbz", FsErrorCode::ArchiveError)
    );
    // only `relPath` and ids leave the backend
    let root = f.lib.root.to_string_lossy().into_owned();
    let tmp = f.lib.root.parent().unwrap().to_string_lossy().into_owned();
    for e in &events {
        let json = serde_json::to_string(e).unwrap();
        assert!(!json.contains(&root) && !json.contains(&tmp), "{json}");
    }
    assert!(events.iter().any(|e| matches!(
        e,
        DupEvent::Progress {
            current_file: Some(_),
            ..
        }
    )));
    // the cache is in the app cache; the comic folder is as it was
    assert_eq!(parts(&f).len(), 1);
    assert_eq!(all_files(&f.lib.root), before);
}

#[test]
fn the_second_run_opens_no_book() {
    let f = fixture();
    collection(&f.lib);
    let (groups, first, _) = done(&run_job(&f, &DupOptions::default()));
    // 6 files with their own bytes are fingerprinted (the copy is not), the pair was hashed
    assert_eq!(
        (first.hashed, first.fingerprinted, first.from_cache),
        (2, 6, 0)
    );
    let (again, second, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(again, groups);
    assert_eq!(
        (second.hashed, second.fingerprinted, second.from_cache),
        (0, 0, 7),
        "nothing is read twice – the broken book is remembered too"
    );
    // a book changes (its time): it is read again, the others are not
    let changed = f.lib.path("Einzeln.cbz");
    fs::File::options()
        .write(true)
        .open(&changed)
        .unwrap()
        .set_modified(SystemTime::now() - Duration::from_secs(3600))
        .unwrap();
    let (_, third, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(
        (third.hashed, third.fingerprinted, third.from_cache),
        (0, 1, 6)
    );
    // another size: again
    build::cbz(&changed, &refs(&testimg::pages(5, 5, 85)));
    let (_, fourth, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!((fourth.fingerprinted, fourth.from_cache), (1, 6));
    // a book that is gone leaves the cache with the next run
    fs::remove_file(&changed).unwrap();
    done(&run_job(&f, &DupOptions::default()));
    let text = cached_text(&f);
    assert!(!text.contains("Einzeln"), "{text}");
    assert!(text.contains("Asterix 01.cbz"));

    // a broken cache file: kept aside, the run reads everything again and writes a new one
    let file = parts(&f).pop().unwrap();
    fs::write(&file, "{ not json").unwrap();
    let (broken_groups, fifth, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(broken_groups.len(), 2);
    assert_eq!(
        (fifth.hashed, fifth.fingerprinted, fifth.from_cache),
        (2, 5, 0)
    );
    assert!(file.with_extension("json.bad").is_file());
    assert!(serde_json::from_str::<serde_json::Value>(&cached_text(&f)).is_ok());
    // a forged cache cannot make two books "the same" beyond the result list: the entries are
    // only believed for the exact state of a file – and never by the job that removes copies
    let (_, sixth, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!((sixth.hashed, sixth.fingerprinted), (0, 0));
}

#[test]
fn a_cancelled_run_keeps_what_it_read() {
    let f = fixture();
    collection(&f.lib);
    let control = Control::default();
    let events = Mutex::new(Vec::new());
    run(
        &f.target,
        f.cache.path(),
        &DupOptions::default(),
        &|_| true,
        &|_| None,
        &control,
        &|e| {
            if matches!(
                e,
                DupEvent::Progress {
                    phase: DupPhase::Fingerprinting,
                    ..
                }
            ) {
                control.cancel();
            }
            events.lock().unwrap().push(e);
        },
    );
    let (groups, _, cancelled) = done(&events.into_inner().unwrap());
    assert!(cancelled);
    // the two files with the same bytes were compared by then (design 018 D.1)
    assert_eq!(groups.len(), 1);
    assert_eq!(groups[0].kind, Relation::Identical);
    // the next run finds in the cache what was read
    let (groups, stats, cancelled) = done(&run_job(&f, &DupOptions::default()));
    assert!(!cancelled);
    assert_eq!(groups.len(), 2);
    assert_eq!(stats.hashed, 0);
}

/// Design 018 E8: the open folder only – and the cache keeps the rest.
#[test]
fn only_the_books_that_were_asked_for() {
    let mut f = fixture();
    collection(&f.lib);
    let books = crate::duplicates::tests::scan(&f.lib.root);
    let id = |rel: &str| books.iter().find(|b| b.rel_path == rel).unwrap().id.clone();
    let (_, all, _) = done(&run_job(&f, &DupOptions::default()));
    f.target.only = Some(
        [
            id("Asterix 01.cbz"),
            id("neu/Asterix 01 neu.cbt"),
            "x".into(),
        ]
        .into(),
    );
    let (groups, stats, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(stats.books, 2);
    assert_eq!(groups.len(), 1);
    assert_eq!(groups[0].members.len(), 2);
    f.target.only = None;
    let (_, again, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!((again.hashed, again.fingerprinted), (0, 0));
    assert_eq!(again.books, all.books);
}

/// On a network share the guard costs time for every book: with 79 300 books a search of one
/// series of 20 stood still for minutes, and could not be cancelled.
#[test]
fn the_guard_looks_only_at_the_books_that_were_asked_for() {
    let mut f = fixture();
    collection(&f.lib);
    let books = crate::duplicates::tests::scan(&f.lib.root);
    let wanted = books.iter().find(|b| b.rel_path == "Asterix 01.cbz");
    let wanted = wanted.unwrap().clone();
    f.target.only = Some([wanted.id].into());
    let asked = Mutex::new(Vec::new());
    let events = run_guarded(&f, &DupOptions::default(), &|p| {
        asked.lock().unwrap().push(p.to_path_buf());
        true
    });
    assert_eq!(done(&events).1.books, 1);
    assert_eq!(*asked.lock().unwrap(), [PathBuf::from(&wanted.path)]);
}

/// A minute without a word looks like a search that hangs.
#[test]
fn the_time_goes_on_while_the_list_is_checked() {
    let f = fixture();
    collection(&f.lib);
    let events = run_guarded(&f, &DupOptions::default(), &|_| {
        std::thread::sleep(Duration::from_millis(200));
        true
    });
    let before: Vec<u64> = events
        .iter()
        .map_while(|e| match e {
            DupEvent::Progress {
                total: 0,
                elapsed_ms,
                ..
            } => Some(*elapsed_ms),
            _ => None,
        })
        .collect();
    assert!(before.len() >= 2, "{before:?}");
    assert!(before.last().unwrap() >= &400, "{before:?}");
}

#[test]
fn a_cancel_does_not_wait_for_the_guard() {
    let f = fixture();
    collection(&f.lib);
    let control = Control::default();
    let asked = std::sync::atomic::AtomicUsize::new(0);
    let events = Mutex::new(Vec::new());
    run(
        &f.target,
        f.cache.path(),
        &DupOptions::default(),
        &|_| {
            asked.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
            control.cancel();
            true
        },
        &|_| None,
        &control,
        &|e| events.lock().unwrap().push(e),
    );
    assert_eq!(asked.into_inner(), 1);
    let (groups, _, cancelled) = done(&events.into_inner().unwrap());
    assert!(cancelled && groups.is_empty());
}

#[test]
fn the_save_clock_counts_working_time_and_a_pause() {
    let s = Duration::from_secs;
    let mut c = SaveClock::new(s(180));
    assert!(!c.due(s(0), false));
    assert!(!c.due(s(179), false));
    assert!(c.due(s(180), false));
    assert!(!c.due(s(181), false));
    // paused: once, however long it lasts (working time stands still)
    assert!(c.due(s(200), true));
    assert!(!c.due(s(200), true));
    assert!(!c.due(s(201), false));
    // counted from the last save
    assert!(!c.due(s(379), false));
    assert!(c.due(s(380), false));
}

/// What the cache in `dir` knows about every book of the fixture.
fn saved(f: &Fixture, dir: &Path) -> Vec<Option<Known>> {
    let live = HashSet::from([CATEGORY]);
    let (cache, _) = store::load(dir, CATEGORY, &live, Limits::default());
    all_files(&f.lib.root)
        .into_iter()
        .map(|path| {
            let key = Key::of(&file_stamp(&path)?)?;
            cache.get(path.to_str()?, &key).cloned()
        })
        .collect()
}

/// Design 018 D.5: a run that never gets to its end leaves what it had read.
#[test]
fn a_run_that_dies_leaves_the_last_interval() {
    let f = fixture();
    collection(&f.lib);
    // what an undisturbed run leaves
    let elsewhere = tempfile::tempdir().unwrap();
    run(
        &f.target,
        elsewhere.path(),
        &DupOptions::default(),
        &|_| true,
        &|_| None,
        &Control::default(),
        &|_| {},
    );
    let all = saved(&f, elsewhere.path());
    assert!(all.iter().all(Option::is_some));
    let control = Control::default();
    let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        run_saving(
            &f.target,
            f.cache.path(),
            &DupOptions::default(),
            &|_| true,
            &|_| None,
            &control,
            Duration::from_millis(1),
            &|e| {
                // everything is read; once the saver had its turn, the job dies – however slow
                // the machine is (400 ms were not enough for a runner of the CI)
                if matches!(
                    e,
                    DupEvent::Progress {
                        phase: DupPhase::Grouping,
                        ..
                    }
                ) {
                    let until = std::time::Instant::now() + Duration::from_secs(60);
                    while saved(&f, f.cache.path()) != all && std::time::Instant::now() < until {
                        std::thread::sleep(Duration::from_millis(20));
                    }
                    panic!("the container stops");
                }
            },
        )
    }));
    assert!(outcome.is_err());
    let (_, stats, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(
        (stats.hashed, stats.fingerprinted, stats.from_cache),
        (0, 0, 7)
    );
}

#[test]
fn a_cache_that_cannot_be_written_does_not_stop_the_search() {
    let f = fixture();
    collection(&f.lib);
    // a file in the place of the folder
    let place = f.cache.path().join(store::DIR_NAME);
    fs::write(&place, "x").unwrap();
    let events = Mutex::new(Vec::new());
    run_saving(
        &f.target,
        f.cache.path(),
        &DupOptions::default(),
        &|_| true,
        &|_| None,
        &Control::default(),
        Duration::from_millis(1),
        &|e| events.lock().unwrap().push(e),
    );
    let (groups, stats, cancelled) = done(&events.into_inner().unwrap());
    assert!(!cancelled);
    assert_eq!(groups.len(), 2);
    assert_eq!(stats.cache_kept, CacheKept::None);
    fs::remove_file(&place).unwrap();
    let (_, stats, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(stats.cache_kept, CacheKept::All);
}

#[test]
fn books_the_guard_refuses_are_not_read() {
    let f = fixture();
    collection(&f.lib);
    let refused = f.lib.path("alt/Kopie ä 🦸.cbz");
    let events = run_guarded(&f, &DupOptions::default(), &|p| p != refused);
    let (groups, stats, _) = done(&events);
    assert_eq!(stats.books, 6);
    // without the copy there is nothing with the same bytes
    assert_eq!(stats.hashed, 0);
    assert!(
        groups
            .iter()
            .flat_map(|g| &g.members)
            .all(|m| m.relation != Relation::Identical)
    );
    let text = cached_text(&f);
    assert!(!text.contains("Kopie"), "not even in the cache: {text}");
}

#[test]
fn a_category_that_cannot_be_read_fails_without_its_path() {
    let mut f = fixture();
    f.target.base_dir = f
        .lib
        .root
        .join("gibt es nicht")
        .to_string_lossy()
        .into_owned();
    let events = run_job(&f, &DupOptions::default());
    match events.last() {
        Some(DupEvent::Failed { error }) => {
            assert_eq!(error.code, FsErrorCode::NotFound);
            assert_eq!(error.path, None);
            assert!(!error.message.contains("gibt es nicht"));
        }
        other => panic!("{other:?}"),
    }
    assert!(parts(&f).is_empty());
}

/// The books come from the scan cache when there is one – with their ComicInfo (design 011):
/// the veto against other volumes works on it.
#[test]
fn the_scan_cache_brings_the_comic_info_for_the_veto() {
    use crate::comic_info::BookMeta;
    use crate::scan_cache::{self, ScanCache};
    let f = fixture();
    build::cbz(
        &f.lib.path("a/Sonderband.cbz"),
        &refs(&testimg::pages(1, 3, 85)),
    );
    build::cbt(
        &f.lib.path("b/Sonderband.cbt"),
        &refs(&testimg::pages(2, 3, 85)),
    );
    // no scan cache: a walk, the same name → a suggestion
    let (groups, _, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(groups.len(), 1);
    assert_eq!(groups[0].kind, Relation::Name);
    // the scan read ComicInfo: two numbers of a series
    let (mut books, stats) = crate::scan::scan(&f.lib.root, &f.target.extensions).unwrap();
    for (book, number) in books.iter_mut().zip(["1", "2"]) {
        book.meta = Some(Box::new(BookMeta {
            series: Some("Sonderband".into()),
            number: Some(number.into()),
            ..BookMeta::default()
        }));
    }
    let mut extensions = f.target.extensions.clone();
    extensions.sort();
    scan_cache::write(
        f.cache.path(),
        &ScanCache {
            version: scan_cache::VERSION,
            base_dir: f.target.base_dir.clone(),
            book_extensions: extensions,
            scanned_at: 0,
            books,
            stats,
        },
    )
    .unwrap();
    let (groups, stats, _) = done(&run_job(&f, &DupOptions::default()));
    assert_eq!(stats.books, 2);
    assert!(groups.is_empty(), "{groups:?}");
}
