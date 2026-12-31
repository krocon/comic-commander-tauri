//! Tests of a new order for series folders (design 022) with real folders: a plan changes
//! nothing, whole folders move and only to free places, a stopped run goes on, the last one can
//! be taken back.

use super::super::tests::{Lib, no_orders};
use super::*;
use crate::filing::journal::{self, Head};
use std::collections::BTreeSet;

struct Outcome {
    /// Old places.
    filed: Vec<String>,
    skipped: Vec<(String, FsErrorCode)>,
    folders_removed: usize,
    cancelled: bool,
    moved: Vec<(String, String)>,
}

/// More than [`Lib::new`] has: images, notes, folders in folders, a name with an umlaut.
fn shelf() -> Lib {
    let lib = Lib::new();
    lib.write("_deu/a/as/Asterix/Asterix 01 (Ehapa).jpg", b"cover");
    lib.write(
        "_deu/a/as/Asterix/Sonderbände/Asterix Sonderband 1.cbz",
        b"x",
    );
    lib.write("_deu/a/as/Asterix/notes.txt", b"x");
    lib.write("_deu/o/ol/Öland/Öland 01.cbz", b"x");
    lib.write("_deu/m/mo/Mosaik/1955/Mosaik 1955-01.cbz", b"x");
    lib
}

fn library(lib: &Lib) -> Vec<BookEntry> {
    scan::scan(&lib.base, &lib.extensions).unwrap().0
}

fn config(lib: &Lib) -> PathBuf {
    lib.base.parent().unwrap().join("config")
}

fn last(lib: &Lib) -> Option<Journal> {
    journal::read(&config(lib), "cat", &lib.base)
}

fn ask(lib: &Lib, area: Option<&str>, shape: Option<Shape>, undo: bool) -> Prepared {
    ask_with(lib, &lib.setting(), area, shape, undo)
}

fn ask_with(
    lib: &Lib,
    setting: &Setting<'_>,
    area: Option<&str>,
    shape: Option<Shape>,
    undo: bool,
) -> Prepared {
    let library = library(lib);
    let last = last(lib);
    let ask = |area: Option<&str>, shape| {
        plan(
            &Ask {
                id: "filing-1",
                category_id: "cat",
                area,
                shape,
                undo,
            },
            setting,
            &library,
            last.as_ref(),
            &Control::default(),
            &|_| {},
        )
        .unwrap()
    };
    let id = area.map(|name| {
        let p = ask(None, None);
        let areas = &details(&p).areas;
        areas.iter().find(|a| a.name == name).unwrap().id.clone()
    });
    ask(id.as_deref(), shape)
}

fn details(p: &Prepared) -> &RegroupPlan {
    p.plan.regroup.as_ref().unwrap()
}

/// `old → new` of a plan, `!`: taken.
fn shown(p: &Prepared) -> Vec<String> {
    details(p)
        .folders
        .iter()
        .map(|f| format!("{}{} → {}", if f.taken { "!" } else { "" }, f.from, f.to))
        .collect()
}

fn id(p: &Prepared, from: &str) -> String {
    let f = details(p).folders.iter().find(|f| f.from == from);
    f.unwrap_or_else(|| panic!("{from}")).id.clone()
}

fn orders(folders: Vec<String>) -> Orders {
    Orders {
        folders,
        ..no_orders()
    }
}

fn all(p: &Prepared) -> Orders {
    let free = details(p).folders.iter().filter(|f| !f.taken);
    orders(free.map(|f| f.id.clone()).collect())
}

