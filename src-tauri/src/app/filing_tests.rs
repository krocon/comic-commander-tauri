//! The import through the app (design 021): the folder of the configuration, a plan that is
//! kept and carried out once, reading positions, and that nothing of it exists without a folder.

use super::super::lock;
use super::super::tests::{
    Fixture, cached_duplicates, category, config, cover, fixture, fixture_with, scan, wait,
};
use super::*;
use crate::duplicates::model::Relation;
use crate::duplicates::tests::{cbz_stored, plates, refs};
use crate::jobs::filing::{Copy, Decision, Discard, FileBook, Step};

pub(in crate::app) fn server() -> (Fixture, String) {
    let f = fixture_with(true, |o, lib| {
        o.import_dir = Some(lib.join("_Imports"));
        o.duplicates_move_dir = Some(lib.join("_Dublicates"));
    });
    std::fs::create_dir(f.lib.join("_Dublicates")).unwrap();
    for p in ["a/as/Asterix/Asterix 01.cbz", "b/be/Bessy/Bessy 001.cbz"] {
        write(&f, p, p.as_bytes());
    }
    let saved = f.core.save_categories(&config(vec![category(&f.lib)]));
    let cat = saved.unwrap().categories[0].id.clone();
    (f, cat)
}

pub(in crate::app) fn write(f: &Fixture, rel: &str, data: &[u8]) -> PathBuf {
    let path = f.lib.join(rel);
    std::fs::create_dir_all(path.parent().unwrap()).unwrap();
    std::fs::write(&path, data).unwrap();
    path
}

fn book(f: &Fixture, rel: &str, n: u32, width: u32) -> PathBuf {
    let path = write(f, rel, b"");
    cbz_stored(&path, &refs(&plates(n * 100..n * 100 + 12, width, 80)));
    path
}

/// Runs what `start` starts and returns its last event.
pub(in crate::app) fn finish(
    f: &Fixture,
    start: impl FnOnce(job::Sink) -> Result<String, FsError>,
) -> FilingEvent {
    let log = Arc::new(Mutex::new(Vec::new()));
    let l = log.clone();
    let id = start(Arc::new(move |e| lock(&l).push(e))).unwrap();
    wait("filing", || f.core.jobs.control(&id).is_none());
    let events = lock(&log);
    assert!(events.iter().any(|e| matches!(
        e,
        FilingEvent::Progress {
            step: Step::Listing | Step::Filing,
            ..
        }
    )));
    events.last().unwrap().clone()
}

fn planned(f: &Fixture, cat: &str, source: Source) -> Arc<Plan> {
    match finish(f, |sink| {
        f.core.start_filing_plan(cat, source, None, false, sink)
    }) {
        FilingEvent::Planned { plan } => plan,
        other => panic!("{other:?}"),
    }
}

fn file_all(plan: &Plan) -> Orders {
    Orders {
        file: plan
            .items
            .iter()
            .map(|i| FileBook {
                book_id: i.book.id.clone(),
                branch: i.branch.unwrap_or(0),
            })
            .collect(),
        groups: Vec::new(),
        discard: Discard::Delete,
        folders: Vec::new(),
        series: Vec::new(),
    }
}

pub(in crate::app) fn code<T>(r: Result<T, FsError>) -> FsErrorCode {
    r.map(|_| ()).unwrap_err().code
}

pub(in crate::app) fn quiet() -> job::Sink {
    Arc::new(|_| {})
}

#[test]
fn without_an_import_folder_there_is_no_import() {
    let f = fixture(false);
    let saved = f.core.save_categories(&config(vec![category(&f.lib)]));
    let cat = saved.unwrap().categories[0].id.clone();
    std::fs::create_dir(f.lib.join("leer")).unwrap();
    for source in [Source::Imports, Source::Loose, Source::Empty] {
        let r = f.core.start_filing_plan(&cat, source, None, false, quiet());
        assert_eq!(code(r), FsErrorCode::InvalidImportDir);
    }
    assert!(f.lib.join("leer").is_dir());
}

