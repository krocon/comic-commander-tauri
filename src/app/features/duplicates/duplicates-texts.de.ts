import type { DupLeft } from '../../core/duplicates/duplicates.models';
import { bytes, num } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { DuplicatesTextsEn } from './duplicates-texts';

const books = (n: number) => (n === 1 ? '1 Buch' : `${num(n)} Bücher`);
const booksDat = (n: number) => (n === 1 ? '1 Buch' : `${num(n)} Büchern`);
const groups = (n: number) => (n === 1 ? '1 Gruppe' : `${num(n)} Gruppen`);

export const DUPLICATES_TEXTS_DE: Translation<DuplicatesTextsEn> = {
  find: 'Duplikate finden …',
  findTitle: 'Duplikate finden',
  intro: (category: string) =>
    `Sucht in „${category}“ Bücher, die doppelt da sind: dieselbe Datei, dieselben Seiten in einer anderen Datei oder einem anderen Format, oder derselbe Name.`,
  noCategory: 'Öffne zuerst eine Kategorie mit Büchern.',
  stages: 'Suchen nach',
  stageIdentical: 'Identischen Dateien (immer)',
  stageSimilar: 'Denselben Seiten in einer anderen Datei oder einem anderen Format',
  stageName: 'Demselben Namen (Band 01 / Band 1) – ein Vorschlag, den du bestätigst',
  markSimilar:
    'Exemplare mit denselben Seiten gleich für den Papierkorb markieren (sonst nur identische Dateien – die anderen bestätigst du je Gruppe)',
  threshold: 'Wie ähnlich die Seiten sein müssen',
  thresholds: { strict: 'Sehr ähnlich', normal: 'Normal', loose: 'Ungefähr' },
  rulesTitle: 'Welches Exemplar bleibt',
  rulesHint: 'Von oben nach unten: die erste Regel, die die Exemplare unterscheidet, entscheidet.',
  rule: {
    noCopyName: 'Ein Name ohne „Kopie“',
    format: 'Das bevorzugte Format',
    resolution: 'Die größeren Seiten',
    pages: 'Mehr Seiten',
    shortestPath: 'Der kürzere Pfad',
    largerFile: 'Die größere Datei',
    newest: 'Das neueste',
    oldest: 'Das älteste',
    hasComicInfo: 'Mit ComicInfo',
  },
  ruleUp: (name: string) => `„${name}“ nach oben`,
  ruleDown: (name: string) => `„${name}“ nach unten`,
  formatOrder: 'Formate, das bevorzugte zuerst',
  formatUp: (name: string) => `${name} stärker bevorzugen`,
  start: 'Suchen',
  again: 'Noch einmal suchen',
  pause: 'Pause',
  resume: 'Fortsetzen',
  cancel: 'Abbrechen',
  close: 'Schließen',
  show: (n: number) => `${groups(n)} zeigen`,
  phase: {
    listing: 'Bücher werden aufgelistet …',
    hashing: 'Dateien werden verglichen …',
    fingerprinting: 'Seiten werden verglichen …',
    grouping: 'Wird sortiert …',
  },
  starting: 'Startet …',
  progressLabel: 'Fortschritt',
  counts: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  paused: 'Pausiert',
  none: 'Keine Duplikate gefunden.',
  found: (g: number, b: number) => `${groups(g)} mit ${booksDat(b)} gefunden.`,
  cancelledNote: (left: DupLeft) => {
    const parts = [
      ...(left.hashing > 0 ? [`${books(left.hashing)} nicht Byte für Byte verglichen`] : []),
      ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} nicht geöffnet`] : []),
    ];
    return `Die Suche wurde abgebrochen – was sie zeigt, steht fest, ist aber nicht vollständig${parts.length ? `: ${parts.join(', ')}` : ''}. Noch einmal suchen macht dort weiter.`;
  },
  duration: (time: string) => `Dauer ${time}`,
  times: (no: number, of: number, time: string, left: string | null) =>
    `Phase ${num(no)} von ${num(of)} · Dauer ${time}${left === null ? '' : ` · diese Phase noch ${left}`}`,
  about: (minutes: number) => {
    if (minutes < 1) return 'weniger als eine Minute';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h === 0 ? `etwa ${m} min` : m === 0 ? `etwa ${h} h` : `etwa ${h} h ${m} min`;
  },
  truncatedNote: 'Mehr als 200.000 Bücher – der Rest wurde nicht angesehen.',
  notComparable: (n: number) =>
    `${books(n)} ließen sich nicht über ihre Seiten vergleichen (einfarbige Titelseite).`,
  failedBooks: (n: number) => `${books(n)} konnten nicht gelesen werden.`,
  toolbar: (percent: number | null, left: string | null) =>
    percent === null ? 'Duplikate …' : `Duplikate ${percent} %${left === null ? '' : ` · ${left}`}`,
  viewTitle: (category: string) => `Duplikate · ${category}`,
  summary: (g: number, b: number) => `${groups(g)}, ${books(b)}`,
  toRemove: (n: number, size: number) => `${num(n)} in den Papierkorb (${bytes(size)})`,
  undecided: (n: number) => `${num(n)} unentschieden`,
  groupsLabel: 'Gruppen',
  copiesLabel: (pos: number, count: number, kind: string) =>
    `Gruppe ${num(pos)} von ${num(count)} · ${kind}`,
  groupOption: (name: string, kind: string, copies: number, state: string) =>
    `${name}, ${kind}, ${books(copies)}, ${state}`,
  groupDecided: 'entschieden',
  groupUndecided: 'unentschieden',
  groupNothing: 'nichts zu entfernen',
  kind: {
    identical: 'identisch',
    similar: 'gleiche Seiten',
    name: 'gleicher Name',
  },
  state: {
    keep: 'Bleibt',
    remove: 'In den Papierkorb',
    suggested: 'Ein Exemplar? – du entscheidest',
    same: 'Dieselbe Datei (anderer Name)',
    open: 'Unentschieden',
  },
  stateWeb: {
    keep: 'Würde bleiben',
    remove: 'Überzählig',
    suggested: 'Ein Exemplar? – sieh es dir an',
    same: 'Dieselbe Datei (anderer Name)',
    open: 'Unentschieden',
  },
  spare: (n: number, size: number) => `${num(n)} überzählig (${bytes(size)})`,
  reason: (rule: string) => `weil: ${rule}`,
  reasonManual: 'von dir gewählt',
  facts: (format: string, size: number) => `${format} · ${bytes(size)}`,
  containerNote: (container: string) => `ist innen ${container}`,
  pages: (n: number) => (n === 1 ? '1 Seite' : `${num(n)} Seiten`),
  pixels: (w: number, h: number) => `${num(w)} × ${num(h)} px`,
  distance: (d: number) => (d === 0 ? 'die Referenz' : `weicht um ${d} von 64 ab`),
  links: (n: number) => `${num(n)} Namen für diese Datei`,
  keepThis: 'Dieses behalten',
  mark: 'Entfernen',
  unmark: 'Nicht entfernen',
  read: 'Lesen',
  applyRules: 'Regeln anwenden',
  delete: (n: number) => (n === 0 ? 'In den Papierkorb …' : `${num(n)} in den Papierkorb …`),
  rules: 'Regeln …',
  help: 'Enter behält ein Exemplar, die Leertaste markiert eins, Entf legt die markierten in den Papierkorb.',
  webNote:
    'Im Browser werden die Exemplare nur gezeigt – entfernen kann sie die Desktop-App, der Server löscht nie ein Buch.',
  empty: 'Keine Duplikate mehr.',
  dedupeTitle: 'Exemplare in den Papierkorb legen',
  dedupeIntro: (n: number, g: number, size: number) =>
    `${books(n)} aus ${groups(g)} ${n === 1 ? 'kommt' : 'kommen'} in den Papierkorb (${bytes(size)}). Jedes wird unmittelbar davor noch einmal geprüft – eine Datei, die sich seit der Suche geändert hat, bleibt.`,
  dedupeKeep: 'bleibt',
  dedupeRemove: 'in den Papierkorb',
  dedupeSkippedGroups: (n: number) =>
    `${groups(n)} ohne Entscheidung ${n === 1 ? 'bleibt, wie sie ist' : 'bleiben, wie sie sind'}.`,
  dedupePartial:
    'Die Suche wurde abgebrochen: Unter den nicht angesehenen Büchern kann ein besseres Exemplar sein.',
  dedupeConfirm: (n: number) => `${num(n)} in den Papierkorb legen`,
  dedupeRunning: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  dedupeDone: (n: number, size: number) =>
    n === 0
      ? 'Nichts wurde in den Papierkorb gelegt.'
      : `${books(n)} in den Papierkorb gelegt (${bytes(size)}).`,
  dedupeCancelled: 'Abgebrochen – der Rest bleibt, wo er ist.',
  dedupeSkipped: (n: number) =>
    `${books(n)} ${n === 1 ? 'blieb' : 'blieben'}, wo ${n === 1 ? 'es ist' : 'sie sind'}:`,
};
