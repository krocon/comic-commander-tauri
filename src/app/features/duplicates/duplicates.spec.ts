import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  dupDone,
  dupGroup,
  dupMember,
  dupPair,
  dupProgress,
  FakeDuplicatesApi,
} from '../../../testing/fake-duplicates-api';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import { FakeCoversApi } from '../../../testing/fake-covers-api';
import { FakeReaderApi } from '../../../testing/fake-reader-api';
import { book, category, config } from '../../../testing/fixtures';
import { HOST } from '../../core/backend/host';
import { CategoriesApi } from '../../core/categories/categories-api';
import { CoversApi } from '../../core/covers/covers-api';
import { DuplicatesApi } from '../../core/duplicates/duplicates-api';
import { ReaderApi } from '../../core/reader/reader-api';
import { SettingsStore } from '../../core/settings/settings.store';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { ReaderService } from '../reader/reader.service';
import { DedupeDialog } from './dedupe-dialog';
import { DedupeScriptDialog } from './dedupe-script-dialog';
import { SCRIPT_PATHS_KEY } from './script-memory';
import { DuplicatesView } from './duplicates-view';
import { DuplicatesStore } from './duplicates.store';
import { FindDuplicatesDialog } from './find-duplicates-dialog';

const flush = () => new Promise((r) => setTimeout(r));

const cbz = book('a/Band 1.cbz', { size: 100, modifiedMs: 11 });
const cbr = book('b/<i>Band<i> 01.cbr', { format: 'cbr', size: 2 * 1024 * 1024, modifiedMs: 22 });
const x1 = book('x/Heft.cbz', { size: 5, modifiedMs: 1 });
const x2 = book('y/Heft.cbz', { size: 5, modifiedMs: 2 });
const GROUPS = () => [
  dupGroup(1, [
    dupMember(cbz.id, { relation: 'similar', exact: undefined, distance: 0, look: 1, pages: 48 }),
    dupMember(cbr.id, {
      relation: 'similar',
      exact: undefined,
      distance: 3,
      look: 1,
      pages: 48,
      width: 1988,
      height: 3056,
      container: 'zip',
    }),
  ]),
  dupGroup(
    2,
    [
      dupMember(x1.id, { relation: 'scan', exact: undefined }),
      dupMember(x2.id, { relation: 'scan', exact: undefined }),
    ],
    undefined,
    [dupPair(x1.id, x2.id, 'same', [['middle', 1, 1]], [0.95, 0.95])],
  ),
];

async function setup(canRemove = true) {
  const api = new FakeDuplicatesApi();
  api.canRemove = canRemove;
  TestBed.configureTestingModule({
    providers: [
      { provide: DuplicatesApi, useValue: api },
      { provide: HOST, useValue: canRemove ? 'desktop' : 'web' },
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: CoversApi, useClass: FakeCoversApi },
      { provide: ReaderApi, useClass: FakeReaderApi },
    ],
  });
  (TestBed.inject(CategoriesApi) as FakeCategoriesApi).loaded = {
    config: config([category('c1', { title: 'Comics' })]),
    warning: null,
  };
  await TestBed.inject(CategoriesStore).load();
  const store = TestBed.inject(DuplicatesStore);
  store.setBookSource(() => ({ categoryId: 'c1', books: [cbz, cbr, x1, x2] }));
  // the copies with the same pages are marked in these tests (off by default, see the store spec)
  TestBed.inject(SettingsStore).set('duplicates.markSimilar', true);
  return { api, store, dialogs: TestBed.inject(DialogService) };
}

async function withResult(canRemove = true) {
  const s = await setup(canRemove);
  await s.store.start();
  s.api.emitFind(dupDone(GROUPS(), { books: 4, notComparable: 2 }));
  return s;
}

function mount<T>(type: new (...a: never[]) => T) {
  const fixture = TestBed.createComponent(type as never);
  document.body.appendChild(fixture.nativeElement);
  const el = fixture.nativeElement as HTMLElement;
  const update = async () => {
    await flush();
    await fixture.whenStable();
  };
  const button = (name: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === name,
    );
  return { fixture, el, update, button };
}

