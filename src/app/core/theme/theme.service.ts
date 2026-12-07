import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, Injector, untracked } from '@angular/core';
import { DEVICE_STORE, DeviceStore } from '../settings/device-store';
import { SettingsApi } from '../settings/settings-api';
import { SCHEMA, SettingsValues } from '../settings/settings.models';
import { SettingsStore } from '../settings/settings.store';

export type Theme = SettingsValues['appearance.theme'];
export const THEMES = (SCHEMA['appearance.theme'] as { values: readonly string[] })
  .values as readonly Theme[];
/** The scheme of the last session – applied before the settings are read (no flash). */
export const THEME_HINT_KEY = 'cc.theme';

/** Light or dark chrome around the window for a scheme; `system` leaves it to the system. */
export function windowThemeOf(theme: Theme): 'light' | 'dark' | 'system' {
  switch (theme) {
    case 'light':
    case 'paper':
      return 'light';
    case 'dark':
    case 'ink':
      return 'dark';
    default:
      return 'system';
  }
}

/** Sets `html[data-theme]` from the remembered hint; called in `main.ts` before Angular starts. */
export function applyThemeHint(doc: Document, store: DeviceStore | null): void {
  try {
    const hint = store?.getItem(THEME_HINT_KEY);
    if (hint && (THEMES as readonly string[]).includes(hint)) {
      doc.documentElement.dataset['theme'] = hint;
    }
  } catch {
    // blocked site data: the scheme of index.html stays until the settings are read
  }
}

/**
 * The colour scheme (design 009 E1/E2): the setting `appearance.theme` becomes
 * `html[data-theme]` – the tokens in `styles.css` do the rest – and the title bar of the
 * desktop window follows.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly settings = inject(SettingsStore);
  private readonly api = inject(SettingsApi);
  private readonly doc = inject(DOCUMENT);
  private readonly store = inject(DEVICE_STORE);
  private readonly injector = inject(Injector);
  private started = false;

  readonly theme = computed<Theme>(() => this.settings.values()['appearance.theme']);

  /** Call once at start. */
  start(): void {
    if (this.started) return;
    this.started = true;
    effect(
      () => {
        const theme = this.theme();
        // before the settings are read the hint of the last session stands
        if (!this.settings.loaded()) return;
        untracked(() => this.apply(theme));
      },
      { injector: this.injector },
    );
  }

  private apply(theme: Theme): void {
    this.doc.documentElement.dataset['theme'] = theme;
    try {
      this.store?.setItem(THEME_HINT_KEY, theme);
    } catch {
      // only a convenience
    }
    void this.api.setWindowTheme(windowThemeOf(theme)).catch(() => undefined);
  }
}
