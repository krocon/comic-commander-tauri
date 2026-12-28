import { Injectable, signal } from '@angular/core';

/** The modal dialogs of the app (one at a time). */
export type DialogKind =
  | 'categories'
  | 'import'
  | 'thumbs'
  | 'palette'
  | 'about'
  | 'settings'
  | 'duplicates'
  | 'dedupe'
  | 'dedupeScript'
  | 'filing';

export type SettingsAnchor = 'default-app';

/**
 * Which modal dialog is open. Remembers the focused element on `show` and gives the focus back
 * on `close` (as in files-and-folders `dialog.service.ts`).
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  readonly open = signal<DialogKind | null>(null);
  /** Optional target inside the settings dialog (e.g. from the „Default app“ menu item). */
  readonly settingsAnchor = signal<SettingsAnchor | null>(null);
  private returnFocus: HTMLElement | null = null;

  show(kind: DialogKind, options?: { settingsAnchor?: SettingsAnchor }): void {
    if (this.open() === null) {
      const active = typeof document !== 'undefined' ? document.activeElement : null;
      this.returnFocus = active instanceof HTMLElement ? active : null;
    }
    this.settingsAnchor.set(kind === 'settings' ? (options?.settingsAnchor ?? null) : null);
    this.open.set(kind);
  }

  close(options?: { restoreFocus?: boolean }): void {
    this.open.set(null);
    this.settingsAnchor.set(null);
    const target = options?.restoreFocus === false ? null : this.returnFocus;
    this.returnFocus = null;
    if (target?.isConnected) {
      setTimeout(() => target.focus());
    }
  }
}
