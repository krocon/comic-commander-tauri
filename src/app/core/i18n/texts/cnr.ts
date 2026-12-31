import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('cnr');

const books = (count: number) =>
  pick(count, { one: '# knjiga', few: '# knjige', other: '# knjiga' });
/** After „sa“ (with). */
const withBooks = (count: number) =>
  pick(count, { one: '# knjigom', few: '# knjige', other: '# knjiga' });
/** After „od“ (of). */
const ofBooks = (count: number) =>
  pick(count, { one: '# knjige', few: '# knjige', other: '# knjiga' });
const ofVolumes = (count: number) =>
  pick(count, { one: '# toma', few: '# toma', other: '# tomova' });
const volumes = (count: number) => pick(count, { one: '# tom', few: '# toma', other: '# tomova' });
const folders = (count: number) =>
  pick(count, { one: '# fascikla', few: '# fascikle', other: '# fascikli' });
/** The object of a verb. */
const theFolders = (count: number) =>
  pick(count, { one: '# fasciklu', few: '# fascikle', other: '# fascikli' });
/** After „u“ (in). */
const inFolders = (count: number) =>
  pick(count, { one: '# fascikli', few: '# fascikle', other: '# fascikli' });
const groups = (count: number) => pick(count, { one: '# grupa', few: '# grupe', other: '# grupa' });
/** The object of a verb. */
const theGroups = (count: number) =>
  pick(count, { one: '# grupu', few: '# grupe', other: '# grupa' });
/** After „iz“ (from). */
const fromGroups = (count: number) =>
  pick(count, { one: '# grupe', few: '# grupe', other: '# grupa' });
const copies = (count: number) =>
  pick(count, { one: '# primjerak', few: '# primjerka', other: '# primjeraka' });
const pages = (count: number) =>
  pick(count, { one: '# stranica', few: '# stranice', other: '# stranica' });
const files = (count: number) =>
  pick(count, { one: '# datoteka', few: '# datoteke', other: '# datoteka' });
const yourCall = (count: number) =>
  pick(count, {
    one: '# čeka vašu odluku',
    few: '# čekaju vašu odluku',
    other: '# čeka vašu odluku',
  });

