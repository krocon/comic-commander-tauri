use super::*;
use crate::duplicates::align::Page;
use crate::duplicates::cache::{CachedFp, CachedSeq, SeqJson, seq_from_json};
use crate::duplicates::fingerprint::{Fp, Outcome};
use crate::duplicates::model::ContainerKind;
use crate::duplicates::pages::{MAX_PAGES, PageSeq};
use crate::error::FsErrorCode;

fn key(n: u64) -> Key {
    Key {
        file_key: (7, n),
        size: 3,
        mtime_ns: 1_700_000_000_000_000_000,
        ctime_ns: Some(5),
    }
}

fn fp() -> Fp {
    Fp {
        pages: 52,
        width: 1988,
        height: 3056,
        hashes: vec![1, u64::MAX, 3, 4],
        flat: 0b0100,
        container: ContainerKind::SevenZ,
    }
}

fn seq() -> CachedSeq {
    CachedSeq::Read(PageSeq {
        pages: vec![
            Page::Hash(1),
            Page::Flat,
            Page::Broken,
            Page::Hash(u64::MAX),
        ],
        width: 1920,
        height: 2600,
    })
}

fn long_seq(n: u64) -> CachedSeq {
    CachedSeq::Read(PageSeq {
        pages: (0..50).map(|i| Page::Hash(n * 1000 + i + 1)).collect(),
        width: 1920,
        height: 2600,
    })
}

const LIVE: [&str; 3] = ["a", "b", "c"];

fn all<'a>(paths: &[&'a str]) -> HashSet<&'a str> {
    paths.iter().copied().collect()
}

fn open_with(dir: &Path, id: &str, limits: Limits) -> (DupCache, Store) {
    load(dir, id, &all(&LIVE), limits)
}

fn open(dir: &Path, id: &str) -> (DupCache, Store) {
    open_with(dir, id, Limits::default())
}

fn folder(dir: &Path, id: &str) -> PathBuf {
    dir.join(DIR_NAME).join(dir_name(id))
}

fn put(dir: &Path, id: &str, no: u32, text: &str) {
    let folder = folder(dir, id);
    fs::create_dir_all(&folder).unwrap();
    fs::write(folder.join(format!("{no:08}.json")), text).unwrap();
}

/// Names in the folder of a category, sorted.
fn names(dir: &Path, id: &str) -> Vec<String> {
    let mut out: Vec<String> = files(&folder(dir, id)).into_iter().map(|f| f.0).collect();
    out.sort();
    out
}

fn size(dir: &Path, id: &str) -> u64 {
    files(&folder(dir, id)).iter().map(|f| f.2.len()).sum()
}

fn book(n: u64) -> String {
    format!("/lib/{n:04}.cbz")
}

/// `n` books with a hash and all pages.
fn fill(cache: &mut DupCache, books: std::ops::Range<u64>) {
    for n in books {
        cache.update(&book(n), &key(n), |k| {
            k.partial = Some([n as u8; 32]);
            k.seq = Some(long_seq(n));
        });
    }
}

fn finish(cache: &mut DupCache, store: &mut Store, books: u64) -> CacheKept {
    let paths: Vec<String> = (0..books).map(book).collect();
    store.finish(
        cache,
        &paths.iter().map(String::as_str).collect(),
        &all(&LIVE),
    )
}

/// (hashes, page sequences) of the first `books`.
fn known(cache: &DupCache, books: u64) -> (usize, usize) {
    let known: Vec<_> = (0..books)
        .filter_map(|n| cache.get(&book(n), &key(n)))
        .collect();
    (
        known.iter().filter(|k| k.partial.is_some()).count(),
        known.iter().filter(|k| k.seq.is_some()).count(),
    )
}

