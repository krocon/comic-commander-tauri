//! Tests of the job `filing` (design 021): a plan changes nothing; carried out it renames,
//! never replaces a file, deletes only checked copies out of the import folder, moves an old
//! book aside before a better one takes its place – and back when that fails.

use super::loose::MAX_SERIES_NAME;
use super::*;
use crate::duplicates::tests::{cbz_stored, plates, refs};
use crate::filing::journal::{self, Head};
use crate::paths::rel_display;
use std::collections::BTreeSet;

pub(super) struct Lib {
    _tmp: tempfile::TempDir,
    pub(super) base: PathBuf,
    pub(super) imports: PathBuf,
    pub(super) duplicates: PathBuf,
    /// The category, in natural order.
    pub(super) extensions: Vec<String>,
}

/// `_deu` by letters, `_eng` by series; the folders `_Imports` and `_Dublicates`.
const SHELF: &[&str] = &[
    "_deu/a/as/Asterix/Asterix 01 (Ehapa).cbz",
    "_deu/a/as/Asterix/Asterix 02 (Ehapa).cbz",
    "_deu/b/be/Bessy/Bessy 001 (Bastei).cbz",
    "_deu/s/sc/Die Schlümpfe/Die Schlümpfe 01 (Carlsen).cbz",
    "_eng/Batman/Batman 001 (Digital) (Zone-Empire).cbz",
    "_eng/Hellboy/Hellboy 001 (Digital) (Zone-Empire).cbz",
    "_eng/Fables/Fables 001 (Digital) (Zone-Empire).cbz",
    "_eng/Bone/Bone 001 (Digital) (Zone-Empire).cbz",
    "_eng/Saga/Saga 001 (Digital) (Zone-Empire).cbz",
];

impl Lib {
    pub(super) fn new() -> Self {
        let tmp = tempfile::tempdir().unwrap();
        let base = fs::canonicalize(tmp.path()).unwrap().join("Größe 🦸");
        fs::create_dir(&base).unwrap();
        let make = |kind, name: &str| {
            move_dir::prepare_as(kind, &base.join(name), true, &[], &[]).unwrap()
        };
        let lib = Lib {
            imports: make(&move_dir::IMPORTS, "_Imports"),
            duplicates: make(&move_dir::DUPLICATES, "_Dublicates"),
            extensions: vec![".cbz".into(), ".cbr".into()],
            base,
            _tmp: tmp,
        };
        for (i, p) in SHELF.iter().enumerate() {
            lib.write(p, format!("no book {i}").as_bytes());
        }
        lib
    }

    pub(super) fn write(&self, rel: &str, data: &[u8]) -> PathBuf {
        let path = self.base.join(rel);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, data).unwrap();
        path
    }

    /// A book of 12 pages: volume `n`, `width` pixels wide.
    fn book(&self, rel: &str, n: u32, width: u32) -> PathBuf {
        let path = self.write(rel, b"");
        let first = n * 100;
        cbz_stored(&path, &refs(&plates(first..first + 12, width, 80)));
        path
    }

    pub(super) fn setting(&self) -> Setting<'_> {
        Setting {
            base: &self.base,
            imports: Some(&self.imports),
            duplicates: Some(&self.duplicates),
            keep: [self.imports.clone(), self.duplicates.clone()].into(),
            aside: vec![self.base.join("Eingang")],
            extensions: &self.extensions,
            allowed: &|_| true,
        }
    }

    fn plan_with(&self, source: Source, shape: Option<Shape>) -> Prepared {
        self.plan_for(source, shape, false)
    }

    fn config(&self) -> PathBuf {
        self.base.parent().unwrap().join("config")
    }

    fn writer(&self) -> Writer {
        let head = Head {
            version: journal::VERSION,
            category: "cat".into(),
            base: self.base.to_string_lossy().into(),
            kind: journal::Kind::Books,
            area: String::new(),
            shape: Shape::Series,
            started_ms: 7,
        };
        Writer::new(&self.config(), head)
    }

    fn books(&self) -> Vec<BookEntry> {
        scan::scan(&self.base, &self.extensions).unwrap().0
    }

    fn plan_for(&self, source: Source, shape: Option<Shape>, undo: bool) -> Prepared {
        self.plan_of(self.books(), source, shape, undo)
    }

    /// The plan for a list of books that may be older than what is on the disk.
    fn plan_of(
        &self,
        library: Vec<BookEntry>,
        source: Source,
        shape: Option<Shape>,
        undo: bool,
    ) -> Prepared {
        let last = journal::read(&self.config(), "cat", &self.base);
        plan(
            &Request {
                id: "filing-1",
                category_id: "cat",
                source,
                shape,
                undo,
                last: last.as_ref(),
            },
            &self.setting(),
            library,
            &Mutex::new(DupCache::default()),
            &|_| None,
            &Control::default(),
            &|_| {},
        )
        .unwrap()
    }

    fn plan(&self, source: Source) -> Prepared {
        self.plan_with(source, None)
    }

    /// All files and folders without the markers.
    pub(super) fn tree(&self) -> BTreeSet<String> {
        fn walk(dir: &Path, base: &Path, out: &mut BTreeSet<String>) {
            for e in fs::read_dir(dir).unwrap() {
                let p = e.unwrap().path();
                let rel = rel_display(base, &p).unwrap();
                if p.is_dir() {
                    out.insert(format!("{rel}/"));
                    walk(&p, base, out);
                } else if !rel.contains(".cc-") {
                    out.insert(rel);
                }
            }
        }
        let mut out = BTreeSet::new();
        walk(&self.base, &self.base, &mut out);
        out
    }

    pub(super) fn has(&self, rel: &str) -> bool {
        self.base.join(rel).symlink_metadata().is_ok()
    }
}

#[derive(Debug)]
struct Result_ {
    filed: Vec<String>,
    replaced: Vec<String>,
    discarded: Vec<String>,
    skipped: Vec<(String, FsErrorCode)>,
    folders_removed: usize,
    folders_left: usize,
    cancelled: bool,
    moved: Vec<(String, String)>,
}

/// The file names behind the ids of a plan; of a merge, its folder.
fn names(p: &Prepared, ids: &[String]) -> Vec<String> {
    let books: Vec<&BookEntry> = p
        .plan
        .items
        .iter()
        .map(|i| &i.book)
        .chain(p.plan.partners.iter().map(|x| &x.book))
        .chain(p.merges.iter().flatten().map(|(b, _)| b))
        .collect();
    let folder = |id: &String| {
        let merge = p.plan.merges.iter().find(|m| m.id == *id);
        merge.map(|m| m.from.clone())
    };
    ids.iter()
        .map(|id| {
            let book = books.iter().find(|b| b.id == *id);
            book.map(|b| b.name.clone()).or_else(|| folder(id)).unwrap()
        })
        .collect()
}

fn apply_with(lib: &Lib, p: &Prepared, orders: &Orders, control: &Control) -> Result_ {
    let mut writer = (p.plan.source == Source::Loose && !p.plan.undo).then(|| lib.writer());
    let checked = check(p, orders).unwrap();
    let last = Mutex::new(None);
    let moved = Mutex::new(Vec::new());
    let rel = |p: &Path| rel_display(&lib.base, p).unwrap();
    let suffixes = [String::new()];
    apply(
        p,
        &checked,
        &lib.setting(),
        &suffixes,
        writer.as_mut(),
        &|a, b, _| lock(&moved).push((rel(a), rel(b))),
        control,
        &|e| *lock(&last) = Some(e),
    );
    match last.into_inner().unwrap() {
        Some(FilingEvent::Done {
            filed,
            replaced,
            discarded,
            skipped,
            folders_removed,
            folders_left,
            cancelled,
            ..
        }) => Result_ {
            filed: names(p, &filed),
            replaced: names(p, &replaced),
            discarded: names(p, &discarded),
            skipped: skipped
                .into_iter()
                .map(|s| (names(p, &[s.book_id]).remove(0), s.code))
                .collect(),
            folders_removed,
            folders_left,
            cancelled,
            moved: moved.into_inner().unwrap(),
        },
        other => panic!("{other:?}"),
    }
}

