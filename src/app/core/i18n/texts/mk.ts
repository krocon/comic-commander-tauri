import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('mk');

const books = (count: number) => pick(count, { one: '# книга', other: '# книги' });
const volumes = (count: number) => pick(count, { one: '# том', other: '# тома' });
const folders = (count: number) => pick(count, { one: '# папка', other: '# папки' });
const groups = (count: number) => pick(count, { one: '# група', other: '# групи' });
const copies = (count: number) => pick(count, { one: '# примерок', other: '# примероци' });
const pages = (count: number) => pick(count, { one: '# страница', other: '# страници' });
const files = (count: number) => pick(count, { one: '# датотека', other: '# датотеки' });
const yourCall = (count: number) =>
  pick(count, { one: '# ја чека вашата одлука', other: '# ја чекаат вашата одлука' });

const TO = { trash: 'во корпата за отпадоци', move: 'во папката за дупликати' };
const AT = { start: 'на почетокот', middle: 'во средината', end: 'на крајот' };

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'штотуку';
  if (s < 3600) return `пред ${n(Math.floor(s / 60))} мин.`;
  if (s < 86400) return `пред ${n(Math.floor(s / 3600))} ч.`;
  return `на ${dateTime(ms)}`;
}

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Прикажи во Finder';
    case 'explorer':
      return 'Прикажи во Explorer';
    default:
      return 'Прикажи во управувачот со датотеки';
  }
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Категорија ${i + 1}`]),
    ),
    'app.palette': 'Палета со команди…',
    'app.manageCategories': 'Управувај со категориите…',
    'app.importConfig': 'Увези стара конфигурација…',
    'app.generateThumbs': 'Направи сликички…',
    'app.findDuplicates': 'Најди дупликати…',
    'app.showDuplicates': 'Прикажи ги дупликатите',
    'app.importBooks': 'Увези нови стрипови…',
    'app.groupBooks': 'Групирај нераспоредени стрипови…',
    'app.regroupBooks': 'Прегрупирај ги стриповите…',
    'app.removeEmptyFolders': 'Отстрани празни папки…',
    'app.settings': 'Поставки…',
    'app.defaultApp': 'Постави како стандардна за стрипови…',
    'app.about': 'За Comic Commander',
    'app.quit': 'Излези',
    'app.rescan': 'Скенирај ја категоријата повторно',
    'app.focusMenu': 'Лента со менија',
    'view.focusFilter': 'Филтер',
    'view.mode.flat': 'Приказ: сите книги',
    'view.mode.series': 'Приказ: серии',
    'view.mode.folders': 'Приказ: папки',
    'view.look.grid': 'Изглед: мрежа',
    'view.look.shelf': 'Изглед: полица',
    'view.look.toggle': 'Смени изглед: мрежа / полица',
    'view.sizeUp': 'Поголеми корици',
    'view.sizeDown': 'Помали корици',
    'view.sort.path': 'Редослед: папка и име',
    'view.sort.name': 'Редослед: име на датотека',
    'view.sort.series': 'Редослед: серија и број',
    'view.sort.date': 'Редослед: прво најновите',
    'view.sort.size': 'Редослед: прво најголемите',
    'view.toTop': 'Најгоре',
    'view.toBottom': 'Најдолу',
    'grid.left': 'Курсор налево',
    'grid.right': 'Курсор надесно',
    'grid.up': 'Курсор нагоре',
    'grid.down': 'Курсор надолу',
    'grid.pageUp': 'Страница нагоре',
    'grid.pageDown': 'Страница надолу',
    'grid.home': 'Прва книга',
    'grid.end': 'Последна книга',
    'grid.read': 'Читај',
    'grid.menu': 'Дејства за книгата…',
    'grid.escape': 'Исчисти го филтерот',
    'grid.levelUp': 'Едно ниво погоре',
    'book.openExternal': 'Отвори со стандардната апликација',
    'book.download': 'Преземи',
    'book.reveal': reveal(),
    'book.filterSeries': 'Филтрирај ја серијата',
    'book.openFolder': 'Отвори ја папката',
    'book.copyPath': 'Копирај ја патеката',
    'reader.next': 'Следна страница',
    'reader.prev': 'Претходна страница',
    'reader.right': 'Страница надесно',
    'reader.left': 'Страница налево',
    'reader.first': 'Прва страница',
    'reader.last': 'Последна страница',
    'reader.rightEnd': 'Последна страница надесно',
    'reader.leftEnd': 'Последна страница налево',
    'reader.toggleMode': 'Една страница / непрекинато',
    'reader.zoom.width': 'Според ширината',
    'reader.zoom.height': 'Според висината',
    'reader.zoom.page': 'Цела страница',
    'reader.zoom.full': 'Вистинска големина',
    'reader.zoom.next': 'Следен режим на зум',
    'reader.zoom.prev': 'Претходен режим на зум',
    'reader.zoomIn': 'Зголеми',
    'reader.zoomOut': 'Намали',
    'reader.toggleZoomSlider': 'Прикажи го лизгачот за зум',
    'reader.rotateLeft': 'Ротирај налево',
    'reader.rotateRight': 'Ротирај надесно',
    'reader.toggleToolbar': 'Секогаш прикажувај ја лентата со алатки',
    'reader.toggleRtl': 'Оддесно налево (манга)',
    'reader.fullscreen': 'Цел екран',
    'reader.nextBook': 'Следна книга',
    'reader.prevBook': 'Претходна книга',
    'reader.close': 'Назад кон кориците',
  },

  errors: {
    not_found: 'Папката не постои.',
    permission_denied: 'Пристапот е одбиен.',
    not_a_directory: 'Ова не е папка.',
    invalid_path: 'Внесете апсолутна патека (или патека што почнува со ~).',
    no_home_directory: 'Вашата домашна папка не може да се утврди.',
    io: 'Папката не може да се прочита.',
    invalid_categories: 'Категориите не може да се зачуваат – проверете ги внесените податоци.',
    invalid_legacy_config: 'Оваа датотека не е конфигурација на стариот Comic Commander.',
    unknown_category: 'Оваа категорија веќе не постои.',
    archive_error: 'Книгата е оштетена или е во формат што не може да се прочита.',
    archive_too_large: 'Книгата е преголема за да се прочита безбедно.',
    archive_encrypted: 'Книгата е шифрирана.',
    unsupported_format: 'Овој формат на книга сѐ уште не е поддржан.',
    unsupported_image: 'Сликата не може да се прочита.',
    no_image: 'Книгата не содржи ниту една слика.',
    timeout: 'Читањето на книгата траеше предолго.',
    busy: 'Во моментов има премногу работа – обидете се повторно.',
    unknown_book: 'Книгата веќе не е на списокот – скенирајте ја категоријата повторно.',
    program_not_found: 'Управувачот со датотеки не може да се стартува.',
    job_running: 'Оваа задача веќе е во тек.',
    invalid_menu: 'Менито не може да се направи.',
    outside_library: 'Папката мора да биде во библиотеката на серверот.',
    invalid_settings: 'Оваа датотека не е извоз на поставките на Comic Commander.',
    duplicate_changed:
      'Датотеката е изменета по пребарувањето или сепак не е идентичен примерок – остана каде што е.',
    trash_failed: 'Датотеката не може да се премести во корпата за отпадоци.',
    already_exists: 'Во папката за дупликати веќе има датотека со ова име.',
    other_drive:
      'Папката за дупликати е на друг диск – датотеките само се преместуваат, никогаш не се копираат.',
    read_only: 'Библиотеката е само за читање: ништо не може да се премести.',
    move_failed: 'Датотеката не може да се премести.',
    invalid_move_dir:
      'Оваа папка не може да прима дупликати. Изберете празна папка (или онаа што се користела претходно) што не е категорија и не содржи категорија.',
    invalid_import_dir:
      'Папката за увоз на серверот не може да се користи: мора да постои, да дозволува запишување и да не содржи категорија.',
    plan_expired: 'Овој план веќе не важи – проверете повторно.',
    old_set_aside:
      'Старата книга е во папката за дупликати: новата не можеше да го заземе нејзиното место, а старата не можеше да се врати.',
    moved_partly:
      'Преместен е само дел од папката: остатокот е сѐ уште на старото место. Погледнете ги двете места.',
    exports_full: 'Папката за скрипти на серверот е полна – отстранете ги старите скрипти од неа.',
    export_too_large: 'Скриптата би била преголема. Прво расчистете дел од примероците.',
    invalid_export: 'Внесете апсолутни патеки, на пример /mnt/user/Comics.',
    backend_unavailable: 'Позадинскиот сервис не одговара.',
    unknown: 'Настана грешка.',
  },

  settings: {
    title: 'Поставки',
    search: 'Пребарај ги поставките',
    searchPlaceholder: 'Пребарај…',
    sectionsLabel: 'Делови',
    sections: {
      general: 'Општо',
      grid: 'Корици',
      reader: 'Читач',
      thumbs: 'Сликички',
      storage: 'Кеш',
      file: 'Извоз и увоз',
    },
    results: (count) =>
      pick(count, { one: 'Најдена е # поставка', other: 'Најдени се # поставки' }),
    noResults: 'Ниту една поставка не одговара.',
    labels: {
      'general.language': 'Јазик',
      'appearance.theme': 'Шема на бои',
      'grid.titles': 'Прикажи го името на датотеката под секоја корица',
      'grid.look': 'Изглед на нова категорија',
      'grid.size': 'Големина на кориците во нова категорија',
      'reader.mode': 'Страници',
      'reader.zoom': 'Зум',
      'reader.rtl': 'Читај оддесно налево (манга)',
      'reader.preload': 'Број на однапред вчитани страници',
      'reader.zoomSlider': 'Прикажи го лизгачот за зум',
      'reader.toolbarPinned': 'Секогаш прикажувај ја лентата со алатки',
      'thumbs.auto': 'Направи ги кориците што недостасуваат по секое скенирање',
      'thumbs.threads': 'Број на нишки за правење сликички',
      'covers.readSidecars': 'Користи ги сликичките покрај книгите',
      'covers.writeSidecars': 'Зачувувај ги новите корици покрај книгите',
      'covers.cacheLimitMb': 'Кеш за корици, најмногу (MB)',
      'reader.cacheLimitMb': 'Отпакувани страници, најмногу (MB)',
    },
    hints: {
      'general.language': 'Се менува веднаш, без повторно стартување.',
      'appearance.theme':
        '„Темна“ е шемата на стариот Comic Commander; „Хартија“ и „Туш“ се направени за стрипови.',
      'grid.titles': '',
      'grid.look': 'Категоријата што веќе сте ја отвориле го задржува својот изглед.',
      'grid.size': 'Категоријата што веќе сте ја отвориле ја задржува својата големина.',
      'reader.mode': 'По една страница или сите страници една под друга.',
      'reader.zoom': 'Како читачот ја вклопува страницата. Се памети она што ќе го изберете таму.',
      'reader.rtl': 'Книгите за кои тоа пишува во ComicInfo и онака се читаат оддесно налево.',
      'reader.preload': 'Со повеќе страници прелистувањето е побрзо, но се троши повеќе меморија.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Работи незабележливо во позадина; исклучете го ако сакате да штедите батерија и да не го будите NAS-уредот.',
      'thumbs.threads':
        '0 избира број што одговара на овој компјутер (најмногу 4). Поголема вредност прави толку корици истовремено; тогаш е потребна повеќе меморија, а на еден тврд диск може да биде побавно.',
      'covers.readSidecars':
        'Датотеки како „Strip.jpg“ или „Strip_xl.jpg“ што ги оставил таму стариот Comic Commander.',
      'covers.writeSidecars':
        'Стандардно е исклучено: Comic Commander не запишува ништо во вашите папки со стрипови. Кога е вклучено, секоја нова корица се зачувува и покрај својата книга („Strip.cbz.jpg“) – постојните датотеки никогаш не се заменуваат.',
      'covers.cacheLimitMb': 'Кога кешот е полн, прво се бришат најстарите корици.',
      'reader.cacheLimitMb':
        'Страниците на книгите во форматите 7z и solid RAR се отпакуваат еднаш, за читање.',
    },
    options: {
      'general.language': { system: 'Како системот' },
      'appearance.theme': {
        dark: 'Темна',
        light: 'Светла',
        system: 'Како системот',
        paper: 'Хартија',
        ink: 'Туш',
      },
      'grid.look': { grid: 'Мрежа', shelf: 'Полица' },
      'grid.size': {
        category: 'Стандардната за категоријата',
        smallest: 'Најмалата',
        largest: 'Најголемата',
      },
      'reader.mode': { single: 'Една страница', continuous: 'Непрекинато' },
      'reader.zoom': {
        width: 'Според ширината',
        height: 'Според висината',
        page: 'Цела страница',
        full: 'Вистинска големина',
        custom: 'Приспособен зум',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'изменето',
    resetSection: 'Ресетирај го овој дел',
    resetAll: 'Ресетирај ги сите поставки',
    resetAllQuestion: 'Да се вратат сите поставки на стандардните вредности?',
    reset: 'Ресетирај',
    cancel: 'Откажи',
    close: 'Затвори',
    usageTitle: 'Искористено',
    usageLoading: 'Мерење…',
    coverUsage: (count, size) => `Корици: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Отпакувани страници: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Испразни го кешот за корици',
    clearPages: 'Избриши ги отпакуваните страници',
    cleared: 'Кешот е испразнет.',
    clearFailed: 'Кешот не може да се испразни.',
    clearWhileJob: 'Сега не може – се прават сликички.',
    defaultAppTitle: 'Стандардна апликација за стрипови',
    defaultAppIntroDirect:
      'Датотеките со стрипови (.cbz, .cbr, .cb7, .cbt) нека се отвораат со двоен клик директно во Comic Commander.',
    defaultAppIntroWindows:
      'Регистрирајте го Comic Commander за датотеки со стрипови (.cbz, .cbr, .cb7, .cbt). Ако Windows веќе отвора некој формат со друга апликација, ќе се отворат поставките на Windows за да ја потврдите промената.',
    defaultAppUnavailable:
      'Стандардната апликација може да се постави само од инсталираната апликација (не од локална развојна верзија).',
    defaultAppFormatsLabel: 'Формати на стрипови',
    defaultAppLoading: 'Се проверува тековната стандардна апликација…',
    defaultAppLoadFailed: 'Тековната стандардна апликација не може да се провери.',
    defaultAppIsDefault: 'Стандардна апликација',
    defaultAppOther: (app) => `Моментално: ${app}`,
    defaultAppNotDefault: 'Не е поставено',
    defaultAppUnknown: 'Непознато',
    defaultAppAllSet: 'Comic Commander е стандардна апликација за сите формати на стрипови.',
    defaultAppApplyAll: 'Постави за сите формати на стрипови',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Постави за # избран формат',
        other: 'Постави за # избрани формати',
      }),
    defaultAppOpenSettings: 'Постави во поставките на Windows…',
    defaultAppSelectAll: 'Избери ги сите',
    defaultAppRefresh: 'Провери повторно',
    defaultAppApplied:
      'Comic Commander сега е стандардна апликација за избраните формати на стрипови.',
    defaultAppOpenedSettings:
      'Регистрирано. Потврдете ги форматите на стрипови во поставките на Windows – статусот ќе се освежи кога ќе се вратите.',
    defaultAppCancelled: 'Откажано – стандардната апликација не е променета.',
    defaultAppPartial: (failed) => `Некои формати не можеа да се променат (${failed}).`,
    defaultAppFailed: (reason) => `Стандардната апликација не може да се постави: ${reason}`,
    fileIntro:
      'Сите поставки во една датотека – за да ги зачувате или да ги пренесете на друг компјутер. Категориите и местата до каде што сте стигнале со читањето не се вклучени.',
    fileIntroWeb:
      'Сите поставки во една датотека. Во прелистувач, јазикот, боите и читачот му припаѓаат на овој уред, а ограничувањата на кешот на серверот.',
    export: 'Извези…',
    import: 'Увези…',
    exported: (name) => `Зачувано како ${name}.`,
    imported: (count) =>
      pick(count, { one: 'Преземена е # поставка.', other: 'Преземени се # поставки.' }),
    importReplaces: 'Увозот ги заменува тековните поставки.',
    chooseFile: 'Датотека со поставки',
    warning: {
      broken: (file) =>
        `Датотеката со поставки беше оштетена и е тргната настрана${file ? ` (${file})` : ''}. Се користат стандардните вредности.`,
      unreadable: 'Поставките не може да се прочитаат. Промените не се зачувуваат.',
      newer_version: 'Поставките се од понова верзија. Промените не се зачувуваат.',
      invalid_value: (key) => `Отфрлена е неважечка вредност (${key}).`,
      unknown_dropped: 'Отфрлена е непозната поставка.',
      not_imported:
        '„Зачувувај ги новите корици покрај книгите“ никогаш не се презема од датотека – ако го сакате тоа, вклучете го овде.',
      other: 'Настана проблем со поставките.',
    },
    saveFailed: (reason) => `Поставките не може да се зачуваат: ${reason}`,
    dismiss: 'Во ред',
  },

  category: {
    menuLabel: 'Категорија',
    noCategory: 'Нема категорија',
    manage: 'Управувај со категориите…',
    importOld: 'Увези стара конфигурација…',
    rescan: 'Скенирај повторно',
    cancel: 'Откажи',
    listLabel: 'Стрипови',
    books,
    updated: (ms, now) => `ажурирано ${ago(ms, now)}`,
    refreshing: 'се освежува…',
    stopInfo: 'Запри го читањето на ComicInfo (продолжува при следното скенирање)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Од книгите се читаат серијата, бројот и авторите (ComicInfo.xml) – ' +
      (left === null ? 'преостанатото време сѐ уште не е познато' : `преостанува: ${left}`),
    scanning: (count, dirs) => `Скенирање… ${books(count)} во ${folders(dirs)}`,
    cancelled: (count) => `Скенирањето е откажано – досега најдено: ${books(count)}`,
    unreachable: (ms) => `Папката не е достапна – прикажана е состојбата од ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'прескокната е # поврзана папка',
        other: 'прескокнати се # поврзани папки',
      }),
    unreadableDirs: (count) =>
      pick(count, { one: '# нечитлива папка', other: '# нечитливи папки' }),
    truncated: 'Премногу книги – списокот завршува на 500.000.',
    noBooks: (exts) => `Во оваа папка нема книги од типот ${exts.join(' ')}.`,
    firstStartTitle: 'Сѐ уште нема категорија',
    firstStartText:
      'Категорија е папка со стрипови; се скенира со сите потпапки. Може да додадете повеќе категории.',
    createCategory: 'Направи категорија…',
    useComics: (dir) => `Користи ${dir}`,
    editCategory: 'Измени ја категоријата…',
    configBroken: 'Датотеката со категории беше оштетена и е тргната настрана.',
    serverRestarted:
      'Серверот е повторно стартуван – кориците и страниците во овој прозорец се застарени.',
    reload: 'Вчитај повторно',
    settingsProblem: 'Има проблем со поставките.',
    openSettings: 'Отвори ги поставките…',
  },

  grid: {
    gridLabel: 'Стрипови',
    filter: 'Филтер',
    filterPlaceholder: 'Филтер  (+мора  -не смее  "зборови по ред")',
    filterHint:
      'Зборови: барем еден од нив. +збор мора да се појави, -збор не смее. "повеќе зборови" (или \'…\'): точно еден по друг.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Исчисти го филтерот',
    thumbSize: 'Големина на кориците',
    sort: 'Редослед',
    sortModes: {
      path: 'Папка и име',
      name: 'Име на датотека',
      series: 'Серија и број',
      date: 'Прво најновите',
      size: 'Прво најголемите',
    },
    views: { flat: 'Сите книги', series: 'Серии', folders: 'Папки' },
    viewLabel: 'Приказ',
    looks: { grid: 'Мрежа', shelf: 'Полица' },
    lookLabel: 'Изглед',
    topOf: { flat: '', series: 'Сите серии', folders: 'Сите папки' },
    levelNav: 'Ниво',
    groupLabel: (kind, name, count, total, read) => {
      const series = kind === 'series';
      const all = series ? volumes(total) : books(total);
      return `${series ? 'Серија' : 'Папка'} ${name}, ${
        count === total ? all : `${n(count)} од ${all}`
      }${read ? `, прочитано: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Дејства за ${name}`,
    openGroup: 'Отвори',
    readGroup: 'Читај ја првата непрочитана',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'име', folder: 'папка' },
    toTop: 'Најгоре',
    toBottom: 'Најдолу',
    noMatch: 'Ниту една книга не одговара на филтерот.',
    focused: (name, pos, count) => `${name}, ${n(pos)} од ${n(count)}`,
    bookMenu: (name) => `Дејства за ${name}`,
    read: 'Читај',
    openExternal: 'Отвори со стандардната апликација',
    download: 'Преземи',
    reveal: reveal(),
    filterSeries: 'Филтрирај ја серијата',
    openFolder: 'Отвори ја папката',
    copyPath: 'Копирај ја патеката',
    copied: 'Патеката е копирана.',
    notCopied: 'Патеката не може да се копира – прелистувачот го дозволува тоа само преку HTTPS.',
  },

  reader: {
    back: 'Назад кон кориците',
    backKey: 'Esc',
    page: (page, count) => `Страница ${page} од ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Оди на страница',
    loading: 'Се отвора книгата…',
    unpacking: 'Се отпакува…',
    modeSingle: 'Една страница (S)',
    modeContinuous: 'Непрекинато (S)',
    zoom: 'Зум',
    zoomMode: 'Режим на зум',
    fitWidth: 'Според ширината',
    fitHeight: 'Според висината',
    fitPage: 'Цела страница',
    fullSize: 'Вистинска големина',
    fullSizeIcon: '1:1',
    custom: 'Приспособен зум',
    zoomSlider: 'Прикажи го лизгачот за зум',
    percent: (p) => `${p} %`,
    rotateLeft: 'Ротирај налево',
    rotateRight: 'Ротирај надесно',
    toolbarPinned: 'Секогаш прикажувај ја лентата со алатки',
    zoomIs: (label) => `Зум: ${label}`,
    rotated: (deg) => `Ротирано за ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Оддесно налево (M)',
    mangaFromInfo: 'Оддесно налево – така пишува во книгата (ComicInfo) (M)',
    fullscreen: 'Цел екран (F11)',
    nextBook: 'Следна книга (])',
    prevBook: 'Претходна книга ([)',
    pageFailed: 'Оваа страница не може да се прикаже.',
    retry: 'Обиди се повторно',
    bookFailed: 'Оваа книга не може да се прочита.',
    openExternal: 'Отвори со стандардната апликација',
    download: 'Преземи',
    readerLabel: (name) => `Читач: ${name}`,
    firstOfList: 'Ова е првата книга на списокот.',
    lastOfList: 'Ова е последната книга на списокот.',
  },

  menus: {
    menuBar: 'Мени',
    file: 'Датотека',
    view: 'Приказ',
    category: 'Категорија',
    read: 'Читање',
    help: 'Помош',
    order: 'Редослед',
    zoom: 'Зум',
    paletteTitle: 'Палета со команди',
    palettePlaceholder: 'Внесете команда…',
    paletteEmpty: 'Ниту една команда не одговара.',
    aboutTitle: 'За Comic Commander',
    aboutText:
      'Прелистувач на стрипови за CBZ, CBR, CB7, CBT и PDF – корици во мрежа и вграден читач.',
    version: 'Верзија',
    platform: 'Платформа',
    license: 'Лиценца',
    licenseText: 'MIT',
    components: 'Компоненти',
    componentsText:
      'Компоненти со отворен код и нивните лиценци: THIRD-PARTY-NOTICES.txt (се испорачува со апликацијата)',
    source: 'Изворен код',
    close: 'Затвори',
  },

  categories: {
    manageTitle: 'Управување со категориите',
    listLabel: 'Категории',
    untitled: '(нова категорија)',
    add: 'Додај',
    remove: 'Отстрани',
    moveUp: 'Помести нагоре',
    moveDown: 'Помести надолу',
    importOld: 'Увези стара конфигурација…',
    title: 'Наслов',
    titlePlaceholder: 'Ако е празно, името на папката',
    folder: 'Папка',
    folderPlaceholder: '/pateka/do/stripovi или ~/Comics',
    folderPlaceholderWeb: 'Папка на серверот, на пр. /comics',
    choose: 'Избери…',
    extensions: 'Типови датотеки',
    icon: 'Икона',
    sizes: 'Големини на сликичките',
    width: 'Ширина',
    height: 'Висина',
    suffix: 'Наставка на сликичките',
    suffixHint:
      'Наставка на старите датотеки со сликички покрај книгите, на пр. „_xl“ за „Strip_xl.jpg“.',
    defaultSize: 'Стандардна',
    addSize: 'Додај големина',
    removeSize: 'Отстрани ја големината',
    initialFilter: 'Почетен филтер',
    initialFilterHint: 'Се користи кога категоријата се отвора првпат.',
    empty:
      'Сѐ уште нема категорија. Додајте една или увезете ја конфигурацијата на стариот Comic Commander.',
    save: 'Зачувај',
    cancel: 'Откажи',
    discardQuestion: 'Да се отфрлат промените?',
    discard: 'Отфрли',
    keepEditing: 'Продолжи со уредување',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Изберете папка.';
        case 'no_extension':
          return 'Изберете барем еден тип датотеки.';
        case 'no_size':
          return 'Потребна е барем една големина на сликичките.';
        case 'too_many_sizes':
          return 'Најмногу пет големини на сликичките.';
        case 'size_out_of_range':
          return 'Големините мора да бидат цели броеви од 32 до 2000 px.';
        case 'bad_suffix':
          return 'Наставката не смее да содржи / \\ : и може да има најмногу 20 знаци.';
      }
    },
    importTitle: 'Увоз на стара конфигурација',
    importIntro: (file) => `Категории најдени во ${file}:`,
    importNone: 'Датотеката не содржи употреблива категорија.',
    importColTitle: 'Наслов',
    importColFolder: 'Папка',
    importColTypes: 'Типови датотеки',
    importColSizes: 'Големини',
    importColNotes: 'Забелешки',
    importSkipped: 'Не е увезено:',
    importAdd: 'Додај ги избраните',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Папката не е најдена (сепак е увезено).';
        case 'unsupported_extension':
          return `Типот датотеки ${note.detail ?? ''} не е поддржан.`;
        case 'duplicate':
          return 'Веќе постои.';
        case 'invalid_dims':
          return `Големината ${note.detail ?? ''} е надвор од опсегот 32–2000 px.`;
        case 'invalid_dir':
          return 'Патеката на папката не е апсолутна.';
        case 'no_extension':
          return 'Нема поддржан тип датотеки.';
        case 'too_many':
          return 'Достигната е границата од 50 категории.';
      }
    },
  },

  folders: {
    label: 'Папки на серверот',
    roots: 'Библиотека',
    listLabel: (path) => `Папки во ${path}`,
    up: 'Една папка погоре',
    open: 'Отвори',
    use: 'Користи ја оваа папка',
    close: 'Затвори',
    loading: 'Се вчитува…',
    empty: 'Овде нема папки.',
    truncated: 'Прикажани се само првите 2.000 папки.',
  },

  jobs: {
    thumbsTitle: 'Правење сликички',
    thumbsIntro:
      'Ги прави кориците што недостасуваат, во сите големини, за мрежата да се движи без чекање. Апликацијата и понатаму може да се користи, а овој прозорец може да го затворите.',
    scope: 'Категории',
    allCategories: 'Сите категории',
    start: 'Започни',
    pause: 'Паузирај',
    resume: 'Продолжи',
    cancel: 'Откажи',
    close: 'Затвори',
    again: 'Започни повторно',
    counting: (found, existing) =>
      `Се брои… недостасуваат: ${n(found)}, веќе постојат: ${n(existing)}`,
    progressLabel: 'Напредок',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Направени',
    skipped: 'Без слика',
    errors: 'Грешки',
    elapsed: 'Изминато',
    remaining: 'Преостанато',
    current: 'Моментално',
    paused: 'Паузирано',
    doneMessage: (generated) =>
      pick(generated, { one: 'Направена е # сликичка.', other: 'Направени се # сликички.' }),
    cancelledMessage: (generated) => `Откажано – досега направени: ${n(generated)}.`,
    nothingToDo: 'Сите корици веќе постојат.',
    errorListTitle: (count) => `Книги со грешка (${n(count)})`,
    toolbar: (percent) => `Сликички ${percent} %`,
    toolbarCounting: 'Сликички: се брои…',
    menuItem: 'Направи сликички…',
  },

  filing: {
    title: {
      imports: 'Увоз на нови стрипови',
      loose: 'Групирање на нераспоредените стрипови',
      empty: 'Отстранување на празните папки',
      regroup: 'Прегрупирање на стриповите',
    },
    intro: {
      imports: 'Ги прегледува книгите во папката за увоз и предлага место за секоја од нив.',
      loose:
        'Бара книги што се наоѓаат надвор од папките на библиотеката, како и томови од кои секој е во своја папка („Godzilla 01“, „Godzilla 02“), и предлага папка.',
      empty: 'Бара папки во кои нема ниту една датотека.',
      regroup:
        'Ги става папките на сериите во друг распоред. Се преместуваат цели папки, со сѐ што има во нив; нивните имиња остануваат.',
    },
    nothingChanges: 'Ништо не се менува додека не потврдите.',
    importFolder: (dir) => `Папка за увоз: ${dir}`,
    look: 'Провери',
    lookAgain: 'Провери повторно',
    lookCancelled: 'Откажано – ништо не е променето.',
    keptPlan:
      'Овој план е направен пред да се вчита страницата. Проверете повторно за да ги опфатите и поновите книги.',
    step: {
      listing: 'Се прави список на книгите…',
      reading: 'Се читаат новите книги…',
      comparing: 'Се споредува со библиотеката…',
      planning: 'Се избираат папките…',
      folders: 'Се бараат празни папки…',
      filing: 'Се преместува…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} од ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Напредок',
    paused: 'Паузирано',
    pause: 'Паузирај',
    resume: 'Продолжи',
    cancel: 'Откажи',
    close: 'Затвори',
    nothing: {
      imports: 'Во папката за увоз нема книги.',
      loose: 'Сите книги се во папките на библиотеката.',
      empty: 'Нема празни папки.',
      regroup: 'Сите папки на сериите веќе се во овој распоред.',
    },
    layoutLabel: 'Нови папки',
    layout: {
      auto: 'Како во библиотеката',
      letters2: 'a/ab/Серија',
      letters1: 'a/Серија',
      series: 'Серија',
      flat: 'Без папки',
    },
    proposed: (shape) =>
      `Библиотеката нема папки од кои би се видел распоредот. Предлог: ${shape} – погоре може да изберете друг.`,
    order: (branches) => `Препознаен распоред: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Нови примероци од постојните книги',
    discard: {
      delete: 'Избриши трајно',
      move: 'Премести во папката за дупликати',
    },
    why: {
      new: 'Нови',
      copy: 'Веќе во библиотеката',
      better: 'Подобри од оние во библиотеката',
      askCopy: 'Можеби веќе во библиотеката',
      askBranch: 'Каде припаѓаат?',
      taken: 'Таму друга датотека веќе го има тоа име',
      noSeries: 'Името не кажува серија',
      unreadable: 'Не може да се прочитаат',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Го заземаат местото на старите, а тие се преместуваат во папката за дупликати.',
      askCopy: 'Ништо не се случува со нив додека не изберете нешто.',
      askBranch: 'Ништо не се случува со нив додека не изберете нешто.',
      taken: 'Остануваат каде што се.',
      noSeries: 'Ставете ги во папка со името на серијата и проверете повторно.',
      unreadable: 'Остануваат каде што се.',
    },
    needsDuplicates:
      'Само сервер со папка за дупликати (CC_DUPLICATES_MOVE_DIR) може да замени книга.',
    allTo: 'Сите овие',
    pages,
    sameAs: (path) => `исто како ${path}`,
    maybeSameAs: (path) => `слично на ${path}`,
    whatWith: (name) => `Што се случува со ${name}`,
    stay: 'Остави ја каде што е',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (нова папка)' : ''}`,
    discardIt: { delete: 'Избриши ја', move: 'Кај дупликатите' },
    replaceIt: 'Замени ја старата',
    showMore: (count) => `Прикажи уште ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Уште # доаѓа на ред при следната проверка.',
        other: 'Уште # доаѓаат на ред при следната проверка.',
      }),
    unseen: (count) =>
      `Книги во библиотеката без позната корица: ${n(count)}. Нивен друг примерок се препознава само по името. Помага „Направи сликички“.`,
    mountPoints:
      'И местото на диск што моментално не е монтиран изгледа празно: проверете дали има такво на списокот.',
    folderCount: (count) => `Празни, заедно со празните потпапки: ${folders(count)}`,
    emptyToo: 'Се отстрануваат и празните папки.',
    intoSeries: 'Во папката на својата серија',
    merges: 'Папки на истата серија',
    mergesHint:
      'Нивните книги одат во една папка; книга чие име на датотека таму е зафатено останува на своето место.',
    nearly: 'Можеби истата серија',
    seriesHint:
      'Изберете ги книгите од една серија и внесете го нејзиното име: одат во нејзината папка – постојната или нова.',
    seriesName: 'Име на серијата',
    giveSeries: 'Додели',
    clearSeries: 'Откажи доделување',
    filterBooks: 'Филтрирај ги книгите',
    lastBooks: (count, when) => `Последен пат: ${books(count)}, ${when}.`,
    undoingBooks: 'Книгите се враќаат таму од каде што беа преместени последниот пат.',
    regroupHint: (command: string) =>
      `Книгите од истата серија не се спојуваат тука. Тоа го прави „${command}“.`,
    areaLabel: 'Дел од библиотеката',
    wholeCategory: 'Целата категорија',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Нов распоред',
    chooseShape: 'Изберете',
    askShape:
      'Изберете го новиот распоред: потоа се прикажува списокот на папки, пред нешто да се премести.',
    lastRun: (count, area, shape, when) =>
      `Последен пат: ${folders(count)}${area ? ` од ${area}` : ''} во распоред ${shape}, ${when}.`,
    undo: 'Поништи…',
    undoing: 'Папките се враќаат таму од каде што беа преместени последниот пат.',
    notBack: 'Не враќај',
    nothingBack: 'Ништо од последното преместување не може да се врати.',
    filterFolders: 'Филтрирај ги папките',
    allFolders: 'Сите',
    moveFolder: (from, to) => `Премести ${from} во ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – таму веќе има нешто, па папката останува`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Не е избрана папка.'
        : `За преместување: ${folders(count)} со ${books(bookCount)}`,
    regroupStays: 'Што останува како што е',
    there: (count) =>
      pick(count, {
        one: '# папка веќе е на своето место',
        other: '# папки веќе се на своето место',
      }),
    loose: (count) => pick(count, { one: '# нераспоредена книга', other: '# нераспоредени книги' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# друга папка', other: '# други папки' })} со ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Преместена е # папка на серија.',
        other: 'Преместени се # папки на серии.',
      }),
    emptyGone: (count) => `Отстранети празни папки: ${n(count)}.`,
    skippedFolders: (count) => `Оставени каде што се: ${folders(count)}`,
    unknownFolder: 'Папка',
    folderBecause: {
      already_exists: 'Таму веќе има нешто со ова име.',
      not_found: 'Папката веќе не постои.',
      plan_expired: 'Папката е изменета по проверката.',
      other_drive: 'Би отишла на друг диск – папките само се преместуваат, никогаш не се копираат.',
      move_failed: 'Папката не може да се премести.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `За распоредување: ${books(file)}${newFolders ? ` (ново: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `За замена: ${books(replace)}` : '',
        stay ? pick(stay, { one: 'Останува: # книга', other: 'Остануваат: # книги' }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# нов примерок се брише трајно од папката за увоз.',
        other: '# нови примероци се бришат трајно од папката за увоз.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# нов примерок се преместува во папката за дупликати.',
        other: '# нови примероци се преместуваат во папката за дупликати.',
      }),
    apply: {
      books: 'Изврши',
      regroup: 'Премести ги папките',
      back: 'Врати ги назад',
      folders: (count) => `Отстрани ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Распоредено: ${books(filed)}`,
        replaced ? `заменето: ${n(replaced)}` : '',
        discarded ? `отфрлено: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Отстрането: ${folders(count)}.`,
    foldersLeft: (count) =>
      pick(count, {
        one: '# папка веќе не е празна, па останува.',
        other: '# папки веќе не се празни, па остануваат.',
      }),
    stopped: 'Откажано – остатокот не е допрен.',
    coversLeft: (count) =>
      pick(count, {
        one: '# слика на корица не можеше да се премести со книгата.',
        other: '# слики на корици не можеа да се преместат со книгите.',
      }),
    skipped: (count) => `Оставени каде што се: ${books(count)}`,
    unknownBook: 'Книга',
    skippedBecause: {
      already_exists: 'Веќе има датотека со ова име.',
      duplicate_changed: 'Датотеката е изменета по проверката или сепак не е друг примерок.',
      other_drive: 'На друг диск е – датотеките само се преместуваат, никогаш не се копираат.',
    },
    toolbar: (percent) => (percent === null ? 'Распоредување…' : `Распоредување ${percent} %`),
  },

  duplicates: {
    find: 'Најди дупликати…',
    findTitle: 'Барање дупликати',
    intro: (category) =>
      `Бара книги во „${category}“ што ги има двапати: истата датотека, истиот том во друг скен, друга датотека или друг формат, или истото име.`,
    noCategory: 'Прво отворете категорија со книги.',
    stages: 'Што се бара',
    stageIdentical: 'Идентични датотеки (секогаш)',
    stageSimilar: 'Исти први страници во друга датотека или друг формат',
    stageScan: 'Истиот том во друг скен – ги споредува сите страници на веројатните кандидати',
    stageName: 'Исто име (Strip 01 / Strip 1) – предлог што вие го потврдувате',
    markSimilar:
      'Веднаш означи ги за отстранување примероците со исти страници (инаку само идентичните датотеки – другите ги потврдувате за секоја група)',
    markScan:
      'Означи и друг скен од истиот том ако се совпаѓаат барем 90 % од страниците (само во истата папка од највисоко ниво, никогаш оној со поголеми страници; црно-бело издание или друг јазик може да изгледаат исто)',
    scope: 'Каде се бара',
    scopeAll: (count) => `Целата категорија (${books(count)})`,
    scopePart: (name, count) => `Само „${name}“ (${books(count)})`,
    threshold: 'Колку мора да се слични првите страници',
    thresholds: { strict: 'Многу слични', normal: 'Нормално', loose: 'Приближно' },
    rulesTitle: 'Кој примерок останува',
    rulesHint: 'Одозгора надолу: одлучува првото правило по кое примероците се разликуваат.',
    rule: {
      complete: 'Без страници што недостасуваат',
      noCopyName: 'Име без ознака за копија',
      nameStyle: 'Претпочитаниот стил на имиња',
      format: 'Претпочитаниот формат',
      resolution: 'Поголеми страници (од 15 %)',
      noExtras: 'Без дополнителни страници на почетокот или крајот',
      pages: 'Повеќе страници',
      shortestPath: 'Пократка патека',
      largerFile: 'Поголема датотека',
      newest: 'Најновиот',
      oldest: 'Најстариот',
      hasComicInfo: 'Со ComicInfo',
      sameBytes: 'Првата од идентичните датотеки',
      preferred: 'Оној од библиотеката',
    },
    nameStyle: 'Стил на имиња',
    nameStyles: {
      underscores: 'Со долни црти (Asterix_01)',
      spaces: 'Со празни места (Asterix 01)',
    },
    ruleUp: (name) => `Помести „${name}“ нагоре`,
    ruleDown: (name) => `Помести „${name}“ надолу`,
    formatOrder: 'Формати, претпочитаниот на прво место',
    formatUp: (name) => `Дај му поголема предност на ${name}`,
    start: 'Барај',
    again: 'Барај повторно',
    pause: 'Паузирај',
    resume: 'Продолжи',
    cancel: 'Откажи',
    close: 'Затвори',
    show: (count) => `Прикажи ${groups(count)}`,
    phase: {
      listing: 'Се прави список на книгите…',
      hashing: 'Се споредуваат датотеките…',
      fingerprinting: 'Се споредуваат првите страници…',
      scanning: 'Се споредуваат сите страници на кандидатите…',
      grouping: 'Се средуваат резултатите…',
    },
    starting: 'Се стартува…',
    progressLabel: 'Напредок',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Паузирано',
    none: 'Не се најдени дупликати.',
    found: (g, b) => `Најдено: ${groups(g)} со ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`без проверка за иста содржина: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`неотворени: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['не се барани други скенови'] : []),
        ...(left.scanning ? [`неспоредени страница по страница: ${books(left.scanning)}`] : []),
      ];
      return `Пребарувањето е откажано – резултатот не е целосен${parts.length ? ` (${parts.join('; ')})` : ''}. Повторното пребарување продолжува оттаму.`;
    },
    duration: (time) => `Траење ${time}`,
    times: (no, of, time, left) =>
      `Фаза ${n(no)} од ${n(of)} · Траење ${time}${left === null ? '' : ` · уште ${left} во оваа фаза`}`,
    about: (minutes) => {
      if (minutes < 1) return 'помалку од една минута';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `околу ${m} мин.` : m === 0 ? `околу ${h} ч.` : `околу ${h} ч. ${m} мин.`;
    },
    truncatedNote: 'Повеќе од 200.000 книги – остатокот не е прегледан.',
    notComparable: (count) =>
      pick(count, {
        one: '# книга не можеше да се спореди по страниците (еднобојна насловна страница).',
        other: '# книги не можеа да се споредат по страниците (еднобојна насловна страница).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# книга не можеше да се спореди страница по страница (помалку од 5 страници, преголема или оштетена).',
        other:
          '# книги не можеа да се споредат страница по страница (помалку од 5 страници, преголеми или оштетени).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: '# книга не можеше да се прочита.',
        other: '# книги не можеа да се прочитаат.',
      }),
    cachePartly:
      'Пребарувањето не можеше да запамети сѐ што прочита – следното повторно ќе чита некои книги.',
    cacheNone: 'Пребарувањето не можеше да го зачува прочитаното – следното почнува од почеток.',
    toolbarDone: (g) => `Дупликати: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Дупликати…'
        : `Дупликати ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дупликати · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} за отстранување од ${groups(from)} (${bytes(size)})`,
    suggested: yourCall,
    groupPlan: (remove, open) =>
      `1 останува, ${n(remove)} за отстранување${open ? `, ${yourCall(open)}` : ''}`,
    undecided: (count) => `неодлучено: ${n(count)}`,
    groupsLabel: 'Групи',
    copiesLabel: (pos, count, kind) => `Група ${n(pos)} од ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'одлучено',
    groupUndecided: 'неодлучено',
    groupNothing: 'нема што да се отстрани',
    groupShown: 'само за увид',
    onlyShown: (count) => `${n(count)} само за увид`,
    kind: {
      identical: 'идентични',
      scan: 'ист том',
      similar: 'исти први страници',
      contained: 'едното содржано во другото',
      partial: 'делумно исти',
      name: 'исто име',
    },
    state: {
      keep: 'Останува',
      remove: 'Се отстранува',
      suggested: 'Дупликат? – вие одлучувате',
      same: 'Иста датотека (друго име)',
      open: 'Неодлучено',
      shown: 'Не е дупликат – само за увид',
    },
    reason: (rule) => `причина: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'ваш избор',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `внатре е ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} по страница`,
    brokenPages: (count) =>
      pick(count, { one: '# нечитлива страница', other: '# нечитливи страници' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медијана)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % од страниците ги има и во ${name === null ? 'примерокот што останува' : `„${name}“`}`,
    containedIn: (name) => `содржано во „${name}“`,
    contains: (name) => `содржи „${name}“`,
    samePages: 'сите страници се исти',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} само овде, ${AT[at]}`;
      if (mine === 0) {
        return `${pick(theirs, {
          one: 'овде недостасува # страница',
          other: 'овде недостасуваат # страници',
        })}, ${AT[at]}`;
      }
      if (mine === theirs) {
        return `${pick(mine, {
          one: '# страница се разликува',
          other: '# страници се разликуваат',
        })} ${AT[at]}`;
      }
      return `${pages(mine)} овде, ${n(theirs)} таму, ${AT[at]}`;
    },
    moreGaps: (count) => pick(count, { one: 'и уште # разлика', other: 'и уште # разлики' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'референцата' : `се разликува за ${d} од 64`),
    links: (count) =>
      pick(count, { one: '# име за оваа датотека', other: '# имиња за оваа датотека' }),
    keepThis: 'Задржи го овој',
    mark: 'Отстрани',
    unmark: 'Не отстранувај',
    read: 'Читај',
    applyRules: 'Примени ги правилата',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Расчисти…' : `Расчисти ${copies(count)} од ${groups(from)} (${bytes(size)})…`,
    more: 'Повеќе…',
    less: 'Помалку',
    advanced: 'Напредно: што се бара и кој примерок останува',
    script: 'Извези скрипта…',
    rules: 'Правила…',
    help: 'Enter задржува примерок, копчето за празно место го означува, а Delete ги расчистува означените примероци.',
    webNote:
      'Enter задржува примерок, а копчето за празно место го означува. Овој сервер нема папка за дупликати: извезете скрипта и извршете ја сами или одредете му папка (упатство за серверот, „Cleaning up duplicates“).',
    empty: 'Нема повеќе дупликати.',
    dedupeTitle: {
      trash: 'Расчистување на дупликатите',
      move: 'Преместување во папката за дупликати',
    },
    wayLegend: 'Каде',
    wayTrash: 'Во корпата за отпадоци',
    wayMove: 'Во папката за дупликати',
    wayFolder: (path) => `Папка: ${path}`,
    wayNoFolder: 'Сѐ уште не е избрана папка.',
    wayFolderHint:
      'Празна папка на истиот диск. Патеката во рамките на категоријата се задржува, скенирањето ја прескокнува оваа папка, а ја празните вие.',
    chooseFolder: 'Избери папка…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# книга не е вклучена',
        other: '# книги не се вклучени',
      })}: серверот преместува само примероци со исти бајти или со сосема исти страници.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# слика на корица покрај нив не можеше да се премести.',
        other: '# слики на корици покрај нив не можеа да се преместат.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} од ${groups(g)} ${pick(count, {
        one: 'се преместува',
        other: 'се преместуваат',
      })} ${TO[way]} (${bytes(size)}), заедно со сликите на кориците покрај нив. Секоја се проверува повторно непосредно пред тоа – датотека што е изменета по пребарувањето останува.`,
    dedupeKeep: 'останува',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# група без одлука останува каква што е.',
        other: '# групи без одлука остануваат какви што се.',
      }),
    dedupePartial:
      'Пребарувањето е откажано: меѓу книгите што не се прегледани можеби има подобар примерок.',
    dedupeConfirm: (count, way) => `Премести ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ништо не е преместено ${TO[way]}.`
        : `${pick(count, {
            one: 'Преместена е # книга',
            other: 'Преместени се # книги',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Откажано – остатокот останува каде што е.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# книга остана каде што е:',
        other: '# книги останаа каде што се:',
      }),
    scriptTitle: 'Извоз на скрипта за расчистување',
    scriptIntro: (count, size) =>
      `Shell-скрипта за ${copies(count)} (${bytes(size)}) што сами ја читате и ја извршувате таму каде што е библиотеката – Comic Commander никогаш не ја извршува. Секој чекор повторно ги проверува датотеките.`,
    scriptAction: 'Што прави скриптата',
    scriptMove: 'Ги преместува примероците во папка',
    scriptDelete: 'Ги брише примероците трајно',
    scriptTarget: 'Папка за примероците',
    scriptTargetHint:
      'Празна или веќе користена за ова, со патеката што важи таму каде што се извршува скриптата.',
    scriptReplace: 'Замени го почетокот на патеките',
    scriptReplaceHint:
      'Кога библиотеката има друго име таму каде што се извршува скриптата – во контејнер /comics, на хостот /mnt/user/Comics.',
    scriptFrom: 'Почеток овде',
    scriptTo: 'Почеток таму',
    scriptPreview: 'Први чекори',
    scriptPreviewing: 'Се создава преглед…',
    scriptMaking: 'Се создава скриптата…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# патека почнува поинаку и останува непроменета.',
        other: '# патеки почнуваат поинаку и остануваат непроменети.',
      }),
    scriptLeftOut: (count) =>
      `Изоставено: ${copies(count)} – имиња со контролни знаци не може да стојат во скрипта.`,
    scriptSave: 'Зачувај…',
    scriptDownload: 'Преземи',
    scriptStore: 'Зачувај на серверот',
    scriptCopy: 'Копирај',
    scriptSaved: (name) => `Зачувано: ${name}. Извршете ја со: sh <датотека>`,
    scriptStored: (path) =>
      `Зачувано: ${path} – тоа е патеката во контејнерот; на хостот погледнете во папката мапирана на /config. Таму извршете ја со: sh <датотека>`,
    scriptCopied: 'Копирано.',
    scriptNotCopied: 'Копирањето не успеа – користете ја датотеката.',
  },
};

export default texts;
