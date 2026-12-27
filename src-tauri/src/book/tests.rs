//! Tests of `book/` and shared builders of test books (used by `cover/` too).

use super::*;
use std::io::Write;
use std::path::PathBuf;

/// Test books written in the tests themselves (RAR: stored RAR 4, the layout of
/// `testdata/archives/make_rar4.py` – there is no free RAR packer).
pub(crate) mod build {
    use image::{ImageBuffer, Rgb};
    use std::fs::File;
    use std::io::{Cursor, Write};
    use std::path::Path;

    /// A JPEG of `w`×`h` with a pattern that depends on `seed`.
    pub fn jpeg(w: u32, h: u32, seed: u32) -> Vec<u8> {
        let img = ImageBuffer::from_fn(w, h, |x, y| {
            Rgb([
                ((x * 7 + seed * 31) % 256) as u8,
                ((y * 5 + seed * 17) % 256) as u8,
                ((x + y + seed) % 256) as u8,
            ])
        });
        let mut out = Cursor::new(Vec::new());
        img.write_to(&mut out, image::ImageFormat::Jpeg).unwrap();
        out.into_inner()
    }

    pub fn png(w: u32, h: u32) -> Vec<u8> {
        let img = ImageBuffer::from_pixel(w, h, Rgb([10u8, 200, 30]));
        let mut out = Cursor::new(Vec::new());
        img.write_to(&mut out, image::ImageFormat::Png).unwrap();
        out.into_inner()
    }

    pub fn cbz(path: &Path, entries: &[(&str, Vec<u8>)]) {
        let mut w = zip::ZipWriter::new(File::create(path).unwrap());
        let o = zip::write::SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Deflated);
        for (name, data) in entries {
            if name.ends_with('/') {
                w.add_directory(*name, o).unwrap();
            } else {
                w.start_file(*name, o).unwrap();
                w.write_all(data).unwrap();
            }
        }
        w.finish().unwrap();
    }

    pub fn cbt(path: &Path, entries: &[(&str, Vec<u8>)]) {
        let mut b = tar::Builder::new(File::create(path).unwrap());
        for (name, data) in entries {
            let mut h = tar::Header::new_gnu();
            h.set_size(data.len() as u64);
            h.set_mode(0o644);
            h.set_entry_type(tar::EntryType::Regular);
            h.set_cksum();
            b.append_data(&mut h, name, &data[..]).unwrap();
        }
        b.finish().unwrap();
    }

    pub fn cb7(path: &Path, entries: &[(&str, Vec<u8>)], solid: bool) {
        let mut w = sevenz_rust2::ArchiveWriter::create(path).unwrap();
        let items: Vec<_> = entries
            .iter()
            .map(|(name, data)| {
                (
                    sevenz_rust2::ArchiveEntry::new_file(name),
                    std::io::Cursor::new(data.clone()),
                )
            })
            .collect();
        if solid {
            let (es, rs): (Vec<_>, Vec<_>) = items.into_iter().unzip();
            w.push_archive_entries(
                es,
                rs.into_iter()
                    .map(sevenz_rust2::SourceReader::new)
                    .collect::<Vec<_>>(),
            )
            .unwrap();
        } else {
            for (e, r) in items {
                w.push_archive_entry(e, Some(r)).unwrap();
            }
        }
        w.finish().unwrap();
    }

    fn rar_block(head_type: u8, flags: u16, body: &[u8]) -> Vec<u8> {
        let size = 7 + body.len() as u16;
        let mut raw = vec![head_type];
        raw.extend_from_slice(&flags.to_le_bytes());
        raw.extend_from_slice(&size.to_le_bytes());
        raw.extend_from_slice(body);
        let crc = (crc32fast::hash(&raw) & 0xFFFF) as u16;
        let mut out = crc.to_le_bytes().to_vec();
        out.extend(raw);
        out
    }

    /// A RAR 4 archive with *stored* entries (no compression).
    pub fn cbr4(path: &Path, entries: &[(&str, Vec<u8>)]) {
        let mut out = b"Rar!\x1a\x07\x00".to_vec();
        out.extend(rar_block(0x73, 0, &[0u8; 6]));
        for (name, data) in entries {
            // like WinRAR: a non-ASCII name gets the Unicode part (LHD_UNICODE) behind the narrow
            // one – without it UnRAR on Windows reads the narrow bytes as OEM code page (CI)
            let (n, flags) = rar4_name(name);
            let n = n.as_slice();
            let mut body = Vec::new();
            body.extend_from_slice(&(data.len() as u32).to_le_bytes()); // packed
            body.extend_from_slice(&(data.len() as u32).to_le_bytes()); // unpacked
            body.push(3); // host: Unix
            body.extend_from_slice(&crc32fast::hash(data).to_le_bytes());
            body.extend_from_slice(&0x5A6B_1234u32.to_le_bytes()); // DOS time
            body.push(20); // version
            body.push(0x30); // method: store
            body.extend_from_slice(&(n.len() as u16).to_le_bytes());
            body.extend_from_slice(&0o100644u32.to_le_bytes());
            body.extend_from_slice(n);
            out.extend(rar_block(0x74, 0x8000 | flags, &body));
            out.extend_from_slice(data);
        }
        out.extend(rar_block(0x7B, 0x4000, &[]));
        std::fs::write(path, out).unwrap();
    }

    /// RAR 4 file name field: ASCII as is; otherwise the UTF-8 bytes, a zero and the name in
    /// UnRAR's `EncodeFileName` form (high byte 0, every UTF-16 unit as op 2 = low, high).
    fn rar4_name(name: &str) -> (Vec<u8>, u16) {
        const LHD_UNICODE: u16 = 0x0200;
        if name.is_ascii() {
            return (name.as_bytes().to_vec(), 0);
        }
        let mut field = name.as_bytes().to_vec();
        field.push(0);
        field.push(0); // high byte
        for units in name.encode_utf16().collect::<Vec<_>>().chunks(4) {
            // two bits per unit, from the top: 0b10 = a full 16-bit unit follows
            field.push(0b1010_1010 << (2 * (4 - units.len())));
            for u in units {
                field.extend_from_slice(&u.to_le_bytes());
            }
        }
        (field, LHD_UNICODE)
    }
}

