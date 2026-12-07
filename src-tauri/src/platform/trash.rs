//! The trash of the OS (design 010 E9) – desktop app only (feature `desktop`, crate `trash`).
//! One function: a file goes to the trash or stays where it is. There is **no** fallback to
//! deleting for good.
//!
//! Übernommen aus files-and-folders-tauri `jobs/delete.rs` (`trash_one`) und `platform.rs`
//! (`has_trash`, Design 006 E6, Review 006 #5). Abweichung: macOS nutzt nur `NSFileManager`
//! (`trashItemAtURL`), nicht den Weg über `osascript` + Finder – Comic Commander startet keine
//! externen Programme (CLAUDE.md §4); der Eintrag „Zurücklegen“ des Finders fehlt dafür.

use crate::error::{FsError, FsErrorCode};
use std::path::Path;

/// Does the drive of `path` have a trash? Windows: only fixed drives – network shares,
/// removable and optical drives and RAM disks have no Recycle Bin, and `IFileOperation` would
/// ask in a dialog of its own or delete for good. Elsewhere the trash crate finds out itself
/// (it fails, nothing is lost).
pub fn has_trash(path: &Path) -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        use std::path::{Component, Prefix};
        use windows_sys::Win32::Storage::FileSystem::GetDriveTypeW;
        let Some(Component::Prefix(prefix)) = path.components().next() else {
            return false;
        };
        let letter = match prefix.kind() {
            Prefix::Disk(l) | Prefix::VerbatimDisk(l) => l,
            _ => return false, // UNC: a network share
        };
        let root: Vec<u16> = std::ffi::OsStr::new(&format!("{}:\\", letter as char))
            .encode_wide()
            .chain(Some(0))
            .collect();
        // SAFETY: a NUL-terminated wide string; GetDriveTypeW does no I/O on the volume
        drive_type_has_trash(unsafe { GetDriveTypeW(root.as_ptr()) })
    }
    #[cfg(not(windows))]
    {
        let _ = path;
        true
    }
}

/// Windows `GetDriveTypeW` result → has a Recycle Bin (only `DRIVE_FIXED`, 3).
pub fn drive_type_has_trash(kind: u32) -> bool {
    const DRIVE_FIXED: u32 = 3;
    kind == DRIVE_FIXED
}

fn failed(message: impl Into<String>, path: &Path) -> FsError {
    FsError::new(FsErrorCode::TrashFailed, message, Some(path))
}

/// Moves `path` to the trash of its volume – or fails with `trash_failed` and leaves it where
/// it is. A link goes to the trash as a link; its target is not touched.
pub fn move_to_trash(path: &Path) -> Result<(), FsError> {
    if !has_trash(path) {
        return Err(failed("this drive has no trash", path));
    }
    let outcome = std::panic::catch_unwind(|| trash_any(path))
        .unwrap_or_else(|_| Err("the trash failed".to_owned()));
    outcome.map_err(|msg| failed(format!("could not move to the trash: {msg}"), path))?;
    // "done" only when the name is really gone – never report a copy as removed that is there
    if std::fs::symlink_metadata(path).is_ok() {
        return Err(failed("the file is still there", path));
    }
    Ok(())
}

fn trash_any(path: &Path) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        use trash::macos::{DeleteMethod, TrashContextExtMacos};
        let mut ctx = trash::TrashContext::default();
        ctx.set_delete_method(DeleteMethod::NsFileManager);
        ctx.delete(path).map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "macos"))]
    {
        trash::delete(path).map_err(|e| e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_fixed_drives_have_a_recycle_bin() {
        assert!(drive_type_has_trash(3));
        for other in [0, 1, 2, 4, 5, 6] {
            assert!(!drive_type_has_trash(other), "{other}");
        }
    }

    /// A missing file is an error, not a success.
    #[test]
    fn a_missing_file_is_not_trashed() {
        let d = tempfile::tempdir().unwrap();
        assert_eq!(
            move_to_trash(&d.path().join("missing.cbz"))
                .unwrap_err()
                .code,
            FsErrorCode::TrashFailed
        );
    }

    /// The real trash of this machine: the file is gone from its folder – or it failed and the
    /// file is still there (a container without a trash). Never both, never deleted for good
    /// by us. Not run by default – it leaves a small file in the trash of whoever runs it:
    /// `cargo test --lib platform::trash -- --ignored`
    #[test]
    #[ignore]
    fn a_file_goes_to_the_trash_or_stays() {
        let d = tempfile::tempdir().unwrap();
        let file = d.path().join("cc-test Kopie ä 🦸.cbz");
        std::fs::write(&file, b"trash me").unwrap();
        // `--nocapture` shows which of the two it was on this machine
        match move_to_trash(&file) {
            Ok(()) => {
                eprintln!("trash: the file went to the trash");
                assert!(!file.exists());
            }
            Err(e) => {
                eprintln!("trash: refused ({})", e.message);
                assert_eq!(e.code, FsErrorCode::TrashFailed);
                assert!(file.exists(), "a failed trash leaves the file");
            }
        }
        // a link goes as a link: its target stays
        #[cfg(unix)]
        {
            let target = d.path().join("target.cbz");
            std::fs::write(&target, b"keep me").unwrap();
            let link = d.path().join("cc-test link.cbz");
            std::os::unix::fs::symlink(&target, &link).unwrap();
            if move_to_trash(&link).is_ok() {
                eprintln!("trash: the link went to the trash");
                assert!(std::fs::symlink_metadata(&link).is_err());
            }
            assert_eq!(std::fs::read(&target).unwrap(), b"keep me");
        }
    }
}
