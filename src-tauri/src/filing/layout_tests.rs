use super::*;

fn places<'a>(paths: &[&'a str]) -> Vec<Place<'a>> {
    paths
        .iter()
        .map(|p| {
            let mut folders: Vec<&str> = p.split('/').collect();
            let name = folders.pop().unwrap();
            Place { folders, name }
        })
        .collect()
}

fn learn(paths: &[&str]) -> Layout {
    Layout::learn(&places(paths))
}

/// `folder/…` of the book in the branch, with `+` in front when the folder is new.
fn goes(layout: &Layout, branch: &str, file: &str) -> String {
    goes_with(layout, branch, file, Hint::default(), None)
}

fn goes_with(
    layout: &Layout,
    branch: &str,
    file: &str,
    hint: Hint<'_>,
    shape: Option<Shape>,
) -> String {
    let i = layout
        .branches
        .iter()
        .position(|b| b.folder == branch)
        .unwrap();
    match layout.target(i, &name::parse(file), hint, shape) {
        Some(t) => format!("{}{}", if t.known { "" } else { "+" }, t.folders.join("/")),
        None => "?".to_owned(),
    }
}

const GERMAN: &[&str] = &[
    "a/as/Asterix/Asterix 01 - Der Gallier (Ehapa 1968).cbr",
    "a/as/Asterix/Asterix 02 - Die goldene Sichel (Ehapa 1970).cbr",
    "s/sc/Die Schlümpfe/Die Schlümpfe 01 (Carlsen 1979).cbr",
    "s/se/Der Seewolf/Der Seewolf (Splitter 2015).cbr",
    "k/ka/Käpt'n Blaubär/Kaeptn Blaubaer 01 (Ehapa).cbr",
    "b/be/Bessy/Bessy 001 Das Geheimnis.cbr",
    "b/be/Bessy/Bessy 002 Der Aufstand.cbr",
    "t/th/The Goon/The Goon 01 (Cross Cult 2010).cbr",
    "_/__/100 Bullets/100 Bullets 01 (Panini).cbr",
    "s/su/Superman - 1973/Superman - 1973-01.cbr",
    "s/su/Superman - 1974/Superman - 1974-01.cbr",
    "g/ge/Gespenster Geschichten Spezial/Gespenster Geschichten Spezial 01.cbr",
    "g/ge/Gespenster Geschichten/Gespenster Geschichten 0001.cbr",
];

#[test]
fn two_letters_are_learned_with_the_words_that_do_not_count() {
    let l = learn(GERMAN);
    assert_eq!(l.branches.len(), 1);
    assert_eq!(l.branches[0].shape, Shape::Letters2);
    for (file, want) in [
        // a series the library has
        (
            "Asterix 40 - Die weiße Iris (Egmont 2023).cbz",
            "a/as/Asterix",
        ),
        ("asterix_41.cbz", "a/as/Asterix"),
        ("Käpt'n Blaubär 02.cbz", "k/ka/Käpt'n Blaubär"),
        ("Schlümpfe 12.cbz", "s/sc/Die Schlümpfe"),
        ("100 Bullets 02 (Panini).cbz", "_/__/100 Bullets"),
        (
            "Gespenster Geschichten 0002.cbr",
            "g/ge/Gespenster Geschichten",
        ),
        (
            "Gespenster Geschichten Spezial 07.cbr",
            "g/ge/Gespenster Geschichten Spezial",
        ),
        (
            "Gespenster_Geschichten_-_Spezial_08.cbr",
            "g/ge/Gespenster Geschichten Spezial",
        ),
        // the text behind the number begins with a series
        ("005 Bessy Im Tal.cbr", "b/be/Bessy"),
        // new ones: `Die`, `Der` do not count, `The` does
        ("Die Abrafaxe 01.cbz", "+a/ab/Die Abrafaxe"),
        ("Der Incal 01 - Der schwarze Incal.cbz", "+i/in/Der Incal"),
        ("The Boys 01.cbz", "+t/th/The Boys"),
        ("Ärzte 01.cbz", "+a/ar/Ärzte"),
        ("300 (Cross Cult).cbz", "+_/__/300"),
        ("X (Band).cbz", "+x/x_/X"),
    ] {
        assert_eq!(goes(&l, "", file), want, "{file}");
    }
}

