import { computed, inject, Injectable, signal } from '@angular/core';
import { DuplicatesApi } from '../../core/duplicates/duplicates-api';
import {
  DedupeEvent,
  DedupeGroup,
  DedupeSkipped,
  DupError,
  DupEvent,
  DupGroup,
  DupMember,
  DupOptions,
  DupPhase,
  DupStats,
  isCertain,
  liveGroup,
  readFor,
  relationBetween,
  RemoveWay,
} from '../../core/duplicates/duplicates.models';
import { FsError, toFsError } from '../../core/errors/fs-error';
import { BookEntry, BookFormat } from '../../core/scan/scan.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { roughMinutes } from '../jobs/job-time';
import {
  decide,
  DupRule,
  DupSummary,
  GroupDecision,
  isOnlyShown,
  keepManually,
  removable,
  sanitizeFormatOrder,
  sanitizeRules,
  summarize,
} from './dup-rules';
import { DUPLICATES_TEXTS } from './duplicates-texts';

export type FindPhase = 'idle' | 'starting' | 'running' | 'done' | 'failed';
export type DedupePhase = 'idle' | 'running' | 'done' | 'failed';

export interface FindProgress {
  phase: DupPhase;
  done: number;
  total: number;
  currentFile: string | null;
  paused: boolean;
  /** The phase is number `phaseNo` of `phases`. */
  phaseNo: number;
  phases: number;
  /** Working time of the run so far. */
  elapsedMs: number;
  /** Time left in this phase; `null` = nothing that would be more than a guess. */
  remainingMs: number | null;
}

/** What a copy of the shown group is right now. */
export type CopyState = 'keep' | 'remove' | 'suggested' | 'same' | 'open' | 'shown';

export interface CopyRow {
  member: DupMember;
  book: BookEntry;
  state: CopyState;
}

export interface DedupeResult {
  removed: number;
  skipped: readonly DedupeSkipped[];
  coversLeft: number;
  cancelled: boolean;
}

/** The books of a category, for the result of a search (the category view provides them). */
export type BookSource = () => {
  categoryId: string;
  books: readonly BookEntry[];
  /** The open folder or series, when one is open (design 018 E8). */
  part?: SearchPart | null;
  /** The list is what the scan found, not a part or the cache of an earlier one. */
  complete?: boolean;
} | null;

/** A part of the category to search in: what the view shows. */
export interface SearchPart {
  name: string;
  bookIds: readonly string[];
}

/**
 * Duplicates of one category (design 010, root): the search as a job, its result with the
 * decision per group – from the rules or the user –, the cursor of the view, and removing the
 * marked copies. Books are named by ids; size, date and name come from the `BookEntry`s the
 * category view had when the search started.
 */
@Injectable({ providedIn: 'root' })
export class DuplicatesStore {
  private readonly api = inject(DuplicatesApi);
  private readonly settings = inject(SettingsStore);

  /** The trash – not in a browser: the server never deletes a book (design 010 §8). */
  readonly canTrash = this.api.canRemove;
  private readonly serverMoveDir = signal<string | null>(null);
  /** The folder copies can be moved to; `null` = none chosen (desktop) or allowed (server). */
  readonly moveDir = computed<string | null>(() =>
    this.canTrash ? this.settings.values()['duplicates.moveDir'] || null : this.serverMoveDir(),
  );
  /** Copies can be taken away here at all; else only a script is made (design 018 C.4). */
  readonly canRemove = computed(() => this.canTrash || this.serverMoveDir() !== null);

