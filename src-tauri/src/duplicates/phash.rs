//! Perceptual hash and grouping for similar pages (design 010 E2) – pure, no I/O.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/duplicates/phash.rs` (Design 042 E6,
//! Review 042 #3), unverändert samt Tests.
//!
//! pHash: grey values scaled to 32 × 32, 2-D DCT, the 8 × 8 lowest frequencies; a bit
//! is set where the coefficient is above their median (the DC term left out of the
//! median). Two images are "similar" when few bits differ (Hamming distance).
//!
//! Grouping ([`cluster`]): similarity is not transitive (A ≈ B, B ≈ C, A ≉ C). Items are
//! taken in a fixed order (largest image first); every item that is still free becomes
//! the **centre** of a new group, and every free item within the threshold **of that
//! centre** joins it. So no member is ever farther than the threshold from its centre,
//! and the result does not depend on chains.

use std::cmp::Ordering;
use std::collections::HashMap;
use std::sync::OnceLock;

/// Side of the grey image the DCT runs on.
pub const SIDE: usize = 32;
/// Side of the low-frequency block that makes the 64 bits.
const LOW: usize = 8;

fn cos_table() -> &'static [[f64; SIDE]; SIDE] {
    static TABLE: OnceLock<[[f64; SIDE]; SIDE]> = OnceLock::new();
    TABLE.get_or_init(|| {
        let mut t = [[0.0; SIDE]; SIDE];
        for (k, row) in t.iter_mut().enumerate() {
            for (n, v) in row.iter_mut().enumerate() {
                *v = (std::f64::consts::PI / SIDE as f64 * (n as f64 + 0.5) * k as f64).cos();
            }
        }
        t
    })
}

/// DCT-II of one line; only the first [`LOW`] coefficients are needed.
fn dct_low(input: &[f64; SIDE]) -> [f64; LOW] {
    let t = cos_table();
    let mut out = [0.0; LOW];
    for (k, o) in out.iter_mut().enumerate() {
        *o = input.iter().zip(t[k].iter()).map(|(x, c)| x * c).sum();
    }
    out
}

/// The 64-bit pHash of a [`SIDE`] × [`SIDE`] grey image (row by row).
pub fn phash_of_grey(px: &[u8]) -> u64 {
    assert_eq!(px.len(), SIDE * SIDE, "a {SIDE}×{SIDE} grey image");
    // rows: SIDE lines → LOW coefficients each
    let mut rows = [[0.0f64; LOW]; SIDE];
    for (y, row) in rows.iter_mut().enumerate() {
        let mut line = [0.0; SIDE];
        for (x, v) in line.iter_mut().enumerate() {
            *v = f64::from(px[y * SIDE + x]);
        }
        *row = dct_low(&line);
    }
    // columns of the row result: LOW × LOW block
    let mut block = [0.0f64; LOW * LOW];
    for u in 0..LOW {
        let mut col = [0.0; SIDE];
        for (y, v) in col.iter_mut().enumerate() {
            *v = rows[y][u];
        }
        let c = dct_low(&col);
        for v in 0..LOW {
            block[v * LOW + u] = c[v];
        }
    }
    let mut ac: Vec<f64> = block[1..].to_vec();
    ac.sort_by(|a, b| a.partial_cmp(b).unwrap_or(Ordering::Equal));
    let median = (ac[ac.len() / 2 - 1] + ac[ac.len() / 2]) / 2.0;
    block
        .iter()
        .enumerate()
        .fold(0u64, |h, (i, &v)| if v > median { h | (1 << i) } else { h })
}

/// Number of different bits.
pub fn hamming(a: u64, b: u64) -> u32 {
    (a ^ b).count_ones()
}

/// Width/height ratios differ by more than 10 % – a crop or another picture, never "the same".
pub fn aspect_differs(a: (u32, u32), b: (u32, u32)) -> bool {
    if a.0 == 0 || a.1 == 0 || b.0 == 0 || b.1 == 0 {
        return true;
    }
    let ra = f64::from(a.0) / f64::from(a.1);
    let rb = f64::from(b.0) / f64::from(b.1);
    (ra - rb).abs() / ra.max(rb) > 0.10
}