#[test]
fn magazines_go_to_the_folder_of_their_year() {
    let l = learn(GERMAN);
    assert_eq!(
        goes(&l, "", "Superman - 1973-02.cbr"),
        "s/su/Superman - 1973"
    );
    assert_eq!(
        goes(&l, "", "Superman 1975-02.cbr"),
        "+s/su/Superman - 1975"
    );
    // most magazines lie by year: a new one too
    assert_eq!(goes(&l, "", "Atze - 1980-03.cbr"), "+a/at/Atze - 1980");
    // a library that does not do that
    let l = learn(&[
        "Atze/Atze 1978-01.cbr",
        "Atze/Atze 1979-01.cbr",
        "Bessy/Bessy 1.cbr",
    ]);
    assert_eq!(goes(&l, "", "Atze 1980-01.cbr"), "Atze");
    assert_eq!(goes(&l, "", "Zack 1980-01.cbr"), "+Zack");
}

#[test]
fn a_new_folder_is_shared_by_the_next_books() {
    let mut l = learn(GERMAN);
    let first = l
        .target(
            0,
            &name::parse("Die_Alten_Knacker_01.cbz"),
            Hint::default(),
            None,
        )
        .unwrap();
    l.remember(0, &first);
    assert_eq!(
        goes(&l, "", "Die alten Knacker 02.cbz"),
        "+a/al/Die Alten Knacker"
    );
}

#[test]
fn other_orders_are_recognised() {
    let one = learn(&[
        "A/Asterix/Asterix 1.cbz",
        "B/Bessy/Bessy 1.cbz",
        "0-9/100 Bullets/100 Bullets 1.cbz",
        "S/Saga/Saga 1.cbz",
    ]);
    assert_eq!(one.branches[0].shape, Shape::Letters1);
    assert_eq!(goes(&one, "", "Lucky Luke 1.cbz"), "+L/Lucky Luke");
    assert_eq!(goes(&one, "", "2000 AD 1234.cbz"), "+0-9/2000 AD");
    assert_eq!(goes(&one, "", "Saga 2.cbz"), "S/Saga");

    let series = learn(&[
        "Asterix/Asterix 1.cbz",
        "Bessy/Bessy 1.cbz",
        "Saga/Specials/Saga X.cbz",
    ]);
    assert_eq!(series.branches[0].shape, Shape::Series);
    assert_eq!(goes(&series, "", "Lucky Luke 1.cbz"), "+Lucky Luke");
    // `Specials` is no series
    assert_eq!(goes(&series, "", "Specials 1.cbz"), "+Specials");

    let flat = learn(&["Asterix 1.cbz", "Bessy 1.cbz"]);
    assert_eq!(flat.branches[0].shape, Shape::Flat);
    assert_eq!(goes(&flat, "", "Lucky Luke 1.cbz"), "");
    // nothing yet
    let none = learn(&[]);
    assert_eq!(goes(&none, "", "Lucky Luke 1.cbz"), "");
    // the user wants folders
    let choose = |l: &Layout, s| goes_with(l, "", "Die Schlümpfe 1.cbz", Hint::default(), Some(s));
    assert_eq!(choose(&flat, Shape::Letters2), "+s/sc/Die Schlümpfe");
    assert_eq!(choose(&flat, Shape::Letters1), "+s/Die Schlümpfe");
    assert_eq!(choose(&series, Shape::Series), "+Die Schlümpfe");
}

/// Letter folders in one top folder settle it: the folders beside it are branches, too, however
/// few series they have so far.
#[test]
fn a_small_branch_beside_a_lettered_one_is_a_branch() {
    let l = learn(&[
        "_deu/a/as/Asterix/Asterix 01.cbz",
        "_deu/a/as/Asterix/Asterix 02.cbz",
        "_deu/b/be/Bessy/Bessy 001.cbz",
        "_deu/t/ti/Tim und Struppi/Tim und Struppi 01.cbz",
        "_eng/Batman/Batman 001.cbz",
        "_eng/Batman/Batman 002.cbz",
        "_eng/Superman/Superman 001.cbz",
        "_eng/X-Men/X-Men 001.cbz",
    ]);
    let names: Vec<&str> = l.branches.iter().map(|b| b.folder.as_str()).collect();
    assert_eq!(names, ["_deu", "_eng"]);
    assert_eq!(goes(&l, "_eng", "Flash 001.cbz"), "+_eng/Flash");
    // a series whose parts have folders of their own, in a library of series: no branch
    let l = learn(&[
        "Batman/Year One/Batman - Year One 01.cbz",
        "Batman/Hush/Batman - Hush 01.cbz",
        "Asterix/Asterix 01.cbz",
        "Bessy/Bessy 001.cbz",
        "Bone/Bone 01.cbz",
    ]);
    assert_eq!(l.branches.len(), 1);
}

