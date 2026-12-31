import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import type { Texts } from '../texts';

// A noun stays in the singular after a number: no plural forms needed.
const books = (count: number) => `${n(count)} könyv`;
const folders = (count: number) => `${n(count)} mappa`;
const pages = (count: number) => `${n(count)} oldal`;
const groups = (count: number) => `${n(count)} csoport`;
const copies = (count: number) => `${n(count)} példány`;

const TO = { trash: 'a kukába', move: 'a duplikátummappába' };
const AT = { start: 'az elején', middle: 'a közepén', end: 'a végén' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Megjelenítés a Finderben';
    default:
      return 'Megjelenítés a fájlkezelőben';
  }
}

/** „az imént“, „3 perce“, „2 órája“, else date and time. */
function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'az imént';
  if (s < 3600) return `${Math.floor(s / 60)} perce`;
  if (s < 86400) return `${Math.floor(s / 3600)} órája`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `${i + 1}. kategória`]),
    ),
    'app.palette': 'Parancspaletta…',
    'app.manageCategories': 'Kategóriák kezelése…',
    'app.importConfig': 'Régi konfiguráció importálása…',
    'app.generateThumbs': 'Miniatűrök létrehozása…',
    'app.findDuplicates': 'Duplikátumok keresése…',
    'app.showDuplicates': 'Duplikátumok megjelenítése',
    'app.importBooks': 'Új képregények importálása…',
    'app.groupBooks': 'Különálló képregények csoportosítása…',
    'app.regroupBooks': 'Képregények átcsoportosítása…',
    'app.removeEmptyFolders': 'Üres mappák törlése…',
    'app.settings': 'Beállítások…',
    'app.defaultApp': 'Beállítás alapértelmezett képregényolvasóként…',
    'app.about': 'A Comic Commander névjegye',
    'app.quit': 'Kilépés',
    'app.rescan': 'Kategória újbóli beolvasása',
    'app.focusMenu': 'Menüsor',
    'view.focusFilter': 'Szűrő',
    'view.mode.flat': 'Nézet: minden könyv',
    'view.mode.series': 'Nézet: sorozatok',
    'view.mode.folders': 'Nézet: mappák',
    'view.look.grid': 'Megjelenés: rács',
    'view.look.shelf': 'Megjelenés: polc',
    'view.look.toggle': 'Váltás: rács / polc',
    'view.sizeUp': 'Nagyobb borítók',
    'view.sizeDown': 'Kisebb borítók',
    'view.sort.path': 'Sorrend: mappa és név',
    'view.sort.name': 'Sorrend: fájlnév',
    'view.sort.series': 'Sorrend: sorozat és szám',
    'view.sort.date': 'Sorrend: legújabb elöl',
    'view.sort.size': 'Sorrend: legnagyobb elöl',
    'view.toTop': 'Ugrás az elejére',
    'view.toBottom': 'Ugrás a végére',
    'grid.left': 'Kurzor balra',
    'grid.right': 'Kurzor jobbra',
    'grid.up': 'Kurzor fel',
    'grid.down': 'Kurzor le',
    'grid.pageUp': 'Egy oldallal feljebb',
    'grid.pageDown': 'Egy oldallal lejjebb',
    'grid.home': 'Első könyv',
    'grid.end': 'Utolsó könyv',
    'grid.read': 'Olvasás',
    'grid.menu': 'Műveletek a könyvvel…',
    'grid.escape': 'Szűrő törlése',
    'grid.levelUp': 'Egy szinttel feljebb',
    'book.openExternal': 'Megnyitás az alapértelmezett alkalmazással',
    'book.download': 'Letöltés',
    'book.reveal': reveal(),
    'book.filterSeries': 'Szűrés a sorozatra',
    'book.openFolder': 'Mappa megnyitása',
    'book.copyPath': 'Elérési út másolása',
    'reader.next': 'Következő oldal',
    'reader.prev': 'Előző oldal',
    'reader.right': 'Oldal jobbra',
    'reader.left': 'Oldal balra',
    'reader.first': 'Első oldal',
    'reader.last': 'Utolsó oldal',
    'reader.rightEnd': 'Utolsó oldal jobbra',
    'reader.leftEnd': 'Utolsó oldal balra',
    'reader.toggleMode': 'Egy oldal / folyamatos',
    'reader.zoom.width': 'Szélességhez igazítás',
    'reader.zoom.height': 'Magassághoz igazítás',
    'reader.zoom.page': 'Teljes oldal',
    'reader.zoom.full': 'Tényleges méret',
    'reader.zoom.next': 'Következő nagyítási mód',
    'reader.zoom.prev': 'Előző nagyítási mód',
    'reader.zoomIn': 'Nagyítás',
    'reader.zoomOut': 'Kicsinyítés',
    'reader.toggleZoomSlider': 'Nagyítási csúszka megjelenítése',
    'reader.rotateLeft': 'Forgatás balra',
    'reader.rotateRight': 'Forgatás jobbra',
    'reader.toggleToolbar': 'Mindig látható eszköztár',
    'reader.toggleRtl': 'Jobbról balra (manga)',
    'reader.fullscreen': 'Teljes képernyő',
    'reader.nextBook': 'Következő könyv',
    'reader.prevBook': 'Előző könyv',
    'reader.close': 'Vissza a borítókhoz',
  },
  errors: {
    not_found: 'A mappa nem létezik.',
    permission_denied: 'Hozzáférés megtagadva.',
    not_a_directory: 'Ez nem mappa.',
    invalid_path: 'Adjon meg egy abszolút elérési utat (vagy olyat, amely ~ jellel kezdődik).',
    no_home_directory: 'Nem sikerült megállapítani a saját mappája helyét.',
    io: 'A mappát nem sikerült beolvasni.',
    invalid_categories: 'A kategóriákat nem sikerült menteni – ellenőrizze a megadott adatokat.',
    invalid_legacy_config: 'Ez a fájl nem a régi Comic Commander konfigurációja.',
    unknown_category: 'Ez a kategória már nem létezik.',
    archive_error: 'A könyv sérült, vagy olyan formátumú, amely nem olvasható.',
    archive_too_large: 'A könyv túl nagy ahhoz, hogy biztonságosan be lehessen olvasni.',
    archive_encrypted: 'A könyv titkosítva van.',
    unsupported_format: 'Ez a könyvformátum még nem támogatott.',
    unsupported_image: 'A kép nem olvasható.',
    no_image: 'A könyv nem tartalmaz képet.',
    timeout: 'A könyv beolvasása túl sokáig tartott.',
    busy: 'Most túl sok a feladat – próbálja újra.',
    unknown_book: 'A könyv már nincs a listában – olvassa be újra a kategóriát.',
    program_not_found: 'A fájlkezelőt nem sikerült elindítani.',
    job_running: 'Ez a feladat már fut.',
    invalid_menu: 'A menüt nem sikerült felépíteni.',
    outside_library: 'A mappának a kiszolgáló gyűjteményén belül kell lennie.',
    invalid_settings: 'Ez a fájl nem a Comic Commander exportált beállításait tartalmazza.',
    duplicate_changed:
      'A fájl a keresés óta megváltozott, vagy mégsem pontos másolat – a helyén maradt.',
    trash_failed: 'A fájlt nem sikerült a kukába helyezni.',
    already_exists: 'A duplikátummappában már van ilyen nevű fájl.',
    other_drive:
      'A duplikátummappa másik meghajtón van – a fájlok csak áthelyezhetők, másolás soha nem történik.',
    read_only: 'A gyűjtemény csak olvasható: semmit sem lehet áthelyezni.',
    move_failed: 'A fájlt nem sikerült áthelyezni.',
    invalid_move_dir:
      'Ez a mappa nem alkalmas a duplikátumoknak. Válasszon egy üres mappát (vagy a korábbit), amely nem kategória, és nincs is benne kategória.',
    invalid_import_dir:
      'A kiszolgáló importmappája nem használható: léteznie kell, írhatónak kell lennie, és nem lehet benne kategória.',
    plan_expired: 'Ez a terv már nem érvényes – ellenőrizze újra.',
    old_set_aside:
      'A régi könyv a duplikátummappában van: az új nem tudta átvenni a helyét, és a régit nem sikerült visszahelyezni.',
    moved_partly:
      'A mappának csak egy részét sikerült áthelyezni: a többi még a régi helyén van. Nézze meg mindkettőt.',
    exports_full: 'A szkriptek mappája megtelt a kiszolgálón – töröljön belőle régieket.',
    export_too_large: 'A szkript túl nagy lenne. Előbb távolítsa el a példányok egy részét.',
    invalid_export: 'Adjon meg abszolút elérési utakat, például /mnt/user/Comics.',
    backend_unavailable: 'A háttérprogram nem válaszol.',
    unknown: 'Hiba történt.',
  },
  settings: {
    title: 'Beállítások',
    search: 'Keresés a beállításokban',
    searchPlaceholder: 'Keresés…',
    sectionsLabel: 'Szakaszok',
    sections: {
      general: 'Általános',
      grid: 'Borítók',
      reader: 'Olvasó',
      thumbs: 'Miniatűrök',
      storage: 'Gyorsítótár',
      file: 'Exportálás és importálás',
    },
    results: (count) => `${n(count)} beállítás található`,
    noResults: 'Nincs ilyen beállítás.',
    labels: {
      'general.language': 'Nyelv',
      'appearance.theme': 'Színséma',
      'grid.titles': 'Fájlnév megjelenítése minden borító alatt',
      'grid.look': 'Új kategória megjelenése',
      'grid.size': 'Borítóméret új kategóriában',
      'reader.mode': 'Oldalak',
      'reader.zoom': 'Nagyítás',
      'reader.rtl': 'Olvasás jobbról balra (manga)',
      'reader.preload': 'Előre betöltött oldalak',
      'reader.zoomSlider': 'Nagyítási csúszka megjelenítése',
      'reader.toolbarPinned': 'Mindig látható eszköztár',
      'thumbs.auto': 'Hiányzó borítók létrehozása minden beolvasás után',
      'thumbs.threads': 'Szálak a miniatűrök létrehozásához',
      'covers.readSidecars': 'A könyvek melletti miniatűrök használata',
      'covers.writeSidecars': 'Új borítók mentése a könyvek mellé',
      'covers.cacheLimitMb': 'Borítók gyorsítótára, legfeljebb (MB)',
      'reader.cacheLimitMb': 'Kicsomagolt oldalak, legfeljebb (MB)',
    },
    hints: {
      'general.language': 'Azonnal vált, újraindítás nélkül.',
      'appearance.theme':
        'A Sötét a régi Comic Commander sémája; a Papír és a Tus képregényekhez készült.',
      'grid.titles': '',
      'grid.look': 'A már megnyitott kategóriák megtartják saját megjelenésüket.',
      'grid.size': 'A már megnyitott kategóriák megtartják saját méretüket.',
      'reader.mode': 'Egyszerre egy oldal, vagy az összes oldal egymás alatt.',
      'reader.zoom': 'Mihez igazítsa az olvasó az oldalt. Az olvasó megjegyzi, amit ott választ.',
      'reader.rtl':
        'Azok a könyvek, amelyeknél ezt a ComicInfo jelzi, mindenképp jobbról balra olvashatók.',
      'reader.preload': 'Több oldallal gyorsabb a lapozás, de több memória kell hozzá.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Csendben fut a háttérben; kikapcsolva kíméli az akkumulátort és az alvó NAS-t.',
      'thumbs.threads':
        'A 0 a géphez illő számot választ (legfeljebb 4). Nagyobb értéknél egyszerre ennyi borító készül; ehhez több memória kell, és egyetlen merevlemezen lassabb is lehet.',
      'covers.readSidecars':
        'Például „Kötet.jpg” vagy „Kötet_xl.jpg”, amelyet a régi Comic Commander hagyott ott.',
      'covers.writeSidecars':
        'Alapesetben ki van kapcsolva: a Comic Commander semmit sem ír a képregénymappákba. Bekapcsolva minden új borítót a könyve mellé is elment („Kötet.cbz.jpg”) – meglévő fájlokat soha nem cserél le.',
      'covers.cacheLimitMb': 'Ha a gyorsítótár megtelik, először a legrégebbi borítók törlődnek.',
      'reader.cacheLimitMb':
        'A 7z és a tömör (solid) RAR könyvek oldalai olvasáshoz egyszer kicsomagolódnak.',
    },
    options: {
      'general.language': { system: 'A rendszer szerint' },
      'appearance.theme': {
        dark: 'Sötét',
        light: 'Világos',
        system: 'A rendszer szerint',
        paper: 'Papír',
        ink: 'Tus',
      },
      'grid.look': { grid: 'Rács', shelf: 'Polc' },
      'grid.size': {
        category: 'A kategória alapértelmezése',
        smallest: 'A legkisebb',
        largest: 'A legnagyobb',
      },
      'reader.mode': { single: 'Egy oldal', continuous: 'Folyamatos' },
      'reader.zoom': {
        width: 'Szélességhez igazítás',
        height: 'Magassághoz igazítás',
        page: 'Teljes oldal',
        full: 'Tényleges méret',
        custom: 'Egyéni nagyítás',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'módosítva',
    resetSection: 'Szakasz visszaállítása',
    resetAll: 'Minden beállítás visszaállítása',
    resetAllQuestion: 'Minden beállítást visszaállít az alapértelmezett értékre?',
    reset: 'Visszaállítás',
    cancel: 'Mégse',
    close: 'Bezárás',
    usageTitle: 'Használatban',
    usageLoading: 'Mérés…',
    coverUsage: (files, size) => `Borítók: ${n(files)} fájl, ${bytes(size)}`,
    pageUsage: (count, size) => `Kicsomagolt oldalak: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Borítók gyorsítótárának ürítése',
    clearPages: 'Kicsomagolt oldalak törlése',
    cleared: 'A gyorsítótár kiürült.',
    clearFailed: 'A gyorsítótárat nem sikerült kiüríteni.',
    clearWhileJob: 'Most nem lehet – éppen miniatűrök készülnek.',
    defaultAppTitle: 'Képregények alapértelmezett alkalmazása',
    defaultAppIntroDirect:
      'A képregényfájlok (.cbz, .cbr, .cb7, .cbt) dupla kattintásra közvetlenül a Comic Commanderben nyílnak meg.',
    defaultAppIntroWindows:
      'A Comic Commander regisztrálása képregényfájlokhoz (.cbz, .cbr, .cb7, .cbt). Ha a Windows egy formátumot már másik alkalmazáshoz rendelt, megnyílnak a Windows beállításai, ahol ezt jóváhagyhatja.',
    defaultAppUnavailable:
      'Az alapértelmezett alkalmazás csak a telepített alkalmazásban állítható be (helyi fejlesztői változatban nem).',
    defaultAppFormatsLabel: 'Képregényformátumok',
    defaultAppLoading: 'A jelenlegi alapértelmezett alkalmazás ellenőrzése…',
    defaultAppLoadFailed: 'A jelenlegi alapértelmezett alkalmazást nem sikerült ellenőrizni.',
    defaultAppIsDefault: 'Alapértelmezett alkalmazás',
    defaultAppOther: (app) => `Jelenleg: ${app}`,
    defaultAppNotDefault: 'Nincs beállítva',
    defaultAppUnknown: 'Ismeretlen',
    defaultAppAllSet: 'Minden képregényformátum alapértelmezett alkalmazása a Comic Commander.',
    defaultAppApplyAll: 'Beállítás minden képregényformátumhoz',
    defaultAppApplySelected: (count) => `Beállítás ${n(count)} kijelölt formátumhoz`,
    defaultAppOpenSettings: 'Beállítás a Windows beállításaiban…',
    defaultAppSelectAll: 'Összes kijelölése',
    defaultAppRefresh: 'Ellenőrzés újra',
    defaultAppApplied:
      'A kijelölt képregényformátumok alapértelmezett alkalmazása mostantól a Comic Commander.',
    defaultAppOpenedSettings:
      'Regisztrálva. Hagyja jóvá a képregényformátumokat a Windows beállításaiban – az állapot frissül, amikor visszatér.',
    defaultAppCancelled: 'Megszakítva – az alapértelmezett alkalmazás nem változott.',
    defaultAppPartial: (failed) => `Néhány formátumot nem sikerült módosítani (${failed}).`,
    defaultAppFailed: (reason) =>
      `Az alapértelmezett alkalmazást nem sikerült beállítani: ${reason}`,
    fileIntro:
      'Minden beállítás egyetlen fájlban – megőrzéshez vagy egy másik géphez. A kategóriák és az olvasási pozíciók nincsenek benne.',
    fileIntroWeb:
      'Minden beállítás egyetlen fájlban. Böngészőben a nyelv, a színek és az olvasó ehhez az eszközhöz tartozik, a gyorsítótár korlátai pedig a kiszolgálóhoz.',
    export: 'Exportálás…',
    import: 'Importálás…',
    exported: (name) => `Mentve ezen a néven: ${name}.`,
    imported: (count) => `${n(count)} beállítás átvéve.`,
    importReplaces: 'Az importálás lecseréli a jelenlegi beállításokat.',
    chooseFile: 'Beállításfájl',
    warning: {
      broken: (file) =>
        `A beállításfájl sérült volt, ezért félretettük${file ? ` (${file})` : ''}. Az alapértelmezett értékek érvényesek.`,
      unreadable: 'A beállításokat nem sikerült beolvasni. A módosítások nem mentődnek.',
      newer_version: 'A beállításokat egy újabb verzió írta. A módosítások nem mentődnek.',
      invalid_value: (key) => `Egy érvénytelen értéket elvetettünk (${key}).`,
      unknown_dropped: 'Egy ismeretlen beállítást elvetettünk.',
      not_imported:
        'Az „Új borítók mentése a könyvek mellé” beállítást soha nem vesszük át fájlból – ha szeretné, itt kapcsolja be.',
      other: 'Probléma adódott a beállításokkal.',
    },
    saveFailed: (reason) => `A beállításokat nem sikerült menteni: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategória',
    noCategory: 'Nincs kategória',
    manage: 'Kategóriák kezelése…',
    importOld: 'Régi konfiguráció importálása…',
    rescan: 'Beolvasás újra',
    cancel: 'Mégse',
    listLabel: 'Képregények',
    books,
    updated: (ms, now) => `frissítve ${ago(ms, now)}`,
    refreshing: 'frissítés…',
    stopInfo: 'A ComicInfo olvasásának leállítása (a következő beolvasáskor folytatódik)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      `Sorozat, szám és szerzők kiolvasása a könyvekből (ComicInfo.xml) – ${
        left === null ? 'a hátralévő idő még nem ismert' : `még ${left}`
      }`,
    scanning: (count, dirs) => `Beolvasás… ${books(count)} ${n(dirs)} mappában`,
    cancelled: (count) => `Beolvasás megszakítva – eddig ${books(count)} van meg`,
    unreachable: (ms) => `A mappa nem érhető el – a látható állapot ideje: ${dateTime(ms)}`,
    skippedDirLinks: (count) => `${n(count)} csatolt mappa kihagyva`,
    unreadableDirs: (count) => `${folders(count)} nem olvasható`,
    truncated: 'Túl sok a könyv – a lista 500 000 könyvnél véget ér.',
    noBooks: (exts) => `Ebben a mappában nincs ilyen típusú könyv: ${exts.join(' ')}`,
    firstStartTitle: 'Még nincs kategória',
    firstStartText:
      'A kategória egy képregényeket tartalmazó mappa; a program az összes almappájával együtt beolvassa. Többet is felvehet.',
    createCategory: 'Kategória létrehozása…',
    useComics: (dir) => `${dir} használata`,
    editCategory: 'Kategória szerkesztése…',
    configBroken: 'A kategóriafájl sérült volt, ezért félretettük.',
    serverRestarted: 'A kiszolgáló újraindult – az itt látható borítók és oldalak elavultak.',
    reload: 'Újratöltés',
    settingsProblem: 'Probléma adódott a beállításokkal.',
    openSettings: 'Beállítások megnyitása…',
  },
  grid: {
    gridLabel: 'Képregények',
    filter: 'Szűrő',
    filterPlaceholder: 'Szűrő  (+kell  -nem  "egymás után")',
    filterHint:
      'Szavak: legalább az egyik. A +szó kötelező, a -szó tilos. "több szó" (vagy \'…\'): pontosan egymás után.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Szűrő törlése',
    thumbSize: 'Borítóméret',
    sort: 'Sorrend',
    sortModes: {
      path: 'Mappa és név',
      name: 'Fájlnév',
      series: 'Sorozat és szám',
      date: 'Legújabb elöl',
      size: 'Legnagyobb elöl',
    },
    views: { flat: 'Minden könyv', series: 'Sorozatok', folders: 'Mappák' },
    viewLabel: 'Nézet',
    looks: { grid: 'Rács', shelf: 'Polc' },
    lookLabel: 'Megjelenés',
    topOf: { flat: '', series: 'Minden sorozat', folders: 'Minden mappa' },
    levelNav: 'Szint',
    groupLabel: (kind, name, count, total, read) => {
      const unit = kind === 'series' ? 'kötet' : 'könyv';
      return `${name} ${kind === 'series' ? 'sorozat' : 'mappa'}, ${
        count === total ? `${n(total)} ${unit}` : `${n(total)} ${unit}ből ${n(count)}`
      }${read ? `, ${n(read)} elolvasva` : ''}`;
    },
    groupMenu: (name) => `Műveletek: ${name}`,
    openGroup: 'Megnyitás',
    readGroup: 'Első olvasatlan olvasása',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'név', folder: 'mappa' },
    toTop: 'Ugrás az elejére',
    toBottom: 'Ugrás a végére',
    noMatch: 'Egyetlen könyv sem felel meg a szűrőnek.',
    focused: (name, pos, count) => `${name}, ${n(pos)} / ${n(count)}`,
    bookMenu: (name) => `Műveletek: ${name}`,
    read: 'Olvasás',
    openExternal: 'Megnyitás az alapértelmezett alkalmazással',
    download: 'Letöltés',
    reveal: reveal(),
    filterSeries: 'Szűrés a sorozatra',
    openFolder: 'Mappa megnyitása',
    copyPath: 'Elérési út másolása',
    copied: 'Elérési út másolva.',
    notCopied: 'Az elérési utat nem sikerült másolni – a böngésző ezt csak HTTPS-en engedi.',
  },
  reader: {
    back: 'Vissza a borítókhoz',
    backKey: 'Esc',
    page: (page, count) => `${page}. oldal, összesen ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Ugrás oldalra',
    loading: 'Könyv megnyitása…',
    unpacking: 'Kicsomagolás…',
    modeSingle: 'Egy oldal (S)',
    modeContinuous: 'Folyamatos (S)',
    zoom: 'Nagyítás',
    zoomMode: 'Nagyítási mód',
    fitWidth: 'Szélességhez igazítás',
    fitHeight: 'Magassághoz igazítás',
    fitPage: 'Teljes oldal',
    fullSize: 'Tényleges méret',
    fullSizeIcon: '1:1',
    custom: 'Egyéni nagyítás',
    zoomSlider: 'Nagyítási csúszka megjelenítése',
    percent: (p) => `${p}%`,
    rotateLeft: 'Forgatás balra',
    rotateRight: 'Forgatás jobbra',
    toolbarPinned: 'Mindig látható eszköztár',
    zoomIs: (label) => `Nagyítás: ${label}`,
    rotated: (deg) => `Elforgatva: ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Jobbról balra (M)',
    mangaFromInfo: 'Jobbról balra – a könyv így jelzi (ComicInfo) (M)',
    fullscreen: 'Teljes képernyő (F11)',
    nextBook: 'Következő könyv (])',
    prevBook: 'Előző könyv ([)',
    pageFailed: 'Ez az oldal nem jeleníthető meg.',
    retry: 'Újra',
    bookFailed: 'Ez a könyv nem olvasható.',
    openExternal: 'Megnyitás az alapértelmezett alkalmazással',
    download: 'Letöltés',
    readerLabel: (name) => `Olvasó: ${name}`,
    firstOfList: 'Ez a lista első könyve.',
    lastOfList: 'Ez a lista utolsó könyve.',
  },
  menus: {
    menuBar: 'Menü',
    file: 'Fájl',
    view: 'Nézet',
    category: 'Kategória',
    read: 'Olvasás',
    help: 'Súgó',
    order: 'Sorrend',
    zoom: 'Nagyítás',
    paletteTitle: 'Parancspaletta',
    palettePlaceholder: 'Írjon be egy parancsot…',
    paletteEmpty: 'Nincs ilyen parancs.',
    aboutTitle: 'A Comic Commander névjegye',
    aboutText:
      'Képregényböngésző CBZ, CBR, CB7, CBT és PDF fájlokhoz – borítók rácsban, beépített olvasóval.',
    version: 'Verzió',
    platform: 'Platform',
    license: 'Licenc',
    licenseText: 'MIT',
    components: 'Összetevők',
    componentsText:
      'Nyílt forráskódú összetevők és licenceik: THIRD-PARTY-NOTICES.txt (az alkalmazás része)',
    source: 'Forráskód',
    close: 'Bezárás',
  },
  categories: {
    manageTitle: 'Kategóriák kezelése',
    listLabel: 'Kategóriák',
    untitled: '(új kategória)',
    add: 'Hozzáadás',
    remove: 'Eltávolítás',
    moveUp: 'Mozgatás felfelé',
    moveDown: 'Mozgatás lefelé',
    importOld: 'Régi konfiguráció importálása…',
    title: 'Cím',
    titlePlaceholder: 'Ha üres: a mappa neve',
    folder: 'Mappa',
    folderPlaceholder: '/út/a/képregényekhez vagy ~/Comics',
    folderPlaceholderWeb: 'Mappa a kiszolgálón, pl. /comics',
    choose: 'Kiválasztás…',
    extensions: 'Fájltípusok',
    icon: 'Ikon',
    sizes: 'Miniatűrméretek',
    width: 'Szélesség',
    height: 'Magasság',
    suffix: 'Miniatűrfájl utótagja',
    suffixHint:
      'A könyvek melletti régi miniatűrfájlok utótagja, pl. „_xl” a „Kötet_xl.jpg” fájlhoz.',
    defaultSize: 'Alapértelmezett',
    addSize: 'Méret hozzáadása',
    removeSize: 'Méret eltávolítása',
    initialFilter: 'Kezdeti szűrő',
    initialFilterHint: 'A kategória első megnyitásakor érvényes.',
    empty:
      'Még nincs kategória. Adjon hozzá egyet, vagy importálja a régi Comic Commander konfigurációját.',
    save: 'Mentés',
    cancel: 'Mégse',
    discardQuestion: 'Elveti a módosításokat?',
    discard: 'Elvetés',
    keepEditing: 'Szerkesztés folytatása',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Válasszon egy mappát.';
        case 'no_extension':
          return 'Válasszon legalább egy fájltípust.';
        case 'no_size':
          return 'Legalább egy miniatűrméret szükséges.';
        case 'too_many_sizes':
          return 'Legfeljebb öt miniatűrméret adható meg.';
        case 'size_out_of_range':
          return 'A méret 32 és 2000 px közötti egész szám lehet.';
        case 'bad_suffix':
          return 'Az utótagban nem lehet / \\ : és legfeljebb 20 karakterből állhat.';
      }
    },
    importTitle: 'Régi konfiguráció importálása',
    importIntro: (file) => `Kategóriák ebben a fájlban: ${file}`,
    importNone: 'A fájl nem tartalmaz használható kategóriát.',
    importColTitle: 'Cím',
    importColFolder: 'Mappa',
    importColTypes: 'Fájltípusok',
    importColSizes: 'Méretek',
    importColNotes: 'Megjegyzések',
    importSkipped: 'Nem importált:',
    importAdd: 'Kijelöltek hozzáadása',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'A mappa nem található (ettől még importáljuk).';
        case 'unsupported_extension':
          return `Nem támogatott fájltípus: ${note.detail ?? ''}`;
        case 'duplicate':
          return 'Már létezik.';
        case 'invalid_dims':
          return `A méret nem esik 32 és 2000 px közé: ${note.detail ?? ''}`;
        case 'invalid_dir':
          return 'Nem abszolút elérési út.';
        case 'no_extension':
          return 'Nincs támogatott fájltípus.';
        case 'too_many':
          return 'Elérte az 50 kategóriás korlátot.';
      }
    },
  },
  folders: {
    label: 'Mappák a kiszolgálón',
    roots: 'Gyűjtemény',
    listLabel: (path) => `Mappák itt: ${path}`,
    up: 'Egy mappával feljebb',
    open: 'Megnyitás',
    use: 'Ennek a mappának a használata',
    close: 'Bezárás',
    loading: 'Betöltés…',
    empty: 'Itt nincsenek mappák.',
    truncated: 'Csak az első 2000 mappa látható.',
  },
  jobs: {
    thumbsTitle: 'Miniatűrök létrehozása',
    thumbsIntro:
      'Minden méretben létrehozza a hiányzó borítókat, hogy a rács várakozás nélkül görgethető legyen. Az alkalmazás közben is használható, ez az ablak pedig bezárható.',
    scope: 'Kategóriák',
    allCategories: 'Minden kategória',
    start: 'Indítás',
    pause: 'Szünet',
    resume: 'Folytatás',
    cancel: 'Mégse',
    close: 'Bezárás',
    again: 'Futtatás újra',
    counting: (found, existing) => `Számlálás… ${n(found)} hiányzik, ${n(existing)} már megvan`,
    progressLabel: 'Folyamat',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Létrehozva',
    skipped: 'Nincs kép',
    errors: 'Hibák',
    elapsed: 'Eltelt',
    remaining: 'Hátravan',
    current: 'Most',
    paused: 'Szünetel',
    doneMessage: (count) => `${n(count)} miniatűr készült el.`,
    cancelledMessage: (count) => `Megszakítva – eddig ${n(count)} készült el.`,
    nothingToDo: 'Már minden borító megvan.',
    errorListTitle: (count) => `Hibás könyvek (${n(count)})`,
    toolbar: (percent) => `Miniatűrök: ${percent}%`,
    toolbarCounting: 'Miniatűrök: számlálás…',
    menuItem: 'Miniatűrök létrehozása…',
  },
  filing: {
    title: {
      imports: 'Új képregények importálása',
      loose: 'Különálló képregények csoportosítása',
      empty: 'Üres mappák törlése',
      regroup: 'Képregények átcsoportosítása',
    },
    intro: {
      imports: 'Átnézi az importmappában lévő könyveket, és mindegyiknek helyet javasol.',
      loose:
        'Olyan könyveket keres, amelyek a gyűjtemény mappái mellett vannak, vagy kötetenként külön mappában („Godzilla 01”, „Godzilla 02”), és mappát javasol nekik.',
      empty: 'Olyan mappákat keres, amelyekben egyetlen fájl sincs.',
      regroup:
        'Más elrendezésbe teszi a sorozatok mappáit. Egész mappák kerülnek át, teljes tartalmukkal; a nevük nem változik.',
    },
    nothingChanges: 'Semmi sem változik, amíg jóvá nem hagyja.',
    importFolder: (dir) => `Importmappa: ${dir}`,
    look: 'Ellenőrzés',
    lookAgain: 'Ellenőrzés újra',
    lookCancelled: 'Megszakítva – semmi sem változott.',
    keptPlan:
      'Ez a terv még az oldal betöltése előtt készült. Ha az újabb könyveket is szeretné látni, ellenőrizze újra.',
    step: {
      listing: 'Könyvek listázása…',
      reading: 'Új könyvek beolvasása…',
      comparing: 'Összehasonlítás a gyűjteménnyel…',
      planning: 'Mappák kiválasztása…',
      folders: 'Üres mappák keresése…',
      filing: 'Áthelyezés…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} / ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Folyamat',
    paused: 'Szünetel',
    pause: 'Szünet',
    resume: 'Folytatás',
    cancel: 'Mégse',
    close: 'Bezárás',
    nothing: {
      imports: 'Az importmappában nincsenek könyvek.',
      loose: 'Minden könyv a gyűjtemény mappáiban van.',
      empty: 'Nincsenek üres mappák.',
      regroup: 'Már minden sorozatmappa ebben az elrendezésben van.',
    },
    layoutLabel: 'Új mappák',
    layout: {
      auto: 'Ahogy a gyűjteményben',
      letters2: 'a/ab/Sorozat',
      letters1: 'a/Sorozat',
      series: 'Sorozat',
      flat: 'Mappák nélkül',
    },
    proposed: (shape) =>
      `A gyűjteményben nincsenek mappák, amelyekből az elrendezés kiderülne. Javaslat: ${shape} – fent választhat másikat.`,
    order: (branches) => `Felismert elrendezés: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Már meglévő könyvek új példányai',
    discard: {
      delete: 'Végleges törlés',
      move: 'Áthelyezés a duplikátummappába',
    },
    why: {
      new: 'Új',
      copy: 'Már megvan a gyűjteményben',
      better: 'Jobb, mint ami a gyűjteményben van',
      askCopy: 'Talán már megvan a gyűjteményben',
      askBranch: 'Hová tartozik?',
      taken: 'Ott már másik fájl viseli ezt a nevet',
      noSeries: 'A névből nem derül ki a sorozat',
      unreadable: 'Nem olvasható',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Átveszik a régi könyv helyét, a régi pedig a duplikátummappába kerül.',
      askCopy: 'Semmi sem történik velük, amíg nem választ valamit.',
      askBranch: 'Semmi sem történik velük, amíg nem választ valamit.',
      taken: 'A helyükön maradnak.',
      noSeries: 'Tegye őket egy mappába, amelynek neve a sorozat neve, majd ellenőrizze újra.',
      unreadable: 'A helyükön maradnak.',
    },
    needsDuplicates:
      'Könyvet csak olyan kiszolgáló cserél le, amelynek van duplikátummappája (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Mindegyik',
    pages,
    sameAs: (path) => `ugyanaz, mint ${path}`,
    maybeSameAs: (path) => `hasonló, mint ${path}`,
    whatWith: (name) => `Mi történjen vele: ${name}`,
    stay: 'Maradjon a helyén',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (új mappa)' : ''}`,
    discardIt: { delete: 'Törlés', move: 'A duplikátumokhoz' },
    replaceIt: 'A régi lecserélése',
    showMore: (count) => `További ${n(count)} megjelenítése`,
    more: (count) => `További ${n(count)} a következő ellenőrzéskor kerül sorra.`,
    unseen: (count) =>
      `A gyűjtemény könyvei közül ${n(count)} borítója nem ismert: ezek másik példánya csak a nevéről ismerhető fel. A „Miniatűrök létrehozása” segít.`,
    mountPoints:
      'Az éppen nem csatlakoztatott meghajtó mappája is üresnek látszik: nézze át, nincs-e ilyen a listában.',
    folderCount: (count) => `Üres, a bennük lévő üres mappákkal együtt: ${folders(count)}`,
    emptyToo: 'Az üres mappák is törlődnek.',
    intoSeries: 'A sorozatuk mappájába',
    merges: 'Ugyanannak a sorozatnak a mappái',
    mergesHint:
      'Könyveik egy mappába kerülnek; az a könyv, amelynek a fájlneve ott már foglalt, a helyén marad.',
    nearly: 'Talán ugyanaz a sorozat',
    seriesHint:
      'Válassza ki egy sorozat könyveit, és írja be a nevét: a sorozat mappájába kerülnek – a meglévőbe vagy egy újba.',
    seriesName: 'A sorozat neve',
    giveSeries: 'Hozzárendelés',
    clearSeries: 'Hozzárendelés törlése',
    filterBooks: 'Könyvek szűrése',
    lastBooks: (count, when) => `Legutóbb: ${books(count)}, ${when}.`,
    undoingBooks: 'A könyvek visszakerülnek oda, ahonnan legutóbb átkerültek.',
    regroupHint: (command: string) =>
      `Ez nem gyűjti egybe az azonos sorozathoz tartozó könyveket. Arra a „${command}” parancs való.`,
    areaLabel: 'A gyűjtemény része',
    wholeCategory: 'A teljes kategória',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Új elrendezés',
    chooseShape: 'Válasszon',
    askShape:
      'Válassza ki az új elrendezést: ezután a mappák listája következik, és csak utána kerül át bármi.',
    lastRun: (count, area, shape, when) =>
      `Legutóbb: ${folders(count)}${area ? ` (${area})` : ''}, elrendezés: ${shape}, ${when}.`,
    undo: 'Visszavonás…',
    undoing: 'A mappák visszakerülnek oda, ahonnan legutóbb átkerültek.',
    notBack: 'Mégse vonja vissza',
    nothingBack: 'A legutóbbi áthelyezésből semmit sem lehet visszavonni.',
    filterFolders: 'Mappák szűrése',
    allFolders: 'Mind',
    moveFolder: (from, to) => `Áthelyezés: ${from} → ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – ott már van valami, ezért marad`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nincs kiválasztott mappa.'
        : `${folders(count)} áthelyezése, benne ${books(bookCount)}`,
    regroupStays: 'Ami változatlan marad',
    there: (count) => `${folders(count)} már jó helyen van`,
    loose: (count) => `${n(count)} különálló könyv`,
    others: (count, bookCount) => `${n(count)} másik mappa, benne ${books(bookCount)}`,
    regrouped: (count) => `${n(count)} sorozatmappa áthelyezve.`,
    emptyGone: (count) => `Törölt üres mappák: ${n(count)}.`,
    skippedFolders: (count) => `A helyén maradt: ${folders(count)}`,
    unknownFolder: 'Egy mappa',
    folderBecause: {
      already_exists: 'Ott már van valami ezzel a névvel.',
      not_found: 'A mappa már nincs meg.',
      plan_expired: 'A mappa az ellenőrzés óta megváltozott.',
      other_drive:
        'Másik meghajtóra kerülne – a mappák csak áthelyezhetők, másolás soha nem történik.',
      move_failed: 'A mappát nem sikerült áthelyezni.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} elhelyezése${newFolders ? ` (új: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} lecserélése` : '',
        stay ? `${books(stay)} marad` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) => `${n(count)} új példány véglegesen törlődik az importmappából.`,
    moves: (count) => `${n(count)} új példány a duplikátummappába kerül.`,
    apply: {
      books: 'Végrehajtás',
      regroup: 'Mappák áthelyezése',
      back: 'Visszahelyezés',
      folders: (count) => `${folders(count)} törlése`,
    },
    done: (filed, replaced, discarded) =>
      [
        `${books(filed)} elhelyezve`,
        replaced ? `${n(replaced)} lecserélve` : '',
        discarded ? `${copies(discarded)} elvetve` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Törölve: ${folders(count)}.`,
    foldersLeft: (count) => `Már nem üres, ezért marad: ${folders(count)}.`,
    stopped: 'Megszakítva – a többi érintetlen maradt.',
    coversLeft: (count) => `${n(count)} borítóképet nem sikerült velük együtt áthelyezni.`,
    skipped: (count) => `A helyén maradt: ${books(count)}`,
    unknownBook: 'Egy könyv',
    skippedBecause: {
      already_exists: 'Ott már van ilyen nevű fájl.',
      duplicate_changed: 'A fájl az ellenőrzés óta megváltozott, vagy mégsem másik példány.',
      other_drive: 'Másik meghajtón van – a fájlok csak áthelyezhetők, másolás soha nem történik.',
    },
    toolbar: (percent) => (percent === null ? 'Elhelyezés…' : `Elhelyezés: ${percent}%`),
  },
  duplicates: {
    find: 'Duplikátumok keresése…',
    findTitle: 'Duplikátumok keresése',
    intro: (category) =>
      `Olyan könyveket keres a(z) „${category}” kategóriában, amelyek többször is megvannak: ugyanaz a fájl, ugyanaz a kötet másik szkennelésben, fájlban vagy formátumban, vagy ugyanaz a név.`,
    noCategory: 'Előbb nyisson meg egy kategóriát, amelyben vannak könyvek.',
    stages: 'Mit keressen',
    stageIdentical: 'Azonos fájlok (mindig)',
    stageSimilar: 'Ugyanazok az első oldalak másik fájlban vagy formátumban',
    stageScan:
      'Ugyanaz a kötet másik szkennelésben – a lehetséges találatok minden oldalát összehasonlítja',
    stageName: 'Ugyanaz a név (Kötet 01 / Kötet 1) – javaslat, amelyet Ön hagy jóvá',
    markSimilar:
      'Az azonos oldalú példányok azonnali megjelölése eltávolításra (különben csak az azonos fájlok – a többit csoportonként hagyja jóvá)',
    markScan:
      'Ugyanazon kötet másik szkennelésének megjelölése is, ha az oldalak legalább 90%-a egyezik (csak ugyanazon a legfelső mappán belül, és soha nem a nagyobb oldalú; a fekete-fehér vagy más nyelvű kiadás ugyanolyannak látszhat)',
    scope: 'Hol keressen',
    scopeAll: (count) => `A teljes kategóriában (${books(count)})`,
    scopePart: (name, count) => `Csak itt: „${name}” (${books(count)})`,
    threshold: 'Mennyire hasonlítsanak az első oldalak',
    thresholds: { strict: 'Nagyon', normal: 'Közepesen', loose: 'Nagyjából' },
    rulesTitle: 'Melyik példány maradjon',
    rulesHint:
      'Fentről lefelé: az első olyan szabály dönt, amely különbséget talál a példányok között.',
    rule: {
      complete: 'Nem hiányzik oldala',
      noCopyName: 'Nincs „másolat” a nevében',
      nameStyle: 'Az előnyben részesített névstílus',
      format: 'Az előnyben részesített formátum',
      resolution: 'Nagyobb oldalak (15%-tól)',
      noExtras: 'Nincs plusz oldal az elején vagy a végén',
      pages: 'Több oldal',
      shortestPath: 'Rövidebb elérési út',
      largerFile: 'Nagyobb fájl',
      newest: 'A legújabb',
      oldest: 'A legrégebbi',
      hasComicInfo: 'Van benne ComicInfo',
      sameBytes: 'Az első az azonos fájlok közül',
      preferred: 'Amelyik a gyűjteményben van',
    },
    nameStyle: 'Névstílus',
    nameStyles: {
      underscores: 'Aláhúzásjellel (Asterix_01)',
      spaces: 'Szóközzel (Asterix 01)',
    },
    ruleUp: (name) => `Feljebb: „${name}”`,
    ruleDown: (name) => `Lejjebb: „${name}”`,
    formatOrder: 'Formátumok, elöl a legkedveltebb',
    formatUp: (name) => `${name} előrébb sorolása`,
    start: 'Keresés',
    again: 'Keresés újra',
    pause: 'Szünet',
    resume: 'Folytatás',
    cancel: 'Mégse',
    close: 'Bezárás',
    show: (count) => `${groups(count)} megjelenítése`,
    phase: {
      listing: 'Könyvek listázása…',
      hashing: 'Fájlok összehasonlítása…',
      fingerprinting: 'Első oldalak összehasonlítása…',
      scanning: 'A lehetséges találatok minden oldalának összehasonlítása…',
      grouping: 'Rendezés…',
    },
    starting: 'Indítás…',
    progressLabel: 'Folyamat',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Szünetel',
    none: 'Nem találhatók duplikátumok.',
    found: (g, b) => `${groups(g)} található, bennük ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} tartalma nincs összevetve`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} nincs megnyitva`] : []),
        ...(left.scanning === undefined ? ['más szkennelések nincsenek keresve'] : []),
        ...(left.scanning ? [`${books(left.scanning)} nincs oldalanként összehasonlítva`] : []),
      ];
      return `A keresést megszakították – az eredmény nem teljes${parts.length ? `: ${parts.join(', ')}` : ''}. Az újabb keresés innen folytatódik.`;
    },
    duration: (time) => `Időtartam: ${time}`,
    times: (no, of, time, left) =>
      `${n(no)}. szakasz, összesen ${n(of)} · Időtartam: ${time}${left === null ? '' : ` · ebben a szakaszban még ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'kevesebb mint egy perc';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `kb. ${m} perc` : m === 0 ? `kb. ${h} óra` : `kb. ${h} óra ${m} perc`;
    },
    truncatedNote: 'Több mint 200 000 könyv – a többit a keresés nem nézte meg.',
    notComparable: (count) =>
      `${n(count)} könyvet nem lehetett az oldalai alapján összehasonlítani (egyszínű címlap).`,
    scanNotComparable: (count) =>
      `${n(count)} könyvet nem lehetett oldalanként összehasonlítani (5-nél kevesebb oldal, túl nagy vagy sérült).`,
    failedBooks: (count) => `${n(count)} könyvet nem sikerült beolvasni.`,
    cachePartly:
      'A keresés nem tudott mindent megjegyezni, amit beolvasott – a következő néhány könyvet újra beolvas.',
    cacheNone: 'A keresés nem tudta elmenteni, amit beolvasott – a következő elölről kezdi.',
    toolbarDone: (g) => `Duplikátumok: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikátumok…'
        : `Duplikátumok: ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikátumok · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} eltávolítandó ${n(from)} csoportból (${bytes(size)})`,
    suggested: (count) => `${n(count)} az Ön döntésére vár`,
    groupPlan: (remove, open) =>
      `1 marad, ${n(remove)} eltávolítandó${open ? `, ${n(open)} az Ön döntésére vár` : ''}`,
    undecided: (count) => `${n(count)} eldöntetlen`,
    groupsLabel: 'Csoportok',
    copiesLabel: (pos, count, kind) => `${n(pos)}. csoport, összesen ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'eldöntve',
    groupUndecided: 'eldöntetlen',
    groupNothing: 'nincs mit eltávolítani',
    groupShown: 'csak tájékoztatásul',
    onlyShown: (count) => `${n(count)} csak tájékoztatásul`,
    kind: {
      identical: 'azonos',
      scan: 'ugyanaz a kötet',
      similar: 'azonos első oldalak',
      contained: 'egyik a másikban',
      partial: 'részben azonos',
      name: 'azonos név',
    },
    state: {
      keep: 'Marad',
      remove: 'Eltávolítandó',
      suggested: 'Másik példány? – Ön dönt',
      same: 'Ugyanaz a fájl (más néven)',
      open: 'Eldöntetlen',
      shown: 'Nem másik példány – csak tájékoztatásul',
    },
    reason: (rule) => `indok: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'Ön választotta',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `belül ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} oldalanként`,
    brokenPages: (count) => `${pages(count)} nem olvasható`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medián)`,
    cover: (share, name) =>
      `oldalainak ${n(Math.round(share * 100))}%-a megvan ${name === null ? 'a megtartott példányban is' : `itt is: „${name}”`}`,
    containedIn: (name) => `benne van ebben: „${name}”`,
    contains: (name) => `tartalmazza ezt: „${name}”`,
    samePages: 'minden oldal azonos',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} csak itt, ${AT[at]}`
        : mine === 0
          ? `itt hiányzik ${pages(theirs)} ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} eltér ${AT[at]}`
            : `itt ${pages(mine)}, ott ${n(theirs)}, ${AT[at]}`,
    moreGaps: (count) => `és még ${n(count)} eltérés`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'a viszonyítási alap' : `eltérés: ${d} / 64`),
    links: (count) => `ennek a fájlnak ${n(count)} neve van`,
    keepThis: 'Ez maradjon',
    mark: 'Eltávolítás',
    unmark: 'Mégse távolítsa el',
    read: 'Olvasás',
    applyRules: 'Szabályok alkalmazása',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Takarítás…'
        : `${copies(count)} eltakarítása ${n(from)} csoportból (${bytes(size)})…`,
    more: 'Több…',
    less: 'Kevesebb',
    advanced: 'Speciális: mit keressen, és melyik példány maradjon',
    script: 'Szkript exportálása…',
    rules: 'Szabályok…',
    help: 'Az Enter megtart egy példányt, a szóköz megjelöl egyet, a Delete eltakarítja a megjelölteket.',
    webNote:
      'Az Enter megtart egy példányt, a szóköz megjelöl egyet. Ennek a kiszolgálónak nincs duplikátummappája: exportáljon egy szkriptet, és futtassa saját maga, vagy adjon meg egy mappát (kiszolgáló-útmutató, „Cleaning up duplicates”).',
    empty: 'Nincs több duplikátum.',
    dedupeTitle: { trash: 'Duplikátumok eltakarítása', move: 'Áthelyezés a duplikátummappába' },
    wayLegend: 'Hová',
    wayTrash: 'A kukába',
    wayMove: 'A duplikátummappába',
    wayFolder: (path) => `Mappa: ${path}`,
    wayNoFolder: 'Még nincs kiválasztott mappa.',
    wayFolderHint:
      'Egy üres mappa ugyanazon a meghajtón. A kategórián belüli elérési út megmarad, a beolvasás kihagyja ezt a mappát, és Ön üríti ki.',
    chooseFolder: 'Mappa kiválasztása…',
    onlyCertain: (count) =>
      `${books(count)} kimarad: a kiszolgáló csak olyan példányokat helyez át, amelyeknek minden bájtja vagy minden oldala azonos.`,
    dedupeCovers: (count) =>
      `${n(count)} mellettük lévő borítóképet nem sikerült velük együtt áthelyezni.`,
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} ${n(g)} csoportból ${TO[way]} kerül (${bytes(size)}), a mellettük lévő borítóképekkel együtt. Közvetlenül előtte mindegyiket újra ellenőrizzük – ha egy fájl a keresés óta megváltozott, a helyén marad.`,
    dedupeKeep: 'marad',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) => `${groups(count)} döntés nélkül, változatlanul marad.`,
    dedupePartial: 'A keresést megszakították: a meg nem nézett könyvek között lehet jobb példány.',
    dedupeConfirm: (count, way) => `${copies(count)} áthelyezése ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Semmi sem került ${TO[way]}.`
        : `${books(count)} ${TO[way]} került (${bytes(size)}).`,
    dedupeCancelled: 'Megszakítva – a többi a helyén marad.',
    dedupeSkipped: (count) => `${books(count)} a helyén maradt:`,
    scriptTitle: 'Takarítószkript exportálása',
    scriptIntro: (count, size) =>
      `Shell-szkript ${n(count)} példányhoz (${bytes(size)}), amelyet Ön olvas el és futtat ott, ahol a gyűjtemény van – a Comic Commander soha nem futtatja. Minden lépés előtt újra ellenőrzi a fájlokat.`,
    scriptAction: 'Mit tegyen a szkript',
    scriptMove: 'Helyezze át a példányokat egy mappába',
    scriptDelete: 'Törölje véglegesen a példányokat',
    scriptTarget: 'Mappa a példányoknak',
    scriptTargetHint:
      'Üres vagy korábban már erre használt mappa, azzal az elérési úttal, amely a szkript futási helyén érvényes.',
    scriptReplace: 'Az elérési utak elejének cseréje',
    scriptReplaceHint:
      'Ha a gyűjtemény elérési útja más ott, ahol a szkript fut – a konténerben /comics, a gazdagépen /mnt/user/Comics.',
    scriptFrom: 'Kezdet itt',
    scriptTo: 'Kezdet ott',
    scriptPreview: 'Első lépések',
    scriptPreviewing: 'Előnézet készítése…',
    scriptMaking: 'Szkript készítése…',
    scriptUnmatched: (count) => `${n(count)} elérési út másképp kezdődik, és változatlan marad.`,
    scriptLeftOut: (count) =>
      `${copies(count)} kimaradt: a vezérlőkaraktert tartalmazó nevek nem szerepelhetnek szkriptben.`,
    scriptSave: 'Mentés…',
    scriptDownload: 'Letöltés',
    scriptStore: 'Mentés a kiszolgálóra',
    scriptCopy: 'Másolás',
    scriptSaved: (name) => `Mentve: ${name}. Futtatás: sh <fájl>`,
    scriptStored: (path) =>
      `Mentve: ${path} – ez a konténeren belüli elérési út; a gazdagépen a /config helyére csatolt mappában keresse. Futtatás ott: sh <fájl>`,
    scriptCopied: 'Másolva.',
    scriptNotCopied: 'A másolás nem sikerült – használja a fájlt.',
  },
};

export default texts;
