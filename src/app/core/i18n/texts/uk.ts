import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('uk');

const books = (count: number) =>
  pick(count, { one: '# книга', few: '# книги', many: '# книг', other: '# книги' });
/** «замінити 1 книгу». */
const booksAcc = (count: number) =>
  pick(count, { one: '# книгу', few: '# книги', many: '# книг', other: '# книги' });
/** «для 3 книг». */
const booksGen = (count: number) =>
  pick(count, { one: '# книги', few: '# книг', many: '# книг', other: '# книги' });
const folders = (count: number) =>
  pick(count, { one: '# папка', few: '# папки', many: '# папок', other: '# папки' });
const foldersAcc = (count: number) =>
  pick(count, { one: '# папку', few: '# папки', many: '# папок', other: '# папки' });
const pages = (count: number) =>
  pick(count, {
    one: '# сторінка',
    few: '# сторінки',
    many: '# сторінок',
    other: '# сторінки',
  });
const pagesGen = (count: number) =>
  pick(count, { one: '# сторінки', few: '# сторінок', many: '# сторінок', other: '# сторінки' });
const groups = (count: number) =>
  pick(count, { one: '# група', few: '# групи', many: '# груп', other: '# групи' });
const groupsAcc = (count: number) =>
  pick(count, { one: '# групу', few: '# групи', many: '# груп', other: '# групи' });
/** «з 3 груп». */
const groupsGen = (count: number) =>
  pick(count, { one: '# групи', few: '# груп', many: '# груп', other: '# групи' });
const copies = (count: number) =>
  pick(count, { one: '# копія', few: '# копії', many: '# копій', other: '# копії' });
const copiesAcc = (count: number) =>
  pick(count, { one: '# копію', few: '# копії', many: '# копій', other: '# копії' });
const newCopies = (count: number) =>
  pick(count, {
    one: '# нову копію',
    few: '# нові копії',
    many: '# нових копій',
    other: '# нової копії',
  });

