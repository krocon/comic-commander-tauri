import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('sr');

const books = (count: number) => pick(count, { one: '# књига', few: '# књиге', other: '# књига' });
/** After „са“ (with). */
const withBooks = (count: number) =>
  pick(count, { one: '# књигом', few: '# књиге', other: '# књига' });
/** After „од“ (of). */
const ofBooks = (count: number) =>
  pick(count, { one: '# књиге', few: '# књиге', other: '# књига' });
const ofVolumes = (count: number) =>
  pick(count, { one: '# тома', few: '# тома', other: '# томова' });
const volumes = (count: number) => pick(count, { one: '# том', few: '# тома', other: '# томова' });
const folders = (count: number) =>
  pick(count, { one: '# фасцикла', few: '# фасцикле', other: '# фасцикли' });
/** The object of a verb. */
const theFolders = (count: number) =>
  pick(count, { one: '# фасциклу', few: '# фасцикле', other: '# фасцикли' });
/** After „у“ (in). */
const inFolders = (count: number) =>
  pick(count, { one: '# фасцикли', few: '# фасцикле', other: '# фасцикли' });
const groups = (count: number) => pick(count, { one: '# група', few: '# групе', other: '# група' });
/** The object of a verb. */
const theGroups = (count: number) =>
  pick(count, { one: '# групу', few: '# групе', other: '# група' });
/** After „из“ (from). */
const fromGroups = (count: number) =>
  pick(count, { one: '# групе', few: '# групе', other: '# група' });
const copies = (count: number) =>
  pick(count, { one: '# примерак', few: '# примерка', other: '# примерака' });
const pages = (count: number) =>
  pick(count, { one: '# страница', few: '# странице', other: '# страница' });
const files = (count: number) =>
  pick(count, { one: '# датотека', few: '# датотеке', other: '# датотека' });
const yourCall = (count: number) =>
  pick(count, {
    one: '# чека вашу одлуку',
    few: '# чекају вашу одлуку',
    other: '# чека вашу одлуку',
  });

