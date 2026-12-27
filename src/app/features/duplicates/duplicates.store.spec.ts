import { TestBed } from '@angular/core/testing';
import {
  dupDone,
  dupGroup,
  dupMember,
  dupPair,
  dupProgress,
  FakeDuplicatesApi,
} from '../../../testing/fake-duplicates-api';
import { book } from '../../../testing/fixtures';
import { DuplicatesApi } from '../../core/duplicates/duplicates-api';
import { KeptSearch } from '../../core/duplicates/duplicates.models';
import { BookEntry } from '../../core/scan/scan.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { DuplicatesStore } from './duplicates.store';

const flush = () => new Promise((r) => setTimeout(r));

const cbz = book('a/Band 1.cbz', { size: 100, modifiedMs: 11 });
const cbr = book('b/Band 01.cbr', { format: 'cbr', size: 70, modifiedMs: 22 });
const link = book('Band 1.cbz', { size: 100, modifiedMs: 11 });
const x1 = book('x/Heft.cbz', { size: 5, modifiedMs: 1 });
const x2 = book('y/Heft.cbz', { size: 5, modifiedMs: 2 });
const named = book('z/Band-1.cbt', { format: 'cbt', size: 60, modifiedMs: 33 });
const ALL = [cbz, cbr, link, x1, x2, named];

/** g1: two formats of one book + a hard link + a name match; g2: two books nothing separates. */
const GROUPS = () => [
  dupGroup(1, [
    dupMember(cbz.id, { relation: 'similar', exact: undefined, distance: 0, look: 1, pages: 48 }),
    dupMember(cbr.id, { relation: 'similar', exact: undefined, distance: 3, look: 1, pages: 48 }),
    dupMember(link.id, { relation: 'similar', exact: undefined, sameAs: cbz.id, links: 2 }),
    dupMember(named.id, { relation: 'name', exact: undefined }),
  ]),
  dupGroup(2, [
    dupMember(x1.id, { relation: 'similar', exact: undefined, look: 1 }),
    dupMember(x2.id, { relation: 'similar', exact: undefined, look: 1 }),
  ]),
];

function setup(books: BookEntry[] = ALL, canRemove = true, markSimilar = true) {
  const api = new FakeDuplicatesApi();
  api.canRemove = canRemove;
  TestBed.configureTestingModule({ providers: [{ provide: DuplicatesApi, useValue: api }] });
  const store = TestBed.inject(DuplicatesStore);
  store.setBookSource(() => ({ categoryId: 'c1', books }));
  const settings = TestBed.inject(SettingsStore);
  // most tests look at what happens to marked copies: mark the ones with the same pages too
  settings.set('duplicates.markSimilar', markSimilar);
  return { api, store, settings };
}

const keptOf = (categoryId: string): KeptSearch => ({
  categoryId,
  threshold: 8,
  result: dupDone(GROUPS()) as KeptSearch['result'],
});

async function searched(s = setup()) {
  await s.store.start();
  s.api.emitFind(dupDone(GROUPS(), { books: 6 }));
  return s;
}

