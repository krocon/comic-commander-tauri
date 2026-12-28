import { computed, inject, Injectable, signal } from '@angular/core';
import { DedupeSkipped } from '../../core/duplicates/duplicates.models';
import { FsError, toFsError } from '../../core/errors/fs-error';
import { FilingApi } from '../../core/filing/filing-api';
import {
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
  /** Series folders that stay although they could move. */
  private readonly left = signal<ReadonlySet<string>>(new Set());
  /** The ids of the series folders to move. */
  readonly folders = computed<ReadonlySet<string>>(() => {
    const left = this.left();
    const all = this.regroup()?.folders ?? [];
    return new Set(all.filter((f) => !f.taken && !left.has(f.id)).map((f) => f.id));
  });
  /** What the next look at the series folders is about. */
  private asked: Asked = NOTHING_ASKED;
  readonly settled = computed(() => settle(this.rows(), this.chosen(), this.discard()));
  /** There is something to carry out. */
  readonly ready = computed(() => {
    const plan = this.plan();
    if (plan?.regroup) return this.folders().size > 0;
    const { file, replace, discard } = this.settled();
    return plan !== null && file + replace + discard + plan.folders.length > 0;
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
    await this.start('planning', (sink) =>
      this.api.startPlan(category, source, layout === 'auto' ? null : layout, sink),
    );
  }

  /** Carries out what the rows say. */
  async apply(): Promise<void> {
    const plan = this.plan();
    if (this.phase() !== 'planned' || !plan || !this.ready()) return;
    const orders: FilingOrders = plan.regroup
      ? { file: [], groups: [], discard: 'delete', folders: [...this.folders()] }
      : this.settled().orders;
    // what was taken back is over; the rest of a new order is looked at again
    if (plan.regroup?.undo) this.asked = NOTHING_ASKED;
    await this.start('filing', (sink) => this.api.start(plan.id, orders, sink));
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

  /** Whether these series folders move; one whose place is taken never does. */
  toggleFolders(ids: readonly string[], on: boolean): void {
    this.left.update((old) => {
      const next = new Set(old);
      for (const id of ids) {
        if (on) next.delete(id);
        else next.add(id);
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
    return this.askAgain({ ...NOTHING_ASKED, undo });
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
      this.left.set(new Set());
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

  /** The name of a book (or series folder) of the plan; a run joined later knows none. */
  nameOf(s: DedupeSkipped): string | null {
    const plan = this.plan();
    if (plan?.regroup) return plan.regroup.folders.find((f) => f.id === s.bookId)?.from ?? null;
    const all = [...(plan?.items ?? []), ...(plan?.partners ?? [])];
    return all.find((x) => x.book.id === s.bookId)?.book.name ?? null;
  }
}
