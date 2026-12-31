//! A new order for series folders through the app (design 022): the plan by id, and that
//! nothing known of a book is lost when its folder moves.

use super::super::filing::tests::{code, finish, quiet, server, write};
use super::super::tests::{Fixture, cached_duplicates, cover, find_duplicates, scan};
use super::super::{Options, lock};
use super::*;
use crate::cover::CoverState;
use crate::duplicates::cache::Key;
use crate::duplicates::tests::{cbz_stored, plates, refs};
use crate::jobs::filing::regroup::RegroupPlan;
use crate::jobs::filing::{Discard, FileBook, FilingEvent, Orders, Plan, Source};
use crate::model::BookEntry;
use crate::scan::book_id;
use crate::scan_cache;
use std::path::{Path, PathBuf};

fn planned(f: &Fixture, cat: &str, shape: Option<Shape>, undo: bool) -> Arc<Plan> {
    let end = finish(f, |sink| {
        f.core.start_regroup_plan(cat, None, shape, undo, sink)
    });
    match end {
        FilingEvent::Planned { plan } => plan,
        other => panic!("{other:?}"),
    }
}

fn details(plan: &Plan) -> &RegroupPlan {
    plan.regroup.as_ref().unwrap()
}

fn all(plan: &Plan) -> Orders {
    Orders {
        file: Vec::new(),
        groups: Vec::new(),
        discard: Discard::Delete,
        folders: details(plan).folders.iter().map(|f| f.id.clone()).collect(),
        series: Vec::new(),
    }
}

fn carry_out(f: &Fixture, plan: &Plan) -> usize {
    let end = finish(f, |sink| f.core.start_filing(&plan.id, &all(plan), sink));
    let FilingEvent::Done { filed, skipped, .. } = end else {
        panic!("{end:?}");
    };
    assert!(skipped.is_empty(), "{skipped:?}");
    filed.len()
}

const INFO: &str = "<?xml version=\"1.0\"?><ComicInfo><Series>Hägar</Series></ComicInfo>";

/// A book of 12 pages with a `ComicInfo.xml`.
fn comic(f: &Fixture, rel: &str, n: u32) -> PathBuf {
    let path = write(f, rel, b"");
    let pages = plates(n * 100..n * 100 + 12, 60, 80);
    let mut entries = refs(&pages);
    entries.push(("ComicInfo.xml", INFO.as_bytes().to_vec()));
    cbz_stored(&path, &entries);
    path
}

fn listed(f: &Fixture, cat: &str) -> Vec<BookEntry> {
    let c = f.core.find_category(cat).unwrap();
    scan_cache::read(&f.core.dirs().cache, &c.base_dir, &c.book_extensions)
        .unwrap()
        .books
}

/// What is known of the book at `path` without opening it.
fn known(f: &Fixture, cat: &str, path: &Path) -> (bool, usize, bool, bool) {
    let c = f.core.find_category(cat).unwrap();
    let covers = c.thumbs_dims.iter();
    let covers = covers
        .filter(|dim| f.core.covers().state(path, dim).unwrap() == CoverState::Present)
        .count();
    let text = path.to_string_lossy();
    let position = lock(&f.core.reading)
        .as_ref()
        .is_some_and(|r| r.books.contains_key(&book_id(&text)));
    let live = [cat].into();
    let (cache, _) = crate::duplicates::cache::store::load(
        &f.core.dirs().cache,
        cat,
        &live,
        crate::duplicates::cache::store::Limits::default(),
    );
    let key = Key::of(&crate::platform::file_stamp(path).unwrap()).unwrap();
    let print = cache.get(&text, &key).is_some();
    let meta = listed(f, cat)
        .iter()
        .find(|b| b.path == text)
        .is_some_and(|b| b.meta.as_ref().is_some_and(|m| m.series.is_some()));
    (position, covers, print, meta)
}