fn run(lib: &Lib, p: &Prepared, orders: &Orders) -> Result_ {
    apply_with(lib, p, orders, &Control::default())
}

fn item<'p>(p: &'p Prepared, name: &str) -> &'p PlanItem {
    p.plan
        .items
        .iter()
        .find(|i| i.book.name == name)
        .unwrap_or_else(|| panic!("{name}"))
}

fn id(p: &Prepared, name: &str) -> String {
    let partners = p.plan.partners.iter().map(|x| &x.book);
    p.plan
        .items
        .iter()
        .map(|i| &i.book)
        .chain(partners)
        .find(|b| b.name == name)
        .unwrap()
        .id
        .clone()
}

/// The folder suggested for a book, `+`: new; `?`: the branch is not certain.
fn goes(p: &Prepared, name: &str) -> String {
    let i = item(p, name);
    match i.branch.and_then(|b| i.targets[b].as_ref()) {
        Some(t) => format!("{}{}", if t.new { "+" } else { "" }, t.folder),
        None => "?".into(),
    }
}

pub(super) fn no_orders() -> Orders {
    Orders {
        file: Vec::new(),
        groups: Vec::new(),
        discard: Discard::Delete,
        folders: Vec::new(),
        series: Vec::new(),
    }
}

/// `from → to books/taken`, `?`: only a suggestion.
fn merges(p: &Prepared) -> Vec<String> {
    let shown = p.plan.merges.iter().map(|m| {
        let sure = if m.sure { "" } else { "?" };
        format!("{} → {} {}/{}{sure}", m.from, m.to, m.books, m.taken)
    });
    shown.collect()
}

/// All that is certain, and the suggestions named by their folder.
fn with_merges(p: &Prepared, suggested: &[&str]) -> Orders {
    let chosen =
        p.plan.merges.iter().filter(|m| {
            m.taken < m.books && (m.sure || suggested.iter().any(|s| m.from.ends_with(s)))
        });
    Orders {
        folders: chosen.map(|m| m.id.clone()).collect(),
        ..as_suggested(p)
    }
}

/// Files every book where the plan suggests it.
fn as_suggested(p: &Prepared) -> Orders {
    Orders {
        file: p
            .plan
            .items
            .iter()
            .filter(|i| i.problem.is_none())
            .filter_map(|i| {
                Some(FileBook {
                    book_id: i.book.id.clone(),
                    branch: i.branch?,
                })
            })
            .collect(),
        ..no_orders()
    }
}

fn decide(p: &Prepared, keep: &str, remove: &[(&str, Relation)]) -> Decision {
    Decision {
        keep: id(p, keep),
        remove: remove
            .iter()
            .map(|(n, relation)| Copy {
                book_id: id(p, n),
                relation: *relation,
            })
            .collect(),
    }
}

fn relation(p: &Prepared, name: &str) -> Option<Relation> {
    let id = id(p, name);
    p.plan
        .groups
        .iter()
        .flat_map(|g| &g.members)
        .find(|m| m.book_id == id)
        .map(|m| m.relation)
}

#[test]
fn a_plan_says_where_new_books_go_and_changes_nothing() {
    let lib = Lib::new();
    lib.book("_Imports/Asterix 03 (Ehapa).cbz", 3, 60);
    lib.book("_Imports/Batman 002 (Digital) (Zone-Empire).cbz", 4, 60);
    lib.book("_Imports/_deu/Die Abrafaxe 07.cbz", 5, 60);
    lib.book("_Imports/_deu/Bessy/005.cbz", 6, 60);
    lib.book("_Imports/Xyzzy 01.cbz", 7, 60);
    lib.write("_Imports/broken.cbz", b"PK\x03\x04 nothing");
    lib.write("_Imports/notes.txt", b"x");
    let before = lib.tree();
    let p = lib.plan(Source::Imports);
    assert_eq!(lib.tree(), before);
    let branches: Vec<(&str, Shape)> = p
        .plan
        .branches
        .iter()
        .map(|b| (b.name.as_str(), b.shape))
        .collect();
    assert_eq!(
        branches,
        [("_deu", Shape::Letters2), ("_eng", Shape::Series)]
    );
    assert_eq!(p.plan.items.len(), 6);
    assert_eq!(goes(&p, "Asterix 03 (Ehapa).cbz"), "_deu/a/as/Asterix");
    assert_eq!(
        goes(&p, "Batman 002 (Digital) (Zone-Empire).cbz"),
        "_eng/Batman"
    );
    assert_eq!(goes(&p, "Die Abrafaxe 07.cbz"), "+_deu/a/ab/Die Abrafaxe");
    assert_eq!(goes(&p, "005.cbz"), "_deu/b/be/Bessy");
    // nothing says a language: the user is asked, with a place for every branch
    assert_eq!(goes(&p, "Xyzzy 01.cbz"), "?");
    let folders: Vec<&str> = item(&p, "Xyzzy 01.cbz")
        .targets
        .iter()
        .map(|t| t.as_ref().unwrap().folder.as_str())
        .collect();
    assert_eq!(folders, ["_deu/x/xy/Xyzzy", "_eng/Xyzzy"]);
    assert!(item(&p, "broken.cbz").problem.is_some());
    assert!(p.plan.groups.is_empty() && p.plan.partners.is_empty());
}

#[test]
fn new_books_are_filed_with_their_images_and_leave_no_empty_folder() {
    let lib = Lib::new();
    let from = lib.book("_Imports/Neue/Asterix 03 (Ehapa).cbz", 3, 60);
    lib.write("_Imports/Neue/Asterix 03 (Ehapa).jpg", b"cover");
    lib.book("_Imports/_deu/Die Abrafaxe 07.cbz", 5, 60);
    lib.book("_Imports/_deu/Die_Abrafaxe_08.cbz", 6, 60);
    let bytes = fs::read(&from).unwrap();
    let p = lib.plan(Source::Imports);
    let out = run(&lib, &p, &as_suggested(&p));
    assert_eq!(out.filed.len(), 3, "{out:?}");
    assert!(out.skipped.is_empty() && !out.cancelled);
    assert_eq!(
        fs::read(lib.base.join("_deu/a/as/Asterix/Asterix 03 (Ehapa).cbz")).unwrap(),
        bytes
    );
    assert!(lib.has("_deu/a/as/Asterix/Asterix 03 (Ehapa).jpg"));
    assert!(lib.has("_deu/a/ab/Die Abrafaxe/Die Abrafaxe 07.cbz"));
    assert!(lib.has("_deu/a/ab/Die Abrafaxe/Die_Abrafaxe_08.cbz"));
    // the user's folder is gone; the one named after a branch stays for the next time
    assert!(!lib.has("_Imports/Neue") && lib.has("_Imports/_deu"));
    assert_eq!(out.folders_removed, 1);
    assert!(out.moved.contains(&(
        "_Imports/Neue/Asterix 03 (Ehapa).cbz".into(),
        "_deu/a/as/Asterix/Asterix 03 (Ehapa).cbz".into()
    )));
    // the scan still leaves the import folder out
    assert!(lib.imports.join(move_dir::IMPORT_MARKER).is_file());
}

#[test]
fn a_copy_of_a_book_is_deleted_only_out_of_the_import_folder() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    fs::copy(&old, lib.imports.join("asterix v.cbz")).unwrap();
    lib.book("_Imports/Asterix 06.cbz", 6, 60);
    let p = lib.plan(Source::Imports);
    assert_eq!(relation(&p, "asterix v.cbz"), Some(Relation::Identical));
    assert_eq!(p.plan.partners.len(), 1);
    assert_eq!(p.plan.partners[0].branch, Some(0));
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 05.cbz",
        &[("asterix v.cbz", Relation::Identical)],
    )];
    let out = run(&lib, &p, &orders);
    assert_eq!(out.discarded, ["asterix v.cbz"]);
    assert!(!lib.has("_Imports/asterix v.cbz") && old.is_file());
    assert!(lib.has("_Imports/Asterix 06.cbz"), "nobody decided on it");
    assert!(!lib.has("_Dublicates/_Imports"));
}

