//! The order a library already has, and where a new book belongs in it (design 021 E3–E6) –
//! pure: it only sees the folders and names of the listed books.
//!
//! Learned, not fixed:
//! - the **branches**: one order for the whole category, or one per top folder (`_deu`, `_eng`);
//! - the **shape** of each: `a/ab/Series`, `a/Series`, `Series` or all books side by side;
//! - which letter folder a name goes to, and which first words do not count (`Die`, `Der`);
//! - whether magazines lie in one folder per year;
//! - the folder every series already has;
//! - folders that hold a single volume of a series (`Godzilla 01 Carlsen` beside `Godzilla 02
//!   Carlsen`): no folder of a series – their books are loose ([`volume_folders`]).

use super::name::{self, Named};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use unicode_normalization::UnicodeNormalization;

pub mod merge;
pub mod regroup;

/// One listed book: the folders it lies in below the category, and its name.
#[derive(Debug, Clone)]
pub struct Place<'a> {
    pub folders: Vec<&'a str>,
    pub name: &'a str,
}

/// How series folders are ordered.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Shape {
    /// `a/ab/Series/`
    Letters2,
    /// `a/Series/`
    Letters1,
    /// `Series/`
    Series,
    /// All books in one folder.
    Flat,
}

/// Part of the books that must lie in letter folders to call it the order.
const LETTERS_SHARE: f64 = 0.6;
/// A category is a collection of branches when so many of its books lie in them.
const BRANCH_SHARE: f64 = 0.6;
/// Folders of series a top folder has when it is a branch without doubt.
const BRANCH_SERIES: usize = 5;
/// A top folder is a heap – not the folder of a series – with so many books of so many series.
const HEAP_BOOKS: usize = 50;
const HEAP_SERIES: usize = 20;
const HEAP_SHARE: f64 = 0.3;
/// Other first words need so many folders to be taken for one that does not count.
const SKIP_VOTES: u32 = 3;
const ARTICLES: &[&str] = &[
    "der", "die", "das", "ein", "eine", "the", "a", "an", "le", "la", "les", "l", "un", "une",
    "el", "los", "las", "il", "lo", "gli", "i",
];
/// How sure the words of a name must be about the branch.
const SURE: f64 = 0.95;
/// A series the branch has counts like this much evidence (log odds).
const KNOWN_SERIES: f64 = 3.0;
/// Words of one name go together (`Splitter`, `digital`): their evidence is not independent.
const TEMPER: f64 = 0.7;
/// Folders' worth of doubt in the frequency of a word: a branch of two series knows nothing.
const DOUBT: f64 = 5.0;

#[derive(Default)]
struct Node<'a> {
    names: Vec<&'a str>,
    /// Books here and below.
    total: usize,
    children: BTreeMap<&'a str, Node<'a>>,
}

impl<'a> Node<'a> {
    fn add(&mut self, place: &Place<'a>) {
        let mut node = self;
        node.total += 1;
        for folder in &place.folders {
            node = node.children.entry(folder).or_default();
            node.total += 1;
        }
        node.names.push(place.name);
    }
}

/// What a letter stands for in a folder name: `a`–`z`, a digit, or `None` for the rest. An
/// accent of its own (NFD, as a Mac writes it) belongs to the letter before it.
fn letters(text: &str) -> [Option<char>; 2] {
    let mut chars = text.nfc();
    [
        chars.next().and_then(name::letter),
        chars.next().and_then(name::letter),
    ]
}

/// `a`, `Z`, `_`, `#`, `0-9`.
fn is_first(folder: &str) -> bool {
    let n = folder.nfc().count();
    n == 1 || (n <= 3 && !folder.chars().any(char::is_alphabetic))
}

/// `ab` below `a`; `_m`, `__` below `_`.
fn is_second(first: &str, folder: &str) -> bool {
    folder.nfc().count() == 2 && letters(first)[0] == letters(folder)[0]
}

/// The shape of what lies in `node`, and in how many series folders.
fn shape_of(node: &Node<'_>) -> (Shape, usize) {
    let (mut one, mut two, mut series) = (0usize, 0usize, 0usize);
    let (mut firsts, mut folders) = (0usize, 0usize);
    for (folder, child) in &node.children {
        if is_first(folder) {
            firsts += 1;
            let deep: usize = child
                .children
                .iter()
                .filter(|(f, _)| is_second(folder, f))
                .map(|(_, c)| c.total)
                .sum();
            two += deep;
            one += child.total - deep;
            folders += child.children.len();
        } else {
            series += child.total;
            folders += 1;
        }
    }
    let share = |n: usize| n as f64 / node.total.max(1) as f64;
    let shape = if share(one + two) >= LETTERS_SHARE && (two >= one || firsts >= 2) {
        if two >= one {
            Shape::Letters2
        } else {
            Shape::Letters1
        }
    } else if share(series + one + two) >= 0.5 {
        Shape::Series
    } else {
        Shape::Flat
    };
    (shape, folders)
}

