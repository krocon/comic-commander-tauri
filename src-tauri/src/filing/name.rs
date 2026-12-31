//! What a file name says about the folder a book belongs in (design 021 E4) – pure.
//!
//! The folders of a grown library are named after the text **before the first number** of the
//! books in them: `Dan_Cooper_07_(Splitter).cbr` → `Dan Cooper`. A number that is a year stays
//! apart ([`Named::year`]): magazines are filed by year (`Atze - 1989`).

use unicode_normalization::UnicodeNormalization;
use unicode_normalization::char::is_combining_mark;

/// Longest name looked at (characters) – names are input.
const MAX_CHARS: usize = 512;
/// Longest folder name made here (bytes) – file systems take 255.
const MAX_FOLDER: usize = 200;

/// Words in front of a number that are no part of the series.
const MARKERS: &[&str] = &[
    "#", "band", "bd", "nr", "no", "heft", "tome", "tomo", "t", "issue", "ausgabe", "episode",
    "ep", "vol", "volume", "v",
];
/// Words that say nothing when a book looks for its folder: `Fix & Foxi` is `Fix und Foxi`, and
/// `Fix_Foxi` as well. Between two series they do count ([`series_key`]).
const FILLERS: &[&str] = &["und", "and"];

/// A book name taken apart.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Named {
    /// The text before the number, as a folder may be called; `None`: the name begins with its
    /// number and says nothing else.
    pub series: Option<String>,
    /// The number behind the series – digits as written, without leading zeros, `None` for a year.
    pub number: Option<String>,
    /// What follows that number up to the first bracket: ` - Das Banks-Regime`.
    pub behind: String,
    /// The number is a year or a month of one: `1988-12`, `12-1988`, `2018 05`.
    pub year: Option<u16>,
    /// The text up to the year, as a folder of that year may be called: `Superman - 1973`.
    pub with_year: Option<String>,
    /// Everything before the first bracket.
    pub text: String,
    /// Key words ([`words`]) of [`Named::text`].
    pub words: Vec<String>,
    /// The name begins with its number: `005 Bessy Im Tal` – where the series ends is unknown.
    pub number_first: bool,
}

/// Signs that are words: `Betty & Dodge`; `Die drei ???` and `Die drei !!!` are two series.
fn spoken(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut chars = text.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '&' => out.push_str(" und "),
            '?' | '!' => {
                let mut run = 1;
                while chars.next_if_eq(&c).is_some() {
                    run += 1;
                }
                out.push_str(match (run, c) {
                    (3.., '?') => " fragezeichen ",
                    (3.., _) => " ausrufezeichen ",
                    _ => " ",
                });
            }
            c => out.push(c),
        }
    }
    out
}

/// Lower case, without accents; umlauts as they are written without a German keyboard (`ae`).
fn fold(text: &str) -> String {
    let text = &spoken(&unescape(text));
    let mut out = String::with_capacity(text.len());
    for c in text.nfc().flat_map(char::to_lowercase) {
        match c {
            'ä' => out.push_str("ae"),
            'ö' => out.push_str("oe"),
            'ü' => out.push_str("ue"),
            'ß' => out.push_str("ss"),
            'æ' => out.push_str("ae"),
            'œ' => out.push_str("oe"),
            'ø' => out.push('o'),
            // `Käpt'n`, `Käpt’n`, `Käpt´n`
            '\'' | '’' | '‘' | '`' | '´' => {}
            c => out.extend(std::iter::once(c).nfkd().filter(|&c| !is_combining_mark(c))),
        }
    }
    out
}

/// The words two names are compared by: folded, everything but letters and digits is a space,
/// leading zeros and fillers off.
pub fn words(text: &str) -> Vec<String> {
    let mut words = all_words(text);
    words.retain(|w| !FILLERS.contains(&w.as_str()));
    words
}

/// [`words`] with the fillers.
fn all_words(text: &str) -> Vec<String> {
    fold(text)
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .map(|w| match w.trim_start_matches('0') {
            "" => "0".to_owned(),
            t if t.starts_with(|c: char| c.is_ascii_digit()) => t.to_owned(),
            _ => w.to_owned(),
        })
        .collect()
}

/// The key of a series or a folder name.
pub fn key(text: &str) -> String {
    words(text).join(" ")
}

