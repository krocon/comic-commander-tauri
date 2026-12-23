import { TestBed } from '@angular/core/testing';
import { FakeBooksApi } from '../../../testing/fake-books-api';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import { FakeCoversApi } from '../../../testing/fake-covers-api';
import { FakeJobsApi } from '../../../testing/fake-jobs-api';
import { FakeReaderApi } from '../../../testing/fake-reader-api';
import { FakeScanApi } from '../../../testing/fake-scan-api';
import { book, category, config, stats } from '../../../testing/fixtures';
import { wireKeyboard } from '../../../testing/keyboard';
import { BooksApi } from '../../core/books/books-api';
import { CategoriesApi } from '../../core/categories/categories-api';
import { CoversApi } from '../../core/covers/covers-api';
import { JobsApi } from '../../core/jobs/jobs-api';
import { ReaderApi } from '../../core/reader/reader-api';
import { ScanApi } from '../../core/scan/scan-api';
import { BookEntry, ScanEvent } from '../../core/scan/scan.models';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { CategoryView } from '../category/category-view';
import { DuplicatesStore } from '../duplicates/duplicates.store';
import { ReaderService } from '../reader/reader.service';
import { GridStore, VIEW_STATE_STORE } from './grid.store';

/**
 * The grid in its view with a real table. jsdom has no layout, so sizes are stubbed: 1000 × 800,
 * covers of 200 × 300 → 5 columns. That is enough for focus, cursor, scroll position and the
 * attributes of the table's host; what the browser makes of it is checked in the E2E test.
 */
const WIDTH = 1000;
const HEIGHT = 800;
const COLS = 5;

const cleanups: (() => void)[] = [];

beforeEach(() => {
  const proto = HTMLElement.prototype;
  for (const [name, value] of [
    ['clientWidth', WIDTH],
    ['clientHeight', HEIGHT],
    // no scroll bar
    ['offsetWidth', WIDTH],
  ] as const) {
    const own = Object.getOwnPropertyDescriptor(proto, name);
    Object.defineProperty(proto, name, { configurable: true, get: () => value });
    cleanups.push(() =>
      own ? Object.defineProperty(proto, name, own) : Reflect.deleteProperty(proto, name),
    );
  }
  // jsdom has no `Element.scrollTo`
  Object.defineProperty(proto, 'scrollTo', {
    configurable: true,
    value(this: HTMLElement, _x: number, y: number) {
      this.scrollTop = y;
      this.dispatchEvent(new Event('scroll'));
    },
  });
  cleanups.push(() => Reflect.deleteProperty(proto, 'scrollTo'));
  const before = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(private readonly cb: ResizeObserverCallback) {}
    observe(): void {
      const contentRect = { width: WIDTH, height: HEIGHT };
      this.cb([{ contentRect } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve = (): void => undefined;
    disconnect = (): void => undefined;
  } as unknown as typeof ResizeObserver;
  cleanups.push(() => (globalThis.ResizeObserver = before));
});
afterEach(() => cleanups.splice(0).forEach((f) => f()));

const list = Array.from({ length: 100 }, (_, i) => book(`${String(i).padStart(3, '0')}.cbz`));

/** The view of one category, no books yet; `saved` = its remembered state. */
async function render(
  saved?: { focusId?: string; topId?: string },
  thumbsDims = [{ width: 200, height: 300, nameExtension: '' }],
) {
  const states = new Map<string, string>();
  if (saved) states.set('cc.view.c1', JSON.stringify({ v: 3, filter: '', dimIndex: 0, ...saved }));
  TestBed.configureTestingModule({
    imports: [CategoryView],
    providers: [
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: ScanApi, useClass: FakeScanApi },
      { provide: CoversApi, useClass: FakeCoversApi },
      { provide: BooksApi, useClass: FakeBooksApi },
      { provide: ReaderApi, useClass: FakeReaderApi },
      { provide: JobsApi, useClass: FakeJobsApi },
      {
        provide: VIEW_STATE_STORE,
        useValue: {
          getItem: (k: string) => states.get(k) ?? null,
          setItem: (k: string, v: string) => void states.set(k, v),
        },
      },
    ],
  });
  (TestBed.inject(CategoriesApi) as FakeCategoriesApi).loaded = {
    config: config([
      category('c1', {
        thumbsDims,
        dimIndex: 0,
      }),
    ]),
    warning: null,
  };
  await TestBed.inject(CategoriesStore).load();
  cleanups.push(wireKeyboard());
  const fixture = TestBed.createComponent(CategoryView);
  const el = fixture.nativeElement as HTMLElement;
  const update = async () => {
    // effects, the focus (a task) and a frame for the repaint
    for (let i = 0; i < 2; i++) {
      await fixture.whenStable();
      await new Promise((r) => setTimeout(r, 20));
    }
  };
  await update();
  const scan = TestBed.inject(ScanApi) as FakeScanApi;
  const emit = async (...events: ScanEvent[]) => {
    events.forEach((e) => scan.last.emit(e));
    await update();
  };
  const grid = fixture.debugElement.injector.get(GridStore);
  const table = () => el.querySelector<HTMLElement>('guiexpert-table-signal')!;
  const press = async (key: string) => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await update();
  };
  const viewport = () => table().querySelector('.ge-table-scroll-viewport')!;
  const scrollTop = () => viewport().scrollTop;
  const scrollTo = async (top: number) => {
    viewport().scrollTo(0, top);
    await update();
  };
  return { el, emit, grid, press, scan, scrollTo, scrollTop, table, update };
}

