import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('ga');

// The noun stays in the singular after a number: séimhiú after 1–6, urú after 7–10. „leabhar“,
// „leathanach“ and „nóiméad“ take neither.
const books = (count: number) => pick(count, { other: '# leabhar' });
const pages = (count: number) => pick(count, { other: '# leathanach' });
const volumes = (count: number) =>
  pick(count, {
    one: '# imleabhar',
    two: '# imleabhar',
    few: '# imleabhar',
    many: '# n-imleabhar',
    other: '# imleabhar',
  });
const folders = (count: number) =>
  pick(count, {
    one: '# fhillteán',
    two: '# fhillteán',
    few: '# fhillteán',
    many: '# bhfillteán',
    other: '# fillteán',
  });
const files = (count: number) =>
  pick(count, {
    one: '# chomhad',
    two: '# chomhad',
    few: '# chomhad',
    many: '# gcomhad',
    other: '# comhad',
  });
const copies = (count: number) =>
  pick(count, {
    one: '# chóip',
    two: '# chóip',
    few: '# chóip',
    many: '# gcóip',
    other: '# cóip',
  });
const groups = (count: number) =>
  pick(count, {
    one: '# ghrúpa',
    two: '# ghrúpa',
    few: '# ghrúpa',
    many: '# ngrúpa',
    other: '# grúpa',
  });

/** „3 nóiméad ó shin“. */
const ago = (ms: number, now: number): string => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'díreach anois';
  if (s < 3600) return pick(Math.floor(s / 60), { other: '# nóiméad ó shin' });
  if (s < 86400) {
    return pick(Math.floor(s / 3600), {
      one: '# uair an chloig ó shin',
      two: '# uair an chloig ó shin',
      few: '# huaire an chloig ó shin',
      many: '# n-uaire an chloig ó shin',
      other: '# uair an chloig ó shin',
    });
  }
  return `ar ${dateTime(ms)}`;
};

const reveal = (): string => {
  switch (fileManager()) {
    case 'finder':
      return 'Taispeáin in Finder';
    case 'explorer':
      return 'Taispeáin in Explorer';
    default:
      return 'Taispeáin sa bhainisteoir comhad';
  }
};