fn testdata(name: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("testdata/archives")
        .join(name)
}

fn budget() -> Budget<'static> {
    Budget::new(TIME_LIMIT, None)
}

fn names(entries: &[Entry]) -> Vec<&str> {
    entries.iter().map(|e| e.name.as_str()).collect()
}

fn pages() -> Vec<(&'static str, Vec<u8>)> {
    vec![
        ("Heft ä/002.jpg", build::jpeg(40, 60, 2)),
        ("Heft ä/001.jpg", build::jpeg(40, 60, 1)),
        ("Heft ä/info.txt", b"hallo".to_vec()),
    ]
}

/// Lists the book, reads `001.jpg` and checks the bytes.
fn round_trip(path: &Path, expected: Container) {
    let (container, entries) = list(path, &budget()).unwrap();
    assert_eq!(container, expected);
    let mut n = names(&entries);
    n.sort();
    assert_eq!(n, ["Heft ä/001.jpg", "Heft ä/002.jpg", "Heft ä/info.txt"]);
    let e = entries
        .iter()
        .find(|e| e.name.ends_with("001.jpg"))
        .unwrap();
    let data = read(path, container, e, MAX_ENTRY_BYTES, &budget()).unwrap();
    assert_eq!(data, build::jpeg(40, 60, 1));
}

