//! Decoding a page and making the thumbnail (design 003). Decoder with limits taken over from
//! files-and-folders `duplicates/images.rs` (design 042 E6): the header is read first and too
//! large images are refused **before** any pixel is decoded; the decoder runs with
//! `image::Limits` and inside `catch_unwind`; at most [`MAX_DECODES`] decodes at once – more
//! only for a covers run whose setting asks for it ([`widen`]).

use crate::error::{FsError, FsErrorCode};
use image::{DynamicImage, ImageReader, Limits};
use std::io::Cursor;
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::Path;
use std::sync::{Condvar, Mutex, MutexGuard, OnceLock};

/// Longest side accepted.
pub const MAX_SIDE: u32 = 16_384;
/// Most pixels accepted (≈ 64 MP – a 2560 × 3600 scan has 9 MP).
pub const MAX_PIXELS: u64 = 64_000_000;
/// What a decoder may allocate.
pub const MAX_ALLOC: u64 = 320 << 20;
/// Decodes at once in the whole app, unless a covers run asks for more ([`widen`]).
pub const MAX_DECODES: usize = 4;
/// JPEG quality of the thumbnails (design 003 E2, as the old app).
pub const QUALITY: u8 = 80;

fn bad(message: impl Into<String>, path: &Path) -> FsError {
    FsError::new(FsErrorCode::UnsupportedImage, message, Some(path))
}

fn limits() -> Limits {
    let mut l = Limits::default();
    l.max_image_width = Some(MAX_SIDE);
    l.max_image_height = Some(MAX_SIDE);
    l.max_alloc = Some(MAX_ALLOC);
    l
}

/// Decodes image bytes with all limits (`path` only for the messages).
pub fn decode(data: &[u8], path: &Path) -> Result<DynamicImage, FsError> {
    let reader = || -> Result<ImageReader<Cursor<&[u8]>>, FsError> {
        let mut r = ImageReader::new(Cursor::new(data))
            .with_guessed_format()
            .map_err(|e| FsError::from_io(&e, path))?;
        if r.format().is_none() {
            return Err(bad("not an image format that can be read", path));
        }
        r.limits(limits());
        Ok(r)
    };
    let outcome = catch_unwind(AssertUnwindSafe(|| -> Result<DynamicImage, FsError> {
        let (w, h) = reader()?
            .into_dimensions()
            .map_err(|e| bad(format!("the image cannot be read ({e})"), path))?;
        if w == 0 || h == 0 {
            return Err(bad("the image is empty", path));
        }
        if w > MAX_SIDE || h > MAX_SIDE || u64::from(w) * u64::from(h) > MAX_PIXELS {
            return Err(FsError::new(
                FsErrorCode::ArchiveTooLarge,
                format!("the image is too large ({w} × {h})"),
                Some(path),
            ));
        }
        reader()?
            .decode()
            .map_err(|e| bad(format!("the image cannot be read ({e})"), path))
    }));
    outcome.unwrap_or_else(|_| Err(bad("the image cannot be read (decoder failure)", path)))
}

/// Decodes a page in grey, for hashes: a JPEG without its colours (half the time of [`decode`]),
/// everything else – and every JPEG this way does not like – as [`decode`] does, with its limits
/// and its errors.
pub fn decode_grey(data: &[u8], path: &Path) -> Result<DynamicImage, FsError> {
    match catch_unwind(AssertUnwindSafe(|| grey_jpeg(data))) {
        Ok(Some(img)) => Ok(img),
        _ => decode(data, path),
    }
}

fn grey_jpeg(data: &[u8]) -> Option<DynamicImage> {
    use zune_core::{bytestream::ZCursor, colorspace::ColorSpace, options::DecoderOptions};
    if !data.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return None;
    }
    // not strict, as `image`: what one of them reads the other reads, too
    let options = DecoderOptions::default()
        .set_strict_mode(false)
        .set_max_width(MAX_SIDE as usize)
        .set_max_height(MAX_SIDE as usize)
        .jpeg_set_out_colorspace(ColorSpace::Luma);
    let mut decoder = zune_jpeg::JpegDecoder::new_with_options(ZCursor::new(data), options);
    decoder.decode_headers().ok()?;
    // the brightness is a channel of its own; RGB and CMYK have none
    if !matches!(
        decoder.input_colorspace()?,
        ColorSpace::YCbCr | ColorSpace::Luma
    ) {
        return None;
    }
    let (w, h) = decoder.dimensions()?;
    if w == 0 || h == 0 || w as u64 * h as u64 > MAX_PIXELS {
        return None;
    }
    let pixels = decoder.decode().ok()?;
    let img = image::GrayImage::from_raw(u32::try_from(w).ok()?, u32::try_from(h).ok()?, pixels)?;
    Some(DynamicImage::ImageLuma8(img))
}

