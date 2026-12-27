//! Stage 2 of the search, reading: how deep must a book be opened? (design 018, addendum 6b)
//!
//! Two books are only similar when their title pages are, and nearly every book of a library has
//! a title page of its own. So, in three rounds:
//! 1. what the cache or the **cover** the app made already says about the title page – without
//!    either: number of pages and title page, read from the book;
//! 2. a book known by its cover only is opened when another one looks like it, shares a name key
//!    or has the same bytes – whatever ends up in a group was read from the book itself;
//! 3. pages 2–4 are read where the title page, its shape and the number of pages fit another
//!    book. The rest cannot be similar to anything ([`fingerprint::distance`]).
//!
//! What a cover cannot tell: it is not always the first page (`cover::choose` prefers `cover.jpg`).
//! Two editions that share neither the names of their pages nor their own name are then missed –
//! never matched by mistake.

use super::fingerprint::GUESS_BITS;
use super::*;

type Known = HashMap<usize, Result<Outcome, FsErrorCode>>;

pub(super) struct Reader<'a> {
    pub books: &'a [BookEntry],
    pub units: &'a [Unit],
    pub options: &'a DupOptions,
    pub cache: &'a Mutex<DupCache>,
    pub covers: Covers<'a>,
    pub control: &'a Control,
    pub progress: &'a Progress<'a>,
    /// Never in one group by their first pages.
    pub apart: &'a (dyn Fn(&Unit, &Unit) -> bool + Sync),
    /// Other units have the same bytes.
    pub twins: &'a (dyn Fn(usize) -> bool + Sync),
}

/// What is known about the units afterwards. A unit in neither `known` nor `left` has a cover
/// like no other book.
#[derive(Default)]
pub(super) struct Read {
    pub known: Known,
    /// Cut off by a cancel: something about them is not known yet.
    pub left: HashSet<usize>,
    pub cached: HashSet<usize>,
    pub opened: HashSet<usize>,
}

enum Look {
    /// `true`: from the cache.
    Known(Result<Outcome, FsErrorCode>, bool),
    /// The hash of the cover.
    Guess(u64),
}

/// A unit and how deep it must be read.
type Needs = HashMap<usize, Depth>;

fn need(needs: &mut Needs, u: usize, depth: Depth) {
    let slot = needs.entry(u).or_insert(depth);
    *slot = (*slot).max(depth);
}

