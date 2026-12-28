import {
  Comparison,
  comparisonOf,
  DupGroup,
  DupMember,
  lookAlike,
  PageGap,
  relationBetween,
} from '../../core/duplicates/duplicates.models';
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
 * and the copy would go to the trash without anyone having looked at the group. The same goes
 * for another scan of the volume (`markScan`, design 018 E6, on by default since 1.4.1): all pages
 * agree, but black and white against colour or another language look the same to the comparison.
 * So it is only marked below the same top folder (languages often have one each), and never when
 * its pages are clearly larger than those of the kept one.
 *
 * A book that is contained in another one or shares only a part with it is no copy: no rule
 * looks at it, and it can never be kept or marked.
 */
export const RULE_KINDS = [
  'complete',
  'noCopyName',
  'nameStyle',
  'format',
  'resolution',
  'noExtras',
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

/**
 * Design 010 E1 and 018 E5: a scan that lacks pages goes first, then copy names, CBZ, the
 * larger pages, the scan without additions, more pages, the shorter path.
 */
export const DEFAULT_RULES: readonly DupRule[] = [
  { kind: 'complete', on: true },
  { kind: 'noCopyName', on: true },
  { kind: 'nameStyle', on: false },
  { kind: 'format', on: true },
  { kind: 'resolution', on: true },
  { kind: 'noExtras', on: true },
  { kind: 'pages', on: true },
  { kind: 'shortestPath', on: true },
  { kind: 'largerFile', on: false },
  { kind: 'newest', on: false },
  { kind: 'oldest', on: false },
  { kind: 'hasComicInfo', on: false },
];

export type NameStyle = 'underscores' | 'spaces';

export const FORMATS: readonly BookFormat[] = ['cbz', 'cbr', 'cb7', 'cbt', 'pdf'];
/** The format rule prefers the earlier one. */
export const DEFAULT_FORMAT_ORDER: readonly BookFormat[] = FORMATS;

/**
 * The rules from the settings: known kinds once each. A kind the stored list does not have (it
 * came with a newer version) gets its default – at its place after the kinds before it.
 */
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
  DEFAULT_RULES.forEach((d, i) => {
    if (out.some((o) => o.kind === d.kind)) return;
    const before = DEFAULT_RULES.slice(0, i).map((b) => out.findIndex((o) => o.kind === b.kind));
    out.splice(Math.max(-1, ...before) + 1, 0, { ...d });
  });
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

/** Pixels that do not tell two scans apart: 1920 against 2048 wide is the same quality. */
const SAME_PIXELS = 0.85;

/** More pages than this at one end are no page of the scanner: the other book lacks them. */
const END_EXTRAS = 2;

interface Scoring {
  group: DupGroup;
  candidates: readonly Candidate[];
  options: DecideOptions;
}

interface Compared extends Comparison {
  /** Pages of the other book nobody can read. */
  brokenThere: number;
}

/** `c` against every other candidate; `null` = with one of them it was not compared. */
function comparisons(c: Candidate, s: Scoring): Compared[] | null {
  const out: Compared[] = [];
  for (const o of s.candidates) {
    if (o === c || relationBetween(s.group, c.member, o.member) === 'identical') continue;
    const cmp = comparisonOf(s.group, c.member, o.member);
    if (cmp?.verdict !== 'same') return null;
    out.push({ ...cmp, brokenThere: brokenPages(o.member) });
  }
  return out;
}

const worst = (list: readonly Compared[], pages: (c: Compared) => number): number =>
  -Math.max(0, ...list.map(pages));

const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0);

/** Pages of a book that could not be read. */
export function brokenPages(m: DupMember): number {
  return m.broken ?? 0;
}

/**
 * Pages a gap says one book lacks: in the middle those without a counterpart (else it is only
 * another cut), at an end the surplus when it is too much for a page of the scanner.
 */
function lacking(at: PageGap['at'], here: number, there: number): number {
  if (at === 'middle') return here === 0 ? there : 0;
  return there - here > END_EXTRAS ? there - here : 0;
}

