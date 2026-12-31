import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('ru');

const books = (count: number) =>
  pick(count, { one: '# книга', few: '# книги', many: '# книг', other: '# книги' });
/** «заменить 1 книгу». */
const booksAcc = (count: number) =>
  pick(count, { one: '# книгу', few: '# книги', many: '# книг', other: '# книги' });
/** «у 3 книг». */
const booksGen = (count: number) =>
  pick(count, { one: '# книги', few: '# книг', many: '# книг', other: '# книги' });
const folders = (count: number) =>
  pick(count, { one: '# папка', few: '# папки', many: '# папок', other: '# папки' });
const foldersAcc = (count: number) =>
  pick(count, { one: '# папку', few: '# папки', many: '# папок', other: '# папки' });
const pages = (count: number) =>
  pick(count, {
    one: '# страница',
    few: '# страницы',
    many: '# страниц',
    other: '# страницы',
  });
const pagesGen = (count: number) =>
  pick(count, { one: '# страницы', few: '# страниц', many: '# страниц', other: '# страницы' });
const groups = (count: number) =>
  pick(count, { one: '# группа', few: '# группы', many: '# групп', other: '# группы' });
const groupsAcc = (count: number) =>
  pick(count, { one: '# группу', few: '# группы', many: '# групп', other: '# группы' });
/** «из 3 групп». */
const groupsGen = (count: number) =>
  pick(count, { one: '# группы', few: '# групп', many: '# групп', other: '# группы' });
const copies = (count: number) =>
  pick(count, { one: '# копия', few: '# копии', many: '# копий', other: '# копии' });
const copiesAcc = (count: number) =>
  pick(count, { one: '# копию', few: '# копии', many: '# копий', other: '# копии' });
const newCopies = (count: number) =>
  pick(count, {
    one: '# новая копия',
    few: '# новые копии',
    many: '# новых копий',
    other: '# новой копии',
  });