/// Carries out `orders`; stops after `stop` folders.
fn go(lib: &Lib, p: &Prepared, orders: &Orders, stop: usize) -> Outcome {
    let checked = super::super::check(p, orders).unwrap();
    let d = details(p);
    let area = d.areas.iter().find(|a| Some(&a.id) == d.area.as_ref());
    let mut writer = (!d.undo).then(|| {
        Writer::new(
            &config(lib),
            Head {
                version: journal::VERSION,
                category: "cat".into(),
                base: lib.base.to_string_lossy().into(),
                kind: journal::Kind::Folders,
                area: area.map_or(String::new(), |a| a.name.clone()),
                shape: d.shape.unwrap(),
                started_ms: 1,
            },
        )
    });
    let control = Control::default();
    let mut moved = Vec::new();
    let last = Mutex::new(None);
    apply(
        p,
        &checked,
        &lib.setting(),
        writer.as_mut(),
        &mut |step, partly| {
            assert!(!partly);
            moved.push((step.from.join("/"), step.to.join("/")));
            if moved.len() == stop {
                control.cancel();
            }
        },
        &control,
        &|e| *lock(&last) = Some(e),
    );
    if d.undo {
        let base = lib.base.clone();
        journal::retain(&config(lib), "cat", &lib.base, &|s| {
            base.join(s.to.join("/")).exists()
        })
        .unwrap();
    }
    match last.into_inner().unwrap() {
        Some(FilingEvent::Done {
            filed,
            skipped,
            folders_removed,
            cancelled,
            ..
        }) => {
            let from = |id: &String| {
                let f = d.folders.iter().find(|f| f.id == *id).unwrap();
                f.from.clone()
            };
            Outcome {
                filed: filed.iter().map(from).collect(),
                skipped: skipped.iter().map(|s| (from(&s.book_id), s.code)).collect(),
                folders_removed,
                cancelled,
                moved,
            }
        }
        other => panic!("{other:?}"),
    }
}

fn run(lib: &Lib, p: &Prepared) -> Outcome {
    go(lib, p, &all(p), usize::MAX)
}

#[test]
fn the_first_look_says_which_orders_there_are() {
    let lib = shelf();
    let p = ask(&lib, None, None, false);
    let d = details(&p);
    let areas: Vec<(&str, Shape, usize)> = d
        .areas
        .iter()
        .map(|a| (a.name.as_str(), a.shape, a.books))
        .collect();
    assert_eq!(
        areas,
        [("_deu", Shape::Letters2, 7), ("_eng", Shape::Series, 5)]
    );
    assert!(d.folders.is_empty() && d.shape.is_none() && d.last.is_none());
    // an area that is not there any more: the same first look
    let library = library(&lib);
    let p = plan(
        &Ask {
            id: "filing-2",
            category_id: "cat",
            area: Some("0000000000000000"),
            shape: Some(Shape::Series),
            undo: false,
        },
        &lib.setting(),
        &library,
        None,
        &Control::default(),
        &|_| {},
    )
    .unwrap();
    assert_eq!((details(&p).area.as_ref(), details(&p).shape), (None, None));
    assert!(details(&p).folders.is_empty());
}

#[test]
fn whole_folders_move_with_everything_in_them() {
    let lib = shelf();
    lib.write("_deu/a/as/.DS_Store", b"x");
    lib.write("_deu/Lose 01.cbz", b"x");
    let before = lib.tree();
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    assert_eq!(lib.tree(), before, "a plan changes nothing");
    assert_eq!(
        shown(&p),
        [
            "_deu/a/as/Asterix → _deu/a/Asterix",
            "_deu/b/be/Bessy → _deu/b/Bessy",
            "_deu/m/mo/Mosaik → _deu/m/Mosaik",
            "_deu/o/ol/Öland → _deu/o/Öland",
            "_deu/s/sc/Die Schlümpfe → _deu/s/Die Schlümpfe",
        ]
    );
    assert_eq!(details(&p).folders[0].books, 3);
    assert_eq!(details(&p).loose, 1);
    let out = run(&lib, &p);
    assert_eq!((out.filed.len(), out.skipped.len()), (5, 0));
    assert_eq!(out.folders_removed, 5, "`as`, `be`, `mo`, `ol`, `sc`");
    assert_eq!(out.moved[0].1, "_deu/a/Asterix");
    let after: BTreeSet<String> = before
        .iter()
        .filter(|p| !p.ends_with(".DS_Store"))
        .map(|p| {
            ["a/as/", "b/be/", "m/mo/", "o/ol/", "s/sc/"]
                .iter()
                .fold(p.clone(), |p, two| p.replace(two, &two[..2]))
        })
        .collect();
    assert_eq!(lib.tree(), after);
    // nothing is left to do
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    assert_eq!((shown(&p).len(), details(&p).there), (0, 5));
}

