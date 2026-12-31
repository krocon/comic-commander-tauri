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

/// `from → to (books)`, with `?` behind a suggestion.
fn found(paths: &[&str]) -> Vec<String> {
    let places = places(paths);
    let same = Layout::learn(&places).same_series(&places);
    same.iter()
        .map(|s| {
            let sure = if s.sure { "" } else { "?" };
            format!(
                "{} → {} ({}){sure}",
                s.from.join("/"),
                s.to.join("/"),
                s.books
            )
        })
        .collect()
}

#[test]
fn folders_of_one_series_go_into_the_fullest() {
    assert_eq!(
        found(&[
            "a/as/Asterix/Asterix 1.cbr",
            "b/be/Betty & Dodge/Betty & Dodge 07.cbr",
            "b/be/Betty & Dodge/Specials/Betty & Dodge Special.cbr",
            "b/be/Betty und Dodge/Betty_und_Dodge_01.cbr",
            "b/be/Betty und Dodge/Betty_und_Dodge_02.cbr",
            "b/be/Betty und Dodge/Betty_und_Dodge_03.cbr",
            "b/be/Bessy/Bessy 1.cbr",
        ]),
        ["b/be/Betty & Dodge → b/be/Betty und Dodge (2)"]
    );
}

#[test]
fn the_better_written_name_wins_over_the_fuller_folder() {
    assert_eq!(
        found(&[
            "d/de/DerultimativeSpiderman/DerultimativeSpiderman_01.cbr",
            "d/de/DerultimativeSpiderman/DerultimativeSpiderman_02.cbr",
            "u/ul/Der ultimative Spider-Man/Der ultimative Spider-Man 03.cbr",
            "r/r_/R%e4cher/R%e4cher 01.cbr",
            "r/r_/R%e4cher/R%e4cher 02.cbr",
            "r/ra/Rächer/Rächer 03.cbr",
            "x/x_/X- Men/X- Men 1.cbr",
            "x/x_/X- Men/X- Men 2.cbr",
            "x/x_/X-Men/X-Men 3.cbr",
            "d/dr/Dr.Strange.Classic/Dr.Strange.Classic 1.cbr",
            "d/dr/Dr.Strange.Classic/Dr.Strange.Classic 2.cbr",
            "d/dr/DrStrange Classic/DrStrange Classic 3.cbr",
        ]),
        [
            "d/de/DerultimativeSpiderman → u/ul/Der ultimative Spider-Man (2)",
            "d/dr/Dr.Strange.Classic → d/dr/DrStrange Classic (2)",
            "r/r_/R%e4cher → r/ra/Rächer (2)",
            "x/x_/X- Men → x/x_/X-Men (2)",
        ]
    );
}

#[test]
fn a_letter_on_its_own_was_part_of_a_word() {
    assert_eq!(
        found(&[
            "a/al/Al s Baby/Al s Baby 1.cbr",
            "a/al/Al s Baby/Al s Baby 2.cbr",
            "a/al/Als Baby/Als Baby 3.cbr",
            "d/da/Daredevil v 4/Daredevil v 4 017.cbr",
            "d/da/Daredevil v4/Daredevil v4 016.cbr",
            // words of one letter there are
            "o/on/Once Upon a Time/Once Upon a Time 1.cbr",
            "o/on/OnceUpon a Time/OnceUpon a Time 2.cbr",
        ]),
        [
            "a/al/Al s Baby → a/al/Als Baby (2)",
            "d/da/Daredevil v 4 → d/da/Daredevil v4 (1)",
            "o/on/OnceUpon a Time → o/on/Once Upon a Time (1)",
        ]
    );
}

