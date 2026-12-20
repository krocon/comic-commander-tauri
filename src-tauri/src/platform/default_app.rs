//! Set Comic Commander as the system's default application for comic formats
//! (`.cbz`, `.cbr`, `.cb7`, `.cbt`).
//!
//! One signature per OS (CLAUDE.md §4), desktop feature only (a browser/server cannot touch OS
//! file associations):
//! - **macOS**: `NSWorkspace` + `UTType` (`URLForApplicationToOpenContentType:` and
//!   `setDefaultApplicationAtURL:toOpenContentType:completionHandler:`, macOS 12+). Requires
//!   running inside an `.app` bundle (bare dev binaries report `Unavailable`).
//! - **Windows**: queries the effective handler via `AssocQueryStringW`; registers per-user
//!   ProgIds and `HKCU\Software\RegisteredApplications` (no admin rights needed), notifies
//!   Explorer (`SHChangeNotify`), and – whenever Windows protects an existing `UserChoice` –
//!   opens Windows Settings (`ms-settings:defaultapps?registeredAppUser=…`).
//! - **Linux**: pure-Rust Freedesktop XDG `mimeapps.list` reader/writer (no external programs)
//!   plus `.desktop` discovery (with user `.desktop` creation when run from an `$APPIMAGE`).

use crate::error::{FsError, FsErrorCode};
use serde::Serialize;

/// One comic file format we can register as default handler (matches `tauri.conf.json`
/// `bundle.fileAssociations` – never `.pdf`, `.zip`, `.rar`, `.7z`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ComicFormatInfo {
    pub ext: &'static str,
    pub mime: &'static str,
    pub prog_id: &'static str,
    pub description: &'static str,
}

pub const COMIC_FORMATS: &[ComicFormatInfo] = &[
    ComicFormatInfo {
        ext: "cbz",
        mime: "application/vnd.comicbook+zip",
        prog_id: "ComicCommander.cbz",
        description: "Comic Book Archive (ZIP)",
    },
    ComicFormatInfo {
        ext: "cbr",
        mime: "application/vnd.comicbook-rar",
        prog_id: "ComicCommander.cbr",
        description: "Comic Book Archive (RAR)",
    },
    ComicFormatInfo {
        ext: "cb7",
        mime: "application/x-cb7",
        prog_id: "ComicCommander.cb7",
        description: "Comic Book Archive (7z)",
    },
    ComicFormatInfo {
        ext: "cbt",
        mime: "application/x-cbt",
        prog_id: "ComicCommander.cbt",
        description: "Comic Book Archive (TAR)",
    },
];

/// Current default state of one comic format. Keep in sync with `settings.models.ts`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum DefaultState {
    Default,
    Other,
    Unknown,
}

/// Default status of one extension (`.cbz`, …).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FormatDefaultStatus {
    pub ext: String,
    pub state: DefaultState,
    /// Display name of the current default app (when `Other` and known). Never a full path.
    pub current_app: Option<String>,
}

/// How this OS handles setting the default app.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum DefaultAppMode {
    /// The app can change associations directly (macOS `.app`, Linux with `.desktop` / AppImage).
    Direct,
    /// Registers capabilities and opens OS Default Apps settings if needed (Windows 10/11).
    SystemSettings,
    /// Not packaged in a way the OS can register as default (e.g. macOS dev binary).
    Unavailable,
}

/// Snapshot of Comic Commander's default-app status across all comic formats.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultAppStatus {
    pub mode: DefaultAppMode,
    pub formats: Vec<FormatDefaultStatus>,
}

/// What happened when the user asked to set Comic Commander as default app.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum SetDefaultOutcome {
    Applied,
    Partial,
    OpenedSystemSettings,
    Cancelled,
}

/// Answer of `set_default_app`: fresh status plus outcome.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SetDefaultAppResult {
    pub status: DefaultAppStatus,
    pub outcome: SetDefaultOutcome,
    pub failed: Vec<String>,
}

/// Queries the system for the current default app of each comic format.
pub fn status() -> DefaultAppStatus {
    status_impl()
}

/// Sets Comic Commander as the default app for the requested comic extensions (`cbz`, `cbr`,
/// `cb7`, `cbt`). Rejects unknown formats and empty lists.
pub fn set_default(extensions: &[String]) -> Result<SetDefaultAppResult, FsError> {
    let chosen = validate_extensions(extensions)?;
    set_default_impl(&chosen)
}

/// Validates and deduplicates extension names against [`COMIC_FORMATS`] in canonical order.
pub fn validate_extensions(
    extensions: &[String],
) -> Result<Vec<&'static ComicFormatInfo>, FsError> {
    if extensions.is_empty() || extensions.len() > 16 {
        return Err(FsError::new(
            FsErrorCode::UnsupportedFormat,
            "invalid format selection",
            None,
        ));
    }
    let mut picked = [false; COMIC_FORMATS.len()];
    for raw in extensions {
        let norm = raw.trim().trim_start_matches('.').to_ascii_lowercase();
        let Some(idx) = COMIC_FORMATS.iter().position(|f| f.ext == norm) else {
            return Err(FsError::new(
                FsErrorCode::UnsupportedFormat,
                format!("unsupported comic format: {norm}"),
                None,
            ));
        };
        picked[idx] = true;
    }
    let chosen: Vec<_> = COMIC_FORMATS
        .iter()
        .enumerate()
        .filter_map(|(i, f)| picked[i].then_some(f))
        .collect();
    if chosen.is_empty() {
        return Err(FsError::new(
            FsErrorCode::UnsupportedFormat,
            "no comic formats selected",
            None,
        ));
    }
    Ok(chosen)
}

/// Cleans an OS-reported app display name: strips control characters and bounds length.
pub fn sanitize_app_name(raw: &str) -> Option<String> {
    let clean: String = raw
        .chars()
        .filter(|c| !c.is_control())
        .take(120)
        .collect::<String>()
        .trim()
        .to_owned();
    (!clean.is_empty()).then_some(clean)
}

// ============================================================================================
// Pure Freedesktop XDG helpers (compiled on every OS so unit tests run everywhere; used on Linux)
// ============================================================================================