  // --- the search ---------------------------------------------------------------------------
  readonly phase = signal<FindPhase>('idle');
  readonly jobId = signal<string | null>(null);
  readonly progress = signal<FindProgress | null>(null);
  readonly error = signal<FsError | null>(null);
  readonly cancelled = signal(false);
  /** Working time of the finished run. */
  readonly durationMs = signal(0);
  readonly stats = signal<DupStats | null>(null);
  readonly errorList = signal<readonly DupError[]>([]);
  readonly running = computed(() => this.phase() === 'starting' || this.phase() === 'running');
  private readonly pausedEarly = signal(false);
  readonly paused = computed(() => this.progress()?.paused ?? this.pausedEarly());
  readonly percent = computed(() => {
    const p = this.progress();
    return p && p.total > 0 ? Math.min(100, Math.floor((p.done / p.total) * 100)) : null;
  });

  /** The time left in the running phase, in words; `null` = nothing to say. */
  readonly timeLeft = computed(() => {
    const left = this.progress()?.remainingMs ?? null;
    return left === null || this.paused() ? null : DUPLICATES_TEXTS.about(roughMinutes(left));
  });

  // --- the result ---------------------------------------------------------------------------
  /** The category the result belongs to. */
  readonly categoryId = signal<string | null>(null);
  private readonly allGroups = signal<readonly DupGroup[]>([]);
  private readonly books = signal<ReadonlyMap<string, BookEntry>>(new Map());
  private readonly decided = signal<ReadonlyMap<number, GroupDecision>>(new Map());
  /** The threshold of the search – the job that removes copies checks with the same. */
  private threshold = 8;

  /** Groups that still have two books (copies removed since the search are gone). */
  readonly groups = computed<DupGroup[]>(() => {
    const books = this.books();
    return this.allGroups()
      .map((g) => liveGroup(g, (id) => books.has(id)))
      .filter((g) => g.members.filter((m) => m.sameAs === undefined).length >= 2);
  });
  readonly decisions = computed<ReadonlyMap<number, GroupDecision>>(() => {
    const live = new Set(this.books().keys());
    const out = new Map<number, GroupDecision>();
    for (const g of this.groups()) {
      const d = this.decided().get(g.id);
      // a decision whose kept book is gone is none
      out.set(
        g.id,
        d?.keep && live.has(d.keep)
          ? { ...d, remove: d.remove.filter((id) => live.has(id)) }
          : { keep: null, reason: null, remove: [], suggested: [] },
      );
    }
    return out;
  });
  readonly summary = computed<DupSummary>(() =>
    summarize(this.groups(), this.decisions(), this.books()),
  );
  readonly hasResult = computed(() => this.phase() === 'done' && this.categoryId() !== null);

  /** The kinds of match and the rules are shown in the search dialog: most people need neither. */
  readonly advanced = signal(false);

  // --- the view -----------------------------------------------------------------------------
  readonly viewOpen = signal(false);
  private readonly groupCursor = signal(0);
  private readonly copyCursor = signal(0);
  readonly groupIndex = computed(() =>
    Math.min(this.groupCursor(), Math.max(0, this.groups().length - 1)),
  );
  readonly group = computed<DupGroup | null>(() => this.groups()[this.groupIndex()] ?? null);
  readonly decision = computed<GroupDecision | null>(() => {
    const g = this.group();
    return g ? (this.decisions().get(g.id) ?? null) : null;
  });
  readonly copies = computed<CopyRow[]>(() => {
    const g = this.group();
    const d = this.decision();
    if (!g) return [];
    const books = this.books();
    return g.members.flatMap((member) => {
      const book = books.get(member.bookId);
      if (!book) return [];
      let state: CopyState = 'open';
      if (member.sameAs !== undefined) state = 'same';
      else if (isOnlyShown(member)) state = 'shown';
      else if (d?.keep === member.bookId) state = 'keep';
      else if (d?.remove.includes(member.bookId)) state = 'remove';
      else if (d?.suggested.includes(member.bookId)) state = 'suggested';
      return [{ member, book, state }];
    });
  });
  readonly copyIndex = computed(() =>
    Math.min(this.copyCursor(), Math.max(0, this.copies().length - 1)),
  );

