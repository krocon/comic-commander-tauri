import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { DedupeSkipped } from '../../core/duplicates/duplicates.models';
import { describeFsError, FsErrorCode } from '../../core/errors/fs-error';
import { FilingDiscard, PlanMerge } from '../../core/filing/filing.models';
import { bytes } from '../../core/i18n/format';
import { SCHEMA, SettingsValues } from '../../core/settings/settings.models';
import { BookEntry } from '../../core/scan/scan.models';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { Choice, FilingRow, targetOf, Why } from './filing-rules';
import { FILING_TEXTS } from './filing-texts';
import { FilingStore } from './filing.store';
import { LastRun } from './last-run';
import { PickEntry, PickList } from './pick-list';
import { RegroupPlanView } from './regroup-plan';
import { SeriesByHand } from './series-by-hand';

type Layout = SettingsValues['filing.layout'];

interface Section {
  why: Why;
  rows: readonly FilingRow[];
  shown: readonly FilingRow[];
}

/** An entry of the list „what happens to this book“. */
interface Option {
  value: string;
  label: string;
  selected: boolean;
}

/** What needs an answer comes first. */
const ORDER: readonly Why[] = [
  'askCopy',
  'askBranch',
  'new',
  'better',
  'copy',
  'taken',
  'noSeries',
  'unreadable',
];
const PAGE = 100;

const valueOf = (c: Choice): string => (c.kind === 'file' ? `file:${c.branch}` : c.kind);

function choiceOf(value: string): Choice {
  if (value.startsWith('file:')) return { kind: 'file', branch: Number(value.slice(5)) };
  return value === 'discard' || value === 'replace' ? { kind: value } : { kind: 'stay' };
}

/**
 * Importing, grouping, removing empty folders (design 021 E6), another order of the series
 * folders (022), folders of one series put together (023): the look at what there is to do, the
 * plan – every book and folder with what would happen to it, to be changed by the user –, one
 * button that carries it out, and what happened. Closing the dialog stops nothing.
 */
