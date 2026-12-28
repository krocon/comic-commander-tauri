import { forwardRef, inject, Injectable } from '@angular/core';
import { AppInfo } from '../about/about.models';
import { call, callStream } from '../backend/call';
import { HOST } from '../backend/host';
import { untilOver } from '../backend/until-over';
import {
  FilingEvent,
  FilingOrders,
  FilingPlan,
  FilingShape,
  FilingSource,
  RegroupAsk,
} from './filing.models';

/**
 * Typed facade of filing books (design 021); tests bind `FakeFilingApi`. Only a server with an
 * import folder in its configuration has these commands.
 */
@Injectable({ providedIn: 'root', useClass: forwardRef(() => BackendFilingApi) })
export abstract class FilingApi {
  /** The import folder of the server; `null`: none, or this is the desktop app. */
  abstract importDir(): Promise<string | null>;
  /**
   * Looks what there is to do – changes nothing; the last event is `planned`. `layout`: how new
   * folders are made, `null` = as the library has them. Rejects with `job_running`,
   * `unknown_category`, `invalid_import_dir`. `regroup`: `layout` is the order wanted, `null` =
   * only what is there is looked at.
   */
  abstract startPlan(
    categoryId: string,
    source: FilingSource,
    layout: FilingShape | null,
    onEvent: (event: FilingEvent) => void,
    regroup?: RegroupAsk,
  ): Promise<string>;
  /** The last plan that was not carried out yet (a page loaded again). */
  abstract keptPlan(categoryId: string): Promise<FilingPlan | null>;
  /**
   * Carries out what was decided on a plan, once. Rejects with `plan_expired`, `job_running` and
   * for orders that do not fit the plan.
   */
  abstract start(
    planId: string,
    orders: FilingOrders,
    onEvent: (event: FilingEvent) => void,
  ): Promise<string>;
  /** Joins the run on the server (design 016 E11): its id, `null` = none. */
  abstract attach(onEvent: (event: FilingEvent) => void): Promise<string | null>;
  abstract pause(jobId: string, paused: boolean): Promise<void>;
  abstract cancel(jobId: string): Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class BackendFilingApi extends FilingApi {
  private readonly host = inject(HOST);

  async importDir(): Promise<string | null> {
    if (this.host !== 'web') return null;
    return (await call<AppInfo>('get_app_info')).importDir ?? null;
  }

  startPlan(
    categoryId: string,
    source: FilingSource,
    layout: FilingShape | null,
    onEvent: (event: FilingEvent) => void,
    regroup?: RegroupAsk,
  ): Promise<string> {
    const args = { categoryId, source, layout, ...regroup };
    return this.stream<string>('start_filing_plan', args, onEvent);
  }

  keptPlan(categoryId: string): Promise<FilingPlan | null> {
    return call<FilingPlan | null>('kept_filing_plan', { categoryId });
  }

  start(
    planId: string,
    orders: FilingOrders,
    onEvent: (event: FilingEvent) => void,
  ): Promise<string> {
    return this.stream<string>('start_filing', { planId, ...orders }, onEvent);
  }

  attach(onEvent: (event: FilingEvent) => void): Promise<string | null> {
    if (this.host !== 'web') return Promise.resolve(null);
    return this.stream<string | null>('attach_job', { kind: 'filing' }, onEvent);
  }

  private stream<T>(
    command: string,
    args: Record<string, unknown>,
    onEvent: (event: FilingEvent) => void,
  ): Promise<T> {
    const run = untilOver<FilingEvent>(onEvent, ['planned']);
    return callStream<T, FilingEvent>(command, args, run.see, run.lost);
  }

  pause(jobId: string, paused: boolean): Promise<void> {
    return call<void>('pause_job', { jobId, paused });
  }

  cancel(jobId: string): Promise<void> {
    return call<void>('cancel_job', { jobId });
  }
}
