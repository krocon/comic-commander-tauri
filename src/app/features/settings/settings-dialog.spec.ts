import { TestBed } from '@angular/core/testing';
import { FakeSettingsApi } from '../../../testing/fake-settings-api';
import { Host, HOST } from '../../core/backend/host';
import { language } from '../../core/i18n/i18n';
import { DEVICE_STORE } from '../../core/settings/device-store';
import { SettingsApi } from '../../core/settings/settings-api';
import { SettingsStore } from '../../core/settings/settings.store';
import { DialogService } from '../../shared/dialog/dialog.service';
import { SettingsDialog } from './settings-dialog';
import { matches, rowsOf, SECTIONS } from './settings-rows';

const flush = () => new Promise((r) => setTimeout(r));

async function render(host: Host = 'desktop', prepare?: (api: FakeSettingsApi) => void) {
  const api = new FakeSettingsApi();
  api.usage = { coverFiles: 1234, coverBytes: 3 * 1024 ** 3, pageBooks: 2, pageBytes: 1536 };
  prepare?.(api);
  TestBed.configureTestingModule({
    imports: [SettingsDialog],
    providers: [
      { provide: SettingsApi, useValue: api },
      { provide: HOST, useValue: host },
      { provide: DEVICE_STORE, useValue: null },
    ],
  });
  const store = TestBed.inject(SettingsStore);
  await store.init();
  const dialogs = TestBed.inject(DialogService);
  dialogs.show('settings');
  const fixture = TestBed.createComponent(SettingsDialog);
  const update = async () => {
    await flush();
    await fixture.whenStable();
  };
  await update();
  const el = fixture.nativeElement as HTMLElement;
  const tab = (name: string) =>
    [...el.querySelectorAll<HTMLElement>('[role=tab]')].find((t) => t.textContent?.trim() === name);
  const field = <T extends HTMLElement>(key: string) => el.querySelector<T>(`[id="cc-set-${key}"]`);
  const button = (name: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === name,
    );
  const status = () => el.querySelector('.status')?.textContent?.trim() ?? '';
  return { api, store, dialogs, fixture, el, update, tab, field, button, status };
}

describe('settings rows', () => {
  it('every section but the file one has rows; the server never writes next to the books', () => {
    for (const s of SECTIONS.filter((s) => s !== 'file')) {
      expect(rowsOf(s, 'desktop').length, s).toBeGreaterThan(0);
    }
    expect(rowsOf('thumbs', 'desktop')).toContain('covers.writeSidecars');
    expect(rowsOf('thumbs', 'web')).not.toContain('covers.writeSidecars');
  });

  it('searches by words, whatever the case and the Unicode form', () => {
    expect(matches('cover cache', 'Cover cache, at most (MB)')).toBe(true);
    expect(matches('CACHE  cover', 'Cover cache, at most (MB)')).toBe(true);
    expect(matches('cover reader', 'Cover cache, at most (MB)')).toBe(false);
    expect(matches('größe', 'Cover-Größe einer neuen Kategorie')).toBe(true);
    expect(matches('', 'anything')).toBe(true);
  });
});

