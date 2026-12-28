//! Tests of the new order of series folders (design 022): lists of paths, no file system.

use super::*;
use unicode_normalization::UnicodeNormalization;

const SHAPES: [Shape; 3] = [Shape::Letters2, Shape::Letters1, Shape::Series];

/// The folders of a list of books as a disk, as the server has it (`caseless`: a Mac).
#[derive(Default)]
struct Paths {
    folders: HashSet<String>,
    caseless: bool,
    aside: &'static [&'static str],
    stays: &'static [&'static str],
}

impl Paths {
    fn of(books: &[String]) -> Self {
        let mut folders = HashSet::new();
        for b in books {
            let mut dir = b.as_str();
            while let Some((up, _)) = dir.rsplit_once('/') {
                folders.insert(up.to_owned());
                dir = up;
            }
        }
        Paths {
            folders,
            ..Paths::default()
        }
    }
}

impl Disk for Paths {
    fn exists(&self, folders: &[String]) -> bool {
        let path = folders.join("/");
        self.folders.contains(&path)
            || self.caseless && self.folders.iter().any(|f| caseless(f) == caseless(&path))
    }
    fn aside(&self, folders: &[String]) -> bool {
        self.aside.contains(&folders.join("/").as_str())
    }
    fn stays(&self, folders: &[String]) -> bool {
        self.stays.contains(&folders.join("/").as_str())
    }
}

fn places(books: &[String]) -> Vec<Place<'_>> {
    books
        .iter()
        .map(|b| {
            let mut folders: Vec<&str> = b.split('/').collect();
            let name = folders.pop().unwrap();
            Place { folders, name }
        })
        .collect()
}

fn look(books: &[String], branch: Option<usize>, shape: Shape, disk: &Paths) -> Regrouped {
    let places = places(books);
    Layout::learn(&places).regroup(&places, branch, shape, disk)
}

fn regroup(books: &[String], shape: Shape) -> Regrouped {
    look(books, None, shape, &Paths::of(books))
}

/// The books after the first `n` moves.
fn carried(books: &[String], found: &Regrouped, n: usize) -> Vec<String> {
    let mut out = books.to_vec();
    for m in found.moves.iter().filter(|m| !m.taken).take(n) {
        let from = m.from.join("/") + "/";
        let to = m.to.join("/") + "/";
        let mut books = 0;
        for b in &mut out {
            if let Some(rest) = b.strip_prefix(&from) {
                *b = format!("{to}{rest}");
                books += 1;
            }
        }
        assert_eq!(books, m.books, "{from}");
    }
    out.sort();
    out
}

fn list(books: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = books.iter().map(|b| (*b).to_owned()).collect();
    out.sort();
    out
}

/// The same library in each of the three orders.
fn library(shape: Shape) -> Vec<String> {
    let nfd = |s: &str| s.nfd().collect::<String>();
    // letter folders, folder, books
    let series: Vec<([&str; 2], String, &[&str])> = vec![
        (
            ["a", "as"],
            "Asterix".into(),
            &["Asterix 01.cbz", "Sonderbände/Asterix Sonderband 1.cbz"],
        ),
        (
            ["b", "ba"],
            "Batman".into(),
            &["Batman 001.cbz", "Batman 002.cbz"],
        ),
        (["g", "go"], "Die Göttin".into(), &["Die Göttin 01.cbr"]),
        (
            ["m", "mo"],
            "Mosaik".into(),
            &["1955/Mosaik 1955-01.cbz", "1956/Mosaik 1956-02.cbz"],
        ),
        (["o", "ol"], nfd("Öland"), &["Öland 01.cbz", "Öland 02.cbz"]),
        (
            ["u", "ub"],
            "Über den Wolken".into(),
            &["Über den Wolken 01.cbz"],
        ),
        (["u", "ub"], nfd("Übermorgen"), &["Übermorgen 01.cbz"]),
        (
            ["s", "sc"],
            "Die Schlümpfe".into(),
            &["Die Schlümpfe 01.cbz", "Die Schlümpfe 02.cbz"],
        ),
        (
            ["t", "ti"],
            "Tim & Struppi".into(),
            &["Tim und Struppi 01.cbz"],
        ),
        (["_", "__"], "3 Musketiere".into(), &["3 Musketiere 01.cbz"]),
        (["_", "__"], "'68".into(), &["'68 01.cbz"]),
        (["d", "d_"], "D'Artagnan".into(), &["D'Artagnan 01.cbz"]),
    ];
    let mut out = Vec::new();
    for ([first, second], folder, books) in series {
        let above = match shape {
            Shape::Letters2 => format!("{first}/{second}/"),
            Shape::Letters1 => format!("{first}/"),
            _ => String::new(),
        };
        out.extend(books.iter().map(|b| format!("{above}{folder}/{b}")));
    }
    out.sort();
    out
}