#[cfg_attr(not(all(unix, not(target_os = "macos"))), allow(dead_code))]
pub(crate) mod xdg {
    use super::{COMIC_FORMATS, sanitize_app_name};
    use std::fs;
    use std::path::{Path, PathBuf};

    const APP_DESKTOP_ID: &str = "io.github.krocon.comiccommander.desktop";
    const KNOWN_DESKTOP_IDS: &[&str] = &[
        "Comic Commander.desktop",
        "comic-commander-tauri.desktop",
        APP_DESKTOP_ID,
        "comic-commander.desktop",
    ];
    const MAX_DESKTOP_BYTES: u64 = 64 * 1024;
    const MAX_DESKTOP_SCAN: usize = 500;

    /// Returns the first default `.desktop` id for `mime` in a `mimeapps.list` text.
    pub fn find_default_in_mimeapps(content: &str, mime: &str) -> Option<String> {
        let mut in_defaults = false;
        for line in content.lines() {
            let trimmed = line.trim();
            if trimmed.is_empty() || trimmed.starts_with('#') {
                continue;
            }
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                in_defaults = trimmed == "[Default Applications]";
                continue;
            }
            if !in_defaults {
                continue;
            }
            if let Some((k, v)) = trimmed.split_once('=')
                && k.trim() == mime
            {
                return v
                    .split(';')
                    .map(str::trim)
                    .find(|entry| !entry.is_empty())
                    .map(ToOwned::to_owned);
            }
        }
        None
    }

    /// Updates `mimeapps.list` text so every MIME type in `mimes` points to `desktop_id` under
    /// `[Default Applications]` and drops `desktop_id` from `[Removed Associations]` for those
    /// MIME types. Preserves all other sections, comments and entries.
    pub fn set_defaults_in_mimeapps(content: &str, desktop_id: &str, mimes: &[&str]) -> String {
        let mut out: Vec<String> = Vec::new();
        let mut section = String::new();
        let mut saw_defaults_section = false;
        let mut written = vec![false; mimes.len()];

        let flush_missing = |out: &mut Vec<String>, written: &mut [bool]| {
            for (i, mime) in mimes.iter().enumerate() {
                if !written[i] {
                    out.push(format!("{mime}={desktop_id}"));
                    written[i] = true;
                }
            }
        };

        for line in content.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                if section == "[Default Applications]" {
                    flush_missing(&mut out, &mut written);
                }
                section = trimmed.to_owned();
                if section == "[Default Applications]" {
                    saw_defaults_section = true;
                }
                out.push(line.to_owned());
                continue;
            }

            if section == "[Default Applications]"
                && !trimmed.starts_with('#')
                && let Some((k, _)) = trimmed.split_once('=')
                && let Some(idx) = mimes.iter().position(|m| *m == k.trim())
            {
                if !written[idx] {
                    out.push(format!("{}={desktop_id}", mimes[idx]));
                    written[idx] = true;
                }
                continue;
            }

            if section == "[Removed Associations]"
                && !trimmed.starts_with('#')
                && let Some((k, v)) = trimmed.split_once('=')
                && mimes.contains(&k.trim())
            {
                let kept: Vec<&str> = v
                    .split(';')
                    .map(str::trim)
                    .filter(|e| !e.is_empty() && *e != desktop_id)
                    .collect();
                if !kept.is_empty() {
                    out.push(format!("{}={};", k.trim(), kept.join(";")));
                }
                continue;
            }

            out.push(line.to_owned());
        }

        if section == "[Default Applications]" {
            flush_missing(&mut out, &mut written);
        } else if !saw_defaults_section {
            if !out.is_empty() && !out.last().is_some_and(String::is_empty) {
                out.push(String::new());
            }
            out.push("[Default Applications]".to_owned());
            flush_missing(&mut out, &mut written);
        }

        let mut text = out.join("\n");
        if !text.ends_with('\n') {
            text.push('\n');
        }
        text
    }

    /// Reads the unlocalised `Name=` of a `.desktop` file's `[Desktop Entry]` section.
    pub fn desktop_name_from_content(content: &str) -> Option<String> {
        let mut in_entry = false;
        for line in content.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                in_entry = trimmed == "[Desktop Entry]";
                continue;
            }
            if !in_entry || trimmed.starts_with('#') {
                continue;
            }
            if let Some((k, v)) = trimmed.split_once('=')
                && k.trim() == "Name"
            {
                return sanitize_app_name(v);
            }
        }
        None
    }

    /// True when the `[Desktop Entry]` section's `Exec=` launches `binary_name` (or our known
    /// binary names).
    pub fn desktop_exec_matches(content: &str, binary_name: &str) -> bool {
        let mut in_entry = false;
        for line in content.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                in_entry = trimmed == "[Desktop Entry]";
                continue;
            }
            if !in_entry || trimmed.starts_with('#') {
                continue;
            }
            if let Some((k, v)) = trimmed.split_once('=')
                && k.trim() == "Exec"
            {
                let v = v.trim();
                let prog = if let Some(rest) = v.strip_prefix('"') {
                    rest.split('"').next().unwrap_or("")
                } else {
                    v.split_whitespace().next().unwrap_or("")
                };
                let stem = Path::new(prog)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("");
                if !binary_name.is_empty() && stem == binary_name {
                    return true;
                }
                if matches!(stem, "comic-commander-tauri" | "comic-commander") {
                    return true;
                }
            }
        }
        false
    }

    /// Finds our `.desktop` file id across XDG `applications` directories.
    pub fn find_our_desktop_id(app_dirs: &[PathBuf], binary_name: &str) -> Option<String> {
        for dir in app_dirs {
            for candidate in KNOWN_DESKTOP_IDS {
                let path = dir.join(candidate);
                if path.is_file() {
                    return Some((*candidate).to_owned());
                }
            }
        }
        for dir in app_dirs {
            let Ok(entries) = fs::read_dir(dir) else {
                continue;
            };
            for entry in entries.flatten().take(MAX_DESKTOP_SCAN) {
                let path = entry.path();
                if path.extension().and_then(|e| e.to_str()) != Some("desktop") {
                    continue;
                }
                if fs::metadata(&path).is_ok_and(|m| m.is_file() && m.len() <= MAX_DESKTOP_BYTES)
                    && let Ok(text) = fs::read_to_string(&path)
                    && desktop_exec_matches(&text, binary_name)
                    && let Some(name) = path.file_name().and_then(|n| n.to_str())
                {
                    return Some(name.to_owned());
                }
            }
        }
        None
    }

    /// Resolves a `.desktop` id into a user-facing app name, reading `Name=` if found or stripping
    /// `.desktop` otherwise.
    pub fn resolve_desktop_display_name(app_dirs: &[PathBuf], desktop_id: &str) -> Option<String> {
        if !desktop_id.contains('/') && !desktop_id.contains('\\') {
            for dir in app_dirs {
                let path = dir.join(desktop_id);
                if fs::metadata(&path).is_ok_and(|m| m.is_file() && m.len() <= MAX_DESKTOP_BYTES)
                    && let Ok(text) = fs::read_to_string(&path)
                    && let Some(name) = desktop_name_from_content(&text)
                {
                    return Some(name);
                }
            }
        }
        sanitize_app_name(desktop_id.strip_suffix(".desktop").unwrap_or(desktop_id))
    }

    /// Builds a user `.desktop` file for an AppImage path (Freedesktop Desktop Entry spec).
    /// Returns `None` if the path is not absolute, not UTF-8, or contains control characters.
    pub fn appimage_desktop_entry(appimage_path: &Path) -> Option<(&'static str, String)> {
        if !appimage_path.is_absolute() {
            return None;
        }
        let raw = appimage_path.to_str()?;
        if raw.is_empty() || raw.chars().any(char::is_control) {
            return None;
        }
        // Desktop Entry Exec quoting: escape \, ", `, $, and double %
        let mut escaped = String::with_capacity(raw.len() + 8);
        for ch in raw.chars() {
            match ch {
                '\\' | '"' | '`' | '$' => {
                    escaped.push('\\');
                    escaped.push(ch);
                }
                '%' => escaped.push_str("%%"),
                _ => escaped.push(ch),
            }
        }
        let mimes = COMIC_FORMATS
            .iter()
            .map(|f| f.mime)
            .collect::<Vec<_>>()
            .join(";");
        let text = format!(
            "[Desktop Entry]\n\
             Type=Application\n\
             Name=Comic Commander\n\
             Comment=Comic browser with cover thumbnails\n\
             Exec=\"{escaped}\" %U\n\
             Terminal=false\n\
             Categories=Graphics;\n\
             MimeType={mimes};\n"
        );
        Some((APP_DESKTOP_ID, text))
    }

    /// True if `desktop_id` refers to Comic Commander (matches our found id or known ids).
    pub fn is_our_desktop_id(desktop_id: &str, ours: Option<&str>) -> bool {
        ours.is_some_and(|o| o == desktop_id) || KNOWN_DESKTOP_IDS.contains(&desktop_id)
    }
}