describe('DuplicatesStore – the search (design 010)', () => {
  it('starts with the stages of the settings and shows the progress', async () => {
    const { api, store, settings } = setup();
    settings.set('duplicates.name', false);
    settings.set('duplicates.threshold', 12);
    await store.start();
    expect(api.finds).toEqual([
      { categoryId: 'c1', options: { similar: true, scan: true, name: false, threshold: 12 } },
    ]);
    expect(store.phase()).toBe('starting');
    expect(store.jobId()).toBe('duplicates-1');
    api.emitFind({
      kind: 'progress',
      phase: 'hashing',
      done: 3,
      total: 6,
      currentFile: 'a/Band 1.cbz',
      elapsedMs: 5,
      phaseNo: 2,
      phases: 4,
      paused: false,
    });
    expect(store.phase()).toBe('running');
    expect(store.percent()).toBe(50);
    expect(store.progress()?.currentFile).toBe('a/Band 1.cbz');
    // a second start while it runs does nothing
    await store.start();
    expect(api.finds.length).toBe(1);
    await store.setPaused(true);
    await store.cancel();
    expect(api.calls.slice(-2)).toEqual(['pause duplicates-1', 'cancel duplicates-1']);
  });

  it('tells the time left of the phase, but no guess and nothing while paused', async () => {
    const { api, store } = setup();
    await store.start();
    api.emitFind(dupProgress({ phaseNo: 2, phases: 5, elapsedMs: 9000 }));
    expect(store.progress()).toMatchObject({ phaseNo: 2, phases: 5, elapsedMs: 9000 });
    expect(store.timeLeft()).toBeNull();
    api.emitFind(dupProgress({ remainingMs: 41 * 60_000 }));
    expect(store.timeLeft()).toBe('about 40 min');
    api.emitFind(dupProgress({ remainingMs: 130 * 60_000 }));
    expect(store.timeLeft()).toBe('about 2 h 10 min');
    api.emitFind(dupProgress({ remainingMs: 120 * 60_000 }));
    expect(store.timeLeft()).toBe('about 2 h');
    api.emitFind(dupProgress({ remainingMs: 100 }));
    expect(store.timeLeft()).toBe('less than a minute');
    api.emitFind(dupProgress({ remainingMs: 41 * 60_000, paused: true }));
    expect(store.timeLeft()).toBeNull();
  });

  it('a cancelled search is a result like any other (design 018)', async () => {
    const { api, store } = setup();
    await store.start();
    const done = dupDone(GROUPS(), { left: { hashing: 0, fingerprinting: 3 } });
    api.emitFind({ ...done, cancelled: true } as typeof done);
    expect(store.cancelled()).toBe(true);
    expect(store.hasResult()).toBe(true);
    expect(store.durationMs()).toBe(65_000);
    expect(store.stats()?.left.fingerprinting).toBe(3);
    expect(store.decisions().get(1)?.keep).toBe(cbz.id);
    expect(store.dedupeGroups().length).toBe(1);
  });

  it('a finished search is decided by the rules', async () => {
    const { store } = await searched();
    expect(store.phase()).toBe('done');
    expect(store.hasResult()).toBe(true);
    expect(store.groups().map((g) => g.id)).toEqual([1, 2]);
    expect(store.decisions().get(1)).toEqual({
      keep: cbz.id,
      reason: 'format',
      remove: [cbr.id],
      suggested: [named.id],
    });
    expect(store.decisions().get(2)?.keep).toBeNull();
    expect(store.summary()).toEqual({
      groups: 2,
      books: 5,
      toRemove: 1,
      groupsToRemove: 1,
      suggested: 1,
      bytes: 70,
      undecided: 1,
      onlyShown: 0,
    });
    expect(store.copies().map((c) => c.state)).toEqual(['keep', 'remove', 'same', 'suggested']);
  });

  it('by default only byte-identical copies are marked – the same pages are a suggestion', async () => {
    const s = await searched(setup(ALL, true, false));
    expect(s.store.decisions().get(1)).toEqual({
      keep: cbz.id,
      reason: 'format',
      remove: [],
      suggested: [cbr.id, named.id],
    });
    expect(s.store.summary().toRemove).toBe(0);
    expect(s.store.dedupeGroups()).toEqual([]);
    expect(s.store.copies().map((c) => c.state)).toEqual([
      'keep',
      'suggested',
      'same',
      'suggested',
    ]);
    // the user looked at the group and keeps the suggested book: then the others go
    s.store.keep(cbz.id);
    expect(s.store.decision()?.remove).toEqual([cbr.id, named.id]);
    // switching the setting on and applying the rules marks the similar copy, not the name match
    s.settings.set('duplicates.markSimilar', true);
    s.store.applyRules();
    expect(s.store.decision()).toMatchObject({ remove: [cbr.id], suggested: [named.id] });
  });

  it('a refused start and a failed run are shown; an older run is dropped', async () => {
    const { api, store } = setup();
    api.failWith = { code: 'job_running', message: 'x' };
    await store.start();
    expect(store.phase()).toBe('failed');
    expect(store.error()?.code).toBe('job_running');
    api.failWith = null;
    await store.start();
    const old = api.emitFind;
    old({ kind: 'failed', error: { code: 'io', message: 'x' } });
    expect(store.phase()).toBe('failed');
    await store.start();
    old(dupDone(GROUPS()));
    expect(store.phase()).toBe('starting');
    expect(store.groups()).toEqual([]);
  });

  it('without a category there is nothing to search', async () => {
    const { api, store } = setup();
    store.setBookSource(() => null);
    await store.start();
    expect(api.calls).toEqual([]);
    expect(store.phase()).toBe('idle');
  });

  it('in a browser a page loaded again joins the running search', async () => {
    const { api, store } = setup(ALL, false);
    api.attached = 'duplicates-9';
    await store.attach();
    expect(store.phase()).toBe('idle');
    api.emitFind({
      kind: 'progress',
      phase: 'fingerprinting',
      done: 1,
      total: 6,
      elapsedMs: 1,
      phaseNo: 2,
      phases: 4,
      paused: true,
    });
    expect(store.running()).toBe(true);
    expect(store.paused()).toBe(true);
    api.kept = keptOf('c1');
    store.setBookSource(() => ({ categoryId: 'c1', books: ALL, complete: true }));
    api.emitFind(dupDone(GROUPS()));
    await flush();
    expect(store.groups().length).toBe(2);
    expect(store.categoryId()).toBe('c1');
    expect(store.canRemove()).toBe(false);
  });

  it('in a browser a page opened later shows the result the server kept', async () => {
    const { api, store } = setup(ALL, false);
    api.kept = { ...keptOf('c1'), threshold: 4 };
    // the list is still being read: groups would be missing
    await store.takeKept();
    expect(store.phase()).toBe('idle');
    // another category is shown
    store.setBookSource(() => ({ categoryId: 'c2', books: ALL, complete: true }));
    await store.takeKept();
    expect(store.phase()).toBe('idle');
    store.setBookSource(() => ({ categoryId: 'c1', books: ALL, complete: true }));
    await store.takeKept();
    expect(store.hasResult()).toBe(true);
    expect(store.groups().length).toBe(2);
    expect(store.durationMs()).toBe(65_000);
    expect(store.waiting()).toBe(true);
    store.seen();
    expect(store.waiting()).toBe(false);
    // the copies are checked with the threshold of that search
    api.moveDir = '/comics/_Duplicates';
    await store.attachDedupe();
    await store.startDedupe(store.dedupeGroups(), 'move');
    expect(api.moves[0].threshold).toBe(4);
  });

  it('a kept result never replaces a search of this page', async () => {
    const { api, store } = setup(ALL, false);
    store.setBookSource(() => ({ categoryId: 'c1', books: ALL, complete: true }));
    api.kept = keptOf('c1');
    const late = store.takeKept();
    await store.start();
    await late;
    expect(store.running()).toBe(true);
    api.emitFind(dupDone([]));
    await store.takeKept();
    expect(store.groups()).toEqual([]);
  });

  it('after a lost connection the dialog finds the search or its result again', async () => {
    const { api, store } = setup(ALL, false);
    store.setBookSource(() => ({ categoryId: 'c1', books: ALL, complete: true }));
    await store.start();
    api.emitFind({ kind: 'failed', error: { code: 'backend_unavailable', message: '' } });
    expect(store.phase()).toBe('failed');
    api.kept = keptOf('c1');
    await store.reconnect();
    expect(store.groups().length).toBe(2);
    expect(store.error()).toBeNull();
  });

  it('the desktop app never asks for a kept result', async () => {
    const { api, store } = setup();
    store.setBookSource(() => ({ categoryId: 'c1', books: ALL, complete: true }));
    await store.takeKept();
    expect(api.calls).toEqual([]);
  });
});

