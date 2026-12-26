//! Putting the stages together (design 010 E5, design 018 A.4) – pure: which books form one
//! group, from "the same first pages" (look clusters) and "the same volume" (all pages
//! compared). Books are numbers here; books with the same bytes are represented by one of them.
//!
//! A group never holds two books that were compared as a whole and are not the same volume –
//! unless they begin alike: then stage 2 put them together, and the verdict is shown with them.

use super::align::{self, Alignment, Verdict};
use super::pages::PageSeq;
use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;

/// Two books compared page by page.
#[derive(Debug, Clone, PartialEq)]
pub struct Judged {
    pub verdict: Verdict,
    /// `a` is the book with the smaller number.
    pub alignment: Alignment,
}

type Memo = HashMap<(usize, usize), Option<Rc<Judged>>>;

/// Compares books on demand, every pair once.
pub struct Judge<'a> {
    seqs: &'a HashMap<usize, PageSeq>,
    /// ComicInfo names other volumes: never the same, whatever the pages say (010 E7).
    vetoed: &'a dyn Fn(usize, usize) -> bool,
    /// The names differ only in a number (010 review #1): asks for more agreement (018 E3).
    other_volume: &'a dyn Fn(usize, usize) -> bool,
    memo: RefCell<Memo>,
}

impl<'a> Judge<'a> {
    pub fn new(
        seqs: &'a HashMap<usize, PageSeq>,
        vetoed: &'a dyn Fn(usize, usize) -> bool,
        other_volume: &'a dyn Fn(usize, usize) -> bool,
    ) -> Self {
        Self {
            seqs,
            vetoed,
            other_volume,
            memo: RefCell::new(HashMap::new()),
        }
    }

    /// `None`: not both were read whole, or one has too few pages.
    pub fn of(&self, x: usize, y: usize) -> Option<Rc<Judged>> {
        let (a, b) = (x.min(y), x.max(y));
        if a == b {
            return None;
        }
        if let Some(known) = self.memo.borrow().get(&(a, b)) {
            return known.clone();
        }
        let judged = self.compare(a, b).map(Rc::new);
        self.memo.borrow_mut().insert((a, b), judged.clone());
        judged
    }

    fn compare(&self, a: usize, b: usize) -> Option<Judged> {
        let alignment = align::align(&self.seqs.get(&a)?.pages, &self.seqs.get(&b)?.pages);
        let verdict = verdict_of(
            &alignment,
            || (self.vetoed)(a, b),
            || (self.other_volume)(a, b),
        )?;
        Some(Judged { verdict, alignment })
    }

    pub fn verdict(&self, x: usize, y: usize) -> Option<Verdict> {
        self.of(x, y).map(|j| j.verdict)
    }
}

/// The verdict with the vetoes (design 018 E3) – the search and the job that removes copies
/// ask the same question.
pub fn verdict_of(
    alignment: &Alignment,
    vetoed: impl FnOnce() -> bool,
    other_volume: impl FnOnce() -> bool,
) -> Option<Verdict> {
    let verdict = alignment.verdict()?;
    Some(if verdict == Verdict::Different || vetoed() {
        Verdict::Different
    } else if verdict == Verdict::Same && !alignment.sure() && other_volume() {
        Verdict::Partial
    } else {
        verdict
    })
}

/// Books of a group that came together by their pages, at most: beyond that something is odd
/// and stage 3 is left out.
const MAX_MERGED: usize = 200;

/// Joins books: `same` pairs are the same volume (the surest first), each of `looks` begins
/// alike (its centre first). `apart`: never in one group unless their pages say otherwise.
/// Returns the groups of ≥ 2.
pub fn merge(
    same: &[(usize, usize)],
    looks: &[Vec<(usize, u32)>],
    judge: &Judge<'_>,
    apart: &dyn Fn(usize, usize) -> bool,
) -> Vec<Vec<usize>> {
    let mut look_of: HashMap<usize, usize> = HashMap::new();
    for (n, look) in looks.iter().enumerate() {
        for (u, _) in look {
            look_of.insert(*u, n);
        }
    }
    let alike = |x: usize, y: usize| look_of.get(&x).is_some_and(|l| look_of.get(&y) == Some(l));
    let fits = |x: usize, y: usize| match judge.verdict(x, y) {
        Some(Verdict::Same) => true,
        Some(_) => alike(x, y) && !apart(x, y),
        None => !apart(x, y),
    };
    let mut groups: Vec<Vec<usize>> = Vec::new();
    let mut group_of: HashMap<usize, usize> = HashMap::new();
    let mut join = |x: usize, y: usize, most: usize| {
        let mut slot = |u: usize, groups: &mut Vec<Vec<usize>>| {
            *group_of.entry(u).or_insert_with(|| {
                groups.push(vec![u]);
                groups.len() - 1
            })
        };
        let (a, b) = (slot(x, &mut groups), slot(y, &mut groups));
        if a == b
            || groups[a].len() + groups[b].len() > most
            || !groups[a]
                .iter()
                .all(|&p| groups[b].iter().all(|&q| fits(p, q)))
        {
            return;
        }
        let moved = std::mem::take(&mut groups[b]);
        for &u in &moved {
            group_of.insert(u, a);
        }
        groups[a].extend(moved);
    };
    for &(x, y) in same {
        join(x, y, MAX_MERGED);
    }
    for look in looks {
        for &(u, _) in &look[1..] {
            join(look[0].0, u, usize::MAX);
        }
    }
    groups.retain(|g| g.len() > 1);
    groups
}

