//! Thumbnails of the old comiccommander next to the books (design 003 E5, legacy §4): read
//! unless the settings say no; written only when the user switched that on (design 009 E6,
//! [`write_new`]) – never over a file that is there. For size *i* with `s = thumbsDims[i].nameExtension` and `…/Band.cbr`:
//! `Band{s}.jpg` → `Band.cbr{s}.jpg` → `.Panels/thumbnails/Band{s}.jpg` →
//! `.Panels/thumbnails/Band.cbr{s}.jpg` (the last two from the iPad app "Panels").

use std::ffi::OsString;
use std::io::Read;
use std::path::{Path, PathBuf};

/// Largest sidecar served.
pub const MAX_BYTES: u64 = 8 << 20;

fn with_suffix(base: &std::ffi::OsStr, suffix: &str) -> OsString {
    let mut n = base.to_os_string();
    n.push(suffix);
    n.push(".jpg");
    n
}

/// The places to look, in order.
pub fn candidates(book: &Path, suffix: &str) -> Vec<PathBuf> {
    let (Some(dir), Some(name), Some(stem)) = (book.parent(), book.file_name(), book.file_stem())
    else {
        return Vec::new();
    };
    let panels = dir.join(".Panels").join("thumbnails");
    vec![
        dir.join(with_suffix(stem, suffix)),
        dir.join(with_suffix(name, suffix)),
        panels.join(with_suffix(stem, suffix)),
        panels.join(with_suffix(name, suffix)),
    ]
}

/// Writes a new sidecar for `book` unless one of the places [`candidates`] looks at has a file
/// already. The name holds the whole file name of the book – `Band.cbz{suffix}.jpg`, the second
/// place the old app looked at –, so `Band.cbz` and `Band.pdf` in one folder never share a
/// cover (review 010 #5). Through a temporary file of this call in the same folder, so a crash
/// leaves no half image that would be served as the cover; an existing file is never replaced.
/// `Ok(false)` = nothing written (there is one, or the book has no folder).
pub fn write_new(book: &Path, suffix: &str, jpeg: &[u8]) -> std::io::Result<bool> {
    static SEQ: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    let places = candidates(book, suffix);
    let Some(target) = places.get(1) else {
        return Ok(false);
    };
    if places.iter().any(|p| p.symlink_metadata().is_ok()) {
        return Ok(false);
    }
    let Some(name) = target.file_name() else {
        return Ok(false);
    };
    // one temporary file per call: two writers of one target never touch each other's
    let mut tmp_name = OsString::from(".");
    tmp_name.push(name);
    tmp_name.push(format!(
        ".cc-tmp-{}-{}",
        std::process::id(),
        SEQ.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
    ));
    let tmp = target.with_file_name(tmp_name);
    let written = (|| {
        use std::io::Write;
        let mut f = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&tmp)?;
        f.write_all(jpeg)?;
        f.sync_all()
    })();
    if let Err(e) = written {
        // only what this call made (create_new failed = it is not ours)
        if e.kind() != std::io::ErrorKind::AlreadyExists {
            let _ = std::fs::remove_file(&tmp);
        }
        return Err(e);
    }
    // a hard link never replaces; where the file system has none: look again, then rename
    let done = match std::fs::hard_link(&tmp, target) {
        Ok(()) => Ok(true),
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => Ok(false),
        Err(_) if target.symlink_metadata().is_ok() => Ok(false),
        Err(_) => std::fs::rename(&tmp, target).map(|()| true),
    };
    let _ = std::fs::remove_file(&tmp);
    done
}

fn mime_of(head: &[u8]) -> Option<&'static str> {
    if head.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("image/jpeg")
    } else if head.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("image/png")
    } else {
        None
    }
}

/// A usable sidecar exists (size only – `find` checks the content when it is served).
pub fn exists(book: &Path, suffix: &str) -> bool {
    exists_if(book, suffix, &|_| true)
}

/// [`exists`] for the files `allow` lets through (review 016 #1: a sidecar may be a link).
pub fn exists_if(book: &Path, suffix: &str, allow: &dyn Fn(&Path) -> bool) -> bool {
    candidates(book, suffix).into_iter().any(|p| {
        std::fs::metadata(&p).is_ok_and(|m| m.is_file() && m.len() >= 8 && m.len() <= MAX_BYTES)
            && allow(&p)
    })
}

/// The first usable sidecar: a regular file of at most [`MAX_BYTES`] that is a JPEG or PNG.
pub fn find(book: &Path, suffix: &str) -> Option<(Vec<u8>, &'static str)> {
    find_if(book, suffix, &|_| true)
}

