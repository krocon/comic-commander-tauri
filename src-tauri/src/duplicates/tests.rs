//! Tests of the duplicate search (design 010 §4) and builders of test books for the jobs.

use super::hash::PART;
use super::*;
use crate::book::tests::build;
use crate::pdf::tests::make;
use std::fs;
use std::path::PathBuf;

/// Generated pages: a smooth "photo" (gradients, a disc, stripes) – the patterns of
/// `book::tests::build::jpeg` are too regular for a perceptual hash. Übernommen aus
/// files-and-folders-tauri `duplicates/images.rs` (`testimg`).
pub(crate) mod testimg {
    use image::{ImageBuffer, Rgb, RgbImage};

    pub fn photo(w: u32, h: u32, variant: u32) -> RgbImage {
        ImageBuffer::from_fn(w, h, |x, y| {
            let (fx, fy) = (f64::from(x) / f64::from(w), f64::from(y) / f64::from(h));
            let v = f64::from(variant);
            let (cx, cy) = (
                0.3 + 0.4 * ((v * 0.7).sin() * 0.5 + 0.5),
                0.35 + 0.1 * v.cos(),
            );
            let d = ((fx - cx).powi(2) + (fy - cy).powi(2)).sqrt();
            let disc = if d < 0.18 { 110.0 } else { 0.0 };
            let stripe = if (fx * (3.0 + v)).fract() < 0.2 {
                40.0
            } else {
                0.0
            };
            let r = 40.0 + 150.0 * fx + disc;
            let g = 30.0 + 120.0 * fy + stripe;
            let b = 90.0 + 60.0 * (1.0 - fx) * fy + disc / 2.0;
            Rgb([r.min(255.0) as u8, g.min(255.0) as u8, b.min(255.0) as u8])
        })
    }

    /// The title page of volume `n` of a series: the same layout (a banner on top, a frame),
    /// another picture inside.
    pub fn volume(w: u32, h: u32, n: u32) -> RgbImage {
        let mut img = photo(w, h, 40 + n * 7);
        for (x, y, px) in img.enumerate_pixels_mut() {
            let banner = y < h / 8;
            let frame = x < w / 30 || x >= w - w / 30 || y >= h - h / 40;
            if banner {
                *px = Rgb([200, 30, 30]);
            } else if frame {
                *px = Rgb([20, 20, 20]);
            }
        }
        img
    }

    /// A page that is far from every other one: a coarse random picture, smooth in between.
    pub fn plate(w: u32, h: u32, n: u32) -> RgbImage {
        let cell = |x: u32, y: u32| {
            let mut z = (u64::from(n) << 16 | u64::from(y * 16 + x)).wrapping_add(1);
            z = z.wrapping_mul(0x9e37_79b9_7f4a_7c15);
            z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
            (z >> 56) as f64
        };
        ImageBuffer::from_fn(w, h, |x, y| {
            let (fx, fy) = (
                7.0 * f64::from(x) / f64::from(w),
                7.0 * f64::from(y) / f64::from(h),
            );
            let (cx, cy) = (fx.floor(), fy.floor());
            let (tx, ty) = (fx - cx, fy - cy);
            let (cx, cy) = (cx as u32, cy as u32);
            let v = cell(cx, cy) * (1.0 - tx) * (1.0 - ty)
                + cell(cx + 1, cy) * tx * (1.0 - ty)
                + cell(cx, cy + 1) * (1.0 - tx) * ty
                + cell(cx + 1, cy + 1) * tx * ty;
            Rgb([v as u8, (v * 0.9) as u8, (v * 0.7) as u8])
        })
    }

    pub fn jpeg(img: &RgbImage, quality: u8) -> Vec<u8> {
        let mut out = Vec::new();
        let enc = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, quality);
        img.write_with_encoder(enc).unwrap();
        out
    }

    /// Page `page` of book `book` (300 × 450).
    pub fn page(book: u32, page: u32, quality: u8) -> Vec<u8> {
        jpeg(&photo(300, 450, book * 100 + page), quality)
    }

    /// The first `n` pages of book `book`, named so that they sort in reading order.
    pub fn pages(book: u32, n: u32, quality: u8) -> Vec<(String, Vec<u8>)> {
        (1..=n)
            .map(|i| (format!("Heft ä/page{i}.jpg"), page(book, i, quality)))
            .collect()
    }
}

/// The plates `range`, `width` pixels wide, named `001.jpg` … in reading order.
pub(crate) fn plates(
    range: std::ops::Range<u32>,
    width: u32,
    quality: u8,
) -> Vec<(String, Vec<u8>)> {
    range
        .enumerate()
        .map(|(i, n)| {
            (
                format!("{:03}.jpg", i + 1),
                testimg::jpeg(&testimg::plate(width, width * 3 / 2, n), quality),
            )
        })
        .collect()
}

/// Names the pages `001.jpg` … again, in their order.
pub(crate) fn numbered(pages: Vec<(String, Vec<u8>)>) -> Vec<(String, Vec<u8>)> {
    pages
        .into_iter()
        .enumerate()
        .map(|(i, (_, data))| (format!("{:03}.jpg", i + 1), data))
        .collect()
}

pub(crate) fn refs(pages: &[(String, Vec<u8>)]) -> Vec<(&str, Vec<u8>)> {
    pages.iter().map(|(n, d)| (n.as_str(), d.clone())).collect()
}

/// A ZIP with stored (not deflated) entries.
pub(crate) fn cbz_stored(path: &Path, entries: &[(&str, Vec<u8>)]) {
    use std::io::Write;
    let mut w = zip::ZipWriter::new(fs::File::create(path).unwrap());
    let o =
        zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);
    for (name, data) in entries {
        w.start_file(*name, o).unwrap();
        w.write_all(data).unwrap();
    }
    w.finish().unwrap();
}

/// A PDF of scanned pages: every page is one embedded JPEG.
pub(crate) fn scan_pdf(path: &Path, pages: &[(String, Vec<u8>)]) {
    let pages: Vec<make::Page> = pages
        .iter()
        .map(|(_, data)| make::Page::Jpeg {
            w: 600,
            h: 900,
            data: data.clone(),
            px: (300, 450),
            cs: "DeviceRGB",
        })
        .collect();
    fs::write(path, make::pdf(&pages)).unwrap();
}

pub(crate) const EXTENSIONS: &[&str] = &[".cbz", ".cbr", ".cb7", ".cbt", ".pdf"];

/// The books of `root` as the scan lists them.
pub(crate) fn scan(root: &Path) -> Vec<BookEntry> {
    let extensions: Vec<String> = EXTENSIONS.iter().map(|e| (*e).to_owned()).collect();
    crate::scan::scan(root, &extensions).unwrap().0
}

/// A library in a temp folder (its real place – macOS: `/var` is a link).
pub(crate) struct Lib {
    _tmp: tempfile::TempDir,
    pub root: PathBuf,
}

pub(crate) fn lib() -> Lib {
    let tmp = tempfile::tempdir().unwrap();
    let root = fs::canonicalize(tmp.path()).unwrap().join("Comics ä 🦸");
    fs::create_dir(&root).unwrap();
    Lib { _tmp: tmp, root }
}

impl Lib {
    pub fn path(&self, rel: &str) -> PathBuf {
        let p = self.root.join(rel);
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        p
    }
}

fn exact_only() -> DupOptions {
    DupOptions {
        similar: false,
        scan: false,
        name: false,
        threshold: 8,
    }
}

fn no_names() -> DupOptions {
    DupOptions {
        name: false,
        scan: false,
        ..DupOptions::default()
    }
}

fn run_with(books: &[BookEntry], options: &DupOptions) -> Found {
    find(
        books,
        options,
        &Mutex::new(DupCache::default()),
        &Control::default(),
        &|_| {},
    )
}

fn run(lib: &Lib, options: &DupOptions) -> (Vec<BookEntry>, Found) {
    let books = scan(&lib.root);
    let found = run_with(&books, options);
    assert!(!found.cancelled);
    (books, found)
}

fn rel<'a>(books: &'a [BookEntry], id: &str) -> &'a str {
    &books.iter().find(|b| b.id == id).unwrap().rel_path
}

/// The groups as (kind, names of the members in order).
fn shape(books: &[BookEntry], found: &Found) -> Vec<(Relation, Vec<String>)> {
    found
        .groups
        .iter()
        .map(|g| {
            (
                g.kind,
                g.members
                    .iter()
                    .map(|m| rel(books, &m.book_id).to_owned())
                    .collect(),
            )
        })
        .collect()
}

fn member<'a>(books: &[BookEntry], found: &'a Found, name: &str) -> &'a DupMember {
    found
        .groups
        .iter()
        .flat_map(|g| &g.members)
        .find(|m| rel(books, &m.book_id) == name)
        .unwrap_or_else(|| panic!("{name} is in no group"))
}

fn names(list: &[&str]) -> Vec<String> {
    list.iter().map(|s| (*s).to_owned()).collect()
}

/// Big files that agree in head and tail but differ in the middle.
fn big(fill: u8, middle: u8) -> Vec<u8> {
    let mut v = vec![fill; 3 * PART as usize];
    v[PART as usize + 100] = middle;
    v
}

// --- stage 1 -----------------------------------------------------------------------------

