import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RegroupFolder, RegroupShape } from '../../core/filing/filing.models';
import { dateTime } from '../../core/i18n/format';
import { searchKey } from '../grid/filter-logic';
import { FILING_TEXTS } from './filing-texts';
import { FilingStore } from './filing.store';

const PAGE = 100;

/**
 * Series folders in another order (design 022), a part of the filing dialog: which part of the
 * library, which order, then every folder with its old and its new place. A folder can be left
 * out; the last run can be taken back.
 */
@Component({
  selector: 'app-regroup-plan',
  templateUrl: './regroup-plan.html',
  styleUrl: './regroup-plan.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegroupPlanView {
  protected readonly store = inject(FilingStore);
  protected readonly t = FILING_TEXTS;
  protected readonly shapes: readonly RegroupShape[] = ['letters2', 'letters1', 'series'];

  protected readonly filter = signal('');
  private readonly limit = signal(PAGE);
  private readonly all = computed(() => this.store.regroup()?.folders ?? []);
  protected readonly matching = computed<readonly RegroupFolder[]>(() => {
    const key = searchKey(this.filter().trim());
    return key
      ? this.all().filter((f) => searchKey(`${f.from}\n${f.to}`).includes(key))
      : this.all();
  });
  protected readonly shown = computed(() => this.matching().slice(0, this.limit()));
  protected readonly more = computed(() => this.matching().length - this.shown().length);

  /** What the box „all“ is about: the folders of the filter that can move. */
  private readonly movable = computed(() => this.matching().filter((f) => !f.taken));
  private readonly checked = computed(
    () => this.movable().filter((f) => this.store.folders().has(f.id)).length,
  );
  protected readonly allChecked = computed(
    () => this.checked() > 0 && this.checked() === this.movable().length,
  );
  protected readonly someChecked = computed(() => this.checked() > 0 && !this.allChecked());

  protected readonly summary = computed(() => {
    const chosen = this.all().filter((f) => this.store.folders().has(f.id));
    return this.t.regroupSummary(
      chosen.length,
      chosen.reduce((n, f) => n + f.books, 0),
    );
  });

  protected readonly stays = computed(() => {
    const r = this.store.regroup();
    if (!r || r.undo) return [];
    return [
      r.there ? this.t.there(r.there) : '',
      r.loose ? this.t.loose(r.loose) : '',
      r.others ? this.t.others(r.others, r.otherBooks) : '',
    ].filter(Boolean);
  });

  protected readonly lastRun = computed(() => {
    const last = this.store.regroup()?.last;
    if (!last) return '';
    return this.t.lastRun(
      last.folders,
      last.area,
      this.t.layout[last.shape],
      dateTime(last.startedMs),
    );
  });

  protected onArea(event: Event): void {
    void this.store.setRegroupArea((event.target as HTMLSelectElement).value || null);
  }

  protected onShape(event: Event): void {
    const shape = (event.target as HTMLSelectElement).value;
    if (shape) void this.store.setRegroupShape(shape as RegroupShape);
  }

  protected onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
    this.limit.set(PAGE);
  }

  protected onFolder(folder: RegroupFolder, event: Event): void {
    this.store.toggleFolders([folder.id], (event.target as HTMLInputElement).checked);
  }

  protected onAll(): void {
    this.store.toggleFolders(
      this.movable().map((f) => f.id),
      !this.allChecked(),
    );
  }

  protected showMore(): void {
    this.limit.update((n) => n + 5 * PAGE);
  }
}
