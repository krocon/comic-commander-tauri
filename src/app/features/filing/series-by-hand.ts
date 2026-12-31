import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { FilingRow } from './filing-rules';
import { FILING_TEXTS } from './filing-texts';
import { FilingStore } from './filing.store';
import { PickEntry, PickList } from './pick-list';

/** = `MAX_SERIES_NAME` in Rust `jobs/filing/loose.rs`. */
const MAX_NAME = 200;

/**
 * Books whose names say no series (design 023 E8), a part of the filing dialog: choose those of
 * one series and type its name.
 */
@Component({
  selector: 'app-series-by-hand',
  imports: [PickList],
  templateUrl: './series-by-hand.html',
  styleUrl: './series-by-hand.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeriesByHand {
  readonly rows = input.required<readonly FilingRow[]>();

  private readonly store = inject(FilingStore);
  protected readonly t = FILING_TEXTS;
  protected readonly maxName = MAX_NAME;

  protected readonly entries = computed<PickEntry[]>(() => {
    const series = this.store.series();
    return this.rows().map(({ item }) => ({
      id: item.book.id,
      from: item.book.relPath,
      to: series.get(item.book.id)?.name,
    }));
  });
  /** Another plan, other books. */
  protected readonly chosen = linkedSignal<string | undefined, ReadonlySet<string>>({
    source: () => this.store.plan()?.id,
    computation: () => new Set(),
  });
  protected readonly name = signal('');
  protected readonly branch = signal(0);
  protected readonly branches = computed(() => this.store.plan()?.branches ?? []);
  /** One of the chosen lies in no part of the library. */
  protected readonly asksBranch = computed(
    () =>
      this.branches().length > 1 &&
      this.rows().some((r) => r.item.branch === null && this.chosen().has(r.item.book.id)),
  );
  protected readonly valid = computed(
    () => this.chosen().size > 0 && /[\p{L}\p{N}]/u.test(this.name()),
  );
  protected readonly given = computed(() =>
    [...this.chosen()].some((id) => this.store.series().has(id)),
  );

  protected onToggled({ ids, on }: { ids: string[]; on: boolean }): void {
    this.chosen.update((old) => {
      const next = new Set(old);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  protected onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected onBranch(event: Event): void {
    this.branch.set(Number((event.target as HTMLSelectElement).value));
  }

  protected assign(event: Event): void {
    event.preventDefault();
    if (!this.valid()) return;
    this.store.giveSeries([...this.chosen()], this.name(), this.branch());
    this.chosen.set(new Set());
    this.name.set('');
  }

  protected clear(): void {
    this.store.giveSeries([...this.chosen()], null, 0);
    this.chosen.set(new Set());
  }
}