#[test]
fn what_is_known_of_a_book_goes_along_and_comes_back() {
    let (f, cat) = server();
    f.core.check_import_folder().unwrap();
    // the two of `server` are no comics
    for rel in ["a/as/Asterix/Asterix 01.cbz", "b/be/Bessy/Bessy 001.cbz"] {
        std::fs::remove_file(f.lib.join(rel)).unwrap();
    }
    let rels = [
        "a/as/Asterix/Asterix 01.cbz",
        "a/as/Asterix/Asterix 02.cbz",
        "h/ha/Hägar 🦸/Specials/Hägar 01.cbz",
        "b/be/Bessy/Bessy 001.cbz",
    ];
    for (n, rel) in rels.iter().enumerate() {
        comic(&f, rel, n as u32 + 1);
    }
    let books = scan(&f, &cat);
    assert_eq!(books.len(), 4);
    // before there are covers: a cover would do for books that are like no other
    find_duplicates(&f, &cat);
    let dims = f.core.find_category(&cat).unwrap().thumbs_dims.len();
    for b in &books {
        for dim in 0..dims {
            assert_eq!(
                cover(&f.core, &format!("/{cat}.{}.{dim}", b.id)).status,
                200
            );
        }
        lock(&f.core.reading)
            .get_or_insert_default()
            .set(&b.id, 7, 12, 0, 1);
    }
    for rel in rels {
        assert_eq!(known(&f, &cat, &f.lib.join(rel)), (true, dims, true, true));
    }
    let before = listed(&f, &cat);
    let files = crate::cover::cache::CoverCache::new(&f.core.dirs().cache, 1).usage();

    let plan = planned(&f, &cat, Some(Shape::Series), false);
    assert_eq!(plan.source, Source::Regroup);
    assert_eq!(f.core.kept_filing_plan(&cat).as_deref(), Some(&*plan));
    assert_eq!(carry_out(&f, &plan), 3);
    let after = [
        "Asterix/Asterix 01.cbz",
        "Asterix/Asterix 02.cbz",
        "Hägar 🦸/Specials/Hägar 01.cbz",
        "Bessy/Bessy 001.cbz",
    ];
    for rel in after {
        let path = f.lib.join(rel);
        assert_eq!(known(&f, &cat, &path), (true, dims, true, true), "{rel}");
    }
    assert_eq!(
        crate::cover::cache::CoverCache::new(&f.core.dirs().cache, 1).usage(),
        files
    );
    let prints = cached_duplicates(&f);
    assert!(!prints.contains("a/as/Asterix"), "{prints}");
    // the next scan finds what the list says already
    let list = listed(&f, &cat);
    assert_eq!(list.len(), 4);
    let ids: Vec<String> = list.iter().map(|b| b.id.clone()).collect();
    assert_eq!(
        scan(&f, &cat).into_iter().map(|b| b.id).collect::<Vec<_>>(),
        ids
    );
    assert_eq!(listed(&f, &cat), list);

    let plan = planned(&f, &cat, None, true);
    assert_eq!(carry_out(&f, &plan), 3);
    for rel in rels {
        assert_eq!(known(&f, &cat, &f.lib.join(rel)), (true, dims, true, true));
    }
    assert_eq!(listed(&f, &cat), before);
    assert!(details(&planned(&f, &cat, None, false)).last.is_none());
}

/// The same for books that go one by one into another folder (design 023 E11, E12).
#[test]
fn what_is_known_of_a_loose_book_goes_along_and_comes_back_after_a_restart() {
    let (f, cat) = server();
    f.core.check_import_folder().unwrap();
    for rel in ["a/as/Asterix/Asterix 01.cbz", "b/be/Bessy/Bessy 001.cbz"] {
        std::fs::remove_file(f.lib.join(rel)).unwrap();
    }
    let rels = [
        "b/be/Betty & Dodge/Specials/Betty 07.cbz",
        "b/be/Betty und Dodge/Betty_und_Dodge_01.cbz",
        "b/be/Betty und Dodge/Betty_und_Dodge_02.cbz",
        "b/be/Betty und Dodge/Betty_und_Dodge_03.cbz",
        // the name goes on where the folder above ends
        "b/be/Betty & Dodge.cbz",
    ];
    for (n, rel) in rels.iter().enumerate() {
        comic(&f, rel, n as u32 + 1);
    }
    let books = scan(&f, &cat);
    find_duplicates(&f, &cat);
    let dims = f.core.find_category(&cat).unwrap().thumbs_dims.len();
    for b in &books {
        for dim in 0..dims {
            assert_eq!(
                cover(&f.core, &format!("/{cat}.{}.{dim}", b.id)).status,
                200
            );
        }
        lock(&f.core.reading)
            .get_or_insert_default()
            .set(&b.id, 7, 12, 0, 1);
    }
    for rel in rels {
        let path = f.lib.join(rel);
        assert_eq!(known(&f, &cat, &path), (true, dims, true, true), "{rel}");
    }
    let before = listed(&f, &cat);
    let loose = |core: &Fixture, undo| {
        let end = finish(core, |sink| {
            core.core
                .start_filing_plan(&cat, Source::Loose, None, undo, sink)
        });
        let FilingEvent::Planned { plan } = end else {
            panic!("{end:?}");
        };
        let file = plan.items.iter().map(|i| FileBook {
            book_id: i.book.id.clone(),
            branch: i.branch.unwrap(),
        });
        let orders = Orders {
            file: file.collect(),
            groups: Vec::new(),
            discard: Discard::Delete,
            folders: plan.merges.iter().map(|m| m.id.clone()).collect(),
            series: Vec::new(),
        };
        let end = finish(core, |sink| core.core.start_filing(&plan.id, &orders, sink));
        let FilingEvent::Done { filed, skipped, .. } = end else {
            panic!("{end:?}");
        };
        assert!(skipped.is_empty(), "{skipped:?}");
        filed.len()
    };
    assert_eq!(loose(&f, false), 2);
    for rel in [
        "b/be/Betty und Dodge/Specials/Betty 07.cbz",
        "b/be/Betty und Dodge/Betty & Dodge.cbz",
    ] {
        let path = f.lib.join(rel);
        assert_eq!(known(&f, &cat, &path), (true, dims, true, true), "{rel}");
    }
    // the other dialog has nothing to take back: this run moved no folders
    assert!(details(&planned(&f, &cat, None, false)).last.is_none());
    let list = listed(&f, &cat);
    scan(&f, &cat);
    assert_eq!(listed(&f, &cat), list);

    let again = Fixture::again(&f, |o: &mut Options, lib| {
        o.import_dir = Some(lib.join("_Imports"));
    });
    assert_eq!(loose(&again, true), 2);
    for rel in rels {
        let path = f.lib.join(rel);
        assert_eq!(
            known(&again, &cat, &path),
            (true, dims, true, true),
            "{rel}"
        );
    }
    assert_eq!(listed(&again, &cat), before);
    let kept = finish(&again, |sink| {
        again
            .core
            .start_filing_plan(&cat, Source::Loose, None, false, sink)
    });
    assert!(matches!(kept, FilingEvent::Planned { plan } if plan.last.is_none()));
}

