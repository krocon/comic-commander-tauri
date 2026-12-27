//! Tests of the clean-up script: what it says, and – under Unix – what it does when `sh` runs it.

use super::*;

fn book(path: &str, size: u64) -> Book {
    Book {
        path: path.into(),
        size,
    }
}

fn copy(path: &str, rel: &str, size: u64, identical: bool) -> Copy {
    Copy {
        book: book(path, size),
        rel: rel.into(),
        identical,
        twin: None,
        covers: Vec::new(),
    }
}

fn moving(target: &str) -> Options {
    Options {
        action: Action::Move,
        target: target.into(),
        replace: None,
    }
}

fn replaced(target: &str, from: &str, to: &str) -> Options {
    Options {
        replace: Some(Replace {
            from: from.into(),
            to: to.into(),
        }),
        ..moving(target)
    }
}

fn script(groups: &[Group], options: &Options) -> Script {
    build(groups, options, "Comics ä", "2026-12-26 19:05 UTC", false).unwrap()
}

#[test]
fn quoting() {
    for (name, quoted) in [
        ("a b", "'a b'"),
        ("it's", r"'it'\''s'"),
        ("$(rm -rf /)", "'$(rm -rf /)'"),
        ("`x`;\"y\" \\ *", "'`x`;\"y\" \\ *'"),
        ("''", r"''\'''\'''"),
        ("", "''"),
    ] {
        assert_eq!(quote(name), quoted);
    }
    for bad in [
        "a\nb",
        "a\rb",
        "\u{1b}[2J",
        "a\0",
        "x\u{202e}y",
        "\u{85}",
        "a\u{2028}",
    ] {
        assert!(!speakable(bad), "{bad:?}");
    }
    assert!(speakable("Ünïcode 🦸 – e\u{301}"));
}

#[test]
fn the_header_says_what_it_is_and_lists_what_was_left_out() {
    let groups = [Group {
        keep: book("/c/a.cbz", 5),
        copies: vec![
            copy("/c/b.cbz", "b.cbz", 5, true),
            copy("/c/x\nrm -rf ~\n.cbz", "x\nrm -rf ~\n.cbz", 5, true),
        ],
    }];
    let s = build(&groups, &moving("/dup/"), "A\nrm -rf /", "now", false).unwrap();
    assert!(s.text.starts_with("#!/bin/sh\n"));
    assert!(s.text.contains("# Category: A\\nrm -rf /\n"));
    assert!(s.text.contains("# Copies:   1 in 1 groups, 5 bytes\n"));
    assert!(s.text.contains("#   /c/x\\nrm -rf ~\\n.cbz\n"));
    assert!(s.text.contains("\ntarget='/dup'\n"), "no / at its end");
    assert!(
        s.text
            .contains("copy same '/c/a.cbz' 5 '/c/b.cbz' 5 'b.cbz'\n")
    );
    assert!(!s.text.contains("\nrm "), "nothing is deleted");
    assert_eq!((s.copies, s.bytes, s.skipped), (1, 5, 1));
    assert_eq!(s.size, s.text.len());
    assert!(!s.text.contains('\r'));
    // the book that stays has such a name: the whole group is left out
    let groups = [Group {
        keep: book("/c/a\n.cbz", 5),
        copies: vec![copy("/c/b.cbz", "b.cbz", 5, true)],
    }];
    assert_eq!(script(&groups, &moving("/dup")).copies, 0);
}

