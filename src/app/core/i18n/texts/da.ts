import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('da');
const books = (count: number) => pick(count, { one: '# bog', other: '# bøger' });
const folders = (count: number) => pick(count, { one: '# mappe', other: '# mapper' });
const pages = (count: number) => pick(count, { one: '# side', other: '# sider' });
const groups = (count: number) => pick(count, { one: '# gruppe', other: '# grupper' });
const copies = (count: number) => pick(count, { one: '# eksemplar', other: '# eksemplarer' });
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const TO = { trash: 'til papirkurven', move: 'til dubletmappen' } as const;
const AT = { start: 'i starten', middle: 'i midten', end: 'i slutningen' } as const;

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Vis i Finder';
    case 'explorer':
      return 'Vis i Stifinder';
    default:
      return 'Vis i filhåndtering';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'for et øjeblik siden';
  if (s < 3600) return `for ${Math.floor(s / 60)} min. siden`;
  if (s < 86400) return `for ${Math.floor(s / 3600)} t. siden`;
  return `den ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategori ${i + 1}`]),
    ),
    'app.palette': 'Kommandopalet…',
    'app.manageCategories': 'Administrer kategorier…',
    'app.importConfig': 'Importer gammel konfiguration…',
    'app.generateThumbs': 'Lav miniaturer…',
    'app.findDuplicates': 'Find dubletter…',
    'app.showDuplicates': 'Vis dubletter',
    'app.importBooks': 'Importer nye tegneserier…',
    'app.groupBooks': 'Saml løse tegneserier…',
    'app.regroupBooks': 'Omgrupper tegneserier…',
    'app.removeEmptyFolders': 'Fjern tomme mapper…',
    'app.settings': 'Indstillinger…',
    'app.defaultApp': 'Brug som standardapp til tegneserier…',
    'app.about': 'Om Comic Commander',
    'app.quit': 'Afslut',
    'app.rescan': 'Scan kategorien igen',
    'app.focusMenu': 'Menulinje',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Visning: alle bøger',
    'view.mode.series': 'Visning: serier',
    'view.mode.folders': 'Visning: mapper',
    'view.look.grid': 'Udseende: gitter',
    'view.look.shelf': 'Udseende: reol',
    'view.look.toggle': 'Skift mellem gitter og reol',
    'view.sizeUp': 'Større omslag',
    'view.sizeDown': 'Mindre omslag',
    'view.sort.path': 'Rækkefølge: mappe og navn',
    'view.sort.name': 'Rækkefølge: filnavn',
    'view.sort.series': 'Rækkefølge: serie og nummer',
    'view.sort.date': 'Rækkefølge: nyeste først',
    'view.sort.size': 'Rækkefølge: største først',
    'view.toTop': 'Til toppen',
    'view.toBottom': 'Til bunden',
    'grid.left': 'Markør til venstre',
    'grid.right': 'Markør til højre',
    'grid.up': 'Markør op',
    'grid.down': 'Markør ned',
    'grid.pageUp': 'Side op',
    'grid.pageDown': 'Side ned',
    'grid.home': 'Første bog',
    'grid.end': 'Sidste bog',
    'grid.read': 'Læs',
    'grid.menu': 'Handlinger for bogen…',
    'grid.escape': 'Ryd filter',
    'grid.levelUp': 'Et niveau op',
    'book.openExternal': 'Åbn med standardapp',
    'book.download': 'Hent',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrer på serien',
    'book.openFolder': 'Åbn mappe',
    'book.copyPath': 'Kopiér sti',
    'reader.next': 'Næste side',
    'reader.prev': 'Forrige side',
    'reader.right': 'Side til højre',
    'reader.left': 'Side til venstre',
    'reader.first': 'Første side',
    'reader.last': 'Sidste side',
    'reader.rightEnd': 'Sidste side til højre',
    'reader.leftEnd': 'Sidste side til venstre',
    'reader.toggleMode': 'Enkelt side / fortløbende',
    'reader.zoom.width': 'Tilpas til bredden',
    'reader.zoom.height': 'Tilpas til højden',
    'reader.zoom.page': 'Hele siden',
    'reader.zoom.full': 'Fuld størrelse',
    'reader.zoom.next': 'Næste zoomtilstand',
    'reader.zoom.prev': 'Forrige zoomtilstand',
    'reader.zoomIn': 'Zoom ind',
    'reader.zoomOut': 'Zoom ud',
    'reader.toggleZoomSlider': 'Vis zoomskyder',
    'reader.rotateLeft': 'Roter til venstre',
    'reader.rotateRight': 'Roter til højre',
    'reader.toggleToolbar': 'Vis altid værktøjslinjen',
    'reader.toggleRtl': 'Fra højre mod venstre (manga)',
    'reader.fullscreen': 'Fuld skærm',
    'reader.nextBook': 'Næste bog',
    'reader.prevBook': 'Forrige bog',
    'reader.close': 'Tilbage til omslagene',
  },
  errors: {
    not_found: 'Mappen findes ikke.',
    permission_denied: 'Adgang nægtet.',
    not_a_directory: 'Det er ikke en mappe.',
    invalid_path: 'Skriv en absolut sti (eller en, der begynder med ~).',
    no_home_directory: 'Din hjemmemappe kunne ikke findes.',
    io: 'Mappen kunne ikke læses.',
    invalid_categories: 'Kategorierne kunne ikke gemmes – tjek det, du har skrevet.',
    invalid_legacy_config: 'Filen er ikke en konfiguration fra den gamle Comic Commander.',
    unknown_category: 'Kategorien findes ikke længere.',
    archive_error: 'Bogen er beskadiget eller har et format, der ikke kan læses.',
    archive_too_large: 'Bogen er for stor til at blive læst sikkert.',
    archive_encrypted: 'Bogen er krypteret.',
    unsupported_format: 'Bogens format understøttes ikke endnu.',
    unsupported_image: 'Billedet kan ikke læses.',
    no_image: 'Bogen indeholder ingen billeder.',
    timeout: 'Det tog for lang tid at læse bogen.',
    busy: 'Der er for travlt lige nu – prøv igen.',
    unknown_book: 'Bogen er ikke længere på listen – scan kategorien igen.',
    program_not_found: 'Filhåndteringen kunne ikke startes.',
    job_running: 'Opgaven er allerede i gang.',
    invalid_menu: 'Menuen kunne ikke opbygges.',
    outside_library: 'Mappen skal ligge i serverens bibliotek.',
    invalid_settings: 'Filen er ikke en eksport af indstillingerne i Comic Commander.',
    duplicate_changed:
      'Filen er ændret siden søgningen eller er alligevel ikke en nøjagtig kopi – den blev liggende.',
    trash_failed: 'Filen kunne ikke flyttes til papirkurven.',
    already_exists: 'Der ligger allerede en fil med det navn i dubletmappen.',
    other_drive: 'Dubletmappen ligger på et andet drev – filer flyttes kun, de kopieres aldrig.',
    read_only: 'Biblioteket er skrivebeskyttet: Intet kan flyttes.',
    move_failed: 'Filen kunne ikke flyttes.',
    invalid_move_dir:
      'Mappen kan ikke bruges til dubletter. Vælg en tom mappe (eller den, du brugte før), som ikke er en kategori og ikke indeholder nogen.',
    invalid_import_dir:
      'Serverens importmappe kan ikke bruges: Den skal findes, være skrivbar og må ikke indeholde en kategori.',
    plan_expired: 'Planen gælder ikke længere – kontrollér igen.',
    old_set_aside:
      'Den gamle bog ligger i dubletmappen: Den nye kunne ikke tage dens plads, og den gamle kunne ikke flyttes tilbage.',
    moved_partly:
      'Kun en del af mappen kunne flyttes: Resten ligger stadig på det gamle sted. Se på dem begge.',
    exports_full: 'Mappen til scripts på serveren er fuld – fjern nogle gamle der.',
    export_too_large: 'Scriptet ville blive for stort. Ryd først op i en del af eksemplarerne.',
    invalid_export: 'Skriv absolutte stier, f.eks. /mnt/user/Comics.',
    backend_unavailable: 'Backend svarer ikke.',
    unknown: 'Noget gik galt.',
  },
  settings: {
    title: 'Indstillinger',
    search: 'Søg i indstillinger',
    searchPlaceholder: 'Søg…',
    sectionsLabel: 'Afsnit',
    sections: {
      general: 'Generelt',
      grid: 'Omslag',
      reader: 'Læser',
      thumbs: 'Miniaturer',
      storage: 'Cache',
      file: 'Eksport og import',
    },
    results: (count) =>
      pick(count, { one: '# indstilling fundet', other: '# indstillinger fundet' }),
    noResults: 'Ingen indstilling passer.',
    labels: {
      'general.language': 'Sprog',
      'appearance.theme': 'Farveskema',
      'grid.titles': 'Vis filnavnet under hvert omslag',
      'grid.look': 'Udseende for en ny kategori',
      'grid.size': 'Omslagsstørrelse for en ny kategori',
      'reader.mode': 'Sider',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Læs fra højre mod venstre (manga)',
      'reader.preload': 'Sider, der indlæses på forhånd',
      'reader.zoomSlider': 'Vis zoomskyderen',
      'reader.toolbarPinned': 'Vis altid værktøjslinjen',
      'thumbs.auto': 'Lav manglende omslag efter hver scanning',
      'thumbs.threads': 'Tråde til miniaturerne',
      'covers.readSidecars': 'Brug miniaturer ved siden af bøgerne',
      'covers.writeSidecars': 'Gem nye omslag ved siden af bøgerne',
      'covers.cacheLimitMb': 'Omslagscache, højst (MB)',
      'reader.cacheLimitMb': 'Udpakkede sider, højst (MB)',
    },
    hints: {
      'general.language': 'Skifter med det samme, uden genstart.',
      'appearance.theme':
        'Mørkt er skemaet fra den gamle Comic Commander; Papir og Blæk er lavet til tegneserier.',
      'grid.titles': '',
      'grid.look': 'En kategori, du har åbnet før, beholder sit eget udseende.',
      'grid.size': 'En kategori, du har åbnet før, beholder sin egen størrelse.',
      'reader.mode': 'Én side ad gangen eller alle sider under hinanden.',
      'reader.zoom': 'Hvad læseren tilpasser en side til. Den husker, hvad du vælger der.',
      'reader.rtl':
        'Bøger, hvor ComicInfo siger det, læses under alle omstændigheder fra højre mod venstre.',
      'reader.preload': 'Flere sider giver hurtigere bladring og bruger mere hukommelse.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Kører stille i baggrunden; slået fra sparer det batteri og lader en NAS sove.',
      'thumbs.threads':
        '0 vælger et antal, der passer til computeren (højst 4). Et højere tal laver så mange omslag på én gang; det kræver mere hukommelse og kan være langsommere på en enkelt harddisk.',
      'covers.readSidecars':
        'Filer som ”Bind.jpg” eller ”Bind_xl.jpg”, som den gamle Comic Commander har lagt der.',
      'covers.writeSidecars':
        'Slået fra som standard: Comic Commander skriver ikke noget i dine tegneseriemapper. Slået til gemmes hvert nyt omslag også ved siden af bogen (”Bind.cbz.jpg”) – eksisterende filer erstattes aldrig.',
      'covers.cacheLimitMb': 'De ældste omslag slettes først, når cachen er fuld.',
      'reader.cacheLimitMb':
        'Sider fra 7z-bøger og solide RAR-bøger pakkes ud én gang til læsning.',
    },
    options: {
      'general.language': { system: 'Som systemet' },
      'appearance.theme': {
        dark: 'Mørkt',
        light: 'Lyst',
        system: 'Som systemet',
        paper: 'Papir',
        ink: 'Blæk',
      },
      'grid.look': { grid: 'Gitter', shelf: 'Reol' },
      'grid.size': {
        category: 'Kategoriens standard',
        smallest: 'Den mindste',
        largest: 'Den største',
      },
      'reader.mode': { single: 'Enkelt side', continuous: 'Fortløbende' },
      'reader.zoom': {
        width: 'Tilpas til bredden',
        height: 'Tilpas til højden',
        page: 'Hele siden',
        full: 'Fuld størrelse',
        custom: 'Egen zoom',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'ændret',
    resetSection: 'Nulstil dette afsnit',
    resetAll: 'Nulstil alle indstillinger',
    resetAllQuestion: 'Vil du sætte alle indstillinger tilbage til standard?',
    reset: 'Nulstil',
    cancel: 'Annuller',
    close: 'Luk',
    usageTitle: 'I brug',
    usageLoading: 'Måler…',
    coverUsage: (files, size) =>
      `Omslag: ${pick(files, { one: '# fil', other: '# filer' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Udpakkede sider: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Ryd omslagscache',
    clearPages: 'Ryd udpakkede sider',
    cleared: 'Cachen er ryddet.',
    clearFailed: 'Cachen kunne ikke ryddes.',
    clearWhileJob: 'Ikke nu – der bliver lavet miniaturer.',
    defaultAppTitle: 'Standardapp til tegneserier',
    defaultAppIntroDirect:
      'Åbn tegneseriefiler (.cbz, .cbr, .cb7, .cbt) direkte i Comic Commander med et dobbeltklik.',
    defaultAppIntroWindows:
      'Registrer Comic Commander til tegneseriefiler (.cbz, .cbr, .cb7, .cbt). Hvis Windows allerede har knyttet et format til en anden app, åbnes indstillingerne i Windows, så du kan bekræfte det.',
    defaultAppUnavailable:
      'Standardappen kan kun vælges i den installerede app (ikke i en lokal udviklingsversion).',
    defaultAppFormatsLabel: 'Tegneserieformater',
    defaultAppLoading: 'Kontrollerer den nuværende standardapp…',
    defaultAppLoadFailed: 'Den nuværende standardapp kunne ikke kontrolleres.',
    defaultAppIsDefault: 'Standardapp',
    defaultAppOther: (app) => `Nu: ${app}`,
    defaultAppNotDefault: 'Ikke valgt',
    defaultAppUnknown: 'Ukendt',
    defaultAppAllSet: 'Comic Commander er standardapp til alle tegneserieformater.',
    defaultAppApplyAll: 'Brug til alle tegneserieformater',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Brug til # valgt format', other: 'Brug til # valgte formater' }),
    defaultAppOpenSettings: 'Vælg i indstillingerne i Windows…',
    defaultAppSelectAll: 'Vælg alle',
    defaultAppRefresh: 'Kontrollér igen',
    defaultAppApplied: 'Comic Commander er nu standardapp til de valgte tegneserieformater.',
    defaultAppOpenedSettings:
      'Registreret. Bekræft tegneserieformaterne i indstillingerne i Windows – status opdateres, når du vender tilbage.',
    defaultAppCancelled: 'Annulleret – standardappen er ikke ændret.',
    defaultAppPartial: (failed) => `Nogle formater kunne ikke ændres (${failed}).`,
    defaultAppFailed: (reason) => `Standardappen kunne ikke vælges: ${reason}`,
    fileIntro:
      'Alle indstillinger i én fil – til at gemme eller tage med til en anden computer. Kategorier og læsepositioner er ikke med.',
    fileIntroWeb:
      'Alle indstillinger i én fil. I en browser hører sprog, farver og læseren til denne enhed; cachegrænserne hører til serveren.',
    export: 'Eksporter…',
    import: 'Importer…',
    exported: (name) => `Gemt som ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# indstilling blev overtaget.',
        other: '# indstillinger blev overtaget.',
      }),
    importReplaces: 'En import erstatter de nuværende indstillinger.',
    chooseFile: 'Indstillingsfil',
    warning: {
      broken: (file) =>
        `Indstillingsfilen var ødelagt og er lagt til side${file ? ` (${file})` : ''}. Standardindstillingerne bruges.`,
      unreadable: 'Indstillingerne kunne ikke læses. Ændringer gemmes ikke.',
      newer_version: 'Indstillingerne stammer fra en nyere version. Ændringer gemmes ikke.',
      invalid_value: (key) => `En ugyldig værdi blev kasseret (${key}).`,
      unknown_dropped: 'En ukendt indstilling blev kasseret.',
      not_imported:
        '”Gem nye omslag ved siden af bøgerne” overtages aldrig fra en fil – slå det til her, hvis du ønsker det.',
      other: 'Der var et problem med indstillingerne.',
    },
    saveFailed: (reason) => `Indstillingerne kunne ikke gemmes: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategori',
    noCategory: 'Ingen kategori',
    manage: 'Administrer kategorier…',
    importOld: 'Importer gammel konfiguration…',
    rescan: 'Scan igen',
    cancel: 'Annuller',
    listLabel: 'Tegneserier',
    books,
    updated: (ms, now) => `opdateret ${ago(ms, now)}`,
    refreshing: 'opdaterer…',
    stopInfo: 'Stop læsningen af ComicInfo (fortsætter ved næste scanning)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Serie, nummer og forfattere læses fra bøgerne (ComicInfo.xml) – ' +
      (left === null ? 'resterende tid kendes ikke endnu' : `${left} tilbage`),
    scanning: (count, dirs) => `Scanner… ${books(count)} i ${folders(dirs)}`,
    cancelled: (count) => `Scanning annulleret – ${books(count)} fundet indtil nu`,
    unreachable: (ms) => `Mappen kan ikke nås – viser status fra ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, { one: '# linket mappe sprunget over', other: '# linkede mapper sprunget over' }),
    unreadableDirs: (count) =>
      pick(count, { one: '# mappe kan ikke læses', other: '# mapper kan ikke læses' }),
    truncated: 'For mange bøger – listen stopper ved 500.000.',
    noBooks: (exts) => `Ingen bøger af typerne ${exts.join(' ')} i denne mappe.`,
    firstStartTitle: 'Ingen kategori endnu',
    firstStartText:
      'En kategori er en mappe med tegneserier; den scannes med alle undermapper. Du kan tilføje flere.',
    createCategory: 'Opret kategori…',
    useComics: (dir) => `Brug ${dir}`,
    editCategory: 'Rediger kategori…',
    configBroken: 'Filen med kategorierne var ødelagt og er lagt til side.',
    serverRestarted: 'Serveren er startet igen – omslag og sider på denne side er forældede.',
    reload: 'Genindlæs',
    settingsProblem: 'Der er et problem med indstillingerne.',
    openSettings: 'Åbn indstillinger…',
  },
  grid: {
    gridLabel: 'Tegneserier',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+skal  -ikke  "ord i træk")',
    filterHint:
      'Ord: mindst ét af dem. +ord skal være der, -ord må ikke. "ord i træk" (eller \'…\'): præcis efter hinanden.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Ryd filter',
    thumbSize: 'Omslagsstørrelse',
    sort: 'Rækkefølge',
    sortModes: {
      path: 'Mappe og navn',
      name: 'Filnavn',
      series: 'Serie og nummer',
      date: 'Nyeste først',
      size: 'Største først',
    },
    views: { flat: 'Alle bøger', series: 'Serier', folders: 'Mapper' },
    viewLabel: 'Visning',
    looks: { grid: 'Gitter', shelf: 'Reol' },
    lookLabel: 'Udseende',
    topOf: { flat: '', series: 'Alle serier', folders: 'Alle mapper' },
    levelNav: 'Niveau',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# bind', other: '# bind' }) : books(total);
      return `${kind === 'series' ? 'Serie' : 'Mappe'} ${name}, ${
        count === total ? all : `${n(count)} af ${all}`
      }${read ? `, ${pick(read, { one: '# læst', other: '# læste' })}` : ''}`;
    },
    groupMenu: (name) => `Handlinger for ${name}`,
    openGroup: 'Åbn',
    readGroup: 'Læs første ulæste',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'navn', folder: 'mappe' },
    toTop: 'Til toppen',
    toBottom: 'Til bunden',
    noMatch: 'Ingen bog passer til filteret.',
    focused: (name, pos, count) => `${name}, ${n(pos)} af ${n(count)}`,
    bookMenu: (name) => `Handlinger for ${name}`,
    read: 'Læs',
    openExternal: 'Åbn med standardapp',
    download: 'Hent',
    reveal: reveal(),
    filterSeries: 'Filtrer på serien',
    openFolder: 'Åbn mappe',
    copyPath: 'Kopiér sti',
    copied: 'Stien er kopieret.',
    notCopied: 'Stien kunne ikke kopieres – en browser tillader det kun via HTTPS.',
  },
  reader: {
    back: 'Tilbage til omslagene',
    backKey: 'Esc',
    page: (no, count) => `Side ${no} af ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Gå til side',
    loading: 'Åbner bogen…',
    unpacking: 'Pakker ud…',
    modeSingle: 'Enkelt side (S)',
    modeContinuous: 'Fortløbende (S)',
    zoom: 'Zoom',
    zoomMode: 'Zoomtilstand',
    fitWidth: 'Tilpas til bredden',
    fitHeight: 'Tilpas til højden',
    fitPage: 'Hele siden',
    fullSize: 'Fuld størrelse',
    fullSizeIcon: '1:1',
    custom: 'Egen zoom',
    zoomSlider: 'Vis zoomskyder',
    percent: (p) => `${p} %`,
    rotateLeft: 'Roter til venstre',
    rotateRight: 'Roter til højre',
    toolbarPinned: 'Vis altid værktøjslinjen',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Roteret ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Fra højre mod venstre (M)',
    mangaFromInfo: 'Fra højre mod venstre – det står i bogen (ComicInfo) (M)',
    fullscreen: 'Fuld skærm (F11)',
    nextBook: 'Næste bog (])',
    prevBook: 'Forrige bog ([)',
    pageFailed: 'Siden kan ikke vises.',
    retry: 'Prøv igen',
    bookFailed: 'Bogen kan ikke læses.',
    openExternal: 'Åbn med standardapp',
    download: 'Hent',
    readerLabel: (name) => `Læser: ${name}`,
    firstOfList: 'Det er den første bog på listen.',
    lastOfList: 'Det er den sidste bog på listen.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'Arkiv',
    view: 'Vis',
    category: 'Kategori',
    read: 'Læs',
    help: 'Hjælp',
    order: 'Rækkefølge',
    zoom: 'Zoom',
    paletteTitle: 'Kommandopalet',
    palettePlaceholder: 'Skriv en kommando…',
    paletteEmpty: 'Ingen kommando passer.',
    aboutTitle: 'Om Comic Commander',
    aboutText:
      'En tegneseriebrowser til CBZ, CBR, CB7, CBT og PDF – omslag i et gitter og med indbygget læser.',
    version: 'Version',
    platform: 'Platform',
    license: 'Licens',
    licenseText: 'MIT',
    components: 'Komponenter',
    componentsText:
      'Open source-komponenter og deres licenser: THIRD-PARTY-NOTICES.txt (følger med appen)',
    source: 'Kildekode',
    close: 'Luk',
  },
  categories: {
    manageTitle: 'Administrer kategorier',
    listLabel: 'Kategorier',
    untitled: '(ny kategori)',
    add: 'Tilføj',
    remove: 'Fjern',
    moveUp: 'Flyt op',
    moveDown: 'Flyt ned',
    importOld: 'Importer gammel konfiguration…',
    title: 'Titel',
    titlePlaceholder: 'Mappens navn, hvis tom',
    folder: 'Mappe',
    folderPlaceholder: '/sti/til/tegneserier eller ~/Tegneserier',
    folderPlaceholderWeb: 'En mappe på serveren, f.eks. /comics',
    choose: 'Vælg…',
    extensions: 'Filtyper',
    icon: 'Symbol',
    sizes: 'Miniaturestørrelser',
    width: 'Bredde',
    height: 'Højde',
    suffix: 'Sidecar-endelse',
    suffixHint:
      'Endelse på gamle miniaturefiler ved siden af bøgerne, f.eks. ”_xl” for ”Bind_xl.jpg”.',
    defaultSize: 'Standard',
    addSize: 'Tilføj størrelse',
    removeSize: 'Fjern størrelse',
    initialFilter: 'Startfilter',
    initialFilterHint: 'Bruges, når kategorien åbnes første gang.',
    empty:
      'Ingen kategori endnu. Tilføj en, eller importer konfigurationen fra den gamle Comic Commander.',
    save: 'Gem',
    cancel: 'Annuller',
    discardQuestion: 'Vil du kassere ændringerne?',
    discard: 'Kassér',
    keepEditing: 'Fortsæt redigering',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Vælg en mappe.';
        case 'no_extension':
          return 'Vælg mindst én filtype.';
        case 'no_size':
          return 'Der skal være mindst én miniaturestørrelse.';
        case 'too_many_sizes':
          return 'Højst fem miniaturestørrelser.';
        case 'size_out_of_range':
          return 'Størrelser skal være hele tal fra 32 til 2000 px.';
        case 'bad_suffix':
          return 'Endelsen må ikke indeholde / \\ : og må højst have 20 tegn.';
      }
    },
    importTitle: 'Importer gammel konfiguration',
    importIntro: (file) => `Kategorier i ${file}:`,
    importNone: 'Filen indeholder ingen brugbar kategori.',
    importColTitle: 'Titel',
    importColFolder: 'Mappe',
    importColTypes: 'Filtyper',
    importColSizes: 'Størrelser',
    importColNotes: 'Bemærkninger',
    importSkipped: 'Ikke importeret:',
    importAdd: 'Tilføj valgte',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mappen blev ikke fundet (importeret alligevel).';
        case 'unsupported_extension':
          return `Filtypen ${note.detail ?? ''} understøttes ikke.`;
        case 'duplicate':
          return 'Findes allerede.';
        case 'invalid_dims':
          return `Størrelsen ${note.detail ?? ''} ligger uden for 32–2000 px.`;
        case 'invalid_dir':
          return 'Ikke en absolut mappe.';
        case 'no_extension':
          return 'Ingen understøttet filtype.';
        case 'too_many':
          return 'Grænsen på 50 kategorier er nået.';
      }
    },
  },
  folders: {
    label: 'Mapper på serveren',
    roots: 'Bibliotek',
    listLabel: (path) => `Mapper i ${path}`,
    up: 'En mappe op',
    open: 'Åbn',
    use: 'Brug denne mappe',
    close: 'Luk',
    loading: 'Indlæser…',
    empty: 'Der er ingen mapper her.',
    truncated: 'Kun de første 2.000 mapper vises.',
  },
  jobs: {
    thumbsTitle: 'Lav miniaturer',
    thumbsIntro:
      'Laver de manglende omslag i alle størrelser, så gitteret ruller uden ventetid. Du kan bruge appen imens og lukke denne dialog.',
    scope: 'Kategorier',
    allCategories: 'Alle kategorier',
    start: 'Start',
    pause: 'Pause',
    resume: 'Fortsæt',
    cancel: 'Annuller',
    close: 'Luk',
    again: 'Kør igen',
    counting: (found, existing) => `Tæller… ${n(found)} mangler, ${n(existing)} findes allerede`,
    progressLabel: 'Status',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Lavet',
    skipped: 'Uden billede',
    errors: 'Fejl',
    elapsed: 'Forløbet',
    remaining: 'Tilbage',
    current: 'Nu',
    paused: 'På pause',
    doneMessage: (count) =>
      pick(count, { one: '# miniature blev lavet.', other: '# miniaturer blev lavet.' }),
    cancelledMessage: (count) => `Annulleret – ${n(count)} lavet indtil nu.`,
    nothingToDo: 'Alle omslag findes allerede.',
    errorListTitle: (count) => `Bøger med fejl (${n(count)})`,
    toolbar: (percent) => `Miniaturer ${percent} %`,
    toolbarCounting: 'Miniaturer: tæller…',
    menuItem: 'Lav miniaturer…',
  },
  filing: {
    title: {
      imports: 'Importer nye tegneserier',
      loose: 'Saml løse tegneserier',
      empty: 'Fjern tomme mapper',
      regroup: 'Omgrupper tegneserier',
    },
    intro: {
      imports: 'Ser på bøgerne i importmappen og foreslår en plads til hver af dem.',
      loose:
        'Finder bøger, der ligger ved siden af bibliotekets mapper eller med hvert bind i sin egen mappe (”Godzilla 01”, ”Godzilla 02”), og foreslår en mappe.',
      empty: 'Finder mapper uden en eneste fil i.',
      regroup:
        'Giver seriernes mapper en anden struktur. Hele mapper flyttes med alt, hvad der er i dem; navnene beholdes.',
    },
    nothingChanges: 'Intet ændres, før du siger til.',
    importFolder: (dir) => `Importmappe: ${dir}`,
    look: 'Kontrollér',
    lookAgain: 'Kontrollér igen',
    lookCancelled: 'Annulleret – intet er ændret.',
    keptPlan:
      'Planen blev lavet, før siden blev indlæst. Kontrollér igen for at få nyere bøger med.',
    step: {
      listing: 'Finder bøgerne…',
      reading: 'Læser de nye bøger…',
      comparing: 'Sammenligner med biblioteket…',
      planning: 'Vælger mapperne…',
      folders: 'Leder efter tomme mapper…',
      filing: 'Flytter…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} af ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Status',
    paused: 'På pause',
    pause: 'Pause',
    resume: 'Fortsæt',
    cancel: 'Annuller',
    close: 'Luk',
    nothing: {
      imports: 'Der er ingen bøger i importmappen.',
      loose: 'Alle bøger ligger i bibliotekets mapper.',
      empty: 'Der er ingen tomme mapper.',
      regroup: 'Alle seriemapper har allerede denne struktur.',
    },
    layoutLabel: 'Nye mapper',
    layout: {
      auto: 'Som i biblioteket',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Ingen mapper',
    },
    proposed: (shape) =>
      `Biblioteket har ingen mapper, der viser en struktur. Forslag: ${shape} – du kan vælge en anden ovenfor.`,
    order: (branches) => `Genkendt struktur: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nye eksemplarer af bøger, der findes i forvejen',
    discard: {
      delete: 'Slet permanent',
      move: 'Flyt til dubletmappen',
    },
    why: {
      new: 'Nye',
      copy: 'Allerede i biblioteket',
      better: 'Bedre end den i biblioteket',
      askCopy: 'Måske allerede i biblioteket',
      askBranch: 'Hvor hører de til?',
      taken: 'En anden fil har allerede navnet der',
      noSeries: 'Navnet angiver ingen serie',
      unreadable: 'Kan ikke læses',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'De tager den gamles plads, og den gamle flyttes til dubletmappen.',
      askCopy: 'Der sker ikke noget med dem, før du vælger noget.',
      askBranch: 'Der sker ikke noget med dem, før du vælger noget.',
      taken: 'De bliver, hvor de er.',
      noSeries: 'Læg dem i en mappe med seriens navn, og kontrollér igen.',
      unreadable: 'De bliver, hvor de er.',
    },
    needsDuplicates:
      'Kun en server med en mappe til dubletter (CC_DUPLICATES_MOVE_DIR) kan erstatte en bog.',
    allTo: 'Alle disse',
    pages,
    sameAs: (path) => `samme som ${path}`,
    maybeSameAs: (path) => `ligner ${path}`,
    whatWith: (name) => `Hvad der sker med ${name}`,
    stay: 'Lad den ligge',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (ny mappe)' : ''}`,
    discardIt: { delete: 'Slet', move: 'Til dubletterne' },
    replaceIt: 'Erstat den gamle',
    showMore: (count) => `Vis ${n(count)} mere`,
    more: (count) => `${n(count)} mere kommer med ved næste kontrol.`,
    unseen: (count) =>
      `Omslaget til ${books(count)} i biblioteket kendes ikke: Et ekstra eksemplar opdages så kun på navnet. ”Lav miniaturer” hjælper.`,
    mountPoints:
      'Mappen til et drev, der ikke er tilsluttet lige nu, ser også tom ud: Se listen igennem for sådan en.',
    folderCount: (count) => `Tomme, inklusive de tomme mapper i dem: ${folders(count)}`,
    emptyToo: 'Tomme mapper fjernes også.',
    intoSeries: 'Til mappen for deres serie',
    merges: 'Mapper for samme serie',
    mergesHint:
      'Deres bøger samles i én mappe; en bog, hvis filnavn er optaget dér, bliver liggende.',
    nearly: 'Måske samme serie',
    seriesHint:
      'Vælg bøgerne i én serie, og skriv dens navn: De flyttes til seriens mappe – den, der findes, eller en ny.',
    seriesName: 'Seriens navn',
    giveSeries: 'Tildel',
    clearSeries: 'Fjern tildelingen',
    filterBooks: 'Filtrer bøgerne',
    lastBooks: (count, when) => `Seneste kørsel: ${books(count)}, ${when}.`,
    undoingBooks: 'Bøgerne flyttes tilbage til det sted, den seneste kørsel tog dem fra.',
    regroupHint: (command: string) =>
      `Bøger fra samme serie samles ikke her. Det gør ”${command}”.`,
    areaLabel: 'Del af biblioteket',
    wholeCategory: 'Hele kategorien',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ny struktur',
    chooseShape: 'Vælg',
    askShape: 'Vælg den nye struktur: Så vises listen over mapper, før noget flyttes.',
    lastRun: (count, area, shape, when) =>
      `Seneste kørsel: ${folders(count)}${area ? ` fra ${area}` : ''} til ${shape}, ${when}.`,
    undo: 'Fortryd…',
    undoing: 'Mapperne flyttes tilbage til det sted, den seneste kørsel tog dem fra.',
    notBack: 'Alligevel ikke',
    nothingBack: 'Intet fra den seneste kørsel kan fortrydes.',
    filterFolders: 'Filtrer mapperne',
    allFolders: 'Alle',
    moveFolder: (from, to) => `Flyt ${from} til ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – der ligger allerede noget, så mappen bliver`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Ingen mappe er valgt.' : `Flyt ${folders(count)} med ${books(bookCount)}`,
    regroupStays: 'Det, der bliver, som det er',
    there: (count) =>
      pick(count, {
        one: '# mappe ligger allerede rigtigt',
        other: '# mapper ligger allerede rigtigt',
      }),
    loose: (count) => pick(count, { one: '# løs bog', other: '# løse bøger' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# anden mappe', other: '# andre mapper' })} med ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# seriemappe flyttet.', other: '# seriemapper flyttet.' }),
    emptyGone: (count) => `Tomme mapper fjernet: ${n(count)}.`,
    skippedFolders: (count) => `Blev liggende: ${folders(count)}`,
    unknownFolder: 'En mappe',
    folderBecause: {
      already_exists: 'Der ligger allerede noget med det navn.',
      not_found: 'Mappen er væk.',
      plan_expired: 'Mappen er ændret siden kontrollen.',
      other_drive:
        'Den ville komme over på et andet drev – mapper flyttes kun, de kopieres aldrig.',
      move_failed: 'Mappen kunne ikke flyttes.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} sættes på plads${
              newFolders
                ? ` (${pick(newFolders, { one: '# ny mappe', other: '# nye mapper' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} erstattes` : '',
        stay ? `${books(stay)} bliver liggende` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nyt eksemplar slettes permanent fra importmappen.',
        other: '# nye eksemplarer slettes permanent fra importmappen.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nyt eksemplar flyttes til dubletmappen.',
        other: '# nye eksemplarer flyttes til dubletmappen.',
      }),
    apply: {
      books: 'Udfør',
      regroup: 'Flyt mapperne',
      back: 'Flyt dem tilbage',
      folders: (count) => `Fjern ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `${books(filed)} sat på plads`,
        replaced ? `${n(replaced)} erstattet` : '',
        discarded ? `${copies(discarded)} kasseret` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Fjernet: ${folders(count)}.`,
    foldersLeft: (count) => `Ikke længere tomme og derfor bevaret: ${folders(count)}.`,
    stopped: 'Annulleret – resten er ikke rørt.',
    coversLeft: (count) =>
      pick(count, {
        one: '# omslagsbillede kunne ikke følge med.',
        other: '# omslagsbilleder kunne ikke følge med.',
      }),
    skipped: (count) => `Blev liggende: ${books(count)}`,
    unknownBook: 'En bog',
    skippedBecause: {
      already_exists: 'Der er allerede en fil med det navn.',
      duplicate_changed:
        'Filen er ændret siden kontrollen eller er alligevel ikke et ekstra eksemplar.',
      other_drive: 'Den ligger på et andet drev – filer flyttes kun, de kopieres aldrig.',
    },
    toolbar: (percent) => (percent === null ? 'Sætter på plads…' : `Sætter på plads ${percent} %`),
  },
  duplicates: {
    find: 'Find dubletter…',
    findTitle: 'Find dubletter',
    intro: (category) =>
      `Finder bøger i ”${category}”, der er der to gange: samme fil, samme bind i en anden scanning, en anden fil eller et andet format, eller samme navn.`,
    noCategory: 'Åbn først en kategori med bøger.',
    stages: 'Søg efter',
    stageIdentical: 'Identiske filer (altid)',
    stageSimilar: 'De samme første sider i en anden fil eller et andet format',
    stageScan: 'Samme bind i en anden scanning – sammenligner alle sider i mulige kandidater',
    stageName: 'Samme navn (Bind 01 / Bind 1) – et forslag, som du bekræfter',
    markSimilar:
      'Markér straks eksemplarer med de samme sider til fjernelse (ellers kun identiske filer – resten bekræfter du for hver gruppe)',
    markScan:
      'Markér også en anden scanning af samme bind, når mindst 90 % af siderne stemmer overens (kun under samme øverste mappe, aldrig den med de største sider; sort-hvid eller et andet sprog kan se ens ud)',
    scope: 'Hvor der søges',
    scopeAll: (count) => `Hele kategorien (${books(count)})`,
    scopePart: (name, count) => `Kun ”${name}” (${books(count)})`,
    threshold: 'Hvor meget de første sider skal ligne hinanden',
    thresholds: { strict: 'Meget', normal: 'Normalt', loose: 'Nogenlunde' },
    rulesTitle: 'Hvilket eksemplar bliver',
    rulesHint: 'Oppefra og ned: Den første regel, der skiller eksemplarerne ad, afgør det.',
    rule: {
      complete: 'Ingen manglende sider',
      noCopyName: 'Et navn uden ”copy”',
      nameStyle: 'Den foretrukne skrivemåde',
      format: 'Det foretrukne format',
      resolution: 'De største sider (fra 15 %)',
      noExtras: 'Ingen ekstra sider i starten eller slutningen',
      pages: 'Flere sider',
      shortestPath: 'Den korteste sti',
      largerFile: 'Den største fil',
      newest: 'Det nyeste',
      oldest: 'Det ældste',
      hasComicInfo: 'Med ComicInfo',
      sameBytes: 'Den første af identiske filer',
      preferred: 'Det i biblioteket',
    },
    nameStyle: 'Navnenes skrivemåde',
    nameStyles: {
      underscores: 'Med understregninger (Asterix_01)',
      spaces: 'Med mellemrum (Asterix 01)',
    },
    ruleUp: (name) => `Flyt ”${name}” op`,
    ruleDown: (name) => `Flyt ”${name}” ned`,
    formatOrder: 'Formater, det foretrukne først',
    formatUp: (name) => `Foretræk ${name} mere`,
    start: 'Søg',
    again: 'Søg igen',
    pause: 'Pause',
    resume: 'Fortsæt',
    cancel: 'Annuller',
    close: 'Luk',
    show: (count) => `Vis ${groups(count)}`,
    phase: {
      listing: 'Finder bøgerne…',
      hashing: 'Sammenligner filer…',
      fingerprinting: 'Sammenligner de første sider…',
      scanning: 'Sammenligner alle sider i kandidaterne…',
      grouping: 'Sorterer…',
    },
    starting: 'Starter…',
    progressLabel: 'Status',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'På pause',
    none: 'Ingen dubletter fundet.',
    found: (g, b) => `${groups(g)} med ${books(b)} fundet.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} ikke kontrolleret for samme indhold`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} ikke åbnet`] : []),
        ...(left.scanning === undefined ? ['ikke søgt efter andre scanninger'] : []),
        ...(left.scanning ? [`${books(left.scanning)} ikke sammenlignet side for side`] : []),
      ];
      return `Søgningen blev annulleret – resultatet er ikke fuldstændigt${parts.length ? `: ${parts.join(', ')}` : ''}. Søger du igen, fortsætter den derfra.`;
    },
    duration: (time) => `Varighed ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} af ${n(of)} · Varighed ${time}${left === null ? '' : ` · ${left} tilbage i denne fase`}`,
    about: (minutes) => {
      if (minutes < 1) return 'under et minut';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `ca. ${m} min.` : m === 0 ? `ca. ${h} t.` : `ca. ${h} t. ${m} min.`;
    },
    truncatedNote: 'Mere end 200.000 bøger – resten blev ikke undersøgt.',
    notComparable: (count) =>
      `${books(count)} kunne ikke sammenlignes ud fra siderne (ensfarvet titelside).`,
    scanNotComparable: (count) =>
      `${books(count)} kunne ikke sammenlignes side for side (færre end 5 sider, for stor eller ødelagt).`,
    failedBooks: (count) => `${books(count)} kunne ikke læses.`,
    cachePartly:
      'Søgningen kunne ikke huske alt, hvad den læste – den næste læser nogle bøger igen.',
    cacheNone: 'Søgningen kunne ikke gemme det, den læste – den næste begynder forfra.',
    toolbarDone: (g) => `Dubletter: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dubletter…'
        : `Dubletter ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dubletter · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} fra ${groups(from)} fjernes (${bytes(size)})`,
    suggested: (count) => `${n(count)} afgør du`,
    groupPlan: (remove, open) =>
      `1 bliver, ${n(remove)} fjernes${open ? `, ${n(open)} afgør du` : ''}`,
    undecided: (count) => `${n(count)} uafgjort`,
    groupsLabel: 'Grupper',
    copiesLabel: (pos, count, kind) => `Gruppe ${n(pos)} af ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'afgjort',
    groupUndecided: 'uafgjort',
    groupNothing: 'intet at fjerne',
    groupShown: 'til orientering',
    onlyShown: (count) => `${n(count)} til orientering`,
    kind: {
      identical: 'identiske',
      scan: 'samme bind',
      similar: 'samme første sider',
      contained: 'den ene i den anden',
      partial: 'delvist ens',
      name: 'samme navn',
    },
    state: {
      keep: 'Bliver',
      remove: 'Fjernes',
      suggested: 'Et ekstra eksemplar? – du afgør det',
      same: 'Samme fil (andet navn)',
      open: 'Uafgjort',
      shown: 'Ikke et ekstra eksemplar – vises kun',
    },
    reason: (rule) => `årsag: ${lower(rule)}`,
    reasonManual: 'valgt af dig',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `er ${container} indeni`,
    pages,
    perPage: (size) => `${bytes(size)} pr. side`,
    brokenPages: (count) => `${pages(count)} kan ikke læses`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (median)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % af siderne findes også i ${name === null ? 'det eksemplar, der bliver' : `”${name}”`}`,
    containedIn: (name) => `indeholdt i ”${name}”`,
    contains: (name) => `indeholder ”${name}”`,
    samePages: 'alle sider er ens',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} kun her, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} mangler her, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# side er anderledes', other: '# sider er anderledes' })} ${AT[at]}`
            : `${pages(mine)} her, ${n(theirs)} der, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'og # forskel mere', other: 'og # forskelle mere' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referencen' : `afviger med ${d} af 64`),
    links: (count) => pick(count, { one: '# navn til denne fil', other: '# navne til denne fil' }),
    keepThis: 'Behold dette',
    mark: 'Fjern',
    unmark: 'Fjern ikke',
    read: 'Læs',
    applyRules: 'Anvend regler',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Ryd op…' : `Ryd op: ${copies(count)} fra ${groups(from)} (${bytes(size)})…`,
    more: 'Mere…',
    less: 'Mindre',
    advanced: 'Avanceret: hvad der søges efter, og hvilket eksemplar der bliver',
    script: 'Eksporter script…',
    rules: 'Regler…',
    help: 'Enter beholder et eksemplar, mellemrum markerer et, Delete rydder op i de markerede.',
    webNote:
      'Enter beholder et eksemplar, mellemrum markerer et. Serveren har ingen mappe til dubletter: Eksporter et script, og kør det selv, eller angiv en mappe (servervejledningen, ”Ryd op i dubletter”).',
    empty: 'Ingen dubletter tilbage.',
    dedupeTitle: { trash: 'Ryd op i dubletter', move: 'Flyt til dubletmappen' },
    wayLegend: 'Hvorhen',
    wayTrash: 'Til papirkurven',
    wayMove: 'Til dubletmappen',
    wayFolder: (path) => `Mappe: ${path}`,
    wayNoFolder: 'Ingen mappe er valgt endnu.',
    wayFolderHint:
      'En tom mappe på samme drev. Stien under kategorien bevares, scanninger springer mappen over, og du tømmer den selv.',
    chooseFolder: 'Vælg mappe…',
    onlyCertain: (count) =>
      `${books(count)} er ikke med: Serveren flytter kun eksemplarer med de samme bytes eller med de samme sider hele vejen igennem.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# omslagsbillede ved siden af kunne ikke følge med.',
        other: '# omslagsbilleder ved siden af kunne ikke følge med.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} fra ${groups(g)} flyttes ${TO[way]} (${bytes(size)}), og omslagsbilleder ved siden af følger med. Hvert eksemplar kontrolleres igen lige før – en fil, der er ændret siden søgningen, bliver liggende.`,
    dedupeKeep: 'bliver',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      `${groups(count)} uden en afgørelse bliver, som ${pick(count, { one: 'den', other: 'de' })} er.`,
    dedupePartial:
      'Søgningen blev annulleret: Der kan være et bedre eksemplar blandt de bøger, den ikke nåede.',
    dedupeConfirm: (count, way) => `Flyt ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Intet blev flyttet ${TO[way]}.`
        : `${books(count)} flyttet ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Annulleret – resten bliver, hvor det er.',
    dedupeSkipped: (count) => `${books(count)} blev liggende:`,
    scriptTitle: 'Eksporter et oprydningsscript',
    scriptIntro: (count, size) =>
      `Et shellscript til ${copies(count)} (${bytes(size)}), som du selv læser og kører dér, hvor biblioteket ligger – Comic Commander kører det aldrig. Hvert trin kontrollerer filerne igen.`,
    scriptAction: 'Hvad scriptet gør',
    scriptMove: 'Flytter eksemplarerne til en mappe',
    scriptDelete: 'Sletter eksemplarerne permanent',
    scriptTarget: 'Mappe til eksemplarerne',
    scriptTargetHint: 'Tom eller brugt til det før, med den sti, der gælder, hvor scriptet kører.',
    scriptReplace: 'Erstat begyndelsen af stierne',
    scriptReplaceHint:
      'Når biblioteket hedder noget andet dér, hvor scriptet kører – i en container /comics, på værten /mnt/user/Comics.',
    scriptFrom: 'Begyndelse her',
    scriptTo: 'Begyndelse der',
    scriptPreview: 'Første trin',
    scriptPreviewing: 'Laver forhåndsvisningen…',
    scriptMaking: 'Laver scriptet…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# sti begynder anderledes og bliver, som den er.',
        other: '# stier begynder anderledes og bliver, som de er.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} udeladt: Navne med kontroltegn kan ikke stå i et script.`,
    scriptSave: 'Gem…',
    scriptDownload: 'Hent',
    scriptStore: 'Gem på serveren',
    scriptCopy: 'Kopiér',
    scriptSaved: (name) => `Gemt: ${name}. Kør det med: sh <fil>`,
    scriptStored: (path) =>
      `Gemt: ${path} – det er stien i containeren; på værten ligger det i den mappe, der er knyttet til /config. Kør det dér med: sh <fil>`,
    scriptCopied: 'Kopieret.',
    scriptNotCopied: 'Kopieringen lykkedes ikke – brug filen i stedet.',
  },
};

export default texts;
