import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('cy');

// The noun stays in the singular after a number; what changes is its first letter: soft after
// 2, aspirate after 3 (masculine nouns) and 6. „ffolder“, „ffeil“, „fformat“, „grŵp“ never change.
const books = (count: number) =>
  pick(count, {
    zero: '# llyfr',
    one: '# llyfr',
    two: '# lyfr',
    few: '# llyfr',
    many: '# llyfr',
    other: '# llyfr',
  });
const volumes = (count: number) =>
  pick(count, {
    zero: '# cyfrol',
    one: '# gyfrol',
    two: '# gyfrol',
    few: '# cyfrol',
    many: '# chyfrol',
    other: '# cyfrol',
  });
const pages = (count: number) =>
  pick(count, {
    zero: '# tudalen',
    one: '# dudalen',
    two: '# dudalen',
    few: '# tudalen',
    many: '# thudalen',
    other: '# tudalen',
  });
const copies = (count: number) =>
  pick(count, {
    zero: '# copi',
    one: '# copi',
    two: '# gopi',
    few: '# chopi',
    many: '# chopi',
    other: '# copi',
  });
const folders = (count: number) => pick(count, { other: '# ffolder' });
const files = (count: number) => pick(count, { other: '# ffeil' });
const groups = (count: number) => pick(count, { other: '# grŵp' });

/** „3 munud yn ôl“. */
const ago = (ms: number, now: number): string => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'nawr';
  if (s < 3600) {
    return pick(Math.floor(s / 60), {
      zero: '# munud yn ôl',
      one: '# munud yn ôl',
      two: '# funud yn ôl',
      few: '# munud yn ôl',
      many: '# munud yn ôl',
      other: '# munud yn ôl',
    });
  }
  if (s < 86400) return pick(Math.floor(s / 3600), { other: '# awr yn ôl' });
  return `ar ${dateTime(ms)}`;
};

const reveal = (): string => {
  switch (fileManager()) {
    case 'finder':
      return 'Dangos yn Finder';
    case 'explorer':
      return 'Dangos yn Explorer';
    default:
      return 'Dangos yn y rheolwr ffeiliau';
  }
};