#[test]
fn what_only_looks_alike_is_a_suggestion() {
    assert_eq!(
        found(&[
            "b/be/Benni Bärenstark/Benni Bärenstark 1.cbr",
            "b/be/Benni Bärenstark/Benni Bärenstark 2.cbr",
            "b/be/Bennie Bärenstark/Bennie Bärenstark 3.cbr",
            "b/be/Benni Barenstark/Benni Barenstark 4.cbr",
            // more books, but letters are missing in its name
            "k/ko/Ko nigliches Blut/Ko nigliches Blut 1.cbr",
            "k/ko/Ko nigliches Blut/Ko nigliches Blut 2.cbr",
            "k/ko/Koenigliches Blut/Koenigliches Blut 3.cbr",
            "s/su/Superman SB/Superman SB 1.cbr",
            "s/su/Superman TB/Superman TB 1.cbr",
        ]),
        [
            "b/be/Benni Barenstark → b/be/Benni Bärenstark (1)?",
            "b/be/Bennie Bärenstark → b/be/Benni Bärenstark (1)?",
            "k/ko/Ko nigliches Blut → k/ko/Koenigliches Blut (2)?",
        ]
    );
}

/// `A → B?` and `B → C?` cannot both be meant: a folder others go into stays.
#[test]
fn a_folder_goes_or_takes_others_never_both() {
    let got = found(&[
        "a/ab/Abenteuera/Abenteuera 1.cbr",
        "a/ab/Abenteuera/Abenteuera 2.cbr",
        "a/ab/Abenteuera/Abenteuera 3.cbr",
        "a/ab/Abenteuerab/Abenteuerab 1.cbr",
        "a/ab/Abenteuerab/Abenteuerab 2.cbr",
        "a/ab/Abenteuerabc/Abenteuerabc 1.cbr",
    ]);
    assert_eq!(got, ["a/ab/Abenteuerab → a/ab/Abenteuera (2)?"]);
}

#[test]
fn numbers_letters_and_other_branches_are_left_alone() {
    let paths = [
        "_deu/_/__/10/10 a.cbr",
        "_deu/_/__/010/010 b.cbr",
        "_deu/m/m_/M und M/M und M 1.cbr",
        "_deu/m/mm/MM/MM 1.cbr",
        "_deu/a/as/Asterix/Asterix 1.cbr",
        "_deu/b/be/Bessy/Bessy 1.cbr",
        "_eng/Asterix/Asterix 1.cbr",
        "_eng/Bessy/Bessy 1.cbr",
        "_eng/Saga/Saga 1.cbr",
        "_eng/Bone/Bone 1.cbr",
        "_eng/Fables/Fables 1.cbr",
    ];
    assert_eq!(found(&paths), [""; 0]);
}

/// `Miracleman` is not `Miracle Man`: both have a volume 1 (review 023 #1).
#[test]
fn names_that_differ_by_a_blank_need_other_volumes() {
    assert_eq!(
        found(&[
            "m/mi/Miracle Man/Miracle Man 01.cbr",
            "m/mi/Miracle Man/Miracle Man 02.cbr",
            "m/mi/Miracleman/Miracleman 01 (2014).cbr",
            "o/on/Onkel Dagobert/Onkel Dagobert 01.cbr",
            // a capital inside a word: a blank was lost, whatever volumes there are
            "o/on/OnkelDagobert/OnkelDagobert 01.cbr",
            "r/ro/Robin aus dem Wald/Robin aus dem Wald 1.cbr",
            "r/ro/Robin Ausdemwald/Robin Ausdemwald 2.cbr",
            // a word that was torn apart is no other name
            "a/al/Al s Baby/Al s Baby 1.cbr",
            "a/al/Als Baby/Als Baby 1.cbr",
            // written alike, word for word: copies
            "b/be/Betty & Dodge/Betty & Dodge 1.cbr",
            "b/be/Betty und Dodge/Betty und Dodge 1.cbr",
            "b/be/Betty und Dodge/Betty und Dodge 2.cbr",
        ]),
        [
            "a/al/Al s Baby → a/al/Als Baby (1)",
            "b/be/Betty & Dodge → b/be/Betty und Dodge (1)",
            "m/mi/Miracleman → m/mi/Miracle Man (1)?",
            "o/on/OnkelDagobert → o/on/Onkel Dagobert (1)",
            "r/ro/Robin Ausdemwald → r/ro/Robin aus dem Wald (1)",
        ]
    );
}

