/**
 * Texts of the cover grid (English = source; German in `grid-texts.de.ts`).
 */
import { fileManager } from '../../core/i18n/file-manager';
import { num } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import { SortMode } from '../category/book-order';
import { GRID_TEXTS_DE } from './grid-texts.de';
import type { ViewMode } from './grouping';
import type { Look } from './view-state';

const EN = {
  gridLabel: 'Comic books',
  filter: 'Filter',
  filterPlaceholder: 'Filter  (+must  -not  "in a row")',
  filterHint:
    'Words: at least one of them. +word must occur, -word must not. "words in a row" (or \'…\'): exactly one after the other.',
  filterCount: (shown: number, total: number) => `${num(shown)} / ${num(total)}`,
  clearFilter: 'Clear filter',
  thumbSize: 'Thumb size',
  sort: 'Order',
  sortModes: {
    path: 'Folder and name',
    name: 'File name',
    series: 'Series and number',
    date: 'Newest first',
    size: 'Largest first',
  } satisfies Record<SortMode, string>,
  /** Design 011: views, levels, groups. */
  views: { flat: 'All books', series: 'Series', folders: 'Folders' } satisfies Record<
    ViewMode,
    string
  >,
  viewLabel: 'View',
  /** Design 015: how the books are drawn. */
  looks: { grid: 'Grid', shelf: 'Shelf' } satisfies Record<Look, string>,
  lookLabel: 'Look',
  topOf: { flat: '', series: 'All series', folders: 'All folders' } satisfies Record<
    ViewMode,
    string
  >,
  levelNav: 'Level',
  groupLabel: (
    kind: 'series' | 'folder',
    name: string,
    count: number,
    total: number,
    read: number,
  ) =>
    `${kind === 'series' ? 'Series' : 'Folder'} ${name}, ${
      count === total ? num(total) : `${num(count)} of ${num(total)}`
    } ${kind === 'series' ? (total === 1 ? 'volume' : 'volumes') : total === 1 ? 'book' : 'books'}${
      read ? `, ${num(read)} read` : ''
    }`,
  groupMenu: (name: string) => `Actions for ${name}`,
  openGroup: 'Open',
  readGroup: 'Read first unread',
  bookTitle: (relPath: string, line: string | null) => (line ? `${relPath}\n${line}` : relPath),
  sourceOf: { comicinfo: 'ComicInfo', name: 'name', folder: 'folder' } as const,
  toTop: 'To the top',
  toBottom: 'To the bottom',
  noMatch: 'No book matches the filter.',
  focused: (name: string, pos: number, count: number) => `${name}, ${num(pos)} of ${num(count)}`,
  bookMenu: (name: string) => `Actions for ${name}`,
  read: 'Read',
  openExternal: 'Open with default app',
  download: 'Download',
  reveal: revealText(),
  filterSeries: 'Filter series',
  openFolder: 'Open folder',
  copyPath: 'Copy path',
  copied: 'Path copied.',
  notCopied: 'The path could not be copied – a browser allows that over HTTPS only.',
};

function revealText(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Show in Finder';
    case 'explorer':
      return 'Show in Explorer';
    default:
      return 'Show in file manager';
  }
}

export type GridTextsEn = typeof EN;

export const GRID_TEXTS = translatable('grid', EN, { de: GRID_TEXTS_DE });
