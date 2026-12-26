//! User settings (`settings.json` in the app config directory, design 009 E3): language, colour
//! scheme, defaults of grid and reader, cache limits, sidecars, threads. The schema is shared
//! with the frontend (`settings-schema.json` here, a copy of
//! `src/app/core/settings/settings-schema.json` – a test keeps both alike). Rust is the
//! boundary: known keys keep only valid values, unknown keys (a newer version) are kept within
//! limits, values equal to the default are dropped. Problems are reported as codes – the
//! frontend translates them. Also the export/import of the settings as one file.
//!
//! Übernommen aus files-and-folders-tauri `src-tauri/src/settings.rs` (Design 015), gekürzt:
//! mit einem Text-Wert nur für Ordner (018), ohne die weiteren Teile des Bündels.
//! Keep in sync with `src/app/core/settings/settings.models.ts`.

use crate::error::{FsError, FsErrorCode};
use crate::fs_atomic::{keep_broken_file, write_atomic};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use std::fs;
use std::io::{self, Read};
use std::path::Path;
use std::sync::LazyLock;

pub const FILE_NAME: &str = "settings.json";
pub const VERSION: u32 = 1;
/// Unknown keys kept from a newer version.
pub const MAX_UNKNOWN_KEYS: usize = 200;
pub const MAX_KEY_LEN: usize = 100;
/// Size limit of one unknown value (serialised).
pub const MAX_UNKNOWN_VALUE_BYTES: usize = 4096;
/// Size limit of `settings.json` and of an export when reading.
pub const MAX_FILE_BYTES: u64 = 1024 * 1024;
pub const BUNDLE_FORMAT: &str = "comic-commander-settings";
pub const BUNDLE_VERSION: u32 = 1;
pub const BUNDLE_FILE_NAME: &str = "comic-commander-settings.json";

/// Settings an import never changes: they decide what happens in the folders of the user.
pub const BY_HAND: [&str; 2] = ["covers.writeSidecars", "duplicates.moveDir"];

const SCHEMA_JSON: &str = include_str!("settings-schema.json");

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", tag = "type")]
pub enum Spec {
    Bool {
        default: bool,
    },
    Enum {
        values: Vec<String>,
        default: String,
    },
    Int {
        min: i64,
        max: i64,
        default: i64,
    },
    /// A folder (absolute) or nothing: text without control characters.
    Path {
        default: String,
        #[serde(rename = "maxLength")]
        max_length: usize,
    },
    /// A remembered list: an array, bounded in items and bytes.
    Json {
        default: Value,
        #[serde(rename = "maxItems")]
        max_items: usize,
        #[serde(rename = "maxBytes")]
        max_bytes: usize,
    },
}

impl Spec {
    pub fn default_value(&self) -> Value {
        match self {
            Spec::Bool { default } => Value::Bool(*default),
            Spec::Enum { default, .. } => Value::String(default.clone()),
            Spec::Int { default, .. } => Value::from(*default),
            Spec::Path { default, .. } => Value::String(default.clone()),
            Spec::Json { default, .. } => default.clone(),
        }
    }

    pub fn accepts(&self, v: &Value) -> bool {
        match self {
            Spec::Bool { .. } => v.is_boolean(),
            Spec::Enum { values, .. } => v.as_str().is_some_and(|s| values.iter().any(|x| x == s)),
            Spec::Int { min, max, .. } => v.as_i64().is_some_and(|n| n >= *min && n <= *max),
            Spec::Path { max_length, .. } => v.as_str().is_some_and(|s| {
                s.encode_utf16().count() <= *max_length && !s.chars().any(char::is_control)
            }),
            Spec::Json {
                max_items,
                max_bytes,
                ..
            } => {
                v.as_array().is_some_and(|a| a.len() <= *max_items)
                    && serde_json::to_vec(v).is_ok_and(|b| b.len() <= *max_bytes)
            }
        }
    }
}

/// The settings schema (key → spec), parsed once.
pub static SCHEMA: LazyLock<BTreeMap<String, Spec>> = LazyLock::new(|| {
    serde_json::from_str(SCHEMA_JSON).expect("settings-schema.json is valid (tested)")
});

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsWarning {
    /// `broken` | `unreadable` | `newer_version` | `invalid_value` | `unknown_dropped`
    pub code: String,
    pub key: Option<String>,
    /// Only the file name – never a full user path (the frontend shows it).
    pub file: Option<String>,
}

