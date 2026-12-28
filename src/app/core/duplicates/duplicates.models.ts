import { FsError, FsErrorCode } from '../errors/fs-error';

/**
 * DTOs of the duplicate search and of removing copies (design 010) – keep in sync by hand with
 * Rust `duplicates/model.rs` and `jobs/dedupe.rs` (serde camelCase).
 */

/** Differing bits of 64 allowed between two pages (stage "similar"): default and most. */
export const DEFAULT_THRESHOLD = 8;
export const MAX_THRESHOLD = 16;

/** Which stages run. Identical files are always found. */
export interface DupOptions {
  /** Stage 2: the same pages in another file or format. */
  similar: boolean;
  /** Stage 3 (design 018): the same volume in another scan – candidates are read whole. */
  scan: boolean;
  /** Stage 4: the same normalised name (a suggestion). */
  name: boolean;
  /** 0–16, default 8; more counts as 16. */
  threshold: number;
}

/**
 * How two books belong together, strongest first. `scan`: the same volume, all pages compared
 * (design 018); `contained`: one is in the other (a volume in a complete edition); `partial`:
 * they share a part. The last two are never a copy – only shown.
 */
export type Relation = 'identical' | 'scan' | 'similar' | 'contained' | 'partial' | 'name';

/** What the comparison of all pages of two books says. */
export type Verdict = 'same' | 'contained' | 'partial' | 'different';

/** Pages in a row that only one of two books has (or that differ): `a` of the first, `b` of the second. */
export interface PageGap {
  at: 'start' | 'middle' | 'end';
  a: number;
  b: number;
  /** The first page of the gap in each book, from 1. */
  pageA: number;
  pageB: number;
}

/** Two books compared page by page; books with the same bytes are represented by one of them. */
export interface DupPair {
  a: string;
  b: string;
  verdict: Verdict;
  /** 0–1: how many of its pages the other book has too. */
  coverA: number;
  coverB: number;
  gaps: PageGap[];
}

/** The container of a book by content (a `.cbr` that is a ZIP says `zip`). */
export type DupContainer = 'zip' | 'rar' | '7z' | 'tar' | 'pdf';

/**
 * One book of a group. Size, date, path, format and ComicInfo are in the `BookEntry` of the
 * category (same id) – they are not sent twice.
 */
export interface DupMember {
  bookId: string;
  /** The strongest relation of this book to the group. */
  relation: Relation;
  /** Books of a group with the same number are of the same size, beginning and end; the bytes are compared before one goes. */
  exact?: number;
  /**
   * Another name of the same file (hard link, link to the book): the id of the book that
   * stands for the file. Never a copy of it – it cannot be removed against that book.
   */
  sameAs?: string;
  /** Hard links of the file, when more than one. */
  links?: number;
  container?: DupContainer;
  /** From the fingerprint (stage "similar" only): pages, pixels of the title page. */
  pages?: number;
  width?: number;
  height?: number;
  /**
   * Stage "similar": largest page distance to the centre of its look-alikes (the centre has 0).
   */
  distance?: number;
  /** Two books of a group with the same number begin with the same pages (`similar`). */
  look?: number;
  /** Read whole: the median size of its pages. */
  medianWidth?: number;
  medianHeight?: number;
  /** Read whole: pages nobody can read; missing: none. */
  broken?: number;
  /** A cancelled search did not get to reading it whole: `similar` says only how it begins. */
  open?: boolean;
}

export interface DupGroup {
  /** 1, 2, … in the order of the result. */
  id: number;
  /** The weakest link: the relation that holds between any two members (`identical` only when all have the same bytes). */
  kind: Relation;
  members: DupMember[];
  /** The books of the group that were compared as a whole. */
  pairs?: DupPair[];
}

export type DupPhase = 'listing' | 'hashing' | 'fingerprinting' | 'scanning' | 'grouping';

