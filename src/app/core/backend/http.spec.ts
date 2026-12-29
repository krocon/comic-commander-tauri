import { vi } from 'vitest';
import { FsError } from '../errors/fs-error';
import { httpCall, httpHealth, httpStream } from './http';

const encoder = new TextEncoder();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/**
 * An event stream that hands out `chunks` one by one; `lost`: the connection breaks after them
 * instead of ending.
 */
function eventStream(chunks: (string | Uint8Array)[], lost = false): Response {
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < chunks.length) {
        const chunk = chunks[i++];
        controller.enqueue(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
      } else if (lost) {
        controller.error(new Error('connection reset'));
      } else {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
}

const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

/** Replaces `fetch`; returns the calls. */
function stubFetch(answer: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve().then(answer);
  });
  return calls;
}

const tick = () => new Promise((r) => setTimeout(r));

afterEach(() => vi.unstubAllGlobals());

describe('httpCall', () => {
  it('can be given up: the request goes away, the call fails', async () => {
    const giveUp = new AbortController();
    vi.stubGlobal(
      'fetch',
      (_: string, init: RequestInit) =>
        new Promise((_ok, fail) => {
          init.signal!.addEventListener('abort', () => fail(new DOMException('', 'AbortError')));
        }),
    );
    const answer = httpCall('dedupe_script', {}, { signal: giveUp.signal });
    giveUp.abort();
    await expect(answer).rejects.toMatchObject({ code: 'backend_unavailable' });
  });

  it('posts the arguments as JSON with our header and returns the answer', async () => {
    const calls = stubFetch(() => json({ config: { categories: [] }, warning: null }));
    const loaded = await httpCall('load_categories', { a: 'ä' });
    expect(loaded).toEqual({ config: { categories: [] }, warning: null });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('api/load_categories');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.body).toBe('{"a":"ä"}');
    expect(calls[0].init.headers).toEqual({
      'content-type': 'application/json',
      'x-cc-request': '1',
    });
    expect(calls[0].init.keepalive).toBe(false);
    expect(calls[0].init.credentials).toBe('same-origin');
    // no arguments: an empty object; `void` comes back as null
    stubFetch(() => json(null));
    expect(await httpCall('cancel_scan')).toBeNull();
  });

  it('can outlive the page (closing a book on leaving)', async () => {
    const calls = stubFetch(() => json(null));
    await httpCall('close_book', { token: 't' }, { keepalive: true });
    expect(calls[0].init.keepalive).toBe(true);
  });

  it('rejects with the FsError of the server', async () => {
    const error: FsError = { code: 'outside_library', message: 'no', path: '/etc' };
    stubFetch(() => json(error, 400));
    await expect(httpCall('save_categories', {})).rejects.toEqual(error);
    // a code this frontend does not know (a newer server) is "unknown", never a crash
    stubFetch(() => json({ code: 'bad_request', message: 'arguments do not fit' }, 400));
    await expect(httpCall('x')).rejects.toMatchObject({ code: 'unknown' });
  });

  it('tells "no backend" when nothing of ours answers', async () => {
    // `pnpm start` without a server: the dev server's 404 page
    stubFetch(() => new Response('<html>Cannot POST</html>', { status: 404 }));
    await expect(httpCall('load_categories')).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    // a proxy whose server is down
    stubFetch(() => new Response('Bad Gateway', { status: 502 }));
    await expect(httpCall('load_categories')).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    // no network at all
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(httpCall('load_categories')).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    // an answer of someone else (a login page of a proxy)
    stubFetch(() => new Response('<html>', { status: 200 }));
    await expect(httpCall('load_categories')).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    // the guard of our server (plain text): something went wrong
    stubFetch(() => new Response('not from our pages', { status: 403 }));
    await expect(httpCall('load_categories')).rejects.toMatchObject({ code: 'unknown' });
  });
});

