import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('hr');

const books = (count: number) =>
  pick(count, { one: '# knjiga', few: '# knjige', other: '# knjiga' });
const booksGen = (count: number) =>
  pick(count, { one: '# knjige', few: '# knjige', other: '# knjiga' });
const folders = (count: number) => pick(count, { one: '# mapa', few: '# mape', other: '# mapa' });
const foldersAcc = (count: number) =>
  pick(count, { one: '# mapu', few: '# mape', other: '# mapa' });
const foldersLoc = (count: number) =>
  pick(count, { one: '# mapi', few: '# mape', other: '# mapa' });
const pages = (count: number) =>
  pick(count, { one: '# stranica', few: '# stranice', other: '# stranica' });
const groups = (count: number) => pick(count, { one: '# grupa', few: '# grupe', other: '# grupa' });
const groupsAcc = (count: number) =>
  pick(count, { one: '# grupu', few: '# grupe', other: '# grupa' });
const groupsGen = (count: number) =>
  pick(count, { one: '# grupe', few: '# grupe', other: '# grupa' });
const copies = (count: number) =>
  pick(count, { one: '# primjerak', few: '# primjerka', other: '# primjeraka' });

/** „upravo sada“, „prije 3 min“, „prije 2 h“, else date and time. */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'upravo sada';
  if (s < 3600) return `prije ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `prije ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
};

const REVEAL = {
  finder: 'Prikaži u Finderu',
  explorer: 'Prikaži u Exploreru',
  other: 'Prikaži u upravitelju datoteka',
}[fileManager()];