const TO = { trash: 'у корпу за отпатке', move: 'у фасциклу за дупликате' };
const AT = { start: 'на почетку', middle: 'у средини', end: 'на крају' };

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'управо сада';
  if (s < 3600) return `пре ${n(Math.floor(s / 60))} мин`;
  if (s < 86400) return `пре ${n(Math.floor(s / 3600))} ч`;
  return dateTime(ms);
}

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Прикажи у Finder-у';
    case 'explorer':
      return 'Прикажи у Explorer-у';
    default:
      return 'Прикажи у управљачу датотекама';
  }
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Категорија ${i + 1}`]),
    ),
    'app.palette': 'Палета команди…',
    'app.manageCategories': 'Управљај категоријама…',
    'app.importConfig': 'Увези стару конфигурацију…',
    'app.generateThumbs': 'Направи сличице…',
    'app.findDuplicates': 'Пронађи дупликате…',
    'app.showDuplicates': 'Прикажи дупликате',
    'app.importBooks': 'Увези нове стрипове…',
    'app.groupBooks': 'Групиши неразврстане стрипове…',
    'app.regroupBooks': 'Прегрупиши стрипове…',
    'app.removeEmptyFolders': 'Уклони празне фасцикле…',
    'app.settings': 'Подешавања…',
    'app.defaultApp': 'Постави као подразумевану за стрипове…',
    'app.about': 'О апликацији Comic Commander',
    'app.quit': 'Изађи',
    'app.rescan': 'Поново скенирај категорију',
    'app.focusMenu': 'Трака менија',
    'view.focusFilter': 'Филтер',
    'view.mode.flat': 'Приказ: све књиге',
    'view.mode.series': 'Приказ: серије',
    'view.mode.folders': 'Приказ: фасцикле',
    'view.look.grid': 'Изглед: мрежа',
    'view.look.shelf': 'Изглед: полица',
    'view.look.toggle': 'Промени изглед: мрежа / полица',
    'view.sizeUp': 'Веће насловнице',
    'view.sizeDown': 'Мање насловнице',
    'view.sort.path': 'Редослед: фасцикла и назив',
    'view.sort.name': 'Редослед: назив датотеке',
    'view.sort.series': 'Редослед: серија и број',
    'view.sort.date': 'Редослед: прво најновије',
    'view.sort.size': 'Редослед: прво највеће',
    'view.toTop': 'На врх',
    'view.toBottom': 'На дно',
    'grid.left': 'Курсор улево',
    'grid.right': 'Курсор удесно',
    'grid.up': 'Курсор нагоре',
    'grid.down': 'Курсор надоле',
    'grid.pageUp': 'Страница нагоре',
    'grid.pageDown': 'Страница надоле',
    'grid.home': 'Прва књига',
    'grid.end': 'Последња књига',
    'grid.read': 'Читај',
    'grid.menu': 'Радње за књигу…',
    'grid.escape': 'Обриши филтер',
    'grid.levelUp': 'Ниво више',
    'book.openExternal': 'Отвори у подразумеваној апликацији',
    'book.download': 'Преузми',
    'book.reveal': reveal(),
    'book.filterSeries': 'Филтрирај серију',
    'book.openFolder': 'Отвори фасциклу',
    'book.copyPath': 'Копирај путању',
    'reader.next': 'Следећа страница',
    'reader.prev': 'Претходна страница',
    'reader.right': 'Страница удесно',
    'reader.left': 'Страница улево',
    'reader.first': 'Прва страница',
    'reader.last': 'Последња страница',
    'reader.rightEnd': 'Последња страница удесно',
    'reader.leftEnd': 'Последња страница улево',
    'reader.toggleMode': 'Једна страница / непрекидно',
    'reader.zoom.width': 'Прилагоди ширини',
    'reader.zoom.height': 'Прилагоди висини',
    'reader.zoom.page': 'Цела страница',
    'reader.zoom.full': 'Стварна величина',
    'reader.zoom.next': 'Следећи режим зума',
    'reader.zoom.prev': 'Претходни режим зума',
    'reader.zoomIn': 'Увећај',
    'reader.zoomOut': 'Умањи',
    'reader.toggleZoomSlider': 'Прикажи клизач за зум',
    'reader.rotateLeft': 'Ротирај улево',
    'reader.rotateRight': 'Ротирај удесно',
    'reader.toggleToolbar': 'Увек прикажи траку са алаткама',
    'reader.toggleRtl': 'Здесна налево (манга)',
    'reader.fullscreen': 'Цео екран',
    'reader.nextBook': 'Следећа књига',
    'reader.prevBook': 'Претходна књига',
    'reader.close': 'Назад на насловнице',
  },

  errors: {
    not_found: 'Фасцикла не постоји.',
    permission_denied: 'Приступ је одбијен.',
    not_a_directory: 'Ово није фасцикла.',
    invalid_path: 'Унесите апсолутну путању (или ону која почиње знаком ~).',
    no_home_directory: 'Није могуће утврдити вашу корисничку фасциклу.',
    io: 'Није могуће прочитати фасциклу.',
    invalid_categories: 'Није могуће сачувати категорије – проверите уносе.',
    invalid_legacy_config: 'Ова датотека није конфигурација старе апликације Comic Commander.',
    unknown_category: 'Ова категорија више не постоји.',
    archive_error: 'Књига је оштећена или је у формату који није могуће прочитати.',
    archive_too_large: 'Књига је превелика да би се безбедно прочитала.',
    archive_encrypted: 'Књига је шифрована.',
    unsupported_format: 'Овај формат књиге још није подржан.',
    unsupported_image: 'Није могуће прочитати слику.',
    no_image: 'Књига не садржи ниједну слику.',
    timeout: 'Читање књиге је трајало предуго.',
    busy: 'Тренутно има превише посла – покушајте поново.',
    unknown_book: 'Књига више није на списку – поново скенирајте категорију.',
    program_not_found: 'Није могуће покренути управљач датотекама.',
    job_running: 'Овај задатак је већ у току.',
    invalid_menu: 'Није могуће направити мени.',
    outside_library: 'Фасцикла мора да буде унутар библиотеке на серверу.',
    invalid_settings: 'Ова датотека није извоз подешавања апликације Comic Commander.',
    duplicate_changed:
      'Датотека је измењена после претраге или ипак није истоветан примерак – остала је где јесте.',
    trash_failed: 'Није могуће преместити датотеку у корпу за отпатке.',
    already_exists: 'У фасцикли за дупликате већ постоји датотека са овим називом.',
    other_drive:
      'Фасцикла за дупликате је на другом диску – датотеке се само премештају, никад не копирају.',
    read_only: 'Библиотека је само за читање: ништа није могуће преместити.',
    move_failed: 'Није могуће преместити датотеку.',
    invalid_move_dir:
      'Ова фасцикла не може да прими дупликате. Изаберите празну фасциклу (или ону која је раније коришћена) која није категорија и не садржи ниједну.',
    invalid_import_dir:
      'Није могуће користити фасциклу за увоз на серверу: мора да постоји, да дозвољава упис и да не садржи ниједну категорију.',
    plan_expired: 'Овај план више не важи – проверите поново.',
    old_set_aside:
      'Стара књига је у фасцикли за дупликате: нова није могла да заузме њено место, а стару није било могуће вратити.',
    moved_partly:
      'Премештен је само део фасцикле: остатак је још на старом месту. Погледајте оба места.',
    exports_full: 'Фасцикла за скрипте на серверу је пуна – уклоните старе скрипте из ње.',
    export_too_large: 'Скрипта би била превелика. Прво рашчистите део примерака.',
    invalid_export: 'Унесите апсолутне путање, на пример /mnt/user/Comics.',
    backend_unavailable: 'Позадински сервис не одговара.',
    unknown: 'Дошло је до грешке.',
  },

  settings: {
    title: 'Подешавања',
    search: 'Претражи подешавања',
    searchPlaceholder: 'Претражи…',
    sectionsLabel: 'Одељци',
    sections: {
      general: 'Опште',
      grid: 'Насловнице',
      reader: 'Читач',
      thumbs: 'Сличице',
      storage: 'Кеш',
      file: 'Извоз и увоз',
    },
    results: (count) =>
      pick(count, {
        one: 'Пронађено је # подешавање',
        few: 'Пронађена су # подешавања',
        other: 'Пронађено је # подешавања',
      }),
    noResults: 'Ниједно подешавање не одговара претрази.',
    labels: {
      'general.language': 'Језик',
      'appearance.theme': 'Шема боја',
      'grid.titles': 'Прикажи назив датотеке испод сваке насловнице',
      'grid.look': 'Изглед нове категорије',
      'grid.size': 'Величина насловница нове категорије',
      'reader.mode': 'Странице',
      'reader.zoom': 'Зум',
      'reader.rtl': 'Читај здесна налево (манга)',
      'reader.preload': 'Број унапред учитаних страница',
      'reader.zoomSlider': 'Прикажи клизач за зум',
      'reader.toolbarPinned': 'Увек прикажи траку са алаткама',
      'thumbs.auto': 'Направи насловнице које недостају после сваког скенирања',
      'thumbs.threads': 'Број нити за прављење сличица',
      'covers.readSidecars': 'Користи сличице поред књига',
      'covers.writeSidecars': 'Сачувај нове насловнице поред књига',
      'covers.cacheLimitMb': 'Кеш насловница, највише (MB)',
      'reader.cacheLimitMb': 'Распаковане странице, највише (MB)',
    },
    hints: {
      'general.language': 'Мења се одмах, без поновног покретања.',
      'appearance.theme':
        '„Тамна“ је шема старе апликације Comic Commander; „Папир“ и „Туш“ су направљене за стрипове.',
      'grid.titles': '',
      'grid.look': 'Категорија коју сте већ отварали задржава свој изглед.',
      'grid.size': 'Категорија коју сте већ отварали задржава своју величину.',
      'reader.mode': 'Једна по једна страница или све странице једна испод друге.',
      'reader.zoom': 'Како читач уклапа страницу. Памти се оно што изаберете у читачу.',
      'reader.rtl': 'Књиге за које то пише у ComicInfo ионако се читају здесна налево.',
      'reader.preload': 'Са више страница листање је брже, али се троши више меморије.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Ради неприметно у позадини; искључите ако желите да штедите батерију и да не будите NAS.',
      'thumbs.threads':
        '0 бира број који одговара овом рачунару (највише 4). Већа вредност прави толико насловница истовремено; тада је потребно више меморије, а на једном чврстом диску може да буде спорије.',
      'covers.readSidecars':
        'Датотеке као што су „Strip.jpg“ или „Strip_xl.jpg“ које је тамо оставио стари Comic Commander.',
      'covers.writeSidecars':
        'Подразумевано је искључено: Comic Commander ништа не уписује у ваше фасцикле са стриповима. Када је укључено, свака нова насловница се чува и поред своје књиге („Strip.cbz.jpg“) – постојеће датотеке се никад не замењују.',
      'covers.cacheLimitMb': 'Када је кеш пун, прво се бришу најстарије насловнице.',
      'reader.cacheLimitMb':
        'Странице књига у форматима 7z и solid RAR распакују се једном, ради читања.',
    },
    options: {
      'general.language': { system: 'Као у систему' },
      'appearance.theme': {
        dark: 'Тамна',
        light: 'Светла',
        system: 'Као у систему',
        paper: 'Папир',
        ink: 'Туш',
      },
      'grid.look': { grid: 'Мрежа', shelf: 'Полица' },
      'grid.size': {
        category: 'Подразумевана за категорију',
        smallest: 'Најмања',
        largest: 'Највећа',
      },
      'reader.mode': { single: 'Једна страница', continuous: 'Непрекидно' },
      'reader.zoom': {
        width: 'Прилагоди ширини',
        height: 'Прилагоди висини',
        page: 'Цела страница',
        full: 'Стварна величина',
        custom: 'Прилагођени зум',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'измењено',
    resetSection: 'Ресетуј овај одељак',
    resetAll: 'Ресетуј сва подешавања',
    resetAllQuestion: 'Желите ли да вратите сва подешавања на подразумеване вредности?',
    reset: 'Ресетуј',
    cancel: 'Откажи',
    close: 'Затвори',
    usageTitle: 'Заузеће',
    usageLoading: 'Мерење…',
    coverUsage: (count, size) => `Насловнице: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Распаковане странице: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Испразни кеш насловница',
    clearPages: 'Обриши распаковане странице',
    cleared: 'Кеш је испражњен.',
    clearFailed: 'Није могуће испразнити кеш.',
    clearWhileJob: 'Тренутно није могуће – праве се сличице.',
    defaultAppTitle: 'Подразумевана апликација за стрипове',
    defaultAppIntroDirect:
      'Нека се датотеке стрипова (.cbz, .cbr, .cb7, .cbt) двокликом отварају директно у апликацији Comic Commander.',
    defaultAppIntroWindows:
      'Региструјте Comic Commander за датотеке стрипова (.cbz, .cbr, .cb7, .cbt). Ако Windows неки формат већ отвара у другој апликацији, отвориће се подешавања система Windows да бисте потврдили промену.',
    defaultAppUnavailable:
      'Подразумевану апликацију могуће је поставити само из инсталиране апликације (не из локалне развојне верзије).',
    defaultAppFormatsLabel: 'Формати стрипова',
    defaultAppLoading: 'Провера тренутне подразумеване апликације…',
    defaultAppLoadFailed: 'Није могуће проверити тренутну подразумевану апликацију.',
    defaultAppIsDefault: 'Подразумевана апликација',
    defaultAppOther: (app) => `Тренутно: ${app}`,
    defaultAppNotDefault: 'Није постављено',
    defaultAppUnknown: 'Непознато',
    defaultAppAllSet: 'Comic Commander је подразумевана апликација за све формате стрипова.',
    defaultAppApplyAll: 'Постави за све формате стрипова',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Постави за # изабрани формат',
        few: 'Постави за # изабрана формата',
        other: 'Постави за # изабраних формата',
      }),
    defaultAppOpenSettings: 'Постави у подешавањима система Windows…',
    defaultAppSelectAll: 'Изабери све',
    defaultAppRefresh: 'Провери поново',
    defaultAppApplied:
      'Comic Commander је сада подразумевана апликација за изабране формате стрипова.',
    defaultAppOpenedSettings:
      'Регистровано. Потврдите формате стрипова у подешавањима система Windows – статус ће се освежити када се вратите.',
    defaultAppCancelled: 'Отказано – подразумевана апликација није промењена.',
    defaultAppPartial: (failed) => `Неке формате није било могуће променити (${failed}).`,
    defaultAppFailed: (reason) => `Није могуће поставити подразумевану апликацију: ${reason}`,
    fileIntro:
      'Сва подешавања у једној датотеци – да их сачувате или пренесете на други рачунар. Категорије и места на којима сте стали са читањем нису укључени.',
    fileIntroWeb:
      'Сва подешавања у једној датотеци. У прегледачу језик, боје и читач припадају овом уређају, а ограничења кеша серверу.',
    export: 'Извези…',
    import: 'Увези…',
    exported: (name) => `Сачувано као ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Преузето је # подешавање.',
        few: 'Преузета су # подешавања.',
        other: 'Преузето је # подешавања.',
      }),
    importReplaces: 'Увоз замењује тренутна подешавања.',
    chooseFile: 'Датотека са подешавањима',
    warning: {
      broken: (file) =>
        `Датотека са подешавањима је била оштећена и склоњена је у страну${file ? ` (${file})` : ''}. Користе се подразумеване вредности.`,
      unreadable: 'Није могуће прочитати подешавања. Промене се не чувају.',
      newer_version: 'Подешавања потичу из новије верзије. Промене се не чувају.',
      invalid_value: (key) => `Неважећа вредност је одбачена (${key}).`,
      unknown_dropped: 'Непознато подешавање је одбачено.',
      not_imported:
        '„Сачувај нове насловнице поред књига“ никад се не преузима из датотеке – ако то желите, укључите овде.',
      other: 'Дошло је до проблема са подешавањима.',
    },
    saveFailed: (reason) => `Није могуће сачувати подешавања: ${reason}`,
    dismiss: 'У реду',
  },

  category: {
    menuLabel: 'Категорија',
    noCategory: 'Нема категорије',
    manage: 'Управљај категоријама…',
    importOld: 'Увези стару конфигурацију…',
    rescan: 'Поново скенирај',
    cancel: 'Откажи',
    listLabel: 'Стрипови',
    books,
    updated: (ms, now) => `ажурирано ${ago(ms, now)}`,
    refreshing: 'освежавање…',
    stopInfo: 'Заустави читање ComicInfo података (наставља се при следећем скенирању)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Из књига се читају серија, број и аутори (ComicInfo.xml) – ' +
      (left === null ? 'преостало време још није познато' : `преостало: ${left}`),
    scanning: (count, dirs) => `Скенирање… ${books(count)} у ${inFolders(dirs)}`,
    cancelled: (count) => `Скенирање је отказано – до сада пронађено: ${books(count)}`,
    unreachable: (ms) => `Фасцикла није доступна – приказано је стање од ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'прескочена # повезана фасцикла',
        few: 'прескочене # повезане фасцикле',
        other: 'прескочено # повезаних фасцикли',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# нечитљива фасцикла',
        few: '# нечитљиве фасцикле',
        other: '# нечитљивих фасцикли',
      }),
    truncated: 'Превише књига – списак се завршава на 500.000.',
    noBooks: (exts) => `У овој фасцикли нема књига типа ${exts.join(' ')}.`,
    firstStartTitle: 'Још нема категорија',
    firstStartText:
      'Категорија је фасцикла са стриповима; скенира се са свим потфасциклама. Можете да додате више категорија.',
    createCategory: 'Направи категорију…',
    useComics: (dir) => `Користи ${dir}`,
    editCategory: 'Измени категорију…',
    configBroken: 'Датотека са категоријама је била оштећена и склоњена је у страну.',
    serverRestarted:
      'Сервер је поново покренут – насловнице и странице у овом прозору су застареле.',
    reload: 'Учитај поново',
    settingsProblem: 'Постоји проблем са подешавањима.',
    openSettings: 'Отвори подешавања…',
  },

  grid: {
    gridLabel: 'Стрипови',
    filter: 'Филтер',
    filterPlaceholder: 'Филтер  (+мора  -не сме  "речи заредом")',
    filterHint:
      'Речи: бар једна од њих. +реч мора да се појави, -реч не сме. "више речи" (или \'…\'): тачно једна за другом.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Обриши филтер',
    thumbSize: 'Величина насловница',
    sort: 'Редослед',
    sortModes: {
      path: 'Фасцикла и назив',
      name: 'Назив датотеке',
      series: 'Серија и број',
      date: 'Прво најновије',
      size: 'Прво највеће',
    },
    views: { flat: 'Све књиге', series: 'Серије', folders: 'Фасцикле' },
    viewLabel: 'Приказ',
    looks: { grid: 'Мрежа', shelf: 'Полица' },
    lookLabel: 'Изглед',
    topOf: { flat: '', series: 'Све серије', folders: 'Све фасцикле' },
    levelNav: 'Ниво',
    groupLabel: (kind, name, count, total, read) => {
      const series = kind === 'series';
      const all = series ? volumes(total) : books(total);
      const part = `${n(count)} од ${series ? ofVolumes(total) : ofBooks(total)}`;
      return `${series ? 'Серија' : 'Фасцикла'} ${name}, ${count === total ? all : part}${
        read ? `, прочитано: ${n(read)}` : ''
      }`;
    },
    groupMenu: (name) => `Радње за ${name}`,
    openGroup: 'Отвори',
    readGroup: 'Читај прву непрочитану',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'назив', folder: 'фасцикла' },
    toTop: 'На врх',
    toBottom: 'На дно',
    noMatch: 'Ниједна књига не одговара филтеру.',
    focused: (name, pos, count) => `${name}, ${n(pos)} од ${n(count)}`,
    bookMenu: (name) => `Радње за ${name}`,
    read: 'Читај',
    openExternal: 'Отвори у подразумеваној апликацији',
    download: 'Преузми',
    reveal: reveal(),
    filterSeries: 'Филтрирај серију',
    openFolder: 'Отвори фасциклу',
    copyPath: 'Копирај путању',
    copied: 'Путања је копирана.',
    notCopied: 'Није могуће копирати путању – прегледач то дозвољава само преко HTTPS везе.',
  },

  reader: {
    back: 'Назад на насловнице',
    backKey: 'Esc',
    page: (page, count) => `Страница ${page} од ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Иди на страницу',
    loading: 'Отварање књиге…',
    unpacking: 'Распакивање…',
    modeSingle: 'Једна страница (S)',
    modeContinuous: 'Непрекидно (S)',
    zoom: 'Зум',
    zoomMode: 'Режим зума',
    fitWidth: 'Прилагоди ширини',
    fitHeight: 'Прилагоди висини',
    fitPage: 'Цела страница',
    fullSize: 'Стварна величина',
    fullSizeIcon: '1:1',
    custom: 'Прилагођени зум',
    zoomSlider: 'Прикажи клизач за зум',
    percent: (p) => `${p}%`,
    rotateLeft: 'Ротирај улево',
    rotateRight: 'Ротирај удесно',
    toolbarPinned: 'Увек прикажи траку са алаткама',
    zoomIs: (label) => `Зум: ${label}`,
    rotated: (deg) => `Ротирано за ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Здесна налево (M)',
    mangaFromInfo: 'Здесна налево – тако пише у књизи (ComicInfo) (M)',
    fullscreen: 'Цео екран (F11)',
    nextBook: 'Следећа књига (])',
    prevBook: 'Претходна књига ([)',
    pageFailed: 'Није могуће приказати ову страницу.',
    retry: 'Покушај поново',
    bookFailed: 'Није могуће прочитати ову књигу.',
    openExternal: 'Отвори у подразумеваној апликацији',
    download: 'Преузми',
    readerLabel: (name) => `Читач: ${name}`,
    firstOfList: 'Ово је прва књига на списку.',
    lastOfList: 'Ово је последња књига на списку.',
  },

  menus: {
    menuBar: 'Мени',
    file: 'Датотека',
    view: 'Приказ',
    category: 'Категорија',
    read: 'Читање',
    help: 'Помоћ',
    order: 'Редослед',
    zoom: 'Зум',
    paletteTitle: 'Палета команди',
    palettePlaceholder: 'Унесите команду…',
    paletteEmpty: 'Ниједна команда не одговара.',
    aboutTitle: 'О апликацији Comic Commander',
    aboutText:
      'Прегледач стрипова за CBZ, CBR, CB7, CBT и PDF – насловнице у мрежи и уграђени читач.',
    version: 'Верзија',
    platform: 'Платформа',
    license: 'Лиценца',
    licenseText: 'MIT',
    components: 'Компоненте',
    componentsText:
      'Компоненте отвореног кода и њихове лиценце: THIRD-PARTY-NOTICES.txt (испоручује се уз апликацију)',
    source: 'Изворни код',
    close: 'Затвори',
  },

  categories: {
    manageTitle: 'Управљање категоријама',
    listLabel: 'Категорије',
    untitled: '(нова категорија)',
    add: 'Додај',
    remove: 'Уклони',
    moveUp: 'Помери нагоре',
    moveDown: 'Помери надоле',
    importOld: 'Увези стару конфигурацију…',
    title: 'Назив',
    titlePlaceholder: 'Назив фасцикле ако је празно',
    folder: 'Фасцикла',
    folderPlaceholder: '/putanja/do/stripova или ~/Comics',
    folderPlaceholderWeb: 'Фасцикла на серверу, нпр. /comics',
    choose: 'Изабери…',
    extensions: 'Типови датотека',
    icon: 'Икона',
    sizes: 'Величине сличица',
    width: 'Ширина',
    height: 'Висина',
    suffix: 'Суфикс сличица',
    suffixHint: 'Суфикс старих датотека са сличицама поред књига, нпр. „_xl“ за „Strip_xl.jpg“.',
    defaultSize: 'Подразумевана',
    addSize: 'Додај величину',
    removeSize: 'Уклони величину',
    initialFilter: 'Почетни филтер',
    initialFilterHint: 'Користи се када се категорија први пут отвори.',
    empty:
      'Још нема категорија. Додајте једну или увезите конфигурацију старе апликације Comic Commander.',
    save: 'Сачувај',
    cancel: 'Откажи',
    discardQuestion: 'Желите ли да одбаците промене?',
    discard: 'Одбаци',
    keepEditing: 'Настави уређивање',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Изаберите фасциклу.';
        case 'no_extension':
          return 'Изаберите бар један тип датотеке.';
        case 'no_size':
          return 'Потребна је бар једна величина сличица.';
        case 'too_many_sizes':
          return 'Највише пет величина сличица.';
        case 'size_out_of_range':
          return 'Величине морају да буду цели бројеви од 32 до 2000 px.';
        case 'bad_suffix':
          return 'Суфикс не сме да садржи / \\ : и може да има највише 20 знакова.';
      }
    },
    importTitle: 'Увоз старе конфигурације',
    importIntro: (file) => `Категорије пронађене у датотеци ${file}:`,
    importNone: 'Датотека не садржи ниједну употребљиву категорију.',
    importColTitle: 'Назив',
    importColFolder: 'Фасцикла',
    importColTypes: 'Типови датотека',
    importColSizes: 'Величине',
    importColNotes: 'Напомене',
    importSkipped: 'Није увезено:',
    importAdd: 'Додај изабране',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Фасцикла није пронађена (ипак је увезено).';
        case 'unsupported_extension':
          return `Тип датотеке ${note.detail ?? ''} није подржан.`;
        case 'duplicate':
          return 'Већ постоји.';
        case 'invalid_dims':
          return `Величина ${note.detail ?? ''} је изван опсега 32–2000 px.`;
        case 'invalid_dir':
          return 'Путања фасцикле није апсолутна.';
        case 'no_extension':
          return 'Нема подржаног типа датотеке.';
        case 'too_many':
          return 'Достигнуто је ограничење од 50 категорија.';
      }
    },
  },

  folders: {
    label: 'Фасцикле на серверу',
    roots: 'Библиотека',
    listLabel: (path) => `Фасцикле у ${path}`,
    up: 'Ниво више',
    open: 'Отвори',
    use: 'Користи ову фасциклу',
    close: 'Затвори',
    loading: 'Учитавање…',
    empty: 'Овде нема фасцикли.',
    truncated: 'Приказано је само првих 2.000 фасцикли.',
  },

  jobs: {
    thumbsTitle: 'Прављење сличица',
    thumbsIntro:
      'Прави насловнице које недостају, у свим величинама, тако да се мрежа помера без чекања. Апликацију и даље можете да користите, а овај прозор можете да затворите.',
    scope: 'Категорије',
    allCategories: 'Све категорије',
    start: 'Покрени',
    pause: 'Паузирај',
    resume: 'Настави',
    cancel: 'Откажи',
    close: 'Затвори',
    again: 'Покрени поново',
    counting: (found, existing) =>
      `Пребројавање… недостаје: ${n(found)}, већ постоји: ${n(existing)}`,
    progressLabel: 'Напредак',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Направљено',
    skipped: 'Без слике',
    errors: 'Грешке',
    elapsed: 'Протекло',
    remaining: 'Преостало',
    current: 'Тренутно',
    paused: 'Паузирано',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Направљена је # сличица.',
        few: 'Направљене су # сличице.',
        other: 'Направљено је # сличица.',
      }),
    cancelledMessage: (generated) => `Отказано – до сада направљено: ${n(generated)}.`,
    nothingToDo: 'Све насловнице већ постоје.',
    errorListTitle: (count) => `Књиге са грешком (${n(count)})`,
    toolbar: (percent) => `Сличице ${percent}%`,
    toolbarCounting: 'Сличице: пребројавање…',
    menuItem: 'Направи сличице…',
  },

  filing: {
    title: {
      imports: 'Увоз нових стрипова',
      loose: 'Груписање неразврстаних стрипова',
      empty: 'Уклањање празних фасцикли',
      regroup: 'Прегруписавање стрипова',
    },
    intro: {
      imports: 'Прегледа књиге у фасцикли за увоз и за сваку предлаже место.',
      loose:
        'Тражи књиге које се налазе ван фасцикли библиотеке, као и томове од којих је сваки у својој фасцикли („Godzilla 01“, „Godzilla 02“), и предлаже фасциклу.',
      empty: 'Тражи фасцикле у којима нема ниједне датотеке.',
      regroup:
        'Поставља фасцикле серија у други распоред. Премештају се целе фасцикле, са свим што је у њима; називи остају исти.',
    },
    nothingChanges: 'Ништа се не мења док то не потврдите.',
    importFolder: (dir) => `Фасцикла за увоз: ${dir}`,
    look: 'Провери',
    lookAgain: 'Провери поново',
    lookCancelled: 'Отказано – ништа није промењено.',
    keptPlan:
      'Овај план је направљен пре учитавања странице. Проверите поново да бисте обухватили и новије књиге.',
    step: {
      listing: 'Прављење списка књига…',
      reading: 'Читање нових књига…',
      comparing: 'Поређење са библиотеком…',
      planning: 'Избор фасцикли…',
      folders: 'Тражење празних фасцикли…',
      filing: 'Премештање…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} од ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Напредак',
    paused: 'Паузирано',
    pause: 'Паузирај',
    resume: 'Настави',
    cancel: 'Откажи',
    close: 'Затвори',
    nothing: {
      imports: 'У фасцикли за увоз нема књига.',
      loose: 'Све књиге су у фасциклама библиотеке.',
      empty: 'Нема празних фасцикли.',
      regroup: 'Све фасцикле серија су већ у овом распореду.',
    },
    layoutLabel: 'Нове фасцикле',
    layout: {
      auto: 'Као у библиотеци',
      letters2: 'a/ab/Серија',
      letters1: 'a/Серија',
      series: 'Серија',
      flat: 'Без фасцикли',
    },
    proposed: (shape) =>
      `Библиотека нема фасцикле из којих би се видео распоред. Предлог: ${shape} – изнад можете да изаберете други.`,
    order: (branches) => `Препознати распоред: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Нови примерци постојећих књига',
    discard: {
      delete: 'Трајно избриши',
      move: 'Премести у фасциклу за дупликате',
    },
    why: {
      new: 'Нове',
      copy: 'Већ у библиотеци',
      better: 'Боље од оних у библиотеци',
      askCopy: 'Можда већ у библиотеци',
      askBranch: 'Где припадају?',
      taken: 'Друга датотека тамо већ има тај назив',
      noSeries: 'Назив не открива серију',
      unreadable: 'Није могуће прочитати',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Заузимају место старих, које се премештају у фасциклу за дупликате.',
      askCopy: 'Са њима се ништа не дешава док нешто не изаберете.',
      askBranch: 'Са њима се ништа не дешава док нешто не изаберете.',
      taken: 'Остају где јесу.',
      noSeries: 'Ставите их у фасциклу са називом серије и проверите поново.',
      unreadable: 'Остају где јесу.',
    },
    needsDuplicates:
      'Само сервер са фасциклом за дупликате (CC_DUPLICATES_MOVE_DIR) може да замени књигу.',
    allTo: 'Све ове',
    pages,
    sameAs: (path) => `исто као ${path}`,
    maybeSameAs: (path) => `слично као ${path}`,
    whatWith: (name) => `Шта се дешава са: ${name}`,
    stay: 'Остави где јесте',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (нова фасцикла)' : ''}`,
    discardIt: { delete: 'Избриши', move: 'У дупликате' },
    replaceIt: 'Замени стару',
    showMore: (count) => `Прикажи још ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Још # долази на ред при следећој провери.',
        few: 'Још # долазе на ред при следећој провери.',
        other: 'Још # долази на ред при следећој провери.',
      }),
    unseen: (count) =>
      `Књиге у библиотеци без познате насловнице: ${n(count)}. Њихов други примерак препознаје се само по називу. Помаже „Направи сличице“.`,
    mountPoints:
      'И место диска који тренутно није монтиран изгледа празно: проверите да ли је неко такво на списку.',
    folderCount: (count) => `Празно, заједно са празним потфасциклама: ${folders(count)}`,
    emptyToo: 'Уклањају се и празне фасцикле.',
    intoSeries: 'У фасциклу своје серије',
    merges: 'Фасцикле исте серије',
    mergesHint:
      'Њихове књиге иду у једну фасциклу; књига чији је назив датотеке тамо заузет остаје где јесте.',
    nearly: 'Можда иста серија',
    seriesHint:
      'Изаберите књиге једне серије и упишите њен назив: иду у њену фасциклу – постојећу или нову.',
    seriesName: 'Назив серије',
    giveSeries: 'Додели',
    clearSeries: 'Поништи доделу',
    filterBooks: 'Филтрирај књиге',
    lastBooks: (count, when) => `Последњи пут: ${books(count)}, ${when}.`,
    undoingBooks: 'Књиге се враћају тамо одакле су последњи пут премештене.',
    regroupHint: (command: string) => `Књиге исте серије се овде не спајају. То ради „${command}“.`,
    areaLabel: 'Део библиотеке',
    wholeCategory: 'Цела категорија',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Нови распоред',
    chooseShape: 'Изаберите',
    askShape:
      'Изаберите нови распоред: затим се приказује списак фасцикли, пре него што се било шта премести.',
    lastRun: (count, area, shape, when) =>
      `Последњи пут: ${folders(count)}${area ? ` из ${area}` : ''} у распоред ${shape}, ${when}.`,
    undo: 'Опозови…',
    undoing: 'Фасцикле се враћају тамо одакле су последњи пут премештене.',
    notBack: 'Не враћај',
    nothingBack: 'Ништа од последњег премештања није могуће вратити.',
    filterFolders: 'Филтрирај фасцикле',
    allFolders: 'Све',
    moveFolder: (from, to) => `Премести ${from} у ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – тамо већ нешто постоји, па фасцикла остаје`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Ниједна фасцикла није изабрана.'
        : `За премештање: ${folders(count)} са ${withBooks(bookCount)}`,
    regroupStays: 'Шта остаје како јесте',
    there: (count) =>
      pick(count, {
        one: '# фасцикла је већ на свом месту',
        few: '# фасцикле су већ на свом месту',
        other: '# фасцикли је већ на свом месту',
      }),
    loose: (count) =>
      pick(count, {
        one: '# неразврстана књига',
        few: '# неразврстане књиге',
        other: '# неразврстаних књига',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# друга фасцикла',
        few: '# друге фасцикле',
        other: '# других фасцикли',
      })} са ${withBooks(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Премештена је # фасцикла серије.',
        few: 'Премештене су # фасцикле серија.',
        other: 'Премештено је # фасцикли серија.',
      }),
    emptyGone: (count) => `Уклоњено празних фасцикли: ${n(count)}.`,
    skippedFolders: (count) => `Остало где јесте: ${folders(count)}`,
    unknownFolder: 'Фасцикла',
    folderBecause: {
      already_exists: 'Тамо већ постоји нешто са овим називом.',
      not_found: 'Фасцикла више не постоји.',
      plan_expired: 'Фасцикла је измењена после провере.',
      other_drive: 'Прешла би на други диск – фасцикле се само премештају, никад не копирају.',
      move_failed: 'Није могуће преместити фасциклу.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `За разврставање: ${books(file)}${newFolders ? ` (ново: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `За замену: ${books(replace)}` : '',
        stay ? `Остаје: ${books(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# нови примерак се трајно брише из фасцикле за увоз.',
        few: '# нова примерка се трајно бришу из фасцикле за увоз.',
        other: '# нових примерака се трајно брише из фасцикле за увоз.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# нови примерак се премешта у фасциклу за дупликате.',
        few: '# нова примерка се премештају у фасциклу за дупликате.',
        other: '# нових примерака се премешта у фасциклу за дупликате.',
      }),
    apply: {
      books: 'Изврши',
      regroup: 'Премести фасцикле',
      back: 'Врати назад',
      folders: (count) => `Уклони ${theFolders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Разврстано: ${books(filed)}`,
        replaced ? `замењено: ${n(replaced)}` : '',
        discarded ? `одбачено: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Уклоњено: ${folders(count)}.`,
    foldersLeft: (count) => `Више није празно, па остаје: ${folders(count)}.`,
    stopped: 'Отказано – остатак није дирнут.',
    coversLeft: (count) =>
      pick(count, {
        one: '# слика насловнице није могла да се премести уз књигу.',
        few: '# слике насловница нису могле да се преместе уз књиге.',
        other: '# слика насловница није могло да се премести уз књиге.',
      }),
    skipped: (count) => `Остало где јесте: ${books(count)}`,
    unknownBook: 'Књига',
    skippedBecause: {
      already_exists: 'Већ постоји датотека са овим називом.',
      duplicate_changed: 'Датотека је измењена после провере или ипак није други примерак.',
      other_drive: 'На другом је диску – датотеке се само премештају, никад не копирају.',
    },
    toolbar: (percent) => (percent === null ? 'Разврставање…' : `Разврставање ${percent}%`),
  },

  duplicates: {
    find: 'Пронађи дупликате…',
    findTitle: 'Тражење дупликата',
    intro: (category) =>
      `Тражи књиге у категорији „${category}“ које постоје двапут: иста датотека, исти том у другом скену, датотеци или формату, или исти назив.`,
    noCategory: 'Прво отворите категорију са књигама.',
    stages: 'Шта се тражи',
    stageIdentical: 'Истоветне датотеке (увек)',
    stageSimilar: 'Исте прве странице у другој датотеци или другом формату',
    stageScan: 'Исти том у другом скену – пореди све странице вероватних кандидата',
    stageName: 'Исти назив (Strip 01 / Strip 1) – предлог који ви потврђујете',
    markSimilar:
      'Одмах означи за уклањање примерке са истим страницама (иначе само истоветне датотеке – остале потврђујете за сваку групу)',
    markScan:
      'Означи и други скен истог тома ако се поклапа бар 90% страница (само унутар исте фасцикле највишег нивоа, никад онај са већим страницама; црно-бело издање или други језик могу да изгледају исто)',
    scope: 'Где се тражи',
    scopeAll: (count) => `Цела категорија (${books(count)})`,
    scopePart: (name, count) => `Само „${name}“ (${books(count)})`,
    threshold: 'Колико прве странице морају да буду сличне',
    thresholds: { strict: 'Веома сличне', normal: 'Нормално', loose: 'Приближно' },
    rulesTitle: 'Који примерак остаје',
    rulesHint: 'Одозго надоле: одлучује прво правило по којем се примерци разликују.',
    rule: {
      complete: 'Без страница које недостају',
      noCopyName: 'Назив без ознаке копије',
      nameStyle: 'Жељени стил назива',
      format: 'Жељени формат',
      resolution: 'Веће странице (од 15%)',
      noExtras: 'Без додатних страница на почетку или крају',
      pages: 'Више страница',
      shortestPath: 'Краћа путања',
      largerFile: 'Већа датотека',
      newest: 'Најновији',
      oldest: 'Најстарији',
      hasComicInfo: 'Са ComicInfo подацима',
      sameBytes: 'Прва од истоветних датотека',
      preferred: 'Онај из библиотеке',
    },
    nameStyle: 'Стил назива',
    nameStyles: {
      underscores: 'Са доњим цртама (Asterix_01)',
      spaces: 'Са размацима (Asterix 01)',
    },
    ruleUp: (name) => `Помери „${name}“ нагоре`,
    ruleDown: (name) => `Помери „${name}“ надоле`,
    formatOrder: 'Формати, жељени на првом месту',
    formatUp: (name) => `Дај већу предност формату ${name}`,
    start: 'Тражи',
    again: 'Тражи поново',
    pause: 'Паузирај',
    resume: 'Настави',
    cancel: 'Откажи',
    close: 'Затвори',
    show: (count) => `Прикажи ${theGroups(count)}`,
    phase: {
      listing: 'Прављење списка књига…',
      hashing: 'Поређење датотека…',
      fingerprinting: 'Поређење првих страница…',
      scanning: 'Поређење свих страница кандидата…',
      grouping: 'Сређивање резултата…',
    },
    starting: 'Покретање…',
    progressLabel: 'Напредак',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Паузирано',
    none: 'Нису пронађени дупликати.',
    found: (g, b) => `Пронађено: ${groups(g)} са ${withBooks(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`без провере истог садржаја: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`није отворено: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['други скенови нису тражени'] : []),
        ...(left.scanning ? [`није упоређено страницу по страницу: ${books(left.scanning)}`] : []),
      ];
      return `Претрага је отказана – резултат није потпун${parts.length ? ` (${parts.join('; ')})` : ''}. Поновна претрага се наставља одатле.`;
    },
    duration: (time) => `Трајање ${time}`,
    times: (no, of, time, left) =>
      `Фаза ${n(no)} од ${n(of)} · Трајање ${time}${left === null ? '' : ` · још ${left} у овој фази`}`,
    about: (minutes) => {
      if (minutes < 1) return 'мање од једног минута';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `око ${m} мин` : m === 0 ? `око ${h} ч` : `око ${h} ч ${m} мин`;
    },
    truncatedNote: 'Више од 200.000 књига – остатак није прегледан.',
    notComparable: (count) =>
      pick(count, {
        one: '# књига није могла да се упореди по страницама (једнобојна насловна страница).',
        few: '# књиге нису могле да се упореде по страницама (једнобојна насловна страница).',
        other: '# књига није могло да се упореди по страницама (једнобојна насловна страница).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# књига није могла да се упореди страницу по страницу (мање од 5 страница, превелика или оштећена).',
        few: '# књиге нису могле да се упореде страницу по страницу (мање од 5 страница, превелике или оштећене).',
        other:
          '# књига није могло да се упореди страницу по страницу (мање од 5 страница, превелике или оштећене).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: '# књига није могла да се прочита.',
        few: '# књиге нису могле да се прочитају.',
        other: '# књига није могло да се прочита.',
      }),
    cachePartly:
      'Претрага није могла да запамти све што је прочитала – следећа ће неке књиге читати поново.',
    cacheNone: 'Претрага није могла да сачува оно што је прочитала – следећа почиње из почетка.',
    toolbarDone: (g) => `Дупликати: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Дупликати…' : `Дупликати ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Дупликати · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} за уклањање из ${fromGroups(from)} (${bytes(size)})`,
    suggested: yourCall,
    groupPlan: (remove, open) =>
      `1 остаје, ${n(remove)} за уклањање${open ? `, ${yourCall(open)}` : ''}`,
    undecided: (count) => `неодлучено: ${n(count)}`,
    groupsLabel: 'Групе',
    copiesLabel: (pos, count, kind) => `Група ${n(pos)} од ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'одлучено',
    groupUndecided: 'неодлучено',
    groupNothing: 'нема шта да се уклони',
    groupShown: 'само за увид',
    onlyShown: (count) => `${n(count)} само за увид`,
    kind: {
      identical: 'истоветно',
      scan: 'исти том',
      similar: 'исте прве странице',
      contained: 'једно садржано у другом',
      partial: 'делимично исто',
      name: 'исти назив',
    },
    state: {
      keep: 'Остаје',
      remove: 'Уклања се',
      suggested: 'Дупликат? – ви одлучујете',
      same: 'Иста датотека (други назив)',
      open: 'Неодлучено',
      shown: 'Није дупликат – само за увид',
    },
    reason: (rule) => `разлог: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'ваш избор',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `изнутра је ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} по страници`,
    brokenPages: (count) =>
      pick(count, {
        one: '# нечитљива страница',
        few: '# нечитљиве странице',
        other: '# нечитљивих страница',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (медијана)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% страница налази се и у ${name === null ? 'примерку који остаје' : `књизи „${name}“`}`,
    containedIn: (name) => `садржано у „${name}“`,
    contains: (name) => `садржи „${name}“`,
    samePages: 'све странице су исте',
    gap: (at, mine, theirs) => {
      if (theirs === 0) return `${pages(mine)} само овде, ${AT[at]}`;
      if (mine === 0) {
        return `${pick(theirs, {
          one: 'овде недостаје # страница',
          few: 'овде недостају # странице',
          other: 'овде недостаје # страница',
        })}, ${AT[at]}`;
      }
      if (mine === theirs) {
        return `${pick(mine, {
          one: '# страница се разликује',
          few: '# странице се разликују',
          other: '# страница се разликује',
        })} ${AT[at]}`;
      }
      return `${pages(mine)} овде, ${n(theirs)} тамо, ${AT[at]}`;
    },
    moreGaps: (count) =>
      pick(count, { one: 'и још # разлика', few: 'и још # разлике', other: 'и још # разлика' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'референца' : `разликује се за ${d} од 64`),
    links: (count) =>
      pick(count, {
        one: '# назив за ову датотеку',
        few: '# назива за ову датотеку',
        other: '# назива за ову датотеку',
      }),
    keepThis: 'Задржи овај',
    mark: 'Уклони',
    unmark: 'Не уклањај',
    read: 'Читај',
    applyRules: 'Примени правила',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Рашчисти…'
        : `Рашчисти ${copies(count)} из ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Више…',
    less: 'Мање',
    advanced: 'Напредно: шта се тражи и који примерак остаје',
    script: 'Извези скрипту…',
    rules: 'Правила…',
    help: 'Enter задржава примерак, размакница га означава, а Delete рашчишћава означене примерке.',
    webNote:
      'Enter задржава примерак, а размакница га означава. Овај сервер нема фасциклу за дупликате: извезите скрипту и сами је покрените или му одредите фасциклу (упутство за сервер, „Cleaning up duplicates“).',
    empty: 'Нема више дупликата.',
    dedupeTitle: { trash: 'Рашчишћавање дупликата', move: 'Премештање у фасциклу за дупликате' },
    wayLegend: 'Куда',
    wayTrash: 'У корпу за отпатке',
    wayMove: 'У фасциклу за дупликате',
    wayFolder: (path) => `Фасцикла: ${path}`,
    wayNoFolder: 'Фасцикла још није изабрана.',
    wayFolderHint:
      'Празна фасцикла на истом диску. Путања унутар категорије се задржава, скенирање прескаче ову фасциклу, а празните је ви.',
    chooseFolder: 'Изабери фасциклу…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# књига није укључена',
        few: '# књиге нису укључене',
        other: '# књига није укључено',
      })}: сервер премешта само примерке са истим бајтовима или са потпуно истим страницама.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# слика насловнице поред њих није могла да се премести.',
        few: '# слике насловница поред њих нису могле да се преместе.',
        other: '# слика насловница поред њих није могло да се премести.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} из ${fromGroups(g)} ${pick(count, {
        one: 'премешта се',
        few: 'премештају се',
        other: 'премешта се',
      })} ${TO[way]} (${bytes(size)}), заједно са сликама насловница поред њих. Свака се непосредно пре тога поново проверава – датотека која је измењена после претраге остаје.`,
    dedupeKeep: 'остаје',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# група без одлуке остаје каква јесте.',
        few: '# групе без одлуке остају какве јесу.',
        other: '# група без одлуке остаје како јесте.',
      }),
    dedupePartial:
      'Претрага је отказана: међу књигама које није прегледала можда постоји бољи примерак.',
    dedupeConfirm: (count, way) => `Премести ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ништа није премештено ${TO[way]}.`
        : `${pick(count, {
            one: 'Премештена је # књига',
            few: 'Премештене су # књиге',
            other: 'Премештено је # књига',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Отказано – остатак остаје где јесте.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# књига је остала где јесте:',
        few: '# књиге су остале где јесу:',
        other: '# књига је остало где јесте:',
      }),
    scriptTitle: 'Извоз скрипте за рашчишћавање',
    scriptIntro: (count, size) =>
      `Shell скрипта за ${copies(count)} (${bytes(size)}) коју сами прочитате и покренете тамо где се налази библиотека – Comic Commander је никад не покреће сам. Сваки корак поново проверава датотеке.`,
    scriptAction: 'Шта скрипта ради',
    scriptMove: 'Премешта примерке у фасциклу',
    scriptDelete: 'Трајно брише примерке',
    scriptTarget: 'Фасцикла за примерке',
    scriptTargetHint:
      'Празна или већ коришћена за ово, са путањом која важи тамо где се скрипта покреће.',
    scriptReplace: 'Замени почетак путања',
    scriptReplaceHint:
      'Када се библиотека другачије зове тамо где се скрипта покреће – у контејнеру /comics, на хосту /mnt/user/Comics.',
    scriptFrom: 'Почетак овде',
    scriptTo: 'Почетак тамо',
    scriptPreview: 'Први кораци',
    scriptPreviewing: 'Израда прегледа…',
    scriptMaking: 'Израда скрипте…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# путања почиње другачије и остаје непромењена.',
        few: '# путање почињу другачије и остају непромењене.',
        other: '# путања почиње другачије и остаје непромењено.',
      }),
    scriptLeftOut: (count) =>
      `Изостављено: ${copies(count)} – називи са контролним знаковима не могу да стоје у скрипти.`,
    scriptSave: 'Сачувај…',
    scriptDownload: 'Преузми',
    scriptStore: 'Сачувај на серверу',
    scriptCopy: 'Копирај',
    scriptSaved: (name) => `Сачувано: ${name}. Покрените је командом: sh <датотека>`,
    scriptStored: (path) =>
      `Сачувано: ${path} – то је путања у контејнеру; на хосту погледајте у фасцикли која је мапирана на /config. Тамо је покрените командом: sh <датотека>`,
    scriptCopied: 'Копирано.',
    scriptNotCopied: 'Копирање није успело – користите датотеку.',
  },
};

export default texts;
