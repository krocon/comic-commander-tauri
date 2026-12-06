import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Host, HOST } from '../backend/host';
import { BackendJobsApi } from './jobs-api';
import { JobEvent } from './jobs.models';

const encoder = new TextEncoder();
const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

function stubFetch(text: string) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(
      new Response(encoder.encode(text), { headers: { 'content-type': 'text/event-stream' } }),
    );
  });
  return calls;
}

function api(host: Host): BackendJobsApi {
  TestBed.configureTestingModule({
    providers: [BackendJobsApi, { provide: HOST, useValue: host }],
  });
  return TestBed.inject(BackendJobsApi);
}

afterEach(() => vi.unstubAllGlobals());

describe('jobs in a browser (design 016 E11)', () => {
  it('joins the job that runs on the server', async () => {
    const jobs = api('web');
    const calls = stubFetch(
      frame('result', 'thumbs-3') +
        frame('message', { kind: 'counting', found: 4, existing: 1 }) +
        frame('message', { kind: 'failed', error: { code: 'io', message: 'x' } }) +
        frame('end', {}),
    );
    const seen: JobEvent[] = [];
    expect(await jobs.attachThumbs((e) => seen.push(e))).toBe('thumbs-3');
    expect(calls[0].url).toBe('api/attach_job');
    expect(calls[0].init.body).toBe('{"kind":"thumbs"}');
    await vi.waitFor(() => expect(seen.map((e) => e.kind)).toEqual(['counting', 'failed']));
    // nothing runs
    stubFetch(frame('result', null) + frame('end', {}));
    expect(await jobs.attachThumbs(() => undefined)).toBeNull();
  });

  it('counts a run as failed when its events are lost', async () => {
    const jobs = api('web');
    stubFetch(
      frame('result', 'thumbs-1') + frame('message', { kind: 'counting', found: 0, existing: 0 }),
    );
    const seen: JobEvent[] = [];
    expect(await jobs.startGenerateThumbs(['c1'], (e) => seen.push(e))).toBe('thumbs-1');
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]).toMatchObject({ kind: 'failed', error: { code: 'backend_unavailable' } });
  });

  it('has nothing to join in the desktop app', async () => {
    const jobs = api('desktop');
    const calls = stubFetch('');
    expect(await jobs.attachThumbs(() => undefined)).toBeNull();
    expect(calls).toHaveLength(0);
  });
});