#[test]
fn the_last_run_can_be_taken_back_after_a_restart() {
    let (f, cat) = server();
    let plan = planned(&f, &cat, Some(Shape::Letters1), false);
    assert_eq!(carry_out(&f, &plan), 2);
    assert_eq!(
        code(f.core.start_filing(&plan.id, &all(&plan), quiet())),
        FsErrorCode::PlanExpired
    );
    let again = Fixture::again(&f, |o: &mut Options, lib| {
        o.import_dir = Some(lib.join("_Imports"));
    });
    let first = planned(&again, &cat, None, false);
    let last = details(&first).last.clone().unwrap();
    assert_eq!((last.folders, last.shape), (2, Shape::Letters1));
    assert!(last.started_ms > 0);
    let plan = planned(&again, &cat, None, true);
    assert_eq!(carry_out(&again, &plan), 2);
    assert!(f.lib.join("a/as/Asterix/Asterix 01.cbz").is_file());
}

/// A share that went away while a run was taken back: nothing is where it was before, so there
/// is still everything to take back (review 023 #3).
#[test]
fn a_share_that_does_not_answer_leaves_the_last_run_as_it_is() {
    let (f, cat) = server();
    let plan = planned(&f, &cat, Some(Shape::Letters1), false);
    assert_eq!(carry_out(&f, &plan), 2);
    let category = f.core.find_category(&cat).unwrap();
    let last = |f: &Fixture| details(&planned(f, &cat, None, false)).last.clone();
    let folders = last(&f).unwrap().folders;
    // the folder it was mounted on is there, and empty
    let away = f.lib.with_file_name("away");
    std::fs::rename(&f.lib, &away).unwrap();
    std::fs::create_dir(&f.lib).unwrap();
    f.core.strike_off_what_is_back(&category);
    // not even that
    std::fs::remove_dir(&f.lib).unwrap();
    f.core.strike_off_what_is_back(&category);
    std::fs::rename(&away, &f.lib).unwrap();
    assert_eq!(last(&f).map(|l| l.folders), Some(folders));
    // it is there, but no one may look
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let mode = |m| std::fs::set_permissions(&f.lib, std::fs::Permissions::from_mode(m));
        mode(0o000).unwrap();
        f.core.strike_off_what_is_back(&category);
        mode(0o755).unwrap();
        assert_eq!(last(&f).map(|l| l.folders), Some(folders));
    }
    // one came back: that one is done
    std::fs::create_dir_all(f.lib.join("a/as")).unwrap();
    std::fs::rename(f.lib.join("a/Asterix"), f.lib.join("a/as/Asterix")).unwrap();
    f.core.strike_off_what_is_back(&category);
    assert_eq!(last(&f).map(|l| l.folders), Some(folders - 1));
}

#[test]
fn a_new_order_is_one_of_three_and_only_where_there_is_an_import_folder() {
    let (f, cat) = server();
    let ask = |f: &Fixture, cat: &str, shape| {
        f.core
            .start_regroup_plan(cat, None, Some(shape), false, quiet())
    };
    assert_eq!(code(ask(&f, &cat, Shape::Flat)), FsErrorCode::InvalidPath);
    assert_eq!(
        code(ask(&f, "nope", Shape::Series)),
        FsErrorCode::UnknownCategory
    );
    let f = super::super::tests::fixture(false);
    let saved = f.core.save_categories(&super::super::tests::config(vec![
        super::super::tests::category(&f.lib),
    ]));
    let cat = saved.unwrap().categories[0].id.clone();
    assert_eq!(
        code(ask(&f, &cat, Shape::Series)),
        FsErrorCode::InvalidImportDir
    );
}
