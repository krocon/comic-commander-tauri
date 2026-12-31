import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('be');

const books = (count: number) =>
  pick(count, { one: '# кніга', few: '# кнігі', many: '# кніг', other: '# кнігі' });
/** «замяніць 1 кнігу». */
const booksAcc = (count: number) =>
  pick(count, { one: '# кнігу', few: '# кнігі', many: '# кніг', other: '# кнігі' });
/** «для 3 кніг». */
const booksGen = (count: number) =>
  pick(count, { one: '# кнігі', few: '# кніг', many: '# кніг', other: '# кнігі' });
const folders = (count: number) =>
  pick(count, { one: '# папка', few: '# папкі', many: '# папак', other: '# папкі' });
const foldersAcc = (count: number) =>
  pick(count, { one: '# папку', few: '# папкі', many: '# папак', other: '# папкі' });
const pages = (count: number) =>
  pick(count, {
    one: '# старонка',
    few: '# старонкі',
    many: '# старонак',
    other: '# старонкі',
  });
const pagesGen = (count: number) =>
  pick(count, { one: '# старонкі', few: '# старонак', many: '# старонак', other: '# старонкі' });
const groups = (count: number) =>
  pick(count, { one: '# група', few: '# групы', many: '# груп', other: '# групы' });
const groupsAcc = (count: number) =>
  pick(count, { one: '# групу', few: '# групы', many: '# груп', other: '# групы' });
/** «з 3 груп». */
const groupsGen = (count: number) =>
  pick(count, { one: '# групы', few: '# груп', many: '# груп', other: '# групы' });
const copies = (count: number) =>
  pick(count, { one: '# копія', few: '# копіі', many: '# копій', other: '# копіі' });
const copiesAcc = (count: number) =>
  pick(count, { one: '# копію', few: '# копіі', many: '# копій', other: '# копіі' });
const newCopies = (count: number) =>
  pick(count, {
    one: '# новая копія',
    few: '# новыя копіі',
    many: '# новых копій',
    other: '# новай копіі',
  });

/** The preposition „у“ after `text`: „ў“ after a vowel. */
const into = (text: string) => `${text} ${/[аеёіоуыэюя]$/.test(text) ? 'ў' : 'у'}`;

