import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('es');

/** The no-break space before „%“. */
const S = ' ';

const books = (count: number) =>
  pick(count, { one: '# libro', many: '# de libros', other: '# libros' });
const folders = (count: number) =>
  pick(count, { one: '# carpeta', many: '# de carpetas', other: '# carpetas' });
const files = (count: number) =>
  pick(count, { one: '# archivo', many: '# de archivos', other: '# archivos' });
const pages = (count: number) =>
  pick(count, { one: '# página', many: '# de páginas', other: '# páginas' });
const groups = (count: number) =>
  pick(count, { one: '# grupo', many: '# de grupos', other: '# grupos' });
const copies = (count: number) =>
  pick(count, { one: '# ejemplar', many: '# de ejemplares', other: '# ejemplares' });

/** «hace 3 min», «el 28 dic 2026, 18:56». */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `el ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Mostrar en el Finder',
  explorer: 'Mostrar en el Explorador',
  other: 'Mostrar en el gestor de archivos',
}[fileManager()];

const TO = { trash: 'a la papelera', move: 'a la carpeta de duplicados' };
const AT = { start: 'al principio', middle: 'en medio', end: 'al final' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoría ${i + 1}`]),
    ),
    'app.palette': 'Paleta de comandos…',
    'app.manageCategories': 'Gestionar categorías…',
    'app.importConfig': 'Importar configuración antigua…',
    'app.generateThumbs': 'Generar miniaturas…',
    'app.findDuplicates': 'Buscar duplicados…',
    'app.showDuplicates': 'Mostrar duplicados',
    'app.importBooks': 'Importar cómics nuevos…',
    'app.groupBooks': 'Agrupar cómics sueltos…',
    'app.regroupBooks': 'Reorganizar cómics…',
    'app.removeEmptyFolders': 'Eliminar carpetas vacías…',
    'app.settings': 'Ajustes…',
    'app.defaultApp': 'Usar como app predeterminada para cómics…',
    'app.about': 'Acerca de Comic Commander',
    'app.quit': 'Salir',
    'app.rescan': 'Volver a analizar la categoría',
    'app.focusMenu': 'Barra de menús',
    'view.focusFilter': 'Filtro',
    'view.mode.flat': 'Vista: todos los libros',
    'view.mode.series': 'Vista: series',
    'view.mode.folders': 'Vista: carpetas',
    'view.look.grid': 'Aspecto: cuadrícula',
    'view.look.shelf': 'Aspecto: estantería',
    'view.look.toggle': 'Alternar cuadrícula / estantería',
    'view.sizeUp': 'Portadas más grandes',
    'view.sizeDown': 'Portadas más pequeñas',
    'view.sort.path': 'Orden: carpeta y nombre',
    'view.sort.name': 'Orden: nombre de archivo',
    'view.sort.series': 'Orden: serie y número',
    'view.sort.date': 'Orden: más recientes primero',
    'view.sort.size': 'Orden: más grandes primero',
    'view.toTop': 'Ir al principio',
    'view.toBottom': 'Ir al final',
    'grid.left': 'Cursor a la izquierda',
    'grid.right': 'Cursor a la derecha',
    'grid.up': 'Cursor hacia arriba',
    'grid.down': 'Cursor hacia abajo',
    'grid.pageUp': 'Página hacia arriba',
    'grid.pageDown': 'Página hacia abajo',
    'grid.home': 'Primer libro',
    'grid.end': 'Último libro',
    'grid.read': 'Leer',
    'grid.menu': 'Acciones para el libro…',
    'grid.escape': 'Borrar filtro',
    'grid.levelUp': 'Subir un nivel',
    'book.openExternal': 'Abrir con la app predeterminada',
    'book.download': 'Descargar',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtrar por esta serie',
    'book.openFolder': 'Abrir carpeta',
    'book.copyPath': 'Copiar ruta',
    'reader.next': 'Página siguiente',
    'reader.prev': 'Página anterior',
    'reader.right': 'Página a la derecha',
    'reader.left': 'Página a la izquierda',
    'reader.first': 'Primera página',
    'reader.last': 'Última página',
    'reader.rightEnd': 'Última página a la derecha',
    'reader.leftEnd': 'Última página a la izquierda',
    'reader.toggleMode': 'Página a página / continuo',
    'reader.zoom.width': 'Ajustar al ancho',
    'reader.zoom.height': 'Ajustar al alto',
    'reader.zoom.page': 'Ajustar a la página',
    'reader.zoom.full': 'Tamaño real',
    'reader.zoom.next': 'Modo de zoom siguiente',
    'reader.zoom.prev': 'Modo de zoom anterior',
    'reader.zoomIn': 'Acercar',
    'reader.zoomOut': 'Alejar',
    'reader.toggleZoomSlider': 'Mostrar el control de zoom',
    'reader.rotateLeft': 'Girar a la izquierda',
    'reader.rotateRight': 'Girar a la derecha',
    'reader.toggleToolbar': 'Mostrar siempre la barra de herramientas',
    'reader.toggleRtl': 'De derecha a izquierda (manga)',
    'reader.fullscreen': 'Pantalla completa',
    'reader.nextBook': 'Libro siguiente',
    'reader.prevBook': 'Libro anterior',
    'reader.close': 'Volver a las portadas',
  },
  errors: {
    not_found: 'La carpeta no existe.',
    permission_denied: 'Acceso denegado.',
    not_a_directory: 'Esto no es una carpeta.',
    invalid_path: 'Introduce una ruta absoluta (o una que empiece por ~).',
    no_home_directory: 'No se ha podido determinar tu carpeta de inicio.',
    io: 'No se ha podido leer la carpeta.',
    invalid_categories: 'No se han podido guardar las categorías: revisa los datos.',
    invalid_legacy_config: 'Este archivo no es una configuración del antiguo Comic Commander.',
    unknown_category: 'Esta categoría ya no existe.',
    archive_error: 'El libro está dañado o tiene un formato que no se puede leer.',
    archive_too_large: 'El libro es demasiado grande para leerlo de forma segura.',
    archive_encrypted: 'El libro está cifrado.',
    unsupported_format: 'Este formato de libro todavía no es compatible.',
    unsupported_image: 'No se puede leer la imagen.',
    no_image: 'El libro no contiene ninguna imagen.',
    timeout: 'La lectura del libro ha tardado demasiado.',
    busy: 'Hay demasiadas operaciones en curso: inténtalo de nuevo.',
    unknown_book: 'El libro ya no está en la lista: vuelve a analizar la categoría.',
    program_not_found: 'No se ha podido abrir el gestor de archivos.',
    job_running: 'Esta tarea ya está en marcha.',
    invalid_menu: 'No se ha podido crear el menú.',
    outside_library: 'La carpeta debe estar dentro de la biblioteca del servidor.',
    invalid_settings: 'Este archivo no es una exportación de los ajustes de Comic Commander.',
    duplicate_changed:
      'El archivo ha cambiado desde la búsqueda o al final no es una copia exacta: se ha quedado donde está.',
    trash_failed: 'No se ha podido mover el archivo a la papelera.',
    already_exists: 'La carpeta de duplicados ya contiene un archivo con este nombre.',
    other_drive:
      'La carpeta de duplicados está en otro disco: los archivos solo se mueven, nunca se copian.',
    read_only: 'La biblioteca es de solo lectura: no se puede mover nada.',
    move_failed: 'No se ha podido mover el archivo.',
    invalid_move_dir:
      'Esta carpeta no puede recibir duplicados. Elige una carpeta vacía (o la que usabas hasta ahora) que no sea una categoría ni contenga ninguna.',
    invalid_import_dir:
      'La carpeta de importación del servidor no se puede usar: debe existir, permitir la escritura y no contener ninguna categoría.',
    plan_expired: 'Este plan ya no es válido: vuelve a examinar.',
    old_set_aside:
      'El libro antiguo está en la carpeta de duplicados: el nuevo no ha podido ocupar su lugar y no se ha podido devolver el antiguo a su sitio.',
    moved_partly:
      'Solo se ha podido mover una parte de la carpeta: el resto sigue en su sitio anterior. Revisa las dos.',
    exports_full: 'La carpeta de scripts del servidor está llena: elimina allí los más antiguos.',
    export_too_large: 'El script sería demasiado grande. Quita antes una parte de los ejemplares.',
    invalid_export: 'Introduce rutas absolutas, por ejemplo /mnt/user/Comics.',
    backend_unavailable: 'El servicio no responde.',
    unknown: 'Algo ha salido mal.',
  },
  settings: {
    title: 'Ajustes',
    search: 'Buscar en los ajustes',
    searchPlaceholder: 'Buscar…',
    sectionsLabel: 'Secciones',
    sections: {
      general: 'General',
      grid: 'Portadas',
      reader: 'Lector',
      thumbs: 'Miniaturas',
      storage: 'Caché',
      file: 'Exportar e importar',
    },
    results: (count) =>
      pick(count, {
        one: '# ajuste encontrado',
        many: '# de ajustes encontrados',
        other: '# ajustes encontrados',
      }),
    noResults: 'Ningún ajuste coincide.',
    labels: {
      'general.language': 'Idioma',
      'appearance.theme': 'Combinación de colores',
      'grid.titles': 'Mostrar el nombre del archivo debajo de cada portada',
      'grid.look': 'Aspecto de una categoría nueva',
      'grid.size': 'Tamaño de las portadas de una categoría nueva',
      'reader.mode': 'Páginas',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Leer de derecha a izquierda (manga)',
      'reader.preload': 'Páginas que se cargan por adelantado',
      'reader.zoomSlider': 'Mostrar el control de zoom',
      'reader.toolbarPinned': 'Mostrar siempre la barra de herramientas',
      'thumbs.auto': 'Crear las portadas que falten después de cada análisis',
      'thumbs.threads': 'Hilos para generar miniaturas',
      'covers.readSidecars': 'Usar las miniaturas que hay junto a los libros',
      'covers.writeSidecars': 'Guardar las portadas nuevas junto a los libros',
      'covers.cacheLimitMb': 'Caché de portadas, como máximo (MB)',
      'reader.cacheLimitMb': 'Páginas descomprimidas, como máximo (MB)',
    },
    hints: {
      'general.language': 'Cambia al momento, sin reiniciar.',
      'appearance.theme':
        'Oscuro es la combinación del antiguo Comic Commander; Papel y Tinta están pensadas para cómics.',
      'grid.titles': '',
      'grid.look': 'Una categoría que ya has abierto conserva su aspecto.',
      'grid.size': 'Una categoría que ya has abierto conserva su tamaño.',
      'reader.mode': 'Una página cada vez o todas las páginas una debajo de otra.',
      'reader.zoom': 'A qué ajusta el lector una página. El lector recuerda lo que elijas allí.',
      'reader.rtl':
        'Los libros cuyo ComicInfo lo indica se leen de derecha a izquierda en cualquier caso.',
      'reader.preload': 'Con más páginas se avanza más rápido, pero se usa más memoria.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Trabaja discretamente en segundo plano; desactívalo para ahorrar batería o no despertar un NAS en reposo.',
      'thumbs.threads':
        '0 elige un número adecuado para este equipo (4 como máximo). Un valor más alto crea esa cantidad de portadas a la vez; necesita más memoria y puede ser más lento con un solo disco duro.',
      'covers.readSidecars':
        'Archivos como «Tomo.jpg» o «Tomo_xl.jpg» que dejó allí el antiguo Comic Commander.',
      'covers.writeSidecars':
        'Desactivado de forma predeterminada: Comic Commander no escribe nada en tus carpetas de cómics. Si lo activas, cada portada nueva se guarda también junto a su libro («Tomo.cbz.jpg»); los archivos existentes nunca se sustituyen.',
      'covers.cacheLimitMb':
        'Cuando la caché está llena, se eliminan primero las portadas más antiguas.',
      'reader.cacheLimitMb':
        'Las páginas de los libros 7z y RAR sólidos se descomprimen una vez para leerlos.',
    },
    options: {
      'general.language': { system: 'Como el sistema' },
      'appearance.theme': {
        dark: 'Oscuro',
        light: 'Claro',
        system: 'Como el sistema',
        paper: 'Papel',
        ink: 'Tinta',
      },
      'grid.look': { grid: 'Cuadrícula', shelf: 'Estantería' },
      'grid.size': {
        category: 'El predeterminado de la categoría',
        smallest: 'El más pequeño',
        largest: 'El más grande',
      },
      'reader.mode': { single: 'Página a página', continuous: 'Continuo' },
      'reader.zoom': {
        width: 'Ajustar al ancho',
        height: 'Ajustar al alto',
        page: 'Ajustar a la página',
        full: 'Tamaño real',
        custom: 'Zoom personalizado',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modificado',
    resetSection: 'Restablecer esta sección',
    resetAll: 'Restablecer todos los ajustes',
    resetAllQuestion: '¿Restablecer los valores predeterminados de todos los ajustes?',
    reset: 'Restablecer',
    cancel: 'Cancelar',
    close: 'Cerrar',
    usageTitle: 'Espacio ocupado',
    usageLoading: 'Calculando…',
    coverUsage: (count, size) => `Portadas: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Páginas descomprimidas: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Vaciar la caché de portadas',
    clearPages: 'Eliminar las páginas descomprimidas',
    cleared: 'La caché se ha vaciado.',
    clearFailed: 'No se ha podido vaciar la caché.',
    clearWhileJob: 'Ahora no: se están generando miniaturas.',
    defaultAppTitle: 'App predeterminada para cómics',
    defaultAppIntroDirect:
      'Abre los archivos de cómic (.cbz, .cbr, .cb7, .cbt) directamente en Comic Commander con un doble clic.',
    defaultAppIntroWindows:
      'Registra Comic Commander para los archivos de cómic (.cbz, .cbr, .cb7, .cbt). Si Windows ya asigna un formato a otra app, se abrirá la Configuración de Windows para que lo confirmes.',
    defaultAppUnavailable:
      'La app predeterminada solo se puede definir desde la app instalada (no desde una versión de desarrollo local).',
    defaultAppFormatsLabel: 'Formatos de cómic',
    defaultAppLoading: 'Comprobando la app predeterminada actual…',
    defaultAppLoadFailed: 'No se ha podido comprobar la app predeterminada actual.',
    defaultAppIsDefault: 'App predeterminada',
    defaultAppOther: (app) => `Actual: ${app}`,
    defaultAppNotDefault: 'Sin definir',
    defaultAppUnknown: 'Desconocida',
    defaultAppAllSet: 'Comic Commander es la app predeterminada para todos los formatos de cómic.',
    defaultAppApplyAll: 'Usar para todos los formatos de cómic',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Usar para # formato seleccionado',
        many: 'Usar para # de formatos seleccionados',
        other: 'Usar para # formatos seleccionados',
      }),
    defaultAppOpenSettings: 'Definir en la Configuración de Windows…',
    defaultAppSelectAll: 'Seleccionar todo',
    defaultAppRefresh: 'Volver a comprobar',
    defaultAppApplied:
      'Comic Commander es ahora la app predeterminada para los formatos de cómic seleccionados.',
    defaultAppOpenedSettings:
      'Registrado. Confirma los formatos de cómic en la Configuración de Windows; el estado se actualizará cuando vuelvas.',
    defaultAppCancelled: 'Cancelado: la app predeterminada no se ha cambiado.',
    defaultAppPartial: (failed) => `No se han podido cambiar algunos formatos (${failed}).`,
    defaultAppFailed: (reason) => `No se ha podido definir la app predeterminada: ${reason}`,
    fileIntro:
      'Todos los ajustes en un solo archivo, para guardarlos o llevarlos a otro equipo. Las categorías y las posiciones de lectura no se incluyen.',
    fileIntroWeb:
      'Todos los ajustes en un solo archivo. En un navegador, el idioma, los colores y el lector son propios de este dispositivo; los límites de la caché son del servidor.',
    export: 'Exportar…',
    import: 'Importar…',
    exported: (name) => `Guardado como ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Se ha importado # ajuste.',
        many: 'Se han importado # de ajustes.',
        other: 'Se han importado # ajustes.',
      }),
    importReplaces: 'Al importar se sustituyen los ajustes actuales.',
    chooseFile: 'Archivo de ajustes',
    warning: {
      broken: (file) =>
        `El archivo de ajustes estaba dañado y se ha apartado${file ? ` (${file})` : ''}. Se usan los valores predeterminados.`,
      unreadable: 'No se han podido leer los ajustes. Los cambios no se guardan.',
      newer_version: 'Los ajustes proceden de una versión más reciente. Los cambios no se guardan.',
      invalid_value: (key) => `Se ha descartado un valor no válido (${key}).`,
      unknown_dropped: 'Se ha descartado un ajuste desconocido.',
      not_imported:
        '«Guardar las portadas nuevas junto a los libros» nunca se toma de un archivo: actívalo aquí si lo quieres.',
      other: 'Ha habido un problema con los ajustes.',
    },
    saveFailed: (reason) => `No se han podido guardar los ajustes: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Categoría',
    noCategory: 'Sin categoría',
    manage: 'Gestionar categorías…',
    importOld: 'Importar configuración antigua…',
    rescan: 'Volver a analizar',
    cancel: 'Cancelar',
    listLabel: 'Cómics',
    books,
    updated: (ms, now) => `actualizado ${ago(ms, now)}`,
    refreshing: 'actualizando…',
    stopInfo: 'Detener la lectura de ComicInfo (continúa en el próximo análisis)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Leyendo la serie, el número y los autores de los libros (ComicInfo.xml): ' +
      (left === null ? 'aún no se sabe cuánto falta' : `falta ${left}`),
    scanning: (bookCount, dirs) => `Analizando… ${books(bookCount)} en ${folders(dirs)}`,
    cancelled: (count) =>
      'Análisis cancelado: ' +
      pick(count, {
        one: '# libro encontrado hasta ahora',
        many: '# de libros encontrados hasta ahora',
        other: '# libros encontrados hasta ahora',
      }),
    unreachable: (ms) => `Carpeta no accesible: se muestra el estado del ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# carpeta enlazada omitida',
        many: '# de carpetas enlazadas omitidas',
        other: '# carpetas enlazadas omitidas',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# carpeta ilegible',
        many: '# de carpetas ilegibles',
        other: '# carpetas ilegibles',
      }),
    truncated: 'Demasiados libros: la lista termina en 500.000.',
    noBooks: (exts) => `No hay libros de tipo ${exts.join(' ')} en esta carpeta.`,
    firstStartTitle: 'Aún no hay ninguna categoría',
    firstStartText:
      'Una categoría es una carpeta con cómics; se analiza con todas sus subcarpetas. Puedes añadir varias.',
    createCategory: 'Crear categoría…',
    useComics: (dir) => `Usar ${dir}`,
    editCategory: 'Editar categoría…',
    configBroken: 'El archivo de categorías estaba dañado y se ha apartado.',
    serverRestarted:
      'El servidor se ha reiniciado: las portadas y páginas que se muestran aquí ya no están actualizadas.',
    reload: 'Recargar',
    settingsProblem: 'Hay un problema con los ajustes.',
    openSettings: 'Abrir ajustes…',
  },
  grid: {
    gridLabel: 'Cómics',
    filter: 'Filtro',
    filterPlaceholder: 'Filtro  (+con  -sin  "seguidas")',
    filterHint:
      'Palabras: al menos una de ellas. +palabra debe aparecer, -palabra no debe aparecer. "varias palabras" (o \'…\'): exactamente una tras otra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Borrar filtro',
    thumbSize: 'Tamaño de las portadas',
    sort: 'Orden',
    sortModes: {
      path: 'Carpeta y nombre',
      name: 'Nombre de archivo',
      series: 'Serie y número',
      date: 'Más recientes primero',
      size: 'Más grandes primero',
    },
    views: { flat: 'Todos los libros', series: 'Series', folders: 'Carpetas' },
    viewLabel: 'Vista',
    looks: { grid: 'Cuadrícula', shelf: 'Estantería' },
    lookLabel: 'Aspecto',
    topOf: { flat: '', series: 'Todas las series', folders: 'Todas las carpetas' },
    levelNav: 'Nivel',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# tomo', many: '# de tomos', other: '# tomos' })
          : books(total);
      return (
        `${kind === 'series' ? 'Serie' : 'Carpeta'} ${name}, ` +
        (count === total ? all : `${n(count)} de ${all}`) +
        (read ? `, ${pick(read, { one: '# leído', many: '# leídos', other: '# leídos' })}` : '')
      );
    },
    groupMenu: (name) => `Acciones para ${name}`,
    openGroup: 'Abrir',
    readGroup: 'Leer el primero sin leer',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nombre', folder: 'carpeta' },
    toTop: 'Ir al principio',
    toBottom: 'Ir al final',
    noMatch: 'Ningún libro coincide con el filtro.',
    focused: (name, pos, count) => `${name}, ${n(pos)} de ${n(count)}`,
    bookMenu: (name) => `Acciones para ${name}`,
    read: 'Leer',
    openExternal: 'Abrir con la app predeterminada',
    download: 'Descargar',
    reveal: REVEAL,
    filterSeries: 'Filtrar por esta serie',
    openFolder: 'Abrir carpeta',
    copyPath: 'Copiar ruta',
    copied: 'Ruta copiada.',
    notCopied: 'No se ha podido copiar la ruta: los navegadores solo lo permiten con HTTPS.',
  },
  reader: {
    back: 'Volver a las portadas',
    backKey: 'Esc',
    page: (page, count) => `Página ${page} de ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Ir a la página',
    loading: 'Abriendo el libro…',
    unpacking: 'Descomprimiendo…',
    modeSingle: 'Página a página (S)',
    modeContinuous: 'Continuo (S)',
    zoom: 'Zoom',
    zoomMode: 'Modo de zoom',
    fitWidth: 'Ajustar al ancho',
    fitHeight: 'Ajustar al alto',
    fitPage: 'Ajustar a la página',
    fullSize: 'Tamaño real',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalizado',
    zoomSlider: 'Mostrar el control de zoom',
    percent: (p) => `${p}${S}%`,
    rotateLeft: 'Girar a la izquierda',
    rotateRight: 'Girar a la derecha',
    toolbarPinned: 'Mostrar siempre la barra de herramientas',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Giro: ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'De derecha a izquierda (M)',
    mangaFromInfo: 'De derecha a izquierda: lo indica el libro (ComicInfo) (M)',
    fullscreen: 'Pantalla completa (F11)',
    nextBook: 'Libro siguiente (])',
    prevBook: 'Libro anterior ([)',
    pageFailed: 'No se puede mostrar esta página.',
    retry: 'Reintentar',
    bookFailed: 'No se puede leer este libro.',
    openExternal: 'Abrir con la app predeterminada',
    download: 'Descargar',
    readerLabel: (name) => `Lector: ${name}`,
    firstOfList: 'Este es el primer libro de la lista.',
    lastOfList: 'Este es el último libro de la lista.',
  },
  menus: {
    menuBar: 'Menú',
    file: 'Archivo',
    view: 'Vista',
    category: 'Categoría',
    read: 'Lectura',
    help: 'Ayuda',
    order: 'Orden',
    zoom: 'Zoom',
    paletteTitle: 'Paleta de comandos',
    palettePlaceholder: 'Escribe un comando…',
    paletteEmpty: 'Ningún comando coincide.',
    aboutTitle: 'Acerca de Comic Commander',
    aboutText:
      'Un explorador de cómics para CBZ, CBR, CB7, CBT y PDF: portadas en cuadrícula y lector integrado.',
    version: 'Versión',
    platform: 'Plataforma',
    license: 'Licencia',
    licenseText: 'MIT',
    components: 'Componentes',
    componentsText:
      'Componentes de código abierto y sus licencias: THIRD-PARTY-NOTICES.txt (incluido con la app)',
    source: 'Código fuente',
    close: 'Cerrar',
  },
  categories: {
    manageTitle: 'Gestionar categorías',
    listLabel: 'Categorías',
    untitled: '(categoría nueva)',
    add: 'Añadir',
    remove: 'Eliminar',
    moveUp: 'Subir',
    moveDown: 'Bajar',
    importOld: 'Importar configuración antigua…',
    title: 'Título',
    titlePlaceholder: 'Nombre de la carpeta si está vacío',
    folder: 'Carpeta',
    folderPlaceholder: '/ruta/a/comics o ~/Comics',
    folderPlaceholderWeb: 'Una carpeta del servidor, p. ej. /comics',
    choose: 'Elegir…',
    extensions: 'Tipos de archivo',
    icon: 'Icono',
    sizes: 'Tamaños de miniatura',
    width: 'Ancho',
    height: 'Alto',
    suffix: 'Sufijo del archivo',
    suffixHint:
      'Sufijo de los antiguos archivos de miniaturas junto a los libros, p. ej. «_xl» para «Tomo_xl.jpg».',
    defaultSize: 'Predeterminado',
    addSize: 'Añadir tamaño',
    removeSize: 'Eliminar tamaño',
    initialFilter: 'Filtro inicial',
    initialFilterHint: 'Se aplica al abrir la categoría por primera vez.',
    empty:
      'Aún no hay ninguna categoría. Añade una o importa la configuración del antiguo Comic Commander.',
    save: 'Guardar',
    cancel: 'Cancelar',
    discardQuestion: '¿Descartar los cambios?',
    discard: 'Descartar',
    keepEditing: 'Seguir editando',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Elige una carpeta.';
        case 'no_extension':
          return 'Elige al menos un tipo de archivo.';
        case 'no_size':
          return 'Se necesita al menos un tamaño de miniatura.';
        case 'too_many_sizes':
          return 'Cinco tamaños de miniatura como máximo.';
        case 'size_out_of_range':
          return 'Los tamaños deben ser números enteros de 32 a 2000 px.';
        case 'bad_suffix':
          return 'El sufijo no puede contener / \\ : y tiene 20 caracteres como máximo.';
      }
    },
    importTitle: 'Importar configuración antigua',
    importIntro: (file) => `Categorías encontradas en ${file}:`,
    importNone: 'El archivo no contiene ninguna categoría utilizable.',
    importColTitle: 'Título',
    importColFolder: 'Carpeta',
    importColTypes: 'Tipos de archivo',
    importColSizes: 'Tamaños',
    importColNotes: 'Notas',
    importSkipped: 'No importado:',
    importAdd: 'Añadir seleccionadas',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Carpeta no encontrada (se importa igualmente).';
        case 'unsupported_extension':
          return `El tipo de archivo ${note.detail ?? ''} no es compatible.`;
        case 'duplicate':
          return 'Ya existe.';
        case 'invalid_dims':
          return `El tamaño ${note.detail ?? ''} no está entre 32 y 2000 px.`;
        case 'invalid_dir':
          return 'La ruta de la carpeta no es absoluta.';
        case 'no_extension':
          return 'Ningún tipo de archivo compatible.';
        case 'too_many':
          return 'Se ha alcanzado el límite de 50 categorías.';
      }
    },
  },
  folders: {
    label: 'Carpetas del servidor',
    roots: 'Biblioteca',
    listLabel: (path) => `Carpetas en ${path}`,
    up: 'Subir una carpeta',
    open: 'Abrir',
    use: 'Usar esta carpeta',
    close: 'Cerrar',
    loading: 'Cargando…',
    empty: 'Aquí no hay carpetas.',
    truncated: 'Solo se muestran las primeras 2000 carpetas.',
  },
  jobs: {
    thumbsTitle: 'Generar miniaturas',
    thumbsIntro:
      'Crea las portadas que faltan en todos los tamaños para que la cuadrícula se desplace sin esperas. Puedes seguir usando la app y cerrar esta ventana.',
    scope: 'Categorías',
    allCategories: 'Todas las categorías',
    start: 'Iniciar',
    pause: 'Pausar',
    resume: 'Reanudar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    again: 'Repetir',
    counting: (found, existing) => `Contando… faltan ${n(found)}, ya hay ${n(existing)}`,
    progressLabel: 'Progreso',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Generadas',
    skipped: 'Sin imagen',
    errors: 'Errores',
    elapsed: 'Transcurrido',
    remaining: 'Restante',
    current: 'Ahora',
    paused: 'En pausa',
    doneMessage: (count) =>
      pick(count, {
        one: 'Se ha generado # miniatura.',
        many: 'Se han generado # de miniaturas.',
        other: 'Se han generado # miniaturas.',
      }),
    cancelledMessage: (count) =>
      'Cancelado: ' +
      pick(count, {
        one: '# miniatura generada hasta ahora.',
        many: '# de miniaturas generadas hasta ahora.',
        other: '# miniaturas generadas hasta ahora.',
      }),
    nothingToDo: 'Ya están todas las portadas.',
    errorListTitle: (count) => `Libros con errores (${n(count)})`,
    toolbar: (percent) => `Miniaturas ${percent}${S}%`,
    toolbarCounting: 'Miniaturas: contando…',
    menuItem: 'Generar miniaturas…',
  },
  filing: {
    title: {
      imports: 'Importar cómics nuevos',
      loose: 'Agrupar cómics sueltos',
      empty: 'Eliminar carpetas vacías',
      regroup: 'Reorganizar cómics',
    },
    intro: {
      imports: 'Examina los libros de la carpeta de importación y propone un lugar para cada uno.',
      loose:
        'Busca libros que están junto a las carpetas de la biblioteca, o tomos que tienen cada uno su propia carpeta («Godzilla 01», «Godzilla 02»), y propone una carpeta.',
      empty: 'Busca carpetas que no contienen ningún archivo.',
      regroup:
        'Da otra organización a las carpetas de las series. Se mueven carpetas enteras, con todo su contenido; sus nombres no cambian.',
    },
    nothingChanges: 'Nada cambia hasta que tú lo digas.',
    importFolder: (dir) => `Carpeta de importación: ${dir}`,
    look: 'Examinar',
    lookAgain: 'Volver a examinar',
    lookCancelled: 'Cancelado: no se ha cambiado nada.',
    keptPlan:
      'Este plan se hizo antes de cargar la página. Vuelve a examinar para incluir los libros más recientes.',
    step: {
      listing: 'Haciendo la lista de libros…',
      reading: 'Leyendo los libros nuevos…',
      comparing: 'Comparando con la biblioteca…',
      planning: 'Eligiendo las carpetas…',
      folders: 'Buscando carpetas vacías…',
      filing: 'Moviendo…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} de ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progreso',
    paused: 'En pausa',
    pause: 'Pausar',
    resume: 'Reanudar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    nothing: {
      imports: 'La carpeta de importación no contiene libros.',
      loose: 'Todos los libros están en las carpetas de la biblioteca.',
      empty: 'No hay carpetas vacías.',
      regroup: 'Todas las carpetas de series ya tienen esta organización.',
    },
    layoutLabel: 'Carpetas nuevas',
    layout: {
      auto: 'Como en la biblioteca',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Sin carpetas',
    },
    proposed: (shape) =>
      `La biblioteca no tiene carpetas de las que deducir una organización. Propuesta: ${shape}; arriba puedes elegir otra.`,
    order: (branches) => `Organización reconocida: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Ejemplares nuevos de libros que ya están',
    discard: {
      delete: 'Eliminar definitivamente',
      move: 'Mover a la carpeta de duplicados',
    },
    why: {
      new: 'Nuevos',
      copy: 'Ya están en la biblioteca',
      better: 'Mejores que los de la biblioteca',
      askCopy: 'Quizá ya estén en la biblioteca',
      askBranch: '¿Dónde van?',
      taken: 'Otro archivo ya tiene allí este nombre',
      noSeries: 'El nombre no indica ninguna serie',
      unreadable: 'No se pueden leer',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ocupan el lugar del ejemplar antiguo, que pasa a la carpeta de duplicados.',
      askCopy: 'No les pasa nada mientras no elijas algo.',
      askBranch: 'No les pasa nada mientras no elijas algo.',
      taken: 'Se quedan donde están.',
      noSeries: 'Ponlos en una carpeta con el nombre de la serie y vuelve a examinar.',
      unreadable: 'Se quedan donde están.',
    },
    needsDuplicates:
      'Solo un servidor con una carpeta de duplicados (CC_DUPLICATES_MOVE_DIR) sustituye un libro.',
    allTo: 'Para todos',
    pages,
    sameAs: (path) => `igual que ${path}`,
    maybeSameAs: (path) => `parecido a ${path}`,
    whatWith: (name) => `Qué hacer con ${name}`,
    stay: 'Dejar donde está',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (carpeta nueva)' : ''}`,
    discardIt: { delete: 'Eliminar', move: 'A los duplicados' },
    replaceIt: 'Sustituir el antiguo',
    showMore: (count) => `Mostrar ${n(count)} más`,
    more: (count) =>
      pick(count, {
        one: '# libro más vendrá la próxima vez que examines.',
        many: '# de libros más vendrán la próxima vez que examines.',
        other: '# libros más vendrán la próxima vez que examines.',
      }),
    unseen: (count) =>
      pick(count, {
        one: 'No se conoce la portada de # libro de la biblioteca',
        many: 'No se conocen las portadas de # de libros de la biblioteca',
        other: 'No se conocen las portadas de # libros de la biblioteca',
      }) +
      ': otro ejemplar solo se reconoce entonces por el nombre. «Generar miniaturas» lo soluciona.',
    mountPoints:
      'El lugar de un disco que ahora mismo no está montado también parece vacío: comprueba que no haya ninguno en la lista.',
    folderCount: (count) => `Vacías, incluidas sus subcarpetas vacías: ${folders(count)}`,
    emptyToo: 'Las carpetas vacías también se eliminan.',
    intoSeries: 'A la carpeta de su serie',
    merges: 'Carpetas de la misma serie',
    mergesHint:
      'Sus libros van a una sola carpeta; un libro cuyo nombre de archivo ya está ocupado allí se queda en su sitio.',
    nearly: 'Quizá la misma serie',
    seriesHint:
      'Elija los libros de una serie y escriba su nombre: van a su carpeta, la que ya existe o una nueva.',
    seriesName: 'Nombre de la serie',
    giveSeries: 'Asignar',
    clearSeries: 'Quitar la asignación',
    filterBooks: 'Filtrar los libros',
    lastBooks: (count, when) => `Última ejecución: ${books(count)}, ${when}.`,
    undoingBooks: 'Los libros vuelven al lugar del que los sacó la última ejecución.',
    regroupHint: (command: string) =>
      `Aquí no se juntan los libros de una misma serie. De eso se encarga «${command}».`,
    areaLabel: 'Parte de la biblioteca',
    wholeCategory: 'Toda la categoría',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nueva organización',
    chooseShape: 'Por elegir',
    askShape:
      'Elige la nueva organización: después verás la lista de carpetas, antes de que se mueva nada.',
    lastRun: (count, area, shape, when) =>
      `Última ejecución: ${folders(count)}${area ? ` de ${area}` : ''} a ${shape}, ${when}.`,
    undo: 'Deshacer…',
    undoing: 'Las carpetas vuelven al lugar del que las sacó la última ejecución.',
    notBack: 'No deshacer',
    nothingBack: 'No se puede deshacer nada de la última ejecución.',
    filterFolders: 'Filtrar las carpetas',
    allFolders: 'Todas',
    moveFolder: (from, to) => `Mover ${from} a ${to}`,
    bookCount: books,
    takenFolder: (count) =>
      `${books(count)}: allí ya hay algo, así que la carpeta se queda donde está`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'No hay ninguna carpeta seleccionada.'
        : `${folders(count)} (${books(bookCount)}) por mover`,
    regroupStays: 'Lo que se queda como está',
    there: (count) =>
      pick(count, {
        one: '# carpeta ya está en su sitio',
        many: '# de carpetas ya están en su sitio',
        other: '# carpetas ya están en su sitio',
      }),
    loose: (count) =>
      pick(count, {
        one: '# libro suelto',
        many: '# de libros sueltos',
        other: '# libros sueltos',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# carpeta más',
        many: '# de carpetas más',
        other: 'otras # carpetas',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Se ha movido # carpeta de serie.',
        many: 'Se han movido # de carpetas de series.',
        other: 'Se han movido # carpetas de series.',
      }),
    emptyGone: (count) => `Carpetas vacías eliminadas: ${n(count)}.`,
    skippedFolders: (count) => `Se han quedado donde están: ${folders(count)}`,
    unknownFolder: 'Una carpeta',
    folderBecause: {
      already_exists: 'Allí ya hay algo con este nombre.',
      not_found: 'La carpeta ya no existe.',
      plan_expired: 'La carpeta ha cambiado desde que se examinó.',
      other_drive: 'Iría a otro disco: las carpetas solo se mueven, nunca se copian.',
      move_failed: 'No se ha podido mover la carpeta.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} por colocar${newFolders ? ` (nuevas: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} por sustituir` : '',
        stay
          ? pick(stay, {
              one: '# libro se queda',
              many: '# de libros se quedan',
              other: '# libros se quedan',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# ejemplar nuevo se eliminará definitivamente de la carpeta de importación.',
        many: '# de ejemplares nuevos se eliminarán definitivamente de la carpeta de importación.',
        other: '# ejemplares nuevos se eliminarán definitivamente de la carpeta de importación.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# ejemplar nuevo pasará a la carpeta de duplicados.',
        many: '# de ejemplares nuevos pasarán a la carpeta de duplicados.',
        other: '# ejemplares nuevos pasarán a la carpeta de duplicados.',
      }),
    apply: {
      books: 'Ejecutar',
      regroup: 'Mover las carpetas',
      back: 'Devolver a su sitio',
      folders: (count) => `Eliminar ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# libro colocado',
          many: '# de libros colocados',
          other: '# libros colocados',
        }),
        replaced
          ? pick(replaced, { one: '# sustituido', many: '# sustituidos', other: '# sustituidos' })
          : '',
        discarded
          ? pick(discarded, {
              one: '# ejemplar descartado',
              many: '# de ejemplares descartados',
              other: '# ejemplares descartados',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Eliminadas: ${folders(count)}.`,
    foldersLeft: (count) => `Ya no están vacías y se conservan: ${folders(count)}.`,
    stopped: 'Cancelado: el resto no se ha tocado.',
    coversLeft: (count) =>
      pick(count, {
        one: '# imagen de portada no se ha podido mover con los libros.',
        many: '# de imágenes de portada no se han podido mover con los libros.',
        other: '# imágenes de portada no se han podido mover con los libros.',
      }),
    skipped: (count) => `Se han quedado donde están: ${books(count)}`,
    unknownBook: 'Un libro',
    skippedBecause: {
      already_exists: 'Allí ya hay un archivo con este nombre.',
      duplicate_changed:
        'El archivo ha cambiado desde que se examinó o al final no es un duplicado.',
      other_drive: 'Está en otro disco: los archivos solo se mueven, nunca se copian.',
    },
    toolbar: (percent) => (percent === null ? 'Colocando…' : `Colocando ${percent}${S}%`),
  },
  duplicates: {
    find: 'Buscar duplicados…',
    findTitle: 'Buscar duplicados',
    intro: (category) =>
      `Busca en «${category}» los libros que están repetidos: el mismo archivo, el mismo tomo en otro escaneo, archivo o formato, o el mismo nombre.`,
    noCategory: 'Abre antes una categoría con libros.',
    stages: 'Qué buscar',
    stageIdentical: 'Archivos idénticos (siempre)',
    stageSimilar: 'Las mismas primeras páginas en otro archivo o formato',
    stageScan:
      'El mismo tomo en otro escaneo (compara todas las páginas de los candidatos probables)',
    stageName: 'El mismo nombre (Tomo 01 / Tomo 1): una sugerencia que tú confirmas',
    markSimilar:
      'Marcar directamente para quitar los ejemplares con las mismas páginas (si no, solo los archivos idénticos; los demás se confirman grupo a grupo)',
    markScan:
      'Marcar también otro escaneo del mismo tomo si coincide al menos el 90 % de las páginas (solo dentro de la misma carpeta principal y nunca el que tiene las páginas más grandes; una versión en blanco y negro o en otro idioma puede parecer igual)',
    scope: 'Dónde buscar',
    scopeAll: (count) => `En toda la categoría (${books(count)})`,
    scopePart: (name, count) => `Solo en «${name}» (${books(count)})`,
    threshold: 'Cuánto deben parecerse las primeras páginas',
    thresholds: { strict: 'Muchísimo', normal: 'Normal', loose: 'Más o menos' },
    rulesTitle: 'Qué ejemplar se queda',
    rulesHint: 'De arriba abajo: decide la primera regla que distingue los ejemplares.',
    rule: {
      complete: 'Sin páginas que falten',
      noCopyName: 'Un nombre sin «copia»',
      nameStyle: 'El estilo de nombre preferido',
      format: 'El formato preferido',
      resolution: 'Las páginas más grandes (desde un 15 %)',
      noExtras: 'Sin páginas de más al principio o al final',
      pages: 'Más páginas',
      shortestPath: 'La ruta más corta',
      largerFile: 'El archivo más grande',
      newest: 'El más reciente',
      oldest: 'El más antiguo',
      hasComicInfo: 'Con ComicInfo',
      sameBytes: 'El primero de los archivos idénticos',
      preferred: 'El de la biblioteca',
    },
    nameStyle: 'Estilo de los nombres',
    nameStyles: {
      underscores: 'Con guiones bajos (Asterix_01)',
      spaces: 'Con espacios (Asterix 01)',
    },
    ruleUp: (name) => `Subir «${name}»`,
    ruleDown: (name) => `Bajar «${name}»`,
    formatOrder: 'Formatos, el preferido primero',
    formatUp: (name) => `Dar más prioridad a ${name}`,
    start: 'Buscar',
    again: 'Volver a buscar',
    pause: 'Pausar',
    resume: 'Reanudar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    show: (count) => `Mostrar ${groups(count)}`,
    phase: {
      listing: 'Haciendo la lista de libros…',
      hashing: 'Comparando archivos…',
      fingerprinting: 'Comparando las primeras páginas…',
      scanning: 'Comparando todas las páginas de los candidatos…',
      grouping: 'Agrupando…',
    },
    starting: 'Iniciando…',
    progressLabel: 'Progreso',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'En pausa',
    none: 'No se han encontrado duplicados.',
    found: (g, b) =>
      `${pick(g, {
        one: '# grupo encontrado',
        many: '# de grupos encontrados',
        other: '# grupos encontrados',
      })}, con ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# libro sin comparar el contenido',
                many: '# de libros sin comparar el contenido',
                other: '# libros sin comparar el contenido',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# libro sin abrir',
                many: '# de libros sin abrir',
                other: '# libros sin abrir',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['otros escaneos sin buscar'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# libro sin comparar página a página',
                many: '# de libros sin comparar página a página',
                other: '# libros sin comparar página a página',
              }),
            ]
          : []),
      ];
      return `La búsqueda se ha cancelado y el resultado no está completo${parts.length ? `: ${parts.join(', ')}` : ''}. Si vuelves a buscar, continuará desde ahí.`;
    },
    duration: (time) => `Duración ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} de ${n(of)} · Duración ${time}${left === null ? '' : ` · falta ${left} en esta fase`}`,
    about: (minutes) => {
      if (minutes < 1) return 'menos de un minuto';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `aprox. ${m} min` : m === 0 ? `aprox. ${h} h` : `aprox. ${h} h ${m} min`;
    },
    truncatedNote: 'Más de 200.000 libros: el resto no se ha examinado.',
    notComparable: (count) =>
      pick(count, {
        one: '# libro no se ha podido comparar por sus páginas (portadilla de un solo color).',
        many: '# de libros no se han podido comparar por sus páginas (portadilla de un solo color).',
        other: '# libros no se han podido comparar por sus páginas (portadilla de un solo color).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# libro no se ha podido comparar página a página (menos de 5 páginas, demasiado grande o dañado).',
        many: '# de libros no se han podido comparar página a página (menos de 5 páginas, demasiado grandes o dañados).',
        other:
          '# libros no se han podido comparar página a página (menos de 5 páginas, demasiado grandes o dañados).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: 'No se ha podido leer # libro.',
        many: 'No se han podido leer # de libros.',
        other: 'No se han podido leer # libros.',
      }),
    cachePartly:
      'La búsqueda no ha podido guardar todo lo que ha leído: la próxima volverá a leer algunos libros.',
    cacheNone: 'La búsqueda no ha podido guardar lo que ha leído: la próxima empezará de cero.',
    toolbarDone: (g) => `Duplicados: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicados…'
        : `Duplicados ${percent}${S}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicados · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} por quitar de ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} por confirmar`,
    groupPlan: (remove, open) =>
      `1 se queda, ${n(remove)} por quitar${open ? `, ${n(open)} por confirmar` : ''}`,
    undecided: (count) => `${n(count)} sin decidir`,
    groupsLabel: 'Grupos',
    copiesLabel: (pos, count, kind) => `Grupo ${n(pos)} de ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'decidido',
    groupUndecided: 'sin decidir',
    groupNothing: 'nada que quitar',
    groupShown: 'solo informativo',
    onlyShown: (count) =>
      pick(count, {
        one: '# solo informativo',
        many: '# solo informativos',
        other: '# solo informativos',
      }),
    kind: {
      identical: 'idénticos',
      scan: 'mismo tomo',
      similar: 'mismas primeras páginas',
      contained: 'uno dentro del otro',
      partial: 'iguales en parte',
      name: 'mismo nombre',
    },
    state: {
      keep: 'Se queda',
      remove: 'Por quitar',
      suggested: '¿Un duplicado? Tú decides',
      same: 'Mismo archivo (otro nombre)',
      open: 'Sin decidir',
      shown: 'No es un duplicado, solo informativo',
    },
    reason: (rule) => `porque: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'elegido por ti',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `en realidad es ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} por página`,
    brokenPages: (count) =>
      pick(count, {
        one: '# página ilegible',
        many: '# de páginas ilegibles',
        other: '# páginas ilegibles',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `el ${n(Math.round(share * 100))}${S}% de sus páginas está en ${name === null ? 'el ejemplar que se queda' : `«${name}»`}`,
    containedIn: (name) => `contenido en «${name}»`,
    contains: (name) => `contiene «${name}»`,
    samePages: 'todas las páginas iguales',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} solo aquí, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, {
              one: 'aquí falta # página',
              many: 'aquí faltan # de páginas',
              other: 'aquí faltan # páginas',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# página distinta',
                many: '# de páginas distintas',
                other: '# páginas distintas',
              })} ${AT[at]}`
            : `${pages(mine)} aquí, ${n(theirs)} allí, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'y # diferencia más',
        many: 'y # de diferencias más',
        other: 'y # diferencias más',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'la referencia' : `difiere en ${d} de 64`),
    links: (count) =>
      pick(count, {
        one: '# nombre para este archivo',
        many: '# de nombres para este archivo',
        other: '# nombres para este archivo',
      }),
    keepThis: 'Conservar este',
    mark: 'Quitar',
    unmark: 'No quitar',
    read: 'Leer',
    applyRules: 'Aplicar reglas',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Quitar…' : `Quitar ${copies(count)} de ${groups(from)} (${bytes(size)})…`,
    more: 'Más…',
    less: 'Menos',
    advanced: 'Avanzado: qué buscar y qué ejemplar se queda',
    script: 'Exportar script…',
    rules: 'Reglas…',
    help: 'Intro conserva un ejemplar, Espacio marca uno, Supr quita los ejemplares marcados.',
    webNote:
      'Intro conserva un ejemplar, Espacio marca uno. Este servidor no tiene carpeta de duplicados: exporta un script y ejecútalo tú, o indica una carpeta (guía del servidor, «Cleaning up duplicates»).',
    empty: 'Ya no quedan duplicados.',
    dedupeTitle: { trash: 'Quitar duplicados', move: 'Mover a la carpeta de duplicados' },
    wayLegend: 'Destino',
    wayTrash: 'A la papelera',
    wayMove: 'A la carpeta de duplicados',
    wayFolder: (path) => `Carpeta: ${path}`,
    wayNoFolder: 'Aún no se ha elegido ninguna carpeta.',
    wayFolderHint:
      'Una carpeta vacía en el mismo disco. Se conserva la ruta dentro de la categoría, los análisis omiten la carpeta y la vacías tú.',
    chooseFolder: 'Elegir carpeta…',
    onlyCertain: (count) =>
      pick(count, {
        one: '# libro no está incluido',
        many: '# de libros no están incluidos',
        other: '# libros no están incluidos',
      }) +
      ': el servidor solo mueve ejemplares con los mismos bytes o con todas las páginas iguales.',
    dedupeCovers: (count) =>
      pick(count, {
        one: '# imagen de portada que estaba al lado no se ha podido mover.',
        many: '# de imágenes de portada que estaban al lado no se han podido mover.',
        other: '# imágenes de portada que estaban al lado no se han podido mover.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} de ${groups(g)} ${pick(count, {
        one: 'se moverá',
        many: 'se moverán',
        other: 'se moverán',
      })} ${TO[way]} (${bytes(size)}), junto con las imágenes de portada que estén al lado. Cada archivo se comprueba otra vez justo antes: si ha cambiado desde la búsqueda, se queda donde está.`,
    dedupeKeep: 'se queda',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupo sin decidir se queda como está.',
        many: '# de grupos sin decidir se quedan como están.',
        other: '# grupos sin decidir se quedan como están.',
      }),
    dedupePartial:
      'La búsqueda se canceló: entre los libros sin examinar puede haber un ejemplar mejor.',
    dedupeConfirm: (count, way) => `Mover ${books(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `No se ha movido nada ${TO[way]}.`
        : `${pick(count, {
            one: 'Se ha movido # libro',
            many: 'Se han movido # de libros',
            other: 'Se han movido # libros',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Cancelado: el resto se queda donde está.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# libro se ha quedado donde está:',
        many: '# de libros se han quedado donde están:',
        other: '# libros se han quedado donde están:',
      }),
    scriptTitle: 'Exportar un script de limpieza',
    scriptIntro: (count, size) =>
      `Un script de shell para ${copies(count)} (${bytes(size)}) que tú lees y ejecutas donde está la biblioteca: Comic Commander nunca lo ejecuta. Cada paso vuelve a comprobar los archivos.`,
    scriptAction: 'Qué hace el script',
    scriptMove: 'Mover los ejemplares a una carpeta',
    scriptDelete: 'Eliminar definitivamente los ejemplares',
    scriptTarget: 'Carpeta para los ejemplares',
    scriptTargetHint: 'Vacía o ya usada para esto, con la ruta válida donde se ejecuta el script.',
    scriptReplace: 'Sustituir el principio de las rutas',
    scriptReplaceHint:
      'Si la biblioteca tiene otro nombre donde se ejecuta el script: en un contenedor /comics, en el host /mnt/user/Comics.',
    scriptFrom: 'Principio aquí',
    scriptTo: 'Principio allí',
    scriptPreview: 'Primeros pasos',
    scriptPreviewing: 'Creando la vista previa…',
    scriptMaking: 'Creando el script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# ruta empieza de otra forma y se queda como está.',
        many: '# de rutas empiezan de otra forma y se quedan como están.',
        other: '# rutas empiezan de otra forma y se quedan como están.',
      }),
    scriptLeftOut: (count) =>
      pick(count, {
        one: '# ejemplar excluido',
        many: '# de ejemplares excluidos',
        other: '# ejemplares excluidos',
      }) + ': un script no puede contener nombres con caracteres de control.',
    scriptSave: 'Guardar…',
    scriptDownload: 'Descargar',
    scriptStore: 'Guardar en el servidor',
    scriptCopy: 'Copiar',
    scriptSaved: (name) => `Guardado: ${name}. Ejecútalo con: sh <archivo>`,
    scriptStored: (path) =>
      `Guardado: ${path}. Esa es la ruta en el contenedor; en el host, busca en la carpeta asignada a /config. Ejecútalo allí con: sh <archivo>`,
    scriptCopied: 'Copiado.',
    scriptNotCopied: 'No se ha podido copiar: usa el archivo.',
  },
};

export default texts;
