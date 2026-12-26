//! Scripts the server keeps for its operator (design 018 C.4, E15): `<config>/exports/`. The
//! name is the server's, never the client's; nothing is replaced, nothing is executable, and
//! the folder has limits – full means refused, a script that was not run yet never disappears.

use crate::error::{FsError, FsErrorCode};
use crate::fs_atomic::is_real_dir;
use crate::platform::rename_noreplace;
use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

pub const DIR: &str = "exports";
pub const MAX_FILES: usize = 50;
pub const MAX_TOTAL_BYTES: u64 = 256 << 20;

/// Year, month, day, hour, minute, second in UTC (the calendar by Howard Hinnant's
/// `civil_from_days`; no date crate for one file name).
fn utc(now: SystemTime) -> (i64, u32, u32, u32, u32, u32) {
    let secs = now
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_secs()).unwrap_or(0));
    let (days, rest) = (secs.div_euclid(86_400), secs.rem_euclid(86_400));
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + i64::from(month <= 2);
    let small = |n: i64| u32::try_from(n).unwrap_or(0);
    (
        year,
        small(month),
        small(day),
        small(rest / 3600),
        small(rest / 60 % 60),
        small(rest % 60),
    )
}

/// `2026-12-26 19:05 UTC`
pub fn date_text(now: SystemTime) -> String {
    let (y, mo, d, h, mi, _) = utc(now);
    format!("{y:04}-{mo:02}-{d:02} {h:02}:{mi:02} UTC")
}

/// `comic-commander-duplicates-20261226-190503.sh`; `n` > 0 tells files of one second apart.
pub fn file_name(now: SystemTime, n: usize) -> String {
    let (y, mo, d, h, mi, s) = utc(now);
    let more = if n == 0 {
        String::new()
    } else {
        format!("-{n}")
    };
    format!("comic-commander-duplicates-{y:04}{mo:02}{d:02}-{h:02}{mi:02}{s:02}{more}.sh")
}

/// Stores `text` in the folder `exports` of `config`. Returns the file. The caller lets only
/// one of these run at a time (the limits are counted first).
pub fn store(config: &Path, text: &str, now: SystemTime) -> Result<PathBuf, FsError> {
    let dir = config.join(DIR);
    let io = |e: &io::Error| FsError::from_io(e, &dir);
    if fs::symlink_metadata(&dir).is_err() {
        fs::create_dir_all(&dir).map_err(|e| io(&e))?;
    }
    // a link would lead the server's writing somewhere else (as for the caches, 010 #3)
    if !is_real_dir(&dir) {
        return Err(FsError::new(
            FsErrorCode::NotADirectory,
            "the exports folder is no folder",
            Some(&dir),
        ));
    }
    let (mut files, mut bytes) = (0usize, 0u64);
    for entry in fs::read_dir(&dir).map_err(|e| io(&e))? {
        let entry = entry.map_err(|e| io(&e))?;
        files += 1;
        // not followed: a link counts as one small file
        bytes += entry.metadata().map_or(0, |m| m.len());
    }
    if files >= MAX_FILES || bytes.saturating_add(text.len() as u64) > MAX_TOTAL_BYTES {
        return Err(FsError::new(
            FsErrorCode::ExportsFull,
            "the exports folder is full",
            Some(&dir),
        ));
    }
    let tmp = dir.join(format!(".tmp-{}", std::process::id()));
    let _ = fs::remove_file(&tmp);
    let stored = (|| {
        let mut f = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&tmp)?;
        f.write_all(text.as_bytes())?;
        f.sync_all()?;
        drop(f);
        for n in 0..=MAX_FILES {
            let file = dir.join(file_name(now, n));
            match rename_noreplace(&tmp, &file) {
                Ok(()) => return Ok(file),
                Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {}
                Err(e) => return Err(e),
            }
        }
        Err(io::Error::from(io::ErrorKind::AlreadyExists))
    })();
    if stored.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    stored.map_err(|e| io(&e))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    fn at(secs: u64) -> SystemTime {
        UNIX_EPOCH + Duration::from_secs(secs)
    }

    #[test]
    fn the_date_is_right() {
        assert_eq!(date_text(at(0)), "1970-01-01 00:00 UTC");
        assert_eq!(date_text(at(951_782_399)), "2000-02-28 23:59 UTC");
        assert_eq!(date_text(at(951_782_400)), "2000-02-29 00:00 UTC");
        assert_eq!(date_text(at(1_798_761_599)), "2026-12-31 23:59 UTC");
        assert_eq!(
            file_name(at(1_798_761_599), 2),
            "comic-commander-duplicates-20261231-235959-2.sh"
        );
    }

    #[test]
    fn a_script_is_stored_under_a_new_name_and_not_executable() {
        let t = tempfile::tempdir().unwrap();
        let config = t.path().join("config ä");
        let a = store(&config, "one ä\n", at(5)).unwrap();
        let b = store(&config, "two\n", at(5)).unwrap();
        assert_ne!(a, b, "never over a file that is there");
        assert_eq!(a.parent().unwrap(), config.join(DIR));
        assert_eq!(fs::read(&a).unwrap(), "one ä\n".as_bytes());
        assert_eq!(fs::read(&b).unwrap(), b"two\n");
        assert_eq!(fs::read_dir(config.join(DIR)).unwrap().count(), 2);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(fs::metadata(&a).unwrap().permissions().mode() & 0o111, 0);
        }
    }

    #[test]
    fn full_means_refused_and_everything_stays() {
        let t = tempfile::tempdir().unwrap();
        let dir = t.path().join(DIR);
        fs::create_dir(&dir).unwrap();
        for i in 0..MAX_FILES {
            fs::write(dir.join(format!("{i}.sh")), "x").unwrap();
        }
        let code = |t: &Path| store(t, "new", at(5)).unwrap_err().code;
        assert_eq!(code(t.path()), FsErrorCode::ExportsFull);
        assert_eq!(fs::read_dir(&dir).unwrap().count(), MAX_FILES);
        fs::remove_file(dir.join("0.sh")).unwrap();
        // many bytes in few files
        fs::File::create(dir.join("1.sh"))
            .unwrap()
            .set_len(MAX_TOTAL_BYTES)
            .unwrap();
        assert_eq!(code(t.path()), FsErrorCode::ExportsFull);
        fs::remove_file(dir.join("1.sh")).unwrap();
        assert!(store(t.path(), "new", at(5)).is_ok());
    }

    #[cfg(unix)]
    #[test]
    fn a_link_is_no_exports_folder() {
        let t = tempfile::tempdir().unwrap();
        let lib = t.path().join("lib");
        fs::create_dir(&lib).unwrap();
        std::os::unix::fs::symlink(&lib, t.path().join(DIR)).unwrap();
        assert_eq!(
            store(t.path(), "x", at(5)).unwrap_err().code,
            FsErrorCode::NotADirectory
        );
        assert_eq!(fs::read_dir(&lib).unwrap().count(), 0);
    }
}
