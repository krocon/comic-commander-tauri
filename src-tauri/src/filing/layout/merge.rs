//! Folders of one series (design 023 E6, E7): which of them go into which one. Names that say
//! the same ([`name::series_key`]) are certain; names that only look alike ([`name::is_near`])
//! are suggestions – nobody but the user knows whether `Atlantic` is `Atlantis`.

use super::regroup::Regrouped;
use super::*;
use crate::categories::fnv64;
use std::cmp::Reverse;

/// Folders that share a mark are compared with each other, at most so many.
const MAX_ALIKE: usize = 100;
/// Small words behind an `a`, `o`, `u`: `Zorro der Rächer` has lost no letter, `Ko nigliches` has.
const SMALL_WORDS: &[&str] = &[
    "am", "and", "at", "auf", "aus", "bei", "for", "für", "gegen", "im", "in", "mit", "of", "on",
    "to", "und", "vom", "von", "vs", "zu", "zum", "zur",
];

/// The folder of a series whose books belong into another one.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Same {
    /// Folders below the category.
    pub from: Vec<String>,
    pub to: Vec<String>,
    /// Books that go: in `from` and below.
    pub books: usize,
    /// `false`: only a suggestion.
    pub sure: bool,
}

/// Words of one small letter; any other one was cut off (`Al s Baby`, `Ardale n`).
const LETTERS: &[&str] = &["a", "e", "o", "y", "à"];

struct Shelf<'n> {
    path: Vec<String>,
    books: usize,
    node: &'n Node<'n>,
}

/// The volumes in a folder and below.
fn volumes(node: &Node<'_>, out: &mut HashSet<String>) {
    out.extend(node.names.iter().filter_map(|n| name::parse(n).number));
    for inner in node.children.values() {
        volumes(inner, out);
    }
}

impl Shelf<'_> {
    /// The names are the same but for a blank. With the same volumes in both, these may be two
    /// series: `Miracleman` is not `Miracle Man`. A blank that was lost (`OnkelDagobert`) or came
    /// in between (`Al s Baby`) makes no other name.
    fn may_be_another(&self, best: &Shelf<'_>) -> bool {
        let (a, b) = (self.name(), best.name());
        name::key(a) != name::key(b) && ![a, b].iter().any(|n| is_damaged(n) || is_glued(n))
    }

    fn name(&self) -> &str {
        self.path.last().map_or("", String::as_str)
    }

    /// The smallest one stays: written without lost letters, in more words, with more books.
    fn rank(&self) -> (bool, Reverse<usize>, Reverse<usize>, &[String]) {
        let name = self.name();
        // `Dr.Strange.Classic`: dots for blanks are no better than none at all
        let words = if name.contains('.') && !name.contains(' ') {
            0
        } else {
            name::words(name).len()
        };
        (
            is_damaged(name),
            Reverse(words),
            Reverse(self.books),
            &self.path,
        )
    }

    /// As above for two names that are not the same: one word more says nothing.
    fn rank_near(&self) -> (bool, Reverse<usize>, &[String]) {
        (is_damaged(self.name()), Reverse(self.books), &self.path)
    }
}

/// A capital inside a word: `OnkelDagobert`, `BodyBags`.
fn is_glued(name: &str) -> bool {
    let letters: Vec<char> = name.nfc().collect();
    letters
        .windows(2)
        .any(|w| w[0].is_lowercase() && w[1].is_uppercase())
}

/// The name shows that letters were lost on the way: `R%e4cher`, `Ko nigliches`, `X- Men`.
fn is_damaged(name: &str) -> bool {
    if name.contains('%') && !name.contains("% ") || name::unescape(name) != name {
        return true;
    }
    let words: Vec<&str> = name.split_whitespace().collect();
    let cut_off = |w: &&str| {
        let mut letters = w.chars();
        letters.next().is_some_and(char::is_lowercase)
            && letters.next().is_none()
            && !LETTERS.contains(w)
    };
    if words.iter().any(cut_off) {
        return true;
    }
    words.windows(2).any(|w| {
        let small = w[1].to_lowercase();
        let lower = w[1].chars().all(char::is_lowercase);
        (w[0].len() > 1 && w[0].ends_with('-'))
            || lower
                && w[0].ends_with(['a', 'o', 'u', 'A', 'O', 'U'])
                && !ARTICLES.contains(&small.as_str())
                && !SMALL_WORDS.contains(&small.as_str())
    })
}

