/** Mirror of Rust `model::AppInfo`. */
export interface AppInfo {
  name: string;
  version: string;
  os: string;
  arch: string;
  /** A server that may move copies of books: the folder they go to (design 018 C.3). */
  duplicatesMoveDir?: string | null;
  /** A server that stores clean-up scripts: only one with a password. */
  storesScripts?: boolean;
}
