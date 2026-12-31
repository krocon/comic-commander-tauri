import { Injectable } from '@angular/core';
import { FsError } from '../app/core/errors/fs-error';
import { FilingApi } from '../app/core/filing/filing-api';
import {
  FilingBranch,
  FilingEvent,
  FilingItem,
  FilingOrders,
  FilingPlan,
  FilingShape,
  FilingSource,
  PlanMerge,
  RegroupAsk,
  RegroupPlan,
} from '../app/core/filing/filing.models';
import { BookEntry } from '../app/core/scan/scan.models';

/**
 * Test double of `FilingApi` (never import in app code): records calls, `emit` sends an event to
 * the listener of the last start.
 */
@Injectable()
export class FakeFilingApi extends FilingApi {
  dir: string | null = '/comics/_Imports';
  readonly calls: string[] = [];
  readonly plans: {
    categoryId: string;
    source: FilingSource;
    layout: FilingShape | null;
    regroup?: RegroupAsk;
  }[] = [];
  readonly starts: { planId: string; orders: FilingOrders }[] = [];
  emit: (event: FilingEvent) => void = () => undefined;
  failWith: FsError | null = null;
  kept: FilingPlan | null = null;
  /** The run a page joins; `null` = nothing runs on the server. */
  attached: string | null = null;
  private seq = 0;

  importDir(): Promise<string | null> {
    return Promise.resolve(this.dir);
  }

  startPlan(
    categoryId: string,
    source: FilingSource,
    layout: FilingShape | null,
    onEvent: (event: FilingEvent) => void,
    regroup?: RegroupAsk,
  ): Promise<string> {
    this.calls.push(`plan ${categoryId} ${source}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.plans.push({ categoryId, source, layout, ...(regroup ? { regroup } : {}) });
    this.emit = onEvent;
    return Promise.resolve(`filing-${++this.seq}`);
  }

  keptPlan(categoryId: string): Promise<FilingPlan | null> {
    this.calls.push(`kept ${categoryId}`);
    return Promise.resolve(this.kept?.categoryId === categoryId ? this.kept : null);
  }

  start(
    planId: string,
    orders: FilingOrders,
    onEvent: (event: FilingEvent) => void,
  ): Promise<string> {
    this.calls.push(`start ${planId}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.starts.push({ planId, orders });
    this.emit = onEvent;
    return Promise.resolve(`filing-${++this.seq}`);
  }

  attach(onEvent: (event: FilingEvent) => void): Promise<string | null> {
    if (this.attached) this.emit = onEvent;
    return Promise.resolve(this.attached);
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

export const BRANCHES: FilingBranch[] = [
  { name: '_deu', shape: 'letters2' },
  { name: '_eng', shape: 'series' },
];

/** An item that belongs into `branch`, with a place in both. */
export function filingItem(
  book: BookEntry,
  branch: number | null,
  overrides: Partial<FilingItem> = {},
): FilingItem {
  return {
    book,
    branch,
    targets: [
      { folder: '_deu/a/as/Asterix', new: false, taken: false },
      { folder: '_eng/Asterix', new: true, taken: false },
    ],
    ...overrides,
  };
}

export function filingPlan(overrides: Partial<FilingPlan> = {}): FilingPlan {
  return {
    id: 'filing-1',
    categoryId: 'c1',
    source: 'imports',
    branches: BRANCHES,
    proposed: null,
    items: [],
    partners: [],
    groups: [],
    folders: [],
    merges: [],
    last: null,
    undo: false,
    more: 0,
    unseen: 0,
    canReplace: true,
    regroup: null,
    ...overrides,
  };
}

/** Two folders that go into another one, one of them only perhaps, and one that cannot. */
export const MERGES: PlanMerge[] = [
  {
    id: 'm1',
    from: '_deu/b/be/Betty & Dodge',
    to: '_deu/b/be/Betty und Dodge',
    books: 4,
    taken: 1,
    sure: true,
  },
  {
    id: 'm2',
    from: '_deu/a/at/Atlantic',
    to: '_deu/a/at/Atlantis',
    books: 2,
    taken: 0,
    sure: false,
  },
  {
    id: 'm3',
    from: '_deu/o/on/OnkelDagobert',
    to: '_deu/o/on/Onkel Dagobert',
    books: 1,
    taken: 1,
    sure: true,
  },
];

/** Two folders that move, one whose place is taken. */
export function regroupPlan(overrides: Partial<RegroupPlan> = {}): FilingPlan {
  return filingPlan({
    source: 'regroup',
    regroup: {
      areas: [
        { id: 'a1', name: '_deu', shape: 'letters2', books: 78289 },
        { id: 'a2', name: '_eng', shape: 'series', books: 1200 },
      ],
      area: 'a1',
      shape: 'letters1',
      undo: false,
      folders: [
        { id: 'f1', from: '_deu/a/as/Asterix', to: '_deu/a/Asterix', books: 40, taken: false },
        { id: 'f2', from: '_deu/b/be/Bessy', to: '_deu/b/Bessy', books: 2, taken: false },
        { id: 'f3', from: '_deu/d/do/do', to: '_deu/d/do', books: 1, taken: true },
      ],
      there: 5,
      loose: 12,
      others: 1,
      otherBooks: 340,
      last: null,
      ...overrides,
    },
  });
}

export function filingDone(
  overrides: Partial<Extract<FilingEvent, { kind: 'done' }>> = {},
): Extract<FilingEvent, { kind: 'done' }> {
  return {
    kind: 'done',
    filed: [],
    replaced: [],
    discarded: [],
    skipped: [],
    foldersRemoved: 0,
    foldersLeft: 0,
    coversLeft: 0,
    cancelled: false,
    ...overrides,
  };
}