#[test]
fn every_order_and_back_to_the_first_by_taking_it_back() {
    let lib = shelf();
    let before = lib.tree();
    for shape in [Shape::Series, Shape::Letters1, Shape::Letters2] {
        let p = ask(&lib, None, Some(shape), false);
        let out = run(&lib, &p);
        assert!(out.skipped.is_empty(), "{shape:?}: {:?}", out.skipped);
        assert_ne!(lib.tree(), before);
        let done = last(&lib).unwrap();
        assert!(done.ended);
        let p = ask(&lib, None, None, true);
        let d = details(&p);
        assert_eq!(d.folders.len(), done.steps.len());
        assert_eq!(d.last.as_ref().unwrap().shape, shape);
        assert!(d.folders.iter().all(|f| f.books > 0 && !f.taken));
        let out = run(&lib, &p);
        assert!(out.skipped.is_empty());
        assert_eq!(lib.tree(), before, "{shape:?}");
        assert_eq!(last(&lib), None, "nothing is left to take back");
    }
}

#[test]
fn a_place_that_is_taken_keeps_what_is_there() {
    let lib = shelf();
    // no book in it: the list of books does not know it
    lib.write("_deu/a/Asterix/notes.txt", b"mine");
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    assert_eq!(shown(&p)[0], "!_deu/a/as/Asterix → _deu/a/Asterix");
    let taken = orders(vec![id(&p, "_deu/a/as/Asterix")]);
    assert!(super::super::check(&p, &taken).is_err());
    run(&lib, &p);
    assert!(lib.has("_deu/a/as/Asterix/Asterix 01 (Ehapa).cbz"));
    assert_eq!(
        fs::read(lib.base.join("_deu/a/Asterix/notes.txt")).unwrap(),
        b"mine"
    );
}

#[cfg(unix)]
/// A new order leaves no empty folders (design 023 E10): they are named in the plan and go
/// first, so that one in the way is none.
#[test]
fn empty_folders_go_with_a_new_order() {
    let lib = shelf();
    for dir in ["_deu/a/Asterix/leer", "_deu/x/xy", "_eng/leer"] {
        fs::create_dir_all(lib.base.join(dir)).unwrap();
    }
    // only looking: nothing would go
    assert!(ask(&lib, Some("_deu"), None, false).plan.folders.is_empty());
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    // the other part of the library is not asked for
    assert_eq!(p.plan.folders, ["_deu/a/Asterix", "_deu/x"]);
    assert!(shown(&p).contains(&"_deu/a/as/Asterix → _deu/a/Asterix".to_owned()));
    let out = run(&lib, &p);
    assert!(out.skipped.is_empty(), "{:?}", out.skipped);
    assert!(lib.has("_deu/a/Asterix/Asterix 01 (Ehapa).cbz"));
    assert!(!lib.has("_deu/x") && lib.has("_eng/leer"));
    assert!(ask(&lib, None, None, true).plan.folders.is_empty());
    // … and nothing else to do is no reason to leave them
    fs::create_dir_all(lib.base.join("_deu/y")).unwrap();
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    assert!(shown(&p).is_empty());
    assert_eq!(go(&lib, &p, &orders(Vec::new()), 9).folders_removed, 1);
}

#[test]
fn every_folder_is_looked_at_again_right_before_it_moves() {
    use std::os::unix::fs::symlink;
    let lib = shelf();
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    let at = |rel: &str| lib.base.join(rel);
    let outside = lib.base.parent().unwrap().join("outside");
    fs::create_dir(&outside).unwrap();
    fs::write(outside.join("Bessy 001.cbz"), "x").unwrap();
    // gone; a link instead; a file instead; the place was taken; a book more
    fs::remove_dir_all(at("_deu/m/mo/Mosaik")).unwrap();
    fs::remove_dir_all(at("_deu/b/be/Bessy")).unwrap();
    symlink(&outside, at("_deu/b/be/Bessy")).unwrap();
    fs::remove_dir_all(at("_deu/o/ol/Öland")).unwrap();
    fs::write(at("_deu/o/ol/Öland"), "x").unwrap();
    fs::create_dir(at("_deu/s/Die Schlümpfe")).unwrap();
    lib.write("_deu/a/as/Asterix/Asterix 09.cbz", b"new");
    let out = run(&lib, &p);
    assert_eq!(out.filed, ["_deu/a/as/Asterix"]);
    assert!(lib.has("_deu/a/Asterix/Asterix 09.cbz"));
    let why = |from: &str| out.skipped.iter().find(|s| s.0 == from).unwrap().1;
    assert_eq!(why("_deu/m/mo/Mosaik"), FsErrorCode::NotFound);
    assert_eq!(why("_deu/b/be/Bessy"), FsErrorCode::MoveFailed);
    assert_eq!(why("_deu/o/ol/Öland"), FsErrorCode::MoveFailed);
    assert_eq!(why("_deu/s/sc/Die Schlümpfe"), FsErrorCode::AlreadyExists);
    assert!(lib.has("_deu/b/be/Bessy") && outside.join("Bessy 001.cbz").is_file());
    assert!(lib.has("_deu/s/sc/Die Schlümpfe/Die Schlümpfe 01 (Carlsen).cbz"));
    // only what moved can be taken back
    assert_eq!(last(&lib).unwrap().steps.len(), 1);
}

