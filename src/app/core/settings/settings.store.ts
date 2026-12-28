import { computed, inject, Injectable, signal } from '@angular/core';
import { HOST } from '../backend/host';
import { FsError, toFsError } from '../errors/fs-error';
import { Language, LANGUAGE_HINT_KEY, setLanguage, systemLanguage } from '../i18n/i18n';
import { DEVICE_SETTINGS_KEY, DEVICE_STORE } from './device-store';
import { SettingsApi } from './settings-api';
import {
  acceptsValue,
  BUNDLE_FORMAT,
  BUNDLE_VERSION,
  DEFAULTS,
  ImportReport,
  isSettingKey,
  LoadedSettings,
  MAX_BUNDLE_BYTES,
  sameValue,
  SCHEMA,
  SettingKey,
  SettingsValues,
  SettingsWarning,
  SETTING_KEYS,
} from './settings.models';

/** Debounce of writes (design 009: applied at once, saved a moment later). */
export const SAVE_DELAY_MS = 300;
const DEVICE_VERSION = 1;
/**
 * What happens in the folders of the user is chosen by the person at the keyboard only, never by
 * an import (= Rust `settings::BY_HAND`).
 */
const BY_HAND: readonly string[] = [
  'covers.writeSidecars',
  'duplicates.moveDir',
] satisfies SettingKey[];

/**
 * The user's settings (root store, design 009 E3): defaults + `settings.json`. Every change
 * applies at once (consumers read the signals) and is written debounced; only values that
 * differ from the defaults are stored, unknown keys of a newer version are kept.
 *
 * In a browser (design 009 E5) the settings of the device – language, colours, grid, reader –
 * stay in that browser (`localStorage`), the others belong to the server: a tablet and a PC
 * that read from the same NAS each keep their own zoom.
 *
 * Übernommen aus files-and-folders-tauri `core/settings/settings.store.ts` (Design 015).
 */
@Injectable({ providedIn: 'root' })
export class SettingsStore {
  private readonly api = inject(SettingsApi);
  private readonly web = inject(HOST) === 'web';
  private readonly device = inject(DEVICE_STORE);

  /** Values that differ from the defaults (and unknown keys). */
  private readonly stored = signal<Readonly<Record<string, unknown>>>({});
  readonly values = computed<SettingsValues>(() => {
    const out: Record<string, unknown> = { ...DEFAULTS };
    for (const [k, v] of Object.entries(this.stored())) {
      if (isSettingKey(k)) out[k] = v;
    }
    return out as unknown as SettingsValues;
  });
  /** Effective UI language (`system` resolved). */
  readonly language = computed<Language>(() => {
    const l = this.values()['general.language'];
    return l === 'system' ? systemLanguage() : l;
  });
  readonly loaded = signal(false);
  /** Problems while loading or saving (codes, translated by the UI). */
  readonly warnings = signal<readonly SettingsWarning[]>([]);
  /** The last save failed. */
  readonly saveError = signal<FsError | null>(null);

  /** `false`: the file is not ours to write (newer version, unreadable). */
  private persist = true;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private loading: Promise<void> | null = null;
  private saving: Promise<void> = Promise.resolve();

  constructor() {
    if (typeof window !== 'undefined') {
      // a change in the last 300 ms before closing still reaches the file
      window.addEventListener('pagehide', () => void this.flush());
    }
    // what this device remembers is there before the backend answers: no flash of English
    if (this.web) {
      this.stored.set(this.readDevice());
      this.apply();
    }
  }

  get<K extends SettingKey>(key: K): SettingsValues[K] {
    return this.values()[key];
  }

  /** True if `key` differs from its default. */
  isChanged(key: SettingKey): boolean {
    return Object.prototype.hasOwnProperty.call(this.stored(), key);
  }

  /** Loads the settings once (later calls wait for the same load). */
  init(): Promise<void> {
    this.loading ??= this.load();
    return this.loading;
  }

  /** (Re)loads – also after an import. */
  async load(): Promise<void> {
    // the file wins over a change still waiting for its save
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    let loaded: LoadedSettings;
    try {
      loaded = await this.api.load();
    } catch {
      // not read – never overwrite a file we have not seen
      this.persist = false;
      this.warnings.set([{ code: 'unreadable', key: null, file: null }]);
      this.loaded.set(true);
      this.apply();
      return;
    }
    this.persist = loaded.persist;
    const fromBackend = clean(loaded.settings);
    this.stored.set(this.web ? { ...appOnly(fromBackend), ...this.readDevice() } : fromBackend);
    this.warnings.set(loaded.warnings);
    this.loaded.set(true);
    this.apply();
  }

  set<K extends SettingKey>(key: K, value: SettingsValues[K]): void {
    if (!acceptsValue(SCHEMA[key], value)) return;
    const next = { ...this.stored() };
    if (sameValue(value, DEFAULTS[key])) {
      delete next[key];
    } else {
      next[key] = value;
    }
    this.update(next);
  }

  /** Back to the defaults for these keys (one section of the dialog). */
  reset(keys: readonly SettingKey[]): void {
    const next = { ...this.stored() };
    for (const k of keys) delete next[k];
    this.update(next);
  }

