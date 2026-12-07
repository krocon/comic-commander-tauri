import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HOST } from '../../core/backend/host';
import { describeFsError, toFsError } from '../../core/errors/fs-error';
import { downloadText } from '../../core/settings/download-text';
import { SettingsApi } from '../../core/settings/settings-api';
import {
  BUNDLE_FILE_NAME,
  CacheKind,
  CacheUsage,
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
  protected readonly host = inject(HOST);
  protected readonly t = SETTINGS_TEXTS;
  protected readonly sections = SECTIONS;

  protected readonly section = signal<Section>('general');
  protected readonly query = signal('');
  /** Text for the live region. */
  protected readonly message = signal('');
  protected readonly usage = signal<CacheUsage | null>(null);
  protected readonly busy = signal(false);
  protected readonly confirmReset = signal(false);
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('file');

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

  protected readonly warningTexts = computed(() => this.store.warnings().map((w) => this.warn(w)));

  constructor() {
    void this.measure();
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
    return (this.t.options as Record<string, Record<string, string>>)[key]?.[value] ?? value;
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

  // --- tabs (APG: vertical, the selection follows the focus) -----------------------------------

  protected onTabKey(event: KeyboardEvent): void {
    const i = SECTIONS.indexOf(this.section());
    let next: number;
    switch (event.key) {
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
    this.message.set(
      this.searching()
        ? this.rows().length
          ? this.t.results(this.rows().length)
          : this.t.noResults
        : '',
    );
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