#[cfg(unix)]
#[test]
fn no_link_leads_a_folder_out_of_the_library() {
    use std::os::unix::fs::symlink;
    let lib = shelf();
    let p = ask(&lib, Some("_eng"), Some(Shape::Letters2), false);
    let outside = lib.base.parent().unwrap().join("outside");
    fs::create_dir(&outside).unwrap();
    // the letter folder to come is a link; so is a folder on the way to another one
    symlink(&outside, lib.base.join("_eng/b")).unwrap();
    let out = run(&lib, &p);
    let stayed: Vec<&str> = out.skipped.iter().map(|s| s.0.as_str()).collect();
    assert_eq!(stayed, ["_eng/Batman", "_eng/Bone"]);
    assert_eq!(fs::read_dir(&outside).unwrap().count(), 0);
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    fs::rename(lib.base.join("_deu/a/as"), outside.join("as")).unwrap();
    symlink(outside.join("as"), lib.base.join("_deu/a/as")).unwrap();
    let out = run(&lib, &p);
    assert_eq!(out.skipped.len(), 1, "{:?}", out.skipped);
    assert!(outside.join("as/Asterix/notes.txt").is_file());
}

#[test]
fn a_stopped_run_goes_on_and_is_taken_back_as_one() {
    let lib = shelf();
    let before = lib.tree();
    let p = ask(&lib, None, Some(Shape::Letters1), false);
    let total = shown(&p).len();
    let out = go(&lib, &p, &all(&p), 3);
    assert!(out.cancelled);
    assert_eq!(out.filed.len(), 3);
    let p = ask(&lib, None, Some(Shape::Letters1), false);
    assert_eq!(shown(&p).len(), total - 3, "what lies right is passed over");
    let out = run(&lib, &p);
    assert!(!out.cancelled && out.skipped.is_empty());
    assert_eq!(last(&lib).unwrap().steps.len(), total);
    // taking it back can be stopped, too
    let p = ask(&lib, None, None, true);
    go(&lib, &p, &all(&p), 2);
    assert_eq!(last(&lib).unwrap().steps.len(), total - 2);
    let p = ask(&lib, None, None, true);
    run(&lib, &p);
    assert_eq!(lib.tree(), before);
}

#[test]
fn taking_back_follows_the_same_rules() {
    let lib = shelf();
    let p = ask(&lib, Some("_deu"), Some(Shape::Series), false);
    run(&lib, &p);
    // the old place is taken, one folder is gone, one was put back by hand
    lib.write("_deu/a/as/Asterix/Asterix 77.cbz", b"x");
    fs::remove_dir_all(lib.base.join("_deu/Bessy")).unwrap();
    fs::create_dir_all(lib.base.join("_deu/m/mo")).unwrap();
    fs::rename(
        lib.base.join("_deu/Mosaik"),
        lib.base.join("_deu/m/mo/Mosaik"),
    )
    .unwrap();
    let p = ask(&lib, None, None, true);
    assert_eq!(
        shown(&p),
        [
            "_deu/Die Schlümpfe → _deu/s/sc/Die Schlümpfe",
            "_deu/Öland → _deu/o/ol/Öland",
            "!_deu/Asterix → _deu/a/as/Asterix",
        ]
    );
    // only one of them
    go(&lib, &p, &orders(vec![id(&p, "_deu/Öland")]), usize::MAX);
    assert!(lib.has("_deu/o/ol/Öland/Öland 01.cbz"));
    assert!(lib.has("_deu/Die Schlümpfe") && lib.has("_deu/Asterix/notes.txt"));
    let p = ask(&lib, None, None, true);
    assert_eq!(shown(&p).len(), 2);
}

