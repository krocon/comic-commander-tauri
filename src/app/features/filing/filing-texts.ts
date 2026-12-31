import type { FsErrorCode } from '../../core/errors/fs-error';
import type {
  FilingBranch,
  FilingDiscard,
  FilingShape,
  FilingSource,
  FilingStep,
} from '../../core/filing/filing.models';
import { num as n } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import type { Why } from './filing-rules';
import { FILING_TEXTS_DE } from './filing-texts.de';

/** Texts of filing books (design 021–023; English = source, German in `filing-texts.de.ts`). */
const books = (count: number) => (count === 1 ? '1 book' : `${n(count)} books`);
const folders = (count: number) => (count === 1 ? '1 folder' : `${n(count)} folders`);

const EN = {
  title: {
    imports: 'Import new comics',
    loose: 'Group loose comics',
    empty: 'Remove empty folders',
    regroup: 'Regroup comics',
  } satisfies Record<FilingSource, string>,
  intro: {
    imports: 'Looks at the books in the import folder and proposes a place for each of them.',
    loose:
      'Looks for books that lie beside the folders of the library, or each volume in a folder of its own (“Godzilla 01”, “Godzilla 02”), and proposes a folder.',
    empty: 'Looks for folders without any file in them.',
    regroup:
      'Brings the folders of the series into another order. Whole folders move, with everything in them; their names stay.',
  } satisfies Record<FilingSource, string>,
  nothingChanges: 'Nothing changes until you say so.',
  importFolder: (dir: string) => `Import folder: ${dir}`,
  look: 'Look',
  lookAgain: 'Look again',
  lookCancelled: 'Cancelled – nothing was changed.',
  keptPlan: 'This plan was made before the page was loaded. Look again to include newer books.',
  step: {
    listing: 'Listing the books…',
    reading: 'Reading the new books…',
    comparing: 'Comparing with the library…',
    planning: 'Choosing the folders…',
    folders: 'Looking for empty folders…',
    filing: 'Moving…',
  } satisfies Record<FilingStep, string>,
  counts: (done: number, total: number) =>
    total > 0 ? `${n(done)} of ${n(total)}` : done > 0 ? n(done) : '',
  progressLabel: 'Progress',
  paused: 'Paused',
  pause: 'Pause',
  resume: 'Resume',
  cancel: 'Cancel',
  close: 'Close',
  nothing: {
    imports: 'The import folder holds no books.',
    loose: 'All books lie in the folders of the library.',
    empty: 'There are no empty folders.',
    regroup: 'All series folders lie in this order already.',
  } satisfies Record<FilingSource, string>,
  // --- the plan ---
  layoutLabel: 'New folders',
  layout: {
    auto: 'As the library has them',
    letters2: 'a/ab/Series',
    letters1: 'a/Series',
    series: 'Series',
    flat: 'No folders',
  } satisfies Record<'auto' | FilingShape, string>,
  proposed: (shape: string) =>
    `The library has no folders to learn an order from. Proposed: ${shape} – choose another one above.`,
  order: (branches: string) => `Recognised order: ${branches}`,
  branch: (b: FilingBranch, shape: string) => (b.name ? `${b.name} (${shape})` : shape),
  discardLabel: 'New copies of books that are there',
  discard: {
    delete: 'Delete for good',
    move: 'Move to the duplicates folder',
  } satisfies Record<FilingDiscard, string>,
  why: {
    new: 'New',
    copy: 'In the library already',
    better: 'Better than the one in the library',
    askCopy: 'Perhaps in the library already',
    askBranch: 'Where do they belong?',
    taken: 'Another file has this name there',
    noSeries: 'The name says no series',
    unreadable: 'Cannot be read',
  } satisfies Record<Why, string>,
  whyHint: {
    new: '',
    copy: '',
    better: 'They take the place of the old one, which moves to the duplicates folder.',
    askCopy: 'Nothing happens to them unless you choose something.',
    askBranch: 'Nothing happens to them unless you choose something.',
    taken: 'They stay where they are.',
    noSeries: 'Put them into a folder with the name of the series and look again.',
    unreadable: 'They stay where they are.',
  } satisfies Record<Why, string>,
  needsDuplicates:
    'Only a server with a folder for duplicates (CC_DUPLICATES_MOVE_DIR) replaces a book.',
  allTo: 'All of these',
  pages: (count: number) => (count === 1 ? '1 page' : `${n(count)} pages`),
  sameAs: (path: string) => `same as ${path}`,
  maybeSameAs: (path: string) => `like ${path}`,
  whatWith: (name: string) => `What happens to ${name}`,
  stay: 'Leave it where it is',
  fileIn: (folder: string, isNew: boolean) => `→ ${folder || '/'}${isNew ? ' (new folder)' : ''}`,
  discardIt: { delete: 'Delete it', move: 'To the duplicates' } satisfies Record<
    FilingDiscard,
    string
  >,
  replaceIt: 'Replace the old one',
  showMore: (count: number) => `Show ${n(count)} more`,
  more: (count: number) => `${n(count)} more come with the next look.`,
  unseen: (count: number) =>
    `The covers of ${books(count)} in the library are not known: a copy of them is only noticed by its name. “Generate thumbnails” helps.`,
  mountPoints:
    'The place of a drive that is not mounted at the moment looks empty, too: check the list for one.',
  folderCount: (count: number) => `Empty, with the empty folders in them: ${folders(count)}`,
  emptyToo: 'Empty folders are removed, too.',
  // --- loose books, more than one at a time (design 023) ---
  intoSeries: 'Into the folder of their series',
  merges: 'Folders of the same series',
  mergesHint: 'Their books go into one folder; a book whose file name is taken there stays.',
  nearly: 'Perhaps the same series',
  seriesHint:
    'Choose the books of one series and type its name: they go into its folder – the one that is there, or a new one.',
  seriesName: 'Name of the series',
  giveSeries: 'Assign',
  clearSeries: 'Clear',
  filterBooks: 'Filter the books',
  lastBooks: (count: number, when: string) => `Last run: ${books(count)}, ${when}.`,
  undoingBooks: 'The books go back to where the last run took them from.',
  // --- series folders in another order (design 022) ---
  regroupHint: (command: string) =>
    `Books of the same series are not put together here. “${command}” does that.`,
  areaLabel: 'Part of the library',
  wholeCategory: 'The whole category',
  area: (name: string, count: number) => `${name} (${books(count)})`,
  shapeLabel: 'New order',
  chooseShape: 'Please choose',
  askShape: 'Choose the new order: the list of folders comes next, before anything moves.',
  lastRun: (count: number, area: string, shape: string, when: string) =>
    `Last run: ${folders(count)}${area ? ` of ${area}` : ''} to ${shape}, ${when}.`,
  undo: 'Undo…',
  undoing: 'The folders go back to where the last run took them from.',
  notBack: 'Not back',
  nothingBack: 'Nothing of the last run can be taken back.',
  filterFolders: 'Filter the folders',
  allFolders: 'All',
  moveFolder: (from: string, to: string) => `Move ${from} to ${to}`,
  bookCount: (count: number) => books(count),
  takenFolder: (count: number) => `${books(count)} – something is there already, so it stays`,
  regroupSummary: (count: number, bookCount: number) =>
    count === 0 ? 'No folder is chosen.' : `${folders(count)} with ${books(bookCount)} to move`,
  regroupStays: 'What stays as it is',
  there: (count: number) =>
    count === 1 ? '1 folder lies right already' : `${n(count)} folders lie right already`,
  loose: (count: number) => (count === 1 ? '1 loose book' : `${n(count)} loose books`),
  others: (count: number, bookCount: number) =>
    `${count === 1 ? '1 other folder' : `${n(count)} other folders`} with ${books(bookCount)}`,
  regrouped: (count: number) =>
    count === 1 ? '1 series folder moved.' : `${n(count)} series folders moved.`,
  emptyGone: (count: number) => `Empty folders removed: ${n(count)}.`,
  skippedFolders: (count: number) => `Left where they are: ${folders(count)}`,
  unknownFolder: 'A folder',
  folderBecause: {
    already_exists: 'Something with this name is there already.',
    not_found: 'The folder is gone.',
    plan_expired: 'The folder has changed since the look.',
    other_drive: 'It would go to another drive – folders are only moved, never copied.',
    move_failed: 'The folder could not be moved.',
  } satisfies Partial<Record<FsErrorCode, string>> as Partial<Record<FsErrorCode, string>>,
  // --- carrying it out ---
  summary: (file: number, newFolders: number, replace: number, stay: number) =>
    [
      file ? `${books(file)} to file${newFolders ? ` (new: ${folders(newFolders)})` : ''}` : '',
      replace ? `${books(replace)} to replace` : '',
      stay ? `${books(stay)} ${stay === 1 ? 'stays' : 'stay'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  deletes: (count: number) =>
    count === 1
      ? '1 new copy is deleted from the import folder for good.'
      : `${n(count)} new copies are deleted from the import folder for good.`,
  moves: (count: number) =>
    count === 1
      ? '1 new copy moves to the duplicates folder.'
      : `${n(count)} new copies move to the duplicates folder.`,
  apply: {
    books: 'Carry out',
    regroup: 'Move the folders',
    back: 'Move them back',
    folders: (count: number) => `Remove ${folders(count)}`,
  },
  done: (filed: number, replaced: number, discarded: number) =>
    [
      `${books(filed)} filed`,
      replaced ? `${n(replaced)} replaced` : '',
      discarded ? `${discarded === 1 ? '1 copy' : `${n(discarded)} copies`} discarded` : '',
    ]
      .filter(Boolean)
      .join(', ') + '.',
  foldersRemoved: (count: number) => `Removed: ${folders(count)}.`,
  foldersLeft: (count: number) => `Not empty any more, so they stay: ${folders(count)}.`,
  stopped: 'Cancelled – the rest was left alone.',
  coversLeft: (count: number) => `${n(count)} cover images could not go along.`,
  skipped: (count: number) => `Left where they are: ${books(count)}`,
  unknownBook: 'A book',
  /** Where the general text of an error speaks of the duplicates folder. */
  skippedBecause: {
    already_exists: 'There is a file with this name already.',
    duplicate_changed: 'The file has changed since the look, or is no copy after all.',
    other_drive: 'It is on another drive – files are only moved, never copied.',
  } satisfies Partial<Record<FsErrorCode, string>> as Partial<Record<FsErrorCode, string>>,
  toolbar: (percent: number | null) => (percent === null ? 'Filing…' : `Filing ${percent} %`),
};

export type FilingTextsEn = typeof EN;

export const FILING_TEXTS = translatable('filing', EN, { de: FILING_TEXTS_DE });
