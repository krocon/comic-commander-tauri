//! Stage 3 of the duplicate search (design 010 E6): two books "have the same name" when their
//! normalised keys are equal – `Band 01.cbr` and `Band_1.cbz`. Equality, no edit distance:
//! `Band 1` and `Band 2` would be one edit apart. Pure; the cases live in the catalogue
//! `testdata/dup-name.cases.json`.
//!
//! The key of a file name:
//! 1. NFC, lower case, the book extension off;
//! 2. copy marks off (`Kopie von …`, `Copy of …`, `… - Kopie`, `… copy 2`, `… - Copy (2)`) –
//!    but never a bare ` (1)`: with comics that is the volume;
//! 3. bracket groups `(…)`, `[…]`, `{…}` off, unless they hold a digit (year, volume, `c2c` –
//!    rather a missed match than a wrong one);
//! 4. `_ - – — . ,` and white space become one space; a `.` between digits stays (`1.5`);
//! 5. leading zeros of every number off (`01` → `1`; not after a decimal point);
//! 6. nothing left → no key.

use unicode_normalization::UnicodeNormalization;

/// Extensions taken off (lower case, as [`crate::scan::FORMATS`]).
const EXTENSIONS: &[&str] = &["cbz", "zip", "cbr", "rar", "cb7", "7z", "cbt", "tar", "pdf"];
const COPY_WORDS: &[&str] = &["kopie", "copy"];
const COPY_PREFIXES: &[&str] = &["kopie von ", "copy of "];
/// Longest name looked at (characters) – names are input.
const MAX_CHARS: usize = 1024;

fn is_separator(c: char) -> bool {
    c.is_whitespace() || matches!(c, '_' | '-' | '–' | '—' | '.' | ',')
}

fn strip_extension(s: &str) -> &str {
    match s.rsplit_once('.') {
        Some((stem, ext)) if !stem.is_empty() && EXTENSIONS.contains(&ext) => stem,
        _ => s,
    }
}

/// `… kopie` / `… - copy` → the part before, if there is one and a separator stands between.
fn strip_copy_word(s: &str) -> Option<&str> {
    let s = s.trim_end();
    let rest = COPY_WORDS.iter().find_map(|w| s.strip_suffix(w))?;
    let boundary = rest
        .chars()
        .next_back()
        .is_some_and(|c| c.is_whitespace() || matches!(c, '-' | '_' | '–' | '—'));
    let rest =
        rest.trim_end_matches(|c: char| c.is_whitespace() || matches!(c, '-' | '_' | '–' | '—'));
    (boundary && !rest.is_empty()).then_some(rest)
}

/// A trailing counter ` 2` or ` (2)` off – only meaningful behind a copy word.
fn strip_counter(s: &str) -> Option<&str> {
    let s = s.trim_end();
    let inner = match s.strip_suffix(')') {
        Some(open) => {
            let digits = open.trim_end_matches(|c: char| c.is_ascii_digit());
            (digits.len() < open.len())
                .then(|| digits.strip_suffix('('))
                .flatten()?
        }
        None => {
            let digits = s.trim_end_matches(|c: char| c.is_ascii_digit());
            (digits.len() < s.len()).then_some(digits)?
        }
    };
    inner
        .chars()
        .next_back()
        .is_some_and(char::is_whitespace)
        .then(|| inner.trim_end())
}

fn strip_copy_marks(mut s: &str) -> &str {
    loop {
        let before = s;
        s = s.trim();
        if let Some(rest) = COPY_PREFIXES.iter().find_map(|p| s.strip_prefix(p))
            && !rest.trim().is_empty()
        {
            s = rest;
        }
        if let Some(rest) =
            strip_copy_word(s).or_else(|| strip_counter(s).and_then(strip_copy_word))
        {
            s = rest;
        }
        if s == before {
            return s;
        }
    }
}

/// Bracket groups without a digit go; of the others the brackets become spaces.
fn strip_brackets(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    let mut out = String::with_capacity(s.len());
    let mut i = 0;
    while i < chars.len() {
        let close = match chars[i] {
            '(' => ')',
            '[' => ']',
            '{' => '}',
            c => {
                out.push(c);
                i += 1;
                continue;
            }
        };
        match chars[i + 1..].iter().position(|&c| c == close) {
            Some(len) => {
                let inner = &chars[i + 1..i + 1 + len];
                out.push(' ');
                if inner.iter().any(|c| c.is_numeric()) {
                    out.extend(inner.iter());
                    out.push(' ');
                }
                i += len + 2;
            }
            // never closed: no group
            None => {
                out.push(chars[i]);
                i += 1;
            }
        }
    }
    out
}