#[test]
fn a_series_called_like_the_import_folder_or_the_duplicates_folder() {
    let lib = shelf();
    // `Eingang` is an import folder of the configuration that is not mounted at the moment
    lib.write("e/ei/Eingang/Eingang 01.cbz", b"x");
    let own = lib.setting();
    let places: Vec<String> = ["a/as/Asterix/Asterix 1.cbz", "b/be/Bessy/Bessy 1.cbz"]
        .iter()
        .map(|s| (*s).to_owned())
        .collect();
    for p in &places {
        lib.write(p, b"x");
    }
    for top in ["_deu", "_eng"] {
        fs::remove_dir_all(lib.base.join(top)).unwrap();
    }
    let p = ask_with(&lib, &own, None, Some(Shape::Series), false);
    assert_eq!(
        shown(&p),
        [
            "a/as/Asterix → Asterix",
            "b/be/Bessy → Bessy",
            "!e/ei/Eingang → Eingang",
        ]
    );
    // set aside between the plan and the run
    let marked = lib.base.join("Bessy");
    fs::create_dir(&marked).unwrap();
    let out = run(&lib, &p);
    assert_eq!(out.filed, ["a/as/Asterix"]);
    assert!(lib.imports.is_dir() && lib.duplicates.is_dir());
    assert!(lib.has("e/ei/Eingang/Eingang 01.cbz"));
}

#[test]
fn a_folder_with_one_of_the_configuration_in_it_stays() {
    let lib = shelf();
    let mut setting = lib.setting();
    setting
        .keep
        .insert(lib.base.join("_deu/a/as/Asterix/Sonderbände"));
    let p = ask_with(&lib, &setting, Some("_deu"), Some(Shape::Letters1), false);
    assert_eq!(shown(&p).len(), 4);
    let d = details(&p);
    assert_eq!((d.others, d.other_books), (1, 3));
}

#[test]
fn orders_name_folders_of_the_plan_by_id_and_nothing_else() {
    let lib = shelf();
    let p = ask(&lib, Some("_deu"), Some(Shape::Letters1), false);
    let bessy = id(&p, "_deu/b/be/Bessy");
    let bad = |o: Orders| super::super::check(&p, &o).err().unwrap().code;
    assert_eq!(bad(orders(vec!["nope".into()])), FsErrorCode::UnknownBook);
    assert_eq!(
        bad(orders(vec!["_deu/b/be/Bessy".into()])),
        FsErrorCode::UnknownBook
    );
    bad(orders(vec![bessy.clone(), bessy.clone()]));
    bad(orders(Vec::new()));
    bad(Orders {
        file: vec![FileBook {
            book_id: bessy.clone(),
            branch: 0,
        }],
        ..orders(vec![bessy.clone()])
    });
    assert!(super::super::check(&p, &orders(vec![bessy.clone()])).is_ok());
    // no other plan takes folders
    let library = library(&lib);
    let empty = super::super::plan(
        &Request {
            id: "filing-3",
            category_id: "cat",
            source: Source::Loose,
            shape: None,
            undo: false,
            last: None,
        },
        &lib.setting(),
        library,
        &Mutex::new(DupCache::default()),
        &|_| None,
        &Control::default(),
        &|_| {},
    )
    .unwrap();
    assert!(super::super::check(&empty, &orders(vec![bessy])).is_err());
}

#[test]
fn nothing_moves_that_cannot_be_written_down() {
    let lib = shelf();
    fs::create_dir(config(&lib)).unwrap();
    fs::write(config(&lib).join(journal::DIR_NAME), "in the way").unwrap();
    let before = lib.tree();
    let p = ask(&lib, None, Some(Shape::Letters1), false);
    let checked = super::super::check(&p, &all(&p)).unwrap();
    let mut writer = Writer::new(
        &config(&lib),
        Head {
            version: journal::VERSION,
            category: "cat".into(),
            base: lib.base.to_string_lossy().into(),
            kind: journal::Kind::Folders,
            area: String::new(),
            shape: Shape::Letters1,
            started_ms: 1,
        },
    );
    let last = Mutex::new(None);
    apply(
        &p,
        &checked,
        &lib.setting(),
        Some(&mut writer),
        &mut |_, _| panic!("moved"),
        &Control::default(),
        &|e| *lock(&last) = Some(e),
    );
    assert!(matches!(*lock(&last), Some(FilingEvent::Failed { .. })));
    assert_eq!(lib.tree(), before);
}
