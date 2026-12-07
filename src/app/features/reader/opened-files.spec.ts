import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BooksApi } from '../../core/books/books-api';
import { ReaderApi } from '../../core/reader/reader-api';
import { FakeBooksApi } from '../../../testing/fake-books-api';
import { FakeReaderApi } from '../../../testing/fake-reader-api';
import { books } from '../../../testing/fixtures';
import { DialogService } from '../../shared/dialog/dialog.service';
import { OpenedFiles } from './opened-files';
import { ReaderService } from './reader.service';

const flush = () => new Promise((r) => setTimeout(r));

function setup() {
  TestBed.configureTestingModule({
    providers: [
      { provide: BooksApi, useClass: FakeBooksApi },
      { provide: ReaderApi, useClass: FakeReaderApi },
    ],
  });
  return {
    api: TestBed.inject(BooksApi) as FakeBooksApi,
    reader: TestBed.inject(ReaderService),
    dialogs: TestBed.inject(DialogService),
    opened: TestBed.inject(OpenedFiles),
    destroyRef: TestBed.inject(DestroyRef),
  };
}

describe('OpenedFiles – „Open with Comic Commander“ (design 012 E1)', () => {
  it('opens what the system handed over at the start in the reader', async () => {
    const s = setup();
    const list = books('Hägar 01 🦸.cbz', 'Hägar 02.cbz');
    s.api.opened = { categoryId: 'c0000000f11e5', books: list };
    s.opened.start(s.destroyRef);
    await flush();
    expect(s.reader.session()).toEqual({ categoryId: 'c0000000f11e5', books: list, index: 0 });
    // taken once
    s.opened.start(s.destroyRef);
    await flush();
    expect(s.api.calls.filter((c) => c === 'takeOpened').length).toBe(1);
  });

  it('nothing handed over: the app starts with its covers', async () => {
    const s = setup();
    s.opened.start(s.destroyRef);
    await flush();
    expect(s.reader.session()).toBeNull();
  });

  it('files that arrive while the app runs open too – a dialog gives way', async () => {
    const s = setup();
    s.opened.start(s.destroyRef);
    await flush();
    s.dialogs.show('settings');
    s.api.opened = { categoryId: 'c0000000f11e5', books: books('Later.cbz') };
    s.api.announceOpened();
    await flush();
    expect(s.dialogs.open()).toBeNull();
    expect(s.reader.session()?.books.map((b) => b.name)).toEqual(['Later.cbz']);
  });

  it('a backend that fails opens nothing and breaks nothing', async () => {
    const s = setup();
    s.api.failWith = { code: 'backend_unavailable', message: 'x' };
    s.opened.start(s.destroyRef);
    await flush();
    expect(s.reader.session()).toBeNull();
  });
});