impl Layout {
    /// The folders of series whose books belong into another folder, sorted by path. Within one
    /// branch only: another language has the same series.
    pub fn same_series(&self, places: &[Place<'_>]) -> Vec<Same> {
        let mut root = Node::default();
        for p in places {
            root.add(p);
        }
        let mut out = Vec::new();
        for b in &self.branches {
            let mut found = Vec::new();
            let mut rest = Regrouped::default();
            if b.folder.is_empty() {
                b.series_folders(&[], &root, &mut found, &mut rest);
            } else if let Some(node) = root.children.get(b.folder.as_str()) {
                let top = std::slice::from_ref(&b.folder);
                b.series_folders(top, node, &mut found, &mut rest);
            }
            let shelves = found.into_iter().map(|(path, node)| Shelf {
                path,
                books: node.total,
                node,
            });
            b.same_series(shelves.collect(), &mut out);
        }
        out.sort_by(|a, b| a.from.cmp(&b.from));
        out
    }
}

impl Branch {
    fn same_series(&self, shelves: Vec<Shelf<'_>>, out: &mut Vec<Same>) {
        let mut by_key: BTreeMap<String, Vec<Shelf<'_>>> = BTreeMap::new();
        for s in shelves {
            // the folders of single volumes: their books are loose
            if !self.volumes.contains(&s.path.join("/")) {
                by_key
                    .entry(name::series_key(s.name()))
                    .or_default()
                    .push(s);
            }
        }
        // one per series, with all of its books
        let mut stay = Vec::with_capacity(by_key.len());
        for (key, mut all) in by_key {
            // `10` and `010`: numbers say too little
            if !key.chars().any(char::is_alphabetic) {
                continue;
            }
            all.sort_by(|a, b| a.rank().cmp(&b.rank()));
            let mut all = all.into_iter();
            let Some(mut best) = all.next() else { continue };
            let mut there = HashSet::new();
            if all.len() > 0 {
                volumes(best.node, &mut there);
            }
            for s in all {
                let mut own = HashSet::new();
                volumes(s.node, &mut own);
                let sure = own.is_disjoint(&there) || !s.may_be_another(&best);
                if sure {
                    best.books += s.books;
                    there.extend(own);
                }
                out.push(Same {
                    from: s.path,
                    to: best.path.clone(),
                    books: s.books,
                    sure,
                });
            }
            stay.push(best);
        }
        suggest(&stay, out);
    }
}

fn suggest(all: &[Shelf<'_>], out: &mut Vec<Same>) {
    let mut marked: HashMap<u64, Vec<usize>> = HashMap::new();
    for (i, s) in all.iter().enumerate() {
        for mark in name::near_marks(s.name()) {
            marked.entry(fnv64(mark.as_bytes())).or_default().push(i);
        }
    }
    let mut pairs: BTreeSet<(usize, usize)> = BTreeSet::new();
    for alike in marked
        .values()
        .filter(|v| (2..=MAX_ALIKE).contains(&v.len()))
    {
        for (n, &a) in alike.iter().enumerate() {
            pairs.extend(alike[n + 1..].iter().map(|&b| (a.min(b), a.max(b))));
        }
    }
    let mut near: Vec<(&Shelf<'_>, &Shelf<'_>)> = pairs
        .into_iter()
        .map(|(a, b)| (&all[a], &all[b]))
        .filter(|(a, b)| name::is_near(a.name(), b.name()))
        .map(|(a, b)| {
            if a.rank_near() <= b.rank_near() {
                (b, a)
            } else {
                (a, b)
            }
        })
        .collect();
    // the best places first; a folder goes once, and one that takes others stays
    near.sort_by(|a, b| (a.1.rank_near(), &a.0.path).cmp(&(b.1.rank_near(), &b.0.path)));
    let (mut going, mut taking) = (HashSet::new(), HashSet::new());
    for (from, to) in near {
        if going.contains(&from.path) || going.contains(&to.path) || taking.contains(&from.path) {
            continue;
        }
        going.insert(&from.path);
        taking.insert(&to.path);
        out.push(Same {
            from: from.path.clone(),
            to: to.path.clone(),
            books: from.books,
            sure: false,
        });
    }
}

#[cfg(test)]
#[path = "merge_tests.rs"]
mod tests;