/// Names with one key are one series (design 023 E1): the words without blanks –
/// `OnkelDagobert` –, but not between two digits, and not in a short one (`M M` is not `MM`).
/// `&` is `und` is `and`, and one without it is another series: `King Kong`, `King und Kong`.
/// One without a letter stays as it is written: `010` is not `10`. The series view compares by
/// the same (`seriesKey()` in `series-key.ts`, shared catalog `testdata/series-key.cases.json`).
pub fn series_key(text: &str) -> String {
    let words = all_words(text);
    let joins = |w: &String| FILLERS.contains(&w.as_str());
    let from = words.iter().take_while(|w| joins(w)).count();
    let behind = words[from..].iter().rev().take_while(|w| joins(w)).count();
    let words = words[from..words.len() - behind].iter();
    let words: Vec<&str> = words.map(|w| if joins(w) { "und" } else { w }).collect();
    let key = words.join(" ");
    if !key.chars().any(char::is_alphabetic) {
        let plain: String = text.nfc().flat_map(char::to_lowercase).collect();
        return trim(&squeeze(&plain.replace('_', " "))).to_owned();
    }
    let tight = tight(&key);
    if tight.chars().count() < MIN_TIGHT {
        key
    } else {
        tight
    }
}

/// Shortest key that is compared without blanks (characters).
const MIN_TIGHT: usize = 5;
/// Shortest names (characters of their keys) that may be one with a letter lost, or changed.
const MIN_LOST: usize = 6;
const MIN_CHANGED: usize = 8;
/// Shortest word with another letter in it: `SB` and `TB` are two things.
const MIN_WORD: usize = 4;
/// Umlauts as hexadecimal codes whose `%` was lost: `Re4cher`.
const CODES: &[(&str, &str)] = &[
    ("e4", "ae"),
    ("f6", "oe"),
    ("fc", "ue"),
    ("df", "ss"),
    ("c4", "ae"),
    ("d6", "oe"),
    ("dc", "ue"),
];

/// A key without its blanks, except between two digits.
fn tight(key: &str) -> String {
    let c: Vec<char> = key.chars().collect();
    let digit = |i: Option<usize>| i.and_then(|i| c.get(i)).is_some_and(|c| c.is_ascii_digit());
    c.iter()
        .enumerate()
        .filter(|&(i, c)| *c != ' ' || digit(i.checked_sub(1)) && digit(Some(i + 1)))
        .map(|(_, c)| c)
        .collect()
}

/// What near names have in common, to find them among thousands: two that are near share one of
/// these. The kind keeps them apart ([`is_near`] decides).
pub fn near_marks(text: &str) -> Vec<String> {
    let key = key(text);
    let tight = tight(&key);
    let mut out = vec![format!("t{tight}")];
    let coded = decode(&tight);
    if coded != tight {
        out.push(format!("t{coded}"));
    }
    if tight.chars().count() >= MIN_LOST {
        out.push(format!("b{}", without_umlauts(&tight)));
    }
    let c: Vec<char> = key.chars().collect();
    if c.len() >= MIN_CHANGED {
        out.push(format!("c{key}"));
        for i in 0..c.len() {
            let less: String = c[..i].iter().chain(&c[i + 1..]).collect();
            out.push(format!("c{less}"));
        }
    }
    out.sort_unstable();
    out.dedup();
    out
}

fn without_umlauts(tight: &str) -> String {
    tight
        .replace("ae", "a")
        .replace("oe", "o")
        .replace("ue", "u")
}

fn decode(tight: &str) -> String {
    let mut out = String::with_capacity(tight.len());
    let mut rest = tight;
    while let Some(c) = rest.chars().next() {
        if let Some((code, letters)) = CODES.iter().find(|(code, _)| rest.starts_with(code)) {
            out.push_str(letters);
            rest = &rest[code.len()..];
        } else {
            out.push(c);
            rest = &rest[c.len_utf8()..];
        }
    }
    out
}

/// Two series that may be one (E7): an umlaut was lost (`Ra cher`, `Barenstark`) or became a
/// code (`Re4cher`), or one letter is another one, or an `und` is missing (`Fix Foxi`). **Never
/// certain** – `Atlantis`, `Atlantic`.
pub fn is_near(a: &str, b: &str) -> bool {
    if series_key(a) == series_key(b) {
        return false;
    }
    let (ka, kb) = (key(a), key(b));
    let (ta, tb) = (tight(&ka), tight(&kb));
    if ta == tb {
        let long = ta.chars().count() >= MIN_TIGHT;
        return ta.chars().any(char::is_alphabetic) && (long || ka == kb);
    }
    let lost = ta.chars().count().min(tb.chars().count()) >= MIN_LOST - 1
        && without_umlauts(&ta) == without_umlauts(&tb)
        && without_umlauts(&ta).chars().count() >= MIN_LOST;
    let coded = decode(&ta) == tb || ta == decode(&tb);
    lost || coded || one_letter(&ka, &kb)
}

