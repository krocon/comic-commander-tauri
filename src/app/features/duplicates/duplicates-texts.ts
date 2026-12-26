import { DupLeft, DupPhase, Relation } from '../../core/duplicates/duplicates.models';
import { bytes, num } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import { RuleKind } from './dup-rules';
import { DUPLICATES_TEXTS_DE } from './duplicates-texts.de';
import { CopyState } from './duplicates.store';

const books = (n: number) => (n === 1 ? '1 book' : `${num(n)} books`);
const groups = (n: number) => (n === 1 ? '1 group' : `${num(n)} groups`);

/** Texts of the duplicate search (design 010; English = source, German in `duplicates-texts.de.ts`). */
const EN = {
  // actions and menu
  find: 'Find duplicates…',
  // search dialog
  findTitle: 'Find duplicates',
  intro: (category: string) =>
    `Looks for books of “${category}” that are there twice: the same file, the same pages in another file or format, or the same name.`,
  noCategory: 'Open a category with books first.',
  stages: 'Look for',
  stageIdentical: 'Identical files (always)',
  stageSimilar: 'The same pages in another file or format',
  stageName: 'The same name (Band 01 / Band 1) – a suggestion you confirm',
  markSimilar:
    'Mark copies with the same pages for the trash right away (otherwise only identical files – the others you confirm per group)',
  threshold: 'How alike the pages must be',
  thresholds: { strict: 'Very alike', normal: 'Normal', loose: 'Roughly' },
  rulesTitle: 'Which copy stays',
  rulesHint: 'From top to bottom: the first rule that tells the copies apart decides.',
  rule: {
    noCopyName: 'A name without “copy”',
    format: 'The preferred format',
    resolution: 'The larger pages',
    pages: 'More pages',
    shortestPath: 'The shorter path',
    largerFile: 'The larger file',
    newest: 'The newest',
    oldest: 'The oldest',
    hasComicInfo: 'With ComicInfo',
  } satisfies Record<RuleKind, string>,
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
    fingerprinting: 'Comparing pages…',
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
      ...(left.hashing > 0 ? [`${books(left.hashing)} not compared byte by byte`] : []),
      ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} not opened`] : []),
    ];
    return `The search was cancelled – what it shows is certain, but not complete${parts.length ? `: ${parts.join(', ')}` : ''}. Searching again goes on from there.`;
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
  failedBooks: (n: number) => `${books(n)} could not be read.`,
  toolbar: (percent: number | null, left: string | null) =>
    percent === null
      ? 'Duplicates…'
      : `Duplicates ${percent} %${left === null ? '' : ` · ${left}`}`,
  // result view
  viewTitle: (category: string) => `Duplicates · ${category}`,
  summary: (g: number, b: number) => `${groups(g)}, ${books(b)}`,
  toRemove: (n: number, size: number) => `${num(n)} to the trash (${bytes(size)})`,
  undecided: (n: number) => `${num(n)} undecided`,
  groupsLabel: 'Groups',
  copiesLabel: (pos: number, count: number, kind: string) =>
    `Group ${num(pos)} of ${num(count)} · ${kind}`,
  groupOption: (name: string, kind: string, copies: number, state: string) =>
    `${name}, ${kind}, ${books(copies)}, ${state}`,
  groupDecided: 'decided',
  groupUndecided: 'undecided',
  groupNothing: 'nothing to remove',
  kind: {
    identical: 'identical',
    similar: 'same pages',
    name: 'same name',
  } satisfies Record<Relation, string>,
  state: {
    keep: 'Stays',
    remove: 'To the trash',
    suggested: 'A copy? – your call',
    same: 'Same file (another name)',
    open: 'Undecided',
  } satisfies Record<CopyState, string>,
  /** In a browser nothing is removed: the same states, said as what they are. */
  stateWeb: {
    keep: 'Would stay',
    remove: 'Spare copy',
    suggested: 'A copy? – look at it',
    same: 'Same file (another name)',
    open: 'Undecided',
  } satisfies Record<CopyState, string>,
  spare: (n: number, size: number) => `${num(n)} spare (${bytes(size)})`,
  reason: (rule: string) => `because: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
  reasonManual: 'chosen by you',
  facts: (format: string, size: number) => `${format} · ${bytes(size)}`,
  containerNote: (container: string) => `is ${container} inside`,
  pages: (n: number) => (n === 1 ? '1 page' : `${num(n)} pages`),
  pixels: (w: number, h: number) => `${num(w)} × ${num(h)} px`,
  distance: (d: number) => (d === 0 ? 'the reference' : `differs by ${d} of 64`),
  links: (n: number) => `${num(n)} names for this file`,
  keepThis: 'Keep this one',
  mark: 'Remove',
  unmark: 'Do not remove',
  read: 'Read',
  applyRules: 'Apply rules',
  delete: (n: number) => (n === 0 ? 'Move to the trash…' : `Move ${num(n)} to the trash…`),
  rules: 'Rules…',
  help: 'Enter keeps a copy, Space marks one, Delete moves the marked copies to the trash.',
  webNote:
    'In the browser the copies are only shown – removing them needs the desktop app, the server never deletes a book.',
  empty: 'No duplicates left.',
  // confirmation
  dedupeTitle: 'Move copies to the trash',
  dedupeIntro: (n: number, g: number, size: number) =>
    `${books(n)} from ${groups(g)} go to the trash (${bytes(size)}). Each one is checked again right before – a file that changed since the search stays.`,
  dedupeKeep: 'stays',
  dedupeRemove: 'to the trash',
  dedupeSkippedGroups: (n: number) =>
    `${groups(n)} without a decision ${n === 1 ? 'is' : 'are'} left as ${n === 1 ? 'it is' : 'they are'}.`,
  dedupePartial:
    'The search was cancelled: among the books it did not look at there may be a better copy.',
  dedupeConfirm: (n: number) => `Move ${num(n)} to the trash`,
  dedupeRunning: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  dedupeDone: (n: number, size: number) =>
    n === 0
      ? 'Nothing was moved to the trash.'
      : `${books(n)} moved to the trash (${bytes(size)}).`,
  dedupeCancelled: 'Cancelled – the rest stays where it is.',
  dedupeSkipped: (n: number) => `${books(n)} left where ${n === 1 ? 'it is' : 'they are'}:`,
};

export type DuplicatesTextsEn = typeof EN;

export const DUPLICATES_TEXTS = translatable('duplicates', EN, { de: DUPLICATES_TEXTS_DE });
