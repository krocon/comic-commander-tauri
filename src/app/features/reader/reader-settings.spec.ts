import { TestBed } from '@angular/core/testing';
import { DEFAULTS } from '../../core/settings/settings.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { LEGACY_READER_KEY, migrateReaderSettings, readerSettingsOf } from './reader-settings';

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('reader settings (design 009: part of the settings)', () => {
  it("reads the reader's view of the settings", () => {
    expect(readerSettingsOf(DEFAULTS)).toEqual({
      mode: 'single',
      zoom: { mode: 'width', factor: 1 },
      rtl: false,
      zoomSlider: false,
      toolbarPinned: false,
    });
    expect(
      readerSettingsOf({ ...DEFAULTS, 'reader.zoom': 'custom', 'reader.zoomPercent': 250 }).zoom,
    ).toEqual({ mode: 'custom', factor: 2.5 });
  });

  describe('taking over `cc.reader` of older versions', () => {
    const migrated = (legacy: unknown) => {
      const s = memory({ [LEGACY_READER_KEY]: JSON.stringify(legacy) });
      const settings = TestBed.inject(SettingsStore);
      migrateReaderSettings(s, settings);
      return { s, settings, view: readerSettingsOf(settings.values()) };
    };

    it('takes every value over, once', () => {
      const { s, settings, view } = migrated({
        v: 1,
        mode: 'continuous',
        zoom: { mode: 'custom', factor: 2.5 },
        rtl: true,
        zoomSlider: true,
        toolbarPinned: true,
      });
      expect(view).toEqual({
        mode: 'continuous',
        zoom: { mode: 'custom', factor: 2.5 },
        rtl: true,
        zoomSlider: true,
        toolbarPinned: true,
      });
      // the old entry is marked: a later change in the settings is not overwritten
      expect(JSON.parse(s.data.get(LEGACY_READER_KEY)!)).toEqual({ v: 0 });
      settings.set('reader.rtl', false);
      migrateReaderSettings(s, settings);
      expect(settings.get('reader.rtl')).toBe(false);
    });

    it('reads the fit of versions before 014', () => {
      expect(migrated({ v: 1, mode: 'single', fit: 'height', rtl: false }).view.zoom).toEqual({
        mode: 'height',
        factor: 1,
      });
    });

    it('clamps a wild factor', () => {
      const wild = migrated({ v: 1, zoom: { mode: 'custom', factor: 9999 } }).view.zoom;
      expect(wild.mode).toBe('custom');
      expect(wild.factor).toBeLessThanOrEqual(8);
    });

    it('leaves settings alone that were changed already', () => {
      const s = memory({ [LEGACY_READER_KEY]: JSON.stringify({ v: 1, mode: 'continuous' }) });
      const settings = TestBed.inject(SettingsStore);
      settings.set('reader.zoom', 'page');
      migrateReaderSettings(s, settings);
      expect(settings.get('reader.mode')).toBe('single');
      expect(settings.get('reader.zoom')).toBe('page');
    });

    it('ignores nothing, junk, other versions and a storage that throws', () => {
      const settings = TestBed.inject(SettingsStore);
      const same = () =>
        expect(readerSettingsOf(settings.values())).toEqual(readerSettingsOf(DEFAULTS));
      migrateReaderSettings(null, settings);
      migrateReaderSettings(memory(), settings);
      migrateReaderSettings(memory({ [LEGACY_READER_KEY]: '{broken' }), settings);
      migrateReaderSettings(
        memory({ [LEGACY_READER_KEY]: JSON.stringify({ v: 99, mode: 'continuous' }) }),
        settings,
      );
      migrateReaderSettings(
        {
          getItem: () => {
            throw new Error('blocked');
          },
          setItem: () => undefined,
        },
        settings,
      );
      same();
      // junk values fall back to the defaults
      migrateReaderSettings(
        memory({ [LEGACY_READER_KEY]: JSON.stringify({ v: 1, mode: 'x', fit: 7, rtl: 'yes' }) }),
        settings,
      );
      same();
    });
  });
});
