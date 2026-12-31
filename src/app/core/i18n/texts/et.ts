import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('et');
const books = (count: number) => pick(count, { one: '# raamat', other: '# raamatut' });
const folders = (count: number) => pick(count, { one: '# kaust', other: '# kausta' });
const groups = (count: number) => pick(count, { one: '# rühm', other: '# rühma' });
/** „5 eksemplari 3 rühmast“. */
const fromGroups = (count: number) => pick(count, { one: '# rühmast', other: '# rühmast' });
const copies = (count: number) => pick(count, { one: '# eksemplar', other: '# eksemplari' });
const pages = (count: number) => pick(count, { one: '# lehekülg', other: '# lehekülge' });

const TO = { trash: 'prügikasti', move: 'duplikaadikausta' };
const AT = { start: 'alguses', middle: 'keskel', end: 'lõpus' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Näita Finderis';
    case 'explorer':
      return 'Näita Failiuurijas';
    default:
      return 'Näita failihalduris';
  }
}

function ago(ms: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'äsja';
  if (minutes < 60) return `${minutes} min tagasi`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} t tagasi` : dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategooria ${i + 1}`]),
    ),
    'app.palette': 'Käsupalett…',
    'app.manageCategories': 'Halda kategooriaid…',
    'app.importConfig': 'Impordi vana konfiguratsioon…',
    'app.generateThumbs': 'Loo pisipildid…',
    'app.findDuplicates': 'Otsi duplikaate…',
    'app.showDuplicates': 'Näita duplikaate',
    'app.importBooks': 'Impordi uued koomiksid…',
    'app.groupBooks': 'Rühmita üksikud koomiksid…',
    'app.regroupBooks': 'Rühmita koomiksid ümber…',
    'app.removeEmptyFolders': 'Eemalda tühjad kaustad…',
    'app.settings': 'Sätted…',
    'app.defaultApp': 'Määra koomiksite vaikerakenduseks…',
    'app.about': 'Teave Comic Commanderi kohta',
    'app.quit': 'Välju',
    'app.rescan': 'Skanni kategooria uuesti',
    'app.focusMenu': 'Menüüriba',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Vaade: kõik raamatud',
    'view.mode.series': 'Vaade: sarjad',
    'view.mode.folders': 'Vaade: kaustad',
    'view.look.grid': 'Välimus: ruudustik',
    'view.look.shelf': 'Välimus: riiul',
    'view.look.toggle': 'Vaheta ruudustik / riiul',
    'view.sizeUp': 'Suuremad kaaned',
    'view.sizeDown': 'Väiksemad kaaned',
    'view.sort.path': 'Järjestus: kaust ja nimi',
    'view.sort.name': 'Järjestus: failinimi',
    'view.sort.series': 'Järjestus: sari ja number',
    'view.sort.date': 'Järjestus: uuemad ees',
    'view.sort.size': 'Järjestus: suuremad ees',
    'view.toTop': 'Algusesse',
    'view.toBottom': 'Lõppu',
    'grid.left': 'Kursor vasakule',
    'grid.right': 'Kursor paremale',
    'grid.up': 'Kursor üles',
    'grid.down': 'Kursor alla',
    'grid.pageUp': 'Lehekülg üles',
    'grid.pageDown': 'Lehekülg alla',
    'grid.home': 'Esimene raamat',
    'grid.end': 'Viimane raamat',
    'grid.read': 'Loe',
    'grid.menu': 'Raamatu toimingud…',
    'grid.escape': 'Tühjenda filter',
    'grid.levelUp': 'Taseme võrra üles',
    'book.openExternal': 'Ava vaikerakenduses',
    'book.download': 'Laadi alla',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtreeri sarja järgi',
    'book.openFolder': 'Ava kaust',
    'book.copyPath': 'Kopeeri tee',
    'reader.next': 'Järgmine lehekülg',
    'reader.prev': 'Eelmine lehekülg',
    'reader.right': 'Lehekülg paremale',
    'reader.left': 'Lehekülg vasakule',
    'reader.first': 'Esimene lehekülg',
    'reader.last': 'Viimane lehekülg',
    'reader.rightEnd': 'Viimane lehekülg paremale',
    'reader.leftEnd': 'Viimane lehekülg vasakule',
    'reader.toggleMode': 'Üksik lehekülg / pidev',
    'reader.zoom.width': 'Mahuta laiusesse',
    'reader.zoom.height': 'Mahuta kõrgusesse',
    'reader.zoom.page': 'Mahuta kogu lehekülg',
    'reader.zoom.full': 'Täissuurus',
    'reader.zoom.next': 'Järgmine suumirežiim',
    'reader.zoom.prev': 'Eelmine suumirežiim',
    'reader.zoomIn': 'Suumi sisse',
    'reader.zoomOut': 'Suumi välja',
    'reader.toggleZoomSlider': 'Näita suumiliugurit',
    'reader.rotateLeft': 'Pööra vasakule',
    'reader.rotateRight': 'Pööra paremale',
    'reader.toggleToolbar': 'Näita alati tööriistariba',
    'reader.toggleRtl': 'Paremalt vasakule (manga)',
    'reader.fullscreen': 'Täisekraan',
    'reader.nextBook': 'Järgmine raamat',
    'reader.prevBook': 'Eelmine raamat',
    'reader.close': 'Tagasi kaante juurde',
  },
  errors: {
    not_found: 'Seda kausta pole olemas.',
    permission_denied: 'Juurdepääs keelatud.',
    not_a_directory: 'See ei ole kaust.',
    invalid_path: 'Sisestage täielik tee (või tee, mis algab märgiga ~).',
    no_home_directory: 'Teie kodukausta ei leitud.',
    io: 'Kausta ei saanud lugeda.',
    invalid_categories: 'Kategooriaid ei saanud salvestada – kontrollige sisestatud andmeid.',
    invalid_legacy_config: 'See fail ei ole vana Comic Commanderi konfiguratsioon.',
    unknown_category: 'Seda kategooriat enam pole.',
    archive_error: 'Raamat on kahjustatud või vormingus, mida ei saa lugeda.',
    archive_too_large: 'Raamat on turvaliseks lugemiseks liiga suur.',
    archive_encrypted: 'Raamat on krüptitud.',
    unsupported_format: 'Seda raamatuvormingut veel ei toetata.',
    unsupported_image: 'Pilti ei saa lugeda.',
    no_image: 'Raamatus pole ühtegi pilti.',
    timeout: 'Raamatu lugemine võttis liiga kaua aega.',
    busy: 'Praegu on liiga palju teha – proovige uuesti.',
    unknown_book: 'Raamatut pole enam loendis – skannige kategooria uuesti.',
    program_not_found: 'Failihaldurit ei saanud käivitada.',
    job_running: 'See töö juba käib.',
    invalid_menu: 'Menüüd ei saanud koostada.',
    outside_library: 'Kaust peab asuma serveri teegis.',
    invalid_settings: 'See fail ei sisalda Comic Commanderist eksporditud sätteid.',
    duplicate_changed:
      'Fail on pärast otsingut muutunud või ei olegi täpne koopia – see jäeti oma kohale.',
    trash_failed: 'Faili ei saanud prügikasti teisaldada.',
    already_exists: 'Duplikaadikaustas on juba samanimeline fail.',
    other_drive:
      'Duplikaadikaust on teisel kettal – faile ainult teisaldatakse, neid ei kopeerita kunagi.',
    read_only: 'Teek on kirjutuskaitstud: midagi ei saa teisaldada.',
    move_failed: 'Faili ei saanud teisaldada.',
    invalid_move_dir:
      'Sellesse kausta ei saa duplikaate panna. Valige tühi (või varem kasutatud) kaust, mis ei ole kategooria ega sisalda ühtegi kategooriat.',
    invalid_import_dir:
      'Serveri impordikausta ei saa kasutada: see peab olemas ja kirjutatav olema ning ei tohi sisaldada kategooriat.',
    plan_expired: 'See plaan enam ei kehti – kontrollige uuesti.',
    old_set_aside:
      'Vana raamat on duplikaadikaustas: uut ei saanud selle asemele panna ja vana ei saanud tagasi teisaldada.',
    moved_partly:
      'Teisaldada sai ainult osa kaustast: ülejäänu on endiselt vanas kohas. Vaadake mõlemad kohad üle.',
    exports_full: 'Serveri skriptikaust on täis – eemaldage sealt vanu skripte.',
    export_too_large: 'Skript tuleks liiga suur. Korrastage enne osa eksemplaridest.',
    invalid_export: 'Sisestage täielikud teed, näiteks /mnt/user/Comics.',
    backend_unavailable: 'Taustateenus ei vasta.',
    unknown: 'Midagi läks valesti.',
  },
  settings: {
    title: 'Sätted',
    search: 'Otsi sätetest',
    searchPlaceholder: 'Otsi…',
    sectionsLabel: 'Jaotised',
    sections: {
      general: 'Üldine',
      grid: 'Kaaned',
      reader: 'Lugeja',
      thumbs: 'Pisipildid',
      storage: 'Vahemälu',
      file: 'Eksport ja import',
    },
    results: (count) => pick(count, { one: 'Leiti # säte', other: 'Leiti # sätet' }),
    noResults: 'Ükski säte ei vasta otsingule.',
    labels: {
      'general.language': 'Keel',
      'appearance.theme': 'Värviteema',
      'grid.titles': 'Näita iga kaane all failinime',
      'grid.look': 'Uue kategooria välimus',
      'grid.size': 'Kaante suurus uues kategoorias',
      'reader.mode': 'Leheküljed',
      'reader.zoom': 'Suum',
      'reader.rtl': 'Loe paremalt vasakule (manga)',
      'reader.preload': 'Ette laaditavad leheküljed',
      'reader.zoomSlider': 'Näita suumiliugurit',
      'reader.toolbarPinned': 'Näita alati tööriistariba',
      'thumbs.auto': 'Loo puuduvad kaaned pärast iga skannimist',
      'thumbs.threads': 'Lõimed pisipiltide loomisel',
      'covers.readSidecars': 'Kasuta raamatute kõrval olevaid pisipilte',
      'covers.writeSidecars': 'Salvesta uued kaaned raamatute kõrvale',
      'covers.cacheLimitMb': 'Kaante vahemälu, kuni (MB)',
      'reader.cacheLimitMb': 'Lahtipakitud leheküljed, kuni (MB)',
    },
    hints: {
      'general.language': 'Muutub kohe, ilma taaskäivitamata.',
      'appearance.theme':
        'Tume on vana Comic Commanderi teema; Paber ja Tint on loodud koomiksite jaoks.',
      'grid.titles': '',
      'grid.look': 'Varem avatud kategooria säilitab oma välimuse.',
      'grid.size': 'Varem avatud kategooria säilitab oma suuruse.',
      'reader.mode': 'Üks lehekülg korraga või kõik leheküljed üksteise all.',
      'reader.zoom':
        'Mille järgi lugeja lehekülje mahutab. Lugeja jätab seal tehtud valiku meelde.',
      'reader.rtl': 'Raamatuid, mille ComicInfo nii ütleb, loetakse niikuinii paremalt vasakule.',
      'reader.preload':
        'Mida rohkem lehekülgi, seda kiirem on lehitseda ja seda rohkem kulub mälu.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Töötab vaikselt taustal. Väljalülitatuna säästab akut ja laseb unerežiimis NASil magada.',
      'thumbs.threads':
        '0 valib sellele arvutile sobiva arvu (kuni 4). Suurem arv loob korraga sama palju kaasi; see vajab rohkem mälu ja võib üksikul kõvakettal aeglasem olla.',
      'covers.readSidecars':
        'Failid nagu „Band.jpg“ või „Band_xl.jpg“, mille vana Comic Commander on sinna jätnud.',
      'covers.writeSidecars':
        'Vaikimisi väljas: Comic Commander ei kirjuta teie koomiksikaustadesse midagi. Kui see on sees, salvestatakse iga uus kaas ka raamatu kõrvale („Band.cbz.jpg“) – olemasolevaid faile ei asendata kunagi.',
      'covers.cacheLimitMb': 'Kui vahemälu saab täis, eemaldatakse kõigepealt vanimad kaaned.',
      'reader.cacheLimitMb':
        '7z-raamatute ja ühtse plokina pakitud (solid) RAR-raamatute leheküljed pakitakse lugemiseks üks kord lahti.',
    },
    options: {
      'general.language': { system: 'Nagu süsteemis' },
      'appearance.theme': {
        dark: 'Tume',
        light: 'Hele',
        system: 'Nagu süsteemis',
        paper: 'Paber',
        ink: 'Tint',
      },
      'grid.look': { grid: 'Ruudustik', shelf: 'Riiul' },
      'grid.size': {
        category: 'Kategooria vaikesuurus',
        smallest: 'Väikseim',
        largest: 'Suurim',
      },
      'reader.mode': { single: 'Üksik lehekülg', continuous: 'Pidev' },
      'reader.zoom': {
        width: 'Mahuta laiusesse',
        height: 'Mahuta kõrgusesse',
        page: 'Mahuta kogu lehekülg',
        full: 'Täissuurus',
        custom: 'Kohandatud suum',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'muudetud',
    resetSection: 'Lähtesta see jaotis',
    resetAll: 'Lähtesta kõik sätted',
    resetAllQuestion: 'Kas taastada kõigi sätete vaikeväärtused?',
    reset: 'Lähtesta',
    cancel: 'Tühista',
    close: 'Sulge',
    usageTitle: 'Kasutusel',
    usageLoading: 'Mõõtmine…',
    coverUsage: (files, size) =>
      `Kaaned: ${pick(files, { one: '# fail', other: '# faili' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Lahtipakitud leheküljed: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Tühjenda kaante vahemälu',
    clearPages: 'Kustuta lahtipakitud leheküljed',
    cleared: 'Vahemälu on tühjendatud.',
    clearFailed: 'Vahemälu ei saanud tühjendada.',
    clearWhileJob: 'Praegu mitte – pisipiltide loomine käib.',
    defaultAppTitle: 'Koomiksite vaikerakendus',
    defaultAppIntroDirect:
      'Avage koomiksifailid (.cbz, .cbr, .cb7, .cbt) topeltklõpsuga otse Comic Commanderis.',
    defaultAppIntroWindows:
      'Registreerige Comic Commander koomiksifailide (.cbz, .cbr, .cb7, .cbt) jaoks. Kui Windows kasutab mõne vormingu jaoks juba teist rakendust, avanevad Windowsi sätted, et saaksite valiku kinnitada.',
    defaultAppUnavailable:
      'Vaikerakendust saab määrata ainult installitud rakenduses (mitte kohalikus arendusversioonis).',
    defaultAppFormatsLabel: 'Koomiksivormingud',
    defaultAppLoading: 'Praeguse vaikerakenduse kontrollimine…',
    defaultAppLoadFailed: 'Praegust vaikerakendust ei saanud kontrollida.',
    defaultAppIsDefault: 'Vaikerakendus',
    defaultAppOther: (app) => `Praegu: ${app}`,
    defaultAppNotDefault: 'Määramata',
    defaultAppUnknown: 'Teadmata',
    defaultAppAllSet: 'Comic Commander on kõigi koomiksivormingute vaikerakendus.',
    defaultAppApplyAll: 'Määra kõigile koomiksivormingutele',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Määra # valitud vormingule', other: 'Määra # valitud vormingule' }),
    defaultAppOpenSettings: 'Määra Windowsi sätetes…',
    defaultAppSelectAll: 'Vali kõik',
    defaultAppRefresh: 'Kontrolli uuesti',
    defaultAppApplied: 'Comic Commander on nüüd valitud koomiksivormingute vaikerakendus.',
    defaultAppOpenedSettings:
      'Registreeritud. Kinnitage koomiksivormingud Windowsi sätetes – olek uueneb, kui tagasi tulete.',
    defaultAppCancelled: 'Tühistatud – vaikerakendust ei muudetud.',
    defaultAppPartial: (failed) => `Mõnda vormingut ei saanud muuta (${failed}).`,
    defaultAppFailed: (reason) => `Vaikerakendust ei saanud määrata: ${reason}`,
    fileIntro:
      'Kõik sätted ühes failis – alleshoidmiseks või teise arvutisse viimiseks. Kategooriad ja lugemiskohad ei ole kaasas.',
    fileIntroWeb:
      'Kõik sätted ühes failis. Brauseris kuuluvad keel, värvid ja lugeja sellele seadmele, vahemälu piirangud aga serverile.',
    export: 'Ekspordi…',
    import: 'Impordi…',
    exported: (name) => `Salvestatud nimega ${name}.`,
    imported: (count) => pick(count, { one: '# säte võeti üle.', other: '# sätet võeti üle.' }),
    importReplaces: 'Import asendab praegused sätted.',
    chooseFile: 'Sätete fail',
    warning: {
      broken: (file) =>
        `Sätete fail oli vigane ja pandi kõrvale${file ? ` (${file})` : ''}. Kasutusel on vaikeväärtused.`,
      unreadable: 'Sätteid ei saanud lugeda. Muudatusi ei salvestata.',
      newer_version: 'Sätted pärinevad uuemast versioonist. Muudatusi ei salvestata.',
      invalid_value: (key) => `Sobimatu väärtus jäeti kõrvale (${key}).`,
      unknown_dropped: 'Tundmatu säte jäeti kõrvale.',
      not_imported:
        'Sätet „Salvesta uued kaaned raamatute kõrvale“ ei võeta kunagi failist – soovi korral lülitage see siin sisse.',
      other: 'Sätetega tekkis probleem.',
    },
    saveFailed: (reason) => `Sätteid ei saanud salvestada: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategooria',
    noCategory: 'Kategooria puudub',
    manage: 'Halda kategooriaid…',
    importOld: 'Impordi vana konfiguratsioon…',
    rescan: 'Skanni uuesti',
    cancel: 'Katkesta',
    listLabel: 'Koomiksid',
    books,
    updated: (ms, now) => `uuendatud ${ago(ms, now)}`,
    refreshing: 'värskendamine…',
    stopInfo: 'Peata ComicInfo lugemine (jätkub järgmisel skannimisel)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Raamatutest loetakse sarja, numbrit ja autoreid (ComicInfo.xml) – ' +
      (left === null ? 'järelejäänud aeg pole veel teada' : `jäänud ${left}`),
    scanning: (count, dirs) =>
      `Skannimine… ${books(count)} ${pick(dirs, { one: '# kaustas', other: '# kaustas' })}`,
    cancelled: (count) => `Skannimine katkestati – seni leiti ${books(count)}`,
    unreachable: (ms) => `Kaust pole kättesaadav – andmed on seisuga ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# lingitud kaust jäeti vahele',
        other: '# lingitud kausta jäeti vahele',
      }),
    unreadableDirs: (count) =>
      pick(count, { one: '# kausta ei saa lugeda', other: '# kausta ei saa lugeda' }),
    truncated: 'Liiga palju raamatuid – loend lõpeb 500 000 raamatuga.',
    noBooks: (exts) => `Selles kaustas pole raamatuid tüübiga ${exts.join(' ')}.`,
    firstStartTitle: 'Kategooriaid veel pole',
    firstStartText:
      'Kategooria on koomiksitega kaust; see skannitakse koos kõigi alamkaustadega. Võite lisada mitu kategooriat.',
    createCategory: 'Loo kategooria…',
    useComics: (dir) => `Kasuta kausta ${dir}`,
    editCategory: 'Muuda kategooriat…',
    configBroken: 'Kategooriate fail oli vigane ja pandi kõrvale.',
    serverRestarted: 'Server taaskäivitati – siin nähtavad kaaned ja leheküljed on aegunud.',
    reload: 'Laadi uuesti',
    settingsProblem: 'Sätetega on probleem.',
    openSettings: 'Ava sätted…',
  },
  grid: {
    gridLabel: 'Koomiksid',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+peab  -ei tohi  "sõnad järjest")',
    filterHint:
      'Sõnad: vähemalt üks neist. +sõna peab esinema, -sõna ei tohi esineda. "sõnad järjest" (või \'…\'): täpselt üksteise järel.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Tühjenda filter',
    thumbSize: 'Kaante suurus',
    sort: 'Järjestus',
    sortModes: {
      path: 'Kaust ja nimi',
      name: 'Failinimi',
      series: 'Sari ja number',
      date: 'Uuemad ees',
      size: 'Suuremad ees',
    },
    views: { flat: 'Kõik raamatud', series: 'Sarjad', folders: 'Kaustad' },
    viewLabel: 'Vaade',
    looks: { grid: 'Ruudustik', shelf: 'Riiul' },
    lookLabel: 'Välimus',
    topOf: { flat: '', series: 'Kõik sarjad', folders: 'Kõik kaustad' },
    levelNav: 'Tase',
    groupLabel: (kind, name, count, total, read) =>
      `${kind === 'series' ? 'Sari' : 'Kaust'} ${name}, ${
        count === total ? '' : `${n(count)} / `
      }${kind === 'series' ? pick(total, { one: '# köide', other: '# köidet' }) : books(total)}${
        read ? `, ${n(read)} loetud` : ''
      }`,
    groupMenu: (name) => `Toimingud: ${name}`,
    openGroup: 'Ava',
    readGroup: 'Loe esimest lugemata raamatut',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nimi', folder: 'kaust' },
    toTop: 'Algusesse',
    toBottom: 'Lõppu',
    noMatch: 'Ükski raamat ei vasta filtrile.',
    focused: (name, pos, count) => `${name}, ${n(pos)} / ${n(count)}`,
    bookMenu: (name) => `Toimingud: ${name}`,
    read: 'Loe',
    openExternal: 'Ava vaikerakenduses',
    download: 'Laadi alla',
    reveal: reveal(),
    filterSeries: 'Filtreeri sarja järgi',
    openFolder: 'Ava kaust',
    copyPath: 'Kopeeri tee',
    copied: 'Tee on kopeeritud.',
    notCopied: 'Teed ei saanud kopeerida – brauser lubab seda ainult HTTPS-i kaudu.',
  },
  reader: {
    back: 'Tagasi kaante juurde',
    backKey: 'Esc',
    page: (page, count) => `Lehekülg ${page} / ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Mine leheküljele',
    loading: 'Raamatu avamine…',
    unpacking: 'Lahtipakkimine…',
    modeSingle: 'Üksik lehekülg (S)',
    modeContinuous: 'Pidev (S)',
    zoom: 'Suum',
    zoomMode: 'Suumirežiim',
    fitWidth: 'Mahuta laiusesse',
    fitHeight: 'Mahuta kõrgusesse',
    fitPage: 'Mahuta kogu lehekülg',
    fullSize: 'Täissuurus',
    fullSizeIcon: '1:1',
    custom: 'Kohandatud suum',
    zoomSlider: 'Näita suumiliugurit',
    percent: (p) => `${p}%`,
    rotateLeft: 'Pööra vasakule',
    rotateRight: 'Pööra paremale',
    toolbarPinned: 'Näita alati tööriistariba',
    zoomIs: (label) => `Suum: ${label}`,
    rotated: (deg) => `Pööratud ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Paremalt vasakule (M)',
    mangaFromInfo: 'Paremalt vasakule – nii on raamatus kirjas (ComicInfo) (M)',
    fullscreen: 'Täisekraan (F11)',
    nextBook: 'Järgmine raamat (])',
    prevBook: 'Eelmine raamat ([)',
    pageFailed: 'Seda lehekülge ei saa näidata.',
    retry: 'Proovi uuesti',
    bookFailed: 'Seda raamatut ei saa lugeda.',
    openExternal: 'Ava vaikerakenduses',
    download: 'Laadi alla',
    readerLabel: (name) => `Lugeja: ${name}`,
    firstOfList: 'See on loendi esimene raamat.',
    lastOfList: 'See on loendi viimane raamat.',
  },
  menus: {
    menuBar: 'Menüü',
    file: 'Fail',
    view: 'Vaade',
    category: 'Kategooria',
    read: 'Loe',
    help: 'Abi',
    order: 'Järjestus',
    zoom: 'Suum',
    paletteTitle: 'Käsupalett',
    palettePlaceholder: 'Tippige käsk…',
    paletteEmpty: 'Ükski käsk ei vasta otsingule.',
    aboutTitle: 'Teave Comic Commanderi kohta',
    aboutText:
      'Koomiksibrauser CBZ-, CBR-, CB7-, CBT- ja PDF-failidele – kaaned ruudustikus, lugeja sisse ehitatud.',
    version: 'Versioon',
    platform: 'Platvorm',
    license: 'Litsents',
    licenseText: 'MIT',
    components: 'Komponendid',
    componentsText:
      'Avatud lähtekoodiga komponendid ja nende litsentsid: THIRD-PARTY-NOTICES.txt (rakendusega kaasas)',
    source: 'Lähtekood',
    close: 'Sulge',
  },
  categories: {
    manageTitle: 'Halda kategooriaid',
    listLabel: 'Kategooriad',
    untitled: '(uus kategooria)',
    add: 'Lisa',
    remove: 'Eemalda',
    moveUp: 'Nihuta üles',
    moveDown: 'Nihuta alla',
    importOld: 'Impordi vana konfiguratsioon…',
    title: 'Pealkiri',
    titlePlaceholder: 'Kui tühi, siis kausta nimi',
    folder: 'Kaust',
    folderPlaceholder: '/tee/koomiksiteni või ~/Comics',
    folderPlaceholderWeb: 'Serveris olev kaust, nt /comics',
    choose: 'Vali…',
    extensions: 'Failitüübid',
    icon: 'Ikoon',
    sizes: 'Pisipiltide suurused',
    width: 'Laius',
    height: 'Kõrgus',
    suffix: 'Failinime lõpp',
    suffixHint:
      'Raamatute kõrval olevate vanade pisipildifailide nime lõpp, nt „_xl“ faili „Band_xl.jpg“ puhul.',
    defaultSize: 'Vaikimisi',
    addSize: 'Lisa suurus',
    removeSize: 'Eemalda suurus',
    initialFilter: 'Algfilter',
    initialFilterHint: 'Kasutatakse kategooria esmakordsel avamisel.',
    empty:
      'Kategooriaid veel pole. Lisage kategooria või importige vana Comic Commanderi konfiguratsioon.',
    save: 'Salvesta',
    cancel: 'Tühista',
    discardQuestion: 'Kas loobuda muudatustest?',
    discard: 'Loobu',
    keepEditing: 'Jätka muutmist',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Valige kaust.';
        case 'no_extension':
          return 'Valige vähemalt üks failitüüp.';
        case 'no_size':
          return 'Vaja on vähemalt üht pisipiltide suurust.';
        case 'too_many_sizes':
          return 'Pisipiltidel võib olla kuni viis suurust.';
        case 'size_out_of_range':
          return 'Suurused peavad olema täisarvud vahemikus 32–2000 px.';
        case 'bad_suffix':
          return 'Nime lõpp ei tohi sisaldada märke / \\ : ja võib olla kuni 20 märki pikk.';
      }
    },
    importTitle: 'Impordi vana konfiguratsioon',
    importIntro: (file) => `Kategooriad failis ${file}:`,
    importNone: 'Failis pole ühtegi kasutatavat kategooriat.',
    importColTitle: 'Pealkiri',
    importColFolder: 'Kaust',
    importColTypes: 'Failitüübid',
    importColSizes: 'Suurused',
    importColNotes: 'Märkused',
    importSkipped: 'Ei imporditud:',
    importAdd: 'Lisa valitud',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Kausta ei leitud (imporditi siiski).';
        case 'unsupported_extension':
          return `Failitüüpi ${note.detail ?? ''} ei toetata.`;
        case 'duplicate':
          return 'On juba olemas.';
        case 'invalid_dims':
          return `Suurus ${note.detail ?? ''} pole vahemikus 32–2000 px.`;
        case 'invalid_dir':
          return 'Kausta tee ei ole täielik.';
        case 'no_extension':
          return 'Ühtegi toetatud failitüüpi pole.';
        case 'too_many':
          return '50 kategooria piir on täis.';
      }
    },
  },
  folders: {
    label: 'Serveri kaustad',
    roots: 'Teek',
    listLabel: (path) => `Kaustad asukohas ${path}`,
    up: 'Kausta võrra üles',
    open: 'Ava',
    use: 'Kasuta seda kausta',
    close: 'Sulge',
    loading: 'Laadimine…',
    empty: 'Siin pole kaustu.',
    truncated: 'Näidatakse ainult esimest 2000 kausta.',
  },
  jobs: {
    thumbsTitle: 'Loo pisipildid',
    thumbsIntro:
      'Loob puuduvad kaaned kõigis suurustes, et ruudustikku saaks ootamata kerida. Rakendust saab samal ajal kasutada ja selle akna võib sulgeda.',
    scope: 'Kategooriad',
    allCategories: 'Kõik kategooriad',
    start: 'Alusta',
    pause: 'Peata',
    resume: 'Jätka',
    cancel: 'Katkesta',
    close: 'Sulge',
    again: 'Käivita uuesti',
    counting: (found, existing) =>
      `Loendamine… ${n(found)} on puudu, ${n(existing)} on juba olemas`,
    progressLabel: 'Edenemine',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Loodud',
    skipped: 'Pilti pole',
    errors: 'Vead',
    elapsed: 'Kulunud',
    remaining: 'Jäänud',
    current: 'Praegu',
    paused: 'Peatatud',
    doneMessage: (generated) =>
      pick(generated, { one: 'Loodi # pisipilt.', other: 'Loodi # pisipilti.' }),
    cancelledMessage: (generated) => `Katkestatud – seni loodud ${n(generated)}.`,
    nothingToDo: 'Kõik kaaned on juba olemas.',
    errorListTitle: (count) => `Ebaõnnestunud raamatud (${n(count)})`,
    toolbar: (percent) => `Pisipildid ${percent}%`,
    toolbarCounting: 'Pisipildid: loendamine…',
    menuItem: 'Loo pisipildid…',
  },
  filing: {
    title: {
      imports: 'Impordi uued koomiksid',
      loose: 'Rühmita üksikud koomiksid',
      empty: 'Eemalda tühjad kaustad',
      regroup: 'Rühmita koomiksid ümber',
    },
    intro: {
      imports: 'Vaatab impordikausta raamatud läbi ja pakub igaühele koha.',
      loose:
        'Otsib raamatuid, mis on teegi kaustade kõrval lahtiselt või mille iga köide on omaette kaustas („Godzilla 01“, „Godzilla 02“), ja pakub neile kausta.',
      empty: 'Otsib kaustu, milles pole ühtegi faili.',
      regroup:
        'Paigutab sarjade kaustad uude struktuuri. Kaustad teisaldatakse tervikuna koos kogu sisuga ja nende nimed jäävad samaks.',
    },
    nothingChanges: 'Midagi ei muutu enne, kui annate loa.',
    importFolder: (dir) => `Impordikaust: ${dir}`,
    look: 'Kontrolli',
    lookAgain: 'Kontrolli uuesti',
    lookCancelled: 'Katkestatud – midagi ei muudetud.',
    keptPlan:
      'See plaan tehti enne lehe laadimist. Uuemate raamatute kaasamiseks kontrollige uuesti.',
    step: {
      listing: 'Raamatute loetlemine…',
      reading: 'Uute raamatute lugemine…',
      comparing: 'Teegiga võrdlemine…',
      planning: 'Kaustade valimine…',
      folders: 'Tühjade kaustade otsimine…',
      filing: 'Teisaldamine…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} / ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Edenemine',
    paused: 'Peatatud',
    pause: 'Peata',
    resume: 'Jätka',
    cancel: 'Katkesta',
    close: 'Sulge',
    nothing: {
      imports: 'Impordikaustas pole raamatuid.',
      loose: 'Kõik raamatud on teegi kaustades.',
      empty: 'Tühje kaustu pole.',
      regroup: 'Kõik sarjakaustad on juba selles struktuuris.',
    },
    layoutLabel: 'Uued kaustad',
    layout: {
      auto: 'Nagu teegis',
      letters2: 'a/ab/Sari',
      letters1: 'a/Sari',
      series: 'Sari',
      flat: 'Ilma kaustadeta',
    },
    proposed: (shape) =>
      `Teegis pole kaustu, millest struktuuri järeldada. Ettepanek: ${shape} – ülal saate valida teise.`,
    order: (branches) => `Tuvastatud struktuur: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Juba olemas olevate raamatute uued eksemplarid',
    discard: {
      delete: 'Kustuta jäädavalt',
      move: 'Teisalda duplikaadikausta',
    },
    why: {
      new: 'Uued',
      copy: 'Juba teegis',
      better: 'Parem kui teegis olev',
      askCopy: 'Võib-olla juba teegis',
      askBranch: 'Kuhu need kuuluvad?',
      taken: 'Teisel failil on seal juba see nimi',
      noSeries: 'Sari ei selgu nimest',
      unreadable: 'Ei saa lugeda',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Need tulevad vana asemele ja vana läheb duplikaadikausta.',
      askCopy: 'Nendega ei tehta midagi, kui te midagi ei vali.',
      askBranch: 'Nendega ei tehta midagi, kui te midagi ei vali.',
      taken: 'Need jäävad oma kohale.',
      noSeries: 'Pange need sarja nimega kausta ja kontrollige uuesti.',
      unreadable: 'Need jäävad oma kohale.',
    },
    needsDuplicates:
      'Raamatu saab asendada ainult server, millel on duplikaadikaust (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Kõik need',
    pages,
    sameAs: (path) => `sama mis ${path}`,
    maybeSameAs: (path) => `sarnane failiga ${path}`,
    whatWith: (name) => `Mida teha: ${name}`,
    stay: 'Jäta oma kohale',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (uus kaust)' : ''}`,
    discardIt: { delete: 'Kustuta', move: 'Duplikaatide hulka' },
    replaceIt: 'Asenda vana',
    showMore: (count) => `Näita veel ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Veel # lisandub järgmisel kontrollimisel.',
        other: 'Veel # lisandub järgmisel kontrollimisel.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: '# teegis oleva raamatu kaas pole teada',
        other: '# teegis oleva raamatu kaaned pole teada',
      })}: teist eksemplari märgatakse siis ainult nime järgi. Abiks on „Loo pisipildid“.`,
    mountPoints:
      'Tühjana paistab ka sellise ketta kaust, mis pole praegu ühendatud: kontrollige, ega loendis mõnda sellist pole.',
    folderCount: (count) => `Tühjad, koos neis olevate tühjade kaustadega: ${folders(count)}`,
    emptyToo: 'Eemaldatakse ka tühjad kaustad.',
    intoSeries: 'Oma sarja kausta',
    merges: 'Sama sarja kaustad',
    mergesHint:
      'Nende raamatud lähevad ühte kausta; raamat, mille failinimi on seal juba olemas, jääb paigale.',
    nearly: 'Võib-olla sama sari',
    seriesHint:
      'Vali ühe sarja raamatud ja sisesta sarja nimi: need lähevad sarja kausta – olemasolevasse või uude.',
    seriesName: 'Sarja nimi',
    giveSeries: 'Määra',
    clearSeries: 'Tühista määramine',
    filterBooks: 'Filtreeri raamatuid',
    lastBooks: (count, when) => `Viimane kord: ${books(count)}, ${when}.`,
    undoingBooks: 'Raamatud lähevad tagasi sinna, kust need viimasel korral võeti.',
    regroupHint: (command: string) =>
      `Sama sarja raamatuid siin kokku ei panda. Seda teeb „${command}“.`,
    areaLabel: 'Teegi osa',
    wholeCategory: 'Kogu kategooria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Uus struktuur',
    chooseShape: 'Valige',
    askShape:
      'Valige uus struktuur: kõigepealt näete kaustade loendit, alles siis teisaldatakse midagi.',
    lastRun: (count, area, shape, when) =>
      `Viimane kord: ${folders(count)}${area ? `, ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Võta tagasi…',
    undoing: 'Kaustad lähevad tagasi sinna, kust need viimasel korral võeti.',
    notBack: 'Ära võta tagasi',
    nothingBack: 'Viimasest korrast ei saa midagi tagasi võtta.',
    filterFolders: 'Filtreeri kaustu',
    allFolders: 'Kõik',
    moveFolder: (from, to) => `Teisalda ${from} asukohta ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – seal on juba midagi, seega jääb kaust oma kohale`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Ühtegi kausta pole valitud.'
        : `${pick(count, {
            one: 'Teisaldatakse # kaust, milles on',
            other: 'Teisaldatakse # kausta, milles on',
          })} ${books(bookCount)}`,
    regroupStays: 'Samaks jääb',
    there: (count) =>
      pick(count, {
        one: '# kaust on juba õiges kohas',
        other: '# kausta on juba õiges kohas',
      }),
    loose: (count) => pick(count, { one: '# üksik raamat', other: '# üksikut raamatut' }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# muu kaust, milles on',
        other: '# muud kausta, milles on',
      })} ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: 'Teisaldati # sarjakaust.', other: 'Teisaldati # sarjakausta.' }),
    emptyGone: (count) => `Eemaldatud tühje kaustu: ${n(count)}.`,
    skippedFolders: (count) => `Jäi oma kohale: ${folders(count)}`,
    unknownFolder: 'Kaust',
    folderBecause: {
      already_exists: 'Seal on juba midagi sama nimega.',
      not_found: 'Kausta pole enam.',
      plan_expired: 'Kaust on pärast kontrollimist muutunud.',
      other_drive:
        'Sihtkoht on teisel kettal – kaustu ainult teisaldatakse, neid ei kopeerita kunagi.',
      move_failed: 'Kausta ei saanud teisaldada.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${pick(file, {
              one: '# raamat paigutatakse kausta',
              other: '# raamatut paigutatakse kaustadesse',
            })}${
              newFolders
                ? ` (${pick(newFolders, { one: '# uus kaust', other: '# uut kausta' })})`
                : ''
            }`
          : '',
        replace
          ? pick(replace, { one: '# raamat asendatakse', other: '# raamatut asendatakse' })
          : '',
        stay
          ? pick(stay, { one: '# raamat jääb oma kohale', other: '# raamatut jääb oma kohale' })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# uus eksemplar kustutatakse impordikaustast jäädavalt.',
        other: '# uut eksemplari kustutatakse impordikaustast jäädavalt.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# uus eksemplar teisaldatakse duplikaadikausta.',
        other: '# uut eksemplari teisaldatakse duplikaadikausta.',
      }),
    apply: {
      books: 'Vii läbi',
      regroup: 'Teisalda kaustad',
      back: 'Teisalda need tagasi',
      folders: (count) => `Eemalda ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# raamat paigutatud kausta',
          other: '# raamatut paigutatud kaustadesse',
        }),
        replaced ? `${n(replaced)} asendatud` : '',
        discarded
          ? pick(discarded, { one: '# eksemplar kõrvaldatud', other: '# eksemplari kõrvaldatud' })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Eemaldatud: ${folders(count)}.`,
    foldersLeft: (count) => `Pole enam tühjad ja jäävad seega alles: ${folders(count)}.`,
    stopped: 'Katkestatud – ülejäänut ei puudutatud.',
    coversLeft: (count) =>
      pick(count, {
        one: '# kaanepilti ei saanud kaasa teisaldada.',
        other: '# kaanepilti ei saanud kaasa teisaldada.',
      }),
    skipped: (count) => `Jäi oma kohale: ${books(count)}`,
    unknownBook: 'Raamat',
    skippedBecause: {
      already_exists: 'Sama nimega fail on juba olemas.',
      duplicate_changed:
        'Fail on pärast kontrollimist muutunud või ei olegi sama raamatu eksemplar.',
      other_drive: 'See on teisel kettal – faile ainult teisaldatakse, neid ei kopeerita kunagi.',
    },
    toolbar: (percent) =>
      percent === null ? 'Raamatute paigutamine…' : `Raamatute paigutamine ${percent}%`,
  },
  duplicates: {
    find: 'Otsi duplikaate…',
    findTitle: 'Otsi duplikaate',
    intro: (category) =>
      `Otsib kategooriast „${category}“ raamatuid, mis on seal topelt: sama fail, sama köide teise skannina, teises failis või vormingus, või sama nimi.`,
    noCategory: 'Avage kõigepealt raamatutega kategooria.',
    stages: 'Mida otsida',
    stageIdentical: 'Identsed failid (alati)',
    stageSimilar: 'Samad esimesed leheküljed teises failis või vormingus',
    stageScan: 'Sama köide teise skannina – võrdleb võimalike vastete kõiki lehekülgi',
    stageName: 'Sama nimi (Band 01 / Band 1) – ettepanek, mille teie kinnitate',
    markSimilar:
      'Märgi samade lehekülgedega eksemplarid kohe eemaldamiseks (muidu ainult identsed failid – ülejäänud kinnitate rühmade kaupa)',
    markScan:
      'Märgi ka sama köite teine skann, kui vähemalt 90% lehekülgedest kattub (ainult sama kõige ülemise kausta all, mitte kunagi suuremate lehekülgedega eksemplari; mustvalge või teises keeles versioon võib samasugune välja näha)',
    scope: 'Kust otsida',
    scopeAll: (count) => `Kogu kategooria (${books(count)})`,
    scopePart: (name, count) => `Ainult „${name}“ (${books(count)})`,
    threshold: 'Kui sarnased peavad esimesed leheküljed olema',
    thresholds: { strict: 'Väga sarnased', normal: 'Tavaline', loose: 'Umbkaudu' },
    rulesTitle: 'Milline eksemplar jääb alles',
    rulesHint: 'Ülevalt alla: otsustab esimene reegel, mis eksemplare eristab.',
    rule: {
      complete: 'Ühtegi lehekülge pole puudu',
      noCopyName: 'Nimes pole sõna „koopia“',
      nameStyle: 'Eelistatud nimekuju',
      format: 'Eelistatud vorming',
      resolution: 'Suuremad leheküljed (alates 15%)',
      noExtras: 'Alguses ega lõpus pole lisalehekülgi',
      pages: 'Rohkem lehekülgi',
      shortestPath: 'Lühem tee',
      largerFile: 'Suurem fail',
      newest: 'Uusim',
      oldest: 'Vanim',
      hasComicInfo: 'Koos ComicInfoga',
      sameBytes: 'Esimene identsetest failidest',
      preferred: 'Teegis olev',
    },
    nameStyle: 'Nimekuju',
    nameStyles: {
      underscores: 'Allkriipsudega (Asterix_01)',
      spaces: 'Tühikutega (Asterix 01)',
    },
    ruleUp: (name) => `Nihuta „${name}“ üles`,
    ruleDown: (name) => `Nihuta „${name}“ alla`,
    formatOrder: 'Vormingud, eelistatuim ees',
    formatUp: (name) => `Nihuta ${name} ettepoole`,
    start: 'Otsi',
    again: 'Otsi uuesti',
    pause: 'Peata',
    resume: 'Jätka',
    cancel: 'Katkesta',
    close: 'Sulge',
    show: (count) => `Näita ${groups(count)}`,
    phase: {
      listing: 'Raamatute loetlemine…',
      hashing: 'Failide võrdlemine…',
      fingerprinting: 'Esimeste lehekülgede võrdlemine…',
      scanning: 'Võimalike vastete kõigi lehekülgede võrdlemine…',
      grouping: 'Rühmitamine…',
    },
    starting: 'Alustamine…',
    progressLabel: 'Edenemine',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Peatatud',
    none: 'Duplikaate ei leitud.',
    found: (g, b) =>
      `${pick(g, {
        one: 'Leiti # rühm, milles on',
        other: 'Leiti # rühma, milles on',
      })} ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# raamatu sisu ei võrreldud',
                other: '# raamatu sisu ei võrreldud',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# raamatut ei avatud',
                other: '# raamatut ei avatud',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['teisi skanne ei otsitud'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# raamatut ei võrreldud lehekülghaaval',
                other: '# raamatut ei võrreldud lehekülghaaval',
              }),
            ]
          : []),
      ];
      return `Otsing katkestati – tulemus pole täielik${parts.length ? `: ${parts.join(', ')}` : ''}. Uus otsing jätkab sealt.`;
    },
    duration: (time) => `Kestus ${time}`,
    times: (no, of, time, left) =>
      `Etapp ${n(no)} / ${n(of)} · Kestus ${time}${left === null ? '' : ` · selles etapis jäänud ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'alla minuti';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `umbes ${m} min` : m === 0 ? `umbes ${h} t` : `umbes ${h} t ${m} min`;
    },
    truncatedNote: 'Üle 200 000 raamatu – ülejäänuid ei vaadatud.',
    notComparable: (count) =>
      pick(count, {
        one: '# raamatut ei saanud lehekülgede järgi võrrelda (ühevärviline tiitelleht).',
        other: '# raamatut ei saanud lehekülgede järgi võrrelda (ühevärviline tiitelleht).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# raamatut ei saanud lehekülghaaval võrrelda (alla 5 lehekülje, liiga suur või vigane).',
        other:
          '# raamatut ei saanud lehekülghaaval võrrelda (alla 5 lehekülje, liiga suur või vigane).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: '# raamatut ei saanud lugeda.',
        other: '# raamatut ei saanud lugeda.',
      }),
    cachePartly: 'Otsing ei saanud kõike loetut meelde jätta – järgmine loeb osa raamatuid uuesti.',
    cacheNone: 'Otsing ei saanud loetut salvestada – järgmine alustab algusest.',
    toolbarDone: (g) => `Duplikaadid: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikaadid…'
        : `Duplikaadid ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikaadid · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} eemaldamiseks ${fromGroups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} teie otsustada`,
    groupPlan: (remove, open) =>
      `1 jääb alles, ${n(remove)} eemaldamiseks${open ? `, ${n(open)} teie otsustada` : ''}`,
    undecided: (count) => `${n(count)} otsustamata`,
    groupsLabel: 'Rühmad',
    copiesLabel: (pos, count, kind) => `Rühm ${n(pos)} / ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'otsustatud',
    groupUndecided: 'otsustamata',
    groupNothing: 'pole midagi eemaldada',
    groupShown: 'ainult teadmiseks',
    onlyShown: (count) => `${n(count)} ainult teadmiseks`,
    kind: {
      identical: 'identsed',
      scan: 'sama köide',
      similar: 'samad esimesed leheküljed',
      contained: 'üks sisaldub teises',
      partial: 'osaliselt samad',
      name: 'sama nimi',
    },
    state: {
      keep: 'Jääb alles',
      remove: 'Eemaldatakse',
      suggested: 'Duplikaat? – teie otsustada',
      same: 'Sama fail (teine nimi)',
      open: 'Otsustamata',
      shown: 'Pole duplikaat – ainult teadmiseks',
    },
    reason: (rule) => `põhjus: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'teie valik',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `tegelikult ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} lehekülje kohta`,
    brokenPages: (count) =>
      pick(count, { one: '# lehekülge ei saa lugeda', other: '# lehekülge ei saa lugeda' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediaan)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% lehekülgedest on ${name === null ? 'allesjäävas eksemplaris' : `raamatus „${name}“`}`,
    containedIn: (name) => `sisaldub raamatus „${name}“`,
    contains: (name) => `sisaldab raamatut „${name}“`,
    samePages: 'kõik leheküljed samad',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} ainult siin, ${AT[at]}`
        : mine === 0
          ? `siit puudub ${pages(theirs)}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# lehekülg erineb', other: '# lehekülge erineb' })} ${AT[at]}`
            : `siin ${pages(mine)}, seal ${n(theirs)}, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'ja veel # erinevus', other: 'ja veel # erinevust' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'võrdlusalus' : `erinevus ${d} / 64`),
    links: (count) =>
      pick(count, { one: 'sellel failil on # nimi', other: 'sellel failil on # nime' }),
    keepThis: 'Jäta see alles',
    mark: 'Eemalda',
    unmark: 'Ära eemalda',
    read: 'Loe',
    applyRules: 'Rakenda reeglid',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Korrasta…' : `Eemalda ${copies(count)} ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Rohkem…',
    less: 'Vähem',
    advanced: 'Täpsemalt: mida otsida ja milline eksemplar jääb alles',
    script: 'Ekspordi skript…',
    rules: 'Reeglid…',
    help: 'Enter jätab eksemplari alles, tühik märgib eksemplari, Delete eemaldab märgitud.',
    webNote:
      'Enter jätab eksemplari alles, tühik märgib eksemplari. Sellel serveril pole duplikaadikausta: eksportige skript ja käivitage see ise või määrake kaust (serveri juhend, „Cleaning up duplicates“).',
    empty: 'Duplikaate enam pole.',
    dedupeTitle: { trash: 'Korrasta duplikaadid', move: 'Teisalda duplikaadikausta' },
    wayLegend: 'Kuhu',
    wayTrash: 'Prügikasti',
    wayMove: 'Duplikaadikausta',
    wayFolder: (path) => `Kaust: ${path}`,
    wayNoFolder: 'Kausta pole veel valitud.',
    wayFolderHint:
      'Tühi kaust samal kettal. Kategooriast allpool olev tee säilib, skannimine jätab kausta vahele ja tühjendate selle ise.',
    chooseFolder: 'Vali kaust…',
    onlyCertain: (count) =>
      `${pick(count, { one: '# raamat pole kaasatud', other: '# raamatut pole kaasatud' })}: server teisaldab ainult eksemplare, mille kõik baidid või kõik leheküljed on samad.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# kõrval olevat kaanepilti ei saanud kaasa teisaldada.',
        other: '# kõrval olevat kaanepilti ei saanud kaasa teisaldada.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} ${fromGroups(g)} teisaldatakse ${TO[way]} (${bytes(size)}), kõrval olevad kaanepildid lähevad kaasa. Iga fail kontrollitakse vahetult enne seda uuesti üle – pärast otsingut muutunud fail jääb oma kohale.`,
    dedupeKeep: 'jääb alles',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# otsustamata rühm jääb samaks.',
        other: '# otsustamata rühma jääb samaks.',
      }),
    dedupePartial:
      'Otsing katkestati: vaatamata jäänud raamatute hulgas võib olla parem eksemplar.',
    dedupeConfirm: (count, way) => `Teisalda ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Midagi ei teisaldatud ${TO[way]}.`
        : `${books(count)} teisaldatud ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Katkestatud – ülejäänu jääb oma kohale.',
    dedupeSkipped: (count) =>
      pick(count, { one: '# raamat jäi oma kohale:', other: '# raamatut jäi oma kohale:' }),
    scriptTitle: 'Ekspordi korrastusskript',
    scriptIntro: (count, size) =>
      `${pick(count, { one: 'Shelliskript # eksemplari jaoks', other: 'Shelliskript # eksemplari jaoks' })} (${bytes(size)}), mille loete läbi ja käivitate ise seal, kus teek asub – Comic Commander ei käivita seda kunagi. Iga samm kontrollib failid uuesti üle.`,
    scriptAction: 'Mida skript teeb',
    scriptMove: 'Teisaldab eksemplarid kausta',
    scriptDelete: 'Kustutab eksemplarid jäädavalt',
    scriptTarget: 'Eksemplaride kaust',
    scriptTargetHint:
      'Tühi või varem selleks kasutatud kaust; tee peab olema selline, nagu see on skripti käivitamise kohas.',
    scriptReplace: 'Asenda teede algus',
    scriptReplaceHint:
      'Kui teegi tee on skripti käivitamise kohas teistsugune – konteineris /comics, hostis /mnt/user/Comics.',
    scriptFrom: 'Algus siin',
    scriptTo: 'Algus seal',
    scriptPreview: 'Esimesed sammud',
    scriptPreviewing: 'Eelvaate loomine…',
    scriptMaking: 'Skripti loomine…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# tee algab teisiti ja jääb samaks.',
        other: '# teed algab teisiti ja jääb samaks.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} jäeti välja: skriptis ei saa olla juhtmärkidega nimesid.`,
    scriptSave: 'Salvesta…',
    scriptDownload: 'Laadi alla',
    scriptStore: 'Salvesta serverisse',
    scriptCopy: 'Kopeeri',
    scriptSaved: (name) => `Salvestatud: ${name}. Käivitage see käsuga: sh <fail>`,
    scriptStored: (path) =>
      `Salvestatud: ${path} – see on tee konteineris. Hostis on skript kaustas, mis on seotud teega /config. Käivitage see seal käsuga: sh <fail>`,
    scriptCopied: 'Kopeeritud.',
    scriptNotCopied: 'Kopeerimine ei õnnestunud – kasutage faili.',
  },
};

export default texts;
