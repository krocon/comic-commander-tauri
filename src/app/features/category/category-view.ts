import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { describeFsError } from '../../core/errors/fs-error';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { DUPLICATES_TEXTS } from '../duplicates/duplicates-texts';
import { DuplicatesStore } from '../duplicates/duplicates.store';
import { FILING_TEXTS } from '../filing/filing-texts';
import { FilingStore } from '../filing/filing.store';
import { CoverGrid, GRID_TOP, MENUBAR_HEIGHT } from '../grid/cover-grid';
import { MenuService } from '../menus/menu.service';
import { GRID_TEXTS } from '../grid/grid-texts';
import { GridStore } from '../grid/grid.store';
import { VIEW_MODES, ViewMode } from '../grid/grouping';
import { Look, LOOKS } from '../grid/view-state';
import { SORT_MODES, SortMode } from './book-order';
import { CategoryMenu } from './category-menu';
import { CategoryStore } from './category.store';
import { ActionService } from '../../core/actions/action.service';
import { SettingsStore } from '../../core/settings/settings.store';
import { BackendStatus } from '../../core/backend/backend-status';
import { ReaderService } from '../reader/reader.service';
import { ThumbsJobStore } from '../jobs/thumbs-job.store';
import { roughMinutes } from '../jobs/job-time';
import { JOBS_TEXTS } from '../jobs/jobs-texts';
import { CATEGORY_TEXTS } from './category-texts';

/**
 * The active category (design 002, 004): the cover grid with a floating toolbar (category
 * menu, filter, thumb size, order, scan again, to the top / bottom), status and notes; the
 * first-start screen. Scans again whenever the active category, its folder or its file types
 * change. Keys: `Mod+R` scan again, `Mod+1…9` choose a category, `Mod+F` filter,
 * `Mod +/−` cover size; the grid keys are in `CoverGrid`.
 */
