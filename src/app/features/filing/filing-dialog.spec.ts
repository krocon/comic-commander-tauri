import { TestBed } from '@angular/core/testing';
import { CategoriesApi } from '../../core/categories/categories-api';
import { FilingApi } from '../../core/filing/filing-api';
import { FilingPlan, FilingSource } from '../../core/filing/filing.models';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import {
  FakeFilingApi,
  filingDone,
  filingItem,
  filingPlan,
  regroupPlan,
} from '../../../testing/fake-filing-api';
import { book, category, config } from '../../../testing/fixtures';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { FilingDialog } from './filing-dialog';
import { FilingStore } from './filing.store';

async function render(source: FilingSource, plan?: FilingPlan) {
  TestBed.configureTestingModule({
    imports: [FilingDialog],
    providers: [
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: FilingApi, useClass: FakeFilingApi },
    ],
  });
  const capi = TestBed.inject(CategoriesApi) as FakeCategoriesApi;
  capi.loaded = { config: config([category('c1')], 'c1'), warning: null };
  await TestBed.inject(CategoriesStore).load();
  const api = TestBed.inject(FilingApi) as FakeFilingApi;
  const store = TestBed.inject(FilingStore);
  await store.attach();
  const dialogs = TestBed.inject(DialogService);
  dialogs.show('filing');
  await store.open(source);
  if (plan) api.emit({ kind: 'planned', plan });
  const fixture = TestBed.createComponent(FilingDialog);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const update = async () => {
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const button = (text: string) =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === text,
    ) as HTMLButtonElement;
  const pick = async (select: Element | null, value: string) => {
    (select as HTMLSelectElement).value = value;
    select!.dispatchEvent(new Event('change'));
    await update();
  };
  return { el, api, store, dialogs, update, button, pick };
}

const nasty = book('neu/Asterix <b>05</b>.cbz');
const lost = book('Xyzzy 01.cbz');
const copy = book('Bessy 1.cbz');
const old = book('_deu/b/be/Bessy/Bessy 001.cbz');

const plan = filingPlan({
  items: [filingItem(nasty, 0), filingItem(lost, null), filingItem(copy, 0)],
  partners: [{ book: old, branch: 0 }],
  groups: [
    {
      id: 1,
      kind: 'identical',
      members: [
        { bookId: old.id, relation: 'identical', exact: 1, pages: 48 },
        { bookId: copy.id, relation: 'identical', exact: 1, pages: 48 },
      ],
    },
  ],
  unseen: 12,
});

