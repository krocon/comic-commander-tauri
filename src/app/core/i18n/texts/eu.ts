import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('eu');

const books = (count: number) => pick(count, { one: 'liburu #', other: '# liburu' });
/** The same at the start of a sentence. */
const Books = (count: number) => pick(count, { one: 'Liburu #', other: '# liburu' });
const folders = (count: number) => pick(count, { one: 'karpeta #', other: '# karpeta' });
const files = (count: number) => pick(count, { one: 'fitxategi #', other: '# fitxategi' });
const pages = (count: number) => pick(count, { one: 'orrialde #', other: '# orrialde' });
const groups = (count: number) => pick(count, { one: 'talde #', other: '# talde' });
/** „from 3 groups“. */
const fromGroups = (count: number) => pick(count, { one: 'talde batetik', other: '# taldetatik' });
const copies = (count: number) => pick(count, { one: 'kopia #', other: '# kopia' });

const TO = { trash: 'zakarrontzira', move: 'bikoiztuen karpetara' };
const AT = { start: 'hasieran', middle: 'erdian', end: 'amaieran' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Erakutsi Finder-en';
    case 'explorer':
      return 'Erakutsi Esploratzailean';
    default:
      return 'Erakutsi fitxategi-kudeatzailean';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'oraintxe';
  if (s < 3600) return `duela ${Math.floor(s / 60)} min`;
  if (s < 86400) return `duela ${Math.floor(s / 3600)} h`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `${i + 1}. kategoria`]),
    ),
    'app.palette': 'Komando-paleta…',
    'app.manageCategories': 'Kudeatu kategoriak…',
    'app.importConfig': 'Inportatu konfigurazio zaharra…',
    'app.generateThumbs': 'Sortu miniaturak…',
    'app.findDuplicates': 'Bilatu bikoiztuak…',
    'app.showDuplicates': 'Erakutsi bikoiztuak',
    'app.importBooks': 'Inportatu komiki berriak…',
    'app.groupBooks': 'Taldekatu komiki solteak…',
    'app.regroupBooks': 'Birtaldekatu komikiak…',
    'app.removeEmptyFolders': 'Kendu karpeta hutsak…',
    'app.settings': 'Ezarpenak…',
    'app.defaultApp': 'Komikien aplikazio lehenetsia…',
    'app.about': 'Comic Commander-i buruz',
    'app.quit': 'Irten',
    'app.rescan': 'Aztertu berriro kategoria',
    'app.focusMenu': 'Menu-barra',
    'view.focusFilter': 'Iragazkia',
    'view.mode.flat': 'Ikuspegia: liburu guztiak',
    'view.mode.series': 'Ikuspegia: serieak',
    'view.mode.folders': 'Ikuspegia: karpetak',
    'view.look.grid': 'Itxura: sareta',
    'view.look.shelf': 'Itxura: apalategia',
    'view.look.toggle': 'Aldatu sareta / apalategia',
    'view.sizeUp': 'Azal handiagoak',
    'view.sizeDown': 'Azal txikiagoak',
    'view.sort.path': 'Ordena: karpeta eta izena',
    'view.sort.name': 'Ordena: fitxategi-izena',
    'view.sort.series': 'Ordena: seriea eta zenbakia',
    'view.sort.date': 'Ordena: berrienak lehenengo',
    'view.sort.size': 'Ordena: handienak lehenengo',
    'view.toTop': 'Joan hasierara',
    'view.toBottom': 'Joan amaierara',
    'grid.left': 'Kurtsorea ezkerrera',
    'grid.right': 'Kurtsorea eskuinera',
    'grid.up': 'Kurtsorea gora',
    'grid.down': 'Kurtsorea behera',
    'grid.pageUp': 'Orrialde bat gora',
    'grid.pageDown': 'Orrialde bat behera',
    'grid.home': 'Lehen liburua',
    'grid.end': 'Azken liburua',
    'grid.read': 'Irakurri',
    'grid.menu': 'Libururako ekintzak…',
    'grid.escape': 'Garbitu iragazkia',
    'grid.levelUp': 'Igo maila bat',
    'book.openExternal': 'Ireki aplikazio lehenetsiarekin',
    'book.download': 'Deskargatu',
    'book.reveal': reveal(),
    'book.filterSeries': 'Iragazi seriea',
    'book.openFolder': 'Ireki karpeta',
    'book.copyPath': 'Kopiatu bide-izena',
    'reader.next': 'Hurrengo orrialdea',
    'reader.prev': 'Aurreko orrialdea',
    'reader.right': 'Eskuineko orrialdea',
    'reader.left': 'Ezkerreko orrialdea',
    'reader.first': 'Lehen orrialdea',
    'reader.last': 'Azken orrialdea',
    'reader.rightEnd': 'Eskuineko azken orrialdea',
    'reader.leftEnd': 'Ezkerreko azken orrialdea',
    'reader.toggleMode': 'Orrialde bakarra / jarraitua',
    'reader.zoom.width': 'Doitu zabalerara',
    'reader.zoom.height': 'Doitu altuerara',
    'reader.zoom.page': 'Doitu orrialdera',
    'reader.zoom.full': 'Tamaina erreala',
    'reader.zoom.next': 'Hurrengo zoom modua',
    'reader.zoom.prev': 'Aurreko zoom modua',
    'reader.zoomIn': 'Handitu',
    'reader.zoomOut': 'Txikitu',
    'reader.toggleZoomSlider': 'Erakutsi zoom-kontrola',
    'reader.rotateLeft': 'Biratu ezkerrera',
    'reader.rotateRight': 'Biratu eskuinera',
    'reader.toggleToolbar': 'Erakutsi beti tresna-barra',
    'reader.toggleRtl': 'Eskuinetik ezkerrera (manga)',
    'reader.fullscreen': 'Pantaila osoa',
    'reader.nextBook': 'Hurrengo liburua',
    'reader.prevBook': 'Aurreko liburua',
    'reader.close': 'Itzuli azaletara',
  },
  errors: {
    not_found: 'Karpeta ez da existitzen.',
    permission_denied: 'Sarbidea ukatu da.',
    not_a_directory: 'Hau ez da karpeta bat.',
    invalid_path: 'Idatzi bide-izen absolutu bat (edo ~ karaktereaz hasten den bat).',
    no_home_directory: 'Ezin izan da zure karpeta nagusia zehaztu.',
    io: 'Ezin izan da karpeta irakurri.',
    invalid_categories: 'Ezin izan dira kategoriak gorde: egiaztatu datuak.',
    invalid_legacy_config: 'Fitxategi hau ez da Comic Commander zaharraren konfigurazio bat.',
    unknown_category: 'Kategoria hau ez dago jada.',
    archive_error: 'Liburua hondatuta dago, edo irakurri ezin den formatu bat du.',
    archive_too_large: 'Liburua handiegia da segurtasunez irakurtzeko.',
    archive_encrypted: 'Liburua enkriptatuta dago.',
    unsupported_format: 'Liburu-formatu hau ez da onartzen oraindik.',
    unsupported_image: 'Ezin da irudia irakurri.',
    no_image: 'Liburuak ez du irudirik.',
    timeout: 'Liburua irakurtzeak denbora gehiegi behar izan du.',
    busy: 'Lan gehiegi dago une honetan: saiatu berriro.',
    unknown_book: 'Liburua ez dago jada zerrendan: aztertu berriro kategoria.',
    program_not_found: 'Ezin izan da fitxategi-kudeatzailea abiarazi.',
    job_running: 'Zeregin hau martxan dago jada.',
    invalid_menu: 'Ezin izan da menua sortu.',
    outside_library: 'Karpetak zerbitzariaren liburutegiaren barruan egon behar du.',
    invalid_settings: 'Fitxategi hau ez da Comic Commander-en ezarpenen esportazio bat.',
    duplicate_changed:
      'Fitxategia aldatu egin da bilaketatik, edo azkenean ez da kopia zehatza: zegoen lekuan utzi da.',
    trash_failed: 'Ezin izan da fitxategia zakarrontzira eraman.',
    already_exists: 'Bikoiztuen karpetan badago lehendik izen hori duen fitxategi bat.',
    other_drive:
      'Bikoiztuen karpeta beste unitate batean dago: fitxategiak mugitu bakarrik egiten dira, inoiz ez kopiatu.',
    read_only: 'Liburutegia irakurtzeko soilik da: ezin da ezer mugitu.',
    move_failed: 'Ezin izan da fitxategia mugitu.',
    invalid_move_dir:
      'Karpeta honek ezin du bikoizturik hartu. Aukeratu karpeta huts bat (edo lehen erabilitakoa), kategoria bat ez dena eta kategoriarik ez duena.',
    invalid_import_dir:
      'Ezin da zerbitzariaren inportazio-karpeta erabili: existitu egin behar du, idazteko modukoa izan behar du, eta ezin du kategoriarik eduki.',
    plan_expired: 'Plan honek ez du balio jada: egiaztatu berriro.',
    old_set_aside:
      'Liburu zaharra bikoiztuen karpetan dago: berriak ezin izan du haren lekua hartu, eta zaharra ezin izan da bere lekura itzuli.',
    moved_partly:
      'Karpetaren zati bat bakarrik mugitu ahal izan da: gainerakoa lehengo lekuan dago oraindik. Begiratu biak.',
    exports_full: 'Zerbitzariko scripten karpeta beteta dago: kendu zaharrak bertatik.',
    export_too_large: 'Scripta handiegia izango litzateke. Garbitu lehenik kopien zati bat.',
    invalid_export: 'Idatzi bide-izen absolutuak, adibidez /mnt/user/Comics.',
    backend_unavailable: 'Backendak ez du erantzuten.',
    unknown: 'Arazoren bat egon da.',
  },
  settings: {
    title: 'Ezarpenak',
    search: 'Bilatu ezarpenetan',
    searchPlaceholder: 'Bilatu…',
    sectionsLabel: 'Atalak',
    sections: {
      general: 'Orokorra',
      grid: 'Azalak',
      reader: 'Irakurgailua',
      thumbs: 'Miniaturak',
      storage: 'Cachea',
      file: 'Esportatu eta inportatu',
    },
    results: (count) =>
      pick(count, { one: 'Ezarpen # aurkitu da', other: '# ezarpen aurkitu dira' }),
    noResults: 'Ez dago bat datorren ezarpenik.',
    labels: {
      'general.language': 'Hizkuntza',
      'appearance.theme': 'Kolore-eskema',
      'grid.titles': 'Erakutsi fitxategi-izena azal bakoitzaren azpian',
      'grid.look': 'Kategoria berrien itxura',
      'grid.size': 'Azalen tamaina kategoria berrietan',
      'reader.mode': 'Orrialdeak',
      'reader.zoom': 'Zooma',
      'reader.rtl': 'Irakurri eskuinetik ezkerrera (manga)',
      'reader.preload': 'Aldez aurretik kargatutako orrialdeak',
      'reader.zoomSlider': 'Erakutsi zoom-kontrola',
      'reader.toolbarPinned': 'Erakutsi beti tresna-barra',
      'thumbs.auto': 'Sortu falta diren azalak azterketa bakoitzaren ondoren',
      'thumbs.threads': 'Miniaturak sortzeko hariak',
      'covers.readSidecars': 'Erabili liburuen ondoko miniaturak',
      'covers.writeSidecars': 'Gorde azal berriak liburuen ondoan',
      'covers.cacheLimitMb': 'Azalen cachea, gehienez (MB)',
      'reader.cacheLimitMb': 'Deskonprimitutako orrialdeak, gehienez (MB)',
    },
    hints: {
      'general.language': 'Berehala aldatzen da, berrabiarazi gabe.',
      'appearance.theme':
        'Iluna Comic Commander zaharraren eskema da; Papera eta Tinta komikietarako eginak dira.',
      'grid.titles': '',
      'grid.look': 'Lehendik ireki dituzun kategoriek beren itxurari eusten diote.',
      'grid.size': 'Lehendik ireki dituzun kategoriek beren tamainari eusten diote.',
      'reader.mode': 'Orrialde bat aldiko, edo orrialde guztiak bata bestearen azpian.',
      'reader.zoom':
        'Irakurgailuak zertara doitzen dituen orrialdeak. Irakurgailuak gogoan hartzen du bertan aukeratzen duzuna.',
      'reader.rtl':
        'ComicInfo fitxategian hala adierazten duten liburuak eskuinetik ezkerrera irakurtzen dira beti.',
      'reader.preload':
        'Orrialde gehiagorekin azkarrago pasatzen da orrialdez, baina memoria gehiago erabiltzen da.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Atzeko planoan egiten da, isilean; desaktibatuta, bateria aurrezten du eta ez du NASa esnatzen.',
      'thumbs.threads':
        '0 balioak ordenagailu honetarako zenbaki egokia aukeratzen du (gehienez 4). Balio handiagoek azal gehiago sortzen dituzte aldi berean; memoria gehiago behar dute, eta motelagoak izan daitezke disko gogor bakar batean.',
      'covers.readSidecars':
        'Comic Commander zaharrak bertan utzitako fitxategiak, adibidez «Band.jpg» edo «Band_xl.jpg».',
      'covers.writeSidecars':
        'Berez desaktibatuta: Comic Commander-ek ez du ezer idazten zure komikien karpetetan. Aktibatuta, azal berri bakoitza bere liburuaren ondoan ere gordetzen da («Band.cbz.jpg»); lehendik dauden fitxategiak ez dira inoiz ordezten.',
      'covers.cacheLimitMb': 'Cachea betetzen denean, azal zaharrenak kentzen dira lehenengo.',
      'reader.cacheLimitMb':
        '7z eta RAR solidoko liburuen orrialdeak behin deskonprimitzen dira, irakurtzeko.',
    },
    options: {
      'general.language': { system: 'Sistemakoa' },
      'appearance.theme': {
        dark: 'Iluna',
        light: 'Argia',
        system: 'Sistemakoa',
        paper: 'Papera',
        ink: 'Tinta',
      },
      'grid.look': { grid: 'Sareta', shelf: 'Apalategia' },
      'grid.size': {
        category: 'Kategoriaren lehenetsia',
        smallest: 'Txikiena',
        largest: 'Handiena',
      },
      'reader.mode': { single: 'Orrialde bakarra', continuous: 'Jarraitua' },
      'reader.zoom': {
        width: 'Doitu zabalerara',
        height: 'Doitu altuerara',
        page: 'Doitu orrialdera',
        full: 'Tamaina erreala',
        custom: 'Zoom pertsonalizatua',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'aldatuta',
    resetSection: 'Berrezarri atal hau',
    resetAll: 'Berrezarri ezarpen guztiak',
    resetAllQuestion: 'Ezarpen guztiak balio lehenetsietara itzuli nahi dituzu?',
    reset: 'Berrezarri',
    cancel: 'Utzi',
    close: 'Itxi',
    usageTitle: 'Erabilita',
    usageLoading: 'Neurtzen…',
    coverUsage: (count, size) => `Azalak: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Deskonprimitutako orrialdeak: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Hustu azalen cachea',
    clearPages: 'Kendu deskonprimitutako orrialdeak',
    cleared: 'Cachea hustu da.',
    clearFailed: 'Ezin izan da cachea hustu.',
    clearWhileJob: 'Orain ez: miniaturak sortzen ari dira.',
    defaultAppTitle: 'Komikien aplikazio lehenetsia',
    defaultAppIntroDirect:
      'Ireki komiki-fitxategiak (.cbz, .cbr, .cb7, .cbt) zuzenean Comic Commander-en, haietan klik bikoitza egitean.',
    defaultAppIntroWindows:
      'Erregistratu Comic Commander komiki-fitxategietarako (.cbz, .cbr, .cb7, .cbt). Windows-ek formatu bat beste aplikazio bati esleituta badu, Windows-en ezarpenak irekiko dira, berretsi dezazun.',
    defaultAppUnavailable:
      'Aplikazio lehenetsia instalatutako aplikaziotik bakarrik ezar daiteke (ez garapen-bertsio lokal batetik).',
    defaultAppFormatsLabel: 'Komiki-formatuak',
    defaultAppLoading: 'Uneko aplikazio lehenetsia egiaztatzen…',
    defaultAppLoadFailed: 'Ezin izan da uneko aplikazio lehenetsia egiaztatu.',
    defaultAppIsDefault: 'Aplikazio lehenetsia',
    defaultAppOther: (app) => `Unekoa: ${app}`,
    defaultAppNotDefault: 'Ezarri gabe',
    defaultAppUnknown: 'Ezezaguna',
    defaultAppAllSet: 'Comic Commander da komiki-formatu guztien aplikazio lehenetsia.',
    defaultAppApplyAll: 'Ezarri komiki-formatu guztietarako',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Ezarri hautatutako formatu baterako',
        other: 'Ezarri hautatutako # formatuetarako',
      }),
    defaultAppOpenSettings: 'Ezarri Windows-en ezarpenetan…',
    defaultAppSelectAll: 'Hautatu guztiak',
    defaultAppRefresh: 'Egiaztatu berriro',
    defaultAppApplied:
      'Comic Commander da orain hautatutako komiki-formatuen aplikazio lehenetsia.',
    defaultAppOpenedSettings:
      'Erregistratuta. Berretsi komiki-formatuak Windows-en ezarpenetan; egoera itzultzen zarenean eguneratuko da.',
    defaultAppCancelled: 'Bertan behera utzi da: aplikazio lehenetsia ez da aldatu.',
    defaultAppPartial: (failed) => `Formatu batzuk ezin izan dira aldatu (${failed}).`,
    defaultAppFailed: (reason) => `Ezin izan da aplikazio lehenetsia ezarri: ${reason}`,
    fileIntro:
      'Ezarpen guztiak fitxategi bakarrean, gordetzeko edo beste ordenagailu batera eramateko. Kategoriak eta irakurketa-posizioak ez daude barne.',
    fileIntroWeb:
      'Ezarpen guztiak fitxategi bakarrean. Nabigatzailean, hizkuntza, koloreak eta irakurgailua gailu honi dagozkio; cachearen mugak, zerbitzariari.',
    export: 'Esportatu…',
    import: 'Inportatu…',
    exported: (name) => `Gordeta: ${name}.`,
    imported: (count) =>
      pick(count, { one: 'Ezarpen # inportatu da.', other: '# ezarpen inportatu dira.' }),
    importReplaces: 'Inportatzean, uneko ezarpenak ordeztu egiten dira.',
    chooseFile: 'Ezarpenen fitxategia',
    warning: {
      broken: (file) =>
        `Ezarpenen fitxategia hondatuta zegoen eta alde batera utzi da${file ? ` (${file})` : ''}. Balio lehenetsiak erabiltzen ari dira.`,
      unreadable: 'Ezin izan dira ezarpenak irakurri. Aldaketak ez dira gordetzen.',
      newer_version: 'Ezarpenak bertsio berriago batekin sortu ziren. Aldaketak ez dira gordetzen.',
      invalid_value: (key) => `Baliozkoa ez den balio bat baztertu da (${key}).`,
      unknown_dropped: 'Ezarpen ezezagun bat baztertu da.',
      not_imported:
        '«Gorde azal berriak liburuen ondoan» ez da inoiz fitxategi batetik inportatzen: nahi baduzu, aktibatu hemen.',
      other: 'Arazo bat egon da ezarpenekin.',
    },
    saveFailed: (reason) => `Ezin izan dira ezarpenak gorde: ${reason}`,
    dismiss: 'Ados',
  },
  category: {
    menuLabel: 'Kategoria',
    noCategory: 'Kategoriarik ez',
    manage: 'Kudeatu kategoriak…',
    importOld: 'Inportatu konfigurazio zaharra…',
    rescan: 'Aztertu berriro',
    cancel: 'Utzi',
    listLabel: 'Komikiak',
    books,
    updated: (ms, now) => `eguneratuta: ${ago(ms, now)}`,
    refreshing: 'eguneratzen…',
    stopInfo: 'Gelditu ComicInfo irakurtzea (hurrengo azterketan jarraituko du)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Liburuetako seriea, zenbakia eta egileak irakurtzen (ComicInfo.xml) – ' +
      (left === null
        ? 'geratzen den denbora ez da ezagutzen oraindik'
        : `geratzen den denbora: ${left}`),
    scanning: (bookCount, dirs) =>
      `Aztertzen… ${books(bookCount)} ${pick(dirs, {
        one: 'karpeta batean',
        other: '# karpetatan',
      })}`,
    cancelled: (count) =>
      `Azterketa bertan behera utzita – orain arte ${pick(count, {
        one: 'liburu # aurkitu da',
        other: '# liburu aurkitu dira',
      })}`,
    unreachable: (ms) => `Ezin da karpetara iritsi – erakusten den egoera: ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'estekatutako karpeta # saltatu da',
        other: 'estekatutako # karpeta saltatu dira',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: 'karpeta # ezin da irakurri',
        other: '# karpeta ezin dira irakurri',
      }),
    truncated: 'Liburu gehiegi: zerrenda 500.000 liburutan gelditzen da.',
    noBooks: (exts) => `Karpeta honetan ez dago mota hauetako libururik: ${exts.join(' ')}.`,
    firstStartTitle: 'Oraindik ez dago kategoriarik',
    firstStartText:
      'Kategoria bat komikiak dituen karpeta bat da; azpikarpeta guztiekin aztertzen da. Bat baino gehiago gehi ditzakezu.',
    createCategory: 'Sortu kategoria…',
    useComics: (dir) => `Erabili ${dir}`,
    editCategory: 'Editatu kategoria…',
    configBroken: 'Kategorien fitxategia hondatuta zegoen eta alde batera utzi da.',
    serverRestarted:
      'Zerbitzaria berrabiarazi egin da: hemen erakusten diren azalak eta orrialdeak zaharkituta daude.',
    reload: 'Kargatu berriro',
    settingsProblem: 'Arazo bat dago ezarpenekin.',
    openSettings: 'Ireki ezarpenak…',
  },
  grid: {
    gridLabel: 'Komikiak',
    filter: 'Iragazkia',
    filterPlaceholder: 'Iragazkia  (+bai  -ez  "segidan")',
    filterHint:
      'Hitzak: gutxienez horietako bat. +hitza agertu egin behar da, -hitza ezin da agertu. "hainbat hitz" (edo \'…\'): zehazki bata bestearen atzetik.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Garbitu iragazkia',
    thumbSize: 'Azalen tamaina',
    sort: 'Ordena',
    sortModes: {
      path: 'Karpeta eta izena',
      name: 'Fitxategi-izena',
      series: 'Seriea eta zenbakia',
      date: 'Berrienak lehenengo',
      size: 'Handienak lehenengo',
    },
    views: { flat: 'Liburu guztiak', series: 'Serieak', folders: 'Karpetak' },
    viewLabel: 'Ikuspegia',
    looks: { grid: 'Sareta', shelf: 'Apalategia' },
    lookLabel: 'Itxura',
    topOf: { flat: '', series: 'Serie guztiak', folders: 'Karpeta guztiak' },
    levelNav: 'Maila',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: 'liburuki #', other: '# liburuki' }) : books(total);
      return `${kind === 'series' ? 'Seriea' : 'Karpeta'}: ${name}, ${
        count === total ? all : `${n(count)} / ${all}`
      }${read ? `, ${n(read)} irakurrita` : ''}`;
    },
    groupMenu: (name) => `Ekintzak: ${name}`,
    openGroup: 'Ireki',
    readGroup: 'Irakurri irakurri gabeko lehena',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'izena', folder: 'karpeta' },
    toTop: 'Joan hasierara',
    toBottom: 'Joan amaierara',
    noMatch: 'Ez dago iragazkiarekin bat datorren libururik.',
    focused: (name, pos, count) => `${name}, ${n(pos)} / ${n(count)}`,
    bookMenu: (name) => `Ekintzak: ${name}`,
    read: 'Irakurri',
    openExternal: 'Ireki aplikazio lehenetsiarekin',
    download: 'Deskargatu',
    reveal: reveal(),
    filterSeries: 'Iragazi seriea',
    openFolder: 'Ireki karpeta',
    copyPath: 'Kopiatu bide-izena',
    copied: 'Bide-izena kopiatu da.',
    notCopied:
      'Ezin izan da bide-izena kopiatu: nabigatzaileek HTTPS bidez bakarrik uzten dute hori egiten.',
  },
  reader: {
    back: 'Itzuli azaletara',
    backKey: 'Esc',
    page: (page, count) => `Orrialdea: ${page} / ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Joan orrialdera',
    loading: 'Liburua irekitzen…',
    unpacking: 'Deskonprimitzen…',
    modeSingle: 'Orrialde bakarra (S)',
    modeContinuous: 'Jarraitua (S)',
    zoom: 'Zooma',
    zoomMode: 'Zoom modua',
    fitWidth: 'Doitu zabalerara',
    fitHeight: 'Doitu altuerara',
    fitPage: 'Doitu orrialdera',
    fullSize: 'Tamaina erreala',
    fullSizeIcon: '1:1',
    custom: 'Zoom pertsonalizatua',
    zoomSlider: 'Erakutsi zoom-kontrola',
    percent: (p) => `% ${p}`,
    rotateLeft: 'Biratu ezkerrera',
    rotateRight: 'Biratu eskuinera',
    toolbarPinned: 'Erakutsi beti tresna-barra',
    zoomIs: (label) => `Zooma: ${label}`,
    rotated: (deg) => `${deg}° biratuta`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Eskuinetik ezkerrera (M)',
    mangaFromInfo: 'Eskuinetik ezkerrera: liburuak hala adierazten du (ComicInfo) (M)',
    fullscreen: 'Pantaila osoa (F11)',
    nextBook: 'Hurrengo liburua (])',
    prevBook: 'Aurreko liburua ([)',
    pageFailed: 'Ezin da orrialde hau erakutsi.',
    retry: 'Saiatu berriro',
    bookFailed: 'Ezin da liburu hau irakurri.',
    openExternal: 'Ireki aplikazio lehenetsiarekin',
    download: 'Deskargatu',
    readerLabel: (name) => `Irakurgailua: ${name}`,
    firstOfList: 'Hau da zerrendako lehen liburua.',
    lastOfList: 'Hau da zerrendako azken liburua.',
  },
  menus: {
    menuBar: 'Menua',
    file: 'Fitxategia',
    view: 'Ikusi',
    category: 'Kategoria',
    read: 'Irakurri',
    help: 'Laguntza',
    order: 'Ordena',
    zoom: 'Zooma',
    paletteTitle: 'Komando-paleta',
    palettePlaceholder: 'Idatzi komando bat…',
    paletteEmpty: 'Ez dago bat datorren komandorik.',
    aboutTitle: 'Comic Commander-i buruz',
    aboutText:
      'CBZ, CBR, CB7, CBT eta PDF formatuetarako komiki-arakatzailea: azalak saretan eta irakurgailua barne.',
    version: 'Bertsioa',
    platform: 'Plataforma',
    license: 'Lizentzia',
    licenseText: 'MIT',
    components: 'Osagaiak',
    componentsText:
      'Kode irekiko osagaiak eta haien lizentziak: THIRD-PARTY-NOTICES.txt (aplikazioarekin batera dator)',
    source: 'Iturburu-kodea',
    close: 'Itxi',
  },
  categories: {
    manageTitle: 'Kudeatu kategoriak',
    listLabel: 'Kategoriak',
    untitled: '(kategoria berria)',
    add: 'Gehitu',
    remove: 'Kendu',
    moveUp: 'Eraman gora',
    moveDown: 'Eraman behera',
    importOld: 'Inportatu konfigurazio zaharra…',
    title: 'Izenburua',
    titlePlaceholder: 'Hutsik badago, karpetaren izena',
    folder: 'Karpeta',
    folderPlaceholder: '/komikien/bidea edo ~/Comics',
    folderPlaceholderWeb: 'Zerbitzariko karpeta bat, adib. /comics',
    choose: 'Aukeratu…',
    extensions: 'Fitxategi motak',
    icon: 'Ikonoa',
    sizes: 'Miniaturen tamainak',
    width: 'Zabalera',
    height: 'Altuera',
    suffix: 'Fitxategiaren atzizkia',
    suffixHint:
      'Liburuen ondoko miniatura-fitxategi zaharren atzizkia, adib. «_xl», «Band_xl.jpg» fitxategiaren kasuan.',
    defaultSize: 'Lehenetsia',
    addSize: 'Gehitu tamaina',
    removeSize: 'Kendu tamaina',
    initialFilter: 'Hasierako iragazkia',
    initialFilterHint: 'Kategoria lehen aldiz irekitzean erabiltzen da.',
    empty:
      'Oraindik ez dago kategoriarik. Gehitu bat edo inportatu Comic Commander zaharraren konfigurazioa.',
    save: 'Gorde',
    cancel: 'Utzi',
    discardQuestion: 'Aldaketak baztertu nahi dituzu?',
    discard: 'Baztertu',
    keepEditing: 'Jarraitu editatzen',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Aukeratu karpeta bat.';
        case 'no_extension':
          return 'Aukeratu gutxienez fitxategi mota bat.';
        case 'no_size':
          return 'Gutxienez miniatura-tamaina bat behar da.';
        case 'too_many_sizes':
          return 'Gehienez bost miniatura-tamaina.';
        case 'size_out_of_range':
          return 'Tamainek 32 eta 2000 px arteko zenbaki osoak izan behar dute.';
        case 'bad_suffix':
          return 'Atzizkiak ezin du / \\ : eduki, eta gehienez 20 karaktere izan ditzake.';
      }
    },
    importTitle: 'Inportatu konfigurazio zaharra',
    importIntro: (file) => `${file} fitxategian aurkitutako kategoriak:`,
    importNone: 'Fitxategiak ez du kategoria erabilgarririk.',
    importColTitle: 'Izenburua',
    importColFolder: 'Karpeta',
    importColTypes: 'Fitxategi motak',
    importColSizes: 'Tamainak',
    importColNotes: 'Oharrak',
    importSkipped: 'Inportatu gabe:',
    importAdd: 'Gehitu hautatutakoak',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Ez da karpeta aurkitu (hala ere inportatuko da).';
        case 'unsupported_extension':
          return `${note.detail ?? ''} fitxategi mota ez da onartzen.`;
        case 'duplicate':
          return 'Badago lehendik.';
        case 'invalid_dims':
          return `${note.detail ?? ''} tamaina 32–2000 px tartetik kanpo dago.`;
        case 'invalid_dir':
          return 'Karpetak ez du bide-izen absoluturik.';
        case 'no_extension':
          return 'Ez dago onartutako fitxategi motarik.';
        case 'too_many':
          return '50 kategoriako mugara iritsi da.';
      }
    },
  },
  folders: {
    label: 'Zerbitzariko karpetak',
    roots: 'Liburutegia',
    listLabel: (path) => `Karpetak hemen: ${path}`,
    up: 'Igo karpeta bat',
    open: 'Ireki',
    use: 'Erabili karpeta hau',
    close: 'Itxi',
    loading: 'Kargatzen…',
    empty: 'Hemen ez dago karpetarik.',
    truncated: 'Lehen 2.000 karpetak bakarrik erakusten dira.',
  },
  jobs: {
    thumbsTitle: 'Sortu miniaturak',
    thumbsIntro:
      'Falta diren azalak tamaina guztietan sortzen ditu, saretan itxaron gabe mugitzeko. Aplikazioa erabiltzen jarrai dezakezu, eta elkarrizketa-koadro hau itxi ere bai.',
    scope: 'Kategoriak',
    allCategories: 'Kategoria guztiak',
    start: 'Hasi',
    pause: 'Pausatu',
    resume: 'Jarraitu',
    cancel: 'Utzi',
    close: 'Itxi',
    again: 'Egin berriro',
    counting: (found, existing) =>
      `Zenbatzen… ${pick(found, { one: '# falta da', other: '# falta dira' })}, ${pick(existing, {
        one: '# badago',
        other: '# badaude',
      })}`,
    progressLabel: 'Aurrerapena',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Sortuta',
    skipped: 'Irudirik gabe',
    errors: 'Erroreak',
    elapsed: 'Igarota',
    remaining: 'Geratzen da',
    current: 'Orain',
    paused: 'Pausatuta',
    doneMessage: (count) =>
      pick(count, { one: 'Miniatura # sortu da.', other: '# miniatura sortu dira.' }),
    cancelledMessage: (count) =>
      `Bertan behera utzita – orain arte ${pick(count, {
        one: 'miniatura # sortu da',
        other: '# miniatura sortu dira',
      })}.`,
    nothingToDo: 'Azal guztiak badaude lehendik.',
    errorListTitle: (count) => `Erroreak dituzten liburuak (${n(count)})`,
    toolbar: (percent) => `Miniaturak: % ${percent}`,
    toolbarCounting: 'Miniaturak: zenbatzen…',
    menuItem: 'Sortu miniaturak…',
  },
  filing: {
    title: {
      imports: 'Inportatu komiki berriak',
      loose: 'Taldekatu komiki solteak',
      empty: 'Kendu karpeta hutsak',
      regroup: 'Birtaldekatu komikiak',
    },
    intro: {
      imports:
        'Inportazio-karpetako liburuak begiratzen ditu, eta leku bat proposatzen du bakoitzarentzat.',
      loose:
        'Liburutegiko karpeten ondoan solte dauden liburuak bilatzen ditu, baita liburuki bakoitza bere karpetan dutenak ere («Godzilla 01», «Godzilla 02»), eta karpeta bat proposatzen du.',
      empty: 'Fitxategirik ez duten karpetak bilatzen ditu.',
      regroup:
        'Serieen karpetak beste ordena batean jartzen ditu. Karpeta osoak mugitzen dira, barruan duten guztiarekin; izenak ez dira aldatzen.',
    },
    nothingChanges: 'Ez da ezer aldatuko zuk esan arte.',
    importFolder: (dir) => `Inportazio-karpeta: ${dir}`,
    look: 'Egiaztatu',
    lookAgain: 'Egiaztatu berriro',
    lookCancelled: 'Bertan behera utzi da: ez da ezer aldatu.',
    keptPlan:
      'Plan hau orria kargatu aurretik egin zen. Egiaztatu berriro liburu berriagoak sartzeko.',
    step: {
      listing: 'Liburuen zerrenda egiten…',
      reading: 'Liburu berriak irakurtzen…',
      comparing: 'Liburutegiarekin alderatzen…',
      planning: 'Karpetak aukeratzen…',
      folders: 'Karpeta hutsak bilatzen…',
      filing: 'Mugitzen…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} / ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Aurrerapena',
    paused: 'Pausatuta',
    pause: 'Pausatu',
    resume: 'Jarraitu',
    cancel: 'Utzi',
    close: 'Itxi',
    nothing: {
      imports: 'Inportazio-karpetan ez dago libururik.',
      loose: 'Liburu guztiak liburutegiko karpetetan daude.',
      empty: 'Ez dago karpeta hutsik.',
      regroup: 'Serie-karpeta guztiak ordena honetan daude jada.',
    },
    layoutLabel: 'Karpeta berriak',
    layout: {
      auto: 'Liburutegian bezala',
      letters2: 'a/ab/Seriea',
      letters1: 'a/Seriea',
      series: 'Seriea',
      flat: 'Karpetarik gabe',
    },
    proposed: (shape) =>
      `Liburutegiak ez du ordena bat ondorioztatzeko karpetarik. Proposamena: ${shape} – goian beste bat aukera dezakezu.`,
    order: (branches) => `Antzemandako ordena: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Lehendik dauden liburuen kopia berriak',
    discard: {
      delete: 'Ezabatu betiko',
      move: 'Eraman bikoiztuen karpetara',
    },
    why: {
      new: 'Berriak',
      copy: 'Liburutegian daude jada',
      better: 'Liburutegikoak baino hobeak',
      askCopy: 'Beharbada liburutegian daude jada',
      askBranch: 'Nora doaz?',
      taken: 'Izen bereko beste fitxategi bat dago han',
      noSeries: 'Izenak ez du serierik adierazten',
      unreadable: 'Ezin dira irakurri',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zaharraren lekua hartzen dute, eta zaharra bikoiztuen karpetara doa.',
      askCopy: 'Ez da ezer egingo haiekin zuk zerbait aukeratu arte.',
      askBranch: 'Ez da ezer egingo haiekin zuk zerbait aukeratu arte.',
      taken: 'Dauden lekuan geratzen dira.',
      noSeries: 'Jarri seriearen izena duen karpeta batean eta egiaztatu berriro.',
      unreadable: 'Dauden lekuan geratzen dira.',
    },
    needsDuplicates:
      'Liburu bat ordezteko, zerbitzariak bikoiztuen karpeta bat behar du (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Hauek guztiak',
    pages,
    sameAs: (path) => `berdina: ${path}`,
    maybeSameAs: (path) => `antzekoa: ${path}`,
    whatWith: (name) => `Zer egin honekin: ${name}`,
    stay: 'Utzi dagoen lekuan',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (karpeta berria)' : ''}`,
    discardIt: { delete: 'Ezabatu', move: 'Bikoiztuetara' },
    replaceIt: 'Ordeztu zaharra',
    showMore: (count) => `Erakutsi beste ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Beste # dago; hurrengo egiaztapenean agertuko da.',
        other: 'Beste # daude; hurrengo egiaztapenean agertuko dira.',
      }),
    unseen: (count) =>
      `Liburutegiko ${pick(count, {
        one: 'liburu baten azala ez da ezagutzen',
        other: '# libururen azalak ez dira ezagutzen',
      })}: haien kopiak izenagatik bakarrik antzeman daitezke. «Sortu miniaturak» lagungarria da.`,
    mountPoints:
      'Une honetan muntatuta ez dagoen unitate baten lekuak ere hutsik dagoela ematen du: egiaztatu zerrendan halakorik ez dagoela.',
    folderCount: (count) => `Hutsik, barruan dituzten karpeta hutsak barne: ${folders(count)}`,
    emptyToo: 'Karpeta hutsak ere kentzen dira.',
    intoSeries: 'Beren seriearen karpetara',
    merges: 'Serie bereko karpetak',
    mergesHint:
      'Haien liburuak karpeta bakarrera doaz; fitxategi-izena han hartuta duen liburua bere lekuan geratzen da.',
    nearly: 'Agian serie bera',
    seriesHint:
      'Hautatu serie bateko liburuak eta idatzi seriearen izena: haren karpetara doaz, dagoenera edo berri batera.',
    seriesName: 'Seriearen izena',
    giveSeries: 'Esleitu',
    clearSeries: 'Kendu esleipena',
    filterBooks: 'Iragazi liburuak',
    lastBooks: (count, when) => `Azken exekuzioa: ${books(count)}, ${when}.`,
    undoingBooks: 'Liburuak azken exekuzioaren aurretik zeuden lekura itzuliko dira.',
    regroupHint: (command: string) =>
      `Serie bereko liburuak ez dira hemen elkartzen. Hori «${command}» aginduak egiten du.`,
    areaLabel: 'Liburutegiaren zatia',
    wholeCategory: 'Kategoria osoa',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ordena berria',
    chooseShape: 'Aukeratu bat',
    askShape: 'Aukeratu ordena berria: gero karpeten zerrenda ikusiko duzu, ezer mugitu aurretik.',
    lastRun: (count, area, shape, when) =>
      `Azken exekuzioa: ${folders(count)}${area ? ` (${area})` : ''} → ${shape}, ${when}.`,
    undo: 'Desegin…',
    undoing: 'Karpetak azken exekuzioaren aurretik zeuden lekura itzuliko dira.',
    notBack: 'Ez desegin',
    nothingBack: 'Ezin da azken exekuzioko ezer desegin.',
    filterFolders: 'Iragazi karpetak',
    allFolders: 'Guztiak',
    moveFolder: (from, to) => `Eraman ${from} hona: ${to}`,
    bookCount: books,
    takenFolder: (count) =>
      `${books(count)} – han badago zerbait; beraz, dagoen lekuan geratuko da`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Ez dago karpetarik hautatuta.'
        : `${pick(count, { one: 'Karpeta #', other: '# karpeta' })} mugitzeko (${books(bookCount)})`,
    regroupStays: 'Dagoen bezala geratzen dena',
    there: (count) =>
      pick(count, {
        one: 'karpeta # bere lekuan dago jada',
        other: '# karpeta beren lekuan daude jada',
      }),
    loose: (count) => pick(count, { one: 'liburu solte #', other: '# liburu solte' }),
    others: (count, bookCount) =>
      `${pick(count, { one: 'beste karpeta bat', other: 'beste # karpeta' })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Serie-karpeta # mugitu da.',
        other: '# serie-karpeta mugitu dira.',
      }),
    emptyGone: (count) => `Kendutako karpeta hutsak: ${n(count)}.`,
    skippedFolders: (count) => `Zeuden lekuan geratu dira: ${folders(count)}`,
    unknownFolder: 'Karpeta bat',
    folderBecause: {
      already_exists: 'Han badago lehendik izen hori duen zerbait.',
      not_found: 'Karpeta ez dago jada.',
      plan_expired: 'Karpeta aldatu egin da egiaztapenetik.',
      other_drive:
        'Beste unitate batera joango litzateke: karpetak mugitu bakarrik egiten dira, inoiz ez kopiatu.',
      move_failed: 'Ezin izan da karpeta mugitu.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} kokatzeko${
              newFolders
                ? ` (${pick(newFolders, { one: 'karpeta berri #', other: '# karpeta berri' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} ordezteko` : '',
        stay
          ? pick(stay, {
              one: 'liburu # dagoen lekuan geratuko da',
              other: '# liburu dauden lekuan geratuko dira',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: 'Kopia berri # betiko ezabatuko da inportazio-karpetatik.',
        other: '# kopia berri betiko ezabatuko dira inportazio-karpetatik.',
      }),
    moves: (count) =>
      pick(count, {
        one: 'Kopia berri # bikoiztuen karpetara eramango da.',
        other: '# kopia berri bikoiztuen karpetara eramango dira.',
      }),
    apply: {
      books: 'Exekutatu',
      regroup: 'Mugitu karpetak',
      back: 'Itzuli lehengo lekura',
      folders: (count) => `Kendu ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: 'Liburu # kokatu da', other: '# liburu kokatu dira' }),
        replaced ? pick(replaced, { one: '# ordeztu da', other: '# ordeztu dira' }) : '',
        discarded
          ? pick(discarded, { one: 'kopia # baztertu da', other: '# kopia baztertu dira' })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) =>
      pick(count, { one: 'Karpeta # kendu da.', other: '# karpeta kendu dira.' }),
    foldersLeft: (count) => `Ez daude hutsik jada, eta ez dira kendu: ${folders(count)}.`,
    stopped: 'Bertan behera utzi da: gainerakoa ez da ukitu.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Azal-irudi # ezin izan da liburuarekin batera mugitu.',
        other: '# azal-irudi ezin izan dira liburuekin batera mugitu.',
      }),
    skipped: (count) => `Zeuden lekuan geratu dira: ${books(count)}`,
    unknownBook: 'Liburu bat',
    skippedBecause: {
      already_exists: 'Han badago lehendik izen hori duen fitxategi bat.',
      duplicate_changed: 'Fitxategia aldatu egin da egiaztapenetik, edo azkenean ez da kopia bat.',
      other_drive:
        'Beste unitate batean dago: fitxategiak mugitu bakarrik egiten dira, inoiz ez kopiatu.',
    },
    toolbar: (percent) => (percent === null ? 'Kokatzen…' : `Kokatzen: % ${percent}`),
  },
  duplicates: {
    find: 'Bilatu bikoiztuak…',
    findTitle: 'Bilatu bikoiztuak',
    intro: (category) =>
      `«${category}» kategorian bi aldiz dauden liburuak bilatzen ditu: fitxategi bera, liburuki bera beste eskaneatze, fitxategi edo formatu batean, edo izen bera.`,
    noCategory: 'Ireki lehenik liburuak dituen kategoria bat.',
    stages: 'Zer bilatu',
    stageIdentical: 'Fitxategi berdin-berdinak (beti)',
    stageSimilar: 'Lehen orrialde berberak beste fitxategi edo formatu batean',
    stageScan:
      'Liburuki bera beste eskaneatze batean: hautagai posibleen orrialde guztiak alderatzen ditu',
    stageName: 'Izen bera (Band 01 / Band 1): zuk berretsi beharreko iradokizuna',
    markSimilar:
      'Markatu zuzenean kentzeko orrialde berberak dituzten kopiak (bestela, fitxategi berdin-berdinak soilik; gainerakoak taldez talde berresten dituzu)',
    markScan:
      'Markatu liburuki beraren beste eskaneatze bat ere, orrialdeen % 90 gutxienez bat datorrenean (goi-mailako karpeta beraren barruan soilik, eta inoiz ez orrialde handienak dituena; zuri-beltzeko edo beste hizkuntza bateko bertsio batek berdina eman dezake)',
    scope: 'Non bilatu',
    scopeAll: (count) => `Kategoria osoan (${books(count)})`,
    scopePart: (name, count) => `«${name}» karpetan soilik (${books(count)})`,
    threshold: 'Zenbateraino izan behar duten antzekoak lehen orrialdeek',
    thresholds: { strict: 'Oso antzekoak', normal: 'Normala', loose: 'Gutxi gorabehera' },
    rulesTitle: 'Zein kopia gordeko den',
    rulesHint: 'Goitik behera: kopiak bereizten dituen lehen arauak erabakitzen du.',
    rule: {
      complete: 'Ez zaio orrialderik falta',
      noCopyName: 'Izenean «kopia» ez duena',
      nameStyle: 'Hobetsitako izen-estiloa',
      format: 'Hobetsitako formatua',
      resolution: 'Orrialde handienak (% 15etik gora)',
      noExtras: 'Orrialde gehigarririk ez hasieran edo amaieran',
      pages: 'Orrialde gehien dituena',
      shortestPath: 'Bide-izen laburrena',
      largerFile: 'Fitxategi handiena',
      newest: 'Berriena',
      oldest: 'Zaharrena',
      hasComicInfo: 'Badu ComicInfo',
      sameBytes: 'Fitxategi berdinetako lehena',
      preferred: 'Liburutegikoa',
    },
    nameStyle: 'Izenen estiloa',
    nameStyles: {
      underscores: 'Azpimarrekin (Asterix_01)',
      spaces: 'Zuriuneekin (Asterix 01)',
    },
    ruleUp: (name) => `Eraman gora: «${name}»`,
    ruleDown: (name) => `Eraman behera: «${name}»`,
    formatOrder: 'Formatuak, hobetsia lehenengo',
    formatUp: (name) => `Eman lehentasun handiagoa ${name} formatuari`,
    start: 'Bilatu',
    again: 'Bilatu berriro',
    pause: 'Pausatu',
    resume: 'Jarraitu',
    cancel: 'Utzi',
    close: 'Itxi',
    show: (count) => `Erakutsi ${groups(count)}`,
    phase: {
      listing: 'Liburuen zerrenda egiten…',
      hashing: 'Fitxategiak alderatzen…',
      fingerprinting: 'Lehen orrialdeak alderatzen…',
      scanning: 'Hautagaien orrialde guztiak alderatzen…',
      grouping: 'Emaitza ordenatzen…',
    },
    starting: 'Abiarazten…',
    progressLabel: 'Aurrerapena',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pausatuta',
    none: 'Ez da bikoizturik aurkitu.',
    found: (g, b) =>
      `${pick(g, { one: 'Talde # aurkitu da', other: '# talde aurkitu dira' })} (${books(b)}).`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} edukia egiaztatu gabe`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} ireki gabe`] : []),
        ...(left.scanning === undefined ? ['beste eskaneatzerik ez da bilatu'] : []),
        ...(left.scanning ? [`${books(left.scanning)} orrialdez orrialde alderatu gabe`] : []),
      ];
      return `Bilaketa bertan behera utzi da, eta emaitza ez dago osorik${parts.length ? `: ${parts.join(', ')}` : ''}. Berriro bilatuz gero, hortik jarraituko du.`;
    },
    duration: (time) => `Iraupena: ${time}`,
    times: (no, of, time, left) =>
      `Fasea: ${n(no)} / ${n(of)} · Iraupena: ${time}${left === null ? '' : ` · fase honetan geratzen dena: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'minutu bat baino gutxiago';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `${m} min inguru` : m === 0 ? `${h} h inguru` : `${h} h ${m} min inguru`;
    },
    truncatedNote: '200.000 liburu baino gehiago: gainerakoak ez dira begiratu.',
    notComparable: (count) =>
      `${Books(count)} ezin izan ${pick(count, { one: 'da', other: 'dira' })} orrialdeen bidez alderatu (kolore bakarreko lehen orrialdea).`,
    scanNotComparable: (count) =>
      `${Books(count)} ezin izan ${pick(count, { one: 'da', other: 'dira' })} orrialdez orrialde alderatu (5 orrialde baino gutxiago, handiegia edo hondatuta).`,
    failedBooks: (count) =>
      pick(count, {
        one: 'Liburu # ezin izan da irakurri.',
        other: '# liburu ezin izan dira irakurri.',
      }),
    cachePartly:
      'Bilaketak ezin izan du irakurritako guztia gogoratu: hurrengoak berriro irakurriko ditu liburu batzuk.',
    cacheNone: 'Bilaketak ezin izan du irakurritakoa gorde: hurrengoa hutsetik hasiko da.',
    toolbarDone: (g) => `Bikoiztuak: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Bikoiztuak…'
        : `Bikoiztuak: % ${percent}${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Bikoiztuak · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} kentzeko ${fromGroups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} zuk erabakitzeko`,
    groupPlan: (remove, open) =>
      `1 gordeko da, ${n(remove)} kentzeko${open ? `, ${n(open)} zuk erabakitzeko` : ''}`,
    undecided: (count) => `${n(count)} erabaki gabe`,
    groupsLabel: 'Taldeak',
    copiesLabel: (pos, count, kind) => `Taldea: ${n(pos)} / ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'erabakita',
    groupUndecided: 'erabaki gabe',
    groupNothing: 'kentzeko ezer ez',
    groupShown: 'informazio gisa soilik',
    onlyShown: (count) => `${n(count)} informazio gisa soilik`,
    kind: {
      identical: 'berdin-berdinak',
      scan: 'liburuki bera',
      similar: 'lehen orrialde berberak',
      contained: 'bata bestearen barruan',
      partial: 'zati batean berdinak',
      name: 'izen bera',
    },
    state: {
      keep: 'Gordeko da',
      remove: 'Kenduko da',
      suggested: 'Kopia bat? – zuk erabaki',
      same: 'Fitxategi bera (beste izen batekin)',
      open: 'Erabaki gabe',
      shown: 'Ez da kopia bat – informazio gisa soilik',
    },
    reason: (rule) => `arrazoia: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'zuk aukeratua',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `barrutik ${container} da`,
    pages,
    perPage: (size) => `${bytes(size)} orrialdeko`,
    brokenPages: (count) =>
      pick(count, {
        one: 'orrialde # ezin da irakurri',
        other: '# orrialde ezin dira irakurri',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `orrialdeen % ${n(Math.round(share * 100))} ${name === null ? 'gordeko den kopian' : `«${name}» liburuan`} dago`,
    containedIn: (name) => `«${name}» liburuaren barruan dago`,
    contains: (name) => `«${name}» dauka barruan`,
    samePages: 'orrialde guztiak berdinak',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} hemen bakarrik, ${AT[at]}`;
      if (mine === 0) {
        const missing = pick(theirs, {
          one: 'orrialde # falta da hemen',
          other: '# orrialde falta dira hemen',
        });
        return `${missing}, ${AT[at]}`;
      }
      if (mine === theirs) {
        const differ = pick(mine, {
          one: 'orrialde # desberdina da',
          other: '# orrialde desberdinak dira',
        });
        return `${differ} ${AT[at]}`;
      }
      return `${pages(mine)} hemen, ${n(theirs)} han, ${AT[at]}`;
    },
    moreGaps: (count) =>
      pick(count, {
        one: 'eta beste desberdintasun bat',
        other: 'eta beste # desberdintasun',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'erreferentzia' : `aldea: ${d} / 64`),
    links: (count) =>
      pick(count, {
        one: 'izen # fitxategi honentzat',
        other: '# izen fitxategi honentzat',
      }),
    keepThis: 'Gorde hau',
    mark: 'Kendu',
    unmark: 'Ez kendu',
    read: 'Irakurri',
    applyRules: 'Aplikatu arauak',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Garbitu…' : `Garbitu ${copies(count)} ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Gehiago…',
    less: 'Gutxiago',
    advanced: 'Aurreratua: zer bilatu eta zein kopia gorde',
    script: 'Esportatu scripta…',
    rules: 'Arauak…',
    help: 'Sartu teklak kopia bat gordetzen du, Zuriuneak bat markatzen du, eta Ezabatu teklak markatutako kopiak garbitzen ditu.',
    webNote:
      'Sartu teklak kopia bat gordetzen du, eta Zuriuneak bat markatzen du. Zerbitzari honek ez du bikoiztuen karpetarik: esportatu script bat eta exekutatu zuk zeuk, edo zehaztu karpeta bat (zerbitzariaren gida, «Cleaning up duplicates»).',
    empty: 'Ez da bikoizturik geratzen.',
    dedupeTitle: { trash: 'Garbitu bikoiztuak', move: 'Eraman bikoiztuen karpetara' },
    wayLegend: 'Nora',
    wayTrash: 'Zakarrontzira',
    wayMove: 'Bikoiztuen karpetara',
    wayFolder: (path) => `Karpeta: ${path}`,
    wayNoFolder: 'Oraindik ez da karpetarik aukeratu.',
    wayFolderHint:
      'Unitate bereko karpeta huts bat. Kategoriatik beherako bide-izena mantentzen da, azterketek ez dute karpeta hori begiratzen, eta zuk zeuk hustu behar duzu.',
    chooseFolder: 'Aukeratu karpeta…',
    onlyCertain: (count) =>
      `${Books(count)} ez ${pick(count, { one: 'dago', other: 'daude' })} barne: zerbitzariak byte berberak edo orrialde guztiak berdinak dituzten kopiak bakarrik mugitzen ditu.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Ondoko azal-irudi # ezin izan da mugitu.',
        other: 'Ondoko # azal-irudi ezin izan dira mugitu.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${Books(count)} ${TO[way]} ${pick(count, { one: 'eramango da', other: 'eramango dira' })} (${groups(g)}, ${bytes(size)}), ondoko azal-irudiekin batera. Fitxategi bakoitza berriro egiaztatzen da mugitu aurretik: bilaketatik aldatu bada, dagoen lekuan geratuko da.`,
    dedupeKeep: 'gordeko da',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: 'Erabaki gabeko talde # dagoen bezala geratuko da.',
        other: 'Erabaki gabeko # talde dauden bezala geratuko dira.',
      }),
    dedupePartial:
      'Bilaketa bertan behera utzi da: begiratu gabeko liburuen artean kopia hobe bat egon daiteke.',
    dedupeConfirm: (count, way) => `Eraman ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ez da ezer eraman ${TO[way]}.`
        : `${Books(count)} ${TO[way]} ${pick(count, { one: 'eraman da', other: 'eraman dira' })} (${bytes(size)}).`,
    dedupeCancelled: 'Bertan behera utzi da: gainerakoa dagoen lekuan geratuko da.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: 'Liburu # zegoen lekuan geratu da:',
        other: '# liburu zeuden lekuan geratu dira:',
      }),
    scriptTitle: 'Esportatu garbiketa-scripta',
    scriptIntro: (count, size) =>
      `Shell script bat, ${copies(count)} garbitzeko (${bytes(size)}). Zuk zeuk irakurri eta exekutatzen duzu, liburutegia dagoen lekuan; Comic Commander-ek ez du inoiz exekutatzen. Urrats bakoitzean, berriro egiaztatzen ditu fitxategiak.`,
    scriptAction: 'Zer egiten duen scriptak',
    scriptMove: 'Eraman kopiak karpeta batera',
    scriptDelete: 'Ezabatu kopiak betiko',
    scriptTarget: 'Kopientzako karpeta',
    scriptTargetHint:
      'Hutsik edo lehendik horretarako erabilia, scripta exekutatzen den lekuan duen izenarekin.',
    scriptReplace: 'Ordeztu bide-izenen hasiera',
    scriptReplaceHint:
      'Scripta exekutatzen den lekuan liburutegiak beste izen bat duenean: edukiontzian /comics, ostalarian /mnt/user/Comics.',
    scriptFrom: 'Hasiera hemen',
    scriptTo: 'Hasiera han',
    scriptPreview: 'Lehen urratsak',
    scriptPreviewing: 'Aurrebista sortzen…',
    scriptMaking: 'Scripta sortzen…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: 'Bide-izen # beste era batera hasten da, eta dagoen bezala geratuko da.',
        other: '# bide-izen beste era batera hasten dira, eta dauden bezala geratuko dira.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        one: 'Kopia # kanpoan utzi da',
        other: '# kopia kanpoan utzi dira',
      })}: kontrol-karaktereak dituzten izenak ezin dira script batean agertu.`,
    scriptSave: 'Gorde…',
    scriptDownload: 'Deskargatu',
    scriptStore: 'Gorde zerbitzarian',
    scriptCopy: 'Kopiatu',
    scriptSaved: (name) => `Gordeta: ${name}. Exekutatu honela: sh <fitxategia>`,
    scriptStored: (path) =>
      `Gordeta: ${path} – hori da edukiontziko bide-izena; ostalarian, begiratu /config bideari esleitutako karpetan. Exekutatu han honela: sh <fitxategia>`,
    scriptCopied: 'Kopiatu da.',
    scriptNotCopied: 'Ezin izan da kopiatu: erabili fitxategia.',
  },
};

export default texts;