#[test]
fn a_discarded_copy_can_go_to_the_duplicates_folder_instead() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    lib.write("_Imports/neu/x", b"stays");
    fs::copy(&old, lib.imports.join("neu/copy.cbz")).unwrap();
    let p = lib.plan(Source::Imports);
    let orders = Orders {
        groups: vec![decide(
            &p,
            "Asterix 05.cbz",
            &[("copy.cbz", Relation::Identical)],
        )],
        discard: Discard::Move,
        folders: Vec::new(),
        series: Vec::new(),
        file: vec![],
    };
    assert_eq!(run(&lib, &p, &orders).discarded, ["copy.cbz"]);
    assert!(lib.has("_Dublicates/_Imports/neu/copy.cbz") && lib.has("_Imports/neu/x"));
}

#[test]
fn a_copy_that_changed_since_the_plan_stays() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    let copy = lib.imports.join("copy.cbz");
    fs::copy(&old, &copy).unwrap();
    let new = lib.book("_Imports/Asterix 06.cbz", 6, 60);
    let p = lib.plan(Source::Imports);
    let mut orders = as_suggested(&p);
    orders
        .file
        .retain(|f| f.book_id == id(&p, "Asterix 06.cbz"));
    orders.groups = vec![decide(
        &p,
        "Asterix 05.cbz",
        &[("copy.cbz", Relation::Identical)],
    )];
    // still being copied, or another book under the same name
    fs::write(&copy, "something else").unwrap();
    fs::write(&new, "something else").unwrap();
    let out = run(&lib, &p, &orders);
    assert!(out.discarded.is_empty() && out.filed.is_empty());
    assert_eq!(
        out.skipped,
        [
            ("copy.cbz".to_owned(), FsErrorCode::DuplicateChanged),
            ("Asterix 06.cbz".to_owned(), FsErrorCode::DuplicateChanged)
        ]
    );
    assert!(copy.is_file() && new.is_file() && old.is_file());
}

/// A relation the request only claims is checked: other pages are no copy.
#[test]
fn a_claimed_relation_is_checked_again() {
    let lib = Lib::new();
    lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    let other = lib.book("_Imports/Asterix 5.cbz", 9, 60);
    let p = lib.plan(Source::Imports);
    assert_eq!(relation(&p, "Asterix 5.cbz"), Some(Relation::Name));
    for r in [Relation::Identical, Relation::Scan] {
        let mut orders = no_orders();
        orders.groups = vec![decide(&p, "Asterix 05.cbz", &[("Asterix 5.cbz", r)])];
        let out = run(&lib, &p, &orders);
        assert_eq!(
            out.skipped,
            [("Asterix 5.cbz".to_owned(), FsErrorCode::DuplicateChanged)]
        );
    }
    assert!(other.is_file());
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 05.cbz",
        &[("Asterix 5.cbz", Relation::Name)],
    )];
    assert!(check(&p, &orders).is_err(), "a name vouches for nothing");
}

/// Deleted for good: only a book the kept one lacks no page of (review 021 #2).
#[test]
fn a_copy_with_pages_the_kept_book_lacks_is_never_deleted_for_good() {
    for (how, goes) in [(Discard::Delete, false), (Discard::Move, true)] {
        let lib = Lib::new();
        let old = lib.write("_deu/a/as/Asterix/Asterix 05.cbz", b"");
        let mut pages = plates(500..512, 60, 80);
        pages.drain(5..7);
        cbz_stored(&old, &refs(&pages));
        let new = lib.book("_Imports/Asterix 05 ganz.cbz", 5, 60);
        let p = lib.plan(Source::Imports);
        let mut orders = no_orders();
        orders.discard = how;
        orders.groups = vec![decide(
            &p,
            "Asterix 05.cbz",
            &[("Asterix 05 ganz.cbz", Relation::Scan)],
        )];
        let out = run(&lib, &p, &orders);
        assert_eq!(out.discarded.len(), usize::from(goes), "{how:?} {out:?}");
        assert_eq!(new.is_file(), !goes);
        assert!(old.is_file());
    }
}

/// Nobody compared the image next to a copy: it is not deleted (review 021 #8).
#[test]
fn images_of_a_deleted_copy_stay() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    fs::copy(&old, lib.imports.join("Kopie.cbz")).unwrap();
    lib.write("_Imports/Kopie.jpg", b"image");
    let p = lib.plan(Source::Imports);
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 05.cbz",
        &[("Kopie.cbz", Relation::Identical)],
    )];
    let out = run(&lib, &p, &orders);
    assert_eq!(out.discarded, ["Kopie.cbz"]);
    assert!(!lib.has("_Imports/Kopie.cbz") && lib.has("_Imports/Kopie.jpg"));
}

/// The folder of the copy moved into the library after the plan, a link in its place: the file
/// behind the path is a book of the library now (review 021 #7).
#[cfg(unix)]
#[test]
fn nothing_goes_through_a_link_that_came_after_the_plan() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    fs::create_dir(lib.imports.join("neu")).unwrap();
    fs::copy(&old, lib.imports.join("neu/Kopie.cbz")).unwrap();
    lib.book("_Imports/neu/Asterix 09.cbz", 9, 60);
    let p = lib.plan(Source::Imports);
    fs::rename(lib.imports.join("neu"), lib.base.join("_deu/neu")).unwrap();
    std::os::unix::fs::symlink(lib.base.join("_deu/neu"), lib.imports.join("neu")).unwrap();
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 05.cbz",
        &[("Kopie.cbz", Relation::Identical)],
    )];
    orders.file = vec![FileBook {
        book_id: id(&p, "Asterix 09.cbz"),
        branch: 0,
    }];
    let before = lib.tree();
    let out = run(&lib, &p, &orders);
    assert_eq!(out.skipped.len(), 2, "{out:?}");
    assert_eq!(lib.tree(), before);
}

/// A series called like the folder for duplicates: filed there, no scan would ever see the book
/// again (review 021 #3).
#[test]
fn nothing_is_filed_into_the_folders_set_aside() {
    let lib = Lib::new();
    fs::remove_dir_all(lib.base.join("_deu")).unwrap();
    fs::remove_dir_all(lib.base.join("_eng")).unwrap();
    for s in ["Batman", "Hellboy", "Fables", "Bone", "Saga"] {
        lib.write(&format!("{s}/{s} 001.cbz"), s.as_bytes());
    }
    lib.book("_Imports/_Dublicates/005 Text.cbz", 5, 60);
    lib.book("_Imports/_Imports 01.cbz", 6, 60);
    lib.book("_Imports/Neuheiten 01.cbz", 7, 60);
    // written in the configuration, not there at the moment
    lib.book("_Imports/Eingang 01.cbz", 8, 60);
    let p = lib.plan(Source::Imports);
    assert_eq!(goes(&p, "Neuheiten 01.cbz"), "+Neuheiten");
    for i in &p.plan.items {
        for t in i.targets.iter().flatten() {
            assert!(!t.folder.starts_with('_') && t.folder != "Eingang", "{i:?}");
        }
    }
    // … and a folder that was set aside after the plan
    let aside = lib.base.join("Neuheiten");
    move_dir::prepare_as(&move_dir::DUPLICATES, &aside, true, &[], &[]).unwrap();
    let mut orders = no_orders();
    orders.file = vec![FileBook {
        book_id: id(&p, "Neuheiten 01.cbz"),
        branch: 0,
    }];
    let out = run(&lib, &p, &orders);
    assert_eq!((out.filed.len(), out.skipped.len()), (0, 1), "{out:?}");
    assert!(lib.has("_Imports/Neuheiten 01.cbz"));
}