fn one_letter(a: &str, b: &str) -> bool {
    let digits = |s: &str| -> String { s.chars().filter(char::is_ascii_digit).collect() };
    let (wa, wb): (Vec<&str>, Vec<&str>) = (a.split(' ').collect(), b.split(' ').collect());
    if a.chars().count().min(b.chars().count()) < MIN_CHANGED
        || digits(a) != digits(b)
        || wa.len() != wb.len()
    {
        return false;
    }
    let mut other = wa.iter().zip(&wb).filter(|(a, b)| a != b);
    let Some((x, y)) = other.next() else {
        return false;
    };
    let (x, y): (Vec<char>, Vec<char>) = (x.chars().collect(), y.chars().collect());
    let (x, y) = if x.len() <= y.len() { (x, y) } else { (y, x) };
    if other.next().is_some() || x.len() < MIN_WORD || y.len() - x.len() > 1 {
        return false;
    }
    let same = x.iter().zip(&y).take_while(|(a, b)| a == b).count();
    if same == 0 {
        // `Batwoman`, `Catwoman`
        return false;
    }
    let behind = if x.len() == y.len() { same + 1 } else { same };
    x.get(behind..) == y.get(same + 1..)
}

/// `R%e4cher` → `Rächer` (E2): `%XX` from 0x80 up, as UTF-8 when it is that, else as Latin-1.
/// `100%`, `%20` and `100%DC` stay as they are.
pub fn unescape(text: &str) -> String {
    let code = |rest: &str| -> Option<u8> {
        let hex = rest.strip_prefix('%')?.get(..2)?;
        let n = u8::from_str_radix(hex, 16).ok()?;
        (n >= 0x80 && !hex.starts_with('+')).then_some(n)
    };
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(at) = rest.find('%') {
        out.push_str(&rest[..at]);
        rest = &rest[at..];
        let mut run = Vec::new();
        while let Some(n) = code(&rest[run.len() * 3..]) {
            run.push(n);
        }
        if run.is_empty() {
            out.push('%');
            rest = &rest[1..];
            continue;
        }
        let (codes, behind) = rest.split_at(run.len() * 3);
        if out.ends_with(|c: char| c.is_ascii_digit()) {
            // per cent
            out.push_str(codes);
            rest = behind;
            continue;
        }
        match std::str::from_utf8(&run) {
            Ok(s) => out.push_str(s),
            Err(_) => {
                for (i, n) in run.iter().enumerate() {
                    match n {
                        // control characters: no letters
                        0x80..0xa0 => out.push_str(&codes[i * 3..i * 3 + 3]),
                        n => out.push(char::from(*n)),
                    }
                }
            }
        }
        rest = behind;
    }
    out.push_str(rest);
    out
}

/// NFC, `_` = space, one space only, without the extension.
fn stem(name: &str) -> String {
    let name = unescape(&name.chars().take(MAX_CHARS).collect::<String>());
    let stem = match name.rsplit_once('.') {
        Some((s, ext)) if !s.is_empty() && ext.len() <= 4 && !ext.contains(' ') => s,
        _ => &name,
    };
    squeeze(
        &stem
            .nfc()
            .map(|c| if c == '_' { ' ' } else { c })
            .collect::<String>(),
    )
}

fn squeeze(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The part in front of the first bracket (`(Splitter 2017)`, `[1987]`); a tag in front of the
/// name is passed over (`[GER] Karma City 05`).
fn before_brackets(stem: &str) -> &str {
    if let Some(open) = stem.chars().next().filter(|c| "([{".contains(*c))
        && let Some(end) = stem.find(match open {
            '(' => ')',
            '[' => ']',
            _ => '}',
        })
        && stem[end + 1..].chars().any(char::is_alphanumeric)
    {
        return before_brackets(stem[end + 1..].trim_start());
    }
    match stem.find(['(', '[', '{']) {
        Some(at) if at > 0 => &stem[..at],
        _ => stem,
    }
}

pub fn is_year(n: &str) -> Option<u16> {
    (n.len() == 4 && (n.starts_with("19") || n.starts_with("20")))
        .then(|| n.parse().ok())
        .flatten()
}

/// What a number word is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct Number {
    year: Option<u16>,
}