#[test]
fn the_same_bytes_under_other_names_are_a_group() {
    let l = lib();
    fs::write(l.path("a/Eins ä.cbz"), "hallo welt").unwrap();
    fs::write(l.path("a/unter ordner/Zwei 🎉 - Kopie.cbz"), "hallo welt").unwrap();
    fs::write(l.path("b/drei.cbr"), "hallo welt").unwrap();
    fs::write(l.path("b/anders.cbz"), "hallo wElt").unwrap(); // same size, other content
    fs::write(l.path("b/leer1.cbz"), "").unwrap();
    fs::write(l.path("b/leer2.cbz"), "").unwrap(); // empty files are no books
    fs::write(l.path("a/big1.cbz"), big(7, 1)).unwrap();
    fs::write(l.path("b/big2.cbz"), big(7, 1)).unwrap();
    // same head + tail, other middle (a damaged copy): only the full comparison before a copy
    // goes away sees that – the search does not read whole files
    fs::write(l.path("b/big3.cbz"), big(7, 2)).unwrap();
    let mut tail = big(7, 1);
    *tail.last_mut().unwrap() = 9;
    fs::write(l.path("b/big4.cbz"), tail).unwrap(); // same head, other end
    let (books, found) = run(&l, &exact_only());
    assert_eq!(
        shape(&books, &found),
        vec![
            (
                Relation::Identical,
                names(&["a/big1.cbz", "b/big2.cbz", "b/big3.cbz"])
            ),
            (
                Relation::Identical,
                names(&[
                    "a/Eins ä.cbz",
                    "a/unter ordner/Zwei 🎉 - Kopie.cbz",
                    "b/drei.cbr"
                ])
            ),
        ]
    );
    assert_eq!(found.groups[0].id, 1);
    assert_eq!(found.groups[1].id, 2);
    let m = member(&books, &found, "b/big2.cbz");
    assert_eq!(
        (m.relation, m.exact, &m.same_as, m.links, m.distance),
        (Relation::Identical, Some(1), &None, None, None)
    );
    // these are no archives: the container is not known, and nobody tried to open them
    assert_eq!(m.container, None);
    assert_eq!((m.pages, m.width, m.height), (None, None, None));
    assert_eq!(found.stats.books, 10);
    // four files of one size and four of another were read
    assert_eq!(found.stats.hashed, 8);
    assert_eq!((found.stats.fingerprinted, found.stats.from_cache), (0, 0));
    assert!(found.error_list.is_empty() && !found.stats.truncated);
}

#[test]
fn a_hard_link_is_the_same_file_not_a_copy() {
    let l = lib();
    let original = l.path("Band 01.cbz");
    fs::write(&original, "the bytes of a book").unwrap();
    fs::hard_link(&original, l.path("Link auf Band 01.cbz")).unwrap();
    // file + link alone: nothing to remove, no group
    let (_, found) = run(&l, &exact_only());
    assert!(found.groups.is_empty(), "{:?}", found.groups);
    // with a real copy: a group of two files, the link is shown with the file it is
    fs::write(l.path("sub/Kopie.cbz"), "the bytes of a book").unwrap();
    let (books, found) = run(&l, &exact_only());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Identical,
            names(&["Band 01.cbz", "Link auf Band 01.cbz", "sub/Kopie.cbz"])
        )]
    );
    let first = member(&books, &found, "Band 01.cbz");
    let link = member(&books, &found, "Link auf Band 01.cbz");
    let copy = member(&books, &found, "sub/Kopie.cbz");
    assert_eq!((&first.same_as, first.links), (&None, Some(2)));
    assert_eq!(
        (link.same_as.as_deref(), link.links),
        (Some(first.book_id.as_str()), Some(2))
    );
    assert_eq!((&copy.same_as, copy.links), (&None, None));
    assert_eq!(found.stats.hashed, 2, "the file is read once, not per name");
}

#[cfg(unix)]
#[test]
fn a_link_to_a_book_is_the_same_file_as_its_target() {
    use std::os::unix::fs::symlink;
    let l = lib();
    let real = l.path("echt/Band 01.cbz");
    fs::write(&real, "the bytes of a book").unwrap();
    symlink(&real, l.path("Verweis.cbz")).unwrap();
    let (books, found) = run(&l, &exact_only());
    assert_eq!(books.len(), 2, "the scan lists links to files");
    assert!(found.groups.is_empty(), "{:?}", found.groups);
    fs::write(l.path("zz Kopie.cbz"), "the bytes of a book").unwrap();
    let (books, found) = run(&l, &exact_only());
    assert_eq!(found.groups.len(), 1);
    assert_eq!(found.groups[0].members.len(), 3);
    let real = member(&books, &found, "echt/Band 01.cbz");
    let link = member(&books, &found, "Verweis.cbz");
    // the first name in list order stands for the file
    assert_eq!(link.same_as.as_deref(), Some(real.book_id.as_str()));
    assert_eq!(real.same_as, None);
}

// --- stage 2 -----------------------------------------------------------------------------

/// Volume `n` of a series: the same layout on the title, the same editorial pages inside, one
/// page of its own.
fn volume_pages(n: u32) -> Vec<(String, Vec<u8>)> {
    vec![
        (
            "01.jpg".into(),
            testimg::jpeg(&testimg::volume(300, 450, n), 85),
        ),
        ("02.jpg".into(), testimg::page(9, 2, 85)),
        ("03.jpg".into(), testimg::page(9, 3, 85)),
        ("04.jpg".into(), testimg::page(50 + n, 4, 85)),
        ("05.jpg".into(), testimg::page(50 + n, 5, 85)),
    ]
}

#[test]
fn the_same_pages_in_another_container_are_similar() {
    let l = lib();
    let pages = testimg::pages(1, 6, 90);
    build::cbz(&l.path("Heft 1.cbz"), &refs(&pages));
    // repacked: stored, the pages in another order, plus junk that is no page
    let mut shuffled = pages.clone();
    shuffled.reverse();
    shuffled.push(("__MACOSX/._page1.jpg".into(), b"junk".to_vec()));
    shuffled.push(("Heft ä/.thumb.jpg".into(), b"junk".to_vec()));
    shuffled.push(("ComicInfo.xml".into(), b"<ComicInfo/>".to_vec()));
    cbz_stored(&l.path("neu/Heft 1 (stored).cbz"), &refs(&shuffled));
    build::cb7(&l.path("neu/Heft 1 solid.cb7"), &refs(&pages), true);
    build::cbt(&l.path("neu/Heft 1.cbt"), &refs(&pages));
    // a `.cbr` that is a RAR, and one that is a ZIP (8 of them in Marc's collection)
    build::cbr4(&l.path("neu/Heft 1 rar.cbr"), &refs(&pages));
    build::cbz(&l.path("neu/Heft 1 zip.cbr"), &refs(&shuffled));
    // scanned again with a lower quality
    build::cbz(&l.path("q50/Heft 1.cbz"), &refs(&testimg::pages(1, 6, 50)));
    // another book with as many pages
    build::cbz(&l.path("Heft 2.cbz"), &refs(&testimg::pages(2, 6, 90)));
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Similar,
            names(&[
                "Heft 1.cbz",
                "neu/Heft 1 (stored).cbz",
                "neu/Heft 1 rar.cbr",
                "neu/Heft 1 solid.cb7",
                "neu/Heft 1 zip.cbr",
                "neu/Heft 1.cbt",
                "q50/Heft 1.cbz",
            ])
        )]
    );
    let container = |name: &str| member(&books, &found, name).container;
    assert_eq!(container("Heft 1.cbz"), Some(ContainerKind::Zip));
    assert_eq!(
        container("neu/Heft 1 solid.cb7"),
        Some(ContainerKind::SevenZ)
    );
    assert_eq!(container("neu/Heft 1.cbt"), Some(ContainerKind::Tar));
    assert_eq!(container("neu/Heft 1 rar.cbr"), Some(ContainerKind::Rar));
    assert_eq!(
        container("neu/Heft 1 zip.cbr"),
        Some(ContainerKind::Zip),
        "by content"
    );
    for m in &found.groups[0].members {
        assert_eq!(
            (m.relation, m.pages, m.width, m.height),
            (Relation::Similar, Some(6), Some(300), Some(450)),
            "{}",
            rel(&books, &m.book_id)
        );
        assert_eq!((m.exact, &m.same_as, m.links), (None, &None, None));
    }
    // the same bytes of pages: distance 0; the other quality is close, not equal
    assert_eq!(
        member(&books, &found, "neu/Heft 1 solid.cb7").distance,
        Some(0)
    );
    let q50 = member(&books, &found, "q50/Heft 1.cbz").distance.unwrap();
    assert!(q50 <= 8, "{q50}");
    assert_eq!(
        (
            found.stats.fingerprinted,
            found.stats.not_comparable,
            found.stats.from_cache
        ),
        (8, 0, 0)
    );
    assert!(found.error_list.is_empty(), "{:?}", found.error_list);
    // strict: with no bit of difference allowed the other quality may fall out, the repacked
    // ones never do
    let strict = run_with(
        &books,
        &DupOptions {
            threshold: 0,
            ..no_names()
        },
    );
    assert!(strict.groups[0].members.len() >= 6);
}