const ago = (ms: number, now: number) => {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'щойно';
  if (minutes < 60) return `${minutes} хв тому`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} год тому` : dateTime(ms);
};

const reveal = () => {
  switch (fileManager()) {
    case 'finder':
      return 'Показати у Finder';
    case 'explorer':
      return 'Показати у Провіднику';
    default:
      return 'Показати у файловому менеджері';
  }
};

const TO = { trash: 'до кошика', move: 'до папки дублікатів' };
const AT = { start: 'на початку', middle: 'посередині', end: 'у кінці' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Категорія ${i + 1}`]),
    ),
    'app.palette': 'Палітра команд…',
    'app.manageCategories': 'Керувати категоріями…',
    'app.importConfig': 'Імпортувати стару конфігурацію…',
    'app.generateThumbs': 'Створити мініатюри…',
    'app.findDuplicates': 'Знайти дублікати…',
    'app.showDuplicates': 'Показати дублікати',
    'app.importBooks': 'Імпортувати нові комікси…',
    'app.groupBooks': 'Згрупувати окремі комікси…',
    'app.regroupBooks': 'Перегрупувати комікси…',
    'app.removeEmptyFolders': 'Видалити порожні папки…',
    'app.settings': 'Налаштування…',
    'app.defaultApp': 'Зробити типовою програмою для коміксів…',
    'app.about': 'Про Comic Commander',
    'app.quit': 'Вийти',
    'app.rescan': 'Пересканувати категорію',
    'app.focusMenu': 'Рядок меню',
    'view.focusFilter': 'Фільтр',
    'view.mode.flat': 'Вигляд: усі книги',
    'view.mode.series': 'Вигляд: серії',
    'view.mode.folders': 'Вигляд: папки',
    'view.look.grid': 'Відображення: сітка',
    'view.look.shelf': 'Відображення: полиця',
    'view.look.toggle': 'Перемкнути: сітка / полиця',
    'view.sizeUp': 'Збільшити обкладинки',
    'view.sizeDown': 'Зменшити обкладинки',
    'view.sort.path': 'Сортування: папка й назва',
    'view.sort.name': 'Сортування: назва файлу',
    'view.sort.series': 'Сортування: серія й номер',
    'view.sort.date': 'Сортування: спочатку нові',
    'view.sort.size': 'Сортування: спочатку великі',
    'view.toTop': 'На початок',
    'view.toBottom': 'У кінець',
    'grid.left': 'Курсор ліворуч',
    'grid.right': 'Курсор праворуч',
    'grid.up': 'Курсор угору',
    'grid.down': 'Курсор униз',
    'grid.pageUp': 'На екран угору',
    'grid.pageDown': 'На екран униз',
    'grid.home': 'Перша книга',
    'grid.end': 'Остання книга',
    'grid.read': 'Читати',
    'grid.menu': 'Дії з книгою…',
    'grid.escape': 'Скинути фільтр',
    'grid.levelUp': 'На рівень вище',
    'book.openExternal': 'Відкрити в типовій програмі',
    'book.download': 'Завантажити',
    'book.reveal': reveal(),
    'book.filterSeries': 'Показати лише цю серію',
    'book.openFolder': 'Відкрити папку',
    'book.copyPath': 'Скопіювати шлях',
    'reader.next': 'Наступна сторінка',
    'reader.prev': 'Попередня сторінка',
    'reader.right': 'Сторінка праворуч',
    'reader.left': 'Сторінка ліворуч',
    'reader.first': 'Перша сторінка',
    'reader.last': 'Остання сторінка',
    'reader.rightEnd': 'Крайня сторінка праворуч',
    'reader.leftEnd': 'Крайня сторінка ліворуч',
    'reader.toggleMode': 'По одній сторінці / стрічкою',
    'reader.zoom.width': 'За шириною',
    'reader.zoom.height': 'За висотою',
    'reader.zoom.page': 'Уся сторінка',
    'reader.zoom.full': 'Фактичний розмір',
    'reader.zoom.next': 'Наступний режим масштабу',
    'reader.zoom.prev': 'Попередній режим масштабу',
    'reader.zoomIn': 'Збільшити',
    'reader.zoomOut': 'Зменшити',
    'reader.toggleZoomSlider': 'Показувати повзунок масштабу',
    'reader.rotateLeft': 'Повернути ліворуч',
    'reader.rotateRight': 'Повернути праворуч',
    'reader.toggleToolbar': 'Закріпити панель інструментів',
    'reader.toggleRtl': 'Справа наліво (манґа)',
    'reader.fullscreen': 'На весь екран',
    'reader.nextBook': 'Наступна книга',
    'reader.prevBook': 'Попередня книга',
    'reader.close': 'Назад до обкладинок',
  },

  errors: {
    not_found: 'Папки не існує.',
    permission_denied: 'Доступ заборонено.',
    not_a_directory: 'Це не папка.',
    invalid_path: 'Введіть абсолютний шлях (або шлях, що починається з ~).',
    no_home_directory: 'Не вдалося визначити вашу домашню папку.',
    io: 'Не вдалося прочитати папку.',
    invalid_categories: 'Не вдалося зберегти категорії — перевірте введені дані.',
    invalid_legacy_config: 'Цей файл не є конфігурацією старого Comic Commander.',
    unknown_category: 'Цієї категорії більше немає.',
    archive_error: 'Книгу пошкоджено, або її формат неможливо прочитати.',
    archive_too_large: 'Книга завелика, щоб відкрити її безпечно.',
    archive_encrypted: 'Книгу зашифровано.',
    unsupported_format: 'Цей формат книг поки не підтримується.',
    unsupported_image: 'Неможливо прочитати зображення.',
    no_image: 'У книзі немає зображень.',
    timeout: 'Читання книги тривало надто довго.',
    busy: 'Зараз виконується забагато завдань — спробуйте ще раз.',
    unknown_book: 'Цієї книги більше немає у списку — перескануйте категорію.',
    program_not_found: 'Не вдалося запустити файловий менеджер.',
    job_running: 'Це завдання вже виконується.',
    invalid_menu: 'Не вдалося побудувати меню.',
    outside_library: 'Папка має бути в бібліотеці сервера.',
    invalid_settings: 'Цей файл не містить експортованих налаштувань Comic Commander.',
    duplicate_changed:
      'Файл змінився після пошуку або все ж не є точною копією — він залишився на місці.',
    trash_failed: 'Не вдалося перемістити файл до кошика.',
    already_exists: 'У папці дублікатів уже є файл із такою назвою.',
    other_drive:
      'Папка дублікатів розташована на іншому диску, а файли лише переміщуються й ніколи не копіюються.',
    read_only: 'Бібліотека доступна лише для читання: нічого не можна перемістити.',
    move_failed: 'Не вдалося перемістити файл.',
    invalid_move_dir:
      'Ця папка не підходить для дублікатів. Виберіть порожню папку (або ту, яку вже використовували), яка не є категорією та не містить категорій.',
    invalid_import_dir:
      'Папку імпорту на сервері не можна використати: вона має існувати, бути доступною для запису й не містити категорій.',
    plan_expired: 'Цей план застарів — перевірте ще раз.',
    old_set_aside:
      'Стара книга лежить у папці дублікатів: нова не змогла зайняти її місце, а повернути стару не вдалося.',
    moved_partly:
      'Вдалося перемістити лише частину папки, решта лежить на старому місці. Перевірте обидві папки.',
    exports_full: 'Папка для скриптів на сервері заповнена — видаліть із неї старі.',
    export_too_large: 'Скрипт буде завеликим. Спочатку приберіть частину копій.',
    invalid_export: 'Введіть абсолютні шляхи, наприклад /mnt/user/Comics.',
    backend_unavailable: 'Серверна частина не відповідає.',
    unknown: 'Щось пішло не так.',
  },

  settings: {
    title: 'Налаштування',
    search: 'Пошук у налаштуваннях',
    searchPlaceholder: 'Пошук…',
    sectionsLabel: 'Розділи',
    sections: {
      general: 'Загальні',
      grid: 'Обкладинки',
      reader: 'Читання',
      thumbs: 'Мініатюри',
      storage: 'Кеш',
      file: 'Експорт та імпорт',
    },
    results: (count) =>
      pick(count, {
        one: 'Знайдено # налаштування',
        few: 'Знайдено # налаштування',
        many: 'Знайдено # налаштувань',
        other: 'Знайдено # налаштування',
      }),
    noResults: 'Відповідних налаштувань немає.',
    labels: {
      'general.language': 'Мова',
      'appearance.theme': 'Колірна схема',
      'grid.titles': 'Показувати назву файлу під кожною обкладинкою',
      'grid.look': 'Відображення нової категорії',
      'grid.size': 'Розмір обкладинок у новій категорії',
      'reader.mode': 'Сторінки',
      'reader.zoom': 'Масштаб',
      'reader.rtl': 'Читати справа наліво (манґа)',
      'reader.preload': 'Завантажувати сторінок наперед',
      'reader.zoomSlider': 'Показувати повзунок масштабу',
      'reader.toolbarPinned': 'Закріпити панель інструментів',
      'thumbs.auto': 'Створювати відсутні обкладинки після кожного сканування',
      'thumbs.threads': 'Потоки для створення мініатюр',
      'covers.readSidecars': 'Використовувати мініатюри поруч із книгами',
      'covers.writeSidecars': 'Зберігати нові обкладинки поруч із книгами',
      'covers.cacheLimitMb': 'Кеш обкладинок, щонайбільше (МБ)',
      'reader.cacheLimitMb': 'Розпаковані сторінки, щонайбільше (МБ)',
    },
    hints: {
      'general.language': 'Змінюється одразу, без перезапуску.',
      'appearance.theme':
        '«Темна» — схема старого Comic Commander; «Папір» і «Туш» створено для коміксів.',
      'grid.titles': '',
      'grid.look': 'Категорії, які ви вже відкривали, зберігають своє відображення.',
      'grid.size': 'Категорії, які ви вже відкривали, зберігають свій розмір.',
      'reader.mode': 'По одній сторінці або всі сторінки одна під одною.',
      'reader.zoom':
        'Як сторінка вписується у вікно. Масштаб, вибраний під час читання, запам’ятовується.',
      'reader.rtl':
        'Книги, для яких це вказано в ComicInfo, у будь-якому разі читаються справа наліво.',
      'reader.preload':
        'Що більше сторінок, то швидше вони гортаються і то більше потрібно пам’яті.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Працює непомітно у фоні. Якщо вимкнути, це збереже заряд батареї й не розбудить NAS.',
      'thumbs.threads':
        '0 — кількість добирається під цей комп’ютер (щонайбільше 4). За більшого значення одночасно створюється стільки ж обкладинок: потрібно більше пам’яті, а на одному жорсткому диску це може бути повільніше.',
      'covers.readSidecars':
        'Файли на кшталт «Том 1.jpg» або «Том 1_xl.jpg», які залишив там старий Comic Commander.',
      'covers.writeSidecars':
        'Типово вимкнено: Comic Commander нічого не записує у ваші папки з коміксами. Якщо ввімкнути, кожна нова обкладинка зберігається і поруч зі своєю книгою («Том 1.cbz.jpg»); наявні файли ніколи не замінюються.',
      'covers.cacheLimitMb': 'Коли кеш заповнено, першими видаляються найстаріші обкладинки.',
      'reader.cacheLimitMb':
        'Сторінки книг 7z і суцільних архівів RAR розпаковуються для читання один раз.',
    },
    options: {
      'general.language': { system: 'Як у системі' },
      'appearance.theme': {
        dark: 'Темна',
        light: 'Світла',
        system: 'Як у системі',
        paper: 'Папір',
        ink: 'Туш',
      },
      'grid.look': { grid: 'Сітка', shelf: 'Полиця' },
      'grid.size': {
        category: 'Типовий для категорії',
        smallest: 'Найменший',
        largest: 'Найбільший',
      },
      'reader.mode': { single: 'По одній', continuous: 'Стрічкою' },
      'reader.zoom': {
        width: 'За шириною',
        height: 'За висотою',
        page: 'Уся сторінка',
        full: 'Фактичний розмір',
        custom: 'Власний масштаб',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'змінено',
    resetSection: 'Скинути цей розділ',
    resetAll: 'Скинути всі налаштування',
    resetAllQuestion: 'Повернути всім налаштуванням типові значення?',
    reset: 'Скинути',
    cancel: 'Скасувати',
    close: 'Закрити',
    usageTitle: 'Зайнято',
    usageLoading: 'Підрахунок…',
    coverUsage: (files, size) =>
      `Обкладинки: ${pick(files, {
        one: '# файл',
        few: '# файли',
        many: '# файлів',
        other: '# файлу',
      })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Розпаковані сторінки: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Очистити кеш обкладинок',
    clearPages: 'Видалити розпаковані сторінки',
    cleared: 'Кеш очищено.',
    clearFailed: 'Не вдалося очистити кеш.',
    clearWhileJob: 'Не зараз — створюються мініатюри.',
    defaultAppTitle: 'Типова програма для коміксів',
    defaultAppIntroDirect:
      'Відкривати файли коміксів (.cbz, .cbr, .cb7, .cbt) подвійним клацанням одразу в Comic Commander.',
    defaultAppIntroWindows:
      'Зареєструвати Comic Commander для файлів коміксів (.cbz, .cbr, .cb7, .cbt). Якщо формат у Windows уже пов’язано з іншою програмою, для підтвердження відкриються параметри Windows.',
    defaultAppUnavailable:
      'Зробити програму типовою можна лише у встановленій версії (не в локальній збірці для розробки).',
    defaultAppFormatsLabel: 'Формати коміксів',
    defaultAppLoading: 'Перевірка поточної типової програми…',
    defaultAppLoadFailed: 'Не вдалося перевірити поточну типову програму.',
    defaultAppIsDefault: 'Типова програма',
    defaultAppOther: (app) => `Зараз: ${app}`,
    defaultAppNotDefault: 'Не вказано',
    defaultAppUnknown: 'Невідомо',
    defaultAppAllSet: 'Comic Commander — типова програма для всіх форматів коміксів.',
    defaultAppApplyAll: 'Застосувати до всіх форматів коміксів',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Застосувати до # вибраного формату',
        few: 'Застосувати до # вибраних форматів',
        many: 'Застосувати до # вибраних форматів',
        other: 'Застосувати до # вибраного формату',
      }),
    defaultAppOpenSettings: 'Змінити в параметрах Windows…',
    defaultAppSelectAll: 'Вибрати всі',
    defaultAppRefresh: 'Перевірити ще раз',
    defaultAppApplied: 'Тепер Comic Commander — типова програма для вибраних форматів коміксів.',
    defaultAppOpenedSettings:
      'Зареєстровано. Підтвердьте формати коміксів у параметрах Windows — стан оновиться, коли ви повернетеся.',
    defaultAppCancelled: 'Скасовано — типову програму не змінено.',
    defaultAppPartial: (failed) => `Деякі формати не вдалося змінити (${failed}).`,
    defaultAppFailed: (reason) => `Не вдалося змінити типову програму: ${reason}`,
    fileIntro:
      'Усі налаштування одним файлом — на згадку або для іншого комп’ютера. Категорії та позиції читання до нього не входять.',
    fileIntroWeb:
      'Усі налаштування одним файлом. У браузері мова, кольори й параметри читання стосуються цього пристрою, а обмеження кешу — сервера.',
    export: 'Експортувати…',
    import: 'Імпортувати…',
    exported: (name) => `Збережено як ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Імпортовано # налаштування.',
        few: 'Імпортовано # налаштування.',
        many: 'Імпортовано # налаштувань.',
        other: 'Імпортовано # налаштування.',
      }),
    importReplaces: 'Під час імпорту поточні налаштування замінюються.',
    chooseFile: 'Файл налаштувань',
    warning: {
      broken: (file) =>
        `Файл налаштувань було пошкоджено, його збережено окремо${file ? ` (${file})` : ''}. Використовуються типові значення.`,
      unreadable: 'Не вдалося прочитати налаштування. Зміни не зберігаються.',
      newer_version: 'Налаштування записано новішою версією. Зміни не зберігаються.',
      invalid_value: (key) => `Неприпустиме значення пропущено (${key}).`,
      unknown_dropped: 'Невідоме налаштування пропущено.',
      not_imported:
        '«Зберігати нові обкладинки поруч із книгами» ніколи не береться з файлу — увімкніть це налаштування тут, якщо воно вам потрібне.',
      other: 'Виникла проблема з налаштуваннями.',
    },
    saveFailed: (reason) => `Не вдалося зберегти налаштування: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Категорія',
    noCategory: 'Немає категорії',
    manage: 'Керувати категоріями…',
    importOld: 'Імпортувати стару конфігурацію…',
    rescan: 'Пересканувати',
    cancel: 'Скасувати',
    listLabel: 'Комікси',
    books,
    updated: (ms, now) => `оновлено ${ago(ms, now)}`,
    refreshing: 'оновлення…',
    stopInfo: 'Зупинити читання ComicInfo (продовжиться під час наступного сканування)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Із книг зчитуються серія, номер і автори (ComicInfo.xml) — ' +
      (left === null ? 'скільки часу залишилося, поки невідомо' : `залишилося ${left}`),
    scanning: (count, dirs) =>
      `Сканування… ${books(count)} у ${pick(dirs, {
        one: '# папці',
        few: '# папках',
        many: '# папках',
        other: '# папки',
      })}`,
    cancelled: (count) => `Сканування скасовано — поки знайдено ${booksAcc(count)}`,
    unreachable: (ms) => `Папка недоступна — показано стан на ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# папку-посилання пропущено',
        few: '# папки-посилання пропущено',
        many: '# папок-посилань пропущено',
        other: '# папки-посилання пропущено',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# папка не читається',
        few: '# папки не читаються',
        many: '# папок не читаються',
        other: '# папки не читається',
      }),
    truncated: 'Забагато книг — у списку лише перші 500 000.',
    noBooks: (exts) => `У цій папці немає книг ${exts.join(' ')}.`,
    firstStartTitle: 'Категорій поки немає',
    firstStartText:
      'Категорія — це папка з коміксами; вона сканується разом з усіма вкладеними папками. Можна додати кілька категорій.',
    createCategory: 'Створити категорію…',
    useComics: (dir) => `Використати ${dir}`,
    editCategory: 'Змінити категорію…',
    configBroken: 'Файл категорій було пошкоджено, його збережено окремо.',
    serverRestarted: 'Сервер було перезапущено — обкладинки та сторінки тут застаріли.',
    reload: 'Оновити',
    settingsProblem: 'Виникла проблема з налаштуваннями.',
    openSettings: 'Відкрити налаштування…',
  },

  grid: {
    gridLabel: 'Комікси',
    filter: 'Фільтр',
    filterPlaceholder: 'Фільтр  (+є  -немає  "фраза")',
    filterHint:
      'Слова: принаймні одне з них. +слово має бути, -слова бути не повинно. "кілька слів" (або \'…\'): саме в такому порядку поспіль.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Скинути фільтр',
    thumbSize: 'Розмір обкладинок',
    sort: 'Сортування',
    sortModes: {
      path: 'Папка й назва',
      name: 'Назва файлу',
      series: 'Серія й номер',
      date: 'Спочатку нові',
      size: 'Спочатку великі',
    },
    views: { flat: 'Усі книги', series: 'Серії', folders: 'Папки' },
    viewLabel: 'Вигляд',
    looks: { grid: 'Сітка', shelf: 'Полиця' },
    lookLabel: 'Відображення',
    topOf: { flat: '', series: 'Усі серії', folders: 'Усі папки' },
    levelNav: 'Рівень',
    groupLabel: (kind, name, count, total, read) => {
      const volumes =
        kind === 'series'
          ? count === total
            ? pick(total, { one: '# том', few: '# томи', many: '# томів', other: '# тому' })
            : pick(total, { one: '# тому', few: '# томів', many: '# томів', other: '# тому' })
          : count === total
            ? books(total)
            : booksGen(total);
      return `${kind === 'series' ? 'Серія' : 'Папка'} ${name}, ${
        count === total ? volumes : `${n(count)} з ${volumes}`
      }${read ? `, прочитано: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Дії: ${name}`,
    openGroup: 'Відкрити',
    readGroup: 'Читати першу непрочитану',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'назва', folder: 'папка' },
    toTop: 'На початок',
    toBottom: 'У кінець',
    noMatch: 'Жодна книга не відповідає фільтру.',
    focused: (name, pos, count) => `${name}, ${n(pos)} з ${n(count)}`,
    bookMenu: (name) => `Дії: ${name}`,
    read: 'Читати',
    openExternal: 'Відкрити в типовій програмі',
    download: 'Завантажити',
    reveal: reveal(),
    filterSeries: 'Показати лише цю серію',
    openFolder: 'Відкрити папку',
    copyPath: 'Скопіювати шлях',
    copied: 'Шлях скопійовано.',
    notCopied: 'Не вдалося скопіювати шлях — браузер дозволяє це лише через HTTPS.',
  },

  reader: {
    back: 'Назад до обкладинок',
    backKey: 'Esc',
    page: (no, count) => `Сторінка ${no} з ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Перейти до сторінки',
    loading: 'Книга відкривається…',
    unpacking: 'Розпакування…',
    modeSingle: 'По одній сторінці (S)',
    modeContinuous: 'Стрічкою (S)',
    zoom: 'Масштаб',
    zoomMode: 'Режим масштабу',
    fitWidth: 'За шириною',
    fitHeight: 'За висотою',
    fitPage: 'Уся сторінка',
    fullSize: 'Фактичний розмір',
    fullSizeIcon: '1:1',
    custom: 'Власний масштаб',
    zoomSlider: 'Показувати повзунок масштабу',
    percent: (p) => `${p}%`,
    rotateLeft: 'Повернути ліворуч',
    rotateRight: 'Повернути праворуч',
    toolbarPinned: 'Закріпити панель інструментів',
    zoomIs: (label) => `Масштаб: ${label}`,
    rotated: (deg) => `Повернуто на ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Справа наліво (M)',
    mangaFromInfo: 'Справа наліво — так указано в книзі (ComicInfo) (M)',
    fullscreen: 'На весь екран (F11)',
    nextBook: 'Наступна книга (])',
    prevBook: 'Попередня книга ([)',
    pageFailed: 'Неможливо показати цю сторінку.',
    retry: 'Повторити',
    bookFailed: 'Неможливо прочитати цю книгу.',
    openExternal: 'Відкрити в типовій програмі',
    download: 'Завантажити',
    readerLabel: (name) => `Читання: ${name}`,
    firstOfList: 'Це перша книга у списку.',
    lastOfList: 'Це остання книга у списку.',
  },

  menus: {
    menuBar: 'Меню',
    file: 'Файл',
    view: 'Вигляд',
    category: 'Категорія',
    read: 'Читання',
    help: 'Довідка',
    order: 'Сортування',
    zoom: 'Масштаб',
    paletteTitle: 'Палітра команд',
    palettePlaceholder: 'Введіть команду…',
    paletteEmpty: 'Відповідних команд немає.',
    aboutTitle: 'Про Comic Commander',
    aboutText:
      'Браузер коміксів для CBZ, CBR, CB7, CBT і PDF: обкладинки сіткою та вбудований режим читання.',
    version: 'Версія',
    platform: 'Платформа',
    license: 'Ліцензія',
    licenseText: 'MIT',
    components: 'Компоненти',
    componentsText:
      'Компоненти з відкритим кодом та їхні ліцензії: THIRD-PARTY-NOTICES.txt (постачається з програмою)',
    source: 'Вихідний код',
    close: 'Закрити',
  },

  categories: {
    manageTitle: 'Керування категоріями',
    listLabel: 'Категорії',
    untitled: '(нова категорія)',
    add: 'Додати',
    remove: 'Видалити',
    moveUp: 'Вище',
    moveDown: 'Нижче',
    importOld: 'Імпортувати стару конфігурацію…',
    title: 'Назва',
    titlePlaceholder: 'Якщо порожньо — назва папки',
    folder: 'Папка',
    folderPlaceholder: '/шлях/до/коміксів або ~/Comics',
    folderPlaceholderWeb: 'Папка на сервері, наприклад /comics',
    choose: 'Вибрати…',
    extensions: 'Типи файлів',
    icon: 'Значок',
    sizes: 'Розміри мініатюр',
    width: 'Ширина',
    height: 'Висота',
    suffix: 'Суфікс файлів',
    suffixHint:
      'Суфікс старих файлів мініатюр поруч із книгами, наприклад «_xl» для «Том 1_xl.jpg».',
    defaultSize: 'Типовий',
    addSize: 'Додати розмір',
    removeSize: 'Видалити розмір',
    initialFilter: 'Початковий фільтр',
    initialFilterHint: 'Застосовується, коли категорію відкривають уперше.',
    empty:
      'Категорій поки немає. Додайте нову або імпортуйте конфігурацію старого Comic Commander.',
    save: 'Зберегти',
    cancel: 'Скасувати',
    discardQuestion: 'Закрити без збереження змін?',
    discard: 'Не зберігати',
    keepEditing: 'Редагувати далі',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Виберіть папку.';
        case 'no_extension':
          return 'Виберіть принаймні один тип файлів.';
        case 'no_size':
          return 'Потрібен принаймні один розмір мініатюр.';
        case 'too_many_sizes':
          return 'Щонайбільше п’ять розмірів мініатюр.';
        case 'size_out_of_range':
          return 'Розміри мають бути цілими числами від 32 до 2000 px.';
        case 'bad_suffix':
          return 'Суфікс не може містити / \\ : і бути довшим за 20 символів.';
      }
    },
    importTitle: 'Імпорт старої конфігурації',
    importIntro: (file) => `Категорії, знайдені у ${file}:`,
    importNone: 'У файлі немає придатних категорій.',
    importColTitle: 'Назва',
    importColFolder: 'Папка',
    importColTypes: 'Типи файлів',
    importColSizes: 'Розміри',
    importColNotes: 'Примітки',
    importSkipped: 'Не імпортовано:',
    importAdd: 'Додати вибрані',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Папку не знайдено (усе одно імпортовано).';
        case 'unsupported_extension':
          return `Тип файлів ${note.detail ?? ''} не підтримується.`;
        case 'duplicate':
          return 'Уже існує.';
        case 'invalid_dims':
          return `Розмір ${note.detail ?? ''} поза межами 32–2000 px.`;
        case 'invalid_dir':
          return 'Шлях до папки не абсолютний.';
        case 'no_extension':
          return 'Немає підтримуваних типів файлів.';
        case 'too_many':
          return 'Досягнуто межі в 50 категорій.';
      }
    },
  },

  folders: {
    label: 'Папки на сервері',
    roots: 'Бібліотека',
    listLabel: (path) => `Папки в ${path}`,
    up: 'На папку вище',
    open: 'Відкрити',
    use: 'Вибрати цю папку',
    close: 'Закрити',
    loading: 'Завантаження…',
    empty: 'Тут немає папок.',
    truncated: 'Показано лише перші 2000 папок.',
  },

  jobs: {
    thumbsTitle: 'Створення мініатюр',
    thumbsIntro:
      'Створює відсутні обкладинки всіх розмірів, щоб сітка прокручувалася без затримок. Програмою можна користуватися й далі, а це вікно — закрити.',
    scope: 'Категорії',
    allCategories: 'Усі категорії',
    start: 'Почати',
    pause: 'Призупинити',
    resume: 'Продовжити',
    cancel: 'Скасувати',
    close: 'Закрити',
    again: 'Запустити ще раз',
    counting: (found, existing) => `Підрахунок… бракує: ${n(found)}, уже є: ${n(existing)}`,
    progressLabel: 'Перебіг виконання',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Створено',
    skipped: 'Без зображення',
    errors: 'Помилки',
    elapsed: 'Минуло',
    remaining: 'Залишилося',
    current: 'Зараз',
    paused: 'Призупинено',
    doneMessage: (count) =>
      pick(count, {
        one: 'Створено # мініатюру.',
        few: 'Створено # мініатюри.',
        many: 'Створено # мініатюр.',
        other: 'Створено # мініатюри.',
      }),
    cancelledMessage: (count) =>
      `Скасовано — ${pick(count, {
        one: 'створено # мініатюру',
        few: 'створено # мініатюри',
        many: 'створено # мініатюр',
        other: 'створено # мініатюри',
      })}.`,
    nothingToDo: 'Усі обкладинки вже є.',
    errorListTitle: (count) => `Книги з помилками (${n(count)})`,
    toolbar: (percent) => `Мініатюри ${percent}%`,
    toolbarCounting: 'Мініатюри: підрахунок…',
    menuItem: 'Створити мініатюри…',
  },

  filing: {
    title: {
      imports: 'Імпорт нових коміксів',
      loose: 'Групування окремих коміксів',
      empty: 'Видалення порожніх папок',
      regroup: 'Перегрупування коміксів',
    },
    intro: {
      imports: 'Переглядає книги в папці імпорту й пропонує місце для кожної.',
      loose:
        'Шукає книги, які лежать поруч із папками бібліотеки або по одному тому в окремій папці («Ґодзілла 01», «Ґодзілла 02»), і пропонує для них спільну папку.',
      empty: 'Шукає папки, у яких немає жодного файлу.',
      regroup:
        'Змінює структуру папок серій. Папки переміщуються цілком, з усім вмістом; їхні назви зберігаються.',
    },
    nothingChanges: 'Без вашого підтвердження нічого не зміниться.',
    importFolder: (dir) => `Папка імпорту: ${dir}`,
    look: 'Перевірити',
    lookAgain: 'Перевірити ще раз',
    lookCancelled: 'Скасовано — нічого не змінено.',
    keptPlan:
      'Цей план складено до завантаження сторінки. Перевірте ще раз, щоб урахувати новіші книги.',
    step: {
      listing: 'Складання списку книг…',
      reading: 'Читання нових книг…',
      comparing: 'Порівняння з бібліотекою…',
      planning: 'Вибір папок…',
      folders: 'Пошук порожніх папок…',
      filing: 'Переміщення…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} з ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Перебіг виконання',
    paused: 'Призупинено',
    pause: 'Призупинити',
    resume: 'Продовжити',
    cancel: 'Скасувати',
    close: 'Закрити',
    nothing: {
      imports: 'У папці імпорту немає книг.',
      loose: 'Усі книги лежать у папках бібліотеки.',
      empty: 'Порожніх папок немає.',
      regroup: 'Усі папки серій уже розташовано в цій структурі.',
    },
    layoutLabel: 'Нові папки',
    layout: {
      auto: 'Як у бібліотеці',
      letters2: 'а/аб/Серія',
      letters1: 'а/Серія',
      series: 'Серія',
      flat: 'Без папок',
    },
    proposed: (shape) =>
      `У бібліотеці немає папок, за якими можна визначити структуру. Пропонується: ${shape} — вище можна вибрати іншу.`,
    order: (branches) => `Розпізнана структура: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Нові копії книг, які вже є',
    discard: {
      delete: 'Видалити назавжди',
      move: 'Перемістити до папки дублікатів',
    },
    why: {
      new: 'Нові',
      copy: 'Уже є в бібліотеці',
      better: 'Кращі, ніж у бібліотеці',
      askCopy: 'Можливо, вже є в бібліотеці',
      askBranch: 'Куди їх помістити?',
      taken: 'Там уже є інший файл із такою назвою',
      noSeries: 'У назві не вказано серію',
      unreadable: 'Неможливо прочитати',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Вони займуть місце старих книг, а ті перемістяться до папки дублікатів.',
      askCopy: 'З ними нічого не станеться, доки ви не зробите вибір.',
      askBranch: 'З ними нічого не станеться, доки ви не зробите вибір.',
      taken: 'Вони залишаться на місці.',
      noSeries: 'Покладіть їх у папку з назвою серії та перевірте ще раз.',
      unreadable: 'Вони залишаться на місці.',
    },
    needsDuplicates:
      'Замінити книгу може лише сервер із папкою дублікатів (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Для всіх',
    pages,
    sameAs: (path) => `те саме, що ${path}`,
    maybeSameAs: (path) => `схоже на ${path}`,
    whatWith: (name) => `Що зробити з ${name}`,
    stay: 'Залишити на місці',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (нова папка)' : ''}`,
    discardIt: { delete: 'Видалити', move: 'До дублікатів' },
    replaceIt: 'Замінити стару',
    showMore: (count) => `Показати ще ${n(count)}`,
    more: (count) => `Ще ${n(count)} — під час наступної перевірки.`,
    unseen: (count) =>
      `Немає обкладинок для ${booksGen(count)} у бібліотеці: їхні копії можна розпізнати лише за назвою. Допоможе команда «Створити мініатюри».`,
    mountPoints:
      'Папка диска, який зараз не під’єднано, теж має порожній вигляд: перевірте, чи немає такої у списку.',
    folderCount: (count) => `Порожні папки разом із вкладеними: ${n(count)}`,
    emptyToo: 'Порожні папки теж видаляються.',
    intoSeries: 'До папки своєї серії',
    merges: 'Папки однієї серії',
    mergesHint:
      'Їхні книги потраплять до однієї папки; книга, ім’я файлу якої там уже зайняте, залишиться на місці.',
    nearly: 'Можливо, та сама серія',
    seriesHint:
      'Виберіть книги однієї серії та введіть її назву: вони потраплять до папки серії – наявної або нової.',
    seriesName: 'Назва серії',
    giveSeries: 'Призначити',
    clearSeries: 'Скасувати призначення',
    filterBooks: 'Фільтр книг',
    lastBooks: (count, when) => `Останнє переміщення: ${books(count)}, ${when}.`,
    undoingBooks: 'Книги повернуться туди, звідки їх було переміщено востаннє.',
    regroupHint: (command: string) =>
      `Книги однієї серії тут не збираються разом. Для цього є команда «${command}».`,
    areaLabel: 'Частина бібліотеки',
    wholeCategory: 'Уся категорія',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Нова структура',
    chooseShape: 'Виберіть',
    askShape:
      'Виберіть нову структуру: спочатку з’явиться список папок, і лише потім щось буде переміщено.',
    lastRun: (count, area, shape, when) =>
      `Останнє переміщення: ${folders(count)}${area ? ` з ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Повернути назад…',
    undoing: 'Папки повернуться туди, звідки їх було переміщено востаннє.',
    notBack: 'Не повертати',
    nothingBack: 'З останнього переміщення нічого не можна повернути.',
    filterFolders: 'Фільтр папок',
    allFolders: 'Усі',
    moveFolder: (from, to) => `Перемістити ${from} до ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} — місце вже зайнято, папка залишиться`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Папок не вибрано.' : `Перемістити ${foldersAcc(count)} (${books(bookCount)})`,
    regroupStays: 'Залишиться як є',
    there: (count) =>
      pick(count, {
        one: '# папка вже на своєму місці',
        few: '# папки вже на своїх місцях',
        many: '# папок уже на своїх місцях',
        other: '# папки вже на своїх місцях',
      }),
    loose: (count) =>
      pick(count, {
        one: '# окрема книга',
        few: '# окремі книги',
        many: '# окремих книг',
        other: '# окремої книги',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# інша папка',
        few: '# інші папки',
        many: '# інших папок',
        other: '# іншої папки',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Переміщено # папку серії.',
        few: 'Переміщено # папки серій.',
        many: 'Переміщено # папок серій.',
        other: 'Переміщено # папки серій.',
      }),
    emptyGone: (count) => `Видалено порожніх папок: ${n(count)}.`,
    skippedFolders: (count) => `Залишилося на місці: ${folders(count)}`,
    unknownFolder: 'Папка',
    folderBecause: {
      already_exists: 'Там уже є щось із такою назвою.',
      not_found: 'Цієї папки більше немає.',
      plan_expired: 'Папка змінилася після перевірки.',
      other_drive:
        'Вона потрапила б на інший диск, а папки лише переміщуються й ніколи не копіюються.',
      move_failed: 'Не вдалося перемістити папку.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `Розподілити: ${booksAcc(file)}${
              newFolders
                ? ` (${pick(newFolders, {
                    one: '# нова папка',
                    few: '# нові папки',
                    many: '# нових папок',
                    other: '# нової папки',
                  })})`
                : ''
            }`
          : '',
        replace ? `Замінити: ${booksAcc(replace)}` : '',
        stay ? `Залишити: ${booksAcc(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) => `${newCopies(count)} буде назавжди видалено з папки імпорту.`,
    moves: (count) => `${newCopies(count)} буде переміщено до папки дублікатів.`,
    apply: {
      books: 'Виконати',
      regroup: 'Перемістити папки',
      back: 'Повернути папки',
      folders: (count) => `Видалити ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Розподілено ${booksAcc(filed)}`,
        replaced ? `замінено: ${n(replaced)}` : '',
        discarded ? `прибрано ${copiesAcc(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Видалено ${foldersAcc(count)}.`,
    foldersLeft: (count) => `Уже не порожні й тому залишилися: ${folders(count)}.`,
    stopped: 'Скасовано — решту не змінено.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Не вдалося перемістити # зображення обкладинки.',
        few: 'Не вдалося перемістити # зображення обкладинок.',
        many: 'Не вдалося перемістити # зображень обкладинок.',
        other: 'Не вдалося перемістити # зображення обкладинок.',
      }),
    skipped: (count) => `Залишилося на місці: ${books(count)}`,
    unknownBook: 'Книга',
    skippedBecause: {
      already_exists: 'Файл із такою назвою вже є.',
      duplicate_changed: 'Файл змінився після перевірки або все ж не є копією.',
      other_drive: 'Він на іншому диску, а файли лише переміщуються й ніколи не копіюються.',
    },
    toolbar: (percent) => (percent === null ? 'Розподіл…' : `Розподіл ${percent}%`),
  },

  duplicates: {
    find: 'Знайти дублікати…',
    findTitle: 'Пошук дублікатів',
    intro: (category) =>
      `Шукає в «${category}» книги, які є в кількох примірниках: той самий файл, той самий том в іншому скані, файлі чи форматі або та сама назва.`,
    noCategory: 'Спочатку відкрийте категорію з книгами.',
    stages: 'Що шукати',
    stageIdentical: 'Ідентичні файли (завжди)',
    stageSimilar: 'Ті самі перші сторінки в іншому файлі чи форматі',
    stageScan: 'Той самий том в іншому скані — порівнюються всі сторінки ймовірних збігів',
    stageName: 'Та сама назва (Том 01 / Том 1) — пропозиція, яку ви підтверджуєте',
    markSimilar:
      'Одразу позначати копії з тими самими сторінками (інакше — лише ідентичні файли, решту ви підтверджуєте в кожній групі)',
    markScan:
      'Позначати й інший скан того самого тому, якщо збігається щонайменше 90% сторінок (лише в межах однієї папки верхнього рівня і ніколи — скан із більшими сторінками; чорно-біла версія чи інша мова можуть мати такий самий вигляд)',
    scope: 'Де шукати',
    scopeAll: (count) => `У всій категорії (${books(count)})`,
    scopePart: (name, count) => `Лише в «${name}» (${books(count)})`,
    threshold: 'Схожість перших сторінок',
    thresholds: { strict: 'Дуже висока', normal: 'Звичайна', loose: 'Приблизна' },
    rulesTitle: 'Яка копія залишається',
    rulesHint: 'Згори вниз: вирішує перше правило, за яким копії відрізняються.',
    rule: {
      complete: 'Усі сторінки на місці',
      noCopyName: 'Назва без слова «копія»',
      nameStyle: 'Бажаний стиль назв',
      format: 'Бажаний формат',
      resolution: 'Більші сторінки (від 15%)',
      noExtras: 'Немає зайвих сторінок на початку та в кінці',
      pages: 'Більше сторінок',
      shortestPath: 'Коротший шлях',
      largerFile: 'Більший файл',
      newest: 'Найновіша',
      oldest: 'Найстаріша',
      hasComicInfo: 'З ComicInfo',
      sameBytes: 'Перший з ідентичних файлів',
      preferred: 'Та, що в бібліотеці',
    },
    nameStyle: 'Стиль назв',
    nameStyles: {
      underscores: 'З підкресленнями (Asterix_01)',
      spaces: 'З пробілами (Asterix 01)',
    },
    ruleUp: (name) => `Перемістити «${name}» вище`,
    ruleDown: (name) => `Перемістити «${name}» нижче`,
    formatOrder: 'Формати, починаючи з бажаного',
    formatUp: (name) => `Підвищити пріоритет ${name}`,
    start: 'Шукати',
    again: 'Шукати ще раз',
    pause: 'Призупинити',
    resume: 'Продовжити',
    cancel: 'Скасувати',
    close: 'Закрити',
    show: (count) => `Показати ${groupsAcc(count)}`,
    phase: {
      listing: 'Складання списку книг…',
      hashing: 'Порівняння файлів…',
      fingerprinting: 'Порівняння перших сторінок…',
      scanning: 'Порівняння всіх сторінок імовірних збігів…',
      grouping: 'Обробка результатів…',
    },
    starting: 'Запуск…',
    progressLabel: 'Перебіг виконання',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Призупинено',
    none: 'Дублікатів не знайдено.',
    found: (g, b) => `Знайдено ${groupsAcc(g)} (${books(b)}).`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`не порівняно вміст ${booksGen(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`не відкрито ${booksAcc(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['інших сканів не шукали'] : []),
        ...(left.scanning ? [`не порівняно посторінково ${booksAcc(left.scanning)}`] : []),
      ];
      return `Пошук скасовано — результат неповний${parts.length ? `: ${parts.join('; ')}` : ''}. Новий пошук продовжить із цього місця.`;
    },
    duration: (time) => `Тривалість: ${time}`,
    times: (no, of, time, left) =>
      `Етап ${n(no)} з ${n(of)} · Минуло ${time}${left === null ? '' : ` · до кінця етапу ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'менше хвилини';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `близько ${m} хв`
        : m === 0
          ? `близько ${h} год`
          : `близько ${h} год ${m} хв`;
    },
    truncatedNote: 'Понад 200 000 книг — решту не перевірено.',
    notComparable: (count) =>
      `Не вдалося порівняти за сторінками ${booksAcc(count)} (однотонна титульна сторінка).`,
    scanNotComparable: (count) =>
      `Не вдалося порівняти посторінково ${booksAcc(count)} (менше ніж 5 сторінок, завеликий або пошкоджений файл).`,
    failedBooks: (count) => `Не вдалося прочитати ${booksAcc(count)}.`,
    cachePartly:
      'Не все прочитане вдалося зберегти — під час наступного пошуку деякі книги буде прочитано ще раз.',
    cacheNone: 'Прочитане не вдалося зберегти — наступний пошук почнеться з нуля.',
    toolbarDone: (g) => `Дублікати: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Дублікати…' : `Дублікати ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дублікати · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `прибрати ${copiesAcc(count)} з ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `вирішувати вам: ${n(count)}`,
    groupPlan: (remove, open) =>
      `1 залишається, прибрати: ${n(remove)}${open ? `, вирішувати вам: ${n(open)}` : ''}`,
    undecided: (count) => `не вирішено: ${n(count)}`,
    groupsLabel: 'Групи',
    copiesLabel: (pos, count, kind) => `Група ${n(pos)} з ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'вирішено',
    groupUndecided: 'не вирішено',
    groupNothing: 'прибирати нічого',
    groupShown: 'для відома',
    onlyShown: (count) => `для відома: ${n(count)}`,
    kind: {
      identical: 'ідентичні',
      scan: 'той самий том',
      similar: 'ті самі перші сторінки',
      contained: 'одна входить до іншої',
      partial: 'частково збігаються',
      name: 'та сама назва',
    },
    state: {
      keep: 'Залишається',
      remove: 'Буде прибрано',
      suggested: 'Копія? — вирішувати вам',
      same: 'Той самий файл (інша назва)',
      open: 'Не вирішено',
      shown: 'Не копія — лише для відома',
    },
    reason: (rule) => `причина: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'вибрано вами',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `усередині — ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} на сторінку`,
    brokenPages: (count) =>
      pick(count, {
        one: '# сторінка не читається',
        few: '# сторінки не читаються',
        many: '# сторінок не читаються',
        other: '# сторінки не читається',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медіана)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% сторінок є в ${name === null ? 'копії, що залишається' : `«${name}»`}`,
    containedIn: (name) => `входить до «${name}»`,
    contains: (name) => `містить «${name}»`,
    samePages: 'усі сторінки збігаються',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} лише тут, ${AT[at]}`
        : mine === 0
          ? `бракує ${pagesGen(theirs)} ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: 'відрізняється # сторінка',
                few: 'відрізняються # сторінки',
                many: 'відрізняються # сторінок',
                other: 'відрізняється # сторінки',
              })} ${AT[at]}`
            : `${pages(mine)} тут, ${n(theirs)} там, ${AT[at]}`,
    moreGaps: (count) =>
      `і ще ${pick(count, {
        one: '# відмінність',
        few: '# відмінності',
        many: '# відмінностей',
        other: '# відмінності',
      })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'зразок' : `відмінність: ${d} з 64`),
    links: (count) =>
      `${pick(count, { one: '# назва', few: '# назви', many: '# назв', other: '# назви' })} у цього файлу`,
    keepThis: 'Залишити цю',
    mark: 'Прибрати',
    unmark: 'Не прибирати',
    read: 'Читати',
    applyRules: 'Застосувати правила',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Прибрати…'
        : `Прибрати ${copiesAcc(count)} з ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Більше…',
    less: 'Менше',
    advanced: 'Додатково: що шукати та яка копія залишається',
    script: 'Експортувати скрипт…',
    rules: 'Правила…',
    help: 'Enter залишає копію, пробіл позначає її, Delete прибирає позначені копії.',
    webNote:
      'Enter залишає копію, пробіл позначає її. Цей сервер не має папки дублікатів: експортуйте скрипт і запустіть його самі або вкажіть папку (посібник із сервера, розділ “Cleaning up duplicates”).',
    empty: 'Дублікатів більше немає.',
    dedupeTitle: { trash: 'Прибрати дублікати', move: 'Перемістити до папки дублікатів' },
    wayLegend: 'Куди',
    wayTrash: 'До кошика',
    wayMove: 'До папки дублікатів',
    wayFolder: (path) => `Папка: ${path}`,
    wayNoFolder: 'Папку ще не вибрано.',
    wayFolderHint:
      'Порожня папка на тому самому диску. Шлях усередині категорії зберігається, під час сканування папка пропускається, а очищуєте її ви самі.',
    chooseFolder: 'Вибрати папку…',
    onlyCertain: (count) =>
      `Не ввійде: ${books(count)}. Сервер переміщує лише копії, у яких повністю збігаються байти або всі сторінки.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Не вдалося перемістити # зображення обкладинки поруч із ними.',
        few: 'Не вдалося перемістити # зображення обкладинок поруч із ними.',
        many: 'Не вдалося перемістити # зображень обкладинок поруч із ними.',
        other: 'Не вдалося перемістити # зображення обкладинок поруч із ними.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${booksAcc(count)} з ${groupsGen(g)} буде переміщено ${TO[way]} (${bytes(size)}) разом з обкладинками, що лежать поруч. Безпосередньо перед цим кожен файл перевіряється ще раз: ті, що змінилися після пошуку, залишаться на місці.`,
    dedupeKeep: 'залишається',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) => `Без рішення, залишиться як є: ${groups(count)}.`,
    dedupePartial: 'Пошук було скасовано: серед неперевірених книг може бути краща копія.',
    dedupeConfirm: (count, way) => `Перемістити ${booksAcc(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Нічого не переміщено ${TO[way]}.`
        : `${booksAcc(count)} переміщено ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Скасовано — решта залишилася на місці.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# книга залишилася на місці:',
        few: '# книги залишилися на місці:',
        many: '# книг залишилися на місці:',
        other: '# книги залишилося на місці:',
      }),
    scriptTitle: 'Експорт скрипту очищення',
    scriptIntro: (count, size) =>
      `Shell-скрипт для прибирання дублікатів: ${copies(count)} (${bytes(size)}). Ви самі читаєте його й запускаєте там, де лежить бібліотека, — Comic Commander ніколи цього не робить. Перед кожним кроком скрипт ще раз перевіряє файли.`,
    scriptAction: 'Що робить скрипт',
    scriptMove: 'Переміщує копії до папки',
    scriptDelete: 'Видаляє копії назавжди',
    scriptTarget: 'Папка для копій',
    scriptTargetHint:
      'Порожня або вже використовувана для цього; шлях — такий, як там, де запускається скрипт.',
    scriptReplace: 'Замінити початок шляхів',
    scriptReplaceHint:
      'Якщо там, де запускається скрипт, бібліотека називається інакше: у контейнері — /comics, на хості — /mnt/user/Comics.',
    scriptFrom: 'Початок тут',
    scriptTo: 'Початок там',
    scriptPreview: 'Перші кроки',
    scriptPreviewing: 'Створення попереднього перегляду…',
    scriptMaking: 'Створення скрипту…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# шлях починається інакше й залишиться без змін.',
        few: '# шляхи починаються інакше й залишаться без змін.',
        many: '# шляхів починаються інакше й залишаться без змін.',
        other: '# шляху починається інакше й залишиться без змін.',
      }),
    scriptLeftOut: (count) =>
      `Пропущено ${copiesAcc(count)}: назви з керівними символами не можна записати у скрипт.`,
    scriptSave: 'Зберегти…',
    scriptDownload: 'Завантажити',
    scriptStore: 'Зберегти на сервері',
    scriptCopy: 'Копіювати',
    scriptSaved: (name) => `Збережено: ${name}. Запуск: sh <файл>`,
    scriptStored: (path) =>
      `Збережено: ${path} — це шлях усередині контейнера; на хості шукайте файл у папці, під’єднаній як /config. Запуск там: sh <файл>`,
    scriptCopied: 'Скопійовано.',
    scriptNotCopied: 'Не вдалося скопіювати — скористайтеся файлом.',
  },
};

export default texts;
