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

/// The key of a file name; `None` when nothing is left to compare.
pub fn name_key(name: &str) -> Option<String> {
    let name: String = name.chars().take(MAX_CHARS).collect();
    // lower case can leave NFC (rare) – normalise again
    let lower: String = name
        .nfc()
        .collect::<String>()
        .to_lowercase()
        .nfc()
        .collect();
    let stem = strip_extension(lower.trim());
    let key = squeeze(&strip_brackets(strip_copy_marks(stem)));
    (!key.is_empty()).then_some(key)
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
        let long = "(".repeat(100_000);
        assert!(name_key(&long).unwrap().chars().count() <= MAX_CHARS);
        assert_eq!(name_key(&"-".repeat(5000)), None);
        assert_eq!(name_key(""), None);
        assert_eq!(name_key("()[]{}"), None);
        assert_eq!(name_key(" . "), None);
    }
}
