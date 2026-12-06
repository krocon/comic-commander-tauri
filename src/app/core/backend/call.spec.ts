import { vi } from 'vitest';
import { call, callOnLeave, callStream } from './call';
import { detectHost } from './host';
import { imageUrl } from './image-url';

const encoder = new TextEncoder();

function stubFetch(answer: () => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(answer());
  });
  return calls;
}

interface Tauri {
  isTauri?: boolean;
  __TAURI_INTERNALS__?: unknown;
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as Tauri).isTauri;
  delete (globalThis as Tauri).__TAURI_INTERNALS__;
});

describe('the transport of the browser (no Tauri)', () => {
  it('is HTTP: commands, event streams and the last word of a page that is left', async () => {
    expect(detectHost()).toBe('web');
    const calls = stubFetch(
      () => new Response('"/comics"', { headers: { 'content-type': 'application/json' } }),
    );
    expect(await call<string>('default_comics_dir')).toBe('/comics');
    expect(calls[0].url).toBe('api/default_comics_dir');

    const stream = stubFetch(
      () =>
        new Response(
          encoder.encode(
            'event: result\ndata: null\n\nevent: message\ndata: {"kind":"done"}\n\nevent: end\ndata: {}\n\n',
          ),
          { headers: { 'content-type': 'text/event-stream' } },
        ),
    );
    const events: unknown[] = [];
    await callStream<void, unknown>('open_category', { id: 'c1' }, (e) => events.push(e));
    await vi.waitFor(() => expect(events).toEqual([{ kind: 'done' }]));
    // the arguments go as they are – no channel object in a request body
    expect(stream[0].init.body).toBe('{"id":"c1"}');

    const leaving = stubFetch(
      () => new Response('null', { headers: { 'content-type': 'application/json' } }),
    );
    callOnLeave('close_book', { token: 't' });
    expect(leaving[0].url).toBe('api/close_book');
    expect(leaving[0].init.keepalive).toBe(true);
  });

  it('asks the server for images by route, relative to the page', () => {
    expect(imageUrl('cover', 'c0123456789ab.0123456789abcdef.1')).toBe(
      'cover/c0123456789ab.0123456789abcdef.1',
    );
    expect(imageUrl('page', '0123456789abcdef.12.2048')).toBe('page/0123456789abcdef.12.2048');
  });
});

describe('the transport of the desktop app (Tauri)', () => {
  it('is invoke(), a Channel and the URI schemes', async () => {
    const invoked: { cmd: string; args: Record<string, unknown> }[] = [];
    (globalThis as Tauri).isTauri = true;
    (globalThis as Tauri).__TAURI_INTERNALS__ = {
      invoke: (cmd: string, args: Record<string, unknown>) => {
        invoked.push({ cmd, args });
        return cmd === 'fails'
          ? Promise.reject({ code: 'not_found', message: 'x' })
          : Promise.resolve('ok');
      },
      transformCallback: () => 1,
      unregisterCallback: () => undefined,
      convertFileSrc: (path: string, scheme: string) => `${scheme}://localhost/${path}`,
    };
    const fetched = stubFetch(() => new Response('never'));
    expect(detectHost()).toBe('desktop');
    expect(await call<string>('load_categories', { a: 1 })).toBe('ok');
    expect(invoked[0]).toEqual({ cmd: 'load_categories', args: { a: 1 } });
    await expect(call('fails')).rejects.toEqual({ code: 'not_found', message: 'x' });
    await callStream<string, unknown>('open_category', { id: 'c1' }, () => undefined);
    expect(invoked[2].cmd).toBe('open_category');
    expect(invoked[2].args['id']).toBe('c1');
    expect(invoked[2].args['onEvent']).toBeDefined();
    // nothing to say on leaving: the window takes its books with it
    callOnLeave('close_book', { token: 't' });
    expect(invoked).toHaveLength(3);
    expect(fetched).toHaveLength(0);
    expect(imageUrl('cover', 'c.b.0')).toBe('cccover://localhost/c.b.0');
    expect(imageUrl('page', 't.1.0')).toBe('ccpage://localhost/t.1.0');
  });
});
