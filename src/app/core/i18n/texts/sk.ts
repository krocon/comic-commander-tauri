import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('sk');

const books = (count: number) =>
  pick(count, { one: '# kniha', few: '# knihy', many: '# knihy', other: '# kníh' });
/** „prečítať 1 knihu“. */
const booksAcc = (count: number) =>
  pick(count, { one: '# knihu', few: '# knihy', many: '# knihy', other: '# kníh' });
const folders = (count: number) =>
  pick(count, {
    one: '# priečinok',
    few: '# priečinky',
    many: '# priečinka',
    other: '# priečinkov',
  });
const pages = (count: number) =>
  pick(count, { one: '# strana', few: '# strany', many: '# strany', other: '# strán' });
const groups = (count: number) =>
  pick(count, { one: '# skupina', few: '# skupiny', many: '# skupiny', other: '# skupín' });
const copies = (count: number) =>
  pick(count, {
    one: '# exemplár',
    few: '# exempláre',
    many: '# exemplára',
    other: '# exemplárov',
  });

const TO = { trash: 'do koša', move: 'do priečinka duplikátov' };
const AT = { start: 'na začiatku', middle: 'uprostred', end: 'na konci' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Zobraziť vo Finderi';
    case 'explorer':
      return 'Zobraziť v Prieskumníkovi';
    default:
      return 'Zobraziť v správcovi súborov';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'práve teraz';
  if (s < 3600) return `pred ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `pred ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategória ${i + 1}`]),
    ),
    'app.palette': 'Paleta príkazov…',
    'app.manageCategories': 'Spravovať kategórie…',
    'app.importConfig': 'Importovať starú konfiguráciu…',
    'app.generateThumbs': 'Vytvoriť miniatúry…',
    'app.findDuplicates': 'Nájsť duplikáty…',
    'app.showDuplicates': 'Zobraziť duplikáty',
    'app.importBooks': 'Importovať nové komiksy…',
    'app.groupBooks': 'Zoskupiť nezaradené komiksy…',
    'app.regroupBooks': 'Preskupiť komiksy…',
    'app.removeEmptyFolders': 'Odstrániť prázdne priečinky…',
    'app.settings': 'Nastavenia…',
    'app.defaultApp': 'Nastaviť ako predvolenú aplikáciu na komiksy…',
    'app.about': 'O aplikácii Comic Commander',
    'app.quit': 'Ukončiť',
    'app.rescan': 'Znova načítať kategóriu',
    'app.focusMenu': 'Panel s ponukami',
    'view.focusFilter': 'Filter',
    'view.mode.flat': 'Zobrazenie: všetky knihy',
    'view.mode.series': 'Zobrazenie: série',
    'view.mode.folders': 'Zobrazenie: priečinky',
    'view.look.grid': 'Vzhľad: mriežka',
    'view.look.shelf': 'Vzhľad: polica',
    'view.look.toggle': 'Prepnúť mriežku / policu',
    'view.sizeUp': 'Väčšie obálky',
    'view.sizeDown': 'Menšie obálky',
    'view.sort.path': 'Zoradenie: priečinok a názov',
    'view.sort.name': 'Zoradenie: názov súboru',
    'view.sort.series': 'Zoradenie: séria a číslo',
    'view.sort.date': 'Zoradenie: od najnovších',
    'view.sort.size': 'Zoradenie: od najväčších',
    'view.toTop': 'Na začiatok',
    'view.toBottom': 'Na koniec',
    'grid.left': 'Kurzor doľava',
    'grid.right': 'Kurzor doprava',
    'grid.up': 'Kurzor nahor',
    'grid.down': 'Kurzor nadol',
    'grid.pageUp': 'O obrazovku nahor',
    'grid.pageDown': 'O obrazovku nadol',
    'grid.home': 'Prvá kniha',
    'grid.end': 'Posledná kniha',
    'grid.read': 'Čítať',
    'grid.menu': 'Akcie s knihou…',
    'grid.escape': 'Vymazať filter',
    'grid.levelUp': 'O úroveň vyššie',
    'book.openExternal': 'Otvoriť v predvolenej aplikácii',
    'book.download': 'Stiahnuť',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrovať sériu',
    'book.openFolder': 'Otvoriť priečinok',
    'book.copyPath': 'Kopírovať cestu',
    'reader.next': 'Ďalšia strana',
    'reader.prev': 'Predchádzajúca strana',
    'reader.right': 'Strana vpravo',
    'reader.left': 'Strana vľavo',
    'reader.first': 'Prvá strana',
    'reader.last': 'Posledná strana',
    'reader.rightEnd': 'Posledná strana vpravo',
    'reader.leftEnd': 'Posledná strana vľavo',
    'reader.toggleMode': 'Jedna strana / súvisle',
    'reader.zoom.width': 'Prispôsobiť šírke',
    'reader.zoom.height': 'Prispôsobiť výške',
    'reader.zoom.page': 'Prispôsobiť strane',
    'reader.zoom.full': 'Skutočná veľkosť',
    'reader.zoom.next': 'Ďalší režim zväčšenia',
    'reader.zoom.prev': 'Predchádzajúci režim zväčšenia',
    'reader.zoomIn': 'Zväčšiť',
    'reader.zoomOut': 'Zmenšiť',
    'reader.toggleZoomSlider': 'Zobraziť posúvač zväčšenia',
    'reader.rotateLeft': 'Otočiť doľava',
    'reader.rotateRight': 'Otočiť doprava',
    'reader.toggleToolbar': 'Vždy zobraziť panel s nástrojmi',
    'reader.toggleRtl': 'Sprava doľava (manga)',
    'reader.fullscreen': 'Celá obrazovka',
    'reader.nextBook': 'Ďalšia kniha',
    'reader.prevBook': 'Predchádzajúca kniha',
    'reader.close': 'Späť na obálky',
  },

  errors: {
    not_found: 'Priečinok neexistuje.',
    permission_denied: 'Prístup bol odmietnutý.',
    not_a_directory: 'Toto nie je priečinok.',
    invalid_path: 'Zadajte absolútnu cestu (alebo cestu, ktorá sa začína znakom ~).',
    no_home_directory: 'Nepodarilo sa zistiť váš domovský priečinok.',
    io: 'Priečinok sa nepodarilo prečítať.',
    invalid_categories: 'Kategórie sa nepodarilo uložiť – skontrolujte zadané údaje.',
    invalid_legacy_config: 'Tento súbor nie je konfiguráciou starej verzie Comic Commander.',
    unknown_category: 'Táto kategória už neexistuje.',
    archive_error: 'Kniha je poškodená alebo má formát, ktorý sa nedá prečítať.',
    archive_too_large: 'Kniha je príliš veľká na to, aby sa dala bezpečne prečítať.',
    archive_encrypted: 'Kniha je zašifrovaná.',
    unsupported_format: 'Tento formát knihy zatiaľ nie je podporovaný.',
    unsupported_image: 'Obrázok sa nedá prečítať.',
    no_image: 'Kniha neobsahuje žiadny obrázok.',
    timeout: 'Čítanie knihy trvalo príliš dlho.',
    busy: 'Práve prebieha príliš veľa úloh – skúste to znova.',
    unknown_book: 'Kniha už nie je v zozname – načítajte kategóriu znova.',
    program_not_found: 'Správcu súborov sa nepodarilo spustiť.',
    job_running: 'Táto úloha už beží.',
    invalid_menu: 'Ponuku sa nepodarilo zostaviť.',
    outside_library: 'Priečinok musí byť v knižnici servera.',
    invalid_settings: 'Tento súbor neobsahuje exportované nastavenia aplikácie Comic Commander.',
    duplicate_changed:
      'Súbor sa od hľadania zmenil alebo to predsa len nie je presná kópia – zostal na svojom mieste.',
    trash_failed: 'Súbor sa nepodarilo presunúť do koša.',
    already_exists: 'V priečinku duplikátov už je súbor s týmto názvom.',
    other_drive:
      'Priečinok duplikátov je na inom disku – súbory sa iba presúvajú, nikdy nekopírujú.',
    read_only: 'Knižnica je len na čítanie: nič sa nedá presunúť.',
    move_failed: 'Súbor sa nepodarilo presunúť.',
    invalid_move_dir:
      'Do tohto priečinka sa nedajú ukladať duplikáty. Vyberte prázdny priečinok (alebo ten doterajší), ktorý nie je kategóriou a žiadnu neobsahuje.',
    invalid_import_dir:
      'Priečinok importu na serveri sa nedá použiť: musí existovať, musí sa doň dať zapisovať a nesmie obsahovať žiadnu kategóriu.',
    plan_expired: 'Tento plán už neplatí – spustite kontrolu znova.',
    old_set_aside:
      'Stará kniha je v priečinku duplikátov: nová nemohla zaujať jej miesto a starú sa nepodarilo vrátiť späť.',
    moved_partly:
      'Podarilo sa presunúť iba časť priečinka: zvyšok je stále na pôvodnom mieste. Pozrite si obidva.',
    exports_full: 'Priečinok na skripty na serveri je plný – odstráňte z neho staré skripty.',
    export_too_large: 'Skript by bol príliš veľký. Najprv upracte časť exemplárov.',
    invalid_export: 'Zadajte absolútne cesty, napríklad /mnt/user/Comics.',
    backend_unavailable: 'Program na pozadí neodpovedá.',
    unknown: 'Niečo sa pokazilo.',
  },

  settings: {
    title: 'Nastavenia',
    search: 'Hľadať v nastaveniach',
    searchPlaceholder: 'Hľadať…',
    sectionsLabel: 'Sekcie',
    sections: {
      general: 'Všeobecné',
      grid: 'Obálky',
      reader: 'Čítačka',
      thumbs: 'Miniatúry',
      storage: 'Vyrovnávacia pamäť',
      file: 'Export a import',
    },
    results: (count) =>
      pick(count, {
        one: 'Nájdené # nastavenie',
        few: 'Nájdené # nastavenia',
        many: 'Nájdené # nastavenia',
        other: 'Nájdených # nastavení',
      }),
    noResults: 'Nezodpovedá žiadne nastavenie.',
    labels: {
      'general.language': 'Jazyk',
      'appearance.theme': 'Farebná schéma',
      'grid.titles': 'Zobrazovať názov súboru pod každou obálkou',
      'grid.look': 'Vzhľad novej kategórie',
      'grid.size': 'Veľkosť obálok v novej kategórii',
      'reader.mode': 'Strany',
      'reader.zoom': 'Zväčšenie',
      'reader.rtl': 'Čítať sprava doľava (manga)',
      'reader.preload': 'Strany načítané vopred',
      'reader.zoomSlider': 'Zobraziť posúvač zväčšenia',
      'reader.toolbarPinned': 'Vždy zobraziť panel s nástrojmi',
      'thumbs.auto': 'Po každom načítaní vytvoriť chýbajúce obálky',
      'thumbs.threads': 'Počet vlákien pri vytváraní miniatúr',
      'covers.readSidecars': 'Používať miniatúry uložené vedľa kníh',
      'covers.writeSidecars': 'Ukladať nové obálky vedľa kníh',
      'covers.cacheLimitMb': 'Pamäť obálok, najviac (MB)',
      'reader.cacheLimitMb': 'Rozbalené strany, najviac (MB)',
    },
    hints: {
      'general.language': 'Zmení sa hneď, bez reštartu.',
      'appearance.theme':
        'Tmavá je schéma starej verzie Comic Commander; Papier a Tuš sú stvorené pre komiksy.',
      'grid.titles': '',
      'grid.look': 'Kategória, ktorú ste už otvorili, si ponechá svoj vzhľad.',
      'grid.size': 'Kategória, ktorú ste už otvorili, si ponechá svoju veľkosť.',
      'reader.mode': 'Jedna strana po druhej alebo všetky strany pod sebou.',
      'reader.zoom': 'Čomu čítačka prispôsobí stranu. Pamätá si, čo si v nej vyberiete.',
      'reader.rtl': 'Knihy, ktoré to majú uvedené v ComicInfo, sa čítajú sprava doľava vždy.',
      'reader.preload':
        'S viacerými stranami sa listuje rýchlejšie, ale spotrebuje sa viac pamäte.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Beží potichu na pozadí; vypnutie šetrí batériu a nebudí uspaný NAS.',
      'thumbs.threads':
        '0 zvolí počet vhodný pre tento počítač (najviac 4). Vyššia hodnota vytvára toľko obálok naraz; potrebuje viac pamäte a na jedinom pevnom disku môže byť pomalšia.',
      'covers.readSidecars':
        'Súbory ako „Diel.jpg“ alebo „Diel_xl.jpg“, ktoré tam uložila stará verzia Comic Commander.',
      'covers.writeSidecars':
        'Predvolene vypnuté: Comic Commander do vašich priečinkov s komiksmi nič nezapisuje. Po zapnutí sa každá nová obálka uloží aj vedľa svojej knihy („Diel.cbz.jpg“) – existujúce súbory sa nikdy nenahrádzajú.',
      'covers.cacheLimitMb': 'Keď sa pamäť zaplní, najprv sa mažú najstaršie obálky.',
      'reader.cacheLimitMb': 'Strany z kníh 7z a RAR (solid) sa na čítanie raz rozbalia.',
    },
    options: {
      'general.language': { system: 'Podľa systému' },
      'appearance.theme': {
        dark: 'Tmavá',
        light: 'Svetlá',
        system: 'Podľa systému',
        paper: 'Papier',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Mriežka', shelf: 'Polica' },
      'grid.size': {
        category: 'Predvolená pre kategóriu',
        smallest: 'Najmenšia',
        largest: 'Najväčšia',
      },
      'reader.mode': { single: 'Jedna strana', continuous: 'Súvisle' },
      'reader.zoom': {
        width: 'Prispôsobiť šírke',
        height: 'Prispôsobiť výške',
        page: 'Prispôsobiť strane',
        full: 'Skutočná veľkosť',
        custom: 'Vlastné zväčšenie',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'zmenené',
    resetSection: 'Obnoviť predvolené v tejto sekcii',
    resetAll: 'Obnoviť všetky nastavenia',
    resetAllQuestion: 'Vrátiť všetky nastavenia na predvolené hodnoty?',
    reset: 'Obnoviť',
    cancel: 'Zrušiť',
    close: 'Zavrieť',
    usageTitle: 'Obsadené',
    usageLoading: 'Zisťuje sa…',
    coverUsage: (files, size) =>
      `Obálky: ${pick(files, { one: '# súbor', few: '# súbory', many: '# súboru', other: '# súborov' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Rozbalené strany: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Vymazať pamäť obálok',
    clearPages: 'Vymazať rozbalené strany',
    cleared: 'Vyrovnávacia pamäť bola vymazaná.',
    clearFailed: 'Vyrovnávaciu pamäť sa nepodarilo vymazať.',
    clearWhileJob: 'Teraz nie – práve sa vytvárajú miniatúry.',
    defaultAppTitle: 'Predvolená aplikácia na komiksy',
    defaultAppIntroDirect:
      'Otvárať súbory s komiksmi (.cbz, .cbr, .cb7, .cbt) dvojitým kliknutím priamo v aplikácii Comic Commander.',
    defaultAppIntroWindows:
      'Zaregistrovať Comic Commander pre súbory s komiksmi (.cbz, .cbr, .cb7, .cbt). Ak už systém Windows niektorý formát priradil inej aplikácii, otvoria sa Nastavenia systému Windows, kde zmenu potvrdíte.',
    defaultAppUnavailable:
      'Predvolenú aplikáciu možno nastaviť iba v nainštalovanej verzii (nie v lokálnom vývojovom zostavení).',
    defaultAppFormatsLabel: 'Formáty komiksov',
    defaultAppLoading: 'Zisťuje sa súčasná predvolená aplikácia…',
    defaultAppLoadFailed: 'Súčasnú predvolenú aplikáciu sa nepodarilo zistiť.',
    defaultAppIsDefault: 'Predvolená aplikácia',
    defaultAppOther: (app) => `Teraz: ${app}`,
    defaultAppNotDefault: 'Nenastavené',
    defaultAppUnknown: 'Neznáma',
    defaultAppAllSet: 'Comic Commander je predvolenou aplikáciou pre všetky formáty komiksov.',
    defaultAppApplyAll: 'Nastaviť pre všetky formáty komiksov',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Nastaviť pre # vybraný formát',
        few: 'Nastaviť pre # vybrané formáty',
        many: 'Nastaviť pre # vybraného formátu',
        other: 'Nastaviť pre # vybraných formátov',
      }),
    defaultAppOpenSettings: 'Nastaviť v Nastaveniach systému Windows…',
    defaultAppSelectAll: 'Vybrať všetko',
    defaultAppRefresh: 'Skontrolovať znova',
    defaultAppApplied:
      'Comic Commander je teraz predvolenou aplikáciou pre vybrané formáty komiksov.',
    defaultAppOpenedSettings:
      'Zaregistrované. Potvrďte formáty komiksov v Nastaveniach systému Windows – po návrate sa stav aktualizuje.',
    defaultAppCancelled: 'Zrušené – predvolená aplikácia sa nezmenila.',
    defaultAppPartial: (failed) => `Niektoré formáty sa nepodarilo zmeniť (${failed}).`,
    defaultAppFailed: (reason) => `Predvolenú aplikáciu sa nepodarilo nastaviť: ${reason}`,
    fileIntro:
      'Všetky nastavenia v jednom súbore – na uschovanie alebo na prenesenie do iného počítača. Kategórie a rozčítané miesta v ňom nie sú.',
    fileIntroWeb:
      'Všetky nastavenia v jednom súbore. V prehliadači patria jazyk, farby a čítačka k tomuto zariadeniu, limity vyrovnávacej pamäte k serveru.',
    export: 'Exportovať…',
    import: 'Importovať…',
    exported: (name) => `Uložené ako ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Prevzaté # nastavenie.',
        few: 'Prevzaté # nastavenia.',
        many: 'Prevzaté # nastavenia.',
        other: 'Prevzatých # nastavení.',
      }),
    importReplaces: 'Import nahradí súčasné nastavenia.',
    chooseFile: 'Súbor s nastaveniami',
    warning: {
      broken: (file) =>
        `Súbor s nastaveniami bol poškodený a bol odložený nabok${file ? ` (${file})` : ''}. Platia predvolené hodnoty.`,
      unreadable: 'Nastavenia sa nepodarilo prečítať. Zmeny sa neukladajú.',
      newer_version: 'Nastavenia pochádzajú z novšej verzie. Zmeny sa neukladajú.',
      invalid_value: (key) => `Neplatná hodnota bola vynechaná (${key}).`,
      unknown_dropped: 'Neznáme nastavenie bolo vynechané.',
      not_imported:
        '„Ukladať nové obálky vedľa kníh“ sa zo súboru nikdy nepreberá – ak to chcete, zapnite to tu.',
      other: 'Vyskytol sa problém s nastaveniami.',
    },
    saveFailed: (reason) => `Nastavenia sa nepodarilo uložiť: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Kategória',
    noCategory: 'Žiadna kategória',
    manage: 'Spravovať kategórie…',
    importOld: 'Importovať starú konfiguráciu…',
    rescan: 'Načítať znova',
    cancel: 'Zrušiť',
    listLabel: 'Komiksy',
    books,
    updated: (ms, now) => `aktualizované ${ago(ms, now)}`,
    refreshing: 'aktualizuje sa…',
    stopInfo: 'Zastaviť čítanie ComicInfo (bude pokračovať pri ďalšom načítaní)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Z kníh sa čítajú série, čísla a autori (ComicInfo.xml) – ' +
      (left === null ? 'zostávajúci čas ešte nie je známy' : `zostáva ${left}`),
    scanning: (count, dirs) => `Načítava sa… ${books(count)}, ${folders(dirs)}`,
    cancelled: (count) =>
      `Načítanie zrušené – ${pick(count, {
        one: 'zatiaľ nájdená # kniha',
        few: 'zatiaľ nájdené # knihy',
        many: 'zatiaľ nájdené # knihy',
        other: 'zatiaľ nájdených # kníh',
      })}`,
    unreachable: (ms) => `Priečinok nie je dostupný – zobrazený je stav z ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# odkaz na priečinok preskočený',
        few: '# odkazy na priečinky preskočené',
        many: '# odkazu na priečinky preskočené',
        other: '# odkazov na priečinky preskočených',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# priečinok sa nedá prečítať',
        few: '# priečinky sa nedajú prečítať',
        many: '# priečinka sa nedá prečítať',
        other: '# priečinkov sa nedá prečítať',
      }),
    truncated: 'Príliš veľa kníh – zoznam sa končí pri 500 000.',
    noBooks: (exts) => `V tomto priečinku nie sú žiadne knihy typu ${exts.join(' ')}.`,
    firstStartTitle: 'Zatiaľ žiadna kategória',
    firstStartText:
      'Kategória je priečinok s komiksmi; načíta sa so všetkými podpriečinkami. Kategórií môžete pridať viac.',
    createCategory: 'Vytvoriť kategóriu…',
    useComics: (dir) => `Použiť ${dir}`,
    editCategory: 'Upraviť kategóriu…',
    configBroken: 'Súbor s kategóriami bol poškodený a bol odložený nabok.',
    serverRestarted: 'Server bol reštartovaný – obálky a strany na tejto stránke sú zastarané.',
    reload: 'Načítať znova',
    settingsProblem: 'Vyskytol sa problém s nastaveniami.',
    openSettings: 'Otvoriť nastavenia…',
  },

  grid: {
    gridLabel: 'Komiksy',
    filter: 'Filter',
    filterPlaceholder: 'Filter  (+musí  -nesmie  "za sebou")',
    filterHint:
      'Slová: aspoň jedno z nich. +slovo sa musí vyskytovať, -slovo nesmie. "viac slov" (alebo \'…\'): presne za sebou.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Vymazať filter',
    thumbSize: 'Veľkosť obálok',
    sort: 'Zoradenie',
    sortModes: {
      path: 'Priečinok a názov',
      name: 'Názov súboru',
      series: 'Séria a číslo',
      date: 'Od najnovších',
      size: 'Od najväčších',
    },
    views: { flat: 'Všetky knihy', series: 'Série', folders: 'Priečinky' },
    viewLabel: 'Zobrazenie',
    looks: { grid: 'Mriežka', shelf: 'Polica' },
    lookLabel: 'Vzhľad',
    topOf: { flat: '', series: 'Všetky série', folders: 'Všetky priečinky' },
    levelNav: 'Úroveň',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# diel', few: '# diely', many: '# dielu', other: '# dielov' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { one: '# dielu', few: '# dielov', many: '# dielu', other: '# dielov' })
          : pick(total, { one: '# knihy', few: '# kníh', many: '# knihy', other: '# kníh' });
      return `${kind === 'series' ? 'Séria' : 'Priečinok'} ${name}, ${
        count === total ? all : `${n(count)} z ${of}`
      }${read ? `, prečítané: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Akcie: ${name}`,
    openGroup: 'Otvoriť',
    readGroup: 'Čítať prvú neprečítanú',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'názov', folder: 'priečinok' },
    toTop: 'Na začiatok',
    toBottom: 'Na koniec',
    noMatch: 'Filtru nezodpovedá žiadna kniha.',
    focused: (name, pos, count) => `${name}, ${n(pos)} z ${n(count)}`,
    bookMenu: (name) => `Akcie: ${name}`,
    read: 'Čítať',
    openExternal: 'Otvoriť v predvolenej aplikácii',
    download: 'Stiahnuť',
    reveal: reveal(),
    filterSeries: 'Filtrovať sériu',
    openFolder: 'Otvoriť priečinok',
    copyPath: 'Kopírovať cestu',
    copied: 'Cesta skopírovaná.',
    notCopied: 'Cestu sa nepodarilo skopírovať – prehliadač to dovoľuje iba cez HTTPS.',
  },

  reader: {
    back: 'Späť na obálky',
    backKey: 'Esc',
    page: (page, count) => `Strana ${page} z ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Prejsť na stranu',
    loading: 'Otvára sa kniha…',
    unpacking: 'Rozbaľuje sa…',
    modeSingle: 'Jedna strana (S)',
    modeContinuous: 'Súvisle (S)',
    zoom: 'Zväčšenie',
    zoomMode: 'Režim zväčšenia',
    fitWidth: 'Prispôsobiť šírke',
    fitHeight: 'Prispôsobiť výške',
    fitPage: 'Prispôsobiť strane',
    fullSize: 'Skutočná veľkosť',
    fullSizeIcon: '1:1',
    custom: 'Vlastné zväčšenie',
    zoomSlider: 'Zobraziť posúvač zväčšenia',
    percent: (p) => `${p} %`,
    rotateLeft: 'Otočiť doľava',
    rotateRight: 'Otočiť doprava',
    toolbarPinned: 'Vždy zobraziť panel s nástrojmi',
    zoomIs: (label) => `Zväčšenie: ${label}`,
    rotated: (deg) => `Otočené o ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Sprava doľava (M)',
    mangaFromInfo: 'Sprava doľava – uvádza to sama kniha (ComicInfo) (M)',
    fullscreen: 'Celá obrazovka (F11)',
    nextBook: 'Ďalšia kniha (])',
    prevBook: 'Predchádzajúca kniha ([)',
    pageFailed: 'Táto strana sa nedá zobraziť.',
    retry: 'Skúsiť znova',
    bookFailed: 'Táto kniha sa nedá prečítať.',
    openExternal: 'Otvoriť v predvolenej aplikácii',
    download: 'Stiahnuť',
    readerLabel: (name) => `Čítačka: ${name}`,
    firstOfList: 'Toto je prvá kniha v zozname.',
    lastOfList: 'Toto je posledná kniha v zozname.',
  },

  menus: {
    menuBar: 'Ponuka',
    file: 'Súbor',
    view: 'Zobrazenie',
    category: 'Kategória',
    read: 'Čítanie',
    help: 'Pomocník',
    order: 'Zoradenie',
    zoom: 'Zväčšenie',
    paletteTitle: 'Paleta príkazov',
    palettePlaceholder: 'Zadajte príkaz…',
    paletteEmpty: 'Nezodpovedá žiadny príkaz.',
    aboutTitle: 'O aplikácii Comic Commander',
    aboutText:
      'Prehliadač komiksov CBZ, CBR, CB7, CBT a PDF – s mriežkou obálok a vstavanou čítačkou.',
    version: 'Verzia',
    platform: 'Platforma',
    license: 'Licencia',
    licenseText: 'MIT',
    components: 'Súčasti',
    componentsText:
      'Open source súčasti a ich licencie: THIRD-PARTY-NOTICES.txt (dodáva sa s aplikáciou)',
    source: 'Zdrojový kód',
    close: 'Zavrieť',
  },

  categories: {
    manageTitle: 'Správa kategórií',
    listLabel: 'Kategórie',
    untitled: '(nová kategória)',
    add: 'Pridať',
    remove: 'Odobrať',
    moveUp: 'Posunúť nahor',
    moveDown: 'Posunúť nadol',
    importOld: 'Importovať starú konfiguráciu…',
    title: 'Názov',
    titlePlaceholder: 'Ak je prázdny: názov priečinka',
    folder: 'Priečinok',
    folderPlaceholder: '/cesta/ku/komiksom alebo ~/Comics',
    folderPlaceholderWeb: 'Priečinok na serveri, napr. /comics',
    choose: 'Vybrať…',
    extensions: 'Typy súborov',
    icon: 'Ikona',
    sizes: 'Veľkosti miniatúr',
    width: 'Šírka',
    height: 'Výška',
    suffix: 'Sufix (sidecar)',
    suffixHint: 'Sufix starých súborov miniatúr vedľa kníh, napr. „_xl“ pre „Diel_xl.jpg“.',
    defaultSize: 'Predvolená',
    addSize: 'Pridať veľkosť',
    removeSize: 'Odobrať veľkosť',
    initialFilter: 'Počiatočný filter',
    initialFilterHint: 'Použije sa pri prvom otvorení kategórie.',
    empty:
      'Zatiaľ žiadna kategória. Pridajte ju alebo importujte konfiguráciu starej verzie Comic Commander.',
    save: 'Uložiť',
    cancel: 'Zrušiť',
    discardQuestion: 'Zahodiť zmeny?',
    discard: 'Zahodiť',
    keepEditing: 'Pokračovať v úpravách',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Vyberte priečinok.';
        case 'no_extension':
          return 'Vyberte aspoň jeden typ súboru.';
        case 'no_size':
          return 'Je potrebná aspoň jedna veľkosť miniatúr.';
        case 'too_many_sizes':
          return 'Najviac päť veľkostí miniatúr.';
        case 'size_out_of_range':
          return 'Veľkosti musia byť celé čísla od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufix nesmie obsahovať znaky / \\ : a môže mať najviac 20 znakov.';
      }
    },
    importTitle: 'Import starej konfigurácie',
    importIntro: (file) => `Kategórie nájdené v ${file}:`,
    importNone: 'Súbor neobsahuje žiadnu použiteľnú kategóriu.',
    importColTitle: 'Názov',
    importColFolder: 'Priečinok',
    importColTypes: 'Typy súborov',
    importColSizes: 'Veľkosti',
    importColNotes: 'Poznámky',
    importSkipped: 'Neimportované:',
    importAdd: 'Pridať vybrané',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Priečinok sa nenašiel (napriek tomu importované).';
        case 'unsupported_extension':
          return `Typ súboru ${note.detail ?? ''} nie je podporovaný.`;
        case 'duplicate':
          return 'Už existuje.';
        case 'invalid_dims':
          return `Veľkosť ${note.detail ?? ''} je mimo rozsahu 32–2000 px.`;
        case 'invalid_dir':
          return 'Cesta k priečinku nie je absolútna.';
        case 'no_extension':
          return 'Žiadny podporovaný typ súboru.';
        case 'too_many':
          return 'Bol dosiahnutý limit 50 kategórií.';
      }
    },
  },

  folders: {
    label: 'Priečinky na serveri',
    roots: 'Knižnica',
    listLabel: (path) => `Priečinky v ${path}`,
    up: 'O priečinok vyššie',
    open: 'Otvoriť',
    use: 'Použiť tento priečinok',
    close: 'Zavrieť',
    loading: 'Načítava sa…',
    empty: 'Nie sú tu žiadne priečinky.',
    truncated: 'Zobrazuje sa iba prvých 2 000 priečinkov.',
  },

  jobs: {
    thumbsTitle: 'Vytvorenie miniatúr',
    thumbsIntro:
      'Vytvorí chýbajúce obálky vo všetkých veľkostiach, aby sa mriežka posúvala bez čakania. Aplikáciu môžete ďalej používať a toto okno zavrieť.',
    scope: 'Kategórie',
    allCategories: 'Všetky kategórie',
    start: 'Spustiť',
    pause: 'Pozastaviť',
    resume: 'Pokračovať',
    cancel: 'Zrušiť',
    close: 'Zavrieť',
    again: 'Spustiť znova',
    counting: (found, existing) => `Počíta sa… chýba ${n(found)}, hotových už je ${n(existing)}`,
    progressLabel: 'Priebeh',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Vytvorené',
    skipped: 'Bez obrázka',
    errors: 'Chyby',
    elapsed: 'Uplynulo',
    remaining: 'Zostáva',
    current: 'Teraz',
    paused: 'Pozastavené',
    doneMessage: (count) =>
      pick(count, {
        one: 'Bola vytvorená # miniatúra.',
        few: 'Boli vytvorené # miniatúry.',
        many: 'Bolo vytvorenej # miniatúry.',
        other: 'Bolo vytvorených # miniatúr.',
      }),
    cancelledMessage: (count) => `Zrušené – zatiaľ vytvorené: ${n(count)}.`,
    nothingToDo: 'Všetky obálky sú už hotové.',
    errorListTitle: (count) => `Knihy s chybou (${n(count)})`,
    toolbar: (percent) => `Miniatúry ${percent} %`,
    toolbarCounting: 'Miniatúry: počíta sa…',
    menuItem: 'Vytvoriť miniatúry…',
  },

  filing: {
    title: {
      imports: 'Import nových komiksov',
      loose: 'Zoskupenie nezaradených komiksov',
      empty: 'Odstránenie prázdnych priečinkov',
      regroup: 'Preskupenie komiksov',
    },
    intro: {
      imports: 'Prejde knihy v priečinku importu a pre každú navrhne miesto.',
      loose:
        'Hľadá knihy, ktoré ležia vedľa priečinkov knižnice alebo majú pre každý diel vlastný priečinok („Godzilla 01“, „Godzilla 02“), a navrhne pre ne priečinok.',
      empty: 'Hľadá priečinky, v ktorých nie je žiadny súbor.',
      regroup:
        'Zmení usporiadanie priečinkov so sériami. Presúvajú sa celé priečinky so všetkým, čo v nich je; ich názvy zostávajú.',
    },
    nothingChanges: 'Kým to nepotvrdíte, nič sa nezmení.',
    importFolder: (dir) => `Priečinok importu: ${dir}`,
    look: 'Skontrolovať',
    lookAgain: 'Skontrolovať znova',
    lookCancelled: 'Zrušené – nič sa nezmenilo.',
    keptPlan:
      'Tento plán vznikol pred načítaním stránky. Ak chcete zahrnúť aj novšie knihy, spustite kontrolu znova.',
    step: {
      listing: 'Zostavuje sa zoznam kníh…',
      reading: 'Čítajú sa nové knihy…',
      comparing: 'Porovnáva sa s knižnicou…',
      planning: 'Vyberajú sa priečinky…',
      folders: 'Hľadajú sa prázdne priečinky…',
      filing: 'Presúva sa…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} z ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Priebeh',
    paused: 'Pozastavené',
    pause: 'Pozastaviť',
    resume: 'Pokračovať',
    cancel: 'Zrušiť',
    close: 'Zavrieť',
    nothing: {
      imports: 'V priečinku importu nie sú žiadne knihy.',
      loose: 'Všetky knihy ležia v priečinkoch knižnice.',
      empty: 'Nie sú tu žiadne prázdne priečinky.',
      regroup: 'Všetky priečinky so sériami už toto usporiadanie majú.',
    },
    layoutLabel: 'Nové priečinky',
    layout: {
      auto: 'Ako v knižnici',
      letters2: 'a/ab/Séria',
      letters1: 'a/Séria',
      series: 'Séria',
      flat: 'Bez priečinkov',
    },
    proposed: (shape) =>
      `V knižnici nie sú priečinky, z ktorých by sa dalo zistiť usporiadanie. Návrh: ${shape} – vyššie môžete vybrať iné.`,
    order: (branches) => `Rozpoznané usporiadanie: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nové exempláre kníh, ktoré už máte',
    discard: {
      delete: 'Natrvalo vymazať',
      move: 'Presunúť do priečinka duplikátov',
    },
    why: {
      new: 'Nové',
      copy: 'Už v knižnici',
      better: 'Lepšie než v knižnici',
      askCopy: 'Možno už v knižnici',
      askBranch: 'Kam patria?',
      taken: 'Tento názov tam už má iný súbor',
      noSeries: 'Z názvu sa nedá zistiť séria',
      unreadable: 'Nedajú sa prečítať',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zaujmú miesto starej knihy, ktorá sa presunie do priečinka duplikátov.',
      askCopy: 'Kým niečo nevyberiete, nič sa s nimi nestane.',
      askBranch: 'Kým niečo nevyberiete, nič sa s nimi nestane.',
      taken: 'Zostanú tam, kde sú.',
      noSeries: 'Vložte ich do priečinka s názvom série a spustite kontrolu znova.',
      unreadable: 'Zostanú tam, kde sú.',
    },
    needsDuplicates:
      'Knihy nahrádza iba server, ktorý má priečinok duplikátov (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Všetky tieto',
    pages,
    sameAs: (path) => `rovnaká ako ${path}`,
    maybeSameAs: (path) => `podobná ako ${path}`,
    whatWith: (name) => `Čo sa stane s knihou ${name}`,
    stay: 'Nechať na mieste',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nový priečinok)' : ''}`,
    discardIt: { delete: 'Vymazať', move: 'K duplikátom' },
    replaceIt: 'Nahradiť starú',
    showMore: (count) =>
      pick(count, {
        one: 'Zobraziť # ďalšiu',
        few: 'Zobraziť # ďalšie',
        many: 'Zobraziť # ďalšej',
        other: 'Zobraziť # ďalších',
      }),
    more: (count) =>
      pick(count, {
        one: '# ďalšia príde na rad pri nasledujúcej kontrole.',
        few: '# ďalšie prídu na rad pri nasledujúcej kontrole.',
        many: '# ďalšej príde na rad pri nasledujúcej kontrole.',
        other: '# ďalších príde na rad pri nasledujúcej kontrole.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: 'Obálka # knihy v knižnici nie je známa',
        few: 'Obálky # kníh v knižnici nie sú známe',
        many: 'Obálky # knihy v knižnici nie sú známe',
        other: 'Obálky # kníh v knižnici nie sú známe',
      })}: ďalší exemplár sa potom spozná iba podľa názvu. Pomôže príkaz „Vytvoriť miniatúry“.`,
    mountPoints:
      'Prázdne vyzerá aj miesto disku, ktorý práve nie je pripojený: skontrolujte, či v zozname nejaké nie je.',
    folderCount: (count) => `Prázdne, aj s prázdnymi podpriečinkami: ${folders(count)}`,
    emptyToo: 'Odstránia sa aj prázdne priečinky.',
    intoSeries: 'Do priečinka svojej série',
    merges: 'Priečinky tej istej série',
    mergesHint:
      'Ich knihy pôjdu do jedného priečinka; kniha, ktorej názov súboru je tam už obsadený, zostane na mieste.',
    nearly: 'Možno tá istá séria',
    seriesHint:
      'Vyberte knihy jednej série a zadajte jej názov: pôjdu do jej priečinka – existujúceho alebo nového.',
    seriesName: 'Názov série',
    giveSeries: 'Priradiť',
    clearSeries: 'Zrušiť priradenie',
    filterBooks: 'Filtrovať knihy',
    lastBooks: (count, when) => `Naposledy presunuté: ${books(count)}, ${when}.`,
    undoingBooks: 'Knihy sa vrátia tam, odkiaľ boli naposledy presunuté.',
    regroupHint: (command: string) =>
      `Knihy tej istej série sa tu nedávajú dokopy. Na to slúži „${command}“.`,
    areaLabel: 'Časť knižnice',
    wholeCategory: 'Celá kategória',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nové usporiadanie',
    chooseShape: 'Vyberte',
    askShape:
      'Vyberte nové usporiadanie: skôr než sa čokoľvek presunie, zobrazí sa zoznam priečinkov.',
    lastRun: (count, area, shape, when) =>
      `Naposledy presunuté: ${folders(count)}${area ? ` (${area})` : ''} do usporiadania ${shape}, ${when}.`,
    undo: 'Vrátiť späť…',
    undoing: 'Priečinky sa vrátia tam, odkiaľ boli naposledy presunuté.',
    notBack: 'Nevracať',
    nothingBack: 'Z posledného presunu sa nedá nič vrátiť.',
    filterFolders: 'Filtrovať priečinky',
    allFolders: 'Všetky',
    moveFolder: (from, to) => `Presunúť ${from} do ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tam už niečo je, takže priečinok zostane`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nie je vybraný žiadny priečinok.'
        : `Na presunutie: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Čo zostane bez zmeny',
    there: (count) =>
      pick(count, {
        one: '# priečinok už je na správnom mieste',
        few: '# priečinky už sú na správnom mieste',
        many: '# priečinka už je na správnom mieste',
        other: '# priečinkov už je na správnom mieste',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nezaradená kniha',
        few: '# nezaradené knihy',
        many: '# nezaradenej knihy',
        other: '# nezaradených kníh',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# iný priečinok',
        few: '# iné priečinky',
        many: '# iného priečinka',
        other: '# iných priečinkov',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Presunutý # priečinok so sériou.',
        few: 'Presunuté # priečinky so sériami.',
        many: 'Presunuté # priečinka so sériami.',
        other: 'Presunutých # priečinkov so sériami.',
      }),
    emptyGone: (count) => `Odstránených prázdnych priečinkov: ${n(count)}.`,
    skippedFolders: (count) => `Ponechané na mieste: ${folders(count)}`,
    unknownFolder: 'Priečinok',
    folderBecause: {
      already_exists: 'Niečo s týmto názvom tam už je.',
      not_found: 'Priečinok už neexistuje.',
      plan_expired: 'Priečinok sa od kontroly zmenil.',
      other_drive: 'Prišiel by na iný disk – priečinky sa iba presúvajú, nikdy nekopírujú.',
      move_failed: 'Priečinok sa nepodarilo presunúť.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} na zaradenie${newFolders ? ` (nové: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} na nahradenie` : '',
        stay
          ? pick(stay, {
              one: '# kniha zostane',
              few: '# knihy zostanú',
              many: '# knihy zostane',
              other: '# kníh zostane',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nový exemplár sa z priečinka importu natrvalo vymaže.',
        few: '# nové exempláre sa z priečinka importu natrvalo vymažú.',
        many: '# nového exemplára sa z priečinka importu natrvalo vymaže.',
        other: '# nových exemplárov sa z priečinka importu natrvalo vymaže.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nový exemplár sa presunie do priečinka duplikátov.',
        few: '# nové exempláre sa presunú do priečinka duplikátov.',
        many: '# nového exemplára sa presunie do priečinka duplikátov.',
        other: '# nových exemplárov sa presunie do priečinka duplikátov.',
      }),
    apply: {
      books: 'Vykonať',
      regroup: 'Presunúť priečinky',
      back: 'Presunúť späť',
      folders: (count) => `Odstrániť ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: 'Zaradená # kniha',
          few: 'Zaradené # knihy',
          many: 'Zaradené # knihy',
          other: 'Zaradených # kníh',
        }),
        replaced ? `nahradené: ${n(replaced)}` : '',
        discarded
          ? pick(discarded, {
              one: 'vyradený # exemplár',
              few: 'vyradené # exempláre',
              many: 'vyradené # exemplára',
              other: 'vyradených # exemplárov',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Odstránené: ${folders(count)}.`,
    foldersLeft: (count) => `Už nie sú prázdne, a preto zostávajú: ${folders(count)}.`,
    stopped: 'Zrušené – zvyšok zostal nedotknutý.',
    coversLeft: (count) =>
      pick(count, {
        one: '# obrázok obálky sa nepodarilo presunúť.',
        few: '# obrázky obálok sa nepodarilo presunúť.',
        many: '# obrázka obálok sa nepodarilo presunúť.',
        other: '# obrázkov obálok sa nepodarilo presunúť.',
      }),
    skipped: (count) => `Ponechané na mieste: ${books(count)}`,
    unknownBook: 'Kniha',
    skippedBecause: {
      already_exists: 'Súbor s týmto názvom tam už je.',
      duplicate_changed: 'Súbor sa od kontroly zmenil alebo to predsa len nie je kópia.',
      other_drive: 'Je na inom disku – súbory sa iba presúvajú, nikdy nekopírujú.',
    },
    toolbar: (percent) => (percent === null ? 'Zaraďovanie…' : `Zaraďovanie ${percent} %`),
  },

  duplicates: {
    find: 'Nájsť duplikáty…',
    findTitle: 'Hľadanie duplikátov',
    intro: (category) =>
      `Hľadá v kategórii „${category}“ knihy, ktoré tam sú dvakrát: rovnaký súbor, rovnaký diel v inom skene, súbore alebo formáte, alebo rovnaký názov.`,
    noCategory: 'Najprv otvorte kategóriu s knihami.',
    stages: 'Čo hľadať',
    stageIdentical: 'Totožné súbory (vždy)',
    stageSimilar: 'Rovnaké prvé strany v inom súbore alebo formáte',
    stageScan: 'Rovnaký diel v inom skene – porovná všetky strany pravdepodobných zhôd',
    stageName: 'Rovnaký názov (Diel 01 / Diel 1) – návrh, ktorý potvrdíte',
    markSimilar:
      'Exempláre s rovnakými stranami hneď označiť na odstránenie (inak iba totožné súbory – ostatné potvrdíte v každej skupine)',
    markScan:
      'Označiť aj iný sken rovnakého dielu, ak sa zhoduje aspoň 90 % strán (iba v tom istom priečinku najvyššej úrovne, nikdy ten s väčšími stranami; čiernobiela alebo inojazyčná verzia môže vyzerať rovnako)',
    scope: 'Kde hľadať',
    scopeAll: (count) => `V celej kategórii (${books(count)})`,
    scopePart: (name, count) => `Iba v „${name}“ (${books(count)})`,
    threshold: 'Ako veľmi sa musia podobať prvé strany',
    thresholds: { strict: 'Veľmi podobné', normal: 'Normálne', loose: 'Približne' },
    rulesTitle: 'Ktorý exemplár zostane',
    rulesHint: 'Zhora nadol: rozhodne prvé pravidlo, ktoré exempláre odlíši.',
    rule: {
      complete: 'Nechýba žiadna strana',
      noCopyName: 'Názov bez slova „kópia“',
      nameStyle: 'Uprednostnený zápis názvu',
      format: 'Uprednostnený formát',
      resolution: 'Väčšie strany (od 15 %)',
      noExtras: 'Žiadne strany navyše na začiatku alebo na konci',
      pages: 'Viac strán',
      shortestPath: 'Kratšia cesta',
      largerFile: 'Väčší súbor',
      newest: 'Najnovší',
      oldest: 'Najstarší',
      hasComicInfo: 'S ComicInfo',
      sameBytes: 'Prvý z totožných súborov',
      preferred: 'Ten z knižnice',
    },
    nameStyle: 'Zápis názvov',
    nameStyles: {
      underscores: 'S podčiarkovníkmi (Asterix_01)',
      spaces: 'S medzerami (Asterix 01)',
    },
    ruleUp: (name) => `Posunúť „${name}“ nahor`,
    ruleDown: (name) => `Posunúť „${name}“ nadol`,
    formatOrder: 'Formáty, od uprednostneného',
    formatUp: (name) => `Viac uprednostniť ${name}`,
    start: 'Hľadať',
    again: 'Hľadať znova',
    pause: 'Pozastaviť',
    resume: 'Pokračovať',
    cancel: 'Zrušiť',
    close: 'Zavrieť',
    show: (count) =>
      pick(count, {
        one: 'Zobraziť # skupinu',
        few: 'Zobraziť # skupiny',
        many: 'Zobraziť # skupiny',
        other: 'Zobraziť # skupín',
      }),
    phase: {
      listing: 'Zostavuje sa zoznam kníh…',
      hashing: 'Porovnávajú sa súbory…',
      fingerprinting: 'Porovnávajú sa prvé strany…',
      scanning: 'Porovnávajú sa všetky strany pravdepodobných zhôd…',
      grouping: 'Triedia sa výsledky…',
    },
    starting: 'Spúšťa sa…',
    progressLabel: 'Priebeh',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pozastavené',
    none: 'Nenašli sa žiadne duplikáty.',
    found: (g, b) => `Nájdené: ${groups(g)}, ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`bez kontroly obsahu ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`neotvorené: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['iné skeny sa nehľadali'] : []),
        ...(left.scanning ? [`bez porovnania po stranách ${books(left.scanning)}`] : []),
      ];
      return `Hľadanie bolo zrušené – výsledok nie je úplný${parts.length ? `: ${parts.join(', ')}` : ''}. Nové hľadanie nadviaže tam, kde sa toto skončilo.`;
    },
    duration: (time) => `Trvanie ${time}`,
    times: (no, of, time, left) =>
      `Fáza ${n(no)} / ${n(of)} · Trvanie ${time}${left === null ? '' : ` · v tejto fáze zostáva ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'menej ako minúta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `asi ${m} min` : m === 0 ? `asi ${h} h` : `asi ${h} h ${m} min`;
    },
    truncatedNote: 'Viac ako 200 000 kníh – zvyšok sa neprehľadal.',
    notComparable: (count) =>
      `Podľa strán sa nepodarilo porovnať ${booksAcc(count)} (jednofarebná titulná strana).`,
    scanNotComparable: (count) =>
      `Po jednotlivých stranách sa nepodarilo porovnať ${booksAcc(count)} (menej ako 5 strán, príliš veľké alebo poškodené).`,
    failedBooks: (count) => `Nepodarilo sa prečítať ${booksAcc(count)}.`,
    cachePartly:
      'Nepodarilo sa uložiť všetko, čo hľadanie prečítalo – nabudúce sa niektoré knihy budú čítať znova.',
    cacheNone: 'Nepodarilo sa uložiť, čo hľadanie prečítalo – nabudúce začne od začiatku.',
    toolbarDone: (g) => `Duplikáty: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikáty…'
        : `Duplikáty ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikáty · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} na odstránenie (${groups(from)}, ${bytes(size)})`,
    suggested: (count) => `${n(count)} na rozhodnutie`,
    groupPlan: (remove, open) =>
      `1 zostane, ${n(remove)} na odstránenie${open ? `, ${n(open)} na rozhodnutie` : ''}`,
    undecided: (count) => `nerozhodnuté: ${n(count)}`,
    groupsLabel: 'Skupiny',
    copiesLabel: (pos, count, kind) => `Skupina ${n(pos)} z ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'rozhodnuté',
    groupUndecided: 'nerozhodnuté',
    groupNothing: 'nič na odstránenie',
    groupShown: 'len pre informáciu',
    onlyShown: (count) => `${n(count)} len pre informáciu`,
    kind: {
      identical: 'totožné',
      scan: 'rovnaký diel',
      similar: 'rovnaké prvé strany',
      contained: 'jedna v druhej',
      partial: 'čiastočne rovnaké',
      name: 'rovnaký názov',
    },
    state: {
      keep: 'Zostane',
      remove: 'Na odstránenie',
      suggested: 'Kópia? – rozhodnutie je na vás',
      same: 'Rovnaký súbor (iný názov)',
      open: 'Nerozhodnuté',
      shown: 'Nie je to kópia – len pre informáciu',
    },
    reason: (rule) => `dôvod: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vaša voľba',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `vnútri je to ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} na stranu`,
    brokenPages: (count) =>
      pick(count, {
        one: '# strana sa nedá prečítať',
        few: '# strany sa nedajú prečítať',
        many: '# strany sa nedá prečítať',
        other: '# strán sa nedá prečítať',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medián)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % strán je aj v ${name === null ? 'ponechanom exemplári' : `„${name}“`}`,
    containedIn: (name) => `obsiahnuté v „${name}“`,
    contains: (name) => `obsahuje „${name}“`,
    samePages: 'všetky strany rovnaké',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} iba tu, ${AT[at]}`
        : mine === 0
          ? `${AT[at]} tu ${pick(theirs, {
              one: 'chýba # strana',
              few: 'chýbajú # strany',
              many: 'chýba # strany',
              other: 'chýba # strán',
            })}`
          : mine === theirs
            ? `${AT[at]} sa ${pick(mine, {
                one: 'líši # strana',
                few: 'líšia # strany',
                many: 'líši # strany',
                other: 'líši # strán',
              })}`
            : `${pages(mine)} tu, ${n(theirs)} tam, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'a # ďalší rozdiel',
        few: 'a # ďalšie rozdiely',
        many: 'a # ďalšieho rozdielu',
        other: 'a # ďalších rozdielov',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'vzor na porovnanie' : `odchýlka ${d} zo 64`),
    links: (count) =>
      pick(count, {
        one: '# názov tohto súboru',
        few: '# názvy tohto súboru',
        many: '# názvu tohto súboru',
        other: '# názvov tohto súboru',
      }),
    keepThis: 'Ponechať tento',
    mark: 'Odstrániť',
    unmark: 'Neodstraňovať',
    read: 'Čítať',
    applyRules: 'Použiť pravidlá',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Upratať…' : `Upratať ${copies(count)} (${groups(from)}, ${bytes(size)})…`,
    more: 'Viac…',
    less: 'Menej',
    advanced: 'Rozšírené: čo hľadať a ktorý exemplár zostane',
    script: 'Exportovať skript…',
    rules: 'Pravidlá…',
    help: 'Enter exemplár ponechá, medzerník ho označí, Delete uprace označené.',
    webNote:
      'Enter exemplár ponechá, medzerník ho označí. Tento server nemá priečinok duplikátov: exportujte skript a spustite ho sami alebo priečinok určte (príručka k serveru, „Cleaning up duplicates“).',
    empty: 'Žiadne ďalšie duplikáty.',
    dedupeTitle: { trash: 'Upratanie duplikátov', move: 'Presun do priečinka duplikátov' },
    wayLegend: 'Kam',
    wayTrash: 'Do koša',
    wayMove: 'Do priečinka duplikátov',
    wayFolder: (path) => `Priečinok: ${path}`,
    wayNoFolder: 'Zatiaľ nie je vybraný žiadny priečinok.',
    wayFolderHint:
      'Prázdny priečinok na tom istom disku. Cesta vnútri kategórie sa zachová, načítanie tento priečinok vynecháva a vyprázdňujete ho sami.',
    chooseFolder: 'Vybrať priečinok…',
    onlyCertain: (count) =>
      `Nezahrnuté: ${books(count)} – server presúva iba exempláre, v ktorých sa zhoduje každý bajt alebo všetky strany.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# obrázok obálky vedľa nich sa nepodarilo presunúť.',
        few: '# obrázky obálok vedľa nich sa nepodarilo presunúť.',
        many: '# obrázka obálok vedľa nich sa nepodarilo presunúť.',
        other: '# obrázkov obálok vedľa nich sa nepodarilo presunúť.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} (${groups(g)}, ${bytes(size)}) sa ${pick(count, { one: 'presunie', few: 'presunú', many: 'presunie', other: 'presunie' })} ${TO[way]} aj s obrázkami obálok, ktoré ležia vedľa. Každá sa tesne predtým ešte raz skontroluje – súbor, ktorý sa od hľadania zmenil, zostane.`,
    dedupeKeep: 'zostane',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# skupina bez rozhodnutia zostane bez zmeny.',
        few: '# skupiny bez rozhodnutia zostanú bez zmeny.',
        many: '# skupiny bez rozhodnutia zostane bez zmeny.',
        other: '# skupín bez rozhodnutia zostane bez zmeny.',
      }),
    dedupePartial:
      'Hľadanie bolo zrušené: medzi knihami, na ktoré sa nedostalo, môže byť lepší exemplár.',
    dedupeConfirm: (count, way) => `Presunúť ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `${way === 'trash' ? 'Do koša' : 'Do priečinka duplikátov'} sa nič nepresunulo.`
        : `${pick(count, {
            one: 'Presunutá # kniha',
            few: 'Presunuté # knihy',
            many: 'Presunuté # knihy',
            other: 'Presunutých # kníh',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Zrušené – zvyšok zostáva tam, kde je.',
    dedupeSkipped: (count) => `Ponechané na mieste (${books(count)}):`,
    scriptTitle: 'Export upratovacieho skriptu',
    scriptIntro: (count, size) =>
      `Skript pre shell (${copies(count)}, ${bytes(size)}), ktorý si prečítate a sami spustíte tam, kde knižnica leží – Comic Commander ho nikdy nespúšťa. Pred každým krokom súbory znova skontroluje.`,
    scriptAction: 'Čo skript urobí',
    scriptMove: 'Presunie exempláre do priečinka',
    scriptDelete: 'Exempláre natrvalo vymaže',
    scriptTarget: 'Priečinok na exempláre',
    scriptTargetHint:
      'Prázdny alebo už na to predtým použitý; zadajte cestu, ktorá platí tam, kde skript pobeží.',
    scriptReplace: 'Nahradiť začiatok ciest',
    scriptReplaceHint:
      'Keď má knižnica tam, kde skript pobeží, inú cestu – v kontajneri /comics, na hostiteľovi /mnt/user/Comics.',
    scriptFrom: 'Začiatok tu',
    scriptTo: 'Začiatok tam',
    scriptPreview: 'Prvé kroky',
    scriptPreviewing: 'Vytvára sa náhľad…',
    scriptMaking: 'Vytvára sa skript…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# cesta sa začína inak a zostane bez zmeny.',
        few: '# cesty sa začínajú inak a zostanú bez zmeny.',
        many: '# cesty sa začína inak a zostane bez zmeny.',
        other: '# ciest sa začína inak a zostane bez zmeny.',
      }),
    scriptLeftOut: (count) =>
      `Vynechané: ${copies(count)} – názvy s riadiacimi znakmi nemôžu byť v skripte.`,
    scriptSave: 'Uložiť…',
    scriptDownload: 'Stiahnuť',
    scriptStore: 'Uložiť na server',
    scriptCopy: 'Kopírovať',
    scriptSaved: (name) => `Uložené: ${name}. Spustíte ho príkazom: sh <súbor>`,
    scriptStored: (path) =>
      `Uložené: ${path} – to je cesta v kontajneri; na hostiteľovi hľadajte v priečinku pripojenom ako /config. Tam ho spustíte príkazom: sh <súbor>`,
    scriptCopied: 'Skopírované.',
    scriptNotCopied: 'Kopírovanie sa nepodarilo – použite súbor.',
  },
};

export default texts;