impl SettingsWarning {
    pub(crate) fn new(code: &str, key: Option<&str>, file: Option<&Path>) -> Self {
        Self {
            code: code.into(),
            key: key.map(Into::into),
            file: file
                .and_then(Path::file_name)
                .map(|n| n.to_string_lossy().into_owned()),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoadedSettings {
    /// Only the values that differ from the defaults (plus unknown keys).
    pub settings: Map<String, Value>,
    pub warnings: Vec<SettingsWarning>,
    /// `false` = do not write the file (newer version, or a broken file stayed in place).
    pub persist: bool,
}

/// Keeps valid known values that differ from the default and bounded unknown keys.
pub fn sanitize(input: Map<String, Value>) -> (Map<String, Value>, Vec<SettingsWarning>) {
    let mut out = Map::new();
    let mut warnings = Vec::new();
    let mut unknown = 0usize;
    for (key, value) in input {
        match SCHEMA.get(&key) {
            Some(spec) if spec.accepts(&value) => {
                if value != spec.default_value() {
                    out.insert(key, value);
                }
            }
            Some(_) => warnings.push(SettingsWarning::new("invalid_value", Some(&key), None)),
            None => {
                let small = key.len() <= MAX_KEY_LEN
                    && !key.is_empty()
                    && !key.chars().any(char::is_control)
                    && serde_json::to_vec(&value).is_ok_and(|b| b.len() <= MAX_UNKNOWN_VALUE_BYTES);
                if small && unknown < MAX_UNKNOWN_KEYS {
                    unknown += 1;
                    out.insert(key, value);
                } else {
                    warnings.push(SettingsWarning::new("unknown_dropped", None, None));
                }
            }
        }
    }
    (out, warnings)
}

#[derive(Debug, Serialize, Deserialize)]
struct SettingsFile {
    version: u32,
    #[serde(default)]
    settings: Map<String, Value>,
}

fn parse(text: &str) -> Option<(u32, Map<String, Value>)> {
    match serde_json::from_str::<SettingsFile>(text) {
        Ok(f) if f.version >= 1 => Some((f.version, f.settings)),
        _ => None,
    }
}

fn nothing(warnings: Vec<SettingsWarning>, persist: bool) -> LoadedSettings {
    LoadedSettings {
        settings: Map::new(),
        warnings,
        persist,
    }
}

/// Loads `settings.json`. Missing → defaults; broken → defaults + warning, the file is kept as
/// `settings.json.bad`; newer version → its known values, not written.
pub fn load(file: &Path) -> LoadedSettings {
    let read = fs::File::open(file).and_then(|f| {
        let mut text = String::new();
        f.take(MAX_FILE_BYTES + 1).read_to_string(&mut text)?;
        Ok(text)
    });
    let text = match read {
        Ok(t) => t,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return nothing(Vec::new(), true),
        // unreadable (rights): leave it alone, do not overwrite it
        Err(e) if e.kind() != io::ErrorKind::InvalidData => {
            return nothing(
                vec![SettingsWarning::new("unreadable", None, Some(file))],
                false,
            );
        }
        // not UTF-8: broken
        Err(_) => String::new(),
    };
    let parsed = if text.len() as u64 > MAX_FILE_BYTES {
        None
    } else {
        parse(&text)
    };
    match parsed {
        Some((version, raw)) => {
            let newer = version > VERSION;
            let (settings, mut warnings) = sanitize(raw);
            if newer {
                warnings.insert(0, SettingsWarning::new("newer_version", None, Some(file)));
            }
            LoadedSettings {
                settings,
                warnings,
                persist: !newer,
            }
        }
        None => match keep_broken_file(file) {
            Some(bad) => nothing(vec![SettingsWarning::new("broken", None, Some(&bad))], true),
            None => nothing(vec![SettingsWarning::new("broken", None, None)], false),
        },
    }
}

/// Sanitises and writes atomically; returns what is stored now and the warnings of the
/// sanitising.
pub fn save(
    file: &Path,
    settings: Map<String, Value>,
) -> io::Result<(Map<String, Value>, Vec<SettingsWarning>)> {
    let (settings, warnings) = sanitize(settings);
    let data = SettingsFile {
        version: VERSION,
        settings: settings.clone(),
    };
    let json = serde_json::to_vec_pretty(&data).map_err(io::Error::other)?;
    write_atomic(file, &json)?;
    Ok((settings, warnings))
}

// ---- what Rust itself reads ----

/// The settings the backend acts on, defaults filled in.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Effective {
    pub cover_cache_limit: u64,
    pub page_cache_limit: u64,
    pub read_sidecars: bool,
    pub write_sidecars: bool,
    /// 0 = as many as fit the machine.
    pub thumbs_threads: usize,
}

fn value_of<'a>(settings: &'a Map<String, Value>, key: &str) -> std::borrow::Cow<'a, Value> {
    use std::borrow::Cow;
    match (settings.get(key), SCHEMA.get(key)) {
        (Some(v), Some(spec)) if spec.accepts(v) => Cow::Borrowed(v),
        (_, Some(spec)) => Cow::Owned(spec.default_value()),
        (_, None) => Cow::Owned(Value::Null),
    }
}

