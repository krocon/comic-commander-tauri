import { DedupeSkipped, DupGroup } from '../duplicates/duplicates.models';
import { FsError, FsErrorCode } from '../errors/fs-error';
import { BookEntry } from '../scan/scan.models';

/**
 * DTOs of filing books into the library (design 020) – keep in sync by hand with Rust
 * `jobs/filing.rs` and `filing/layout.rs` (serde camelCase).
 */

/** New books of the import folder, loose books of the library, or folders without books. */
export type FilingSource = 'imports' | 'loose' | 'empty';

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
  /** Empty folders, for display. */
  folders: string[];
  /** Books or folders beyond the limit of one plan. */
  more: number;
  /** Books of the library that could not be compared by their title page. */
  unseen: number;
  /** There is a duplicates folder: an old book may be replaced. */
  canReplace: boolean;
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

/** What the user decided on a plan: books by id, branches by their place in it. */
export interface FilingOrders {
  file: { bookId: string; branch: number }[];
  groups: { keep: string; remove: { bookId: string; relation: 'identical' | 'scan' }[] }[];
  discard: FilingDiscard;
}
