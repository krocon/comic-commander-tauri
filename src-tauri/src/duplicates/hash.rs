//! Stage 1 of the duplicate search (design 010 E5): the same bytes. A partial SHA-256 of size,
//! head and tail sorts most files apart; the full SHA-256 decides for the rest. The job that
//! deletes copies trusts neither – it compares the bytes itself ([`same_content`]).
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/mod.rs` (Design 016 E6 /
//! 042 E4+E5: `partial_hash`, `full_hash`, `same_content`, `read_full`) samt Tests.

use crate::platform::{file_id, open_regular_file};
use sha2::{Digest, Sha256};
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

/// Head and tail of the partial hash.
pub const PART: u64 = 64 * 1024;
const BLOCK: usize = 64 * 1024;

pub type Sha = [u8; 32];

fn cancelled() -> io::Error {
    io::Error::other("cancelled")
}

/// Hash of `size`, head and tail (the whole file up to 2 × [`PART`]).
pub fn partial_hash(path: &Path, size: u64, cancel: &AtomicBool) -> io::Result<Sha> {
    let mut f = open_regular_file(path)?;
    let mut h = Sha256::new();
    h.update(size.to_le_bytes());
    let mut buf = vec![0u8; PART as usize];
    let head = size.min(PART) as usize;
    f.read_exact(&mut buf[..head])?;
    h.update(&buf[..head]);
    if size > 2 * PART {
        f.seek(SeekFrom::Start(size - PART))?;
        f.read_exact(&mut buf)?;
        h.update(&buf);
    } else if size > PART {
        let rest = (size - PART) as usize;
        f.read_exact(&mut buf[..rest])?;
        h.update(&buf[..rest]);
    }
    if cancel.load(Ordering::Relaxed) {
        return Err(cancelled());
    }
    Ok(h.finalize().into())
}

/// Full SHA-256 in blocks (cancel between blocks).
pub fn full_hash(path: &Path, cancel: &AtomicBool) -> io::Result<Sha> {
    let mut f = open_regular_file(path)?;
    let mut h = Sha256::new();
    let mut buf = vec![0u8; BLOCK];
    loop {
        if cancel.load(Ordering::Relaxed) {
            return Err(cancelled());
        }
        let n = f.read(&mut buf)?;
        if n == 0 {
            break;
        }
        h.update(&buf[..n]);
    }
    Ok(h.finalize().into())
}

/// Fills `buf` as far as the file goes (short reads are normal).
fn read_full(f: &mut impl Read, buf: &mut [u8]) -> io::Result<usize> {
    let mut n = 0;
    while n < buf.len() {
        match f.read(&mut buf[n..])? {
            0 => break,
            k => n += k,
        }
    }
    Ok(n)
}

/// Byte-by-byte comparison of two files (regular files only), in blocks. Cancel between blocks
/// is an error – as is one file under two names: that is no copy. Used by the job that removes
/// copies right before each one goes (design 010 E9.4).
pub fn same_content(a: &Path, b: &Path, cancel: &AtomicBool) -> io::Result<bool> {
    let mut fa = open_regular_file(a)?;
    let mut fb = open_regular_file(b)?;
    let (ma, mb) = (fa.metadata()?, fb.metadata()?);
    // the opened files themselves (no race with the path checks): one file is no copy
    if file_id(&ma).is_some_and(|id| Some(id) == file_id(&mb)) {
        return Err(io::Error::other("both names open the same file"));
    }
    if ma.len() != mb.len() {
        return Ok(false);
    }
    let mut ba = vec![0u8; BLOCK];
    let mut bb = vec![0u8; BLOCK];
    loop {
        if cancel.load(Ordering::Relaxed) {
            return Err(cancelled());
        }
        let na = read_full(&mut fa, &mut ba)?;
        let nb = read_full(&mut fb, &mut bb)?;
        if na != nb || ba[..na] != bb[..nb] {
            return Ok(false);
        }
        if na == 0 {
            return Ok(true);
        }
    }
}

pub fn to_hex(h: &Sha) -> String {
    h.iter().map(|b| format!("{b:02x}")).collect()
}

/// 64 hex digits → hash; anything else is `None` (the cache file is input).
pub fn from_hex(text: &str) -> Option<Sha> {
    if text.len() != 64 || !text.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    let mut out = [0u8; 32];
    for (i, o) in out.iter_mut().enumerate() {
        *o = u8::from_str_radix(&text[2 * i..2 * i + 2], 16).ok()?;
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn off() -> AtomicBool {
        AtomicBool::new(false)
    }

    /// Big files that agree in head and tail but differ in the middle.
    fn big(fill: u8, middle: u8) -> Vec<u8> {
        let mut v = vec![fill; 3 * PART as usize];
        v[PART as usize + 100] = middle;
        v
    }

    #[test]
    fn partial_sees_head_tail_and_size_full_sees_everything() {
        let d = tempfile::tempdir().unwrap();
        let p = |name: &str, data: &[u8]| {
            let path = d.path().join(name);
            fs::write(&path, data).unwrap();
            (path, data.len() as u64)
        };
        let (a, sa) = p("a ä 🦸.cbz", &big(7, 1));
        let (b, sb) = p("b.cbz", &big(7, 1));
        let (c, sc) = p("c.cbz", &big(7, 2));
        let cancel = off();
        let pa = partial_hash(&a, sa, &cancel).unwrap();
        assert_eq!(pa, partial_hash(&b, sb, &cancel).unwrap());
        // same head and tail, another middle: the partial hash cannot tell, the full one does
        assert_eq!(pa, partial_hash(&c, sc, &cancel).unwrap());
        let fa = full_hash(&a, &cancel).unwrap();
        assert_eq!(fa, full_hash(&b, &cancel).unwrap());
        assert_ne!(fa, full_hash(&c, &cancel).unwrap());
        // another tail
        let mut tail = big(7, 1);
        *tail.last_mut().unwrap() = 9;
        let (t, st) = p("t.cbz", &tail);
        assert_ne!(pa, partial_hash(&t, st, &cancel).unwrap());
        // small files: the partial hash is the whole file, the size is part of it
        let (s1, n1) = p("s1", b"hallo welt");
        let (s2, n2) = p("s2", b"hallo wElt");
        let (s3, n3) = p("s3", b"hallo welt");
        let h1 = partial_hash(&s1, n1, &cancel).unwrap();
        assert_ne!(h1, partial_hash(&s2, n2, &cancel).unwrap());
        assert_eq!(h1, partial_hash(&s3, n3, &cancel).unwrap());
        // between one and two parts
        let mid = vec![3u8; PART as usize + 10];
        let (m1, nm) = p("m1", &mid);
        let mut other = mid.clone();
        other[PART as usize + 5] = 4;
        let (m2, _) = p("m2", &other);
        assert_ne!(
            partial_hash(&m1, nm, &cancel).unwrap(),
            partial_hash(&m2, nm, &cancel).unwrap()
        );
        // a file that shrank since it was listed is an error, not a wrong hash
        assert!(partial_hash(&s1, 4 * PART, &cancel).is_err());
        // cancel
        let stop = AtomicBool::new(true);
        assert!(partial_hash(&a, sa, &stop).is_err());
        assert!(full_hash(&a, &stop).is_err());
        // a folder or a missing file
        assert!(full_hash(d.path(), &cancel).is_err());
        assert_eq!(
            full_hash(&d.path().join("missing"), &cancel)
                .unwrap_err()
                .kind(),
            io::ErrorKind::NotFound
        );
    }

    #[test]
    fn same_content_compares_bytes() {
        let d = tempfile::tempdir().unwrap();
        let (a, b, c, e) = (
            d.path().join("a"),
            d.path().join("b"),
            d.path().join("c"),
            d.path().join("e"),
        );
        fs::write(&a, big(1, 1)).unwrap();
        fs::write(&b, big(1, 1)).unwrap();
        fs::write(&c, big(1, 2)).unwrap();
        fs::write(&e, b"short").unwrap();
        let cancel = off();
        assert!(same_content(&a, &b, &cancel).unwrap());
        assert!(!same_content(&a, &c, &cancel).unwrap());
        assert!(!same_content(&a, &e, &cancel).unwrap());
        assert!(same_content(&a, &d.path().join("missing"), &cancel).is_err());
        assert!(same_content(&a, d.path(), &cancel).is_err());
        assert!(same_content(&a, &b, &AtomicBool::new(true)).is_err());
        // one file under two names is no copy of itself
        if cfg!(unix) {
            let hard = d.path().join("hard");
            fs::hard_link(&a, &hard).unwrap();
            assert!(same_content(&a, &hard, &cancel).is_err());
            assert!(same_content(&a, &a, &cancel).is_err());
        }
    }

    #[test]
    fn hex_round_trip_and_junk() {
        let h: Sha = std::array::from_fn(|i| i as u8 * 7);
        assert_eq!(from_hex(&to_hex(&h)), Some(h));
        assert_eq!(to_hex(&h).len(), 64);
        let signed = format!("+f{}", "0".repeat(62));
        for junk in [
            "",
            "abc",
            &"g".repeat(64),
            &"ä".repeat(32),
            &"0".repeat(65),
            signed.as_str(),
        ] {
            assert_eq!(from_hex(junk), None, "{junk}");
        }
    }
}