describe('DuplicatesStore – the open part, other scans (design 018)', () => {
  it('searches only the open folder or series when asked to', async () => {
    const { api, store } = setup();
    store.setBookSource(() => ({
      categoryId: 'c1',
      books: ALL,
      part: { name: 'x', bookIds: [x1.id] },
    }));
    expect(store.part()?.name).toBe('x');
    expect(store.bookCount()).toBe(ALL.length);
    await store.start(true);
    expect(api.finds[0].bookIds).toEqual([x1.id]);
    api.emitFind(dupDone([]));
    await store.start();
    expect(api.finds[1].bookIds).toBeUndefined();
  });

  it('a book that is only shown can neither be kept, marked nor sent', async () => {
    const { api, store } = setup();
    await store.start();
    const plain = { exact: undefined } as const;
    api.emitFind(
      dupDone([
        dupGroup(
          1,
          [
            dupMember(cbz.id, { ...plain, relation: 'scan' }),
            dupMember(cbr.id, { ...plain, relation: 'scan' }),
            dupMember(named.id, { ...plain, relation: 'contained' }),
          ],
          undefined,
          [dupPair(cbz.id, cbr.id), dupPair(cbz.id, named.id, 'contained', [], [1, 0.3])],
        ),
      ]),
    );
    expect(store.copies().map((c) => c.state)).toEqual(['keep', 'suggested', 'shown']);
    store.keep(named.id);
    expect(store.decision()?.keep).toBe(cbz.id);
    store.toggle(named.id);
    store.toggle(cbr.id);
    expect(store.dedupeGroups()[0].remove).toEqual([
      { bookId: cbr.id, size: 70, modifiedMs: 22, relation: 'scan' },
    ]);
  });
});