describe('httpStream', () => {
  it('resolves with the result, then passes the events on until the stream ends', async () => {
    stubFetch(() =>
      eventStream([
        frame('result', { token: 't1' }) + frame('message', { kind: 'dims', n: 1 }),
        ': ping\n\n',
        frame('message', { kind: 'done' }),
        frame('end', {}),
      ]),
    );
    const events: unknown[] = [];
    const lost = vi.fn();
    const result = await httpStream('open_book', { bookId: 'b' }, (e) => events.push(e), lost);
    expect(result).toEqual({ token: 't1' });
    await tick();
    await tick();
    expect(events).toEqual([{ kind: 'dims', n: 1 }, { kind: 'done' }]);
    expect(lost).not.toHaveBeenCalled();
  });

  it('puts characters together that were cut by the network', async () => {
    const bytes = encoder.encode(
      frame('result', null) + frame('message', { name: 'Hägar 🦸' }) + frame('end', {}),
    );
    // one byte per piece: every multi-byte character is split
    const pieces = [...bytes].map((b) => new Uint8Array([b]));
    stubFetch(() => eventStream(pieces));
    const events: unknown[] = [];
    await httpStream(
      'open_category',
      { id: 'c' },
      (e) => events.push(e),
      () => undefined,
    );
    await vi.waitFor(() => expect(events).toEqual([{ name: 'Hägar 🦸' }]));
  });

  it('reports a stream that stops without `end` as lost – once', async () => {
    stubFetch(() =>
      eventStream([frame('result', null), frame('message', { kind: 'started' })], true),
    );
    const events: unknown[] = [];
    const lost = vi.fn();
    await httpStream('open_category', { id: 'c' }, (e) => events.push(e), lost);
    await vi.waitFor(() => expect(lost).toHaveBeenCalledTimes(1));
    expect(events).toEqual([{ kind: 'started' }]);
    // the server let us go (we did not keep up): the stream just closes, without `end`
    stubFetch(() => eventStream([frame('result', null), frame('message', { kind: 'batch' })]));
    const closed = vi.fn();
    await httpStream('open_category', { id: 'c' }, () => undefined, closed);
    await vi.waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
  });

  it('rejects when the stream ends before the answer', async () => {
    stubFetch(() => eventStream([': ping\n\n'], true));
    const lost = vi.fn();
    await expect(httpStream('open_book', {}, () => undefined, lost)).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    expect(lost).not.toHaveBeenCalled();
  });

  it('fails like a plain command: status and FsError, or no backend', async () => {
    stubFetch(() => json({ code: 'unknown_category', message: 'x' }, 404));
    await expect(
      httpStream(
        'open_category',
        {},
        () => undefined,
        () => undefined,
      ),
    ).rejects.toEqual({
      code: 'unknown_category',
      message: 'x',
    });
    stubFetch(() => json({ code: 'busy', message: 'too many event streams' }, 503));
    await expect(
      httpStream(
        'open_book',
        {},
        () => undefined,
        () => undefined,
      ),
    ).rejects.toMatchObject({
      code: 'busy',
    });
    stubFetch(() => json({ ok: true }));
    await expect(
      httpStream(
        'open_book',
        {},
        () => undefined,
        () => undefined,
      ),
    ).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(
      httpStream(
        'open_book',
        {},
        () => undefined,
        () => undefined,
      ),
    ).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
  });

  it('goes on after a listener that throws', async () => {
    stubFetch(() =>
      eventStream([
        frame('result', 'thumbs-1'),
        frame('message', { n: 1 }),
        frame('message', { n: 2 }),
        frame('end', {}),
      ]),
    );
    const seen: number[] = [];
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const id = await httpStream<string, { n: number }>(
      'start_generate_thumbs',
      {},
      (e) => {
        seen.push(e.n);
        if (e.n === 1) throw new Error('store bug');
      },
      () => undefined,
    );
    expect(id).toBe('thumbs-1');
    await vi.waitFor(() => expect(seen).toEqual([1, 2]));
    expect(quiet).toHaveBeenCalledTimes(1);
    quiet.mockRestore();
  });
});

describe('httpHealth', () => {
  it('returns the instance of the server, or null', async () => {
    const calls = stubFetch(() => json({ status: 'ok', version: '1.0.1', instance: 'abc' }));
    expect(await httpHealth()).toEqual({ status: 'ok', version: '1.0.1', instance: 'abc' });
    expect(calls[0].url).toBe('api/health');
    stubFetch(() => new Response('<html>', { status: 200 }));
    expect(await httpHealth()).toBeNull();
    stubFetch(() => json({ status: 'ok' }));
    expect(await httpHealth()).toBeNull();
    stubFetch(() => new Response('', { status: 404 }));
    expect(await httpHealth()).toBeNull();
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await httpHealth()).toBeNull();
  });
});
