import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('cs');

const books = (count: number) =>
  pick(count, { one: '# kniha', few: '# knihy', many: '# knihy', other: '# knih' });
/** „ponechat 1 knihu“. */
const booksAcc = (count: number) =>
  pick(count, { one: '# knihu', few: '# knihy', many: '# knihy', other: '# knih' });
const folders = (count: number) =>
  pick(count, { one: '# složka', few: '# složky', many: '# složky', other: '# složek' });
/** „odstranit 1 složku“. */
const foldersAcc = (count: number) =>
  pick(count, { one: '# složku', few: '# složky', many: '# složky', other: '# složek' });
const pages = (count: number) =>
  pick(count, { one: '# strana', few: '# strany', many: '# strany', other: '# stran' });
const groups = (count: number) =>
  pick(count, { one: '# skupina', few: '# skupiny', many: '# skupiny', other: '# skupin' });
const copies = (count: number) =>
  pick(count, {
    one: '# exemplář',
    few: '# exempláře',
    many: '# exempláře',
    other: '# exemplářů',
  });

const TO = { trash: 'do koše', move: 'do složky duplikátů' };
const AT = { start: 'na začátku', middle: 'uprostřed', end: 'na konci' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Zobrazit ve Finderu';
    case 'explorer':
      return 'Zobrazit v Průzkumníku';
    default:
      return 'Zobrazit ve správci souborů';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'právě teď';
  if (s < 3600) return `před ${n(Math.floor(s / 60))} min`;
  if (s < 86400) return `před ${n(Math.floor(s / 3600))} h`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategorie ${i + 1}`]),
    ),
    'app.palette': 'Paleta příkazů…',
    'app.manageCategories': 'Spravovat kategorie…',
    'app.importConfig': 'Importovat starou konfiguraci…',
    'app.generateThumbs': 'Vytvořit miniatury…',
    'app.findDuplicates': 'Najít duplikáty…',
    'app.showDuplicates': 'Zobrazit duplikáty',
    'app.importBooks': 'Importovat nové komiksy…',
    'app.groupBooks': 'Seskupit nezařazené komiksy…',
    'app.regroupBooks': 'Přeskupit komiksy…',
    'app.removeEmptyFolders': 'Odstranit prázdné složky…',
    'app.settings': 'Nastavení…',
    'app.defaultApp': 'Nastavit jako výchozí aplikaci pro komiksy…',
    'app.about': 'O aplikaci Comic Commander',
    'app.quit': 'Ukončit',
    'app.rescan': 'Znovu načíst kategorii',
    'app.focusMenu': 'Řádek nabídek',
    'view.focusFilter': 'Filtr',
    'view.mode.flat': 'Zobrazení: všechny knihy',
    'view.mode.series': 'Zobrazení: série',
    'view.mode.folders': 'Zobrazení: složky',
    'view.look.grid': 'Vzhled: mřížka',
    'view.look.shelf': 'Vzhled: police',
    'view.look.toggle': 'Přepnout mřížku / polici',
    'view.sizeUp': 'Větší obálky',
    'view.sizeDown': 'Menší obálky',
    'view.sort.path': 'Řazení: složka a název',
    'view.sort.name': 'Řazení: název souboru',
    'view.sort.series': 'Řazení: série a číslo',
    'view.sort.date': 'Řazení: od nejnovějších',
    'view.sort.size': 'Řazení: od největších',
    'view.toTop': 'Na začátek',
    'view.toBottom': 'Na konec',
    'grid.left': 'Kurzor doleva',
    'grid.right': 'Kurzor doprava',
    'grid.up': 'Kurzor nahoru',
    'grid.down': 'Kurzor dolů',
    'grid.pageUp': 'O obrazovku nahoru',
    'grid.pageDown': 'O obrazovku dolů',
    'grid.home': 'První kniha',
    'grid.end': 'Poslední kniha',
    'grid.read': 'Číst',
    'grid.menu': 'Akce s knihou…',
    'grid.escape': 'Vymazat filtr',
    'grid.levelUp': 'O úroveň výš',
    'book.openExternal': 'Otevřít ve výchozí aplikaci',
    'book.download': 'Stáhnout',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtrovat sérii',
    'book.openFolder': 'Otevřít složku',
    'book.copyPath': 'Kopírovat cestu',
    'reader.next': 'Další strana',
    'reader.prev': 'Předchozí strana',
    'reader.right': 'Strana vpravo',
    'reader.left': 'Strana vlevo',
    'reader.first': 'První strana',
    'reader.last': 'Poslední strana',
    'reader.rightEnd': 'Poslední strana vpravo',
    'reader.leftEnd': 'Poslední strana vlevo',
    'reader.toggleMode': 'Jedna strana / souvisle',
    'reader.zoom.width': 'Přizpůsobit šířce',
    'reader.zoom.height': 'Přizpůsobit výšce',
    'reader.zoom.page': 'Přizpůsobit straně',
    'reader.zoom.full': 'Skutečná velikost',
    'reader.zoom.next': 'Další režim zvětšení',
    'reader.zoom.prev': 'Předchozí režim zvětšení',
    'reader.zoomIn': 'Zvětšit',
    'reader.zoomOut': 'Zmenšit',
    'reader.toggleZoomSlider': 'Zobrazit posuvník zvětšení',
    'reader.rotateLeft': 'Otočit doleva',
    'reader.rotateRight': 'Otočit doprava',
    'reader.toggleToolbar': 'Vždy zobrazit panel nástrojů',
    'reader.toggleRtl': 'Zprava doleva (manga)',
    'reader.fullscreen': 'Celá obrazovka',
    'reader.nextBook': 'Další kniha',
    'reader.prevBook': 'Předchozí kniha',
    'reader.close': 'Zpět na obálky',
  },

  errors: {
    not_found: 'Složka neexistuje.',
    permission_denied: 'Přístup byl odepřen.',
    not_a_directory: 'Toto není složka.',
    invalid_path: 'Zadejte absolutní cestu (nebo cestu začínající znakem ~).',
    no_home_directory: 'Nepodařilo se zjistit vaši domovskou složku.',
    io: 'Složku se nepodařilo přečíst.',
    invalid_categories: 'Kategorie se nepodařilo uložit – zkontrolujte prosím zadané údaje.',
    invalid_legacy_config: 'Tento soubor není konfigurací staré verze Comic Commander.',
    unknown_category: 'Tato kategorie už neexistuje.',
    archive_error: 'Kniha je poškozená nebo má formát, který nelze přečíst.',
    archive_too_large: 'Kniha je příliš velká na to, aby se dala bezpečně přečíst.',
    archive_encrypted: 'Kniha je zašifrovaná.',
    unsupported_format: 'Tento formát knihy zatím není podporován.',
    unsupported_image: 'Obrázek nelze přečíst.',
    no_image: 'Kniha neobsahuje žádný obrázek.',
    timeout: 'Čtení knihy trvalo příliš dlouho.',
    busy: 'Právě probíhá příliš mnoho úloh – zkuste to prosím znovu.',
    unknown_book: 'Kniha už není v seznamu – načtěte kategorii znovu.',
    program_not_found: 'Správce souborů se nepodařilo spustit.',
    job_running: 'Tato úloha už běží.',
    invalid_menu: 'Nabídku se nepodařilo sestavit.',
    outside_library: 'Složka musí být v knihovně serveru.',
    invalid_settings: 'Tento soubor neobsahuje exportovaná nastavení aplikace Comic Commander.',
    duplicate_changed:
      'Soubor se od hledání změnil, nebo to přece jen není přesná kopie – zůstal na svém místě.',
    trash_failed: 'Soubor se nepodařilo přesunout do koše.',
    already_exists: 'Ve složce duplikátů už je soubor s tímto názvem.',
    other_drive:
      'Složka duplikátů je na jiném disku – soubory se pouze přesouvají, nikdy nekopírují.',
    read_only: 'Knihovna je jen pro čtení: nic nelze přesunout.',
    move_failed: 'Soubor se nepodařilo přesunout.',
    invalid_move_dir:
      'Do této složky nelze ukládat duplikáty. Vyberte prázdnou složku (nebo tu dosavadní), která není kategorií a žádnou neobsahuje.',
    invalid_import_dir:
      'Složku importu na serveru nelze použít: musí existovat, musí se do ní dát zapisovat a nesmí obsahovat žádnou kategorii.',
    plan_expired: 'Tento plán už neplatí – spusťte kontrolu znovu.',
    old_set_aside:
      'Stará kniha je ve složce duplikátů: nová nemohla zaujmout její místo a starou se nepodařilo vrátit zpět.',
    moved_partly:
      'Podařilo se přesunout jen část složky: zbytek je stále na původním místě. Podívejte se na obě.',
    exports_full: 'Složka pro skripty na serveru je plná – odstraňte z ní staré skripty.',
    export_too_large: 'Skript by byl příliš velký. Nejprve ukliďte část exemplářů.',
    invalid_export: 'Zadejte absolutní cesty, například /mnt/user/Comics.',
    backend_unavailable: 'Program na pozadí neodpovídá.',
    unknown: 'Něco se pokazilo.',
  },

  settings: {
    title: 'Nastavení',
    search: 'Hledat v nastavení',
    searchPlaceholder: 'Hledat…',
    sectionsLabel: 'Oddíly',
    sections: {
      general: 'Obecné',
      grid: 'Obálky',
      reader: 'Čtečka',
      thumbs: 'Miniatury',
      storage: 'Mezipaměť',
      file: 'Export a import',
    },
    results: (count) =>
      pick(count, {
        one: 'Nalezeno # nastavení',
        few: 'Nalezena # nastavení',
        many: 'Nalezeno # nastavení',
        other: 'Nalezeno # nastavení',
      }),
    noResults: 'Žádné nastavení neodpovídá.',
    labels: {
      'general.language': 'Jazyk',
      'appearance.theme': 'Barevné schéma',
      'grid.titles': 'Zobrazovat název souboru pod každou obálkou',
      'grid.look': 'Vzhled nové kategorie',
      'grid.size': 'Velikost obálek v nové kategorii',
      'reader.mode': 'Strany',
      'reader.zoom': 'Zvětšení',
      'reader.rtl': 'Číst zprava doleva (manga)',
      'reader.preload': 'Strany načítané předem',
      'reader.zoomSlider': 'Zobrazit posuvník zvětšení',
      'reader.toolbarPinned': 'Vždy zobrazit panel nástrojů',
      'thumbs.auto': 'Po každém načtení vytvořit chybějící obálky',
      'thumbs.threads': 'Počet vláken při vytváření miniatur',
      'covers.readSidecars': 'Používat miniatury uložené vedle knih',
      'covers.writeSidecars': 'Ukládat nové obálky vedle knih',
      'covers.cacheLimitMb': 'Mezipaměť obálek, nejvýše (MB)',
      'reader.cacheLimitMb': 'Rozbalené strany, nejvýše (MB)',
    },
    hints: {
      'general.language': 'Změní se hned, bez restartu.',
      'appearance.theme':
        'Tmavé je schéma staré verze Comic Commander; Papír a Tuš jsou dělané pro komiksy.',
      'grid.titles': '',
      'grid.look': 'Kategorie, kterou jste už otevřeli, si ponechá svůj vzhled.',
      'grid.size': 'Kategorie, kterou jste už otevřeli, si ponechá svou velikost.',
      'reader.mode': 'Jedna strana po druhé, nebo všechny strany pod sebou.',
      'reader.zoom': 'Čemu čtečka přizpůsobí stranu. Pamatuje si, co si v ní vyberete.',
      'reader.rtl': 'Knihy, které to mají uvedeno v ComicInfo, se čtou zprava doleva vždy.',
      'reader.preload': 'S více stranami se listuje rychleji, ale spotřebuje se více paměti.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto': 'Běží tiše na pozadí; vypnutí šetří baterii a nebudí uspaný NAS.',
      'thumbs.threads':
        '0 zvolí počet vhodný pro tento počítač (nejvýše 4). Vyšší hodnota vytváří tolik obálek najednou; potřebuje více paměti a na jediném pevném disku může být pomalejší.',
      'covers.readSidecars':
        'Soubory jako „Díl.jpg“ nebo „Díl_xl.jpg“, které tam uložila stará verze Comic Commander.',
      'covers.writeSidecars':
        'Ve výchozím stavu vypnuto: Comic Commander do vašich složek s komiksy nic nezapisuje. Po zapnutí se každá nová obálka uloží i vedle své knihy („Díl.cbz.jpg“) – existující soubory se nikdy nenahrazují.',
      'covers.cacheLimitMb': 'Když se mezipaměť zaplní, mažou se nejdřív nejstarší obálky.',
      'reader.cacheLimitMb': 'Strany z knih 7z a RAR (solid) se pro čtení jednou rozbalí.',
    },
    options: {
      'general.language': { system: 'Podle systému' },
      'appearance.theme': {
        dark: 'Tmavé',
        light: 'Světlé',
        system: 'Podle systému',
        paper: 'Papír',
        ink: 'Tuš',
      },
      'grid.look': { grid: 'Mřížka', shelf: 'Police' },
      'grid.size': {
        category: 'Výchozí pro kategorii',
        smallest: 'Nejmenší',
        largest: 'Největší',
      },
      'reader.mode': { single: 'Jedna strana', continuous: 'Souvisle' },
      'reader.zoom': {
        width: 'Přizpůsobit šířce',
        height: 'Přizpůsobit výšce',
        page: 'Přizpůsobit straně',
        full: 'Skutečná velikost',
        custom: 'Vlastní zvětšení',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'změněno',
    resetSection: 'Obnovit výchozí v tomto oddílu',
    resetAll: 'Obnovit všechna nastavení',
    resetAllQuestion: 'Vrátit všechna nastavení na výchozí hodnoty?',
    reset: 'Obnovit',
    cancel: 'Zrušit',
    close: 'Zavřít',
    usageTitle: 'Obsazeno',
    usageLoading: 'Zjišťuje se…',
    coverUsage: (files, size) =>
      `Obálky: ${pick(files, { one: '# soubor', few: '# soubory', many: '# souboru', other: '# souborů' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Rozbalené strany: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Vymazat mezipaměť obálek',
    clearPages: 'Vymazat rozbalené strany',
    cleared: 'Mezipaměť byla vymazána.',
    clearFailed: 'Mezipaměť se nepodařilo vymazat.',
    clearWhileJob: 'Teď ne – právě se vytvářejí miniatury.',
    defaultAppTitle: 'Výchozí aplikace pro komiksy',
    defaultAppIntroDirect:
      'Otevírat soubory s komiksy (.cbz, .cbr, .cb7, .cbt) dvojitým kliknutím přímo v aplikaci Comic Commander.',
    defaultAppIntroWindows:
      'Zaregistrovat Comic Commander pro soubory s komiksy (.cbz, .cbr, .cb7, .cbt). Pokud už systém Windows některý formát přiřadil jiné aplikaci, otevře se Nastavení Windows, kde změnu potvrdíte.',
    defaultAppUnavailable:
      'Výchozí aplikaci lze nastavit jen v nainstalované verzi (ne v místním vývojovém sestavení).',
    defaultAppFormatsLabel: 'Formáty komiksů',
    defaultAppLoading: 'Zjišťuje se současná výchozí aplikace…',
    defaultAppLoadFailed: 'Současnou výchozí aplikaci se nepodařilo zjistit.',
    defaultAppIsDefault: 'Výchozí aplikace',
    defaultAppOther: (app) => `Nyní: ${app}`,
    defaultAppNotDefault: 'Nenastaveno',
    defaultAppUnknown: 'Neznámá',
    defaultAppAllSet: 'Comic Commander je výchozí aplikací pro všechny formáty komiksů.',
    defaultAppApplyAll: 'Nastavit pro všechny formáty komiksů',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Nastavit pro # vybraný formát',
        few: 'Nastavit pro # vybrané formáty',
        many: 'Nastavit pro # vybraného formátu',
        other: 'Nastavit pro # vybraných formátů',
      }),
    defaultAppOpenSettings: 'Nastavit v Nastavení Windows…',
    defaultAppSelectAll: 'Vybrat vše',
    defaultAppRefresh: 'Zkontrolovat znovu',
    defaultAppApplied: 'Comic Commander je nyní výchozí aplikací pro vybrané formáty komiksů.',
    defaultAppOpenedSettings:
      'Zaregistrováno. Potvrďte formáty komiksů v Nastavení Windows – po návratu se stav aktualizuje.',
    defaultAppCancelled: 'Zrušeno – výchozí aplikace se nezměnila.',
    defaultAppPartial: (failed) => `Některé formáty se nepodařilo změnit (${failed}).`,
    defaultAppFailed: (reason) => `Výchozí aplikaci se nepodařilo nastavit: ${reason}`,
    fileIntro:
      'Všechna nastavení v jednom souboru – k uschování nebo k přenesení na jiný počítač. Kategorie a rozečtená místa v něm nejsou.',
    fileIntroWeb:
      'Všechna nastavení v jednom souboru. V prohlížeči patří jazyk, barvy a čtečka k tomuto zařízení, limity mezipaměti k serveru.',
    export: 'Exportovat…',
    import: 'Importovat…',
    exported: (name) => `Uloženo jako ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Převzato # nastavení.',
        few: 'Převzata # nastavení.',
        many: 'Převzato # nastavení.',
        other: 'Převzato # nastavení.',
      }),
    importReplaces: 'Import nahradí současná nastavení.',
    chooseFile: 'Soubor s nastavením',
    warning: {
      broken: (file) =>
        `Soubor s nastavením byl poškozený a byl odložen stranou${file ? ` (${file})` : ''}. Platí výchozí hodnoty.`,
      unreadable: 'Nastavení se nepodařilo přečíst. Změny se neukládají.',
      newer_version: 'Nastavení pochází z novější verze. Změny se neukládají.',
      invalid_value: (key) => `Neplatná hodnota byla vynechána (${key}).`,
      unknown_dropped: 'Neznámé nastavení bylo vynecháno.',
      not_imported:
        '„Ukládat nové obálky vedle knih“ se ze souboru nikdy nepřebírá – pokud to chcete, zapněte to zde.',
      other: 'Vyskytl se problém s nastavením.',
    },
    saveFailed: (reason) => `Nastavení se nepodařilo uložit: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Kategorie',
    noCategory: 'Žádná kategorie',
    manage: 'Spravovat kategorie…',
    importOld: 'Importovat starou konfiguraci…',
    rescan: 'Načíst znovu',
    cancel: 'Zrušit',
    listLabel: 'Komiksy',
    books,
    updated: (ms, now) => `aktualizováno ${ago(ms, now)}`,
    refreshing: 'aktualizuje se…',
    stopInfo: 'Zastavit čtení ComicInfo (bude pokračovat při příštím načtení)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Z knih se čtou série, čísla a autoři (ComicInfo.xml) – ' +
      (left === null ? 'zbývající čas zatím není znám' : `zbývá ${left}`),
    scanning: (count, dirs) => `Načítání… ${books(count)}, ${folders(dirs)}`,
    cancelled: (count) =>
      `Načítání zrušeno – ${pick(count, {
        one: 'zatím nalezena # kniha',
        few: 'zatím nalezeny # knihy',
        many: 'zatím nalezeno # knihy',
        other: 'zatím nalezeno # knih',
      })}`,
    unreachable: (ms) => `Složka není dostupná – zobrazen je stav z ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# odkaz na složku přeskočen',
        few: '# odkazy na složky přeskočeny',
        many: '# odkazu na složky přeskočeno',
        other: '# odkazů na složky přeskočeno',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# složku nelze přečíst',
        few: '# složky nelze přečíst',
        many: '# složky nelze přečíst',
        other: '# složek nelze přečíst',
      }),
    truncated: 'Příliš mnoho knih – seznam končí u 500 000.',
    noBooks: (exts) => `V této složce nejsou žádné knihy typu ${exts.join(' ')}.`,
    firstStartTitle: 'Zatím žádná kategorie',
    firstStartText:
      'Kategorie je složka s komiksy; načítá se se všemi podsložkami. Kategorií můžete přidat více.',
    createCategory: 'Vytvořit kategorii…',
    useComics: (dir) => `Použít ${dir}`,
    editCategory: 'Upravit kategorii…',
    configBroken: 'Soubor s kategoriemi byl poškozený a byl odložen stranou.',
    serverRestarted: 'Server byl restartován – obálky a strany na této stránce jsou zastaralé.',
    reload: 'Načíst znovu',
    settingsProblem: 'Vyskytl se problém s nastavením.',
    openSettings: 'Otevřít nastavení…',
  },

  grid: {
    gridLabel: 'Komiksy',
    filter: 'Filtr',
    filterPlaceholder: 'Filtr  (+musí  -nesmí  "za sebou")',
    filterHint:
      'Slova: aspoň jedno z nich. +slovo se musí vyskytovat, -slovo nesmí. "více slov" (nebo \'…\'): přesně za sebou.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Vymazat filtr',
    thumbSize: 'Velikost obálek',
    sort: 'Řazení',
    sortModes: {
      path: 'Složka a název',
      name: 'Název souboru',
      series: 'Série a číslo',
      date: 'Od nejnovějších',
      size: 'Od největších',
    },
    views: { flat: 'Všechny knihy', series: 'Série', folders: 'Složky' },
    viewLabel: 'Zobrazení',
    looks: { grid: 'Mřížka', shelf: 'Police' },
    lookLabel: 'Vzhled',
    topOf: { flat: '', series: 'Všechny série', folders: 'Všechny složky' },
    levelNav: 'Úroveň',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# díl', few: '# díly', many: '# dílu', other: '# dílů' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { one: '# dílu', few: '# dílů', many: '# dílu', other: '# dílů' })
          : pick(total, { one: '# knihy', few: '# knih', many: '# knihy', other: '# knih' });
      return `${kind === 'series' ? 'Série' : 'Složka'} ${name}, ${
        count === total ? all : `${n(count)} z ${of}`
      }${read ? `, přečteno ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Akce: ${name}`,
    openGroup: 'Otevřít',
    readGroup: 'Číst první nepřečtenou',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'název', folder: 'složka' },
    toTop: 'Na začátek',
    toBottom: 'Na konec',
    noMatch: 'Filtru neodpovídá žádná kniha.',
    focused: (name, pos, count) => `${name}, ${n(pos)} z ${n(count)}`,
    bookMenu: (name) => `Akce: ${name}`,
    read: 'Číst',
    openExternal: 'Otevřít ve výchozí aplikaci',
    download: 'Stáhnout',
    reveal: reveal(),
    filterSeries: 'Filtrovat sérii',
    openFolder: 'Otevřít složku',
    copyPath: 'Kopírovat cestu',
    copied: 'Cesta zkopírována.',
    notCopied: 'Cestu se nepodařilo zkopírovat – prohlížeč to dovoluje jen přes HTTPS.',
  },

  reader: {
    back: 'Zpět na obálky',
    backKey: 'Esc',
    page: (page, count) => `Strana ${page} z ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Přejít na stranu',
    loading: 'Otevírání knihy…',
    unpacking: 'Rozbalování…',
    modeSingle: 'Jedna strana (S)',
    modeContinuous: 'Souvisle (S)',
    zoom: 'Zvětšení',
    zoomMode: 'Režim zvětšení',
    fitWidth: 'Přizpůsobit šířce',
    fitHeight: 'Přizpůsobit výšce',
    fitPage: 'Přizpůsobit straně',
    fullSize: 'Skutečná velikost',
    fullSizeIcon: '1:1',
    custom: 'Vlastní zvětšení',
    zoomSlider: 'Zobrazit posuvník zvětšení',
    percent: (p) => `${p} %`,
    rotateLeft: 'Otočit doleva',
    rotateRight: 'Otočit doprava',
    toolbarPinned: 'Vždy zobrazit panel nástrojů',
    zoomIs: (label) => `Zvětšení: ${label}`,
    rotated: (deg) => `Otočeno o ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Zprava doleva (M)',
    mangaFromInfo: 'Zprava doleva – uvádí to sama kniha (ComicInfo) (M)',
    fullscreen: 'Celá obrazovka (F11)',
    nextBook: 'Další kniha (])',
    prevBook: 'Předchozí kniha ([)',
    pageFailed: 'Tuto stranu nelze zobrazit.',
    retry: 'Zkusit znovu',
    bookFailed: 'Tuto knihu nelze přečíst.',
    openExternal: 'Otevřít ve výchozí aplikaci',
    download: 'Stáhnout',
    readerLabel: (name) => `Čtečka: ${name}`,
    firstOfList: 'Toto je první kniha v seznamu.',
    lastOfList: 'Toto je poslední kniha v seznamu.',
  },

  menus: {
    menuBar: 'Nabídka',
    file: 'Soubor',
    view: 'Zobrazení',
    category: 'Kategorie',
    read: 'Čtení',
    help: 'Nápověda',
    order: 'Řazení',
    zoom: 'Zvětšení',
    paletteTitle: 'Paleta příkazů',
    palettePlaceholder: 'Zadejte příkaz…',
    paletteEmpty: 'Žádný příkaz neodpovídá.',
    aboutTitle: 'O aplikaci Comic Commander',
    aboutText:
      'Prohlížeč komiksů CBZ, CBR, CB7, CBT a PDF – s mřížkou obálek a vestavěnou čtečkou.',
    version: 'Verze',
    platform: 'Platforma',
    license: 'Licence',
    licenseText: 'MIT',
    components: 'Součásti',
    componentsText:
      'Open source součásti a jejich licence: THIRD-PARTY-NOTICES.txt (dodává se s aplikací)',
    source: 'Zdrojový kód',
    close: 'Zavřít',
  },

  categories: {
    manageTitle: 'Správa kategorií',
    listLabel: 'Kategorie',
    untitled: '(nová kategorie)',
    add: 'Přidat',
    remove: 'Odebrat',
    moveUp: 'Posunout nahoru',
    moveDown: 'Posunout dolů',
    importOld: 'Importovat starou konfiguraci…',
    title: 'Název',
    titlePlaceholder: 'Když je prázdný: název složky',
    folder: 'Složka',
    folderPlaceholder: '/cesta/ke/komiksům nebo ~/Comics',
    folderPlaceholderWeb: 'Složka na serveru, např. /comics',
    choose: 'Vybrat…',
    extensions: 'Typy souborů',
    icon: 'Ikona',
    sizes: 'Velikosti miniatur',
    width: 'Šířka',
    height: 'Výška',
    suffix: 'Sufix (sidecar)',
    suffixHint: 'Sufix starých souborů miniatur vedle knih, např. „_xl“ pro „Díl_xl.jpg“.',
    defaultSize: 'Výchozí',
    addSize: 'Přidat velikost',
    removeSize: 'Odebrat velikost',
    initialFilter: 'Počáteční filtr',
    initialFilterHint: 'Použije se při prvním otevření kategorie.',
    empty:
      'Zatím žádná kategorie. Přidejte ji, nebo importujte konfiguraci staré verze Comic Commander.',
    save: 'Uložit',
    cancel: 'Zrušit',
    discardQuestion: 'Zahodit změny?',
    discard: 'Zahodit',
    keepEditing: 'Pokračovat v úpravách',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Vyberte složku.';
        case 'no_extension':
          return 'Vyberte aspoň jeden typ souboru.';
        case 'no_size':
          return 'Je potřeba aspoň jedna velikost miniatur.';
        case 'too_many_sizes':
          return 'Nejvýše pět velikostí miniatur.';
        case 'size_out_of_range':
          return 'Velikosti musí být celá čísla od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufix nesmí obsahovat znaky / \\ : a může mít nejvýše 20 znaků.';
      }
    },
    importTitle: 'Import staré konfigurace',
    importIntro: (file) => `Kategorie nalezené v ${file}:`,
    importNone: 'Soubor neobsahuje žádnou použitelnou kategorii.',
    importColTitle: 'Název',
    importColFolder: 'Složka',
    importColTypes: 'Typy souborů',
    importColSizes: 'Velikosti',
    importColNotes: 'Poznámky',
    importSkipped: 'Neimportováno:',
    importAdd: 'Přidat vybrané',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Složka nenalezena (přesto importováno).';
        case 'unsupported_extension':
          return `Typ souboru ${note.detail ?? ''} není podporován.`;
        case 'duplicate':
          return 'Už existuje.';
        case 'invalid_dims':
          return `Velikost ${note.detail ?? ''} je mimo rozsah 32–2000 px.`;
        case 'invalid_dir':
          return 'Cesta ke složce není absolutní.';
        case 'no_extension':
          return 'Žádný podporovaný typ souboru.';
        case 'too_many':
          return 'Byl dosažen limit 50 kategorií.';
      }
    },
  },

  folders: {
    label: 'Složky na serveru',
    roots: 'Knihovna',
    listLabel: (path) => `Složky v ${path}`,
    up: 'O složku výš',
    open: 'Otevřít',
    use: 'Použít tuto složku',
    close: 'Zavřít',
    loading: 'Načítání…',
    empty: 'Nejsou tu žádné složky.',
    truncated: 'Zobrazuje se jen prvních 2 000 složek.',
  },

  jobs: {
    thumbsTitle: 'Vytvoření miniatur',
    thumbsIntro:
      'Vytvoří chybějící obálky ve všech velikostech, aby se mřížka posouvala bez čekání. Aplikaci můžete dál používat a toto okno zavřít.',
    scope: 'Kategorie',
    allCategories: 'Všechny kategorie',
    start: 'Spustit',
    pause: 'Pozastavit',
    resume: 'Pokračovat',
    cancel: 'Zrušit',
    close: 'Zavřít',
    again: 'Spustit znovu',
    counting: (found, existing) => `Počítání… chybí ${n(found)}, hotovo už je ${n(existing)}`,
    progressLabel: 'Průběh',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Vytvořeno',
    skipped: 'Bez obrázku',
    errors: 'Chyby',
    elapsed: 'Uplynulo',
    remaining: 'Zbývá',
    current: 'Nyní',
    paused: 'Pozastaveno',
    doneMessage: (count) =>
      pick(count, {
        one: 'Byla vytvořena # miniatura.',
        few: 'Byly vytvořeny # miniatury.',
        many: 'Bylo vytvořeno # miniatury.',
        other: 'Bylo vytvořeno # miniatur.',
      }),
    cancelledMessage: (count) => `Zrušeno – zatím vytvořeno: ${n(count)}.`,
    nothingToDo: 'Všechny obálky už jsou hotové.',
    errorListTitle: (count) => `Knihy s chybou (${n(count)})`,
    toolbar: (percent) => `Miniatury ${percent} %`,
    toolbarCounting: 'Miniatury: počítání…',
    menuItem: 'Vytvořit miniatury…',
  },

  filing: {
    title: {
      imports: 'Import nových komiksů',
      loose: 'Seskupení nezařazených komiksů',
      empty: 'Odstranění prázdných složek',
      regroup: 'Přeskupení komiksů',
    },
    intro: {
      imports: 'Projde knihy ve složce importu a pro každou navrhne místo.',
      loose:
        'Hledá knihy, které leží vedle složek knihovny nebo mají pro každý díl vlastní složku („Godzilla 01“, „Godzilla 02“), a navrhne pro ně složku.',
      empty: 'Hledá složky, ve kterých není žádný soubor.',
      regroup:
        'Změní uspořádání složek se sériemi. Přesouvají se celé složky i se vším, co v nich je; jejich názvy zůstávají.',
    },
    nothingChanges: 'Dokud to nepotvrdíte, nic se nezmění.',
    importFolder: (dir) => `Složka importu: ${dir}`,
    look: 'Zkontrolovat',
    lookAgain: 'Zkontrolovat znovu',
    lookCancelled: 'Zrušeno – nic se nezměnilo.',
    keptPlan:
      'Tento plán vznikl před načtením stránky. Chcete-li zahrnout i novější knihy, spusťte kontrolu znovu.',
    step: {
      listing: 'Sestavuje se seznam knih…',
      reading: 'Čtou se nové knihy…',
      comparing: 'Porovnává se s knihovnou…',
      planning: 'Vybírají se složky…',
      folders: 'Hledají se prázdné složky…',
      filing: 'Přesouvá se…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} z ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Průběh',
    paused: 'Pozastaveno',
    pause: 'Pozastavit',
    resume: 'Pokračovat',
    cancel: 'Zrušit',
    close: 'Zavřít',
    nothing: {
      imports: 'Ve složce importu nejsou žádné knihy.',
      loose: 'Všechny knihy leží ve složkách knihovny.',
      empty: 'Nejsou tu žádné prázdné složky.',
      regroup: 'Všechny složky se sériemi už toto uspořádání mají.',
    },
    layoutLabel: 'Nové složky',
    layout: {
      auto: 'Jako v knihovně',
      letters2: 'a/ab/Série',
      letters1: 'a/Série',
      series: 'Série',
      flat: 'Bez složek',
    },
    proposed: (shape) =>
      `V knihovně nejsou složky, ze kterých by se dalo poznat uspořádání. Návrh: ${shape} – výše můžete vybrat jiné.`,
    order: (branches) => `Rozpoznané uspořádání: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nové exempláře knih, které už máte',
    discard: {
      delete: 'Trvale smazat',
      move: 'Přesunout do složky duplikátů',
    },
    why: {
      new: 'Nové',
      copy: 'Už v knihovně',
      better: 'Lepší než v knihovně',
      askCopy: 'Možná už v knihovně',
      askBranch: 'Kam patří?',
      taken: 'Tento název tam už má jiný soubor',
      noSeries: 'Z názvu nelze poznat sérii',
      unreadable: 'Nelze přečíst',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zaujmou místo staré knihy, která se přesune do složky duplikátů.',
      askCopy: 'Dokud něco nevyberete, nic se s nimi nestane.',
      askBranch: 'Dokud něco nevyberete, nic se s nimi nestane.',
      taken: 'Zůstanou, kde jsou.',
      noSeries: 'Vložte je do složky s názvem série a spusťte kontrolu znovu.',
      unreadable: 'Zůstanou, kde jsou.',
    },
    needsDuplicates:
      'Knihy nahrazuje jen server, který má složku duplikátů (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Všechny tyto',
    pages,
    sameAs: (path) => `stejná jako ${path}`,
    maybeSameAs: (path) => `podobná jako ${path}`,
    whatWith: (name) => `Co se stane s knihou ${name}`,
    stay: 'Nechat na místě',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nová složka)' : ''}`,
    discardIt: { delete: 'Smazat', move: 'K duplikátům' },
    replaceIt: 'Nahradit starou',
    showMore: (count) =>
      pick(count, {
        one: 'Zobrazit # další',
        few: 'Zobrazit # další',
        many: 'Zobrazit # dalších',
        other: 'Zobrazit # dalších',
      }),
    more: (count) =>
      pick(count, {
        one: '# další přijde na řadu při příští kontrole.',
        few: '# další přijdou na řadu při příští kontrole.',
        many: '# dalších přijde na řadu při příští kontrole.',
        other: '# dalších přijde na řadu při příští kontrole.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: 'Obálka # knihy v knihovně není známa',
        few: 'Obálky # knih v knihovně nejsou známy',
        many: 'Obálky # knihy v knihovně nejsou známy',
        other: 'Obálky # knih v knihovně nejsou známy',
      })}: další exemplář se pak pozná jen podle názvu. Pomůže příkaz „Vytvořit miniatury“.`,
    mountPoints:
      'Prázdně vypadá i místo disku, který právě není připojený: zkontrolujte, jestli v seznamu některé není.',
    folderCount: (count) => `Prázdné, i s prázdnými podsložkami: ${folders(count)}`,
    emptyToo: 'Odstraní se i prázdné složky.',
    intoSeries: 'Do složky své série',
    merges: 'Složky stejné série',
    mergesHint:
      'Jejich knihy přijdou do jedné složky; kniha, jejíž název souboru je tam už obsazený, zůstane na místě.',
    nearly: 'Možná stejná série',
    seriesHint:
      'Vyberte knihy jedné série a zadejte její název: přijdou do její složky – té, která tu už je, nebo do nové.',
    seriesName: 'Název série',
    giveSeries: 'Přiřadit',
    clearSeries: 'Zrušit přiřazení',
    filterBooks: 'Filtrovat knihy',
    lastBooks: (count, when) => `Naposledy přesunuto: ${books(count)}, ${when}.`,
    undoingBooks: 'Knihy se vrátí tam, odkud byly naposledy přesunuty.',
    regroupHint: (command: string) =>
      `Knihy stejné série se tady nedávají dohromady. K tomu slouží „${command}“.`,
    areaLabel: 'Část knihovny',
    wholeCategory: 'Celá kategorie',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nové uspořádání',
    chooseShape: 'Vyberte',
    askShape: 'Vyberte nové uspořádání: než se cokoli přesune, zobrazí se seznam složek.',
    lastRun: (count, area, shape, when) =>
      `Naposledy přesunuto: ${folders(count)}${area ? ` (${area})` : ''} do uspořádání ${shape}, ${when}.`,
    undo: 'Vrátit zpět…',
    undoing: 'Složky se vrátí tam, odkud byly naposledy přesunuty.',
    notBack: 'Nevracet',
    nothingBack: 'Z posledního přesunu nelze nic vrátit.',
    filterFolders: 'Filtrovat složky',
    allFolders: 'Všechny',
    moveFolder: (from, to) => `Přesunout ${from} do ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tam už něco je, takže složka zůstane`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Není vybrána žádná složka.'
        : `K přesunutí: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Co zůstane beze změny',
    there: (count) =>
      pick(count, {
        one: '# složka už je na správném místě',
        few: '# složky už jsou na správném místě',
        many: '# složky už je na správném místě',
        other: '# složek už je na správném místě',
      }),
    loose: (count) =>
      pick(count, {
        one: '# nezařazená kniha',
        few: '# nezařazené knihy',
        many: '# nezařazené knihy',
        other: '# nezařazených knih',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# jiná složka',
        few: '# jiné složky',
        many: '# jiné složky',
        other: '# jiných složek',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Přesunuta # složka se sérií.',
        few: 'Přesunuty # složky se sériemi.',
        many: 'Přesunuto # složky se sériemi.',
        other: 'Přesunuto # složek se sériemi.',
      }),
    emptyGone: (count) => `Odstraněno prázdných složek: ${n(count)}.`,
    skippedFolders: (count) => `Ponecháno na místě: ${folders(count)}`,
    unknownFolder: 'Složka',
    folderBecause: {
      already_exists: 'Něco s tímto názvem už tam je.',
      not_found: 'Složka už neexistuje.',
      plan_expired: 'Složka se od kontroly změnila.',
      other_drive: 'Přišla by na jiný disk – složky se pouze přesouvají, nikdy nekopírují.',
      move_failed: 'Složku se nepodařilo přesunout.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} k zařazení${newFolders ? ` (nově ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} k nahrazení` : '',
        stay
          ? pick(stay, {
              one: '# kniha zůstane',
              few: '# knihy zůstanou',
              many: '# knihy zůstane',
              other: '# knih zůstane',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nový exemplář bude ze složky importu trvale smazán.',
        few: '# nové exempláře budou ze složky importu trvale smazány.',
        many: '# nového exempláře bude ze složky importu trvale smazáno.',
        other: '# nových exemplářů bude ze složky importu trvale smazáno.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nový exemplář se přesune do složky duplikátů.',
        few: '# nové exempláře se přesunou do složky duplikátů.',
        many: '# nového exempláře se přesune do složky duplikátů.',
        other: '# nových exemplářů se přesune do složky duplikátů.',
      }),
    apply: {
      books: 'Provést',
      regroup: 'Přesunout složky',
      back: 'Přesunout zpět',
      folders: (count) => `Odstranit ${foldersAcc(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: 'Zařazena # kniha',
          few: 'Zařazeny # knihy',
          many: 'Zařazeno # knihy',
          other: 'Zařazeno # knih',
        }),
        replaced ? `nahrazeno ${n(replaced)}` : '',
        discarded
          ? pick(discarded, {
              one: 'vyřazen # exemplář',
              few: 'vyřazeny # exempláře',
              many: 'vyřazeno # exempláře',
              other: 'vyřazeno # exemplářů',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Odstraněno: ${folders(count)}.`,
    foldersLeft: (count) => `Už nejsou prázdné, a proto zůstávají: ${folders(count)}.`,
    stopped: 'Zrušeno – zbytek zůstal nedotčen.',
    coversLeft: (count) =>
      pick(count, {
        one: '# obrázek obálky se nepodařilo přesunout.',
        few: '# obrázky obálek se nepodařilo přesunout.',
        many: '# obrázku obálek se nepodařilo přesunout.',
        other: '# obrázků obálek se nepodařilo přesunout.',
      }),
    skipped: (count) => `Ponecháno na místě: ${books(count)}`,
    unknownBook: 'Kniha',
    skippedBecause: {
      already_exists: 'Soubor s tímto názvem už tam je.',
      duplicate_changed: 'Soubor se od kontroly změnil, nebo to přece jen není kopie.',
      other_drive: 'Je na jiném disku – soubory se pouze přesouvají, nikdy nekopírují.',
    },
    toolbar: (percent) => (percent === null ? 'Zařazování…' : `Zařazování ${percent} %`),
  },

  duplicates: {
    find: 'Najít duplikáty…',
    findTitle: 'Hledání duplikátů',
    intro: (category) =>
      `Hledá v kategorii „${category}“ knihy, které tam jsou dvakrát: stejný soubor, stejný díl v jiném skenu, souboru nebo formátu, nebo stejný název.`,
    noCategory: 'Nejprve otevřete kategorii s knihami.',
    stages: 'Co hledat',
    stageIdentical: 'Totožné soubory (vždy)',
    stageSimilar: 'Stejné první strany v jiném souboru nebo formátu',
    stageScan: 'Stejný díl v jiném skenu – porovná všechny strany pravděpodobných shod',
    stageName: 'Stejný název (Díl 01 / Díl 1) – návrh, který potvrdíte',
    markSimilar:
      'Exempláře se stejnými stranami rovnou označit k odstranění (jinak jen totožné soubory – ostatní potvrdíte v každé skupině)',
    markScan:
      'Označit i jiný sken stejného dílu, pokud se shoduje aspoň 90 % stran (jen ve stejné složce nejvyšší úrovně, nikdy ten s většími stranami; černobílá nebo jinojazyčná verze může vypadat stejně)',
    scope: 'Kde hledat',
    scopeAll: (count) => `V celé kategorii (${books(count)})`,
    scopePart: (name, count) => `Jen v „${name}“ (${books(count)})`,
    threshold: 'Jak podobné musí být první strany',
    thresholds: { strict: 'Velmi podobné', normal: 'Normálně', loose: 'Přibližně' },
    rulesTitle: 'Který exemplář zůstane',
    rulesHint: 'Shora dolů: rozhodne první pravidlo, které exempláře odliší.',
    rule: {
      complete: 'Nechybí žádná strana',
      noCopyName: 'Název bez slova „kopie“',
      nameStyle: 'Upřednostněný zápis názvu',
      format: 'Upřednostněný formát',
      resolution: 'Větší strany (od 15 %)',
      noExtras: 'Žádné strany navíc na začátku nebo na konci',
      pages: 'Více stran',
      shortestPath: 'Kratší cesta',
      largerFile: 'Větší soubor',
      newest: 'Nejnovější',
      oldest: 'Nejstarší',
      hasComicInfo: 'S ComicInfo',
      sameBytes: 'První z totožných souborů',
      preferred: 'Ten z knihovny',
    },
    nameStyle: 'Zápis názvů',
    nameStyles: {
      underscores: 'S podtržítky (Asterix_01)',
      spaces: 'S mezerami (Asterix 01)',
    },
    ruleUp: (name) => `Posunout „${name}“ nahoru`,
    ruleDown: (name) => `Posunout „${name}“ dolů`,
    formatOrder: 'Formáty, od upřednostněného',
    formatUp: (name) => `Více upřednostnit ${name}`,
    start: 'Hledat',
    again: 'Hledat znovu',
    pause: 'Pozastavit',
    resume: 'Pokračovat',
    cancel: 'Zrušit',
    close: 'Zavřít',
    show: (count) =>
      pick(count, {
        one: 'Zobrazit # skupinu',
        few: 'Zobrazit # skupiny',
        many: 'Zobrazit # skupiny',
        other: 'Zobrazit # skupin',
      }),
    phase: {
      listing: 'Sestavuje se seznam knih…',
      hashing: 'Porovnávají se soubory…',
      fingerprinting: 'Porovnávají se první strany…',
      scanning: 'Porovnávají se všechny strany pravděpodobných shod…',
      grouping: 'Třídí se výsledky…',
    },
    starting: 'Spouštění…',
    progressLabel: 'Průběh',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Pozastaveno',
    none: 'Žádné duplikáty nenalezeny.',
    found: (g, b) => `Nalezeno: ${groups(g)}, ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`bez kontroly obsahu ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`neotevřeno ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['jiné skeny se nehledaly'] : []),
        ...(left.scanning ? [`bez porovnání po stranách ${books(left.scanning)}`] : []),
      ];
      return `Hledání bylo zrušeno – výsledek není úplný${parts.length ? `: ${parts.join(', ')}` : ''}. Nové hledání naváže tam, kde toto skončilo.`;
    },
    duration: (time) => `Trvání ${time}`,
    times: (no, of, time, left) =>
      `Fáze ${n(no)} ze ${n(of)} · Trvání ${time}${left === null ? '' : ` · v této fázi zbývá ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'méně než minuta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `asi ${m} min` : m === 0 ? `asi ${h} h` : `asi ${h} h ${m} min`;
    },
    truncatedNote: 'Více než 200 000 knih – zbytek se neprohledal.',
    notComparable: (count) =>
      `Podle stran se nepodařilo porovnat ${booksAcc(count)} (jednobarevná titulní strana).`,
    scanNotComparable: (count) =>
      `Po jednotlivých stranách se nepodařilo porovnat ${booksAcc(count)} (méně než 5 stran, příliš velké nebo poškozené).`,
    failedBooks: (count) => `Nepodařilo se přečíst ${booksAcc(count)}.`,
    cachePartly:
      'Nepodařilo se uložit vše, co hledání přečetlo – příště se některé knihy budou číst znovu.',
    cacheNone: 'Nepodařilo se uložit, co hledání přečetlo – příště začne od začátku.',
    toolbarDone: (g) => `Duplikáty: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Duplikáty…'
        : `Duplikáty ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikáty · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} k odstranění (${groups(from)}, ${bytes(size)})`,
    suggested: (count) => `${n(count)} k rozhodnutí`,
    groupPlan: (remove, open) =>
      `1 zůstane, ${n(remove)} k odstranění${open ? `, ${n(open)} k rozhodnutí` : ''}`,
    undecided: (count) => `${n(count)} nerozhodnuto`,
    groupsLabel: 'Skupiny',
    copiesLabel: (pos, count, kind) => `Skupina ${n(pos)} z ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'rozhodnuto',
    groupUndecided: 'nerozhodnuto',
    groupNothing: 'nic k odstranění',
    groupShown: 'jen pro informaci',
    onlyShown: (count) => `${n(count)} jen pro informaci`,
    kind: {
      identical: 'totožné',
      scan: 'stejný díl',
      similar: 'stejné první strany',
      contained: 'jedna v druhé',
      partial: 'částečně stejné',
      name: 'stejný název',
    },
    state: {
      keep: 'Zůstane',
      remove: 'K odstranění',
      suggested: 'Kopie? – rozhodnutí je na vás',
      same: 'Stejný soubor (jiný název)',
      open: 'Nerozhodnuto',
      shown: 'Není to kopie – jen pro informaci',
    },
    reason: (rule) => `důvod: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'vaše volba',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `uvnitř je to ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} na stranu`,
    brokenPages: (count) =>
      pick(count, {
        one: '# stranu nelze přečíst',
        few: '# strany nelze přečíst',
        many: '# strany nelze přečíst',
        other: '# stran nelze přečíst',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medián)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % stran je i v ${name === null ? 'ponechaném exempláři' : `„${name}“`}`,
    containedIn: (name) => `obsaženo v „${name}“`,
    contains: (name) => `obsahuje „${name}“`,
    samePages: 'všechny strany stejné',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} jen zde, ${AT[at]}`
        : mine === 0
          ? `${AT[at]} zde chybí ${pages(theirs)}`
          : mine === theirs
            ? `${AT[at]} se liší ${pages(mine)}`
            : `${pages(mine)} zde, ${n(theirs)} tam, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'a # další rozdíl',
        few: 'a # další rozdíly',
        many: 'a # dalšího rozdílu',
        other: 'a # dalších rozdílů',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'vzor pro srovnání' : `odchylka ${d} ze 64`),
    links: (count) =>
      pick(count, {
        one: '# název tohoto souboru',
        few: '# názvy tohoto souboru',
        many: '# názvu tohoto souboru',
        other: '# názvů tohoto souboru',
      }),
    keepThis: 'Ponechat tento',
    mark: 'Odstranit',
    unmark: 'Neodstraňovat',
    read: 'Číst',
    applyRules: 'Použít pravidla',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Uklidit…' : `Uklidit ${copies(count)} (${groups(from)}, ${bytes(size)})…`,
    more: 'Více…',
    less: 'Méně',
    advanced: 'Pokročilé: co hledat a který exemplář zůstane',
    script: 'Exportovat skript…',
    rules: 'Pravidla…',
    help: 'Enter exemplář ponechá, mezerník ho označí, Delete uklidí označené.',
    webNote:
      'Enter exemplář ponechá, mezerník ho označí. Tento server nemá složku duplikátů: exportujte skript a spusťte ho sami, nebo složku určete (příručka k serveru, „Cleaning up duplicates“).',
    empty: 'Žádné další duplikáty.',
    dedupeTitle: { trash: 'Úklid duplikátů', move: 'Přesun do složky duplikátů' },
    wayLegend: 'Kam',
    wayTrash: 'Do koše',
    wayMove: 'Do složky duplikátů',
    wayFolder: (path) => `Složka: ${path}`,
    wayNoFolder: 'Zatím není vybrána žádná složka.',
    wayFolderHint:
      'Prázdná složka na stejném disku. Cesta uvnitř kategorie se zachová, načítání tuto složku vynechává a vyprazdňujete ji sami.',
    chooseFolder: 'Vybrat složku…',
    onlyCertain: (count) =>
      `Nezahrnuto: ${books(count)} – server přesouvá jen exempláře, ve kterých se shoduje každý bajt nebo všechny strany.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# obrázek obálky vedle nich se nepodařilo přesunout.',
        few: '# obrázky obálek vedle nich se nepodařilo přesunout.',
        many: '# obrázku obálek vedle nich se nepodařilo přesunout.',
        other: '# obrázků obálek vedle nich se nepodařilo přesunout.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} (${groups(g)}, ${bytes(size)}) se ${pick(count, { one: 'přesune', few: 'přesunou', many: 'přesune', other: 'přesune' })} ${TO[way]} i s obrázky obálek, které leží vedle. Každá se těsně předtím ještě jednou zkontroluje – soubor, který se od hledání změnil, zůstane.`,
    dedupeKeep: 'zůstane',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# skupina bez rozhodnutí zůstane beze změny.',
        few: '# skupiny bez rozhodnutí zůstanou beze změny.',
        many: '# skupiny bez rozhodnutí zůstane beze změny.',
        other: '# skupin bez rozhodnutí zůstane beze změny.',
      }),
    dedupePartial:
      'Hledání bylo zrušeno: mezi knihami, na které se nedostalo, může být lepší exemplář.',
    dedupeConfirm: (count, way) => `Přesunout ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `${way === 'trash' ? 'Do koše' : 'Do složky duplikátů'} se nic nepřesunulo.`
        : `${pick(count, {
            one: 'Přesunuta # kniha',
            few: 'Přesunuty # knihy',
            many: 'Přesunuto # knihy',
            other: 'Přesunuto # knih',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Zrušeno – zbytek zůstává, kde je.',
    dedupeSkipped: (count) => `Ponecháno na místě (${books(count)}):`,
    scriptTitle: 'Export úklidového skriptu',
    scriptIntro: (count, size) =>
      `Skript pro shell (${copies(count)}, ${bytes(size)}), který si přečtete a sami spustíte tam, kde knihovna leží – Comic Commander ho nikdy nespouští. Před každým krokem soubory znovu zkontroluje.`,
    scriptAction: 'Co skript udělá',
    scriptMove: 'Přesune exempláře do složky',
    scriptDelete: 'Exempláře trvale smaže',
    scriptTarget: 'Složka pro exempláře',
    scriptTargetHint:
      'Prázdná nebo už k tomu dříve použitá; zadejte cestu, která platí tam, kde skript poběží.',
    scriptReplace: 'Nahradit začátek cest',
    scriptReplaceHint:
      'Když má knihovna tam, kde skript poběží, jinou cestu – v kontejneru /comics, na hostiteli /mnt/user/Comics.',
    scriptFrom: 'Začátek zde',
    scriptTo: 'Začátek tam',
    scriptPreview: 'První kroky',
    scriptPreviewing: 'Vytváří se náhled…',
    scriptMaking: 'Vytváří se skript…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# cesta začíná jinak a zůstane beze změny.',
        few: '# cesty začínají jinak a zůstanou beze změny.',
        many: '# cesty začíná jinak a zůstane beze změny.',
        other: '# cest začíná jinak a zůstane beze změny.',
      }),
    scriptLeftOut: (count) =>
      `Vynecháno: ${copies(count)} – názvy s řídicími znaky nemohou být ve skriptu.`,
    scriptSave: 'Uložit…',
    scriptDownload: 'Stáhnout',
    scriptStore: 'Uložit na server',
    scriptCopy: 'Kopírovat',
    scriptSaved: (name) => `Uloženo: ${name}. Spustíte ho příkazem: sh <soubor>`,
    scriptStored: (path) =>
      `Uloženo: ${path} – to je cesta v kontejneru; na hostiteli hledejte ve složce připojené jako /config. Tam ho spustíte příkazem: sh <soubor>`,
    scriptCopied: 'Zkopírováno.',
    scriptNotCopied: 'Kopírování se nezdařilo – použijte prosím soubor.',
  },
};

export default texts;