#[test]
fn a_page_more_at_the_end_is_the_same_book_at_the_front_another() {
    let l = lib();
    let pages = testimg::pages(1, 9, 85);
    build::cbz(&l.path("Heft.cbz"), &refs(&pages));
    let mut bonus = pages.clone();
    bonus.push(("Heft ä/page10.jpg".into(), testimg::page(7, 1, 85)));
    build::cbz(&l.path("Heft + Bonus.cbz"), &refs(&bonus));
    let mut scanlation = pages.clone();
    scanlation.push(("Heft ä/page0.jpg".into(), testimg::page(7, 2, 85)));
    build::cbz(&l.path("Heft mit Vorspann.cbz"), &refs(&scanlation));
    // two pages more: not "one more at the end"
    let mut longer = bonus.clone();
    longer.push(("Heft ä/page11.jpg".into(), testimg::page(7, 3, 85)));
    build::cbz(&l.path("Heft + 2.cbz"), &refs(&longer));
    let (books, found) = run(&l, &no_names());
    // the largest file becomes the centre; "+ 2" is one page from "+ Bonus", two from "Heft"
    let group: Vec<&str> = found.groups[0]
        .members
        .iter()
        .map(|m| rel(&books, &m.book_id))
        .collect();
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    assert!(group.contains(&"Heft.cbz") || group.contains(&"Heft + 2.cbz"));
    assert!(group.contains(&"Heft + Bonus.cbz"), "{group:?}");
    assert!(!group.contains(&"Heft mit Vorspann.cbz"), "{group:?}");
    // only the two the acceptance criterion names
    fs::remove_file(l.path("Heft + 2.cbz")).unwrap();
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(Relation::Similar, names(&["Heft + Bonus.cbz", "Heft.cbz"]))]
    );
    assert_eq!(member(&books, &found, "Heft.cbz").pages, Some(9));
    assert_eq!(member(&books, &found, "Heft + Bonus.cbz").pages, Some(10));
}

#[test]
fn volumes_of_a_series_are_no_duplicates() {
    let l = lib();
    for n in [1, 2, 3, 5] {
        build::cbz(
            &l.path(&format!("Asterix/Asterix {n:02}.cbz")),
            &refs(&volume_pages(n)),
        );
    }
    let (books, found) = run(&l, &DupOptions::default());
    assert!(found.groups.is_empty(), "{:?}", shape(&books, &found));
    assert_eq!(found.stats.fingerprinted, 4);
    // … but the same volume twice is found among them
    build::cbt(
        &l.path("Asterix/doppelt/Asterix 2.cbt"),
        &refs(&volume_pages(2)),
    );
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(
        shape(&books, &found),
        vec![(
            // five pages, all compared
            Relation::Scan,
            names(&["Asterix/Asterix 02.cbz", "Asterix/doppelt/Asterix 2.cbt"])
        )]
    );
}

#[test]
fn a_flat_title_page_is_not_comparable() {
    let l = lib();
    let white = testimg::jpeg(
        &image::RgbImage::from_pixel(300, 450, image::Rgb([250, 250, 250])),
        90,
    );
    let black = testimg::jpeg(
        &image::RgbImage::from_pixel(300, 450, image::Rgb([0, 0, 0])),
        90,
    );
    // two different books that both start with an empty page
    let with_title = |title: &Vec<u8>, book: u32| {
        let mut pages = vec![("00.jpg".to_owned(), title.clone())];
        pages.extend(testimg::pages(book, 3, 85));
        pages
    };
    build::cbz(&l.path("weiss 1.cbz"), &refs(&with_title(&white, 1)));
    build::cbz(&l.path("weiss 2.cbz"), &refs(&with_title(&white, 2)));
    build::cbz(&l.path("schwarz 1.cbz"), &refs(&with_title(&black, 1)));
    // an empty page inside (end paper) is fine – on both sides, or the books differ
    let inner = |blank: bool| {
        let mut pages = testimg::pages(3, 4, 85);
        if blank {
            pages[1].1 = white.clone();
        }
        pages
    };
    build::cbz(&l.path("Vorsatz a.cbz"), &refs(&inner(true)));
    build::cbt(&l.path("Vorsatz b.cbt"), &refs(&inner(true)));
    build::cb7(&l.path("ohne Vorsatz.cb7"), &refs(&inner(false)), false);
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Similar,
            names(&["Vorsatz a.cbz", "Vorsatz b.cbt"])
        )]
    );
    assert_eq!(found.stats.not_comparable, 3);
    assert!(found.error_list.is_empty(), "not comparable is no error");
}

#[test]
fn a_pdf_of_the_same_pages_is_similar_to_the_archive() {
    let l = lib();
    let pages = testimg::pages(4, 5, 90);
    build::cbz(&l.path("Make 01.cbz"), &refs(&pages));
    scan_pdf(&l.path("pdf/Make 2021-01.pdf"), &pages);
    scan_pdf(&l.path("pdf/Anderes Heft.pdf"), &testimg::pages(5, 5, 90));
    // a PDF without scans is rendered: shapes and text, the same on every page
    let vector: Vec<make::Page> = (0..3)
        .map(|_| make::Page::Vector { w: 400, h: 600 })
        .collect();
    fs::write(l.path("pdf/Vektor a.pdf"), make::pdf(&vector)).unwrap();
    let mut longer = vector;
    longer.push(make::Page::Vector { w: 400, h: 600 });
    fs::write(l.path("pdf/Vektor b.pdf"), make::pdf(&longer)).unwrap();
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![
            (
                Relation::Similar,
                names(&["Make 01.cbz", "pdf/Make 2021-01.pdf"])
            ),
            (
                Relation::Similar,
                names(&["pdf/Vektor a.pdf", "pdf/Vektor b.pdf"])
            ),
        ]
    );
    let pdf = member(&books, &found, "pdf/Make 2021-01.pdf");
    assert_eq!(
        (
            pdf.container,
            pdf.pages,
            pdf.width,
            pdf.height,
            pdf.distance
        ),
        (
            Some(ContainerKind::Pdf),
            Some(5),
            Some(300),
            Some(450),
            Some(0)
        )
    );
    // a rendered page has no pixels of its own: its size in points
    let vector = member(&books, &found, "pdf/Vektor b.pdf");
    assert_eq!(
        (vector.pages, vector.width, vector.height),
        (Some(4), Some(400), Some(600))
    );
    assert!(found.error_list.is_empty(), "{:?}", found.error_list);
}

#[test]
fn broken_and_encrypted_books_are_listed_and_the_run_goes_on() {
    let l = lib();
    let pages = testimg::pages(6, 4, 85);
    build::cbz(&l.path("gut a.cbz"), &refs(&pages));
    build::cbt(&l.path("gut b.cbt"), &refs(&pages));
    fs::write(l.path("kaputt ä.cbz"), b"PK\x03\x04 nothing").unwrap();
    fs::write(l.path("kein Buch.cbz"), b"plain text, no archive").unwrap();
    build::cbz(&l.path("nur Text.cbz"), &[("a.txt", b"hallo".to_vec())]);
    build::cbz(
        &l.path("kaputte Seite.cbz"),
        &[("p1.jpg", b"\xff\xd8 broken".to_vec())],
    );
    let testdata = Path::new(env!("CARGO_MANIFEST_DIR")).join("testdata");
    // encrypted names: the list cannot be read
    fs::copy(
        testdata.join("archives/sevenzip-enc-names.7z"),
        l.path("verschlüsselt.cb7"),
    )
    .unwrap();
    // an encrypted page: the flag in the local header and in the directory of a ZIP
    let locked = l.path("verschlüsselt.cbz");
    cbz_stored(&locked, &[("p1.jpg", testimg::page(1, 1, 80))]);
    let mut zip = fs::read(&locked).unwrap();
    let directory = zip.windows(4).rposition(|w| w == b"PK\x01\x02").unwrap();
    zip[6] |= 1;
    zip[directory + 8] |= 1;
    fs::write(&locked, zip).unwrap();
    fs::copy(
        testdata.join("pdf/encrypted.pdf"),
        l.path("verschlüsselt.pdf"),
    )
    .unwrap();
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(Relation::Similar, names(&["gut a.cbz", "gut b.cbt"]))]
    );
    let mut errors: Vec<(&str, FsErrorCode)> = found
        .error_list
        .iter()
        .map(|e| (e.rel_path.as_str(), e.code))
        .collect();
    errors.sort_by_key(|e| e.0);
    assert_eq!(
        errors,
        vec![
            ("kaputt ä.cbz", FsErrorCode::ArchiveError),
            ("kaputte Seite.cbz", FsErrorCode::UnsupportedImage),
            ("kein Buch.cbz", FsErrorCode::UnsupportedFormat),
            ("nur Text.cbz", FsErrorCode::NoImage),
            ("verschlüsselt.cb7", FsErrorCode::ArchiveEncrypted),
            ("verschlüsselt.cbz", FsErrorCode::ArchiveEncrypted),
            ("verschlüsselt.pdf", FsErrorCode::ArchiveEncrypted),
        ]
    );
    assert_eq!(found.stats.books, 9);
    assert_eq!(found.stats.fingerprinted, 9);
    // nothing was unpacked next to the books
    assert_eq!(fs::read_dir(&l.root).unwrap().count(), 9);
}