#[test]
fn the_beginning_of_the_paths_is_replaced_by_whole_folders() {
    let mut second = copy("/comics2/c.cbz", "c.cbz", 7, false);
    second.covers.push(Cover {
        path: "/comics/c.jpg".into(),
        rel: "c.jpg".into(),
        others: vec!["/comics/c.pdf".into()],
    });
    let groups = [Group {
        keep: book("/comics/a.cbz", 5),
        copies: vec![copy("/comics/b.cbz", "b.cbz", 5, true), second],
    }];
    let s = script(
        &groups,
        &replaced("/mnt/user/dup", "/comics/", "/mnt/user/Comics"),
    );
    assert!(
        s.text
            .contains("copy same '/mnt/user/Comics/a.cbz' 5 '/mnt/user/Comics/b.cbz' 5 'b.cbz'\n")
    );
    assert!(s.text.contains("copy other '/mnt/user/Comics/a.cbz' 5 '/comics2/c.cbz' 7 'c.cbz' &&\n  cover '/mnt/user/Comics/c.jpg' 'c.jpg' '/mnt/user/Comics/c.pdf'\n"));
    assert_eq!(s.unmatched, 1, "/comics2 is another folder");
}

#[test]
fn a_preview_has_the_first_steps_and_the_numbers_of_the_whole() {
    let groups = [Group {
        keep: book("/c/a.cbz", 5),
        copies: (0..10)
            .map(|i| copy(&format!("/c/{i}.cbz"), &format!("{i}.cbz"), 5, true))
            .collect(),
    }];
    let options = moving("/dup");
    let whole = script(&groups, &options);
    let p = build(&groups, &options, "x", "2026-12-26 19:05 UTC", true).unwrap();
    assert_eq!(p.text.lines().count(), 3);
    assert!(p.text.starts_with("copy same '/c/a.cbz' 5 '/c/0.cbz'"));
    assert_eq!(p.copies, whole.copies);
    let few = build(&groups[..0], &options, "x", "now", true).unwrap();
    assert_eq!((few.text.as_str(), few.copies), ("", 0));
}

#[test]
fn targets_and_beginnings_that_make_no_sense_are_refused() {
    let code = |o: &Options| build(&[], o, "x", "now", false).unwrap_err().code;
    for bad in ["", "/", "dup", "-rf", "/a/../b", "/a\nb", "~/dup"] {
        assert_eq!(code(&moving(bad)), FsErrorCode::InvalidExport, "{bad:?}");
    }
    assert_eq!(
        code(&replaced("/dup", "/comics", "comics")),
        FsErrorCode::InvalidExport
    );
    assert!(build(&[], &moving("Z:/dup"), "x", "now", false).is_ok());
    // deleting needs no target
    let delete = Options {
        action: Action::Delete,
        target: String::new(),
        replace: None,
    };
    let s = build(&[], &delete, "x", "now", false).unwrap();
    assert!(s.text.contains("DELETES") && !s.text.contains("target="));
}

#[test]
fn the_contract_with_the_frontend() {
    let o: Options = serde_json::from_value(serde_json::json!({
        "action": "move", "target": "/dup", "replace": { "from": "/a", "to": "/b" }
    }))
    .unwrap();
    assert_eq!(o, replaced("/dup", "/a", "/b"));
    let o: Options = serde_json::from_value(serde_json::json!({ "action": "delete" })).unwrap();
    assert_eq!((o.action, o.replace), (Action::Delete, None));
    let s = Script {
        text: "x".into(),
        copies: 1,
        bytes: 2,
        skipped: 3,
        unmatched: 4,
        size: 5,
    };
    assert_eq!(
        serde_json::to_value(s).unwrap(),
        serde_json::json!({ "text": "x", "copies": 1, "bytes": 2, "skipped": 3, "unmatched": 4, "size": 5 })
    );
}

/// The script, run for real.
#[cfg(unix)]
mod run {
    use super::*;
    use std::fs;
    use std::path::{Path, PathBuf};
    use std::process::Command;

    struct Place {
        _tmp: tempfile::TempDir,
        base: PathBuf,
        lib: PathBuf,
    }

    /// `base` itself has a name that would hurt an unquoted path.
    fn place() -> Place {
        let tmp = tempfile::tempdir().unwrap();
        let base = fs::canonicalize(tmp.path()).unwrap().join("it's $HOME; ä");
        let lib = base.join("lib");
        fs::create_dir_all(&lib).unwrap();
        Place {
            _tmp: tmp,
            base,
            lib,
        }
    }

