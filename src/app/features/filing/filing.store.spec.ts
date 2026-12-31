import { TestBed } from '@angular/core/testing';
import { CategoriesApi } from '../../core/categories/categories-api';
import { FilingApi } from '../../core/filing/filing-api';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import {
  FakeFilingApi,
  filingDone,
  filingItem,
  filingPlan,
  MERGES,
  regroupPlan,
} from '../../../testing/fake-filing-api';
import { book, category, config } from '../../../testing/fixtures';
import { CategoriesStore } from '../categories/categories.store';
import { FilingStore } from './filing.store';

async function setup(prepare: (api: FakeFilingApi) => void = () => undefined) {
  TestBed.configureTestingModule({
    providers: [
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: FilingApi, useClass: FakeFilingApi },
    ],
  });
  const capi = TestBed.inject(CategoriesApi) as FakeCategoriesApi;
  capi.loaded = { config: config([category('c1'), category('c2')], 'c1'), warning: null };
  await TestBed.inject(CategoriesStore).load();
  const api = TestBed.inject(FilingApi) as FakeFilingApi;
  prepare(api);
  const store = TestBed.inject(FilingStore);
  await store.attach();
  return { api, store };
}

const a = book('Asterix 05.cbz');
const b = book('Xyzzy 01.cbz');
const plan = filingPlan({ items: [filingItem(a, 0), filingItem(b, null)] });

