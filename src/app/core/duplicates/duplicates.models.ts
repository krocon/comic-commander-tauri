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
  /** Stage 3: the same normalised name (a suggestion). */
  name: boolean;
  /** 0–16, default 8; more counts as 16. */
  threshold: number;
}

/** How two books belong together, strongest first. */
export type Relation = 'identical' | 'similar' | 'name';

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
  /** Books of a group with the same number have the same bytes. */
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
   * Stage "similar": largest page distance to the centre of the group (the centre has 0). Two
   * books of a group that both have it are `similar` to each other.
   */
  distance?: number;
}

export interface DupGroup {
  /** 1, 2, … in the order of the result. */
  id: number;
  /** The strongest relation all members share (`identical` only when all have the same bytes). */
  kind: Relation;
  members: DupMember[];
}

export type DupPhase = 'listing' | 'hashing' | 'fingerprinting' | 'grouping';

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
  /** More than 200 000 books: the rest was not looked at. */
  truncated: boolean;
  /** What a cancelled run did not get to (design 018); all 0 after a full one. */
  left: DupLeft;
}

/** Books a cancelled search did not look at, per stage. */
export interface DupLeft {
  /** Not compared byte by byte with the books of the same size. */
  hashing: number;
  /** Not opened for a fingerprint. */
  fingerprinting: number;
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

/**
 * The relation between two books of one group (design 010 E5) – what the job that removes a
 * copy checks again against the book that stays: the same `exact` number → the bytes; both with
 * a `distance` → the pages; else the name.
 */
export function relationBetween(a: DupMember, b: DupMember): Relation {
  if (a.exact !== undefined && a.exact === b.exact) return 'identical';
  if (a.distance !== undefined && b.distance !== undefined) return 'similar';
  return 'name';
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
  | { kind: 'done'; removed: string[]; skipped: DedupeSkipped[]; cancelled: boolean }
  | { kind: 'failed'; error: FsError };