#[test]
fn a_better_scan_takes_the_place_of_the_old_book() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    lib.write("_deu/a/as/Asterix/Asterix 05.jpg", b"old cover");
    let old_bytes = fs::read(&old).unwrap();
    let new = lib.book("_Imports/Asterix_05_(Neu).cbz", 5, 120);
    let new_bytes = fs::read(&new).unwrap();
    let p = lib.plan(Source::Imports);
    assert_eq!(relation(&p, "Asterix_05_(Neu).cbz"), Some(Relation::Scan));
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix_05_(Neu).cbz",
        &[("Asterix 05.cbz", Relation::Scan)],
    )];
    let out = run(&lib, &p, &orders);
    assert_eq!(out.replaced, ["Asterix_05_(Neu).cbz"], "{out:?}");
    assert!(out.discarded.is_empty() && out.filed.is_empty());
    // the old one is not lost
    let aside = lib.duplicates.join("_deu/a/as/Asterix");
    assert_eq!(fs::read(aside.join("Asterix 05.cbz")).unwrap(), old_bytes);
    assert!(aside.join("Asterix 05.jpg").is_file());
    assert!(!old.exists() && !new.exists());
    let there = lib.base.join("_deu/a/as/Asterix/Asterix_05_(Neu).cbz");
    assert_eq!(fs::read(there).unwrap(), new_bytes);
    // who reads the old one goes on in the new one
    let to = "_deu/a/as/Asterix/Asterix_05_(Neu).cbz".to_owned();
    assert_eq!(
        out.moved[0],
        ("_deu/a/as/Asterix/Asterix 05.cbz".to_owned(), to)
    );
}

#[test]
fn an_old_book_comes_back_when_the_new_one_cannot_take_its_place() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    lib.write("_deu/a/as/Asterix/Asterix 05.jpg", b"old cover");
    let new = lib.book("_Imports/Asterix 5 neu.cbz", 5, 120);
    let p = lib.plan(Source::Imports);
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 5 neu.cbz",
        &[("Asterix 05.cbz", Relation::Scan)],
    )];
    // another book has the name of the new one: nothing moves at all
    let taken = lib.write("_deu/a/as/Asterix/Asterix 5 neu.cbz", b"another");
    let out = run(&lib, &p, &orders);
    assert_eq!(
        out.skipped,
        [("Asterix 5 neu.cbz".to_owned(), FsErrorCode::AlreadyExists)]
    );
    assert!(old.is_file() && new.is_file() && !lib.has("_Dublicates/_deu"));
    assert_eq!(fs::read(&taken).unwrap(), b"another");
    // it gets there while the old one is moved aside: the old one and its image come back
    let rels = [
        "_deu/a/as/Asterix/Asterix 05.cbz",
        "_deu/a/as/Asterix/Asterix 05.jpg",
    ]
    .map(PathBuf::from);
    let old_bytes = fs::read(&old).unwrap();
    for rel in &rels {
        move_dir::move_into(&lib.duplicates, rel, &lib.base.join(rel)).unwrap();
    }
    assert!(!old.exists());
    let place = Path::new("_deu/a/as/Asterix/Asterix 5 neu.cbz");
    let failed = take_place(&lib.base, &lib.duplicates, place, &new, &rels).unwrap_err();
    assert_eq!(failed, FsErrorCode::AlreadyExists);
    assert_eq!(fs::read(&old).unwrap(), old_bytes);
    assert!(lib.has("_deu/a/as/Asterix/Asterix 05.jpg") && new.is_file());
    assert_eq!(fs::read(&taken).unwrap(), b"another");
    // it cannot come back: said, and nothing is overwritten (review 021 #5)
    move_dir::move_into(&lib.duplicates, &rels[0], &old).unwrap();
    fs::write(&old, b"somebody was faster").unwrap();
    let failed = take_place(&lib.base, &lib.duplicates, place, &new, &rels).unwrap_err();
    assert_eq!(failed, FsErrorCode::OldSetAside);
    assert_eq!(fs::read(&old).unwrap(), b"somebody was faster");
    assert_eq!(fs::read(lib.duplicates.join(&rels[0])).unwrap(), old_bytes);
}

/// Two paths to one file that no identity shows: the last copy comes back (review 021 #7).
#[test]
fn a_copy_that_was_the_book_itself_is_not_deleted() {
    let lib = Lib::new();
    let copy = lib.write("_Imports/Asterix 05.cbz", b"the only one");
    let e = delete_copy(&copy, &|| copy.is_file()).unwrap_err();
    assert_eq!(e.code, FsErrorCode::DuplicateChanged);
    assert_eq!(fs::read(&copy).unwrap(), b"the only one");
    delete_copy(&copy, &|| true).unwrap();
    assert_eq!(fs::read_dir(&lib.imports).unwrap().count(), 1, "the marker");
}

#[test]
fn the_best_of_several_new_copies_replaces_and_the_others_go() {
    let lib = Lib::new();
    lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    let best = lib.book("_Imports/Asterix 05 gross.cbz", 5, 120);
    fs::copy(&best, lib.imports.join("Asterix 05 zwei.cbz")).unwrap();
    let p = lib.plan(Source::Imports);
    assert_eq!(p.plan.groups.len(), 1);
    let mut orders = no_orders();
    orders.groups = vec![decide(
        &p,
        "Asterix 05 gross.cbz",
        &[
            ("Asterix 05 zwei.cbz", Relation::Identical),
            ("Asterix 05.cbz", Relation::Scan),
        ],
    )];
    let out = run(&lib, &p, &orders);
    assert_eq!((out.replaced.len(), out.discarded.len()), (1, 1), "{out:?}");
    assert!(lib.has("_deu/a/as/Asterix/Asterix 05 gross.cbz"));
    assert!(lib.has("_Dublicates/_deu/a/as/Asterix/Asterix 05.cbz"));
    assert_eq!(fs::read_dir(&lib.imports).unwrap().count(), 1, "the marker");
}

#[test]
fn nothing_is_filed_over_another_file() {
    let lib = Lib::new();
    lib.book("_Imports/a/Asterix 07.cbz", 7, 60);
    lib.book("_Imports/b/Asterix 07.cbz", 8, 60);
    lib.book("_Imports/Asterix 01 (Ehapa).cbz", 1, 60);
    let p = lib.plan(Source::Imports);
    let taken: Vec<bool> = p
        .plan
        .items
        .iter()
        .map(|i| i.targets[0].as_ref().unwrap().taken)
        .collect();
    assert_eq!(taken.iter().filter(|t| **t).count(), 1, "a file is there");
    let there = fs::read(lib.base.join(SHELF[0])).unwrap();
    let out = run(&lib, &p, &as_suggested(&p));
    assert_eq!(out.filed, ["Asterix 07.cbz"]);
    assert_eq!(out.skipped.len(), 2);
    assert!(
        out.skipped
            .iter()
            .all(|s| s.1 == FsErrorCode::AlreadyExists)
    );
    assert_eq!(fs::read(lib.base.join(SHELF[0])).unwrap(), there);
    assert!(lib.has("_Imports/Asterix 01 (Ehapa).cbz"));
}