const TO = { trash: 'u korpu za otpatke', move: 'u fasciklu za duplikate' };
const AT = { start: 'na početku', middle: 'u sredini', end: 'na kraju' };

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'upravo sada';
  if (s < 3600) return `prije ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `prije ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
}

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Prikaži u Finder-u';
    case 'explorer':
      return 'Prikaži u Explorer-u';
    default:
      return 'Prikaži u upravljaču datotekama';
  }
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorija ${i + 1}`]),
    ),
    'app.palette': 'Paleta komandi…',
    'app.manageCategories': 'Upravljaj kategorijama…',
    'app.importConfig': 'Uvezi staru konfiguraciju…',
    'app.generateThumbs': 'Napravi sličice…',
    'app.findDuplicates': 'Pronađi duplikate…',
    'app.showDuplicates': 'Prikaži duplikate',
    'app.importBooks': 'Uvezi nove stripove…',
    'app.groupBooks': 'Grupiši nerazvrstane stripove…',
    'app.regroupBooks': 'Pregrupiši stripove…',
    'app.removeEmptyFolders': 'Ukloni prazne fascikle…',
    'app.settings': 'Podešavanja…',
    'app.defaultApp': 'Postavi kao podrazumijevanu za stripove…',
    'app.about': 'O aplikaciji Comic Commander',
    'app.quit': 'Izađi',
    'app.rescan': 'Ponovo skeniraj kategoriju',
    'app.focusMenu': 'Traka menija',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Prikaz: sve knjige',
    'view.mode.series': 'Prikaz: serije',
    'view.mode.folders': 'Prikaz: fascikle',
    'view.look.grid': 'Izgled: mreža',
    'view.look.shelf': 'Izgled: polica',
    'view.look.toggle': 'Promijeni izgled: mreža / polica',
    'view.sizeUp': 'Veće naslovnice',
    'view.sizeDown': 'Manje naslovnice',
    'view.sort.path': 'Redoslijed: fascikla i naziv',
    'view.sort.name': 'Redoslijed: naziv datoteke',
    'view.sort.series': 'Redoslijed: serija i broj',
    'view.sort.date': 'Redoslijed: prvo najnovije',
    'view.sort.size': 'Redoslijed: prvo najveće',
    'view.toTop': 'Na vrh',
    'view.toBottom': 'Na dno',
    'grid.left': 'Kursor ulijevo',
    'grid.right': 'Kursor udesno',
    'grid.up': 'Kursor nagore',
    'grid.down': 'Kursor nadolje',
    'grid.pageUp': 'Stranica nagore',
    'grid.pageDown': 'Stranica nadolje',
    'grid.home': 'Prva knjiga',
    'grid.end': 'Posljednja knjiga',
    'grid.read': 'Čitaj',
    'grid.menu': 'Radnje za knjigu…',
    'grid.escape': 'Obriši filter',
    'grid.levelUp': 'Nivo više',
    'book.openExternal': 'Otvori u podrazumijevanoj aplikaciji',
    'book.download': 'Preuzmi',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtriraj seriju',
    'book.openFolder': 'Otvori fasciklu',
    'book.copyPath': 'Kopiraj putanju',
    'reader.next': 'Sljedeća stranica',
    'reader.prev': 'Prethodna stranica',
    'reader.right': 'Stranica udesno',
    'reader.left': 'Stranica ulijevo',
    'reader.first': 'Prva stranica',
    'reader.last': 'Posljednja stranica',
    'reader.rightEnd': 'Posljednja stranica udesno',
    'reader.leftEnd': 'Posljednja stranica ulijevo',
    'reader.toggleMode': 'Jedna stranica / neprekidno',
    'reader.zoom.width': 'Prilagodi širini',
    'reader.zoom.height': 'Prilagodi visini',
    'reader.zoom.page': 'Cijela stranica',
    'reader.zoom.full': 'Stvarna veličina',
    'reader.zoom.next': 'Sljedeći režim zuma',
    'reader.zoom.prev': 'Prethodni režim zuma',
    'reader.zoomIn': 'Uvećaj',
    'reader.zoomOut': 'Umanji',
    'reader.toggleZoomSlider': 'Prikaži klizač za zum',
    'reader.rotateLeft': 'Rotiraj ulijevo',
    'reader.rotateRight': 'Rotiraj udesno',
    'reader.toggleToolbar': 'Uvijek prikaži traku sa alatkama',
    'reader.toggleRtl': 'Zdesna nalijevo (manga)',
    'reader.fullscreen': 'Cijeli ekran',
    'reader.nextBook': 'Sljedeća knjiga',
    'reader.prevBook': 'Prethodna knjiga',
    'reader.close': 'Nazad na naslovnice',
  },

  errors: {
    not_found: 'Fascikla ne postoji.',
    permission_denied: 'Pristup je odbijen.',
    not_a_directory: 'Ovo nije fascikla.',
    invalid_path: 'Unesite apsolutnu putanju (ili onu koja počinje znakom ~).',
    no_home_directory: 'Nije moguće utvrditi vašu korisničku fasciklu.',
    io: 'Nije moguće pročitati fasciklu.',
    invalid_categories: 'Nije moguće sačuvati kategorije – provjerite unose.',
    invalid_legacy_config: 'Ova datoteka nije konfiguracija stare aplikacije Comic Commander.',
    unknown_category: 'Ova kategorija više ne postoji.',
    archive_error: 'Knjiga je oštećena ili je u formatu koji nije moguće pročitati.',
    archive_too_large: 'Knjiga je prevelika da bi se bezbjedno pročitala.',
    archive_encrypted: 'Knjiga je šifrovana.',
    unsupported_format: 'Ovaj format knjige još nije podržan.',
    unsupported_image: 'Nije moguće pročitati sliku.',
    no_image: 'Knjiga ne sadrži nijednu sliku.',
    timeout: 'Čitanje knjige je trajalo predugo.',
    busy: 'Trenutno ima previše posla – pokušajte ponovo.',
    unknown_book: 'Knjiga više nije na spisku – ponovo skenirajte kategoriju.',
    program_not_found: 'Nije moguće pokrenuti upravljač datotekama.',
    job_running: 'Ovaj zadatak je već u toku.',
    invalid_menu: 'Nije moguće napraviti meni.',
    outside_library: 'Fascikla mora da bude unutar biblioteke na serveru.',
    invalid_settings: 'Ova datoteka nije izvoz podešavanja aplikacije Comic Commander.',
    duplicate_changed:
      'Datoteka je izmijenjena poslije pretrage ili ipak nije istovjetan primjerak – ostala je gdje jeste.',
    trash_failed: 'Nije moguće premjestiti datoteku u korpu za otpatke.',
    already_exists: 'U fascikli za duplikate već postoji datoteka sa ovim nazivom.',
    other_drive:
      'Fascikla za duplikate je na drugom disku – datoteke se samo premještaju, nikad ne kopiraju.',
    read_only: 'Biblioteka je samo za čitanje: ništa nije moguće premjestiti.',
    move_failed: 'Nije moguće premjestiti datoteku.',
    invalid_move_dir:
      'Ova fascikla ne može da primi duplikate. Izaberite praznu fasciklu (ili onu koja je ranije korišćena) koja nije kategorija i ne sadrži nijednu.',
    invalid_import_dir:
      'Nije moguće koristiti fasciklu za uvoz na serveru: mora da postoji, da dozvoljava upis i da ne sadrži nijednu kategoriju.',
    plan_expired: 'Ovaj plan više ne važi – provjerite ponovo.',
    old_set_aside:
      'Stara knjiga je u fascikli za duplikate: nova nije mogla da zauzme njeno mjesto, a staru nije bilo moguće vratiti.',
    moved_partly:
      'Premješten je samo dio fascikle: ostatak je još na starom mjestu. Pogledajte oba mjesta.',
    exports_full: 'Fascikla za skripte na serveru je puna – uklonite stare skripte iz nje.',
    export_too_large: 'Skripta bi bila prevelika. Prvo raščistite dio primjeraka.',
    invalid_export: 'Unesite apsolutne putanje, na primjer /mnt/user/Comics.',
    backend_unavailable: 'Pozadinski servis ne odgovara.',
    unknown: 'Došlo je do greške.',
  },

  settings: {
    title: 'Podešavanja',
    search: 'Pretraži podešavanja',
    searchPlaceholder: 'Pretraži…',
    sectionsLabel: 'Odjeljci',
    sections: {
      general: 'Opšte',
      grid: 'Naslovnice',
      reader: 'Čitač',
      thumbs: 'Sličice',
      storage: 'Keš',
      file: 'Izvoz i uvoz',
    },
    results: (count) =>
      pick(count, {
        one: 'Pronađeno je # podešavanje',
        few: 'Pronađena su # podešavanja',
        other: 'Pronađeno je # podešavanja',
      }),
    noResults: 'Nijedno podešavanje ne odgovara pretrazi.',
    labels: {
      'general.language': 'Jezik',
      'appearance.theme': 'Šema boja',
      'grid.titles': 'Prikaži naziv datoteke ispod svake naslovnice',
      'grid.look': 'Izgled nove kategorije',
      'grid.size': 'Veličina naslovnica nove kategorije',
      'reader.mode': 'Stranice',
      'reader.zoom': 'Zum',
      'reader.rtl': 'Čitaj zdesna nalijevo (manga)',
      'reader.preload': 'Broj unaprijed učitanih stranica',
      'reader.zoomSlider': 'Prikaži klizač za zum',
      'reader.toolbarPinned': 'Uvijek prikaži traku sa alatkama',
      'thumbs.auto': 'Napravi naslovnice koje nedostaju poslije svakog skeniranja',
      'thumbs.threads': 'Broj niti za pravljenje sličica',
      'covers.readSidecars': 'Koristi sličice pored knjiga',
      'covers.writeSidecars': 'Sačuvaj nove naslovnice pored knjiga',
      'covers.cacheLimitMb': 'Keš naslovnica, najviše (MB)',
      'reader.cacheLimitMb': 'Raspakovane stranice, najviše (MB)',
    },
    hints: {
      'general.language': 'Mijenja se odmah, bez ponovnog pokretanja.',
      'appearance.theme':
        '„Tamna“ je šema stare aplikacije Comic Commander; „Papir“ i „Tuš“ su napravljene za stripove.',
      'grid.titles': '',
      'grid.look': 'Kategorija koju ste već otvarali zadržava svoj izgled.',
      'grid.size': 'Kategorija koju ste već otvarali zadržava svoju veličinu.',
      'reader.mode': 'Jedna po jedna stranica ili sve stranice jedna ispod druge.',
      'reader.zoom': 'Kako čitač uklapa stranicu. Pamti se ono što izaberete u čitaču.',
      'reader.rtl': 'Knjige za koje to piše u ComicInfo ionako se čitaju zdesna nalijevo.',
      'reader.preload': 'Sa više stranica listanje je brže, ali se troši više memorije.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Radi neprimjetno u pozadini; isključite ako želite da štedite bateriju i da ne budite NAS.',
      'thumbs.threads':
        '0 bira broj koji odgovara ovom računaru (najviše 4). Veća vrijednost pravi toliko naslovnica istovremeno; tada je potrebno više memorije, a na jednom čvrstom disku može da bude sporije.',
      'covers.readSidecars':
        'Datoteke kao što su „Strip.jpg“ ili „Strip_xl.jpg“ koje je tamo ostavio stari Comic Commander.',
      'covers.writeSidecars':
        'Podrazumijevano je isključeno: Comic Commander ništa ne upisuje u vaše fascikle sa stripovima. Kada je uključeno, svaka nova naslovnica se čuva i pored svoje knjige („Strip.cbz.jpg“) – postojeće datoteke se nikad ne zamjenjuju.',
      'covers.cacheLimitMb': 'Kada je keš pun, prvo se brišu najstarije naslovnice.',
      'reader.cacheLimitMb':
        'Stranice knjiga u formatima 7z i solid RAR raspakuju se jednom, radi čitanja.',
    },
    options: {
      'general.language': { system: 'Kao u sistemu' },
      'appearance.theme': {
        dark: 'Tamna',
        light: 'Svijetla',
        system: 'Kao u sistemu',
        paper: 'Papir',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Mreža', shelf: 'Polica' },
      'grid.size': {
        category: 'Podrazumijevana za kategoriju',
        smallest: 'Najmanja',
        largest: 'Najveća',
      },
      'reader.mode': { single: 'Jedna stranica', continuous: 'Neprekidno' },
      'reader.zoom': {
        width: 'Prilagodi širini',
        height: 'Prilagodi visini',
        page: 'Cijela stranica',
        full: 'Stvarna veličina',
        custom: 'Prilagođeni zum',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'izmijenjeno',
    resetSection: 'Resetuj ovaj odjeljak',
    resetAll: 'Resetuj sva podešavanja',
    resetAllQuestion: 'Želite li da vratite sva podešavanja na podrazumijevane vrijednosti?',
    reset: 'Resetuj',
    cancel: 'Otkaži',
    close: 'Zatvori',
    usageTitle: 'Zauzeće',
    usageLoading: 'Mjerenje…',
    coverUsage: (count, size) => `Naslovnice: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Raspakovane stranice: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Isprazni keš naslovnica',
    clearPages: 'Obriši raspakovane stranice',
    cleared: 'Keš je ispražnjen.',
    clearFailed: 'Nije moguće isprazniti keš.',
    clearWhileJob: 'Trenutno nije moguće – prave se sličice.',
    defaultAppTitle: 'Podrazumijevana aplikacija za stripove',
    defaultAppIntroDirect:
      'Neka se datoteke stripova (.cbz, .cbr, .cb7, .cbt) dvoklikom otvaraju direktno u aplikaciji Comic Commander.',
    defaultAppIntroWindows:
      'Registrujte Comic Commander za datoteke stripova (.cbz, .cbr, .cb7, .cbt). Ako Windows neki format već otvara u drugoj aplikaciji, otvoriće se podešavanja sistema Windows da biste potvrdili promjenu.',
    defaultAppUnavailable:
      'Podrazumijevanu aplikaciju moguće je postaviti samo iz instalirane aplikacije (ne iz lokalne razvojne verzije).',
    defaultAppFormatsLabel: 'Formati stripova',
    defaultAppLoading: 'Provjera trenutne podrazumijevane aplikacije…',
    defaultAppLoadFailed: 'Nije moguće provjeriti trenutnu podrazumijevanu aplikaciju.',
    defaultAppIsDefault: 'Podrazumijevana aplikacija',
    defaultAppOther: (app) => `Trenutno: ${app}`,
    defaultAppNotDefault: 'Nije postavljeno',
    defaultAppUnknown: 'Nepoznato',
    defaultAppAllSet: 'Comic Commander je podrazumijevana aplikacija za sve formate stripova.',
    defaultAppApplyAll: 'Postavi za sve formate stripova',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Postavi za # izabrani format',
        few: 'Postavi za # izabrana formata',
        other: 'Postavi za # izabranih formata',
      }),
    defaultAppOpenSettings: 'Postavi u podešavanjima sistema Windows…',
    defaultAppSelectAll: 'Izaberi sve',
    defaultAppRefresh: 'Provjeri ponovo',
    defaultAppApplied:
      'Comic Commander je sada podrazumijevana aplikacija za izabrane formate stripova.',
    defaultAppOpenedSettings:
      'Registrovano. Potvrdite formate stripova u podešavanjima sistema Windows – status će se osvježiti kada se vratite.',
    defaultAppCancelled: 'Otkazano – podrazumijevana aplikacija nije promijenjena.',
    defaultAppPartial: (failed) => `Neke formate nije bilo moguće promijeniti (${failed}).`,
    defaultAppFailed: (reason) => `Nije moguće postaviti podrazumijevanu aplikaciju: ${reason}`,
    fileIntro:
      'Sva podešavanja u jednoj datoteci – da ih sačuvate ili prenesete na drugi računar. Kategorije i mjesta na kojima ste stali sa čitanjem nijesu uključeni.',
    fileIntroWeb:
      'Sva podešavanja u jednoj datoteci. U pregledaču jezik, boje i čitač pripadaju ovom uređaju, a ograničenja keša serveru.',
    export: 'Izvezi…',
    import: 'Uvezi…',
    exported: (name) => `Sačuvano kao ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Preuzeto je # podešavanje.',
        few: 'Preuzeta su # podešavanja.',
        other: 'Preuzeto je # podešavanja.',
      }),
    importReplaces: 'Uvoz zamjenjuje trenutna podešavanja.',
    chooseFile: 'Datoteka sa podešavanjima',
    warning: {
      broken: (file) =>
        `Datoteka sa podešavanjima je bila oštećena i sklonjena je u stranu${file ? ` (${file})` : ''}. Koriste se podrazumijevane vrijednosti.`,
      unreadable: 'Nije moguće pročitati podešavanja. Promjene se ne čuvaju.',
      newer_version: 'Podešavanja potiču iz novije verzije. Promjene se ne čuvaju.',
      invalid_value: (key) => `Nevažeća vrijednost je odbačena (${key}).`,
      unknown_dropped: 'Nepoznato podešavanje je odbačeno.',
      not_imported:
        '„Sačuvaj nove naslovnice pored knjiga“ nikad se ne preuzima iz datoteke – ako to želite, uključite ovdje.',
      other: 'Došlo je do problema sa podešavanjima.',
    },
    saveFailed: (reason) => `Nije moguće sačuvati podešavanja: ${reason}`,
    dismiss: 'U redu',
  },

  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Nema kategorije',
    manage: 'Upravljaj kategorijama…',
    importOld: 'Uvezi staru konfiguraciju…',
    rescan: 'Ponovo skeniraj',
    cancel: 'Otkaži',
    listLabel: 'Stripovi',
    books,
    updated: (ms, now) => `ažurirano ${ago(ms, now)}`,
    refreshing: 'osvježavanje…',
    stopInfo: 'Zaustavi čitanje ComicInfo podataka (nastavlja se pri sljedećem skeniranju)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Iz knjiga se čitaju serija, broj i autori (ComicInfo.xml) – ' +
      (left === null ? 'preostalo vrijeme još nije poznato' : `preostalo: ${left}`),
    scanning: (count, dirs) => `Skeniranje… ${books(count)} u ${inFolders(dirs)}`,
    cancelled: (count) => `Skeniranje je otkazano – do sada pronađeno: ${books(count)}`,
    unreachable: (ms) => `Fascikla nije dostupna – prikazano je stanje od ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'preskočena # povezana fascikla',
        few: 'preskočene # povezane fascikle',
        other: 'preskočeno # povezanih fascikli',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# nečitljiva fascikla',
        few: '# nečitljive fascikle',
        other: '# nečitljivih fascikli',
      }),
    truncated: 'Previše knjiga – spisak se završava na 500.000.',
    noBooks: (exts) => `U ovoj fascikli nema knjiga tipa ${exts.join(' ')}.`,
    firstStartTitle: 'Još nema kategorija',
    firstStartText:
      'Kategorija je fascikla sa stripovima; skenira se sa svim potfasciklama. Možete da dodate više kategorija.',
    createCategory: 'Napravi kategoriju…',
    useComics: (dir) => `Koristi ${dir}`,
    editCategory: 'Izmijeni kategoriju…',
    configBroken: 'Datoteka sa kategorijama je bila oštećena i sklonjena je u stranu.',
    serverRestarted:
      'Server je ponovo pokrenut – naslovnice i stranice u ovom prozoru su zastarjele.',
    reload: 'Učitaj ponovo',
    settingsProblem: 'Postoji problem sa podešavanjima.',
    openSettings: 'Otvori podešavanja…',
  },

  grid: {
    gridLabel: 'Stripovi',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+mora  -ne smije  "riječi zaredom")',
    filterHint:
      'Riječi: bar jedna od njih. +riječ mora da se pojavi, -riječ ne smije. "više riječi" (ili \'…\'): tačno jedna za drugom.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Obriši filter',
    thumbSize: 'Veličina naslovnica',
    sort: 'Redoslijed',
    sortModes: {
      path: 'Fascikla i naziv',
      name: 'Naziv datoteke',
      series: 'Serija i broj',
      date: 'Prvo najnovije',
      size: 'Prvo najveće',
    },
    views: { flat: 'Sve knjige', series: 'Serije', folders: 'Fascikle' },
    viewLabel: 'Prikaz',
    looks: { grid: 'Mreža', shelf: 'Polica' },
    lookLabel: 'Izgled',
    topOf: { flat: '', series: 'Sve serije', folders: 'Sve fascikle' },
    levelNav: 'Nivo',
    groupLabel: (kind, name, count, total, read) => {
      const series = kind === 'series';
      const all = series ? volumes(total) : books(total);
      const part = `${n(count)} od ${series ? ofVolumes(total) : ofBooks(total)}`;
      return `${series ? 'Serija' : 'Fascikla'} ${name}, ${count === total ? all : part}${
        read ? `, pročitano: ${n(read)}` : ''
      }`;
    },
    groupMenu: (name) => `Radnje za ${name}`,
    openGroup: 'Otvori',
    readGroup: 'Čitaj prvu nepročitanu',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'naziv', folder: 'fascikla' },
    toTop: 'Na vrh',
    toBottom: 'Na dno',
    noMatch: 'Nijedna knjiga ne odgovara filteru.',
    focused: (name, pos, count) => `${name}, ${n(pos)} od ${n(count)}`,
    bookMenu: (name) => `Radnje za ${name}`,
    read: 'Čitaj',
    openExternal: 'Otvori u podrazumijevanoj aplikaciji',
    download: 'Preuzmi',
    reveal: reveal(),
    filterSeries: 'Filtriraj seriju',
    openFolder: 'Otvori fasciklu',
    copyPath: 'Kopiraj putanju',
    copied: 'Putanja je kopirana.',
    notCopied: 'Nije moguće kopirati putanju – pregledač to dozvoljava samo preko HTTPS veze.',
  },

  reader: {
    back: 'Nazad na naslovnice',
    backKey: 'Esc',
    page: (page, count) => `Stranica ${page} od ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Idi na stranicu',
    loading: 'Otvaranje knjige…',
    unpacking: 'Raspakivanje…',
    modeSingle: 'Jedna stranica (S)',
    modeContinuous: 'Neprekidno (S)',
    zoom: 'Zum',
    zoomMode: 'Režim zuma',
    fitWidth: 'Prilagodi širini',
    fitHeight: 'Prilagodi visini',
    fitPage: 'Cijela stranica',
    fullSize: 'Stvarna veličina',
    fullSizeIcon: '1:1',
    custom: 'Prilagođeni zum',
    zoomSlider: 'Prikaži klizač za zum',
    percent: (p) => `${p}%`,
    rotateLeft: 'Rotiraj ulijevo',
    rotateRight: 'Rotiraj udesno',
    toolbarPinned: 'Uvijek prikaži traku sa alatkama',
    zoomIs: (label) => `Zum: ${label}`,
    rotated: (deg) => `Rotirano za ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Zdesna nalijevo (M)',
    mangaFromInfo: 'Zdesna nalijevo – tako piše u knjizi (ComicInfo) (M)',
    fullscreen: 'Cijeli ekran (F11)',
    nextBook: 'Sljedeća knjiga (])',
    prevBook: 'Prethodna knjiga ([)',
    pageFailed: 'Nije moguće prikazati ovu stranicu.',
    retry: 'Pokušaj ponovo',
    bookFailed: 'Nije moguće pročitati ovu knjigu.',
    openExternal: 'Otvori u podrazumijevanoj aplikaciji',
    download: 'Preuzmi',
    readerLabel: (name) => `Čitač: ${name}`,
    firstOfList: 'Ovo je prva knjiga na spisku.',
    lastOfList: 'Ovo je posljednja knjiga na spisku.',
  },

  menus: {
    menuBar: 'Meni',
    file: 'Datoteka',
    view: 'Prikaz',
    category: 'Kategorija',
    read: 'Čitanje',
    help: 'Pomoć',
    order: 'Redoslijed',
    zoom: 'Zum',
    paletteTitle: 'Paleta komandi',
    palettePlaceholder: 'Unesite komandu…',
    paletteEmpty: 'Nijedna komanda ne odgovara.',
    aboutTitle: 'O aplikaciji Comic Commander',
    aboutText:
      'Pregledač stripova za CBZ, CBR, CB7, CBT i PDF – naslovnice u mreži i ugrađeni čitač.',
    version: 'Verzija',
    platform: 'Platforma',
    license: 'Licenca',
    licenseText: 'MIT',
    components: 'Komponente',
    componentsText:
      'Komponente otvorenog koda i njihove licence: THIRD-PARTY-NOTICES.txt (isporučuje se uz aplikaciju)',
    source: 'Izvorni kod',
    close: 'Zatvori',
  },

  categories: {
    manageTitle: 'Upravljanje kategorijama',
    listLabel: 'Kategorije',
    untitled: '(nova kategorija)',
    add: 'Dodaj',
    remove: 'Ukloni',
    moveUp: 'Pomjeri nagore',
    moveDown: 'Pomjeri nadolje',
    importOld: 'Uvezi staru konfiguraciju…',
    title: 'Naziv',
    titlePlaceholder: 'Naziv fascikle ako je prazno',
    folder: 'Fascikla',
    folderPlaceholder: '/putanja/do/stripova ili ~/Comics',
    folderPlaceholderWeb: 'Fascikla na serveru, npr. /comics',
    choose: 'Izaberi…',
    extensions: 'Tipovi datoteka',
    icon: 'Ikona',
    sizes: 'Veličine sličica',
    width: 'Širina',
    height: 'Visina',
    suffix: 'Sufiks sličica',
    suffixHint: 'Sufiks starih datoteka sa sličicama pored knjiga, npr. „_xl“ za „Strip_xl.jpg“.',
    defaultSize: 'Podrazumijevana',
    addSize: 'Dodaj veličinu',
    removeSize: 'Ukloni veličinu',
    initialFilter: 'Početni filter',
    initialFilterHint: 'Koristi se kada se kategorija prvi put otvori.',
    empty:
      'Još nema kategorija. Dodajte jednu ili uvezite konfiguraciju stare aplikacije Comic Commander.',
    save: 'Sačuvaj',
    cancel: 'Otkaži',
    discardQuestion: 'Želite li da odbacite promjene?',
    discard: 'Odbaci',
    keepEditing: 'Nastavi uređivanje',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Izaberite fasciklu.';
        case 'no_extension':
          return 'Izaberite bar jedan tip datoteke.';
        case 'no_size':
          return 'Potrebna je bar jedna veličina sličica.';
        case 'too_many_sizes':
          return 'Najviše pet veličina sličica.';
        case 'size_out_of_range':
          return 'Veličine moraju da budu cijeli brojevi od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufiks ne smije da sadrži / \\ : i može da ima najviše 20 znakova.';
      }
    },
    importTitle: 'Uvoz stare konfiguracije',
    importIntro: (file) => `Kategorije pronađene u datoteci ${file}:`,
    importNone: 'Datoteka ne sadrži nijednu upotrebljivu kategoriju.',
    importColTitle: 'Naziv',
    importColFolder: 'Fascikla',
    importColTypes: 'Tipovi datoteka',
    importColSizes: 'Veličine',
    importColNotes: 'Napomene',
    importSkipped: 'Nije uvezeno:',
    importAdd: 'Dodaj izabrane',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Fascikla nije pronađena (ipak je uvezeno).';
        case 'unsupported_extension':
          return `Tip datoteke ${note.detail ?? ''} nije podržan.`;
        case 'duplicate':
          return 'Već postoji.';
        case 'invalid_dims':
          return `Veličina ${note.detail ?? ''} je izvan opsega 32–2000 px.`;
        case 'invalid_dir':
          return 'Putanja fascikle nije apsolutna.';
        case 'no_extension':
          return 'Nema podržanog tipa datoteke.';
        case 'too_many':
          return 'Dostignuto je ograničenje od 50 kategorija.';
      }
    },
  },

  folders: {
    label: 'Fascikle na serveru',
    roots: 'Biblioteka',
    listLabel: (path) => `Fascikle u ${path}`,
    up: 'Nivo više',
    open: 'Otvori',
    use: 'Koristi ovu fasciklu',
    close: 'Zatvori',
    loading: 'Učitavanje…',
    empty: 'Ovdje nema fascikli.',
    truncated: 'Prikazano je samo prvih 2.000 fascikli.',
  },

  jobs: {
    thumbsTitle: 'Pravljenje sličica',
    thumbsIntro:
      'Pravi naslovnice koje nedostaju, u svim veličinama, tako da se mreža pomjera bez čekanja. Aplikaciju i dalje možete da koristite, a ovaj prozor možete da zatvorite.',
    scope: 'Kategorije',
    allCategories: 'Sve kategorije',
    start: 'Pokreni',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Otkaži',
    close: 'Zatvori',
    again: 'Pokreni ponovo',
    counting: (found, existing) =>
      `Prebrojavanje… nedostaje: ${n(found)}, već postoji: ${n(existing)}`,
    progressLabel: 'Napredak',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Napravljeno',
    skipped: 'Bez slike',
    errors: 'Greške',
    elapsed: 'Proteklo',
    remaining: 'Preostalo',
    current: 'Trenutno',
    paused: 'Pauzirano',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Napravljena je # sličica.',
        few: 'Napravljene su # sličice.',
        other: 'Napravljeno je # sličica.',
      }),
    cancelledMessage: (generated) => `Otkazano – do sada napravljeno: ${n(generated)}.`,
    nothingToDo: 'Sve naslovnice već postoje.',
    errorListTitle: (count) => `Knjige sa greškom (${n(count)})`,
    toolbar: (percent) => `Sličice ${percent}%`,
    toolbarCounting: 'Sličice: prebrojavanje…',
    menuItem: 'Napravi sličice…',
  },

  filing: {
    title: {
      imports: 'Uvoz novih stripova',
      loose: 'Grupisanje nerazvrstanih stripova',
      empty: 'Uklanjanje praznih fascikli',
      regroup: 'Pregrupisavanje stripova',
    },
    intro: {
      imports: 'Pregleda knjige u fascikli za uvoz i za svaku predlaže mjesto.',
      loose:
        'Traži knjige koje se nalaze van fascikli biblioteke, kao i tomove od kojih je svaki u svojoj fascikli („Godzilla 01“, „Godzilla 02“), i predlaže fasciklu.',
      empty: 'Traži fascikle u kojima nema nijedne datoteke.',
      regroup:
        'Postavlja fascikle serija u drugi raspored. Premještaju se cijele fascikle, sa svim što je u njima; nazivi ostaju isti.',
    },
    nothingChanges: 'Ništa se ne mijenja dok to ne potvrdite.',
    importFolder: (dir) => `Fascikla za uvoz: ${dir}`,
    look: 'Provjeri',
    lookAgain: 'Provjeri ponovo',
    lookCancelled: 'Otkazano – ništa nije promijenjeno.',
    keptPlan:
      'Ovaj plan je napravljen prije učitavanja stranice. Provjerite ponovo da biste obuhvatili i novije knjige.',
    step: {
      listing: 'Pravljenje spiska knjiga…',
      reading: 'Čitanje novih knjiga…',
      comparing: 'Poređenje sa bibliotekom…',
      planning: 'Izbor fascikli…',
      folders: 'Traženje praznih fascikli…',
      filing: 'Premještanje…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} od ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Napredak',
    paused: 'Pauzirano',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Otkaži',
    close: 'Zatvori',
    nothing: {
      imports: 'U fascikli za uvoz nema knjiga.',
      loose: 'Sve knjige su u fasciklama biblioteke.',
      empty: 'Nema praznih fascikli.',
      regroup: 'Sve fascikle serija su već u ovom rasporedu.',
    },
    layoutLabel: 'Nove fascikle',
    layout: {
      auto: 'Kao u biblioteci',
      letters2: 'a/ab/Serija',
      letters1: 'a/Serija',
      series: 'Serija',
      flat: 'Bez fascikli',
    },
    proposed: (shape) =>
      `Biblioteka nema fascikle iz kojih bi se vidio raspored. Predlog: ${shape} – iznad možete da izaberete drugi.`,
    order: (branches) => `Prepoznati raspored: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Novi primjerci postojećih knjiga',
    discard: {
      delete: 'Trajno izbriši',
      move: 'Premjesti u fasciklu za duplikate',
    },
    why: {
      new: 'Nove',
      copy: 'Već u biblioteci',
      better: 'Bolje od onih u biblioteci',
      askCopy: 'Možda već u biblioteci',
      askBranch: 'Gdje pripadaju?',
      taken: 'Druga datoteka tamo već ima taj naziv',
      noSeries: 'Naziv ne otkriva seriju',
      unreadable: 'Nije moguće pročitati',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zauzimaju mjesto starih, koje se premještaju u fasciklu za duplikate.',
      askCopy: 'Sa njima se ništa ne dešava dok nešto ne izaberete.',
      askBranch: 'Sa njima se ništa ne dešava dok nešto ne izaberete.',
      taken: 'Ostaju gdje jesu.',
      noSeries: 'Stavite ih u fasciklu sa nazivom serije i provjerite ponovo.',
      unreadable: 'Ostaju gdje jesu.',
    },
    needsDuplicates:
      'Samo server sa fasciklom za duplikate (CC_DUPLICATES_MOVE_DIR) može da zamijeni knjigu.',
    allTo: 'Sve ove',
    pages,
    sameAs: (path) => `isto kao ${path}`,
    maybeSameAs: (path) => `slično kao ${path}`,
    whatWith: (name) => `Šta se dešava sa: ${name}`,
    stay: 'Ostavi gdje jeste',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nova fascikla)' : ''}`,
    discardIt: { delete: 'Izbriši', move: 'U duplikate' },
    replaceIt: 'Zamijeni staru',
    showMore: (count) => `Prikaži još ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Još # dolazi na red pri sljedećoj provjeri.',
        few: 'Još # dolaze na red pri sljedećoj provjeri.',
        other: 'Još # dolazi na red pri sljedećoj provjeri.',
      }),
    unseen: (count) =>
      `Knjige u biblioteci bez poznate naslovnice: ${n(count)}. Njihov drugi primjerak prepoznaje se samo po nazivu. Pomaže „Napravi sličice“.`,
    mountPoints:
      'I mjesto diska koji trenutno nije montiran izgleda prazno: provjerite da li je neko takvo na spisku.',
    folderCount: (count) => `Prazno, zajedno sa praznim potfasciklama: ${folders(count)}`,
    emptyToo: 'Uklanjaju se i prazne fascikle.',
    intoSeries: 'U fasciklu svoje serije',
    merges: 'Fascikle iste serije',
    mergesHint:
      'Njihove knjige idu u jednu fasciklu; knjiga čiji je naziv fajla tamo zauzet ostaje gdje jeste.',
    nearly: 'Možda ista serija',
    seriesHint:
      'Izaberite knjige jedne serije i upišite njen naziv: idu u njenu fasciklu – postojeću ili novu.',
    seriesName: 'Naziv serije',
    giveSeries: 'Dodijeli',
    clearSeries: 'Poništi dodjelu',
    filterBooks: 'Filtriraj knjige',
    lastBooks: (count, when) => `Posljednji put: ${books(count)}, ${when}.`,
    undoingBooks: 'Knjige se vraćaju tamo odakle su posljednji put premještene.',
    regroupHint: (command: string) =>
      `Knjige iste serije se ovdje ne spajaju. To radi „${command}“.`,
    areaLabel: 'Dio biblioteke',
    wholeCategory: 'Cijela kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Novi raspored',
    chooseShape: 'Izaberite',
    askShape:
      'Izaberite novi raspored: zatim se prikazuje spisak fascikli, prije nego što se bilo šta premjesti.',
    lastRun: (count, area, shape, when) =>
      `Posljednji put: ${folders(count)}${area ? ` iz ${area}` : ''} u raspored ${shape}, ${when}.`,
    undo: 'Opozovi…',
    undoing: 'Fascikle se vraćaju tamo odakle su posljednji put premještene.',
    notBack: 'Ne vraćaj',
    nothingBack: 'Ništa od posljednjeg premještanja nije moguće vratiti.',
    filterFolders: 'Filtriraj fascikle',
    allFolders: 'Sve',
    moveFolder: (from, to) => `Premjesti ${from} u ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tamo već nešto postoji, pa fascikla ostaje`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nijedna fascikla nije izabrana.'
        : `Za premještanje: ${folders(count)} sa ${withBooks(bookCount)}`,
    regroupStays: 'Šta ostaje kako jeste',
    there: (count) =>
      pick(count, {
        one: '# fascikla je već na svom mjestu',
        few: '# fascikle su već na svom mjestu',
        other: '# fascikli je već na svom mjestu',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nerazvrstana knjiga',
        few: '# nerazvrstane knjige',
        other: '# nerazvrstanih knjiga',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# druga fascikla',
        few: '# druge fascikle',
        other: '# drugih fascikli',
      })} sa ${withBooks(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Premještena je # fascikla serije.',
        few: 'Premještene su # fascikle serija.',
        other: 'Premješteno je # fascikli serija.',
      }),
    emptyGone: (count) => `Uklonjeno praznih fascikli: ${n(count)}.`,
    skippedFolders: (count) => `Ostalo gdje jeste: ${folders(count)}`,
    unknownFolder: 'Fascikla',
    folderBecause: {
      already_exists: 'Tamo već postoji nešto sa ovim nazivom.',
      not_found: 'Fascikla više ne postoji.',
      plan_expired: 'Fascikla je izmijenjena poslije provjere.',
      other_drive: 'Prešla bi na drugi disk – fascikle se samo premještaju, nikad ne kopiraju.',
      move_failed: 'Nije moguće premjestiti fasciklu.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `Za razvrstavanje: ${books(file)}${newFolders ? ` (novo: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `Za zamjenu: ${books(replace)}` : '',
        stay ? `Ostaje: ${books(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# novi primjerak se trajno briše iz fascikle za uvoz.',
        few: '# nova primjerka se trajno brišu iz fascikle za uvoz.',
        other: '# novih primjeraka se trajno briše iz fascikle za uvoz.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# novi primjerak se premješta u fasciklu za duplikate.',
        few: '# nova primjerka se premještaju u fasciklu za duplikate.',
        other: '# novih primjeraka se premješta u fasciklu za duplikate.',
      }),
    apply: {
      books: 'Izvrši',
      regroup: 'Premjesti fascikle',
      back: 'Vrati nazad',
      folders: (count) => `Ukloni ${theFolders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Razvrstano: ${books(filed)}`,
        replaced ? `zamijenjeno: ${n(replaced)}` : '',
        discarded ? `odbačeno: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Uklonjeno: ${folders(count)}.`,
    foldersLeft: (count) => `Više nije prazno, pa ostaje: ${folders(count)}.`,
    stopped: 'Otkazano – ostatak nije dirnut.',
    coversLeft: (count) =>
      pick(count, {
        one: '# slika naslovnice nije mogla da se premjesti uz knjigu.',
        few: '# slike naslovnica nijesu mogle da se premjeste uz knjige.',
        other: '# slika naslovnica nije moglo da se premjesti uz knjige.',
      }),
    skipped: (count) => `Ostalo gdje jeste: ${books(count)}`,
    unknownBook: 'Knjiga',
    skippedBecause: {
      already_exists: 'Već postoji datoteka sa ovim nazivom.',
      duplicate_changed: 'Datoteka je izmijenjena poslije provjere ili ipak nije drugi primjerak.',
      other_drive: 'Na drugom je disku – datoteke se samo premještaju, nikad ne kopiraju.',
    },
    toolbar: (percent) => (percent === null ? 'Razvrstavanje…' : `Razvrstavanje ${percent}%`),
  },

  duplicates: {
    find: 'Pronađi duplikate…',
    findTitle: 'Traženje duplikata',
    intro: (category) =>
      `Traži knjige u kategoriji „${category}“ koje postoje dvaput: ista datoteka, isti tom u drugom skenu, datoteci ili formatu, ili isti naziv.`,
    noCategory: 'Prvo otvorite kategoriju sa knjigama.',
    stages: 'Šta se traži',
    stageIdentical: 'Istovjetne datoteke (uvijek)',
    stageSimilar: 'Iste prve stranice u drugoj datoteci ili drugom formatu',
    stageScan: 'Isti tom u drugom skenu – poredi sve stranice vjerovatnih kandidata',
    stageName: 'Isti naziv (Strip 01 / Strip 1) – predlog koji vi potvrđujete',
    markSimilar:
      'Odmah označi za uklanjanje primjerke sa istim stranicama (inače samo istovjetne datoteke – ostale potvrđujete za svaku grupu)',
    markScan:
      'Označi i drugi sken istog toma ako se poklapa bar 90% stranica (samo unutar iste fascikle najvišeg nivoa, nikad onaj sa većim stranicama; crno-bijelo izdanje ili drugi jezik mogu da izgledaju isto)',
    scope: 'Gdje se traži',
    scopeAll: (count) => `Cijela kategorija (${books(count)})`,
    scopePart: (name, count) => `Samo „${name}“ (${books(count)})`,
    threshold: 'Koliko prve stranice moraju da budu slične',
    thresholds: { strict: 'Veoma slične', normal: 'Normalno', loose: 'Približno' },
    rulesTitle: 'Koji primjerak ostaje',
    rulesHint: 'Odozgo nadolje: odlučuje prvo pravilo po kojem se primjerci razlikuju.',
    rule: {
      complete: 'Bez stranica koje nedostaju',
      noCopyName: 'Naziv bez oznake kopije',
      nameStyle: 'Željeni stil naziva',
      format: 'Željeni format',
      resolution: 'Veće stranice (od 15%)',
      noExtras: 'Bez dodatnih stranica na početku ili kraju',
      pages: 'Više stranica',
      shortestPath: 'Kraća putanja',
      largerFile: 'Veća datoteka',
      newest: 'Najnoviji',
      oldest: 'Najstariji',
      hasComicInfo: 'Sa ComicInfo podacima',
      sameBytes: 'Prva od istovjetnih datoteka',
      preferred: 'Onaj iz biblioteke',
    },
    nameStyle: 'Stil naziva',
    nameStyles: {
      underscores: 'Sa donjim crtama (Asterix_01)',
      spaces: 'Sa razmacima (Asterix 01)',
    },
    ruleUp: (name) => `Pomjeri „${name}“ nagore`,
    ruleDown: (name) => `Pomjeri „${name}“ nadolje`,
    formatOrder: 'Formati, željeni na prvom mjestu',
    formatUp: (name) => `Daj veću prednost formatu ${name}`,
    start: 'Traži',
    again: 'Traži ponovo',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Otkaži',
    close: 'Zatvori',
    show: (count) => `Prikaži ${theGroups(count)}`,
    phase: {
      listing: 'Pravljenje spiska knjiga…',
      hashing: 'Poređenje datoteka…',
      fingerprinting: 'Poređenje prvih stranica…',
      scanning: 'Poređenje svih stranica kandidata…',
      grouping: 'Sređivanje rezultata…',
    },
    starting: 'Pokretanje…',
    progressLabel: 'Napredak',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pauzirano',
    none: 'Nijesu pronađeni duplikati.',
    found: (g, b) => `Pronađeno: ${groups(g)} sa ${withBooks(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`bez provjere istog sadržaja: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`nije otvoreno: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['drugi skenovi nijesu traženi'] : []),
        ...(left.scanning ? [`nije upoređeno stranicu po stranicu: ${books(left.scanning)}`] : []),
      ];
      return `Pretraga je otkazana – rezultat nije potpun${parts.length ? ` (${parts.join('; ')})` : ''}. Ponovna pretraga se nastavlja odatle.`;
    },
    duration: (time) => `Trajanje ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} od ${n(of)} · Trajanje ${time}${left === null ? '' : ` · još ${left} u ovoj fazi`}`,
    about: (minutes) => {
      if (minutes < 1) return 'manje od jednog minuta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `oko ${m} min` : m === 0 ? `oko ${h} h` : `oko ${h} h ${m} min`;
    },
    truncatedNote: 'Više od 200.000 knjiga – ostatak nije pregledan.',
    notComparable: (count) =>
      pick(count, {
        one: '# knjiga nije mogla da se uporedi po stranicama (jednobojna naslovna stranica).',
        few: '# knjige nijesu mogle da se uporede po stranicama (jednobojna naslovna stranica).',
        other: '# knjiga nije moglo da se uporedi po stranicama (jednobojna naslovna stranica).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# knjiga nije mogla da se uporedi stranicu po stranicu (manje od 5 stranica, prevelika ili oštećena).',
        few: '# knjige nijesu mogle da se uporede stranicu po stranicu (manje od 5 stranica, prevelike ili oštećene).',
        other:
          '# knjiga nije moglo da se uporedi stranicu po stranicu (manje od 5 stranica, prevelike ili oštećene).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: '# knjiga nije mogla da se pročita.',
        few: '# knjige nijesu mogle da se pročitaju.',
        other: '# knjiga nije moglo da se pročita.',
      }),
    cachePartly:
      'Pretraga nije mogla da zapamti sve što je pročitala – sljedeća će neke knjige čitati ponovo.',
    cacheNone: 'Pretraga nije mogla da sačuva ono što je pročitala – sljedeća počinje iz početka.',
    toolbarDone: (g) => `Duplikati: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Duplikati…' : `Duplikati ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikati · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} za uklanjanje iz ${fromGroups(from)} (${bytes(size)})`,
    suggested: yourCall,
    groupPlan: (remove, open) =>
      `1 ostaje, ${n(remove)} za uklanjanje${open ? `, ${yourCall(open)}` : ''}`,
    undecided: (count) => `neodlučeno: ${n(count)}`,
    groupsLabel: 'Grupe',
    copiesLabel: (pos, count, kind) => `Grupa ${n(pos)} od ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'odlučeno',
    groupUndecided: 'neodlučeno',
    groupNothing: 'nema šta da se ukloni',
    groupShown: 'samo za uvid',
    onlyShown: (count) => `${n(count)} samo za uvid`,
    kind: {
      identical: 'istovjetno',
      scan: 'isti tom',
      similar: 'iste prve stranice',
      contained: 'jedno sadržano u drugom',
      partial: 'djelimično isto',
      name: 'isti naziv',
    },
    state: {
      keep: 'Ostaje',
      remove: 'Uklanja se',
      suggested: 'Duplikat? – vi odlučujete',
      same: 'Ista datoteka (drugi naziv)',
      open: 'Neodlučeno',
      shown: 'Nije duplikat – samo za uvid',
    },
    reason: (rule) => `razlog: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vaš izbor',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `iznutra je ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} po stranici`,
    brokenPages: (count) =>
      pick(count, {
        one: '# nečitljiva stranica',
        few: '# nečitljive stranice',
        other: '# nečitljivih stranica',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medijana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% stranica nalazi se i u ${name === null ? 'primjerku koji ostaje' : `knjizi „${name}“`}`,
    containedIn: (name) => `sadržano u „${name}“`,
    contains: (name) => `sadrži „${name}“`,
    samePages: 'sve stranice su iste',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} samo ovdje, ${AT[at]}`;
      if (mine === 0) {
        return `${pick(theirs, {
          one: 'ovdje nedostaje # stranica',
          few: 'ovdje nedostaju # stranice',
          other: 'ovdje nedostaje # stranica',
        })}, ${AT[at]}`;
      }
      if (mine === theirs) {
        return `${pick(mine, {
          one: '# stranica se razlikuje',
          few: '# stranice se razlikuju',
          other: '# stranica se razlikuje',
        })} ${AT[at]}`;
      }
      return `${pages(mine)} ovdje, ${n(theirs)} tamo, ${AT[at]}`;
    },
    moreGaps: (count) =>
      pick(count, { one: 'i još # razlika', few: 'i još # razlike', other: 'i još # razlika' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referenca' : `razlikuje se za ${d} od 64`),
    links: (count) =>
      pick(count, {
        one: '# naziv za ovu datoteku',
        few: '# naziva za ovu datoteku',
        other: '# naziva za ovu datoteku',
      }),
    keepThis: 'Zadrži ovaj',
    mark: 'Ukloni',
    unmark: 'Ne uklanjaj',
    read: 'Čitaj',
    applyRules: 'Primijeni pravila',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Raščisti…'
        : `Raščisti ${copies(count)} iz ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Više…',
    less: 'Manje',
    advanced: 'Napredno: šta se traži i koji primjerak ostaje',
    script: 'Izvezi skriptu…',
    rules: 'Pravila…',
    help: 'Enter zadržava primjerak, razmaknica ga označava, a Delete raščišćava označene primjerke.',
    webNote:
      'Enter zadržava primjerak, a razmaknica ga označava. Ovaj server nema fasciklu za duplikate: izvezite skriptu i sami je pokrenite ili mu odredite fasciklu (uputstvo za server, „Cleaning up duplicates“).',
    empty: 'Nema više duplikata.',
    dedupeTitle: { trash: 'Raščišćavanje duplikata', move: 'Premještanje u fasciklu za duplikate' },
    wayLegend: 'Kuda',
    wayTrash: 'U korpu za otpatke',
    wayMove: 'U fasciklu za duplikate',
    wayFolder: (path) => `Fascikla: ${path}`,
    wayNoFolder: 'Fascikla još nije izabrana.',
    wayFolderHint:
      'Prazna fascikla na istom disku. Putanja unutar kategorije se zadržava, skeniranje preskače ovu fasciklu, a praznite je vi.',
    chooseFolder: 'Izaberi fasciklu…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# knjiga nije uključena',
        few: '# knjige nijesu uključene',
        other: '# knjiga nije uključeno',
      })}: server premješta samo primjerke sa istim bajtovima ili sa potpuno istim stranicama.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# slika naslovnice pored njih nije mogla da se premjesti.',
        few: '# slike naslovnica pored njih nijesu mogle da se premjeste.',
        other: '# slika naslovnica pored njih nije moglo da se premjesti.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} iz ${fromGroups(g)} ${pick(count, {
        one: 'premješta se',
        few: 'premještaju se',
        other: 'premješta se',
      })} ${TO[way]} (${bytes(size)}), zajedno sa slikama naslovnica pored njih. Svaka se neposredno prije toga ponovo provjerava – datoteka koja je izmijenjena poslije pretrage ostaje.`,
    dedupeKeep: 'ostaje',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupa bez odluke ostaje kakva jeste.',
        few: '# grupe bez odluke ostaju kakve jesu.',
        other: '# grupa bez odluke ostaje kako jeste.',
      }),
    dedupePartial:
      'Pretraga je otkazana: među knjigama koje nije pregledala možda postoji bolji primjerak.',
    dedupeConfirm: (count, way) => `Premjesti ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ništa nije premješteno ${TO[way]}.`
        : `${pick(count, {
            one: 'Premještena je # knjiga',
            few: 'Premještene su # knjige',
            other: 'Premješteno je # knjiga',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Otkazano – ostatak ostaje gdje jeste.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# knjiga je ostala gdje jeste:',
        few: '# knjige su ostale gdje jesu:',
        other: '# knjiga je ostalo gdje jeste:',
      }),
    scriptTitle: 'Izvoz skripte za raščišćavanje',
    scriptIntro: (count, size) =>
      `Shell skripta za ${copies(count)} (${bytes(size)}) koju sami pročitate i pokrenete tamo gdje se nalazi biblioteka – Comic Commander je nikad ne pokreće sam. Svaki korak ponovo provjerava datoteke.`,
    scriptAction: 'Šta skripta radi',
    scriptMove: 'Premješta primjerke u fasciklu',
    scriptDelete: 'Trajno briše primjerke',
    scriptTarget: 'Fascikla za primjerke',
    scriptTargetHint:
      'Prazna ili već korišćena za ovo, sa putanjom koja važi tamo gdje se skripta pokreće.',
    scriptReplace: 'Zamijeni početak putanja',
    scriptReplaceHint:
      'Kada se biblioteka drugačije zove tamo gdje se skripta pokreće – u kontejneru /comics, na hostu /mnt/user/Comics.',
    scriptFrom: 'Početak ovdje',
    scriptTo: 'Početak tamo',
    scriptPreview: 'Prvi koraci',
    scriptPreviewing: 'Izrada pregleda…',
    scriptMaking: 'Izrada skripte…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# putanja počinje drugačije i ostaje nepromijenjena.',
        few: '# putanje počinju drugačije i ostaju nepromijenjene.',
        other: '# putanja počinje drugačije i ostaje nepromijenjeno.',
      }),
    scriptLeftOut: (count) =>
      `Izostavljeno: ${copies(count)} – nazivi sa kontrolnim znakovima ne mogu da stoje u skripti.`,
    scriptSave: 'Sačuvaj…',
    scriptDownload: 'Preuzmi',
    scriptStore: 'Sačuvaj na serveru',
    scriptCopy: 'Kopiraj',
    scriptSaved: (name) => `Sačuvano: ${name}. Pokrenite je komandom: sh <datoteka>`,
    scriptStored: (path) =>
      `Sačuvano: ${path} – to je putanja u kontejneru; na hostu pogledajte u fascikli koja je mapirana na /config. Tamo je pokrenite komandom: sh <datoteka>`,
    scriptCopied: 'Kopirano.',
    scriptNotCopied: 'Kopiranje nije uspjelo – koristite datoteku.',
  },
};

export default texts;
