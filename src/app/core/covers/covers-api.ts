import { Injectable } from '@angular/core';
import { imageUrl } from '../backend/image-url';
import { BookEntry } from '../scan/scan.models';

/**
 * Path part of a cover URL: `<category id>.<book id>.<dimIndex>` – ids from the backend, no
 * file path. Rust serves only books its scan listed.
 */
export function coverPath(categoryId: string, book: BookEntry, dimIndex: number): string {
  return `${categoryId}.${book.id}.${dimIndex}`;
}

/** `?v=<mtime>`: a changed book gets a new URL, the WebView cache stays valid otherwise. */
export function coverVersion(book: BookEntry): string {
  return `?v=${book.modifiedMs ?? 0}`;
}

/** Facade of the cover thumbnails; tests bind `FakeCoversApi`. */
export abstract class CoversApi {
  abstract coverUrl(categoryId: string, book: BookEntry, dimIndex: number): string;
}

@Injectable()
export class BackendCoversApi extends CoversApi {
  coverUrl(categoryId: string, book: BookEntry, dimIndex: number): string {
    // desktop: the scheme `cccover` (design 003 E1); browser: the route `cover/…` (design 016)
    return imageUrl('cover', coverPath(categoryId, book, dimIndex)) + coverVersion(book);
  }
}