    impl Place {
        fn file(&self, rel: &str, data: &str) -> PathBuf {
            let path = self.lib.join(rel);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(&path, data).unwrap();
            path
        }

        fn book(&self, rel: &str) -> Book {
            let path = self.lib.join(rel);
            Book {
                size: fs::metadata(&path).unwrap().len(),
                path: path.to_str().unwrap().to_owned(),
            }
        }

        fn copy(&self, rel: &str, identical: bool) -> Copy {
            Copy {
                book: self.book(rel),
                rel: rel.into(),
                identical,
                twin: None,
                covers: Vec::new(),
            }
        }

        fn dup(&self) -> PathBuf {
            self.base.join("dup 'x'")
        }

        fn options(&self) -> Options {
            moving(self.dup().to_str().unwrap())
        }

        fn run(&self, text: &str) -> (bool, String) {
            let file = self.base.join("s.sh");
            fs::write(&file, text).unwrap();
            let out = Command::new("sh")
                .arg(&file)
                .current_dir(&self.base)
                .output()
                .unwrap();
            assert_eq!(String::from_utf8_lossy(&out.stderr), "", "{text}");
            (
                out.status.success(),
                String::from_utf8_lossy(&out.stdout).into_owned(),
            )
        }
    }

    fn read(p: &Path) -> String {
        fs::read_to_string(p).unwrap()
    }

    #[test]
    fn hostile_names_move_and_nothing_else_happens() {
        let p = place();
        let names = [
            "it's.cbz",
            "a \"b\".cbz",
            "$(touch hacked).cbz",
            "`touch hacked`.cbz",
            "x; touch hacked;.cbz",
            "-rf.cbz",
            "-n/-exec.cbz",
            " leading and trailing .cbz ",
            "* ? [a].cbz",
            "back\\slash \\n.cbz",
            "Größe NFC 🦸.cbz",
            "Gro\u{308}ße NFD.cbz",
            "%s%n.cbz",
            "#comment & | > <.cbz",
            "~/x.cbz",
        ];
        p.file("keep's.cbz", "content");
        let bystander = p.file("bystander.cbz", "content");
        for n in names {
            p.file(n, "content");
        }
        let groups = [Group {
            keep: p.book("keep's.cbz"),
            copies: names.iter().map(|n| p.copy(n, true)).collect(),
        }];
        let s = script(&groups, &p.options());
        let (ok, out) = p.run(&s.text);
        assert!(ok, "{out}");
        assert!(
            out.ends_with(&format!("{} copies moved, 0 left\n", names.len())),
            "{out}"
        );
        for n in names {
            assert!(!p.lib.join(n).exists(), "{n}");
            assert_eq!(read(&p.dup().join(n)), "content", "{n}");
        }
        assert!(p.lib.join("keep's.cbz").is_file() && bystander.is_file());
        assert!(!p.base.join("hacked").exists() && !p.lib.join("hacked").exists());
        // scans leave the folder out
        assert_eq!(read(&p.dup().join(MARKER)), MARKER_TEXT);
        // a second run finds nothing to do
        let (ok, out) = p.run(&s.text);
        assert!(ok);
        assert!(
            out.ends_with(&format!("0 copies moved, {} left\n", names.len())),
            "{out}"
        );
    }

    /// `mv` would copy and delete between two drives: the script leaves the copy (review 018 M4).
    #[test]
    fn a_target_on_another_drive_moves_nothing() {
        let p = place();
        p.file("keep.cbz", "content");
        let copy = p.file("copy.cbz", "content");
        let groups = [Group {
            keep: p.book("keep.cbz"),
            copies: vec![p.copy("copy.cbz", true)],
        }];
        let s = script(&groups, &p.options());
        // a `df` that sees another drive below the target
        let fake = "df() { case $2 in *\"dup 'x'\"*) m='/Volumes/My Disk' ;; *) m=/ ;; esac\n\
                    printf 'Filesystem 512-blocks Used Available Capacity Mounted on\\n/dev/x 1 1 1 1%% %s\\n' \"$m\"; }\n";
        let (ok, out) = p.run(&format!("{fake}{}", s.text));
        assert!(ok, "{out}");
        assert!(out.contains("another drive"), "{out}");
        assert!(out.ends_with("0 copies moved, 1 left\n"), "{out}");
        assert!(copy.is_file() && !p.dup().join("copy.cbz").exists());
        let (_, out) = p.run(&s.text);
        assert!(out.ends_with("1 copies moved, 0 left\n"), "{out}");
    }

