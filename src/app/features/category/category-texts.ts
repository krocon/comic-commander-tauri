import { dateTime, num } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import { CATEGORY_TEXTS_DE } from './category-texts.de';
import { relativeTime } from './relative-time';

export { relativeTime };

/**
 * Texts of the category view (English = source; German in `category-texts.de.ts`).
 */
const count = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : `${num(n)} ${many}`;

const EN = {
  menuLabel: 'Category',
  noCategory: 'No category',
  manage: 'Manage categories…',
  importOld: 'Import old config…',
  rescan: 'Scan again',
  cancel: 'Cancel',
  listLabel: 'Comic books',
  books: (n: number) => count(n, 'book', 'books'),
  updated: (ms: number, now: number) => `updated ${relativeTime(ms, now)}`,
  refreshing: 'refreshing…',
  /** Design 011: the ComicInfo pass after the scan. */
  stopInfo: 'Stop reading ComicInfo (goes on with the next scan)',
  readingInfo: (done: number, total: number) => `ComicInfo ${num(done)} / ${num(total)}`,
  /** Tooltip of the status while ComicInfo is read; `left` = „about 40 min“, `null` = not known yet. */
  infoHint: (left: string | null) =>
    'Reading series, number and authors from the books (ComicInfo.xml) – ' +
    (left === null ? 'the time left is not known yet' : `${left} left`),
  scanning: (books: number, dirs: number) =>
    `Scanning… ${count(books, 'book', 'books')} in ${count(dirs, 'folder', 'folders')}`,
  cancelled: (n: number) => `Scan cancelled – ${count(n, 'book', 'books')} found so far`,
  unreachable: (ms: number) => `Folder not reachable – showing the state of ${dateTime(ms)}`,
  skippedDirLinks: (n: number) => count(n, 'linked folder', 'linked folders') + ' skipped',
  unreadableDirs: (n: number) => count(n, 'folder', 'folders') + ' unreadable',
  truncated: 'Too many books – the list stops at 500,000.',
  noBooks: (exts: string[]) => `No books of the types ${exts.join(' ')} in this folder.`,
  firstStartTitle: 'No category yet',
  firstStartText:
    'A category is a folder with comics; it is scanned with all subfolders. You can add several.',
  createCategory: 'Create category…',
  useComics: (dir: string) => `Use ${dir}`,
  editCategory: 'Edit category…',
  configBroken: 'The categories file was broken and has been set aside.',
  /** Design 016 E11: the page is older than the server process. */
  serverRestarted: 'The server was started again – covers and pages of this page are outdated.',
  reload: 'Reload',
  /** Design 009: the settings file was broken, unreadable or from a newer version. */
  settingsProblem: 'There is a problem with the settings.',
  openSettings: 'Open settings…',
};

export type CategoryTextsEn = typeof EN;

export const CATEGORY_TEXTS = translatable('category', EN, { de: CATEGORY_TEXTS_DE });
