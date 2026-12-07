import { Injectable } from '@angular/core';
import { BooksApi, OpenedBooks } from '../app/core/books/books-api';
import { FsError } from '../app/core/errors/fs-error';

/** Test double of `BooksApi` (never import in app code): records the calls. */
@Injectable()
export class FakeBooksApi extends BooksApi {
  readonly calls: string[] = [];
  failWith: FsError | null = null;

  openExternal(categoryId: string, bookId: string): Promise<void> {
    return this.record(`open ${categoryId}.${bookId}`);
  }

  reveal(categoryId: string, bookId: string): Promise<void> {
    return this.record(`reveal ${categoryId}.${bookId}`);
  }

  /** Set for a test of the browser (design 016 E7); `null` = the desktop app. */
  web = false;

  downloadUrl(categoryId: string, bookId: string): string | null {
    return this.web ? `download/${categoryId}.${bookId}` : null;
  }

  /** What the system handed over (design 012 E1); taken once. */
  opened: OpenedBooks = { categoryId: '', books: [] };
  /** Tells the app that files arrived while it runs. */
  announceOpened: () => void = () => undefined;

  takeOpened(): Promise<OpenedBooks> {
    this.calls.push('takeOpened');
    if (this.failWith) return Promise.reject(this.failWith);
    const taken = this.opened;
    this.opened = { categoryId: '', books: [] };
    return Promise.resolve(taken);
  }

  onOpened(fn: () => void): Promise<() => void> {
    this.announceOpened = fn;
    return Promise.resolve(() => (this.announceOpened = () => undefined));
  }

  private record(call: string): Promise<void> {
    this.calls.push(call);
    return this.failWith ? Promise.reject(this.failWith) : Promise.resolve();
  }
}
