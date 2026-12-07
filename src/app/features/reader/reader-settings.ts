import { DeviceStore } from '../../core/settings/device-store';
import { SettingsValues } from '../../core/settings/settings.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { clampFactor, ReaderMode, Zoom, ZoomMode } from './reader-logic';

/**
 * Settings of the reader (design 005 E10, 014 E5): mode, zoom, manga, zoom slider, toolbar.
 * Since design 009 they are part of the settings (`reader.*`, `settings.json`; in a browser the
 * device's part in `localStorage`); before that they lived under `cc.reader` – taken over once
 * by {@link migrateReaderSettings}. The rotation is per book (reading state), not here.
 */
export interface ReaderSettings {
  mode: ReaderMode;
  zoom: Zoom;
  rtl: boolean;
  /** „Show zoom slider“ (014 Anforderung 10). */
  zoomSlider: boolean;
  /** „Always show toolbar“ (014 Anforderung 20). */
  toolbarPinned: boolean;
}

/** The reader's view of the settings. */
export function readerSettingsOf(v: SettingsValues): ReaderSettings {
  return {
    mode: v['reader.mode'],
    zoom: { mode: v['reader.zoom'], factor: clampFactor(v['reader.zoomPercent'] / 100) },
    rtl: v['reader.rtl'],
    zoomSlider: v['reader.zoomSlider'],
    toolbarPinned: v['reader.toolbarPinned'],
  };
}

export const LEGACY_READER_KEY = 'cc.reader';
const LEGACY_VERSION = 1;
const MODES: readonly ZoomMode[] = ['width', 'height', 'page', 'full', 'custom'];
const READER_KEYS = [
  'reader.mode',
  'reader.zoom',
  'reader.zoomPercent',
  'reader.rtl',
  'reader.zoomSlider',
  'reader.toolbarPinned',
] as const;

/**
 * Takes the reader settings of a version before 009 (`localStorage` `cc.reader`, v1; before
 * 014 only `fit: 'width' | 'height'`) over into the settings – once: only while no reader
 * setting was changed yet, and the old entry is marked as taken. Broken entries are ignored.
 */
export function migrateReaderSettings(store: DeviceStore | null, settings: SettingsStore): void {
  try {
    const raw = store?.getItem(LEGACY_READER_KEY);
    if (!raw) return;
    const v = JSON.parse(raw) as Partial<ReaderSettings> & { v?: number; fit?: unknown };
    if (v.v !== LEGACY_VERSION) return;
    store?.setItem(LEGACY_READER_KEY, JSON.stringify({ v: 0 }));
    if (READER_KEYS.some((k) => settings.isChanged(k))) return;
    settings.set('reader.mode', v.mode === 'continuous' ? 'continuous' : 'single');
    const z = v.zoom as Partial<Zoom> | undefined;
    if (z && typeof z === 'object' && MODES.includes(z.mode as ZoomMode)) {
      settings.set('reader.zoom', z.mode as ZoomMode);
      const percent = Math.round(clampFactor(Number(z.factor)) * 100);
      if (Number.isFinite(percent)) settings.set('reader.zoomPercent', percent);
    } else {
      settings.set('reader.zoom', v.fit === 'height' ? 'height' : 'width');
    }
    settings.set('reader.rtl', v.rtl === true);
    settings.set('reader.zoomSlider', v.zoomSlider === true);
    settings.set('reader.toolbarPinned', v.toolbarPinned === true);
  } catch {
    // only a convenience
  }
}
