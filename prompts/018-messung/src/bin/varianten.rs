//! Messwerkzeug zu Prompt 018: Wie weit rückt der pHash einer Seite, wenn sie anders gescannt
//! wäre? Erzeugt aus echten Seiten Abwandlungen (kleiner + neu komprimiert, Beschnitt, 1° gekippt,
//! andere Farben, Graustufen, alles zusammen) und zählt, wie viele innerhalb von 8/10/12/16 Bit
//! bleiben. Künstlich – kein Ersatz für zwei unabhängige Scans. Liest nur.
//!
//! `cargo run --release --bin varianten -- <buch> [<buch> …]`

use cc_lib::book::{self, Budget, Take};
use cc_lib::cover::{choose, image as cover_image};
use cc_lib::duplicates::{fingerprint, phash};
use image::{DynamicImage, Rgb, RgbImage};
use std::path::Path;
use std::time::Duration;

fn rotate(img: &RgbImage, degrees: f32) -> RgbImage {
    let (w, h) = (img.width() as f32, img.height() as f32);
    let (s, c) = degrees.to_radians().sin_cos();
    RgbImage::from_fn(img.width(), img.height(), |x, y| {
        let (dx, dy) = (x as f32 - w / 2.0, y as f32 - h / 2.0);
        let (sx, sy) = (dx * c + dy * s + w / 2.0, dy * c - dx * s + h / 2.0);
        if sx < 0.0 || sy < 0.0 || sx >= w || sy >= h {
            Rgb([245, 245, 245])
        } else {
            *img.get_pixel(sx as u32, sy as u32)
        }
    })
}

fn crop(img: &RgbImage, l: f32, t: f32, r: f32, b: f32) -> RgbImage {
    let (w, h) = (img.width() as f32, img.height() as f32);
    let (x, y) = ((w * l) as u32, (h * t) as u32);
    let (cw, ch) = ((w * (1.0 - l - r)) as u32, (h * (1.0 - t - b)) as u32);
    image::imageops::crop_imm(img, x, y, cw, ch).to_image()
}

fn colours(img: &RgbImage) -> RgbImage {
    let mut out = img.clone();
    for p in out.pixels_mut() {
        let f = |v: u8, gamma: f32, gain: f32| {
            ((f32::from(v) / 255.0).powf(gamma) * 255.0 * gain).clamp(0.0, 255.0) as u8
        };
        *p = Rgb([f(p[0], 1.3, 1.0), f(p[1], 1.4, 0.95), f(p[2], 1.6, 0.85)]);
    }
    out
}

fn small(img: &RgbImage) -> RgbImage {
    let (w, h) = (img.width() * 7 / 10, img.height() * 7 / 10);
    let small = image::imageops::resize(img, w, h, image::imageops::FilterType::Triangle);
    let mut jpeg = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg, 50)
        .encode_image(&small)
        .expect("jpeg");
    image::load_from_memory(&jpeg).expect("jpeg").to_rgb8()
}

fn grey(img: &RgbImage) -> RgbImage {
    DynamicImage::ImageLuma8(DynamicImage::ImageRgb8(img.clone()).to_luma8()).to_rgb8()
}

type Variant = (&'static str, fn(&RgbImage) -> RgbImage);

const VARIANTS: &[Variant] = &[
    ("70 %, JPEG 50", small),
    ("Beschnitt 1 % ringsum", |i| crop(i, 0.01, 0.01, 0.01, 0.01)),
    ("Beschnitt 3 % ringsum", |i| crop(i, 0.03, 0.03, 0.03, 0.03)),
    ("Beschnitt 4 % links + unten", |i| crop(i, 0.04, 0.0, 0.0, 0.04)),
    ("1° gekippt", |i| rotate(i, 1.0)),
    ("andere Farben", colours),
    ("Graustufen", grey),
    ("anderer Scanner (1 % Beschnitt, 0,5° gekippt, Farben, 70 %)", |i| {
        small(&colours(&rotate(&crop(i, 0.01, 0.01, 0.01, 0.01), 0.5)))
    }),
    ("alles (3 %, 1°, Farben, 70 %)", |i| {
        small(&colours(&rotate(&crop(i, 0.03, 0.02, 0.02, 0.03), 1.0)))
    }),
];

fn main() {
    let mut bits: Vec<Vec<u32>> = vec![Vec::new(); VARIANTS.len()];
    for arg in std::env::args().skip(1) {
        let path = Path::new(&arg);
        let budget = Budget::new(Duration::from_secs(600), None).with_skip_limit(u64::MAX);
        let (container, entries) = book::list(path, &budget).expect("list");
        let wanted: Vec<usize> = choose::pages(&entries).iter().step_by(4).map(|e| e.pos).collect();
        let limit = Take::Whole(book::MAX_ENTRY_BYTES);
        book::read_many(path, container, &wanted, limit, &budget, &mut |_, data| {
            let Ok(img) = data.and_then(|b| cover_image::decode(&b, path)) else {
                return true;
            };
            let (hash, contrast) = fingerprint::phash_and_contrast(&img);
            if contrast < fingerprint::MIN_CONTRAST {
                return true;
            }
            let rgb = img.to_rgb8();
            for (list, (_, make)) in bits.iter_mut().zip(VARIANTS) {
                let (other, _) =
                    fingerprint::phash_and_contrast(&DynamicImage::ImageRgb8(make(&rgb)));
                list.push(phash::hamming(hash, other));
            }
            true
        })
        .expect("read");
    }
    println!("{} Seiten", bits[0].len());
    for (list, (name, _)) in bits.iter_mut().zip(VARIANTS) {
        list.sort_unstable();
        let within = |t: u32| 100 * list.iter().filter(|b| **b <= t).count() / list.len();
        println!(
            "{name}: Median {} · 90 % ≤ {} | ≤8 {} % · ≤10 {} % · ≤12 {} % · ≤16 {} %",
            list[list.len() / 2], list[list.len() * 9 / 10],
            within(8), within(10), within(12), within(16)
        );
    }
}
