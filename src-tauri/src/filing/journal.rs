//! What the last run through a category moved – folders (design 022) or books (023): one file per
//! category in the config folder, `<config>/regroup/<fnv64 of the category id>.jsonl`, so that it
//! can be taken back – also after a restart, a crash or an update.
//!
//! - A line is written **before** something moves. A line too many costs nothing: a folder that is
//!   not at its new place has nothing to be taken back. A line too few would.
//! - The file of the run before goes only when the first folder of a new one is about to move.
//! - A run that was stopped (or died) is not over: the next one with the same aim goes on in its
//!   file, and both are taken back together.
//! - Input like any other file: names that lead somewhere else are dropped.

use crate::categories::fnv64;
use crate::filing::layout::Shape;
use crate::fs_atomic::write_atomic;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{self, Write as _};
use std::path::{Component, Path, PathBuf};

pub const VERSION: u32 = 1;
pub const DIR_NAME: &str = "regroup";
/// Largest file read (≈ 300 000 folders).
pub const MAX_BYTES: u64 = 64 << 20;
/// Lines written until the disk is asked to keep them.
const SYNC_EVERY: usize = 50;

/// What a run moved.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Kind {
    /// Whole folders of series (design 022).
    #[default]
    Folders,
    /// Books into the folders of their series (design 023).
    Books,
}

/// What a run was about.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Head {
    pub version: u32,
    pub category: String,
    /// The folder of the category; everything else is below it.
    pub base: String,
    #[serde(default)]
    pub kind: Kind,
    /// The top folder that was chosen; empty: all of the category.
    pub area: String,
    pub shape: Shape,
    pub started_ms: i64,
}

/// One folder, or one book with its file name: where it is below the category, before and after.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Step {
    pub from: Vec<String>,
    pub to: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Journal {
    pub head: Head,
    /// In the order they were moved.
    pub steps: Vec<Step>,
    /// The run went through to its end.
    pub ended: bool,
}

