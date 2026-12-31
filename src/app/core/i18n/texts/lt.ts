import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('lt');

const books = (count: number) =>
  pick(count, { one: '# knyga', few: '# knygos', many: '# knygos', other: '# knygų' });
/** „su 3 knygomis“. */
const withBooks = (count: number) =>
  pick(count, { one: '# knyga', few: '# knygomis', many: '# knygos', other: '# knygų' });
const folders = (count: number) =>
  pick(count, { one: '# aplankas', few: '# aplankai', many: '# aplanko', other: '# aplankų' });
/** „perkelti 1 aplanką“. */
const foldersAcc = (count: number) =>
  pick(count, { one: '# aplanką', few: '# aplankus', many: '# aplanko', other: '# aplankų' });
const pages = (count: number) =>
  pick(count, { one: '# puslapis', few: '# puslapiai', many: '# puslapio', other: '# puslapių' });
const groups = (count: number) =>
  pick(count, { one: '# grupė', few: '# grupės', many: '# grupės', other: '# grupių' });
/** „iš 3 grupių“. */
const fromGroups = (count: number) =>
  pick(count, {
    one: 'iš # grupės',
    few: 'iš # grupių',
    many: 'iš # grupės',
    other: 'iš # grupių',
  });
const copies = (count: number) =>
  pick(count, { one: '# kopija', few: '# kopijos', many: '# kopijos', other: '# kopijų' });
/** „sutvarkyti 1 kopiją“. */
const copiesAcc = (count: number) =>
  pick(count, { one: '# kopiją', few: '# kopijas', many: '# kopijos', other: '# kopijų' });

const TO = { trash: 'į šiukšlinę', move: 'į dublikatų aplanką' };
const AT = { start: 'pradžioje', middle: 'viduryje', end: 'pabaigoje' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Rodyti programoje „Finder“';
    case 'explorer':
      return 'Rodyti failų naršyklėje';
    default:
      return 'Rodyti failų tvarkytuvėje';
  }
}

