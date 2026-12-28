import { SettingsStore } from '../../core/settings/settings.store';
import { TestBed } from '@angular/core/testing';
import { AboutApi } from '../../core/about/about-api';
import { ActionService } from '../../core/actions/action.service';
import { OS } from '../../core/actions/platform';
import { HOST } from '../../core/backend/host';
import { CategoriesApi } from '../../core/categories/categories-api';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import { category, config } from '../../../testing/fixtures';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { AboutDialog } from './about-dialog';
import { CommandPalette, matches } from './command-palette';
import { MenuBar } from './menu-bar';
import { MenuService } from './menu.service';
import { AppActions } from './app-actions';
import { MenuApi, MenuSpec } from '../../core/menu/menu-api';
import { FilingApi } from '../../core/filing/filing-api';
import { FilingStore } from '../filing/filing.store';
import { FakeFilingApi } from '../../../testing/fake-filing-api';
import { ReaderApi } from '../../core/reader/reader-api';
import { FakeReaderApi } from '../../../testing/fake-reader-api';

const flush = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  TestBed.configureTestingModule({
    providers: [
      { provide: OS, useValue: 'other' },
      { provide: HOST, useValue: 'desktop' },
      { provide: CategoriesApi, useClass: FakeCategoriesApi },
      { provide: ReaderApi, useClass: FakeReaderApi },
      {
        provide: AboutApi,
        useValue: {
          appInfo: () =>
            Promise.resolve({ name: 'cc', version: '0.1.0', os: 'linux', arch: 'x86_64' }),
        },
      },
    ],
  });
  (TestBed.inject(CategoriesApi) as FakeCategoriesApi).loaded = {
    config: config([category('c1', { title: 'Comics' }), category('c2', { title: 'Make' })]),
    warning: null,
  };
  await TestBed.inject(CategoriesStore).load();
  const actions = TestBed.inject(ActionService);
  const ran: string[] = [];
  const reg = (id: string, extra: { enabled?: () => boolean; checked?: () => boolean } = {}) =>
    actions.register(id, { run: () => ran.push(id), ...extra });
  return { actions, ran, reg };
}

function key(target: Element, k: string, init: KeyboardEventInit = {}) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
}

describe('MenuBar (APG menubar)', () => {
  it('speaks the language of the settings, without a reload (design 009 E4)', async () => {
    const { reg } = await setup();
    reg('app.palette');
    reg('app.settings');
    const menus = TestBed.inject(MenuService);
    const labels = () => menus.menus().map((m) => m.label);
    const items = () =>
      menus
        .menus()
        .flatMap((m) => m.items)
        .map((i) => ('label' in i ? i.label : ''));
    expect(labels()).toContain('File');
    expect(items()).toContain('Settings…');
    TestBed.inject(SettingsStore).set('general.language', 'de');
    expect(labels()).toContain('Datei');
    expect(labels()).not.toContain('File');
    expect(items()).toContain('Einstellungen …');
    expect(items()).toContain('Befehlspalette …');
  });

  it('enters with F10, moves, opens, runs and gives the focus back', async () => {
    const { actions, ran, reg } = await setup();
    reg('app.palette');
    reg('app.about');
    reg('view.sort.path', { checked: () => true });
    reg('grid.read', { enabled: () => false });
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    const fixture = TestBed.createComponent(MenuBar);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role=menubar]')).not.toBeNull();
    const tops = () => [...el.querySelectorAll<HTMLElement>('[role=menubar] > .top > button')];
    expect(tops().map((b) => b.textContent!.trim())).toEqual([
      'File',
      'View',
      'Category',
      'Read',
      'Help',
    ]);
    actions.run('app.focusMenu');
    await flush();
    expect(document.activeElement).toBe(tops()[0]);
    key(tops()[0], 'ArrowRight');
    await flush();
    expect(document.activeElement).toBe(tops()[1]);
    key(tops()[1], 'ArrowDown');
    fixture.detectChanges();
    await flush();
    const first = document.activeElement as HTMLElement;
    expect(first.textContent).toContain('Command palette');
    expect(first.textContent).toContain('Ctrl+Shift+P');
    // the order radio items are checkboxes with a state
    const checked = el.querySelector('[role=menuitemradio][aria-checked=true]');
    expect(checked?.textContent).toContain('Order: folder and name');
    key(first, 'Enter');
    await flush(5);
    expect(ran).toEqual(['app.palette']);
    expect(el.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(outside);
    // disabled items do not run
    tops()[0].click();
    fixture.detectChanges();
    await flush();
    (el.querySelector('[role=menuitem][aria-disabled=true]') as HTMLElement).click();
    await flush(5);
    expect(ran).toEqual(['app.palette']);
    // categories by title, the active one checked
    tops()[2].click();
    fixture.detectChanges();
    await flush();
    expect(el.querySelector('[role=menu]')!.textContent).toContain('Comics');
    key(document.activeElement!, 'Escape');
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).toBe(tops()[2]);
    fixture.nativeElement.remove();
    outside.remove();
  });
});

