import { num as n } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { FilingTextsEn } from './filing-texts';

const books = (count: number) => (count === 1 ? '1 Buch' : `${n(count)} Bücher`);
/** „mit 3 Büchern“. */
const withBooks = (count: number) => (count === 1 ? '1 Buch' : `${n(count)} Büchern`);
const folders = (count: number) => (count === 1 ? '1 Ordner' : `${n(count)} Ordner`);

export const FILING_TEXTS_DE: Translation<FilingTextsEn> = {
  title: {
    imports: 'Neue Comics importieren',
    loose: 'Lose Comics gruppieren',
    empty: 'Leere Ordner löschen',
    regroup: 'Comics neu gruppieren',
  },
  intro: {
    imports: 'Sieht sich die Bücher im Import-Ordner an und schlägt für jedes einen Platz vor.',
    loose:
      'Sucht Bücher, die neben den Ordnern der Sammlung liegen oder je Band in einem eigenen Ordner („Godzilla 01“, „Godzilla 02“), und schlägt einen Ordner vor.',
    empty: 'Sucht Ordner, in denen keine Datei liegt.',
    regroup:
      'Bringt die Ordner der Serien in eine andere Ordnung. Verschoben werden ganze Ordner mit allem darin; ihre Namen bleiben.',
  },
  nothingChanges: 'Es ändert sich nichts, bevor du es sagst.',
  importFolder: (dir: string) => `Import-Ordner: ${dir}`,
  look: 'Nachsehen',
  lookAgain: 'Noch einmal nachsehen',
  lookCancelled: 'Abgebrochen – es wurde nichts geändert.',
  keptPlan:
    'Dieser Plan entstand, bevor die Seite geladen wurde. Sieh noch einmal nach, um neuere Bücher einzuschließen.',
  step: {
    listing: 'Liste die Bücher auf …',
    reading: 'Lese die neuen Bücher …',
    comparing: 'Vergleiche mit der Sammlung …',
    planning: 'Wähle die Ordner …',
    folders: 'Suche leere Ordner …',
    filing: 'Verschiebe …',
  },
  counts: (done: number, total: number) =>
    total > 0 ? `${n(done)} von ${n(total)}` : done > 0 ? n(done) : '',
  progressLabel: 'Fortschritt',
  paused: 'Pausiert',
  pause: 'Pause',
  resume: 'Fortsetzen',
  cancel: 'Abbrechen',
  close: 'Schließen',
  nothing: {
    imports: 'Im Import-Ordner liegen keine Bücher.',
    loose: 'Alle Bücher liegen in den Ordnern der Sammlung.',
    empty: 'Es gibt keine leeren Ordner.',
    regroup: 'Alle Serienordner liegen schon in dieser Ordnung.',
  },
  layoutLabel: 'Neue Ordner',
  layout: {
    auto: 'Wie in der Sammlung',
    letters2: 'a/ab/Serie',
    letters1: 'a/Serie',
    series: 'Serie',
    flat: 'Keine Ordner',
  },
  proposed: (shape: string) =>
    `Die Sammlung hat keine Ordner, aus denen sich eine Ordnung ablesen lässt. Vorschlag: ${shape} – oben kannst du eine andere wählen.`,
  order: (branches: string) => `Erkannte Ordnung: ${branches}`,
  branch: (b, shape: string) => (b.name ? `${b.name} (${shape})` : shape),
  discardLabel: 'Neue Exemplare schon vorhandener Bücher',
  discard: {
    delete: 'Endgültig löschen',
    move: 'In den Dubletten-Ordner verschieben',
  },
  why: {
    new: 'Neu',
    copy: 'Schon in der Sammlung',
    better: 'Besser als das in der Sammlung',
    askCopy: 'Vielleicht schon in der Sammlung',
    askBranch: 'Wohin gehören sie?',
    taken: 'Dort hat schon eine andere Datei diesen Namen',
    noSeries: 'Der Name nennt keine Serie',
    unreadable: 'Nicht lesbar',
  },
  whyHint: {
    new: '',
    copy: '',
    better: 'Sie nehmen den Platz des alten ein, das in den Dubletten-Ordner wandert.',
    askCopy: 'Mit ihnen geschieht nichts, solange du nichts wählst.',
    askBranch: 'Mit ihnen geschieht nichts, solange du nichts wählst.',
    taken: 'Sie bleiben, wo sie sind.',
    noSeries: 'Lege sie in einen Ordner mit dem Namen der Serie und sieh noch einmal nach.',
    unreadable: 'Sie bleiben, wo sie sind.',
  },
  needsDuplicates:
    'Nur ein Server mit einem Dubletten-Ordner (CC_DUPLICATES_MOVE_DIR) ersetzt ein Buch.',
  allTo: 'Alle davon',
  pages: (count: number) => (count === 1 ? '1 Seite' : `${n(count)} Seiten`),
  sameAs: (path: string) => `dasselbe wie ${path}`,
  maybeSameAs: (path: string) => `ähnlich wie ${path}`,
  whatWith: (name: string) => `Was mit ${name} geschieht`,
  stay: 'Liegen lassen',
  fileIn: (folder: string, isNew: boolean) => `→ ${folder || '/'}${isNew ? ' (neuer Ordner)' : ''}`,
  discardIt: { delete: 'Löschen', move: 'Zu den Dubletten' },
  replaceIt: 'Das alte ersetzen',
  showMore: (count: number) => `${n(count)} weitere zeigen`,
  more: (count: number) => `${n(count)} weitere kommen beim nächsten Nachsehen dran.`,
  unseen: (count: number) =>
    `Von ${n(count)} Büchern der Sammlung ist kein Cover bekannt: Ein zweites Exemplar fällt dann nur am Namen auf. „Thumbnails erzeugen“ hilft.`,
  mountPoints:
    'Auch der Ordner eines Laufwerks, das gerade nicht eingehängt ist, sieht leer aus: Sieh die Liste darauf durch.',
  folderCount: (count: number) => `Leer, samt ihren leeren Unterordnern: ${folders(count)}`,
  emptyToo: 'Leere Ordner werden auch gelöscht.',
  intoSeries: 'In den Ordner ihrer Serie',
  merges: 'Ordner derselben Serie',
  mergesHint:
    'Ihre Bücher kommen in einen Ordner; ein Buch, dessen Dateiname dort schon vergeben ist, bleibt.',
  nearly: 'Vielleicht dieselbe Serie',
  seriesHint:
    'Wähle die Bücher einer Serie und gib ihren Namen ein: Sie kommen in deren Ordner – den vorhandenen oder einen neuen.',
  seriesName: 'Name der Serie',
  giveSeries: 'Zuordnen',
  clearSeries: 'Zuordnung aufheben',
  filterBooks: 'Bücher filtern',
  lastBooks: (count: number, when: string) => `Letzter Lauf: ${books(count)}, ${when}.`,
  undoingBooks: 'Die Bücher gehen dorthin zurück, wo der letzte Lauf sie geholt hat.',
  regroupHint: (command: string) =>
    `Bücher derselben Serie werden hier nicht zusammengelegt. Das macht „${command}“.`,
  areaLabel: 'Teil der Sammlung',
  wholeCategory: 'Die ganze Kategorie',
  area: (name: string, count: number) => `${name} (${books(count)})`,
  shapeLabel: 'Neue Ordnung',
  chooseShape: 'Bitte wählen',
  askShape: 'Wähle die neue Ordnung: Dann kommt die Liste der Ordner, bevor sich etwas ändert.',
  lastRun: (count: number, area: string, shape: string, when: string) =>
    `Letzter Lauf: ${folders(count)}${area ? ` aus ${area}` : ''} nach ${shape}, ${when}.`,
  undo: 'Rückgängig …',
  undoing: 'Die Ordner gehen dorthin zurück, wo der letzte Lauf sie geholt hat.',
  notBack: 'Doch nicht',
  nothingBack: 'Vom letzten Lauf lässt sich nichts zurücknehmen.',
  filterFolders: 'Ordner filtern',
  allFolders: 'Alle',
  moveFolder: (from: string, to: string) => `${from} nach ${to} verschieben`,
  bookCount: (count: number) => books(count),
  takenFolder: (count: number) => `${books(count)} – dort liegt schon etwas, er bleibt`,
  regroupSummary: (count: number, bookCount: number) =>
    count === 0
      ? 'Kein Ordner ist ausgewählt.'
      : `${folders(count)} mit ${withBooks(bookCount)} verschieben`,
  regroupStays: 'Was bleibt, wie es ist',
  there: (count: number) =>
    count === 1 ? '1 Ordner liegt schon richtig' : `${n(count)} Ordner liegen schon richtig`,
  loose: (count: number) => (count === 1 ? '1 loses Buch' : `${n(count)} lose Bücher`),
  others: (count: number, bookCount: number) =>
    `${count === 1 ? '1 anderer Ordner' : `${n(count)} andere Ordner`} mit ${withBooks(bookCount)}`,
  regrouped: (count: number) =>
    count === 1 ? '1 Serienordner verschoben.' : `${n(count)} Serienordner verschoben.`,
  emptyGone: (count: number) => `Leere Ordner gelöscht: ${n(count)}.`,
  skippedFolders: (count: number) => `Liegen geblieben: ${folders(count)}`,
  unknownFolder: 'Ein Ordner',
  folderBecause: {
    already_exists: 'Dort liegt schon etwas mit diesem Namen.',
    not_found: 'Der Ordner ist nicht mehr da.',
    plan_expired: 'Der Ordner hat sich seit dem Nachsehen geändert.',
    other_drive: 'Er käme auf ein anderes Laufwerk – Ordner werden nur verschoben, nie kopiert.',
    move_failed: 'Der Ordner konnte nicht verschoben werden.',
  },
  summary: (file: number, newFolders: number, replace: number, stay: number) =>
    [
      file
        ? `${books(file)} einsortieren${newFolders ? ` (neu: ${folders(newFolders)})` : ''}`
        : '',
      replace ? `${books(replace)} ersetzen` : '',
      stay ? `${books(stay)} liegen lassen` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  deletes: (count: number) =>
    count === 1
      ? '1 neues Exemplar wird endgültig aus dem Import-Ordner gelöscht.'
      : `${n(count)} neue Exemplare werden endgültig aus dem Import-Ordner gelöscht.`,
  moves: (count: number) =>
    count === 1
      ? '1 neues Exemplar wandert in den Dubletten-Ordner.'
      : `${n(count)} neue Exemplare wandern in den Dubletten-Ordner.`,
  apply: {
    books: 'Ausführen',
    regroup: 'Ordner verschieben',
    back: 'Zurückschieben',
    folders: (count: number) => `${folders(count)} löschen`,
  },
  done: (filed: number, replaced: number, discarded: number) =>
    [
      `${books(filed)} einsortiert`,
      replaced ? `${n(replaced)} ersetzt` : '',
      discarded ? `${discarded === 1 ? '1 Exemplar' : `${n(discarded)} Exemplare`} verworfen` : '',
    ]
      .filter(Boolean)
      .join(', ') + '.',
  foldersRemoved: (count: number) => `Gelöscht: ${folders(count)}.`,
  foldersLeft: (count: number) => `Nicht mehr leer und deshalb noch da: ${folders(count)}.`,
  stopped: 'Abgebrochen – der Rest blieb unberührt.',
  coversLeft: (count: number) => `${n(count)} Cover-Bilder konnten nicht mitgehen.`,
  skipped: (count: number) => `Liegen geblieben: ${books(count)}`,
  unknownBook: 'Ein Buch',
  skippedBecause: {
    already_exists: 'Dort gibt es schon eine Datei mit diesem Namen.',
    duplicate_changed:
      'Die Datei hat sich seit dem Nachsehen geändert oder ist doch kein zweites Exemplar.',
    other_drive:
      'Sie liegt auf einem anderen Laufwerk – Dateien werden nur verschoben, nie kopiert.',
  },
  toolbar: (percent: number | null) =>
    percent === null ? 'Einsortieren …' : `Einsortieren ${percent} %`,
};
