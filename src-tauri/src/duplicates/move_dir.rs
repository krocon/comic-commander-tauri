//! The duplicates folder (design 018 E7): copies the user does not want in the library any more
//! are moved there instead of into the trash – with their path below the category. The folder
//! carries a marker ([`MARKER`]); every scan leaves a marked folder out, on every device, so a
//! copy that was moved aside is not found again.
//!
//! - **Rename only.** Never copy and delete: another drive (or another mount of a container)
//!   is an error and the file stays.
//! - **Never over a file that is there.**
//! - The folder must be marked already or be empty: marking a folder that holds books would
//!   make them vanish from the library.

use crate::error::{FsError, FsErrorCode};
use crate::fs_atomic::is_real_dir;
use crate::platform::rename_noreplace;
use std::fs;
use std::io::{self, Write};
use std::path::{Component, Path, PathBuf};

/// The file that marks the duplicates folder.
pub const MARKER: &str = ".cc-duplicates";
pub const MARKER_TEXT: &str =
    "Comic Commander moves duplicates here. Its scans leave this folder out.\n";
/// The file that marks the import folder (design 021 E2).
pub const IMPORT_MARKER: &str = ".cc-imports";

/// A folder the scans leave out: what marks it and which folder may get the mark.
pub struct Kind {
    pub marker: &'static str,
    text: &'static str,
    /// The code of a folder that is refused.
    code: FsErrorCode,
    /// May hold books already when it is marked for the first time.
    may_hold: fn(&Path) -> bool,
}

pub const DUPLICATES: Kind = Kind {
    marker: MARKER,
    text: MARKER_TEXT,
    code: FsErrorCode::InvalidMoveDir,
    may_hold: |_| false,
};

/// Whoever made `_Imports` has perhaps put books into it before the server knew of it. A slip
/// (`/comics/_deu`) must not make a whole branch vanish from the library.
pub const IMPORTS: Kind = Kind {
    marker: IMPORT_MARKER,
    text: "Comic Commander files the books in here into the library. Its scans leave this folder out.\n",
    code: FsErrorCode::InvalidImportDir,
    may_hold: |dir| {
        dir.file_name()
            .is_some_and(|n| n.to_string_lossy().to_lowercase().contains("import"))
    },
};

/// The name of a file that marks a folder scans leave out.
pub fn is_marker(name: &std::ffi::OsStr) -> bool {
    name == MARKER || name == IMPORT_MARKER
}

fn refused(message: &str, path: &Path) -> FsError {
    FsError::new(FsErrorCode::InvalidMoveDir, message, Some(path))
}

/// The code of a failed move or a folder that could not be made.
pub fn code_of(e: &io::Error) -> FsErrorCode {
    match e.kind() {
        io::ErrorKind::AlreadyExists => FsErrorCode::AlreadyExists,
        io::ErrorKind::CrossesDevices => FsErrorCode::OtherDrive,
        io::ErrorKind::ReadOnlyFilesystem => FsErrorCode::ReadOnly,
        io::ErrorKind::PermissionDenied => FsErrorCode::PermissionDenied,
        io::ErrorKind::NotFound => FsErrorCode::NotFound,
        _ => FsErrorCode::MoveFailed,
    }
}

fn failed(e: &io::Error, path: &Path) -> FsError {
    FsError::new(code_of(e), e.to_string(), Some(path))
}

/// Holds the marker: a regular file, not a link.
fn has_marker(dir: &Path, marker: &str) -> bool {
    fs::symlink_metadata(dir.join(marker)).is_ok_and(|m| m.is_file())
}

fn is_marked(dir: &Path) -> bool {
    has_marker(dir, MARKER)
}

/// Nothing in it but hidden entries (`.DS_Store`).
fn is_empty(dir: &Path) -> io::Result<bool> {
    for entry in fs::read_dir(dir)? {
        if !entry?.file_name().to_string_lossy().starts_with('.') {
            return Ok(false);
        }
    }
    Ok(true)
}

/// Checks the folder `target` and marks it. `create`: make it when it is missing (the desktop
/// app; a server wants it to be there). `categories`: the folders of the categories – the
/// duplicates folder is none of them and holds none. `own`: folders of the app itself (config,
/// cache) – no overlap in either direction. Returns the real place of the folder.
pub fn prepare(
    target: &Path,
    create: bool,
    categories: &[PathBuf],
    own: &[&Path],
) -> Result<PathBuf, FsError> {
    prepare_as(&DUPLICATES, target, create, categories, own)
}