const ago = (ms: number, now: number) => {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} ч назад` : dateTime(ms);
};

const reveal = () => {
  switch (fileManager()) {
    case 'finder':
      return 'Показать в Finder';
    case 'explorer':
      return 'Показать в Проводнике';
    default:
      return 'Показать в файловом менеджере';
  }
};

const TO = { trash: 'в корзину', move: 'в папку дубликатов' };
const AT = { start: 'в начале', middle: 'в середине', end: 'в конце' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Категория ${i + 1}`]),
    ),
    'app.palette': 'Палитра команд…',
    'app.manageCategories': 'Управление категориями…',
    'app.importConfig': 'Импортировать старую конфигурацию…',
    'app.generateThumbs': 'Создать миниатюры…',
    'app.findDuplicates': 'Найти дубликаты…',
    'app.showDuplicates': 'Показать дубликаты',
    'app.importBooks': 'Импортировать новые комиксы…',
    'app.groupBooks': 'Сгруппировать отдельные комиксы…',
    'app.regroupBooks': 'Перегруппировать комиксы…',
    'app.removeEmptyFolders': 'Удалить пустые папки…',
    'app.settings': 'Настройки…',
    'app.defaultApp': 'Назначить приложением для комиксов…',
    'app.about': 'О приложении Comic Commander',
    'app.quit': 'Выход',
    'app.rescan': 'Пересканировать категорию',
    'app.focusMenu': 'Строка меню',
    'view.focusFilter': 'Фильтр',
    'view.mode.flat': 'Вид: все книги',
    'view.mode.series': 'Вид: серии',
    'view.mode.folders': 'Вид: папки',
    'view.look.grid': 'Отображение: сетка',
    'view.look.shelf': 'Отображение: полка',
    'view.look.toggle': 'Переключить: сетка / полка',
    'view.sizeUp': 'Увеличить обложки',
    'view.sizeDown': 'Уменьшить обложки',
    'view.sort.path': 'Сортировка: папка и имя',
    'view.sort.name': 'Сортировка: имя файла',
    'view.sort.series': 'Сортировка: серия и номер',
    'view.sort.date': 'Сортировка: сначала новые',
    'view.sort.size': 'Сортировка: сначала большие',
    'view.toTop': 'В начало',
    'view.toBottom': 'В конец',
    'grid.left': 'Курсор влево',
    'grid.right': 'Курсор вправо',
    'grid.up': 'Курсор вверх',
    'grid.down': 'Курсор вниз',
    'grid.pageUp': 'На экран вверх',
    'grid.pageDown': 'На экран вниз',
    'grid.home': 'Первая книга',
    'grid.end': 'Последняя книга',
    'grid.read': 'Читать',
    'grid.menu': 'Действия с книгой…',
    'grid.escape': 'Сбросить фильтр',
    'grid.levelUp': 'На уровень выше',
    'book.openExternal': 'Открыть в приложении по умолчанию',
    'book.download': 'Скачать',
    'book.reveal': reveal(),
    'book.filterSeries': 'Показать только эту серию',
    'book.openFolder': 'Открыть папку',
    'book.copyPath': 'Скопировать путь',
    'reader.next': 'Следующая страница',
    'reader.prev': 'Предыдущая страница',
    'reader.right': 'Страница справа',
    'reader.left': 'Страница слева',
    'reader.first': 'Первая страница',
    'reader.last': 'Последняя страница',
    'reader.rightEnd': 'Крайняя страница справа',
    'reader.leftEnd': 'Крайняя страница слева',
    'reader.toggleMode': 'По одной странице / лентой',
    'reader.zoom.width': 'По ширине',
    'reader.zoom.height': 'По высоте',
    'reader.zoom.page': 'Страница целиком',
    'reader.zoom.full': 'Исходный размер',
    'reader.zoom.next': 'Следующий режим масштаба',
    'reader.zoom.prev': 'Предыдущий режим масштаба',
    'reader.zoomIn': 'Увеличить',
    'reader.zoomOut': 'Уменьшить',
    'reader.toggleZoomSlider': 'Показывать ползунок масштаба',
    'reader.rotateLeft': 'Повернуть влево',
    'reader.rotateRight': 'Повернуть вправо',
    'reader.toggleToolbar': 'Закрепить панель инструментов',
    'reader.toggleRtl': 'Справа налево (манга)',
    'reader.fullscreen': 'Во весь экран',
    'reader.nextBook': 'Следующая книга',
    'reader.prevBook': 'Предыдущая книга',
    'reader.close': 'Назад к обложкам',
  },

  errors: {
    not_found: 'Папка не существует.',
    permission_denied: 'Доступ запрещён.',
    not_a_directory: 'Это не папка.',
    invalid_path: 'Введите абсолютный путь (или путь, начинающийся с ~).',
    no_home_directory: 'Не удалось определить вашу домашнюю папку.',
    io: 'Не удалось прочитать папку.',
    invalid_categories: 'Не удалось сохранить категории — проверьте введённые данные.',
    invalid_legacy_config: 'Этот файл не является конфигурацией старого Comic Commander.',
    unknown_category: 'Этой категории больше нет.',
    archive_error: 'Книга повреждена, или её формат не удаётся прочитать.',
    archive_too_large: 'Книга слишком большая, чтобы открыть её безопасно.',
    archive_encrypted: 'Книга зашифрована.',
    unsupported_format: 'Этот формат книг пока не поддерживается.',
    unsupported_image: 'Не удаётся прочитать изображение.',
    no_image: 'В книге нет изображений.',
    timeout: 'Чтение книги заняло слишком много времени.',
    busy: 'Сейчас выполняется слишком много задач — попробуйте ещё раз.',
    unknown_book: 'Этой книги больше нет в списке — пересканируйте категорию.',
    program_not_found: 'Не удалось запустить файловый менеджер.',
    job_running: 'Эта задача уже выполняется.',
    invalid_menu: 'Не удалось построить меню.',
    outside_library: 'Папка должна находиться в библиотеке сервера.',
    invalid_settings: 'Этот файл не содержит экспортированных настроек Comic Commander.',
    duplicate_changed:
      'Файл изменился после поиска или всё же не является точной копией — он остался на месте.',
    trash_failed: 'Не удалось переместить файл в корзину.',
    already_exists: 'В папке дубликатов уже есть файл с таким именем.',
    other_drive:
      'Папка дубликатов находится на другом диске, а файлы только перемещаются и никогда не копируются.',
    read_only: 'Библиотека доступна только для чтения: переместить ничего нельзя.',
    move_failed: 'Не удалось переместить файл.',
    invalid_move_dir:
      'Эта папка не подходит для дубликатов. Выберите пустую папку (или ту, что использовалась раньше), которая не является категорией и не содержит категорий.',
    invalid_import_dir:
      'Папку импорта на сервере нельзя использовать: она должна существовать, быть доступной для записи и не содержать категорий.',
    plan_expired: 'Этот план устарел — выполните проверку ещё раз.',
    old_set_aside:
      'Старая книга лежит в папке дубликатов: новая не смогла занять её место, а вернуть старую не удалось.',
    moved_partly:
      'Удалось переместить только часть папки, остальное лежит на прежнем месте. Проверьте обе папки.',
    exports_full: 'Папка для скриптов на сервере заполнена — удалите из неё старые.',
    export_too_large: 'Скрипт получится слишком большим. Сначала уберите часть копий.',
    invalid_export: 'Введите абсолютные пути, например /mnt/user/Comics.',
    backend_unavailable: 'Серверная часть не отвечает.',
    unknown: 'Что-то пошло не так.',
  },

  settings: {
    title: 'Настройки',
    search: 'Поиск по настройкам',
    searchPlaceholder: 'Поиск…',
    sectionsLabel: 'Разделы',
    sections: {
      general: 'Основные',
      grid: 'Обложки',
      reader: 'Чтение',
      thumbs: 'Миниатюры',
      storage: 'Кэш',
      file: 'Экспорт и импорт',
    },
    results: (count) =>
      pick(count, {
        one: 'Найдена # настройка',
        few: 'Найдено # настройки',
        many: 'Найдено # настроек',
        other: 'Найдено # настройки',
      }),
    noResults: 'Подходящих настроек нет.',
    labels: {
      'general.language': 'Язык',
      'appearance.theme': 'Цветовая схема',
      'grid.titles': 'Показывать имя файла под каждой обложкой',
      'grid.look': 'Отображение новой категории',
      'grid.size': 'Размер обложек в новой категории',
      'reader.mode': 'Страницы',
      'reader.zoom': 'Масштаб',
      'reader.rtl': 'Читать справа налево (манга)',
      'reader.preload': 'Загружать страниц заранее',
      'reader.zoomSlider': 'Показывать ползунок масштаба',
      'reader.toolbarPinned': 'Закрепить панель инструментов',
      'thumbs.auto': 'Создавать недостающие обложки после каждого сканирования',
      'thumbs.threads': 'Потоки при создании миниатюр',
      'covers.readSidecars': 'Использовать миниатюры рядом с книгами',
      'covers.writeSidecars': 'Сохранять новые обложки рядом с книгами',
      'covers.cacheLimitMb': 'Кэш обложек, не больше (МБ)',
      'reader.cacheLimitMb': 'Распакованные страницы, не больше (МБ)',
    },
    hints: {
      'general.language': 'Меняется сразу, без перезапуска.',
      'appearance.theme':
        '«Тёмная» — схема старого Comic Commander; «Бумага» и «Тушь» созданы для комиксов.',
      'grid.titles': '',
      'grid.look': 'Категории, которые вы уже открывали, сохраняют своё отображение.',
      'grid.size': 'Категории, которые вы уже открывали, сохраняют свой размер.',
      'reader.mode': 'По одной странице или все страницы друг под другом.',
      'reader.zoom':
        'Как страница вписывается в окно. Масштаб, выбранный при чтении, запоминается.',
      'reader.rtl':
        'Книги, для которых это указано в ComicInfo, в любом случае читаются справа налево.',
      'reader.preload': 'Чем больше страниц, тем быстрее листание и тем больше нужно памяти.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Работает незаметно в фоне. Если выключить, это сбережёт аккумулятор и не разбудит NAS.',
      'thumbs.threads':
        '0 — число подбирается под этот компьютер (не больше 4). При большем значении одновременно создаётся столько же обложек: нужно больше памяти, а на одиночном жёстком диске это может быть медленнее.',
      'covers.readSidecars':
        'Файлы вида «Том 1.jpg» или «Том 1_xl.jpg», которые оставил там старый Comic Commander.',
      'covers.writeSidecars':
        'По умолчанию выключено: Comic Commander ничего не записывает в ваши папки с комиксами. Если включить, каждая новая обложка сохраняется и рядом с книгой («Том 1.cbz.jpg»); существующие файлы никогда не заменяются.',
      'covers.cacheLimitMb': 'Когда кэш заполнен, первыми удаляются самые старые обложки.',
      'reader.cacheLimitMb':
        'Страницы книг 7z и непрерывных архивов RAR распаковываются для чтения один раз.',
    },
    options: {
      'general.language': { system: 'Как в системе' },
      'appearance.theme': {
        dark: 'Тёмная',
        light: 'Светлая',
        system: 'Как в системе',
        paper: 'Бумага',
        ink: 'Тушь',
      },
      'grid.look': { grid: 'Сетка', shelf: 'Полка' },
      'grid.size': {
        category: 'Стандартный для категории',
        smallest: 'Самый маленький',
        largest: 'Самый большой',
      },
      'reader.mode': { single: 'По одной', continuous: 'Лентой' },
      'reader.zoom': {
        width: 'По ширине',
        height: 'По высоте',
        page: 'Страница целиком',
        full: 'Исходный размер',
        custom: 'Свой масштаб',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'изменено',
    resetSection: 'Сбросить этот раздел',
    resetAll: 'Сбросить все настройки',
    resetAllQuestion: 'Вернуть всем настройкам значения по умолчанию?',
    reset: 'Сбросить',
    cancel: 'Отмена',
    close: 'Закрыть',
    usageTitle: 'Занято',
    usageLoading: 'Подсчёт…',
    coverUsage: (files, size) =>
      `Обложки: ${pick(files, {
        one: '# файл',
        few: '# файла',
        many: '# файлов',
        other: '# файла',
      })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Распакованные страницы: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Очистить кэш обложек',
    clearPages: 'Удалить распакованные страницы',
    cleared: 'Кэш очищен.',
    clearFailed: 'Не удалось очистить кэш.',
    clearWhileJob: 'Не сейчас — создаются миниатюры.',
    defaultAppTitle: 'Приложение для комиксов по умолчанию',
    defaultAppIntroDirect:
      'Открывать файлы комиксов (.cbz, .cbr, .cb7, .cbt) двойным щелчком сразу в Comic Commander.',
    defaultAppIntroWindows:
      'Зарегистрировать Comic Commander для файлов комиксов (.cbz, .cbr, .cb7, .cbt). Если формат в Windows уже связан с другим приложением, для подтверждения откроются параметры Windows.',
    defaultAppUnavailable:
      'Назначить приложение по умолчанию можно только в установленной версии (не в локальной сборке для разработки).',
    defaultAppFormatsLabel: 'Форматы комиксов',
    defaultAppLoading: 'Проверка текущего приложения по умолчанию…',
    defaultAppLoadFailed: 'Не удалось проверить текущее приложение по умолчанию.',
    defaultAppIsDefault: 'По умолчанию',
    defaultAppOther: (app) => `Сейчас: ${app}`,
    defaultAppNotDefault: 'Не задано',
    defaultAppUnknown: 'Неизвестно',
    defaultAppAllSet: 'Comic Commander — приложение по умолчанию для всех форматов комиксов.',
    defaultAppApplyAll: 'Назначить для всех форматов комиксов',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Назначить для # выбранного формата',
        few: 'Назначить для # выбранных форматов',
        many: 'Назначить для # выбранных форматов',
        other: 'Назначить для # выбранного формата',
      }),
    defaultAppOpenSettings: 'Назначить в параметрах Windows…',
    defaultAppSelectAll: 'Выбрать все',
    defaultAppRefresh: 'Проверить ещё раз',
    defaultAppApplied:
      'Теперь Comic Commander — приложение по умолчанию для выбранных форматов комиксов.',
    defaultAppOpenedSettings:
      'Зарегистрировано. Подтвердите форматы комиксов в параметрах Windows — состояние обновится, когда вы вернётесь.',
    defaultAppCancelled: 'Отменено — приложение по умолчанию не изменено.',
    defaultAppPartial: (failed) => `Некоторые форматы не удалось изменить (${failed}).`,
    defaultAppFailed: (reason) => `Не удалось назначить приложение по умолчанию: ${reason}`,
    fileIntro:
      'Все настройки одним файлом — на память или для другого компьютера. Категории и позиции чтения в него не входят.',
    fileIntroWeb:
      'Все настройки одним файлом. В браузере язык, цвета и параметры чтения относятся к этому устройству, а ограничения кэша — к серверу.',
    export: 'Экспортировать…',
    import: 'Импортировать…',
    exported: (name) => `Сохранено как ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Импортирована # настройка.',
        few: 'Импортировано # настройки.',
        many: 'Импортировано # настроек.',
        other: 'Импортировано # настройки.',
      }),
    importReplaces: 'При импорте текущие настройки заменяются.',
    chooseFile: 'Файл настроек',
    warning: {
      broken: (file) =>
        `Файл настроек был повреждён и сохранён отдельно${file ? ` (${file})` : ''}. Используются значения по умолчанию.`,
      unreadable: 'Не удалось прочитать настройки. Изменения не сохраняются.',
      newer_version: 'Настройки записаны более новой версией. Изменения не сохраняются.',
      invalid_value: (key) => `Недопустимое значение пропущено (${key}).`,
      unknown_dropped: 'Неизвестная настройка пропущена.',
      not_imported:
        '«Сохранять новые обложки рядом с книгами» никогда не берётся из файла — включите эту настройку здесь, если она вам нужна.',
      other: 'Возникла проблема с настройками.',
    },
    saveFailed: (reason) => `Не удалось сохранить настройки: ${reason}`,
    dismiss: 'ОК',
  },

  category: {
    menuLabel: 'Категория',
    noCategory: 'Нет категории',
    manage: 'Управление категориями…',
    importOld: 'Импортировать старую конфигурацию…',
    rescan: 'Пересканировать',
    cancel: 'Отмена',
    listLabel: 'Комиксы',
    books,
    updated: (ms, now) => `обновлено ${ago(ms, now)}`,
    refreshing: 'обновление…',
    stopInfo: 'Остановить чтение ComicInfo (продолжится при следующем сканировании)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Из книг считываются серия, номер и авторы (ComicInfo.xml) — ' +
      (left === null ? 'оставшееся время пока неизвестно' : `осталось ${left}`),
    scanning: (count, dirs) =>
      `Сканирование… ${books(count)} в ${pick(dirs, {
        one: '# папке',
        few: '# папках',
        many: '# папках',
        other: '# папки',
      })}`,
    cancelled: (count) => `Сканирование отменено — пока найдено: ${books(count)}`,
    unreachable: (ms) => `Папка недоступна — показано состояние на ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# папка-ссылка пропущена',
        few: '# папки-ссылки пропущены',
        many: '# папок-ссылок пропущено',
        other: '# папки-ссылки пропущено',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# папка не читается',
        few: '# папки не читаются',
        many: '# папок не читаются',
        other: '# папки не читается',
      }),
    truncated: 'Слишком много книг — в списке только первые 500 000.',
    noBooks: (exts) => `В этой папке нет книг ${exts.join(' ')}.`,
    firstStartTitle: 'Категорий пока нет',
    firstStartText:
      'Категория — это папка с комиксами; она сканируется вместе со всеми вложенными папками. Можно добавить несколько категорий.',
    createCategory: 'Создать категорию…',
    useComics: (dir) => `Использовать ${dir}`,
    editCategory: 'Изменить категорию…',
    configBroken: 'Файл категорий был повреждён и сохранён отдельно.',
    serverRestarted: 'Сервер был перезапущен — обложки и страницы здесь устарели.',
    reload: 'Обновить',
    settingsProblem: 'Возникла проблема с настройками.',
    openSettings: 'Открыть настройки…',
  },

  grid: {
    gridLabel: 'Комиксы',
    filter: 'Фильтр',
    filterPlaceholder: 'Фильтр  (+есть  -нет  "фраза")',
    filterHint:
      'Слова: хотя бы одно из них. +слово должно быть, -слова быть не должно. "несколько слов" (или \'…\'): именно в таком порядке подряд.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Сбросить фильтр',
    thumbSize: 'Размер обложек',
    sort: 'Сортировка',
    sortModes: {
      path: 'Папка и имя',
      name: 'Имя файла',
      series: 'Серия и номер',
      date: 'Сначала новые',
      size: 'Сначала большие',
    },
    views: { flat: 'Все книги', series: 'Серии', folders: 'Папки' },
    viewLabel: 'Вид',
    looks: { grid: 'Сетка', shelf: 'Полка' },
    lookLabel: 'Отображение',
    topOf: { flat: '', series: 'Все серии', folders: 'Все папки' },
    levelNav: 'Уровень',
    groupLabel: (kind, name, count, total, read) => {
      const volumes =
        kind === 'series'
          ? count === total
            ? pick(total, { one: '# том', few: '# тома', many: '# томов', other: '# тома' })
            : pick(total, { one: '# тома', few: '# томов', many: '# томов', other: '# тома' })
          : count === total
            ? books(total)
            : booksGen(total);
      return `${kind === 'series' ? 'Серия' : 'Папка'} ${name}, ${
        count === total ? volumes : `${n(count)} из ${volumes}`
      }${read ? `, прочитано: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Действия: ${name}`,
    openGroup: 'Открыть',
    readGroup: 'Читать первую непрочитанную',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'имя', folder: 'папка' },
    toTop: 'В начало',
    toBottom: 'В конец',
    noMatch: 'Ни одна книга не подходит под фильтр.',
    focused: (name, pos, count) => `${name}, ${n(pos)} из ${n(count)}`,
    bookMenu: (name) => `Действия: ${name}`,
    read: 'Читать',
    openExternal: 'Открыть в приложении по умолчанию',
    download: 'Скачать',
    reveal: reveal(),
    filterSeries: 'Показать только эту серию',
    openFolder: 'Открыть папку',
    copyPath: 'Скопировать путь',
    copied: 'Путь скопирован.',
    notCopied: 'Не удалось скопировать путь — браузер разрешает это только по HTTPS.',
  },

  reader: {
    back: 'Назад к обложкам',
    backKey: 'Esc',
    page: (no, count) => `Страница ${no} из ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Перейти к странице',
    loading: 'Книга открывается…',
    unpacking: 'Распаковка…',
    modeSingle: 'По одной странице (S)',
    modeContinuous: 'Лентой (S)',
    zoom: 'Масштаб',
    zoomMode: 'Режим масштаба',
    fitWidth: 'По ширине',
    fitHeight: 'По высоте',
    fitPage: 'Страница целиком',
    fullSize: 'Исходный размер',
    fullSizeIcon: '1:1',
    custom: 'Свой масштаб',
    zoomSlider: 'Показывать ползунок масштаба',
    percent: (p) => `${p} %`,
    rotateLeft: 'Повернуть влево',
    rotateRight: 'Повернуть вправо',
    toolbarPinned: 'Закрепить панель инструментов',
    zoomIs: (label) => `Масштаб: ${label}`,
    rotated: (deg) => `Повёрнуто на ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Справа налево (M)',
    mangaFromInfo: 'Справа налево — так указано в книге (ComicInfo) (M)',
    fullscreen: 'Во весь экран (F11)',
    nextBook: 'Следующая книга (])',
    prevBook: 'Предыдущая книга ([)',
    pageFailed: 'Не удаётся показать эту страницу.',
    retry: 'Повторить',
    bookFailed: 'Не удаётся прочитать эту книгу.',
    openExternal: 'Открыть в приложении по умолчанию',
    download: 'Скачать',
    readerLabel: (name) => `Чтение: ${name}`,
    firstOfList: 'Это первая книга в списке.',
    lastOfList: 'Это последняя книга в списке.',
  },

  menus: {
    menuBar: 'Меню',
    file: 'Файл',
    view: 'Вид',
    category: 'Категория',
    read: 'Чтение',
    help: 'Справка',
    order: 'Сортировка',
    zoom: 'Масштаб',
    paletteTitle: 'Палитра команд',
    palettePlaceholder: 'Введите команду…',
    paletteEmpty: 'Подходящих команд нет.',
    aboutTitle: 'О приложении Comic Commander',
    aboutText:
      'Браузер комиксов для CBZ, CBR, CB7, CBT и PDF: обложки сеткой и встроенный режим чтения.',
    version: 'Версия',
    platform: 'Платформа',
    license: 'Лицензия',
    licenseText: 'MIT',
    components: 'Компоненты',
    componentsText:
      'Компоненты с открытым исходным кодом и их лицензии: THIRD-PARTY-NOTICES.txt (поставляется с приложением)',
    source: 'Исходный код',
    close: 'Закрыть',
  },

  categories: {
    manageTitle: 'Управление категориями',
    listLabel: 'Категории',
    untitled: '(новая категория)',
    add: 'Добавить',
    remove: 'Удалить',
    moveUp: 'Вверх',
    moveDown: 'Вниз',
    importOld: 'Импортировать старую конфигурацию…',
    title: 'Название',
    titlePlaceholder: 'Если пусто — имя папки',
    folder: 'Папка',
    folderPlaceholder: '/путь/к/комиксам или ~/Comics',
    folderPlaceholderWeb: 'Папка на сервере, например /comics',
    choose: 'Выбрать…',
    extensions: 'Типы файлов',
    icon: 'Значок',
    sizes: 'Размеры миниатюр',
    width: 'Ширина',
    height: 'Высота',
    suffix: 'Суффикс файлов',
    suffixHint:
      'Суффикс старых файлов миниатюр рядом с книгами, например «_xl» для «Том 1_xl.jpg».',
    defaultSize: 'По умолчанию',
    addSize: 'Добавить размер',
    removeSize: 'Удалить размер',
    initialFilter: 'Начальный фильтр',
    initialFilterHint: 'Применяется, когда категория открывается в первый раз.',
    empty:
      'Категорий пока нет. Добавьте новую или импортируйте конфигурацию старого Comic Commander.',
    save: 'Сохранить',
    cancel: 'Отмена',
    discardQuestion: 'Закрыть без сохранения изменений?',
    discard: 'Не сохранять',
    keepEditing: 'Продолжить правку',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Выберите папку.';
        case 'no_extension':
          return 'Выберите хотя бы один тип файлов.';
        case 'no_size':
          return 'Нужен хотя бы один размер миниатюр.';
        case 'too_many_sizes':
          return 'Не больше пяти размеров миниатюр.';
        case 'size_out_of_range':
          return 'Размеры должны быть целыми числами от 32 до 2000 px.';
        case 'bad_suffix':
          return 'Суффикс не может содержать / \\ : и быть длиннее 20 символов.';
      }
    },
    importTitle: 'Импорт старой конфигурации',
    importIntro: (file) => `Категории, найденные в ${file}:`,
    importNone: 'В файле нет подходящих категорий.',
    importColTitle: 'Название',
    importColFolder: 'Папка',
    importColTypes: 'Типы файлов',
    importColSizes: 'Размеры',
    importColNotes: 'Примечания',
    importSkipped: 'Не импортировано:',
    importAdd: 'Добавить выбранные',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Папка не найдена (всё равно импортирована).';
        case 'unsupported_extension':
          return `Тип файлов ${note.detail ?? ''} не поддерживается.`;
        case 'duplicate':
          return 'Уже существует.';
        case 'invalid_dims':
          return `Размер ${note.detail ?? ''} вне диапазона 32–2000 px.`;
        case 'invalid_dir':
          return 'Путь к папке не абсолютный.';
        case 'no_extension':
          return 'Нет поддерживаемых типов файлов.';
        case 'too_many':
          return 'Достигнут предел в 50 категорий.';
      }
    },
  },

  folders: {
    label: 'Папки на сервере',
    roots: 'Библиотека',
    listLabel: (path) => `Папки в ${path}`,
    up: 'На папку выше',
    open: 'Открыть',
    use: 'Выбрать эту папку',
    close: 'Закрыть',
    loading: 'Загрузка…',
    empty: 'Здесь нет папок.',
    truncated: 'Показаны только первые 2000 папок.',
  },

  jobs: {
    thumbsTitle: 'Создание миниатюр',
    thumbsIntro:
      'Создаёт недостающие обложки всех размеров, чтобы сетка прокручивалась без задержек. Приложением можно пользоваться и дальше, а это окно — закрыть.',
    scope: 'Категории',
    allCategories: 'Все категории',
    start: 'Начать',
    pause: 'Пауза',
    resume: 'Продолжить',
    cancel: 'Отмена',
    close: 'Закрыть',
    again: 'Запустить ещё раз',
    counting: (found, existing) => `Подсчёт… не хватает: ${n(found)}, уже есть: ${n(existing)}`,
    progressLabel: 'Ход выполнения',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Создано',
    skipped: 'Без изображения',
    errors: 'Ошибки',
    elapsed: 'Прошло',
    remaining: 'Осталось',
    current: 'Сейчас',
    paused: 'Приостановлено',
    doneMessage: (count) =>
      pick(count, {
        one: 'Создана # миниатюра.',
        few: 'Создано # миниатюры.',
        many: 'Создано # миниатюр.',
        other: 'Создано # миниатюры.',
      }),
    cancelledMessage: (count) =>
      `Отменено — ${pick(count, {
        one: 'создана # миниатюра',
        few: 'создано # миниатюры',
        many: 'создано # миниатюр',
        other: 'создано # миниатюры',
      })}.`,
    nothingToDo: 'Все обложки уже есть.',
    errorListTitle: (count) => `Книги с ошибками (${n(count)})`,
    toolbar: (percent) => `Миниатюры ${percent} %`,
    toolbarCounting: 'Миниатюры: подсчёт…',
    menuItem: 'Создать миниатюры…',
  },

  filing: {
    title: {
      imports: 'Импорт новых комиксов',
      loose: 'Группировка отдельных комиксов',
      empty: 'Удаление пустых папок',
      regroup: 'Перегруппировка комиксов',
    },
    intro: {
      imports: 'Просматривает книги в папке импорта и предлагает место для каждой.',
      loose:
        'Ищет книги, которые лежат рядом с папками библиотеки или по одному тому в отдельной папке («Годзилла 01», «Годзилла 02»), и предлагает для них общую папку.',
      empty: 'Ищет папки, в которых нет ни одного файла.',
      regroup:
        'Меняет структуру папок серий. Папки перемещаются целиком, со всем содержимым; их имена сохраняются.',
    },
    nothingChanges: 'Без вашего подтверждения ничего не изменится.',
    importFolder: (dir) => `Папка импорта: ${dir}`,
    look: 'Проверить',
    lookAgain: 'Проверить ещё раз',
    lookCancelled: 'Отменено — ничего не изменено.',
    keptPlan:
      'Этот план составлен до загрузки страницы. Проверьте ещё раз, чтобы учесть более новые книги.',
    step: {
      listing: 'Составление списка книг…',
      reading: 'Чтение новых книг…',
      comparing: 'Сравнение с библиотекой…',
      planning: 'Выбор папок…',
      folders: 'Поиск пустых папок…',
      filing: 'Перемещение…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} из ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Ход выполнения',
    paused: 'Приостановлено',
    pause: 'Пауза',
    resume: 'Продолжить',
    cancel: 'Отмена',
    close: 'Закрыть',
    nothing: {
      imports: 'В папке импорта нет книг.',
      loose: 'Все книги лежат в папках библиотеки.',
      empty: 'Пустых папок нет.',
      regroup: 'Все папки серий уже расположены в этой структуре.',
    },
    layoutLabel: 'Новые папки',
    layout: {
      auto: 'Как в библиотеке',
      letters2: 'а/аб/Серия',
      letters1: 'а/Серия',
      series: 'Серия',
      flat: 'Без папок',
    },
    proposed: (shape) =>
      `В библиотеке нет папок, по которым можно определить структуру. Предлагается: ${shape} — выше можно выбрать другую.`,
    order: (branches) => `Распознанная структура: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Новые копии уже имеющихся книг',
    discard: {
      delete: 'Удалить навсегда',
      move: 'Переместить в папку дубликатов',
    },
    why: {
      new: 'Новые',
      copy: 'Уже есть в библиотеке',
      better: 'Лучше, чем в библиотеке',
      askCopy: 'Возможно, уже есть в библиотеке',
      askBranch: 'Куда их поместить?',
      taken: 'Там уже есть другой файл с таким именем',
      noSeries: 'В имени не указана серия',
      unreadable: 'Не удаётся прочитать',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Они займут место старых книг, а те переместятся в папку дубликатов.',
      askCopy: 'С ними ничего не произойдёт, пока вы не сделаете выбор.',
      askBranch: 'С ними ничего не произойдёт, пока вы не сделаете выбор.',
      taken: 'Они останутся на месте.',
      noSeries: 'Положите их в папку с названием серии и проверьте ещё раз.',
      unreadable: 'Они останутся на месте.',
    },
    needsDuplicates:
      'Заменить книгу может только сервер с папкой дубликатов (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Для всех',
    pages,
    sameAs: (path) => `то же, что ${path}`,
    maybeSameAs: (path) => `похоже на ${path}`,
    whatWith: (name) => `Что сделать с ${name}`,
    stay: 'Оставить на месте',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (новая папка)' : ''}`,
    discardIt: { delete: 'Удалить', move: 'К дубликатам' },
    replaceIt: 'Заменить старую',
    showMore: (count) => `Показать ещё ${n(count)}`,
    more: (count) => `Ещё ${n(count)} — при следующей проверке.`,
    unseen: (count) =>
      `Нет обложек у ${booksGen(count)} в библиотеке: их копии можно распознать только по имени. Поможет команда «Создать миниатюры».`,
    mountPoints:
      'Папка диска, который сейчас не подключён, тоже выглядит пустой: проверьте, нет ли такой в списке.',
    folderCount: (count) => `Пустые папки вместе с вложенными: ${n(count)}`,
    emptyToo: 'Пустые папки тоже удаляются.',
    intoSeries: 'В папку своей серии',
    merges: 'Папки одной серии',
    mergesHint:
      'Их книги попадут в одну папку; книга, имя файла которой там уже занято, останется на месте.',
    nearly: 'Возможно, та же серия',
    seriesHint:
      'Выберите книги одной серии и введите её название: они попадут в папку серии – существующую или новую.',
    seriesName: 'Название серии',
    giveSeries: 'Назначить',
    clearSeries: 'Отменить назначение',
    filterBooks: 'Фильтр книг',
    lastBooks: (count, when) => `Последнее перемещение: ${books(count)}, ${when}.`,
    undoingBooks: 'Книги вернутся туда, откуда были перемещены в последний раз.',
    regroupHint: (command: string) =>
      `Книги одной серии здесь не собираются вместе. Для этого есть команда «${command}».`,
    areaLabel: 'Часть библиотеки',
    wholeCategory: 'Вся категория',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Новая структура',
    chooseShape: 'Выберите',
    askShape:
      'Выберите новую структуру: сначала появится список папок, и только потом что-то будет перемещено.',
    lastRun: (count, area, shape, when) =>
      `Последнее перемещение: ${folders(count)}${area ? ` из ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Вернуть назад…',
    undoing: 'Папки вернутся туда, откуда были перемещены в последний раз.',
    notBack: 'Не возвращать',
    nothingBack: 'Из последнего перемещения вернуть ничего нельзя.',
    filterFolders: 'Фильтр папок',
    allFolders: 'Все',
    moveFolder: (from, to) => `Переместить ${from} в ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} — место уже занято, папка останется`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Папки не выбраны.' : `Переместить ${foldersAcc(count)} (${books(bookCount)})`,
    regroupStays: 'Останется как есть',
    there: (count) =>
      pick(count, {
        one: '# папка уже на своём месте',
        few: '# папки уже на своих местах',
        many: '# папок уже на своих местах',
        other: '# папки уже на своих местах',
      }),
    loose: (count) =>
      pick(count, {
        one: '# отдельная книга',
        few: '# отдельные книги',
        many: '# отдельных книг',
        other: '# отдельной книги',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# другая папка',
        few: '# другие папки',
        many: '# других папок',
        other: '# другой папки',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Перемещена # папка серии.',
        few: 'Перемещены # папки серий.',
        many: 'Перемещено # папок серий.',
        other: 'Перемещено # папки серий.',
      }),
    emptyGone: (count) => `Удалено пустых папок: ${n(count)}.`,
    skippedFolders: (count) => `Осталось на месте: ${folders(count)}`,
    unknownFolder: 'Папка',
    folderBecause: {
      already_exists: 'Там уже есть что-то с таким именем.',
      not_found: 'Этой папки больше нет.',
      plan_expired: 'Папка изменилась после проверки.',
      other_drive:
        'Она попала бы на другой диск, а папки только перемещаются и никогда не копируются.',
      move_failed: 'Не удалось переместить папку.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `Распределить: ${booksAcc(file)}${
              newFolders
                ? ` (${pick(newFolders, {
                    one: '# новая папка',
                    few: '# новые папки',
                    many: '# новых папок',
                    other: '# новой папки',
                  })})`
                : ''
            }`
          : '',
        replace ? `Заменить: ${booksAcc(replace)}` : '',
        stay ? `Оставить: ${booksAcc(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      `${newCopies(count)} ${pick(count, {
        one: 'будет удалена',
        few: 'будут удалены',
        many: 'будут удалены',
        other: 'будет удалено',
      })} из папки импорта навсегда.`,
    moves: (count) =>
      `${newCopies(count)} ${pick(count, {
        one: 'будет перемещена',
        few: 'будут перемещены',
        many: 'будут перемещены',
        other: 'будет перемещено',
      })} в папку дубликатов.`,
    apply: {
      books: 'Выполнить',
      regroup: 'Переместить папки',
      back: 'Вернуть папки',
      folders: (count) => `Удалить ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Распределено: ${books(filed)}`,
        replaced ? `заменено: ${n(replaced)}` : '',
        discarded ? `убрано: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Удалено: ${folders(count)}.`,
    foldersLeft: (count) => `Больше не пусты и поэтому остались: ${folders(count)}.`,
    stopped: 'Отменено — остальное не тронуто.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Не удалось переместить # изображение обложки.',
        few: 'Не удалось переместить # изображения обложек.',
        many: 'Не удалось переместить # изображений обложек.',
        other: 'Не удалось переместить # изображения обложек.',
      }),
    skipped: (count) => `Осталось на месте: ${books(count)}`,
    unknownBook: 'Книга',
    skippedBecause: {
      already_exists: 'Файл с таким именем уже есть.',
      duplicate_changed: 'Файл изменился после проверки или всё же не является копией.',
      other_drive:
        'Он находится на другом диске, а файлы только перемещаются и никогда не копируются.',
    },
    toolbar: (percent) => (percent === null ? 'Распределение…' : `Распределение ${percent} %`),
  },

  duplicates: {
    find: 'Найти дубликаты…',
    findTitle: 'Поиск дубликатов',
    intro: (category) =>
      `Ищет в «${category}» книги, которые есть в нескольких экземплярах: тот же файл, тот же том в другом скане, файле или формате либо то же имя.`,
    noCategory: 'Сначала откройте категорию с книгами.',
    stages: 'Что искать',
    stageIdentical: 'Идентичные файлы (всегда)',
    stageSimilar: 'Те же первые страницы в другом файле или формате',
    stageScan: 'Тот же том в другом скане — сравниваются все страницы вероятных совпадений',
    stageName: 'То же имя (Том 01 / Том 1) — предложение, которое вы подтверждаете',
    markSimilar:
      'Сразу отмечать копии с теми же страницами (иначе — только идентичные файлы, остальные вы подтверждаете в каждой группе)',
    markScan:
      'Отмечать и другой скан того же тома, если совпадает не менее 90 % страниц (только внутри одной папки верхнего уровня и никогда — скан с более крупными страницами; чёрно-белая версия или другой язык могут выглядеть так же)',
    scope: 'Где искать',
    scopeAll: (count) => `Во всей категории (${books(count)})`,
    scopePart: (name, count) => `Только в «${name}» (${books(count)})`,
    threshold: 'Сходство первых страниц',
    thresholds: { strict: 'Очень высокое', normal: 'Обычное', loose: 'Приблизительное' },
    rulesTitle: 'Какая копия остаётся',
    rulesHint: 'Сверху вниз: решает первое правило, по которому копии различаются.',
    rule: {
      complete: 'Все страницы на месте',
      noCopyName: 'Имя без слова «копия»',
      nameStyle: 'Предпочитаемый стиль имён',
      format: 'Предпочитаемый формат',
      resolution: 'Более крупные страницы (от 15 %)',
      noExtras: 'Нет лишних страниц в начале и в конце',
      pages: 'Больше страниц',
      shortestPath: 'Более короткий путь',
      largerFile: 'Больший размер файла',
      newest: 'Самая новая',
      oldest: 'Самая старая',
      hasComicInfo: 'С ComicInfo',
      sameBytes: 'Первый из идентичных файлов',
      preferred: 'Та, что в библиотеке',
    },
    nameStyle: 'Стиль имён',
    nameStyles: {
      underscores: 'С подчёркиваниями (Asterix_01)',
      spaces: 'С пробелами (Asterix 01)',
    },
    ruleUp: (name) => `Переместить «${name}» выше`,
    ruleDown: (name) => `Переместить «${name}» ниже`,
    formatOrder: 'Форматы, начиная с предпочитаемого',
    formatUp: (name) => `Повысить приоритет ${name}`,
    start: 'Искать',
    again: 'Искать ещё раз',
    pause: 'Пауза',
    resume: 'Продолжить',
    cancel: 'Отмена',
    close: 'Закрыть',
    show: (count) => `Показать ${groupsAcc(count)}`,
    phase: {
      listing: 'Составление списка книг…',
      hashing: 'Сравнение файлов…',
      fingerprinting: 'Сравнение первых страниц…',
      scanning: 'Сравнение всех страниц вероятных совпадений…',
      grouping: 'Обработка результатов…',
    },
    starting: 'Запуск…',
    progressLabel: 'Ход выполнения',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Приостановлено',
    none: 'Дубликатов не найдено.',
    found: (g, b) => `Найдено: ${groups(g)} (${books(b)}).`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`содержимое не сравнивалось у ${booksGen(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`не открыто: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['другие сканы не искались'] : []),
        ...(left.scanning ? [`без постраничного сравнения: ${books(left.scanning)}`] : []),
      ];
      return `Поиск отменён — результат неполный${parts.length ? `: ${parts.join('; ')}` : ''}. Новый поиск продолжит с этого места.`;
    },
    duration: (time) => `Длительность: ${time}`,
    times: (no, of, time, left) =>
      `Этап ${n(no)} из ${n(of)} · Прошло ${time}${left === null ? '' : ` · до конца этапа ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'меньше минуты';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `около ${m} мин` : m === 0 ? `около ${h} ч` : `около ${h} ч ${m} мин`;
    },
    truncatedNote: 'Больше 200 000 книг — остальные не проверялись.',
    notComparable: (count) =>
      `Не удалось сравнить по страницам: ${books(count)} (одноцветная титульная страница).`,
    scanNotComparable: (count) =>
      `Не удалось сравнить постранично: ${books(count)} (меньше 5 страниц, слишком большой или повреждённый файл).`,
    failedBooks: (count) => `Не удалось прочитать ${booksAcc(count)}.`,
    cachePartly:
      'Не всё прочитанное удалось сохранить — при следующем поиске некоторые книги будут прочитаны ещё раз.',
    cacheNone: 'Прочитанное не удалось сохранить — следующий поиск начнётся с нуля.',
    toolbarDone: (g) => `Дубликаты: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Дубликаты…'
        : `Дубликаты ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дубликаты · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `убрать: ${copiesAcc(count)} из ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `решать вам: ${n(count)}`,
    groupPlan: (remove, open) =>
      `1 остаётся, убрать: ${n(remove)}${open ? `, решать вам: ${n(open)}` : ''}`,
    undecided: (count) => `не решено: ${n(count)}`,
    groupsLabel: 'Группы',
    copiesLabel: (pos, count, kind) => `Группа ${n(pos)} из ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'решено',
    groupUndecided: 'не решено',
    groupNothing: 'убирать нечего',
    groupShown: 'для сведения',
    onlyShown: (count) => `для сведения: ${n(count)}`,
    kind: {
      identical: 'идентичные',
      scan: 'тот же том',
      similar: 'те же первые страницы',
      contained: 'одна входит в другую',
      partial: 'частично совпадают',
      name: 'то же имя',
    },
    state: {
      keep: 'Остаётся',
      remove: 'Будет убрана',
      suggested: 'Копия? — решать вам',
      same: 'Тот же файл (другое имя)',
      open: 'Не решено',
      shown: 'Не копия — только для сведения',
    },
    reason: (rule) => `причина: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'выбрано вами',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `внутри — ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} на страницу`,
    brokenPages: (count) =>
      pick(count, {
        one: '# страница не читается',
        few: '# страницы не читаются',
        many: '# страниц не читаются',
        other: '# страницы не читается',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медиана)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % страниц есть в ${name === null ? 'остающейся копии' : `«${name}»`}`,
    containedIn: (name) => `входит в «${name}»`,
    contains: (name) => `содержит «${name}»`,
    samePages: 'все страницы совпадают',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} только здесь, ${AT[at]}`
        : mine === 0
          ? `не хватает ${pagesGen(theirs)} ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: 'отличается # страница',
                few: 'отличаются # страницы',
                many: 'отличаются # страниц',
                other: 'отличается # страницы',
              })} ${AT[at]}`
            : `${pages(mine)} здесь, ${n(theirs)} там, ${AT[at]}`,
    moreGaps: (count) =>
      `и ещё ${pick(count, {
        one: '# отличие',
        few: '# отличия',
        many: '# отличий',
        other: '# отличия',
      })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'образец' : `отличие: ${d} из 64`),
    links: (count) =>
      `${pick(count, { one: '# имя', few: '# имени', many: '# имён', other: '# имени' })} у этого файла`,
    keepThis: 'Оставить эту',
    mark: 'Убрать',
    unmark: 'Не убирать',
    read: 'Читать',
    applyRules: 'Применить правила',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Убрать…'
        : `Убрать ${copiesAcc(count)} из ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Ещё…',
    less: 'Меньше',
    advanced: 'Дополнительно: что искать и какая копия остаётся',
    script: 'Экспортировать скрипт…',
    rules: 'Правила…',
    help: 'Enter оставляет копию, пробел отмечает её, Delete убирает отмеченные копии.',
    webNote:
      'Enter оставляет копию, пробел отмечает её. У этого сервера нет папки дубликатов: экспортируйте скрипт и запустите его сами или укажите папку (руководство по серверу, раздел “Cleaning up duplicates”).',
    empty: 'Дубликатов больше нет.',
    dedupeTitle: { trash: 'Убрать дубликаты', move: 'Переместить в папку дубликатов' },
    wayLegend: 'Куда',
    wayTrash: 'В корзину',
    wayMove: 'В папку дубликатов',
    wayFolder: (path) => `Папка: ${path}`,
    wayNoFolder: 'Папка ещё не выбрана.',
    wayFolderHint:
      'Пустая папка на том же диске. Путь внутри категории сохраняется, при сканировании папка пропускается, а очищаете её вы сами.',
    chooseFolder: 'Выбрать папку…',
    onlyCertain: (count) =>
      `Не войдёт: ${books(count)}. Сервер перемещает только копии, у которых полностью совпадают байты или все страницы.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Не удалось переместить # изображение обложки рядом с ними.',
        few: 'Не удалось переместить # изображения обложек рядом с ними.',
        many: 'Не удалось переместить # изображений обложек рядом с ними.',
        other: 'Не удалось переместить # изображения обложек рядом с ними.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} из ${groupsGen(g)} ${pick(count, {
        one: 'будет перемещена',
        few: 'будут перемещены',
        many: 'будут перемещены',
        other: 'будет перемещено',
      })} ${TO[way]} (${bytes(size)}) вместе с обложками, которые лежат рядом. Непосредственно перед этим каждый файл проверяется ещё раз: изменившиеся после поиска останутся на месте.`,
    dedupeKeep: 'остаётся',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) => `Без решения, останется как есть: ${groups(count)}.`,
    dedupePartial: 'Поиск был отменён: среди непроверенных книг может оказаться копия получше.',
    dedupeConfirm: (count, way) => `Переместить ${booksAcc(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ничего не перемещено ${TO[way]}.`
        : `${pick(count, {
            one: '# книга перемещена',
            few: '# книги перемещены',
            many: '# книг перемещено',
            other: '# книги перемещено',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Отменено — остальное осталось на месте.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# книга осталась на месте:',
        few: '# книги остались на месте:',
        many: '# книг остались на месте:',
        other: '# книги осталось на месте:',
      }),
    scriptTitle: 'Экспорт скрипта очистки',
    scriptIntro: (count, size) =>
      `Shell-скрипт для удаления дубликатов: ${copies(count)} (${bytes(size)}). Вы сами читаете его и запускаете там, где лежит библиотека, — Comic Commander никогда этого не делает. Перед каждым шагом скрипт ещё раз проверяет файлы.`,
    scriptAction: 'Что делает скрипт',
    scriptMove: 'Перемещает копии в папку',
    scriptDelete: 'Удаляет копии навсегда',
    scriptTarget: 'Папка для копий',
    scriptTargetHint:
      'Пустая или уже использовавшаяся для этого; путь — такой, как там, где запускается скрипт.',
    scriptReplace: 'Заменить начало путей',
    scriptReplaceHint:
      'Если там, где запускается скрипт, библиотека называется иначе: в контейнере — /comics, на хосте — /mnt/user/Comics.',
    scriptFrom: 'Начало здесь',
    scriptTo: 'Начало там',
    scriptPreview: 'Первые шаги',
    scriptPreviewing: 'Создание предпросмотра…',
    scriptMaking: 'Создание скрипта…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# путь начинается иначе и останется без изменений.',
        few: '# пути начинаются иначе и останутся без изменений.',
        many: '# путей начинаются иначе и останутся без изменений.',
        other: '# пути начинается иначе и останется без изменений.',
      }),
    scriptLeftOut: (count) =>
      `Пропущено: ${copies(count)}. Имена с управляющими символами нельзя записать в скрипт.`,
    scriptSave: 'Сохранить…',
    scriptDownload: 'Скачать',
    scriptStore: 'Сохранить на сервере',
    scriptCopy: 'Копировать',
    scriptSaved: (name) => `Сохранено: ${name}. Запуск: sh <файл>`,
    scriptStored: (path) =>
      `Сохранено: ${path} — это путь внутри контейнера; на хосте ищите файл в папке, подключённой как /config. Запуск там: sh <файл>`,
    scriptCopied: 'Скопировано.',
    scriptNotCopied: 'Не удалось скопировать — воспользуйтесь файлом.',
  },
};

export default texts;
