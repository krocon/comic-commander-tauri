//! Which books of a library a few new ones must be compared with (design 020 E8) – pure.
//!
//! An import does not search the whole library for duplicates: of 100 000 books only those can
//! be the same as a new one that have its size, its name or a title page like it. Generous, as
//! [`super::candidates`]: a partner too many costs time, the search decides.

use super::candidates::TITLE_BITS;
use super::fingerprint::GUESS_BITS;
use super::{loose_keys, name_key};
use crate::model::BookEntry;
use std::collections::{BTreeSet, HashMap};

/// Partners of one new book by its title page – a logo must not bring in half the library.
pub const MAX_BY_TITLE: usize = 32;
/// … and by its name: `Batman 1` of ten series.
pub const MAX_BY_NAME: usize = 64;

/// The places in `library` of the books that may be the same as one of `new`. `titles`: the
/// pHash of the title page of each new book; `known`: that of a book of the library, as far as
/// it is known without opening it.
pub fn partners(
    new: &[BookEntry],
    titles: &[Option<u64>],
    library: &[BookEntry],
    known: &dyn Fn(usize) -> Option<u64>,
) -> Vec<usize> {
    let mut out: BTreeSet<usize> = BTreeSet::new();
    let mut by_size: HashMap<u64, Vec<usize>> = HashMap::new();
    let mut by_key: HashMap<String, Vec<usize>> = HashMap::new();
    let keys_of = |b: &BookEntry| -> Vec<String> {
        let mut keys = loose_keys(b);
        keys.extend(name_key::name_key(&b.name).map(|k| format!("name\n{k}")));
        keys
    };
    for (n, book) in new.iter().enumerate() {
        by_size.entry(book.size).or_default().push(n);
        for key in keys_of(book) {
            by_key.entry(key).or_default().push(n);
        }
    }
    let mut named = vec![0usize; new.len()];
    let mut looks: Vec<Vec<(u32, usize)>> = vec![Vec::new(); new.len()];
    let any_title = titles.iter().any(Option::is_some);
    for (i, book) in library.iter().enumerate() {
        if by_size.contains_key(&book.size) {
            out.insert(i);
        }
        for key in keys_of(book) {
            for &n in by_key.get(&key).into_iter().flatten() {
                if named[n] < MAX_BY_NAME && out.insert(i) {
                    named[n] += 1;
                }
            }
        }
        let Some(title) = any_title.then(|| known(i)).flatten() else {
            continue;
        };
        for (n, new_title) in titles.iter().enumerate() {
            let Some(t) = new_title else { continue };
            let bits = (t ^ title).count_ones();
            if bits <= TITLE_BITS + GUESS_BITS {
                looks[n].push((bits, i));
            }
        }
    }
    for mut near in looks {
        near.sort_unstable();
        out.extend(near.into_iter().take(MAX_BY_TITLE).map(|(_, i)| i));
    }
    out.into_iter().collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::BookFormat;

    fn book(name: &str, size: u64) -> BookEntry {
        BookEntry {
            id: name.to_owned(),
            path: format!("/lib/{name}"),
            rel_path: name.to_owned(),
            name: name.to_owned(),
            format: BookFormat::Cbz,
            size,
            modified_ms: Some(1),
            meta: None,
        }
    }

    #[test]
    fn size_name_and_title_page_bring_a_partner_in() {
        let new = [book("Asterix 01 (Neu).cbz", 10), book("Bessy 5.cbz", 20)];
        let library = [
            book("Ganz anders.cbr", 10),
            book("Asterix_1.cbr", 11),
            book("Asterix 02.cbz", 12),
            book("Saga.cbz", 13),
            book("Hellboy.cbz", 14),
        ];
        let known = |i: usize| (i >= 3).then_some(if i == 3 { 0b111 } else { u64::MAX });
        let found = partners(&new, &[None, Some(0)], &library, &known);
        assert_eq!(found, [0, 1, 3]);
        assert_eq!(partners(&new, &[None, None], &library, &known), [0, 1]);
        assert!(partners(&[], &[], &library, &known).is_empty());
    }

    #[test]
    fn a_title_page_of_many_books_brings_in_the_nearest_only() {
        let new = [book("Neu.cbz", 1)];
        let library: Vec<BookEntry> = (0..100)
            .map(|i| book(&format!("{i:03} x{i}.cbz"), 1000 + i))
            .collect();
        // the last ones are the nearest
        let known = |i: usize| Some(if i >= 90 { 0 } else { 0b11 });
        let found = partners(&new, &[Some(0)], &library, &known);
        assert_eq!(found.len(), MAX_BY_TITLE);
        assert!((90..100).all(|i| found.contains(&i)));
    }
}