/// A folder of a series.
#[derive(Debug, Clone)]
struct Folder {
    /// Below the category.
    path: Vec<String>,
    books: usize,
    /// Not there yet: planned for another book of this run.
    planned: bool,
}

impl Folder {
    /// The nearer to the root, then the fuller.
    fn better_than(&self, other: &Folder) -> bool {
        (self.path.len(), std::cmp::Reverse(self.books))
            < (other.path.len(), std::cmp::Reverse(other.books))
    }
}

/// One order in the library.
#[derive(Debug, Clone)]
pub struct Branch {
    /// The top folder, `""`: the category itself.
    pub folder: String,
    pub shape: Shape,
    /// Folder of the first letter: what the library calls it.
    firsts: HashMap<Option<char>, String>,
    seconds: HashMap<[Option<char>; 2], String>,
    skip: HashSet<String>,
    by_year: bool,
    /// Folders of single volumes, joined with `/`: their books are loose.
    volumes: HashSet<String>,
    /// `385 - Hexenzauber` is a folder of that name, not one called `Hexenzauber`.
    number_stays: bool,
    /// Several of one key: `Clever & Smart` beside `Clever und Smart`.
    series: HashMap<String, Vec<Folder>>,
    /// By [`name::series_key`]: `OnkelDagobert` finds `Onkel Dagobert`.
    tight: HashMap<String, Folder>,
    /// Without a leading article: `schluempfe` → `Die Schlümpfe`.
    bare: HashMap<String, Folder>,
    /// Series most books of a folder are named after, when the folder is called otherwise.
    alias: HashMap<String, Folder>,
    /// Series with folders per year → one of them.
    years: HashMap<String, Folder>,
    words: HashMap<String, u32>,
    /// Folders the words were counted in.
    counted: u32,
}

/// Where a book belongs in a branch.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Target {
    /// Folders below the category.
    pub folders: Vec<String>,
    /// The library has the folder of this series already.
    pub known: bool,
}

/// What is known about a book besides its name.
#[derive(Debug, Clone, Copy, Default)]
pub struct Hint<'a> {
    /// Series of its `ComicInfo.xml`.
    pub meta_series: Option<&'a str>,
    /// The folder it lies in, if that says something (`_Imports/Bessy/005.cbr`).
    pub folder: Option<&'a str>,
}

fn put(map: &mut HashMap<String, Folder>, key: String, folder: Folder) {
    if key.is_empty() {
        return;
    }
    match map.get(&key) {
        Some(there) if !folder.better_than(there) => {}
        _ => {
            map.insert(key, folder);
        }
    }
}

/// The key without a year at its end, and the year.
fn split_year(key: &str) -> Option<(&str, u16)> {
    let (series, year) = key.rsplit_once(' ')?;
    let y: u16 = (year.len() == 4).then(|| year.parse().ok())??;
    (1900..2100).contains(&y).then_some((series, y))
}

fn without_article(key: &str) -> Option<&str> {
    let (first, rest) = key.split_once(' ')?;
    ARTICLES.contains(&first).then_some(rest)
}

/// Counted over the books of a branch.
#[derive(Default)]
struct Habits {
    /// Magazines, and those in a folder of their year.
    dated: usize,
    in_year: usize,
    /// Names that begin with their number, and those in a folder that does, too.
    numbered: usize,
    number_kept: usize,
}