// ============================================================================================
// macOS (NSWorkspace + UTType, macOS 12+)
// ============================================================================================

#[cfg(target_os = "macos")]
mod os {
    use super::*;
    use objc2::msg_send;
    use objc2::rc::{Retained, autoreleasepool};
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::{NSBundle, NSError, NSString, NSURL};
    use std::sync::{Mutex, mpsc};
    use std::time::Duration;

    // Ensure both frameworks are linked for runtime class lookup (`UTType`, `NSWorkspace`).
    #[link(name = "AppKit", kind = "framework")]
    unsafe extern "C" {}
    #[link(name = "UniformTypeIdentifiers", kind = "framework")]
    unsafe extern "C" {}

    const BUNDLE_ID: &str = "io.github.krocon.comiccommander";
    /// macOS `NSUserCancelledError` (`NSCocoaErrorDomain`).
    const NS_USER_CANCELLED_ERROR: isize = 3072;
    /// Carbon/OSStatus `userCanceledErr` (`NSOSStatusErrorDomain`).
    const OS_STATUS_USER_CANCELLED: isize = -128;
    /// Generous wait in case macOS shows an interactive consent dialog.
    const SET_TIMEOUT: Duration = Duration::from_secs(120);

    struct AppBundle {
        url: Retained<NSURL>,
        id: String,
        path: String,
    }

    fn our_app_bundle() -> Option<AppBundle> {
        let bundle = NSBundle::mainBundle();
        let id = bundle.bundleIdentifier()?.to_string();
        let url = bundle.bundleURL();
        let path = url.path()?.to_string();
        if id.is_empty() || !path.ends_with(".app") {
            return None;
        }
        Some(AppBundle { url, id, path })
    }

    fn ut_type_for_ext(ext: &str) -> Option<Retained<AnyObject>> {
        let cls = AnyClass::get(c"UTType")?;
        let ns_ext = NSString::from_str(ext);
        // SAFETY: `UTType +typeWithFilenameExtension:` returns nullable retained `UTType*`.
        unsafe { msg_send![cls, typeWithFilenameExtension: &*ns_ext] }
    }

    fn shared_workspace() -> Option<Retained<AnyObject>> {
        let cls = AnyClass::get(c"NSWorkspace")?;
        // SAFETY: `NSWorkspace +sharedWorkspace` returns the singleton `NSWorkspace*`.
        unsafe { msg_send![cls, sharedWorkspace] }
    }

