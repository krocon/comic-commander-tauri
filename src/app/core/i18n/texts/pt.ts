import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage, type PluralForms } from '../plural';
import type { Texts } from '../texts';

const rules = forLanguage('pt');
/** The rules of `pt` are those of Brazil, where 0 counts like 1; in Portugal it is «0 livros». */
const pick = (count: number, forms: PluralForms) =>
  rules.pick(count, count === 0 ? { other: forms.other } : forms);

const books = (count: number) =>
  pick(count, { one: '# livro', many: '# de livros', other: '# livros' });
const folders = (count: number) =>
  pick(count, { one: '# pasta', many: '# de pastas', other: '# pastas' });
const files = (count: number) =>
  pick(count, { one: '# ficheiro', many: '# de ficheiros', other: '# ficheiros' });
const pages = (count: number) =>
  pick(count, { one: '# página', many: '# de páginas', other: '# páginas' });
const groups = (count: number) =>
  pick(count, { one: '# grupo', many: '# de grupos', other: '# grupos' });
const copies = (count: number) =>
  pick(count, { one: '# exemplar', many: '# de exemplares', other: '# exemplares' });

/** «há 3 min», «em 28/12/2026, 18:56». */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `em ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Mostrar no Finder',
  explorer: 'Mostrar no Explorador',
  other: 'Mostrar no gestor de ficheiros',
}[fileManager()];

const TO = { trash: 'para o Lixo', move: 'para a pasta de duplicados' };
const AT = { start: 'no início', middle: 'no meio', end: 'no fim' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categoria ${i + 1}`]),
    ),
    'app.palette': 'Paleta de comandos…',
    'app.manageCategories': 'Gerir categorias…',
    'app.importConfig': 'Importar configuração antiga…',
    'app.generateThumbs': 'Gerar miniaturas…',
    'app.findDuplicates': 'Procurar duplicados…',
    'app.showDuplicates': 'Mostrar duplicados',
    'app.importBooks': 'Importar novas BD…',
    'app.groupBooks': 'Agrupar BD soltas…',
    'app.regroupBooks': 'Reorganizar BD…',
    'app.removeEmptyFolders': 'Eliminar pastas vazias…',
    'app.settings': 'Definições…',
    'app.defaultApp': 'Usar como aplicação predefinida para BD…',
    'app.about': 'Acerca do Comic Commander',
    'app.quit': 'Sair',
    'app.rescan': 'Analisar novamente a categoria',
    'app.focusMenu': 'Barra de menus',
    'view.focusFilter': 'Filtro',
    'view.mode.flat': 'Vista: todos os livros',
    'view.mode.series': 'Vista: séries',
    'view.mode.folders': 'Vista: pastas',
    'view.look.grid': 'Aspeto: grelha',
    'view.look.shelf': 'Aspeto: estante',
    'view.look.toggle': 'Alternar grelha / estante',
    'view.sizeUp': 'Capas maiores',
    'view.sizeDown': 'Capas mais pequenas',
    'view.sort.path': 'Ordem: pasta e nome',
    'view.sort.name': 'Ordem: nome do ficheiro',
    'view.sort.series': 'Ordem: série e número',
    'view.sort.date': 'Ordem: mais recentes primeiro',
    'view.sort.size': 'Ordem: maiores primeiro',
    'view.toTop': 'Ir para o início',
    'view.toBottom': 'Ir para o fim',
    'grid.left': 'Cursor para a esquerda',
    'grid.right': 'Cursor para a direita',
    'grid.up': 'Cursor para cima',
    'grid.down': 'Cursor para baixo',
    'grid.pageUp': 'Página para cima',
    'grid.pageDown': 'Página para baixo',
    'grid.home': 'Primeiro livro',
    'grid.end': 'Último livro',
    'grid.read': 'Ler',
    'grid.menu': 'Ações para o livro…',
    'grid.escape': 'Limpar filtro',
    'grid.levelUp': 'Subir um nível',
    'book.openExternal': 'Abrir com a aplicação predefinida',
    'book.download': 'Descarregar',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtrar por esta série',
    'book.openFolder': 'Abrir pasta',
    'book.copyPath': 'Copiar caminho',
    'reader.next': 'Página seguinte',
    'reader.prev': 'Página anterior',
    'reader.right': 'Página à direita',
    'reader.left': 'Página à esquerda',
    'reader.first': 'Primeira página',
    'reader.last': 'Última página',
    'reader.rightEnd': 'Última página à direita',
    'reader.leftEnd': 'Última página à esquerda',
    'reader.toggleMode': 'Página a página / contínuo',
    'reader.zoom.width': 'Ajustar à largura',
    'reader.zoom.height': 'Ajustar à altura',
    'reader.zoom.page': 'Ajustar à página',
    'reader.zoom.full': 'Tamanho real',
    'reader.zoom.next': 'Modo de zoom seguinte',
    'reader.zoom.prev': 'Modo de zoom anterior',
    'reader.zoomIn': 'Ampliar',
    'reader.zoomOut': 'Reduzir',
    'reader.toggleZoomSlider': 'Mostrar o controlo de zoom',
    'reader.rotateLeft': 'Rodar para a esquerda',
    'reader.rotateRight': 'Rodar para a direita',
    'reader.toggleToolbar': 'Mostrar sempre a barra de ferramentas',
    'reader.toggleRtl': 'Da direita para a esquerda (manga)',
    'reader.fullscreen': 'Ecrã completo',
    'reader.nextBook': 'Livro seguinte',
    'reader.prevBook': 'Livro anterior',
    'reader.close': 'Voltar às capas',
  },
  errors: {
    not_found: 'A pasta não existe.',
    permission_denied: 'Acesso negado.',
    not_a_directory: 'Isto não é uma pasta.',
    invalid_path: 'Introduza um caminho absoluto (ou um que comece por ~).',
    no_home_directory: 'Não foi possível determinar a sua pasta pessoal.',
    io: 'Não foi possível ler a pasta.',
    invalid_categories: 'Não foi possível guardar as categorias – verifique os dados.',
    invalid_legacy_config: 'Este ficheiro não é uma configuração do antigo Comic Commander.',
    unknown_category: 'Esta categoria já não existe.',
    archive_error: 'O livro está danificado ou tem um formato que não pode ser lido.',
    archive_too_large: 'O livro é demasiado grande para ser lido em segurança.',
    archive_encrypted: 'O livro está cifrado.',
    unsupported_format: 'Este formato de livro ainda não é suportado.',
    unsupported_image: 'Não é possível ler a imagem.',
    no_image: 'O livro não contém nenhuma imagem.',
    timeout: 'A leitura do livro demorou demasiado tempo.',
    busy: 'Há demasiadas operações em curso – tente novamente.',
    unknown_book: 'O livro já não está na lista – analise novamente a categoria.',
    program_not_found: 'Não foi possível abrir o gestor de ficheiros.',
    job_running: 'Esta tarefa já está em curso.',
    invalid_menu: 'Não foi possível criar o menu.',
    outside_library: 'A pasta tem de estar dentro da biblioteca do servidor.',
    invalid_settings: 'Este ficheiro não é uma exportação das definições do Comic Commander.',
    duplicate_changed:
      'O ficheiro mudou desde a pesquisa ou, afinal, não é uma cópia exata – ficou onde está.',
    trash_failed: 'Não foi possível mover o ficheiro para o Lixo.',
    already_exists: 'A pasta de duplicados já contém um ficheiro com este nome.',
    other_drive:
      'A pasta de duplicados está noutro disco – os ficheiros são apenas movidos, nunca copiados.',
    read_only: 'A biblioteca é só de leitura: não é possível mover nada.',
    move_failed: 'Não foi possível mover o ficheiro.',
    invalid_move_dir:
      'Esta pasta não pode receber duplicados. Escolha uma pasta vazia (ou a que usava até agora) que não seja uma categoria nem contenha nenhuma.',
    invalid_import_dir:
      'Não é possível usar a pasta de importação do servidor: tem de existir, permitir a escrita e não conter nenhuma categoria.',
    plan_expired: 'Este plano já não é válido – examine novamente.',
    old_set_aside:
      'O livro antigo está na pasta de duplicados: o novo não conseguiu ocupar o seu lugar e não foi possível repor o antigo.',
    moved_partly:
      'Só foi possível mover uma parte da pasta: o resto continua no lugar anterior. Verifique as duas.',
    exports_full: 'A pasta dos scripts no servidor está cheia – elimine aí os mais antigos.',
    export_too_large:
      'O script ficaria demasiado grande. Remova primeiro uma parte dos exemplares.',
    invalid_export: 'Introduza caminhos absolutos, por exemplo /mnt/user/Comics.',
    backend_unavailable: 'O serviço não responde.',
    unknown: 'Ocorreu um erro.',
  },
  settings: {
    title: 'Definições',
    search: 'Procurar nas definições',
    searchPlaceholder: 'Procurar…',
    sectionsLabel: 'Secções',
    sections: {
      general: 'Geral',
      grid: 'Capas',
      reader: 'Leitor',
      thumbs: 'Miniaturas',
      storage: 'Cache',
      file: 'Exportar e importar',
    },
    results: (count) =>
      pick(count, {
        one: '# definição encontrada',
        many: '# de definições encontradas',
        other: '# definições encontradas',
      }),
    noResults: 'Nenhuma definição corresponde.',
    labels: {
      'general.language': 'Idioma',
      'appearance.theme': 'Esquema de cores',
      'grid.titles': 'Mostrar o nome do ficheiro por baixo de cada capa',
      'grid.look': 'Aspeto de uma nova categoria',
      'grid.size': 'Tamanho das capas de uma nova categoria',
      'reader.mode': 'Páginas',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Ler da direita para a esquerda (manga)',
      'reader.preload': 'Páginas carregadas antecipadamente',
      'reader.zoomSlider': 'Mostrar o controlo de zoom',
      'reader.toolbarPinned': 'Mostrar sempre a barra de ferramentas',
      'thumbs.auto': 'Criar as capas em falta após cada análise',
      'thumbs.threads': 'Threads para gerar miniaturas',
      'covers.readSidecars': 'Usar as miniaturas que estão junto aos livros',
      'covers.writeSidecars': 'Guardar as novas capas junto aos livros',
      'covers.cacheLimitMb': 'Cache das capas, no máximo (MB)',
      'reader.cacheLimitMb': 'Páginas descompactadas, no máximo (MB)',
    },
    hints: {
      'general.language': 'Muda de imediato, sem reiniciar.',
      'appearance.theme':
        'Escuro é o esquema do antigo Comic Commander; Papel e Tinta foram feitos para BD.',
      'grid.titles': '',
      'grid.look': 'Uma categoria que já abriu mantém o seu aspeto.',
      'grid.size': 'Uma categoria que já abriu mantém o seu tamanho.',
      'reader.mode': 'Uma página de cada vez ou todas as páginas umas por baixo das outras.',
      'reader.zoom': 'A que é que o leitor ajusta uma página. O leitor memoriza o que lá escolher.',
      'reader.rtl':
        'Os livros cujo ComicInfo o indica são sempre lidos da direita para a esquerda.',
      'reader.preload': 'Com mais páginas, folheia-se mais depressa, mas usa-se mais memória.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Trabalha discretamente em segundo plano; desative para poupar a bateria ou não acordar um NAS em repouso.',
      'thumbs.threads':
        '0 escolhe um número adequado a este computador (no máximo 4). Um valor mais alto cria esse número de capas em simultâneo; precisa de mais memória e pode ser mais lento com um único disco rígido.',
      'covers.readSidecars':
        'Ficheiros como “Volume.jpg” ou “Volume_xl.jpg” que o antigo Comic Commander lá deixou.',
      'covers.writeSidecars':
        'Desativado por predefinição: o Comic Commander não escreve nada nas suas pastas de BD. Se ativar, cada nova capa é também guardada junto ao seu livro (“Volume.cbz.jpg”) – os ficheiros existentes nunca são substituídos.',
      'covers.cacheLimitMb':
        'Quando a cache está cheia, as capas mais antigas são eliminadas primeiro.',
      'reader.cacheLimitMb':
        'As páginas dos livros 7z e RAR sólidos são descompactadas uma vez para leitura.',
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
      'grid.look': { grid: 'Grelha', shelf: 'Estante' },
      'grid.size': {
        category: 'O predefinido da categoria',
        smallest: 'O mais pequeno',
        largest: 'O maior',
      },
      'reader.mode': { single: 'Página a página', continuous: 'Contínuo' },
      'reader.zoom': {
        width: 'Ajustar à largura',
        height: 'Ajustar à altura',
        page: 'Ajustar à página',
        full: 'Tamanho real',
        custom: 'Zoom personalizado',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'alterada',
    resetSection: 'Repor esta secção',
    resetAll: 'Repor todas as definições',
    resetAllQuestion: 'Repor os valores predefinidos de todas as definições?',
    reset: 'Repor',
    cancel: 'Cancelar',
    close: 'Fechar',
    usageTitle: 'Espaço ocupado',
    usageLoading: 'A calcular…',
    coverUsage: (count, size) => `Capas: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Páginas descompactadas: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Limpar a cache das capas',
    clearPages: 'Eliminar as páginas descompactadas',
    cleared: 'A cache foi limpa.',
    clearFailed: 'Não foi possível limpar a cache.',
    clearWhileJob: 'Agora não – estão a ser geradas miniaturas.',
    defaultAppTitle: 'Aplicação predefinida para BD',
    defaultAppIntroDirect:
      'Abrir ficheiros de BD (.cbz, .cbr, .cb7, .cbt) diretamente no Comic Commander com um duplo clique.',
    defaultAppIntroWindows:
      'Registar o Comic Commander para ficheiros de BD (.cbz, .cbr, .cb7, .cbt). Se o Windows já atribuir um formato a outra aplicação, as Definições do Windows abrem-se para que possa confirmar.',
    defaultAppUnavailable:
      'Só é possível definir a aplicação predefinida a partir da aplicação instalada (não numa versão de desenvolvimento local).',
    defaultAppFormatsLabel: 'Formatos de BD',
    defaultAppLoading: 'A verificar a aplicação predefinida atual…',
    defaultAppLoadFailed: 'Não foi possível verificar a aplicação predefinida atual.',
    defaultAppIsDefault: 'Aplicação predefinida',
    defaultAppOther: (app) => `Atual: ${app}`,
    defaultAppNotDefault: 'Não definida',
    defaultAppUnknown: 'Desconhecida',
    defaultAppAllSet: 'O Comic Commander é a aplicação predefinida para todos os formatos de BD.',
    defaultAppApplyAll: 'Usar para todos os formatos de BD',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Usar para # formato selecionado',
        many: 'Usar para # de formatos selecionados',
        other: 'Usar para # formatos selecionados',
      }),
    defaultAppOpenSettings: 'Definir nas Definições do Windows…',
    defaultAppSelectAll: 'Selecionar tudo',
    defaultAppRefresh: 'Verificar novamente',
    defaultAppApplied:
      'O Comic Commander é agora a aplicação predefinida para os formatos de BD selecionados.',
    defaultAppOpenedSettings:
      'Registado. Confirme os formatos de BD nas Definições do Windows – o estado é atualizado quando voltar.',
    defaultAppCancelled: 'Cancelado – a aplicação predefinida não foi alterada.',
    defaultAppPartial: (failed) => `Não foi possível alterar alguns formatos (${failed}).`,
    defaultAppFailed: (reason) => `Não foi possível definir a aplicação predefinida: ${reason}`,
    fileIntro:
      'Todas as definições num único ficheiro – para as guardar ou levar para outro computador. As categorias e as posições de leitura não estão incluídas.',
    fileIntroWeb:
      'Todas as definições num único ficheiro. Num navegador, o idioma, as cores e o leitor pertencem a este dispositivo; os limites da cache pertencem ao servidor.',
    export: 'Exportar…',
    import: 'Importar…',
    exported: (name) => `Guardado como ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Foi importada # definição.',
        many: 'Foram importadas # de definições.',
        other: 'Foram importadas # definições.',
      }),
    importReplaces: 'Uma importação substitui as definições atuais.',
    chooseFile: 'Ficheiro de definições',
    warning: {
      broken: (file) =>
        `O ficheiro das definições estava danificado e foi posto de parte${file ? ` (${file})` : ''}. Estão em uso os valores predefinidos.`,
      unreadable: 'Não foi possível ler as definições. As alterações não são guardadas.',
      newer_version:
        'As definições provêm de uma versão mais recente. As alterações não são guardadas.',
      invalid_value: (key) => `Foi ignorado um valor inválido (${key}).`,
      unknown_dropped: 'Foi ignorada uma definição desconhecida.',
      not_imported:
        '“Guardar as novas capas junto aos livros” nunca é importada de um ficheiro – ative-a aqui, se quiser.',
      other: 'Ocorreu um problema com as definições.',
    },
    saveFailed: (reason) => `Não foi possível guardar as definições: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Categoria',
    noCategory: 'Sem categoria',
    manage: 'Gerir categorias…',
    importOld: 'Importar configuração antiga…',
    rescan: 'Analisar novamente',
    cancel: 'Cancelar',
    listLabel: 'BD',
    books,
    updated: (ms, now) => `atualizado ${ago(ms, now)}`,
    refreshing: 'a atualizar…',
    stopInfo: 'Parar a leitura de ComicInfo (continua na próxima análise)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'A ler a série, o número e os autores dos livros (ComicInfo.xml) – ' +
      (left === null ? 'ainda não se sabe quanto tempo falta' : `tempo restante: ${left}`),
    scanning: (bookCount, dirs) => `A analisar… ${books(bookCount)} em ${folders(dirs)}`,
    cancelled: (count) =>
      'Análise cancelada – ' +
      pick(count, {
        one: '# livro encontrado até agora',
        many: '# de livros encontrados até agora',
        other: '# livros encontrados até agora',
      }),
    unreachable: (ms) => `Pasta inacessível – é mostrado o estado de ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# pasta ligada ignorada',
        many: '# de pastas ligadas ignoradas',
        other: '# pastas ligadas ignoradas',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# pasta ilegível',
        many: '# de pastas ilegíveis',
        other: '# pastas ilegíveis',
      }),
    truncated: 'Demasiados livros – a lista termina nos 500 000.',
    noBooks: (exts) => `Não há livros do tipo ${exts.join(' ')} nesta pasta.`,
    firstStartTitle: 'Ainda não há categorias',
    firstStartText:
      'Uma categoria é uma pasta com BD; é analisada com todas as subpastas. Pode adicionar várias.',
    createCategory: 'Criar categoria…',
    useComics: (dir) => `Usar ${dir}`,
    editCategory: 'Editar categoria…',
    configBroken: 'O ficheiro das categorias estava danificado e foi posto de parte.',
    serverRestarted:
      'O servidor foi reiniciado – as capas e as páginas aqui mostradas estão desatualizadas.',
    reload: 'Recarregar',
    settingsProblem: 'Há um problema com as definições.',
    openSettings: 'Abrir definições…',
  },
  grid: {
    gridLabel: 'BD',
    filter: 'Filtro',
    filterPlaceholder: 'Filtro  (+com  -sem  "seguidas")',
    filterHint:
      'Palavras: pelo menos uma delas. +palavra tem de aparecer, -palavra não pode aparecer. "várias palavras" (ou \'…\'): exatamente umas a seguir às outras.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Limpar filtro',
    thumbSize: 'Tamanho das capas',
    sort: 'Ordem',
    sortModes: {
      path: 'Pasta e nome',
      name: 'Nome do ficheiro',
      series: 'Série e número',
      date: 'Mais recentes primeiro',
      size: 'Maiores primeiro',
    },
    views: { flat: 'Todos os livros', series: 'Séries', folders: 'Pastas' },
    viewLabel: 'Vista',
    looks: { grid: 'Grelha', shelf: 'Estante' },
    lookLabel: 'Aspeto',
    topOf: { flat: '', series: 'Todas as séries', folders: 'Todas as pastas' },
    levelNav: 'Nível',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# volume', many: '# de volumes', other: '# volumes' })
          : books(total);
      return (
        `${kind === 'series' ? 'Série' : 'Pasta'} ${name}, ` +
        (count === total ? all : `${n(count)} de ${all}`) +
        (read ? `, ${pick(read, { one: '# lido', many: '# lidos', other: '# lidos' })}` : '')
      );
    },
    groupMenu: (name) => `Ações para ${name}`,
    openGroup: 'Abrir',
    readGroup: 'Ler o primeiro não lido',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nome', folder: 'pasta' },
    toTop: 'Ir para o início',
    toBottom: 'Ir para o fim',
    noMatch: 'Nenhum livro corresponde ao filtro.',
    focused: (name, pos, count) => `${name}, ${n(pos)} de ${n(count)}`,
    bookMenu: (name) => `Ações para ${name}`,
    read: 'Ler',
    openExternal: 'Abrir com a aplicação predefinida',
    download: 'Descarregar',
    reveal: REVEAL,
    filterSeries: 'Filtrar por esta série',
    openFolder: 'Abrir pasta',
    copyPath: 'Copiar caminho',
    copied: 'Caminho copiado.',
    notCopied: 'Não foi possível copiar o caminho – os navegadores só o permitem através de HTTPS.',
  },
  reader: {
    back: 'Voltar às capas',
    backKey: 'Esc',
    page: (page, count) => `Página ${page} de ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Ir para a página',
    loading: 'A abrir o livro…',
    unpacking: 'A descompactar…',
    modeSingle: 'Página a página (S)',
    modeContinuous: 'Contínuo (S)',
    zoom: 'Zoom',
    zoomMode: 'Modo de zoom',
    fitWidth: 'Ajustar à largura',
    fitHeight: 'Ajustar à altura',
    fitPage: 'Ajustar à página',
    fullSize: 'Tamanho real',
    fullSizeIcon: '1:1',
    custom: 'Zoom personalizado',
    zoomSlider: 'Mostrar o controlo de zoom',
    percent: (p) => `${p}%`,
    rotateLeft: 'Rodar para a esquerda',
    rotateRight: 'Rodar para a direita',
    toolbarPinned: 'Mostrar sempre a barra de ferramentas',
    zoomIs: (label) => `Zoom: ${label}`,
    rotated: (deg) => `Rotação: ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Da direita para a esquerda (M)',
    mangaFromInfo: 'Da direita para a esquerda – indicado no livro (ComicInfo) (M)',
    fullscreen: 'Ecrã completo (F11)',
    nextBook: 'Livro seguinte (])',
    prevBook: 'Livro anterior ([)',
    pageFailed: 'Não é possível mostrar esta página.',
    retry: 'Tentar novamente',
    bookFailed: 'Não é possível ler este livro.',
    openExternal: 'Abrir com a aplicação predefinida',
    download: 'Descarregar',
    readerLabel: (name) => `Leitor: ${name}`,
    firstOfList: 'Este é o primeiro livro da lista.',
    lastOfList: 'Este é o último livro da lista.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'Ficheiro',
    view: 'Vista',
    category: 'Categoria',
    read: 'Leitura',
    help: 'Ajuda',
    order: 'Ordem',
    zoom: 'Zoom',
    paletteTitle: 'Paleta de comandos',
    palettePlaceholder: 'Escreva um comando…',
    paletteEmpty: 'Nenhum comando corresponde.',
    aboutTitle: 'Acerca do Comic Commander',
    aboutText:
      'Um navegador de BD para CBZ, CBR, CB7, CBT e PDF – capas em grelha e leitor integrado.',
    version: 'Versão',
    platform: 'Plataforma',
    license: 'Licença',
    licenseText: 'MIT',
    components: 'Componentes',
    componentsText:
      'Componentes de código aberto e respetivas licenças: THIRD-PARTY-NOTICES.txt (incluído na aplicação)',
    source: 'Código-fonte',
    close: 'Fechar',
  },
  categories: {
    manageTitle: 'Gerir categorias',
    listLabel: 'Categorias',
    untitled: '(nova categoria)',
    add: 'Adicionar',
    remove: 'Remover',
    moveUp: 'Mover para cima',
    moveDown: 'Mover para baixo',
    importOld: 'Importar configuração antiga…',
    title: 'Título',
    titlePlaceholder: 'Nome da pasta, se vazio',
    folder: 'Pasta',
    folderPlaceholder: '/caminho/para/bd ou ~/Comics',
    folderPlaceholderWeb: 'Uma pasta no servidor, p. ex. /comics',
    choose: 'Escolher…',
    extensions: 'Tipos de ficheiro',
    icon: 'Ícone',
    sizes: 'Tamanhos das miniaturas',
    width: 'Largura',
    height: 'Altura',
    suffix: 'Sufixo do ficheiro',
    suffixHint:
      'Sufixo dos antigos ficheiros de miniaturas junto aos livros, p. ex. “_xl” para “Volume_xl.jpg”.',
    defaultSize: 'Predefinido',
    addSize: 'Adicionar tamanho',
    removeSize: 'Remover tamanho',
    initialFilter: 'Filtro inicial',
    initialFilterHint: 'Aplica-se quando a categoria é aberta pela primeira vez.',
    empty:
      'Ainda não há categorias. Adicione uma ou importe a configuração do antigo Comic Commander.',
    save: 'Guardar',
    cancel: 'Cancelar',
    discardQuestion: 'Rejeitar as alterações?',
    discard: 'Rejeitar',
    keepEditing: 'Continuar a editar',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Escolha uma pasta.';
        case 'no_extension':
          return 'Escolha pelo menos um tipo de ficheiro.';
        case 'no_size':
          return 'É necessário pelo menos um tamanho de miniatura.';
        case 'too_many_sizes':
          return 'No máximo, cinco tamanhos de miniatura.';
        case 'size_out_of_range':
          return 'Os tamanhos têm de ser números inteiros de 32 a 2000 px.';
        case 'bad_suffix':
          return 'O sufixo não pode conter / \\ : e tem, no máximo, 20 caracteres.';
      }
    },
    importTitle: 'Importar configuração antiga',
    importIntro: (file) => `Categorias encontradas em ${file}:`,
    importNone: 'O ficheiro não contém nenhuma categoria utilizável.',
    importColTitle: 'Título',
    importColFolder: 'Pasta',
    importColTypes: 'Tipos de ficheiro',
    importColSizes: 'Tamanhos',
    importColNotes: 'Notas',
    importSkipped: 'Não importado:',
    importAdd: 'Adicionar selecionadas',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Pasta não encontrada (importada mesmo assim).';
        case 'unsupported_extension':
          return `O tipo de ficheiro ${note.detail ?? ''} não é suportado.`;
        case 'duplicate':
          return 'Já existe.';
        case 'invalid_dims':
          return `O tamanho ${note.detail ?? ''} não está entre 32 e 2000 px.`;
        case 'invalid_dir':
          return 'O caminho da pasta não é absoluto.';
        case 'no_extension':
          return 'Nenhum tipo de ficheiro suportado.';
        case 'too_many':
          return 'Foi atingido o limite de 50 categorias.';
      }
    },
  },
  folders: {
    label: 'Pastas no servidor',
    roots: 'Biblioteca',
    listLabel: (path) => `Pastas em ${path}`,
    up: 'Subir uma pasta',
    open: 'Abrir',
    use: 'Usar esta pasta',
    close: 'Fechar',
    loading: 'A carregar…',
    empty: 'Não há pastas aqui.',
    truncated: 'Só são mostradas as primeiras 2000 pastas.',
  },
  jobs: {
    thumbsTitle: 'Gerar miniaturas',
    thumbsIntro:
      'Cria as capas em falta em todos os tamanhos, para que a grelha deslize sem esperas. Pode continuar a usar a aplicação e fechar esta janela.',
    scope: 'Categorias',
    allCategories: 'Todas as categorias',
    start: 'Iniciar',
    pause: 'Pausa',
    resume: 'Retomar',
    cancel: 'Cancelar',
    close: 'Fechar',
    again: 'Repetir',
    counting: (found, existing) => `A contar… ${n(found)} em falta, ${n(existing)} já criadas`,
    progressLabel: 'Progresso',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Geradas',
    skipped: 'Sem imagem',
    errors: 'Erros',
    elapsed: 'Decorrido',
    remaining: 'Restante',
    current: 'Agora',
    paused: 'Em pausa',
    doneMessage: (count) =>
      pick(count, {
        one: 'Foi gerada # miniatura.',
        many: 'Foram geradas # de miniaturas.',
        other: 'Foram geradas # miniaturas.',
      }),
    cancelledMessage: (count) =>
      'Cancelado – ' +
      pick(count, {
        one: '# miniatura gerada até agora.',
        many: '# de miniaturas geradas até agora.',
        other: '# miniaturas geradas até agora.',
      }),
    nothingToDo: 'Já existem todas as capas.',
    errorListTitle: (count) => `Livros com erros (${n(count)})`,
    toolbar: (percent) => `Miniaturas ${percent}%`,
    toolbarCounting: 'Miniaturas: a contar…',
    menuItem: 'Gerar miniaturas…',
  },
  filing: {
    title: {
      imports: 'Importar novas BD',
      loose: 'Agrupar BD soltas',
      empty: 'Eliminar pastas vazias',
      regroup: 'Reorganizar BD',
    },
    intro: {
      imports: 'Examina os livros na pasta de importação e propõe um lugar para cada um.',
      loose:
        'Procura livros que estejam ao lado das pastas da biblioteca, ou volumes que tenham cada um a sua própria pasta (“Godzilla 01”, “Godzilla 02”), e propõe uma pasta.',
      empty: 'Procura pastas que não contenham nenhum ficheiro.',
      regroup:
        'Dá outra organização às pastas das séries. São movidas pastas inteiras, com todo o conteúdo; os nomes mantêm-se.',
    },
    nothingChanges: 'Nada muda até dar a sua ordem.',
    importFolder: (dir) => `Pasta de importação: ${dir}`,
    look: 'Examinar',
    lookAgain: 'Examinar novamente',
    lookCancelled: 'Cancelado – nada foi alterado.',
    keptPlan:
      'Este plano foi feito antes de a página ser carregada. Examine novamente para incluir livros mais recentes.',
    step: {
      listing: 'A listar os livros…',
      reading: 'A ler os novos livros…',
      comparing: 'A comparar com a biblioteca…',
      planning: 'A escolher as pastas…',
      folders: 'A procurar pastas vazias…',
      filing: 'A mover…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} de ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progresso',
    paused: 'Em pausa',
    pause: 'Pausa',
    resume: 'Retomar',
    cancel: 'Cancelar',
    close: 'Fechar',
    nothing: {
      imports: 'A pasta de importação não contém livros.',
      loose: 'Todos os livros estão nas pastas da biblioteca.',
      empty: 'Não há pastas vazias.',
      regroup: 'Todas as pastas de séries já têm esta organização.',
    },
    layoutLabel: 'Novas pastas',
    layout: {
      auto: 'Como na biblioteca',
      letters2: 'a/ab/Série',
      letters1: 'a/Série',
      series: 'Série',
      flat: 'Sem pastas',
    },
    proposed: (shape) =>
      `A biblioteca não tem pastas de onde deduzir uma organização. Proposta: ${shape} – pode escolher outra acima.`,
    order: (branches) => `Organização reconhecida: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Novos exemplares de livros já existentes',
    discard: {
      delete: 'Eliminar definitivamente',
      move: 'Mover para a pasta de duplicados',
    },
    why: {
      new: 'Novos',
      copy: 'Já na biblioteca',
      better: 'Melhores do que os da biblioteca',
      askCopy: 'Talvez já na biblioteca',
      askBranch: 'Onde ficam?',
      taken: 'Outro ficheiro já tem lá este nome',
      noSeries: 'O nome não indica nenhuma série',
      unreadable: 'Ilegíveis',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ocupam o lugar do exemplar antigo, que passa para a pasta de duplicados.',
      askCopy: 'Nada lhes acontece enquanto não escolher uma opção.',
      askBranch: 'Nada lhes acontece enquanto não escolher uma opção.',
      taken: 'Ficam onde estão.',
      noSeries: 'Coloque-os numa pasta com o nome da série e examine novamente.',
      unreadable: 'Ficam onde estão.',
    },
    needsDuplicates:
      'Só um servidor com uma pasta de duplicados (CC_DUPLICATES_MOVE_DIR) substitui um livro.',
    allTo: 'Para todos',
    pages,
    sameAs: (path) => `igual a ${path}`,
    maybeSameAs: (path) => `parecido com ${path}`,
    whatWith: (name) => `O que fazer com ${name}`,
    stay: 'Deixar onde está',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nova pasta)' : ''}`,
    discardIt: { delete: 'Eliminar', move: 'Para os duplicados' },
    replaceIt: 'Substituir o antigo',
    showMore: (count) => `Mostrar mais ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Mais # livro virá na próxima vez que examinar.',
        many: 'Mais # de livros virão na próxima vez que examinar.',
        other: 'Mais # livros virão na próxima vez que examinar.',
      }),
    unseen: (count) =>
      pick(count, {
        one: 'A capa de # livro da biblioteca não é conhecida',
        many: 'As capas de # de livros da biblioteca não são conhecidas',
        other: 'As capas de # livros da biblioteca não são conhecidas',
      }) +
      ': outro exemplar só é então reconhecido pelo nome. “Gerar miniaturas” resolve o problema.',
    mountPoints:
      'O lugar de um disco que não está montado neste momento também parece vazio: verifique se não há nenhum na lista.',
    folderCount: (count) => `Vazias, incluindo as subpastas vazias: ${folders(count)}`,
    emptyToo: 'As pastas vazias também são eliminadas.',
    intoSeries: 'Para a pasta da sua série',
    merges: 'Pastas da mesma série',
    mergesHint:
      'Os seus livros vão para uma só pasta; um livro cujo nome de ficheiro já lá esteja ocupado fica onde está.',
    nearly: 'Talvez a mesma série',
    seriesHint:
      'Escolha os livros de uma série e escreva o nome dela: vão para a pasta da série – a que já existe ou uma nova.',
    seriesName: 'Nome da série',
    giveSeries: 'Atribuir',
    clearSeries: 'Retirar a atribuição',
    filterBooks: 'Filtrar os livros',
    lastBooks: (count, when) => `Última execução: ${books(count)}, ${when}.`,
    undoingBooks: 'Os livros voltam ao lugar de onde a última execução os tirou.',
    regroupHint: (command: string) =>
      `Os livros da mesma série não são reunidos aqui. Para isso serve “${command}”.`,
    areaLabel: 'Parte da biblioteca',
    wholeCategory: 'Toda a categoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nova organização',
    chooseShape: 'Por escolher',
    askShape:
      'Escolha a nova organização: a seguir aparece a lista das pastas, antes de algo ser movido.',
    lastRun: (count, area, shape, when) =>
      `Última execução: ${folders(count)}${area ? ` de ${area}` : ''} para ${shape}, ${when}.`,
    undo: 'Desfazer…',
    undoing: 'As pastas voltam ao lugar de onde a última execução as tirou.',
    notBack: 'Não desfazer',
    nothingBack: 'Não é possível desfazer nada da última execução.',
    filterFolders: 'Filtrar as pastas',
    allFolders: 'Todas',
    moveFolder: (from, to) => `Mover ${from} para ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – já lá existe algo, por isso a pasta fica onde está`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nenhuma pasta selecionada.'
        : `${folders(count)} (${books(bookCount)}) para mover`,
    regroupStays: 'O que fica como está',
    there: (count) =>
      pick(count, {
        one: '# pasta já está no lugar certo',
        many: '# de pastas já estão no lugar certo',
        other: '# pastas já estão no lugar certo',
      }),
    loose: (count) =>
      pick(count, {
        one: '# livro solto',
        many: '# de livros soltos',
        other: '# livros soltos',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# outra pasta',
        many: '# de outras pastas',
        other: '# outras pastas',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Foi movida # pasta de série.',
        many: 'Foram movidas # de pastas de séries.',
        other: 'Foram movidas # pastas de séries.',
      }),
    emptyGone: (count) => `Pastas vazias eliminadas: ${n(count)}.`,
    skippedFolders: (count) => `Ficaram onde estão: ${folders(count)}`,
    unknownFolder: 'Uma pasta',
    folderBecause: {
      already_exists: 'Já lá existe algo com este nome.',
      not_found: 'A pasta já não existe.',
      plan_expired: 'A pasta mudou desde que foi examinada.',
      other_drive: 'Iria para outro disco – as pastas são apenas movidas, nunca copiadas.',
      move_failed: 'Não foi possível mover a pasta.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} para arrumar${newFolders ? ` (novas: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} para substituir` : '',
        stay
          ? pick(stay, {
              one: '# livro fica onde está',
              many: '# de livros ficam onde estão',
              other: '# livros ficam onde estão',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# novo exemplar será eliminado definitivamente da pasta de importação.',
        many: '# de novos exemplares serão eliminados definitivamente da pasta de importação.',
        other: '# novos exemplares serão eliminados definitivamente da pasta de importação.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# novo exemplar será movido para a pasta de duplicados.',
        many: '# de novos exemplares serão movidos para a pasta de duplicados.',
        other: '# novos exemplares serão movidos para a pasta de duplicados.',
      }),
    apply: {
      books: 'Executar',
      regroup: 'Mover as pastas',
      back: 'Repor no lugar',
      folders: (count) => `Eliminar ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# livro arrumado',
          many: '# de livros arrumados',
          other: '# livros arrumados',
        }),
        replaced
          ? pick(replaced, {
              one: '# substituído',
              many: '# substituídos',
              other: '# substituídos',
            })
          : '',
        discarded
          ? pick(discarded, {
              one: '# exemplar descartado',
              many: '# de exemplares descartados',
              other: '# exemplares descartados',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Eliminadas: ${folders(count)}.`,
    foldersLeft: (count) => `Já não estão vazias e por isso ficam: ${folders(count)}.`,
    stopped: 'Cancelado – o resto não foi alterado.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Não foi possível mover # imagem de capa com os livros.',
        many: 'Não foi possível mover # de imagens de capa com os livros.',
        other: 'Não foi possível mover # imagens de capa com os livros.',
      }),
    skipped: (count) => `Ficaram onde estão: ${books(count)}`,
    unknownBook: 'Um livro',
    skippedBecause: {
      already_exists: 'Já lá existe um ficheiro com este nome.',
      duplicate_changed: 'O ficheiro mudou desde que foi examinado ou, afinal, não é um duplicado.',
      other_drive: 'Está noutro disco – os ficheiros são apenas movidos, nunca copiados.',
    },
    toolbar: (percent) => (percent === null ? 'A arrumar…' : `A arrumar ${percent}%`),
  },
  duplicates: {
    find: 'Procurar duplicados…',
    findTitle: 'Procurar duplicados',
    intro: (category) =>
      `Procura em “${category}” os livros que existem em duplicado: o mesmo ficheiro, o mesmo volume noutra digitalização, noutro ficheiro ou formato, ou o mesmo nome.`,
    noCategory: 'Abra primeiro uma categoria com livros.',
    stages: 'O que procurar',
    stageIdentical: 'Ficheiros idênticos (sempre)',
    stageSimilar: 'As mesmas primeiras páginas noutro ficheiro ou formato',
    stageScan:
      'O mesmo volume noutra digitalização – compara todas as páginas dos candidatos prováveis',
    stageName: 'O mesmo nome (Volume 01 / Volume 1) – uma sugestão a confirmar',
    markSimilar:
      'Marcar logo para remoção os exemplares com as mesmas páginas (caso contrário, só os ficheiros idênticos – os outros são confirmados grupo a grupo)',
    markScan:
      'Marcar também outra digitalização do mesmo volume quando pelo menos 90% das páginas coincidem (só dentro da mesma pasta principal e nunca a que tem as páginas maiores; uma versão a preto e branco ou noutra língua pode parecer igual)',
    scope: 'Onde procurar',
    scopeAll: (count) => `Em toda a categoria (${books(count)})`,
    scopePart: (name, count) => `Só em “${name}” (${books(count)})`,
    threshold: 'Semelhança exigida às primeiras páginas',
    thresholds: { strict: 'Muito alta', normal: 'Normal', loose: 'Aproximada' },
    rulesTitle: 'Que exemplar fica',
    rulesHint: 'De cima para baixo: decide a primeira regra que distinga os exemplares.',
    rule: {
      complete: 'Sem páginas em falta',
      noCopyName: 'Um nome sem “cópia”',
      nameStyle: 'O estilo de nome preferido',
      format: 'O formato preferido',
      resolution: 'As páginas maiores (a partir de 15%)',
      noExtras: 'Sem páginas a mais no início ou no fim',
      pages: 'Mais páginas',
      shortestPath: 'O caminho mais curto',
      largerFile: 'O ficheiro maior',
      newest: 'O mais recente',
      oldest: 'O mais antigo',
      hasComicInfo: 'Com ComicInfo',
      sameBytes: 'O primeiro dos ficheiros idênticos',
      preferred: 'O da biblioteca',
    },
    nameStyle: 'Estilo dos nomes',
    nameStyles: {
      underscores: 'Com traços inferiores (Asterix_01)',
      spaces: 'Com espaços (Asterix 01)',
    },
    ruleUp: (name) => `Mover “${name}” para cima`,
    ruleDown: (name) => `Mover “${name}” para baixo`,
    formatOrder: 'Formatos, o preferido primeiro',
    formatUp: (name) => `Dar mais prioridade a ${name}`,
    start: 'Procurar',
    again: 'Procurar novamente',
    pause: 'Pausa',
    resume: 'Retomar',
    cancel: 'Cancelar',
    close: 'Fechar',
    show: (count) => `Mostrar ${groups(count)}`,
    phase: {
      listing: 'A listar os livros…',
      hashing: 'A comparar ficheiros…',
      fingerprinting: 'A comparar as primeiras páginas…',
      scanning: 'A comparar todas as páginas dos candidatos…',
      grouping: 'A agrupar…',
    },
    starting: 'A iniciar…',
    progressLabel: 'Progresso',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Em pausa',
    none: 'Não foram encontrados duplicados.',
    found: (g, b) =>
      `${pick(g, {
        one: '# grupo encontrado',
        many: '# de grupos encontrados',
        other: '# grupos encontrados',
      })}, com ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# livro sem comparação do conteúdo',
                many: '# de livros sem comparação do conteúdo',
                other: '# livros sem comparação do conteúdo',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# livro por abrir',
                many: '# de livros por abrir',
                other: '# livros por abrir',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['outras digitalizações por procurar'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# livro por comparar página a página',
                many: '# de livros por comparar página a página',
                other: '# livros por comparar página a página',
              }),
            ]
          : []),
      ];
      return `A pesquisa foi cancelada – o resultado não está completo${parts.length ? `: ${parts.join(', ')}` : ''}. Uma nova pesquisa continua a partir daí.`;
    },
    duration: (time) => `Duração ${time}`,
    times: (no, of, time, left) =>
      `Fase ${n(no)} de ${n(of)} · Duração ${time}${left === null ? '' : ` · restante nesta fase: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'menos de um minuto';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `cerca de ${m} min`
        : m === 0
          ? `cerca de ${h} h`
          : `cerca de ${h} h ${m} min`;
    },
    truncatedNote: 'Mais de 200 000 livros – o resto não foi examinado.',
    notComparable: (count) =>
      pick(count, {
        one: 'Não foi possível comparar # livro pelas páginas (página de rosto de uma só cor).',
        many: 'Não foi possível comparar # de livros pelas páginas (página de rosto de uma só cor).',
        other: 'Não foi possível comparar # livros pelas páginas (página de rosto de uma só cor).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: 'Não foi possível comparar # livro página a página (menos de 5 páginas, demasiado grande ou danificado).',
        many: 'Não foi possível comparar # de livros página a página (menos de 5 páginas, demasiado grandes ou danificados).',
        other:
          'Não foi possível comparar # livros página a página (menos de 5 páginas, demasiado grandes ou danificados).',
      }),
    failedBooks: (count) => `Não foi possível ler ${books(count)}.`,
    cachePartly:
      'A pesquisa não conseguiu memorizar tudo o que leu – a próxima volta a ler alguns livros.',
    cacheNone: 'A pesquisa não conseguiu guardar o que leu – a próxima recomeça do zero.',
    toolbarDone: (g) => `Duplicados: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplicados…'
        : `Duplicados ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplicados · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} a remover de ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} por confirmar`,
    groupPlan: (remove, open) =>
      `1 fica, ${n(remove)} a remover${open ? `, ${n(open)} por confirmar` : ''}`,
    undecided: (count) => `${n(count)} por decidir`,
    groupsLabel: 'Grupos',
    copiesLabel: (pos, count, kind) => `Grupo ${n(pos)} de ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'decidido',
    groupUndecided: 'por decidir',
    groupNothing: 'nada a remover',
    groupShown: 'só para informação',
    onlyShown: (count) => `${n(count)} só para informação`,
    kind: {
      identical: 'idênticos',
      scan: 'mesmo volume',
      similar: 'mesmas primeiras páginas',
      contained: 'um dentro do outro',
      partial: 'iguais em parte',
      name: 'mesmo nome',
    },
    state: {
      keep: 'Fica',
      remove: 'A remover',
      suggested: 'Um duplicado? – a decisão é sua',
      same: 'Mesmo ficheiro (outro nome)',
      open: 'Por decidir',
      shown: 'Não é um duplicado – só para informação',
    },
    reason: (rule) => `porque: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'escolhido por si',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `na realidade é ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} por página`,
    brokenPages: (count) =>
      pick(count, {
        one: '# página ilegível',
        many: '# de páginas ilegíveis',
        other: '# páginas ilegíveis',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% das suas páginas estão ${name === null ? 'no exemplar que fica' : `em “${name}”`}`,
    containedIn: (name) => `contido em “${name}”`,
    contains: (name) => `contém “${name}”`,
    samePages: 'todas as páginas iguais',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} só aqui, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, {
              one: 'falta aqui # página',
              many: 'faltam aqui # de páginas',
              other: 'faltam aqui # páginas',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# página diferente',
                many: '# de páginas diferentes',
                other: '# páginas diferentes',
              })} ${AT[at]}`
            : `${pages(mine)} aqui, ${n(theirs)} ali, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'e mais # diferença',
        many: 'e mais # de diferenças',
        other: 'e mais # diferenças',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'a referência' : `difere em ${d} de 64`),
    links: (count) =>
      pick(count, {
        one: '# nome para este ficheiro',
        many: '# de nomes para este ficheiro',
        other: '# nomes para este ficheiro',
      }),
    keepThis: 'Manter este',
    mark: 'Remover',
    unmark: 'Não remover',
    read: 'Ler',
    applyRules: 'Aplicar regras',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Remover…' : `Remover ${copies(count)} de ${groups(from)} (${bytes(size)})…`,
    more: 'Mais…',
    less: 'Menos',
    advanced: 'Avançado: o que procurar e que exemplar fica',
    script: 'Exportar script…',
    rules: 'Regras…',
    help: 'Enter mantém um exemplar, Espaço marca um, Delete remove os exemplares marcados.',
    webNote:
      'Enter mantém um exemplar, Espaço marca um. Este servidor não tem pasta de duplicados: exporte um script e execute-o, ou indique uma pasta (guia do servidor, “Cleaning up duplicates”).',
    empty: 'Já não há duplicados.',
    dedupeTitle: { trash: 'Remover duplicados', move: 'Mover para a pasta de duplicados' },
    wayLegend: 'Destino',
    wayTrash: 'Para o Lixo',
    wayMove: 'Para a pasta de duplicados',
    wayFolder: (path) => `Pasta: ${path}`,
    wayNoFolder: 'Ainda não foi escolhida nenhuma pasta.',
    wayFolderHint:
      'Uma pasta vazia no mesmo disco. O caminho dentro da categoria é mantido, as análises ignoram a pasta e cabe-lhe a si esvaziá-la.',
    chooseFolder: 'Escolher pasta…',
    onlyCertain: (count) =>
      pick(count, {
        one: '# livro não está incluído',
        many: '# de livros não estão incluídos',
        other: '# livros não estão incluídos',
      }) + ': o servidor só move exemplares com os mesmos bytes ou com todas as páginas iguais.',
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Não foi possível mover # imagem de capa que estava ao lado.',
        many: 'Não foi possível mover # de imagens de capa que estavam ao lado.',
        other: 'Não foi possível mover # imagens de capa que estavam ao lado.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} de ${groups(g)} ${pick(count, {
        one: 'será movido',
        many: 'serão movidos',
        other: 'serão movidos',
      })} ${TO[way]} (${bytes(size)}), juntamente com as imagens de capa que estejam ao lado. Cada ficheiro é verificado de novo imediatamente antes – se mudou desde a pesquisa, fica onde está.`,
    dedupeKeep: 'fica',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupo por decidir fica como está.',
        many: '# de grupos por decidir ficam como estão.',
        other: '# grupos por decidir ficam como estão.',
      }),
    dedupePartial:
      'A pesquisa foi cancelada: entre os livros não examinados pode haver um exemplar melhor.',
    dedupeConfirm: (count, way) => `Mover ${books(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Nada foi movido ${TO[way]}.`
        : `${pick(count, {
            one: '# livro movido',
            many: '# de livros movidos',
            other: '# livros movidos',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Cancelado – o resto fica onde está.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# livro ficou onde está:',
        many: '# de livros ficaram onde estão:',
        other: '# livros ficaram onde estão:',
      }),
    scriptTitle: 'Exportar um script de limpeza',
    scriptIntro: (count, size) =>
      `Um script de shell para ${copies(count)} (${bytes(size)}), para ler e executar no local onde está a biblioteca – o Comic Commander nunca o executa. Cada passo volta a verificar os ficheiros.`,
    scriptAction: 'O que faz o script',
    scriptMove: 'Mover os exemplares para uma pasta',
    scriptDelete: 'Eliminar definitivamente os exemplares',
    scriptTarget: 'Pasta para os exemplares',
    scriptTargetHint:
      'Vazia ou já usada para isto, com o caminho válido no local onde o script é executado.',
    scriptReplace: 'Substituir o início dos caminhos',
    scriptReplaceHint:
      'Se a biblioteca tiver outro nome no local onde o script é executado – num contentor /comics, no anfitrião /mnt/user/Comics.',
    scriptFrom: 'Início aqui',
    scriptTo: 'Início ali',
    scriptPreview: 'Primeiros passos',
    scriptPreviewing: 'A criar a pré-visualização…',
    scriptMaking: 'A criar o script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# caminho começa de outra forma e fica como está.',
        many: '# de caminhos começam de outra forma e ficam como estão.',
        other: '# caminhos começam de outra forma e ficam como estão.',
      }),
    scriptLeftOut: (count) =>
      pick(count, {
        one: '# exemplar excluído',
        many: '# de exemplares excluídos',
        other: '# exemplares excluídos',
      }) + ': um script não pode conter nomes com caracteres de controlo.',
    scriptSave: 'Guardar…',
    scriptDownload: 'Descarregar',
    scriptStore: 'Guardar no servidor',
    scriptCopy: 'Copiar',
    scriptSaved: (name) => `Guardado: ${name}. Execute-o com: sh <ficheiro>`,
    scriptStored: (path) =>
      `Guardado: ${path} – é este o caminho no contentor; no anfitrião, procure na pasta associada a /config. Execute-o lá com: sh <ficheiro>`,
    scriptCopied: 'Copiado.',
    scriptNotCopied: 'Não foi possível copiar – use o ficheiro.',
  },
};

export default texts;
