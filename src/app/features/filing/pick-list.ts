import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { searchKey } from '../grid/filter-logic';
import { FILING_TEXTS } from './filing-texts';

const PAGE = 100;

/** A folder or book, and where it goes. */
export interface PickEntry {
  id: string;
  from: string;
  to?: string;
  note?: string;
  /** What its box says to a screen reader; missing: the row itself. */
  label?: string;
  /** It cannot be chosen. */
  fixed?: boolean;
}

/**
 * A long list to choose from (design 022, 023), a part of the filing dialog: a filter, shown in
 * parts, and a box for all the filter leaves. Without `checked` it is only read.
 */
@Component({
  selector: 'app-pick-list',
  templateUrl: './pick-list.html',
  styleUrl: './pick-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PickList {
  readonly entries = input.required<readonly PickEntry[]>();
  readonly checked = input<ReadonlySet<string> | null>(null);
  readonly filterLabel = input(FILING_TEXTS.filterFolders);
  readonly toggled = output<{ ids: string[]; on: boolean }>();

  protected readonly t = FILING_TEXTS;
  protected readonly filter = signal('');
  private readonly limit = signal(PAGE);
  private readonly matching = computed(() => {
    const key = searchKey(this.filter().trim());
    return key
      ? this.entries().filter((e) => searchKey(`${e.from}\n${e.to ?? ''}`).includes(key))
      : this.entries();
  });
  protected readonly shown = computed(() => this.matching().slice(0, this.limit()));
  protected readonly more = computed(() => this.matching().length - this.shown().length);

  /** What the box „all“ is about: what the filter leaves and can be chosen. */
  private readonly free = computed(() => this.matching().filter((e) => !e.fixed));
  private readonly count = computed(
    () => this.free().filter((e) => this.checked()?.has(e.id)).length,
  );
  protected readonly all = computed(() => this.count() > 0 && this.count() === this.free().length);
  protected readonly some = computed(() => this.count() > 0 && !this.all());

  protected onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
    this.limit.set(PAGE);
  }

  protected onAll(): void {
    this.toggled.emit({ ids: this.free().map((e) => e.id), on: !this.all() });
  }

  protected onOne(entry: PickEntry, event: Event): void {
    this.toggled.emit({ ids: [entry.id], on: (event.target as HTMLInputElement).checked });
  }

  protected showMore(): void {
    this.limit.update((n) => n + 5 * PAGE);
  }
}
