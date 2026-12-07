import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CategoriesApi } from '../../core/categories/categories-api';
import { FolderEntry, FolderListing } from '../../core/categories/categories.models';
import { describeFsError, FsError, toFsError } from '../../core/errors/fs-error';
import { FOLDERS_TEXTS } from './folders-texts';

let pickerSeq = 0;

/**
 * Chooses a folder on the server (design 016 E8) – a browser has no folder dialog for the
 * server's disks, and a typed name does not find a folder that is stored in another Unicode
 * form. Shows the folders of one place; paths come from the backend and go back unchanged
 * (opaque strings, CLAUDE.md §4).
 *
 * A list (WAI-ARIA APG „listbox“): ↑/↓/Home/End move, a letter jumps to the next folder that
 * begins with it, Enter/→ opens the folder, Backspace/← goes up, Esc closes. „Use this folder“
 * takes the place shown in the path line. No dialog of its own – it sits inside the form that
 * asks for the folder (one modal dialog at a time).
 */
@Component({
  selector: 'app-folder-picker',
  templateUrl: './folder-picker.html',
  styleUrl: './folder-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' },
})
export class FolderPicker implements OnInit {
  /** Where to begin – the folder in the form; empty or not there: where the library begins. */
  readonly start = input('');
  readonly picked = output<string>();
  readonly closed = output<void>();

  private readonly api = inject(CategoriesApi);
  protected readonly t = FOLDERS_TEXTS;
  protected readonly id = `cc-folders-${++pickerSeq}`;
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  protected readonly listing = signal<FolderListing | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<FsError | null>(null);
  /** Index of the highlighted folder. */
  protected readonly active = signal(0);
  private seq = 0;

  protected readonly folders = computed<FolderEntry[]>(() => this.listing()?.folders ?? []);
  /** The place shown; the list of library roots has no path. */
  protected readonly place = computed(() => this.listing()?.path || this.t.roots);
  protected readonly canUp = computed(() => (this.listing()?.parent ?? null) !== null);
  protected readonly canUse = computed(() => !!this.listing()?.path && !this.loading());
  protected readonly errorText = computed(() => {
    const e = this.error();
    return e ? describeFsError(e) : '';
  });

  ngOnInit(): void {
    void this.show(this.start().trim() || null, { fallback: true });
  }

  protected optionId(i: number): string {
    return `${this.id}-${i}`;
  }

  /**
   * Lists `path`. `fallback`: a start folder that is gone or outside the library is no error –
   * the list begins at the top. `from`: the folder we came up from gets the highlight.
   */
  private async show(
    path: string | null,
    options: { fallback?: boolean; from?: string } = {},
  ): Promise<void> {
    const seq = ++this.seq;
    this.loading.set(true);
    this.error.set(null);
    try {
      const listing = await this.api.listFolders(path);
      // a newer request was made meanwhile (stale answers, CLAUDE.md §4)
      if (seq !== this.seq) return;
      this.listing.set(listing);
      const came = options.from ? listing.folders.findIndex((f) => f.path === options.from) : -1;
      this.active.set(Math.max(0, came));
      this.loading.set(false);
      this.focusList();
    } catch (e) {
      if (seq !== this.seq) return;
      if (options.fallback && path !== null) {
        await this.show(null);
        return;
      }
      this.error.set(toFsError(e));
      this.loading.set(false);
    }
  }

  private focusList(): void {
    // after Angular drew the new list
    setTimeout(() => {
      this.list()?.nativeElement.focus();
      this.reveal();
    });
  }

  private reveal(): void {
    const el = this.list()?.nativeElement.querySelector<HTMLElement>(
      `#${this.optionId(this.active())}`,
    );
    el?.scrollIntoView?.({ block: 'nearest' });
  }

  protected select(i: number): void {
    const n = this.folders().length;
    if (n === 0) return;
    this.active.set(Math.min(n - 1, Math.max(0, i)));
    this.reveal();
  }

  /** Opens the folder at `i`. */
  protected enter(i: number): void {
    const folder = this.folders()[i];
    if (folder && !this.loading()) void this.show(folder.path);
  }

  /** Enter on a folder that was clicked (it has the focus then, not the list). */
  protected onItemEnter(event: Event, i: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.enter(i);
  }

  protected up(): void {
    const l = this.listing();
    if (!l || l.parent === null || this.loading()) return;
    void this.show(l.parent, { from: l.path });
  }

  protected use(): void {
    const path = this.listing()?.path;
    if (path && this.canUse()) this.picked.emit(path);
  }

  protected retry(): void {
    void this.show(null);
  }

  /** Esc closes the picker only – not the dialog around it. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    this.closed.emit();
  }

  protected onListKey(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const i = this.active();
    switch (event.key) {
      case 'ArrowDown':
        this.select(i + 1);
        break;
      case 'ArrowUp':
        this.select(i - 1);
        break;
      case 'PageDown':
        this.select(i + 10);
        break;
      case 'PageUp':
        this.select(i - 10);
        break;
      case 'Home':
        this.select(0);
        break;
      case 'End':
        this.select(this.folders().length - 1);
        break;
      case 'Enter':
      case 'ArrowRight':
        this.enter(i);
        break;
      case 'Backspace':
      case 'ArrowLeft':
        this.up();
        break;
      default:
        if (!this.typeAhead(event.key)) return;
    }
    // never to the dialog around the picker (its Enter, its list)
    event.preventDefault();
    event.stopPropagation();
  }

  /** A letter: the next folder (after the highlighted one, wrapping) that begins with it. */
  private typeAhead(key: string): boolean {
    if (key.length !== 1 || key === ' ') return false;
    const list = this.folders();
    const wanted = key.normalize('NFC').toLocaleLowerCase();
    const begins = (f: FolderEntry) =>
      f.name.normalize('NFC').toLocaleLowerCase().startsWith(wanted);
    const from = this.active() + 1;
    for (let k = 0; k < list.length; k++) {
      const i = (from + k) % list.length;
      if (begins(list[i])) {
        this.select(i);
        return true;
      }
    }
    return true; // a letter without a match still belongs to the list
  }
}
