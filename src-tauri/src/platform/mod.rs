//! Platform code behind functions with one signature per OS (CLAUDE.md §4).
//!
//! `desktop` and `trash` exist only in the desktop app (feature `desktop`). The rest is for both
//! hosts: which **file** a path leads to (design 010 E5 – hard links, a link to a book and its
//! target, a share mounted twice are one file, not copies of each other).
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/platform.rs` (Design 042 E4, Reviews
//! 042 #1/#9/#10): `file_identity`, `entry_id`, `FileStamp`, `file_stamp`, `possibly_same_file`,
//! `open_regular_file`, seit Design 018 auch `rename_noreplace`. Abweichung: Links werden hier **verfolgt** – der Scan nimmt Links auf
//! Dateien als Bücher (Design 002 E2), also zählt die Datei, aus der die Bytes kommen.

#[cfg(feature = "desktop")]
pub mod default_app;
#[cfg(feature = "desktop")]
pub mod desktop;
#[cfg(feature = "desktop")]
pub mod trash;

use std::fs;
use std::io;
use std::path::Path;
use std::time::UNIX_EPOCH;

/// Identity and hard-link count of the file a path leads to.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FileIdentity {
    /// Unix device + inode; Windows volume serial number + file index.
    pub id: (u64, u64),
    /// Names of the file (hard links); 1 for an ordinary file.
    pub links: u32,
}

/// [`FileIdentity`] of the file `path` leads to (links followed). `None` if it cannot be read
/// or the file system has none (some SMB servers) – callers treat that as "unknown", never as
/// "another file".
pub fn file_identity(path: &Path) -> Option<FileIdentity> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        let meta = fs::metadata(path).ok()?;
        Some(FileIdentity {
            id: (meta.dev(), meta.ino()),
            links: u32::try_from(meta.nlink()).unwrap_or(u32::MAX),
        })
    }
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        use std::os::windows::io::AsRawHandle;
        use windows_sys::Win32::Storage::FileSystem::{
            BY_HANDLE_FILE_INFORMATION, GetFileInformationByHandle,
        };
        const FILE_READ_ATTRIBUTES: u32 = 0x80;
        const FILE_FLAG_BACKUP_SEMANTICS: u32 = 0x0200_0000;
        // std adds `\\?\` for long paths; a link is followed (no FILE_FLAG_OPEN_REPARSE_POINT)
        let file = fs::OpenOptions::new()
            .access_mode(FILE_READ_ATTRIBUTES)
            .custom_flags(FILE_FLAG_BACKUP_SEMANTICS)
            .open(path)
            .ok()?;
        let mut info = BY_HANDLE_FILE_INFORMATION::default();
        // SAFETY: the handle is open for the call; info is a valid out-pointer
        let ok = unsafe { GetFileInformationByHandle(file.as_raw_handle() as _, &mut info) };
        let index = (u64::from(info.nFileIndexHigh) << 32) | u64::from(info.nFileIndexLow);
        // some SMB servers answer 0 for every file: no identity (review 042 #10)
        (ok != 0 && index != 0).then(|| FileIdentity {
            id: (u64::from(info.dwVolumeSerialNumber), index),
            links: info.nNumberOfLinks.max(1),
        })
    }
    #[cfg(not(any(unix, windows)))]
    {
        let _ = path;
        None
    }
}

/// Identity of the file `path` leads to; `None` if it cannot be read.
pub fn entry_id(path: &Path) -> Option<(u64, u64)> {
    file_identity(path).map(|i| i.id)
}

/// Identity plus what a copy on another mount of the same share would share with it
/// (review 042 #1): file number, size, modification and change time.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FileStamp {
    pub id: (u64, u64),
    pub links: u32,
    pub size: u64,
    /// Nanoseconds since the epoch (negative before it).
    pub modified_ns: Option<i64>,
    /// Unix ctime: an edit in place that keeps size and mtime still changes it (review 042 #9).
    /// `None` on Windows.
    pub changed_ns: Option<i64>,
}

fn nanos_of(t: io::Result<std::time::SystemTime>) -> Option<i64> {
    let t = t.ok()?;
    match t.duration_since(UNIX_EPOCH) {
        Ok(d) => i64::try_from(d.as_nanos()).ok(),
        Err(e) => i64::try_from(e.duration().as_nanos()).ok().map(|n| -n),
    }
}

/// The modification time as the scan stores it in `BookEntry.modifiedMs`: milliseconds since
/// the epoch, `None` if the file system does not tell (or before 1970).
pub fn modified_ms(meta: &fs::Metadata) -> Option<i64> {
    meta.modified().ok().and_then(|t| {
        t.duration_since(UNIX_EPOCH)
            .ok()
            .and_then(|d| i64::try_from(d.as_millis()).ok())
    })
}

/// [`FileStamp`] of the file `path` leads to (links followed); `None` without an identity.
pub fn file_stamp(path: &Path) -> Option<FileStamp> {
    let meta = fs::metadata(path).ok()?;
    let identity = file_identity(path)?;
    #[cfg(unix)]
    let changed_ns = {
        use std::os::unix::fs::MetadataExt;
        meta.ctime()
            .checked_mul(1_000_000_000)
            .and_then(|s| s.checked_add(meta.ctime_nsec()))
    };
    #[cfg(not(unix))]
    let changed_ns = None;
    Some(FileStamp {
        id: identity.id,
        links: identity.links,
        size: meta.len(),
        modified_ns: nanos_of(meta.modified()),
        changed_ns,
    })
}

/// The two stamps may name the same file: the same identity – or (another mount of the same
/// share, a FUSE mirror) the same file number, size and time on another device. Errs on the
/// side of "same": used to refuse deleting one against the other.
pub fn possibly_same_file(a: &FileStamp, b: &FileStamp) -> bool {
    a.id == b.id
        || (a.id.1 == b.id.1
            && a.id.1 != 0
            && a.size == b.size
            && a.modified_ns.is_some()
            && a.modified_ns == b.modified_ns)
}

/// Opens a book for reading (links followed, as the scan does) and checks the opened handle:
/// anything but a regular file is refused.
pub fn open_regular_file(path: &Path) -> io::Result<fs::File> {
    // asked before the open: a FIFO in the book's place must not block us for ever
    if !fs::metadata(path)?.is_file() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "not a regular file",
        ));
    }
    let file = fs::File::open(path)?;
    if !file.metadata()?.is_file() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "not a regular file",
        ));
    }
    Ok(file)
}

/// Identity of an opened file (device + inode) – the file itself, no race with its path.
/// `None` where std offers no stable id (Windows).
pub fn file_id(meta: &fs::Metadata) -> Option<(u64, u64)> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        Some((meta.dev(), meta.ino()))
    }
    #[cfg(not(unix))]
    {
        let _ = meta;
        None
    }
}

/// Renames `from` to `to` but never replaces an existing `to` (atomic where the
/// OS offers it: Linux `renameat2(RENAME_NOREPLACE)`, macOS `renamex_np(RENAME_EXCL)`,
/// Windows `MoveFileExW` without `MOVEFILE_REPLACE_EXISTING`).
/// Elsewhere – or on file systems without that flag – a regular file is hard-linked
/// (fails atomically if `to` exists) and its old name removed; folders and links
/// fall back to check + rename. Errors with `AlreadyExists` if `to` exists.
pub fn rename_noreplace(from: &Path, to: &Path) -> io::Result<()> {
    match native_noreplace(from, to) {
        Some(Ok(())) => return Ok(()),
        Some(Err(e)) if !unsupported(&e) => return Err(e),
        _ => {}
    }
    let meta = fs::symlink_metadata(from)?;
    if meta.is_file() {
        match fs::hard_link(from, to) {
            Ok(()) => {
                if let Err(e) = fs::remove_file(from) {
                    let _ = fs::remove_file(to); // keep exactly one name
                    return Err(e);
                }
                return Ok(());
            }
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => return Err(e),
            Err(e) if e.kind() == io::ErrorKind::CrossesDevices => return Err(e),
            Err(_) => {} // no hard links here (FAT, exFAT, some network shares)
        }
    }
    is_free(to)?;
    fs::rename(from, to)
}

/// Nothing is there – for certain: a look that failed (a share that does not answer) is no
/// "free", the rename after it would replace the file.
fn is_free(to: &Path) -> io::Result<()> {
    match fs::symlink_metadata(to) {
        Ok(_) => Err(io::Error::new(
            io::ErrorKind::AlreadyExists,
            "The target exists",
        )),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e),
    }
}

/// The flag is not supported by this file system or kernel.
#[allow(dead_code)]
fn unsupported(e: &io::Error) -> bool {
    #[cfg(unix)]
    {
        matches!(
            e.raw_os_error(),
            Some(libc::EINVAL) | Some(libc::ENOSYS) | Some(libc::ENOTSUP)
        )
    }
    #[cfg(windows)]
    {
        // path too long for the plain Win32 call (std adds `\\?\`), or a file system
        // that does not do it: the fallback below (it reports the real error)
        const ERROR_INVALID_FUNCTION: i32 = 1;
        const ERROR_PATH_NOT_FOUND: i32 = 3;
        const ERROR_NOT_SUPPORTED: i32 = 50;
        const ERROR_FILENAME_EXCED_RANGE: i32 = 206;
        matches!(
            e.raw_os_error(),
            Some(
                ERROR_INVALID_FUNCTION
                    | ERROR_PATH_NOT_FOUND
                    | ERROR_NOT_SUPPORTED
                    | ERROR_FILENAME_EXCED_RANGE
            )
        )
    }
    #[cfg(not(any(unix, windows)))]
    {
        let _ = e;
        true
    }
}

#[cfg(any(target_os = "linux", target_os = "android"))]
fn native_noreplace(from: &Path, to: &Path) -> Option<io::Result<()>> {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;
    let (Ok(f), Ok(t)) = (
        CString::new(from.as_os_str().as_bytes()),
        CString::new(to.as_os_str().as_bytes()),
    ) else {
        return Some(Err(io::Error::from(io::ErrorKind::InvalidInput)));
    };
    // SAFETY: two valid NUL-terminated paths, AT_FDCWD for both
    let r = unsafe {
        libc::renameat2(
            libc::AT_FDCWD,
            f.as_ptr(),
            libc::AT_FDCWD,
            t.as_ptr(),
            libc::RENAME_NOREPLACE as _,
        )
    };
    Some(if r == 0 {
        Ok(())
    } else {
        Err(io::Error::last_os_error())
    })
}

#[cfg(target_os = "macos")]
fn native_noreplace(from: &Path, to: &Path) -> Option<io::Result<()>> {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;
    let (Ok(f), Ok(t)) = (
        CString::new(from.as_os_str().as_bytes()),
        CString::new(to.as_os_str().as_bytes()),
    ) else {
        return Some(Err(io::Error::from(io::ErrorKind::InvalidInput)));
    };
    // SAFETY: two valid NUL-terminated paths
    let r = unsafe { libc::renamex_np(f.as_ptr(), t.as_ptr(), libc::RENAME_EXCL) };
    Some(if r == 0 {
        Ok(())
    } else {
        Err(io::Error::last_os_error())
    })
}

/// `MoveFileExW` without `MOVEFILE_REPLACE_EXISTING` (and without `COPY_ALLOWED`: no
/// copy across volumes) fails atomically with `ERROR_ALREADY_EXISTS` – files, folders and
/// links alike.
#[cfg(windows)]
fn native_noreplace(from: &Path, to: &Path) -> Option<io::Result<()>> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::MoveFileExW;
    let wide = |p: &Path| -> Vec<u16> { p.as_os_str().encode_wide().chain(Some(0)).collect() };
    let (f, t) = (wide(from), wide(to));
    if f[..f.len() - 1].contains(&0) || t[..t.len() - 1].contains(&0) {
        return Some(Err(io::Error::from(io::ErrorKind::InvalidInput)));
    }
    // SAFETY: two valid NUL-terminated wide strings that live for the call
    let ok = unsafe { MoveFileExW(f.as_ptr(), t.as_ptr(), 0) };
    Some(if ok != 0 {
        Ok(())
    } else {
        Err(io::Error::last_os_error())
    })
}

#[cfg(not(any(
    target_os = "linux",
    target_os = "android",
    target_os = "macos",
    windows
)))]
fn native_noreplace(_from: &Path, _to: &Path) -> Option<io::Result<()>> {
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_look_that_failed_is_not_a_free_name() {
        let d = tempfile::tempdir().unwrap();
        let there = d.path().join("there.cbz");
        fs::write(&there, b"x").unwrap();
        assert!(is_free(&d.path().join("free.cbz")).is_ok());
        assert_eq!(
            is_free(&there).unwrap_err().kind(),
            io::ErrorKind::AlreadyExists
        );
        // no "not found": the system cannot say (here: a name it does not take)
        assert!(is_free(&d.path().join("x\0y")).is_err());
        assert!(is_free(&d.path().join("ä".repeat(400))).is_err());
    }

    #[test]
    fn hard_links_and_links_to_a_file_are_the_same_file() {
        let d = tempfile::tempdir().unwrap();
        let a = d.path().join("Band 01 ä 🦸.cbz");
        let b = d.path().join("other.cbz");
        fs::write(&a, b"same").unwrap();
        fs::write(&b, b"same").unwrap();
        let ia = file_identity(&a).unwrap();
        assert_eq!(ia.links, 1);
        assert_ne!(entry_id(&a), entry_id(&b), "a copy is another file");
        let hard = d.path().join("hard.cbz");
        fs::hard_link(&a, &hard).unwrap();
        assert_eq!(entry_id(&hard), entry_id(&a));
        assert_eq!(file_identity(&a).unwrap().links, 2);
        #[cfg(unix)]
        {
            let link = d.path().join("link.cbz");
            std::os::unix::fs::symlink(&a, &link).unwrap();
            assert_eq!(entry_id(&link), entry_id(&a), "the target counts");
            let broken = d.path().join("broken.cbz");
            std::os::unix::fs::symlink(d.path().join("gone"), &broken).unwrap();
            assert_eq!(entry_id(&broken), None);
            assert!(open_regular_file(&link).is_ok());
        }
        assert_eq!(entry_id(&d.path().join("missing")), None);
        assert!(open_regular_file(d.path()).is_err(), "a folder is no book");
    }

    #[test]
    fn stamps_tell_changes_and_possible_twins() {
        let d = tempfile::tempdir().unwrap();
        let a = d.path().join("a");
        fs::write(&a, b"12345").unwrap();
        let s = file_stamp(&a).unwrap();
        assert_eq!(s.size, 5);
        assert!(s.modified_ns.is_some());
        let meta = fs::metadata(&a).unwrap();
        assert_eq!(
            modified_ms(&meta),
            s.modified_ns.map(|n| n.div_euclid(1_000_000))
        );
        assert_eq!(file_id(&meta).is_some(), cfg!(unix));
        assert!(possibly_same_file(&s, &s));
        // another mount of the same share: other device, same file number, size and time
        let twin = FileStamp {
            id: (s.id.0.wrapping_add(1), s.id.1),
            ..s
        };
        assert!(possibly_same_file(&s, &twin));
        let other = FileStamp {
            id: (s.id.0, s.id.1.wrapping_add(1)),
            ..s
        };
        assert!(!possibly_same_file(&s, &other));
        let resized = FileStamp {
            size: 6,
            id: (s.id.0.wrapping_add(1), s.id.1),
            ..s
        };
        assert!(!possibly_same_file(&s, &resized));
        // without a file number nothing is "the same by chance"
        let zero = FileStamp { id: (1, 0), ..s };
        let zero2 = FileStamp { id: (2, 0), ..s };
        assert!(!possibly_same_file(&zero, &zero2));
    }

    #[test]
    fn rename_noreplace_never_replaces() {
        let t = tempfile::tempdir().unwrap();
        let (a, b) = (t.path().join("a"), t.path().join("b"));
        fs::write(&a, "A").unwrap();
        fs::write(&b, "B").unwrap();
        assert_eq!(
            rename_noreplace(&a, &b).unwrap_err().kind(),
            io::ErrorKind::AlreadyExists
        );
        assert_eq!(fs::read_to_string(&a).unwrap(), "A");
        assert_eq!(fs::read_to_string(&b).unwrap(), "B");
        let u = t.path().join("Grüße 🎉");
        rename_noreplace(&a, &u).unwrap();
        assert!(!a.exists());
        assert_eq!(fs::read_to_string(&u).unwrap(), "A");
        // a file never replaces a folder
        fs::create_dir(t.path().join("d")).unwrap();
        assert!(rename_noreplace(&u, &t.path().join("d")).is_err());
        assert!(u.is_file());
    }
}
