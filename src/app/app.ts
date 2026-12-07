import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { CategoriesDialog } from './features/categories/categories-dialog';
import { CategoriesStore } from './features/categories/categories.store';
import { ImportDialog } from './features/categories/import-dialog';
import { CategoryView } from './features/category/category-view';
import { GenerateThumbsDialog } from './features/jobs/generate-thumbs-dialog';
import { AboutDialog } from './features/menus/about-dialog';
import { SettingsDialog } from './features/settings/settings-dialog';
import { CommandPalette } from './features/menus/command-palette';
import { MenuBar } from './features/menus/menu-bar';
import { MenuService } from './features/menus/menu.service';
import { ActionService } from './core/actions/action.service';
import { BackendStatus } from './core/backend/backend-status';
import { ThumbsJobStore } from './features/jobs/thumbs-job.store';
import { KeyboardDispatcher } from './core/actions/keyboard-dispatcher';
import { DEVICE_STORE } from './core/settings/device-store';
import { SettingsStore } from './core/settings/settings.store';
import { migrateReaderSettings } from './features/reader/reader-settings';
import { ThemeService } from './core/theme/theme.service';
import { AppActions } from './features/menus/app-actions';
import { DOCUMENT } from '@angular/common';
import { Reader } from './features/reader/reader';
import { OpenedFiles } from './features/reader/opened-files';
import { ReaderService } from './features/reader/reader.service';
import { DialogService } from './shared/dialog/dialog.service';

/** App actions that stay while the reader is open. */
const WHILE_READING = new Set(['app.palette', 'app.about', 'app.settings', 'app.quit']);

@Component({
  selector: 'app-root',
  imports: [
    CategoryView,
    CategoriesDialog,
    ImportDialog,
    GenerateThumbsDialog,
    CommandPalette,
    AboutDialog,
    SettingsDialog,
    MenuBar,
    Reader,
  ],
  template: `
    @if (htmlMenu) {
      <app-menu-bar [inert]="reader.session() !== null" />
    }
    <!-- the reader lies over the mounted category view (design 005 E6) -->
    <app-category-view class="shell" [inert]="reader.session() !== null" />
    @if (reader.session()) {
      <app-reader />
    }
    @switch (dialogs.open()) {
      @case ('categories') {
        <app-categories-dialog />
      }
      @case ('import') {
        <app-import-dialog />
      }
      @case ('thumbs') {
        <app-generate-thumbs-dialog />
      }
      @case ('palette') {
        <app-command-palette />
      }
      @case ('about') {
        <app-about-dialog />
      }
      @case ('settings') {
        <app-settings-dialog />
      }
    }
  `,
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly dialogs = inject(DialogService);
  protected readonly reader = inject(ReaderService);

  private readonly actions = inject(ActionService);
  private readonly categories = inject(CategoriesStore);
  /** macOS desktop: native menu bar (design 008 E8); elsewhere and in a browser the HTML one. */
  protected readonly htmlMenu = inject(MenuService).htmlBar;

  constructor() {
    // language, colours and the defaults of grid and reader (design 009) – the views read them
    const settings = inject(SettingsStore);
    const device = inject(DEVICE_STORE);
    void settings.init().then(() => migrateReaderSettings(device, settings));
    inject(ThemeService).start();
    void this.categories.load();
    void this.reader.loadPositions();
    // the one keyboard listener (design 008): a dialog owns the keys, else reader / grid / app
    const dispatcher = inject(KeyboardDispatcher);
    dispatcher.setContextProvider((target) => {
      if (this.dialogs.open() !== null) return null;
      if (this.reader.session() !== null) return ['reader', 'global'];
      return target?.closest('app-cover-grid') ? ['grid', 'global'] : ['global'];
    });
    dispatcher.attach(inject(DOCUMENT));
    // while reading only the reader and the app itself (review 008 #5, #6) – keys, menus, palette
    this.actions.setGate((def) =>
      this.reader.session() !== null
        ? def.context === 'reader' || WHILE_READING.has(def.id)
        : def.context !== 'reader',
    );
    inject(AppActions).register();
    void this.actions.loadOverrides();
    inject(MenuService).start();
    // in a browser (design 016 E11): a job started before this page was loaded, and the server
    // itself, which may be started again while the page stays open
    void inject(ThumbsJobStore).attach();
    // comics the system handed over („Open with“, design 012 E1) go straight to the reader
    inject(OpenedFiles).start(inject(DestroyRef));
    inject(BackendStatus).start(inject(DestroyRef));
  }
}