#[test]
fn detects_by_content_not_extension() {
    assert_eq!(detect_bytes(b"PK\x03\x04rest"), Some(Container::Zip));
    assert_eq!(detect_bytes(b"Rar!\x1a\x07\x00x"), Some(Container::Rar));
    assert_eq!(detect_bytes(b"Rar!\x1a\x07\x01\x00x"), Some(Container::Rar));
    assert_eq!(
        detect_bytes(&[b'7', b'z', 0xBC, 0xAF, 0x27, 0x1C, 0]),
        Some(Container::SevenZ)
    );
    assert_eq!(detect_bytes(b"%PDF-1.7"), Some(Container::Pdf));
    assert_eq!(detect_bytes(b"hello"), None);
    let d = tempfile::tempdir().unwrap();
    // a ".cbr" that is a ZIP (8 of them in Marc's collection)
    let p = d.path().join("Wilder Westen 03.cbr");
    build::cbz(&p, &pages());
    round_trip(&p, Container::Zip);
}

#[test]
fn all_containers() {
    let d = tempfile::tempdir().unwrap();
    let z = d.path().join("a.cbz");
    build::cbz(&z, &pages());
    round_trip(&z, Container::Zip);
    let t = d.path().join("a.cbt");
    build::cbt(&t, &pages());
    round_trip(&t, Container::Tar);
    let r = d.path().join("a.cbr");
    build::cbr4(&r, &pages());
    round_trip(&r, Container::Rar);
    for solid in [false, true] {
        let s = d.path().join(format!("a-{solid}.cb7"));
        build::cb7(&s, &pages(), solid);
        round_trip(&s, Container::SevenZ);
    }
}

#[test]
fn rar_fixtures_of_the_unrar_crate() {
    // RAR 5 + compression + Unicode, solid, encrypted (from files-and-folders testdata)
    let (c, e) = list(&testdata("rar-unicode.rar"), &budget()).unwrap();
    assert_eq!(c, Container::Rar);
    assert_eq!(e.len(), 1);
    let (c, e) = list(&testdata("rar-solid.rar"), &budget()).unwrap();
    let last = e.last().unwrap();
    let data = read(
        &testdata("rar-solid.rar"),
        c,
        last,
        MAX_ENTRY_BYTES,
        &budget(),
    )
    .unwrap();
    assert_eq!(data.len() as u64, last.size);
    let (c, e) = list(&testdata("rar-crypted.rar"), &budget()).unwrap();
    let err = read(
        &testdata("rar-crypted.rar"),
        c,
        &e[0],
        MAX_ENTRY_BYTES,
        &budget(),
    )
    .unwrap_err();
    assert_eq!(err.code, FsErrorCode::ArchiveEncrypted);
    let err = list(&testdata("rar-comment-hpw-password.rar"), &budget()).unwrap_err();
    assert_eq!(err.code, FsErrorCode::ArchiveEncrypted);
}

#[test]
fn unrar_library_is_linked() {
    // UnRAR's API version (8 or later knows RAR 5)
    assert!(rar::dll_version() >= 8, "{}", rar::dll_version());
}

#[test]
fn hostile_rar_names_and_lying_sizes() {
    // names are only strings for sorting – nothing is written; a lying size is caught
    let p = testdata("rar4-slip.rar");
    let (c, e) = list(&p, &budget()).unwrap();
    assert!(names(&e).contains(&"../evil.txt"));
    assert!(!names(&e).contains(&"link"), "links are not files");
    let liar = e.iter().find(|x| x.name == "liar.txt").unwrap();
    assert!(read(&p, c, liar, MAX_ENTRY_BYTES, &budget()).is_err());
}

