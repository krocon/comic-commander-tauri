import { translatable } from '../../core/i18n/i18n';
import { READER_TEXTS_DE } from './reader-texts.de';

/**
 * Texts of the reader (English = source; German in `reader-texts.de.ts`).
 */
const EN = {
  back: 'Back to the covers',
  backKey: 'Esc',
  page: (n: number, count: number) => `Page ${n} of ${count}`,
  pageCount: (n: number, count: number) => `${n} / ${count}`,
  slider: 'Go to page',
  loading: 'Opening the book …',
  unpacking: 'Unpacking …',
  modeSingle: 'Single page (S)',
  modeContinuous: 'Continuous (S)',
  // zoom and rotation (design 014); tooltips add the shortcut from the keymap
  zoom: 'Zoom',
  zoomMode: 'Zoom mode',
  fitWidth: 'Fit width',
  fitHeight: 'Fit height',
  fitPage: 'Fit page',
  fullSize: 'Full size',
  fullSizeIcon: '1:1',
  custom: 'Custom zoom',
  zoomSlider: 'Show zoom slider',
  percent: (p: number) => `${p} %`,
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  toolbarPinned: 'Always show toolbar',
  zoomIs: (label: string) => `Zoom: ${label}`,
  rotated: (deg: number) => `Rotated ${deg}°`,
  withKey: (label: string, key: string) => (key ? `${label} (${key})` : label),
  manga: 'Right to left (M)',
  mangaFromInfo: 'Right to left – the book says so (ComicInfo) (M)',
  fullscreen: 'Full screen (F11)',
  nextBook: 'Next book (])',
  prevBook: 'Previous book ([)',
  pageFailed: 'This page cannot be shown.',
  retry: 'Try again',
  bookFailed: 'This book cannot be read.',
  openExternal: 'Open with default app',
  download: 'Download',
  readerLabel: (name: string) => `Reader: ${name}`,
  firstOfList: 'This is the first book of the list.',
  lastOfList: 'This is the last book of the list.',
};

export type ReaderTextsEn = typeof EN;

export const READER_TEXTS = translatable('reader', EN, { de: READER_TEXTS_DE });
