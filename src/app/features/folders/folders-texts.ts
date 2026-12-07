import { translatable } from '../../core/i18n/i18n';
import { FOLDERS_TEXTS_DE } from './folders-texts.de';

/** Texts of the folder picker of the server (design 016 E8; English = source, German in `folders-texts.de.ts`). */
const EN = {
  label: 'Folders on the server',
  /** Shown as the place when the library has several roots. */
  roots: 'Library',
  listLabel: (path: string) => `Folders in ${path}`,
  up: 'Up one folder',
  open: 'Open',
  use: 'Use this folder',
  close: 'Close',
  loading: 'Loading…',
  empty: 'No folders in here.',
  truncated: 'Only the first 2,000 folders are shown.',
};

export type FoldersTextsEn = typeof EN;

export const FOLDERS_TEXTS = translatable('folders', EN, { de: FOLDERS_TEXTS_DE });
