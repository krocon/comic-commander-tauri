import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { CategoriesDialog } from './features/categories/categories-dialog';
import { CategoriesStore } from './features/categories/categories.store';
import { ImportDialog } from './features/categories/import-dialog';
import { CategoryView } from './features/category/category-view';
import { DedupeDialog } from './features/duplicates/dedupe-dialog';
import { DedupeScriptDialog } from './features/duplicates/dedupe-script-dialog';
import { DuplicatesView } from './features/duplicates/duplicates-view';
import { DuplicatesStore } from './features/duplicates/duplicates.store';
import { FindDuplicatesDialog } from './features/duplicates/find-duplicates-dialog';
import { FilingDialog } from './features/filing/filing-dialog';
import { FilingStore } from './features/filing/filing.store';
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
const WHILE_READING = new Set([
  'app.palette',
  'app.about',
  'app.settings',
  'app.defaultApp',
  'app.quit',
]);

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
    FindDuplicatesDialog,
    DedupeDialog,
    DedupeScriptDialog,
    FilingDialog,
    DuplicatesView,
    MenuBar,
    Reader,
  ],
  template: `
    @if (htmlMenu) {
      <app-menu-bar [inert]="covered()" />
    }
    <!-- the reader lies over the mounted category view (design 005 E6), so does the result of
         the duplicate search (design 010 E8) – and the reader over that, to check a copy -->
    <app-category-view class="shell" [inert]="covered()" />
    @if (duplicates.viewOpen()) {
      <app-duplicates-view [inert]="reader.session() !== null || dialogs.open() !== null" />
    }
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
      @case ('duplicates') {
        <app-find-duplicates-dialog />
      }
      @case ('dedupe') {
        <app-dedupe-dialog />
      }
      @case ('dedupeScript') {
        <app-dedupe-script-dialog />
      }
      @case ('filing') {
        <app-filing-dialog />
      }
    }
  `,
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly dialogs = inject(DialogService);
  protected readonly reader = inject(ReaderService);
  protected readonly duplicates = inject(DuplicatesStore);
  /** Something lies over the covers: the reader or the result of the duplicate search. */
  protected readonly covered = computed(
    () => this.reader.session() !== null || this.duplicates.viewOpen(),
  );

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
      // the result of the duplicate search has its own keys, like a dialog (design 010 E8)
      if (this.duplicates.viewOpen()) return null;
      return target?.closest('app-cover-grid') ? ['grid', 'global'] : ['global'];
    });
    dispatcher.attach(inject(DOCUMENT));
    // while reading only the reader and the app itself (review 008 #5, #6) – keys, menus, palette
    this.actions.setGate((def) => {
      if (this.reader.session() !== null) {
        return def.context === 'reader' || WHILE_READING.has(def.id);
      }
      // over the result of the duplicate search only the app itself and its own way back
      if (this.duplicates.viewOpen()) {
        return WHILE_READING.has(def.id) || def.id === 'app.showDuplicates';
      }
      return def.context !== 'reader';
    });
    inject(AppActions).register();
    void this.actions.loadOverrides();
    inject(MenuService).start();
    // in a browser (design 016 E11): a job started before this page was loaded, and the server
    // itself, which may be started again while the page stays open
    void inject(ThumbsJobStore).attach();
    void this.duplicates.attach();
    void this.duplicates.attachDedupe().then((runs) => {
      if (runs && this.dialogs.open() === null) this.dialogs.show('dedupe');
    });
    void inject(FilingStore).attach();
    // comics the system handed over („Open with“, design 012 E1) go straight to the reader
    inject(OpenedFiles).start(inject(DestroyRef));
    inject(BackendStatus).start(inject(DestroyRef));
  }
}