@Component({
  selector: 'app-category-view',
  imports: [CategoryMenu, CoverGrid],
  templateUrl: './category-view.html',
  styleUrl: './category-view.css',
  providers: [CategoryStore, GridStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--grid-top.px]': 'gridTop', '[style.--menu-inset.px]': 'menuInset' },
})
export class CategoryView {
  protected readonly categories = inject(CategoriesStore);
  protected readonly store = inject(CategoryStore);
  protected readonly grid = inject(GridStore);
  private readonly dialogs = inject(DialogService);
  private readonly actions = inject(ActionService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly job = inject(ThumbsJobStore);
  /** In a browser: tells when the server was started again (design 016 E11). */
  protected readonly backend = inject(BackendStatus);
  protected readonly settings = inject(SettingsStore);
  protected readonly dup = inject(DuplicatesStore);
  protected readonly dt = DUPLICATES_TEXTS;
  protected readonly filing = inject(FilingStore);
  protected readonly ft = FILING_TEXTS;
  private readonly reader = inject(ReaderService);
  /** The scan (category + time) the automatic thumbnails ran for – once per scan. */
  private autoThumbsFor: string | null = null;
  protected readonly jt = JOBS_TEXTS;
  protected readonly t = CATEGORY_TEXTS;
  protected readonly g = GRID_TEXTS;
  /** The HTML menu bar lies over this view, on the background of the toolbar. */
  protected readonly menuInset = inject(MenuService).htmlBar ? MENUBAR_HEIGHT : 0;
  protected readonly gridTop = this.menuInset + GRID_TOP;
  protected readonly sortModes = SORT_MODES;
  protected readonly viewModes = VIEW_MODES;
  protected readonly looks = LOOKS;
  protected readonly lookIcons: Record<Look, string> = { grid: 'th', shelf: 'book' };
  protected readonly viewIcons: Record<ViewMode, string> = {
    flat: 'th',
    series: 'clone',
    folders: 'folder-o',
  };
  private readonly coverGrid = viewChild(CoverGrid);
  private readonly filterInput = viewChild<ElementRef<HTMLInputElement>>('filterInput');

  /** Ticks every 30 s for „updated 3 min ago“. */
  private readonly now = signal(Date.now());

  /** What is scanned: a change starts a new scan (design 002). */
  private readonly scanKey = computed(() => {
    if (!this.categories.loaded()) return null;
    const c = this.categories.active();
    return c ? [c.id, c.baseDir, ...c.bookExtensions].join('\u0000') : '';
  });

  /** The grid is there as soon as there are books. */
  protected readonly showGrid = computed(() => this.store.books().length > 0);

  protected readonly status = computed(() => {
    const s = this.store;
    const t = this.t;
    switch (s.phase()) {
      case 'idle':
        return '';
      case 'scanning': {
        if (s.fromCache() && s.scannedAt() !== null) {
          return `${t.books(s.books().length)} · ${t.updated(s.scannedAt()!, this.now())} · ${t.refreshing}`;
        }
        const p = s.progress();
        return t.scanning(p?.books ?? s.books().length, p?.dirs ?? 0);
      }
      case 'done': {
        const parts = [t.books(s.books().length)];
        const m = s.metaProgress();
        if (m) parts.push(t.readingInfo(m.done, m.total));
        if (s.scannedAt() !== null) parts.push(t.updated(s.scannedAt()!, this.now()));
        const st = s.stats();
        if (st?.unreadableDirs) parts.push(t.unreadableDirs(st.unreadableDirs));
        if (st?.skippedDirLinks) parts.push(t.skippedDirLinks(st.skippedDirLinks));
        return parts.join(' · ');
      }
      case 'cancelled':
        return t.cancelled(s.books().length);
      case 'failed': {
        if (s.cacheKept() && s.scannedAt() !== null) return t.unreachable(s.scannedAt()!);
        const e = s.error();
        return e ? describeFsError(e) : '';
      }
    }
  });
  /** Tooltip of the status: what the ComicInfo pass does and how long it still takes. */
  protected readonly statusHint = computed(() => {
    if (!this.store.metaProgress()) return null;
    const left = this.store.metaLeft();
    return this.t.infoHint(left === null ? null : this.dt.about(roughMinutes(left)));
  });
  protected readonly warn = computed(() => this.store.phase() === 'failed');

  protected readonly categoriesError = computed(() => {
    const e = this.categories.error();
    return e ? describeFsError(e) : '';
  });

  constructor() {
    effect(() => {
      const key = this.scanKey();
      if (key === null) return;
      untracked(() => void this.store.open(this.categories.active()?.id ?? null));
    });
    this.registerActions();
    const timer = setInterval(() => this.now.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    // duplicates (design 010): the search reads the books of the shown category from here, and
    // what it moved to the trash leaves the list at once – then the scan confirms it (E10)
    this.dup.setBookSource(() => {
      const id = this.categories.active()?.id;
      if (!id) return null;
      const complete =
        this.store.categoryId() === id && this.store.phase() === 'done' && !this.store.fromCache();
      return { categoryId: id, books: this.store.books(), part: this.grid.openPart(), complete };
    });
    inject(DestroyRef).onDestroy(() => this.dup.setBookSource(() => null));
    effect(() => {
      const removed = this.dup.removed();
      untracked(() => {
        if (!removed || removed.categoryId !== this.categories.active()?.id) return;
        this.dup.removed.set(null);
        this.store.removeBooks(removed.ids);
        if (!this.store.scanning()) void this.store.rescan();
      });
    });
    // books were filed (design 021): they have other paths now, and their positions went along –
    // a scan that runs already may have passed them, so it is awaited
    effect(() => {
      const changed = this.filing.changed();
      const scanning = this.store.scanning();
      untracked(() => {
        if (!changed || scanning) return;
        this.filing.changed.set(null);
        void this.reader.loadPositions();
        if (changed.categoryId === this.categories.active()?.id) void this.store.rescan();
      });
    });
    // a search that ended while no page was open: its result waits on the server
    effect(() => {
      const id = this.categories.active()?.id ?? null;
      const listed = this.store.phase() === 'done' && !this.store.fromCache();
      if (id !== null && listed && this.store.categoryId() === id) {
        untracked(() => void this.dup.takeKept());
      }
    });
    // setting `thumbs.auto` (design 007 E2 → 009): after a finished scan the missing covers of
    // that category are made in the background – quietly, the toolbar shows the progress
    effect(() => {
      const done = this.store.phase() === 'done' && !this.store.fromCache();
      const id = this.categories.active()?.id ?? null;
      const at = this.store.scannedAt();
      const auto = this.settings.values()['thumbs.auto'];
      untracked(() => {
        if (!done || !id || !auto) return;
        const scan = `${id}@${at}`;
        if (this.autoThumbsFor === scan || this.job.running()) return;
        this.autoThumbsFor = scan;
        void this.job.start([id]);
      });
    });
  }

  protected openDuplicates(): void {
    this.dialogs.show('duplicates');
  }

  protected openSettings(): void {
    this.dialogs.show('settings');
  }

  protected onFilterInput(event: Event): void {
    this.grid.setFilter((event.target as HTMLInputElement).value);
  }

  protected onFilterKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.grid.applyFilterNow();
      this.coverGrid()?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (this.grid.filterText()) this.grid.applyFilterNow('');
      else this.coverGrid()?.focus();
    }
  }