#[test]
fn hints_help_when_the_name_says_nothing() {
    let l = learn(GERMAN);
    let hint = |folder, meta_series| Hint {
        folder,
        meta_series,
    };
    let go = |file, h| goes_with(&l, "", file, h, None);
    assert_eq!(go("005.cbr", hint(Some("Bessy"), None)), "b/be/Bessy");
    assert_eq!(go("005.cbr", hint(None, Some("Asterix"))), "a/as/Asterix");
    assert_eq!(
        go("01.cbr", hint(Some("Neue Serie"), None)),
        "+n/ne/Neue Serie"
    );
    assert_eq!(go("01.cbr", hint(None, None)), "?");
    // the name comes first
    assert_eq!(
        go("Asterix 9.cbr", hint(Some("Bessy"), Some("Bessy"))),
        "a/as/Asterix"
    );
    // a name in a series of its own according to ComicInfo
    assert_eq!(
        go("Der Gallier.cbr", hint(None, Some("Asterix"))),
        "a/as/Asterix"
    );
}

#[test]
fn a_folder_called_otherwise_is_found_through_its_books() {
    let l = learn(&[
        "Dan Cooper GA 01-12/Dan Cooper Gesamtausgabe 01.cbz",
        "Dan Cooper GA 01-12/Dan Cooper Gesamtausgabe 02.cbz",
        "Bessy/Bessy 1.cbz",
    ]);
    assert_eq!(
        goes(&l, "", "Dan Cooper Gesamtausgabe 03.cbz"),
        "Dan Cooper GA 01-12"
    );
}

#[test]
fn the_folder_of_one_volume_is_not_the_folder_of_the_series() {
    let l = learn(&[
        "Mosaik 244 - Abrax und die/Mosaik 244 - Abrax und die 3 Weisen.cbr",
        "Die/Die 01 (Comic von Gillen).cbr",
        "Bessy/Bessy 1.cbz",
    ]);
    assert_eq!(goes(&l, "", "Mosaik 018 - Nach Venedig.cbr"), "+Mosaik");
    // `Die` is a series, but not that of every name with an article
    assert_eq!(goes(&l, "", "545 - Die Duckyssee.cbr"), "+Die Duckyssee");
    assert_eq!(goes(&l, "", "Die 02.cbr"), "Die");
}

#[test]
fn of_two_folders_with_one_key_the_one_written_alike_is_taken() {
    let l = learn(&[
        "Clever & Smart/Clever & Smart 1.cbr",
        "Clever & Smart/Clever & Smart 2.cbr",
        "Clever und Smart/Clever und Smart 7.cbr",
    ]);
    assert_eq!(goes(&l, "", "Clever_und_Smart_191.cbr"), "Clever und Smart");
    assert_eq!(goes(&l, "", "Clever & Smart 12.cbr"), "Clever & Smart");
    assert_eq!(
        goes(&l, "", "clever and smart 13.cbr"),
        "Clever & Smart",
        "the fuller one"
    );
}

#[test]
fn articles_do_not_count_until_a_folder_says_otherwise() {
    let mut books = vec!["a/as/Asterix/Asterix 01.cbz", "b/be/Bessy/Bessy 01.cbz"];
    assert_eq!(
        goes(&learn(&books), "", "Die Schlümpfe 01.cbz"),
        "+s/sc/Die Schlümpfe",
        "as in the order proposed for a library without one"
    );
    books.push("d/de/Der Spiegel/Der Spiegel 01.cbz");
    assert_eq!(
        goes(&learn(&books), "", "Die Schlümpfe 01.cbz"),
        "+d/di/Die Schlümpfe",
        "here they count"
    );
}

