import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('sl');

const books = (count: number) =>
  pick(count, { one: '# knjiga', two: '# knjigi', few: '# knjige', other: '# knjig' });
/** »ni bilo mogoče prebrati 1 knjige«. */
const booksGen = (count: number) =>
  pick(count, { one: '# knjige', two: '# knjig', few: '# knjig', other: '# knjig' });
const folders = (count: number) =>
  pick(count, { one: '# mapa', two: '# mapi', few: '# mape', other: '# map' });
/** »odstrani 1 mapo«. */
const foldersAcc = (count: number) =>
  pick(count, { one: '# mapo', two: '# mapi', few: '# mape', other: '# map' });
const pages = (count: number) =>
  pick(count, { one: '# stran', two: '# strani', few: '# strani', other: '# strani' });
const groups = (count: number) =>
  pick(count, { one: '# skupina', two: '# skupini', few: '# skupine', other: '# skupin' });
const copies = (count: number) =>
  pick(count, { one: '# izvod', two: '# izvoda', few: '# izvodi', other: '# izvodov' });
/** »počisti 3 izvode«. */
const copiesAcc = (count: number) =>
  pick(count, { one: '# izvod', two: '# izvoda', few: '# izvode', other: '# izvodov' });

const TO = { trash: 'v koš', move: 'v mapo dvojnikov' };
const AT = { start: 'na začetku', middle: 'na sredini', end: 'na koncu' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Pokaži v Finderju';
    case 'explorer':
      return 'Pokaži v Raziskovalcu';
    default:
      return 'Pokaži v upravitelju datotek';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'pravkar';
  if (s < 3600) return `pred ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `pred ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorija ${i + 1}`]),
    ),
    'app.palette': 'Paleta ukazov …',
    'app.manageCategories': 'Upravljaj kategorije …',
    'app.importConfig': 'Uvozi staro konfiguracijo …',
    'app.generateThumbs': 'Ustvari sličice …',
    'app.findDuplicates': 'Poišči dvojnike …',
    'app.showDuplicates': 'Pokaži dvojnike',
    'app.importBooks': 'Uvozi nove stripe …',
    'app.groupBooks': 'Razporedi nerazvrščene stripe …',
    'app.regroupBooks': 'Prerazporedi stripe …',
    'app.removeEmptyFolders': 'Odstrani prazne mape …',
    'app.settings': 'Nastavitve …',
    'app.defaultApp': 'Nastavi kot privzeto aplikacijo za stripe …',
    'app.about': 'O aplikaciji Comic Commander',
    'app.quit': 'Končaj',
    'app.rescan': 'Znova preglej kategorijo',
    'app.focusMenu': 'Menijska vrstica',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Pogled: vse knjige',
    'view.mode.series': 'Pogled: serije',
    'view.mode.folders': 'Pogled: mape',
    'view.look.grid': 'Videz: mreža',
    'view.look.shelf': 'Videz: polica',
    'view.look.toggle': 'Preklopi mrežo / polico',
    'view.sizeUp': 'Večje naslovnice',
    'view.sizeDown': 'Manjše naslovnice',
    'view.sort.path': 'Vrstni red: mapa in ime',
    'view.sort.name': 'Vrstni red: ime datoteke',
    'view.sort.series': 'Vrstni red: serija in številka',
    'view.sort.date': 'Vrstni red: najprej najnovejše',
    'view.sort.size': 'Vrstni red: najprej največje',
    'view.toTop': 'Na vrh',
    'view.toBottom': 'Na dno',
    'grid.left': 'Kazalec levo',
    'grid.right': 'Kazalec desno',
    'grid.up': 'Kazalec gor',
    'grid.down': 'Kazalec dol',
    'grid.pageUp': 'Zaslon navzgor',
    'grid.pageDown': 'Zaslon navzdol',
    'grid.home': 'Prva knjiga',
    'grid.end': 'Zadnja knjiga',
    'grid.read': 'Beri',
    'grid.menu': 'Dejanja za knjigo …',
    'grid.escape': 'Počisti filter',
    'grid.levelUp': 'Raven višje',
    'book.openExternal': 'Odpri s privzeto aplikacijo',
    'book.download': 'Prenesi',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtriraj serijo',
    'book.openFolder': 'Odpri mapo',
    'book.copyPath': 'Kopiraj pot',
    'reader.next': 'Naslednja stran',
    'reader.prev': 'Prejšnja stran',
    'reader.right': 'Stran na desni',
    'reader.left': 'Stran na levi',
    'reader.first': 'Prva stran',
    'reader.last': 'Zadnja stran',
    'reader.rightEnd': 'Zadnja stran na desni',
    'reader.leftEnd': 'Zadnja stran na levi',
    'reader.toggleMode': 'Ena stran / neprekinjeno',
    'reader.zoom.width': 'Prilagodi širini',
    'reader.zoom.height': 'Prilagodi višini',
    'reader.zoom.page': 'Prilagodi strani',
    'reader.zoom.full': 'Dejanska velikost',
    'reader.zoom.next': 'Naslednji način povečave',
    'reader.zoom.prev': 'Prejšnji način povečave',
    'reader.zoomIn': 'Povečaj',
    'reader.zoomOut': 'Pomanjšaj',
    'reader.toggleZoomSlider': 'Pokaži drsnik povečave',
    'reader.rotateLeft': 'Zasukaj v levo',
    'reader.rotateRight': 'Zasukaj v desno',
    'reader.toggleToolbar': 'Vedno pokaži orodno vrstico',
    'reader.toggleRtl': 'Od desne proti levi (manga)',
    'reader.fullscreen': 'Celozaslonski način',
    'reader.nextBook': 'Naslednja knjiga',
    'reader.prevBook': 'Prejšnja knjiga',
    'reader.close': 'Nazaj na naslovnice',
  },

  errors: {
    not_found: 'Mapa ne obstaja.',
    permission_denied: 'Dostop zavrnjen.',
    not_a_directory: 'To ni mapa.',
    invalid_path: 'Vnesite absolutno pot (ali pot, ki se začne z ~).',
    no_home_directory: 'Vaše domače mape ni bilo mogoče določiti.',
    io: 'Mape ni bilo mogoče prebrati.',
    invalid_categories: 'Kategorij ni bilo mogoče shraniti – preverite vnose.',
    invalid_legacy_config: 'Ta datoteka ni konfiguracija stare različice Comic Commander.',
    unknown_category: 'Ta kategorija ne obstaja več.',
    archive_error: 'Knjiga je poškodovana ali pa je v obliki, ki je ni mogoče prebrati.',
    archive_too_large: 'Knjiga je prevelika, da bi jo bilo mogoče varno prebrati.',
    archive_encrypted: 'Knjiga je šifrirana.',
    unsupported_format: 'Ta oblika knjige še ni podprta.',
    unsupported_image: 'Slike ni mogoče prebrati.',
    no_image: 'Knjiga ne vsebuje nobene slike.',
    timeout: 'Branje knjige je trajalo predolgo.',
    busy: 'Trenutno poteka preveč opravil – poskusite znova.',
    unknown_book: 'Knjige ni več na seznamu – znova preglejte kategorijo.',
    program_not_found: 'Upravitelja datotek ni bilo mogoče zagnati.',
    job_running: 'To opravilo se že izvaja.',
    invalid_menu: 'Menija ni bilo mogoče sestaviti.',
    outside_library: 'Mapa mora biti v knjižnici strežnika.',
    invalid_settings: 'Ta datoteka ne vsebuje izvoženih nastavitev aplikacije Comic Commander.',
    duplicate_changed:
      'Datoteka se je od iskanja spremenila ali pa vendarle ni natančna kopija – ostala je na svojem mestu.',
    trash_failed: 'Datoteke ni bilo mogoče premakniti v koš.',
    already_exists: 'V mapi dvojnikov je že datoteka s tem imenom.',
    other_drive: 'Mapa dvojnikov je na drugem disku – datoteke se samo premikajo, nikoli kopirajo.',
    read_only: 'Knjižnica je samo za branje: ničesar ni mogoče premakniti.',
    move_failed: 'Datoteke ni bilo mogoče premakniti.',
    invalid_move_dir:
      'V to mapo ni mogoče shranjevati dvojnikov. Izberite prazno mapo (ali dosedanjo), ki ni kategorija in ne vsebuje nobene kategorije.',
    invalid_import_dir:
      'Uvozne mape na strežniku ni mogoče uporabiti: obstajati mora, vanjo mora biti mogoče pisati in ne sme vsebovati nobene kategorije.',
    plan_expired: 'Ta načrt ne velja več – preverite znova.',
    old_set_aside:
      'Stara knjiga je v mapi dvojnikov: nova ni mogla prevzeti njenega mesta, stare pa ni bilo mogoče premakniti nazaj.',
    moved_partly:
      'Premakniti je bilo mogoče samo del mape: ostalo je še vedno na starem mestu. Preverite obe.',
    exports_full: 'Mapa za skripte na strežniku je polna – odstranite stare skripte iz nje.',
    export_too_large: 'Skript bi bil prevelik. Najprej počistite del izvodov.',
    invalid_export: 'Vnesite absolutne poti, na primer /mnt/user/Comics.',
    backend_unavailable: 'Zaledje se ne odziva.',
    unknown: 'Nekaj je šlo narobe.',
  },

  settings: {
    title: 'Nastavitve',
    search: 'Išči po nastavitvah',
    searchPlaceholder: 'Išči …',
    sectionsLabel: 'Razdelki',
    sections: {
      general: 'Splošno',
      grid: 'Naslovnice',
      reader: 'Bralnik',
      thumbs: 'Sličice',
      storage: 'Predpomnilnik',
      file: 'Izvoz in uvoz',
    },
    results: (count) =>
      pick(count, {
        one: 'Najdena # nastavitev',
        two: 'Najdeni # nastavitvi',
        few: 'Najdene # nastavitve',
        other: 'Najdenih # nastavitev',
      }),
    noResults: 'Ni ustreznih nastavitev.',
    labels: {
      'general.language': 'Jezik',
      'appearance.theme': 'Barvna shema',
      'grid.titles': 'Pokaži ime datoteke pod vsako naslovnico',
      'grid.look': 'Videz nove kategorije',
      'grid.size': 'Velikost naslovnic v novi kategoriji',
      'reader.mode': 'Strani',
      'reader.zoom': 'Povečava',
      'reader.rtl': 'Beri od desne proti levi (manga)',
      'reader.preload': 'Vnaprej naložene strani',
      'reader.zoomSlider': 'Pokaži drsnik povečave',
      'reader.toolbarPinned': 'Vedno pokaži orodno vrstico',
      'thumbs.auto': 'Po vsakem pregledu ustvari manjkajoče naslovnice',
      'thumbs.threads': 'Število niti pri ustvarjanju sličic',
      'covers.readSidecars': 'Uporabi sličice, shranjene ob knjigah',
      'covers.writeSidecars': 'Shranjuj nove naslovnice ob knjigah',
      'covers.cacheLimitMb': 'Predpomnilnik naslovnic, največ (MB)',
      'reader.cacheLimitMb': 'Razširjene strani, največ (MB)',
    },
    hints: {
      'general.language': 'Spremeni se takoj, brez vnovičnega zagona.',
      'appearance.theme':
        'Temna je shema stare različice Comic Commander; Papir in Tuš sta narejeni za stripe.',
      'grid.titles': '',
      'grid.look': 'Kategorija, ki ste jo že odprli, obdrži svoj videz.',
      'grid.size': 'Kategorija, ki ste jo že odprli, obdrži svojo velikost.',
      'reader.mode': 'Ena stran naenkrat ali vse strani druga pod drugo.',
      'reader.zoom': 'Čemu bralnik prilagodi stran. Zapomni si, kar izberete v njem.',
      'reader.rtl':
        'Knjige, pri katerih tako piše v ComicInfo, se vedno berejo od desne proti levi.',
      'reader.preload': 'Z več stranmi je listanje hitrejše, poraba pomnilnika pa večja.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Teče tiho v ozadju; izklop varčuje z baterijo in ne prebuja NAS-a v spanju.',
      'thumbs.threads':
        '0 izbere število, primerno za ta računalnik (največ 4). Višja vrednost hkrati ustvarja toliko naslovnic; potrebuje več pomnilnika in je lahko na enem samem trdem disku počasnejša.',
      'covers.readSidecars':
        'Datoteke, kot sta »Zvezek.jpg« ali »Zvezek_xl.jpg«, ki jih je tam pustila stara različica Comic Commander.',
      'covers.writeSidecars':
        'Privzeto izklopljeno: Comic Commander v vaše mape s stripi ne zapisuje ničesar. Ko je vklopljeno, se vsaka nova naslovnica shrani tudi ob svojo knjigo (»Zvezek.cbz.jpg«) – obstoječe datoteke se nikoli ne zamenjajo.',
      'covers.cacheLimitMb':
        'Ko je predpomnilnik poln, se najprej izbrišejo najstarejše naslovnice.',
      'reader.cacheLimitMb': 'Strani iz knjig 7z in RAR (solid) se za branje enkrat razširijo.',
    },
    options: {
      'general.language': { system: 'Kot v sistemu' },
      'appearance.theme': {
        dark: 'Temna',
        light: 'Svetla',
        system: 'Kot v sistemu',
        paper: 'Papir',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Mreža', shelf: 'Polica' },
      'grid.size': {
        category: 'Privzeta za kategorijo',
        smallest: 'Najmanjša',
        largest: 'Največja',
      },
      'reader.mode': { single: 'Ena stran', continuous: 'Neprekinjeno' },
      'reader.zoom': {
        width: 'Prilagodi širini',
        height: 'Prilagodi višini',
        page: 'Prilagodi strani',
        full: 'Dejanska velikost',
        custom: 'Povečava po meri',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'spremenjeno',
    resetSection: 'Ponastavi ta razdelek',
    resetAll: 'Ponastavi vse nastavitve',
    resetAllQuestion: 'Želite vse nastavitve povrniti na privzete vrednosti?',
    reset: 'Ponastavi',
    cancel: 'Prekliči',
    close: 'Zapri',
    usageTitle: 'Zasedeno',
    usageLoading: 'Merjenje …',
    coverUsage: (files, size) =>
      `Naslovnice: ${pick(files, { one: '# datoteka', two: '# datoteki', few: '# datoteke', other: '# datotek' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Razširjene strani: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Počisti predpomnilnik naslovnic',
    clearPages: 'Izbriši razširjene strani',
    cleared: 'Predpomnilnik je počiščen.',
    clearFailed: 'Predpomnilnika ni bilo mogoče počistiti.',
    clearWhileJob: 'Zdaj ne – sličice se ravno ustvarjajo.',
    defaultAppTitle: 'Privzeta aplikacija za stripe',
    defaultAppIntroDirect:
      'Datoteke s stripi (.cbz, .cbr, .cb7, .cbt) z dvojnim klikom odpri neposredno v aplikaciji Comic Commander.',
    defaultAppIntroWindows:
      'Registriraj Comic Commander za datoteke s stripi (.cbz, .cbr, .cb7, .cbt). Če je Windows katero od oblik že dodelil drugi aplikaciji, se odprejo Nastavitve sistema Windows, kjer spremembo potrdite.',
    defaultAppUnavailable:
      'Privzeto aplikacijo je mogoče nastaviti samo v nameščeni različici (ne v lokalni razvojni različici).',
    defaultAppFormatsLabel: 'Oblike stripov',
    defaultAppLoading: 'Preverjanje trenutne privzete aplikacije …',
    defaultAppLoadFailed: 'Trenutne privzete aplikacije ni bilo mogoče preveriti.',
    defaultAppIsDefault: 'Privzeta aplikacija',
    defaultAppOther: (app) => `Trenutno: ${app}`,
    defaultAppNotDefault: 'Ni nastavljeno',
    defaultAppUnknown: 'Neznano',
    defaultAppAllSet: 'Comic Commander je privzeta aplikacija za vse oblike stripov.',
    defaultAppApplyAll: 'Nastavi za vse oblike stripov',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Nastavi za # izbrano obliko',
        two: 'Nastavi za # izbrani obliki',
        few: 'Nastavi za # izbrane oblike',
        other: 'Nastavi za # izbranih oblik',
      }),
    defaultAppOpenSettings: 'Nastavi v Nastavitvah sistema Windows …',
    defaultAppSelectAll: 'Izberi vse',
    defaultAppRefresh: 'Preveri znova',
    defaultAppApplied: 'Comic Commander je zdaj privzeta aplikacija za izbrane oblike stripov.',
    defaultAppOpenedSettings:
      'Registrirano. Potrdite oblike stripov v Nastavitvah sistema Windows – ob vrnitvi se stanje posodobi.',
    defaultAppCancelled: 'Preklicano – privzeta aplikacija ni bila spremenjena.',
    defaultAppPartial: (failed) => `Nekaterih oblik ni bilo mogoče spremeniti (${failed}).`,
    defaultAppFailed: (reason) => `Privzete aplikacije ni bilo mogoče nastaviti: ${reason}`,
    fileIntro:
      'Vse nastavitve v eni datoteki – da jih shranite ali prenesete na drug računalnik. Kategorije in mesta branja niso vključeni.',
    fileIntroWeb:
      'Vse nastavitve v eni datoteki. V brskalniku jezik, barve in bralnik pripadajo tej napravi, omejitve predpomnilnika pa strežniku.',
    export: 'Izvozi …',
    import: 'Uvozi …',
    exported: (name) => `Shranjeno kot ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Prevzeta je bila # nastavitev.',
        two: 'Prevzeti sta bili # nastavitvi.',
        few: 'Prevzete so bile # nastavitve.',
        other: 'Prevzetih je bilo # nastavitev.',
      }),
    importReplaces: 'Uvoz zamenja trenutne nastavitve.',
    chooseFile: 'Datoteka z nastavitvami',
    warning: {
      broken: (file) =>
        `Datoteka z nastavitvami je bila poškodovana in je dana na stran${file ? ` (${file})` : ''}. Veljajo privzete vrednosti.`,
      unreadable: 'Nastavitev ni bilo mogoče prebrati. Spremembe se ne shranjujejo.',
      newer_version: 'Nastavitve so iz novejše različice. Spremembe se ne shranjujejo.',
      invalid_value: (key) => `Neveljavna vrednost je bila izpuščena (${key}).`,
      unknown_dropped: 'Neznana nastavitev je bila izpuščena.',
      not_imported:
        '»Shranjuj nove naslovnice ob knjigah« se nikoli ne prevzame iz datoteke – če to želite, vklopite tukaj.',
      other: 'Prišlo je do težave z nastavitvami.',
    },
    saveFailed: (reason) => `Nastavitev ni bilo mogoče shraniti: ${reason}`,
    dismiss: 'V redu',
  },

  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Ni kategorije',
    manage: 'Upravljaj kategorije …',
    importOld: 'Uvozi staro konfiguracijo …',
    rescan: 'Preglej znova',
    cancel: 'Prekliči',
    listLabel: 'Stripi',
    books,
    updated: (ms, now) => `posodobljeno ${ago(ms, now)}`,
    refreshing: 'posodabljanje …',
    stopInfo: 'Ustavi branje ComicInfo (nadaljuje se ob naslednjem pregledu)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Iz knjig se berejo serije, številke in avtorji (ComicInfo.xml) – ' +
      (left === null ? 'preostali čas še ni znan' : `še ${left}`),
    scanning: (count, dirs) =>
      `Pregledovanje … ${books(count)} v ${pick(dirs, { one: '# mapi', two: '# mapah', few: '# mapah', other: '# mapah' })}`,
    cancelled: (count) =>
      `Pregled preklican – ${pick(count, {
        one: 'doslej najdena # knjiga',
        two: 'doslej najdeni # knjigi',
        few: 'doslej najdene # knjige',
        other: 'doslej najdenih # knjig',
      })}`,
    unreachable: (ms) => `Mapa ni dosegljiva – prikazano je stanje z dne ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# povezava do mape preskočena',
        two: '# povezavi do map preskočeni',
        few: '# povezave do map preskočene',
        other: '# povezav do map preskočenih',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# mape ni mogoče prebrati',
        two: '# map ni mogoče prebrati',
        few: '# map ni mogoče prebrati',
        other: '# map ni mogoče prebrati',
      }),
    truncated: 'Preveč knjig – seznam se konča pri 500.000.',
    noBooks: (exts) => `V tej mapi ni knjig vrste ${exts.join(' ')}.`,
    firstStartTitle: 'Ni še nobene kategorije',
    firstStartText:
      'Kategorija je mapa s stripi; pregleda se skupaj z vsemi podmapami. Dodate lahko več kategorij.',
    createCategory: 'Ustvari kategorijo …',
    useComics: (dir) => `Uporabi ${dir}`,
    editCategory: 'Uredi kategorijo …',
    configBroken: 'Datoteka s kategorijami je bila poškodovana in je dana na stran.',
    serverRestarted: 'Strežnik je bil znova zagnan – naslovnice in strani v tem oknu so zastarele.',
    reload: 'Naloži znova',
    settingsProblem: 'Prišlo je do težave z nastavitvami.',
    openSettings: 'Odpri nastavitve …',
  },

  grid: {
    gridLabel: 'Stripi',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+mora  -ne sme  "zapored")',
    filterHint:
      'Besede: vsaj ena od njih. +beseda se mora pojaviti, -beseda se ne sme. "več besed" (ali \'…\'): natanko ena za drugo.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Počisti filter',
    thumbSize: 'Velikost naslovnic',
    sort: 'Vrstni red',
    sortModes: {
      path: 'Mapa in ime',
      name: 'Ime datoteke',
      series: 'Serija in številka',
      date: 'Najprej najnovejše',
      size: 'Najprej največje',
    },
    views: { flat: 'Vse knjige', series: 'Serije', folders: 'Mape' },
    viewLabel: 'Pogled',
    looks: { grid: 'Mreža', shelf: 'Polica' },
    lookLabel: 'Videz',
    topOf: { flat: '', series: 'Vse serije', folders: 'Vse mape' },
    levelNav: 'Raven',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# zvezek', two: '# zvezka', few: '# zvezki', other: '# zvezkov' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { one: '# zvezka', two: '# zvezkov', few: '# zvezkov', other: '# zvezkov' })
          : booksGen(total);
      return `${kind === 'series' ? 'Serija' : 'Mapa'} ${name}, ${
        count === total ? all : `${n(count)} od ${of}`
      }${read ? `, prebrano: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Dejanja: ${name}`,
    openGroup: 'Odpri',
    readGroup: 'Beri prvo neprebrano',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'ime', folder: 'mapa' },
    toTop: 'Na vrh',
    toBottom: 'Na dno',
    noMatch: 'Nobena knjiga ne ustreza filtru.',
    focused: (name, pos, count) => `${name}, ${n(pos)} od ${n(count)}`,
    bookMenu: (name) => `Dejanja: ${name}`,
    read: 'Beri',
    openExternal: 'Odpri s privzeto aplikacijo',
    download: 'Prenesi',
    reveal: reveal(),
    filterSeries: 'Filtriraj serijo',
    openFolder: 'Odpri mapo',
    copyPath: 'Kopiraj pot',
    copied: 'Pot je kopirana.',
    notCopied: 'Poti ni bilo mogoče kopirati – brskalnik to dovoli samo prek HTTPS.',
  },

  reader: {
    back: 'Nazaj na naslovnice',
    backKey: 'Esc',
    page: (page, count) => `Stran ${page} od ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Pojdi na stran',
    loading: 'Odpiranje knjige …',
    unpacking: 'Razširjanje …',
    modeSingle: 'Ena stran (S)',
    modeContinuous: 'Neprekinjeno (S)',
    zoom: 'Povečava',
    zoomMode: 'Način povečave',
    fitWidth: 'Prilagodi širini',
    fitHeight: 'Prilagodi višini',
    fitPage: 'Prilagodi strani',
    fullSize: 'Dejanska velikost',
    fullSizeIcon: '1:1',
    custom: 'Povečava po meri',
    zoomSlider: 'Pokaži drsnik povečave',
    percent: (p) => `${p} %`,
    rotateLeft: 'Zasukaj v levo',
    rotateRight: 'Zasukaj v desno',
    toolbarPinned: 'Vedno pokaži orodno vrstico',
    zoomIs: (label) => `Povečava: ${label}`,
    rotated: (deg) => `Zasukano za ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Od desne proti levi (M)',
    mangaFromInfo: 'Od desne proti levi – tako piše v knjigi (ComicInfo) (M)',
    fullscreen: 'Celozaslonski način (F11)',
    nextBook: 'Naslednja knjiga (])',
    prevBook: 'Prejšnja knjiga ([)',
    pageFailed: 'Te strani ni mogoče prikazati.',
    retry: 'Poskusi znova',
    bookFailed: 'Te knjige ni mogoče prebrati.',
    openExternal: 'Odpri s privzeto aplikacijo',
    download: 'Prenesi',
    readerLabel: (name) => `Bralnik: ${name}`,
    firstOfList: 'To je prva knjiga na seznamu.',
    lastOfList: 'To je zadnja knjiga na seznamu.',
  },

  menus: {
    menuBar: 'Meni',
    file: 'Datoteka',
    view: 'Pogled',
    category: 'Kategorija',
    read: 'Branje',
    help: 'Pomoč',
    order: 'Vrstni red',
    zoom: 'Povečava',
    paletteTitle: 'Paleta ukazov',
    palettePlaceholder: 'Vnesite ukaz …',
    paletteEmpty: 'Ni ustreznih ukazov.',
    aboutTitle: 'O aplikaciji Comic Commander',
    aboutText:
      'Brskalnik po stripih CBZ, CBR, CB7, CBT in PDF – z mrežo naslovnic in vgrajenim bralnikom.',
    version: 'Različica',
    platform: 'Platforma',
    license: 'Licenca',
    licenseText: 'MIT',
    components: 'Komponente',
    componentsText:
      'Odprtokodne komponente in njihove licence: THIRD-PARTY-NOTICES.txt (priložena aplikaciji)',
    source: 'Izvorna koda',
    close: 'Zapri',
  },

  categories: {
    manageTitle: 'Upravljanje kategorij',
    listLabel: 'Kategorije',
    untitled: '(nova kategorija)',
    add: 'Dodaj',
    remove: 'Odstrani',
    moveUp: 'Premakni gor',
    moveDown: 'Premakni dol',
    importOld: 'Uvozi staro konfiguracijo …',
    title: 'Naslov',
    titlePlaceholder: 'Če je prazno: ime mape',
    folder: 'Mapa',
    folderPlaceholder: '/pot/do/stripov ali ~/Comics',
    folderPlaceholderWeb: 'Mapa na strežniku, npr. /comics',
    choose: 'Izberi …',
    extensions: 'Vrste datotek',
    icon: 'Ikona',
    sizes: 'Velikosti sličic',
    width: 'Širina',
    height: 'Višina',
    suffix: 'Pripona (sidecar)',
    suffixHint: 'Pripona starih datotek s sličicami ob knjigah, npr. »_xl« za »Zvezek_xl.jpg«.',
    defaultSize: 'Privzeta',
    addSize: 'Dodaj velikost',
    removeSize: 'Odstrani velikost',
    initialFilter: 'Začetni filter',
    initialFilterHint: 'Uporabi se, ko kategorijo odprete prvič.',
    empty:
      'Ni še nobene kategorije. Dodajte jo ali uvozite konfiguracijo stare različice Comic Commander.',
    save: 'Shrani',
    cancel: 'Prekliči',
    discardQuestion: 'Želite zavreči spremembe?',
    discard: 'Zavrzi',
    keepEditing: 'Nadaljuj urejanje',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Izberite mapo.';
        case 'no_extension':
          return 'Izberite vsaj eno vrsto datotek.';
        case 'no_size':
          return 'Potrebna je vsaj ena velikost sličic.';
        case 'too_many_sizes':
          return 'Največ pet velikosti sličic.';
        case 'size_out_of_range':
          return 'Velikosti morajo biti cela števila od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Pripona ne sme vsebovati znakov / \\ : in ima lahko največ 20 znakov.';
      }
    },
    importTitle: 'Uvoz stare konfiguracije',
    importIntro: (file) => `Kategorije, najdene v ${file}:`,
    importNone: 'Datoteka ne vsebuje nobene uporabne kategorije.',
    importColTitle: 'Naslov',
    importColFolder: 'Mapa',
    importColTypes: 'Vrste datotek',
    importColSizes: 'Velikosti',
    importColNotes: 'Opombe',
    importSkipped: 'Ni uvoženo:',
    importAdd: 'Dodaj izbrane',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mape ni mogoče najti (vseeno uvoženo).';
        case 'unsupported_extension':
          return `Vrsta datoteke ${note.detail ?? ''} ni podprta.`;
        case 'duplicate':
          return 'Že obstaja.';
        case 'invalid_dims':
          return `Velikost ${note.detail ?? ''} je zunaj obsega 32–2000 px.`;
        case 'invalid_dir':
          return 'Pot do mape ni absolutna.';
        case 'no_extension':
          return 'Ni podprte vrste datotek.';
        case 'too_many':
          return 'Dosežena je omejitev 50 kategorij.';
      }
    },
  },

  folders: {
    label: 'Mape na strežniku',
    roots: 'Knjižnica',
    listLabel: (path) => `Mape v ${path}`,
    up: 'Mapo višje',
    open: 'Odpri',
    use: 'Uporabi to mapo',
    close: 'Zapri',
    loading: 'Nalaganje …',
    empty: 'Tukaj ni map.',
    truncated: 'Prikazanih je samo prvih 2000 map.',
  },

  jobs: {
    thumbsTitle: 'Ustvarjanje sličic',
    thumbsIntro:
      'Ustvari manjkajoče naslovnice v vseh velikostih, da se mreža pomika brez čakanja. Aplikacijo lahko medtem uporabljate, to okno pa zaprete.',
    scope: 'Kategorije',
    allCategories: 'Vse kategorije',
    start: 'Začni',
    pause: 'Začasno ustavi',
    resume: 'Nadaljuj',
    cancel: 'Prekliči',
    close: 'Zapri',
    again: 'Zaženi znova',
    counting: (found, existing) => `Štetje … manjkajo: ${n(found)}, že ustvarjene: ${n(existing)}`,
    progressLabel: 'Napredek',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Ustvarjeno',
    skipped: 'Brez slike',
    errors: 'Napake',
    elapsed: 'Preteklo',
    remaining: 'Preostalo',
    current: 'Zdaj',
    paused: 'Začasno ustavljeno',
    doneMessage: (count) =>
      pick(count, {
        one: 'Ustvarjena je bila # sličica.',
        two: 'Ustvarjeni sta bili # sličici.',
        few: 'Ustvarjene so bile # sličice.',
        other: 'Ustvarjenih je bilo # sličic.',
      }),
    cancelledMessage: (count) => `Preklicano – doslej ustvarjeno: ${n(count)}.`,
    nothingToDo: 'Vse naslovnice so že ustvarjene.',
    errorListTitle: (count) => `Knjige z napako (${n(count)})`,
    toolbar: (percent) => `Sličice ${percent} %`,
    toolbarCounting: 'Sličice: štetje …',
    menuItem: 'Ustvari sličice …',
  },

  filing: {
    title: {
      imports: 'Uvoz novih stripov',
      loose: 'Razporejanje nerazvrščenih stripov',
      empty: 'Odstranjevanje praznih map',
      regroup: 'Prerazporejanje stripov',
    },
    intro: {
      imports: 'Pregleda knjige v uvozni mapi in za vsako predlaga mesto.',
      loose:
        'Poišče knjige, ki ležijo ob mapah knjižnice ali imajo za vsak zvezek svojo mapo (»Godzilla 01«, »Godzilla 02«), in zanje predlaga mapo.',
      empty: 'Poišče mape, v katerih ni nobene datoteke.',
      regroup:
        'Spremeni razporeditev map s serijami. Premaknejo se cele mape z vso vsebino; njihova imena ostanejo.',
    },
    nothingChanges: 'Dokler tega ne potrdite, se nič ne spremeni.',
    importFolder: (dir) => `Uvozna mapa: ${dir}`,
    look: 'Preveri',
    lookAgain: 'Preveri znova',
    lookCancelled: 'Preklicano – nič ni bilo spremenjeno.',
    keptPlan:
      'Ta načrt je nastal, preden se je stran naložila. Če želite vključiti novejše knjige, preverite znova.',
    step: {
      listing: 'Sestavljanje seznama knjig …',
      reading: 'Branje novih knjig …',
      comparing: 'Primerjanje s knjižnico …',
      planning: 'Izbiranje map …',
      folders: 'Iskanje praznih map …',
      filing: 'Premikanje …',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} od ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Napredek',
    paused: 'Začasno ustavljeno',
    pause: 'Začasno ustavi',
    resume: 'Nadaljuj',
    cancel: 'Prekliči',
    close: 'Zapri',
    nothing: {
      imports: 'V uvozni mapi ni knjig.',
      loose: 'Vse knjige so v mapah knjižnice.',
      empty: 'Praznih map ni.',
      regroup: 'Vse mape s serijami so že razporejene tako.',
    },
    layoutLabel: 'Nove mape',
    layout: {
      auto: 'Kot v knjižnici',
      letters2: 'a/ab/Serija',
      letters1: 'a/Serija',
      series: 'Serija',
      flat: 'Brez map',
    },
    proposed: (shape) =>
      `V knjižnici ni map, iz katerih bi se dala razbrati razporeditev. Predlog: ${shape} – zgoraj lahko izberete drugo.`,
    order: (branches) => `Prepoznana razporeditev: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Novi izvodi knjig, ki jih že imate',
    discard: {
      delete: 'Trajno izbriši',
      move: 'Premakni v mapo dvojnikov',
    },
    why: {
      new: 'Nove',
      copy: 'Že v knjižnici',
      better: 'Boljše kot v knjižnici',
      askCopy: 'Morda že v knjižnici',
      askBranch: 'Kam spadajo?',
      taken: 'To ime ima tam že druga datoteka',
      noSeries: 'Iz imena ni razvidna serija',
      unreadable: 'Ni mogoče prebrati',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Prevzamejo mesto stare knjige, ki se premakne v mapo dvojnikov.',
      askCopy: 'Dokler česa ne izberete, se z njimi nič ne zgodi.',
      askBranch: 'Dokler česa ne izberete, se z njimi nič ne zgodi.',
      taken: 'Ostanejo tam, kjer so.',
      noSeries: 'Dajte jih v mapo z imenom serije in preverite znova.',
      unreadable: 'Ostanejo tam, kjer so.',
    },
    needsDuplicates:
      'Knjige zamenja samo strežnik, ki ima mapo dvojnikov (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Vse te',
    pages,
    sameAs: (path) => `enaka kot ${path}`,
    maybeSameAs: (path) => `podobna kot ${path}`,
    whatWith: (name) => `Kaj narediti s knjigo ${name}`,
    stay: 'Pusti na mestu',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nova mapa)' : ''}`,
    discardIt: { delete: 'Izbriši', move: 'Med dvojnike' },
    replaceIt: 'Zamenjaj staro',
    showMore: (count) => `Pokaži še ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Še # pride na vrsto ob naslednjem preverjanju.',
        two: 'Še # prideta na vrsto ob naslednjem preverjanju.',
        few: 'Še # pridejo na vrsto ob naslednjem preverjanju.',
        other: 'Še # pride na vrsto ob naslednjem preverjanju.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: 'Naslovnica # knjige v knjižnici ni znana',
        two: 'Naslovnici # knjig v knjižnici nista znani',
        few: 'Naslovnice # knjig v knjižnici niso znane',
        other: 'Naslovnice # knjig v knjižnici niso znane',
      })}: drug izvod se potem prepozna samo po imenu. Pomaga ukaz »Ustvari sličice«.`,
    mountPoints:
      'Prazno je videti tudi mesto diska, ki trenutno ni priklopljen: preverite, ali je katero na seznamu.',
    folderCount: (count) => `Prazne, skupaj s praznimi podmapami: ${folders(count)}`,
    emptyToo: 'Odstranijo se tudi prazne mape.',
    intoSeries: 'V mapo svoje serije',
    merges: 'Mape iste serije',
    mergesHint:
      'Njihove knjige gredo v eno mapo; knjiga, katere ime datoteke je tam že zasedeno, ostane na mestu.',
    nearly: 'Morda ista serija',
    seriesHint:
      'Izberite knjige ene serije in vpišite njeno ime: gredo v njeno mapo – obstoječo ali novo.',
    seriesName: 'Ime serije',
    giveSeries: 'Dodeli',
    clearSeries: 'Prekliči dodelitev',
    filterBooks: 'Filtriraj knjige',
    lastBooks: (count, when) => `Nazadnje premaknjeno: ${books(count)}, ${when}.`,
    undoingBooks: 'Knjige se vrnejo tja, od koder so bile nazadnje premaknjene.',
    regroupHint: (command: string) =>
      `Knjige iste serije se tukaj ne združijo. To naredi »${command}«.`,
    areaLabel: 'Del knjižnice',
    wholeCategory: 'Celotna kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nova razporeditev',
    chooseShape: 'Izberite',
    askShape: 'Izberite novo razporeditev: preden se kaj premakne, se prikaže seznam map.',
    lastRun: (count, area, shape, when) =>
      `Nazadnje premaknjeno: ${folders(count)}${area ? ` (${area})` : ''} v razporeditev ${shape}, ${when}.`,
    undo: 'Razveljavi …',
    undoing: 'Mape se vrnejo tja, od koder so bile nazadnje premaknjene.',
    notBack: 'Ne vrni',
    nothingBack: 'Od zadnjega premika ni mogoče razveljaviti ničesar.',
    filterFolders: 'Filtriraj mape',
    allFolders: 'Vse',
    moveFolder: (from, to) => `Premakni ${from} v ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tam že nekaj je, zato mapa ostane`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Izbrana ni nobena mapa.'
        : `Za premik: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Kar ostane nespremenjeno',
    there: (count) =>
      pick(count, {
        one: '# mapa je že na pravem mestu',
        two: '# mapi sta že na pravem mestu',
        few: '# mape so že na pravem mestu',
        other: '# map je že na pravem mestu',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nerazvrščena knjiga',
        two: '# nerazvrščeni knjigi',
        few: '# nerazvrščene knjige',
        other: '# nerazvrščenih knjig',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# druga mapa',
        two: '# drugi mapi',
        few: '# druge mape',
        other: '# drugih map',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Premaknjena # mapa s serijo.',
        two: 'Premaknjeni # mapi s serijami.',
        few: 'Premaknjene # mape s serijami.',
        other: 'Premaknjenih # map s serijami.',
      }),
    emptyGone: (count) => `Odstranjenih praznih map: ${n(count)}.`,
    skippedFolders: (count) => `Ostale na mestu: ${folders(count)}`,
    unknownFolder: 'Mapa',
    folderBecause: {
      already_exists: 'Tam že obstaja nekaj s tem imenom.',
      not_found: 'Mape ni več.',
      plan_expired: 'Mapa se je od preverjanja spremenila.',
      other_drive: 'Prišla bi na drug disk – mape se samo premikajo, nikoli kopirajo.',
      move_failed: 'Mape ni bilo mogoče premakniti.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} za razvrstitev${newFolders ? ` (na novo: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} za zamenjavo` : '',
        stay
          ? pick(stay, {
              one: '# knjiga ostane',
              two: '# knjigi ostaneta',
              few: '# knjige ostanejo',
              other: '# knjig ostane',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nov izvod bo trajno izbrisan iz uvozne mape.',
        two: '# nova izvoda bosta trajno izbrisana iz uvozne mape.',
        few: '# novi izvodi bodo trajno izbrisani iz uvozne mape.',
        other: '# novih izvodov bo trajno izbrisanih iz uvozne mape.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nov izvod bo premaknjen v mapo dvojnikov.',
        two: '# nova izvoda bosta premaknjena v mapo dvojnikov.',
        few: '# novi izvodi bodo premaknjeni v mapo dvojnikov.',
        other: '# novih izvodov bo premaknjenih v mapo dvojnikov.',
      }),
    apply: {
      books: 'Izvedi',
      regroup: 'Premakni mape',
      back: 'Premakni nazaj',
      folders: (count) => `Odstrani ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: 'Razvrščena # knjiga',
          two: 'Razvrščeni # knjigi',
          few: 'Razvrščene # knjige',
          other: 'Razvrščenih # knjig',
        }),
        replaced ? `zamenjano: ${n(replaced)}` : '',
        discarded
          ? pick(discarded, {
              one: 'zavržen # izvod',
              two: 'zavržena # izvoda',
              few: 'zavrženi # izvodi',
              other: 'zavrženih # izvodov',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Odstranjeno: ${folders(count)}.`,
    foldersLeft: (count) => `Niso več prazne, zato ostanejo: ${folders(count)}.`,
    stopped: 'Preklicano – preostalo je ostalo nedotaknjeno.',
    coversLeft: (count) =>
      pick(count, {
        one: '# slike naslovnice ni bilo mogoče premakniti.',
        two: '# slik naslovnic ni bilo mogoče premakniti.',
        few: '# slik naslovnic ni bilo mogoče premakniti.',
        other: '# slik naslovnic ni bilo mogoče premakniti.',
      }),
    skipped: (count) => `Ostale na mestu: ${books(count)}`,
    unknownBook: 'Knjiga',
    skippedBecause: {
      already_exists: 'Datoteka s tem imenom tam že obstaja.',
      duplicate_changed: 'Datoteka se je od preverjanja spremenila ali pa vendarle ni kopija.',
      other_drive: 'Je na drugem disku – datoteke se samo premikajo, nikoli kopirajo.',
    },
    toolbar: (percent) => (percent === null ? 'Razvrščanje …' : `Razvrščanje ${percent} %`),
  },

  duplicates: {
    find: 'Poišči dvojnike …',
    findTitle: 'Iskanje dvojnikov',
    intro: (category) =>
      `V kategoriji »${category}« poišče knjige, ki so tam dvakrat: ista datoteka, isti zvezek v drugem skenu, datoteki ali obliki ali isto ime.`,
    noCategory: 'Najprej odprite kategorijo s knjigami.',
    stages: 'Kaj iskati',
    stageIdentical: 'Enake datoteke (vedno)',
    stageSimilar: 'Enake prve strani v drugi datoteki ali obliki',
    stageScan: 'Isti zvezek v drugem skenu – primerja vse strani verjetnih zadetkov',
    stageName: 'Isto ime (Zvezek 01 / Zvezek 1) – predlog, ki ga potrdite',
    markSimilar:
      'Izvode z enakimi stranmi takoj označi za odstranitev (sicer samo enake datoteke – druge potrdite v vsaki skupini)',
    markScan:
      'Označi tudi drug sken istega zvezka, če se ujema vsaj 90 % strani (samo znotraj iste krovne mape, nikoli tistega z večjimi stranmi; črno-bela ali drugojezična različica je lahko videti enako)',
    scope: 'Kje iskati',
    scopeAll: (count) => `V celotni kategoriji (${books(count)})`,
    scopePart: (name, count) => `Samo v »${name}« (${books(count)})`,
    threshold: 'Kako podobne morajo biti prve strani',
    thresholds: { strict: 'Zelo podobne', normal: 'Običajno', loose: 'Približno' },
    rulesTitle: 'Kateri izvod ostane',
    rulesHint: 'Od zgoraj navzdol: odloči prvo pravilo, ki izvode loči med seboj.',
    rule: {
      complete: 'Ne manjka nobena stran',
      noCopyName: 'Ime brez besede »kopija«',
      nameStyle: 'Prednostni zapis imena',
      format: 'Prednostna oblika',
      resolution: 'Večje strani (od 15 %)',
      noExtras: 'Brez dodatnih strani na začetku ali koncu',
      pages: 'Več strani',
      shortestPath: 'Krajša pot',
      largerFile: 'Večja datoteka',
      newest: 'Najnovejši',
      oldest: 'Najstarejši',
      hasComicInfo: 'S ComicInfo',
      sameBytes: 'Prva od enakih datotek',
      preferred: 'Tisti iz knjižnice',
    },
    nameStyle: 'Zapis imen',
    nameStyles: {
      underscores: 'S podčrtaji (Asterix_01)',
      spaces: 'S presledki (Asterix 01)',
    },
    ruleUp: (name) => `Premakni »${name}« gor`,
    ruleDown: (name) => `Premakni »${name}« dol`,
    formatOrder: 'Oblike, najprej prednostna',
    formatUp: (name) => `Daj ${name} večjo prednost`,
    start: 'Išči',
    again: 'Išči znova',
    pause: 'Začasno ustavi',
    resume: 'Nadaljuj',
    cancel: 'Prekliči',
    close: 'Zapri',
    show: (count) =>
      pick(count, {
        one: 'Pokaži # skupino',
        two: 'Pokaži # skupini',
        few: 'Pokaži # skupine',
        other: 'Pokaži # skupin',
      }),
    phase: {
      listing: 'Sestavljanje seznama knjig …',
      hashing: 'Primerjanje datotek …',
      fingerprinting: 'Primerjanje prvih strani …',
      scanning: 'Primerjanje vseh strani verjetnih zadetkov …',
      grouping: 'Urejanje rezultatov …',
    },
    starting: 'Začenjanje …',
    progressLabel: 'Napredek',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Začasno ustavljeno',
    none: 'Ni najdenih dvojnikov.',
    found: (g, b) => `Najdeno: ${groups(g)}, ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`brez preverjanja vsebine: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`neodprto: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['drugi skeni niso bili iskani'] : []),
        ...(left.scanning ? [`brez primerjave po straneh: ${books(left.scanning)}`] : []),
      ];
      return `Iskanje je bilo preklicano – rezultat ni popoln${parts.length ? ` (${parts.join('; ')})` : ''}. Novo iskanje nadaljuje od tam.`;
    },
    duration: (time) => `Trajanje ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} od ${n(of)} · Trajanje ${time}${left === null ? '' : ` · v tej fazi še ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'manj kot minuto';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `približno ${m} min`
        : m === 0
          ? `približno ${h} h`
          : `približno ${h} h ${m} min`;
    },
    truncatedNote: 'Več kot 200.000 knjig – preostale niso bile pregledane.',
    notComparable: (count) =>
      `Po straneh ni bilo mogoče primerjati ${booksGen(count)} (enobarvna naslovna stran).`,
    scanNotComparable: (count) =>
      `Stran za stranjo ni bilo mogoče primerjati ${booksGen(count)} (manj kot 5 strani, preveliko ali poškodovano).`,
    failedBooks: (count) => `Ni bilo mogoče prebrati ${booksGen(count)}.`,
    cachePartly:
      'Vsega prebranega ni bilo mogoče shraniti – naslednje iskanje bo nekatere knjige prebralo znova.',
    cacheNone: 'Prebranega ni bilo mogoče shraniti – naslednje iskanje se začne od začetka.',
    toolbarDone: (g) => `Dvojniki: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Dvojniki …' : `Dvojniki ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dvojniki · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} za odstranitev (${groups(from)}, ${bytes(size)})`,
    suggested: (count) => `${n(count)} za vašo odločitev`,
    groupPlan: (remove, open) =>
      `1 ostane, ${n(remove)} za odstranitev${open ? `, ${n(open)} za vašo odločitev` : ''}`,
    undecided: (count) => `neodločeno: ${n(count)}`,
    groupsLabel: 'Skupine',
    copiesLabel: (pos, count, kind) => `Skupina ${n(pos)} od ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'odločeno',
    groupUndecided: 'neodločeno',
    groupNothing: 'nič za odstranitev',
    groupShown: 'samo v vednost',
    onlyShown: (count) => `${n(count)} samo v vednost`,
    kind: {
      identical: 'enake',
      scan: 'isti zvezek',
      similar: 'enake prve strani',
      contained: 'ena v drugi',
      partial: 'delno enake',
      name: 'isto ime',
    },
    state: {
      keep: 'Ostane',
      remove: 'Za odstranitev',
      suggested: 'Kopija? – odločite vi',
      same: 'Ista datoteka (drugo ime)',
      open: 'Neodločeno',
      shown: 'Ni kopija – samo v vednost',
    },
    reason: (rule) => `razlog: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vaša izbira',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `znotraj je ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} na stran`,
    // the genitive of „stran“ is the same for every number
    brokenPages: (count) => `${n(count)} strani ni mogoče prebrati`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % strani je tudi v ${name === null ? 'ohranjenem izvodu' : `»${name}«`}`,
    containedIn: (name) => `vsebovano v »${name}«`,
    contains: (name) => `vsebuje »${name}«`,
    samePages: 'vse strani enake',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} samo tukaj, ${AT[at]}`
        : mine === 0
          ? `${AT[at]} tukaj ${pick(theirs, {
              one: 'manjka # stran',
              two: 'manjkata # strani',
              few: 'manjkajo # strani',
              other: 'manjka # strani',
            })}`
          : mine === theirs
            ? `${AT[at]} se ${pick(mine, {
                one: 'razlikuje # stran',
                two: 'razlikujeta # strani',
                few: 'razlikujejo # strani',
                other: 'razlikuje # strani',
              })}`
            : `${pages(mine)} tukaj, ${n(theirs)} tam, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'in še # razlika',
        two: 'in še # razliki',
        few: 'in še # razlike',
        other: 'in še # razlik',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'osnova za primerjavo' : `odstopanje ${d} od 64`),
    links: (count) =>
      pick(count, {
        one: '# ime te datoteke',
        two: '# imeni te datoteke',
        few: '# imena te datoteke',
        other: '# imen te datoteke',
      }),
    keepThis: 'Obdrži tega',
    mark: 'Odstrani',
    unmark: 'Ne odstrani',
    read: 'Beri',
    applyRules: 'Uporabi pravila',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Počisti …' : `Počisti ${copiesAcc(count)} (${groups(from)}, ${bytes(size)}) …`,
    more: 'Več …',
    less: 'Manj',
    advanced: 'Napredno: kaj iskati in kateri izvod ostane',
    script: 'Izvozi skript …',
    rules: 'Pravila …',
    help: 'Enter izvod obdrži, preslednica ga označi, Delete počisti označene.',
    webNote:
      'Enter izvod obdrži, preslednica ga označi. Ta strežnik nima mape dvojnikov: izvozite skript in ga zaženite sami ali pa določite mapo (vodnik za strežnik, »Cleaning up duplicates«).',
    empty: 'Dvojnikov ni več.',
    dedupeTitle: { trash: 'Čiščenje dvojnikov', move: 'Premik v mapo dvojnikov' },
    wayLegend: 'Kam',
    wayTrash: 'V koš',
    wayMove: 'V mapo dvojnikov',
    wayFolder: (path) => `Mapa: ${path}`,
    wayNoFolder: 'Mapa še ni izbrana.',
    wayFolderHint:
      'Prazna mapa na istem disku. Pot znotraj kategorije se ohrani, pregledi to mapo izpustijo, izpraznite pa jo sami.',
    chooseFolder: 'Izberi mapo …',
    onlyCertain: (count) =>
      `Ni vključeno: ${books(count)} – strežnik premakne samo izvode, pri katerih se ujema vsak bajt ali vse strani.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# slike naslovnice ob njih ni bilo mogoče premakniti.',
        two: '# slik naslovnic ob njih ni bilo mogoče premakniti.',
        few: '# slik naslovnic ob njih ni bilo mogoče premakniti.',
        other: '# slik naslovnic ob njih ni bilo mogoče premakniti.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} (${groups(g)}, ${bytes(size)}) ${pick(count, {
        one: 'bo premaknjena',
        two: 'bosta premaknjeni',
        few: 'bodo premaknjene',
        other: 'bo premaknjenih',
      })} ${TO[way]}, skupaj s slikami naslovnic ob njih. Vsaka se tik pred tem še enkrat preveri – datoteka, ki se je od iskanja spremenila, ostane.`,
    dedupeKeep: 'ostane',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# skupina brez odločitve ostane nespremenjena.',
        two: '# skupini brez odločitve ostaneta nespremenjeni.',
        few: '# skupine brez odločitve ostanejo nespremenjene.',
        other: '# skupin brez odločitve ostane nespremenjenih.',
      }),
    dedupePartial:
      'Iskanje je bilo preklicano: med knjigami, ki niso prišle na vrsto, je morda boljši izvod.',
    dedupeConfirm: (count, way) => `Premakni ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `${way === 'trash' ? 'V koš' : 'V mapo dvojnikov'} ni bilo premaknjeno nič.`
        : `${pick(count, {
            one: 'Premaknjena # knjiga',
            two: 'Premaknjeni # knjigi',
            few: 'Premaknjene # knjige',
            other: 'Premaknjenih # knjig',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Preklicano – preostalo ostane tam, kjer je.',
    dedupeSkipped: (count) => `Ostale na mestu (${books(count)}):`,
    scriptTitle: 'Izvoz skripta za čiščenje',
    scriptIntro: (count, size) =>
      `Lupinski skript (${copies(count)}, ${bytes(size)}), ki ga preberete in sami zaženete tam, kjer je knjižnica – Comic Commander ga nikoli ne zažene. Pred vsakim korakom znova preveri datoteke.`,
    scriptAction: 'Kaj naredi skript',
    scriptMove: 'Premakne izvode v mapo',
    scriptDelete: 'Trajno izbriše izvode',
    scriptTarget: 'Mapa za izvode',
    scriptTargetHint:
      'Prazna ali že prej uporabljena za to; vnesite pot, ki velja tam, kjer se bo skript izvajal.',
    scriptReplace: 'Zamenjaj začetek poti',
    scriptReplaceHint:
      'Kadar ima knjižnica tam, kjer se skript izvaja, drugo pot – v vsebniku /comics, na gostitelju /mnt/user/Comics.',
    scriptFrom: 'Začetek tukaj',
    scriptTo: 'Začetek tam',
    scriptPreview: 'Prvi koraki',
    scriptPreviewing: 'Ustvarjanje predogleda …',
    scriptMaking: 'Ustvarjanje skripta …',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# pot se začne drugače in ostane nespremenjena.',
        two: '# poti se začneta drugače in ostaneta nespremenjeni.',
        few: '# poti se začnejo drugače in ostanejo nespremenjene.',
        other: '# poti se začne drugače in ostane nespremenjenih.',
      }),
    scriptLeftOut: (count) =>
      `Izpuščeno: ${copies(count)} – imena s kontrolnimi znaki ne morejo biti v skriptu.`,
    scriptSave: 'Shrani …',
    scriptDownload: 'Prenesi',
    scriptStore: 'Shrani na strežnik',
    scriptCopy: 'Kopiraj',
    scriptSaved: (name) => `Shranjeno: ${name}. Zaženete ga z ukazom: sh <datoteka>`,
    scriptStored: (path) =>
      `Shranjeno: ${path} – to je pot v vsebniku; na gostitelju poiščite v mapi, ki je povezana z /config. Tam ga zaženete z ukazom: sh <datoteka>`,
    scriptCopied: 'Kopirano.',
    scriptNotCopied: 'Kopiranje ni uspelo – uporabite datoteko.',
  },
};

export default texts;
