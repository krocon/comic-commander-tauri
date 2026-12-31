import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('is');
/** Nominative and accusative: „5 bækur“. */
const books = (count: number) => pick(count, { one: '# bók', other: '# bækur' });
/** „með 5 bókum“. */
const booksDat = (count: number) => pick(count, { one: '# bók', other: '# bókum' });
const folders = (count: number) => pick(count, { one: '# mappa', other: '# möppur' });
const foldersAcc = (count: number) => pick(count, { one: '# möppu', other: '# möppur' });
const foldersDat = (count: number) => pick(count, { one: '# möppu', other: '# möppum' });
const groups = (count: number) => pick(count, { one: '# hópur', other: '# hópar' });
const groupsAcc = (count: number) => pick(count, { one: '# hóp', other: '# hópa' });
const groupsDat = (count: number) => pick(count, { one: '# hópi', other: '# hópum' });
const copies = (count: number) => pick(count, { one: '# eintak', other: '# eintök' });
const pages = (count: number) => pick(count, { one: '# síða', other: '# síður' });
const pagesAcc = (count: number) => pick(count, { one: '# síðu', other: '# síður' });

const TO = { trash: 'í ruslið', move: 'í tvítakamöppuna' };
const AT = { start: 'fremst', middle: 'í miðjunni', end: 'aftast' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Sýna í Finder';
    case 'explorer':
      return 'Sýna í Explorer';
    default:
      return 'Sýna í skráastjóra';
  }
}

