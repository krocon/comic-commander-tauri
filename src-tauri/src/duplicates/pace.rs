//! The time left in a phase of the duplicate search (design 018 E14) – pure, with the clock of
//! the caller: working time in milliseconds, pauses not counted.
//!
//! It is worked out in Rust, not in the frontend: a browser tab that joins a running search
//! ([`crate::jobs::Broadcast`]) knows neither when the phase began nor how fast it went – with
//! the number in the event every listener shows the same.
//!
//! **Work, not books.** The caller weighs what is really to be done (bytes to read) and leaves
//! out what the cache knows: ten thousand remembered books go by in a second and say nothing
//! about the ones that must be opened. **The last minutes, not the average**: the speed is
//! measured over [`WINDOW_MS`], so it follows a slower folder or a busy NAS. **Rather nothing
//! than a guess**: no number before [`MIN_SPAN_MS`] and [`MIN_ITEMS`], none when nothing moves.

use std::collections::VecDeque;

/// The speed is that of the last three minutes of work.
pub const WINDOW_MS: u64 = 180_000;
/// Measured for at least this long …
pub const MIN_SPAN_MS: u64 = 10_000;
/// … and over at least so many books that had to be read.
pub const MIN_ITEMS: usize = 5;
/// Samples lie at least so far apart (bounds the list: 180 for the window).
const SAMPLE_EVERY_MS: u64 = 1_000;

/// The speed of one phase.
#[derive(Debug, Clone)]
pub struct Pace {
    total: u64,
    done: u64,
    items: usize,
    started: u64,
    /// (working time, work done by then), oldest first; the first one is the start of the
    /// window.
    samples: VecDeque<(u64, u64)>,
}

impl Pace {
    /// A phase that begins at `now` with `total` work ahead.
    pub fn new(total: u64, now: u64) -> Self {
        Self {
            total,
            done: 0,
            items: 0,
            started: now,
            samples: VecDeque::from([(now, 0)]),
        }
    }

    /// One more item is done; `work` 0 = it cost nothing (from the cache).
    pub fn add(&mut self, work: u64, now: u64) {
        if work == 0 {
            return;
        }
        self.done = (self.done + work).min(self.total);
        self.items += 1;
        if self
            .samples
            .back()
            .is_none_or(|(at, _)| now.saturating_sub(*at) >= SAMPLE_EVERY_MS)
        {
            self.samples.push_back((now, self.done));
        }
        // keep one sample at or before the start of the window
        while self
            .samples
            .get(1)
            .is_some_and(|(at, _)| now.saturating_sub(*at) >= WINDOW_MS)
        {
            self.samples.pop_front();
        }
    }

    /// `work` that turned out not to be needed (a look into the cache settled it).
    pub fn spare(&mut self, work: u64) {
        self.total = self.total.saturating_sub(work).max(self.done);
    }

    /// Milliseconds left in this phase; `None` while that would be a guess.
    pub fn remaining(&self, now: u64) -> Option<u64> {
        if self.done >= self.total
            || self.items < MIN_ITEMS
            || now.saturating_sub(self.started) < MIN_SPAN_MS
        {
            return None;
        }
        let &(since, before) = self
            .samples
            .iter()
            .rev()
            .find(|(at, _)| now.saturating_sub(*at) >= WINDOW_MS)
            .or_else(|| self.samples.front())?;
        let work = self.done - before;
        let span = now.saturating_sub(since);
        if work == 0 || span == 0 {
            return None;
        }
        let left = u128::from(self.total - self.done) * u128::from(span) / u128::from(work);
        u64::try_from(left).ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_steady_pace_gives_the_time_left() {
        let mut p = Pace::new(100, 0);
        for i in 1..=20 {
            p.add(1, i * 1_000);
        }
        assert_eq!(p.remaining(20_000), Some(80_000));
        // waiting for a slow book: the estimate grows, it does not stand still
        assert!(p.remaining(25_000).unwrap() > 80_000);
    }

    #[test]
    fn too_little_measured_is_no_number() {
        let mut p = Pace::new(100, 5_000);
        assert_eq!(p.remaining(5_000), None);
        for i in 1..=4 {
            p.add(1, 5_000 + i * 5_000);
        }
        assert_eq!(p.remaining(25_000), None, "four books are too few");
        p.add(1, 26_000);
        assert!(p.remaining(26_000).is_some());
        // many books, but only for a moment
        let mut p = Pace::new(100, 0);
        for i in 0..50 {
            p.add(1, i * 10);
        }
        assert_eq!(p.remaining(9_999), None);
        assert!(p.remaining(10_000).is_some());
        // nothing to do, or everything done
        assert_eq!(Pace::new(0, 0).remaining(60_000), None);
        let mut p = Pace::new(5, 0);
        for i in 1..=5 {
            p.add(1, i * 5_000);
        }
        assert_eq!(p.remaining(30_000), None);
    }

    #[test]
    fn books_from_the_cache_promise_nothing() {
        // 10 000 remembered books in a second, then slow ones: 2 s each
        let mut p = Pace::new(100, 0);
        for i in 0..10_000u64 {
            p.add(0, i / 10);
        }
        assert_eq!(p.remaining(20_000), None, "nothing was read yet");
        for i in 1..=10 {
            p.add(1, 1_000 + i * 2_000);
        }
        let left = p.remaining(21_000).unwrap();
        // 90 books at 2 s (the first second went to the cache)
        assert!((180_000..=190_000).contains(&left), "{left}");
    }

    #[test]
    fn the_last_minutes_count_not_the_average() {
        let mut p = Pace::new(10_000, 0);
        let mut now = 0;
        // ten minutes at 10 books a second …
        for _ in 0..6_000 {
            now += 100;
            p.add(1, now);
        }
        assert_eq!(p.remaining(now), Some(400_000));
        // … then one every two seconds for the length of the window
        for _ in 0..(WINDOW_MS / 2_000 + 1) {
            now += 2_000;
            p.add(1, now);
        }
        let left = p.remaining(now).unwrap();
        let expected = (4_000 - WINDOW_MS / 2_000 - 1) * 2_000;
        let off = left.abs_diff(expected) as f64 / expected as f64;
        assert!(off < 0.05, "{left} instead of {expected}");
        assert!(p.samples.len() as u64 <= WINDOW_MS / SAMPLE_EVERY_MS + 2);
    }

    #[test]
    fn work_that_is_not_needed_shortens_the_rest() {
        let mut p = Pace::new(100, 0);
        for i in 1..=20 {
            p.add(1, i * 1_000);
        }
        p.spare(40);
        assert_eq!(p.remaining(20_000), Some(40_000));
        p.spare(1_000);
        assert_eq!(p.remaining(20_000), None, "nothing is left");
    }

    #[test]
    fn nothing_moves_no_number() {
        let mut p = Pace::new(100, 0);
        for i in 1..=10 {
            p.add(1, i * 1_000);
        }
        // the window holds no finished book any more
        assert_eq!(p.remaining(10_000 + WINDOW_MS), None);
        // more work than announced never overflows
        p.add(1_000, 11_000);
        assert_eq!(p.remaining(12_000), None);
    }
}
