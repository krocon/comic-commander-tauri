import {
  comparisonOf,
  DupGroup,
  DupMember,
  relationBetween,
} from '../../core/duplicates/duplicates.models';
import {
  FilingDiscard,
  FilingItem,
  FilingOrders,
  FilingPlan,
  FilingTarget,
} from '../../core/filing/filing.models';
import { BookEntry } from '../../core/scan/scan.models';
import {
  brokenPages,
  copiesOf,
  decide,
  DecideOptions,
  DupRule,
  sureScan,
} from '../duplicates/dup-rules';

/**
 * What to do with every book of a plan (design 021 E8–E11) – pure, no Angular, no I/O.
 *
 * {@link suggest} proposes: a new book goes into its folder; one the library has already is
 * discarded; a better one takes the place of the old one – by the rules of the duplicate search
 * („which copy stays?“), but without the rule „shorter path“: the path of a new book says
 * nothing. Whatever is not certain stays where it is and is asked for. {@link settle} turns the
 * suggestions and what the user chose into orders that fit together.
 */
export type Choice =
  { kind: 'stay' } | { kind: 'file'; branch: number } | { kind: 'discard' } | { kind: 'replace' };

/** Why a book has the suggestion it has. */
export type Why =
  /** Not in the library. */
  | 'new'
  /** The library has it. */
  | 'copy'
  /** Better than the one in the library. */
  | 'better'
  /** Perhaps the same as another book. */
  | 'askCopy'
  /** Its part of the library is not certain. */
  | 'askBranch'
  /** Its folder has a file of this name. */
  | 'taken'
  /** Its name says no series. */
  | 'noSeries'
  | 'unreadable';

/** A book that is certainly the same, and how that is known. */
export interface Same {
  bookId: string;
  relation: 'identical' | 'scan';
  /** It lacks no page of this one: only then this one may be deleted (the server asks, too). */
  whole: boolean;
}

export interface FilingRow {
  item: FilingItem;
  why: Why;
  /** The book it is (perhaps) the same as. */
  other: BookEntry | null;
  suggested: Choice;
  /** Books that are certainly the same. */
  same: readonly Same[];
  /**
   * The books it may be discarded against: the one it was judged against, shown to the user, or
   * one with the same bytes – never just any other scan (review 021 #1).
   */
  against: readonly Same[];
  /** The book of the library whose place it can take: another scan – the same bytes gain nothing. */
  replaces: string | null;
  canDiscard: boolean;
}

export interface FilingRules {
  rules: readonly DupRule[];
  options: DecideOptions;
  discard: FilingDiscard;
}

const STAY: Choice = { kind: 'stay' };

/** What decides for one group; the books in it that are missing here are new. */
interface Verdict {
  why: 'copy' | 'better' | 'askCopy';
  other: string | null;
}

/** They are, or may be, the same book: not when all pages were compared and are others. */
function maybeSame(group: DupGroup, a: DupMember, b: DupMember): boolean {
  if (a.sameAs === b.bookId || b.sameAs === a.bookId) return true;
  const relation = relationBetween(group, a, b);
  if (relation === 'contained' || relation === 'partial') return false;
  return comparisonOf(group, a, b)?.verdict !== 'different';
}

/** The books of a group that are certainly the same as `m` (another name of its file is not). */
function certainlySame(group: DupGroup, m: DupMember): Same[] {
  if (m.sameAs !== undefined) return [];
  return group.members.flatMap((o): Same[] => {
    const relation = relationBetween(group, m, o);
    if (o === m || o.sameAs !== undefined) return [];
    if (relation === 'identical') return [{ bookId: o.bookId, relation, whole: true }];
    if (relation !== 'scan') return [];
    const compared = comparisonOf(group, m, o);
    return [
      {
        bookId: o.bookId,
        relation,
        whole: brokenPages(o) === 0 && compared !== null && sureScan(compared),
      },
    ];
  });
}