#[test]
fn sevenz_fixtures() {
    let (c, e) = list(&testdata("sevenzip-solid3.7z"), &budget()).unwrap();
    assert_eq!(c, Container::SevenZ);
    let z = e.iter().find(|x| x.name == "z.txt").unwrap();
    let data = read(
        &testdata("sevenzip-solid3.7z"),
        c,
        z,
        MAX_ENTRY_BYTES,
        &budget(),
    )
    .unwrap();
    assert_eq!(data.len(), 5000);
    let (c, e) = list(&testdata("sevenzip-enc-data.7z"), &budget()).unwrap();
    let f = e.iter().find(|x| x.size > 0).unwrap();
    assert!(f.encrypted);
    assert_eq!(
        read(
            &testdata("sevenzip-enc-data.7z"),
            c,
            f,
            MAX_ENTRY_BYTES,
            &budget()
        )
        .unwrap_err()
        .code,
        FsErrorCode::ArchiveEncrypted
    );
    assert_eq!(
        list(&testdata("sevenzip-enc-names.7z"), &budget())
            .unwrap_err()
            .code,
        FsErrorCode::ArchiveEncrypted
    );
}

#[test]
fn sevenz_bombs_are_refused_before_allocating() {
    for name in [
        "bomb-header.7z",
        "bomb-files.7z",
        "bomb-zero-start.7z",
        "bomb-digests.7z",
        "bomb-bzip2-header.7z",
        "bomb-aes-header.7z",
        "bomb-folders.7z",
    ] {
        let err = list(&testdata(name), &budget()).unwrap_err();
        assert!(
            matches!(
                err.code,
                FsErrorCode::ArchiveError
                    | FsErrorCode::ArchiveTooLarge
                    | FsErrorCode::ArchiveEncrypted
            ),
            "{name}: {err:?}"
        );
    }
}

#[test]
fn entry_limits() {
    let d = tempfile::tempdir().unwrap();
    let p = d.path().join("big.cbz");
    build::cbz(&p, &[("big.jpg", vec![7u8; 300_000])]);
    let (c, e) = list(&p, &budget()).unwrap();
    // declared size above the limit
    assert_eq!(
        read(&p, c, &e[0], 100_000, &budget()).unwrap_err().code,
        FsErrorCode::ArchiveTooLarge
    );
    // a lying declared size: the real data is still bounded
    let mut lying = e[0].clone();
    lying.size = 10;
    assert_eq!(
        read(&p, c, &lying, 100_000, &budget()).unwrap_err().code,
        FsErrorCode::ArchiveTooLarge
    );
}

#[test]
fn budget_stops_reading() {
    let d = tempfile::tempdir().unwrap();
    let p = d.path().join("a.cbz");
    build::cbz(&p, &pages());
    let cancel = AtomicBool::new(true);
    let b = Budget::new(TIME_LIMIT, Some(&cancel));
    assert_eq!(list(&p, &b).unwrap_err().code, FsErrorCode::Timeout);
    let expired = Budget::new(Duration::ZERO, None);
    assert_eq!(list(&p, &expired).unwrap_err().code, FsErrorCode::Timeout);
}

#[test]
fn broken_and_unknown_books() {
    let d = tempfile::tempdir().unwrap();
    let junk = d.path().join("junk.cbz");
    std::fs::write(&junk, b"not a book at all").unwrap();
    assert_eq!(
        list(&junk, &budget()).unwrap_err().code,
        FsErrorCode::UnsupportedFormat
    );
    let cut = d.path().join("cut.cbz");
    build::cbz(&cut, &pages());
    let data = std::fs::read(&cut).unwrap();
    std::fs::write(&cut, &data[..data.len() / 2]).unwrap();
    assert_eq!(
        list(&cut, &budget()).unwrap_err().code,
        FsErrorCode::ArchiveError
    );
    let pdf = d.path().join("Make 01.pdf");
    let mut f = std::fs::File::create(&pdf).unwrap();
    f.write_all(b"%PDF-1.4\n%...").unwrap();
    assert_eq!(
        list(&pdf, &budget()).unwrap_err().code,
        FsErrorCode::UnsupportedFormat
    );
    assert_eq!(
        list(&d.path().join("missing.cbz"), &budget())
            .unwrap_err()
            .code,
        FsErrorCode::NotFound
    );
}

