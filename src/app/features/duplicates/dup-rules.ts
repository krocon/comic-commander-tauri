import { DupGroup, DupMember, relationBetween } from '../../core/duplicates/duplicates.models';
import { BookEntry, BookFormat } from '../../core/scan/scan.models';

/**
 * „Which copy stays?“ (design 010 E1, engine after files-and-folders 042 E2) – pure, no Angular,
 * no I/O.
 *
 * The candidates of a group are its books (another name of the same file – a hard link – is no
 * copy and never a candidate). The active rules run in order; a rule *separates* when some but
 * not all candidates are best by it – then only those stay candidates. One candidate left → it
 * is kept; more than one after the last rule → the group stays **undecided**, nothing is
 * marked. A whole group is never marked: the kept book is never a copy to delete.
 *
 * A copy is only marked on its own when its **bytes** match the kept book. A copy that merely has
 * the same name (design 010 E6) is a suggestion – the user confirms it. So is, unless the user
 * switched `markSimilar` on, a copy whose pages look the same: the comparison of four pages can
 * be fooled by books that look alike (found in the E2E test with pages of one plain gradient),
 * and the copy would go to the trash without anyone having looked at the group.
 */
export const RULE_KINDS = [
  'noCopyName',
  'format',
  'resolution',
  'pages',
  'shortestPath',
  'largerFile',
  'newest',
  'oldest',
  'hasComicInfo',
] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

export interface DupRule {
  kind: RuleKind;
  on: boolean;
}

/** Design 010 E1: copy names first, then CBZ, resolution, pages, the shorter path. */
export const DEFAULT_RULES: readonly DupRule[] = [
  { kind: 'noCopyName', on: true },
  { kind: 'format', on: true },
  { kind: 'resolution', on: true },
  { kind: 'pages', on: true },
  { kind: 'shortestPath', on: true },
  { kind: 'largerFile', on: false },
  { kind: 'newest', on: false },
  { kind: 'oldest', on: false },
  { kind: 'hasComicInfo', on: false },
];

export const FORMATS: readonly BookFormat[] = ['cbz', 'cbr', 'cb7', 'cbt', 'pdf'];
/** The format rule prefers the earlier one. */
export const DEFAULT_FORMAT_ORDER: readonly BookFormat[] = FORMATS;

/** The rules from the settings: known kinds once each, missing ones appended switched off. */
export function sanitizeRules(raw: unknown): DupRule[] {
  const out: DupRule[] = [];
  if (Array.isArray(raw)) {
    for (const r of raw) {
      const kind = (r as DupRule | null)?.kind;
      if (RULE_KINDS.includes(kind as RuleKind) && !out.some((o) => o.kind === kind)) {
        out.push({ kind: kind as RuleKind, on: (r as DupRule).on === true });
      }
    }
  }
  // nothing usable stored: the defaults; else what is missing (a newer version) switched off
  const stored = out.length > 0;
  for (const d of DEFAULT_RULES) {
    if (!out.some((o) => o.kind === d.kind)) out.push({ kind: d.kind, on: stored ? false : d.on });
  }
  return out;
}

/** The format order from the settings: every format once, unknown ones dropped. */
export function sanitizeFormatOrder(raw: unknown): BookFormat[] {
  const out: BookFormat[] = [];
  if (Array.isArray(raw)) {
    for (const f of raw) {
      if (FORMATS.includes(f as BookFormat) && !out.includes(f as BookFormat)) {
        out.push(f as BookFormat);
      }
    }
  }
  for (const f of FORMATS) if (!out.includes(f)) out.push(f);
  return out;
}

const COPY_PREFIX = /^(?:kopie von|copy of)\s+/iu;
const COPY_SUFFIX = /(?:^|[\s_-])(?:kopie|copy)(?:\s*\(?\d+\)?)?$/iu;

/** Name without its extension. */
function stemOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(0, i) : name;
}

/**
 * Looks like a copy a file manager made: `Kopie von a`, `a - Copy`, `a copy 2`. **Not** `a (1)` –
 * with comics that is often the volume (design 010 E6).
 */
export function isCopyName(name: string): boolean {
  const stem = stemOf(name).normalize('NFC').trim();
  return COPY_PREFIX.test(stem) || COPY_SUFFIX.test(stem);
}

/** A book of a group with what the rules look at. */
export interface Candidate {
  member: DupMember;
  book: BookEntry;
}