    fn query_format(
        ws: &AnyObject,
        ext: &str,
        our_id: Option<&str>,
        our_path: Option<&str>,
    ) -> FormatDefaultStatus {
        let Some(ut) = ut_type_for_ext(ext) else {
            return FormatDefaultStatus {
                ext: ext.to_owned(),
                state: DefaultState::Unknown,
                current_app: None,
            };
        };
        // SAFETY: `URLForApplicationToOpenContentType:` takes a `UTType*` and returns nullable `NSURL*`.
        let app_url: Option<Retained<NSURL>> =
            unsafe { msg_send![ws, URLForApplicationToOpenContentType: &*ut] };
        let Some(app_url) = app_url else {
            return FormatDefaultStatus {
                ext: ext.to_owned(),
                state: DefaultState::Other,
                current_app: None,
            };
        };
        let target_id = NSBundle::bundleWithURL(&app_url)
            .and_then(|b| b.bundleIdentifier())
            .map(|s| s.to_string());
        let target_path = app_url.path().map(|p| p.to_string());
        let is_ours = target_id.as_deref().is_some_and(|id| {
            id.eq_ignore_ascii_case(BUNDLE_ID)
                || our_id.is_some_and(|mine| id.eq_ignore_ascii_case(mine))
        }) || (our_path.is_some() && target_path.as_deref() == our_path);
        if is_ours {
            return FormatDefaultStatus {
                ext: ext.to_owned(),
                state: DefaultState::Default,
                current_app: None,
            };
        }
        let app_name = app_url
            .URLByDeletingPathExtension()
            .and_then(|u| u.lastPathComponent())
            .map(|s| s.to_string())
            .and_then(|s| sanitize_app_name(&s));
        FormatDefaultStatus {
            ext: ext.to_owned(),
            state: DefaultState::Other,
            current_app: app_name,
        }
    }

    fn is_user_cancelled(domain: &str, code: isize) -> bool {
        (domain == "NSCocoaErrorDomain" && code == NS_USER_CANCELLED_ERROR)
            || (domain == "NSOSStatusErrorDomain" && code == OS_STATUS_USER_CANCELLED)
    }

    pub fn status_impl() -> DefaultAppStatus {
        autoreleasepool(|_| {
            let bundle = our_app_bundle();
            let mode = if bundle.is_some() {
                DefaultAppMode::Direct
            } else {
                DefaultAppMode::Unavailable
            };
            let Some(ws) = shared_workspace() else {
                return DefaultAppStatus {
                    mode: DefaultAppMode::Unavailable,
                    formats: COMIC_FORMATS
                        .iter()
                        .map(|f| FormatDefaultStatus {
                            ext: f.ext.to_owned(),
                            state: DefaultState::Unknown,
                            current_app: None,
                        })
                        .collect(),
                };
            };
            let our_id = bundle.as_ref().map(|b| b.id.as_str());
            let our_path = bundle.as_ref().map(|b| b.path.as_str());
            let formats = COMIC_FORMATS
                .iter()
                .map(|f| query_format(&ws, f.ext, our_id, our_path))
                .collect();
            DefaultAppStatus { mode, formats }
        })
    }

    pub fn set_default_impl(
        chosen: &[&'static ComicFormatInfo],
    ) -> Result<SetDefaultAppResult, FsError> {
        autoreleasepool(|_| {
            let Some(bundle) = our_app_bundle() else {
                return Err(FsError::new(
                    FsErrorCode::Io,
                    "not running from an installed macOS .app bundle",
                    None,
                ));
            };
            let Some(ws) = shared_workspace() else {
                return Err(FsError::new(
                    FsErrorCode::Io,
                    "NSWorkspace is not available",
                    None,
                ));
            };

            let mut succeeded = 0usize;
            let mut cancelled = false;
            let mut failed: Vec<String> = Vec::new();
            let mut last_error: Option<String> = None;

            for fmt in chosen {
                // Skip formats already set to Comic Commander (avoids unnecessary macOS prompts)
                if query_format(&ws, fmt.ext, Some(&bundle.id), Some(&bundle.path)).state
                    == DefaultState::Default
                {
                    succeeded += 1;
                    continue;
                }
                let Some(ut) = ut_type_for_ext(fmt.ext) else {
                    failed.push(fmt.ext.to_owned());
                    continue;
                };
                let (tx, rx) = mpsc::channel::<Result<(), (String, isize)>>();
                let tx = Mutex::new(Some(tx));
                let block = block2::RcBlock::new(move |err: *mut NSError| {
                    let reply = if err.is_null() {
                        Ok(())
                    } else {
                        // SAFETY: macOS passes a valid NSError* when non-null.
                        let e = unsafe { &*err };
                        Err((e.domain().to_string(), e.code()))
                    };
                    if let Some(sender) = tx.lock().unwrap_or_else(|p| p.into_inner()).take() {
                        let _ = sender.send(reply);
                    }
                });
                // SAFETY: `bundle.url` is a valid `NSURL`, `ut` is a valid `UTType`, and `block`
                // matches `void (^)(NSError * _Nullable)`.
                let _: () = unsafe {
                    msg_send![
                        &*ws,
                        setDefaultApplicationAtURL: &*bundle.url,
                        toOpenContentType: &*ut,
                        completionHandler: &*block
                    ]
                };
                match rx.recv_timeout(SET_TIMEOUT) {
                    Ok(Ok(())) => succeeded += 1,
                    Ok(Err((domain, code))) if is_user_cancelled(&domain, code) => {
                        cancelled = true;
                        failed.push(fmt.ext.to_owned());
                        // Stop asking for remaining formats once the user cancelled
                        for rest in chosen.iter().skip_while(|f| f.ext != fmt.ext).skip(1) {
                            failed.push(rest.ext.to_owned());
                        }
                        break;
                    }
                    Ok(Err((domain, code))) => {
                        last_error = Some(format!("{domain} ({code})"));
                        failed.push(fmt.ext.to_owned());
                    }
                    Err(_) => {
                        last_error = Some("timed out waiting for macOS".to_owned());
                        failed.push(fmt.ext.to_owned());
                    }
                }
            }

            let status = status_impl();
            if succeeded == chosen.len() {
                Ok(SetDefaultAppResult {
                    status,
                    outcome: SetDefaultOutcome::Applied,
                    failed: Vec::new(),
                })
            } else if succeeded > 0 {
                Ok(SetDefaultAppResult {
                    status,
                    outcome: SetDefaultOutcome::Partial,
                    failed,
                })
            } else if cancelled {
                Ok(SetDefaultAppResult {
                    status,
                    outcome: SetDefaultOutcome::Cancelled,
                    failed,
                })
            } else {
                Err(FsError::new(
                    FsErrorCode::Io,
                    last_error.unwrap_or_else(|| "could not set default app".to_owned()),
                    None,
                ))
            }
        })
    }
}

// ============================================================================================
// Windows (AssocQueryStringW + HKCU registration + ms-settings:defaultapps)
// ============================================================================================

#[cfg(windows)]
mod os {
    use super::*;
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::path::Path;
    use std::ptr::{null, null_mut};
    use windows_sys::Win32::Foundation::ERROR_SUCCESS;
    use windows_sys::Win32::System::Registry::{
        HKEY, HKEY_CURRENT_USER, KEY_WRITE, REG_OPTION_NON_VOLATILE, REG_SZ, RegCloseKey,
        RegCreateKeyExW, RegSetValueExW,
    };
    use windows_sys::Win32::UI::Shell::{
        ASSOCF_NONE, ASSOCSTR, ASSOCSTR_EXECUTABLE, ASSOCSTR_FRIENDLYAPPNAME, AssocQueryStringW,
        SHCNE_ASSOCCHANGED, SHCNF_IDLIST, SHChangeNotify,
    };

