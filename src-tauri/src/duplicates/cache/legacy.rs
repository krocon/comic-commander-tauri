//! The cache file of the versions up to 1.4.3: one `duplicates.json` for all categories, at most
//! 128 MiB. Read once and taken over ([`super::store::load`]).

use super::{EntryJson, MAX_ENTRIES, VERSION};
use crate::config_file;
use serde::Deserialize;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

pub const FILE_NAME: &str = "duplicates.json";
pub const MAX_BYTES: u64 = 128 << 20;

#[derive(Debug, Default, Deserialize)]
struct FileJson {
    version: u32,
    /// Category id → entries.
    #[serde(default)]
    categories: BTreeMap<String, Vec<EntryJson>>,
}

pub fn file(cache_dir: &Path) -> PathBuf {
    cache_dir.join(FILE_NAME)
}

/// `None`: there is none, or none that can be used (broken or too big: kept as `.bad`).
pub fn read(cache_dir: &Path) -> Option<BTreeMap<String, Vec<EntryJson>>> {
    let loaded = config_file::read_config(
        &file(cache_dir),
        MAX_BYTES,
        || None,
        |text| {
            serde_json::from_str::<FileJson>(text)
                .map(Some)
                .map_err(|e| e.to_string())
        },
    );
    let file = loaded.value.filter(|f| f.version == VERSION)?;
    let mut categories = file.categories;
    for entries in categories.values_mut() {
        entries.truncate(MAX_ENTRIES);
    }
    Some(categories)
}

pub fn remove(cache_dir: &Path) {
    let _ = std::fs::remove_file(file(cache_dir));
}