describe('DuplicatesStore – decisions and cursor', () => {
  it('Enter keeps a copy: the others go, also the one that only shares the name', async () => {
    const { store } = await searched();
    store.keep(cbr.id);
    expect(store.decision()).toEqual({
      keep: cbr.id,
      reason: 'manual',
      remove: [cbz.id, named.id],
      suggested: [],
    });
    // another name of a file is never the one to keep
    store.keep(link.id);
    expect(store.decision()?.keep).toBe(cbr.id);
  });

  it('Space marks or spares one copy – never the kept book, never a second name', async () => {
    const { store } = await searched();
    store.toggle(named.id);
    expect(store.decision()).toMatchObject({ remove: [cbr.id, named.id], suggested: [] });
    store.toggle(cbr.id);
    expect(store.decision()?.remove).toEqual([named.id]);
    store.toggle(cbz.id);
    store.toggle(link.id);
    expect(store.decision()).toMatchObject({ keep: cbz.id, remove: [named.id] });
    // an undecided group has nothing to mark until a book is kept
    store.selectGroup(1);
    store.toggle(x1.id);
    expect(store.decision()?.remove).toEqual([]);
    store.keep(x2.id);
    expect(store.decision()).toMatchObject({ keep: x2.id, remove: [x1.id] });
  });

  it('„apply rules“ replaces what was chosen by hand, with the rules of the settings', async () => {
    const { store } = await searched();
    store.keep(cbr.id);
    store.applyRules();
    expect(store.decision()?.keep).toBe(cbz.id);
    store.setFormatOrder(['cbr', 'cbz', 'cb7', 'cbt', 'pdf']);
    store.applyRules();
    expect(store.decision()?.keep).toBe(cbr.id);
    store.setRules([
      { kind: 'format', on: false },
      { kind: 'shortestPath', on: false },
    ]);
    store.applyRules();
    expect(store.decision()?.keep).toBeNull();
  });

  it('the cursor stays inside the groups and their copies', async () => {
    const { store } = await searched();
    store.selectGroup(9);
    expect(store.groupIndex()).toBe(1);
    store.selectCopy(9);
    expect(store.copyIndex()).toBe(1);
    store.selectGroup(-3);
    expect(store.groupIndex()).toBe(0);
    expect(store.copyIndex()).toBe(0);
  });
});