/** Pages only the other book has. */
export function missingPages(c: Comparison): number {
  return sum(c.gaps.map((g) => lacking(g.at, g.mine, g.theirs)));
}

/** Pages at the start or the end that only this book has (a page of the scanner). */
function extraPages(c: Compared): number {
  // the other one has pages nobody can read: these may well be them
  if (c.brokenThere > 0) return 0;
  return sum(
    c.gaps
      .filter((g) => g.at !== 'middle' && g.theirs === 0 && g.mine <= END_EXTRAS)
      .map((g) => g.mine),
  );
}

function medianPixels(m: DupMember): number | null {
  return m.medianWidth && m.medianHeight ? m.medianWidth * m.medianHeight : null;
}

/** The value of a candidate by a rule – larger is better; `null` = unknown, does not separate. */
function score(rule: RuleKind, c: Candidate, s: Scoring): number | null {
  const { member: m, book: b } = c;
  switch (rule) {
    case 'complete': {
      const all = comparisons(c, s);
      return all && Math.min(worst(all, missingPages), -brokenPages(m));
    }
    case 'noExtras': {
      const all = comparisons(c, s);
      return all && worst(all, extraPages);
    }
    case 'noCopyName':
      return isCopyName(b.name) ? 0 : 1;
    case 'nameStyle':
      return hasNameStyle(b.name, s.options.nameStyle ?? 'underscores') ? 1 : 0;
    case 'format':
      return -(s.options.formatOrder ?? DEFAULT_FORMAT_ORDER).indexOf(b.format);
    case 'resolution': {
      // over all pages, when all were read whole – else the title page
      const medians = s.candidates.map((o) => medianPixels(o.member));
      if (medians.every((p) => p !== null)) {
        return (medianPixels(m) as number) >= Math.max(...(medians as number[])) * SAME_PIXELS
          ? 1
          : 0;
      }
      return m.width && m.height ? m.width * m.height : null;
    }
    case 'pages':
      // compared page by page: `complete` and `noExtras` know better than a number
      return comparisons(c, s) === null || s.candidates.every((o) => !o.member.medianWidth)
        ? (m.pages ?? null)
        : null;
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

/** `Asterix_01.cbz` against `Asterix 01.cbz`; a name with neither fits both. */
export function hasNameStyle(name: string, style: NameStyle): boolean {
  return style === 'underscores' ? !/\s/u.test(stemOf(name)) : !stemOf(name).includes('_');
}

const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** The first by path, the same on every device. */
function firstByPath(list: readonly Candidate[]): Candidate {
  return [...list].sort(
    (a, b) =>
      natural.compare(a.book.relPath, b.book.relPath) || (a.book.relPath < b.book.relPath ? -1 : 1),
  )[0];
}

/** The books the rules choose from: no second name of a file, no book that is not a copy. */
function candidatesOf(group: DupGroup, books: ReadonlyMap<string, BookEntry>): Candidate[] {
  return group.members.flatMap((member) => {
    const book = books.get(member.bookId);
    return book && member.sameAs === undefined && !isOnlyShown(member) ? [{ member, book }] : [];
  });
}

/** Contained in another book, or the same only in part: shown, never kept or removed. */
export function isOnlyShown(member: DupMember): boolean {
  return member.relation === 'contained' || member.relation === 'partial';
}

/** A group with nothing to decide: fewer than two copies of one book. */
export function onlyToShow(group: DupGroup): boolean {
  return group.members.filter((m) => m.sameAs === undefined && !isOnlyShown(m)).length < 2;
}

export interface GroupDecision {
  /** The book that stays; `null` = undecided (or a group that lost its books). */
  keep: string | null;
  /**
   * The rule that decided, `sameBytes` = nothing tells byte-identical copies apart and the first
   * one stays, `manual` after the user chose; `null` when undecided.
   */
  reason: RuleKind | 'sameBytes' | 'preferred' | 'manual' | null;
  /** Copies marked for the trash – never the kept book, never another name of a file. */
  remove: string[];
  /** Copies the rules would also remove but that are not sure enough: shown, not marked. */
  suggested: string[];
}

export interface DecideOptions {
  formatOrder?: readonly BookFormat[];
  /** Also mark copies that have the same pages (not the same bytes). Default: no. */
  markSimilar?: boolean;
  /** Also mark another scan of the volume when (nearly) all pages agree (018 E6). */
  markScan?: boolean;
  /** What the rule `nameStyle` prefers. */
  nameStyle?: NameStyle;
  /** When no rule tells them apart one of these stays (design 021: the books of the library). */
  prefer?: ReadonlySet<string>;
  /**
   * Both lie in the same part of the library, so another scan of a volume is no other language.
   * Default: the same first folder.
   */
  sameShelf?: (copy: BookEntry, keep: BookEntry) => boolean;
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
  const all = candidatesOf(group, books);
  const undecided: GroupDecision = { keep: null, reason: null, remove: [], suggested: [] };
  if (all.length < 2) return undecided;
  let candidates = all;
  let reason: GroupDecision['reason'] = null;
  for (const rule of rules) {
    if (!rule.on || candidates.length === 1) continue;
    const scoring: Scoring = { group, candidates, options };
    const scored = candidates.map((c) => ({ c, s: score(rule.kind, c, scoring) }));
    // a value nobody knows, or one somebody lacks, does not separate
    if (scored.some((x) => x.s === null)) continue;
    const best = Math.max(...scored.map((x) => x.s as number));
    const winners = scored.filter((x) => x.s === best).map((x) => x.c);
    if (winners.length < candidates.length) {
      candidates = winners;
      reason = rule.kind;
    }
  }
  const preferred = candidates.filter((c) => options.prefer?.has(c.book.id));
  if (candidates.length > 1 && preferred.length > 0) {
    candidates = [firstByPath(preferred)];
    reason = 'preferred';
  }
  // the same bytes are equally good: the first one stays, always the last question (018 B)
  const exact = candidates[0].member.exact;
  if (candidates.length > 1 && exact !== undefined) {
    if (candidates.every((c) => c.member.exact === exact)) {
      candidates = [firstByPath(candidates)];
      reason = 'sameBytes';
    }
  }
  if (candidates.length !== 1) return undecided;
  return { ...split(group, all, candidates[0], options), reason };
}

/** What is a copy of `bookId` when that one stays, by the same measure as {@link decide}. */
export function copiesOf(
  group: DupGroup,
  books: ReadonlyMap<string, BookEntry>,
  bookId: string,
  options: DecideOptions = {},
): Pick<GroupDecision, 'remove' | 'suggested'> {
  const all = candidatesOf(group, books);
  const keep = all.find((c) => c.member.bookId === bookId);
  if (!keep) return { remove: [], suggested: [] };
  const { remove, suggested } = split(group, all, keep, options);
  return { remove, suggested };
}

/** The user keeps `bookId`: every other book of the group is a copy to remove (design 010 E8). */
export function keepManually(
  group: DupGroup,
  books: ReadonlyMap<string, BookEntry>,
  bookId: string,
): GroupDecision {
  const all = candidatesOf(group, books);
  const keep = all.find((c) => c.member.bookId === bookId);
  if (!keep || all.length < 2) return { keep: null, reason: null, remove: [], suggested: [] };
  // the user saw the group and said so: also the copies that only share the name – but not one
  // whose pages were all compared and are others: that takes a mark of its own
  const remove: string[] = [];
  const suggested: string[] = [];
  for (const c of all) {
    if (c === keep) continue;
    const other = comparisonOf(group, c.member, keep.member)?.verdict === 'different';
    const relation = relationBetween(group, c.member, keep.member);
    const unsure = other || isOpen(relation, c.member, keep.member) || losesPages(c, keep);
    (unsure || !removable(relation) ? suggested : remove).push(c.member.bookId);
  }
  return { keep: bookId, reason: 'manual', remove, suggested };
}

/** The job takes such a copy (design 018 C.1). */
export function removable(relation: ReturnType<typeof relationBetween>): boolean {
  return relation !== 'contained' && relation !== 'partial';
}

/** Another scan that is sure enough to be marked unseen (018 E6). */
export function sureScan(copy: Comparison): boolean {
  return copy.cover >= 0.9 && copy.coverOther >= 0.9 && lacksNothing(copy);
}

/** The first folder below the category; '' = the book lies in the category itself. */
function topFolder(book: BookEntry): string {
  const parts = book.relPath.split('/');
  return parts.length > 1 ? parts[0] : '';
}

function sameTopFolder(copy: BookEntry, keep: BookEntry): boolean {
  const [a, b] = [topFolder(copy), topFolder(keep)];
  return a === '' || b === '' || a === b;
}

/** Another scan to mark unseen: not one of another top folder, not the better one of the two. */
function lesserScan(copy: Candidate, keep: Candidate, options: DecideOptions): boolean {
  if (!(options.sameShelf ?? sameTopFolder)(copy.book, keep.book)) return false;
  const [mine, kept] = [medianPixels(copy.member), medianPixels(keep.member)];
  return mine === null || kept === null || kept >= mine * SAME_PIXELS;
}

/** The kept book has every page the copy has – but for a page of the scanner at an end. */
function lacksNothing(copy: Comparison): boolean {
  return !copy.gaps.some((g) => lacking(g.at, g.theirs, g.mine) > 0);
}

/** The kept book has more pages nobody can read than the copy (the job refuses that, too). */
function losesPages(copy: Candidate, keep: Candidate): boolean {
  return brokenPages(keep.member) > brokenPages(copy.member);
}

/** They begin alike, and a cancelled search did not get to comparing the rest. */
function isOpen(relation: ReturnType<typeof relationBetween>, a: DupMember, b: DupMember): boolean {
  return relation === 'similar' && (a.open === true || b.open === true);
}

function split(
  group: DupGroup,
  all: readonly Candidate[],
  keep: Candidate,
  options: DecideOptions,
): Omit<GroupDecision, 'reason'> {
  const remove: string[] = [];
  const suggested: string[] = [];
  for (const c of all) {
    if (c === keep) continue;
    const relation = relationBetween(group, c.member, keep.member);
    const compared = comparisonOf(group, c.member, keep.member);
    let sure = relation === 'identical';
    if (relation === 'similar') {
      sure = options.markSimilar === true && !isOpen(relation, c.member, keep.member);
    }
    if (relation === 'scan' && compared && !losesPages(c, keep)) {
      sure =
        (options.markScan === true && sureScan(compared) && lesserScan(c, keep, options)) ||
        (options.markSimilar === true &&
          lookAlike(c.member, keep.member) &&
          lacksNothing(compared));
    }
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
  /** Groups `toRemove` comes from: in each of them one book stays. */
  groupsToRemove: number;
  /** Copies the rules would remove but that wait for the user. */
  suggested: number;
  /** Groups without a kept book. */
  undecided: number;
  /** Groups with nothing to decide: a book in another one, or parts of it. */
  onlyShown: number;
}

export function summarize(
  groups: readonly DupGroup[],
  decisions: ReadonlyMap<number, GroupDecision>,
  books: ReadonlyMap<string, BookEntry>,
): DupSummary {
  const out: DupSummary = {
    groups: groups.length,
    books: 0,
    toRemove: 0,
    bytes: 0,
    groupsToRemove: 0,
    suggested: 0,
    undecided: 0,
    onlyShown: 0,
  };
  for (const g of groups) {
    out.books += g.members.filter((m) => m.sameAs === undefined).length;
    const d = decisions.get(g.id);
    if (onlyToShow(g)) {
      out.onlyShown++;
      continue;
    }
    if (!d?.keep) {
      out.undecided++;
      continue;
    }
    if (d.remove.length > 0) out.groupsToRemove++;
    out.suggested += d.suggested.length;
    for (const id of d.remove) {
      out.toRemove++;
      out.bytes += books.get(id)?.size ?? 0;
    }
  }
  return out;
}
