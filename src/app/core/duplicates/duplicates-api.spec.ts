import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  dupDone,
  dupGroup,
  dupMember,
  FakeDuplicatesApi,
} from '../../../testing/fake-duplicates-api';
import { Host, HOST } from '../backend/host';
import { BackendDuplicatesApi } from './duplicates-api';
import { DedupeEvent, DupEvent, relationBetween } from './duplicates.models';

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

function api(host: Host): BackendDuplicatesApi {
  TestBed.configureTestingModule({
    providers: [BackendDuplicatesApi, { provide: HOST, useValue: host }],
  });
  return TestBed.inject(BackendDuplicatesApi);
}

afterEach(() => vi.unstubAllGlobals());

describe('duplicates in a browser (design 010 §8)', () => {
  const options = { similar: true, scan: true, name: false, threshold: 8 };

  it('starts the search on the server with the arguments of the command', async () => {
    const dup = api('web');
    const done = dupDone([dupGroup(1, [dupMember('a'), dupMember('b')])], { books: 2 });
    const calls = stubFetch(
      frame('result', 'duplicates-1') +
        frame('message', {
          kind: 'progress',
          phase: 'hashing',
          done: 1,
          total: 2,
          currentFile: 'Serie/Band 01.cbz',
          elapsedMs: 12,
          phaseNo: 2,
          phases: 4,
          paused: false,
        }) +
        frame('message', done) +
        frame('end', {}),
    );
    const seen: DupEvent[] = [];
    expect(await dup.startFind('c1', options, null, (e) => seen.push(e))).toBe('duplicates-1');
    expect(calls[0].url).toBe('api/start_find_duplicates');
    expect(JSON.parse(calls[0].init.body as string)).toEqual({ categoryId: 'c1', options });
    await vi.waitFor(() => expect(seen.map((e) => e.kind)).toEqual(['progress', 'done']));
    expect(seen[1]).toEqual(done);
  });

  it('names the books to search in, when it is only a part (design 018 E8)', async () => {
    const calls = stubFetch(frame('result', 'duplicates-1') + frame('end', {}));
    await api('web').startFind('c1', options, ['a', 'b'], () => undefined);
    expect(JSON.parse(calls[0].init.body as string)).toEqual({
      categoryId: 'c1',
      options,
      bookIds: ['a', 'b'],
    });
  });

  it('joins the search that runs on the server', async () => {
    const dup = api('web');
    const calls = stubFetch(
      frame('result', 'duplicates-3') +
        frame('message', { kind: 'failed', error: { code: 'io', message: 'x' } }) +
        frame('end', {}),
    );
    const seen: DupEvent[] = [];
    expect(await dup.attachFind((e) => seen.push(e))).toBe('duplicates-3');
    expect(calls[0].url).toBe('api/attach_job');
    expect(calls[0].init.body).toBe('{"kind":"duplicates"}');
    await vi.waitFor(() => expect(seen.map((e) => e.kind)).toEqual(['failed']));
    // nothing runs
    stubFetch(frame('result', null) + frame('end', {}));
    expect(await dup.attachFind(() => undefined)).toBeNull();
  });

  it('asks a server for the result it kept, the desktop app never', async () => {
    const calls = stubFetch('null');
    expect(await api('web').keptResult('c1')).toBeNull();
    expect(calls[0].url).toBe('api/kept_duplicates');
    expect(calls[0].init.body).toBe('{"categoryId":"c1"}');
  });

  it('counts a search as failed when its events are lost', async () => {
    const dup = api('web');
    stubFetch(
      frame('result', 'duplicates-1') +
        frame('message', {
          kind: 'progress',
          phase: 'listing',
          done: 0,
          total: 0,
          elapsedMs: 0,
          phaseNo: 2,
          phases: 4,
          paused: false,
        }),
    );
    const seen: DupEvent[] = [];
    await dup.startFind('c1', options, null, (e) => seen.push(e));
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]).toMatchObject({ kind: 'failed', error: { code: 'backend_unavailable' } });
  });

  it('never asks the server to remove copies', async () => {
    const dup = api('web');
    const calls = stubFetch('');
    expect(dup.canRemove).toBe(false);
    const seen: DedupeEvent[] = [];
    await expect(
      dup.startDedupe(
        'c1',
        [
          {
            keep: { bookId: 'a', size: 1, modifiedMs: 1 },
            remove: [{ bookId: 'b', size: 1, modifiedMs: 1, relation: 'identical' }],
          },
        ],
        8,
        (e) => seen.push(e),
      ),
    ).rejects.toMatchObject({ code: 'backend_unavailable' });
    expect(calls).toHaveLength(0);
    expect(seen).toHaveLength(0);
  });

  it('pauses and cancels like every job', async () => {
    const dup = api('web');
    const calls = stubFetch('null');
    await dup.pause('duplicates-1', true);
    await dup.cancel('duplicates-1');
    expect(calls.map((c) => [c.url, c.init.body])).toEqual([
      ['api/pause_job', '{"jobId":"duplicates-1","paused":true}'],
      ['api/cancel_job', '{"jobId":"duplicates-1"}'],
    ]);
  });
});

