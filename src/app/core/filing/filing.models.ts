import { DedupeSkipped, DupGroup } from '../duplicates/duplicates.models';
import { FsError, FsErrorCode } from '../errors/fs-error';
import { BookEntry } from '../scan/scan.models';

/**
 * DTOs of filing books into the library (design 021) – keep in sync by hand with Rust
 * `jobs/filing.rs`, `jobs/filing/loose.rs` and `filing/layout.rs` (serde camelCase).
 */

/**
 * New books of the import folder, loose books of the library, folders without books, or folders
 * of series that lie in another order than the one wanted (design 022).
 */
export type FilingSource = 'imports' | 'loose' | 'empty' | 'regroup';

/** How series lie in a branch: `a/ab/Series`, `a/Series`, `Series`, or all books in one folder. */
export type FilingShape = 'letters2' | 'letters1' | 'series' | 'flat';

export type FilingStep = 'listing' | 'reading' | 'comparing' | 'planning' | 'folders' | 'filing';

/** A part of the library with an order of its own (often a language); '' = the category itself. */
export interface FilingBranch {
  name: string;
  shape: FilingShape;
}

export interface FilingTarget {
  /** For display only. */
  folder: string;
  new: boolean;
  /** A file of this name is there. */
  taken: boolean;
}

export interface FilingItem {
  book: BookEntry;
  /** The branch it belongs in, when that is certain enough. */
  branch: number | null;
  /** One per branch; `null`: its name says no series. */
  targets: (FilingTarget | null)[];
  /** Why the book stays: it cannot be read. */
  problem?: FsErrorCode;
}

/** A book of the library that is in a group with a new one. */
export interface FilingPartner {
  book: BookEntry;
  branch: number | null;
}

/** A folder whose books belong into another one: the same series (design 023). */
export interface PlanMerge {
  id: string;
  /** For display only, like `to`. */
  from: string;
  to: string;
  books: number;
  /** Of these, how many stay: a file of their name is there. */
  taken: number;
  /** `false`: the names only look alike – nothing happens without a yes. */
  sure: boolean;
}

/** The run with books that can be taken back. */
export interface LastBooks {
  books: number;
  startedMs: number;
}

/** What could be done – nothing has changed yet. */
export interface FilingPlan {
  id: string;
  categoryId: string;
  source: FilingSource;
  branches: FilingBranch[];
  /** The library has no order: this one is proposed for the new folders, nobody chose it. */
  proposed: FilingShape | null;
  items: FilingItem[];
  partners: FilingPartner[];
  groups: DupGroup[];
  /** Empty folders, for display: all of them go. */
  folders: string[];
  /** Of `loose`: folders that go into another one. */
  merges: PlanMerge[];
  /** Of `loose`: the run that can be taken back. */
  last: LastBooks | null;
  /** Of `loose`: the books go back to where the last run took them from. */
  undo: boolean;
  /** Books or folders beyond the limit of one plan. */
  more: number;
  /** Books of the library that could not be compared by their title page. */
  unseen: number;
  /** There is a duplicates folder: an old book may be replaced. */
  canReplace: boolean;
  /** Of `regroup` only. */
  regroup: RegroupPlan | null;
}

/** An order series folders can be brought into. */
export type RegroupShape = Exclude<FilingShape, 'flat'>;

/** A top folder with an order of its own. */
export interface RegroupArea {
  id: string;
  name: string;
  shape: FilingShape;
  books: number;
}

export interface RegroupFolder {
  id: string;
  /** For display only, like `to`. */
  from: string;
  to: string;
  books: number;
  /** Something is at `to`, or on the way there: it stays. */
  taken: boolean;
}

/** The run that can be taken back. */
export interface RegroupLast {
  folders: number;
  /** The top folder; '' = all of the category. */
  area: string;
  shape: FilingShape;
  startedMs: number;
}

/** Series folders, old → new (design 022, = Rust `jobs/filing/regroup.rs`). */
export interface RegroupPlan {
  /** None: the category is one order. */
  areas: RegroupArea[];
  /** The id of the chosen one; `null`: all. */
  area: string | null;
  /** The order wanted; `null`: only what is there was looked at. */
  shape: FilingShape | null;
  /** The folders go back to where the last run took them from. */
  undo: boolean;
  folders: RegroupFolder[];
  /** Folders that lie right already. */
  there: number;
  /** Books beside the folders, folders that are none of a series, the books in them: they stay. */
  loose: number;
  others: number;
  otherBooks: number;
  last: RegroupLast | null;
}

/** What a look at the order of series folders is about; loose books only know `undo`. */
export interface RegroupAsk {
  area: string | null;
  undo: boolean;
}

export type FilingEvent =
  | {
      kind: 'progress';
      step: FilingStep;
      done: number;
      /** 0: not known. */
      total: number;
      currentFile: string | null;
      elapsedMs: number;
      paused: boolean;
    }
  | { kind: 'planned'; plan: FilingPlan }
  | {
      kind: 'done';
      /** Book ids as in the plan. */
      filed: string[];
      replaced: string[];
      discarded: string[];
      skipped: DedupeSkipped[];
      foldersRemoved: number;
      foldersLeft: number;
      coversLeft: number;
      cancelled: boolean;
    }
  | { kind: 'failed'; error: FsError };

/** What happens to a new book the library has already. */
export type FilingDiscard = 'delete' | 'move';

export interface BookInBranch {
  bookId: string;
  branch: number;
}

/** What the user decided on a plan: books by id, branches by their place in it. */
export interface FilingOrders {
  file: BookInBranch[];
  groups: { keep: string; remove: { bookId: string; relation: 'identical' | 'scan' }[] }[];
  discard: FilingDiscard;
  /** Of `regroup`: the ids of the folders to move; of `loose`: those that go into another one. */
  folders?: string[];
  /** Of `loose`: books that get a series by hand. */
  series?: { name: string; books: BookInBranch[] }[];
}