export interface DupStats {
  /** Books looked at. */
  books: number;
  /** Files read for a hash in this run. */
  hashed: number;
  /** Books opened for a fingerprint in this run. */
  fingerprinted: number;
  /** Files whose hash or fingerprint came from the cache instead. */
  fromCache: number;
  /** Books without a fingerprint because their title page is (almost) one colour. */
  notComparable: number;
  /** Candidates read whole in this run. */
  scanned: number;
  /** Candidates that could not be compared as a whole (too few pages, too large, broken). */
  scanNotComparable: number;
  /** More than 200 000 books: the rest was not looked at. */
  truncated: boolean;
  /** What a cancelled run did not get to (design 018); all 0 after a full one. */
  left: DupLeft;
  /**
   * What is left of the work of this search (design 020): `partly` – the next one reads some books
   * again, `none` – it starts over.
   */
  cacheKept: 'all' | 'partly' | 'none';
}

/** Books a cancelled search did not look at, per stage. */
export interface DupLeft {
  /** Not compared with the books of the same size. */
  hashing: number;
  /** Not opened for a fingerprint. */
  fingerprinting: number;
  /** Candidates not read whole; missing: the stage never began, nobody knows how many. */
  scanning?: number;
}

/** A book that could not be read (the run went on). */
export interface DupError {
  relPath: string;
  code: FsErrorCode;
}

export type DupEvent =
  | {
      kind: 'progress';
      phase: DupPhase;
      done: number;
      total: number;
      /** `relPath` of a book in work. */
      currentFile?: string;
      /** Working time, pauses not counted. */
      elapsedMs: number;
      paused: boolean;
      /** The phase is number `phaseNo` of `phases`. */
      phaseNo: number;
      phases: number;
      /** Time left in **this phase**; missing while it would be a guess, and while paused. */
      remainingMs?: number;
    }
  | {
      kind: 'done';
      /** After a cancel: the groups that were certain by then (design 018). */
      groups: DupGroup[];
      stats: DupStats;
      /** Some stage did not get to its end (`stats.left`). */
      cancelled: boolean;
      /** Working time of the run, pauses not counted. */
      elapsedMs: number;
      errorList: DupError[];
    }
  | { kind: 'failed'; error: FsError };

/** The result of the last search as a server keeps it (= Rust `KeptSearch`). */
export interface KeptSearch {
  categoryId: string;
  threshold: number;
  result: Extract<DupEvent, { kind: 'done' }>;
}

/** Two books as one of them sees it: `mine` are pages of the first, `theirs` of the second. */
export interface Comparison {
  verdict: Verdict;
  /** 0–1: how many pages of the first book the second has. */
  cover: number;
  coverOther: number;
  gaps: { at: PageGap['at']; mine: number; theirs: number }[];
}

/** What the page comparison says about `x` against `y`; `null` = not compared (or the same bytes). */
export function comparisonOf(group: DupGroup, x: DupMember, y: DupMember): Comparison | null {
  const stands = (m: DupMember, id: string) =>
    m.bookId === id ||
    (m.exact !== undefined &&
      group.members.some((other) => other.bookId === id && other.exact === m.exact));
  for (const p of group.pairs ?? []) {
    if (stands(x, p.a) && stands(y, p.b)) {
      return {
        verdict: p.verdict,
        cover: p.coverA,
        coverOther: p.coverB,
        gaps: p.gaps.map((g) => ({ at: g.at, mine: g.a, theirs: g.b })),
      };
    }
    if (stands(x, p.b) && stands(y, p.a)) {
      return {
        verdict: p.verdict,
        cover: p.coverB,
        coverOther: p.coverA,
        gaps: p.gaps.map((g) => ({ at: g.at, mine: g.b, theirs: g.a })),
      };
    }
  }
  return null;
}

/** Begin with the same pages (stage "similar"). */
export function lookAlike(a: DupMember, b: DupMember): boolean {
  return a.look !== undefined && a.look === b.look;
}

/**
 * The relation between two books of one group (design 010 E5, 018) – what the job that removes
 * a copy checks again against the book that stays: the same `exact` number → the bytes; all
 * pages compared → what that said; the same `look` → the first pages; else the name.
 */