#[test]
fn how_names_that_begin_with_a_number_are_filed_is_learned() {
    let l = learn(&[
        "_/__/121 - Phantomias/121_-_Phantomias_(1._Auflage).cbr",
        "_/__/189 - Absurdistan/189_-_Absurdistan_(1._Auflage).cbr",
        "b/be/Bessy/Bessy 1.cbz",
    ]);
    let skip = &l.branches[0].skip;
    assert!(!skip.contains("121") && !skip.contains("189"), "{skip:?}");
    assert_eq!(
        goes(&l, "", "385_-_Hexenzauber_(1._Auflage).cbr"),
        "+_/__/385 - Hexenzauber"
    );
    assert_eq!(goes(&l, "", "005 Bessy Im Tal.cbr"), "b/be/Bessy");
}

/// `_deu` by letters, `_eng` and `_fra` by series, `_comics` a heap, books beside them.
fn collection() -> Vec<String> {
    let mut out: Vec<String> = GERMAN.iter().map(|p| format!("_deu/{p}")).collect();
    for s in ["Batman", "Hellboy", "Preacher", "Fables", "Sandman", "Bone"] {
        out.push(format!(
            "_eng/{s}/{s} 001 (1999) (Digital) (Zone-Empire).cbr"
        ));
        out.push(format!(
            "_eng/{s}/{s} 002 (1999) (Digital) (Zone-Empire).cbr"
        ));
    }
    out.push("_eng/Loose Book 001 (2010) (Digital) (Zone-Empire).cbr".into());
    out.push("_deu/a/as/Lose 01 (Ehapa).cbr".into());
    for s in [
        "Tintin",
        "Spirou",
        "Gaston",
        "Blake et Mortimer",
        "Lanfeust",
    ] {
        out.push(format!(
            "_fra/{s}/{s} T01 - Le secret de la licorne (Dupuis).cbr"
        ));
    }
    for i in 0..60 {
        let series = format!(
            "{}{}",
            ["Alpha", "Beta", "Gamma"][i % 3],
            (b'a' + (i / 3) as u8) as char
        );
        out.push(format!("_comics/{series} {i:02}.cbr"));
    }
    out.push("Einzelband (Splitter).cbr".into());
    out
}

fn collected() -> Layout {
    let paths = collection();
    let refs: Vec<&str> = paths.iter().map(String::as_str).collect();
    learn(&refs)
}

#[test]
fn every_branch_has_its_own_order() {
    let l = collected();
    let shapes: Vec<(&str, Shape)> = l
        .branches
        .iter()
        .map(|b| (b.folder.as_str(), b.shape))
        .collect();
    assert_eq!(
        shapes,
        [
            ("_deu", Shape::Letters2),
            ("_eng", Shape::Series),
            ("_fra", Shape::Series)
        ]
    );
    assert_eq!(
        goes(&l, "_deu", "Die Abrafaxe 1.cbz"),
        "+_deu/a/ab/Die Abrafaxe"
    );
    assert_eq!(goes(&l, "_eng", "The Boys 1.cbz"), "+_eng/The Boys");
    assert_eq!(l.branch_named("_DEU"), Some(0));
    assert_eq!(l.branch_named("Bessy"), None);
    assert_eq!(l.branch_of(&["_eng", "Batman"]), Some(1));
    assert_eq!(l.branch_of(&["_comics"]), None);
    // letters for new folders of `_eng`: `Die` is passed over as in `_deu`
    assert_eq!(
        goes_with(
            &l,
            "_eng",
            "The Boys 1.cbz",
            Hint::default(),
            Some(Shape::Letters2)
        ),
        "+_eng/t/th/The Boys"
    );
}

#[test]
fn the_words_of_a_name_tell_the_branch() {
    let l = collected();
    let guess = |file: &str| {
        l.guess(file, &name::parse(file), Hint::default())
            .map(|i| l.branches[i].folder.as_str())
    };
    assert_eq!(guess("Asterix 40 (Ehapa).cbz"), Some("_deu"));
    assert_eq!(
        guess("Batman 003 (1999) (Digital) (Zone-Empire).cbr"),
        Some("_eng")
    );
    assert_eq!(
        guess("Lost Girls 01 (2006) (Digital) (Zone-Empire).cbr"),
        Some("_eng")
    );
    assert_eq!(
        guess("Thorgal T03 - Le secret de la reine (Dupuis).cbz"),
        Some("_fra")
    );
    // nothing to go by
    assert_eq!(guess("Xyzzy 01.cbz"), None);
}

