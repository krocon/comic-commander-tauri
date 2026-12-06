import { computed, effect, inject, Injectable, Injector, signal, untracked } from '@angular/core';
import { ActionService } from '../../core/actions/action.service';
import { MenuApi } from '../../core/menu/menu-api';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { buildMenuModel, resolveMenu, ResolvedMenu, toSpec, menuChord } from './menu-model';

/** Pause before the native menu is rebuilt after a change (states, categories). */
const NATIVE_DEBOUNCE_MS = 150;

/**
 * The menus of the app (design 008 E8): one resolved model from the catalog, the registered
 * actions and the categories. In the desktop app on macOS it becomes the native menu bar
 * (rebuilt when a state changes) and its clicks come back as actions; elsewhere – and in a
 * browser on every OS (design 016 E7) – the HTML menu bar draws it.
 */
@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly actions = inject(ActionService);
  private readonly api = inject(MenuApi);
  private readonly categories = inject(CategoriesStore);
  private readonly dialogs = inject(DialogService);
  private readonly injector = inject(Injector);
  /** Bumped after every native click: muda toggles a check item itself (review 008 #2). */
  private readonly clicks = signal(0);
  private started = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly menus = computed<ResolvedMenu[]>(() => {
    const os = this.actions.os;
    const model = buildMenuModel(
      os,
      this.categories.categories().map((c) => ({ id: c.id, title: c.title })),
      this.actions.host,
    );
    return resolveMenu(
      model,
      {
        label: (id) => this.actions.def(id)?.label ?? id,
        enabled: (id) => this.actions.enabled(id),
        checked: (id) => this.actions.checked(id),
        chord: (id) => menuChord(this.actions.chords(id)),
      },
      os,
    );
  });

  /** The HTML menu bar draws the menus (not the system). */
  readonly htmlBar = this.actions.os !== 'mac' || this.actions.host === 'web';

  /** Native menu (macOS desktop) and its clicks; call once at start. */
  start(): void {
    if (this.started) return;
    this.started = true;
    if (this.htmlBar) return;
    void this.api.onAction((id) => {
      this.clicks.update((n) => n + 1);
      // a dialog owns the app (E4) – native shortcuts and clicks wait, quitting does not
      if (this.dialogs.open() !== null && id !== 'app.quit') return;
      this.actions.run(id);
    });
    effect(
      () => {
        this.clicks();
        const spec = toSpec(this.menus());
        untracked(() => {
          clearTimeout(this.timer);
          this.timer = setTimeout(
            () => void this.api.setAppMenu(spec).catch((e) => console.warn('menu', e)),
            NATIVE_DEBOUNCE_MS,
          );
        });
      },
      { injector: this.injector },
    );
  }
}