describe('CommandPalette', () => {
  it('matches all words', () => {
    expect(matches({ id: 'reader.next', label: 'Next page' }, 'nex pag')).toBe(true);
    expect(matches({ id: 'reader.next', label: 'Next page' }, 'reader')).toBe(true);
    expect(matches({ id: 'reader.next', label: 'Next page' }, 'prev')).toBe(false);
  });

  it('lists enabled actions with shortcuts and runs the chosen one', async () => {
    const { ran, reg } = await setup();
    reg('app.about');
    reg('app.rescan');
    reg('grid.left');
    reg('app.settings', { enabled: () => false });
    TestBed.inject(DialogService).show('palette');
    const fixture = TestBed.createComponent(CommandPalette);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    await flush();
    const el = fixture.nativeElement as HTMLElement;
    const options = () =>
      [...el.querySelectorAll('[role=option]')].map((o) => o.textContent!.trim());
    expect(options()).toEqual(['About Comic Commander', 'Scan category againCtrl+R']);
    const input = el.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    input.value = 'scan';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(options().length).toBe(1);
    key(input, 'Enter');
    await flush(5);
    expect(ran).toEqual(['app.rescan']);
    expect(TestBed.inject(DialogService).open()).toBeNull();
    fixture.nativeElement.remove();
  });
});

describe('CommandPalette and the gate', () => {
  it('leaves out what the gate holds back (grid actions while reading, review 008 #6)', async () => {
    const { actions, reg } = await setup();
    reg('app.about');
    reg('book.copyPath');
    actions.setGate((def) => def.context !== 'grid');
    TestBed.inject(DialogService).show('palette');
    const fixture = TestBed.createComponent(CommandPalette);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const options = [...(fixture.nativeElement as HTMLElement).querySelectorAll('[role=option]')];
    expect(options.map((o) => o.textContent!.trim())).toEqual(['About Comic Commander']);
    fixture.nativeElement.remove();
  });
});

class FakeMenuApi extends MenuApi {
  specs: MenuSpec[] = [];
  fire: (id: string) => void = () => undefined;
  quits = 0;
  setAppMenu(spec: MenuSpec): Promise<void> {
    this.specs.push(spec);
    return Promise.resolve();
  }
  onAction(fn: (id: string) => void): Promise<() => void> {
    this.fire = fn;
    return Promise.resolve(() => undefined);
  }
  quit(): Promise<void> {
    this.quits++;
    return Promise.resolve();
  }
}

describe('MenuService (native menu)', () => {
  it('ignores menu clicks while a dialog is open and rebuilds after each click (review 008 #1, #2)', async () => {
    TestBed.overrideProvider(OS, { useValue: 'mac' });
    TestBed.overrideProvider(MenuApi, { useValue: new FakeMenuApi() });
    const { ran, reg } = await setup();
    const api = TestBed.inject(MenuApi) as FakeMenuApi;
    reg('app.rescan');
    reg('app.palette');
    const menus = TestBed.inject(MenuService);
    menus.start();
    TestBed.tick();
    await flush(200);
    const built = api.specs.length;
    expect(built).toBeGreaterThan(0);
    api.fire('app.rescan');
    TestBed.tick();
    await flush(200);
    expect(ran).toEqual(['app.rescan']);
    // same state, but the click may have toggled a check mark natively: built again
    expect(api.specs.length).toBe(built + 1);
    TestBed.inject(DialogService).show('about');
    api.fire('app.palette');
    expect(ran).toEqual(['app.rescan']);
  });
});