    #[test]
    fn what_changed_since_the_search_stays() {
        let p = place();
        for (n, data) in [
            ("a/keep.cbz", "content"),
            ("a/larger.cbz", "content"),
            ("a/other bytes.cbz", "content"),
            ("a/scan.cbz", "another scan"),
            ("a/taken.cbz", "content"),
            ("b/keep.cbz", "content"),
            ("b/copy.cbz", "content"),
            ("c/keep.cbz", "content"),
        ] {
            p.file(n, data);
        }
        fs::hard_link(p.lib.join("c/keep.cbz"), p.lib.join("c/link.cbz")).unwrap();
        let groups = [
            Group {
                keep: p.book("a/keep.cbz"),
                copies: vec![
                    p.copy("a/larger.cbz", true),
                    p.copy("a/other bytes.cbz", true),
                    p.copy("a/scan.cbz", false),
                    p.copy("a/taken.cbz", true),
                ],
            },
            Group {
                keep: p.book("b/keep.cbz"),
                copies: vec![p.copy("b/copy.cbz", true)],
            },
            Group {
                keep: p.book("c/keep.cbz"),
                copies: vec![p.copy("c/link.cbz", true)],
            },
        ];
        let s = script(&groups, &p.options());
        p.file("a/larger.cbz", "content and more");
        p.file("a/other bytes.cbz", "CONTENT");
        fs::remove_file(p.lib.join("b/keep.cbz")).unwrap();
        fs::create_dir_all(p.dup().join("a")).unwrap();
        fs::write(p.dup().join(MARKER), "").unwrap();
        fs::write(p.dup().join("a/taken.cbz"), "older").unwrap();
        let (ok, out) = p.run(&s.text);
        assert!(ok, "{out}");
        assert!(out.ends_with("1 copies moved, 5 left\n"), "{out}");
        assert_eq!(read(&p.dup().join("a/scan.cbz")), "another scan");
        assert_eq!(read(&p.dup().join("a/taken.cbz")), "older", "not replaced");
        for stays in [
            "a/keep.cbz",
            "a/larger.cbz",
            "a/other bytes.cbz",
            "a/taken.cbz",
            "b/copy.cbz",
            "c/keep.cbz",
            "c/link.cbz",
        ] {
            assert!(p.lib.join(stays).is_file(), "{stays}");
        }
    }

    /// The search reads one of several books with the same size, beginning and end.
    #[test]
    fn a_copy_judged_by_its_twin_goes_only_with_the_same_bytes() {
        let p = place();
        for (n, data) in [
            ("keep.cbz", "another scan"),
            ("it's read.cbz", "abcdef"),
            ("same.cbz", "abcdef"),
            ("damaged.cbz", "ab__ef"),
        ] {
            p.file(n, data);
        }
        let judged = |rel: &str| Copy {
            twin: Some(p.book("it's read.cbz")),
            ..p.copy(rel, false)
        };
        let groups = [Group {
            keep: p.book("keep.cbz"),
            // the twin first: it must still be there for the others
            copies: vec![
                p.copy("it's read.cbz", false),
                judged("same.cbz"),
                judged("damaged.cbz"),
            ],
        }];
        let (ok, out) = p.run(&script(&groups, &p.options()).text);
        assert!(ok, "{out}");
        assert!(out.ends_with("2 copies moved, 1 left\n"), "{out}");
        assert!(out.contains("differ from the book the search compared"));
        assert_eq!(read(&p.lib.join("damaged.cbz")), "ab__ef");
        assert!(p.dup().join("same.cbz").is_file() && p.dup().join("it's read.cbz").is_file());
    }

