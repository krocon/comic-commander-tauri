//! The clean-up as a shell script (design 018 C.4): the user reads it and runs it where the
//! library lies. The app never runs a script. Built here as a pure function: paths come in from
//! the registry, text goes out.
//!
//! - POSIX `sh`, LF, UTF-8; made for GNU, BSD (macOS) and BusyBox tools.
//! - Every path stands in single quotes ([`quote`]). Names with control characters – a line
//!   break above all – or with characters that turn the reading direction do not go into the
//!   script at all; the header lists them.
//! - Every step checks first: the book that stays and the copy are there and as large as shown,
//!   they are not the same file, and copies with the same bytes are compared once more. A copy
//!   the search judged by its twin ([`Copy::twin`]) is compared with that one, and goes first.
//! - Copies are moved into a folder of the user's choice; `rm` only when that was chosen.

use super::move_dir::{MARKER, MARKER_TEXT};
use crate::error::{FsError, FsErrorCode};
use serde::{Deserialize, Serialize};
use std::fmt::Write as _;

/// Largest script (design 018 E15).
pub const MAX_BYTES: usize = 32 << 20;
/// Longest target or beginning of a path.
const MAX_PATH: usize = 4096;
/// Names left out that the header lists.
const MAX_LISTED: usize = 50;
/// Steps the preview shows.
pub const SAMPLE_STEPS: usize = 3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Move,
    Delete,
}

/// „Replace the beginning A by B“: the library has another name where the script runs.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Replace {
    pub from: String,
    pub to: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Options {
    pub action: Action,
    /// The folder the copies go to, as the script sees it. Not used for [`Action::Delete`].
    #[serde(default)]
    pub target: String,
    #[serde(default)]
    pub replace: Option<Replace>,
}