/** The value of a candidate by a rule – larger is better; `null` = unknown, does not separate. */
function score(rule: RuleKind, c: Candidate, formatOrder: readonly BookFormat[]): number | null {
  const { member: m, book: b } = c;
  switch (rule) {
    case 'noCopyName':
      return isCopyName(b.name) ? 0 : 1;
    case 'format':
      return -formatOrder.indexOf(b.format);
    case 'resolution':
      return m.width && m.height ? m.width * m.height : null;
    case 'pages':
      return m.pages ?? null;
    case 'shortestPath':
      return -[...b.relPath].length;
    case 'largerFile':
      return b.size;
    case 'newest':
      return b.modifiedMs;
    case 'oldest':
      return b.modifiedMs === null ? null : -b.modifiedMs;
    case 'hasComicInfo':
      return b.meta && Object.keys(b.meta).length > 0 ? 1 : 0;
  }
}

export interface GroupDecision {
  /** The book that stays; `null` = undecided (or a group that lost its books). */
  keep: string | null;
  /** The rule that decided, `manual` after the user chose; `null` when undecided. */
  reason: RuleKind | 'manual' | null;
  /** Copies marked for the trash – never the kept book, never another name of a file. */
  remove: string[];
  /** Copies the rules would also remove but that are not sure enough: shown, not marked. */
  suggested: string[];
}

export interface DecideOptions {
  formatOrder?: readonly BookFormat[];
  /** Also mark copies that have the same pages (not the same bytes). Default: no. */
  markSimilar?: boolean;
}

/**
 * The decision of the rules for one group. `books`: the entries of the category by id – a
 * member whose book is not there (removed since the search) is left out.
 */
export function decide(
  group: DupGroup,
  books: ReadonlyMap<string, BookEntry>,
  rules: readonly DupRule[],
  options: DecideOptions = {},
): GroupDecision {
  const formatOrder = options.formatOrder ?? DEFAULT_FORMAT_ORDER;
  const all: Candidate[] = [];
  for (const member of group.members) {
    const book = books.get(member.bookId);
    if (book && member.sameAs === undefined) all.push({ member, book });
  }
  const undecided: GroupDecision = { keep: null, reason: null, remove: [], suggested: [] };
  if (all.length < 2) return undecided;
  let candidates = all;
  let reason: RuleKind | null = null;
  for (const rule of rules) {
    if (!rule.on || candidates.length === 1) continue;
    const scored = candidates.map((c) => ({ c, s: score(rule.kind, c, formatOrder) }));
    // a value nobody knows, or one somebody lacks, does not separate
    if (scored.some((x) => x.s === null)) continue;
    const best = Math.max(...scored.map((x) => x.s as number));
    const winners = scored.filter((x) => x.s === best).map((x) => x.c);
    if (winners.length < candidates.length) {
      candidates = winners;
      reason = rule.kind;
    }
  }
  if (candidates.length !== 1) return undecided;
  return { ...split(all, candidates[0], options.markSimilar === true), reason };
}

/** The user keeps `bookId`: every other book of the group is a copy to remove (design 010 E8). */
export function keepManually(
  group: DupGroup,
  books: ReadonlyMap<string, BookEntry>,
  bookId: string,
): GroupDecision {
  const all: Candidate[] = [];
  for (const member of group.members) {
    const book = books.get(member.bookId);
    if (book && member.sameAs === undefined) all.push({ member, book });
  }
  const keep = all.find((c) => c.member.bookId === bookId);
  if (!keep || all.length < 2) return { keep: null, reason: null, remove: [], suggested: [] };
  const s = split(all, keep, true);
  // the user saw the group and said so: also the copies that only share the name
  return { keep: s.keep, reason: 'manual', remove: [...s.remove, ...s.suggested], suggested: [] };
}

function split(
  all: readonly Candidate[],
  keep: Candidate,
  markSimilar: boolean,
): Omit<GroupDecision, 'reason'> {
  const remove: string[] = [];
  const suggested: string[] = [];
  for (const c of all) {
    if (c === keep) continue;
    const relation = relationBetween(c.member, keep.member);
    const sure = relation === 'identical' || (relation === 'similar' && markSimilar);
    (sure ? remove : suggested).push(c.member.bookId);
  }
  return { keep: keep.member.bookId, remove, suggested };
}

export interface DupSummary {
  groups: number;
  /** Books in the groups (names of the same file counted once). */
  books: number;
  /** Copies marked for the trash and their bytes. */
  toRemove: number;
  bytes: number;
  /** Groups without a kept book. */
  undecided: number;
}

export function summarize(
  groups: readonly DupGroup[],
  decisions: ReadonlyMap<number, GroupDecision>,
  books: ReadonlyMap<string, BookEntry>,
): DupSummary {
  const out: DupSummary = { groups: groups.length, books: 0, toRemove: 0, bytes: 0, undecided: 0 };
  for (const g of groups) {
    out.books += g.members.filter((m) => m.sameAs === undefined).length;
    const d = decisions.get(g.id);
    if (!d?.keep) {
      out.undecided++;
      continue;
    }
    for (const id of d.remove) {
      out.toRemove++;
      out.bytes += books.get(id)?.size ?? 0;
    }
  }
  return out;
}
