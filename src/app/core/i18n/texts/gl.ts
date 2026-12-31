import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('gl');

const books = (count: number) => pick(count, { one: '# libro', other: '# libros' });
const folders = (count: number) => pick(count, { one: '# cartafol', other: '# cartafoles' });
const files = (count: number) => pick(count, { one: '# ficheiro', other: '# ficheiros' });
const pages = (count: number) => pick(count, { one: '# páxina', other: '# páxinas' });
const groups = (count: number) => pick(count, { one: '# grupo', other: '# grupos' });
const copies = (count: number) => pick(count, { one: '# copia', other: '# copias' });

const TO = { trash: 'á papeleira', move: 'ao cartafol de duplicados' };
const AT = { start: 'ao principio', middle: 'no medio', end: 'ao final' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Amosar no Finder';
    case 'explorer':
      return 'Amosar no Explorador';
    default:
      return 'Amosar no xestor de ficheiros';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `hai ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hai ${Math.floor(s / 3600)} h`;
  return `o ${dateTime(ms)}`;
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoría ${i + 1}`]),
    ),
    'app.palette': 'Paleta de ordes…',
    'app.manageCategories': 'Xestionar categorías…',
    'app.importConfig': 'Importar configuración antiga…',
    'app.generateThumbs': 'Xerar miniaturas…',
    'app.findDuplicates': 'Buscar duplicados…',
    'app.showDuplicates': 'Amosar duplicados',
    'app.importBooks': 'Importar cómics novos…',
    'app.groupBooks': 'Agrupar cómics soltos…',
    'app.regroupBooks': 'Reagrupar cómics…',
    'app.removeEmptyFolders': 'Eliminar cartafoles baleiros…',
    'app.settings': 'Configuración…',
    'app.defaultApp': 'Aplicación predeterminada para cómics…',
    'app.about': 'Acerca de Comic Commander',
    'app.quit': 'Saír',
    'app.rescan': 'Volver analizar a categoría',
    'app.focusMenu': 'Barra de menús',
    'view.focusFilter': 'Filtro',
    'view.mode.flat': 'Vista: todos os libros',
    'view.mode.series': 'Vista: series',
    'view.mode.folders': 'Vista: cartafoles',
    'view.look.grid': 'Aspecto: grade',
    'view.look.shelf': 'Aspecto: andel',
    'view.look.toggle': 'Alternar grade / andel',
    'view.sizeUp': 'Portadas máis grandes',
    'view.sizeDown': 'Portadas máis pequenas',
    'view.sort.path': 'Orde: cartafol e nome',
    'view.sort.name': 'Orde: nome do ficheiro',
    'view.sort.series': 'Orde: serie e número',
    'view.sort.date': 'Orde: primeiro os máis novos',
    'view.sort.size': 'Orde: primeiro os máis grandes',
    'view.toTop': 'Ir ao principio',
    'view.toBottom': 'Ir ao final',
    'grid.left': 'Cursor á esquerda',
    'grid.right': 'Cursor á dereita',
    'grid.up': 'Cursor arriba',
    'grid.down': 'Cursor abaixo',
    'grid.pageUp': 'Páxina arriba',
    'grid.pageDown': 'Páxina abaixo',
    'grid.home': 'Primeiro libro',
    'grid.end': 'Último libro',
    'grid.read': 'Ler',
    'grid.menu': 'Accións para o libro…',
    'grid.escape': 'Borrar o filtro',
    'grid.levelUp': 'Subir un nivel',
    'book.openExternal': 'Abrir coa aplicación predeterminada',
    'book.download': 'Descargar',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrar a serie',
    'book.openFolder': 'Abrir o cartafol',
    'book.copyPath': 'Copiar a ruta',
    'reader.next': 'Páxina seguinte',
    'reader.prev': 'Páxina anterior',
    'reader.right': 'Páxina á dereita',
    'reader.left': 'Páxina á esquerda',
    'reader.first': 'Primeira páxina',
    'reader.last': 'Última páxina',
    'reader.rightEnd': 'Última páxina á dereita',
    'reader.leftEnd': 'Última páxina á esquerda',
    'reader.toggleMode': 'Páxina única / continua',
    'reader.zoom.width': 'Axustar á largura',
    'reader.zoom.height': 'Axustar á altura',
    'reader.zoom.page': 'Axustar á páxina',
    'reader.zoom.full': 'Tamaño real',
    'reader.zoom.next': 'Modo de zoom seguinte',
    'reader.zoom.prev': 'Modo de zoom anterior',
    'reader.zoomIn': 'Ampliar',
    'reader.zoomOut': 'Reducir',
    'reader.toggleZoomSlider': 'Amosar o control de zoom',
    'reader.rotateLeft': 'Xirar á esquerda',
    'reader.rotateRight': 'Xirar á dereita',
    'reader.toggleToolbar': 'Amosar sempre a barra de ferramentas',
    'reader.toggleRtl': 'De dereita a esquerda (manga)',
    'reader.fullscreen': 'Pantalla completa',
    'reader.nextBook': 'Libro seguinte',
    'reader.prevBook': 'Libro anterior',
    'reader.close': 'Volver ás portadas',
  },
  errors: {
    not_found: 'O cartafol non existe.',
    permission_denied: 'Acceso denegado.',
    not_a_directory: 'Isto non é un cartafol.',
    invalid_path: 'Introduce unha ruta absoluta (ou unha que comece por ~).',
    no_home_directory: 'Non se puido determinar o teu cartafol de usuario.',
    io: 'Non se puido ler o cartafol.',
    invalid_categories: 'Non se puideron gardar as categorías: revisa os datos.',
    invalid_legacy_config: 'Este ficheiro non é unha configuración do antigo Comic Commander.',
    unknown_category: 'Esta categoría xa non existe.',
    archive_error: 'O libro está danado ou ten un formato que non se pode ler.',
    archive_too_large: 'O libro é demasiado grande para lelo con seguridade.',
    archive_encrypted: 'O libro está cifrado.',
    unsupported_format: 'Este formato de libro aínda non é compatible.',
    unsupported_image: 'Non se pode ler a imaxe.',
    no_image: 'O libro non contén ningunha imaxe.',
    timeout: 'A lectura do libro tardou demasiado.',
    busy: 'Agora mesmo hai demasiado traballo: téntao de novo.',
    unknown_book: 'O libro xa non está na lista: volve analizar a categoría.',
    program_not_found: 'Non se puido iniciar o xestor de ficheiros.',
    job_running: 'Esta tarefa xa se está executando.',
    invalid_menu: 'Non se puido crear o menú.',
    outside_library: 'O cartafol ten que estar dentro da biblioteca do servidor.',
    invalid_settings: 'Este ficheiro non é unha exportación da configuración de Comic Commander.',
    duplicate_changed:
      'O ficheiro cambiou desde a busca ou, ao final, non é unha copia exacta: deixouse onde está.',
    trash_failed: 'Non se puido mover o ficheiro á papeleira.',
    already_exists: 'O cartafol de duplicados xa ten un ficheiro con este nome.',
    other_drive:
      'O cartafol de duplicados está noutra unidade: os ficheiros só se moven, nunca se copian.',
    read_only: 'A biblioteca é de só lectura: non se pode mover nada.',
    move_failed: 'Non se puido mover o ficheiro.',
    invalid_move_dir:
      'Este cartafol non pode recibir duplicados. Escolle un cartafol baleiro (ou o que xa usabas) que non sexa unha categoría nin conteña ningunha.',
    invalid_import_dir:
      'Non se pode usar o cartafol de importación do servidor: ten que existir, permitir a escritura e non conter ningunha categoría.',
    plan_expired: 'Este plan xa non é válido: volve comprobar.',
    old_set_aside:
      'O libro antigo está no cartafol de duplicados: o novo non puido ocupar o seu lugar e o antigo non se puido devolver ao seu sitio.',
    moved_partly:
      'Só se puido mover unha parte do cartafol: o resto segue no lugar antigo. Revisa os dous.',
    exports_full: 'O cartafol de scripts do servidor está cheo: elimina alí os antigos.',
    export_too_large: 'O script sería demasiado grande. Limpa primeiro unha parte das copias.',
    invalid_export: 'Introduce rutas absolutas, como /mnt/user/Comics.',
    backend_unavailable: 'O backend non responde.',
    unknown: 'Algo saíu mal.',
  },
  settings: {
    title: 'Configuración',
    search: 'Buscar na configuración',
    searchPlaceholder: 'Buscar…',
    sectionsLabel: 'Seccións',
    sections: {
      general: 'Xeral',
      grid: 'Portadas',
      reader: 'Lector',
      thumbs: 'Miniaturas',
      storage: 'Caché',
      file: 'Exportar e importar',
    },
    results: (count) => pick(count, { one: 'Atopouse # opción', other: 'Atopáronse # opcións' }),
    noResults: 'Ningunha opción coincide.',
    labels: {
      'general.language': 'Idioma',
      'appearance.theme': 'Esquema de cores',
      'grid.titles': 'Amosar o nome do ficheiro baixo cada portada',
      'grid.look': 'Aspecto dunha categoría nova',
      'grid.size': 'Tamaño das portadas dunha categoría nova',
      'reader.mode': 'Páxinas',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Ler de dereita a esquerda (manga)',
      'reader.preload': 'Páxinas cargadas por adiantado',
      'reader.zoomSlider': 'Amosar o control de zoom',
      'reader.toolbarPinned': 'Amosar sempre a barra de ferramentas',
      'thumbs.auto': 'Crear as portadas que faltan despois de cada análise',
      'thumbs.threads': 'Fíos para xerar as miniaturas',
      'covers.readSidecars': 'Usar as miniaturas que hai xunto aos libros',
      'covers.writeSidecars': 'Gardar as portadas novas xunto aos libros',
      'covers.cacheLimitMb': 'Caché de portadas, máximo (MB)',
      'reader.cacheLimitMb': 'Páxinas descomprimidas, máximo (MB)',
    },
    hints: {
      'general.language': 'Cambia ao momento, sen reiniciar.',
      'appearance.theme':
        'Escuro é o esquema do antigo Comic Commander; Papel e Tinta están pensados para cómics.',
      'grid.titles': '',
      'grid.look': 'As categorías que xa abriches conservan o seu aspecto.',
      'grid.size': 'As categorías que xa abriches conservan o seu tamaño.',
      'reader.mode': 'Unha páxina cada vez ou todas as páxinas unha debaixo da outra.',
      'reader.zoom': 'A que axusta o lector unha páxina. O lector lembra o que escollas alí.',
      'reader.rtl': 'Os libros que o indican en ComicInfo lense igualmente de dereita a esquerda.',
      'reader.preload': 'Con máis páxinas pásase de páxina máis rápido e úsase máis memoria.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Faise discretamente en segundo plano; desactivado, aforra batería e non esperta o NAS.',
      'thumbs.threads':
        '0 escolle un número axeitado para este equipo (4 como máximo). Un valor máis alto crea máis portadas á vez; precisa máis memoria e pode ser máis lento nun único disco duro.',
      'covers.readSidecars':
        'Ficheiros como “Band.jpg” ou “Band_xl.jpg” que deixou alí o antigo Comic Commander.',
      'covers.writeSidecars':
        'Desactivado por defecto: Comic Commander non escribe nada nos teus cartafoles de cómics. Se o activas, cada portada nova gárdase tamén xunto ao seu libro (“Band.cbz.jpg”); os ficheiros existentes nunca se substitúen.',
      'covers.cacheLimitMb':
        'Cando a caché está chea, elimínanse primeiro as portadas máis antigas.',
      'reader.cacheLimitMb':
        'As páxinas dos libros 7z e RAR sólidos descomprímense unha vez para lelas.',
    },
    options: {
      'general.language': { system: 'Como o sistema' },
      'appearance.theme': {
        dark: 'Escuro',
        light: 'Claro',
        system: 'Como o sistema',
        paper: 'Papel',
        ink: 'Tinta',
      },
      'grid.look': { grid: 'Grade', shelf: 'Andel' },
      'grid.size': {
        category: 'O predeterminado da categoría',
        smallest: 'O máis pequeno',
        largest: 'O máis grande',
      },
      'reader.mode': { single: 'Páxina única', continuous: 'Continua' },
      'reader.zoom': {
        width: 'Axustar á largura',
        height: 'Axustar á altura',
        page: 'Axustar á páxina',
        full: 'Tamaño real',
        custom: 'Zoom personalizado',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modificado',
    resetSection: 'Restablecer esta sección',
    resetAll: 'Restablecer toda a configuración',
    resetAllQuestion: 'Queres restablecer os valores predeterminados de toda a configuración?',
    reset: 'Restablecer',
    cancel: 'Cancelar',
    close: 'Pechar',
    usageTitle: 'En uso',
    usageLoading: 'Calculando…',
    coverUsage: (count, size) => `Portadas: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Páxinas descomprimidas: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Baleirar a caché de portadas',
    clearPages: 'Eliminar as páxinas descomprimidas',
    cleared: 'Baleirouse a caché.',
    clearFailed: 'Non se puido baleirar a caché.',
    clearWhileJob: 'Agora non: estanse xerando miniaturas.',
    defaultAppTitle: 'Aplicación predeterminada para cómics',
    defaultAppIntroDirect:
      'Abre os ficheiros de cómic (.cbz, .cbr, .cb7, .cbt) directamente en Comic Commander ao facer dobre clic neles.',
    defaultAppIntroWindows:
      'Rexistra Comic Commander para os ficheiros de cómic (.cbz, .cbr, .cb7, .cbt). Se Windows xa asigna un formato a outra aplicación, abrirase a configuración de Windows para que o confirmes.',
    defaultAppUnavailable:
      'A aplicación predeterminada só se pode definir desde a aplicación instalada (non desde unha versión de desenvolvemento local).',
    defaultAppFormatsLabel: 'Formatos de cómic',
    defaultAppLoading: 'Comprobando a aplicación predeterminada actual…',
    defaultAppLoadFailed: 'Non se puido comprobar a aplicación predeterminada actual.',
    defaultAppIsDefault: 'Aplicación predeterminada',
    defaultAppOther: (app) => `Actualmente: ${app}`,
    defaultAppNotDefault: 'Sen definir',
    defaultAppUnknown: 'Descoñecida',
    defaultAppAllSet:
      'Comic Commander é a aplicación predeterminada para todos os formatos de cómic.',
    defaultAppApplyAll: 'Definir para todos os formatos de cómic',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Definir para # formato seleccionado',
        other: 'Definir para # formatos seleccionados',
      }),
    defaultAppOpenSettings: 'Definir na configuración de Windows…',
    defaultAppSelectAll: 'Seleccionar todo',
    defaultAppRefresh: 'Volver comprobar',
    defaultAppApplied:
      'Comic Commander é agora a aplicación predeterminada para os formatos de cómic seleccionados.',
    defaultAppOpenedSettings:
      'Rexistrado. Confirma os formatos de cómic na configuración de Windows; o estado actualizarase cando volvas.',
    defaultAppCancelled: 'Cancelado: a aplicación predeterminada non cambiou.',
    defaultAppPartial: (failed) => `Algúns formatos non se puideron cambiar (${failed}).`,
    defaultAppFailed: (reason) => `Non se puido definir a aplicación predeterminada: ${reason}`,
    fileIntro:
      'Toda a configuración nun só ficheiro, para gardala ou para levala a outro equipo. Non inclúe as categorías nin as posicións de lectura.',
    fileIntroWeb:
      'Toda a configuración nun só ficheiro. Nun navegador, o idioma, as cores e o lector pertencen a este dispositivo; os límites da caché pertencen ao servidor.',
    export: 'Exportar…',
    import: 'Importar…',
    exported: (name) => `Gardouse como ${name}.`,
    imported: (count) =>
      pick(count, { one: 'Importouse # opción.', other: 'Importáronse # opcións.' }),
    importReplaces: 'Ao importar substitúese a configuración actual.',
    chooseFile: 'Ficheiro de configuración',
    warning: {
      broken: (file) =>
        `O ficheiro de configuración estaba danado e apartouse${file ? ` (${file})` : ''}. Úsanse os valores predeterminados.`,
      unreadable: 'Non se puido ler a configuración. Os cambios non se gardan.',
      newer_version:
        'A configuración creouse cunha versión máis recente. Os cambios non se gardan.',
      invalid_value: (key) => `Descartouse un valor non válido (${key}).`,
      unknown_dropped: 'Descartouse unha opción descoñecida.',
      not_imported:
        '“Gardar as portadas novas xunto aos libros” nunca se importa dun ficheiro: se o queres, actívao aquí.',
      other: 'Houbo un problema coa configuración.',
    },
    saveFailed: (reason) => `Non se puido gardar a configuración: ${reason}`,
    dismiss: 'Aceptar',
  },
  category: {
    menuLabel: 'Categoría',
    noCategory: 'Ningunha categoría',
    manage: 'Xestionar categorías…',
    importOld: 'Importar configuración antiga…',
    rescan: 'Volver analizar',
    cancel: 'Cancelar',
    listLabel: 'Cómics',
    books,
    updated: (ms, now) => `actualizado ${ago(ms, now)}`,
    refreshing: 'actualizando…',
    stopInfo: 'Deter a lectura de ComicInfo (continuará coa próxima análise)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Lendo a serie, o número e os autores dos libros (ComicInfo.xml) – ' +
      (left === null ? 'aínda non se sabe o tempo restante' : `tempo restante: ${left}`),
    scanning: (bookCount, dirs) => `Analizando… ${books(bookCount)} en ${folders(dirs)}`,
    cancelled: (count) =>
      `Análise cancelada – ${pick(count, {
        one: '# libro atopado',
        other: '# libros atopados',
      })} ata agora`,
    unreachable: (ms) => `Non se pode acceder ao cartafol – amósase o estado do ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# cartafol ligado omitido',
        other: '# cartafoles ligados omitidos',
      }),
    unreadableDirs: (count) =>
      pick(count, { one: '# cartafol ilexible', other: '# cartafoles ilexibles' }),
    truncated: 'Demasiados libros: a lista detense en 500.000.',
    noBooks: (exts) => `Non hai libros dos tipos ${exts.join(' ')} neste cartafol.`,
    firstStartTitle: 'Aínda non hai ningunha categoría',
    firstStartText:
      'Unha categoría é un cartafol con cómics; analízase con todos os seus subcartafoles. Podes engadir varias.',
    createCategory: 'Crear categoría…',
    useComics: (dir) => `Usar ${dir}`,
    editCategory: 'Editar categoría…',
    configBroken: 'O ficheiro de categorías estaba danado e apartouse.',
    serverRestarted:
      'O servidor reiniciouse: as portadas e as páxinas que se amosan aquí están desactualizadas.',
    reload: 'Recargar',
    settingsProblem: 'Hai un problema coa configuración.',
    openSettings: 'Abrir a configuración…',
  },
  grid: {
    gridLabel: 'Cómics',
    filter: 'Filtro',
    filterPlaceholder: 'Filtro  (+con  -sen  "seguidas")',
    filterHint:
      'Palabras: polo menos unha delas. +palabra ten que aparecer, -palabra non pode aparecer. "varias palabras" (ou \'…\'): exactamente unha detrás da outra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Borrar o filtro',
    thumbSize: 'Tamaño das portadas',
    sort: 'Orde',
    sortModes: {
      path: 'Cartafol e nome',
      name: 'Nome do ficheiro',
      series: 'Serie e número',
      date: 'Primeiro os máis novos',
      size: 'Primeiro os máis grandes',
    },
    views: { flat: 'Todos os libros', series: 'Series', folders: 'Cartafoles' },
    viewLabel: 'Vista',
    looks: { grid: 'Grade', shelf: 'Andel' },
    lookLabel: 'Aspecto',
    topOf: { flat: '', series: 'Todas as series', folders: 'Todos os cartafoles' },
    levelNav: 'Nivel',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# volume', other: '# volumes' }) : books(total);
      const done = pick(read, { one: '# lido', other: '# lidos' });
      return `${kind === 'series' ? 'Serie' : 'Cartafol'} ${name}, ${
        count === total ? all : `${n(count)} de ${all}`
      }${read ? `, ${done}` : ''}`;
    },
    groupMenu: (name) => `Accións para ${name}`,
    openGroup: 'Abrir',
    readGroup: 'Ler o primeiro sen ler',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nome', folder: 'cartafol' },
    toTop: 'Ir ao principio',
    toBottom: 'Ir ao final',
    noMatch: 'Ningún libro coincide co filtro.',
    focused: (name, pos, count) => `${name}, ${n(pos)} de ${n(count)}`,
    bookMenu: (name) => `Accións para ${name}`,
    read: 'Ler',
    openExternal: 'Abrir coa aplicación predeterminada',
    download: 'Descargar',
    reveal: reveal(),
    filterSeries: 'Filtrar a serie',
    openFolder: 'Abrir o cartafol',
    copyPath: 'Copiar a ruta',
    copied: 'Copiouse a ruta.',
    notCopied: 'Non se puido copiar a ruta: os navegadores só o permiten con HTTPS.',
  },
  reader: {
    back: 'Volver ás portadas',
    backKey: 'Esc',
    page: (page, count) => `Páxina ${page} de ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Ir á páxina',
    loading: 'Abrindo o libro…',
    unpacking: 'Descomprimindo…',
    modeSingle: 'Páxina única (S)',
    modeContinuous: 'Continua (S)',
    zoom: 'Zoom',
    zoomMode: 'Modo de zoom',
    fitWidth: 'Axustar á largura',
    fitHeight: 'Axustar á altura',
    fitPage: 'Axustar á páxina',
    fullSize: 'Tamaño real',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalizado',
    zoomSlider: 'Amosar o control de zoom',
    percent: (p) => `${p} %`,
    rotateLeft: 'Xirar á esquerda',
    rotateRight: 'Xirar á dereita',
    toolbarPinned: 'Amosar sempre a barra de ferramentas',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Xirado ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'De dereita a esquerda (M)',
    mangaFromInfo: 'De dereita a esquerda: indícao o libro (ComicInfo) (M)',
    fullscreen: 'Pantalla completa (F11)',
    nextBook: 'Libro seguinte (])',
    prevBook: 'Libro anterior ([)',
    pageFailed: 'Non se pode amosar esta páxina.',
    retry: 'Tentar de novo',
    bookFailed: 'Non se pode ler este libro.',
    openExternal: 'Abrir coa aplicación predeterminada',
    download: 'Descargar',
    readerLabel: (name) => `Lector: ${name}`,
    firstOfList: 'Este é o primeiro libro da lista.',
    lastOfList: 'Este é o último libro da lista.',
  },
  menus: {
    menuBar: 'Menú',
    file: 'Ficheiro',
    view: 'Ver',
    category: 'Categoría',
    read: 'Ler',
    help: 'Axuda',
    order: 'Orde',
    zoom: 'Zoom',
    paletteTitle: 'Paleta de ordes',
    palettePlaceholder: 'Escribe unha orde…',
    paletteEmpty: 'Ningunha orde coincide.',
    aboutTitle: 'Acerca de Comic Commander',
    aboutText:
      'Un navegador de cómics para CBZ, CBR, CB7, CBT e PDF: portadas en grade e lector integrado.',
    version: 'Versión',
    platform: 'Plataforma',
    license: 'Licenza',
    licenseText: 'MIT',
    components: 'Compoñentes',
    componentsText:
      'Compoñentes de código aberto e as súas licenzas: THIRD-PARTY-NOTICES.txt (incluído coa aplicación)',
    source: 'Código fonte',
    close: 'Pechar',
  },
  categories: {
    manageTitle: 'Xestionar categorías',
    listLabel: 'Categorías',
    untitled: '(categoría nova)',
    add: 'Engadir',
    remove: 'Eliminar',
    moveUp: 'Mover arriba',
    moveDown: 'Mover abaixo',
    importOld: 'Importar configuración antiga…',
    title: 'Título',
    titlePlaceholder: 'Se está baleiro, o nome do cartafol',
    folder: 'Cartafol',
    folderPlaceholder: '/ruta/aos/comics ou ~/Comics',
    folderPlaceholderWeb: 'Un cartafol do servidor, p. ex. /comics',
    choose: 'Escoller…',
    extensions: 'Tipos de ficheiro',
    icon: 'Icona',
    sizes: 'Tamaños das miniaturas',
    width: 'Largura',
    height: 'Altura',
    suffix: 'Sufixo do ficheiro',
    suffixHint:
      'Sufixo dos ficheiros de miniatura antigos que hai xunto aos libros, p. ex. “_xl” para “Band_xl.jpg”.',
    defaultSize: 'Predeterminado',
    addSize: 'Engadir tamaño',
    removeSize: 'Eliminar tamaño',
    initialFilter: 'Filtro inicial',
    initialFilterHint: 'Aplícase cando a categoría se abre por primeira vez.',
    empty:
      'Aínda non hai ningunha categoría. Engade unha ou importa a configuración do antigo Comic Commander.',
    save: 'Gardar',
    cancel: 'Cancelar',
    discardQuestion: 'Queres descartar os cambios?',
    discard: 'Descartar',
    keepEditing: 'Seguir editando',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Escolle un cartafol.';
        case 'no_extension':
          return 'Escolle polo menos un tipo de ficheiro.';
        case 'no_size':
          return 'Cómpre polo menos un tamaño de miniatura.';
        case 'too_many_sizes':
          return 'Como máximo, cinco tamaños de miniatura.';
        case 'size_out_of_range':
          return 'Os tamaños teñen que ser números enteiros de 32 a 2000 px.';
        case 'bad_suffix':
          return 'O sufixo non pode conter / \\ : e ten 20 caracteres como máximo.';
      }
    },
    importTitle: 'Importar configuración antiga',
    importIntro: (file) => `Categorías atopadas en ${file}:`,
    importNone: 'O ficheiro non contén ningunha categoría utilizable.',
    importColTitle: 'Título',
    importColFolder: 'Cartafol',
    importColTypes: 'Tipos de ficheiro',
    importColSizes: 'Tamaños',
    importColNotes: 'Notas',
    importSkipped: 'Sen importar:',
    importAdd: 'Engadir as seleccionadas',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Non se atopou o cartafol (impórtase igualmente).';
        case 'unsupported_extension':
          return `O tipo de ficheiro ${note.detail ?? ''} non é compatible.`;
        case 'duplicate':
          return 'Xa existe.';
        case 'invalid_dims':
          return `O tamaño ${note.detail ?? ''} está fóra do intervalo 32–2000 px.`;
        case 'invalid_dir':
          return 'O cartafol non ten unha ruta absoluta.';
        case 'no_extension':
          return 'Ningún tipo de ficheiro compatible.';
        case 'too_many':
          return 'Alcanzouse o límite de 50 categorías.';
      }
    },
  },
  folders: {
    label: 'Cartafoles do servidor',
    roots: 'Biblioteca',
    listLabel: (path) => `Cartafoles en ${path}`,
    up: 'Subir un cartafol',
    open: 'Abrir',
    use: 'Usar este cartafol',
    close: 'Pechar',
    loading: 'Cargando…',
    empty: 'Aquí non hai cartafoles.',
    truncated: 'Só se amosan os primeiros 2.000 cartafoles.',
  },
  jobs: {
    thumbsTitle: 'Xerar miniaturas',
    thumbsIntro:
      'Crea as portadas que faltan en todos os tamaños, para que a grade se desprace sen esperas. Podes seguir usando a aplicación e pechar este diálogo.',
    scope: 'Categorías',
    allCategories: 'Todas as categorías',
    start: 'Iniciar',
    pause: 'Pausar',
    resume: 'Continuar',
    cancel: 'Cancelar',
    close: 'Pechar',
    again: 'Repetir',
    counting: (found, existing) =>
      `Contando… ${pick(found, { one: 'falta #', other: 'faltan #' })}, ${pick(existing, {
        one: '# xa está',
        other: '# xa están',
      })}`,
    progressLabel: 'Progreso',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Creadas',
    skipped: 'Sen imaxe',
    errors: 'Erros',
    elapsed: 'Transcorrido',
    remaining: 'Restante',
    current: 'Agora',
    paused: 'En pausa',
    doneMessage: (count) =>
      pick(count, { one: 'Xerouse # miniatura.', other: 'Xeráronse # miniaturas.' }),
    cancelledMessage: (count) =>
      `Cancelado – ${pick(count, {
        one: '# miniatura xerada',
        other: '# miniaturas xeradas',
      })} ata agora.`,
    nothingToDo: 'Xa están todas as portadas.',
    errorListTitle: (count) => `Libros con erros (${n(count)})`,
    toolbar: (percent) => `Miniaturas ${percent} %`,
    toolbarCounting: 'Miniaturas: contando…',
    menuItem: 'Xerar miniaturas…',
  },
  filing: {
    title: {
      imports: 'Importar cómics novos',
      loose: 'Agrupar cómics soltos',
      empty: 'Eliminar cartafoles baleiros',
      regroup: 'Reagrupar cómics',
    },
    intro: {
      imports: 'Mira os libros do cartafol de importación e propón un lugar para cada un.',
      loose:
        'Busca libros que están xunto aos cartafoles da biblioteca, ou con cada volume nun cartafol propio (“Godzilla 01”, “Godzilla 02”), e propón un cartafol.',
      empty: 'Busca cartafoles que non conteñen ningún ficheiro.',
      regroup:
        'Pon os cartafoles das series noutra orde. Móvense cartafoles enteiros, con todo o que conteñen; os nomes non cambian.',
    },
    nothingChanges: 'Non cambia nada ata que ti o digas.',
    importFolder: (dir) => `Cartafol de importación: ${dir}`,
    look: 'Comprobar',
    lookAgain: 'Volver comprobar',
    lookCancelled: 'Cancelado: non cambiou nada.',
    keptPlan:
      'Este plan fíxose antes de cargar a páxina. Volve comprobar para incluír os libros máis novos.',
    step: {
      listing: 'Facendo a lista de libros…',
      reading: 'Lendo os libros novos…',
      comparing: 'Comparando coa biblioteca…',
      planning: 'Escollendo os cartafoles…',
      folders: 'Buscando cartafoles baleiros…',
      filing: 'Movendo…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} de ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progreso',
    paused: 'En pausa',
    pause: 'Pausar',
    resume: 'Continuar',
    cancel: 'Cancelar',
    close: 'Pechar',
    nothing: {
      imports: 'O cartafol de importación non contén ningún libro.',
      loose: 'Todos os libros están nos cartafoles da biblioteca.',
      empty: 'Non hai cartafoles baleiros.',
      regroup: 'Todos os cartafoles de series están xa nesta orde.',
    },
    layoutLabel: 'Cartafoles novos',
    layout: {
      auto: 'Como na biblioteca',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Sen cartafoles',
    },
    proposed: (shape) =>
      `A biblioteca non ten cartafoles dos que deducir unha orde. Proposta: ${shape} – podes escoller outra arriba.`,
    order: (branches) => `Orde recoñecida: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Copias novas de libros que xa están',
    discard: {
      delete: 'Eliminar definitivamente',
      move: 'Mover ao cartafol de duplicados',
    },
    why: {
      new: 'Novos',
      copy: 'Xa están na biblioteca',
      better: 'Mellores que os da biblioteca',
      askCopy: 'Quizais xa están na biblioteca',
      askBranch: 'Onde van?',
      taken: 'Alí xa hai outro ficheiro con este nome',
      noSeries: 'O nome non indica ningunha serie',
      unreadable: 'Non se poden ler',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ocupan o lugar do antigo, que pasa ao cartafol de duplicados.',
      askCopy: 'Non se fai nada con eles mentres non escollas unha opción.',
      askBranch: 'Non se fai nada con eles mentres non escollas unha opción.',
      taken: 'Quedan onde están.',
      noSeries: 'Ponos nun cartafol co nome da serie e volve comprobar.',
      unreadable: 'Quedan onde están.',
    },
    needsDuplicates:
      'Só un servidor cun cartafol de duplicados (CC_DUPLICATES_MOVE_DIR) pode substituír un libro.',
    allTo: 'Todos estes',
    pages,
    sameAs: (path) => `igual que ${path}`,
    maybeSameAs: (path) => `parecido a ${path}`,
    whatWith: (name) => `Que se fai con ${name}`,
    stay: 'Deixalo onde está',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (cartafol novo)' : ''}`,
    discardIt: { delete: 'Eliminalo', move: 'Aos duplicados' },
    replaceIt: 'Substituír o antigo',
    showMore: (count) => `Amosar ${n(count)} máis`,
    more: (count) =>
      pick(count, {
        one: 'Hai # máis, que aparecerá na próxima comprobación.',
        other: 'Hai # máis, que aparecerán na próxima comprobación.',
      }),
    unseen: (count) =>
      `Non se coñecen as portadas de ${books(count)} da biblioteca: unha copia só se recoñece polo nome. “Xerar miniaturas” axuda.`,
    mountPoints:
      'O lugar dunha unidade que agora non está montada tamén parece baleiro: comproba que non haxa ningún na lista.',
    folderCount: (count) =>
      `Baleiros, contando os cartafoles baleiros que conteñen: ${folders(count)}`,
    emptyToo: 'Tamén se eliminan os cartafoles baleiros.',
    intoSeries: 'Ao cartafol da súa serie',
    merges: 'Cartafoles da mesma serie',
    mergesHint:
      'Os seus libros van a un só cartafol; un libro cuxo nome de ficheiro xa está ocupado alí queda onde está.',
    nearly: 'Quizais a mesma serie',
    seriesHint:
      'Escolla os libros dunha serie e escriba o seu nome: van ao seu cartafol, o que xa existe ou un novo.',
    seriesName: 'Nome da serie',
    giveSeries: 'Asignar',
    clearSeries: 'Quitar a asignación',
    filterBooks: 'Filtrar os libros',
    lastBooks: (count, when) => `Última execución: ${books(count)}, ${when}.`,
    undoingBooks: 'Os libros volven ao lugar de onde os sacou a última execución.',
    regroupHint: (command: string) =>
      `Aquí non se xuntan os libros dunha mesma serie. Diso encárgase “${command}”.`,
    areaLabel: 'Parte da biblioteca',
    wholeCategory: 'Toda a categoría',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Orde nova',
    chooseShape: 'Escolle unha opción',
    askShape:
      'Escolle a orde nova: despois verás a lista de cartafoles, antes de que se mova nada.',
    lastRun: (count, area, shape, when) =>
      `Última execución: ${folders(count)}${area ? ` de ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Desfacer…',
    undoing: 'Os cartafoles volven ao lugar de onde os sacou a última execución.',
    notBack: 'Non desfacer',
    nothingBack: 'Non se pode desfacer nada da última execución.',
    filterFolders: 'Filtrar os cartafoles',
    allFolders: 'Todos',
    moveFolder: (from, to) => `Mover ${from} a ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – alí xa hai algo, así que queda onde está`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Non hai ningún cartafol seleccionado.'
        : `${folders(count)} con ${books(bookCount)} para mover`,
    regroupStays: 'O que queda como está',
    there: (count) =>
      pick(count, {
        one: '# cartafol xa está no seu sitio',
        other: '# cartafoles xa están no seu sitio',
      }),
    loose: (count) => pick(count, { one: '# libro solto', other: '# libros soltos' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# cartafol máis', other: '# cartafoles máis' })} con ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Moveuse # cartafol de serie.',
        other: 'Movéronse # cartafoles de series.',
      }),
    emptyGone: (count) => `Cartafoles baleiros eliminados: ${n(count)}.`,
    skippedFolders: (count) => `Quedaron onde estaban: ${folders(count)}`,
    unknownFolder: 'Un cartafol',
    folderBecause: {
      already_exists: 'Alí xa hai algo con este nome.',
      not_found: 'O cartafol xa non está.',
      plan_expired: 'O cartafol cambiou desde a comprobación.',
      other_drive: 'Iría parar a outra unidade: os cartafoles só se moven, nunca se copian.',
      move_failed: 'Non se puido mover o cartafol.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} para colocar${
              newFolders
                ? ` (${pick(newFolders, { one: '# cartafol novo', other: '# cartafoles novos' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} para substituír` : '',
        stay
          ? pick(stay, {
              one: '# libro queda onde está',
              other: '# libros quedan onde están',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# copia nova elimínase definitivamente do cartafol de importación.',
        other: '# copias novas elimínanse definitivamente do cartafol de importación.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# copia nova pasa ao cartafol de duplicados.',
        other: '# copias novas pasan ao cartafol de duplicados.',
      }),
    apply: {
      books: 'Executar',
      regroup: 'Mover os cartafoles',
      back: 'Devolvelos ao seu sitio',
      folders: (count) => `Eliminar ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: '# libro colocado', other: '# libros colocados' }),
        replaced ? pick(replaced, { one: '# substituído', other: '# substituídos' }) : '',
        discarded
          ? pick(discarded, { one: '# copia descartada', other: '# copias descartadas' })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) =>
      pick(count, { one: 'Eliminouse # cartafol.', other: 'Elimináronse # cartafoles.' }),
    foldersLeft: (count) => `Xa non están baleiros e, por tanto, consérvanse: ${folders(count)}.`,
    stopped: 'Cancelado: o resto non se tocou.',
    coversLeft: (count) =>
      pick(count, {
        one: '# imaxe de portada non se puido mover co libro.',
        other: '# imaxes de portada non se puideron mover cos libros.',
      }),
    skipped: (count) => `Quedaron onde estaban: ${books(count)}`,
    unknownBook: 'Un libro',
    skippedBecause: {
      already_exists: 'Alí xa hai un ficheiro con este nome.',
      duplicate_changed: 'O ficheiro cambiou desde a comprobación ou, ao final, non é unha copia.',
      other_drive: 'Está noutra unidade: os ficheiros só se moven, nunca se copian.',
    },
    toolbar: (percent) => (percent === null ? 'Colocando…' : `Colocando ${percent} %`),
  },
  duplicates: {
    find: 'Buscar duplicados…',
    findTitle: 'Buscar duplicados',
    intro: (category) =>
      `Busca libros de “${category}” que están dúas veces: o mesmo ficheiro, o mesmo volume noutro escaneo, ficheiro ou formato, ou o mesmo nome.`,
    noCategory: 'Abre primeiro unha categoría con libros.',
    stages: 'Que buscar',
    stageIdentical: 'Ficheiros idénticos (sempre)',
    stageSimilar: 'As mesmas primeiras páxinas noutro ficheiro ou formato',
    stageScan: 'O mesmo volume noutro escaneo: compara todas as páxinas dos candidatos probables',
    stageName: 'O mesmo nome (Band 01 / Band 1): unha suxestión que tes que confirmar',
    markSimilar:
      'Marcar directamente para eliminar as copias coas mesmas páxinas (se non, só os ficheiros idénticos; o resto confírmalo ti grupo por grupo)',
    markScan:
      'Marcar tamén outro escaneo do mesmo volume cando coincida polo menos o 90 % das páxinas (só dentro do mesmo cartafol principal e nunca o que ten as páxinas máis grandes; unha versión en branco e negro ou noutro idioma pode parecer igual)',
    scope: 'Onde buscar',
    scopeAll: (count) => `Toda a categoría (${books(count)})`,
    scopePart: (name, count) => `Só “${name}” (${books(count)})`,
    threshold: 'Canto se teñen que parecer as primeiras páxinas',
    thresholds: { strict: 'Moito', normal: 'Normal', loose: 'Aproximadamente' },
    rulesTitle: 'Que copia se conserva',
    rulesHint: 'De arriba abaixo: decide a primeira regra que distinga as copias.',
    rule: {
      complete: 'Non falta ningunha páxina',
      noCopyName: 'Un nome sen “copia”',
      nameStyle: 'O estilo de nome preferido',
      format: 'O formato preferido',
      resolution: 'As páxinas máis grandes (a partir do 15 %)',
      noExtras: 'Sen páxinas adicionais ao principio ou ao final',
      pages: 'Máis páxinas',
      shortestPath: 'A ruta máis curta',
      largerFile: 'O ficheiro máis grande',
      newest: 'A máis nova',
      oldest: 'A máis antiga',
      hasComicInfo: 'Con ComicInfo',
      sameBytes: 'O primeiro dos ficheiros idénticos',
      preferred: 'A da biblioteca',
    },
    nameStyle: 'Estilo dos nomes',
    nameStyles: {
      underscores: 'Con guións baixos (Asterix_01)',
      spaces: 'Con espazos (Asterix 01)',
    },
    ruleUp: (name) => `Mover “${name}” arriba`,
    ruleDown: (name) => `Mover “${name}” abaixo`,
    formatOrder: 'Formatos, primeiro o preferido',
    formatUp: (name) => `Dar máis preferencia a ${name}`,
    start: 'Buscar',
    again: 'Volver buscar',
    pause: 'Pausar',
    resume: 'Continuar',
    cancel: 'Cancelar',
    close: 'Pechar',
    show: (count) => `Amosar ${groups(count)}`,
    phase: {
      listing: 'Facendo a lista de libros…',
      hashing: 'Comparando os ficheiros…',
      fingerprinting: 'Comparando as primeiras páxinas…',
      scanning: 'Comparando todas as páxinas dos candidatos…',
      grouping: 'Ordenando o resultado…',
    },
    starting: 'Iniciando…',
    progressLabel: 'Progreso',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'En pausa',
    none: 'Non se atoparon duplicados.',
    found: (g, b) =>
      `${pick(g, { one: 'Atopouse # grupo', other: 'Atopáronse # grupos' })} con ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} sen comprobar o contido`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} sen abrir`] : []),
        ...(left.scanning === undefined ? ['non se buscaron outros escaneos'] : []),
        ...(left.scanning ? [`${books(left.scanning)} sen comparar páxina por páxina`] : []),
      ];
      return `A busca cancelouse e o resultado non está completo${parts.length ? `: ${parts.join(', ')}` : ''}. Se volves buscar, continúa desde aí.`;
    },
    duration: (time) => `Duración ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} de ${n(of)} · Duración ${time}${left === null ? '' : ` · tempo restante desta fase: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'menos dun minuto';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `aprox. ${m} min` : m === 0 ? `aprox. ${h} h` : `aprox. ${h} h ${m} min`;
    },
    truncatedNote: 'Máis de 200.000 libros: o resto non se mirou.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# libro non se puido comparar polas páxinas',
        other: '# libros non se puideron comparar polas páxinas',
      })} (primeira páxina dunha soa cor).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# libro non se puido comparar páxina por páxina',
        other: '# libros non se puideron comparar páxina por páxina',
      })} (menos de 5 páxinas, demasiado grande ou danado).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# libro non se puido ler.',
        other: '# libros non se puideron ler.',
      }),
    cachePartly: 'A busca non puido lembrar todo o que leu: a próxima volverá ler algúns libros.',
    cacheNone: 'A busca non puido gardar o que leu: a próxima comezará de cero.',
    toolbarDone: (g) => `Duplicados: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicados…'
        : `Duplicados ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicados · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} para eliminar de ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} que tes que decidir ti`,
    groupPlan: (remove, open) =>
      `1 consérvase, ${n(remove)} para eliminar${open ? `, ${n(open)} que tes que decidir ti` : ''}`,
    undecided: (count) => `${n(count)} sen decidir`,
    groupsLabel: 'Grupos',
    copiesLabel: (pos, count, kind) => `Grupo ${n(pos)} de ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'decidido',
    groupUndecided: 'sen decidir',
    groupNothing: 'nada que eliminar',
    groupShown: 'só informativo',
    onlyShown: (count) => pick(count, { one: '# só informativo', other: '# só informativos' }),
    kind: {
      identical: 'idénticos',
      scan: 'mesmo volume',
      similar: 'mesmas primeiras páxinas',
      contained: 'un dentro do outro',
      partial: 'iguais en parte',
      name: 'mesmo nome',
    },
    state: {
      keep: 'Consérvase',
      remove: 'Eliminarase',
      suggested: 'Unha copia? – decides ti',
      same: 'O mesmo ficheiro (con outro nome)',
      open: 'Sen decidir',
      shown: 'Non é unha copia – só informativo',
    },
    reason: (rule) => `motivo: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'escolliches ti',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `por dentro é ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} por páxina`,
    brokenPages: (count) => pick(count, { one: '# páxina ilexible', other: '# páxinas ilexibles' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `o ${n(Math.round(share * 100))} % das páxinas están ${name === null ? 'na copia que se conserva' : `en “${name}”`}`,
    containedIn: (name) => `contido en “${name}”`,
    contains: (name) => `contén “${name}”`,
    samePages: 'todas as páxinas iguais',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} só aquí, ${AT[at]}`;
      if (mine === 0) {
        const missing = pick(theirs, {
          one: 'aquí falta # páxina',
          other: 'aquí faltan # páxinas',
        });
        return `${missing}, ${AT[at]}`;
      }
      if (mine === theirs) {
        const differ = pick(mine, {
          one: '# páxina distinta',
          other: '# páxinas distintas',
        });
        return `${differ} ${AT[at]}`;
      }
      return `${pages(mine)} aquí, ${n(theirs)} alí, ${AT[at]}`;
    },
    moreGaps: (count) => pick(count, { one: 'e # diferenza máis', other: 'e # diferenzas máis' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'a referencia' : `difire en ${d} de 64`),
    links: (count) =>
      pick(count, {
        one: '# nome para este ficheiro',
        other: '# nomes para este ficheiro',
      }),
    keepThis: 'Conservar esta',
    mark: 'Eliminar',
    unmark: 'Non eliminar',
    read: 'Ler',
    applyRules: 'Aplicar as regras',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Limpar…' : `Limpar ${copies(count)} de ${groups(from)} (${bytes(size)})…`,
    more: 'Máis…',
    less: 'Menos',
    advanced: 'Avanzado: que buscar e que copia se conserva',
    script: 'Exportar un script…',
    rules: 'Regras…',
    help: 'Intro conserva unha copia, Espazo marca unha, Supr limpa as copias marcadas.',
    webNote:
      'Intro conserva unha copia, Espazo marca unha. Este servidor non ten cartafol de duplicados: exporta un script e execútao ti, ou indica un cartafol (guía do servidor, “Cleaning up duplicates”).',
    empty: 'Xa non quedan duplicados.',
    dedupeTitle: { trash: 'Limpar os duplicados', move: 'Mover ao cartafol de duplicados' },
    wayLegend: 'Onde van',
    wayTrash: 'Á papeleira',
    wayMove: 'Ao cartafol de duplicados',
    wayFolder: (path) => `Cartafol: ${path}`,
    wayNoFolder: 'Aínda non se escolleu ningún cartafol.',
    wayFolderHint:
      'Un cartafol baleiro na mesma unidade. Consérvase a ruta a partir da categoría, as análises omiten o cartafol e baléiralo ti.',
    chooseFolder: 'Escoller un cartafol…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# libro non se inclúe',
        other: '# libros non se inclúen',
      })}: o servidor só move copias cos mesmos bytes ou con todas as páxinas iguais.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# imaxe de portada que había ao lado non se puido mover.',
        other: '# imaxes de portada que había ao lado non se puideron mover.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} de ${groups(g)} ${pick(count, { one: 'vai', other: 'van' })} ${TO[way]} (${bytes(size)}), xunto coas imaxes de portada que teñen ao lado. Cada ficheiro compróbase de novo xusto antes: se cambiou desde a busca, queda onde está.`,
    dedupeKeep: 'consérvase',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupo sen decisión queda como está.',
        other: '# grupos sen decisión quedan como están.',
      }),
    dedupePartial:
      'A busca cancelouse: entre os libros que non mirou pode haber unha copia mellor.',
    dedupeConfirm: (count, way) => `Mover ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Non se moveu nada ${TO[way]}.`
        : `${pick(count, {
            one: 'Moveuse # libro',
            other: 'Movéronse # libros',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Cancelado: o resto queda onde está.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# libro quedou onde estaba:',
        other: '# libros quedaron onde estaban:',
      }),
    scriptTitle: 'Exportar un script de limpeza',
    scriptIntro: (count, size) =>
      `Un script de shell para ${copies(count)} (${bytes(size)}) que les e executas ti mesmo alí onde está a biblioteca; Comic Commander nunca o executa. En cada paso volve comprobar os ficheiros.`,
    scriptAction: 'Que fai o script',
    scriptMove: 'Mover as copias a un cartafol',
    scriptDelete: 'Eliminar as copias definitivamente',
    scriptTarget: 'Cartafol para as copias',
    scriptTargetHint:
      'Baleiro ou xa usado para isto, co nome que ten alí onde se executa o script.',
    scriptReplace: 'Substituír o comezo das rutas',
    scriptReplaceHint:
      'Cando a biblioteca ten outro nome alí onde se executa o script: nun contedor /comics, no anfitrión /mnt/user/Comics.',
    scriptFrom: 'Comezo aquí',
    scriptTo: 'Comezo alí',
    scriptPreview: 'Primeiros pasos',
    scriptPreviewing: 'Creando a vista previa…',
    scriptMaking: 'Creando o script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# ruta comeza doutro xeito e queda como está.',
        other: '# rutas comezan doutro xeito e quedan como están.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, {
        one: 'Omitiuse # copia',
        other: 'Omitíronse # copias',
      })}: os nomes con caracteres de control non poden aparecer nun script.`,
    scriptSave: 'Gardar…',
    scriptDownload: 'Descargar',
    scriptStore: 'Gardar no servidor',
    scriptCopy: 'Copiar',
    scriptSaved: (name) => `Gardouse: ${name}. Execútao con: sh <ficheiro>`,
    scriptStored: (path) =>
      `Gardouse: ${path} – esa é a ruta dentro do contedor; no anfitrión, mira o cartafol asignado a /config. Execútao alí con: sh <ficheiro>`,
    scriptCopied: 'Copiouse.',
    scriptNotCopied: 'Non se puido copiar: usa o ficheiro.',
  },
};

export default texts;