#[test]
fn orders_that_do_not_fit_the_plan_are_refused() {
    let lib = Lib::new();
    let old = lib.book("_deu/a/as/Asterix/Asterix 05.cbz", 5, 60);
    fs::copy(&old, lib.base.join("_deu/a/as/Asterix/Asterix 05 alt.cbz")).unwrap();
    fs::copy(&old, lib.imports.join("Asterix 05 neu.cbz")).unwrap();
    lib.write("_Imports/broken.cbz", b"PK\x03\x04 nothing");
    lib.book("_Imports/01.cbz", 9, 60);
    let p = lib.plan(Source::Imports);
    let new = "Asterix 05 neu.cbz";
    let file = |name: &str, branch| FileBook {
        book_id: id(&p, name),
        branch,
    };
    let same = Relation::Identical;
    let code = |o: Orders| check(&p, &o).err().map(|e| e.code);
    let filing = |file| {
        code(Orders {
            file,
            ..no_orders()
        })
    };
    let deciding = |groups| {
        code(Orders {
            groups,
            ..no_orders()
        })
    };
    assert_eq!(
        code(no_orders()),
        Some(FsErrorCode::DuplicateChanged),
        "nothing to do"
    );
    for bad in [
        "",
        "../../etc/passwd",
        "ffffffffffffffff",
        old.to_str().unwrap(),
    ] {
        let book_id = bad.to_owned();
        assert_eq!(
            filing(vec![FileBook { book_id, branch: 0 }]),
            Some(FsErrorCode::UnknownBook)
        );
    }
    assert!(filing(vec![file(new, 0)]).is_none());
    // no such branch, twice, unreadable, no series, an old book
    assert!(filing(vec![file(new, 7)]).is_some());
    assert!(filing(vec![file(new, 0), file(new, 1)]).is_some());
    assert!(filing(vec![file("broken.cbz", 0)]).is_some());
    assert!(filing(vec![file("01.cbz", 0)]).is_some());
    assert_eq!(
        filing(vec![file("Asterix 05.cbz", 0)]),
        Some(FsErrorCode::UnknownBook)
    );
    // an old book against an old one, two old ones for a new one, against itself
    assert!(
        deciding(vec![decide(
            &p,
            "Asterix 05.cbz",
            &[("Asterix 05 alt.cbz", same)]
        )])
        .is_some()
    );
    let both = [("Asterix 05 alt.cbz", same), ("Asterix 05.cbz", same)];
    assert!(deciding(vec![decide(&p, new, &both)]).is_some());
    assert!(deciding(vec![decide(&p, new, &[(new, same)])]).is_some());
    assert!(
        deciding(vec![decide(
            &p,
            "Asterix 05.cbz",
            &[(new, Relation::Contained)]
        )])
        .is_some()
    );
    // discarded and filed
    let orders = Orders {
        file: vec![file(new, 0)],
        groups: vec![decide(&p, "Asterix 05.cbz", &[(new, same)])],
        discard: Discard::Delete,
        folders: Vec::new(),
        series: Vec::new(),
    };
    assert!(code(orders).is_some());
    // without a duplicates folder nothing is replaced
    let setting = Setting {
        duplicates: None,
        ..lib.setting()
    };
    let library = scan::scan(&lib.base, &lib.extensions).unwrap().0;
    let request = Request {
        id: "x",
        category_id: "cat",
        source: Source::Imports,
        shape: None,
        undo: false,
        last: None,
    };
    let cache = Mutex::new(DupCache::default());
    let bare = plan(
        &request,
        &setting,
        library,
        &cache,
        &|_| None,
        &Control::default(),
        &|_| {},
    )
    .unwrap();
    assert!(!bare.plan.can_replace);
    let orders = Orders {
        groups: vec![decide(&bare, new, &[("Asterix 05.cbz", same)])],
        ..no_orders()
    };
    assert_eq!(
        check(&bare, &orders).err().unwrap().code,
        FsErrorCode::InvalidMoveDir
    );
}

#[test]
fn loose_books_get_their_folders_and_filed_ones_stay() {
    let lib = Lib::new();
    lib.write("_eng/Batman 002 (Digital) (Zone-Empire).cbz", b"2");
    lib.write("_eng/The Boys 01 (Digital).cbz", b"3");
    lib.write("_deu/a/as/Asterix 09 (Ehapa).cbz", b"4");
    lib.write("Einzeln (Ehapa) (Carlsen).cbz", b"5");
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.items.len(), 4, "{:?}", p.plan.items);
    assert_eq!(
        goes(&p, "Batman 002 (Digital) (Zone-Empire).cbz"),
        "_eng/Batman"
    );
    assert_eq!(goes(&p, "The Boys 01 (Digital).cbz"), "+_eng/The Boys");
    assert_eq!(goes(&p, "Asterix 09 (Ehapa).cbz"), "_deu/a/as/Asterix");
    // new folders by letters, because the user wants them
    let letters = lib.plan_with(Source::Loose, Some(Shape::Letters2));
    assert_eq!(
        goes(&letters, "The Boys 01 (Digital).cbz"),
        "+_eng/t/th/The Boys"
    );
    assert_eq!(
        goes(&letters, "Batman 002 (Digital) (Zone-Empire).cbz"),
        "_eng/Batman"
    );
    let out = run(&lib, &p, &as_suggested(&p));
    assert!(out.filed.len() >= 3 && out.skipped.is_empty(), "{out:?}");
    assert!(lib.has("_eng/The Boys/The Boys 01 (Digital).cbz"));
    for p in SHELF {
        assert!(lib.has(p), "{p}");
    }
}

/// `godzilla 01 carlsen`, `godzilla 02 carlsen`: one folder for the series, and theirs go.
#[test]
fn volumes_in_folders_of_their_own_get_the_folder_of_the_series() {
    let lib = Lib::new();
    for n in ["01", "02", "07"] {
        let dir = format!("_deu/g/go/godzilla {n} carlsen");
        lib.write(
            &format!("{dir}/godzilla_{n}__carlsen___1998.cbr"),
            n.as_bytes(),
        );
        lib.write(&format!("{dir}/godzilla_{n}__carlsen___1998.jpg"), b"jpg");
    }
    lib.write("_deu/g/go/Goofy 1979/Goofy 1979 - 01.cbr", b"g1");
    lib.write("_deu/g/go/Goofy 1980/Goofy 1980 - 01.cbr", b"g2");
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.items.len(), 3, "{:?}", p.plan.items);
    assert_eq!(
        goes(&p, "godzilla_01__carlsen___1998.cbr"),
        "+_deu/g/go/godzilla"
    );
    let out = run(&lib, &p, &as_suggested(&p));
    assert_eq!((out.filed.len(), out.folders_removed), (3, 3), "{out:?}");
    for n in ["01", "02", "07"] {
        let book = format!("_deu/g/go/godzilla/godzilla_{n}__carlsen___1998");
        assert!(
            lib.has(&format!("{book}.cbr")) && lib.has(&format!("{book}.jpg")),
            "{book}"
        );
    }
    assert!(!lib.has("_deu/g/go/godzilla 01 carlsen"));
    assert!(lib.has("_deu/g/go/Goofy 1979/Goofy 1979 - 01.cbr"));
    // done: there is nothing left to do
    assert!(lib.plan(Source::Loose).plan.items.is_empty());
}

/// No order to learn from: one is proposed, and said to be only that. Nothing moves by itself.
#[test]
fn a_library_without_folders_gets_a_proposal() {
    let lib = Lib::new();
    fs::remove_dir_all(lib.base.join("_deu")).unwrap();
    fs::remove_dir_all(lib.base.join("_eng")).unwrap();
    // no book at all
    lib.book("_Imports/Asterix 03.cbz", 3, 60);
    let p = lib.plan(Source::Imports);
    assert_eq!(p.plan.proposed, Some(Shape::Letters2));
    assert_eq!(goes(&p, "Asterix 03.cbz"), "+a/as/Asterix");
    // all books in one folder
    for n in [
        "Asterix 01.cbz",
        "Asterix 02.cbz",
        "Bessy 001.cbz",
        "Hägar.cbz",
    ] {
        lib.write(n, n.as_bytes());
    }
    let before = lib.tree();
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.proposed, Some(Shape::Letters2));
    assert_eq!(p.plan.items.len(), 4);
    assert_eq!(goes(&p, "Asterix 01.cbz"), "+a/as/Asterix");
    assert_eq!(lib.tree(), before, "a proposal is no order");
    // the user wants another one, or none
    let series = lib.plan_with(Source::Loose, Some(Shape::Series));
    assert_eq!(series.plan.proposed, None);
    assert_eq!(goes(&series, "Bessy 001.cbz"), "+Bessy");
    let flat = lib.plan_with(Source::Loose, Some(Shape::Flat));
    assert!(flat.plan.items.is_empty() && flat.plan.proposed.is_none());
    // carried out, the library has an order: nothing is proposed any more
    assert_eq!(run(&lib, &p, &as_suggested(&p)).filed.len(), 4);
    assert!(lib.has("a/as/Asterix/Asterix 02.cbz") && lib.has("b/be/Bessy/Bessy 001.cbz"));
    let p = lib.plan(Source::Imports);
    assert_eq!(p.plan.proposed, None);
    assert_eq!(goes(&p, "Asterix 03.cbz"), "a/as/Asterix");
    // … and one that has an order never gets a proposal
    assert_eq!(Lib::new().plan(Source::Loose).plan.proposed, None);
}

