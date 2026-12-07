import { ImportNote } from '../../core/categories/categories.models';
import type { Translation } from '../../core/i18n/i18n';
import type { CategoriesTextsEn } from './categories-texts';
import { ProblemCode } from './category-form';

export const CATEGORIES_TEXTS_DE: Translation<CategoriesTextsEn> = {
  manageTitle: 'Kategorien verwalten',
  listLabel: 'Kategorien',
  untitled: '(neue Kategorie)',
  add: 'Hinzufügen',
  remove: 'Entfernen',
  moveUp: 'Nach oben',
  moveDown: 'Nach unten',
  importOld: 'Alte Konfiguration importieren …',
  title: 'Titel',
  titlePlaceholder: 'Ordnername, wenn leer',
  folder: 'Ordner',
  folderPlaceholder: '/pfad/zu/comics oder ~/Comics',
  folderPlaceholderWeb: 'Ein Ordner auf dem Server, z. B. /comics',
  choose: 'Wählen …',
  extensions: 'Dateitypen',
  icon: 'Icon',
  sizes: 'Thumbnail-Größen',
  width: 'Breite',
  height: 'Höhe',
  suffix: 'Sidecar-Suffix',
  suffixHint: 'Suffix alter Thumbnail-Dateien neben den Büchern, z. B. „_xl“ für „Band_xl.jpg“.',
  defaultSize: 'Standard',
  addSize: 'Größe hinzufügen',
  removeSize: 'Größe entfernen',
  initialFilter: 'Anfangsfilter',
  initialFilterHint: 'Gilt, wenn die Kategorie zum ersten Mal geöffnet wird.',
  empty:
    'Noch keine Kategorie. Lege eine an oder importiere die Konfiguration des alten Comic Commanders.',
  save: 'Speichern',
  cancel: 'Abbrechen',
  discardQuestion: 'Änderungen verwerfen?',
  discard: 'Verwerfen',
  keepEditing: 'Weiter bearbeiten',
  problem: (code: ProblemCode): string => {
    switch (code) {
      case 'base_dir_missing':
        return 'Bitte einen Ordner wählen.';
      case 'no_extension':
        return 'Mindestens einen Dateityp wählen.';
      case 'no_size':
        return 'Mindestens eine Thumbnail-Größe wird gebraucht.';
      case 'too_many_sizes':
        return 'Höchstens fünf Thumbnail-Größen.';
      case 'size_out_of_range':
        return 'Größen müssen ganze Zahlen von 32 bis 2000 px sein.';
      case 'bad_suffix':
        return 'Das Suffix darf / \\ : nicht enthalten und hat höchstens 20 Zeichen.';
    }
  },
  importTitle: 'Alte Konfiguration importieren',
  importIntro: (file: string) => `Kategorien in ${file}:`,
  importNone: 'Die Datei enthält keine brauchbare Kategorie.',
  importColTitle: 'Titel',
  importColFolder: 'Ordner',
  importColTypes: 'Dateitypen',
  importColSizes: 'Größen',
  importColNotes: 'Hinweise',
  importSkipped: 'Nicht importiert:',
  importAdd: 'Ausgewählte hinzufügen',
  note: (n: ImportNote): string => {
    switch (n.code) {
      case 'missing_dir':
        return 'Ordner nicht gefunden (trotzdem importiert).';
      case 'unsupported_extension':
        return `Dateityp ${n.detail ?? ''} wird nicht unterstützt.`;
      case 'duplicate':
        return 'Gibt es schon.';
      case 'invalid_dims':
        return `Größe ${n.detail ?? ''} liegt außerhalb von 32–2000 px.`;
      case 'invalid_dir':
        return 'Kein absoluter Ordner.';
      case 'no_extension':
        return 'Kein unterstützter Dateityp.';
      case 'too_many':
        return 'Die Grenze von 50 Kategorien ist erreicht.';
    }
  },
};
