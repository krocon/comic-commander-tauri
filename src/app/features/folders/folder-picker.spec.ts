import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FakeCategoriesApi } from '../../../testing/fake-categories-api';
import { CategoriesApi } from '../../core/categories/categories-api';
import { FolderListing } from '../../core/categories/categories.models';
import { FolderPicker } from './folder-picker';

@Component({
  imports: [FolderPicker],
  template: `<app-folder-picker
    [start]="start"
    (picked)="picked.set($event)"
    (closed)="closed.set(true)"
  />`,
})
class Host {
  start = '';
  readonly picked = signal<string | null>(null);
  readonly closed = signal(false);
}

const flush = () => new Promise((r) => setTimeout(r));

/** A folder with children by name; paths are opaque for the picker – these only look like paths. */
function listing(path: string, parent: string | null, ...names: string[]): FolderListing {
  return {
    path,
    parent,
    folders: names.map((name) => ({ name, path: `${path}/${name}` })),
    truncated: false,
  };
}

async function render(start = '', prepare?: (api: FakeCategoriesApi) => void) {
  TestBed.configureTestingModule({
    providers: [{ provide: CategoriesApi, useClass: FakeCategoriesApi }],
  });
  const api = TestBed.inject(CategoriesApi) as FakeCategoriesApi;
  // the library: /comics with three folders, one of them with two more
  api.folders.set('', listing('/comics', null, 'Asterix', 'Bücher', 'manga'));
  api.folders.set('/comics', listing('/comics', null, 'Asterix', 'Bücher', 'manga'));
  api.folders.set('/comics/Asterix', listing('/comics/Asterix', '/comics', 'Band 2', 'Band 10'));
  api.folders.set('/comics/Asterix/Band 2', listing('/comics/Asterix/Band 2', '/comics/Asterix'));
  api.folders.set('/comics/manga', listing('/comics/manga', '/comics'));
  prepare?.(api);
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.start = start;
  document.body.appendChild(fixture.nativeElement);
  const update = async () => {
    await fixture.whenStable();
    await flush();
    await fixture.whenStable();
  };
  await update();
  const el = fixture.nativeElement as HTMLElement;
  const list = () => el.querySelector<HTMLElement>('[role=listbox]')!;
  const options = () => [...el.querySelectorAll('[role=option]')].map((o) => o.textContent!.trim());
  const active = () => el.querySelector('[role=option][aria-selected=true]')?.textContent?.trim();
  const key = async (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    list().dispatchEvent(event);
    await update();
    return event;
  };
  const button = (label: string) =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label,
    ) as HTMLButtonElement;
  const place = () => el.querySelector('.path')!.textContent!.trim();
  return {
    host: fixture.componentInstance,
    api,
    el,
    update,
    list,
    options,
    active,
    key,
    button,
    place,
  };
}

afterEach(() => document.body.replaceChildren());