describe('FilingDialog (design 021 E6)', () => {
  it('shows the plan, lets the user choose, says what is deleted, and carries it out', async () => {
    const { el, api, update, button, pick } = await render('imports', plan);
    expect(el.querySelector('[role=dialog]')!.textContent).toContain('Import new comics');
    const sections = [...el.querySelectorAll('details')].map((d) => d.dataset['why']);
    expect(sections).toEqual(['askBranch', 'new', 'copy']);
    // names are text, never markup
    expect(el.textContent).toContain('neu/Asterix <b>05</b>.cbz');
    expect(el.querySelector('.name b')).toBeNull();
    expect(el.textContent).toContain('Recognised order: _deu (a/ab/Series), _eng (Series)');
    expect(el.querySelector('.proposal')).toBeNull();
    expect(el.textContent).toContain('1 new copy is deleted from the import folder for good.');
    expect(el.textContent).toContain('same as _deu/b/be/Bessy/Bessy 001.cbz');
    expect(el.textContent).toContain('12 books');
    // the book nobody is sure about
    const row = el.querySelector('[data-why=askBranch] .rows select')!;
    expect(row.getAttribute('aria-label')).toBe('What happens to Xyzzy 01.cbz');
    expect([...row.querySelectorAll('option')].map((o) => o.textContent!.trim())).toEqual([
      'Leave it where it is',
      '→ _deu/a/as/Asterix',
      '→ _eng/Asterix (new folder)',
    ]);
    await pick(row, 'file:1');
    expect(el.querySelector('.summary')!.textContent).toContain('2 books to file (new: 1 folder)');
    // the copy may stay instead
    await pick(el.querySelector('[data-why=copy] .rows select'), 'stay');
    expect(el.querySelector('.summary')!.textContent).not.toContain('deleted');
    button('Carry out').click();
    await update();
    expect(api.starts[0].orders).toEqual({
      file: [
        { bookId: nasty.id, branch: 0 },
        { bookId: lost.id, branch: 1 },
      ],
      groups: [],
      discard: 'delete',
    });
    api.emit(
      filingDone({
        filed: [nasty.id],
        skipped: [{ bookId: lost.id, code: 'already_exists' }],
        foldersRemoved: 1,
      }),
    );
    await update();
    expect(el.querySelector('[role=status]')!.textContent).toContain('1 book filed.');
    expect(el.textContent).toContain('Xyzzy 01.cbz – There is a file with this name already.');
  });

  it('all books without a branch go together', async () => {
    const { el, store, pick } = await render('imports', plan);
    await pick(el.querySelector('.all select'), '0');
    expect(store.settled().orders.file).toContainEqual({ bookId: lost.id, branch: 0 });
  });

  it('says that an order is only proposed, and lets the user choose another', async () => {
    const flat = filingPlan({
      source: 'loose',
      branches: [{ name: '', shape: 'flat' }],
      proposed: 'letters2',
      items: [
        filingItem(lost, 0, { targets: [{ folder: 'x/xy/Xyzzy', new: true, taken: false }] }),
      ],
    });
    const { el, api, pick } = await render('loose', flat);
    expect(el.querySelector('.proposal')!.textContent).toContain('Proposed: a/ab/Series');
    expect(el.textContent).not.toContain('Recognised order');
    await pick(el.querySelector('[data-setting=layout]'), 'letters1');
    expect(api.plans.at(-1)).toMatchObject({ source: 'loose', layout: 'letters1' });
    expect(el.querySelector('progress')).not.toBeNull();
  });

  it('lists the empty folders before it removes them', async () => {
    const empty = filingPlan({ source: 'empty', folders: ['_deu2', 'x <i>y'] });
    const { el, api, update, button } = await render('empty', empty);
    expect([...el.querySelectorAll('.folders li')].map((l) => l.textContent)).toEqual([
      '_deu2',
      'x <i>y',
    ]);
    expect(el.querySelector('select')).toBeNull();
    button('Remove 2 folders').click();
    await update();
    expect(api.starts).toHaveLength(1);
    api.emit(filingDone({ foldersRemoved: 2, foldersLeft: 1 }));
    await update();
    expect(el.textContent).toContain('Removed: 2 folders.');
    expect(el.textContent).toContain('they stay: 1 folder.');
  });

  describe('series folders in another order (design 022)', () => {
    const last = { folders: 2, area: '_deu', shape: 'letters1', startedMs: 1e12 } as const;

    it('asks for the part and the order before anything is listed', async () => {
      const first = regroupPlan({ area: null, shape: null, folders: [], last });
      const { el, api, pick } = await render('regroup', first);
      expect(el.querySelector('[role=dialog]')!.textContent).toContain('Regroup comics');
      expect(el.textContent).toContain('Recognised order: _deu (a/ab/Series), _eng (Series)');
      const options = (name: string) =>
        [...el.querySelectorAll(`[data-setting=${name}] option`)].map((o) => o.textContent!.trim());
      expect(options('area')).toEqual([
        'The whole category',
        '_deu (78,289 books)',
        '_eng (1,200 books)',
      ]);
      // „No folders“ is none
      expect(options('shape')).toEqual(['Please choose', 'a/ab/Series', 'a/Series', 'Series']);
      expect(el.querySelector('[data-apply]')).toBeNull();
      expect(el.textContent).toContain('Last run: 2 folders of _deu to a/Series');
      await pick(el.querySelector('[data-setting=area]'), 'a2');
      expect(api.plans.at(-1)).toMatchObject({ layout: null, regroup: { area: 'a2' } });
    });

    it('lists old and new places, leaves out what is unchecked, says what stays', async () => {
      const { el, api, update, button } = await render('regroup', regroupPlan());
      const rows = () => [...el.querySelectorAll<HTMLElement>('.moves li')];
      const text = (r: HTMLElement, part: string) => r.querySelector(part)!.textContent;
      expect(rows().map((r) => [text(r, '.places'), text(r, '.note')])).toEqual([
        ['_deu/a/as/Asterix → _deu/a/Asterix', '40 books'],
        ['_deu/b/be/Bessy → _deu/b/Bessy', '2 books'],
        ['_deu/d/do/do → _deu/d/do', '1 book – something is there already, so it stays'],
      ]);
      const box = (i: number) => rows()[i].querySelector('input')!;
      expect([box(0).checked, box(1).checked, box(2).checked]).toEqual([true, true, false]);
      expect(box(2).disabled).toBe(true);
      expect(el.querySelector('.summary')!.textContent).toContain('2 folders with 42 books');
      expect(el.textContent).toContain('5 folders lie right already');
      expect(el.textContent).toContain('12 loose books');
      expect(el.textContent).toContain('1 other folder with 340 books');
      box(0).click();
      await update();
      expect(el.querySelector('.summary')!.textContent).toContain('1 folder with 2 books');
      const all = el.querySelector<HTMLInputElement>('[data-all]')!;
      expect([all.checked, all.indeterminate]).toEqual([false, true]);
      // the filter narrows the list – and what „all“ means
      const filter = el.querySelector<HTMLInputElement>('[data-filter]')!;
      filter.value = 'ästerix';
      filter.dispatchEvent(new Event('input'));
      await update();
      expect(rows()).toHaveLength(0);
      filter.value = 'ASTER';
      filter.dispatchEvent(new Event('input'));
      await update();
      expect(rows()).toHaveLength(1);
      all.click();
      await update();
      expect(el.querySelector('.summary')!.textContent).toContain('2 folders with 42 books');
      button('Move the folders').click();
      await update();
      expect(api.starts[0].orders.folders).toEqual(['f1', 'f2']);
      api.emit(
        filingDone({
          filed: ['f1'],
          skipped: [{ bookId: 'f2', code: 'already_exists' }],
          foldersRemoved: 1,
        }),
      );
      await update();
      expect(el.querySelector('[role=status]')!.textContent).toContain('1 series folder moved.');
      expect(el.textContent).toContain('1 letter folder was empty then and is gone.');
      expect(el.textContent).toContain('Left where they are: 1 folder');
      expect(el.textContent).toContain('_deu/b/be/Bessy – Something with this name is there');
    });

    it('takes the last run back', async () => {
      const first = regroupPlan({ area: null, shape: null, folders: [], last });
      const { el, api, update, button } = await render('regroup', first);
      button('Undo…').click();
      await update();
      expect(api.plans.at(-1)).toMatchObject({ regroup: { undo: true } });
      const back = regroupPlan({ area: null, shape: null, undo: true, last });
      api.emit({ kind: 'planned', plan: back });
      await update();
      expect(el.textContent).toContain('The folders go back to where the last run took them from.');
      expect(button('Undo…')).toBeUndefined();
      expect(button('Move them back')).toBeDefined();
      button('Not back').click();
      await update();
      expect(api.plans.at(-1)).toMatchObject({ layout: null, regroup: { undo: false } });
    });

    it('nothing to move', async () => {
      const { el } = await render('regroup', regroupPlan({ folders: [] }));
      expect(el.querySelector('.plan-nothing')!.textContent).toContain(
        'All series folders lie in this order already.',
      );
      expect(el.querySelector('[data-apply]')).toBeNull();
    });

    it('shows a large plan in parts', async () => {
      const many = Array.from({ length: 250 }, (_, i) => ({
        id: `x${i}`,
        from: `a/x${i}`,
        to: `x${i}`,
        books: 1,
        taken: false,
      }));
      const { el, update, button } = await render('regroup', regroupPlan({ folders: many }));
      expect(el.querySelectorAll('.moves li')).toHaveLength(100);
      button('Show 150 more').click();
      await update();
      expect(el.querySelectorAll('.moves li')).toHaveLength(250);
    });
  });

  it('shows progress, pauses, cancels, and a closed dialog stops nothing', async () => {
    const { el, api, store, dialogs, update, button } = await render('imports');
    api.emit({
      kind: 'progress',
      step: 'comparing',
      done: 5,
      total: 10,
      currentFile: 'x.cbz',
      elapsedMs: 1,
      paused: false,
    });
    await update();
    expect(el.querySelector('[role=status]')!.textContent).toContain('Comparing');
    expect(el.querySelector('progress')!.getAttribute('value')).toBe('50');
    button('Pause').click();
    await update();
    expect(api.calls).toContain('pause filing-1');
    button('Cancel').click();
    button('Close').click();
    await update();
    expect(dialogs.open()).toBeNull();
    expect(store.running()).toBe(true);
    api.emit(filingDone({ cancelled: true }));
    await update();
    expect(el.textContent).toContain('Cancelled – nothing was changed.');
  });

  it('keeps the focus when its content changes: Esc still closes it', async () => {
    const { el, api, dialogs, update, button } = await render('imports');
    expect(el.contains(document.activeElement)).toBe(true);
    api.emit({ kind: 'planned', plan });
    await update();
    expect(document.activeElement).toBe(button('Close'));
    // a list the user works in keeps it
    const select = el.querySelector<HTMLSelectElement>('[data-why=askBranch] .rows select')!;
    select.focus();
    select.value = 'file:1';
    select.dispatchEvent(new Event('change'));
    await update();
    expect(document.activeElement).toBe(select);
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(dialogs.open()).toBeNull();
  });

  it('nothing to do, and an error', async () => {
    const { el, api, update, button } = await render('imports', filingPlan());
    expect(el.textContent).toContain('The import folder holds no books.');
    expect(button('Carry out')).toBeUndefined();
    api.failWith = { code: 'invalid_import_dir', message: 'secret /path' };
    button('Look again').click();
    await update();
    expect(el.querySelector('[role=alert]')!.textContent).toContain('import folder');
    expect(el.textContent).not.toContain('secret');
  });

  it('shows a large plan in parts', async () => {
    const many = Array.from({ length: 130 }, (_, i) => filingItem(book(`B ${i}.cbz`), null));
    const { el, update, button } = await render('imports', filingPlan({ items: many }));
    expect(el.querySelectorAll('.rows li')).toHaveLength(100);
    button('Show 30 more').click();
    await update();
    expect(el.querySelectorAll('.rows li')).toHaveLength(130);
  });
});