/// `01`, `1.5`, `12a`, `001-004`, `1988-12`, `12-1988`; behind it nothing or `- : ,`.
fn plain_number(word: &str) -> Option<Number> {
    let digits = word.len() - word.trim_start_matches(|c: char| c.is_ascii_digit()).len();
    if digits == 0 {
        return None;
    }
    let (first, rest) = word.split_at(digits);
    // a second number behind it: a month, a range
    if let Some(tail) = rest.strip_prefix(['-', '/', '–']) {
        let n = tail.len() - tail.trim_start_matches(|c: char| c.is_ascii_digit()).len();
        let (second, behind) = tail.split_at(n);
        if (1..=4).contains(&n) && ends_here(behind) {
            let year = match (is_year(first), is_year(second)) {
                (Some(y), None) if n <= 3 => Some(y),
                (None, Some(y)) if first.len() <= 2 => Some(y),
                _ => None,
            };
            return Some(Number { year });
        }
    }
    let rest = match rest.strip_prefix(['.', ',']) {
        Some(d) if d.starts_with(|c: char| c.is_ascii_digit()) => {
            d.trim_start_matches(|c: char| c.is_ascii_digit())
        }
        _ => rest,
    };
    // one letter: `12a`
    let mut chars = rest.chars();
    let rest = match chars.next() {
        Some(c) if c.is_ascii_alphabetic() => chars.as_str(),
        _ => rest,
    };
    ends_here(rest).then_some(Number { year: None })
}

fn ends_here(rest: &str) -> bool {
    rest.is_empty() || rest.starts_with(['-', '–', ':', ',', '.'])
}

/// A marker word without its number: `Band`, `Bd.`, `Nr.`, `#`.
pub fn is_marker(word: &str) -> bool {
    let w = word.trim_end_matches('.').to_lowercase();
    MARKERS.contains(&w.as_str())
}

/// The number in a word, with a marker glued to it or not: `#12`, `T01`, `Bd.5`; `-01-`, and
/// `01v08`, the first of eight.
fn number_in(word: &str) -> Option<Number> {
    if let Some(n) = plain_number(word) {
        return Some(n);
    }
    let digits = |s: &str| (1..=3).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_digit());
    let framed = word.strip_prefix('-').and_then(|w| w.strip_suffix('-'));
    if framed.is_some_and(digits)
        || word
            .split_once('v')
            .is_some_and(|(n, of)| digits(n) && digits(of))
    {
        return Some(Number { year: None });
    }
    let at = word.find(|c: char| c.is_ascii_digit())?;
    is_marker(&word[..at]).then(|| plain_number(&word[at..]))?
}

/// Separators at both ends off.
fn trim(text: &str) -> &str {
    text.trim_matches(|c: char| {
        c.is_whitespace() || matches!(c, '-' | '–' | '—' | ':' | '.' | ',' | '_' | '#')
    })
}

/// `198` of `198-Usagi Yojimbo 153 (Scanlation #198)`: the number in the list of a translator, no
/// volume (E3).
pub fn list_number(file_name: &str) -> Option<&str> {
    let (number, rest) = file_name.split_once('-')?;
    let digits = number
        .strip_suffix(|c: char| c.is_ascii_lowercase())
        .unwrap_or(number);
    let is_one = (2..=4).contains(&digits.len())
        && digits.bytes().all(|b| b.is_ascii_digit())
        && rest.starts_with(char::is_alphanumeric)
        && file_name.to_lowercase().contains("scanlation");
    is_one.then_some(number)
}

/// `024 - Donald geht ein Licht auf`, the book and its folder: a number and a title, and no word
/// of what series that is.
pub fn is_only_numbered(folder: &str, file_name: &str) -> bool {
    let of = |name: &str| {
        let named = parse(name);
        let text = named.series.filter(|_| named.number_first)?;
        text.chars()
            .any(char::is_alphabetic)
            .then(|| named.words.into_iter().next())?
    };
    // as a file name: the last dot of a folder is no extension
    let number = of(&format!("{folder}.cbz"));
    number.is_some() && number == of(file_name)
}

/// What follows the name of its series in the name of a book; `None`: it does not begin with it.
/// A number in the name of the series is no volume: `Die Abenteuer der 3A 06` is volume 6 of
/// `Die Abenteuer der 3A`, not 3.
fn behind_series(series: &str, file_name: &str) -> Option<Named> {
    let (series, book) = (words(series), words(&parse(file_name).text));
    let behind = book.strip_prefix(series.as_slice())?;
    (!series.is_empty()).then(|| parse(&format!("x {}.cbz", behind.join(" "))))
}