  // --- removing copies ----------------------------------------------------------------------
  readonly dedupePhase = signal<DedupePhase>('idle');
  readonly dedupeProgress = signal<{ done: number; total: number; bytesFreed: number } | null>(
    null,
  );
  readonly dedupeResult = signal<DedupeResult | null>(null);
  readonly dedupeError = signal<FsError | null>(null);
  /** Where the copies of the running or last job went. */
  readonly dedupeWay = signal<RemoveWay>('trash');
  private dedupeJob: string | null = null;
  /** Books that went away – the category view takes them out and scans again. */
  readonly removed = signal<{ categoryId: string; ids: readonly string[] } | null>(null);

  /** Where this page searches; `null`: a search joined later, only the server knows. */
  readonly searchedIn = signal<{ part: string | null; books: number } | null>(null);
  /** A result that was waiting on the server and nobody has looked at yet. */
  readonly waiting = signal(false);
  /** The running search was started elsewhere, or by this page before it was loaded again. */
  private joined = false;

  private run = 0;
  private source: BookSource = () => null;

  /** The category view tells where the books of a result come from. */
  setBookSource(source: BookSource): void {
    this.source = source;
  }

  // --- settings (design 010 E11) --------------------------------------------------------------

  readonly rules = computed<DupRule[]>(() =>
    sanitizeRules(this.settings.values()['duplicates.rules']),
  );
  readonly formatOrder = computed<BookFormat[]>(() =>
    sanitizeFormatOrder(this.settings.values()['duplicates.formatOrder']),
  );
  readonly options = computed<DupOptions>(() => {
    const v = this.settings.values();
    return {
      similar: v['duplicates.similar'],
      scan: v['duplicates.scan'],
      name: v['duplicates.name'],
      threshold: v['duplicates.threshold'],
    };
  });

  setRules(rules: readonly DupRule[]): void {
    this.settings.set('duplicates.rules', rules);
  }

  setFormatOrder(order: readonly BookFormat[]): void {
    this.settings.set('duplicates.formatOrder', order);
  }

  // --- the search -----------------------------------------------------------------------------

  /** The open folder or series the search may stay in; `null` = the view shows the whole category. */
  part(): SearchPart | null {
    return this.source()?.part ?? null;
  }

  /** Books of the category the view shows. */
  bookCount(): number {
    return this.source()?.books.length ?? 0;
  }

  /** Searches the duplicates of the category the view shows, or only of the open `part`. */
  async start(onlyPart = false): Promise<void> {
    if (this.running()) return;
    const from = this.source();
    if (!from) return;
    const run = ++this.run;
    this.joined = false;
    this.reset(from.categoryId, from.books);
    this.phase.set('starting');
    const options = this.options();
    this.threshold = options.threshold;
    const part = onlyPart ? (from.part ?? null) : null;
    const bookIds = part?.bookIds ?? null;
    this.searchedIn.set({
      part: part?.name ?? null,
      books: bookIds?.length ?? from.books.length,
    });
    try {
      const id = await this.api.startFind(from.categoryId, options, bookIds, (e) => {
        if (run === this.run) this.onFind(e);
      });
      // `done` of an empty category may come before the answer
      if (run === this.run && this.running()) this.jobId.set(id);
    } catch (err) {
      if (run !== this.run) return;
      this.error.set(toFsError(err));
      this.phase.set('failed');
    }
  }

  /** In a browser: joins a search that runs on the server (a page loaded again). */
  async attach(): Promise<void> {
    if (this.running() || this.phase() === 'done') return;
    const run = ++this.run;
    try {
      const id = await this.api.attachFind((e) => {
        if (run !== this.run) return;
        // the first event of a search we did not start: show it as running
        if (!this.running() && e.kind === 'progress') {
          this.joined = true;
          this.reset(null, []);
          this.phase.set('running');
        }
        if (this.joined && e.kind === 'done') {
          // of which category, only the kept result says; its books may not be listed yet
          this.reset(null, []);
          this.phase.set('idle');
          void this.takeKept();
          return;
        }
        this.onFind(e);
      });
      if (run === this.run && id && this.running()) this.jobId.set(id);
    } catch {
      // no server, nothing to join
    }
  }

