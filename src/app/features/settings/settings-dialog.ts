import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HOST } from '../../core/backend/host';
import { describeFsError, toFsError } from '../../core/errors/fs-error';
import { Language, LANGUAGES } from '../../core/i18n/languages';
import { downloadText } from '../../core/settings/download-text';
import { SettingsApi } from '../../core/settings/settings-api';
import {
  BUNDLE_FILE_NAME,
  CacheKind,
  CacheUsage,
  COMIC_ASSOCIATION_FORMATS,
  DefaultAppStatus,
  MAX_BUNDLE_BYTES,
  SCHEMA,
  SettingKey,
  SettingSpec,
  SettingsValues,
  SettingsWarning,
} from '../../core/settings/settings.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { matches, rowsOf, Section, SECTIONS } from './settings-rows';
import { SETTINGS_TEXTS } from './settings-texts';

interface Row {
  key: SettingKey;
  spec: SettingSpec;
  section: Section;
}

/**
 * Settings (design 009 E7): vertical tabs (APG, the arrow keys choose a section), a search
 * across all sections, every change in force at once – the store writes it a moment later.
 */
@Component({
  selector: 'app-settings-dialog',
  imports: [Modal],
  templateUrl: './settings-dialog.html',
  styleUrl: './settings-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialog {
  protected readonly dialogs = inject(DialogService);
  protected readonly store = inject(SettingsStore);
  private readonly api = inject(SettingsApi);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly host = inject(HOST);
  protected readonly t = SETTINGS_TEXTS;
  protected readonly sections = SECTIONS;
  /** Opened from the „Set as default app“ menu item: land directly on that section. */
  protected readonly focusDefaultApp =
    this.host === 'desktop' && this.dialogs.settingsAnchor() === 'default-app';

  protected readonly section = signal<Section>('general');
  protected readonly query = signal('');
  /** The tabs lie above the section (settings-dialog.css), so the arrow keys go sideways, too. */
  protected readonly narrow = signal(false);
  /** Text for the live region. */
  protected readonly message = signal('');
  protected readonly usage = signal<CacheUsage | null>(null);
  protected readonly busy = signal(false);
  protected readonly confirmReset = signal(false);
  protected readonly defaultApp = signal<DefaultAppStatus | null>(null);
  protected readonly defaultAppError = signal('');
  protected readonly defaultAppBusy = signal(false);
  protected readonly selectedFormats = signal<ReadonlySet<string>>(
    new Set(COMIC_ASSOCIATION_FORMATS),
  );
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('file');
  private readonly defaultAppSection = viewChild<ElementRef<HTMLElement>>('defaultAppSection');

  private readonly allRows = computed<Row[]>(() =>
    SECTIONS.flatMap((section) =>
      rowsOf(section, this.host).map((key) => ({ key, spec: SCHEMA[key], section })),
    ),
  );

  protected readonly searching = computed(() => this.query().trim() !== '');

  /** The rows shown: the section's, or – while searching – every match. */
  protected readonly rows = computed<Row[]>(() => {
    const q = this.query().trim();
    if (!q) return this.allRows().filter((r) => r.section === this.section());
    return this.allRows().filter((r) => matches(q, this.haystack(r)));
  });

  protected readonly defaultAppMatchesSearch = computed(() => {
    if (this.host !== 'desktop' || !this.searching()) return false;
    return matches(this.query(), this.defaultAppHaystack());
  });

  protected readonly showDefaultApp = computed(
    () =>
      this.host === 'desktop' &&
      ((!this.searching() && this.section() === 'general') || this.defaultAppMatchesSearch()),
  );

  protected readonly searchResultCount = computed(
    () => this.rows().length + (this.defaultAppMatchesSearch() ? 1 : 0),
  );

  protected readonly allFormatsSelected = computed(() => {
    const da = this.defaultApp();
    if (!da || da.formats.length === 0) return true;
    const sel = this.selectedFormats();
    return da.formats.every((f) => sel.has(f.ext));
  });

  protected readonly allFormatsDefault = computed(() => {
    const da = this.defaultApp();
    return !!da && da.formats.length > 0 && da.formats.every((f) => f.state === 'default');
  });

  protected readonly selectedAlreadyDefault = computed(() => {
    const da = this.defaultApp();
    if (!da || da.mode !== 'direct') return false;
    const sel = this.selectedFormats();
    if (sel.size === 0) return false;
    return da.formats.filter((f) => sel.has(f.ext)).every((f) => f.state === 'default');
  });

  protected readonly warningTexts = computed(() => this.store.warnings().map((w) => this.warn(w)));

  constructor() {
    void this.measure();
    this.followWidth();
    if (this.host === 'desktop') {
      void this.refreshDefaultApp();
      const view = this.doc.defaultView;
      if (view) {
        const onFocus = () => {
          if (!this.defaultAppBusy()) void this.refreshDefaultApp();
        };
        view.addEventListener('focus', onFocus);
        this.destroyRef.onDestroy(() => view.removeEventListener('focus', onFocus));
      }
      if (this.focusDefaultApp) {
        afterNextRender(() => {
          this.defaultAppSection()?.nativeElement.scrollIntoView?.({ block: 'nearest' });
        });
      }
    }
  }

  private followWidth(): void {
    const query = this.doc.defaultView?.matchMedia?.('(width <= 600px)');
    if (!query) return;
    const follow = () => this.narrow.set(query.matches);
    follow();
    query.addEventListener('change', follow);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', follow));
  }

  // --- rows ---------------------------------------------------------------------------------

  protected label(key: SettingKey): string {
    return (this.t.labels as Record<string, string>)[key] ?? key;
  }

  protected hint(row: Row): string {
    const hint = (this.t.hints as Record<string, string>)[row.key] ?? '';
    if (row.spec.type !== 'int') return hint;
    const range = this.t.range(row.spec.min, row.spec.max);
    return hint ? `${hint} ${range}` : range;
  }

  protected option(key: SettingKey, value: string): string {
    const own = (this.t.options as Record<string, Record<string, string>>)[key]?.[value];
    return own ?? this.languageOf(key, value)?.name ?? value;
  }

  /** The language an option names, `null` for all other settings. */
  protected languageOf(key: SettingKey, value: string): { code: string; name: string } | null {
    if (key !== 'general.language' || !(value in LANGUAGES)) return null;
    return { code: value, name: LANGUAGES[value as Language].name };
  }

  protected values(spec: SettingSpec): readonly string[] {
    return spec.type === 'enum' ? spec.values : [];
  }

  protected value(key: SettingKey): SettingsValues[SettingKey] {
    return this.store.values()[key];
  }

  protected setBool(key: SettingKey, event: Event): void {
    this.store.set(key, (event.target as HTMLInputElement).checked as never);
  }

  protected setEnum(key: SettingKey, event: Event): void {
    this.store.set(key, (event.target as HTMLSelectElement).value as never);
  }

  /** A number outside the range is not taken; the field shows that and falls back on blur. */
  protected setInt(row: Row, event: Event): void {
    const input = event.target as HTMLInputElement;
    const n = Number(input.value);
    const ok =
      row.spec.type === 'int' &&
      input.value.trim() !== '' &&
      Number.isInteger(n) &&
      n >= row.spec.min &&
      n <= row.spec.max;
    input.setAttribute('aria-invalid', String(!ok));
    if (ok) this.store.set(row.key, n as never);
  }

  protected restoreInt(key: SettingKey, event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = String(this.value(key));
    input.setAttribute('aria-invalid', 'false');
  }

  private haystack(row: Row): string {
    const options = this.values(row.spec)
      .map((v) => this.option(row.key, v))
      .join(' ');
    return `${this.label(row.key)} ${this.hint(row)} ${options} ${this.t.sections[row.section]}`;
  }

  private defaultAppHaystack(): string {
    return `${this.t.defaultAppTitle} ${this.defaultAppIntro()} cbz cbr cb7 cbt ${this.t.sections.general}`;
  }

  // --- tabs (APG: the selection follows the focus) ---------------------------------------------

  protected onTabKey(event: KeyboardEvent): void {
    const i = SECTIONS.indexOf(this.section());
    const sideways: Record<string, string> = { ArrowRight: 'ArrowDown', ArrowLeft: 'ArrowUp' };
    let next: number;
    switch ((this.narrow() && sideways[event.key]) || event.key) {
      case 'ArrowDown':
        next = (i + 1) % SECTIONS.length;
        break;
      case 'ArrowUp':
        next = (i - 1 + SECTIONS.length) % SECTIONS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = SECTIONS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.section.set(SECTIONS[next]);
    const list = (event.currentTarget as HTMLElement).parentElement;
    queueMicrotask(() =>
      list?.querySelector<HTMLElement>(`#cc-set-tab-${SECTIONS[next]}`)?.focus(),
    );
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    const count = this.searchResultCount();
    this.message.set(this.searching() ? (count ? this.t.results(count) : this.t.noResults) : '');
  }

  /** `Esc` in a filled search field empties it first (the next one closes the dialog). */
  protected onSearchKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.query() !== '') {
      event.preventDefault();
      event.stopPropagation();
      this.query.set('');
      (event.target as HTMLInputElement).value = '';
      this.message.set('');
    }
  }

  // --- reset ----------------------------------------------------------------------------------

  protected resetSection(): void {
    this.store.reset(rowsOf(this.section(), this.host));
  }

  protected sectionChanged(): boolean {
    return rowsOf(this.section(), this.host).some((k) => this.store.isChanged(k));
  }

  protected resetAll(): void {
    this.store.resetAll();
    this.confirmReset.set(false);
  }

  // --- default app (desktop only) -------------------------------------------------------------

  protected defaultAppIntro(): string {
    return this.defaultApp()?.mode === 'system_settings'
      ? this.t.defaultAppIntroWindows
      : this.t.defaultAppIntroDirect;
  }

  protected applyDefaultAppLabel(): string {
    if (this.defaultApp()?.mode === 'system_settings') return this.t.defaultAppOpenSettings;
    return this.allFormatsSelected()
      ? this.t.defaultAppApplyAll
      : this.t.defaultAppApplySelected(this.selectedFormats().size);
  }

  protected toggleFormat(ext: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedFormats.update((prev) => {
      const next = new Set(prev);
      if (checked) next.add(ext);
      else next.delete(ext);
      return next;
    });
  }

  protected selectAllFormats(): void {
    const exts = this.defaultApp()?.formats.map((f) => f.ext) ?? COMIC_ASSOCIATION_FORMATS;
    this.selectedFormats.set(new Set(exts));
  }

  protected async refreshDefaultApp(): Promise<void> {
    if (this.host !== 'desktop') return;
    try {
      const status = await this.api.defaultAppStatus();
      this.defaultApp.set(status);
      this.defaultAppError.set('');
    } catch {
      this.defaultApp.set(null);
      this.defaultAppError.set(this.t.defaultAppLoadFailed);
    }
  }

  protected async applyDefaultApp(): Promise<void> {
    if (this.defaultAppBusy() || this.host !== 'desktop') return;
    const da = this.defaultApp();
    if (!da || da.mode === 'unavailable') return;
    const sel = this.selectedFormats();
    const chosen = da.formats.map((f) => f.ext).filter((ext) => sel.has(ext));
    if (chosen.length === 0) return;
    this.defaultAppBusy.set(true);
    try {
      const res = await this.api.setDefaultApp(chosen);
      this.defaultApp.set(res.status);
      this.defaultAppError.set('');
      switch (res.outcome) {
        case 'applied':
          this.message.set(this.t.defaultAppApplied);
          break;
        case 'opened_system_settings':
          this.message.set(this.t.defaultAppOpenedSettings);
          break;
        case 'cancelled':
          this.message.set(this.t.defaultAppCancelled);
          break;
        case 'partial':
          this.message.set(this.t.defaultAppPartial(res.failed.map((e) => `.${e}`).join(', ')));
          break;
      }
    } catch (err) {
      this.message.set(this.t.defaultAppFailed(describeFsError(toFsError(err))));
    } finally {
      this.defaultAppBusy.set(false);
    }
  }

  // --- cache ----------------------------------------------------------------------------------

  private async measure(): Promise<void> {
    try {
      this.usage.set(await this.api.cacheUsage());
    } catch {
      this.usage.set(null);
    }
  }

  protected async clear(what: CacheKind): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      this.usage.set(await this.api.clearCache(what));
      this.message.set(this.t.cleared);
    } catch (err) {
      this.message.set(
        toFsError(err).code === 'job_running' ? this.t.clearWhileJob : this.t.clearFailed,
      );
    } finally {
      this.busy.set(false);
    }
  }

  // --- export / import --------------------------------------------------------------------------

  protected async exportSettings(): Promise<void> {
    await this.store.flush();
    if (this.host === 'web') {
      downloadText(this.doc, BUNDLE_FILE_NAME, this.store.exportText());
      this.message.set(this.t.exported(BUNDLE_FILE_NAME));
      return;
    }
    try {
      const name = await this.api.exportToFile();
      if (name) this.message.set(this.t.exported(name));
    } catch (err) {
      this.message.set(describeFsError(toFsError(err)));
    }
  }

  protected async importSettings(): Promise<void> {
    if (this.host === 'web') {
      this.fileInput()?.nativeElement.click();
      return;
    }
    try {
      await this.store.flush();
      const report = await this.api.importFromFile();
      if (!report) return;
      await this.store.load();
      this.store.warnings.update((w) => [...w, ...report.warnings]);
      this.message.set(this.t.imported(report.imported));
    } catch (err) {
      this.message.set(describeFsError(toFsError(err)));
    }
  }

  /** The browser read a file the user chose. */
  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_BUNDLE_BYTES) {
        throw { code: 'invalid_settings', message: 'the file is too large' };
      }
      const report = this.store.importText(await file.text());
      this.store.warnings.update((w) => [...w, ...report.warnings]);
      this.message.set(this.t.imported(report.imported));
    } catch (err) {
      this.message.set(describeFsError(toFsError(err)));
    }
  }

  // --- warnings -------------------------------------------------------------------------------

  private warn(w: SettingsWarning): string {
    const t = this.t.warning;
    switch (w.code) {
      case 'broken':
        return t.broken(w.file ?? '');
      case 'unreadable':
        return t.unreadable;
      case 'newer_version':
        return t.newer_version;
      case 'invalid_value':
        return t.invalid_value(w.key ?? '');
      case 'unknown_dropped':
        return t.unknown_dropped;
      case 'not_imported':
        return t.not_imported;
      default:
        return t.other;
    }
  }

  protected saveError(): string | null {
    const e = this.store.saveError();
    return e ? this.t.saveFailed(describeFsError(e)) : null;
  }
}
