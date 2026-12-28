import {
  buildMenuModel,
  isRadio,
  menuChord,
  resolveMenu,
  toSpec,
  ActionLookup,
} from './menu-model';

const look = (over: Partial<ActionLookup> = {}): ActionLookup => ({
  label: (id) => `L:${id}`,
  enabled: (id) => id !== 'reader.next',
  checked: (id) =>
    id === 'view.sort.path' ? true : id.startsWith('view.sort.') ? false : undefined,
  chord: (id) => (id === 'app.palette' ? 'Mod+Shift+p' : id === 'reader.next' ? 'ArrowDown' : ''),
  ...over,
});

describe('menu model', () => {
  it('has the app menu items outside macOS only', () => {
    const other = buildMenuModel('other', []).map((m) => m.label);
    const mac = buildMenuModel('mac', []).map((m) => m.label);
    expect(other).toEqual(['File', 'View', 'Category', 'Read', 'Help']);
    expect(mac).toEqual(['File', 'View', 'Category', 'Read']);
    const ids = (os: 'mac' | 'other') =>
      JSON.stringify(buildMenuModel(os, [])).match(/app\.(quit|settings|about)/g) ?? [];
    expect(ids('mac')).toEqual([]);
    expect(ids('other').sort()).toEqual(['app.about', 'app.quit', 'app.settings']);
  });

  it('in a browser: an HTML bar on every OS, „Download“ for the desktop file actions, no quit (design 016 E7)', () => {
    for (const os of ['mac', 'other'] as const) {
      const model = buildMenuModel(os, [], 'web');
      expect(model.map((m) => m.label)).toEqual(['File', 'View', 'Category', 'Read', 'Help']);
      const ids = JSON.stringify(model)
        .match(/"id":"[a-zA-Z.]+"/g)!
        .map((m) => m.slice(6, -1));
      expect(ids).toContain('book.download');
      expect(ids).toContain('app.about');
      expect(ids).toContain('app.settings');
      // only a server has an import folder (design 021 E1)
      expect(ids).toEqual(
        expect.arrayContaining(['app.importBooks', 'app.groupBooks', 'app.removeEmptyFolders']),
      );
      // right below „Group loose comics“ (design 022)
      expect(ids[ids.indexOf('app.groupBooks') + 1]).toBe('app.regroupBooks');
      for (const desktop of [
        'app.quit',
        'app.defaultApp',
        'book.openExternal',
        'book.reveal',
        'book.copyPath',
      ]) {
        expect(ids, `${os}: ${desktop}`).not.toContain(desktop);
      }
    }
    // the desktop app never offers the download, and offers default-app registration
    for (const os of ['mac', 'other'] as const) {
      expect(JSON.stringify(buildMenuModel(os, []))).not.toContain('book.download');
      expect(JSON.stringify(buildMenuModel(os, []))).not.toContain('app.importBooks');
      expect(JSON.stringify(buildMenuModel(os, [], 'desktop'))).toContain('book.openExternal');
      expect(JSON.stringify(buildMenuModel(os, [], 'desktop'))).toContain('app.defaultApp');
    }
  });

  it('lists the categories by title', () => {
    const m = buildMenuModel('other', [
      { id: 'c1', title: 'Comics' },
      { id: 'c2', title: 'Make' },
    ]);
    const cat = m[2].items;
    expect(cat[0]).toEqual({ kind: 'action', id: 'app.category.1', label: 'Comics' });
    expect(cat[1]).toEqual({ kind: 'action', id: 'app.category.2', label: 'Make' });
    expect(cat[2]).toEqual({ kind: 'separator' });
  });

  it('resolves texts, states and shortcuts; the spec drops the display text', () => {
    const r = resolveMenu(buildMenuModel('mac', []), look(), 'mac');
    const view = r[1].items;
    expect(view[0]).toMatchObject({
      id: 'app.palette',
      label: 'L:app.palette',
      accelerator: 'Mod+Shift+p',
      shortcut: '⌘⇧P',
      enabled: true,
    });
    const order = view.find((i) => i.kind === 'submenu')!;
    expect(order.kind === 'submenu' && order.items[0]).toMatchObject({ checked: true });
    const read = r[3].items[0];
    expect(read).toMatchObject({ id: 'reader.next', enabled: false, shortcut: '↓' });
    const spec = toSpec(r);
    expect(JSON.stringify(spec)).not.toContain('shortcut');
    expect(spec.menus[1].items[0]).toMatchObject({ accelerator: 'Mod+Shift+p' });
  });

  it('has a zoom submenu with radio fits and the rotation in Read (design 014)', () => {
    const read = buildMenuModel('other', [])[3].items;
    const zoom = read.find((n) => n.kind === 'submenu' && n.label === 'Zoom');
    expect(
      zoom && zoom.kind === 'submenu' && zoom.items.map((n) => ('id' in n ? n.id : '-')),
    ).toEqual([
      'reader.zoom.width',
      'reader.zoom.height',
      'reader.zoom.page',
      'reader.zoom.full',
      '-',
      'reader.zoomIn',
      'reader.zoomOut',
      'reader.toggleZoomSlider',
    ]);
    const ids = JSON.stringify(read);
    for (const id of ['reader.rotateLeft', 'reader.rotateRight', 'reader.toggleToolbar']) {
      expect(ids).toContain(id);
    }
    expect(ids).not.toContain('toggleFit');
    expect(isRadio('reader.zoom.page')).toBe(true);
    expect(isRadio('reader.zoom.next')).toBe(false);
    expect(isRadio('view.mode.series')).toBe(true); // design 011
    expect(isRadio('grid.levelUp')).toBe(false);
    expect(isRadio('reader.toggleZoomSlider')).toBe(false);
  });

  it('shows the chord the native menu can take', () => {
    expect(menuChord(['4', 'Mod+0'])).toBe('Mod+0');
    expect(menuChord(['F11', 'x'])).toBe('F11');
    expect(menuChord(['r', 'Shift+r'])).toBe('r');
    expect(menuChord(['Mod+Ctrl+f', 'F11'])).toBe('Mod+Ctrl+f');
    expect(menuChord([])).toBe('');
  });

  it('cleans labels for the native menu (a title with a newline must not break it, review 008 #4)', () => {
    const model = buildMenuModel('mac', [{ id: 'c1', title: 'Neu\nRoman\t' + 'x'.repeat(200) }]);
    const spec = toSpec(resolveMenu(model, look(), 'mac'));
    const cat = spec.menus[2].items.find((i) => i.kind === 'action' && i.id === 'app.category.1');
    const label = cat && cat.kind === 'action' ? cat.label : '';
    expect(label.startsWith('Neu Roman x')).toBe(true);
    // eslint-disable-next-line no-control-regex
    expect(label).not.toMatch(/[\u0000-\u001f\u007f]/);
    expect([...label].length).toBeLessThanOrEqual(120);
  });
});
