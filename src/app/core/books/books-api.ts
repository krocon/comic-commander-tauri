import { inject, Injectable } from '@angular/core';
import { listen } from '@tauri-apps/api/event';
import { call } from '../backend/call';
import { HOST } from '../backend/host';
import { BookEntry } from '../scan/scan.models';

/** = Rust `model::OpenedBooks`: books the system handed to the app (design 012 E1). */
export interface OpenedBooks {
  /** The pseudo category these books are opened under. */
  categoryId: string;
  books: BookEntry[];
}

/**
 * Typed facade of what happens to a book outside the app (design 004 E5, 016 E7). A book is
 * named by category id + book id only; Rust finds the path in its registry.
 */
export abstract class BooksApi {
  /** Desktop: with the default app of the system. */
  abstract openExternal(categoryId: string, bookId: string): Promise<void>;
  /** Desktop: in Finder / Explorer / the file manager. */
  abstract reveal(categoryId: string, bookId: string): Promise<void>;
  /** Browser: the address the book is downloaded from; `null` in the desktop app. */
  abstract downloadUrl(categoryId: string, bookId: string): string | null;
  /**
   * Desktop: the books the system handed over since the last call („Open with Comic Commander“,
   * a double click on a comic) – each call empties the list. A browser gets none.
   */
  abstract takeOpened(): Promise<OpenedBooks>;
  /** Desktop: files were handed over while the app runs; resolves with the way to stop listening. */
  abstract onOpened(fn: () => void): Promise<() => void>;
}

@Injectable()
export class BackendBooksApi extends BooksApi {
  private readonly host = inject(HOST);

  openExternal(categoryId: string, bookId: string): Promise<void> {
    return call<void>('open_book_external', { categoryId, bookId });
  }

  reveal(categoryId: string, bookId: string): Promise<void> {
    return call<void>('reveal_book', { categoryId, bookId });
  }

  downloadUrl(categoryId: string, bookId: string): string | null {
    return this.host === 'web' ? `download/${categoryId}.${bookId}` : null;
  }

  takeOpened(): Promise<OpenedBooks> {
    if (this.host !== 'desktop') return Promise.resolve({ categoryId: '', books: [] });
    return call<OpenedBooks>('take_opened_books');
  }

  async onOpened(fn: () => void): Promise<() => void> {
    if (this.host !== 'desktop') return () => undefined;
    return listen('opened-files', () => fn());
  }
}
