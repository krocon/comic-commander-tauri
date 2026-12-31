import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('sq');

const books = (count: number) => pick(count, { one: '# libër', other: '# libra' });
const folders = (count: number) => pick(count, { one: '# dosje', other: '# dosje' });
const pages = (count: number) => pick(count, { one: '# faqe', other: '# faqe' });
const groups = (count: number) => pick(count, { one: '# grup', other: '# grupe' });
const copies = (count: number) => pick(count, { one: '# kopje', other: '# kopje' });

/** „pak më parë“, „3 min më parë“, „2 orë më parë“, else date and time. */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'pak më parë';
  if (s < 3600) return `${n(Math.floor(s / 60))} min më parë`;
  if (s < 86400) return `${n(Math.floor(s / 3600))} orë më parë`;
  return `më ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Shfaq në Finder',
  explorer: 'Shfaq në Explorer',
  other: 'Shfaq te menaxheri i skedarëve',
}[fileManager()];

const TO = { trash: 'në kosh', move: 'në dosjen e dublikatave' };
const AT = { start: 'në fillim', middle: 'në mes', end: 'në fund' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategoria ${i + 1}`]),
    ),
    'app.palette': 'Paleta e komandave…',
    'app.manageCategories': 'Menaxho kategoritë…',
    'app.importConfig': 'Importo konfigurimin e vjetër…',
    'app.generateThumbs': 'Krijo miniaturat…',
    'app.findDuplicates': 'Gjej dublikatat…',
    'app.showDuplicates': 'Shfaq dublikatat',
    'app.importBooks': 'Importo komike të reja…',
    'app.groupBooks': 'Grupo komiket e shpërndara…',
    'app.regroupBooks': 'Rigrupo komiket…',
    'app.removeEmptyFolders': 'Hiq dosjet bosh…',
    'app.settings': 'Cilësimet…',
    'app.defaultApp': 'Cakto si aplikacion të parazgjedhur për komiket…',
    'app.about': 'Rreth Comic Commander',
    'app.quit': 'Dil',
    'app.rescan': 'Skano përsëri kategorinë',
    'app.focusMenu': 'Shiriti i menysë',
    'view.focusFilter': 'Filtri',
    'view.mode.flat': 'Pamja: të gjithë librat',
    'view.mode.series': 'Pamja: seritë',
    'view.mode.folders': 'Pamja: dosjet',
    'view.look.grid': 'Paraqitja: rrjetë',
    'view.look.shelf': 'Paraqitja: raft',
    'view.look.toggle': 'Ndërro rrjetë / raft',
    'view.sizeUp': 'Kopertina më të mëdha',
    'view.sizeDown': 'Kopertina më të vogla',
    'view.sort.path': 'Renditja: dosja dhe emri',
    'view.sort.name': 'Renditja: emri i skedarit',
    'view.sort.series': 'Renditja: seria dhe numri',
    'view.sort.date': 'Renditja: më të rejat në fillim',
    'view.sort.size': 'Renditja: më të mëdhatë në fillim',
    'view.toTop': 'Në krye',
    'view.toBottom': 'Në fund',
    'grid.left': 'Kursori majtas',
    'grid.right': 'Kursori djathtas',
    'grid.up': 'Kursori lart',
    'grid.down': 'Kursori poshtë',
    'grid.pageUp': 'Një faqe lart',
    'grid.pageDown': 'Një faqe poshtë',
    'grid.home': 'Libri i parë',
    'grid.end': 'Libri i fundit',
    'grid.read': 'Lexo',
    'grid.menu': 'Veprimet për librin…',
    'grid.escape': 'Pastro filtrin',
    'grid.levelUp': 'Një nivel më lart',
    'book.openExternal': 'Hap me aplikacionin e parazgjedhur',
    'book.download': 'Shkarko',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtro sipas serisë',
    'book.openFolder': 'Hap dosjen',
    'book.copyPath': 'Kopjo shtegun',
    'reader.next': 'Faqja tjetër',
    'reader.prev': 'Faqja e mëparshme',
    'reader.right': 'Faqja djathtas',
    'reader.left': 'Faqja majtas',
    'reader.first': 'Faqja e parë',
    'reader.last': 'Faqja e fundit',
    'reader.rightEnd': 'Deri në fund djathtas',
    'reader.leftEnd': 'Deri në fund majtas',
    'reader.toggleMode': 'Një faqe / pa ndërprerje',
    'reader.zoom.width': 'Përshtat gjerësinë',
    'reader.zoom.height': 'Përshtat lartësinë',
    'reader.zoom.page': 'Përshtat faqen',
    'reader.zoom.full': 'Madhësia e plotë',
    'reader.zoom.next': 'Mënyra tjetër e zmadhimit',
    'reader.zoom.prev': 'Mënyra e mëparshme e zmadhimit',
    'reader.zoomIn': 'Zmadho',
    'reader.zoomOut': 'Zvogëlo',
    'reader.toggleZoomSlider': 'Shfaq rrëshqitësin e zmadhimit',
    'reader.rotateLeft': 'Rrotullo majtas',
    'reader.rotateRight': 'Rrotullo djathtas',
    'reader.toggleToolbar': 'Shfaq gjithmonë shiritin e veglave',
    'reader.toggleRtl': 'Nga e djathta në të majtë (manga)',
    'reader.fullscreen': 'Ekrani i plotë',
    'reader.nextBook': 'Libri tjetër',
    'reader.prevBook': 'Libri i mëparshëm',
    'reader.close': 'Kthehu te kopertinat',
  },
  errors: {
    not_found: 'Dosja nuk ekziston.',
    permission_denied: 'Qasja u refuzua.',
    not_a_directory: 'Kjo nuk është dosje.',
    invalid_path: 'Shkruani një shteg absolut (ose një që fillon me ~).',
    no_home_directory: 'Dosja juaj personale nuk u gjet.',
    io: 'Dosja nuk mund të lexohet.',
    invalid_categories: 'Kategoritë nuk mund të ruhen – kontrolloni të dhënat.',
    invalid_legacy_config: 'Ky skedar nuk është konfigurim i Comic Commander të vjetër.',
    unknown_category: 'Kjo kategori nuk ekziston më.',
    archive_error: 'Libri është i dëmtuar ose ka një format që nuk mund të lexohet.',
    archive_too_large: 'Libri është tepër i madh për t’u lexuar pa rrezik.',
    archive_encrypted: 'Libri është i enkriptuar.',
    unsupported_format: 'Ky format libri nuk mbështetet ende.',
    unsupported_image: 'Imazhi nuk mund të lexohet.',
    no_image: 'Libri nuk përmban asnjë imazh.',
    timeout: 'Leximi i librit zgjati tepër.',
    busy: 'Për momentin ka tepër punë – provoni përsëri.',
    unknown_book: 'Libri nuk është më në listë – skanoni përsëri kategorinë.',
    program_not_found: 'Menaxheri i skedarëve nuk mund të hapet.',
    job_running: 'Kjo detyrë është tashmë në punë.',
    invalid_menu: 'Menyja nuk mund të krijohet.',
    outside_library: 'Dosja duhet të jetë brenda bibliotekës së serverit.',
    invalid_settings: 'Ky skedar nuk përmban cilësime të eksportuara nga Comic Commander.',
    duplicate_changed:
      'Skedari ka ndryshuar që nga kërkimi ose nuk është kopje e përpiktë – mbeti aty ku është.',
    trash_failed: 'Skedari nuk mund të zhvendoset në kosh.',
    already_exists: 'Në dosjen e dublikatave ka tashmë një skedar me këtë emër.',
    other_drive:
      'Dosja e dublikatave është në një disk tjetër – skedarët vetëm zhvendosen, nuk kopjohen kurrë.',
    read_only: 'Biblioteka është vetëm për lexim: asgjë nuk mund të zhvendoset.',
    move_failed: 'Skedari nuk mund të zhvendoset.',
    invalid_move_dir:
      'Kjo dosje nuk mund të marrë dublikata. Zgjidhni një dosje bosh (ose atë të mëparshmen) që nuk është kategori dhe nuk përmban asnjë kategori.',
    invalid_import_dir:
      'Dosja e importit në server nuk mund të përdoret: duhet të ekzistojë, të lejojë shkrimin dhe të mos përmbajë asnjë kategori.',
    plan_expired: 'Ky plan nuk vlen më – kontrolloni përsëri.',
    old_set_aside:
      'Libri i vjetër është në dosjen e dublikatave: i riu nuk mundi t’i zinte vendin dhe i vjetri nuk u kthye dot.',
    moved_partly:
      'U zhvendos vetëm një pjesë e dosjes: pjesa tjetër është ende në vendin e vjetër. Shikoni të dyja.',
    exports_full: 'Dosja e skripteve në server është plot – hiqni prej saj skriptet e vjetra.',
    export_too_large: 'Skripti do të ishte tepër i madh. Pastroni më parë një pjesë të kopjeve.',
    invalid_export: 'Shkruani shtigje absolute, p.sh. /mnt/user/Comics.',
    backend_unavailable: 'Shërbimi në sfond nuk përgjigjet.',
    unknown: 'Diçka shkoi keq.',
  },
  settings: {
    title: 'Cilësimet',
    search: 'Kërko te cilësimet',
    searchPlaceholder: 'Kërko…',
    sectionsLabel: 'Seksionet',
    sections: {
      general: 'Të përgjithshme',
      grid: 'Kopertinat',
      reader: 'Lexuesi',
      thumbs: 'Miniaturat',
      storage: 'Memoria e përkohshme',
      file: 'Eksporti dhe importi',
    },
    results: (count) => pick(count, { one: 'U gjet # cilësim', other: 'U gjetën # cilësime' }),
    noResults: 'Asnjë cilësim nuk përputhet.',
    labels: {
      'general.language': 'Gjuha',
      'appearance.theme': 'Skema e ngjyrave',
      'grid.titles': 'Shfaq emrin e skedarit nën çdo kopertinë',
      'grid.look': 'Paraqitja e një kategorie të re',
      'grid.size': 'Madhësia e kopertinave në një kategori të re',
      'reader.mode': 'Faqet',
      'reader.zoom': 'Zmadhimi',
      'reader.rtl': 'Lexo nga e djathta në të majtë (manga)',
      'reader.preload': 'Faqe të ngarkuara paraprakisht',
      'reader.zoomSlider': 'Shfaq rrëshqitësin e zmadhimit',
      'reader.toolbarPinned': 'Shfaq gjithmonë shiritin e veglave',
      'thumbs.auto': 'Krijo kopertinat që mungojnë pas çdo skanimi',
      'thumbs.threads': 'Fije përpunimi për krijimin e miniaturave',
      'covers.readSidecars': 'Përdor miniaturat që ndodhen pranë librave',
      'covers.writeSidecars': 'Ruaj kopertinat e reja pranë librave',
      'covers.cacheLimitMb': 'Memoria e kopertinave, më së shumti (MB)',
      'reader.cacheLimitMb': 'Faqet e shpaketuara, më së shumti (MB)',
    },
    hints: {
      'general.language': 'Ndryshon menjëherë, pa rinisje.',
      'appearance.theme':
        'E errëta është skema e Comic Commander të vjetër; Letra dhe Boja janë bërë për komike.',
      'grid.titles': '',
      'grid.look': 'Një kategori që e keni hapur më parë e ruan paraqitjen e vet.',
      'grid.size': 'Një kategori që e keni hapur më parë e ruan madhësinë e vet.',
      'reader.mode': 'Një faqe në çdo hap ose të gjitha faqet njëra poshtë tjetrës.',
      'reader.zoom': 'Si e përshtat lexuesi një faqe. Lexuesi e mban mend atë që zgjidhni aty.',
      'reader.rtl':
        'Librat që e kanë të shënuar në ComicInfo lexohen gjithsesi nga e djathta në të majtë.',
      'reader.preload':
        'Me më shumë faqe shfletimi është më i shpejtë, por përdoret më shumë memorie.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Punon pa zhurmë në sfond; i çaktivizuar kursen baterinë dhe nuk e zgjon NAS-in.',
      'thumbs.threads':
        '0 zgjedh një numër që i përshtatet këtij kompjuteri (deri në 4). Një numër më i madh krijon po aq kopertina njëkohësisht, por kërkon më shumë memorie dhe mund të jetë më i ngadaltë në një hard disk të vetëm.',
      'covers.readSidecars':
        'Skedarë si “Vëllimi.jpg” ose “Vëllimi_xl.jpg”, që i ka lënë aty Comic Commander i vjetër.',
      'covers.writeSidecars':
        'Zakonisht i çaktivizuar: Comic Commander nuk shkruan asgjë në dosjet tuaja me komike. Kur aktivizohet, çdo kopertinë e re ruhet edhe pranë librit të vet (“Vëllimi.cbz.jpg”) – skedarët ekzistues nuk zëvendësohen kurrë.',
      'covers.cacheLimitMb': 'Kur memoria mbushet, fshihen së pari kopertinat më të vjetra.',
      'reader.cacheLimitMb':
        'Faqet e librave 7z dhe RAR “solid” shpaketohen një herë për t’u lexuar.',
    },
    options: {
      'general.language': { system: 'Si sistemi' },
      'appearance.theme': {
        dark: 'E errët',
        light: 'E çelët',
        system: 'Si sistemi',
        paper: 'Letër',
        ink: 'Bojë',
      },
      'grid.look': { grid: 'Rrjetë', shelf: 'Raft' },
      'grid.size': {
        category: 'E parazgjedhura e kategorisë',
        smallest: 'Më e vogla',
        largest: 'Më e madhja',
      },
      'reader.mode': { single: 'Një faqe', continuous: 'Pa ndërprerje' },
      'reader.zoom': {
        width: 'Përshtat gjerësinë',
        height: 'Përshtat lartësinë',
        page: 'Përshtat faqen',
        full: 'Madhësia e plotë',
        custom: 'Zmadhim i personalizuar',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'ndryshuar',
    resetSection: 'Rivendos këtë seksion',
    resetAll: 'Rivendos të gjitha cilësimet',
    resetAllQuestion: 'Të kthehen të gjitha cilësimet në vlerat e parazgjedhura?',
    reset: 'Rivendos',
    cancel: 'Anulo',
    close: 'Mbyll',
    usageTitle: 'Në përdorim',
    usageLoading: 'Po matet…',
    coverUsage: (files, size) =>
      `Kopertinat: ${pick(files, { one: '# skedar', other: '# skedarë' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Faqet e shpaketuara: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Pastro memorien e kopertinave',
    clearPages: 'Fshi faqet e shpaketuara',
    cleared: 'Memoria e përkohshme u pastrua.',
    clearFailed: 'Memoria e përkohshme nuk mund të pastrohet.',
    clearWhileJob: 'Jo tani – po krijohen miniaturat.',
    defaultAppTitle: 'Aplikacioni i parazgjedhur për komiket',
    defaultAppIntroDirect:
      'Hapni skedarët e komikeve (.cbz, .cbr, .cb7, .cbt) me klikim të dyfishtë drejtpërdrejt në Comic Commander.',
    defaultAppIntroWindows:
      'Regjistroni Comic Commander për skedarët e komikeve (.cbz, .cbr, .cb7, .cbt). Nëse Windows ia ka caktuar tashmë një format një aplikacioni tjetër, do të hapen Cilësimet e Windows që ta konfirmoni.',
    defaultAppUnavailable:
      'Aplikacioni i parazgjedhur mund të caktohet vetëm nga aplikacioni i instaluar (jo nga një version lokal zhvillimi).',
    defaultAppFormatsLabel: 'Formatet e komikeve',
    defaultAppLoading: 'Po kontrollohet aplikacioni i parazgjedhur…',
    defaultAppLoadFailed: 'Aplikacioni i parazgjedhur nuk mund të kontrollohet.',
    defaultAppIsDefault: 'Aplikacioni i parazgjedhur',
    defaultAppOther: (app) => `Aktualisht: ${app}`,
    defaultAppNotDefault: 'I pacaktuar',
    defaultAppUnknown: 'I panjohur',
    defaultAppAllSet:
      'Comic Commander është aplikacioni i parazgjedhur për të gjitha formatet e komikeve.',
    defaultAppApplyAll: 'Cakto për të gjitha formatet e komikeve',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Cakto për # format të zgjedhur',
        other: 'Cakto për # formate të zgjedhura',
      }),
    defaultAppOpenSettings: 'Cakto te Cilësimet e Windows…',
    defaultAppSelectAll: 'Zgjidh të gjitha',
    defaultAppRefresh: 'Kontrollo përsëri',
    defaultAppApplied:
      'Comic Commander është tani aplikacioni i parazgjedhur për formatet e zgjedhura.',
    defaultAppOpenedSettings:
      'U regjistrua. Konfirmoni formatet e komikeve te Cilësimet e Windows – gjendja përditësohet kur të ktheheni.',
    defaultAppCancelled: 'U anulua – aplikacioni i parazgjedhur nuk ndryshoi.',
    defaultAppPartial: (failed) => `Disa formate nuk mund të ndryshoheshin (${failed}).`,
    defaultAppFailed: (reason) => `Aplikacioni i parazgjedhur nuk mund të caktohet: ${reason}`,
    fileIntro:
      'Të gjitha cilësimet në një skedar – për t’i ruajtur ose për t’i marrë në një kompjuter tjetër. Kategoritë dhe vendet ku keni mbetur me leximin nuk përfshihen.',
    fileIntroWeb:
      'Të gjitha cilësimet në një skedar. Në shfletues gjuha, ngjyrat dhe lexuesi i përkasin kësaj pajisjeje, kurse kufijtë e memories së përkohshme i përkasin serverit.',
    export: 'Eksporto…',
    import: 'Importo…',
    exported: (name) => `U ruajt si ${name}.`,
    imported: (count) =>
      pick(count, { one: 'U importua # cilësim.', other: 'U importuan # cilësime.' }),
    importReplaces: 'Importi zëvendëson cilësimet e tanishme.',
    chooseFile: 'Skedari i cilësimeve',
    warning: {
      broken: (file) =>
        `Skedari i cilësimeve ishte i dëmtuar dhe u la mënjanë${file ? ` (${file})` : ''}. Përdoren vlerat e parazgjedhura.`,
      unreadable: 'Cilësimet nuk mund të lexohen. Ndryshimet nuk ruhen.',
      newer_version: 'Cilësimet janë shkruar nga një version më i ri. Ndryshimet nuk ruhen.',
      invalid_value: (key) => `Një vlerë e pavlefshme u hoq (${key}).`,
      unknown_dropped: 'Një cilësim i panjohur u hoq.',
      not_imported:
        '“Ruaj kopertinat e reja pranë librave” nuk merret kurrë nga një skedar – aktivizojeni këtu nëse e dëshironi.',
      other: 'Pati një problem me cilësimet.',
    },
    saveFailed: (reason) => `Cilësimet nuk mund të ruhen: ${reason}`,
    dismiss: 'Në rregull',
  },
  category: {
    menuLabel: 'Kategoria',
    noCategory: 'Asnjë kategori',
    manage: 'Menaxho kategoritë…',
    importOld: 'Importo konfigurimin e vjetër…',
    rescan: 'Skano përsëri',
    cancel: 'Anulo',
    listLabel: 'Komiket',
    books,
    updated: (ms, now) => `përditësuar ${ago(ms, now)}`,
    refreshing: 'po përditësohet…',
    stopInfo: 'Ndalo leximin e ComicInfo (vazhdon me skanimin tjetër)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Nga librat po lexohen seria, numri dhe autorët (ComicInfo.xml) – ' +
      (left === null ? 'koha e mbetur nuk dihet ende' : `koha e mbetur: ${left}`),
    scanning: (count, dirs) => `Po skanohet… ${books(count)} në ${folders(dirs)}`,
    cancelled: (count) => `Skanimi u anulua – deri tani: ${books(count)}`,
    unreachable: (ms) => `Dosja nuk është e arritshme – shfaqet gjendja e datës ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# dosje e lidhur u kapërcye',
        other: '# dosje të lidhura u kapërcyen',
      }),
    unreadableDirs: (count) =>
      pick(count, { one: '# dosje nuk lexohet', other: '# dosje nuk lexohen' }),
    truncated: 'Tepër libra – lista ndalet te 500 000.',
    noBooks: (exts) => `Në këtë dosje nuk ka libra të llojit ${exts.join(' ')}.`,
    firstStartTitle: 'Ende asnjë kategori',
    firstStartText:
      'Një kategori është një dosje me komike; skanohet bashkë me të gjitha nëndosjet. Mund të shtoni disa.',
    createCategory: 'Krijo kategori…',
    useComics: (dir) => `Përdor ${dir}`,
    editCategory: 'Ndrysho kategorinë…',
    configBroken: 'Skedari i kategorive ishte i dëmtuar dhe u la mënjanë.',
    serverRestarted: 'Serveri u rinis – kopertinat dhe faqet që shihni këtu janë të vjetruara.',
    reload: 'Ringarko',
    settingsProblem: 'Ka një problem me cilësimet.',
    openSettings: 'Hap cilësimet…',
  },
  grid: {
    gridLabel: 'Komiket',
    filter: 'Filtri',
    filterPlaceholder: 'Filtri  (+patjetër  -jo  "fjalë me radhë")',
    filterHint:
      'Fjalë: të paktën njëra prej tyre. +fjala duhet të gjendet, -fjala jo. "fjalë me radhë" (ose \'…\'): saktësisht njëra pas tjetrës.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Pastro filtrin',
    thumbSize: 'Madhësia e kopertinave',
    sort: 'Renditja',
    sortModes: {
      path: 'Dosja dhe emri',
      name: 'Emri i skedarit',
      series: 'Seria dhe numri',
      date: 'Më të rejat në fillim',
      size: 'Më të mëdhatë në fillim',
    },
    views: { flat: 'Të gjithë librat', series: 'Seritë', folders: 'Dosjet' },
    viewLabel: 'Pamja',
    looks: { grid: 'Rrjetë', shelf: 'Raft' },
    lookLabel: 'Paraqitja',
    topOf: { flat: '', series: 'Të gjitha seritë', folders: 'Të gjitha dosjet' },
    levelNav: 'Niveli',
    groupLabel: (kind, name, count, total, read) =>
      `${kind === 'series' ? 'Seria' : 'Dosja'} ${name}, ${
        count === total ? '' : `${n(count)} nga `
      }${
        kind === 'series' ? pick(total, { one: '# vëllim', other: '# vëllime' }) : books(total)
      }${read ? `, lexuar: ${n(read)}` : ''}`,
    groupMenu: (name) => `Veprimet për ${name}`,
    openGroup: 'Hap',
    readGroup: 'Lexo të parin e palexuar',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'emri', folder: 'dosja' },
    toTop: 'Në krye',
    toBottom: 'Në fund',
    noMatch: 'Asnjë libër nuk i përgjigjet filtrit.',
    focused: (name, pos, count) => `${name}, ${n(pos)} nga ${n(count)}`,
    bookMenu: (name) => `Veprimet për ${name}`,
    read: 'Lexo',
    openExternal: 'Hap me aplikacionin e parazgjedhur',
    download: 'Shkarko',
    reveal: REVEAL,
    filterSeries: 'Filtro sipas serisë',
    openFolder: 'Hap dosjen',
    copyPath: 'Kopjo shtegun',
    copied: 'Shtegu u kopjua.',
    notCopied: 'Shtegu nuk mund të kopjohet – shfletuesi e lejon këtë vetëm me HTTPS.',
  },
  reader: {
    back: 'Kthehu te kopertinat',
    backKey: 'Esc',
    page: (page, count) => `Faqja ${page} nga ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Shko te faqja',
    loading: 'Po hapet libri…',
    unpacking: 'Po shpaketohet…',
    modeSingle: 'Një faqe (S)',
    modeContinuous: 'Pa ndërprerje (S)',
    zoom: 'Zmadhimi',
    zoomMode: 'Mënyra e zmadhimit',
    fitWidth: 'Përshtat gjerësinë',
    fitHeight: 'Përshtat lartësinë',
    fitPage: 'Përshtat faqen',
    fullSize: 'Madhësia e plotë',
    fullSizeIcon: '1:1',
    custom: 'Zmadhim i personalizuar',
    zoomSlider: 'Shfaq rrëshqitësin e zmadhimit',
    percent: (p) => `${p}%`,
    rotateLeft: 'Rrotullo majtas',
    rotateRight: 'Rrotullo djathtas',
    toolbarPinned: 'Shfaq gjithmonë shiritin e veglave',
    zoomIs: (label) => `Zmadhimi: ${label}`,
    rotated: (deg) => `Rrotulluar me ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Nga e djathta në të majtë (M)',
    mangaFromInfo: 'Nga e djathta në të majtë – kështu thotë libri (ComicInfo) (M)',
    fullscreen: 'Ekrani i plotë (F11)',
    nextBook: 'Libri tjetër (])',
    prevBook: 'Libri i mëparshëm ([)',
    pageFailed: 'Kjo faqe nuk mund të shfaqet.',
    retry: 'Provo përsëri',
    bookFailed: 'Ky libër nuk mund të lexohet.',
    openExternal: 'Hap me aplikacionin e parazgjedhur',
    download: 'Shkarko',
    readerLabel: (name) => `Lexuesi: ${name}`,
    firstOfList: 'Ky është libri i parë i listës.',
    lastOfList: 'Ky është libri i fundit i listës.',
  },
  menus: {
    menuBar: 'Menyja',
    file: 'Skedari',
    view: 'Pamja',
    category: 'Kategoria',
    read: 'Leximi',
    help: 'Ndihma',
    order: 'Renditja',
    zoom: 'Zmadhimi',
    paletteTitle: 'Paleta e komandave',
    palettePlaceholder: 'Shkruani një komandë…',
    paletteEmpty: 'Asnjë komandë nuk përputhet.',
    aboutTitle: 'Rreth Comic Commander',
    aboutText:
      'Një shfletues komikesh për CBZ, CBR, CB7, CBT dhe PDF – kopertinat në rrjetë, me lexues të integruar.',
    version: 'Versioni',
    platform: 'Platforma',
    license: 'Licenca',
    licenseText: 'MIT',
    components: 'Përbërësit',
    componentsText:
      'Përbërësit me kod të hapur dhe licencat e tyre: THIRD-PARTY-NOTICES.txt (vjen bashkë me aplikacionin)',
    source: 'Kodi burimor',
    close: 'Mbyll',
  },
  categories: {
    manageTitle: 'Menaxhimi i kategorive',
    listLabel: 'Kategoritë',
    untitled: '(kategori e re)',
    add: 'Shto',
    remove: 'Hiq',
    moveUp: 'Lëviz lart',
    moveDown: 'Lëviz poshtë',
    importOld: 'Importo konfigurimin e vjetër…',
    title: 'Titulli',
    titlePlaceholder: 'Emri i dosjes, nëse lihet bosh',
    folder: 'Dosja',
    folderPlaceholder: '/shtegu/te/komiket ose ~/Comics',
    folderPlaceholderWeb: 'Një dosje në server, p.sh. /comics',
    choose: 'Zgjidh…',
    extensions: 'Llojet e skedarëve',
    icon: 'Ikona',
    sizes: 'Madhësitë e miniaturave',
    width: 'Gjerësia',
    height: 'Lartësia',
    suffix: 'Prapashtesa e skedarit',
    suffixHint:
      'Prapashtesa e miniaturave të vjetra pranë librave, p.sh. “_xl” për “Vëllimi_xl.jpg”.',
    defaultSize: 'E parazgjedhur',
    addSize: 'Shto madhësi',
    removeSize: 'Hiq madhësinë',
    initialFilter: 'Filtri fillestar',
    initialFilterHint: 'Përdoret kur kategoria hapet për herë të parë.',
    empty:
      'Ende asnjë kategori. Shtoni një ose importoni konfigurimin e Comic Commander të vjetër.',
    save: 'Ruaj',
    cancel: 'Anulo',
    discardQuestion: 'Të hidhen poshtë ndryshimet?',
    discard: 'Mos i ruaj',
    keepEditing: 'Vazhdo ndryshimet',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Zgjidhni një dosje.';
        case 'no_extension':
          return 'Zgjidhni të paktën një lloj skedari.';
        case 'no_size':
          return 'Duhet të paktën një madhësi miniaturash.';
        case 'too_many_sizes':
          return 'Më së shumti pesë madhësi miniaturash.';
        case 'size_out_of_range':
          return 'Madhësitë duhet të jenë numra të plotë nga 32 deri në 2000 px.';
        case 'bad_suffix':
          return 'Prapashtesa nuk mund të përmbajë / \\ : dhe ka më së shumti 20 shenja.';
      }
    },
    importTitle: 'Importimi i konfigurimit të vjetër',
    importIntro: (file) => `Kategoritë e gjetura në ${file}:`,
    importNone: 'Skedari nuk përmban asnjë kategori të përdorshme.',
    importColTitle: 'Titulli',
    importColFolder: 'Dosja',
    importColTypes: 'Llojet e skedarëve',
    importColSizes: 'Madhësitë',
    importColNotes: 'Shënime',
    importSkipped: 'Nuk u importuan:',
    importAdd: 'Shto të zgjedhurat',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Dosja nuk u gjet (gjithsesi u importua).';
        case 'unsupported_extension':
          return `Lloji i skedarit ${note.detail ?? ''} nuk mbështetet.`;
        case 'duplicate':
          return 'Ekziston tashmë.';
        case 'invalid_dims':
          return `Madhësia ${note.detail ?? ''} është jashtë kufijve 32–2000 px.`;
        case 'invalid_dir':
          return 'Shtegu i dosjes nuk është absolut.';
        case 'no_extension':
          return 'Asnjë lloj skedari i mbështetur.';
        case 'too_many':
          return 'U arrit kufiri prej 50 kategorish.';
      }
    },
  },
  folders: {
    label: 'Dosjet në server',
    roots: 'Biblioteka',
    listLabel: (path) => `Dosjet në ${path}`,
    up: 'Një dosje më lart',
    open: 'Hap',
    use: 'Përdor këtë dosje',
    close: 'Mbyll',
    loading: 'Po ngarkohet…',
    empty: 'Këtu nuk ka dosje.',
    truncated: 'Shfaqen vetëm 2000 dosjet e para.',
  },
  jobs: {
    thumbsTitle: 'Krijimi i miniaturave',
    thumbsIntro:
      'Krijon kopertinat që mungojnë në të gjitha madhësitë, që rrjeta të lëvizë pa pritje. Aplikacioni mbetet i përdorshëm dhe këtë dritare mund ta mbyllni.',
    scope: 'Kategoritë',
    allCategories: 'Të gjitha kategoritë',
    start: 'Fillo',
    pause: 'Pauzë',
    resume: 'Vazhdo',
    cancel: 'Anulo',
    close: 'Mbyll',
    again: 'Fillo përsëri',
    counting: (found, existing) => `Po numërohen… mungojnë: ${n(found)}, gati: ${n(existing)}`,
    progressLabel: 'Ecuria',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Të krijuara',
    skipped: 'Pa imazh',
    errors: 'Gabime',
    elapsed: 'Kaluan',
    remaining: 'Mbeten',
    current: 'Tani',
    paused: 'Në pauzë',
    doneMessage: (generated) =>
      pick(generated, { one: 'U krijua # miniaturë.', other: 'U krijuan # miniatura.' }),
    cancelledMessage: (generated) => `U anulua – të krijuara deri tani: ${n(generated)}.`,
    nothingToDo: 'Të gjitha kopertinat janë gati.',
    errorListTitle: (count) => `Librat me gabime (${n(count)})`,
    toolbar: (percent) => `Miniaturat ${percent}%`,
    toolbarCounting: 'Miniaturat: po numërohen…',
    menuItem: 'Krijo miniaturat…',
  },
  filing: {
    title: {
      imports: 'Importimi i komikeve të reja',
      loose: 'Grupimi i komikeve të shpërndara',
      empty: 'Heqja e dosjeve bosh',
      regroup: 'Rigrupimi i komikeve',
    },
    intro: {
      imports: 'Shikon librat në dosjen e importit dhe propozon një vend për secilin.',
      loose:
        'Kërkon libra që ndodhen jashtë dosjeve të bibliotekës, ose çdo vëllim në dosjen e vet (“Godzilla 01”, “Godzilla 02”), dhe propozon një dosje.',
      empty: 'Kërkon dosje ku nuk ka asnjë skedar.',
      regroup:
        'I vendos dosjet e serive në një organizim tjetër. Zhvendosen dosje të tëra, me gjithçka brenda; emrat e tyre mbeten.',
    },
    nothingChanges: 'Asgjë nuk ndryshon pa miratimin tuaj.',
    importFolder: (dir) => `Dosja e importit: ${dir}`,
    look: 'Kontrollo',
    lookAgain: 'Kontrollo përsëri',
    lookCancelled: 'U anulua – asgjë nuk ndryshoi.',
    keptPlan:
      'Ky plan u bë para se të ngarkohej faqja. Kontrolloni përsëri që të përfshihen edhe librat më të rinj.',
    step: {
      listing: 'Po renditen librat…',
      reading: 'Po lexohen librat e rinj…',
      comparing: 'Po krahasohen me bibliotekën…',
      planning: 'Po zgjidhen dosjet…',
      folders: 'Po kërkohen dosje bosh…',
      filing: 'Po zhvendosen…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} nga ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Ecuria',
    paused: 'Në pauzë',
    pause: 'Pauzë',
    resume: 'Vazhdo',
    cancel: 'Anulo',
    close: 'Mbyll',
    nothing: {
      imports: 'Në dosjen e importit nuk ka libra.',
      loose: 'Të gjithë librat janë në dosjet e bibliotekës.',
      empty: 'Nuk ka dosje bosh.',
      regroup: 'Të gjitha dosjet e serive janë tashmë në këtë organizim.',
    },
    layoutLabel: 'Dosjet e reja',
    layout: {
      auto: 'Si në bibliotekë',
      letters2: 'a/ab/Seria',
      letters1: 'a/Seria',
      series: 'Seria',
      flat: 'Pa dosje',
    },
    proposed: (shape) =>
      `Biblioteka nuk ka dosje nga të cilat të kuptohet një organizim. Propozimi: ${shape} – më lart mund të zgjidhni një tjetër.`,
    order: (branches) => `Organizimi i njohur: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Kopjet e reja të librave që i keni',
    discard: {
      delete: 'Fshi përgjithmonë',
      move: 'Zhvendos në dosjen e dublikatave',
    },
    why: {
      new: 'Të rinj',
      copy: 'Tashmë në bibliotekë',
      better: 'Më të mirë se ata në bibliotekë',
      askCopy: 'Ndoshta tashmë në bibliotekë',
      askBranch: 'Ku e kanë vendin?',
      taken: 'Atje ka një skedar tjetër me këtë emër',
      noSeries: 'Emri nuk tregon asnjë seri',
      unreadable: 'Nuk mund të lexohen',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zënë vendin e librit të vjetër, i cili kalon në dosjen e dublikatave.',
      askCopy: 'Nuk ndodh asgjë me ta derisa të zgjidhni diçka.',
      askBranch: 'Nuk ndodh asgjë me ta derisa të zgjidhni diçka.',
      taken: 'Mbeten aty ku janë.',
      noSeries: 'Vendosini në një dosje me emrin e serisë dhe kontrolloni përsëri.',
      unreadable: 'Mbeten aty ku janë.',
    },
    needsDuplicates:
      'Vetëm një server me dosje dublikatash (CC_DUPLICATES_MOVE_DIR) mund të zëvendësojë një libër.',
    allTo: 'Të gjithë këta',
    pages,
    sameAs: (path) => `njësoj si ${path}`,
    maybeSameAs: (path) => `ngjan me ${path}`,
    whatWith: (name) => `Çfarë ndodh me ${name}`,
    stay: 'Lëre aty ku është',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (dosje e re)' : ''}`,
    discardIt: { delete: 'Fshi', move: 'Te dublikatat' },
    replaceIt: 'Zëvendëso të vjetrin',
    showMore: (count) => `Shfaq edhe ${n(count)}`,
    more: (count) => `Edhe ${n(count)} të tjerë vijnë me kontrollin e ardhshëm.`,
    unseen: (count) =>
      `${pick(count, {
        one: 'Kopertina e # libri në bibliotekë nuk njihet',
        other: 'Kopertinat e # librave në bibliotekë nuk njihen',
      })}: një kopje e tyre dallohet vetëm nga emri. Ndihmon “Krijo miniaturat”.`,
    mountPoints:
      'Bosh duket edhe vendi i një disku që për momentin nuk është i lidhur: shikoni nëse ka ndonjë të tillë në listë.',
    folderCount: (count) => `Bosh, bashkë me dosjet bosh brenda tyre: ${folders(count)}`,
    emptyToo: 'Hiqen edhe dosjet bosh.',
    intoSeries: 'Në dosjen e serisë së tyre',
    merges: 'Dosje të së njëjtës seri',
    mergesHint:
      'Librat e tyre shkojnë në një dosje; një libër, emri i skedarit të të cilit është i zënë atje, mbetet në vend.',
    nearly: 'Ndoshta e njëjta seri',
    seriesHint:
      'Zgjidhni librat e një serie dhe shkruani emrin e saj: shkojnë në dosjen e saj – atë që ekziston ose një të re.',
    seriesName: 'Emri i serisë',
    giveSeries: 'Cakto',
    clearSeries: 'Hiq caktimin',
    filterBooks: 'Filtro librat',
    lastBooks: (count, when) => `Herën e fundit: ${books(count)}, ${when}.`,
    undoingBooks: 'Librat kthehen atje ku ishin para zhvendosjes së fundit.',
    regroupHint: (command: string) =>
      `Librat e së njëjtës seri nuk bashkohen këtu. Këtë e bën “${command}”.`,
    areaLabel: 'Pjesa e bibliotekës',
    wholeCategory: 'E gjithë kategoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Organizimi i ri',
    chooseShape: 'Zgjidhni',
    askShape:
      'Zgjidhni organizimin e ri: para se të zhvendoset diçka, do të shihni listën e dosjeve.',
    lastRun: (count, area, shape, when) =>
      `Herën e fundit: ${folders(count)}${area ? ` nga ${area}` : ''} në ${shape}, më ${when}.`,
    undo: 'Zhbëj…',
    undoing: 'Dosjet kthehen atje ku ishin para zhvendosjes së fundit.',
    notBack: 'Mos i kthe',
    nothingBack: 'Nga zhvendosja e fundit nuk mund të kthehet asgjë.',
    filterFolders: 'Filtro dosjet',
    allFolders: 'Të gjitha',
    moveFolder: (from, to) => `Zhvendos ${from} në ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – atje ka tashmë diçka, prandaj dosja mbetet`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nuk është zgjedhur asnjë dosje.'
        : `Për t’u zhvendosur: ${folders(count)} me ${books(bookCount)}`,
    regroupStays: 'Mbetet siç është',
    there: (count) =>
      pick(count, {
        one: '# dosje është tashmë në vendin e duhur',
        other: '# dosje janë tashmë në vendin e duhur',
      }),
    loose: (count) => pick(count, { one: '# libër i shpërndarë', other: '# libra të shpërndarë' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# dosje tjetër', other: '# dosje të tjera' })} me ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'U zhvendos # dosje serie.',
        other: 'U zhvendosën # dosje serish.',
      }),
    emptyGone: (count) => `Dosje bosh të hequra: ${n(count)}.`,
    skippedFolders: (count) => `Mbetën aty ku ishin: ${folders(count)}`,
    unknownFolder: 'Një dosje',
    folderBecause: {
      already_exists: 'Atje ka tashmë diçka me këtë emër.',
      not_found: 'Dosja nuk është më.',
      plan_expired: 'Dosja ka ndryshuar që nga kontrolli.',
      other_drive:
        'Do të kalonte në një disk tjetër – dosjet vetëm zhvendosen, nuk kopjohen kurrë.',
      move_failed: 'Dosja nuk mund të zhvendoset.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} për t’u sistemuar${
              newFolders
                ? ` (${pick(newFolders, { one: '# dosje e re', other: '# dosje të reja' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} për t’u zëvendësuar` : '',
        stay ? pick(stay, { one: '# libër mbetet ku është', other: '# libra mbeten ku janë' }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# kopje e re fshihet përgjithmonë nga dosja e importit.',
        other: '# kopje të reja fshihen përgjithmonë nga dosja e importit.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# kopje e re kalon në dosjen e dublikatave.',
        other: '# kopje të reja kalojnë në dosjen e dublikatave.',
      }),
    apply: {
      books: 'Zbato',
      regroup: 'Zhvendos dosjet',
      back: 'Ktheji dosjet',
      folders: (count) => `Hiq ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: 'U sistemua # libër', other: 'U sistemuan # libra' }),
        replaced ? `të zëvendësuar: ${n(replaced)}` : '',
        discarded ? `të hequra: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `U hoqën: ${folders(count)}.`,
    foldersLeft: (count) => `Nuk janë më bosh, prandaj mbeten: ${folders(count)}.`,
    stopped: 'U anulua – pjesa tjetër nuk u prek.',
    coversLeft: (count) =>
      pick(count, {
        one: '# imazh kopertine nuk mund të zhvendosej.',
        other: '# imazhe kopertinash nuk mund të zhvendoseshin.',
      }),
    skipped: (count) => `Mbetën aty ku ishin: ${books(count)}`,
    unknownBook: 'Një libër',
    skippedBecause: {
      already_exists: 'Atje ka tashmë një skedar me këtë emër.',
      duplicate_changed: 'Skedari ka ndryshuar që nga kontrolli ose nuk është kopje.',
      other_drive: 'Është në një disk tjetër – skedarët vetëm zhvendosen, nuk kopjohen kurrë.',
    },
    toolbar: (percent) => (percent === null ? 'Sistemimi…' : `Sistemimi ${percent}%`),
  },
  duplicates: {
    find: 'Gjej dublikatat…',
    findTitle: 'Gjetja e dublikatave',
    intro: (category) =>
      `Kërkon te “${category}” librat që i keni dy herë: i njëjti skedar, i njëjti vëllim në një skanim, skedar ose format tjetër, ose i njëjti emër.`,
    noCategory: 'Hapni më parë një kategori me libra.',
    stages: 'Çfarë kërkohet',
    stageIdentical: 'Skedarë identikë (gjithmonë)',
    stageSimilar: 'Të njëjtat faqe të para në një skedar ose format tjetër',
    stageScan:
      'I njëjti vëllim në një skanim tjetër – krahason të gjitha faqet e çifteve të mundshme',
    stageName: 'I njëjti emër (Vëllimi 01 / Vëllimi 1) – një propozim që e konfirmoni ju',
    markSimilar:
      'Shëno menjëherë për heqje kopjet me të njëjtat faqe (përndryshe vetëm skedarët identikë – të tjerat i konfirmoni për çdo grup)',
    markScan:
      'Shëno edhe një skanim tjetër të të njëjtit vëllim kur përputhen të paktën 90% e faqeve (vetëm brenda së njëjtës dosje kryesore, kurrë atë me faqet më të mëdha; bardhezi ose një gjuhë tjetër mund të duken njësoj)',
    scope: 'Ku kërkohet',
    scopeAll: (count) => `Në gjithë kategorinë (${books(count)})`,
    scopePart: (name, count) => `Vetëm te “${name}” (${books(count)})`,
    threshold: 'Sa të ngjashme duhet të jenë faqet e para',
    thresholds: { strict: 'Shumë të ngjashme', normal: 'Normale', loose: 'Përafërsisht' },
    rulesTitle: 'Cila kopje mbetet',
    rulesHint: 'Nga lart poshtë: vendos rregulli i parë që i dallon kopjet.',
    rule: {
      complete: 'Nuk mungon asnjë faqe',
      noCopyName: 'Emër pa “copy”',
      nameStyle: 'Mënyra e parapëlqyer e shkrimit të emrit',
      format: 'Formati i parapëlqyer',
      resolution: 'Faqet më të mëdha (nga 15%)',
      noExtras: 'Pa faqe shtesë në fillim ose në fund',
      pages: 'Më shumë faqe',
      shortestPath: 'Shtegu më i shkurtër',
      largerFile: 'Skedari më i madh',
      newest: 'Më e reja',
      oldest: 'Më e vjetra',
      hasComicInfo: 'Me ComicInfo',
      sameBytes: 'I pari nga skedarët identikë',
      preferred: 'Ajo në bibliotekë',
    },
    nameStyle: 'Mënyra e shkrimit të emrave',
    nameStyles: {
      underscores: 'Me nënviza (Asterix_01)',
      spaces: 'Me hapësira (Asterix 01)',
    },
    ruleUp: (name) => `Lëviz lart “${name}”`,
    ruleDown: (name) => `Lëviz poshtë “${name}”`,
    formatOrder: 'Formatet, i parapëlqyeri në fillim',
    formatUp: (name) => `Jepi më shumë përparësi ${name}`,
    start: 'Kërko',
    again: 'Kërko përsëri',
    pause: 'Pauzë',
    resume: 'Vazhdo',
    cancel: 'Anulo',
    close: 'Mbyll',
    show: (count) => `Shfaq ${groups(count)}`,
    phase: {
      listing: 'Po renditen librat…',
      hashing: 'Po krahasohen skedarët…',
      fingerprinting: 'Po krahasohen faqet e para…',
      scanning: 'Po krahasohen të gjitha faqet e çifteve të mundshme…',
      grouping: 'Po rregullohet rezultati…',
    },
    starting: 'Po fillon…',
    progressLabel: 'Ecuria',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Në pauzë',
    none: 'Nuk u gjetën dublikata.',
    found: (g, b) =>
      `${pick(g, { one: 'U gjet # grup', other: 'U gjetën # grupe' })} me ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [`pa u kontrolluar për të njëjtën përmbajtje: ${books(left.hashing)}`]
          : []),
        ...(left.fingerprinting > 0 ? [`pa u hapur: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['skanimet e tjera nuk u kërkuan'] : []),
        ...(left.scanning ? [`pa u krahasuar faqe për faqe: ${books(left.scanning)}`] : []),
      ];
      return `Kërkimi u anulua – rezultati nuk është i plotë${parts.length ? ` (${parts.join('; ')})` : ''}. Një kërkim i ri vazhdon që aty.`;
    },
    duration: (time) => `Kohëzgjatja ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} nga ${n(of)} · Kohëzgjatja ${time}${left === null ? '' : ` · deri në fund të fazës ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'më pak se një minutë';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `rreth ${m} min` : m === 0 ? `rreth ${h} orë` : `rreth ${h} orë ${m} min`;
    },
    truncatedNote: 'Më shumë se 200 000 libra – pjesa tjetër nuk u shikua.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# libër nuk mund të krahasohej',
        other: '# libra nuk mund të krahasoheshin',
      })} sipas faqeve (faqe titulli me një ngjyrë).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# libër nuk mund të krahasohej',
        other: '# libra nuk mund të krahasoheshin',
      })} faqe për faqe (më pak se 5 faqe, tepër i madh ose i dëmtuar).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# libër nuk mund të lexohej.',
        other: '# libra nuk mund të lexoheshin.',
      }),
    cachePartly:
      'Kërkimi nuk mundi të mbante mend gjithçka që lexoi – i ardhshmi do t’i lexojë sërish disa libra.',
    cacheNone: 'Kërkimi nuk mundi të ruante atë që lexoi – i ardhshmi nis nga e para.',
    toolbarDone: (g) => `Dublikatat: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dublikatat…'
        : `Dublikatat ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dublikatat · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} për t’u hequr nga ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `për ${n(count)} vendosni ju`,
    groupPlan: (remove, open) =>
      `1 mbetet, ${n(remove)} për t’u hequr${open ? `, për ${n(open)} vendosni ju` : ''}`,
    undecided: (count) => `${n(count)} pa vendosur`,
    groupsLabel: 'Grupet',
    copiesLabel: (pos, count, kind) => `Grupi ${n(pos)} nga ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'i vendosur',
    groupUndecided: 'pa vendosur',
    groupNothing: 'asgjë për t’u hequr',
    groupShown: 'vetëm për dijeni',
    onlyShown: (count) => `${n(count)} vetëm për dijeni`,
    kind: {
      identical: 'identikë',
      scan: 'i njëjti vëllim',
      similar: 'të njëjtat faqe të para',
      contained: 'njëri brenda tjetrit',
      partial: 'pjesërisht të njëjtë',
      name: 'i njëjti emër',
    },
    state: {
      keep: 'Mbetet',
      remove: 'Do të hiqet',
      suggested: 'Kopje? – vendosni ju',
      same: 'I njëjti skedar (emër tjetër)',
      open: 'Pa vendosur',
      shown: 'Jo kopje – vetëm për dijeni',
    },
    reason: (rule) => `arsyeja: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'e zgjodhët ju',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `përbrenda është ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} për faqe`,
    brokenPages: (count) => pick(count, { one: '# faqe nuk lexohet', other: '# faqe nuk lexohen' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% e faqeve janë edhe te ${name === null ? 'kopja që mbetet' : `“${name}”`}`,
    containedIn: (name) => `përfshihet te “${name}”`,
    contains: (name) => `përfshin “${name}”`,
    samePages: 'të gjitha faqet janë njësoj',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} vetëm këtu, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: 'këtu mungon # faqe', other: 'këtu mungojnë # faqe' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# faqe ndryshon', other: '# faqe ndryshojnë' })} ${AT[at]}`
            : `${pages(mine)} këtu, ${n(theirs)} atje, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'dhe # ndryshim tjetër', other: 'dhe # ndryshime të tjera' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'baza e krahasimit' : `ndryshon me ${d} nga 64`),
    links: (count) =>
      pick(count, { one: '# emër për këtë skedar', other: '# emra për këtë skedar' }),
    keepThis: 'Mbaje këtë',
    mark: 'Hiq',
    unmark: 'Mos e hiq',
    read: 'Lexo',
    applyRules: 'Zbato rregullat',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Pastro…' : `Pastro ${copies(count)} nga ${groups(from)} (${bytes(size)})…`,
    more: 'Më shumë…',
    less: 'Më pak',
    advanced: 'Të përparuara: çfarë kërkohet dhe cila kopje mbetet',
    script: 'Eksporto skript…',
    rules: 'Rregullat…',
    help: 'Enter mban një kopje, tasti i hapësirës e shënon, Delete pastron kopjet e shënuara.',
    webNote:
      'Enter mban një kopje, tasti i hapësirës e shënon. Ky server nuk ka dosje për dublikatat: eksportoni një skript dhe ekzekutojeni vetë, ose caktojini një dosje (udhëzuesi i serverit, “Cleaning up duplicates”).',
    empty: 'Nuk ka më dublikata.',
    dedupeTitle: {
      trash: 'Pastrimi i dublikatave',
      move: 'Zhvendosja në dosjen e dublikatave',
    },
    wayLegend: 'Ku',
    wayTrash: 'Në kosh',
    wayMove: 'Në dosjen e dublikatave',
    wayFolder: (path) => `Dosja: ${path}`,
    wayNoFolder: 'Ende nuk është zgjedhur asnjë dosje.',
    wayFolderHint:
      'Një dosje bosh në të njëjtin disk. Shtegu brenda kategorisë ruhet, skanimet e kapërcejnë këtë dosje dhe e zbrazni vetë.',
    chooseFolder: 'Zgjidh dosjen…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# libër nuk përfshihet',
        other: '# libra nuk përfshihen',
      })}: serveri zhvendos vetëm kopje me të njëjtët bajte ose me të gjitha faqet njësoj.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# imazh kopertine pranë tyre nuk mund të zhvendosej.',
        other: '# imazhe kopertinash pranë tyre nuk mund të zhvendoseshin.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} nga ${groups(g)} ${pick(count, { one: 'kalon', other: 'kalojnë' })} ${TO[way]} (${bytes(size)}), bashkë me imazhet e kopertinave pranë tyre. Secili kontrollohet edhe një herë pak para kësaj – një skedar që ka ndryshuar që nga kërkimi mbetet.`,
    dedupeKeep: 'mbetet',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grup pa vendim mbetet siç është.',
        other: '# grupe pa vendim mbeten siç janë.',
      }),
    dedupePartial:
      'Kërkimi u anulua: midis librave që nuk u shikuan mund të ketë një kopje më të mirë.',
    dedupeConfirm: (count, way) => `Zhvendos ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Asgjë nuk u zhvendos ${TO[way]}.`
        : `${pick(count, { one: 'U zhvendos # libër', other: 'U zhvendosën # libra' })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'U anulua – pjesa tjetër mbetet aty ku është.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# libër mbeti aty ku është:',
        other: '# libra mbetën aty ku janë:',
      }),
    scriptTitle: 'Eksportimi i skriptit të pastrimit',
    scriptIntro: (count, size) =>
      `Një skript shell për ${copies(count)} (${bytes(size)}), që e lexoni dhe e ekzekutoni vetë atje ku ndodhet biblioteka – Comic Commander nuk e ekzekuton kurrë. Çdo hap i kontrollon përsëri skedarët.`,
    scriptAction: 'Çfarë bën skripti',
    scriptMove: 'I zhvendos kopjet në një dosje',
    scriptDelete: 'I fshin kopjet përgjithmonë',
    scriptTarget: 'Dosja për kopjet',
    scriptTargetHint:
      'Bosh ose e përdorur më parë për këtë, me shtegun që vlen atje ku ekzekutohet skripti.',
    scriptReplace: 'Zëvendëso fillimin e shtigjeve',
    scriptReplaceHint:
      'Kur biblioteka quhet ndryshe atje ku ekzekutohet skripti – në kontejner /comics, në host /mnt/user/Comics.',
    scriptFrom: 'Fillimi këtu',
    scriptTo: 'Fillimi atje',
    scriptPreview: 'Hapat e parë',
    scriptPreviewing: 'Po krijohet pamja paraprake…',
    scriptMaking: 'Po krijohet skripti…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# shteg fillon ndryshe dhe mbetet siç është.',
        other: '# shtigje fillojnë ndryshe dhe mbeten siç janë.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, { one: '# kopje u la jashtë', other: '# kopje u lanë jashtë' })}: emrat me shenja kontrolli nuk mund të jenë në një skript.`,
    scriptSave: 'Ruaj…',
    scriptDownload: 'Shkarko',
    scriptStore: 'Ruaj në server',
    scriptCopy: 'Kopjo',
    scriptSaved: (name) => `U ruajt: ${name}. Ekzekutojeni me: sh <skedari>`,
    scriptStored: (path) =>
      `U ruajt: ${path} – ky është shtegu në kontejner; në host shikoni në dosjen e lidhur me /config. Ekzekutojeni atje me: sh <skedari>`,
    scriptCopied: 'U kopjua.',
    scriptNotCopied: 'Kopjimi nuk funksionoi – përdorni skedarin.',
  },
};

export default texts;
