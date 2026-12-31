import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('lv');

const books = (count: number) =>
  pick(count, { zero: '# grāmatu', one: '# grāmata', other: '# grāmatas' });
/** „ar 3 grāmatām“. */
const withBooks = (count: number) =>
  pick(count, { zero: '# grāmatām', one: '# grāmatu', other: '# grāmatām' });
const folders = (count: number) =>
  pick(count, { zero: '# mapju', one: '# mape', other: '# mapes' });
/** „dzēst 1 mapi“. */
const foldersAcc = (count: number) =>
  pick(count, { zero: '# mapju', one: '# mapi', other: '# mapes' });
const pages = (count: number) =>
  pick(count, { zero: '# lappušu', one: '# lappuse', other: '# lappuses' });
const groups = (count: number) =>
  pick(count, { zero: '# grupu', one: '# grupa', other: '# grupas' });
/** „no 3 grupām“. */
const fromGroups = (count: number) =>
  pick(count, { zero: 'no # grupām', one: 'no # grupas', other: 'no # grupām' });
const copies = (count: number) =>
  pick(count, { zero: '# kopiju', one: '# kopija', other: '# kopijas' });

const TO = { trash: 'uz atkritni', move: 'uz dublikātu mapi' };
const AT = { start: 'sākumā', middle: 'vidū', end: 'beigās' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Rādīt programmā Finder';
    case 'explorer':
      return 'Rādīt failu pārlūkā';
    default:
      return 'Rādīt failu pārvaldniekā';
  }
}

