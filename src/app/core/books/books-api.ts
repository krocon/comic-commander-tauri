import { inject, Injectable } from '@angular/core';
import { call } from '../backend/call';
import { HOST } from '../backend/host';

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
}