#[cfg(test)]
// ranges of pages, not arrays of numbers
#[allow(clippy::single_range_in_vec_init)]
mod tests {
    use super::super::align::Page;
    use super::*;

    /// Page `n` of the world: far from all others.
    fn page(n: u64) -> Page {
        let mut z = (n + 1).wrapping_mul(0x9e37_79b9_7f4a_7c15);
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        Page::Hash(z ^ (z >> 31))
    }

    fn seqs(books: &[&[std::ops::Range<u64>]]) -> HashMap<usize, PageSeq> {
        books
            .iter()
            .enumerate()
            .map(|(i, ranges)| {
                let pages = ranges.iter().flat_map(|r| r.clone().map(page)).collect();
                (
                    i,
                    PageSeq {
                        pages,
                        width: 1,
                        height: 1,
                    },
                )
            })
            .collect()
    }

    fn never(_: usize, _: usize) -> bool {
        false
    }

    #[test]
    fn a_veto_wins_and_other_volumes_need_more() {
        // 20 pages each; 17 the same: 0.85
        let s = seqs(&[&[0..20], &[0..17, 50..53]]);
        assert_eq!(
            Judge::new(&s, &never, &never).verdict(1, 0),
            Some(Verdict::Same)
        );
        let yes = |_: usize, _: usize| true;
        assert_eq!(
            Judge::new(&s, &yes, &never).verdict(0, 1),
            Some(Verdict::Different)
        );
        assert_eq!(
            Judge::new(&s, &never, &yes).verdict(0, 1),
            Some(Verdict::Partial)
        );
        // 18 of 20: sure enough against the names
        let s = seqs(&[&[0..20], &[0..18, 50..52]]);
        assert_eq!(
            Judge::new(&s, &never, &yes).verdict(0, 1),
            Some(Verdict::Same)
        );
        assert_eq!(Judge::new(&s, &never, &never).verdict(0, 7), None);
    }

    #[test]
    fn a_group_is_one_volume_all_around() {
        // 0 ~ 1 ~ 2, but 0 and 2 are not the same any more
        let s = seqs(&[&[0..20], &[3..23], &[6..26]]);
        let judge = Judge::new(&s, &never, &never);
        assert_eq!(judge.verdict(0, 1), Some(Verdict::Same));
        assert_eq!(judge.verdict(1, 2), Some(Verdict::Same));
        assert_eq!(judge.verdict(0, 2), Some(Verdict::Partial));
        assert_eq!(merge(&[(0, 1), (1, 2)], &[], &judge, &never), [vec![0, 1]]);
    }

    #[test]
    fn looks_and_volumes_come_together() {
        // 0 and 1 begin alike (1 was not read whole); 0 and 2 are the same volume
        let mut s = seqs(&[&[0..20], &[0..20], &[1..20]]);
        s.remove(&1);
        let judge = Judge::new(&s, &never, &never);
        let looks = [vec![(0, 0), (1, 3)]];
        assert_eq!(merge(&[(0, 2)], &looks, &judge, &never), [vec![0, 2, 1]]);
        // the names of 1 and 2 are other volumes: nobody compared them
        let apart = |x: usize, y: usize| (x.min(y), x.max(y)) == (1, 2);
        assert_eq!(merge(&[(0, 2)], &looks, &judge, &apart), [vec![0, 2]]);
        // begins alike, goes on differently: stays with its look, but takes nobody in
        let s = seqs(&[&[0..4, 100..120], &[0..4, 200..220], &[200..220]]);
        let judge = Judge::new(&s, &never, &never);
        assert_eq!(judge.verdict(0, 1), Some(Verdict::Different));
        assert_eq!(merge(&[], &looks, &judge, &never), [vec![0, 1]]);
        assert_eq!(merge(&[(1, 2)], &looks, &judge, &never), [vec![1, 2]]);
    }
}