#[test]
fn empty_folders_go_and_the_special_ones_stay() {
    let lib = Lib::new();
    fs::create_dir_all(lib.base.join("_deu2/comics")).unwrap();
    fs::create_dir_all(lib.base.join("_Dublicates/_deu/leer")).unwrap();
    fs::create_dir_all(lib.base.join("_Imports/leer")).unwrap();
    fs::create_dir_all(lib.base.join("_eng/Batman/leer")).unwrap();
    fs::create_dir_all(lib.base.join("_eng/voll")).unwrap();
    let p = lib.plan(Source::Empty);
    assert_eq!(p.plan.folders, ["_deu2", "_eng/Batman/leer", "_eng/voll"]);
    // somebody uses one of them in the meantime
    lib.write("_eng/voll/neu.cbz", b"x");
    let out = run(&lib, &p, &no_orders());
    assert_eq!((out.folders_removed, out.folders_left), (3, 1));
    assert!(!lib.has("_deu2") && lib.has("_eng/voll/neu.cbz"));
    assert!(lib.has("_Imports/leer") && lib.has("_Dublicates/_deu/leer"));
}

/// `Betty & Dodge` and `Betty und Dodge` (design 023 E6).
#[test]
fn folders_of_one_series_become_one() {
    let lib = Lib::new();
    lib.write("_deu/b/be/Betty & Dodge/Betty & Dodge 07.cbz", b"7");
    lib.write("_deu/b/be/Betty & Dodge/Betty & Dodge 07.jpg", b"jpg");
    lib.write(
        "_deu/b/be/Betty & Dodge/Specials/Betty Special.cbz",
        b"special",
    );
    for n in ["01", "02", "03"] {
        lib.write(
            &format!("_deu/b/be/Betty und Dodge/Betty_und_Dodge_{n}.cbz"),
            n.as_bytes(),
        );
    }
    let before = lib.tree();
    let p = lib.plan(Source::Loose);
    assert!(p.plan.items.is_empty(), "{:?}", p.plan.items);
    assert_eq!(
        merges(&p),
        ["_deu/b/be/Betty & Dodge → _deu/b/be/Betty und Dodge 2/0"]
    );
    assert_eq!(lib.tree(), before, "a plan changes nothing");
    let out = run(&lib, &p, &with_merges(&p, &[]));
    assert_eq!(out.filed.len(), 2, "{out:?}");
    assert!(out.skipped.is_empty() && out.folders_removed == 2);
    for f in [
        "Betty & Dodge 07.cbz",
        "Betty & Dodge 07.jpg",
        "Specials/Betty Special.cbz",
        "Betty_und_Dodge_01.cbz",
    ] {
        assert!(lib.has(&format!("_deu/b/be/Betty und Dodge/{f}")), "{f}");
    }
    assert!(!lib.has("_deu/b/be/Betty & Dodge"));
    let again = lib.plan(Source::Loose);
    assert!(again.plan.merges.is_empty() && again.plan.items.is_empty());
}

#[test]
fn a_name_that_is_there_already_stays_where_it_is() {
    let lib = Lib::new();
    lib.write("_deu/b/be/Betty & Dodge/01.cbz", b"other");
    lib.write("_deu/b/be/Betty & Dodge/02.cbz", b"2");
    lib.write("_deu/b/be/Betty und Dodge/01.cbz", b"1");
    lib.write("_deu/b/be/Betty und Dodge/03.cbz", b"3");
    lib.write("_deu/b/be/Betty und Dodge/04.cbz", b"4");
    // nothing of this one can go
    lib.write("_deu/r/ra/Rantanplan/1.cbz", b"1");
    lib.write("_deu/r/ra/Rantanplan/2.cbz", b"2");
    lib.write("_deu/r/ra/Ran Tan Plan/1.cbz", b"one");
    let p = lib.plan(Source::Loose);
    assert_eq!(
        merges(&p),
        [
            "_deu/b/be/Betty & Dodge → _deu/b/be/Betty und Dodge 2/1",
            "_deu/r/ra/Rantanplan → _deu/r/ra/Ran Tan Plan 2/1",
        ]
    );
    let out = run(&lib, &p, &with_merges(&p, &[]));
    assert_eq!(out.filed.len(), 2);
    assert_eq!(
        out.skipped,
        [
            (
                "_deu/b/be/Betty & Dodge".to_owned(),
                FsErrorCode::AlreadyExists
            ),
            (
                "_deu/r/ra/Rantanplan".to_owned(),
                FsErrorCode::AlreadyExists
            ),
        ]
    );
    let there = |p: &str| fs::read(lib.base.join(p)).unwrap();
    assert_eq!(there("_deu/b/be/Betty & Dodge/01.cbz"), b"other");
    assert_eq!(there("_deu/b/be/Betty und Dodge/01.cbz"), b"1");
    // what is left has no place there: it cannot be ordered
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.merges.len(), 2);
    let orders = Orders {
        folders: vec![p.plan.merges[0].id.clone()],
        ..no_orders()
    };
    assert!(check(&p, &orders).is_err());
}

#[test]
fn a_suggestion_waits_for_a_yes_and_takes_loose_books_along() {
    let lib = Lib::new();
    let own = "_deu/b/be/Benni Bärenstark";
    lib.write(&format!("{own}/Benni Bärenstark 01.cbz"), b"1");
    lib.write(&format!("{own}/Benni Bärenstark 02.cbz"), b"2");
    lib.write(&format!("{own}/Benni Bärenstark 03.cbz"), b"3");
    let other = "_deu/b/be/Bennie Bärenstark";
    lib.write(&format!("{other}/Bennie Bärenstark 04.cbz"), b"4");
    lib.write(
        &format!("{other} 05 - Der Zirkus/Bennie Bärenstark 05 - Der Zirkus.cbz"),
        b"5",
    );
    let p = lib.plan(Source::Loose);
    assert_eq!(goes(&p, "Bennie Bärenstark 05 - Der Zirkus.cbz"), other);
    assert_eq!(merges(&p), [format!("{other} → {own} 2/0?")]);
    // no yes: only the loose one goes, to its own series
    let checked = check(&p, &with_merges(&p, &[])).unwrap();
    assert!(checked.merges.is_empty());
    let out = run(&lib, &p, &with_merges(&p, &["Bennie Bärenstark"]));
    assert_eq!(out.filed.len(), 2, "{out:?}");
    assert!(lib.has(&format!("{own}/Bennie Bärenstark 04.cbz")));
    assert!(lib.has(&format!("{own}/Bennie Bärenstark 05 - Der Zirkus.cbz")));
    assert!(!lib.has(other));
}

/// `024 - Donald …`: the user says what series that is (E8).
#[test]
fn books_without_a_series_get_one_by_hand() {
    let lib = Lib::new();
    for (n, title) in [("024", "Donald geht ein Licht auf"), ("025", "Donald 🦸")] {
        lib.write(
            &format!("_deu/_/__/{n} - {title}/{n} - {title}.cbz"),
            n.as_bytes(),
        );
    }
    lib.write("_deu/_/__/100 Bullets/100 Bullets 01.cbz", b"100");
    lib.write(
        "_deu/a/as/Asterix/01 - Der Gallier.cbz",
        b"no name of its own",
    );
    let p = lib.plan(Source::Loose);
    let names: Vec<&str> = p.plan.items.iter().map(|i| i.book.name.as_str()).collect();
    assert_eq!(
        names,
        ["024 - Donald geht ein Licht auf.cbz", "025 - Donald 🦸.cbz"]
    );
    let deu = p
        .plan
        .branches
        .iter()
        .position(|b| b.name == "_deu")
        .unwrap();
    for i in &p.plan.items {
        assert_eq!(i.branch, Some(deu));
        assert!(i.targets.iter().all(Option::is_none));
    }
    let give = |name: &str, books: &[&str]| SeriesOrder {
        name: name.into(),
        books: books
            .iter()
            .map(|b| FileBook {
                book_id: id(&p, b),
                branch: deu,
            })
            .collect(),
    };
    let orders = |series: Vec<SeriesOrder>| Orders {
        series,
        ..no_orders()
    };
    // no name, no book, a book twice, one that is not in the plan
    let twice = [names[0], names[0]];
    for bad in [
        give(" . ", &names),
        give("Donald", &[]),
        give("Donald", &twice),
        give(&"x".repeat(MAX_SERIES_NAME + 1), &names),
    ] {
        assert!(check(&p, &orders(vec![bad])).is_err());
    }
    // a name is one folder, whatever is in it; one that is there is found
    let out = run(
        &lib,
        &p,
        &orders(vec![
            give("../Donald / Duck", &names[..1]),
            give("die asterix", &names[1..]),
        ]),
    );
    assert_eq!(out.filed.len(), 2, "{out:?}");
    assert!(lib.has("_deu/d/do/Donald Duck/024 - Donald geht ein Licht auf.cbz"));
    assert!(lib.has("_deu/a/as/Asterix/025 - Donald 🦸.cbz"));
    assert!(!lib.has("_deu/_/__/024 - Donald geht ein Licht auf"));
}