  protected clearFilter(): void {
    this.grid.applyFilterNow('');
    this.filterInput()?.nativeElement.focus();
  }

  /** A key typed in the grid goes to the end of the filter (design 004 E3). */
  protected onTyped(char: string): void {
    const input = this.filterInput()?.nativeElement;
    this.grid.setFilter(this.grid.filterText() + char);
    if (input) {
      input.focus();
      // after Angular wrote the value
      setTimeout(() => input.setSelectionRange(input.value.length, input.value.length));
    }
  }

  /** Esc in the grid: the filter first, then one level up (design 011). */
  protected onGridEscape(): void {
    if (this.grid.filterText()) this.grid.applyFilterNow('');
    else this.grid.up();
  }

  /** The view group (radio group, APG): arrows move and choose. */
  protected onViewKey(event: KeyboardEvent, current: ViewMode): void {
    const i = VIEW_MODES.indexOf(current);
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const next = VIEW_MODES[(i + step + VIEW_MODES.length) % VIEW_MODES.length];
    this.grid.setView(next);
    const host = (event.currentTarget as HTMLElement).parentElement;
    host?.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus();
  }

  /** The look group (radio group, APG, design 015): arrows move and choose. */
  protected onLookKey(event: KeyboardEvent, current: Look): void {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const i = LOOKS.indexOf(current);
    const next = LOOKS[(i + step + LOOKS.length) % LOOKS.length];
    this.grid.setLook(next);
    const host = (event.currentTarget as HTMLElement).parentElement;
    host?.querySelector<HTMLElement>(`[data-look="${next}"]`)?.focus();
  }

  protected goTo(level: string | null): void {
    this.grid.goTo(level);
    this.coverGrid()?.focus();
  }

  protected onSizeChange(event: Event): void {
    this.grid.setDim(Number((event.target as HTMLSelectElement).value));
  }

  protected onSortChange(event: Event): void {
    this.grid.setSort((event.target as HTMLSelectElement).value as SortMode);
  }

  protected toTop(): void {
    this.coverGrid()?.scrollToStart();
  }

  protected toBottom(): void {
    this.coverGrid()?.scrollToEnd();
  }

  protected openThumbs(): void {
    this.dialogs.show('thumbs');
  }

  /** Looks at the import folder at once: that changes nothing (design 021 E7). */
  protected openImport(): void {
    this.openFiling();
    void this.filing.open('imports');
  }

  protected openFiling(): void {
    this.dialogs.show('filing');
  }

  protected rescan(): void {
    if (this.categories.active() && !this.store.scanning()) void this.store.rescan();
  }

  /** The view's actions (design 008): scan, filter, size, order, top/bottom. */
  private registerActions(): void {
    const grid = () => this.showGrid();
    const sort = (m: SortMode) => ({
      run: () => this.grid.setSort(m),
      enabled: grid,
      checked: () => this.grid.sort() === m,
    });
    const view = (m: ViewMode) => ({
      run: () => this.grid.setView(m),
      enabled: grid,
      checked: () => this.grid.view() === m,
    });
    const look = (l: Look) => ({
      run: () => this.grid.setLook(l),
      enabled: grid,
      checked: () => this.grid.look() === l,
    });
    this.actions.registerAll(
      {
        'view.look.grid': look('grid'),
        'view.look.shelf': look('shelf'),
        'view.look.toggle': { run: () => this.grid.toggleLook(), enabled: grid },
        'app.rescan': {
          run: () => this.rescan(),
          enabled: () => !!this.categories.active() && !this.store.scanning(),
        },
        'view.focusFilter': {
          run: () => {
            this.filterInput()?.nativeElement.focus();
            this.filterInput()?.nativeElement.select();
          },
          enabled: grid,
        },
        'view.sizeUp': { run: () => this.grid.stepDim(1), enabled: grid },
        'view.sizeDown': { run: () => this.grid.stepDim(-1), enabled: grid },
        'view.mode.flat': view('flat'),
        'view.mode.series': view('series'),
        'view.mode.folders': view('folders'),
        'view.sort.path': sort('path'),
        'view.sort.name': sort('name'),
        'view.sort.series': sort('series'),
        'view.sort.date': sort('date'),
        'view.sort.size': sort('size'),
        'view.toTop': { run: () => this.toTop(), enabled: grid },
        'view.toBottom': { run: () => this.toBottom(), enabled: grid },
      },
      this.destroyRef,
    );
  }
}