describe('FindDuplicatesDialog', () => {
  it('offers the stages and the rules, starts, shows progress and the way to the result', async () => {
    const { api, store, dialogs } = await setup();
    dialogs.show('duplicates');
    const { el, update, button } = mount(FindDuplicatesDialog);
    await update();
    expect(el.querySelector('[role=dialog]')).not.toBeNull();
    expect(el.textContent).toContain('Looks for books of “Comics”');
    // what most people never touch is folded away
    expect(el.querySelector('.rules')).toBeNull();
    const advanced = el.querySelector<HTMLButtonElement>('.advanced')!;
    expect(advanced.getAttribute('aria-expanded')).toBe('false');
    advanced.click();
    await update();
    expect(advanced.getAttribute('aria-expanded')).toBe('true');
    // only the content scrolls, never the buttons: they stay in reach in a small window
    expect(el.querySelector('.body .rules')).not.toBeNull();
    expect(el.querySelector('.footer')).not.toBeNull();
    expect(el.querySelector('.body .footer')).toBeNull();
    const checks = [...el.querySelectorAll<HTMLInputElement>('fieldset input[type=checkbox]')];
    expect(checks[0].disabled && checks[0].checked).toBe(true);
    expect(checks[2].checked).toBe(true);
    checks[3].click();
    expect(TestBed.inject(SettingsStore).get('duplicates.name')).toBe(false);
    // another scan with nearly all pages is marked (1.4.1), unless switched off
    expect(checks[5].checked).toBe(true);
    const mark = checks[4];
    expect(mark.checked).toBe(true);
    mark.click();
    expect(TestBed.inject(SettingsStore).get('duplicates.markSimilar')).toBe(false);
    button('Search')!.click();
    await update();
    expect(api.finds[0].options).toEqual({
      similar: true,
      scan: true,
      name: false,
      threshold: 8,
    });
    api.emitFind({
      kind: 'progress',
      phase: 'fingerprinting',
      done: 1,
      total: 4,
      currentFile: 'a/Band 1.cbz',
      elapsedMs: 1,
      phaseNo: 2,
      phases: 4,
      paused: false,
    });
    await update();
    expect(el.querySelector('[role=status]')?.textContent).toContain('Comparing first pages…');
    expect(el.querySelector('progress')?.getAttribute('max')).toBe('4');
    expect(el.textContent).toContain('1 / 4');
    button('Pause')!.click();
    button('Cancel')!.click();
    await update();
    expect(api.calls.slice(-2)).toEqual(['pause duplicates-1', 'cancel duplicates-1']);
    api.emitFind(dupDone(GROUPS(), { books: 4, notComparable: 2 }));
    await update();
    expect(el.querySelector('.result')?.textContent).toContain('2 groups with 4 books found.');
    expect(store.summary().toRemove).toBe(0);
    expect(el.querySelector('.result')?.textContent).toContain('2 books could not be compared');
    // the next step is the main button, on the right and focused; searching again is on the left
    const foot = [...el.querySelectorAll('.footer button')].map((b) => b.textContent?.trim());
    expect(foot).toEqual(['Search again', 'Close', 'Show 2 groups']);
    expect(button('Show 2 groups')!.classList).toContain('primary');
    expect(button('Search again')!.classList).not.toContain('primary');
    expect(document.activeElement).toBe(button('Show 2 groups'));
    button('Show 2 groups')!.click();
    expect(dialogs.open()).toBeNull();
    expect(store.viewOpen()).toBe(true);
  });

  it('shows phase, duration and time left; a cancelled search says what is missing', async () => {
    const { api, store, dialogs } = await setup();
    dialogs.show('duplicates');
    const { el, update, button } = mount(FindDuplicatesDialog);
    await update();
    button('Search')!.click();
    await update();
    api.emitFind(
      dupProgress({ phaseNo: 2, phases: 4, elapsedMs: 4_320_000, remainingMs: 2_400_000 }),
    );
    await update();
    expect(el.querySelector('.times')?.textContent?.trim()).toBe(
      'Phase 2 of 4 · Duration 1:12:00 · about 40 min left in this phase',
    );
    // the live region does not speak with every event
    expect(el.querySelector('[role=status]')?.textContent).not.toContain('left');
    const done = dupDone(GROUPS(), { books: 9, left: { hashing: 0, fingerprinting: 5 } });
    api.emitFind({ ...done, cancelled: true } as typeof done);
    await update();
    const result = el.querySelector('.result')?.textContent;
    expect(result).toContain(
      'result is not complete: 5 books not opened, other scans not looked for.',
    );
    expect(result).toContain('Duration 1:05');
    expect(button('Show 2 groups')).toBeDefined();
    // the view and the confirmation say it, too
    store.viewOpen.set(true);
    const view = mount(DuplicatesView);
    await view.update();
    expect(view.el.textContent).toContain('5 books not opened');
    dialogs.show('dedupe');
    const ask = mount(DedupeDialog);
    await ask.update();
    expect(ask.el.textContent).toContain('there may be a better copy');
  });

  it('the rules can be switched off and reordered, the formats preferred', async () => {
    const { store, dialogs } = await setup();
    dialogs.show('duplicates');
    TestBed.inject(DuplicatesStore).advanced.set(true);
    const { el, update } = mount(FindDuplicatesDialog);
    await update();
    const label = (text: string) => el.querySelector<HTMLButtonElement>(`[aria-label="${text}"]`)!;
    expect(label('Move “No pages missing” up').disabled).toBe(true);
    label('Move “The preferred format” up').click();
    await update();
    label('Move “The preferred format” up').click();
    await update();
    label('Move “The preferred format” up').click();
    await update();
    expect(
      store
        .rules()
        .slice(0, 2)
        .map((r) => r.kind),
    ).toEqual(['format', 'complete']);
    const first = el.querySelector<HTMLInputElement>('.rules input')!;
    first.click();
    expect(store.rules()[0]).toEqual({ kind: 'format', on: false });
    label('Prefer PDF more').click();
    await update();
    expect(store.formatOrder()).toEqual(['cbz', 'cbr', 'cb7', 'pdf', 'cbt']);
  });

  it('tells a refused start in words', async () => {
    const { api, dialogs } = await setup();
    api.failWith = { code: 'job_running', message: 'secret' };
    dialogs.show('duplicates');
    const { el, update, button } = mount(FindDuplicatesDialog);
    await update();
    button('Search')!.click();
    await update();
    expect(el.querySelector('[role=alert]')?.textContent).toBe('This job is running already.');
  });
});

