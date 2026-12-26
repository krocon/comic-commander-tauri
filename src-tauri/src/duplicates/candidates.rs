//! Which books are worth reading whole (design 018 A.1) – pure. Generous: a candidate only
//! costs time, the comparison of all pages decides. Two books are candidates when their title
//! pages look alike or a loose key ([`super::name_key::loose_key`], ComicInfo) is the same.

use super::phash;
use std::collections::HashMap;

/// Title pages of other books differ in ≥ 14 bits (measured), the same volume in 0–4.
pub const TITLE_BITS: u32 = 10;
/// Partners of one book: a logo as title page must not make every book a candidate of every
/// other (E4).
pub const MAX_PARTNERS: usize = 32;

/// What is known about a book before it is read whole.
#[derive(Debug, Clone, Default)]
pub struct Hint {
    /// pHash of the title page, unless it is flat or could not be read.
    pub title: Option<u64>,
    pub keys: Vec<String>,
}

/// The pairs `(i, j)`, `i < j`, sorted: by key first, then by the title page (the nearest
/// first), at most [`MAX_PARTNERS`] per book. `apart`: never a pair.
pub fn pairs(hints: &[Hint], apart: &dyn Fn(usize, usize) -> bool) -> Vec<(usize, usize)> {
    let mut partners = vec![0usize; hints.len()];
    let mut out: std::collections::BTreeSet<(usize, usize)> = std::collections::BTreeSet::new();
    let mut take = |i: usize, j: usize, partners: &mut Vec<usize>| {
        let pair = (i.min(j), i.max(j));
        if i != j
            && partners[i] < MAX_PARTNERS
            && partners[j] < MAX_PARTNERS
            && !out.contains(&pair)
            && !apart(pair.0, pair.1)
        {
            partners[i] += 1;
            partners[j] += 1;
            out.insert(pair);
        }
    };
    let mut by_key: HashMap<&str, Vec<usize>> = HashMap::new();
    let mut order: Vec<&str> = Vec::new();
    for (i, h) in hints.iter().enumerate() {
        for k in &h.keys {
            by_key
                .entry(k)
                .or_insert_with(|| {
                    order.push(k);
                    Vec::new()
                })
                .push(i);
        }
    }
    for key in order {
        let list = &by_key[key];
        for (n, &i) in list.iter().enumerate() {
            for &j in &list[n + 1..] {
                if partners[i] >= MAX_PARTNERS {
                    break;
                }
                take(i, j, &mut partners);
            }
        }
    }
    let titled: Vec<(usize, u64)> = hints
        .iter()
        .enumerate()
        .filter_map(|(i, h)| h.title.map(|t| (i, t)))
        .collect();
    let keys: Vec<u64> = titled.iter().map(|t| t.1).collect();
    phash::near(&keys, TITLE_BITS, &mut |n, near| {
        for &(m, _) in near {
            take(titled[n].0, titled[m].0, &mut partners);
        }
    });
    out.into_iter().collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hint(title: Option<u64>, keys: &[&str]) -> Hint {
        Hint {
            title,
            keys: keys.iter().map(|k| (*k).to_owned()).collect(),
        }
    }

    #[test]
    fn title_or_key_make_a_pair() {
        let hints = [
            hint(Some(0), &["a 1"]),
            hint(Some((1 << TITLE_BITS) - 1), &[]),
            hint(Some((1 << (TITLE_BITS + 1)) - 1), &[]),
            hint(None, &["a 1", "x"]),
            hint(None, &["x"]),
            hint(None, &[]),
        ];
        let got = pairs(&hints, &|_, _| false);
        assert_eq!(got, [(0, 1), (0, 3), (1, 2), (3, 4)]);
        assert_eq!(pairs(&hints, &|a, b| (a, b) == (0, 3)).len(), 3);
        assert!(pairs(&[], &|_, _| false).is_empty());
    }

    #[test]
    fn a_logo_as_title_page_does_not_explode() {
        let hints: Vec<Hint> = (0..2000).map(|_| hint(Some(7), &["same"])).collect();
        let got = pairs(&hints, &|_, _| false);
        let mut count = vec![0; hints.len()];
        for (a, b) in got {
            count[a] += 1;
            count[b] += 1;
        }
        assert!(count.iter().all(|&n| n <= MAX_PARTNERS && n > 0));
    }
}
