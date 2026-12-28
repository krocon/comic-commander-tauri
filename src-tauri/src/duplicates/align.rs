//! Comparing all pages of two books (design 018 A.2/A.3, E1) – pure, no I/O.
//!
//! Both books are sequences of page hashes in reading order. Pages of one colour carry no
//! information and do not count. The longest common subsequence – two pages are the same when
//! their pHash differs in at most [`SAME_PAGE`] bits – says how much of each book is in the
//! other, and between the matches lie the **gaps**: a gap both books fill is another cut (a
//! double page split, a page replaced), a gap only one of them fills are pages the other lacks.
//!
//! The limits are measured (design 018 §1): the same volume in another scan covers ≥ 0.94,
//! different books – also volumes of one series – at most 0.15. The search and the job that
//! removes copies use the same constants.

use super::phash::hamming;
use serde::Serialize;

/// Differing bits of 64 at which two pages are still the same page.
pub const SAME_PAGE: u32 = 12;
/// Books with fewer pages that say something – or fewer matches – are not judged.
pub const MIN_PAGES: usize = 5;
/// "The same volume": so much of **both** books is in the other.
const SAME: f64 = 0.80;
/// … and so much when the names say it is another volume (E3).
pub const SURE: f64 = 0.90;
/// "Partly": so much of the shorter book is in the longer one.
const PARTIAL: f64 = 0.40;

/// A page of a book.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Page {
    Hash(u64),
    /// (Almost) one colour: says nothing.
    Flat,
    /// Could not be read – as if it were not there.
    Broken,
}

/// Where a gap lies.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum At {
    Start,
    Middle,
    End,
}

/// Pages between two matches (or before the first, behind the last) that have no partner.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Gap {
    pub at: At,
    /// So many pages of the first and of the second book.
    pub a: u32,
    pub b: u32,
    /// Number (from 1) of the first of them – of the page the gap lies before, when the book
    /// has none there.
    pub page_a: u32,
    pub page_b: u32,
}

/// What two books have in common.
#[derive(Debug, Clone, PartialEq)]
pub struct Alignment {
    /// Pages that count (hashes), per book.
    pub len_a: usize,
    pub len_b: usize,
    pub matched: usize,
    pub gaps: Vec<Gap>,
}

/// What the alignment says about two books.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Verdict {
    /// The same volume: nearly all of both books.
    Same,
    /// The shorter book is (nearly) whole in the longer one.
    Contained,
    /// A good part of the shorter book.
    Partial,
    Different,
}

impl Alignment {
    /// The share of the first and the second book that is in the other (0–1).
    pub fn cover(&self) -> (f64, f64) {
        let share = |len: usize| {
            if len == 0 {
                0.0
            } else {
                self.matched as f64 / len as f64
            }
        };
        (share(self.len_a), share(self.len_b))
    }

    /// `None`: too few pages to say anything.
    pub fn verdict(&self) -> Option<Verdict> {
        if self.len_a.min(self.len_b) < MIN_PAGES {
            return None;
        }
        let (a, b) = self.cover();
        let (low, high) = (a.min(b), a.max(b));
        Some(if self.matched < MIN_PAGES {
            Verdict::Different
        } else if low >= SAME {
            Verdict::Same
        } else if high >= SAME {
            Verdict::Contained
        } else if high >= PARTIAL {
            Verdict::Partial
        } else {
            Verdict::Different
        })
    }

    /// Covers at least [`SURE`] of both books.
    pub fn sure(&self) -> bool {
        let (a, b) = self.cover();
        a.min(b) >= SURE
    }
}

/// Pages more at one end than the other book has there: a page of the scanner, no loss.
const END_EXTRAS: u32 = 2;

impl Alignment {
    /// The first book has every page of the second one, but for a page of the scanner at an
    /// end – sure enough to delete the second one for good (design 020 E9; the frontend has the
    /// same rule in `dup-rules.ts`: `sureScan`).
    pub fn first_lacks_nothing(&self) -> bool {
        self.sure()
            && self.gaps.iter().all(|g| match g.at {
                At::Middle => g.a > 0 || g.b == 0,
                At::Start | At::End => g.b <= g.a + END_EXTRAS,
            })
    }
}