function ago(ms: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'rétt í þessu';
  if (minutes < 60) return `fyrir ${minutes} mín.`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `fyrir ${hours} klst.` : dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Flokkur ${i + 1}`]),
    ),
    'app.palette': 'Skipanalisti…',
    'app.manageCategories': 'Sýsla með flokka…',
    'app.importConfig': 'Flytja inn gamla uppsetningu…',
    'app.generateThumbs': 'Búa til smámyndir…',
    'app.findDuplicates': 'Finna tvítök…',
    'app.showDuplicates': 'Sýna tvítök',
    'app.importBooks': 'Flytja inn nýjar myndasögur…',
    'app.groupBooks': 'Raða lausum myndasögum í möppur…',
    'app.regroupBooks': 'Endurraða myndasögum…',
    'app.removeEmptyFolders': 'Fjarlægja tómar möppur…',
    'app.settings': 'Stillingar…',
    'app.defaultApp': 'Gera að sjálfgefnu forriti fyrir myndasögur…',
    'app.about': 'Um Comic Commander',
    'app.quit': 'Hætta',
    'app.rescan': 'Lesa flokkinn aftur inn',
    'app.focusMenu': 'Valmyndastika',
    'view.focusFilter': 'Sía',
    'view.mode.flat': 'Yfirlit: allar bækur',
    'view.mode.series': 'Yfirlit: seríur',
    'view.mode.folders': 'Yfirlit: möppur',
    'view.look.grid': 'Útlit: tafla',
    'view.look.shelf': 'Útlit: hilla',
    'view.look.toggle': 'Skipta milli töflu og hillu',
    'view.sizeUp': 'Stærri kápur',
    'view.sizeDown': 'Minni kápur',
    'view.sort.path': 'Röð: mappa og heiti',
    'view.sort.name': 'Röð: skráarheiti',
    'view.sort.series': 'Röð: sería og númer',
    'view.sort.date': 'Röð: nýjast fyrst',
    'view.sort.size': 'Röð: stærst fyrst',
    'view.toTop': 'Efst',
    'view.toBottom': 'Neðst',
    'grid.left': 'Bendill til vinstri',
    'grid.right': 'Bendill til hægri',
    'grid.up': 'Bendill upp',
    'grid.down': 'Bendill niður',
    'grid.pageUp': 'Síða upp',
    'grid.pageDown': 'Síða niður',
    'grid.home': 'Fyrsta bókin',
    'grid.end': 'Síðasta bókin',
    'grid.read': 'Lesa',
    'grid.menu': 'Aðgerðir fyrir bókina…',
    'grid.escape': 'Hreinsa síu',
    'grid.levelUp': 'Upp um eitt þrep',
    'book.openExternal': 'Opna með sjálfgefnu forriti',
    'book.download': 'Sækja',
    'book.reveal': reveal(),
    'book.filterSeries': 'Sía eftir seríunni',
    'book.openFolder': 'Opna möppuna',
    'book.copyPath': 'Afrita slóð',
    'reader.next': 'Næsta síða',
    'reader.prev': 'Fyrri síða',
    'reader.right': 'Síða til hægri',
    'reader.left': 'Síða til vinstri',
    'reader.first': 'Fyrsta síðan',
    'reader.last': 'Síðasta síðan',
    'reader.rightEnd': 'Síðasta síðan til hægri',
    'reader.leftEnd': 'Síðasta síðan til vinstri',
    'reader.toggleMode': 'Ein síða / samfellt',
    'reader.zoom.width': 'Laga að breidd',
    'reader.zoom.height': 'Laga að hæð',
    'reader.zoom.page': 'Laga að síðu',
    'reader.zoom.full': 'Full stærð',
    'reader.zoom.next': 'Næsta aðdráttarstilling',
    'reader.zoom.prev': 'Fyrri aðdráttarstilling',
    'reader.zoomIn': 'Auka aðdrátt',
    'reader.zoomOut': 'Minnka aðdrátt',
    'reader.toggleZoomSlider': 'Sýna aðdráttarsleða',
    'reader.rotateLeft': 'Snúa til vinstri',
    'reader.rotateRight': 'Snúa til hægri',
    'reader.toggleToolbar': 'Sýna tækjastiku alltaf',
    'reader.toggleRtl': 'Frá hægri til vinstri (manga)',
    'reader.fullscreen': 'Allur skjárinn',
    'reader.nextBook': 'Næsta bók',
    'reader.prevBook': 'Fyrri bók',
    'reader.close': 'Aftur í kápurnar',
  },
  errors: {
    not_found: 'Mappan er ekki til.',
    permission_denied: 'Aðgangi hafnað.',
    not_a_directory: 'Þetta er ekki mappa.',
    invalid_path: 'Sláðu inn fulla slóð (eða slóð sem byrjar á ~).',
    no_home_directory: 'Ekki tókst að finna heimamöppuna þína.',
    io: 'Ekki tókst að lesa möppuna.',
    invalid_categories: 'Ekki tókst að vista flokkana – farðu yfir það sem þú slóst inn.',
    invalid_legacy_config: 'Þessi skrá er ekki uppsetning úr gamla Comic Commander.',
    unknown_category: 'Þessi flokkur er ekki lengur til.',
    archive_error: 'Bókin er skemmd eða á sniði sem ekki er hægt að lesa.',
    archive_too_large: 'Bókin er of stór til að hægt sé að lesa hana á öruggan hátt.',
    archive_encrypted: 'Bókin er dulkóðuð.',
    unsupported_format: 'Enn er ekki stuðningur við þetta bókasnið.',
    unsupported_image: 'Ekki er hægt að lesa myndina.',
    no_image: 'Engin mynd er í bókinni.',
    timeout: 'Það tók of langan tíma að lesa bókina.',
    busy: 'Of mikið er í gangi núna – reyndu aftur.',
    unknown_book: 'Bókin er ekki lengur á listanum – lestu flokkinn aftur inn.',
    program_not_found: 'Ekki tókst að ræsa skráastjórann.',
    job_running: 'Þetta verk er þegar í gangi.',
    invalid_menu: 'Ekki tókst að búa til valmyndina.',
    outside_library: 'Mappan verður að vera í safni þjónsins.',
    invalid_settings: 'Í þessari skrá eru ekki útfluttar stillingar úr Comic Commander.',
    duplicate_changed:
      'Skráin hefur breyst síðan leitað var eða er ekki nákvæmt afrit þegar til kom – hún var látin vera þar sem hún er.',
    trash_failed: 'Ekki tókst að færa skrána í ruslið.',
    already_exists: 'Í tvítakamöppunni er þegar skrá með þessu heiti.',
    other_drive: 'Tvítakamappan er á öðru drifi – skrár eru aðeins færðar, aldrei afritaðar.',
    read_only: 'Safnið er skrifvarið: ekki er hægt að færa neitt.',
    move_failed: 'Ekki tókst að færa skrána.',
    invalid_move_dir:
      'Þessi mappa getur ekki tekið við tvítökum. Veldu tóma möppu (eða þá sem var notuð áður) sem er ekki flokkur og inniheldur engan flokk.',
    invalid_import_dir:
      'Ekki er hægt að nota innflutningsmöppu þjónsins: hún þarf að vera til og skrifanleg og má ekki innihalda flokk.',
    plan_expired: 'Þessi áætlun gildir ekki lengur – athugaðu aftur.',
    old_set_aside:
      'Gamla bókin er í tvítakamöppunni: sú nýja komst ekki á staðinn og ekki tókst að færa þá gömlu til baka.',
    moved_partly:
      'Aðeins tókst að færa hluta möppunnar: afgangurinn er enn á gamla staðnum. Skoðaðu báða staðina.',
    exports_full: 'Mappan fyrir skriftur á þjóninum er full – fjarlægðu gamlar skriftur þaðan.',
    export_too_large: 'Skriftan yrði of stór. Taktu fyrst til í hluta eintakanna.',
    invalid_export: 'Sláðu inn fullar slóðir, til dæmis /mnt/user/Comics.',
    backend_unavailable: 'Bakendinn svarar ekki.',
    unknown: 'Eitthvað fór úrskeiðis.',
  },
  settings: {
    title: 'Stillingar',
    search: 'Leita í stillingum',
    searchPlaceholder: 'Leita…',
    sectionsLabel: 'Hlutar',
    sections: {
      general: 'Almennt',
      grid: 'Kápur',
      reader: 'Lesari',
      thumbs: 'Smámyndir',
      storage: 'Skyndiminni',
      file: 'Út- og innflutningur',
    },
    results: (count) => pick(count, { one: '# stilling fannst', other: '# stillingar fundust' }),
    noResults: 'Engin stilling passar.',
    labels: {
      'general.language': 'Tungumál',
      'appearance.theme': 'Litaþema',
      'grid.titles': 'Sýna skráarheiti undir hverri kápu',
      'grid.look': 'Útlit nýs flokks',
      'grid.size': 'Kápustærð í nýjum flokki',
      'reader.mode': 'Síður',
      'reader.zoom': 'Aðdráttur',
      'reader.rtl': 'Lesa frá hægri til vinstri (manga)',
      'reader.preload': 'Síður sóttar fyrirfram',
      'reader.zoomSlider': 'Sýna aðdráttarsleða',
      'reader.toolbarPinned': 'Sýna tækjastiku alltaf',
      'thumbs.auto': 'Búa til kápur sem vantar eftir hvern innlestur',
      'thumbs.threads': 'Þræðir við gerð smámynda',
      'covers.readSidecars': 'Nota smámyndir sem eru við hlið bókanna',
      'covers.writeSidecars': 'Vista nýjar kápur við hlið bókanna',
      'covers.cacheLimitMb': 'Skyndiminni fyrir kápur, að hámarki (MB)',
      'reader.cacheLimitMb': 'Afþjappaðar síður, að hámarki (MB)',
    },
    hints: {
      'general.language': 'Breytist strax, án endurræsingar.',
      'appearance.theme':
        'Dökkt er þemað úr gamla Comic Commander; Pappír og Blek eru gerð fyrir myndasögur.',
      'grid.titles': '',
      'grid.look': 'Flokkur sem þú hefur opnað áður heldur sínu útliti.',
      'grid.size': 'Flokkur sem þú hefur opnað áður heldur sinni stærð.',
      'reader.mode': 'Ein síða í einu eða allar síðurnar hver undir annarri.',
      'reader.zoom': 'Að hverju lesarinn lagar síðuna. Hann man það sem þú velur þar.',
      'reader.rtl':
        'Bækur þar sem þetta kemur fram í ComicInfo eru hvort sem er lesnar frá hægri til vinstri.',
      'reader.preload': 'Með fleiri síðum er fljótlegra að fletta en meira minni er notað.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Keyrir hljóðlega í bakgrunni; þegar slökkt er á þessu sparast rafhlaðan og NAS í dvala fær að sofa.',
      'thumbs.threads':
        '0 velur fjölda sem hentar þessari tölvu (að hámarki 4). Með fleiri þráðum eru jafnmargar kápur búnar til í einu; það krefst meira minnis og getur verið hægara á stökum hörðum diski.',
      'covers.readSidecars':
        'Skrár á borð við „Band.jpg“ eða „Band_xl.jpg“ sem gamli Comic Commander skildi þar eftir.',
      'covers.writeSidecars':
        'Sjálfgefið er slökkt á þessu: Comic Commander skrifar ekkert í myndasögumöppurnar þínar. Þegar kveikt er á þessu er hver ný kápa líka vistuð við hlið bókarinnar („Band.cbz.jpg“) – skrám sem eru þar fyrir er aldrei skipt út.',
      'covers.cacheLimitMb': 'Elstu kápurnar fara fyrst þegar skyndiminnið er fullt.',
      'reader.cacheLimitMb':
        'Síður úr 7z-bókum og samfelldum (solid) RAR-bókum eru afþjappaðar einu sinni fyrir lestur.',
    },
    options: {
      'general.language': { system: 'Eins og kerfið' },
      'appearance.theme': {
        dark: 'Dökkt',
        light: 'Ljóst',
        system: 'Eins og kerfið',
        paper: 'Pappír',
        ink: 'Blek',
      },
      'grid.look': { grid: 'Tafla', shelf: 'Hilla' },
      'grid.size': {
        category: 'Sjálfgefin stærð flokksins',
        smallest: 'Sú minnsta',
        largest: 'Sú stærsta',
      },
      'reader.mode': { single: 'Ein síða', continuous: 'Samfellt' },
      'reader.zoom': {
        width: 'Laga að breidd',
        height: 'Laga að hæð',
        page: 'Laga að síðu',
        full: 'Full stærð',
        custom: 'Sérsniðinn aðdráttur',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'breytt',
    resetSection: 'Endurstilla þennan hluta',
    resetAll: 'Endurstilla allar stillingar',
    resetAllQuestion: 'Viltu færa allar stillingar aftur í sjálfgefin gildi?',
    reset: 'Endurstilla',
    cancel: 'Hætta við',
    close: 'Loka',
    usageTitle: 'Í notkun',
    usageLoading: 'Mæli…',
    coverUsage: (files, size) =>
      `Kápur: ${pick(files, { one: '# skrá', other: '# skrár' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Afþjappaðar síður: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Hreinsa skyndiminni fyrir kápur',
    clearPages: 'Eyða afþjöppuðum síðum',
    cleared: 'Skyndiminnið var hreinsað.',
    clearFailed: 'Ekki tókst að hreinsa skyndiminnið.',
    clearWhileJob: 'Ekki núna – verið er að búa til smámyndir.',
    defaultAppTitle: 'Sjálfgefið forrit fyrir myndasögur',
    defaultAppIntroDirect:
      'Opna myndasöguskrár (.cbz, .cbr, .cb7, .cbt) beint í Comic Commander þegar tvísmellt er á þær.',
    defaultAppIntroWindows:
      'Skrá Comic Commander fyrir myndasöguskrár (.cbz, .cbr, .cb7, .cbt). Ef Windows tengir snið nú þegar við annað forrit opnast stillingar Windows svo að þú getir staðfest valið.',
    defaultAppUnavailable:
      'Aðeins er hægt að velja sjálfgefið forrit þegar forritið er uppsett (ekki í staðbundinni þróunarútgáfu).',
    defaultAppFormatsLabel: 'Myndasögusnið',
    defaultAppLoading: 'Athuga núverandi sjálfgefið forrit…',
    defaultAppLoadFailed: 'Ekki tókst að athuga núverandi sjálfgefið forrit.',
    defaultAppIsDefault: 'Sjálfgefið forrit',
    defaultAppOther: (app) => `Núna: ${app}`,
    defaultAppNotDefault: 'Ekki valið',
    defaultAppUnknown: 'Óþekkt',
    defaultAppAllSet: 'Comic Commander er sjálfgefið forrit fyrir öll myndasögusnið.',
    defaultAppApplyAll: 'Nota fyrir öll myndasögusnið',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Nota fyrir # valið snið', other: 'Nota fyrir # valin snið' }),
    defaultAppOpenSettings: 'Velja í stillingum Windows…',
    defaultAppSelectAll: 'Velja öll',
    defaultAppRefresh: 'Athuga aftur',
    defaultAppApplied: 'Comic Commander er nú sjálfgefið forrit fyrir valin myndasögusnið.',
    defaultAppOpenedSettings:
      'Skráð. Staðfestu myndasögusniðin í stillingum Windows – staðan uppfærist þegar þú kemur til baka.',
    defaultAppCancelled: 'Hætt við – sjálfgefnu forriti var ekki breytt.',
    defaultAppPartial: (failed) => `Ekki tókst að breyta sumum sniðum (${failed}).`,
    defaultAppFailed: (reason) => `Ekki tókst að velja sjálfgefið forrit: ${reason}`,
    fileIntro:
      'Allar stillingar í einni skrá – til að geyma þær eða flytja þær í aðra tölvu. Flokkar og lesstaða fylgja ekki með.',
    fileIntroWeb:
      'Allar stillingar í einni skrá. Í vafra tilheyra tungumál, litir og lesarinn þessu tæki; mörk skyndiminnisins tilheyra þjóninum.',
    export: 'Flytja út…',
    import: 'Flytja inn…',
    exported: (name) => `Vistað sem ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# stilling var flutt inn.',
        other: '# stillingar voru fluttar inn.',
      }),
    importReplaces: 'Innfluttar stillingar koma í stað þeirra sem nú gilda.',
    chooseFile: 'Stillingaskrá',
    warning: {
      broken: (file) =>
        `Stillingaskráin var skemmd og hefur verið lögð til hliðar${file ? ` (${file})` : ''}. Sjálfgefin gildi eru notuð.`,
      unreadable: 'Ekki tókst að lesa stillingarnar. Breytingar eru ekki vistaðar.',
      newer_version: 'Stillingarnar koma úr nýrri útgáfu en þessari. Breytingar eru ekki vistaðar.',
      invalid_value: (key) => `Ógildu gildi var sleppt (${key}).`,
      unknown_dropped: 'Óþekktri stillingu var sleppt.',
      not_imported:
        '„Vista nýjar kápur við hlið bókanna“ er aldrei tekið úr skrá – kveiktu á því hér ef þú vilt nota það.',
      other: 'Vandamál kom upp með stillingarnar.',
    },
    saveFailed: (reason) => `Ekki tókst að vista stillingarnar: ${reason}`,
    dismiss: 'Í lagi',
  },
  category: {
    menuLabel: 'Flokkur',
    noCategory: 'Enginn flokkur',
    manage: 'Sýsla með flokka…',
    importOld: 'Flytja inn gamla uppsetningu…',
    rescan: 'Lesa aftur inn',
    cancel: 'Hætta við',
    listLabel: 'Myndasögur',
    books,
    updated: (ms, now) => `uppfært ${ago(ms, now)}`,
    refreshing: 'uppfæri…',
    stopInfo: 'Stöðva lestur á ComicInfo (heldur áfram við næsta innlestur)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Les seríu, númer og höfunda úr bókunum (ComicInfo.xml) – ' +
      (left === null ? 'ekki er enn vitað hve mikið er eftir' : `${left} eftir`),
    scanning: (count, dirs) => `Les inn… ${books(count)} í ${foldersDat(dirs)}`,
    cancelled: (count) =>
      `Hætt við innlestur – ${pick(count, { one: '# bók fundin', other: '# bækur fundnar' })} hingað til`,
    unreachable: (ms) => `Ekki næst í möppuna – sýnd er staðan frá ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, { one: '# tengdri möppu sleppt', other: '# tengdum möppum sleppt' }),
    unreadableDirs: (count) =>
      pick(count, { one: '# mappa ólæsileg', other: '# möppur ólæsilegar' }),
    truncated: 'Of margar bækur – listinn endar við 500.000.',
    noBooks: (exts) => `Engar bækur af gerðinni ${exts.join(' ')} í þessari möppu.`,
    firstStartTitle: 'Enginn flokkur enn',
    firstStartText:
      'Flokkur er mappa með myndasögum; hún er lesin inn með öllum undirmöppum. Þú getur bætt við fleiri en einum.',
    createCategory: 'Búa til flokk…',
    useComics: (dir) => `Nota ${dir}`,
    editCategory: 'Breyta flokki…',
    configBroken: 'Flokkaskráin var skemmd og hefur verið lögð til hliðar.',
    serverRestarted: 'Þjónninn var endurræstur – kápurnar og síðurnar sem hér sjást eru úreltar.',
    reload: 'Endurhlaða',
    settingsProblem: 'Vandamál er með stillingarnar.',
    openSettings: 'Opna stillingar…',
  },
  grid: {
    gridLabel: 'Myndasögur',
    filter: 'Sía',
    filterPlaceholder: 'Sía  (+verður  -ekki  "orð í röð")',
    filterHint:
      'Orð: að minnsta kosti eitt þeirra. +orð verður að koma fyrir, -orð má ekki koma fyrir. "orð í röð" (eða \'…\'): nákvæmlega hvert á eftir öðru.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Hreinsa síu',
    thumbSize: 'Kápustærð',
    sort: 'Röð',
    sortModes: {
      path: 'Mappa og heiti',
      name: 'Skráarheiti',
      series: 'Sería og númer',
      date: 'Nýjast fyrst',
      size: 'Stærst fyrst',
    },
    views: { flat: 'Allar bækur', series: 'Seríur', folders: 'Möppur' },
    viewLabel: 'Yfirlit',
    looks: { grid: 'Tafla', shelf: 'Hilla' },
    lookLabel: 'Útlit',
    topOf: { flat: '', series: 'Allar seríur', folders: 'Allar möppur' },
    levelNav: 'Þrep',
    groupLabel: (kind, name, count, total, read) => {
      const series = kind === 'series';
      const all = series ? pick(total, { one: '# bindi', other: '# bindi' }) : books(total);
      const allDat = series ? pick(total, { one: '# bindi', other: '# bindum' }) : booksDat(total);
      const done = series
        ? pick(read, { one: '# lesið', other: '# lesin' })
        : pick(read, { one: '# lesin', other: '# lesnar' });
      return `${series ? 'Sería' : 'Mappa'} ${name}, ${
        count === total ? all : `${n(count)} af ${allDat}`
      }${read ? `, ${done}` : ''}`;
    },
    groupMenu: (name) => `Aðgerðir fyrir ${name}`,
    openGroup: 'Opna',
    readGroup: 'Lesa fyrstu ólesnu',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'heiti', folder: 'mappa' },
    toTop: 'Efst',
    toBottom: 'Neðst',
    noMatch: 'Engin bók passar við síuna.',
    focused: (name, pos, count) => `${name}, ${n(pos)} af ${n(count)}`,
    bookMenu: (name) => `Aðgerðir fyrir ${name}`,
    read: 'Lesa',
    openExternal: 'Opna með sjálfgefnu forriti',
    download: 'Sækja',
    reveal: reveal(),
    filterSeries: 'Sía eftir seríunni',
    openFolder: 'Opna möppuna',
    copyPath: 'Afrita slóð',
    copied: 'Slóðin var afrituð.',
    notCopied: 'Ekki tókst að afrita slóðina – vafrar leyfa það aðeins yfir HTTPS.',
  },
  reader: {
    back: 'Aftur í kápurnar',
    backKey: 'Esc',
    page: (page, count) => `Síða ${page} af ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Fara á síðu',
    loading: 'Opna bókina…',
    unpacking: 'Afþjappa…',
    modeSingle: 'Ein síða (S)',
    modeContinuous: 'Samfellt (S)',
    zoom: 'Aðdráttur',
    zoomMode: 'Aðdráttarstilling',
    fitWidth: 'Laga að breidd',
    fitHeight: 'Laga að hæð',
    fitPage: 'Laga að síðu',
    fullSize: 'Full stærð',
    fullSizeIcon: '1:1',
    custom: 'Sérsniðinn aðdráttur',
    zoomSlider: 'Sýna aðdráttarsleða',
    percent: (p) => `${p}%`,
    rotateLeft: 'Snúa til vinstri',
    rotateRight: 'Snúa til hægri',
    toolbarPinned: 'Sýna tækjastiku alltaf',
    zoomIs: (label) => `Aðdráttur: ${label}`,
    rotated: (deg) => `Snúið um ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Frá hægri til vinstri (M)',
    mangaFromInfo: 'Frá hægri til vinstri – samkvæmt bókinni (ComicInfo) (M)',
    fullscreen: 'Allur skjárinn (F11)',
    nextBook: 'Næsta bók (])',
    prevBook: 'Fyrri bók ([)',
    pageFailed: 'Ekki er hægt að sýna þessa síðu.',
    retry: 'Reyna aftur',
    bookFailed: 'Ekki er hægt að lesa þessa bók.',
    openExternal: 'Opna með sjálfgefnu forriti',
    download: 'Sækja',
    readerLabel: (name) => `Lesari: ${name}`,
    firstOfList: 'Þetta er fyrsta bókin á listanum.',
    lastOfList: 'Þetta er síðasta bókin á listanum.',
  },
  menus: {
    menuBar: 'Valmynd',
    file: 'Skrá',
    view: 'Skoða',
    category: 'Flokkur',
    read: 'Lesa',
    help: 'Hjálp',
    order: 'Röð',
    zoom: 'Aðdráttur',
    paletteTitle: 'Skipanalisti',
    palettePlaceholder: 'Sláðu inn skipun…',
    paletteEmpty: 'Engin skipun passar.',
    aboutTitle: 'Um Comic Commander',
    aboutText:
      'Myndasöguvafri fyrir CBZ, CBR, CB7, CBT og PDF – kápurnar í töflu og innbyggður lesari.',
    version: 'Útgáfa',
    platform: 'Verkvangur',
    license: 'Leyfi',
    licenseText: 'MIT',
    components: 'Íhlutir',
    componentsText:
      'Íhlutir með opnum frumkóða og leyfi þeirra: THIRD-PARTY-NOTICES.txt (fylgir forritinu)',
    source: 'Frumkóði',
    close: 'Loka',
  },
  categories: {
    manageTitle: 'Sýsla með flokka',
    listLabel: 'Flokkar',
    untitled: '(nýr flokkur)',
    add: 'Bæta við',
    remove: 'Fjarlægja',
    moveUp: 'Færa upp',
    moveDown: 'Færa niður',
    importOld: 'Flytja inn gamla uppsetningu…',
    title: 'Titill',
    titlePlaceholder: 'Heiti möppunnar ef þetta er autt',
    folder: 'Mappa',
    folderPlaceholder: '/slóð/að/myndasögum eða ~/Comics',
    folderPlaceholderWeb: 'Mappa á þjóninum, t.d. /comics',
    choose: 'Velja…',
    extensions: 'Skráargerðir',
    icon: 'Tákn',
    sizes: 'Stærðir smámynda',
    width: 'Breidd',
    height: 'Hæð',
    suffix: 'Viðskeyti skráa',
    suffixHint: 'Viðskeyti gamalla smámyndaskráa við hlið bókanna, t.d. „_xl“ fyrir „Band_xl.jpg“.',
    defaultSize: 'Sjálfgefin',
    addSize: 'Bæta við stærð',
    removeSize: 'Fjarlægja stærð',
    initialFilter: 'Upphafssía',
    initialFilterHint: 'Notuð þegar flokkurinn er opnaður í fyrsta sinn.',
    empty:
      'Enginn flokkur enn. Bættu við flokki eða flyttu inn uppsetninguna úr gamla Comic Commander.',
    save: 'Vista',
    cancel: 'Hætta við',
    discardQuestion: 'Viltu henda breytingunum?',
    discard: 'Henda',
    keepEditing: 'Halda áfram að breyta',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Veldu möppu.';
        case 'no_extension':
          return 'Veldu að minnsta kosti eina skráargerð.';
        case 'no_size':
          return 'Að minnsta kosti ein stærð smámynda er nauðsynleg.';
        case 'too_many_sizes':
          return 'Að hámarki fimm stærðir smámynda.';
        case 'size_out_of_range':
          return 'Stærðir verða að vera heilar tölur frá 32 til 2000 px.';
        case 'bad_suffix':
          return 'Viðskeytið má ekki innihalda / \\ : og má vera að hámarki 20 stafir.';
      }
    },
    importTitle: 'Flytja inn gamla uppsetningu',
    importIntro: (file) => `Flokkar í ${file}:`,
    importNone: 'Enginn nothæfur flokkur er í skránni.',
    importColTitle: 'Titill',
    importColFolder: 'Mappa',
    importColTypes: 'Skráargerðir',
    importColSizes: 'Stærðir',
    importColNotes: 'Athugasemdir',
    importSkipped: 'Ekki flutt inn:',
    importAdd: 'Bæta völdum við',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Mappan fannst ekki (samt flutt inn).';
        case 'unsupported_extension':
          return `Skráargerðin ${note.detail ?? ''} er ekki studd.`;
        case 'duplicate':
          return 'Er þegar til.';
        case 'invalid_dims':
          return `Stærðin ${note.detail ?? ''} er utan 32–2000 px.`;
        case 'invalid_dir':
          return 'Ekki full slóð að möppu.';
        case 'no_extension':
          return 'Engin studd skráargerð.';
        case 'too_many':
          return 'Hámarkinu, 50 flokkum, er náð.';
      }
    },
  },
  folders: {
    label: 'Möppur á þjóninum',
    roots: 'Safn',
    listLabel: (path) => `Möppur í ${path}`,
    up: 'Upp um eina möppu',
    open: 'Opna',
    use: 'Nota þessa möppu',
    close: 'Loka',
    loading: 'Hleð…',
    empty: 'Engar möppur hér.',
    truncated: 'Aðeins fyrstu 2.000 möppurnar eru sýndar.',
  },
  jobs: {
    thumbsTitle: 'Búa til smámyndir',
    thumbsIntro:
      'Býr til kápurnar sem vantar í öllum stærðum svo að hægt sé að fletta töflunni án þess að bíða. Þú getur notað forritið á meðan og lokað þessum glugga.',
    scope: 'Flokkar',
    allCategories: 'Allir flokkar',
    start: 'Byrja',
    pause: 'Gera hlé',
    resume: 'Halda áfram',
    cancel: 'Hætta við',
    close: 'Loka',
    again: 'Keyra aftur',
    counting: (found, existing) => `Tel… ${n(found)} vantar, ${n(existing)} þegar til`,
    progressLabel: 'Framvinda',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Búið til',
    skipped: 'Engin mynd',
    errors: 'Villur',
    elapsed: 'Liðið',
    remaining: 'Eftir',
    current: 'Núna',
    paused: 'Í bið',
    doneMessage: (generated) =>
      pick(generated, {
        one: '# smámynd var búin til.',
        other: '# smámyndir voru búnar til.',
      }),
    cancelledMessage: (generated) =>
      `Hætt við – ${pick(generated, { one: '# búin til', other: '# búnar til' })} hingað til.`,
    nothingToDo: 'Allar kápur eru þegar til.',
    errorListTitle: (count) => `Bækur sem mistókust (${n(count)})`,
    toolbar: (percent) => `Smámyndir ${percent}%`,
    toolbarCounting: 'Smámyndir: tel…',
    menuItem: 'Búa til smámyndir…',
  },
  filing: {
    title: {
      imports: 'Flytja inn nýjar myndasögur',
      loose: 'Raða lausum myndasögum í möppur',
      empty: 'Fjarlægja tómar möppur',
      regroup: 'Endurraða myndasögum',
    },
    intro: {
      imports: 'Skoðar bækurnar í innflutningsmöppunni og stingur upp á stað fyrir hverja þeirra.',
      loose:
        'Leitar að bókum sem liggja fyrir utan möppur safnsins, eða þar sem hvert bindi er í sinni eigin möppu („Godzilla 01“, „Godzilla 02“), og stingur upp á möppu.',
      empty: 'Leitar að möppum sem engin skrá er í.',
      regroup:
        'Breytir skipulagi á möppum seríanna. Heilar möppur eru færðar með öllu sem í þeim er og heiti þeirra haldast.',
    },
    nothingChanges: 'Ekkert breytist fyrr en þú segir til.',
    importFolder: (dir) => `Innflutningsmappa: ${dir}`,
    look: 'Athuga',
    lookAgain: 'Athuga aftur',
    lookCancelled: 'Hætt við – engu var breytt.',
    keptPlan:
      'Þessi áætlun var gerð áður en síðan var opnuð. Athugaðu aftur til að taka nýrri bækur með.',
    step: {
      listing: 'Tek saman lista yfir bækurnar…',
      reading: 'Les nýju bækurnar…',
      comparing: 'Ber saman við safnið…',
      planning: 'Vel möppurnar…',
      folders: 'Leita að tómum möppum…',
      filing: 'Færi…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} af ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Framvinda',
    paused: 'Í bið',
    pause: 'Gera hlé',
    resume: 'Halda áfram',
    cancel: 'Hætta við',
    close: 'Loka',
    nothing: {
      imports: 'Engar bækur eru í innflutningsmöppunni.',
      loose: 'Allar bækurnar eru í möppum safnsins.',
      empty: 'Engar tómar möppur fundust.',
      regroup: 'Allar seríumöppurnar eru þegar skipulagðar svona.',
    },
    layoutLabel: 'Nýjar möppur',
    layout: {
      auto: 'Eins og í safninu',
      letters2: 'a/ab/Sería',
      letters1: 'a/Sería',
      series: 'Sería',
      flat: 'Engar möppur',
    },
    proposed: (shape) =>
      `Í safninu eru engar möppur sem sýna hvernig það er skipulagt. Tillaga: ${shape} – þú getur valið annað hér fyrir ofan.`,
    order: (branches) => `Skipulag safnsins: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Ný eintök af bókum sem eru þegar til',
    discard: {
      delete: 'Eyða fyrir fullt og allt',
      move: 'Færa í tvítakamöppuna',
    },
    why: {
      new: 'Nýjar',
      copy: 'Þegar í safninu',
      better: 'Betri en sú sem er í safninu',
      askCopy: 'Kannski þegar í safninu',
      askBranch: 'Hvar eiga þær heima?',
      taken: 'Önnur skrá er þar með sama heiti',
      noSeries: 'Heitið segir ekki til um seríuna',
      unreadable: 'Ekki hægt að lesa',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Þær koma í stað þeirrar gömlu, sem færist í tvítakamöppuna.',
      askCopy: 'Ekkert er gert við þær nema þú veljir eitthvað.',
      askBranch: 'Ekkert er gert við þær nema þú veljir eitthvað.',
      taken: 'Þær verða áfram þar sem þær eru.',
      noSeries: 'Settu þær í möppu með heiti seríunnar og athugaðu aftur.',
      unreadable: 'Þær verða áfram þar sem þær eru.',
    },
    needsDuplicates: 'Aðeins þjónn með tvítakamöppu (CC_DUPLICATES_MOVE_DIR) getur skipt bók út.',
    allTo: 'Allar þessar',
    pages,
    sameAs: (path) => `sama og ${path}`,
    maybeSameAs: (path) => `líkist ${path}`,
    whatWith: (name) => `Hvað verður um ${name}`,
    stay: 'Láta vera þar sem hún er',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (ný mappa)' : ''}`,
    discardIt: { delete: 'Eyða henni', move: 'Í tvítökin' },
    replaceIt: 'Skipta þeirri gömlu út',
    showMore: (count) => `Sýna ${n(count)} í viðbót`,
    more: (count) =>
      pick(count, {
        one: '# í viðbót kemur þegar þú athugar næst.',
        other: '# í viðbót koma þegar þú athugar næst.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: 'Kápa # bókar í safninu er ekki þekkt',
        other: 'Kápur # bóka í safninu eru ekki þekktar',
      })}: annað eintak þekkist þá aðeins á heitinu. „Búa til smámyndir“ hjálpar.`,
    mountPoints:
      'Mappa drifs sem er ekki tengt í augnablikinu virðist líka tóm: gættu að því í listanum.',
    folderCount: (count) => `Tómar, ásamt tómu möppunum í þeim: ${folders(count)}`,
    emptyToo: 'Tómar möppur eru líka fjarlægðar.',
    intoSeries: 'Í möppu seríunnar',
    merges: 'Möppur sömu seríu',
    mergesHint:
      'Bækurnar úr þeim fara í eina möppu; bók verður eftir ef skráarheiti hennar er þegar í notkun þar.',
    nearly: 'Kannski sama sería',
    seriesHint:
      'Veldu bækur einnar seríu og sláðu inn heiti hennar: þær fara í möppu seríunnar – þá sem er til eða nýja.',
    seriesName: 'Heiti seríunnar',
    giveSeries: 'Úthluta',
    clearSeries: 'Hætta við úthlutun',
    filterBooks: 'Sía bækurnar',
    lastBooks: (count, when) => `Síðasta keyrsla: ${books(count)}, ${when}.`,
    undoingBooks: 'Bækurnar fara aftur þangað sem síðasta keyrsla tók þær.',
    regroupHint: (command: string) =>
      `Bækur í sömu seríu eru ekki settar saman hér. Það gerir „${command}“.`,
    areaLabel: 'Hluti safnsins',
    wholeCategory: 'Allur flokkurinn',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nýtt skipulag',
    chooseShape: 'Veldu',
    askShape: 'Veldu nýja skipulagið: næst birtist listi yfir möppurnar, áður en nokkuð er fært.',
    lastRun: (count, area, shape, when) =>
      `Síðasta keyrsla: ${folders(count)}${area ? ` úr ${area}` : ''} í ${shape}, ${when}.`,
    undo: 'Afturkalla…',
    undoing: 'Möppurnar fara aftur þangað sem síðasta keyrsla tók þær.',
    notBack: 'Hætta við',
    nothingBack: 'Ekki er hægt að afturkalla neitt úr síðustu keyrslu.',
    filterFolders: 'Sía möppurnar',
    allFolders: 'Allar',
    moveFolder: (from, to) => `Færa ${from} í ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – eitthvað er þar fyrir, svo að mappan verður kyrr`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Engin mappa er valin.'
        : `Færa ${foldersAcc(count)} með ${booksDat(bookCount)}`,
    regroupStays: 'Það sem helst óbreytt',
    there: (count) =>
      pick(count, {
        one: '# mappa er þegar á réttum stað',
        other: '# möppur eru þegar á réttum stað',
      }),
    loose: (count) => pick(count, { one: '# laus bók', other: '# lausar bækur' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# önnur mappa', other: '# aðrar möppur' })} með ${booksDat(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# seríumappa var færð.', other: '# seríumöppur voru færðar.' }),
    emptyGone: (count) => `Tómar möppur fjarlægðar: ${n(count)}.`,
    skippedFolders: (count) => `Áfram á sínum stað: ${folders(count)}`,
    unknownFolder: 'Mappa',
    folderBecause: {
      already_exists: 'Eitthvað með þessu heiti er þar fyrir.',
      not_found: 'Mappan er horfin.',
      plan_expired: 'Mappan hefur breyst síðan þú athugaðir.',
      other_drive: 'Hún færi á annað drif – möppur eru aðeins færðar, aldrei afritaðar.',
      move_failed: 'Ekki tókst að færa möppuna.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${pick(file, { one: '# bók fer á sinn stað', other: '# bækur fara á sinn stað' })}${
              newFolders
                ? ` (${pick(newFolders, { one: '# ný mappa', other: '# nýjar möppur' })})`
                : ''
            }`
          : '',
        replace ? pick(replace, { one: '# bók skipt út', other: '# bókum skipt út' }) : '',
        stay ? pick(stay, { one: '# bók verður kyrr', other: '# bækur verða kyrrar' }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nýju eintaki verður eytt úr innflutningsmöppunni fyrir fullt og allt.',
        other: '# nýjum eintökum verður eytt úr innflutningsmöppunni fyrir fullt og allt.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nýtt eintak færist í tvítakamöppuna.',
        other: '# ný eintök færast í tvítakamöppuna.',
      }),
    apply: {
      books: 'Framkvæma',
      regroup: 'Færa möppurnar',
      back: 'Færa þær til baka',
      folders: (count) => `Fjarlægja ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: '# bók sett á sinn stað', other: '# bækur settar á sinn stað' }),
        replaced ? `${n(replaced)} skipt út` : '',
        discarded ? pick(discarded, { one: '# eintaki fleygt', other: '# eintökum fleygt' }) : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Fjarlægt: ${folders(count)}.`,
    foldersLeft: (count) => `Ekki lengur tómar og verða því áfram: ${folders(count)}.`,
    stopped: 'Hætt við – ekki var hreyft við afganginum.',
    coversLeft: (count) =>
      pick(count, {
        one: '# kápumynd gat ekki fylgt með.',
        other: '# kápumyndir gátu ekki fylgt með.',
      }),
    skipped: (count) => `Áfram á sínum stað: ${books(count)}`,
    unknownBook: 'Bók',
    skippedBecause: {
      already_exists: 'Skrá með þessu heiti er þegar til.',
      duplicate_changed:
        'Skráin hefur breyst síðan þú athugaðir eða er ekki annað eintak þegar til kom.',
      other_drive: 'Hún er á öðru drifi – skrár eru aðeins færðar, aldrei afritaðar.',
    },
    toolbar: (percent) => (percent === null ? 'Raða bókum…' : `Raða bókum ${percent}%`),
  },
  duplicates: {
    find: 'Finna tvítök…',
    findTitle: 'Finna tvítök',
    intro: (category) =>
      `Leitar að bókum í „${category}“ sem eru til tvisvar: sama skrá, sama bindi í annarri skönnun, skrá eða sniði, eða sama heiti.`,
    noCategory: 'Opnaðu fyrst flokk með bókum.',
    stages: 'Leita að',
    stageIdentical: 'Nákvæmlega eins skrám (alltaf)',
    stageSimilar: 'Sömu fyrstu síðum í annarri skrá eða á öðru sniði',
    stageScan: 'Sama bindi í annarri skönnun – ber saman allar síður líklegra bóka',
    stageName: 'Sama heiti (Band 01 / Band 1) – tillaga sem þú staðfestir',
    markSimilar:
      'Merkja strax eintök með sömu síðum til að fjarlægja þau (annars aðeins nákvæmlega eins skrár – hin staðfestir þú í hverjum hópi)',
    markScan:
      'Merkja líka aðra skönnun á sama bindi þegar að minnsta kosti 90% síðnanna eru eins (aðeins undir sömu efstu möppu, aldrei þá sem er með stærri síður; svarthvít útgáfa eða annað tungumál getur litið eins út)',
    scope: 'Hvar á að leita',
    scopeAll: (count) => `Í öllum flokknum (${books(count)})`,
    scopePart: (name, count) => `Aðeins í „${name}“ (${books(count)})`,
    threshold: 'Hve líkar fyrstu síðurnar þurfa að vera',
    thresholds: { strict: 'Mjög líkar', normal: 'Venjulegt', loose: 'Nokkurn veginn' },
    rulesTitle: 'Hvaða eintak verður eftir',
    rulesHint: 'Ofan frá og niður: fyrsta reglan sem greinir eintökin að ræður.',
    rule: {
      complete: 'Engar síður vantar',
      noCopyName: 'Heiti án „afrit“',
      nameStyle: 'Ritháttur sem er tekinn fram yfir',
      format: 'Snið sem er tekið fram yfir',
      resolution: 'Stærri síður (frá 15%)',
      noExtras: 'Engar aukasíður fremst eða aftast',
      pages: 'Fleiri síður',
      shortestPath: 'Styttri slóð',
      largerFile: 'Stærri skrá',
      newest: 'Það nýjasta',
      oldest: 'Það elsta',
      hasComicInfo: 'Með ComicInfo',
      sameBytes: 'Fyrsta skráin af þeim sem eru eins',
      preferred: 'Það sem er í safninu',
    },
    nameStyle: 'Ritháttur heita',
    nameStyles: {
      underscores: 'Með undirstrikum (Asterix_01)',
      spaces: 'Með bilum (Asterix 01)',
    },
    ruleUp: (name) => `Færa „${name}“ upp`,
    ruleDown: (name) => `Færa „${name}“ niður`,
    formatOrder: 'Snið, það besta fyrst',
    formatUp: (name) => `Færa ${name} framar`,
    start: 'Leita',
    again: 'Leita aftur',
    pause: 'Gera hlé',
    resume: 'Halda áfram',
    cancel: 'Hætta við',
    close: 'Loka',
    show: (count) => `Sýna ${groupsAcc(count)}`,
    phase: {
      listing: 'Tek saman lista yfir bækurnar…',
      hashing: 'Ber saman skrár…',
      fingerprinting: 'Ber saman fyrstu síður…',
      scanning: 'Ber saman allar síður líklegra bóka…',
      grouping: 'Raða niðurstöðum…',
    },
    starting: 'Byrja…',
    progressLabel: 'Framvinda',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Í bið',
    none: 'Engin tvítök fundust.',
    found: (g, b) =>
      `${pick(g, { one: '# hópur fannst', other: '# hópar fundust' })} með ${booksDat(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: 'innihald # bókar ekki borið saman',
                other: 'innihald # bóka ekki borið saman',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# bók ekki opnuð',
                other: '# bækur ekki opnaðar',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['ekki leitað að öðrum skönnunum'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# bók ekki borin saman síðu fyrir síðu',
                other: '# bækur ekki bornar saman síðu fyrir síðu',
              }),
            ]
          : []),
      ];
      return `Hætt var við leitina – niðurstaðan er ekki tæmandi${parts.length ? `: ${parts.join(', ')}` : ''}. Ný leit heldur áfram þaðan.`;
    },
    duration: (time) => `Tími ${time}`,
    times: (no, of, time, left) =>
      `Skref ${n(no)} af ${n(of)} · Tími ${time}${left === null ? '' : ` · ${left} eftir af þessu skrefi`}`,
    about: (minutes) => {
      if (minutes < 1) return 'innan við mínúta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `um ${m} mín.` : m === 0 ? `um ${h} klst.` : `um ${h} klst. ${m} mín.`;
    },
    truncatedNote: 'Fleiri en 200.000 bækur – afgangurinn var ekki skoðaður.',
    notComparable: (count) =>
      `Ekki var hægt að bera ${books(count)} saman eftir síðum (einlit titilsíða).`,
    scanNotComparable: (count) =>
      `Ekki var hægt að bera ${books(count)} saman síðu fyrir síðu (færri en 5 síður, of stór skrá eða skemmd).`,
    failedBooks: (count) => `Ekki tókst að lesa ${books(count)}.`,
    cachePartly: 'Leitin gat ekki munað allt sem hún las – sú næsta les sumar bækur aftur.',
    cacheNone: 'Leitin gat ekki vistað það sem hún las – sú næsta byrjar frá grunni.',
    toolbarDone: (g) => `Tvítök: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Tvítök…' : `Tvítök ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Tvítök · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} til að fjarlægja úr ${groupsDat(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} sem þú ákveður`,
    groupPlan: (remove, open) =>
      `1 verður eftir, ${n(remove)} til að fjarlægja${open ? `, ${n(open)} sem þú ákveður` : ''}`,
    undecided: (count) => pick(count, { one: '# óákveðið', other: '# óákveðin' }),
    groupsLabel: 'Hópar',
    copiesLabel: (pos, count, kind) => `Hópur ${n(pos)} af ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'ákveðið',
    groupUndecided: 'óákveðið',
    groupNothing: 'ekkert að fjarlægja',
    groupShown: 'til upplýsingar',
    onlyShown: (count) => `${n(count)} til upplýsingar`,
    kind: {
      identical: 'nákvæmlega eins',
      scan: 'sama bindi',
      similar: 'sömu fyrstu síður',
      contained: 'önnur er í hinni',
      partial: 'eins að hluta',
      name: 'sama heiti',
    },
    state: {
      keep: 'Verður eftir',
      remove: 'Verður fjarlægt',
      suggested: 'Tvítak? – þú ræður',
      same: 'Sama skrá (annað heiti)',
      open: 'Óákveðið',
      shown: 'Ekki tvítak – aðeins sýnt',
    },
    reason: (rule) => `ástæða: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'valið af þér',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `er í raun ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} á síðu`,
    brokenPages: (count) => `ekki hægt að lesa ${pagesAcc(count)}`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (miðgildi)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% af síðunum eru í ${name === null ? 'eintakinu sem verður eftir' : `„${name}“`}`,
    containedIn: (name) => `er í „${name}“`,
    contains: (name) => `inniheldur „${name}“`,
    samePages: 'allar síður eins',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} aðeins hér, ${AT[at]}`
        : mine === 0
          ? `${pagesAcc(theirs)} vantar hér, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# síða ólík', other: '# síður ólíkar' })} ${AT[at]}`
            : `${pages(mine)} hér, ${n(theirs)} þar, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, { one: 'og # frávik í viðbót', other: 'og # frávik í viðbót' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'viðmiðið' : `frávik ${d} af 64`),
    links: (count) =>
      pick(count, { one: '# heiti á þessari skrá', other: '# heiti á þessari skrá' }),
    keepThis: 'Halda þessu',
    mark: 'Fjarlægja',
    unmark: 'Ekki fjarlægja',
    read: 'Lesa',
    applyRules: 'Beita reglum',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Taka til…'
        : `Fjarlægja ${copies(count)} úr ${groupsDat(from)} (${bytes(size)})…`,
    more: 'Meira…',
    less: 'Minna',
    advanced: 'Ítarlegt: að hverju er leitað og hvaða eintak verður eftir',
    script: 'Flytja út skriftu…',
    rules: 'Reglur…',
    help: 'Enter heldur eintaki, bilslá merkir eintak, Delete fjarlægir merktu eintökin.',
    webNote:
      'Enter heldur eintaki, bilslá merkir eintak. Þessi þjónn hefur enga tvítakamöppu: flyttu út skriftu og keyrðu hana á eigin spýtur eða tilgreindu möppu (leiðbeiningar um þjóninn, „Cleaning up duplicates“).',
    empty: 'Engin tvítök eftir.',
    dedupeTitle: { trash: 'Taka til í tvítökum', move: 'Færa í tvítakamöppuna' },
    wayLegend: 'Hvert',
    wayTrash: 'Í ruslið',
    wayMove: 'Í tvítakamöppuna',
    wayFolder: (path) => `Mappa: ${path}`,
    wayNoFolder: 'Engin mappa valin enn.',
    wayFolderHint:
      'Tóm mappa á sama drifi. Slóðin undir flokknum helst, möppunni er sleppt við innlestur og hún tæmist ekki nema þú gerir það.',
    chooseFolder: 'Velja möppu…',
    onlyCertain: (count) =>
      `${pick(count, { one: '# bók er ekki með', other: '# bækur eru ekki með' })}: þjónninn færir aðeins eintök með nákvæmlega sömu bætum eða sömu síðum í gegn.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# kápumynd við hlið þeirra gat ekki fylgt með.',
        other: '# kápumyndir við hlið þeirra gátu ekki fylgt með.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} úr ${groupsDat(g)} ${pick(count, { one: 'færist', other: 'færast' })} ${TO[way]} (${bytes(size)}) og kápumyndir við hliðina fylgja með. Hver skrá er athuguð aftur rétt á undan – skrá sem hefur breyst síðan leitað var verður kyrr.`,
    dedupeKeep: 'verður eftir',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# hópur án ákvörðunar helst óbreyttur.',
        other: '# hópar án ákvörðunar haldast óbreyttir.',
      }),
    dedupePartial:
      'Hætt var við leitina: betra eintak gæti verið meðal bókanna sem ekki voru skoðaðar.',
    dedupeConfirm: (count, way) => `Færa ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Ekkert var fært ${TO[way]}.`
        : `${pick(count, { one: '# bók færð', other: '# bækur færðar' })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Hætt við – afgangurinn verður áfram þar sem hann er.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# bók er áfram þar sem hún var:',
        other: '# bækur eru áfram þar sem þær voru:',
      }),
    scriptTitle: 'Flytja út tiltektarskriftu',
    scriptIntro: (count, size) =>
      `Skeljarskrifta fyrir ${copies(count)} (${bytes(size)}) sem þú lest og keyrir á eigin spýtur þar sem safnið er – Comic Commander keyrir hana aldrei. Hvert skref athugar skrárnar aftur.`,
    scriptAction: 'Hvað skriftan gerir',
    scriptMove: 'Færir eintökin í möppu',
    scriptDelete: 'Eyðir eintökunum fyrir fullt og allt',
    scriptTarget: 'Mappa fyrir eintökin',
    scriptTargetHint:
      'Tóm eða áður notuð til þessa, með slóðinni sem gildir þar sem skriftan er keyrð.',
    scriptReplace: 'Skipta út upphafi slóðanna',
    scriptReplaceHint:
      'Þegar safnið heitir annað þar sem skriftan er keyrð – í gámi /comics, á hýslinum /mnt/user/Comics.',
    scriptFrom: 'Upphaf hér',
    scriptTo: 'Upphaf þar',
    scriptPreview: 'Fyrstu skrefin',
    scriptPreviewing: 'Bý til forskoðun…',
    scriptMaking: 'Bý til skriftu…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# slóð byrjar öðruvísi og helst óbreytt.',
        other: '# slóðir byrja öðruvísi og haldast óbreyttar.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, { one: '# eintaki sleppt', other: '# eintökum sleppt' })}: heiti með stýristáknum geta ekki staðið í skriftu.`,
    scriptSave: 'Vista…',
    scriptDownload: 'Sækja',
    scriptStore: 'Vista á þjóninum',
    scriptCopy: 'Afrita',
    scriptSaved: (name) => `Vistað: ${name}. Keyrðu skriftuna með: sh <skrá>`,
    scriptStored: (path) =>
      `Vistað: ${path} – þetta er slóðin í gáminum; á hýslinum er skriftan í möppunni sem er tengd við /config. Keyrðu hana þar með: sh <skrá>`,
    scriptCopied: 'Afritað.',
    scriptNotCopied: 'Afritunin tókst ekki – notaðu skrána í staðinn.',
  },
};

export default texts;