describe('FilingStore (design 021)', () => {
  it('does nothing without an import folder', async () => {
    const { api, store } = await setup((x) => (x.dir = null));
    expect(store.available()).toBe(false);
    await store.open('imports');
    expect([store.phase(), api.calls]).toEqual(['idle', []]);
  });

  it('looks, suggests, and carries out what was chosen', async () => {
    const { api, store } = await setup();
    await store.open('imports');
    expect(api.plans).toEqual([{ categoryId: 'c1', source: 'imports', layout: null }]);
    expect([store.phase(), store.jobId()]).toEqual(['planning', 'filing-1']);
    api.emit({
      kind: 'progress',
      step: 'reading',
      done: 1,
      total: 4,
      currentFile: 'x',
      elapsedMs: 1,
      paused: false,
    });
    expect(store.percent()).toBe(25);
    api.emit({ kind: 'planned', plan });
    expect([store.phase(), store.jobId()]).toEqual(['planned', null]);
    expect([store.settled().file, store.settled().stay]).toEqual([1, 1]);
    // opened again: the same plan, not another look
    await store.open('imports');
    expect(api.plans).toHaveLength(1);
    store.chooseBranch(1);
    expect(store.settled().orders.file).toEqual([
      { bookId: a.id, branch: 0 },
      { bookId: b.id, branch: 1 },
    ]);
    store.choose(a.id, { kind: 'stay' });
    await store.apply();
    expect(api.starts).toEqual([
      {
        planId: 'filing-1',
        orders: { file: [{ bookId: b.id, branch: 1 }], groups: [], discard: 'delete' },
      },
    ]);
    api.emit(filingDone({ filed: [b.id], skipped: [{ bookId: a.id, code: 'already_exists' }] }));
    expect(store.phase()).toBe('done');
    expect(store.changed()).toEqual({ categoryId: 'c1' });
    expect(store.nameOf(store.result()!.skipped[0])).toBe('Asterix 05.cbz');
    // closed: the next time it looks anew
    store.leave();
    await store.open('imports');
    expect(api.plans).toHaveLength(2);
  });

  it('other new folders make another plan, the choice is kept in the settings', async () => {
    const { api, store } = await setup();
    await store.open('loose');
    api.emit({ kind: 'planned', plan: { ...plan, source: 'loose' } });
    await store.setLayout('series');
    expect(api.plans.at(-1)).toEqual({ categoryId: 'c1', source: 'loose', layout: 'series' });
    expect(store.layout()).toBe('series');
  });

  it('nothing chosen, nothing to carry out – but empty folders are enough', async () => {
    const { api, store } = await setup();
    await store.open('imports');
    api.emit({ kind: 'planned', plan: { ...plan, items: [plan.items[1]] } });
    expect(store.ready()).toBe(false);
    await store.apply();
    expect(api.starts).toEqual([]);
    await store.open('empty');
    api.emit({ kind: 'planned', plan: filingPlan({ source: 'empty', folders: ['_deu2'] }) });
    expect(store.ready()).toBe(true);
    await store.apply();
    expect(api.starts[0].orders).toEqual({ file: [], groups: [], discard: 'delete' });
    // nothing removed: the view has nothing to scan
    api.emit(filingDone({ foldersLeft: 1 }));
    expect(store.changed()).toBeNull();
  });

  it('a cancelled look is no result, an error is told', async () => {
    const { api, store } = await setup();
    await store.open('imports');
    await store.cancel();
    expect(api.calls).toContain('cancel filing-1');
    api.emit(filingDone({ cancelled: true }));
    expect([store.phase(), store.cancelled(), store.result()]).toEqual(['idle', true, null]);
    api.failWith = { code: 'job_running', message: '' };
    await store.look();
    expect([store.phase(), store.error()?.code]).toEqual(['failed', 'job_running']);
  });

  it('events of an older run are dropped', async () => {
    const { api, store } = await setup();
    await store.open('imports');
    const old = api.emit;
    api.emit({ kind: 'failed', error: { code: 'io', message: '' } });
    await store.look();
    old({ kind: 'planned', plan });
    expect(store.phase()).toBe('planning');
  });

  it('a page loaded again joins the run, or finds the plan the server kept', async () => {
    const { api, store } = await setup((x) => (x.attached = 'filing-7'));
    api.emit({
      kind: 'progress',
      step: 'filing',
      done: 1,
      total: 2,
      currentFile: null,
      elapsedMs: 1,
      paused: false,
    });
    expect(store.phase()).toBe('filing');
    api.emit(filingDone({ filed: ['x'], skipped: [{ bookId: 'y', code: 'not_found' }] }));
    expect(store.changed()).toEqual({ categoryId: 'c1' });
    expect(store.nameOf(store.result()!.skipped[0])).toBeNull();
    store.leave();
    api.kept = plan;
    await store.open('imports');
    expect([store.phase(), store.kept(), api.plans.length]).toEqual(['planned', true, 0]);
    // the kept plan is about something else
    store.plan.set(null);
    await store.open('empty');
    expect(api.plans).toHaveLength(1);
  });

  describe('series folders in another order (design 022)', () => {
    const none = { area: null, undo: false };

    it('looks at the order first, asks for the area and the order, moves what is checked', async () => {
      const { api, store } = await setup();
      await store.open('regroup');
      // the order of new folders in the settings is not the one wanted here
      expect(api.plans).toEqual([
        { categoryId: 'c1', source: 'regroup', layout: null, regroup: none },
      ]);
      api.emit({ kind: 'planned', plan: regroupPlan({ area: null, shape: null, folders: [] }) });
      expect([store.phase(), store.ready()]).toEqual(['planned', false]);
      await store.setRegroupArea('a1');
      expect(api.plans.at(-1)).toMatchObject({ layout: null, regroup: { area: 'a1' } });
      api.emit({ kind: 'planned', plan: regroupPlan({ shape: null, folders: [] }) });
      await store.setRegroupShape('letters1');
      expect(api.plans.at(-1)).toMatchObject({ layout: 'letters1', regroup: { area: 'a1' } });
      api.emit({ kind: 'planned', plan: regroupPlan() });
      expect([...store.folders()]).toEqual(['f1', 'f2']);
      expect(store.ready()).toBe(true);
      // a taken one cannot be chosen
      store.toggleFolders(['f3'], true);
      store.toggleFolders(['f1'], false);
      expect([...store.folders()]).toEqual(['f2']);
      store.toggleFolders(['f1', 'f2', 'f3'], false);
      expect(store.ready()).toBe(false);
      store.toggleFolders(['f1', 'f2', 'f3'], true);
      store.toggleFolders(['f2'], false);
      await store.apply();
      expect(api.starts).toEqual([
        {
          planId: 'filing-1',
          orders: { file: [], groups: [], discard: 'delete', folders: ['f1'] },
        },
      ]);
      api.emit(filingDone({ filed: ['f1'], skipped: [{ bookId: 'f2', code: 'not_found' }] }));
      expect(store.changed()).toEqual({ categoryId: 'c1' });
      expect(store.nameOf(store.result()!.skipped[0])).toBe('_deu/b/be/Bessy');
      // looking again goes on with the rest
      await store.look();
      expect(api.plans.at(-1)).toMatchObject({ layout: 'letters1', regroup: { area: 'a1' } });
    });

    it('takes the last run back, once', async () => {
      const { api, store } = await setup();
      await store.open('regroup');
      const last = { folders: 2, area: '_deu', shape: 'letters1', startedMs: 5 } as const;
      api.emit({ kind: 'planned', plan: regroupPlan({ shape: null, folders: [], last }) });
      await store.takeBack();
      expect(api.plans.at(-1)).toMatchObject({ layout: null, regroup: { area: null, undo: true } });
      api.emit({ kind: 'planned', plan: regroupPlan({ shape: null, undo: true, last }) });
      await store.apply();
      expect(api.starts[0].orders.folders).toEqual(['f1', 'f2']);
      api.emit(filingDone({ filed: ['f1', 'f2'] }));
      await store.look();
      expect(api.plans.at(-1)).toMatchObject({ layout: null, regroup: none });
      // or not at all: another order instead
      api.emit({ kind: 'planned', plan: regroupPlan({ shape: null, undo: true, last }) });
      await store.setRegroupShape('series');
      expect(api.plans.at(-1)).toMatchObject({ layout: 'series', regroup: { undo: false } });
    });

    it('asks anew in another category', async () => {
      const { api, store } = await setup();
      await store.open('regroup');
      api.emit({ kind: 'planned', plan: regroupPlan() });
      await TestBed.inject(CategoriesStore).select('c2');
      await store.open('regroup');
      expect(api.plans.at(-1)).toEqual({
        categoryId: 'c2',
        source: 'regroup',
        layout: null,
        regroup: none,
      });
    });
  });

  describe('loose books, more than one at a time (design 023)', () => {
    const single = filingItem(a, 0);
    const nameless = (path: string, branch: number | null) =>
      filingItem(book(path), branch, { targets: [null, null] });
    const lost = [nameless('_/024 - Licht.cbz', 0), nameless('_/025 - Nacht.cbz', 0)];
    const nowhere = nameless('026 - Tag.cbz', null);
    const loose = filingPlan({
      source: 'loose',
      items: [single, ...lost, nowhere],
      merges: MERGES,
      folders: ['_deu/x'],
    });

    it('folders of one series go together, those that only look alike when asked', async () => {
      const { api, store } = await setup();
      await store.open('loose');
      api.emit({ kind: 'planned', plan: loose });
      // sure, perhaps, and one of whose books none can go
      expect([...store.folders()]).toEqual(['m1']);
      store.toggleFolders(['m1', 'm2', 'm3'], true);
      expect([...store.folders()]).toEqual(['m1', 'm2']);
      store.toggleFolders(['m1'], false);
      await store.apply();
      expect(api.starts[0].orders).toEqual({
        file: [{ bookId: a.id, branch: 0 }],
        groups: [],
        discard: 'delete',
        folders: ['m2'],
      });
      api.emit(filingDone({ filed: [a.id], skipped: [{ bookId: 'm2', code: 'already_exists' }] }));
      expect(store.nameOf(store.result()!.skipped[0])).toBe('_deu/a/at/Atlantic');
    });

    it('books whose names say no series get one by hand', async () => {
      const { api, store } = await setup();
      await store.open('loose');
      api.emit({ kind: 'planned', plan: { ...loose, merges: [] } });
      const ids = [...lost, nowhere].map((i) => i.book.id);
      store.giveSeries(ids, '  Donald Duck ', 1);
      expect(store.series().get(ids[0])).toEqual({ name: 'Donald Duck', branch: 0 });
      store.giveSeries([ids[1]], 'Micky Maus', 0);
      expect(store.filed()).toBe(4);
      await store.apply();
      // the branch asked for is the one of a book that lies in none
      expect(api.starts[0].orders.series).toEqual([
        {
          name: 'Donald Duck',
          books: [
            { bookId: ids[0], branch: 0 },
            { bookId: ids[2], branch: 1 },
          ],
        },
        { name: 'Micky Maus', books: [{ bookId: ids[1], branch: 0 }] },
      ]);
    });

    it('a series can be taken away again; another plan knows none', async () => {
      const { api, store } = await setup();
      await store.open('loose');
      api.emit({ kind: 'planned', plan: filingPlan({ source: 'loose', items: lost }) });
      expect(store.ready()).toBe(false);
      store.giveSeries([lost[0].book.id], 'Donald', 0);
      expect(store.ready()).toBe(true);
      store.giveSeries([lost[0].book.id], null, 0);
      expect(store.ready()).toBe(false);
      store.giveSeries([lost[0].book.id], 'Donald', 0);
      await store.look();
      api.emit({ kind: 'planned', plan: filingPlan({ source: 'loose', items: lost }) });
      expect(store.series().size).toBe(0);
    });

    it('empty folders alone are something to do – there and with another order', async () => {
      const { api, store } = await setup();
      await store.open('loose');
      api.emit({ kind: 'planned', plan: filingPlan({ source: 'loose', folders: ['x'] }) });
      expect(store.ready()).toBe(true);
      await store.open('regroup');
      api.emit({ kind: 'planned', plan: { ...regroupPlan({ folders: [] }), folders: ['x'] } });
      expect(store.ready()).toBe(true);
      await store.apply();
      expect(api.starts[0].orders).toMatchObject({ file: [], folders: [] });
    });

    it('takes the last run back, once', async () => {
      const { api, store } = await setup();
      await store.open('loose');
      const last = { books: 3, startedMs: 5 };
      api.emit({ kind: 'planned', plan: { ...loose, last } });
      await store.takeBack();
      const back = { categoryId: 'c1', source: 'loose', layout: null };
      expect(api.plans.at(-1)).toEqual({ ...back, regroup: { area: null, undo: true } });
      const undo = filingPlan({ source: 'loose', items: [single], last, undo: true });
      api.emit({ kind: 'planned', plan: undo });
      await store.takeBack(false);
      expect(api.plans.at(-1)).toEqual(back);
      await store.takeBack();
      api.emit({ kind: 'planned', plan: undo });
      await store.apply();
      expect(api.starts[0].orders.file).toEqual([{ bookId: a.id, branch: 0 }]);
      api.emit(filingDone({ filed: [a.id] }));
      await store.look();
      expect(api.plans.at(-1)).toEqual(back);
    });
  });

  it('a plan of another category is not carried on', async () => {
    const { api, store } = await setup();
    await store.open('imports');
    api.emit({ kind: 'planned', plan });
    await TestBed.inject(CategoriesStore).select('c2');
    await store.open('imports');
    expect(api.plans.at(-1)?.categoryId).toBe('c2');
  });
});
