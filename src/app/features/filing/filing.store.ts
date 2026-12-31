import { computed, inject, Injectable, signal } from '@angular/core';
import { DedupeSkipped } from '../../core/duplicates/duplicates.models';
import { FsError, toFsError } from '../../core/errors/fs-error';
import { FilingApi } from '../../core/filing/filing-api';
import {
  BookInBranch,
  FilingEvent,
  FilingOrders,
  FilingPlan,
  FilingSource,
  FilingStep,
  RegroupAsk,
  RegroupShape,
} from '../../core/filing/filing.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { SettingsValues } from '../../core/settings/settings.models';
import { CategoriesStore } from '../categories/categories.store';
import { sanitizeFormatOrder, sanitizeRules } from '../duplicates/dup-rules';
import { percent } from '../jobs/job-time';
import {
  Choice,
  FilingRow,
  FilingRules,
  sameChoice,
  settle,
  suggest,
  targetOf,
} from './filing-rules';

/** `planned`: there is a plan to decide on; `filing`: it is carried out. */
export type FilingPhase = 'idle' | 'planning' | 'planned' | 'filing' | 'done' | 'failed';

export interface FilingProgress {
  step: FilingStep;
  done: number;
  total: number;
  currentFile: string | null;
  paused: boolean;
}

export type FilingResult = Omit<Extract<FilingEvent, { kind: 'done' }>, 'kind'>;

interface Asked extends RegroupAsk {
  shape: RegroupShape | null;
}

const NOTHING_ASKED: Asked = { area: null, shape: null, undo: false };

/** The series a book got by hand, and the branch it goes into (design 023 E8). */
export interface ByHand {
  name: string;
  branch: number;
}

/** Runs that change nothing: no word about them. */
const isEmpty = (r: FilingResult) =>
  r.filed.length + r.replaced.length + r.discarded.length + r.foldersRemoved === 0;

/**
 * Filing books into the library (design 021, root): looking what there is to do as a job, the
 * plan with a suggestion per book, what the user chose instead, and carrying it out. The run goes
 * on while the dialog is closed; the toolbar shows it.
 */
@Injectable({ providedIn: 'root' })
export class FilingStore {
  private readonly api = inject(FilingApi);
  private readonly settings = inject(SettingsStore);
  private readonly categories = inject(CategoriesStore);

  /** The import folder of the server; `null`: it has none, nothing of this exists. */
  readonly importDir = signal<string | null>(null);
  readonly available = computed(() => this.importDir() !== null);

  readonly source = signal<FilingSource>('imports');
  readonly phase = signal<FilingPhase>('idle');
  readonly running = computed(() => this.phase() === 'planning' || this.phase() === 'filing');
  readonly jobId = signal<string | null>(null);
  readonly progress = signal<FilingProgress | null>(null);
  readonly error = signal<FsError | null>(null);
  /** The last look was cancelled. */
  readonly cancelled = signal(false);
  readonly result = signal<FilingResult | null>(null);
  readonly percent = computed(() => {
    const p = this.progress();
    return p && p.total > 0 ? percent(p.done, p.total) : null;
  });

  readonly plan = signal<FilingPlan | null>(null);
  /** The plan was made before this page was loaded: books may have come since. */
  readonly kept = signal(false);
  private readonly chosen = signal<ReadonlyMap<string, Choice>>(new Map());
  readonly layout = computed(() => this.settings.values()['filing.layout']);
  readonly discard = computed(() => this.settings.values()['filing.discard']);
  private readonly rules = computed<FilingRules>(() => {
    const v = this.settings.values();
    return {
      rules: sanitizeRules(v['duplicates.rules']),
      options: {
        formatOrder: sanitizeFormatOrder(v['duplicates.formatOrder']),
        nameStyle: v['duplicates.nameStyle'],
        markScan: v['duplicates.markScan'],
        markSimilar: v['duplicates.markSimilar'],
      },
      discard: this.discard(),
    };
  });
  readonly rows = computed<FilingRow[]>(() => {
    const plan = this.plan();
    return plan ? suggest(plan, this.rules()) : [];
  });
  readonly regroup = computed(() => this.plan()?.regroup ?? null);
  readonly merges = computed(() => this.plan()?.merges ?? []);
  /** Folders the user decided on: whether they move. */
  private readonly decided = signal<ReadonlyMap<string, boolean>>(new Map());
  /** The ids of the folders to move: series folders, or those that go into another one. */
  readonly folders = computed<ReadonlySet<string>>(() => {
    const decided = this.decided();
    const all = [
      ...(this.regroup()?.folders ?? []).filter((f) => !f.taken).map((f) => [f.id, true] as const),
      ...this.merges()
        .filter((m) => m.taken < m.books)
        .map((m) => [m.id, m.sure] as const),
    ];
    return new Set(all.filter(([id, on]) => decided.get(id) ?? on).map(([id]) => id));
  });
  private readonly byHand = signal<ReadonlyMap<string, ByHand>>(new Map());
  /** Books by id that get a series by hand. */
  readonly series = this.byHand.asReadonly();
  /** What the next look is about. */
  private asked: Asked = NOTHING_ASKED;
  readonly settled = computed(() => settle(this.rows(), this.chosen(), this.discard()));
  /** Books that are filed one by one. */
  readonly filed = computed(() => this.settled().file + this.series().size);
  /** There is something to carry out. */
  readonly ready = computed(() => {
    const plan = this.plan();
    if (!plan) return false;
    const { replace, discard } = this.settled();
    return this.filed() + replace + discard + this.folders().size + plan.folders.length > 0;
  });

