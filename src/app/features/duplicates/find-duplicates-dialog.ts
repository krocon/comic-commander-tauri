import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { describeFsError } from '../../core/errors/fs-error';
import { BookFormat } from '../../core/scan/scan.models';
import { SettingsStore } from '../../core/settings/settings.store';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { CategoriesStore } from '../categories/categories.store';
import { formatDuration } from '../jobs/job-time';
import { DupRule } from './dup-rules';
import { DUPLICATES_TEXTS } from './duplicates-texts';
import { DuplicatesStore } from './duplicates.store';

/** The three steps the dialog offers for „how alike“ (bits of 64 that may differ). */
const THRESHOLDS = [
  ['strict', 4],
  ['normal', 8],
  ['loose', 12],
] as const;

/**
 * „Find duplicates“ (design 010 E4/E8): what to look for, which copy stays (the rules, in their
 * order), start; while the search runs its progress with pause and cancel; then the way to the
 * result. Closing the dialog does not stop the search.
 */
@Component({
  selector: 'app-find-duplicates-dialog',
  imports: [Modal, NgTemplateOutlet],
  templateUrl: './find-duplicates-dialog.html',
  styleUrl: './find-duplicates-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FindDuplicatesDialog {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly dup = inject(DuplicatesStore);
  protected readonly settings = inject(SettingsStore);
  private readonly categories = inject(CategoriesStore);
  private readonly dialogs = inject(DialogService);
  protected readonly t = DUPLICATES_TEXTS;
  protected readonly thresholds = THRESHOLDS;
  protected readonly nameStyles = ['underscores', 'spaces'] as const;
  protected readonly duration = formatDuration;

  protected readonly category = computed(() => this.categories.active());
  protected readonly errorText = computed(() => {
    const e = this.dup.error();
    return e ? describeFsError(e) : '';
  });
  /** The open folder or series (design 018 E8) – as it was when the dialog opened. */
  protected readonly part = this.dup.part();
  protected readonly bookCount = this.dup.bookCount();
  /** Who opened a series means the series: a search of everything takes hours. */
  protected readonly onlyPart = signal(this.part !== null);
  /** The step that is nearest to the stored threshold. */
  protected readonly thresholdStep = computed(() => {
    const value = this.dup.options().threshold;
    return [...THRESHOLDS].sort((a, b) => Math.abs(a[1] - value) - Math.abs(b[1] - value))[0][0];
  });
  protected readonly resultText = computed(() => {
    if (this.dup.phase() !== 'done') return '';
    const s = this.dup.summary();
    return s.groups === 0 ? this.t.none : this.t.found(s.groups, s.books);
  });

  constructor() {
    this.dup.seen();
    void this.dup.reconnect();
    // the search is over: Enter goes on to the result
    let was = false;
    effect(() => {
      const running = this.dup.running();
      if (was && !running) {
        afterNextRender(
          () => this.host.nativeElement.querySelector<HTMLElement>('[data-autofocus]')?.focus(),
          { injector: this.injector },
        );
      }
      was = running;
    });
  }

  protected setStage(
    key: 'duplicates.similar' | 'duplicates.scan' | 'duplicates.name',
    event: Event,
  ): void {
    this.settings.set(key, (event.target as HTMLInputElement).checked);
  }

  protected setMark(key: 'duplicates.markSimilar' | 'duplicates.markScan', event: Event): void {
    this.settings.set(key, (event.target as HTMLInputElement).checked);
    if (this.dup.phase() === 'done') this.dup.applyRules();
  }

  protected setNameStyle(event: Event): void {
    const style = (event.target as HTMLSelectElement).value;
    this.settings.set('duplicates.nameStyle', style === 'spaces' ? 'spaces' : 'underscores');
  }

  protected setThreshold(event: Event): void {
    const step = THRESHOLDS.find((t) => t[0] === (event.target as HTMLSelectElement).value);
    if (step) this.settings.set('duplicates.threshold', step[1]);
  }

  protected toggleRule(index: number, event: Event): void {
    const on = (event.target as HTMLInputElement).checked;
    this.dup.setRules(this.dup.rules().map((r, i) => (i === index ? { ...r, on } : r)));
  }

  protected moveRule(index: number, delta: -1 | 1): void {
    const rules: DupRule[] = [...this.dup.rules()];
    const to = index + delta;
    if (to < 0 || to >= rules.length) return;
    [rules[index], rules[to]] = [rules[to], rules[index]];
    this.dup.setRules(rules);
  }

  protected preferFormat(index: number): void {
    const order: BookFormat[] = [...this.dup.formatOrder()];
    if (index <= 0) return;
    [order[index], order[index - 1]] = [order[index - 1], order[index]];
    this.dup.setFormatOrder(order);
  }

  protected start(): void {
    void this.dup.start(this.part !== null && this.onlyPart());
  }

  protected togglePause(): void {
    void this.dup.setPaused(!this.dup.paused());
  }

  protected cancel(): void {
    void this.dup.cancel();
  }

  protected show(): void {
    this.dialogs.close({ restoreFocus: false });
    this.dup.viewOpen.set(true);
  }

  protected close(): void {
    this.dialogs.close();
  }
}