pub fn effective(settings: &Map<String, Value>) -> Effective {
    let int = |key: &str| value_of(settings, key).as_u64().unwrap_or(0);
    let flag = |key: &str| value_of(settings, key).as_bool().unwrap_or(false);
    Effective {
        cover_cache_limit: int("covers.cacheLimitMb") << 20,
        page_cache_limit: int("reader.cacheLimitMb") << 20,
        read_sidecars: flag("covers.readSidecars"),
        write_sidecars: flag("covers.writeSidecars"),
        thumbs_threads: int("thumbs.threads") as usize,
    }
}

impl Default for Effective {
    fn default() -> Self {
        effective(&Map::new())
    }
}

/// The folder duplicates are moved to (design 018 E7); `None` = not set.
pub fn duplicates_move_dir(settings: &Map<String, Value>) -> Option<std::path::PathBuf> {
    value_of(settings, "duplicates.moveDir")
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .map(std::path::PathBuf::from)
}

// ---- export / import ----

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportReport {
    /// Settings taken over (those that differ from the defaults).
    pub imported: usize,
    pub warnings: Vec<SettingsWarning>,
}

fn invalid(message: &str) -> FsError {
    FsError::new(FsErrorCode::InvalidSettings, message, None)
}

/// The export: the stored settings with a format marker.
pub fn bundle(settings: &Map<String, Value>) -> Value {
    let mut out = Map::new();
    out.insert("format".into(), BUNDLE_FORMAT.into());
    out.insert("version".into(), BUNDLE_VERSION.into());
    out.insert("settings".into(), Value::Object(settings.clone()));
    Value::Object(out)
}

pub fn bundle_text(settings: &Map<String, Value>) -> String {
    serde_json::to_string_pretty(&bundle(settings)).unwrap_or_default()
}

/// The settings of an export (hostile input: size, format, version) – not yet sanitised.
pub fn parse_bundle(text: &str) -> Result<Map<String, Value>, FsError> {
    if text.len() as u64 > MAX_FILE_BYTES {
        return Err(invalid("the file is too large"));
    }
    let value: Value = serde_json::from_str(text).map_err(|_| invalid("the file is no JSON"))?;
    let Value::Object(mut map) = value else {
        return Err(invalid("the file is no settings export"));
    };
    if map.get("format").and_then(Value::as_str) != Some(BUNDLE_FORMAT) {
        return Err(invalid("the file is no settings export"));
    }
    match map.get("version").and_then(Value::as_u64) {
        Some(v) if v >= 1 && v <= BUNDLE_VERSION as u64 => {}
        _ => return Err(invalid("the export has an unknown version")),
    }
    match map.remove("settings") {
        Some(Value::Object(settings)) => Ok(settings),
        _ => Err(invalid("the export holds no settings")),
    }
}