describe('menus in a browser (design 016 E7)', () => {
  it('draws the HTML menu bar on a Mac too and never builds a native menu', async () => {
    TestBed.overrideProvider(OS, { useValue: 'mac' });
    TestBed.overrideProvider(HOST, { useValue: 'web' });
    TestBed.overrideProvider(MenuApi, { useValue: new FakeMenuApi() });
    const { actions } = await setup();
    const api = TestBed.inject(MenuApi) as FakeMenuApi;
    const menus = TestBed.inject(MenuService);
    expect(menus.htmlBar).toBe(true);
    menus.start();
    TestBed.tick();
    await flush(200);
    expect(api.specs).toEqual([]);
    expect(menus.menus().map((m) => m.label)).toEqual(['File', 'View', 'Category', 'Read', 'Help']);
    // nothing to quit or register as OS default: neither action is offered in a browser
    TestBed.inject(AppActions).register();
    expect(actions.available('app.quit')).toBe(false);
    expect(actions.available('app.defaultApp')).toBe(false);
    expect(actions.available('app.about')).toBe(true);
    expect(JSON.stringify(menus.menus())).not.toContain('app.quit');
    expect(JSON.stringify(menus.menus())).not.toContain('app.defaultApp');
    // the key of the menu bar exists on a Mac here
    expect(actions.chords('app.focusMenu')).toEqual(['F10']);
  });

  it('files books only on a server that has an import folder (design 021 E1)', async () => {
    TestBed.overrideProvider(HOST, { useValue: 'web' });
    TestBed.overrideProvider(FilingApi, { useValue: new FakeFilingApi() });
    const { actions } = await setup();
    const api = TestBed.inject(FilingApi) as FakeFilingApi;
    TestBed.inject(AppActions).register();
    expect(actions.enabled('app.importBooks')).toBe(false);
    await TestBed.inject(FilingStore).attach();
    for (const [id, source] of [
      ['app.importBooks', 'imports'],
      ['app.groupBooks', 'loose'],
      ['app.regroupBooks', 'regroup'],
      ['app.removeEmptyFolders', 'empty'],
    ] as const) {
      expect(actions.enabled(id), id).toBe(true);
      actions.run(id);
      await flush();
      expect(TestBed.inject(DialogService).open()).toBe('filing');
      expect(api.calls.at(-1)).toBe(`plan c1 ${source}`);
      // looking is all an action does
      expect(api.starts).toEqual([]);
      api.emit({ kind: 'failed', error: { code: 'io', message: '' } });
      TestBed.inject(FilingStore).leave();
      TestBed.inject(DialogService).close();
    }
  });

  it('the desktop app keeps its menus: native on macOS, HTML elsewhere, with Quit and default-app', async () => {
    const { actions } = await setup();
    expect(TestBed.inject(MenuService).htmlBar).toBe(true);
    TestBed.inject(AppActions).register();
    expect(actions.available('app.quit')).toBe(true);
    expect(actions.available('app.defaultApp')).toBe(true);
    expect(actions.available('app.importBooks')).toBe(false);
    actions.run('app.defaultApp');
    expect(TestBed.inject(DialogService).open()).toBe('settings');
    expect(TestBed.inject(DialogService).settingsAnchor()).toBe('default-app');
    TestBed.resetTestingModule();
    TestBed.overrideProvider(OS, { useValue: 'mac' });
    await setup();
    expect(TestBed.inject(MenuService).htmlBar).toBe(false);
  });
});

describe('AboutDialog', () => {
  it('shows version, platform and licence', async () => {
    await setup();
    const fixture = TestBed.createComponent(AboutDialog);
    await fixture.whenStable();
    await flush();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('0.1.0');
    expect(text).toContain('Linux · x86_64');
    expect(text).toContain('MIT');
    const logo = (fixture.nativeElement as HTMLElement).querySelector('img.logo');
    expect(logo?.getAttribute('src')).toBe('logo.svg');
    expect(logo?.getAttribute('alt')).toBe('');
  });
});
