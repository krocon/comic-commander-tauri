import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { CoversApi } from '../../core/covers/covers-api';
import { comparisonOf, DupMember, Relation } from '../../core/duplicates/duplicates.models';
import { date } from '../../core/i18n/format';
import { BookEntry } from '../../core/scan/scan.models';
import { DialogService } from '../../shared/dialog/dialog.service';
import { CategoriesStore } from '../categories/categories.store';
import { ReaderService } from '../reader/reader.service';
import { onlyToShow } from './dup-rules';
import { DUPLICATES_TEXTS } from './duplicates-texts';
import { CopyRow, DuplicatesStore } from './duplicates.store';

/** Differences told one by one; more are only counted. */
const MAX_GAPS = 4;

interface GroupRow {
  id: number;
  name: string;
  kind: Relation;
  copies: number;
  /** `nothing`: a kept book, no copy marked; `shown`: no copies, only to look at. */
  state: 'decided' | 'undecided' | 'nothing' | 'shown';
  label: string;
}

/**
 * The result of the duplicate search (design 010 E8): a layer over the category view like the
 * reader – the groups as a list on the left, the copies of the chosen group side by side with
 * their covers and facts on the right. A composite with its own keys (APG listboxes): ↑/↓ the
 * group, ←/→ the copy, Enter keeps it, Space marks it, Delete asks to clean up the marked copies, Esc closes. Everything a state shows in colour is also said in words.
 */
