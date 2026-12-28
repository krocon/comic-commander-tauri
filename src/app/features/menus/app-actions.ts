import { inject, Injectable } from '@angular/core';
import { MAX_CATEGORY_ACTIONS } from '../../core/actions/action-catalog';
import { ActionService } from '../../core/actions/action.service';
import { MenuApi } from '../../core/menu/menu-api';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { DuplicatesStore } from '../duplicates/duplicates.store';
import { FilingSource } from '../../core/filing/filing.models';
import { FilingStore } from '../filing/filing.store';
import { ReaderService } from '../reader/reader.service';

/**
 * The app-wide actions (design 008): palette, dialogs, categories 1…n, about, quit. Registered
 * once by the root component (and by tests).
 */
@Injectable({ providedIn: 'root' })
export class AppActions {
  private readonly actions = inject(ActionService);
  private readonly dialogs = inject(DialogService);
  private readonly categories = inject(CategoriesStore);
  private readonly reader = inject(ReaderService);
  private readonly menu = inject(MenuApi);
  private readonly duplicates = inject(DuplicatesStore);
  private readonly filing = inject(FilingStore);
  private done = false;

  register(): void {
    if (this.done) return;
    this.done = true;
    const c = this.categories;
    const dialogs = this.dialogs;
    // not while reading: the reader covers the grid
    const idle = () => this.reader.session() === null;
    this.actions.registerAll({
      'app.palette': { run: () => dialogs.show('palette') },
      'app.manageCategories': { run: () => c.openManage(), enabled: idle },
      'app.importConfig': { run: () => void c.startImport(), enabled: idle },
      'app.generateThumbs': { run: () => dialogs.show('thumbs'), enabled: idle },
      'app.settings': { run: () => dialogs.show('settings') },
      // duplicates of the shown category (design 010)
      'app.findDuplicates': {
        run: () => dialogs.show('duplicates'),
        enabled: () => idle() && c.active() !== null && !this.duplicates.viewOpen(),
      },
      'app.showDuplicates': {
        run: () => this.duplicates.viewOpen.set(true),
        enabled: () =>
          idle() && this.duplicates.hasResult() && this.duplicates.summary().groups > 0,
        checked: () => this.duplicates.viewOpen(),
      },
      'app.about': { run: () => dialogs.show('about') },
    });
    // a server with an import folder (design 021)
    if (this.actions.host === 'web') {
      const file = (source: FilingSource) => ({
        run: () => this.openFiling(source),
        enabled: () => idle() && c.active() !== null && this.filing.available(),
      });
      this.actions.registerAll({
        'app.importBooks': file('imports'),
        'app.groupBooks': file('loose'),
        'app.regroupBooks': file('regroup'),
        'app.removeEmptyFolders': file('empty'),
      });
    }
    // desktop-only actions: OS file associations and closing the window (design 016 E7)
    if (this.actions.host === 'desktop') {
      this.actions.register('app.defaultApp', {
        run: () => dialogs.show('settings', { settingsAnchor: 'default-app' }),
      });
      this.actions.register('app.quit', {
        run: () => void this.menu.quit().catch(() => undefined),
      });
    }
    for (let n = 1; n <= MAX_CATEGORY_ACTIONS; n++) {
      this.actions.register(`app.category.${n}`, {
        run: () => {
          const cat = c.categories()[n - 1];
          if (cat) void c.select(cat.id);
        },
        enabled: () => idle() && c.categories().length >= n,
        checked: () => c.categories()[n - 1]?.id === c.config().activeId,
      });
    }
  }

  /** Looks at once: that changes nothing, and the dialog shows what it found. */
  private openFiling(source: FilingSource): void {
    this.dialogs.show('filing');
    void this.filing.open(source);
  }
}