/// Separators → one space (a `.` between digits stays), leading zeros of numbers off.
fn squeeze(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    let mut out = String::with_capacity(s.len());
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if c.is_ascii_digit() {
            let start = i;
            while i < chars.len() && chars[i].is_ascii_digit() {
                i += 1;
            }
            let run = &chars[start..i];
            // behind a decimal point the zeros count (`1.05` is not `1.5`)
            let decimal = out.ends_with('.');
            let first = if decimal {
                0
            } else {
                run.iter().position(|d| *d != '0').unwrap_or(run.len() - 1)
            };
            out.extend(run[first..].iter());
            continue;
        }
        let between_digits = c == '.'
            && i > 0
            && chars[i - 1].is_ascii_digit()
            && chars.get(i + 1).is_some_and(char::is_ascii_digit);
        if between_digits {
            out.push('.');
        } else if is_separator(c) {
            if !out.is_empty() && !out.ends_with(' ') {
                out.push(' ');
            }
        } else {
            out.push(c);
        }
        i += 1;
    }
    out.trim_end().to_owned()
}

/// NFC, lower case, bounded, without the extension.
fn lower_stem(name: &str) -> String {
    let name: String = name.chars().take(MAX_CHARS).collect();
    // lower case can leave NFC (rare) – normalise again
    let lower: String = name
        .nfc()
        .collect::<String>()
        .to_lowercase()
        .nfc()
        .collect();
    strip_extension(lower.trim()).to_owned()
}

/// The normalised name, whatever is left of it.
fn raw_key(name: &str) -> String {
    squeeze(&strip_brackets(strip_copy_marks(&lower_stem(name))))
}

/// The key of a file name; `None` when nothing is left to compare – also when only numbers
/// are left: `Asterix/01.cbz` and `Lucky Luke/01.cbz` share nothing but a number (review 010
/// #2).
pub fn name_key(name: &str) -> Option<String> {
    let key = raw_key(name);
    key.chars().any(char::is_alphabetic).then_some(key)
}

/// Words in front of a volume number that say nothing about the series.
const VOLUME_WORDS: &[&str] = &[
    "band", "bd", "vol", "volume", "v", "nr", "no", "t", "tome", "heft", "issue",
];

/// Only digits, perhaps with decimal points.
fn is_number(token: &str) -> bool {
    token.starts_with(|c: char| c.is_ascii_digit())
        && token.chars().all(|c| c.is_ascii_digit() || c == '.')
}

fn is_year(token: &str) -> bool {
    token.len() == 4 && token.parse().is_ok_and(|y: u32| (1900..2100).contains(&y))
}

/// Bracket groups off, unless they are a bare number of up to three digits (a volume).
fn strip_all_brackets(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(open) = rest.find(['(', '[', '{']) {
        let close = match rest.as_bytes()[open] {
            b'(' => ')',
            b'[' => ']',
            _ => '}',
        };
        let Some(len) = rest[open + 1..].find(close) else {
            break;
        };
        let inner = rest[open + 1..open + 1 + len].trim();
        out.push_str(&rest[..open]);
        out.push(' ');
        if (1..=3).contains(&inner.len()) && inner.bytes().all(|b| b.is_ascii_digit()) {
            out.push_str(inner);
            out.push(' ');
        }
        rest = &rest[open + 1 + len + 1..];
    }
    out.push_str(rest);
    out
}

/// The **loose** key (design 018 E2): series and volume number, without publisher, year, `c2c`,
/// the scanner's group and the title of the volume – what the names of two scans of one volume
/// share. Only good for candidates: everything it suggests is compared page by page.
pub fn loose_key(name: &str) -> Option<String> {
    let lower = lower_stem(name);
    let text = squeeze(&strip_all_brackets(strip_copy_marks(&lower)).replace('#', " "));
    let mut out: Vec<&str> = Vec::new();
    let mut letters = false;
    let mut numbered = false;
    let tokens: Vec<&str> = text.split(' ').filter(|t| !t.is_empty()).collect();
    for (i, token) in tokens.iter().copied().enumerate() {
        if is_year(token) || token == "c2c" {
            continue;
        }
        let next_is_number = || {
            tokens
                .get(i + 1)
                .is_some_and(|t| is_number(t) && !is_year(t))
        };
        // `Vol 3`, `v3`
        if VOLUME_WORDS.contains(&token) && next_is_number() {
            continue;
        }
        let digits = VOLUME_WORDS
            .iter()
            .find_map(|w| token.strip_prefix(w).filter(|rest| is_number(rest)))
            .unwrap_or(token);
        if is_number(digits) {
            out.push(digits);
            numbered |= letters;
        } else {
            // behind the number of the volume comes its title
            if numbered {
                break;
            }
            out.push(token);
            letters |= token.chars().any(char::is_alphabetic);
        }
    }
    if letters {
        Some(out.join(" "))
    } else {
        name_key(name)
    }
}

/// A key as its words with every number taken out, and the numbers in order.
fn skeleton(key: &str) -> (String, Vec<&str>) {
    let mut words = String::with_capacity(key.len());
    let mut numbers = Vec::new();
    let bytes = key.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i].is_ascii_digit() {
            let start = i;
            while i < bytes.len()
                && (bytes[i].is_ascii_digit()
                    || (bytes[i] == b'.' && bytes.get(i + 1).is_some_and(u8::is_ascii_digit)))
            {
                i += 1;
            }
            numbers.push(&key[start..i]);
            words.push('#');
        } else {
            // not a digit: a whole character (the key is UTF-8, digits are single bytes)
            let len = key[i..].chars().next().map_or(1, char::len_utf8);
            words.push_str(&key[i..i + len]);
            i += len;
        }
    }
    (words, numbers)
}