pub fn file_of(config: &Path, category: &str) -> PathBuf {
    let name = format!("{:016x}.jsonl", fnv64(category.as_bytes()));
    config.join(DIR_NAME).join(name)
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Line {
    Head(Head),
    Move(Step),
    /// The move before it did not happen.
    Not,
    End,
}

fn line(line: &Line) -> io::Result<Vec<u8>> {
    let mut bytes = serde_json::to_vec(line).map_err(io::Error::other)?;
    bytes.push(b'\n');
    Ok(bytes)
}

/// Names of folders, nothing else, and the folder itself keeps its name.
fn is_sound(step: &Step) -> bool {
    let plain = |name: &String| {
        let mut parts = Path::new(name).components();
        matches!(parts.next(), Some(Component::Normal(n)) if n == name.as_str())
            && parts.next().is_none()
    };
    step.from.last() == step.to.last()
        && !step.to.is_empty()
        && step.from.iter().chain(&step.to).all(plain)
}

/// The last run of `category`, if its folder is still `base`.
pub fn read(config: &Path, category: &str, base: &Path) -> Option<Journal> {
    let file = file_of(config, category);
    let meta = fs::symlink_metadata(&file).ok()?;
    if !meta.is_file() || meta.len() > MAX_BYTES {
        return None;
    }
    let text = fs::read(&file).ok()?;
    let mut lines = text
        .split(|b| *b == b'\n')
        .filter_map(|l| serde_json::from_slice::<Line>(l).ok());
    let Some(Line::Head(head)) = lines.next() else {
        return None;
    };
    if head.version != VERSION || head.category != category || Path::new(&head.base) != base {
        return None;
    }
    let mut journal = Journal {
        head,
        steps: Vec::new(),
        ended: false,
    };
    for line in lines {
        match line {
            Line::Move(step) => journal.steps.push(step),
            Line::Not => drop(journal.steps.pop()),
            Line::End => journal.ended = true,
            Line::Head(_) => {}
        }
    }
    journal.steps.retain(is_sound);
    (!journal.steps.is_empty()).then_some(journal)
}

/// Keeps only the steps `stays` says yes to; without any the file goes.
pub fn retain(
    config: &Path,
    category: &str,
    base: &Path,
    stays: &dyn Fn(&Step) -> bool,
) -> io::Result<()> {
    let Some(mut journal) = read(config, category, base) else {
        return Ok(());
    };
    journal.steps.retain(|s| stays(s));
    let file = file_of(config, category);
    if journal.steps.is_empty() {
        return fs::remove_file(file);
    }
    let mut out = line(&Line::Head(journal.head))?;
    for step in journal.steps {
        out.extend(line(&Line::Move(step))?);
    }
    if journal.ended {
        out.extend(line(&Line::End)?);
    }
    write_atomic(&file, &out)
}

/// Writes down a run.
pub struct Writer {
    file: PathBuf,
    head: Head,
    /// The file is there and this run goes on in it.
    goes_on: bool,
    /// Open since the first step.
    out: Option<fs::File>,
    unsynced: usize,
}

impl Writer {
    pub fn new(config: &Path, head: Head) -> Writer {
        let last = read(config, &head.category, Path::new(&head.base));
        Writer {
            file: file_of(config, &head.category),
            goes_on: last.is_some_and(|j| {
                !j.ended
                    && j.head.kind == head.kind
                    // where new folders go does not matter to books that are taken back
                    && (head.kind == Kind::Books
                        || (j.head.area == head.area && j.head.shape == head.shape))
            }),
            head,
            out: None,
            unsynced: 0,
        }
    }

    fn open(&mut self) -> io::Result<&mut fs::File> {
        if self.out.is_none() {
            if !self.goes_on {
                write_atomic(&self.file, &line(&Line::Head(self.head.clone()))?)?;
            }
            let mut out = fs::File::options().append(true).open(&self.file)?;
            // the line before may be torn
            out.write_all(b"\n")?;
            self.out = Some(out);
        }
        self.out
            .as_mut()
            .ok_or_else(|| io::Error::other("the journal is not open"))
    }

    /// `step` is about to be carried out. On an error it must not be.
    pub fn will_move(&mut self, step: &Step) -> io::Result<()> {
        let bytes = line(&Line::Move(step.clone()))?;
        self.open()?.write_all(&bytes)?;
        self.unsynced += 1;
        if self.unsynced >= SYNC_EVERY {
            self.unsynced = 0;
            self.open()?.sync_data()?;
        }
        Ok(())
    }

    /// The step of the last [`Self::will_move`] was not carried out.
    pub fn did_not(&mut self) {
        self.add(&Line::Not);
    }

    /// The run is over: the next one starts a new file.
    pub fn end(&mut self) {
        self.add(&Line::End);
        if let Some(out) = &self.out {
            let _ = out.sync_data();
        }
    }

    /// A line that is only of use when there are steps. Without it the next look finds out.
    fn add(&mut self, what: &Line) {
        if let (Some(out), Ok(bytes)) = (&mut self.out, line(what)) {
            let _ = out.write_all(&bytes);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn head(area: &str, shape: Shape) -> Head {
        Head {
            version: VERSION,
            category: "c1".into(),
            base: "/lib/Größe".into(),
            kind: Kind::Folders,
            area: area.into(),
            shape,
            started_ms: 5,
        }
    }

    fn step(from: &str, to: &str) -> Step {
        let split = |s: &str| s.split('/').map(str::to_owned).collect();
        Step {
            from: split(from),
            to: split(to),
        }
    }

    fn load(config: &Path) -> Option<Journal> {
        read(config, "c1", Path::new("/lib/Größe"))
    }

    #[test]
    fn what_was_moved_is_there_after_a_restart() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(load(dir.path()), None);
        let mut w = Writer::new(dir.path(), head("_deu", Shape::Letters1));
        let (a, b, c) = (
            step("_deu/a/ab/Abrax", "_deu/a/Abrax"),
            step("_deu/o/ol/Öland 🦸", "_deu/o/Öland 🦸"),
            step("_deu/x/xy/Xyz", "_deu/x/Xyz"),
        );
        w.will_move(&a).unwrap();
        w.will_move(&b).unwrap();
        w.did_not();
        w.will_move(&c).unwrap();
        // the process dies here
        let there = load(dir.path()).unwrap();
        assert_eq!(there.head, head("_deu", Shape::Letters1));
        assert_eq!(there.steps, [a, c]);
        assert!(!there.ended);
        w.end();
        assert!(load(dir.path()).unwrap().ended);
        // another category, another folder: not its business
        assert_eq!(read(dir.path(), "c2", Path::new("/lib/Größe")), None);
        assert_eq!(read(dir.path(), "c1", Path::new("/lib/other")), None);
    }

    #[test]
    fn a_stopped_run_goes_on_and_a_finished_one_is_replaced_by_the_first_move() {
        let dir = tempfile::tempdir().unwrap();
        let steps = |n: usize| -> Vec<Step> {
            (0..n)
                .map(|i| step(&format!("a/a{i}"), &format!("a{i}")))
                .collect()
        };
        let all = steps(4);
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        w.will_move(&all[0]).unwrap();
        w.will_move(&all[1]).unwrap();
        // the same aim: one run in two parts
        let later = Head {
            started_ms: 9,
            ..head("", Shape::Series)
        };
        let mut w = Writer::new(dir.path(), later.clone());
        w.will_move(&all[2]).unwrap();
        w.end();
        let there = load(dir.path()).unwrap();
        assert_eq!(there.steps, all[..3]);
        assert!(there.ended);
        // a new run that moves nothing leaves the last one alone
        let mut w = Writer::new(dir.path(), later.clone());
        w.end();
        assert_eq!(load(dir.path()).unwrap(), there);
        let mut w = Writer::new(dir.path(), later.clone());
        w.will_move(&all[3]).unwrap();
        assert_eq!(load(dir.path()).unwrap().steps, all[3..]);
        // another aim: a new file as well, stopped or not
        let mut w = Writer::new(dir.path(), head("", Shape::Letters2));
        w.will_move(&all[0]).unwrap();
        assert_eq!(load(dir.path()).unwrap().steps, all[..1]);
    }

    /// Books and folders are two aims (design 023 E11), and a file of 1.6 is about folders.
    #[test]
    fn a_run_with_books_is_another_one() {
        let dir = tempfile::tempdir().unwrap();
        let books = |shape| Head {
            kind: Kind::Books,
            ..head("", shape)
        };
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        w.will_move(&step("a/ab", "ab")).unwrap();
        let file = file_of(dir.path(), "c1");
        let old = fs::read_to_string(&file).unwrap();
        fs::write(&file, old.replace("\"kind\":\"folders\",", "")).unwrap();
        assert_eq!(load(dir.path()).unwrap().head.kind, Kind::Folders);
        // the stopped run with folders is not gone on with
        let mut w = Writer::new(dir.path(), books(Shape::Series));
        w.will_move(&step("b/1/1.cbz", "b/1.cbz")).unwrap();
        assert_eq!(load(dir.path()).unwrap().steps.len(), 1);
        // … the one with books is, whatever new folders look like
        let mut w = Writer::new(dir.path(), books(Shape::Letters1));
        w.will_move(&step("b/2/2.cbz", "b/2.cbz")).unwrap();
        w.end();
        let there = load(dir.path()).unwrap();
        assert_eq!((there.steps.len(), there.head.kind), (2, Kind::Books));
    }

    #[test]
    fn a_torn_line_costs_only_itself() {
        let dir = tempfile::tempdir().unwrap();
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        w.will_move(&step("a/ab", "ab")).unwrap();
        let file = file_of(dir.path(), "c1");
        let mut text = fs::read_to_string(&file).unwrap();
        text.push_str("{\"move\":{\"from\":[\"b\",");
        fs::write(&file, &text).unwrap();
        assert_eq!(load(dir.path()).unwrap().steps.len(), 1);
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        w.will_move(&step("c/cd", "cd")).unwrap();
        assert_eq!(
            load(dir.path()).unwrap().steps,
            [step("a/ab", "ab"), step("c/cd", "cd")]
        );
    }

    #[test]
    fn names_that_lead_elsewhere_are_dropped() {
        let dir = tempfile::tempdir().unwrap();
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        for (from, to) in [
            ("a/ab", "../ab"),
            ("a/ab", "ab/../../ab"),
            ("/etc", "etc"),
            ("a//ab", "ab"),
            ("a/.", "."),
            // the folder never gets another name
            ("a/ab", "cd"),
            ("a/ok", "ok"),
        ] {
            w.will_move(&step(from, to)).unwrap();
        }
        w.will_move(&Step {
            from: vec!["a".into(), "b/../../c".into()],
            to: vec!["b/../../c".into()],
        })
        .unwrap();
        assert_eq!(load(dir.path()).unwrap().steps, [step("a/ok", "ok")]);
        // no journal at all
        let file = file_of(dir.path(), "c1");
        for text in [
            "",
            "nope",
            "\"end\"\n",
            "{\"move\":{\"from\":[\"a\"],\"to\":[\"a\"]}}",
        ] {
            fs::write(&file, text).unwrap();
            assert_eq!(load(dir.path()), None, "{text}");
        }
    }

    #[test]
    fn what_was_taken_back_is_struck_off() {
        let dir = tempfile::tempdir().unwrap();
        let base = Path::new("/lib/Größe");
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        w.will_move(&step("a/ab", "ab")).unwrap();
        w.will_move(&step("c/cd", "cd")).unwrap();
        w.end();
        retain(dir.path(), "c1", base, &|s| s.to[0] == "cd").unwrap();
        let there = load(dir.path()).unwrap();
        assert_eq!(there.steps, [step("c/cd", "cd")]);
        assert!(there.ended && there.head == head("", Shape::Series));
        retain(dir.path(), "c1", base, &|_| false).unwrap();
        assert_eq!(load(dir.path()), None);
        assert!(!file_of(dir.path(), "c1").exists());
        retain(dir.path(), "c1", base, &|_| false).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_step_that_cannot_be_written_down_is_an_error() {
        let dir = tempfile::tempdir().unwrap();
        // a file where the folder should be
        fs::write(dir.path().join(DIR_NAME), "x").unwrap();
        let mut w = Writer::new(dir.path(), head("", Shape::Series));
        assert!(w.will_move(&step("a/ab", "ab")).is_err());
    }
}