const ago = (ms: number, now: number) => {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'толькі што';
  if (minutes < 60) return `${minutes} хв таму`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} гадз таму` : dateTime(ms);
};

const reveal = () => {
  switch (fileManager()) {
    case 'finder':
      return 'Паказаць у Finder';
    case 'explorer':
      return 'Паказаць у Правадніку';
    default:
      return 'Паказаць у файлавым менеджары';
  }
};

const PLACE = { trash: 'сметніцу', move: 'папку дублікатаў' };
const AT = { start: 'у пачатку', middle: 'у сярэдзіне', end: 'у канцы' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Катэгорыя ${i + 1}`]),
    ),
    'app.palette': 'Палітра каманд…',
    'app.manageCategories': 'Кіраваць катэгорыямі…',
    'app.importConfig': 'Імпартаваць старую канфігурацыю…',
    'app.generateThumbs': 'Стварыць мініяцюры…',
    'app.findDuplicates': 'Знайсці дублікаты…',
    'app.showDuplicates': 'Паказаць дублікаты',
    'app.importBooks': 'Імпартаваць новыя коміксы…',
    'app.groupBooks': 'Згрупаваць асобныя коміксы…',
    'app.regroupBooks': 'Перагрупаваць коміксы…',
    'app.removeEmptyFolders': 'Выдаліць пустыя папкі…',
    'app.settings': 'Налады…',
    'app.defaultApp': 'Зрабіць стандартнай праграмай для коміксаў…',
    'app.about': 'Пра Comic Commander',
    'app.quit': 'Выйсці',
    'app.rescan': 'Перасканаваць катэгорыю',
    'app.focusMenu': 'Радок меню',
    'view.focusFilter': 'Фільтр',
    'view.mode.flat': 'Выгляд: усе кнігі',
    'view.mode.series': 'Выгляд: серыі',
    'view.mode.folders': 'Выгляд: папкі',
    'view.look.grid': 'Адлюстраванне: сетка',
    'view.look.shelf': 'Адлюстраванне: паліца',
    'view.look.toggle': 'Пераключыць: сетка / паліца',
    'view.sizeUp': 'Павялічыць вокладкі',
    'view.sizeDown': 'Паменшыць вокладкі',
    'view.sort.path': 'Сартаванне: папка і назва',
    'view.sort.name': 'Сартаванне: назва файла',
    'view.sort.series': 'Сартаванне: серыя і нумар',
    'view.sort.date': 'Сартаванне: спачатку новыя',
    'view.sort.size': 'Сартаванне: спачатку вялікія',
    'view.toTop': 'У пачатак',
    'view.toBottom': 'У канец',
    'grid.left': 'Курсор улева',
    'grid.right': 'Курсор управа',
    'grid.up': 'Курсор уверх',
    'grid.down': 'Курсор уніз',
    'grid.pageUp': 'На экран уверх',
    'grid.pageDown': 'На экран уніз',
    'grid.home': 'Першая кніга',
    'grid.end': 'Апошняя кніга',
    'grid.read': 'Чытаць',
    'grid.menu': 'Дзеянні з кнігай…',
    'grid.escape': 'Скінуць фільтр',
    'grid.levelUp': 'На ўзровень вышэй',
    'book.openExternal': 'Адкрыць у стандартнай праграме',
    'book.download': 'Спампаваць',
    'book.reveal': reveal(),
    'book.filterSeries': 'Паказаць толькі гэту серыю',
    'book.openFolder': 'Адкрыць папку',
    'book.copyPath': 'Скапіраваць шлях',
    'reader.next': 'Наступная старонка',
    'reader.prev': 'Папярэдняя старонка',
    'reader.right': 'Старонка справа',
    'reader.left': 'Старонка злева',
    'reader.first': 'Першая старонка',
    'reader.last': 'Апошняя старонка',
    'reader.rightEnd': 'Крайняя старонка справа',
    'reader.leftEnd': 'Крайняя старонка злева',
    'reader.toggleMode': 'Па адной старонцы / стужкай',
    'reader.zoom.width': 'Па шырыні',
    'reader.zoom.height': 'Па вышыні',
    'reader.zoom.page': 'Уся старонка',
    'reader.zoom.full': 'Сапраўдны памер',
    'reader.zoom.next': 'Наступны рэжым маштабу',
    'reader.zoom.prev': 'Папярэдні рэжым маштабу',
    'reader.zoomIn': 'Павялічыць',
    'reader.zoomOut': 'Паменшыць',
    'reader.toggleZoomSlider': 'Паказваць паўзунок маштабу',
    'reader.rotateLeft': 'Павярнуць улева',
    'reader.rotateRight': 'Павярнуць управа',
    'reader.toggleToolbar': 'Замацаваць панэль інструментаў',
    'reader.toggleRtl': 'Справа налева (манга)',
    'reader.fullscreen': 'На ўвесь экран',
    'reader.nextBook': 'Наступная кніга',
    'reader.prevBook': 'Папярэдняя кніга',
    'reader.close': 'Назад да вокладак',
  },

  errors: {
    not_found: 'Папка не існуе.',
    permission_denied: 'Доступ забаронены.',
    not_a_directory: 'Гэта не папка.',
    invalid_path: 'Увядзіце абсалютны шлях (або шлях, які пачынаецца з ~).',
    no_home_directory: 'Не ўдалося вызначыць вашу хатнюю папку.',
    io: 'Не ўдалося прачытаць папку.',
    invalid_categories: 'Не ўдалося захаваць катэгорыі — праверце ўведзеныя даныя.',
    invalid_legacy_config: 'Гэты файл не з’яўляецца канфігурацыяй старога Comic Commander.',
    unknown_category: 'Гэтай катэгорыі больш няма.',
    archive_error: 'Кніга пашкоджана, або яе фармат немагчыма прачытаць.',
    archive_too_large: 'Кніга занадта вялікая, каб адкрыць яе бяспечна.',
    archive_encrypted: 'Кніга зашыфравана.',
    unsupported_format: 'Гэты фармат кніг пакуль не падтрымліваецца.',
    unsupported_image: 'Немагчыма прачытаць відарыс.',
    no_image: 'У кнізе няма відарысаў.',
    timeout: 'Чытанне кнігі заняло занадта шмат часу.',
    busy: 'Зараз выконваецца занадта шмат заданняў — паспрабуйце яшчэ раз.',
    unknown_book: 'Гэтай кнігі больш няма ў спісе — пераскануйце катэгорыю.',
    program_not_found: 'Не ўдалося запусціць файлавы менеджар.',
    job_running: 'Гэта заданне ўжо выконваецца.',
    invalid_menu: 'Не ўдалося пабудаваць меню.',
    outside_library: 'Папка павінна быць у бібліятэцы сервера.',
    invalid_settings: 'Гэты файл не змяшчае экспартаваных налад Comic Commander.',
    duplicate_changed:
      'Файл змяніўся пасля пошуку або ўсё ж не з’яўляецца дакладнай копіяй — ён застаўся на месцы.',
    trash_failed: 'Не ўдалося перамясціць файл у сметніцу.',
    already_exists: 'У папцы дублікатаў ужо ёсць файл з такой назвай.',
    other_drive:
      'Папка дублікатаў знаходзіцца на іншым дыску, а файлы толькі перамяшчаюцца і ніколі не капіруюцца.',
    read_only: 'Бібліятэка даступная толькі для чытання: нічога нельга перамясціць.',
    move_failed: 'Не ўдалося перамясціць файл.',
    invalid_move_dir:
      'Гэта папка не падыходзіць для дублікатаў. Выберыце пустую папку (або тую, што выкарыстоўвалася раней), якая не з’яўляецца катэгорыяй і не змяшчае катэгорый.',
    invalid_import_dir:
      'Папку імпарту на серверы нельга выкарыстаць: яна павінна існаваць, быць даступнай для запісу і не змяшчаць катэгорый.',
    plan_expired: 'Гэты план састарэў — праверце яшчэ раз.',
    old_set_aside:
      'Старая кніга ляжыць у папцы дублікатаў: новая не змагла заняць яе месца, а вярнуць старую не ўдалося.',
    moved_partly:
      'Удалося перамясціць толькі частку папкі, астатняе ляжыць на старым месцы. Праверце абедзве папкі.',
    exports_full: 'Папка для скрыптоў на серверы запоўнена — выдаліце з яе старыя.',
    export_too_large: 'Скрыпт будзе занадта вялікім. Спачатку прыбярыце частку копій.',
    invalid_export: 'Увядзіце абсалютныя шляхі, напрыклад /mnt/user/Comics.',
    backend_unavailable: 'Серверная частка не адказвае.',
    unknown: 'Нешта пайшло не так.',
  },

  settings: {
    title: 'Налады',
    search: 'Пошук у наладах',
    searchPlaceholder: 'Пошук…',
    sectionsLabel: 'Раздзелы',
    sections: {
      general: 'Агульныя',
      grid: 'Вокладкі',
      reader: 'Чытанне',
      thumbs: 'Мініяцюры',
      storage: 'Кэш',
      file: 'Экспарт і імпарт',
    },
    results: (count) =>
      pick(count, {
        one: 'Знойдзена # налада',
        few: 'Знойдзены # налады',
        many: 'Знойдзена # налад',
        other: 'Знойдзена # налады',
      }),
    noResults: 'Адпаведных налад няма.',
    labels: {
      'general.language': 'Мова',
      'appearance.theme': 'Каляровая схема',
      'grid.titles': 'Паказваць назву файла пад кожнай вокладкай',
      'grid.look': 'Адлюстраванне новай катэгорыі',
      'grid.size': 'Памер вокладак у новай катэгорыі',
      'reader.mode': 'Старонкі',
      'reader.zoom': 'Маштаб',
      'reader.rtl': 'Чытаць справа налева (манга)',
      'reader.preload': 'Загружаць старонак загадзя',
      'reader.zoomSlider': 'Паказваць паўзунок маштабу',
      'reader.toolbarPinned': 'Замацаваць панэль інструментаў',
      'thumbs.auto': 'Ствараць адсутныя вокладкі пасля кожнага сканавання',
      'thumbs.threads': 'Патокі для стварэння мініяцюр',
      'covers.readSidecars': 'Выкарыстоўваць мініяцюры побач з кнігамі',
      'covers.writeSidecars': 'Захоўваць новыя вокладкі побач з кнігамі',
      'covers.cacheLimitMb': 'Кэш вокладак, не больш (МБ)',
      'reader.cacheLimitMb': 'Распакаваныя старонкі, не больш (МБ)',
    },
    hints: {
      'general.language': 'Змяняецца адразу, без перазапуску.',
      'appearance.theme':
        '«Цёмная» — схема старога Comic Commander; «Папера» і «Туш» створаны для коміксаў.',
      'grid.titles': '',
      'grid.look': 'Катэгорыі, якія вы ўжо адкрывалі, захоўваюць сваё адлюстраванне.',
      'grid.size': 'Катэгорыі, якія вы ўжо адкрывалі, захоўваюць свой памер.',
      'reader.mode': 'Па адной старонцы або ўсе старонкі адна пад адной.',
      'reader.zoom': 'Як старонка ўпісваецца ў акно. Маштаб, выбраны падчас чытання, запамінаецца.',
      'reader.rtl':
        'Кнігі, для якіх гэта пазначана ў ComicInfo, у любым выпадку чытаюцца справа налева.',
      'reader.preload': 'Чым больш старонак, тым хутчэй яны гартаюцца і тым больш патрэбна памяці.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Працуе непрыкметна ў фоне. Калі выключыць, гэта зберажэ зарад акумулятара і не разбудзіць NAS.',
      'thumbs.threads':
        '0 — колькасць падбіраецца пад гэты камп’ютар (не больш за 4). Пры большым значэнні адначасова ствараецца столькі ж вокладак: патрэбна больш памяці, а на адным жорсткім дыску гэта можа быць павольней.',
      'covers.readSidecars':
        'Файлы накшталт «Том 1.jpg» або «Том 1_xl.jpg», якія пакінуў там стары Comic Commander.',
      'covers.writeSidecars':
        'Стандартна выключана: Comic Commander нічога не запісвае ў вашы папкі з коміксамі. Калі ўключыць, кожная новая вокладка захоўваецца і побач са сваёй кнігай («Том 1.cbz.jpg»); наяўныя файлы ніколі не замяняюцца.',
      'covers.cacheLimitMb': 'Калі кэш запоўнены, першымі выдаляюцца самыя старыя вокладкі.',
      'reader.cacheLimitMb':
        'Старонкі кніг 7z і суцэльных архіваў RAR распакоўваюцца для чытання адзін раз.',
    },
    options: {
      'general.language': { system: 'Як у сістэме' },
      'appearance.theme': {
        dark: 'Цёмная',
        light: 'Светлая',
        system: 'Як у сістэме',
        paper: 'Папера',
        ink: 'Туш',
      },
      'grid.look': { grid: 'Сетка', shelf: 'Паліца' },
      'grid.size': {
        category: 'Стандартны для катэгорыі',
        smallest: 'Найменшы',
        largest: 'Найбольшы',
      },
      'reader.mode': { single: 'Па адной', continuous: 'Стужкай' },
      'reader.zoom': {
        width: 'Па шырыні',
        height: 'Па вышыні',
        page: 'Уся старонка',
        full: 'Сапраўдны памер',
        custom: 'Свой маштаб',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'зменена',
    resetSection: 'Скінуць гэты раздзел',
    resetAll: 'Скінуць усе налады',
    resetAllQuestion: 'Вярнуць усім наладам стандартныя значэнні?',
    reset: 'Скінуць',
    cancel: 'Скасаваць',
    close: 'Закрыць',
    usageTitle: 'Занята',
    usageLoading: 'Падлік…',
    coverUsage: (files, size) =>
      `Вокладкі: ${pick(files, {
        one: '# файл',
        few: '# файлы',
        many: '# файлаў',
        other: '# файла',
      })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Распакаваныя старонкі: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Ачысціць кэш вокладак',
    clearPages: 'Выдаліць распакаваныя старонкі',
    cleared: 'Кэш ачышчаны.',
    clearFailed: 'Не ўдалося ачысціць кэш.',
    clearWhileJob: 'Не зараз — ствараюцца мініяцюры.',
    defaultAppTitle: 'Стандартная праграма для коміксаў',
    defaultAppIntroDirect:
      'Адкрываць файлы коміксаў (.cbz, .cbr, .cb7, .cbt) падвойным націсканнем адразу ў Comic Commander.',
    defaultAppIntroWindows:
      'Зарэгістраваць Comic Commander для файлаў коміксаў (.cbz, .cbr, .cb7, .cbt). Калі фармат у Windows ужо звязаны з іншай праграмай, для пацвярджэння адкрыюцца параметры Windows.',
    defaultAppUnavailable:
      'Зрабіць праграму стандартнай можна толькі ва ўсталяванай версіі (не ў лакальнай зборцы для распрацоўкі).',
    defaultAppFormatsLabel: 'Фарматы коміксаў',
    defaultAppLoading: 'Праверка бягучай стандартнай праграмы…',
    defaultAppLoadFailed: 'Не ўдалося праверыць бягучую стандартную праграму.',
    defaultAppIsDefault: 'Стандартная праграма',
    defaultAppOther: (app) => `Зараз: ${app}`,
    defaultAppNotDefault: 'Не зададзена',
    defaultAppUnknown: 'Невядома',
    defaultAppAllSet: 'Comic Commander — стандартная праграма для ўсіх фарматаў коміксаў.',
    defaultAppApplyAll: 'Ужыць да ўсіх фарматаў коміксаў',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Ужыць да # выбранага фармату',
        few: 'Ужыць да # выбраных фарматаў',
        many: 'Ужыць да # выбраных фарматаў',
        other: 'Ужыць да # выбранага фармату',
      }),
    defaultAppOpenSettings: 'Змяніць у параметрах Windows…',
    defaultAppSelectAll: 'Выбраць усе',
    defaultAppRefresh: 'Праверыць яшчэ раз',
    defaultAppApplied:
      'Цяпер Comic Commander — стандартная праграма для выбраных фарматаў коміксаў.',
    defaultAppOpenedSettings:
      'Зарэгістравана. Пацвердзіце фарматы коміксаў у параметрах Windows — стан абновіцца, калі вы вернецеся.',
    defaultAppCancelled: 'Скасавана — стандартная праграма не зменена.',
    defaultAppPartial: (failed) => `Некаторыя фарматы не ўдалося змяніць (${failed}).`,
    defaultAppFailed: (reason) => `Не ўдалося змяніць стандартную праграму: ${reason}`,
    fileIntro:
      'Усе налады адным файлам — на памяць або для іншага камп’ютара. Катэгорыі і пазіцыі чытання ў яго не ўваходзяць.',
    fileIntroWeb:
      'Усе налады адным файлам. У браўзеры мова, колеры і параметры чытання адносяцца да гэтай прылады, а абмежаванні кэша — да сервера.',
    export: 'Экспартаваць…',
    import: 'Імпартаваць…',
    exported: (name) => `Захавана як ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Імпартавана # налада.',
        few: 'Імпартаваны # налады.',
        many: 'Імпартавана # налад.',
        other: 'Імпартавана # налады.',
      }),
    importReplaces: 'Пры імпарце бягучыя налады замяняюцца.',
    chooseFile: 'Файл налад',
    warning: {
      broken: (file) =>
        `Файл налад быў пашкоджаны, ён захаваны асобна${file ? ` (${file})` : ''}. Выкарыстоўваюцца стандартныя значэнні.`,
      unreadable: 'Не ўдалося прачытаць налады. Змены не захоўваюцца.',
      newer_version: 'Налады запісаны навейшай версіяй. Змены не захоўваюцца.',
      invalid_value: (key) => `Недапушчальнае значэнне прапушчана (${key}).`,
      unknown_dropped: 'Невядомая налада прапушчана.',
      not_imported:
        '«Захоўваць новыя вокладкі побач з кнігамі» ніколі не бярэцца з файла — уключыце гэту наладу тут, калі яна вам патрэбна.',
      other: 'Узнікла праблема з наладамі.',
    },
    saveFailed: (reason) => `Не ўдалося захаваць налады: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Катэгорыя',
    noCategory: 'Няма катэгорыі',
    manage: 'Кіраваць катэгорыямі…',
    importOld: 'Імпартаваць старую канфігурацыю…',
    rescan: 'Перасканаваць',
    cancel: 'Скасаваць',
    listLabel: 'Коміксы',
    books,
    updated: (ms, now) => `абноўлена ${ago(ms, now)}`,
    refreshing: 'абнаўленне…',
    stopInfo: 'Спыніць чытанне ComicInfo (працягнецца пры наступным сканаванні)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'З кніг счытваюцца серыя, нумар і аўтары (ComicInfo.xml) — ' +
      (left === null ? 'колькі часу засталося, пакуль невядома' : `засталося ${left}`),
    scanning: (count, dirs) =>
      `Сканаванне… ${into(books(count))} ${pick(dirs, {
        one: '# папцы',
        few: '# папках',
        many: '# папках',
        other: '# папкі',
      })}`,
    cancelled: (count) => `Сканаванне скасавана — пакуль знойдзена: ${books(count)}`,
    unreachable: (ms) => `Папка недаступная — паказаны стан на ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# папка-спасылка прапушчана',
        few: '# папкі-спасылкі прапушчаны',
        many: '# папак-спасылак прапушчана',
        other: '# папкі-спасылкі прапушчана',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# папка не чытаецца',
        few: '# папкі не чытаюцца',
        many: '# папак не чытаюцца',
        other: '# папкі не чытаецца',
      }),
    truncated: 'Занадта шмат кніг — у спісе толькі першыя 500 000.',
    noBooks: (exts) => `У гэтай папцы няма кніг ${exts.join(' ')}.`,
    firstStartTitle: 'Катэгорый пакуль няма',
    firstStartText:
      'Катэгорыя — гэта папка з коміксамі; яна скануецца разам з усімі ўкладзенымі папкамі. Можна дадаць некалькі катэгорый.',
    createCategory: 'Стварыць катэгорыю…',
    useComics: (dir) => `Выкарыстаць ${dir}`,
    editCategory: 'Змяніць катэгорыю…',
    configBroken: 'Файл катэгорый быў пашкоджаны, ён захаваны асобна.',
    serverRestarted: 'Сервер быў перазапушчаны — вокладкі і старонкі тут састарэлі.',
    reload: 'Абнавіць',
    settingsProblem: 'Узнікла праблема з наладамі.',
    openSettings: 'Адкрыць налады…',
  },

  grid: {
    gridLabel: 'Коміксы',
    filter: 'Фільтр',
    filterPlaceholder: 'Фільтр  (+ёсць  -няма  "фраза")',
    filterHint:
      'Словы: хаця б адно з іх. +слова павінна быць, -слова быць не павінна. "некалькі слоў" (або \'…\'): менавіта ў такім парадку запар.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Скінуць фільтр',
    thumbSize: 'Памер вокладак',
    sort: 'Сартаванне',
    sortModes: {
      path: 'Папка і назва',
      name: 'Назва файла',
      series: 'Серыя і нумар',
      date: 'Спачатку новыя',
      size: 'Спачатку вялікія',
    },
    views: { flat: 'Усе кнігі', series: 'Серыі', folders: 'Папкі' },
    viewLabel: 'Выгляд',
    looks: { grid: 'Сетка', shelf: 'Паліца' },
    lookLabel: 'Адлюстраванне',
    topOf: { flat: '', series: 'Усе серыі', folders: 'Усе папкі' },
    levelNav: 'Узровень',
    groupLabel: (kind, name, count, total, read) => {
      const volumes =
        kind === 'series'
          ? count === total
            ? pick(total, { one: '# том', few: '# тамы', many: '# тамоў', other: '# тома' })
            : pick(total, { one: '# тома', few: '# тамоў', many: '# тамоў', other: '# тома' })
          : count === total
            ? books(total)
            : booksGen(total);
      return `${kind === 'series' ? 'Серыя' : 'Папка'} ${name}, ${
        count === total ? volumes : `${n(count)} з ${volumes}`
      }${read ? `, прачытана: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Дзеянні: ${name}`,
    openGroup: 'Адкрыць',
    readGroup: 'Чытаць першую непрачытаную',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'назва', folder: 'папка' },
    toTop: 'У пачатак',
    toBottom: 'У канец',
    noMatch: 'Ніводная кніга не адпавядае фільтру.',
    focused: (name, pos, count) => `${name}, ${n(pos)} з ${n(count)}`,
    bookMenu: (name) => `Дзеянні: ${name}`,
    read: 'Чытаць',
    openExternal: 'Адкрыць у стандартнай праграме',
    download: 'Спампаваць',
    reveal: reveal(),
    filterSeries: 'Паказаць толькі гэту серыю',
    openFolder: 'Адкрыць папку',
    copyPath: 'Скапіраваць шлях',
    copied: 'Шлях скапіраваны.',
    notCopied: 'Не ўдалося скапіраваць шлях — браўзер дазваляе гэта толькі праз HTTPS.',
  },

  reader: {
    back: 'Назад да вокладак',
    backKey: 'Esc',
    page: (no, count) => `Старонка ${no} з ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Перайсці да старонкі',
    loading: 'Кніга адкрываецца…',
    unpacking: 'Распакоўка…',
    modeSingle: 'Па адной старонцы (S)',
    modeContinuous: 'Стужкай (S)',
    zoom: 'Маштаб',
    zoomMode: 'Рэжым маштабу',
    fitWidth: 'Па шырыні',
    fitHeight: 'Па вышыні',
    fitPage: 'Уся старонка',
    fullSize: 'Сапраўдны памер',
    fullSizeIcon: '1:1',
    custom: 'Свой маштаб',
    zoomSlider: 'Паказваць паўзунок маштабу',
    percent: (p) => `${p} %`,
    rotateLeft: 'Павярнуць улева',
    rotateRight: 'Павярнуць управа',
    toolbarPinned: 'Замацаваць панэль інструментаў',
    zoomIs: (label) => `Маштаб: ${label}`,
    rotated: (deg) => `Павернута на ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Справа налева (M)',
    mangaFromInfo: 'Справа налева — так пазначана ў кнізе (ComicInfo) (M)',
    fullscreen: 'На ўвесь экран (F11)',
    nextBook: 'Наступная кніга (])',
    prevBook: 'Папярэдняя кніга ([)',
    pageFailed: 'Немагчыма паказаць гэту старонку.',
    retry: 'Паўтарыць',
    bookFailed: 'Немагчыма прачытаць гэту кнігу.',
    openExternal: 'Адкрыць у стандартнай праграме',
    download: 'Спампаваць',
    readerLabel: (name) => `Чытанне: ${name}`,
    firstOfList: 'Гэта першая кніга ў спісе.',
    lastOfList: 'Гэта апошняя кніга ў спісе.',
  },

  menus: {
    menuBar: 'Меню',
    file: 'Файл',
    view: 'Выгляд',
    category: 'Катэгорыя',
    read: 'Чытанне',
    help: 'Даведка',
    order: 'Сартаванне',
    zoom: 'Маштаб',
    paletteTitle: 'Палітра каманд',
    palettePlaceholder: 'Увядзіце каманду…',
    paletteEmpty: 'Адпаведных каманд няма.',
    aboutTitle: 'Пра Comic Commander',
    aboutText:
      'Браўзер коміксаў для CBZ, CBR, CB7, CBT і PDF: вокладкі сеткай і ўбудаваны рэжым чытання.',
    version: 'Версія',
    platform: 'Платформа',
    license: 'Ліцэнзія',
    licenseText: 'MIT',
    components: 'Кампаненты',
    componentsText:
      'Кампаненты з адкрытым зыходным кодам і іх ліцэнзіі: THIRD-PARTY-NOTICES.txt (пастаўляецца з праграмай)',
    source: 'Зыходны код',
    close: 'Закрыць',
  },

  categories: {
    manageTitle: 'Кіраванне катэгорыямі',
    listLabel: 'Катэгорыі',
    untitled: '(новая катэгорыя)',
    add: 'Дадаць',
    remove: 'Выдаліць',
    moveUp: 'Вышэй',
    moveDown: 'Ніжэй',
    importOld: 'Імпартаваць старую канфігурацыю…',
    title: 'Назва',
    titlePlaceholder: 'Калі пуста — назва папкі',
    folder: 'Папка',
    folderPlaceholder: '/шлях/да/коміксаў або ~/Comics',
    folderPlaceholderWeb: 'Папка на серверы, напрыклад /comics',
    choose: 'Выбраць…',
    extensions: 'Тыпы файлаў',
    icon: 'Значок',
    sizes: 'Памеры мініяцюр',
    width: 'Шырыня',
    height: 'Вышыня',
    suffix: 'Суфікс файлаў',
    suffixHint:
      'Суфікс старых файлаў мініяцюр побач з кнігамі, напрыклад «_xl» для «Том 1_xl.jpg».',
    defaultSize: 'Стандартны',
    addSize: 'Дадаць памер',
    removeSize: 'Выдаліць памер',
    initialFilter: 'Пачатковы фільтр',
    initialFilterHint: 'Ужываецца, калі катэгорыю адкрываюць упершыню.',
    empty:
      'Катэгорый пакуль няма. Дадайце новую або імпартуйце канфігурацыю старога Comic Commander.',
    save: 'Захаваць',
    cancel: 'Скасаваць',
    discardQuestion: 'Закрыць без захавання змен?',
    discard: 'Не захоўваць',
    keepEditing: 'Рэдагаваць далей',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Выберыце папку.';
        case 'no_extension':
          return 'Выберыце хаця б адзін тып файлаў.';
        case 'no_size':
          return 'Патрэбны хаця б адзін памер мініяцюр.';
        case 'too_many_sizes':
          return 'Не больш за пяць памераў мініяцюр.';
        case 'size_out_of_range':
          return 'Памеры павінны быць цэлымі лікамі ад 32 да 2000 px.';
        case 'bad_suffix':
          return 'Суфікс не можа змяшчаць / \\ : і быць даўжэйшым за 20 сімвалаў.';
      }
    },
    importTitle: 'Імпарт старой канфігурацыі',
    importIntro: (file) => `Катэгорыі, знойдзеныя ў ${file}:`,
    importNone: 'У файле няма прыдатных катэгорый.',
    importColTitle: 'Назва',
    importColFolder: 'Папка',
    importColTypes: 'Тыпы файлаў',
    importColSizes: 'Памеры',
    importColNotes: 'Заўвагі',
    importSkipped: 'Не імпартавана:',
    importAdd: 'Дадаць выбраныя',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Папка не знойдзена (усё роўна імпартавана).';
        case 'unsupported_extension':
          return `Тып файлаў ${note.detail ?? ''} не падтрымліваецца.`;
        case 'duplicate':
          return 'Ужо існуе.';
        case 'invalid_dims':
          return `Памер ${note.detail ?? ''} па-за межамі 32–2000 px.`;
        case 'invalid_dir':
          return 'Шлях да папкі не абсалютны.';
        case 'no_extension':
          return 'Няма тыпаў файлаў, якія падтрымліваюцца.';
        case 'too_many':
          return 'Дасягнута мяжа ў 50 катэгорый.';
      }
    },
  },

  folders: {
    label: 'Папкі на серверы',
    roots: 'Бібліятэка',
    listLabel: (path) => `Папкі ў ${path}`,
    up: 'На папку вышэй',
    open: 'Адкрыць',
    use: 'Выбраць гэту папку',
    close: 'Закрыць',
    loading: 'Загрузка…',
    empty: 'Тут няма папак.',
    truncated: 'Паказаны толькі першыя 2000 папак.',
  },

  jobs: {
    thumbsTitle: 'Стварэнне мініяцюр',
    thumbsIntro:
      'Стварае адсутныя вокладкі ўсіх памераў, каб сетка пракручвалася без затрымак. Праграмай можна карыстацца і далей, а гэта акно — закрыць.',
    scope: 'Катэгорыі',
    allCategories: 'Усе катэгорыі',
    start: 'Пачаць',
    pause: 'Прыпыніць',
    resume: 'Працягнуць',
    cancel: 'Скасаваць',
    close: 'Закрыць',
    again: 'Запусціць яшчэ раз',
    counting: (found, existing) => `Падлік… не хапае: ${n(found)}, ужо ёсць: ${n(existing)}`,
    progressLabel: 'Ход выканання',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Створана',
    skipped: 'Без відарыса',
    errors: 'Памылкі',
    elapsed: 'Прайшло',
    remaining: 'Засталося',
    current: 'Зараз',
    paused: 'Прыпынена',
    doneMessage: (count) =>
      pick(count, {
        one: 'Створана # мініяцюра.',
        few: 'Створаны # мініяцюры.',
        many: 'Створана # мініяцюр.',
        other: 'Створана # мініяцюры.',
      }),
    cancelledMessage: (count) =>
      `Скасавана — ${pick(count, {
        one: 'створана # мініяцюра',
        few: 'створаны # мініяцюры',
        many: 'створана # мініяцюр',
        other: 'створана # мініяцюры',
      })}.`,
    nothingToDo: 'Усе вокладкі ўжо ёсць.',
    errorListTitle: (count) => `Кнігі з памылкамі (${n(count)})`,
    toolbar: (percent) => `Мініяцюры ${percent} %`,
    toolbarCounting: 'Мініяцюры: падлік…',
    menuItem: 'Стварыць мініяцюры…',
  },

  filing: {
    title: {
      imports: 'Імпарт новых коміксаў',
      loose: 'Групаванне асобных коміксаў',
      empty: 'Выдаленне пустых папак',
      regroup: 'Перагрупаванне коміксаў',
    },
    intro: {
      imports: 'Праглядае кнігі ў папцы імпарту і прапануе месца для кожнай.',
      loose:
        'Шукае кнігі, якія ляжаць побач з папкамі бібліятэкі або па адным томе ў асобнай папцы («Гадзіла 01», «Гадзіла 02»), і прапануе для іх агульную папку.',
      empty: 'Шукае папкі, у якіх няма ніводнага файла.',
      regroup:
        'Змяняе структуру папак серый. Папкі перамяшчаюцца цалкам, з усім змесцівам; іх назвы захоўваюцца.',
    },
    nothingChanges: 'Без вашага пацвярджэння нічога не зменіцца.',
    importFolder: (dir) => `Папка імпарту: ${dir}`,
    look: 'Праверыць',
    lookAgain: 'Праверыць яшчэ раз',
    lookCancelled: 'Скасавана — нічога не зменена.',
    keptPlan:
      'Гэты план складзены да загрузкі старонкі. Праверце яшчэ раз, каб улічыць навейшыя кнігі.',
    step: {
      listing: 'Складанне спіса кніг…',
      reading: 'Чытанне новых кніг…',
      comparing: 'Параўнанне з бібліятэкай…',
      planning: 'Выбар папак…',
      folders: 'Пошук пустых папак…',
      filing: 'Перамяшчэнне…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} з ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Ход выканання',
    paused: 'Прыпынена',
    pause: 'Прыпыніць',
    resume: 'Працягнуць',
    cancel: 'Скасаваць',
    close: 'Закрыць',
    nothing: {
      imports: 'У папцы імпарту няма кніг.',
      loose: 'Усе кнігі ляжаць у папках бібліятэкі.',
      empty: 'Пустых папак няма.',
      regroup: 'Усе папкі серый ужо размешчаны ў гэтай структуры.',
    },
    layoutLabel: 'Новыя папкі',
    layout: {
      auto: 'Як у бібліятэцы',
      letters2: 'а/аб/Серыя',
      letters1: 'а/Серыя',
      series: 'Серыя',
      flat: 'Без папак',
    },
    proposed: (shape) =>
      `У бібліятэцы няма папак, па якіх можна вызначыць структуру. Прапануецца: ${shape} — вышэй можна выбраць іншую.`,
    order: (branches) => `Распазнаная структура: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Новыя копіі кніг, якія ўжо ёсць',
    discard: {
      delete: 'Выдаліць назаўсёды',
      move: 'Перамясціць у папку дублікатаў',
    },
    why: {
      new: 'Новыя',
      copy: 'Ужо ёсць у бібліятэцы',
      better: 'Лепшыя, чым у бібліятэцы',
      askCopy: 'Магчыма, ужо ёсць у бібліятэцы',
      askBranch: 'Куды іх змясціць?',
      taken: 'Там ужо ёсць іншы файл з такой назвай',
      noSeries: 'У назве не пазначана серыя',
      unreadable: 'Немагчыма прачытаць',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Яны зоймуць месца старых кніг, а тыя перамесцяцца ў папку дублікатаў.',
      askCopy: 'З імі нічога не здарыцца, пакуль вы не зробіце выбар.',
      askBranch: 'З імі нічога не здарыцца, пакуль вы не зробіце выбар.',
      taken: 'Яны застануцца на месцы.',
      noSeries: 'Пакладзіце іх у папку з назвай серыі і праверце яшчэ раз.',
      unreadable: 'Яны застануцца на месцы.',
    },
    needsDuplicates:
      'Замяніць кнігу можа толькі сервер з папкай дублікатаў (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Для ўсіх',
    pages,
    sameAs: (path) => `тое самае, што ${path}`,
    maybeSameAs: (path) => `падобна на ${path}`,
    whatWith: (name) => `Што зрабіць з ${name}`,
    stay: 'Пакінуць на месцы',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (новая папка)' : ''}`,
    discardIt: { delete: 'Выдаліць', move: 'Да дублікатаў' },
    replaceIt: 'Замяніць старую',
    showMore: (count) => `Паказаць яшчэ ${n(count)}`,
    more: (count) => `Яшчэ ${n(count)} — пры наступнай праверцы.`,
    unseen: (count) =>
      `Няма вокладак для ${into(booksGen(count))} бібліятэцы: іх копіі можна распазнаць толькі па назве. Дапаможа каманда «Стварыць мініяцюры».`,
    mountPoints:
      'Папка дыска, які зараз не падключаны, таксама выглядае пустой: праверце, ці няма такой у спісе.',
    folderCount: (count) => `Пустыя папкі разам з укладзенымі: ${n(count)}`,
    emptyToo: 'Пустыя папкі таксама выдаляюцца.',
    intoSeries: 'У папку сваёй серыі',
    merges: 'Папкі адной серыі',
    mergesHint:
      'Іх кнігі трапяць у адну папку; кніга, назва файла якой там ужо занятая, застаецца на месцы.',
    nearly: 'Магчыма, тая самая серыя',
    seriesHint:
      'Выберыце кнігі адной серыі і ўвядзіце яе назву: яны трапяць у папку серыі – наяўную або новую.',
    seriesName: 'Назва серыі',
    giveSeries: 'Прызначыць',
    clearSeries: 'Скасаваць прызначэнне',
    filterBooks: 'Фільтр кніг',
    lastBooks: (count, when) => `Апошняе перамяшчэнне: ${books(count)}, ${when}.`,
    undoingBooks: 'Кнігі вернуцца туды, адкуль былі перамешчаны апошні раз.',
    regroupHint: (command: string) =>
      `Кнігі адной серыі тут не збіраюцца разам. Гэта робіць каманда «${command}».`,
    areaLabel: 'Частка бібліятэкі',
    wholeCategory: 'Уся катэгорыя',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Новая структура',
    chooseShape: 'Выберыце',
    askShape:
      'Выберыце новую структуру: спачатку з’явіцца спіс папак, і толькі потым нешта будзе перамешчана.',
    lastRun: (count, area, shape, when) =>
      `Апошняе перамяшчэнне: ${folders(count)}${area ? ` з ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Вярнуць назад…',
    undoing: 'Папкі вернуцца туды, адкуль былі перамешчаны апошні раз.',
    notBack: 'Не вяртаць',
    nothingBack: 'З апошняга перамяшчэння нічога нельга вярнуць.',
    filterFolders: 'Фільтр папак',
    allFolders: 'Усе',
    moveFolder: (from, to) => `Перамясціць ${from} → ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} — месца ўжо занята, папка застанецца`,
    regroupSummary: (count, bookCount) =>
      count === 0 ? 'Папкі не выбраны.' : `Перамясціць ${foldersAcc(count)} (${books(bookCount)})`,
    regroupStays: 'Застанецца як ёсць',
    there: (count) =>
      pick(count, {
        one: '# папка ўжо на сваім месцы',
        few: '# папкі ўжо на сваіх месцах',
        many: '# папак ужо на сваіх месцах',
        other: '# папкі ўжо на сваіх месцах',
      }),
    loose: (count) =>
      pick(count, {
        one: '# асобная кніга',
        few: '# асобныя кнігі',
        many: '# асобных кніг',
        other: '# асобнай кнігі',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# іншая папка',
        few: '# іншыя папкі',
        many: '# іншых папак',
        other: '# іншай папкі',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Перамешчана # папка серыі.',
        few: 'Перамешчаны # папкі серый.',
        many: 'Перамешчана # папак серый.',
        other: 'Перамешчана # папкі серый.',
      }),
    emptyGone: (count) => `Выдалена пустых папак: ${n(count)}.`,
    skippedFolders: (count) => `Засталося на месцы: ${folders(count)}`,
    unknownFolder: 'Папка',
    folderBecause: {
      already_exists: 'Там ужо ёсць нешта з такой назвай.',
      not_found: 'Гэтай папкі больш няма.',
      plan_expired: 'Папка змянілася пасля праверкі.',
      other_drive:
        'Яна трапіла б на іншы дыск, а папкі толькі перамяшчаюцца і ніколі не капіруюцца.',
      move_failed: 'Не ўдалося перамясціць папку.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `Размеркаваць: ${booksAcc(file)}${
              newFolders
                ? ` (${pick(newFolders, {
                    one: '# новая папка',
                    few: '# новыя папкі',
                    many: '# новых папак',
                    other: '# новай папкі',
                  })})`
                : ''
            }`
          : '',
        replace ? `Замяніць: ${booksAcc(replace)}` : '',
        stay ? `Пакінуць: ${booksAcc(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      `${newCopies(count)} ${pick(count, {
        one: 'будзе назаўсёды выдалена',
        few: 'будуць назаўсёды выдалены',
        many: 'будуць назаўсёды выдалены',
        other: 'будзе назаўсёды выдалена',
      })} з папкі імпарту.`,
    moves: (count) =>
      `${newCopies(count)} ${pick(count, {
        one: 'будзе перамешчана',
        few: 'будуць перамешчаны',
        many: 'будуць перамешчаны',
        other: 'будзе перамешчана',
      })} ў папку дублікатаў.`,
    apply: {
      books: 'Выканаць',
      regroup: 'Перамясціць папкі',
      back: 'Вярнуць папкі',
      folders: (count) => `Выдаліць ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Размеркавана: ${books(filed)}`,
        replaced ? `заменена: ${n(replaced)}` : '',
        discarded ? `прыбрана: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Выдалена: ${folders(count)}.`,
    foldersLeft: (count) => `Ужо не пустыя і таму засталіся: ${folders(count)}.`,
    stopped: 'Скасавана — астатняе засталося без змен.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Не ўдалося перамясціць # відарыс вокладкі.',
        few: 'Не ўдалося перамясціць # відарысы вокладак.',
        many: 'Не ўдалося перамясціць # відарысаў вокладак.',
        other: 'Не ўдалося перамясціць # відарыса вокладак.',
      }),
    skipped: (count) => `Засталося на месцы: ${books(count)}`,
    unknownBook: 'Кніга',
    skippedBecause: {
      already_exists: 'Файл з такой назвай ужо ёсць.',
      duplicate_changed: 'Файл змяніўся пасля праверкі або ўсё ж не з’яўляецца копіяй.',
      other_drive:
        'Ён знаходзіцца на іншым дыску, а файлы толькі перамяшчаюцца і ніколі не капіруюцца.',
    },
    toolbar: (percent) => (percent === null ? 'Размеркаванне…' : `Размеркаванне ${percent} %`),
  },

  duplicates: {
    find: 'Знайсці дублікаты…',
    findTitle: 'Пошук дублікатаў',
    intro: (category) =>
      `Шукае ў «${category}» кнігі, якія ёсць у некалькіх экзэмплярах: той жа файл, той жа том у іншым скане, файле ці фармаце або тая ж назва.`,
    noCategory: 'Спачатку адкрыйце катэгорыю з кнігамі.',
    stages: 'Што шукаць',
    stageIdentical: 'Ідэнтычныя файлы (заўсёды)',
    stageSimilar: 'Тыя ж першыя старонкі ў іншым файле або фармаце',
    stageScan: 'Той жа том у іншым скане — параўноўваюцца ўсе старонкі верагодных супадзенняў',
    stageName: 'Тая ж назва (Том 01 / Том 1) — прапанова, якую вы пацвярджаеце',
    markSimilar:
      'Адразу пазначаць копіі з тымі ж старонкамі (інакш — толькі ідэнтычныя файлы, астатнія вы пацвярджаеце ў кожнай групе)',
    markScan:
      'Пазначаць і іншы скан таго ж тома, калі супадае не менш за 90 % старонак (толькі ў межах адной папкі верхняга ўзроўню і ніколі — скан з большымі старонкамі; чорна-белая версія ці іншая мова могуць выглядаць гэтак жа)',
    scope: 'Дзе шукаць',
    scopeAll: (count) => `Ва ўсёй катэгорыі (${books(count)})`,
    scopePart: (name, count) => `Толькі ў «${name}» (${books(count)})`,
    threshold: 'Падабенства першых старонак',
    thresholds: { strict: 'Вельмі высокае', normal: 'Звычайнае', loose: 'Прыблізнае' },
    rulesTitle: 'Якая копія застаецца',
    rulesHint: 'Зверху ўніз: вырашае першае правіла, па якім копіі адрозніваюцца.',
    rule: {
      complete: 'Усе старонкі на месцы',
      noCopyName: 'Назва без слова «копія»',
      nameStyle: 'Пажаданы стыль назваў',
      format: 'Пажаданы фармат',
      resolution: 'Большыя старонкі (ад 15 %)',
      noExtras: 'Няма лішніх старонак у пачатку і ў канцы',
      pages: 'Больш старонак',
      shortestPath: 'Карацейшы шлях',
      largerFile: 'Большы файл',
      newest: 'Самая новая',
      oldest: 'Самая старая',
      hasComicInfo: 'З ComicInfo',
      sameBytes: 'Першы з ідэнтычных файлаў',
      preferred: 'Тая, што ў бібліятэцы',
    },
    nameStyle: 'Стыль назваў',
    nameStyles: {
      underscores: 'З падкрэсліваннямі (Asterix_01)',
      spaces: 'З прабеламі (Asterix 01)',
    },
    ruleUp: (name) => `Перамясціць «${name}» вышэй`,
    ruleDown: (name) => `Перамясціць «${name}» ніжэй`,
    formatOrder: 'Фарматы, пачынаючы з пажаданага',
    formatUp: (name) => `Павысіць прыярытэт ${name}`,
    start: 'Шукаць',
    again: 'Шукаць яшчэ раз',
    pause: 'Прыпыніць',
    resume: 'Працягнуць',
    cancel: 'Скасаваць',
    close: 'Закрыць',
    show: (count) => `Паказаць ${groupsAcc(count)}`,
    phase: {
      listing: 'Складанне спіса кніг…',
      hashing: 'Параўнанне файлаў…',
      fingerprinting: 'Параўнанне першых старонак…',
      scanning: 'Параўнанне ўсіх старонак верагодных супадзенняў…',
      grouping: 'Апрацоўка вынікаў…',
    },
    starting: 'Запуск…',
    progressLabel: 'Ход выканання',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Прыпынена',
    none: 'Дублікатаў не знойдзена.',
    found: (g, b) => `Знойдзена: ${groups(g)} (${books(b)}).`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`не параўнана змесціва ${booksGen(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`не адкрыта: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['іншых сканаў не шукалі'] : []),
        ...(left.scanning ? [`без пастаронкавага параўнання: ${books(left.scanning)}`] : []),
      ];
      return `Пошук скасаваны — вынік няпоўны${parts.length ? `: ${parts.join('; ')}` : ''}. Новы пошук працягне з гэтага месца.`;
    },
    duration: (time) => `Працягласць: ${time}`,
    times: (no, of, time, left) =>
      `Этап ${n(no)} з ${n(of)} · Прайшло ${time}${left === null ? '' : ` · да канца этапу ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'менш за хвіліну';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `каля ${m} хв` : m === 0 ? `каля ${h} гадз` : `каля ${h} гадз ${m} хв`;
    },
    truncatedNote: 'Больш за 200 000 кніг — астатнія не правяраліся.',
    notComparable: (count) =>
      `Не ўдалося параўнаць па старонках ${booksAcc(count)} (аднатонная тытульная старонка).`,
    scanNotComparable: (count) =>
      `Не ўдалося параўнаць пастаронкава ${booksAcc(count)} (менш за 5 старонак, занадта вялікі або пашкоджаны файл).`,
    failedBooks: (count) => `Не ўдалося прачытаць ${booksAcc(count)}.`,
    cachePartly:
      'Не ўсё прачытанае ўдалося захаваць — пры наступным пошуку некаторыя кнігі будуць прачытаны яшчэ раз.',
    cacheNone: 'Прачытанае не ўдалося захаваць — наступны пошук пачнецца з нуля.',
    toolbarDone: (g) => `Дублікаты: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Дублікаты…'
        : `Дублікаты ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дублікаты · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `прыбраць ${copiesAcc(count)} з ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `вырашаць вам: ${n(count)}`,
    groupPlan: (remove, open) =>
      `1 застаецца, прыбраць: ${n(remove)}${open ? `, вырашаць вам: ${n(open)}` : ''}`,
    undecided: (count) => `не вырашана: ${n(count)}`,
    groupsLabel: 'Групы',
    copiesLabel: (pos, count, kind) => `Група ${n(pos)} з ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'вырашана',
    groupUndecided: 'не вырашана',
    groupNothing: 'няма чаго прыбіраць',
    groupShown: 'для ведама',
    onlyShown: (count) => `для ведама: ${n(count)}`,
    kind: {
      identical: 'ідэнтычныя',
      scan: 'той жа том',
      similar: 'тыя ж першыя старонкі',
      contained: 'адна ўваходзіць у другую',
      partial: 'часткова супадаюць',
      name: 'тая ж назва',
    },
    state: {
      keep: 'Застаецца',
      remove: 'Будзе прыбрана',
      suggested: 'Копія? — вырашаць вам',
      same: 'Той жа файл (іншая назва)',
      open: 'Не вырашана',
      shown: 'Не копія — толькі для ведама',
    },
    reason: (rule) => `прычына: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'выбрана вамі',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `унутры — ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} на старонку`,
    brokenPages: (count) =>
      pick(count, {
        one: '# старонка не чытаецца',
        few: '# старонкі не чытаюцца',
        many: '# старонак не чытаюцца',
        other: '# старонкі не чытаецца',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медыяна)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % старонак ёсць у ${name === null ? 'копіі, якая застаецца' : `«${name}»`}`,
    containedIn: (name) => `уваходзіць у «${name}»`,
    contains: (name) => `змяшчае «${name}»`,
    samePages: 'усе старонкі супадаюць',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} толькі тут, ${AT[at]}`
        : mine === 0
          ? `не хапае ${pagesGen(theirs)}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: 'адрозніваецца # старонка',
                few: 'адрозніваюцца # старонкі',
                many: 'адрозніваюцца # старонак',
                other: 'адрозніваецца # старонкі',
              })}, ${AT[at]}`
            : `${pages(mine)} тут, ${n(theirs)} там, ${AT[at]}`,
    moreGaps: (count) =>
      `і яшчэ ${pick(count, {
        one: '# адрозненне',
        few: '# адрозненні',
        many: '# адрозненняў',
        other: '# адрознення',
      })}`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'узор' : `адрозненне: ${d} з 64`),
    links: (count) =>
      `у гэтага файла ${pick(count, {
        one: '# назва',
        few: '# назвы',
        many: '# назваў',
        other: '# назвы',
      })}`,
    keepThis: 'Пакінуць гэту',
    mark: 'Прыбраць',
    unmark: 'Не прыбіраць',
    read: 'Чытаць',
    applyRules: 'Ужыць правілы',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Прыбраць…'
        : `Прыбраць ${copiesAcc(count)} з ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Больш…',
    less: 'Менш',
    advanced: 'Дадаткова: што шукаць і якая копія застаецца',
    script: 'Экспартаваць скрыпт…',
    rules: 'Правілы…',
    help: 'Enter пакідае копію, прабел пазначае яе, Delete прыбірае пазначаныя копіі.',
    webNote:
      'Enter пакідае копію, прабел пазначае яе. На гэтым серверы няма папкі дублікатаў: экспартуйце скрыпт і запусціце яго самі або задайце папку (дапаможнік па серверы, раздзел “Cleaning up duplicates”).',
    empty: 'Дублікатаў больш няма.',
    dedupeTitle: { trash: 'Прыбраць дублікаты', move: 'Перамясціць у папку дублікатаў' },
    wayLegend: 'Куды',
    wayTrash: 'У сметніцу',
    wayMove: 'У папку дублікатаў',
    wayFolder: (path) => `Папка: ${path}`,
    wayNoFolder: 'Папка яшчэ не выбрана.',
    wayFolderHint:
      'Пустая папка на тым жа дыску. Шлях унутры катэгорыі захоўваецца, пры сканаванні папка прапускаецца, а ачышчаеце яе вы самі.',
    chooseFolder: 'Выбраць папку…',
    onlyCertain: (count) =>
      `Не ўвойдзе: ${books(count)}. Сервер перамяшчае толькі копіі, у якіх цалкам супадаюць байты або ўсе старонкі.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Не ўдалося перамясціць # відарыс вокладкі побач з імі.',
        few: 'Не ўдалося перамясціць # відарысы вокладак побач з імі.',
        many: 'Не ўдалося перамясціць # відарысаў вокладак побач з імі.',
        other: 'Не ўдалося перамясціць # відарыса вокладак побач з імі.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} з ${groupsGen(g)} ${pick(count, {
        one: 'будзе перамешчана',
        few: 'будуць перамешчаны',
        many: 'будуць перамешчаны',
        other: 'будзе перамешчана',
      })} ў ${PLACE[way]} (${bytes(size)}) разам з вокладкамі, якія ляжаць побач. Непасрэдна перад гэтым кожны файл правяраецца яшчэ раз: тыя, што змяніліся пасля пошуку, застануцца на месцы.`,
    dedupeKeep: 'застаецца',
    dedupeRemove: { trash: `у ${PLACE.trash}`, move: `у ${PLACE.move}` },
    dedupeSkippedGroups: (count) => `Без рашэння, застанецца як ёсць: ${groups(count)}.`,
    dedupePartial: 'Пошук быў скасаваны: сярод неправераных кніг можа быць лепшая копія.',
    dedupeConfirm: (count, way) => `Перамясціць ${into(booksAcc(count))} ${PLACE[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Нічога не перамешчана ў ${PLACE[way]}.`
        : `${pick(count, {
            one: '# кніга перамешчана',
            few: '# кнігі перамешчаны',
            many: '# кніг перамешчана',
            other: '# кнігі перамешчана',
          })} ў ${PLACE[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Скасавана — астатняе засталося на месцы.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# кніга засталася на месцы:',
        few: '# кнігі засталіся на месцы:',
        many: '# кніг засталіся на месцы:',
        other: '# кнігі засталося на месцы:',
      }),
    scriptTitle: 'Экспарт скрыпту ачысткі',
    scriptIntro: (count, size) =>
      `Shell-скрыпт, які прыбірае дублікаты: ${copies(count)} (${bytes(size)}). Вы самі чытаеце яго і запускаеце там, дзе ляжыць бібліятэка, — Comic Commander ніколі гэтага не робіць. Перад кожным крокам скрыпт яшчэ раз правярае файлы.`,
    scriptAction: 'Што робіць скрыпт',
    scriptMove: 'Перамяшчае копіі ў папку',
    scriptDelete: 'Выдаляе копіі назаўсёды',
    scriptTarget: 'Папка для копій',
    scriptTargetHint:
      'Пустая або ўжо выкарыстаная для гэтага; шлях — такі, як там, дзе запускаецца скрыпт.',
    scriptReplace: 'Замяніць пачатак шляхоў',
    scriptReplaceHint:
      'Калі там, дзе запускаецца скрыпт, бібліятэка называецца інакш: у кантэйнеры — /comics, на хосце — /mnt/user/Comics.',
    scriptFrom: 'Пачатак тут',
    scriptTo: 'Пачатак там',
    scriptPreview: 'Першыя крокі',
    scriptPreviewing: 'Стварэнне папярэдняга прагляду…',
    scriptMaking: 'Стварэнне скрыпта…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# шлях пачынаецца інакш і застанецца без змен.',
        few: '# шляхі пачынаюцца інакш і застануцца без змен.',
        many: '# шляхоў пачынаюцца інакш і застануцца без змен.',
        other: '# шляху пачынаецца інакш і застанецца без змен.',
      }),
    scriptLeftOut: (count) =>
      `Прапушчана: ${copies(count)}. Назвы з кіроўнымі сімваламі нельга запісаць у скрыпт.`,
    scriptSave: 'Захаваць…',
    scriptDownload: 'Спампаваць',
    scriptStore: 'Захаваць на серверы',
    scriptCopy: 'Капіраваць',
    scriptSaved: (name) => `Захавана: ${name}. Запуск: sh <файл>`,
    scriptStored: (path) =>
      `Захавана: ${path} — гэта шлях унутры кантэйнера; на хосце шукайце файл у папцы, падключанай як /config. Запуск там: sh <файл>`,
    scriptCopied: 'Скапіравана.',
    scriptNotCopied: 'Не ўдалося скапіраваць — скарыстайцеся файлам.',
  },
};

export default texts;
