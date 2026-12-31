import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('ca');

const books = (count: number) =>
  pick(count, { one: '# llibre', many: '# de llibres', other: '# llibres' });
const folders = (count: number) =>
  pick(count, { one: '# carpeta', many: '# de carpetes', other: '# carpetes' });
const files = (count: number) =>
  pick(count, { one: '# fitxer', many: '# de fitxers', other: '# fitxers' });
const pages = (count: number) =>
  pick(count, { one: '# pàgina', many: '# de pàgines', other: '# pàgines' });
const groups = (count: number) =>
  pick(count, { one: '# grup', many: '# de grups', other: '# grups' });
const copies = (count: number) =>
  pick(count, { one: '# còpia', many: '# de còpies', other: '# còpies' });

const TO = { trash: 'a la paperera', move: 'a la carpeta de duplicats' };
const AT = { start: 'al principi', middle: 'al mig', end: 'al final' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Mostra al Finder';
    case 'explorer':
      return 'Mostra a l’Explorador';
    default:
      return 'Mostra al gestor de fitxers';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'ara mateix';
  if (s < 3600) return `fa ${Math.floor(s / 60)} min`;
  if (s < 86400) return `fa ${Math.floor(s / 3600)} h`;
  return `el ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoria ${i + 1}`]),
    ),
    'app.palette': 'Paleta d’ordres…',
    'app.manageCategories': 'Gestiona les categories…',
    'app.importConfig': 'Importa la configuració antiga…',
    'app.generateThumbs': 'Genera les miniatures…',
    'app.findDuplicates': 'Cerca duplicats…',
    'app.showDuplicates': 'Mostra els duplicats',
    'app.importBooks': 'Importa còmics nous…',
    'app.groupBooks': 'Agrupa els còmics solts…',
    'app.regroupBooks': 'Reagrupa els còmics…',
    'app.removeEmptyFolders': 'Elimina les carpetes buides…',
    'app.settings': 'Configuració…',
    'app.defaultApp': 'Aplicació per defecte per a còmics…',
    'app.about': 'Quant a Comic Commander',
    'app.quit': 'Surt',
    'app.rescan': 'Torna a analitzar la categoria',
    'app.focusMenu': 'Barra de menús',
    'view.focusFilter': 'Filtre',
    'view.mode.flat': 'Vista: tots els llibres',
    'view.mode.series': 'Vista: sèries',
    'view.mode.folders': 'Vista: carpetes',
    'view.look.grid': 'Aspecte: quadrícula',
    'view.look.shelf': 'Aspecte: prestatgeria',
    'view.look.toggle': 'Alterna quadrícula / prestatgeria',
    'view.sizeUp': 'Portades més grans',
    'view.sizeDown': 'Portades més petites',
    'view.sort.path': 'Ordre: carpeta i nom',
    'view.sort.name': 'Ordre: nom del fitxer',
    'view.sort.series': 'Ordre: sèrie i número',
    'view.sort.date': 'Ordre: primer els més nous',
    'view.sort.size': 'Ordre: primer els més grans',
    'view.toTop': 'Ves al principi',
    'view.toBottom': 'Ves al final',
    'grid.left': 'Cursor a l’esquerra',
    'grid.right': 'Cursor a la dreta',
    'grid.up': 'Cursor amunt',
    'grid.down': 'Cursor avall',
    'grid.pageUp': 'Pàgina amunt',
    'grid.pageDown': 'Pàgina avall',
    'grid.home': 'Primer llibre',
    'grid.end': 'Últim llibre',
    'grid.read': 'Llegeix',
    'grid.menu': 'Accions per al llibre…',
    'grid.escape': 'Esborra el filtre',
    'grid.levelUp': 'Puja un nivell',
    'book.openExternal': 'Obre amb l’aplicació per defecte',
    'book.download': 'Baixa',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtra la sèrie',
    'book.openFolder': 'Obre la carpeta',
    'book.copyPath': 'Copia el camí',
    'reader.next': 'Pàgina següent',
    'reader.prev': 'Pàgina anterior',
    'reader.right': 'Pàgina a la dreta',
    'reader.left': 'Pàgina a l’esquerra',
    'reader.first': 'Primera pàgina',
    'reader.last': 'Última pàgina',
    'reader.rightEnd': 'Última pàgina a la dreta',
    'reader.leftEnd': 'Última pàgina a l’esquerra',
    'reader.toggleMode': 'Pàgina única / contínua',
    'reader.zoom.width': 'Ajusta a l’amplada',
    'reader.zoom.height': 'Ajusta a l’alçada',
    'reader.zoom.page': 'Ajusta a la pàgina',
    'reader.zoom.full': 'Mida real',
    'reader.zoom.next': 'Mode de zoom següent',
    'reader.zoom.prev': 'Mode de zoom anterior',
    'reader.zoomIn': 'Amplia',
    'reader.zoomOut': 'Redueix',
    'reader.toggleZoomSlider': 'Mostra el control de zoom',
    'reader.rotateLeft': 'Gira a l’esquerra',
    'reader.rotateRight': 'Gira a la dreta',
    'reader.toggleToolbar': 'Mostra sempre la barra d’eines',
    'reader.toggleRtl': 'De dreta a esquerra (manga)',
    'reader.fullscreen': 'Pantalla completa',
    'reader.nextBook': 'Llibre següent',
    'reader.prevBook': 'Llibre anterior',
    'reader.close': 'Torna a les portades',
  },
  errors: {
    not_found: 'La carpeta no existeix.',
    permission_denied: 'S’ha denegat l’accés.',
    not_a_directory: 'Això no és una carpeta.',
    invalid_path: 'Introdueix un camí absolut (o un que comenci per ~).',
    no_home_directory: 'No s’ha pogut determinar la teva carpeta d’inici.',
    io: 'No s’ha pogut llegir la carpeta.',
    invalid_categories: 'No s’han pogut desar les categories: revisa les dades.',
    invalid_legacy_config: 'Aquest fitxer no és una configuració de l’antic Comic Commander.',
    unknown_category: 'Aquesta categoria ja no existeix.',
    archive_error: 'El llibre està malmès o té un format que no es pot llegir.',
    archive_too_large: 'El llibre és massa gran per llegir-lo amb seguretat.',
    archive_encrypted: 'El llibre està xifrat.',
    unsupported_format: 'Aquest format de llibre encara no és compatible.',
    unsupported_image: 'No es pot llegir la imatge.',
    no_image: 'El llibre no conté cap imatge.',
    timeout: 'La lectura del llibre ha trigat massa.',
    busy: 'Ara mateix hi ha massa feina: torna-ho a provar.',
    unknown_book: 'El llibre ja no és a la llista: torna a analitzar la categoria.',
    program_not_found: 'No s’ha pogut iniciar el gestor de fitxers.',
    job_running: 'Aquesta tasca ja s’està executant.',
    invalid_menu: 'No s’ha pogut crear el menú.',
    outside_library: 'La carpeta ha de ser dins de la biblioteca del servidor.',
    invalid_settings: 'Aquest fitxer no és una exportació de la configuració de Comic Commander.',
    duplicate_changed:
      'El fitxer ha canviat des de la cerca o, al capdavall, no és una còpia exacta: s’ha deixat on és.',
    trash_failed: 'No s’ha pogut moure el fitxer a la paperera.',
    already_exists: 'La carpeta de duplicats ja té un fitxer amb aquest nom.',
    other_drive:
      'La carpeta de duplicats és en una altra unitat: els fitxers només es mouen, no es copien mai.',
    read_only: 'La biblioteca és només de lectura: no es pot moure res.',
    move_failed: 'No s’ha pogut moure el fitxer.',
    invalid_move_dir:
      'Aquesta carpeta no pot rebre duplicats. Tria una carpeta buida (o la que ja feies servir) que no sigui una categoria ni en contingui cap.',
    invalid_import_dir:
      'No es pot fer servir la carpeta d’importació del servidor: ha d’existir, s’hi ha de poder escriure i no pot contenir cap categoria.',
    plan_expired: 'Aquest pla ja no és vàlid: torna a comprovar-ho.',
    old_set_aside:
      'El llibre antic és a la carpeta de duplicats: el nou no ha pogut ocupar el seu lloc i l’antic no s’ha pogut tornar a moure on era.',
    moved_partly:
      'Només s’ha pogut moure una part de la carpeta: la resta encara és al lloc antic. Revisa totes dues.',
    exports_full: 'La carpeta de scripts del servidor és plena: elimina’n els antics.',
    export_too_large: 'El script seria massa gran. Neteja primer una part de les còpies.',
    invalid_export: 'Introdueix camins absoluts, com ara /mnt/user/Comics.',
    backend_unavailable: 'El backend no respon.',
    unknown: 'Alguna cosa ha anat malament.',
  },
  settings: {
    title: 'Configuració',
    search: 'Cerca a la configuració',
    searchPlaceholder: 'Cerca…',
    sectionsLabel: 'Seccions',
    sections: {
      general: 'General',
      grid: 'Portades',
      reader: 'Lector',
      thumbs: 'Miniatures',
      storage: 'Memòria cau',
      file: 'Exportació i importació',
    },
    results: (count) =>
      pick(count, {
        one: 'S’ha trobat # opció',
        many: 'S’han trobat # d’opcions',
        other: 'S’han trobat # opcions',
      }),
    noResults: 'Cap opció no coincideix.',
    labels: {
      'general.language': 'Llengua',
      'appearance.theme': 'Esquema de colors',
      'grid.titles': 'Mostra el nom del fitxer sota cada portada',
      'grid.look': 'Aspecte d’una categoria nova',
      'grid.size': 'Mida de les portades d’una categoria nova',
      'reader.mode': 'Pàgines',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Llegeix de dreta a esquerra (manga)',
      'reader.preload': 'Pàgines carregades per avançat',
      'reader.zoomSlider': 'Mostra el control de zoom',
      'reader.toolbarPinned': 'Mostra sempre la barra d’eines',
      'thumbs.auto': 'Crea les portades que falten després de cada anàlisi',
      'thumbs.threads': 'Fils per generar les miniatures',
      'covers.readSidecars': 'Fes servir les miniatures que hi ha al costat dels llibres',
      'covers.writeSidecars': 'Desa les portades noves al costat dels llibres',
      'covers.cacheLimitMb': 'Memòria cau de portades, màxim (MB)',
      'reader.cacheLimitMb': 'Pàgines descomprimides, màxim (MB)',
    },
    hints: {
      'general.language': 'Canvia a l’instant, sense reiniciar.',
      'appearance.theme':
        'Fosc és l’esquema de l’antic Comic Commander; Paper i Tinta estan pensats per a còmics.',
      'grid.titles': '',
      'grid.look': 'Les categories que ja has obert conserven el seu aspecte.',
      'grid.size': 'Les categories que ja has obert conserven la seva mida.',
      'reader.mode': 'Una pàgina cada vegada o totes les pàgines l’una sota l’altra.',
      'reader.zoom': 'A què ajusta el lector una pàgina. El lector recorda el que hi triïs.',
      'reader.rtl':
        'Els llibres que ho indiquen a ComicInfo es llegeixen igualment de dreta a esquerra.',
      'reader.preload': 'Amb més pàgines es passa de pàgina més ràpid i es gasta més memòria.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Es fa discretament en segon pla; desactivat, estalvia bateria i no desperta el NAS.',
      'thumbs.threads':
        '0 tria un nombre adequat per a aquest ordinador (4 com a màxim). Un valor més alt crea més portades alhora; necessita més memòria i pot ser més lent en un sol disc dur.',
      'covers.readSidecars':
        'Fitxers com ara «Band.jpg» o «Band_xl.jpg» que hi va deixar l’antic Comic Commander.',
      'covers.writeSidecars':
        'Desactivat per defecte: Comic Commander no escriu res a les teves carpetes de còmics. Si l’actives, cada portada nova també es desa al costat del seu llibre («Band.cbz.jpg»); els fitxers existents no se substitueixen mai.',
      'covers.cacheLimitMb':
        'Quan la memòria cau és plena, primer s’eliminen les portades més antigues.',
      'reader.cacheLimitMb':
        'Les pàgines dels llibres 7z i RAR sòlid es descomprimeixen una vegada per llegir-les.',
    },
    options: {
      'general.language': { system: 'Com el sistema' },
      'appearance.theme': {
        dark: 'Fosc',
        light: 'Clar',
        system: 'Com el sistema',
        paper: 'Paper',
        ink: 'Tinta',
      },
      'grid.look': { grid: 'Quadrícula', shelf: 'Prestatgeria' },
      'grid.size': {
        category: 'La mida per defecte de la categoria',
        smallest: 'La més petita',
        largest: 'La més gran',
      },
      'reader.mode': { single: 'Pàgina única', continuous: 'Contínua' },
      'reader.zoom': {
        width: 'Ajusta a l’amplada',
        height: 'Ajusta a l’alçada',
        page: 'Ajusta a la pàgina',
        full: 'Mida real',
        custom: 'Zoom personalitzat',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modificat',
    resetSection: 'Restableix aquesta secció',
    resetAll: 'Restableix tota la configuració',
    resetAllQuestion: 'Vols restablir els valors per defecte de tota la configuració?',
    reset: 'Restableix',
    cancel: 'Cancel·la',
    close: 'Tanca',
    usageTitle: 'En ús',
    usageLoading: 'S’està calculant…',
    coverUsage: (count, size) => `Portades: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Pàgines descomprimides: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Buida la memòria cau de portades',
    clearPages: 'Elimina les pàgines descomprimides',
    cleared: 'S’ha buidat la memòria cau.',
    clearFailed: 'No s’ha pogut buidar la memòria cau.',
    clearWhileJob: 'Ara no: s’estan generant miniatures.',
    defaultAppTitle: 'Aplicació per defecte per a còmics',
    defaultAppIntroDirect:
      'Obre els fitxers de còmic (.cbz, .cbr, .cb7, .cbt) directament a Comic Commander quan hi facis doble clic.',
    defaultAppIntroWindows:
      'Registra Comic Commander per als fitxers de còmic (.cbz, .cbr, .cb7, .cbt). Si el Windows ja té un format assignat a una altra aplicació, s’obrirà la configuració del Windows perquè ho confirmis.',
    defaultAppUnavailable:
      'L’aplicació per defecte només es pot definir des de l’aplicació instal·lada (no des d’una versió de desenvolupament local).',
    defaultAppFormatsLabel: 'Formats de còmic',
    defaultAppLoading: 'S’està comprovant l’aplicació per defecte actual…',
    defaultAppLoadFailed: 'No s’ha pogut comprovar l’aplicació per defecte actual.',
    defaultAppIsDefault: 'Aplicació per defecte',
    defaultAppOther: (app) => `Actualment: ${app}`,
    defaultAppNotDefault: 'Sense definir',
    defaultAppUnknown: 'Desconeguda',
    defaultAppAllSet: 'Comic Commander és l’aplicació per defecte per a tots els formats de còmic.',
    defaultAppApplyAll: 'Defineix per a tots els formats de còmic',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Defineix per a # format seleccionat',
        many: 'Defineix per a # de formats seleccionats',
        other: 'Defineix per a # formats seleccionats',
      }),
    defaultAppOpenSettings: 'Defineix a la configuració del Windows…',
    defaultAppSelectAll: 'Selecciona-ho tot',
    defaultAppRefresh: 'Torna a comprovar',
    defaultAppApplied:
      'Ara Comic Commander és l’aplicació per defecte per als formats de còmic seleccionats.',
    defaultAppOpenedSettings:
      'Registrat. Confirma els formats de còmic a la configuració del Windows; l’estat s’actualitzarà quan tornis.',
    defaultAppCancelled: 'S’ha cancel·lat: l’aplicació per defecte no ha canviat.',
    defaultAppPartial: (failed) => `Alguns formats no s’han pogut canviar (${failed}).`,
    defaultAppFailed: (reason) => `No s’ha pogut definir l’aplicació per defecte: ${reason}`,
    fileIntro:
      'Tota la configuració en un sol fitxer, per desar-la o per dur-la a un altre ordinador. No inclou les categories ni les posicions de lectura.',
    fileIntroWeb:
      'Tota la configuració en un sol fitxer. En un navegador, la llengua, els colors i el lector pertanyen a aquest dispositiu; els límits de la memòria cau pertanyen al servidor.',
    export: 'Exporta…',
    import: 'Importa…',
    exported: (name) => `S’ha desat com a ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'S’ha importat # opció.',
        many: 'S’han importat # d’opcions.',
        other: 'S’han importat # opcions.',
      }),
    importReplaces: 'En importar, se substitueix la configuració actual.',
    chooseFile: 'Fitxer de configuració',
    warning: {
      broken: (file) =>
        `El fitxer de configuració estava malmès i s’ha apartat${file ? ` (${file})` : ''}. S’apliquen els valors per defecte.`,
      unreadable: 'No s’ha pogut llegir la configuració. Els canvis no es desen.',
      newer_version: 'La configuració es va crear amb una versió més nova. Els canvis no es desen.',
      invalid_value: (key) => `S’ha descartat un valor no vàlid (${key}).`,
      unknown_dropped: 'S’ha descartat una opció desconeguda.',
      not_imported:
        '«Desa les portades noves al costat dels llibres» no s’importa mai d’un fitxer: si ho vols, activa-ho aquí.',
      other: 'Hi ha hagut un problema amb la configuració.',
    },
    saveFailed: (reason) => `No s’ha pogut desar la configuració: ${reason}`,
    dismiss: 'D’acord',
  },
  category: {
    menuLabel: 'Categoria',
    noCategory: 'Cap categoria',
    manage: 'Gestiona les categories…',
    importOld: 'Importa la configuració antiga…',
    rescan: 'Torna a analitzar',
    cancel: 'Cancel·la',
    listLabel: 'Còmics',
    books,
    updated: (ms, now) => `actualitzat ${ago(ms, now)}`,
    refreshing: 's’està actualitzant…',
    stopInfo: 'Atura la lectura de ComicInfo (continuarà amb la pròxima anàlisi)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'S’estan llegint la sèrie, el número i els autors dels llibres (ComicInfo.xml) – ' +
      (left === null ? 'encara no se sap el temps restant' : `temps restant: ${left}`),
    scanning: (bookCount, dirs) => `S’està analitzant… ${books(bookCount)} en ${folders(dirs)}`,
    cancelled: (count) =>
      `Anàlisi cancel·lada – ${pick(count, {
        one: '# llibre trobat',
        many: '# de llibres trobats',
        other: '# llibres trobats',
      })} fins ara`,
    unreachable: (ms) => `No es pot accedir a la carpeta – es mostra l’estat del ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# carpeta enllaçada omesa',
        many: '# de carpetes enllaçades omeses',
        other: '# carpetes enllaçades omeses',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# carpeta il·legible',
        many: '# de carpetes il·legibles',
        other: '# carpetes il·legibles',
      }),
    truncated: 'Massa llibres: la llista s’atura a 500.000.',
    noBooks: (exts) => `No hi ha llibres dels tipus ${exts.join(' ')} en aquesta carpeta.`,
    firstStartTitle: 'Encara no hi ha cap categoria',
    firstStartText:
      'Una categoria és una carpeta amb còmics; s’analitza amb totes les subcarpetes. Pots afegir-ne diverses.',
    createCategory: 'Crea una categoria…',
    useComics: (dir) => `Fes servir ${dir}`,
    editCategory: 'Edita la categoria…',
    configBroken: 'El fitxer de categories estava malmès i s’ha apartat.',
    serverRestarted:
      'El servidor s’ha reiniciat: les portades i les pàgines que es mostren aquí són obsoletes.',
    reload: 'Torna a carregar',
    settingsProblem: 'Hi ha un problema amb la configuració.',
    openSettings: 'Obre la configuració…',
  },
  grid: {
    gridLabel: 'Còmics',
    filter: 'Filtre',
    filterPlaceholder: 'Filtre  (+amb  -sense  "seguides")',
    filterHint:
      'Paraules: almenys una. +paraula hi ha de ser, -paraula no hi pot ser. "diverses paraules" (o \'…\'): exactament l’una darrere l’altra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Esborra el filtre',
    thumbSize: 'Mida de les portades',
    sort: 'Ordre',
    sortModes: {
      path: 'Carpeta i nom',
      name: 'Nom del fitxer',
      series: 'Sèrie i número',
      date: 'Primer els més nous',
      size: 'Primer els més grans',
    },
    views: { flat: 'Tots els llibres', series: 'Sèries', folders: 'Carpetes' },
    viewLabel: 'Vista',
    looks: { grid: 'Quadrícula', shelf: 'Prestatgeria' },
    lookLabel: 'Aspecte',
    topOf: { flat: '', series: 'Totes les sèries', folders: 'Totes les carpetes' },
    levelNav: 'Nivell',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# volum', many: '# de volums', other: '# volums' })
          : books(total);
      const done = pick(read, { one: '# llegit', many: '# llegits', other: '# llegits' });
      return `${kind === 'series' ? 'Sèrie' : 'Carpeta'} ${name}, ${
        count === total ? all : `${n(count)} de ${all}`
      }${read ? `, ${done}` : ''}`;
    },
    groupMenu: (name) => `Accions per a ${name}`,
    openGroup: 'Obre',
    readGroup: 'Llegeix el primer no llegit',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nom', folder: 'carpeta' },
    toTop: 'Ves al principi',
    toBottom: 'Ves al final',
    noMatch: 'Cap llibre no coincideix amb el filtre.',
    focused: (name, pos, count) => `${name}, ${n(pos)} de ${n(count)}`,
    bookMenu: (name) => `Accions per a ${name}`,
    read: 'Llegeix',
    openExternal: 'Obre amb l’aplicació per defecte',
    download: 'Baixa',
    reveal: reveal(),
    filterSeries: 'Filtra la sèrie',
    openFolder: 'Obre la carpeta',
    copyPath: 'Copia el camí',
    copied: 'S’ha copiat el camí.',
    notCopied: 'No s’ha pogut copiar el camí: els navegadors només ho permeten amb HTTPS.',
  },
  reader: {
    back: 'Torna a les portades',
    backKey: 'Esc',
    page: (page, count) => `Pàgina ${page} de ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Ves a la pàgina',
    loading: 'S’està obrint el llibre…',
    unpacking: 'S’està descomprimint…',
    modeSingle: 'Pàgina única (S)',
    modeContinuous: 'Contínua (S)',
    zoom: 'Zoom',
    zoomMode: 'Mode de zoom',
    fitWidth: 'Ajusta a l’amplada',
    fitHeight: 'Ajusta a l’alçada',
    fitPage: 'Ajusta a la pàgina',
    fullSize: 'Mida real',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalitzat',
    zoomSlider: 'Mostra el control de zoom',
    percent: (p) => `${p} %`,
    rotateLeft: 'Gira a l’esquerra',
    rotateRight: 'Gira a la dreta',
    toolbarPinned: 'Mostra sempre la barra d’eines',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Girat ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'De dreta a esquerra (M)',
    mangaFromInfo: 'De dreta a esquerra: ho indica el llibre (ComicInfo) (M)',
    fullscreen: 'Pantalla completa (F11)',
    nextBook: 'Llibre següent (])',
    prevBook: 'Llibre anterior ([)',
    pageFailed: 'No es pot mostrar aquesta pàgina.',
    retry: 'Torna-ho a provar',
    bookFailed: 'No es pot llegir aquest llibre.',
    openExternal: 'Obre amb l’aplicació per defecte',
    download: 'Baixa',
    readerLabel: (name) => `Lector: ${name}`,
    firstOfList: 'Aquest és el primer llibre de la llista.',
    lastOfList: 'Aquest és l’últim llibre de la llista.',
  },
  menus: {
    menuBar: 'Menú',
    file: 'Fitxer',
    view: 'Visualització',
    category: 'Categoria',
    read: 'Lectura',
    help: 'Ajuda',
    order: 'Ordre',
    zoom: 'Zoom',
    paletteTitle: 'Paleta d’ordres',
    palettePlaceholder: 'Escriu una ordre…',
    paletteEmpty: 'Cap ordre no coincideix.',
    aboutTitle: 'Quant a Comic Commander',
    aboutText:
      'Un navegador de còmics per a CBZ, CBR, CB7, CBT i PDF: portades en quadrícula i lector integrat.',
    version: 'Versió',
    platform: 'Plataforma',
    license: 'Llicència',
    licenseText: 'MIT',
    components: 'Components',
    componentsText:
      'Components de codi obert i les seves llicències: THIRD-PARTY-NOTICES.txt (inclòs amb l’aplicació)',
    source: 'Codi font',
    close: 'Tanca',
  },
  categories: {
    manageTitle: 'Gestiona les categories',
    listLabel: 'Categories',
    untitled: '(categoria nova)',
    add: 'Afegeix',
    remove: 'Elimina',
    moveUp: 'Mou amunt',
    moveDown: 'Mou avall',
    importOld: 'Importa la configuració antiga…',
    title: 'Títol',
    titlePlaceholder: 'Si és buit, el nom de la carpeta',
    folder: 'Carpeta',
    folderPlaceholder: '/cami/als/comics o ~/Comics',
    folderPlaceholderWeb: 'Una carpeta del servidor, p. ex. /comics',
    choose: 'Tria…',
    extensions: 'Tipus de fitxer',
    icon: 'Icona',
    sizes: 'Mides de les miniatures',
    width: 'Amplada',
    height: 'Alçada',
    suffix: 'Sufix del fitxer',
    suffixHint:
      'Sufix dels fitxers de miniatura antics al costat dels llibres, p. ex. «_xl» per a «Band_xl.jpg».',
    defaultSize: 'Per defecte',
    addSize: 'Afegeix una mida',
    removeSize: 'Elimina la mida',
    initialFilter: 'Filtre inicial',
    initialFilterHint: 'S’aplica quan la categoria s’obre per primera vegada.',
    empty:
      'Encara no hi ha cap categoria. Afegeix-ne una o importa la configuració de l’antic Comic Commander.',
    save: 'Desa',
    cancel: 'Cancel·la',
    discardQuestion: 'Vols descartar els canvis?',
    discard: 'Descarta',
    keepEditing: 'Continua editant',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Tria una carpeta.';
        case 'no_extension':
          return 'Tria almenys un tipus de fitxer.';
        case 'no_size':
          return 'Cal almenys una mida de miniatura.';
        case 'too_many_sizes':
          return 'Com a màxim, cinc mides de miniatura.';
        case 'size_out_of_range':
          return 'Les mides han de ser nombres enters de 32 a 2000 px.';
        case 'bad_suffix':
          return 'El sufix no pot contenir / \\ : i té 20 caràcters com a màxim.';
      }
    },
    importTitle: 'Importa la configuració antiga',
    importIntro: (file) => `Categories trobades a ${file}:`,
    importNone: 'El fitxer no conté cap categoria utilitzable.',
    importColTitle: 'Títol',
    importColFolder: 'Carpeta',
    importColTypes: 'Tipus de fitxer',
    importColSizes: 'Mides',
    importColNotes: 'Notes',
    importSkipped: 'No importades:',
    importAdd: 'Afegeix les seleccionades',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'No s’ha trobat la carpeta (s’importa igualment).';
        case 'unsupported_extension':
          return `El tipus de fitxer ${note.detail ?? ''} no és compatible.`;
        case 'duplicate':
          return 'Ja existeix.';
        case 'invalid_dims':
          return `La mida ${note.detail ?? ''} és fora de l’interval 32–2000 px.`;
        case 'invalid_dir':
          return 'La carpeta no té un camí absolut.';
        case 'no_extension':
          return 'Cap tipus de fitxer compatible.';
        case 'too_many':
          return 'S’ha arribat al límit de 50 categories.';
      }
    },
  },
  folders: {
    label: 'Carpetes del servidor',
    roots: 'Biblioteca',
    listLabel: (path) => `Carpetes a ${path}`,
    up: 'Puja una carpeta',
    open: 'Obre',
    use: 'Fes servir aquesta carpeta',
    close: 'Tanca',
    loading: 'S’està carregant…',
    empty: 'Aquí no hi ha carpetes.',
    truncated: 'Només es mostren les primeres 2.000 carpetes.',
  },
  jobs: {
    thumbsTitle: 'Genera les miniatures',
    thumbsIntro:
      'Crea les portades que falten en totes les mides, perquè la quadrícula es desplaci sense esperes. Pots continuar fent servir l’aplicació i tancar aquest diàleg.',
    scope: 'Categories',
    allCategories: 'Totes les categories',
    start: 'Inicia',
    pause: 'Pausa',
    resume: 'Reprèn',
    cancel: 'Cancel·la',
    close: 'Tanca',
    again: 'Torna-hi',
    counting: (found, existing) =>
      `S’està comptant… ${pick(found, {
        one: 'en falta #',
        many: 'en falten #',
        other: 'en falten #',
      })}, ${pick(existing, {
        one: '# ja hi és',
        many: '# ja hi són',
        other: '# ja hi són',
      })}`,
    progressLabel: 'Progrés',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Creades',
    skipped: 'Sense imatge',
    errors: 'Errors',
    elapsed: 'Transcorregut',
    remaining: 'Restant',
    current: 'Ara',
    paused: 'En pausa',
    doneMessage: (count) =>
      pick(count, {
        one: 'S’ha generat # miniatura.',
        many: 'S’han generat # de miniatures.',
        other: 'S’han generat # miniatures.',
      }),
    cancelledMessage: (count) =>
      `Cancel·lat – ${pick(count, {
        one: '# miniatura generada',
        many: '# de miniatures generades',
        other: '# miniatures generades',
      })} fins ara.`,
    nothingToDo: 'Ja hi són totes les portades.',
    errorListTitle: (count) => `Llibres amb errors (${n(count)})`,
    toolbar: (percent) => `Miniatures ${percent} %`,
    toolbarCounting: 'Miniatures: s’està comptant…',
    menuItem: 'Genera les miniatures…',
  },
  filing: {
    title: {
      imports: 'Importa còmics nous',
      loose: 'Agrupa els còmics solts',
      empty: 'Elimina les carpetes buides',
      regroup: 'Reagrupa els còmics',
    },
    intro: {
      imports: 'Mira els llibres de la carpeta d’importació i proposa un lloc per a cadascun.',
      loose:
        'Cerca llibres que són al costat de les carpetes de la biblioteca, o amb cada volum en una carpeta pròpia («Godzilla 01», «Godzilla 02»), i proposa una carpeta.',
      empty: 'Cerca carpetes que no contenen cap fitxer.',
      regroup:
        'Posa les carpetes de les sèries en un altre ordre. Es mouen carpetes senceres, amb tot el que contenen; els noms no canvien.',
    },
    nothingChanges: 'No canvia res fins que tu ho diguis.',
    importFolder: (dir) => `Carpeta d’importació: ${dir}`,
    look: 'Comprova',
    lookAgain: 'Torna a comprovar',
    lookCancelled: 'S’ha cancel·lat: no ha canviat res.',
    keptPlan:
      'Aquest pla es va fer abans de carregar la pàgina. Torna a comprovar per incloure-hi els llibres més nous.',
    step: {
      listing: 'S’està fent la llista de llibres…',
      reading: 'S’estan llegint els llibres nous…',
      comparing: 'S’està comparant amb la biblioteca…',
      planning: 'S’estan triant les carpetes…',
      folders: 'S’estan cercant carpetes buides…',
      filing: 'S’està movent…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} de ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progrés',
    paused: 'En pausa',
    pause: 'Pausa',
    resume: 'Reprèn',
    cancel: 'Cancel·la',
    close: 'Tanca',
    nothing: {
      imports: 'La carpeta d’importació no conté cap llibre.',
      loose: 'Tots els llibres són a les carpetes de la biblioteca.',
      empty: 'No hi ha carpetes buides.',
      regroup: 'Totes les carpetes de sèries ja estan en aquest ordre.',
    },
    layoutLabel: 'Carpetes noves',
    layout: {
      auto: 'Com a la biblioteca',
      letters2: 'a/ab/Sèrie',
      letters1: 'a/Sèrie',
      series: 'Sèrie',
      flat: 'Sense carpetes',
    },
    proposed: (shape) =>
      `La biblioteca no té carpetes de les quals deduir un ordre. Proposta: ${shape} – pots triar-ne un altre a dalt.`,
    order: (branches) => `Ordre reconegut: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Còpies noves de llibres que ja hi són',
    discard: {
      delete: 'Suprimeix definitivament',
      move: 'Mou a la carpeta de duplicats',
    },
    why: {
      new: 'Nous',
      copy: 'Ja són a la biblioteca',
      better: 'Millors que els de la biblioteca',
      askCopy: 'Potser ja són a la biblioteca',
      askBranch: 'On van?',
      taken: 'Allà ja hi ha un altre fitxer amb aquest nom',
      noSeries: 'El nom no indica cap sèrie',
      unreadable: 'No es poden llegir',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ocupen el lloc de l’antic, que passa a la carpeta de duplicats.',
      askCopy: 'No se’n fa res mentre no triïs una opció.',
      askBranch: 'No se’n fa res mentre no triïs una opció.',
      taken: 'Es queden on són.',
      noSeries: 'Posa’ls en una carpeta amb el nom de la sèrie i torna a comprovar.',
      unreadable: 'Es queden on són.',
    },
    needsDuplicates:
      'Només un servidor amb una carpeta de duplicats (CC_DUPLICATES_MOVE_DIR) pot substituir un llibre.',
    allTo: 'Tots aquests',
    pages,
    sameAs: (path) => `igual que ${path}`,
    maybeSameAs: (path) => `semblant a ${path}`,
    whatWith: (name) => `Què se’n fa de ${name}`,
    stay: 'Deixa’l on és',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (carpeta nova)' : ''}`,
    discardIt: { delete: 'Suprimeix-lo', move: 'Als duplicats' },
    replaceIt: 'Substitueix l’antic',
    showMore: (count) => `Mostra’n ${n(count)} més`,
    more: (count) =>
      pick(count, {
        one: 'N’hi ha # més, que sortirà a la pròxima comprovació.',
        many: 'N’hi ha # més, que sortiran a la pròxima comprovació.',
        other: 'N’hi ha # més, que sortiran a la pròxima comprovació.',
      }),
    unseen: (count) =>
      `No es coneixen les portades de ${books(count)} de la biblioteca: una còpia només s’hi reconeix pel nom. «Genera les miniatures» hi ajuda.`,
    mountPoints:
      'El lloc d’una unitat que ara no està muntada també sembla buit: comprova que no n’hi hagi cap a la llista.',
    folderCount: (count) =>
      `Buides, comptant-hi les carpetes buides que contenen: ${folders(count)}`,
    emptyToo: 'Les carpetes buides també s’eliminen.',
    intoSeries: 'A la carpeta de la seva sèrie',
    merges: 'Carpetes de la mateixa sèrie',
    mergesHint:
      'Els seus llibres van a una sola carpeta; un llibre el nom de fitxer del qual ja hi és ocupat es queda on és.',
    nearly: 'Potser la mateixa sèrie',
    seriesHint:
      'Trieu els llibres d’una sèrie i escriviu-ne el nom: van a la seva carpeta, la que ja hi ha o una de nova.',
    seriesName: 'Nom de la sèrie',
    giveSeries: 'Assigna',
    clearSeries: 'Desfés l’assignació',
    filterBooks: 'Filtra els llibres',
    lastBooks: (count, when) => `Última execució: ${books(count)}, ${when}.`,
    undoingBooks: 'Els llibres tornen al lloc d’on els va treure l’última execució.',
    regroupHint: (command: string) =>
      `Els llibres d’una mateixa sèrie no s’ajunten aquí. Això ho fa «${command}».`,
    areaLabel: 'Part de la biblioteca',
    wholeCategory: 'Tota la categoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ordre nou',
    chooseShape: 'Tria una opció',
    askShape: 'Tria l’ordre nou: després veuràs la llista de carpetes, abans que es mogui res.',
    lastRun: (count, area, shape, when) =>
      `Última execució: ${folders(count)}${area ? ` de ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Desfés…',
    undoing: 'Les carpetes tornen al lloc d’on les va treure l’última execució.',
    notBack: 'No ho desfacis',
    nothingBack: 'No es pot desfer res de l’última execució.',
    filterFolders: 'Filtra les carpetes',
    allFolders: 'Totes',
    moveFolder: (from, to) => `Mou ${from} a ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – allà ja hi ha alguna cosa, així que es queda on és`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'No hi ha cap carpeta seleccionada.'
        : `${folders(count)} amb ${books(bookCount)} per moure`,
    regroupStays: 'El que es queda com està',
    there: (count) =>
      pick(count, {
        one: '# carpeta ja és al seu lloc',
        many: '# de carpetes ja són al seu lloc',
        other: '# carpetes ja són al seu lloc',
      }),
    loose: (count) =>
      pick(count, {
        one: '# llibre solt',
        many: '# de llibres solts',
        other: '# llibres solts',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# carpeta més',
        many: '# de carpetes més',
        other: '# carpetes més',
      })} amb ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'S’ha mogut # carpeta de sèrie.',
        many: 'S’han mogut # de carpetes de sèries.',
        other: 'S’han mogut # carpetes de sèries.',
      }),
    emptyGone: (count) => `Carpetes buides eliminades: ${n(count)}.`,
    skippedFolders: (count) => `S’han quedat on eren: ${folders(count)}`,
    unknownFolder: 'Una carpeta',
    folderBecause: {
      already_exists: 'Allà ja hi ha alguna cosa amb aquest nom.',
      not_found: 'La carpeta ja no hi és.',
      plan_expired: 'La carpeta ha canviat des de la comprovació.',
      other_drive:
        'Aniria a parar a una altra unitat: les carpetes només es mouen, no es copien mai.',
      move_failed: 'No s’ha pogut moure la carpeta.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} per col·locar${
              newFolders
                ? ` (${pick(newFolders, {
                    one: '# carpeta nova',
                    many: '# de carpetes noves',
                    other: '# carpetes noves',
                  })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} per substituir` : '',
        stay
          ? pick(stay, {
              one: '# llibre es queda on és',
              many: '# de llibres es queden on són',
              other: '# llibres es queden on són',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# còpia nova se suprimeix definitivament de la carpeta d’importació.',
        many: '# de còpies noves se suprimeixen definitivament de la carpeta d’importació.',
        other: '# còpies noves se suprimeixen definitivament de la carpeta d’importació.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# còpia nova passa a la carpeta de duplicats.',
        many: '# de còpies noves passen a la carpeta de duplicats.',
        other: '# còpies noves passen a la carpeta de duplicats.',
      }),
    apply: {
      books: 'Executa',
      regroup: 'Mou les carpetes',
      back: 'Torna-les al seu lloc',
      folders: (count) => `Elimina ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# llibre col·locat',
          many: '# de llibres col·locats',
          other: '# llibres col·locats',
        }),
        replaced
          ? pick(replaced, {
              one: '# substituït',
              many: '# substituïts',
              other: '# substituïts',
            })
          : '',
        discarded
          ? pick(discarded, {
              one: '# còpia descartada',
              many: '# de còpies descartades',
              other: '# còpies descartades',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) =>
      pick(count, {
        one: 'S’ha eliminat # carpeta.',
        many: 'S’han eliminat # de carpetes.',
        other: 'S’han eliminat # carpetes.',
      }),
    foldersLeft: (count) => `Ja no són buides i, per tant, es conserven: ${folders(count)}.`,
    stopped: 'S’ha cancel·lat: la resta no s’ha tocat.',
    coversLeft: (count) =>
      pick(count, {
        one: '# imatge de portada no s’ha pogut moure amb el llibre.',
        many: '# d’imatges de portada no s’han pogut moure amb els llibres.',
        other: '# imatges de portada no s’han pogut moure amb els llibres.',
      }),
    skipped: (count) => `S’han quedat on eren: ${books(count)}`,
    unknownBook: 'Un llibre',
    skippedBecause: {
      already_exists: 'Allà ja hi ha un fitxer amb aquest nom.',
      duplicate_changed:
        'El fitxer ha canviat des de la comprovació o, al capdavall, no és una còpia.',
      other_drive: 'És en una altra unitat: els fitxers només es mouen, no es copien mai.',
    },
    toolbar: (percent) => (percent === null ? 'S’està col·locant…' : `Col·locació ${percent} %`),
  },
  duplicates: {
    find: 'Cerca duplicats…',
    findTitle: 'Cerca duplicats',
    intro: (category) =>
      `Cerca llibres de «${category}» que hi són dues vegades: el mateix fitxer, el mateix volum en un altre escaneig, fitxer o format, o el mateix nom.`,
    noCategory: 'Obre primer una categoria amb llibres.',
    stages: 'Què s’ha de cercar',
    stageIdentical: 'Fitxers idèntics (sempre)',
    stageSimilar: 'Les mateixes primeres pàgines en un altre fitxer o format',
    stageScan:
      'El mateix volum en un altre escaneig: compara totes les pàgines dels candidats probables',
    stageName: 'El mateix nom (Band 01 / Band 1): un suggeriment que has de confirmar',
    markSimilar:
      'Marca directament per eliminar les còpies amb les mateixes pàgines (si no, només els fitxers idèntics; la resta la confirmes grup per grup)',
    markScan:
      'Marca també un altre escaneig del mateix volum quan coincideixin almenys el 90 % de les pàgines (només dins de la mateixa carpeta principal i mai el que té les pàgines més grans; una versió en blanc i negre o en una altra llengua pot semblar igual)',
    scope: 'On s’ha de cercar',
    scopeAll: (count) => `Tota la categoria (${books(count)})`,
    scopePart: (name, count) => `Només «${name}» (${books(count)})`,
    threshold: 'Com s’han d’assemblar les primeres pàgines',
    thresholds: { strict: 'Molt', normal: 'Normal', loose: 'Aproximadament' },
    rulesTitle: 'Quina còpia es conserva',
    rulesHint: 'De dalt a baix: decideix la primera regla que distingeix les còpies.',
    rule: {
      complete: 'No hi falta cap pàgina',
      noCopyName: 'Un nom sense «còpia»',
      nameStyle: 'L’estil de nom preferit',
      format: 'El format preferit',
      resolution: 'Les pàgines més grans (a partir del 15 %)',
      noExtras: 'Sense pàgines addicionals al principi o al final',
      pages: 'Més pàgines',
      shortestPath: 'El camí més curt',
      largerFile: 'El fitxer més gran',
      newest: 'La més nova',
      oldest: 'La més antiga',
      hasComicInfo: 'Amb ComicInfo',
      sameBytes: 'El primer dels fitxers idèntics',
      preferred: 'La de la biblioteca',
    },
    nameStyle: 'Estil dels noms',
    nameStyles: {
      underscores: 'Amb guions baixos (Asterix_01)',
      spaces: 'Amb espais (Asterix 01)',
    },
    ruleUp: (name) => `Mou «${name}» amunt`,
    ruleDown: (name) => `Mou «${name}» avall`,
    formatOrder: 'Formats, primer el preferit',
    formatUp: (name) => `Dona més preferència a ${name}`,
    start: 'Cerca',
    again: 'Torna a cercar',
    pause: 'Pausa',
    resume: 'Reprèn',
    cancel: 'Cancel·la',
    close: 'Tanca',
    show: (count) => `Mostra ${groups(count)}`,
    phase: {
      listing: 'S’està fent la llista de llibres…',
      hashing: 'S’estan comparant els fitxers…',
      fingerprinting: 'S’estan comparant les primeres pàgines…',
      scanning: 'S’estan comparant totes les pàgines dels candidats…',
      grouping: 'S’està ordenant el resultat…',
    },
    starting: 'S’està iniciant…',
    progressLabel: 'Progrés',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'En pausa',
    none: 'No s’ha trobat cap duplicat.',
    found: (g, b) =>
      `${pick(g, {
        one: 'S’ha trobat # grup',
        many: 'S’han trobat # de grups',
        other: 'S’han trobat # grups',
      })} amb ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} sense comprovar el contingut`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} sense obrir`] : []),
        ...(left.scanning === undefined ? ['no s’han cercat altres escanejos'] : []),
        ...(left.scanning ? [`${books(left.scanning)} sense comparar pàgina per pàgina`] : []),
      ];
      return `La cerca s’ha cancel·lat i el resultat no és complet${parts.length ? `: ${parts.join(', ')}` : ''}. Si tornes a cercar, continua des d’aquí.`;
    },
    duration: (time) => `Durada ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} de ${n(of)} · Durada ${time}${left === null ? '' : ` · temps restant d’aquesta fase: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'menys d’un minut';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `aprox. ${m} min` : m === 0 ? `aprox. ${h} h` : `aprox. ${h} h ${m} min`;
    },
    truncatedNote: 'Més de 200.000 llibres: la resta no s’ha mirat.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# llibre no s’ha pogut comparar per les pàgines',
        many: '# de llibres no s’han pogut comparar per les pàgines',
        other: '# llibres no s’han pogut comparar per les pàgines',
      })} (primera pàgina d’un sol color).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# llibre no s’ha pogut comparar pàgina per pàgina',
        many: '# de llibres no s’han pogut comparar pàgina per pàgina',
        other: '# llibres no s’han pogut comparar pàgina per pàgina',
      })} (menys de 5 pàgines, massa gran o malmès).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# llibre no s’ha pogut llegir.',
        many: '# de llibres no s’han pogut llegir.',
        other: '# llibres no s’han pogut llegir.',
      }),
    cachePartly:
      'La cerca no ha pogut recordar tot el que ha llegit: la pròxima tornarà a llegir alguns llibres.',
    cacheNone: 'La cerca no ha pogut desar el que ha llegit: la pròxima començarà de zero.',
    toolbarDone: (g) => `Duplicats: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicats…'
        : `Duplicats ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicats · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} per eliminar de ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} que has de decidir tu`,
    groupPlan: (remove, open) =>
      `1 es conserva, ${n(remove)} per eliminar${open ? `, ${n(open)} que has de decidir tu` : ''}`,
    undecided: (count) => `${n(count)} sense decidir`,
    groupsLabel: 'Grups',
    copiesLabel: (pos, count, kind) => `Grup ${n(pos)} de ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'decidit',
    groupUndecided: 'sense decidir',
    groupNothing: 'res per eliminar',
    groupShown: 'només informatiu',
    onlyShown: (count) =>
      pick(count, {
        one: '# només informatiu',
        many: '# només informatius',
        other: '# només informatius',
      }),
    kind: {
      identical: 'idèntics',
      scan: 'mateix volum',
      similar: 'mateixes primeres pàgines',
      contained: 'l’un dins de l’altre',
      partial: 'iguals en part',
      name: 'mateix nom',
    },
    state: {
      keep: 'Es conserva',
      remove: 'S’eliminarà',
      suggested: 'Una còpia? – decideixes tu',
      same: 'El mateix fitxer (amb un altre nom)',
      open: 'Sense decidir',
      shown: 'No és cap còpia – només informatiu',
    },
    reason: (rule) => `motiu: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'ho has triat tu',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `per dins és ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} per pàgina`,
    brokenPages: (count) =>
      pick(count, {
        one: '# pàgina il·legible',
        many: '# de pàgines il·legibles',
        other: '# pàgines il·legibles',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `el ${n(Math.round(share * 100))} % de les pàgines són a ${name === null ? 'la còpia que es conserva' : `«${name}»`}`,
    containedIn: (name) => `contingut a «${name}»`,
    contains: (name) => `conté «${name}»`,
    samePages: 'totes les pàgines iguals',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} només aquí, ${AT[at]}`;
      if (mine === 0) {
        const missing = pick(theirs, {
          one: 'aquí falta # pàgina',
          many: 'aquí falten # de pàgines',
          other: 'aquí falten # pàgines',
        });
        return `${missing}, ${AT[at]}`;
      }
      if (mine === theirs) {
        const differ = pick(mine, {
          one: '# pàgina diferent',
          many: '# de pàgines diferents',
          other: '# pàgines diferents',
        });
        return `${differ} ${AT[at]}`;
      }
      return `${pages(mine)} aquí, ${n(theirs)} allà, ${AT[at]}`;
    },
    moreGaps: (count) =>
      pick(count, {
        one: 'i # diferència més',
        many: 'i # de diferències més',
        other: 'i # diferències més',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'la referència' : `difereix en ${d} de 64`),
    links: (count) =>
      pick(count, {
        one: '# nom per a aquest fitxer',
        many: '# de noms per a aquest fitxer',
        other: '# noms per a aquest fitxer',
      }),
    keepThis: 'Conserva aquesta',
    mark: 'Elimina',
    unmark: 'No eliminis',
    read: 'Llegeix',
    applyRules: 'Aplica les regles',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Neteja…' : `Neteja ${copies(count)} de ${groups(from)} (${bytes(size)})…`,
    more: 'Més…',
    less: 'Menys',
    advanced: 'Avançat: què s’ha de cercar i quina còpia es conserva',
    script: 'Exporta un script…',
    rules: 'Regles…',
    help: 'Retorn conserva una còpia, Espai en marca una, Supr neteja les còpies marcades.',
    webNote:
      'Retorn conserva una còpia, Espai en marca una. Aquest servidor no té cap carpeta de duplicats: exporta un script i executa’l tu, o indica una carpeta (guia del servidor, «Cleaning up duplicates»).',
    empty: 'Ja no queden duplicats.',
    dedupeTitle: { trash: 'Neteja els duplicats', move: 'Mou a la carpeta de duplicats' },
    wayLegend: 'On van',
    wayTrash: 'A la paperera',
    wayMove: 'A la carpeta de duplicats',
    wayFolder: (path) => `Carpeta: ${path}`,
    wayNoFolder: 'Encara no s’ha triat cap carpeta.',
    wayFolderHint:
      'Una carpeta buida a la mateixa unitat. Es conserva el camí a partir de la categoria, les anàlisis ometen la carpeta i ets tu qui la buida.',
    chooseFolder: 'Tria una carpeta…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# llibre no s’hi inclou',
        many: '# de llibres no s’hi inclouen',
        other: '# llibres no s’hi inclouen',
      })}: el servidor només mou còpies amb els mateixos bytes o amb totes les pàgines iguals.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# imatge de portada que hi havia al costat no s’ha pogut moure.',
        many: '# d’imatges de portada que hi havia al costat no s’han pogut moure.',
        other: '# imatges de portada que hi havia al costat no s’han pogut moure.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} de ${groups(g)} ${pick(count, {
        one: 'va',
        many: 'van',
        other: 'van',
      })} ${TO[way]} (${bytes(size)}), juntament amb les imatges de portada del costat. Cada fitxer es torna a comprovar just abans: si ha canviat des de la cerca, es queda on és.`,
    dedupeKeep: 'es conserva',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grup sense decisió es queda com està.',
        many: '# de grups sense decisió es queden com estan.',
        other: '# grups sense decisió es queden com estan.',
      }),
    dedupePartial:
      'La cerca s’ha cancel·lat: entre els llibres que no ha mirat hi pot haver una còpia millor.',
    dedupeConfirm: (count, way) => `Mou-ne ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `No s’ha mogut res ${TO[way]}.`
        : `${pick(count, {
            one: 'S’ha mogut # llibre',
            many: 'S’han mogut # de llibres',
            other: 'S’han mogut # llibres',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'S’ha cancel·lat: la resta es queda on és.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# llibre s’ha quedat on era:',
        many: '# de llibres s’han quedat on eren:',
        other: '# llibres s’han quedat on eren:',
      }),
    scriptTitle: 'Exporta un script de neteja',
    scriptIntro: (count, size) =>
      `Un script de shell per a ${copies(count)} (${bytes(size)}) que llegeixes i executes tu mateix allà on hi ha la biblioteca; Comic Commander no l’executa mai. A cada pas torna a comprovar els fitxers.`,
    scriptAction: 'Què fa el script',
    scriptMove: 'Mou les còpies a una carpeta',
    scriptDelete: 'Suprimeix les còpies definitivament',
    scriptTarget: 'Carpeta per a les còpies',
    scriptTargetHint:
      'Buida o ja utilitzada per a això, amb el nom que té allà on s’executa el script.',
    scriptReplace: 'Substitueix el començament dels camins',
    scriptReplaceHint:
      'Quan la biblioteca té un altre nom allà on s’executa el script: en un contenidor /comics, a l’amfitrió /mnt/user/Comics.',
    scriptFrom: 'Començament aquí',
    scriptTo: 'Començament allà',
    scriptPreview: 'Primers passos',
    scriptPreviewing: 'S’està creant la previsualització…',
    scriptMaking: 'S’està creant l’script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# camí comença d’una altra manera i es queda com està.',
        many: '# de camins comencen d’una altra manera i es queden com estan.',
        other: '# camins comencen d’una altra manera i es queden com estan.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        one: 'S’ha omès # còpia',
        many: 'S’han omès # de còpies',
        other: 'S’han omès # còpies',
      })}: els noms amb caràcters de control no poden aparèixer en un script.`,
    scriptSave: 'Desa…',
    scriptDownload: 'Baixa',
    scriptStore: 'Desa al servidor',
    scriptCopy: 'Copia',
    scriptSaved: (name) => `S’ha desat: ${name}. Executa’l amb: sh <fitxer>`,
    scriptStored: (path) =>
      `S’ha desat: ${path} – aquest és el camí dins del contenidor; a l’amfitrió, mira la carpeta assignada a /config. Executa’l allà amb: sh <fitxer>`,
    scriptCopied: 'S’ha copiat.',
    scriptNotCopied: 'No s’ha pogut copiar: fes servir el fitxer.',
  },
};

export default texts;
