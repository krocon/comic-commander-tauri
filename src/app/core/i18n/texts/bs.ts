import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('bs');

const books = (count: number) =>
  pick(count, { one: '# knjiga', few: '# knjige', other: '# knjiga' });
const booksGen = (count: number) =>
  pick(count, { one: '# knjige', few: '# knjige', other: '# knjiga' });
const folders = (count: number) =>
  pick(count, { one: '# folder', few: '# foldera', other: '# foldera' });
const foldersLoc = (count: number) =>
  pick(count, { one: '# folderu', few: '# foldera', other: '# foldera' });
const pages = (count: number) =>
  pick(count, { one: '# stranica', few: '# stranice', other: '# stranica' });
const groups = (count: number) => pick(count, { one: '# grupa', few: '# grupe', other: '# grupa' });
const groupsAcc = (count: number) =>
  pick(count, { one: '# grupu', few: '# grupe', other: '# grupa' });
const groupsGen = (count: number) =>
  pick(count, { one: '# grupe', few: '# grupe', other: '# grupa' });
const copies = (count: number) =>
  pick(count, { one: '# primjerak', few: '# primjerka', other: '# primjeraka' });

/** „maloprije“, „prije 3 min“, „prije 2 h“, else date and time. */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'maloprije';
  if (s < 3600) return `prije ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `prije ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
};

const REVEAL = {
  finder: 'Prikaži u Finderu',
  explorer: 'Prikaži u Exploreru',
  other: 'Prikaži u upravitelju fajlova',
}[fileManager()];

