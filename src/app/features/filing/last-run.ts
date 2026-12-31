import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { dateTime } from '../../core/i18n/format';
import { FILING_TEXTS } from './filing-texts';
import { FilingStore } from './filing.store';

/** The last run, to be taken back – or what the plan that does so is about (022 E6, 023 E11). */
@Component({
  selector: 'app-last-run',
  template: `
    @if (undoing(); as text) {
      <p role="note">
        <span>{{ text }}</span>
        <button type="button" class="btn" (click)="store.takeBack(false)">{{ t.notBack }}</button>
      </p>
    } @else if (last(); as text) {
      <p>
        <span>{{ text }}</span>
        <button type="button" class="btn" (click)="store.takeBack()">{{ t.undo }}</button>
      </p>
    }
  `,
  styles: `
    p {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2) var(--space-3);
      margin: 0;
      padding: var(--space-2) var(--space-3);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LastRun {
  protected readonly store = inject(FilingStore);
  protected readonly t = FILING_TEXTS;

  protected readonly undoing = computed(() => {
    const plan = this.store.plan();
    if (plan?.undo) return this.t.undoingBooks;
    return plan?.regroup?.undo ? this.t.undoing : '';
  });

  protected readonly last = computed(() => {
    const plan = this.store.plan();
    if (plan?.last) return this.t.lastBooks(plan.last.books, dateTime(plan.last.startedMs));
    const last = plan?.regroup?.last;
    if (!last) return '';
    const shape = this.t.layout[last.shape];
    return this.t.lastRun(last.folders, last.area, shape, dateTime(last.startedMs));
  });
}