    const APP_REG_NAME: &str = "Comic Commander";
    const APP_DESCRIPTION: &str = "Comic browser with cover thumbnails and built-in reader";
    const CAPABILITIES_SUBKEY: &str = r"Software\ComicCommander\Capabilities";
    const SETTINGS_DEEP_LINK: &str = "ms-settings:defaultapps?registeredAppUser=Comic%20Commander";
    const SETTINGS_FALLBACK: &str = "ms-settings:defaultapps";
    const MAX_ASSOC_CHARS: u32 = 4096;

    fn wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(Some(0)).collect()
    }

    fn query_assoc_string(ext_with_dot: &str, kind: ASSOCSTR) -> Option<String> {
        let assoc = wide(ext_with_dot);
        let mut len: u32 = 0;
        // SAFETY: first call probes required buffer length in characters.
        let hr = unsafe {
            AssocQueryStringW(
                ASSOCF_NONE,
                kind,
                assoc.as_ptr(),
                null(),
                null_mut(),
                &mut len,
            )
        };
        // S_FALSE (1) or S_OK (0) with a non-zero length means a value exists.
        if hr < 0 || len == 0 || len > MAX_ASSOC_CHARS {
            return None;
        }
        let mut buf = vec![0u16; len as usize];
        // SAFETY: `buf` has space for `len` UTF-16 code units.
        let hr = unsafe {
            AssocQueryStringW(
                ASSOCF_NONE,
                kind,
                assoc.as_ptr(),
                null(),
                buf.as_mut_ptr(),
                &mut len,
            )
        };
        if hr < 0 {
            return None;
        }
        let used = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        let text = String::from_utf16_lossy(&buf[..used]);
        (!text.is_empty()).then_some(text)
    }

