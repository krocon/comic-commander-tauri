import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('lb');
const books = (count: number) => pick(count, { one: '# Buch', other: '# Bicher' });
const folders = (count: number) => pick(count, { one: '# Dossier', other: '# Dossieren' });
/** Before a consonant that takes the n away (n-rule): „3 Dossiere mat …“. */
const foldersCut = (count: number) => pick(count, { one: '# Dossier', other: '# Dossiere' });
const pages = (count: number) => pick(count, { one: '# Säit', other: '# Säiten' });
const groups = (count: number) => pick(count, { one: '# Grupp', other: '# Gruppen' });
/** N-rule: „3 Gruppe mat …“. */
const groupsCut = (count: number) => pick(count, { one: '# Grupp', other: '# Gruppe' });
const copies = (count: number) => pick(count, { one: '# Exemplaire', other: '# Exemplairen' });
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * The n-rule before a number: „vun 3“ (dräi), but „vu 4“ (véier). The first word of the spoken
 * number counts, and those of 4 to 7 begin with a consonant that takes the n away.
 */
function before(word: string, count: number): string {
  let first = count;
  while (first >= 1000) first = Math.floor(first / 1000);
  if (first >= 100) first = Math.floor(first / 100);
  first = first % 10 === 0 ? first / 10 : first % 10;
  return first >= 4 && first <= 7 ? word.slice(0, -1) : word;
}

