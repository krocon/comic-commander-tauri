import { Injectable } from '@angular/core';
import { DuplicatesApi } from '../app/core/duplicates/duplicates-api';
import {
  DedupeEvent,
  DedupeGroup,
  DupEvent,
  DupGroup,
  DupMember,
  DupOptions,
  DupPair,
  DupScript,
  DupStats,
  KeptSearch,
  ScriptOptions,
} from '../app/core/duplicates/duplicates.models';
import { backendUnavailable, FsError } from '../app/core/errors/fs-error';

/**
 * Test double of `DuplicatesApi` (never import in app code): records calls, `emitFind` and
 * `emitDedupe` send events to the listener of the last start.
 */
@Injectable()
export class FakeDuplicatesApi extends DuplicatesApi {
  /** `false` plays the browser: no trash. */
  /** The server has a password and stores scripts. */
  canStoreScripts = true;
  canRemove = true;
  readonly calls: string[] = [];
  /** The arguments of the starts, in order. */
  readonly finds: { categoryId: string; options: DupOptions; bookIds?: readonly string[] }[] = [];
  readonly dedupes: { categoryId: string; groups: DedupeGroup[]; threshold: number }[] = [];
  readonly moves: { categoryId: string; groups: DedupeGroup[]; threshold: number }[] = [];
  /** The folder of a server that may move copies. */
  moveDir: string | null = null;
  attachedDedupe: string | null = null;
  readonly scripts: { groups: DedupeGroup[]; options: ScriptOptions; preview: boolean }[] = [];
  /** What `script` answers. */
  scriptAnswer: DupScript = {
    text: '#!/bin/sh\n',
    copies: 1,
    bytes: 5,
    skipped: 0,
    unmatched: 0,
    size: 10,
  };
  scriptError: FsError | null = null;
  /** Set: `script` answers only after this – a big collection on a NAS. */
  scriptAfter: Promise<void> | null = null;
  /** What each `script` was given to be given up with. */
  readonly scriptSignals: (AbortSignal | undefined)[] = [];
  emitFind: (event: DupEvent) => void = () => undefined;
  emitDedupe: (event: DedupeEvent) => void = () => undefined;
  failWith: FsError | null = null;
  /** The search a page joins (design 016 E11); `null` = nothing runs on the server. */
  attached: string | null = null;
  /** What the server kept of the last search. */
  kept: KeptSearch | null = null;
  private seq = 0;