/// The bug of 1.4.3: one book too many, and the pages of all books were gone.
#[test]
fn too_much_costs_single_sequences_never_all() {
    let d = tempfile::tempdir().unwrap();
    let (mut c, mut s) = open(d.path(), "a");
    fill(&mut c, 0..40);
    assert_eq!(finish(&mut c, &mut s, 40), CacheKept::All);
    let whole = size(d.path(), "a");
    // the next run needs only the last ten books
    let limits = Limits {
        total: whole * 3 / 4,
        ..Limits::default()
    };
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    for n in 30..40 {
        assert!(c.seq(&book(n), &key(n)).is_some());
    }
    assert_eq!(finish(&mut c, &mut s, 40), CacheKept::Partly);
    assert!(size(d.path(), "a") <= limits.total);
    let (c, _) = open_with(d.path(), "a", limits);
    let (hashes, seqs) = known(&c, 40);
    assert_eq!(hashes, 40, "what is known of every book goes last");
    assert!((20..40).contains(&seqs), "{seqs}");
    for n in 30..40 {
        assert!(c.get(&book(n), &key(n)).unwrap().seq.is_some(), "{n}");
    }
    // not even the hashes fit: the old state stays
    let limits = Limits {
        total: 1000,
        ..limits
    };
    let before = names(d.path(), "a");
    let mut s = Store::open(d.path(), "a", limits);
    let mut c = DupCache::default();
    fill(&mut c, 0..40);
    assert_eq!(finish(&mut c, &mut s, 40), CacheKept::None);
    assert_eq!(names(d.path(), "a"), before);
}

#[test]
fn the_category_not_used_for_longest_goes_first() {
    let d = tempfile::tempdir().unwrap();
    let mut one = 0;
    for id in ["b", "c"] {
        let (mut c, mut s) = open(d.path(), id);
        fill(&mut c, 0..20);
        assert_eq!(finish(&mut c, &mut s, 20), CacheKept::All);
        one = size(d.path(), id);
        std::thread::sleep(Duration::from_millis(30));
    }
    let limits = Limits {
        total: one * 5 / 2,
        ..Limits::default()
    };
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    fill(&mut c, 0..20);
    assert_eq!(finish(&mut c, &mut s, 20), CacheKept::All);
    assert_eq!(names(d.path(), "b"), Vec::<String>::new());
    for id in ["a", "c"] {
        assert_eq!(known(&open(d.path(), id).0, 20), (20, 20), "{id}");
    }
}

const V1: &str = include_str!("../../../../testdata/duplicates-1.4.3.json");
const V1_BOOK: &str = "/library/a/Serie 01.cbz";
const V1_OTHER: &str = "/library/b/Wölfe 🐺 02.cbr";

fn load_v1(dir: &Path, live: &[&str]) -> (DupCache, Store) {
    load(dir, "cat-a", &all(live), Limits::default())
}

#[test]
fn the_file_of_1_4_3_is_taken_over() {
    let d = tempfile::tempdir().unwrap();
    let old = legacy::file(d.path());
    fs::write(&old, V1).unwrap();
    // newer than the old file: stays as it is
    let (mut c, mut s) = load(d.path(), "cat-b", &all(&["cat-b"]), Limits::default());
    assert_eq!(c.len(), 1);
    c.update(V1_OTHER, &key(6), |k| k.partial = Some([6; 32]));
    s.append(&c.take_changed()).unwrap();
    fs::write(&old, V1).unwrap();

    let (c, _) = load_v1(d.path(), &["cat-a", "cat-b"]);
    assert!(!old.exists());
    let check = |c: &DupCache| {
        assert_eq!(c.len(), 3);
        let k = c.get(V1_BOOK, &key(1)).unwrap();
        assert_eq!(k.partial, Some([1; 32]));
        assert_eq!(k.fp, Some(CachedFp::Read(Outcome::Fp(fp()))));
        assert_eq!(k.seq, Some(seq()));
        let broken = c.get("/library/a/broken.cbz", &key(3)).unwrap();
        assert_eq!(
            (&broken.fp, &broken.seq),
            (
                &Some(CachedFp::Failed(FsErrorCode::ArchiveError)),
                &Some(CachedSeq::Failed(FsErrorCode::ArchiveError))
            )
        );
        assert_eq!(
            c.get("/library/a/flat.pdf", &key(2)).unwrap().fp,
            Some(CachedFp::Read(Outcome::Flat(ContainerKind::Pdf)))
        );
    };
    check(&c);
    check(&load_v1(d.path(), &["cat-a", "cat-b"]).0);
    let (b, _) = load(d.path(), "cat-b", &all(&["cat-b"]), Limits::default());
    assert_eq!(b.get(V1_OTHER, &key(5)), None);
    assert!(b.get(V1_OTHER, &key(6)).is_some());
}

