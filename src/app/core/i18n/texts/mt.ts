import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('mt');

// The noun is in the plural after 2–10 only; 11–19 take „-il“ and the singular, 20 and more the
// singular alone.
const books = (count: number) =>
  pick(count, {
    one: 'ktieb wieħed',
    two: '# kotba',
    few: '# kotba',
    many: '#-il ktieb',
    other: '# ktieb',
  });
const volumes = (count: number) =>
  pick(count, {
    one: 'volum wieħed',
    two: '# volumi',
    few: '# volumi',
    many: '#-il volum',
    other: '# volum',
  });
const pages = (count: number) =>
  pick(count, {
    one: 'paġna waħda',
    two: '# paġni',
    few: '# paġni',
    many: '#-il paġna',
    other: '# paġna',
  });
const folders = (count: number) =>
  pick(count, {
    one: 'folder wieħed',
    two: '# folders',
    few: '# folders',
    many: '#-il folder',
    other: '# folder',
  });
const files = (count: number) =>
  pick(count, {
    one: 'fajl wieħed',
    two: '# fajls',
    few: '# fajls',
    many: '#-il fajl',
    other: '# fajl',
  });
const copies = (count: number) =>
  pick(count, {
    one: 'kopja waħda',
    two: '# kopji',
    few: '# kopji',
    many: '#-il kopja',
    other: '# kopja',
  });
const groups = (count: number) =>
  pick(count, {
    one: 'grupp wieħed',
    two: '# gruppi',
    few: '# gruppi',
    many: '#-il grupp',
    other: '# grupp',
  });

/** „3 minuti ilu“. */
const ago = (ms: number, now: number): string => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'issa stess';
  if (s < 3600) {
    return pick(Math.floor(s / 60), {
      one: 'minuta ilu',
      two: '# minuti ilu',
      few: '# minuti ilu',
      many: '#-il minuta ilu',
      other: '# minuta ilu',
    });
  }
  if (s < 86400) {
    return pick(Math.floor(s / 3600), {
      one: 'siegħa ilu',
      two: 'sagħtejn ilu',
      few: '# sigħat ilu',
      many: '#-il siegħa ilu',
      other: '# siegħa ilu',
    });
  }
  return dateTime(ms);
};

const reveal = (): string => {
  switch (fileManager()) {
    case 'finder':
      return 'Uri fil-Finder';
    case 'explorer':
      return 'Uri fl-Explorer';
    default:
      return 'Uri fil-maniġer tal-fajls';
  }
};

