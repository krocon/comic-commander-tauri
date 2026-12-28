import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { filingPlan } from '../../../testing/fake-filing-api';
import { Host, HOST } from '../backend/host';
import { BackendFilingApi } from './filing-api';
import { FilingEvent } from './filing.models';

const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

function stubFetch(text: string, type = 'text/event-stream') {
  const calls: { url: string; body: unknown }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse((init.body as string) || '{}') });
    return Promise.resolve(
      new Response(new TextEncoder().encode(text), { headers: { 'content-type': type } }),
    );
  });
  return calls;
}

function api(host: Host): BackendFilingApi {
  TestBed.configureTestingModule({
    providers: [BackendFilingApi, { provide: HOST, useValue: host }],
  });
  return TestBed.inject(BackendFilingApi);
}

afterEach(() => vi.unstubAllGlobals());

describe('filing books on a server (design 021)', () => {
  it('a plan ends the look: no lost connection after it', async () => {
    const plan = filingPlan();
    const calls = stubFetch(
      frame('result', 'filing-1') + frame('message', { kind: 'planned', plan }) + frame('end', {}),
    );
    const seen: FilingEvent[] = [];
    const id = await api('web').startPlan('c1', 'loose', 'series', (e) => seen.push(e));
    expect(id).toBe('filing-1');
    expect(calls).toEqual([
      {
        url: 'api/start_filing_plan',
        body: { categoryId: 'c1', source: 'loose', layout: 'series' },
      },
    ]);
    await vi.waitFor(() => expect(seen).toEqual([{ kind: 'planned', plan }]));
    await new Promise((r) => setTimeout(r));
    expect(seen).toHaveLength(1);
  });

  it('sends the orders by id and branch, never a folder', async () => {
    const calls = stubFetch(frame('result', 'filing-2'));
    const seen: FilingEvent[] = [];
    const orders = {
      file: [{ bookId: 'a', branch: 1 }],
      groups: [{ keep: 'b', remove: [{ bookId: 'c', relation: 'scan' as const }] }],
      discard: 'move' as const,
    };
    await api('web').start('filing-1', orders, (e) => seen.push(e));
    expect(calls[0]).toEqual({ url: 'api/start_filing', body: { planId: 'filing-1', ...orders } });
    // the connection was lost before the run was over
    await vi.waitFor(() => expect(seen.map((e) => e.kind)).toEqual(['failed']));
  });

  it('the server names its import folder; the desktop app never asks', async () => {
    const calls = stubFetch(JSON.stringify({ importDir: '/comics/_Imports' }), 'application/json');
    expect(await api('web').importDir()).toBe('/comics/_Imports');
    TestBed.resetTestingModule();
    const desktop = api('desktop');
    expect(await desktop.importDir()).toBeNull();
    expect(await desktop.attach(() => undefined)).toBeNull();
    expect(calls).toHaveLength(1);
  });
});
