import { convertFileSrc } from '@tauri-apps/api/core';
import { detectHost } from './host';

/** Images the backend serves: covers of listed books, pages of open books. */
export type ImageKind = 'cover' | 'page';

/** The URI schemes of the desktop app (Rust `cover::SCHEME`, `reader::url::SCHEME`). */
export const IMAGE_SCHEMES: Record<ImageKind, string> = { cover: 'cccover', page: 'ccpage' };

/**
 * The URL of an image (design 016 E5). `path` is made of ids and tokens only
 * (`<category>.<book>.<dim>`, `<token>.<page>.<width>`), never of a file path. Desktop: the
 * app's own scheme in the form of the OS (`cccover://localhost/…`, on Windows
 * `http://cccover.localhost/…`); browser: a route of the server, relative to the page.
 */
export function imageUrl(kind: ImageKind, path: string): string {
  return detectHost() === 'web' ? `${kind}/${path}` : convertFileSrc(path, IMAGE_SCHEMES[kind]);
}