/// Whose decode it is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Work {
    /// What the user is looking at.
    Shown,
    /// Background work: the duplicate search, checks before a removal.
    Low,
    /// The run that makes missing covers: the places its setting asks for are for it alone.
    Batch,
}

#[derive(Default)]
struct Used {
    shown: usize,
    low: usize,
    batch: usize,
    /// Threads of the covers runs that asked for more places (one at a time in the app).
    wide: Vec<usize>,
}

impl Used {
    fn all(&self) -> usize {
        self.shown + self.low + self.batch
    }

    /// [`MAX_DECODES`], or the threads of a wide run and one for the covers on screen.
    fn places(&self) -> usize {
        let wide = self.wide.iter().max().map_or(0, |n| n + 1);
        wide.max(MAX_DECODES)
    }

    /// There is a place for `work`. Only the covers run gets more than without a wide run; one
    /// place always stays free of background work.
    fn is_free_for(&self, work: Work) -> bool {
        match work {
            Work::Shown => self.all() < self.places() && self.shown < MAX_DECODES,
            Work::Low => self.all() < self.places() - 1 && self.low < MAX_DECODES - 1,
            Work::Batch => self.all() < self.places() - 1,
        }
    }

    fn of(&mut self, work: Work) -> &mut usize {
        match work {
            Work::Shown => &mut self.shown,
            Work::Low => &mut self.low,
            Work::Batch => &mut self.batch,
        }
    }
}

#[derive(Default)]
struct Permits {
    used: Mutex<Used>,
    freed: Condvar,
}

impl Permits {
    fn lock(&self) -> MutexGuard<'_, Used> {
        self.used.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn take(&self, work: Work) -> Permit<'_> {
        let mut used = self.lock();
        while !used.is_free_for(work) {
            used = self.freed.wait(used).unwrap_or_else(|e| e.into_inner());
        }
        *used.of(work) += 1;
        Permit { of: self, work }
    }

    fn widen(&self, threads: usize) -> Wide<'_> {
        let wide = threads >= MAX_DECODES;
        if wide {
            self.lock().wide.push(threads);
            self.freed.notify_all();
        }
        Wide {
            of: self,
            threads: wide.then_some(threads),
        }
    }
}

fn permits() -> &'static Permits {
    static P: OnceLock<Permits> = OnceLock::new();
    P.get_or_init(Permits::default)
}

struct Permit<'a> {
    of: &'a Permits,
    work: Work,
}

impl Drop for Permit<'_> {
    fn drop(&mut self) {
        *self.of.lock().of(self.work) -= 1;
        // the waiters wait for different counts: wake them all
        self.of.freed.notify_all();
    }
}

/// While it lives a covers run has the places its threads need; it goes with the run – at its
/// end, when it is cancelled and when it panics.
pub struct Wide<'a> {
    of: &'a Permits,
    threads: Option<usize>,
}

impl Drop for Wide<'_> {
    fn drop(&mut self) {
        if let Some(threads) = self.threads {
            let mut used = self.of.lock();
            if let Some(at) = used.wide.iter().position(|n| *n == threads) {
                used.wide.swap_remove(at);
            }
        }
    }
}

/// Places for a covers run with `threads` threads: from [`MAX_DECODES`] on that many and one
/// for the covers on screen, below it (and for 0, the automatic) nothing changes.
pub fn widen(threads: usize) -> Wide<'static> {
    permits().widen(threads)
}

/// Decodes that may run at once at the moment.
pub fn places() -> usize {
    permits().lock().places()
}

std::thread_local! {
    static WORK: std::cell::Cell<Work> = const { std::cell::Cell::new(Work::Shown) };
}