/// The hashes that count, each with its page number (from 1).
fn telling(pages: &[Page]) -> Vec<(u32, u64)> {
    pages
        .iter()
        .enumerate()
        .filter_map(|(i, p)| match p {
            Page::Hash(h) => Some((i as u32 + 1, *h)),
            Page::Flat | Page::Broken => None,
        })
        .collect()
}

/// Aligns two books. Quadratic in the pages – the caller limits them
/// ([`super::pages::MAX_PAGES`]).
pub fn align(a: &[Page], b: &[Page]) -> Alignment {
    let (x, y) = (telling(a), telling(b));
    let width = y.len() + 1;
    // len[i][j]: longest common subsequence of x[i..] and y[j..]
    let mut len = vec![0u16; (x.len() + 1) * width];
    let same = |i: usize, j: usize| hamming(x[i].1, y[j].1) <= SAME_PAGE;
    for i in (0..x.len()).rev() {
        for j in (0..y.len()).rev() {
            len[i * width + j] = if same(i, j) {
                len[(i + 1) * width + j + 1].saturating_add(1)
            } else {
                len[(i + 1) * width + j].max(len[i * width + j + 1])
            };
        }
    }
    let mut matches: Vec<(usize, usize)> = Vec::new();
    let (mut i, mut j) = (0, 0);
    while i < x.len() && j < y.len() {
        if same(i, j) {
            matches.push((i, j));
            i += 1;
            j += 1;
        } else if len[(i + 1) * width + j] >= len[i * width + j + 1] {
            i += 1;
        } else {
            j += 1;
        }
    }
    let number = |list: &[(u32, u64)], at: usize, all: usize| {
        list.get(at)
            .map_or(u32::try_from(all).unwrap_or(u32::MAX).max(1), |p| p.0)
    };
    let mut gaps = Vec::new();
    let mut from = (0, 0);
    for (n, to) in matches
        .iter()
        .copied()
        .chain(std::iter::once((x.len(), y.len())))
        .enumerate()
    {
        if (to.0 > from.0 || to.1 > from.1) && !matches.is_empty() {
            gaps.push(Gap {
                at: match n {
                    0 => At::Start,
                    n if n == matches.len() => At::End,
                    _ => At::Middle,
                },
                a: (to.0 - from.0) as u32,
                b: (to.1 - from.1) as u32,
                page_a: number(&x, from.0, a.len()),
                page_b: number(&y, from.1, b.len()),
            });
        }
        from = (to.0 + 1, to.1 + 1);
    }
    Alignment {
        len_a: x.len(),
        len_b: y.len(),
        matched: matches.len(),
        gaps,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde::Deserialize;

    /// A page of the catalogue: a letter is a picture (far from every other letter), `_` a page
    /// of one colour, `!` a broken one; a digit behind a letter flips so many bits.
    fn book(text: &str) -> Vec<Page> {
        let mut out: Vec<Page> = Vec::new();
        for c in text.chars().filter(|c| !c.is_whitespace()) {
            match c {
                '_' => out.push(Page::Flat),
                '!' => out.push(Page::Broken),
                '+' => {
                    // SAME_PAGE bits more: still the same page; `*`: one bit too many
                    if let Some(Page::Hash(h)) = out.last_mut() {
                        *h ^= (1 << SAME_PAGE) - 1;
                    }
                }
                '*' => {
                    if let Some(Page::Hash(h)) = out.last_mut() {
                        *h ^= (1 << (SAME_PAGE + 1)) - 1;
                    }
                }
                c => {
                    // splitmix64: neighbours differ in about half of the bits
                    let mut z = u64::from(u32::from(c)).wrapping_mul(0x9e37_79b9_7f4a_7c15);
                    z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
                    z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
                    out.push(Page::Hash(z ^ (z >> 31)));
                }
            }
        }
        out
    }

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Case {
        what: String,
        a: String,
        b: String,
        verdict: Option<String>,
        matched: usize,
        /// `start 1:0 @1:1` – where, pages of a and b, page numbers.
        #[serde(default)]
        gaps: Vec<String>,
    }

    fn told(g: &Gap) -> String {
        let at = format!("{:?}", g.at).to_lowercase();
        format!("{at} {}:{} @{}:{}", g.a, g.b, g.page_a, g.page_b)
    }

    #[test]
    fn the_catalogue() {
        let cases: Vec<Case> =
            serde_json::from_str(include_str!("../../testdata/dup-align.cases.json")).unwrap();
        for c in &cases {
            let got = align(&book(&c.a), &book(&c.b));
            let verdict = got.verdict().map(|v| format!("{v:?}").to_lowercase());
            assert_eq!(verdict, c.verdict, "{}", c.what);
            assert_eq!(got.matched, c.matched, "{}", c.what);
            let gaps: Vec<String> = got.gaps.iter().map(told).collect();
            assert_eq!(gaps, c.gaps, "{}", c.what);
            // the other way round says the same
            let back = align(&book(&c.b), &book(&c.a));
            assert_eq!(back.verdict(), got.verdict(), "{} (turned)", c.what);
            assert_eq!(back.matched, got.matched, "{} (turned)", c.what);
        }
    }

    /// What may be deleted for good against the first book (design 020 E9).
    #[test]
    fn the_first_book_lacks_nothing() {
        let lacks_nothing = |a: &str, b: &str| align(&book(a), &book(b)).first_lacks_nothing();
        let whole = "abcdefghijklmnopqrstuvwx";
        assert!(lacks_nothing(whole, whole));
        assert!(
            lacks_nothing(whole, "abcdefghijkmnopqrstuvwx"),
            "the second one lacks a page"
        );
        assert!(
            !lacks_nothing("abcdefghijkmnopqrstuvwx", whole),
            "the first one does"
        );
        // a page of the scanner at an end is no loss, a chapter is
        assert!(lacks_nothing(whole, &format!("{whole}yz")));
        assert!(!lacks_nothing(whole, &format!("{whole}yzABC")));
        // the same volume, but not sure enough
        assert!(!lacks_nothing("abcdefghij", "abcdefgh"));
    }

    #[test]
    fn the_limits_are_where_they_should_be() {
        let of = |matched, len_a, len_b| {
            Alignment {
                len_a,
                len_b,
                matched,
                gaps: Vec::new(),
            }
            .verdict()
        };
        assert_eq!(of(80, 100, 100), Some(Verdict::Same));
        assert_eq!(of(79, 100, 100), Some(Verdict::Partial));
        assert_eq!(of(40, 50, 200), Some(Verdict::Contained));
        assert_eq!(of(39, 50, 200), Some(Verdict::Partial));
        assert_eq!(of(20, 50, 200), Some(Verdict::Partial));
        assert_eq!(of(19, 50, 200), Some(Verdict::Different));
        // too short to say anything; long enough, but too few matches
        assert_eq!(of(4, 4, 100), None);
        assert_eq!(of(4, 5, 5), Some(Verdict::Different));
        assert_eq!(of(5, 5, 5), Some(Verdict::Same));
        let sure = |matched| Alignment {
            len_a: 100,
            len_b: 90,
            matched,
            gaps: Vec::new(),
        };
        assert!(sure(90).sure());
        assert!(!sure(89).sure());
    }

    #[test]
    fn long_books_are_aligned_in_time() {
        let a: Vec<Page> = (0..2000u64)
            .map(|i| Page::Hash(i.wrapping_mul(0x9e37_79b9_7f4a_7c15)))
            .collect();
        let got = align(&a, &a[1..]);
        assert_eq!(got.matched, 1999);
        assert_eq!(got.gaps.len(), 1);
    }
}
