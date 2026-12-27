//! The look of a whole book (design 018 A.1/A.5): the pHash of **every** page in reading order
//! and the usual size of its pages – read for candidates only, in one pass.
//!
//! The limits of `book::` are for four pages (20 s, 512 MiB skipped); a whole book gets its own
//! (E4). Nearly all the time goes into decoding, so pages are decoded in grey, and a page whose
//! bytes were decoded before is not decoded again ([`Seen`]) – but every page **is** read: the script
//! on a server trusts the search, and what a directory says about a page is no proof that the
//! page is whole (design 018 §6c). Whatever breaks one of them is not comparable – an error, never a match.

use super::align::Page;
use super::fingerprint::{PageFp, decode_page_grey, pdf_page};
use crate::book::{self, Budget, Container, Take};
use crate::cover::choose;
use crate::error::{FsError, FsErrorCode};
use crate::pdf::PdfBook;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::path::Path;
use std::sync::atomic::AtomicBool;
use std::time::Duration;

/// For a whole book; measured 5–7 s for one of usual size, 48 s for the largest (E4).
pub const TIME_LIMIT: Duration = Duration::from_secs(120);
/// A solid book is unpacked from the front: data that is no page counts against this.
pub const MAX_SKIPPED: u64 = 4 << 30;
/// More pages make the book not comparable (the alignment is quadratic).
pub const MAX_PAGES: usize = 2000;

/// All pages of a book.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PageSeq {
    pub pages: Vec<Page>,
    /// The page with the median number of pixels (a rendered PDF page: in points).
    pub width: u32,
    pub height: u32,
}

impl PageSeq {
    /// Pages nobody can read.
    pub fn broken(&self) -> u32 {
        broken(&self.pages)
    }
}

/// The pages decoded so far, by the SHA-256 of their bytes: a book packed anew has the same ones.
/// Broken ones are not in here.
#[derive(Default)]
pub struct Seen {
    pages: HashMap<[u8; 32], PageFp>,
    /// Pages that did not have to be decoded.
    pub hits: usize,
}

impl Seen {
    /// More are not kept (about 100 bytes each).
    const MAX: usize = 50_000;

    fn page(&mut self, data: &[u8], path: &Path) -> Result<PageFp, FsError> {
        let key: [u8; 32] = Sha256::digest(data).into();
        if let Some(page) = self.pages.get(&key) {
            self.hits += 1;
            return Ok(*page);
        }
        let page = decode_page_grey(data, path)?;
        if self.pages.len() < Self::MAX {
            self.pages.insert(key, page);
        }
        Ok(page)
    }
}

pub fn broken(pages: &[Page]) -> u32 {
    pages.iter().filter(|p| **p == Page::Broken).count() as u32
}

/// `None` for a page that is broken; an error when it is the moment, not the page (the disk
/// does not answer, no time to render): then the book is not compared – and not remembered.
fn page_or_gap(read: Result<PageFp, FsError>) -> Result<Option<PageFp>, FsError> {
    match read {
        Ok(page) => Ok(Some(page)),
        Err(e) if book::fatal(&e) || e.code == FsErrorCode::Busy => Err(e),
        Err(_) => Ok(None),
    }
}

fn sequence(read: Vec<Option<PageFp>>, path: &Path) -> Result<PageSeq, FsError> {
    let mut sizes: Vec<(u32, u32)> = read.iter().flatten().map(|p| (p.width, p.height)).collect();
    if sizes.is_empty() {
        return Err(book::archive_error("no page could be read", path));
    }
    sizes.sort_by_key(|&(w, h)| (u64::from(w) * u64::from(h), w));
    let (width, height) = sizes[sizes.len() / 2];
    Ok(PageSeq {
        pages: read
            .into_iter()
            .map(|p| match p {
                None => Page::Broken,
                Some(p) if p.flat => Page::Flat,
                Some(p) => Page::Hash(p.hash),
            })
            .collect(),
        width,
        height,
    })
}

fn too_long(path: &Path) -> FsError {
    book::too_large(format!("more than {MAX_PAGES} pages"), path)
}

fn archive(path: &Path, budget: &Budget<'_>, seen: &mut Seen) -> Result<PageSeq, FsError> {
    let (container, entries) = book::list(path, budget)?;
    let pages = choose::pages(&entries);
    if pages.is_empty() {
        return Err(FsError::new(
            FsErrorCode::NoImage,
            "no pages (images) in the book",
            Some(path),
        ));
    }
    if pages.len() > MAX_PAGES {
        return Err(too_long(path));
    }
    if pages.iter().any(|e| e.encrypted) {
        return Err(book::encrypted(path));
    }
    let wanted: Vec<usize> = pages.iter().map(|e| e.pos).collect();
    let mut got: HashMap<usize, PageFp> = HashMap::new();
    book::read_many(
        path,
        container,
        &wanted,
        Take::Whole(book::MAX_ENTRY_BYTES),
        budget,
        &mut |pos, data| {
            // a page that is broken is a page less, not the end of the book
            if let Ok(page) = data.and_then(|bytes| seen.page(&bytes, path)) {
                got.insert(pos, page);
            }
            // decoding counts, too
            budget.ok()
        },
    )?;
    // stopped by the time limit or a cancel: half a book says nothing
    budget.check(path)?;
    sequence(wanted.iter().map(|pos| got.remove(pos)).collect(), path)
}

fn pdf_book(path: &Path, budget: &Budget<'_>, seen: &mut Seen) -> Result<PageSeq, FsError> {
    let book = PdfBook::open(path)?;
    let count = book.page_count();
    if count > MAX_PAGES {
        return Err(too_long(path));
    }
    let mut read = Vec::with_capacity(count);
    for index in 0..count {
        budget.check(path)?;
        read.push(page_or_gap(pdf_page(&book, index, path, &mut |d, p| {
            seen.page(d, p)
        }))?);
    }
    budget.check(path)?;
    sequence(read, path)
}

/// Reads every page of the book at `path` (blocking). Callers wrap it in `catch_unwind`.
pub fn read(path: &Path, cancel: Option<&AtomicBool>) -> Result<PageSeq, FsError> {
    read_after(path, &mut Seen::default(), cancel)
}

/// [`read`] with the pages of the books read before.
pub fn read_after(
    path: &Path,
    seen: &mut Seen,
    cancel: Option<&AtomicBool>,
) -> Result<PageSeq, FsError> {
    read_within(
        path,
        &Budget::new(TIME_LIMIT, cancel).with_skip_limit(MAX_SKIPPED),
        seen,
    )
}

pub(crate) fn read_within(
    path: &Path,
    budget: &Budget<'_>,
    seen: &mut Seen,
) -> Result<PageSeq, FsError> {
    match book::detect(path)? {
        Container::Pdf => pdf_book(path, budget, seen),
        _ => archive(path, budget, seen),
    }
}