const cached = (books: BookEntry[], complete = true): ScanEvent => ({
  kind: 'cached',
  books,
  scannedAt: 1,
  stats: stats(),
  complete,
});
const started: ScanEvent = { kind: 'started', firstScan: false };
const done: ScanEvent = { kind: 'done', scannedAt: 2, stats: stats() };

describe('CoverGrid: focus when the books appear', () => {
  it('takes the focus when nothing else has it: the arrows work without a click', async () => {
    const { emit, grid, press, table } = await render();
    expect(document.activeElement).toBe(document.body);
    await emit(cached(list), started);
    expect(document.activeElement).toBe(table());
    // the focus is visible at once
    expect(grid.cursor()).toBe(0);
    expect(table().querySelectorAll('.cc-focus').length).toBe(1);
    await press('ArrowRight');
    expect(grid.cursor()).toBe(1);
  });

  it('leaves the focus where it is when something has it', async () => {
    const { el, emit, grid } = await render();
    const menu = el.querySelector<HTMLElement>('.menu-button')!;
    menu.focus();
    await emit(cached(list), started, done);
    expect(document.activeElement).toBe(menu);
    expect(grid.cursor()).toBe(-1);
  });

  it('does not take the focus again on a rescan', async () => {
    const { emit, scan, table } = await render();
    await emit(cached(list), started, done);
    table().blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', ctrlKey: true }));
    expect(scan.opened.length).toBe(2);
    await emit(cached(list), started);
    await emit({ kind: 'diff', added: [book('new.cbz')], removed: [], changed: [] }, done);
    expect(document.activeElement).toBe(document.body);
  });

  it('waits while a dialog is open', async () => {
    const { emit, table, update } = await render();
    const dialogs = TestBed.inject(DialogService);
    dialogs.show('about');
    await emit(cached(list), started, done);
    expect(document.activeElement).toBe(document.body);
    dialogs.close();
    await update();
    expect(document.activeElement).toBe(table());
  });

  it('a dialog that gives the focus back keeps it there', async () => {
    const { el, emit, update } = await render();
    const menu = el.querySelector<HTMLElement>('.menu-button')!;
    menu.focus();
    const dialogs = TestBed.inject(DialogService);
    dialogs.show('about');
    menu.blur();
    await emit(cached(list), started, done);
    dialogs.close();
    await update();
    expect(document.activeElement).toBe(menu);
  });

  it('stays below the reader and the result of the duplicate search', async () => {
    const { emit, table, update } = await render();
    const dup = TestBed.inject(DuplicatesStore);
    const reader = TestBed.inject(ReaderService);
    dup.viewOpen.set(true);
    reader.open('c1', list, 3);
    await emit(cached(list), started, done);
    expect(document.activeElement).toBe(document.body);
    reader.session.set(null);
    await update();
    expect(document.activeElement).toBe(document.body);
    dup.viewOpen.set(false);
    await update();
    expect(document.activeElement).toBe(table());
  });
});