/// The name that was typed is the one that counts: not a folder that only has the same words
/// without its `und` (review 023 #5).
#[test]
fn a_series_by_hand_is_no_other_one() {
    let lib = Lib::new();
    let deu = "_deu/k/ki/King und Kong";
    lib.write(&format!("{deu}/King und Kong 01.cbz"), b"k1");
    lib.write(&format!("{deu}/King und Kong 02.cbz"), b"k2");
    for n in ["024", "025"] {
        lib.write(
            &format!("_deu/_/__/{n} - Der Affe/{n} - Der Affe.cbz"),
            b"x",
        );
    }
    let p = lib.plan(Source::Loose);
    let give = |name: &str, book: &str| SeriesOrder {
        name: name.into(),
        books: vec![FileBook {
            book_id: id(&p, book),
            branch: p.plan.items[0].branch.unwrap(),
        }],
    };
    let orders = Orders {
        series: vec![
            give("King Kong", "024 - Der Affe.cbz"),
            give("king & kong", "025 - Der Affe.cbz"),
        ],
        ..no_orders()
    };
    let out = run(&lib, &p, &orders);
    assert_eq!(out.filed.len(), 2, "{out:?}");
    assert!(lib.has("_deu/k/ki/King Kong/024 - Der Affe.cbz"));
    assert!(lib.has(&format!("{deu}/025 - Der Affe.cbz")));
}

/// A book that got its series by hand does not have to go with its folder as well (review 023
/// #9).
#[test]
fn a_book_goes_once_by_hand_or_with_its_folder() {
    let lib = Lib::new();
    let (one, two) = ("_deu/_/__/024 - Der Koenig", "_deu/_/__/024 - Der König");
    lib.write(&format!("{one}/024 - Der Koenig.cbz"), b"1");
    lib.write(&format!("{two}/024 - Der König (Ehapa).cbz"), b"2");
    let p = lib.plan(Source::Loose);
    let all = with_merges(&p, &[]);
    assert_eq!(all.folders.len(), 1, "{:?}", p.plan.merges);
    let books = p.plan.items.iter().map(|i| FileBook {
        book_id: i.book.id.clone(),
        branch: i.branch.unwrap(),
    });
    let orders = Orders {
        series: vec![SeriesOrder {
            name: "Donald".into(),
            books: books.collect(),
        }],
        folders: all.folders,
        ..no_orders()
    };
    assert_eq!(orders.series[0].books.len(), 2);
    let out = run(&lib, &p, &orders);
    assert_eq!((out.filed.len(), out.skipped.len()), (2, 0), "{out:?}");
}

/// After grouping there are no empty folders (E10); they go first, so that a book can move into
/// a folder of that name.
#[test]
fn grouping_removes_empty_folders() {
    let lib = Lib::new();
    lib.write(
        "_deu/g/go/godzilla 01 carlsen/godzilla_01__carlsen___1998.cbz",
        b"1",
    );
    lib.write(
        "_deu/g/go/godzilla 02 carlsen/godzilla_02__carlsen___1998.cbz",
        b"2",
    );
    for dir in ["_deu/g/go/godzilla/leer", "_deu/x/xy", "_Imports/leer"] {
        fs::create_dir_all(lib.base.join(dir)).unwrap();
    }
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.folders, ["_deu/g/go/godzilla", "_deu/x"]);
    assert_eq!(p.plan.items.len(), 2);
    let out = run(&lib, &p, &as_suggested(&p));
    assert_eq!((out.filed.len(), out.folders_left), (2, 0), "{out:?}");
    // the two with a folder in each, and the two of the volumes
    assert_eq!(out.folders_removed, 6);
    assert!(lib.has("_deu/g/go/godzilla/godzilla_01__carlsen___1998.cbz"));
    assert!(!lib.has("_deu/x") && lib.has("_Imports/leer"));
    // empty folders alone are something to do, too
    fs::create_dir_all(lib.base.join("_eng/leer")).unwrap();
    let p = lib.plan(Source::Loose);
    assert!(p.plan.items.is_empty() && p.plan.merges.is_empty());
    assert_eq!(run(&lib, &p, &no_orders()).folders_removed, 1);
    // imports leave the library as it is
    fs::create_dir_all(lib.base.join("_eng/leer")).unwrap();
    assert!(lib.plan(Source::Imports).plan.folders.is_empty());
}

#[test]
fn a_run_with_loose_books_can_be_taken_back() {
    let lib = Lib::new();
    let volume = "_deu/g/go/godzilla 01 carlsen/godzilla_01__carlsen___1998";
    lib.write(&format!("{volume}.cbz"), b"1");
    lib.write(&format!("{volume}.jpg"), b"jpg");
    lib.write(
        "_deu/g/go/godzilla 02 carlsen/godzilla_02__carlsen___1998.cbz",
        b"2",
    );
    lib.write("_deu/b/be/Betty & Dodge/Betty & Dodge 07.cbz", b"7");
    lib.write("_deu/b/be/Betty und Dodge/Betty_und_Dodge_01.cbz", b"b1");
    lib.write("_deu/b/be/Betty und Dodge/Betty_und_Dodge_02.cbz", b"b2");
    let before = lib.tree();
    // nothing to take back yet
    let p = lib.plan(Source::Loose);
    assert_eq!(p.plan.last, None);
    assert!(
        lib.plan_for(Source::Loose, None, true)
            .plan
            .items
            .is_empty()
    );
    assert_eq!(run(&lib, &p, &with_merges(&p, &[])).filed.len(), 3);
    let after = lib.tree();
    assert_ne!(after, before);
    let p = lib.plan(Source::Loose);
    let last = LastBooks {
        books: 3,
        started_ms: 7,
    };
    assert_eq!(p.plan.last, Some(last));
    // whole folders know nothing of it
    let undo = lib.plan_for(Source::Loose, None, true);
    assert!(undo.plan.undo && undo.plan.merges.is_empty() && undo.plan.folders.is_empty());
    assert_eq!(
        goes(&undo, "Betty & Dodge 07.cbz"),
        "+_deu/b/be/Betty & Dodge"
    );
    // one is somewhere else by now, one place is taken
    let out = run(&lib, &undo, &as_suggested(&undo));
    assert_eq!((out.filed.len(), out.skipped.len()), (3, 0), "{out:?}");
    assert_eq!(lib.tree(), before);
}

#[test]
fn a_book_whose_old_place_is_taken_stays_when_a_run_is_taken_back() {
    let lib = Lib::new();
    for n in ["07", "08"] {
        lib.write(&format!("_deu/b/be/Betty & Dodge/{n}.cbz"), n.as_bytes());
    }
    for n in ["01", "02", "03"] {
        lib.write(&format!("_deu/b/be/Betty und Dodge/{n}.cbz"), n.as_bytes());
    }
    let p = lib.plan(Source::Loose);
    assert_eq!(run(&lib, &p, &with_merges(&p, &[])).filed.len(), 2);
    lib.write("_deu/b/be/Betty & Dodge/07.cbz", b"new");
    fs::remove_file(lib.base.join("_deu/b/be/Betty und Dodge/08.cbz")).unwrap();
    let undo = lib.plan_for(Source::Loose, None, true);
    assert_eq!(undo.plan.items.len(), 1);
    assert!(undo.plan.items[0].targets[0].as_ref().unwrap().taken);
    let out = run(&lib, &undo, &as_suggested(&undo));
    assert_eq!(out.skipped.len(), 1);
    assert!(lib.has("_deu/b/be/Betty und Dodge/07.cbz"));
}

