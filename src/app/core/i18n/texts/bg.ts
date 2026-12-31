import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('bg');

const books = (count: number) => pick(count, { one: '# книга', other: '# книги' });
const folders = (count: number) => pick(count, { one: '# папка', other: '# папки' });
const pages = (count: number) => pick(count, { one: '# страница', other: '# страници' });
const groups = (count: number) => pick(count, { one: '# група', other: '# групи' });
const copies = (count: number) => pick(count, { one: '# копие', other: '# копия' });

const ago = (ms: number, now: number) => {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'току-що';
  if (minutes < 60) return `преди ${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `преди ${hours} ч` : `на ${dateTime(ms)}`;
};

const reveal = () => {
  switch (fileManager()) {
    case 'finder':
      return 'Показване във Finder';
    case 'explorer':
      return 'Показване в Explorer';
    default:
      return 'Показване във файловия мениджър';
  }
};

const TO = { trash: 'в кошчето', move: 'в папката за дубликати' };
const AT = { start: 'в началото', middle: 'в средата', end: 'в края' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Категория ${i + 1}`]),
    ),
    'app.palette': 'Палитра с команди…',
    'app.manageCategories': 'Управление на категориите…',
    'app.importConfig': 'Импортиране на стара конфигурация…',
    'app.generateThumbs': 'Създаване на миниатюри…',
    'app.findDuplicates': 'Търсене на дубликати…',
    'app.showDuplicates': 'Показване на дубликатите',
    'app.importBooks': 'Импортиране на нови комикси…',
    'app.groupBooks': 'Групиране на отделни комикси…',
    'app.regroupBooks': 'Прегрупиране на комиксите…',
    'app.removeEmptyFolders': 'Премахване на празни папки…',
    'app.settings': 'Настройки…',
    'app.defaultApp': 'Задаване като приложение за комикси…',
    'app.about': 'Относно Comic Commander',
    'app.quit': 'Изход',
    'app.rescan': 'Повторно сканиране на категорията',
    'app.focusMenu': 'Лента с менюта',
    'view.focusFilter': 'Филтър',
    'view.mode.flat': 'Изглед: всички книги',
    'view.mode.series': 'Изглед: серии',
    'view.mode.folders': 'Изглед: папки',
    'view.look.grid': 'Облик: мрежа',
    'view.look.shelf': 'Облик: рафт',
    'view.look.toggle': 'Превключване: мрежа / рафт',
    'view.sizeUp': 'По-големи корици',
    'view.sizeDown': 'По-малки корици',
    'view.sort.path': 'Сортиране: папка и име',
    'view.sort.name': 'Сортиране: име на файла',
    'view.sort.series': 'Сортиране: серия и номер',
    'view.sort.date': 'Сортиране: първо най-новите',
    'view.sort.size': 'Сортиране: първо най-големите',
    'view.toTop': 'Към началото',
    'view.toBottom': 'Към края',
    'grid.left': 'Курсор наляво',
    'grid.right': 'Курсор надясно',
    'grid.up': 'Курсор нагоре',
    'grid.down': 'Курсор надолу',
    'grid.pageUp': 'Един екран нагоре',
    'grid.pageDown': 'Един екран надолу',
    'grid.home': 'Първа книга',
    'grid.end': 'Последна книга',
    'grid.read': 'Четене',
    'grid.menu': 'Действия с книгата…',
    'grid.escape': 'Изчистване на филтъра',
    'grid.levelUp': 'Едно ниво нагоре',
    'book.openExternal': 'Отваряне с приложението по подразбиране',
    'book.download': 'Изтегляне',
    'book.reveal': reveal(),
    'book.filterSeries': 'Филтриране по серията',
    'book.openFolder': 'Отваряне на папката',
    'book.copyPath': 'Копиране на пътя',
    'reader.next': 'Следваща страница',
    'reader.prev': 'Предишна страница',
    'reader.right': 'Страницата вдясно',
    'reader.left': 'Страницата вляво',
    'reader.first': 'Първа страница',
    'reader.last': 'Последна страница',
    'reader.rightEnd': 'Крайната страница вдясно',
    'reader.leftEnd': 'Крайната страница вляво',
    'reader.toggleMode': 'Единична страница / непрекъснато',
    'reader.zoom.width': 'По ширина',
    'reader.zoom.height': 'По височина',
    'reader.zoom.page': 'Цялата страница',
    'reader.zoom.full': 'Действителен размер',
    'reader.zoom.next': 'Следващ режим на мащаба',
    'reader.zoom.prev': 'Предишен режим на мащаба',
    'reader.zoomIn': 'Увеличаване',
    'reader.zoomOut': 'Намаляване',
    'reader.toggleZoomSlider': 'Показване на плъзгача за мащаб',
    'reader.rotateLeft': 'Завъртане наляво',
    'reader.rotateRight': 'Завъртане надясно',
    'reader.toggleToolbar': 'Закачане на лентата с инструменти',
    'reader.toggleRtl': 'Отдясно наляво (манга)',
    'reader.fullscreen': 'Цял екран',
    'reader.nextBook': 'Следваща книга',
    'reader.prevBook': 'Предишна книга',
    'reader.close': 'Назад към кориците',
  },

  errors: {
    not_found: 'Папката не съществува.',
    permission_denied: 'Достъпът е отказан.',
    not_a_directory: 'Това не е папка.',
    invalid_path: 'Въведете абсолютен път (или път, който започва с ~).',
    no_home_directory: 'Личната ви папка не можа да бъде определена.',
    io: 'Папката не можа да бъде прочетена.',
    invalid_categories: 'Категориите не можаха да бъдат запазени – проверете въведеното.',
    invalid_legacy_config: 'Този файл не е конфигурация на стария Comic Commander.',
    unknown_category: 'Тази категория вече не съществува.',
    archive_error: 'Книгата е повредена или е във формат, който не може да бъде прочетен.',
    archive_too_large: 'Книгата е твърде голяма, за да бъде прочетена безопасно.',
    archive_encrypted: 'Книгата е шифрована.',
    unsupported_format: 'Този формат на книги още не се поддържа.',
    unsupported_image: 'Изображението не може да бъде прочетено.',
    no_image: 'В книгата няма изображения.',
    timeout: 'Четенето на книгата отне твърде много време.',
    busy: 'В момента се изпълняват твърде много задачи – опитайте отново.',
    unknown_book: 'Книгата вече не е в списъка – сканирайте категорията отново.',
    program_not_found: 'Файловият мениджър не можа да бъде стартиран.',
    job_running: 'Тази задача вече се изпълнява.',
    invalid_menu: 'Менюто не можа да бъде създадено.',
    outside_library: 'Папката трябва да е в библиотеката на сървъра.',
    invalid_settings: 'Този файл не съдържа експортирани настройки на Comic Commander.',
    duplicate_changed:
      'Файлът е променен след търсенето или все пак не е точно копие – остана на мястото си.',
    trash_failed: 'Файлът не можа да бъде преместен в кошчето.',
    already_exists: 'В папката за дубликати вече има файл с това име.',
    other_drive:
      'Папката за дубликати е на друг диск, а файловете само се преместват и никога не се копират.',
    read_only: 'Библиотеката е само за четене: нищо не може да бъде преместено.',
    move_failed: 'Файлът не можа да бъде преместен.',
    invalid_move_dir:
      'Тази папка не е подходяща за дубликати. Изберете празна папка (или използваната досега), която не е категория и не съдържа категории.',
    invalid_import_dir:
      'Папката за импортиране на сървъра не може да се използва: тя трябва да съществува, да позволява запис и да не съдържа категории.',
    plan_expired: 'Този план вече не е валиден – проверете отново.',
    old_set_aside:
      'Старата книга е в папката за дубликати: новата не можа да заеме мястото ѝ, а старата не можа да бъде върната.',
    moved_partly:
      'Само част от папката беше преместена, останалото е на старото място. Прегледайте и двете папки.',
    exports_full: 'Папката за скриптове на сървъра е пълна – изтрийте старите от нея.',
    export_too_large: 'Скриптът би станал твърде голям. Първо разчистете част от копията.',
    invalid_export: 'Въведете абсолютни пътища, например /mnt/user/Comics.',
    backend_unavailable: 'Сървърната част не отговаря.',
    unknown: 'Нещо се обърка.',
  },

  settings: {
    title: 'Настройки',
    search: 'Търсене в настройките',
    searchPlaceholder: 'Търсене…',
    sectionsLabel: 'Раздели',
    sections: {
      general: 'Общи',
      grid: 'Корици',
      reader: 'Четец',
      thumbs: 'Миниатюри',
      storage: 'Кеш',
      file: 'Експорт и импорт',
    },
    results: (count) =>
      pick(count, { one: 'Намерена е # настройка', other: 'Намерени са # настройки' }),
    noResults: 'Няма подходяща настройка.',
    labels: {
      'general.language': 'Език',
      'appearance.theme': 'Цветова схема',
      'grid.titles': 'Показване на името на файла под всяка корица',
      'grid.look': 'Облик на нова категория',
      'grid.size': 'Размер на кориците в нова категория',
      'reader.mode': 'Страници',
      'reader.zoom': 'Мащаб',
      'reader.rtl': 'Четене отдясно наляво (манга)',
      'reader.preload': 'Предварително заредени страници',
      'reader.zoomSlider': 'Показване на плъзгача за мащаб',
      'reader.toolbarPinned': 'Закачане на лентата с инструменти',
      'thumbs.auto': 'Създаване на липсващите корици след всяко сканиране',
      'thumbs.threads': 'Нишки при създаването на миниатюри',
      'covers.readSidecars': 'Използване на миниатюрите до книгите',
      'covers.writeSidecars': 'Записване на новите корици до книгите',
      'covers.cacheLimitMb': 'Кеш за корици, най-много (MB)',
      'reader.cacheLimitMb': 'Разархивирани страници, най-много (MB)',
    },
    hints: {
      'general.language': 'Променя се веднага, без рестартиране.',
      'appearance.theme':
        '„Тъмна“ е схемата на стария Comic Commander; „Хартия“ и „Туш“ са създадени за комикси.',
      'grid.titles': '',
      'grid.look': 'Категориите, които вече сте отваряли, запазват облика си.',
      'grid.size': 'Категориите, които вече сте отваряли, запазват размера си.',
      'reader.mode': 'Страница по страница или всички страници една под друга.',
      'reader.zoom': 'Как страницата се побира в прозореца. Избраното при четене се запомня.',
      'reader.rtl':
        'Книгите, за които това е посочено в ComicInfo, така или иначе се четат отдясно наляво.',
      'reader.preload': 'С повече страници прелистването е по-бързо, но изисква повече памет.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Работи незабележимо във фонов режим. Ако е изключено, пести батерията и не буди NAS.',
      'thumbs.threads':
        '0 избира брой, подходящ за този компютър (най-много 4). При по-голяма стойност се създават толкова корици едновременно: това изисква повече памет, а на единичен твърд диск може да е по-бавно.',
      'covers.readSidecars':
        'Файлове като „Том 1.jpg“ или „Том 1_xl.jpg“, оставени там от стария Comic Commander.',
      'covers.writeSidecars':
        'Изключено по подразбиране: Comic Commander не записва нищо в папките ви с комикси. Ако е включено, всяка нова корица се записва и до книгата си („Том 1.cbz.jpg“); съществуващите файлове никога не се заменят.',
      'covers.cacheLimitMb': 'Когато кешът се напълни, първо се изтриват най-старите корици.',
      'reader.cacheLimitMb':
        'Страниците на книгите в 7z и в непрекъснати (solid) RAR архиви се разархивират веднъж за четене.',
    },
    options: {
      'general.language': { system: 'Като в системата' },
      'appearance.theme': {
        dark: 'Тъмна',
        light: 'Светла',
        system: 'Като в системата',
        paper: 'Хартия',
        ink: 'Туш',
      },
      'grid.look': { grid: 'Мрежа', shelf: 'Рафт' },
      'grid.size': {
        category: 'По подразбиране за категорията',
        smallest: 'Най-малкият',
        largest: 'Най-големият',
      },
      'reader.mode': { single: 'Единична страница', continuous: 'Непрекъснато' },
      'reader.zoom': {
        width: 'По ширина',
        height: 'По височина',
        page: 'Цялата страница',
        full: 'Действителен размер',
        custom: 'Мащаб по избор',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'променено',
    resetSection: 'Нулиране на този раздел',
    resetAll: 'Нулиране на всички настройки',
    resetAllQuestion: 'Да се върнат ли всички настройки към стойностите по подразбиране?',
    reset: 'Нулиране',
    cancel: 'Отказ',
    close: 'Затваряне',
    usageTitle: 'Заето място',
    usageLoading: 'Изчисляване…',
    coverUsage: (files, size) =>
      `Корици: ${pick(files, { one: '# файл', other: '# файла' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Разархивирани страници: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Изчистване на кеша за корици',
    clearPages: 'Изтриване на разархивираните страници',
    cleared: 'Кешът е изчистен.',
    clearFailed: 'Кешът не можа да бъде изчистен.',
    clearWhileJob: 'Не сега – създават се миниатюри.',
    defaultAppTitle: 'Приложение за комикси по подразбиране',
    defaultAppIntroDirect:
      'Отваряне на файлове с комикси (.cbz, .cbr, .cb7, .cbt) с двойно щракване направо в Comic Commander.',
    defaultAppIntroWindows:
      'Регистриране на Comic Commander за файлове с комикси (.cbz, .cbr, .cb7, .cbt). Ако в Windows даден формат вече е свързан с друго приложение, ще се отворят настройките на Windows, за да потвърдите.',
    defaultAppUnavailable:
      'Приложението по подразбиране може да се зададе само в инсталираната версия (не в локална компилация за разработка).',
    defaultAppFormatsLabel: 'Формати на комикси',
    defaultAppLoading: 'Проверка на текущото приложение по подразбиране…',
    defaultAppLoadFailed: 'Текущото приложение по подразбиране не можа да бъде проверено.',
    defaultAppIsDefault: 'По подразбиране',
    defaultAppOther: (app) => `Сега: ${app}`,
    defaultAppNotDefault: 'Не е зададено',
    defaultAppUnknown: 'Неизвестно',
    defaultAppAllSet:
      'Comic Commander е приложението по подразбиране за всички формати на комикси.',
    defaultAppApplyAll: 'Задаване за всички формати на комикси',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Задаване за # избран формат',
        other: 'Задаване за # избрани формата',
      }),
    defaultAppOpenSettings: 'Задаване в настройките на Windows…',
    defaultAppSelectAll: 'Избиране на всички',
    defaultAppRefresh: 'Нова проверка',
    defaultAppApplied:
      'Comic Commander вече е приложението по подразбиране за избраните формати на комикси.',
    defaultAppOpenedSettings:
      'Регистрирано. Потвърдете форматите на комикси в настройките на Windows – състоянието ще се обнови, когато се върнете.',
    defaultAppCancelled: 'Отменено – приложението по подразбиране не е променено.',
    defaultAppPartial: (failed) => `Някои формати не можаха да бъдат променени (${failed}).`,
    defaultAppFailed: (reason) =>
      `Приложението по подразбиране не можа да бъде зададено: ${reason}`,
    fileIntro:
      'Всички настройки в един файл – за съхранение или за друг компютър. Категориите и докъде сте стигнали в книгите не са включени.',
    fileIntroWeb:
      'Всички настройки в един файл. В браузъра езикът, цветовете и четецът се отнасят за това устройство, а ограниченията на кеша – за сървъра.',
    export: 'Експортиране…',
    import: 'Импортиране…',
    exported: (name) => `Запазено като ${name}.`,
    imported: (count) =>
      pick(count, { one: 'Импортирана е # настройка.', other: 'Импортирани са # настройки.' }),
    importReplaces: 'Импортирането заменя текущите настройки.',
    chooseFile: 'Файл с настройки',
    warning: {
      broken: (file) =>
        `Файлът с настройките беше повреден и е запазен отделно${file ? ` (${file})` : ''}. Използват се стойностите по подразбиране.`,
      unreadable: 'Настройките не можаха да бъдат прочетени. Промените не се запазват.',
      newer_version: 'Настройките са записани от по-нова версия. Промените не се запазват.',
      invalid_value: (key) => `Невалидна стойност беше пропусната (${key}).`,
      unknown_dropped: 'Неизвестна настройка беше пропусната.',
      not_imported:
        '„Записване на новите корици до книгите“ никога не се взема от файл – включете тази настройка тук, ако я искате.',
      other: 'Възникна проблем с настройките.',
    },
    saveFailed: (reason) => `Настройките не можаха да бъдат запазени: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Категория',
    noCategory: 'Няма категория',
    manage: 'Управление на категориите…',
    importOld: 'Импортиране на стара конфигурация…',
    rescan: 'Повторно сканиране',
    cancel: 'Отказ',
    listLabel: 'Комикси',
    books,
    updated: (ms, now) => `обновено ${ago(ms, now)}`,
    refreshing: 'обновяване…',
    stopInfo: 'Спиране на четенето на ComicInfo (продължава при следващото сканиране)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'От книгите се четат серията, номерът и авторите (ComicInfo.xml) – ' +
      (left === null ? 'оставащото време още не е известно' : `оставащо време: ${left}`),
    scanning: (count, dirs) => `Сканиране… ${books(count)} в ${folders(dirs)}`,
    cancelled: (count) => `Сканирането е отменено – дотук: ${books(count)}`,
    unreachable: (ms) => `Папката е недостъпна – показано е състоянието от ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# свързана папка е пропусната',
        other: '# свързани папки са пропуснати',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# папка не може да се прочете',
        other: '# папки не могат да се прочетат',
      }),
    truncated: 'Твърде много книги – в списъка са само първите 500 000.',
    noBooks: (exts) => `В тази папка няма книги ${exts.join(' ')}.`,
    firstStartTitle: 'Все още няма категории',
    firstStartText:
      'Категорията е папка с комикси; тя се сканира заедно с всички подпапки. Можете да добавите няколко категории.',
    createCategory: 'Създаване на категория…',
    useComics: (dir) => `Използване на ${dir}`,
    editCategory: 'Редактиране на категорията…',
    configBroken: 'Файлът с категориите беше повреден и е запазен отделно.',
    serverRestarted: 'Сървърът беше рестартиран – кориците и страниците тук са остарели.',
    reload: 'Презареждане',
    settingsProblem: 'Има проблем с настройките.',
    openSettings: 'Отваряне на настройките…',
  },

  grid: {
    gridLabel: 'Комикси',
    filter: 'Филтър',
    filterPlaceholder: 'Филтър  (+има  -няма  "фраза")',
    filterHint:
      'Думи: поне една от тях. +дума трябва да я има, -дума не трябва да я има. "няколко думи" (или \'…\'): точно една след друга.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Изчистване на филтъра',
    thumbSize: 'Размер на кориците',
    sort: 'Сортиране',
    sortModes: {
      path: 'Папка и име',
      name: 'Име на файла',
      series: 'Серия и номер',
      date: 'Първо най-новите',
      size: 'Първо най-големите',
    },
    views: { flat: 'Всички книги', series: 'Серии', folders: 'Папки' },
    viewLabel: 'Изглед',
    looks: { grid: 'Мрежа', shelf: 'Рафт' },
    lookLabel: 'Облик',
    topOf: { flat: '', series: 'Всички серии', folders: 'Всички папки' },
    levelNav: 'Ниво',
    groupLabel: (kind, name, count, total, read) => {
      const all = kind === 'series' ? pick(total, { one: '# том', other: '# тома' }) : books(total);
      return `${kind === 'series' ? 'Серия' : 'Папка'} ${name}, ${
        count === total ? all : `${n(count)} от ${all}`
      }${read ? `, прочетени: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Действия за ${name}`,
    openGroup: 'Отваряне',
    readGroup: 'Четене на първата непрочетена',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'име', folder: 'папка' },
    toTop: 'Към началото',
    toBottom: 'Към края',
    noMatch: 'Никоя книга не отговаря на филтъра.',
    focused: (name, pos, count) => `${name}, ${n(pos)} от ${n(count)}`,
    bookMenu: (name) => `Действия за ${name}`,
    read: 'Четене',
    openExternal: 'Отваряне с приложението по подразбиране',
    download: 'Изтегляне',
    reveal: reveal(),
    filterSeries: 'Филтриране по серията',
    openFolder: 'Отваряне на папката',
    copyPath: 'Копиране на пътя',
    copied: 'Пътят е копиран.',
    notCopied: 'Пътят не можа да бъде копиран – браузърът позволява това само през HTTPS.',
  },

  reader: {
    back: 'Назад към кориците',
    backKey: 'Esc',
    page: (no, count) => `Страница ${no} от ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Към страница',
    loading: 'Книгата се отваря…',
    unpacking: 'Разархивиране…',
    modeSingle: 'Единична страница (S)',
    modeContinuous: 'Непрекъснато (S)',
    zoom: 'Мащаб',
    zoomMode: 'Режим на мащаба',
    fitWidth: 'По ширина',
    fitHeight: 'По височина',
    fitPage: 'Цялата страница',
    fullSize: 'Действителен размер',
    fullSizeIcon: '1:1',
    custom: 'Мащаб по избор',
    zoomSlider: 'Показване на плъзгача за мащаб',
    percent: (p) => `${p}%`,
    rotateLeft: 'Завъртане наляво',
    rotateRight: 'Завъртане надясно',
    toolbarPinned: 'Закачане на лентата с инструменти',
    zoomIs: (label) => `Мащаб: ${label}`,
    rotated: (deg) => `Завъртяно на ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Отдясно наляво (M)',
    mangaFromInfo: 'Отдясно наляво – така е посочено в книгата (ComicInfo) (M)',
    fullscreen: 'Цял екран (F11)',
    nextBook: 'Следваща книга (])',
    prevBook: 'Предишна книга ([)',
    pageFailed: 'Тази страница не може да бъде показана.',
    retry: 'Нов опит',
    bookFailed: 'Тази книга не може да бъде прочетена.',
    openExternal: 'Отваряне с приложението по подразбиране',
    download: 'Изтегляне',
    readerLabel: (name) => `Четец: ${name}`,
    firstOfList: 'Това е първата книга в списъка.',
    lastOfList: 'Това е последната книга в списъка.',
  },

  menus: {
    menuBar: 'Меню',
    file: 'Файл',
    view: 'Изглед',
    category: 'Категория',
    read: 'Четене',
    help: 'Помощ',
    order: 'Сортиране',
    zoom: 'Мащаб',
    paletteTitle: 'Палитра с команди',
    palettePlaceholder: 'Въведете команда…',
    paletteEmpty: 'Няма подходяща команда.',
    aboutTitle: 'Относно Comic Commander',
    aboutText: 'Браузър за комикси в CBZ, CBR, CB7, CBT и PDF – корици в мрежа и вграден четец.',
    version: 'Версия',
    platform: 'Платформа',
    license: 'Лиценз',
    licenseText: 'MIT',
    components: 'Компоненти',
    componentsText:
      'Компоненти с отворен код и техните лицензи: THIRD-PARTY-NOTICES.txt (включен в приложението)',
    source: 'Изходен код',
    close: 'Затваряне',
  },

  categories: {
    manageTitle: 'Управление на категориите',
    listLabel: 'Категории',
    untitled: '(нова категория)',
    add: 'Добавяне',
    remove: 'Премахване',
    moveUp: 'Нагоре',
    moveDown: 'Надолу',
    importOld: 'Импортиране на стара конфигурация…',
    title: 'Заглавие',
    titlePlaceholder: 'Ако е празно – името на папката',
    folder: 'Папка',
    folderPlaceholder: '/път/до/комикси или ~/Comics',
    folderPlaceholderWeb: 'Папка на сървъра, напр. /comics',
    choose: 'Избор…',
    extensions: 'Типове файлове',
    icon: 'Икона',
    sizes: 'Размери на миниатюрите',
    width: 'Ширина',
    height: 'Височина',
    suffix: 'Суфикс на файла',
    suffixHint: 'Суфикс на старите файлове с миниатюри до книгите, напр. „_xl“ за „Том 1_xl.jpg“.',
    defaultSize: 'По подразбиране',
    addSize: 'Добавяне на размер',
    removeSize: 'Премахване на размера',
    initialFilter: 'Начален филтър',
    initialFilterHint: 'Прилага се при първото отваряне на категорията.',
    empty:
      'Все още няма категории. Добавете нова или импортирайте конфигурацията на стария Comic Commander.',
    save: 'Запазване',
    cancel: 'Отказ',
    discardQuestion: 'Да се отхвърлят ли промените?',
    discard: 'Отхвърляне',
    keepEditing: 'Още редактиране',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Изберете папка.';
        case 'no_extension':
          return 'Изберете поне един тип файлове.';
        case 'no_size':
          return 'Необходим е поне един размер на миниатюрите.';
        case 'too_many_sizes':
          return 'Най-много пет размера на миниатюрите.';
        case 'size_out_of_range':
          return 'Размерите трябва да са цели числа от 32 до 2000 px.';
        case 'bad_suffix':
          return 'Суфиксът не може да съдържа / \\ : и да е по-дълъг от 20 знака.';
      }
    },
    importTitle: 'Импортиране на стара конфигурация',
    importIntro: (file) => `Категории, намерени в ${file}:`,
    importNone: 'Във файла няма използваеми категории.',
    importColTitle: 'Заглавие',
    importColFolder: 'Папка',
    importColTypes: 'Типове файлове',
    importColSizes: 'Размери',
    importColNotes: 'Бележки',
    importSkipped: 'Не са импортирани:',
    importAdd: 'Добавяне на избраните',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Папката не е намерена (въпреки това е импортирана).';
        case 'unsupported_extension':
          return `Типът файлове ${note.detail ?? ''} не се поддържа.`;
        case 'duplicate':
          return 'Вече съществува.';
        case 'invalid_dims':
          return `Размерът ${note.detail ?? ''} е извън 32–2000 px.`;
        case 'invalid_dir':
          return 'Пътят до папката не е абсолютен.';
        case 'no_extension':
          return 'Няма поддържан тип файлове.';
        case 'too_many':
          return 'Достигнат е пределът от 50 категории.';
      }
    },
  },

  folders: {
    label: 'Папки на сървъра',
    roots: 'Библиотека',
    listLabel: (path) => `Папки в ${path}`,
    up: 'Една папка нагоре',
    open: 'Отваряне',
    use: 'Избор на тази папка',
    close: 'Затваряне',
    loading: 'Зареждане…',
    empty: 'Тук няма папки.',
    truncated: 'Показани са само първите 2000 папки.',
  },

  jobs: {
    thumbsTitle: 'Създаване на миниатюри',
    thumbsIntro:
      'Създава липсващите корици във всички размери, за да се превърта мрежата без изчакване. Можете да продължите да използвате приложението и да затворите този прозорец.',
    scope: 'Категории',
    allCategories: 'Всички категории',
    start: 'Старт',
    pause: 'Пауза',
    resume: 'Продължаване',
    cancel: 'Отказ',
    close: 'Затваряне',
    again: 'Ново изпълнение',
    counting: (found, existing) =>
      `Преброяване… липсват: ${n(found)}, вече налични: ${n(existing)}`,
    progressLabel: 'Напредък',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Създадени',
    skipped: 'Без изображение',
    errors: 'Грешки',
    elapsed: 'Изминало',
    remaining: 'Оставащо',
    current: 'Сега',
    paused: 'На пауза',
    doneMessage: (count) =>
      pick(count, { one: 'Създадена е # миниатюра.', other: 'Създадени са # миниатюри.' }),
    cancelledMessage: (count) =>
      `Отменено – дотук ${pick(count, {
        one: 'е създадена # миниатюра',
        other: 'са създадени # миниатюри',
      })}.`,
    nothingToDo: 'Всички корици вече са налични.',
    errorListTitle: (count) => `Книги с грешки (${n(count)})`,
    toolbar: (percent) => `Миниатюри ${percent}%`,
    toolbarCounting: 'Миниатюри: преброяване…',
    menuItem: 'Създаване на миниатюри…',
  },

  filing: {
    title: {
      imports: 'Импортиране на нови комикси',
      loose: 'Групиране на отделни комикси',
      empty: 'Премахване на празни папки',
      regroup: 'Прегрупиране на комиксите',
    },
    intro: {
      imports: 'Преглежда книгите в папката за импортиране и предлага място за всяка от тях.',
      loose:
        'Търси книги, които стоят до папките на библиотеката или са всяка в собствена папка („Годзила 01“, „Годзила 02“), и предлага обща папка за тях.',
      empty: 'Търси папки, в които няма нито един файл.',
      regroup:
        'Променя структурата на папките на сериите. Папките се преместват цели, с цялото си съдържание; имената им се запазват.',
    },
    nothingChanges: 'Нищо не се променя без вашето потвърждение.',
    importFolder: (dir) => `Папка за импортиране: ${dir}`,
    look: 'Проверка',
    lookAgain: 'Нова проверка',
    lookCancelled: 'Отменено – нищо не е променено.',
    keptPlan:
      'Този план е създаден преди зареждането на страницата. Проверете отново, за да включите по-новите книги.',
    step: {
      listing: 'Съставяне на списък с книгите…',
      reading: 'Четене на новите книги…',
      comparing: 'Сравняване с библиотеката…',
      planning: 'Избиране на папките…',
      folders: 'Търсене на празни папки…',
      filing: 'Преместване…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} от ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Напредък',
    paused: 'На пауза',
    pause: 'Пауза',
    resume: 'Продължаване',
    cancel: 'Отказ',
    close: 'Затваряне',
    nothing: {
      imports: 'В папката за импортиране няма книги.',
      loose: 'Всички книги са в папките на библиотеката.',
      empty: 'Няма празни папки.',
      regroup: 'Всички папки на серии вече следват тази структура.',
    },
    layoutLabel: 'Нови папки',
    layout: {
      auto: 'Както в библиотеката',
      letters2: 'а/аб/Серия',
      letters1: 'а/Серия',
      series: 'Серия',
      flat: 'Без папки',
    },
    proposed: (shape) =>
      `В библиотеката няма папки, по които да се определи структурата. Предложение: ${shape} – по-горе можете да изберете друга.`,
    order: (branches) => `Разпозната структура: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Нови копия на вече налични книги',
    discard: {
      delete: 'Окончателно изтриване',
      move: 'Преместване в папката за дубликати',
    },
    why: {
      new: 'Нови',
      copy: 'Вече са в библиотеката',
      better: 'По-добри от тези в библиотеката',
      askCopy: 'Може би вече са в библиотеката',
      askBranch: 'Къде да отидат?',
      taken: 'Там вече има друг файл с това име',
      noSeries: 'В името не е посочена серия',
      unreadable: 'Не могат да бъдат прочетени',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Те заемат мястото на старите книги, които се преместват в папката за дубликати.',
      askCopy: 'С тях не се случва нищо, докато не направите избор.',
      askBranch: 'С тях не се случва нищо, докато не направите избор.',
      taken: 'Остават на мястото си.',
      noSeries: 'Сложете ги в папка с името на серията и проверете отново.',
      unreadable: 'Остават на мястото си.',
    },
    needsDuplicates:
      'Само сървър с папка за дубликати (CC_DUPLICATES_MOVE_DIR) може да замени книга.',
    allTo: 'За всички',
    pages,
    sameAs: (path) => `същото като ${path}`,
    maybeSameAs: (path) => `подобно на ${path}`,
    whatWith: (name) => `Какво да стане с ${name}`,
    stay: 'Остава на мястото си',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (нова папка)' : ''}`,
    discardIt: { delete: 'Изтриване', move: 'При дубликатите' },
    replaceIt: 'Замяна на старата',
    showMore: (count) => `Показване на още ${n(count)}`,
    more: (count) => `Още ${n(count)} – при следващата проверка.`,
    unseen: (count) =>
      `За ${books(count)} в библиотеката няма корици: копията им се разпознават само по името. „Създаване на миниатюри“ ще помогне.`,
    mountPoints:
      'Папката на диск, който в момента не е свързан, също изглежда празна: проверете дали в списъка няма такава.',
    folderCount: (count) => `Празни папки заедно с вложените: ${n(count)}`,
    emptyToo: 'Празните папки също се премахват.',
    intoSeries: 'В папката на своята серия',
    merges: 'Папки на една и съща серия',
    mergesHint:
      'Книгите им отиват в една папка; книга, чието име на файл там е заето, остава на мястото си.',
    nearly: 'Може би същата серия',
    seriesHint:
      'Изберете книгите от една серия и въведете името ѝ: те отиват в нейната папка – съществуващата или нова.',
    seriesName: 'Име на серията',
    giveSeries: 'Задаване',
    clearSeries: 'Отмяна на серията',
    filterBooks: 'Филтриране на книгите',
    lastBooks: (count, when) => `Последно преместване: ${books(count)}, ${when}.`,
    undoingBooks: 'Книгите се връщат там, откъдето са взети при последното преместване.',
    regroupHint: (command: string) =>
      `Книгите от една и съща серия не се събират тук. Това прави „${command}“.`,
    areaLabel: 'Част от библиотеката',
    wholeCategory: 'Цялата категория',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Нова структура',
    chooseShape: 'Изберете',
    askShape:
      'Изберете новата структура: първо ще видите списъка с папките, преди нещо да бъде преместено.',
    lastRun: (count, area, shape, when) =>
      `Последно преместване: ${folders(count)}${area ? ` от ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Връщане назад…',
    undoing: 'Папките се връщат там, откъдето са взети при последното преместване.',
    notBack: 'Без връщане',
    nothingBack: 'Нищо от последното преместване не може да бъде върнато.',
    filterFolders: 'Филтриране на папките',
    allFolders: 'Всички',
    moveFolder: (from, to) => `Преместване на ${from} в ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – мястото вече е заето, папката остава`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Няма избрани папки.'
        : `За преместване: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Остава както е',
    there: (count) =>
      pick(count, {
        one: '# папка вече е на мястото си',
        other: '# папки вече са на мястото си',
      }),
    loose: (count) => pick(count, { one: '# отделна книга', other: '# отделни книги' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# друга папка', other: '# други папки' })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Преместена е # папка на серия.',
        other: 'Преместени са # папки на серии.',
      }),
    emptyGone: (count) => `Премахнати празни папки: ${n(count)}.`,
    skippedFolders: (count) => `Без промяна: ${folders(count)}`,
    unknownFolder: 'Папка',
    folderBecause: {
      already_exists: 'Там вече има нещо с това име.',
      not_found: 'Папката вече не съществува.',
      plan_expired: 'Папката е променена след проверката.',
      other_drive:
        'Тя би попаднала на друг диск, а папките само се преместват и никога не се копират.',
      move_failed: 'Папката не можа да бъде преместена.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `За подреждане: ${books(file)}${
              newFolders
                ? ` (${pick(newFolders, { one: '# нова папка', other: '# нови папки' })})`
                : ''
            }`
          : '',
        replace ? `За замяна: ${books(replace)}` : '',
        stay ? `Без промяна: ${books(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# ново копие ще бъде окончателно изтрито от папката за импортиране.',
        other: '# нови копия ще бъдат окончателно изтрити от папката за импортиране.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# ново копие ще бъде преместено в папката за дубликати.',
        other: '# нови копия ще бъдат преместени в папката за дубликати.',
      }),
    apply: {
      books: 'Изпълняване',
      regroup: 'Преместване на папките',
      back: 'Връщане на папките',
      folders: (count) => `Премахване на ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Подредени: ${books(filed)}`,
        replaced ? `заменени: ${n(replaced)}` : '',
        discarded ? `отстранени: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Премахнати: ${folders(count)}.`,
    foldersLeft: (count) => `Вече не са празни и затова остават: ${folders(count)}.`,
    stopped: 'Отменено – останалото не е променено.',
    coversLeft: (count) =>
      pick(count, {
        one: '# изображение на корица не можа да бъде преместено.',
        other: '# изображения на корици не можаха да бъдат преместени.',
      }),
    skipped: (count) => `Без промяна: ${books(count)}`,
    unknownBook: 'Книга',
    skippedBecause: {
      already_exists: 'Вече има файл с това име.',
      duplicate_changed: 'Файлът е променен след проверката или все пак не е копие.',
      other_drive: 'Той е на друг диск, а файловете само се преместват и никога не се копират.',
    },
    toolbar: (percent) => (percent === null ? 'Подреждане…' : `Подреждане ${percent}%`),
  },

  duplicates: {
    find: 'Търсене на дубликати…',
    findTitle: 'Търсене на дубликати',
    intro: (category) =>
      `Търси в „${category}“ книги, които ги има повече от веднъж: същият файл, същият том в друг скан, файл или формат или същото име.`,
    noCategory: 'Първо отворете категория с книги.',
    stages: 'Какво да се търси',
    stageIdentical: 'Идентични файлове (винаги)',
    stageSimilar: 'Същите първи страници в друг файл или формат',
    stageScan: 'Същият том в друг скан – сравняват се всички страници на вероятните съвпадения',
    stageName: 'Същото име (Том 01 / Том 1) – предложение, което вие потвърждавате',
    markSimilar:
      'Копията със същите страници да се отбелязват веднага (иначе само идентичните файлове – останалите потвърждавате във всяка група)',
    markScan:
      'Да се отбелязва и друг скан на същия том, когато съвпадат поне 90% от страниците (само в рамките на една папка от най-горното ниво и никога този с по-големите страници; черно-бяла версия или друг език може да изглежда по същия начин)',
    scope: 'Къде да се търси',
    scopeAll: (count) => `В цялата категория (${books(count)})`,
    scopePart: (name, count) => `Само в „${name}“ (${books(count)})`,
    threshold: 'Сходство на първите страници',
    thresholds: { strict: 'Много голямо', normal: 'Нормално', loose: 'Приблизително' },
    rulesTitle: 'Кое копие остава',
    rulesHint: 'Отгоре надолу: решава първото правило, по което копията се различават.',
    rule: {
      complete: 'Не липсват страници',
      noCopyName: 'Име без „копие“',
      nameStyle: 'Предпочитаният стил на имената',
      format: 'Предпочитаният формат',
      resolution: 'По-големите страници (от 15%)',
      noExtras: 'Без излишни страници в началото или в края',
      pages: 'Повече страници',
      shortestPath: 'По-краткият път',
      largerFile: 'По-големият файл',
      newest: 'Най-новото',
      oldest: 'Най-старото',
      hasComicInfo: 'С ComicInfo',
      sameBytes: 'Първият от идентичните файлове',
      preferred: 'Това в библиотеката',
    },
    nameStyle: 'Стил на имената',
    nameStyles: {
      underscores: 'С долни черти (Asterix_01)',
      spaces: 'С интервали (Asterix 01)',
    },
    ruleUp: (name) => `Преместване на „${name}“ нагоре`,
    ruleDown: (name) => `Преместване на „${name}“ надолу`,
    formatOrder: 'Формати, като предпочитаният е първи',
    formatUp: (name) => `По-висок приоритет за ${name}`,
    start: 'Търсене',
    again: 'Ново търсене',
    pause: 'Пауза',
    resume: 'Продължаване',
    cancel: 'Отказ',
    close: 'Затваряне',
    show: (count) => `Показване на ${groups(count)}`,
    phase: {
      listing: 'Съставяне на списък с книгите…',
      hashing: 'Сравняване на файловете…',
      fingerprinting: 'Сравняване на първите страници…',
      scanning: 'Сравняване на всички страници на вероятните съвпадения…',
      grouping: 'Обработка на резултатите…',
    },
    starting: 'Стартиране…',
    progressLabel: 'Напредък',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'На пауза',
    none: 'Няма намерени дубликати.',
    found: (g, b) => `Намерени: ${groups(g)} (${books(b)}).`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`без проверка за еднакво съдържание: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`неотворени: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['други сканове не са търсени'] : []),
        ...(left.scanning ? [`без сравнение страница по страница: ${books(left.scanning)}`] : []),
      ];
      return `Търсенето е отменено – резултатът не е пълен${parts.length ? `: ${parts.join('; ')}` : ''}. Новото търсене ще продължи оттам.`;
    },
    duration: (time) => `Времетраене: ${time}`,
    times: (no, of, time, left) =>
      `Етап ${n(no)} от ${n(of)} · Изминало време ${time}${left === null ? '' : ` · до края на етапа ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'по-малко от минута';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `около ${m} мин` : m === 0 ? `около ${h} ч` : `около ${h} ч ${m} мин`;
    },
    truncatedNote: 'Повече от 200 000 книги – останалите не са прегледани.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# книга не можа да бъде сравнена',
        other: '# книги не можаха да бъдат сравнени',
      })} по страниците (едноцветна заглавна страница).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# книга не можа да бъде сравнена',
        other: '# книги не можаха да бъдат сравнени',
      })} страница по страница (под 5 страници, твърде голям или повреден файл).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# книга не можа да бъде прочетена.',
        other: '# книги не можаха да бъдат прочетени.',
      }),
    cachePartly:
      'Част от прочетеното не можа да бъде запазена – следващото търсене ще прочете някои книги отново.',
    cacheNone: 'Прочетеното не можа да бъде запазено – следващото търсене ще започне отначало.',
    toolbarDone: (g) => `Дубликати: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Дубликати…' : `Дубликати ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дубликати · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `за премахване: ${copies(count)} от ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `вие решавате: ${n(count)}`,
    groupPlan: (remove, open) =>
      `1 остава, за премахване: ${n(remove)}${open ? `, вие решавате: ${n(open)}` : ''}`,
    undecided: (count) => `нерешени: ${n(count)}`,
    groupsLabel: 'Групи',
    copiesLabel: (pos, count, kind) => `Група ${n(pos)} от ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'решена',
    groupUndecided: 'нерешена',
    groupNothing: 'нищо за премахване',
    groupShown: 'само за информация',
    onlyShown: (count) => `само за информация: ${n(count)}`,
    kind: {
      identical: 'идентични',
      scan: 'същият том',
      similar: 'същите първи страници',
      contained: 'едната е част от другата',
      partial: 'частично съвпадат',
      name: 'същото име',
    },
    state: {
      keep: 'Остава',
      remove: 'Ще бъде премахнато',
      suggested: 'Копие? – решавате вие',
      same: 'Същият файл (друго име)',
      open: 'Нерешено',
      shown: 'Не е копие – само за информация',
    },
    reason: (rule) => `причина: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'избрано от вас',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `всъщност е ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} на страница`,
    brokenPages: (count) =>
      pick(count, {
        one: '# страница не може да се прочете',
        other: '# страници не могат да се прочетат',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медиана)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% от страниците са и в ${name === null ? 'оставащото копие' : `„${name}“`}`,
    containedIn: (name) => `съдържа се в „${name}“`,
    contains: (name) => `съдържа „${name}“`,
    samePages: 'всички страници съвпадат',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} само тук, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: 'липсва # страница', other: 'липсват # страници' })} ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# страница се различава',
                other: '# страници се различават',
              })} ${AT[at]}`
            : `${pages(mine)} тук, ${n(theirs)} там, ${AT[at]}`,
    moreGaps: (count) => `и още ${pick(count, { one: '# разлика', other: '# разлики' })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'образецът' : `разлика: ${d} от 64`),
    links: (count) => `${pick(count, { one: '# име', other: '# имена' })} за този файл`,
    keepThis: 'Запазване на това',
    mark: 'Премахване',
    unmark: 'Без премахване',
    read: 'Четене',
    applyRules: 'Прилагане на правилата',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Разчистване…'
        : `Разчистване на ${copies(count)} от ${groups(from)} (${bytes(size)})…`,
    more: 'Още…',
    less: 'По-малко',
    advanced: 'Разширени: какво да се търси и кое копие остава',
    script: 'Експортиране на скрипт…',
    rules: 'Правила…',
    help: 'Enter запазва копие, интервалът го отбелязва, Delete разчиства отбелязаните копия.',
    webNote:
      'Enter запазва копие, интервалът го отбелязва. Този сървър няма папка за дубликати: експортирайте скрипт и го изпълнете сами или задайте папка (ръководство за сървъра, раздел “Cleaning up duplicates”).',
    empty: 'Няма повече дубликати.',
    dedupeTitle: {
      trash: 'Разчистване на дубликатите',
      move: 'Преместване в папката за дубликати',
    },
    wayLegend: 'Къде',
    wayTrash: 'В кошчето',
    wayMove: 'В папката за дубликати',
    wayFolder: (path) => `Папка: ${path}`,
    wayNoFolder: 'Още не е избрана папка.',
    wayFolderHint:
      'Празна папка на същия диск. Пътят в категорията се запазва, сканирането пропуска папката, а изпразвате я вие.',
    chooseFolder: 'Избор на папка…',
    onlyCertain: (count) =>
      `Извън това: ${books(count)}. Сървърът премества само копия с еднакви байтове или с изцяло еднакви страници.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# изображение на корица до тях не можа да бъде преместено.',
        other: '# изображения на корици до тях не можаха да бъдат преместени.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} от ${groups(g)} ${pick(count, {
        one: 'ще бъде преместена',
        other: 'ще бъдат преместени',
      })} ${TO[way]} (${bytes(size)}) заедно с изображенията на корици до тях. Непосредствено преди това всеки файл се проверява още веднъж – ако е променен след търсенето, остава на мястото си.`,
    dedupeKeep: 'остава',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      `${groups(count)} без решение ${pick(count, {
        one: 'остава, както е',
        other: 'остават, както са',
      })}.`,
    dedupePartial: 'Търсенето беше отменено: сред непрегледаните книги може да има по-добро копие.',
    dedupeConfirm: (count, way) => `Преместване на ${books(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Нищо не е преместено ${TO[way]}.`
        : `${pick(count, {
            one: '# книга е преместена',
            other: '# книги са преместени',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Отменено – останалото е на мястото си.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# книга остана на мястото си:',
        other: '# книги останаха на мястото си:',
      }),
    scriptTitle: 'Експортиране на скрипт за разчистване',
    scriptIntro: (count, size) =>
      `Shell скрипт за ${copies(count)} (${bytes(size)}), който сами преглеждате и изпълнявате там, където е библиотеката – Comic Commander никога не го изпълнява. Преди всяка стъпка скриптът проверява файловете отново.`,
    scriptAction: 'Какво прави скриптът',
    scriptMove: 'Премества копията в папка',
    scriptDelete: 'Изтрива копията окончателно',
    scriptTarget: 'Папка за копията',
    scriptTargetHint:
      'Празна или вече използвана за това; пътят е този, който важи там, където се изпълнява скриптът.',
    scriptReplace: 'Замяна на началото на пътищата',
    scriptReplaceHint:
      'Ако библиотеката се нарича другояче там, където се изпълнява скриптът: в контейнера /comics, на хоста /mnt/user/Comics.',
    scriptFrom: 'Начало тук',
    scriptTo: 'Начало там',
    scriptPreview: 'Първи стъпки',
    scriptPreviewing: 'Създаване на прегледа…',
    scriptMaking: 'Създаване на скрипта…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# път започва различно и остава непроменен.',
        other: '# пътя започват различно и остават непроменени.',
      }),
    scriptLeftOut: (count) =>
      `Пропуснато: ${copies(count)}. Имена с управляващи знаци не могат да се запишат в скрипт.`,
    scriptSave: 'Запазване…',
    scriptDownload: 'Изтегляне',
    scriptStore: 'Запазване на сървъра',
    scriptCopy: 'Копиране',
    scriptSaved: (name) => `Запазено: ${name}. Изпълнение: sh <файл>`,
    scriptStored: (path) =>
      `Запазено: ${path} – това е пътят в контейнера; на хоста потърсете файла в папката, свързана с /config. Изпълнение там: sh <файл>`,
    scriptCopied: 'Копирано.',
    scriptNotCopied: 'Копирането не успя – използвайте файла.',
  },
};

export default texts;