#[test]
fn loose_books_are_those_beside_the_series_folders() {
    let l = collected();
    let loose = |p: &str| {
        let folders: Vec<&str> = p.split('/').filter(|s| !s.is_empty()).collect();
        l.is_loose(&folders, None)
    };
    for p in ["", "_comics", "_eng", "_deu", "_deu/a", "_deu/a/as"] {
        assert!(loose(p), "{p}");
    }
    for p in [
        "_eng/Batman",
        "_deu/a/as/Asterix",
        "_deu/a/as/Asterix/Sonder",
        "Bessy",
        "_comics/x",
    ] {
        assert!(!loose(p), "{p}");
    }
    // one folder for all books is an order, too – until the user wants another
    let flat = learn(&["Asterix 1.cbz", "Bessy 1.cbz"]);
    assert!(!flat.is_loose(&[], None));
    assert!(flat.is_loose(&[], Some(Shape::Series)));
}

#[test]
fn a_folder_per_volume_is_no_folder_of_a_series() {
    let mut l = learn(&[
        "g/go/godzilla 01 carlsen/godzilla_01__carlsen___1998 .cbr",
        "g/go/godzilla 01 carlsen/godzilla_01__carlsen___1998.cbr",
        "g/go/godzilla 02 carlsen/godzilla_02__carlsen___1998.cbr",
        "g/go/godzilla 07 carlsen/godzilla_07__carlsen___1998.cbr",
        "g/go/Golden City/Golden City 01 - Raub.cbr",
        "g/go/Golden City 09 - Das Banks-Re/Golden City 09 - Das Banks-Regime (Splitter).cbr",
        // the only one of its series; years; a series called so
        "g/go/Gorn 03 - Allein/Gorn 03 - Allein.cbr",
        "g/go/Goofy 1979/Goofy 1979 - 01.cbr",
        "g/go/Goofy 1980/Goofy 1980 - 01.cbr",
        "s/sp/Spider-Man 2/Spider-Man 2 001.cbr",
        "s/sp/Spider-Man 3/Spider-Man 3 001.cbr",
        "s/sp/Spider-Man v4/Spider-Man_v4_001.cbr",
        "d/di/Die 7 Leben des Falken/Die 7 Leben des Falken - 01 - Die Tote.cbr",
        "d/di/Die 4 Musketiere/Die 4 Musketiere.cbr",
        "x/xe/Xenon 1/Xenon 1 - Teil 1.cbr",
        "x/xe/Xenon 1/Xenon 1 - Teil 2.cbr",
        "x/xe/Xenon 2/Xenon 2 - Teil 1.cbr",
        "x/xe/Xenon 2/Xenon 2 - Teil 2.cbr",
        "s/sa/Saga 01/Saga 01.cbr",
        "s/sa/Saga 01/Saga 02.cbr",
        "s/sa/Saga 03/Saga 03.cbr",
    ]);
    let loose = |l: &Layout, p: &str| l.is_loose(&p.split('/').collect::<Vec<_>>(), None);
    for p in [
        "g/go/godzilla 01 carlsen",
        "g/go/godzilla 02 carlsen",
        "g/go/godzilla 07 carlsen",
        "g/go/Golden City 09 - Das Banks-Re",
    ] {
        assert!(loose(&l, p), "{p}");
    }
    for p in [
        "g/go/Golden City",
        "g/go/Gorn 03 - Allein",
        "g/go/Goofy 1979",
        "s/sp/Spider-Man 2",
        "s/sp/Spider-Man v4",
        "d/di/Die 7 Leben des Falken",
        "x/xe/Xenon 1",
        "s/sa/Saga 01",
        "s/sa/Saga 03",
    ] {
        assert!(!loose(&l, p), "{p}");
    }
    let first = "godzilla_01__carlsen___1998 .cbr";
    assert_eq!(goes(&l, "", first), "+g/go/godzilla");
    let target = l
        .target(0, &name::parse(first), Hint::default(), None)
        .unwrap();
    l.remember(0, &target);
    assert_eq!(
        goes(&l, "", "godzilla_02__carlsen___1998.cbr"),
        "+g/go/godzilla"
    );
    assert_eq!(
        goes(&l, "", "Golden City 09 - Das Banks-Regime (Splitter).cbr"),
        "g/go/Golden City"
    );
    // who wants no folders at all is not asked about them
    assert!(!l.is_loose(&["g", "go", "godzilla 01 carlsen"], Some(Shape::Flat)));
}

