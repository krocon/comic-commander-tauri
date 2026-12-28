import { CoverGrid } from '../grid/cover-grid';
import { FilingApi } from '../../core/filing/filing-api';
import { FakeFilingApi, filingDone, filingPlan } from '../../../testing/fake-filing-api';
import { FilingStore } from '../filing/filing.store';
import { DuplicatesStore } from '../duplicates/duplicates.store';
import { SettingsStore } from '../../core/settings/settings.store';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CategoriesApi } from '../../core/categories/categories-api';
import { ScanApi } from '../../core/scan/scan-api';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import { FakeScanApi } from '../../../testing/fake-scan-api';
import { CoversApi } from '../../core/covers/covers-api';
import { FakeCoversApi } from '../../../testing/fake-covers-api';
import { books, category, config, stats } from '../../../testing/fixtures';
import { CategoriesStore } from '../categories/categories.store';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoryView } from './category-view';
import { Provider } from '@angular/core';
import { BooksApi } from '../../core/books/books-api';
import { FakeBooksApi } from '../../../testing/fake-books-api';
import { FILTER_DEBOUNCE_MS, GridStore, VIEW_STATE_STORE } from '../grid/grid.store';
import { ReaderApi } from '../../core/reader/reader-api';
import { JobsApi } from '../../core/jobs/jobs-api';
import { FakeJobsApi } from '../../../testing/fake-jobs-api';
import { FakeReaderApi } from '../../../testing/fake-reader-api';
import { wireKeyboard } from '../../../testing/keyboard';
import { AppActions } from '../menus/app-actions';
import { ActionService } from '../../core/actions/action.service';
import { BackendStatus } from '../../core/backend/backend-status';
import { HOST } from '../../core/backend/host';

const flush = () => new Promise((r) => setTimeout(r));

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((f) => f()));

async function render(setup?: (api: FakeCategoriesApi) => void, providers: Provider[] = []) {
  TestBed.configureTestingModule({
    imports: [CategoryView],
    providers: [
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: ScanApi, useClass: FakeScanApi },
      { provide: CoversApi, useClass: FakeCoversApi },
      { provide: BooksApi, useClass: FakeBooksApi },
      { provide: ReaderApi, useClass: FakeReaderApi },
      { provide: JobsApi, useClass: FakeJobsApi },
      { provide: VIEW_STATE_STORE, useValue: null },
      { provide: FILTER_DEBOUNCE_MS, useValue: 1 },
      ...providers,
    ],
  });
  const api = TestBed.inject(CategoriesApi) as FakeCategoriesApi;
  setup?.(api);
  const categories = TestBed.inject(CategoriesStore);
  await categories.load();
  // keys go through the dispatcher like in the app (design 008)
  cleanups.push(wireKeyboard());
  TestBed.inject(AppActions).register();
  const fixture = TestBed.createComponent(CategoryView);
  await fixture.whenStable();
  await flush();
  const scan = TestBed.inject(ScanApi) as FakeScanApi;
  const el = fixture.nativeElement as HTMLElement;
  const update = async () => {
    await flush();
    await fixture.whenStable();
  };
  return { fixture, api, scan, el, categories, update };
}

const twoCategories = (api: FakeCategoriesApi) => {
  api.loaded = {
    config: config([category('c1'), category('c2', { title: 'Make' })]),
    warning: null,
  };
};