/// [`find`] for the files `allow` lets through.
pub fn find_if(
    book: &Path,
    suffix: &str,
    allow: &dyn Fn(&Path) -> bool,
) -> Option<(Vec<u8>, &'static str)> {
    candidates(book, suffix).into_iter().find_map(|p| {
        if !allow(&p) {
            return None;
        }
        let meta = std::fs::metadata(&p).ok()?;
        if !meta.is_file() || meta.len() > MAX_BYTES || meta.len() < 8 {
            return None;
        }
        let mut data = Vec::new();
        std::fs::File::open(&p)
            .ok()?
            .take(MAX_BYTES + 1)
            .read_to_end(&mut data)
            .ok()?;
        if data.len() as u64 > MAX_BYTES {
            return None;
        }
        mime_of(&data).map(|m| (data, m))
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::book::tests::build;
    use std::fs;

    /// Review 016 #1: a sidecar the caller does not allow (a link out of the library) is not
    /// there – the next candidate is taken.
    #[test]
    fn only_allowed_sidecars_are_used() {
        let d = tempfile::tempdir().unwrap();
        let book = d.path().join("Band.cbz");
        fs::write(&book, b"x").unwrap();
        let first = d.path().join("Band.jpg");
        let second = d.path().join("Band.cbz.jpg");
        fs::write(&first, build::jpeg(20, 30, 1)).unwrap();
        fs::write(&second, build::jpeg(20, 30, 2)).unwrap();
        let all = find(&book, "").unwrap().0;
        assert_eq!(all, fs::read(&first).unwrap());
        let not_first = |p: &Path| p != first;
        assert_eq!(
            find_if(&book, "", &not_first).unwrap().0,
            fs::read(&second).unwrap()
        );
        assert!(exists_if(&book, "", &not_first));
        assert!(find_if(&book, "", &|_| false).is_none());
        assert!(!exists_if(&book, "", &|_| false));
    }

    #[test]
    fn order_and_suffix_like_the_old_app() {
        let d = tempfile::tempdir().unwrap();
        let book = d.path().join("Der Henker 01 – Göttlich.cbr");
        fs::write(&book, b"x").unwrap();
        let c = candidates(&book, "_xl");
        let names: Vec<String> = c
            .iter()
            .map(|p| {
                // joined with `/` on every OS (Windows separates with `\`)
                p.strip_prefix(d.path())
                    .unwrap()
                    .iter()
                    .map(|c| c.to_string_lossy())
                    .collect::<Vec<_>>()
                    .join("/")
            })
            .collect();
        assert_eq!(
            names,
            [
                "Der Henker 01 – Göttlich_xl.jpg",
                "Der Henker 01 – Göttlich.cbr_xl.jpg",
                ".Panels/thumbnails/Der Henker 01 – Göttlich_xl.jpg",
                ".Panels/thumbnails/Der Henker 01 – Göttlich.cbr_xl.jpg",
            ]
        );
        assert!(find(&book, "_xl").is_none());
        // the Panels one is found; a later candidate does not win over an earlier one
        fs::create_dir_all(d.path().join(".Panels/thumbnails")).unwrap();
        fs::write(&c[3], build::jpeg(20, 30, 1)).unwrap();
        assert_eq!(find(&book, "_xl").unwrap().0, build::jpeg(20, 30, 1));
        fs::write(&c[0], build::jpeg(20, 30, 2)).unwrap();
        assert_eq!(find(&book, "_xl").unwrap().0, build::jpeg(20, 30, 2));
        // another size has its own file
        assert!(find(&book, "").is_none());
    }

    #[test]
    fn junk_sidecars_are_ignored() {
        let d = tempfile::tempdir().unwrap();
        let book = d.path().join("B.cbz");
        let c = candidates(&book, "");
        fs::write(&c[0], b"not an image at all").unwrap();
        fs::create_dir(&c[1]).unwrap();
        assert!(find(&book, "").is_none());
        fs::write(&c[0], vec![0xFF; (MAX_BYTES + 1) as usize]).unwrap();
        assert!(find(&book, "").is_none());
    }

    #[test]
    fn a_new_sidecar_is_written_once_and_never_over_a_file() {
        let d = tempfile::tempdir().unwrap();
        let book = d.path().join("Hägar 01 🦸.cbz");
        std::fs::write(&book, b"x").unwrap();
        let jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4, 5];
        assert!(write_new(&book, "_xl", &jpeg).unwrap());
        let file = d.path().join("Hägar 01 🦸.cbz_xl.jpg");
        assert_eq!(std::fs::read(&file).unwrap(), jpeg);
        // a second time nothing happens, the file stays as it is
        assert!(!write_new(&book, "_xl", b"other").unwrap());
        assert_eq!(std::fs::read(&file).unwrap(), jpeg);
        // a file at one of the other places counts too (`Band.jpg` of the old app)
        std::fs::write(d.path().join("Hägar 01 🦸.jpg"), b"old").unwrap();
        assert!(!write_new(&book, "", &jpeg).unwrap());
        assert!(!d.path().join("Hägar 01 🦸.cbz.jpg").exists());
        // no temporary file is left
        let left: Vec<_> = std::fs::read_dir(d.path())
            .unwrap()
            .flatten()
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .filter(|n| n.contains("cc-tmp"))
            .collect();
        assert!(left.is_empty(), "{left:?}");
        assert_eq!(find(&book, "_xl").unwrap().1, "image/jpeg");
    }

    #[cfg(unix)]
    #[test]
    fn a_dangling_link_at_the_place_is_left_alone() {
        let d = tempfile::tempdir().unwrap();
        let book = d.path().join("a.cbz");
        std::fs::write(&book, b"x").unwrap();
        std::os::unix::fs::symlink(d.path().join("gone"), d.path().join("a.cbz.jpg")).unwrap();
        assert!(!write_new(&book, "", b"data").unwrap());
        assert!(!d.path().join("gone").exists());
    }

    #[cfg(unix)]
    #[test]
    fn a_folder_without_write_rights_is_an_error_and_leaves_nothing() {
        use std::os::unix::fs::PermissionsExt;
        let d = tempfile::tempdir().unwrap();
        let dir = d.path().join("ro");
        std::fs::create_dir(&dir).unwrap();
        let book = dir.join("a.cbz");
        std::fs::write(&book, b"x").unwrap();
        std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o555)).unwrap();
        let outcome = write_new(&book, "", b"data");
        std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o755)).unwrap();
        // root may write anyway
        if let Err(e) = outcome {
            assert_eq!(e.kind(), std::io::ErrorKind::PermissionDenied);
            assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 1);
        }
    }

    /// Review 010 #5: books with the same stem in one folder each get their own cover.
    #[test]
    fn books_with_the_same_stem_do_not_share_a_sidecar() {
        let d = tempfile::tempdir().unwrap();
        let cbz = d.path().join("Band 01.cbz");
        let pdf = d.path().join("Band 01.pdf");
        let a = [0xFF, 0xD8, 0xFF, 0xE0, 1, 1, 1, 1, 1];
        let b = [0xFF, 0xD8, 0xFF, 0xE0, 2, 2, 2, 2, 2];
        assert!(write_new(&cbz, "", &a).unwrap());
        assert!(write_new(&pdf, "", &b).unwrap());
        assert_eq!(find(&cbz, "").unwrap().0, a);
        assert_eq!(find(&pdf, "").unwrap().0, b);
        // nor does `Band.cbz` with the suffix `_xl` collide with the book `Band_xl.cbz`
        let band = d.path().join("Band.cbz");
        let band_xl = d.path().join("Band_xl.cbz");
        assert!(write_new(&band, "_xl", &a).unwrap());
        assert!(write_new(&band_xl, "", &b).unwrap());
        assert_eq!(find(&band_xl, "").unwrap().0, b);
    }

    /// Review 010 #7: two writers of one target leave one whole file and nothing else.
    #[test]
    fn two_writers_of_one_sidecar_leave_one_whole_file() {
        let d = tempfile::tempdir().unwrap();
        let jpeg: Vec<u8> = [0xFF, 0xD8, 0xFF, 0xE0]
            .into_iter()
            .chain(std::iter::repeat_n(7u8, 50_000))
            .collect();
        for round in 0..20 {
            let book = d.path().join(format!("Band {round}.cbz"));
            std::fs::write(&book, b"x").unwrap();
            let wrote: usize = std::thread::scope(|s| {
                let writers: Vec<_> = (0..4)
                    .map(|_| s.spawn(|| write_new(&book, "", &jpeg).unwrap_or(false)))
                    .collect();
                writers
                    .into_iter()
                    .map(|w| usize::from(w.join().unwrap()))
                    .sum()
            });
            assert_eq!(wrote, 1, "round {round}");
            assert_eq!(find(&book, "").unwrap().0, jpeg);
        }
        let left = std::fs::read_dir(d.path())
            .unwrap()
            .flatten()
            .filter(|e| e.file_name().to_string_lossy().contains("cc-tmp"))
            .count();
        assert_eq!(left, 0);
    }
}
