//! Series folders in another order (design 022): where each of them lies, and where it would
//! lie as `a/ab/Series`, `a/Series` or `Series`. Whole folders only – what is in them, and what
//! they are called, stays; nothing here looks at the name of a book to move it.
//!
//! The folders are read from what is there, whatever the order is said to be: a run that was
//! stopped in the middle leaves both orders behind, and the next one goes on from there.

use super::*;

/// What only the disk knows, by folders below the category.
pub trait Disk {
    /// Something with this name is there.
    fn exists(&self, folders: &[String]) -> bool;
    /// Nothing may go there: it is, or lies in, a folder set aside.
    fn aside(&self, folders: &[String]) -> bool;
    /// The folder must stay: a folder of the configuration lies in it.
    fn stays(&self, folders: &[String]) -> bool;
}

/// The folder of a series, and where it belongs.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Move {
    /// Folders below the category.
    pub from: Vec<String>,
    pub to: Vec<String>,
    /// Books in it and below.
    pub books: usize,
    /// It cannot go there: something is there already, or on the way.
    pub taken: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Regrouped {
    pub moves: Vec<Move>,
    /// Folders that lie right already.
    pub there: usize,
    /// Books beside the folders.
    pub loose: usize,
    /// Folders that are none of a series, and the books in them.
    pub others: usize,
    pub other_books: usize,
}

/// A name as a share sees it: `batman` and `Batman`, NFC and NFD are one folder.
fn place(folders: &[String]) -> String {
    caseless(&folders.join("/"))
}

/// Books in `node` and below whose name begins with `words`.
fn called_like(words: &[String], node: &Node<'_>) -> usize {
    let here = node.names.iter();
    here.filter(|n| name::words(n).starts_with(words)).count()
        + node
            .children
            .values()
            .map(|c| called_like(words, c))
            .sum::<usize>()
}

/// As in the letter folders: a digit is as good as a sign.
fn alike(a: Option<char>, b: Option<char>) -> bool {
    let letter = |c: Option<char>| c.filter(char::is_ascii_alphabetic);
    letter(a) == letter(b)
}

impl Branch {
    /// `folder` leads to series and is none itself: `a`, or `ab` in `a` (`above`). The name alone
    /// does not tell – there are series called `X`, `Oz` and `300` –, nor do the books alone:
    /// all of `a/ao` may begin with „Ao“.
    fn leads_on(&self, above: Option<&str>, folder: &str, node: &Node<'_>) -> bool {
        let looks = above.map_or_else(|| is_first(folder), |first| is_second(first, folder));
        let own = name::words(folder);
        if !looks || own.is_empty() || called_like(&own, node) * 2 < node.total {
            return looks;
        }
        let here = letters(folder);
        let fits = |name: &str| {
            let l = letters(name);
            alike(l[0], here[0]) && (above.is_none() || alike(l[1], here[1]))
        };
        let fit = node.children.keys().filter(|child| {
            fits(child)
                || fits(self.filed_name(child))
                || above.is_none() && is_second(folder, child)
        });
        node.names.len() * 2 < node.total && fit.count() * 2 >= node.children.len()
    }

    /// The folders of the series below `node`, wherever they lie.
    pub(super) fn series_folders<'n, 'a>(
        &self,
        path: &[String],
        node: &'n Node<'a>,
        found: &mut Vec<(Vec<String>, &'n Node<'a>)>,
        out: &mut Regrouped,
    ) {
        out.loose += node.names.len();
        let depth = path.len() - usize::from(!self.folder.is_empty());
        let above = path.last().map(String::as_str).filter(|_| depth > 0);
        for (&folder, child) in &node.children {
            let path: Vec<String> = path.iter().cloned().chain([folder.to_owned()]).collect();
            if depth < 2 && self.leads_on(above, folder, child) {
                self.series_folders(&path, child, found, out);
            } else if folder.starts_with('_') || is_heap(folder, child) {
                out.others += 1;
                out.other_books += child.total;
            } else {
                found.push((path, child));
            }
        }
    }

    /// Where the folder of a series lies in the order `shape`.
    fn place_of(&self, folder: &str, shape: Shape) -> Vec<String> {
        let mut to = Vec::new();
        if !self.folder.is_empty() {
            to.push(self.folder.clone());
        }
        if matches!(shape, Shape::Letters2 | Shape::Letters1) {
            to.extend(self.letter_folders(folder, shape));
        }
        to.push(folder.to_owned());
        to
    }
}

impl Layout {
    /// Every series folder of `branch` (`None`: of all) that lies elsewhere in the order `shape`.
    pub fn regroup(
        &self,
        places: &[Place<'_>],
        branch: Option<usize>,
        shape: Shape,
        disk: &dyn Disk,
    ) -> Regrouped {
        let mut root = Node::default();
        for p in places {
            root.add(p);
        }
        let mut out = Regrouped::default();
        let whole = self.branches.iter().any(|b| b.folder.is_empty());
        if branch.is_none() && !whole {
            out.loose += root.names.len();
            for (folder, node) in &root.children {
                if !self.branches.iter().any(|b| b.folder == *folder) {
                    out.others += 1;
                    out.other_books += node.total;
                }
            }
        }
        for (i, b) in self.branches.iter().enumerate() {
            if branch.is_some_and(|only| only != i) {
                continue;
            }
            let mut found = Vec::new();
            if b.folder.is_empty() {
                b.series_folders(&[], &root, &mut found, &mut out);
            } else if let Some(node) = root.children.get(b.folder.as_str()) {
                b.series_folders(std::slice::from_ref(&b.folder), node, &mut found, &mut out);
            }
            b.regroup(found, shape, disk, &mut out);
        }
        out
    }
}

impl Branch {
    fn regroup(
        &self,
        found: Vec<(Vec<String>, &Node<'_>)>,
        shape: Shape,
        disk: &dyn Disk,
        out: &mut Regrouped,
    ) {
        let series: HashSet<&[String]> = found.iter().map(|(path, _)| path.as_slice()).collect();
        let on_a_share: HashSet<String> = found.iter().map(|(path, _)| place(path)).collect();
        // one folder per place: the one that lies there, else the fuller one
        let mut taken_by: HashMap<String, (usize, usize)> = HashMap::new();
        let mut moves = Vec::new();
        for (from, node) in &found {
            let to = self.place_of(from.last().map_or("", String::as_str), shape);
            let key = place(&to);
            let right = key == place(from);
            let books = if right { usize::MAX } else { node.total };
            let holder = taken_by.entry(key).or_insert((moves.len(), books));
            if holder.1 < books {
                *holder = (moves.len(), books);
            }
            moves.push((right, to));
        }
        for (i, ((from, node), (right, to))) in found.iter().zip(moves).enumerate() {
            if right {
                out.there += 1;
                continue;
            }
            if disk.stays(from) {
                out.others += 1;
                out.other_books += node.total;
                continue;
            }
            // through the folder of a series – perhaps itself: nothing goes into one
            let through = (1..to.len()).any(|n| {
                let above = &to[..n];
                series.contains(above) || on_a_share.contains(&place(above)) && disk.exists(above)
            });
            let taken = through
                || taken_by.get(&place(&to)).is_some_and(|(n, _)| *n != i)
                || disk.exists(&to)
                || disk.aside(&to);
            out.moves.push(Move {
                from: from.clone(),
                to,
                books: node.total,
                taken,
            });
        }
    }
}

#[cfg(test)]
#[path = "regroup_tests.rs"]
mod tests;