/// A book with its path (`/` between the folders) and its size as shown.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Book {
    pub path: String,
    pub size: u64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Cover {
    pub path: String,
    /// Below the folder of the category.
    pub rel: String,
    /// Other books that use the same image: it goes when none of them is left.
    pub others: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Copy {
    pub book: Book,
    /// Below the folder of the category.
    pub rel: String,
    /// The bytes are the same as those of the book that stays.
    pub identical: bool,
    /// The search looked at the pages of this book instead: size, beginning and end are the
    /// same. Only if all bytes are does what it found hold for the copy, too.
    pub twin: Option<Book>,
    pub covers: Vec<Cover>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Group {
    pub keep: Book,
    pub copies: Vec<Copy>,
}

/// What the frontend gets (= TS `DupScript`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Script {
    /// The whole script – or, as a preview, its first steps.
    pub text: String,
    /// Copies in the script and their bytes.
    pub copies: usize,
    pub bytes: u64,
    /// Copies left out: a name that cannot stand in a script.
    pub skipped: usize,
    /// Paths the beginning to replace was not found in.
    pub unmatched: usize,
    /// Size of the whole script.
    pub size: usize,
}

fn invalid(message: &str) -> FsError {
    FsError::new(FsErrorCode::InvalidExport, message, None)
}

/// `s` as one word of the shell, whatever is in it.
pub fn quote(s: &str) -> String {
    format!("'{}'", s.replace('\'', r"'\''"))
}

/// Control characters break lines or hide what a line does; the marks for the direction of
/// writing make a line read differently from what it is.
pub fn speakable(s: &str) -> bool {
    !s.chars().any(|c| {
        c.is_control()
            || matches!(
                c,
                '\u{2028}' | '\u{2029}' | '\u{200e}' | '\u{200f}' | '\u{061c}'
            )
            || ('\u{202a}'..='\u{202e}').contains(&c)
            || ('\u{2066}'..='\u{2069}').contains(&c)
    })
}

/// The step for `copy` can stand in a script: every name in it is [`speakable`].
pub fn can_stand(keep: &Book, copy: &Copy) -> bool {
    [Some(keep), Some(&copy.book), copy.twin.as_ref()]
        .into_iter()
        .flatten()
        .all(|b| speakable(&b.path))
}

/// Text for a comment line: whatever could end the line is written as `\n`, `\u{…}`.
fn comment(s: &str) -> String {
    if speakable(s) {
        s.to_owned()
    } else {
        s.escape_default().collect()
    }
}

/// An absolute path for the script, without a separator at its end.
fn absolute(text: &str) -> Result<String, FsError> {
    let path = text.trim_end_matches('/');
    let drive = path.as_bytes();
    let rooted = path.starts_with('/')
        || (drive.len() > 3
            && drive[0].is_ascii_alphabetic()
            && drive[1] == b':'
            && drive[2] == b'/');
    if !rooted || path.len() > MAX_PATH || !speakable(path) {
        return Err(invalid("not an absolute path"));
    }
    if path.split('/').any(|part| part == ".." || part == ".") {
        return Err(invalid("a path with . or .."));
    }
    Ok(path.to_owned())
}

/// Replaces the beginning of paths and counts those that have another one.
struct Prefix {
    replace: Option<(String, String)>,
    unmatched: usize,
}

impl Prefix {
    fn new(replace: Option<&Replace>) -> Result<Self, FsError> {
        let replace = match replace {
            Some(r) if !r.from.is_empty() => {
                // as the paths of the books are written here
                let from = if cfg!(windows) {
                    r.from.replace('\\', "/")
                } else {
                    r.from.clone()
                };
                Some((from.trim_end_matches('/').to_owned(), absolute(&r.to)?))
            }
            _ => None,
        };
        Ok(Self {
            replace,
            unmatched: 0,
        })
    }

    fn apply(&mut self, path: &str) -> String {
        let Some((from, to)) = &self.replace else {
            return path.to_owned();
        };
        // whole folders only: `/comics` is no beginning of `/comics2/a`
        match path.strip_prefix(from.as_str()) {
            Some(rest) if rest.starts_with('/') => format!("{to}{rest}"),
            _ => {
                self.unmatched += 1;
                path.to_owned()
            }
        }
    }
}

const HEAD: &str = r##"set -u

moved=0
left=0

skip() {
  left=$((left + 1))
  printf 'left:  %s (%s)\n' "$1" "$2"
}

# a regular file of exactly this many bytes (find knows this on every system, stat does not)
is_shown() {
  [ -n "$(find "$1" -prune -type f -size "$2"c 2>/dev/null)" ]
}

inode() {
  ls -di "$1" 2>/dev/null | sed -n '1s/^ *\([0-9]*\).*/\1/p'
}

# may_go <same|other> <book that stays> <its size> <copy> <its size>
may_go() {
  if ! is_shown "$2" "$3"; then
    skip "$4" 'the book that stays is missing or has changed'
    return 1
  fi
  if ! is_shown "$4" "$5"; then
    skip "$4" 'it is missing or has changed'
    return 1
  fi
  if [ "$(inode "$2")" = "$(inode "$4")" ]; then
    skip "$4" 'it is the same file as the book that stays'
    return 1
  fi
  if [ "$1" = same ] && ! cmp -s "$2" "$4"; then
    skip "$4" 'its contents differ from the book that stays'
    return 1
  fi
}

# twin <copy> <the book of the same bytes the search looked at> <its size>
twin() {
  if ! is_shown "$2" "$3" || ! cmp -s "$1" "$2"; then
    skip "$1" 'its contents differ from the book the search compared'
    return 1
  fi
}

# gone <book that stays> <its size>: counts, and stops if the wrong file is missing
gone() {
  moved=$((moved + 1))
  if ! is_shown "$1" "$2"; then
    printf 'STOPPED: %s is missing now\n' "$1" >&2
    exit 1
  fi
}

"##;

const MOVE: &str = r##"# drive <folder>: where the drive it lies on is mounted
drive() {
  df -P "$1" 2>/dev/null | sed -n '2s/^.*% *//p'
}

# put <file> <name below the target>: never over something that is there
put() {
  to=$target/$2
  if [ -e "$to" ] || [ -L "$to" ]; then return 1; fi
  mkdir -p "${to%/*}" || return 1
  mv -n "$1" "$to" || return 1
  [ -e "$to" ] && [ ! -e "$1" ]
}

# copy <same|other> <book that stays> <its size> <copy> <its size> <name below the target>
copy() {
  may_go "$1" "$2" "$3" "$4" "$5" || return 1
  # between two drives mv would copy and delete
  if [ "$(drive "${4%/*}")" != "$(drive "$target")" ]; then
    skip "$4" 'the folder for the copies is on another drive'
    return 1
  fi
  if ! put "$4" "$6"; then
    skip "$4" 'it could not be moved, or something with that name is there already'
    return 1
  fi
  gone "$2" "$3"
}

# cover <image> <name below the target> [other books that use it …]
cover() {
  image=$1
  name=$2
  shift 2
  if [ ! -f "$image" ] || [ -L "$image" ]; then return 0; fi
  for other in "$@"; do
    if [ -e "$other" ] || [ -L "$other" ]; then return 0; fi
  done
  put "$image" "$name" || printf 'cover image left: %s\n' "$image"
}

# only an empty folder or one that was used for this before: scans leave it out
if [ ! -f "$target/@MARKER@" ]; then
  if [ -d "$target" ] && [ -n "$(ls -A "$target" | grep -v '^\.')" ]; then
    printf '%s is not empty\n' "$target" >&2
    exit 1
  fi
  mkdir -p "$target" || exit 1
  printf '%s\n' @TEXT@ > "$target/@MARKER@" || exit 1
fi

"##;

const DELETE: &str = r##"# copy <same|other> <book that stays> <its size> <copy> <its size>
copy() {
  may_go "$1" "$2" "$3" "$4" "$5" || return 1
  rm -f "$4"
  if [ -e "$4" ]; then
    skip "$4" 'it could not be deleted'
    return 1
  fi
  gone "$2" "$3"
}

# cover <image> [other books that use it …]
cover() {
  image=$1
  shift
  if [ ! -f "$image" ] || [ -L "$image" ]; then return 0; fi
  for other in "$@"; do
    if [ -e "$other" ] || [ -L "$other" ]; then return 0; fi
  done
  rm -f "$image"
}

"##;

/// Builds the script. `title`: the name of the category; `date`: when, as text; `preview`: only
/// the first steps as text (the numbers are those of the whole script).
pub fn build(
    groups: &[Group],
    options: &Options,
    title: &str,
    date: &str,
    preview: bool,
) -> Result<Script, FsError> {
    let moving = options.action == Action::Move;
    let target = if moving {
        absolute(&options.target)?
    } else {
        String::new()
    };
    let mut prefix = Prefix::new(options.replace.as_ref())?;
    let mut steps = String::new();
    let mut sample = String::new();
    let (mut copies, mut bytes, mut in_groups) = (0usize, 0u64, 0usize);
    let mut skipped: Vec<&str> = Vec::new();
    for g in groups {
        let before = copies;
        let keep = prefix.apply(&g.keep.path);
        // whoever is compared with a twin goes before the twin does
        let (twins, others): (Vec<_>, Vec<_>) = g.copies.iter().partition(|c| c.twin.is_some());
        for c in twins.into_iter().chain(others) {
            if !can_stand(&g.keep, c) {
                skipped.push(&c.book.path);
                continue;
            }
            let how = if c.identical { "same" } else { "other" };
            let copy = prefix.apply(&c.book.path);
            if let Some(t) = &c.twin {
                let path = quote(&prefix.apply(&t.path));
                let _ = write!(steps, "twin {} {path} {} &&\n  ", quote(&copy), t.size);
            }
            let _ = write!(
                steps,
                "copy {how} {} {} {} {}",
                quote(&keep),
                g.keep.size,
                quote(&copy),
                c.book.size
            );
            if moving {
                let _ = write!(steps, " {}", quote(&c.rel));
            }
            for image in &c.covers {
                let words = [&image.path, &image.rel];
                if !words.into_iter().chain(&image.others).all(|w| speakable(w)) {
                    continue; // a note in no one's way: the image stays
                }
                let _ = write!(steps, " &&\n  cover {}", quote(&prefix.apply(&image.path)));
                if moving {
                    let _ = write!(steps, " {}", quote(&image.rel));
                }
                for other in &image.others {
                    let _ = write!(steps, " {}", quote(&prefix.apply(other)));
                }
            }
            steps.push('\n');
            copies += 1;
            bytes = bytes.saturating_add(c.book.size);
            if copies == SAMPLE_STEPS {
                sample.clone_from(&steps);
            }
            if steps.len() > MAX_BYTES {
                return Err(FsError::new(
                    FsErrorCode::ExportTooLarge,
                    "the script would be too large",
                    None,
                ));
            }
        }
        in_groups += usize::from(copies > before);
    }
    let mut text = String::with_capacity(steps.len() + 8192);
    text.push_str("#!/bin/sh\n# Comic Commander: clean up duplicates\n#\n");
    let _ = writeln!(text, "# Category: {}", comment(title));
    let _ = writeln!(text, "# Created:  {date}");
    let _ = writeln!(
        text,
        "# Copies:   {copies} in {in_groups} groups, {bytes} bytes"
    );
    text.push_str(if moving {
        "# What it does: moves the copies and their cover images into the folder below.\n"
    } else {
        "# What it does: DELETES the copies and their cover images. There is no way back.\n"
    });
    text.push_str(
        "#\n# This is what the search saw at that time. Read the steps, then run it:  sh <this file>\n\
         # A copy that changed since is left where it is; a second run does no harm.\n",
    );
    if !skipped.is_empty() {
        let _ = writeln!(
            text,
            "#\n# Left out, their names cannot stand in a script: {}",
            skipped.len()
        );
        for name in skipped.iter().take(MAX_LISTED) {
            let _ = writeln!(text, "#   {}", comment(name));
        }
        if skipped.len() > MAX_LISTED {
            text.push_str("#   …\n");
        }
    }
    text.push('\n');
    if moving {
        let _ = writeln!(text, "target={}", quote(&target));
    }
    text.push_str(HEAD);
    if moving {
        text.push_str(
            &MOVE
                .replace("@MARKER@", MARKER)
                .replace("@TEXT@", &quote(MARKER_TEXT.trim_end())),
        );
    } else {
        text.push_str(DELETE);
    }
    text.push_str(&steps);
    let done = if moving { "moved" } else { "deleted" };
    let _ = writeln!(
        text,
        "\nprintf '%s copies {done}, %s left\\n' \"$moved\" \"$left\""
    );
    if text.len() > MAX_BYTES {
        return Err(FsError::new(
            FsErrorCode::ExportTooLarge,
            "the script would be too large",
            None,
        ));
    }
    let size = text.len();
    if preview {
        text = if sample.is_empty() { steps } else { sample };
    }
    Ok(Script {
        text,
        copies,
        bytes,
        skipped: skipped.len(),
        unmatched: prefix.unmatched,
        size,
    })
}

#[cfg(test)]
mod tests;
