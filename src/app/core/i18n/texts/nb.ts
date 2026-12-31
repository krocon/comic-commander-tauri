import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('nb');
const books = (count: number) => pick(count, { one: '# bok', other: '# bøker' });
const folders = (count: number) => pick(count, { one: '# mappe', other: '# mapper' });
const groups = (count: number) => pick(count, { one: '# gruppe', other: '# grupper' });
const copies = (count: number) => pick(count, { one: '# eksemplar', other: '# eksemplarer' });
const pages = (count: number) => pick(count, { one: '# side', other: '# sider' });

const TO = { trash: 'til papirkurven', move: 'til duplikatmappen' };
const AT = { start: 'i begynnelsen', middle: 'i midten', end: 'på slutten' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Vis i Finder';
    case 'explorer':
      return 'Vis i Filutforsker';
    default:
      return 'Vis i filbehandleren';
  }
}

function ago(ms: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'akkurat nå';
  if (minutes < 60) return `for ${minutes} min siden`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `for ${hours} t siden` : dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategori ${i + 1}`]),
    ),
    'app.palette': 'Kommandopalett…',
    'app.manageCategories': 'Administrer kategorier…',
    'app.importConfig': 'Importer gammel konfigurasjon…',
    'app.generateThumbs': 'Lag miniatyrbilder…',
    'app.findDuplicates': 'Finn duplikater…',
    'app.showDuplicates': 'Vis duplikater',
    'app.importBooks': 'Importer nye tegneserier…',
    'app.groupBooks': 'Grupper løse tegneserier…',
    'app.regroupBooks': 'Omgrupper tegneserier…',
    'app.removeEmptyFolders': 'Fjern tomme mapper…',
    'app.settings': 'Innstillinger…',
    'app.defaultApp': 'Bruk som standardapp for tegneserier…',
    'app.about': 'Om Comic Commander',
    'app.quit': 'Avslutt',
    'app.rescan': 'Skann kategorien på nytt',
    'app.focusMenu': 'Menylinje',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Visning: alle bøker',
    'view.mode.series': 'Visning: serier',
    'view.mode.folders': 'Visning: mapper',
    'view.look.grid': 'Utseende: rutenett',
    'view.look.shelf': 'Utseende: hylle',
    'view.look.toggle': 'Bytt mellom rutenett og hylle',
    'view.sizeUp': 'Større omslag',
    'view.sizeDown': 'Mindre omslag',
    'view.sort.path': 'Sortering: mappe og navn',
    'view.sort.name': 'Sortering: filnavn',
    'view.sort.series': 'Sortering: serie og nummer',
    'view.sort.date': 'Sortering: nyeste først',
    'view.sort.size': 'Sortering: største først',
    'view.toTop': 'Til toppen',
    'view.toBottom': 'Til bunnen',
    'grid.left': 'Markør til venstre',
    'grid.right': 'Markør til høyre',
    'grid.up': 'Markør opp',
    'grid.down': 'Markør ned',
    'grid.pageUp': 'Side opp',
    'grid.pageDown': 'Side ned',
    'grid.home': 'Første bok',
    'grid.end': 'Siste bok',
    'grid.read': 'Les',
    'grid.menu': 'Handlinger for boken…',
    'grid.escape': 'Tøm filteret',
    'grid.levelUp': 'Ett nivå opp',
    'book.openExternal': 'Åpne med standardappen',
    'book.download': 'Last ned',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrer på serien',
    'book.openFolder': 'Åpne mappen',
    'book.copyPath': 'Kopier banen',
    'reader.next': 'Neste side',
    'reader.prev': 'Forrige side',
    'reader.right': 'Side til høyre',
    'reader.left': 'Side til venstre',
    'reader.first': 'Første side',
    'reader.last': 'Siste side',
    'reader.rightEnd': 'Siste side til høyre',
    'reader.leftEnd': 'Siste side til venstre',
    'reader.toggleMode': 'Enkeltside / fortløpende',
    'reader.zoom.width': 'Tilpass til bredden',
    'reader.zoom.height': 'Tilpass til høyden',
    'reader.zoom.page': 'Tilpass til siden',
    'reader.zoom.full': 'Full størrelse',
    'reader.zoom.next': 'Neste zoommodus',
    'reader.zoom.prev': 'Forrige zoommodus',
    'reader.zoomIn': 'Zoom inn',
    'reader.zoomOut': 'Zoom ut',
    'reader.toggleZoomSlider': 'Vis zoomglidebryteren',
    'reader.rotateLeft': 'Roter til venstre',
    'reader.rotateRight': 'Roter til høyre',
    'reader.toggleToolbar': 'Vis alltid verktøylinjen',
    'reader.toggleRtl': 'Fra høyre til venstre (manga)',
    'reader.fullscreen': 'Fullskjerm',
    'reader.nextBook': 'Neste bok',
    'reader.prevBook': 'Forrige bok',
    'reader.close': 'Tilbake til omslagene',
  },
  errors: {
    not_found: 'Mappen finnes ikke.',
    permission_denied: 'Ingen tilgang.',
    not_a_directory: 'Dette er ikke en mappe.',
    invalid_path: 'Skriv inn en absolutt bane (eller en som begynner med ~).',
    no_home_directory: 'Fant ikke hjemmemappen din.',
    io: 'Mappen kunne ikke leses.',
    invalid_categories: 'Kategoriene kunne ikke lagres – kontroller det du har skrevet inn.',
    invalid_legacy_config: 'Denne filen er ikke en konfigurasjon fra gamle Comic Commander.',
    unknown_category: 'Denne kategorien finnes ikke lenger.',
    archive_error: 'Boken er skadet eller har et format som ikke kan leses.',
    archive_too_large: 'Boken er for stor til å leses på en trygg måte.',
    archive_encrypted: 'Boken er kryptert.',
    unsupported_format: 'Dette bokformatet støttes ikke ennå.',
    unsupported_image: 'Bildet kan ikke leses.',
    no_image: 'Boken inneholder ingen bilder.',
    timeout: 'Det tok for lang tid å lese boken.',
    busy: 'Det er for mye å gjøre akkurat nå – prøv igjen.',
    unknown_book: 'Boken er ikke lenger i listen – skann kategorien på nytt.',
    program_not_found: 'Filbehandleren kunne ikke startes.',
    job_running: 'Denne jobben kjører allerede.',
    invalid_menu: 'Menyen kunne ikke bygges.',
    outside_library: 'Mappen må ligge i biblioteket på serveren.',
    invalid_settings: 'Denne filen er ikke en eksport av innstillingene for Comic Commander.',
    duplicate_changed:
      'Filen er endret siden søket eller er likevel ikke en nøyaktig kopi – den ble liggende der den er.',
    trash_failed: 'Filen kunne ikke flyttes til papirkurven.',
    already_exists: 'Duplikatmappen har allerede en fil med dette navnet.',
    other_drive:
      'Duplikatmappen ligger på en annen stasjon – filer blir bare flyttet, aldri kopiert.',
    read_only: 'Biblioteket er skrivebeskyttet: Ingenting kan flyttes.',
    move_failed: 'Filen kunne ikke flyttes.',
    invalid_move_dir:
      'Denne mappen kan ikke ta imot duplikater. Velg en tom mappe (eller den du brukte sist) som ikke er en kategori og ikke inneholder noen.',
    invalid_import_dir:
      'Importmappen på serveren kan ikke brukes: Den må finnes, være skrivbar og ikke inneholde noen kategori.',
    plan_expired: 'Denne planen gjelder ikke lenger – se etter på nytt.',
    old_set_aside:
      'Den gamle boken ligger i duplikatmappen: Den nye kunne ikke ta plassen, og den gamle lot seg ikke flytte tilbake.',
    moved_partly:
      'Bare en del av mappen kunne flyttes: Resten ligger fortsatt på det gamle stedet. Se på begge.',
    exports_full: 'Mappen for skript på serveren er full – fjern gamle skript der.',
    export_too_large: 'Skriptet ville blitt for stort. Rydd opp i en del av eksemplarene først.',
    invalid_export: 'Skriv inn absolutte baner, for eksempel /mnt/user/Comics.',
    backend_unavailable: 'Tjenesten i bakgrunnen svarer ikke.',
    unknown: 'Noe gikk galt.',
  },
  settings: {
    title: 'Innstillinger',
    search: 'Søk i innstillingene',
    searchPlaceholder: 'Søk…',
    sectionsLabel: 'Deler',
    sections: {
      general: 'Generelt',
      grid: 'Omslag',
      reader: 'Leser',
      thumbs: 'Miniatyrbilder',
      storage: 'Hurtigbuffer',
      file: 'Eksport og import',
    },
    results: (count) =>
      pick(count, { one: '# innstilling funnet', other: '# innstillinger funnet' }),
    noResults: 'Ingen innstilling passer.',
    labels: {
      'general.language': 'Språk',
      'appearance.theme': 'Fargetema',
      'grid.titles': 'Vis filnavnet under hvert omslag',
      'grid.look': 'Utseende for en ny kategori',
      'grid.size': 'Omslagsstørrelse for en ny kategori',
      'reader.mode': 'Sider',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Les fra høyre til venstre (manga)',
      'reader.preload': 'Sider som lastes på forhånd',
      'reader.zoomSlider': 'Vis zoomglidebryteren',
      'reader.toolbarPinned': 'Vis alltid verktøylinjen',
      'thumbs.auto': 'Lag manglende omslag etter hver skanning',
      'thumbs.threads': 'Tråder når miniatyrbilder lages',
      'covers.readSidecars': 'Bruk miniatyrbilder som ligger ved siden av bøkene',
      'covers.writeSidecars': 'Lagre nye omslag ved siden av bøkene',
      'covers.cacheLimitMb': 'Hurtigbuffer for omslag, høyst (MB)',
      'reader.cacheLimitMb': 'Utpakkede sider, høyst (MB)',
    },
    hints: {
      'general.language': 'Endres med en gang, uten omstart.',
      'appearance.theme':
        'Mørkt er temaet fra gamle Comic Commander. Papir og Tusj er laget for tegneserier.',
      'grid.titles': '',
      'grid.look': 'En kategori du har åpnet før, beholder sitt eget utseende.',
      'grid.size': 'En kategori du har åpnet før, beholder sin egen størrelse.',
      'reader.mode': 'Én side om gangen eller alle sidene under hverandre.',
      'reader.zoom': 'Hva leseren tilpasser en side til. Leseren husker det du velger der.',
      'reader.rtl': 'Bøker der ComicInfo sier det, leses uansett fra høyre til venstre.',
      'reader.preload': 'Flere sider gir raskere blaing og bruker mer minne.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Kjører stille i bakgrunnen. Slått av sparer det batteriet og lar en NAS i dvale sove.',
      'thumbs.threads':
        '0 velger et antall som passer til denne maskinen (høyst 4). Med flere tråder lages like mange omslag samtidig. Det krever mer minne og kan gå tregere på én enkelt harddisk.',
      'covers.readSidecars':
        'Filer som «Band.jpg» eller «Band_xl.jpg» som gamle Comic Commander har lagt der.',
      'covers.writeSidecars':
        'Vanligvis av: Comic Commander skriver ingenting i tegneseriemappene dine. Når dette er på, lagres hvert nye omslag også ved siden av boken («Band.cbz.jpg») – filer som finnes, blir aldri erstattet.',
      'covers.cacheLimitMb': 'Når hurtigbufferen er full, fjernes de eldste omslagene først.',
      'reader.cacheLimitMb': 'Sider i 7z-bøker og solide RAR-bøker pakkes ut én gang for lesing.',
    },
    options: {
      'general.language': { system: 'Som systemet' },
      'appearance.theme': {
        dark: 'Mørkt',
        light: 'Lyst',
        system: 'Som systemet',
        paper: 'Papir',
        ink: 'Tusj',
      },
      'grid.look': { grid: 'Rutenett', shelf: 'Hylle' },
      'grid.size': {
        category: 'Standarden for kategorien',
        smallest: 'Den minste',
        largest: 'Den største',
      },
      'reader.mode': { single: 'Enkeltside', continuous: 'Fortløpende' },
      'reader.zoom': {
        width: 'Tilpass til bredden',
        height: 'Tilpass til høyden',
        page: 'Tilpass til siden',
        full: 'Full størrelse',
        custom: 'Egendefinert zoom',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'endret',
    resetSection: 'Tilbakestill denne delen',
    resetAll: 'Tilbakestill alle innstillinger',
    resetAllQuestion: 'Vil du tilbakestille alle innstillinger til standardverdiene?',
    reset: 'Tilbakestill',
    cancel: 'Avbryt',
    close: 'Lukk',
    usageTitle: 'I bruk',
    usageLoading: 'Måler…',
    coverUsage: (files, size) =>
      `Omslag: ${pick(files, { one: '# fil', other: '# filer' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Utpakkede sider: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Tøm hurtigbufferen for omslag',
    clearPages: 'Slett utpakkede sider',
    cleared: 'Hurtigbufferen er tømt.',
    clearFailed: 'Hurtigbufferen kunne ikke tømmes.',
    clearWhileJob: 'Ikke nå – miniatyrbilder blir laget.',
    defaultAppTitle: 'Standardapp for tegneserier',
    defaultAppIntroDirect:
      'Åpne tegneseriefiler (.cbz, .cbr, .cb7, .cbt) rett i Comic Commander når du dobbeltklikker på dem.',
    defaultAppIntroWindows:
      'Registrer Comic Commander for tegneseriefiler (.cbz, .cbr, .cb7, .cbt). Hvis Windows allerede bruker en annen app for et format, åpnes Windows-innstillingene slik at du kan bekrefte valget.',
    defaultAppUnavailable:
      'Standardappen kan bare velges i den installerte appen (ikke i en lokal utviklingsversjon).',
    defaultAppFormatsLabel: 'Tegneserieformater',
    defaultAppLoading: 'Kontrollerer gjeldende standardapp…',
    defaultAppLoadFailed: 'Kunne ikke kontrollere gjeldende standardapp.',
    defaultAppIsDefault: 'Standardapp',
    defaultAppOther: (app) => `Nå: ${app}`,
    defaultAppNotDefault: 'Ikke valgt',
    defaultAppUnknown: 'Ukjent',
    defaultAppAllSet: 'Comic Commander er standardappen for alle tegneserieformater.',
    defaultAppApplyAll: 'Bruk for alle tegneserieformater',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Bruk for # valgt format', other: 'Bruk for # valgte formater' }),
    defaultAppOpenSettings: 'Velg i Windows-innstillingene…',
    defaultAppSelectAll: 'Velg alle',
    defaultAppRefresh: 'Kontroller på nytt',
    defaultAppApplied: 'Comic Commander er nå standardappen for de valgte tegneserieformatene.',
    defaultAppOpenedSettings:
      'Registrert. Bekreft tegneserieformatene i Windows-innstillingene – statusen oppdateres når du kommer tilbake.',
    defaultAppCancelled: 'Avbrutt – standardappen ble ikke endret.',
    defaultAppPartial: (failed) => `Noen formater kunne ikke endres (${failed}).`,
    defaultAppFailed: (reason) => `Standardappen kunne ikke velges: ${reason}`,
    fileIntro:
      'Alle innstillinger i én fil – for å ta vare på dem eller ta dem med til en annen datamaskin. Kategorier og leseposisjoner er ikke med.',
    fileIntroWeb:
      'Alle innstillinger i én fil. I en nettleser hører språk, farger og leseren til denne enheten, mens grensene for hurtigbufferen hører til serveren.',
    export: 'Eksporter…',
    import: 'Importer…',
    exported: (name) => `Lagret som ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# innstilling ble overtatt.',
        other: '# innstillinger ble overtatt.',
      }),
    importReplaces: 'En import erstatter innstillingene du har nå.',
    chooseFile: 'Innstillingsfil',
    warning: {
      broken: (file) =>
        `Innstillingsfilen var ødelagt og er lagt til side${file ? ` (${file})` : ''}. Standardverdiene brukes.`,
      unreadable: 'Innstillingene kunne ikke leses. Endringer blir ikke lagret.',
      newer_version: 'Innstillingene er skrevet av en nyere versjon. Endringer blir ikke lagret.',
      invalid_value: (key) => `En ugyldig verdi ble forkastet (${key}).`,
      unknown_dropped: 'En ukjent innstilling ble forkastet.',
      not_imported:
        '«Lagre nye omslag ved siden av bøkene» blir aldri hentet fra en fil – slå det på her hvis du vil ha det.',
      other: 'Det oppstod et problem med innstillingene.',
    },
    saveFailed: (reason) => `Innstillingene kunne ikke lagres: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategori',
    noCategory: 'Ingen kategori',
    manage: 'Administrer kategorier…',
    importOld: 'Importer gammel konfigurasjon…',
    rescan: 'Skann på nytt',
    cancel: 'Avbryt',
    listLabel: 'Tegneserier',
    books,
    updated: (ms, now) => `oppdatert ${ago(ms, now)}`,
    refreshing: 'oppdaterer…',
    stopInfo: 'Stopp lesingen av ComicInfo (fortsetter ved neste skanning)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Leser serie, nummer og forfattere fra bøkene (ComicInfo.xml) – ' +
      (left === null ? 'gjenstående tid er ikke kjent ennå' : `${left} igjen`),
    scanning: (count, dirs) => `Skanner… ${books(count)} i ${folders(dirs)}`,
    cancelled: (count) => `Skanningen ble avbrutt – ${books(count)} funnet så langt`,
    unreachable: (ms) => `Får ikke tilgang til mappen – viser status fra ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, { one: '# lenket mappe hoppet over', other: '# lenkede mapper hoppet over' }),
    unreadableDirs: (count) =>
      pick(count, { one: '# mappe kan ikke leses', other: '# mapper kan ikke leses' }),
    truncated: 'For mange bøker – listen stopper ved 500 000.',
    noBooks: (exts) => `Ingen bøker av typen ${exts.join(' ')} i denne mappen.`,
    firstStartTitle: 'Ingen kategori ennå',
    firstStartText:
      'En kategori er en mappe med tegneserier. Den skannes med alle undermapper. Du kan legge til flere.',
    createCategory: 'Opprett kategori…',
    useComics: (dir) => `Bruk ${dir}`,
    editCategory: 'Rediger kategorien…',
    configBroken: 'Kategorifilen var ødelagt og er lagt til side.',
    serverRestarted:
      'Serveren er startet på nytt – omslagene og sidene som vises her, er utdaterte.',
    reload: 'Last inn på nytt',
    settingsProblem: 'Det er et problem med innstillingene.',
    openSettings: 'Åpne innstillingene…',
  },
  grid: {
    gridLabel: 'Tegneserier',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+må  -ikke  "ord på rad")',
    filterHint:
      'Ord: minst ett av dem. +ord må finnes, -ord må ikke finnes. "flere ord" (eller \'…\'): nøyaktig etter hverandre.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Tøm filteret',
    thumbSize: 'Omslagsstørrelse',
    sort: 'Sortering',
    sortModes: {
      path: 'Mappe og navn',
      name: 'Filnavn',
      series: 'Serie og nummer',
      date: 'Nyeste først',
      size: 'Største først',
    },
    views: { flat: 'Alle bøker', series: 'Serier', folders: 'Mapper' },
    viewLabel: 'Visning',
    looks: { grid: 'Rutenett', shelf: 'Hylle' },
    lookLabel: 'Utseende',
    topOf: { flat: '', series: 'Alle serier', folders: 'Alle mapper' },
    levelNav: 'Nivå',
    groupLabel: (kind, name, count, total, read) =>
      `${kind === 'series' ? 'Serie' : 'Mappe'} ${name}, ${
        count === total ? '' : `${n(count)} av `
      }${kind === 'series' ? pick(total, { one: '# bind', other: '# bind' }) : books(total)}${
        read ? `, ${n(read)} lest` : ''
      }`,
    groupMenu: (name) => `Handlinger for ${name}`,
    openGroup: 'Åpne',
    readGroup: 'Les den første uleste',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'navn', folder: 'mappe' },
    toTop: 'Til toppen',
    toBottom: 'Til bunnen',
    noMatch: 'Ingen bok passer til filteret.',
    focused: (name, pos, count) => `${name}, ${n(pos)} av ${n(count)}`,
    bookMenu: (name) => `Handlinger for ${name}`,
    read: 'Les',
    openExternal: 'Åpne med standardappen',
    download: 'Last ned',
    reveal: reveal(),
    filterSeries: 'Filtrer på serien',
    openFolder: 'Åpne mappen',
    copyPath: 'Kopier banen',
    copied: 'Banen er kopiert.',
    notCopied: 'Banen kunne ikke kopieres – en nettleser tillater det bare over HTTPS.',
  },
  reader: {
    back: 'Tilbake til omslagene',
    backKey: 'Esc',
    page: (page, count) => `Side ${page} av ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Gå til side',
    loading: 'Åpner boken…',
    unpacking: 'Pakker ut…',
    modeSingle: 'Enkeltside (S)',
    modeContinuous: 'Fortløpende (S)',
    zoom: 'Zoom',
    zoomMode: 'Zoommodus',
    fitWidth: 'Tilpass til bredden',
    fitHeight: 'Tilpass til høyden',
    fitPage: 'Tilpass til siden',
    fullSize: 'Full størrelse',
    fullSizeIcon: '1:1',
    custom: 'Egendefinert zoom',
    zoomSlider: 'Vis zoomglidebryteren',
    percent: (p) => `${p} %`,
    rotateLeft: 'Roter til venstre',
    rotateRight: 'Roter til høyre',
    toolbarPinned: 'Vis alltid verktøylinjen',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Rotert ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Fra høyre til venstre (M)',
    mangaFromInfo: 'Fra høyre til venstre – det står i boken (ComicInfo) (M)',
    fullscreen: 'Fullskjerm (F11)',
    nextBook: 'Neste bok (])',
    prevBook: 'Forrige bok ([)',
    pageFailed: 'Denne siden kan ikke vises.',
    retry: 'Prøv igjen',
    bookFailed: 'Denne boken kan ikke leses.',
    openExternal: 'Åpne med standardappen',
    download: 'Last ned',
    readerLabel: (name) => `Leser: ${name}`,
    firstOfList: 'Dette er den første boken i listen.',
    lastOfList: 'Dette er den siste boken i listen.',
  },
  menus: {
    menuBar: 'Meny',
    file: 'Fil',
    view: 'Vis',
    category: 'Kategori',
    read: 'Les',
    help: 'Hjelp',
    order: 'Sortering',
    zoom: 'Zoom',
    paletteTitle: 'Kommandopalett',
    palettePlaceholder: 'Skriv en kommando…',
    paletteEmpty: 'Ingen kommando passer.',
    aboutTitle: 'Om Comic Commander',
    aboutText:
      'En tegneserieleser for CBZ, CBR, CB7, CBT og PDF – med omslagene i et rutenett og innebygd leser.',
    version: 'Versjon',
    platform: 'Plattform',
    license: 'Lisens',
    licenseText: 'MIT',
    components: 'Komponenter',
    componentsText:
      'Komponenter med åpen kildekode og lisensene deres: THIRD-PARTY-NOTICES.txt (følger med appen)',
    source: 'Kildekode',
    close: 'Lukk',
  },
  categories: {
    manageTitle: 'Administrer kategorier',
    listLabel: 'Kategorier',
    untitled: '(ny kategori)',
    add: 'Legg til',
    remove: 'Fjern',
    moveUp: 'Flytt opp',
    moveDown: 'Flytt ned',
    importOld: 'Importer gammel konfigurasjon…',
    title: 'Tittel',
    titlePlaceholder: 'Mappenavnet hvis feltet er tomt',
    folder: 'Mappe',
    folderPlaceholder: '/bane/til/tegneserier eller ~/Comics',
    folderPlaceholderWeb: 'En mappe på serveren, f.eks. /comics',
    choose: 'Velg…',
    extensions: 'Filtyper',
    icon: 'Symbol',
    sizes: 'Størrelser på miniatyrbilder',
    width: 'Bredde',
    height: 'Høyde',
    suffix: 'Filendelse',
    suffixHint:
      'Endelsen på gamle miniatyrbildefiler ved siden av bøkene, f.eks. «_xl» for «Band_xl.jpg».',
    defaultSize: 'Standard',
    addSize: 'Legg til størrelse',
    removeSize: 'Fjern størrelse',
    initialFilter: 'Startfilter',
    initialFilterHint: 'Brukes når kategorien åpnes for første gang.',
    empty:
      'Ingen kategori ennå. Legg til en eller importer konfigurasjonen fra gamle Comic Commander.',
    save: 'Lagre',
    cancel: 'Avbryt',
    discardQuestion: 'Vil du forkaste endringene?',
    discard: 'Forkast',
    keepEditing: 'Fortsett å redigere',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Velg en mappe.';
        case 'no_extension':
          return 'Velg minst én filtype.';
        case 'no_size':
          return 'Det trengs minst én størrelse på miniatyrbilder.';
        case 'too_many_sizes':
          return 'Høyst fem størrelser på miniatyrbilder.';
        case 'size_out_of_range':
          return 'Størrelser må være hele tall fra 32 til 2000 px.';
        case 'bad_suffix':
          return 'Endelsen kan ikke inneholde / \\ : og kan ha høyst 20 tegn.';
      }
    },
    importTitle: 'Importer gammel konfigurasjon',
    importIntro: (file) => `Kategorier i ${file}:`,
    importNone: 'Filen inneholder ingen brukbar kategori.',
    importColTitle: 'Tittel',
    importColFolder: 'Mappe',
    importColTypes: 'Filtyper',
    importColSizes: 'Størrelser',
    importColNotes: 'Merknader',
    importSkipped: 'Ikke importert:',
    importAdd: 'Legg til valgte',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Fant ikke mappen (importert likevel).';
        case 'unsupported_extension':
          return `Filtypen ${note.detail ?? ''} støttes ikke.`;
        case 'duplicate':
          return 'Finnes allerede.';
        case 'invalid_dims':
          return `Størrelsen ${note.detail ?? ''} er utenfor 32–2000 px.`;
        case 'invalid_dir':
          return 'Ikke en absolutt mappe.';
        case 'no_extension':
          return 'Ingen filtype som støttes.';
        case 'too_many':
          return 'Grensen på 50 kategorier er nådd.';
      }
    },
  },
  folders: {
    label: 'Mapper på serveren',
    roots: 'Bibliotek',
    listLabel: (path) => `Mapper i ${path}`,
    up: 'Én mappe opp',
    open: 'Åpne',
    use: 'Bruk denne mappen',
    close: 'Lukk',
    loading: 'Laster inn…',
    empty: 'Ingen mapper her.',
    truncated: 'Bare de første 2000 mappene vises.',
  },
  jobs: {
    thumbsTitle: 'Lag miniatyrbilder',
    thumbsIntro:
      'Lager de manglende omslagene i alle størrelser, slik at du kan bla i rutenettet uten å vente. Du kan bruke appen imens og lukke dette vinduet.',
    scope: 'Kategorier',
    allCategories: 'Alle kategorier',
    start: 'Start',
    pause: 'Pause',
    resume: 'Fortsett',
    cancel: 'Avbryt',
    close: 'Lukk',
    again: 'Kjør på nytt',
    counting: (found, existing) => `Teller… ${n(found)} mangler, ${n(existing)} finnes allerede`,
    progressLabel: 'Fremdrift',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Laget',
    skipped: 'Uten bilde',
    errors: 'Feil',
    elapsed: 'Brukt tid',
    remaining: 'Gjenstår',
    current: 'Nå',
    paused: 'På pause',
    doneMessage: (generated) =>
      pick(generated, {
        one: '# miniatyrbilde ble laget.',
        other: '# miniatyrbilder ble laget.',
      }),
    cancelledMessage: (generated) => `Avbrutt – ${n(generated)} laget så langt.`,
    nothingToDo: 'Alle omslag finnes allerede.',
    errorListTitle: (count) => `Bøker med feil (${n(count)})`,
    toolbar: (percent) => `Miniatyrbilder ${percent} %`,
    toolbarCounting: 'Miniatyrbilder: teller…',
    menuItem: 'Lag miniatyrbilder…',
  },
  filing: {
    title: {
      imports: 'Importer nye tegneserier',
      loose: 'Grupper løse tegneserier',
      empty: 'Fjern tomme mapper',
      regroup: 'Omgrupper tegneserier',
    },
    intro: {
      imports: 'Ser gjennom bøkene i importmappen og foreslår en plass til hver av dem.',
      loose:
        'Ser etter bøker som ligger utenfor mappene i biblioteket, eller der hvert bind har sin egen mappe («Godzilla 01», «Godzilla 02»), og foreslår en mappe.',
      empty: 'Ser etter mapper uten en eneste fil.',
      regroup:
        'Ordner seriemappene på en annen måte. Hele mapper flyttes med alt som er i dem, og de beholder navnet.',
    },
    nothingChanges: 'Ingenting endres før du sier fra.',
    importFolder: (dir) => `Importmappe: ${dir}`,
    look: 'Se etter',
    lookAgain: 'Se etter på nytt',
    lookCancelled: 'Avbrutt – ingenting ble endret.',
    keptPlan:
      'Denne planen ble laget før siden ble lastet inn. Se etter på nytt for å få med nyere bøker.',
    step: {
      listing: 'Lister opp bøkene…',
      reading: 'Leser de nye bøkene…',
      comparing: 'Sammenligner med biblioteket…',
      planning: 'Velger mappene…',
      folders: 'Ser etter tomme mapper…',
      filing: 'Flytter…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} av ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Fremdrift',
    paused: 'På pause',
    pause: 'Pause',
    resume: 'Fortsett',
    cancel: 'Avbryt',
    close: 'Lukk',
    nothing: {
      imports: 'Det er ingen bøker i importmappen.',
      loose: 'Alle bøkene ligger i mappene i biblioteket.',
      empty: 'Det finnes ingen tomme mapper.',
      regroup: 'Alle seriemappene er allerede ordnet slik.',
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
      `Biblioteket har ingen mapper som viser hvordan det er ordnet. Forslag: ${shape} – du kan velge noe annet ovenfor.`,
    order: (branches) => `Slik er biblioteket ordnet: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nye eksemplarer av bøker som finnes',
    discard: {
      delete: 'Slett permanent',
      move: 'Flytt til duplikatmappen',
    },
    why: {
      new: 'Nye',
      copy: 'Finnes allerede i biblioteket',
      better: 'Bedre enn den i biblioteket',
      askCopy: 'Finnes kanskje allerede i biblioteket',
      askBranch: 'Hvor hører de hjemme?',
      taken: 'En annen fil har allerede dette navnet der',
      noSeries: 'Navnet sier ikke hvilken serie det er',
      unreadable: 'Kan ikke leses',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'De tar plassen til den gamle, som flyttes til duplikatmappen.',
      askCopy: 'Det skjer ingenting med dem hvis du ikke velger noe.',
      askBranch: 'Det skjer ingenting med dem hvis du ikke velger noe.',
      taken: 'De blir liggende der de er.',
      noSeries: 'Legg dem i en mappe med navnet på serien, og se etter på nytt.',
      unreadable: 'De blir liggende der de er.',
    },
    needsDuplicates:
      'Bare en server med en duplikatmappe (CC_DUPLICATES_MOVE_DIR) kan erstatte en bok.',
    allTo: 'Alle disse',
    pages,
    sameAs: (path) => `samme som ${path}`,
    maybeSameAs: (path) => `ligner på ${path}`,
    whatWith: (name) => `Hva som skjer med ${name}`,
    stay: 'La den ligge',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (ny mappe)' : ''}`,
    discardIt: { delete: 'Slett den', move: 'Til duplikatene' },
    replaceIt: 'Erstatt den gamle',
    showMore: (count) => `Vis ${n(count)} til`,
    more: (count) => `${n(count)} til kommer neste gang du ser etter.`,
    unseen: (count) =>
      `Omslaget er ikke kjent for ${books(count)} i biblioteket: Et nytt eksemplar oppdages da bare på navnet. «Lag miniatyrbilder» hjelper.`,
    mountPoints:
      'Mappen til en stasjon som ikke er tilkoblet akkurat nå, ser også tom ut: Se etter slike i listen.',
    folderCount: (count) => `Tomme, medregnet de tomme mappene i dem: ${folders(count)}`,
    emptyToo: 'Tomme mapper fjernes også.',
    intoSeries: 'Til mappen for serien',
    merges: 'Mapper for samme serie',
    mergesHint:
      'Bøkene i dem samles i én mappe; en bok blir liggende hvis filnavnet er opptatt der.',
    nearly: 'Kanskje samme serie',
    seriesHint:
      'Velg bøkene i én serie og skriv inn navnet: De flyttes til seriens mappe – den som finnes, eller en ny.',
    seriesName: 'Navn på serien',
    giveSeries: 'Tilordne',
    clearSeries: 'Fjern tilordningen',
    filterBooks: 'Filtrer bøkene',
    lastBooks: (count, when) => `Siste kjøring: ${books(count)}, ${when}.`,
    undoingBooks: 'Bøkene flyttes tilbake dit den siste kjøringen hentet dem.',
    regroupHint: (command: string) => `Bøker i samme serie samles ikke her. Det gjør «${command}».`,
    areaLabel: 'Del av biblioteket',
    wholeCategory: 'Hele kategorien',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ny ordning',
    chooseShape: 'Velg',
    askShape: 'Velg den nye ordningen: Først får du en liste over mappene, før noe flyttes.',
    lastRun: (count, area, shape, when) =>
      `Siste kjøring: ${folders(count)}${area ? ` fra ${area}` : ''} til ${shape}, ${when}.`,
    undo: 'Angre…',
    undoing: 'Mappene flyttes tilbake dit den siste kjøringen hentet dem.',
    notBack: 'Likevel ikke',
    nothingBack: 'Ingenting fra den siste kjøringen kan angres.',
    filterFolders: 'Filtrer mappene',
    allFolders: 'Alle',
    moveFolder: (from, to) => `Flytt ${from} til ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – det ligger allerede noe der, så den blir værende`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Ingen mappe er valgt.'
        : `${folders(count)} med ${books(bookCount)} skal flyttes`,
    regroupStays: 'Dette blir som det er',
    there: (count) =>
      pick(count, {
        one: '# mappe ligger allerede riktig',
        other: '# mapper ligger allerede riktig',
      }),
    loose: (count) => pick(count, { one: '# løs bok', other: '# løse bøker' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# annen mappe', other: '# andre mapper' })} med ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# seriemappe er flyttet.', other: '# seriemapper er flyttet.' }),
    emptyGone: (count) => `Tomme mapper fjernet: ${n(count)}.`,
    skippedFolders: (count) => `Ble liggende der de er: ${folders(count)}`,
    unknownFolder: 'En mappe',
    folderBecause: {
      already_exists: 'Det finnes allerede noe med dette navnet der.',
      not_found: 'Mappen er borte.',
      plan_expired: 'Mappen er endret siden du så etter.',
      other_drive:
        'Den ville havnet på en annen stasjon – mapper blir bare flyttet, aldri kopiert.',
      move_failed: 'Mappen kunne ikke flyttes.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${pick(file, { one: '# bok settes på plass', other: '# bøker settes på plass' })}${
              newFolders
                ? ` (${pick(newFolders, { one: '# ny mappe', other: '# nye mapper' })})`
                : ''
            }`
          : '',
        replace ? pick(replace, { one: '# bok erstattes', other: '# bøker erstattes' }) : '',
        stay ? pick(stay, { one: '# bok blir liggende', other: '# bøker blir liggende' }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nytt eksemplar slettes permanent fra importmappen.',
        other: '# nye eksemplarer slettes permanent fra importmappen.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nytt eksemplar flyttes til duplikatmappen.',
        other: '# nye eksemplarer flyttes til duplikatmappen.',
      }),
    apply: {
      books: 'Utfør',
      regroup: 'Flytt mappene',
      back: 'Flytt dem tilbake',
      folders: (count) => `Fjern ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: '# bok satt på plass', other: '# bøker satt på plass' }),
        replaced ? `${n(replaced)} erstattet` : '',
        discarded
          ? pick(discarded, {
              one: '# eksemplar forkastet',
              other: '# eksemplarer forkastet',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Fjernet: ${folders(count)}.`,
    foldersLeft: (count) => `Ikke tomme lenger, så de blir værende: ${folders(count)}.`,
    stopped: 'Avbrutt – resten ble ikke rørt.',
    coversLeft: (count) =>
      pick(count, {
        one: '# omslagsbilde kunne ikke flyttes med.',
        other: '# omslagsbilder kunne ikke flyttes med.',
      }),
    skipped: (count) => `Ble liggende der de er: ${books(count)}`,
    unknownBook: 'En bok',
    skippedBecause: {
      already_exists: 'Det finnes allerede en fil med dette navnet.',
      duplicate_changed: 'Filen er endret siden du så etter, eller er likevel ikke en kopi.',
      other_drive: 'Den ligger på en annen stasjon – filer blir bare flyttet, aldri kopiert.',
    },
    toolbar: (percent) => (percent === null ? 'Setter på plass…' : `Setter på plass ${percent} %`),
  },
  duplicates: {
    find: 'Finn duplikater…',
    findTitle: 'Finn duplikater',
    intro: (category) =>
      `Ser etter bøker i «${category}» som finnes to ganger: samme fil, samme bind i en annen skanning, fil eller et annet format, eller samme navn.`,
    noCategory: 'Åpne en kategori med bøker først.',
    stages: 'Se etter',
    stageIdentical: 'Identiske filer (alltid)',
    stageSimilar: 'De samme første sidene i en annen fil eller et annet format',
    stageScan:
      'Samme bind i en annen skanning – sammenligner alle sidene i bøker som kan være like',
    stageName: 'Samme navn (Band 01 / Band 1) – et forslag du bekrefter',
    markSimilar:
      'Merk eksemplarer med de samme sidene for fjerning med en gang (ellers bare identiske filer – de andre bekrefter du for hver gruppe)',
    markScan:
      'Merk også en annen skanning av samme bind når minst 90 % av sidene er like (bare under den samme øverste mappen, aldri den med de største sidene; svart-hvitt eller et annet språk kan se likt ut)',
    scope: 'Hvor du vil søke',
    scopeAll: (count) => `Hele kategorien (${books(count)})`,
    scopePart: (name, count) => `Bare «${name}» (${books(count)})`,
    threshold: 'Hvor like de første sidene må være',
    thresholds: { strict: 'Svært like', normal: 'Normalt', loose: 'Omtrent' },
    rulesTitle: 'Hvilket eksemplar som beholdes',
    rulesHint: 'Fra øverst til nederst: Den første regelen som skiller eksemplarene, avgjør.',
    rule: {
      complete: 'Ingen sider mangler',
      noCopyName: 'Et navn uten «kopi»',
      nameStyle: 'Den foretrukne skrivemåten',
      format: 'Det foretrukne formatet',
      resolution: 'De største sidene (fra 15 %)',
      noExtras: 'Ingen ekstra sider i begynnelsen eller på slutten',
      pages: 'Flere sider',
      shortestPath: 'Den korteste banen',
      largerFile: 'Den største filen',
      newest: 'Det nyeste',
      oldest: 'Det eldste',
      hasComicInfo: 'Med ComicInfo',
      sameBytes: 'Den første av identiske filer',
      preferred: 'Det i biblioteket',
    },
    nameStyle: 'Skrivemåte for navn',
    nameStyles: {
      underscores: 'Med understreker (Asterix_01)',
      spaces: 'Med mellomrom (Asterix 01)',
    },
    ruleUp: (name) => `Flytt «${name}» opp`,
    ruleDown: (name) => `Flytt «${name}» ned`,
    formatOrder: 'Formater, det foretrukne først',
    formatUp: (name) => `Foretrekk ${name} mer`,
    start: 'Søk',
    again: 'Søk på nytt',
    pause: 'Pause',
    resume: 'Fortsett',
    cancel: 'Avbryt',
    close: 'Lukk',
    show: (count) => `Vis ${groups(count)}`,
    phase: {
      listing: 'Lister opp bøkene…',
      hashing: 'Sammenligner filer…',
      fingerprinting: 'Sammenligner de første sidene…',
      scanning: 'Sammenligner alle sidene i de mulige treffene…',
      grouping: 'Sorterer…',
    },
    starting: 'Starter…',
    progressLabel: 'Fremdrift',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'På pause',
    none: 'Ingen duplikater funnet.',
    found: (g, b) => `Fant ${groups(g)} med ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} ikke kontrollert for likt innhold`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} ikke åpnet`] : []),
        ...(left.scanning === undefined ? ['ikke søkt etter andre skanninger'] : []),
        ...(left.scanning ? [`${books(left.scanning)} ikke sammenlignet side for side`] : []),
      ];
      return `Søket ble avbrutt – resultatet er ikke fullstendig${parts.length ? `: ${parts.join(', ')}` : ''}. Et nytt søk fortsetter derfra.`;
    },
    duration: (time) => `Varighet ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} av ${n(of)} · Varighet ${time}${left === null ? '' : ` · ${left} igjen av denne fasen`}`,
    about: (minutes) => {
      if (minutes < 1) return 'under ett minutt';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `ca. ${m} min` : m === 0 ? `ca. ${h} t` : `ca. ${h} t ${m} min`;
    },
    truncatedNote: 'Mer enn 200 000 bøker – resten ble ikke undersøkt.',
    notComparable: (count) =>
      `${books(count)} kunne ikke sammenlignes ut fra sidene (ensfarget tittelside).`,
    scanNotComparable: (count) =>
      `${books(count)} kunne ikke sammenlignes side for side (færre enn 5 sider, for stor eller ødelagt).`,
    failedBooks: (count) => `${books(count)} kunne ikke leses.`,
    cachePartly: 'Søket kunne ikke huske alt det leste – det neste leser noen av bøkene på nytt.',
    cacheNone: 'Søket kunne ikke lagre det som ble lest – det neste begynner forfra.',
    toolbarDone: (g) => `Duplikater: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikater…'
        : `Duplikater ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikater · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} å fjerne fra ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} må du avgjøre`,
    groupPlan: (remove, open) =>
      `1 beholdes, ${n(remove)} å fjerne${open ? `, ${n(open)} må du avgjøre` : ''}`,
    undecided: (count) => `${n(count)} ikke avgjort`,
    groupsLabel: 'Grupper',
    copiesLabel: (pos, count, kind) => `Gruppe ${n(pos)} av ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'avgjort',
    groupUndecided: 'ikke avgjort',
    groupNothing: 'ingenting å fjerne',
    groupShown: 'til orientering',
    onlyShown: (count) => `${n(count)} til orientering`,
    kind: {
      identical: 'identiske',
      scan: 'samme bind',
      similar: 'samme første sider',
      contained: 'den ene i den andre',
      partial: 'delvis like',
      name: 'samme navn',
    },
    state: {
      keep: 'Beholdes',
      remove: 'Fjernes',
      suggested: 'Et duplikat? – du avgjør',
      same: 'Samme fil (annet navn)',
      open: 'Ikke avgjort',
      shown: 'Ikke et duplikat – vises bare',
    },
    reason: (rule) => `fordi: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'valgt av deg',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `er egentlig ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} per side`,
    brokenPages: (count) => `${pages(count)} kan ikke leses`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (median)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % av sidene finnes i ${name === null ? 'eksemplaret som beholdes' : `«${name}»`}`,
    containedIn: (name) => `finnes i «${name}»`,
    contains: (name) => `inneholder «${name}»`,
    samePages: 'alle sidene er like',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} bare her, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} mangler her, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# side er annerledes', other: '# sider er annerledes' })} ${AT[at]}`
            : `${pages(mine)} her, ${n(theirs)} der, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'og # forskjell til', other: 'og # forskjeller til' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referansen' : `avviker med ${d} av 64`),
    links: (count) => pick(count, { one: '# navn på denne filen', other: '# navn på denne filen' }),
    keepThis: 'Behold dette',
    mark: 'Fjern',
    unmark: 'Ikke fjern',
    read: 'Les',
    applyRules: 'Bruk reglene',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Rydd opp…'
        : `Rydd bort ${copies(count)} fra ${groups(from)} (${bytes(size)})…`,
    more: 'Mer…',
    less: 'Mindre',
    advanced: 'Avansert: hva det søkes etter, og hvilket eksemplar som beholdes',
    script: 'Eksporter skript…',
    rules: 'Regler…',
    help: 'Enter beholder et eksemplar, mellomrom merker ett, Delete rydder bort de merkede.',
    webNote:
      'Enter beholder et eksemplar, mellomrom merker ett. Denne serveren har ingen duplikatmappe: Eksporter et skript og kjør det selv, eller angi en mappe (serverveiledningen, «Cleaning up duplicates»).',
    empty: 'Ingen duplikater igjen.',
    dedupeTitle: { trash: 'Rydd opp i duplikater', move: 'Flytt til duplikatmappen' },
    wayLegend: 'Hvor',
    wayTrash: 'Til papirkurven',
    wayMove: 'Til duplikatmappen',
    wayFolder: (path) => `Mappe: ${path}`,
    wayNoFolder: 'Ingen mappe er valgt ennå.',
    wayFolderHint:
      'En tom mappe på samme stasjon. Banen under kategorien beholdes, skanninger hopper over mappen, og du tømmer den selv.',
    chooseFolder: 'Velg mappe…',
    onlyCertain: (count) =>
      `${books(count)} er ikke med: Serveren flytter bare eksemplarer med nøyaktig samme byte eller de samme sidene hele veien.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# omslagsbilde ved siden av kunne ikke flyttes med.',
        other: '# omslagsbilder ved siden av kunne ikke flyttes med.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} fra ${groups(g)} flyttes ${TO[way]} (${bytes(size)}), og omslagsbilder ved siden av følger med. Hver fil kontrolleres på nytt rett før – en fil som er endret siden søket, blir liggende.`,
    dedupeKeep: 'beholdes',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      `${pick(count, { one: '# gruppe uten avgjørelse blir som den er', other: '# grupper uten avgjørelse blir som de er' })}.`,
    dedupePartial:
      'Søket ble avbrutt: Det kan finnes et bedre eksemplar blant bøkene som ikke ble undersøkt.',
    dedupeConfirm: (count, way) => `Flytt ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ingenting ble flyttet ${TO[way]}.`
        : `${books(count)} flyttet ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Avbrutt – resten blir liggende der det er.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# bok ble liggende der den er:',
        other: '# bøker ble liggende der de er:',
      }),
    scriptTitle: 'Eksporter et oppryddingsskript',
    scriptIntro: (count, size) =>
      `Et shell-skript for ${copies(count)} (${bytes(size)}) som du leser og kjører selv der biblioteket ligger – Comic Commander kjører det aldri. Hvert trinn kontrollerer filene på nytt.`,
    scriptAction: 'Hva skriptet gjør',
    scriptMove: 'Flytter eksemplarene til en mappe',
    scriptDelete: 'Sletter eksemplarene permanent',
    scriptTarget: 'Mappe for eksemplarene',
    scriptTargetHint: 'Tom eller brukt til dette før, med banen slik den er der skriptet kjøres.',
    scriptReplace: 'Erstatt begynnelsen av banene',
    scriptReplaceHint:
      'Når biblioteket heter noe annet der skriptet kjøres – i en container /comics, på verten /mnt/user/Comics.',
    scriptFrom: 'Begynnelsen her',
    scriptTo: 'Begynnelsen der',
    scriptPreview: 'De første trinnene',
    scriptPreviewing: 'Lager forhåndsvisningen…',
    scriptMaking: 'Lager skriptet…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# bane begynner annerledes og blir som den er.',
        other: '# baner begynner annerledes og blir som de er.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} utelatt: Navn med kontrolltegn kan ikke stå i et skript.`,
    scriptSave: 'Lagre…',
    scriptDownload: 'Last ned',
    scriptStore: 'Lagre på serveren',
    scriptCopy: 'Kopier',
    scriptSaved: (name) => `Lagret: ${name}. Kjør det med: sh <fil>`,
    scriptStored: (path) =>
      `Lagret: ${path} – det er banen i containeren. På verten ligger det i mappen som er koblet til /config. Kjør det der med: sh <fil>`,
    scriptCopied: 'Kopiert.',
    scriptNotCopied: 'Kopieringen fungerte ikke – bruk filen i stedet.',
  },
};

export default texts;