/// The volume of a book in the folder of `series`, and the key of its title.
pub fn volume_in(series: &str, file_name: &str) -> Option<(String, String)> {
    let named = behind_series(series, file_name).unwrap_or_else(|| parse(file_name));
    Some((named.number?, key(&named.behind)))
}

/// `Barfuss durch Hiroshima Bd` with `Barfuss durch Hiroshima_Bd 1` in it: the last word belongs
/// to the volumes, not to the series. `Doktor No` is a name: no number follows in `books`.
pub fn without_marker<'f>(folder: &'f str, books: &[&str]) -> Option<&'f str> {
    let end = folder.trim_end_matches(['.', ' ']);
    let at = end.rfind([' ', '_', '-', '.', ','])?;
    let (series, marker) = (&end[..at], &end[at + 1..]);
    let series = series.trim_end_matches([' ', '_', '-', '.', ',', '(']);
    let is_volume = |b: &&&str| behind_series(series, b).is_some_and(|n| n.number.is_some());
    (is_marker(marker)
        && series.chars().any(char::is_alphabetic)
        && books.iter().filter(is_volume).count() * 2 > books.len())
    .then_some(series)
}

impl Named {
    /// As if a file said nothing but its series.
    pub fn of_series(series: &str) -> Named {
        Named {
            series: Some(series.to_owned()),
            text: series.to_owned(),
            words: words(series),
            ..Named::default()
        }
    }
}

/// Takes the file name of a book apart.
pub fn parse(file_name: &str) -> Named {
    let listed = list_number(file_name).map_or(0, |n| n.len() + 1);
    let file_name = &file_name[listed..];
    let stem = stem(file_name);
    let text = trim(before_brackets(&stem)).to_owned();
    let words = words(&text);
    // `Lobo#021`
    let mut core = squeeze(&text.replace('#', " #"));
    // `005-Rork 07`: the number of a list in front of the name
    if let Some((number, rest)) = core.split_once('-')
        && plain_number(number).is_some()
        && rest.chars().take_while(|c| c.is_alphabetic()).count() >= 3
    {
        core = format!("{number} {rest}");
    }
    let has_number = |core: &str| core.split(' ').skip(1).any(|w| number_in(w).is_some());
    // `Batman-001`, `Version03` – only when nothing else is a number
    let digits = core.len() - core.trim_end_matches(|c: char| c.is_ascii_digit()).len();
    if !has_number(&core) && (1..=4).contains(&digits) {
        let (head, number) = core.split_at(core.len() - digits);
        let letters = head.chars().rev().take_while(|c| c.is_alphabetic()).count();
        if letters >= 2 || (head.ends_with('-') && !trim(head).is_empty()) {
            core = format!("{} {number}", head.trim_end_matches('-'));
        }
    }
    let parts: Vec<&str> = core.split(' ').collect();
    let leading = parts.first().is_some_and(|w| number_in(w).is_some());
    // `100 Bullets 001`: a leading number belongs to the series when another one follows
    let at = (1..parts.len()).find(|&i| number_in(parts[i]).is_some());
    let Some(at) = at else {
        // `300 (Cross Cult)`: the number is the title – but `01` and `45` are volumes
        let title =
            |w: &str| w.len() >= 3 && !w.starts_with('0') && w.bytes().all(|b| b.is_ascii_digit());
        let rest = match &parts[..] {
            [one] if title(one) => &parts[..],
            [_, ..] if leading => &parts[1..],
            _ => &parts[..],
        };
        let rest = rest.join(" ");
        return Named {
            series: Some(trim(&rest).to_owned()).filter(|s| !s.is_empty()),
            text,
            words,
            number_first: leading,
            ..Named::default()
        };
    };
    let number = number_in(parts[at]);
    let mut year = number.and_then(|n| n.year);
    // `Micky Maus 2018 05`: a year with a number behind it
    if year.is_none() && parts.get(at + 1).is_some_and(|w| plain_number(w).is_some()) {
        year = is_year(trim(parts[at]));
    }
    // `001 002 Titel`: two numbers in front, no series
    let mut end = at;
    while end > 1 && (is_marker(parts[end - 1]) || trim(parts[end - 1]).is_empty()) {
        end -= 1;
    }
    let series = parts[..end].join(" ");
    let series = trim(&series);
    let volume = parts[at].trim_start_matches(|c: char| !c.is_ascii_digit());
    let digits = volume.len()
        - volume
            .trim_start_matches(|c: char| c.is_ascii_digit())
            .len();
    let volume = match volume[..digits].trim_start_matches('0') {
        "" => "0",
        n => n,
    };
    let only_numbers = parts[..end]
        .iter()
        .all(|w| number_in(w).is_some() || is_marker(w));
    if only_numbers {
        let rest: Vec<&str> = parts[at + 1..].to_vec();
        let rest = rest.join(" ");
        return Named {
            series: Some(trim(&rest).to_owned()).filter(|s| !s.is_empty()),
            text,
            words,
            number_first: true,
            ..Named::default()
        };
    }
    // between series and year stands what stood there: `Superman - 1973`, `Micky Maus 2018`
    let with_year = year.map(|y| {
        let between = if parts[end..at]
            .iter()
            .chain(&parts[end - 1..end])
            .any(|w| *w == "-")
        {
            " - "
        } else {
            " "
        };
        format!("{series}{between}{y}")
    });
    Named {
        series: Some(series.to_owned()).filter(|s| !s.is_empty()),
        number: year.is_none().then(|| volume.to_owned()),
        behind: parts[at + 1..].join(" "),
        year,
        with_year,
        text,
        words,
        number_first: false,
    }
}

