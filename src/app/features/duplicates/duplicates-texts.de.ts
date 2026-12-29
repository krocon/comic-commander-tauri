import type { DupLeft, PageGap, RemoveWay } from '../../core/duplicates/duplicates.models';
import { bytes, num } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { DuplicatesTextsEn } from './duplicates-texts';

const books = (n: number) => (n === 1 ? '1 Buch' : `${num(n)} Bücher`);
const booksDat = (n: number) => (n === 1 ? '1 Buch' : `${num(n)} Büchern`);
const groups = (n: number) => (n === 1 ? '1 Gruppe' : `${num(n)} Gruppen`);
const copies = (n: number) => (n === 1 ? '1 Exemplar' : `${num(n)} Exemplare`);
const TO: Record<RemoveWay, string> = {
  trash: 'in den Papierkorb',
  move: 'in den Dubletten-Ordner',
};
const pages = (n: number) => (n === 1 ? '1 Seite' : `${num(n)} Seiten`);
const AT: Record<PageGap['at'], string> = {
  start: 'am Anfang',
  middle: 'in der Mitte',
  end: 'am Ende',
};

export const DUPLICATES_TEXTS_DE: Translation<DuplicatesTextsEn> = {
  find: 'Duplikate finden …',
  findTitle: 'Duplikate finden',
  intro: (category: string) =>
    `Sucht in „${category}“ Bücher, die doppelt da sind: dieselbe Datei, derselbe Band in einem anderen Scan, einer anderen Datei oder einem anderen Format, oder derselbe Name.`,
  noCategory: 'Öffne zuerst eine Kategorie mit Büchern.',
  stages: 'Suchen nach',
  stageIdentical: 'Identischen Dateien (immer)',
  stageSimilar: 'Denselben ersten Seiten in einer anderen Datei oder einem anderen Format',
  stageScan: 'Demselben Band in einem anderen Scan – vergleicht alle Seiten der möglichen Treffer',
  stageName: 'Demselben Namen (Band 01 / Band 1) – ein Vorschlag, den du bestätigst',
  markSimilar:
    'Exemplare mit denselben Seiten gleich zum Entfernen markieren (sonst nur identische Dateien – die anderen bestätigst du je Gruppe)',
  markScan:
    'Auch einen anderen Scan desselben Bandes markieren, wenn mindestens 90 % der Seiten gleich sind (nur unter demselben obersten Ordner, nie das mit den größeren Seiten; schwarz-weiß oder eine andere Sprache kann gleich aussehen)',
  scope: 'Wo gesucht wird',
  scopeAll: (n: number) => `In der ganzen Kategorie (${books(n)})`,
  scopePart: (name: string, n: number) => `Nur in „${name}“ (${books(n)})`,
  threshold: 'Wie ähnlich die ersten Seiten sein müssen',
  thresholds: { strict: 'Sehr ähnlich', normal: 'Normal', loose: 'Ungefähr' },
  rulesTitle: 'Welches Exemplar bleibt',
  rulesHint: 'Von oben nach unten: die erste Regel, die die Exemplare unterscheidet, entscheidet.',
  rule: {
    complete: 'Keine Seite fehlt',
    noCopyName: 'Ein Name ohne „Kopie“',
    nameStyle: 'Die bevorzugte Schreibweise',
    format: 'Das bevorzugte Format',
    resolution: 'Die größeren Seiten (ab 15 %)',
    noExtras: 'Keine zusätzlichen Seiten am Anfang oder Ende',
    pages: 'Mehr Seiten',
    shortestPath: 'Der kürzere Pfad',
    largerFile: 'Die größere Datei',
    newest: 'Das neueste',
    oldest: 'Das älteste',
    hasComicInfo: 'Mit ComicInfo',
    sameBytes: 'Das erste von identischen',
    preferred: 'Das aus der Sammlung',
  },
  nameStyle: 'Schreibweise der Namen',
  nameStyles: {
    underscores: 'Mit Unterstrichen (Asterix_01)',
    spaces: 'Mit Leerzeichen (Asterix 01)',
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
    fingerprinting: 'Erste Seiten werden verglichen …',
    scanning: 'Alle Seiten der möglichen Treffer werden verglichen …',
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
      ...(left.hashing > 0 ? [`${books(left.hashing)} nicht auf gleichen Inhalt geprüft`] : []),
      ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} nicht geöffnet`] : []),
      ...(left.scanning === undefined ? ['nach anderen Scans nicht gesucht'] : []),
      ...(left.scanning ? [`${books(left.scanning)} nicht Seite für Seite verglichen`] : []),
    ];
    return `Die Suche wurde abgebrochen – das Ergebnis ist nicht vollständig${parts.length ? `: ${parts.join(', ')}` : ''}. Noch einmal suchen macht dort weiter.`;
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
  scanNotComparable: (n: number) =>
    `${books(n)} ließen sich nicht Seite für Seite vergleichen (weniger als 5 Seiten, zu groß oder kaputt).`,
  failedBooks: (n: number) => `${books(n)} konnten nicht gelesen werden.`,
  cachePartly:
    'Die Suche konnte sich nicht alles merken – die nächste liest einige Bücher noch einmal.',
  cacheNone: 'Die Suche konnte nichts speichern – die nächste fängt von vorn an.',
  toolbarDone: (g: number) => `Duplikate: ${groups(g)}`,
  toolbar: (percent: number | null, left: string | null) =>
    percent === null ? 'Duplikate …' : `Duplikate ${percent} %${left === null ? '' : ` · ${left}`}`,
  viewTitle: (category: string) => `Duplikate · ${category}`,
  summary: (g: number, b: number) => `${groups(g)}, ${books(b)}`,
  toRemove: (n: number, from: number, size: number) =>
    `${num(n)} aus ${groups(from)} zu entfernen (${bytes(size)})`,
  suggested: (n: number) => `${num(n)} entscheidest du`,
  groupPlan: (remove: number, open: number) =>
    `1 bleibt, ${num(remove)} zu entfernen${open ? `, ${num(open)} entscheidest du` : ''}`,
  undecided: (n: number) => `${num(n)} unentschieden`,
  groupsLabel: 'Gruppen',
  copiesLabel: (pos: number, count: number, kind: string) =>
    `Gruppe ${num(pos)} von ${num(count)} · ${kind}`,
  groupOption: (name: string, kind: string, copies: number, state: string) =>
    `${name}, ${kind}, ${books(copies)}, ${state}`,
  groupDecided: 'entschieden',
  groupUndecided: 'unentschieden',
  groupNothing: 'nichts zu entfernen',
  groupShown: 'nur zur Ansicht',
  onlyShown: (n: number) => `${num(n)} nur zur Ansicht`,
  kind: {
    identical: 'identisch',
    scan: 'derselbe Band',
    similar: 'gleiche erste Seiten',
    contained: 'im anderen enthalten',
    partial: 'teilweise gleich',
    name: 'gleicher Name',
  },
  state: {
    keep: 'Bleibt',
    remove: 'Wird entfernt',
    suggested: 'Ein Exemplar? – du entscheidest',
    same: 'Dieselbe Datei (anderer Name)',
    open: 'Unentschieden',
    shown: 'Kein Exemplar – nur zur Ansicht',
  },
  reason: (rule: string) => `weil: ${rule}`,
  reasonManual: 'von dir gewählt',
  facts: (format: string, size: number) => `${format} · ${bytes(size)}`,
  containerNote: (container: string) => `ist innen ${container}`,
  pages,
  perPage: (size: number) => `${bytes(size)} je Seite`,
  brokenPages: (n: number) => `${pages(n)} nicht lesbar`,
  medianPixels: (w: number, h: number) => `${num(w)} × ${num(h)} px (Median)`,
  cover: (share: number, name: string | null) =>
    `${num(Math.round(share * 100))} % der Seiten sind auch in ${name === null ? 'dem, das bleibt' : `„${name}“`}`,
  containedIn: (name: string) => `enthalten in „${name}“`,
  contains: (name: string) => `enthält „${name}“`,
  samePages: 'alle Seiten gleich',
  gap: (at: PageGap['at'], mine: number, theirs: number) =>
    theirs === 0
      ? `${pages(mine)} nur hier, ${AT[at]}`
      : mine === 0
        ? `${theirs === 1 ? 'es fehlt' : 'es fehlen'} ${pages(theirs)} ${AT[at]}`
        : mine === theirs
          ? `${pages(mine)} ${AT[at]} ${mine === 1 ? 'ist' : 'sind'} anders`
          : `${pages(mine)} hier, ${num(theirs)} dort, ${AT[at]}`,
  moreGaps: (n: number) =>
    `und ${num(n)} ${n === 1 ? 'weiterer Unterschied' : 'weitere Unterschiede'}`,
  pixels: (w: number, h: number) => `${num(w)} × ${num(h)} px`,
  distance: (d: number) => (d === 0 ? 'die Referenz' : `weicht um ${d} von 64 ab`),
  links: (n: number) => `${num(n)} Namen für diese Datei`,
  keepThis: 'Dieses behalten',
  mark: 'Entfernen',
  unmark: 'Nicht entfernen',
  read: 'Lesen',
  applyRules: 'Regeln anwenden',
  cleanUp: (n: number, from: number, size: number) =>
    n === 0 ? 'Aufräumen …' : `${copies(n)} aus ${groups(from)} aufräumen (${bytes(size)}) …`,
  more: 'Mehr …',
  less: 'Weniger',
  advanced: 'Erweitert: was gesucht wird und welches Exemplar bleibt',
  script: 'Skript exportieren …',
  rules: 'Regeln …',
  help: 'Enter behält ein Exemplar, die Leertaste markiert eins, Entf räumt die markierten auf.',
  webNote:
    'Enter behält ein Exemplar, die Leertaste markiert eins. Dieser Server hat keinen Ordner für Duplikate: Exportiere ein Skript und führe es selbst aus, oder nenne ihm einen Ordner (Server-Anleitung, „Duplikate aufräumen“).',
  empty: 'Keine Duplikate mehr.',
  dedupeTitle: { trash: 'Duplikate aufräumen', move: 'In den Dubletten-Ordner verschieben' },
  wayLegend: 'Wohin',
  wayTrash: 'In den Papierkorb',
  wayMove: 'In den Dubletten-Ordner',
  wayFolder: (path: string) => `Ordner: ${path}`,
  wayNoFolder: 'Noch kein Ordner gewählt.',
  wayFolderHint:
    'Ein leerer Ordner auf demselben Laufwerk. Der Pfad unterhalb der Kategorie bleibt erhalten, Scans lassen den Ordner aus, und geleert wird er von dir.',
  chooseFolder: 'Ordner wählen …',
  onlyCertain: (n: number) =>
    `${books(n)} ${n === 1 ? 'ist' : 'sind'} nicht dabei: Der Server verschiebt nur Exemplare mit denselben Bytes oder durchgehend denselben Seiten.`,
  dedupeCovers: (n: number) =>
    n === 1
      ? '1 Vorschaubild daneben konnte nicht mitgehen.'
      : `${num(n)} Vorschaubilder daneben konnten nicht mitgehen.`,
  dedupeIntro: (n: number, g: number, size: number, way: RemoveWay) =>
    `${books(n)} aus ${groups(g)} ${n === 1 ? 'kommt' : 'kommen'} ${TO[way]} (${bytes(size)}), Vorschaubilder daneben gehen mit. Jedes wird unmittelbar davor noch einmal geprüft – eine Datei, die sich seit der Suche geändert hat, bleibt.`,
  dedupeKeep: 'bleibt',
  dedupeRemove: TO,
  dedupeSkippedGroups: (n: number) =>
    `${groups(n)} ohne Entscheidung ${n === 1 ? 'bleibt, wie sie ist' : 'bleiben, wie sie sind'}.`,
  dedupePartial:
    'Die Suche wurde abgebrochen: Unter den nicht angesehenen Büchern kann ein besseres Exemplar sein.',
  dedupeConfirm: (n: number, way: RemoveWay) =>
    way === 'trash'
      ? `${num(n)} in den Papierkorb legen`
      : `${num(n)} in den Dubletten-Ordner verschieben`,
  dedupeRunning: (done: number, total: number) => `${num(done)} / ${num(total)}`,
  dedupeDone: (n: number, size: number, way: RemoveWay) => {
    const did = way === 'trash' ? 'gelegt' : 'verschoben';
    return n === 0
      ? `Nichts wurde ${TO[way]} ${did}.`
      : `${books(n)} ${TO[way]} ${did} (${bytes(size)}).`;
  },
  dedupeCancelled: 'Abgebrochen – der Rest bleibt, wo er ist.',
  dedupeSkipped: (n: number) =>
    `${books(n)} ${n === 1 ? 'blieb' : 'blieben'}, wo ${n === 1 ? 'es ist' : 'sie sind'}:`,
  scriptTitle: 'Aufräum-Skript exportieren',
  scriptIntro: (n: number, size: number) =>
    `Ein Shell-Skript für ${copies(n)} (${bytes(size)}), das du liest und selbst ausführst, dort, wo die Sammlung liegt – der Comic Commander führt es nie aus. Vor jedem Schritt prüft es die Dateien noch einmal.`,
  scriptAction: 'Was das Skript tut',
  scriptMove: 'Die Exemplare in einen Ordner verschieben',
  scriptDelete: 'Die Exemplare endgültig löschen',
  scriptTarget: 'Ordner für die Exemplare',
  scriptTargetHint:
    'Leer oder schon einmal dafür benutzt, mit dem Pfad, der dort gilt, wo das Skript läuft.',
  scriptReplace: 'Anfang der Pfade ersetzen',
  scriptReplaceHint:
    'Wenn die Sammlung dort, wo das Skript läuft, anders heißt – im Container /comics, auf dem Host /mnt/user/Comics.',
  scriptFrom: 'Anfang hier',
  scriptTo: 'Anfang dort',
  scriptPreview: 'Erste Schritte',
  scriptPreviewing: 'Vorschau wird erstellt …',
  scriptMaking: 'Skript wird erstellt …',
  scriptUnmatched: (n: number) =>
    `${n === 1 ? '1 Pfad beginnt' : `${num(n)} Pfade beginnen`} anders und ${n === 1 ? 'bleibt' : 'bleiben'} unverändert.`,
  scriptLeftOut: (n: number) =>
    `${copies(n)} ausgelassen: Namen mit Steuerzeichen können nicht in einem Skript stehen.`,
  scriptSave: 'Speichern …',
  scriptDownload: 'Herunterladen',
  scriptStore: 'Auf dem Server ablegen',
  scriptCopy: 'Kopieren',
  scriptSaved: (name: string) => `Gespeichert: ${name}. Ausführen mit: sh <Datei>`,
  scriptStored: (path: string) =>
    `Abgelegt: ${path} – das ist der Pfad im Container; auf dem Host liegt es in dem Ordner, der auf /config zeigt. Dort ausführen mit: sh <Datei>`,
  scriptCopied: 'Kopiert.',
  scriptNotCopied: 'Das Kopieren ging nicht – bitte nimm die Datei.',
};