#[test]
fn every_order_becomes_every_other_one_and_back() {
    for from in SHAPES {
        for to in SHAPES {
            let before = library(from);
            let found = regroup(&before, to);
            let after = carried(&before, &found, usize::MAX);
            assert_eq!(after, library(to), "{from:?} → {to:?}");
            assert!(!found.moves.iter().any(|m| m.taken), "{from:?} → {to:?}");
            assert_eq!(found.moves.len() + found.there, 12, "{from:?} → {to:?}");
            assert_eq!(found.moves.is_empty(), from == to, "{from:?} → {to:?}");
            assert_eq!(
                carried(&after, &regroup(&after, from), usize::MAX),
                before,
                "{to:?} → {from:?}"
            );
        }
    }
}

#[test]
fn a_run_stopped_anywhere_goes_on_with_the_rest() {
    for from in SHAPES {
        for to in SHAPES {
            for n in 0..12 {
                let half = carried(&library(from), &regroup(&library(from), to), n);
                let found = regroup(&half, to);
                assert_eq!(
                    carried(&half, &found, usize::MAX),
                    library(to),
                    "{from:?} → {to:?} after {n}"
                );
            }
        }
    }
}

#[test]
fn only_the_branch_that_was_chosen() {
    let both: Vec<String> = ["_deu", "_eng"]
        .iter()
        .flat_map(|top| {
            library(Shape::Letters2)
                .into_iter()
                .map(move |b| format!("{top}/{b}"))
        })
        .collect();
    let disk = Paths::of(&both);
    let all = look(&both, None, Shape::Series, &disk);
    assert_eq!(all.moves.len(), 24);
    let one = look(&both, Some(1), Shape::Series, &disk);
    assert_eq!(one.moves.len(), 12);
    assert!(
        one.moves
            .iter()
            .all(|m| m.from[0] == "_eng" && m.to[0] == "_eng")
    );
    assert_eq!(
        one.moves[0].to.len(),
        2,
        "below the branch, not below the category"
    );
}

#[test]
fn loose_books_and_heaps_stay_and_are_counted() {
    let mut books = library(Shape::Letters2);
    books.extend(list(&[
        "Lose 01.cbz",
        "a/Abrax 01.cbz",
        "a/as/Astro 01.cbz",
        "_neu/Zorro 01.cbz",
        "_neu/Zorro/Zorro 02.cbz",
    ]));
    // many books of many series side by side
    let words = ["Rot", "Blau", "Grün", "Gelb", "Lila", "Braun"];
    for (i, a) in words.iter().enumerate() {
        for b in words.iter().take(5) {
            for n in 1..=2 {
                books.push(format!("Kiste/{a} {b} {i} {n:02}.cbz"));
            }
        }
    }
    let found = regroup(&books, Shape::Letters1);
    assert_eq!(found.moves.len(), 12);
    assert_eq!(found.loose, 3);
    assert_eq!((found.others, found.other_books), (2, 62));
    // what is no branch of a library with branches is none of a series either
    let mut branches: Vec<String> = library(Shape::Letters2)
        .into_iter()
        .map(|b| format!("_deu/{b}"))
        .collect();
    branches.extend(list(&[
        "_comics/Bessy 1.cbz",
        "_comics/Lasso 2.cbz",
        "Lose 01.cbz",
    ]));
    let found = regroup(&branches, Shape::Letters1);
    assert_eq!((found.loose, found.others, found.other_books), (1, 1, 2));
}

#[test]
fn a_place_that_is_taken_is_never_shared() {
    let mut books = library(Shape::Letters2);
    // filed twice: by its article, too
    books.extend(list(&[
        "d/di/Die Schlümpfe/Die Schlümpfe 03.cbz",
        "x/x_/X/X 01.cbz",
        "b/ba/batman/Batman 003.cbz",
    ]));
    let found = regroup(&books, Shape::Series);
    let of = |from: &str| {
        let m = found.moves.iter().find(|m| m.from.join("/") == from);
        m.map(|m| (m.to.join("/"), m.taken))
    };
    assert_eq!(
        of("s/sc/Die Schlümpfe"),
        Some(("Die Schlümpfe".into(), false)),
        "the fuller one"
    );
    assert_eq!(
        of("d/di/Die Schlümpfe"),
        Some(("Die Schlümpfe".into(), true))
    );
    // `batman` and `Batman` are one folder on a share, whatever the disk says
    assert_eq!(of("b/ba/Batman"), Some(("Batman".into(), false)));
    assert_eq!(of("b/ba/batman"), Some(("batman".into(), true)));
    assert_eq!(
        of("x/x_/X"),
        Some(("X".into(), false)),
        "`x` is another folder here"
    );
    // … but not on a Mac
    let mac = Paths {
        caseless: true,
        ..Paths::of(&books)
    };
    let found = look(&books, None, Shape::Series, &mac);
    let x = found.moves.iter().find(|m| m.to.join("/") == "X").unwrap();
    assert!(x.taken);
}