/// Bit blocks (shift, mask) for the multi-index: `threshold + 1` blocks over 64 bits.
/// Two hashes at most `threshold` bits apart agree in at least one block (pigeonhole).
fn blocks(threshold: u32) -> Vec<(u32, u64)> {
    let k = threshold + 1;
    let (base, extra) = (64 / k, 64 % k);
    let mut out = Vec::with_capacity(k as usize);
    let mut shift = 0;
    for b in 0..k {
        let len = base + u32::from(b < extra);
        let mask = if len >= 64 {
            u64::MAX
        } else {
            (1u64 << len) - 1
        };
        out.push((shift, mask));
        shift += len;
    }
    out
}

/// The multi-index of [`near`] pays up to here (107 000 keys: 10 bits 2.9 s, 12 bits 6.8 s, all
/// against all 5 s).
const INDEX_BITS: u32 = 10;

/// Gets a key's index and what is near to it.
pub type OnNear<'a> = dyn FnMut(usize, &[(usize, u32)]) + 'a;

/// For every key the later ones within `threshold` bits, as `(index, distance)`, the nearest
/// first – the same multi-index as [`cluster`] (design 018 A.1). Above [`INDEX_BITS`] its blocks
/// are so short that nearly every key shares one: comparing all is quicker then.
pub fn near(keys: &[u64], threshold: u32, on: &mut OnNear<'_>) {
    if threshold > INDEX_BITS {
        let mut found: Vec<(usize, u32)> = Vec::new();
        for (i, &k) in keys.iter().enumerate() {
            found.clear();
            for (n, &other) in keys[i + 1..].iter().enumerate() {
                let d = hamming(k, other);
                if d <= threshold {
                    found.push((i + 1 + n, d));
                }
            }
            found.sort_by_key(|&(j, d)| (d, j));
            on(i, &found);
        }
        return;
    }
    let blocks = blocks(threshold.min(63));
    let mut map: HashMap<(usize, u64), Vec<usize>> = HashMap::new();
    for (i, &k) in keys.iter().enumerate() {
        for (b, &(shift, mask)) in blocks.iter().enumerate() {
            map.entry((b, (k >> shift) & mask)).or_default().push(i);
        }
    }
    let mut found: Vec<(usize, u32)> = Vec::new();
    for (i, &k) in keys.iter().enumerate() {
        found.clear();
        for (b, &(shift, mask)) in blocks.iter().enumerate() {
            let list = &map[&(b, (k >> shift) & mask)];
            // the lists are in order: only what comes behind
            let from = list.partition_point(|&j| j <= i);
            for &j in &list[from..] {
                let d = hamming(k, keys[j]);
                // told by the first block they agree in
                let first = || {
                    blocks[..b]
                        .iter()
                        .all(|&(s, m)| (k >> s) & m != (keys[j] >> s) & m)
                };
                if d <= threshold && first() {
                    found.push((j, d));
                }
            }
        }
        found.sort_by_key(|&(j, d)| (d, j));
        on(i, &found);
    }
}