  /**
   * In a browser: shows the result the server kept of the last search of the shown category – it
   * ended while no page was open. Only with the complete list of books: groups whose books are
   * not listed yet would be missing. A result or a search of this page is never replaced.
   */
  async takeKept(): Promise<void> {
    const from = this.source();
    if (this.canTrash || !from?.complete || this.running() || this.phase() === 'done') return;
    const run = this.run;
    const kept = await this.api.keptResult(from.categoryId).catch(() => null);
    const now = this.source();
    if (!kept || run !== this.run || this.running() || this.hasResult()) return;
    if (now?.categoryId !== kept.categoryId || !now.complete) return;
    this.reset(now.categoryId, now.books);
    this.threshold = kept.threshold;
    this.onFind(kept.result);
    this.waiting.set(this.groups().length > 0);
  }

  /** The dialog or the view was opened: no hint any more. */
  seen(): void {
    this.waiting.set(false);
  }

  /**
   * The dialog opens: after a lost connection (a computer that slept) the search may still run
   * on the server, or be over.
   */
  async reconnect(): Promise<void> {
    if (this.canTrash || this.phase() !== 'failed') return;
    await this.attach();
    if (!this.running()) await this.takeKept();
  }

  /**
   * In a browser: whether this server moves copies, and the job that does it right now (a page
   * loaded again). `true` = one runs.
   */
  async attachDedupe(): Promise<boolean> {
    if (this.canTrash) return false;
    try {
      this.serverMoveDir.set(await this.api.serverMoveDir());
      if (this.serverMoveDir() === null) return false;
      const id = await this.api.attachDedupe((e) => {
        const from = this.source();
        if (this.dedupePhase() === 'idle' && e.kind === 'progress') {
          this.dedupeWay.set('move');
          this.dedupePhase.set('running');
        }
        // its ids are those of the server, whatever category the page shows
        this.onDedupe(from?.categoryId ?? '', e);
      });
      this.dedupeJob = id;
      return id !== null;
    } catch {
      return false; // no server, nothing to join
    }
  }

  private reset(categoryId: string | null, books: readonly BookEntry[]): void {
    this.categoryId.set(categoryId);
    this.books.set(new Map(books.map((b) => [b.id, b] as const)));
    this.allGroups.set([]);
    this.decided.set(new Map());
    this.stats.set(null);
    this.errorList.set([]);
    this.error.set(null);
    this.cancelled.set(false);
    this.progress.set(null);
    this.pausedEarly.set(false);
    this.waiting.set(false);
    this.searchedIn.set(null);
    this.jobId.set(null);
    this.groupCursor.set(0);
    this.copyCursor.set(0);
    // a new search does not end the job that takes copies away
    if (this.dedupePhase() !== 'running') {
      this.dedupePhase.set('idle');
      this.dedupeResult.set(null);
      this.dedupeError.set(null);
    }
  }

  private onFind(e: DupEvent): void {
    switch (e.kind) {
      case 'progress':
        this.phase.set('running');
        this.progress.set({
          phase: e.phase,
          done: e.done,
          total: e.total,
          currentFile: e.currentFile ?? null,
          paused: e.paused,
          phaseNo: e.phaseNo,
          phases: e.phases,
          elapsedMs: e.elapsedMs,
          remainingMs: e.paused ? null : (e.remainingMs ?? null),
        });
        break;
      case 'done':
        this.allGroups.set(e.groups);
        this.stats.set(e.stats);
        this.errorList.set(e.errorList);
        this.cancelled.set(e.cancelled);
        this.durationMs.set(e.elapsedMs);
        this.jobId.set(null);
        this.progress.set(null);
        this.phase.set('done');
        this.applyRules();
        break;
      case 'failed':
        this.error.set(e.error);
        this.jobId.set(null);
        this.phase.set('failed');
        break;
    }
  }