function judge(
  group: DupGroup,
  books: ReadonlyMap<string, BookEntry>,
  isNew: (id: string) => boolean,
  { rules, options }: FilingRules,
): Map<string, Verdict> {
  const out = new Map<string, Verdict>();
  const members = group.members.filter((m) => books.has(m.bookId));
  const old = members.filter((m) => !isNew(m.bookId));
  const fresh = members.filter((m) => isNew(m.bookId));
  const usable = rules.filter((r) => r.kind !== 'shortestPath');
  let keep = decide(group, books, usable, options).keep;
  // the same bytes: whatever its name, the one in the library stays where it is
  const twin = (m: DupMember) =>
    m.exact === undefined ? undefined : old.find((o) => o.exact === m.exact && !o.sameAs);
  const kept = members.find((m) => m.bookId === keep);
  if (kept && isNew(kept.bookId)) keep = twin(kept)?.bookId ?? keep;
  const sure = new Set(keep ? copiesOf(group, books, keep, options).remove : []);
  for (const m of fresh) {
    const id = m.bookId;
    const same = certainlySame(group, m).map((s) => s.bookId);
    const like = (o: DupMember) => o !== m && maybeSame(group, m, o);
    const certain = (o: DupMember) => same.includes(o.bookId);
    const other = old.find(certain) ?? old.find(like) ?? fresh.find(certain) ?? fresh.find(like);
    const exact = m.sameAs === undefined ? twin(m) : undefined;
    if (exact) {
      out.set(id, { why: 'copy', other: exact.bookId });
    } else if (id === keep) {
      const beaten = old.find((o) => sure.has(o.bookId) && same.includes(o.bookId));
      const unsure = old.find(certain) ?? old.find(like);
      if (beaten) out.set(id, { why: 'better', other: beaten.bookId });
      else if (unsure) out.set(id, { why: 'askCopy', other: unsure.bookId });
    } else if (keep && sure.has(id) && same.includes(keep)) {
      out.set(id, { why: 'copy', other: keep });
    } else if (other) {
      out.set(id, { why: 'askCopy', other: other.bookId });
    }
  }
  return out;
}

/** The place of a book nobody has yet. */
function place(item: FilingItem): { why: Why; suggested: Choice } {
  if (item.problem) return { why: 'unreadable', suggested: STAY };
  if (item.targets.every((t) => t === null)) return { why: 'noSeries', suggested: STAY };
  if (item.branch === null) return { why: 'askBranch', suggested: STAY };
  const target = item.targets[item.branch];
  if (!target) return { why: 'noSeries', suggested: STAY };
  if (target.taken) return { why: 'taken', suggested: STAY };
  return { why: 'new', suggested: { kind: 'file', branch: item.branch } };
}

/** A suggestion for every book of the plan, in its order. */
export function suggest(plan: FilingPlan, rules: FilingRules): FilingRow[] {
  const items = new Map(plan.items.map((i) => [i.book.id, i] as const));
  const partners = new Map(plan.partners.map((p) => [p.book.id, p] as const));
  const books = new Map<string, BookEntry>();
  for (const [id, i] of items) if (!i.problem) books.set(id, i.book);
  for (const [id, p] of partners) books.set(id, p.book);
  const branchOf = (b: BookEntry) => items.get(b.id)?.branch ?? partners.get(b.id)?.branch ?? null;
  const options: DecideOptions = {
    ...rules.options,
    prefer: new Set(partners.keys()),
    // another language has the same pictures: only within one branch, and only a known one
    sameShelf: (a, b) => {
      const branch = branchOf(a);
      return branch !== null && branch === branchOf(b);
    },
  };
  const verdicts = new Map<string, Verdict>();
  const same = new Map<string, Same[]>();
  const isNew = (id: string) => items.has(id);
  for (const group of plan.groups) {
    const judged = judge(group, books, isNew, { ...rules, options });
    for (const [id, v] of judged) verdicts.set(id, v);
    for (const m of group.members) {
      if (!isNew(m.bookId) || !books.has(m.bookId)) continue;
      same.set(
        m.bookId,
        certainlySame(group, m).filter((s) => books.has(s.bookId)),
      );
    }
  }
  const mayDiscard = rules.discard === 'delete' || plan.canReplace;
  return plan.items.map((item) => {
    const id = item.book.id;
    const alike = same.get(id) ?? [];
    const v = verdicts.get(id);
    // the judged book first, then the same bytes
    const judged = alike.filter((s) => s.bookId === v?.other);
    const twins = alike.filter((s) => s.relation === 'identical' && s.bookId !== v?.other);
    const against = [...judged, ...twins].filter((s) => s.whole || rules.discard === 'move');
    const canDiscard = mayDiscard && against.length > 0;
    const replaces = plan.canReplace
      ? (alike.find((s) => !isNew(s.bookId) && s.relation === 'scan')?.bookId ?? null)
      : null;
    const row = { item, same: alike, against, canDiscard };
    if (!v) return { ...row, other: null, replaces, ...place(item) };
    const other = v.other ? (books.get(v.other) ?? null) : null;
    let suggested = STAY;
    if (v.why === 'copy' && canDiscard) suggested = { kind: 'discard' };
    if (v.why === 'better' && plan.canReplace) suggested = { kind: 'replace' };
    return {
      ...row,
      why: v.why,
      other,
      replaces: v.why === 'better' && plan.canReplace ? v.other : replaces,
      suggested,
    };
  });
}