/// `text` as the name of a new folder that every system can store (a share is read from
/// Windows too); `None`: nothing is left of it.
pub fn folder_name(text: &str) -> Option<String> {
    let clean: String = text
        .nfc()
        .map(|c| match c {
            c if c.is_control() => ' ',
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => ' ',
            c => c,
        })
        .collect();
    let mut cut = squeeze(&clean);
    while cut.len() > MAX_FOLDER {
        cut.pop();
    }
    // Windows drops dots and spaces at the end; a dot in front hides the folder from the scan
    let name = cut
        .trim_matches(|c: char| c.is_whitespace() || c == '.')
        .to_owned();
    if !name.chars().any(char::is_alphanumeric) {
        return None;
    }
    let base = name.split('.').next().unwrap_or("").to_uppercase();
    let device = matches!(base.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (base.len() == 4
            && (base.starts_with("COM") || base.starts_with("LPT"))
            && base.ends_with(|c: char| c.is_ascii_digit()));
    Some(if device { format!("{name}_") } else { name })
}

/// The letter a name is filed under: `a`–`z` without accents, digits as they are, `None` for
/// everything else.
pub fn letter(c: char) -> Option<char> {
    let base = std::iter::once(c)
        .nfkd()
        .flat_map(char::to_lowercase)
        .find(|&c| !is_combining_mark(c))?;
    let base = if base == 'ß' { 's' } else { base };
    (base.is_ascii_lowercase() || base.is_ascii_digit()).then_some(base)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn series(name: &str) -> Option<String> {
        parse(name).series
    }

    #[test]
    fn the_series_is_the_text_before_the_first_number() {
        for (name, want) in [
            (
                "Dan_Cooper_Gesamtausgabe_07_(Splitter_2017)_(Iron_TP).cbr",
                "Dan Cooper Gesamtausgabe",
            ),
            ("West 05 - Megan (Piredda 2009) (Iron TP).cbr", "West"),
            ("Cap Horn 01 - Der Zorn (Splitter).cbr", "Cap Horn"),
            ("Spider-Man - 01.cbr", "Spider-Man"),
            ("Saga #12.cbr", "Saga"),
            ("Saga # 13.cbr", "Saga"),
            ("Asterix Bd. 4 - Die Trabantenstadt.cbz", "Asterix"),
            ("Asterix Bd.5.cbz", "Asterix"),
            ("Micky Maus Nr. 12 (1985).cbr", "Micky Maus"),
            ("Spirou T01 - La Voiture.cbz", "Spirou"),
            ("Batman v2 012.cbz", "Batman"),
            ("Saga Vol. 3.cbz", "Saga"),
            (
                "The Blood Brothers Mother 001-004 (2024).cbr",
                "The Blood Brothers Mother",
            ),
            ("Lucky Luke 45,5.cbz", "Lucky Luke"),
            ("Yoko Tsuno 12: Die Spur.cbz", "Yoko Tsuno"),
            ("X-Men 2.cbz", "X-Men"),
            ("Batman-001.cbz", "Batman"),
            ("Version03.cbr", "Version"),
            ("Spinne-Condor022.cbr", "Spinne-Condor"),
            ("X2.cbr", "X2"),
            ("LOBO#021.cbr", "LOBO"),
            ("[GER] Karma City 05 (Scanlation 528).cbr", "Karma City"),
            ("(1999) (x) Saga 2.cbr", "Saga"),
            ("[GER].cbr", "[GER]"),
            ("005-Rork 07 - Rueckkehr (Scanlation).cbr", "Rork"),
            ("005-Rork 07 - Rueckkehr.cbr", "005 Rork"),
            ("Watchmen (1987).cbz", "Watchmen"),
            (
                "Die Ärzte im Weltall 3 - Ölkrise.cbz",
                "Die Ärzte im Weltall",
            ),
            ("名探偵コナン 5.cbz", "名探偵コナン"),
            ("100 Bullets 001.cbz", "100 Bullets"),
            ("2000 AD 1234.cbz", "2000 AD"),
            ("Mister No.cbr", "Mister No"),
            ("Dr. Strange 3.cbz", "Dr. Strange"),
        ] {
            assert_eq!(series(name).as_deref(), Some(want), "{name}");
        }
    }

    #[test]
    fn a_name_that_begins_with_its_number_says_so() {
        for (name, rest) in [
            ("005_Bessy_ _Im_Tal.cbr", Some("Bessy Im Tal")),
            ("01 - Der Anfang.cbz", Some("Der Anfang")),
            ("001 002 Das Geheimnis.cbr", Some("Das Geheimnis")),
            ("01.cbz", None),
            ("096-Pandala.cbr", Some("Pandala")),
            ("1602.cbz", Some("1602")),
            ("300 (Cross Cult 2006).cbz", Some("300")),
            ("045 (Splitter).cbz", None),
        ] {
            let n = parse(name);
            assert!(n.number_first, "{name}");
            assert_eq!(n.series.as_deref(), rest, "{name}");
        }
        assert_eq!(
            parse(""),
            Named {
                words: vec![],
                ..Named::default()
            }
        );
    }

    #[test]
    fn a_year_is_told_apart_from_a_number() {
        for (name, want, year) in [
            ("Superman - 1973-01.cbr", "Superman", Some(1973)),
            ("Make Magazin 01-2024.pdf", "Make Magazin", Some(2024)),
            ("Micky Maus 2018 05.cbz", "Micky Maus", Some(2018)),
            ("Micky Maus 2018-05 (Ehapa).cbz", "Micky Maus", Some(2018)),
            ("Bessy 1337.cbr", "Bessy", None),
            ("Bessy 1901.cbr", "Bessy", None),
            ("Reddition 01-12.cbr", "Reddition", None),
        ] {
            let n = parse(name);
            assert_eq!((n.series.as_deref(), n.year), (Some(want), year), "{name}");
        }
        let folder = |name: &str| parse(name).with_year;
        assert_eq!(
            folder("Superman - 1973-01.cbr").as_deref(),
            Some("Superman - 1973")
        );
        assert_eq!(
            folder("Micky Maus 2018 05.cbz").as_deref(),
            Some("Micky Maus 2018")
        );
        assert_eq!(folder("Bessy 12.cbz"), None);
    }

    #[test]
    fn escaped_letters_are_read() {
        for (name, want) in [
            ("Die R%e4cher 05.cbr", "Die Rächer"),
            ("Die_R%C3%A4cher_05.cbr", "Die Rächer"),
            // no letter, no code
            ("100% DC 05.cbr", "100% DC"),
            ("Ern%e.cbr", "Ern%e"),
            ("a%20b 1.cbr", "a%20b"),
            ("%80%e4 1.cbr", "%80ä"),
        ] {
            assert_eq!(series(name).as_deref(), Some(want), "{name}");
        }
    }

    #[test]
    fn numbers_come_in_many_forms() {
        for (name, want, number) in [
            (
                "Vicar Collection -01- 1971-1973.cbr",
                "Vicar Collection",
                "1",
            ),
            ("Civil War II 1v8 (Panini 2017).cbr", "Civil War II", "1"),
            (
                "Batman - Dark Knight III 08v09(Panini).cbr",
                "Batman - Dark Knight III",
                "8",
            ),
            (
                "198-Usagi Yojimbo 153 (Scanlation) (198) (2016).cbr",
                "Usagi Yojimbo",
                "153",
            ),
            ("Schwermetall Nr.167 168.cbr", "Schwermetall", "167"),
        ] {
            let n = parse(name);
            assert_eq!(n.series.as_deref(), Some(want), "{name}");
            assert_eq!(n.number.as_deref(), Some(number), "{name}");
            assert!(!n.number_first, "{name}");
        }
        assert_eq!(series("X2v Titel.cbr").as_deref(), Some("X2v Titel"));
    }

    #[test]
    fn the_list_of_a_translator_is_told_from_a_volume() {
        for (name, want) in [
            ("198-Usagi Yojimbo 153 (Scanlation #198).cbr", Some("198")),
            ("000a-Rasl 01 (scanlation) (2012).cbr", Some("000a")),
            ("198-Usagi Yojimbo 153.cbr", None),
            ("024 - Donald (Scanlation).cbr", None),
            ("X-Men 3 (Scanlation 24).cbr", None),
            ("5-Rork (Scanlation).cbr", None),
        ] {
            assert_eq!(list_number(name), want, "{name}");
        }
        // one book without another number
        let n = parse("368-Denaeus (Scanlation #368) (2017).cbr");
        assert_eq!(
            (n.series.as_deref(), n.number_first),
            (Some("Denaeus"), false)
        );
    }

    #[test]
    fn a_number_and_a_title_are_no_series() {
        for (folder, file) in [
            ("024 - Donald geht aus", "024 - Donald geht aus.cbr"),
            ("024", "024 - Donald.cbr"),
            ("12 Der Zirkus", "012 - Der Zirkus (Ehapa).cbr"),
        ] {
            let want = folder != "024";
            assert_eq!(is_only_numbered(folder, file), want, "{folder}/{file}");
        }
        for (folder, file) in [
            ("Asterix", "01 - Der Gallier.cbr"),
            ("100 Bullets", "100 Bullets 01.cbr"),
            ("300", "300.cbr"),
            ("024 - Donald", "025 - Donald.cbr"),
            ("Asterix 01", "Asterix 01.cbr"),
        ] {
            assert!(!is_only_numbered(folder, file), "{folder}/{file}");
        }
    }

    #[test]
    fn one_key_for_one_series() {
        #[derive(serde::Deserialize)]
        struct Cases {
            same: Vec<[String; 2]>,
            other: Vec<[String; 2]>,
            near: Vec<[String; 2]>,
            far: Vec<[String; 2]>,
        }
        let cases: Cases =
            serde_json::from_str(include_str!("../../testdata/series-key.cases.json")).unwrap();
        for [a, b] in &cases.same {
            assert_eq!(series_key(a), series_key(b), "{a} / {b}");
        }
        for [a, b] in &cases.other {
            assert_ne!(series_key(a), series_key(b), "{a} / {b}");
        }
        for [a, b] in &cases.near {
            assert_ne!(series_key(a), series_key(b), "{a} / {b}");
            assert!(is_near(a, b) && is_near(b, a), "{a} / {b}");
        }
        for [a, b] in &cases.far {
            assert!(!is_near(a, b) && !is_near(b, a), "{a} / {b}");
        }
        assert!(!series_key("Und").is_empty() && !series_key("名探偵コナン").is_empty());
        assert_eq!(series_key(" - "), "");
    }

    #[test]
    fn keys_forgive_how_a_name_is_written() {
        for (a, b) in [
            ("Käpt'n Blaubär", "Kaeptn_Blaubaer"),
            ("Fix & Foxi", "Fix und Foxi"),
            ("Citroën", "Citroen"),
            ("Superman - 1973", "Superman 1973"),
            ("Gro\u{0308}ße", "Größe"),
            ("Spider-Man", "Spider Man"),
            ("Heft 007", "Heft 7"),
        ] {
            assert_eq!(key(a), key(b), "{a} / {b}");
        }
        assert_ne!(key("Batman"), key("Batgirl"));
        assert_eq!(key("100 Bullets"), "100 bullets");
        assert_eq!(key("0"), "0");
    }

    #[test]
    fn new_folders_have_names_every_system_takes() {
        for (text, want) in [
            ("Wer ist: Batman?", Some("Wer ist Batman")),
            ("a/b\\c", Some("a b c")),
            ("..", None),
            ("", None),
            ("- -", None),
            ("Ende...", Some("Ende")),
            (".hidden", Some("hidden")),
            ("con", Some("con_")),
            ("COM1.x", Some("COM1.x_")),
            ("Größe 🦸", Some("Größe 🦸")),
            ("a\u{0}b\nc", Some("a b c")),
        ] {
            assert_eq!(folder_name(text).as_deref(), want, "{text:?}");
        }
        let long = folder_name(&"🦸a".repeat(400)).unwrap();
        assert!(long.len() <= MAX_FOLDER && long.len() > MAX_FOLDER - 8);
    }

    #[test]
    fn letters_lose_their_accents() {
        assert_eq!(letter('Ä'), Some('a'));
        assert_eq!(letter('é'), Some('e'));
        assert_eq!(letter('7'), Some('7'));
        assert_eq!(letter('ß'), Some('s'));
        assert_eq!(letter('\''), None);
        assert_eq!(letter('名'), None);
    }
}