/// Runs a search that is cancelled by the first event `when` says yes to.
fn run_until(
    books: &[BookEntry],
    options: &DupOptions,
    cache: &Mutex<DupCache>,
    when: &(dyn Fn(&DupEvent) -> bool + Sync),
) -> Found {
    let control = Control::default();
    find(books, options, cache, &control, &|e| {
        if when(&e) {
            control.cancel();
        }
    })
}

fn in_phase(wanted: DupPhase) -> impl Fn(&DupEvent) -> bool + Sync {
    move |e| matches!(e, DupEvent::Progress { phase, .. } if *phase == wanted)
}

/// Every group of `part` is (a part of) a group of `whole`.
fn assert_part_of(books: &[BookEntry], part: &Found, whole: &Found) {
    for g in &part.groups {
        assert!(g.members.len() > 1);
        let fits = whole.groups.iter().any(|w| {
            g.members.iter().all(|m| {
                w.members.iter().any(|n| {
                    // what begins alike is looked at more closely by the scan stage
                    n.book_id == m.book_id
                        && (n.relation == m.relation || m.relation == Relation::Similar)
                })
            })
        });
        assert!(
            fits,
            "{:?} not in {:?}",
            shape(books, part),
            shape(books, whole)
        );
    }
}

#[test]
fn a_search_can_be_cancelled_in_every_phase() {
    let l = lib();
    for i in 0..12 {
        build::cbz(
            &l.path(&format!("Band {i:02}.cbz")),
            &refs(&testimg::pages(10 + i, 2, 80)),
        );
    }
    // pairs of the same size: there is something to hash
    for i in 0..4 {
        fs::write(l.path(&format!("x{i}.cbz")), big(i / 2, 1)).unwrap();
    }
    // and the same pages twice: something to compare as a whole
    for i in 0..3 {
        let pages = plates(100 * i..100 * i + 6, 200, 85);
        build::cbz(&l.path(&format!("y{i} a.cbz")), &refs(&pages));
        build::cbt(&l.path(&format!("y{i} b.cbt")), &refs(&pages));
    }
    let books = scan(&l.root);
    let options = DupOptions::default();
    let whole = run_with(&books, &options);
    assert_eq!(whole.groups.len(), 5, "{:?}", shape(&books, &whole));
    assert_eq!(whole.stats.scanned, 6);
    assert!(
        whole
            .groups
            .iter()
            .flat_map(|g| &g.members)
            .all(|m| !m.open)
    );
    assert_eq!(whole.stats.left, DupLeft::default());
    for (phase, left) in [
        (DupPhase::Listing, Some((22, 22))),
        (DupPhase::Hashing, None),
        (DupPhase::Fingerprinting, None),
        (DupPhase::Scanning, None),
        // everything was read by then: nothing is missing
        (DupPhase::Grouping, Some((0, 0))),
    ] {
        let cache = Mutex::new(DupCache::default());
        let found = run_until(&books, &options, &cache, &in_phase(phase));
        assert_eq!(found.cancelled, phase != DupPhase::Grouping, "{phase:?}");
        assert_part_of(&books, &found, &whole);
        // what a cancel cuts short is no error of a book
        if phase < DupPhase::Scanning {
            assert!(found.error_list.is_empty(), "{phase:?}");
        }
        if let Some(left) = left {
            let got = (found.stats.left.hashing, found.stats.left.fingerprinting);
            assert_eq!(got, left, "{phase:?}");
        }
        if phase == DupPhase::Fingerprinting {
            // stage 1 was over: its groups are certain
            assert_eq!(found.stats.left.hashing, 0);
            assert!(found.stats.left.fingerprinting > 0);
            assert!(found.groups.len() >= 2);
            // how many candidates there are is not known yet
            assert_eq!(found.stats.left.scanning, None);
        }
        if phase == DupPhase::Scanning {
            assert!(found.stats.left.scanning > Some(0), "{:?}", found.stats);
            // … and those say that nobody compared the rest (review 018 M1)
            let alike = found.groups.iter().filter(|g| g.kind == Relation::Similar);
            assert!(alike.clone().count() > 0);
            for g in alike {
                assert!(g.members.iter().any(|m| m.open), "{g:?}");
            }
        }
        // the next run goes on with the cache and ends like one in one piece
        let after = find(&books, &options, &cache, &Control::default(), &|_| {});
        assert_eq!(after.groups, whole.groups, "{phase:?}");
        assert!(!after.cancelled);
        assert!(
            found.stats.fingerprinted + after.stats.fingerprinted
                <= whole.stats.fingerprinted + MAX_WORKERS,
            "{phase:?}: read twice"
        );
        assert!(
            found.stats.scanned + after.stats.scanned <= whole.stats.scanned + MAX_WORKERS,
            "{phase:?}: read twice"
        );
    }
    // not cancelled: every phase is told, in order, and the search ends with the groups
    let seen = Mutex::new(Vec::new());
    let found = find(
        &books,
        &DupOptions::default(),
        &Mutex::new(DupCache::default()),
        &Control::default(),
        &|e| {
            if let DupEvent::Progress {
                phase, done, total, ..
            } = e
            {
                assert!(done <= total || total == 0, "{phase:?} {done}/{total}");
                let mut seen = lock(&seen);
                if seen.last() != Some(&phase) {
                    seen.push(phase);
                }
            }
        },
    );
    assert_eq!(
        *lock(&seen),
        [
            DupPhase::Listing,
            DupPhase::Hashing,
            DupPhase::Fingerprinting,
            DupPhase::Scanning,
            DupPhase::Grouping
        ]
    );
    assert!(!found.cancelled);
    assert_eq!(found.groups.len(), 5, "{:?}", shape(&books, &found));
}

/// Design 018 D.1/D.2: stage 1 finishes one size after the other.
#[test]
fn a_cancel_while_hashing_keeps_the_sizes_that_are_done() {
    let l = lib();
    let sized = |name: &str, parts: usize, middle: u8| {
        let mut v = vec![7u8; parts * PART as usize];
        v[PART as usize + 100] = middle;
        fs::write(l.path(name), v).unwrap();
    };
    for (pair, parts) in [("a", 3), ("b", 4), ("c", 5)] {
        sized(&format!("{pair}1.cbz"), parts, 1);
        sized(&format!("{pair}2.cbz"), parts, 1);
    }
    // the same size as `c`, another end
    let mut other = vec![7u8; 5 * PART as usize];
    *other.last_mut().unwrap() = 2;
    fs::write(l.path("c3.cbz"), other).unwrap();
    let books = scan(&l.root);
    let whole = run_with(&books, &exact_only());
    assert_eq!(whole.groups.len(), 3);
    // `done` says how many books are through: after both of the first size
    let cache = Mutex::new(DupCache::default());
    let found = run_until(
        &books,
        &exact_only(),
        &cache,
        &|e| matches!(e, DupEvent::Progress { phase: DupPhase::Hashing, done, .. } if *done >= 2),
    );
    // events are throttled: at least the last one (7 of 7) comes – then nothing is left
    assert_part_of(&books, &found, &whole);
    let grouped: usize = found.groups.iter().map(|g| g.members.len()).sum();
    if found.cancelled {
        assert!(found.stats.left.hashing > 0);
        assert!(grouped + found.stats.left.hashing >= 6);
    } else {
        assert_eq!(found.groups, whole.groups);
    }
}

#[test]
fn names_are_suggested_only_for_books_that_were_looked_at() {
    let l = lib();
    build::cbz(&l.path("a/Heft 1.cbz"), &refs(&testimg::pages(1, 2, 80)));
    build::cbz(&l.path("b/Heft-01.cbz"), &refs(&testimg::pages(2, 2, 80)));
    let books = scan(&l.root);
    let options = DupOptions::default();
    assert_eq!(run_with(&books, &options).groups.len(), 1);
    // cancelled before a book was opened: not even a suggestion
    let cache = Mutex::new(DupCache::default());
    let found = run_until(&books, &options, &cache, &in_phase(DupPhase::Hashing));
    assert!(found.cancelled && found.groups.is_empty());
    assert_eq!(found.stats.left.fingerprinting, 2);
}

/// Design 018 E14: what a listener needs is in the event.
#[test]
fn every_progress_event_says_which_phase_of_how_many() {
    let l = lib();
    fs::write(l.path("a.cbz"), "x").unwrap();
    let books = scan(&l.root);
    for (options, phases) in [
        (
            exact_only(),
            vec![DupPhase::Listing, DupPhase::Hashing, DupPhase::Grouping],
        ),
        (no_names(), no_names().phases()),
    ] {
        assert_eq!(options.phases(), phases);
        find(
            &books,
            &options,
            &Mutex::new(DupCache::default()),
            &Control::default(),
            &|e| {
                if let DupEvent::Progress {
                    phase,
                    phase_no,
                    phases: n,
                    remaining_ms,
                    ..
                } = e
                {
                    assert_eq!(n, phases.len());
                    assert_eq!(phases[phase_no - 1], phase);
                    assert_eq!(remaining_ms, None, "nothing measured yet");
                }
            },
        );
    }
}