    fn normalize_win_path(p: &str) -> String {
        p.trim()
            .trim_matches('"')
            .strip_prefix(r"\\?\")
            .unwrap_or(p.trim().trim_matches('"'))
            .to_lowercase()
    }

    fn set_hkcu_sz(subkey: &str, name: Option<&str>, value: &str) -> Result<(), FsError> {
        let subkey_w = wide(subkey);
        let mut hkey: HKEY = null_mut();
        // SAFETY: `subkey_w` is NUL-terminated; `hkey` is a valid out-pointer.
        let rc = unsafe {
            RegCreateKeyExW(
                HKEY_CURRENT_USER,
                subkey_w.as_ptr(),
                0,
                null(),
                REG_OPTION_NON_VOLATILE,
                KEY_WRITE,
                null(),
                &mut hkey,
                null_mut(),
            )
        };
        if rc != ERROR_SUCCESS {
            return Err(FsError::new(
                FsErrorCode::PermissionDenied,
                format!("registry open failed ({rc})"),
                None,
            ));
        }
        let name_w = name.map(wide);
        let val_w = wide(value);
        let byte_len = u32::try_from(val_w.len() * std::mem::size_of::<u16>()).unwrap_or(u32::MAX);
        // SAFETY: `hkey` is open; `val_w` is NUL-terminated UTF-16 of `byte_len` bytes.
        let rc = unsafe {
            RegSetValueExW(
                hkey,
                name_w.as_ref().map_or(null(), |v| v.as_ptr()),
                0,
                REG_SZ,
                val_w.as_ptr().cast::<u8>(),
                byte_len,
            )
        };
        // SAFETY: `hkey` was opened by `RegCreateKeyExW`.
        unsafe {
            RegCloseKey(hkey);
        }
        if rc != ERROR_SUCCESS {
            return Err(FsError::new(
                FsErrorCode::PermissionDenied,
                format!("registry write failed ({rc})"),
                None,
            ));
        }
        Ok(())
    }

    pub fn status_impl() -> DefaultAppStatus {
        let Ok(exe) = std::env::current_exe() else {
            return DefaultAppStatus {
                mode: DefaultAppMode::Unavailable,
                formats: COMIC_FORMATS
                    .iter()
                    .map(|f| FormatDefaultStatus {
                        ext: f.ext.to_owned(),
                        state: DefaultState::Unknown,
                        current_app: None,
                    })
                    .collect(),
            };
        };
        let exe_norm = normalize_win_path(&exe.to_string_lossy());
        let formats = COMIC_FORMATS
            .iter()
            .map(|f| {
                let dot = format!(".{}", f.ext);
                match query_assoc_string(&dot, ASSOCSTR_EXECUTABLE) {
                    Some(handler_exe) if normalize_win_path(&handler_exe) == exe_norm => {
                        FormatDefaultStatus {
                            ext: f.ext.to_owned(),
                            state: DefaultState::Default,
                            current_app: None,
                        }
                    }
                    Some(handler_exe) => {
                        let friendly = query_assoc_string(&dot, ASSOCSTR_FRIENDLYAPPNAME)
                            .and_then(|s| sanitize_app_name(&s))
                            .or_else(|| {
                                Path::new(&handler_exe)
                                    .file_stem()
                                    .and_then(|s| s.to_str())
                                    .and_then(sanitize_app_name)
                            });
                        FormatDefaultStatus {
                            ext: f.ext.to_owned(),
                            state: DefaultState::Other,
                            current_app: friendly,
                        }
                    }
                    None => FormatDefaultStatus {
                        ext: f.ext.to_owned(),
                        state: DefaultState::Other,
                        current_app: None,
                    },
                }
            })
            .collect();
        DefaultAppStatus {
            mode: DefaultAppMode::SystemSettings,
            formats,
        }
    }

    pub fn set_default_impl(
        chosen: &[&'static ComicFormatInfo],
    ) -> Result<SetDefaultAppResult, FsError> {
        let exe = std::env::current_exe().map_err(|e| {
            FsError::new(
                FsErrorCode::Io,
                format!("could not locate executable: {e}"),
                None,
            )
        })?;
        let exe_str = exe.to_string_lossy();
        let exe_clean = exe_str.strip_prefix(r"\\?\").unwrap_or(&exe_str);
        if exe_clean.contains('"') || exe_clean.chars().any(char::is_control) {
            return Err(FsError::new(
                FsErrorCode::InvalidPath,
                "executable path cannot be registered",
                None,
            ));
        }

        // Register all 4 comic ProgIds & capabilities under HKCU so Windows Default Apps lists
        // Comic Commander cleanly with every comic format.
        for f in COMIC_FORMATS {
            let prog_key = format!(r"Software\Classes\{}", f.prog_id);
            set_hkcu_sz(&prog_key, None, f.description)?;
            set_hkcu_sz(
                &format!(r"{prog_key}\DefaultIcon"),
                None,
                &format!("{exe_clean},0"),
            )?;
            set_hkcu_sz(
                &format!(r"{prog_key}\shell\open\command"),
                None,
                &format!("\"{exe_clean}\" \"%1\""),
            )?;
            set_hkcu_sz(
                &format!(r"Software\Classes\.{}\OpenWithProgids", f.ext),
                Some(f.prog_id),
                "",
            )?;
            set_hkcu_sz(
                &format!(r"{CAPABILITIES_SUBKEY}\FileAssociations"),
                Some(&format!(".{}", f.ext)),
                f.prog_id,
            )?;
        }
        set_hkcu_sz(CAPABILITIES_SUBKEY, Some("ApplicationName"), APP_REG_NAME)?;
        set_hkcu_sz(
            CAPABILITIES_SUBKEY,
            Some("ApplicationDescription"),
            APP_DESCRIPTION,
        )?;
        set_hkcu_sz(
            r"Software\RegisteredApplications",
            Some(APP_REG_NAME),
            CAPABILITIES_SUBKEY,
        )?;

        // For requested formats that have no handler yet, setting HKCU\Software\Classes\.<ext>
        // makes Comic Commander the default immediately without touching protected UserChoice.
        for f in chosen {
            let dot = format!(".{}", f.ext);
            if query_assoc_string(&dot, ASSOCSTR_EXECUTABLE).is_none() {
                set_hkcu_sz(&format!(r"Software\Classes\{dot}"), None, f.prog_id)?;
            }
        }

        // SAFETY: notifies Explorer and Settings of association changes.
        unsafe {
            SHChangeNotify(SHCNE_ASSOCCHANGED as i32, SHCNF_IDLIST, null(), null());
        }

        let status = status_impl();
        let all_applied = chosen.iter().all(|f| {
            status
                .formats
                .iter()
                .any(|s| s.ext == f.ext && s.state == DefaultState::Default)
        });
        if all_applied {
            return Ok(SetDefaultAppResult {
                status,
                outcome: SetDefaultOutcome::Applied,
                failed: Vec::new(),
            });
        }

        // Another app owns UserChoice (protected by Windows 10/11): open Windows Default Apps
        // directly on Comic Commander's page.
        if open::that_detached(SETTINGS_DEEP_LINK).is_err() {
            open::that_detached(SETTINGS_FALLBACK).map_err(|e| {
                FsError::new(
                    FsErrorCode::Io,
                    format!("could not open Windows Default Apps settings: {e}"),
                    None,
                )
            })?;
        }
        Ok(SetDefaultAppResult {
            status,
            outcome: SetDefaultOutcome::OpenedSystemSettings,
            failed: Vec::new(),
        })
    }
}

// ============================================================================================
// Linux and other Unix (Freedesktop XDG mimeapps.list)
// ============================================================================================

#[cfg(all(unix, not(target_os = "macos")))]
mod os {
    use super::*;
    use std::fs;
    use std::path::PathBuf;

    fn xdg_config_home() -> Option<PathBuf> {
        if let Some(dir) = std::env::var_os("XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .filter(|p| p.is_absolute())
        {
            return Some(dir);
        }
        crate::paths::home_dir().ok().map(|h| h.join(".config"))
    }

    fn xdg_data_home() -> Option<PathBuf> {
        if let Some(dir) = std::env::var_os("XDG_DATA_HOME")
            .map(PathBuf::from)
            .filter(|p| p.is_absolute())
        {
            return Some(dir);
        }
        crate::paths::home_dir()
            .ok()
            .map(|h| h.join(".local").join("share"))
    }

    fn xdg_data_dirs() -> Vec<PathBuf> {
        let mut dirs = Vec::new();
        if let Some(home) = xdg_data_home() {
            dirs.push(home);
        }
        let raw = std::env::var("XDG_DATA_DIRS")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| "/usr/local/share:/usr/share".to_owned());
        for part in raw.split(':') {
            let p = PathBuf::from(part);
            if p.is_absolute() && !dirs.contains(&p) {
                dirs.push(p);
            }
        }
        dirs
    }

    fn application_dirs() -> Vec<PathBuf> {
        xdg_data_dirs()
            .into_iter()
            .map(|d| d.join("applications"))
            .collect()
    }

    fn mimeapps_read_paths() -> Vec<PathBuf> {
        let mut paths = Vec::new();
        if let Some(cfg) = xdg_config_home() {
            paths.push(cfg.join("mimeapps.list"));
        }
        paths.push(PathBuf::from("/etc/xdg/mimeapps.list"));
        for dir in application_dirs() {
            paths.push(dir.join("mimeapps.list"));
            paths.push(dir.join("defaults.list"));
        }
        paths
    }

    fn current_binary_name() -> String {
        std::env::current_exe()
            .ok()
            .and_then(|p| p.file_name().map(|n| n.to_string_lossy().into_owned()))
            .unwrap_or_default()
    }

    fn current_appimage() -> Option<PathBuf> {
        std::env::var_os("APPIMAGE")
            .map(PathBuf::from)
            .filter(|p| p.is_absolute() && p.is_file())
    }

    pub fn status_impl() -> DefaultAppStatus {
        let app_dirs = application_dirs();
        let bin = current_binary_name();
        let our_id = xdg::find_our_desktop_id(&app_dirs, &bin);
        let can_register = our_id.is_some() || current_appimage().is_some();
        let mode = if can_register {
            DefaultAppMode::Direct
        } else {
            DefaultAppMode::Unavailable
        };

        let mimeapps: Vec<String> = mimeapps_read_paths()
            .into_iter()
            .filter_map(|p| fs::read_to_string(p).ok())
            .collect();

        let formats = COMIC_FORMATS
            .iter()
            .map(|f| {
                let found = mimeapps
                    .iter()
                    .find_map(|text| xdg::find_default_in_mimeapps(text, f.mime));
                match found {
                    Some(id) if xdg::is_our_desktop_id(&id, our_id.as_deref()) => {
                        FormatDefaultStatus {
                            ext: f.ext.to_owned(),
                            state: DefaultState::Default,
                            current_app: None,
                        }
                    }
                    Some(id) => FormatDefaultStatus {
                        ext: f.ext.to_owned(),
                        state: DefaultState::Other,
                        current_app: xdg::resolve_desktop_display_name(&app_dirs, &id),
                    },
                    None => FormatDefaultStatus {
                        ext: f.ext.to_owned(),
                        state: DefaultState::Other,
                        current_app: None,
                    },
                }
            })
            .collect();

        DefaultAppStatus { mode, formats }
    }

    pub fn set_default_impl(
        chosen: &[&'static ComicFormatInfo],
    ) -> Result<SetDefaultAppResult, FsError> {
        let app_dirs = application_dirs();
        let bin = current_binary_name();
        let desktop_id = match xdg::find_our_desktop_id(&app_dirs, &bin) {
            Some(id) => id,
            None => {
                let appimage = current_appimage().ok_or_else(|| {
                    FsError::new(
                        FsErrorCode::NotFound,
                        "no installed .desktop entry for Comic Commander was found",
                        None,
                    )
                })?;
                let data_home = xdg_data_home().ok_or_else(|| {
                    FsError::new(
                        FsErrorCode::NoHomeDirectory,
                        "home directory not found",
                        None,
                    )
                })?;
                let (id, entry) = xdg::appimage_desktop_entry(&appimage).ok_or_else(|| {
                    FsError::new(FsErrorCode::InvalidPath, "invalid AppImage path", None)
                })?;
                let desktop_file = data_home.join("applications").join(id);
                crate::fs_atomic::write_atomic(&desktop_file, entry.as_bytes())
                    .map_err(|e| FsError::from_io(&e, &desktop_file))?;
                id.to_owned()
            }
        };

        let cfg_home = xdg_config_home().ok_or_else(|| {
            FsError::new(
                FsErrorCode::NoHomeDirectory,
                "home directory not found",
                None,
            )
        })?;
        let mimeapps_path = cfg_home.join("mimeapps.list");
        let existing = match fs::read_to_string(&mimeapps_path) {
            Ok(text) => text,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
            Err(e) => return Err(FsError::from_io(&e, &mimeapps_path)),
        };
        let mimes: Vec<&str> = chosen.iter().map(|f| f.mime).collect();
        let updated = xdg::set_defaults_in_mimeapps(&existing, &desktop_id, &mimes);
        crate::fs_atomic::write_atomic(&mimeapps_path, updated.as_bytes())
            .map_err(|e| FsError::from_io(&e, &mimeapps_path))?;

        Ok(SetDefaultAppResult {
            status: status_impl(),
            outcome: SetDefaultOutcome::Applied,
            failed: Vec::new(),
        })
    }
}

#[cfg(not(any(target_os = "macos", windows, unix)))]
mod os {
    use super::*;

    pub fn status_impl() -> DefaultAppStatus {
        DefaultAppStatus {
            mode: DefaultAppMode::Unavailable,
            formats: COMIC_FORMATS
                .iter()
                .map(|f| FormatDefaultStatus {
                    ext: f.ext.to_owned(),
                    state: DefaultState::Unknown,
                    current_app: None,
                })
                .collect(),
        }
    }

    pub fn set_default_impl(
        _chosen: &[&'static ComicFormatInfo],
    ) -> Result<SetDefaultAppResult, FsError> {
        Err(FsError::new(
            FsErrorCode::Io,
            "not supported on this platform",
            None,
        ))
    }
}

use os::{set_default_impl, status_impl};

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn validates_and_deduplicates_comic_extensions() {
        let chosen =
            validate_extensions(&[".CBR".into(), "cbz".into(), "cbr".into(), " .cbt ".into()])
                .unwrap();
        let exts: Vec<&str> = chosen.iter().map(|f| f.ext).collect();
        assert_eq!(exts, vec!["cbz", "cbr", "cbt"]);

        assert_eq!(
            validate_extensions(&[]).unwrap_err().code,
            FsErrorCode::UnsupportedFormat
        );
        assert_eq!(
            validate_extensions(&["pdf".into()]).unwrap_err().code,
            FsErrorCode::UnsupportedFormat
        );
        assert_eq!(
            validate_extensions(&["zip".into()]).unwrap_err().code,
            FsErrorCode::UnsupportedFormat
        );
        let too_many = vec!["cbz".into(); 17];
        assert_eq!(
            validate_extensions(&too_many).unwrap_err().code,
            FsErrorCode::UnsupportedFormat
        );
    }

    #[test]
    fn sanitizes_app_display_names() {
        assert_eq!(
            sanitize_app_name("  Simple Comic\n\0 "),
            Some("Simple Comic".into())
        );
        assert_eq!(sanitize_app_name("\r\n\t"), None);
        let long = "A".repeat(200);
        assert_eq!(sanitize_app_name(&long).unwrap().chars().count(), 120);
    }

    #[test]
    fn mimeapps_reads_updates_and_preserves_other_sections() {
        let initial = "\
# user choices
[Added Associations]
application/pdf=evince.desktop;

[Default Applications]
application/pdf=evince.desktop
application/vnd.comicbook+zip=mcomix.desktop;other.desktop;

[Removed Associations]
application/vnd.comicbook+zip=Comic Commander.desktop;old.desktop;
application/vnd.comicbook-rar=Comic Commander.desktop;
";
        assert_eq!(
            xdg::find_default_in_mimeapps(initial, "application/vnd.comicbook+zip").as_deref(),
            Some("mcomix.desktop")
        );
        assert_eq!(
            xdg::find_default_in_mimeapps(initial, "application/vnd.comicbook-rar"),
            None
        );

        let updated = xdg::set_defaults_in_mimeapps(
            initial,
            "Comic Commander.desktop",
            &[
                "application/vnd.comicbook+zip",
                "application/vnd.comicbook-rar",
            ],
        );
        assert_eq!(
            xdg::find_default_in_mimeapps(&updated, "application/vnd.comicbook+zip").as_deref(),
            Some("Comic Commander.desktop")
        );
        assert_eq!(
            xdg::find_default_in_mimeapps(&updated, "application/vnd.comicbook-rar").as_deref(),
            Some("Comic Commander.desktop")
        );
        // Unrelated entries and comments remain intact
        assert!(updated.contains("# user choices"));
        assert!(updated.contains("application/pdf=evince.desktop"));
        assert!(updated.contains("[Added Associations]\napplication/pdf=evince.desktop;"));
        // Removed Associations stripped Comic Commander while keeping unrelated ones
        assert!(updated.contains("application/vnd.comicbook+zip=old.desktop;"));
        assert!(!updated.contains("application/vnd.comicbook-rar=Comic Commander.desktop;"));

        // Creating a fresh mimeapps.list from empty content
        let fresh = xdg::set_defaults_in_mimeapps("", "comic.desktop", &["application/x-cb7"]);
        assert_eq!(
            fresh,
            "[Default Applications]\napplication/x-cb7=comic.desktop\n"
        );
    }

    #[test]
    fn finds_desktop_entries_and_display_names() {
        let d = tempfile::tempdir().unwrap();
        let apps = d.path().join("applications");
        std::fs::create_dir_all(&apps).unwrap();
        std::fs::write(
            apps.join("mcomix.desktop"),
            "[Desktop Entry]\nName=MComix\nName[de]=MComix DE\nExec=mcomix %F\n",
        )
        .unwrap();
        std::fs::write(
            apps.join("custom-cc.desktop"),
            "[Desktop Entry]\nName=Comic Commander\nExec=\"/opt/cc/comic-commander-tauri\" %U\n",
        )
        .unwrap();
        let dirs = vec![apps.clone()];
        assert_eq!(
            xdg::find_our_desktop_id(&dirs, "comic-commander-tauri").as_deref(),
            Some("custom-cc.desktop")
        );
        assert_eq!(
            xdg::resolve_desktop_display_name(&dirs, "mcomix.desktop").as_deref(),
            Some("MComix")
        );
        assert_eq!(
            xdg::resolve_desktop_display_name(&dirs, "missing.desktop").as_deref(),
            Some("missing")
        );
        assert!(xdg::is_our_desktop_id(
            "custom-cc.desktop",
            Some("custom-cc.desktop")
        ));
        assert!(xdg::is_our_desktop_id("Comic Commander.desktop", None));
        assert!(!xdg::is_our_desktop_id("mcomix.desktop", None));
    }

    #[test]
    fn builds_safe_appimage_desktop_entry() {
        let (id, text) =
            xdg::appimage_desktop_entry(Path::new("/home/u/Comic Commander 100%.AppImage"))
                .unwrap();
        assert_eq!(id, "io.github.krocon.comiccommander.desktop");
        assert!(text.contains("Exec=\"/home/u/Comic Commander 100%%.AppImage\" %U"));
        assert!(text.contains("application/vnd.comicbook+zip;"));
        assert!(xdg::appimage_desktop_entry(Path::new("relative.AppImage")).is_none());
        assert!(xdg::appimage_desktop_entry(Path::new("/bad\npath.AppImage")).is_none());
    }

    #[test]
    fn dtos_serialise_for_frontend_contract() {
        let res = SetDefaultAppResult {
            status: DefaultAppStatus {
                mode: DefaultAppMode::SystemSettings,
                formats: vec![FormatDefaultStatus {
                    ext: "cbz".into(),
                    state: DefaultState::Other,
                    current_app: Some("Simple Comic".into()),
                }],
            },
            outcome: SetDefaultOutcome::OpenedSystemSettings,
            failed: vec!["cbr".into()],
        };
        let json = serde_json::to_value(&res).unwrap();
        assert_eq!(json["outcome"], "opened_system_settings");
        assert_eq!(json["status"]["mode"], "system_settings");
        assert_eq!(json["status"]["formats"][0]["currentApp"], "Simple Comic");
        assert_eq!(json["status"]["formats"][0]["state"], "other");
        assert_eq!(json["failed"][0], "cbr");
    }

    #[test]
    fn status_query_lists_all_four_comic_formats() {
        let s = status();
        let exts: Vec<&str> = s.formats.iter().map(|f| f.ext.as_str()).collect();
        assert_eq!(exts, vec!["cbz", "cbr", "cb7", "cbt"]);
        // In a bare test binary on macOS, there is no .app bundle → Unavailable
        #[cfg(target_os = "macos")]
        assert_eq!(s.mode, DefaultAppMode::Unavailable);
    }
}
