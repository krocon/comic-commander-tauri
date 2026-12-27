//! Stage 2 of the duplicate search (design 010 E2): the fingerprint of a book – number of pages
//! plus the pHash of the first four pages (title first). Fixed positions from the start: a book
//! with one page more at the end samples the same pages; one more page at the front is another
//! book for us. The fingerprint knows no format – a PDF and a CBZ of the same pages match.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/comic.rs` (`ComicFp`,
//! `samples`, `distance`) und `duplicates/images.rs` (`phash_and_contrast`, `MIN_CONTRAST`)
//! (Design 042 E6/E7, Review 042 #2). Umgestellt: gelesen wird mit `book::` (nichts wird
//! entpackt, die Seiten kommen einzeln in den Speicher), Seitenreihenfolge über
//! `cover::choose::pages`, PDF über `pdf::PdfBook`; flache Seiten 2–4 zählen nur, wenn beide
//! flach sind.
//!
//! Books are hostile: every read has the limits and the budget of `book::` (entries, bytes,
//! skipped data, 20 s, cancel), images are decoded with the limits of `cover::image::decode`
//! under a decode permit, PDFs go through `pdf::guard`. Callers wrap [`fingerprint`] in
//! `catch_unwind`.

use super::model::ContainerKind;
use super::phash;
use crate::book::{self, Budget, Container, Take};
use crate::cover::{choose, image as cover_image};
use crate::error::{FsError, FsErrorCode};
use crate::pdf::{self, PdfBook};
use image::{DynamicImage, imageops::FilterType};
use std::collections::HashMap;
use std::path::Path;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

/// Pages sampled for the fingerprint (title + 3).
pub const SAMPLES: usize = 4;
/// Bits a hash from a cover ([`guess`]) may be off.
pub const GUESS_BITS: u32 = 2;
/// Grey values vary less than this (standard deviation of the 32 × 32 image): the page is
/// (almost) one colour – its pHash is noise and would match every other flat page
/// (review 042 #2).
pub const MIN_CONTRAST: f64 = 3.0;
/// Width a PDF page without an embedded scan is rendered at – the pHash needs 32 × 32.
const RENDER_WIDTH: u32 = 256;

/// What the search knows about the look of a book.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Fp {
    pub pages: u32,
    /// Pixels of the title page (a rendered PDF page: its size in points).
    pub width: u32,
    pub height: u32,
    /// pHash of the sampled pages in reading order (1 to [`SAMPLES`]).
    pub hashes: Vec<u64>,
    /// Bit `i`: sampled page `i` is flat (never the title page).
    pub flat: u8,
    pub container: ContainerKind,
}

impl Fp {
    /// All [`SAMPLES`] pages were read, not only the title ([`Depth::Title`]).
    pub fn complete(&self) -> bool {
        self.hashes.len() >= (self.pages as usize).min(SAMPLES)
    }
}

/// How much of a book is read.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Depth {
    /// The number of pages and the title page: enough to say that no other book looks like it.
    Title,
    /// All [`SAMPLES`] pages.
    All,
}

impl Depth {
    fn pages(self) -> usize {
        match self {
            Depth::Title => 1,
            Depth::All => SAMPLES,
        }
    }
}

/// A book that was read.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Outcome {
    Fp(Fp),
    /// The title page is (almost) one colour: not comparable by its look.
    Flat(ContainerKind),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct PageFp {
    pub width: u32,
    pub height: u32,
    pub hash: u64,
    pub flat: bool,
}

/// pHash and the contrast (standard deviation of the grey values) of a decoded image.
pub fn phash_and_contrast(img: &DynamicImage) -> (u64, f64) {
    // a cheap reduction first (big scans), then a proper filter down to 32 × 32
    let small = if img.width() > 512 || img.height() > 512 {
        img.thumbnail(256, 256)
    } else {
        img.clone()
    };
    let grey = image::imageops::resize(
        &small.to_luma8(),
        phash::SIDE as u32,
        phash::SIDE as u32,
        FilterType::Triangle,
    );
    let px = grey.as_raw();
    let n = px.len() as f64;
    let mean = px.iter().map(|&v| f64::from(v)).sum::<f64>() / n;
    let var = px
        .iter()
        .map(|&v| (f64::from(v) - mean).powi(2))
        .sum::<f64>()
        / n;
    (phash::phash_of_grey(px), var.sqrt())
}

fn page_of(img: &DynamicImage, size: (u32, u32)) -> PageFp {
    let (hash, contrast) = phash_and_contrast(img);
    PageFp {
        width: size.0,
        height: size.1,
        hash,
        flat: contrast < MIN_CONTRAST,
    }
}

pub(super) fn decode_page(data: &[u8], path: &Path) -> Result<PageFp, FsError> {
    cover_image::with_permit(|| {
        let img = cover_image::decode(data, path)?;
        Ok(page_of(&img, (img.width(), img.height())))
    })
}