/// `Die Abenteuer der 3 A 01`, `Die Abenteuer der 3A 06`: the 3 is no volume, it belongs to the
/// name – the volumes are 1 and 6.
#[test]
fn a_number_in_the_name_of_the_series_is_no_volume() {
    let of = |second: &str| {
        let books = [
            "a/ab/Die Abenteuer der 3 A/Die Abenteuer der 3 A 01 - Der Magier (OK).cbr".to_owned(),
            "a/ab/Die Abenteuer der 3 A/Die Abenteuer der 3 A 02 - Die Höhle (OK).cbr".to_owned(),
            format!("a/ab/Die Abenteuer der 3A/{second}.cbr"),
        ];
        found(&books.each_ref().map(String::as_str))
    };
    let sure = ["a/ab/Die Abenteuer der 3A → a/ab/Die Abenteuer der 3 A (1)"];
    assert_eq!(of("Die Abenteuer der 3A 06 - Das Geheimnis (OK)"), sure);
    assert_eq!(of("Die_Abenteuer_der_3A_07-_Signale"), sure);
    // both have a volume 2: perhaps another series, as ever
    let perhaps = ["a/ab/Die Abenteuer der 3A → a/ab/Die Abenteuer der 3 A (1)?"];
    assert_eq!(of("Die Abenteuer der 3A 02 - Die Eule"), perhaps);
    // … unless it is the same book
    assert_eq!(
        of("Die Abenteuer der 3A 02 - Die Höhle der Geister"),
        perhaps
    );
    assert_eq!(of("Die_Abenteuer_der_3A_1_Der_Magier_(2017)"), sure);
}

/// `Barfuss durch Hiroshima_Bd 1` once made a folder `Barfuss durch Hiroshima Bd`.
#[test]
fn a_word_for_the_volume_ends_no_name() {
    assert_eq!(
        found(&[
            // the same volume twice, and the title says so
            "b/ba/Barfuss durch Hiroshima/Barfuss durch Hiroshima - 01 - Kinder des Krieges.cbr",
            "b/ba/Barfuss durch Hiroshima/Barfuss durch Hiroshima - 02 - Der Tag danach.cbr",
            "b/ba/Barfuss durch Hiroshima Bd/Barfuss durch Hiroshima_Bd 1 Kinder des Krieges (2004).cbr",
            // the name without that word stays, however many books the other one has
            "l/lt/LTB/LTB 001 - Der Kolumbusfalter.cbr",
            "l/lt/LTB Nr/LTB_Nr.460_-_Gold_in_Gefahr.cbr",
            "l/lt/LTB Nr/LTB_Nr.461_-_Sturmflut.cbr",
            // a number in the name, and other volumes
            "j/ja/James Bond 007/James Bond 007 02 - Eidolon.cbr",
            "j/ja/James Bond 007 - v/James_Bond_007_-_v1_-_VARGR.cbr",
            // volume 1 is another book: perhaps another series
            "x/x_/X-Men/X-Men 01 - Die Zuflucht.cbr",
            "x/x_/X-Men/X-Men 02 - Die Rückkehr.cbr",
            "x/x_/X-Men Nr/X-Men Nr.01 - Die Nacht der Sentinels.cbr",
            // here it is the name
            "d/do/Doktor/Doktor 1.cbr",
            "d/do/Doktor/Doktor 2.cbr",
            "d/do/Doktor No/Doktor No (Ian Fleming).cbr",
        ]),
        [
            "b/ba/Barfuss durch Hiroshima Bd → b/ba/Barfuss durch Hiroshima (1)",
            "j/ja/James Bond 007 - v → j/ja/James Bond 007 (1)",
            "l/lt/LTB Nr → l/lt/LTB (2)",
            "x/x_/X-Men Nr → x/x_/X-Men (1)?",
        ]
    );
}

#[test]
fn a_joining_word_makes_another_name() {
    assert_eq!(
        found(&[
            "k/ki/KING KONG/King Kong 1.cbr",
            "k/ki/King und Kong/King und Kong 2.cbr",
            "k/ki/King und Kong/King und Kong 3.cbr",
        ]),
        ["k/ki/KING KONG → k/ki/King und Kong (1)?"]
    );
}
