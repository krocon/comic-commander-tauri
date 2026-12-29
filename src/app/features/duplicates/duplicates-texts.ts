import {
  DupLeft,
  DupPhase,
  PageGap,
  Relation,
  RemoveWay,
} from '../../core/duplicates/duplicates.models';
import { bytes, num } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import { GroupDecision } from './dup-rules';
import { DUPLICATES_TEXTS_DE } from './duplicates-texts.de';
import { CopyState } from './duplicates.store';

const books = (n: number) => (n === 1 ? '1 book' : `${num(n)} books`);
const groups = (n: number) => (n === 1 ? '1 group' : `${num(n)} groups`);
const copies = (n: number) => (n === 1 ? '1 copy' : `${num(n)} copies`);
const TO: Record<RemoveWay, string> = {
  trash: 'to the trash',
  move: 'to the duplicates folder',
};
const pages = (n: number) => (n === 1 ? '1 page' : `${num(n)} pages`);
const AT: Record<PageGap['at'], string> = {
  start: 'at the start',
  middle: 'in the middle',
  end: 'at the end',
};

/** Texts of the duplicate search (design 010; English = source, German in `duplicates-texts.de.ts`). */
const EN = {
  // actions and menu
  find: 'Find duplicates…',
  // search dialog
  findTitle: 'Find duplicates',
  intro: (category: string) =>
    `Looks for books of “${category}” that are there twice: the same file, the same volume in another scan, file or format, or the same name.`,
  noCategory: 'Open a category with books first.',
  stages: 'Look for',
  stageIdentical: 'Identical files (always)',
  stageSimilar: 'The same first pages in another file or format',
  stageScan: 'The same volume in another scan – compares all pages of likely candidates',
  stageName: 'The same name (Band 01 / Band 1) – a suggestion you confirm',
  markSimilar:
    'Mark copies with the same pages for removal right away (otherwise only identical files – the others you confirm per group)',
  markScan:
    'Mark another scan of the same volume, too, when at least 90 % of the pages agree (only below the same top folder, never the one with larger pages; black and white or another language may look the same)',
  scope: 'Where to look',
  scopeAll: (n: number) => `The whole category (${books(n)})`,
  scopePart: (name: string, n: number) => `Only “${name}” (${books(n)})`,
  threshold: 'How alike the first pages must be',
  thresholds: { strict: 'Very alike', normal: 'Normal', loose: 'Roughly' },
  rulesTitle: 'Which copy stays',
  rulesHint: 'From top to bottom: the first rule that tells the copies apart decides.',
  rule: {
    complete: 'No pages missing',
    noCopyName: 'A name without “copy”',
    nameStyle: 'The preferred name style',
    format: 'The preferred format',
    resolution: 'The larger pages (from 15 %)',
    noExtras: 'No extra pages at the start or end',
    pages: 'More pages',
    shortestPath: 'The shorter path',
    largerFile: 'The larger file',
    newest: 'The newest',
    oldest: 'The oldest',
    hasComicInfo: 'With ComicInfo',
    sameBytes: 'The first of identical files',
    preferred: 'The one in the library',
  } satisfies Record<Exclude<GroupDecision['reason'], 'manual' | null>, string>,
  nameStyle: 'Name style',
  nameStyles: { underscores: 'With underscores (Asterix_01)', spaces: 'With spaces (Asterix 01)' },
  ruleUp: (name: string) => `Move “${name}” up`,
  ruleDown: (name: string) => `Move “${name}” down`,
  formatOrder: 'Formats, the preferred one first',
  formatUp: (name: string) => `Prefer ${name} more`,
  start: 'Search',
  again: 'Search again',
  pause: 'Pause',
  resume: 'Resume',
  cancel: 'Cancel',
  close: 'Close',
  show: (n: number) => `Show ${groups(n)}`,
  phase: {
    listing: 'Listing the books…',
    hashing: 'Comparing files…',
    fingerprinting: 'Comparing first pages…',
    scanning: 'Comparing all pages of the candidates…',
    grouping: 'Sorting out…',
  } satisfies Record<DupPhase, string>,
  starting: 'Starting…',
  progressLabel: 'Progress',
  counts: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  paused: 'Paused',
  none: 'No duplicates found.',
  found: (g: number, b: number) => `${groups(g)} with ${books(b)} found.`,
  /** What the cancelled search did not get to; the shown groups are certain. */
  cancelledNote: (left: DupLeft) => {
    const parts = [
      ...(left.hashing > 0 ? [`${books(left.hashing)} not checked for the same content`] : []),
      ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} not opened`] : []),
      ...(left.scanning === undefined ? ['other scans not looked for'] : []),
      ...(left.scanning ? [`${books(left.scanning)} not compared page by page`] : []),
    ];
    return `The search was cancelled – the result is not complete${parts.length ? `: ${parts.join(', ')}` : ''}. Searching again goes on from there.`;
  },
  duration: (time: string) => `Duration ${time}`,
  /** `Phase 2 of 4 · Duration 1:12:00 · about 40 min left in this phase`. */
  times: (no: number, of: number, time: string, left: string | null) =>
    `Phase ${num(no)} of ${num(of)} · Duration ${time}${left === null ? '' : ` · ${left} left in this phase`}`,
  about: (minutes: number) => {
    if (minutes < 1) return 'less than a minute';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h === 0 ? `about ${m} min` : m === 0 ? `about ${h} h` : `about ${h} h ${m} min`;
  },
  truncatedNote: 'More than 200,000 books – the rest was not looked at.',
  notComparable: (n: number) =>
    `${books(n)} could not be compared by their pages (a title page of one colour).`,
  scanNotComparable: (n: number) =>
    `${books(n)} could not be compared page by page (fewer than 5 pages, too large or broken).`,
  failedBooks: (n: number) => `${books(n)} could not be read.`,
  cachePartly:
    'The search could not remember everything it read – the next one reads some books again.',
  cacheNone: 'The search could not save what it read – the next one starts over.',
  /** A finished search nobody has looked at. */
  toolbarDone: (g: number) => `Duplicates: ${groups(g)}`,
  toolbar: (percent: number | null, left: string | null) =>
    percent === null
      ? 'Duplicates…'
      : `Duplicates ${percent} %${left === null ? '' : ` · ${left}`}`,
  // result view
  viewTitle: (category: string) => `Duplicates · ${category}`,
  summary: (g: number, b: number) => `${groups(g)}, ${books(b)}`,
  /** Over all groups: one book per group stays. */
  toRemove: (n: number, from: number, size: number) =>
    `${num(n)} to remove from ${groups(from)} (${bytes(size)})`,
  suggested: (n: number) => `${num(n)} for you to decide`,
  groupPlan: (remove: number, open: number) =>
    `1 stays, ${num(remove)} to remove${open ? `, ${num(open)} for you to decide` : ''}`,
  undecided: (n: number) => `${num(n)} undecided`,
  groupsLabel: 'Groups',
  copiesLabel: (pos: number, count: number, kind: string) =>
    `Group ${num(pos)} of ${num(count)} · ${kind}`,
  groupOption: (name: string, kind: string, copies: number, state: string) =>
    `${name}, ${kind}, ${books(copies)}, ${state}`,
  groupDecided: 'decided',
  groupUndecided: 'undecided',
  groupNothing: 'nothing to remove',
  groupShown: 'for your information',
  onlyShown: (n: number) => `${num(n)} for your information`,
  kind: {
    identical: 'identical',
    scan: 'same volume',
    similar: 'same first pages',
    contained: 'one in the other',
    partial: 'partly the same',
    name: 'same name',
  } satisfies Record<Relation, string>,
  state: {
    keep: 'Stays',
    remove: 'To be removed',
    suggested: 'A copy? – your call',
    same: 'Same file (another name)',
    open: 'Undecided',
    shown: 'No copy – only shown',
  } satisfies Record<CopyState, string>,
  reason: (rule: string) => `because: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
  reasonManual: 'chosen by you',
  facts: (format: string, size: number) => `${format} · ${bytes(size)}`,
  containerNote: (container: string) => `is ${container} inside`,
  pages,
  perPage: (size: number) => `${bytes(size)} per page`,
  brokenPages: (n: number) => `${pages(n)} cannot be read`,
  medianPixels: (w: number, h: number) => `${num(w)} × ${num(h)} px (median)`,
  /** Against the kept copy, or against the book `name`. */
  cover: (share: number, name: string | null) =>
    `${num(Math.round(share * 100))} % of its pages are in ${name === null ? 'the kept copy' : `“${name}”`}`,
  containedIn: (name: string) => `contained in “${name}”`,
  contains: (name: string) => `contains “${name}”`,
  samePages: 'all pages the same',
  /** Pages in a row that differ: `mine` here, `theirs` in the other book. */
  gap: (at: PageGap['at'], mine: number, theirs: number) =>
    theirs === 0
      ? `${pages(mine)} only here, ${AT[at]}`
      : mine === 0
        ? `${pages(theirs)} missing here, ${AT[at]}`
        : mine === theirs
          ? `${pages(mine)} ${mine === 1 ? 'differs' : 'differ'} ${AT[at]}`
          : `${pages(mine)} here, ${num(theirs)} there, ${AT[at]}`,
  moreGaps: (n: number) => `and ${num(n)} more ${n === 1 ? 'difference' : 'differences'}`,
  pixels: (w: number, h: number) => `${num(w)} × ${num(h)} px`,
  distance: (d: number) => (d === 0 ? 'the reference' : `differs by ${d} of 64`),
  links: (n: number) => `${num(n)} names for this file`,
  keepThis: 'Keep this one',
  mark: 'Remove',
  unmark: 'Do not remove',
  read: 'Read',
  applyRules: 'Apply rules',
  cleanUp: (n: number, from: number, size: number) =>
    n === 0 ? 'Clean up…' : `Clean up ${copies(n)} from ${groups(from)} (${bytes(size)})…`,
  more: 'More…',
  less: 'Less',
  advanced: 'Advanced: what to look for and which copy stays',
  script: 'Export script…',
  rules: 'Rules…',
  help: 'Enter keeps a copy, Space marks one, Delete cleans up the marked copies.',
  webNote:
    'Enter keeps a copy, Space marks one. This server has no folder for duplicates: export a script and run it yourself, or name a folder (server guide, “Cleaning up duplicates”).',
  empty: 'No duplicates left.',
  // confirmation
  dedupeTitle: { trash: 'Clean up duplicates', move: 'Move to the duplicates folder' },
  wayLegend: 'Where to',
  wayTrash: 'To the trash',
  wayMove: 'Into the duplicates folder',
  wayFolder: (path: string) => `Folder: ${path}`,
  wayNoFolder: 'No folder chosen yet.',
  wayFolderHint:
    'An empty folder on the same drive. The path below the category is kept, scans leave the folder out, and you empty it yourself.',
  chooseFolder: 'Choose folder…',
  onlyCertain: (n: number) =>
    `${books(n)} ${n === 1 ? 'is' : 'are'} not included: the server moves only copies with the same bytes or the same pages throughout.`,
  dedupeCovers: (n: number) =>
    `${num(n)} cover ${n === 1 ? 'image' : 'images'} next to them could not go along.`,
  dedupeIntro: (n: number, g: number, size: number, way: RemoveWay) =>
    `${books(n)} from ${groups(g)} go ${TO[way]} (${bytes(size)}), cover images next to them go along. Each one is checked again right before – a file that changed since the search stays.`,
  dedupeKeep: 'stays',
  dedupeRemove: TO,
  dedupeSkippedGroups: (n: number) =>
    `${groups(n)} without a decision ${n === 1 ? 'is' : 'are'} left as ${n === 1 ? 'it is' : 'they are'}.`,
  dedupePartial:
    'The search was cancelled: among the books it did not look at there may be a better copy.',
  dedupeConfirm: (n: number, way: RemoveWay) => `Move ${num(n)} ${TO[way]}`,
  dedupeRunning: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  dedupeDone: (n: number, size: number, way: RemoveWay) =>
    n === 0 ? `Nothing was moved ${TO[way]}.` : `${books(n)} moved ${TO[way]} (${bytes(size)}).`,
  dedupeCancelled: 'Cancelled – the rest stays where it is.',
  dedupeSkipped: (n: number) => `${books(n)} left where ${n === 1 ? 'it is' : 'they are'}:`,
  // the script (design 018 C.4)
  scriptTitle: 'Export a clean-up script',
  scriptIntro: (n: number, size: number) =>
    `A shell script for ${copies(n)} (${bytes(size)}) that you read and run yourself, where the library lies – Comic Commander never runs it. Every step checks the files again.`,
  scriptAction: 'What the script does',
  scriptMove: 'Move the copies into a folder',
  scriptDelete: 'Delete the copies for good',
  scriptTarget: 'Folder for the copies',
  scriptTargetHint: 'Empty or used for this before, as it is called where the script runs.',
  scriptReplace: 'Replace the beginning of the paths',
  scriptReplaceHint:
    'When the library has another name where the script runs – in a container /comics, on the host /mnt/user/Comics.',
  scriptFrom: 'Beginning here',
  scriptTo: 'Beginning there',
  scriptPreview: 'First steps',
  scriptPreviewing: 'Making the preview…',
  scriptMaking: 'Making the script…',
  scriptUnmatched: (n: number) =>
    `${num(n)} ${n === 1 ? 'path begins' : 'paths begin'} differently and ${n === 1 ? 'stays as it is' : 'stay as they are'}.`,
  scriptLeftOut: (n: number) =>
    `${copies(n)} left out: names with control characters cannot stand in a script.`,
  scriptSave: 'Save…',
  scriptDownload: 'Download',
  scriptStore: 'Store on the server',
  scriptCopy: 'Copy',
  scriptSaved: (name: string) => `Saved: ${name}. Run it with: sh <file>`,
  scriptStored: (path: string) =>
    `Stored: ${path} – that is the path in the container; on the host look in the folder mapped to /config. Run it there with: sh <file>`,
  scriptCopied: 'Copied.',
  scriptNotCopied: 'Copying did not work – please use the file.',
};

export type DuplicatesTextsEn = typeof EN;

export const DUPLICATES_TEXTS = translatable('duplicates', EN, { de: DUPLICATES_TEXTS_DE });