/// [`decode_page`] in grey – for the comparison of whole books, where the time goes into decoding.
/// The hash is close to the one of [`decode_page`], not equal: 0–2 bits, up to 6 measured.
pub(super) fn decode_page_grey(data: &[u8], path: &Path) -> Result<PageFp, FsError> {
    cover_image::with_permit(|| {
        let img = cover_image::decode_grey(data, path)?;
        Ok(page_of(&img, (img.width(), img.height())))
    })
}

fn stopped(cancel: Option<&AtomicBool>) -> bool {
    cancel.is_some_and(|c| c.load(Ordering::Relaxed))
}

fn outcome(pages: usize, sampled: Vec<PageFp>, container: ContainerKind) -> Outcome {
    let title = &sampled[0];
    if title.flat {
        return Outcome::Flat(container);
    }
    let flat = sampled
        .iter()
        .enumerate()
        .fold(0u8, |bits, (i, p)| bits | (u8::from(p.flat) << i));
    Outcome::Fp(Fp {
        pages: u32::try_from(pages).unwrap_or(u32::MAX),
        width: title.width,
        height: title.height,
        hashes: sampled.iter().map(|p| p.hash).collect(),
        flat,
        container,
    })
}

fn archive(path: &Path, depth: Depth, cancel: Option<&AtomicBool>) -> Result<Outcome, FsError> {
    let budget = Budget::new(book::TIME_LIMIT, cancel);
    let (container, entries) = book::list(path, &budget)?;
    let pages = choose::pages(&entries);
    if pages.is_empty() {
        return Err(FsError::new(
            FsErrorCode::NoImage,
            "no pages (images) in the book",
            Some(path),
        ));
    }
    let sample = &pages[..pages.len().min(depth.pages())];
    if sample.iter().any(|e| e.encrypted) {
        return Err(book::encrypted(path));
    }
    let wanted: Vec<usize> = sample.iter().map(|e| e.pos).collect();
    // one pass (a solid 7z/RAR is decoded once); every page is decoded as it arrives, so at
    // most one page is in memory
    let mut got: HashMap<usize, Result<PageFp, FsError>> = HashMap::new();
    book::read_many(
        path,
        container,
        &wanted,
        Take::Whole(book::MAX_ENTRY_BYTES),
        &budget,
        &mut |pos, data| {
            got.insert(pos, data.and_then(|bytes| decode_page(&bytes, path)));
            true
        },
    )?;
    let mut sampled = Vec::with_capacity(sample.len());
    for entry in sample {
        match got.remove(&entry.pos) {
            Some(Ok(page)) => sampled.push(page),
            Some(Err(e)) => return Err(e),
            None => return Err(book::archive_error("a page could not be read", path)),
        }
    }
    Ok(outcome(pages.len(), sampled, container.into()))
}

/// How the bytes of a page become its hash.
pub(super) type Decode<'a> = dyn FnMut(&[u8], &Path) -> Result<PageFp, FsError> + 'a;

/// A page of a PDF: a scanned one is its embedded JPEG; unless that cannot be used – then
/// rendering.
pub(super) fn pdf_page(
    book: &Arc<PdfBook>,
    index: usize,
    path: &Path,
    decode: &mut Decode<'_>,
) -> Result<PageFp, FsError> {
    let scan = book
        .page_jpeg(index)
        .and_then(|data| decode(&data, path).ok());
    if let Some(page) = scan {
        return Ok(page);
    }
    let rgb = pdf::render_page(book, index, RENDER_WIDTH, None)?;
    let (w, h) = book.sizes[index];
    let points = |v: f32| (v.round().clamp(1.0, 1_000_000.0)) as u32;
    Ok(page_of(
        &DynamicImage::ImageRgb8(rgb),
        (points(w), points(h)),
    ))
}

fn pdf_book(path: &Path, depth: Depth, cancel: Option<&AtomicBool>) -> Result<Outcome, FsError> {
    let book = PdfBook::open(path)?;
    let pages = book.page_count();
    let mut sampled = Vec::with_capacity(SAMPLES);
    for index in 0..pages.min(depth.pages()) {
        if stopped(cancel) {
            return Err(book::timeout(path));
        }
        sampled.push(pdf_page(&book, index, path, &mut decode_page)?);
    }
    Ok(outcome(pages, sampled, ContainerKind::Pdf))
}

/// Reads the fingerprint of the book at `path` (blocking; an archive or a PDF by content).
pub fn fingerprint(path: &Path, cancel: Option<&AtomicBool>) -> Result<Outcome, FsError> {
    read(path, Depth::All, cancel)
}

/// [`fingerprint`], or only its first page.
pub fn read(path: &Path, depth: Depth, cancel: Option<&AtomicBool>) -> Result<Outcome, FsError> {
    match book::detect(path)? {
        Container::Pdf => pdf_book(path, depth, cancel),
        _ => archive(path, depth, cancel),
    }
}