  async setPaused(paused: boolean): Promise<void> {
    const id = this.jobId();
    this.pausedEarly.set(paused);
    if (id) await this.api.pause(id, paused).catch(() => undefined);
  }

  async cancel(): Promise<void> {
    const id = this.jobId();
    if (id) await this.api.cancel(id).catch(() => undefined);
  }

  // --- decisions ------------------------------------------------------------------------------

  /** The rules decide every group again (decisions made by hand are replaced). */
  applyRules(): void {
    const books = this.books();
    const rules = this.rules();
    const options = {
      formatOrder: this.formatOrder(),
      markSimilar: this.settings.values()['duplicates.markSimilar'],
      markScan: this.settings.values()['duplicates.markScan'],
      nameStyle: this.settings.values()['duplicates.nameStyle'],
    };
    this.decided.set(new Map(this.groups().map((g) => [g.id, decide(g, books, rules, options)])));
  }

  /** „This one stays“: every other copy of the shown group is one to remove. */
  keep(bookId: string): void {
    const g = this.group();
    if (!g) return;
    const d = keepManually(g, this.books(), bookId);
    if (!d.keep) return;
    this.decided.update((m) => new Map(m).set(g.id, d));
  }

  /** Marks or spares one copy of the shown group; without a kept book there is nothing to mark. */
  toggle(bookId: string): void {
    const g = this.group();
    const d = this.decision();
    const member = g?.members.find((m) => m.bookId === bookId);
    if (!g || !d?.keep || !member || member.sameAs !== undefined || d.keep === bookId) return;
    // in another book, or in part: no copy, there is nothing to mark
    if (isOnlyShown(member)) return;
    const keep = g.members.find((m) => m.bookId === d.keep);
    if (!keep || !removable(relationBetween(g, member, keep))) return;
    const marked = d.remove.includes(bookId);
    const next: GroupDecision = {
      keep: d.keep,
      reason: 'manual',
      remove: marked ? d.remove.filter((id) => id !== bookId) : [...d.remove, bookId],
      suggested: d.suggested.filter((id) => id !== bookId),
    };
    this.decided.update((m) => new Map(m).set(g.id, next));
  }

  /** The entry of a book of the result. */
  bookById(bookId: string): BookEntry | undefined {
    return this.books().get(bookId);
  }

  // --- cursor ---------------------------------------------------------------------------------

  selectGroup(index: number): void {
    const n = this.groups().length;
    if (n === 0) return;
    this.groupCursor.set(Math.min(Math.max(0, index), n - 1));
    this.copyCursor.set(0);
  }

  selectCopy(index: number): void {
    const n = this.copies().length;
    if (n === 0) return;
    this.copyCursor.set(Math.min(Math.max(0, index), n - 1));
  }

  // --- removing -------------------------------------------------------------------------------

  /** What the job gets: per decided group the kept book and its copies, as shown. */
  dedupeGroups(): DedupeGroup[] {
    const books = this.books();
    const out: DedupeGroup[] = [];
    const shown = (b: BookEntry) => ({ bookId: b.id, size: b.size, modifiedMs: b.modifiedMs });
    for (const g of this.groups()) {
      const d = this.decisions().get(g.id);
      const keepBook = d?.keep ? books.get(d.keep) : undefined;
      const keepMember = g.members.find((m) => m.bookId === d?.keep);
      if (!d || !keepBook || !keepMember) continue;
      const remove = d.remove.flatMap((id) => {
        const book = books.get(id);
        const member = g.members.find((m) => m.bookId === id);
        if (!book || !member || member.sameAs !== undefined || id === d.keep) return [];
        const relation = relationBetween(g, member, keepMember);
        if (!removable(relation)) return [];
        // the same bytes are compared with the kept book itself
        const read =
          relation === 'identical' ? undefined : books.get(readFor(g, member)?.bookId ?? '');
        const twin = read && { twin: { bookId: read.id, size: read.size } };
        return [{ ...shown(book), relation, ...twin }];
      });
      if (remove.length > 0) out.push({ keep: shown(keepBook), remove });
    }
    return out;
  }