#[test]
fn folders_of_one_volume_come_in_many_forms() {
    let l = learn(&[
        "s/sc/Schwermetall/Schwermetall 001.cbr",
        "s/sc/Schwermetall Nr.171/Schwermetall Nr.171 172.cbr",
        "f/fi/Fix und Foxi/Fix und Foxi 1.cbr",
        "f/fi/Fix und Foxi 279/Fix_und_Foxi_279__10._Jahrgang_.cbr",
        "c/cl/Classicomics 06/Classicomics 06 Moby Dick.cbr",
        "c/cl/Classicomics 07/Classicomics 07 20000 Meilen unter dem Meer.cbr",
        "v/vi/Vicar Collection -01- 1971/Vicar Collection -01- 1971-1973.cbr",
        "v/vi/Vicar Collection -02- 1974/Vicar Collection -02- 1974-1975.cbr",
        "c/ci/Civil War II 1v/Civil War II 1v8 (Panini2017)(GurkJok).cbr",
        "c/ci/Civil War II 2v/Civil War II 2v8 (Panini2017)(GurkJok).cbr",
        "_/__/198-Usagi Yojimbo/198-Usagi Yojimbo 153 (Scanlation) (198) (2016).cbr",
        "_/__/368-Denaeus/368-Denaeus (Scanlation #368) (2017).cbr",
        "_/__/024 - Donald/024 - Donald geht ein Licht auf.cbr",
        // one number of a series that is called so
        "s/sp/Spider-Man 2/Spider-Man 2 001.cbr",
        "s/sp/Spider-Man 3/Spider-Man 3 001.cbr",
    ]);
    let loose = |p: &str| l.is_loose(&p.split('/').collect::<Vec<_>>(), None);
    for p in [
        "s/sc/Schwermetall Nr.171",
        "f/fi/Fix und Foxi 279",
        "c/cl/Classicomics 07",
        "v/vi/Vicar Collection -01- 1971",
        "c/ci/Civil War II 1v",
        "_/__/198-Usagi Yojimbo",
        "_/__/368-Denaeus",
    ] {
        assert!(loose(p), "{p}");
    }
    for p in [
        "s/sc/Schwermetall",
        "_/__/024 - Donald",
        "s/sp/Spider-Man 2",
    ] {
        assert!(!loose(p), "{p}");
    }
    assert_eq!(
        goes(&l, "", "198-Usagi Yojimbo 153 (Scanlation) (198).cbr"),
        "+u/us/Usagi Yojimbo"
    );
}

/// The one book of `Batman v2` is its number 3, not the double volume 2/3 of `Batman` (review
/// 023 #2).
#[test]
fn a_number_that_follows_by_chance_makes_no_double_volume() {
    let l = learn(&[
        "b/ba/Batman/Batman 001.cbr",
        "b/ba/Batman v2/Batman v2 003.cbr",
        "d/da/Daredevil/Daredevil 001.cbr",
        "d/da/Daredevil v4/Daredevil v4 005.cbr",
        "e/ea/Earth/Earth 1.cbr",
        "e/ea/Earth 2/Earth 2 03.cbr",
        "s/su/Superman Vol. 1/Superman Vol. 1 2.cbr",
        "s/su/Superman Vol. 2/Superman Vol. 2 3.cbr",
        // double volumes
        "s/sc/Schwermetall/Schwermetall 001.cbr",
        "s/sc/Schwermetall 09/Schwermetall 09 10.cbr",
        "s/sc/Schwermetall 99/Schwermetall 99 100.cbr",
        "s/sc/Schwermetall 0274/Schwermetall 0274 275.cbr",
        "s/sc/Schwermetall Band 5/Schwermetall Band 5 6.cbr",
    ]);
    let loose = |p: &str| l.is_loose(&p.split('/').collect::<Vec<_>>(), None);
    for p in [
        "b/ba/Batman v2",
        "d/da/Daredevil v4",
        "e/ea/Earth 2",
        "s/su/Superman Vol. 1",
        "s/su/Superman Vol. 2",
    ] {
        assert!(!loose(p), "{p}");
    }
    for p in [
        "s/sc/Schwermetall 09",
        "s/sc/Schwermetall 99",
        "s/sc/Schwermetall 0274",
        "s/sc/Schwermetall Band 5",
    ] {
        assert!(loose(p), "{p}");
    }
}