describe('CoverGrid: the first focus keeps the restored position (design 004 E10)', () => {
  it('the saved cursor is in a later part of the cache', async () => {
    const { emit, grid, scrollTop, table } = await render({
      focusId: list[62].id,
      topId: list[60].id,
    });
    await emit(cached(list.slice(0, 50), false), started);
    expect(document.activeElement).toBe(table());
    expect(grid.focusId()).toBe(list[62].id);
    await emit({ kind: 'cachedMore', books: list.slice(50), complete: true }, done);
    expect(grid.cursor()).toBe(62);
    expect(scrollTop()).toBe((60 / COLS) * 300);
  });

  it('without a saved cursor it goes to the top book, not to the first', async () => {
    const { emit, grid, scrollTop } = await render({ topId: list[60].id });
    await emit(cached(list.slice(0, 50), false), started);
    expect(grid.cursor()).toBe(-1);
    await emit({ kind: 'cachedMore', books: list.slice(50), complete: true }, done);
    expect(grid.cursor()).toBe(60);
    expect(scrollTop()).toBe((60 / COLS) * 300);
  });

  it('the saved cursor book is gone: the top book once the scan is over', async () => {
    const { emit, grid, scrollTop } = await render({ focusId: 'gone', topId: list[60].id });
    await emit(cached(list), started);
    expect(grid.focusId()).toBe('gone');
    await emit(done);
    expect(grid.cursor()).toBe(60);
    expect(scrollTop()).toBe((60 / COLS) * 300);
  });
});

describe('CoverGrid: other cover size (design 004 E10)', () => {
  const twoSizes = [
    { width: 200, height: 300, nameExtension: '' },
    { width: 500, height: 750, nameExtension: '_xl' },
  ];

  it('a cursor scrolled out of view does not pull the view back: the top book stays', async () => {
    const { emit, grid, scrollTo, scrollTop, update } = await render(undefined, twoSizes);
    await emit(cached(list), started, done);
    expect(grid.cursor()).toBe(0);
    await scrollTo((60 / COLS) * 300);
    grid.setDim(1);
    await update();
    expect(grid.topId()).toBe(list[60].id);
    expect(scrollTop()).toBe((60 / 2) * 750);
    expect(grid.cursor()).toBe(0);
  });

  it('a cursor in view stays in view', async () => {
    const { emit, grid, scrollTo, scrollTop, update } = await render(undefined, twoSizes);
    await emit(cached(list), started, done);
    await scrollTo((60 / COLS) * 300);
    grid.focusIndex(67);
    await update();
    grid.setDim(1);
    await update();
    expect(scrollTop()).toBe(Math.floor(67 / 2) * 750);
  });
});

describe('CoverGrid: aria-activedescendant', () => {
  it('never names a cell of its own after a click – the cursor moves without the table', async () => {
    const { emit, grid, press, table, update } = await render();
    await emit(cached(list), started, done);
    const first = table().querySelector('[data-row-index="0"][data-col-index="0"]')!;
    first.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    // the table waits for a double click (150 ms)
    await new Promise((r) => setTimeout(r, 200));
    await update();
    await press('Escape');
    expect(document.activeElement).toBe(table());
    await press('ArrowRight');
    await press('ArrowRight');
    expect(grid.cursor()).toBe(2);
    expect(table().getAttribute('aria-activedescendant')).toBeNull();
  });

  it('never names a cell of its own when Tab enters the grid', async () => {
    const { emit, press, table } = await render();
    await emit(cached(list), started, done);
    table().blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    table().focus();
    await press('ArrowRight');
    expect(table().getAttribute('aria-activedescendant')).toBeNull();
  });
});