/// End of a ZIP whose directory claims `entries` records of `dir_size` bytes (ZIP64 form).
fn zip64_tail(entries: u64, dir_size: u64) -> Vec<u8> {
    let mut out = b"PK\x03\x04".to_vec();
    out.resize(64, 0);
    let eocd64_at = out.len() as u64;
    out.extend_from_slice(b"PK\x06\x06");
    out.extend_from_slice(&44u64.to_le_bytes()); // size of the rest
    out.extend_from_slice(&[45, 0, 45, 0]); // versions
    out.extend_from_slice(&[0; 8]); // disk numbers
    out.extend_from_slice(&entries.to_le_bytes()); // on this disk
    out.extend_from_slice(&entries.to_le_bytes()); // total
    out.extend_from_slice(&dir_size.to_le_bytes());
    out.extend_from_slice(&0u64.to_le_bytes()); // directory offset
    out.extend_from_slice(b"PK\x06\x07");
    out.extend_from_slice(&[0; 4]);
    out.extend_from_slice(&eocd64_at.to_le_bytes());
    out.extend_from_slice(&1u32.to_le_bytes());
    out.extend_from_slice(b"PK\x05\x06");
    out.extend_from_slice(&[0; 4]);
    out.extend_from_slice(&[0xFF; 4]); // entries: see ZIP64
    out.extend_from_slice(&[0xFF; 8]); // size + offset: see ZIP64
    out.extend_from_slice(&[0; 2]);
    out
}

/// Listing reads the central directory only – not one place of the file per entry (that is what a
/// hard disk or a network share is slow at). A broken local header is an error of its page.
#[test]
fn listing_a_zip_does_not_touch_the_entries() {
    let d = tempfile::tempdir().unwrap();
    let p = d.path().join("a.cbz");
    build::cbz(
        &p,
        &[
            ("1.jpg", build::jpeg(40, 60, 1)),
            ("2.jpg", build::jpeg(40, 60, 2)),
        ],
    );
    let mut data = std::fs::read(&p).unwrap();
    let second = data[4..]
        .windows(4)
        .position(|w| w == b"PK\x03\x04")
        .unwrap()
        + 4;
    data[second..second + 4].copy_from_slice(b"XXXX");
    std::fs::write(&p, data).unwrap();
    let budget = Budget::new(TIME_LIMIT, None);
    let (container, entries) = list(&p, &budget).unwrap();
    let names: Vec<&str> = entries.iter().map(|e| e.name.as_str()).collect();
    assert_eq!(names, ["1.jpg", "2.jpg"]);
    assert!(read(&p, container, &entries[0], MAX_ENTRY_BYTES, &budget).is_ok());
    assert!(read(&p, container, &entries[1], MAX_ENTRY_BYTES, &budget).is_err());
}

#[test]
fn zip_directory_is_checked_before_it_is_parsed() {
    let d = tempfile::tempdir().unwrap();
    let p = d.path().join("many.cbz");
    std::fs::write(&p, zip64_tail(10_000_000, 46 * 10_000_000)).unwrap();
    assert_eq!(
        zip_book::check_directory(&p).unwrap_err().code,
        FsErrorCode::ArchiveTooLarge
    );
    std::fs::write(&p, zip64_tail(10, 1 << 30)).unwrap();
    assert_eq!(
        zip_book::check_directory(&p).unwrap_err().code,
        FsErrorCode::ArchiveTooLarge
    );
    assert_eq!(
        list(&p, &budget()).unwrap_err().code,
        FsErrorCode::ArchiveTooLarge
    );
    // ordinary books pass
    build::cbz(&p, &pages());
    zip_book::check_directory(&p).unwrap();
}

