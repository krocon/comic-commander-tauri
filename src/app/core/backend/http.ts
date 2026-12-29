import {
  backendUnavailable as unavailable,
  FsError,
  isFsError,
  toFsError,
} from '../errors/fs-error';
import { SseFrame, SseParser } from './sse';

/**
 * The backend over HTTP (design 016 E5) – the transport of the browser, as `invoke()` is the
 * transport of the desktop app. **The only place that calls `fetch()`.** Used by `call.ts`,
 * never by facades, stores or components.
 *
 * `POST api/<command>` with the arguments as JSON; the header `X-CC-Request` marks the request
 * as ours (a foreign page cannot send it without asking the server first – and the server never
 * says yes). A failed command answers with a status and an `FsError`.
 */
const HEADERS = { 'content-type': 'application/json', 'x-cc-request': '1' };

export interface HttpOptions {
  /** The request survives the page (closing a book on leaving). */
  keepalive?: boolean;
  /** Gives the request up: nobody needs its answer any more. The call then rejects. */
  signal?: AbortSignal;
}

function post(command: string, args: unknown, options: HttpOptions = {}): Promise<Response> {
  return fetch(`api/${command}`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(args ?? {}),
    credentials: 'same-origin',
    cache: 'no-store',
    keepalive: false,
    ...options,
  });
}

/** The error a failed answer stands for. */
async function errorOf(response: Response): Promise<FsError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // no JSON: not an answer of our server (a dev server's 404 page, a proxy's error page)
  }
  if (isFsError(body)) return toFsError(body);
  if (response.status === 404 || response.status >= 502) return unavailable();
  return { code: 'unknown', message: `HTTP ${response.status}` };
}

/** A command with a plain answer. */
export async function httpCall<T>(
  command: string,
  args?: Record<string, unknown>,
  options?: HttpOptions,
): Promise<T> {
  let response: Response;
  try {
    response = await post(command, args, options);
  } catch {
    throw unavailable();
  }
  if (!response.ok) throw await errorOf(response);
  try {
    return (await response.json()) as T;
  } catch {
    throw unavailable('the answer is no JSON');
  }
}

/**
 * A command that reports events: resolves with its return value (the first frame, `result`),
 * then calls `onEvent` for every event until the server ends the stream with `end`. When the
 * stream stops without `end` – connection lost, or this client did not keep up – `onLost` is
 * called once: the run may go on, but we no longer hear of it.
 */
export async function httpStream<T, E>(
  command: string,
  args: Record<string, unknown> | undefined,
  onEvent: (event: E) => void,
  onLost: () => void,
): Promise<T> {
  let response: Response;
  try {
    response = await post(command, args);
  } catch {
    throw unavailable();
  }
  if (!response.ok) throw await errorOf(response);
  const body = response.body;
  if (!body || !(response.headers.get('content-type') ?? '').startsWith('text/event-stream')) {
    throw unavailable('the answer is no event stream');
  }
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = new SseParser();
  return new Promise<T>((resolve, reject) => {
    let answered = false;
    let ended = false;
    const take = (frame: SseFrame) => {
      if (frame.event === 'result') {
        answered = true;
        resolve(JSON.parse(frame.data) as T);
      } else if (frame.event === 'end') {
        ended = true;
      } else if (frame.event === 'message') {
        const event = JSON.parse(frame.data) as E;
        try {
          onEvent(event);
        } catch (e) {
          // a listener's bug must not cost the events after it
          console.error('event listener', e);
        }
      }
    };
    const read = async () => {
      try {
        while (!ended) {
          const { done, value } = await reader.read();
          if (done) {
            parser.end().forEach(take);
            break;
          }
          parser.push(decoder.decode(value, { stream: true })).forEach(take);
        }
      } catch {
        // the connection broke or a frame was no JSON: the stream is lost
      }
      if (!answered) reject(unavailable('the stream ended before the answer'));
      else if (!ended) onLost();
      void reader.cancel().catch(() => undefined);
    };
    void read();
  });
}

export interface ServerHealth {
  status: string;
  version: string;
  /** Changes with every start of the server. */
  instance: string;
}

/** `GET api/health`; `null` when no server answers. */
export async function httpHealth(): Promise<ServerHealth | null> {
  try {
    const response = await fetch('api/health', { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) return null;
    const health = (await response.json()) as Partial<ServerHealth>;
    return typeof health.instance === 'string' ? (health as ServerHealth) : null;
  } catch {
    return null;
  }
}