/** „tikko“, „pirms 3 min“, „pirms 2 h“, else date and time. */
function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'tikko';
  if (s < 3600) return `pirms ${Math.floor(s / 60)} min`;
  if (s < 86400) return `pirms ${Math.floor(s / 3600)} h`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `${i + 1}. kategorija`]),
    ),
    'app.palette': 'Komandu palete…',
    'app.manageCategories': 'Pārvaldīt kategorijas…',
    'app.importConfig': 'Importēt veco konfigurāciju…',
    'app.generateThumbs': 'Veidot sīktēlus…',
    'app.findDuplicates': 'Meklēt dublikātus…',
    'app.showDuplicates': 'Rādīt dublikātus',
    'app.importBooks': 'Importēt jaunus komiksus…',
    'app.groupBooks': 'Grupēt atsevišķos komiksus…',
    'app.regroupBooks': 'Pārgrupēt komiksus…',
    'app.removeEmptyFolders': 'Dzēst tukšās mapes…',
    'app.settings': 'Iestatījumi…',
    'app.defaultApp': 'Iestatīt kā komiksu noklusējuma lietotni…',
    'app.about': 'Par Comic Commander',
    'app.quit': 'Iziet',
    'app.rescan': 'Skenēt kategoriju vēlreiz',
    'app.focusMenu': 'Izvēļņu josla',
    'view.focusFilter': 'Filtrs',
    'view.mode.flat': 'Skats: visas grāmatas',
    'view.mode.series': 'Skats: sērijas',
    'view.mode.folders': 'Skats: mapes',
    'view.look.grid': 'Izskats: režģis',
    'view.look.shelf': 'Izskats: plaukts',
    'view.look.toggle': 'Pārslēgt režģi / plauktu',
    'view.sizeUp': 'Lielāki vāki',
    'view.sizeDown': 'Mazāki vāki',
    'view.sort.path': 'Secība: mape un nosaukums',
    'view.sort.name': 'Secība: faila nosaukums',
    'view.sort.series': 'Secība: sērija un numurs',
    'view.sort.date': 'Secība: vispirms jaunākās',
    'view.sort.size': 'Secība: vispirms lielākās',
    'view.toTop': 'Uz sākumu',
    'view.toBottom': 'Uz beigām',
    'grid.left': 'Kursors pa kreisi',
    'grid.right': 'Kursors pa labi',
    'grid.up': 'Kursors uz augšu',
    'grid.down': 'Kursors uz leju',
    'grid.pageUp': 'Lapu uz augšu',
    'grid.pageDown': 'Lapu uz leju',
    'grid.home': 'Pirmā grāmata',
    'grid.end': 'Pēdējā grāmata',
    'grid.read': 'Lasīt',
    'grid.menu': 'Darbības ar grāmatu…',
    'grid.escape': 'Notīrīt filtru',
    'grid.levelUp': 'Vienu līmeni augstāk',
    'book.openExternal': 'Atvērt noklusējuma lietotnē',
    'book.download': 'Lejupielādēt',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrēt sēriju',
    'book.openFolder': 'Atvērt mapi',
    'book.copyPath': 'Kopēt ceļu',
    'reader.next': 'Nākamā lappuse',
    'reader.prev': 'Iepriekšējā lappuse',
    'reader.right': 'Lappuse pa labi',
    'reader.left': 'Lappuse pa kreisi',
    'reader.first': 'Pirmā lappuse',
    'reader.last': 'Pēdējā lappuse',
    'reader.rightEnd': 'Pēdējā lappuse pa labi',
    'reader.leftEnd': 'Pēdējā lappuse pa kreisi',
    'reader.toggleMode': 'Viena lappuse / nepārtraukti',
    'reader.zoom.width': 'Pielāgot platumam',
    'reader.zoom.height': 'Pielāgot augstumam',
    'reader.zoom.page': 'Visa lappuse',
    'reader.zoom.full': 'Pilns izmērs',
    'reader.zoom.next': 'Nākamais tālummaiņas režīms',
    'reader.zoom.prev': 'Iepriekšējais tālummaiņas režīms',
    'reader.zoomIn': 'Tuvināt',
    'reader.zoomOut': 'Tālināt',
    'reader.toggleZoomSlider': 'Rādīt tālummaiņas slīdni',
    'reader.rotateLeft': 'Pagriezt pa kreisi',
    'reader.rotateRight': 'Pagriezt pa labi',
    'reader.toggleToolbar': 'Vienmēr rādīt rīkjoslu',
    'reader.toggleRtl': 'No labās uz kreiso (manga)',
    'reader.fullscreen': 'Pilnekrāna režīms',
    'reader.nextBook': 'Nākamā grāmata',
    'reader.prevBook': 'Iepriekšējā grāmata',
    'reader.close': 'Atpakaļ pie vākiem',
  },
  errors: {
    not_found: 'Mape nepastāv.',
    permission_denied: 'Piekļuve liegta.',
    not_a_directory: 'Tā nav mape.',
    invalid_path: 'Lūdzu, ievadiet absolūtu ceļu (vai tādu, kas sākas ar ~).',
    no_home_directory: 'Neizdevās noteikt jūsu mājas mapi.',
    io: 'Mapi neizdevās nolasīt.',
    invalid_categories: 'Kategorijas neizdevās saglabāt – lūdzu, pārbaudiet ierakstus.',
    invalid_legacy_config: 'Šis fails nav vecā Comic Commander konfigurācija.',
    unknown_category: 'Šī kategorija vairs nepastāv.',
    archive_error: 'Grāmata ir bojāta vai tās formātu nevar nolasīt.',
    archive_too_large: 'Grāmata ir pārāk liela, lai to droši nolasītu.',
    archive_encrypted: 'Grāmata ir šifrēta.',
    unsupported_format: 'Šis grāmatu formāts vēl netiek atbalstīts.',
    unsupported_image: 'Attēlu nevar nolasīt.',
    no_image: 'Grāmatā nav neviena attēla.',
    timeout: 'Grāmatas nolasīšana ilga pārāk ilgi.',
    busy: 'Pašlaik ir pārāk daudz darāmā – lūdzu, mēģiniet vēlreiz.',
    unknown_book: 'Grāmatas vairs nav sarakstā – skenējiet kategoriju vēlreiz.',
    program_not_found: 'Failu pārvaldnieku neizdevās palaist.',
    job_running: 'Šis uzdevums jau tiek izpildīts.',
    invalid_menu: 'Izvēlni neizdevās izveidot.',
    outside_library: 'Mapei jāatrodas servera bibliotēkā.',
    invalid_settings: 'Šis fails nav Comic Commander iestatījumu eksports.',
    duplicate_changed:
      'Fails kopš meklēšanas ir mainījies vai tomēr nav precīza kopija – tas palika savā vietā.',
    trash_failed: 'Failu neizdevās pārvietot uz atkritni.',
    already_exists: 'Dublikātu mapē jau ir fails ar šādu nosaukumu.',
    other_drive: 'Dublikātu mape ir citā diskā – faili tiek tikai pārvietoti, nekad kopēti.',
    read_only: 'Bibliotēka ir tikai lasāma: neko nevar pārvietot.',
    move_failed: 'Failu neizdevās pārvietot.',
    invalid_move_dir:
      'Šī mape neder dublikātiem. Izvēlieties tukšu mapi (vai līdzšinējo), kas nav kategorija un nevienu kategoriju nesatur.',
    invalid_import_dir:
      'Servera importa mapi nevar izmantot: tai jāpastāv, jābūt rakstāmai, un tajā nedrīkst būt kategoriju.',
    plan_expired: 'Šis plāns vairs nav derīgs – pārbaudiet vēlreiz.',
    old_set_aside:
      'Vecā grāmata ir dublikātu mapē: jaunā nevarēja ieņemt tās vietu, un veco neizdevās pārvietot atpakaļ.',
    moved_partly:
      'Izdevās pārvietot tikai daļu mapes: pārējais joprojām ir vecajā vietā. Apskatiet abas.',
    exports_full: 'Skriptu mape serverī ir pilna – izdzēsiet tajā vecos skriptus.',
    export_too_large: 'Skripts būtu pārāk liels. Vispirms iztīriet daļu kopiju.',
    invalid_export: 'Lūdzu, ievadiet absolūtus ceļus, piemēram, /mnt/user/Comics.',
    backend_unavailable: 'Aizmugursistēma neatbild.',
    unknown: 'Radās kļūda.',
  },
  settings: {
    title: 'Iestatījumi',
    search: 'Meklēt iestatījumos',
    searchPlaceholder: 'Meklēt…',
    sectionsLabel: 'Sadaļas',
    sections: {
      general: 'Vispārīgi',
      grid: 'Vāki',
      reader: 'Lasītājs',
      thumbs: 'Sīktēli',
      storage: 'Kešatmiņa',
      file: 'Eksports un imports',
    },
    results: (count) =>
      pick(count, {
        zero: 'Atrasti # iestatījumi',
        one: 'Atrasts # iestatījums',
        other: 'Atrasti # iestatījumi',
      }),
    noResults: 'Neviens iestatījums neatbilst.',
    labels: {
      'general.language': 'Valoda',
      'appearance.theme': 'Krāsu shēma',
      'grid.titles': 'Rādīt faila nosaukumu zem katra vāka',
      'grid.look': 'Jaunas kategorijas izskats',
      'grid.size': 'Vāku izmērs jaunā kategorijā',
      'reader.mode': 'Lappuses',
      'reader.zoom': 'Tālummaiņa',
      'reader.rtl': 'Lasīt no labās uz kreiso (manga)',
      'reader.preload': 'Iepriekš ielādētās lappuses',
      'reader.zoomSlider': 'Rādīt tālummaiņas slīdni',
      'reader.toolbarPinned': 'Vienmēr rādīt rīkjoslu',
      'thumbs.auto': 'Izveidot trūkstošos vākus pēc katras skenēšanas',
      'thumbs.threads': 'Pavedieni sīktēlu veidošanai',
      'covers.readSidecars': 'Izmantot sīktēlus blakus grāmatām',
      'covers.writeSidecars': 'Saglabāt jaunos vākus blakus grāmatām',
      'covers.cacheLimitMb': 'Vāku kešatmiņa, ne vairāk kā (MB)',
      'reader.cacheLimitMb': 'Izpakotās lappuses, ne vairāk kā (MB)',
    },
    hints: {
      'general.language': 'Mainās uzreiz, bez restartēšanas.',
      'appearance.theme':
        '„Tumša” ir vecā Comic Commander shēma; „Papīrs” un „Tuša” ir veidotas komiksiem.',
      'grid.titles': '',
      'grid.look': 'Kategorija, kas jau ir atvērta, saglabā savu izskatu.',
      'grid.size': 'Kategorija, kas jau ir atvērta, saglabā savu izmēru.',
      'reader.mode': 'Pa vienai lappusei vai visas lappuses cita zem citas.',
      'reader.zoom': 'Kam lasītājs pielāgo lappusi. Tur izvēlēto lasītājs atceras.',
      'reader.rtl':
        'Grāmatas, kurām tas norādīts ComicInfo, jebkurā gadījumā tiek lasītas no labās uz kreiso.',
      'reader.preload': 'Vairāk lappušu ļauj ātrāk šķirstīt, bet aizņem vairāk atmiņas.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Klusi darbojas fonā; izslēgts tas taupa akumulatoru un netraucē guļošu NAS.',
      'thumbs.threads':
        '0 izvēlas šim datoram piemērotu skaitu (ne vairāk kā 4). Lielāks skaits vienlaikus veido vairāk vāku, bet prasa vairāk atmiņas un ar vienu cieto disku var būt lēnāks.',
      'covers.readSidecars':
        'Tādi faili kā „Sējums.jpg” vai „Sējums_xl.jpg”, ko tur atstājis vecais Comic Commander.',
      'covers.writeSidecars':
        'Pēc noklusējuma izslēgts: Comic Commander neko neraksta jūsu komiksu mapēs. Ja ieslēgts, katrs jaunais vāks tiek saglabāts arī blakus grāmatai („Sējums.cbz.jpg”) – esošie faili nekad netiek aizstāti.',
      'covers.cacheLimitMb': 'Kad kešatmiņa ir pilna, vispirms tiek dzēsti vecākie vāki.',
      'reader.cacheLimitMb':
        '7z un nedalāmo (solid) RAR grāmatu lappuses lasīšanai tiek vienreiz izpakotas.',
    },
    options: {
      'general.language': { system: 'Kā sistēmā' },
      'appearance.theme': {
        dark: 'Tumša',
        light: 'Gaiša',
        system: 'Kā sistēmā',
        paper: 'Papīrs',
        ink: 'Tuša',
      },
      'grid.look': { grid: 'Režģis', shelf: 'Plaukts' },
      'grid.size': {
        category: 'Kategorijas noklusējums',
        smallest: 'Mazākais',
        largest: 'Lielākais',
      },
      'reader.mode': { single: 'Viena lappuse', continuous: 'Nepārtraukti' },
      'reader.zoom': {
        width: 'Pielāgot platumam',
        height: 'Pielāgot augstumam',
        page: 'Visa lappuse',
        full: 'Pilns izmērs',
        custom: 'Pielāgota tālummaiņa',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'mainīts',
    resetSection: 'Atiestatīt šo sadaļu',
    resetAll: 'Atiestatīt visus iestatījumus',
    resetAllQuestion: 'Vai atjaunot visu iestatījumu noklusējuma vērtības?',
    reset: 'Atiestatīt',
    cancel: 'Atcelt',
    close: 'Aizvērt',
    usageTitle: 'Aizņemts',
    usageLoading: 'Mēra…',
    coverUsage: (files, size) =>
      `Vāki: ${pick(files, { zero: '# failu', one: '# fails', other: '# faili' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Izpakotās lappuses: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Notīrīt vāku kešatmiņu',
    clearPages: 'Dzēst izpakotās lappuses',
    cleared: 'Kešatmiņa ir notīrīta.',
    clearFailed: 'Kešatmiņu neizdevās notīrīt.',
    clearWhileJob: 'Pašlaik nevar – tiek veidoti sīktēli.',
    defaultAppTitle: 'Komiksu noklusējuma lietotne',
    defaultAppIntroDirect:
      'Ar dubultklikšķi atvērt komiksu failus (.cbz, .cbr, .cb7, .cbt) tieši lietotnē Comic Commander.',
    defaultAppIntroWindows:
      'Reģistrēt Comic Commander komiksu failiem (.cbz, .cbr, .cb7, .cbt). Ja Windows kādu formātu jau ir piesaistījis citai lietotnei, tiks atvērti Windows iestatījumi, kur varēsiet to apstiprināt.',
    defaultAppUnavailable:
      'Noklusējuma lietotni var iestatīt tikai instalētā lietotnē (ne lokālā izstrādes būvējumā).',
    defaultAppFormatsLabel: 'Komiksu formāti',
    defaultAppLoading: 'Pārbauda pašreizējo noklusējuma lietotni…',
    defaultAppLoadFailed: 'Pašreizējo noklusējuma lietotni neizdevās pārbaudīt.',
    defaultAppIsDefault: 'Noklusējuma lietotne',
    defaultAppOther: (app) => `Pašlaik: ${app}`,
    defaultAppNotDefault: 'Nav iestatīta',
    defaultAppUnknown: 'Nezināma',
    defaultAppAllSet: 'Comic Commander ir visu komiksu formātu noklusējuma lietotne.',
    defaultAppApplyAll: 'Iestatīt visiem komiksu formātiem',
    defaultAppApplySelected: (count) =>
      pick(count, {
        zero: 'Iestatīt # atlasītajiem formātiem',
        one: 'Iestatīt # atlasītajam formātam',
        other: 'Iestatīt # atlasītajiem formātiem',
      }),
    defaultAppOpenSettings: 'Iestatīt Windows iestatījumos…',
    defaultAppSelectAll: 'Atlasīt visus',
    defaultAppRefresh: 'Pārbaudīt vēlreiz',
    defaultAppApplied: 'Comic Commander tagad ir atlasīto komiksu formātu noklusējuma lietotne.',
    defaultAppOpenedSettings:
      'Reģistrēts. Apstipriniet komiksu formātus Windows iestatījumos – statuss atjaunināsies, kad atgriezīsieties.',
    defaultAppCancelled: 'Atcelts – noklusējuma lietotne netika mainīta.',
    defaultAppPartial: (failed) => `Dažus formātus neizdevās mainīt (${failed}).`,
    defaultAppFailed: (reason) => `Noklusējuma lietotni neizdevās iestatīt: ${reason}`,
    fileIntro:
      'Visi iestatījumi vienā failā – glabāšanai vai pārnešanai uz citu datoru. Kategorijas un lasīšanas vietas tajā nav iekļautas.',
    fileIntroWeb:
      'Visi iestatījumi vienā failā. Pārlūkā valoda, krāsas un lasītājs attiecas uz šo ierīci; kešatmiņas ierobežojumi – uz serveri.',
    export: 'Eksportēt…',
    import: 'Importēt…',
    exported: (name) => `Saglabāts kā ${name}.`,
    imported: (count) =>
      pick(count, {
        zero: 'Pārņemti # iestatījumi.',
        one: 'Pārņemts # iestatījums.',
        other: 'Pārņemti # iestatījumi.',
      }),
    importReplaces: 'Importējot tiek aizstāti pašreizējie iestatījumi.',
    chooseFile: 'Iestatījumu fails',
    warning: {
      broken: (file) =>
        `Iestatījumu fails bija bojāts un ir nolikts malā${file ? ` (${file})` : ''}. Tiek izmantotas noklusējuma vērtības.`,
      unreadable: 'Iestatījumus neizdevās nolasīt. Izmaiņas netiek saglabātas.',
      newer_version: 'Iestatījumus ir saglabājusi jaunāka versija. Izmaiņas netiek saglabātas.',
      invalid_value: (key) => `Nederīga vērtība tika atmesta (${key}).`,
      unknown_dropped: 'Nezināms iestatījums tika atmests.',
      not_imported:
        '„Saglabāt jaunos vākus blakus grāmatām” nekad netiek pārņemts no faila – ja vēlaties, ieslēdziet to šeit.',
      other: 'Radās problēma ar iestatījumiem.',
    },
    saveFailed: (reason) => `Iestatījumus neizdevās saglabāt: ${reason}`,
    dismiss: 'Labi',
  },
  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Nav kategorijas',
    manage: 'Pārvaldīt kategorijas…',
    importOld: 'Importēt veco konfigurāciju…',
    rescan: 'Skenēt vēlreiz',
    cancel: 'Atcelt',
    listLabel: 'Komiksi',
    books,
    updated: (ms, now) => `atjaunināts ${ago(ms, now)}`,
    refreshing: 'atjaunina…',
    stopInfo: 'Apturēt ComicInfo lasīšanu (turpināsies nākamajā skenēšanā)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      `No grāmatām tiek nolasīta sērija, numurs un autori (ComicInfo.xml) – ${
        left === null ? 'atlikušais laiks vēl nav zināms' : `atlicis ${left}`
      }`,
    scanning: (count, dirs) =>
      `Skenē… ${books(count)} ${pick(dirs, { zero: '# mapēs', one: '# mapē', other: '# mapēs' })}`,
    cancelled: (count) => `Skenēšana atcelta – līdz šim atrasts: ${books(count)}`,
    unreachable: (ms) => `Mape nav pieejama – rādīts stāvoklis uz ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        zero: '# saistītas mapes izlaistas',
        one: '# saistīta mape izlaista',
        other: '# saistītas mapes izlaistas',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        zero: '# mapes nav nolasāmas',
        one: '# mape nav nolasāma',
        other: '# mapes nav nolasāmas',
      }),
    truncated: 'Pārāk daudz grāmatu – saraksts beidzas pie 500 000.',
    noBooks: (exts) => `Šajā mapē nav šādu tipu grāmatu: ${exts.join(' ')}`,
    firstStartTitle: 'Vēl nav nevienas kategorijas',
    firstStartText:
      'Kategorija ir mape ar komiksiem; tā tiek skenēta kopā ar visām apakšmapēm. Varat pievienot vairākas.',
    createCategory: 'Izveidot kategoriju…',
    useComics: (dir) => `Izmantot ${dir}`,
    editCategory: 'Rediģēt kategoriju…',
    configBroken: 'Kategoriju fails bija bojāts un ir nolikts malā.',
    serverRestarted:
      'Serveris tika restartēts – šajā lapā redzamie vāki un lappuses ir novecojuši.',
    reload: 'Pārlādēt',
    settingsProblem: 'Radās problēma ar iestatījumiem.',
    openSettings: 'Atvērt iestatījumus…',
  },
  grid: {
    gridLabel: 'Komiksi',
    filter: 'Filtrs',
    filterPlaceholder: 'Filtrs  (+jābūt  -bez  "frāze")',
    filterHint:
      'Vārdi: vismaz viens no tiem. +vārdam jābūt, -vārda nedrīkst būt. "vairāki vārdi" (vai \'…\'): tieši cits aiz cita.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Notīrīt filtru',
    thumbSize: 'Vāku izmērs',
    sort: 'Secība',
    sortModes: {
      path: 'Mape un nosaukums',
      name: 'Faila nosaukums',
      series: 'Sērija un numurs',
      date: 'Vispirms jaunākās',
      size: 'Vispirms lielākās',
    },
    views: { flat: 'Visas grāmatas', series: 'Sērijas', folders: 'Mapes' },
    viewLabel: 'Skats',
    looks: { grid: 'Režģis', shelf: 'Plaukts' },
    lookLabel: 'Izskats',
    topOf: { flat: '', series: 'Visas sērijas', folders: 'Visas mapes' },
    levelNav: 'Līmenis',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { zero: '# sējumu', one: '# sējums', other: '# sējumi' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { zero: '# sējumiem', one: '# sējuma', other: '# sējumiem' })
          : pick(total, { zero: '# grāmatām', one: '# grāmatas', other: '# grāmatām' });
      return `${kind === 'series' ? 'Sērija' : 'Mape'} ${name}, ${
        count === total ? all : `${n(count)} no ${of}`
      }${read ? `, izlasīts: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Darbības: ${name}`,
    openGroup: 'Atvērt',
    readGroup: 'Lasīt pirmo nelasīto',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nosaukums', folder: 'mape' },
    toTop: 'Uz sākumu',
    toBottom: 'Uz beigām',
    noMatch: 'Neviena grāmata neatbilst filtram.',
    focused: (name, pos, count) => `${name}, ${n(pos)} no ${n(count)}`,
    bookMenu: (name) => `Darbības: ${name}`,
    read: 'Lasīt',
    openExternal: 'Atvērt noklusējuma lietotnē',
    download: 'Lejupielādēt',
    reveal: reveal(),
    filterSeries: 'Filtrēt sēriju',
    openFolder: 'Atvērt mapi',
    copyPath: 'Kopēt ceļu',
    copied: 'Ceļš nokopēts.',
    notCopied: 'Ceļu neizdevās nokopēt – pārlūks to atļauj tikai ar HTTPS.',
  },
  reader: {
    back: 'Atpakaļ pie vākiem',
    backKey: 'Esc',
    page: (page, count) => `${page}. lappuse no ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Pāriet uz lappusi',
    loading: 'Atver grāmatu…',
    unpacking: 'Izpako…',
    modeSingle: 'Viena lappuse (S)',
    modeContinuous: 'Nepārtraukti (S)',
    zoom: 'Tālummaiņa',
    zoomMode: 'Tālummaiņas režīms',
    fitWidth: 'Pielāgot platumam',
    fitHeight: 'Pielāgot augstumam',
    fitPage: 'Visa lappuse',
    fullSize: 'Pilns izmērs',
    fullSizeIcon: '1:1',
    custom: 'Pielāgota tālummaiņa',
    zoomSlider: 'Rādīt tālummaiņas slīdni',
    percent: (p) => `${p} %`,
    rotateLeft: 'Pagriezt pa kreisi',
    rotateRight: 'Pagriezt pa labi',
    toolbarPinned: 'Vienmēr rādīt rīkjoslu',
    zoomIs: (label) => `Tālummaiņa: ${label}`,
    rotated: (deg) => `Pagriezts par ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'No labās uz kreiso (M)',
    mangaFromInfo: 'No labās uz kreiso – tā norādīts grāmatā (ComicInfo) (M)',
    fullscreen: 'Pilnekrāna režīms (F11)',
    nextBook: 'Nākamā grāmata (])',
    prevBook: 'Iepriekšējā grāmata ([)',
    pageFailed: 'Šo lappusi nevar parādīt.',
    retry: 'Mēģināt vēlreiz',
    bookFailed: 'Šo grāmatu nevar nolasīt.',
    openExternal: 'Atvērt noklusējuma lietotnē',
    download: 'Lejupielādēt',
    readerLabel: (name) => `Lasītājs: ${name}`,
    firstOfList: 'Šī ir pirmā grāmata sarakstā.',
    lastOfList: 'Šī ir pēdējā grāmata sarakstā.',
  },
  menus: {
    menuBar: 'Izvēlne',
    file: 'Fails',
    view: 'Skats',
    category: 'Kategorija',
    read: 'Lasīt',
    help: 'Palīdzība',
    order: 'Secība',
    zoom: 'Tālummaiņa',
    paletteTitle: 'Komandu palete',
    palettePlaceholder: 'Ierakstiet komandu…',
    paletteEmpty: 'Neviena komanda neatbilst.',
    aboutTitle: 'Par Comic Commander',
    aboutText:
      'Komiksu pārlūks CBZ, CBR, CB7, CBT un PDF failiem – vāki režģī un iebūvēts lasītājs.',
    version: 'Versija',
    platform: 'Platforma',
    license: 'Licence',
    licenseText: 'MIT',
    components: 'Komponenti',
    componentsText:
      'Atvērtā pirmkoda komponenti un to licences: THIRD-PARTY-NOTICES.txt (iekļauts lietotnē)',
    source: 'Pirmkods',
    close: 'Aizvērt',
  },
  categories: {
    manageTitle: 'Pārvaldīt kategorijas',
    listLabel: 'Kategorijas',
    untitled: '(jauna kategorija)',
    add: 'Pievienot',
    remove: 'Noņemt',
    moveUp: 'Pārvietot augstāk',
    moveDown: 'Pārvietot zemāk',
    importOld: 'Importēt veco konfigurāciju…',
    title: 'Nosaukums',
    titlePlaceholder: 'Ja tukšs – mapes nosaukums',
    folder: 'Mape',
    folderPlaceholder: '/ceļš/uz/komiksiem vai ~/Comics',
    folderPlaceholderWeb: 'Mape serverī, piem., /comics',
    choose: 'Izvēlēties…',
    extensions: 'Failu tipi',
    icon: 'Ikona',
    sizes: 'Sīktēlu izmēri',
    width: 'Platums',
    height: 'Augstums',
    suffix: 'Blakusfaila sufikss',
    suffixHint: 'Veco sīktēlu failu sufikss blakus grāmatām, piem., „_xl” failam „Sējums_xl.jpg”.',
    defaultSize: 'Noklusējums',
    addSize: 'Pievienot izmēru',
    removeSize: 'Noņemt izmēru',
    initialFilter: 'Sākotnējais filtrs',
    initialFilterHint: 'Tiek lietots, kad kategorija tiek atvērta pirmo reizi.',
    empty:
      'Vēl nav nevienas kategorijas. Pievienojiet kādu vai importējiet vecā Comic Commander konfigurāciju.',
    save: 'Saglabāt',
    cancel: 'Atcelt',
    discardQuestion: 'Vai atmest izmaiņas?',
    discard: 'Atmest',
    keepEditing: 'Turpināt rediģēt',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Lūdzu, izvēlieties mapi.';
        case 'no_extension':
          return 'Izvēlieties vismaz vienu faila tipu.';
        case 'no_size':
          return 'Nepieciešams vismaz viens sīktēlu izmērs.';
        case 'too_many_sizes':
          return 'Ne vairāk kā pieci sīktēlu izmēri.';
        case 'size_out_of_range':
          return 'Izmēriem jābūt veseliem skaitļiem no 32 līdz 2000 px.';
        case 'bad_suffix':
          return 'Sufiksā nedrīkst būt / \\ : un tas nedrīkst būt garāks par 20 rakstzīmēm.';
      }
    },
    importTitle: 'Importēt veco konfigurāciju',
    importIntro: (file) => `Failā ${file} atrastās kategorijas:`,
    importNone: 'Failā nav nevienas izmantojamas kategorijas.',
    importColTitle: 'Nosaukums',
    importColFolder: 'Mape',
    importColTypes: 'Failu tipi',
    importColSizes: 'Izmēri',
    importColNotes: 'Piezīmes',
    importSkipped: 'Nav importēts:',
    importAdd: 'Pievienot atlasītās',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mape nav atrasta (tomēr importēta).';
        case 'unsupported_extension':
          return `Faila tips ${note.detail ?? ''} netiek atbalstīts.`;
        case 'duplicate':
          return 'Jau pastāv.';
        case 'invalid_dims':
          return `Izmērs ${note.detail ?? ''} ir ārpus 32–2000 px.`;
        case 'invalid_dir':
          return 'Nav absolūta mapes ceļa.';
        case 'no_extension':
          return 'Nav atbalstīta faila tipa.';
        case 'too_many':
          return 'Sasniegts 50 kategoriju ierobežojums.';
      }
    },
  },
  folders: {
    label: 'Mapes serverī',
    roots: 'Bibliotēka',
    listLabel: (path) => `Mapes: ${path}`,
    up: 'Vienu mapi augstāk',
    open: 'Atvērt',
    use: 'Izmantot šo mapi',
    close: 'Aizvērt',
    loading: 'Ielādē…',
    empty: 'Šeit nav mapju.',
    truncated: 'Tiek rādītas tikai pirmās 2000 mapes.',
  },
  jobs: {
    thumbsTitle: 'Veidot sīktēlus',
    thumbsIntro:
      'Izveido trūkstošos vākus visos izmēros, lai režģi varētu ritināt bez gaidīšanas. Lietotni var turpināt lietot, un šo dialoglodziņu var aizvērt.',
    scope: 'Kategorijas',
    allCategories: 'Visas kategorijas',
    start: 'Sākt',
    pause: 'Pauzēt',
    resume: 'Turpināt',
    cancel: 'Atcelt',
    close: 'Aizvērt',
    again: 'Palaist vēlreiz',
    counting: (found, existing) => `Skaita… trūkst: ${n(found)}, jau ir: ${n(existing)}`,
    progressLabel: 'Norise',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Izveidoti',
    skipped: 'Bez attēla',
    errors: 'Kļūdas',
    elapsed: 'Pagājis',
    remaining: 'Atlicis',
    current: 'Pašlaik',
    paused: 'Pauzēts',
    doneMessage: (count) =>
      pick(count, {
        zero: 'Izveidoti # sīktēli.',
        one: 'Izveidots # sīktēls.',
        other: 'Izveidoti # sīktēli.',
      }),
    cancelledMessage: (count) =>
      `Atcelts – līdz šim ${pick(count, {
        zero: 'izveidoti # sīktēli',
        one: 'izveidots # sīktēls',
        other: 'izveidoti # sīktēli',
      })}.`,
    nothingToDo: 'Visi vāki jau ir.',
    errorListTitle: (count) => `Grāmatas ar kļūdām (${n(count)})`,
    toolbar: (percent) => `Sīktēli ${percent} %`,
    toolbarCounting: 'Sīktēli: skaita…',
    menuItem: 'Veidot sīktēlus…',
  },
  filing: {
    title: {
      imports: 'Importēt jaunus komiksus',
      loose: 'Grupēt atsevišķos komiksus',
      empty: 'Dzēst tukšās mapes',
      regroup: 'Pārgrupēt komiksus',
    },
    intro: {
      imports: 'Apskata grāmatas importa mapē un katrai iesaka vietu.',
      loose:
        'Meklē grāmatas, kas atrodas blakus bibliotēkas mapēm vai pa vienam sējumam atsevišķā mapē („Godzilla 01”, „Godzilla 02”), un iesaka mapi.',
      empty: 'Meklē mapes, kurās nav neviena faila.',
      regroup:
        'Sakārto sēriju mapes citā kārtībā. Tiek pārvietotas veselas mapes ar visu saturu; to nosaukumi nemainās.',
    },
    nothingChanges: 'Nekas nemainās, kamēr to neapstiprināt.',
    importFolder: (dir) => `Importa mape: ${dir}`,
    look: 'Pārbaudīt',
    lookAgain: 'Pārbaudīt vēlreiz',
    lookCancelled: 'Atcelts – nekas netika mainīts.',
    keptPlan:
      'Šis plāns tika izveidots pirms lapas ielādes. Pārbaudiet vēlreiz, lai iekļautu jaunākas grāmatas.',
    step: {
      listing: 'Uzskaita grāmatas…',
      reading: 'Nolasa jaunās grāmatas…',
      comparing: 'Salīdzina ar bibliotēku…',
      planning: 'Izvēlas mapes…',
      folders: 'Meklē tukšas mapes…',
      filing: 'Pārvieto…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} no ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Norise',
    paused: 'Pauzēts',
    pause: 'Pauzēt',
    resume: 'Turpināt',
    cancel: 'Atcelt',
    close: 'Aizvērt',
    nothing: {
      imports: 'Importa mapē nav grāmatu.',
      loose: 'Visas grāmatas jau ir bibliotēkas mapēs.',
      empty: 'Tukšu mapju nav.',
      regroup: 'Visas sēriju mapes jau ir šādā kārtībā.',
    },
    layoutLabel: 'Jaunas mapes',
    layout: {
      auto: 'Kā bibliotēkā',
      letters2: 'a/ab/Sērija',
      letters1: 'a/Sērija',
      series: 'Sērija',
      flat: 'Bez mapēm',
    },
    proposed: (shape) =>
      `Bibliotēkā nav mapju, pēc kurām noteikt kārtību. Ieteikums: ${shape} – citu varat izvēlēties augstāk.`,
    order: (branches) => `Atpazītā kārtība: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Jau esošo grāmatu jaunās kopijas',
    discard: {
      delete: 'Neatgriezeniski dzēst',
      move: 'Pārvietot uz dublikātu mapi',
    },
    why: {
      new: 'Jaunas',
      copy: 'Jau ir bibliotēkā',
      better: 'Labākas par bibliotēkā esošajām',
      askCopy: 'Varbūt jau ir bibliotēkā',
      askBranch: 'Kur tās jāievieto?',
      taken: 'Tur jau ir cits fails ar šādu nosaukumu',
      noSeries: 'Nosaukumā nav norādīta sērija',
      unreadable: 'Nav nolasāmas',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Tās ieņem vecās grāmatas vietu, un vecā tiek pārvietota uz dublikātu mapi.',
      askCopy: 'Ar tām nekas nenotiek, kamēr neko neizvēlaties.',
      askBranch: 'Ar tām nekas nenotiek, kamēr neko neizvēlaties.',
      taken: 'Tās paliek savā vietā.',
      noSeries: 'Ielieciet tās mapē ar sērijas nosaukumu un pārbaudiet vēlreiz.',
      unreadable: 'Tās paliek savā vietā.',
    },
    needsDuplicates:
      'Grāmatas aizstāj tikai serveris, kuram ir dublikātu mape (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Visas šīs',
    pages,
    sameAs: (path) => `tāda pati kā ${path}`,
    maybeSameAs: (path) => `līdzīga kā ${path}`,
    whatWith: (name) => `Kas notiks ar ${name}`,
    stay: 'Atstāt savā vietā',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (jauna mape)' : ''}`,
    discardIt: { delete: 'Dzēst', move: 'Pie dublikātiem' },
    replaceIt: 'Aizstāt veco',
    showMore: (count) => `Rādīt vēl ${n(count)}`,
    more: (count) => `Vēl ${n(count)} būs nākamajā pārbaudē.`,
    unseen: (count) =>
      `${pick(count, {
        zero: '# bibliotēkas grāmatām',
        one: '# bibliotēkas grāmatai',
        other: '# bibliotēkas grāmatām',
      })} vāks nav zināms: kopiju tad var pamanīt tikai pēc nosaukuma. Palīdzēs „Veidot sīktēlus”.`,
    mountPoints:
      'Tukša izskatās arī tāda diska mape, kas pašlaik nav pievienots: pārbaudiet, vai sarakstā tādas nav.',
    folderCount: (count) => `Tukšas, ieskaitot tukšās apakšmapes: ${folders(count)}`,
    emptyToo: 'Tiek dzēstas arī tukšās mapes.',
    intoSeries: 'Savas sērijas mapē',
    merges: 'Vienas sērijas mapes',
    mergesHint:
      'To grāmatas nonāk vienā mapē; grāmata, kuras faila nosaukums tur jau ir aizņemts, paliek savā vietā.',
    nearly: 'Varbūt tā pati sērija',
    seriesHint:
      'Izvēlieties vienas sērijas grāmatas un ierakstiet tās nosaukumu: tās nonāk sērijas mapē – esošajā vai jaunā.',
    seriesName: 'Sērijas nosaukums',
    giveSeries: 'Piešķirt',
    clearSeries: 'Atcelt piešķiršanu',
    filterBooks: 'Filtrēt grāmatas',
    lastBooks: (count, when) => `Pēdējā reize: ${books(count)}, ${when}.`,
    undoingBooks: 'Grāmatas atgriezīsies tur, no kurienes tās pēdējoreiz tika pārvietotas.',
    regroupHint: (command: string) =>
      `Vienas sērijas grāmatas šeit netiek saliktas kopā. To dara „${command}”.`,
    areaLabel: 'Bibliotēkas daļa',
    wholeCategory: 'Visa kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Jaunā kārtība',
    chooseShape: 'Lūdzu, izvēlieties',
    askShape:
      'Izvēlieties jauno kārtību: vispirms tiks parādīts mapju saraksts, un tikai pēc tam kaut kas tiks pārvietots.',
    lastRun: (count, area, shape, when) =>
      `Pēdējā reize: ${folders(count)}${area ? ` no ${area}` : ''}, kārtība: ${shape}, ${when}.`,
    undo: 'Atsaukt…',
    undoing: 'Mapes atgriezīsies tur, no kurienes tās pēdējoreiz tika pārvietotas.',
    notBack: 'Neatsaukt',
    nothingBack: 'No pēdējās reizes neko nevar atsaukt.',
    filterFolders: 'Filtrēt mapes',
    allFolders: 'Visas',
    moveFolder: (from, to) => `Pārvietot ${from} uz ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tur jau kaut kas ir, tāpēc mape paliek`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nav izvēlēta neviena mape.'
        : `Pārvietot ${foldersAcc(count)} ar ${withBooks(bookCount)}`,
    regroupStays: 'Kas paliek, kā ir',
    there: (count) =>
      pick(count, {
        zero: '# mapju jau ir īstajā vietā',
        one: '# mape jau ir īstajā vietā',
        other: '# mapes jau ir īstajā vietā',
      }),
    loose: (count) =>
      pick(count, {
        zero: '# atsevišķu grāmatu',
        one: '# atsevišķa grāmata',
        other: '# atsevišķas grāmatas',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        zero: '# citu mapju',
        one: '# cita mape',
        other: '# citas mapes',
      })} ar ${withBooks(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        zero: 'Pārvietotas # sēriju mapes.',
        one: 'Pārvietota # sērijas mape.',
        other: 'Pārvietotas # sēriju mapes.',
      }),
    emptyGone: (count) => `Izdzēstas tukšas mapes: ${n(count)}.`,
    skippedFolders: (count) => `Palika savā vietā: ${folders(count)}`,
    unknownFolder: 'Mape',
    folderBecause: {
      already_exists: 'Tur jau ir kaut kas ar šādu nosaukumu.',
      not_found: 'Mapes vairs nav.',
      plan_expired: 'Mape kopš pārbaudes ir mainījusies.',
      other_drive: 'Tā nonāktu citā diskā – mapes tiek tikai pārvietotas, nekad kopētas.',
      move_failed: 'Mapi neizdevās pārvietot.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} jāievieto${newFolders ? ` (jaunas: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} jāaizstāj` : '',
        stay ? `${books(stay)} paliek` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        zero: '# jaunas kopijas tiks neatgriezeniski dzēstas no importa mapes.',
        one: '# jauna kopija tiks neatgriezeniski dzēsta no importa mapes.',
        other: '# jaunas kopijas tiks neatgriezeniski dzēstas no importa mapes.',
      }),
    moves: (count) =>
      pick(count, {
        zero: '# jaunas kopijas tiks pārvietotas uz dublikātu mapi.',
        one: '# jauna kopija tiks pārvietota uz dublikātu mapi.',
        other: '# jaunas kopijas tiks pārvietotas uz dublikātu mapi.',
      }),
    apply: {
      books: 'Izpildīt',
      regroup: 'Pārvietot mapes',
      back: 'Pārvietot atpakaļ',
      folders: (count) => `Dzēst ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Ievietots: ${books(filed)}`,
        replaced ? `aizstāts: ${n(replaced)}` : '',
        discarded ? `atmests: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Izdzēsts: ${folders(count)}.`,
    foldersLeft: (count) => `Vairs nav tukšas, tāpēc paliek: ${folders(count)}.`,
    stopped: 'Atcelts – pārējais palika neskarts.',
    coversLeft: (count) =>
      pick(count, {
        zero: '# vāku attēlus neizdevās pārvietot līdzi.',
        one: '# vāka attēlu neizdevās pārvietot līdzi.',
        other: '# vāku attēlus neizdevās pārvietot līdzi.',
      }),
    skipped: (count) => `Palika savā vietā: ${books(count)}`,
    unknownBook: 'Grāmata',
    skippedBecause: {
      already_exists: 'Tur jau ir fails ar šādu nosaukumu.',
      duplicate_changed: 'Fails kopš pārbaudes ir mainījies vai tomēr nav kopija.',
      other_drive: 'Tas ir citā diskā – faili tiek tikai pārvietoti, nekad kopēti.',
    },
    toolbar: (percent) => (percent === null ? 'Ievietošana…' : `Ievietošana ${percent} %`),
  },
  duplicates: {
    find: 'Meklēt dublikātus…',
    findTitle: 'Meklēt dublikātus',
    intro: (category) =>
      `Kategorijā „${category}” meklē grāmatas, kas ir vairākkārt: tas pats fails, tas pats sējums citā skenējumā, failā vai formātā vai tas pats nosaukums.`,
    noCategory: 'Vispirms atveriet kategoriju ar grāmatām.',
    stages: 'Ko meklēt',
    stageIdentical: 'Identiskus failus (vienmēr)',
    stageSimilar: 'Tās pašas pirmās lappuses citā failā vai formātā',
    stageScan: 'To pašu sējumu citā skenējumā – salīdzina visas iespējamo atbilstību lappuses',
    stageName: 'To pašu nosaukumu (Sējums 01 / Sējums 1) – ieteikums, ko apstiprināt jūs',
    markSimilar:
      'Kopijas ar tām pašām lappusēm uzreiz atzīmēt noņemšanai (citādi tikai identiskus failus – pārējos apstiprināt katrā grupā)',
    markScan:
      'Atzīmēt arī citu tā paša sējuma skenējumu, ja sakrīt vismaz 90 % lappušu (tikai vienā un tajā pašā augšējā mapē, nekad to, kuram ir lielākas lappuses; melnbalts izdevums vai cita valoda var izskatīties tāpat)',
    scope: 'Kur meklēt',
    scopeAll: (count) => `Visā kategorijā (${books(count)})`,
    scopePart: (name, count) => `Tikai „${name}” (${books(count)})`,
    threshold: 'Cik līdzīgām jābūt pirmajām lappusēm',
    thresholds: { strict: 'Ļoti līdzīgām', normal: 'Vidēji', loose: 'Aptuveni' },
    rulesTitle: 'Kura kopija paliek',
    rulesHint: 'No augšas uz leju: izšķir pirmais noteikums, pēc kura kopijas atšķiras.',
    rule: {
      complete: 'Netrūkst nevienas lappuses',
      noCopyName: 'Nosaukums bez vārda „kopija”',
      nameStyle: 'Vēlamais nosaukuma stils',
      format: 'Vēlamais formāts',
      resolution: 'Lielākas lappuses (no 15 %)',
      noExtras: 'Bez liekām lappusēm sākumā vai beigās',
      pages: 'Vairāk lappušu',
      shortestPath: 'Īsāks ceļš',
      largerFile: 'Lielāks fails',
      newest: 'Jaunākā',
      oldest: 'Vecākā',
      hasComicInfo: 'Ar ComicInfo',
      sameBytes: 'Pirmais no identiskiem failiem',
      preferred: 'Tā, kas ir bibliotēkā',
    },
    nameStyle: 'Nosaukuma stils',
    nameStyles: { underscores: 'Ar pasvītrām (Asterix_01)', spaces: 'Ar atstarpēm (Asterix 01)' },
    ruleUp: (name) => `Pārvietot „${name}” augstāk`,
    ruleDown: (name) => `Pārvietot „${name}” zemāk`,
    formatOrder: 'Formāti, vēlamais vispirms',
    formatUp: (name) => `Dot lielāku priekšroku ${name}`,
    start: 'Meklēt',
    again: 'Meklēt vēlreiz',
    pause: 'Pauzēt',
    resume: 'Turpināt',
    cancel: 'Atcelt',
    close: 'Aizvērt',
    show: (count) =>
      pick(count, { zero: 'Rādīt # grupu', one: 'Rādīt # grupu', other: 'Rādīt # grupas' }),
    phase: {
      listing: 'Uzskaita grāmatas…',
      hashing: 'Salīdzina failus…',
      fingerprinting: 'Salīdzina pirmās lappuses…',
      scanning: 'Salīdzina visas iespējamo atbilstību lappuses…',
      grouping: 'Sakārto…',
    },
    starting: 'Sāk…',
    progressLabel: 'Norise',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pauzēts',
    none: 'Dublikāti nav atrasti.',
    found: (g, b) => `Atrasts: ${groups(g)} ar ${withBooks(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                zero: '# grāmatām nav pārbaudīts, vai saturs ir vienāds',
                one: '# grāmatai nav pārbaudīts, vai saturs ir vienāds',
                other: '# grāmatām nav pārbaudīts, vai saturs ir vienāds',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                zero: '# grāmatas nav atvērtas',
                one: '# grāmata nav atvērta',
                other: '# grāmatas nav atvērtas',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['citi skenējumi nav meklēti'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                zero: '# grāmatas nav salīdzinātas pa lappusēm',
                one: '# grāmata nav salīdzināta pa lappusēm',
                other: '# grāmatas nav salīdzinātas pa lappusēm',
              }),
            ]
          : []),
      ];
      return `Meklēšana tika atcelta – rezultāts nav pilnīgs${parts.length ? `: ${parts.join(', ')}` : ''}. Meklējot vēlreiz, tā turpināsies no šīs vietas.`;
    },
    duration: (time) => `Ilgums ${time}`,
    times: (no, of, time, left) =>
      `${n(no)}. fāze no ${n(of)} · Ilgums ${time}${left === null ? '' : ` · šajā fāzē atlicis ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'mazāk par minūti';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `apmēram ${m} min` : m === 0 ? `apmēram ${h} h` : `apmēram ${h} h ${m} min`;
    },
    truncatedNote: 'Vairāk nekā 200 000 grāmatu – pārējās netika apskatītas.',
    notComparable: (count) =>
      pick(count, {
        zero: '# grāmatas nevarēja salīdzināt pēc lappusēm (titullapa vienā krāsā).',
        one: '# grāmatu nevarēja salīdzināt pēc lappusēm (titullapa vienā krāsā).',
        other: '# grāmatas nevarēja salīdzināt pēc lappusēm (titullapa vienā krāsā).',
      }),
    scanNotComparable: (count) =>
      `${pick(count, {
        zero: '# grāmatas nevarēja',
        one: '# grāmatu nevarēja',
        other: '# grāmatas nevarēja',
      })} salīdzināt pa lappusēm (mazāk nekā 5 lappuses, pārāk liela vai bojāta).`,
    failedBooks: (count) =>
      pick(count, {
        zero: '# grāmatas nevarēja nolasīt.',
        one: '# grāmatu nevarēja nolasīt.',
        other: '# grāmatas nevarēja nolasīt.',
      }),
    cachePartly:
      'Meklēšana nevarēja iegaumēt visu nolasīto – nākamreiz dažas grāmatas tiks lasītas vēlreiz.',
    cacheNone: 'Meklēšana nevarēja saglabāt nolasīto – nākamreiz tā sāksies no sākuma.',
    toolbarDone: (g) => `Dublikāti: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dublikāti…'
        : `Dublikāti ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dublikāti · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} jānoņem ${fromGroups(from)} (${bytes(size)})`,
    suggested: (count) => `par ${n(count)} lemjat jūs`,
    groupPlan: (remove, open) =>
      `1 paliek, ${n(remove)} jānoņem${open ? `, par ${n(open)} lemjat jūs` : ''}`,
    undecided: (count) =>
      pick(count, { zero: '# neizlemtas', one: '# neizlemta', other: '# neizlemtas' }),
    groupsLabel: 'Grupas',
    copiesLabel: (pos, count, kind) => `${n(pos)}. grupa no ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'izlemta',
    groupUndecided: 'neizlemta',
    groupNothing: 'nav ko noņemt',
    groupShown: 'tikai informācijai',
    onlyShown: (count) => `${n(count)} tikai informācijai`,
    kind: {
      identical: 'identiskas',
      scan: 'tas pats sējums',
      similar: 'vienādas pirmās lappuses',
      contained: 'viena ietverta otrā',
      partial: 'daļēji vienādas',
      name: 'vienāds nosaukums',
    },
    state: {
      keep: 'Paliek',
      remove: 'Tiks noņemta',
      suggested: 'Kopija? – lemjat jūs',
      same: 'Tas pats fails (cits nosaukums)',
      open: 'Neizlemta',
      shown: 'Nav kopija – tikai informācijai',
    },
    reason: (rule) => `iemesls: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'jūsu izvēle',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `iekšēji ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} uz lappusi`,
    brokenPages: (count) =>
      pick(count, {
        zero: '# lappuses nav nolasāmas',
        one: '# lappuse nav nolasāma',
        other: '# lappuses nav nolasāmas',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediāna)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % lappušu ir arī ${name === null ? 'paturētajā kopijā' : `grāmatā „${name}”`}`,
    containedIn: (name) => `ietverta grāmatā „${name}”`,
    contains: (name) => `ietver grāmatu „${name}”`,
    samePages: 'visas lappuses vienādas',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} tikai šeit, ${AT[at]}`
        : mine === 0
          ? `šeit trūkst ${pick(theirs, {
              zero: '# lappušu',
              one: '# lappuses',
              other: '# lappušu',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                zero: '# lappuses atšķiras',
                one: '# lappuse atšķiras',
                other: '# lappuses atšķiras',
              })} ${AT[at]}`
            : `${pages(mine)} šeit, ${n(theirs)} tur, ${AT[at]}`,
    moreGaps: (count) =>
      `un vēl ${pick(count, { zero: '# atšķirību', one: '# atšķirība', other: '# atšķirības' })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'salīdzināšanas pamats' : `atšķiras par ${d} no 64`),
    links: (count) =>
      pick(count, {
        zero: '# šī faila nosaukumu',
        one: '# šī faila nosaukums',
        other: '# šī faila nosaukumi',
      }),
    keepThis: 'Paturēt šo',
    mark: 'Noņemt',
    unmark: 'Nenoņemt',
    read: 'Lasīt',
    applyRules: 'Lietot noteikumus',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Iztīrīt…'
        : `Iztīrīt ${pick(count, {
            zero: '# kopiju',
            one: '# kopiju',
            other: '# kopijas',
          })} ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Vairāk…',
    less: 'Mazāk',
    advanced: 'Papildu: ko meklēt un kura kopija paliek',
    script: 'Eksportēt skriptu…',
    rules: 'Noteikumi…',
    help: 'Enter patur kopiju, atstarpes taustiņš to atzīmē, Delete iztīra atzīmētās kopijas.',
    webNote:
      'Enter patur kopiju, atstarpes taustiņš to atzīmē. Šim serverim nav dublikātu mapes: eksportējiet skriptu un palaidiet to pats vai norādiet mapi (servera rokasgrāmata, „Cleaning up duplicates”).',
    empty: 'Dublikātu vairs nav.',
    dedupeTitle: { trash: 'Iztīrīt dublikātus', move: 'Pārvietot uz dublikātu mapi' },
    wayLegend: 'Kurp',
    wayTrash: 'Uz atkritni',
    wayMove: 'Uz dublikātu mapi',
    wayFolder: (path) => `Mape: ${path}`,
    wayNoFolder: 'Mape vēl nav izvēlēta.',
    wayFolderHint:
      'Tukša mape tajā pašā diskā. Ceļš zem kategorijas tiek saglabāts, skenējot mape tiek izlaista, un iztukšojat to jūs.',
    chooseFolder: 'Izvēlēties mapi…',
    onlyCertain: (count) =>
      `${pick(count, {
        zero: '# grāmatas nav iekļautas',
        one: '# grāmata nav iekļauta',
        other: '# grāmatas nav iekļautas',
      })}: serveris pārvieto tikai kopijas ar vienādiem baitiem vai pilnīgi vienādām lappusēm.`,
    dedupeCovers: (count) =>
      pick(count, {
        zero: '# blakus esošos vāku attēlus neizdevās pārvietot līdzi.',
        one: '# blakus esošo vāka attēlu neizdevās pārvietot līdzi.',
        other: '# blakus esošos vāku attēlus neizdevās pārvietot līdzi.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} ${fromGroups(g)} (${bytes(size)}) ${pick(count, {
        zero: 'tiks pārvietotas',
        one: 'tiks pārvietota',
        other: 'tiks pārvietotas',
      })} ${TO[way]} kopā ar blakus esošajiem vāku attēliem. Tieši pirms tam katra tiek pārbaudīta vēlreiz – fails, kas kopš meklēšanas ir mainījies, paliek.`,
    dedupeKeep: 'paliek',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        zero: '# grupas bez lēmuma paliek, kādas ir.',
        one: '# grupa bez lēmuma paliek, kāda ir.',
        other: '# grupas bez lēmuma paliek, kādas ir.',
      }),
    dedupePartial: 'Meklēšana tika atcelta: starp neapskatītajām grāmatām var būt labāka kopija.',
    dedupeConfirm: (count, way) => `Pārvietot ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Nekas netika pārvietots ${TO[way]}.`
        : `${pick(count, {
            zero: 'Pārvietotas # grāmatas',
            one: 'Pārvietota # grāmata',
            other: 'Pārvietotas # grāmatas',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Atcelts – pārējais paliek savā vietā.',
    dedupeSkipped: (count) =>
      pick(count, {
        zero: '# grāmatas palika savā vietā:',
        one: '# grāmata palika savā vietā:',
        other: '# grāmatas palika savā vietā:',
      }),
    scriptTitle: 'Eksportēt tīrīšanas skriptu',
    scriptIntro: (count, size) =>
      `Čaulas skripts ${pick(count, {
        zero: '# kopijām',
        one: '# kopijai',
        other: '# kopijām',
      })} (${bytes(size)}): izlasiet to un palaidiet tur, kur atrodas bibliotēka – Comic Commander to nekad nepalaiž. Pirms katra soļa skripts vēlreiz pārbauda failus.`,
    scriptAction: 'Ko skripts dara',
    scriptMove: 'Pārvieto kopijas uz mapi',
    scriptDelete: 'Neatgriezeniski dzēš kopijas',
    scriptTarget: 'Mape kopijām',
    scriptTargetHint:
      'Tukša vai jau iepriekš šim nolūkam lietota mape ar tādu ceļu, kāds ir spēkā tur, kur darbojas skripts.',
    scriptReplace: 'Aizstāt ceļu sākumu',
    scriptReplaceHint:
      'Ja tur, kur darbojas skripts, bibliotēkai ir cits ceļš – konteinerā /comics, resursdatorā /mnt/user/Comics.',
    scriptFrom: 'Sākums šeit',
    scriptTo: 'Sākums tur',
    scriptPreview: 'Pirmie soļi',
    scriptPreviewing: 'Veido priekšskatījumu…',
    scriptMaking: 'Veido skriptu…',
    scriptUnmatched: (count) =>
      pick(count, {
        zero: '# ceļi sākas citādi un paliek nemainīti.',
        one: '# ceļš sākas citādi un paliek nemainīts.',
        other: '# ceļi sākas citādi un paliek nemainīti.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        zero: '# kopijas izlaistas',
        one: '# kopija izlaista',
        other: '# kopijas izlaistas',
      })}: nosaukumus ar vadības rakstzīmēm skriptā nevar ierakstīt.`,
    scriptSave: 'Saglabāt…',
    scriptDownload: 'Lejupielādēt',
    scriptStore: 'Saglabāt serverī',
    scriptCopy: 'Kopēt',
    scriptSaved: (name) => `Saglabāts: ${name}. Palaidiet ar: sh <fails>`,
    scriptStored: (path) =>
      `Saglabāts: ${path} – tas ir ceļš konteinerā; resursdatorā skatiet mapi, kas piesaistīta /config. Palaidiet tur ar: sh <fails>`,
    scriptCopied: 'Nokopēts.',
    scriptNotCopied: 'Kopēt neizdevās – lūdzu, izmantojiet failu.',
  },
};

export default texts;