#[test]
fn data_skipped_before_the_cover_is_bounded() {
    let d = tempfile::tempdir().unwrap();
    let p = d.path().join("solid.cb7");
    build::cb7(
        &p,
        &[
            ("a.bin", vec![0u8; 3 << 20]),
            ("z.jpg", build::jpeg(8, 8, 1)),
        ],
        true,
    );
    let (c, e) = list(&p, &budget()).unwrap();
    let cover = e.iter().find(|e| e.name == "z.jpg").unwrap();
    let small = Budget::new(TIME_LIMIT, None).with_skip_limit(1 << 20);
    assert_eq!(
        read(&p, c, cover, MAX_ENTRY_BYTES, &small)
            .unwrap_err()
            .code,
        FsErrorCode::ArchiveTooLarge
    );
    read(&p, c, cover, MAX_ENTRY_BYTES, &budget()).unwrap();
}

/// Reads `wanted` (names) of a book with `read_many`; outcome per name in arrival order.
fn many(path: &Path, wanted: &[&str], take: Take) -> Vec<(String, Result<Vec<u8>, FsErrorCode>)> {
    let (container, entries) = list(path, &budget()).unwrap();
    let positions: Vec<usize> = wanted
        .iter()
        .map(|w| entries.iter().find(|e| e.name == *w).unwrap().pos)
        .collect();
    let mut out = Vec::new();
    read_many(
        path,
        container,
        &positions,
        take,
        &budget(),
        &mut |pos, r| {
            let name = entries.iter().find(|e| e.pos == pos).unwrap().name.clone();
            out.push((name, r.map_err(|e| e.code)));
            true
        },
    )
    .unwrap();
    out
}

fn reader_pages() -> Vec<(&'static str, Vec<u8>)> {
    vec![
        ("Hägar 🦸/p1.jpg", build::jpeg(40, 60, 1)),
        ("Hägar 🦸/notes.txt", vec![7u8; 5000]),
        ("Hägar 🦸/p2.png", build::png(30, 20)),
        ("Hägar 🦸/p3.jpg", build::jpeg(50, 70, 3)),
    ]
}

fn all_books(dir: &Path) -> Vec<PathBuf> {
    let p = reader_pages();
    let z = dir.join("a.cbz");
    build::cbz(&z, &p);
    let t = dir.join("a.cbt");
    build::cbt(&t, &p);
    let r = dir.join("a.cbr");
    build::cbr4(&r, &p);
    let s = dir.join("solid.cb7");
    build::cb7(&s, &p, true);
    let n = dir.join("plain.cb7");
    build::cb7(&n, &p, false);
    vec![z, t, r, s, n]
}

#[test]
fn read_many_reads_every_wanted_entry_once() {
    let d = tempfile::tempdir().unwrap();
    let want = ["Hägar 🦸/p3.jpg", "Hägar 🦸/p1.jpg", "Hägar 🦸/p2.png"];
    for book in all_books(d.path()) {
        let got = many(&book, &want, Take::Whole(MAX_ENTRY_BYTES));
        assert_eq!(got.len(), 3, "{book:?}");
        for (name, data) in &got {
            let expected = &reader_pages().into_iter().find(|p| p.0 == name).unwrap().1;
            assert_eq!(data.as_ref().unwrap(), expected, "{book:?} {name}");
        }
        let order: Vec<&str> = got.iter().map(|g| g.0.as_str()).collect();
        if book.extension().unwrap() == "cbz" {
            // ZIP: in the order asked
            assert_eq!(order, want);
        } else {
            // the others: in book order
            assert_eq!(
                order,
                ["Hägar 🦸/p1.jpg", "Hägar 🦸/p2.png", "Hägar 🦸/p3.jpg"],
                "{book:?}"
            );
        }
    }
}