const TO = { trash: 'u korpu za otpatke', move: 'u folder za duplikate' };
const AT = { start: 'na početku', middle: 'u sredini', end: 'na kraju' };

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
    'app.groupBooks': 'Grupiši nesvrstane stripove…',
    'app.regroupBooks': 'Pregrupiši stripove…',
    'app.removeEmptyFolders': 'Ukloni prazne foldere…',
    'app.settings': 'Postavke…',
    'app.defaultApp': 'Postavi kao zadanu aplikaciju za stripove…',
    'app.about': 'O aplikaciji Comic Commander',
    'app.quit': 'Izađi',
    'app.rescan': 'Ponovo skeniraj kategoriju',
    'app.focusMenu': 'Traka menija',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Prikaz: sve knjige',
    'view.mode.series': 'Prikaz: serijali',
    'view.mode.folders': 'Prikaz: folderi',
    'view.look.grid': 'Izgled: mreža',
    'view.look.shelf': 'Izgled: polica',
    'view.look.toggle': 'Promijeni: mreža / polica',
    'view.sizeUp': 'Veće naslovnice',
    'view.sizeDown': 'Manje naslovnice',
    'view.sort.path': 'Poredak: folder i naziv',
    'view.sort.name': 'Poredak: naziv fajla',
    'view.sort.series': 'Poredak: serijal i broj',
    'view.sort.date': 'Poredak: najnovije prvo',
    'view.sort.size': 'Poredak: najveće prvo',
    'view.toTop': 'Na vrh',
    'view.toBottom': 'Na dno',
    'grid.left': 'Kursor lijevo',
    'grid.right': 'Kursor desno',
    'grid.up': 'Kursor gore',
    'grid.down': 'Kursor dolje',
    'grid.pageUp': 'Stranica gore',
    'grid.pageDown': 'Stranica dolje',
    'grid.home': 'Prva knjiga',
    'grid.end': 'Posljednja knjiga',
    'grid.read': 'Čitaj',
    'grid.menu': 'Radnje za knjigu…',
    'grid.escape': 'Obriši filter',
    'grid.levelUp': 'Nivo više',
    'book.openExternal': 'Otvori zadanom aplikacijom',
    'book.download': 'Preuzmi',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtriraj po serijalu',
    'book.openFolder': 'Otvori folder',
    'book.copyPath': 'Kopiraj putanju',
    'reader.next': 'Sljedeća stranica',
    'reader.prev': 'Prethodna stranica',
    'reader.right': 'Stranica desno',
    'reader.left': 'Stranica lijevo',
    'reader.first': 'Prva stranica',
    'reader.last': 'Posljednja stranica',
    'reader.rightEnd': 'Skroz desno',
    'reader.leftEnd': 'Skroz lijevo',
    'reader.toggleMode': 'Po jedna stranica / u nizu',
    'reader.zoom.width': 'Uklopi po širini',
    'reader.zoom.height': 'Uklopi po visini',
    'reader.zoom.page': 'Uklopi stranicu',
    'reader.zoom.full': 'Puna veličina',
    'reader.zoom.next': 'Sljedeći način zumiranja',
    'reader.zoom.prev': 'Prethodni način zumiranja',
    'reader.zoomIn': 'Uvećaj',
    'reader.zoomOut': 'Umanji',
    'reader.toggleZoomSlider': 'Prikaži klizač za zumiranje',
    'reader.rotateLeft': 'Rotiraj ulijevo',
    'reader.rotateRight': 'Rotiraj udesno',
    'reader.toggleToolbar': 'Uvijek prikaži alatnu traku',
    'reader.toggleRtl': 'S desna nalijevo (manga)',
    'reader.fullscreen': 'Cijeli ekran',
    'reader.nextBook': 'Sljedeća knjiga',
    'reader.prevBook': 'Prethodna knjiga',
    'reader.close': 'Nazad na naslovnice',
  },
  errors: {
    not_found: 'Folder ne postoji.',
    permission_denied: 'Pristup je odbijen.',
    not_a_directory: 'Ovo nije folder.',
    invalid_path: 'Unesite punu putanju (ili putanju koja počinje sa ~).',
    no_home_directory: 'Vaš korisnički folder nije pronađen.',
    io: 'Folder se ne može pročitati.',
    invalid_categories: 'Kategorije se ne mogu sačuvati – provjerite šta ste unijeli.',
    invalid_legacy_config: 'Ovaj fajl nije konfiguracija starog Comic Commandera.',
    unknown_category: 'Ova kategorija više ne postoji.',
    archive_error: 'Knjiga je oštećena ili joj se format ne može pročitati.',
    archive_too_large: 'Knjiga je prevelika da bi se mogla sigurno pročitati.',
    archive_encrypted: 'Knjiga je šifrovana.',
    unsupported_format: 'Ovaj format knjige još nije podržan.',
    unsupported_image: 'Slika se ne može pročitati.',
    no_image: 'U knjizi nema nijedne slike.',
    timeout: 'Čitanje knjige je trajalo predugo.',
    busy: 'Trenutno ima previše posla – pokušajte ponovo.',
    unknown_book: 'Knjiga više nije na listi – ponovo skenirajte kategoriju.',
    program_not_found: 'Upravitelj fajlova se ne može pokrenuti.',
    job_running: 'Ovaj zadatak je već pokrenut.',
    invalid_menu: 'Meni se ne može napraviti.',
    outside_library: 'Folder mora biti u biblioteci servera.',
    invalid_settings: 'Ovaj fajl ne sadrži izvezene postavke Comic Commandera.',
    duplicate_changed:
      'Fajl se od pretrage promijenio ili ipak nije potpuno ista kopija – ostavljen je gdje jeste.',
    trash_failed: 'Fajl se ne može premjestiti u korpu za otpatke.',
    already_exists: 'U folderu za duplikate već ima fajl s ovim nazivom.',
    other_drive:
      'Folder za duplikate je na drugom disku – fajlovi se samo premještaju, nikada ne kopiraju.',
    read_only: 'Biblioteka se može samo čitati: ništa se ne može premjestiti.',
    move_failed: 'Fajl se ne može premjestiti.',
    invalid_move_dir:
      'Ovaj folder ne može primati duplikate. Odaberite prazan folder (ili onaj koji ste već koristili) koji nije kategorija i u kojem nema kategorija.',
    invalid_import_dir:
      'Folder za uvoz na serveru se ne može koristiti: mora postojati, u njega se mora moći pisati i u njemu ne smije biti kategorija.',
    plan_expired: 'Ovaj plan više ne važi – pogledajte ponovo.',
    old_set_aside:
      'Stara knjiga je u folderu za duplikate: nova nije mogla doći na njeno mjesto, a stara se nije mogla vratiti.',
    moved_partly:
      'Premješten je samo dio foldera: ostatak je još na starom mjestu. Pogledajte oba mjesta.',
    exports_full: 'Folder za skripte na serveru je pun – uklonite stare skripte iz njega.',
    export_too_large: 'Skripta bi bila prevelika. Prvo počistite dio primjeraka.',
    invalid_export: 'Unesite pune putanje, npr. /mnt/user/Comics.',
    backend_unavailable: 'Pozadinski servis ne odgovara.',
    unknown: 'Nešto nije u redu.',
  },
  settings: {
    title: 'Postavke',
    search: 'Pretraži postavke',
    searchPlaceholder: 'Pretraži…',
    sectionsLabel: 'Odjeljci',
    sections: {
      general: 'Opće',
      grid: 'Naslovnice',
      reader: 'Čitač',
      thumbs: 'Sličice',
      storage: 'Keš',
      file: 'Izvoz i uvoz',
    },
    results: (count) =>
      pick(count, {
        one: 'Pronađena je # postavka',
        few: 'Pronađene su # postavke',
        other: 'Pronađeno je # postavki',
      }),
    noResults: 'Nema takve postavke.',
    labels: {
      'general.language': 'Jezik',
      'appearance.theme': 'Boje',
      'grid.titles': 'Prikaži naziv fajla ispod svake naslovnice',
      'grid.look': 'Izgled nove kategorije',
      'grid.size': 'Veličina naslovnica u novoj kategoriji',
      'reader.mode': 'Stranice',
      'reader.zoom': 'Zumiranje',
      'reader.rtl': 'Čitaj s desna nalijevo (manga)',
      'reader.preload': 'Stranice koje se učitavaju unaprijed',
      'reader.zoomSlider': 'Prikaži klizač za zumiranje',
      'reader.toolbarPinned': 'Uvijek prikaži alatnu traku',
      'thumbs.auto': 'Nakon svakog skeniranja napravi naslovnice koje fale',
      'thumbs.threads': 'Broj niti za pravljenje sličica',
      'covers.readSidecars': 'Koristi sličice koje stoje uz knjige',
      'covers.writeSidecars': 'Nove naslovnice sačuvaj i uz knjige',
      'covers.cacheLimitMb': 'Keš naslovnica, najviše (MB)',
      'reader.cacheLimitMb': 'Raspakovane stranice, najviše (MB)',
    },
    hints: {
      'general.language': 'Mijenja se odmah, aplikaciju ne treba ponovo pokretati.',
      'appearance.theme':
        'Tamne su boje starog Comic Commandera; Papir i Tuš su napravljeni za stripove.',
      'grid.titles': '',
      'grid.look': 'Kategorija koju ste već otvarali zadržava svoj izgled.',
      'grid.size': 'Kategorija koju ste već otvarali zadržava svoju veličinu.',
      'reader.mode': 'Jedna po jedna stranica ili sve stranice jedna ispod druge.',
      'reader.zoom': 'Kako čitač uklapa stranicu. Čitač pamti ono što u njemu odaberete.',
      'reader.rtl': 'Knjige kod kojih to piše u ComicInfo se i bez ovoga čitaju s desna nalijevo.',
      'reader.preload': 'Što je više stranica, listanje je brže, a potrošnja memorije veća.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Radi tiho u pozadini; kad je isključeno, štedi bateriju i ne budi NAS.',
      'thumbs.threads':
        '0 bira broj koji odgovara ovom računaru (najviše 4). S većim brojem se više naslovnica pravi istovremeno, ali to traži više memorije i na jednom hard disku može biti sporije.',
      'covers.readSidecars':
        'Fajlovi kao „Tom.jpg“ ili „Tom_xl.jpg“ koje je tu ostavio stari Comic Commander.',
      'covers.writeSidecars':
        'Obično isključeno: Comic Commander ništa ne upisuje u vaše foldere sa stripovima. Kad je uključeno, svaka nova naslovnica se sačuva i uz svoju knjigu („Tom.cbz.jpg“) – postojeći fajlovi se nikada ne zamjenjuju.',
      'covers.cacheLimitMb': 'Kad se keš napuni, prvo se brišu najstarije naslovnice.',
      'reader.cacheLimitMb':
        'Stranice iz 7z i solid RAR knjiga se za čitanje raspakuju samo jednom.',
    },
    options: {
      'general.language': { system: 'Kao na sistemu' },
      'appearance.theme': {
        dark: 'Tamne',
        light: 'Svijetle',
        system: 'Kao na sistemu',
        paper: 'Papir',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Mreža', shelf: 'Polica' },
      'grid.size': {
        category: 'Zadana u kategoriji',
        smallest: 'Najmanja',
        largest: 'Najveća',
      },
      'reader.mode': { single: 'Po jedna stranica', continuous: 'U nizu' },
      'reader.zoom': {
        width: 'Uklopi po širini',
        height: 'Uklopi po visini',
        page: 'Uklopi stranicu',
        full: 'Puna veličina',
        custom: 'Vlastita veličina',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'izmijenjeno',
    resetSection: 'Poništi izmjene u ovom odjeljku',
    resetAll: 'Vrati sve postavke na zadano',
    resetAllQuestion: 'Vratiti sve postavke na zadane vrijednosti?',
    reset: 'Vrati na zadano',
    cancel: 'Otkaži',
    close: 'Zatvori',
    usageTitle: 'Zauzeće',
    usageLoading: 'Računanje…',
    coverUsage: (files, size) =>
      `Naslovnice: ${pick(files, { one: '# fajl', few: '# fajla', other: '# fajlova' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Raspakovane stranice: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Isprazni keš naslovnica',
    clearPages: 'Izbriši raspakovane stranice',
    cleared: 'Keš je ispražnjen.',
    clearFailed: 'Keš se ne može isprazniti.',
    clearWhileJob: 'Ne može sada – upravo se prave sličice.',
    defaultAppTitle: 'Zadana aplikacija za stripove',
    defaultAppIntroDirect:
      'Neka se stripovi (.cbz, .cbr, .cb7, .cbt) na dvoklik otvaraju direktno u Comic Commanderu.',
    defaultAppIntroWindows:
      'Registrujte Comic Commander za stripove (.cbz, .cbr, .cb7, .cbt). Ako je Windows neki format već dodijelio drugoj aplikaciji, otvorit će se postavke Windowsa da to potvrdite.',
    defaultAppUnavailable:
      'Zadana aplikacija se može postaviti samo iz instalirane aplikacije (ne iz lokalne razvojne verzije).',
    defaultAppFormatsLabel: 'Formati stripova',
    defaultAppLoading: 'Provjera sadašnje zadane aplikacije…',
    defaultAppLoadFailed: 'Sadašnja zadana aplikacija se ne može provjeriti.',
    defaultAppIsDefault: 'Zadana aplikacija',
    defaultAppOther: (app) => `Trenutno: ${app}`,
    defaultAppNotDefault: 'Nije postavljeno',
    defaultAppUnknown: 'Nepoznato',
    defaultAppAllSet: 'Comic Commander je zadana aplikacija za sve formate stripova.',
    defaultAppApplyAll: 'Postavi za sve formate stripova',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Postavi za # odabrani format',
        few: 'Postavi za # odabrana formata',
        other: 'Postavi za # odabranih formata',
      }),
    defaultAppOpenSettings: 'Postavi u postavkama Windowsa…',
    defaultAppSelectAll: 'Odaberi sve',
    defaultAppRefresh: 'Provjeri ponovo',
    defaultAppApplied: 'Comic Commander je sada zadana aplikacija za odabrane formate stripova.',
    defaultAppOpenedSettings:
      'Registrovano. Potvrdite formate stripova u postavkama Windowsa – stanje će se osvježiti kad se vratite.',
    defaultAppCancelled: 'Otkazano – zadana aplikacija nije promijenjena.',
    defaultAppPartial: (failed) => `Neki formati se nisu mogli promijeniti (${failed}).`,
    defaultAppFailed: (reason) => `Zadana aplikacija se ne može postaviti: ${reason}`,
    fileIntro:
      'Sve postavke u jednom fajlu – da ih sačuvate ili prenesete na drugi računar. Kategorije i mjesta do kojih ste stigli s čitanjem nisu u njemu.',
    fileIntroWeb:
      'Sve postavke u jednom fajlu. U pregledniku se jezik, boje i čitač vežu za ovaj uređaj, a ograničenja keša za server.',
    export: 'Izvezi…',
    import: 'Uvezi…',
    exported: (name) => `Sačuvano kao ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Uvezena je # postavka.',
        few: 'Uvezene su # postavke.',
        other: 'Uvezeno je # postavki.',
      }),
    importReplaces: 'Uvoz zamjenjuje sadašnje postavke.',
    chooseFile: 'Fajl s postavkama',
    warning: {
      broken: (file) =>
        `Fajl s postavkama je bio oštećen i sklonjen je u stranu${file ? ` (${file})` : ''}. Koriste se zadane vrijednosti.`,
      unreadable: 'Postavke se ne mogu pročitati. Izmjene se ne čuvaju.',
      newer_version: 'Postavke potiču iz novije verzije. Izmjene se ne čuvaju.',
      invalid_value: (key) => `Neispravna vrijednost je odbačena (${key}).`,
      unknown_dropped: 'Nepoznata postavka je odbačena.',
      not_imported:
        '„Nove naslovnice sačuvaj i uz knjige“ se nikada ne preuzima iz fajla – uključite to ovdje ako želite.',
      other: 'Pojavio se problem s postavkama.',
    },
    saveFailed: (reason) => `Postavke se ne mogu sačuvati: ${reason}`,
    dismiss: 'Uredu',
  },
  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Nema kategorije',
    manage: 'Upravljaj kategorijama…',
    importOld: 'Uvezi staru konfiguraciju…',
    rescan: 'Skeniraj ponovo',
    cancel: 'Prekini',
    listLabel: 'Stripovi',
    books,
    updated: (ms, now) => `osvježeno ${ago(ms, now)}`,
    refreshing: 'osvježavanje…',
    stopInfo: 'Zaustavi čitanje ComicInfo podataka (nastavlja se pri sljedećem skeniranju)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Iz knjiga se čitaju serijal, broj i autori (ComicInfo.xml) – ' +
      (left === null ? 'još se ne zna koliko će trajati' : `ostalo je ${left}`),
    scanning: (count, dirs) => `Skeniranje… ${books(count)} u ${foldersLoc(dirs)}`,
    cancelled: (count) => `Skeniranje je prekinuto – do sada pronađeno: ${books(count)}`,
    unreachable: (ms) => `Folder nije dostupan – prikazano je stanje od ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# povezani folder preskočen',
        few: '# povezana foldera preskočena',
        other: '# povezanih foldera preskočeno',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# folder se ne može pročitati',
        few: '# foldera se ne mogu pročitati',
        other: '# foldera se ne može pročitati',
      }),
    truncated: 'Previše knjiga – lista staje na 500.000.',
    noBooks: (exts) => `U ovom folderu nema knjiga tipa ${exts.join(' ')}.`,
    firstStartTitle: 'Još nema nijedne kategorije',
    firstStartText:
      'Kategorija je folder sa stripovima; skenira se zajedno sa svim podfolderima. Možete ih dodati i više.',
    createCategory: 'Napravi kategoriju…',
    useComics: (dir) => `Koristi ${dir}`,
    editCategory: 'Uredi kategoriju…',
    configBroken: 'Fajl s kategorijama je bio oštećen i sklonjen je u stranu.',
    serverRestarted:
      'Server je ponovo pokrenut – naslovnice i stranice koje ovdje vidite su zastarjele.',
    reload: 'Učitaj ponovo',
    settingsProblem: 'Postoji problem s postavkama.',
    openSettings: 'Otvori postavke…',
  },
  grid: {
    gridLabel: 'Stripovi',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+mora  -ne  "riječi u nizu")',
    filterHint:
      'Riječi: bar jedna od njih. +riječ mora biti prisutna, -riječ ne smije. "riječi u nizu" (ili \'…\'): tačno jedna iza druge.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Obriši filter',
    thumbSize: 'Veličina naslovnica',
    sort: 'Poredak',
    sortModes: {
      path: 'Folder i naziv',
      name: 'Naziv fajla',
      series: 'Serijal i broj',
      date: 'Najnovije prvo',
      size: 'Najveće prvo',
    },
    views: { flat: 'Sve knjige', series: 'Serijali', folders: 'Folderi' },
    viewLabel: 'Prikaz',
    looks: { grid: 'Mreža', shelf: 'Polica' },
    lookLabel: 'Izgled',
    topOf: { flat: '', series: 'Svi serijali', folders: 'Svi folderi' },
    levelNav: 'Nivo',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# tom', few: '# toma', other: '# tomova' })
          : books(total);
      const ofAll =
        kind === 'series'
          ? pick(total, { one: '# toma', few: '# toma', other: '# tomova' })
          : booksGen(total);
      return `${kind === 'series' ? 'Serijal' : 'Folder'} ${name}, ${
        count === total ? all : `${n(count)} od ${ofAll}`
      }${read ? `, pročitano: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Radnje za ${name}`,
    openGroup: 'Otvori',
    readGroup: 'Čitaj prvu nepročitanu',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'naziv', folder: 'folder' },
    toTop: 'Na vrh',
    toBottom: 'Na dno',
    noMatch: 'Nijedna knjiga ne odgovara filteru.',
    focused: (name, pos, count) => `${name}, ${n(pos)} od ${n(count)}`,
    bookMenu: (name) => `Radnje za ${name}`,
    read: 'Čitaj',
    openExternal: 'Otvori zadanom aplikacijom',
    download: 'Preuzmi',
    reveal: REVEAL,
    filterSeries: 'Filtriraj po serijalu',
    openFolder: 'Otvori folder',
    copyPath: 'Kopiraj putanju',
    copied: 'Putanja je kopirana.',
    notCopied: 'Putanja se ne može kopirati – preglednik to dozvoljava samo preko HTTPS-a.',
  },
  reader: {
    back: 'Nazad na naslovnice',
    backKey: 'Esc',
    page: (page, count) => `Stranica ${page} od ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Idi na stranicu',
    loading: 'Otvaranje knjige…',
    unpacking: 'Raspakivanje…',
    modeSingle: 'Po jedna stranica (S)',
    modeContinuous: 'U nizu (S)',
    zoom: 'Zumiranje',
    zoomMode: 'Način zumiranja',
    fitWidth: 'Uklopi po širini',
    fitHeight: 'Uklopi po visini',
    fitPage: 'Uklopi stranicu',
    fullSize: 'Puna veličina',
    fullSizeIcon: '1:1',
    custom: 'Vlastita veličina',
    zoomSlider: 'Prikaži klizač za zumiranje',
    percent: (p) => `${p}%`,
    rotateLeft: 'Rotiraj ulijevo',
    rotateRight: 'Rotiraj udesno',
    toolbarPinned: 'Uvijek prikaži alatnu traku',
    zoomIs: (label) => `Zumiranje: ${label}`,
    rotated: (deg) => `Rotirano za ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'S desna nalijevo (M)',
    mangaFromInfo: 'S desna nalijevo – tako stoji u knjizi (ComicInfo) (M)',
    fullscreen: 'Cijeli ekran (F11)',
    nextBook: 'Sljedeća knjiga (])',
    prevBook: 'Prethodna knjiga ([)',
    pageFailed: 'Ova stranica se ne može prikazati.',
    retry: 'Pokušaj ponovo',
    bookFailed: 'Ova knjiga se ne može pročitati.',
    openExternal: 'Otvori zadanom aplikacijom',
    download: 'Preuzmi',
    readerLabel: (name) => `Čitač: ${name}`,
    firstOfList: 'Ovo je prva knjiga na listi.',
    lastOfList: 'Ovo je posljednja knjiga na listi.',
  },
  menus: {
    menuBar: 'Meni',
    file: 'Fajl',
    view: 'Prikaz',
    category: 'Kategorija',
    read: 'Čitanje',
    help: 'Pomoć',
    order: 'Poredak',
    zoom: 'Zumiranje',
    paletteTitle: 'Paleta komandi',
    palettePlaceholder: 'Upišite komandu…',
    paletteEmpty: 'Nema takve komande.',
    aboutTitle: 'O aplikaciji Comic Commander',
    aboutText:
      'Preglednik stripova za CBZ, CBR, CB7, CBT i PDF – naslovnice u mreži, a čitač je ugrađen.',
    version: 'Verzija',
    platform: 'Platforma',
    license: 'Licenca',
    licenseText: 'MIT',
    components: 'Komponente',
    componentsText:
      'Komponente otvorenog koda i njihove licence: THIRD-PARTY-NOTICES.txt (dolazi uz aplikaciju)',
    source: 'Izvorni kod',
    close: 'Zatvori',
  },
  categories: {
    manageTitle: 'Upravljanje kategorijama',
    listLabel: 'Kategorije',
    untitled: '(nova kategorija)',
    add: 'Dodaj',
    remove: 'Ukloni',
    moveUp: 'Pomjeri gore',
    moveDown: 'Pomjeri dolje',
    importOld: 'Uvezi staru konfiguraciju…',
    title: 'Naslov',
    titlePlaceholder: 'Ako ostane prazno: naziv foldera',
    folder: 'Folder',
    folderPlaceholder: '/putanja/do/stripova ili ~/Comics',
    folderPlaceholderWeb: 'Folder na serveru, npr. /comics',
    choose: 'Odaberi…',
    extensions: 'Tipovi fajlova',
    icon: 'Ikona',
    sizes: 'Veličine sličica',
    width: 'Širina',
    height: 'Visina',
    suffix: 'Sufiks fajla',
    suffixHint: 'Sufiks starih fajlova sa sličicama uz knjige, npr. „_xl“ za „Tom_xl.jpg“.',
    defaultSize: 'Zadano',
    addSize: 'Dodaj veličinu',
    removeSize: 'Ukloni veličinu',
    initialFilter: 'Početni filter',
    initialFilterHint: 'Važi kad se kategorija otvori prvi put.',
    empty:
      'Još nema nijedne kategorije. Dodajte je ili uvezite konfiguraciju starog Comic Commandera.',
    save: 'Sačuvaj',
    cancel: 'Otkaži',
    discardQuestion: 'Odbaciti izmjene?',
    discard: 'Odbaci',
    keepEditing: 'Nastavi uređivanje',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Odaberite folder.';
        case 'no_extension':
          return 'Odaberite bar jedan tip fajla.';
        case 'no_size':
          return 'Potrebna je bar jedna veličina sličica.';
        case 'too_many_sizes':
          return 'Najviše pet veličina sličica.';
        case 'size_out_of_range':
          return 'Veličine moraju biti cijeli brojevi od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufiks ne smije sadržavati / \\ : i može imati najviše 20 znakova.';
      }
    },
    importTitle: 'Uvoz stare konfiguracije',
    importIntro: (file) => `Kategorije u fajlu ${file}:`,
    importNone: 'U fajlu nema nijedne upotrebljive kategorije.',
    importColTitle: 'Naslov',
    importColFolder: 'Folder',
    importColTypes: 'Tipovi fajlova',
    importColSizes: 'Veličine',
    importColNotes: 'Napomene',
    importSkipped: 'Nije uvezeno:',
    importAdd: 'Dodaj odabrane',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Folder nije pronađen (ipak je uvezeno).';
        case 'unsupported_extension':
          return `Tip fajla ${note.detail ?? ''} nije podržan.`;
        case 'duplicate':
          return 'Već postoji.';
        case 'invalid_dims':
          return `Veličina ${note.detail ?? ''} nije između 32 i 2000 px.`;
        case 'invalid_dir':
          return 'Putanja foldera nije potpuna.';
        case 'no_extension':
          return 'Nema podržanog tipa fajla.';
        case 'too_many':
          return 'Dostignuta je granica od 50 kategorija.';
      }
    },
  },
  folders: {
    label: 'Folderi na serveru',
    roots: 'Biblioteka',
    listLabel: (path) => `Folderi u ${path}`,
    up: 'Folder više',
    open: 'Otvori',
    use: 'Koristi ovaj folder',
    close: 'Zatvori',
    loading: 'Učitavanje…',
    empty: 'Ovdje nema foldera.',
    truncated: 'Prikazano je samo prvih 2.000 foldera.',
  },
  jobs: {
    thumbsTitle: 'Pravljenje sličica',
    thumbsIntro:
      'Pravi naslovnice koje fale, u svim veličinama, da se mreža lista bez čekanja. Aplikaciju za to vrijeme možete koristiti, a ovaj prozor zatvoriti.',
    scope: 'Kategorije',
    allCategories: 'Sve kategorije',
    start: 'Pokreni',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Prekini',
    close: 'Zatvori',
    again: 'Pokreni ponovo',
    counting: (found, existing) => `Brojanje… fali: ${n(found)}, već ima: ${n(existing)}`,
    progressLabel: 'Napredak',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Napravljeno',
    skipped: 'Bez slike',
    errors: 'Greške',
    elapsed: 'Proteklo',
    remaining: 'Preostalo',
    current: 'Sada',
    paused: 'Pauzirano',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Napravljena je # sličica.',
        few: 'Napravljene su # sličice.',
        other: 'Napravljeno je # sličica.',
      }),
    cancelledMessage: (generated) => `Prekinuto – do sada napravljeno: ${n(generated)}.`,
    nothingToDo: 'Sve naslovnice su već tu.',
    errorListTitle: (count) => `Knjige s greškom (${n(count)})`,
    toolbar: (percent) => `Sličice ${percent}%`,
    toolbarCounting: 'Sličice: brojanje…',
    menuItem: 'Napravi sličice…',
  },
  filing: {
    title: {
      imports: 'Uvoz novih stripova',
      loose: 'Grupisanje nesvrstanih stripova',
      empty: 'Uklanjanje praznih foldera',
      regroup: 'Pregrupisanje stripova',
    },
    intro: {
      imports: 'Pregleda knjige u folderu za uvoz i za svaku predloži mjesto.',
      loose:
        'Traži knjige koje stoje izvan foldera biblioteke ili kod kojih je svaki tom u svom folderu („Godzilla 01“, „Godzilla 02“) i predlaže folder.',
      empty: 'Traži foldere u kojima nema nijednog fajla.',
      regroup:
        'Slaže foldere serijala na drugi način. Premještaju se cijeli folderi, sa svim što je u njima; nazivi im ostaju isti.',
    },
    nothingChanges: 'Ništa se ne mijenja dok to ne potvrdite.',
    importFolder: (dir) => `Folder za uvoz: ${dir}`,
    look: 'Pogledaj',
    lookAgain: 'Pogledaj ponovo',
    lookCancelled: 'Prekinuto – ništa nije promijenjeno.',
    keptPlan:
      'Ovaj plan je napravljen prije nego što je stranica učitana. Pogledajte ponovo da obuhvati i novije knjige.',
    step: {
      listing: 'Popisivanje knjiga…',
      reading: 'Čitanje novih knjiga…',
      comparing: 'Poređenje s bibliotekom…',
      planning: 'Biranje foldera…',
      folders: 'Traženje praznih foldera…',
      filing: 'Premještanje…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} od ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Napredak',
    paused: 'Pauzirano',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Prekini',
    close: 'Zatvori',
    nothing: {
      imports: 'U folderu za uvoz nema knjiga.',
      loose: 'Sve knjige su u folderima biblioteke.',
      empty: 'Nema praznih foldera.',
      regroup: 'Svi folderi serijala su već ovako složeni.',
    },
    layoutLabel: 'Novi folderi',
    layout: {
      auto: 'Kao u biblioteci',
      letters2: 'a/ab/Serijal',
      letters1: 'a/Serijal',
      series: 'Serijal',
      flat: 'Bez foldera',
    },
    proposed: (shape) =>
      `U biblioteci nema foldera po kojima bi se vidio raspored. Prijedlog: ${shape} – iznad možete odabrati drugi.`,
    order: (branches) => `Prepoznat raspored: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Novi primjerci knjiga koje već imate',
    discard: {
      delete: 'Izbriši zauvijek',
      move: 'Premjesti u folder za duplikate',
    },
    why: {
      new: 'Novo',
      copy: 'Već je u biblioteci',
      better: 'Bolje od onog u biblioteci',
      askCopy: 'Možda je već u biblioteci',
      askBranch: 'Gdje spadaju?',
      taken: 'Tamo već ima drugi fajl s ovim nazivom',
      noSeries: 'Iz naziva se ne vidi serijal',
      unreadable: 'Ne može se pročitati',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Dolaze na mjesto starog primjerka, a on ide u folder za duplikate.',
      askCopy: 'S njima se ništa ne dešava dok vi nešto ne odaberete.',
      askBranch: 'S njima se ništa ne dešava dok vi nešto ne odaberete.',
      taken: 'Ostaju tu gdje jesu.',
      noSeries: 'Stavite ih u folder s nazivom serijala i pogledajte ponovo.',
      unreadable: 'Ostaju tu gdje jesu.',
    },
    needsDuplicates:
      'Knjigu može zamijeniti samo server koji ima folder za duplikate (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Sve ovo',
    pages,
    sameAs: (path) => `isto što i ${path}`,
    maybeSameAs: (path) => `liči na ${path}`,
    whatWith: (name) => `Šta uraditi s: ${name}`,
    stay: 'Ostavi tu gdje je',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (novi folder)' : ''}`,
    discardIt: { delete: 'Izbriši', move: 'U duplikate' },
    replaceIt: 'Zamijeni staru',
    showMore: (count) => `Prikaži još ${n(count)}`,
    more: (count) => `Još ${n(count)} dolazi na red kad ponovo pogledate.`,
    unseen: (count) =>
      `${pick(count, {
        one: 'Naslovnica # knjige u biblioteci nije poznata',
        few: 'Naslovnice # knjige u biblioteci nisu poznate',
        other: 'Naslovnice # knjiga u biblioteci nisu poznate',
      })}: njihov drugi primjerak se prepoznaje samo po nazivu. Pomaže „Napravi sličice“.`,
    mountPoints:
      'I mjesto diska koji trenutno nije priključen izgleda prazno: provjerite da na listi nema takvog.',
    folderCount: (count) => `Prazno, zajedno s praznim folderima u njima: ${folders(count)}`,
    emptyToo: 'Uklanjaju se i prazni folderi.',
    intoSeries: 'U folder svog serijala',
    merges: 'Folderi istog serijala',
    mergesHint:
      'Njihove knjige idu u jedan folder; knjiga čiji je naziv datoteke tamo zauzet ostaje gdje jeste.',
    nearly: 'Možda isti serijal',
    seriesHint:
      'Odaberite knjige jednog serijala i upišite njegov naziv: idu u njegov folder – postojeći ili novi.',
    seriesName: 'Naziv serijala',
    giveSeries: 'Dodijeli',
    clearSeries: 'Poništi dodjelu',
    filterBooks: 'Filtriraj knjige',
    lastBooks: (count, when) => `Prošli put: ${books(count)}, ${when}.`,
    undoingBooks: 'Knjige se vraćaju tamo odakle su prošli put uzete.',
    regroupHint: (command: string) =>
      `Knjige istog serijala se ovdje ne spajaju. To radi „${command}“.`,
    areaLabel: 'Dio biblioteke',
    wholeCategory: 'Cijela kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Novi raspored',
    chooseShape: 'Odaberite',
    askShape:
      'Odaberite novi raspored: prije nego što se išta premjesti, vidjet ćete listu foldera.',
    lastRun: (count, area, shape, when) =>
      `Prošli put: ${folders(count)}${area ? ` iz ${area}` : ''} u raspored ${shape}, ${when}.`,
    undo: 'Opozovi…',
    undoing: 'Folderi se vraćaju tamo odakle su prošli put uzeti.',
    notBack: 'Ipak ne',
    nothingBack: 'Od prošlog premještanja se ništa ne može vratiti.',
    filterFolders: 'Filtriraj foldere',
    allFolders: 'Svi',
    moveFolder: (from, to) => `Premjesti ${from} u ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tamo već nešto postoji, pa folder ostaje`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nijedan folder nije odabran.'
        : `Premješta se: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Ostaje kako jeste',
    there: (count) =>
      pick(count, {
        one: '# folder je već gdje treba',
        few: '# foldera su već gdje treba',
        other: '# foldera je već gdje treba',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nesvrstana knjiga',
        few: '# nesvrstane knjige',
        other: '# nesvrstanih knjiga',
      }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# drugi folder', few: '# druga foldera', other: '# drugih foldera' })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Premješten je # folder serijala.',
        few: 'Premještena su # foldera serijala.',
        other: 'Premješteno je # foldera serijala.',
      }),
    emptyGone: (count) => `Uklonjeno praznih foldera: ${n(count)}.`,
    skippedFolders: (count) => `Nije premješteno: ${folders(count)}`,
    unknownFolder: 'Folder',
    folderBecause: {
      already_exists: 'Tamo već ima nešto s ovim nazivom.',
      not_found: 'Foldera više nema.',
      plan_expired: 'Folder se u međuvremenu promijenio.',
      other_drive:
        'Trebao bi preći na drugi disk – folderi se samo premještaju, nikada ne kopiraju.',
      move_failed: 'Folder se ne može premjestiti.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} za svrstavanje${
              newFolders
                ? ` (${pick(newFolders, { one: '# novi folder', few: '# nova foldera', other: '# novih foldera' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} za zamjenu` : '',
        stay
          ? pick(stay, {
              one: '# knjiga ostaje na mjestu',
              few: '# knjige ostaju na mjestu',
              other: '# knjiga ostaje na mjestu',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# novi primjerak se zauvijek briše iz foldera za uvoz.',
        few: '# nova primjerka se zauvijek brišu iz foldera za uvoz.',
        other: '# novih primjeraka se zauvijek briše iz foldera za uvoz.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# novi primjerak ide u folder za duplikate.',
        few: '# nova primjerka idu u folder za duplikate.',
        other: '# novih primjeraka ide u folder za duplikate.',
      }),
    apply: {
      books: 'Izvrši',
      regroup: 'Premjesti foldere',
      back: 'Vrati foldere',
      folders: (count) => `Ukloni ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Svrstano: ${books(filed)}`,
        replaced ? `zamijenjeno: ${n(replaced)}` : '',
        discarded ? `odbačeno: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Uklonjeno: ${folders(count)}.`,
    foldersLeft: (count) => `Više nije prazno, pa ostaje: ${folders(count)}.`,
    stopped: 'Prekinuto – ostalo nije dirano.',
    coversLeft: (count) =>
      pick(count, {
        one: '# slika naslovnice nije mogla biti premještena.',
        few: '# slike naslovnica nisu mogle biti premještene.',
        other: '# slika naslovnica nije moglo biti premješteno.',
      }),
    skipped: (count) => `Nije premješteno: ${books(count)}`,
    unknownBook: 'Knjiga',
    skippedBecause: {
      already_exists: 'Tamo već ima fajl s ovim nazivom.',
      duplicate_changed: 'Fajl se u međuvremenu promijenio ili ipak nije drugi primjerak.',
      other_drive: 'Nalazi se na drugom disku – fajlovi se samo premještaju, nikada ne kopiraju.',
    },
    toolbar: (percent) => (percent === null ? 'Svrstavanje…' : `Svrstavanje ${percent}%`),
  },
  duplicates: {
    find: 'Pronađi duplikate…',
    findTitle: 'Traženje duplikata',
    intro: (category) =>
      `Traži knjige iz kategorije „${category}“ koje imate dvaput: isti fajl, isti tom u drugom skenu, fajlu ili formatu, ili isti naziv.`,
    noCategory: 'Prvo otvorite kategoriju s knjigama.',
    stages: 'Šta se traži',
    stageIdentical: 'Potpuno isti fajlovi (uvijek)',
    stageSimilar: 'Iste prve stranice u drugom fajlu ili formatu',
    stageScan: 'Isti tom u drugom skenu – poredi sve stranice mogućih parova',
    stageName: 'Isti naziv (Tom 01 / Tom 1) – prijedlog koji vi potvrđujete',
    markSimilar:
      'Primjerke s istim stranicama odmah označi za uklanjanje (inače samo potpuno iste fajlove – ostale potvrđujete u svakoj grupi)',
    markScan:
      'Označi i drugi sken istog toma ako je bar 90% stranica isto (samo unutar istog glavnog foldera, nikada onaj s većim stranicama; crno-bijelo izdanje ili drugi jezik mogu izgledati isto)',
    scope: 'Gdje se traži',
    scopeAll: (count) => `Cijela kategorija (${books(count)})`,
    scopePart: (name, count) => `Samo „${name}“ (${books(count)})`,
    threshold: 'Koliko prve stranice moraju ličiti',
    thresholds: { strict: 'Jako liče', normal: 'Normalno', loose: 'Otprilike' },
    rulesTitle: 'Koji primjerak ostaje',
    rulesHint: 'Odozgo prema dolje: odlučuje prvo pravilo po kojem se primjerci razlikuju.',
    rule: {
      complete: 'Ne fali nijedna stranica',
      noCopyName: 'Naziv bez „copy“',
      nameStyle: 'Draži način pisanja naziva',
      format: 'Draži format',
      resolution: 'Veće stranice (od 15%)',
      noExtras: 'Bez viška stranica na početku ili kraju',
      pages: 'Više stranica',
      shortestPath: 'Kraća putanja',
      largerFile: 'Veći fajl',
      newest: 'Najnoviji',
      oldest: 'Najstariji',
      hasComicInfo: 'Ima ComicInfo',
      sameBytes: 'Prvi od potpuno istih fajlova',
      preferred: 'Onaj iz biblioteke',
    },
    nameStyle: 'Način pisanja naziva',
    nameStyles: {
      underscores: 'S donjim crtama (Asterix_01)',
      spaces: 'S razmacima (Asterix 01)',
    },
    ruleUp: (name) => `Pomjeri „${name}“ gore`,
    ruleDown: (name) => `Pomjeri „${name}“ dolje`,
    formatOrder: 'Formati, najdraži na prvom mjestu',
    formatUp: (name) => `Daj prednost formatu ${name}`,
    start: 'Traži',
    again: 'Traži ponovo',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Otkaži',
    close: 'Zatvori',
    show: (count) => `Prikaži ${groupsAcc(count)}`,
    phase: {
      listing: 'Popisivanje knjiga…',
      hashing: 'Poređenje fajlova…',
      fingerprinting: 'Poređenje prvih stranica…',
      scanning: 'Poređenje svih stranica mogućih parova…',
      grouping: 'Sređivanje rezultata…',
    },
    starting: 'Pokretanje…',
    progressLabel: 'Napredak',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pauzirano',
    none: 'Nema duplikata.',
    found: (g, b) => `Pronađeno: ${groups(g)}, ukupno ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`sadržaj nije upoređen: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`nije otvoreno: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['drugi skenovi nisu traženi'] : []),
        ...(left.scanning ? [`nije upoređeno stranicu po stranicu: ${books(left.scanning)}`] : []),
      ];
      return `Traženje je prekinuto – rezultat nije potpun${parts.length ? ` (${parts.join('; ')})` : ''}. Kad ponovo pokrenete traženje, nastavlja se odatle.`;
    },
    duration: (time) => `Trajanje ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} od ${n(of)} · Trajanje ${time}${left === null ? '' : ` · u ovoj fazi ostalo ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'manje od minute';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `oko ${m} min` : m === 0 ? `oko ${h} h` : `oko ${h} h ${m} min`;
    },
    truncatedNote: 'Više od 200.000 knjiga – ostatak nije pregledan.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# knjiga se nije mogla uporediti',
        few: '# knjige se nisu mogle uporediti',
        other: '# knjiga se nije moglo uporediti',
      })} po stranicama (naslovna stranica u jednoj boji).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# knjiga se nije mogla uporediti',
        few: '# knjige se nisu mogle uporediti',
        other: '# knjiga se nije moglo uporediti',
      })} stranicu po stranicu (manje od 5 stranica, prevelika ili oštećena).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# knjiga se nije mogla pročitati.',
        few: '# knjige se nisu mogle pročitati.',
        other: '# knjiga se nije moglo pročitati.',
      }),
    cachePartly:
      'Nije se moglo zapamtiti sve što je pročitano – sljedeći put će se neke knjige čitati ponovo.',
    cacheNone: 'Pročitano se nije moglo sačuvati – sljedeće traženje kreće iz početka.',
    toolbarDone: (g) => `Duplikati: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Duplikati…' : `Duplikati ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikati · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} za uklanjanje iz ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `o ${n(count)} odlučujete vi`,
    groupPlan: (remove, open) =>
      `1 ostaje, ${n(remove)} za uklanjanje${open ? `, o ${n(open)} odlučujete vi` : ''}`,
    undecided: (count) => `${n(count)} bez odluke`,
    groupsLabel: 'Grupe',
    copiesLabel: (pos, count, kind) => `Grupa ${n(pos)} od ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'odlučeno',
    groupUndecided: 'bez odluke',
    groupNothing: 'nema šta da se ukloni',
    groupShown: 'samo informativno',
    onlyShown: (count) => `${n(count)} samo informativno`,
    kind: {
      identical: 'potpuno isto',
      scan: 'isti tom',
      similar: 'iste prve stranice',
      contained: 'jedno je u drugom',
      partial: 'djelimično isto',
      name: 'isti naziv',
    },
    state: {
      keep: 'Ostaje',
      remove: 'Uklanja se',
      suggested: 'Drugi primjerak? – odlučite vi',
      same: 'Isti fajl (drugi naziv)',
      open: 'Bez odluke',
      shown: 'Nije drugi primjerak – samo informativno',
    },
    reason: (rule) => `razlog: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vi ste odabrali',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `unutra je ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} po stranici`,
    brokenPages: (count) =>
      pick(count, {
        one: '# stranica se ne može pročitati',
        few: '# stranice se ne mogu pročitati',
        other: '# stranica se ne može pročitati',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medijana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% stranica je i u ${name === null ? 'primjerku koji ostaje' : `„${name}“`}`,
    containedIn: (name) => `dio je „${name}“`,
    contains: (name) => `sadrži „${name}“`,
    samePages: 'sve stranice su iste',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} samo ovdje, ${AT[at]}`
        : mine === 0
          ? `ovdje fali ${pages(theirs)}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# stranica se razlikuje',
                few: '# stranice se razlikuju',
                other: '# stranica se razlikuje',
              })} ${AT[at]}`
            : `${pages(mine)} ovdje, ${n(theirs)} tamo, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'i još # razlika', few: 'i još # razlike', other: 'i još # razlika' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 's ovim se poredi' : `razlikuje se za ${d} od 64`),
    links: (count) =>
      pick(count, {
        one: '# naziv za ovaj fajl',
        few: '# naziva za ovaj fajl',
        other: '# naziva za ovaj fajl',
      }),
    keepThis: 'Zadrži ovaj',
    mark: 'Ukloni',
    unmark: 'Ne uklanjaj',
    read: 'Čitaj',
    applyRules: 'Primijeni pravila',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Počisti…' : `Počisti ${copies(count)} iz ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Više…',
    less: 'Manje',
    advanced: 'Napredno: šta se traži i koji primjerak ostaje',
    script: 'Izvezi skriptu…',
    rules: 'Pravila…',
    help: 'Enter zadržava primjerak, razmaknica ga označava, a Delete čisti označene primjerke.',
    webNote:
      'Enter zadržava primjerak, a razmaknica ga označava. Ovaj server nema folder za duplikate: izvezite skriptu i pokrenite je sami ili mu odredite folder (uputstvo za server, „Cleaning up duplicates“).',
    empty: 'Nema više duplikata.',
    dedupeTitle: { trash: 'Čišćenje duplikata', move: 'Premještanje u folder za duplikate' },
    wayLegend: 'Gdje',
    wayTrash: 'U korpu za otpatke',
    wayMove: 'U folder za duplikate',
    wayFolder: (path) => `Folder: ${path}`,
    wayNoFolder: 'Još nije odabran folder.',
    wayFolderHint:
      'Prazan folder na istom disku. Putanja unutar kategorije se zadržava, skeniranje preskače ovaj folder, a praznite ga sami.',
    chooseFolder: 'Odaberi folder…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# knjiga nije uključena',
        few: '# knjige nisu uključene',
        other: '# knjiga nije uključeno',
      })}: server premješta samo primjerke koji su isti u bajt ili su im sve stranice iste.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# slika naslovnice pored njih nije mogla biti premještena.',
        few: '# slike naslovnica pored njih nisu mogle biti premještene.',
        other: '# slika naslovnica pored njih nije moglo biti premješteno.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${pick(count, { one: '# knjiga', few: '# knjige', other: '# knjiga' })} iz ${groupsGen(g)} (${bytes(size)}) premješta se ${TO[way]}, zajedno sa slikama naslovnica pored njih. Svaka se neposredno prije toga još jednom provjerava – fajl koji se od traženja promijenio ostaje.`,
    dedupeKeep: 'ostaje',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupa bez odluke ostaje kakva jeste.',
        few: '# grupe bez odluke ostaju kakve jesu.',
        other: '# grupa bez odluke ostaje kako jeste.',
      }),
    dedupePartial:
      'Traženje je prekinuto: među knjigama koje nisu pregledane možda ima bolji primjerak.',
    dedupeConfirm: (count, way) => `Premjesti ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ništa nije premješteno ${TO[way]}.`
        : `Premješteno ${TO[way]}: ${books(count)} (${bytes(size)}).`,
    dedupeCancelled: 'Prekinuto – ostalo ostaje tu gdje je.',
    dedupeSkipped: (count) => `Nije premješteno – ${books(count)}:`,
    scriptTitle: 'Izvoz skripte za čišćenje',
    scriptIntro: (count, size) =>
      `Shell skripta za ${copies(count)} (${bytes(size)}) koju sami pročitate i pokrenete tamo gdje je biblioteka – Comic Commander je nikada ne pokreće. Prije svakog koraka fajlovi se ponovo provjeravaju.`,
    scriptAction: 'Šta skripta radi',
    scriptMove: 'Premješta primjerke u folder',
    scriptDelete: 'Zauvijek briše primjerke',
    scriptTarget: 'Folder za primjerke',
    scriptTargetHint:
      'Prazan ili već korišten za ovo, s putanjom kakva je tamo gdje se skripta pokreće.',
    scriptReplace: 'Zamijeni početak putanja',
    scriptReplaceHint:
      'Kad se biblioteka drugačije zove tamo gdje se skripta pokreće – u kontejneru /comics, na hostu /mnt/user/Comics.',
    scriptFrom: 'Početak ovdje',
    scriptTo: 'Početak tamo',
    scriptPreview: 'Prvi koraci',
    scriptPreviewing: 'Izrada pregleda…',
    scriptMaking: 'Izrada skripte…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# putanja počinje drugačije i ostaje kakva jeste.',
        few: '# putanje počinju drugačije i ostaju kakve jesu.',
        other: '# putanja počinje drugačije i ostaje kako jeste.',
      }),
    scriptLeftOut: (count) =>
      `Izostavljeno: ${copies(count)}. Nazivi s kontrolnim znakovima ne mogu stajati u skripti.`,
    scriptSave: 'Sačuvaj…',
    scriptDownload: 'Preuzmi',
    scriptStore: 'Sačuvaj na serveru',
    scriptCopy: 'Kopiraj',
    scriptSaved: (name) => `Sačuvano: ${name}. Pokrenite je sa: sh <fajl>`,
    scriptStored: (path) =>
      `Sačuvano: ${path} – to je putanja u kontejneru; na hostu pogledajte u folder koji je povezan s /config. Tamo je pokrenite sa: sh <fajl>`,
    scriptCopied: 'Kopirano.',
    scriptNotCopied: 'Kopiranje nije uspjelo – uzmite fajl.',
  },
};

export default texts;
