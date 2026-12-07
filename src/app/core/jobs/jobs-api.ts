import { inject, Injectable } from '@angular/core';
import { call, callStream } from '../backend/call';
import { HOST } from '../backend/host';
import { backendUnavailable } from '../errors/fs-error';
import { JobEvent } from './jobs.models';

/** Typed facade of the job commands (design 007); tests bind `FakeJobsApi`. */
export abstract class JobsApi {
  /** Starts making the missing covers of `categoryIds` (empty = all); returns the job id. */
  abstract startGenerateThumbs(
    categoryIds: string[],
    onEvent: (event: JobEvent) => void,
  ): Promise<string>;
  /**
   * Joins the thumbnail job that is running on the server (design 016 E11) – a tab that was
   * loaded again, a second device: its id, then its last state and what follows as events.
   * `null`: nothing runs. The desktop app has one window and never needs it.
   */
  abstract attachThumbs(onEvent: (event: JobEvent) => void): Promise<string | null>;
  abstract pause(jobId: string, paused: boolean): Promise<void>;
  abstract cancel(jobId: string): Promise<void>;
}

/** Passes the events on; when they stop before the run was over, the run has failed for us. */
function untilOver(onEvent: (event: JobEvent) => void): {
  see: (event: JobEvent) => void;
  lost: () => void;
} {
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

@Injectable()
export class BackendJobsApi extends JobsApi {
  private readonly host = inject(HOST);

  startGenerateThumbs(categoryIds: string[], onEvent: (event: JobEvent) => void): Promise<string> {
    const run = untilOver(onEvent);
    return callStream<string, JobEvent>(
      'start_generate_thumbs',
      { categoryIds },
      run.see,
      run.lost,
    );
  }

  attachThumbs(onEvent: (event: JobEvent) => void): Promise<string | null> {
    if (this.host !== 'web') return Promise.resolve(null);
    const run = untilOver(onEvent);
    return callStream<string | null, JobEvent>('attach_job', { kind: 'thumbs' }, run.see, run.lost);
  }

  pause(jobId: string, paused: boolean): Promise<void> {
    return call<void>('pause_job', { jobId, paused });
  }

  cancel(jobId: string): Promise<void> {
    return call<void>('cancel_job', { jobId });
  }
}