#[test]
fn a_paused_search_says_so_and_goes_on() {
    let l = lib();
    for i in 0..6 {
        build::cbz(
            &l.path(&format!("Band {i:02}.cbz")),
            &refs(&testimg::pages(30 + i, 2, 80)),
        );
    }
    let books = scan(&l.root);
    let control = Control::default();
    control.set_paused(true);
    let paused_seen = AtomicBool::new(false);
    let resumed_seen = AtomicBool::new(false);
    let found = std::thread::scope(|s| {
        let search = s.spawn(|| {
            find(
                &books,
                &DupOptions::default(),
                &Mutex::new(DupCache::default()),
                &control,
                &|e| {
                    if let DupEvent::Progress { paused, .. } = e {
                        if paused {
                            paused_seen.store(true, Ordering::SeqCst);
                        } else if paused_seen.load(Ordering::SeqCst) {
                            resumed_seen.store(true, Ordering::SeqCst);
                        }
                    }
                },
            )
        });
        let until = std::time::Instant::now() + Duration::from_secs(20);
        while !paused_seen.load(Ordering::SeqCst) {
            assert!(std::time::Instant::now() < until, "no paused event");
            std::thread::sleep(Duration::from_millis(5));
        }
        std::thread::sleep(Duration::from_millis(150));
        assert!(!search.is_finished(), "a paused search waits");
        control.set_paused(false);
        search.join().unwrap()
    });
    assert!(!found.cancelled);
    assert!(resumed_seen.load(Ordering::SeqCst));
    assert_eq!(found.stats.fingerprinted, 6);
}

// --- stage 3 and the veto ------------------------------------------------------------------

fn with_meta(books: &mut [BookEntry], name: &str, series: &str, number: &str) {
    let book = books.iter_mut().find(|b| b.rel_path == name).unwrap();
    book.meta = Some(Box::new(BookMeta {
        series: Some(series.into()),
        number: Some(number.into()),
        ..BookMeta::default()
    }));
}

#[test]
fn equal_names_are_a_suggestion() {
    let l = lib();
    // the same name after normalising, other scans inside (not similar)
    build::cbt(&l.path("Heft-01.cbt"), &refs(&testimg::pages(1, 4, 85)));
    build::cbz(&l.path("neu/Heft 1.cbz"), &refs(&testimg::pages(2, 4, 85)));
    build::cbz(
        &l.path("neu/Heft 1 (Digital) - Kopie.cbz"),
        &refs(&testimg::pages(3, 4, 85)),
    );
    // other volumes
    build::cbz(&l.path("Heft 2.cbz"), &refs(&testimg::pages(4, 4, 85)));
    build::cbz(&l.path("Heft 10.cbz"), &refs(&testimg::pages(5, 4, 85)));
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Name,
            names(&[
                "Heft-01.cbt",
                "neu/Heft 1 (Digital) - Kopie.cbz",
                "neu/Heft 1.cbz"
            ])
        )]
    );
    for m in &found.groups[0].members {
        assert_eq!(
            (m.relation, m.exact, m.distance),
            (Relation::Name, None, None)
        );
        // the fingerprint was read all the same: pages and size are shown
        assert_eq!((m.pages, m.width), (Some(4), Some(300)));
    }
    // names off: nothing
    let found = run_with(&books, &no_names());
    assert!(found.groups.is_empty());
    // without fingerprints the container is still told (sniffed for the members)
    let found = run_with(
        &books,
        &DupOptions {
            similar: false,
            scan: false,
            ..DupOptions::default()
        },
    );
    assert_eq!(found.groups.len(), 1);
    let m = member(&books, &found, "Heft-01.cbt");
    assert_eq!((m.container, m.pages), (Some(ContainerKind::Tar), None));
    assert_eq!(found.stats.fingerprinted, 0);
}

#[test]
fn comic_info_vetoes_other_volumes() {
    assert!(!veto(None, None));
    let meta = |series: Option<&str>, number: Option<&str>| BookMeta {
        series: series.map(str::to_owned),
        number: number.map(str::to_owned),
        ..BookMeta::default()
    };
    let a = meta(Some("Asterix"), Some("1"));
    assert!(!veto(Some(&a), None));
    assert!(!veto(Some(&a), Some(&meta(Some("Asterix"), None))));
    assert!(!veto(Some(&a), Some(&meta(None, Some("2")))));
    assert!(!veto(Some(&a), Some(&meta(Some(" asterix "), Some("01")))));
    assert!(!veto(
        Some(&meta(Some("Ha\u{308}gar"), Some("007"))),
        Some(&meta(Some("H\u{e4}gar"), Some("7")))
    ));
    assert!(veto(Some(&a), Some(&meta(Some("Asterix"), Some("2")))));
    assert!(veto(Some(&a), Some(&meta(Some("Obelix"), Some("1")))));
    assert!(veto(Some(&a), Some(&meta(Some("Asterix"), Some("1.5")))));
    assert!(veto(Some(&a), Some(&meta(Some("Asterix"), Some("10")))));
    assert!(!veto(
        Some(&meta(Some("X"), Some("0"))),
        Some(&meta(Some("X"), Some("000")))
    ));
    assert!(veto(
        Some(&meta(Some("X"), Some("0.5"))),
        Some(&meta(Some("X"), Some("5")))
    ));

    let l = lib();
    // the same name and even the same pages – but ComicInfo says: other numbers
    let pages = testimg::pages(1, 4, 85);
    build::cbz(&l.path("a/Spezial.cbz"), &refs(&pages));
    build::cbt(&l.path("b/Spezial.cbt"), &refs(&pages));
    build::cb7(&l.path("c/Spezial.cb7"), &refs(&pages), false);
    let mut books = scan(&l.root);
    let found = run_with(&books, &DupOptions::default());
    assert_eq!(found.groups.len(), 1);
    assert_eq!(found.groups[0].members.len(), 3);
    with_meta(&mut books, "a/Spezial.cbz", "Spezial", "1");
    with_meta(&mut books, "b/Spezial.cbt", "Spezial", "2");
    // the third says nothing: it goes with the first that takes it
    let found = run_with(&books, &DupOptions::default());
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    let members: Vec<&str> = found.groups[0]
        .members
        .iter()
        .map(|m| rel(&books, &m.book_id))
        .collect();
    assert_eq!(members.len(), 2);
    assert!(members.contains(&"c/Spezial.cb7"));
    // all three numbered apart: no group at all, neither similar nor by name
    with_meta(&mut books, "c/Spezial.cb7", "Spezial", "3");
    let found = run_with(&books, &DupOptions::default());
    assert!(found.groups.is_empty(), "{:?}", shape(&books, &found));
    // the same bytes stay the same bytes, whatever ComicInfo says
    fs::copy(l.path("a/Spezial.cbz"), l.path("d/Kopie.cbz")).unwrap();
    let mut books = scan(&l.root);
    with_meta(&mut books, "a/Spezial.cbz", "Spezial", "1");
    with_meta(&mut books, "d/Kopie.cbz", "Spezial", "2");
    with_meta(&mut books, "b/Spezial.cbt", "Spezial", "3");
    with_meta(&mut books, "c/Spezial.cb7", "Spezial", "4");
    let found = run_with(&books, &DupOptions::default());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Identical,
            names(&["a/Spezial.cbz", "d/Kopie.cbz"])
        )]
    );
}

// --- one group per book (E5) -----------------------------------------------------------------

#[test]
fn the_stages_merge_into_one_group_per_book() {
    let l = lib();
    let pages = testimg::pages(1, 5, 90);
    // the same bytes twice …
    build::cbz(&l.path("Asterix 05.cbz"), &refs(&pages));
    fs::copy(
        l.path("Asterix 05.cbz"),
        l.path("alt/Asterix 05 - Kopie.cbz"),
    )
    .unwrap();
    // … the same pages in another container …
    build::cb7(&l.path("neu/A5 neu gepackt.cb7"), &refs(&pages), true);
    // … and a book that only shares the name with them
    build::cbt(
        &l.path("zz/Asterix 5.cbt"),
        &refs(&testimg::pages(2, 5, 90)),
    );
    // a second pair of the same bytes, similar to nothing
    fs::write(l.path("x/roh 1.cbz"), b"no book, but the same bytes").unwrap();
    fs::write(l.path("x/roh 2.cbz"), b"no book, but the same bytes").unwrap();
    // and a single book
    build::cbz(&l.path("Tim 01.cbz"), &refs(&testimg::pages(3, 5, 90)));
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(
        shape(&books, &found),
        vec![
            (
                Relation::Name,
                names(&[
                    "alt/Asterix 05 - Kopie.cbz",
                    "Asterix 05.cbz",
                    "neu/A5 neu gepackt.cb7",
                    "zz/Asterix 5.cbt",
                ])
            ),
            (Relation::Identical, names(&["x/roh 1.cbz", "x/roh 2.cbz"])),
        ]
    );
    let m = |name: &str| member(&books, &found, name);
    let (a, copy, repacked, named) = (
        m("Asterix 05.cbz"),
        m("alt/Asterix 05 - Kopie.cbz"),
        m("neu/A5 neu gepackt.cb7"),
        m("zz/Asterix 5.cbt"),
    );
    // the pair of the same bytes is a sub-group; both are similar to the repacked one
    assert_eq!((a.relation, a.exact), (Relation::Identical, Some(1)));
    assert_eq!((copy.relation, copy.exact), (Relation::Identical, Some(1)));
    assert_eq!(
        (repacked.relation, repacked.exact),
        // begins alike (stage 2) and is the same to the last page (018)
        (Relation::Scan, None)
    );
    assert!(a.distance.is_some() && copy.distance == a.distance && repacked.distance.is_some());
    // the fingerprint of the pair was read once and is shown for both
    assert_eq!((a.pages, copy.pages), (Some(5), Some(5)));
    // one per file content, not per name (the raw pair was tried too – and is no book)
    assert_eq!(found.stats.fingerprinted, 5);
    assert_eq!(found.error_list.len(), 1);
    assert_eq!(found.error_list[0].code, FsErrorCode::UnsupportedFormat);
    // by name only: no distance – two members that both have one are `similar` to each other
    assert_eq!(
        (named.relation, named.exact, named.distance),
        (Relation::Name, None, None)
    );
    // every book is in at most one group
    let mut ids: Vec<&str> = found
        .groups
        .iter()
        .flat_map(|g| g.members.iter().map(|m| m.book_id.as_str()))
        .collect();
    ids.sort_unstable();
    let before = ids.len();
    ids.dedup();
    assert_eq!(ids.len(), before);

    // without the name stage the group is `similar`; without both stages only the same bytes
    let found = run_with(&books, &no_names());
    assert_eq!(found.groups[0].kind, Relation::Similar);
    assert_eq!(found.groups[0].members.len(), 3);
    let found = run_with(&books, &exact_only());
    assert_eq!(
        shape(&books, &found),
        vec![
            (
                Relation::Identical,
                names(&["alt/Asterix 05 - Kopie.cbz", "Asterix 05.cbz"])
            ),
            (Relation::Identical, names(&["x/roh 1.cbz", "x/roh 2.cbz"])),
        ]
    );
}