describe('SettingsDialog', () => {
  it('names the section above its settings, the search the number of matches', async () => {
    const { el, tab, update } = await render();
    const headings = () => [...el.querySelectorAll('h3')].map((h) => h.textContent?.trim());
    for (const name of [
      'General',
      'Covers',
      'Reader',
      'Thumbnails',
      'Cache',
      'Export and import',
    ]) {
      tab(name)!.click();
      await update();
      expect(headings(), name).toEqual([name]);
      const panel = el.querySelector('.panel')!;
      expect(panel.querySelector('h3, .row, .extra')?.tagName, `${name}: first`).toBe('H3');
    }
    const search = el.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'cover cache';
    search.dispatchEvent(new Event('input'));
    await update();
    expect(headings()).toEqual([`${el.querySelectorAll('.row').length} setting found`]);
  });

  it('keeps the place of „changed“ and puts the reset at the end', async () => {
    const { el, store, update } = await render();
    const states = () => el.querySelectorAll('.row .state').length;
    expect([states(), el.querySelectorAll('.changed').length]).toEqual([2, 0]);
    store.set('appearance.theme', 'light');
    await update();
    expect([states(), el.querySelectorAll('.changed').length]).toEqual([2, 1]);
    expect(el.querySelector('.panel')!.lastElementChild?.className).toContain('reset');
  });

  it('is a dialog with vertical tabs; the arrow keys choose a section', async () => {
    const { el, tab } = await render();
    expect(el.querySelector('[role=dialog]')?.getAttribute('aria-modal')).toBe('true');
    const list = el.querySelector('[role=tablist]')!;
    expect(list.getAttribute('aria-orientation')).toBe('vertical');
    expect(tab('General')?.getAttribute('aria-selected')).toBe('true');
    expect(tab('General')?.tabIndex).toBe(0);
    expect(tab('Reader')?.tabIndex).toBe(-1);
    expect(el.querySelector('[role=tabpanel]')?.getAttribute('aria-labelledby')).toBe(
      'cc-set-tab-general',
    );
    // the keys arrive at the tab that has the focus
    const press = (k: string) =>
      list
        .querySelector('[aria-selected=true]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    press('ArrowDown');
    TestBed.tick();
    expect(tab('Covers')?.getAttribute('aria-selected')).toBe('true');
    press('End');
    TestBed.tick();
    expect(tab('Export and import')?.getAttribute('aria-selected')).toBe('true');
    press('ArrowDown');
    TestBed.tick();
    expect(tab('General')?.getAttribute('aria-selected')).toBe('true');
    press('ArrowUp');
    press('Home');
    TestBed.tick();
    expect(tab('General')?.getAttribute('aria-selected')).toBe('true');
  });

  it('changes apply at once: the language turns the dialog German', async () => {
    const { el, field, store, update, tab } = await render();
    const select = field<HTMLSelectElement>('general.language')!;
    const names = [...select.options].map((o) => o.textContent?.trim());
    expect(names).toHaveLength(42);
    // each by its own name, so that everybody finds theirs
    expect(names.slice(0, 3)).toEqual(['Like the system', 'Bosanski', 'Català']);
    expect(names).toEqual(expect.arrayContaining(['Deutsch', 'English', 'Ελληνικά', 'Українська']));
    expect(select.options[1].lang).toBe('bs');
    select.value = 'de';
    select.dispatchEvent(new Event('change'));
    await update();
    expect(store.get('general.language')).toBe('de');
    expect(language()).toBe('de');
    expect(el.querySelector('h2')?.textContent).toBe('Einstellungen');
    expect(tab('Allgemein')).toBeTruthy();
    expect(el.querySelector('label[for="cc-set-appearance.theme"]')?.textContent).toBe(
      'Farbschema',
    );
    expect(el.querySelector('.changed')?.textContent).toBe('geändert');
  });

  it('writes checkboxes and numbers; a number out of range is not taken', async () => {
    {
      const { api, field, store, tab, fixture } = await render();
      tab('Thumbnails')!.click();
      await fixture.whenStable();
      const auto = field<HTMLInputElement>('thumbs.auto')!;
      auto.click();
      expect(store.get('thumbs.auto')).toBe(true);
      const threads = field<HTMLInputElement>('thumbs.threads')!;
      expect(threads.getAttribute('min')).toBe('0');
      expect(threads.getAttribute('max')).toBe('16');
      threads.value = '99';
      threads.dispatchEvent(new Event('input'));
      expect(threads.getAttribute('aria-invalid')).toBe('true');
      expect(store.get('thumbs.threads')).toBe(0);
      threads.dispatchEvent(new Event('blur'));
      expect(threads.value).toBe('0');
      threads.value = '3';
      threads.dispatchEvent(new Event('input'));
      expect(threads.getAttribute('aria-invalid')).toBe('false');
      expect(store.get('thumbs.threads')).toBe(3);
      for (const junk of ['', '1.5', 'abc', '-1']) {
        threads.value = junk;
        threads.dispatchEvent(new Event('input'));
        expect(store.get('thumbs.threads'), junk).toBe(3);
      }
      await store.flush();
      expect(api.stored).toEqual({ 'thumbs.auto': true, 'thumbs.threads': 3 });
    }
  });

  it('searches across all sections and tells how many it found', async () => {
    const { el, update, status } = await render();
    const search = el.querySelector<HTMLInputElement>('input[type=search]')!;
    expect(document.activeElement).toBe(search);
    search.value = 'cache';
    search.dispatchEvent(new Event('input'));
    await update();
    expect(el.querySelector('[role=tablist]')).toBeNull();
    expect(el.querySelector('[role=region]')?.getAttribute('aria-label')).toBe('2 settings found');
    expect(status()).toBe('2 settings found');
    expect([...el.querySelectorAll('.row label')].map((l) => l.textContent?.trim())).toEqual([
      'Cover cache, at most (MB)',
      'Unpacked pages, at most (MB)',
    ]);
    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await update();
    expect(el.querySelector('.panel')?.textContent).toContain('No setting matches.');
    // Esc empties the search first and does not close the dialog
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    search.dispatchEvent(esc);
    await update();
    expect(esc.defaultPrevented).toBe(true);
    expect(el.querySelector('[role=tablist]')).not.toBeNull();
    expect(TestBed.inject(DialogService).open()).toBe('settings');
  });

  it('resets a section, and everything after a question', async () => {
    const { store, tab, button, update } = await render();
    store.set('appearance.theme', 'ink');
    store.set('reader.rtl', true);
    await update();
    expect(button('Reset this section')!.disabled).toBe(false);
    button('Reset this section')!.click();
    await update();
    expect(store.get('appearance.theme')).toBe('dark');
    expect(store.get('reader.rtl')).toBe(true);
    expect(button('Reset this section')!.disabled).toBe(true);
    tab('Export and import')!.click();
    await update();
    button('Reset all settings')!.click();
    await update();
    expect(store.get('reader.rtl')).toBe(true);
    button('Reset')!.click();
    await update();
    expect(store.get('reader.rtl')).toBe(false);
  });

  it('shows what the caches hold and empties them', async () => {
    const { api, tab, button, update, el, status } = await render();
    tab('Cache')!.click();
    await update();
    const text = el.querySelector('.extra')!.textContent!;
    expect(text).toContain('Covers: 1,234 files, 3 GB');
    expect(text).toContain('Unpacked pages: 2 books, 1.5 KB');
    button('Clear cover cache')!.click();
    await update();
    expect(api.calls).toContain('clear covers');
    expect(el.querySelector('.extra')!.textContent).toContain('Covers: 0 files, 0 B');
    expect(status()).toBe('The cache was cleared.');
    api.failClear = { code: 'job_running', message: 'x' };
    button('Clear unpacked pages')!.click();
    await update();
    expect(status()).toBe('Not now – thumbnails are being generated.');
  });

  it('desktop: export and import go through the dialogs of the system', async () => {
    const { api, tab, button, update, status, store } = await render();
    tab('Export and import')!.click();
    await update();
    button('Export…')!.click();
    await update();
    expect(api.calls).toContain('export');
    expect(status()).toBe('Saved as comic-commander-settings.json.');
    api.importReport = {
      imported: 2,
      warnings: [{ code: 'invalid_value', key: 'reader.preload', file: null }],
    };
    api.stored = { 'reader.rtl': true, 'thumbs.threads': 2 };
    button('Import…')!.click();
    await update();
    expect(api.calls).toContain('import');
    expect(store.get('reader.rtl')).toBe(true);
    expect(status()).toBe('2 settings were taken over.');
    // a closed dialog changes nothing
    api.importReport = null;
    api.exportName = null;
    button('Import…')!.click();
    button('Export…')!.click();
    await update();
    expect(status()).toBe('2 settings were taken over.');
  });

  it('browser: import reads the chosen file, a wrong file is told', async () => {
    const { el, tab, update, status, store, api } = await render('web');
    tab('Export and import')!.click();
    await update();
    expect(el.querySelector('.extra')!.textContent).toContain('belong to this device');
    const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
    const choose = async (text: string) => {
      const file = new File([text], 'x.json', { type: 'application/json' });
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
      await update();
    };
    await choose(
      JSON.stringify({
        format: 'comic-commander-settings',
        version: 1,
        settings: { 'reader.rtl': true },
      }),
    );
    expect(store.get('reader.rtl')).toBe(true);
    expect(status()).toBe('1 setting was taken over.');
    await choose('{"no":"export"}');
    expect(status()).toBe('This file is no export of the Comic Commander settings.');
    expect(store.get('reader.rtl')).toBe(true);
    expect(api.calls).not.toContain('import');
    // the server never writes next to the books: no such switch in a browser
    tab('Thumbnails')!.click();
    await update();
    expect(el.querySelector('[id="cc-set-covers.writeSidecars"]')).toBeNull();
    expect(el.querySelector('[id="cc-set-covers.readSidecars"]')).not.toBeNull();
  });

  it('tells about a broken settings file and a failed save', async () => {
    const { el, store, update, button } = await render('desktop', (api) => {
      api.loadWarnings = [{ code: 'broken', key: null, file: 'settings.json.bad' }];
    });
    const box = () => el.querySelector('.warnings');
    expect(box()?.getAttribute('role')).toBe('alert');
    expect(box()?.textContent).toContain('set aside (settings.json.bad)');
    store.saveError.set({ code: 'permission_denied', message: 'EACCES /Users/me' });
    await update();
    expect(box()?.textContent).toContain('could not be saved: Access denied.');
    expect(box()?.textContent).not.toContain('EACCES');
    button('OK')!.click();
    await update();
    expect(box()).toBeNull();
  });

  it('closes with its button', async () => {
    const { button, dialogs } = await render();
    button('Close')!.click();
    expect(dialogs.open()).toBeNull();
  });

  it('desktop: shows default-app status, sets all or selected comic formats, and handles outcomes', async () => {
    const { api, el, button, status, update } = await render('desktop', (a) => {
      a.defaultApp = {
        mode: 'direct',
        formats: [
          { ext: 'cbz', state: 'default', currentApp: null },
          { ext: 'cbr', state: 'other', currentApp: 'Simple Comic' },
          { ext: 'cb7', state: 'other', currentApp: null },
          { ext: 'cbt', state: 'unknown', currentApp: null },
        ],
      };
    });
    const section = el.querySelector('.default-app')!;
    expect(section).not.toBeNull();
    expect(section.textContent).toContain('.cbz');
    expect(section.textContent).toContain('Default app');
    expect(section.textContent).toContain('Currently: Simple Comic');
    expect(section.textContent).toContain('Not set');
    expect(section.textContent).toContain('Unknown');

    // Uncheck .cb7 and .cbt → only .cbz and .cbr remain selected
    const cb7 = el.querySelector<HTMLInputElement>('#cc-set-fmt-cb7')!;
    const cbt = el.querySelector<HTMLInputElement>('#cc-set-fmt-cbt')!;
    cb7.click();
    cbt.click();
    await update();
    expect(button('Set for 2 selected formats')).toBeTruthy();
    expect(button('Select all')).toBeTruthy();

    button('Set for 2 selected formats')!.click();
    await update();
    expect(api.calls).toContain('setDefaultApp cbz,cbr');
    expect(status()).toBe('Comic Commander is now the default app for the selected comic formats.');
    // Both selected formats are now default → button disabled until another format is selected
    expect(button('Set for 2 selected formats')!.disabled).toBe(true);

    // Select all again and test cancelled + partial outcomes
    button('Select all')!.click();
    await update();
    expect(button('Set for all comic formats')!.disabled).toBe(false);

    api.setDefaultOutcome = 'cancelled';
    api.setDefaultFailed = ['cb7', 'cbt'];
    button('Set for all comic formats')!.click();
    await update();
    expect(status()).toBe('Cancelled – the default app was not changed.');

    api.setDefaultOutcome = 'partial';
    api.setDefaultFailed = ['cbt'];
    button('Set for all comic formats')!.click();
    await update();
    expect(status()).toBe('Some formats could not be changed (.cbt).');

    // Finish setting all formats → shows all-set hint
    api.setDefaultOutcome = 'applied';
    api.setDefaultFailed = [];
    button('Set for all comic formats')!.click();
    await update();
    expect(section.textContent).toContain(
      'Comic Commander is the default app for all comic formats.',
    );
  });

  it('desktop: Windows system-settings mode, unavailable dev mode, focus anchor, and search', async () => {
    const { api, el, button, status, update } = await render('desktop', (a) => {
      a.defaultApp = {
        mode: 'system_settings',
        formats: [
          { ext: 'cbz', state: 'other', currentApp: 'CDisplayEx' },
          { ext: 'cbr', state: 'other', currentApp: 'CDisplayEx' },
          { ext: 'cb7', state: 'other', currentApp: null },
          { ext: 'cbt', state: 'other', currentApp: null },
        ],
      };
      a.setDefaultOutcome = 'opened_system_settings';
    });
    expect(button('Set in Windows Settings…')).toBeTruthy();
    button('Set in Windows Settings…')!.click();
    await update();
    expect(status()).toContain('Confirm the comic formats in Windows Settings');

    // Window regaining focus re-checks the status automatically
    const callsBefore = api.calls.filter((c) => c === 'defaultAppStatus').length;
    window.dispatchEvent(new Event('focus'));
    await update();
    expect(api.calls.filter((c) => c === 'defaultAppStatus').length).toBeGreaterThan(callsBefore);

    // Searching for "cbr" finds the Default App section
    const search = el.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'cbr';
    search.dispatchEvent(new Event('input'));
    await update();
    expect(el.querySelector('.default-app')).not.toBeNull();
    expect(status()).toBe('1 setting found');
  });

  it('desktop: unavailable mode disables selection and menu anchor focuses heading', async () => {
    const api = new FakeSettingsApi();
    api.defaultApp = {
      mode: 'unavailable',
      formats: [{ ext: 'cbz', state: 'other', currentApp: 'Simple Comic' }],
    };
    TestBed.configureTestingModule({
      imports: [SettingsDialog],
      providers: [
        { provide: SettingsApi, useValue: api },
        { provide: HOST, useValue: 'desktop' },
        { provide: DEVICE_STORE, useValue: null },
      ],
    });
    await TestBed.inject(SettingsStore).init();
    TestBed.inject(DialogService).show('settings', { settingsAnchor: 'default-app' });
    const fixture = TestBed.createComponent(SettingsDialog);
    await flush();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.default-app')?.textContent).toContain('installed app package');
    expect(el.querySelector<HTMLFieldSetElement>('.format-list')?.disabled).toBe(true);
    expect(document.activeElement?.id).toBe('cc-set-default-app-title');
  });

  it('browser: hides the default-app section and never queries it', async () => {
    const { api, el } = await render('web');
    expect(el.querySelector('.default-app')).toBeNull();
    expect(api.calls).not.toContain('defaultAppStatus');
  });
});
