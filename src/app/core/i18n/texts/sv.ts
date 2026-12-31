import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('sv');
const books = (count: number) => pick(count, { one: '# bok', other: '# böcker' });
const folders = (count: number) => pick(count, { one: '# mapp', other: '# mappar' });
const pages = (count: number) => pick(count, { one: '# sida', other: '# sidor' });
const groups = (count: number) => pick(count, { one: '# grupp', other: '# grupper' });
const copies = (count: number) => pick(count, { one: '# exemplar', other: '# exemplar' });
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const TO = { trash: 'till papperskorgen', move: 'till dubblettmappen' } as const;
const AT = { start: 'i början', middle: 'i mitten', end: 'i slutet' } as const;

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Visa i Finder';
    case 'explorer':
      return 'Visa i Utforskaren';
    default:
      return 'Visa i filhanteraren';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'nyss';
  if (s < 3600) return `för ${Math.floor(s / 60)} min sedan`;
  if (s < 86400) return `för ${Math.floor(s / 3600)} tim sedan`;
  return `den ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategori ${i + 1}`]),
    ),
    'app.palette': 'Kommandopalett…',
    'app.manageCategories': 'Hantera kategorier…',
    'app.importConfig': 'Importera gammal konfiguration…',
    'app.generateThumbs': 'Skapa miniatyrer…',
    'app.findDuplicates': 'Hitta dubbletter…',
    'app.showDuplicates': 'Visa dubbletter',
    'app.importBooks': 'Importera nya serieböcker…',
    'app.groupBooks': 'Gruppera lösa serieböcker…',
    'app.regroupBooks': 'Gruppera om serieböcker…',
    'app.removeEmptyFolders': 'Ta bort tomma mappar…',
    'app.settings': 'Inställningar…',
    'app.defaultApp': 'Använd som standardapp för serieböcker…',
    'app.about': 'Om Comic Commander',
    'app.quit': 'Avsluta',
    'app.rescan': 'Läs in kategorin igen',
    'app.focusMenu': 'Menyrad',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Vy: alla böcker',
    'view.mode.series': 'Vy: serier',
    'view.mode.folders': 'Vy: mappar',
    'view.look.grid': 'Utseende: rutnät',
    'view.look.shelf': 'Utseende: bokhylla',
    'view.look.toggle': 'Växla mellan rutnät och bokhylla',
    'view.sizeUp': 'Större omslag',
    'view.sizeDown': 'Mindre omslag',
    'view.sort.path': 'Ordning: mapp och namn',
    'view.sort.name': 'Ordning: filnamn',
    'view.sort.series': 'Ordning: serie och nummer',
    'view.sort.date': 'Ordning: nyast först',
    'view.sort.size': 'Ordning: störst först',
    'view.toTop': 'Längst upp',
    'view.toBottom': 'Längst ned',
    'grid.left': 'Markör åt vänster',
    'grid.right': 'Markör åt höger',
    'grid.up': 'Markör uppåt',
    'grid.down': 'Markör nedåt',
    'grid.pageUp': 'Sida uppåt',
    'grid.pageDown': 'Sida nedåt',
    'grid.home': 'Första boken',
    'grid.end': 'Sista boken',
    'grid.read': 'Läs',
    'grid.menu': 'Åtgärder för boken…',
    'grid.escape': 'Rensa filter',
    'grid.levelUp': 'En nivå upp',
    'book.openExternal': 'Öppna med standardappen',
    'book.download': 'Hämta',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrera på serien',
    'book.openFolder': 'Öppna mapp',
    'book.copyPath': 'Kopiera sökväg',
    'reader.next': 'Nästa sida',
    'reader.prev': 'Föregående sida',
    'reader.right': 'Sida åt höger',
    'reader.left': 'Sida åt vänster',
    'reader.first': 'Första sidan',
    'reader.last': 'Sista sidan',
    'reader.rightEnd': 'Sista sidan åt höger',
    'reader.leftEnd': 'Sista sidan åt vänster',
    'reader.toggleMode': 'Enkel sida / löpande',
    'reader.zoom.width': 'Anpassa till bredden',
    'reader.zoom.height': 'Anpassa till höjden',
    'reader.zoom.page': 'Hela sidan',
    'reader.zoom.full': 'Full storlek',
    'reader.zoom.next': 'Nästa zoomläge',
    'reader.zoom.prev': 'Föregående zoomläge',
    'reader.zoomIn': 'Zooma in',
    'reader.zoomOut': 'Zooma ut',
    'reader.toggleZoomSlider': 'Visa zoomreglage',
    'reader.rotateLeft': 'Rotera åt vänster',
    'reader.rotateRight': 'Rotera åt höger',
    'reader.toggleToolbar': 'Visa alltid verktygsfältet',
    'reader.toggleRtl': 'Från höger till vänster (manga)',
    'reader.fullscreen': 'Helskärm',
    'reader.nextBook': 'Nästa bok',
    'reader.prevBook': 'Föregående bok',
    'reader.close': 'Tillbaka till omslagen',
  },
  errors: {
    not_found: 'Mappen finns inte.',
    permission_denied: 'Åtkomst nekad.',
    not_a_directory: 'Det här är ingen mapp.',
    invalid_path: 'Ange en absolut sökväg (eller en som börjar med ~).',
    no_home_directory: 'Det gick inte att hitta din hemmapp.',
    io: 'Det gick inte att läsa mappen.',
    invalid_categories: 'Det gick inte att spara kategorierna – kontrollera det du har skrivit.',
    invalid_legacy_config: 'Filen är ingen konfiguration från gamla Comic Commander.',
    unknown_category: 'Kategorin finns inte längre.',
    archive_error: 'Boken är skadad eller har ett format som inte går att läsa.',
    archive_too_large: 'Boken är för stor för att läsas på ett säkert sätt.',
    archive_encrypted: 'Boken är krypterad.',
    unsupported_format: 'Bokens format stöds inte ännu.',
    unsupported_image: 'Det går inte att läsa bilden.',
    no_image: 'Boken innehåller ingen bild.',
    timeout: 'Det tog för lång tid att läsa boken.',
    busy: 'Det är för mycket att göra just nu – försök igen.',
    unknown_book: 'Boken finns inte längre i listan – läs in kategorin igen.',
    program_not_found: 'Det gick inte att starta filhanteraren.',
    job_running: 'Jobbet pågår redan.',
    invalid_menu: 'Det gick inte att skapa menyn.',
    outside_library: 'Mappen måste ligga i serverns bibliotek.',
    invalid_settings: 'Filen är ingen export av inställningarna i Comic Commander.',
    duplicate_changed:
      'Filen har ändrats sedan sökningen eller är trots allt ingen exakt kopia – den fick ligga kvar.',
    trash_failed: 'Det gick inte att flytta filen till papperskorgen.',
    already_exists: 'Det finns redan en fil med det namnet i dubblettmappen.',
    other_drive: 'Dubblettmappen ligger på en annan disk – filer flyttas bara, de kopieras aldrig.',
    read_only: 'Biblioteket är skrivskyddat: inget kan flyttas.',
    move_failed: 'Det gick inte att flytta filen.',
    invalid_move_dir:
      'Mappen kan inte ta emot dubbletter. Välj en tom mapp (eller den du använde förut) som inte är en kategori och inte innehåller någon.',
    invalid_import_dir:
      'Serverns importmapp kan inte användas: den måste finnas, vara skrivbar och får inte innehålla någon kategori.',
    plan_expired: 'Planen gäller inte längre – kontrollera igen.',
    old_set_aside:
      'Den gamla boken ligger i dubblettmappen: den nya kunde inte ta dess plats, och den gamla gick inte att flytta tillbaka.',
    moved_partly:
      'Bara en del av mappen gick att flytta: resten ligger kvar på den gamla platsen. Titta på båda.',
    exports_full: 'Mappen för skript på servern är full – ta bort gamla skript där.',
    export_too_large: 'Skriptet skulle bli för stort. Rensa en del av exemplaren först.',
    invalid_export: 'Ange absoluta sökvägar, t.ex. /mnt/user/Comics.',
    backend_unavailable: 'Bakgrundstjänsten svarar inte.',
    unknown: 'Något gick fel.',
  },
  settings: {
    title: 'Inställningar',
    search: 'Sök bland inställningarna',
    searchPlaceholder: 'Sök…',
    sectionsLabel: 'Avsnitt',
    sections: {
      general: 'Allmänt',
      grid: 'Omslag',
      reader: 'Läsare',
      thumbs: 'Miniatyrer',
      storage: 'Cache',
      file: 'Export och import',
    },
    results: (count) =>
      pick(count, { one: '# inställning hittades', other: '# inställningar hittades' }),
    noResults: 'Ingen inställning matchar.',
    labels: {
      'general.language': 'Språk',
      'appearance.theme': 'Färgschema',
      'grid.titles': 'Visa filnamnet under varje omslag',
      'grid.look': 'Utseende för en ny kategori',
      'grid.size': 'Omslagsstorlek för en ny kategori',
      'reader.mode': 'Sidor',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Läs från höger till vänster (manga)',
      'reader.preload': 'Sidor som läses in i förväg',
      'reader.zoomSlider': 'Visa zoomreglaget',
      'reader.toolbarPinned': 'Visa alltid verktygsfältet',
      'thumbs.auto': 'Skapa omslag som saknas efter varje inläsning',
      'thumbs.threads': 'Trådar när miniatyrer skapas',
      'covers.readSidecars': 'Använd miniatyrer bredvid böckerna',
      'covers.writeSidecars': 'Spara nya omslag bredvid böckerna',
      'covers.cacheLimitMb': 'Omslagscache, högst (MB)',
      'reader.cacheLimitMb': 'Uppackade sidor, högst (MB)',
    },
    hints: {
      'general.language': 'Ändras direkt, utan omstart.',
      'appearance.theme':
        'Mörkt är schemat från gamla Comic Commander; Papper och Tusch är gjorda för serier.',
      'grid.titles': '',
      'grid.look': 'En kategori som du har öppnat förut behåller sitt eget utseende.',
      'grid.size': 'En kategori som du har öppnat förut behåller sin egen storlek.',
      'reader.mode': 'En sida i taget eller alla sidor under varandra.',
      'reader.zoom': 'Vad läsaren anpassar en sida till. Den kommer ihåg vad du väljer där.',
      'reader.rtl': 'Böcker där ComicInfo anger det läses ändå från höger till vänster.',
      'reader.preload': 'Med fler sidor går det snabbare att bläddra, men det kräver mer minne.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Arbetar tyst i bakgrunden; avstängt sparar det batteri och låter en NAS sova.',
      'thumbs.threads':
        '0 väljer ett antal som passar den här datorn (högst 4). Ett högre tal skapar så många omslag samtidigt; det kräver mer minne och kan gå långsammare på en ensam hårddisk.',
      'covers.readSidecars':
        'Filer som ”Volym.jpg” eller ”Volym_xl.jpg” som gamla Comic Commander har lagt där.',
      'covers.writeSidecars':
        'Av som standard: Comic Commander skriver inget i dina mappar. När det är på sparas varje nytt omslag även bredvid sin bok (”Volym.cbz.jpg”) – befintliga filer ersätts aldrig.',
      'covers.cacheLimitMb': 'De äldsta omslagen tas bort först när cachen är full.',
      'reader.cacheLimitMb':
        'Sidor ur 7z-böcker och solida RAR-böcker packas upp en gång för läsning.',
    },
    options: {
      'general.language': { system: 'Som systemet' },
      'appearance.theme': {
        dark: 'Mörkt',
        light: 'Ljust',
        system: 'Som systemet',
        paper: 'Papper',
        ink: 'Tusch',
      },
      'grid.look': { grid: 'Rutnät', shelf: 'Bokhylla' },
      'grid.size': {
        category: 'Kategorins standard',
        smallest: 'Den minsta',
        largest: 'Den största',
      },
      'reader.mode': { single: 'Enkel sida', continuous: 'Löpande' },
      'reader.zoom': {
        width: 'Anpassa till bredden',
        height: 'Anpassa till höjden',
        page: 'Hela sidan',
        full: 'Full storlek',
        custom: 'Egen zoom',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'ändrad',
    resetSection: 'Återställ det här avsnittet',
    resetAll: 'Återställ alla inställningar',
    resetAllQuestion: 'Vill du återställa alla inställningar till standard?',
    reset: 'Återställ',
    cancel: 'Avbryt',
    close: 'Stäng',
    usageTitle: 'Används',
    usageLoading: 'Mäter…',
    coverUsage: (files, size) =>
      `Omslag: ${pick(files, { one: '# fil', other: '# filer' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Uppackade sidor: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Rensa omslagscachen',
    clearPages: 'Rensa uppackade sidor',
    cleared: 'Cachen har rensats.',
    clearFailed: 'Det gick inte att rensa cachen.',
    clearWhileJob: 'Inte nu – miniatyrer håller på att skapas.',
    defaultAppTitle: 'Standardapp för serieböcker',
    defaultAppIntroDirect:
      'Öppna seriefiler (.cbz, .cbr, .cb7, .cbt) direkt i Comic Commander genom att dubbelklicka.',
    defaultAppIntroWindows:
      'Registrera Comic Commander för seriefiler (.cbz, .cbr, .cb7, .cbt). Om Windows redan har kopplat ett format till en annan app öppnas Windows-inställningarna så att du kan bekräfta valet.',
    defaultAppUnavailable:
      'Standardappen kan bara väljas i den installerade appen (inte i en lokal utvecklingsversion).',
    defaultAppFormatsLabel: 'Serieformat',
    defaultAppLoading: 'Kontrollerar nuvarande standardapp…',
    defaultAppLoadFailed: 'Det gick inte att kontrollera nuvarande standardapp.',
    defaultAppIsDefault: 'Standardapp',
    defaultAppOther: (app) => `Nu: ${app}`,
    defaultAppNotDefault: 'Inte vald',
    defaultAppUnknown: 'Okänd',
    defaultAppAllSet: 'Comic Commander är standardapp för alla serieformat.',
    defaultAppApplyAll: 'Använd för alla serieformat',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Använd för # valt format', other: 'Använd för # valda format' }),
    defaultAppOpenSettings: 'Välj i Windows-inställningarna…',
    defaultAppSelectAll: 'Markera alla',
    defaultAppRefresh: 'Kontrollera igen',
    defaultAppApplied: 'Comic Commander är nu standardapp för de valda serieformaten.',
    defaultAppOpenedSettings:
      'Registrerad. Bekräfta serieformaten i Windows-inställningarna – statusen uppdateras när du kommer tillbaka.',
    defaultAppCancelled: 'Avbrutet – standardappen har inte ändrats.',
    defaultAppPartial: (failed) => `Vissa format gick inte att ändra (${failed}).`,
    defaultAppFailed: (reason) => `Det gick inte att välja standardapp: ${reason}`,
    fileIntro:
      'Alla inställningar i en fil – att spara eller ta med till en annan dator. Kategorier och läspositioner ingår inte.',
    fileIntroWeb:
      'Alla inställningar i en fil. I en webbläsare hör språk, färger och läsaren till den här enheten; cachegränserna hör till servern.',
    export: 'Exportera…',
    import: 'Importera…',
    exported: (name) => `Sparad som ${name}.`,
    imported: (count) =>
      pick(count, { one: '# inställning hämtades.', other: '# inställningar hämtades.' }),
    importReplaces: 'En import ersätter de nuvarande inställningarna.',
    chooseFile: 'Inställningsfil',
    warning: {
      broken: (file) =>
        `Inställningsfilen var trasig och har lagts åt sidan${file ? ` (${file})` : ''}. Standardvärdena används.`,
      unreadable: 'Det gick inte att läsa inställningarna. Ändringar sparas inte.',
      newer_version: 'Inställningarna kommer från en nyare version. Ändringar sparas inte.',
      invalid_value: (key) => `Ett ogiltigt värde ignorerades (${key}).`,
      unknown_dropped: 'En okänd inställning ignorerades.',
      not_imported:
        '”Spara nya omslag bredvid böckerna” hämtas aldrig från en fil – slå på det här om du vill ha det.',
      other: 'Det uppstod ett problem med inställningarna.',
    },
    saveFailed: (reason) => `Det gick inte att spara inställningarna: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategori',
    noCategory: 'Ingen kategori',
    manage: 'Hantera kategorier…',
    importOld: 'Importera gammal konfiguration…',
    rescan: 'Läs in igen',
    cancel: 'Avbryt',
    listLabel: 'Serieböcker',
    books,
    updated: (ms, now) => `uppdaterad ${ago(ms, now)}`,
    refreshing: 'uppdaterar…',
    stopInfo: 'Sluta läsa ComicInfo (fortsätter vid nästa inläsning)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Läser serie, nummer och upphovspersoner ur böckerna (ComicInfo.xml) – ' +
      (left === null ? 'återstående tid är inte känd ännu' : `${left} kvar`),
    scanning: (count, dirs) => `Läser in… ${books(count)} i ${folders(dirs)}`,
    cancelled: (count) => `Inläsningen avbröts – ${books(count)} hittills`,
    unreachable: (ms) => `Mappen går inte att nå – visar läget från ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, { one: '# länkad mapp hoppades över', other: '# länkade mappar hoppades över' }),
    unreadableDirs: (count) =>
      pick(count, { one: '# mapp går inte att läsa', other: '# mappar går inte att läsa' }),
    truncated: 'För många böcker – listan slutar vid 500 000.',
    noBooks: (exts) => `Inga böcker av typerna ${exts.join(' ')} i den här mappen.`,
    firstStartTitle: 'Ingen kategori ännu',
    firstStartText:
      'En kategori är en mapp med serieböcker; den läses in med alla undermappar. Du kan lägga till flera.',
    createCategory: 'Skapa kategori…',
    useComics: (dir) => `Använd ${dir}`,
    editCategory: 'Redigera kategori…',
    configBroken: 'Filen med kategorierna var trasig och har lagts åt sidan.',
    serverRestarted: 'Servern har startats om – omslagen och sidorna som visas här är inaktuella.',
    reload: 'Ladda om',
    settingsProblem: 'Det finns ett problem med inställningarna.',
    openSettings: 'Öppna inställningarna…',
  },
  grid: {
    gridLabel: 'Serieböcker',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+måste  -inte  "ord i följd")',
    filterHint:
      'Ord: minst ett av dem. +ord måste finnas, -ord får inte finnas. "ord i följd" (eller \'…\'): exakt efter varandra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Rensa filter',
    thumbSize: 'Omslagsstorlek',
    sort: 'Ordning',
    sortModes: {
      path: 'Mapp och namn',
      name: 'Filnamn',
      series: 'Serie och nummer',
      date: 'Nyast först',
      size: 'Störst först',
    },
    views: { flat: 'Alla böcker', series: 'Serier', folders: 'Mappar' },
    viewLabel: 'Vy',
    looks: { grid: 'Rutnät', shelf: 'Bokhylla' },
    lookLabel: 'Utseende',
    topOf: { flat: '', series: 'Alla serier', folders: 'Alla mappar' },
    levelNav: 'Nivå',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# volym', other: '# volymer' }) : books(total);
      return `${kind === 'series' ? 'Serie' : 'Mapp'} ${name}, ${
        count === total ? all : `${n(count)} av ${all}`
      }${read ? `, ${pick(read, { one: '# läst', other: '# lästa' })}` : ''}`;
    },
    groupMenu: (name) => `Åtgärder för ${name}`,
    openGroup: 'Öppna',
    readGroup: 'Läs första olästa',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'namn', folder: 'mapp' },
    toTop: 'Längst upp',
    toBottom: 'Längst ned',
    noMatch: 'Ingen bok matchar filtret.',
    focused: (name, pos, count) => `${name}, ${n(pos)} av ${n(count)}`,
    bookMenu: (name) => `Åtgärder för ${name}`,
    read: 'Läs',
    openExternal: 'Öppna med standardappen',
    download: 'Hämta',
    reveal: reveal(),
    filterSeries: 'Filtrera på serien',
    openFolder: 'Öppna mapp',
    copyPath: 'Kopiera sökväg',
    copied: 'Sökvägen har kopierats.',
    notCopied: 'Det gick inte att kopiera sökvägen – en webbläsare tillåter det bara via HTTPS.',
  },
  reader: {
    back: 'Tillbaka till omslagen',
    backKey: 'Esc',
    page: (no, count) => `Sida ${no} av ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Gå till sida',
    loading: 'Öppnar boken…',
    unpacking: 'Packar upp…',
    modeSingle: 'Enkel sida (S)',
    modeContinuous: 'Löpande (S)',
    zoom: 'Zoom',
    zoomMode: 'Zoomläge',
    fitWidth: 'Anpassa till bredden',
    fitHeight: 'Anpassa till höjden',
    fitPage: 'Hela sidan',
    fullSize: 'Full storlek',
    fullSizeIcon: '1:1',
    custom: 'Egen zoom',
    zoomSlider: 'Visa zoomreglage',
    percent: (p) => `${p} %`,
    rotateLeft: 'Rotera åt vänster',
    rotateRight: 'Rotera åt höger',
    toolbarPinned: 'Visa alltid verktygsfältet',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Roterad ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Från höger till vänster (M)',
    mangaFromInfo: 'Från höger till vänster – det står i boken (ComicInfo) (M)',
    fullscreen: 'Helskärm (F11)',
    nextBook: 'Nästa bok (])',
    prevBook: 'Föregående bok ([)',
    pageFailed: 'Det går inte att visa sidan.',
    retry: 'Försök igen',
    bookFailed: 'Det går inte att läsa boken.',
    openExternal: 'Öppna med standardappen',
    download: 'Hämta',
    readerLabel: (name) => `Läsare: ${name}`,
    firstOfList: 'Det här är den första boken i listan.',
    lastOfList: 'Det här är den sista boken i listan.',
  },
  menus: {
    menuBar: 'Meny',
    file: 'Arkiv',
    view: 'Visa',
    category: 'Kategori',
    read: 'Läs',
    help: 'Hjälp',
    order: 'Ordning',
    zoom: 'Zoom',
    paletteTitle: 'Kommandopalett',
    palettePlaceholder: 'Skriv ett kommando…',
    paletteEmpty: 'Inget kommando matchar.',
    aboutTitle: 'Om Comic Commander',
    aboutText:
      'En seriebläddrare för CBZ, CBR, CB7, CBT och PDF – omslag i ett rutnät och en inbyggd läsare.',
    version: 'Version',
    platform: 'Plattform',
    license: 'Licens',
    licenseText: 'MIT',
    components: 'Komponenter',
    componentsText:
      'Komponenter med öppen källkod och deras licenser: THIRD-PARTY-NOTICES.txt (följer med appen)',
    source: 'Källkod',
    close: 'Stäng',
  },
  categories: {
    manageTitle: 'Hantera kategorier',
    listLabel: 'Kategorier',
    untitled: '(ny kategori)',
    add: 'Lägg till',
    remove: 'Ta bort',
    moveUp: 'Flytta upp',
    moveDown: 'Flytta ned',
    importOld: 'Importera gammal konfiguration…',
    title: 'Titel',
    titlePlaceholder: 'Mappens namn om tomt',
    folder: 'Mapp',
    folderPlaceholder: '/sökväg/till/serier eller ~/Serier',
    folderPlaceholderWeb: 'En mapp på servern, t.ex. /comics',
    choose: 'Välj…',
    extensions: 'Filtyper',
    icon: 'Symbol',
    sizes: 'Miniatyrstorlekar',
    width: 'Bredd',
    height: 'Höjd',
    suffix: 'Sidecar-ändelse',
    suffixHint: 'Ändelse på gamla miniatyrfiler bredvid böckerna, t.ex. ”_xl” för ”Volym_xl.jpg”.',
    defaultSize: 'Standard',
    addSize: 'Lägg till storlek',
    removeSize: 'Ta bort storlek',
    initialFilter: 'Startfilter',
    initialFilterHint: 'Används när kategorin öppnas för första gången.',
    empty:
      'Ingen kategori ännu. Lägg till en eller importera konfigurationen från gamla Comic Commander.',
    save: 'Spara',
    cancel: 'Avbryt',
    discardQuestion: 'Vill du kasta ändringarna?',
    discard: 'Kasta',
    keepEditing: 'Fortsätt redigera',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Välj en mapp.';
        case 'no_extension':
          return 'Välj minst en filtyp.';
        case 'no_size':
          return 'Det behövs minst en miniatyrstorlek.';
        case 'too_many_sizes':
          return 'Högst fem miniatyrstorlekar.';
        case 'size_out_of_range':
          return 'Storlekar måste vara heltal från 32 till 2000 px.';
        case 'bad_suffix':
          return 'Ändelsen får inte innehålla / \\ : och får ha högst 20 tecken.';
      }
    },
    importTitle: 'Importera gammal konfiguration',
    importIntro: (file) => `Kategorier i ${file}:`,
    importNone: 'Filen innehåller ingen användbar kategori.',
    importColTitle: 'Titel',
    importColFolder: 'Mapp',
    importColTypes: 'Filtyper',
    importColSizes: 'Storlekar',
    importColNotes: 'Anmärkningar',
    importSkipped: 'Inte importerade:',
    importAdd: 'Lägg till valda',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mappen hittades inte (importerades ändå).';
        case 'unsupported_extension':
          return `Filtypen ${note.detail ?? ''} stöds inte.`;
        case 'duplicate':
          return 'Finns redan.';
        case 'invalid_dims':
          return `Storleken ${note.detail ?? ''} ligger utanför 32–2000 px.`;
        case 'invalid_dir':
          return 'Ingen absolut mapp.';
        case 'no_extension':
          return 'Ingen filtyp som stöds.';
        case 'too_many':
          return 'Gränsen på 50 kategorier är nådd.';
      }
    },
  },
  folders: {
    label: 'Mappar på servern',
    roots: 'Bibliotek',
    listLabel: (path) => `Mappar i ${path}`,
    up: 'En mapp upp',
    open: 'Öppna',
    use: 'Använd den här mappen',
    close: 'Stäng',
    loading: 'Läser in…',
    empty: 'Det finns inga mappar här.',
    truncated: 'Bara de första 2 000 mapparna visas.',
  },
  jobs: {
    thumbsTitle: 'Skapa miniatyrer',
    thumbsIntro:
      'Skapar de omslag som saknas i alla storlekar, så att rutnätet rullar utan väntan. Du kan använda appen under tiden och stänga den här dialogrutan.',
    scope: 'Kategorier',
    allCategories: 'Alla kategorier',
    start: 'Starta',
    pause: 'Pausa',
    resume: 'Fortsätt',
    cancel: 'Avbryt',
    close: 'Stäng',
    again: 'Kör igen',
    counting: (found, existing) => `Räknar… ${n(found)} saknas, ${n(existing)} finns redan`,
    progressLabel: 'Förlopp',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Skapade',
    skipped: 'Utan bild',
    errors: 'Fel',
    elapsed: 'Förfluten tid',
    remaining: 'Återstår',
    current: 'Nu',
    paused: 'Pausad',
    doneMessage: (count) =>
      pick(count, { one: '# miniatyr skapades.', other: '# miniatyrer skapades.' }),
    cancelledMessage: (count) => `Avbrutet – ${n(count)} skapade hittills.`,
    nothingToDo: 'Alla omslag finns redan.',
    errorListTitle: (count) => `Böcker med fel (${n(count)})`,
    toolbar: (percent) => `Miniatyrer ${percent} %`,
    toolbarCounting: 'Miniatyrer: räknar…',
    menuItem: 'Skapa miniatyrer…',
  },
  filing: {
    title: {
      imports: 'Importera nya serieböcker',
      loose: 'Gruppera lösa serieböcker',
      empty: 'Ta bort tomma mappar',
      regroup: 'Gruppera om serieböcker',
    },
    intro: {
      imports: 'Tittar på böckerna i importmappen och föreslår en plats för var och en.',
      loose:
        'Letar efter böcker som ligger bredvid bibliotekets mappar, eller med varje volym i en egen mapp (”Godzilla 01”, ”Godzilla 02”), och föreslår en mapp.',
      empty: 'Letar efter mappar som inte innehåller någon fil.',
      regroup:
        'Ger seriernas mappar en annan struktur. Hela mappar flyttas med allt som finns i dem; namnen behålls.',
    },
    nothingChanges: 'Inget ändras förrän du säger till.',
    importFolder: (dir) => `Importmapp: ${dir}`,
    look: 'Kontrollera',
    lookAgain: 'Kontrollera igen',
    lookCancelled: 'Avbrutet – inget har ändrats.',
    keptPlan: 'Planen gjordes innan sidan lästes in. Kontrollera igen för att få med nyare böcker.',
    step: {
      listing: 'Listar böckerna…',
      reading: 'Läser de nya böckerna…',
      comparing: 'Jämför med biblioteket…',
      planning: 'Väljer mapparna…',
      folders: 'Letar efter tomma mappar…',
      filing: 'Flyttar…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} av ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Förlopp',
    paused: 'Pausad',
    pause: 'Pausa',
    resume: 'Fortsätt',
    cancel: 'Avbryt',
    close: 'Stäng',
    nothing: {
      imports: 'Det finns inga böcker i importmappen.',
      loose: 'Alla böcker ligger i bibliotekets mappar.',
      empty: 'Det finns inga tomma mappar.',
      regroup: 'Alla seriemappar har redan den här strukturen.',
    },
    layoutLabel: 'Nya mappar',
    layout: {
      auto: 'Som i biblioteket',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Inga mappar',
    },
    proposed: (shape) =>
      `Biblioteket har inga mappar som visar någon struktur. Förslag: ${shape} – du kan välja en annan ovan.`,
    order: (branches) => `Struktur som hittades: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nya exemplar av böcker som redan finns',
    discard: {
      delete: 'Radera permanent',
      move: 'Flytta till dubblettmappen',
    },
    why: {
      new: 'Nya',
      copy: 'Finns redan i biblioteket',
      better: 'Bättre än exemplaret i biblioteket',
      askCopy: 'Finns kanske redan i biblioteket',
      askBranch: 'Var hör de hemma?',
      taken: 'En annan fil har redan det namnet där',
      noSeries: 'Namnet anger ingen serie',
      unreadable: 'Går inte att läsa',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'De tar det gamla exemplarets plats, och det flyttas till dubblettmappen.',
      askCopy: 'Inget händer med dem förrän du väljer något.',
      askBranch: 'Inget händer med dem förrän du väljer något.',
      taken: 'De ligger kvar där de är.',
      noSeries: 'Lägg dem i en mapp med seriens namn och kontrollera igen.',
      unreadable: 'De ligger kvar där de är.',
    },
    needsDuplicates:
      'Bara en server med en mapp för dubbletter (CC_DUPLICATES_MOVE_DIR) kan ersätta en bok.',
    allTo: 'Alla dessa',
    pages,
    sameAs: (path) => `samma som ${path}`,
    maybeSameAs: (path) => `liknar ${path}`,
    whatWith: (name) => `Vad som händer med ${name}`,
    stay: 'Låt den ligga kvar',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (ny mapp)' : ''}`,
    discardIt: { delete: 'Radera', move: 'Till dubbletterna' },
    replaceIt: 'Ersätt den gamla',
    showMore: (count) => `Visa ${n(count)} till`,
    more: (count) => `${n(count)} till kommer med vid nästa kontroll.`,
    unseen: (count) =>
      `Omslaget till ${books(count)} i biblioteket är inte känt: ett extra exemplar märks då bara på namnet. ”Skapa miniatyrer” hjälper.`,
    mountPoints:
      'Mappen för en disk som inte är ansluten just nu ser också tom ut: titta igenom listan efter en sådan.',
    folderCount: (count) => `Tomma, inklusive de tomma mapparna i dem: ${folders(count)}`,
    emptyToo: 'Tomma mappar tas också bort.',
    intoSeries: 'Till mappen för sin serie',
    merges: 'Mappar för samma serie',
    mergesHint: 'Deras böcker samlas i en mapp; en bok vars filnamn är upptaget där ligger kvar.',
    nearly: 'Kanske samma serie',
    seriesHint:
      'Välj böckerna i en serie och skriv dess namn: De flyttas till seriens mapp – den som finns eller en ny.',
    seriesName: 'Seriens namn',
    giveSeries: 'Tilldela',
    clearSeries: 'Ta bort tilldelningen',
    filterBooks: 'Filtrera böckerna',
    lastBooks: (count, when) => `Senaste körningen: ${books(count)}, ${when}.`,
    undoingBooks: 'Böckerna flyttas tillbaka dit där den senaste körningen hämtade dem.',
    regroupHint: (command: string) => `Böcker i samma serie samlas inte här. Det gör ”${command}”.`,
    areaLabel: 'Del av biblioteket',
    wholeCategory: 'Hela kategorin',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ny struktur',
    chooseShape: 'Välj',
    askShape: 'Välj den nya strukturen: sedan visas listan över mappar, innan något flyttas.',
    lastRun: (count, area, shape, when) =>
      `Senaste körningen: ${folders(count)}${area ? ` från ${area}` : ''} till ${shape}, ${when}.`,
    undo: 'Ångra…',
    undoing: 'Mapparna flyttas tillbaka dit där den senaste körningen hämtade dem.',
    notBack: 'Nej, låt vara',
    nothingBack: 'Inget från den senaste körningen går att ångra.',
    filterFolders: 'Filtrera mapparna',
    allFolders: 'Alla',
    moveFolder: (from, to) => `Flytta ${from} till ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – det ligger redan något där, så mappen blir kvar`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Ingen mapp är vald.' : `Flytta ${folders(count)} med ${books(bookCount)}`,
    regroupStays: 'Det som förblir som det är',
    there: (count) =>
      pick(count, { one: '# mapp ligger redan rätt', other: '# mappar ligger redan rätt' }),
    loose: (count) => pick(count, { one: '# lös bok', other: '# lösa böcker' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# annan mapp', other: '# andra mappar' })} med ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# seriemapp har flyttats.', other: '# seriemappar har flyttats.' }),
    emptyGone: (count) => `Borttagna tomma mappar: ${n(count)}.`,
    skippedFolders: (count) => `Ligger kvar: ${folders(count)}`,
    unknownFolder: 'En mapp',
    folderBecause: {
      already_exists: 'Det finns redan något med det namnet där.',
      not_found: 'Mappen är borta.',
      plan_expired: 'Mappen har ändrats sedan kontrollen.',
      other_drive: 'Den skulle hamna på en annan disk – mappar flyttas bara, de kopieras aldrig.',
      move_failed: 'Det gick inte att flytta mappen.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} sorteras in${
              newFolders
                ? ` (${pick(newFolders, { one: '# ny mapp', other: '# nya mappar' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} ersätts` : '',
        stay ? `${books(stay)} ligger kvar` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nytt exemplar raderas permanent från importmappen.',
        other: '# nya exemplar raderas permanent från importmappen.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nytt exemplar flyttas till dubblettmappen.',
        other: '# nya exemplar flyttas till dubblettmappen.',
      }),
    apply: {
      books: 'Genomför',
      regroup: 'Flytta mapparna',
      back: 'Flytta tillbaka dem',
      folders: (count) => `Ta bort ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: '# bok har sorterats in', other: '# böcker har sorterats in' }),
        replaced ? pick(replaced, { one: '# har ersatts', other: '# har ersatts' }) : '',
        discarded ? `${copies(discarded)} har kasserats` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Borttaget: ${folders(count)}.`,
    foldersLeft: (count) => `Inte längre tomma och därför kvar: ${folders(count)}.`,
    stopped: 'Avbrutet – resten har inte rörts.',
    coversLeft: (count) =>
      pick(count, {
        one: '# omslagsbild kunde inte följa med.',
        other: '# omslagsbilder kunde inte följa med.',
      }),
    skipped: (count) => `Ligger kvar: ${books(count)}`,
    unknownBook: 'En bok',
    skippedBecause: {
      already_exists: 'Det finns redan en fil med det namnet.',
      duplicate_changed:
        'Filen har ändrats sedan kontrollen eller är trots allt inget extra exemplar.',
      other_drive: 'Den ligger på en annan disk – filer flyttas bara, de kopieras aldrig.',
    },
    toolbar: (percent) => (percent === null ? 'Sorterar in…' : `Sorterar in ${percent} %`),
  },
  duplicates: {
    find: 'Hitta dubbletter…',
    findTitle: 'Hitta dubbletter',
    intro: (category) =>
      `Letar i ”${category}” efter böcker som finns dubbelt: samma fil, samma volym i en annan skanning, en annan fil eller ett annat format, eller samma namn.`,
    noCategory: 'Öppna först en kategori med böcker.',
    stages: 'Sök efter',
    stageIdentical: 'Identiska filer (alltid)',
    stageSimilar: 'Samma första sidor i en annan fil eller ett annat format',
    stageScan: 'Samma volym i en annan skanning – jämför alla sidor i troliga kandidater',
    stageName: 'Samma namn (Volym 01 / Volym 1) – ett förslag som du bekräftar',
    markSimilar:
      'Markera genast exemplar med samma sidor för borttagning (annars bara identiska filer – de andra bekräftar du grupp för grupp)',
    markScan:
      'Markera även en annan skanning av samma volym när minst 90 % av sidorna stämmer överens (bara under samma översta mapp, aldrig den med de större sidorna; svartvitt eller ett annat språk kan se likadant ut)',
    scope: 'Var sökningen görs',
    scopeAll: (count) => `Hela kategorin (${books(count)})`,
    scopePart: (name, count) => `Bara ”${name}” (${books(count)})`,
    threshold: 'Hur lika de första sidorna måste vara',
    thresholds: { strict: 'Mycket lika', normal: 'Normalt', loose: 'Ungefär' },
    rulesTitle: 'Vilket exemplar som blir kvar',
    rulesHint: 'Uppifrån och ned: den första regeln som skiljer exemplaren åt avgör.',
    rule: {
      complete: 'Inga sidor saknas',
      noCopyName: 'Ett namn utan ”copy”',
      nameStyle: 'Det skrivsätt du föredrar',
      format: 'Det format du föredrar',
      resolution: 'De större sidorna (från 15 %)',
      noExtras: 'Inga extra sidor i början eller slutet',
      pages: 'Fler sidor',
      shortestPath: 'Den kortare sökvägen',
      largerFile: 'Den större filen',
      newest: 'Det nyaste',
      oldest: 'Det äldsta',
      hasComicInfo: 'Med ComicInfo',
      sameBytes: 'Den första av identiska filer',
      preferred: 'Det i biblioteket',
    },
    nameStyle: 'Namnens skrivsätt',
    nameStyles: {
      underscores: 'Med understreck (Asterix_01)',
      spaces: 'Med mellanslag (Asterix 01)',
    },
    ruleUp: (name) => `Flytta upp ”${name}”`,
    ruleDown: (name) => `Flytta ned ”${name}”`,
    formatOrder: 'Format, det du föredrar först',
    formatUp: (name) => `Föredra ${name} mer`,
    start: 'Sök',
    again: 'Sök igen',
    pause: 'Pausa',
    resume: 'Fortsätt',
    cancel: 'Avbryt',
    close: 'Stäng',
    show: (count) => `Visa ${groups(count)}`,
    phase: {
      listing: 'Listar böckerna…',
      hashing: 'Jämför filer…',
      fingerprinting: 'Jämför de första sidorna…',
      scanning: 'Jämför alla sidor i kandidaterna…',
      grouping: 'Sorterar…',
    },
    starting: 'Startar…',
    progressLabel: 'Förlopp',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pausad',
    none: 'Inga dubbletter hittades.',
    found: (g, b) => `${groups(g)} med ${books(b)} hittades.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [`${books(left.hashing)} har inte kontrollerats för samma innehåll`]
          : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} har inte öppnats`] : []),
        ...(left.scanning === undefined ? ['andra skanningar har inte sökts'] : []),
        ...(left.scanning ? [`${books(left.scanning)} har inte jämförts sida för sida`] : []),
      ];
      return `Sökningen avbröts – resultatet är inte fullständigt${parts.length ? `: ${parts.join(', ')}` : ''}. Om du söker igen fortsätter den därifrån.`;
    },
    duration: (time) => `Tid ${time}`,
    times: (no, of, time, left) =>
      `Fas ${n(no)} av ${n(of)} · Tid ${time}${left === null ? '' : ` · ${left} kvar i den här fasen`}`,
    about: (minutes) => {
      if (minutes < 1) return 'mindre än en minut';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `ungefär ${m} min`
        : m === 0
          ? `ungefär ${h} tim`
          : `ungefär ${h} tim ${m} min`;
    },
    truncatedNote: 'Fler än 200 000 böcker – resten har inte undersökts.',
    notComparable: (count) =>
      `${books(count)} kunde inte jämföras utifrån sidorna (enfärgad titelsida).`,
    scanNotComparable: (count) =>
      `${books(count)} kunde inte jämföras sida för sida (färre än 5 sidor, för stor eller trasig).`,
    failedBooks: (count) => `${books(count)} kunde inte läsas.`,
    cachePartly:
      'Sökningen kunde inte komma ihåg allt den läste – nästa gång läses några böcker igen.',
    cacheNone: 'Sökningen kunde inte spara det den läste – nästa gång börjar den om från början.',
    toolbarDone: (g) => `Dubbletter: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dubbletter…'
        : `Dubbletter ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dubbletter · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} från ${groups(from)} tas bort (${bytes(size)})`,
    suggested: (count) => `${n(count)} avgör du`,
    groupPlan: (remove, open) =>
      `1 blir kvar, ${n(remove)} tas bort${open ? `, ${n(open)} avgör du` : ''}`,
    undecided: (count) => pick(count, { one: '# obestämd', other: '# obestämda' }),
    groupsLabel: 'Grupper',
    copiesLabel: (pos, count, kind) => `Grupp ${n(pos)} av ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'bestämd',
    groupUndecided: 'obestämd',
    groupNothing: 'inget att ta bort',
    groupShown: 'för kännedom',
    onlyShown: (count) => `${n(count)} för kännedom`,
    kind: {
      identical: 'identiska',
      scan: 'samma volym',
      similar: 'samma första sidor',
      contained: 'den ena i den andra',
      partial: 'delvis lika',
      name: 'samma namn',
    },
    state: {
      keep: 'Blir kvar',
      remove: 'Tas bort',
      suggested: 'Ett extra exemplar? – du avgör',
      same: 'Samma fil (annat namn)',
      open: 'Obestämt',
      shown: 'Inget extra exemplar – visas bara',
    },
    reason: (rule) => `skäl: ${lower(rule)}`,
    reasonManual: 'valt av dig',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `är ${container} inuti`,
    pages,
    perPage: (size) => `${bytes(size)} per sida`,
    brokenPages: (count) => `${pages(count)} går inte att läsa`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (median)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % av sidorna finns även i ${name === null ? 'exemplaret som blir kvar' : `”${name}”`}`,
    containedIn: (name) => `ingår i ”${name}”`,
    contains: (name) => `innehåller ”${name}”`,
    samePages: 'alla sidor är lika',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} bara här, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} saknas här, ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} skiljer sig ${AT[at]}`
            : `${pages(mine)} här, ${n(theirs)} där, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'och # skillnad till', other: 'och # skillnader till' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referensen' : `avviker med ${d} av 64`),
    links: (count) =>
      pick(count, { one: '# namn för den här filen', other: '# namn för den här filen' }),
    keepThis: 'Behåll det här',
    mark: 'Ta bort',
    unmark: 'Ta inte bort',
    read: 'Läs',
    applyRules: 'Tillämpa regler',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Rensa…' : `Rensa ${copies(count)} från ${groups(from)} (${bytes(size)})…`,
    more: 'Mer…',
    less: 'Mindre',
    advanced: 'Avancerat: vad som söks och vilket exemplar som blir kvar',
    script: 'Exportera skript…',
    rules: 'Regler…',
    help: 'Retur behåller ett exemplar, blanksteg markerar ett, Delete rensar de markerade.',
    webNote:
      'Retur behåller ett exemplar, blanksteg markerar ett. Servern har ingen mapp för dubbletter: exportera ett skript och kör det själv, eller ange en mapp (serverguiden, ”Rensa dubbletter”).',
    empty: 'Inga dubbletter kvar.',
    dedupeTitle: { trash: 'Rensa dubbletter', move: 'Flytta till dubblettmappen' },
    wayLegend: 'Vart',
    wayTrash: 'Till papperskorgen',
    wayMove: 'Till dubblettmappen',
    wayFolder: (path) => `Mapp: ${path}`,
    wayNoFolder: 'Ingen mapp har valts ännu.',
    wayFolderHint:
      'En tom mapp på samma disk. Sökvägen under kategorin behålls, inläsningar hoppar över mappen och du tömmer den själv.',
    chooseFolder: 'Välj mapp…',
    onlyCertain: (count) =>
      `${books(count)} är inte med: servern flyttar bara exemplar som är identiska byte för byte eller har samma sidor rakt igenom.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# omslagsbild bredvid kunde inte följa med.',
        other: '# omslagsbilder bredvid kunde inte följa med.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} från ${groups(g)} flyttas ${TO[way]} (${bytes(size)}), och omslagsbilder bredvid följer med. Varje exemplar kontrolleras en gång till precis innan – en fil som har ändrats sedan sökningen ligger kvar.`,
    dedupeKeep: 'blir kvar',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      `${groups(count)} utan beslut lämnas som ${pick(count, { one: 'den', other: 'de' })} är.`,
    dedupePartial:
      'Sökningen avbröts: bland böckerna som inte har undersökts kan det finnas ett bättre exemplar.',
    dedupeConfirm: (count, way) => `Flytta ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Inget flyttades ${TO[way]}.`
        : `${books(count)} flyttades ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Avbrutet – resten ligger kvar där det är.',
    dedupeSkipped: (count) => `${books(count)} ligger kvar:`,
    scriptTitle: 'Exportera ett rensningsskript',
    scriptIntro: (count, size) =>
      `Ett skalskript för ${copies(count)} (${bytes(size)}) som du själv läser och kör, där biblioteket ligger – Comic Commander kör det aldrig. Varje steg kontrollerar filerna igen.`,
    scriptAction: 'Vad skriptet gör',
    scriptMove: 'Flyttar exemplaren till en mapp',
    scriptDelete: 'Raderar exemplaren permanent',
    scriptTarget: 'Mapp för exemplaren',
    scriptTargetHint:
      'Tom eller redan använd för detta, med den sökväg som gäller där skriptet körs.',
    scriptReplace: 'Ersätt början på sökvägarna',
    scriptReplaceHint:
      'När biblioteket heter något annat där skriptet körs – i en container /comics, på värden /mnt/user/Comics.',
    scriptFrom: 'Början här',
    scriptTo: 'Början där',
    scriptPreview: 'Första stegen',
    scriptPreviewing: 'Skapar förhandsvisningen…',
    scriptMaking: 'Skapar skriptet…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# sökväg börjar annorlunda och lämnas som den är.',
        other: '# sökvägar börjar annorlunda och lämnas som de är.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} har utelämnats: namn med styrtecken kan inte stå i ett skript.`,
    scriptSave: 'Spara…',
    scriptDownload: 'Hämta',
    scriptStore: 'Spara på servern',
    scriptCopy: 'Kopiera',
    scriptSaved: (name) => `Sparat: ${name}. Kör det med: sh <fil>`,
    scriptStored: (path) =>
      `Sparat: ${path} – det är sökvägen i containern; på värden finns det i mappen som är kopplad till /config. Kör det där med: sh <fil>`,
    scriptCopied: 'Kopierat.',
    scriptNotCopied: 'Det gick inte att kopiera – använd filen i stället.',
  },
};

export default texts;
