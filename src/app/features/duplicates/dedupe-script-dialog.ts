import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { HOST } from '../../core/backend/host';
import { CategoriesStore } from '../categories/categories.store';
import { canCopy, copyText } from '../../core/clipboard';
import { DuplicatesApi } from '../../core/duplicates/duplicates-api';
import { DupScript, ScriptOptions } from '../../core/duplicates/duplicates.models';
import { describeFsError, toFsError } from '../../core/errors/fs-error';
import { DEVICE_STORE } from '../../core/settings/device-store';
import { downloadText } from '../../core/settings/download-text';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { DUPLICATES_TEXTS } from './duplicates-texts';
import { DuplicatesStore } from './duplicates.store';
import { rememberedPaths, rememberPaths } from './script-memory';

/** More than this is no text to paste into a terminal. */
export const MAX_COPY = 256 * 1024;
export const SCRIPT_NAME = 'comic-commander-cleanup.sh';
/** Typing in a path asks for a new preview after this pause. */
const PREVIEW_PAUSE = 250;

/**
 * The clean-up as a script (design 018 C.4): what it does, where to, how the paths are called
 * where it runs – with its first steps to look at. Rust writes the text; nothing runs it.
 */
@Component({
  selector: 'app-dedupe-script-dialog',
  imports: [Modal],
  template: `
    <app-modal [heading]="t.scriptTitle" width="40rem" (closed)="close()">
      <p>{{ t.scriptIntro(total.books, total.bytes) }}</p>
      <fieldset>
        <legend>{{ t.scriptAction }}</legend>
        <label class="check">
          <input
            type="radio"
            name="cc-script-action"
            [checked]="action() === 'move'"
            (change)="action.set('move')"
          />
          <span>{{ t.scriptMove }}</span>
        </label>
        @if (action() === 'move') {
          <label class="field">
            <span>{{ t.scriptTarget }}</span>
            <input
              class="input target"
              spellcheck="false"
              autocomplete="off"
              placeholder="/mnt/user/Comics-Duplicates"
              aria-describedby="cc-script-target-hint"
              [value]="target()"
              (input)="target.set(value($event))"
            />
          </label>
          <p class="muted" id="cc-script-target-hint">{{ t.scriptTargetHint }}</p>
        }
        <label class="check">
          <input
            type="radio"
            name="cc-script-action"
            [checked]="action() === 'delete'"
            (change)="action.set('delete')"
          />
          <span>{{ t.scriptDelete }}</span>
        </label>
      </fieldset>
      <fieldset>
        <legend>
          <label class="check">
            <input
              type="checkbox"
              class="replace"
              [checked]="replace()"
              (change)="replace.set(!replace())"
            />
            <span>{{ t.scriptReplace }}</span>
          </label>
        </legend>
        <p class="muted">{{ t.scriptReplaceHint }}</p>
        @if (replace()) {
          <label class="field">
            <span>{{ t.scriptFrom }}</span>
            <input
              class="input from"
              spellcheck="false"
              autocomplete="off"
              placeholder="/comics"
              [value]="from()"
              (input)="from.set(value($event))"
            />
          </label>
          <label class="field">
            <span>{{ t.scriptTo }}</span>
            <input
              class="input to"
              spellcheck="false"
              autocomplete="off"
              placeholder="/mnt/user/Comics"
              [value]="to()"
              (input)="to.set(value($event))"
            />
          </label>
        }
      </fieldset>
      @if (preview(); as p) {
        <p>{{ t.scriptPreview }}</p>
        <pre tabindex="0" [attr.aria-label]="t.scriptPreview">{{ p.text }}</pre>
        @if (p.unmatched) {
          <p>{{ t.scriptUnmatched(p.unmatched) }}</p>
        }
        @if (p.skipped) {
          <p>{{ t.scriptLeftOut(p.skipped) }}</p>
        }
      }
      <p class="message" [class.error]="message()?.error" role="status">
        {{ message()?.text ?? working() }}
      </p>
      <div class="footer">
        <button type="button" class="btn" (click)="close()">{{ t.cancel }}</button>
        <span class="grow"></span>
        @if (copyable()) {
          <button type="button" class="btn" [disabled]="!ready()" (click)="copy()">
            {{ t.scriptCopy }}
          </button>
        }
        @if (storable()) {
          <button type="button" class="btn" [disabled]="!ready()" (click)="store()">
            {{ t.scriptStore }}
          </button>
        }
        <button
          type="button"
          class="btn primary"
          data-autofocus
          [attr.aria-disabled]="!ready()"
          (click)="save()"
        >
          {{ web ? t.scriptDownload : t.scriptSave }}
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    p {
      margin: 0;
    }
    fieldset {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      margin: 0;
      padding: var(--space-2) var(--space-3) var(--space-3);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
    }
    .check {
      display: flex;
      gap: var(--space-2);
      align-items: center;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
    pre {
      max-height: 9rem;
      margin: 0;
      padding: var(--space-2);
      overflow: auto;
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      background: var(--color-surface-2);
      font-size: 0.85em;
    }
    .muted {
      color: var(--color-text-muted);
    }
    .message {
      min-height: 1.4em;
      overflow-wrap: anywhere;
    }
    .error {
      color: var(--color-error);
    }
    .footer {
      display: flex;
      gap: var(--space-2);
    }
    .grow {
      flex: 1;
    }
    .btn[aria-disabled='true'] {
      opacity: 0.5;
      cursor: default;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DedupeScriptDialog {
  private readonly dup = inject(DuplicatesStore);
  private readonly api = inject(DuplicatesApi);
  private readonly dialogs = inject(DialogService);
  private readonly doc = inject(DOCUMENT);
  protected readonly web = inject(HOST) === 'web';
  protected readonly t = DUPLICATES_TEXTS;

  /** Taken once, when the dialog opens. */
  private readonly plan = this.dup.dedupeGroups();
  private readonly categoryId = this.dup.categoryId() ?? '';
  protected readonly total = {
    books: this.plan.reduce((n, g) => n + g.remove.length, 0),
    bytes: this.plan.reduce((n, g) => n + g.remove.reduce((s, r) => s + r.size, 0), 0),
  };

  protected readonly action = signal<ScriptOptions['action']>('move');
  /**
   * As for the last script of this category. Else in a browser: the server runs in a container,
   * the folder of the category has another name outside.
   */
  private readonly device = inject(DEVICE_STORE);
  private readonly last = rememberedPaths(this.device, this.categoryId);
  protected readonly target = signal(this.last?.target ?? '');
  protected readonly replace = signal(this.last?.replace ?? this.web);
  protected readonly from = signal(this.last?.from || this.baseDir());
  protected readonly to = signal(this.last?.to ?? '');
  protected readonly preview = signal<DupScript | null>(null);
  protected readonly message = signal<{ text: string; error: boolean } | null>(null);
  private readonly busy = signal(false);
  /** The server takes scripts only when it has a password. */
  protected readonly storable = signal(false);

  /** `null` = something is still missing. */
  private readonly options = computed<ScriptOptions | null>(() => {
    const action = this.action();
    const target = action === 'move' ? this.target().trim() : '';
    if (action === 'move' && !target) return null;
    // the beginnings as typed: a folder may end with a blank
    const replace = this.replace() ? { from: this.from(), to: this.to() } : null;
    if (replace && (!replace.from || !replace.to)) return null;
    return { action, target, replace };
  });
  /** The preview belongs to what is entered – no file of what nobody has seen. */
  protected readonly ready = computed(() => this.preview() !== null && !this.busy());
  /** Why the buttons wait: with thousands of copies on a NAS that is no moment. */
  protected readonly working = computed(() => {
    if (this.busy()) return this.t.scriptMaking;
    return this.options() && !this.preview() ? this.t.scriptPreviewing : '';
  });
  protected readonly copyable = computed(() => {
    const p = this.preview();
    return p !== null && p.size <= MAX_COPY && canCopy();
  });
  private seq = 0;
  /** Of the preview asked for last: what is entered now replaces it. */
  private asked = new AbortController();
  private readonly closed = new AbortController();

  constructor() {
    if (this.web) {
      // no answer: the download is there anyway
      this.api.storesScripts().then(
        (yes) => this.storable.set(yes),
        () => undefined,
      );
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const options = this.options();
      untracked(() => {
        clearTimeout(timer);
        this.asked.abort();
        const seq = ++this.seq;
        this.preview.set(null);
        this.message.set(null);
        if (options) timer = setTimeout(() => void this.ask(options, seq), PREVIEW_PAUSE);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(timer);
      this.asked.abort();
      this.closed.abort();
      this.seq++;
    });
  }

  private baseDir(): string {
    const all = inject(CategoriesStore).config().categories;
    return all.find((c) => c.id === this.categoryId)?.baseDir ?? '';
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  private async ask(options: ScriptOptions, seq: number): Promise<void> {
    this.asked = new AbortController();
    const { signal } = this.asked;
    try {
      const p = await this.api.script(this.categoryId, this.plan, options, true, signal);
      if (seq === this.seq) this.preview.set(p);
    } catch (e) {
      if (seq === this.seq) this.fail(e);
    }
  }

  /** The whole script; a dialog that was closed does not need it any more. */
  private whole(options: ScriptOptions): Promise<DupScript> {
    return this.api.script(this.categoryId, this.plan, options, false, this.closed.signal);
  }

  protected save(): Promise<void> {
    return this.make(async (options) => {
      if (!this.web) {
        const name = await this.api.saveScript(this.categoryId, this.plan, options);
        return name === null ? null : this.t.scriptSaved(name);
      }
      const { text } = await this.whole(options);
      downloadText(this.doc, SCRIPT_NAME, text, 'application/x-sh');
      return this.t.scriptSaved(SCRIPT_NAME);
    });
  }

  protected store(): Promise<void> {
    return this.make(async (options) =>
      this.t.scriptStored(await this.api.storeScript(this.categoryId, this.plan, options)),
    );
  }

  protected copy(): Promise<void> {
    return this.make(async (options) => {
      const { text } = await this.whole(options);
      if (await copyText(text)) return this.t.scriptCopied;
      this.message.set({ text: this.t.scriptNotCopied, error: true });
      return null;
    });
  }

  private async make(run: (options: ScriptOptions) => Promise<string | null>): Promise<void> {
    const options = this.options();
    if (!options || !this.ready()) return;
    this.busy.set(true);
    this.message.set(null);
    try {
      const text = await run(options);
      if (text) {
        rememberPaths(this.device, this.categoryId, {
          target: this.target().trim(),
          replace: options.replace !== null,
          from: this.from(),
          to: this.to(),
        });
      }
      if (text) this.message.set({ text, error: false });
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  private fail(e: unknown): void {
    this.message.set({ text: describeFsError(toFsError(e)), error: true });
  }

  protected close(): void {
    this.dialogs.close();
  }
}