/** „ką tik“, „prieš 3 min.“, „prieš 2 val.“, else date and time. */
function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'ką tik';
  if (s < 3600) return `prieš ${Math.floor(s / 60)} min.`;
  if (s < 86400) return `prieš ${Math.floor(s / 3600)} val.`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `${i + 1} kategorija`]),
    ),
    'app.palette': 'Komandų paletė…',
    'app.manageCategories': 'Tvarkyti kategorijas…',
    'app.importConfig': 'Importuoti seną konfigūraciją…',
    'app.generateThumbs': 'Kurti miniatiūras…',
    'app.findDuplicates': 'Ieškoti dublikatų…',
    'app.showDuplicates': 'Rodyti dublikatus',
    'app.importBooks': 'Importuoti naujus komiksus…',
    'app.groupBooks': 'Grupuoti pavienius komiksus…',
    'app.regroupBooks': 'Pergrupuoti komiksus…',
    'app.removeEmptyFolders': 'Šalinti tuščius aplankus…',
    'app.settings': 'Nustatymai…',
    'app.defaultApp': 'Nustatyti numatytąja komiksų programa…',
    'app.about': 'Apie „Comic Commander“',
    'app.quit': 'Išeiti',
    'app.rescan': 'Nuskaityti kategoriją iš naujo',
    'app.focusMenu': 'Meniu juosta',
    'view.focusFilter': 'Filtras',
    'view.mode.flat': 'Rodinys: visos knygos',
    'view.mode.series': 'Rodinys: serijos',
    'view.mode.folders': 'Rodinys: aplankai',
    'view.look.grid': 'Išvaizda: tinklelis',
    'view.look.shelf': 'Išvaizda: lentyna',
    'view.look.toggle': 'Perjungti tinklelį / lentyną',
    'view.sizeUp': 'Didesni viršeliai',
    'view.sizeDown': 'Mažesni viršeliai',
    'view.sort.path': 'Tvarka: aplankas ir pavadinimas',
    'view.sort.name': 'Tvarka: failo pavadinimas',
    'view.sort.series': 'Tvarka: serija ir numeris',
    'view.sort.date': 'Tvarka: pirma naujausios',
    'view.sort.size': 'Tvarka: pirma didžiausios',
    'view.toTop': 'Į pradžią',
    'view.toBottom': 'Į pabaigą',
    'grid.left': 'Žymeklis kairėn',
    'grid.right': 'Žymeklis dešinėn',
    'grid.up': 'Žymeklis aukštyn',
    'grid.down': 'Žymeklis žemyn',
    'grid.pageUp': 'Puslapiu aukštyn',
    'grid.pageDown': 'Puslapiu žemyn',
    'grid.home': 'Pirma knyga',
    'grid.end': 'Paskutinė knyga',
    'grid.read': 'Skaityti',
    'grid.menu': 'Veiksmai su knyga…',
    'grid.escape': 'Išvalyti filtrą',
    'grid.levelUp': 'Vienu lygiu aukštyn',
    'book.openExternal': 'Atidaryti numatytąja programa',
    'book.download': 'Atsisiųsti',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtruoti seriją',
    'book.openFolder': 'Atidaryti aplanką',
    'book.copyPath': 'Kopijuoti kelią',
    'reader.next': 'Kitas puslapis',
    'reader.prev': 'Ankstesnis puslapis',
    'reader.right': 'Puslapis dešinėn',
    'reader.left': 'Puslapis kairėn',
    'reader.first': 'Pirmas puslapis',
    'reader.last': 'Paskutinis puslapis',
    'reader.rightEnd': 'Paskutinis puslapis dešinėn',
    'reader.leftEnd': 'Paskutinis puslapis kairėn',
    'reader.toggleMode': 'Vienas puslapis / ištisai',
    'reader.zoom.width': 'Pagal plotį',
    'reader.zoom.height': 'Pagal aukštį',
    'reader.zoom.page': 'Visas puslapis',
    'reader.zoom.full': 'Tikrasis dydis',
    'reader.zoom.next': 'Kitas mastelio režimas',
    'reader.zoom.prev': 'Ankstesnis mastelio režimas',
    'reader.zoomIn': 'Didinti',
    'reader.zoomOut': 'Mažinti',
    'reader.toggleZoomSlider': 'Rodyti mastelio slankiklį',
    'reader.rotateLeft': 'Pasukti kairėn',
    'reader.rotateRight': 'Pasukti dešinėn',
    'reader.toggleToolbar': 'Visada rodyti įrankių juostą',
    'reader.toggleRtl': 'Iš dešinės į kairę (manga)',
    'reader.fullscreen': 'Visas ekranas',
    'reader.nextBook': 'Kita knyga',
    'reader.prevBook': 'Ankstesnė knyga',
    'reader.close': 'Grįžti prie viršelių',
  },
  errors: {
    not_found: 'Aplankas neegzistuoja.',
    permission_denied: 'Prieiga uždrausta.',
    not_a_directory: 'Tai ne aplankas.',
    invalid_path: 'Įveskite absoliutų kelią (arba prasidedantį ženklu ~).',
    no_home_directory: 'Nepavyko nustatyti jūsų namų aplanko.',
    io: 'Nepavyko perskaityti aplanko.',
    invalid_categories: 'Nepavyko įrašyti kategorijų – patikrinkite įrašus.',
    invalid_legacy_config: 'Šis failas nėra senosios „Comic Commander“ konfigūracija.',
    unknown_category: 'Šios kategorijos nebėra.',
    archive_error: 'Knyga sugadinta arba jos formato perskaityti negalima.',
    archive_too_large: 'Knyga per didelė, kad ją būtų galima saugiai perskaityti.',
    archive_encrypted: 'Knyga užšifruota.',
    unsupported_format: 'Šis knygų formatas dar nepalaikomas.',
    unsupported_image: 'Vaizdo perskaityti negalima.',
    no_image: 'Knygoje nėra nė vieno vaizdo.',
    timeout: 'Knygos skaitymas užtruko per ilgai.',
    busy: 'Šiuo metu per daug darbo – bandykite dar kartą.',
    unknown_book: 'Knygos sąraše nebėra – nuskaitykite kategoriją iš naujo.',
    program_not_found: 'Nepavyko paleisti failų tvarkytuvės.',
    job_running: 'Ši užduotis jau vykdoma.',
    invalid_menu: 'Nepavyko sudaryti meniu.',
    outside_library: 'Aplankas turi būti serverio bibliotekoje.',
    invalid_settings: 'Šis failas nėra eksportuoti „Comic Commander“ nustatymai.',
    duplicate_changed:
      'Failas po paieškos pasikeitė arba vis dėlto nėra tiksli kopija – jis paliktas savo vietoje.',
    trash_failed: 'Nepavyko perkelti failo į šiukšlinę.',
    already_exists: 'Dublikatų aplanke jau yra failas tokiu pavadinimu.',
    other_drive:
      'Dublikatų aplankas yra kitame diske – failai tik perkeliami, bet niekada nekopijuojami.',
    read_only: 'Biblioteka skirta tik skaityti: nieko perkelti negalima.',
    move_failed: 'Nepavyko perkelti failo.',
    invalid_move_dir:
      'Šis aplankas dublikatams netinka. Pasirinkite tuščią aplanką (arba ankstesnį), kuris nėra kategorija ir jokios kategorijos neapima.',
    invalid_import_dir:
      'Serverio importavimo aplanko naudoti negalima: jis turi egzistuoti, į jį turi būti galima rašyti ir jame negali būti kategorijų.',
    plan_expired: 'Šis planas nebegalioja – patikrinkite dar kartą.',
    old_set_aside:
      'Senoji knyga yra dublikatų aplanke: naujoji negalėjo užimti jos vietos, o senosios nepavyko perkelti atgal.',
    moved_partly:
      'Pavyko perkelti tik dalį aplanko: likusi dalis tebėra senoje vietoje. Peržiūrėkite abi.',
    exports_full: 'Scenarijų aplankas serveryje pilnas – pašalinkite iš jo senus scenarijus.',
    export_too_large: 'Scenarijus būtų per didelis. Pirmiausia sutvarkykite dalį kopijų.',
    invalid_export: 'Įveskite absoliučius kelius, pvz., /mnt/user/Comics.',
    backend_unavailable: 'Vidinė programos dalis neatsako.',
    unknown: 'Įvyko klaida.',
  },
  settings: {
    title: 'Nustatymai',
    search: 'Ieškoti nustatymų',
    searchPlaceholder: 'Ieškoti…',
    sectionsLabel: 'Skyriai',
    sections: {
      general: 'Bendrieji',
      grid: 'Viršeliai',
      reader: 'Skaityklė',
      thumbs: 'Miniatiūros',
      storage: 'Talpykla',
      file: 'Eksportas ir importas',
    },
    results: (count) =>
      pick(count, {
        one: 'Rastas # nustatymas',
        few: 'Rasti # nustatymai',
        many: 'Rasta # nustatymo',
        other: 'Rasta # nustatymų',
      }),
    noResults: 'Tokių nustatymų nėra.',
    labels: {
      'general.language': 'Kalba',
      'appearance.theme': 'Spalvų schema',
      'grid.titles': 'Rodyti failo pavadinimą po kiekvienu viršeliu',
      'grid.look': 'Naujos kategorijos išvaizda',
      'grid.size': 'Naujos kategorijos viršelių dydis',
      'reader.mode': 'Puslapiai',
      'reader.zoom': 'Mastelis',
      'reader.rtl': 'Skaityti iš dešinės į kairę (manga)',
      'reader.preload': 'Iš anksto įkeliami puslapiai',
      'reader.zoomSlider': 'Rodyti mastelio slankiklį',
      'reader.toolbarPinned': 'Visada rodyti įrankių juostą',
      'thumbs.auto': 'Sukurti trūkstamus viršelius po kiekvieno nuskaitymo',
      'thumbs.threads': 'Gijos miniatiūroms kurti',
      'covers.readSidecars': 'Naudoti šalia knygų esančias miniatiūras',
      'covers.writeSidecars': 'Įrašyti naujus viršelius šalia knygų',
      'covers.cacheLimitMb': 'Viršelių talpykla, daugiausia (MB)',
      'reader.cacheLimitMb': 'Išpakuoti puslapiai, daugiausia (MB)',
    },
    hints: {
      'general.language': 'Pasikeičia iškart, paleisti iš naujo nereikia.',
      'appearance.theme':
        '„Tamsi“ yra senosios „Comic Commander“ schema; „Popierius“ ir „Tušas“ sukurtos komiksams.',
      'grid.titles': '',
      'grid.look': 'Jau atidaryta kategorija išlaiko savo išvaizdą.',
      'grid.size': 'Jau atidaryta kategorija išlaiko savo dydį.',
      'reader.mode': 'Po vieną puslapį arba visi puslapiai vienas po kitu.',
      'reader.zoom': 'Prie ko skaityklė pritaiko puslapį. Ji įsimena, ką ten pasirenkate.',
      'reader.rtl': 'Knygos, kurių ComicInfo tai nurodyta, ir taip skaitomos iš dešinės į kairę.',
      'reader.preload':
        'Kuo daugiau puslapių, tuo greičiau verčiama, bet reikia daugiau atminties.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Tyliai veikia fone; išjungus tausojama baterija ir nežadinamas miegantis NAS.',
      'thumbs.threads':
        '0 parenka šiam kompiuteriui tinkamą skaičių (ne daugiau kaip 4). Didesnis skaičius – tiek viršelių kuriama vienu metu; tam reikia daugiau atminties, o su vienu standžiuoju disku gali būti lėčiau.',
      'covers.readSidecars':
        'Failai, tokie kaip „Tomas.jpg“ arba „Tomas_xl.jpg“, kuriuos ten paliko senoji „Comic Commander“.',
      'covers.writeSidecars':
        'Pagal numatymą išjungta: „Comic Commander“ į jūsų komiksų aplankus nieko nerašo. Įjungus kiekvienas naujas viršelis įrašomas ir šalia savo knygos („Tomas.cbz.jpg“) – esami failai niekada nepakeičiami.',
      'covers.cacheLimitMb': 'Kai talpykla pilna, pirmiausia šalinami seniausi viršeliai.',
      'reader.cacheLimitMb':
        '7z ir vientisųjų (solid) RAR knygų puslapiai skaitymui išpakuojami vieną kartą.',
    },
    options: {
      'general.language': { system: 'Kaip sistemos' },
      'appearance.theme': {
        dark: 'Tamsi',
        light: 'Šviesi',
        system: 'Kaip sistemos',
        paper: 'Popierius',
        ink: 'Tušas',
      },
      'grid.look': { grid: 'Tinklelis', shelf: 'Lentyna' },
      'grid.size': {
        category: 'Numatytasis kategorijos dydis',
        smallest: 'Mažiausias',
        largest: 'Didžiausias',
      },
      'reader.mode': { single: 'Vienas puslapis', continuous: 'Ištisai' },
      'reader.zoom': {
        width: 'Pagal plotį',
        height: 'Pagal aukštį',
        page: 'Visas puslapis',
        full: 'Tikrasis dydis',
        custom: 'Pasirinktinis mastelis',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'pakeista',
    resetSection: 'Atkurti šį skyrių',
    resetAll: 'Atkurti visus nustatymus',
    resetAllQuestion: 'Atkurti numatytąsias visų nustatymų reikšmes?',
    reset: 'Atkurti',
    cancel: 'Atšaukti',
    close: 'Uždaryti',
    usageTitle: 'Užimta',
    usageLoading: 'Matuojama…',
    coverUsage: (files, size) =>
      `Viršeliai: ${pick(files, {
        one: '# failas',
        few: '# failai',
        many: '# failo',
        other: '# failų',
      })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Išpakuoti puslapiai: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Išvalyti viršelių talpyklą',
    clearPages: 'Šalinti išpakuotus puslapius',
    cleared: 'Talpykla išvalyta.',
    clearFailed: 'Nepavyko išvalyti talpyklos.',
    clearWhileJob: 'Dabar negalima – kuriamos miniatiūros.',
    defaultAppTitle: 'Numatytoji komiksų programa',
    defaultAppIntroDirect:
      'Dukart spustelėtus komiksų failus (.cbz, .cbr, .cb7, .cbt) atidaryti tiesiai programa „Comic Commander“.',
    defaultAppIntroWindows:
      'Užregistruoti „Comic Commander“ komiksų failams (.cbz, .cbr, .cb7, .cbt). Jei „Windows“ kurį nors formatą jau yra priskyrusi kitai programai, bus atidaryti „Windows“ nustatymai, kad galėtumėte tai patvirtinti.',
    defaultAppUnavailable:
      'Numatytąją programą galima nustatyti tik įdiegtoje programoje (ne vietinėje kūrimo versijoje).',
    defaultAppFormatsLabel: 'Komiksų formatai',
    defaultAppLoading: 'Tikrinama dabartinė numatytoji programa…',
    defaultAppLoadFailed: 'Nepavyko patikrinti dabartinės numatytosios programos.',
    defaultAppIsDefault: 'Numatytoji programa',
    defaultAppOther: (app) => `Dabar: ${app}`,
    defaultAppNotDefault: 'Nenustatyta',
    defaultAppUnknown: 'Nežinoma',
    defaultAppAllSet: '„Comic Commander“ yra numatytoji visų komiksų formatų programa.',
    defaultAppApplyAll: 'Nustatyti visiems komiksų formatams',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Nustatyti # pasirinktam formatui',
        few: 'Nustatyti # pasirinktiems formatams',
        many: 'Nustatyti # pasirinkto formato',
        other: 'Nustatyti # pasirinktų formatų',
      }),
    defaultAppOpenSettings: 'Nustatyti „Windows“ nustatymuose…',
    defaultAppSelectAll: 'Pasirinkti visus',
    defaultAppRefresh: 'Patikrinti dar kartą',
    defaultAppApplied:
      '„Comic Commander“ dabar yra numatytoji pasirinktų komiksų formatų programa.',
    defaultAppOpenedSettings:
      'Užregistruota. Patvirtinkite komiksų formatus „Windows“ nustatymuose – grįžus būsena atsinaujins.',
    defaultAppCancelled: 'Atšaukta – numatytoji programa nepakeista.',
    defaultAppPartial: (failed) => `Kai kurių formatų pakeisti nepavyko (${failed}).`,
    defaultAppFailed: (reason) => `Nepavyko nustatyti numatytosios programos: ${reason}`,
    fileIntro:
      'Visi nustatymai viename faile – pasilikti arba perkelti į kitą kompiuterį. Kategorijų ir skaitymo vietų jame nėra.',
    fileIntroWeb:
      'Visi nustatymai viename faile. Naršyklėje kalba, spalvos ir skaityklė priklauso šiam įrenginiui, o talpyklos ribos – serveriui.',
    export: 'Eksportuoti…',
    import: 'Importuoti…',
    exported: (name) => `Įrašyta kaip ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Perimtas # nustatymas.',
        few: 'Perimti # nustatymai.',
        many: 'Perimta # nustatymo.',
        other: 'Perimta # nustatymų.',
      }),
    importReplaces: 'Importuojant pakeičiami dabartiniai nustatymai.',
    chooseFile: 'Nustatymų failas',
    warning: {
      broken: (file) =>
        `Nustatymų failas buvo sugadintas ir padėtas į šalį${file ? ` (${file})` : ''}. Naudojamos numatytosios reikšmės.`,
      unreadable: 'Nepavyko perskaityti nustatymų. Pakeitimai neįrašomi.',
      newer_version: 'Nustatymus įrašė naujesnė versija. Pakeitimai neįrašomi.',
      invalid_value: (key) => `Netinkama reikšmė atmesta (${key}).`,
      unknown_dropped: 'Nežinomas nustatymas atmestas.',
      not_imported:
        '„Įrašyti naujus viršelius šalia knygų“ niekada neperimamas iš failo – jei norite, įjunkite jį čia.',
      other: 'Kilo problema dėl nustatymų.',
    },
    saveFailed: (reason) => `Nepavyko įrašyti nustatymų: ${reason}`,
    dismiss: 'Gerai',
  },
  category: {
    menuLabel: 'Kategorija',
    noCategory: 'Nėra kategorijos',
    manage: 'Tvarkyti kategorijas…',
    importOld: 'Importuoti seną konfigūraciją…',
    rescan: 'Nuskaityti iš naujo',
    cancel: 'Atšaukti',
    listLabel: 'Komiksai',
    books,
    updated: (ms, now) => `atnaujinta ${ago(ms, now)}`,
    refreshing: 'atnaujinama…',
    stopInfo: 'Stabdyti ComicInfo skaitymą (bus tęsiamas kitą kartą nuskaitant)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      `Iš knygų skaitoma serija, numeris ir autoriai (ComicInfo.xml) – ${
        left === null ? 'likęs laikas dar nežinomas' : `liko ${left}`
      }`,
    scanning: (count, dirs) => `Nuskaitoma… ${books(count)}, ${folders(dirs)}`,
    cancelled: (count) => `Nuskaitymas atšauktas – iki šiol rasta: ${books(count)}`,
    unreachable: (ms) => `Aplankas nepasiekiamas – rodoma būsena: ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# susietas aplankas praleistas',
        few: '# susieti aplankai praleisti',
        many: '# susieto aplanko praleista',
        other: '# susietų aplankų praleista',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# aplankas neperskaitomas',
        few: '# aplankai neperskaitomi',
        many: '# aplanko neperskaitoma',
        other: '# aplankų neperskaitoma',
      }),
    truncated: 'Per daug knygų – sąrašas baigiasi ties 500 000.',
    noBooks: (exts) => `Šiame aplanke nėra šių tipų knygų: ${exts.join(' ')}`,
    firstStartTitle: 'Kategorijų dar nėra',
    firstStartText:
      'Kategorija – tai aplankas su komiksais; jis nuskaitomas su visais poaplankiais. Galite pridėti kelias.',
    createCategory: 'Kurti kategoriją…',
    useComics: (dir) => `Naudoti ${dir}`,
    editCategory: 'Redaguoti kategoriją…',
    configBroken: 'Kategorijų failas buvo sugadintas ir padėtas į šalį.',
    serverRestarted:
      'Serveris paleistas iš naujo – šiame lange rodomi viršeliai ir puslapiai pasenę.',
    reload: 'Įkelti iš naujo',
    settingsProblem: 'Kilo problema dėl nustatymų.',
    openSettings: 'Atidaryti nustatymus…',
  },
  grid: {
    gridLabel: 'Komiksai',
    filter: 'Filtras',
    filterPlaceholder: 'Filtras  (+privalo  -be  "frazė")',
    filterHint:
      'Žodžiai: bent vienas iš jų. +žodis privalo būti, -žodžio būti negali. "keli žodžiai" (arba \'…\'): tiksliai vienas po kito.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Išvalyti filtrą',
    thumbSize: 'Viršelių dydis',
    sort: 'Tvarka',
    sortModes: {
      path: 'Aplankas ir pavadinimas',
      name: 'Failo pavadinimas',
      series: 'Serija ir numeris',
      date: 'Pirma naujausios',
      size: 'Pirma didžiausios',
    },
    views: { flat: 'Visos knygos', series: 'Serijos', folders: 'Aplankai' },
    viewLabel: 'Rodinys',
    looks: { grid: 'Tinklelis', shelf: 'Lentyna' },
    lookLabel: 'Išvaizda',
    topOf: { flat: '', series: 'Visos serijos', folders: 'Visi aplankai' },
    levelNav: 'Lygis',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# tomas', few: '# tomai', many: '# tomo', other: '# tomų' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { one: '# tomo', few: '# tomų', many: '# tomo', other: '# tomų' })
          : pick(total, { one: '# knygos', few: '# knygų', many: '# knygos', other: '# knygų' });
      return `${kind === 'series' ? 'Serija' : 'Aplankas'} ${name}, ${
        count === total ? all : `${n(count)} iš ${of}`
      }${read ? `, perskaityta: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Veiksmai: ${name}`,
    openGroup: 'Atidaryti',
    readGroup: 'Skaityti pirmą neskaitytą',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'pavadinimas', folder: 'aplankas' },
    toTop: 'Į pradžią',
    toBottom: 'Į pabaigą',
    noMatch: 'Filtro neatitinka nė viena knyga.',
    focused: (name, pos, count) => `${name}, ${n(pos)} iš ${n(count)}`,
    bookMenu: (name) => `Veiksmai: ${name}`,
    read: 'Skaityti',
    openExternal: 'Atidaryti numatytąja programa',
    download: 'Atsisiųsti',
    reveal: reveal(),
    filterSeries: 'Filtruoti seriją',
    openFolder: 'Atidaryti aplanką',
    copyPath: 'Kopijuoti kelią',
    copied: 'Kelias nukopijuotas.',
    notCopied: 'Nepavyko nukopijuoti kelio – naršyklė tai leidžia tik per HTTPS.',
  },
  reader: {
    back: 'Grįžti prie viršelių',
    backKey: 'Esc',
    page: (page, count) => `${page} puslapis iš ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Eiti į puslapį',
    loading: 'Atidaroma knyga…',
    unpacking: 'Išpakuojama…',
    modeSingle: 'Vienas puslapis (S)',
    modeContinuous: 'Ištisai (S)',
    zoom: 'Mastelis',
    zoomMode: 'Mastelio režimas',
    fitWidth: 'Pagal plotį',
    fitHeight: 'Pagal aukštį',
    fitPage: 'Visas puslapis',
    fullSize: 'Tikrasis dydis',
    fullSizeIcon: '1:1',
    custom: 'Pasirinktinis mastelis',
    zoomSlider: 'Rodyti mastelio slankiklį',
    percent: (p) => `${p} %`,
    rotateLeft: 'Pasukti kairėn',
    rotateRight: 'Pasukti dešinėn',
    toolbarPinned: 'Visada rodyti įrankių juostą',
    zoomIs: (label) => `Mastelis: ${label}`,
    rotated: (deg) => `Pasukta ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Iš dešinės į kairę (M)',
    mangaFromInfo: 'Iš dešinės į kairę – taip nurodyta knygoje (ComicInfo) (M)',
    fullscreen: 'Visas ekranas (F11)',
    nextBook: 'Kita knyga (])',
    prevBook: 'Ankstesnė knyga ([)',
    pageFailed: 'Šio puslapio parodyti negalima.',
    retry: 'Bandyti dar kartą',
    bookFailed: 'Šios knygos perskaityti negalima.',
    openExternal: 'Atidaryti numatytąja programa',
    download: 'Atsisiųsti',
    readerLabel: (name) => `Skaityklė: ${name}`,
    firstOfList: 'Tai pirma sąrašo knyga.',
    lastOfList: 'Tai paskutinė sąrašo knyga.',
  },
  menus: {
    menuBar: 'Meniu',
    file: 'Failas',
    view: 'Rodinys',
    category: 'Kategorija',
    read: 'Skaityti',
    help: 'Pagalba',
    order: 'Tvarka',
    zoom: 'Mastelis',
    paletteTitle: 'Komandų paletė',
    palettePlaceholder: 'Įveskite komandą…',
    paletteEmpty: 'Tokios komandos nėra.',
    aboutTitle: 'Apie „Comic Commander“',
    aboutText:
      'Komiksų naršyklė CBZ, CBR, CB7, CBT ir PDF failams – viršelių tinklelis ir integruota skaityklė.',
    version: 'Versija',
    platform: 'Platforma',
    license: 'Licencija',
    licenseText: 'MIT',
    components: 'Komponentai',
    componentsText:
      'Atvirojo kodo komponentai ir jų licencijos: THIRD-PARTY-NOTICES.txt (pateikiama su programa)',
    source: 'Pirminis kodas',
    close: 'Uždaryti',
  },
  categories: {
    manageTitle: 'Tvarkyti kategorijas',
    listLabel: 'Kategorijos',
    untitled: '(nauja kategorija)',
    add: 'Pridėti',
    remove: 'Pašalinti',
    moveUp: 'Perkelti aukštyn',
    moveDown: 'Perkelti žemyn',
    importOld: 'Importuoti seną konfigūraciją…',
    title: 'Pavadinimas',
    titlePlaceholder: 'Jei tuščia – aplanko pavadinimas',
    folder: 'Aplankas',
    folderPlaceholder: '/kelias/iki/komiksų arba ~/Comics',
    folderPlaceholderWeb: 'Aplankas serveryje, pvz., /comics',
    choose: 'Pasirinkti…',
    extensions: 'Failų tipai',
    icon: 'Piktograma',
    sizes: 'Miniatiūrų dydžiai',
    width: 'Plotis',
    height: 'Aukštis',
    suffix: 'Miniatiūros failo priesaga',
    suffixHint: 'Senų miniatiūrų failų šalia knygų priesaga, pvz., „_xl“ failui „Tomas_xl.jpg“.',
    defaultSize: 'Numatytasis',
    addSize: 'Pridėti dydį',
    removeSize: 'Pašalinti dydį',
    initialFilter: 'Pradinis filtras',
    initialFilterHint: 'Taikomas, kai kategorija atidaroma pirmą kartą.',
    empty:
      'Kategorijų dar nėra. Pridėkite kategoriją arba importuokite senosios „Comic Commander“ konfigūraciją.',
    save: 'Įrašyti',
    cancel: 'Atšaukti',
    discardQuestion: 'Atmesti pakeitimus?',
    discard: 'Atmesti',
    keepEditing: 'Redaguoti toliau',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Pasirinkite aplanką.';
        case 'no_extension':
          return 'Pasirinkite bent vieną failų tipą.';
        case 'no_size':
          return 'Reikia bent vieno miniatiūrų dydžio.';
        case 'too_many_sizes':
          return 'Daugiausia penki miniatiūrų dydžiai.';
        case 'size_out_of_range':
          return 'Dydžiai turi būti sveikieji skaičiai nuo 32 iki 2000 px.';
        case 'bad_suffix':
          return 'Priesagoje negali būti / \\ : ir ji gali būti ne ilgesnė kaip 20 simbolių.';
      }
    },
    importTitle: 'Importuoti seną konfigūraciją',
    importIntro: (file) => `Kategorijos, rastos faile ${file}:`,
    importNone: 'Faile nėra nė vienos tinkamos kategorijos.',
    importColTitle: 'Pavadinimas',
    importColFolder: 'Aplankas',
    importColTypes: 'Failų tipai',
    importColSizes: 'Dydžiai',
    importColNotes: 'Pastabos',
    importSkipped: 'Neimportuota:',
    importAdd: 'Pridėti pasirinktas',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Aplankas nerastas (vis tiek importuota).';
        case 'unsupported_extension':
          return `Failų tipas ${note.detail ?? ''} nepalaikomas.`;
        case 'duplicate':
          return 'Jau yra.';
        case 'invalid_dims':
          return `Dydis ${note.detail ?? ''} nepatenka į 32–2000 px ribas.`;
        case 'invalid_dir':
          return 'Aplanko kelias neabsoliutus.';
        case 'no_extension':
          return 'Nėra palaikomo failų tipo.';
        case 'too_many':
          return 'Pasiekta 50 kategorijų riba.';
      }
    },
  },
  folders: {
    label: 'Aplankai serveryje',
    roots: 'Biblioteka',
    listLabel: (path) => `Aplankai: ${path}`,
    up: 'Vienu aplanku aukštyn',
    open: 'Atidaryti',
    use: 'Naudoti šį aplanką',
    close: 'Uždaryti',
    loading: 'Įkeliama…',
    empty: 'Aplankų čia nėra.',
    truncated: 'Rodoma tik pirmi 2000 aplankų.',
  },
  jobs: {
    thumbsTitle: 'Kurti miniatiūras',
    thumbsIntro:
      'Sukuria trūkstamus visų dydžių viršelius, kad tinklelį būtų galima slinkti nelaukiant. Programa galima naudotis toliau, o šį dialogo langą – uždaryti.',
    scope: 'Kategorijos',
    allCategories: 'Visos kategorijos',
    start: 'Pradėti',
    pause: 'Pristabdyti',
    resume: 'Tęsti',
    cancel: 'Atšaukti',
    close: 'Uždaryti',
    again: 'Paleisti dar kartą',
    counting: (found, existing) => `Skaičiuojama… trūksta: ${n(found)}, jau yra: ${n(existing)}`,
    progressLabel: 'Eiga',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Sukurta',
    skipped: 'Nėra vaizdo',
    errors: 'Klaidos',
    elapsed: 'Praėjo',
    remaining: 'Liko',
    current: 'Dabar',
    paused: 'Pristabdyta',
    doneMessage: (count) =>
      pick(count, {
        one: 'Sukurta # miniatiūra.',
        few: 'Sukurtos # miniatiūros.',
        many: 'Sukurta # miniatiūros.',
        other: 'Sukurta # miniatiūrų.',
      }),
    cancelledMessage: (count) => `Atšaukta – iki šiol sukurta: ${n(count)}.`,
    nothingToDo: 'Visi viršeliai jau yra.',
    errorListTitle: (count) => `Knygos su klaidomis (${n(count)})`,
    toolbar: (percent) => `Miniatiūros ${percent} %`,
    toolbarCounting: 'Miniatiūros: skaičiuojama…',
    menuItem: 'Kurti miniatiūras…',
  },
  filing: {
    title: {
      imports: 'Importuoti naujus komiksus',
      loose: 'Grupuoti pavienius komiksus',
      empty: 'Šalinti tuščius aplankus',
      regroup: 'Pergrupuoti komiksus',
    },
    intro: {
      imports: 'Peržiūri importavimo aplanko knygas ir kiekvienai pasiūlo vietą.',
      loose:
        'Ieško knygų, kurios yra šalia bibliotekos aplankų arba kurių kiekvienas tomas yra atskirame aplanke („Godzilla 01“, „Godzilla 02“), ir pasiūlo aplanką.',
      empty: 'Ieško aplankų, kuriuose nėra nė vieno failo.',
      regroup:
        'Išdėsto serijų aplankus kita tvarka. Perkeliami visi aplankai su visu turiniu; jų pavadinimai nesikeičia.',
    },
    nothingChanges: 'Niekas nesikeičia, kol to nepatvirtinate.',
    importFolder: (dir) => `Importavimo aplankas: ${dir}`,
    look: 'Patikrinti',
    lookAgain: 'Patikrinti dar kartą',
    lookCancelled: 'Atšaukta – niekas nepakeista.',
    keptPlan:
      'Šis planas sudarytas prieš įkeliant puslapį. Patikrinkite dar kartą, kad būtų įtrauktos naujesnės knygos.',
    step: {
      listing: 'Sudaromas knygų sąrašas…',
      reading: 'Skaitomos naujos knygos…',
      comparing: 'Lyginama su biblioteka…',
      planning: 'Parenkami aplankai…',
      folders: 'Ieškoma tuščių aplankų…',
      filing: 'Perkeliama…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} iš ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Eiga',
    paused: 'Pristabdyta',
    pause: 'Pristabdyti',
    resume: 'Tęsti',
    cancel: 'Atšaukti',
    close: 'Uždaryti',
    nothing: {
      imports: 'Importavimo aplanke knygų nėra.',
      loose: 'Visos knygos jau yra bibliotekos aplankuose.',
      empty: 'Tuščių aplankų nėra.',
      regroup: 'Visi serijų aplankai jau išdėstyti šia tvarka.',
    },
    layoutLabel: 'Nauji aplankai',
    layout: {
      auto: 'Kaip bibliotekoje',
      letters2: 'a/ab/Serija',
      letters1: 'a/Serija',
      series: 'Serija',
      flat: 'Be aplankų',
    },
    proposed: (shape) =>
      `Bibliotekoje nėra aplankų, iš kurių būtų galima nustatyti tvarką. Siūloma: ${shape} – kitą galite pasirinkti aukščiau.`,
    order: (branches) => `Atpažinta tvarka: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Naujos jau turimų knygų kopijos',
    discard: {
      delete: 'Ištrinti visam laikui',
      move: 'Perkelti į dublikatų aplanką',
    },
    why: {
      new: 'Naujos',
      copy: 'Jau yra bibliotekoje',
      better: 'Geresnės už esančias bibliotekoje',
      askCopy: 'Galbūt jau yra bibliotekoje',
      askBranch: 'Kur jas dėti?',
      taken: 'Ten jau yra kitas failas šiuo pavadinimu',
      noSeries: 'Pavadinime nenurodyta serija',
      unreadable: 'Neperskaitomos',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Jos užima senosios knygos vietą, o senoji perkeliama į dublikatų aplanką.',
      askCopy: 'Joms nieko nenutinka, kol ko nors nepasirenkate.',
      askBranch: 'Joms nieko nenutinka, kol ko nors nepasirenkate.',
      taken: 'Jos lieka savo vietoje.',
      noSeries: 'Įdėkite jas į aplanką su serijos pavadinimu ir patikrinkite dar kartą.',
      unreadable: 'Jos lieka savo vietoje.',
    },
    needsDuplicates:
      'Knygas pakeičia tik serveris, turintis dublikatų aplanką (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Visas šias',
    pages,
    sameAs: (path) => `tokia pati kaip ${path}`,
    maybeSameAs: (path) => `panaši į ${path}`,
    whatWith: (name) => `Ką daryti su ${name}`,
    stay: 'Palikti savo vietoje',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (naujas aplankas)' : ''}`,
    discardIt: { delete: 'Ištrinti', move: 'Prie dublikatų' },
    replaceIt: 'Pakeisti senąją',
    showMore: (count) => `Rodyti dar ${n(count)}`,
    more: (count) => `Dar ${n(count)} bus per kitą patikrą.`,
    unseen: (count) =>
      `${pick(count, {
        one: '# bibliotekos knygos',
        few: '# bibliotekos knygų',
        many: '# bibliotekos knygos',
        other: '# bibliotekos knygų',
      })} viršelis nežinomas: tokios knygos kopiją galima pastebėti tik iš pavadinimo. Padės „Kurti miniatiūras“.`,
    mountPoints:
      'Tuščias atrodo ir šiuo metu neprijungto disko aplankas: patikrinkite, ar sąraše tokio nėra.',
    folderCount: (count) => `Tušti, įskaitant juose esančius tuščius aplankus: ${folders(count)}`,
    emptyToo: 'Tušti aplankai taip pat šalinami.',
    intoSeries: 'Į savo serijos aplanką',
    merges: 'Tos pačios serijos aplankai',
    mergesHint:
      'Jų knygos perkeliamos į vieną aplanką; knyga, kurios failo pavadinimas ten jau užimtas, lieka vietoje.',
    nearly: 'Galbūt ta pati serija',
    seriesHint:
      'Pasirinkite vienos serijos knygas ir įveskite jos pavadinimą: jos bus perkeltos į serijos aplanką – esamą arba naują.',
    seriesName: 'Serijos pavadinimas',
    giveSeries: 'Priskirti',
    clearSeries: 'Atšaukti priskyrimą',
    filterBooks: 'Filtruoti knygas',
    lastBooks: (count, when) => `Paskutinį kartą: ${books(count)}, ${when}.`,
    undoingBooks: 'Knygos grįš ten, iš kur buvo perkeltos paskutinį kartą.',
    regroupHint: (command: string) =>
      `Tos pačios serijos knygos čia nesudedamos kartu. Tai atlieka „${command}“.`,
    areaLabel: 'Bibliotekos dalis',
    wholeCategory: 'Visa kategorija',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nauja tvarka',
    chooseShape: 'Pasirinkite',
    askShape:
      'Pasirinkite naują tvarką: pirmiausia bus parodytas aplankų sąrašas ir tik tada kas nors bus perkelta.',
    lastRun: (count, area, shape, when) =>
      `Paskutinį kartą: ${folders(count)}${area ? ` iš ${area}` : ''}, tvarka: ${shape}, ${when}.`,
    undo: 'Anuliuoti…',
    undoing: 'Aplankai grįš ten, iš kur buvo perkelti paskutinį kartą.',
    notBack: 'Neanuliuoti',
    nothingBack: 'Paskutinio perkėlimo anuliuoti nebegalima.',
    filterFolders: 'Filtruoti aplankus',
    allFolders: 'Visi',
    moveFolder: (from, to) => `Perkelti ${from} į ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – ten jau kažkas yra, todėl aplankas lieka`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nepasirinktas nė vienas aplankas.'
        : `Perkelti ${foldersAcc(count)} su ${withBooks(bookCount)}`,
    regroupStays: 'Kas lieka, kaip yra',
    there: (count) =>
      pick(count, {
        one: '# aplankas jau yra tinkamoje vietoje',
        few: '# aplankai jau yra tinkamoje vietoje',
        many: '# aplanko jau yra tinkamoje vietoje',
        other: '# aplankų jau yra tinkamoje vietoje',
      }),
    loose: (count) =>
      pick(count, {
        one: '# pavienė knyga',
        few: '# pavienės knygos',
        many: '# pavienės knygos',
        other: '# pavienių knygų',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# kitas aplankas',
        few: '# kiti aplankai',
        many: '# kito aplanko',
        other: '# kitų aplankų',
      })} su ${withBooks(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Perkeltas # serijos aplankas.',
        few: 'Perkelti # serijų aplankai.',
        many: 'Perkelta # serijų aplanko.',
        other: 'Perkelta # serijų aplankų.',
      }),
    emptyGone: (count) => `Pašalinta tuščių aplankų: ${n(count)}.`,
    skippedFolders: (count) => `Liko savo vietoje: ${folders(count)}`,
    unknownFolder: 'Aplankas',
    folderBecause: {
      already_exists: 'Ten jau yra kažkas tokiu pavadinimu.',
      not_found: 'Aplanko nebėra.',
      plan_expired: 'Aplankas po patikros pasikeitė.',
      other_drive:
        'Jis atsidurtų kitame diske – aplankai tik perkeliami, bet niekada nekopijuojami.',
      move_failed: 'Nepavyko perkelti aplanko.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${pick(file, {
              one: '# knyga bus sudėta',
              few: '# knygos bus sudėtos',
              many: '# knygos bus sudėta',
              other: '# knygų bus sudėta',
            })}${newFolders ? ` (nauji: ${folders(newFolders)})` : ''}`
          : '',
        replace
          ? pick(replace, {
              one: '# knyga bus pakeista',
              few: '# knygos bus pakeistos',
              many: '# knygos bus pakeista',
              other: '# knygų bus pakeista',
            })
          : '',
        stay ? `${books(stay)} liks` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nauja kopija bus visam laikui ištrinta iš importavimo aplanko.',
        few: '# naujos kopijos bus visam laikui ištrintos iš importavimo aplanko.',
        many: '# naujos kopijos bus visam laikui ištrinta iš importavimo aplanko.',
        other: '# naujų kopijų bus visam laikui ištrinta iš importavimo aplanko.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nauja kopija bus perkelta į dublikatų aplanką.',
        few: '# naujos kopijos bus perkeltos į dublikatų aplanką.',
        many: '# naujos kopijos bus perkelta į dublikatų aplanką.',
        other: '# naujų kopijų bus perkelta į dublikatų aplanką.',
      }),
    apply: {
      books: 'Vykdyti',
      regroup: 'Perkelti aplankus',
      back: 'Perkelti atgal',
      folders: (count) => `Šalinti ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Sudėta: ${books(filed)}`,
        replaced ? `pakeista: ${n(replaced)}` : '',
        discarded ? `atmesta: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Pašalinta: ${folders(count)}.`,
    foldersLeft: (count) => `Nebėra tušti, todėl lieka: ${folders(count)}.`,
    stopped: 'Atšaukta – visa kita palikta kaip buvo.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Nepavyko kartu perkelti # viršelio vaizdo.',
        few: 'Nepavyko kartu perkelti # viršelių vaizdų.',
        many: 'Nepavyko kartu perkelti # viršelio vaizdo.',
        other: 'Nepavyko kartu perkelti # viršelių vaizdų.',
      }),
    skipped: (count) => `Liko savo vietoje: ${books(count)}`,
    unknownBook: 'Knyga',
    skippedBecause: {
      already_exists: 'Ten jau yra failas tokiu pavadinimu.',
      duplicate_changed: 'Failas po patikros pasikeitė arba vis dėlto nėra kopija.',
      other_drive: 'Jis yra kitame diske – failai tik perkeliami, bet niekada nekopijuojami.',
    },
    toolbar: (percent) => (percent === null ? 'Sudedama…' : `Sudedama ${percent} %`),
  },
  duplicates: {
    find: 'Ieškoti dublikatų…',
    findTitle: 'Ieškoti dublikatų',
    intro: (category) =>
      `Kategorijoje „${category}“ ieško pasikartojančių knygų: to paties failo, to paties tomo kitu skenavimu, kitame faile ar kitu formatu arba to paties pavadinimo.`,
    noCategory: 'Pirmiausia atidarykite kategoriją su knygomis.',
    stages: 'Ko ieškoti',
    stageIdentical: 'Identiškų failų (visada)',
    stageSimilar: 'Tų pačių pirmųjų puslapių kitame faile ar kitu formatu',
    stageScan: 'To paties tomo kitu skenavimu – lyginami visi galimų atitikmenų puslapiai',
    stageName: 'To paties pavadinimo (Tomas 01 / Tomas 1) – pasiūlymas, kurį patvirtinate jūs',
    markSimilar:
      'Kopijas su tais pačiais puslapiais iškart žymėti pašalinti (kitaip tik identiškus failus – kitus patvirtinate kiekvienoje grupėje)',
    markScan:
      'Žymėti ir kitą to paties tomo skenavimą, kai sutampa bent 90 % puslapių (tik tame pačiame viršutiniame aplanke, niekada to, kurio puslapiai didesni; nespalvotas leidimas ar kita kalba gali atrodyti taip pat)',
    scope: 'Kur ieškoti',
    scopeAll: (count) => `Visoje kategorijoje (${books(count)})`,
    scopePart: (name, count) => `Tik „${name}“ (${books(count)})`,
    threshold: 'Kiek panašūs turi būti pirmieji puslapiai',
    thresholds: { strict: 'Labai panašūs', normal: 'Vidutiniškai', loose: 'Apytiksliai' },
    rulesTitle: 'Kuri kopija lieka',
    rulesHint: 'Iš viršaus žemyn: lemia pirma taisyklė, pagal kurią kopijos skiriasi.',
    rule: {
      complete: 'Netrūksta puslapių',
      noCopyName: 'Pavadinimas be žodžio „kopija“',
      nameStyle: 'Pageidaujamas pavadinimo stilius',
      format: 'Pageidaujamas formatas',
      resolution: 'Didesni puslapiai (nuo 15 %)',
      noExtras: 'Be papildomų puslapių pradžioje ar pabaigoje',
      pages: 'Daugiau puslapių',
      shortestPath: 'Trumpesnis kelias',
      largerFile: 'Didesnis failas',
      newest: 'Naujausia',
      oldest: 'Seniausia',
      hasComicInfo: 'Su ComicInfo',
      sameBytes: 'Pirmas iš identiškų failų',
      preferred: 'Ta, kuri yra bibliotekoje',
    },
    nameStyle: 'Pavadinimo stilius',
    nameStyles: {
      underscores: 'Su pabraukimo brūkšniais (Asterix_01)',
      spaces: 'Su tarpais (Asterix 01)',
    },
    ruleUp: (name) => `Perkelti „${name}“ aukštyn`,
    ruleDown: (name) => `Perkelti „${name}“ žemyn`,
    formatOrder: 'Formatai, pageidaujamas pirmas',
    formatUp: (name) => `Teikti daugiau pirmenybės ${name}`,
    start: 'Ieškoti',
    again: 'Ieškoti dar kartą',
    pause: 'Pristabdyti',
    resume: 'Tęsti',
    cancel: 'Atšaukti',
    close: 'Uždaryti',
    show: (count) =>
      pick(count, {
        one: 'Rodyti # grupę',
        few: 'Rodyti # grupes',
        many: 'Rodyti # grupės',
        other: 'Rodyti # grupių',
      }),
    phase: {
      listing: 'Sudaromas knygų sąrašas…',
      hashing: 'Lyginami failai…',
      fingerprinting: 'Lyginami pirmieji puslapiai…',
      scanning: 'Lyginami visi galimų atitikmenų puslapiai…',
      grouping: 'Rūšiuojama…',
    },
    starting: 'Pradedama…',
    progressLabel: 'Eiga',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pristabdyta',
    none: 'Dublikatų nerasta.',
    found: (g, b) => `Rasta: ${groups(g)} su ${withBooks(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: 'nepatikrintas # knygos turinys',
                few: 'nepatikrintas # knygų turinys',
                many: 'nepatikrintas # knygos turinys',
                other: 'nepatikrintas # knygų turinys',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# knyga neatidaryta',
                few: '# knygos neatidarytos',
                many: '# knygos neatidaryta',
                other: '# knygų neatidaryta',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['kitų skenavimų neieškota'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# knyga nepalyginta puslapis po puslapio',
                few: '# knygos nepalygintos puslapis po puslapio',
                many: '# knygos nepalyginta puslapis po puslapio',
                other: '# knygų nepalyginta puslapis po puslapio',
              }),
            ]
          : []),
      ];
      return `Paieška atšaukta – rezultatas neišsamus${parts.length ? `: ${parts.join(', ')}` : ''}. Ieškant dar kartą bus tęsiama nuo tos vietos.`;
    },
    duration: (time) => `Trukmė ${time}`,
    times: (no, of, time, left) =>
      `${n(no)} etapas iš ${n(of)} · Trukmė ${time}${left === null ? '' : ` · šiam etapui liko ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'mažiau nei minutė';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `apie ${m} min.` : m === 0 ? `apie ${h} val.` : `apie ${h} val. ${m} min.`;
    },
    truncatedNote: 'Daugiau nei 200 000 knygų – likusios neperžiūrėtos.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# knygos',
        few: '# knygų',
        many: '# knygos',
        other: '# knygų',
      })} nepavyko palyginti pagal puslapius (vienspalvis titulinis puslapis).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# knygos',
        few: '# knygų',
        many: '# knygos',
        other: '# knygų',
      })} nepavyko palyginti puslapis po puslapio (mažiau nei 5 puslapiai, per didelis arba sugadintas failas).`,
    failedBooks: (count) =>
      pick(count, {
        one: 'Nepavyko perskaityti # knygos.',
        few: 'Nepavyko perskaityti # knygų.',
        many: 'Nepavyko perskaityti # knygos.',
        other: 'Nepavyko perskaityti # knygų.',
      }),
    cachePartly:
      'Paieška negalėjo įsiminti visko, ką perskaitė – kitą kartą kai kurios knygos bus skaitomos iš naujo.',
    cacheNone: 'Paieška negalėjo įrašyti to, ką perskaitė – kitą kartą ji prasidės iš pradžių.',
    toolbarDone: (g) => `Dublikatai: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dublikatai…'
        : `Dublikatai ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dublikatai · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `pašalinti: ${n(count)} ${fromGroups(from)} (${bytes(size)})`,
    suggested: (count) => `spręsti jums: ${n(count)}`,
    groupPlan: (remove, open) =>
      `lieka 1, pašalinti: ${n(remove)}${open ? `, spręsti jums: ${n(open)}` : ''}`,
    undecided: (count) => `nenuspręsta: ${n(count)}`,
    groupsLabel: 'Grupės',
    copiesLabel: (pos, count, kind) => `${n(pos)} grupė iš ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'nuspręsta',
    groupUndecided: 'nenuspręsta',
    groupNothing: 'nėra ko šalinti',
    groupShown: 'tik informacijai',
    onlyShown: (count) => `tik informacijai: ${n(count)}`,
    kind: {
      identical: 'identiškos',
      scan: 'tas pats tomas',
      similar: 'vienodi pirmieji puslapiai',
      contained: 'viena yra kitoje',
      partial: 'iš dalies vienodos',
      name: 'vienodas pavadinimas',
    },
    state: {
      keep: 'Lieka',
      remove: 'Bus pašalinta',
      suggested: 'Kopija? – spręskite jūs',
      same: 'Tas pats failas (kitas pavadinimas)',
      open: 'Nenuspręsta',
      shown: 'Ne kopija – tik informacijai',
    },
    reason: (rule) => `priežastis: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'jūsų pasirinkimas',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `viduje – ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} puslapiui`,
    brokenPages: (count) =>
      pick(count, {
        one: '# puslapis neperskaitomas',
        few: '# puslapiai neperskaitomi',
        many: '# puslapio neperskaitoma',
        other: '# puslapių neperskaitoma',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % puslapių yra ir ${name === null ? 'paliekamoje kopijoje' : `knygoje „${name}“`}`,
    containedIn: (name) => `yra knygoje „${name}“`,
    contains: (name) => `apima knygą „${name}“`,
    samePages: 'visi puslapiai vienodi',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} tik čia, ${AT[at]}`
        : mine === 0
          ? `čia trūksta ${pick(theirs, {
              one: '# puslapio',
              few: '# puslapių',
              many: '# puslapio',
              other: '# puslapių',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} skiriasi ${AT[at]}`
            : `${pages(mine)} čia, ${n(theirs)} ten, ${AT[at]}`,
    moreGaps: (count) =>
      `ir dar ${pick(count, {
        one: '# skirtumas',
        few: '# skirtumai',
        many: '# skirtumo',
        other: '# skirtumų',
      })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'palyginimo pagrindas' : `skiriasi ${d} iš 64`),
    links: (count) =>
      pick(count, {
        one: '# šio failo pavadinimas',
        few: '# šio failo pavadinimai',
        many: '# šio failo pavadinimo',
        other: '# šio failo pavadinimų',
      }),
    keepThis: 'Palikti šią',
    mark: 'Pašalinti',
    unmark: 'Nešalinti',
    read: 'Skaityti',
    applyRules: 'Taikyti taisykles',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Sutvarkyti…'
        : `Sutvarkyti ${copiesAcc(count)} ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Daugiau…',
    less: 'Mažiau',
    advanced: 'Išsamiau: ko ieškoti ir kuri kopija lieka',
    script: 'Eksportuoti scenarijų…',
    rules: 'Taisyklės…',
    help: 'Enter palieka kopiją, tarpo klavišas ją pažymi, Delete sutvarko pažymėtas kopijas.',
    webNote:
      'Enter palieka kopiją, tarpo klavišas ją pažymi. Šis serveris neturi dublikatų aplanko: eksportuokite scenarijų ir paleiskite jį patys arba nurodykite aplanką (serverio vadovas, „Cleaning up duplicates“).',
    empty: 'Dublikatų nebėra.',
    dedupeTitle: { trash: 'Sutvarkyti dublikatus', move: 'Perkelti į dublikatų aplanką' },
    wayLegend: 'Kur',
    wayTrash: 'Į šiukšlinę',
    wayMove: 'Į dublikatų aplanką',
    wayFolder: (path) => `Aplankas: ${path}`,
    wayNoFolder: 'Aplankas dar nepasirinktas.',
    wayFolderHint:
      'Tuščias aplankas tame pačiame diske. Kelias kategorijos viduje išsaugomas, nuskaitant aplankas praleidžiamas, o ištuštinate jį jūs patys.',
    chooseFolder: 'Pasirinkti aplanką…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# knyga neįtraukta',
        few: '# knygos neįtrauktos',
        many: '# knygos neįtraukta',
        other: '# knygų neįtraukta',
      })}: serveris perkelia tik kopijas, kurių visi baitai arba visi puslapiai vienodi.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Nepavyko kartu perkelti # šalia esančio viršelio vaizdo.',
        few: 'Nepavyko kartu perkelti # šalia esančių viršelių vaizdų.',
        many: 'Nepavyko kartu perkelti # šalia esančio viršelio vaizdo.',
        other: 'Nepavyko kartu perkelti # šalia esančių viršelių vaizdų.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} ${fromGroups(g)} (${bytes(size)}) ${pick(count, {
        one: 'bus perkelta',
        few: 'bus perkeltos',
        many: 'bus perkelta',
        other: 'bus perkelta',
      })} ${TO[way]} kartu su šalia esančiais viršelių vaizdais. Prieš pat perkeliant kiekviena patikrinama dar kartą – failas, kuris po paieškos pasikeitė, lieka.`,
    dedupeKeep: 'lieka',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupė be sprendimo lieka, kokia yra.',
        few: '# grupės be sprendimo lieka, kokios yra.',
        many: '# grupės be sprendimo lieka, kaip yra.',
        other: '# grupių be sprendimo lieka, kaip yra.',
      }),
    dedupePartial: 'Paieška atšaukta: tarp neperžiūrėtų knygų gali būti geresnė kopija.',
    dedupeConfirm: (count, way) => `Perkelti ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Niekas neperkelta ${TO[way]}.`
        : `${pick(count, {
            one: '# knyga perkelta',
            few: '# knygos perkeltos',
            many: '# knygos perkelta',
            other: '# knygų perkelta',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Atšaukta – visa kita lieka savo vietoje.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# knyga liko savo vietoje:',
        few: '# knygos liko savo vietoje:',
        many: '# knygos liko savo vietoje:',
        other: '# knygų liko savo vietoje:',
      }),
    scriptTitle: 'Eksportuoti tvarkymo scenarijų',
    scriptIntro: (count, size) =>
      `Apvalkalo scenarijus, skirtas ${pick(count, {
        one: '# kopijai',
        few: '# kopijoms',
        many: '# kopijos',
        other: '# kopijų',
      })} (${bytes(size)}): perskaitykite jį ir paleiskite patys ten, kur yra biblioteka – „Comic Commander“ jo niekada nepaleidžia. Prieš kiekvieną žingsnį jis dar kartą patikrina failus.`,
    scriptAction: 'Ką daro scenarijus',
    scriptMove: 'Perkelia kopijas į aplanką',
    scriptDelete: 'Ištrina kopijas visam laikui',
    scriptTarget: 'Aplankas kopijoms',
    scriptTargetHint:
      'Tuščias arba jau anksčiau tam naudotas, tokiu keliu, koks galioja ten, kur vykdomas scenarijus.',
    scriptReplace: 'Pakeisti kelių pradžią',
    scriptReplaceHint:
      'Jei ten, kur vykdomas scenarijus, bibliotekos kelias kitoks – konteineryje /comics, pagrindiniame kompiuteryje /mnt/user/Comics.',
    scriptFrom: 'Pradžia čia',
    scriptTo: 'Pradžia ten',
    scriptPreview: 'Pirmieji žingsniai',
    scriptPreviewing: 'Kuriama peržiūra…',
    scriptMaking: 'Kuriamas scenarijus…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# kelias prasideda kitaip ir lieka nepakeistas.',
        few: '# keliai prasideda kitaip ir lieka nepakeisti.',
        many: '# kelio prasideda kitaip ir lieka nepakeista.',
        other: '# kelių prasideda kitaip ir lieka nepakeista.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        one: '# kopija praleista',
        few: '# kopijos praleistos',
        many: '# kopijos praleista',
        other: '# kopijų praleista',
      })}: pavadinimų su valdymo simboliais scenarijuje būti negali.`,
    scriptSave: 'Įrašyti…',
    scriptDownload: 'Atsisiųsti',
    scriptStore: 'Įrašyti serveryje',
    scriptCopy: 'Kopijuoti',
    scriptSaved: (name) => `Įrašyta: ${name}. Paleiskite taip: sh <failas>`,
    scriptStored: (path) =>
      `Įrašyta: ${path} – tai kelias konteineryje; pagrindiniame kompiuteryje žiūrėkite aplanką, susietą su /config. Ten paleiskite taip: sh <failas>`,
    scriptCopied: 'Nukopijuota.',
    scriptNotCopied: 'Nukopijuoti nepavyko – naudokite failą.',
  },
};

export default texts;