#[test]
fn two_pairs_of_the_same_bytes_with_the_same_pages_are_one_similar_group() {
    let l = lib();
    let pages = testimg::pages(1, 4, 90);
    build::cbz(&l.path("a.cbz"), &refs(&pages));
    fs::copy(l.path("a.cbz"), l.path("a2.cbz")).unwrap();
    build::cbt(&l.path("b.cbt"), &refs(&pages));
    fs::copy(l.path("b.cbt"), l.path("b2.cbt")).unwrap();
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Similar,
            names(&["a.cbz", "a2.cbz", "b.cbt", "b2.cbt"])
        )]
    );
    let exact = |name: &str| member(&books, &found, name).exact;
    assert_eq!(exact("a.cbz"), exact("a2.cbz"));
    assert_eq!(exact("b.cbt"), exact("b2.cbt"));
    assert_ne!(exact("a.cbz"), exact("b.cbt"));
    assert!(
        found.groups[0]
            .members
            .iter()
            .all(|m| m.relation == Relation::Identical && m.distance.is_some())
    );
}

#[test]
fn more_books_than_the_limit_are_told() {
    // the limit itself is not built here (200 000 files) – the flag is a plain comparison
    let l = lib();
    fs::write(l.path("a.cbz"), b"x").unwrap();
    let (_, found) = run(&l, &exact_only());
    assert!(!found.stats.truncated);
    assert_eq!(MAX_BOOKS, 200_000);
}

/// Review 010 #1: the fingerprint looks at the first four pages – volumes that begin alike
/// (the same front matter) would be one group. Names that differ only in a number veto it.
#[test]
fn volumes_with_the_same_first_pages_are_no_duplicates() {
    let l = lib();
    for n in [1u32, 2, 10] {
        let mut pages = testimg::pages(1, 4, 85);
        pages.push(("Heft ä/page5.jpg".into(), testimg::page(40 + n, 5, 85)));
        build::cbz(&l.path(&format!("Serie {n:02}.cbz")), &refs(&pages));
    }
    let (books, found) = run(&l, &DupOptions::default());
    assert!(found.groups.is_empty(), "{:?}", shape(&books, &found));
    // the same volume under another spelling is still found
    let mut pages = testimg::pages(1, 4, 85);
    pages.push(("Heft ä/page5.jpg".into(), testimg::page(42, 5, 85)));
    build::cbt(&l.path("alt/Serie_2 (Digital).cbt"), &refs(&pages));
    let (books, found) = run(&l, &no_names());
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Similar,
            names(&["alt/Serie_2 (Digital).cbt", "Serie 02.cbz"])
        )]
    );
}

// --- the same volume in another scan (design 018 A) ------------------------------------------

use super::align::At;

fn pair<'a>(books: &[BookEntry], found: &'a Found, a: &str, b: &str) -> &'a DupPair {
    found
        .groups
        .iter()
        .flat_map(|g| &g.pairs)
        .find(|p| rel(books, &p.a) == a && rel(books, &p.b) == b)
        .unwrap_or_else(|| panic!("{a} and {b} were not compared"))
}

/// The case the prompt was written for: two scans of one volume, each there twice.
#[test]
fn two_scans_of_one_volume_are_one_group_of_four() {
    let l = lib();
    // scan A: the double page is one image, a page of the scanner at the end
    let mut a = plates(0..12, 200, 90);
    a.push((
        String::new(),
        testimg::jpeg(&testimg::plate(200, 300, 900), 90),
    ));
    build::cbz(
        &l.path("Die rote Kaiserin 1 (Splitter)(2000).cbz"),
        &refs(&numbered(a)),
    );
    // scan B: larger, compressed again, page 3 split in two others, one blank page inside
    let mut b = plates(0..12, 220, 60);
    b.splice(2..3, plates(700..702, 220, 60));
    let blank = image::RgbImage::from_pixel(220, 330, image::Rgb([250, 250, 250]));
    b.insert(1, (String::new(), testimg::jpeg(&blank, 60)));
    build::cbt(
        &l.path("neu/Die_rote_Kaiserin_01_(c2c)_(2000).cbt"),
        &refs(&numbered(b)),
    );
    fs::copy(
        l.path("Die rote Kaiserin 1 (Splitter)(2000).cbz"),
        l.path("zz/a.cbz"),
    )
    .unwrap();
    fs::copy(
        l.path("neu/Die_rote_Kaiserin_01_(c2c)_(2000).cbt"),
        l.path("zz/b.cbt"),
    )
    .unwrap();
    // the next volume, and another book of the same length
    build::cbz(
        &l.path("Die rote Kaiserin 2 (Splitter)(2001).cbz"),
        &refs(&plates(100..112, 200, 90)),
    );
    let (books, found) = run(&l, &DupOptions::default());
    let (first, second) = (
        "Die rote Kaiserin 1 (Splitter)(2000).cbz",
        "neu/Die_rote_Kaiserin_01_(c2c)_(2000).cbt",
    );
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Scan,
            names(&[first, second, "zz/a.cbz", "zz/b.cbt"])
        )]
    );
    assert_eq!(found.stats.scanned, 2, "one per content, only candidates");
    let of = |name: &str| member(&books, &found, name);
    for name in [first, second] {
        assert_eq!(of(name).relation, Relation::Identical, "{name}");
    }
    assert_eq!(of(first).exact, of("zz/a.cbz").exact);
    assert_ne!(of(first).exact, of(second).exact);
    assert_eq!(
        (of(first).median_width, of(first).median_height),
        (Some(200), Some(300))
    );
    assert_eq!(of("zz/b.cbt").median_width, Some(220));
    // told once per two contents
    assert_eq!(found.groups[0].pairs.len(), 1);
    let p = pair(&books, &found, first, second);
    assert_eq!(p.verdict, Verdict::Same);
    assert!((p.cover_a - 11.0 / 13.0).abs() < 1e-9 && (p.cover_b - 11.0 / 13.0).abs() < 1e-9);
    let gaps: Vec<_> = p.gaps.iter().map(|g| (g.at, g.a, g.b)).collect();
    assert_eq!(gaps, [(At::Middle, 1, 2), (At::End, 1, 0)]);
}

#[test]
fn a_volume_in_a_complete_edition_is_shown_but_no_copy() {
    let l = lib();
    build::cbz(&l.path("Tim 1.cbz"), &refs(&plates(0..8, 150, 85)));
    build::cbz(&l.path("Tim 1-3.cbz"), &refs(&plates(0..24, 160, 85)));
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(
        shape(&books, &found),
        vec![(Relation::Contained, names(&["Tim 1-3.cbz", "Tim 1.cbz"]))]
    );
    let p = &found.groups[0].pairs[0];
    assert_eq!(p.verdict, Verdict::Contained);
    assert_eq!((rel(&books, &p.b), p.cover_b), ("Tim 1.cbz", 1.0));
    assert!(
        found.groups[0]
            .members
            .iter()
            .all(|m| m.relation == Relation::Contained)
    );
    // a real copy of the volume: the edition joins their group, still as what it is
    build::cbt(&l.path("b/Tim 01.cbt"), &refs(&plates(0..8, 150, 70)));
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    assert_eq!(
        member(&books, &found, "Tim 1-3.cbz").relation,
        Relation::Contained
    );
    assert_eq!(member(&books, &found, "Tim 1.cbz").relation, Relation::Scan);
    assert_eq!(found.groups[0].kind, Relation::Contained);
}

