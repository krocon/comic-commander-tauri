import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { actionDef } from '../../core/actions/action-catalog';
import { RegroupShape } from '../../core/filing/filing.models';
import { FILING_TEXTS } from './filing-texts';
import { FilingStore } from './filing.store';
import { PickEntry, PickList } from './pick-list';

/**
 * Series folders in another order (design 022), a part of the filing dialog: which part of the
 * library, which order, then every folder with its old and its new place. A folder can be left
 * out.
 */
@Component({
  selector: 'app-regroup-plan',
  imports: [PickList],
  templateUrl: './regroup-plan.html',
  styleUrl: './regroup-plan.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegroupPlanView {
  protected readonly store = inject(FilingStore);
  protected readonly t = FILING_TEXTS;
  protected readonly shapes: readonly RegroupShape[] = ['letters2', 'letters1', 'series'];

  private readonly all = computed(() => this.store.regroup()?.folders ?? []);
  protected readonly entries = computed<PickEntry[]>(() =>
    this.all().map((f) => ({
      id: f.id,
      from: f.from,
      to: f.to,
      note: f.taken ? this.t.takenFolder(f.books) : this.t.bookCount(f.books),
      label: this.t.moveFolder(f.from, f.to),
      fixed: f.taken,
    })),
  );

  /** The command that puts the books of one series together, named as in the menu. */
  protected groupBooks(): string {
    return actionDef('app.groupBooks')!.label.replace(/\s*…$/u, '');
  }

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

  protected onArea(event: Event): void {
    void this.store.setRegroupArea((event.target as HTMLSelectElement).value || null);
  }

  protected onShape(event: Event): void {
    const shape = (event.target as HTMLSelectElement).value;
    if (shape) void this.store.setRegroupShape(shape as RegroupShape);
  }
}