export function sameChoice(a: Choice, b: Choice): boolean {
  return a.kind === b.kind && (a.kind !== 'file' || a.branch === (b as { branch: number }).branch);
}

/** Where a book goes when it is filed in `branch`; `null`: it cannot be. */
export function targetOf(item: FilingItem, branch: number): FilingTarget | null {
  const target = item.targets[branch] ?? null;
  return !item.problem && target && !target.taken ? target : null;
}

export interface Settled {
  /** What happens to a book – not always what was chosen: one place takes one book. */
  choices: ReadonlyMap<string, Choice>;
  orders: FilingOrders;
  file: number;
  replace: number;
  discard: number;
  stay: number;
  /** Folders that are made for the filed books. */
  newFolders: number;
}

/** Orders that fit together, from the suggestions and what the user chose instead. */
export function settle(
  rows: readonly FilingRow[],
  chosen: ReadonlyMap<string, Choice>,
  discard: FilingDiscard,
): Settled {
  const choices = new Map<string, Choice>();
  const places = new Set<string>();
  const beaten = new Map<string, string>();
  const newFolders = new Set<string>();
  const byId = new Map(rows.map((r) => [r.item.book.id, r] as const));
  for (const row of rows) {
    const id = row.item.book.id;
    let choice = chosen.get(id) ?? row.suggested;
    if (choice.kind === 'file') {
      const target = targetOf(row.item, choice.branch);
      const key = target && `${target.folder}\n${row.item.book.name.toLowerCase()}`;
      if (!target || !key || places.has(key)) choice = STAY;
      else {
        places.add(key);
        if (target.new) newFolders.add(target.folder);
      }
    } else if (choice.kind === 'replace') {
      if (row.replaces === null || beaten.has(row.replaces)) choice = STAY;
      else beaten.set(row.replaces, id);
    } else if (choice.kind === 'discard' && !row.canDiscard) {
      choice = STAY;
    }
    choices.set(id, choice);
  }
  const removes = new Map<string, FilingOrders['groups'][number]['remove']>();
  const remove = (keep: string, bookId: string, relation: Same['relation']) =>
    removes.set(keep, [...(removes.get(keep) ?? []), { bookId, relation }]);
  // a copy goes only against a book that stays, and only one it may go against – else it stays
  const stays = (id: string) =>
    byId.has(id) ? choices.get(id)?.kind !== 'discard' : !beaten.has(id);
  for (const row of rows) {
    const id = row.item.book.id;
    if (choices.get(id)?.kind !== 'discard') continue;
    // the book it goes against is replaced: then against the one that takes its place
    const heirs = row.against.map((s) => beaten.get(s.bookId));
    const keep =
      row.against.find((s) => stays(s.bookId)) ??
      row.same.find((s) => heirs.includes(s.bookId) && (s.whole || discard === 'move'));
    if (keep) remove(keep.bookId, id, keep.relation);
    else choices.set(id, STAY);
  }
  for (const [old, id] of beaten) {
    const copy = byId.get(id)?.same.find((s) => s.bookId === old);
    if (copy) remove(id, old, copy.relation);
  }
  const count = (kind: Choice['kind']) =>
    [...choices.values()].filter((c) => c.kind === kind).length;
  return {
    choices,
    orders: {
      file: [...choices].flatMap(([bookId, c]) =>
        c.kind === 'file' ? [{ bookId, branch: c.branch }] : [],
      ),
      groups: [...removes].map(([keep, list]) => ({ keep, remove: list })),
      discard,
    },
    file: count('file'),
    replace: count('replace'),
    discard: count('discard'),
    stay: count('stay'),
    newFolders: newFolders.size,
  };
}