const TO = { trash: 'fil-landa taż-żibel', move: 'fil-folder tad-duplikati' };
const AT = { start: 'fil-bidu', middle: 'fin-nofs', end: 'fl-aħħar' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorija ${i + 1}`]),
    ),
    'app.palette': 'Paletta tal-kmandi…',
    'app.manageCategories': 'Immaniġġja l-kategoriji…',
    'app.importConfig': 'Importa konfigurazzjoni antika…',
    'app.generateThumbs': 'Oħloq il-minjaturi…',
    'app.findDuplicates': 'Sib id-duplikati…',
    'app.showDuplicates': 'Uri d-duplikati',
    'app.importBooks': 'Importa komiks ġodda…',
    'app.groupBooks': 'Iggruppa l-komiks maħlula…',
    'app.regroupBooks': 'Erġa’ ggruppa l-komiks…',
    'app.removeEmptyFolders': 'Neħħi l-folders vojta…',
    'app.settings': 'Settings…',
    'app.defaultApp': 'Issettja bħala l-app predefinita għall-komiks…',
    'app.about': 'Dwar Comic Commander',
    'app.quit': 'Oħroġ',
    'app.rescan': 'Erġa’ skennja l-kategorija',
    'app.focusMenu': 'Barra tal-menu',
    'view.focusFilter': 'Iffiltra',
    'view.mode.flat': 'Veduta: il-kotba kollha',
    'view.mode.series': 'Veduta: serjiet',
    'view.mode.folders': 'Veduta: folders',
    'view.look.grid': 'Dehra: grilja',
    'view.look.shelf': 'Dehra: xkaffa',
    'view.look.toggle': 'Aqleb bejn grilja u xkaffa',
    'view.sizeUp': 'Kopertini akbar',
    'view.sizeDown': 'Kopertini iżgħar',
    'view.sort.path': 'Ordni: folder u isem',
    'view.sort.name': 'Ordni: isem tal-fajl',
    'view.sort.series': 'Ordni: serje u numru',
    'view.sort.date': 'Ordni: l-aktar ġodda l-ewwel',
    'view.sort.size': 'Ordni: l-akbar l-ewwel',
    'view.toTop': 'Mur fuq nett',
    'view.toBottom': 'Mur isfel nett',
    'grid.left': 'Kursur lejn ix-xellug',
    'grid.right': 'Kursur lejn il-lemin',
    'grid.up': 'Kursur ’il fuq',
    'grid.down': 'Kursur ’l isfel',
    'grid.pageUp': 'Paġna ’l fuq',
    'grid.pageDown': 'Paġna ’l isfel',
    'grid.home': 'L-ewwel ktieb',
    'grid.end': 'L-aħħar ktieb',
    'grid.read': 'Aqra',
    'grid.menu': 'Azzjonijiet għall-ktieb…',
    'grid.escape': 'Neħħi l-filtru',
    'grid.levelUp': 'Livell wieħed ’il fuq',
    'book.openExternal': 'Iftaħ bl-app predefinita',
    'book.download': 'Niżżel',
    'book.reveal': reveal(),
    'book.filterSeries': 'Iffiltra skont is-serje',
    'book.openFolder': 'Iftaħ il-folder',
    'book.copyPath': 'Ikkopja l-mogħdija',
    'reader.next': 'Il-paġna li jmiss',
    'reader.prev': 'Il-paġna ta’ qabel',
    'reader.right': 'Paġna lejn il-lemin',
    'reader.left': 'Paġna lejn ix-xellug',
    'reader.first': 'L-ewwel paġna',
    'reader.last': 'L-aħħar paġna',
    'reader.rightEnd': 'L-aħħar paġna lejn il-lemin',
    'reader.leftEnd': 'L-aħħar paġna lejn ix-xellug',
    'reader.toggleMode': 'Paġna waħda / kontinwu',
    'reader.zoom.width': 'Aġġusta għall-wisa’',
    'reader.zoom.height': 'Aġġusta għall-għoli',
    'reader.zoom.page': 'Aġġusta għall-paġna',
    'reader.zoom.full': 'Daqs sħiħ',
    'reader.zoom.next': 'Il-modalità taż-żum li jmiss',
    'reader.zoom.prev': 'Il-modalità taż-żum ta’ qabel',
    'reader.zoomIn': 'Kabbar',
    'reader.zoomOut': 'Ċekken',
    'reader.toggleZoomSlider': 'Uri s-slider taż-żum',
    'reader.rotateLeft': 'Dawwar lejn ix-xellug',
    'reader.rotateRight': 'Dawwar lejn il-lemin',
    'reader.toggleToolbar': 'Dejjem uri l-barra tal-għodda',
    'reader.toggleRtl': 'Mil-lemin għax-xellug (manga)',
    'reader.fullscreen': 'Skrin sħiħ',
    'reader.nextBook': 'Il-ktieb li jmiss',
    'reader.prevBook': 'Il-ktieb ta’ qabel',
    'reader.close': 'Lura għall-kopertini',
  },
  errors: {
    not_found: 'Il-folder ma jeżistix.',
    permission_denied: 'Aċċess miċħud.',
    not_a_directory: 'Dan mhuwiex folder.',
    invalid_path: 'Daħħal mogħdija assoluta (jew waħda li tibda b’~).',
    no_home_directory: 'Il-folder personali tiegħek ma setax jinstab.',
    io: 'Il-folder ma setax jinqara.',
    invalid_categories: 'Il-kategoriji ma setgħux jiġu salvati – iċċekkja l-entrati.',
    invalid_legacy_config: 'Dan il-fajl mhuwiex konfigurazzjoni ta’ Comic Commander l-antik.',
    unknown_category: 'Din il-kategorija m’għadhiex teżisti.',
    archive_error: 'Il-ktieb għandu l-ħsara jew juża format li ma jistax jinqara.',
    archive_too_large: 'Il-ktieb huwa kbir wisq biex jinqara b’mod sikur.',
    archive_encrypted: 'Il-ktieb huwa kriptat.',
    unsupported_format: 'Dan il-format ta’ ktieb għadu mhux appoġġat.',
    unsupported_image: 'L-immaġni ma tistax tinqara.',
    no_image: 'Il-ktieb ma fih l-ebda immaġni.',
    timeout: 'Il-qari tal-ktieb dam wisq.',
    busy: 'Hemm wisq xogħol bħalissa – erġa’ pprova.',
    unknown_book: 'Il-ktieb m’għadux fil-lista – erġa’ skennja l-kategorija.',
    program_not_found: 'Il-maniġer tal-fajls ma setax jinfetaħ.',
    job_running: 'Dan il-kompitu diġà għaddej.',
    invalid_menu: 'Il-menu ma setax jinħoloq.',
    outside_library: 'Il-folder irid ikun ġewwa l-librerija tas-server.',
    invalid_settings: 'Dan il-fajl mhuwiex esportazzjoni tas-settings ta’ Comic Commander.',
    duplicate_changed:
      'Il-fajl inbidel minn meta sar it-tiftix, jew fil-fatt mhuwiex kopja eżatta – tħalla fejn kien.',
    trash_failed: 'Il-fajl ma setax jitpoġġa fil-landa taż-żibel.',
    already_exists: 'Il-folder tad-duplikati diġà fih fajl b’dan l-isem.',
    other_drive:
      'Il-folder tad-duplikati jinsab fuq drive ieħor – il-fajls jitmexxew biss, qatt ma jiġu kkopjati.',
    read_only: 'Il-librerija tista’ tinqara biss: xejn ma jista’ jitmexxa.',
    move_failed: 'Il-fajl ma setax jitmexxa.',
    invalid_move_dir:
      'Dan il-folder ma jistax jilqa’ duplikati. Agħżel folder vojt (jew dak użat qabel) li mhuwiex kategorija u ma fih l-ebda waħda.',
    invalid_import_dir:
      'Il-folder tal-importazzjoni tas-server ma jistax jintuża: irid jeżisti, jippermetti l-kitba u ma jkun fih l-ebda kategorija.',
    plan_expired: 'Dan il-pjan m’għadux validu – erġa’ ċċekkja.',
    old_set_aside:
      'Il-ktieb l-antik jinsab fil-folder tad-duplikati: il-ġdid ma setax jieħu postu, u l-antik ma setax jitmexxa lura.',
    moved_partly:
      'Tmexxiet biss parti mill-folder: il-bqija għadha f’postha l-antik. Ara t-tnejn li huma.',
    exports_full: 'Il-folder tal-iskripts fuq is-server huwa mimli – neħħi l-antiki minn hemm.',
    export_too_large: 'L-iskript ikun kbir wisq. L-ewwel naddaf parti mill-kopji.',
    invalid_export: 'Daħħal mogħdijiet assoluti, bħal /mnt/user/Comics.',
    backend_unavailable: 'Il-backend mhux qed jirrispondi.',
    unknown: 'Xi ħaġa marret ħażin.',
  },
  settings: {
    title: 'Settings',
    search: 'Fittex fis-settings',
    searchPlaceholder: 'Fittex…',
    sectionsLabel: 'Taqsimiet',
    sections: {
      general: 'Ġenerali',
      grid: 'Kopertini',
      reader: 'Qarrej',
      thumbs: 'Minjaturi',
      storage: 'Cache',
      file: 'Esportazzjoni u importazzjoni',
    },
    results: (count) =>
      pick(count, {
        one: 'Instab setting wieħed',
        two: 'Instabu # settings',
        few: 'Instabu # settings',
        many: 'Instabu #-il setting',
        other: 'Instabu # setting',
      }),
    noResults: 'L-ebda setting ma jaqbel.',
    labels: {
      'general.language': 'Lingwa',
      'appearance.theme': 'Skema tal-kuluri',
      'grid.titles': 'Uri l-isem tal-fajl taħt kull kopertina',
      'grid.look': 'Dehra ta’ kategorija ġdida',
      'grid.size': 'Daqs tal-kopertini ta’ kategorija ġdida',
      'reader.mode': 'Paġni',
      'reader.zoom': 'Żum',
      'reader.rtl': 'Aqra mil-lemin għax-xellug (manga)',
      'reader.preload': 'Paġni li jitgħabbew minn qabel',
      'reader.zoomSlider': 'Uri s-slider taż-żum',
      'reader.toolbarPinned': 'Dejjem uri l-barra tal-għodda',
      'thumbs.auto': 'Oħloq il-kopertini neqsin wara kull skennjar',
      'thumbs.threads': 'Threads għall-ħolqien tal-minjaturi',
      'covers.readSidecars': 'Uża l-minjaturi ħdejn il-kotba',
      'covers.writeSidecars': 'Salva l-kopertini l-ġodda ħdejn il-kotba',
      'covers.cacheLimitMb': 'Cache tal-kopertini, massimu (MB)',
      'reader.cacheLimitMb': 'Paġni estratti, massimu (MB)',
    },
    hints: {
      'general.language': 'Tinbidel minnufih, mingħajr ma terġa’ tiftaħ l-app.',
      'appearance.theme':
        '“Skur” hija l-iskema ta’ Comic Commander l-antik; “Karta” u “Linka” saru għall-komiks.',
      'grid.titles': '',
      'grid.look': 'Kategorija li diġà ftaħt qabel iżżomm id-dehra tagħha.',
      'grid.size': 'Kategorija li diġà ftaħt qabel iżżomm id-daqs tagħha.',
      'reader.mode': 'Paġna waħda kull darba, jew il-paġni kollha taħt xulxin.',
      'reader.zoom': 'Kif il-qarrej jaġġusta paġna. Jiftakar x’tagħżel hemmhekk.',
      'reader.rtl':
        'Il-kotba li l-ComicInfo tagħhom jgħid hekk jinqraw mil-lemin għax-xellug xorta waħda.',
      'reader.preload': 'B’aktar paġni taqleb aktar malajr, iżda tintuża aktar memorja.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Jaħdem bil-kwiet fl-isfond; jekk titfih, tiffranka l-batterija u ma tqajjimx NAS rieqed.',
      'thumbs.threads':
        '0 jagħżel numru li joqgħod għal dan il-kompjuter (mhux aktar minn 4). Valur ogħla joħloq daqshekk kopertini f’daqqa; jeħtieġ aktar memorja u jista’ jkun aktar bil-mod fuq hard disk wieħed.',
      'covers.readSidecars':
        'Fajls bħal “Band.jpg” jew “Band_xl.jpg” li Comic Commander l-antik ħalla hemmhekk.',
      'covers.writeSidecars':
        'Normalment mitfi: Comic Commander ma jikteb xejn fil-folders tal-komiks tiegħek. Meta jkun mixgħul, kull kopertina ġdida tiġi salvata wkoll ħdejn il-ktieb tagħha (“Band.cbz.jpg”) – fajls eżistenti qatt ma jiġu sostitwiti.',
      'covers.cacheLimitMb': 'Meta l-cache timtela, l-eqdem kopertini jitneħħew l-ewwel.',
      'reader.cacheLimitMb': 'Il-paġni ta’ kotba 7z u RAR solidi jiġu estratti darba biex jinqraw.',
    },
    options: {
      'general.language': { system: 'Bħas-sistema' },
      'appearance.theme': {
        dark: 'Skur',
        light: 'Ċar',
        system: 'Bħas-sistema',
        paper: 'Karta',
        ink: 'Linka',
      },
      'grid.look': { grid: 'Grilja', shelf: 'Xkaffa' },
      'grid.size': {
        category: 'Id-daqs predefinit tal-kategorija',
        smallest: 'L-iżgħar',
        largest: 'L-akbar',
      },
      'reader.mode': { single: 'Paġna waħda', continuous: 'Kontinwu' },
      'reader.zoom': {
        width: 'Aġġusta għall-wisa’',
        height: 'Aġġusta għall-għoli',
        page: 'Aġġusta għall-paġna',
        full: 'Daqs sħiħ',
        custom: 'Żum personalizzat',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'mibdul',
    resetSection: 'Irrisettja din it-taqsima',
    resetAll: 'Irrisettja s-settings kollha',
    resetAllQuestion: 'Trid tirrisettja s-settings kollha għall-valuri predefiniti?',
    reset: 'Irrisettja',
    cancel: 'Ikkanċella',
    close: 'Agħlaq',
    usageTitle: 'Fl-użu',
    usageLoading: 'Qed jitkejjel…',
    coverUsage: (count, size) => `Kopertini: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Paġni estratti: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Battal il-cache tal-kopertini',
    clearPages: 'Ħassar il-paġni estratti',
    cleared: 'Il-cache tbattlet.',
    clearFailed: 'Il-cache ma setgħetx titbattal.',
    clearWhileJob: 'Mhux issa – qed jinħolqu l-minjaturi.',
    defaultAppTitle: 'App predefinita għall-komiks',
    defaultAppIntroDirect:
      'Iftaħ il-fajls tal-komiks (.cbz, .cbr, .cb7, .cbt) direttament f’Comic Commander bi klikk doppja.',
    defaultAppIntroWindows:
      'Irreġistra Comic Commander għall-fajls tal-komiks (.cbz, .cbr, .cb7, .cbt). Jekk Windows diġà jassenja format lil app oħra, jinfetħu s-Settings ta’ Windows biex tikkonferma.',
    defaultAppUnavailable:
      'L-app predefinita tista’ tiġi ssettjata biss fl-app installata (mhux f’verżjoni lokali tal-iżvilupp).',
    defaultAppFormatsLabel: 'Formati tal-komiks',
    defaultAppLoading: 'Qed tiġi ċċekkjata l-app predefinita attwali…',
    defaultAppLoadFailed: 'L-app predefinita attwali ma setgħetx tiġi ċċekkjata.',
    defaultAppIsDefault: 'App predefinita',
    defaultAppOther: (app) => `Bħalissa: ${app}`,
    defaultAppNotDefault: 'Mhux issettjata',
    defaultAppUnknown: 'Mhux magħrufa',
    defaultAppAllSet: 'Comic Commander huwa l-app predefinita għall-formati kollha tal-komiks.',
    defaultAppApplyAll: 'Issettja għall-formati kollha tal-komiks',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Issettja għal format wieħed magħżul',
        two: 'Issettja għal # formati magħżula',
        few: 'Issettja għal # formati magħżula',
        many: 'Issettja għal #-il format magħżul',
        other: 'Issettja għal # format magħżul',
      }),
    defaultAppOpenSettings: 'Issettja fis-Settings ta’ Windows…',
    defaultAppSelectAll: 'Agħżel kollox',
    defaultAppRefresh: 'Erġa’ ċċekkja',
    defaultAppApplied:
      'Comic Commander issa huwa l-app predefinita għall-formati tal-komiks magħżula.',
    defaultAppOpenedSettings:
      'Irreġistrat. Ikkonferma l-formati tal-komiks fis-Settings ta’ Windows – l-istatus jiġi aġġornat meta tirritorna.',
    defaultAppCancelled: 'Ikkanċellat – l-app predefinita ma nbidlitx.',
    defaultAppPartial: (failed) => `Xi formati ma setgħux jinbidlu (${failed}).`,
    defaultAppFailed: (reason) => `L-app predefinita ma setgħetx tiġi ssettjata: ${reason}`,
    fileIntro:
      'Is-settings kollha f’fajl wieħed – biex iżżommhom, jew biex teħodhom fuq kompjuter ieħor. Il-kategoriji u l-pożizzjonijiet tal-qari mhumiex inklużi.',
    fileIntroWeb:
      'Is-settings kollha f’fajl wieħed. Fi browser, il-lingwa, il-kuluri u l-qarrej huma ta’ dan l-apparat; il-limiti tal-cache huma tas-server.',
    export: 'Esporta…',
    import: 'Importa…',
    exported: (name) => `Salvat bħala ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Ġie importat setting wieħed.',
        two: 'Ġew importati # settings.',
        few: 'Ġew importati # settings.',
        many: 'Ġew importati #-il setting.',
        other: 'Ġew importati # setting.',
      }),
    importReplaces: 'L-importazzjoni tissostitwixxi s-settings attwali.',
    chooseFile: 'Fajl tas-settings',
    warning: {
      broken: (file) =>
        `Il-fajl tas-settings kien korrott u tpoġġa fil-ġenb${file ? ` (${file})` : ''}. Qed jintużaw il-valuri predefiniti.`,
      unreadable: 'Is-settings ma setgħux jinqraw. Il-bidliet mhux se jiġu salvati.',
      newer_version:
        'Is-settings inkitbu minn verżjoni aktar ġdida. Il-bidliet mhux se jiġu salvati.',
      invalid_value: (key) => `Valur mhux validu twarrab (${key}).`,
      unknown_dropped: 'Setting mhux magħruf twarrab.',
      not_imported:
        '“Salva l-kopertini l-ġodda ħdejn il-kotba” qatt ma jittieħed minn fajl – ixgħelu hawn jekk tridu.',
      other: 'Kien hemm problema bis-settings.',
    },
    saveFailed: (reason) => `Is-settings ma setgħux jiġu salvati: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategorija',
    noCategory: 'L-ebda kategorija',
    manage: 'Immaniġġja l-kategoriji…',
    importOld: 'Importa konfigurazzjoni antika…',
    rescan: 'Erġa’ skennja',
    cancel: 'Ikkanċella',
    listLabel: 'Komiks',
    books,
    updated: (ms, now) => `aġġornat ${ago(ms, now)}`,
    refreshing: 'qed jiġi aġġornat…',
    stopInfo: 'Waqqaf il-qari ta’ ComicInfo (ikompli bl-iskennjar li jmiss)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Qed jinqraw is-serje, in-numru u l-awturi mill-kotba (ComicInfo.xml) – ' +
      (left === null ? 'il-ħin li fadal għadu mhux magħruf' : `fadal ${left}`),
    scanning: (count, dirs) => `Qed isir l-iskennjar… ${books(count)} f’${folders(dirs)}`,
    cancelled: (count) => `Skennjar ikkanċellat – misjuba s’issa: ${books(count)}`,
    unreachable: (ms) => `Il-folder ma jistax jintlaħaq – qed jintwera l-istat ta’ ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'Inqabeż folder konness wieħed',
        two: 'Inqabżu # folders konnessi',
        few: 'Inqabżu # folders konnessi',
        many: 'Inqabżu #-il folder konness',
        other: 'Inqabżu # folder konness',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: 'Folder wieħed ma jistax jinqara',
        two: '# folders ma jistgħux jinqraw',
        few: '# folders ma jistgħux jinqraw',
        many: '#-il folder ma jistgħux jinqraw',
        other: '# folder ma jistgħux jinqraw',
      }),
    truncated: 'Wisq kotba – il-lista tieqaf f’500,000.',
    noBooks: (exts) => `F’dan il-folder m’hemmx kotba tat-tipi ${exts.join(' ')}.`,
    firstStartTitle: 'Għad m’hemmx kategoriji',
    firstStartText:
      'Kategorija hija folder bil-komiks; jiġi skennjat bis-subfolders kollha tiegħu. Tista’ żżid aktar minn waħda.',
    createCategory: 'Oħloq kategorija…',
    useComics: (dir) => `Uża ${dir}`,
    editCategory: 'Editja l-kategorija…',
    configBroken: 'Il-fajl tal-kategoriji kien korrott u tpoġġa fil-ġenb.',
    serverRestarted:
      'Is-server reġa’ nbeda – il-kopertini u l-paġni ta’ din il-paġna m’għadhomx aġġornati.',
    reload: 'Erġa’ għabbi',
    settingsProblem: 'Hemm problema bis-settings.',
    openSettings: 'Iftaħ is-settings…',
  },
  grid: {
    gridLabel: 'Komiks',
    filter: 'Filtru',
    filterPlaceholder: 'Iffiltra  (+bilfors  -mhux  "wara xulxin")',
    filterHint:
      'Kliem: mill-inqas waħda minnhom. +kelma trid tkun hemm, -kelma ma tistax. "kliem wara xulxin" (jew \'…\'): eżattament waħda wara l-oħra.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Neħħi l-filtru',
    thumbSize: 'Daqs tal-kopertini',
    sort: 'Ordni',
    sortModes: {
      path: 'Folder u isem',
      name: 'Isem tal-fajl',
      series: 'Serje u numru',
      date: 'L-aktar ġodda l-ewwel',
      size: 'L-akbar l-ewwel',
    },
    views: { flat: 'Il-kotba kollha', series: 'Serjiet', folders: 'Folders' },
    viewLabel: 'Veduta',
    looks: { grid: 'Grilja', shelf: 'Xkaffa' },
    lookLabel: 'Dehra',
    topOf: { flat: '', series: 'Is-serjiet kollha', folders: 'Il-folders kollha' },
    levelNav: 'Livell',
    groupLabel: (kind, name, count, total, read) => {
      const all = kind === 'series' ? volumes(total) : books(total);
      return `${kind === 'series' ? 'Serje' : 'Folder'} ${name}, ${
        count === total ? all : `${n(count)} minn ${all}`
      }${read ? `, ${n(read)} moqrija` : ''}`;
    },
    groupMenu: (name) => `Azzjonijiet għal ${name}`,
    openGroup: 'Iftaħ',
    readGroup: 'Aqra l-ewwel wieħed mhux moqri',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'isem', folder: 'folder' },
    toTop: 'Mur fuq nett',
    toBottom: 'Mur isfel nett',
    noMatch: 'L-ebda ktieb ma jaqbel mal-filtru.',
    focused: (name, pos, count) => `${name}, ${n(pos)} minn ${n(count)}`,
    bookMenu: (name) => `Azzjonijiet għal ${name}`,
    read: 'Aqra',
    openExternal: 'Iftaħ bl-app predefinita',
    download: 'Niżżel',
    reveal: reveal(),
    filterSeries: 'Iffiltra skont is-serje',
    openFolder: 'Iftaħ il-folder',
    copyPath: 'Ikkopja l-mogħdija',
    copied: 'Il-mogħdija ġiet ikkopjata.',
    notCopied: 'Il-mogħdija ma setgħetx tiġi kkopjata – browser jippermetti dan biss fuq HTTPS.',
  },
  reader: {
    back: 'Lura għall-kopertini',
    backKey: 'Esc',
    page: (no, count) => `Paġna ${no} minn ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Mur fil-paġna',
    loading: 'Qed jinfetaħ il-ktieb…',
    unpacking: 'Qed jiġi estratt…',
    modeSingle: 'Paġna waħda (S)',
    modeContinuous: 'Kontinwu (S)',
    zoom: 'Żum',
    zoomMode: 'Modalità taż-żum',
    fitWidth: 'Aġġusta għall-wisa’',
    fitHeight: 'Aġġusta għall-għoli',
    fitPage: 'Aġġusta għall-paġna',
    fullSize: 'Daqs sħiħ',
    fullSizeIcon: '1:1',
    custom: 'Żum personalizzat',
    zoomSlider: 'Uri s-slider taż-żum',
    percent: (p) => `${p}%`,
    rotateLeft: 'Dawwar lejn ix-xellug',
    rotateRight: 'Dawwar lejn il-lemin',
    toolbarPinned: 'Dejjem uri l-barra tal-għodda',
    zoomIs: (label) => `Żum: ${label}`,
    rotated: (deg) => `Imdawra ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Mil-lemin għax-xellug (M)',
    mangaFromInfo: 'Mil-lemin għax-xellug – hekk jgħid il-ktieb (ComicInfo) (M)',
    fullscreen: 'Skrin sħiħ (F11)',
    nextBook: 'Il-ktieb li jmiss (])',
    prevBook: 'Il-ktieb ta’ qabel ([)',
    pageFailed: 'Din il-paġna ma tistax tintwera.',
    retry: 'Erġa’ pprova',
    bookFailed: 'Dan il-ktieb ma jistax jinqara.',
    openExternal: 'Iftaħ bl-app predefinita',
    download: 'Niżżel',
    readerLabel: (name) => `Qarrej: ${name}`,
    firstOfList: 'Dan huwa l-ewwel ktieb tal-lista.',
    lastOfList: 'Dan huwa l-aħħar ktieb tal-lista.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'Fajl',
    view: 'Veduta',
    category: 'Kategorija',
    read: 'Aqra',
    help: 'Għajnuna',
    order: 'Ordni',
    zoom: 'Żum',
    paletteTitle: 'Paletta tal-kmandi',
    palettePlaceholder: 'Ittajpja kmand…',
    paletteEmpty: 'L-ebda kmand ma jaqbel.',
    aboutTitle: 'Dwar Comic Commander',
    aboutText:
      'Browser tal-komiks għal CBZ, CBR, CB7, CBT u PDF – kopertini fi grilja, b’qarrej integrat.',
    version: 'Verżjoni',
    platform: 'Pjattaforma',
    license: 'Liċenzja',
    licenseText: 'MIT',
    components: 'Komponenti',
    componentsText:
      'Komponenti open source u l-liċenzji tagħhom: THIRD-PARTY-NOTICES.txt (jiġi mal-app)',
    source: 'Kodiċi tas-sors',
    close: 'Agħlaq',
  },
  categories: {
    manageTitle: 'Immaniġġja l-kategoriji',
    listLabel: 'Kategoriji',
    untitled: '(kategorija ġdida)',
    add: 'Żid',
    remove: 'Neħħi',
    moveUp: 'Mexxi ’l fuq',
    moveDown: 'Mexxi ’l isfel',
    importOld: 'Importa konfigurazzjoni antika…',
    title: 'Titlu',
    titlePlaceholder: 'L-isem tal-folder jekk vojt',
    folder: 'Folder',
    folderPlaceholder: '/mogħdija/tal/komiks jew ~/Comics',
    folderPlaceholderWeb: 'Folder fuq is-server, eż. /comics',
    choose: 'Agħżel…',
    extensions: 'Tipi ta’ fajls',
    icon: 'Ikona',
    sizes: 'Daqsijiet tal-minjaturi',
    width: 'Wisa’',
    height: 'Għoli',
    suffix: 'Suffiss tal-minjaturi',
    suffixHint:
      'Suffiss ta’ fajls antiki tal-minjaturi ħdejn il-kotba, eż. “_xl” għal “Band_xl.jpg”.',
    defaultSize: 'Predefinit',
    addSize: 'Żid daqs',
    removeSize: 'Neħħi d-daqs',
    initialFilter: 'Filtru inizjali',
    initialFilterHint: 'Jintuża meta l-kategorija tinfetaħ għall-ewwel darba.',
    empty:
      'Għad m’hemmx kategoriji. Żid waħda jew importa l-konfigurazzjoni ta’ Comic Commander l-antik.',
    save: 'Salva',
    cancel: 'Ikkanċella',
    discardQuestion: 'Trid tarmi l-bidliet tiegħek?',
    discard: 'Armi',
    keepEditing: 'Kompli editja',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Agħżel folder.';
        case 'no_extension':
          return 'Agħżel mill-inqas tip wieħed ta’ fajl.';
        case 'no_size':
          return 'Hemm bżonn mill-inqas daqs wieħed tal-minjaturi.';
        case 'too_many_sizes':
          return 'Mhux aktar minn ħames daqsijiet tal-minjaturi.';
        case 'size_out_of_range':
          return 'Id-daqsijiet iridu jkunu numri sħaħ minn 32 sa 2000 px.';
        case 'bad_suffix':
          return 'Is-suffiss ma jistax ikun fih / \\ : u jista’ jkollu mhux aktar minn 20 karattru.';
      }
    },
    importTitle: 'Importa konfigurazzjoni antika',
    importIntro: (file) => `Kategoriji misjuba f’${file}:`,
    importNone: 'Il-fajl ma fih l-ebda kategorija li tista’ tintuża.',
    importColTitle: 'Titlu',
    importColFolder: 'Folder',
    importColTypes: 'Tipi ta’ fajls',
    importColSizes: 'Daqsijiet',
    importColNotes: 'Noti',
    importSkipped: 'Mhux importati:',
    importAdd: 'Żid il-magħżula',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Il-folder ma nstabx (importat xorta waħda).';
        case 'unsupported_extension':
          return `It-tip ta’ fajl ${note.detail ?? ''} mhuwiex appoġġat.`;
        case 'duplicate':
          return 'Diġà teżisti.';
        case 'invalid_dims':
          return `Id-daqs ${note.detail ?? ''} huwa barra minn 32–2000 px.`;
        case 'invalid_dir':
          return 'Il-folder m’għandux mogħdija assoluta.';
        case 'no_extension':
          return 'L-ebda tip ta’ fajl appoġġat.';
        case 'too_many':
          return 'Intlaħaq il-limitu ta’ 50 kategorija.';
      }
    },
  },
  folders: {
    label: 'Folders fuq is-server',
    roots: 'Librerija',
    listLabel: (path) => `Folders f’${path}`,
    up: 'Folder wieħed ’il fuq',
    open: 'Iftaħ',
    use: 'Uża dan il-folder',
    close: 'Agħlaq',
    loading: 'Qed jitgħabba…',
    empty: 'Hawnhekk m’hemmx folders.',
    truncated: 'Jintwerew biss l-ewwel 2,000 folder.',
  },
  jobs: {
    thumbsTitle: 'Oħloq il-minjaturi',
    thumbsIntro:
      'Joħloq il-kopertini neqsin fid-daqsijiet kollha, biex il-grilja tiskrollja mingħajr stennija. Tista’ tkompli tuża l-app, u tista’ tagħlaq din it-tieqa.',
    scope: 'Kategoriji',
    allCategories: 'Il-kategoriji kollha',
    start: 'Ibda',
    pause: 'Pawsa',
    resume: 'Kompli',
    cancel: 'Ikkanċella',
    close: 'Agħlaq',
    again: 'Erġa’ ibda',
    counting: (found, existing) => `Qed jingħaddu… ${n(found)} neqsin, ${n(existing)} diġà hemm`,
    progressLabel: 'Progress',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Maħluqa',
    skipped: 'Bla immaġni',
    errors: 'Żbalji',
    elapsed: 'Ħin li għadda',
    remaining: 'Fadal',
    current: 'Issa',
    paused: 'Fuq pawsa',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Inħolqot minjatura waħda.',
        two: 'Inħolqu # minjaturi.',
        few: 'Inħolqu # minjaturi.',
        many: 'Inħolqu #-il minjatura.',
        other: 'Inħolqu # minjatura.',
      }),
    cancelledMessage: (generated) => `Ikkanċellat – maħluqa s’issa: ${n(generated)}.`,
    nothingToDo: 'Il-kopertini kollha diġà hemm.',
    errorListTitle: (count) => `Kotba li fallew (${n(count)})`,
    toolbar: (percent) => `Minjaturi ${percent}%`,
    toolbarCounting: 'Minjaturi: qed jingħaddu…',
    menuItem: 'Oħloq il-minjaturi…',
  },
  filing: {
    title: {
      imports: 'Importa komiks ġodda',
      loose: 'Iggruppa l-komiks maħlula',
      empty: 'Neħħi l-folders vojta',
      regroup: 'Erġa’ ggruppa l-komiks',
    },
    intro: {
      imports:
        'Jara l-kotba fil-folder tal-importazzjoni u jipproponi post għal kull wieħed minnhom.',
      loose:
        'Ifittex kotba li jinsabu ħdejn il-folders tal-librerija, jew volumi li kull wieħed jinsab f’folder għalih (“Godzilla 01”, “Godzilla 02”), u jipproponi folder.',
      empty: 'Ifittex folders li ma fihom l-ebda fajl.',
      regroup:
        'Iqiegħed il-folders tas-serjiet fi struttura oħra. Jitmexxew folders sħaħ, b’kull ma fihom; isimhom jibqa’ l-istess.',
    },
    nothingChanges: 'Xejn ma jinbidel qabel ma tgħid int.',
    importFolder: (dir) => `Folder tal-importazzjoni: ${dir}`,
    look: 'Iċċekkja',
    lookAgain: 'Erġa’ ċċekkja',
    lookCancelled: 'Ikkanċellat – ma nbidel xejn.',
    keptPlan:
      'Dan il-pjan sar qabel ma tgħabbiet il-paġna. Erġa’ ċċekkja biex tinkludi kotba aktar ġodda.',
    step: {
      listing: 'Qed jiġu elenkati l-kotba…',
      reading: 'Qed jinqraw il-kotba l-ġodda…',
      comparing: 'Qed isir it-tqabbil mal-librerija…',
      planning: 'Qed jintgħażlu l-folders…',
      folders: 'Qed jitfittxu folders vojta…',
      filing: 'Qed isir iċ-ċaqliq…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} minn ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progress',
    paused: 'Fuq pawsa',
    pause: 'Pawsa',
    resume: 'Kompli',
    cancel: 'Ikkanċella',
    close: 'Agħlaq',
    nothing: {
      imports: 'Fil-folder tal-importazzjoni m’hemmx kotba.',
      loose: 'Il-kotba kollha jinsabu fil-folders tal-librerija.',
      empty: 'M’hemmx folders vojta.',
      regroup: 'Il-folders kollha tas-serjiet diġà jinsabu f’din l-istruttura.',
    },
    layoutLabel: 'Folders ġodda',
    layout: {
      auto: 'Bħal fil-librerija',
      letters2: 'a/ab/Serje',
      letters1: 'a/Serje',
      series: 'Serje',
      flat: 'Bla folders',
    },
    proposed: (shape) =>
      `Il-librerija m’għandhiex folders li juru struttura. Proposta: ${shape} – tista’ tagħżel oħra hawn fuq.`,
    order: (branches) => `Struttura rikonoxxuta: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Kopji ġodda ta’ kotba li diġà hemm',
    discard: { delete: 'Ħassar għal dejjem', move: 'Mexxi fil-folder tad-duplikati' },
    why: {
      new: 'Ġodda',
      copy: 'Diġà fil-librerija',
      better: 'Aħjar minn dak fil-librerija',
      askCopy: 'Forsi diġà fil-librerija',
      askBranch: 'Fejn għandhom imorru?',
      taken: 'Hemm fajl ieħor b’dan l-isem hemmhekk',
      noSeries: 'L-isem ma jsemmix serje',
      unreadable: 'Ma jistgħux jinqraw',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Jieħdu post l-antik, li jitmexxa fil-folder tad-duplikati.',
      askCopy: 'Ma jiġrilhom xejn sakemm ma tagħżilx xi ħaġa.',
      askBranch: 'Ma jiġrilhom xejn sakemm ma tagħżilx xi ħaġa.',
      taken: 'Jibqgħu fejn huma.',
      noSeries: 'Poġġihom f’folder bl-isem tas-serje u erġa’ ċċekkja.',
      unreadable: 'Jibqgħu fejn huma.',
    },
    needsDuplicates:
      'Ktieb jiġi sostitwit biss fuq server b’folder tad-duplikati (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Dawn kollha',
    pages,
    sameAs: (path) => `l-istess bħal ${path}`,
    maybeSameAs: (path) => `jixbah lil ${path}`,
    whatWith: (name) => `X’jiġri minn ${name}`,
    stay: 'Ħallih fejn hu',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (folder ġdid)' : ''}`,
    discardIt: { delete: 'Ħassru', move: 'Mad-duplikati' },
    replaceIt: 'Issostitwixxi l-antik',
    showMore: (count) => `Uri ${n(count)} oħra`,
    more: (count) => `Hemm ${n(count)} oħra għall-iċċekkjar li jmiss.`,
    unseen: (count) =>
      `Il-kopertini ta’ ${books(count)} fil-librerija mhumiex magħrufa: kopja tingħaraf biss minn isimha. “Oħloq il-minjaturi” jgħin.`,
    mountPoints:
      'Il-post ta’ drive li bħalissa mhuwiex immuntat jidher vojt ukoll: iċċekkja l-lista għal każ bħal dan.',
    folderCount: (count) => `Vojta, bil-folders vojta ta’ ġo fihom: ${folders(count)}`,
    emptyToo: 'Jitneħħew ukoll il-folders vojta.',
    intoSeries: 'Fil-folder tas-serje tagħhom',
    merges: 'Folders tal-istess serje',
    mergesHint:
      'Il-kotba tagħhom imorru f’folder wieħed; ktieb li l-isem tal-fajl tiegħu diġà jeżisti hemm jibqa’ fejn hu.',
    nearly: 'Forsi l-istess serje',
    seriesHint:
      'Agħżel il-kotba ta’ serje waħda u ikteb isimha: imorru fil-folder tagħha – dak li hemm jew wieħed ġdid.',
    seriesName: 'Isem is-serje',
    giveSeries: 'Assenja',
    clearSeries: 'Neħħi l-assenjazzjoni',
    filterBooks: 'Iffiltra l-kotba',
    lastBooks: (count, when) => `L-aħħar darba: ${books(count)}, ${when}.`,
    undoingBooks: 'Il-kotba jmorru lura fejn kienu qabel l-aħħar darba.',
    regroupHint: (command: string) =>
      `Il-kotba tal-istess serje ma jinġabrux flimkien hawn. Dan jagħmlu “${command}”.`,
    areaLabel: 'Parti mil-librerija',
    wholeCategory: 'Il-kategorija kollha',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Struttura ġdida',
    chooseShape: 'Agħżel',
    askShape:
      'Agħżel l-istruttura l-ġdida: imbagħad tidher il-lista tal-folders, qabel ma jitmexxa xejn.',
    lastRun: (count, area, shape, when) =>
      `L-aħħar darba: ${folders(count)}${area ? ` minn ${area}` : ''} għal ${shape}, ${when}.`,
    undo: 'Annulla…',
    undoing: 'Il-folders imorru lura fejn kienu qabel l-aħħar darba.',
    notBack: 'Tannullax',
    nothingBack: 'Xejn mill-aħħar darba ma jista’ jiġi annullat.',
    filterFolders: 'Iffiltra l-folders',
    allFolders: 'Kollha',
    moveFolder: (from, to) => `Mexxi ${from} għal ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – diġà hemm xi ħaġa hemmhekk, għalhekk jibqa’`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'L-ebda folder mhu magħżul.'
        : `X’jitmexxa: ${folders(count)} b’${books(bookCount)}`,
    regroupStays: 'X’jibqa’ kif inhu',
    there: (count) =>
      pick(count, {
        one: 'Folder wieħed diġà jinsab f’postu',
        two: '# folders diġà jinsabu f’posthom',
        few: '# folders diġà jinsabu f’posthom',
        many: '#-il folder diġà jinsabu f’posthom',
        other: '# folder diġà jinsabu f’posthom',
      }),
    loose: (count) =>
      pick(count, {
        one: 'Ktieb maħlul wieħed',
        two: '# kotba maħlula',
        few: '# kotba maħlula',
        many: '#-il ktieb maħlul',
        other: '# ktieb maħlul',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: 'Folder ieħor',
        two: '# folders oħra',
        few: '# folders oħra',
        many: '#-il folder ieħor',
        other: '# folder ieħor',
      })} b’${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Tmexxa folder wieħed ta’ serje.',
        two: 'Tmexxew # folders ta’ serjiet.',
        few: 'Tmexxew # folders ta’ serjiet.',
        many: 'Tmexxew #-il folder ta’ serjiet.',
        other: 'Tmexxew # folder ta’ serjiet.',
      }),
    emptyGone: (count) => `Folders vojta mneħħija: ${n(count)}.`,
    skippedFolders: (count) => `Mhux imċaqalqa: ${folders(count)}`,
    unknownFolder: 'Folder',
    folderBecause: {
      already_exists: 'Diġà hemm xi ħaġa b’dan l-isem.',
      not_found: 'Il-folder m’għadux hemm.',
      plan_expired: 'Il-folder inbidel minn meta ċċekkjajt.',
      other_drive: 'Kieku jmur fuq drive ieħor – il-folders jitmexxew biss, qatt ma jiġu kkopjati.',
      move_failed: 'Il-folder ma setax jitmexxa.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `Għat-tqassim: ${books(file)}${newFolders ? ` (ġodda: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `Għas-sostituzzjoni: ${books(replace)}` : '',
        stay ? `Mhux mittiefsa: ${books(stay)}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: 'Kopja ġdida waħda titħassar għal dejjem mill-folder tal-importazzjoni.',
        two: '# kopji ġodda jitħassru għal dejjem mill-folder tal-importazzjoni.',
        few: '# kopji ġodda jitħassru għal dejjem mill-folder tal-importazzjoni.',
        many: '#-il kopja ġdida jitħassru għal dejjem mill-folder tal-importazzjoni.',
        other: '# kopja ġdida jitħassru għal dejjem mill-folder tal-importazzjoni.',
      }),
    moves: (count) =>
      pick(count, {
        one: 'Kopja ġdida waħda titmexxa fil-folder tad-duplikati.',
        two: '# kopji ġodda jitmexxew fil-folder tad-duplikati.',
        few: '# kopji ġodda jitmexxew fil-folder tad-duplikati.',
        many: '#-il kopja ġdida jitmexxew fil-folder tad-duplikati.',
        other: '# kopja ġdida jitmexxew fil-folder tad-duplikati.',
      }),
    apply: {
      books: 'Wettaq',
      regroup: 'Mexxi l-folders',
      back: 'Mexxihom lura',
      folders: (count) => `Neħħi ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Imqassma: ${books(filed)}`,
        replaced ? `sostitwiti: ${n(replaced)}` : '',
        discarded ? `imwarrba: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Imneħħija: ${folders(count)}.`,
    foldersLeft: (count) => `M’għadhomx vojta, għalhekk jibqgħu: ${folders(count)}.`,
    stopped: 'Ikkanċellat – il-bqija ma ntmissitx.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Immaġni waħda ta’ kopertina ma setgħetx tmur magħhom.',
        two: '# immaġnijiet tal-kopertini ma setgħux imorru magħhom.',
        few: '# immaġnijiet tal-kopertini ma setgħux imorru magħhom.',
        many: '#-il immaġni tal-kopertini ma setgħux imorru magħhom.',
        other: '# immaġni tal-kopertini ma setgħux imorru magħhom.',
      }),
    skipped: (count) => `Mhux imċaqalqa: ${books(count)}`,
    unknownBook: 'Ktieb',
    skippedBecause: {
      already_exists: 'Diġà hemm fajl b’dan l-isem.',
      duplicate_changed: 'Il-fajl inbidel minn meta ċċekkjajt, jew fil-fatt mhuwiex kopja.',
      other_drive: 'Jinsab fuq drive ieħor – il-fajls jitmexxew biss, qatt ma jiġu kkopjati.',
    },
    toolbar: (percent) => (percent === null ? 'Tqassim…' : `Tqassim ${percent}%`),
  },
  duplicates: {
    find: 'Sib id-duplikati…',
    findTitle: 'Sib id-duplikati',
    intro: (category) =>
      `Ifittex f’“${category}” kotba li hemm darbtejn: l-istess fajl, l-istess volum fi skennjar, fajl jew format ieħor, jew l-istess isem.`,
    noCategory: 'L-ewwel iftaħ kategorija li fiha l-kotba.',
    stages: 'X’għandu jitfittex',
    stageIdentical: 'Fajls identiċi (dejjem)',
    stageSimilar: 'L-istess paġni tal-bidu f’fajl jew format ieħor',
    stageScan:
      'L-istess volum fi skennjar ieħor – iqabbel il-paġni kollha tal-kotba l-aktar probabbli',
    stageName: 'L-istess isem (Band 01 / Band 1) – suġġeriment li tikkonferma int',
    markSimilar:
      'Immarka minnufih għat-tneħħija l-kopji bl-istess paġni (inkella l-fajls identiċi biss – l-oħrajn tikkonfermahom grupp grupp)',
    markScan:
      'Immarka wkoll skennjar ieħor tal-istess volum, meta mill-inqas 90% tal-paġni jaqblu (taħt l-istess folder ewlieni biss, qatt dak bil-paġni akbar; verżjoni bl-iswed u l-abjad jew b’lingwa oħra tista’ tidher l-istess)',
    scope: 'Fejn tfittex',
    scopeAll: (count) => `Il-kategorija kollha (${books(count)})`,
    scopePart: (name, count) => `“${name}” biss (${books(count)})`,
    threshold: 'Kemm iridu jixxiebhu l-paġni tal-bidu',
    thresholds: { strict: 'Ħafna', normal: 'Normali', loose: 'Bejn wieħed u ieħor' },
    rulesTitle: 'Liema kopja tibqa’',
    rulesHint:
      'Minn fuq għal isfel: tiddeċiedi l-ewwel regola li tagħmel differenza bejn il-kopji.',
    rule: {
      complete: 'L-ebda paġna nieqsa',
      noCopyName: 'Isem mingħajr “copy”',
      nameStyle: 'L-istil tal-isem preferut',
      format: 'Il-format preferut',
      resolution: 'Il-paġni akbar (minn 15%)',
      noExtras: 'L-ebda paġna żejda fil-bidu jew fl-aħħar',
      pages: 'Aktar paġni',
      shortestPath: 'L-iqsar mogħdija',
      largerFile: 'L-akbar fajl',
      newest: 'L-aktar waħda ġdida',
      oldest: 'L-eqdem waħda',
      hasComicInfo: 'B’ComicInfo',
      sameBytes: 'L-ewwel wieħed mill-fajls identiċi',
      preferred: 'Dik fil-librerija',
    },
    nameStyle: 'Stil tal-ismijiet',
    nameStyles: {
      underscores: 'B’underscores (Asterix_01)',
      spaces: 'Bi spazji (Asterix 01)',
    },
    ruleUp: (name) => `Mexxi “${name}” ’il fuq`,
    ruleDown: (name) => `Mexxi “${name}” ’l isfel`,
    formatOrder: 'Formati, il-preferut l-ewwel',
    formatUp: (name) => `Agħti aktar preferenza lil ${name}`,
    start: 'Fittex',
    again: 'Erġa’ fittex',
    pause: 'Pawsa',
    resume: 'Kompli',
    cancel: 'Ikkanċella',
    close: 'Agħlaq',
    show: (count) => `Uri ${groups(count)}`,
    phase: {
      listing: 'Qed jiġu elenkati l-kotba…',
      hashing: 'Qed jitqabblu l-fajls…',
      fingerprinting: 'Qed jitqabblu l-paġni tal-bidu…',
      scanning: 'Qed jitqabblu l-paġni kollha tal-kotba l-aktar probabbli…',
      grouping: 'Qed jiġu organizzati r-riżultati…',
    },
    starting: 'Qed jibda…',
    progressLabel: 'Progress',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Fuq pawsa',
    none: 'Ma nstabux duplikati.',
    found: (g, b) => `${g === 1 ? 'Instab' : 'Instabu'} ${groups(g)} b’${books(b)}.`,
    cancelledNote: (left) => {
      const without = (count: number, one: string, more: string) =>
        `${books(count)} ${count === 1 ? one : more}`;
      const parts = [
        ...(left.hashing > 0
          ? [
              without(
                left.hashing,
                'mhux iċċekkjat għall-istess kontenut',
                'mhux iċċekkjati għall-istess kontenut',
              ),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [without(left.fingerprinting, 'mhux miftuħ', 'mhux miftuħa')]
          : []),
        ...(left.scanning === undefined ? ['skennjar ieħor ma tfittixx'] : []),
        ...(left.scanning
          ? [without(left.scanning, 'mhux imqabbel paġna b’paġna', 'mhux imqabbla paġna b’paġna')]
          : []),
      ];
      return `It-tiftix ġie kkanċellat – ir-riżultat mhuwiex komplut${parts.length ? `: ${parts.join(', ')}` : ''}. Jekk terġa’ tfittex, ikompli minn hemm.`;
    },
    duration: (time) => `Ħin ${time}`,
    times: (no, of, time, left) =>
      `Fażi ${n(no)} minn ${n(of)} · Ħin ${time}${left === null ? '' : ` · fadal ${left} f’din il-fażi`}`,
    about: (minutes) => {
      if (minutes < 1) return 'inqas minn minuta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `madwar ${m} min` : m === 0 ? `madwar ${h} h` : `madwar ${h} h ${m} min`;
    },
    truncatedNote: 'Aktar minn 200,000 ktieb – il-bqija ma ġietx eżaminata.',
    notComparable: (count) =>
      `Ma setgħux jitqabblu skont il-paġni: ${books(count)} (paġna tat-titlu ta’ kulur wieħed).`,
    scanNotComparable: (count) =>
      `Ma setgħux jitqabblu paġna b’paġna: ${books(count)} (inqas minn 5 paġni, kbar wisq jew bil-ħsara).`,
    failedBooks: (count) => `Ma setgħux jinqraw: ${books(count)}.`,
    cachePartly: 'It-tiftix ma setax jiftakar kull ma qara – dak li jmiss jerġa’ jaqra xi kotba.',
    cacheNone: 'It-tiftix ma setax isalva dak li qara – dak li jmiss jibda mill-ġdid.',
    toolbarDone: (g) => `Duplikati: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Duplikati…' : `Duplikati ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikati · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} għat-tneħħija minn ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} tiddeċiedi int`,
    groupPlan: (remove, open) =>
      `1 tibqa’, ${n(remove)} għat-tneħħija${open ? `, ${n(open)} tiddeċiedi int` : ''}`,
    undecided: (count) => `${n(count)} mhux deċiżi`,
    groupsLabel: 'Gruppi',
    copiesLabel: (pos, count, kind) => `Grupp ${n(pos)} minn ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'deċiż',
    groupUndecided: 'mhux deċiż',
    groupNothing: 'xejn x’jitneħħa',
    groupShown: 'għall-informazzjoni',
    onlyShown: (count) => `${n(count)} għall-informazzjoni`,
    kind: {
      identical: 'identiċi',
      scan: 'l-istess volum',
      similar: 'l-istess paġni tal-bidu',
      contained: 'wieħed ġewwa l-ieħor',
      partial: 'parzjalment l-istess',
      name: 'l-istess isem',
    },
    state: {
      keep: 'Tibqa’',
      remove: 'Għat-tneħħija',
      suggested: 'Kopja? – tiddeċiedi int',
      same: 'L-istess fajl (isem ieħor)',
      open: 'Mhux deċiża',
      shown: 'Mhux kopja – għall-informazzjoni biss',
    },
    reason: (rule) => `għaliex: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'magħżula minnek',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `minn ġewwa huwa ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} kull paġna`,
    brokenPages: (count) =>
      pick(count, {
        one: 'paġna waħda ma tistax tinqara',
        two: '# paġni ma jistgħux jinqraw',
        few: '# paġni ma jistgħux jinqraw',
        many: '#-il paġna ma jistgħux jinqraw',
        other: '# paġna ma jistgħux jinqraw',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medjan)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% tal-paġni tiegħu jinsabu ${name === null ? 'fil-kopja li tibqa’' : `f’“${name}”`}`,
    containedIn: (name) => `jinsab f’“${name}”`,
    contains: (name) => `fih “${name}”`,
    samePages: 'il-paġni kollha l-istess',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} hawn biss, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} ${theirs === 1 ? 'nieqsa' : 'neqsin'} hawn, ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} differenti ${AT[at]}`
            : `${pages(mine)} hawn, ${n(theirs)} hemm, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'u differenza oħra',
        two: 'u # differenzi oħra',
        few: 'u # differenzi oħra',
        many: 'u #-il differenza oħra',
        other: 'u # differenza oħra',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'ir-referenza' : `differenza ta’ ${d} minn 64`),
    links: (count) =>
      pick(count, {
        one: 'isem wieħed għal dan il-fajl',
        two: '# ismijiet għal dan il-fajl',
        few: '# ismijiet għal dan il-fajl',
        many: '#-il isem għal dan il-fajl',
        other: '# isem għal dan il-fajl',
      }),
    keepThis: 'Żomm din',
    mark: 'Neħħi',
    unmark: 'Tneħħix',
    read: 'Aqra',
    applyRules: 'Applika r-regoli',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Naddaf…' : `Naddaf ${copies(count)} minn ${groups(from)} (${bytes(size)})…`,
    more: 'Aktar…',
    less: 'Inqas',
    advanced: 'Avvanzat: x’għandu jitfittex u liema kopja tibqa’',
    script: 'Esporta skript…',
    rules: 'Regoli…',
    help: 'Enter iżżomm kopja, l-ispace bar timmarka waħda, Delete tnaddaf il-kopji mmarkati.',
    webNote:
      'Enter iżżomm kopja, l-ispace bar timmarka waħda. Dan is-server m’għandux folder tad-duplikati: esporta skript u ħaddmu int stess, jew semmi folder (il-gwida tas-server, “Cleaning up duplicates”).',
    empty: 'Ma fadalx duplikati.',
    dedupeTitle: { trash: 'Naddaf id-duplikati', move: 'Mexxi fil-folder tad-duplikati' },
    wayLegend: 'Fejn',
    wayTrash: 'Fil-landa taż-żibel',
    wayMove: 'Fil-folder tad-duplikati',
    wayFolder: (path) => `Folder: ${path}`,
    wayNoFolder: 'Għadu ma ntgħażilx folder.',
    wayFolderHint:
      'Folder vojt fuq l-istess drive. Il-mogħdija taħt il-kategorija tinżamm, l-iskennjar jaqbeż il-folder, u tbattlu int.',
    chooseFolder: 'Agħżel folder…',
    onlyCertain: (count) =>
      `Mhux inklużi: ${books(count)}. Is-server imexxi biss kopji bl-istess bytes jew bl-istess paġni mill-bidu sal-aħħar.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Immaġni waħda ta’ kopertina ħdejhom ma setgħetx tmur magħhom.',
        two: '# immaġnijiet tal-kopertini ħdejhom ma setgħux imorru magħhom.',
        few: '# immaġnijiet tal-kopertini ħdejhom ma setgħux imorru magħhom.',
        many: '#-il immaġni tal-kopertini ħdejhom ma setgħux imorru magħhom.',
        other: '# immaġni tal-kopertini ħdejhom ma setgħux imorru magħhom.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `Se jitpoġġew ${TO[way]}: ${books(count)} minn ${groups(g)} (${bytes(size)}), flimkien mal-immaġnijiet tal-kopertini ħdejhom. Kull waħda terġa’ tiġi ċċekkjata eżatt qabel – fajl li nbidel minn meta sar it-tiftix jibqa’ fejn hu.`,
    dedupeKeep: 'tibqa’',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: 'Grupp wieħed mingħajr deċiżjoni jibqa’ kif inhu.',
        two: '# gruppi mingħajr deċiżjoni jibqgħu kif inhuma.',
        few: '# gruppi mingħajr deċiżjoni jibqgħu kif inhuma.',
        many: '#-il grupp mingħajr deċiżjoni jibqgħu kif inhuma.',
        other: '# grupp mingħajr deċiżjoni jibqgħu kif inhuma.',
      }),
    dedupePartial:
      'It-tiftix ġie kkanċellat: fost il-kotba li ma ġewx eżaminati jista’ jkun hemm kopja aħjar.',
    dedupeConfirm: (count, way) => `Poġġi ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Xejn ma tpoġġa ${TO[way]}.`
        : `${count === 1 ? 'Tpoġġa' : 'Tpoġġew'} ${books(count)} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Ikkanċellat – il-bqija tibqa’ fejn hi.',
    dedupeSkipped: (count) => `Mhux imċaqalqa (${books(count)}):`,
    scriptTitle: 'Esporta skript tat-tindif',
    scriptIntro: (count, size) =>
      `Skript tax-shell għal ${copies(count)} (${bytes(size)}) li taqra u tħaddem int stess, fejn tinsab il-librerija – Comic Commander qatt ma jħaddmu. Kull pass jerġa’ jiċċekkja l-fajls.`,
    scriptAction: 'X’jagħmel l-iskript',
    scriptMove: 'Mexxi l-kopji f’folder',
    scriptDelete: 'Ħassar il-kopji għal dejjem',
    scriptTarget: 'Folder għall-kopji',
    scriptTargetHint: 'Vojt jew diġà użat għal dan, bl-isem li għandu fejn jaħdem l-iskript.',
    scriptReplace: 'Issostitwixxi l-bidu tal-mogħdijiet',
    scriptReplaceHint:
      'Meta l-librerija jkollha isem ieħor fejn jaħdem l-iskript – f’kontenitur /comics, fuq il-host /mnt/user/Comics.',
    scriptFrom: 'Il-bidu hawn',
    scriptTo: 'Il-bidu hemm',
    scriptPreview: 'L-ewwel passi',
    scriptPreviewing: 'Qed tinħoloq id-dehra minn qabel…',
    scriptMaking: 'Qed jinħoloq l-iskript…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: 'Mogħdija waħda tibda b’mod differenti u tibqa’ kif inhi.',
        two: '# mogħdijiet jibdew b’mod differenti u jibqgħu kif inhuma.',
        few: '# mogħdijiet jibdew b’mod differenti u jibqgħu kif inhuma.',
        many: '#-il mogħdija jibdew b’mod differenti u jibqgħu kif inhuma.',
        other: '# mogħdija jibdew b’mod differenti u jibqgħu kif inhuma.',
      }),
    scriptLeftOut: (count) =>
      `Imħollija barra: ${copies(count)}. Ismijiet b’karattri ta’ kontroll ma jistgħux ikunu fi skript.`,
    scriptSave: 'Salva…',
    scriptDownload: 'Niżżel',
    scriptStore: 'Aħżen fuq is-server',
    scriptCopy: 'Ikkopja',
    scriptSaved: (name) => `Salvat: ${name}. Ħaddmu b’dan il-kmand: sh <fajl>`,
    scriptStored: (path) =>
      `Maħżun: ${path} – din hija l-mogħdija fil-kontenitur; fuq il-host fittex fil-folder immappjat għal /config. Ħaddmu hemm b’dan il-kmand: sh <fajl>`,
    scriptCopied: 'Ikkopjat.',
    scriptNotCopied: 'L-ikkopjar ma ħadimx – uża l-fajl.',
  },
};

export default texts;
