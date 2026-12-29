import { Channel, invoke } from '@tauri-apps/api/core';
import { toFsError } from '../errors/fs-error';
import { detectHost } from './host';
import { httpCall, httpStream } from './http';

/**
 * The way to the backend for the facades in `core/` – never used by components or stores. Two
 * transports behind the same commands (design 016 E6): `invoke()` in the desktop app, HTTP in a
 * browser (`http.ts`). **The only place that calls `invoke()` and creates a `Channel`.** Every
 * rejection is an `FsError`. `signal` gives a request up whose answer nobody needs any more;
 * `invoke()` has no such thing – the caller must not count on the rejection.
 */
export async function call<T>(
  command: string,
  args?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  if (detectHost() === 'web') return httpCall<T>(command, args, { signal });
  try {
    return await invoke<T>(command, args);
  } catch (e) {
    throw toFsError(e);
  }
}

/**
 * A command that reports events (`onEvent` is its `Channel` in Rust). `onLost` is called when
 * the events stop although the run was not over – only a network connection can do that; the
 * facade then tells its store how the run ended for us.
 */
export function callStream<T, E>(
  command: string,
  args: Record<string, unknown>,
  onEvent: (event: E) => void,
  onLost: () => void = () => undefined,
): Promise<T> {
  if (detectHost() === 'web') return httpStream<T, E>(command, args, onEvent, onLost);
  const channel = new Channel<E>();
  channel.onmessage = onEvent;
  return call<T>(command, { ...args, onEvent: channel });
}

/** A command the page sends while it is being left (closing a book): it must outlive the page. */
export function callOnLeave(command: string, args: Record<string, unknown>): void {
  if (detectHost() === 'web')
    void httpCall<void>(command, args, { keepalive: true }).catch(() => undefined);
}
