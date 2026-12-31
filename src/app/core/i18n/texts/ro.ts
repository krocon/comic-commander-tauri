import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('ro');

const books = (count: number) =>
  pick(count, { one: '# carte', few: '# cărți', other: '# de cărți' });
const folders = (count: number) =>
  pick(count, { one: '# dosar', few: '# dosare', other: '# de dosare' });
const files = (count: number) =>
  pick(count, { one: '# fișier', few: '# fișiere', other: '# de fișiere' });
const pages = (count: number) =>
  pick(count, { one: '# pagină', few: '# pagini', other: '# de pagini' });
const groups = (count: number) =>
  pick(count, { one: '# grup', few: '# grupuri', other: '# de grupuri' });
const copies = (count: number) =>
  pick(count, { one: '# exemplar', few: '# exemplare', other: '# de exemplare' });

const TO = { trash: 'în coșul de gunoi', move: 'în dosarul de duplicate' };
const AT = { start: 'la început', middle: 'la mijloc', end: 'la sfârșit' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Arată în Finder';
    case 'explorer':
      return 'Arată în Explorer';
    default:
      return 'Arată în managerul de fișiere';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'chiar acum';
  if (s < 3600) return `acum ${Math.floor(s / 60)} min`;
  if (s < 86400) return `acum ${Math.floor(s / 3600)} h`;
  return `pe ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoria ${i + 1}`]),
    ),
    'app.palette': 'Paleta de comenzi…',
    'app.manageCategories': 'Gestionează categoriile…',
    'app.importConfig': 'Importă configurația veche…',
    'app.generateThumbs': 'Generează miniaturi…',
    'app.findDuplicates': 'Caută duplicate…',
    'app.showDuplicates': 'Arată duplicatele',
    'app.importBooks': 'Importă cărți noi…',
    'app.groupBooks': 'Grupează cărțile răzlețe…',
    'app.regroupBooks': 'Regrupează cărțile…',
    'app.removeEmptyFolders': 'Elimină dosarele goale…',
    'app.settings': 'Setări…',
    'app.defaultApp': 'Aplicație implicită pentru benzi desenate…',
    'app.about': 'Despre Comic Commander',
    'app.quit': 'Ieși',
    'app.rescan': 'Scanează din nou categoria',
    'app.focusMenu': 'Bara de meniu',
    'view.focusFilter': 'Filtru',
    'view.mode.flat': 'Vizualizare: toate cărțile',
    'view.mode.series': 'Vizualizare: serii',
    'view.mode.folders': 'Vizualizare: dosare',
    'view.look.grid': 'Aspect: grilă',
    'view.look.shelf': 'Aspect: raft',
    'view.look.toggle': 'Comută grilă / raft',
    'view.sizeUp': 'Coperte mai mari',
    'view.sizeDown': 'Coperte mai mici',
    'view.sort.path': 'Ordine: dosar și nume',
    'view.sort.name': 'Ordine: numele fișierului',
    'view.sort.series': 'Ordine: serie și număr',
    'view.sort.date': 'Ordine: întâi cele mai noi',
    'view.sort.size': 'Ordine: întâi cele mai mari',
    'view.toTop': 'La început',
    'view.toBottom': 'La sfârșit',
    'grid.left': 'Cursor la stânga',
    'grid.right': 'Cursor la dreapta',
    'grid.up': 'Cursor în sus',
    'grid.down': 'Cursor în jos',
    'grid.pageUp': 'O pagină în sus',
    'grid.pageDown': 'O pagină în jos',
    'grid.home': 'Prima carte',
    'grid.end': 'Ultima carte',
    'grid.read': 'Citește',
    'grid.menu': 'Acțiuni pentru carte…',
    'grid.escape': 'Șterge filtrul',
    'grid.levelUp': 'Un nivel mai sus',
    'book.openExternal': 'Deschide cu aplicația implicită',
    'book.download': 'Descarcă',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrează seria',
    'book.openFolder': 'Deschide dosarul',
    'book.copyPath': 'Copiază calea',
    'reader.next': 'Pagina următoare',
    'reader.prev': 'Pagina anterioară',
    'reader.right': 'Pagina din dreapta',
    'reader.left': 'Pagina din stânga',
    'reader.first': 'Prima pagină',
    'reader.last': 'Ultima pagină',
    'reader.rightEnd': 'Ultima pagină din dreapta',
    'reader.leftEnd': 'Ultima pagină din stânga',
    'reader.toggleMode': 'O singură pagină / continuu',
    'reader.zoom.width': 'Potrivește pe lățime',
    'reader.zoom.height': 'Potrivește pe înălțime',
    'reader.zoom.page': 'Potrivește pagina',
    'reader.zoom.full': 'Dimensiune reală',
    'reader.zoom.next': 'Următorul mod de zoom',
    'reader.zoom.prev': 'Modul de zoom anterior',
    'reader.zoomIn': 'Mărește',
    'reader.zoomOut': 'Micșorează',
    'reader.toggleZoomSlider': 'Arată glisorul de zoom',
    'reader.rotateLeft': 'Rotește la stânga',
    'reader.rotateRight': 'Rotește la dreapta',
    'reader.toggleToolbar': 'Arată mereu bara de instrumente',
    'reader.toggleRtl': 'De la dreapta la stânga (manga)',
    'reader.fullscreen': 'Ecran complet',
    'reader.nextBook': 'Cartea următoare',
    'reader.prevBook': 'Cartea anterioară',
    'reader.close': 'Înapoi la coperte',
  },
  errors: {
    not_found: 'Dosarul nu există.',
    permission_denied: 'Acces refuzat.',
    not_a_directory: 'Acesta nu este un dosar.',
    invalid_path: 'Introdu o cale absolută (sau una care începe cu ~).',
    no_home_directory: 'Dosarul tău personal nu a putut fi determinat.',
    io: 'Dosarul nu a putut fi citit.',
    invalid_categories: 'Categoriile nu au putut fi salvate – verifică datele introduse.',
    invalid_legacy_config: 'Acest fișier nu este o configurație a vechiului Comic Commander.',
    unknown_category: 'Această categorie nu mai există.',
    archive_error: 'Cartea este deteriorată sau are un format care nu poate fi citit.',
    archive_too_large: 'Cartea este prea mare ca să fie citită în siguranță.',
    archive_encrypted: 'Cartea este criptată.',
    unsupported_format: 'Acest format de carte nu este încă acceptat.',
    unsupported_image: 'Imaginea nu poate fi citită.',
    no_image: 'Cartea nu conține nicio imagine.',
    timeout: 'Citirea cărții a durat prea mult.',
    busy: 'Prea multe de făcut acum – încearcă din nou.',
    unknown_book: 'Cartea nu mai este în listă – scanează din nou categoria.',
    program_not_found: 'Managerul de fișiere nu a putut fi pornit.',
    job_running: 'Această operațiune rulează deja.',
    invalid_menu: 'Meniul nu a putut fi creat.',
    outside_library: 'Dosarul trebuie să fie în biblioteca serverului.',
    invalid_settings: 'Acest fișier nu este un export al setărilor Comic Commander.',
    duplicate_changed:
      'Fișierul s-a schimbat de la căutare sau nu este totuși o copie exactă – a fost lăsat unde este.',
    trash_failed: 'Fișierul nu a putut fi mutat în coșul de gunoi.',
    already_exists: 'Dosarul de duplicate are deja un fișier cu acest nume.',
    other_drive:
      'Dosarul de duplicate este pe altă unitate – fișierele sunt doar mutate, niciodată copiate.',
    read_only: 'Biblioteca poate fi doar citită: nu se poate muta nimic.',
    move_failed: 'Fișierul nu a putut fi mutat.',
    invalid_move_dir:
      'Acest dosar nu poate primi duplicate. Alege un dosar gol (sau pe cel folosit până acum) care nu este o categorie și nu conține niciuna.',
    invalid_import_dir:
      'Dosarul de import al serverului nu poate fi folosit: trebuie să existe, să permită scrierea și să nu conțină nicio categorie.',
    plan_expired: 'Acest plan nu mai este valabil – verifică din nou.',
    old_set_aside:
      'Cartea veche este în dosarul de duplicate: cea nouă nu i-a putut lua locul, iar cea veche nu a putut fi mutată înapoi.',
    moved_partly:
      'Doar o parte din dosar a putut fi mutată: restul este încă la locul vechi. Verifică-le pe amândouă.',
    exports_full: 'Dosarul de scripturi de pe server este plin – elimină de acolo cele vechi.',
    export_too_large: 'Scriptul ar fi prea mare. Curăță întâi o parte din exemplare.',
    invalid_export: 'Introdu căi absolute, de exemplu /mnt/user/Comics.',
    backend_unavailable: 'Backendul nu răspunde.',
    unknown: 'Ceva nu a mers bine.',
  },
  settings: {
    title: 'Setări',
    search: 'Caută în setări',
    searchPlaceholder: 'Caută…',
    sectionsLabel: 'Secțiuni',
    sections: {
      general: 'General',
      grid: 'Coperte',
      reader: 'Cititor',
      thumbs: 'Miniaturi',
      storage: 'Cache',
      file: 'Export și import',
    },
    results: (count) =>
      pick(count, {
        one: '# setare găsită',
        few: '# setări găsite',
        other: '# de setări găsite',
      }),
    noResults: 'Nicio setare nu se potrivește.',
    labels: {
      'general.language': 'Limbă',
      'appearance.theme': 'Schemă de culori',
      'grid.titles': 'Arată numele fișierului sub fiecare copertă',
      'grid.look': 'Aspectul unei categorii noi',
      'grid.size': 'Mărimea copertelor într-o categorie nouă',
      'reader.mode': 'Pagini',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Citește de la dreapta la stânga (manga)',
      'reader.preload': 'Pagini încărcate în avans',
      'reader.zoomSlider': 'Arată glisorul de zoom',
      'reader.toolbarPinned': 'Arată mereu bara de instrumente',
      'thumbs.auto': 'Creează copertele lipsă după fiecare scanare',
      'thumbs.threads': 'Fire de execuție pentru miniaturi',
      'covers.readSidecars': 'Folosește miniaturile de lângă cărți',
      'covers.writeSidecars': 'Salvează copertele noi lângă cărți',
      'covers.cacheLimitMb': 'Cache de coperte, cel mult (MB)',
      'reader.cacheLimitMb': 'Pagini despachetate, cel mult (MB)',
    },
    hints: {
      'general.language': 'Se schimbă imediat, fără repornire.',
      'appearance.theme':
        'Întunecat este schema vechiului Comic Commander; Hârtie și Cerneală sunt făcute pentru benzi desenate.',
      'grid.titles': '',
      'grid.look': 'O categorie pe care ai deschis-o deja își păstrează aspectul.',
      'grid.size': 'O categorie pe care ai deschis-o deja își păstrează mărimea.',
      'reader.mode': 'Câte o pagină sau toate paginile una sub alta.',
      'reader.zoom': 'La ce potrivește cititorul o pagină. Cititorul ține minte ce alegi acolo.',
      'reader.rtl':
        'Cărțile pentru care ComicInfo indică acest lucru se citesc oricum de la dreapta la stânga.',
      'reader.preload':
        'Cu mai multe pagini, răsfoirea este mai rapidă, dar se folosește mai multă memorie.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Rulează discret în fundal; dezactivat, economisește bateria și nu trezește NAS-ul.',
      'thumbs.threads':
        '0 alege un număr potrivit pentru acest computer (cel mult 4). O valoare mai mare creează mai multe coperte deodată; are nevoie de mai multă memorie și poate fi mai lentă pe un singur hard disk.',
      'covers.readSidecars':
        'Fișiere precum „Band.jpg” sau „Band_xl.jpg”, lăsate acolo de vechiul Comic Commander.',
      'covers.writeSidecars':
        'Dezactivat implicit: Comic Commander nu scrie nimic în dosarele tale cu benzi desenate. Dacă activezi opțiunea, fiecare copertă nouă este salvată și lângă cartea ei („Band.cbz.jpg”) – fișierele existente nu sunt înlocuite niciodată.',
      'covers.cacheLimitMb': 'Când cache-ul este plin, se șterg întâi cele mai vechi coperte.',
      'reader.cacheLimitMb':
        'Paginile cărților 7z și RAR solid sunt despachetate o singură dată pentru citire.',
    },
    options: {
      'general.language': { system: 'Ca sistemul' },
      'appearance.theme': {
        dark: 'Întunecat',
        light: 'Luminos',
        system: 'Ca sistemul',
        paper: 'Hârtie',
        ink: 'Cerneală',
      },
      'grid.look': { grid: 'Grilă', shelf: 'Raft' },
      'grid.size': {
        category: 'Mărimea implicită a categoriei',
        smallest: 'Cea mai mică',
        largest: 'Cea mai mare',
      },
      'reader.mode': { single: 'O singură pagină', continuous: 'Continuu' },
      'reader.zoom': {
        width: 'Potrivește pe lățime',
        height: 'Potrivește pe înălțime',
        page: 'Potrivește pagina',
        full: 'Dimensiune reală',
        custom: 'Zoom personalizat',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modificat',
    resetSection: 'Resetează această secțiune',
    resetAll: 'Resetează toate setările',
    resetAllQuestion: 'Readuci toate setările la valorile implicite?',
    reset: 'Resetează',
    cancel: 'Anulează',
    close: 'Închide',
    usageTitle: 'Spațiu folosit',
    usageLoading: 'Se calculează…',
    coverUsage: (count, size) => `Coperte: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Pagini despachetate: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Golește cache-ul de coperte',
    clearPages: 'Șterge paginile despachetate',
    cleared: 'Cache-ul a fost golit.',
    clearFailed: 'Cache-ul nu a putut fi golit.',
    clearWhileJob: 'Nu acum – se generează miniaturi.',
    defaultAppTitle: 'Aplicație implicită pentru benzi desenate',
    defaultAppIntroDirect:
      'Deschide fișierele cu benzi desenate (.cbz, .cbr, .cb7, .cbt) direct în Comic Commander, cu dublu clic.',
    defaultAppIntroWindows:
      'Înregistrează Comic Commander pentru fișierele cu benzi desenate (.cbz, .cbr, .cb7, .cbt). Dacă Windows a atribuit deja un format altei aplicații, se deschid Setările Windows ca să confirmi.',
    defaultAppUnavailable:
      'Aplicația implicită poate fi setată doar din aplicația instalată (nu dintr-o versiune locală de dezvoltare).',
    defaultAppFormatsLabel: 'Formate de benzi desenate',
    defaultAppLoading: 'Se verifică aplicația implicită actuală…',
    defaultAppLoadFailed: 'Aplicația implicită actuală nu a putut fi verificată.',
    defaultAppIsDefault: 'Aplicație implicită',
    defaultAppOther: (app) => `În prezent: ${app}`,
    defaultAppNotDefault: 'Nesetată',
    defaultAppUnknown: 'Necunoscută',
    defaultAppAllSet:
      'Comic Commander este aplicația implicită pentru toate formatele de benzi desenate.',
    defaultAppApplyAll: 'Setează pentru toate formatele',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Setează pentru # format selectat',
        few: 'Setează pentru # formate selectate',
        other: 'Setează pentru # de formate selectate',
      }),
    defaultAppOpenSettings: 'Setează din Setările Windows…',
    defaultAppSelectAll: 'Selectează tot',
    defaultAppRefresh: 'Verifică din nou',
    defaultAppApplied:
      'Comic Commander este acum aplicația implicită pentru formatele de benzi desenate selectate.',
    defaultAppOpenedSettings:
      'Înregistrat. Confirmă formatele de benzi desenate în Setările Windows – starea se actualizează când revii.',
    defaultAppCancelled: 'Anulat – aplicația implicită nu a fost schimbată.',
    defaultAppPartial: (failed) => `Unele formate nu au putut fi schimbate (${failed}).`,
    defaultAppFailed: (reason) => `Aplicația implicită nu a putut fi setată: ${reason}`,
    fileIntro:
      'Toate setările într-un singur fișier – ca să le păstrezi sau să le duci pe alt computer. Categoriile și pozițiile de citire nu sunt incluse.',
    fileIntroWeb:
      'Toate setările într-un singur fișier. Într-un browser, limba, culorile și cititorul țin de acest dispozitiv; limitele de cache țin de server.',
    export: 'Exportă…',
    import: 'Importă…',
    exported: (name) => `Salvat ca ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# setare a fost preluată.',
        few: '# setări au fost preluate.',
        other: '# de setări au fost preluate.',
      }),
    importReplaces: 'Importul înlocuiește setările actuale.',
    chooseFile: 'Fișier de setări',
    warning: {
      broken: (file) =>
        `Fișierul de setări era deteriorat și a fost pus deoparte${file ? ` (${file})` : ''}. Se folosesc valorile implicite.`,
      unreadable: 'Setările nu au putut fi citite. Modificările nu se salvează.',
      newer_version: 'Setările au fost scrise de o versiune mai nouă. Modificările nu se salvează.',
      invalid_value: (key) => `O valoare nevalidă a fost ignorată (${key}).`,
      unknown_dropped: 'O setare necunoscută a fost ignorată.',
      not_imported:
        '„Salvează copertele noi lângă cărți” nu se preia niciodată dintr-un fișier – dacă o vrei, activeaz-o aici.',
      other: 'A apărut o problemă cu setările.',
    },
    saveFailed: (reason) => `Setările nu au putut fi salvate: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Categorie',
    noCategory: 'Nicio categorie',
    manage: 'Gestionează categoriile…',
    importOld: 'Importă configurația veche…',
    rescan: 'Scanează din nou',
    cancel: 'Anulează',
    listLabel: 'Benzi desenate',
    books,
    updated: (ms, now) => `actualizat ${ago(ms, now)}`,
    refreshing: 'se actualizează…',
    stopInfo: 'Oprește citirea ComicInfo (continuă la următoarea scanare)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Se citesc seria, numărul și autorii din cărți (ComicInfo.xml) – ' +
      (left === null ? 'timpul rămas nu se știe încă' : `timp rămas: ${left}`),
    scanning: (bookCount, dirs) => `Se scanează… ${books(bookCount)} în ${folders(dirs)}`,
    cancelled: (count) =>
      `Scanare anulată – ${pick(count, {
        one: '# carte găsită',
        few: '# cărți găsite',
        other: '# de cărți găsite',
      })} până acum`,
    unreachable: (ms) => `Dosarul nu este accesibil – se afișează starea din ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# dosar legat omis',
        few: '# dosare legate omise',
        other: '# de dosare legate omise',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# dosar imposibil de citit',
        few: '# dosare imposibil de citit',
        other: '# de dosare imposibil de citit',
      }),
    truncated: 'Prea multe cărți – lista se oprește la 500.000.',
    noBooks: (exts) => `Nicio carte de tipul ${exts.join(' ')} în acest dosar.`,
    firstStartTitle: 'Încă nicio categorie',
    firstStartText:
      'O categorie este un dosar cu benzi desenate; este scanat cu toate subdosarele. Poți adăuga mai multe.',
    createCategory: 'Creează o categorie…',
    useComics: (dir) => `Folosește ${dir}`,
    editCategory: 'Editează categoria…',
    configBroken: 'Fișierul de categorii era deteriorat și a fost pus deoparte.',
    serverRestarted:
      'Serverul a fost repornit – copertele și paginile afișate aici nu mai sunt actuale.',
    reload: 'Reîncarcă',
    settingsProblem: 'Există o problemă cu setările.',
    openSettings: 'Deschide setările…',
  },
  grid: {
    gridLabel: 'Benzi desenate',
    filter: 'Filtru',
    filterPlaceholder: 'Filtru  (+cu  -fără  "la rând")',
    filterHint:
      'Cuvinte: cel puțin unul dintre ele. +cuvânt trebuie să apară, -cuvânt nu trebuie să apară. "mai multe cuvinte" (sau \'…\'): exact unul după altul.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Șterge filtrul',
    thumbSize: 'Mărimea copertelor',
    sort: 'Ordine',
    sortModes: {
      path: 'Dosar și nume',
      name: 'Numele fișierului',
      series: 'Serie și număr',
      date: 'Întâi cele mai noi',
      size: 'Întâi cele mai mari',
    },
    views: { flat: 'Toate cărțile', series: 'Serii', folders: 'Dosare' },
    viewLabel: 'Vizualizare',
    looks: { grid: 'Grilă', shelf: 'Raft' },
    lookLabel: 'Aspect',
    topOf: { flat: '', series: 'Toate seriile', folders: 'Toate dosarele' },
    levelNav: 'Nivel',
    groupLabel: (kind, name, count, total, read) => {
      const series = kind === 'series';
      const all = series
        ? pick(total, { one: '# volum', few: '# volume', other: '# de volume' })
        : books(total);
      const done = pick(read, {
        one: series ? '# citit' : '# citită',
        few: '# citite',
        other: '# citite',
      });
      return `${series ? 'Seria' : 'Dosarul'} ${name}, ${
        count === total ? all : `${n(count)} din ${all}`
      }${read ? `, ${done}` : ''}`;
    },
    groupMenu: (name) => `Acțiuni pentru ${name}`,
    openGroup: 'Deschide',
    readGroup: 'Citește prima necitită',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nume', folder: 'dosar' },
    toTop: 'La început',
    toBottom: 'La sfârșit',
    noMatch: 'Nicio carte nu corespunde filtrului.',
    focused: (name, pos, count) => `${name}, ${n(pos)} din ${n(count)}`,
    bookMenu: (name) => `Acțiuni pentru ${name}`,
    read: 'Citește',
    openExternal: 'Deschide cu aplicația implicită',
    download: 'Descarcă',
    reveal: reveal(),
    filterSeries: 'Filtrează seria',
    openFolder: 'Deschide dosarul',
    copyPath: 'Copiază calea',
    copied: 'Calea a fost copiată.',
    notCopied: 'Calea nu a putut fi copiată – browserele permit asta doar prin HTTPS.',
  },
  reader: {
    back: 'Înapoi la coperte',
    backKey: 'Esc',
    page: (page, count) => `Pagina ${page} din ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Mergi la pagină',
    loading: 'Se deschide cartea…',
    unpacking: 'Se despachetează…',
    modeSingle: 'O singură pagină (S)',
    modeContinuous: 'Continuu (S)',
    zoom: 'Zoom',
    zoomMode: 'Mod de zoom',
    fitWidth: 'Potrivește pe lățime',
    fitHeight: 'Potrivește pe înălțime',
    fitPage: 'Potrivește pagina',
    fullSize: 'Dimensiune reală',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalizat',
    zoomSlider: 'Arată glisorul de zoom',
    percent: (p) => `${p} %`,
    rotateLeft: 'Rotește la stânga',
    rotateRight: 'Rotește la dreapta',
    toolbarPinned: 'Arată mereu bara de instrumente',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Rotit cu ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'De la dreapta la stânga (M)',
    mangaFromInfo: 'De la dreapta la stânga – așa indică această carte (ComicInfo) (M)',
    fullscreen: 'Ecran complet (F11)',
    nextBook: 'Cartea următoare (])',
    prevBook: 'Cartea anterioară ([)',
    pageFailed: 'Această pagină nu poate fi afișată.',
    retry: 'Încearcă din nou',
    bookFailed: 'Această carte nu poate fi citită.',
    openExternal: 'Deschide cu aplicația implicită',
    download: 'Descarcă',
    readerLabel: (name) => `Cititor: ${name}`,
    firstOfList: 'Aceasta este prima carte din listă.',
    lastOfList: 'Aceasta este ultima carte din listă.',
  },
  menus: {
    menuBar: 'Meniu',
    file: 'Fișier',
    view: 'Vizualizare',
    category: 'Categorie',
    read: 'Citire',
    help: 'Ajutor',
    order: 'Ordine',
    zoom: 'Zoom',
    paletteTitle: 'Paleta de comenzi',
    palettePlaceholder: 'Scrie o comandă…',
    paletteEmpty: 'Nicio comandă nu se potrivește.',
    aboutTitle: 'Despre Comic Commander',
    aboutText:
      'Un browser de benzi desenate pentru CBZ, CBR, CB7, CBT și PDF – coperte în grilă, cu cititor integrat.',
    version: 'Versiune',
    platform: 'Platformă',
    license: 'Licență',
    licenseText: 'MIT',
    components: 'Componente',
    componentsText:
      'Componente open source și licențele lor: THIRD-PARTY-NOTICES.txt (livrat cu aplicația)',
    source: 'Cod sursă',
    close: 'Închide',
  },
  categories: {
    manageTitle: 'Gestionează categoriile',
    listLabel: 'Categorii',
    untitled: '(categorie nouă)',
    add: 'Adaugă',
    remove: 'Elimină',
    moveUp: 'Mută în sus',
    moveDown: 'Mută în jos',
    importOld: 'Importă configurația veche…',
    title: 'Titlu',
    titlePlaceholder: 'Dacă e gol, numele dosarului',
    folder: 'Dosar',
    folderPlaceholder: '/cale/spre/comics sau ~/Comics',
    folderPlaceholderWeb: 'Un dosar de pe server, de ex. /comics',
    choose: 'Alege…',
    extensions: 'Tipuri de fișiere',
    icon: 'Pictogramă',
    sizes: 'Mărimile miniaturilor',
    width: 'Lățime',
    height: 'Înălțime',
    suffix: 'Sufixul fișierului',
    suffixHint:
      'Sufixul vechilor fișiere cu miniaturi de lângă cărți, de ex. „_xl” pentru „Band_xl.jpg”.',
    defaultSize: 'Implicită',
    addSize: 'Adaugă o mărime',
    removeSize: 'Elimină mărimea',
    initialFilter: 'Filtru inițial',
    initialFilterHint: 'Se aplică la prima deschidere a categoriei.',
    empty: 'Încă nicio categorie. Adaugă una sau importă configurația vechiului Comic Commander.',
    save: 'Salvează',
    cancel: 'Anulează',
    discardQuestion: 'Renunți la modificări?',
    discard: 'Renunță',
    keepEditing: 'Continuă editarea',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Alege un dosar.';
        case 'no_extension':
          return 'Alege cel puțin un tip de fișier.';
        case 'no_size':
          return 'Este nevoie de cel puțin o mărime de miniatură.';
        case 'too_many_sizes':
          return 'Cel mult cinci mărimi de miniatură.';
        case 'size_out_of_range':
          return 'Mărimile trebuie să fie numere întregi între 32 și 2000 px.';
        case 'bad_suffix':
          return 'Sufixul nu poate conține / \\ : și are cel mult 20 de caractere.';
      }
    },
    importTitle: 'Importă configurația veche',
    importIntro: (file) => `Categorii găsite în ${file}:`,
    importNone: 'Fișierul nu conține nicio categorie utilizabilă.',
    importColTitle: 'Titlu',
    importColFolder: 'Dosar',
    importColTypes: 'Tipuri de fișiere',
    importColSizes: 'Mărimi',
    importColNotes: 'Observații',
    importSkipped: 'Neimportate:',
    importAdd: 'Adaugă selecția',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Dosarul nu a fost găsit (se importă totuși).';
        case 'unsupported_extension':
          return `Tipul de fișier ${note.detail ?? ''} nu este acceptat.`;
        case 'duplicate':
          return 'Există deja.';
        case 'invalid_dims':
          return `Mărimea ${note.detail ?? ''} este în afara intervalului 32–2000 px.`;
        case 'invalid_dir':
          return 'Dosarul nu are o cale absolută.';
        case 'no_extension':
          return 'Niciun tip de fișier acceptat.';
        case 'too_many':
          return 'S-a atins limita de 50 de categorii.';
      }
    },
  },
  folders: {
    label: 'Dosare de pe server',
    roots: 'Bibliotecă',
    listLabel: (path) => `Dosare în ${path}`,
    up: 'Un dosar mai sus',
    open: 'Deschide',
    use: 'Folosește acest dosar',
    close: 'Închide',
    loading: 'Se încarcă…',
    empty: 'Aici nu există dosare.',
    truncated: 'Se afișează doar primele 2.000 de dosare.',
  },
  jobs: {
    thumbsTitle: 'Generează miniaturi',
    thumbsIntro:
      'Creează copertele lipsă în toate mărimile, ca grila să se deruleze fără așteptare. Poți folosi aplicația în continuare și poți închide acest dialog.',
    scope: 'Categorii',
    allCategories: 'Toate categoriile',
    start: 'Pornește',
    pause: 'Întrerupe',
    resume: 'Continuă',
    cancel: 'Anulează',
    close: 'Închide',
    again: 'Încă o dată',
    counting: (found, existing) =>
      `Se numără… ${pick(found, {
        one: '# lipsește',
        few: '# lipsesc',
        other: '# lipsesc',
      })}, ${pick(existing, {
        one: '# există deja',
        few: '# există deja',
        other: '# există deja',
      })}`,
    progressLabel: 'Progres',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Create',
    skipped: 'Fără imagine',
    errors: 'Erori',
    elapsed: 'Timp scurs',
    remaining: 'Timp rămas',
    current: 'Acum',
    paused: 'Întrerupt',
    doneMessage: (count) =>
      pick(count, {
        one: '# miniatură a fost generată.',
        few: '# miniaturi au fost generate.',
        other: '# de miniaturi au fost generate.',
      }),
    cancelledMessage: (count) =>
      `Anulat – ${pick(count, {
        one: '# miniatură generată',
        few: '# miniaturi generate',
        other: '# de miniaturi generate',
      })} până acum.`,
    nothingToDo: 'Toate copertele există deja.',
    errorListTitle: (count) => `Cărți cu erori (${n(count)})`,
    toolbar: (percent) => `Miniaturi ${percent} %`,
    toolbarCounting: 'Miniaturi: se numără…',
    menuItem: 'Generează miniaturi…',
  },
  filing: {
    title: {
      imports: 'Importă cărți noi',
      loose: 'Grupează cărțile răzlețe',
      empty: 'Elimină dosarele goale',
      regroup: 'Regrupează cărțile',
    },
    intro: {
      imports: 'Se uită la cărțile din dosarul de import și propune un loc pentru fiecare.',
      loose:
        'Caută cărți aflate pe lângă dosarele bibliotecii sau cu fiecare volum într-un dosar propriu („Godzilla 01”, „Godzilla 02”) și propune un dosar.',
      empty: 'Caută dosare în care nu se află niciun fișier.',
      regroup:
        'Pune dosarele seriilor în altă ordine. Se mută dosare întregi, cu tot ce conțin; numele lor rămân.',
    },
    nothingChanges: 'Nu se schimbă nimic până nu spui tu.',
    importFolder: (dir) => `Dosar de import: ${dir}`,
    look: 'Verifică',
    lookAgain: 'Verifică din nou',
    lookCancelled: 'Anulat – nu s-a schimbat nimic.',
    keptPlan:
      'Acest plan a fost făcut înainte de încărcarea paginii. Verifică din nou ca să incluzi cărțile mai noi.',
    step: {
      listing: 'Se listează cărțile…',
      reading: 'Se citesc cărțile noi…',
      comparing: 'Se compară cu biblioteca…',
      planning: 'Se aleg dosarele…',
      folders: 'Se caută dosare goale…',
      filing: 'Se mută…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} din ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progres',
    paused: 'Întrerupt',
    pause: 'Întrerupe',
    resume: 'Continuă',
    cancel: 'Anulează',
    close: 'Închide',
    nothing: {
      imports: 'Dosarul de import nu conține nicio carte.',
      loose: 'Toate cărțile sunt în dosarele bibliotecii.',
      empty: 'Nu există dosare goale.',
      regroup: 'Toate dosarele de serii sunt deja în această ordine.',
    },
    layoutLabel: 'Dosare noi',
    layout: {
      auto: 'Ca în bibliotecă',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Fără dosare',
    },
    proposed: (shape) =>
      `Biblioteca nu are dosare din care să se deducă o ordine. Propunere: ${shape} – poți alege alta mai sus.`,
    order: (branches) => `Ordine recunoscută: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Exemplare noi ale cărților existente',
    discard: {
      delete: 'Șterge definitiv',
      move: 'Mută în dosarul de duplicate',
    },
    why: {
      new: 'Noi',
      copy: 'Deja în bibliotecă',
      better: 'Mai bune decât cele din bibliotecă',
      askCopy: 'Poate deja în bibliotecă',
      askBranch: 'Unde trebuie puse?',
      taken: 'Alt fișier are deja acest nume acolo',
      noSeries: 'Numele nu indică nicio serie',
      unreadable: 'Nu pot fi citite',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Iau locul celei vechi, care este mutată în dosarul de duplicate.',
      askCopy: 'Nu li se întâmplă nimic până nu alegi ceva.',
      askBranch: 'Nu li se întâmplă nimic până nu alegi ceva.',
      taken: 'Rămân unde sunt.',
      noSeries: 'Pune-le într-un dosar cu numele seriei și verifică din nou.',
      unreadable: 'Rămân unde sunt.',
    },
    needsDuplicates:
      'Doar un server cu un dosar de duplicate (CC_DUPLICATES_MOVE_DIR) poate înlocui o carte.',
    allTo: 'Toate acestea',
    pages,
    sameAs: (path) => `la fel ca ${path}`,
    maybeSameAs: (path) => `asemănătoare cu ${path}`,
    whatWith: (name) => `Ce se întâmplă cu ${name}`,
    stay: 'Las-o unde este',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (dosar nou)' : ''}`,
    discardIt: { delete: 'Șterge-o', move: 'La duplicate' },
    replaceIt: 'Înlocuiește-o pe cea veche',
    showMore: (count) => `Arată încă ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Încă # apare la următoarea verificare.',
        few: 'Încă # apar la următoarea verificare.',
        other: 'Încă # apar la următoarea verificare.',
      }),
    unseen: (count) =>
      `Nu se cunosc copertele pentru ${books(count)} din bibliotecă: un alt exemplar se recunoaște atunci doar după nume. „Generează miniaturi” ajută.`,
    mountPoints:
      'Și locul unei unități care nu este montată acum pare gol: verifică să nu fie vreunul în listă.',
    folderCount: (count) => `Goale, inclusiv dosarele goale din ele: ${folders(count)}`,
    emptyToo: 'Sunt eliminate și dosarele goale.',
    intoSeries: 'În dosarul seriei lor',
    merges: 'Dosare ale aceleiași serii',
    mergesHint:
      'Cărțile lor ajung într-un singur dosar; o carte al cărei nume de fișier este deja ocupat acolo rămâne pe loc.',
    nearly: 'Poate aceeași serie',
    seriesHint:
      'Alegeți cărțile unei serii și scrieți numele ei: ajung în dosarul ei – cel existent sau unul nou.',
    seriesName: 'Numele seriei',
    giveSeries: 'Atribuie',
    clearSeries: 'Anulează atribuirea',
    filterBooks: 'Filtrează cărțile',
    lastBooks: (count, when) => `Ultima rulare: ${books(count)}, ${when}.`,
    undoingBooks: 'Cărțile se întorc de unde le-a luat ultima rulare.',
    regroupHint: (command: string) =>
      `Cărțile aceleiași serii nu sunt adunate aici. De asta se ocupă „${command}”.`,
    areaLabel: 'Parte din bibliotecă',
    wholeCategory: 'Toată categoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ordine nouă',
    chooseShape: 'Alege',
    askShape: 'Alege noua ordine: apoi vezi lista dosarelor, înainte să se mute ceva.',
    lastRun: (count, area, shape, when) =>
      `Ultima rulare: ${folders(count)}${area ? ` din ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Mută înapoi…',
    undoing: 'Dosarele se întorc de unde le-a luat ultima rulare.',
    notBack: 'Nu muta înapoi',
    nothingBack: 'Nimic din ultima rulare nu poate fi mutat înapoi.',
    filterFolders: 'Filtrează dosarele',
    allFolders: 'Toate',
    moveFolder: (from, to) => `Mută ${from} în ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – acolo există deja ceva, așa că rămâne pe loc`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Niciun dosar selectat.' : `${folders(count)} cu ${books(bookCount)} de mutat`,
    regroupStays: 'Ce rămâne așa cum este',
    there: (count) =>
      pick(count, {
        one: '# dosar este deja la locul lui',
        few: '# dosare sunt deja la locul lor',
        other: '# de dosare sunt deja la locul lor',
      }),
    loose: (count) =>
      pick(count, {
        one: '# carte răzleață',
        few: '# cărți răzlețe',
        other: '# de cărți răzlețe',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# alt dosar',
        few: '# alte dosare',
        other: '# de alte dosare',
      })} cu ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: '# dosar de serie mutat.',
        few: '# dosare de serii mutate.',
        other: '# de dosare de serii mutate.',
      }),
    emptyGone: (count) => `Dosare goale eliminate: ${n(count)}.`,
    skippedFolders: (count) => `Lăsate unde erau: ${folders(count)}`,
    unknownFolder: 'Un dosar',
    folderBecause: {
      already_exists: 'Acolo există deja ceva cu acest nume.',
      not_found: 'Dosarul nu mai există.',
      plan_expired: 'Dosarul s-a schimbat de la verificare.',
      other_drive: 'Ar ajunge pe altă unitate – dosarele sunt doar mutate, niciodată copiate.',
      move_failed: 'Dosarul nu a putut fi mutat.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} de așezat${
              newFolders
                ? ` (${pick(newFolders, {
                    one: '# dosar nou',
                    few: '# dosare noi',
                    other: '# de dosare noi',
                  })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} de înlocuit` : '',
        stay
          ? pick(stay, {
              one: '# carte rămâne pe loc',
              few: '# cărți rămân pe loc',
              other: '# de cărți rămân pe loc',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# exemplar nou se șterge definitiv din dosarul de import.',
        few: '# exemplare noi se șterg definitiv din dosarul de import.',
        other: '# de exemplare noi se șterg definitiv din dosarul de import.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# exemplar nou se mută în dosarul de duplicate.',
        few: '# exemplare noi se mută în dosarul de duplicate.',
        other: '# de exemplare noi se mută în dosarul de duplicate.',
      }),
    apply: {
      books: 'Execută',
      regroup: 'Mută dosarele',
      back: 'Mută-le înapoi',
      folders: (count) => `Elimină ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# carte așezată',
          few: '# cărți așezate',
          other: '# de cărți așezate',
        }),
        replaced
          ? pick(replaced, { one: '# înlocuită', few: '# înlocuite', other: '# înlocuite' })
          : '',
        discarded
          ? pick(discarded, {
              one: '# exemplar îndepărtat',
              few: '# exemplare îndepărtate',
              other: '# de exemplare îndepărtate',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Eliminate: ${folders(count)}.`,
    foldersLeft: (count) => `Nu mai sunt goale, deci rămân: ${folders(count)}.`,
    stopped: 'Anulat – restul a rămas neatins.',
    coversLeft: (count) =>
      pick(count, {
        one: '# imagine de copertă nu a putut fi mutată împreună cu cartea.',
        few: '# imagini de copertă nu au putut fi mutate împreună cu cărțile.',
        other: '# de imagini de copertă nu au putut fi mutate împreună cu cărțile.',
      }),
    skipped: (count) => `Lăsate unde erau: ${books(count)}`,
    unknownBook: 'O carte',
    skippedBecause: {
      already_exists: 'Acolo există deja un fișier cu acest nume.',
      duplicate_changed: 'Fișierul s-a schimbat de la verificare sau nu este totuși un duplicat.',
      other_drive: 'Este pe altă unitate – fișierele sunt doar mutate, niciodată copiate.',
    },
    toolbar: (percent) => (percent === null ? 'Se așază cărțile…' : `Așezare ${percent} %`),
  },
  duplicates: {
    find: 'Caută duplicate…',
    findTitle: 'Caută duplicate',
    intro: (category) =>
      `Caută în „${category}” cărți care apar de două ori: același fișier, același volum în altă scanare, alt fișier sau alt format, ori același nume.`,
    noCategory: 'Deschide întâi o categorie cu cărți.',
    stages: 'Ce se caută',
    stageIdentical: 'Fișiere identice (mereu)',
    stageSimilar: 'Aceleași prime pagini în alt fișier sau format',
    stageScan: 'Același volum în altă scanare – compară toate paginile candidaților probabili',
    stageName: 'Același nume (Band 01 / Band 1) – o sugestie pe care o confirmi tu',
    markSimilar:
      'Marchează direct pentru eliminare exemplarele cu aceleași pagini (altfel, doar fișierele identice – pe celelalte le confirmi grup cu grup)',
    markScan:
      'Marchează și altă scanare a aceluiași volum când coincid cel puțin 90 % din pagini (doar în același dosar principal, niciodată cea cu pagini mai mari; o versiune alb-negru sau în altă limbă poate părea la fel)',
    scope: 'Unde se caută',
    scopeAll: (count) => `Toată categoria (${books(count)})`,
    scopePart: (name, count) => `Doar „${name}” (${books(count)})`,
    threshold: 'Cât de asemănătoare trebuie să fie primele pagini',
    thresholds: { strict: 'Foarte asemănătoare', normal: 'Normal', loose: 'Aproximativ' },
    rulesTitle: 'Ce exemplar rămâne',
    rulesHint: 'De sus în jos: decide prima regulă care deosebește exemplarele.',
    rule: {
      complete: 'Nu lipsește nicio pagină',
      noCopyName: 'Un nume fără „copie”',
      nameStyle: 'Stilul de nume preferat',
      format: 'Formatul preferat',
      resolution: 'Paginile mai mari (de la 15 %)',
      noExtras: 'Fără pagini în plus la început sau la sfârșit',
      pages: 'Mai multe pagini',
      shortestPath: 'Calea mai scurtă',
      largerFile: 'Fișierul mai mare',
      newest: 'Cel mai nou',
      oldest: 'Cel mai vechi',
      hasComicInfo: 'Cu ComicInfo',
      sameBytes: 'Primul dintre fișierele identice',
      preferred: 'Cel din bibliotecă',
    },
    nameStyle: 'Stilul numelor',
    nameStyles: {
      underscores: 'Cu liniuțe de subliniere (Asterix_01)',
      spaces: 'Cu spații (Asterix 01)',
    },
    ruleUp: (name) => `Mută „${name}” în sus`,
    ruleDown: (name) => `Mută „${name}” în jos`,
    formatOrder: 'Formate, întâi cel preferat',
    formatUp: (name) => `Preferă mai mult ${name}`,
    start: 'Caută',
    again: 'Caută din nou',
    pause: 'Întrerupe',
    resume: 'Continuă',
    cancel: 'Anulează',
    close: 'Închide',
    show: (count) => `Arată ${groups(count)}`,
    phase: {
      listing: 'Se listează cărțile…',
      hashing: 'Se compară fișierele…',
      fingerprinting: 'Se compară primele pagini…',
      scanning: 'Se compară toate paginile candidaților…',
      grouping: 'Se ordonează rezultatul…',
    },
    starting: 'Se pornește…',
    progressLabel: 'Progres',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Întrerupt',
    none: 'Nu s-au găsit duplicate.',
    found: (g, b) =>
      `${pick(g, {
        one: 'S-a găsit # grup',
        few: 'S-au găsit # grupuri',
        other: 'S-au găsit # de grupuri',
      })} cu ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} fără conținut verificat`] : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# carte nedeschisă',
                few: '# cărți nedeschise',
                other: '# de cărți nedeschise',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['nu s-au căutat alte scanări'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# carte necomparată pagină cu pagină',
                few: '# cărți necomparate pagină cu pagină',
                other: '# de cărți necomparate pagină cu pagină',
              }),
            ]
          : []),
      ];
      return `Căutarea a fost anulată – rezultatul nu este complet${parts.length ? `: ${parts.join(', ')}` : ''}. Dacă reiei căutarea, ea continuă de acolo.`;
    },
    duration: (time) => `Durată ${time}`,
    times: (no, of, time, left) =>
      `Faza ${n(no)} din ${n(of)} · Durată ${time}${left === null ? '' : ` · timp rămas în această fază: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'mai puțin de un minut';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `aprox. ${m} min` : m === 0 ? `aprox. ${h} h` : `aprox. ${h} h ${m} min`;
    },
    truncatedNote: 'Peste 200.000 de cărți – restul nu a fost verificat.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# carte nu a putut fi comparată după pagini',
        few: '# cărți nu au putut fi comparate după pagini',
        other: '# de cărți nu au putut fi comparate după pagini',
      })} (prima pagină are o singură culoare).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# carte nu a putut fi comparată pagină cu pagină',
        few: '# cărți nu au putut fi comparate pagină cu pagină',
        other: '# de cărți nu au putut fi comparate pagină cu pagină',
      })} (sub 5 pagini, prea mare sau deteriorată).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# carte nu a putut fi citită.',
        few: '# cărți nu au putut fi citite.',
        other: '# de cărți nu au putut fi citite.',
      }),
    cachePartly:
      'Căutarea nu a putut reține tot ce a citit – următoarea va citi din nou unele cărți.',
    cacheNone: 'Căutarea nu a putut salva ce a citit – următoarea o ia de la capăt.',
    toolbarDone: (g) => `Duplicate: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicate…'
        : `Duplicate ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicate · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} de eliminat din ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} la alegerea ta`,
    groupPlan: (remove, open) =>
      `1 rămâne, ${n(remove)} de eliminat${open ? `, ${n(open)} la alegerea ta` : ''}`,
    undecided: (count) => pick(count, { one: '# nedecis', few: '# nedecise', other: '# nedecise' }),
    groupsLabel: 'Grupuri',
    copiesLabel: (pos, count, kind) => `Grupul ${n(pos)} din ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'decis',
    groupUndecided: 'nedecis',
    groupNothing: 'nimic de eliminat',
    groupShown: 'doar informativ',
    onlyShown: (count) => `${n(count)} doar informativ`,
    kind: {
      identical: 'identice',
      scan: 'același volum',
      similar: 'aceleași prime pagini',
      contained: 'una inclusă în cealaltă',
      partial: 'parțial la fel',
      name: 'același nume',
    },
    state: {
      keep: 'Rămâne',
      remove: 'Se elimină',
      suggested: 'Un duplicat? – decizi tu',
      same: 'Același fișier (alt nume)',
      open: 'Nedecis',
      shown: 'Nu este un duplicat – doar informativ',
    },
    reason: (rule) => `motiv: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'ales de tine',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `în interior este ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} pe pagină`,
    brokenPages: (count) =>
      pick(count, {
        one: '# pagină nu poate fi citită',
        few: '# pagini nu pot fi citite',
        other: '# de pagini nu pot fi citite',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediană)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % din pagini sunt și în ${name === null ? 'exemplarul care rămâne' : `„${name}”`}`,
    containedIn: (name) => `inclus în „${name}”`,
    contains: (name) => `conține „${name}”`,
    samePages: 'toate paginile la fel',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} doar aici, ${AT[at]}`;
      if (mine === 0) {
        const missing = pick(theirs, {
          one: 'aici lipsește # pagină',
          few: 'aici lipsesc # pagini',
          other: 'aici lipsesc # de pagini',
        });
        return `${missing}, ${AT[at]}`;
      }
      if (mine === theirs) {
        const differ = pick(mine, {
          one: '# pagină diferită',
          few: '# pagini diferite',
          other: '# de pagini diferite',
        });
        return `${differ} ${AT[at]}`;
      }
      return `${pages(mine)} aici, ${n(theirs)} acolo, ${AT[at]}`;
    },
    moreGaps: (count) =>
      pick(count, {
        one: 'și încă # diferență',
        few: 'și încă # diferențe',
        other: 'și încă # de diferențe',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'referința' : `diferă cu ${d} din 64`),
    links: (count) =>
      pick(count, {
        one: '# nume pentru acest fișier',
        few: '# nume pentru acest fișier',
        other: '# de nume pentru acest fișier',
      }),
    keepThis: 'Păstrează-l pe acesta',
    mark: 'Elimină',
    unmark: 'Nu elimina',
    read: 'Citește',
    applyRules: 'Aplică regulile',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Curăță…' : `Curăță ${copies(count)} din ${groups(from)} (${bytes(size)})…`,
    more: 'Mai mult…',
    less: 'Mai puțin',
    advanced: 'Avansat: ce se caută și ce exemplar rămâne',
    script: 'Exportă un script…',
    rules: 'Reguli…',
    help: 'Enter păstrează un exemplar, Spațiu marchează unul, Delete curăță exemplarele marcate.',
    webNote:
      'Enter păstrează un exemplar, Spațiu marchează unul. Acest server nu are un dosar de duplicate: exportă un script și rulează-l chiar tu sau indică un dosar (ghidul serverului, „Cleaning up duplicates”).',
    empty: 'Nu mai sunt duplicate.',
    dedupeTitle: { trash: 'Curăță duplicatele', move: 'Mută în dosarul de duplicate' },
    wayLegend: 'Unde',
    wayTrash: 'În coșul de gunoi',
    wayMove: 'În dosarul de duplicate',
    wayFolder: (path) => `Dosar: ${path}`,
    wayNoFolder: 'Niciun dosar ales încă.',
    wayFolderHint:
      'Un dosar gol pe aceeași unitate. Calea de sub categorie se păstrează, scanările ocolesc dosarul, iar de golit îl golești tu.',
    chooseFolder: 'Alege un dosar…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# carte nu este inclusă',
        few: '# cărți nu sunt incluse',
        other: '# de cărți nu sunt incluse',
      })}: serverul mută doar exemplare cu exact aceiași octeți sau cu toate paginile la fel.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# imagine de copertă de lângă ele nu a putut fi mutată.',
        few: '# imagini de copertă de lângă ele nu au putut fi mutate.',
        other: '# de imagini de copertă de lângă ele nu au putut fi mutate.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} din ${groups(g)} ${pick(count, {
        one: 'ajunge',
        few: 'ajung',
        other: 'ajung',
      })} ${TO[way]} (${bytes(size)}), împreună cu imaginile de copertă de lângă ele. Fiecare fișier este verificat din nou chiar înainte – dacă s-a schimbat de la căutare, rămâne pe loc.`,
    dedupeKeep: 'rămâne',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grup fără decizie rămâne așa cum este.',
        few: '# grupuri fără decizie rămân așa cum sunt.',
        other: '# de grupuri fără decizie rămân așa cum sunt.',
      }),
    dedupePartial:
      'Căutarea a fost anulată: printre cărțile neverificate poate exista un exemplar mai bun.',
    dedupeConfirm: (count, way) => `Mută ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Nu s-a mutat nimic ${TO[way]}.`
        : `${pick(count, {
            one: '# carte mutată',
            few: '# cărți mutate',
            other: '# de cărți mutate',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Anulat – restul rămâne unde este.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# carte a rămas pe loc:',
        few: '# cărți au rămas pe loc:',
        other: '# de cărți au rămas pe loc:',
      }),
    scriptTitle: 'Exportă un script de curățare',
    scriptIntro: (count, size) =>
      `Un script shell pentru ${copies(count)} (${bytes(size)}) pe care îl citești și îl rulezi chiar tu, acolo unde se află biblioteca – Comic Commander nu îl rulează niciodată. La fiecare pas, fișierele sunt verificate din nou.`,
    scriptAction: 'Ce face scriptul',
    scriptMove: 'Mută exemplarele într-un dosar',
    scriptDelete: 'Șterge definitiv exemplarele',
    scriptTarget: 'Dosar pentru exemplare',
    scriptTargetHint:
      'Gol sau folosit deja pentru asta, cu numele pe care îl are unde rulează scriptul.',
    scriptReplace: 'Înlocuiește începutul căilor',
    scriptReplaceHint:
      'Când biblioteca are alt nume acolo unde rulează scriptul – într-un container /comics, pe gazdă /mnt/user/Comics.',
    scriptFrom: 'Începutul aici',
    scriptTo: 'Începutul acolo',
    scriptPreview: 'Primii pași',
    scriptPreviewing: 'Se creează previzualizarea…',
    scriptMaking: 'Se creează scriptul…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# cale începe altfel și rămâne așa cum este.',
        few: '# căi încep altfel și rămân așa cum sunt.',
        other: '# de căi încep altfel și rămân așa cum sunt.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        one: '# exemplar omis',
        few: '# exemplare omise',
        other: '# de exemplare omise',
      })}: numele cu caractere de control nu pot apărea într-un script.`,
    scriptSave: 'Salvează…',
    scriptDownload: 'Descarcă',
    scriptStore: 'Salvează pe server',
    scriptCopy: 'Copiază',
    scriptSaved: (name) => `Salvat: ${name}. Rulează-l cu: sh <fișier>`,
    scriptStored: (path) =>
      `Salvat: ${path} – aceasta este calea din container; pe gazdă, caută în dosarul asociat cu /config. Rulează-l acolo cu: sh <fișier>`,
    scriptCopied: 'Copiat.',
    scriptNotCopied: 'Copierea nu a reușit – folosește fișierul.',
  },
};

export default texts;
