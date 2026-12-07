import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Host, HOST } from '../backend/host';
import { BackendReaderApi, pagePath } from './reader-api';
import { ReaderEvent } from './reader.models';

const encoder = new TextEncoder();
const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

function stubFetch(answer: (url: string) => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(answer(url));
  });
  return calls;
}

function events(text: string): Response {
  return new Response(encoder.encode(text), { headers: { 'content-type': 'text/event-stream' } });
}

function api(host: Host): BackendReaderApi {
  TestBed.configureTestingModule({
    providers: [BackendReaderApi, { provide: HOST, useValue: host }],
  });
  return TestBed.inject(BackendReaderApi);
}

const opened = { token: 'tok1', pages: [], lastPage: null, rotation: 0, extracting: false };

afterEach(() => vi.unstubAllGlobals());

describe('page URLs', () => {
  it('carry a token, the page and the width – never a path', () => {
    expect(pagePath('0123456789abcdef', 12, 2048)).toBe('0123456789abcdef.12.2048');
    const p = pagePath('0123456789abcdef', 0, 0);
    expect(encodeURIComponent(p)).toBe(p);
  });

  it('are routes of the server in a browser', () => {
    const reader = api('web');
    expect(reader.pageUrl('0123456789abcdef', 3, 1600)).toBe('page/0123456789abcdef.3.1600');
    expect(reader.pageUrl('0123456789abcdef', 3, 1600, 2)).toBe(
      'page/0123456789abcdef.3.1600?retry=2',
    );
  });
});

describe('the reader in a browser (design 016)', () => {
  it('tells the store when the events of an open book are lost', async () => {
    const reader = api('web');
    // the stream stops without `end` before the pass was over
    stubFetch(() =>
      events(frame('result', opened) + frame('message', { kind: 'dims', pages: [] })),
    );
    const seen: ReaderEvent[] = [];
    await reader.open('c1', 'b1', (e) => seen.push(e));
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]).toMatchObject({ kind: 'failed', error: { code: 'backend_unavailable' } });
    // after `done` nothing is missing
    stubFetch(() => events(frame('result', opened) + frame('message', { kind: 'done' })));
    const quiet: ReaderEvent[] = [];
    await reader.open('c1', 'b1', (e) => quiet.push(e));
    await new Promise((r) => setTimeout(r, 5));
    expect(quiet).toEqual([{ kind: 'done' }]);
  });

  it('closes its books when the page is left', async () => {
    const reader = api('web');
    stubFetch(() => events(frame('result', opened) + frame('end', {})));
    await reader.open('c1', 'b1', () => undefined);
    stubFetch(() => events(frame('result', { ...opened, token: 'tok2' }) + frame('end', {})));
    await reader.open('c1', 'b2', () => undefined);
    const calls = stubFetch(
      () => new Response('null', { headers: { 'content-type': 'application/json' } }),
    );
    await reader.close('tok1');
    expect(calls.map((c) => c.init.body)).toEqual(['{"token":"tok1"}']);
    window.dispatchEvent(new Event('pagehide'));
    // only the book that is still open, with a request that outlives the page
    expect(calls.map((c) => [c.url, c.init.body, c.init.keepalive])).toEqual([
      ['api/close_book', '{"token":"tok1"}', false],
      ['api/close_book', '{"token":"tok2"}', true],
    ]);
    window.dispatchEvent(new Event('pagehide'));
    expect(calls).toHaveLength(2);
  });

  it('uses the full screen of the browser and follows it', async () => {
    const reader = api('web');
    let element: Element | null = null;
    const request = vi.fn(() => {
      element = document.documentElement;
      return Promise.resolve();
    });
    const exit = vi.fn(() => {
      element = null;
      return Promise.resolve();
    });
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => element,
    });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: request,
    });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
    const fetched = stubFetch(() => new Response('never'));
    expect(await reader.toggleFullscreen()).toBe(true);
    expect(await reader.toggleFullscreen()).toBe(false);
    expect([request.mock.calls.length, exit.mock.calls.length]).toEqual([1, 1]);
    expect(fetched).toHaveLength(0);
    // the browser leaves full screen by itself (Esc): the listener hears it
    const heard: boolean[] = [];
    const off = reader.onFullscreenChange((on) => heard.push(on));
    element = document.documentElement;
    document.dispatchEvent(new Event('fullscreenchange'));
    element = null;
    document.dispatchEvent(new Event('fullscreenchange'));
    off();
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(heard).toEqual([true, false]);
    // not allowed (an iPhone): the error goes to the store, which ignores it
    request.mockImplementationOnce(() => Promise.reject(new TypeError('not allowed')));
    await expect(reader.toggleFullscreen()).rejects.toBeInstanceOf(TypeError);
  });

  it('leaves the window to the desktop app', () => {
    const reader = api('desktop');
    const heard: boolean[] = [];
    reader.onFullscreenChange((on) => heard.push(on))();
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(heard).toEqual([]);
  });
});