impl Branch {
    fn learn(folder: &str, root: &Node<'_>, shape: Shape) -> Self {
        let mut b = Branch {
            folder: folder.to_owned(),
            shape,
            firsts: HashMap::new(),
            seconds: HashMap::new(),
            skip: HashSet::new(),
            by_year: false,
            volumes: HashSet::new(),
            number_stays: false,
            series: HashMap::new(),
            tight: HashMap::new(),
            bare: HashMap::new(),
            alias: HashMap::new(),
            years: HashMap::new(),
            words: HashMap::new(),
            counted: 0,
        };
        let top: Vec<String> = if folder.is_empty() {
            Vec::new()
        } else {
            vec![folder.to_owned()]
        };
        // the folders of series with the letter folders above them
        let mut found: Vec<(Vec<String>, &Node<'_>)> = Vec::new();
        let below = |path: &[String], name: &str| -> Vec<String> {
            path.iter().cloned().chain([name.to_owned()]).collect()
        };
        let lettered = matches!(shape, Shape::Letters1 | Shape::Letters2);
        for (&name, node) in &root.children {
            let path = below(&top, name);
            if !(lettered && is_first(name)) {
                found.push((path, node));
                continue;
            }
            for (&inner, node) in &node.children {
                let path = below(&path, inner);
                if shape == Shape::Letters2 && is_second(name, inner) {
                    for (&series, node) in &node.children {
                        found.push((below(&path, series), node));
                    }
                } else {
                    found.push((path, node));
                }
            }
        }
        b.learn_letters(&found, top.len());
        b.volumes = volume_folders(&found);
        let mut habits = Habits::default();
        for (path, node) in &found {
            if b.volumes.contains(&path.join("/")) {
                continue;
            }
            b.learn_folder(path, node, true, &mut habits);
        }
        b.by_year = habits.in_year * 2 > habits.dated;
        b.number_stays = habits.number_kept * 2 > habits.numbered;
        b
    }

    /// Which letters lead to which folder, and which first words are passed over.
    fn learn_letters(&mut self, found: &[(Vec<String>, &Node<'_>)], top: usize) {
        let depth = match self.shape {
            Shape::Letters2 => 2,
            Shape::Letters1 => 1,
            _ => return,
        };
        let filed = |path: &[String]| -> Option<[Option<char>; 2]> {
            (path.len() == top + depth + 1).then(|| letters(&path[top + depth - 1]))
        };
        // `04 - Aquaman` in `_/__`: a digit is as good as a sign here
        let alike = |a: Option<char>, b: Option<char>| {
            let letter = |c: Option<char>| c.filter(char::is_ascii_alphabetic);
            letter(a) == letter(b)
        };
        let matches = |name: &str, there: [Option<char>; 2]| {
            let l = letters(name);
            alike(l[0], there[0]) && (depth == 1 || alike(l[1], there[1]))
        };
        let mut votes: HashMap<String, (u32, u32)> = HashMap::new();
        for (path, _) in found {
            let Some(there) = filed(path) else { continue };
            let folder = path.last().map_or("", String::as_str);
            let Some((first, rest)) = folder.split_once(' ') else {
                continue;
            };
            let (whole, bare) = (matches(folder, there), matches(rest.trim_start(), there));
            if whole != bare && first.chars().any(char::is_alphabetic) {
                let v = votes.entry(first.to_lowercase()).or_default();
                *(if bare { &mut v.1 } else { &mut v.0 }) += 1;
            }
        }
        let shown = votes.keys().any(|w| ARTICLES.contains(&w.as_str()));
        self.skip = votes
            .into_iter()
            .filter(|(w, (whole, bare))| {
                let enough = if ARTICLES.contains(&w.as_str()) {
                    1
                } else {
                    SKIP_VOTES
                };
                *bare >= enough && *bare > whole * 4
            })
            .map(|(w, _)| w)
            .collect();
        if !shown {
            // no folder says how articles count: as in the order proposed for a library without one
            self.skip.extend(ARTICLES.iter().map(|a| (*a).to_owned()));
        }
        // what the folders are called: the most used name wins
        let mut firsts: HashMap<Option<char>, BTreeMap<&str, u32>> = HashMap::new();
        let mut seconds: HashMap<[Option<char>; 2], BTreeMap<&str, u32>> = HashMap::new();
        for (path, _) in found {
            if filed(path).is_none() {
                continue;
            }
            let name = self.filed_name(path.last().map_or("", String::as_str));
            let l = letters(name);
            *firsts
                .entry(l[0])
                .or_default()
                .entry(&path[top])
                .or_default() += 1;
            if depth == 2 {
                *seconds
                    .entry(l)
                    .or_default()
                    .entry(&path[top + 1])
                    .or_default() += 1;
            }
        }
        let most = |v: BTreeMap<&str, u32>| {
            v.into_iter()
                .max_by_key(|(_, n)| *n)
                .map_or(String::new(), |(f, _)| f.to_owned())
        };
        let firsts = firsts.into_iter().map(|(k, v)| (k, most(v))).collect();
        let seconds = seconds.into_iter().map(|(k, v)| (k, most(v))).collect();
        (self.firsts, self.seconds) = (firsts, seconds);
    }

    /// The folder of a series and the folders in it.
    fn learn_folder(&mut self, path: &[String], node: &Node<'_>, top: bool, habits: &mut Habits) {
        let folder = path.last().map_or("", String::as_str);
        let key = name::key(folder);
        let named: Vec<Named> = node.names.iter().map(|n| name::parse(n)).collect();
        let entry = Folder {
            path: path.to_vec(),
            books: node.names.len(),
            planned: false,
        };
        // a folder inside one of a series only when its books are called like it: not `Specials`
        let words: Vec<&str> = key.split(' ').collect();
        let like_it = named
            .iter()
            .filter(|n| {
                n.words.len() >= words.len() && n.words.iter().zip(&words).all(|(a, b)| a == b)
            })
            .count();
        if top || (!named.is_empty() && like_it * 2 >= named.len()) {
            if let Some((series, _)) = split_year(&key) {
                put(&mut self.years, series.to_owned(), entry.clone());
            }
            self.series
                .entry(key.clone())
                .or_default()
                .push(entry.clone());
            put(&mut self.tight, name::series_key(folder), entry.clone());
            if let Some(bare) = without_article(&key) {
                put(&mut self.bare, bare.to_owned(), entry.clone());
            }
        }
        let mut series: HashMap<String, usize> = HashMap::new();
        for n in &named {
            if n.year.is_some() {
                habits.dated += 1;
                habits.in_year += usize::from(split_year(&key).is_some());
            } else if n.number_first && n.series.is_some() {
                habits.numbered += 1;
                habits.number_kept +=
                    usize::from(n.words.first().map(String::as_str) == words.first().copied());
            } else if let Some(s) = &n.series {
                *series.entry(name::key(s)).or_default() += 1;
            }
        }
        if let Some((alias, n)) = series.into_iter().max_by_key(|(k, n)| (*n, k.clone()))
            && n * 2 > named.len()
            && alias != key
            // `ims]Sidooh vol08 ch73`: one book in a folder with a number says nothing about others
            && (named.len() > 1 || !folder.contains(|c: char| c.is_ascii_digit()))
            // `Mosaik 244 - Abrax`: the folder of one volume, not of the series
            && !key
                .strip_prefix(&alias)
                .is_some_and(|r| r.trim_start().starts_with(|c: char| c.is_ascii_digit()))
        {
            put(&mut self.alias, alias, entry);
        }
        if !named.is_empty() {
            let seen: HashSet<String> = node.names.iter().flat_map(|n| evidence(n)).collect();
            for w in seen {
                *self.words.entry(w).or_default() += 1;
            }
            self.counted += 1;
        }
        for (&inner, child) in &node.children {
            let path: Vec<String> = path.iter().cloned().chain([inner.to_owned()]).collect();
            self.learn_folder(&path, child, false, habits);
        }
    }

    /// The part of a name that decides about the letter: `Die Schlümpfe` → `Schlümpfe`.
    fn filed_name<'a>(&self, folder: &'a str) -> &'a str {
        match folder.split_once(' ') {
            Some((first, rest)) if self.skip.contains(&first.to_lowercase()) => rest.trim_start(),
            _ => folder,
        }
    }

    /// The letter folders of `folder` in the shape `shape`.
    fn letter_folders(&self, folder: &str, shape: Shape) -> Vec<String> {
        let l = letters(self.filed_name(folder));
        let shown = |c: Option<char>| c.filter(char::is_ascii_alphabetic).unwrap_or('_');
        // not seen yet: letters are what they are, the rest goes where digits and signs go
        let first = self.firsts.get(&l[0]).cloned().unwrap_or_else(|| {
            let upper = self.firsts.iter().any(|(k, v)| {
                k.is_some_and(|c| c.is_ascii_alphabetic()) && v.chars().any(char::is_uppercase)
            });
            match l[0] {
                Some(c) if c.is_ascii_alphabetic() && upper => c.to_ascii_uppercase().to_string(),
                Some(c) if c.is_ascii_alphabetic() => c.to_string(),
                Some(_) => self
                    .firsts
                    .iter()
                    .find(|(k, _)| k.is_some_and(|c| c.is_ascii_digit()))
                    .or_else(|| self.firsts.iter().find(|(k, _)| k.is_none()))
                    .map_or("_".to_owned(), |(_, v)| v.clone()),
                None => "_".to_owned(),
            }
        });
        if shape == Shape::Letters1 {
            return vec![first];
        }
        let second = self.seconds.get(&l).cloned().unwrap_or_else(|| {
            let head = if first.chars().count() == 1 {
                first.as_str()
            } else {
                "_"
            };
            let upper = self
                .seconds
                .values()
                .any(|v| v.chars().nth(1).is_some_and(char::is_uppercase));
            let tail = shown(l[1]);
            format!(
                "{head}{}",
                if upper {
                    tail.to_ascii_uppercase()
                } else {
                    tail
                }
            )
        });
        vec![first, second]
    }

    /// The folder of a series: the one written like `text`, else the nearest and fullest.
    fn folder(&self, key: &str, text: &str) -> Option<&Folder> {
        let all = self.series.get(key)?;
        let like = |f: &&Folder| f.path.last().is_some_and(|p| caseless(p) == caseless(text));
        all.iter().find(like).or_else(|| {
            all.iter()
                .reduce(|best, f| if f.better_than(best) { f } else { best })
        })
    }

    fn folder_of(&self, text: &str) -> Option<&Folder> {
        self.folder(&name::key(text), text)
    }

    /// The folder this branch has for a book.
    fn find(&self, named: &Named, hint: Hint<'_>) -> Option<&Folder> {
        let by_meta = || self.folder_of(hint.meta_series?);
        let text = named.series.as_deref();
        if named.number_first {
            // `_Imports/Bessy/005.cbr`, else the longest folder the text begins with – as it is
            // or behind the number
            return hint
                .folder
                .and_then(|f| self.folder_of(f))
                .or_else(|| self.longest(named, 0, 2))
                .or_else(|| self.longest(named, leading_numbers(named), 1))
                .or_else(by_meta);
        }
        let text = text?;
        let series = name::key(text);
        if let Some(y) = named.year {
            let whole = named.with_year.as_deref().unwrap_or(text);
            if let Some(f) = self.folder(&format!("{series} {y}"), whole) {
                return Some(f);
            }
            if self.years.contains_key(&series) || self.by_year {
                return None;
            }
        }
        let own = series.split(' ').count();
        let bare = without_article(&series);
        self.folder(&series, text)
            .or_else(|| self.longest(named, 0, own + 1))
            .or_else(|| self.tight.get(&name::series_key(text)))
            .or_else(|| self.bare.get(bare.unwrap_or(&series)))
            .or_else(|| self.folder(bare?, text))
            .or_else(|| self.alias.get(&series))
            .or_else(by_meta)
    }

    /// The longest folder the words of the name begin with, `skip` words passed over, at least
    /// `min` long – never one that is only an article.
    fn longest(&self, named: &Named, skip: usize, min: usize) -> Option<&Folder> {
        let words = named.words.get(skip..)?;
        (min..=words.len())
            .rev()
            .filter(|&n| words[..n].iter().any(|w| !ARTICLES.contains(&w.as_str())))
            .find_map(|n| self.folder(&words[..n].join(" "), &named.text))
    }

    /// Where the book goes; `None`: neither name nor hint says a series.
    fn target(&self, named: &Named, hint: Hint<'_>, shape: Shape) -> Option<Target> {
        if let Some(f) = self.find(named, hint) {
            return Some(Target {
                folders: f.path.clone(),
                known: !f.planned,
            });
        }
        let top = || (!self.folder.is_empty()).then(|| self.folder.clone());
        if shape == Shape::Flat {
            return Some(Target {
                folders: top().into_iter().collect(),
                known: true,
            });
        }
        let series = named.series.as_deref();
        let text = if named.number_first {
            let own = series.map(|s| {
                if self.number_stays {
                    named.text.as_str()
                } else {
                    s
                }
            });
            hint.folder.or(hint.meta_series).or(own)?
        } else {
            series.or(hint.meta_series).or(hint.folder)?
        };
        // another year of a magazine: next to the others, written like them
        if let (Some(y), false) = (named.year, named.number_first) {
            if let Some(there) = self.years.get(&name::key(text)) {
                let folder = there.path.last()?;
                let head = folder.trim_end_matches(|c: char| c.is_ascii_digit());
                let mut folders = there.path.clone();
                folders.pop();
                folders.push(name::folder_name(&format!("{head}{y}"))?);
                return Some(Target {
                    folders,
                    known: false,
                });
            }
            if self.by_year
                && let Some(folder) = &named.with_year
            {
                return self.new_folder(folder, shape, top());
            }
        }
        self.new_folder(text, shape, top())
    }

    fn new_folder(&self, text: &str, shape: Shape, top: Option<String>) -> Option<Target> {
        let folder = name::folder_name(text)?;
        let mut folders: Vec<String> = top.into_iter().collect();
        if matches!(shape, Shape::Letters1 | Shape::Letters2) {
            folders.extend(self.letter_folders(&folder, shape));
        }
        folders.push(folder);
        Some(Target {
            folders,
            known: false,
        })
    }

    /// The next book of the series finds the folder this one gets.
    fn remember(&mut self, target: &Target) {
        let Some(folder) = target.folders.last() else {
            return;
        };
        let entry = Folder {
            path: target.folders.clone(),
            books: 0,
            planned: true,
        };
        let key = name::key(folder);
        if let Some((series, _)) = split_year(&key) {
            put(&mut self.years, series.to_owned(), entry.clone());
        }
        put(&mut self.tight, name::series_key(folder), entry.clone());
        self.series.entry(key).or_default().push(entry);
    }

    /// How usual a word is in the names of this branch.
    fn frequency(&self, word: &str, everywhere: f64) -> f64 {
        let n = f64::from(self.words.get(word).copied().unwrap_or(0));
        (n + DOUBT * everywhere) / (f64::from(self.counted) + DOUBT)
    }
}

/// Words that are numbers at the beginning: `001 002 Bessy`.
fn leading_numbers(named: &Named) -> usize {
    let number = |w: &&String| w.starts_with(|c: char| c.is_ascii_digit());
    named.words.iter().take_while(number).count()
}

/// The words of a whole file name, tags included – without its numbers.
fn evidence(file_name: &str) -> BTreeSet<String> {
    let stem = file_name.rsplit_once('.').map_or(file_name, |(s, _)| s);
    name::words(stem)
        .into_iter()
        .filter(|w| w.len() >= 2 && !w.bytes().any(|b| b.is_ascii_digit()))
        .take(40)
        .collect()
}

/// The order of a category.
#[derive(Debug, Clone, Default)]
pub struct Layout {
    pub branches: Vec<Branch>,
    /// Top folders where books of many series lie side by side.
    heaps: BTreeSet<String>,
}

impl Layout {
    pub fn learn(places: &[Place<'_>]) -> Self {
        let mut root = Node::default();
        for p in places {
            root.add(p);
        }
        let (shape, _) = shape_of(&root);
        let heaps: BTreeSet<String> = root
            .children
            .iter()
            .filter(|(folder, node)| is_heap(folder, node))
            .map(|(folder, _)| (*folder).to_owned())
            .collect();
        // what lies in heaps and beside all folders says nothing about the order
        let unordered = root.names.len()
            + heaps
                .iter()
                .filter_map(|h| root.children.get(h.as_str()))
                .map(|n| n.total)
                .sum::<usize>();
        let ordered = root.total - unordered.min(root.total);
        let mut layout = Layout::default();
        let is_letters = matches!(shape, Shape::Letters1 | Shape::Letters2);
        let mut tops: Vec<(&str, &Node<'_>, Shape)> = Vec::new();
        if !is_letters {
            let all: Vec<(&str, &Node<'_>, Shape, usize)> = root
                .children
                .iter()
                .map(|(&folder, node)| {
                    let (shape, folders) = shape_of(node);
                    (folder, node, shape, folders)
                })
                .filter(|(.., shape, _)| *shape != Shape::Flat)
                .collect();
            // no series has letter folders: with one such folder the others are branches, too
            let lettered = all.iter().any(|(.., shape, _)| *shape != Shape::Series);
            let series = if lettered { 2 } else { BRANCH_SERIES };
            let sure: usize = all
                .iter()
                .filter(|(.., shape, n)| *n >= series || *shape != Shape::Series)
                .map(|(_, node, ..)| node.total)
                .sum();
            if sure > 0 && sure as f64 >= BRANCH_SHARE * ordered as f64 {
                tops = all
                    .into_iter()
                    .filter(|(.., shape, n)| *n >= 2 || *shape != Shape::Series)
                    .map(|(folder, node, shape, _)| (folder, node, shape))
                    .collect();
            }
        }
        if tops.is_empty() {
            layout.branches.push(Branch::learn("", &root, shape));
        } else {
            for (folder, node, shape) in tops {
                layout.branches.push(Branch::learn(folder, node, shape));
            }
        }
        // a branch without letter folders takes over what the others pass over
        let learned: HashSet<String> = layout
            .branches
            .iter()
            .flat_map(|b| b.skip.iter().cloned())
            .collect();
        let lettered = |b: &Branch| matches!(b.shape, Shape::Letters1 | Shape::Letters2);
        let none = !layout.branches.iter().any(lettered);
        for b in layout.branches.iter_mut().filter(|b| !lettered(b)) {
            b.skip = if none {
                ARTICLES.iter().map(|a| (*a).to_owned()).collect()
            } else {
                learned.clone()
            };
        }
        layout.heaps = heaps;
        layout
            .heaps
            .retain(|h| !layout.branches.iter().any(|b| b.folder == *h));
        layout
    }

    /// What to propose when the library has no order at all: all books lie in one folder, or
    /// there are none yet. `None`: it has one, new folders follow it.
    pub fn proposal(&self) -> Option<Shape> {
        let flat = self.branches.iter().all(|b| b.shape == Shape::Flat);
        flat.then_some(Shape::Letters2)
    }

    /// The branch a folder of the import folder is named after (`_Imports/_deu/…`).
    pub fn branch_named(&self, folder: &str) -> Option<usize> {
        let same = |b: &Branch| !b.folder.is_empty() && caseless(&b.folder) == caseless(folder);
        self.branches.iter().position(same)
    }

    /// The branch a book lies in.
    pub fn branch_of(&self, folders: &[&str]) -> Option<usize> {
        let top = folders.first().copied().unwrap_or("");
        self.branches
            .iter()
            .position(|b| b.folder.is_empty() || b.folder == top)
    }

    /// The branch the name points to, if it is sure enough.
    pub fn guess(&self, file_name: &str, named: &Named, hint: Hint<'_>) -> Option<usize> {
        if self.branches.len() <= 1 {
            return (!self.branches.is_empty()).then_some(0);
        }
        let chances = self.chances(file_name, named, hint);
        let (best, p) = chances
            .iter()
            .enumerate()
            .max_by(|a, b| a.1.total_cmp(b.1))?;
        (*p >= SURE).then_some(best)
    }

    fn chances(&self, file_name: &str, named: &Named, hint: Hint<'_>) -> Vec<f64> {
        let all: f64 = self.branches.iter().map(|b| f64::from(b.counted)).sum();
        let mut logs: Vec<f64> = self
            .branches
            .iter()
            .map(|b| match b.find(named, hint) {
                Some(f) if !f.planned => KNOWN_SERIES,
                _ => 0.0,
            })
            .collect();
        for w in evidence(file_name) {
            let n: f64 = self
                .branches
                .iter()
                .map(|b| f64::from(b.words.get(&w).copied().unwrap_or(0)))
                .sum();
            if n == 0.0 {
                continue;
            }
            for (log, b) in logs.iter_mut().zip(&self.branches) {
                *log += TEMPER * b.frequency(&w, n / all).ln();
            }
        }
        let top = logs.iter().copied().fold(f64::MIN, f64::max);
        let sum: f64 = logs.iter().map(|l| (l - top).exp()).sum();
        logs.iter().map(|l| (l - top).exp() / sum).collect()
    }

    /// Where a book goes in a branch. `shape`: for new folders, `None` = as the branch has it.
    pub fn target(
        &self,
        branch: usize,
        named: &Named,
        hint: Hint<'_>,
        shape: Option<Shape>,
    ) -> Option<Target> {
        let b = self.branches.get(branch)?;
        b.target(named, hint, shape.unwrap_or(b.shape))
    }

    /// The folder of the series `name` ([`name::series_key`]) and of no other one – a new one, if
    /// there is none.
    pub fn target_of(&self, branch: usize, name: &str, shape: Option<Shape>) -> Option<Target> {
        let b = self.branches.get(branch)?;
        if let Some(f) = b.tight.get(&name::series_key(name)) {
            return Some(Target {
                folders: f.path.clone(),
                known: !f.planned,
            });
        }
        let top = (!b.folder.is_empty()).then(|| b.folder.clone());
        b.new_folder(name, shape.unwrap_or(b.shape), top)
    }

    /// A folder that will be there: the next book of the series goes to it as well.
    pub fn remember(&mut self, branch: usize, target: &Target) {
        if let Some(b) = self.branches.get_mut(branch).filter(|_| !target.known) {
            b.remember(target);
        }
    }

    /// The book lies loose: beside the folders of its order, not in the folder of a series.
    pub fn is_loose(&self, folders: &[&str], shape: Option<Shape>) -> bool {
        let Some((&top, below)) = folders.split_first() else {
            // beside the branches, or beside the folders of the one order
            return self
                .branches
                .first()
                .is_none_or(|b| !b.folder.is_empty() || shape.unwrap_or(b.shape) != Shape::Flat);
        };
        if below.is_empty() && self.heaps.contains(top) {
            return true;
        }
        if shape != Some(Shape::Flat) {
            let folder = folders.join("/");
            if self.branches.iter().any(|b| b.volumes.contains(&folder)) {
                return true;
            }
        }
        let Some(b) = self
            .branches
            .iter()
            .find(|b| b.folder.is_empty() || b.folder == top)
        else {
            return false;
        };
        let inside = if b.folder.is_empty() { folders } else { below };
        let lettered = matches!(b.shape, Shape::Letters1 | Shape::Letters2);
        match inside {
            [] => shape.unwrap_or(b.shape) != Shape::Flat,
            [first] => lettered && is_first(first),
            [first, second] => {
                b.shape == Shape::Letters2 && is_first(first) && is_second(first, second)
            }
            _ => false,
        }
    }
}

/// A folder that is called after one volume, and holds nothing but that one:
/// `Golden City 09 - Das Banks-Regime`.
struct Volume {
    /// Key of the series.
    series: String,
    number: String,
    /// The words behind the number in the name of the folder.
    title: String,
    /// The books have different numbers of their own (`Buch 1`, `Buch 2`): parts of the volume,
    /// or a series called so (`Earth 2 - Society`).
    parts: bool,
}

/// `None`: the folder of a series, or of a year.
fn volume_of(folder: &str, node: &Node<'_>) -> Option<Volume> {
    if !node.children.is_empty() || node.names.is_empty() {
        return None;
    }
    let of = |file: &str| -> Option<(String, String, String, String)> {
        let named = name::parse(file);
        let (series, number) = (named.series.filter(|_| !named.number_first)?, named.number?);
        let key = name::key(&series);
        // `Die 7 Leben des Falken` is no volume of `Die`
        (name::is_year(&number).is_none() && !ARTICLES.contains(&key.as_str())).then_some((
            key,
            number,
            named.behind,
            named.text,
        ))
    };
    let is_number = |w: &str| w.bytes().all(|b| b.is_ascii_digit()) && name::is_year(w).is_none();
    // as a file name: the last dot of a folder is no extension
    let (series, number, title, _) = of(&format!("{folder}.cbz"))?;
    // the numbers behind that number, over all books
    let mut others: BTreeSet<String> = BTreeSet::new();
    for file in &node.names {
        let (s, n, behind, text) = of(file)?;
        if s != series || n != number {
            return None;
        }
        // `Spider-Man v2 001` is a number of the series `Spider-Man v2`
        if behind.starts_with(|c: char| c.is_ascii_digit() || c == '#')
            && !(node.names.len() == 1 && is_no_issue(&text, &behind))
        {
            let first = name::words(&behind).into_iter().next();
            if first.is_some_and(|w| is_number(&w)) {
                return None;
            }
        }
        others.extend(name::words(&behind).into_iter().filter(|w| is_number(w)));
    }
    let title = name::words(&title).into_iter();
    let title: Vec<String> = title
        .filter(|w| !is_number(w) && !name::is_marker(w))
        .collect();
    Some(Volume {
        series,
        number,
        title: title.join(" "),
        // `Die Trigan-Saga 2 - 01`, `… - 02`
        parts: others.len() > 1,
    })
}

/// The number right behind that of a volume counts no issues: a volume of two (`171 172`), an
/// ordinal (`279 10. Jahrgang`), a title (`07 20000 Meilen`). `text`: the name, `behind` at its
/// end.
fn is_no_issue(text: &str, behind: &str) -> bool {
    let digits = |s: &str| s.len() - s.trim_start_matches(|c: char| c.is_ascii_digit()).len();
    let (second, rest) = behind.split_at(digits(behind));
    if second.len() >= 5 || rest.starts_with(". ") {
        return true;
    }
    let before = text.strip_suffix(behind).unwrap_or("").trim_end();
    let (head, word) = before.rsplit_once(' ').unwrap_or(("", before));
    let (marker, number) = word.split_at(word.find(|c: char| c.is_ascii_digit()).unwrap_or(0));
    let first = &number[..digits(number)];
    let marker = if marker.is_empty() {
        head.rsplit(' ').next().unwrap_or("")
    } else {
        marker
    };
    // `Batman v2 003`: the second run of a series, and `Earth 2 03`: its issues have two digits
    let marker = marker.trim_end_matches('.').to_lowercase();
    let is_run = matches!(marker.as_str(), "v" | "vol" | "volume");
    let is_padded = second.starts_with('0') && !first.starts_with('0');
    let next = first.parse::<u32>().ok().and_then(|n| n.checked_add(1));
    !is_run && !is_padded && next.is_some() && second.parse().ok() == next
}

/// The folders in `found` that hold one volume each, joined with `/`: only with a sign that the
/// series has more – another volume in a folder of its own, or a folder of the series beside it.
/// One in parts needs a better sign: another volume with the same title.
fn volume_folders(found: &[(Vec<String>, &Node<'_>)]) -> HashSet<String> {
    // the folder above and the series → numbers; and the folders there by key
    let mut numbers: HashMap<(&[String], String), BTreeSet<String>> = HashMap::new();
    let mut titled: HashMap<(&[String], String, String), BTreeSet<String>> = HashMap::new();
    let mut beside: HashSet<(&[String], String)> = HashSet::new();
    let mut volumes = Vec::new();
    let mut out = HashSet::new();
    for (path, node) in found {
        let Some((folder, above)) = path.split_last() else {
            continue;
        };
        beside.insert((above, name::key(folder)));
        // `198-Usagi Yojimbo`: named after the list of a translator, not after a series
        let listed = |n: &&str| name::list_number(n).is_some_and(|l| folder.starts_with(l));
        if node.children.is_empty() && !node.names.is_empty() && node.names.iter().all(listed) {
            out.insert(path.join("/"));
        } else if let Some(v) = volume_of(folder, node) {
            if !v.parts {
                let of = numbers.entry((above, v.series.clone())).or_default();
                of.insert(v.number.clone());
                let title = (above, v.series.clone(), v.title.clone());
                titled.entry(title).or_default().insert(v.number.clone());
            }
            volumes.push((path, above, v));
        }
    }
    for (path, above, v) in volumes {
        let more = if v.parts {
            !v.title.is_empty()
                && titled
                    .get(&(above, v.series, v.title))
                    .is_some_and(|n| n.iter().any(|n| *n != v.number))
        } else {
            let series = (above, v.series);
            beside.contains(&series) || numbers.get(&series).is_some_and(|n| n.len() > 1)
        };
        if more {
            out.insert(path.join("/"));
        }
    }
    out
}

fn caseless(folder: &str) -> String {
    folder.nfc().flat_map(char::to_lowercase).collect()
}

/// Many books of many series, and the folder is not called like them.
fn is_heap(folder: &str, node: &Node<'_>) -> bool {
    if node.names.len() < HEAP_BOOKS || node.names.len() * 2 < node.total {
        return false;
    }
    let own = name::words(folder);
    let mut series: HashMap<String, usize> = HashMap::new();
    let mut like_it = 0;
    for n in &node.names {
        let named = name::parse(n);
        like_it += usize::from(own.iter().any(|w| named.words.contains(w)));
        if let Some(s) = &named.series {
            *series.entry(name::key(s)).or_default() += 1;
        }
    }
    let share = |n: usize| n as f64 / node.names.len() as f64;
    series.len() >= HEAP_SERIES
        && share(series.values().copied().max().unwrap_or(0)) < HEAP_SHARE
        && share(like_it) < HEAP_SHARE
}

#[cfg(test)]
#[path = "layout_tests.rs"]
mod tests;
