import { backendUnavailable, FsError } from '../errors/fs-error';

/**
 * Passes the events of a job on; when the stream stops before the run was over, the run has
 * failed for us. `ends`: the kinds that end it besides `done` and `failed`.
 */
export function untilOver<E extends { kind: string }>(
  onEvent: (event: E | { kind: 'failed'; error: FsError }) => void,
  ends: readonly string[] = [],
): { see: (event: E) => void; lost: () => void } {
  let over = false;
  return {
    see(e) {
      if (e.kind === 'done' || e.kind === 'failed' || ends.includes(e.kind)) over = true;
      onEvent(e);
    },
    lost() {
      if (!over) onEvent({ kind: 'failed', error: backendUnavailable('connection lost') });
    },
  };
}
