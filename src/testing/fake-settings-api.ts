import { Injectable } from '@angular/core';
import { FsError } from '../app/core/errors/fs-error';
import { SettingsApi } from '../app/core/settings/settings-api';
import {
  CacheKind,
  CacheUsage,
  COMIC_ASSOCIATION_FORMATS,
  DefaultAppStatus,
  ImportReport,
  LoadedSettings,
  SetDefaultAppResult,
  SetDefaultOutcome,
  SettingsWarning,
} from '../app/core/settings/settings.models';

/** Test double of `SettingsApi` (never import in app code): settings in memory, calls recorded. */
@Injectable()
export class FakeSettingsApi extends SettingsApi {
  readonly calls: string[] = [];
  /** What `load` answers; `save` writes here. */
  stored: Record<string, unknown> = {};
  loadWarnings: SettingsWarning[] = [];
  saveWarnings: SettingsWarning[] = [];
  persist = true;
  failLoad: FsError | null = null;
  failSave: FsError | null = null;
  failClear: FsError | null = null;
  usage: CacheUsage = { coverFiles: 0, coverBytes: 0, pageBooks: 0, pageBytes: 0 };
  exportName: string | null = 'comic-commander-settings.json';
  importReport: ImportReport | null = { imported: 0, warnings: [] };
  defaultApp: DefaultAppStatus = {
    mode: 'direct',
    formats: COMIC_ASSOCIATION_FORMATS.map((ext) => ({
      ext,
      state: 'other',
      currentApp: null,
    })),
  };
  setDefaultOutcome: SetDefaultOutcome = 'applied';
  setDefaultFailed: string[] = [];
  failDefaultStatus: FsError | null = null;
  failDefaultSet: FsError | null = null;

  load(): Promise<LoadedSettings> {
    this.calls.push('load');
    if (this.failLoad) return Promise.reject(this.failLoad);
    return Promise.resolve({
      settings: { ...this.stored },
      warnings: this.loadWarnings,
      persist: this.persist,
    });
  }

  save(settings: Readonly<Record<string, unknown>>): Promise<readonly SettingsWarning[]> {
    this.calls.push(`save ${JSON.stringify(settings)}`);
    if (this.failSave) return Promise.reject(this.failSave);
    this.stored = { ...settings };
    return Promise.resolve(this.saveWarnings);
  }

  exportToFile(): Promise<string | null> {
    this.calls.push('export');
    return Promise.resolve(this.exportName);
  }

  importFromFile(): Promise<ImportReport | null> {
    this.calls.push('import');
    return Promise.resolve(this.importReport);
  }

  cacheUsage(): Promise<CacheUsage> {
    this.calls.push('usage');
    return Promise.resolve(this.usage);
  }

  clearCache(what: CacheKind): Promise<CacheUsage> {
    this.calls.push(`clear ${what}`);
    if (this.failClear) return Promise.reject(this.failClear);
    if (what !== 'pages') this.usage = { ...this.usage, coverFiles: 0, coverBytes: 0 };
    if (what !== 'covers') this.usage = { ...this.usage, pageBooks: 0, pageBytes: 0 };
    return Promise.resolve(this.usage);
  }

  setWindowTheme(theme: 'light' | 'dark' | 'system'): Promise<void> {
    this.calls.push(`window ${theme}`);
    return Promise.resolve();
  }

  defaultAppStatus(): Promise<DefaultAppStatus> {
    this.calls.push('defaultAppStatus');
    if (this.failDefaultStatus) return Promise.reject(this.failDefaultStatus);
    return Promise.resolve({
      mode: this.defaultApp.mode,
      formats: this.defaultApp.formats.map((f) => ({ ...f })),
    });
  }

  setDefaultApp(extensions: readonly string[]): Promise<SetDefaultAppResult> {
    this.calls.push(`setDefaultApp ${extensions.join(',')}`);
    if (this.failDefaultSet) return Promise.reject(this.failDefaultSet);
    if (this.setDefaultOutcome === 'applied' || this.setDefaultOutcome === 'partial') {
      this.defaultApp = {
        mode: this.defaultApp.mode,
        formats: this.defaultApp.formats.map((f) =>
          extensions.includes(f.ext) && !this.setDefaultFailed.includes(f.ext)
            ? { ...f, state: 'default', currentApp: null }
            : { ...f },
        ),
      };
    }
    return Promise.resolve({
      status: {
        mode: this.defaultApp.mode,
        formats: this.defaultApp.formats.map((f) => ({ ...f })),
      },
      outcome: this.setDefaultOutcome,
      failed: [...this.setDefaultFailed],
    });
  }
}