  /** What a way takes: a server moves only copies that are certain (design 018 C.3). */
  planFor(way: RemoveWay): DedupeGroup[] {
    const all = this.dedupeGroups();
    if (way === 'trash' || this.canTrash) return all;
    return all
      .map((g) => ({ ...g, remove: g.remove.filter((r) => isCertain(r.relation)) }))
      .filter((g) => g.remove.length > 0);
  }

  /** What "clean up" would take now: a server leaves copies that are not certain. */
  readonly cleanable = computed(() => {
    const plan = this.planFor(this.canTrash ? 'trash' : 'move');
    const all = plan.flatMap((g) => g.remove);
    return { groups: plan.length, books: all.length, bytes: all.reduce((n, r) => n + r.size, 0) };
  });

  /** The folder copies are moved to (desktop app). */
  setMoveDir(path: string): void {
    this.settings.set('duplicates.moveDir', path);
  }

  /**
   * Takes copies away: `plan` is what the confirmation showed – exactly
   * that is sent (review 010), not what the marks are by the time the button is pressed.
   */
  async startDedupe(
    plan: DedupeGroup[] = this.dedupeGroups(),
    way: RemoveWay = 'trash',
  ): Promise<void> {
    const categoryId = this.categoryId();
    const groups = plan;
    if (!categoryId || groups.length === 0) return;
    if (way === 'trash' ? !this.canTrash : this.moveDir() === null) return;
    if (this.dedupePhase() === 'running') return;
    const total = groups.reduce((n, g) => n + g.remove.length, 0);
    this.dedupeWay.set(way);
    this.dedupePhase.set('running');
    this.dedupeProgress.set({ done: 0, total, bytesFreed: 0 });
    this.dedupeResult.set(null);
    this.dedupeError.set(null);
    try {
      const onEvent = (e: DedupeEvent) => this.onDedupe(categoryId, e);
      if (way === 'move') {
        // Rust takes the folder from the settings: a new choice must be there first
        await this.settings.flush();
        this.dedupeJob = await this.api.startMove(categoryId, groups, this.threshold, onEvent);
      } else {
        this.dedupeJob = await this.api.startDedupe(categoryId, groups, this.threshold, onEvent);
      }
    } catch (err) {
      this.dedupeError.set(toFsError(err));
      this.dedupePhase.set('failed');
    }
  }

  async cancelDedupe(): Promise<void> {
    if (this.dedupeJob) await this.api.cancel(this.dedupeJob).catch(() => undefined);
  }

  private onDedupe(categoryId: string, e: DedupeEvent): void {
    switch (e.kind) {
      case 'progress':
        this.dedupeProgress.set({ done: e.done, total: e.total, bytesFreed: e.bytesFreed });
        break;
      case 'done': {
        this.dedupeJob = null;
        this.dedupeResult.set({
          removed: e.removed.length,
          skipped: e.skipped,
          coversLeft: e.coversLeft,
          cancelled: e.cancelled,
        });
        this.dedupePhase.set('done');
        if (e.removed.length > 0) {
          const gone = new Set(e.removed);
          this.books.update((m) => new Map([...m].filter(([id]) => !gone.has(id))));
          this.removed.set({ categoryId, ids: e.removed });
        }
        break;
      }
      case 'failed':
        this.dedupeJob = null;
        this.dedupeError.set(e.error);
        this.dedupePhase.set('failed');
        break;
    }
  }

  /** The confirmation dialog was closed: its result is read. */
  dismissDedupe(): void {
    if (this.dedupePhase() !== 'running') this.dedupePhase.set('idle');
  }
}
