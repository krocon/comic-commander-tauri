import type { Translation } from '../../core/i18n/i18n';
import type { FoldersTextsEn } from './folders-texts';

export const FOLDERS_TEXTS_DE: Translation<FoldersTextsEn> = {
  label: 'Ordner auf dem Server',
  roots: 'Bibliothek',
  listLabel: (path: string) => `Ordner in ${path}`,
  up: 'Einen Ordner höher',
  open: 'Öffnen',
  use: 'Diesen Ordner nehmen',
  close: 'Schließen',
  loading: 'Lädt …',
  empty: 'Hier gibt es keine Ordner.',
  truncated: 'Es werden nur die ersten 2.000 Ordner gezeigt.',
};