export function relationBetween(group: DupGroup, a: DupMember, b: DupMember): Relation {
  if (a.exact !== undefined && a.exact === b.exact) return 'identical';
  const verdict = comparisonOf(group, a, b)?.verdict;
  if (verdict === 'same') return 'scan';
  if (verdict === 'contained' || verdict === 'partial') return verdict;
  // begin alike and go on differently: no copy
  if (lookAlike(a, b)) return verdict === 'different' ? 'partial' : 'similar';
  return 'name';
}

/**
 * The book whose pages the search read for `m`: the first one with the same size, beginning and
 * end. `undefined`: `m` itself was read, or nothing else stands for it.
 */
export function readFor(group: DupGroup, m: DupMember): DupMember | undefined {
  if (m.exact === undefined) return undefined;
  const first = group.members.find((o) => o.exact === m.exact && o.sameAs === undefined);
  return first === m ? undefined : first;
}

/**
 * The group without the books that are gone. A pair whose representative is gone goes on with
 * another book of the same bytes.
 */
export function liveGroup(group: DupGroup, live: (bookId: string) => boolean): DupGroup {
  const members = group.members.filter((m) => live(m.bookId));
  if (members.length === group.members.length) return group;
  const standIn = (id: string): string | undefined => {
    if (live(id)) return id;
    const exact = group.members.find((m) => m.bookId === id)?.exact;
    return exact === undefined
      ? undefined
      : members.find((m) => m.exact === exact && m.sameAs === undefined)?.bookId;
  };
  const pairs = (group.pairs ?? []).flatMap((p) => {
    const [a, b] = [standIn(p.a), standIn(p.b)];
    return a && b ? [{ ...p, a, b }] : [];
  });
  return { ...group, members, pairs };
}

/** A book as the result showed it (from its `BookEntry`). */
export interface ShownBook {
  bookId: string;
  size: number;
  /** Without a time a change cannot be seen: such a book is never removed. */
  modifiedMs: number | null;
}

/** A copy to remove and how it belongs to the book that stays. */
export interface RemoveCopy extends ShownBook {
  relation: Relation;
  /** The book of the same `exact` number the search read instead (see `readFor`). */
  twin?: { bookId: string; size: number };
}

export interface DedupeGroup {
  /** The book that stays – never touched. */
  keep: ShownBook;
  remove: RemoveCopy[];
}

/** A copy that was left where it is (`duplicate_changed`, `not_found`, `unknown_book`, `trash_failed` …). */
export interface DedupeSkipped {
  bookId: string;
  code: FsErrorCode;
}

export type DedupeEvent =
  | { kind: 'progress'; done: number; total: number; bytesFreed: number; paused: boolean }
  | {
      kind: 'done';
      removed: string[];
      skipped: DedupeSkipped[];
      /** Cover images next to removed books that could not go along. */
      coversLeft: number;
      cancelled: boolean;
    }
  | { kind: 'failed'; error: FsError };

/** Where copies go (design 018 C): the trash of the desktop, or the duplicates folder. */
export type RemoveWay = 'trash' | 'move';

/** What a server moves (= Rust `dedupe::only_certain`): copies whose bytes or pages all agree. */
export function isCertain(relation: Relation): boolean {
  return relation === 'identical' || relation === 'scan';
}

/** The clean-up script (= Rust `script::Options`). */
export interface ScriptOptions {
  action: 'move' | 'delete';
  /** The folder the copies go to, as it is called where the script runs. */
  target: string;
  /** „Replace the beginning of the paths“: a container knows the library by another name. */
  replace: { from: string; to: string } | null;
}

/** = Rust `script::Script`. */
export interface DupScript {
  /** The whole script – or, as a preview, its first steps. */
  text: string;
  copies: number;
  bytes: number;
  /** Copies left out: names that cannot stand in a script. */
  skipped: number;
  /** Paths without the beginning to replace. */
  unmatched: number;
  size: number;
}