const TO = { trash: 'go dtí an bruscar', move: 'go fillteán na ndúblach' };
const AT = { start: 'ag an tús', middle: 'sa lár', end: 'ag an deireadh' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Catagóir ${i + 1}`]),
    ),
    'app.palette': 'Pailéad orduithe…',
    'app.manageCategories': 'Bainistigh catagóirí…',
    'app.importConfig': 'Iompórtáil seanchumraíocht…',
    'app.generateThumbs': 'Cruthaigh mionsamhlacha…',
    'app.findDuplicates': 'Aimsigh dúblaigh…',
    'app.showDuplicates': 'Taispeáin dúblaigh',
    'app.importBooks': 'Iompórtáil greannáin nua…',
    'app.groupBooks': 'Grúpáil greannáin scaoilte…',
    'app.regroupBooks': 'Athghrúpáil greannáin…',
    'app.removeEmptyFolders': 'Scrios fillteáin fholmha…',
    'app.settings': 'Socruithe…',
    'app.defaultApp': 'Socraigh mar aip réamhshocraithe do ghreannáin…',
    'app.about': 'Maidir le Comic Commander',
    'app.quit': 'Scoir',
    'app.rescan': 'Scan an chatagóir arís',
    'app.focusMenu': 'Barra roghchláir',
    'view.focusFilter': 'Scag',
    'view.mode.flat': 'Amharc: gach leabhar',
    'view.mode.series': 'Amharc: sraitheanna',
    'view.mode.folders': 'Amharc: fillteáin',
    'view.look.grid': 'Cuma: greille',
    'view.look.shelf': 'Cuma: seilf',
    'view.look.toggle': 'Malartaigh greille / seilf',
    'view.sizeUp': 'Clúdaigh níos mó',
    'view.sizeDown': 'Clúdaigh níos lú',
    'view.sort.path': 'Ord: fillteán agus ainm',
    'view.sort.name': 'Ord: ainm comhaid',
    'view.sort.series': 'Ord: sraith agus uimhir',
    'view.sort.date': 'Ord: is nuaí ar dtús',
    'view.sort.size': 'Ord: is mó ar dtús',
    'view.toTop': 'Go barr',
    'view.toBottom': 'Go bun',
    'grid.left': 'Cúrsóir ar chlé',
    'grid.right': 'Cúrsóir ar dheis',
    'grid.up': 'Cúrsóir suas',
    'grid.down': 'Cúrsóir síos',
    'grid.pageUp': 'Leathanach suas',
    'grid.pageDown': 'Leathanach síos',
    'grid.home': 'An chéad leabhar',
    'grid.end': 'An leabhar deireanach',
    'grid.read': 'Léigh',
    'grid.menu': 'Gníomhartha don leabhar…',
    'grid.escape': 'Glan an scagaire',
    'grid.levelUp': 'Suas leibhéal amháin',
    'book.openExternal': 'Oscail leis an aip réamhshocraithe',
    'book.download': 'Íoslódáil',
    'book.reveal': reveal(),
    'book.filterSeries': 'Scag de réir na sraithe',
    'book.openFolder': 'Oscail an fillteán',
    'book.copyPath': 'Cóipeáil an chonair',
    'reader.next': 'An chéad leathanach eile',
    'reader.prev': 'An leathanach roimhe seo',
    'reader.right': 'Leathanach ar dheis',
    'reader.left': 'Leathanach ar chlé',
    'reader.first': 'An chéad leathanach',
    'reader.last': 'An leathanach deireanach',
    'reader.rightEnd': 'An leathanach deireanach ar dheis',
    'reader.leftEnd': 'An leathanach deireanach ar chlé',
    'reader.toggleMode': 'Leathanach aonair / leanúnach',
    'reader.zoom.width': 'Oiriúnaigh don leithead',
    'reader.zoom.height': 'Oiriúnaigh don airde',
    'reader.zoom.page': 'Oiriúnaigh don leathanach',
    'reader.zoom.full': 'Lánmhéid',
    'reader.zoom.next': 'An chéad mhód súmála eile',
    'reader.zoom.prev': 'An mód súmála roimhe seo',
    'reader.zoomIn': 'Súmáil isteach',
    'reader.zoomOut': 'Súmáil amach',
    'reader.toggleZoomSlider': 'Taispeáin an sleamhnán súmála',
    'reader.rotateLeft': 'Rothlaigh ar chlé',
    'reader.rotateRight': 'Rothlaigh ar dheis',
    'reader.toggleToolbar': 'Taispeáin an barra uirlisí i gcónaí',
    'reader.toggleRtl': 'Ó dheis go clé (manga)',
    'reader.fullscreen': 'Lánscáileán',
    'reader.nextBook': 'An chéad leabhar eile',
    'reader.prevBook': 'An leabhar roimhe seo',
    'reader.close': 'Ar ais chuig na clúdaigh',
  },
  errors: {
    not_found: 'Níl an fillteán ann.',
    permission_denied: 'Diúltaíodh rochtain.',
    not_a_directory: 'Ní fillteán é seo.',
    invalid_path: 'Cuir isteach conair iomlán (nó ceann a thosaíonn le ~).',
    no_home_directory: 'Níorbh fhéidir d’fhillteán baile a aimsiú.',
    io: 'Níorbh fhéidir an fillteán a léamh.',
    invalid_categories: 'Níorbh fhéidir na catagóirí a shábháil – seiceáil na hiontrálacha.',
    invalid_legacy_config: 'Ní cumraíocht ón sean-Comic Commander atá sa chomhad seo.',
    unknown_category: 'Níl an chatagóir seo ann a thuilleadh.',
    archive_error: 'Tá an leabhar damáistithe nó i bhformáid nach féidir a léamh.',
    archive_too_large: 'Tá an leabhar rómhór le léamh go sábháilte.',
    archive_encrypted: 'Tá an leabhar criptithe.',
    unsupported_format: 'Ní thacaítear leis an bhformáid leabhair seo go fóill.',
    unsupported_image: 'Ní féidir an íomhá a léamh.',
    no_image: 'Níl aon íomhá sa leabhar.',
    timeout: 'Thóg sé rófhada an leabhar a léamh.',
    busy: 'Tá an iomarca le déanamh faoi láthair – bain triail eile as.',
    unknown_book: 'Níl an leabhar ar an liosta a thuilleadh – scan an chatagóir arís.',
    program_not_found: 'Níorbh fhéidir an bainisteoir comhad a thosú.',
    job_running: 'Tá an tasc seo ar siúl cheana.',
    invalid_menu: 'Níorbh fhéidir an roghchlár a chruthú.',
    outside_library: 'Caithfidh an fillteán a bheith laistigh de leabharlann an fhreastalaí.',
    invalid_settings: 'Ní easpórtáil de shocruithe Comic Commander atá sa chomhad seo.',
    duplicate_changed:
      'Athraíodh an comhad ó rinneadh an cuardach, nó ní cóip bheacht é tar éis an tsaoil – fágadh mar a raibh é.',
    trash_failed: 'Níorbh fhéidir an comhad a bhogadh go dtí an bruscar.',
    already_exists: 'Tá comhad leis an ainm seo i bhfillteán na ndúblach cheana.',
    other_drive:
      'Tá fillteán na ndúblach ar thiomántán eile – bogtar comhaid, ach ní chóipeáiltear riamh iad.',
    read_only: 'Tá an leabharlann inléite amháin: ní féidir aon rud a bhogadh.',
    move_failed: 'Níorbh fhéidir an comhad a bhogadh.',
    invalid_move_dir:
      'Ní féidir dúblaigh a chur san fhillteán seo. Roghnaigh fillteán folamh (nó an ceann a úsáideadh cheana) nach catagóir é agus nach bhfuil catagóir ann.',
    invalid_import_dir:
      'Ní féidir fillteán iompórtála an fhreastalaí a úsáid: caithfidh sé a bheith ann agus inscríofa, gan aon chatagóir a bheith ann.',
    plan_expired: 'Níl an plean seo bailí a thuilleadh – féach arís.',
    old_set_aside:
      'Tá an seanleabhar i bhfillteán na ndúblach: níorbh fhéidir an ceann nua a chur ina áit, agus níorbh fhéidir an seancheann a bhogadh ar ais.',
    moved_partly:
      'Níor bogadh ach cuid den fhillteán: tá an chuid eile fós mar a raibh sí. Féach ar an dá áit.',
    exports_full: 'Tá fillteán na scripteanna ar an bhfreastalaí lán – scrios na seanchinn ansin.',
    export_too_large: 'Bheadh an script rómhór. Glan suas cuid de na cóipeanna ar dtús.',
    invalid_export: 'Cuir isteach conairí iomlána, cosúil le /mnt/user/Comics.',
    backend_unavailable: 'Níl an córas cúil ag freagairt.',
    unknown: 'Tharla fadhb éigin.',
  },
  settings: {
    title: 'Socruithe',
    search: 'Cuardaigh sna socruithe',
    searchPlaceholder: 'Cuardaigh…',
    sectionsLabel: 'Rannóga',
    sections: {
      general: 'Ginearálta',
      grid: 'Clúdaigh',
      reader: 'Léitheoir',
      thumbs: 'Mionsamhlacha',
      storage: 'Taisce',
      file: 'Easpórtáil agus iompórtáil',
    },
    results: (count) =>
      pick(count, {
        one: 'Aimsíodh # socrú',
        two: 'Aimsíodh # shocrú',
        few: 'Aimsíodh # shocrú',
        many: 'Aimsíodh # socrú',
        other: 'Aimsíodh # socrú',
      }),
    noResults: 'Níor aimsíodh aon socrú.',
    labels: {
      'general.language': 'Teanga',
      'appearance.theme': 'Scéim dathanna',
      'grid.titles': 'Taispeáin ainm an chomhaid faoi gach clúdach',
      'grid.look': 'Cuma do chatagóir nua',
      'grid.size': 'Méid na gclúdach do chatagóir nua',
      'reader.mode': 'Leathanaigh',
      'reader.zoom': 'Súmáil',
      'reader.rtl': 'Léigh ó dheis go clé (manga)',
      'reader.preload': 'Leathanaigh le lódáil roimh ré',
      'reader.zoomSlider': 'Taispeáin an sleamhnán súmála',
      'reader.toolbarPinned': 'Taispeáin an barra uirlisí i gcónaí',
      'thumbs.auto': 'Cruthaigh clúdaigh atá ar iarraidh tar éis gach scanta',
      'thumbs.threads': 'Snáitheanna chun mionsamhlacha a chruthú',
      'covers.readSidecars': 'Úsáid mionsamhlacha in aice leis na leabhair',
      'covers.writeSidecars': 'Sábháil clúdaigh nua in aice leis na leabhair',
      'covers.cacheLimitMb': 'Taisce na gclúdach, uasmhéid (MB)',
      'reader.cacheLimitMb': 'Leathanaigh dhíphacáilte, uasmhéid (MB)',
    },
    hints: {
      'general.language': 'Athraíonn sí láithreach, gan atosú.',
      'appearance.theme':
        'Is í “Dorcha” scéim an tsean-Comic Commander; is do ghreannáin a cruthaíodh “Páipéar” agus “Dúch”.',
      'grid.titles': '',
      'grid.look': 'Coinníonn catagóir a d’oscail tú cheana a cuma féin.',
      'grid.size': 'Coinníonn catagóir a d’oscail tú cheana a méid féin.',
      'reader.mode': 'Leathanach amháin ag an am, nó na leathanaigh go léir faoina chéile.',
      'reader.zoom':
        'An chaoi a n-oiriúnaíonn an léitheoir leathanach. Cuimhníonn sé ar an rogha a dhéanann tú ansin.',
      'reader.rtl': 'Léitear leabhar ó dheis go clé ar aon nós má tá sé sin luaite ina ComicInfo.',
      'reader.preload':
        'Le níos mó leathanach, castar níos tapúla iad ach úsáidtear níos mó cuimhne.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Ritheann sé go ciúin sa chúlra; má mhúchtar é, sábháiltear an ceallra agus ní dhúisítear NAS.',
      'thumbs.threads':
        'Roghnaíonn 0 uimhir a oireann don ríomhaire seo (4 ar a mhéad). Cruthaíonn luach níos airde an oiread sin clúdach ag an am céanna; teastaíonn níos mó cuimhne uaidh agus d’fhéadfadh sé a bheith níos moille ar dhiosca crua aonair.',
      'covers.readSidecars':
        'Comhaid cosúil le “Band.jpg” nó “Band_xl.jpg” a d’fhág an sean-Comic Commander ansin.',
      'covers.writeSidecars':
        'Múchta de ghnáth: ní scríobhann Comic Commander aon rud i d’fhillteáin ghreannán. Nuair atá sé ar siúl, sábháiltear gach clúdach nua in aice lena leabhar freisin (“Band.cbz.jpg”) – ní chuirtear aon chomhad in áit comhaid atá ann cheana.',
      'covers.cacheLimitMb': 'Nuair a bhíonn an taisce lán, scriostar na clúdaigh is sine ar dtús.',
      'reader.cacheLimitMb':
        'Díphacáiltear leathanaigh ó leabhair 7z agus ó leabhair RAR sholadacha uair amháin lena léamh.',
    },
    options: {
      'general.language': { system: 'Ar nós an chórais' },
      'appearance.theme': {
        dark: 'Dorcha',
        light: 'Geal',
        system: 'Ar nós an chórais',
        paper: 'Páipéar',
        ink: 'Dúch',
      },
      'grid.look': { grid: 'Greille', shelf: 'Seilf' },
      'grid.size': {
        category: 'Réamhshocrú na catagóire',
        smallest: 'An mhéid is lú',
        largest: 'An mhéid is mó',
      },
      'reader.mode': { single: 'Leathanach aonair', continuous: 'Leanúnach' },
      'reader.zoom': {
        width: 'Oiriúnaigh don leithead',
        height: 'Oiriúnaigh don airde',
        page: 'Oiriúnaigh don leathanach',
        full: 'Lánmhéid',
        custom: 'Súmáil shaincheaptha',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'athraithe',
    resetSection: 'Athshocraigh an rannóg seo',
    resetAll: 'Athshocraigh gach socrú',
    resetAllQuestion: 'Cuir gach socrú ar ais chuig an réamhshocrú?',
    reset: 'Athshocraigh',
    cancel: 'Cealaigh',
    close: 'Dún',
    usageTitle: 'In úsáid',
    usageLoading: 'Á thomhas…',
    coverUsage: (count, size) => `Clúdaigh: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Leathanaigh dhíphacáilte: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Glan taisce na gclúdach',
    clearPages: 'Glan na leathanaigh dhíphacáilte',
    cleared: 'Glanadh an taisce.',
    clearFailed: 'Níorbh fhéidir an taisce a ghlanadh.',
    clearWhileJob: 'Ní anois – tá mionsamhlacha á gcruthú.',
    defaultAppTitle: 'Aip réamhshocraithe do ghreannáin',
    defaultAppIntroDirect:
      'Oscail comhaid ghreannán (.cbz, .cbr, .cb7, .cbt) go díreach in Comic Commander le déchliceáil.',
    defaultAppIntroWindows:
      'Cláraigh Comic Commander do chomhaid ghreannán (.cbz, .cbr, .cb7, .cbt). Má tá formáid sannta d’aip eile ag Windows cheana, osclófar Socruithe Windows le go ndearbhóidh tú an t-athrú.',
    defaultAppUnavailable:
      'Ní féidir an aip réamhshocraithe a shocrú ach amháin san aip shuiteáilte (ní i leagan forbartha áitiúil).',
    defaultAppFormatsLabel: 'Formáidí greannán',
    defaultAppLoading: 'An aip réamhshocraithe reatha á seiceáil…',
    defaultAppLoadFailed: 'Níorbh fhéidir an aip réamhshocraithe reatha a sheiceáil.',
    defaultAppIsDefault: 'Aip réamhshocraithe',
    defaultAppOther: (app) => `Faoi láthair: ${app}`,
    defaultAppNotDefault: 'Gan socrú',
    defaultAppUnknown: 'Anaithnid',
    defaultAppAllSet: 'Is é Comic Commander an aip réamhshocraithe do gach formáid ghreannán.',
    defaultAppApplyAll: 'Socraigh do gach formáid ghreannán',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Socraigh do # fhormáid roghnaithe',
        two: 'Socraigh do # fhormáid roghnaithe',
        few: 'Socraigh do # fhormáid roghnaithe',
        many: 'Socraigh do # bhformáid roghnaithe',
        other: 'Socraigh do # formáid roghnaithe',
      }),
    defaultAppOpenSettings: 'Socraigh i Socruithe Windows…',
    defaultAppSelectAll: 'Roghnaigh gach ceann',
    defaultAppRefresh: 'Seiceáil arís',
    defaultAppApplied:
      'Is é Comic Commander an aip réamhshocraithe anois do na formáidí greannán a roghnaigh tú.',
    defaultAppOpenedSettings:
      'Cláraithe. Dearbhaigh na formáidí greannán i Socruithe Windows – nuashonrófar an stádas nuair a fhillfidh tú.',
    defaultAppCancelled: 'Cealaithe – níor athraíodh an aip réamhshocraithe.',
    defaultAppPartial: (failed) => `Níorbh fhéidir roinnt formáidí a athrú (${failed}).`,
    defaultAppFailed: (reason) => `Níorbh fhéidir an aip réamhshocraithe a shocrú: ${reason}`,
    fileIntro:
      'Na socruithe go léir in aon chomhad amháin – lena gcoinneáil, nó lena dtabhairt chuig ríomhaire eile. Níl catagóirí ná suíomhanna léitheoireachta san áireamh.',
    fileIntroWeb:
      'Na socruithe go léir in aon chomhad amháin. I mbrabhsálaí, baineann an teanga, na dathanna agus an léitheoir leis an ngléas seo; baineann teorainneacha na taisce leis an bhfreastalaí.',
    export: 'Easpórtáil…',
    import: 'Iompórtáil…',
    exported: (name) => `Sábháilte mar ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Iompórtáladh # socrú.',
        two: 'Iompórtáladh # shocrú.',
        few: 'Iompórtáladh # shocrú.',
        many: 'Iompórtáladh # socrú.',
        other: 'Iompórtáladh # socrú.',
      }),
    importReplaces: 'Cuirtear na socruithe iompórtáilte in áit na socruithe reatha.',
    chooseFile: 'Comhad socruithe',
    warning: {
      broken: (file) =>
        `Bhí comhad na socruithe truaillithe agus cuireadh i leataobh é${file ? ` (${file})` : ''}. Tá na réamhshocruithe in úsáid.`,
      unreadable: 'Níorbh fhéidir na socruithe a léamh. Ní shábháiltear athruithe.',
      newer_version: 'Leagan níos nuaí a scríobh na socruithe. Ní shábháiltear athruithe.',
      invalid_value: (key) => `Fágadh luach neamhbhailí ar lár (${key}).`,
      unknown_dropped: 'Fágadh socrú anaithnid ar lár.',
      not_imported:
        'Ní ghlactar “Sábháil clúdaigh nua in aice leis na leabhair” ó chomhad riamh – cuir ar siúl anseo é más mian leat.',
      other: 'Bhí fadhb leis na socruithe.',
    },
    saveFailed: (reason) => `Níorbh fhéidir na socruithe a shábháil: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Catagóir',
    noCategory: 'Gan chatagóir',
    manage: 'Bainistigh catagóirí…',
    importOld: 'Iompórtáil seanchumraíocht…',
    rescan: 'Scan arís',
    cancel: 'Cealaigh',
    listLabel: 'Greannáin',
    books,
    updated: (ms, now) => `nuashonraithe ${ago(ms, now)}`,
    refreshing: 'á nuashonrú…',
    stopInfo: 'Stop ag léamh ComicInfo (leanfar de sa chéad scanadh eile)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Sraith, uimhir agus údair á léamh ó na leabhair (ComicInfo.xml) – ' +
      (left === null ? 'níl an t-am atá fágtha ar eolas fós' : `${left} fágtha`),
    scanning: (count, dirs) => `Á scanadh… ${books(count)}, ${folders(dirs)}`,
    cancelled: (count) => `Scanadh cealaithe – ${books(count)} aimsithe go dtí seo`,
    unreachable: (ms) => `Ní féidir an fillteán a bhaint amach – seo mar a bhí ar ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'Fágadh # fhillteán nasctha ar lár',
        two: 'Fágadh # fhillteán nasctha ar lár',
        few: 'Fágadh # fhillteán nasctha ar lár',
        many: 'Fágadh # bhfillteán nasctha ar lár',
        other: 'Fágadh # fillteán nasctha ar lár',
      }),
    unreadableDirs: (count) => `Ní féidir ${folders(count)} a léamh`,
    truncated: 'An iomarca leabhar – stopann an liosta ag 500,000.',
    noBooks: (exts) => `Níl aon leabhar de na cineálacha ${exts.join(' ')} san fhillteán seo.`,
    firstStartTitle: 'Níl aon chatagóir ann fós',
    firstStartText:
      'Fillteán greannán is ea catagóir; scantar é agus gach fofhillteán atá ann. Is féidir leat níos mó ná ceann amháin a chur leis.',
    createCategory: 'Cruthaigh catagóir…',
    useComics: (dir) => `Úsáid ${dir}`,
    editCategory: 'Cuir an chatagóir in eagar…',
    configBroken: 'Bhí comhad na gcatagóirí truaillithe agus cuireadh i leataobh é.',
    serverRestarted:
      'Atosaíodh an freastalaí – tá clúdaigh agus leathanaigh an leathanaigh seo as dáta.',
    reload: 'Athlódáil',
    settingsProblem: 'Tá fadhb leis na socruithe.',
    openSettings: 'Oscail na socruithe…',
  },
  grid: {
    gridLabel: 'Greannáin',
    filter: 'Scagaire',
    filterPlaceholder: 'Scag  (+riachtanach  -gan  "i ndiaidh a chéile")',
    filterHint:
      'Focail: ceann amháin díobh ar a laghad. Ní mór +focal a bheith ann, agus gan -focal a bheith ann. "focail i ndiaidh a chéile" (nó \'…\'): díreach san ord sin.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Glan an scagaire',
    thumbSize: 'Méid na gclúdach',
    sort: 'Ord',
    sortModes: {
      path: 'Fillteán agus ainm',
      name: 'Ainm comhaid',
      series: 'Sraith agus uimhir',
      date: 'Is nuaí ar dtús',
      size: 'Is mó ar dtús',
    },
    views: { flat: 'Gach leabhar', series: 'Sraitheanna', folders: 'Fillteáin' },
    viewLabel: 'Amharc',
    looks: { grid: 'Greille', shelf: 'Seilf' },
    lookLabel: 'Cuma',
    topOf: { flat: '', series: 'Gach sraith', folders: 'Gach fillteán' },
    levelNav: 'Leibhéal',
    groupLabel: (kind, name, count, total, read) => {
      const all = kind === 'series' ? volumes(total) : books(total);
      return `${kind === 'series' ? 'Sraith' : 'Fillteán'} ${name}, ${
        count === total ? all : `${n(count)} as ${all}`
      }${read ? `, ${n(read)} léite` : ''}`;
    },
    groupMenu: (name) => `Gníomhartha do ${name}`,
    openGroup: 'Oscail',
    readGroup: 'Léigh an chéad cheann gan léamh',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'ainm', folder: 'fillteán' },
    toTop: 'Go barr',
    toBottom: 'Go bun',
    noMatch: 'Níl aon leabhar ag teacht leis an scagaire.',
    focused: (name, pos, count) => `${name}, ${n(pos)} as ${n(count)}`,
    bookMenu: (name) => `Gníomhartha do ${name}`,
    read: 'Léigh',
    openExternal: 'Oscail leis an aip réamhshocraithe',
    download: 'Íoslódáil',
    reveal: reveal(),
    filterSeries: 'Scag de réir na sraithe',
    openFolder: 'Oscail an fillteán',
    copyPath: 'Cóipeáil an chonair',
    copied: 'Cóipeáladh an chonair.',
    notCopied:
      'Níorbh fhéidir an chonair a chóipeáil – ní cheadaíonn brabhsálaí é sin ach thar HTTPS.',
  },
  reader: {
    back: 'Ar ais chuig na clúdaigh',
    backKey: 'Esc',
    page: (no, count) => `Leathanach ${no} as ${count}`,
    pageCount: (no, count) => `${no} / ${count}`,
    slider: 'Téigh go leathanach',
    loading: 'An leabhar á oscailt…',
    unpacking: 'Á dhíphacáil…',
    modeSingle: 'Leathanach aonair (S)',
    modeContinuous: 'Leanúnach (S)',
    zoom: 'Súmáil',
    zoomMode: 'Mód súmála',
    fitWidth: 'Oiriúnaigh don leithead',
    fitHeight: 'Oiriúnaigh don airde',
    fitPage: 'Oiriúnaigh don leathanach',
    fullSize: 'Lánmhéid',
    fullSizeIcon: '1:1',
    custom: 'Súmáil shaincheaptha',
    zoomSlider: 'Taispeáin an sleamhnán súmála',
    percent: (p) => `${p}%`,
    rotateLeft: 'Rothlaigh ar chlé',
    rotateRight: 'Rothlaigh ar dheis',
    toolbarPinned: 'Taispeáin an barra uirlisí i gcónaí',
    zoomIs: (label) => `Súmáil: ${label}`,
    rotated: (deg) => `Rothlaithe ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Ó dheis go clé (M)',
    mangaFromInfo: 'Ó dheis go clé – de réir an leabhair (ComicInfo) (M)',
    fullscreen: 'Lánscáileán (F11)',
    nextBook: 'An chéad leabhar eile (])',
    prevBook: 'An leabhar roimhe seo ([)',
    pageFailed: 'Ní féidir an leathanach seo a thaispeáint.',
    retry: 'Bain triail eile as',
    bookFailed: 'Ní féidir an leabhar seo a léamh.',
    openExternal: 'Oscail leis an aip réamhshocraithe',
    download: 'Íoslódáil',
    readerLabel: (name) => `Léitheoir: ${name}`,
    firstOfList: 'Seo an chéad leabhar ar an liosta.',
    lastOfList: 'Seo an leabhar deireanach ar an liosta.',
  },
  menus: {
    menuBar: 'Roghchlár',
    file: 'Comhad',
    view: 'Amharc',
    category: 'Catagóir',
    read: 'Léigh',
    help: 'Cabhair',
    order: 'Ord',
    zoom: 'Súmáil',
    paletteTitle: 'Pailéad orduithe',
    palettePlaceholder: 'Clóscríobh ordú…',
    paletteEmpty: 'Níor aimsíodh aon ordú.',
    aboutTitle: 'Maidir le Comic Commander',
    aboutText:
      'Brabhsálaí greannán do CBZ, CBR, CB7, CBT agus PDF – clúdaigh i ngreille, agus léitheoir ionsuite.',
    version: 'Leagan',
    platform: 'Ardán',
    license: 'Ceadúnas',
    licenseText: 'MIT',
    components: 'Comhpháirteanna',
    componentsText:
      'Comhpháirteanna foinse oscailte agus a gceadúnais: THIRD-PARTY-NOTICES.txt (in éineacht leis an aip)',
    source: 'Cód foinseach',
    close: 'Dún',
  },
  categories: {
    manageTitle: 'Bainistigh catagóirí',
    listLabel: 'Catagóirí',
    untitled: '(catagóir nua)',
    add: 'Cuir leis',
    remove: 'Bain',
    moveUp: 'Bog suas',
    moveDown: 'Bog síos',
    importOld: 'Iompórtáil seanchumraíocht…',
    title: 'Teideal',
    titlePlaceholder: 'Ainm an fhillteáin má tá sé folamh',
    folder: 'Fillteán',
    folderPlaceholder: '/conair/na/ngreannán nó ~/Comics',
    folderPlaceholderWeb: 'Fillteán ar an bhfreastalaí, m.sh. /comics',
    choose: 'Roghnaigh…',
    extensions: 'Cineálacha comhaid',
    icon: 'Deilbhín',
    sizes: 'Méideanna mionsamhlacha',
    width: 'Leithead',
    height: 'Airde',
    suffix: 'Iarmhír mionsamhlacha',
    suffixHint:
      'Iarmhír na seanchomhad mionsamhla in aice leis na leabhair, m.sh. “_xl” do “Band_xl.jpg”.',
    defaultSize: 'Réamhshocrú',
    addSize: 'Cuir méid leis',
    removeSize: 'Bain an mhéid',
    initialFilter: 'Scagaire tosaigh',
    initialFilterHint: 'Úsáidtear é nuair a osclaítear an chatagóir den chéad uair.',
    empty:
      'Níl aon chatagóir ann fós. Cuir ceann leis nó iompórtáil cumraíocht an tsean-Comic Commander.',
    save: 'Sábháil',
    cancel: 'Cealaigh',
    discardQuestion: 'Cuileáil do chuid athruithe?',
    discard: 'Cuileáil',
    keepEditing: 'Lean den eagarthóireacht',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Roghnaigh fillteán.';
        case 'no_extension':
          return 'Roghnaigh cineál comhaid amháin ar a laghad.';
        case 'no_size':
          return 'Teastaíonn méid mionsamhla amháin ar a laghad.';
        case 'too_many_sizes':
          return 'Cúig mhéid mionsamhla ar a mhéad.';
        case 'size_out_of_range':
          return 'Ní mór do na méideanna a bheith ina slánuimhreacha ó 32 go 2000 px.';
        case 'bad_suffix':
          return 'Ní cheadaítear / \\ : san iarmhír, ná níos mó ná 20 carachtar.';
      }
    },
    importTitle: 'Iompórtáil seanchumraíocht',
    importIntro: (file) => `Catagóirí a aimsíodh in ${file}:`,
    importNone: 'Níl aon chatagóir inúsáidte sa chomhad.',
    importColTitle: 'Teideal',
    importColFolder: 'Fillteán',
    importColTypes: 'Cineálacha comhaid',
    importColSizes: 'Méideanna',
    importColNotes: 'Nótaí',
    importSkipped: 'Gan iompórtáil:',
    importAdd: 'Cuir na cinn roghnaithe leis',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Níor aimsíodh an fillteán (iompórtáladh mar sin féin).';
        case 'unsupported_extension':
          return `Ní thacaítear leis an gcineál comhaid ${note.detail ?? ''}.`;
        case 'duplicate':
          return 'Ann cheana.';
        case 'invalid_dims':
          return `Tá an mhéid ${note.detail ?? ''} lasmuigh de 32–2000 px.`;
        case 'invalid_dir':
          return 'Ní conair iomlán í conair an fhillteáin.';
        case 'no_extension':
          return 'Níl aon chineál comhaid ann a dtacaítear leis.';
        case 'too_many':
          return 'Baineadh an teorainn de 50 catagóir amach.';
      }
    },
  },
  folders: {
    label: 'Fillteáin ar an bhfreastalaí',
    roots: 'Leabharlann',
    listLabel: (path) => `Fillteáin in ${path}`,
    up: 'Suas fillteán amháin',
    open: 'Oscail',
    use: 'Úsáid an fillteán seo',
    close: 'Dún',
    loading: 'Á lódáil…',
    empty: 'Níl aon fhillteán anseo.',
    truncated: 'Ní thaispeántar ach an chéad 2,000 fillteán.',
  },
  jobs: {
    thumbsTitle: 'Cruthaigh mionsamhlacha',
    thumbsIntro:
      'Cruthaítear na clúdaigh atá ar iarraidh i ngach méid, ionas go scrollaíonn an ghreille gan mhoill. Is féidir leat an aip a úsáid i gcónaí, agus an fhuinneog seo a dhúnadh.',
    scope: 'Catagóirí',
    allCategories: 'Gach catagóir',
    start: 'Tosaigh',
    pause: 'Cuir ar sos',
    resume: 'Lean ar aghaidh',
    cancel: 'Cealaigh',
    close: 'Dún',
    again: 'Rith arís',
    counting: (found, existing) =>
      `Á gcomhaireamh… ${n(found)} ar iarraidh, ${n(existing)} ann cheana`,
    progressLabel: 'Dul chun cinn',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Cruthaithe',
    skipped: 'Gan íomhá',
    errors: 'Earráidí',
    elapsed: 'Am caite',
    remaining: 'Fágtha',
    current: 'Anois',
    paused: 'Ar sos',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Cruthaíodh # mhionsamhail.',
        two: 'Cruthaíodh # mhionsamhail.',
        few: 'Cruthaíodh # mhionsamhail.',
        many: 'Cruthaíodh # mionsamhail.',
        other: 'Cruthaíodh # mionsamhail.',
      }),
    cancelledMessage: (generated) => `Cealaithe – cruthaíodh ${n(generated)} go dtí seo.`,
    nothingToDo: 'Tá na clúdaigh go léir ann cheana.',
    errorListTitle: (count) => `Leabhair ar theip orthu (${n(count)})`,
    toolbar: (percent) => `Mionsamhlacha ${percent}%`,
    toolbarCounting: 'Mionsamhlacha: á gcomhaireamh…',
    menuItem: 'Cruthaigh mionsamhlacha…',
  },
  filing: {
    title: {
      imports: 'Iompórtáil greannáin nua',
      loose: 'Grúpáil greannáin scaoilte',
      empty: 'Scrios fillteáin fholmha',
      regroup: 'Athghrúpáil greannáin',
    },
    intro: {
      imports:
        'Féachtar ar na leabhair san fhillteán iompórtála agus moltar áit do gach ceann acu.',
      loose:
        'Lorgaítear leabhair atá taobh le fillteáin na leabharlainne, nó imleabhair a bhfuil a bhfillteán féin ag gach ceann acu (“Godzilla 01”, “Godzilla 02”), agus moltar fillteán.',
      empty: 'Lorgaítear fillteáin nach bhfuil aon chomhad iontu.',
      regroup:
        'Cuirtear fillteáin na sraitheanna in ord eile. Bogtar fillteáin iomlána, agus gach rud atá iontu; fanann a n-ainmneacha mar atá.',
    },
    nothingChanges: 'Ní athraítear aon rud go dtí go ndeir tú é.',
    importFolder: (dir) => `Fillteán iompórtála: ${dir}`,
    look: 'Féach',
    lookAgain: 'Féach arís',
    lookCancelled: 'Cealaithe – níor athraíodh aon rud.',
    keptPlan:
      'Rinneadh an plean seo sular lódáladh an leathanach. Féach arís chun leabhair níos nuaí a chur san áireamh.',
    step: {
      listing: 'Na leabhair á liostú…',
      reading: 'Na leabhair nua á léamh…',
      comparing: 'Á gcur i gcomparáid leis an leabharlann…',
      planning: 'Na fillteáin á roghnú…',
      folders: 'Fillteáin fholmha á lorg…',
      filing: 'Á mbogadh…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} as ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Dul chun cinn',
    paused: 'Ar sos',
    pause: 'Cuir ar sos',
    resume: 'Lean ar aghaidh',
    cancel: 'Cealaigh',
    close: 'Dún',
    nothing: {
      imports: 'Níl aon leabhar san fhillteán iompórtála.',
      loose: 'Tá na leabhair go léir i bhfillteáin na leabharlainne.',
      empty: 'Níl aon fhillteán folamh ann.',
      regroup: 'Tá na fillteáin sraithe go léir san ord seo cheana.',
    },
    layoutLabel: 'Fillteáin nua',
    layout: {
      auto: 'Mar atá sa leabharlann',
      letters2: 'a/ab/Sraith',
      letters1: 'a/Sraith',
      series: 'Sraith',
      flat: 'Gan fillteáin',
    },
    proposed: (shape) =>
      `Níl aon fhillteán sa leabharlann a léireodh ord. Moladh: ${shape} – is féidir leat ceann eile a roghnú thuas.`,
    order: (branches) => `Ord a aithníodh: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Cóipeanna nua de leabhair atá ann cheana',
    discard: { delete: 'Scrios go buan', move: 'Bog go fillteán na ndúblach' },
    why: {
      new: 'Nua',
      copy: 'Sa leabharlann cheana',
      better: 'Níos fearr ná an ceann sa leabharlann',
      askCopy: 'Sa leabharlann cheana, b’fhéidir',
      askBranch: 'Cá háit ar cheart iad a chur?',
      taken: 'Tá an t-ainm seo ar chomhad eile ansin',
      noSeries: 'Níl aon sraith san ainm',
      unreadable: 'Ní féidir iad a léamh',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Cuirtear iad in áit an tseanchinn, a bhogtar go fillteán na ndúblach.',
      askCopy: 'Ní tharlaíonn aon rud dóibh mura roghnaíonn tú rud éigin.',
      askBranch: 'Ní tharlaíonn aon rud dóibh mura roghnaíonn tú rud éigin.',
      taken: 'Fanann siad mar a bhfuil siad.',
      noSeries: 'Cuir i bhfillteán le hainm na sraithe iad agus féach arís.',
      unreadable: 'Fanann siad mar a bhfuil siad.',
    },
    needsDuplicates:
      'Ní féidir leabhar a ionadú ach ar fhreastalaí a bhfuil fillteán na ndúblach (CC_DUPLICATES_MOVE_DIR) aige.',
    allTo: 'Gach ceann díobh seo',
    pages,
    sameAs: (path) => `mar an gcéanna le ${path}`,
    maybeSameAs: (path) => `cosúil le ${path}`,
    whatWith: (name) => `Cad a tharlaíonn do ${name}`,
    stay: 'Fág mar a bhfuil sé',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (fillteán nua)' : ''}`,
    discardIt: { delete: 'Scrios é', move: 'Chuig na dúblaigh' },
    replaceIt: 'Ionadaigh an seancheann',
    showMore: (count) => `Taispeáin ${n(count)} eile`,
    more: (count) => `Tiocfaidh ${n(count)} eile an chéad uair eile a fhéachfaidh tú.`,
    unseen: (count) =>
      `Níl clúdach ${books(count)} sa leabharlann ar eolas: ní aithneofar cóip ach de réir a hainm. Cabhróidh “Cruthaigh mionsamhlacha” leis sin.`,
    mountPoints:
      'Bíonn cuma fholamh ar áit tiomántáin nach bhfuil feistithe faoi láthair freisin: seiceáil an liosta lena aghaidh sin.',
    folderCount: (count) =>
      `Folamh, agus na fillteáin fholmha iontu san áireamh: ${folders(count)}`,
    emptyToo: 'Scriostar fillteáin fholmha freisin.',
    intoSeries: 'Isteach i bhfillteán a sraithe',
    merges: 'Fillteáin den tsraith chéanna',
    mergesHint:
      'Téann a gcuid leabhar isteach in aon fhillteán amháin; fanann leabhar a bhfuil ainm a chomhaid ann cheana.',
    nearly: 'An tsraith chéanna, b’fhéidir',
    seriesHint:
      'Roghnaigh leabhair aon sraithe amháin agus clóscríobh a hainm: téann siad isteach ina fillteán – an ceann atá ann nó ceann nua.',
    seriesName: 'Ainm na sraithe',
    giveSeries: 'Sann',
    clearSeries: 'Cealaigh an sannadh',
    filterBooks: 'Scag na leabhair',
    lastBooks: (count, when) => `An rith deireanach: ${books(count)}, ${when}.`,
    undoingBooks: 'Téann na leabhair ar ais mar a raibh siad roimh an rith deireanach.',
    regroupHint: (command: string) =>
      `Ní chuirtear leabhair den tsraith chéanna le chéile anseo. Déanann “${command}” é sin.`,
    areaLabel: 'Cuid den leabharlann',
    wholeCategory: 'An chatagóir ar fad',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Ord nua',
    chooseShape: 'Roghnaigh',
    askShape:
      'Roghnaigh an t-ord nua: taispeánfar liosta na bhfillteán ansin, sula mbogtar aon rud.',
    lastRun: (count, area, shape, when) =>
      `An rith deireanach: ${folders(count)}${area ? ` as ${area}` : ''} go ${shape}, ${when}.`,
    undo: 'Cuir ar ais…',
    undoing: 'Téann na fillteáin ar ais mar a raibh siad roimh an rith deireanach.',
    notBack: 'Ná cuir ar ais',
    nothingBack: 'Ní féidir aon rud ón rith deireanach a chur ar ais.',
    filterFolders: 'Scag na fillteáin',
    allFolders: 'Gach ceann',
    moveFolder: (from, to) => `Bog ${from} go ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tá rud éigin ann cheana, mar sin fanann sé`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Níl aon fhillteán roghnaithe.'
        : `${folders(count)} (${books(bookCount)}) le bogadh`,
    regroupStays: 'Cad a fhanann mar atá',
    there: (count) => `Tá ${folders(count)} san áit cheart cheana`,
    loose: (count) => pick(count, { other: '# leabhar scaoilte' }),
    others: (count, bookCount) => `${folders(count)} eile ina bhfuil ${books(bookCount)}`,
    regrouped: (count) => `Bogadh ${folders(count)} sraithe.`,
    emptyGone: (count) => `Fillteáin fholmha scriosta: ${n(count)}.`,
    skippedFolders: (count) => `Fágtha mar a raibh: ${folders(count)}`,
    unknownFolder: 'Fillteán',
    folderBecause: {
      already_exists: 'Tá rud éigin leis an ainm seo ann cheana.',
      not_found: 'Níl an fillteán ann a thuilleadh.',
      plan_expired: 'Tá an fillteán athraithe ó d’fhéach tú.',
      other_drive:
        'Rachadh sé go tiomántán eile – bogtar fillteáin, ach ní chóipeáiltear riamh iad.',
      move_failed: 'Níorbh fhéidir an fillteán a bhogadh.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file ? `${books(file)} le comhdú${newFolders ? ` (nua: ${folders(newFolders)})` : ''}` : '',
        replace ? `${books(replace)} le hionadú` : '',
        stay ? `${books(stay)} ag fanacht` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: 'Scriosfar # chóip nua go buan ón bhfillteán iompórtála.',
        two: 'Scriosfar # chóip nua go buan ón bhfillteán iompórtála.',
        few: 'Scriosfar # chóip nua go buan ón bhfillteán iompórtála.',
        many: 'Scriosfar # gcóip nua go buan ón bhfillteán iompórtála.',
        other: 'Scriosfar # cóip nua go buan ón bhfillteán iompórtála.',
      }),
    moves: (count) =>
      pick(count, {
        one: 'Bogfar # chóip nua go fillteán na ndúblach.',
        two: 'Bogfar # chóip nua go fillteán na ndúblach.',
        few: 'Bogfar # chóip nua go fillteán na ndúblach.',
        many: 'Bogfar # gcóip nua go fillteán na ndúblach.',
        other: 'Bogfar # cóip nua go fillteán na ndúblach.',
      }),
    apply: {
      books: 'Cuir i gcrích',
      regroup: 'Bog na fillteáin',
      back: 'Bog ar ais iad',
      folders: (count) => `Scrios ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Comhdaíodh ${books(filed)}`,
        replaced ? `ionadaíodh ${n(replaced)}` : '',
        discarded ? `cuileáladh ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Scriosta: ${folders(count)}.`,
    foldersLeft: (count) =>
      `Gan a bheith folamh a thuilleadh, agus fágtha dá bharr: ${folders(count)}.`,
    stopped: 'Cealaithe – níor baineadh leis an gcuid eile.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Níorbh fhéidir # íomhá chlúdaigh a bhogadh in éineacht leo.',
        two: 'Níorbh fhéidir # íomhá chlúdaigh a bhogadh in éineacht leo.',
        few: 'Níorbh fhéidir # íomhá chlúdaigh a bhogadh in éineacht leo.',
        many: 'Níorbh fhéidir # n-íomhá chlúdaigh a bhogadh in éineacht leo.',
        other: 'Níorbh fhéidir # íomhá chlúdaigh a bhogadh in éineacht leo.',
      }),
    skipped: (count) => `Fágtha mar a raibh: ${books(count)}`,
    unknownBook: 'Leabhar',
    skippedBecause: {
      already_exists: 'Tá comhad leis an ainm seo ann cheana.',
      duplicate_changed: 'Tá an comhad athraithe ó d’fhéach tú, nó ní cóip é tar éis an tsaoil.',
      other_drive: 'Tá sé ar thiomántán eile – bogtar comhaid, ach ní chóipeáiltear riamh iad.',
    },
    toolbar: (percent) => (percent === null ? 'Á gcomhdú…' : `Comhdú ${percent}%`),
  },
  duplicates: {
    find: 'Aimsigh dúblaigh…',
    findTitle: 'Aimsigh dúblaigh',
    intro: (category) =>
      `Lorgaítear leabhair in “${category}” atá ann faoi dhó: an comhad céanna, an t-imleabhar céanna i scanadh, i gcomhad nó i bhformáid eile, nó an t-ainm céanna.`,
    noCategory: 'Oscail catagóir ina bhfuil leabhair ar dtús.',
    stages: 'Cad atá le lorg',
    stageIdentical: 'Comhaid chomhionanna (i gcónaí)',
    stageSimilar: 'Na leathanaigh tosaigh chéanna i gcomhad nó i bhformáid eile',
    stageScan:
      'An t-imleabhar céanna i scanadh eile – cuirtear gach leathanach de na leabhair is dóchúla i gcomparáid',
    stageName: 'An t-ainm céanna (Band 01 / Band 1) – moladh a dhearbhaíonn tú féin',
    markSimilar:
      'Marcáil cóipeanna leis na leathanaigh chéanna le baint láithreach (seachas sin, comhaid chomhionanna amháin – dearbhaíonn tú na cinn eile grúpa ar ghrúpa)',
    markScan:
      'Marcáil scanadh eile den imleabhar céanna freisin, nuair atá 90% de na leathanaigh ar a laghad ag teacht le chéile (faoin bhfillteán barrleibhéil céanna amháin, agus ní mharcáiltear riamh an ceann leis na leathanaigh níos mó; d’fhéadfadh leagan dubh is bán nó teanga eile a bheith ar aon dul leis)',
    scope: 'Cá gcuardófar',
    scopeAll: (count) => `An chatagóir ar fad (${books(count)})`,
    scopePart: (name, count) => `“${name}” amháin (${books(count)})`,
    threshold: 'Cé chomh cosúil is gá do na leathanaigh tosaigh a bheith',
    thresholds: { strict: 'An-chosúil', normal: 'Gnáth', loose: 'Go garbh' },
    rulesTitle: 'Cén chóip a fhanann',
    rulesHint:
      'Ó bharr go bun: is í an chéad riail a dhéanann idirdhealú idir na cóipeanna a shocraíonn.',
    rule: {
      complete: 'Gan aon leathanach ar iarraidh',
      noCopyName: 'Ainm gan “copy”',
      nameStyle: 'An stíl ainmnithe is fearr leat',
      format: 'An fhormáid is fearr leat',
      resolution: 'Na leathanaigh níos mó (ó 15%)',
      noExtras: 'Gan leathanaigh bhreise ag an tús ná ag an deireadh',
      pages: 'Níos mó leathanach',
      shortestPath: 'An chonair is giorra',
      largerFile: 'An comhad is mó',
      newest: 'An ceann is nuaí',
      oldest: 'An ceann is sine',
      hasComicInfo: 'Le ComicInfo',
      sameBytes: 'An chéad cheann de chomhaid chomhionanna',
      preferred: 'An ceann sa leabharlann',
    },
    nameStyle: 'Stíl ainmnithe',
    nameStyles: {
      underscores: 'Le fostríoca (Asterix_01)',
      spaces: 'Le spásanna (Asterix 01)',
    },
    ruleUp: (name) => `Bog “${name}” suas`,
    ruleDown: (name) => `Bog “${name}” síos`,
    formatOrder: 'Formáidí, an ceann is fearr leat ar dtús',
    formatUp: (name) => `Tabhair tús áite do ${name}`,
    start: 'Cuardaigh',
    again: 'Cuardaigh arís',
    pause: 'Cuir ar sos',
    resume: 'Lean ar aghaidh',
    cancel: 'Cealaigh',
    close: 'Dún',
    show: (count) => `Taispeáin ${groups(count)}`,
    phase: {
      listing: 'Na leabhair á liostú…',
      hashing: 'Comhaid á gcur i gcomparáid…',
      fingerprinting: 'Leathanaigh tosaigh á gcur i gcomparáid…',
      scanning: 'Gach leathanach de na leabhair is dóchúla á chur i gcomparáid…',
      grouping: 'Na torthaí á gcur in ord…',
    },
    starting: 'Á thosú…',
    progressLabel: 'Dul chun cinn',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Ar sos',
    none: 'Níor aimsíodh aon dúblach.',
    found: (g, b) => `Aimsíodh ${groups(g)} ina bhfuil ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${books(left.hashing)} gan seiceáil don ábhar céanna`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} gan oscailt`] : []),
        ...(left.scanning === undefined ? ['níor lorgaíodh leaganacha scanta eile'] : []),
        ...(left.scanning
          ? [`${books(left.scanning)} gan cur i gcomparáid leathanach ar leathanach`]
          : []),
      ];
      return `Cealaíodh an cuardach – níl an toradh iomlán${parts.length ? `: ${parts.join(', ')}` : ''}. Má chuardaíonn tú arís, leanfar ar aghaidh ón áit sin.`;
    },
    duration: (time) => `Fad ${time}`,
    times: (no, of, time, left) =>
      `Céim ${n(no)} as ${n(of)} · Fad ${time}${left === null ? '' : ` · ${left} fágtha sa chéim seo`}`,
    about: (minutes) => {
      if (minutes < 1) return 'níos lú ná nóiméad';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `thart ar ${m} nóim`
        : m === 0
          ? `thart ar ${h} u`
          : `thart ar ${h} u ${m} nóim`;
    },
    truncatedNote: 'Níos mó ná 200,000 leabhar – níor féachadh ar an gcuid eile.',
    notComparable: (count) =>
      `Níorbh fhéidir ${books(count)} a chur i gcomparáid de réir na leathanach (leathanach teidil aondathach).`,
    scanNotComparable: (count) =>
      `Níorbh fhéidir ${books(count)} a chur i gcomparáid leathanach ar leathanach (níos lú ná 5 leathanach, rómhór nó damáistithe).`,
    failedBooks: (count) => `Níorbh fhéidir ${books(count)} a léamh.`,
    cachePartly:
      'Níorbh fhéidir gach rud a léadh sa chuardach a stóráil – léifear roinnt leabhar arís an chéad uair eile.',
    cacheNone:
      'Níorbh fhéidir an méid a léadh sa chuardach a shábháil – tosófar ón tús an chéad uair eile.',
    toolbarDone: (g) => `Dúblaigh: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Dúblaigh…' : `Dúblaigh ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Dúblaigh · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} le baint as ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} le socrú agat féin`,
    groupPlan: (remove, open) =>
      `1 ag fanacht, ${n(remove)} le baint${open ? `, ${n(open)} le socrú agat féin` : ''}`,
    undecided: (count) => `${n(count)} gan socrú`,
    groupsLabel: 'Grúpaí',
    copiesLabel: (pos, count, kind) => `Grúpa ${n(pos)} as ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'socraithe',
    groupUndecided: 'gan socrú',
    groupNothing: 'gan aon rud le baint',
    groupShown: 'mar eolas',
    onlyShown: (count) => `${n(count)} mar eolas`,
    kind: {
      identical: 'comhionann',
      scan: 'an t-imleabhar céanna',
      similar: 'na leathanaigh tosaigh chéanna',
      contained: 'ceann sa cheann eile',
      partial: 'mar an gcéanna i bpáirt',
      name: 'an t-ainm céanna',
    },
    state: {
      keep: 'Fanfaidh',
      remove: 'Le baint',
      suggested: 'Cóip? – fút féin atá sé',
      same: 'An comhad céanna (ainm eile)',
      open: 'Gan socrú',
      shown: 'Ní cóip é – mar eolas amháin',
    },
    reason: (rule) => `fáth: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'roghnaithe agat féin',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `${container} atá istigh ann`,
    pages,
    perPage: (size) => `${bytes(size)} an leathanach`,
    brokenPages: (count) => `ní féidir ${pages(count)} a léamh`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (airmheán)`,
    cover: (share, name) =>
      `tá ${n(Math.round(share * 100))}% dá leathanaigh ${name === null ? 'sa chóip a choinnítear' : `in “${name}”`}`,
    containedIn: (name) => `laistigh de “${name}”`,
    contains: (name) => `tá “${name}” ann`,
    samePages: 'gach leathanach mar an gcéanna',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} anseo amháin, ${AT[at]}`
        : mine === 0
          ? `${pages(theirs)} ar iarraidh anseo, ${AT[at]}`
          : mine === theirs
            ? `${pages(mine)} éagsúil ${AT[at]}`
            : `${pages(mine)} anseo, ${n(theirs)} ansin, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'agus # difríocht eile',
        two: 'agus # dhifríocht eile',
        few: 'agus # dhifríocht eile',
        many: 'agus # ndifríocht eile',
        other: 'agus # difríocht eile',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'an tagairt' : `difríocht ${d} as 64`),
    links: (count) =>
      pick(count, {
        one: '# ainm ar an gcomhad seo',
        two: '# ainm ar an gcomhad seo',
        few: '# ainm ar an gcomhad seo',
        many: '# n-ainm ar an gcomhad seo',
        other: '# ainm ar an gcomhad seo',
      }),
    keepThis: 'Coinnigh an ceann seo',
    mark: 'Bain',
    unmark: 'Ná bain',
    read: 'Léigh',
    applyRules: 'Cuir na rialacha i bhfeidhm',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Glan suas…'
        : `Glan suas ${copies(count)} as ${groups(from)} (${bytes(size)})…`,
    more: 'Tuilleadh…',
    less: 'Níos lú',
    advanced: 'Ardroghanna: cad atá le lorg agus cén chóip a fhanann',
    script: 'Easpórtáil script…',
    rules: 'Rialacha…',
    help: 'Coinníonn Enter cóip, marcálann an spásbharra ceann, agus glanann Delete suas na cóipeanna marcáilte.',
    webNote:
      'Coinníonn Enter cóip agus marcálann an spásbharra ceann. Níl fillteán na ndúblach ag an bhfreastalaí seo: easpórtáil script agus rith tú féin í, nó ainmnigh fillteán (treoir an fhreastalaí, “Cleaning up duplicates”).',
    empty: 'Níl aon dúblach fágtha.',
    dedupeTitle: { trash: 'Glan suas dúblaigh', move: 'Bog go fillteán na ndúblach' },
    wayLegend: 'Cá háit',
    wayTrash: 'Go dtí an bruscar',
    wayMove: 'Go fillteán na ndúblach',
    wayFolder: (path) => `Fillteán: ${path}`,
    wayNoFolder: 'Níl aon fhillteán roghnaithe fós.',
    wayFolderHint:
      'Fillteán folamh ar an tiomántán céanna. Coinnítear an chonair faoin gcatagóir, ní scantar an fillteán, agus is tusa a fholmhaíonn é.',
    chooseFolder: 'Roghnaigh fillteán…',
    onlyCertain: (count) =>
      `Níl ${books(count)} san áireamh: ní bhogann an freastalaí ach cóipeanna leis na bearta céanna nó leis na leathanaigh chéanna tríd síos.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Níorbh fhéidir # íomhá chlúdaigh in aice leo a bhogadh in éineacht leo.',
        two: 'Níorbh fhéidir # íomhá chlúdaigh in aice leo a bhogadh in éineacht leo.',
        few: 'Níorbh fhéidir # íomhá chlúdaigh in aice leo a bhogadh in éineacht leo.',
        many: 'Níorbh fhéidir # n-íomhá chlúdaigh in aice leo a bhogadh in éineacht leo.',
        other: 'Níorbh fhéidir # íomhá chlúdaigh in aice leo a bhogadh in éineacht leo.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `Rachaidh ${books(count)} as ${groups(g)} ${TO[way]} (${bytes(size)}), mar aon leis na híomhánna clúdaigh in aice leo. Seiceáiltear gach ceann arís díreach roimhe sin – fanann comhad a athraíodh ó rinneadh an cuardach.`,
    dedupeKeep: 'fanfaidh',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) => `Fágtar ${groups(count)} gan chinneadh mar atá.`,
    dedupePartial:
      'Cealaíodh an cuardach: d’fhéadfadh cóip níos fearr a bheith i measc na leabhar nár féachadh orthu.',
    dedupeConfirm: (count, way) => `Bog ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Níor bogadh aon rud ${TO[way]}.`
        : `Bogadh ${books(count)} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Cealaithe – fanann an chuid eile mar a bhfuil sí.',
    dedupeSkipped: (count) => `Fágadh ${books(count)} mar a raibh:`,
    scriptTitle: 'Easpórtáil script ghlantacháin',
    scriptIntro: (count, size) =>
      `Script bhlaoisce do ${copies(count)} (${bytes(size)}) a léann agus a ritheann tú féin, san áit a bhfuil an leabharlann – ní ritheann Comic Commander riamh í. Seiceálann gach céim na comhaid arís.`,
    scriptAction: 'Cad a dhéanann an script',
    scriptMove: 'Bog na cóipeanna go fillteán',
    scriptDelete: 'Scrios na cóipeanna go buan',
    scriptTarget: 'Fillteán do na cóipeanna',
    scriptTargetHint:
      'Folamh, nó úsáidte chuige seo cheana, faoin ainm atá air san áit a ritheann an script.',
    scriptReplace: 'Ionadaigh tús na gconairí',
    scriptReplaceHint:
      'Nuair atá ainm eile ar an leabharlann san áit a ritheann an script – i gcoimeádán /comics, ar an óstach /mnt/user/Comics.',
    scriptFrom: 'An tús anseo',
    scriptTo: 'An tús ansin',
    scriptPreview: 'Na chéad chéimeanna',
    scriptPreviewing: 'An réamhamharc á chruthú…',
    scriptMaking: 'An script á cruthú…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: 'Tosaíonn # chonair ar bhealach eile agus fanann sí mar atá.',
        two: 'Tosaíonn # chonair ar bhealach eile agus fanann siad mar atá.',
        few: 'Tosaíonn # chonair ar bhealach eile agus fanann siad mar atá.',
        many: 'Tosaíonn # gconair ar bhealach eile agus fanann siad mar atá.',
        other: 'Tosaíonn # conair ar bhealach eile agus fanann siad mar atá.',
      }),
    scriptLeftOut: (count) =>
      `Fágadh ${copies(count)} ar lár: ní féidir ainmneacha le carachtair rialúcháin a chur i script.`,
    scriptSave: 'Sábháil…',
    scriptDownload: 'Íoslódáil',
    scriptStore: 'Stóráil ar an bhfreastalaí',
    scriptCopy: 'Cóipeáil',
    scriptSaved: (name) => `Sábháilte: ${name}. Rith í le: sh <comhad>`,
    scriptStored: (path) =>
      `Stóráilte: ${path} – sin an chonair sa choimeádán; ar an óstach, féach san fhillteán atá mapáilte go /config. Rith í ansin le: sh <comhad>`,
    scriptCopied: 'Cóipeáilte.',
    scriptNotCopied: 'Níor éirigh leis an gcóipeáil – úsáid an comhad.',
  },
};

export default texts;