const TO = { trash: 'an de Pabeierkuerf', move: 'an den Duplikat-Dossier' } as const;
const AT = { start: 'um Ufank', middle: 'an der Mëtt', end: 'um Enn' } as const;

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Am Finder weisen';
    case 'explorer':
      return 'Am Explorer weisen';
    default:
      return 'Am Fichiersmanager weisen';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  const m = Math.floor(s / 60);
  const h = Math.floor(s / 3600);
  if (s < 60) return 'grad elo';
  if (s < 3600) return `${before('virun', m)} ${m} min`;
  if (s < 86400) return `${before('virun', h)} ${h} h`;
  return `${before('den', new Date(ms).getDate())} ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorie ${i + 1}`]),
    ),
    'app.palette': 'Kommandopalett …',
    'app.manageCategories': 'Kategorië verwalten …',
    'app.importConfig': 'Al Konfiguratioun importéieren …',
    'app.generateThumbs': 'Miniaturen erstellen …',
    'app.findDuplicates': 'Duplikater sichen …',
    'app.showDuplicates': 'Duplikater weisen',
    'app.importBooks': 'Nei Comics importéieren …',
    'app.groupBooks': 'Lass Comics gruppéieren …',
    'app.regroupBooks': 'Comics nei gruppéieren …',
    'app.removeEmptyFolders': 'Eidel Dossieren ewechhuelen …',
    'app.settings': 'Astellungen …',
    'app.defaultApp': 'Als Standard-App fir Comics festleeën …',
    'app.about': 'Iwwer Comic Commander',
    'app.quit': 'App zoumaachen',
    'app.rescan': 'Kategorie nei aliesen',
    'app.focusMenu': 'Menüleescht',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Vue: all Bicher',
    'view.mode.series': 'Vue: Serien',
    'view.mode.folders': 'Vue: Dossieren',
    'view.look.grid': 'Duerstellung: Raster',
    'view.look.shelf': 'Duerstellung: Regal',
    'view.look.toggle': 'Tëscht Raster a Regal wiesselen',
    'view.sizeUp': 'Méi grouss Coveren',
    'view.sizeDown': 'Méi kleng Coveren',
    'view.sort.path': 'Reiefolleg: Dossier an Numm',
    'view.sort.name': 'Reiefolleg: Fichiersnumm',
    'view.sort.series': 'Reiefolleg: Serie an Nummer',
    'view.sort.date': 'Reiefolleg: déi neist fir d’éischt',
    'view.sort.size': 'Reiefolleg: déi gréisst fir d’éischt',
    'view.toTop': 'No uewen',
    'view.toBottom': 'No ënnen',
    'grid.left': 'Cursor no lénks',
    'grid.right': 'Cursor no riets',
    'grid.up': 'Cursor no uewen',
    'grid.down': 'Cursor no ënnen',
    'grid.pageUp': 'Säit no uewen',
    'grid.pageDown': 'Säit no ënnen',
    'grid.home': 'Éischt Buch',
    'grid.end': 'Lescht Buch',
    'grid.read': 'Liesen',
    'grid.menu': 'Aktioune fir d’Buch …',
    'grid.escape': 'Filter läschen',
    'grid.levelUp': 'Een Niveau erop',
    'book.openExternal': 'Mat der Standard-App opmaachen',
    'book.download': 'Eroflueden',
    'book.reveal': reveal(),
    'book.filterSeries': 'No der Serie filteren',
    'book.openFolder': 'Dossier opmaachen',
    'book.copyPath': 'Pad kopéieren',
    'reader.next': 'Nächst Säit',
    'reader.prev': 'Vireg Säit',
    'reader.right': 'Säit no riets',
    'reader.left': 'Säit no lénks',
    'reader.first': 'Éischt Säit',
    'reader.last': 'Lescht Säit',
    'reader.rightEnd': 'Lescht Säit no riets',
    'reader.leftEnd': 'Lescht Säit no lénks',
    'reader.toggleMode': 'Eenzel Säit / fortlafend',
    'reader.zoom.width': 'Un d’Breet upassen',
    'reader.zoom.height': 'Un d’Héicht upassen',
    'reader.zoom.page': 'Ganz Säit',
    'reader.zoom.full': 'Voll Gréisst',
    'reader.zoom.next': 'Nächsten Zoom-Modus',
    'reader.zoom.prev': 'Viregen Zoom-Modus',
    'reader.zoomIn': 'Vergréisseren',
    'reader.zoomOut': 'Verklengeren',
    'reader.toggleZoomSlider': 'Zoom-Reegler weisen',
    'reader.rotateLeft': 'No lénks dréinen',
    'reader.rotateRight': 'No riets dréinen',
    'reader.toggleToolbar': 'Toolbar ëmmer weisen',
    'reader.toggleRtl': 'Vu riets no lénks (Manga)',
    'reader.fullscreen': 'Vollbild',
    'reader.nextBook': 'Nächst Buch',
    'reader.prevBook': 'Viregt Buch',
    'reader.close': 'Zréck bei d’Coveren',
  },
  errors: {
    not_found: 'Den Dossier existéiert net.',
    permission_denied: 'Zougrëff refuséiert.',
    not_a_directory: 'Dat ass keen Dossier.',
    invalid_path: 'Gitt w.e.g. en absolutte Pad an (oder een, dee mat ~ ufänkt).',
    no_home_directory: 'Äre Benotzerdossier konnt net fonnt ginn.',
    io: 'Den Dossier konnt net gelies ginn.',
    invalid_categories:
      'D’Kategorië konnten net gespäichert ginn – kuckt w.e.g. no, wat Dir aginn hutt.',
    invalid_legacy_config: 'Dëse Fichier ass keng Konfiguratioun vum ale Comic Commander.',
    unknown_category: 'Dës Kategorie gëtt et net méi.',
    archive_error: 'D’Buch ass beschiedegt oder huet e Format, dat net gelies ka ginn.',
    archive_too_large: 'D’Buch ass ze grouss, fir sécher gelies ze ginn.',
    archive_encrypted: 'D’Buch ass verschlësselt.',
    unsupported_format: 'Dëst Buchformat gëtt nach net ënnerstëtzt.',
    unsupported_image: 'D’Bild kann net gelies ginn.',
    no_image: 'Am Buch ass kee Bild.',
    timeout: 'D’Liese vum Buch huet ze laang gedauert.',
    busy: 'Et ass grad ze vill lass – probéiert w.e.g. nach eng Kéier.',
    unknown_book: 'D’Buch steet net méi an der Lëscht – liest d’Kategorie nei an.',
    program_not_found: 'De Fichiersmanager konnt net gestart ginn.',
    job_running: 'Dës Aufgab leeft schonn.',
    invalid_menu: 'De Menü konnt net opgebaut ginn.',
    outside_library: 'Den Dossier muss an der Bibliothéik vum Server leien.',
    invalid_settings: 'Dëse Fichier ass keen Export vun den Astellunge vum Comic Commander.',
    duplicate_changed:
      'De Fichier huet sech zanter der Sich geännert oder ass dach keng exakt Kopie – e blouf, wou en ass.',
    trash_failed: 'De Fichier konnt net an de Pabeierkuerf geluecht ginn.',
    already_exists: 'Am Duplikat-Dossier gëtt et schonn e Fichier mat dësem Numm.',
    other_drive:
      'Den Duplikat-Dossier läit op engem anere Lafwierk – Fichiere ginn nëmme geréckelt, ni kopéiert.',
    read_only: 'D’Bibliothéik ass schreifgeschützt: Näischt ka geréckelt ginn.',
    move_failed: 'De Fichier konnt net geréckelt ginn.',
    invalid_move_dir:
      'Dësen Dossier ka keng Duplikater ophuelen. Wielt en eidelen Dossier (oder deen, deen Dir virdru benotzt hutt), dee keng Kategorie ass a keng enthält.',
    invalid_import_dir:
      'Den Import-Dossier vum Server kann net benotzt ginn: E muss do sinn, beschreifbar sinn an däerf keng Kategorie enthalen.',
    plan_expired: 'Dëse Plang gëllt net méi – kuckt nach eng Kéier no.',
    old_set_aside:
      'Dat aalt Buch läit am Duplikat-Dossier: Dat neit konnt seng Plaz net anhuelen, an dat aalt konnt net zréckgeréckelt ginn.',
    moved_partly:
      'Nëmmen en Deel vum Dossier konnt geréckelt ginn: De Rescht läit nach op der aler Plaz. Kuckt Iech déi zwee un.',
    exports_full: 'Den Dossier fir Skripter um Server ass voll – huelt do al Skripter ewech.',
    export_too_large:
      'D’Skript géif ze grouss ginn. Raumt fir d’éischt en Deel vun den Exemplairen op.',
    invalid_export: 'Gitt w.e.g. absolut Pied an, z. B. /mnt/user/Comics.',
    backend_unavailable: 'De Backend äntwert net.',
    unknown: 'Et ass eppes schifgaangen.',
  },
  settings: {
    title: 'Astellungen',
    search: 'An den Astellunge sichen',
    searchPlaceholder: 'Sichen …',
    sectionsLabel: 'Beräicher',
    sections: {
      general: 'Allgemeng',
      grid: 'Coveren',
      reader: 'Lieser',
      thumbs: 'Miniaturen',
      storage: 'Cache',
      file: 'Export an Import',
    },
    results: (count) => pick(count, { one: '# Astellung fonnt', other: '# Astellunge fonnt' }),
    noResults: 'Keng Astellung passt.',
    labels: {
      'general.language': 'Sprooch',
      'appearance.theme': 'Faarfschema',
      'grid.titles': 'Fichiersnumm ënner all Cover weisen',
      'grid.look': 'Duerstellung vun enger neier Kategorie',
      'grid.size': 'Cover-Gréisst vun enger neier Kategorie',
      'reader.mode': 'Säiten',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Vu riets no lénks liesen (Manga)',
      'reader.preload': 'Säiten am Viraus lueden',
      'reader.zoomSlider': 'Zoom-Reegler weisen',
      'reader.toolbarPinned': 'Toolbar ëmmer weisen',
      'thumbs.auto': 'Fehlend Coveren no all Aliesen erstellen',
      'thumbs.threads': 'Threads beim Erstelle vun de Miniaturen',
      'covers.readSidecars': 'Miniaturen niewent de Bicher benotzen',
      'covers.writeSidecars': 'Nei Coveren niewent de Bicher späicheren',
      'covers.cacheLimitMb': 'Cover-Cache, héchstens (MB)',
      'reader.cacheLimitMb': 'Ausgepaakt Säiten, héchstens (MB)',
    },
    hints: {
      'general.language': 'Wiesselt direkt, ouni Neistart.',
      'appearance.theme':
        'Däischter ass d’Schema vum ale Comic Commander; Pabeier an Tënt si fir Comics gemaach.',
      'grid.titles': '',
      'grid.look':
        'Eng Kategorie, déi Dir schonn eng Kéier opgemaach hutt, behält hir Duerstellung.',
      'grid.size': 'Eng Kategorie, déi Dir schonn eng Kéier opgemaach hutt, behält hir Gréisst.',
      'reader.mode': 'Eng Säit no där anerer oder all Säiten ënnereneen.',
      'reader.zoom': 'Wourun de Lieser eng Säit upasst. E mierkt sech, wat Dir do wielt.',
      'reader.rtl':
        'Bicher, bei deenen et esou an der ComicInfo steet, ginn esouwisou vu riets no lénks gelies.',
      'reader.preload': 'Mat méi Säite geet d’Bliedere méi séier, et brauch awer méi Späicher.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Leeft roueg am Hannergrond; ausgeschalt schount et d’Batterie an en NAS, dee schléift.',
      'thumbs.threads':
        '0 wielt eng Zuel, déi bei dëse Computer passt (héchstens 4). Bei enger méi héijer Zuel ginn esou vill Coveren op eemol erstallt; dat brauch méi Späicher a ka mat enger eenzeger Festplack méi lues sinn.',
      'covers.readSidecars':
        'Fichiere wéi „Band.jpg“ oder „Band_xl.jpg“, déi den ale Comic Commander do hannerlooss huet.',
      'covers.writeSidecars':
        'Normalerweis aus: De Comic Commander schreift näischt an Är Comic-Dossieren. Wann et un ass, gëtt all neie Cover och niewent sengem Buch gespäichert („Band.cbz.jpg“) – Fichieren, déi et scho gëtt, ginn ni ersat.',
      'covers.cacheLimitMb': 'Wann de Cache voll ass, ginn déi eelst Covere fir d’éischt geläscht.',
      'reader.cacheLimitMb':
        'Säiten aus 7z- a solide RAR-Bicher ginn eng Kéier fir d’Liesen ausgepaakt.',
    },
    options: {
      'general.language': { system: 'Wéi de System' },
      'appearance.theme': {
        dark: 'Däischter',
        light: 'Hell',
        system: 'Wéi de System',
        paper: 'Pabeier',
        ink: 'Tënt',
      },
      'grid.look': { grid: 'Raster', shelf: 'Regal' },
      'grid.size': {
        category: 'De Standard vun der Kategorie',
        smallest: 'Déi klengst',
        largest: 'Déi gréisst',
      },
      'reader.mode': { single: 'Eenzel Säit', continuous: 'Fortlafend' },
      'reader.zoom': {
        width: 'Un d’Breet upassen',
        height: 'Un d’Héicht upassen',
        page: 'Ganz Säit',
        full: 'Voll Gréisst',
        custom: 'Eegenen Zoom',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'geännert',
    resetSection: 'Dëse Beräich zrécksetzen',
    resetAll: 'All Astellungen zrécksetzen',
    resetAllQuestion: 'All Astellungen op de Standard zrécksetzen?',
    reset: 'Zrécksetzen',
    cancel: 'Ofbriechen',
    close: 'Zoumaachen',
    usageTitle: 'Beluecht',
    usageLoading: 'Gëtt gemooss …',
    coverUsage: (files, size) =>
      `Coveren: ${pick(files, { one: '# Fichier', other: '# Fichieren' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Ausgepaakt Säiten: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Cover-Cache eidel maachen',
    clearPages: 'Ausgepaakt Säite läschen',
    cleared: 'De Cache gouf eidel gemaach.',
    clearFailed: 'De Cache konnt net eidel gemaach ginn.',
    clearWhileJob: 'Elo net – et gi grad Miniaturen erstallt.',
    defaultAppTitle: 'Standard-App fir Comics',
    defaultAppIntroDirect:
      'Comic-Fichieren (.cbz, .cbr, .cb7, .cbt) mat engem Duebelklick direkt am Comic Commander opmaachen.',
    defaultAppIntroWindows:
      'De Comic Commander fir Comic-Fichieren (.cbz, .cbr, .cb7, .cbt) registréieren. Wa Windows e Format schonn enger anerer App zougewisen huet, ginn d’Windows-Astellungen op, fir datt Dir et confirméiere kënnt.',
    defaultAppUnavailable:
      'D’Standard-App kann nëmmen an der installéierter App festgeluecht ginn (net an engem lokalen Entwécklungs-Build).',
    defaultAppFormatsLabel: 'Comic-Formater',
    defaultAppLoading: 'Déi aktuell Standard-App gëtt gepréift …',
    defaultAppLoadFailed: 'Déi aktuell Standard-App konnt net gepréift ginn.',
    defaultAppIsDefault: 'Standard-App',
    defaultAppOther: (app) => `Aktuell: ${app}`,
    defaultAppNotDefault: 'Net festgeluecht',
    defaultAppUnknown: 'Onbekannt',
    defaultAppAllSet: 'De Comic Commander ass d’Standard-App fir all Comic-Formater.',
    defaultAppApplyAll: 'Fir all Comic-Formater festleeën',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Fir # gewielt Format festleeën',
        other: 'Fir # gewielt Formater festleeën',
      }),
    defaultAppOpenSettings: 'An de Windows-Astellunge festleeën …',
    defaultAppSelectAll: 'Alles auswielen',
    defaultAppRefresh: 'Nach eng Kéier préiwen',
    defaultAppApplied: 'De Comic Commander ass elo d’Standard-App fir déi gewielt Comic-Formater.',
    defaultAppOpenedSettings:
      'Registréiert. Confirméiert d’Comic-Formater an de Windows-Astellungen – de Status gëtt aktualiséiert, wann Dir zréckkommt.',
    defaultAppCancelled: 'Ofgebrach – d’Standard-App gouf net geännert.',
    defaultAppPartial: (failed) => `E puer Formater konnten net geännert ginn (${failed}).`,
    defaultAppFailed: (reason) => `D’Standard-App konnt net festgeluecht ginn: ${reason}`,
    fileIntro:
      'All Astellungen an engem Fichier – fir se opzehiewen oder op en anere Computer matzehuelen. Kategorien a Liespositioune sinn net dobäi.',
    fileIntroWeb:
      'All Astellungen an engem Fichier. Am Browser gehéiere Sprooch, Faarwen an de Lieser zu dësem Apparat; d’Cache-Limitte gehéieren zum Server.',
    export: 'Exportéieren …',
    import: 'Importéieren …',
    exported: (name) => `Gespäichert als ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# Astellung gouf iwwerholl.',
        other: '# Astellunge goufen iwwerholl.',
      }),
    importReplaces: 'En Import ersetzt déi aktuell Astellungen.',
    chooseFile: 'Fichier mat den Astellungen',
    warning: {
      broken: (file) =>
        `De Fichier mat den Astellunge war futti a gouf op d’Säit geluecht${file ? ` (${file})` : ''}. Elo gëllen d’Standardwäerter.`,
      unreadable: 'D’Astellunge konnten net gelies ginn. Ännerunge ginn net gespäichert.',
      newer_version:
        'D’Astellunge komme vun enger méi neier Versioun. Ännerunge ginn net gespäichert.',
      invalid_value: (key) => `En ongëltege Wäert gouf ignoréiert (${key}).`,
      unknown_dropped: 'Eng onbekannt Astellung gouf ignoréiert.',
      not_imported:
        '„Nei Coveren niewent de Bicher späicheren“ gëtt ni aus engem Fichier iwwerholl – schalt et hei an, wann Dir et wëllt.',
      other: 'Et gouf e Problem mat den Astellungen.',
    },
    saveFailed: (reason) => `D’Astellunge konnten net gespäichert ginn: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategorie',
    noCategory: 'Keng Kategorie',
    manage: 'Kategorië verwalten …',
    importOld: 'Al Konfiguratioun importéieren …',
    rescan: 'Nei aliesen',
    cancel: 'Ofbriechen',
    listLabel: 'Comics',
    books,
    updated: (ms, now) => `aktualiséiert ${ago(ms, now)}`,
    refreshing: 'gëtt aktualiséiert …',
    stopInfo: 'Liese vun der ComicInfo stoppen (geet beim nächsten Aliese weider)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Serie, Nummer an Auteure ginn aus de Bicher gelies (ComicInfo.xml) – ' +
      (left === null ? 'Reschtzäit nach net bekannt' : `nach ${left}`),
    scanning: (count, dirs) =>
      `Gëtt agelies … ${books(count)} ${before('an', dirs)} ${folders(dirs)}`,
    cancelled: (count) => `Aliesen ofgebrach – bis elo ${books(count)} fonnt`,
    unreachable: (ms) => `Dossier net z’erreechen – Dir gesitt de Stand vum ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# verlinkten Dossier iwwersprongen',
        other: '# verlinkt Dossieren iwwersprongen',
      }),
    unreadableDirs: (count) => `${folders(count)} net liesbar`,
    truncated: 'Ze vill Bicher – d’Lëscht hält bei 500.000 op.',
    noBooks: (exts) => `Keng Bicher vum Typ ${exts.join(' ')} an dësem Dossier.`,
    firstStartTitle: 'Nach keng Kategorie',
    firstStartText:
      'Eng Kategorie ass en Dossier mat Comics; e gëtt mat allen Ënnerdossieren agelies. Dir kënnt méi wéi eng uleeën.',
    createCategory: 'Kategorie uleeën …',
    useComics: (dir) => `${dir} benotzen`,
    editCategory: 'Kategorie beaarbechten …',
    configBroken: 'De Fichier mat de Kategorië war futti a gouf op d’Säit geluecht.',
    serverRestarted:
      'De Server gouf nei gestart – d’Coveren an d’Säiten, déi Dir hei gesitt, sinn net méi aktuell.',
    reload: 'Nei lueden',
    settingsProblem: 'Et gëtt e Problem mat den Astellungen.',
    openSettings: 'Astellungen opmaachen …',
  },
  grid: {
    gridLabel: 'Comics',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+muss  -net  "Wierder an der Rei")',
    filterHint:
      'Wierder: op d’mannst eent dovunner. +wuert muss virkommen, -wuert däerf net. "Wierder an der Rei" (oder \'…\'): genee hannereneen.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Filter läschen',
    thumbSize: 'Cover-Gréisst',
    sort: 'Reiefolleg',
    sortModes: {
      path: 'Dossier an Numm',
      name: 'Fichiersnumm',
      series: 'Serie an Nummer',
      date: 'Déi neist fir d’éischt',
      size: 'Déi gréisst fir d’éischt',
    },
    views: { flat: 'All Bicher', series: 'Serien', folders: 'Dossieren' },
    viewLabel: 'Vue',
    looks: { grid: 'Raster', shelf: 'Regal' },
    lookLabel: 'Duerstellung',
    topOf: { flat: '', series: 'All Serien', folders: 'All Dossieren' },
    levelNav: 'Niveau',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# Band', other: '# Bänn' }) : books(total);
      return `${kind === 'series' ? 'Serie' : 'Dossier'} ${name}, ${
        count === total ? all : `${n(count)} ${before('vun', total)} ${all}`
      }${read ? `, ${n(read)} gelies` : ''}`;
    },
    groupMenu: (name) => `Aktioune fir ${name}`,
    openGroup: 'Opmaachen',
    readGroup: 'Éischt ongeliest Buch liesen',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'Numm', folder: 'Dossier' },
    toTop: 'No uewen',
    toBottom: 'No ënnen',
    noMatch: 'Kee Buch passt bei de Filter.',
    focused: (name, pos, count) => `${name}, ${n(pos)} ${before('vun', count)} ${n(count)}`,
    bookMenu: (name) => `Aktioune fir ${name}`,
    read: 'Liesen',
    openExternal: 'Mat der Standard-App opmaachen',
    download: 'Eroflueden',
    reveal: reveal(),
    filterSeries: 'No der Serie filteren',
    openFolder: 'Dossier opmaachen',
    copyPath: 'Pad kopéieren',
    copied: 'Pad kopéiert.',
    notCopied: 'De Pad konnt net kopéiert ginn – e Browser erlaabt dat nëmmen iwwer HTTPS.',
  },
  reader: {
    back: 'Zréck bei d’Coveren',
    backKey: 'Esc',
    page: (no, count) => `Säit ${no} ${before('vun', count)} ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Op d’Säit goen',
    loading: 'D’Buch gëtt opgemaach …',
    unpacking: 'Gëtt ausgepaakt …',
    modeSingle: 'Eenzel Säit (S)',
    modeContinuous: 'Fortlafend (S)',
    zoom: 'Zoom',
    zoomMode: 'Zoom-Modus',
    fitWidth: 'Un d’Breet upassen',
    fitHeight: 'Un d’Héicht upassen',
    fitPage: 'Ganz Säit',
    fullSize: 'Voll Gréisst',
    fullSizeIcon: '1:1',
    custom: 'Eegenen Zoom',
    zoomSlider: 'Zoom-Reegler weisen',
    percent: (p) => `${p} %`,
    rotateLeft: 'No lénks dréinen',
    rotateRight: 'No riets dréinen',
    toolbarPinned: 'Toolbar ëmmer weisen',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Ëm ${deg}° gedréint`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Vu riets no lénks (M)',
    mangaFromInfo: 'Vu riets no lénks – sou steet et am Buch (ComicInfo) (M)',
    fullscreen: 'Vollbild (F11)',
    nextBook: 'Nächst Buch (])',
    prevBook: 'Viregt Buch ([)',
    pageFailed: 'Dës Säit kann net gewise ginn.',
    retry: 'Nach eng Kéier probéieren',
    bookFailed: 'Dëst Buch kann net gelies ginn.',
    openExternal: 'Mat der Standard-App opmaachen',
    download: 'Eroflueden',
    readerLabel: (name) => `Lieser: ${name}`,
    firstOfList: 'Dat ass dat éischt Buch vun der Lëscht.',
    lastOfList: 'Dat ass dat lescht Buch vun der Lëscht.',
  },
  menus: {
    menuBar: 'Menü',
    file: 'Fichier',
    view: 'Vue',
    category: 'Kategorie',
    read: 'Liesen',
    help: 'Hëllef',
    order: 'Reiefolleg',
    zoom: 'Zoom',
    paletteTitle: 'Kommandopalett',
    palettePlaceholder: 'Kommando aginn …',
    paletteEmpty: 'Kee Kommando passt.',
    aboutTitle: 'Iwwer Comic Commander',
    aboutText:
      'E Comic-Browser fir CBZ, CBR, CB7, CBT a PDF – Coveren am Raster, mat agebautem Lieser.',
    version: 'Versioun',
    platform: 'Plattform',
    license: 'Lizenz',
    licenseText: 'MIT',
    components: 'Bestanddeeler',
    componentsText:
      'Open-Source-Bestanddeeler an hir Lizenzen: THIRD-PARTY-NOTICES.txt (gëtt mat der App geliwwert)',
    source: 'Quellcode',
    close: 'Zoumaachen',
  },
  categories: {
    manageTitle: 'Kategorië verwalten',
    listLabel: 'Kategorien',
    untitled: '(nei Kategorie)',
    add: 'Derbäisetzen',
    remove: 'Ewechhuelen',
    moveUp: 'No uewen',
    moveDown: 'No ënnen',
    importOld: 'Al Konfiguratioun importéieren …',
    title: 'Titel',
    titlePlaceholder: 'Numm vum Dossier, wann eidel',
    folder: 'Dossier',
    folderPlaceholder: '/pad/bei/comics oder ~/Comics',
    folderPlaceholderWeb: 'En Dossier um Server, z. B. /comics',
    choose: 'Auswielen …',
    extensions: 'Fichierstypen',
    icon: 'Icon',
    sizes: 'Miniaturgréissten',
    width: 'Breet',
    height: 'Héicht',
    suffix: 'Sidecar-Suffix',
    suffixHint:
      'Suffix vun ale Miniaturfichieren niewent de Bicher, z. B. „_xl“ fir „Band_xl.jpg“.',
    defaultSize: 'Standard',
    addSize: 'Gréisst derbäisetzen',
    removeSize: 'Gréisst ewechhuelen',
    initialFilter: 'Ufanksfilter',
    initialFilterHint: 'Gëllt, wann d’Kategorie fir d’éischte Kéier opgemaach gëtt.',
    empty:
      'Nach keng Kategorie. Leet eng un oder importéiert d’Konfiguratioun vum ale Comic Commander.',
    save: 'Späicheren',
    cancel: 'Ofbriechen',
    discardQuestion: 'Ännerunge verwerfen?',
    discard: 'Verwerfen',
    keepEditing: 'Weider beaarbechten',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Wielt w.e.g. en Dossier aus.';
        case 'no_extension':
          return 'Wielt op d’mannst ee Fichierstyp aus.';
        case 'no_size':
          return 'Et gëtt op d’mannst eng Miniaturgréisst gebraucht.';
        case 'too_many_sizes':
          return 'Héchstens fënnef Miniaturgréissten.';
        case 'size_out_of_range':
          return 'Gréisste musse ganz Zuele vun 32 bis 2000 px sinn.';
        case 'bad_suffix':
          return 'Am Suffix däerfen / \\ : net virkommen, an en huet héchstens 20 Zeechen.';
      }
    },
    importTitle: 'Al Konfiguratioun importéieren',
    importIntro: (file) => `Kategorien am Fichier ${file}:`,
    importNone: 'Am Fichier ass keng brauchbar Kategorie.',
    importColTitle: 'Titel',
    importColFolder: 'Dossier',
    importColTypes: 'Fichierstypen',
    importColSizes: 'Gréissten',
    importColNotes: 'Notizen',
    importSkipped: 'Net importéiert:',
    importAdd: 'Auswiel derbäisetzen',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Dossier net fonnt (trotzdeem importéiert).';
        case 'unsupported_extension':
          return `Fichierstyp ${note.detail ?? ''} gëtt net ënnerstëtzt.`;
        case 'duplicate':
          return 'Gëtt et schonn.';
        case 'invalid_dims':
          return `Gréisst ${note.detail ?? ''} läit net tëscht 32 an 2000 px.`;
        case 'invalid_dir':
          return 'Keen absoluten Dossier.';
        case 'no_extension':
          return 'Keen ënnerstëtzte Fichierstyp.';
        case 'too_many':
          return 'D’Limitt vu 50 Kategorien ass erreecht.';
      }
    },
  },
  folders: {
    label: 'Dossieren um Server',
    roots: 'Bibliothéik',
    listLabel: (path) => `Dossieren an ${path}`,
    up: 'Een Dossier erop',
    open: 'Opmaachen',
    use: 'Dësen Dossier benotzen',
    close: 'Zoumaachen',
    loading: 'Gëtt gelueden …',
    empty: 'Hei si keng Dossieren.',
    truncated: 'Nëmmen déi éischt 2.000 Dossiere gi gewisen.',
  },
  jobs: {
    thumbsTitle: 'Miniaturen erstellen',
    thumbsIntro:
      'Erstellt déi fehlend Coveren an alle Gréissten, fir datt de Raster ouni Waarde scrollt. Dir kënnt d’App weider benotzen an dësen Dialog zoumaachen.',
    scope: 'Kategorien',
    allCategories: 'All Kategorien',
    start: 'Starten',
    pause: 'Paus',
    resume: 'Weidermaachen',
    cancel: 'Ofbriechen',
    close: 'Zoumaachen',
    again: 'Nach eng Kéier',
    counting: (found, existing) => `Gëtt gezielt … ${n(found)} feelen, ${n(existing)} si schonn do`,
    progressLabel: 'Fortschrëtt',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Erstallt',
    skipped: 'Kee Bild',
    errors: 'Feeler',
    elapsed: 'Vergaangen',
    remaining: 'Reschtzäit',
    current: 'Elo',
    paused: 'Pauséiert',
    doneMessage: (count) =>
      pick(count, { one: '# Miniatur gouf erstallt.', other: '# Miniature goufen erstallt.' }),
    cancelledMessage: (count) => `Ofgebrach – bis elo ${n(count)} erstallt.`,
    nothingToDo: 'All Covere si schonn do.',
    errorListTitle: (count) => `Bicher mat Feeler (${n(count)})`,
    toolbar: (percent) => `Miniaturen ${percent} %`,
    toolbarCounting: 'Miniaturen: gëtt gezielt …',
    menuItem: 'Miniaturen erstellen …',
  },
  filing: {
    title: {
      imports: 'Nei Comics importéieren',
      loose: 'Lass Comics gruppéieren',
      empty: 'Eidel Dossieren ewechhuelen',
      regroup: 'Comics nei gruppéieren',
    },
    intro: {
      imports: 'Kuckt sech d’Bicher am Import-Dossier un a proposéiert fir all Buch eng Plaz.',
      loose:
        'Sicht Bicher, déi niewent den Dossiere vun der Bibliothéik leien oder bei deenen all Band an engem eegenen Dossier läit („Godzilla 01“, „Godzilla 02“), a proposéiert en Dossier.',
      empty: 'Sicht Dossieren, an deene kee Fichier läit.',
      regroup:
        'Bréngt d’Dossiere vun de Serien an eng aner Uerdnung. Et gi ganz Dossiere mat allem dra geréckelt; hir Nimm bleiwen.',
    },
    nothingChanges: 'Et ännert sech näischt, ier Dir et sot.',
    importFolder: (dir) => `Import-Dossier: ${dir}`,
    look: 'Nokucken',
    lookAgain: 'Nach eng Kéier nokucken',
    lookCancelled: 'Ofgebrach – et gouf näischt geännert.',
    keptPlan:
      'Dëse Plang gouf gemaach, ier d’Säit geluede gouf. Kuckt nach eng Kéier no, fir och méi nei Bicher dobäi ze hunn.',
    step: {
      listing: 'Bicher ginn opgelëscht …',
      reading: 'Nei Bicher gi gelies …',
      comparing: 'Gëtt mat der Bibliothéik verglach …',
      planning: 'Dossiere ginn ausgesicht …',
      folders: 'Eidel Dossiere gi gesicht …',
      filing: 'Gëtt geréckelt …',
    },
    counts: (done, total) =>
      total > 0 ? `${n(done)} ${before('vun', total)} ${n(total)}` : done > 0 ? n(done) : '',
    progressLabel: 'Fortschrëtt',
    paused: 'Pauséiert',
    pause: 'Paus',
    resume: 'Weidermaachen',
    cancel: 'Ofbriechen',
    close: 'Zoumaachen',
    nothing: {
      imports: 'Am Import-Dossier leie keng Bicher.',
      loose: 'All Bicher leien an den Dossiere vun der Bibliothéik.',
      empty: 'Et gëtt keng eidel Dossieren.',
      regroup: 'All Seriendossieren hunn dës Uerdnung schonn.',
    },
    layoutLabel: 'Nei Dossieren',
    layout: {
      auto: 'Wéi an der Bibliothéik',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Keng Dossieren',
    },
    proposed: (shape) =>
      `D’Bibliothéik huet keng Dossieren, aus deenen een eng Uerdnung erausliese kann. Virschlag: ${shape} – uewe kënnt Dir eng aner wielen.`,
    order: (branches) => `Erkannt Uerdnung: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nei Exemplaire vu Bicher, déi schonn do sinn',
    discard: {
      delete: 'Definitiv läschen',
      move: 'An den Duplikat-Dossier réckelen',
    },
    why: {
      new: 'Nei',
      copy: 'Schonn an der Bibliothéik',
      better: 'Besser wéi dat an der Bibliothéik',
      askCopy: 'Vläicht schonn an der Bibliothéik',
      askBranch: 'Wou gehéiere se hin?',
      taken: 'Do huet schonn en anere Fichier dësen Numm',
      noSeries: 'Am Numm steet keng Serie',
      unreadable: 'Net liesbar',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Si huelen d’Plaz vum alen an, dat an den Duplikat-Dossier kënnt.',
      askCopy: 'Domat geschitt näischt, soulaang Dir näischt auswielt.',
      askBranch: 'Domat geschitt näischt, soulaang Dir näischt auswielt.',
      taken: 'Si bleiwen, wou se sinn.',
      noSeries: 'Leet se an en Dossier mam Numm vun der Serie a kuckt nach eng Kéier no.',
      unreadable: 'Si bleiwen, wou se sinn.',
    },
    needsDuplicates:
      'Nëmmen e Server mat engem Duplikat-Dossier (CC_DUPLICATES_MOVE_DIR) ersetzt e Buch.',
    allTo: 'All dës Bicher',
    pages,
    sameAs: (path) => `d’selwecht wéi ${path}`,
    maybeSameAs: (path) => `ähnlech wéi ${path}`,
    whatWith: (name) => `Wat mat ${name} geschitt`,
    stay: 'Leie loossen',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (neien Dossier)' : ''}`,
    discardIt: { delete: 'Läschen', move: 'Bei d’Duplikater' },
    replaceIt: 'Dat aalt ersetzen',
    showMore: (count) => `Nach ${n(count)} weisen`,
    more: (count) => `Nach ${n(count)} komme beim nächsten Nokucken drun.`,
    unseen: (count) =>
      `${before('Vun', count)} ${books(count)} an der Bibliothéik ass de Cover net bekannt: En zweeten Exemplaire fält dann nëmmen um Numm op. „Miniaturen erstellen“ hëlleft.`,
    mountPoints:
      'Och den Dossier vun engem Lafwierk, dat de Moment net ugeschloss ass, gesäit eidel aus: Kuckt no, ob esou een an der Lëscht steet.',
    folderCount: (count) => `Eidel, mat hiren eidelen Ënnerdossieren: ${folders(count)}`,
    emptyToo: 'Eidel Dossieren ginn och ewechgeholl.',
    intoSeries: 'An den Dossier vun hirer Serie',
    merges: 'Dossiere vun der selwechter Serie',
    mergesHint:
      'Hir Bicher kommen an een Dossier; e Buch, deem säi Fichiersnumm do scho vergi ass, bleift leien.',
    nearly: 'Vläicht déi selwecht Serie',
    seriesHint:
      'Wielt d’Bicher vun enger Serie a gitt hiren Numm an: Si kommen an hiren Dossier – deen, deen et gëtt, oder en neien.',
    seriesName: 'Numm vun der Serie',
    giveSeries: 'Zouuerdnen',
    clearSeries: 'Zouuerdnung ophiewen',
    filterBooks: 'Bicher filteren',
    lastBooks: (count, when) => `Leschte Laf: ${books(count)}, ${when}.`,
    undoingBooks: 'D’Bicher kommen dohinner zréck, wou se virum leschte Laf louchen.',
    regroupHint: (command: string) =>
      `Bicher vun der selwechter Serie ginn hei net zesummegeluecht. Dat mécht „${command}“.`,
    areaLabel: 'Deel vun der Bibliothéik',
    wholeCategory: 'Déi ganz Kategorie',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nei Uerdnung',
    chooseShape: 'W.e.g. auswielen',
    askShape:
      'Wielt déi nei Uerdnung: Duerno kënnt d’Lëscht vun den Dossieren, ier eppes geréckelt gëtt.',
    lastRun: (count, area, shape, when) =>
      `Leschte Laf: ${folders(count)}${area ? ` aus ${area}` : ''} no ${shape}, ${when}.`,
    undo: 'Réckgängeg maachen …',
    undoing: 'D’Dossiere kommen dohinner zréck, wou se virum leschte Laf louchen.',
    notBack: 'Dach net',
    nothingBack: 'Vum leschte Laf kann näischt réckgängeg gemaach ginn.',
    filterFolders: 'Dossiere filteren',
    allFolders: 'All',
    moveFolder: (from, to) => `${from} no ${to} réckelen`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – do läit schonn eppes, dofir bleift en`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Keen Dossier ass ausgewielt.'
        : `${foldersCut(count)} mat ${books(bookCount)} réckelen`,
    regroupStays: 'Wat bleift, wéi et ass',
    there: (count) =>
      pick(count, {
        one: '# Dossier läit scho richteg',
        other: '# Dossiere leie scho richteg',
      }),
    loose: (count) => pick(count, { one: '# lasst Buch', other: '# lass Bicher' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# aneren Dossier', other: '# aner Dossiere' })} mat ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: '# Seriendossier geréckelt.',
        other: '# Seriendossiere geréckelt.',
      }),
    emptyGone: (count) => `Eidel Dossieren ewechgeholl: ${n(count)}.`,
    skippedFolders: (count) => `Leie bliwwen: ${folders(count)}`,
    unknownFolder: 'En Dossier',
    folderBecause: {
      already_exists: 'Do läit schonn eppes mat dësem Numm.',
      not_found: 'Den Dossier ass net méi do.',
      plan_expired: 'Den Dossier huet sech zanter dem Nokucke geännert.',
      other_drive: 'E kéim op en anert Lafwierk – Dossiere ginn nëmme geréckelt, ni kopéiert.',
      move_failed: 'Den Dossier konnt net geréckelt ginn.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} asortéieren${newFolders ? ` (nei: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} ersetzen` : '',
        stay ? `${books(stay)} leie loossen` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# neien Exemplaire gëtt definitiv aus dem Import-Dossier geläscht.',
        other: '# nei Exemplaire ginn definitiv aus dem Import-Dossier geläscht.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# neien Exemplaire kënnt an den Duplikat-Dossier.',
        other: '# nei Exemplaire kommen an den Duplikat-Dossier.',
      }),
    apply: {
      books: 'Ausféieren',
      regroup: 'Dossiere réckelen',
      back: 'Zréckréckelen',
      folders: (count) => `${folders(count)} ewechhuelen`,
    },
    done: (filed, replaced, discarded) =>
      [
        `${books(filed)} asortéiert`,
        replaced ? `${n(replaced)} ersat` : '',
        // n-rule: „3 Exemplaire verworf“
        discarded ? `${n(discarded)} Exemplaire verworf` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Ewechgeholl: ${folders(count)}.`,
    foldersLeft: (count) => `Net méi eidel an dofir nach do: ${folders(count)}.`,
    stopped: 'Ofgebrach – de Rescht gouf net ugeréiert.',
    coversLeft: (count) =>
      pick(count, {
        one: '# Coverbild konnt net matgoen.',
        other: '# Coverbiller konnten net matgoen.',
      }),
    skipped: (count) => `Leie bliwwen: ${books(count)}`,
    unknownBook: 'E Buch',
    skippedBecause: {
      already_exists: 'Do gëtt et schonn e Fichier mat dësem Numm.',
      duplicate_changed:
        'De Fichier huet sech zanter dem Nokucke geännert oder ass dach keen zweeten Exemplaire.',
      other_drive: 'E läit op engem anere Lafwierk – Fichiere ginn nëmme geréckelt, ni kopéiert.',
    },
    toolbar: (percent) => (percent === null ? 'Asortéieren …' : `Asortéieren ${percent} %`),
  },
  duplicates: {
    find: 'Duplikater sichen …',
    findTitle: 'Duplikater sichen',
    intro: (category) =>
      `Sicht an „${category}“ no Bicher, déi duebel do sinn: deeselwechte Fichier, deeselwechte Band an engem anere Scan, engem anere Fichier oder engem anere Format, oder deeselwechten Numm.`,
    noCategory: 'Maacht fir d’éischt eng Kategorie mat Bicher op.',
    stages: 'Wat gesicht gëtt',
    stageIdentical: 'Identesch Fichieren (ëmmer)',
    stageSimilar: 'Déiselwecht éischt Säiten an engem anere Fichier oder Format',
    stageScan:
      'Deeselwechte Band an engem anere Scan – vergläicht all Säite vun de méigleche Kandidaten',
    stageName: 'Deeselwechten Numm (Band 01 / Band 1) – e Virschlag, deen Dir confirméiert',
    markSimilar:
      'Exemplaire mat deeneselwechte Säiten direkt fir d’Ewechhuele markéieren (soss nëmmen identesch Fichieren – déi aner confirméiert Dir Grupp fir Grupp)',
    markScan:
      'Och en anere Scan vum selwechte Band markéieren, wann op d’mannst 90 % vun de Säiten iwwereneestëmmen (nëmmen ënner deemselwechten ieweschten Dossier, ni dee mat de méi grousse Säiten; schwaarz-wäiss oder eng aner Sprooch kann d’selwecht ausgesinn)',
    scope: 'Wou gesicht gëtt',
    scopeAll: (count) => `Déi ganz Kategorie (${books(count)})`,
    scopePart: (name, count) => `Just „${name}“ (${books(count)})`,
    threshold: 'Wéi ähnlech déi éischt Säite musse sinn',
    thresholds: { strict: 'Ganz ähnlech', normal: 'Normal', loose: 'Ongeféier' },
    rulesTitle: 'Wéi en Exemplaire bleift',
    rulesHint: 'Vun uewen no ënnen: Déi éischt Reegel, déi d’Exemplairen ënnerscheet, entscheet.',
    rule: {
      complete: 'Keng Säit feelt',
      noCopyName: 'En Numm ouni „Kopie“',
      nameStyle: 'D’Schreifweis, déi Dir léiwer hutt',
      format: 'D’Format, dat Dir léiwer hutt',
      resolution: 'Déi méi grouss Säiten (ab 15 %)',
      noExtras: 'Keng zousätzlech Säiten um Ufank oder Enn',
      pages: 'Méi Säiten',
      shortestPath: 'De méi kuerze Pad',
      largerFile: 'De méi grousse Fichier',
      newest: 'Deen neisten',
      oldest: 'Deen eelsten',
      hasComicInfo: 'Mat ComicInfo',
      sameBytes: 'Deen éischte vun identesche Fichieren',
      preferred: 'Deen aus der Bibliothéik',
    },
    nameStyle: 'Schreifweis vun den Nimm',
    nameStyles: {
      underscores: 'Mat Ënnerstrécher (Asterix_01)',
      spaces: 'Mat Espacen (Asterix 01)',
    },
    ruleUp: (name) => `„${name}“ no uewen`,
    ruleDown: (name) => `„${name}“ no ënnen`,
    formatOrder: 'Formater, dat léifst fir d’éischt',
    formatUp: (name) => `${name} no uewen`,
    start: 'Sichen',
    again: 'Nach eng Kéier sichen',
    pause: 'Paus',
    resume: 'Weidermaachen',
    cancel: 'Ofbriechen',
    close: 'Zoumaachen',
    show: (count) => `${groupsCut(count)} weisen`,
    phase: {
      listing: 'Bicher ginn opgelëscht …',
      hashing: 'Fichiere gi verglach …',
      fingerprinting: 'Déi éischt Säite gi verglach …',
      scanning: 'All Säite vun de Kandidate gi verglach …',
      grouping: 'Gëtt sortéiert …',
    },
    starting: 'Gëtt gestart …',
    progressLabel: 'Fortschrëtt',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pauséiert',
    none: 'Keng Duplikater fonnt.',
    found: (g, b) => `${groupsCut(g)} mat ${books(b)} fonnt.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} net op gläichen Inhalt gepréift`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} net opgemaach`] : []),
        ...(left.scanning === undefined ? ['net no anere Scans gesicht'] : []),
        ...(left.scanning ? [`${books(left.scanning)} net Säit fir Säit verglach`] : []),
      ];
      return `D’Sich gouf ofgebrach – d’Resultat ass net komplett${parts.length ? `: ${parts.join(', ')}` : ''}. Wann Dir nach eng Kéier sicht, geet et do weider.`;
    },
    duration: (time) => `Dauer ${time}`,
    times: (no, of, time, left) =>
      `Phas ${n(no)} ${before('vun', of)} ${n(of)} · Dauer ${time}${left === null ? '' : ` · nach ${left} an dëser Phas`}`,
    about: (minutes) => {
      if (minutes < 1) return 'manner wéi eng Minutt';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `ongeféier ${m} min`
        : m === 0
          ? `ongeféier ${h} h`
          : `ongeféier ${h} h ${m} min`;
    },
    truncatedNote: 'Méi wéi 200.000 Bicher – de Rescht gouf net ugekuckt.',
    notComparable: (count) =>
      pick(count, {
        one: '# Buch konnt net iwwer seng Säite verglach ginn (eefaarweg Titelsäit).',
        other: '# Bicher konnten net iwwer hir Säite verglach ginn (eefaarweg Titelsäit).',
      }),
    scanNotComparable: (count) =>
      `${pick(count, { one: '# Buch konnt', other: '# Bicher konnten' })} net Säit fir Säit verglach ginn (manner wéi 5 Säiten, ze grouss oder futti).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# Buch konnt net gelies ginn.',
        other: '# Bicher konnten net gelies ginn.',
      }),
    cachePartly:
      'D’Sich konnt sech net alles mierken – déi nächst liest e puer Bicher nach eng Kéier.',
    cacheNone: 'D’Sich konnt näischt späicheren – déi nächst fänkt vu vir un.',
    toolbarDone: (g) => `Duplikater: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikater …'
        : `Duplikater ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikater · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} aus ${groups(from)} ewechzehuelen (${bytes(size)})`,
    suggested: (count) => `${n(count)} entscheet Dir`,
    groupPlan: (remove, open) =>
      `1 bleift, ${n(remove)} ewechzehuelen${open ? `, ${n(open)} entscheet Dir` : ''}`,
    undecided: (count) => `${n(count)} nach op`,
    groupsLabel: 'Gruppen',
    copiesLabel: (pos, count, kind) =>
      `Grupp ${n(pos)} ${before('vun', count)} ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'entscheet',
    groupUndecided: 'nach op',
    groupNothing: 'näischt ewechzehuelen',
    groupShown: 'just zur Informatioun',
    onlyShown: (count) => `${n(count)} just zur Informatioun`,
    kind: {
      identical: 'identesch',
      scan: 'deeselwechte Band',
      similar: 'déiselwecht éischt Säiten',
      contained: 'een am aneren dran',
      partial: 'deelweis d’selwecht',
      name: 'deeselwechten Numm',
    },
    state: {
      keep: 'Bleift',
      remove: 'Gëtt ewechgeholl',
      suggested: 'En zweeten Exemplaire? – Dir entscheet',
      same: 'Deeselwechte Fichier (aneren Numm)',
      open: 'Nach op',
      shown: 'Keen zweeten Exemplaire – just zur Informatioun',
    },
    reason: (rule) => `Grond: ${lower(rule)}`,
    reasonManual: 'vun Iech gewielt',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `ass intern ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} pro Säit`,
    brokenPages: (count) => `${pages(count)} net liesbar`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (Median)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % vun de Säite sinn och an ${name === null ? 'deem Exemplaire, dee bleift' : `„${name}“`}`,
    containedIn: (name) => `enthalen an „${name}“`,
    contains: (name) => `enthält „${name}“`,
    samePages: 'all Säite sinn d’selwecht',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pick(mine, { one: '# Säit just hei', other: '# Säite just hei' })}, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: '# Säit feelt hei', other: '# Säite feelen hei' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# Säit ass', other: '# Säite sinn' })} ${AT[at]} anescht`
            : `${pages(mine)} hei, ${n(theirs)} do, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'an nach # Ënnerscheed', other: 'an nach # Ënnerscheeder' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'd’Referenz' : `wäicht ëm ${d} vu 64 of`),
    links: (count) =>
      pick(count, { one: '# Numm fir dëse Fichier', other: '# Nimm fir dëse Fichier' }),
    keepThis: 'Dëse behalen',
    mark: 'Ewechhuelen',
    unmark: 'Net ewechhuelen',
    read: 'Liesen',
    applyRules: 'Reegelen uwenden',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Opraumen …'
        : `${copies(count)} aus ${groups(from)} opraumen (${bytes(size)}) …`,
    more: 'Méi …',
    less: 'Manner',
    advanced: 'Erweidert: wat gesicht gëtt a wéi en Exemplaire bleift',
    script: 'Skript exportéieren …',
    rules: 'Reegelen …',
    help: 'Enter behält en Exemplaire, d’Espace-Tast markéiert een, Delete raumt déi markéiert op.',
    webNote:
      'Enter behält en Exemplaire, d’Espace-Tast markéiert een. Dëse Server huet keen Dossier fir Duplikater: Exportéiert e Skript a féiert et selwer aus, oder gitt en Dossier un (Server-Guide, „Duplikater opraumen“).',
    empty: 'Keng Duplikater méi.',
    dedupeTitle: { trash: 'Duplikater opraumen', move: 'An den Duplikat-Dossier réckelen' },
    wayLegend: 'Wouhin',
    wayTrash: 'An de Pabeierkuerf',
    wayMove: 'An den Duplikat-Dossier',
    wayFolder: (path) => `Dossier: ${path}`,
    wayNoFolder: 'Nach keen Dossier ausgewielt.',
    wayFolderHint:
      'En eidelen Dossier um selwechte Lafwierk. De Pad ënner der Kategorie bleift erhalen, beim Aliese gëtt den Dossier iwwersprongen, an eidel maacht Dir e selwer.',
    chooseFolder: 'Dossier auswielen …',
    onlyCertain: (count) =>
      `${pick(count, { one: '# Buch ass', other: '# Bicher sinn' })} net dobäi: De Server réckelt nëmmen Exemplairen, déi Byte fir Byte d’selwecht sinn oder duerchgoend déiselwecht Säiten hunn.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# Coverbild dernieft konnt net matgoen.',
        other: '# Coverbiller dernieft konnten net matgoen.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} aus ${groupsCut(g)} ${pick(count, { one: 'kënnt', other: 'kommen' })} ${TO[way]} (${bytes(size)}), Coverbiller dernieft gi mat. All Exemplaire gëtt direkt virdrun nach eng Kéier gepréift – e Fichier, dee sech zanter der Sich geännert huet, bleift.`,
    dedupeKeep: 'bleift',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# Grupp ouni Entscheedung bleift, wéi se ass.',
        other: '# Gruppen ouni Entscheedung bleiwen, wéi se sinn.',
      }),
    dedupePartial:
      'D’Sich gouf ofgebrach: Ënnert de Bicher, déi net ugekuckt goufen, kann e besseren Exemplaire sinn.',
    dedupeConfirm: (count, way) =>
      `${n(count)} ${TO[way]} ${way === 'trash' ? 'leeën' : 'réckelen'}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) => {
      const did = way === 'trash' ? 'geluecht' : 'geréckelt';
      return count === 0
        ? `Et gouf näischt ${TO[way]} ${did}.`
        : `${books(count)} ${TO[way]} ${did} (${bytes(size)}).`;
    },
    dedupeCancelled: 'Ofgebrach – de Rescht bleift, wou en ass.',
    dedupeSkipped: (count) =>
      pick(count, { one: '# Buch ass leie bliwwen:', other: '# Bicher si leie bliwwen:' }),
    scriptTitle: 'Skript fir d’Opraumen exportéieren',
    scriptIntro: (count, size) =>
      `E Shell-Skript fir ${copies(count)} (${bytes(size)}), dat Dir selwer liest an ausféiert, do wou d’Bibliothéik läit – de Comic Commander féiert et ni aus. All Schrëtt préift d’Fichieren nach eng Kéier.`,
    scriptAction: 'Wat d’Skript mécht',
    scriptMove: 'D’Exemplairen an en Dossier réckelen',
    scriptDelete: 'D’Exemplairen definitiv läschen',
    scriptTarget: 'Dossier fir d’Exemplairen',
    scriptTargetHint:
      'Eidel oder scho virdrun dofir benotzt, mam Pad, deen do gëllt, wou d’Skript leeft.',
    scriptReplace: 'Ufank vun de Pied ersetzen',
    scriptReplaceHint:
      'Wann d’Bibliothéik do, wou d’Skript leeft, anescht heescht – an engem Container /comics, um Host /mnt/user/Comics.',
    scriptFrom: 'Ufank hei',
    scriptTo: 'Ufank do',
    scriptPreview: 'Éischt Schrëtt',
    scriptPreviewing: 'Virschau gëtt erstallt …',
    scriptMaking: 'Skript gëtt erstallt …',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# Pad fänkt anescht un a bleift, wéi en ass.',
        other: '# Pied fänken anescht un a bleiwen, wéi se sinn.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} ausgelooss: Nimm mat Steierzeeche kënnen net an engem Skript stoen.`,
    scriptSave: 'Späicheren …',
    scriptDownload: 'Eroflueden',
    scriptStore: 'Um Server späicheren',
    scriptCopy: 'Kopéieren',
    scriptSaved: (name) => `Gespäichert: ${name}. Ausféiere mat: sh <Fichier>`,
    scriptStored: (path) =>
      `Gespäichert: ${path} – dat ass de Pad am Container; um Host läit et am Dossier, deen op /config weist. Do ausféiere mat: sh <Fichier>`,
    scriptCopied: 'Kopéiert.',
    scriptNotCopied: 'D’Kopéieren huet net geklappt – huelt w.e.g. de Fichier.',
  },
};

export default texts;