#[test]
fn a_series_called_like_a_letter_is_no_letter_folder() {
    let mut books = library(Shape::Series);
    books.extend(list(&[
        "X/X 01.cbz",
        "X-Men/X-Men 01.cbz",
        "300/300 - Frank Miller.cbz",
        "13/Band 1/13 - Der Tag.cbz",
        "Oz/Oz 01.cbz",
        "o/Ohne/Ohne 01.cbz",
    ]));
    let found = regroup(&books, Shape::Letters2);
    let to = |from: &str| {
        let m = found
            .moves
            .iter()
            .find(|m| m.from.join("/") == from)
            .unwrap();
        (m.to.join("/"), m.taken)
    };
    assert_eq!(to("300"), ("_/__/300".into(), false));
    assert_eq!(to("13"), ("_/__/13".into(), false));
    assert_eq!(to("X"), ("x/x_/X".into(), false));
    assert_eq!(to("X-Men"), ("x/x_/X-Men".into(), false));
    assert_eq!(to("Oz"), ("o/oz/Oz".into(), false));
    assert_eq!(to("o/Ohne"), ("o/oh/Ohne".into(), false));
    // on a Mac `x` is the folder `X`: nothing goes into the folder of a series
    let mac = Paths {
        caseless: true,
        ..Paths::of(&books)
    };
    let found = look(&books, None, Shape::Letters2, &mac);
    for m in &found.moves {
        assert_eq!(m.taken, m.to[0] == "x", "{m:?}");
    }
}

#[test]
fn a_letter_folder_is_one_when_its_books_begin_with_these_letters() {
    // all books in `a/ao` begin with „Ao“, all in `x` with „X“: letter folders all the same
    let mut books = library(Shape::Letters2);
    books.extend(list(&[
        "a/ao/Ao no Exorcist/Ao no Exorcist 01.cbz",
        "x/x_/X-Men/X-Men 01.cbz",
        "d/do/do/do 01.cbz",
    ]));
    let found = regroup(&books, Shape::Letters2);
    assert_eq!((found.moves, found.there), (Vec::new(), 15));
    let found = regroup(&books, Shape::Series);
    assert_eq!(found.moves.len(), 15);
    assert!(found.moves.iter().all(|m| !m.taken && m.to.len() == 1));
}

#[test]
fn no_folder_goes_into_itself_or_into_another_series() {
    let mut books = library(Shape::Series);
    books.extend(list(&["x/x 01.cbz", "X-Men/X-Men 01.cbz"]));
    let found = regroup(&books, Shape::Letters1);
    assert_eq!(found.moves.len(), 14);
    for m in &found.moves {
        assert_eq!(m.taken, m.to[0] == "x", "{m:?}");
    }
}

#[test]
fn folders_set_aside_take_nothing_and_folders_of_the_configuration_stay() {
    let mut books = library(Shape::Letters2);
    books.extend(list(&["e/ei/Eingang/Eingang 01.cbz"]));
    let disk = Paths {
        aside: &["Eingang"],
        stays: &["m/mo/Mosaik"],
        ..Paths::of(&books)
    };
    let found = look(&books, None, Shape::Series, &disk);
    let of = |name: &str| found.moves.iter().find(|m| m.from[2] == name);
    assert!(of("Eingang").unwrap().taken);
    assert_eq!(of("Mosaik"), None);
    assert_eq!((found.others, found.other_books), (1, 2));
}

/// `CC_TEST_LISTING`: the paths of a real library (JSON), see `real_library`.
#[test]
#[ignore]
fn a_real_library_in_every_order() {
    let text = std::fs::read_to_string(std::env::var("CC_TEST_LISTING").unwrap()).unwrap();
    let books: Vec<String> = serde_json::from_str(&text).unwrap();
    let books: Vec<String> = books
        .iter()
        .map(|p| p.trim_start_matches('/').to_owned())
        .collect();
    for to in [Shape::Letters1, Shape::Series, Shape::Letters2] {
        let t = std::time::Instant::now();
        let found = regroup(&books, to);
        let taken: Vec<_> = found.moves.iter().filter(|m| m.taken).collect();
        println!(
            "→ {to:?}: {} move, {} taken, {} there, {} loose, {} others with {} books, {:?}",
            found.moves.len() - taken.len(),
            taken.len(),
            found.there,
            found.loose,
            found.others,
            found.other_books,
            t.elapsed()
        );
        for m in taken.iter().take(12) {
            println!("   taken {} → {}", m.from.join("/"), m.to.join("/"));
        }
        for m in found
            .moves
            .iter()
            .filter(|m| !m.taken)
            .step_by(found.moves.len() / 12 + 1)
        {
            println!("   {} → {} ({})", m.from.join("/"), m.to.join("/"), m.books);
        }
        // nothing is lost, and a second look has nothing left but what is taken
        let after = carried(&books, &found, usize::MAX);
        assert_eq!(after.len(), books.len());
        let again = regroup(&after, to);
        println!(
            "   again: {} move, {} taken",
            again.moves.iter().filter(|m| !m.taken).count(),
            again.moves.iter().filter(|m| m.taken).count()
        );
    }
}