  startFind(
    categoryId: string,
    options: DupOptions,
    bookIds: readonly string[] | null,
    onEvent: (event: DupEvent) => void,
  ): Promise<string> {
    this.calls.push(`find ${categoryId}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.finds.push({ categoryId, options, ...(bookIds ? { bookIds } : {}) });
    this.emitFind = onEvent;
    return Promise.resolve(`duplicates-${++this.seq}`);
  }

  attachFind(onEvent: (event: DupEvent) => void): Promise<string | null> {
    this.calls.push('attach');
    if (this.failWith) return Promise.reject(this.failWith);
    if (this.attached) this.emitFind = onEvent;
    return Promise.resolve(this.attached);
  }

  keptResult(categoryId: string): Promise<KeptSearch | null> {
    this.calls.push(`kept ${categoryId}`);
    if (this.failWith) return Promise.reject(this.failWith);
    return Promise.resolve(this.kept?.categoryId === categoryId ? this.kept : null);
  }

  startDedupe(
    categoryId: string,
    groups: DedupeGroup[],
    threshold: number,
    onEvent: (event: DedupeEvent) => void,
  ): Promise<string> {
    this.calls.push(`dedupe ${categoryId}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.dedupes.push({ categoryId, groups, threshold });
    this.emitDedupe = onEvent;
    return Promise.resolve(`dedupe-${++this.seq}`);
  }

  startMove(
    categoryId: string,
    groups: DedupeGroup[],
    threshold: number,
    onEvent: (event: DedupeEvent) => void,
  ): Promise<string> {
    this.calls.push(`move ${categoryId}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.moves.push({ categoryId, groups, threshold });
    this.emitDedupe = onEvent;
    return Promise.resolve(`dedupe-${++this.seq}`);
  }

  attachDedupe(onEvent: (event: DedupeEvent) => void): Promise<string | null> {
    if (this.attachedDedupe) this.emitDedupe = onEvent;
    return Promise.resolve(this.attachedDedupe);
  }

  serverMoveDir(): Promise<string | null> {
    return Promise.resolve(this.moveDir);
  }

  script(
    _categoryId: string,
    groups: DedupeGroup[],
    options: ScriptOptions,
    preview: boolean,
    signal?: AbortSignal,
  ): Promise<DupScript> {
    this.scripts.push({ groups, options, preview });
    this.scriptSignals.push(signal);
    const answer = () => {
      // as the transport of the browser
      if (signal?.aborted) return Promise.reject(backendUnavailable());
      return this.scriptError
        ? Promise.reject(this.scriptError)
        : Promise.resolve(this.scriptAnswer);
    };
    return this.scriptAfter ? this.scriptAfter.then(answer) : answer();
  }

  saveScript(): Promise<string | null> {
    this.calls.push('saveScript');
    return Promise.resolve('cleanup.sh');
  }

  storesScripts(): Promise<boolean> {
    return Promise.resolve(this.canStoreScripts);
  }

  storeScript(): Promise<string> {
    this.calls.push('storeScript');
    return Promise.resolve('/config/exports/cleanup.sh');
  }

  pause(jobId: string, paused: boolean): Promise<void> {
    this.calls.push(`${paused ? 'pause' : 'resume'} ${jobId}`);
    return Promise.resolve();
  }

  cancel(jobId: string): Promise<void> {
    this.calls.push(`cancel ${jobId}`);
    return Promise.resolve();
  }
}

export function dupStats(overrides: Partial<DupStats> = {}): DupStats {
  return {
    books: 0,
    hashed: 0,
    fingerprinted: 0,
    fromCache: 0,
    notComparable: 0,
    scanned: 0,
    scanNotComparable: 0,
    truncated: false,
    left: { hashing: 0, fingerprinting: 0, scanning: 0 },
    cacheKept: 'all',
    ...overrides,
  };
}

export function dupMember(bookId: string, overrides: Partial<DupMember> = {}): DupMember {
  return { bookId, relation: 'identical', exact: 1, ...overrides };
}

export function dupGroup(
  id: number,
  members: DupMember[],
  kind?: DupGroup['kind'],
  pairs: DupPair[] = [],
): DupGroup {
  const weakest = (['name', 'partial', 'contained', 'similar', 'scan', 'identical'] as const).find(
    (r) => members.some((m) => m.relation === r),
  );
  return { id, kind: kind ?? weakest ?? 'identical', members, pairs };
}

/** Two books compared page by page; `gaps` as `[at, pages of a, pages of b]`. */
export function dupPair(
  a: string,
  b: string,
  verdict: DupPair['verdict'] = 'same',
  gaps: [DupPair['gaps'][number]['at'], number, number][] = [],
  cover: [number, number] = [1, 1],
): DupPair {
  return {
    a,
    b,
    verdict,
    coverA: cover[0],
    coverB: cover[1],
    gaps: gaps.map(([at, x, y]) => ({ at, a: x, b: y, pageA: 1, pageB: 1 })),
  };
}

/** The event a finished search sends. */
export function dupDone(groups: DupGroup[], overrides: Partial<DupStats> = {}): DupEvent {
  return {
    kind: 'done',
    groups,
    stats: dupStats(overrides),
    cancelled: false,
    elapsedMs: 65_000,
    errorList: [],
  };
}

/** A progress event with sensible values. */
export function dupProgress(
  overrides: Partial<Extract<DupEvent, { kind: 'progress' }>> = {},
): DupEvent {
  return {
    kind: 'progress',
    phase: 'hashing',
    done: 1,
    total: 4,
    elapsedMs: 1,
    paused: false,
    phaseNo: 2,
    phases: 4,
    ...overrides,
  };
}
