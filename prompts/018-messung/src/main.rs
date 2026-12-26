//! Messwerkzeug zu Prompt 018: liest jedes Buch unter einem Ordner mit dem Code der App und
//! schreibt je Buch eine JSON-Zeile – den Fingerabdruck der heutigen Stufe 2 (`fp`), den
//! Namensschlüssel der Stufe 3 und pHash, Kontrast und Pixel **jeder** Seite. Liest nur.
//!
//! `cargo run --release -- <ordner> <ausgabe.jsonl>`, danach `python3 auswerten.py <ausgabe.jsonl>`.

use cc_lib::book::{self, Budget, Take};
use cc_lib::cover::{choose, image as cover_image};
use cc_lib::duplicates::{fingerprint, name_key};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};

const BOOK_EXT: &[&str] = &["cbr", "cbz", "cb7", "cbt", "rar", "zip", "7z"];
const WORKERS: usize = 6;

fn walk(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            walk(&path, out);
        } else if path
            .extension()
            .and_then(|e| e.to_str())
            .is_some_and(|e| BOOK_EXT.contains(&e.to_ascii_lowercase().as_str()))
        {
            out.push(path);
        }
    }
}

/// The fingerprint the search of design 010 uses today.
fn today(path: &Path) -> Value {
    match fingerprint::fingerprint(path, None) {
        Ok(fingerprint::Outcome::Fp(f)) => json!({
            "pages": f.pages, "w": f.width, "h": f.height, "flat": f.flat,
            "hashes": f.hashes.iter().map(|h| format!("{h:016x}")).collect::<Vec<_>>(),
        }),
        Ok(fingerprint::Outcome::Flat(_)) => json!("flat-title"),
        Err(e) => json!({ "error": format!("{e:?}") }),
    }
}

/// pHash, contrast and size of every page, in reading order – one pass over the book.
fn all_pages(path: &Path) -> Result<Vec<Value>, String> {
    // the limits of the app (20 s, 512 MiB skipped) are for four pages, not for a whole book
    let budget = Budget::new(Duration::from_secs(600), None).with_skip_limit(u64::MAX);
    let (container, entries) = book::list(path, &budget).map_err(|e| format!("{e:?}"))?;
    let pages = choose::pages(&entries);
    let wanted: Vec<usize> = pages.iter().map(|e| e.pos).collect();
    let mut got: HashMap<usize, Value> = HashMap::new();
    book::read_many(
        path,
        container,
        &wanted,
        Take::Whole(book::MAX_ENTRY_BYTES),
        &budget,
        &mut |pos, data| {
            let page = data.and_then(|bytes| {
                let img = cover_image::decode(&bytes, path)?;
                let (hash, contrast) = fingerprint::phash_and_contrast(&img);
                Ok(json!({
                    "w": img.width(), "h": img.height(), "bytes": bytes.len(),
                    "phash": format!("{hash:016x}"), "contrast": contrast,
                }))
            });
            got.insert(
                pos,
                page.unwrap_or_else(|e| json!({ "error": format!("{e:?}") })),
            );
            true
        },
    )
    .map_err(|e| format!("{e:?}"))?;
    Ok(pages
        .iter()
        .map(|e| {
            let mut page = got
                .remove(&e.pos)
                .unwrap_or_else(|| json!({ "error": "not read" }));
            page["name"] = json!(e.name);
            page
        })
        .collect())
}

fn probe(path: &Path) -> Value {
    let start = Instant::now();
    let fp = today(path);
    let fp_ms = start.elapsed().as_millis();
    let start = Instant::now();
    let (pages, error) = match all_pages(path) {
        Ok(pages) => (pages, None),
        Err(e) => (Vec::new(), Some(e)),
    };
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    json!({
        "path": path.to_string_lossy(),
        "size": std::fs::metadata(path).map(|m| m.len()).unwrap_or(0),
        "nameKey": name_key::name_key(&name),
        "fp": fp, "fpMs": fp_ms,
        "pages": pages, "allMs": start.elapsed().as_millis(),
        "error": error,
    })
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() != 3 {
        eprintln!("usage: dupprobe <folder> <out.jsonl>");
        std::process::exit(2);
    }
    let mut files = Vec::new();
    walk(Path::new(&args[1]), &mut files);
    files.sort();
    eprintln!("{} books", files.len());
    let queue = Mutex::new(files.into_iter());
    let out = Mutex::new(std::io::BufWriter::new(
        std::fs::File::create(&args[2]).expect("the output file"),
    ));
    std::thread::scope(|scope| {
        for _ in 0..WORKERS {
            scope.spawn(|| {
                loop {
                    let next = queue.lock().expect("queue").next();
                    let Some(path) = next else { break };
                    let line = probe(&path);
                    eprintln!("{:>6} ms  {}", line["allMs"], path.display());
                    writeln!(out.lock().expect("out"), "{line}").expect("write");
                }
            });
        }
    });
}
