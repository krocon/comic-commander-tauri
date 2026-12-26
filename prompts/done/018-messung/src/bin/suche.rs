//! Messwerkzeug zu Prompt 018: die Suche der App (`duplicates::find`) über einen Ordner – ohne
//! Cache, mit Cache und nach einem Abbruch –, dazu je Phase die Zeit und wie gut die
//! angesagte Restzeit war. Gibt nur Zahlen und Muster aus, keine Namen. Liest nur.
//!
//! `cargo run --release --bin suche -- <ordner> [--namen]`

use cc_lib::duplicates::cache::DupCache;
use cc_lib::duplicates::find;
use cc_lib::duplicates::model::{DupEvent, DupOptions, DupPhase};
use cc_lib::jobs::Control;
use cc_lib::scan;
use std::path::Path;
use std::sync::Mutex;
use std::time::Instant;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let names = args.iter().any(|a| a == "--namen");
    let ext: Vec<String> = [".cbz", ".cbr", ".cb7", ".cbt", ".pdf"]
        .map(str::to_owned)
        .to_vec();
    let (books, _) = scan::scan(Path::new(&args[1]), &ext).expect("scan");
    let bytes: u64 = books.iter().map(|b| b.size).sum();
    println!("{} Bücher, {:.1} GB", books.len(), bytes as f64 / 1e9);
    let cache = Mutex::new(DupCache::default());
    for run in ["ohne Cache", "mit Cache"] {
        // Phase, Beginn, die angesagten Enden (Zeitpunkt, Rest)
        type Told = Vec<(u64, u64)>;
        let log: Mutex<Vec<(DupPhase, u64, Told)>> = Mutex::new(Vec::new());
        let start = Instant::now();
        let found = find(
            &books,
            &DupOptions::default(),
            &cache,
            &Control::default(),
            &|e| {
                if let DupEvent::Progress {
                    phase,
                    elapsed_ms,
                    remaining_ms,
                    ..
                } = e
                {
                    let mut log = log.lock().unwrap();
                    if log.last().map(|l| l.0) != Some(phase) {
                        log.push((phase, elapsed_ms, Vec::new()));
                    }
                    if let Some(r) = remaining_ms {
                        log.last_mut().unwrap().2.push((elapsed_ms, r));
                    }
                }
            },
        );
        let end = start.elapsed().as_millis() as u64;
        println!("== {run}: {end} ms, {:?}", found.stats);
        let log = log.into_inner().unwrap();
        for (i, (phase, from, told)) in log.iter().enumerate() {
            let to = log.get(i + 1).map_or(end, |l| l.1);
            println!("   {phase:?}: {} ms", to - from);
            for part in [0.25, 0.5, 0.75] {
                let at = from + ((to - from) as f64 * part) as u64;
                if let Some((t, r)) = told.iter().find(|(t, _)| *t >= at) {
                    println!(
                        "      bei {:.0} %: angesagt {r} ms, wirklich {} ms",
                        part * 100.0,
                        to - t
                    );
                }
            }
        }
        for g in &found.groups {
            println!("   Gruppe {:?} mit {} Büchern", g.kind, g.members.len());
            for p in &g.pairs {
                let gaps: Vec<String> = p
                    .gaps
                    .iter()
                    .map(|g| format!("{:?} {}:{}", g.at, g.a, g.b))
                    .collect();
                println!(
                    "      {:?} {:.2}/{:.2} {}",
                    p.verdict,
                    p.cover_a,
                    p.cover_b,
                    gaps.join(", ")
                );
            }
            if names {
                for m in &g.members {
                    let b = books.iter().find(|b| b.id == m.book_id).unwrap();
                    println!("      {}", b.rel_path);
                }
            }
        }
    }
}