describe('FindDuplicatesDialog – scope and name style (design 018)', () => {
  it('offers the open folder and searches only there', async () => {
    const { api, store, dialogs } = await setup();
    store.setBookSource(() => ({
      categoryId: 'c1',
      books: [cbz, cbr, x1, x2],
      part: { name: 'x', bookIds: [x1.id, x2.id] },
    }));
    dialogs.show('duplicates');
    const { el, update, button } = mount(FindDuplicatesDialog);
    await update();
    const radios = [...el.querySelectorAll<HTMLInputElement>('input[type=radio]')];
    expect(radios.map((r) => r.parentElement?.textContent?.trim())).toEqual([
      'The whole category (4 books)',
      'Only “x” (2 books)',
    ]);
    expect(el.querySelector('select')).toBeNull();
    // who opened a series means the series
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
    button('Search')!.click();
    await update();
    expect(el.querySelector('.where')?.textContent?.trim()).toBe('Only “x” (2 books)');
    expect(api.finds[0].bookIds).toEqual([x1.id, x2.id]);
    api.emitFind(dupDone([], { scanNotComparable: 3 }));
    await update();
    expect(el.textContent).toContain('3 books could not be compared page by page');
    expect(el.textContent).not.toContain('The search could not');
    el.querySelector<HTMLButtonElement>('.advanced')!.click();
    await update();
    expect(el.querySelectorAll('input[type=radio]').length).toBe(2);
    const style = [...el.querySelectorAll('select')].at(-1)!;
    style.value = 'spaces';
    style.dispatchEvent(new Event('change'));
    expect(TestBed.inject(SettingsStore).get('duplicates.nameStyle')).toBe('spaces');
  });

  it.each([
    ['partly', 'the next one reads some books again'],
    ['none', 'the next one starts over'],
  ] as const)('says when the work of the search could not be saved: %s', async (kept, text) => {
    const { api, dialogs } = await setup();
    dialogs.show('duplicates');
    const { el, update, button } = mount(FindDuplicatesDialog);
    await update();
    button('Search')!.click();
    await update();
    api.emitFind(dupDone([], { cacheKept: kept }));
    await update();
    expect(el.textContent).toContain(text);
  });
});

