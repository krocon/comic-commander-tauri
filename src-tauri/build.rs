// The desktop app only (design 016 E2): the server crate builds this library without Tauri.
fn main() {
    #[cfg(feature = "desktop")]
    tauri_build::build();
}