#[test]
fn half_of_the_pages_is_partial_and_a_candidate_alone_is_nothing() {
    let l = lib();
    let mut half = plates(0..6, 150, 85);
    half.extend(plates(500..506, 150, 85));
    build::cbz(&l.path("Rahan 1.cbz"), &refs(&plates(0..12, 150, 85)));
    build::cbz(&l.path("b/Rahan 01 (neu).cbz"), &refs(&numbered(half)));
    // the same loose key, other pages: compared, and no group
    build::cbz(
        &l.path("Akim 1 (Hethke).cbz"),
        &refs(&plates(200..210, 150, 85)),
    );
    build::cbz(
        &l.path("Akim 1 (1953).cbz"),
        &refs(&plates(300..310, 150, 85)),
    );
    let options = DupOptions {
        name: false,
        ..DupOptions::default()
    };
    let (books, found) = run(&l, &options);
    assert_eq!(
        shape(&books, &found),
        vec![(
            Relation::Partial,
            names(&["b/Rahan 01 (neu).cbz", "Rahan 1.cbz"])
        )]
    );
    assert_eq!(found.stats.scanned, 4);
    // the same name does not turn "partly the same" into a copy
    let found = run_with(&books, &DupOptions::default());
    let rahan = found
        .groups
        .iter()
        .find(|g| rel(&books, &g.members[0].book_id).contains("Rahan"))
        .unwrap();
    assert_eq!(rahan.kind, Relation::Partial);
}

#[test]
fn a_scan_is_found_across_the_formats() {
    let l = lib();
    let pages = plates(0..9, 180, 90);
    build::cbr4(&l.path("Serie 7.cbr"), &refs(&pages));
    scan_pdf(&l.path("b/Serie_07_(2001).pdf"), &plates(0..9, 300, 70));
    // one page lost in the middle: still the volume, the gap says so
    let mut lost = plates(0..9, 180, 90);
    lost.remove(4);
    build::cb7(&l.path("c/Serie 7 [Scan].cb7"), &refs(&lost), true);
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    assert_eq!(found.groups[0].members.len(), 3);
    assert_eq!(found.groups[0].kind, Relation::Scan);
    let p = pair(&books, &found, "c/Serie 7 [Scan].cb7", "Serie 7.cbr");
    let gaps: Vec<_> = p.gaps.iter().map(|g| (g.at, g.a, g.b, g.page_b)).collect();
    assert_eq!(gaps, [(At::Middle, 0, 1, 5)]);
    assert_eq!(
        pair(&books, &found, "b/Serie_07_(2001).pdf", "Serie 7.cbr").cover_a,
        1.0
    );
}

/// Design 018 E3: names that differ only in a number need 0.90 in both directions.
#[test]
fn all_pages_may_overrule_a_number_in_the_name() {
    let l = lib();
    build::cbz(
        &l.path("Band 01 (2000).cbz"),
        &refs(&plates(0..20, 120, 85)),
    );
    build::cbz(
        &l.path("Band 01 (2002).cbz"),
        &refs(&plates(0..20, 130, 70)),
    );
    let (books, found) = run(&l, &no_names());
    assert!(found.groups.is_empty(), "{:?}", shape(&books, &found));
    let (books, found) = run(&l, &DupOptions::default());
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    assert_eq!(found.groups[0].kind, Relation::Scan);
    // 17 of 20: not enough against the names
    let mut other = plates(0..17, 130, 70);
    other.extend(plates(800..803, 130, 70));
    build::cbz(&l.path("Band 01 (2002).cbz"), &refs(&numbered(other)));
    let (_, found) = run(&l, &DupOptions::default());
    assert_eq!(found.groups[0].kind, Relation::Partial);
    // ComicInfo is never overruled
    build::cbz(
        &l.path("Band 01 (2002).cbz"),
        &refs(&plates(0..20, 130, 70)),
    );
    let mut books = scan(&l.root);
    with_meta(&mut books, "Band 01 (2000).cbz", "Band", "1");
    with_meta(&mut books, "Band 01 (2002).cbz", "Band", "2");
    assert!(run_with(&books, &DupOptions::default()).groups.is_empty());
}

#[test]
fn the_page_sequences_are_cached_and_a_changed_book_is_read_again() {
    let l = lib();
    build::cbz(&l.path("Serie 1.cbz"), &refs(&plates(0..8, 150, 85)));
    build::cbz(&l.path("b/Serie_01_(x).cbz"), &refs(&plates(0..8, 170, 70)));
    let cache = Mutex::new(DupCache::default());
    let go = || {
        let books = scan(&l.root);
        find(
            &books,
            &DupOptions::default(),
            &cache,
            &Control::default(),
            &|_| {},
        )
    };
    let first = go();
    assert_eq!((first.stats.scanned, first.stats.from_cache), (2, 0));
    let second = go();
    assert_eq!((second.stats.scanned, second.stats.from_cache), (0, 2));
    assert_eq!(second.groups, first.groups);
    build::cbz(&l.path("Serie 1.cbz"), &refs(&plates(50..58, 150, 85)));
    let third = go();
    assert_eq!(third.stats.scanned, 1);
    assert!(third.groups.iter().all(|g| g.kind == Relation::Name));
}

#[test]
fn books_that_cannot_be_compared_are_counted_and_never_a_match() {
    let l = lib();
    // four pages say too little – and are not even read whole
    build::cbz(&l.path("Heft 1.cbz"), &refs(&plates(0..4, 150, 85)));
    build::cbz(&l.path("b/Heft_01_(x).cbz"), &refs(&plates(0..4, 170, 70)));
    let options = DupOptions {
        similar: false,
        name: false,
        ..DupOptions::default()
    };
    let (_, found) = run(&l, &options);
    assert!(found.groups.is_empty());
    assert_eq!(
        (found.stats.scanned, found.stats.scan_not_comparable),
        (0, 2)
    );
    // a page that is broken is a page less, not the end of the book
    let mut broken = plates(0..8, 150, 85);
    broken[4].1 = b"\xff\xd8\xff no image".to_vec();
    build::cbz(&l.path("Heft 1.cbz"), &refs(&plates(0..8, 150, 85)));
    build::cbz(&l.path("b/Heft_01_(x).cbz"), &refs(&broken));
    let (books, found) = run(&l, &options);
    let p = pair(&books, &found, "b/Heft_01_(x).cbz", "Heft 1.cbz");
    assert_eq!(p.verdict, Verdict::Same);
    let gaps: Vec<_> = p.gaps.iter().map(|g| (g.at, g.a, g.b)).collect();
    assert_eq!(gaps, [(At::Middle, 0, 1)]);
}

#[test]
fn a_whole_book_has_limits_of_its_own() {
    use crate::book::Budget;
    let l = lib();
    // a solid book with a large entry in front that is no page
    let mut pages = plates(0..6, 100, 80);
    pages.insert(0, ("000.txt".into(), vec![b'x'; 300_000]));
    build::cb7(&l.path("a.cb7"), &refs(&pages), true);
    let within = |time, skip| {
        pages::read_within(
            &l.path("a.cb7"),
            &Budget::new(time, None).with_skip_limit(skip),
            &mut pages::Seen::default(),
        )
        .map(|s| s.pages.len())
        .map_err(|e| e.code)
    };
    let long = Duration::from_secs(60);
    assert_eq!(within(long, 1 << 20), Ok(6));
    assert_eq!(within(long, 100_000), Err(FsErrorCode::ArchiveTooLarge));
    assert_eq!(within(Duration::ZERO, 1 << 20), Err(FsErrorCode::Timeout));
    // cancelled: no half of a book
    let stop = AtomicBool::new(true);
    assert!(pages::read(&l.path("a.cb7"), Some(&stop)).is_err());
    // too many pages
    let tiny = testimg::jpeg(&testimg::plate(8, 8, 1), 50);
    let many: Vec<(String, Vec<u8>)> = (0..=pages::MAX_PAGES)
        .map(|i| (format!("{i:05}.jpg"), tiny.clone()))
        .collect();
    cbz_stored(&l.path("b.cbz"), &refs(&many));
    let e = pages::read(&l.path("b.cbz"), None).unwrap_err();
    assert_eq!(e.code, FsErrorCode::ArchiveTooLarge);
}

/// Unique books, pairs, volumes that begin alike, a blank title page, a broken book.
fn mixed_library() -> Lib {
    let l = lib();
    for i in 0..6 {
        build::cbz(
            &l.path(&format!("Einzeln {i}.cbz")),
            &refs(&plates(1000 + 20 * i..1008 + 20 * i, 300, 85)),
        );
    }
    let pages = plates(1..9, 300, 90);
    build::cbz(&l.path("Paar.cbz"), &refs(&pages));
    build::cbr4(&l.path("neu/umbenannt.cbr"), &refs(&pages));
    build::cbt(&l.path("q/Kopie davon.cbt"), &refs(&plates(1..9, 200, 60)));
    // the title page of the pair, then another story
    let mut other = plates(1..2, 300, 90);
    other.extend(plates(500..507, 300, 90));
    build::cbz(&l.path("Gleicher Titel.cbz"), &refs(&numbered(other)));
    // … and the pair with four pages less
    build::cbz(&l.path("Kurz.cbz"), &refs(&plates(1..5, 300, 90)));
    // the same name, nothing else
    build::cbz(&l.path("a/Heft 1.cbz"), &refs(&plates(700..706, 300, 85)));
    build::cbz(&l.path("b/Heft 01.cbz"), &refs(&plates(730..736, 300, 85)));
    let blank = testimg::jpeg(
        &image::RgbImage::from_pixel(300, 450, image::Rgb([250; 3])),
        90,
    );
    build::cbz(&l.path("Leer.cbz"), &[("1.jpg", blank)]);
    fs::write(l.path("Kaputt.cbz"), b"PK\x03\x04 nothing").unwrap();
    l
}

