import { bytes, num } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { SettingsTextsEn } from './settings-texts';

export const SETTINGS_TEXTS_DE: Translation<SettingsTextsEn> = {
  title: 'Einstellungen',
  search: 'Einstellungen durchsuchen',
  searchPlaceholder: 'Suchen …',
  sectionsLabel: 'Bereiche',
  sections: {
    general: 'Allgemein',
    grid: 'Cover',
    reader: 'Leser',
    thumbs: 'Thumbnails',
    storage: 'Cache',
    file: 'Export und Import',
  },
  results: (n: number) => (n === 1 ? '1 Einstellung gefunden' : `${num(n)} Einstellungen gefunden`),
  noResults: 'Keine Einstellung passt.',
  labels: {
    'general.language': 'Sprache',
    'appearance.theme': 'Farbschema',
    'grid.titles': 'Dateinamen unter jedem Cover zeigen',
    'grid.look': 'Darstellung einer neuen Kategorie',
    'grid.size': 'Cover-Größe einer neuen Kategorie',
    'reader.mode': 'Seiten',
    'reader.zoom': 'Zoom',
    'reader.rtl': 'Von rechts nach links lesen (Manga)',
    'reader.preload': 'Seiten im Voraus laden',
    'reader.zoomSlider': 'Zoom-Regler zeigen',
    'reader.toolbarPinned': 'Toolbar immer zeigen',
    'thumbs.auto': 'Fehlende Cover nach jedem Einlesen erzeugen',
    'thumbs.threads': 'Threads beim Erzeugen der Thumbnails',
    'covers.readSidecars': 'Thumbnails neben den Büchern verwenden',
    'covers.writeSidecars': 'Neue Cover neben die Bücher schreiben',
    'covers.cacheLimitMb': 'Cover-Cache, höchstens (MB)',
    'reader.cacheLimitMb': 'Entpackte Seiten, höchstens (MB)',
  },
  hints: {
    'general.language': 'Wechselt sofort, ohne Neustart.',
    'appearance.theme':
      'Dunkel ist das Schema des alten Comic Commanders; Papier und Tusche sind für Comics gemacht.',
    'grid.titles': '',
    'grid.look': 'Eine Kategorie, die du schon geöffnet hast, behält ihre Darstellung.',
    'grid.size': 'Eine Kategorie, die du schon geöffnet hast, behält ihre Größe.',
    'reader.mode': 'Eine Seite zur Zeit oder alle Seiten untereinander.',
    'reader.zoom': 'Woran der Leser eine Seite anpasst. Er merkt sich, was du dort wählst.',
    'reader.rtl':
      'Bücher, deren ComicInfo es so sagt, werden ohnehin von rechts nach links gelesen.',
    'reader.preload': 'Mehr Seiten blättern schneller und brauchen mehr Speicher.',
    'reader.zoomSlider': '',
    'reader.toolbarPinned': '',
    'thumbs.auto': 'Läuft leise im Hintergrund; aus schont den Akku und ein schlafendes NAS.',
    'thumbs.threads':
      '0 wählt eine Zahl, die zu diesem Rechner passt (höchstens 4). Höhere Werte erzeugen so viele Cover zugleich; sie brauchen mehr Speicher und können auf einer einzelnen Festplatte langsamer sein.',
    'covers.readSidecars':
      'Dateien wie „Band.jpg“ oder „Band_xl.jpg“, die der alte Comic Commander dort abgelegt hat.',
    'covers.writeSidecars':
      'Normalerweise aus: Comic Commander schreibt nichts in deine Comic-Ordner. Eingeschaltet wird jedes neue Cover auch neben sein Buch gelegt („Band.cbz.jpg“) – vorhandene Dateien werden nie ersetzt.',
    'covers.cacheLimitMb': 'Ist der Cache voll, gehen die ältesten Cover zuerst.',
    'reader.cacheLimitMb':
      'Seiten aus 7z- und soliden RAR-Büchern werden zum Lesen einmal entpackt.',
  },
  options: {
    'general.language': { system: 'Wie das System', en: 'English', de: 'Deutsch' },
    'appearance.theme': {
      dark: 'Dunkel',
      light: 'Hell',
      system: 'Wie das System',
      paper: 'Papier',
      ink: 'Tusche',
    },
    'grid.look': { grid: 'Raster', shelf: 'Regal' },
    'grid.size': {
      category: 'Der Standard der Kategorie',
      smallest: 'Die kleinste',
      largest: 'Die größte',
    },
    'reader.mode': { single: 'Einzelseite', continuous: 'Fortlaufend' },
    'reader.zoom': {
      width: 'Breite einpassen',
      height: 'Höhe einpassen',
      page: 'Seite einpassen',
      full: 'Volle Größe',
      custom: 'Eigener Zoom',
    },
  },
  range: (min: number, max: number) => `${num(min)} – ${num(max)}`,
  changed: 'geändert',
  resetSection: 'Diesen Bereich zurücksetzen',
  resetAll: 'Alle Einstellungen zurücksetzen',
  resetAllQuestion: 'Alle Einstellungen auf die Vorgaben zurücksetzen?',
  reset: 'Zurücksetzen',
  cancel: 'Abbrechen',
  close: 'Schließen',
  usageTitle: 'Belegt',
  usageLoading: 'Wird gemessen …',
  coverUsage: (files: number, size: number) =>
    `Cover: ${num(files)} ${files === 1 ? 'Datei' : 'Dateien'}, ${bytes(size)}`,
  pageUsage: (books: number, size: number) =>
    `Entpackte Seiten: ${num(books)} ${books === 1 ? 'Buch' : 'Bücher'}, ${bytes(size)}`,
  clearCovers: 'Cover-Cache leeren',
  clearPages: 'Entpackte Seiten löschen',
  cleared: 'Der Cache wurde geleert.',
  clearFailed: 'Der Cache konnte nicht geleert werden.',
  clearWhileJob: 'Jetzt nicht – es werden gerade Thumbnails erzeugt.',
  defaultAppTitle: 'Standard-App für Comics',
  defaultAppIntroDirect:
    'Comic-Dateien (.cbz, .cbr, .cb7, .cbt) per Doppelklick direkt im Comic Commander öffnen.',
  defaultAppIntroWindows:
    'Comic Commander für Comic-Dateien (.cbz, .cbr, .cb7, .cbt) registrieren. Wenn ein Format unter Windows bereits einer anderen App zugeordnet ist, öffnen sich die Windows-Einstellungen zur Bestätigung.',
  defaultAppUnavailable:
    'Das Festlegen als Standard-App ist nur in der installierten App verfügbar (nicht in einem lokalen Entwicklungs-Build).',
  defaultAppFormatsLabel: 'Comic-Formate',
  defaultAppLoading: 'Aktuelle Standard-App wird geprüft …',
  defaultAppLoadFailed: 'Die aktuelle Standard-App konnte nicht geprüft werden.',
  defaultAppIsDefault: 'Standard-App',
  defaultAppOther: (app: string) => `Aktuell: ${app}`,
  defaultAppNotDefault: 'Nicht festgelegt',
  defaultAppUnknown: 'Unbekannt',
  defaultAppAllSet: 'Comic Commander ist bereits die Standard-App für alle Comic-Formate.',
  defaultAppApplyAll: 'Für alle Comic-Formate festlegen',
  defaultAppApplySelected: (n: number) =>
    n === 1 ? 'Für 1 gewähltes Format festlegen' : `Für ${num(n)} gewählte Formate festlegen`,
  defaultAppOpenSettings: 'In Windows-Einstellungen festlegen …',
  defaultAppSelectAll: 'Alle auswählen',
  defaultAppRefresh: 'Neu prüfen',
  defaultAppApplied: 'Comic Commander ist jetzt die Standard-App für die gewählten Comic-Formate.',
  defaultAppOpenedSettings:
    'Registriert. Bestätige die Comic-Formate in den Windows-Einstellungen – der Status aktualisiert sich bei Rückkehr.',
  defaultAppCancelled: 'Abgebrochen – die Standard-App wurde nicht geändert.',
  defaultAppPartial: (failed: string) =>
    `Einige Formate konnten nicht geändert werden (${failed}).`,
  defaultAppFailed: (reason: string) =>
    `Die Standard-App konnte nicht festgelegt werden: ${reason}`,
  fileIntro:
    'Alle Einstellungen als eine Datei – zum Aufheben oder für einen anderen Rechner. Kategorien und Lesestände gehören nicht dazu.',
  fileIntroWeb:
    'Alle Einstellungen als eine Datei. Im Browser gehören Sprache, Farben und der Leser zu diesem Gerät; die Cache-Grenzen gehören zum Server.',
  export: 'Exportieren …',
  import: 'Importieren …',
  exported: (name: string) => `Gespeichert als ${name}.`,
  imported: (n: number) =>
    n === 1 ? '1 Einstellung wurde übernommen.' : `${num(n)} Einstellungen wurden übernommen.`,
  importReplaces: 'Ein Import ersetzt die jetzigen Einstellungen.',
  chooseFile: 'Einstellungsdatei',
  warning: {
    broken: (file: string) =>
      `Die Einstellungsdatei war defekt und wurde beiseitegelegt${file ? ` (${file})` : ''}. Es gelten die Vorgaben.`,
    unreadable:
      'Die Einstellungen konnten nicht gelesen werden. Änderungen werden nicht gespeichert.',
    newer_version:
      'Die Einstellungen stammen von einer neueren Version. Änderungen werden nicht gespeichert.',
    invalid_value: (key: string) => `Ein ungültiger Wert wurde verworfen (${key}).`,
    unknown_dropped: 'Eine unbekannte Einstellung wurde verworfen.',
    not_imported:
      '„Neue Cover neben die Bücher schreiben“ wird nie aus einer Datei übernommen – schalte es hier ein, wenn du es willst.',
    other: 'Es gab ein Problem mit den Einstellungen.',
  },
  saveFailed: (reason: string) => `Die Einstellungen konnten nicht gespeichert werden: ${reason}`,
  dismiss: 'OK',
};