#[test]
fn read_many_prefix_and_per_entry_limits() {
    let d = tempfile::tempdir().unwrap();
    for book in all_books(d.path()) {
        let got = many(
            &book,
            &["Hägar 🦸/p1.jpg", "Hägar 🦸/notes.txt", "Hägar 🦸/p3.jpg"],
            Take::Prefix(100),
        );
        assert!(
            got.iter().all(|g| g.1.as_ref().unwrap().len() == 100),
            "{book:?}"
        );
        assert_eq!(
            got[0].1.as_ref().unwrap()[..],
            build::jpeg(40, 60, 1)[..100]
        );
        // an entry over the limit is an error of that entry only – the pass goes on in step
        let got = many(
            &book,
            &["Hägar 🦸/notes.txt", "Hägar 🦸/p3.jpg"],
            Take::Whole(4000),
        );
        assert_eq!(got[0].1, Err(FsErrorCode::ArchiveTooLarge), "{book:?}");
        assert_eq!(
            got[1].1.as_ref().unwrap(),
            &build::jpeg(50, 70, 3),
            "{book:?}"
        );
    }
}

#[test]
fn read_many_stops_when_asked_and_on_cancel() {
    let d = tempfile::tempdir().unwrap();
    for book in all_books(d.path()) {
        let (container, entries) = list(&book, &budget()).unwrap();
        let all: Vec<usize> = entries.iter().map(|e| e.pos).collect();
        let mut seen = 0;
        read_many(
            &book,
            container,
            &all,
            Take::Prefix(10),
            &budget(),
            &mut |_, _| {
                seen += 1;
                false
            },
        )
        .unwrap();
        assert_eq!(seen, 1, "{book:?}");
        let cancel = AtomicBool::new(true);
        let cancelled = Budget::new(TIME_LIMIT, Some(&cancel));
        let err = read_many(
            &book,
            container,
            &all,
            Take::Prefix(10),
            &cancelled,
            &mut |_, _| true,
        )
        .unwrap_err();
        assert_eq!(err.code, FsErrorCode::Timeout, "{book:?}");
    }
}

#[test]
fn sequential_books() {
    let d = tempfile::tempdir().unwrap();
    let books = all_books(d.path());
    let seq: Vec<bool> = books
        .iter()
        .map(|b| is_sequential(b, detect(b).unwrap()).unwrap())
        .collect();
    assert_eq!(seq, [false, false, false, true, true]);
    let solid = testdata("rar-solid.rar");
    assert!(is_sequential(&solid, Container::Rar).unwrap());
    // the pass over a solid RAR gets every file
    let (c, entries) = list(&solid, &budget()).unwrap();
    let all: Vec<usize> = entries.iter().map(|e| e.pos).collect();
    let mut n = 0;
    read_many(
        &solid,
        c,
        &all,
        Take::Whole(MAX_ENTRY_BYTES),
        &budget(),
        &mut |_, r| {
            assert!(r.is_ok());
            n += 1;
            true
        },
    )
    .unwrap();
    assert_eq!(n, entries.len());
}

/// The drive goes away in the middle of an entry: an error of the moment, not a broken page
/// that would be remembered (review 018 M2). What a decoder says is about the data.
#[test]
fn an_error_of_the_system_is_not_broken_data() {
    struct Failing(fn() -> std::io::Error);
    impl std::io::Read for Failing {
        fn read(&mut self, _: &mut [u8]) -> std::io::Result<usize> {
            Err((self.0)())
        }
    }
    let path = Path::new("a.cbz");
    let budget = Budget::new(std::time::Duration::from_secs(5), None);
    let read = |e| {
        read_limited(&mut Failing(e), 1, 100, &budget, path)
            .unwrap_err()
            .code
    };
    // EIO
    assert_eq!(read(|| std::io::Error::from_raw_os_error(5)), {
        FsError::from_io(&std::io::Error::from_raw_os_error(5), path).code
    });
    assert_ne!(
        read(|| std::io::Error::from_raw_os_error(5)),
        FsErrorCode::ArchiveError
    );
    assert_eq!(
        read(|| std::io::Error::new(std::io::ErrorKind::InvalidData, "crc")),
        FsErrorCode::ArchiveError
    );
}