/// Reads an export from a file (bounded).
pub fn read_bundle(file: &Path) -> Result<Map<String, Value>, FsError> {
    let mut text = String::new();
    fs::File::open(file)
        .and_then(|f| f.take(MAX_FILE_BYTES + 1).read_to_string(&mut text))
        .map_err(|e| {
            if e.kind() == io::ErrorKind::InvalidData {
                invalid("the file is no text")
            } else {
                FsError::from_io(&e, file)
            }
        })?;
    parse_bundle(&text)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn map(v: Value) -> Map<String, Value> {
        v.as_object().unwrap().clone()
    }

    #[test]
    fn the_schema_is_valid_and_every_default_is_accepted() {
        assert!(SCHEMA.len() >= 15);
        for (key, spec) in SCHEMA.iter() {
            assert!(spec.accepts(&spec.default_value()), "{key}");
        }
    }

    #[test]
    fn the_schema_is_the_one_of_the_frontend() {
        // the Docker build of the server sees only `src-tauri` – hence the copy (design 009 E3)
        let frontend = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../src/app/core/settings/settings-schema.json");
        let Ok(text) = fs::read_to_string(frontend) else {
            return; // built outside the repository
        };
        let a: Value = serde_json::from_str(&text).unwrap();
        let b: Value = serde_json::from_str(SCHEMA_JSON).unwrap();
        assert_eq!(
            a, b,
            "copy src/app/core/settings/settings-schema.json to src-tauri/src/"
        );
    }

    #[test]
    fn sanitize_keeps_valid_values_and_drops_defaults_and_nonsense() {
        let (out, warnings) = sanitize(map(json!({
            "general.language": "de",
            "appearance.theme": "dark",          // the default
            "covers.cacheLimitMb": 4096,
            "reader.preload": 99,                 // out of range
            "thumbs.auto": "yes",                 // wrong type
            "future.key": { "a": 1 },             // a newer version
        })));
        assert_eq!(
            Value::Object(out),
            json!({ "general.language": "de", "covers.cacheLimitMb": 4096, "future.key": { "a": 1 } })
        );
        let codes: Vec<_> = warnings
            .iter()
            .map(|w| (w.code.as_str(), w.key.as_deref()))
            .collect();
        assert_eq!(
            codes,
            vec![
                ("invalid_value", Some("reader.preload")),
                ("invalid_value", Some("thumbs.auto"))
            ]
        );
    }

    #[test]
    fn unknown_keys_are_bounded_in_number_and_size() {
        let mut input = Map::new();
        for i in 0..(MAX_UNKNOWN_KEYS + 5) {
            input.insert(format!("x.{i:04}"), json!(i));
        }
        input.insert("big".into(), json!("x".repeat(MAX_UNKNOWN_VALUE_BYTES + 1)));
        input.insert("k".repeat(MAX_KEY_LEN + 1), json!(1));
        input.insert("ctl\u{7}".into(), json!(1));
        let (out, warnings) = sanitize(input);
        assert_eq!(out.len(), MAX_UNKNOWN_KEYS);
        assert_eq!(warnings.len(), 5 + 3);
        assert!(
            warnings
                .iter()
                .all(|w| w.code == "unknown_dropped" && w.key.is_none())
        );
    }

    #[test]
    fn a_missing_file_gives_the_defaults() {
        let d = tempfile::tempdir().unwrap();
        let loaded = load(&d.path().join(FILE_NAME));
        assert!(loaded.settings.is_empty() && loaded.warnings.is_empty() && loaded.persist);
        assert_eq!(effective(&loaded.settings).cover_cache_limit, 2 << 30);
        assert_eq!(effective(&loaded.settings).page_cache_limit, 1 << 30);
        assert!(effective(&loaded.settings).read_sidecars);
        assert!(!effective(&loaded.settings).write_sidecars);
        assert_eq!(effective(&loaded.settings).thumbs_threads, 0);
    }

    #[test]
    fn save_and_load_round_trip_with_umlauts_in_the_path() {
        let d = tempfile::tempdir().unwrap();
        let file = d.path().join("Größe 🦸").join(FILE_NAME);
        let (stored, warnings) = save(
            &file,
            map(json!({ "general.language": "de", "thumbs.threads": 3, "grid.titles": false })),
        )
        .unwrap();
        assert!(warnings.is_empty());
        assert_eq!(
            Value::Object(stored.clone()),
            json!({ "general.language": "de", "thumbs.threads": 3 })
        );
        let loaded = load(&file);
        assert_eq!(loaded.settings, stored);
        assert!(loaded.persist);
        assert_eq!(effective(&loaded.settings).thumbs_threads, 3);
    }

    #[test]
    fn a_broken_file_is_set_aside() {
        let d = tempfile::tempdir().unwrap();
        let file = d.path().join(FILE_NAME);
        for broken in [
            "{ not json",
            "[]",
            r#"{"version":0,"settings":{}}"#,
            "\u{0}",
        ] {
            fs::write(&file, broken).unwrap();
            let loaded = load(&file);
            assert!(loaded.settings.is_empty());
            assert_eq!(loaded.warnings[0].code, "broken");
            assert_eq!(
                loaded.warnings[0].file.as_deref(),
                Some("settings.json.bad")
            );
            assert!(loaded.persist);
            assert!(!file.exists());
            assert_eq!(
                fs::read_to_string(d.path().join("settings.json.bad")).unwrap(),
                broken
            );
        }
        // not UTF-8
        fs::write(&file, [0xff, 0xfe, 0x00]).unwrap();
        assert_eq!(load(&file).warnings[0].code, "broken");
        // too large
        fs::write(&file, vec![b' '; MAX_FILE_BYTES as usize + 1]).unwrap();
        assert_eq!(load(&file).warnings[0].code, "broken");
    }

    #[test]
    fn a_newer_version_is_read_but_not_written() {
        let d = tempfile::tempdir().unwrap();
        let file = d.path().join(FILE_NAME);
        fs::write(
            &file,
            r#"{"version":7,"settings":{"general.language":"de","new.thing":true}}"#,
        )
        .unwrap();
        let loaded = load(&file);
        assert_eq!(loaded.settings["general.language"], "de");
        assert_eq!(loaded.settings["new.thing"], true);
        assert_eq!(loaded.warnings[0].code, "newer_version");
        assert!(!loaded.persist);
    }

    #[test]
    fn export_and_import_round_trip() {
        let settings = map(json!({ "general.language": "de", "covers.cacheLimitMb": 512 }));
        let text = bundle_text(&settings);
        assert!(text.contains(BUNDLE_FORMAT));
        assert_eq!(parse_bundle(&text).unwrap(), settings);
    }

    #[test]
    fn hostile_exports_are_refused() {
        let code = |text: &str| parse_bundle(text).unwrap_err().code;
        for text in [
            "",
            "[]",
            "{}",
            r#"{"format":"something-else","version":1,"settings":{}}"#,
            r#"{"format":"comic-commander-settings","version":2,"settings":{}}"#,
            r#"{"format":"comic-commander-settings","version":1,"settings":[]}"#,
            r#"{"format":"comic-commander-settings","version":1}"#,
        ] {
            assert_eq!(code(text), FsErrorCode::InvalidSettings, "{text}");
        }
        let big = format!(
            r#"{{"format":"comic-commander-settings","version":1,"settings":{{"a":"{}"}}}}"#,
            "x".repeat(MAX_FILE_BYTES as usize)
        );
        assert_eq!(code(&big), FsErrorCode::InvalidSettings);
        // a deeply nested value must not take the stack down
        let deep = format!(
            r#"{{"format":"comic-commander-settings","version":1,"settings":{{"a":{}{}}}}}"#,
            "[".repeat(5000),
            "]".repeat(5000)
        );
        assert_eq!(code(&deep), FsErrorCode::InvalidSettings);
    }

    #[test]
    fn reading_an_export_from_a_file() {
        let d = tempfile::tempdir().unwrap();
        let file = d.path().join("Einstellungen ü.json");
        fs::write(&file, bundle_text(&map(json!({ "reader.rtl": true })))).unwrap();
        assert_eq!(read_bundle(&file).unwrap()["reader.rtl"], true);
        assert_eq!(
            read_bundle(&d.path().join("missing.json"))
                .unwrap_err()
                .code,
            FsErrorCode::NotFound
        );
        fs::write(&file, [0xff, 0xfe]).unwrap();
        assert_eq!(
            read_bundle(&file).unwrap_err().code,
            FsErrorCode::InvalidSettings
        );
    }
}