const TO = { trash: 'i’r sbwriel', move: 'i’r ffolder dyblygiadau' };
const AT = { start: 'ar y dechrau', middle: 'yn y canol', end: 'ar y diwedd' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Categori ${i + 1}`]),
    ),
    'app.palette': 'Palet gorchmynion…',
    'app.manageCategories': 'Rheoli categorïau…',
    'app.importConfig': 'Mewnforio hen ffurfweddiad…',
    'app.generateThumbs': 'Creu mân-luniau…',
    'app.findDuplicates': 'Canfod dyblygiadau…',
    'app.showDuplicates': 'Dangos dyblygiadau',
    'app.importBooks': 'Mewnforio comics newydd…',
    'app.groupBooks': 'Grwpio comics rhydd…',
    'app.regroupBooks': 'Ailgrwpio comics…',
    'app.removeEmptyFolders': 'Dileu ffolderi gwag…',
    'app.settings': 'Gosodiadau…',
    'app.defaultApp': 'Gosod yn ap diofyn ar gyfer comics…',
    'app.about': 'Ynghylch Comic Commander',
    'app.quit': 'Gadael',
    'app.rescan': 'Sganio’r categori eto',
    'app.focusMenu': 'Bar dewislen',
    'view.focusFilter': 'Hidlo',
    'view.mode.flat': 'Golwg: pob llyfr',
    'view.mode.series': 'Golwg: cyfresi',
    'view.mode.folders': 'Golwg: ffolderi',
    'view.look.grid': 'Gwedd: grid',
    'view.look.shelf': 'Gwedd: silff',
    'view.look.toggle': 'Newid rhwng grid a silff',
    'view.sizeUp': 'Cloriau mwy',
    'view.sizeDown': 'Cloriau llai',
    'view.sort.path': 'Trefn: ffolder ac enw',
    'view.sort.name': 'Trefn: enw ffeil',
    'view.sort.series': 'Trefn: cyfres a rhif',
    'view.sort.date': 'Trefn: diweddaraf yn gyntaf',
    'view.sort.size': 'Trefn: mwyaf yn gyntaf',
    'view.toTop': 'I’r brig',
    'view.toBottom': 'I’r gwaelod',
    'grid.left': 'Cyrchwr i’r chwith',
    'grid.right': 'Cyrchwr i’r dde',
    'grid.up': 'Cyrchwr i fyny',
    'grid.down': 'Cyrchwr i lawr',
    'grid.pageUp': 'Tudalen i fyny',
    'grid.pageDown': 'Tudalen i lawr',
    'grid.home': 'Llyfr cyntaf',
    'grid.end': 'Llyfr olaf',
    'grid.read': 'Darllen',
    'grid.menu': 'Gweithredoedd ar gyfer y llyfr…',
    'grid.escape': 'Clirio’r hidlydd',
    'grid.levelUp': 'I fyny un lefel',
    'book.openExternal': 'Agor gyda’r ap diofyn',
    'book.download': 'Lawrlwytho',
    'book.reveal': reveal(),
    'book.filterSeries': 'Hidlo yn ôl y gyfres',
    'book.openFolder': 'Agor y ffolder',
    'book.copyPath': 'Copïo’r llwybr',
    'reader.next': 'Tudalen nesaf',
    'reader.prev': 'Tudalen flaenorol',
    'reader.right': 'Tudalen i’r dde',
    'reader.left': 'Tudalen i’r chwith',
    'reader.first': 'Tudalen gyntaf',
    'reader.last': 'Tudalen olaf',
    'reader.rightEnd': 'Tudalen olaf i’r dde',
    'reader.leftEnd': 'Tudalen olaf i’r chwith',
    'reader.toggleMode': 'Tudalen sengl / parhaus',
    'reader.zoom.width': 'Ffitio’r lled',
    'reader.zoom.height': 'Ffitio’r uchder',
    'reader.zoom.page': 'Ffitio’r dudalen',
    'reader.zoom.full': 'Maint llawn',
    'reader.zoom.next': 'Modd chwyddo nesaf',
    'reader.zoom.prev': 'Modd chwyddo blaenorol',
    'reader.zoomIn': 'Chwyddo mewn',
    'reader.zoomOut': 'Chwyddo allan',
    'reader.toggleZoomSlider': 'Dangos y llithrydd chwyddo',
    'reader.rotateLeft': 'Cylchdroi i’r chwith',
    'reader.rotateRight': 'Cylchdroi i’r dde',
    'reader.toggleToolbar': 'Dangos y bar offer bob amser',
    'reader.toggleRtl': 'O’r dde i’r chwith (manga)',
    'reader.fullscreen': 'Sgrin lawn',
    'reader.nextBook': 'Llyfr nesaf',
    'reader.prevBook': 'Llyfr blaenorol',
    'reader.close': 'Yn ôl i’r cloriau',
  },
  errors: {
    not_found: 'Nid yw’r ffolder yn bodoli.',
    permission_denied: 'Gwrthodwyd mynediad.',
    not_a_directory: 'Nid ffolder yw hwn.',
    invalid_path: 'Rhowch lwybr absoliwt (neu un sy’n dechrau gyda ~).',
    no_home_directory: 'Nid oedd modd pennu eich ffolder cartref.',
    io: 'Nid oedd modd darllen y ffolder.',
    invalid_categories: 'Nid oedd modd cadw’r categorïau – gwiriwch y cofnodion.',
    invalid_legacy_config: 'Nid ffurfweddiad yr hen Comic Commander yw’r ffeil hon.',
    unknown_category: 'Nid yw’r categori hwn yn bodoli mwyach.',
    archive_error: 'Mae’r llyfr wedi’i ddifrodi neu mewn fformat na ellir ei ddarllen.',
    archive_too_large: 'Mae’r llyfr yn rhy fawr i’w ddarllen yn ddiogel.',
    archive_encrypted: 'Mae’r llyfr wedi’i amgryptio.',
    unsupported_format: 'Nid yw’r fformat llyfr hwn yn cael ei gynnal eto.',
    unsupported_image: 'Nid oes modd darllen y ddelwedd.',
    no_image: 'Nid oes delwedd yn y llyfr.',
    timeout: 'Cymerodd darllen y llyfr ormod o amser.',
    busy: 'Gormod i’w wneud ar hyn o bryd – rhowch gynnig arall arni.',
    unknown_book: 'Nid yw’r llyfr ar y rhestr mwyach – sganiwch y categori eto.',
    program_not_found: 'Nid oedd modd cychwyn y rheolwr ffeiliau.',
    job_running: 'Mae’r dasg hon eisoes ar waith.',
    invalid_menu: 'Nid oedd modd llunio’r ddewislen.',
    outside_library: 'Rhaid i’r ffolder fod y tu mewn i lyfrgell y gweinydd.',
    invalid_settings: 'Nid allforiad o osodiadau Comic Commander yw’r ffeil hon.',
    duplicate_changed:
      'Mae’r ffeil wedi newid ers y chwiliad, neu nid yw’n gopi union wedi’r cyfan – fe’i gadawyd lle mae hi.',
    trash_failed: 'Nid oedd modd symud y ffeil i’r sbwriel.',
    already_exists: 'Mae ffeil â’r enw hwn eisoes yn y ffolder dyblygiadau.',
    other_drive:
      'Mae’r ffolder dyblygiadau ar yriant arall – caiff ffeiliau eu symud yn unig, byth eu copïo.',
    read_only: 'Mae’r llyfrgell ar gael i’w darllen yn unig: nid oes modd symud dim.',
    move_failed: 'Nid oedd modd symud y ffeil.',
    invalid_move_dir:
      'Ni all y ffolder hwn dderbyn dyblygiadau. Dewiswch ffolder gwag (neu’r un a ddefnyddiwyd o’r blaen) nad yw’n gategori ac nad yw’n cynnwys un.',
    invalid_import_dir:
      'Nid oes modd defnyddio ffolder mewnforio’r gweinydd: rhaid iddo fodoli, bod yn ysgrifenadwy a pheidio â chynnwys categori.',
    plan_expired: 'Nid yw’r cynllun hwn yn ddilys mwyach – edrychwch eto.',
    old_set_aside:
      'Mae’r hen lyfr yn y ffolder dyblygiadau: ni allai’r un newydd gymryd ei le, ac nid oedd modd symud yr hen un yn ôl.',
    moved_partly:
      'Dim ond rhan o’r ffolder a symudwyd: mae’r gweddill yn yr hen le o hyd. Edrychwch ar y ddau.',
    exports_full: 'Mae’r ffolder sgriptiau ar y gweinydd yn llawn – dilëwch hen rai yno.',
    export_too_large: 'Byddai’r sgript yn rhy fawr. Glanhewch ran o’r copïau yn gyntaf.',
    invalid_export: 'Rhowch lwybrau absoliwt, fel /mnt/user/Comics.',
    backend_unavailable: 'Nid yw’r gwasanaeth cefndir yn ateb.',
    unknown: 'Aeth rhywbeth o’i le.',
  },
  settings: {
    title: 'Gosodiadau',
    search: 'Chwilio’r gosodiadau',
    searchPlaceholder: 'Chwilio…',
    sectionsLabel: 'Adrannau',
    sections: {
      general: 'Cyffredinol',
      grid: 'Cloriau',
      reader: 'Darllenydd',
      thumbs: 'Mân-luniau',
      storage: 'Storfa dros dro',
      file: 'Allforio a mewnforio',
    },
    results: (count) =>
      pick(count, {
        zero: 'Canfuwyd # gosodiad',
        one: 'Canfuwyd # gosodiad',
        two: 'Canfuwyd # osodiad',
        few: 'Canfuwyd # gosodiad',
        many: 'Canfuwyd # gosodiad',
        other: 'Canfuwyd # gosodiad',
      }),
    noResults: 'Nid oes gosodiad sy’n cyfateb.',
    labels: {
      'general.language': 'Iaith',
      'appearance.theme': 'Thema lliwiau',
      'grid.titles': 'Dangos enw’r ffeil o dan bob clawr',
      'grid.look': 'Gwedd categori newydd',
      'grid.size': 'Maint cloriau categori newydd',
      'reader.mode': 'Tudalennau',
      'reader.zoom': 'Chwyddo',
      'reader.rtl': 'Darllen o’r dde i’r chwith (manga)',
      'reader.preload': 'Tudalennau i’w llwytho ymlaen llaw',
      'reader.zoomSlider': 'Dangos y llithrydd chwyddo',
      'reader.toolbarPinned': 'Dangos y bar offer bob amser',
      'thumbs.auto': 'Creu cloriau coll ar ôl pob sgan',
      'thumbs.threads': 'Nifer yr edafedd wrth greu mân-luniau',
      'covers.readSidecars': 'Defnyddio mân-luniau wrth ymyl y llyfrau',
      'covers.writeSidecars': 'Cadw cloriau newydd wrth ymyl y llyfrau',
      'covers.cacheLimitMb': 'Storfa’r cloriau, uchafswm (MB)',
      'reader.cacheLimitMb': 'Tudalennau wedi’u dadbacio, uchafswm (MB)',
    },
    hints: {
      'general.language': 'Mae’n newid ar unwaith, heb ailgychwyn.',
      'appearance.theme':
        '“Tywyll” yw thema’r hen Comic Commander; mae “Papur” ac “Inc” wedi’u gwneud ar gyfer comics.',
      'grid.titles': '',
      'grid.look': 'Mae categori rydych chi wedi’i agor o’r blaen yn cadw ei wedd ei hun.',
      'grid.size': 'Mae categori rydych chi wedi’i agor o’r blaen yn cadw ei faint ei hun.',
      'reader.mode': 'Un dudalen ar y tro, neu’r holl dudalennau o dan ei gilydd.',
      'reader.zoom':
        'Sut mae’r darllenydd yn ffitio tudalen. Mae’n cofio beth rydych chi’n ei ddewis yno.',
      'reader.rtl':
        'Caiff llyfrau eu darllen o’r dde i’r chwith beth bynnag os yw eu ComicInfo yn dweud hynny.',
      'reader.preload': 'Gyda mwy o dudalennau, mae troi’n gyflymach ond mae angen mwy o gof.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Mae’n rhedeg yn dawel yn y cefndir; mae ei ddiffodd yn arbed y batri ac yn gadael i NAS gysgu.',
      'thumbs.threads':
        'Mae 0 yn dewis nifer sy’n addas i’r cyfrifiadur hwn (4 ar y mwyaf). Mae gwerth uwch yn creu cynifer â hynny o gloriau ar yr un pryd; mae angen mwy o gof arno a gall fod yn arafach ar un ddisg galed.',
      'covers.readSidecars':
        'Ffeiliau fel “Band.jpg” neu “Band_xl.jpg” a adawyd yno gan yr hen Comic Commander.',
      'covers.writeSidecars':
        'Wedi’i ddiffodd fel arfer: nid yw Comic Commander yn ysgrifennu dim i’ch ffolderi comics. O’i droi ymlaen, caiff pob clawr newydd ei gadw wrth ymyl ei lyfr hefyd (“Band.cbz.jpg”) – ni chaiff ffeiliau sydd yno eisoes eu disodli byth.',
      'covers.cacheLimitMb': 'Y cloriau hynaf sy’n mynd gyntaf pan fydd y storfa’n llawn.',
      'reader.cacheLimitMb':
        'Caiff tudalennau llyfrau 7z a RAR solet eu dadbacio unwaith i’w darllen.',
    },
    options: {
      'general.language': { system: 'Fel y system' },
      'appearance.theme': {
        dark: 'Tywyll',
        light: 'Golau',
        system: 'Fel y system',
        paper: 'Papur',
        ink: 'Inc',
      },
      'grid.look': { grid: 'Grid', shelf: 'Silff' },
      'grid.size': {
        category: 'Maint diofyn y categori',
        smallest: 'Y lleiaf',
        largest: 'Y mwyaf',
      },
      'reader.mode': { single: 'Tudalen sengl', continuous: 'Parhaus' },
      'reader.zoom': {
        width: 'Ffitio’r lled',
        height: 'Ffitio’r uchder',
        page: 'Ffitio’r dudalen',
        full: 'Maint llawn',
        custom: 'Chwyddo personol',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'wedi newid',
    resetSection: 'Ailosod yr adran hon',
    resetAll: 'Ailosod pob gosodiad',
    resetAllQuestion: 'Ailosod pob gosodiad i’w werth diofyn?',
    reset: 'Ailosod',
    cancel: 'Canslo',
    close: 'Cau',
    usageTitle: 'Mewn defnydd',
    usageLoading: 'Yn mesur…',
    coverUsage: (count, size) => `Cloriau: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Tudalennau wedi’u dadbacio: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Clirio storfa’r cloriau',
    clearPages: 'Clirio tudalennau wedi’u dadbacio',
    cleared: 'Cliriwyd y storfa.',
    clearFailed: 'Nid oedd modd clirio’r storfa.',
    clearWhileJob: 'Nid nawr – mae mân-luniau’n cael eu creu.',
    defaultAppTitle: 'Ap diofyn ar gyfer comics',
    defaultAppIntroDirect:
      'Agor ffeiliau comics (.cbz, .cbr, .cb7, .cbt) yn uniongyrchol yn Comic Commander wrth eu clicio ddwywaith.',
    defaultAppIntroWindows:
      'Cofrestru Comic Commander ar gyfer ffeiliau comics (.cbz, .cbr, .cb7, .cbt). Os yw Windows eisoes yn defnyddio ap arall ar gyfer fformat, bydd Gosodiadau Windows yn agor er mwyn i chi gadarnhau.',
    defaultAppUnavailable:
      'Dim ond yn yr ap sydd wedi’i osod o becyn y mae modd dewis yr ap diofyn (nid mewn fersiwn datblygu lleol).',
    defaultAppFormatsLabel: 'Fformatau comics',
    defaultAppLoading: 'Yn gwirio’r ap diofyn presennol…',
    defaultAppLoadFailed: 'Nid oedd modd gwirio’r ap diofyn presennol.',
    defaultAppIsDefault: 'Ap diofyn',
    defaultAppOther: (app) => `Ar hyn o bryd: ${app}`,
    defaultAppNotDefault: 'Heb ei osod',
    defaultAppUnknown: 'Anhysbys',
    defaultAppAllSet: 'Comic Commander yw’r ap diofyn ar gyfer pob fformat comics.',
    defaultAppApplyAll: 'Gosod ar gyfer pob fformat comics',
    defaultAppApplySelected: (count) =>
      pick(count, { other: 'Gosod ar gyfer # fformat a ddewiswyd' }),
    defaultAppOpenSettings: 'Gosod yng Ngosodiadau Windows…',
    defaultAppSelectAll: 'Dewis pob un',
    defaultAppRefresh: 'Gwirio eto',
    defaultAppApplied:
      'Comic Commander yw’r ap diofyn bellach ar gyfer y fformatau comics a ddewiswyd.',
    defaultAppOpenedSettings:
      'Wedi cofrestru. Cadarnhewch y fformatau comics yng Ngosodiadau Windows – bydd y statws yn diweddaru pan ddewch yn ôl.',
    defaultAppCancelled: 'Canslwyd – ni newidiwyd yr ap diofyn.',
    defaultAppPartial: (failed) => `Nid oedd modd newid rhai fformatau (${failed}).`,
    defaultAppFailed: (reason) => `Nid oedd modd gosod yr ap diofyn: ${reason}`,
    fileIntro:
      'Yr holl osodiadau mewn un ffeil – i’w cadw, neu i fynd â nhw i gyfrifiadur arall. Nid yw categorïau na safleoedd darllen yn rhan ohoni.',
    fileIntroWeb:
      'Yr holl osodiadau mewn un ffeil. Mewn porwr, mae’r iaith, y lliwiau a’r darllenydd yn perthyn i’r ddyfais hon; mae terfynau’r storfa’n perthyn i’r gweinydd.',
    export: 'Allforio…',
    import: 'Mewnforio…',
    exported: (name) => `Cadwyd fel ${name}.`,
    imported: (count) =>
      pick(count, {
        zero: 'Mewnforiwyd # gosodiad.',
        one: 'Mewnforiwyd # gosodiad.',
        two: 'Mewnforiwyd # osodiad.',
        few: 'Mewnforiwyd # gosodiad.',
        many: 'Mewnforiwyd # gosodiad.',
        other: 'Mewnforiwyd # gosodiad.',
      }),
    importReplaces: 'Mae mewnforio’n disodli’r gosodiadau presennol.',
    chooseFile: 'Ffeil gosodiadau',
    warning: {
      broken: (file) =>
        `Roedd y ffeil gosodiadau wedi’i llygru ac fe’i rhoddwyd o’r neilltu${file ? ` (${file})` : ''}. Defnyddir y gwerthoedd diofyn.`,
      unreadable: 'Nid oedd modd darllen y gosodiadau. Ni chaiff newidiadau eu cadw.',
      newer_version:
        'Ysgrifennwyd y gosodiadau gan fersiwn mwy newydd. Ni chaiff newidiadau eu cadw.',
      invalid_value: (key) => `Hepgorwyd gwerth annilys (${key}).`,
      unknown_dropped: 'Hepgorwyd gosodiad anhysbys.',
      not_imported:
        'Ni chaiff “Cadw cloriau newydd wrth ymyl y llyfrau” ei gymryd o ffeil byth – trowch ef ymlaen yma os dymunwch.',
      other: 'Roedd problem gyda’r gosodiadau.',
    },
    saveFailed: (reason) => `Nid oedd modd cadw’r gosodiadau: ${reason}`,
    dismiss: 'Iawn',
  },
  category: {
    menuLabel: 'Categori',
    noCategory: 'Dim categori',
    manage: 'Rheoli categorïau…',
    importOld: 'Mewnforio hen ffurfweddiad…',
    rescan: 'Sganio eto',
    cancel: 'Canslo',
    listLabel: 'Comics',
    books,
    updated: (ms, now) => `diweddarwyd ${ago(ms, now)}`,
    refreshing: 'yn diweddaru…',
    stopInfo: 'Stopio darllen ComicInfo (bydd yn parhau gyda’r sgan nesaf)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Yn darllen cyfres, rhif ac awduron o’r llyfrau (ComicInfo.xml) – ' +
      (left === null ? 'nid yw’r amser sydd ar ôl yn hysbys eto' : `${left} ar ôl`),
    scanning: (count, dirs) => `Yn sganio… ${books(count)} mewn ${folders(dirs)}`,
    cancelled: (count) => `Canslwyd y sgan – canfuwyd ${books(count)} hyd yma`,
    unreachable: (ms) =>
      `Nid oes modd cyrraedd y ffolder – yn dangos y sefyllfa ar ${dateTime(ms)}`,
    skippedDirLinks: (count) => pick(count, { other: 'Hepgorwyd # ffolder cysylltiedig' }),
    unreadableDirs: (count) => pick(count, { other: '# ffolder annarllenadwy' }),
    truncated: 'Gormod o lyfrau – mae’r rhestr yn gorffen ar 500,000.',
    noBooks: (exts) => `Nid oes llyfrau o’r mathau ${exts.join(' ')} yn y ffolder hwn.`,
    firstStartTitle: 'Dim categori eto',
    firstStartText:
      'Ffolder sy’n cynnwys comics yw categori; caiff ei sganio gyda’i holl is-ffolderi. Gallwch ychwanegu sawl un.',
    createCategory: 'Creu categori…',
    useComics: (dir) => `Defnyddio ${dir}`,
    editCategory: 'Golygu’r categori…',
    configBroken: 'Roedd y ffeil categorïau wedi’i llygru ac fe’i rhoddwyd o’r neilltu.',
    serverRestarted:
      'Ailgychwynnwyd y gweinydd – mae cloriau a thudalennau’r dudalen hon wedi dyddio.',
    reload: 'Ail-lwytho',
    settingsProblem: 'Mae problem gyda’r gosodiadau.',
    openSettings: 'Agor y gosodiadau…',
  },
  grid: {
    gridLabel: 'Comics',
    filter: 'Hidlydd',
    filterPlaceholder: 'Hidlo  (+rhaid  -heb  "yn olynol")',
    filterHint:
      'Geiriau: o leiaf un ohonyn nhw. Rhaid i +gair ymddangos, ni chaiff -gair ymddangos. "geiriau yn olynol" (neu \'…\'): yn union un ar ôl y llall.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Clirio’r hidlydd',
    thumbSize: 'Maint y cloriau',
    sort: 'Trefn',
    sortModes: {
      path: 'Ffolder ac enw',
      name: 'Enw ffeil',
      series: 'Cyfres a rhif',
      date: 'Diweddaraf yn gyntaf',
      size: 'Mwyaf yn gyntaf',
    },
    views: { flat: 'Pob llyfr', series: 'Cyfresi', folders: 'Ffolderi' },
    viewLabel: 'Golwg',
    looks: { grid: 'Grid', shelf: 'Silff' },
    lookLabel: 'Gwedd',
    topOf: { flat: '', series: 'Pob cyfres', folders: 'Pob ffolder' },
    levelNav: 'Lefel',
    groupLabel: (kind, name, count, total, read) => {
      const all = kind === 'series' ? volumes(total) : books(total);
      return `${kind === 'series' ? 'Cyfres' : 'Ffolder'} ${name}, ${
        count === total ? all : `${n(count)} o ${all}`
      }${read ? `, darllenwyd ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Gweithredoedd ar gyfer ${name}`,
    openGroup: 'Agor',
    readGroup: 'Darllen y cyntaf heb ei ddarllen',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'enw', folder: 'ffolder' },
    toTop: 'I’r brig',
    toBottom: 'I’r gwaelod',
    noMatch: 'Nid oes llyfr yn cyfateb i’r hidlydd.',
    focused: (name, pos, count) => `${name}, ${n(pos)} o ${n(count)}`,
    bookMenu: (name) => `Gweithredoedd ar gyfer ${name}`,
    read: 'Darllen',
    openExternal: 'Agor gyda’r ap diofyn',
    download: 'Lawrlwytho',
    reveal: reveal(),
    filterSeries: 'Hidlo yn ôl y gyfres',
    openFolder: 'Agor y ffolder',
    copyPath: 'Copïo’r llwybr',
    copied: 'Copïwyd y llwybr.',
    notCopied: 'Nid oedd modd copïo’r llwybr – dim ond dros HTTPS y mae porwr yn caniatáu hynny.',
  },
  reader: {
    back: 'Yn ôl i’r cloriau',
    backKey: 'Esc',
    page: (no, count) => `Tudalen ${no} o ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Mynd i dudalen',
    loading: 'Yn agor y llyfr…',
    unpacking: 'Yn dadbacio…',
    modeSingle: 'Tudalen sengl (S)',
    modeContinuous: 'Parhaus (S)',
    zoom: 'Chwyddo',
    zoomMode: 'Modd chwyddo',
    fitWidth: 'Ffitio’r lled',
    fitHeight: 'Ffitio’r uchder',
    fitPage: 'Ffitio’r dudalen',
    fullSize: 'Maint llawn',
    fullSizeIcon: '1:1',
    custom: 'Chwyddo personol',
    zoomSlider: 'Dangos y llithrydd chwyddo',
    percent: (p) => `${p}%`,
    rotateLeft: 'Cylchdroi i’r chwith',
    rotateRight: 'Cylchdroi i’r dde',
    toolbarPinned: 'Dangos y bar offer bob amser',
    zoomIs: (label) => `Chwyddo: ${label}`,
    rotated: (deg) => `Wedi’i chylchdroi ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'O’r dde i’r chwith (M)',
    mangaFromInfo: 'O’r dde i’r chwith – yn ôl y llyfr (ComicInfo) (M)',
    fullscreen: 'Sgrin lawn (F11)',
    nextBook: 'Llyfr nesaf (])',
    prevBook: 'Llyfr blaenorol ([)',
    pageFailed: 'Nid oes modd dangos y dudalen hon.',
    retry: 'Ceisio eto',
    bookFailed: 'Nid oes modd darllen y llyfr hwn.',
    openExternal: 'Agor gyda’r ap diofyn',
    download: 'Lawrlwytho',
    readerLabel: (name) => `Darllenydd: ${name}`,
    firstOfList: 'Dyma lyfr cyntaf y rhestr.',
    lastOfList: 'Dyma lyfr olaf y rhestr.',
  },
  menus: {
    menuBar: 'Dewislen',
    file: 'Ffeil',
    view: 'Golwg',
    category: 'Categori',
    read: 'Darllen',
    help: 'Cymorth',
    order: 'Trefn',
    zoom: 'Chwyddo',
    paletteTitle: 'Palet gorchmynion',
    palettePlaceholder: 'Teipiwch orchymyn…',
    paletteEmpty: 'Nid oes gorchymyn yn cyfateb.',
    aboutTitle: 'Ynghylch Comic Commander',
    aboutText:
      'Porwr comics ar gyfer CBZ, CBR, CB7, CBT a PDF – cloriau mewn grid, a darllenydd wedi’i gynnwys.',
    version: 'Fersiwn',
    platform: 'Platfform',
    license: 'Trwydded',
    licenseText: 'MIT',
    components: 'Cydrannau',
    componentsText:
      'Cydrannau cod agored a’u trwyddedau: THIRD-PARTY-NOTICES.txt (wedi’i gynnwys gyda’r ap)',
    source: 'Cod ffynhonnell',
    close: 'Cau',
  },
  categories: {
    manageTitle: 'Rheoli categorïau',
    listLabel: 'Categorïau',
    untitled: '(categori newydd)',
    add: 'Ychwanegu',
    remove: 'Tynnu',
    moveUp: 'Symud i fyny',
    moveDown: 'Symud i lawr',
    importOld: 'Mewnforio hen ffurfweddiad…',
    title: 'Teitl',
    titlePlaceholder: 'Enw’r ffolder os yw’n wag',
    folder: 'Ffolder',
    folderPlaceholder: '/llwybr/i/comics neu ~/Comics',
    folderPlaceholderWeb: 'Ffolder ar y gweinydd, e.e. /comics',
    choose: 'Dewis…',
    extensions: 'Mathau o ffeiliau',
    icon: 'Eicon',
    sizes: 'Meintiau mân-luniau',
    width: 'Lled',
    height: 'Uchder',
    suffix: 'Ôl-ddodiad mân-luniau',
    suffixHint:
      'Ôl-ddodiad hen ffeiliau mân-luniau wrth ymyl y llyfrau, e.e. “_xl” ar gyfer “Band_xl.jpg”.',
    defaultSize: 'Diofyn',
    addSize: 'Ychwanegu maint',
    removeSize: 'Tynnu maint',
    initialFilter: 'Hidlydd cychwynnol',
    initialFilterHint: 'Fe’i defnyddir pan agorir y categori am y tro cyntaf.',
    empty: 'Dim categori eto. Ychwanegwch un neu mewnforiwch ffurfweddiad yr hen Comic Commander.',
    save: 'Cadw',
    cancel: 'Canslo',
    discardQuestion: 'Hepgor eich newidiadau?',
    discard: 'Hepgor',
    keepEditing: 'Parhau i olygu',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Dewiswch ffolder.';
        case 'no_extension':
          return 'Dewiswch o leiaf un math o ffeil.';
        case 'no_size':
          return 'Mae angen o leiaf un maint mân-lun.';
        case 'too_many_sizes':
          return 'Pum maint mân-lun ar y mwyaf.';
        case 'size_out_of_range':
          return 'Rhaid i’r meintiau fod yn rhifau cyfan o 32 i 2000 px.';
        case 'bad_suffix':
          return 'Ni chaiff yr ôl-ddodiad gynnwys / \\ : na bod yn hwy nag 20 nod.';
      }
    },
    importTitle: 'Mewnforio hen ffurfweddiad',
    importIntro: (file) => `Categorïau a ganfuwyd yn ${file}:`,
    importNone: 'Nid oes categori defnyddiadwy yn y ffeil.',
    importColTitle: 'Teitl',
    importColFolder: 'Ffolder',
    importColTypes: 'Mathau o ffeiliau',
    importColSizes: 'Meintiau',
    importColNotes: 'Nodiadau',
    importSkipped: 'Heb eu mewnforio:',
    importAdd: 'Ychwanegu’r rhai a ddewiswyd',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Heb ganfod y ffolder (mewnforiwyd beth bynnag).';
        case 'unsupported_extension':
          return `Ni chynhelir y math o ffeil ${note.detail ?? ''}.`;
        case 'duplicate':
          return 'Mae’n bodoli eisoes.';
        case 'invalid_dims':
          return `Mae’r maint ${note.detail ?? ''} y tu allan i 32–2000 px.`;
        case 'invalid_dir':
          return 'Nid yw’r ffolder yn llwybr absoliwt.';
        case 'no_extension':
          return 'Dim math o ffeil a gynhelir.';
        case 'too_many':
          return 'Cyrhaeddwyd y terfyn o 50 categori.';
      }
    },
  },
  folders: {
    label: 'Ffolderi ar y gweinydd',
    roots: 'Llyfrgell',
    listLabel: (path) => `Ffolderi yn ${path}`,
    up: 'I fyny un ffolder',
    open: 'Agor',
    use: 'Defnyddio’r ffolder hwn',
    close: 'Cau',
    loading: 'Yn llwytho…',
    empty: 'Nid oes ffolderi yma.',
    truncated: 'Dim ond y 2,000 ffolder cyntaf a ddangosir.',
  },
  jobs: {
    thumbsTitle: 'Creu mân-luniau',
    thumbsIntro:
      'Mae’n creu’r cloriau coll ym mhob maint, fel bod y grid yn sgrolio heb oedi. Gallwch ddal i ddefnyddio’r ap, a chau’r ffenestr hon.',
    scope: 'Categorïau',
    allCategories: 'Pob categori',
    start: 'Cychwyn',
    pause: 'Oedi',
    resume: 'Parhau',
    cancel: 'Canslo',
    close: 'Cau',
    again: 'Rhedeg eto',
    counting: (found, existing) => `Yn cyfrif… ${n(found)} ar goll, ${n(existing)} yno’n barod`,
    progressLabel: 'Cynnydd',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Crëwyd',
    skipped: 'Dim delwedd',
    errors: 'Gwallau',
    elapsed: 'Amser a aeth',
    remaining: 'Ar ôl',
    current: 'Nawr',
    paused: 'Wedi oedi',
    doneMessage: (generated) =>
      pick(generated, {
        zero: 'Crëwyd # mân-lun.',
        one: 'Crëwyd # mân-lun.',
        two: 'Crëwyd # fân-lun.',
        few: 'Crëwyd # mân-lun.',
        many: 'Crëwyd # mân-lun.',
        other: 'Crëwyd # mân-lun.',
      }),
    cancelledMessage: (generated) => `Canslwyd – crëwyd ${n(generated)} hyd yma.`,
    nothingToDo: 'Mae’r holl gloriau yno’n barod.',
    errorListTitle: (count) => `Llyfrau a fethodd (${n(count)})`,
    toolbar: (percent) => `Mân-luniau ${percent}%`,
    toolbarCounting: 'Mân-luniau: yn cyfrif…',
    menuItem: 'Creu mân-luniau…',
  },
  filing: {
    title: {
      imports: 'Mewnforio comics newydd',
      loose: 'Grwpio comics rhydd',
      empty: 'Dileu ffolderi gwag',
      regroup: 'Ailgrwpio comics',
    },
    intro: {
      imports: 'Mae’n edrych ar y llyfrau yn y ffolder mewnforio ac yn cynnig lle i bob un.',
      loose:
        'Mae’n chwilio am lyfrau sydd wrth ymyl ffolderi’r llyfrgell, neu gyfrolau sydd bob un yn ei ffolder ei hun (“Godzilla 01”, “Godzilla 02”), ac yn cynnig ffolder.',
      empty: 'Mae’n chwilio am ffolderi heb yr un ffeil ynddynt.',
      regroup:
        'Mae’n rhoi ffolderi’r cyfresi mewn trefn arall. Caiff ffolderi cyfan eu symud, gyda phopeth sydd ynddynt; mae eu henwau’n aros.',
    },
    nothingChanges: 'Nid oes dim yn newid nes i chi ddweud.',
    importFolder: (dir) => `Ffolder mewnforio: ${dir}`,
    look: 'Edrych',
    lookAgain: 'Edrych eto',
    lookCancelled: 'Canslwyd – ni newidiwyd dim.',
    keptPlan:
      'Gwnaed y cynllun hwn cyn i’r dudalen gael ei llwytho. Edrychwch eto i gynnwys llyfrau mwy newydd.',
    step: {
      listing: 'Yn rhestru’r llyfrau…',
      reading: 'Yn darllen y llyfrau newydd…',
      comparing: 'Yn cymharu â’r llyfrgell…',
      planning: 'Yn dewis y ffolderi…',
      folders: 'Yn chwilio am ffolderi gwag…',
      filing: 'Yn symud…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} o ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Cynnydd',
    paused: 'Wedi oedi',
    pause: 'Oedi',
    resume: 'Parhau',
    cancel: 'Canslo',
    close: 'Cau',
    nothing: {
      imports: 'Nid oes llyfrau yn y ffolder mewnforio.',
      loose: 'Mae pob llyfr yn ffolderi’r llyfrgell.',
      empty: 'Nid oes ffolderi gwag.',
      regroup: 'Mae pob ffolder cyfres yn y drefn hon eisoes.',
    },
    layoutLabel: 'Ffolderi newydd',
    layout: {
      auto: 'Fel yn y llyfrgell',
      letters2: 'a/ab/Cyfres',
      letters1: 'a/Cyfres',
      series: 'Cyfres',
      flat: 'Dim ffolderi',
    },
    proposed: (shape) =>
      `Nid oes ffolderi yn y llyfrgell i ddysgu trefn ohonynt. Cynnig: ${shape} – gallwch ddewis un arall uchod.`,
    order: (branches) => `Trefn a adnabuwyd: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Copïau newydd o lyfrau sydd yno eisoes',
    discard: { delete: 'Dileu am byth', move: 'Symud i’r ffolder dyblygiadau' },
    why: {
      new: 'Newydd',
      copy: 'Yn y llyfrgell eisoes',
      better: 'Gwell na’r un yn y llyfrgell',
      askCopy: 'Efallai yn y llyfrgell eisoes',
      askBranch: 'I ble maen nhw’n perthyn?',
      taken: 'Mae gan ffeil arall yr enw hwn yno',
      noSeries: 'Nid yw’r enw’n nodi cyfres',
      unreadable: 'Nid oes modd eu darllen',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Maen nhw’n cymryd lle’r hen un, sy’n symud i’r ffolder dyblygiadau.',
      askCopy: 'Nid oes dim yn digwydd iddyn nhw oni bai eich bod yn dewis rhywbeth.',
      askBranch: 'Nid oes dim yn digwydd iddyn nhw oni bai eich bod yn dewis rhywbeth.',
      taken: 'Maen nhw’n aros lle maen nhw.',
      noSeries: 'Rhowch nhw mewn ffolder ag enw’r gyfres ac edrychwch eto.',
      unreadable: 'Maen nhw’n aros lle maen nhw.',
    },
    needsDuplicates:
      'Dim ond gweinydd sydd â ffolder dyblygiadau (CC_DUPLICATES_MOVE_DIR) sy’n disodli llyfr.',
    allTo: 'Pob un o’r rhain',
    pages,
    sameAs: (path) => `yr un fath â ${path}`,
    maybeSameAs: (path) => `tebyg i ${path}`,
    whatWith: (name) => `Beth sy’n digwydd i ${name}`,
    stay: 'Gadael lle mae',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (ffolder newydd)' : ''}`,
    discardIt: { delete: 'Dileu', move: 'I’r dyblygiadau' },
    replaceIt: 'Disodli’r hen un',
    showMore: (count) => `Dangos ${n(count)} arall`,
    more: (count) => `Daw ${n(count)} arall y tro nesaf i chi edrych.`,
    unseen: (count) =>
      `Nid yw cloriau ${books(count)} yn y llyfrgell yn hysbys: dim ond yn ôl yr enw y sylwir ar gopi. Bydd “Creu mân-luniau” yn helpu.`,
    mountPoints:
      'Mae lle gyriant nad yw wedi’i gysylltu ar hyn o bryd yn edrych yn wag hefyd: gwiriwch y rhestr rhag ofn.',
    folderCount: (count) => `Gwag, gyda’r ffolderi gwag sydd ynddynt: ${folders(count)}`,
    emptyToo: 'Mae ffolderi gwag yn cael eu dileu hefyd.',
    intoSeries: 'I ffolder eu cyfres',
    merges: 'Ffolderi’r un gyfres',
    mergesHint:
      'Mae eu llyfrau’n mynd i un ffolder; mae llyfr y mae enw ei ffeil eisoes yn bod yno yn aros.',
    nearly: 'Yr un gyfres, efallai',
    seriesHint:
      'Dewiswch lyfrau un gyfres a theipiwch ei henw: maen nhw’n mynd i’w ffolder – yr un sydd yno neu un newydd.',
    seriesName: 'Enw’r gyfres',
    giveSeries: 'Neilltuo',
    clearSeries: 'Dad-wneud y neilltuo',
    filterBooks: 'Hidlo’r llyfrau',
    lastBooks: (count, when) => `Rhediad diwethaf: ${books(count)}, ${when}.`,
    undoingBooks: 'Mae’r llyfrau’n mynd yn ôl i’r lle roedden nhw cyn y rhediad diwethaf.',
    regroupHint: (command: string) =>
      `Nid yw llyfrau’r un gyfres yn cael eu rhoi at ei gilydd yma. “${command}” sy’n gwneud hynny.`,
    areaLabel: 'Rhan o’r llyfrgell',
    wholeCategory: 'Y categori cyfan',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Trefn newydd',
    chooseShape: 'Dewiswch',
    askShape: 'Dewiswch y drefn newydd: daw’r rhestr o ffolderi nesaf, cyn i ddim symud.',
    lastRun: (count, area, shape, when) =>
      `Rhediad diwethaf: ${folders(count)}${area ? ` o ${area}` : ''} i ${shape}, ${when}.`,
    undo: 'Dadwneud…',
    undoing: 'Mae’r ffolderi’n mynd yn ôl i’r lle roedden nhw cyn y rhediad diwethaf.',
    notBack: 'Peidio â dadwneud',
    nothingBack: 'Nid oes modd dadwneud dim o’r rhediad diwethaf.',
    filterFolders: 'Hidlo’r ffolderi',
    allFolders: 'Pob un',
    moveFolder: (from, to) => `Symud ${from} i ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – mae rhywbeth yno eisoes, felly mae’n aros`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nid oes ffolder wedi’i ddewis.'
        : `${folders(count)} gyda ${books(bookCount)} i’w symud`,
    regroupStays: 'Beth sy’n aros fel y mae',
    there: (count) => pick(count, { other: 'Mae # ffolder yn y lle iawn eisoes' }),
    loose: (count) =>
      pick(count, {
        zero: '# llyfr rhydd',
        one: '# llyfr rhydd',
        two: '# lyfr rhydd',
        few: '# llyfr rhydd',
        many: '# llyfr rhydd',
        other: '# llyfr rhydd',
      }),
    others: (count, bookCount) =>
      `${pick(count, { other: '# ffolder arall' })} gyda ${books(bookCount)}`,
    regrouped: (count) => pick(count, { other: 'Symudwyd # ffolder cyfres.' }),
    emptyGone: (count) => `Ffolderi gwag a ddilëwyd: ${n(count)}.`,
    skippedFolders: (count) => `Gadawyd yn eu lle: ${folders(count)}`,
    unknownFolder: 'Ffolder',
    folderBecause: {
      already_exists: 'Mae rhywbeth â’r enw hwn yno eisoes.',
      not_found: 'Nid yw’r ffolder yno mwyach.',
      plan_expired: 'Mae’r ffolder wedi newid ers i chi edrych.',
      other_drive: 'Byddai’n mynd i yriant arall – caiff ffolderi eu symud yn unig, byth eu copïo.',
      move_failed: 'Nid oedd modd symud y ffolder.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} i’w ffeilio${newFolders ? ` (newydd: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} i’w disodli` : '',
        stay ? `${books(stay)} yn aros` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        zero: 'Caiff # copi newydd eu dileu am byth o’r ffolder mewnforio.',
        one: 'Caiff # copi newydd ei ddileu am byth o’r ffolder mewnforio.',
        two: 'Caiff # gopi newydd eu dileu am byth o’r ffolder mewnforio.',
        few: 'Caiff # chopi newydd eu dileu am byth o’r ffolder mewnforio.',
        many: 'Caiff # chopi newydd eu dileu am byth o’r ffolder mewnforio.',
        other: 'Caiff # copi newydd eu dileu am byth o’r ffolder mewnforio.',
      }),
    moves: (count) =>
      pick(count, {
        zero: 'Mae # copi newydd yn symud i’r ffolder dyblygiadau.',
        one: 'Mae # copi newydd yn symud i’r ffolder dyblygiadau.',
        two: 'Mae # gopi newydd yn symud i’r ffolder dyblygiadau.',
        few: 'Mae # chopi newydd yn symud i’r ffolder dyblygiadau.',
        many: 'Mae # chopi newydd yn symud i’r ffolder dyblygiadau.',
        other: 'Mae # copi newydd yn symud i’r ffolder dyblygiadau.',
      }),
    apply: {
      books: 'Gweithredu',
      regroup: 'Symud y ffolderi',
      back: 'Eu symud yn ôl',
      folders: (count) => `Dileu ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Ffeiliwyd ${books(filed)}`,
        replaced ? `disodlwyd ${n(replaced)}` : '',
        discarded ? `hepgorwyd ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Dilëwyd: ${folders(count)}.`,
    foldersLeft: (count) => `Ddim yn wag mwyach, felly’n aros: ${folders(count)}.`,
    stopped: 'Canslwyd – gadawyd llonydd i’r gweddill.',
    coversLeft: (count) =>
      pick(count, {
        zero: 'Nid oedd modd i # delwedd clawr fynd gyda nhw.',
        one: 'Nid oedd modd i # ddelwedd clawr fynd gyda nhw.',
        two: 'Nid oedd modd i # ddelwedd clawr fynd gyda nhw.',
        few: 'Nid oedd modd i # delwedd clawr fynd gyda nhw.',
        many: 'Nid oedd modd i # delwedd clawr fynd gyda nhw.',
        other: 'Nid oedd modd i # delwedd clawr fynd gyda nhw.',
      }),
    skipped: (count) => `Gadawyd yn eu lle: ${books(count)}`,
    unknownBook: 'Llyfr',
    skippedBecause: {
      already_exists: 'Mae ffeil â’r enw hwn yno eisoes.',
      duplicate_changed: 'Mae’r ffeil wedi newid ers i chi edrych, neu nid yw’n gopi wedi’r cyfan.',
      other_drive: 'Mae ar yriant arall – caiff ffeiliau eu symud yn unig, byth eu copïo.',
    },
    toolbar: (percent) => (percent === null ? 'Ffeilio…' : `Ffeilio ${percent}%`),
  },
  duplicates: {
    find: 'Canfod dyblygiadau…',
    findTitle: 'Canfod dyblygiadau',
    intro: (category) =>
      `Mae’n chwilio yn “${category}” am lyfrau sydd yno ddwywaith: yr un ffeil, yr un gyfrol mewn sgan, ffeil neu fformat arall, neu’r un enw.`,
    noCategory: 'Agorwch gategori sy’n cynnwys llyfrau yn gyntaf.',
    stages: 'Beth i chwilio amdano',
    stageIdentical: 'Ffeiliau unfath (bob amser)',
    stageSimilar: 'Yr un tudalennau cyntaf mewn ffeil neu fformat arall',
    stageScan: 'Yr un gyfrol mewn sgan arall – yn cymharu holl dudalennau’r llyfrau mwyaf tebygol',
    stageName: 'Yr un enw (Band 01 / Band 1) – awgrym i chi ei gadarnhau',
    markSimilar:
      'Marcio copïau â’r un tudalennau i’w tynnu ar unwaith (fel arall dim ond ffeiliau unfath – byddwch yn cadarnhau’r lleill fesul grŵp)',
    markScan:
      'Marcio sgan arall o’r un gyfrol hefyd, pan fydd o leiaf 90% o’r tudalennau’n cyfateb (dim ond o dan yr un ffolder uchaf, byth yr un â’r tudalennau mwy; gall fersiwn du a gwyn neu iaith arall edrych yr un fath)',
    scope: 'Ble i chwilio',
    scopeAll: (count) => `Y categori cyfan (${books(count)})`,
    scopePart: (name, count) => `Dim ond “${name}” (${books(count)})`,
    threshold: 'Pa mor debyg y mae’n rhaid i’r tudalennau cyntaf fod',
    thresholds: { strict: 'Tebyg iawn', normal: 'Arferol', loose: 'Yn fras' },
    rulesTitle: 'Pa gopi sy’n aros',
    rulesHint:
      'O’r brig i’r gwaelod: y rheol gyntaf sy’n gwahaniaethu rhwng y copïau sy’n penderfynu.',
    rule: {
      complete: 'Dim tudalennau ar goll',
      noCopyName: 'Enw heb “copy”',
      nameStyle: 'Yr arddull enwi a ffefrir',
      format: 'Y fformat a ffefrir',
      resolution: 'Y tudalennau mwy (o 15%)',
      noExtras: 'Dim tudalennau ychwanegol ar y dechrau na’r diwedd',
      pages: 'Mwy o dudalennau',
      shortestPath: 'Y llwybr byrrach',
      largerFile: 'Y ffeil fwy',
      newest: 'Y diweddaraf',
      oldest: 'Yr hynaf',
      hasComicInfo: 'Gyda ComicInfo',
      sameBytes: 'Y gyntaf o ffeiliau unfath',
      preferred: 'Yr un yn y llyfrgell',
    },
    nameStyle: 'Arddull enwi',
    nameStyles: {
      underscores: 'Gyda thanlinellau (Asterix_01)',
      spaces: 'Gyda bylchau (Asterix 01)',
    },
    ruleUp: (name) => `Symud “${name}” i fyny`,
    ruleDown: (name) => `Symud “${name}” i lawr`,
    formatOrder: 'Fformatau, yr un a ffefrir yn gyntaf',
    formatUp: (name) => `Ffafrio ${name} yn fwy`,
    start: 'Chwilio',
    again: 'Chwilio eto',
    pause: 'Oedi',
    resume: 'Parhau',
    cancel: 'Canslo',
    close: 'Cau',
    show: (count) => `Dangos ${groups(count)}`,
    phase: {
      listing: 'Yn rhestru’r llyfrau…',
      hashing: 'Yn cymharu ffeiliau…',
      fingerprinting: 'Yn cymharu’r tudalennau cyntaf…',
      scanning: 'Yn cymharu holl dudalennau’r llyfrau mwyaf tebygol…',
      grouping: 'Yn rhoi trefn ar y canlyniadau…',
    },
    starting: 'Yn cychwyn…',
    progressLabel: 'Cynnydd',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Wedi oedi',
    none: 'Ni chanfuwyd dyblygiadau.',
    found: (g, b) => `Canfuwyd ${groups(g)} gyda ${books(b)}.`,
    cancelledNote: (left) => {
      const without = (count: number, one: string, more: string) =>
        `${books(count)} ${count === 1 ? one : more}`;
      const parts = [
        ...(left.hashing > 0
          ? [
              without(
                left.hashing,
                'heb ei wirio am yr un cynnwys',
                'heb eu gwirio am yr un cynnwys',
              ),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [without(left.fingerprinting, 'heb ei agor', 'heb eu hagor')]
          : []),
        ...(left.scanning === undefined ? ['ni chwiliwyd am sganiau eraill'] : []),
        ...(left.scanning
          ? [without(left.scanning, 'heb ei gymharu fesul tudalen', 'heb eu cymharu fesul tudalen')]
          : []),
      ];
      return `Canslwyd y chwiliad – nid yw’r canlyniad yn gyflawn${parts.length ? `: ${parts.join(', ')}` : ''}. Bydd chwilio eto’n parhau o’r fan honno.`;
    },
    duration: (time) => `Hyd ${time}`,
    times: (no, of, time, left) =>
      `Cam ${n(no)} o ${n(of)} · Hyd ${time}${left === null ? '' : ` · ${left} ar ôl yn y cam hwn`}`,
    about: (minutes) => {
      if (minutes < 1) return 'llai na munud';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `tua ${m} mun` : m === 0 ? `tua ${h} awr` : `tua ${h} awr ${m} mun`;
    },
    truncatedNote: 'Mwy na 200,000 o lyfrau – nid edrychwyd ar y gweddill.',
    notComparable: (count) =>
      `Nid oedd modd cymharu ${books(count)} yn ôl y tudalennau (tudalen deitl o un lliw).`,
    scanNotComparable: (count) =>
      `Nid oedd modd cymharu ${books(count)} fesul tudalen (llai na 5 tudalen, rhy fawr neu wedi’u difrodi).`,
    failedBooks: (count) => `Nid oedd modd darllen ${books(count)}.`,
    cachePartly:
      'Ni allai’r chwiliad gofio popeth a ddarllenodd – bydd yr un nesaf yn darllen rhai llyfrau eto.',
    cacheNone:
      'Ni allai’r chwiliad gadw’r hyn a ddarllenodd – bydd yr un nesaf yn dechrau o’r dechrau.',
    toolbarDone: (g) => `Dyblygiadau: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Dyblygiadau…'
        : `Dyblygiadau ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dyblygiadau · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} i’w tynnu o ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} i chi benderfynu`,
    groupPlan: (remove, open) =>
      `1 yn aros, ${n(remove)} i’w tynnu${open ? `, ${n(open)} i chi benderfynu` : ''}`,
    undecided: (count) => `${n(count)} heb benderfynu`,
    groupsLabel: 'Grwpiau',
    copiesLabel: (pos, count, kind) => `Grŵp ${n(pos)} o ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'wedi penderfynu',
    groupUndecided: 'heb benderfynu',
    groupNothing: 'dim i’w dynnu',
    groupShown: 'er gwybodaeth',
    onlyShown: (count) => `${n(count)} er gwybodaeth`,
    kind: {
      identical: 'unfath',
      scan: 'yr un gyfrol',
      similar: 'yr un tudalennau cyntaf',
      contained: 'y naill yn y llall',
      partial: 'rhannol yr un fath',
      name: 'yr un enw',
    },
    state: {
      keep: 'Yn aros',
      remove: 'I’w dynnu',
      suggested: 'Copi? – chi sy’n penderfynu',
      same: 'Yr un ffeil (enw arall)',
      open: 'Heb benderfynu',
      shown: 'Nid copi – er gwybodaeth yn unig',
    },
    reason: (rule) => `oherwydd: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'eich dewis chi',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `${container} yw’r cynnwys`,
    pages,
    perPage: (size) => `${bytes(size)} y dudalen`,
    brokenPages: (count) => `${pages(count)} annarllenadwy`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (canolrif)`,
    cover: (share, name) =>
      `mae ${n(Math.round(share * 100))}% o’i dudalennau yn ${name === null ? 'y copi a gedwir' : `“${name}”`}`,
    containedIn: (name) => `wedi’i gynnwys yn “${name}”`,
    contains: (name) => `yn cynnwys “${name}”`,
    samePages: 'pob tudalen yr un fath',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} yma’n unig, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} ar goll yma, ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} yn wahanol ${AT[at]}`
            : `${pages(mine)} yma, ${n(theirs)} yno, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        zero: 'a # gwahaniaeth arall',
        one: 'ac # gwahaniaeth arall',
        two: 'a # wahaniaeth arall',
        few: 'a # gwahaniaeth arall',
        many: 'a # gwahaniaeth arall',
        other: 'a # gwahaniaeth arall',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'y cyfeirnod' : `gwahaniaeth o ${d} o 64`),
    links: (count) => pick(count, { other: '# enw ar gyfer y ffeil hon' }),
    keepThis: 'Cadw’r un hwn',
    mark: 'Tynnu',
    unmark: 'Peidio â’i dynnu',
    read: 'Darllen',
    applyRules: 'Rhoi’r rheolau ar waith',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Glanhau…' : `Glanhau ${copies(count)} o ${groups(from)} (${bytes(size)})…`,
    more: 'Mwy…',
    less: 'Llai',
    advanced: 'Uwch: beth i chwilio amdano a pha gopi sy’n aros',
    script: 'Allforio sgript…',
    rules: 'Rheolau…',
    help: 'Mae Enter yn cadw copi, y bylchwr yn marcio un, a Delete yn glanhau’r copïau sydd wedi’u marcio.',
    webNote:
      'Mae Enter yn cadw copi a’r bylchwr yn marcio un. Nid oes gan y gweinydd hwn ffolder dyblygiadau: allforiwch sgript a’i rhedeg eich hun, neu enwch ffolder (canllaw’r gweinydd, “Cleaning up duplicates”).',
    empty: 'Dim dyblygiadau ar ôl.',
    dedupeTitle: { trash: 'Glanhau dyblygiadau', move: 'Symud i’r ffolder dyblygiadau' },
    wayLegend: 'I ble',
    wayTrash: 'I’r sbwriel',
    wayMove: 'I’r ffolder dyblygiadau',
    wayFolder: (path) => `Ffolder: ${path}`,
    wayNoFolder: 'Dim ffolder wedi’i ddewis eto.',
    wayFolderHint:
      'Ffolder gwag ar yr un gyriant. Cedwir y llwybr o dan y categori, ni chaiff y ffolder ei sganio, a chi sy’n ei wagio.',
    chooseFolder: 'Dewis ffolder…',
    onlyCertain: (count) =>
      `Nid yw ${books(count)} ${count === 1 ? 'wedi’i gynnwys' : 'wedi’u cynnwys'}: dim ond copïau â’r un beitiau neu’r un tudalennau drwyddynt draw y mae’r gweinydd yn eu symud.`,
    dedupeCovers: (count) =>
      pick(count, {
        zero: 'Nid oedd modd i # delwedd clawr wrth eu hymyl fynd gyda nhw.',
        one: 'Nid oedd modd i # ddelwedd clawr wrth eu hymyl fynd gyda nhw.',
        two: 'Nid oedd modd i # ddelwedd clawr wrth eu hymyl fynd gyda nhw.',
        few: 'Nid oedd modd i # delwedd clawr wrth eu hymyl fynd gyda nhw.',
        many: 'Nid oedd modd i # delwedd clawr wrth eu hymyl fynd gyda nhw.',
        other: 'Nid oedd modd i # delwedd clawr wrth eu hymyl fynd gyda nhw.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `Bydd ${books(count)} o ${groups(g)} yn mynd ${TO[way]} (${bytes(size)}), ynghyd â’r delweddau clawr wrth eu hymyl. Caiff pob un ei wirio eto yn union cyn hynny – mae ffeil sydd wedi newid ers y chwiliad yn aros.`,
    dedupeKeep: 'yn aros',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: 'Gadewir # grŵp heb benderfyniad fel y mae.',
        other: 'Gadewir # grŵp heb benderfyniad fel y maen nhw.',
      }),
    dedupePartial:
      'Canslwyd y chwiliad: efallai fod copi gwell ymhlith y llyfrau nad edrychwyd arnynt.',
    dedupeConfirm: (count, way) => `Symud ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ni symudwyd dim ${TO[way]}.`
        : `Symudwyd ${books(count)} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Canslwyd – mae’r gweddill yn aros yn ei le.',
    dedupeSkipped: (count) => `Gadawyd ${books(count)} ${count === 1 ? 'yn ei le' : 'yn eu lle'}:`,
    scriptTitle: 'Allforio sgript glanhau',
    scriptIntro: (count, size) =>
      `Sgript cragen ar gyfer ${copies(count)} (${bytes(size)}) i chi ei darllen a’i rhedeg eich hun, lle mae’r llyfrgell – nid yw Comic Commander byth yn ei rhedeg. Mae pob cam yn gwirio’r ffeiliau eto.`,
    scriptAction: 'Beth mae’r sgript yn ei wneud',
    scriptMove: 'Symud y copïau i ffolder',
    scriptDelete: 'Dileu’r copïau am byth',
    scriptTarget: 'Ffolder ar gyfer y copïau',
    scriptTargetHint:
      'Gwag, neu wedi’i ddefnyddio ar gyfer hyn o’r blaen, gyda’r enw sydd arno lle mae’r sgript yn rhedeg.',
    scriptReplace: 'Disodli dechrau’r llwybrau',
    scriptReplaceHint:
      'Pan fydd gan y llyfrgell enw arall lle mae’r sgript yn rhedeg – mewn cynhwysydd /comics, ar y gwesteiwr /mnt/user/Comics.',
    scriptFrom: 'Y dechrau yma',
    scriptTo: 'Y dechrau yno',
    scriptPreview: 'Camau cyntaf',
    scriptPreviewing: 'Yn creu’r rhagolwg…',
    scriptMaking: 'Yn creu’r sgript…',
    scriptUnmatched: (count) =>
      pick(count, {
        zero: 'Mae # llwybr yn dechrau’n wahanol ac yn aros fel y maen nhw.',
        one: 'Mae # llwybr yn dechrau’n wahanol ac yn aros fel y mae.',
        two: 'Mae # lwybr yn dechrau’n wahanol ac yn aros fel y maen nhw.',
        few: 'Mae # llwybr yn dechrau’n wahanol ac yn aros fel y maen nhw.',
        many: 'Mae # llwybr yn dechrau’n wahanol ac yn aros fel y maen nhw.',
        other: 'Mae # llwybr yn dechrau’n wahanol ac yn aros fel y maen nhw.',
      }),
    scriptLeftOut: (count) =>
      `Hepgorwyd ${copies(count)}: ni all enwau â nodau rheoli fod mewn sgript.`,
    scriptSave: 'Cadw…',
    scriptDownload: 'Lawrlwytho',
    scriptStore: 'Storio ar y gweinydd',
    scriptCopy: 'Copïo',
    scriptSaved: (name) => `Cadwyd: ${name}. I’w rhedeg: sh <ffeil>`,
    scriptStored: (path) =>
      `Storiwyd: ${path} – dyna’r llwybr yn y cynhwysydd; ar y gwesteiwr, edrychwch yn y ffolder sydd wedi’i fapio i /config. I’w rhedeg yno: sh <ffeil>`,
    scriptCopied: 'Copïwyd.',
    scriptNotCopied: 'Ni weithiodd y copïo – defnyddiwch y ffeil.',
  },
};

export default texts;