describe('FolderPicker (design 016 E8)', () => {
  it('starts where the library begins and lists its folders', async () => {
    const { api, el, list, options, active, place, button } = await render();
    expect(api.listed).toEqual([null]);
    expect(place()).toBe('/comics');
    expect(options()).toEqual(['Asterix', 'Bücher', 'manga']);
    expect(active()).toBe('Asterix');
    // a listbox that keeps the focus and names its active option (APG)
    expect(list().getAttribute('aria-label')).toBe('Folders in /comics');
    expect(list().getAttribute('aria-activedescendant')).toBe(
      el.querySelector('[role=option]')!.id,
    );
    expect(document.activeElement).toBe(list());
    expect(el.querySelector('section')!.getAttribute('aria-busy')).toBe('false');
    // the top of the library: no way up
    expect(button('Up one folder').disabled).toBe(true);
    expect(button('Use this folder').disabled).toBe(false);
  });

  it('moves with the keys, opens with Enter and goes up with Backspace', async () => {
    const { key, options, active, place, api } = await render();
    await key('ArrowDown');
    expect(active()).toBe('Bücher');
    await key('End');
    expect(active()).toBe('manga');
    await key('ArrowDown');
    expect(active()).toBe('manga');
    await key('Home');
    const enter = await key('Enter');
    // never to the dialog around the picker
    expect(enter.defaultPrevented).toBe(true);
    expect(place()).toBe('/comics/Asterix');
    expect(options()).toEqual(['Band 2', 'Band 10']);
    await key('ArrowRight');
    expect(place()).toBe('/comics/Asterix/Band 2');
    // an empty folder says so – that line is no option of the list
    expect(options()).toEqual([]);
    expect(document.querySelector('.folders .empty')!.textContent).toContain('No folders in here.');
    // up: the folder we came from is the active one
    await key('Backspace');
    expect(place()).toBe('/comics/Asterix');
    expect(active()).toBe('Band 2');
    await key('ArrowLeft');
    expect(place()).toBe('/comics');
    expect(active()).toBe('Asterix');
    // at the top "up" does nothing
    await key('Backspace');
    expect(place()).toBe('/comics');
    expect(api.listed).toEqual([
      null,
      '/comics/Asterix',
      '/comics/Asterix/Band 2',
      '/comics/Asterix',
      '/comics',
    ]);
  });

  it('jumps to the next folder that begins with a typed letter – umlauts in any form', async () => {
    const { key, active } = await render('', (api) => {
      // "Bücher" stored decomposed, as a Mac writes it
      api.folders.set('', listing('/comics', null, 'Asterix', 'Bücher', 'Bone', 'ü-Eier'));
    });
    await key('b');
    expect(active()).toBe('Bücher');
    await key('B');
    expect(active()).toBe('Bone');
    await key('b');
    expect(active()).toBe('Bücher');
    await key('ü');
    expect(active()).toBe('ü-Eier');
    // no match: the highlight stays, the key is still ours
    const none = await key('x');
    expect(active()).toBe('ü-Eier');
    expect(none.defaultPrevented).toBe(true);
    // keys with a modifier belong to the app
    const event = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, cancelable: true });
    document.querySelector('[role=listbox]')!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('hands the path back exactly as the backend gave it', async () => {
    const odd = '/comics/Bücher 🦸';
    const { host, key, button, update } = await render('', (api) => {
      api.folders.set('', {
        path: '/comics',
        parent: null,
        folders: [{ name: 'Bücher 🦸', path: odd }],
        truncated: false,
      });
      api.folders.set(odd, { path: odd, parent: '/comics', folders: [], truncated: false });
    });
    await key('Enter');
    button('Use this folder').click();
    await update();
    expect(host.picked()).toBe(odd);
    expect(host.picked()).not.toBe(odd.normalize('NFC'));
  });

  it('begins in the folder of the form – or at the top when that folder is gone', async () => {
    const there = await render('/comics/Asterix');
    expect(there.api.listed).toEqual(['/comics/Asterix']);
    expect(there.place()).toBe('/comics/Asterix');
    expect(there.button('Up one folder').disabled).toBe(false);
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    const gone = await render('/somewhere/else', (api) => {
      api.folders.set('/somewhere/else', { code: 'outside_library', message: 'x' });
    });
    expect(gone.api.listed).toEqual(['/somewhere/else', null]);
    expect(gone.place()).toBe('/comics');
    expect(gone.el.querySelector('[role=alert]')).toBeNull();
  });

  it('several library roots: the list of roots cannot be used itself', async () => {
    const { place, options, button, key } = await render('', (api) => {
      api.folders.set('', {
        path: '',
        parent: null,
        folders: [
          { name: '/comics', path: '/comics' },
          { name: '/mnt/manga', path: '/mnt/manga' },
        ],
        truncated: false,
      });
      api.folders.set('/comics', listing('/comics', '', 'Asterix'));
    });
    expect(place()).toBe('Library');
    expect(options()).toEqual(['/comics', '/mnt/manga']);
    expect(button('Use this folder').disabled).toBe(true);
    await key('Enter');
    expect(place()).toBe('/comics');
    expect(button('Use this folder').disabled).toBe(false);
    // up from a root leads back to the list of roots
    expect(button('Up one folder').disabled).toBe(false);
    button('Up one folder').click();
    await new Promise((r) => setTimeout(r));
    expect(place()).toBe('Library');
  });

  it('shows an error and a way back; clicks and double clicks work like the keys', async () => {
    const { el, api, update, options, active, place, button } = await render('', (a) => {
      a.folders.set('/comics/manga', { code: 'permission_denied', message: 'secret detail' });
    });
    const items = () => [...el.querySelectorAll<HTMLElement>('[role=option]')];
    items()[2].click();
    await update();
    expect(active()).toBe('manga');
    items()[2].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await update();
    const alert = el.querySelector('[role=alert]')!;
    expect(alert.textContent).toContain('Access denied.');
    expect(alert.textContent).not.toContain('secret');
    expect(button('Use this folder').disabled).toBe(false);
    expect(button('Open').disabled).toBe(true);
    // back to where the library begins
    button('Library').click();
    await update();
    expect(place()).toBe('/comics');
    expect(options()).toEqual(['Asterix', 'Bücher', 'manga']);
    button('Open').click();
    await update();
    expect(place()).toBe('/comics/Asterix');
    expect(api.listed).toEqual([null, '/comics/manga', null, '/comics/Asterix']);
  });

  it('says when the list was cut and drops answers nobody waits for', async () => {
    const { el, api, update, place, key } = await render('', (a) => {
      a.folders.set('', { ...listing('/comics', null, 'Asterix', 'manga'), truncated: true });
    });
    expect(el.textContent).toContain('Only the first 2,000 folders are shown.');
    // two folders are asked for quickly, the first answer comes last
    api.holdFolders = true;
    await key('Enter'); // Asterix – no answer yet
    expect(el.querySelector('section')!.getAttribute('aria-busy')).toBe('true');
    // while it loads, another Enter does not ask again
    await key('Enter');
    expect(api.listed).toEqual([null, '/comics/Asterix']);
    api.holdFolders = false;
    api.releaseFolders();
    await update();
    expect(place()).toBe('/comics/Asterix');
  });

  it('closes with Escape without telling the dialog around it', async () => {
    const { host, list } = await render();
    let reachedOutside = false;
    document.body.addEventListener('keydown', () => (reachedOutside = true), { once: true });
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    list().dispatchEvent(esc);
    expect(host.closed()).toBe(true);
    expect(esc.defaultPrevented).toBe(true);
    expect(reachedOutside).toBe(false);
    expect(host.picked()).toBeNull();
  });
});