impl Reader<'_> {
    fn path(&self, u: usize) -> &str {
        &self.books[self.units[u].primary].path
    }

    /// `stopped`: nothing is read any more.
    pub fn run(&self, list: &[usize], stopped: bool) -> Read {
        let mut out = Read::default();
        if stopped {
            out.left.extend(list);
            return out;
        }
        let all = list.len();
        let title = |u: usize| {
            fingerprint_known(
                self.path(u),
                self.units[u].key.as_ref(),
                Depth::Title,
                self.cache,
            )
        };
        let work = list.iter().filter(|&&u| title(u).is_none()).count() as u64;
        self.progress.begin(DupPhase::Fingerprinting, all, work);
        let first: Vec<(usize, Depth)> = list.iter().map(|&u| (u, Depth::Title)).collect();
        let mut guesses: HashMap<usize, u64> = HashMap::new();
        self.round(
            &first,
            0,
            all,
            &mut out,
            |u, depth| {
                if title(u).is_none()
                    && let Some(hash) = (self.covers)(Path::new(self.path(u)))
                        .and_then(|cover| fingerprint::guess(&cover))
                {
                    return Look::Guess(hash);
                }
                self.open(u, depth)
            },
            &mut guesses,
        );

        if self.control.cancelled() {
            // whom else they look like is not known: nothing more is worked out, nothing suggested
            let open = |u: &usize| match out.known.get(u) {
                Some(Ok(Outcome::Fp(fp))) => !fp.complete(),
                known => known.is_none(),
            };
            let left: Vec<usize> = list.iter().copied().filter(|u| open(u)).collect();
            out.left.extend(left);
            return out;
        }
        let needs = self.partners(list, &out.known, &guesses);
        let mut behind = all;
        behind += self.again(needs, behind, &mut out);
        let needs = self.pages_that_count(list, &out.known);
        self.again(needs, behind, &mut out);
        out
    }

    fn open(&self, u: usize, depth: Depth) -> Look {
        let key = self.units[u].key.as_ref();
        let (read, cached) = fingerprint_cached(self.path(u), key, depth, self.cache, self.control);
        Look::Known(read, cached)
    }

    /// Opens what `needs` says; how many that were.
    fn again(&self, needs: Needs, behind: usize, out: &mut Read) -> usize {
        let mut jobs: Vec<(usize, Depth)> = needs.into_iter().collect();
        if jobs.is_empty() {
            return 0;
        }
        // in the order of the books – neighbours on the disk
        jobs.sort_unstable();
        let total = behind + jobs.len();
        self.progress
            .go_on(DupPhase::Fingerprinting, behind, total, jobs.len() as u64);
        self.round(
            &jobs,
            behind,
            total,
            out,
            |u, depth| self.open(u, depth),
            &mut HashMap::new(),
        );
        jobs.len()
    }

    fn round(
        &self,
        jobs: &[(usize, Depth)],
        behind: usize,
        total: usize,
        out: &mut Read,
        look: impl Fn(usize, Depth) -> Look + Sync,
        guesses: &mut HashMap<usize, u64>,
    ) {
        let results = parallel_map(
            jobs,
            self.control,
            |&(u, depth)| look(u, depth),
            &mut |done, finished| {
                let current = finished.map(|(i, look)| {
                    self.progress
                        .worked(u64::from(!matches!(look, Look::Known(_, true))));
                    self.books[self.units[jobs[i].0].primary].rel_path.as_str()
                });
                let done = behind + done;
                self.progress
                    .send(DupPhase::Fingerprinting, done, total, current, false);
            },
        );
        let stopped = self.control.cancelled();
        for (&(u, _), result) in jobs.iter().zip(results) {
            match result {
                Some(Look::Guess(hash)) => {
                    out.cached.insert(u);
                    guesses.insert(u, hash);
                }
                // cut short by the cancel: that says nothing about the book
                Some(Look::Known(Err(_), false)) | None if stopped => {
                    out.left.insert(u);
                }
                Some(Look::Known(read, cached)) => {
                    if cached {
                        out.cached.insert(u);
                    } else {
                        out.opened.insert(u);
                    }
                    out.known.insert(u, read);
                }
                None => {
                    out.left.insert(u);
                }
            }
        }
    }

    /// The title pages that are known, in the order of `list`.
    fn hashes(list: &[usize], hash: impl Fn(usize) -> Option<u64>) -> (Vec<usize>, Vec<u64>) {
        list.iter().filter_map(|&u| Some((u, hash(u)?))).unzip()
    }

    /// Round 2: the books known by their cover that must be opened.
    fn partners(&self, list: &[usize], known: &Known, guesses: &HashMap<usize, u64>) -> Needs {
        let mut needs = Needs::new();
        if guesses.is_empty() {
            return needs;
        }
        let guessed = |u: usize| guesses.contains_key(&u);
        for &u in list.iter().filter(|&&u| guessed(u) && (self.twins)(u)) {
            need(&mut needs, u, Depth::Title);
        }
        // the candidates of the later stages by their names: what they show comes from the book
        let mut by_key: HashMap<String, Vec<usize>> = HashMap::new();
        for &u in list {
            let book = &self.books[self.units[u].primary];
            let mut keys = Vec::new();
            if self.options.scan {
                keys.extend(loose_keys(book).into_iter().map(|k| format!("scan\n{k}")));
            }
            if self.options.name {
                keys.extend(name_key::name_key(&book.name).map(|k| format!("name\n{k}")));
            }
            for key in keys {
                by_key.entry(key).or_default().push(u);
            }
        }
        for units in by_key.values().filter(|v| v.len() > 1) {
            for &u in units.iter().filter(|&&u| guessed(u)) {
                need(&mut needs, u, Depth::Title);
            }
        }
        let similar = self
            .options
            .similar
            .then(|| self.options.threshold() + GUESS_BITS);
        let scan = self
            .options
            .scan
            .then_some(candidates::TITLE_BITS + GUESS_BITS);
        let (units, hashes) = Self::hashes(list, |u| match known.get(&u) {
            Some(Ok(Outcome::Fp(fp))) => fp.hashes.first().copied(),
            Some(_) => None,
            None => guesses.get(&u).copied(),
        });
        phash::near(&hashes, similar.max(scan).unwrap_or(0), &mut |i, near| {
            for &(j, d) in near {
                let depth = if similar.is_some_and(|most| d <= most) {
                    Depth::All
                } else {
                    Depth::Title
                };
                for u in [units[i], units[j]] {
                    if guessed(u) {
                        need(&mut needs, u, depth);
                    }
                }
            }
        });
        needs
    }

    /// Round 3: the books whose pages 2–4 decide.
    fn pages_that_count(&self, list: &[usize], known: &Known) -> Needs {
        let mut needs = Needs::new();
        let fp = |u: usize| match known.get(&u) {
            Some(Ok(Outcome::Fp(fp))) => Some(fp),
            _ => None,
        };
        if !self.options.similar || list.iter().all(|&u| fp(u).is_none_or(Fp::complete)) {
            return needs;
        }
        let (units, hashes) = Self::hashes(list, |u| fp(u)?.hashes.first().copied());
        phash::near(&hashes, self.options.threshold(), &mut |i, near| {
            for &(j, _) in near {
                let (a, b) = (units[i], units[j]);
                let (Some(x), Some(y)) = (fp(a), fp(b)) else {
                    continue;
                };
                let open = |u: usize, f: &Fp| !f.complete() && !needs.contains_key(&u);
                if !(open(a, x) || open(b, y))
                    || !fingerprint::may_be_similar(x, y)
                    || (self.apart)(&self.units[a], &self.units[b])
                {
                    continue;
                }
                for (u, f) in [(a, x), (b, y)] {
                    if !f.complete() {
                        need(&mut needs, u, Depth::All);
                    }
                }
            }
        });
        needs
    }
}