describe('DuplicatesStore – removing copies', () => {
  it('names the book the search read for a copy, for the script to compare', async () => {
    const { api, store } = setup();
    await store.start();
    const scan = { relation: 'scan' as const };
    api.emitFind(
      dupDone([
        {
          ...dupGroup(1, [
            dupMember(cbz.id, { ...scan, exact: undefined }),
            dupMember(x1.id, { ...scan, exact: 1 }),
            dupMember(x2.id, { ...scan, exact: 1 }),
          ]),
          pairs: [{ a: cbz.id, b: x1.id, verdict: 'same', coverA: 1, coverB: 1, gaps: [] }],
        },
      ]),
    );
    const removed = (keep: string) => {
      store.keep(keep);
      for (const b of [cbz, x1, x2]) {
        if (b.id !== keep && !store.decision()?.remove.includes(b.id)) store.toggle(b.id);
      }
      return store.dedupeGroups()[0].remove.map((r) => [r.bookId, r.relation, r.twin?.bookId]);
    };
    expect(removed(cbz.id)).toEqual([
      [x1.id, 'scan', undefined],
      [x2.id, 'scan', x1.id],
    ]);
    // against the twin itself the bytes are compared anyway
    expect(removed(x1.id)).toEqual([
      [cbz.id, 'scan', undefined],
      [x2.id, 'identical', undefined],
    ]);
  });

  it('sends ids, the state as shown and the relation of each copy to the kept book', async () => {
    const { api, store } = await searched();
    store.toggle(named.id);
    store.selectGroup(1);
    store.keep(x1.id);
    await store.startDedupe();
    expect(api.dedupes).toEqual([
      {
        categoryId: 'c1',
        threshold: 8,
        groups: [
          {
            keep: { bookId: cbz.id, size: 100, modifiedMs: 11 },
            remove: [
              { bookId: cbr.id, size: 70, modifiedMs: 22, relation: 'similar' },
              { bookId: named.id, size: 60, modifiedMs: 33, relation: 'name' },
            ],
          },
          {
            keep: { bookId: x1.id, size: 5, modifiedMs: 1 },
            remove: [{ bookId: x2.id, size: 5, modifiedMs: 2, relation: 'similar' }],
          },
        ],
      },
    ]);
    expect(store.dedupePhase()).toBe('running');
    expect(store.dedupeProgress()).toEqual({ done: 0, total: 3, bytesFreed: 0 });
    // no path ever leaves the store
    expect(JSON.stringify(api.dedupes)).not.toContain('/lib/');
  });

  it('a new search does not hide the job that still takes copies away (review 018)', async () => {
    const { api, store } = await searched();
    await store.startDedupe();
    api.emitDedupe({ kind: 'progress', done: 0, total: 1, bytesFreed: 0, paused: false });
    await store.start();
    expect(store.dedupePhase()).toBe('running');
    await store.startDedupe();
    expect(api.dedupes).toHaveLength(1);
  });

  it('what went to the trash leaves the result; the category view is told', async () => {
    const { api, store } = await searched();
    await store.startDedupe();
    api.emitDedupe({ kind: 'progress', done: 1, total: 1, bytesFreed: 70, paused: false });
    expect(store.dedupeProgress()?.bytesFreed).toBe(70);
    api.emitDedupe({
      kind: 'done',
      removed: [cbr.id],
      skipped: [],
      coversLeft: 0,
      cancelled: false,
    });
    expect(store.dedupePhase()).toBe('done');
    expect(store.dedupeResult()).toEqual({
      removed: 1,
      skipped: [],
      coversLeft: 0,
      cancelled: false,
    });
    expect(store.removed()).toEqual({ categoryId: 'c1', ids: [cbr.id] });
    // group 1 still has the kept book and the name match
    expect(store.copies().map((c) => c.book.id)).toEqual([cbz.id, link.id, named.id]);
    expect(store.decision()).toMatchObject({ keep: cbz.id, remove: [] });
    store.dismissDedupe();
    expect(store.dedupePhase()).toBe('idle');
  });

  it('a group that lost its copies is gone; a group that lost its kept book is undecided', async () => {
    const { api, store } = await searched();
    store.selectGroup(1);
    store.keep(x1.id);
    await store.startDedupe();
    api.emitDedupe({
      kind: 'done',
      removed: [x2.id, cbz.id],
      skipped: [],
      coversLeft: 0,
      cancelled: false,
    });
    expect(store.groups().map((g) => g.id)).toEqual([1]);
    expect(store.groupIndex()).toBe(0);
    expect(store.decision()?.keep).toBeNull();
  });

  it('copies that were left are listed with their reason', async () => {
    const { api, store } = await searched();
    await store.startDedupe();
    api.emitDedupe({
      kind: 'done',
      removed: [],
      skipped: [{ bookId: cbr.id, code: 'duplicate_changed' }],
      coversLeft: 0,
      cancelled: true,
    });
    expect(store.dedupeResult()).toEqual({
      removed: 0,
      skipped: [{ bookId: cbr.id, code: 'duplicate_changed' }],
      coversLeft: 0,
      cancelled: true,
    });
    expect(store.removed()).toBeNull();
    expect(store.groups().length).toBe(2);
  });

  it('nothing marked, a browser, or a refused start: nothing is removed', async () => {
    const empty = await searched();
    empty.store.toggle(cbr.id);
    await empty.store.startDedupe();
    expect(empty.api.dedupes).toEqual([]);
    TestBed.resetTestingModule();
    const web = await searched(setup(ALL, false));
    await web.store.startDedupe();
    expect(web.api.dedupes).toEqual([]);
    TestBed.resetTestingModule();
    const refused = await searched();
    refused.api.failWith = { code: 'job_running', message: 'x' };
    await refused.store.startDedupe();
    expect(refused.store.dedupePhase()).toBe('failed');
    expect(refused.store.dedupeError()?.code).toBe('job_running');
    await flush();
  });
});