describe('DuplicatesView', () => {
  it('lists the groups and shows the copies with state, facts and covers – names as text', async () => {
    const { store } = await withResult();
    store.viewOpen.set(true);
    const { el, update } = mount(DuplicatesView);
    await update();
    expect(el.querySelector('#cc-dup-title')?.textContent).toBe('Duplicates · Comics');
    expect(el.querySelector('.summary')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '2 groups, 4 books · 1 to remove from 1 group (2 MB) · 1 undecided',
    );
    const groups = el.querySelector<HTMLElement>('.groups')!;
    expect(groups.getAttribute('role')).toBe('listbox');
    expect(document.activeElement).toBe(groups);
    const options = [...groups.querySelectorAll('[role=option]')];
    expect(options.map((o) => o.getAttribute('aria-label'))).toEqual([
      'Band 1, same first pages, 2 books, decided',
      'Heft, same volume, 2 books, undecided',
    ]);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    const copies = [...el.querySelectorAll<HTMLElement>('.copy')];
    expect(copies.map((c) => c.querySelector('.state')?.textContent)).toEqual([
      'Stays – because: the preferred format',
      'To be removed',
    ]);
    expect(copies[1].querySelector('.file')?.textContent).toBe('<i>Band<i> 01.cbr');
    expect(copies[1].querySelector('.file i')).toBeNull();
    const facts = copies[1].querySelector('.facts')!.textContent!;
    expect(facts).toContain('CBR · 2 MB');
    expect(facts).toContain('is ZIP inside');
    expect(facts).toContain('48 pages');
    expect(facts).toContain('1,988 × 3,056 px');
    expect(facts).toContain('differs by 3 of 64');
    expect(facts).toContain('42.7 KB per page');
    expect(el.querySelector('.differences')).toBeNull();
    expect(copies[0].querySelector('img')?.getAttribute('src')).toContain(cbz.id);
    expect(el.querySelector('.copies')?.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('tells the differences of two scans in words', async () => {
    const { api, store } = await setup();
    await store.start();
    const plain = { exact: undefined, medianWidth: 1920, medianHeight: 2719 } as const;
    api.emitFind(
      dupDone([
        dupGroup(
          1,
          [
            dupMember(cbz.id, { ...plain, relation: 'scan' }),
            dupMember(cbr.id, { ...plain, relation: 'scan' }),
            dupMember(x1.id, { ...plain, relation: 'contained' }),
          ],
          undefined,
          [
            dupPair(
              cbz.id,
              cbr.id,
              'same',
              [
                ['middle', 1, 1],
                ['end', 0, 2],
              ],
              [0.96, 0.94],
            ),
            dupPair(cbz.id, x1.id, 'contained', [['end', 0, 90]], [1, 0.34]),
          ],
        ),
      ]),
    );
    const { el, update } = mount(DuplicatesView);
    await update();
    const told = () =>
      [...el.querySelectorAll('.copy')].map((c) =>
        [...c.querySelectorAll('.differences span')].map((s) => s.textContent),
      );
    expect(told()).toEqual([
      [
        '96 % of its pages are in “<i>Band<i> 01”',
        '1 page differs in the middle',
        '2 pages missing here, at the end',
      ],
      [
        '94 % of its pages are in the kept copy',
        '1 page differs in the middle',
        '2 pages only here, at the end',
      ],
      [
        'contains “Band 1”',
        '34 % of its pages are in the kept copy',
        '90 pages only here, at the end',
      ],
    ]);
    expect(el.textContent).toContain('1,920 × 2,719 px (median)');
    const last = el.querySelectorAll('.copy')[2];
    expect(last.querySelector('.state')?.textContent).toBe('No copy – only shown');
    expect([...last.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual([
      'Read',
    ]);
  });

  it('is driven by the keyboard: groups, copies, keep, mark, delete, close', async () => {
    const { store, dialogs } = await withResult();
    store.viewOpen.set(true);
    const { el, update } = mount(DuplicatesView);
    await update();
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      (document.activeElement ?? el).dispatchEvent(e);
      return e;
    };
    press('ArrowDown');
    expect(store.groupIndex()).toBe(1);
    expect(store.decision()?.keep).toBeNull();
    press('ArrowRight');
    expect(store.copyIndex()).toBe(1);
    expect(document.activeElement).toBe(el.querySelector('.copies'));
    // Space without a kept book marks nothing; Enter keeps the copy under the cursor
    press(' ');
    expect(store.decision()?.remove).toEqual([]);
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(store.decision()).toMatchObject({ keep: x2.id, remove: [x1.id], reason: 'manual' });
    press('ArrowLeft');
    press(' ');
    expect(store.decision()?.remove).toEqual([]);
    press(' ');
    expect(store.decision()?.remove).toEqual([x1.id]);
    await update();
    expect(el.querySelector('.copy.is-keep .state')?.textContent).toBe('Stays – chosen by you');
    press('ArrowUp');
    expect(store.groupIndex()).toBe(0);
    press('Delete');
    expect(dialogs.open()).toBe('dedupe');
    // a dialog above owns the keys
    press('Escape');
    expect(store.viewOpen()).toBe(true);
    dialogs.close();
    press('Escape');
    expect(store.viewOpen()).toBe(false);
  });

  it('buttons do the same; „Read“ opens the copies of the group in the reader', async () => {
    const { store } = await withResult();
    store.viewOpen.set(true);
    const { el, update, button } = mount(DuplicatesView);
    await update();
    const second = el.querySelectorAll<HTMLElement>('.copy')[1];
    const inCopy = (name: string) =>
      [...second.querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.textContent?.trim() === name,
      )!;
    inCopy('Do not remove').click();
    await update();
    expect(store.decision()?.remove).toEqual([]);
    inCopy('Keep this one').click();
    await update();
    expect(store.decision()).toMatchObject({ keep: cbr.id, remove: [cbz.id] });
    expect(button('Apply rules')).toBeUndefined();
    button('More…')!.click();
    await update();
    button('Apply rules')!.click();
    await update();
    expect(store.decision()?.keep).toBe(cbz.id);
    inCopy('Read').click();
    expect(TestBed.inject(ReaderService).session()).toEqual({
      categoryId: 'c1',
      books: [cbz, cbr],
      index: 1,
    });
  });

  it('in a browser no way to the trash – but marks, for the script (design 018 C.4)', async () => {
    const { store, dialogs } = await withResult(false);
    store.viewOpen.set(true);
    const { el, update } = mount(DuplicatesView);
    await update();
    expect(el.querySelector('.help')?.textContent).toContain(
      'This server has no folder for duplicates',
    );
    expect([...el.querySelectorAll('.copy .state')].map((s) => s.textContent)).toEqual([
      'Stays – because: the preferred format',
      'To be removed',
    ]);
    expect(el.querySelector('.summary')?.textContent).toContain('1 to remove from 1 group (2 MB)');
    expect([...el.querySelectorAll('.copy button')].map((b) => b.textContent?.trim())).toEqual([
      'Read',
      'Keep this one',
      'Do not remove',
      'Read',
    ]);
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Export script…')!
      .click();
    expect(dialogs.open()).toBe('dedupeScript');
    dialogs.close();
    expect([...el.querySelectorAll('button')].some((b) => /trash/i.test(b.textContent ?? ''))).toBe(
      false,
    );
    el.querySelector<HTMLElement>('.groups')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }),
    );
    expect(dialogs.open()).toBeNull();
  });

  it('one button cleans up and says how much; rules and script wait behind “More”', async () => {
    const { store, dialogs } = await withResult();
    store.viewOpen.set(true);
    const { el, update, button } = mount(DuplicatesView);
    await update();
    const bar = () => [...el.querySelectorAll('.bar button')].map((b) => b.textContent?.trim());
    expect(bar()).toEqual(['More…', 'Close', 'Clean up 1 copy from 1 group (2 MB)…']);
    button('More…')!.click();
    await update();
    expect(bar().slice(0, 4)).toEqual(['Rules…', 'Apply rules', 'Export script…', 'Less']);
    button('Clean up 1 copy from 1 group (2 MB)…')!.click();
    expect(dialogs.open()).toBe('dedupe');
    // the way to the rules leads to the rules
    button('Rules…')!.click();
    expect(dialogs.open()).toBe('duplicates');
    expect(store.advanced()).toBe(true);
  });

  it('the button of a server counts only what it moves', async () => {
    const { api, store } = await withResult(false);
    api.moveDir = '/comics/_Duplicates';
    await store.attachDedupe();
    store.viewOpen.set(true);
    const { el, update } = mount(DuplicatesView);
    await update();
    // the marked copy has only the same first pages: not certain
    expect(store.summary().toRemove).toBe(1);
    expect(el.querySelector('.bar .primary')?.textContent?.trim()).toBe('Clean up…');
  });
});

describe('DedupeDialog', () => {
  it('says what goes and what stays, asks once, shows progress and the outcome', async () => {
    const { api, store, dialogs } = await withResult();
    dialogs.show('dedupe');
    const { el, update, button } = mount(DedupeDialog);
    await update();
    expect(el.querySelector('[role=alertdialog]')).not.toBeNull();
    expect(el.querySelector('#cc-dedupe-intro')?.textContent).toContain(
      '1 book from 1 group go to the trash (2 MB)',
    );
    const lines = el.querySelector('.groups')!;
    expect(lines.textContent).toContain('a/Band 1.cbz – stays');
    expect(lines.textContent).toContain('b/<i>Band<i> 01.cbr – to the trash');
    expect(lines.querySelector('i')).toBeNull();
    expect(el.textContent).toContain('1 group without a decision is left as it is.');
    // the safe button has the focus
    expect(document.activeElement?.textContent?.trim()).toBe('Cancel');
    expect(api.dedupes).toEqual([]);
    // what the dialog showed is what is sent – whatever the marks are by now (review 010)
    store.keep(cbr.id);
    button('Move 1 to the trash')!.click();
    await update();
    expect(api.dedupes.length).toBe(1);
    expect(
      api.dedupes[0].groups.map((g) => [g.keep.bookId, g.remove.map((r) => r.bookId)]),
    ).toEqual([[cbz.id, [cbr.id]]]);
    api.emitDedupe({
      kind: 'progress',
      done: 1,
      total: 1,
      bytesFreed: 2 * 1024 * 1024,
      paused: false,
    });
    await update();
    expect(el.querySelector('progress')?.getAttribute('max')).toBe('1');
    api.emitDedupe({
      kind: 'done',
      removed: [],
      skipped: [{ bookId: cbr.id, code: 'duplicate_changed' }],
      coversLeft: 2,
      cancelled: false,
    });
    await update();
    expect(el.textContent).toContain('2 cover images next to them could not go along.');
    expect(el.textContent).toContain('Nothing was moved to the trash.');
    expect(el.querySelector('.skipped')?.textContent).toContain(
      'b/<i>Band<i> 01.cbr – The file has changed since the search or is no exact copy after all – it was left where it is.',
    );
    button('Close')!.click();
    expect(dialogs.open()).toBeNull();
    expect(store.dedupePhase()).toBe('idle');
  });

  it('cancel changes nothing', async () => {
    const { api, dialogs } = await withResult();
    dialogs.show('dedupe');
    const { update, button } = mount(DedupeDialog);
    await update();
    button('Cancel')!.click();
    expect(api.dedupes).toEqual([]);
    expect(dialogs.open()).toBeNull();
  });

  it('moves into a folder that must be chosen first', async () => {
    const { api, store, dialogs } = await withResult();
    dialogs.show('dedupe');
    const { el, update, button } = mount(DedupeDialog);
    await update();
    el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await update();
    const go = () => button('Move 1 to the duplicates folder')!;
    expect(go().disabled).toBe(true);
    expect(el.textContent).toContain('No folder chosen yet.');
    button('Choose folder…')!.click();
    await update();
    await update();
    expect(store.moveDir()).toBe('/picked/folder');
    expect(el.textContent).toContain('Folder: /picked/folder');
    go().click();
    await update();
    await update();
    expect(api.dedupes).toEqual([]);
    expect(api.moves.length).toBe(1);
    api.emitDedupe({
      kind: 'done',
      removed: [cbr.id],
      skipped: [],
      coversLeft: 0,
      cancelled: false,
    });
    await update();
    expect(el.textContent).toContain('1 book moved to the duplicates folder');
  });
});

describe('a server that moves copies (design 018 C.3)', () => {
  it('offers only its folder, and only certain copies', async () => {
    const { api, store, dialogs } = await withResult(false);
    expect(store.canRemove()).toBe(false);
    api.moveDir = '/comics/_dup';
    expect(await store.attachDedupe()).toBe(false);
    expect(store.canRemove()).toBe(true);
    // the marked copy is only similar: nothing is certain
    dialogs.show('dedupe');
    const { el, update, button } = mount(DedupeDialog);
    await update();
    expect(el.querySelector('input[type=radio]')).toBeNull();
    expect(el.textContent).toContain('Folder: /comics/_dup');
    expect(el.textContent).toContain('1 book is not included');
    expect(button('Move 0 to the duplicates folder')!.disabled).toBe(true);
    // no trash, whoever asks
    await store.startDedupe(store.dedupeGroups(), 'trash');
    expect(api.dedupes).toEqual([]);
  });

  it('a page loaded again joins the job that runs', async () => {
    const { api, store } = await withResult(false);
    api.moveDir = '/comics/_dup';
    api.attachedDedupe = 'dedupe-9';
    expect(await store.attachDedupe()).toBe(true);
    api.emitDedupe({ kind: 'progress', done: 1, total: 3, bytesFreed: 5, paused: false });
    expect([store.dedupePhase(), store.dedupeWay()]).toEqual(['running', 'move']);
    store.cancelDedupe();
    expect(api.calls).toContain('cancel dedupe-9');
  });
});

describe('DedupeScriptDialog (design 018 C.4)', () => {
  beforeEach(() => localStorage.removeItem(SCRIPT_PATHS_KEY));

  async function script(canRemove = true) {
    const all = await withResult(canRemove);
    all.dialogs.show('dedupeScript');
    const m = mount(DedupeScriptDialog);
    await m.update();
    const type = async (selector: string, text: string) => {
      const input = m.el.querySelector<HTMLInputElement>(selector)!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await m.update();
      await new Promise((r) => setTimeout(r, 300));
      await m.update();
    };
    return { ...all, ...m, type };
  }

  it('shows the first steps as text and saves only what was seen', async () => {
    const { api, el, button, type, update } = await script();
    const save = () => button('Save…')!;
    expect(document.activeElement).toBe(save());
    expect(save().getAttribute('aria-disabled')).toBe('true');
    save().click();
    expect(api.calls).not.toContain('saveScript');
    api.scriptAnswer = { ...api.scriptAnswer, text: '<b>x</b>', unmatched: 2, skipped: 1 };
    await type('.target', '/mnt/dup');
    expect(api.scripts.at(-1)).toMatchObject({
      preview: true,
      options: { action: 'move', target: '/mnt/dup', replace: null },
    });
    expect(el.querySelector('pre')!.textContent).toBe('<b>x</b>');
    expect(el.querySelector('pre b')).toBeNull();
    expect(el.textContent).toContain('2 paths begin differently');
    expect(el.textContent).toContain('1 copy left out');
    save().click();
    await update();
    expect(api.calls).toContain('saveScript');
    expect(el.querySelector('[role=status]')!.textContent).toContain('Saved: cleanup.sh');
    // no clipboard here (no secure context): no button that cannot work
    expect(button('Copy')).toBeUndefined();
  });

  it('replaces the beginning of the paths, and says what is wrong', async () => {
    const { api, el, button, type, update } = await script();
    await type('.target', '/mnt/dup');
    el.querySelector<HTMLInputElement>('.replace')!.click();
    await update();
    expect(button('Save…')!.getAttribute('aria-disabled')).toBe('true');
    await type('.from', '/comics');
    api.scriptError = { code: 'invalid_export', message: 'internal' };
    await type('.to', 'mnt');
    expect(api.scripts.at(-1)!.options.replace).toEqual({ from: '/comics', to: 'mnt' });
    const status = el.querySelector('[role=status]')!;
    expect(status.textContent).toContain('Please enter absolute paths');
    expect(status.textContent).not.toContain('internal');
    expect(button('Save…')!.getAttribute('aria-disabled')).toBe('true');
  });

  it('what was entered is there the next time – but never that it deletes', async () => {
    const first = await script(false);
    const value = (el: HTMLElement, s: string) => el.querySelector<HTMLInputElement>(s)!.value;
    // in a container the folder has another name outside: only that one is to be typed
    const baseDir = TestBed.inject(CategoriesStore).config().categories[0].baseDir;
    expect(value(first.el, '.from')).toBe(baseDir);
    await first.type('.target', '/mnt/dup');
    expect(first.api.scripts).toEqual([]);
    await first.type('.to', '/mnt/user/Comics');
    first.el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await first.type('.to', '/mnt/user/comics');
    first.button('Store on the server')!.click();
    await first.update();
    first.fixture.destroy();

    const again = mount(DedupeScriptDialog);
    await again.update();
    await new Promise((r) => setTimeout(r, 300));
    await again.update();
    expect(again.el.querySelector<HTMLInputElement>('input[type=radio]')!.checked).toBe(true);
    expect(first.api.scripts.at(-1)!.options).toEqual({
      action: 'move',
      target: '/mnt/dup',
      replace: { from: baseDir, to: '/mnt/user/comics' },
    });
  });

  it('says that it works while the button waits, and gives up what was replaced', async () => {
    const link = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { api, el, button, type, update, fixture } = await script(false);
    const status = () => el.querySelector('[role=status]')!.textContent!.trim();
    const waits = () => button('Download')!.getAttribute('aria-disabled');
    const hold = () => {
      let go!: () => void;
      api.scriptAfter = new Promise((r) => (go = r));
      return async () => {
        go();
        await update();
        await update();
      };
    };
    // something is still missing: nothing works on it
    expect([status(), waits()]).toEqual(['', 'true']);
    const first = hold();
    el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await type('.to', '/mnt/user');
    expect([status(), waits()]).toEqual(['Making the preview…', 'true']);
    const second = hold();
    await type('.to', '/mnt/user/Comics');
    expect(api.scriptSignals.map((s) => s?.aborted)).toEqual([true, false]);
    await first();
    expect([status(), waits()]).toEqual(['Making the preview…', 'true']);
    await second();
    expect([status(), waits()]).toEqual(['', 'false']);
    // the whole script takes longer still
    const whole = hold();
    button('Download')!.click();
    await update();
    expect([status(), waits()]).toEqual(['Making the script…', 'true']);
    await whole();
    expect(status()).toContain('Saved: comic-commander-cleanup.sh');
    expect(link).toHaveBeenCalledTimes(1);
    // closed before it was there: no download out of nowhere, nobody works for it
    const never = hold();
    button('Download')!.click();
    await update();
    fixture.destroy();
    expect(api.scriptSignals.at(-1)?.aborted).toBe(true);
    await never();
    expect(link).toHaveBeenCalledTimes(1);
    link.mockRestore();
  });

  it('what went wrong is said, not that it still works', async () => {
    const { api, el, type } = await script(false);
    api.scriptError = { code: 'invalid_export', message: 'internal' };
    await type('.target', 'dup');
    await type('.to', '/mnt/user/Comics');
    const status = el.querySelector('[role=status]')!;
    expect(status.textContent).toContain('Please enter absolute paths');
    expect(status.textContent).not.toContain('Making');
  });

  it('deleting is chosen on purpose', async () => {
    const { api, el, update } = await script();
    el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await update();
    await new Promise((r) => setTimeout(r, 300));
    expect(api.scripts.map((s) => s.options.action)).toEqual(['delete']);
  });

  it('a server without a password stores no script: only the download is there', async () => {
    const all = await withResult(false);
    all.api.canStoreScripts = false;
    all.dialogs.show('dedupeScript');
    const { button, update } = mount(DedupeScriptDialog);
    await update();
    expect(button('Download')).toBeDefined();
    expect(button('Store on the server')).toBeUndefined();
  });

  it('in a browser: the text is downloaded or stored on the server, copied only where that works', async () => {
    const { api, el, button, type, update } = await script(false);
    const written: string[] = [];
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (s: string) => (written.push(s), Promise.resolve()) },
      configurable: true,
    });
    try {
      await type('.target', '/mnt/dup');
      await type('.to', '/mnt/user/Comics');
      expect(button('Download')).toBeDefined();
      button('Store on the server')!.click();
      await update();
      const status = el.querySelector('[role=status]')!;
      expect(status.textContent).toContain('/config/exports/cleanup.sh');
      button('Copy')!.click();
      await update();
      expect(written).toEqual([api.scriptAnswer.text]);
      expect(status.textContent).toContain('Copied.');
      // too long for a terminal
      api.scriptAnswer = { ...api.scriptAnswer, size: 257 * 1024 };
      await type('.target', '/mnt/other');
      expect(button('Copy')).toBeUndefined();
      // plain HTTP
      api.scriptAnswer = { ...api.scriptAnswer, size: 10 };
      Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true });
      await type('.target', '/mnt/dup');
      expect(button('Copy')).toBeUndefined();
    } finally {
      Reflect.deleteProperty(window, 'isSecureContext');
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});