/// Several parts of one volume in its folder: only when another volume with the same title says
/// that it is one (design 023 E4).
#[test]
fn a_volume_in_parts_is_told_from_a_series() {
    let l = learn(&[
        "m/mi/Millennium/Millennium 03.cbr",
        "m/mi/Millennium - 01 - Verblendung Buch/Millennium - 01 - Verblendung  Buch 1 (c2c).cbr",
        "m/mi/Millennium - 02 - Verblendung Buch/Millennium - 02 - Verblendung Buch 1 (GCF).cbr",
        "m/mi/Millennium - 02 - Verblendung Buch/Millennium - 02 - Verblendung Buch 2 (GCA).cbr",
        "e/ea/Earth 2/Earth 2 015.cbr",
        "e/ea/Earth 2 - Society/Earth 2 - Society 009.cbr",
        "e/ea/Earth 2 - Society/Earth 2 - Society 010.cbr",
        "e/ea/Earth 1 - Batman/Earth 1 - Batman.cbr",
        "l/lt/LTB 17 - Donald/LTB 17 - Donald.cbr",
        "l/lt/LTB 90 Jahre Donald Band/LTB 90 Jahre Donald Band 01.cbr",
        "l/lt/LTB 90 Jahre Donald Band/LTB 90 Jahre Donald Band 02.cbr",
        "s/st/Star 1 - Band/Star 1 - Band 1.cbr",
        "s/st/Star 1 - Band/Star 1 - Band 2.cbr",
        "s/st/Star 2 - Band/Star 2 - Band 1.cbr",
        "s/st/Star 2 - Band/Star 2 - Band 2.cbr",
    ]);
    let loose = |p: &str| l.is_loose(&p.split('/').collect::<Vec<_>>(), None);
    assert!(loose("m/mi/Millennium - 01 - Verblendung Buch"));
    assert!(loose("m/mi/Millennium - 02 - Verblendung Buch"));
    for p in [
        "e/ea/Earth 2",
        "e/ea/Earth 2 - Society",
        "l/lt/LTB 90 Jahre Donald Band",
        "s/st/Star 1 - Band",
    ] {
        assert!(!loose(p), "{p}");
    }
}

/// The error of 1.6.1: 14 volumes of Sidooh went to `i/im/ims]Sidooh vol08 ch73`.
#[test]
fn one_book_in_a_folder_with_a_number_names_no_series() {
    let l = learn(&[
        "i/im/ims]Sidooh vol08 ch73/Sidooh_v08_c073[Yanime].cbr",
        "s/si/Sidooh v02 c/Sidooh_v02_c008[Yanime].cbr",
        "s/si/Sidooh v03 c/Sidooh_v03_c015[Yanime].cbr",
        "a/as/Asterix/Asterix 1.cbr",
        // a folder that is called otherwise, and that is all there is to know
        "g/ga/Gallier/Idefix 1.cbr",
    ]);
    assert_eq!(goes(&l, "", "Sidooh_v02_c008[Yanime].cbr"), "+s/si/Sidooh");
    assert_eq!(goes(&l, "", "Idefix 2.cbr"), "g/ga/Gallier");
}

#[test]
fn a_new_book_finds_its_series_without_blanks_and_with_codes() {
    let l = learn(&[
        "o/on/Onkel Dagobert/Onkel Dagobert 1.cbr",
        "r/ra/Die Rächer/Die Rächer 1.cbr",
        "m/m_/M und M/M und M 1.cbr",
    ]);
    assert_eq!(goes(&l, "", "OnkelDagobert_2.cbr"), "o/on/Onkel Dagobert");
    assert_eq!(goes(&l, "", "Die R%e4cher 2.cbr"), "r/ra/Die Rächer");
    assert_eq!(goes(&l, "", "MM 2.cbr"), "+m/mm/MM");
}

#[test]
fn a_series_whose_volumes_have_names_is_no_heap() {
    let mut paths: Vec<String> = (0..60)
        .map(|i| format!("Asterix/Asterix {}.cbz", word(i)))
        .collect();
    paths.extend((0..60).map(|i| format!("Neu/{} {i}.cbz", word(i))));
    paths.extend(["Bessy/Bessy 1.cbz".to_owned(), "Saga/Saga 1.cbz".to_owned()]);
    let refs: Vec<&str> = paths.iter().map(String::as_str).collect();
    let l = learn(&refs);
    assert!(!l.is_loose(&["Asterix"], None));
    assert!(l.is_loose(&["Neu"], None));
}