/// Two names that are the same but for a number – `Serie 01` and `Serie 02`, `Batman (2011) 1`
/// and `Batman (2016) 1`: other volumes of a series, never copies of each other, however much
/// their first pages look alike (review 010 #1). Names that differ in their words say nothing.
pub fn other_volume(a: &str, b: &str) -> bool {
    let (a, b) = (raw_key(a), raw_key(b));
    let (words_a, numbers_a) = skeleton(&a);
    let (words_b, numbers_b) = skeleton(&b);
    !numbers_a.is_empty() && words_a == words_b && numbers_a != numbers_b
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde::Deserialize;

    #[derive(Deserialize)]
    struct KeyCase {
        name: String,
        key: Option<String>,
    }

    #[derive(Deserialize)]
    struct PairCase {
        a: String,
        b: String,
        same: bool,
    }

    #[derive(Deserialize)]
    struct Catalogue {
        keys: Vec<KeyCase>,
        pairs: Vec<PairCase>,
    }

    #[test]
    fn loose_keys_of_the_catalogue() {
        let cases: Vec<KeyCase> =
            serde_json::from_str(include_str!("../../testdata/dup-loose.cases.json")).unwrap();
        for case in cases {
            assert_eq!(loose_key(&case.name), case.key, "{:?}", case.name);
        }
        let long = format!("x{}", "(1".repeat(100_000));
        assert!(loose_key(&long).unwrap().len() < 5000);
    }

    fn catalogue() -> Catalogue {
        serde_json::from_str(include_str!("../../testdata/dup-name.cases.json")).unwrap()
    }

    #[test]
    fn keys_of_the_catalogue() {
        let c = catalogue();
        assert!(c.keys.len() >= 30);
        for case in c.keys {
            assert_eq!(name_key(&case.name), case.key, "{:?}", case.name);
        }
    }

    #[test]
    fn pairs_of_the_catalogue() {
        let c = catalogue();
        assert!(c.pairs.len() >= 15);
        for case in c.pairs {
            let (ka, kb) = (name_key(&case.a), name_key(&case.b));
            assert!(ka.is_some() && kb.is_some(), "{:?} / {:?}", case.a, case.b);
            assert_eq!(
                ka == kb,
                case.same,
                "{:?} ({ka:?}) / {:?} ({kb:?})",
                case.a,
                case.b
            );
        }
    }

    #[test]
    fn a_key_is_stable_and_bounded() {
        for name in [
            "Band 01.cbr",
            "Kopie von X - Kopie (2).cbz",
            "ÄÖÜ ß 🦸 007.pdf",
        ] {
            let key = name_key(name).unwrap();
            assert_eq!(name_key(&key).as_deref(), Some(key.as_str()), "{name}");
        }
        // hostile names: long, only brackets, never closed, only separators
        let long = format!("x{}", "(".repeat(100_000));
        assert!(name_key(&long).unwrap().chars().count() <= MAX_CHARS);
        assert_eq!(name_key(&"(".repeat(100_000)), None);
        assert_eq!(name_key(&"-".repeat(5000)), None);
        assert_eq!(name_key(""), None);
        assert_eq!(name_key("()[]{}"), None);
        assert_eq!(name_key(" . "), None);
    }

    /// Review 010 #1/#2.
    #[test]
    fn names_that_differ_only_in_a_number_are_other_volumes() {
        for (a, b) in [
            ("Serie 01.cbz", "Serie 02.cbz"),
            ("Asterix 1 - Der Gallier.cbz", "Asterix 2 - Der Gallier.cbz"),
            ("Heft 1.5.cbz", "Heft 15.cbz"),
            ("Batman (2011) 001.cbr", "Batman (2016) 001.cbz"),
        ] {
            assert!(other_volume(a, b), "{a} / {b}");
            assert!(other_volume(b, a), "{b} / {a}");
        }
        for (a, b) in [
            ("Band 01.cbr", "Band 1.cbz"),
            ("Serie 02.cbz", "alt Serie 2 (Digital).cbt"),
            ("Asterix 1.cbz", "Obelix 2.cbz"),
            ("Heft.cbz", "Heft + Bonus.cbz"),
            ("keep.cbz", "close.cbt"),
            ("", "x.cbz"),
        ] {
            assert!(!other_volume(a, b), "{a} / {b}");
        }
    }

    #[test]
    fn a_name_of_numbers_only_is_no_key() {
        // `Asterix/01.cbz` and `Lucky Luke/01.cbz` share nothing but a number
        for name in ["01.cbz", "-001.cbz", "0.cbz", "1.5.pdf", "2021 (1).cbz"] {
            assert_eq!(name_key(name), None, "{name}");
        }
        assert_eq!(name_key("Band 01.cbz").as_deref(), Some("band 1"));
        assert_eq!(name_key("Ü 1.cbz").as_deref(), Some("ü 1"));
    }
}
