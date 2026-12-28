import { dateTime, num } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { CategoryTextsEn } from './category-texts';
import { relativeTime } from './relative-time';

const count = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : `${num(n)} ${many}`;

export const CATEGORY_TEXTS_DE: Translation<CategoryTextsEn> = {
  menuLabel: 'Kategorie',
  noCategory: 'Keine Kategorie',
  manage: 'Kategorien verwalten …',
  importOld: 'Alte Konfiguration importieren …',
  rescan: 'Neu einlesen',
  cancel: 'Abbrechen',
  listLabel: 'Comics',
  books: (n: number) => count(n, 'Buch', 'Bücher'),
  updated: (ms: number, now: number) => `aktualisiert ${relativeTime(ms, now)}`,
  refreshing: 'wird aktualisiert …',
  stopInfo: 'ComicInfo-Lesen anhalten (geht beim nächsten Einlesen weiter)',
  readingInfo: (done: number, total: number) => `ComicInfo ${num(done)} / ${num(total)}`,
  infoHint: (left: string | null) =>
    'Serie, Nummer und Autoren werden aus den Büchern gelesen (ComicInfo.xml) – ' +
    (left === null ? 'Restzeit noch nicht bekannt' : `noch ${left}`),
  scanning: (books: number, dirs: number) =>
    `Lese ein … ${count(books, 'Buch', 'Bücher')} in ${count(dirs, 'Ordner', 'Ordnern')}`,
  cancelled: (n: number) => `Einlesen abgebrochen – bisher ${count(n, 'Buch', 'Bücher')} gefunden`,
  unreachable: (ms: number) =>
    `Ordner nicht erreichbar – gezeigt wird der Stand vom ${dateTime(ms)}`,
  skippedDirLinks: (n: number) =>
    count(n, 'verknüpfter Ordner', 'verknüpfte Ordner') + ' übersprungen',
  unreadableDirs: (n: number) => count(n, 'Ordner', 'Ordner') + ' nicht lesbar',
  truncated: 'Zu viele Bücher – die Liste endet bei 500.000.',
  noBooks: (exts: string[]) => `Keine Bücher der Typen ${exts.join(' ')} in diesem Ordner.`,
  firstStartTitle: 'Noch keine Kategorie',
  firstStartText:
    'Eine Kategorie ist ein Ordner mit Comics; er wird mit allen Unterordnern eingelesen. Du kannst mehrere anlegen.',
  createCategory: 'Kategorie anlegen …',
  useComics: (dir: string) => `${dir} verwenden`,
  editCategory: 'Kategorie bearbeiten …',
  configBroken: 'Die Kategorien-Datei war defekt und wurde beiseitegelegt.',
  serverRestarted: 'Der Server wurde neu gestartet – Cover und Seiten dieser Seite sind veraltet.',
  reload: 'Neu laden',
  settingsProblem: 'Es gibt ein Problem mit den Einstellungen.',
  openSettings: 'Einstellungen öffnen …',
};
