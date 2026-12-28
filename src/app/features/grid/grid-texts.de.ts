import { fileManager } from '../../core/i18n/file-manager';
import { num } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { GridTextsEn } from './grid-texts';

export function revealTextDe(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Im Finder zeigen';
    case 'explorer':
      return 'Im Explorer zeigen';
    default:
      return 'Im Dateimanager zeigen';
  }
}

export const GRID_TEXTS_DE: Translation<GridTextsEn> = {
  gridLabel: 'Comics',
  filter: 'Filter',
  filterPlaceholder: 'Filter  (+muss  -nicht  "Wortfolge")',
  filterHint:
    'Wörter: mindestens eins davon. +wort muss vorkommen, -wort darf nicht. "mehrere Wörter" (oder \'…\'): genau hintereinander.',
  filterCount: (shown: number, total: number) => `${num(shown)} / ${num(total)}`,
  clearFilter: 'Filter leeren',
  thumbSize: 'Cover-Größe',
  sort: 'Reihenfolge',
  sortModes: {
    path: 'Ordner und Name',
    name: 'Dateiname',
    series: 'Serie und Nummer',
    date: 'Neueste zuerst',
    size: 'Größte zuerst',
  },
  views: { flat: 'Alle Bücher', series: 'Serien', folders: 'Ordner' },
  viewLabel: 'Ansicht',
  looks: { grid: 'Raster', shelf: 'Regal' },
  lookLabel: 'Darstellung',
  topOf: { flat: '', series: 'Alle Serien', folders: 'Alle Ordner' },
  levelNav: 'Ebene',
  groupLabel: (
    kind: 'series' | 'folder',
    name: string,
    count: number,
    total: number,
    read: number,
  ) =>
    `${kind === 'series' ? 'Serie' : 'Ordner'} ${name}, ${
      count === total ? num(total) : `${num(count)} von ${num(total)}`
    } ${kind === 'series' ? (total === 1 ? 'Band' : 'Bände') : total === 1 ? 'Buch' : 'Bücher'}${
      read ? `, ${num(read)} gelesen` : ''
    }`,
  groupMenu: (name: string) => `Aktionen für ${name}`,
  openGroup: 'Öffnen',
  readGroup: 'Erstes ungelesenes lesen',
  bookTitle: (relPath: string, line: string | null) => (line ? `${relPath}\n${line}` : relPath),
  sourceOf: { comicinfo: 'ComicInfo', name: 'Name', folder: 'Ordner' },
  toTop: 'Nach oben',
  toBottom: 'Nach unten',
  noMatch: 'Kein Buch passt zum Filter.',
  focused: (name: string, pos: number, count: number) => `${name}, ${num(pos)} von ${num(count)}`,
  bookMenu: (name: string) => `Aktionen für ${name}`,
  read: 'Lesen',
  openExternal: 'Mit Standard-App öffnen',
  download: 'Herunterladen',
  reveal: revealTextDe(),
  filterSeries: 'Serie filtern',
  openFolder: 'Ordner öffnen',
  copyPath: 'Pfad kopieren',
  copied: 'Pfad kopiert.',
  notCopied: 'Der Pfad ließ sich nicht kopieren – ein Browser erlaubt das nur über HTTPS.',
};