describe('duplicates in the desktop app', () => {
  it('has nothing to join and may remove copies', async () => {
    const dup = api('desktop');
    const calls = stubFetch('');
    expect(await dup.attachFind(() => undefined)).toBeNull();
    expect(dup.canRemove).toBe(true);
    expect(calls).toHaveLength(0);
  });
});

describe('the relation between two books of a group (design 010 E5)', () => {
  it('is the same bytes, the same pages or the same name', () => {
    const a = dupMember('a', { relation: 'identical', exact: 1, look: 1 });
    const twin = dupMember('b', { relation: 'identical', exact: 1, look: 1 });
    const repacked = dupMember('c', { relation: 'similar', exact: undefined, look: 1 });
    const otherPair = dupMember('d', { relation: 'identical', exact: 2, look: 1 });
    const named = dupMember('e', { relation: 'name', exact: undefined });
    const g = dupGroup(1, [a, twin, repacked, otherPair, named]);
    expect(relationBetween(g, a, twin)).toBe('identical');
    expect(relationBetween(g, a, repacked)).toBe('similar');
    expect(relationBetween(g, a, otherPair)).toBe('similar');
    expect(relationBetween(g, a, named)).toBe('name');
    expect(relationBetween(g, named, repacked)).toBe('name');
    // two pairs of the same bytes that only share a name are not `similar`
    const pairOne = dupMember('f', { exact: 1 });
    const pairTwo = dupMember('g', { exact: 2 });
    expect(relationBetween(g, pairOne, pairTwo)).toBe('name');
    expect(relationBetween(g, named, dupMember('h', { relation: 'name', exact: undefined }))).toBe(
      'name',
    );
  });
});

describe('FakeDuplicatesApi', () => {
  it('records the starts and hands the listener to the test', async () => {
    const fake = new FakeDuplicatesApi();
    const seen: string[] = [];
    const id = await fake.startFind(
      'c1',
      { similar: true, scan: true, name: true, threshold: 8 },
      null,
      (e) => seen.push(e.kind),
    );
    fake.emitFind(dupDone([]));
    const job = await fake.startDedupe('c1', [], 8, (e) => seen.push(e.kind));
    fake.emitDedupe({ kind: 'done', removed: [], skipped: [], coversLeft: 0, cancelled: false });
    await fake.pause(id, true);
    await fake.cancel(job);
    expect(seen).toEqual(['done', 'done']);
    expect(fake.calls).toEqual(['find c1', 'dedupe c1', 'pause duplicates-1', 'cancel dedupe-2']);
    expect(fake.finds[0].options.threshold).toBe(8);
    fake.failWith = { code: 'job_running', message: 'x' };
    await expect(
      fake.startFind('c1', fake.finds[0].options, null, () => undefined),
    ).rejects.toEqual(fake.failWith);
  });
});
