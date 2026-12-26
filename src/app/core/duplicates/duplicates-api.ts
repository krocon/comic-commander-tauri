import { forwardRef, inject, Injectable } from '@angular/core';
import { call, callStream } from '../backend/call';
import { HOST } from '../backend/host';
import { backendUnavailable, FsError } from '../errors/fs-error';
import { DedupeEvent, DedupeGroup, DupEvent, DupOptions } from './duplicates.models';

/**
 * Typed facade of the duplicate commands (design 010); tests bind `FakeDuplicatesApi`. Bound to
 * the backend by default: the store is a root service many views reach.
 */
@Injectable({ providedIn: 'root', useClass: forwardRef(() => BackendDuplicatesApi) })
export abstract class DuplicatesApi {
  /**
   * `false` in a browser (design 010 §8): the server never deletes a book – the view shows the
   * groups, but no way to remove copies.
   */
  abstract readonly canRemove: boolean;
  /**
   * Starts the search for duplicates of one category; returns the job id (for `pause`/`cancel`).
   * `bookIds`: only these books – the open folder or series (design 018 E8); `null` = all.
   * Rejects with `job_running`, `unknown_category`, `outside_library`.
   */
  abstract startFind(
    categoryId: string,
    options: DupOptions,
    bookIds: readonly string[] | null,
    onEvent: (event: DupEvent) => void,
  ): Promise<string>;
  /**
   * Joins the search that is running on the server (design 016 E11) – a tab that was loaded
   * again, a second device: its id, then its last state and what follows as events. `null`:
   * nothing runs. The desktop app has one window and never needs it.
   */
  abstract attachFind(onEvent: (event: DupEvent) => void): Promise<string | null>;
  /**
   * Moves copies to the trash (desktop app only). Books by id, as the result showed them;
   * every copy is checked again right before it goes. `threshold`: the one of the search.
   * Rejects with `job_running`, `unknown_category`, `duplicate_changed` (a request that names a
   * book twice or nothing to remove) – in a browser always with `backend_unavailable`.
   */
  abstract startDedupe(
    categoryId: string,
    groups: DedupeGroup[],
    threshold: number,
    onEvent: (event: DedupeEvent) => void,
  ): Promise<string>;
  abstract pause(jobId: string, paused: boolean): Promise<void>;
  abstract cancel(jobId: string): Promise<void>;
}

/** Passes the events on; when they stop before the run was over, the run has failed for us. */
function untilOver<E extends { kind: string }>(
  onEvent: (event: E | { kind: 'failed'; error: FsError }) => void,
): { see: (event: E) => void; lost: () => void } {
  let over = false;
  return {
    see(e) {
      if (e.kind === 'done' || e.kind === 'failed') over = true;
      onEvent(e);
    },
    lost() {
      if (!over) onEvent({ kind: 'failed', error: backendUnavailable('connection lost') });
    },
  };
}

@Injectable({ providedIn: 'root' })
export class BackendDuplicatesApi extends DuplicatesApi {
  private readonly host = inject(HOST);

  get canRemove(): boolean {
    return this.host === 'desktop';
  }

  startFind(
    categoryId: string,
    options: DupOptions,
    bookIds: readonly string[] | null,
    onEvent: (event: DupEvent) => void,
  ): Promise<string> {
    const run = untilOver<DupEvent>(onEvent);
    return callStream<string, DupEvent>(
      'start_find_duplicates',
      bookIds ? { categoryId, options, bookIds } : { categoryId, options },
      run.see,
      run.lost,
    );
  }

  attachFind(onEvent: (event: DupEvent) => void): Promise<string | null> {
    if (this.host !== 'web') return Promise.resolve(null);
    const run = untilOver<DupEvent>(onEvent);
    return callStream<string | null, DupEvent>(
      'attach_job',
      { kind: 'duplicates' },
      run.see,
      run.lost,
    );
  }

  startDedupe(
    categoryId: string,
    groups: DedupeGroup[],
    threshold: number,
    onEvent: (event: DedupeEvent) => void,
  ): Promise<string> {
    // the server has no such command – do not even ask it
    if (!this.canRemove) {
      return Promise.reject(backendUnavailable('copies are removed in the desktop app only'));
    }
    const run = untilOver<DedupeEvent>(onEvent);
    return callStream<string, DedupeEvent>(
      'start_dedupe',
      { categoryId, groups, threshold },
      run.see,
      run.lost,
    );
  }

  pause(jobId: string, paused: boolean): Promise<void> {
    return call<void>('pause_job', { jobId, paused });
  }

  cancel(jobId: string): Promise<void> {
    return call<void>('cancel_job', { jobId });
  }
}