#[test]
fn what_a_plan_read_of_the_library_is_kept_for_the_next_search() {
    let (f, cat) = server();
    book(&f, "c/co/Conan/Conan 03.cbz", 3, 60);
    book(&f, "_Imports/Conan 03.cbz", 3, 60);
    assert_eq!(planned(&f, &cat, Source::Imports).groups.len(), 1);
    let cached = cached_duplicates(&f);
    assert!(cached.contains("Conan 03.cbz"), "{cached}");
    // a new book has no place yet: what is known of it would be of no use
    assert!(!cached.contains("_Imports"), "{cached}");
    // the same again adds nothing
    planned(&f, &cat, Source::Imports);
    assert_eq!(cached_duplicates(&f), cached);

    // while a search runs its parts stay as they are, new ones come beside them
    *lock(&f.core.dup_bus) = Some(("duplicates-9".into(), Broadcast::new()));
    book(&f, "h/he/Hellboy/Hellboy 04.cbz", 4, 60);
    book(&f, "_Imports/Hellboy 04.cbz", 4, 60);
    assert_eq!(planned(&f, &cat, Source::Imports).groups.len(), 2);
    let more = cached_duplicates(&f);
    assert!(
        more.contains(&cached) && more.contains("Hellboy 04.cbz"),
        "{more}"
    );
    *lock(&f.core.dup_bus) = None;
}

#[test]
fn a_plan_is_kept_and_carried_out_once() {
    let (f, cat) = server();
    f.core.check_import_folder().unwrap();
    let new = book(&f, "_Imports/Asterix 02.cbz", 2, 60);
    let plan = planned(&f, &cat, Source::Imports);
    assert_eq!(plan.items.len(), 1);
    // a tab that was reloaded finds it, another category does not
    assert_eq!(f.core.kept_filing_plan(&cat).as_deref(), Some(&*plan));
    assert!(f.core.kept_filing_plan("c000000000000").is_none());
    let orders = file_all(&plan);
    assert_eq!(
        code(f.core.start_filing("nope", &orders, quiet())),
        FsErrorCode::PlanExpired
    );
    let id = |p: &Path| book_id(&p.to_string_lossy());
    lock(&f.core.reading)
        .get_or_insert_default()
        .set(&id(&new), 7, 12, 0, 1);
    let end = finish(&f, |sink| f.core.start_filing(&plan.id, &orders, sink));
    let FilingEvent::Done { filed, skipped, .. } = end else {
        panic!("{end:?}");
    };
    assert_eq!((filed.len(), skipped.len()), (1, 0));
    let there = f.lib.join("a/as/Asterix/Asterix 02.cbz");
    assert!(there.is_file() && !new.exists());
    // the reading position went along, also on disk
    assert_eq!(f.core.load_reading_state()[&id(&there)].page, 7);
    assert!(!f.core.load_reading_state().contains_key(&id(&new)));
    let stored = crate::reading_state::ReadingState::load(&f.base.join("config"));
    assert_eq!(stored.books[&id(&there)].page, 7);
    // once
    assert!(f.core.kept_filing_plan(&cat).is_none());
    assert_eq!(
        code(f.core.start_filing(&plan.id, &orders, quiet())),
        FsErrorCode::PlanExpired
    );
    // the import folder is no part of the library, the new book is
    let mut listed: Vec<String> = scan(&f, &cat).into_iter().map(|b| b.name).collect();
    listed.sort();
    assert_eq!(
        listed,
        ["Asterix 01.cbz", "Asterix 02.cbz", "Bessy 001.cbz"]
    );
}

/// The library knows its title pages from its covers: another scan is found without opening
/// every book, and whatever its name is. Books without a cover are counted.
/// The category has another folder by now: the plan is about the old one (review 021 #4).
#[test]
fn a_plan_ends_with_the_folder_of_its_category() {
    let (f, cat) = server();
    let new = book(&f, "_Imports/Asterix 03.cbz", 3, 60);
    let plan = planned(&f, &cat, Source::Imports);
    let mut cats = f.core.current_categories();
    let part = f.lib.join("b");
    cats.categories[0].base_dir = part.to_string_lossy().into_owned();
    f.core.save_categories(&cats).unwrap();
    assert!(f.core.kept_filing_plan(&cat).is_none());
    let refused = f.core.start_filing(&plan.id, &file_all(&plan), quiet());
    assert_eq!(code(refused), FsErrorCode::PlanExpired);
    assert!(new.is_file());
}