@Component({
  selector: 'app-duplicates-view',
  templateUrl: './duplicates-view.html',
  styleUrl: './duplicates-view.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKey($event)' },
})
export class DuplicatesView {
  protected readonly dup = inject(DuplicatesStore);
  private readonly covers = inject(CoversApi);
  private readonly categories = inject(CategoriesStore);
  private readonly dialogs = inject(DialogService);
  private readonly reader = inject(ReaderService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly t = DUPLICATES_TEXTS;
  protected readonly date = date;

  private readonly category = computed(() =>
    this.categories.categories().find((c) => c.id === this.dup.categoryId()),
  );
  protected readonly title = computed(() => this.t.viewTitle(this.category()?.title ?? ''));
  /** The largest size of the category – the copies are compared by eye. */
  private readonly dimIndex = computed(() => {
    const dims = this.category()?.thumbsDims ?? [];
    let best = 0;
    dims.forEach((d, i) => {
      if (d.width * d.height > dims[best].width * dims[best].height) best = i;
    });
    return best;
  });

  protected readonly rows = computed<GroupRow[]>(() => {
    const decisions = this.dup.decisions();
    return this.dup.groups().map((g) => {
      const d = decisions.get(g.id);
      const first = g.members[0];
      const name = this.nameOf(first?.bookId);
      const copies = g.members.filter((m) => m.sameAs === undefined).length;
      const state = onlyToShow(g)
        ? 'shown'
        : !d?.keep
          ? 'undecided'
          : d.remove.length
            ? 'decided'
            : 'nothing';
      const stateText = {
        decided: this.t.groupDecided,
        undecided: this.t.groupUndecided,
        nothing: this.t.groupNothing,
        shown: this.t.groupShown,
      }[state];
      return {
        id: g.id,
        name,
        kind: g.kind,
        copies,
        state,
        label: this.t.groupOption(name, this.t.kind[g.kind], copies, stateText),
      };
    });
  });

  protected readonly copiesLabel = computed(() => {
    const g = this.dup.group();
    return g
      ? this.t.copiesLabel(this.dup.groupIndex() + 1, this.dup.groups().length, this.t.kind[g.kind])
      : '';
  });

  /** Rules and the script: for who wants more than to clean up. */
  protected readonly more = signal(false);

  constructor() {
    this.dup.seen();
    afterNextRender(() => this.focusList('.groups'));
  }

  /** The name a group is listed by: its first book, without the extension. */
  private nameOf(bookId: string | undefined): string {
    const name = (bookId ? this.dup.bookById(bookId)?.name : undefined) ?? '';
    const dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(0, dot) : name;
  }

  protected coverUrl(book: BookEntry): string {
    return this.covers.coverUrl(this.dup.categoryId() ?? '', book, this.dimIndex());
  }

  /** What a copy is, in words: state, reason, relation. */
  protected describe(c: CopyRow): string {
    const d = this.dup.decision();
    const parts = [this.t.state[c.state]];
    if (c.state === 'keep' && d?.reason) {
      parts.push(
        d.reason === 'manual' ? this.t.reasonManual : this.t.reason(this.t.rule[d.reason]),
      );
    }
    return parts.join(' – ');
  }

  protected facts(c: CopyRow): string[] {
    const m = c.member;
    const out = [this.t.facts(c.book.format.toUpperCase(), c.book.size)];
    // a `.cbr` that is a ZIP inside: worth knowing when choosing
    const usual = { cbz: 'zip', cbr: 'rar', cb7: '7z', cbt: 'tar', pdf: 'pdf' }[c.book.format];
    if (m.container && m.container !== usual) {
      out.push(this.t.containerNote(m.container.toUpperCase()));
    }
    if (m.pages !== undefined) out.push(this.t.pages(m.pages));
    if (m.broken) out.push(this.t.brokenPages(m.broken));
    if (m.pages) out.push(this.t.perPage(c.book.size / m.pages));
    if (m.medianWidth && m.medianHeight) {
      out.push(this.t.medianPixels(m.medianWidth, m.medianHeight));
    } else if (m.width && m.height) out.push(this.t.pixels(m.width, m.height));
    if (c.book.modifiedMs !== null) out.push(this.date(c.book.modifiedMs));
    out.push(this.t.kind[m.relation]);
    if (m.relation === 'similar' && m.distance !== undefined) out.push(this.t.distance(m.distance));
    if (m.links && m.links > 1) out.push(this.t.links(m.links));
    return out;
  }

  /** What the comparison of all pages says about a copy – against the one that stays. */
  protected differences(c: CopyRow): string[] {
    const g = this.dup.group();
    if (!g || c.state === 'same') return [];
    const keep = g.members.find((m) => m.bookId === this.dup.decision()?.keep);
    const against = (m: DupMember | undefined) =>
      m && m !== c.member ? comparisonOf(g, c.member, m) : null;
    // without a kept book (or for it): against the first other one it was compared with
    const other = against(keep) ? keep : g.members.find((m) => against(m));
    const cmp = against(other);
    if (!other || !cmp) return [];
    const name = this.nameOf(other.bookId);
    const out: string[] = [];
    if (cmp.verdict === 'contained') {
      out.push(cmp.cover >= cmp.coverOther ? this.t.containedIn(name) : this.t.contains(name));
    }
    out.push(this.t.cover(cmp.cover, other === keep ? null : name));
    // two other books: that says it all
    if (cmp.verdict === 'different') return out;
    if (cmp.gaps.length === 0) out.push(this.t.samePages);
    out.push(...cmp.gaps.slice(0, MAX_GAPS).map((x) => this.t.gap(x.at, x.mine, x.theirs)));
    if (cmp.gaps.length > MAX_GAPS) out.push(this.t.moreGaps(cmp.gaps.length - MAX_GAPS));
    return out;
  }

  // --- actions ----------------------------------------------------------------------------

  protected selectGroup(index: number): void {
    this.dup.selectGroup(index);
  }

  protected selectCopy(index: number): void {
    this.dup.selectCopy(index);
  }

  protected keep(c: CopyRow, index: number): void {
    this.dup.selectCopy(index);
    this.dup.keep(c.book.id);
  }

  protected toggle(c: CopyRow, index: number): void {
    this.dup.selectCopy(index);
    this.dup.toggle(c.book.id);
  }

  /** Reads a copy to check it – the copies of the group are the reader's list. */
  protected read(index: number): void {
    const copies = this.dup.copies();
    const categoryId = this.dup.categoryId();
    if (!categoryId || copies.length === 0) return;
    this.reader.open(
      categoryId,
      copies.map((c) => c.book),
      index,
    );
  }

  protected askDelete(): void {
    if (this.dup.canRemove() && this.dup.summary().toRemove > 0) this.dialogs.show('dedupe');
  }

  protected openScript(): void {
    if (this.dup.summary().toRemove > 0) this.dialogs.show('dedupeScript');
  }

  protected openRules(): void {
    this.dup.advanced.set(true);
    this.dialogs.show('duplicates');
  }

  protected close(): void {
    this.dup.viewOpen.set(false);
  }

  // --- keyboard (the composite's own keys, design 010 E8) -----------------------------------

  protected onKey(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.isComposing) return;
    // a dialog or the reader lies above: not ours
    if (this.dialogs.open() !== null || this.reader.session() !== null) return;
    const target = e.target instanceof Element ? e.target : null;
    const inGroups = !!target?.closest('.groups');
    const inCopies = !!target?.closest('.copies');
    const onButton = target instanceof HTMLButtonElement;
    const mod = e.metaKey || e.ctrlKey;
    let handled = true;
    switch (e.key) {
      case 'Escape':
        this.close();
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        if (inCopies && onButton) return;
        this.dup.selectGroup(this.dup.groupIndex() + (e.key === 'ArrowDown' ? 1 : -1));
        if (!inCopies) this.focusList('.groups');
        break;
      case 'Home':
      case 'End':
        if (!inGroups) return;
        this.dup.selectGroup(e.key === 'Home' ? 0 : this.dup.groups().length - 1);
        break;
      case 'ArrowRight':
      case 'ArrowLeft':
        this.dup.selectCopy(this.dup.copyIndex() + (e.key === 'ArrowRight' ? 1 : -1));
        this.focusList('.copies');
        break;
      case 'Enter': {
        if (onButton) return;
        if (mod) {
          this.read(this.dup.copyIndex());
          break;
        }
        const c = this.dup.copies()[this.dup.copyIndex()];
        if (c) this.dup.keep(c.book.id);
        break;
      }
      case ' ': {
        if (onButton) return;
        const c = this.dup.copies()[this.dup.copyIndex()];
        if (c) this.dup.toggle(c.book.id);
        break;
      }
      case 'Delete':
      case 'Backspace':
        this.askDelete();
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  private focusList(selector: string): void {
    this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus();
  }
}
