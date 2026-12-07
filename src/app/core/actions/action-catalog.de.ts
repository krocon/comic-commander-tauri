import { fileManager } from '../i18n/file-manager';

/** German labels of the actions (design 009 E4); the spec `catalogs.spec.ts` checks every id. */
export const ACTION_LABELS_DE: Record<string, string> = {
  ...Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorie ${i + 1}`]),
  ),
  'app.palette': 'Befehlspalette …',
  'app.manageCategories': 'Kategorien verwalten …',
  'app.importConfig': 'Alte Konfiguration importieren …',
  'app.generateThumbs': 'Thumbnails erzeugen …',
  'app.findDuplicates': 'Duplikate finden …',
  'app.showDuplicates': 'Duplikate zeigen',
  'app.settings': 'Einstellungen …',
  'app.about': 'Über Comic Commander',
  'app.quit': 'Beenden',
  'app.rescan': 'Kategorie neu einlesen',
  'app.focusMenu': 'Menüleiste',
  'view.focusFilter': 'Filter',
  'view.mode.flat': 'Ansicht: alle Bücher',
  'view.mode.series': 'Ansicht: Serien',
  'view.mode.folders': 'Ansicht: Ordner',
  'view.look.grid': 'Darstellung: Raster',
  'view.look.shelf': 'Darstellung: Regal',
  'view.look.toggle': 'Raster / Regal umschalten',
  'view.sizeUp': 'Größere Cover',
  'view.sizeDown': 'Kleinere Cover',
  'view.sort.path': 'Reihenfolge: Ordner und Name',
  'view.sort.name': 'Reihenfolge: Dateiname',
  'view.sort.series': 'Reihenfolge: Serie und Nummer',
  'view.sort.date': 'Reihenfolge: Neueste zuerst',
  'view.sort.size': 'Reihenfolge: Größte zuerst',
  'view.toTop': 'Nach oben',
  'view.toBottom': 'Nach unten',
  'grid.left': 'Cursor nach links',
  'grid.right': 'Cursor nach rechts',
  'grid.up': 'Cursor nach oben',
  'grid.down': 'Cursor nach unten',
  'grid.pageUp': 'Seite nach oben',
  'grid.pageDown': 'Seite nach unten',
  'grid.home': 'Erstes Buch',
  'grid.end': 'Letztes Buch',
  'grid.read': 'Lesen',
  'grid.menu': 'Aktionen für das Buch …',
  'grid.escape': 'Filter leeren',
  'grid.levelUp': 'Eine Ebene höher',
  'book.openExternal': 'Mit Standard-App öffnen',
  'book.download': 'Herunterladen',
  'book.filterSeries': 'Serie filtern',
  'book.copyPath': 'Pfad kopieren',
  'reader.next': 'Nächste Seite',
  'reader.prev': 'Vorherige Seite',
  'reader.right': 'Seite nach rechts',
  'reader.left': 'Seite nach links',
  'reader.first': 'Erste Seite',
  'reader.last': 'Letzte Seite',
  'reader.rightEnd': 'Letzte Seite nach rechts',
  'reader.leftEnd': 'Letzte Seite nach links',
  'reader.toggleMode': 'Einzelseite / fortlaufend',
  'reader.zoom.width': 'Breite einpassen',
  'reader.zoom.height': 'Höhe einpassen',
  'reader.zoom.page': 'Seite einpassen',
  'reader.zoom.full': 'Volle Größe',
  'reader.zoom.next': 'Nächster Zoom-Modus',
  'reader.zoom.prev': 'Vorheriger Zoom-Modus',
  'reader.zoomIn': 'Vergrößern',
  'reader.zoomOut': 'Verkleinern',
  'reader.toggleZoomSlider': 'Zoom-Regler zeigen',
  'reader.rotateLeft': 'Nach links drehen',
  'reader.rotateRight': 'Nach rechts drehen',
  'reader.toggleToolbar': 'Toolbar immer zeigen',
  'reader.toggleRtl': 'Von rechts nach links (Manga)',
  'reader.fullscreen': 'Vollbild',
  'reader.nextBook': 'Nächstes Buch',
  'reader.prevBook': 'Vorheriges Buch',
  'reader.close': 'Zurück zu den Covern',
  'book.reveal': revealText(),
};

function revealText(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Im Finder zeigen';
    case 'explorer':
      return 'Im Explorer zeigen';
    default:
      return 'Im Dateimanager zeigen';
  }
}