#[test]
fn a_new_scan_under_another_name_replaces_the_old_book() {
    let (f, cat) = server();
    let old = book(&f, "a/as/Asterix/Asterix 02.cbz", 2, 60);
    f.core.check_import_folder().unwrap();
    scan(&f, &cat);
    let id = book_id(&old.to_string_lossy());
    assert_eq!(cover(&f.core, &format!("/{cat}.{id}.0")).status, 200);
    book(&f, "_Imports/scan 4711.cbz", 2, 120);
    let plan = planned(&f, &cat, Source::Imports);
    assert_eq!((plan.partners.len(), plan.unseen), (1, 2), "{plan:?}");
    let member = |id: &str| {
        let mut all = plan.groups.iter().flat_map(|g| &g.members);
        all.find(|m| m.book_id == id).unwrap().relation
    };
    assert_eq!(member(&plan.items[0].book.id), Relation::Scan);
    let orders = Orders {
        file: Vec::new(),
        groups: vec![Decision {
            keep: plan.items[0].book.id.clone(),
            remove: vec![Copy {
                book_id: plan.partners[0].book.id.clone(),
                relation: Relation::Scan,
            }],
        }],
        discard: Discard::Delete,
        folders: Vec::new(),
        series: Vec::new(),
    };
    let end = finish(&f, |sink| f.core.start_filing(&plan.id, &orders, sink));
    let FilingEvent::Done { replaced, .. } = &end else {
        panic!("{end:?}");
    };
    assert_eq!(replaced.len(), 1, "{end:?}");
    assert!(!old.exists() && f.lib.join("a/as/Asterix/scan 4711.cbz").is_file());
    assert!(
        f.lib
            .join("_Dublicates/a/as/Asterix/Asterix 02.cbz")
            .is_file()
    );
}

#[test]
fn moving_jobs_never_run_together_and_a_refused_order_keeps_the_plan() {
    let (f, cat) = server();
    f.core.check_import_folder().unwrap();
    book(&f, "_Imports/Asterix 02.cbz", 2, 60);
    let plan = planned(&f, &cat, Source::Imports);
    let orders = file_all(&plan);
    let moving = f.core.jobs.start(dedupe::KIND).unwrap();
    assert_eq!(
        code(f.core.start_filing(&plan.id, &orders, quiet())),
        FsErrorCode::JobRunning
    );
    drop(moving);
    let nothing = Orders {
        file: Vec::new(),
        ..orders.clone()
    };
    assert!(f.core.start_filing(&plan.id, &nothing, quiet()).is_err());
    assert!(f.core.kept_filing_plan(&cat).is_some());
    let end = finish(&f, |sink| f.core.start_filing(&plan.id, &orders, sink));
    assert!(matches!(end, FilingEvent::Done { .. }));
    // both slots are free again
    assert!(f.core.jobs.start(dedupe::KIND).is_ok() && f.core.jobs.start(job::KIND).is_ok());
}

#[test]
fn empty_folders_are_removed_but_not_the_two_of_the_configuration() {
    let (f, cat) = server();
    std::fs::create_dir_all(f.lib.join("_deu2/comics")).unwrap();
    let plan = planned(&f, &cat, Source::Empty);
    assert_eq!(plan.folders, ["_deu2"]);
    let none = Orders {
        file: Vec::new(),
        groups: Vec::new(),
        discard: Discard::Delete,
        folders: Vec::new(),
        series: Vec::new(),
    };
    let end = finish(&f, |sink| f.core.start_filing(&plan.id, &none, sink));
    let FilingEvent::Done {
        folders_removed, ..
    } = end
    else {
        panic!("{end:?}");
    };
    assert_eq!(folders_removed, 2);
    assert!(!f.lib.join("_deu2").exists());
    // both are empty but for their markers – or not marked yet
    assert!(f.lib.join("_Imports").is_dir() && f.lib.join("_Dublicates").is_dir());
}

/// The folder of the configuration is checked every time, against the categories of now.
#[test]
fn an_import_folder_that_is_no_import_folder_is_refused() {
    let (f, cat) = server();
    // a category in the import folder
    std::fs::create_dir_all(f.lib.join("_Imports/x")).unwrap();
    let mut other = category(&f.lib.join("_Imports/x"));
    other.title = "Other".into();
    let mut all = f.core.current_categories();
    all.categories.push(other);
    f.core.save_categories(&all).unwrap();
    let r = f
        .core
        .start_filing_plan(&cat, Source::Imports, None, false, quiet());
    assert_eq!(code(r), FsErrorCode::InvalidImportDir);
    assert!(f.core.jobs.start(job::KIND).is_ok(), "nothing runs");
}
