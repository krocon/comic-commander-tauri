import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('nl');
const books = (count: number) => pick(count, { one: '# boek', other: '# boeken' });
const folders = (count: number) => pick(count, { one: '# map', other: '# mappen' });
const pages = (count: number) => pick(count, { one: '# pagina', other: '# pagina’s' });
const groups = (count: number) => pick(count, { one: '# groep', other: '# groepen' });
const copies = (count: number) => pick(count, { one: '# exemplaar', other: '# exemplaren' });
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const TO = { trash: 'naar de prullenmand', move: 'naar de duplicatenmap' } as const;
const AT = { start: 'aan het begin', middle: 'in het midden', end: 'aan het einde' } as const;

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Tonen in Finder';
    case 'explorer':
      return 'Tonen in Verkenner';
    default:
      return 'Tonen in bestandsbeheer';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'zojuist';
  if (s < 3600) return `${Math.floor(s / 60)} min geleden`;
  if (s < 86400) return `${Math.floor(s / 3600)} uur geleden`;
  return `op ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categorie ${i + 1}`]),
    ),
    'app.palette': 'Opdrachtenpalet…',
    'app.manageCategories': 'Categorieën beheren…',
    'app.importConfig': 'Oude configuratie importeren…',
    'app.generateThumbs': 'Miniaturen maken…',
    'app.findDuplicates': 'Duplicaten zoeken…',
    'app.showDuplicates': 'Duplicaten tonen',
    'app.importBooks': 'Nieuwe strips importeren…',
    'app.groupBooks': 'Losse strips groeperen…',
    'app.regroupBooks': 'Strips opnieuw indelen…',
    'app.removeEmptyFolders': 'Lege mappen verwijderen…',
    'app.settings': 'Instellingen…',
    'app.defaultApp': 'Instellen als standaardapp voor strips…',
    'app.about': 'Over Comic Commander',
    'app.quit': 'Afsluiten',
    'app.rescan': 'Categorie opnieuw scannen',
    'app.focusMenu': 'Menubalk',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Weergave: alle boeken',
    'view.mode.series': 'Weergave: series',
    'view.mode.folders': 'Weergave: mappen',
    'view.look.grid': 'Uiterlijk: raster',
    'view.look.shelf': 'Uiterlijk: boekenplank',
    'view.look.toggle': 'Wisselen tussen raster en boekenplank',
    'view.sizeUp': 'Grotere covers',
    'view.sizeDown': 'Kleinere covers',
    'view.sort.path': 'Volgorde: map en naam',
    'view.sort.name': 'Volgorde: bestandsnaam',
    'view.sort.series': 'Volgorde: serie en nummer',
    'view.sort.date': 'Volgorde: nieuwste eerst',
    'view.sort.size': 'Volgorde: grootste eerst',
    'view.toTop': 'Naar boven',
    'view.toBottom': 'Naar beneden',
    'grid.left': 'Cursor naar links',
    'grid.right': 'Cursor naar rechts',
    'grid.up': 'Cursor omhoog',
    'grid.down': 'Cursor omlaag',
    'grid.pageUp': 'Pagina omhoog',
    'grid.pageDown': 'Pagina omlaag',
    'grid.home': 'Eerste boek',
    'grid.end': 'Laatste boek',
    'grid.read': 'Lezen',
    'grid.menu': 'Acties voor het boek…',
    'grid.escape': 'Filter wissen',
    'grid.levelUp': 'Eén niveau omhoog',
    'book.openExternal': 'Openen met standaardapp',
    'book.download': 'Downloaden',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filteren op serie',
    'book.openFolder': 'Map openen',
    'book.copyPath': 'Pad kopiëren',
    'reader.next': 'Volgende pagina',
    'reader.prev': 'Vorige pagina',
    'reader.right': 'Pagina naar rechts',
    'reader.left': 'Pagina naar links',
    'reader.first': 'Eerste pagina',
    'reader.last': 'Laatste pagina',
    'reader.rightEnd': 'Laatste pagina naar rechts',
    'reader.leftEnd': 'Laatste pagina naar links',
    'reader.toggleMode': 'Enkele pagina / doorlopend',
    'reader.zoom.width': 'Paginabreedte',
    'reader.zoom.height': 'Paginahoogte',
    'reader.zoom.page': 'Hele pagina',
    'reader.zoom.full': 'Ware grootte',
    'reader.zoom.next': 'Volgende zoommodus',
    'reader.zoom.prev': 'Vorige zoommodus',
    'reader.zoomIn': 'Inzoomen',
    'reader.zoomOut': 'Uitzoomen',
    'reader.toggleZoomSlider': 'Zoomregelaar tonen',
    'reader.rotateLeft': 'Linksom draaien',
    'reader.rotateRight': 'Rechtsom draaien',
    'reader.toggleToolbar': 'Werkbalk altijd tonen',
    'reader.toggleRtl': 'Van rechts naar links (manga)',
    'reader.fullscreen': 'Volledig scherm',
    'reader.nextBook': 'Volgend boek',
    'reader.prevBook': 'Vorig boek',
    'reader.close': 'Terug naar de covers',
  },
  errors: {
    not_found: 'De map bestaat niet.',
    permission_denied: 'Toegang geweigerd.',
    not_a_directory: 'Dit is geen map.',
    invalid_path: 'Voer een absoluut pad in (of een pad dat met ~ begint).',
    no_home_directory: 'Je thuismap kon niet worden bepaald.',
    io: 'De map kon niet worden gelezen.',
    invalid_categories:
      'De categorieën konden niet worden opgeslagen – controleer wat je hebt ingevuld.',
    invalid_legacy_config: 'Dit bestand is geen configuratie van de oude Comic Commander.',
    unknown_category: 'Deze categorie bestaat niet meer.',
    archive_error: 'Het boek is beschadigd of heeft een formaat dat niet kan worden gelezen.',
    archive_too_large: 'Het boek is te groot om veilig te lezen.',
    archive_encrypted: 'Het boek is versleuteld.',
    unsupported_format: 'Dit boekformaat wordt nog niet ondersteund.',
    unsupported_image: 'De afbeelding kan niet worden gelezen.',
    no_image: 'Het boek bevat geen afbeelding.',
    timeout: 'Het lezen van het boek duurde te lang.',
    busy: 'Het is nu te druk – probeer het nog eens.',
    unknown_book: 'Het boek staat niet meer in de lijst – scan de categorie opnieuw.',
    program_not_found: 'Het bestandsbeheer kon niet worden gestart.',
    job_running: 'Deze taak loopt al.',
    invalid_menu: 'Het menu kon niet worden opgebouwd.',
    outside_library: 'De map moet in de bibliotheek van de server staan.',
    invalid_settings: 'Dit bestand is geen export van de instellingen van Comic Commander.',
    duplicate_changed:
      'Het bestand is na het zoeken gewijzigd of is toch geen exacte kopie – het is blijven staan.',
    trash_failed: 'Het bestand kon niet naar de prullenmand worden verplaatst.',
    already_exists: 'In de duplicatenmap staat al een bestand met deze naam.',
    other_drive:
      'De duplicatenmap staat op een andere schijf – bestanden worden alleen verplaatst, nooit gekopieerd.',
    read_only: 'De bibliotheek is alleen-lezen: er kan niets worden verplaatst.',
    move_failed: 'Het bestand kon niet worden verplaatst.',
    invalid_move_dir:
      'Deze map is niet geschikt voor duplicaten. Kies een lege map (of de map die je al gebruikte) die geen categorie is en er geen bevat.',
    invalid_import_dir:
      'De importmap van de server is niet bruikbaar: de map moet bestaan, beschrijfbaar zijn en mag geen categorie bevatten.',
    plan_expired: 'Dit plan geldt niet meer – controleer opnieuw.',
    old_set_aside:
      'Het oude boek staat in de duplicatenmap: het nieuwe kon de plaats ervan niet innemen en het oude kon niet worden teruggezet.',
    moved_partly:
      'Slechts een deel van de map kon worden verplaatst: de rest staat nog op de oude plaats. Bekijk ze allebei.',
    exports_full: 'De map voor scripts op de server is vol – verwijder daar oude scripts.',
    export_too_large: 'Het script zou te groot worden. Ruim eerst een deel van de exemplaren op.',
    invalid_export: 'Voer absolute paden in, bijvoorbeeld /mnt/user/Comics.',
    backend_unavailable: 'De backend reageert niet.',
    unknown: 'Er is iets misgegaan.',
  },
  settings: {
    title: 'Instellingen',
    search: 'Instellingen doorzoeken',
    searchPlaceholder: 'Zoeken…',
    sectionsLabel: 'Onderdelen',
    sections: {
      general: 'Algemeen',
      grid: 'Covers',
      reader: 'Lezer',
      thumbs: 'Miniaturen',
      storage: 'Cache',
      file: 'Export en import',
    },
    results: (count) =>
      pick(count, { one: '# instelling gevonden', other: '# instellingen gevonden' }),
    noResults: 'Geen instelling gevonden.',
    labels: {
      'general.language': 'Taal',
      'appearance.theme': 'Kleurenschema',
      'grid.titles': 'Bestandsnaam onder elke cover tonen',
      'grid.look': 'Uiterlijk van een nieuwe categorie',
      'grid.size': 'Covergrootte van een nieuwe categorie',
      'reader.mode': 'Pagina’s',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Van rechts naar links lezen (manga)',
      'reader.preload': 'Pagina’s vooraf laden',
      'reader.zoomSlider': 'Zoomregelaar tonen',
      'reader.toolbarPinned': 'Werkbalk altijd tonen',
      'thumbs.auto': 'Ontbrekende covers na elke scan maken',
      'thumbs.threads': 'Threads bij het maken van miniaturen',
      'covers.readSidecars': 'Miniaturen naast de boeken gebruiken',
      'covers.writeSidecars': 'Nieuwe covers naast de boeken opslaan',
      'covers.cacheLimitMb': 'Covercache, maximaal (MB)',
      'reader.cacheLimitMb': 'Uitgepakte pagina’s, maximaal (MB)',
    },
    hints: {
      'general.language': 'Verandert meteen, zonder opnieuw te starten.',
      'appearance.theme':
        'Donker is het schema van de oude Comic Commander; Papier en Inkt zijn gemaakt voor strips.',
      'grid.titles': '',
      'grid.look': 'Een categorie die je al eens hebt geopend, houdt haar eigen uiterlijk.',
      'grid.size': 'Een categorie die je al eens hebt geopend, houdt haar eigen grootte.',
      'reader.mode': 'Eén pagina tegelijk, of alle pagina’s onder elkaar.',
      'reader.zoom': 'Waaraan de lezer een pagina aanpast. De lezer onthoudt wat je daar kiest.',
      'reader.rtl':
        'Boeken waarvan de ComicInfo dat aangeeft, worden sowieso van rechts naar links gelezen.',
      'reader.preload': 'Met meer pagina’s blader je sneller, maar het kost meer geheugen.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Werkt stil op de achtergrond; uitzetten spaart de batterij en laat een NAS slapen.',
      'thumbs.threads':
        '0 kiest een aantal dat bij deze computer past (maximaal 4). Bij een hogere waarde worden zoveel covers tegelijk gemaakt; dat kost meer geheugen en kan op één harde schijf trager zijn.',
      'covers.readSidecars':
        'Bestanden zoals “Deel.jpg” of “Deel_xl.jpg” die de oude Comic Commander daar heeft achtergelaten.',
      'covers.writeSidecars':
        'Standaard uit: Comic Commander schrijft niets in je stripmappen. Als dit aanstaat, wordt elke nieuwe cover ook naast het boek opgeslagen (“Deel.cbz.jpg”) – bestaande bestanden worden nooit vervangen.',
      'covers.cacheLimitMb': 'Als de cache vol is, verdwijnen de oudste covers het eerst.',
      'reader.cacheLimitMb':
        'Pagina’s van 7z-boeken en solide RAR-boeken worden één keer uitgepakt om te lezen.',
    },
    options: {
      'general.language': { system: 'Systeem volgen' },
      'appearance.theme': {
        dark: 'Donker',
        light: 'Licht',
        system: 'Systeem volgen',
        paper: 'Papier',
        ink: 'Inkt',
      },
      'grid.look': { grid: 'Raster', shelf: 'Boekenplank' },
      'grid.size': {
        category: 'De standaard van de categorie',
        smallest: 'De kleinste',
        largest: 'De grootste',
      },
      'reader.mode': { single: 'Enkele pagina', continuous: 'Doorlopend' },
      'reader.zoom': {
        width: 'Paginabreedte',
        height: 'Paginahoogte',
        page: 'Hele pagina',
        full: 'Ware grootte',
        custom: 'Aangepaste zoom',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'gewijzigd',
    resetSection: 'Dit onderdeel herstellen',
    resetAll: 'Alle instellingen herstellen',
    resetAllQuestion: 'Alle instellingen terugzetten naar de standaardwaarden?',
    reset: 'Herstellen',
    cancel: 'Annuleren',
    close: 'Sluiten',
    usageTitle: 'In gebruik',
    usageLoading: 'Wordt gemeten…',
    coverUsage: (files, size) =>
      `Covers: ${pick(files, { one: '# bestand', other: '# bestanden' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Uitgepakte pagina’s: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Covercache wissen',
    clearPages: 'Uitgepakte pagina’s wissen',
    cleared: 'De cache is gewist.',
    clearFailed: 'De cache kon niet worden gewist.',
    clearWhileJob: 'Nu niet – er worden miniaturen gemaakt.',
    defaultAppTitle: 'Standaardapp voor strips',
    defaultAppIntroDirect:
      'Open stripbestanden (.cbz, .cbr, .cb7, .cbt) met een dubbelklik direct in Comic Commander.',
    defaultAppIntroWindows:
      'Registreer Comic Commander voor stripbestanden (.cbz, .cbr, .cb7, .cbt). Als Windows een formaat al aan een andere app heeft gekoppeld, worden de Windows-instellingen geopend zodat je het kunt bevestigen.',
    defaultAppUnavailable:
      'De standaardapp instellen kan alleen in de geïnstalleerde app (niet in een lokale ontwikkelversie).',
    defaultAppFormatsLabel: 'Stripformaten',
    defaultAppLoading: 'Huidige standaardapp wordt gecontroleerd…',
    defaultAppLoadFailed: 'De huidige standaardapp kon niet worden gecontroleerd.',
    defaultAppIsDefault: 'Standaardapp',
    defaultAppOther: (app) => `Nu: ${app}`,
    defaultAppNotDefault: 'Niet ingesteld',
    defaultAppUnknown: 'Onbekend',
    defaultAppAllSet: 'Comic Commander is de standaardapp voor alle stripformaten.',
    defaultAppApplyAll: 'Instellen voor alle stripformaten',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Instellen voor # gekozen formaat',
        other: 'Instellen voor # gekozen formaten',
      }),
    defaultAppOpenSettings: 'Instellen in Windows-instellingen…',
    defaultAppSelectAll: 'Alles selecteren',
    defaultAppRefresh: 'Opnieuw controleren',
    defaultAppApplied: 'Comic Commander is nu de standaardapp voor de gekozen stripformaten.',
    defaultAppOpenedSettings:
      'Geregistreerd. Bevestig de stripformaten in de Windows-instellingen – de status wordt bijgewerkt zodra je terugkomt.',
    defaultAppCancelled: 'Geannuleerd – de standaardapp is niet gewijzigd.',
    defaultAppPartial: (failed) => `Sommige formaten konden niet worden gewijzigd (${failed}).`,
    defaultAppFailed: (reason) => `De standaardapp kon niet worden ingesteld: ${reason}`,
    fileIntro:
      'Alle instellingen in één bestand – om te bewaren of mee te nemen naar een andere computer. Categorieën en leesposities horen er niet bij.',
    fileIntroWeb:
      'Alle instellingen in één bestand. In een browser horen taal, kleuren en de lezer bij dit apparaat; de cachelimieten horen bij de server.',
    export: 'Exporteren…',
    import: 'Importeren…',
    exported: (name) => `Opgeslagen als ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# instelling is overgenomen.',
        other: '# instellingen zijn overgenomen.',
      }),
    importReplaces: 'Een import vervangt de huidige instellingen.',
    chooseFile: 'Instellingenbestand',
    warning: {
      broken: (file) =>
        `Het instellingenbestand was beschadigd en is apart gezet${file ? ` (${file})` : ''}. De standaardwaarden gelden nu.`,
      unreadable: 'De instellingen konden niet worden gelezen. Wijzigingen worden niet opgeslagen.',
      newer_version:
        'De instellingen komen van een nieuwere versie. Wijzigingen worden niet opgeslagen.',
      invalid_value: (key) => `Een ongeldige waarde is genegeerd (${key}).`,
      unknown_dropped: 'Een onbekende instelling is genegeerd.',
      not_imported:
        '“Nieuwe covers naast de boeken opslaan” wordt nooit uit een bestand overgenomen – zet het hier aan als je het wilt.',
      other: 'Er was een probleem met de instellingen.',
    },
    saveFailed: (reason) => `De instellingen konden niet worden opgeslagen: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Categorie',
    noCategory: 'Geen categorie',
    manage: 'Categorieën beheren…',
    importOld: 'Oude configuratie importeren…',
    rescan: 'Opnieuw scannen',
    cancel: 'Annuleren',
    listLabel: 'Stripboeken',
    books,
    updated: (ms, now) => `bijgewerkt ${ago(ms, now)}`,
    refreshing: 'wordt bijgewerkt…',
    stopInfo: 'Lezen van ComicInfo stoppen (gaat verder bij de volgende scan)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Serie, nummer en auteurs worden uit de boeken gelezen (ComicInfo.xml) – ' +
      (left === null ? 'resterende tijd nog niet bekend' : `nog ${left}`),
    scanning: (count, dirs) => `Scannen… ${books(count)} in ${folders(dirs)}`,
    cancelled: (count) => `Scan geannuleerd – tot nu toe ${books(count)} gevonden`,
    unreachable: (ms) => `Map niet bereikbaar – je ziet de stand van ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# gekoppelde map overgeslagen',
        other: '# gekoppelde mappen overgeslagen',
      }),
    unreadableDirs: (count) => `${folders(count)} niet leesbaar`,
    truncated: 'Te veel boeken – de lijst stopt bij 500.000.',
    noBooks: (exts) => `Geen boeken van het type ${exts.join(' ')} in deze map.`,
    firstStartTitle: 'Nog geen categorie',
    firstStartText:
      'Een categorie is een map met strips; die wordt met alle submappen gescand. Je kunt er meer dan één toevoegen.',
    createCategory: 'Categorie maken…',
    useComics: (dir) => `${dir} gebruiken`,
    editCategory: 'Categorie bewerken…',
    configBroken: 'Het bestand met de categorieën was beschadigd en is apart gezet.',
    serverRestarted:
      'De server is opnieuw gestart – de covers en pagina’s die je hier ziet, zijn verouderd.',
    reload: 'Opnieuw laden',
    settingsProblem: 'Er is een probleem met de instellingen.',
    openSettings: 'Instellingen openen…',
  },
  grid: {
    gridLabel: 'Stripboeken',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+wel  -niet  "op een rij")',
    filterHint:
      'Woorden: minstens een ervan. +woord moet voorkomen, -woord mag niet. "woorden op een rij" (of \'…\'): precies achter elkaar.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Filter wissen',
    thumbSize: 'Covergrootte',
    sort: 'Volgorde',
    sortModes: {
      path: 'Map en naam',
      name: 'Bestandsnaam',
      series: 'Serie en nummer',
      date: 'Nieuwste eerst',
      size: 'Grootste eerst',
    },
    views: { flat: 'Alle boeken', series: 'Series', folders: 'Mappen' },
    viewLabel: 'Weergave',
    looks: { grid: 'Raster', shelf: 'Boekenplank' },
    lookLabel: 'Uiterlijk',
    topOf: { flat: '', series: 'Alle series', folders: 'Alle mappen' },
    levelNav: 'Niveau',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# deel', other: '# delen' }) : books(total);
      return `${kind === 'series' ? 'Serie' : 'Map'} ${name}, ${
        count === total ? all : `${n(count)} van ${all}`
      }${read ? `, ${n(read)} gelezen` : ''}`;
    },
    groupMenu: (name) => `Acties voor ${name}`,
    openGroup: 'Openen',
    readGroup: 'Eerste ongelezen boek lezen',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'naam', folder: 'map' },
    toTop: 'Naar boven',
    toBottom: 'Naar beneden',
    noMatch: 'Geen boek past bij het filter.',
    focused: (name, pos, count) => `${name}, ${n(pos)} van ${n(count)}`,
    bookMenu: (name) => `Acties voor ${name}`,
    read: 'Lezen',
    openExternal: 'Openen met standaardapp',
    download: 'Downloaden',
    reveal: reveal(),
    filterSeries: 'Filteren op serie',
    openFolder: 'Map openen',
    copyPath: 'Pad kopiëren',
    copied: 'Pad gekopieerd.',
    notCopied: 'Het pad kon niet worden gekopieerd – een browser staat dat alleen toe via HTTPS.',
  },
  reader: {
    back: 'Terug naar de covers',
    backKey: 'Esc',
    page: (no, count) => `Pagina ${no} van ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Naar pagina',
    loading: 'Boek wordt geopend…',
    unpacking: 'Wordt uitgepakt…',
    modeSingle: 'Enkele pagina (S)',
    modeContinuous: 'Doorlopend (S)',
    zoom: 'Zoom',
    zoomMode: 'Zoommodus',
    fitWidth: 'Paginabreedte',
    fitHeight: 'Paginahoogte',
    fitPage: 'Hele pagina',
    fullSize: 'Ware grootte',
    fullSizeIcon: '1:1',
    custom: 'Aangepaste zoom',
    zoomSlider: 'Zoomregelaar tonen',
    percent: (p) => `${p}%`,
    rotateLeft: 'Linksom draaien',
    rotateRight: 'Rechtsom draaien',
    toolbarPinned: 'Werkbalk altijd tonen',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `${deg}° gedraaid`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Van rechts naar links (M)',
    mangaFromInfo: 'Van rechts naar links – zo staat het in het boek (ComicInfo) (M)',
    fullscreen: 'Volledig scherm (F11)',
    nextBook: 'Volgend boek (])',
    prevBook: 'Vorig boek ([)',
    pageFailed: 'Deze pagina kan niet worden getoond.',
    retry: 'Opnieuw proberen',
    bookFailed: 'Dit boek kan niet worden gelezen.',
    openExternal: 'Openen met standaardapp',
    download: 'Downloaden',
    readerLabel: (name) => `Lezer: ${name}`,
    firstOfList: 'Dit is het eerste boek van de lijst.',
    lastOfList: 'Dit is het laatste boek van de lijst.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'Bestand',
    view: 'Weergave',
    category: 'Categorie',
    read: 'Lezen',
    help: 'Help',
    order: 'Volgorde',
    zoom: 'Zoom',
    paletteTitle: 'Opdrachtenpalet',
    palettePlaceholder: 'Typ een opdracht…',
    paletteEmpty: 'Geen opdracht gevonden.',
    aboutTitle: 'Over Comic Commander',
    aboutText:
      'Een stripbrowser voor CBZ, CBR, CB7, CBT en PDF – covers in een raster, met ingebouwde lezer.',
    version: 'Versie',
    platform: 'Platform',
    license: 'Licentie',
    licenseText: 'MIT',
    components: 'Onderdelen',
    componentsText:
      'Opensourceonderdelen en hun licenties: THIRD-PARTY-NOTICES.txt (wordt met de app meegeleverd)',
    source: 'Broncode',
    close: 'Sluiten',
  },
  categories: {
    manageTitle: 'Categorieën beheren',
    listLabel: 'Categorieën',
    untitled: '(nieuwe categorie)',
    add: 'Toevoegen',
    remove: 'Verwijderen',
    moveUp: 'Omhoog',
    moveDown: 'Omlaag',
    importOld: 'Oude configuratie importeren…',
    title: 'Titel',
    titlePlaceholder: 'Mapnaam, indien leeg',
    folder: 'Map',
    folderPlaceholder: '/pad/naar/strips of ~/Strips',
    folderPlaceholderWeb: 'Een map op de server, bijv. /comics',
    choose: 'Kiezen…',
    extensions: 'Bestandstypen',
    icon: 'Pictogram',
    sizes: 'Miniatuurgroottes',
    width: 'Breedte',
    height: 'Hoogte',
    suffix: 'Sidecar-achtervoegsel',
    suffixHint:
      'Achtervoegsel van oude miniatuurbestanden naast de boeken, bijv. “_xl” voor “Deel_xl.jpg”.',
    defaultSize: 'Standaard',
    addSize: 'Grootte toevoegen',
    removeSize: 'Grootte verwijderen',
    initialFilter: 'Beginfilter',
    initialFilterHint: 'Geldt wanneer de categorie voor het eerst wordt geopend.',
    empty:
      'Nog geen categorie. Voeg er een toe of importeer de configuratie van de oude Comic Commander.',
    save: 'Opslaan',
    cancel: 'Annuleren',
    discardQuestion: 'Wijzigingen negeren?',
    discard: 'Negeren',
    keepEditing: 'Verder bewerken',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Kies een map.';
        case 'no_extension':
          return 'Kies minstens één bestandstype.';
        case 'no_size':
          return 'Er is minstens één miniatuurgrootte nodig.';
        case 'too_many_sizes':
          return 'Maximaal vijf miniatuurgroottes.';
        case 'size_out_of_range':
          return 'Groottes moeten gehele getallen van 32 tot 2000 px zijn.';
        case 'bad_suffix':
          return 'Het achtervoegsel mag geen / \\ : bevatten en is maximaal 20 tekens lang.';
      }
    },
    importTitle: 'Oude configuratie importeren',
    importIntro: (file) => `Categorieën in ${file}:`,
    importNone: 'Het bestand bevat geen bruikbare categorie.',
    importColTitle: 'Titel',
    importColFolder: 'Map',
    importColTypes: 'Bestandstypen',
    importColSizes: 'Groottes',
    importColNotes: 'Opmerkingen',
    importSkipped: 'Niet geïmporteerd:',
    importAdd: 'Selectie toevoegen',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Map niet gevonden (toch geïmporteerd).';
        case 'unsupported_extension':
          return `Bestandstype ${note.detail ?? ''} wordt niet ondersteund.`;
        case 'duplicate':
          return 'Bestaat al.';
        case 'invalid_dims':
          return `Grootte ${note.detail ?? ''} valt buiten 32–2000 px.`;
        case 'invalid_dir':
          return 'Geen absolute map.';
        case 'no_extension':
          return 'Geen ondersteund bestandstype.';
        case 'too_many':
          return 'De limiet van 50 categorieën is bereikt.';
      }
    },
  },
  folders: {
    label: 'Mappen op de server',
    roots: 'Bibliotheek',
    listLabel: (path) => `Mappen in ${path}`,
    up: 'Eén map omhoog',
    open: 'Openen',
    use: 'Deze map gebruiken',
    close: 'Sluiten',
    loading: 'Laden…',
    empty: 'Hier staan geen mappen.',
    truncated: 'Alleen de eerste 2.000 mappen worden getoond.',
  },
  jobs: {
    thumbsTitle: 'Miniaturen maken',
    thumbsIntro:
      'Maakt de ontbrekende covers in alle groottes, zodat het raster scrolt zonder te wachten. Je kunt de app gewoon blijven gebruiken en dit venster sluiten.',
    scope: 'Categorieën',
    allCategories: 'Alle categorieën',
    start: 'Starten',
    pause: 'Pauzeren',
    resume: 'Hervatten',
    cancel: 'Annuleren',
    close: 'Sluiten',
    again: 'Nog een keer',
    counting: (found, existing) => `Tellen… ${n(found)} ontbreken, ${n(existing)} zijn er al`,
    progressLabel: 'Voortgang',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Gemaakt',
    skipped: 'Geen afbeelding',
    errors: 'Fouten',
    elapsed: 'Verstreken',
    remaining: 'Resterend',
    current: 'Nu',
    paused: 'Gepauzeerd',
    doneMessage: (count) =>
      pick(count, { one: '# miniatuur is gemaakt.', other: '# miniaturen zijn gemaakt.' }),
    cancelledMessage: (count) => `Geannuleerd – tot nu toe ${n(count)} gemaakt.`,
    nothingToDo: 'Alle covers zijn er al.',
    errorListTitle: (count) => `Mislukte boeken (${n(count)})`,
    toolbar: (percent) => `Miniaturen ${percent}%`,
    toolbarCounting: 'Miniaturen: tellen…',
    menuItem: 'Miniaturen maken…',
  },
  filing: {
    title: {
      imports: 'Nieuwe strips importeren',
      loose: 'Losse strips groeperen',
      empty: 'Lege mappen verwijderen',
      regroup: 'Strips opnieuw indelen',
    },
    intro: {
      imports: 'Bekijkt de boeken in de importmap en stelt voor elk boek een plaats voor.',
      loose:
        'Zoekt boeken die naast de mappen van de bibliotheek staan of waarvan elk deel in een eigen map staat (“Godzilla 01”, “Godzilla 02”), en stelt een map voor.',
      empty: 'Zoekt mappen waar geen enkel bestand in staat.',
      regroup:
        'Geeft de mappen van de series een andere indeling. Hele mappen worden verplaatst, met alles erin; hun namen blijven.',
    },
    nothingChanges: 'Er verandert niets totdat jij het zegt.',
    importFolder: (dir) => `Importmap: ${dir}`,
    look: 'Controleren',
    lookAgain: 'Opnieuw controleren',
    lookCancelled: 'Geannuleerd – er is niets gewijzigd.',
    keptPlan:
      'Dit plan is gemaakt voordat de pagina werd geladen. Controleer opnieuw om ook nieuwere boeken mee te nemen.',
    step: {
      listing: 'Boeken worden verzameld…',
      reading: 'Nieuwe boeken worden gelezen…',
      comparing: 'Vergelijken met de bibliotheek…',
      planning: 'Mappen worden gekozen…',
      folders: 'Lege mappen worden gezocht…',
      filing: 'Verplaatsen…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} van ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Voortgang',
    paused: 'Gepauzeerd',
    pause: 'Pauzeren',
    resume: 'Hervatten',
    cancel: 'Annuleren',
    close: 'Sluiten',
    nothing: {
      imports: 'Er staan geen boeken in de importmap.',
      loose: 'Alle boeken staan in de mappen van de bibliotheek.',
      empty: 'Er zijn geen lege mappen.',
      regroup: 'Alle seriemappen hebben deze indeling al.',
    },
    layoutLabel: 'Nieuwe mappen',
    layout: {
      auto: 'Zoals in de bibliotheek',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Geen mappen',
    },
    proposed: (shape) =>
      `De bibliotheek heeft geen mappen waaruit een indeling valt af te leiden. Voorstel: ${shape} – hierboven kun je een andere kiezen.`,
    order: (branches) => `Herkende indeling: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nieuwe exemplaren van boeken die er al zijn',
    discard: {
      delete: 'Definitief verwijderen',
      move: 'Naar de duplicatenmap verplaatsen',
    },
    why: {
      new: 'Nieuw',
      copy: 'Al in de bibliotheek',
      better: 'Beter dan het exemplaar in de bibliotheek',
      askCopy: 'Misschien al in de bibliotheek',
      askBranch: 'Waar horen ze thuis?',
      taken: 'Daar heeft een ander bestand deze naam al',
      noSeries: 'De naam noemt geen serie',
      unreadable: 'Niet leesbaar',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ze nemen de plaats in van het oude, dat naar de duplicatenmap gaat.',
      askCopy: 'Er gebeurt niets mee zolang je niets kiest.',
      askBranch: 'Er gebeurt niets mee zolang je niets kiest.',
      taken: 'Ze blijven waar ze zijn.',
      noSeries: 'Zet ze in een map met de naam van de serie en controleer opnieuw.',
      unreadable: 'Ze blijven waar ze zijn.',
    },
    needsDuplicates:
      'Alleen een server met een duplicatenmap (CC_DUPLICATES_MOVE_DIR) vervangt een boek.',
    allTo: 'Al deze boeken',
    pages,
    sameAs: (path) => `hetzelfde als ${path}`,
    maybeSameAs: (path) => `lijkt op ${path}`,
    whatWith: (name) => `Wat er met ${name} gebeurt`,
    stay: 'Laten staan',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nieuwe map)' : ''}`,
    discardIt: { delete: 'Verwijderen', move: 'Naar de duplicaten' },
    replaceIt: 'Het oude vervangen',
    showMore: (count) => `Nog ${n(count)} tonen`,
    more: (count) => `Nog ${n(count)} komen bij de volgende controle aan bod.`,
    unseen: (count) =>
      `Van ${books(count)} in de bibliotheek is de cover niet bekend: een tweede exemplaar valt dan alleen op door de naam. “Miniaturen maken” helpt.`,
    mountPoints:
      'Ook de map van een schijf die nu niet gekoppeld is, lijkt leeg: kijk de lijst daarop na.',
    folderCount: (count) => `Leeg, met de lege mappen erin: ${folders(count)}`,
    emptyToo: 'Lege mappen worden ook verwijderd.',
    intoSeries: 'Naar de map van hun serie',
    merges: 'Mappen van dezelfde serie',
    mergesHint:
      'Hun boeken gaan naar één map; een boek waarvan de bestandsnaam daar al bestaat, blijft staan.',
    nearly: 'Misschien dezelfde serie',
    seriesHint:
      'Kies de boeken van één serie en typ de naam ervan: ze gaan naar de map van die serie – de bestaande of een nieuwe.',
    seriesName: 'Naam van de serie',
    giveSeries: 'Toewijzen',
    clearSeries: 'Toewijzing opheffen',
    filterBooks: 'Boeken filteren',
    lastBooks: (count, when) => `Laatste keer: ${books(count)}, ${when}.`,
    undoingBooks: 'De boeken gaan terug naar waar ze de laatste keer vandaan kwamen.',
    regroupHint: (command: string) =>
      `Boeken van dezelfde serie worden hier niet bij elkaar gezet. Dat doet “${command}”.`,
    areaLabel: 'Deel van de bibliotheek',
    wholeCategory: 'De hele categorie',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nieuwe indeling',
    chooseShape: 'Maak een keuze',
    askShape:
      'Kies de nieuwe indeling: daarna zie je eerst de lijst met mappen, voordat er iets wordt verplaatst.',
    lastRun: (count, area, shape, when) =>
      `Laatste keer: ${folders(count)}${area ? ` uit ${area}` : ''} naar ${shape}, ${when}.`,
    undo: 'Ongedaan maken…',
    undoing: 'De mappen gaan terug naar waar ze de laatste keer vandaan kwamen.',
    notBack: 'Toch niet',
    nothingBack: 'Van de laatste keer kan niets ongedaan worden gemaakt.',
    filterFolders: 'Mappen filteren',
    allFolders: 'Alle',
    moveFolder: (from, to) => `${from} verplaatsen naar ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – daar staat al iets, dus de map blijft`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Er is geen map gekozen.'
        : `${folders(count)} met ${books(bookCount)} verplaatsen`,
    regroupStays: 'Wat blijft zoals het is',
    there: (count) => pick(count, { one: '# map staat al goed', other: '# mappen staan al goed' }),
    loose: (count) => pick(count, { one: '# los boek', other: '# losse boeken' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# andere map', other: '# andere mappen' })} met ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# seriemap verplaatst.', other: '# seriemappen verplaatst.' }),
    emptyGone: (count) => `Lege mappen verwijderd: ${n(count)}.`,
    skippedFolders: (count) => `Blijven staan: ${folders(count)}`,
    unknownFolder: 'Een map',
    folderBecause: {
      already_exists: 'Daar staat al iets met deze naam.',
      not_found: 'De map is er niet meer.',
      plan_expired: 'De map is na de controle gewijzigd.',
      other_drive:
        'De map zou op een andere schijf komen – mappen worden alleen verplaatst, nooit gekopieerd.',
      move_failed: 'De map kon niet worden verplaatst.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} opbergen${newFolders ? ` (nieuw: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} vervangen` : '',
        stay ? `${books(stay)} laten staan` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nieuw exemplaar wordt definitief uit de importmap verwijderd.',
        other: '# nieuwe exemplaren worden definitief uit de importmap verwijderd.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nieuw exemplaar gaat naar de duplicatenmap.',
        other: '# nieuwe exemplaren gaan naar de duplicatenmap.',
      }),
    apply: {
      books: 'Uitvoeren',
      regroup: 'Mappen verplaatsen',
      back: 'Terugzetten',
      folders: (count) => `${folders(count)} verwijderen`,
    },
    done: (filed, replaced, discarded) =>
      [
        `${books(filed)} opgeborgen`,
        replaced ? `${n(replaced)} vervangen` : '',
        discarded ? `${copies(discarded)} weggedaan` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Verwijderd: ${folders(count)}.`,
    foldersLeft: (count) => `Niet meer leeg en dus gebleven: ${folders(count)}.`,
    stopped: 'Geannuleerd – de rest is niet aangeraakt.',
    coversLeft: (count) =>
      pick(count, {
        one: '# coverafbeelding kon niet mee.',
        other: '# coverafbeeldingen konden niet mee.',
      }),
    skipped: (count) => `Blijven staan: ${books(count)}`,
    unknownBook: 'Een boek',
    skippedBecause: {
      already_exists: 'Daar staat al een bestand met deze naam.',
      duplicate_changed:
        'Het bestand is na de controle gewijzigd of is toch geen tweede exemplaar.',
      other_drive:
        'Het staat op een andere schijf – bestanden worden alleen verplaatst, nooit gekopieerd.',
    },
    toolbar: (percent) => (percent === null ? 'Opbergen…' : `Opbergen ${percent}%`),
  },
  duplicates: {
    find: 'Duplicaten zoeken…',
    findTitle: 'Duplicaten zoeken',
    intro: (category) =>
      `Zoekt in “${category}” naar boeken die er dubbel zijn: hetzelfde bestand, hetzelfde deel in een andere scan, een ander bestand of een ander formaat, of dezelfde naam.`,
    noCategory: 'Open eerst een categorie met boeken.',
    stages: 'Zoeken naar',
    stageIdentical: 'Identieke bestanden (altijd)',
    stageSimilar: 'Dezelfde eerste pagina’s in een ander bestand of formaat',
    stageScan:
      'Hetzelfde deel in een andere scan – vergelijkt alle pagina’s van mogelijke kandidaten',
    stageName: 'Dezelfde naam (Deel 01 / Deel 1) – een voorstel dat jij bevestigt',
    markSimilar:
      'Exemplaren met dezelfde pagina’s meteen markeren om te verwijderen (anders alleen identieke bestanden – de andere bevestig je per groep)',
    markScan:
      'Ook een andere scan van hetzelfde deel markeren als minstens 90% van de pagina’s overeenkomt (alleen binnen dezelfde hoofdmap, nooit het exemplaar met de grootste pagina’s; zwart-wit of een andere taal kan er hetzelfde uitzien)',
    scope: 'Waar zoeken',
    scopeAll: (count) => `De hele categorie (${books(count)})`,
    scopePart: (name, count) => `Alleen “${name}” (${books(count)})`,
    threshold: 'Hoe sterk de eerste pagina’s op elkaar moeten lijken',
    thresholds: { strict: 'Heel sterk', normal: 'Normaal', loose: 'Ongeveer' },
    rulesTitle: 'Welk exemplaar blijft',
    rulesHint: 'Van boven naar beneden: de eerste regel die de exemplaren onderscheidt, beslist.',
    rule: {
      complete: 'Geen ontbrekende pagina’s',
      noCopyName: 'Een naam zonder “kopie”',
      nameStyle: 'De schrijfwijze van je voorkeur',
      format: 'Het formaat van je voorkeur',
      resolution: 'De grotere pagina’s (vanaf 15%)',
      noExtras: 'Geen extra pagina’s aan het begin of einde',
      pages: 'Meer pagina’s',
      shortestPath: 'Het kortere pad',
      largerFile: 'Het grotere bestand',
      newest: 'Het nieuwste',
      oldest: 'Het oudste',
      hasComicInfo: 'Met ComicInfo',
      sameBytes: 'Het eerste van identieke bestanden',
      preferred: 'Het exemplaar in de bibliotheek',
    },
    nameStyle: 'Schrijfwijze van namen',
    nameStyles: {
      underscores: 'Met onderstrepingstekens (Asterix_01)',
      spaces: 'Met spaties (Asterix 01)',
    },
    ruleUp: (name) => `“${name}” omhoog`,
    ruleDown: (name) => `“${name}” omlaag`,
    formatOrder: 'Formaten, je voorkeur eerst',
    formatUp: (name) => `Meer voorkeur voor ${name}`,
    start: 'Zoeken',
    again: 'Opnieuw zoeken',
    pause: 'Pauzeren',
    resume: 'Hervatten',
    cancel: 'Annuleren',
    close: 'Sluiten',
    show: (count) => `${groups(count)} tonen`,
    phase: {
      listing: 'Boeken worden verzameld…',
      hashing: 'Bestanden worden vergeleken…',
      fingerprinting: 'Eerste pagina’s worden vergeleken…',
      scanning: 'Alle pagina’s van de kandidaten worden vergeleken…',
      grouping: 'Wordt gesorteerd…',
    },
    starting: 'Starten…',
    progressLabel: 'Voortgang',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Gepauzeerd',
    none: 'Geen duplicaten gevonden.',
    found: (g, b) => `${groups(g)} met ${books(b)} gevonden.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [`${books(left.hashing)} niet op gelijke inhoud gecontroleerd`]
          : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} niet geopend`] : []),
        ...(left.scanning === undefined ? ['niet naar andere scans gezocht'] : []),
        ...(left.scanning ? [`${books(left.scanning)} niet pagina voor pagina vergeleken`] : []),
      ];
      return `Het zoeken is geannuleerd – het resultaat is niet volledig${parts.length ? `: ${parts.join(', ')}` : ''}. Als je opnieuw zoekt, gaat het daar verder.`;
    },
    duration: (time) => `Duur ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} van ${n(of)} · Duur ${time}${left === null ? '' : ` · nog ${left} in deze fase`}`,
    about: (minutes) => {
      if (minutes < 1) return 'minder dan een minuut';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `ongeveer ${m} min`
        : m === 0
          ? `ongeveer ${h} uur`
          : `ongeveer ${h} uur ${m} min`;
    },
    truncatedNote: 'Meer dan 200.000 boeken – de rest is niet bekeken.',
    notComparable: (count) =>
      `${books(count)} ${pick(count, { one: 'kon', other: 'konden' })} niet op pagina’s worden vergeleken (titelpagina in één kleur).`,
    scanNotComparable: (count) =>
      `${books(count)} ${pick(count, { one: 'kon', other: 'konden' })} niet pagina voor pagina worden vergeleken (minder dan 5 pagina’s, te groot of beschadigd).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# boek kon niet worden gelezen.',
        other: '# boeken konden niet worden gelezen.',
      }),
    cachePartly:
      'Niet alles wat is gelezen, kon worden onthouden – de volgende keer worden sommige boeken opnieuw gelezen.',
    cacheNone:
      'Wat is gelezen, kon niet worden opgeslagen – de volgende keer begint het zoeken van voren af aan.',
    toolbarDone: (g) => `Duplicaten: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicaten…'
        : `Duplicaten ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicaten · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} uit ${groups(from)} te verwijderen (${bytes(size)})`,
    suggested: (count) => `${n(count)} beslis jij`,
    groupPlan: (remove, open) =>
      `1 blijft, ${n(remove)} te verwijderen${open ? `, ${n(open)} beslis jij` : ''}`,
    undecided: (count) => `${n(count)} onbeslist`,
    groupsLabel: 'Groepen',
    copiesLabel: (pos, count, kind) => `Groep ${n(pos)} van ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'beslist',
    groupUndecided: 'onbeslist',
    groupNothing: 'niets te verwijderen',
    groupShown: 'ter informatie',
    onlyShown: (count) => `${n(count)} ter informatie`,
    kind: {
      identical: 'identiek',
      scan: 'hetzelfde deel',
      similar: 'dezelfde eerste pagina’s',
      contained: 'het ene in het andere',
      partial: 'gedeeltelijk gelijk',
      name: 'dezelfde naam',
    },
    state: {
      keep: 'Blijft',
      remove: 'Wordt verwijderd',
      suggested: 'Een tweede exemplaar? – jij beslist',
      same: 'Hetzelfde bestand (andere naam)',
      open: 'Onbeslist',
      shown: 'Geen tweede exemplaar – alleen ter informatie',
    },
    reason: (rule) => `reden: ${lower(rule)}`,
    reasonManual: 'door jou gekozen',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `is vanbinnen ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} per pagina`,
    brokenPages: (count) => `${pages(count)} niet leesbaar`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediaan)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% van de pagina’s zit ook in ${name === null ? 'het exemplaar dat blijft' : `“${name}”`}`,
    containedIn: (name) => `zit in “${name}”`,
    contains: (name) => `bevat “${name}”`,
    samePages: 'alle pagina’s gelijk',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} alleen hier, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: '# pagina ontbreekt hier', other: '# pagina’s ontbreken hier' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# pagina verschilt', other: '# pagina’s verschillen' })} ${AT[at]}`
            : `${pages(mine)} hier, ${n(theirs)} daar, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'en nog # verschil', other: 'en nog # verschillen' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'de referentie' : `wijkt ${d} van de 64 af`),
    links: (count) =>
      pick(count, { one: '# naam voor dit bestand', other: '# namen voor dit bestand' }),
    keepThis: 'Dit exemplaar behouden',
    mark: 'Verwijderen',
    unmark: 'Niet verwijderen',
    read: 'Lezen',
    applyRules: 'Regels toepassen',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Opruimen…' : `${copies(count)} uit ${groups(from)} opruimen (${bytes(size)})…`,
    more: 'Meer…',
    less: 'Minder',
    advanced: 'Geavanceerd: wat er wordt gezocht en welk exemplaar blijft',
    script: 'Script exporteren…',
    rules: 'Regels…',
    help: 'Enter behoudt een exemplaar, de spatiebalk markeert er een, Delete ruimt de gemarkeerde exemplaren op.',
    webNote:
      'Enter behoudt een exemplaar, de spatiebalk markeert er een. Deze server heeft geen map voor duplicaten: exporteer een script en voer het zelf uit, of stel een map in (serverhandleiding, “Duplicaten opruimen”).',
    empty: 'Geen duplicaten meer.',
    dedupeTitle: { trash: 'Duplicaten opruimen', move: 'Naar de duplicatenmap verplaatsen' },
    wayLegend: 'Waarheen',
    wayTrash: 'Naar de prullenmand',
    wayMove: 'Naar de duplicatenmap',
    wayFolder: (path) => `Map: ${path}`,
    wayNoFolder: 'Nog geen map gekozen.',
    wayFolderHint:
      'Een lege map op dezelfde schijf. Het pad onder de categorie blijft behouden, scans slaan de map over en leegmaken doe je zelf.',
    chooseFolder: 'Map kiezen…',
    onlyCertain: (count) =>
      `${books(count)} ${pick(count, { one: 'gaat', other: 'gaan' })} niet mee: de server verplaatst alleen exemplaren met dezelfde bytes of met overal dezelfde pagina’s.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# coverafbeelding ernaast kon niet mee.',
        other: '# coverafbeeldingen ernaast konden niet mee.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} uit ${groups(g)} ${pick(count, { one: 'gaat', other: 'gaan' })} ${TO[way]} (${bytes(size)}), coverafbeeldingen ernaast gaan mee. Elk exemplaar wordt vlak daarvoor nog eens gecontroleerd – een bestand dat na het zoeken is gewijzigd, blijft.`,
    dedupeKeep: 'blijft',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      `${groups(count)} zonder beslissing ${pick(count, { one: 'blijft zoals die is', other: 'blijven zoals ze zijn' })}.`,
    dedupePartial:
      'Het zoeken is geannuleerd: onder de boeken die niet zijn bekeken, kan een beter exemplaar zitten.',
    dedupeConfirm: (count, way) => `${n(count)} ${TO[way]} verplaatsen`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Er is niets ${TO[way]} verplaatst.`
        : `${books(count)} ${TO[way]} verplaatst (${bytes(size)}).`,
    dedupeCancelled: 'Geannuleerd – de rest blijft waar het is.',
    dedupeSkipped: (count) =>
      `${books(count)} ${pick(count, { one: 'is blijven staan', other: 'zijn blijven staan' })}:`,
    scriptTitle: 'Opruimscript exporteren',
    scriptIntro: (count, size) =>
      `Een shellscript voor ${copies(count)} (${bytes(size)}) dat je zelf leest en uitvoert, daar waar de bibliotheek staat – Comic Commander voert het nooit uit. Bij elke stap worden de bestanden opnieuw gecontroleerd.`,
    scriptAction: 'Wat het script doet',
    scriptMove: 'De exemplaren naar een map verplaatsen',
    scriptDelete: 'De exemplaren definitief verwijderen',
    scriptTarget: 'Map voor de exemplaren',
    scriptTargetHint:
      'Leeg of al eerder hiervoor gebruikt, met het pad dat geldt waar het script wordt uitgevoerd.',
    scriptReplace: 'Begin van de paden vervangen',
    scriptReplaceHint:
      'Als de bibliotheek anders heet waar het script wordt uitgevoerd – in een container /comics, op de host /mnt/user/Comics.',
    scriptFrom: 'Begin hier',
    scriptTo: 'Begin daar',
    scriptPreview: 'Eerste stappen',
    scriptPreviewing: 'Voorbeeld wordt gemaakt…',
    scriptMaking: 'Script wordt gemaakt…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# pad begint anders en blijft zoals het is.',
        other: '# paden beginnen anders en blijven zoals ze zijn.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} weggelaten: namen met besturingstekens kunnen niet in een script staan.`,
    scriptSave: 'Opslaan…',
    scriptDownload: 'Downloaden',
    scriptStore: 'Op de server opslaan',
    scriptCopy: 'Kopiëren',
    scriptSaved: (name) => `Opgeslagen: ${name}. Uitvoeren met: sh <bestand>`,
    scriptStored: (path) =>
      `Opgeslagen: ${path} – dat is het pad in de container; op de host staat het in de map die aan /config is gekoppeld. Voer het daar uit met: sh <bestand>`,
    scriptCopied: 'Gekopieerd.',
    scriptNotCopied: 'Kopiëren is niet gelukt – gebruik het bestand.',
  },
};

export default texts;
