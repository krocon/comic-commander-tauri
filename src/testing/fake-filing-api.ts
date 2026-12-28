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
  readonly plans: { categoryId: string; source: FilingSource; layout: FilingShape | null }[] = [];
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
  ): Promise<string> {
    this.calls.push(`plan ${categoryId} ${source}`);
    if (this.failWith) return Promise.reject(this.failWith);
    this.plans.push({ categoryId, source, layout });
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
    more: 0,
    unseen: 0,
    canReplace: true,
    ...overrides,
  };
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
