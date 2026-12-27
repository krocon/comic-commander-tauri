import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';

let modalSeq = 0;

/**
 * Übernommen aus files-and-folders-tauri `src/app/shared/dialog/modal.ts`.
 *
 * Modal frame: `role="dialog"` + `aria-modal`, focus trap, Escape closes, focus
 * goes to the first `[data-autofocus]` (or first focusable) element. The opener gets
 * the focus back through {@link DialogService.close}.
 */
@Component({
  selector: 'app-modal',
  template: `
    <div class="backdrop" [class.fill]="fill()" (pointerdown)="onBackdrop($event)">
      <div
        class="dialog"
        [attr.role]="dialogRole()"
        [attr.aria-describedby]="describedBy()"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        [style.width]="width()"
        [style.height]="height()"
        [style.max-height]="height() ? '90vh' : null"
      >
        <h2 class="title" [id]="titleId">{{ heading() }}</h2>
        <ng-content />
      </div>
    </div>
  `,
  styleUrl: './modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' },
})
export class Modal {
  readonly heading = input.required<string>();
  readonly width = input('34rem');
  /** Fixed height for large dialogs; default: as high as the content. */
  readonly height = input<string | null>(null);
  /** As high as the window: for a dialog with a lot in it, so that nothing has to be scrolled. */
  readonly fill = input(false);
  /** `alertdialog` for questions that interrupt work. */
  readonly dialogRole = input<'dialog' | 'alertdialog'>('dialog');
  /** Id of the element that explains the question (`aria-describedby`). */
  readonly describedBy = input<string | null>(null);
  readonly closed = output<void>();
  protected readonly titleId = `cc-modal-${++modalSeq}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const target = el.querySelector<HTMLElement>('[data-autofocus]') ?? this.focusables()[0];
      target?.focus();
      if (target instanceof HTMLInputElement) {
        target.select(); // typing replaces a suggested value
      }
    });
  }

  protected onBackdrop(evt: PointerEvent): void {
    if (evt.target === evt.currentTarget) {
      this.closed.emit();
    }
  }

  protected onKeydown(evt: KeyboardEvent): void {
    if (evt.key === 'Escape') {
      evt.preventDefault();
      evt.stopPropagation();
      this.closed.emit();
      return;
    }
    if (evt.key === 'Tab') {
      const items = this.focusables();
      if (items.length === 0) {
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (evt.shiftKey && document.activeElement === first) {
        last.focus();
        evt.preventDefault();
      } else if (!evt.shiftKey && document.activeElement === last) {
        first.focus();
        evt.preventDefault();
      }
    }
  }

  private focusables(): HTMLElement[] {
    return [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]',
      ),
    ];
  }
}