/// Marks the calling thread as background work (design 007 E3): its decodes leave one of the
/// [`MAX_DECODES`] places free for the covers the user is looking at.
pub fn set_low_priority(low: bool) {
    WORK.with(|w| w.set(if low { Work::Low } else { Work::Shown }));
}

/// Marks the calling thread as one of the covers run: background work that may use the places
/// of [`widen`].
pub fn set_batch() {
    WORK.with(|w| w.set(Work::Batch));
}

/// `true` on a thread marked with [`set_low_priority`] or [`set_batch`] (the PDF render queue
/// asks too).
pub fn low_priority() -> bool {
    WORK.with(std::cell::Cell::get) != Work::Shown
}

fn take_permit() -> Permit<'static> {
    permits().take(WORK.with(std::cell::Cell::get))
}

/// Runs `f` while holding one of the app-wide decode permits ([`MAX_DECODES`]) – for callers
/// that decode with [`decode`] themselves (the fingerprints of the duplicate search, design 010).
pub fn with_permit<T>(f: impl FnOnce() -> T) -> T {
    let _permit = take_permit();
    f()
}

/// The thumbnail of an image: fit inside `width` × `height` without enlarging (like `sharp`
/// with `fit: inside, withoutEnlargement` in the old app), as JPEG.
pub fn thumbnail_jpeg(
    data: &[u8],
    width: u32,
    height: u32,
    path: &Path,
) -> Result<Vec<u8>, FsError> {
    let _permit = take_permit();
    let img = decode(data, path)?;
    let img = if img.width() > width || img.height() > height {
        img.thumbnail(width, height)
    } else {
        img
    };
    let rgb = img.to_rgb8();
    let mut out = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, QUALITY)
        .encode_image(&rgb)
        .map_err(|e| bad(format!("no thumbnail ({e})"), path))?;
    Ok(out)
}