describe('CategoryView', () => {
  it('first start: offers ~/Comics, create and import', async () => {
    const { el, scan } = await render((api) => (api.comicsDir = '/home/me/Comics'));
    expect(el.querySelector('#first-start-title')?.textContent).toContain('No category yet');
    const buttons = [...el.querySelectorAll('.first-start button')].map((b) =>
      b.textContent?.trim(),
    );
    expect(buttons).toEqual(['Use /home/me/Comics', 'Create category…', 'Import old config…']);
    expect(scan.opened).toEqual([]);
  });

  it('opens the active category and shows cache, then the fresh state', async () => {
    const { el, scan, update, fixture } = await render(twoCategories);
    expect(scan.opened.map((o) => o.id)).toEqual(['c1']);
    scan.last.emit({
      kind: 'cached',
      books: books('b.cbz', 'a.cbz'),
      scannedAt: Date.now(),
      stats: stats(),
      complete: true,
    });
    scan.last.emit({ kind: 'started', firstScan: false });
    await update();
    const grid = fixture.debugElement.injector.get(GridStore);
    expect(grid.filtered().map((b) => b.relPath)).toEqual(['a.cbz', 'b.cbz']);
    expect(el.querySelector('app-cover-grid')).not.toBeNull();
    expect(el.querySelector('[role=status]')?.textContent).toContain('refreshing');
    scan.last.emit({ kind: 'diff', added: [], removed: [], changed: [] });
    scan.last.emit({ kind: 'done', scannedAt: Date.now(), stats: stats({ skippedDirLinks: 2 }) });
    await update();
    const status = el.querySelector('[role=status]')?.textContent ?? '';
    expect(status).toContain('2 books · updated just now · 2 linked folders skipped');
  });

  it('the tooltip of the status tells how long reading ComicInfo still takes', async () => {
    const { el, scan, update } = await render(twoCategories);
    const status = () => el.querySelector<HTMLElement>('header [role=status]')!;
    const at = (ms: number) => vi.spyOn(Date, 'now').mockReturnValue(1_000_000 + ms);
    cleanups.push(() => vi.restoreAllMocks());
    at(0);
    scan.last.emit({ kind: 'started', firstScan: false });
    scan.last.emit({ kind: 'done', scannedAt: 1, stats: stats() });
    await update();
    expect(status().hasAttribute('title')).toBe(false);
    scan.last.emit({ kind: 'metaProgress', done: 0, total: 6100 });
    await update();
    expect(status().title).toContain('not known yet');
    at(20_000);
    scan.last.emit({ kind: 'metaProgress', done: 100, total: 6100 });
    await update();
    expect(status().title).toContain('about 20 min left');
    scan.last.emit({ kind: 'metaDone', cancelled: false });
    await update();
    expect(status().hasAttribute('title')).toBe(false);
  });

  it('makes the missing covers after a scan when the setting says so (design 007 E2 → 009)', async () => {
    const { scan, update } = await render(twoCategories);
    const jobs = TestBed.inject(JobsApi) as FakeJobsApi;
    const done = () => scan.last.emit({ kind: 'done', scannedAt: Date.now(), stats: stats() });
    scan.last.emit({ kind: 'started', firstScan: true });
    done();
    await update();
    expect(jobs.calls).toEqual([]);
    TestBed.inject(SettingsStore).set('thumbs.auto', true);
    await update();
    // the scan that is shown counts at once, and only once
    expect(jobs.calls).toEqual(['start c1']);
    done();
    await update();
    expect(jobs.calls.filter((c) => c.startsWith('start'))).toEqual(['start c1']);
  });

  it('points to the settings when their file was broken (design 009)', async () => {
    const { el, update } = await render(twoCategories);
    expect(el.textContent).not.toContain('problem with the settings');
    TestBed.inject(SettingsStore).warnings.set([{ code: 'broken', key: null, file: null }]);
    await update();
    const note = [...el.querySelectorAll('.note')].find((n) =>
      n.textContent?.includes('There is a problem with the settings.'),
    )!;
    note.querySelector('button')!.click();
    expect(TestBed.inject(DialogService).open()).toBe('settings');
  });

  it('books the duplicate search moved to the trash leave the grid at once, then a scan confirms (design 010 E10)', async () => {
    const { scan, update, fixture } = await render(twoCategories);
    const list = books('a.cbz', 'b.cbz', 'c.cbz');
    scan.last.emit({ kind: 'cached', books: list, scannedAt: 1, stats: stats(), complete: true });
    scan.last.emit({ kind: 'started', firstScan: false });
    scan.last.emit({ kind: 'done', scannedAt: 2, stats: stats() });
    await update();
    const dup = TestBed.inject(DuplicatesStore);
    // the search reads the books of the shown category from the view
    expect(scan.opened.length).toBe(1);
    dup.removed.set({ categoryId: 'c1', ids: [list[1].id] });
    await update();
    const grid = fixture.debugElement.injector.get(GridStore);
    expect(grid.filtered().map((b) => b.relPath)).toEqual(['a.cbz', 'c.cbz']);
    expect(scan.opened.map((o) => o.id)).toEqual(['c1', 'c1']);
    expect(dup.removed()).toBeNull();
    // books of another category are not ours
    dup.removed.set({ categoryId: 'c2', ids: [list[0].id] });
    await update();
    expect(grid.filtered().length).toBe(2);
  });

  it('a finished scan asks for the result a server kept, and the toolbar offers it', async () => {
    const { scan, update, el } = await render(twoCategories);
    const list = books('a.cbz', 'b.cbz');
    const dup = TestBed.inject(DuplicatesStore);
    const take = vi.spyOn(dup, 'takeKept').mockResolvedValue();
    scan.last.emit({ kind: 'cached', books: list, scannedAt: 1, stats: stats(), complete: true });
    scan.last.emit({ kind: 'started', firstScan: false });
    await update();
    // the list of the cache may name books that are gone
    expect(take).not.toHaveBeenCalled();
    scan.last.emit({ kind: 'done', scannedAt: 2, stats: stats() });
    await update();
    expect(take).toHaveBeenCalledTimes(1);
    dup.waiting.set(true);
    await update();
    const button = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Duplicates: '),
    )!;
    button.click();
    expect(TestBed.inject(DialogService).open()).toBe('duplicates');
  });

  it('imports on a server with an import folder; filed books are scanned again (design 021)', async () => {
    const fake = new FakeFilingApi();
    const { scan, update, el } = await render(twoCategories, [
      { provide: FilingApi, useValue: fake },
    ]);
    const button = () => el.querySelector<HTMLButtonElement>('[data-action=import]');
    expect(button()).toBeNull();
    const filing = TestBed.inject(FilingStore);
    await filing.attach();
    await update();
    scan.last.emit({ kind: 'done', scannedAt: 2, stats: stats() });
    await update();
    button()!.click();
    await update();
    expect(TestBed.inject(DialogService).open()).toBe('filing');
    expect(fake.plans).toEqual([{ categoryId: 'c1', source: 'imports', layout: null }]);
    // while it runs the toolbar shows that, and no second button
    expect(button()).toBeNull();
    expect(el.textContent).toContain('Filing…');
    fake.emit({ kind: 'planned', plan: filingPlan({ folders: ['x'] }) });
    await filing.apply();
    fake.emit(filingDone({ foldersRemoved: 1 }));
    await update();
    expect(scan.opened.map((o) => o.id)).toEqual(['c1', 'c1']);
    expect(filing.changed()).toBeNull();
    // a scan that runs may have passed the books already: it is awaited
    filing.changed.set({ categoryId: 'c1' });
    await update();
    expect(scan.opened.length).toBe(2);
    scan.last.emit({ kind: 'done', scannedAt: 3, stats: stats() });
    await update();
    expect(scan.opened.length).toBe(3);
  });

  it('a changed category starts a new scan', async () => {
    const { scan, categories, update } = await render(twoCategories);
    await categories.select('c2');
    await update();
    expect(scan.opened.map((o) => o.id)).toEqual(['c1', 'c2']);
    // same category, other file types → scan again
    const cfg = categories.config();
    await categories.save({
      ...cfg,
      categories: cfg.categories.map((c) =>
        c.id === 'c2' ? { ...c, bookExtensions: ['.pdf'] } : c,
      ),
    });
    await update();
    expect(scan.opened.map((o) => o.id)).toEqual(['c1', 'c2', 'c2']);
  });

  it('unreachable folder: cache stays, hint instead of an error', async () => {
    const { el, scan, update } = await render(twoCategories);
    scan.last.emit({
      kind: 'cached',
      books: books('a.cbz'),
      scannedAt: 1_700_000_000_000,
      stats: stats(),
      complete: true,
    });
    scan.last.emit({ kind: 'failed', error: { code: 'not_found', message: 'x' }, cacheKept: true });
    await update();
    expect(el.querySelector('[role=status]')?.textContent).toContain('Folder not reachable');
    expect(el.querySelector('app-cover-grid')).not.toBeNull();
  });

  it('missing folder without cache: error text and „Edit category…“', async () => {
    const { el, scan, update } = await render(twoCategories);
    scan.last.emit({ kind: 'started', firstScan: true });
    scan.last.emit({
      kind: 'failed',
      error: { code: 'not_found', message: 'secret' },
      cacheKept: false,
    });
    await update();
    const status = el.querySelector('[role=status]')?.textContent ?? '';
    expect(status).toContain('The folder does not exist.');
    expect(status).not.toContain('secret');
    expect(el.textContent).toContain('Edit category…');
  });

  it('first scan can be cancelled', async () => {
    const { el, scan, update } = await render(twoCategories);
    scan.last.emit({ kind: 'started', firstScan: true });
    await update();
    const cancel = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Cancel',
    );
    cancel?.click();
    expect(scan.cancelled).toEqual(['c1']);
  });

  it('shows the grid with filter, sizes and order once there are books', async () => {
    const { el, scan, update, fixture } = await render(twoCategories);
    expect(el.querySelector('app-cover-grid')).toBeNull();
    expect(el.querySelector('input[type="search"]')).toBeNull();
    scan.last.emit({
      kind: 'cached',
      books: books('Bessy 1.cbz', 'Bessy 2.cbz', 'Hägar 1.cbz'),
      scannedAt: 1,
      stats: stats(),
      complete: true,
    });
    await update();
    expect(el.querySelector('app-cover-grid')).not.toBeNull();
    expect(el.querySelector('.toolbar')!.classList.contains('floating')).toBe(true);
    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'bessy';
    input.dispatchEvent(new Event('input'));
    await new Promise((r) => setTimeout(r, 10));
    await update();
    expect(el.querySelector('.filter .count')!.textContent!.trim()).toBe('2 / 3');
    input.value = 'nothing';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await update();
    expect(el.textContent).toContain('No book matches the filter.');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await update();
    expect(input.value).toBe('');
    const selects = [...el.querySelectorAll('select')].map((s) =>
      [...s.options].map((o) => o.textContent!.trim()),
    );
    expect(selects).toEqual([
      ['200 × 300', '800 × 1200'],
      ['Folder and name', 'File name', 'Series and number', 'Newest first', 'Largest first'],
    ]);
    const grid = fixture.debugElement.injector.get(GridStore);
    expect(grid.dimIndex()).toBe(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '-', ctrlKey: true }));
    expect(grid.dimIndex()).toBe(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true }));
    expect(document.activeElement).toBe(input);
  });

  it('puts keys typed in the grid into the filter', async () => {
    const { el, scan, update, fixture } = await render(twoCategories);
    scan.last.emit({
      kind: 'cached',
      books: books('a.cbz'),
      scannedAt: 1,
      stats: stats(),
      complete: true,
    });
    await update();
    const gridEl = el.querySelector('app-cover-grid') as HTMLElement;
    gridEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    await update();
    const grid = fixture.debugElement.injector.get(GridStore);
    expect(grid.filterText()).toBe('x');
    expect(document.activeElement).toBe(el.querySelector('input[type="search"]'));
    gridEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(grid.filterText()).toBe('');
  });

  it('Mod+R scans again, Mod+2 chooses the second category', async () => {
    const { scan, categories, update } = await render(twoCategories);
    scan.last.emit({ kind: 'done', scannedAt: 1, stats: stats() });
    await update();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', ctrlKey: true }));
    await update();
    expect(scan.opened.map((o) => o.id)).toEqual(['c1', 'c1']);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '2', ctrlKey: true }));
    await update();
    expect(categories.active()?.id).toBe('c2');
  });

  it('keys are left alone while a dialog is open', async () => {
    const { scan, update } = await render(twoCategories);
    scan.last.emit({ kind: 'done', scannedAt: 1, stats: stats() });
    TestBed.inject(DialogService).show('categories');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', ctrlKey: true }));
    await update();
    expect(scan.opened.length).toBe(1);
  });

  describe('in a browser (design 016)', () => {
    it('the covers run below the menu bar too: toolbar and grid leave room for it', async () => {
      const { scan, update, fixture } = await render(twoCategories, [
        { provide: HOST, useValue: 'web' },
      ]);
      scan.last.emit({
        kind: 'cached',
        books: books('a.cbz'),
        scannedAt: 1,
        stats: stats(),
        complete: true,
      });
      await update();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.style.getPropertyValue('--menu-inset')).toBe('28px');
      expect(host.style.getPropertyValue('--grid-top')).toBe('84px');
      const grid = fixture.debugElement.query((d) => d.name === 'app-cover-grid');
      expect((grid.componentInstance as CoverGrid).top()).toBe(84);
    });

    it('tells when the server was started again and offers to load the page again', async () => {
      const { el, update } = await render(twoCategories, [{ provide: HOST, useValue: 'web' }]);
      expect(el.textContent).not.toContain('started again');
      const backend = TestBed.inject(BackendStatus);
      const reload = vi.spyOn(backend, 'reload').mockImplementation(() => undefined);
      backend.restarted.set(true);
      await update();
      const note = [...el.querySelectorAll('.note')].find((n) =>
        n.textContent?.includes('The server was started again'),
      )!;
      expect(note.getAttribute('role')).toBe('status');
      note.querySelector('button')!.click();
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('offers the download of a book instead of the programs of the desktop', async () => {
      const { scan, update } = await render(twoCategories, [{ provide: HOST, useValue: 'web' }]);
      scan.last.emit({
        kind: 'cached',
        books: books('Hägar 1.cbz'),
        scannedAt: 1,
        stats: stats(),
        complete: true,
      });
      await update();
      const actions = TestBed.inject(ActionService);
      expect(actions.available('book.download')).toBe(true);
      for (const desktop of ['book.openExternal', 'book.reveal', 'book.copyPath', 'app.quit']) {
        expect(actions.available(desktop), desktop).toBe(false);
      }
    });

    it('the desktop app offers its programs and no download', async () => {
      const { scan, update } = await render(twoCategories, [
        { provide: HOST, useValue: 'desktop' },
      ]);
      scan.last.emit({
        kind: 'cached',
        books: books('Hägar 1.cbz'),
        scannedAt: 1,
        stats: stats(),
        complete: true,
      });
      await update();
      const actions = TestBed.inject(ActionService);
      expect(actions.available('book.download')).toBe(false);
      for (const desktop of ['book.openExternal', 'book.reveal', 'book.copyPath', 'app.quit']) {
        expect(actions.available(desktop), desktop).toBe(true);
      }
    });
  });
});