  /** Books of this category have moved: the view scans again. */
  readonly changed = signal<{ categoryId: string } | null>(null);
  private run = 0;

  /** In a browser: whether this server files books, and the run that goes on there already. */
  async attach(): Promise<boolean> {
    try {
      this.importDir.set(await this.api.importDir());
      if (!this.available() || this.running()) return false;
      const run = ++this.run;
      const id = await this.api.attach((e) => {
        if (run !== this.run) return;
        if (!this.running() && e.kind === 'progress') {
          this.begin(e.step === 'filing' ? 'filing' : 'planning');
        }
        this.onEvent(e);
      });
      if (run === this.run && id && this.running()) this.jobId.set(id);
      return id !== null;
    } catch {
      return false; // no server, nothing to join
    }
  }

  /**
   * The dialog opens for `source`: goes on with what is there – a run, a plan, the one the
   * server kept – or looks anew. Looking changes nothing.
   */
  async open(source: FilingSource): Promise<void> {
    if (this.running()) return;
    const category = this.categories.active()?.id;
    if (!category || !this.available()) return;
    const plan = this.plan();
    if (this.phase() === 'planned' && plan?.source === source && plan.categoryId === category) {
      return;
    }
    if (this.phase() === 'idle' && !this.cancelled()) {
      const run = ++this.run;
      const kept = await this.api.keptPlan(category).catch(() => null);
      if (run !== this.run) return;
      if (kept?.source === source) {
        this.begin('planning');
        this.source.set(source);
        this.onEvent({ kind: 'planned', plan: kept });
        this.kept.set(true);
        return;
      }
    }
    this.asked = NOTHING_ASKED;
    await this.look(source);
  }

  /** Looks what there is to do. */
  async look(source: FilingSource = this.source()): Promise<void> {
    const category = this.categories.active()?.id;
    if (this.running() || !category) return;
    this.source.set(source);
    if (source === 'regroup') {
      const { shape, area, undo } = this.asked;
      await this.start('planning', (sink) =>
        this.api.startPlan(category, source, undo ? null : shape, sink, { area, undo }),
      );
      return;
    }
    const layout = this.layout();
    const { undo } = this.asked;
    await this.start('planning', (sink) =>
      undo
        ? this.api.startPlan(category, source, null, sink, { area: null, undo })
        : this.api.startPlan(category, source, layout === 'auto' ? null : layout, sink),
    );
  }

  /** Carries out what the rows say. */
  async apply(): Promise<void> {
    const plan = this.plan();
    if (this.phase() !== 'planned' || !plan || !this.ready()) return;
    const orders = this.orders(plan);
    // what was taken back is over; the rest of a new order is looked at again
    if (plan.undo || plan.regroup?.undo) this.asked = NOTHING_ASKED;
    await this.start('filing', (sink) => this.api.start(plan.id, orders, sink));
  }

  private orders(plan: FilingPlan): FilingOrders {
    const folders = [...this.folders()];
    if (plan.regroup) return { file: [], groups: [], discard: 'delete', folders };
    const books = new Map<string, BookInBranch[]>();
    for (const [bookId, { name, branch }] of this.series()) {
      books.set(name, [...(books.get(name) ?? []), { bookId, branch }]);
    }
    const series = [...books].map(([name, books]) => ({ name, books }));
    return {
      ...this.settled().orders,
      ...(folders.length ? { folders } : {}),
      ...(series.length ? { series } : {}),
    };
  }

  /** What happens to a book instead of the suggestion. */
  choose(bookId: string, choice: Choice): void {
    const row = this.rows().find((r) => r.item.book.id === bookId);
    if (!row) return;
    this.chosen.update((old) => {
      const next = new Map(old);
      if (sameChoice(choice, row.suggested)) next.delete(bookId);
      else next.set(bookId, choice);
      return next;
    });
  }

  /** Files all books whose branch is not certain in this one; -1: they stay. */
  chooseBranch(branch: number): void {
    this.chosen.update((old) => {
      const next = new Map(old);
      for (const row of this.rows()) {
        if (row.why !== 'askBranch') continue;
        const id = row.item.book.id;
        if (targetOf(row.item, branch)) next.set(id, { kind: 'file', branch });
        else next.delete(id);
      }
      return next;
    });
  }

  /** Other new folders: the plan is made again. */
  async setLayout(layout: SettingsValues['filing.layout']): Promise<void> {
    this.settings.set('filing.layout', layout);
    if (this.phase() === 'planned') await this.look();
  }

  /** Whether these folders move; one whose place is taken never does. */
  toggleFolders(ids: readonly string[], on: boolean): void {
    this.decided.update((old) => new Map([...old, ...ids.map((id) => [id, on] as const)]));
  }