/// [`prepare`] for a folder of the given kind.
pub fn prepare_as(
    kind: &Kind,
    target: &Path,
    create: bool,
    categories: &[PathBuf],
    own: &[&Path],
) -> Result<PathBuf, FsError> {
    let refused = |message: &str, path: &Path| FsError::new(kind.code, message, Some(path));
    let plain = |c: Component| !matches!(c, Component::ParentDir | Component::CurDir);
    if !target.is_absolute() || !target.components().all(plain) {
        return Err(refused("not an absolute path", target));
    }
    if create && fs::symlink_metadata(target).is_err() {
        // only the folder itself: a missing parent is more likely an unplugged drive
        fs::create_dir(target).map_err(|e| failed(&e, target))?;
    }
    if !is_real_dir(target) {
        return Err(refused("not a folder (or a link to one)", target));
    }
    let real = fs::canonicalize(target).map_err(|e| failed(&e, target))?;
    // both by their text and by where they really are
    let real_of = |p: &Path| fs::canonicalize(p).unwrap_or_else(|_| p.to_path_buf());
    for category in categories {
        if real_of(category).starts_with(&real) || category.starts_with(target) {
            return Err(refused("a category lies in this folder", target));
        }
    }
    for dir in own {
        let dir = real_of(dir);
        if dir.starts_with(&real) || real.starts_with(&dir) {
            return Err(refused("this folder belongs to the app", target));
        }
    }
    if !has_marker(&real, kind.marker) {
        if !(kind.may_hold)(target) && !is_empty(&real).map_err(|e| failed(&e, target))? {
            return Err(refused("the folder is not empty", target));
        }
        fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(real.join(kind.marker))
            .and_then(|mut f| f.write_all(kind.text.as_bytes()))
            .map_err(|e| failed(&e, target))?;
    }
    Ok(real)
}

/// Makes the folders of `rel` (folders only) below `target`, one by one: none of them may be a
/// link. The ones it made go to `made`.
fn folders_below(target: &Path, rel: &Path, made: &mut Vec<PathBuf>) -> io::Result<PathBuf> {
    let mut dir = target.to_path_buf();
    for part in rel.components() {
        let Component::Normal(name) = part else {
            return Err(io::Error::from(io::ErrorKind::InvalidInput));
        };
        dir.push(name);
        match fs::create_dir(&dir) {
            Ok(()) => made.push(dir.clone()),
            Err(_) if is_real_dir(&dir) => {}
            Err(e) => return Err(e),
        }
    }
    Ok(dir)
}

/// Moves the regular file `from` to `target`/`rel`. `target` was checked by [`prepare`]. On any
/// error the file is where it was, and folders made for it are gone again.
pub fn move_into(target: &Path, rel: &Path, from: &Path) -> Result<(), FsError> {
    // the marker is gone: an unmounted drive, another folder – nothing is moved blindly
    if !is_marked(target) {
        return Err(refused("the folder lost its marker", target));
    }
    carry(target, rel, from)
}

/// [`move_into`] for a folder without a marker: the library itself (design 021). Renames only,
/// never over a file that is there, through no link.
pub fn carry(target: &Path, rel: &Path, from: &Path) -> Result<(), FsError> {
    carry_what(target, rel, from, |meta| meta.is_file())
}

/// [`carry`] for a folder with everything in it (design 022).
pub fn carry_folder(target: &Path, rel: &Path, from: &Path) -> Result<(), FsError> {
    carry_what(target, rel, from, |meta| meta.is_dir())
}

/// A folder on several disks that a file system shows as one (Unraid's shfs, mergerfs) may move
/// on some of them only: `to` is there then, and `from` still is. Brings the rest along, entry
/// by entry – renames only, and nothing takes the place of what is there. `true`: nothing is
/// left at `from`.
pub fn carry_rest(from: &Path, to: &Path) -> bool {
    rest(from, to, MAX_DEPTH);
    matches!(fs::symlink_metadata(from), Err(e) if e.kind() == io::ErrorKind::NotFound)
}

/// Deeper than any path the systems allow.
const MAX_DEPTH: usize = 512;