/// What the cover of a book says about its title page: the pHash of the thumbnail – at most
/// [`GUESS_BITS`] bits from the one of the page (89 pages measured). `None`: unreadable or
/// (almost) one colour. Only good for "no other book looks like this one".
pub fn guess(cover: &[u8]) -> Option<u64> {
    let page = decode_page(cover, Path::new("cover")).ok()?;
    (!page.flat).then_some(page.hash)
}

/// The number of pages of the book at `path` – it must be a book that can be listed and has
/// at least one page (review 010 #2: what vouches for a copy that only shares its name).
pub fn page_count(path: &Path, cancel: Option<&AtomicBool>) -> Result<usize, FsError> {
    let pages = match book::detect(path)? {
        Container::Pdf => PdfBook::open(path)?.page_count(),
        _ => {
            let budget = Budget::new(book::TIME_LIMIT, cancel);
            let (_, entries) = book::list(path, &budget)?;
            choose::pages(&entries).len()
        }
    };
    if pages == 0 {
        return Err(FsError::new(
            FsErrorCode::NoImage,
            "no pages (images) in the book",
            Some(path),
        ));
    }
    Ok(pages)
}

/// What two books must have in common before their pages are compared: the number of pages (one
/// more or less) and the shape of the title page.
pub fn may_be_similar(a: &Fp, b: &Fp) -> bool {
    a.pages.abs_diff(b.pages) <= 1
        && !phash::aspect_differs((a.width, a.height), (b.width, b.height))
}

/// Distance of two books: `None` (never similar) if the page counts differ by more than one
/// (an extra page at the end), the title pages have other shapes or a flat page meets one that
/// is not; else the largest distance of the sampled pages.
pub fn distance(a: &Fp, b: &Fp) -> Option<u32> {
    if !may_be_similar(a, b) {
        return None;
    }
    let n = a.hashes.len().min(b.hashes.len());
    if n == 0 {
        return None;
    }
    let mut max = 0;
    for i in 0..n {
        let flat = |f: &Fp| i < 8 && f.flat & (1 << i) != 0;
        match (flat(a), flat(b)) {
            // two blank pages are the same page; their hashes are noise
            (true, true) => {}
            (false, false) => max = max.max(phash::hamming(a.hashes[i], b.hashes[i])),
            _ => return None,
        }
    }
    Some(max)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fp(pages: u32, hashes: &[u64], flat: u8) -> Fp {
        Fp {
            pages,
            width: 1000,
            height: 1500,
            hashes: hashes.to_vec(),
            flat,
            container: ContainerKind::Zip,
        }
    }

    #[test]
    fn distance_is_the_largest_page_distance() {
        let a = fp(20, &[0, 0, 0, 0], 0);
        assert_eq!(distance(&a, &a), Some(0));
        assert_eq!(distance(&a, &fp(20, &[0b1, 0b111, 0, 0b11], 0)), Some(3));
        // one page more or less is fine, two are not
        assert_eq!(distance(&a, &fp(21, &[0, 0, 0, 0], 0)), Some(0));
        assert_eq!(distance(&a, &fp(19, &[0, 0, 0, 0], 0)), Some(0));
        assert_eq!(distance(&a, &fp(22, &[0, 0, 0, 0], 0)), None);
        // a book of three pages against one of four: the three are compared
        assert_eq!(
            distance(&fp(3, &[0, 0, 0], 0), &fp(4, &[0, 0b1, 0, u64::MAX], 0)),
            Some(1)
        );
        // another shape of the title page
        let wide = Fp {
            width: 1500,
            height: 1000,
            ..a.clone()
        };
        assert_eq!(distance(&a, &wide), None);
        // nothing to compare
        assert_eq!(distance(&fp(1, &[], 0), &fp(1, &[], 0)), None);
    }

    #[test]
    fn flat_pages_count_only_when_both_are_flat() {
        let a = fp(20, &[0, 0xffff, 0, 0], 0b0010);
        // both blank on page 2: their (noisy) hashes do not count
        assert_eq!(distance(&a, &fp(20, &[0, 0, 0, 0], 0b0010)), Some(0));
        // blank against a picture: other books
        assert_eq!(distance(&a, &fp(20, &[0, 0xffff, 0, 0], 0)), None);
        assert_eq!(distance(&fp(20, &[0, 0, 0, 0], 0), &a), None);
    }

    #[test]
    fn contrast_tells_flat_pages() {
        let flat = DynamicImage::ImageRgb8(image::RgbImage::from_pixel(
            300,
            450,
            image::Rgb([250, 250, 250]),
        ));
        assert!(phash_and_contrast(&flat).1 < MIN_CONTRAST);
        let picture = DynamicImage::ImageRgb8(image::RgbImage::from_fn(300, 450, |x, y| {
            image::Rgb([(x / 2) as u8, (y / 2) as u8, 90])
        }));
        assert!(phash_and_contrast(&picture).1 > MIN_CONTRAST);
        assert!(page_of(&flat, (300, 450)).flat);
    }
}