fn word(i: usize) -> String {
    format!(
        "{}{}",
        (b'a' + (i / 26) as u8) as char,
        (b'a' + (i % 26) as u8) as char
    )
    .repeat(3)
}

/// The rules against a real library: `CC_TEST_LISTING` is a JSON list of paths below the
/// category. Every 20th series is taken out and filed anew; prints where that differs.
/// `CC_TEST_LISTING=… cargo test --release --lib real_library -- --ignored --nocapture`
#[test]
#[ignore]
fn real_library() {
    let text = std::fs::read_to_string(std::env::var("CC_TEST_LISTING").unwrap()).unwrap();
    let all: Vec<String> = serde_json::from_str(&text).unwrap();
    let all: Vec<&str> = all.iter().map(|p| p.trim_start_matches('/')).collect();
    let folder = |p: &str| {
        p.rsplit_once('/')
            .map_or(String::new(), |(f, _)| f.to_owned())
    };
    let folders: Vec<String> = all
        .iter()
        .map(|p| folder(p))
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect();
    let started = std::time::Instant::now();
    let layout = learn(&all);
    println!("learned {} books in {:?}", all.len(), started.elapsed());
    for b in &layout.branches {
        println!(
            "{:?} {:?} skip {:?} by year {}",
            b.folder, b.shape, b.skip, b.by_year
        );
    }
    // folders of single volumes, and where their books go
    let mut volumes: Vec<String> = Vec::new();
    for p in &all {
        let (f, n) = p.rsplit_once('/').unwrap_or(("", p));
        let folders: Vec<&str> = f.split('/').collect();
        if layout.is_loose(&folders, None)
            && let Some(b) = layout.branch_of(&folders)
        {
            let t = layout.target(b, &name::parse(n), Hint::default(), None);
            volumes.push(format!(
                "{f} => {:?}",
                t.map(|t| (t.known, t.folders.join("/")))
            ));
        }
    }
    println!("books in folders of one volume: {}", volumes.len());
    for v in volumes.iter().step_by((volumes.len() / 60).max(1)) {
        println!("  {v}");
    }
    // 1: a new volume of a series the library has
    let (mut right, mut seen) = (0, 0);
    let mut wrong = Vec::new();
    for p in &all {
        let (f, n) = p.rsplit_once('/').unwrap_or(("", p));
        let top = [f.split('/').next().unwrap_or("")];
        let Some(b) = layout.branch_of(&top) else {
            continue;
        };
        seen += 1;
        let t = layout.target(b, &name::parse(n), Hint::default(), None);
        if t.as_ref().is_some_and(|t| t.folders.join("/") == f) {
            right += 1;
        } else {
            wrong.push(format!(
                "{f} <- {n} => {:?}",
                t.map(|t| (t.known, t.folders.join("/")))
            ));
        }
    }
    println!("known series: {right}/{seen}");
    for w in wrong.iter().step_by((wrong.len() / 40).max(1)) {
        println!("  {w}");
    }
    // 2: series the library does not have yet
    let out: HashSet<&String> = folders.iter().step_by(20).collect();
    let kept: Vec<&str> = all
        .iter()
        .copied()
        .filter(|p| !out.contains(&folder(p)))
        .collect();
    let mut layout = learn(&kept);
    let (mut right, mut letters, mut seen) = (0, 0, 0);
    let mut wrong = Vec::new();
    for p in all.iter().filter(|p| out.contains(&folder(p))) {
        let (f, n) = p.rsplit_once('/').unwrap_or(("", p));
        let top = [f.split('/').next().unwrap_or("")];
        let Some(b) = layout.branch_of(&top) else {
            continue;
        };
        seen += 1;
        let t = layout.target(b, &name::parse(n), Hint::default(), None);
        if let Some(t) = &t {
            layout.remember(b, t);
            let same = t.folders.join("/") == f;
            right += usize::from(same);
            let up = f.rsplit_once('/').map_or("", |x| x.0);
            letters += usize::from(t.folders[..t.folders.len() - 1].join("/") == up);
            if !same {
                wrong.push(format!(
                    "{f} <- {n} => {:?}",
                    (t.known, t.folders.join("/"))
                ));
            }
        }
    }
    println!("new series: {right}/{seen}, right letters {letters}");
    for w in wrong.iter().step_by((wrong.len() / 40).max(1)) {
        println!("  {w}");
    }
}