const TO = { trash: 'u koš za smeće', move: 'u mapu za duplikate' };
const AT = { start: 'na početku', middle: 'u sredini', end: 'na kraju' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorija ${i + 1}`]),
    ),
    'app.palette': 'Paleta naredbi…',
    'app.manageCategories': 'Upravljaj kategorijama…',
    'app.importConfig': 'Uvezi staru konfiguraciju…',
    'app.generateThumbs': 'Izradi minijature…',
    'app.findDuplicates': 'Pronađi duplikate…',
    'app.showDuplicates': 'Prikaži duplikate',
    'app.importBooks': 'Uvezi nove stripove…',
    'app.groupBooks': 'Grupiraj nerazvrstane stripove…',
    'app.regroupBooks': 'Pregrupiraj stripove…',
    'app.removeEmptyFolders': 'Ukloni prazne mape…',
    'app.settings': 'Postavke…',
    'app.defaultApp': 'Postavi kao zadanu aplikaciju za stripove…',
    'app.about': 'O aplikaciji Comic Commander',
    'app.quit': 'Izlaz',
    'app.rescan': 'Ponovno skeniraj kategoriju',
    'app.focusMenu': 'Traka izbornika',
    'view.focusFilter': 'Filtar',
    'view.mode.flat': 'Prikaz: sve knjige',
    'view.mode.series': 'Prikaz: serijali',
    'view.mode.folders': 'Prikaz: mape',
    'view.look.grid': 'Izgled: rešetka',
    'view.look.shelf': 'Izgled: polica',
    'view.look.toggle': 'Prebaci: rešetka / polica',
    'view.sizeUp': 'Veće naslovnice',
    'view.sizeDown': 'Manje naslovnice',
    'view.sort.path': 'Redoslijed: mapa i naziv',
    'view.sort.name': 'Redoslijed: naziv datoteke',
    'view.sort.series': 'Redoslijed: serijal i broj',
    'view.sort.date': 'Redoslijed: prvo najnovije',
    'view.sort.size': 'Redoslijed: prvo najveće',
    'view.toTop': 'Na vrh',
    'view.toBottom': 'Na dno',
    'grid.left': 'Pokazivač ulijevo',
    'grid.right': 'Pokazivač udesno',
    'grid.up': 'Pokazivač gore',
    'grid.down': 'Pokazivač dolje',
    'grid.pageUp': 'Stranica gore',
    'grid.pageDown': 'Stranica dolje',
    'grid.home': 'Prva knjiga',
    'grid.end': 'Zadnja knjiga',
    'grid.read': 'Čitaj',
    'grid.menu': 'Radnje za knjigu…',
    'grid.escape': 'Očisti filtar',
    'grid.levelUp': 'Razina više',
    'book.openExternal': 'Otvori u zadanoj aplikaciji',
    'book.download': 'Preuzmi',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtriraj po serijalu',
    'book.openFolder': 'Otvori mapu',
    'book.copyPath': 'Kopiraj putanju',
    'reader.next': 'Sljedeća stranica',
    'reader.prev': 'Prethodna stranica',
    'reader.right': 'Stranica udesno',
    'reader.left': 'Stranica ulijevo',
    'reader.first': 'Prva stranica',
    'reader.last': 'Zadnja stranica',
    'reader.rightEnd': 'Do kraja udesno',
    'reader.leftEnd': 'Do kraja ulijevo',
    'reader.toggleMode': 'Jedna stranica / neprekidno',
    'reader.zoom.width': 'Prilagodi širini',
    'reader.zoom.height': 'Prilagodi visini',
    'reader.zoom.page': 'Cijela stranica',
    'reader.zoom.full': 'Puna veličina',
    'reader.zoom.next': 'Sljedeći način zumiranja',
    'reader.zoom.prev': 'Prethodni način zumiranja',
    'reader.zoomIn': 'Povećaj',
    'reader.zoomOut': 'Smanji',
    'reader.toggleZoomSlider': 'Prikaži klizač zuma',
    'reader.rotateLeft': 'Zakreni ulijevo',
    'reader.rotateRight': 'Zakreni udesno',
    'reader.toggleToolbar': 'Uvijek prikaži alatnu traku',
    'reader.toggleRtl': 'Zdesna nalijevo (manga)',
    'reader.fullscreen': 'Cijeli zaslon',
    'reader.nextBook': 'Sljedeća knjiga',
    'reader.prevBook': 'Prethodna knjiga',
    'reader.close': 'Natrag na naslovnice',
  },
  errors: {
    not_found: 'Mapa ne postoji.',
    permission_denied: 'Pristup je odbijen.',
    not_a_directory: 'Ovo nije mapa.',
    invalid_path: 'Unesite apsolutnu putanju (ili onu koja počinje znakom ~).',
    no_home_directory: 'Nije moguće odrediti vašu korisničku mapu.',
    io: 'Mapu nije moguće pročitati.',
    invalid_categories: 'Kategorije nije moguće spremiti – provjerite unose.',
    invalid_legacy_config: 'Ova datoteka nije konfiguracija starog Comic Commandera.',
    unknown_category: 'Ova kategorija više ne postoji.',
    archive_error: 'Knjiga je oštećena ili je u formatu koji nije moguće pročitati.',
    archive_too_large: 'Knjiga je prevelika za sigurno čitanje.',
    archive_encrypted: 'Knjiga je šifrirana.',
    unsupported_format: 'Ovaj format knjige još nije podržan.',
    unsupported_image: 'Sliku nije moguće pročitati.',
    no_image: 'Knjiga ne sadrži nijednu sliku.',
    timeout: 'Čitanje knjige trajalo je predugo.',
    busy: 'Trenutačno je previše posla – pokušajte ponovno.',
    unknown_book: 'Knjiga više nije na popisu – ponovno skenirajte kategoriju.',
    program_not_found: 'Upravitelj datoteka nije moguće pokrenuti.',
    job_running: 'Ovaj je zadatak već u tijeku.',
    invalid_menu: 'Izbornik nije moguće izraditi.',
    outside_library: 'Mapa mora biti unutar knjižnice poslužitelja.',
    invalid_settings: 'Ova datoteka nije izvoz postavki Comic Commandera.',
    duplicate_changed:
      'Datoteka se promijenila od pretraživanja ili ipak nije istovjetna kopija – ostala je gdje jest.',
    trash_failed: 'Datoteku nije moguće premjestiti u koš za smeće.',
    already_exists: 'U mapi za duplikate već postoji datoteka s tim nazivom.',
    other_drive:
      'Mapa za duplikate nalazi se na drugom pogonu – datoteke se samo premještaju, nikad ne kopiraju.',
    read_only: 'Knjižnica je samo za čitanje: ništa se ne može premjestiti.',
    move_failed: 'Datoteku nije moguće premjestiti.',
    invalid_move_dir:
      'Ova mapa ne može primati duplikate. Odaberite praznu mapu (ili dosadašnju) koja nije kategorija i ne sadrži nijednu kategoriju.',
    invalid_import_dir:
      'Mapu za uvoz na poslužitelju nije moguće upotrijebiti: mora postojati, dopuštati pisanje i ne smije sadržavati kategoriju.',
    plan_expired: 'Ovaj plan više ne vrijedi – pogledajte ponovno.',
    old_set_aside:
      'Stara je knjiga u mapi za duplikate: nova nije mogla zauzeti njezino mjesto, a stara se nije mogla vratiti.',
    moved_partly:
      'Premješten je samo dio mape: ostatak je još na starom mjestu. Pogledajte oba mjesta.',
    exports_full: 'Mapa za skripte na poslužitelju je puna – uklonite stare skripte iz nje.',
    export_too_large: 'Skripta bi bila prevelika. Najprije počistite dio primjeraka.',
    invalid_export: 'Unesite apsolutne putanje, npr. /mnt/user/Comics.',
    backend_unavailable: 'Pozadinski servis ne odgovara.',
    unknown: 'Nešto je pošlo po zlu.',
  },
  settings: {
    title: 'Postavke',
    search: 'Pretraži postavke',
    searchPlaceholder: 'Traži…',
    sectionsLabel: 'Odjeljci',
    sections: {
      general: 'Općenito',
      grid: 'Naslovnice',
      reader: 'Čitač',
      thumbs: 'Minijature',
      storage: 'Predmemorija',
      file: 'Izvoz i uvoz',
    },
    results: (count) =>
      pick(count, {
        one: 'Pronađena je # postavka',
        few: 'Pronađene su # postavke',
        other: 'Pronađeno je # postavki',
      }),
    noResults: 'Nijedna postavka ne odgovara.',
    labels: {
      'general.language': 'Jezik',
      'appearance.theme': 'Shema boja',
      'grid.titles': 'Prikaži naziv datoteke ispod svake naslovnice',
      'grid.look': 'Izgled nove kategorije',
      'grid.size': 'Veličina naslovnica nove kategorije',
      'reader.mode': 'Stranice',
      'reader.zoom': 'Zum',
      'reader.rtl': 'Čitaj zdesna nalijevo (manga)',
      'reader.preload': 'Broj unaprijed učitanih stranica',
      'reader.zoomSlider': 'Prikaži klizač zuma',
      'reader.toolbarPinned': 'Uvijek prikaži alatnu traku',
      'thumbs.auto': 'Izradi naslovnice koje nedostaju nakon svakog skeniranja',
      'thumbs.threads': 'Broj dretvi za izradu minijatura',
      'covers.readSidecars': 'Koristi minijature pokraj knjiga',
      'covers.writeSidecars': 'Spremaj nove naslovnice pokraj knjiga',
      'covers.cacheLimitMb': 'Predmemorija naslovnica, najviše (MB)',
      'reader.cacheLimitMb': 'Raspakirane stranice, najviše (MB)',
    },
    hints: {
      'general.language': 'Mijenja se odmah, bez ponovnog pokretanja.',
      'appearance.theme':
        'Tamna je shema starog Comic Commandera; Papir i Tuš napravljene su za stripove.',
      'grid.titles': '',
      'grid.look': 'Kategorija koju ste već otvarali zadržava svoj izgled.',
      'grid.size': 'Kategorija koju ste već otvarali zadržava svoju veličinu.',
      'reader.mode': 'Jedna po jedna stranica ili sve stranice jedna ispod druge.',
      'reader.zoom':
        'Čemu čitač prilagođava stranicu. Čitač pamti što ste u njemu posljednje odabrali.',
      'reader.rtl': 'Knjige za koje tako piše u ComicInfo ionako se čitaju zdesna nalijevo.',
      'reader.preload': 'S više stranica listanje je brže, ali troši više memorije.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Radi tiho u pozadini; isključeno štedi bateriju i ne budi uspavani NAS.',
      'thumbs.threads':
        '0 odabire broj koji odgovara ovom računalu (najviše 4). Veći broj izrađuje toliko naslovnica istodobno, ali treba više memorije i može biti sporiji na jednom tvrdom disku.',
      'covers.readSidecars':
        'Datoteke poput „Svezak.jpg” ili „Svezak_xl.jpg” koje je ondje ostavio stari Comic Commander.',
      'covers.writeSidecars':
        'Isključeno prema zadanim postavkama: Comic Commander ništa ne zapisuje u vaše mape sa stripovima. Kad je uključeno, svaka se nova naslovnica sprema i pokraj svoje knjige („Svezak.cbz.jpg”) – postojeće se datoteke nikad ne zamjenjuju.',
      'covers.cacheLimitMb': 'Kad se predmemorija napuni, prvo se brišu najstarije naslovnice.',
      'reader.cacheLimitMb':
        'Stranice knjiga u formatima 7z i solidni RAR raspakiraju se jednom za čitanje.',
    },
    options: {
      'general.language': { system: 'Kao sustav' },
      'appearance.theme': {
        dark: 'Tamna',
        light: 'Svijetla',
        system: 'Kao sustav',
        paper: 'Papir',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Rešetka', shelf: 'Polica' },
      'grid.size': {
        category: 'Zadana veličina kategorije',
        smallest: 'Najmanja',
        largest: 'Najveća',
      },
      'reader.mode': { single: 'Jedna stranica', continuous: 'Neprekidno' },
      'reader.zoom': {
        width: 'Prilagodi širini',
        height: 'Prilagodi visini',
        page: 'Cijela stranica',
        full: 'Puna veličina',
        custom: 'Prilagođeni zum',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'promijenjeno',
    resetSection: 'Vrati zadano u ovom odjeljku',
    resetAll: 'Vrati sve zadane postavke',
    resetAllQuestion: 'Želite li sve postavke vratiti na zadane vrijednosti?',
    reset: 'Vrati zadano',
    cancel: 'Odustani',
    close: 'Zatvori',
    usageTitle: 'Zauzeto',
    usageLoading: 'Mjerenje…',
    coverUsage: (files, size) =>
      `Naslovnice: ${pick(files, { one: '# datoteka', few: '# datoteke', other: '# datoteka' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Raspakirane stranice: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Isprazni predmemoriju naslovnica',
    clearPages: 'Izbriši raspakirane stranice',
    cleared: 'Predmemorija je ispražnjena.',
    clearFailed: 'Predmemoriju nije moguće isprazniti.',
    clearWhileJob: 'Ne sada – upravo se izrađuju minijature.',
    defaultAppTitle: 'Zadana aplikacija za stripove',
    defaultAppIntroDirect:
      'Otvarajte datoteke stripova (.cbz, .cbr, .cb7, .cbt) dvoklikom izravno u Comic Commanderu.',
    defaultAppIntroWindows:
      'Registrirajte Comic Commander za datoteke stripova (.cbz, .cbr, .cb7, .cbt). Ako je neki format u Windowsima već dodijeljen drugoj aplikaciji, otvorit će se postavke sustava Windows da to potvrdite.',
    defaultAppUnavailable:
      'Zadanu aplikaciju moguće je postaviti samo iz instalirane aplikacije (ne iz lokalne razvojne verzije).',
    defaultAppFormatsLabel: 'Formati stripova',
    defaultAppLoading: 'Provjera trenutačne zadane aplikacije…',
    defaultAppLoadFailed: 'Trenutačnu zadanu aplikaciju nije moguće provjeriti.',
    defaultAppIsDefault: 'Zadana aplikacija',
    defaultAppOther: (app) => `Trenutačno: ${app}`,
    defaultAppNotDefault: 'Nije postavljeno',
    defaultAppUnknown: 'Nepoznato',
    defaultAppAllSet: 'Comic Commander zadana je aplikacija za sve formate stripova.',
    defaultAppApplyAll: 'Postavi za sve formate stripova',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Postavi za # odabrani format',
        few: 'Postavi za # odabrana formata',
        other: 'Postavi za # odabranih formata',
      }),
    defaultAppOpenSettings: 'Postavi u postavkama sustava Windows…',
    defaultAppSelectAll: 'Odaberi sve',
    defaultAppRefresh: 'Provjeri ponovno',
    defaultAppApplied: 'Comic Commander sada je zadana aplikacija za odabrane formate stripova.',
    defaultAppOpenedSettings:
      'Registrirano. Potvrdite formate stripova u postavkama sustava Windows – stanje će se ažurirati kad se vratite.',
    defaultAppCancelled: 'Prekinuto – zadana aplikacija nije promijenjena.',
    defaultAppPartial: (failed) => `Neke formate nije bilo moguće promijeniti (${failed}).`,
    defaultAppFailed: (reason) => `Zadanu aplikaciju nije moguće postaviti: ${reason}`,
    fileIntro:
      'Sve postavke u jednoj datoteci – da ih sačuvate ili prenesete na drugo računalo. Kategorije i mjesta na kojima ste stali s čitanjem nisu uključeni.',
    fileIntroWeb:
      'Sve postavke u jednoj datoteci. U pregledniku jezik, boje i čitač pripadaju ovom uređaju, a ograničenja predmemorije poslužitelju.',
    export: 'Izvezi…',
    import: 'Uvezi…',
    exported: (name) => `Spremljeno kao ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Uvezena je # postavka.',
        few: 'Uvezene su # postavke.',
        other: 'Uvezeno je # postavki.',
      }),
    importReplaces: 'Uvoz zamjenjuje trenutačne postavke.',
    chooseFile: 'Datoteka s postavkama',
    warning: {
      broken: (file) =>
        `Datoteka s postavkama bila je oštećena i spremljena je sa strane${file ? ` (${file})` : ''}. Koriste se zadane postavke.`,
      unreadable: 'Postavke nije moguće pročitati. Promjene se ne spremaju.',
      newer_version: 'Postavke je zapisala novija verzija. Promjene se ne spremaju.',
      invalid_value: (key) => `Odbačena je nevažeća vrijednost (${key}).`,
      unknown_dropped: 'Odbačena je nepoznata postavka.',
      not_imported:
        '„Spremaj nove naslovnice pokraj knjiga” nikad se ne preuzima iz datoteke – uključite ovdje ako to želite.',
      other: 'Došlo je do problema s postavkama.',
    },
    saveFailed: (reason) => `Postavke nije moguće spremiti: ${reason}`,
    dismiss: 'U redu',
  },
  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Nema kategorije',
    manage: 'Upravljaj kategorijama…',
    importOld: 'Uvezi staru konfiguraciju…',
    rescan: 'Skeniraj ponovno',
    cancel: 'Prekini',
    listLabel: 'Stripovi',
    books,
    updated: (ms, now) => `ažurirano ${ago(ms, now)}`,
    refreshing: 'ažuriranje…',
    stopInfo: 'Zaustavi čitanje ComicInfo (nastavlja se pri sljedećem skeniranju)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Iz knjiga se čitaju serijal, broj i autori (ComicInfo.xml) – ' +
      (left === null ? 'preostalo vrijeme još nije poznato' : `preostalo: ${left}`),
    scanning: (count, dirs) => `Skeniranje… ${books(count)} u ${foldersLoc(dirs)}`,
    cancelled: (count) => `Skeniranje je prekinuto – dosad pronađeno: ${books(count)}`,
    unreachable: (ms) => `Mapa nije dostupna – prikazuje se stanje od ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# povezana mapa preskočena',
        few: '# povezane mape preskočene',
        other: '# povezanih mapa preskočeno',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# mapa nije čitljiva',
        few: '# mape nisu čitljive',
        other: '# mapa nije čitljivo',
      }),
    truncated: 'Previše knjiga – popis završava na 500.000.',
    noBooks: (exts) => `U ovoj mapi nema knjiga vrste ${exts.join(' ')}.`,
    firstStartTitle: 'Još nema kategorija',
    firstStartText:
      'Kategorija je mapa sa stripovima; skenira se sa svim podmapama. Možete ih dodati više.',
    createCategory: 'Stvori kategoriju…',
    useComics: (dir) => `Upotrijebi ${dir}`,
    editCategory: 'Uredi kategoriju…',
    configBroken: 'Datoteka s kategorijama bila je oštećena i spremljena je sa strane.',
    serverRestarted:
      'Poslužitelj je ponovno pokrenut – naslovnice i stranice na ovoj stranici su zastarjele.',
    reload: 'Učitaj ponovno',
    settingsProblem: 'Postoji problem s postavkama.',
    openSettings: 'Otvori postavke…',
  },
  grid: {
    gridLabel: 'Stripovi',
    filter: 'Filtar',
    filterPlaceholder: 'Filtar  (+mora  -bez  "točan niz")',
    filterHint:
      'Riječi: barem jedna od njih. +riječ se mora pojaviti, -riječ ne smije. "riječi u nizu" (ili \'…\'): točno jedna za drugom.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Očisti filtar',
    thumbSize: 'Veličina naslovnica',
    sort: 'Redoslijed',
    sortModes: {
      path: 'Mapa i naziv',
      name: 'Naziv datoteke',
      series: 'Serijal i broj',
      date: 'Prvo najnovije',
      size: 'Prvo najveće',
    },
    views: { flat: 'Sve knjige', series: 'Serijali', folders: 'Mape' },
    viewLabel: 'Prikaz',
    looks: { grid: 'Rešetka', shelf: 'Polica' },
    lookLabel: 'Izgled',
    topOf: { flat: '', series: 'Svi serijali', folders: 'Sve mape' },
    levelNav: 'Razina',
    groupLabel: (kind, name, count, total, read) => {
      const volumes = (forms: 'nom' | 'gen') =>
        pick(total, {
          one: forms === 'nom' ? '# svezak' : '# sveska',
          few: '# sveska',
          other: '# svezaka',
        });
      const all = kind === 'series' ? volumes('nom') : books(total);
      const ofAll = kind === 'series' ? volumes('gen') : booksGen(total);
      return `${kind === 'series' ? 'Serijal' : 'Mapa'} ${name}, ${
        count === total ? all : `${n(count)} od ${ofAll}`
      }${read ? `, pročitano: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Radnje za ${name}`,
    openGroup: 'Otvori',
    readGroup: 'Čitaj prvu nepročitanu',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'naziv', folder: 'mapa' },
    toTop: 'Na vrh',
    toBottom: 'Na dno',
    noMatch: 'Nijedna knjiga ne odgovara filtru.',
    focused: (name, pos, count) => `${name}, ${n(pos)} od ${n(count)}`,
    bookMenu: (name) => `Radnje za ${name}`,
    read: 'Čitaj',
    openExternal: 'Otvori u zadanoj aplikaciji',
    download: 'Preuzmi',
    reveal: REVEAL,
    filterSeries: 'Filtriraj po serijalu',
    openFolder: 'Otvori mapu',
    copyPath: 'Kopiraj putanju',
    copied: 'Putanja je kopirana.',
    notCopied: 'Putanju nije moguće kopirati – preglednik to dopušta samo putem HTTPS-a.',
  },
  reader: {
    back: 'Natrag na naslovnice',
    backKey: 'Esc',
    page: (page, count) => `Stranica ${page} od ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Idi na stranicu',
    loading: 'Otvaranje knjige…',
    unpacking: 'Raspakiravanje…',
    modeSingle: 'Jedna stranica (S)',
    modeContinuous: 'Neprekidno (S)',
    zoom: 'Zum',
    zoomMode: 'Način zumiranja',
    fitWidth: 'Prilagodi širini',
    fitHeight: 'Prilagodi visini',
    fitPage: 'Cijela stranica',
    fullSize: 'Puna veličina',
    fullSizeIcon: '1:1',
    custom: 'Prilagođeni zum',
    zoomSlider: 'Prikaži klizač zuma',
    percent: (p) => `${p} %`,
    rotateLeft: 'Zakreni ulijevo',
    rotateRight: 'Zakreni udesno',
    toolbarPinned: 'Uvijek prikaži alatnu traku',
    zoomIs: (label) => `Zum: ${label}`,
    rotated: (deg) => `Zakrenuto za ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Zdesna nalijevo (M)',
    mangaFromInfo: 'Zdesna nalijevo – tako piše u knjizi (ComicInfo) (M)',
    fullscreen: 'Cijeli zaslon (F11)',
    nextBook: 'Sljedeća knjiga (])',
    prevBook: 'Prethodna knjiga ([)',
    pageFailed: 'Ovu stranicu nije moguće prikazati.',
    retry: 'Pokušaj ponovno',
    bookFailed: 'Ovu knjigu nije moguće pročitati.',
    openExternal: 'Otvori u zadanoj aplikaciji',
    download: 'Preuzmi',
    readerLabel: (name) => `Čitač: ${name}`,
    firstOfList: 'Ovo je prva knjiga na popisu.',
    lastOfList: 'Ovo je zadnja knjiga na popisu.',
  },
  menus: {
    menuBar: 'Izbornik',
    file: 'Datoteka',
    view: 'Prikaz',
    category: 'Kategorija',
    read: 'Čitanje',
    help: 'Pomoć',
    order: 'Redoslijed',
    zoom: 'Zum',
    paletteTitle: 'Paleta naredbi',
    palettePlaceholder: 'Upišite naredbu…',
    paletteEmpty: 'Nijedna naredba ne odgovara.',
    aboutTitle: 'O aplikaciji Comic Commander',
    aboutText:
      'Preglednik stripova za CBZ, CBR, CB7, CBT i PDF – naslovnice u rešetki, s ugrađenim čitačem.',
    version: 'Verzija',
    platform: 'Platforma',
    license: 'Licencija',
    licenseText: 'MIT',
    components: 'Komponente',
    componentsText:
      'Komponente otvorenog koda i njihove licencije: THIRD-PARTY-NOTICES.txt (isporučuje se s aplikacijom)',
    source: 'Izvorni kod',
    close: 'Zatvori',
  },
  categories: {
    manageTitle: 'Upravljanje kategorijama',
    listLabel: 'Kategorije',
    untitled: '(nova kategorija)',
    add: 'Dodaj',
    remove: 'Ukloni',
    moveUp: 'Pomakni gore',
    moveDown: 'Pomakni dolje',
    importOld: 'Uvezi staru konfiguraciju…',
    title: 'Naslov',
    titlePlaceholder: 'Ako je prazno: naziv mape',
    folder: 'Mapa',
    folderPlaceholder: '/putanja/do/stripova ili ~/Comics',
    folderPlaceholderWeb: 'Mapa na poslužitelju, npr. /comics',
    choose: 'Odaberi…',
    extensions: 'Vrste datoteka',
    icon: 'Ikona',
    sizes: 'Veličine minijatura',
    width: 'Širina',
    height: 'Visina',
    suffix: 'Sufiks datoteke',
    suffixHint:
      'Sufiks starih datoteka s minijaturama pokraj knjiga, npr. „_xl” za „Svezak_xl.jpg”.',
    defaultSize: 'Zadano',
    addSize: 'Dodaj veličinu',
    removeSize: 'Ukloni veličinu',
    initialFilter: 'Početni filtar',
    initialFilterHint: 'Primjenjuje se kad se kategorija prvi put otvori.',
    empty: 'Još nema kategorija. Dodajte jednu ili uvezite konfiguraciju starog Comic Commandera.',
    save: 'Spremi',
    cancel: 'Odustani',
    discardQuestion: 'Želite li odbaciti promjene?',
    discard: 'Odbaci',
    keepEditing: 'Nastavi uređivati',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Odaberite mapu.';
        case 'no_extension':
          return 'Odaberite barem jednu vrstu datoteka.';
        case 'no_size':
          return 'Potrebna je barem jedna veličina minijatura.';
        case 'too_many_sizes':
          return 'Najviše pet veličina minijatura.';
        case 'size_out_of_range':
          return 'Veličine moraju biti cijeli brojevi od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufiks ne smije sadržavati / \\ : i može imati najviše 20 znakova.';
      }
    },
    importTitle: 'Uvoz stare konfiguracije',
    importIntro: (file) => `Kategorije pronađene u datoteci ${file}:`,
    importNone: 'Datoteka ne sadrži nijednu upotrebljivu kategoriju.',
    importColTitle: 'Naslov',
    importColFolder: 'Mapa',
    importColTypes: 'Vrste datoteka',
    importColSizes: 'Veličine',
    importColNotes: 'Napomene',
    importSkipped: 'Nije uvezeno:',
    importAdd: 'Dodaj odabrano',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mapa nije pronađena (svejedno uvezeno).';
        case 'unsupported_extension':
          return `Vrsta datoteke ${note.detail ?? ''} nije podržana.`;
        case 'duplicate':
          return 'Već postoji.';
        case 'invalid_dims':
          return `Veličina ${note.detail ?? ''} izvan je raspona 32–2000 px.`;
        case 'invalid_dir':
          return 'Putanja mape nije apsolutna.';
        case 'no_extension':
          return 'Nema podržane vrste datoteka.';
        case 'too_many':
          return 'Dosegnuto je ograničenje od 50 kategorija.';
      }
    },
  },
  folders: {
    label: 'Mape na poslužitelju',
    roots: 'Knjižnica',
    listLabel: (path) => `Mape u ${path}`,
    up: 'Mapa više',
    open: 'Otvori',
    use: 'Upotrijebi ovu mapu',
    close: 'Zatvori',
    loading: 'Učitavanje…',
    empty: 'Ovdje nema mapa.',
    truncated: 'Prikazano je samo prvih 2000 mapa.',
  },
  jobs: {
    thumbsTitle: 'Izrada minijatura',
    thumbsIntro:
      'Izrađuje naslovnice koje nedostaju u svim veličinama pa se rešetka pomiče bez čekanja. Aplikaciju možete i dalje koristiti, a ovaj dijaloški okvir zatvoriti.',
    scope: 'Kategorije',
    allCategories: 'Sve kategorije',
    start: 'Pokreni',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Prekini',
    close: 'Zatvori',
    again: 'Pokreni ponovno',
    counting: (found, existing) => `Brojanje… nedostaje: ${n(found)}, već postoji: ${n(existing)}`,
    progressLabel: 'Napredak',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Izrađeno',
    skipped: 'Bez slike',
    errors: 'Pogreške',
    elapsed: 'Proteklo',
    remaining: 'Preostalo',
    current: 'Sada',
    paused: 'Pauzirano',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Izrađena je # minijatura.',
        few: 'Izrađene su # minijature.',
        other: 'Izrađeno je # minijatura.',
      }),
    cancelledMessage: (generated) => `Prekinuto – dosad izrađeno: ${n(generated)}.`,
    nothingToDo: 'Sve naslovnice već postoje.',
    errorListTitle: (count) => `Knjige s pogreškama (${n(count)})`,
    toolbar: (percent) => `Minijature ${percent} %`,
    toolbarCounting: 'Minijature: brojanje…',
    menuItem: 'Izradi minijature…',
  },
  filing: {
    title: {
      imports: 'Uvoz novih stripova',
      loose: 'Grupiranje nerazvrstanih stripova',
      empty: 'Uklanjanje praznih mapa',
      regroup: 'Pregrupiranje stripova',
    },
    intro: {
      imports: 'Pregledava knjige u mapi za uvoz i za svaku predlaže mjesto.',
      loose:
        'Traži knjige koje leže pokraj mapa knjižnice ili je svaki svezak u svojoj mapi („Godzilla 01”, „Godzilla 02”) i predlaže mapu.',
      empty: 'Traži mape u kojima nema nijedne datoteke.',
      regroup:
        'Slaže mape serijala u drugi raspored. Premještaju se cijele mape sa svime što je u njima; nazivi im ostaju.',
    },
    nothingChanges: 'Ništa se ne mijenja dok to ne potvrdite.',
    importFolder: (dir) => `Mapa za uvoz: ${dir}`,
    look: 'Pogledaj',
    lookAgain: 'Pogledaj ponovno',
    lookCancelled: 'Prekinuto – ništa nije promijenjeno.',
    keptPlan:
      'Ovaj je plan nastao prije učitavanja stranice. Pogledajte ponovno da se uključe i novije knjige.',
    step: {
      listing: 'Popisivanje knjiga…',
      reading: 'Čitanje novih knjiga…',
      comparing: 'Usporedba s knjižnicom…',
      planning: 'Odabir mapa…',
      folders: 'Traženje praznih mapa…',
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
      imports: 'U mapi za uvoz nema knjiga.',
      loose: 'Sve su knjige u mapama knjižnice.',
      empty: 'Nema praznih mapa.',
      regroup: 'Sve su mape serijala već u ovom rasporedu.',
    },
    layoutLabel: 'Nove mape',
    layout: {
      auto: 'Kao u knjižnici',
      letters2: 'a/ab/Serijal',
      letters1: 'a/Serijal',
      series: 'Serijal',
      flat: 'Bez mapa',
    },
    proposed: (shape) =>
      `U knjižnici nema mapa iz kojih bi se raspored mogao prepoznati. Prijedlog: ${shape} – gore možete odabrati drugi.`,
    order: (branches) => `Prepoznati raspored: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Novi primjerci knjiga koje već postoje',
    discard: {
      delete: 'Trajno izbriši',
      move: 'Premjesti u mapu za duplikate',
    },
    why: {
      new: 'Novo',
      copy: 'Već u knjižnici',
      better: 'Bolje od primjerka u knjižnici',
      askCopy: 'Možda već u knjižnici',
      askBranch: 'Kamo pripadaju?',
      taken: 'Ondje već postoji druga datoteka s tim nazivom',
      noSeries: 'Iz naziva se ne vidi serijal',
      unreadable: 'Nije moguće pročitati',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zauzimaju mjesto starog primjerka, koji se premješta u mapu za duplikate.',
      askCopy: 'S njima se ništa ne događa dok nešto ne odaberete.',
      askBranch: 'S njima se ništa ne događa dok nešto ne odaberete.',
      taken: 'Ostaju gdje jesu.',
      noSeries: 'Stavite ih u mapu s nazivom serijala i pogledajte ponovno.',
      unreadable: 'Ostaju gdje jesu.',
    },
    needsDuplicates:
      'Knjige zamjenjuje samo poslužitelj koji ima mapu za duplikate (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Sve ove',
    pages,
    sameAs: (path) => `isto kao ${path}`,
    maybeSameAs: (path) => `slično kao ${path}`,
    whatWith: (name) => `Što se događa s: ${name}`,
    stay: 'Ostavi gdje jest',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nova mapa)' : ''}`,
    discardIt: { delete: 'Izbriši', move: 'Među duplikate' },
    replaceIt: 'Zamijeni staru',
    showMore: (count) => `Prikaži još ${n(count)}`,
    more: (count) => `Još ${n(count)} dolazi na red pri sljedećem pregledu.`,
    unseen: (count) =>
      `${pick(count, {
        one: 'Za # knjigu u knjižnici naslovnica nije poznata',
        few: 'Za # knjige u knjižnici naslovnice nisu poznate',
        other: 'Za # knjiga u knjižnici naslovnice nisu poznate',
      })}: drugi se primjerak tada prepoznaje samo po nazivu. Pomaže „Izradi minijature”.`,
    mountPoints:
      'Prazno izgleda i mjesto pogona koji trenutačno nije priključen: provjerite ima li takvih na popisu.',
    folderCount: (count) => `Prazno, zajedno s praznim podmapama: ${folders(count)}`,
    emptyToo: 'Uklanjaju se i prazne mape.',
    intoSeries: 'U mapu svojeg serijala',
    merges: 'Mape istog serijala',
    mergesHint:
      'Njihove knjige idu u jednu mapu; knjiga čiji je naziv datoteke ondje zauzet ostaje gdje jest.',
    nearly: 'Možda isti serijal',
    seriesHint:
      'Odaberite knjige jednog serijala i upišite njegov naziv: idu u njegovu mapu – postojeću ili novu.',
    seriesName: 'Naziv serijala',
    giveSeries: 'Dodijeli',
    clearSeries: 'Poništi dodjelu',
    filterBooks: 'Filtriraj knjige',
    lastBooks: (count, when) => `Posljednji put: ${books(count)}, ${when}.`,
    undoingBooks: 'Knjige se vraćaju onamo odakle su posljednji put premještene.',
    regroupHint: (command: string) =>
      `Knjige istog serijala ovdje se ne spajaju. To radi „${command}”.`,
    areaLabel: 'Dio knjižnice',
    wholeCategory: 'Cijela kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Novi raspored',
    chooseShape: 'Odaberite',
    askShape: 'Odaberite novi raspored: prije premještanja prikazat će se popis mapa.',
    lastRun: (count, area, shape, when) =>
      `Posljednji put: ${folders(count)}${area ? ` iz ${area}` : ''} u raspored ${shape}, ${when}.`,
    undo: 'Poništi…',
    undoing: 'Mape se vraćaju onamo odakle su posljednji put premještene.',
    notBack: 'Ipak ne',
    nothingBack: 'Od posljednjeg premještanja ništa se ne može vratiti.',
    filterFolders: 'Filtriraj mape',
    allFolders: 'Sve',
    moveFolder: (from, to) => `Premjesti ${from} u ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – ondje već nešto postoji pa mapa ostaje`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nijedna mapa nije odabrana.'
        : `Za premještanje: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Ostaje kako jest',
    there: (count) =>
      pick(count, {
        one: '# mapa već je na pravom mjestu',
        few: '# mape već su na pravom mjestu',
        other: '# mapa već je na pravom mjestu',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nerazvrstana knjiga',
        few: '# nerazvrstane knjige',
        other: '# nerazvrstanih knjiga',
      }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# druga mapa', few: '# druge mape', other: '# drugih mapa' })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Premještena je # mapa serijala.',
        few: 'Premještene su # mape serijala.',
        other: 'Premješteno je # mapa serijala.',
      }),
    emptyGone: (count) => `Uklonjeno praznih mapa: ${n(count)}.`,
    skippedFolders: (count) => `Ostalo na mjestu: ${folders(count)}`,
    unknownFolder: 'Mapa',
    folderBecause: {
      already_exists: 'Ondje već postoji nešto s tim nazivom.',
      not_found: 'Mape više nema.',
      plan_expired: 'Mapa se promijenila od pregleda.',
      other_drive: 'Završila bi na drugom pogonu – mape se samo premještaju, nikad ne kopiraju.',
      move_failed: 'Mapu nije moguće premjestiti.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} za razvrstavanje${
              newFolders
                ? ` (${pick(newFolders, { one: '# nova mapa', few: '# nove mape', other: '# novih mapa' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} za zamjenu` : '',
        stay
          ? pick(stay, {
              one: '# knjiga ostaje gdje jest',
              few: '# knjige ostaju gdje jesu',
              other: '# knjiga ostaje gdje jest',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# novi primjerak trajno će se izbrisati iz mape za uvoz.',
        few: '# nova primjerka trajno će se izbrisati iz mape za uvoz.',
        other: '# novih primjeraka trajno će se izbrisati iz mape za uvoz.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# novi primjerak premjestit će se u mapu za duplikate.',
        few: '# nova primjerka premjestit će se u mapu za duplikate.',
        other: '# novih primjeraka premjestit će se u mapu za duplikate.',
      }),
    apply: {
      books: 'Izvrši',
      regroup: 'Premjesti mape',
      back: 'Vrati mape',
      folders: (count) => `Ukloni ${foldersAcc(count)}`,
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
    foldersLeft: (count) => `Više nije prazno pa ostaje: ${folders(count)}.`,
    stopped: 'Prekinuto – ostalo nije dirano.',
    coversLeft: (count) =>
      pick(count, {
        one: '# slika naslovnice nije se mogla premjestiti.',
        few: '# slike naslovnica nisu se mogle premjestiti.',
        other: '# slika naslovnica nije se moglo premjestiti.',
      }),
    skipped: (count) => `Ostalo na mjestu: ${books(count)}`,
    unknownBook: 'Knjiga',
    skippedBecause: {
      already_exists: 'Ondje već postoji datoteka s tim nazivom.',
      duplicate_changed: 'Datoteka se promijenila od pregleda ili ipak nije drugi primjerak.',
      other_drive: 'Nalazi se na drugom pogonu – datoteke se samo premještaju, nikad ne kopiraju.',
    },
    toolbar: (percent) => (percent === null ? 'Razvrstavanje…' : `Razvrstavanje ${percent} %`),
  },
  duplicates: {
    find: 'Pronađi duplikate…',
    findTitle: 'Traženje duplikata',
    intro: (category) =>
      `U kategoriji „${category}” traži knjige koje postoje dvaput: ista datoteka, isti svezak u drugom skenu, datoteci ili formatu ili isti naziv.`,
    noCategory: 'Najprije otvorite kategoriju s knjigama.',
    stages: 'Što se traži',
    stageIdentical: 'Istovjetne datoteke (uvijek)',
    stageSimilar: 'Iste prve stranice u drugoj datoteci ili formatu',
    stageScan: 'Isti svezak u drugom skenu – uspoređuje sve stranice mogućih parova',
    stageName: 'Isti naziv (Svezak 01 / Svezak 1) – prijedlog koji vi potvrđujete',
    markSimilar:
      'Primjerke s istim stranicama odmah označi za uklanjanje (inače samo istovjetne datoteke – ostale potvrđujete za svaku grupu)',
    markScan:
      'Označi i drugi sken istog sveska ako se podudara najmanje 90 % stranica (samo unutar iste glavne mape, nikad onaj s većim stranicama; crno-bijelo izdanje ili drugi jezik može izgledati isto)',
    scope: 'Gdje se traži',
    scopeAll: (count) => `Cijela kategorija (${books(count)})`,
    scopePart: (name, count) => `Samo „${name}” (${books(count)})`,
    threshold: 'Koliko prve stranice moraju biti slične',
    thresholds: { strict: 'Vrlo slične', normal: 'Uobičajeno', loose: 'Otprilike' },
    rulesTitle: 'Koji primjerak ostaje',
    rulesHint: 'Odozgo prema dolje: odlučuje prvo pravilo koje razlikuje primjerke.',
    rule: {
      complete: 'Nijedna stranica ne nedostaje',
      noCopyName: 'Naziv bez riječi „kopija”',
      nameStyle: 'Željeni način pisanja naziva',
      format: 'Željeni format',
      resolution: 'Veće stranice (od 15 %)',
      noExtras: 'Bez dodatnih stranica na početku ili kraju',
      pages: 'Više stranica',
      shortestPath: 'Kraća putanja',
      largerFile: 'Veća datoteka',
      newest: 'Najnoviji',
      oldest: 'Najstariji',
      hasComicInfo: 'S podacima ComicInfo',
      sameBytes: 'Prva od istovjetnih datoteka',
      preferred: 'Onaj iz knjižnice',
    },
    nameStyle: 'Način pisanja naziva',
    nameStyles: {
      underscores: 'S podvlakama (Asterix_01)',
      spaces: 'S razmacima (Asterix 01)',
    },
    ruleUp: (name) => `Pomakni „${name}” gore`,
    ruleDown: (name) => `Pomakni „${name}” dolje`,
    formatOrder: 'Formati, željeni na prvom mjestu',
    formatUp: (name) => `Daj prednost formatu ${name}`,
    start: 'Traži',
    again: 'Traži ponovno',
    pause: 'Pauziraj',
    resume: 'Nastavi',
    cancel: 'Odustani',
    close: 'Zatvori',
    show: (count) => `Prikaži ${groupsAcc(count)}`,
    phase: {
      listing: 'Popisivanje knjiga…',
      hashing: 'Usporedba datoteka…',
      fingerprinting: 'Usporedba prvih stranica…',
      scanning: 'Usporedba svih stranica mogućih parova…',
      grouping: 'Razvrstavanje…',
    },
    starting: 'Pokretanje…',
    progressLabel: 'Napredak',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pauzirano',
    none: 'Nema pronađenih duplikata.',
    found: (g, b) => `Pronađeno: ${groups(g)}, ukupno ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`nije provjeren isti sadržaj: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`nije otvoreno: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['drugi skenovi nisu traženi'] : []),
        ...(left.scanning ? [`nije uspoređeno stranicu po stranicu: ${books(left.scanning)}`] : []),
      ];
      return `Traženje je prekinuto – rezultat nije potpun${parts.length ? ` (${parts.join('; ')})` : ''}. Ponovno traženje nastavlja odande.`;
    },
    duration: (time) => `Trajanje ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} od ${n(of)} · Trajanje ${time}${left === null ? '' : ` · do kraja faze ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'manje od minute';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `oko ${m} min` : m === 0 ? `oko ${h} h` : `oko ${h} h ${m} min`;
    },
    truncatedNote: 'Više od 200.000 knjiga – ostatak nije pregledan.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# knjigu nije bilo moguće usporediti',
        few: '# knjige nije bilo moguće usporediti',
        other: '# knjiga nije bilo moguće usporediti',
      })} po stranicama (jednobojna naslovna stranica).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# knjigu nije bilo moguće usporediti',
        few: '# knjige nije bilo moguće usporediti',
        other: '# knjiga nije bilo moguće usporediti',
      })} stranicu po stranicu (manje od 5 stranica, prevelika ili oštećena).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# knjigu nije bilo moguće pročitati.',
        few: '# knjige nije bilo moguće pročitati.',
        other: '# knjiga nije bilo moguće pročitati.',
      }),
    cachePartly:
      'Nije bilo moguće zapamtiti sve pročitano – sljedeće će traženje neke knjige čitati ponovno.',
    cacheNone: 'Pročitano nije bilo moguće spremiti – sljedeće traženje počinje ispočetka.',
    toolbarDone: (g) => `Duplikati: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikati…'
        : `Duplikati ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikati · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} za uklanjanje iz ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} za vašu odluku`,
    groupPlan: (remove, open) =>
      `1 ostaje, ${n(remove)} za uklanjanje${open ? `, ${n(open)} za vašu odluku` : ''}`,
    undecided: (count) => `${n(count)} bez odluke`,
    groupsLabel: 'Grupe',
    copiesLabel: (pos, count, kind) => `Grupa ${n(pos)} od ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'odlučeno',
    groupUndecided: 'bez odluke',
    groupNothing: 'nema ničega za uklanjanje',
    groupShown: 'samo za uvid',
    onlyShown: (count) => `${n(count)} samo za uvid`,
    kind: {
      identical: 'istovjetno',
      scan: 'isti svezak',
      similar: 'iste prve stranice',
      contained: 'jedno u drugome',
      partial: 'djelomično isto',
      name: 'isti naziv',
    },
    state: {
      keep: 'Ostaje',
      remove: 'Uklanja se',
      suggested: 'Drugi primjerak? – odlučite vi',
      same: 'Ista datoteka (drugi naziv)',
      open: 'Bez odluke',
      shown: 'Nije drugi primjerak – samo za uvid',
    },
    reason: (rule) => `razlog: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vaš odabir',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `iznutra je ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} po stranici`,
    brokenPages: (count) =>
      pick(count, {
        one: '# stranica nije čitljiva',
        few: '# stranice nisu čitljive',
        other: '# stranica nije čitljivo',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medijan)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % stranica nalazi se i u ${name === null ? 'primjerku koji ostaje' : `„${name}”`}`,
    containedIn: (name) => `sadržano u „${name}”`,
    contains: (name) => `sadrži „${name}”`,
    samePages: 'sve su stranice iste',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} samo ovdje, ${AT[at]}`
        : mine === 0
          ? `ovdje nedostaje ${pages(theirs)}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# stranica je drukčija',
                few: '# stranice su drukčije',
                other: '# stranica je drukčije',
              })}, ${AT[at]}`
            : `${pages(mine)} ovdje, ${n(theirs)} ondje, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'i još # razlika', few: 'i još # razlike', other: 'i još # razlika' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referentni primjerak' : `razlikuje se za ${d} od 64`),
    links: (count) =>
      pick(count, {
        one: '# naziv za ovu datoteku',
        few: '# naziva za ovu datoteku',
        other: '# naziva za ovu datoteku',
      }),
    keepThis: 'Zadrži ovaj',
    mark: 'Ukloni',
    unmark: 'Nemoj ukloniti',
    read: 'Čitaj',
    applyRules: 'Primijeni pravila',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Počisti…' : `Počisti ${copies(count)} iz ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Više…',
    less: 'Manje',
    advanced: 'Napredno: što se traži i koji primjerak ostaje',
    script: 'Izvezi skriptu…',
    rules: 'Pravila…',
    help: 'Enter zadržava primjerak, razmaknica ga označava, a Delete čisti označene primjerke.',
    webNote:
      'Enter zadržava primjerak, a razmaknica ga označava. Ovaj poslužitelj nema mapu za duplikate: izvezite skriptu i sami je pokrenite ili zadajte mapu (upute za poslužitelj, „Cleaning up duplicates”).',
    empty: 'Nema više duplikata.',
    dedupeTitle: { trash: 'Čišćenje duplikata', move: 'Premještanje u mapu za duplikate' },
    wayLegend: 'Kamo',
    wayTrash: 'U koš za smeće',
    wayMove: 'U mapu za duplikate',
    wayFolder: (path) => `Mapa: ${path}`,
    wayNoFolder: 'Mapa još nije odabrana.',
    wayFolderHint:
      'Prazna mapa na istom pogonu. Putanja unutar kategorije ostaje sačuvana, skeniranje preskače tu mapu, a praznite je sami.',
    chooseFolder: 'Odaberi mapu…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# knjiga nije uključena',
        few: '# knjige nisu uključene',
        other: '# knjiga nije uključeno',
      })}: poslužitelj premješta samo primjerke s istim bajtovima ili potpuno istim stranicama.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# slika naslovnice pokraj njih nije se mogla premjestiti.',
        few: '# slike naslovnica pokraj njih nisu se mogle premjestiti.',
        other: '# slika naslovnica pokraj njih nije se moglo premjestiti.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `Premješta se ${TO[way]}: ${books(count)} iz ${groupsGen(g)} (${bytes(size)}), zajedno sa slikama naslovnica pokraj njih. Svaka se neposredno prije toga još jednom provjerava – datoteka koja se promijenila od traženja ostaje.`,
    dedupeKeep: 'ostaje',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupa bez odluke ostaje kakva jest.',
        few: '# grupe bez odluke ostaju kakve jesu.',
        other: '# grupa bez odluke ostaje kako jest.',
      }),
    dedupePartial:
      'Traženje je prekinuto: među knjigama koje nisu pregledane možda postoji bolji primjerak.',
    dedupeConfirm: (count, way) => `Premjesti ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ništa nije premješteno ${TO[way]}.`
        : `Premješteno ${TO[way]}: ${books(count)} (${bytes(size)}).`,
    dedupeCancelled: 'Prekinuto – ostalo ostaje gdje jest.',
    dedupeSkipped: (count) => `Ostalo na mjestu – ${books(count)}:`,
    scriptTitle: 'Izvoz skripte za čišćenje',
    scriptIntro: (count, size) =>
      `Skripta ljuske za ${copies(count)} (${bytes(size)}) koju sami pročitate i pokrenete ondje gdje je knjižnica – Comic Commander je nikad ne pokreće. Svaki korak ponovno provjerava datoteke.`,
    scriptAction: 'Što skripta radi',
    scriptMove: 'Premješta primjerke u mapu',
    scriptDelete: 'Trajno briše primjerke',
    scriptTarget: 'Mapa za primjerke',
    scriptTargetHint:
      'Prazna ili već korištena za to, s putanjom koja vrijedi ondje gdje se skripta pokreće.',
    scriptReplace: 'Zamijeni početak putanja',
    scriptReplaceHint:
      'Kad se knjižnica ondje gdje se skripta pokreće zove drukčije – u spremniku /comics, na računalu domaćinu /mnt/user/Comics.',
    scriptFrom: 'Početak ovdje',
    scriptTo: 'Početak ondje',
    scriptPreview: 'Prvi koraci',
    scriptPreviewing: 'Izrada pregleda…',
    scriptMaking: 'Izrada skripte…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# putanja počinje drukčije i ostaje kakva jest.',
        few: '# putanje počinju drukčije i ostaju kakve jesu.',
        other: '# putanja počinje drukčije i ostaje kako jest.',
      }),
    scriptLeftOut: (count) =>
      `Izostavljeno: ${copies(count)}. Nazivi s kontrolnim znakovima ne mogu stajati u skripti.`,
    scriptSave: 'Spremi…',
    scriptDownload: 'Preuzmi',
    scriptStore: 'Spremi na poslužitelj',
    scriptCopy: 'Kopiraj',
    scriptSaved: (name) => `Spremljeno: ${name}. Pokrenite naredbom: sh <datoteka>`,
    scriptStored: (path) =>
      `Spremljeno: ${path} – to je putanja u spremniku; na računalu domaćinu pogledajte u mapu povezanu s /config. Ondje pokrenite naredbom: sh <datoteka>`,
    scriptCopied: 'Kopirano.',
    scriptNotCopied: 'Kopiranje nije uspjelo – upotrijebite datoteku.',
  },
};

export default texts;