  /** All known settings back to the defaults (unknown keys stay). */
  resetAll(): void {
    this.reset(SETTING_KEYS);
  }

  /** Writes a pending change now. */
  flush(): Promise<void> {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
      this.saving = this.saving.then(() => this.write());
    }
    return this.saving;
  }

  dismissWarnings(): void {
    this.warnings.set([]);
    this.saveError.set(null);
  }

  /** The export as text (the browser downloads it; the desktop app lets Rust write the file). */
  exportText(): string {
    return JSON.stringify(
      { format: BUNDLE_FORMAT, version: BUNDLE_VERSION, settings: this.stored() },
      null,
      2,
    );
  }

  /**
   * Takes over the settings of an export a browser read (hostile input: size, format, every
   * value against the schema). Replaces the current settings. Throws `invalid_settings`.
   */
  importText(text: string): ImportReport {
    const fail = (message: string): never => {
      throw { code: 'invalid_settings', message } satisfies FsError;
    };
    if (text.length > MAX_BUNDLE_BYTES) fail('the file is too large');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      fail('the file is no JSON');
    }
    const bundle = raw as { format?: unknown; version?: unknown; settings?: unknown };
    if (!bundle || typeof bundle !== 'object' || bundle.format !== BUNDLE_FORMAT) {
      fail('the file is no settings export');
    }
    if (bundle.version !== BUNDLE_VERSION) fail('the export has an unknown version');
    const settings = bundle.settings;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      fail('the export holds no settings');
    }
    const next: Record<string, unknown> = {};
    const warnings: SettingsWarning[] = [];
    for (const [k, v] of Object.entries(settings as Record<string, unknown>)) {
      if (BY_HAND.includes(k)) {
        // never taken from a file (legacy §10.2, review 010): it keeps what it is
        warnings.push({ code: 'not_imported', key: k, file: null });
      } else if (!isSettingKey(k)) {
        warnings.push({ code: 'unknown_dropped', key: null, file: null });
      } else if (!acceptsValue(SCHEMA[k], v)) {
        warnings.push({ code: 'invalid_value', key: k, file: null });
      } else if (!sameValue(v, DEFAULTS[k])) {
        next[k] = v;
      }
    }
    for (const k of BY_HAND) if (k in this.stored()) next[k] = this.stored()[k];
    this.update(next);
    return { imported: Object.keys(next).length, warnings };
  }

  private update(next: Record<string, unknown>): void {
    if (sameValue(next, this.stored())) return;
    const before = this.stored();
    this.stored.set(next);
    this.apply();
    if (this.web) {
      this.writeDevice(next);
      // nothing for the server changed: no request
      if (sameValue(appOnly(next), appOnly(before))) return;
    }
    if (!this.persist) return;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.saving = this.saving.then(() => this.write());
    }, SAVE_DELAY_MS);
  }

  private async write(): Promise<void> {
    try {
      const all = this.stored();
      const warnings = await this.api.save(this.web ? appOnly(all) : all);
      this.saveError.set(null);
      if (warnings.length > 0) this.warnings.update((w) => [...w, ...warnings]);
    } catch (err) {
      this.saveError.set(toFsError(err));
    }
  }

  /** Pushes the values to the plain-function consumers (language of the catalogs). */
  private apply(): void {
    const language = this.language();
    void setLanguage(language);
    try {
      this.device?.setItem(LANGUAGE_HINT_KEY, language);
    } catch {
      // blocked site data: the next start shows the language of the system first
    }
  }

  private readDevice(): Record<string, unknown> {
    try {
      const raw = this.device?.getItem(DEVICE_SETTINGS_KEY);
      if (!raw) return {};
      const v = JSON.parse(raw) as { v?: unknown; settings?: unknown };
      if (v.v !== DEVICE_VERSION || !v.settings || typeof v.settings !== 'object') return {};
      return deviceOnly(clean(v.settings as Record<string, unknown>));
    } catch {
      return {};
    }
  }

  private writeDevice(all: Readonly<Record<string, unknown>>): void {
    try {
      this.device?.setItem(
        DEVICE_SETTINGS_KEY,
        JSON.stringify({ v: DEVICE_VERSION, settings: deviceOnly(all) }),
      );
    } catch {
      // full or blocked: the settings live until the page is closed
    }
  }
}

/** Known keys with invalid values are dropped (Rust sanitised already – defence in depth). */
function clean(raw: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (!isSettingKey(k)) {
      out[k] = v;
    } else if (acceptsValue(SCHEMA[k], v) && !sameValue(v, DEFAULTS[k])) {
      out[k] = v;
    }
  }
  return out;
}

function isDevice(key: string): boolean {
  return isSettingKey(key) && SCHEMA[key].scope === 'device';
}

function deviceOnly(all: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(all).filter(([k]) => isDevice(k)));
}

/** Everything that is not the device's: the backend's settings and unknown keys. */
function appOnly(all: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(all).filter(([k]) => !isDevice(k)));
}
