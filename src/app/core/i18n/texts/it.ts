import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('it');

const books = (count: number) =>
  pick(count, { one: '# libro', many: '# di libri', other: '# libri' });
const folders = (count: number) =>
  pick(count, { one: '# cartella', many: '# di cartelle', other: '# cartelle' });
const files = (count: number) => pick(count, { one: '# file', many: '# di file', other: '# file' });
const pages = (count: number) =>
  pick(count, { one: '# pagina', many: '# di pagine', other: '# pagine' });
const groups = (count: number) =>
  pick(count, { one: '# gruppo', many: '# di gruppi', other: '# gruppi' });
const copies = (count: number) =>
  pick(count, { one: '# copia', many: '# di copie', other: '# copie' });

/** „3 min fa“, „il 28 dic 2026, 18:56“. */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'poco fa';
  if (s < 3600) return `${Math.floor(s / 60)} min fa`;
  if (s < 86400) return `${Math.floor(s / 3600)} h fa`;
  return `il ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Mostra nel Finder',
  explorer: 'Mostra in Esplora file',
  other: 'Mostra nel gestore di file',
}[fileManager()];

const TO = { trash: 'nel Cestino', move: 'nella cartella dei duplicati' };
const AT = { start: 'all’inizio', middle: 'nel mezzo', end: 'alla fine' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoria ${i + 1}`]),
    ),
    'app.palette': 'Tavolozza dei comandi…',
    'app.manageCategories': 'Gestisci categorie…',
    'app.importConfig': 'Importa vecchia configurazione…',
    'app.generateThumbs': 'Genera miniature…',
    'app.findDuplicates': 'Trova duplicati…',
    'app.showDuplicates': 'Mostra duplicati',
    'app.importBooks': 'Importa nuovi fumetti…',
    'app.groupBooks': 'Raggruppa fumetti sparsi…',
    'app.regroupBooks': 'Riorganizza fumetti…',
    'app.removeEmptyFolders': 'Elimina cartelle vuote…',
    'app.settings': 'Impostazioni…',
    'app.defaultApp': 'Imposta come app predefinita per i fumetti…',
    'app.about': 'Informazioni su Comic Commander',
    'app.quit': 'Esci',
    'app.rescan': 'Analizza di nuovo la categoria',
    'app.focusMenu': 'Barra dei menu',
    'view.focusFilter': 'Filtro',
    'view.mode.flat': 'Vista: tutti i libri',
    'view.mode.series': 'Vista: serie',
    'view.mode.folders': 'Vista: cartelle',
    'view.look.grid': 'Aspetto: griglia',
    'view.look.shelf': 'Aspetto: scaffale',
    'view.look.toggle': 'Alterna griglia / scaffale',
    'view.sizeUp': 'Copertine più grandi',
    'view.sizeDown': 'Copertine più piccole',
    'view.sort.path': 'Ordine: cartella e nome',
    'view.sort.name': 'Ordine: nome del file',
    'view.sort.series': 'Ordine: serie e numero',
    'view.sort.date': 'Ordine: prima i più recenti',
    'view.sort.size': 'Ordine: prima i più grandi',
    'view.toTop': 'Vai all’inizio',
    'view.toBottom': 'Vai alla fine',
    'grid.left': 'Cursore a sinistra',
    'grid.right': 'Cursore a destra',
    'grid.up': 'Cursore in su',
    'grid.down': 'Cursore in giù',
    'grid.pageUp': 'Pagina in su',
    'grid.pageDown': 'Pagina in giù',
    'grid.home': 'Primo libro',
    'grid.end': 'Ultimo libro',
    'grid.read': 'Leggi',
    'grid.menu': 'Azioni per il libro…',
    'grid.escape': 'Cancella filtro',
    'grid.levelUp': 'Livello superiore',
    'book.openExternal': 'Apri con l’app predefinita',
    'book.download': 'Scarica',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtra per questa serie',
    'book.openFolder': 'Apri cartella',
    'book.copyPath': 'Copia percorso',
    'reader.next': 'Pagina successiva',
    'reader.prev': 'Pagina precedente',
    'reader.right': 'Pagina a destra',
    'reader.left': 'Pagina a sinistra',
    'reader.first': 'Prima pagina',
    'reader.last': 'Ultima pagina',
    'reader.rightEnd': 'Ultima pagina a destra',
    'reader.leftEnd': 'Ultima pagina a sinistra',
    'reader.toggleMode': 'Pagina singola / scorrimento',
    'reader.zoom.width': 'Adatta alla larghezza',
    'reader.zoom.height': 'Adatta all’altezza',
    'reader.zoom.page': 'Adatta alla pagina',
    'reader.zoom.full': 'Dimensioni reali',
    'reader.zoom.next': 'Modalità zoom successiva',
    'reader.zoom.prev': 'Modalità zoom precedente',
    'reader.zoomIn': 'Ingrandisci',
    'reader.zoomOut': 'Riduci',
    'reader.toggleZoomSlider': 'Mostra il cursore dello zoom',
    'reader.rotateLeft': 'Ruota a sinistra',
    'reader.rotateRight': 'Ruota a destra',
    'reader.toggleToolbar': 'Mostra sempre la barra strumenti',
    'reader.toggleRtl': 'Da destra a sinistra (manga)',
    'reader.fullscreen': 'Schermo intero',
    'reader.nextBook': 'Libro successivo',
    'reader.prevBook': 'Libro precedente',
    'reader.close': 'Torna alle copertine',
  },
  errors: {
    not_found: 'La cartella non esiste.',
    permission_denied: 'Accesso negato.',
    not_a_directory: 'Questa non è una cartella.',
    invalid_path: 'Inserisci un percorso assoluto (o uno che inizia con ~).',
    no_home_directory: 'Impossibile determinare la tua cartella Inizio.',
    io: 'Impossibile leggere la cartella.',
    invalid_categories: 'Impossibile salvare le categorie: controlla i dati inseriti.',
    invalid_legacy_config: 'Questo file non è una configurazione del vecchio Comic Commander.',
    unknown_category: 'Questa categoria non esiste più.',
    archive_error: 'Il libro è danneggiato o ha un formato che non può essere letto.',
    archive_too_large: 'Il libro è troppo grande per essere letto in sicurezza.',
    archive_encrypted: 'Il libro è cifrato.',
    unsupported_format: 'Questo formato di libro non è ancora supportato.',
    unsupported_image: 'Impossibile leggere l’immagine.',
    no_image: 'Il libro non contiene immagini.',
    timeout: 'La lettura del libro ha richiesto troppo tempo.',
    busy: 'Troppe operazioni in corso: riprova.',
    unknown_book: 'Il libro non è più nell’elenco: analizza di nuovo la categoria.',
    program_not_found: 'Impossibile avviare il gestore di file.',
    job_running: 'Questa operazione è già in corso.',
    invalid_menu: 'Impossibile creare il menu.',
    outside_library: 'La cartella deve trovarsi nella libreria del server.',
    invalid_settings: 'Questo file non è un’esportazione delle impostazioni di Comic Commander.',
    duplicate_changed:
      'Il file è cambiato dopo la ricerca o non è una copia esatta: è rimasto dov’è.',
    trash_failed: 'Impossibile spostare il file nel Cestino.',
    already_exists: 'La cartella dei duplicati contiene già un file con questo nome.',
    other_drive:
      'La cartella dei duplicati è su un altro disco: i file vengono solo spostati, mai copiati.',
    read_only: 'La libreria è di sola lettura: non si può spostare nulla.',
    move_failed: 'Impossibile spostare il file.',
    invalid_move_dir:
      'Questa cartella non può accogliere i duplicati. Scegli una cartella vuota (o quella usata finora) che non sia una categoria e non ne contenga.',
    invalid_import_dir:
      'La cartella di importazione del server non è utilizzabile: deve esistere, essere scrivibile e non contenere categorie.',
    plan_expired: 'Questo piano non è più valido: esegui di nuovo l’esame.',
    old_set_aside:
      'Il vecchio libro è nella cartella dei duplicati: quello nuovo non ha potuto prenderne il posto e non è stato possibile rimettere a posto il vecchio.',
    moved_partly:
      'È stato possibile spostare solo una parte della cartella: il resto è ancora al vecchio posto. Controllale entrambe.',
    exports_full: 'La cartella degli script sul server è piena: elimina quelli vecchi.',
    export_too_large: 'Lo script sarebbe troppo grande. Rimuovi prima una parte delle copie.',
    invalid_export: 'Inserisci percorsi assoluti, ad esempio /mnt/user/Comics.',
    backend_unavailable: 'Il servizio non risponde.',
    unknown: 'Qualcosa è andato storto.',
  },
  settings: {
    title: 'Impostazioni',
    search: 'Cerca nelle impostazioni',
    searchPlaceholder: 'Cerca…',
    sectionsLabel: 'Sezioni',
    sections: {
      general: 'Generali',
      grid: 'Copertine',
      reader: 'Lettore',
      thumbs: 'Miniature',
      storage: 'Cache',
      file: 'Esporta e importa',
    },
    results: (count) =>
      pick(count, {
        one: '# impostazione trovata',
        many: '# di impostazioni trovate',
        other: '# impostazioni trovate',
      }),
    noResults: 'Nessuna impostazione corrisponde.',
    labels: {
      'general.language': 'Lingua',
      'appearance.theme': 'Combinazione di colori',
      'grid.titles': 'Mostra il nome del file sotto ogni copertina',
      'grid.look': 'Aspetto di una nuova categoria',
      'grid.size': 'Dimensione delle copertine di una nuova categoria',
      'reader.mode': 'Pagine',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Leggi da destra a sinistra (manga)',
      'reader.preload': 'Pagine caricate in anticipo',
      'reader.zoomSlider': 'Mostra il cursore dello zoom',
      'reader.toolbarPinned': 'Mostra sempre la barra strumenti',
      'thumbs.auto': 'Crea le copertine mancanti dopo ogni analisi',
      'thumbs.threads': 'Thread per generare le miniature',
      'covers.readSidecars': 'Usa le miniature accanto ai libri',
      'covers.writeSidecars': 'Salva le nuove copertine accanto ai libri',
      'covers.cacheLimitMb': 'Cache delle copertine, al massimo (MB)',
      'reader.cacheLimitMb': 'Pagine estratte, al massimo (MB)',
    },
    hints: {
      'general.language': 'Cambia subito, senza riavviare.',
      'appearance.theme':
        'Scuro è la combinazione del vecchio Comic Commander; Carta e Inchiostro sono pensate per i fumetti.',
      'grid.titles': '',
      'grid.look': 'Una categoria che hai già aperto mantiene il suo aspetto.',
      'grid.size': 'Una categoria che hai già aperto mantiene la sua dimensione.',
      'reader.mode': 'Una pagina alla volta oppure tutte le pagine una sotto l’altra.',
      'reader.zoom': 'A cosa il lettore adatta una pagina. Il lettore ricorda ciò che scegli lì.',
      'reader.rtl':
        'I libri per cui il ComicInfo lo indica vengono comunque letti da destra a sinistra.',
      'reader.preload': 'Con più pagine si sfoglia più in fretta, ma serve più memoria.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Lavora in silenzio in background; disattivalo per risparmiare la batteria o non svegliare un NAS a riposo.',
      'thumbs.threads':
        '0 sceglie un numero adatto a questo computer (al massimo 4). Valori più alti creano altrettante copertine alla volta; richiedono più memoria e su un singolo disco rigido possono risultare più lenti.',
      'covers.readSidecars':
        'File come “Volume.jpg” o “Volume_xl.jpg”, lasciati lì dal vecchio Comic Commander.',
      'covers.writeSidecars':
        'Normalmente disattivato: Comic Commander non scrive nulla nelle tue cartelle di fumetti. Se lo attivi, ogni nuova copertina viene salvata anche accanto al suo libro (“Volume.cbz.jpg”); i file esistenti non vengono mai sostituiti.',
      'covers.cacheLimitMb':
        'Quando la cache è piena, vengono eliminate per prime le copertine più vecchie.',
      'reader.cacheLimitMb':
        'Le pagine dei libri 7z e RAR solidi vengono estratte una volta per la lettura.',
    },
    options: {
      'general.language': { system: 'Come il sistema' },
      'appearance.theme': {
        dark: 'Scuro',
        light: 'Chiaro',
        system: 'Come il sistema',
        paper: 'Carta',
        ink: 'Inchiostro',
      },
      'grid.look': { grid: 'Griglia', shelf: 'Scaffale' },
      'grid.size': {
        category: 'Quella predefinita della categoria',
        smallest: 'La più piccola',
        largest: 'La più grande',
      },
      'reader.mode': { single: 'Pagina singola', continuous: 'Scorrimento continuo' },
      'reader.zoom': {
        width: 'Adatta alla larghezza',
        height: 'Adatta all’altezza',
        page: 'Adatta alla pagina',
        full: 'Dimensioni reali',
        custom: 'Zoom personalizzato',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modificata',
    resetSection: 'Ripristina questa sezione',
    resetAll: 'Ripristina tutte le impostazioni',
    resetAllQuestion: 'Riportare tutte le impostazioni ai valori predefiniti?',
    reset: 'Ripristina',
    cancel: 'Annulla',
    close: 'Chiudi',
    usageTitle: 'Spazio occupato',
    usageLoading: 'Calcolo in corso…',
    coverUsage: (count, size) => `Copertine: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Pagine estratte: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Svuota la cache delle copertine',
    clearPages: 'Elimina le pagine estratte',
    cleared: 'La cache è stata svuotata.',
    clearFailed: 'Impossibile svuotare la cache.',
    clearWhileJob: 'Non ora: è in corso la generazione delle miniature.',
    defaultAppTitle: 'App predefinita per i fumetti',
    defaultAppIntroDirect:
      'Apri i file di fumetti (.cbz, .cbr, .cb7, .cbt) direttamente in Comic Commander con un doppio clic.',
    defaultAppIntroWindows:
      'Registra Comic Commander per i file di fumetti (.cbz, .cbr, .cb7, .cbt). Se Windows ha già assegnato un formato a un’altra app, si apriranno le Impostazioni di Windows per la conferma.',
    defaultAppUnavailable:
      'L’app predefinita si può impostare solo dall’app installata (non da una build di sviluppo locale).',
    defaultAppFormatsLabel: 'Formati di fumetti',
    defaultAppLoading: 'Verifica dell’app predefinita attuale…',
    defaultAppLoadFailed: 'Impossibile verificare l’app predefinita attuale.',
    defaultAppIsDefault: 'App predefinita',
    defaultAppOther: (app) => `Attuale: ${app}`,
    defaultAppNotDefault: 'Non impostata',
    defaultAppUnknown: 'Sconosciuta',
    defaultAppAllSet: 'Comic Commander è l’app predefinita per tutti i formati di fumetti.',
    defaultAppApplyAll: 'Imposta per tutti i formati di fumetti',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Imposta per # formato selezionato',
        many: 'Imposta per # di formati selezionati',
        other: 'Imposta per # formati selezionati',
      }),
    defaultAppOpenSettings: 'Imposta nelle Impostazioni di Windows…',
    defaultAppSelectAll: 'Seleziona tutto',
    defaultAppRefresh: 'Verifica di nuovo',
    defaultAppApplied:
      'Comic Commander è ora l’app predefinita per i formati di fumetti selezionati.',
    defaultAppOpenedSettings:
      'Registrazione completata. Conferma i formati di fumetti nelle Impostazioni di Windows: lo stato si aggiorna al tuo ritorno.',
    defaultAppCancelled: 'Annullato: l’app predefinita non è stata modificata.',
    defaultAppPartial: (failed) => `Impossibile modificare alcuni formati (${failed}).`,
    defaultAppFailed: (reason) => `Impossibile impostare l’app predefinita: ${reason}`,
    fileIntro:
      'Tutte le impostazioni in un unico file, da conservare o da portare su un altro computer. Le categorie e le posizioni di lettura non sono incluse.',
    fileIntroWeb:
      'Tutte le impostazioni in un unico file. Nel browser, lingua, colori e lettore riguardano questo dispositivo; i limiti della cache riguardano il server.',
    export: 'Esporta…',
    import: 'Importa…',
    exported: (name) => `Salvato come ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# impostazione importata.',
        many: '# di impostazioni importate.',
        other: '# impostazioni importate.',
      }),
    importReplaces: 'L’importazione sostituisce le impostazioni attuali.',
    chooseFile: 'File delle impostazioni',
    warning: {
      broken: (file) =>
        `Il file delle impostazioni era danneggiato ed è stato messo da parte${file ? ` (${file})` : ''}. Sono in uso i valori predefiniti.`,
      unreadable: 'Impossibile leggere le impostazioni. Le modifiche non vengono salvate.',
      newer_version:
        'Le impostazioni provengono da una versione più recente. Le modifiche non vengono salvate.',
      invalid_value: (key) => `Un valore non valido è stato ignorato (${key}).`,
      unknown_dropped: 'Un’impostazione sconosciuta è stata ignorata.',
      not_imported:
        '“Salva le nuove copertine accanto ai libri” non viene mai ripresa da un file: attivala qui, se la vuoi.',
      other: 'Si è verificato un problema con le impostazioni.',
    },
    saveFailed: (reason) => `Impossibile salvare le impostazioni: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Categoria',
    noCategory: 'Nessuna categoria',
    manage: 'Gestisci categorie…',
    importOld: 'Importa vecchia configurazione…',
    rescan: 'Analizza di nuovo',
    cancel: 'Annulla',
    listLabel: 'Fumetti',
    books,
    updated: (ms, now) => `aggiornato ${ago(ms, now)}`,
    refreshing: 'aggiornamento…',
    stopInfo: 'Interrompi la lettura di ComicInfo (riprende con la prossima analisi)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Lettura di serie, numero e autori dai libri (ComicInfo.xml) – ' +
      (left === null ? 'tempo rimanente non ancora noto' : `ancora ${left}`),
    scanning: (bookCount, dirs) => `Analisi… ${books(bookCount)} in ${folders(dirs)}`,
    cancelled: (count) =>
      'Analisi annullata – ' +
      pick(count, {
        one: '# libro trovato finora',
        many: '# di libri trovati finora',
        other: '# libri trovati finora',
      }),
    unreachable: (ms) => `Cartella non raggiungibile – situazione del ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# cartella collegata ignorata',
        many: '# di cartelle collegate ignorate',
        other: '# cartelle collegate ignorate',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# cartella illeggibile',
        many: '# di cartelle illeggibili',
        other: '# cartelle illeggibili',
      }),
    truncated: 'Troppi libri: l’elenco si ferma a 500.000.',
    noBooks: (exts) => `Nessun libro di tipo ${exts.join(' ')} in questa cartella.`,
    firstStartTitle: 'Ancora nessuna categoria',
    firstStartText:
      'Una categoria è una cartella di fumetti, analizzata con tutte le sue sottocartelle. Puoi aggiungerne più di una.',
    createCategory: 'Crea categoria…',
    useComics: (dir) => `Usa ${dir}`,
    editCategory: 'Modifica categoria…',
    configBroken: 'Il file delle categorie era danneggiato ed è stato messo da parte.',
    serverRestarted:
      'Il server è stato riavviato: le copertine e le pagine mostrate qui non sono più aggiornate.',
    reload: 'Ricarica',
    settingsProblem: 'C’è un problema con le impostazioni.',
    openSettings: 'Apri impostazioni…',
  },
  grid: {
    gridLabel: 'Fumetti',
    filter: 'Filtro',
    filterPlaceholder: 'Filtro  (+con  -senza  "di seguito")',
    filterHint:
      'Parole: almeno una di esse. +parola deve esserci, -parola non deve esserci. "più parole" (o \'…\'): esattamente una dopo l’altra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Cancella filtro',
    thumbSize: 'Dimensione delle copertine',
    sort: 'Ordine',
    sortModes: {
      path: 'Cartella e nome',
      name: 'Nome del file',
      series: 'Serie e numero',
      date: 'Prima i più recenti',
      size: 'Prima i più grandi',
    },
    views: { flat: 'Tutti i libri', series: 'Serie', folders: 'Cartelle' },
    viewLabel: 'Vista',
    looks: { grid: 'Griglia', shelf: 'Scaffale' },
    lookLabel: 'Aspetto',
    topOf: { flat: '', series: 'Tutte le serie', folders: 'Tutte le cartelle' },
    levelNav: 'Livello',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# volume', many: '# di volumi', other: '# volumi' })
          : books(total);
      return (
        `${kind === 'series' ? 'Serie' : 'Cartella'} ${name}, ` +
        (count === total ? all : `${n(count)} di ${all}`) +
        (read ? `, ${pick(read, { one: '# letto', many: '# letti', other: '# letti' })}` : '')
      );
    },
    groupMenu: (name) => `Azioni per ${name}`,
    openGroup: 'Apri',
    readGroup: 'Leggi il primo non letto',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nome', folder: 'cartella' },
    toTop: 'Vai all’inizio',
    toBottom: 'Vai alla fine',
    noMatch: 'Nessun libro corrisponde al filtro.',
    focused: (name, pos, count) => `${name}, ${n(pos)} di ${n(count)}`,
    bookMenu: (name) => `Azioni per ${name}`,
    read: 'Leggi',
    openExternal: 'Apri con l’app predefinita',
    download: 'Scarica',
    reveal: REVEAL,
    filterSeries: 'Filtra per questa serie',
    openFolder: 'Apri cartella',
    copyPath: 'Copia percorso',
    copied: 'Percorso copiato.',
    notCopied: 'Impossibile copiare il percorso: i browser lo consentono solo tramite HTTPS.',
  },
  reader: {
    back: 'Torna alle copertine',
    backKey: 'Esc',
    page: (page, count) => `Pagina ${page} di ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Vai alla pagina',
    loading: 'Apertura del libro…',
    unpacking: 'Estrazione…',
    modeSingle: 'Pagina singola (S)',
    modeContinuous: 'Scorrimento continuo (S)',
    zoom: 'Zoom',
    zoomMode: 'Modalità zoom',
    fitWidth: 'Adatta alla larghezza',
    fitHeight: 'Adatta all’altezza',
    fitPage: 'Adatta alla pagina',
    fullSize: 'Dimensioni reali',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalizzato',
    zoomSlider: 'Mostra il cursore dello zoom',
    percent: (p) => `${p}%`,
    rotateLeft: 'Ruota a sinistra',
    rotateRight: 'Ruota a destra',
    toolbarPinned: 'Mostra sempre la barra strumenti',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Rotazione: ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Da destra a sinistra (M)',
    mangaFromInfo: 'Da destra a sinistra: lo indica il libro (ComicInfo) (M)',
    fullscreen: 'Schermo intero (F11)',
    nextBook: 'Libro successivo (])',
    prevBook: 'Libro precedente ([)',
    pageFailed: 'Impossibile mostrare questa pagina.',
    retry: 'Riprova',
    bookFailed: 'Impossibile leggere questo libro.',
    openExternal: 'Apri con l’app predefinita',
    download: 'Scarica',
    readerLabel: (name) => `Lettore: ${name}`,
    firstOfList: 'Questo è il primo libro dell’elenco.',
    lastOfList: 'Questo è l’ultimo libro dell’elenco.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'File',
    view: 'Vista',
    category: 'Categoria',
    read: 'Lettura',
    help: 'Aiuto',
    order: 'Ordine',
    zoom: 'Zoom',
    paletteTitle: 'Tavolozza dei comandi',
    palettePlaceholder: 'Digita un comando…',
    paletteEmpty: 'Nessun comando corrisponde.',
    aboutTitle: 'Informazioni su Comic Commander',
    aboutText:
      'Un browser di fumetti per CBZ, CBR, CB7, CBT e PDF: copertine in griglia e lettore integrato.',
    version: 'Versione',
    platform: 'Piattaforma',
    license: 'Licenza',
    licenseText: 'MIT',
    components: 'Componenti',
    componentsText:
      'Componenti open source e relative licenze: THIRD-PARTY-NOTICES.txt (incluso nell’app)',
    source: 'Codice sorgente',
    close: 'Chiudi',
  },
  categories: {
    manageTitle: 'Gestisci categorie',
    listLabel: 'Categorie',
    untitled: '(nuova categoria)',
    add: 'Aggiungi',
    remove: 'Rimuovi',
    moveUp: 'Sposta su',
    moveDown: 'Sposta giù',
    importOld: 'Importa vecchia configurazione…',
    title: 'Titolo',
    titlePlaceholder: 'Nome della cartella, se vuoto',
    folder: 'Cartella',
    folderPlaceholder: '/percorso/dei/fumetti o ~/Comics',
    folderPlaceholderWeb: 'Una cartella sul server, ad es. /comics',
    choose: 'Scegli…',
    extensions: 'Tipi di file',
    icon: 'Icona',
    sizes: 'Dimensioni delle miniature',
    width: 'Larghezza',
    height: 'Altezza',
    suffix: 'Suffisso del file',
    suffixHint:
      'Suffisso dei vecchi file di miniature accanto ai libri, ad es. “_xl” per “Volume_xl.jpg”.',
    defaultSize: 'Predefinita',
    addSize: 'Aggiungi dimensione',
    removeSize: 'Rimuovi dimensione',
    initialFilter: 'Filtro iniziale',
    initialFilterHint: 'Si applica quando la categoria viene aperta per la prima volta.',
    empty:
      'Ancora nessuna categoria. Aggiungine una o importa la configurazione del vecchio Comic Commander.',
    save: 'Salva',
    cancel: 'Annulla',
    discardQuestion: 'Eliminare le modifiche?',
    discard: 'Elimina',
    keepEditing: 'Continua a modificare',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Scegli una cartella.';
        case 'no_extension':
          return 'Scegli almeno un tipo di file.';
        case 'no_size':
          return 'Serve almeno una dimensione per le miniature.';
        case 'too_many_sizes':
          return 'Al massimo cinque dimensioni per le miniature.';
        case 'size_out_of_range':
          return 'Le dimensioni devono essere numeri interi da 32 a 2000 px.';
        case 'bad_suffix':
          return 'Il suffisso non può contenere / \\ : e può avere al massimo 20 caratteri.';
      }
    },
    importTitle: 'Importa vecchia configurazione',
    importIntro: (file) => `Categorie trovate in ${file}:`,
    importNone: 'Il file non contiene categorie utilizzabili.',
    importColTitle: 'Titolo',
    importColFolder: 'Cartella',
    importColTypes: 'Tipi di file',
    importColSizes: 'Dimensioni',
    importColNotes: 'Note',
    importSkipped: 'Non importato:',
    importAdd: 'Aggiungi selezionate',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Cartella non trovata (importata comunque).';
        case 'unsupported_extension':
          return `Il tipo di file ${note.detail ?? ''} non è supportato.`;
        case 'duplicate':
          return 'Esiste già.';
        case 'invalid_dims':
          return `La dimensione ${note.detail ?? ''} non è compresa tra 32 e 2000 px.`;
        case 'invalid_dir':
          return 'Il percorso della cartella non è assoluto.';
        case 'no_extension':
          return 'Nessun tipo di file supportato.';
        case 'too_many':
          return 'È stato raggiunto il limite di 50 categorie.';
      }
    },
  },
  folders: {
    label: 'Cartelle sul server',
    roots: 'Libreria',
    listLabel: (path) => `Cartelle in ${path}`,
    up: 'Cartella superiore',
    open: 'Apri',
    use: 'Usa questa cartella',
    close: 'Chiudi',
    loading: 'Caricamento…',
    empty: 'Qui non ci sono cartelle.',
    truncated: 'Vengono mostrate solo le prime 2000 cartelle.',
  },
  jobs: {
    thumbsTitle: 'Genera miniature',
    thumbsIntro:
      'Crea le copertine mancanti in tutte le dimensioni, così la griglia scorre senza attese. L’app resta utilizzabile; puoi chiudere questa finestra.',
    scope: 'Categorie',
    allCategories: 'Tutte le categorie',
    start: 'Avvia',
    pause: 'Pausa',
    resume: 'Riprendi',
    cancel: 'Annulla',
    close: 'Chiudi',
    again: 'Ripeti',
    counting: (found, existing) =>
      `Conteggio… ${pick(found, { one: '# mancante', many: '# mancanti', other: '# mancanti' })}, ${pick(existing, { one: '# già presente', many: '# già presenti', other: '# già presenti' })}`,
    progressLabel: 'Avanzamento',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Generate',
    skipped: 'Senza immagine',
    errors: 'Errori',
    elapsed: 'Trascorso',
    remaining: 'Rimanente',
    current: 'In corso',
    paused: 'In pausa',
    doneMessage: (count) =>
      pick(count, {
        one: '# miniatura generata.',
        many: '# di miniature generate.',
        other: '# miniature generate.',
      }),
    cancelledMessage: (count) =>
      'Annullato – ' +
      pick(count, {
        one: '# miniatura generata finora.',
        many: '# di miniature generate finora.',
        other: '# miniature generate finora.',
      }),
    nothingToDo: 'Tutte le copertine sono già presenti.',
    errorListTitle: (count) => `Libri con errori (${n(count)})`,
    toolbar: (percent) => `Miniature ${percent}%`,
    toolbarCounting: 'Miniature: conteggio…',
    menuItem: 'Genera miniature…',
  },
  filing: {
    title: {
      imports: 'Importa nuovi fumetti',
      loose: 'Raggruppa fumetti sparsi',
      empty: 'Elimina cartelle vuote',
      regroup: 'Riorganizza fumetti',
    },
    intro: {
      imports: 'Esamina i libri nella cartella di importazione e propone un posto per ciascuno.',
      loose:
        'Cerca i libri che si trovano accanto alle cartelle della libreria, o i volumi che hanno ciascuno una propria cartella (“Godzilla 01”, “Godzilla 02”), e propone una cartella.',
      empty: 'Cerca le cartelle che non contengono alcun file.',
      regroup:
        'Dà un’altra organizzazione alle cartelle delle serie. Vengono spostate cartelle intere, con tutto il contenuto; i nomi restano gli stessi.',
    },
    nothingChanges: 'Non cambia nulla finché non lo dici tu.',
    importFolder: (dir) => `Cartella di importazione: ${dir}`,
    look: 'Esamina',
    lookAgain: 'Esamina di nuovo',
    lookCancelled: 'Annullato: non è stato modificato nulla.',
    keptPlan:
      'Questo piano è stato creato prima del caricamento della pagina. Esegui di nuovo l’esame per includere i libri più recenti.',
    step: {
      listing: 'Elenco dei libri…',
      reading: 'Lettura dei nuovi libri…',
      comparing: 'Confronto con la libreria…',
      planning: 'Scelta delle cartelle…',
      folders: 'Ricerca delle cartelle vuote…',
      filing: 'Spostamento…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} di ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Avanzamento',
    paused: 'In pausa',
    pause: 'Pausa',
    resume: 'Riprendi',
    cancel: 'Annulla',
    close: 'Chiudi',
    nothing: {
      imports: 'La cartella di importazione non contiene libri.',
      loose: 'Tutti i libri si trovano nelle cartelle della libreria.',
      empty: 'Non ci sono cartelle vuote.',
      regroup: 'Tutte le cartelle delle serie sono già organizzate così.',
    },
    layoutLabel: 'Nuove cartelle',
    layout: {
      auto: 'Come nella libreria',
      letters2: 'a/ab/Serie',
      letters1: 'a/Serie',
      series: 'Serie',
      flat: 'Nessuna cartella',
    },
    proposed: (shape) =>
      `La libreria non ha cartelle da cui ricavare un’organizzazione. Proposta: ${shape}; qui sopra puoi sceglierne un’altra.`,
    order: (branches) => `Organizzazione riconosciuta: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nuove copie di libri già presenti',
    discard: {
      delete: 'Elimina definitivamente',
      move: 'Sposta nella cartella dei duplicati',
    },
    why: {
      new: 'Nuovi',
      copy: 'Già nella libreria',
      better: 'Migliori di quelli nella libreria',
      askCopy: 'Forse già nella libreria',
      askBranch: 'Dove vanno?',
      taken: 'Lì un altro file ha già questo nome',
      noSeries: 'Il nome non indica una serie',
      unreadable: 'Illeggibili',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Prendono il posto di quello vecchio, che passa nella cartella dei duplicati.',
      askCopy: 'Restano come sono finché non scegli qualcosa.',
      askBranch: 'Restano come sono finché non scegli qualcosa.',
      taken: 'Restano dove sono.',
      noSeries: 'Mettili in una cartella con il nome della serie ed esegui di nuovo l’esame.',
      unreadable: 'Restano dove sono.',
    },
    needsDuplicates:
      'Solo un server con una cartella dei duplicati (CC_DUPLICATES_MOVE_DIR) sostituisce un libro.',
    allTo: 'Per tutti',
    pages,
    sameAs: (path) => `uguale a ${path}`,
    maybeSameAs: (path) => `simile a ${path}`,
    whatWith: (name) => `Cosa fare con ${name}`,
    stay: 'Lascia dov’è',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nuova cartella)' : ''}`,
    discardIt: { delete: 'Elimina', move: 'Tra i duplicati' },
    replaceIt: 'Sostituisci quello vecchio',
    showMore: (count) =>
      pick(count, {
        one: 'Mostra # altro',
        many: 'Mostra # di altri',
        other: 'Mostra altri #',
      }),
    more: (count) =>
      pick(count, {
        one: '# altro libro arriverà con il prossimo esame.',
        many: '# di altri libri arriveranno con il prossimo esame.',
        other: 'Altri # libri arriveranno con il prossimo esame.',
      }),
    unseen: (count) =>
      pick(count, {
        one: 'La copertina di # libro della libreria non è nota',
        many: 'Le copertine di # di libri della libreria non sono note',
        other: 'Le copertine di # libri della libreria non sono note',
      }) + ': una loro copia si riconosce solo dal nome. “Genera miniature” risolve il problema.',
    mountPoints:
      'Anche la posizione di un disco non montato in questo momento sembra vuota: controlla che nell’elenco non ce ne sia una.',
    folderCount: (count) => `Vuote, comprese le sottocartelle vuote: ${folders(count)}`,
    emptyToo: 'Vengono eliminate anche le cartelle vuote.',
    intoSeries: 'Nella cartella della loro serie',
    merges: 'Cartelle della stessa serie',
    mergesHint:
      'I loro libri vanno in un’unica cartella; un libro il cui nome di file è già occupato lì resta dov’è.',
    nearly: 'Forse la stessa serie',
    seriesHint:
      'Scegli i libri di una serie e scrivine il nome: vanno nella sua cartella, quella esistente o una nuova.',
    seriesName: 'Nome della serie',
    giveSeries: 'Assegna',
    clearSeries: 'Annulla assegnazione',
    filterBooks: 'Filtra i libri',
    lastBooks: (count, when) => `Ultima esecuzione: ${books(count)}, ${when}.`,
    undoingBooks: 'I libri tornano dove l’ultima esecuzione li ha presi.',
    regroupHint: (command: string) =>
      `Qui i libri della stessa serie non vengono riuniti. Lo fa “${command}”.`,
    areaLabel: 'Parte della libreria',
    wholeCategory: 'Tutta la categoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nuova organizzazione',
    chooseShape: 'Da scegliere',
    askShape:
      'Scegli la nuova organizzazione: poi vedrai l’elenco delle cartelle, prima che venga spostato qualcosa.',
    lastRun: (count, area, shape, when) =>
      `Ultima esecuzione: ${folders(count)}${area ? ` di ${area}` : ''} in ${shape}, ${when}.`,
    undo: 'Ripristina…',
    undoing: 'Le cartelle tornano dove l’ultima esecuzione le ha prese.',
    notBack: 'Lascia così',
    nothingBack: 'Nulla dell’ultima esecuzione può essere ripristinato.',
    filterFolders: 'Filtra le cartelle',
    allFolders: 'Tutte',
    moveFolder: (from, to) => `Sposta ${from} in ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – lì c’è già qualcosa, quindi la cartella resta dov’è`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nessuna cartella selezionata.'
        : `${folders(count)} (${books(bookCount)}) da spostare`,
    regroupStays: 'Cosa resta com’è',
    there: (count) =>
      pick(count, {
        one: '# cartella è già al posto giusto',
        many: '# di cartelle sono già al posto giusto',
        other: '# cartelle sono già al posto giusto',
      }),
    loose: (count) =>
      pick(count, {
        one: '# libro sparso',
        many: '# di libri sparsi',
        other: '# libri sparsi',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# altra cartella',
        many: '# di altre cartelle',
        other: 'altre # cartelle',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: '# cartella di serie spostata.',
        many: '# di cartelle di serie spostate.',
        other: '# cartelle di serie spostate.',
      }),
    emptyGone: (count) => `Cartelle vuote eliminate: ${n(count)}.`,
    skippedFolders: (count) => `Lasciate dove sono: ${folders(count)}`,
    unknownFolder: 'Una cartella',
    folderBecause: {
      already_exists: 'Lì c’è già qualcosa con questo nome.',
      not_found: 'La cartella non c’è più.',
      plan_expired: 'La cartella è cambiata dopo l’esame.',
      other_drive: 'Finirebbe su un altro disco: le cartelle vengono solo spostate, mai copiate.',
      move_failed: 'Impossibile spostare la cartella.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} da sistemare${newFolders ? ` (nuove: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} da sostituire` : '',
        stay
          ? pick(stay, {
              one: '# libro resta dov’è',
              many: '# di libri restano dove sono',
              other: '# libri restano dove sono',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nuova copia verrà eliminata definitivamente dalla cartella di importazione.',
        many: '# di nuove copie verranno eliminate definitivamente dalla cartella di importazione.',
        other: '# nuove copie verranno eliminate definitivamente dalla cartella di importazione.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nuova copia verrà spostata nella cartella dei duplicati.',
        many: '# di nuove copie verranno spostate nella cartella dei duplicati.',
        other: '# nuove copie verranno spostate nella cartella dei duplicati.',
      }),
    apply: {
      books: 'Esegui',
      regroup: 'Sposta le cartelle',
      back: 'Rimetti a posto',
      folders: (count) => `Elimina ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# libro sistemato',
          many: '# di libri sistemati',
          other: '# libri sistemati',
        }),
        replaced
          ? pick(replaced, { one: '# sostituito', many: '# sostituiti', other: '# sostituiti' })
          : '',
        discarded
          ? pick(discarded, {
              one: '# copia scartata',
              many: '# di copie scartate',
              other: '# copie scartate',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Eliminate: ${folders(count)}.`,
    foldersLeft: (count) => `Non più vuote e quindi mantenute: ${folders(count)}.`,
    stopped: 'Annullato: il resto non è stato toccato.',
    coversLeft: (count) =>
      pick(count, {
        one: '# immagine di copertina non è stata spostata insieme ai libri.',
        many: '# di immagini di copertina non sono state spostate insieme ai libri.',
        other: '# immagini di copertina non sono state spostate insieme ai libri.',
      }),
    skipped: (count) => `Lasciati dove sono: ${books(count)}`,
    unknownBook: 'Un libro',
    skippedBecause: {
      already_exists: 'Lì c’è già un file con questo nome.',
      duplicate_changed: 'Il file è cambiato dopo l’esame, oppure non è una copia.',
      other_drive: 'Si trova su un altro disco: i file vengono solo spostati, mai copiati.',
    },
    toolbar: (percent) => (percent === null ? 'Riordino…' : `Riordino ${percent}%`),
  },
  duplicates: {
    find: 'Trova duplicati…',
    findTitle: 'Trova duplicati',
    intro: (category) =>
      `Cerca in “${category}” i libri presenti due volte: lo stesso file, lo stesso volume in un’altra scansione, in un altro file o formato, oppure lo stesso nome.`,
    noCategory: 'Apri prima una categoria che contiene libri.',
    stages: 'Cerca',
    stageIdentical: 'File identici (sempre)',
    stageSimilar: 'Le stesse prime pagine in un altro file o formato',
    stageScan:
      'Lo stesso volume in un’altra scansione (confronta tutte le pagine dei candidati probabili)',
    stageName: 'Lo stesso nome (Volume 01 / Volume 1): un suggerimento da confermare',
    markSimilar:
      'Segna subito da rimuovere le copie con le stesse pagine (altrimenti solo i file identici: le altre le confermi gruppo per gruppo)',
    markScan:
      'Segna anche un’altra scansione dello stesso volume se almeno il 90% delle pagine coincide (solo sotto la stessa cartella principale, mai quella con le pagine più grandi; una versione in bianco e nero o in un’altra lingua può sembrare uguale)',
    scope: 'Dove cercare',
    scopeAll: (count) => `In tutta la categoria (${books(count)})`,
    scopePart: (name, count) => `Solo in “${name}” (${books(count)})`,
    threshold: 'Quanto devono somigliarsi le prime pagine',
    thresholds: { strict: 'Moltissimo', normal: 'Normale', loose: 'Più o meno' },
    rulesTitle: 'Quale copia resta',
    rulesHint: 'Dall’alto in basso: decide la prima regola che distingue le copie.',
    rule: {
      complete: 'Nessuna pagina mancante',
      noCopyName: 'Un nome senza “copia”',
      nameStyle: 'Lo stile del nome preferito',
      format: 'Il formato preferito',
      resolution: 'Le pagine più grandi (dal 15%)',
      noExtras: 'Nessuna pagina in più all’inizio o alla fine',
      pages: 'Più pagine',
      shortestPath: 'Il percorso più breve',
      largerFile: 'Il file più grande',
      newest: 'La più recente',
      oldest: 'La più vecchia',
      hasComicInfo: 'Con ComicInfo',
      sameBytes: 'La prima tra file identici',
      preferred: 'Quella nella libreria',
    },
    nameStyle: 'Stile dei nomi',
    nameStyles: {
      underscores: 'Con trattini bassi (Asterix_01)',
      spaces: 'Con spazi (Asterix 01)',
    },
    ruleUp: (name) => `Sposta su “${name}”`,
    ruleDown: (name) => `Sposta giù “${name}”`,
    formatOrder: 'Formati, il preferito per primo',
    formatUp: (name) => `Dai più priorità a ${name}`,
    start: 'Cerca',
    again: 'Cerca di nuovo',
    pause: 'Pausa',
    resume: 'Riprendi',
    cancel: 'Annulla',
    close: 'Chiudi',
    show: (count) => `Mostra ${groups(count)}`,
    phase: {
      listing: 'Elenco dei libri…',
      hashing: 'Confronto dei file…',
      fingerprinting: 'Confronto delle prime pagine…',
      scanning: 'Confronto di tutte le pagine dei candidati…',
      grouping: 'Raggruppamento…',
    },
    starting: 'Avvio…',
    progressLabel: 'Avanzamento',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'In pausa',
    none: 'Nessun duplicato trovato.',
    found: (g, b) =>
      `${pick(g, {
        one: '# gruppo trovato',
        many: '# di gruppi trovati',
        other: '# gruppi trovati',
      })}, con ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# libro senza confronto del contenuto',
                many: '# di libri senza confronto del contenuto',
                other: '# libri senza confronto del contenuto',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# libro non aperto',
                many: '# di libri non aperti',
                other: '# libri non aperti',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['altre scansioni non cercate'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# libro non confrontato pagina per pagina',
                many: '# di libri non confrontati pagina per pagina',
                other: '# libri non confrontati pagina per pagina',
              }),
            ]
          : []),
      ];
      return `La ricerca è stata annullata e il risultato non è completo${parts.length ? `: ${parts.join(', ')}` : ''}. Una nuova ricerca riprende da lì.`;
    },
    duration: (time) => `Durata ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} di ${n(of)} · Durata ${time}${left === null ? '' : ` · ancora ${left} per questa fase`}`,
    about: (minutes) => {
      if (minutes < 1) return 'meno di un minuto';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `circa ${m} min` : m === 0 ? `circa ${h} h` : `circa ${h} h ${m} min`;
    },
    truncatedNote: 'Più di 200.000 libri: il resto non è stato esaminato.',
    notComparable: (count) =>
      pick(count, {
        one: 'Impossibile confrontare # libro in base alle pagine (frontespizio di un solo colore).',
        many: 'Impossibile confrontare # di libri in base alle pagine (frontespizio di un solo colore).',
        other:
          'Impossibile confrontare # libri in base alle pagine (frontespizio di un solo colore).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: 'Impossibile confrontare # libro pagina per pagina (meno di 5 pagine, troppo grande o danneggiato).',
        many: 'Impossibile confrontare # di libri pagina per pagina (meno di 5 pagine, troppo grandi o danneggiati).',
        other:
          'Impossibile confrontare # libri pagina per pagina (meno di 5 pagine, troppo grandi o danneggiati).',
      }),
    failedBooks: (count) => `Impossibile leggere ${books(count)}.`,
    cachePartly:
      'La ricerca non ha potuto memorizzare tutto ciò che ha letto: la prossima rileggerà alcuni libri.',
    cacheNone:
      'La ricerca non ha potuto salvare ciò che ha letto: la prossima ricomincerà da capo.',
    toolbarDone: (g) => `Duplicati: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Duplicati…' : `Duplicati ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicati · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} da rimuovere da ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} da confermare`,
    groupPlan: (remove, open) =>
      `1 resta, ${n(remove)} da rimuovere${open ? `, ${n(open)} da confermare` : ''}`,
    undecided: (count) => `${n(count)} in sospeso`,
    groupsLabel: 'Gruppi',
    copiesLabel: (pos, count, kind) => `Gruppo ${n(pos)} di ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'deciso',
    groupUndecided: 'in sospeso',
    groupNothing: 'niente da rimuovere',
    groupShown: 'solo informativo',
    onlyShown: (count) =>
      pick(count, {
        one: '# solo informativo',
        many: '# solo informativi',
        other: '# solo informativi',
      }),
    kind: {
      identical: 'identici',
      scan: 'stesso volume',
      similar: 'stesse prime pagine',
      contained: 'uno dentro l’altro',
      partial: 'in parte uguali',
      name: 'stesso nome',
    },
    state: {
      keep: 'Resta',
      remove: 'Da rimuovere',
      suggested: 'Una copia? Decidi tu',
      same: 'Stesso file (altro nome)',
      open: 'In sospeso',
      shown: 'Non è una copia, solo informativo',
    },
    reason: (rule) => `perché: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'scelto da te',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `in realtà è ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} per pagina`,
    brokenPages: (count) =>
      pick(count, {
        one: '# pagina illeggibile',
        many: '# di pagine illeggibili',
        other: '# pagine illeggibili',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `il ${n(Math.round(share * 100))}% delle sue pagine è ${name === null ? 'nella copia che resta' : `in “${name}”`}`,
    containedIn: (name) => `contenuto in “${name}”`,
    contains: (name) => `contiene “${name}”`,
    samePages: 'tutte le pagine uguali',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} solo qui, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, {
              one: '# pagina manca qui',
              many: '# di pagine mancano qui',
              other: '# pagine mancano qui',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# pagina diversa',
                many: '# di pagine diverse',
                other: '# pagine diverse',
              })} ${AT[at]}`
            : `${pages(mine)} qui, ${n(theirs)} là, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'e # altra differenza',
        many: 'e # di altre differenze',
        other: 'e altre # differenze',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'il riferimento' : `differisce di ${d} su 64`),
    links: (count) =>
      pick(count, {
        one: '# nome per questo file',
        many: '# di nomi per questo file',
        other: '# nomi per questo file',
      }),
    keepThis: 'Tieni questa',
    mark: 'Rimuovi',
    unmark: 'Non rimuovere',
    read: 'Leggi',
    applyRules: 'Applica regole',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Rimuovi…' : `Rimuovi ${copies(count)} da ${groups(from)} (${bytes(size)})…`,
    more: 'Altro…',
    less: 'Meno',
    advanced: 'Avanzate: cosa cercare e quale copia resta',
    script: 'Esporta script…',
    rules: 'Regole…',
    help: 'Invio tiene una copia, Spazio ne segna una, Canc rimuove le copie segnate.',
    webNote:
      'Invio tiene una copia, Spazio ne segna una. Questo server non ha una cartella dei duplicati: esporta uno script ed eseguilo tu, oppure indica una cartella (guida del server, “Cleaning up duplicates”).',
    empty: 'Nessun duplicato rimasto.',
    dedupeTitle: { trash: 'Rimuovi duplicati', move: 'Sposta nella cartella dei duplicati' },
    wayLegend: 'Dove',
    wayTrash: 'Nel Cestino',
    wayMove: 'Nella cartella dei duplicati',
    wayFolder: (path) => `Cartella: ${path}`,
    wayNoFolder: 'Nessuna cartella ancora scelta.',
    wayFolderHint:
      'Una cartella vuota sullo stesso disco. Il percorso all’interno della categoria viene mantenuto, le analisi ignorano la cartella e la svuoti tu.',
    chooseFolder: 'Scegli cartella…',
    onlyCertain: (count) =>
      pick(count, {
        one: '# libro non è incluso',
        many: '# di libri non sono inclusi',
        other: '# libri non sono inclusi',
      }) + ': il server sposta solo le copie con gli stessi byte o con tutte le pagine uguali.',
    dedupeCovers: (count) =>
      pick(count, {
        one: '# immagine di copertina accanto ai libri non è stata spostata.',
        many: '# di immagini di copertina accanto ai libri non sono state spostate.',
        other: '# immagini di copertina accanto ai libri non sono state spostate.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} da ${groups(g)} ${pick(count, {
        one: 'verrà spostato',
        many: 'verranno spostati',
        other: 'verranno spostati',
      })} ${TO[way]} (${bytes(size)}), insieme alle immagini di copertina che si trovano accanto. Ogni file viene ricontrollato subito prima: se è cambiato dopo la ricerca, resta dov’è.`,
    dedupeKeep: 'resta',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# gruppo senza decisione resta com’è.',
        many: '# di gruppi senza decisione restano come sono.',
        other: '# gruppi senza decisione restano come sono.',
      }),
    dedupePartial:
      'La ricerca è stata annullata: tra i libri non esaminati potrebbe esserci una copia migliore.',
    dedupeConfirm: (count, way) => `Sposta ${books(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Non è stato spostato nulla ${TO[way]}.`
        : `${pick(count, {
            one: '# libro spostato',
            many: '# di libri spostati',
            other: '# libri spostati',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Annullato: il resto rimane dov’è.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# libro è rimasto dov’è:',
        many: '# di libri sono rimasti dove sono:',
        other: '# libri sono rimasti dove sono:',
      }),
    scriptTitle: 'Esporta uno script di pulizia',
    scriptIntro: (count, size) =>
      `Uno script shell per ${copies(count)} (${bytes(size)}), da leggere ed eseguire tu stesso dove si trova la libreria: Comic Commander non lo esegue mai. Ogni passaggio ricontrolla i file.`,
    scriptAction: 'Cosa fa lo script',
    scriptMove: 'Sposta le copie in una cartella',
    scriptDelete: 'Elimina definitivamente le copie',
    scriptTarget: 'Cartella per le copie',
    scriptTargetHint:
      'Vuota o già usata per questo, con il percorso valido dove viene eseguito lo script.',
    scriptReplace: 'Sostituisci l’inizio dei percorsi',
    scriptReplaceHint:
      'Se la libreria ha un altro nome dove viene eseguito lo script: in un container /comics, sull’host /mnt/user/Comics.',
    scriptFrom: 'Inizio qui',
    scriptTo: 'Inizio là',
    scriptPreview: 'Primi passaggi',
    scriptPreviewing: 'Creazione dell’anteprima…',
    scriptMaking: 'Creazione dello script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# percorso inizia in modo diverso e resta com’è.',
        many: '# di percorsi iniziano in modo diverso e restano come sono.',
        other: '# percorsi iniziano in modo diverso e restano come sono.',
      }),
    scriptLeftOut: (count) =>
      pick(count, {
        one: '# copia esclusa',
        many: '# di copie escluse',
        other: '# copie escluse',
      }) + ': uno script non può contenere nomi con caratteri di controllo.',
    scriptSave: 'Salva…',
    scriptDownload: 'Scarica',
    scriptStore: 'Salva sul server',
    scriptCopy: 'Copia',
    scriptSaved: (name) => `Salvato: ${name}. Eseguilo con: sh <file>`,
    scriptStored: (path) =>
      `Salvato: ${path}. Questo è il percorso nel container; sull’host, cerca nella cartella associata a /config. Eseguilo lì con: sh <file>`,
    scriptCopied: 'Copiato.',
    scriptNotCopied: 'Copia non riuscita: usa il file.',
  },
};

export default texts;
