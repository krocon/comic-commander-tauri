import { DestroyRef, inject, Injectable } from '@angular/core';
import { BooksApi } from '../../core/books/books-api';
import { DialogService } from '../../shared/dialog/dialog.service';
import { ReaderService } from './reader.service';

/**
 * „Open with Comic Commander“ (design 012 E1): comics the system hands to the desktop app – at
 * its start or while it runs – open in the reader at once, the first one shown, the others one
 * `]` away. They belong to no category; closing the reader leads back to the covers as they were.
 */
@Injectable({ providedIn: 'root' })
export class OpenedFiles {
  private readonly books = inject(BooksApi);
  private readonly reader = inject(ReaderService);
  private readonly dialogs = inject(DialogService);
  private started = false;

  /** Call once at start. */
  start(destroyRef: DestroyRef): void {
    if (this.started) return;
    this.started = true;
    let stop: (() => void) | null = null;
    let over = false;
    destroyRef.onDestroy(() => {
      over = true;
      stop?.();
    });
    void this.books
      .onOpened(() => void this.take())
      .then((unlisten) => (over ? unlisten() : (stop = unlisten)))
      .catch(() => undefined);
    void this.take();
  }

  private async take(): Promise<void> {
    try {
      const opened = await this.books.takeOpened();
      if (opened.books.length === 0) return;
      // the reader is the answer to the double click – a dialog that was open gives way
      if (this.dialogs.open() !== null) this.dialogs.close({ restoreFocus: false });
      this.reader.open(opened.categoryId, opened.books, 0);
    } catch {
      // no backend, or the files are gone: nothing to open
    }
  }
}