#[test]
fn the_old_file_stays_until_everything_is_written() {
    let d = tempfile::tempdir().unwrap();
    let old = legacy::file(d.path());
    fs::write(&old, V1).unwrap();
    // a file in the place of the folder: nothing can be written
    fs::write(d.path().join(DIR_NAME), "x").unwrap();
    let (c, _) = load_v1(d.path(), &["cat-a", "cat-b"]);
    assert_eq!(c.len(), 3, "known all the same");
    assert!(old.exists());
    // only the other category cannot be written
    fs::remove_file(d.path().join(DIR_NAME)).unwrap();
    fs::create_dir(d.path().join(DIR_NAME)).unwrap();
    fs::write(folder(d.path(), "cat-b"), "x").unwrap();
    load_v1(d.path(), &["cat-a", "cat-b"]);
    assert!(old.exists());
    fs::remove_file(folder(d.path(), "cat-b")).unwrap();
    assert_eq!(load_v1(d.path(), &["cat-a", "cat-b"]).0.len(), 3);
    assert!(!old.exists());
    // nothing twice
    assert_eq!(names(d.path(), "cat-a").len(), 1);
}

#[test]
fn a_broken_old_file_is_kept_aside_and_never_a_panic() {
    let d = tempfile::tempdir().unwrap();
    let old = legacy::file(d.path());
    let bad = d.path().join("duplicates.json.bad");
    for text in [
        "no json",
        "[]",
        r#"{"version":1,"categories":7}"#,
        r#"{"version":1,"categories":{"a":[{"path":7}]}}"#,
        "\u{feff}{}",
    ] {
        fs::write(&old, text).unwrap();
        assert!(open(d.path(), "a").0.is_empty(), "{text}");
        assert!(!old.exists() && bad.exists(), "{text}");
        fs::remove_file(&bad).unwrap();
    }
    fs::write(&old, r#"{"version":99,"categories":{"a":[]}}"#).unwrap();
    assert!(open(d.path(), "a").0.is_empty());
    assert!(old.exists() && !bad.exists());
    let f = fs::File::create(&old).unwrap();
    f.set_len(legacy::MAX_BYTES + 1).unwrap();
    drop(f);
    assert!(open(d.path(), "a").0.is_empty());
    assert!(bad.exists());
}

#[test]
fn saving_writes_only_what_is_new_and_makes_up_for_a_failure() {
    let d = tempfile::tempdir().unwrap();
    let (mut c, mut s) = open(d.path(), "a");
    fill(&mut c, 0..100);
    s.append(&c.take_changed()).unwrap();
    let first = size(d.path(), "a");
    fill(&mut c, 100..102);
    s.append(&c.take_changed()).unwrap();
    assert!(size(d.path(), "a") - first < first / 20);
    assert_eq!(names(d.path(), "a"), ["00000001.json", "00000002.json"]);
    s.append(&c.take_changed()).unwrap();
    assert_eq!(
        names(d.path(), "a").len(),
        2,
        "nothing new, nothing written"
    );
    // the folder is gone and a file in its place
    let (dir, aside) = (folder(d.path(), "a"), d.path().join("aside"));
    fs::rename(&dir, &aside).unwrap();
    fs::write(&dir, "x").unwrap();
    fill(&mut c, 102..104);
    let changed = c.take_changed();
    assert!(s.append(&changed).is_err());
    c.put_back(changed);
    fs::remove_file(&dir).unwrap();
    fs::rename(&aside, &dir).unwrap();
    fill(&mut c, 104..105);
    s.append(&c.take_changed()).unwrap();
    assert_eq!(known(&open(d.path(), "a").0, 105), (105, 105));
}

#[test]
fn a_part_ends_at_its_limits() {
    let d = tempfile::tempdir().unwrap();
    for (limits, parts) in [
        (
            Limits {
                part_entries: 10,
                ..Limits::default()
            },
            3,
        ),
        (
            Limits {
                part_bytes: 1,
                ..Limits::default()
            },
            25,
        ),
    ] {
        let (mut c, mut s) = open_with(d.path(), "a", limits);
        assert!(c.is_empty());
        fill(&mut c, 0..25);
        s.append(&c.take_changed()).unwrap();
        assert_eq!(names(d.path(), "a").len(), parts);
        assert_eq!(known(&open(d.path(), "a").0, 25), (25, 25));
        fs::remove_dir_all(d.path().join(DIR_NAME)).unwrap();
    }
}

/// Dying anywhere in the rewriting leaves old parts, some or all new ones – every mix holds
/// everything.
#[test]
fn every_moment_of_the_rewriting_holds_the_whole_state() {
    let d = tempfile::tempdir().unwrap();
    let limits = Limits {
        part_entries: 10,
        ..Limits::default()
    };
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    // hash first, pages later: half of the entries is out of date
    for n in 0..30 {
        c.update(&book(n), &key(n), |k| k.partial = Some([n as u8; 32]));
    }
    s.append(&c.take_changed()).unwrap();
    fill(&mut c, 0..30);
    s.append(&c.take_changed()).unwrap();
    let dir = folder(d.path(), "a");
    let read = || -> Vec<(String, Vec<u8>)> {
        files(&dir)
            .into_iter()
            .map(|f| (f.0, fs::read(f.1).unwrap()))
            .collect()
    };
    let old = read();
    assert_eq!(old.len(), 6);
    assert_eq!(finish(&mut c, &mut s, 30), CacheKept::All);
    let new = read();
    assert_eq!(new.len(), 3);
    assert!(new.iter().all(|n| old.iter().all(|o| o.0 < n.0)));
    let mut old = old;
    old.sort();
    let mut new = new;
    new.sort();
    for (keep_old, keep_new) in (0..=new.len())
        .map(|n| (old.len(), n))
        .chain((0..old.len()).map(|o| (o, new.len())))
    {
        fs::remove_dir_all(&dir).unwrap();
        fs::create_dir(&dir).unwrap();
        // the old ones go from the first to the last
        for (name, body) in old[old.len() - keep_old..].iter().chain(&new[..keep_new]) {
            fs::write(dir.join(name), body).unwrap();
        }
        let (c, _) = open_with(d.path(), "a", limits);
        assert_eq!(known(&c, 30), (30, 30), "{keep_old} old, {keep_new} new");
    }
}

#[test]
fn a_bad_part_costs_only_itself() {
    let d = tempfile::tempdir().unwrap();
    let limits = Limits {
        part_entries: 10,
        part_read: 20_000,
        ..Limits::default()
    };
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    fill(&mut c, 0..60);
    // in the order of the books
    let mut changed = c.take_changed();
    changed.sort_by(|a, b| a.0.cmp(&b.0));
    s.append(&changed).unwrap();
    let dir = folder(d.path(), "a");
    let part = |no: u32| dir.join(format!("{no:08}.json"));
    let whole = fs::read(part(1)).unwrap();
    assert!(whole.len() < 20_000);
    fs::write(part(1), &whole[..whole.len() / 2]).unwrap();
    fs::write(part(2), "{}").unwrap();
    fs::OpenOptions::new()
        .write(true)
        .open(part(3))
        .unwrap()
        .set_len(20_001)
        .unwrap();
    // of another category, of a newer version
    let text = fs::read_to_string(part(4)).unwrap();
    fs::write(
        part(4),
        text.replace(r#""category":"a""#, r#""category":"b""#),
    )
    .unwrap();
    let text = fs::read_to_string(part(5)).unwrap();
    fs::write(part(5), text.replace(r#""version":1"#, r#""version":2"#)).unwrap();
    fs::copy(part(6), dir.join("7.json")).unwrap();
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    assert_eq!(known(&c, 60), (10, 10));
    assert!(c.get(&book(50), &key(50)).is_some());
    for no in 1..=3 {
        assert!(!part(no).exists());
        assert!(dir.join(format!("{no:08}.json.bad")).exists());
    }
    // rewriting leaves what is not its own
    for n in 50..55 {
        c.update(&book(n), &key(99), |k| k.partial = Some([9; 32]));
    }
    assert_eq!(finish(&mut c, &mut s, 60), CacheKept::All);
    assert!(part(4).exists() && part(5).exists() && !part(6).exists());
    assert!(dir.join("7.json").exists());
}

#[test]
fn an_unreadable_part_is_left_alone_and_nothing_is_rewritten() {
    let d = tempfile::tempdir().unwrap();
    let (mut c, mut s) = open(d.path(), "a");
    fill(&mut c, 0..5);
    s.append(&c.take_changed()).unwrap();
    let (mut c, mut s) = open(d.path(), "a");
    s.unreadable = true;
    c.update(&book(0), &key(77), |k| k.partial = Some([7; 32]));
    assert_eq!(finish(&mut c, &mut s, 5), CacheKept::All);
    assert_eq!(names(d.path(), "a"), ["00000001.json", "00000002.json"]);
}

/// Two windows of the app search at the same time.
#[test]
fn two_writers_replace_and_remove_nothing_of_each_other() {
    let d = tempfile::tempdir().unwrap();
    let (mut a, mut sa) = open(d.path(), "a");
    let (mut b, mut sb) = open(d.path(), "a");
    fill(&mut a, 0..5);
    fill(&mut b, 5..10);
    b.update(&book(0), &key(0), |k| {
        k.fp = Some(CachedFp::Read(Outcome::Fp(fp())))
    });
    sa.append(&a.take_changed()).unwrap();
    sb.append(&b.take_changed()).unwrap();
    assert_eq!(names(d.path(), "a").len(), 2);
    // one of them rewrites: the parts of the other stay
    fill(&mut a, 0..5);
    a.update(&book(1), &key(55), |k| k.partial = Some([5; 32]));
    assert_eq!(finish(&mut a, &mut sa, 10), CacheKept::All);
    let (c, _) = open(d.path(), "a");
    let first = c.get(&book(0), &key(0)).unwrap();
    assert!(first.seq.is_some() && first.fp.is_some(), "put together");
    assert!(c.get(&book(1), &key(55)).is_some());
    assert_eq!(known(&c, 10), (9, 9));
}

#[test]
fn categories_and_books_that_are_gone_leave() {
    let d = tempfile::tempdir().unwrap();
    for id in ["a", "b"] {
        let (mut c, mut s) = open(d.path(), id);
        fill(&mut c, 0..5);
        finish(&mut c, &mut s, 5);
    }
    let (mut c, mut s) = open(d.path(), "a");
    let listed = [book(1), book(2)];
    s.finish(
        &mut c,
        &listed.iter().map(String::as_str).collect(),
        &all(&["a"]),
    );
    assert_eq!(open(d.path(), "a").0.len(), 2);
    assert!(!folder(d.path(), "b").exists());
}

#[cfg(unix)]
#[test]
fn nothing_is_removed_through_a_link() {
    let d = tempfile::tempdir().unwrap();
    let far = tempfile::tempdir().unwrap();
    let (mut c, mut s) = open(far.path(), "b");
    fill(&mut c, 0..5);
    finish(&mut c, &mut s, 5);
    let before = names(far.path(), "b");
    fs::create_dir(d.path().join(DIR_NAME)).unwrap();
    // `b` is gone, but its folder is a link
    std::os::unix::fs::symlink(folder(far.path(), "b"), folder(d.path(), "b")).unwrap();
    let (mut c, mut s) = open(d.path(), "a");
    fill(&mut c, 0..5);
    let paths: Vec<String> = (0..5).map(book).collect();
    let listed = paths.iter().map(String::as_str).collect();
    assert_eq!(s.finish(&mut c, &listed, &all(&["a"])), CacheKept::All);
    assert_eq!(names(far.path(), "b"), before);
    // the whole cache behind a link: used, never cleaned up
    let e = tempfile::tempdir().unwrap();
    std::os::unix::fs::symlink(far.path().join(DIR_NAME), e.path().join(DIR_NAME)).unwrap();
    let (mut c, mut s) = open(e.path(), "b");
    assert_eq!(c.len(), 5);
    fill(&mut c, 0..5);
    assert_eq!(finish(&mut c, &mut s, 5), CacheKept::All);
    assert!(names(far.path(), "b").len() > before.len());
}

#[test]
fn many_parts_are_made_one() {
    let d = tempfile::tempdir().unwrap();
    let limits = Limits {
        parts: 4,
        part_entries: 100,
        ..Limits::default()
    };
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    for n in 0..5 {
        fill(&mut c, n * 60..(n + 1) * 60);
        s.append(&c.take_changed()).unwrap();
    }
    assert_eq!(names(d.path(), "a").len(), 5);
    assert_eq!(finish(&mut c, &mut s, 300), CacheKept::All);
    assert_eq!(names(d.path(), "a").len(), 3);
    let (mut c, mut s) = open_with(d.path(), "a", limits);
    assert_eq!(known(&c, 300), (300, 300));
    // nothing new: nothing is written
    let before = names(d.path(), "a");
    assert_eq!(finish(&mut c, &mut s, 300), CacheKept::All);
    assert_eq!(names(d.path(), "a"), before);
}

#[test]
fn page_sequences_are_checked() {
    // what no search could have written is dropped
    let parse = |p: &str, w: u32| {
        seq_from_json(SeqJson::Seq {
            p: p.into(),
            w,
            h: 1,
        })
    };
    assert!(parse("0000000000000001", 1).is_some());
    for (p, w) in [
        ("", 1),
        ("!!", 1),
        ("000000000000001", 1),
        ("00000000000000zz", 1),
        ("+000000000000001", 1),
        ("äääääääääääääääääääää", 1),
        ("0000000000000001", 0),
    ] {
        assert_eq!(parse(p, w), None, "{p:?}");
    }
    assert_eq!(parse(&"-".repeat(MAX_PAGES + 1), 1), None);
    let timeout = SeqJson::None {
        none: "timeout".into(),
    };
    assert_eq!(seq_from_json(timeout), None, "belongs to the moment");
}

/// The file is input: values that cannot be right are dropped, the rest of the entry stays.
#[test]
fn forged_values_are_dropped() {
    let d = tempfile::tempdir().unwrap();
    let entry = |path: &str, rest: &str| {
        format!(
            r#"{{"path":"{path}","fileKey":[7,1],"size":3,"mtimeNs":1700000000000000000,"ctimeNs":5{rest}}}"#
        )
    };
    let good_hash = "ab".repeat(32);
    let entries = [
        entry("/short-hash", r#","partial":"abc""#),
        entry("/no-hex", &format!(r#","full":"{}""#, "zz".repeat(32))),
        entry("/ok", &format!(r#","partial":"{good_hash}""#)),
        entry(
            "/no-pages",
            r#","fp":{"pages":0,"w":1,"h":1,"hashes":[1],"c":"zip"}"#,
        ),
        entry(
            "/no-size",
            r#","fp":{"pages":9,"w":0,"h":1,"hashes":[1],"c":"zip"}"#,
        ),
        entry(
            "/no-hashes",
            r#","fp":{"pages":9,"w":1,"h":1,"hashes":[],"c":"zip"}"#,
        ),
        entry(
            "/five",
            r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2,3,4,5],"c":"zip"}"#,
        ),
        entry(
            "/more-than-pages",
            r#","fp":{"pages":2,"w":1,"h":1,"hashes":[1,2,3],"c":"zip"}"#,
        ),
        entry(
            "/flat-title",
            r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2],"flat":1,"c":"zip"}"#,
        ),
        entry(
            "/flat-beyond",
            r#","fp":{"pages":9,"w":1,"h":1,"hashes":[1,2],"flat":4,"c":"zip"}"#,
        ),
        entry("/unknown-code", r#","fp":{"none":"rm -rf"}"#),
        entry("/not-remembered", r#","fp":{"none":"timeout"}"#),
        entry("/flat-without-container", r#","fp":{"none":"flat"}"#),
        entry(
            "/good-fp",
            r#","fp":{"pages":9,"w":10,"h":15,"hashes":[1,2],"flat":2,"c":"rar"}"#,
        ),
        entry("/encrypted", r#","fp":{"none":"archive_encrypted"}"#),
    ];
    let text = format!(
        r#"{{"version":1,"category":"c","entries":[{}]}}"#,
        entries.join(",")
    );
    put(d.path(), "c", 1, &text);
    let c = open(d.path(), "c").0;
    let k = key(1);
    let known = |path: &str| c.get(path, &k).cloned().unwrap_or_default();
    assert_eq!(known("/short-hash"), Known::default());
    assert_eq!(known("/no-hex"), Known::default());
    assert_eq!(known("/ok").partial, Some([0xab; 32]));
    for dropped in [
        "/no-pages",
        "/no-size",
        "/no-hashes",
        "/five",
        "/more-than-pages",
        "/flat-title",
        "/flat-beyond",
        "/unknown-code",
        "/not-remembered",
        "/flat-without-container",
    ] {
        assert_eq!(known(dropped).fp, None, "{dropped}");
    }
    assert!(matches!(
        known("/good-fp").fp,
        Some(CachedFp::Read(Outcome::Fp(Fp { flat: 2, .. })))
    ));
    assert_eq!(
        known("/encrypted").fp,
        Some(CachedFp::Failed(FsErrorCode::ArchiveEncrypted))
    );
}

/// `cargo test --release --lib big_library -- --ignored --nocapture` (design 020 §2).
#[test]
#[ignore = "measurement: 200 000 books with 100 pages each, about 800 MiB on the disk"]
fn big_library() {
    let d = tempfile::tempdir().unwrap();
    let long = |n: u64| {
        CachedSeq::Read(PageSeq {
            pages: (0..100)
                .map(|i| Page::Hash((n * 100 + i).wrapping_mul(0x9e37_79b9_7f4a_7c15)))
                .collect(),
            width: 1988,
            height: 3056,
        })
    };
    let path =
        |n: u64| format!("/library/comics/Verlag/Serie mit langem Namen/Band {n:06} (Digital).cbz");
    let books = MAX_ENTRIES as u64;
    let paths: Vec<String> = (0..books).map(path).collect();
    let listed: HashSet<&str> = paths.iter().map(String::as_str).collect();
    for id in ["a", "b"] {
        let (mut c, mut s) = open(d.path(), id);
        for n in 0..books {
            c.update(&path(n), &key(n), |k| {
                k.partial = Some([n as u8; 32]);
                k.fp = Some(CachedFp::Read(Outcome::Fp(fp())));
                k.seq = Some(long(n));
            });
        }
        let t = std::time::Instant::now();
        assert_eq!(s.finish(&mut c, &listed, &all(&LIVE)), CacheKept::All);
        println!(
            "{id}: {} MiB written in {:?}",
            size(d.path(), id) >> 20,
            t.elapsed()
        );
        for n in 0..260 {
            c.update(&path(n), &key(n), |k| k.seq = Some(long(n + 1)));
        }
        let t = std::time::Instant::now();
        let changed = c.take_changed();
        s.append(&changed).unwrap();
        println!("{id}: 260 books added in {:?}", t.elapsed());
    }
    for id in ["a", "b"] {
        let t = std::time::Instant::now();
        let (c, _) = open(d.path(), id);
        println!("{id}: loaded in {:?}", t.elapsed());
        assert_eq!(c.len(), MAX_ENTRIES);
        assert!((0..books).all(|n| c.get(&path(n), &key(n)).unwrap().seq.is_some()));
    }
}