fn rest(from: &Path, to: &Path, depth: usize) {
    let Ok(entries) = fs::read_dir(from) else {
        return;
    };
    // read to its end first: what moves would disturb the list
    let names: Vec<_> = entries.flatten().map(|e| e.file_name()).collect();
    for name in names {
        let (from, to) = (from.join(&name), to.join(&name));
        // an error leaves the entry where it is, and with it the folder
        let _ = rename_noreplace(&from, &to);
        if depth > 0 && is_real_dir(&from) && is_real_dir(&to) {
            rest(&from, &to, depth - 1);
        }
    }
    let _ = fs::remove_dir(from);
}

fn carry_what(
    target: &Path,
    rel: &Path,
    from: &Path,
    wanted: impl Fn(&fs::Metadata) -> bool,
) -> Result<(), FsError> {
    let meta = fs::symlink_metadata(from).map_err(|e| failed(&e, from))?;
    if !wanted(&meta) {
        // a link moved elsewhere may lead nowhere
        return Err(FsError::new(
            FsErrorCode::MoveFailed,
            "a link, or not what was expected",
            Some(from),
        ));
    }
    let Some(name) = rel.file_name() else {
        return Err(refused("no file name", from));
    };
    let mut made = Vec::new();
    let moved = folders_below(target, rel.parent().unwrap_or(Path::new("")), &mut made)
        .and_then(|dir| rename_noreplace(from, &dir.join(name)));
    if let Err(e) = moved {
        for dir in made.iter().rev() {
            // only empty ones: `remove_dir` takes nothing with it
            let _ = fs::remove_dir(dir);
        }
        return Err(failed(&e, from));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Place {
        _tmp: tempfile::TempDir,
        base: PathBuf,
        lib: PathBuf,
    }

    fn place() -> Place {
        let tmp = tempfile::tempdir().unwrap();
        let base = fs::canonicalize(tmp.path()).unwrap();
        let lib = base.join("Größe 🦸");
        fs::create_dir(&lib).unwrap();
        Place {
            _tmp: tmp,
            base,
            lib,
        }
    }

    fn code(r: Result<PathBuf, FsError>) -> FsErrorCode {
        r.unwrap_err().code
    }

    #[test]
    fn the_rest_of_a_folder_follows_and_replaces_nothing() {
        let p = place();
        let (from, to) = (p.lib.join("a/as/Asterix"), p.lib.join("Asterix"));
        let write = |f: PathBuf, text: &str| {
            fs::create_dir_all(f.parent().unwrap()).unwrap();
            fs::write(f, text).unwrap();
        };
        write(to.join("01.cbz"), "disk 2");
        write(to.join("Specials/90.cbz"), "disk 2");
        write(from.join("02.cbz"), "disk 1");
        write(from.join("Specials/91.cbz"), "disk 1");
        write(from.join("Größe 🦸/tief/92.cbz"), "disk 1");
        assert!(carry_rest(&from, &to));
        assert!(!from.exists() && from.parent().unwrap().is_dir());
        for f in [
            "01.cbz",
            "02.cbz",
            "Specials/90.cbz",
            "Specials/91.cbz",
            "Größe 🦸/tief/92.cbz",
        ] {
            assert!(to.join(f).is_file(), "{f}");
        }
        // the same name on both disks: both stay
        write(from.join("Specials/90.cbz"), "disk 1");
        write(from.join("03.cbz"), "disk 1");
        assert!(!carry_rest(&from, &to));
        assert_eq!(
            fs::read_to_string(from.join("Specials/90.cbz")).unwrap(),
            "disk 1"
        );
        assert_eq!(
            fs::read_to_string(to.join("Specials/90.cbz")).unwrap(),
            "disk 2"
        );
        assert!(to.join("03.cbz").is_file() && !from.join("03.cbz").exists());
    }

    /// What lies behind a link is no part of the folder; the link itself is.
    #[cfg(unix)]
    #[test]
    fn the_rest_of_a_folder_goes_through_no_link() {
        let p = place();
        let (from, to) = (p.lib.join("a/X"), p.lib.join("X"));
        let elsewhere = p.base.join("elsewhere");
        for dir in [&from, &to, &elsewhere] {
            fs::create_dir_all(dir).unwrap();
        }
        fs::write(elsewhere.join("f"), "").unwrap();
        std::os::unix::fs::symlink(&elsewhere, from.join("link")).unwrap();
        fs::create_dir(from.join("sub")).unwrap();
        fs::write(from.join("sub/f"), "").unwrap();
        std::os::unix::fs::symlink(&elsewhere, to.join("sub")).unwrap();
        assert!(!carry_rest(&from, &to));
        assert!(fs::read_link(to.join("link")).is_ok() && elsewhere.join("f").is_file());
        assert!(from.join("sub/f").is_file());
    }

    #[test]
    fn a_folder_is_made_marked_and_taken_again() {
        let p = place();
        let dir = p.base.join("Dubletten");
        let own = p.base.join("config");
        let cats = [p.lib.clone()];
        assert_eq!(
            code(prepare(&dir, false, &cats, &[&own])),
            FsErrorCode::InvalidMoveDir,
            "a server wants it to be there"
        );
        assert_eq!(prepare(&dir, true, &cats, &[&own]).unwrap(), dir);
        assert_eq!(
            fs::read_to_string(dir.join(MARKER)).unwrap(),
            MARKER_TEXT,
            "marked"
        );
        // marked: it may hold books now
        fs::write(dir.join("x.cbz"), "x").unwrap();
        assert!(prepare(&dir, false, &cats, &[&own]).is_ok());
        // inside a category it works the same
        assert!(prepare(&p.lib.join("_Dubletten"), true, &cats, &[&own]).is_ok());
    }

    #[test]
    fn folders_that_hold_something_else_are_refused() {
        let p = place();
        let cats = [p.lib.clone()];
        let bad = |dir: &Path, own: &[&Path]| code(prepare(dir, false, &cats, own));
        // books would vanish from the library
        let full = p.lib.join("Serie");
        fs::create_dir(&full).unwrap();
        fs::write(full.join("1.cbz"), "x").unwrap();
        assert_eq!(bad(&full, &[]), FsErrorCode::InvalidMoveDir);
        assert!(!full.join(MARKER).exists());
        // the category itself, a folder around it
        assert_eq!(bad(&p.lib, &[]), FsErrorCode::InvalidMoveDir);
        assert_eq!(bad(&p.base, &[]), FsErrorCode::InvalidMoveDir);
        // the folders of the app, in both directions
        let own = p.base.join("config");
        fs::create_dir_all(own.join("cache")).unwrap();
        assert_eq!(
            bad(&own.join("cache"), &[&own]),
            FsErrorCode::InvalidMoveDir
        );
        assert_eq!(
            bad(&own, &[&own.join("cache")]),
            FsErrorCode::InvalidMoveDir
        );
        // no absolute path, a way up, a file
        assert_eq!(bad(Path::new("x"), &[]), FsErrorCode::InvalidMoveDir);
        assert_eq!(
            bad(&p.base.join("a").join("..").join("b"), &[]),
            FsErrorCode::InvalidMoveDir
        );
        assert_eq!(bad(&full.join("1.cbz"), &[]), FsErrorCode::InvalidMoveDir);
        // `.DS_Store` is nothing
        let nearly = p.base.join("leer");
        fs::create_dir(&nearly).unwrap();
        fs::write(nearly.join(".DS_Store"), "x").unwrap();
        assert!(prepare(&nearly, false, &cats, &[]).is_ok());
    }

    #[test]
    fn the_import_folder_may_hold_books_when_it_is_called_like_one() {
        let p = place();
        let cats = [p.lib.clone()];
        let imports = p.lib.join("_Imports");
        fs::create_dir(&imports).unwrap();
        fs::write(imports.join("new.cbz"), "x").unwrap();
        let take = |dir: &Path| prepare_as(&IMPORTS, dir, true, &cats, &[]);
        assert_eq!(take(&imports).unwrap(), imports);
        assert!(imports.join(IMPORT_MARKER).is_file());
        // a slip: the books of a branch would vanish from the library
        let branch = p.lib.join("_deu");
        fs::create_dir(&branch).unwrap();
        fs::write(branch.join("1.cbz"), "x").unwrap();
        assert_eq!(code(take(&branch)), FsErrorCode::InvalidImportDir);
        assert_eq!(code(take(&p.lib)), FsErrorCode::InvalidImportDir);
        assert!(!branch.join(IMPORT_MARKER).exists() && !p.lib.join(IMPORT_MARKER).exists());
        // it is made when it is missing, and the marker of the one is not that of the other
        assert!(take(&p.lib.join("Neu")).is_ok());
        assert_eq!(
            code(prepare(&imports, false, &cats, &[])),
            FsErrorCode::InvalidMoveDir
        );
    }

    #[cfg(unix)]
    #[test]
    fn links_are_no_duplicates_folder_and_no_folder_in_it() {
        let p = place();
        let real = p.base.join("real");
        fs::create_dir(&real).unwrap();
        let link = p.base.join("link");
        std::os::unix::fs::symlink(&real, &link).unwrap();
        assert_eq!(
            code(prepare(&link, true, &[], &[])),
            FsErrorCode::InvalidMoveDir
        );
        // a link planted below the folder leads nowhere
        let dir = prepare(&real, false, &[], &[]).unwrap();
        let outside = p.base.join("outside");
        fs::create_dir(&outside).unwrap();
        std::os::unix::fs::symlink(&outside, dir.join("sub")).unwrap();
        let book = p.lib.join("a.cbz");
        fs::write(&book, "x").unwrap();
        assert!(move_into(&dir, Path::new("sub/a.cbz"), &book).is_err());
        assert!(book.is_file());
        assert_eq!(fs::read_dir(&outside).unwrap().count(), 0);
        // a book that is a link stays
        let linked = p.lib.join("b.cbz");
        std::os::unix::fs::symlink("a.cbz", &linked).unwrap();
        assert_eq!(
            move_into(&dir, Path::new("b.cbz"), &linked)
                .unwrap_err()
                .code,
            FsErrorCode::MoveFailed
        );
        assert!(fs::symlink_metadata(&linked).is_ok());
    }

    #[test]
    fn a_book_moves_with_its_folders_and_never_over_another() {
        let p = place();
        let dir = prepare(&p.base.join("Dubletten"), true, &[], &[]).unwrap();
        let book = p.lib.join("Bänd 1.cbz");
        fs::write(&book, "one").unwrap();
        let rel = Path::new("Serie ä").join("Bänd 1.cbz");
        move_into(&dir, &rel, &book).unwrap();
        assert!(!book.exists());
        assert_eq!(fs::read_to_string(dir.join(&rel)).unwrap(), "one");
        // taken
        fs::write(&book, "two").unwrap();
        assert_eq!(
            move_into(&dir, &rel, &book).unwrap_err().code,
            FsErrorCode::AlreadyExists
        );
        assert_eq!(fs::read_to_string(&book).unwrap(), "two");
        assert_eq!(fs::read_to_string(dir.join(&rel)).unwrap(), "one");
        // a name that leads out
        for bad in ["../x.cbz", "a/../../x.cbz"] {
            assert!(move_into(&dir, Path::new(bad), &book).is_err(), "{bad}");
        }
        // missing: no empty folders are left behind
        assert_eq!(
            move_into(&dir, Path::new("neu/x.cbz"), &p.lib.join("weg.cbz"))
                .unwrap_err()
                .code,
            FsErrorCode::NotFound
        );
        assert!(!dir.join("neu").exists());
        // without its marker the folder takes nothing
        fs::remove_file(dir.join(MARKER)).unwrap();
        assert_eq!(
            move_into(&dir, Path::new("neu/x.cbz"), &book)
                .unwrap_err()
                .code,
            FsErrorCode::InvalidMoveDir
        );
        assert!(book.is_file());
    }

    #[test]
    fn the_reason_of_a_failed_move_has_a_code_of_its_own() {
        let of = |k: io::ErrorKind| code_of(&io::Error::from(k));
        assert_eq!(of(io::ErrorKind::CrossesDevices), FsErrorCode::OtherDrive);
        assert_eq!(of(io::ErrorKind::ReadOnlyFilesystem), FsErrorCode::ReadOnly);
        assert_eq!(of(io::ErrorKind::AlreadyExists), FsErrorCode::AlreadyExists);
        assert_eq!(of(io::ErrorKind::Other), FsErrorCode::MoveFailed);
    }

    /// Another drive for real: needs a second file system, given as `CC_TEST_OTHER_DRIVE`
    /// (a mounted disk image): `cargo test --lib other_drive -- --ignored`.
    #[test]
    #[ignore]
    fn another_drive_is_refused_and_the_file_stays() {
        let other = PathBuf::from(std::env::var("CC_TEST_OTHER_DRIVE").unwrap());
        let p = place();
        let dir = prepare(&other.join("cc-dubletten"), true, &[], &[]).unwrap();
        let book = p.lib.join("a.cbz");
        fs::write(&book, "x").unwrap();
        assert_eq!(
            move_into(&dir, Path::new("sub/a.cbz"), &book)
                .unwrap_err()
                .code,
            FsErrorCode::OtherDrive
        );
        assert!(book.is_file() && !dir.join("sub").exists());
    }
}