@Component({
  selector: 'app-filing-dialog',
  imports: [LastRun, Modal, NgTemplateOutlet, PickList, RegroupPlanView, SeriesByHand],
  templateUrl: './filing-dialog.html',
  styleUrl: './filing-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilingDialog {
  protected readonly store = inject(FilingStore);
  private readonly dialogs = inject(DialogService);
  protected readonly t = FILING_TEXTS;
  protected readonly describe = describeFsError;

  protected readonly layouts = (SCHEMA['filing.layout'] as { values: readonly Layout[] }).values;
  protected readonly discards: readonly FilingDiscard[] = ['delete', 'move'];
  /** Rows shown per section; more on demand – a plan has up to 5000. */
  private readonly limits = signal<ReadonlyMap<Why, number>>(new Map());

  protected readonly sections = computed<Section[]>(() => {
    const rows = this.store.rows();
    return ORDER.flatMap((why) => {
      const mine = rows.filter((r) => r.why === why);
      const limit = this.limits().get(why) ?? PAGE;
      return mine.length ? [{ why, rows: mine, shown: mine.slice(0, limit) }] : [];
    });
  });

  protected readonly order = computed(() => {
    const plan = this.store.plan();
    if (!plan || plan.proposed) return '';
    const shapes = this.t.layout;
    return plan.branches.map((b) => this.t.branch(b, shapes[b.shape])).join(', ');
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // another phase, other buttons: the focus went with the old ones – and with it Esc and Tab
    afterRenderEffect(() => {
      this.store.phase();
      if (!host.contains(document.activeElement)) {
        host.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      }
    });
  }

  /** Pages of the compared books by id. */
  private readonly pages = computed(
    () =>
      new Map(
        (this.store.plan()?.groups ?? []).flatMap((g) =>
          g.members.map((m) => [m.bookId, m.pages ?? null] as const),
        ),
      ),
  );

  protected readonly nothing = computed(() => {
    const plan = this.store.plan();
    if (!plan) return false;
    const folders = [plan.folders, plan.merges, plan.regroup?.folders ?? []];
    return plan.items.length === 0 && folders.every((f) => f.length === 0);
  });

  /** Folders that go into another one: certainly, and perhaps. */
  protected readonly merges = computed(() => {
    const all = this.store.merges();
    const entry = (m: PlanMerge): PickEntry => ({
      id: m.id,
      from: m.from,
      to: m.to,
      note: [this.t.bookCount(m.books), m.taken ? this.t.summary(0, 0, 0, m.taken) : '']
        .filter(Boolean)
        .join(' – '),
      label: this.t.moveFolder(m.from, m.to),
      fixed: m.taken >= m.books,
    });
    return [
      {
        kind: 'sure',
        title: this.t.merges,
        hint: this.t.mergesHint,
        entries: all.filter((m) => m.sure).map(entry),
      },
      {
        kind: 'perhaps',
        title: this.t.nearly,
        hint: this.t.whyHint.askBranch,
        entries: all.filter((m) => !m.sure).map(entry),
      },
    ].filter((g) => g.entries.length);
  });

  /** „256 folders with 1,334 books to move“. */
  protected readonly together = computed(() => {
    const chosen = this.store.merges().filter((m) => this.store.folders().has(m.id));
    const books = chosen.reduce((n, m) => n + m.books, 0);
    return chosen.length ? this.t.regroupSummary(chosen.length, books) : '';
  });

  protected readonly empties = computed<PickEntry[]>(() =>
    (this.store.plan()?.folders ?? []).map((f) => ({ id: f, from: f })),
  );

  protected readonly applyLabel = computed(() => {
    const plan = this.store.plan();
    if (plan?.undo || plan?.regroup?.undo) return this.t.apply.back;
    // nothing but empty folders
    if (plan?.regroup ? !plan.regroup.folders.length : this.store.source() === 'empty') {
      return this.t.apply.folders(plan?.folders.length ?? 0);
    }
    return plan?.regroup ? this.t.apply.regroup : this.t.apply.books;
  });

  /** What was left alone: books, and folders with books that stayed. */
  protected readonly skipped = computed(() => {
    const all = this.store.result()?.skipped ?? [];
    const folders = new Set(this.store.merges().map((m) => m.id));
    const isFolder = (s: DedupeSkipped) =>
      this.store.source() === 'regroup' || folders.has(s.bookId);
    const parts = [
      { list: all.filter(isFolder), title: this.t.skippedFolders, unknown: this.t.unknownFolder },
      { list: all.filter((s) => !isFolder(s)), title: this.t.skipped, unknown: this.t.unknownBook },
    ];
    return parts
      .filter((p) => p.list.length)
      .map(({ list, title, unknown }) => ({
        title: title(list.length),
        lines: list.map((s) => `${this.store.nameOf(s) ?? unknown} – ${this.because(s)}`),
      }));
  });

  protected readonly counts = computed(() => {
    const p = this.store.progress();
    return p ? this.t.counts(p.done, p.total) : '';
  });

  /** „CBR · 48 p. · 35 MB“ – enough to tell two copies apart. */
  protected facts(book: BookEntry): string {
    const pages = this.pages().get(book.id);
    return [book.format.toUpperCase(), pages ? this.t.pages(pages) : '', bytes(book.size)]
      .filter(Boolean)
      .join(' · ');
  }

  protected optionsOf(row: FilingRow): Option[] {
    const now = valueOf(this.store.settled().choices.get(row.item.book.id) ?? { kind: 'stay' });
    const out: { value: string; label: string }[] = [{ value: 'stay', label: this.t.stay }];
    const branches = this.store.plan()?.branches ?? [];
    branches.forEach((_, i) => {
      const target = targetOf(row.item, i);
      if (target) out.push({ value: `file:${i}`, label: this.t.fileIn(target.folder, target.new) });
    });
    if (row.replaces) out.push({ value: 'replace', label: this.t.replaceIt });
    if (row.canDiscard) {
      out.push({ value: 'discard', label: this.t.discardIt[this.store.discard()] });
    }
    return out.map((o) => ({ ...o, selected: o.value === now }));
  }

  protected onChoice(row: FilingRow, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const id = row.item.book.id;
    this.store.choose(id, choiceOf(select.value));
    // the place may be taken by another book: show what really happens
    select.value = valueOf(this.store.settled().choices.get(id) ?? { kind: 'stay' });
  }

  protected onBranch(event: Event): void {
    this.store.chooseBranch(Number((event.target as HTMLSelectElement).value));
  }

  protected onLayout(event: Event): void {
    void this.store.setLayout((event.target as HTMLSelectElement).value as Layout);
  }

  protected onDiscard(event: Event): void {
    this.store.setDiscard((event.target as HTMLSelectElement).value as FilingDiscard);
  }

  protected showMore(why: Why): void {
    this.limits.update((old) => new Map(old).set(why, (old.get(why) ?? PAGE) + 5 * PAGE));
  }

  protected heading(why: Why): string {
    const plan = this.store.plan();
    if (why !== 'new' || plan?.source !== 'loose') return this.t.why[why];
    return plan.undo ? this.t.apply.back : this.t.intoSeries;
  }

  protected hint(why: Why): string {
    if (why === 'noSeries' && this.store.source() === 'loose') return this.t.seriesHint;
    const bare = why === 'better' && !this.store.plan()?.canReplace;
    return bare ? this.t.needsDuplicates : this.t.whyHint[why];
  }

  private because(s: DedupeSkipped): string {
    const own: Partial<Record<FsErrorCode, string>> =
      this.store.source() === 'regroup' ? this.t.folderBecause : this.t.skippedBecause;
    return own[s.code] ?? describeFsError({ code: s.code, message: '' });
  }

  protected close(): void {
    this.dialogs.close();
    this.store.leave();
  }
}
