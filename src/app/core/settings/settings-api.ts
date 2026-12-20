import { inject, Injectable } from '@angular/core';
import { call } from '../backend/call';
import { HOST } from '../backend/host';
import {
  CacheKind,
  CacheUsage,
  COMIC_ASSOCIATION_FORMATS,
  DefaultAppStatus,
  ImportReport,
  LoadedSettings,
  SetDefaultAppResult,
  SettingsWarning,
} from './settings.models';

/**
 * Typed facade of the settings commands (Rust `settings.rs` through `AppCore`, design 009).
 * Rejects with an `FsError`. Without a binding the settings live in memory – every view reads
 * the settings, and a test that does not care about them needs no provider; tests that do bind
 * `FakeSettingsApi`, the app binds `BackendSettingsApi` (`app.config.ts`).
 */
@Injectable({ providedIn: 'root', useFactory: () => new MemorySettingsApi() })
export abstract class SettingsApi {
  abstract load(): Promise<LoadedSettings>;
  /** Writes the values that differ from the defaults; resolves with what Rust dropped. */
  abstract save(settings: Readonly<Record<string, unknown>>): Promise<readonly SettingsWarning[]>;
  /**
   * Desktop: save dialog, then the export file. Resolves with the file name, `null` when the
   * dialog was closed. (A browser downloads the export it builds itself.)
   */
  abstract exportToFile(): Promise<string | null>;
  /** Desktop: file dialog, then the import. `null` when the dialog was closed. */
  abstract importFromFile(): Promise<ImportReport | null>;
  abstract cacheUsage(): Promise<CacheUsage>;
  /** Empties a cache of the app; resolves with what is left. */
  abstract clearCache(what: CacheKind): Promise<CacheUsage>;
  /** Desktop: the title bar follows the scheme (`light`, `dark`, else the system's). */
  abstract setWindowTheme(theme: 'light' | 'dark' | 'system'): Promise<void>;
  /** Desktop: which comic formats currently open in Comic Commander by default. */
  abstract defaultAppStatus(): Promise<DefaultAppStatus>;
  /** Desktop: sets Comic Commander as default app for the chosen comic formats. */
  abstract setDefaultApp(extensions: readonly string[]): Promise<SetDefaultAppResult>;
}

@Injectable()
export class BackendSettingsApi extends SettingsApi {
  private readonly host = inject(HOST);

  load(): Promise<LoadedSettings> {
    return call<LoadedSettings>('load_settings');
  }

  save(settings: Readonly<Record<string, unknown>>): Promise<readonly SettingsWarning[]> {
    return call<SettingsWarning[]>('save_settings', { settings });
  }

  exportToFile(): Promise<string | null> {
    return call<string | null>('export_settings');
  }

  importFromFile(): Promise<ImportReport | null> {
    return call<ImportReport | null>('import_settings');
  }

  cacheUsage(): Promise<CacheUsage> {
    return call<CacheUsage>('cache_usage');
  }

  clearCache(what: CacheKind): Promise<CacheUsage> {
    return call<CacheUsage>('clear_cache', { what });
  }

  setWindowTheme(theme: 'light' | 'dark' | 'system'): Promise<void> {
    // a browser has no title bar of ours
    return this.host === 'desktop' ? call<void>('set_window_theme', { theme }) : Promise.resolve();
  }

  defaultAppStatus(): Promise<DefaultAppStatus> {
    if (this.host !== 'desktop') {
      return Promise.resolve({
        mode: 'unavailable',
        formats: COMIC_ASSOCIATION_FORMATS.map((ext) => ({
          ext,
          state: 'unknown',
          currentApp: null,
        })),
      });
    }
    return call<DefaultAppStatus>('get_default_app_status');
  }

  setDefaultApp(extensions: readonly string[]): Promise<SetDefaultAppResult> {
    return call<SetDefaultAppResult>('set_default_app', { extensions: [...extensions] });
  }
}

/** No persistence: the defaults, changes until the page is closed. */
export class MemorySettingsApi extends SettingsApi {
  private stored: Record<string, unknown> = {};

  load(): Promise<LoadedSettings> {
    return Promise.resolve({ settings: { ...this.stored }, warnings: [], persist: true });
  }

  save(settings: Readonly<Record<string, unknown>>): Promise<readonly SettingsWarning[]> {
    this.stored = { ...settings };
    return Promise.resolve([]);
  }

  exportToFile(): Promise<string | null> {
    return Promise.resolve(null);
  }

  importFromFile(): Promise<ImportReport | null> {
    return Promise.resolve(null);
  }

  cacheUsage(): Promise<CacheUsage> {
    return Promise.resolve({ coverFiles: 0, coverBytes: 0, pageBooks: 0, pageBytes: 0 });
  }

  clearCache(): Promise<CacheUsage> {
    return this.cacheUsage();
  }

  setWindowTheme(): Promise<void> {
    return Promise.resolve();
  }

  defaultAppStatus(): Promise<DefaultAppStatus> {
    return Promise.resolve({
      mode: 'direct',
      formats: COMIC_ASSOCIATION_FORMATS.map((ext) => ({
        ext,
        state: 'other',
        currentApp: null,
      })),
    });
  }

  setDefaultApp(extensions: readonly string[]): Promise<SetDefaultAppResult> {
    return Promise.resolve({
      status: {
        mode: 'direct',
        formats: COMIC_ASSOCIATION_FORMATS.map((ext) => ({
          ext,
          state: extensions.includes(ext) ? 'default' : 'other',
          currentApp: null,
        })),
      },
      outcome: 'applied',
      failed: [],
    });
  }
}
