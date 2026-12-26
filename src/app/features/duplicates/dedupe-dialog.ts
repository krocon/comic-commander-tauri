import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { describeFsError } from '../../core/errors/fs-error';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { DUPLICATES_TEXTS } from './duplicates-texts';
import { DuplicatesStore } from './duplicates.store';

interface Line {
  keep: string;
  remove: string[];
}

/**
 * The question before copies go to the trash (design 010 E9): per group the book that stays and
 * the copies that go, the totals, one button that says what it does. Then the progress and what
 * happened – copies that were left are listed with the reason. Rust checks every copy again;
 * this dialog only shows.
 */
@Component({
  selector: 'app-dedupe-dialog',
  imports: [Modal],
  template: `
    <app-modal
      [heading]="t.dedupeTitle"
      width="40rem"
      dialogRole="alertdialog"
      describedBy="cc-dedupe-intro"
      (closed)="close()"
    >
      @switch (dup.dedupePhase()) {
        @case ('idle') {
          <p id="cc-dedupe-intro">
            {{ t.dedupeIntro(total().books, lines().length, total().bytes) }}
          </p>
          <ul class="groups">
            @for (l of lines(); track $index) {
              <li>
                <span class="keep">{{ l.keep }} – {{ t.dedupeKeep }}</span>
                @for (r of l.remove; track $index) {
                  <span class="remove">{{ r }} – {{ t.dedupeRemove }}</span>
                }
              </li>
            }
          </ul>
          @if (dup.summary().undecided; as n) {
            <p class="muted">{{ t.dedupeSkippedGroups(n) }}</p>
          }
          @if (dup.cancelled()) {
            <p>{{ t.dedupePartial }}</p>
          }
          <div class="footer">
            <button type="button" class="btn" data-autofocus (click)="close()">
              {{ t.cancel }}
            </button>
            <button type="button" class="btn primary" (click)="confirm()">
              {{ t.dedupeConfirm(total().books) }}
            </button>
          </div>
        }
        @case ('running') {
          @let p = dup.dedupeProgress();
          <p id="cc-dedupe-intro" role="status">
            {{ t.dedupeRunning(p?.done ?? 0, p?.total ?? 0) }}
          </p>
          <progress
            [attr.aria-label]="t.progressLabel"
            [max]="p?.total ?? 1"
            [value]="p?.done ?? 0"
          ></progress>
          <div class="footer">
            <button type="button" class="btn" data-autofocus (click)="dup.cancelDedupe()">
              {{ t.cancel }}
            </button>
          </div>
        }
        @default {
          <div id="cc-dedupe-intro" role="status">
            @if (dup.dedupeError(); as e) {
              <p class="error">{{ describe(e) }}</p>
            }
            @if (dup.dedupeResult(); as r) {
              <p>{{ t.dedupeDone(r.removed, dup.dedupeProgress()?.bytesFreed ?? 0) }}</p>
              @if (r.cancelled) {
                <p>{{ t.dedupeCancelled }}</p>
              }
              @if (r.skipped.length) {
                <p>{{ t.dedupeSkipped(r.skipped.length) }}</p>
                <ul class="skipped">
                  @for (s of r.skipped; track s.bookId) {
                    <li>{{ name(s.bookId) }} – {{ describe({ code: s.code, message: '' }) }}</li>
                  }
                </ul>
              }
            }
          </div>
          <div class="footer">
            <button type="button" class="btn primary" data-autofocus (click)="close()">
              {{ t.close }}
            </button>
          </div>
        }
      }
    </app-modal>
  `,
  styles: `
    p {
      margin: 0;
    }
    .groups,
    .skipped {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-height: 16rem;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }
    .groups li {
      display: flex;
      flex-direction: column;
      padding: var(--space-1) var(--space-2);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      overflow-wrap: anywhere;
    }
    .remove,
    .error {
      color: var(--color-error);
    }
    .muted {
      color: var(--color-text-muted);
    }
    progress {
      width: 100%;
      accent-color: var(--color-accent);
    }
    .footer {
      display: flex;
      gap: var(--space-2);
      justify-content: flex-end;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DedupeDialog {
  protected readonly dup = inject(DuplicatesStore);
  private readonly dialogs = inject(DialogService);
  protected readonly t = DUPLICATES_TEXTS;
  protected readonly describe = describeFsError;

  /** What will be sent, as text: taken once, when the dialog opens. */
  private readonly plan = this.dup.dedupeGroups();
  protected readonly lines = computed<Line[]>(() =>
    this.plan.map((g) => ({
      keep: this.name(g.keep.bookId),
      remove: g.remove.map((r) => this.name(r.bookId)),
    })),
  );
  protected readonly total = computed(() => ({
    books: this.plan.reduce((n, g) => n + g.remove.length, 0),
    bytes: this.plan.reduce((n, g) => n + g.remove.reduce((s, r) => s + r.size, 0), 0),
  }));

  /** `relPath` – tells two files of the same name apart. */
  protected name(bookId: string): string {
    return this.dup.bookById(bookId)?.relPath ?? bookId;
  }

  protected confirm(): void {
    void this.dup.startDedupe(this.plan);
  }

  protected close(): void {
    // a running job goes on; its result is shown when the dialog is opened again
    this.dup.dismissDedupe();
    this.dialogs.close();
  }
}
