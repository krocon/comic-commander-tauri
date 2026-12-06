import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { HOST } from '../backend/host';
import { BackendCategoriesApi, MAX_IMPORT_BYTES, pickFile } from './categories-api';

function stubFetch(body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(
      new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }),
    );
  });
  return calls;
}

function api(): BackendCategoriesApi {
  TestBed.configureTestingModule({
    providers: [BackendCategoriesApi, { provide: HOST, useValue: 'web' }],
  });
  return TestBed.inject(BackendCategoriesApi);
}

/** The file input the facade put into the page; answers its dialog. */
function answerFileDialog(file: File | null): void {
  const input = document.body.querySelector<HTMLInputElement>('input[type=file]')!;
  expect(input.accept).toBe('.json,application/json');
  expect(input.hidden).toBe(true);
  if (file) {
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
  } else {
    input.dispatchEvent(new Event('cancel'));
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('categories in a browser (design 016)', () => {
  it('imports an old config the browser read', async () => {
    const preview = { file: 'config.json', categories: [], notes: [] };
    const calls = stubFetch(preview);
    const pending = api().importLegacy();
    answerFileDialog(
      new File(['{"categories":[]}'], 'Größe config.json', { type: 'application/json' }),
    );
    expect(await pending).toEqual(preview);
    expect(calls[0].url).toBe('api/import_legacy_text');
    expect(JSON.parse(calls[0].init.body as string)).toEqual({
      text: '{"categories":[]}',
      name: 'Größe config.json',
    });
    // the input is gone again
    expect(document.body.querySelector('input[type=file]')).toBeNull();
  });

  it('returns null when the dialog is cancelled and refuses a file that is too big', async () => {
    const calls = stubFetch(null);
    const categories = api();
    const cancelled = categories.importLegacy();
    answerFileDialog(null);
    expect(await cancelled).toBeNull();
    const big = categories.importLegacy();
    answerFileDialog(new File([new Uint8Array(MAX_IMPORT_BYTES + 1)], 'big.json'));
    await expect(big).rejects.toMatchObject({ code: 'invalid_legacy_config' });
    expect(calls).toHaveLength(0);
    expect(document.body.querySelector('input[type=file]')).toBeNull();
  });

  it('lists the folders of the server', async () => {
    const listing = { path: '/comics', parent: null, folders: [], truncated: false };
    const calls = stubFetch(listing);
    expect(await api().listFolders(null)).toEqual(listing);
    expect(calls[0].url).toBe('api/list_folders');
    expect(calls[0].init.body).toBe('{"path":null}');
  });

  it('picks one file', async () => {
    const picked = pickFile(document, '.txt');
    const input = document.body.querySelector<HTMLInputElement>('input[type=file]')!;
    const file = new File(['x'], 'a.txt');
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    expect(await picked).toBe(file);
  });
});