/// A page scaled to `width` (aspect kept, never enlarged) as JPEG – for the reader (design 005
/// E2). Shares the decode permits with the covers.
pub fn scale_jpeg(data: &[u8], width: u32, quality: u8, path: &Path) -> Result<Vec<u8>, FsError> {
    let _permit = take_permit();
    let img = decode(data, path)?;
    let img = if img.width() > width {
        img.thumbnail(width, u32::MAX)
    } else {
        img
    };
    let rgb = img.to_rgb8();
    let mut out = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, quality)
        .encode_image(&rgb)
        .map_err(|e| bad(format!("the page cannot be scaled ({e})"), path))?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::book::tests::build;

    /// `work` gets a place at once. (Its thread waits on when it does not – the test is over
    /// by then or frees a place.)
    fn gets_a_place(p: &std::sync::Arc<Permits>, work: Work) -> bool {
        let (tx, rx) = std::sync::mpsc::channel();
        let p = p.clone();
        std::thread::spawn(move || {
            let _permit = p.take(work);
            let _ = tx.send(());
        });
        rx.recv_timeout(std::time::Duration::from_millis(200))
            .is_ok()
    }

    fn hold(p: &Permits, work: Work, n: usize) -> Vec<Permit<'_>> {
        (0..n).map(|_| p.take(work)).collect()
    }

    #[test]
    fn background_decodes_leave_a_place_free() {
        for work in [Work::Low, Work::Batch] {
            let p = std::sync::Arc::new(Permits::default());
            let held = hold(&p, work, MAX_DECODES - 1);
            assert!(!gets_a_place(&p, work));
            assert!(gets_a_place(&p, Work::Shown));
            drop(held);
            assert!(gets_a_place(&p, work));
        }
        // the covers on screen take all four, as before
        let p = std::sync::Arc::new(Permits::default());
        let _held = hold(&p, Work::Shown, MAX_DECODES);
        assert!(!gets_a_place(&p, Work::Shown));
    }

    #[test]
    fn a_wide_run_gets_the_places_it_asks_for_and_one_stays_free() {
        let p = std::sync::Arc::new(Permits::default());
        let _wide = p.widen(8);
        let held = hold(&p, Work::Batch, 8);
        assert!(!gets_a_place(&p, Work::Batch), "the ninth waits");
        assert!(gets_a_place(&p, Work::Shown), "a cover on screen does not");
        drop(held);
        // the duplicate search gets no more than without it …
        let search = hold(&p, Work::Low, MAX_DECODES - 1);
        assert!(!gets_a_place(&p, Work::Low));
        // … and what it uses is not used by the run a second time
        let _held = hold(&p, Work::Batch, 5);
        assert!(!gets_a_place(&p, Work::Batch));
        assert!(gets_a_place(&p, Work::Shown));
        drop(search);
    }

    #[test]
    fn up_to_three_threads_and_the_automatic_change_nothing() {
        for (threads, places) in [(0, 4), (1, 4), (3, 4), (4, 5), (8, 9), (16, 17)] {
            let p = Permits::default();
            let wide = p.widen(threads);
            assert_eq!(p.lock().places(), places, "{threads} threads");
            drop(wide);
            assert_eq!(p.lock().places(), MAX_DECODES);
        }
    }

    #[test]
    fn a_run_that_panics_gives_its_places_back() {
        let p = Permits::default();
        let outcome = catch_unwind(AssertUnwindSafe(|| {
            let _wide = p.widen(8);
            let _permit = p.take(Work::Batch);
            panic!("in a run");
        }));
        assert!(outcome.is_err());
        let used = p.lock();
        assert_eq!((used.places(), used.all()), (MAX_DECODES, 0));
    }

    fn size_of(jpeg: &[u8]) -> (u32, u32) {
        let img = image::load_from_memory(jpeg).unwrap();
        (img.width(), img.height())
    }

    #[test]
    fn fits_inside_without_enlarging() {
        let p = Path::new("x");
        let page = build::jpeg(640, 900, 1);
        assert_eq!(
            size_of(&thumbnail_jpeg(&page, 200, 300, p).unwrap()),
            (200, 281)
        );
        let small = build::jpeg(100, 150, 2);
        assert_eq!(
            size_of(&thumbnail_jpeg(&small, 200, 300, p).unwrap()),
            (100, 150)
        );
        let wide = build::png(900, 300);
        assert_eq!(
            size_of(&thumbnail_jpeg(&wide, 200, 300, p).unwrap()),
            (200, 67)
        );
    }

    #[test]
    fn grey_pages_are_the_same_pages() {
        let p = Path::new("x");
        for data in [build::jpeg(640, 900, 1), build::png(90, 30)] {
            let (full, grey) = (decode(&data, p).unwrap(), decode_grey(&data, p).unwrap());
            assert_eq!((full.width(), full.height()), (grey.width(), grey.height()));
        }
        assert!(matches!(
            decode_grey(&build::jpeg(640, 900, 1), p).unwrap(),
            DynamicImage::ImageLuma8(_)
        ));
        // broken for one is broken for the other
        let mut cut = build::jpeg(300, 300, 3);
        cut.truncate(cut.len() / 3);
        for data in [&cut[..], b"\xff\xd8\xff broken", b"hello", b""] {
            assert_eq!(decode(data, p).is_ok(), decode_grey(data, p).is_ok());
        }
    }

    #[test]
    fn broken_images_are_errors_not_panics() {
        let p = Path::new("x");
        assert_eq!(
            decode(b"\xff\xd8\xff broken", p).unwrap_err().code,
            FsErrorCode::UnsupportedImage
        );
        assert_eq!(
            decode(b"hello", p).unwrap_err().code,
            FsErrorCode::UnsupportedImage
        );
        let mut cut = build::jpeg(300, 300, 3);
        cut.truncate(cut.len() / 3);
        // a cut JPEG may decode partly or fail – it must never panic
        let _ = thumbnail_jpeg(&cut, 50, 50, p);
    }

    #[test]
    fn huge_images_are_refused_before_decoding() {
        // a PNG header declaring 20 000 × 20 000 pixels, no pixel data
        let mut png = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR".to_vec();
        let mut ihdr = b"IHDR".to_vec();
        ihdr.extend_from_slice(&20_000u32.to_be_bytes());
        ihdr.extend_from_slice(&20_000u32.to_be_bytes());
        ihdr.extend_from_slice(&[8, 2, 0, 0, 0]);
        png.extend_from_slice(&ihdr[4..]);
        png.extend_from_slice(&crc32fast::hash(&ihdr).to_be_bytes());
        let err = decode(&png, Path::new("x")).unwrap_err();
        assert!(
            matches!(
                err.code,
                FsErrorCode::ArchiveTooLarge | FsErrorCode::UnsupportedImage
            ),
            "{err:?}"
        );
    }
}
