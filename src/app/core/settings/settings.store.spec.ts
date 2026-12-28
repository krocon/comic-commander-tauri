import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeSettingsApi } from '../../../testing/fake-settings-api';
import { Host, HOST } from '../backend/host';
import { language, setLanguage } from '../i18n/i18n';
import { LANGUAGE_CODES } from '../i18n/languages';
import { DEVICE_SETTINGS_KEY, DEVICE_STORE, DeviceStore } from './device-store';
import { SettingsApi } from './settings-api';
import { acceptsValue, DEFAULTS, SCHEMA, SETTING_KEYS } from './settings.models';
import { SAVE_DELAY_MS, SettingsStore } from './settings.store';
// @ts-expect-error – node module in a spec (vitest runs in node)
import { readFileSync } from 'node:fs';

class MapStore implements DeviceStore {
  readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('settings schema', () => {
  it('has a valid default for every key and the TS keys match the JSON', () => {
    for (const k of SETTING_KEYS) {
      expect(acceptsValue(SCHEMA[k], DEFAULTS[k]), k).toBe(true);
      expect(['device', 'app'], k).toContain(SCHEMA[k].scope);
    }
    const json = JSON.parse(readFileSync('src/app/core/settings/settings-schema.json', 'utf8'));
    expect(Object.keys(json).sort()).toEqual([...SETTING_KEYS].sort());
    expect(DEFAULTS['appearance.theme']).toBe('dark');
    expect(DEFAULTS['reader.preload']).toBe(3);
  });

  it('is the schema Rust compiles in', () => {
    const rust = readFileSync('src-tauri/src/settings-schema.json', 'utf8');
    const ours = readFileSync('src/app/core/settings/settings-schema.json', 'utf8');
    expect(JSON.parse(rust)).toEqual(JSON.parse(ours));
  });

  it('accepts like Rust does', () => {
    expect(acceptsValue(SCHEMA['reader.preload'], 6)).toBe(true);
    expect(acceptsValue(SCHEMA['reader.preload'], 7)).toBe(false);
    expect(acceptsValue(SCHEMA['reader.preload'], 1.5)).toBe(false);
    expect(acceptsValue(SCHEMA['reader.preload'], '3')).toBe(false);
    expect(acceptsValue(SCHEMA['general.language'], 'ja')).toBe(false);
    // every language of the app, in the order of the list
    const spec = SCHEMA['general.language'];
    expect(spec.type === 'enum' && spec.values).toEqual(['system', ...LANGUAGE_CODES]);
    expect(acceptsValue(SCHEMA['grid.titles'], 1)).toBe(false);
  });
});

describe('SettingsStore', () => {
  let api: FakeSettingsApi;
  let device: MapStore;

  function make(host: Host): SettingsStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: SettingsApi, useValue: api },
        { provide: HOST, useValue: host },
        { provide: DEVICE_STORE, useValue: device },
      ],
    });
    return TestBed.inject(SettingsStore);
  }

  const saves = () => api.calls.filter((c) => c.startsWith('save'));

  beforeEach(() => {
    vi.useFakeTimers();
    api = new FakeSettingsApi();
    device = new MapStore();
  });

  afterEach(() => {
    vi.useRealTimers();
    setLanguage('en');
  });

  it('starts with the defaults and reads the file once', async () => {
    api.stored = { 'general.language': 'de', 'covers.cacheLimitMb': 512, 'future.key': 1 };
    const store = make('desktop');
    expect(store.loaded()).toBe(false);
    expect(store.get('covers.cacheLimitMb')).toBe(2048);
    await Promise.all([store.init(), store.init()]);
    expect(api.calls).toEqual(['load']);
    expect(store.loaded()).toBe(true);
    expect(store.get('covers.cacheLimitMb')).toBe(512);
    expect(store.get('grid.titles')).toBe(false);
    expect(store.isChanged('covers.cacheLimitMb')).toBe(true);
    expect(store.isChanged('grid.titles')).toBe(false);
    expect(language()).toBe('de');
  });

  it('applies a change at once and writes it debounced, defaults are not stored', async () => {
    const store = make('desktop');
    await store.init();
    store.set('grid.titles', true);
    store.set('thumbs.threads', 4);
    expect(store.get('grid.titles')).toBe(true);
    expect(saves()).toEqual([]);
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(saves()).toEqual(['save {"grid.titles":true,"thumbs.threads":4}']);
    store.set('grid.titles', false);
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(saves().at(-1)).toBe('save {"thumbs.threads":4}');
  });

  it('refuses values the schema does not take', async () => {
    const store = make('desktop');
    await store.init();
    store.set('reader.preload', 99);
    store.set('general.language', 'ja' as never);
    await vi.runAllTimersAsync();
    expect(store.get('reader.preload')).toBe(3);
    expect(saves()).toEqual([]);
  });

  it('keeps unknown keys of a newer version when it saves', async () => {
    api.stored = { 'future.key': { a: 1 } };
    const store = make('desktop');
    await store.init();
    store.set('reader.rtl', true);
    await store.flush();
    expect(api.stored).toEqual({ 'future.key': { a: 1 }, 'reader.rtl': true });
    store.resetAll();
    await store.flush();
    expect(api.stored).toEqual({ 'future.key': { a: 1 } });
  });

  it('drops invalid values of the file and falls back to the default', async () => {
    api.stored = { 'reader.preload': 99, 'appearance.theme': 'neon', 'reader.rtl': true };
    const store = make('desktop');
    await store.init();
    expect(store.get('reader.preload')).toBe(3);
    expect(store.get('appearance.theme')).toBe('dark');
    expect(store.get('reader.rtl')).toBe(true);
  });

  it('never overwrites a file that could not be read or is newer', async () => {
    api.failLoad = { code: 'io', message: 'EACCES' };
    let store = make('desktop');
    await store.init();
    expect(store.warnings().map((w) => w.code)).toEqual(['unreadable']);
    store.set('reader.rtl', true);
    expect(store.get('reader.rtl')).toBe(true);
    await vi.runAllTimersAsync();
    expect(saves()).toEqual([]);

    TestBed.resetTestingModule();
    api = new FakeSettingsApi();
    api.persist = false;
    api.loadWarnings = [{ code: 'newer_version', key: null, file: 'settings.json' }];
    store = make('desktop');
    await store.init();
    store.set('reader.rtl', true);
    await vi.runAllTimersAsync();
    expect(saves()).toEqual([]);
    expect(store.warnings()[0].code).toBe('newer_version');
  });

  it('a reload drops a save that is still waiting (the file wins)', async () => {
    const store = make('desktop');
    await store.init();
    store.set('thumbs.threads', 2);
    api.stored = { 'thumbs.threads': 8 };
    await store.load();
    await vi.runAllTimersAsync();
    expect(saves()).toEqual([]);
    expect(store.get('thumbs.threads')).toBe(8);
  });

  it('reports a failed save and what Rust dropped', async () => {
    const store = make('desktop');
    await store.init();
    api.failSave = { code: 'permission_denied', message: 'no' };
    store.set('reader.rtl', true);
    await store.flush();
    expect(store.saveError()?.code).toBe('permission_denied');
    api.failSave = null;
    api.saveWarnings = [{ code: 'invalid_value', key: 'x', file: null }];
    store.set('reader.rtl', false);
    await store.flush();
    expect(store.saveError()).toBeNull();
    expect(store.warnings().map((w) => w.code)).toEqual(['invalid_value']);
    store.dismissWarnings();
    expect(store.warnings()).toEqual([]);
  });

  it('follows the language at once, `system` means the system', async () => {
    const store = make('desktop');
    await store.init();
    store.set('general.language', 'de');
    expect(language()).toBe('de');
    expect(document.documentElement.lang).toBe('de');
    store.set('general.language', 'en');
    expect(language()).toBe('en');
    store.reset(['general.language']);
    expect(store.get('general.language')).toBe('system');
  });

  describe('in a browser (design 009 E5)', () => {
    it('keeps the settings of the device in the browser, the others on the server', async () => {
      api.stored = { 'covers.cacheLimitMb': 512, 'reader.rtl': true };
      const store = make('web');
      await store.init();
      // what a desktop app once wrote for the device does not reach this browser
      expect(store.get('reader.rtl')).toBe(false);
      expect(store.get('covers.cacheLimitMb')).toBe(512);
      store.set('general.language', 'de');
      store.set('reader.mode', 'continuous');
      await vi.runAllTimersAsync();
      expect(saves()).toEqual([]);
      expect(JSON.parse(device.map.get(DEVICE_SETTINGS_KEY)!)).toEqual({
        v: 1,
        settings: { 'general.language': 'de', 'reader.mode': 'continuous' },
      });
      store.set('thumbs.auto', true);
      await vi.runAllTimersAsync();
      expect(saves()).toEqual(['save {"covers.cacheLimitMb":512,"thumbs.auto":true}']);
    });

    it('speaks the language of the device before the server has answered', () => {
      device.setItem(
        DEVICE_SETTINGS_KEY,
        JSON.stringify({ v: 1, settings: { 'general.language': 'de', 'covers.cacheLimitMb': 1 } }),
      );
      const store = make('web');
      expect(language()).toBe('de');
      // a server setting in the browser's storage is nobody's
      expect(store.get('covers.cacheLimitMb')).toBe(2048);
    });

    it('survives broken or blocked storage', async () => {
      device.setItem(DEVICE_SETTINGS_KEY, '{ not json');
      const store = make('web');
      await store.init();
      expect(store.get('general.language')).toBe('system');
      device.setItem = () => {
        throw new Error('quota');
      };
      store.set('reader.rtl', true);
      expect(store.get('reader.rtl')).toBe(true);
    });
  });

  describe('export and import as text', () => {
    it('round trips', async () => {
      const store = make('web');
      await store.init();
      store.set('reader.rtl', true);
      store.set('thumbs.threads', 2);
      const text = store.exportText();
      store.resetAll();
      expect(store.importText(text)).toEqual({ imported: 2, warnings: [] });
      expect(store.get('reader.rtl')).toBe(true);
      expect(store.get('thumbs.threads')).toBe(2);
    });

    it('checks hostile files', async () => {
      const store = make('web');
      await store.init();
      store.set('reader.rtl', true);
      const bundle = (settings: unknown, extra: object = {}) =>
        JSON.stringify({ format: 'comic-commander-settings', version: 1, settings, ...extra });
      for (const text of [
        '',
        'x',
        '[]',
        'null',
        '{}',
        bundle({}, { format: 'other' }),
        bundle({}, { version: 2 }),
        bundle([]),
        bundle(null),
        ' '.repeat(1024 * 1024 + 1),
      ]) {
        expect(() => store.importText(text), text.slice(0, 40)).toThrow();
      }
      // nothing changed
      expect(store.get('reader.rtl')).toBe(true);
      const report = store.importText(
        bundle({ 'reader.preload': 99, 'general.language': 'de', unknown: 1, __proto__x: 2 }),
      );
      expect(report.imported).toBe(1);
      expect(report.warnings.map((w) => w.code).sort()).toEqual([
        'invalid_value',
        'unknown_dropped',
        'unknown_dropped',
      ]);
      // an import replaces
      expect(store.get('reader.rtl')).toBe(false);
      expect(language()).toBe('de');
      // … except the switch for writing next to the books: never taken from a file (review 010)
      const sneaky = store.importText(bundle({ 'covers.writeSidecars': true, 'reader.rtl': true }));
      expect(store.get('covers.writeSidecars')).toBe(false);
      expect(sneaky.warnings).toEqual([
        { code: 'not_imported', key: 'covers.writeSidecars', file: null },
      ]);
      // nor where copies of books are moved to (design 018 E7)
      const place = store.importText(bundle({ 'duplicates.moveDir': '/somewhere' }));
      expect(store.get('duplicates.moveDir')).toBe('');
      expect(place.warnings).toEqual([
        { code: 'not_imported', key: 'duplicates.moveDir', file: null },
      ]);
      store.set('covers.writeSidecars', true);
      store.importText(bundle({ 'reader.rtl': false }));
      expect(store.get('covers.writeSidecars')).toBe(true);
    });
  });
});