/// The covers the app would have made.
fn covers_of(path: &Path) -> Option<Vec<u8>> {
    crate::cover::make_thumbnail(path, 200, 300).ok()
}

#[test]
fn reading_less_finds_the_same() {
    let l = mixed_library();
    let books = scan(&l.root);
    for options in [
        DupOptions::default(),
        no_names(),
        DupOptions {
            similar: false,
            ..DupOptions::default()
        },
        DupOptions {
            threshold: 16,
            ..DupOptions::default()
        },
    ] {
        // as before: four pages of every book
        let all = Mutex::new(DupCache::default());
        for b in &books {
            let path = Path::new(&b.path);
            let key = cache::Key::of(&file_stamp(path).unwrap()).unwrap();
            let _ = fingerprint_cached(&b.path, Some(&key), Depth::All, &all, &Control::default());
        }
        let quiet = |cache: &Mutex<DupCache>, covers: Covers<'_>| {
            find_with(
                &books,
                &options,
                cache,
                covers,
                &Control::default(),
                &|_| {},
            )
        };
        let whole = quiet(&all, &|_| None);
        assert!(!whole.groups.is_empty());
        assert_eq!(whole.stats.fingerprinted, 0);

        let fresh = Mutex::new(DupCache::default());
        let titles = quiet(&fresh, &|_| None);
        assert_eq!(titles.groups, whole.groups, "{options:?}");
        assert_eq!(titles.error_list, whole.error_list);
        assert_eq!(titles.stats.not_comparable, whole.stats.not_comparable);

        let known = Mutex::new(DupCache::default());
        let covers = quiet(&known, &covers_of);
        assert_eq!(covers.groups, whole.groups, "{options:?}");
        assert_eq!(covers.error_list, whole.error_list);
        assert_eq!(covers.stats.not_comparable, whole.stats.not_comparable);
        assert!(!covers.cancelled);

        // and the next run knows it all
        let again = quiet(&known, &covers_of);
        assert_eq!(again.groups, whole.groups);
        assert_eq!((again.stats.fingerprinted, again.stats.scanned), (0, 0));
    }
}

#[test]
fn a_book_like_no_other_is_not_opened_and_never_read_beyond_its_title() {
    let l = mixed_library();
    let books = scan(&l.root);
    let options = no_names();
    let depth = |cache: &Mutex<DupCache>, name: &str| {
        let book = books.iter().find(|b| b.rel_path == name).unwrap();
        let key = cache::Key::of(&file_stamp(Path::new(&book.path)).unwrap()).unwrap();
        match lock(cache).get(&book.path, &key).and_then(|k| k.fp.clone()) {
            Some(CachedFp::Read(Outcome::Fp(fp))) => fp.hashes.len(),
            _ => 0,
        }
    };
    let cache = Mutex::new(DupCache::default());
    let found = find(&books, &options, &cache, &Control::default(), &|_| {});
    assert_eq!(found.stats.fingerprinted, books.len());
    assert_eq!(depth(&cache, "Einzeln 0.cbz"), 1);
    // the same title page, but another number of pages
    assert_eq!(depth(&cache, "Kurz.cbz"), 1);
    assert_eq!(depth(&cache, "Paar.cbz"), 4);
    assert_eq!(depth(&cache, "neu/umbenannt.cbr"), 4);
    // same title and length: the other pages must tell
    assert_eq!(depth(&cache, "Gleicher Titel.cbz"), 4);

    let cache = Mutex::new(DupCache::default());
    let seen = Mutex::new((0, 0));
    let found = find_with(
        &books,
        &options,
        &cache,
        &covers_of,
        &Control::default(),
        &|e| {
            if let DupEvent::Progress {
                phase: DupPhase::Fingerprinting,
                done,
                total,
                ..
            } = e
            {
                assert!(done <= total && done >= lock(&seen).0, "{done}/{total}");
                *lock(&seen) = (done, total);
            }
        },
    );
    // the five with that title page, the blank and the broken one (no cover tells about them)
    assert_eq!(found.stats.fingerprinted, 7);
    for i in 0..6 {
        assert_eq!(depth(&cache, &format!("Einzeln {i}.cbz")), 0);
    }
    assert_eq!(found.stats.left, DupLeft::default());
    assert_eq!(found.stats.from_cache, books.len() - 7);
}

/// The cover is not the first page: no match by mistake, and the names still bring the books
/// together.
#[test]
fn a_cover_that_is_not_the_first_page_never_makes_a_match() {
    let l = lib();
    let mut one = plates(1..9, 300, 90);
    one.push((
        "cover.jpg".into(),
        testimg::jpeg(&testimg::plate(300, 450, 99), 90),
    ));
    let mut two = plates(100..108, 300, 90);
    two.push((
        "cover.jpg".into(),
        testimg::jpeg(&testimg::plate(300, 450, 99), 90),
    ));
    build::cbz(&l.path("eins.cbz"), &refs(&one));
    build::cbz(&l.path("zwei.cbz"), &refs(&two));
    // the first book again, without the odd cover
    build::cbt(&l.path("scan/Eins.cbt"), &refs(&plates(1..9, 200, 70)));
    let books = scan(&l.root);
    let found = find_with(
        &books,
        &DupOptions::default(),
        &Mutex::new(DupCache::default()),
        &covers_of,
        &Control::default(),
        &|_| {},
    );
    assert_eq!(
        shape(&books, &found),
        vec![(Relation::Scan, names(&["eins.cbz", "scan/Eins.cbt"]))]
    );
}

/// Design 018 §6c: the pages of a book packed anew are decoded once – and say the same.
#[test]
fn pages_seen_before_are_not_decoded_again() {
    let l = lib();
    let mut book = plates(1..9, 300, 90);
    build::cbz(&l.path("a.cbz"), &refs(&book));
    book.extend(
        numbered(plates(50..51, 300, 90))
            .into_iter()
            .map(|p| ("x.jpg".into(), p.1)),
    );
    build::cbr4(&l.path("b.cbr"), &refs(&book));
    build::cbt(&l.path("c.cbt"), &refs(&plates(1..9, 200, 60)));
    let mut seen = pages::Seen::default();
    for (name, hits) in [("a.cbz", 0), ("b.cbr", 8), ("c.cbt", 8)] {
        let path = l.path(name);
        let after = pages::read_after(&path, &mut seen, None).unwrap();
        assert_eq!(after, pages::read(&path, None).unwrap(), "{name}");
        assert_eq!(seen.hits, hits, "{name}");
    }
}

/// The directory of a damaged copy still names the right sizes and checksums. Only reading
/// tells – and the search must tell: the script on a server compares no pages.
#[test]
fn a_damaged_copy_with_a_sound_directory_is_told_apart() {
    let l = lib();
    let book = plates(1..13, 300, 90);
    cbz_stored(&l.path("Heil.cbz"), &refs(&book));
    let mut data = fs::read(l.path("Heil.cbz")).unwrap();
    let page = &book[6].1;
    let at = data
        .windows(page.len())
        .position(|w| w == page.as_slice())
        .unwrap();
    data[at + page.len() / 2] ^= 0xff;
    fs::write(l.path("neu/Kaputt.cbz"), &data).unwrap();
    let options = DupOptions {
        name: false,
        ..DupOptions::default()
    };
    // same size, beginning and end: make it another file for stage 1
    let mut other = book.clone();
    other.push(("info.txt".into(), b"packed anew".to_vec()));
    cbz_stored(&l.path("Heil.cbz"), &refs(&other));
    let (books, found) = run(&l, &options);
    assert_eq!(found.groups.len(), 1, "{:?}", shape(&books, &found));
    assert_eq!(member(&books, &found, "Heil.cbz").broken, None);
    assert_eq!(member(&books, &found, "neu/Kaputt.cbz").broken, Some(1));
}

#[test]
fn books_that_begin_alike_are_read_after_each_other() {
    let fp = |title: u64, pages: u32| Fp {
        pages,
        width: 1,
        height: 1,
        hashes: vec![title],
        flat: 0,
        container: ContainerKind::Zip,
    };
    // 1 and 7 begin alike, 3 is unknown, a logo in front of 20 others
    let mut fps = HashMap::from([(0, fp(5, 9)), (1, fp(6, 9)), (7, fp(6, 9))]);
    for u in 10..30 {
        fps.insert(u, fp(99, 200 - u as u32));
    }
    let to_read: Vec<usize> = [0, 1, 3, 7].into_iter().chain(10..30).collect();
    let got = batches(&to_read, &fps);
    assert_eq!(got[..3], [vec![0], vec![1, 7], vec![3]]);
    assert!(got.iter().all(|b| b.len() <= BATCH));
    let mut all: Vec<usize> = got.into_iter().flatten().collect();
    all.sort_unstable();
    assert_eq!(all, to_read);
}