/// What cannot be written down cannot be taken back: nothing moves.
#[cfg(unix)]
#[test]
fn without_a_journal_no_loose_book_moves() {
    let lib = Lib::new();
    lib.write("_eng/The Boys 01 (Digital).cbz", b"3");
    let p = lib.plan(Source::Loose);
    let before = lib.tree();
    fs::create_dir(lib.config()).unwrap();
    fs::write(lib.config().join(journal::DIR_NAME), "x").unwrap();
    let last = Mutex::new(None);
    let mut writer = Writer::new(
        &lib.config(),
        Head {
            version: journal::VERSION,
            category: "cat".into(),
            base: lib.base.to_string_lossy().into(),
            kind: journal::Kind::Books,
            area: String::new(),
            shape: Shape::Series,
            started_ms: 7,
        },
    );
    apply(
        &p,
        &check(&p, &as_suggested(&p)).unwrap(),
        &lib.setting(),
        &[],
        Some(&mut writer),
        &|_, _, _| {},
        &Control::default(),
        &|e| *lock(&last) = Some(e),
    );
    assert!(matches!(
        last.into_inner().unwrap(),
        Some(FilingEvent::Failed { .. })
    ));
    assert_eq!(lib.tree(), before);
}

#[test]
fn merges_are_only_what_the_plan_says() {
    let lib = Lib::new();
    lib.write("_deu/b/be/Betty & Dodge/07.cbz", b"7");
    lib.write("_deu/b/be/Betty und Dodge/01.cbz", b"1");
    lib.write("_deu/b/be/Betty und Dodge/02.cbz", b"2");
    let p = lib.plan(Source::Loose);
    let id = p.plan.merges[0].id.clone();
    let of = |folders: Vec<String>| {
        check(
            &p,
            &Orders {
                folders,
                ..no_orders()
            },
        )
        .err()
        .map(|e| e.code)
    };
    assert_eq!(of(vec![id.clone()]), None);
    assert_eq!(of(vec!["x".into()]), Some(FsErrorCode::UnknownBook));
    assert!(of(vec![id.clone(), id]).is_some());
    assert!(of(vec![]).is_some(), "nothing to do");
    // who wants no folders for series gets none put together
    let flat = lib.plan_with(Source::Loose, Some(Shape::Flat));
    assert!(flat.plan.merges.is_empty());
}

#[test]
fn a_cancelled_run_leaves_the_rest_alone() {
    let lib = Lib::new();
    lib.book("_Imports/Asterix 03 (Ehapa).cbz", 3, 60);
    let p = lib.plan(Source::Imports);
    let control = Control::default();
    control.cancel();
    let before = lib.tree();
    let out = apply_with(&lib, &p, &as_suggested(&p), &control);
    assert!(out.cancelled && out.filed.is_empty());
    assert_eq!(lib.tree(), before);
    // … and a cancelled plan is none
    let library = scan::scan(&lib.base, &lib.extensions).unwrap().0;
    let request = Request {
        id: "x",
        category_id: "cat",
        source: Source::Imports,
        shape: None,
        undo: false,
        last: None,
    };
    let cache = Mutex::new(DupCache::default());
    assert!(
        plan(
            &request,
            &lib.setting(),
            library,
            &cache,
            &|_| None,
            &control,
            &|_| {}
        )
        .is_err()
    );
}

#[cfg(unix)]
#[test]
fn links_are_neither_imported_nor_followed() {
    use std::os::unix::fs::symlink;
    let lib = Lib::new();
    let outside = lib.base.parent().unwrap().join("outside");
    fs::create_dir(&outside).unwrap();
    fs::write(outside.join("secret.cbz"), "x").unwrap();
    symlink(outside.join("secret.cbz"), lib.imports.join("link.cbz")).unwrap();
    symlink(&outside, lib.imports.join("folder")).unwrap();
    lib.book("_Imports/Asterix 03 (Ehapa).cbz", 3, 60);
    let p = lib.plan(Source::Imports);
    assert_eq!(p.plan.items.len(), 1);
    // the folder of the series is a link to somewhere else by now
    fs::rename(lib.base.join("_deu/a/as/Asterix"), outside.join("Asterix")).unwrap();
    symlink(outside.join("Asterix"), lib.base.join("_deu/a/as/Asterix")).unwrap();
    let out = run(&lib, &p, &as_suggested(&p));
    assert!(out.filed.is_empty() && out.skipped.len() == 1);
    assert!(lib.has("_Imports/Asterix 03 (Ehapa).cbz"));
}

/// macOS on a disk that takes names apart lists a folder in another form than it was made in
/// (review 023 #4). Elsewhere, two forms are two folders.
#[cfg(target_os = "macos")]
#[test]
fn a_run_is_taken_back_whatever_form_the_names_are_listed_in() {
    let lib = Lib::new();
    let nfd = "Ra\u{308}cher";
    lib.write(&format!("_deu/r/ra/{nfd}/{nfd} 01.cbz"), b"1");
    lib.write("_deu/a/as/Asterix/Asterix 01.cbz", b"2");
    let place = |folder: &str| -> Vec<String> {
        ["_deu", "r", "ra", folder, "Rächer 01.cbz"]
            .map(str::to_owned)
            .into()
    };
    let step = Moved {
        from: place("Raecher"),
        to: place("Rächer"),
    };
    write_down(&mut lib.writer(), &step).ok().unwrap();
    let undo = lib.plan_for(Source::Loose, None, true);
    assert_eq!(undo.plan.items.len(), 1, "{:?}", undo.plan.items);
}

/// The book of the run is gone; one whose name only looks the same is another one – Linux and
/// Windows know both.
#[test]
fn a_book_in_another_form_is_no_stand_in_for_one_that_is_gone() {
    let lib = Lib::new();
    let nfd = "Ra\u{308}cher";
    lib.write(&format!("_deu/r/ra/{nfd}/{nfd} 01.cbz"), b"1");
    lib.write("_deu/a/as/Asterix/Asterix 01.cbz", b"2");
    let step = |[one, two]: [&str; 2], from: &str, to: &str, name: &str| {
        let place = |f: &str| ["_deu", one, two, f, name].map(str::to_owned).into();
        Moved {
            from: place(from),
            to: place(to),
        }
    };
    let mut writer = lib.writer();
    for moved in [
        step(["r", "ra"], "Raecher", "Rächer", "Rächer 01.cbz"),
        step(["a", "as"], "Asterics", "Asterix", "Asterix 01.cbz"),
    ] {
        write_down(&mut writer, &moved).ok().unwrap();
    }
    let books = lib.books();
    fs::remove_dir_all(lib.base.join(format!("_deu/r/ra/{nfd}"))).unwrap();
    let undo = lib.plan_of(books, Source::Loose, None, true);
    let names: Vec<&str> = undo.plan.items.iter().map(|i| &*i.book.name).collect();
    assert_eq!(names, ["Asterix 01.cbz"]);
}

/// The share says no, and yet the book is where it should be: the answer was lost (review 023
/// #10).
#[test]
fn a_book_that_went_in_spite_of_an_error_has_moved() {
    let lib = Lib::new();
    let (from, to) = (lib.base.join("a/1.cbz"), lib.base.join("b/1.cbz"));
    lib.write("a/1.cbz", b"one");
    let before = file_stamp(&from);
    assert!(!went(&from, &to, before.as_ref()));
    fs::create_dir_all(to.parent().unwrap()).unwrap();
    fs::rename(&from, &to).unwrap();
    assert!(went(&from, &to, before.as_ref()));
    // another file of that name
    fs::write(&to, b"another one").unwrap();
    assert!(!went(&from, &to, before.as_ref()));
    // both are there
    lib.write("a/1.cbz", b"one");
    fs::copy(&from, &to).unwrap();
    assert!(!went(&from, &to, file_stamp(&from).as_ref()));
    assert!(!went(&lib.base.join("none"), &to, None));
}