/// Groups `items` (see the module docs): `order` decides who becomes a centre first,
/// `dist` is `None` for "never similar". Returns groups of ≥ 2 members as
/// `(index, distance to the centre)`, the centre first with distance 0, the others by
/// distance and index. `cancelled` is polled once per centre.
///
/// `key` (optional): a 64-bit hash with `hamming(key(a), key(b)) ≤ dist(a, b)`. Then only
/// items sharing a bit block with the centre are compared (multi-index hashing) instead
/// of every free item – the same result, far fewer comparisons for many unique pictures
/// (review 042 #3).
pub fn cluster<T>(
    items: &[T],
    order: impl Fn(&T, &T) -> Ordering,
    dist: impl Fn(&T, &T) -> Option<u32>,
    threshold: u32,
    key: Option<&dyn Fn(&T) -> u64>,
    cancelled: &dyn Fn() -> bool,
) -> Vec<Vec<(usize, u32)>> {
    let mut sorted: Vec<usize> = (0..items.len()).collect();
    sorted.sort_by(|&a, &b| order(&items[a], &items[b]).then(a.cmp(&b)));
    let index = key.filter(|_| threshold < 64).map(|key| {
        let blocks = blocks(threshold);
        let keys: Vec<u64> = items.iter().map(key).collect();
        let mut map: HashMap<(usize, u64), Vec<usize>> = HashMap::new();
        for (i, &k) in keys.iter().enumerate() {
            for (b, &(shift, mask)) in blocks.iter().enumerate() {
                map.entry((b, (k >> shift) & mask)).or_default().push(i);
            }
        }
        (blocks, keys, map)
    });
    let mut free = vec![true; items.len()];
    let mut groups = Vec::new();
    let mut seen: Vec<usize> = Vec::new();
    let mut mark = vec![false; items.len()];
    for &centre in &sorted {
        if !free[centre] {
            continue;
        }
        if cancelled() {
            break;
        }
        free[centre] = false;
        let mut members = vec![(centre, 0)];
        let mut take = |i: usize, free: &mut Vec<bool>| {
            if free[i]
                && let Some(d) = dist(&items[centre], &items[i])
                && d <= threshold
            {
                members.push((i, d));
                free[i] = false;
            }
        };
        match &index {
            Some((blocks, keys, map)) => {
                for (b, &(shift, mask)) in blocks.iter().enumerate() {
                    for &i in map
                        .get(&(b, (keys[centre] >> shift) & mask))
                        .into_iter()
                        .flatten()
                    {
                        if !mark[i] {
                            mark[i] = true;
                            seen.push(i);
                            take(i, &mut free);
                        }
                    }
                }
                for i in seen.drain(..) {
                    mark[i] = false;
                }
            }
            None => {
                for &i in &sorted {
                    take(i, &mut free);
                }
            }
        }
        if members.len() > 1 {
            members[1..].sort_by(|a, b| a.1.cmp(&b.1).then(a.0.cmp(&b.0)));
            groups.push(members);
        }
    }
    groups
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A smooth "photo": gradients and a bright disc at (cx, cy).
    fn picture(cx: f64, cy: f64, seed: u8) -> Vec<u8> {
        let mut v = Vec::with_capacity(SIDE * SIDE);
        for y in 0..SIDE {
            for x in 0..SIDE {
                let (fx, fy) = (x as f64, y as f64);
                let d = ((fx - cx).powi(2) + (fy - cy).powi(2)).sqrt();
                let disc = if d < 8.0 { 120.0 } else { 0.0 };
                let g = fx * 2.0 + fy * f64::from(seed) / 8.0 + disc;
                v.push(g.clamp(0.0, 255.0) as u8);
            }
        }
        v
    }

    #[test]
    fn same_picture_same_hash_noise_close_other_far() {
        let a = picture(10.0, 12.0, 3);
        let ha = phash_of_grey(&a);
        assert_eq!(ha, phash_of_grey(&a));
        // a little noise (recompression): only a few bits change
        let noisy: Vec<u8> = a
            .iter()
            .enumerate()
            .map(|(i, &p)| p.saturating_add((i % 7) as u8 / 3))
            .collect();
        assert!(hamming(ha, phash_of_grey(&noisy)) <= 4);
        // another picture: far away
        let b = picture(24.0, 20.0, 30);
        assert!(
            hamming(ha, phash_of_grey(&b)) > 12,
            "{}",
            hamming(ha, phash_of_grey(&b))
        );
        // mirrored: not the same picture
        let mut m = a.clone();
        for row in m.chunks_mut(SIDE) {
            row.reverse();
        }
        assert!(hamming(ha, phash_of_grey(&m)) > 8);
    }

    #[test]
    fn a_flat_image_has_a_hash() {
        // all coefficients 0 except DC: nothing above the median – a stable value
        assert_eq!(
            phash_of_grey(&[128; SIDE * SIDE]),
            phash_of_grey(&[128; SIDE * SIDE])
        );
    }

    #[test]
    fn aspect() {
        assert!(!aspect_differs((4000, 3000), (800, 600)));
        assert!(!aspect_differs((4000, 3000), (800, 610)));
        assert!(aspect_differs((4000, 3000), (3000, 4000)));
        assert!(aspect_differs((0, 3), (1, 1)));
    }

    fn by_value(items: &[u64], t: u32) -> Vec<Vec<(usize, u32)>> {
        cluster(
            items,
            |_, _| Ordering::Equal,
            |a, b| Some(hamming(*a, *b)),
            t,
            Some(&|h: &u64| *h),
            &|| false,
        )
    }

    #[test]
    fn cluster_never_chains() {
        // A–B 6 bits, B–C 6 bits, A–C 12 bits; threshold 8 → C stays out of A's group
        let a = 0u64;
        let b = 0b11_1111;
        let c = 0b1111_1111_1111;
        let g = by_value(&[a, b, c], 8);
        assert_eq!(g, vec![vec![(0, 0), (1, 6)]]);
        // C after B: B is taken already, C alone is no group
        let g = by_value(&[a, b, c, c], 8);
        assert_eq!(g, vec![vec![(0, 0), (1, 6)], vec![(2, 0), (3, 0)]]);
    }

    #[test]
    fn cluster_order_and_none() {
        let items = [(1u32, 5u64), (9, 5), (3, 5)];
        // largest first becomes the centre
        let g = cluster(
            &items,
            |a, b| b.0.cmp(&a.0),
            |a, b| (a.0 != 3 && b.0 != 3).then(|| hamming(a.1, b.1)),
            4,
            None,
            &|| false,
        );
        assert_eq!(g, vec![vec![(1, 0), (0, 0)]]);
        // cancelled: no groups
        assert!(
            cluster(
                &items,
                |_, _| Ordering::Equal,
                |_, _| Some(0),
                4,
                None,
                &|| true
            )
            .is_empty()
        );
    }

    /// The multi-index finds exactly what comparing everything finds (random hashes with
    /// near copies, every threshold).
    #[test]
    fn index_equals_brute_force() {
        let mut x = 0x2545_f491_4f6c_dd1du64;
        let mut items: Vec<u64> = Vec::new();
        for i in 0..3000 {
            x ^= x << 13;
            x ^= x >> 7;
            x ^= x << 17;
            let near = if i % 3 == 0 && i > 0 {
                items[i - 1] ^ (x & 0x0101_0010_0400_0003)
            } else {
                x
            };
            items.push(near);
        }
        for t in [0, 3, 8, 12, 16] {
            let brute = cluster(
                &items,
                |_, _| Ordering::Equal,
                |a, b| Some(hamming(*a, *b)),
                t,
                None,
                &|| false,
            );
            assert_eq!(by_value(&items, t), brute, "threshold {t}");
        }
        assert_eq!(blocks(0), vec![(0, u64::MAX)]);
        assert_eq!(blocks(15).len(), 16);
    }

    #[test]
    fn near_finds_the_same_with_and_without_the_index() {
        let mut x = 0x2545_f491_4f6c_dd1du64;
        let mut keys: Vec<u64> = Vec::new();
        for i in 0..1500 {
            x ^= x << 13;
            x ^= x >> 7;
            x ^= x << 17;
            keys.push(if i % 3 == 0 && i > 0 {
                keys[i - 1] ^ (x & 0x0101_0110_0410_0013)
            } else {
                x
            });
        }
        for t in [0, 8, INDEX_BITS, INDEX_BITS + 1, 18] {
            let mut got = Vec::new();
            near(&keys, t, &mut |i, f| {
                got.extend(f.iter().map(|&(j, d)| (i, j, d)))
            });
            let mut all = Vec::new();
            for i in 0..keys.len() {
                for j in i + 1..keys.len() {
                    let d = hamming(keys[i], keys[j]);
                    if d <= t {
                        all.push((i, j, d));
                    }
                }
            }
            all.sort_by_key(|&(i, j, d)| (i, d, j));
            assert_eq!(got, all, "{t}");
            assert!(!got.is_empty() || t == 0);
        }
    }

    /// 50 000 mostly unique hashes (the normal case) with the multi-index (design 042 E6.4).
    /// `cargo test --release cluster_50k -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn cluster_50k() {
        let mut x = 0x9e37_79b9_7f4a_7c15u64;
        let mut items: Vec<u64> = Vec::with_capacity(50_000);
        for i in 0..50_000 {
            // every 10th is a near copy (2 bits) of the one before
            if i % 10 == 9 {
                items.push(items[i - 1] ^ 0b101);
            } else {
                x ^= x << 13;
                x ^= x >> 7;
                x ^= x << 17;
                items.push(x);
            }
        }
        let start = std::time::Instant::now();
        let g = by_value(&items, 8);
        println!("50 000 hashes: {} groups in {:?}", g.len(), start.elapsed());
        assert!(g.len() >= 4_900);
    }
}