    #[test]
    fn covers_go_with_the_last_book_that_uses_them() {
        let p = place();
        for n in ["keep.cbz", "B.cbz", "B.pdf", "C.cbz", "C.cbr"] {
            p.file(n, "content");
        }
        for n in ["B.jpg", "C.jpg", ".Panels/thumbnails/B.jpg"] {
            p.file(n, "image");
        }
        let at = |n: &str| p.lib.join(n).to_str().unwrap().to_owned();
        let cover = |n: &str, others: &[&str]| Cover {
            path: at(n),
            rel: n.into(),
            others: others.iter().map(|o| at(o)).collect(),
        };
        let with = |n: &str, covers: Vec<Cover>| Copy {
            covers,
            ..p.copy(n, true)
        };
        let groups = [Group {
            keep: p.book("keep.cbz"),
            copies: vec![
                with(
                    "B.cbz",
                    vec![
                        cover("B.jpg", &["B.pdf"]),
                        cover(".Panels/thumbnails/B.jpg", &["B.pdf"]),
                    ],
                ),
                with(
                    "B.pdf",
                    vec![
                        cover("B.jpg", &["B.cbz"]),
                        cover(".Panels/thumbnails/B.jpg", &["B.cbz"]),
                    ],
                ),
                // C.cbr stays, and its image with it
                with("C.cbz", vec![cover("C.jpg", &["C.cbr"])]),
            ],
        }];
        let (ok, out) = p.run(&script(&groups, &p.options()).text);
        assert!(ok);
        assert_eq!(out, "3 copies moved, 0 left\n");
        assert_eq!(read(&p.dup().join("B.jpg")), "image");
        assert_eq!(read(&p.dup().join(".Panels/thumbnails/B.jpg")), "image");
        assert!(p.lib.join("C.jpg").is_file() && !p.dup().join("C.jpg").exists());
    }

    #[test]
    fn a_folder_with_something_in_it_is_refused() {
        let p = place();
        p.file("keep.cbz", "content");
        p.file("copy.cbz", "content");
        let groups = [Group {
            keep: p.book("keep.cbz"),
            copies: vec![p.copy("copy.cbz", true)],
        }];
        // the library itself: a marker there would hide every book
        let s = script(&groups, &moving(p.lib.to_str().unwrap()));
        let file = p.base.join("s.sh");
        fs::write(&file, &s.text).unwrap();
        let out = Command::new("sh").arg(&file).output().unwrap();
        assert!(!out.status.success());
        assert!(String::from_utf8_lossy(&out.stderr).contains("is not empty"));
        assert!(p.lib.join("copy.cbz").is_file() && !p.lib.join(MARKER).exists());
    }

    #[test]
    fn deleting_only_when_it_was_chosen() {
        let p = place();
        for n in ["keep.cbz", "copy.cbz", "changed.cbz"] {
            p.file(n, "content");
        }
        p.file("copy.jpg", "image");
        let mut copy = p.copy("copy.cbz", true);
        copy.covers.push(Cover {
            path: p.lib.join("copy.jpg").to_str().unwrap().into(),
            rel: "copy.jpg".into(),
            others: Vec::new(),
        });
        let groups = [Group {
            keep: p.book("keep.cbz"),
            copies: vec![copy, p.copy("changed.cbz", true)],
        }];
        let s = script(
            &groups,
            &Options {
                action: Action::Delete,
                target: String::new(),
                replace: None,
            },
        );
        p.file("changed.cbz", "CONTENT");
        let (ok, out) = p.run(&s.text);
        assert!(ok);
        assert!(out.ends_with("1 copies deleted, 1 left\n"), "{out}");
        assert!(!p.lib.join("copy.cbz").exists() && !p.lib.join("copy.jpg").exists());
        assert!(p.lib.join("keep.cbz").is_file() && p.lib.join("changed.cbz").is_file());
    }
}