  /**
   * Gives books whose names say no series this one; `null` takes it away again. `branch` is for
   * those that lie in none. The name is the only text the server makes a folder of.
   */
  giveSeries(ids: readonly string[], name: string | null, branch: number): void {
    const series = name?.trim();
    const items = new Map(this.plan()?.items.map((i) => [i.book.id, i] as const));
    this.byHand.update((old) => {
      const next = new Map(old);
      for (const id of ids) {
        const item = items.get(id);
        if (series && item) next.set(id, { name: series, branch: item.branch ?? branch });
        else next.delete(id);
      }
      return next;
    });
  }

  /** Another top folder, or all (`null`): what is there is looked at again. */
  setRegroupArea(area: string | null): Promise<void> {
    return this.askAgain({ area, undo: false });
  }

  setRegroupShape(shape: RegroupShape): Promise<void> {
    return this.askAgain({ shape, undo: false });
  }

  /** A plan that takes the last run back – or not after all. */
  takeBack(undo = true): Promise<void> {
    this.asked = { ...NOTHING_ASKED, undo };
    return this.look();
  }

  private askAgain(change: Partial<Asked>): Promise<void> {
    this.asked = { ...this.asked, ...change };
    return this.look('regroup');
  }

  setDiscard(discard: SettingsValues['filing.discard']): void {
    this.settings.set('filing.discard', discard);
  }

  async setPaused(paused: boolean): Promise<void> {
    const id = this.jobId();
    if (!id) return;
    // shown at once; the next event confirms it
    this.progress.update((p) => (p ? { ...p, paused } : p));
    await this.api.pause(id, paused).catch(() => undefined);
  }

  async cancel(): Promise<void> {
    const id = this.jobId();
    if (id) await this.api.cancel(id).catch(() => undefined);
  }

  /** The dialog closes: a finished run is over, a plan stays. */
  leave(): void {
    if (this.phase() !== 'done' && this.phase() !== 'failed') return;
    this.phase.set('idle');
    this.cancelled.set(false);
    this.result.set(null);
    this.error.set(null);
  }

  private begin(phase: 'planning' | 'filing'): void {
    this.phase.set(phase);
    this.jobId.set(null);
    this.progress.set(null);
    this.error.set(null);
    this.result.set(null);
    this.cancelled.set(false);
    this.kept.set(false);
    if (phase === 'planning') {
      this.plan.set(null);
      this.chosen.set(new Map());
      this.decided.set(new Map());
      this.byHand.set(new Map());
    }
  }

  private async start(
    phase: 'planning' | 'filing',
    call: (sink: (e: FilingEvent) => void) => Promise<string>,
  ): Promise<void> {
    const run = ++this.run;
    this.begin(phase);
    try {
      const id = await call((e) => {
        if (run === this.run) this.onEvent(e);
      });
      // a short run may be over before the answer
      if (run === this.run && this.running()) this.jobId.set(id);
    } catch (err) {
      if (run !== this.run) return;
      this.error.set(toFsError(err));
      this.phase.set('failed');
    }
  }

  private onEvent(e: FilingEvent): void {
    switch (e.kind) {
      case 'progress':
        this.progress.set({
          step: e.step,
          done: e.done,
          total: e.total,
          currentFile: e.currentFile,
          paused: e.paused,
        });
        return;
      case 'planned':
        this.plan.set(e.plan);
        this.source.set(e.plan.source);
        if (e.plan.regroup) {
          const { area, shape, undo } = e.plan.regroup;
          // the server knows no such order: no folders
          this.asked = { area, shape: shape === 'flat' ? null : shape, undo };
        } else {
          this.asked = { ...NOTHING_ASKED, undo: e.plan.undo };
        }
        this.phase.set('planned');
        break;
      case 'done':
        this.finish(e);
        break;
      case 'failed':
        this.error.set(e.error);
        // some of it may have been carried out
        if (this.phase() === 'filing') this.tellChanged();
        this.phase.set('failed');
        break;
    }
    this.jobId.set(null);
  }

  private finish(e: Extract<FilingEvent, { kind: 'done' }>): void {
    if (this.phase() === 'planning') {
      // a cancelled look
      this.cancelled.set(true);
      this.phase.set('idle');
      return;
    }
    this.result.set(e);
    this.phase.set('done');
    if (!isEmpty(e)) this.tellChanged();
  }

  private tellChanged(): void {
    const categoryId = this.plan()?.categoryId ?? this.categories.active()?.id;
    if (categoryId) this.changed.set({ categoryId });
  }

  /** The name of a book or folder of the plan; a run joined later knows none. */
  nameOf(s: DedupeSkipped): string | null {
    const plan = this.plan();
    const folder = [...(plan?.regroup?.folders ?? []), ...this.merges()].find(
      (f) => f.id === s.bookId,
    );
    if (folder) return folder.from;
    const all = [...(plan?.items ?? []), ...(plan?.partners ?? [])];
    return all.find((x) => x.book.id === s.bookId)?.book.name ?? null;
  }
}
