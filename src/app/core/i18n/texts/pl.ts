import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('pl');

const books = (count: number) =>
  pick(count, { one: '# książka', few: '# książki', many: '# książek', other: '# książki' });
/** „znaleziono 1 książkę”. */
const booksAcc = (count: number) =>
  pick(count, { one: '# książkę', few: '# książki', many: '# książek', other: '# książki' });
const folders = (count: number) =>
  pick(count, { one: '# folder', few: '# foldery', many: '# folderów', other: '# folderu' });
const pages = (count: number) =>
  pick(count, { one: '# strona', few: '# strony', many: '# stron', other: '# strony' });
const groups = (count: number) =>
  pick(count, { one: '# grupa', few: '# grupy', many: '# grup', other: '# grupy' });
/** „z 3 grup”. */
const groupsGen = (count: number) =>
  pick(count, { one: '# grupy', few: '# grup', many: '# grup', other: '# grupy' });
const copies = (count: number) =>
  pick(count, {
    one: '# egzemplarz',
    few: '# egzemplarze',
    many: '# egzemplarzy',
    other: '# egzemplarza',
  });

const TO = { trash: 'do kosza', move: 'do folderu duplikatów' };
const AT = { start: 'na początku', middle: 'w środku', end: 'na końcu' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Pokaż w Finderze';
    case 'explorer':
      return 'Pokaż w Eksploratorze';
    default:
      return 'Pokaż w menedżerze plików';
  }
}

function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'przed chwilą';
  if (s < 3600) return `${n(Math.floor(s / 60))} min temu`;
  if (s < 86400) return `${n(Math.floor(s / 3600))} godz. temu`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategoria ${i + 1}`]),
    ),
    'app.palette': 'Paleta poleceń…',
    'app.manageCategories': 'Zarządzaj kategoriami…',
    'app.importConfig': 'Importuj starą konfigurację…',
    'app.generateThumbs': 'Utwórz miniatury…',
    'app.findDuplicates': 'Znajdź duplikaty…',
    'app.showDuplicates': 'Pokaż duplikaty',
    'app.importBooks': 'Importuj nowe komiksy…',
    'app.groupBooks': 'Pogrupuj luźne komiksy…',
    'app.regroupBooks': 'Przegrupuj komiksy…',
    'app.removeEmptyFolders': 'Usuń puste foldery…',
    'app.settings': 'Ustawienia…',
    'app.defaultApp': 'Ustaw jako domyślną aplikację do komiksów…',
    'app.about': 'Comic Commander – informacje',
    'app.quit': 'Zakończ',
    'app.rescan': 'Przeskanuj kategorię ponownie',
    'app.focusMenu': 'Pasek menu',
    'view.focusFilter': 'Filtr',
    'view.mode.flat': 'Widok: wszystkie książki',
    'view.mode.series': 'Widok: serie',
    'view.mode.folders': 'Widok: foldery',
    'view.look.grid': 'Wygląd: siatka',
    'view.look.shelf': 'Wygląd: półka',
    'view.look.toggle': 'Przełącz siatkę / półkę',
    'view.sizeUp': 'Większe okładki',
    'view.sizeDown': 'Mniejsze okładki',
    'view.sort.path': 'Kolejność: folder i nazwa',
    'view.sort.name': 'Kolejność: nazwa pliku',
    'view.sort.series': 'Kolejność: seria i numer',
    'view.sort.date': 'Kolejność: od najnowszych',
    'view.sort.size': 'Kolejność: od największych',
    'view.toTop': 'Na początek',
    'view.toBottom': 'Na koniec',
    'grid.left': 'Kursor w lewo',
    'grid.right': 'Kursor w prawo',
    'grid.up': 'Kursor w górę',
    'grid.down': 'Kursor w dół',
    'grid.pageUp': 'Ekran w górę',
    'grid.pageDown': 'Ekran w dół',
    'grid.home': 'Pierwsza książka',
    'grid.end': 'Ostatnia książka',
    'grid.read': 'Czytaj',
    'grid.menu': 'Czynności dla książki…',
    'grid.escape': 'Wyczyść filtr',
    'grid.levelUp': 'Poziom wyżej',
    'book.openExternal': 'Otwórz w domyślnej aplikacji',
    'book.download': 'Pobierz',
    'book.reveal': reveal(),
    'book.filterSeries': 'Filtruj serię',
    'book.openFolder': 'Otwórz folder',
    'book.copyPath': 'Kopiuj ścieżkę',
    'reader.next': 'Następna strona',
    'reader.prev': 'Poprzednia strona',
    'reader.right': 'Strona w prawo',
    'reader.left': 'Strona w lewo',
    'reader.first': 'Pierwsza strona',
    'reader.last': 'Ostatnia strona',
    'reader.rightEnd': 'Ostatnia strona z prawej',
    'reader.leftEnd': 'Ostatnia strona z lewej',
    'reader.toggleMode': 'Pojedyncza strona / widok ciągły',
    'reader.zoom.width': 'Dopasuj szerokość',
    'reader.zoom.height': 'Dopasuj wysokość',
    'reader.zoom.page': 'Dopasuj stronę',
    'reader.zoom.full': 'Rzeczywisty rozmiar',
    'reader.zoom.next': 'Następny tryb powiększenia',
    'reader.zoom.prev': 'Poprzedni tryb powiększenia',
    'reader.zoomIn': 'Powiększ',
    'reader.zoomOut': 'Pomniejsz',
    'reader.toggleZoomSlider': 'Pokaż suwak powiększenia',
    'reader.rotateLeft': 'Obróć w lewo',
    'reader.rotateRight': 'Obróć w prawo',
    'reader.toggleToolbar': 'Zawsze pokazuj pasek narzędzi',
    'reader.toggleRtl': 'Od prawej do lewej (manga)',
    'reader.fullscreen': 'Pełny ekran',
    'reader.nextBook': 'Następna książka',
    'reader.prevBook': 'Poprzednia książka',
    'reader.close': 'Wróć do okładek',
  },

  errors: {
    not_found: 'Folder nie istnieje.',
    permission_denied: 'Odmowa dostępu.',
    not_a_directory: 'To nie jest folder.',
    invalid_path: 'Podaj ścieżkę bezwzględną (lub zaczynającą się od ~).',
    no_home_directory: 'Nie udało się ustalić Twojego folderu domowego.',
    io: 'Nie udało się odczytać folderu.',
    invalid_categories: 'Nie udało się zapisać kategorii – sprawdź wpisy.',
    invalid_legacy_config: 'Ten plik nie jest konfiguracją starej wersji Comic Commander.',
    unknown_category: 'Ta kategoria już nie istnieje.',
    archive_error: 'Książka jest uszkodzona lub ma format, którego nie da się odczytać.',
    archive_too_large: 'Książka jest zbyt duża, aby ją bezpiecznie odczytać.',
    archive_encrypted: 'Książka jest zaszyfrowana.',
    unsupported_format: 'Ten format książki nie jest jeszcze obsługiwany.',
    unsupported_image: 'Nie można odczytać obrazu.',
    no_image: 'Książka nie zawiera żadnego obrazu.',
    timeout: 'Odczyt książki trwał zbyt długo.',
    busy: 'Za dużo zadań naraz – spróbuj ponownie.',
    unknown_book: 'Książki nie ma już na liście – przeskanuj kategorię ponownie.',
    program_not_found: 'Nie udało się uruchomić menedżera plików.',
    job_running: 'To zadanie już trwa.',
    invalid_menu: 'Nie udało się utworzyć menu.',
    outside_library: 'Folder musi znajdować się w bibliotece serwera.',
    invalid_settings: 'Ten plik nie zawiera wyeksportowanych ustawień Comic Commander.',
    duplicate_changed:
      'Plik zmienił się od czasu wyszukiwania albo jednak nie jest dokładną kopią – pozostał na swoim miejscu.',
    trash_failed: 'Nie udało się przenieść pliku do kosza.',
    already_exists: 'W folderze duplikatów jest już plik o tej nazwie.',
    other_drive:
      'Folder duplikatów znajduje się na innym dysku – pliki są tylko przenoszone, nigdy kopiowane.',
    read_only: 'Biblioteka jest tylko do odczytu: niczego nie można przenieść.',
    move_failed: 'Nie udało się przenieść pliku.',
    invalid_move_dir:
      'Ten folder nie może przyjąć duplikatów. Wybierz pusty folder (lub używany wcześniej), który nie jest kategorią i żadnej nie zawiera.',
    invalid_import_dir:
      'Nie można użyć folderu importu na serwerze: musi istnieć, umożliwiać zapis i nie zawierać żadnej kategorii.',
    plan_expired: 'Ten plan jest już nieaktualny – sprawdź ponownie.',
    old_set_aside:
      'Stara książka jest w folderze duplikatów: nowa nie mogła zająć jej miejsca, a starej nie udało się przenieść z powrotem.',
    moved_partly:
      'Udało się przenieść tylko część folderu: reszta jest nadal w starym miejscu. Sprawdź oba.',
    exports_full: 'Folder na skrypty na serwerze jest pełny – usuń z niego stare skrypty.',
    export_too_large: 'Skrypt byłby zbyt duży. Uporządkuj najpierw część egzemplarzy.',
    invalid_export: 'Podaj ścieżki bezwzględne, np. /mnt/user/Comics.',
    backend_unavailable: 'Program w tle nie odpowiada.',
    unknown: 'Coś poszło nie tak.',
  },

  settings: {
    title: 'Ustawienia',
    search: 'Szukaj w ustawieniach',
    searchPlaceholder: 'Szukaj…',
    sectionsLabel: 'Sekcje',
    sections: {
      general: 'Ogólne',
      grid: 'Okładki',
      reader: 'Czytnik',
      thumbs: 'Miniatury',
      storage: 'Pamięć podręczna',
      file: 'Eksport i import',
    },
    results: (count) =>
      pick(count, {
        one: 'Znaleziono # ustawienie',
        few: 'Znaleziono # ustawienia',
        many: 'Znaleziono # ustawień',
        other: 'Znaleziono # ustawienia',
      }),
    noResults: 'Brak pasujących ustawień.',
    labels: {
      'general.language': 'Język',
      'appearance.theme': 'Schemat kolorów',
      'grid.titles': 'Pokazuj nazwę pliku pod każdą okładką',
      'grid.look': 'Wygląd nowej kategorii',
      'grid.size': 'Rozmiar okładek w nowej kategorii',
      'reader.mode': 'Strony',
      'reader.zoom': 'Powiększenie',
      'reader.rtl': 'Czytaj od prawej do lewej (manga)',
      'reader.preload': 'Strony wczytywane z wyprzedzeniem',
      'reader.zoomSlider': 'Pokazuj suwak powiększenia',
      'reader.toolbarPinned': 'Zawsze pokazuj pasek narzędzi',
      'thumbs.auto': 'Twórz brakujące okładki po każdym skanowaniu',
      'thumbs.threads': 'Liczba wątków przy tworzeniu miniatur',
      'covers.readSidecars': 'Używaj miniatur leżących obok książek',
      'covers.writeSidecars': 'Zapisuj nowe okładki obok książek',
      'covers.cacheLimitMb': 'Limit pamięci podręcznej okładek (MB)',
      'reader.cacheLimitMb': 'Limit rozpakowanych stron (MB)',
    },
    hints: {
      'general.language': 'Zmienia się od razu, bez ponownego uruchamiania.',
      'appearance.theme':
        'Ciemny to schemat ze starej wersji Comic Commander; Papier i Tusz powstały z myślą o komiksach.',
      'grid.titles': '',
      'grid.look': 'Kategoria, która była już otwierana, zachowuje swój wygląd.',
      'grid.size': 'Kategoria, która była już otwierana, zachowuje swój rozmiar.',
      'reader.mode': 'Jedna strona naraz albo wszystkie strony jedna pod drugą.',
      'reader.zoom':
        'Do czego czytnik dopasowuje stronę. Czytnik zapamiętuje to, co w nim wybierzesz.',
      'reader.rtl': 'Książki oznaczone tak w ComicInfo są i tak czytane od prawej do lewej.',
      'reader.preload': 'Więcej stron to szybsze przewracanie, ale też większe zużycie pamięci.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Działa po cichu w tle; wyłączenie oszczędza baterię i nie wybudza uśpionego NAS.',
      'thumbs.threads':
        '0 dobiera liczbę odpowiednią dla tego komputera (najwyżej 4). Większa wartość to tyle okładek tworzonych jednocześnie; wymaga więcej pamięci, a na pojedynczym dysku twardym może być wolniejsza.',
      'covers.readSidecars':
        'Pliki takie jak „Tom.jpg” lub „Tom_xl.jpg”, pozostawione tam przez starą wersję Comic Commander.',
      'covers.writeSidecars':
        'Domyślnie wyłączone: Comic Commander niczego nie zapisuje w Twoich folderach z komiksami. Po włączeniu każda nowa okładka jest zapisywana także obok swojej książki („Tom.cbz.jpg”) – istniejące pliki nigdy nie są zastępowane.',
      'covers.cacheLimitMb': 'Gdy brakuje miejsca, najpierw usuwane są najstarsze okładki.',
      'reader.cacheLimitMb':
        'Strony z książek 7z i RAR z kompresją ciągłą są rozpakowywane raz, do czytania.',
    },
    options: {
      'general.language': { system: 'Jak w systemie' },
      'appearance.theme': {
        dark: 'Ciemny',
        light: 'Jasny',
        system: 'Jak w systemie',
        paper: 'Papier',
        ink: 'Tusz',
      },
      'grid.look': { grid: 'Siatka', shelf: 'Półka' },
      'grid.size': {
        category: 'Domyślny dla kategorii',
        smallest: 'Najmniejszy',
        largest: 'Największy',
      },
      'reader.mode': { single: 'Pojedyncza strona', continuous: 'Widok ciągły' },
      'reader.zoom': {
        width: 'Dopasuj szerokość',
        height: 'Dopasuj wysokość',
        page: 'Dopasuj stronę',
        full: 'Rzeczywisty rozmiar',
        custom: 'Własne powiększenie',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'zmienione',
    resetSection: 'Zresetuj tę sekcję',
    resetAll: 'Zresetuj wszystkie ustawienia',
    resetAllQuestion: 'Przywrócić domyślne wartości wszystkich ustawień?',
    reset: 'Zresetuj',
    cancel: 'Anuluj',
    close: 'Zamknij',
    usageTitle: 'Zajęte miejsce',
    usageLoading: 'Obliczanie…',
    coverUsage: (files, size) =>
      `Okładki: ${pick(files, { one: '# plik', few: '# pliki', many: '# plików', other: '# pliku' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Rozpakowane strony: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Wyczyść pamięć okładek',
    clearPages: 'Usuń rozpakowane strony',
    cleared: 'Pamięć podręczna została wyczyszczona.',
    clearFailed: 'Nie udało się wyczyścić pamięci podręcznej.',
    clearWhileJob: 'Nie teraz – trwa tworzenie miniatur.',
    defaultAppTitle: 'Domyślna aplikacja do komiksów',
    defaultAppIntroDirect:
      'Otwieraj pliki komiksów (.cbz, .cbr, .cb7, .cbt) dwukrotnym kliknięciem bezpośrednio w Comic Commander.',
    defaultAppIntroWindows:
      'Zarejestruj Comic Commander dla plików komiksów (.cbz, .cbr, .cb7, .cbt). Jeśli Windows przypisał już któryś format innej aplikacji, otworzą się Ustawienia systemu Windows, aby można było potwierdzić zmianę.',
    defaultAppUnavailable:
      'Domyślną aplikację można ustawić tylko w zainstalowanej wersji (nie w lokalnej wersji deweloperskiej).',
    defaultAppFormatsLabel: 'Formaty komiksów',
    defaultAppLoading: 'Sprawdzanie obecnej domyślnej aplikacji…',
    defaultAppLoadFailed: 'Nie udało się sprawdzić obecnej domyślnej aplikacji.',
    defaultAppIsDefault: 'Domyślna aplikacja',
    defaultAppOther: (app) => `Obecnie: ${app}`,
    defaultAppNotDefault: 'Nie ustawiono',
    defaultAppUnknown: 'Nieznana',
    defaultAppAllSet: 'Comic Commander jest domyślną aplikacją dla wszystkich formatów komiksów.',
    defaultAppApplyAll: 'Ustaw dla wszystkich formatów komiksów',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Ustaw dla # wybranego formatu',
        few: 'Ustaw dla # wybranych formatów',
        many: 'Ustaw dla # wybranych formatów',
        other: 'Ustaw dla # wybranego formatu',
      }),
    defaultAppOpenSettings: 'Ustaw w Ustawieniach systemu Windows…',
    defaultAppSelectAll: 'Zaznacz wszystko',
    defaultAppRefresh: 'Sprawdź ponownie',
    defaultAppApplied:
      'Comic Commander jest teraz domyślną aplikacją dla wybranych formatów komiksów.',
    defaultAppOpenedSettings:
      'Zarejestrowano. Potwierdź formaty komiksów w Ustawieniach systemu Windows – stan odświeży się po powrocie.',
    defaultAppCancelled: 'Anulowano – domyślna aplikacja nie została zmieniona.',
    defaultAppPartial: (failed) => `Nie udało się zmienić niektórych formatów (${failed}).`,
    defaultAppFailed: (reason) => `Nie udało się ustawić domyślnej aplikacji: ${reason}`,
    fileIntro:
      'Wszystkie ustawienia w jednym pliku – do zachowania lub przeniesienia na inny komputer. Nie obejmuje on kategorii ani postępów czytania.',
    fileIntroWeb:
      'Wszystkie ustawienia w jednym pliku. W przeglądarce język, kolory i czytnik dotyczą tego urządzenia, a limity pamięci podręcznej – serwera.',
    export: 'Eksportuj…',
    import: 'Importuj…',
    exported: (name) => `Zapisano jako ${name}.`,
    imported: (count) =>
      pick(count, {
        one: 'Wczytano # ustawienie.',
        few: 'Wczytano # ustawienia.',
        many: 'Wczytano # ustawień.',
        other: 'Wczytano # ustawienia.',
      }),
    importReplaces: 'Import zastępuje obecne ustawienia.',
    chooseFile: 'Plik ustawień',
    warning: {
      broken: (file) =>
        `Plik ustawień był uszkodzony i został odłożony na bok${file ? ` (${file})` : ''}. Obowiązują ustawienia domyślne.`,
      unreadable: 'Nie udało się odczytać ustawień. Zmiany nie są zapisywane.',
      newer_version: 'Ustawienia pochodzą z nowszej wersji. Zmiany nie są zapisywane.',
      invalid_value: (key) => `Pominięto nieprawidłową wartość (${key}).`,
      unknown_dropped: 'Pominięto nieznane ustawienie.',
      not_imported:
        'Opcja „Zapisuj nowe okładki obok książek” nigdy nie jest przejmowana z pliku – włącz ją tutaj, jeśli chcesz z niej korzystać.',
      other: 'Wystąpił problem z ustawieniami.',
    },
    saveFailed: (reason) => `Nie udało się zapisać ustawień: ${reason}`,
    dismiss: 'OK',
  },

  category: {
    menuLabel: 'Kategoria',
    noCategory: 'Brak kategorii',
    manage: 'Zarządzaj kategoriami…',
    importOld: 'Importuj starą konfigurację…',
    rescan: 'Przeskanuj ponownie',
    cancel: 'Anuluj',
    listLabel: 'Komiksy',
    books,
    updated: (ms, now) => `zaktualizowano ${ago(ms, now)}`,
    refreshing: 'odświeżanie…',
    stopInfo: 'Przerwij odczyt ComicInfo (dokończy go następne skanowanie)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Odczytywanie serii, numerów i autorów z książek (ComicInfo.xml) – ' +
      (left === null ? 'pozostały czas nie jest jeszcze znany' : `pozostało: ${left}`),
    scanning: (count, dirs) =>
      `Skanowanie… ${books(count)} w ${pick(dirs, { one: '# folderze', few: '# folderach', many: '# folderach', other: '# folderu' })}`,
    cancelled: (count) => `Skanowanie anulowano – dotąd znaleziono ${booksAcc(count)}`,
    unreachable: (ms) => `Folder jest niedostępny – widoczny jest stan z ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'pominięto # dowiązany folder',
        few: 'pominięto # dowiązane foldery',
        many: 'pominięto # dowiązanych folderów',
        other: 'pominięto # dowiązanego folderu',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# folder nie daje się odczytać',
        few: '# foldery nie dają się odczytać',
        many: '# folderów nie daje się odczytać',
        other: '# folderu nie daje się odczytać',
      }),
    truncated: 'Za dużo książek – lista kończy się na 500 000.',
    noBooks: (exts) => `W tym folderze nie ma książek typu ${exts.join(' ')}.`,
    firstStartTitle: 'Nie ma jeszcze żadnej kategorii',
    firstStartText:
      'Kategoria to folder z komiksami; jest skanowany razem ze wszystkimi podfolderami. Możesz dodać kilka kategorii.',
    createCategory: 'Utwórz kategorię…',
    useComics: (dir) => `Użyj ${dir}`,
    editCategory: 'Edytuj kategorię…',
    configBroken: 'Plik kategorii był uszkodzony i został odłożony na bok.',
    serverRestarted:
      'Serwer został uruchomiony ponownie – widoczne tu okładki i strony są nieaktualne.',
    reload: 'Wczytaj ponownie',
    settingsProblem: 'Wystąpił problem z ustawieniami.',
    openSettings: 'Otwórz ustawienia…',
  },

  grid: {
    gridLabel: 'Komiksy',
    filter: 'Filtr',
    filterPlaceholder: 'Filtr  (+musi  -nie  "po kolei")',
    filterHint:
      'Słowa: co najmniej jedno z nich. +słowo musi wystąpić, -słowo nie może. "kilka słów" (lub \'…\'): dokładnie jedno po drugim.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Wyczyść filtr',
    thumbSize: 'Rozmiar okładek',
    sort: 'Kolejność',
    sortModes: {
      path: 'Folder i nazwa',
      name: 'Nazwa pliku',
      series: 'Seria i numer',
      date: 'Od najnowszych',
      size: 'Od największych',
    },
    views: { flat: 'Wszystkie książki', series: 'Serie', folders: 'Foldery' },
    viewLabel: 'Widok',
    looks: { grid: 'Siatka', shelf: 'Półka' },
    lookLabel: 'Wygląd',
    topOf: { flat: '', series: 'Wszystkie serie', folders: 'Wszystkie foldery' },
    levelNav: 'Poziom',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# tom', few: '# tomy', many: '# tomów', other: '# tomu' })
          : books(total);
      const of =
        kind === 'series'
          ? pick(total, { one: '# tomu', few: '# tomów', many: '# tomów', other: '# tomu' })
          : pick(total, {
              one: '# książki',
              few: '# książek',
              many: '# książek',
              other: '# książki',
            });
      return `${kind === 'series' ? 'Seria' : 'Folder'} ${name}, ${
        count === total ? all : `${n(count)} z ${of}`
      }${read ? `, przeczytane: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Czynności: ${name}`,
    openGroup: 'Otwórz',
    readGroup: 'Czytaj pierwszą nieprzeczytaną',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nazwa', folder: 'folder' },
    toTop: 'Na początek',
    toBottom: 'Na koniec',
    noMatch: 'Żadna książka nie pasuje do filtra.',
    focused: (name, pos, count) => `${name}, ${n(pos)} z ${n(count)}`,
    bookMenu: (name) => `Czynności: ${name}`,
    read: 'Czytaj',
    openExternal: 'Otwórz w domyślnej aplikacji',
    download: 'Pobierz',
    reveal: reveal(),
    filterSeries: 'Filtruj serię',
    openFolder: 'Otwórz folder',
    copyPath: 'Kopiuj ścieżkę',
    copied: 'Skopiowano ścieżkę.',
    notCopied: 'Nie udało się skopiować ścieżki – przeglądarka pozwala na to tylko przez HTTPS.',
  },

  reader: {
    back: 'Wróć do okładek',
    backKey: 'Esc',
    page: (page, count) => `Strona ${page} z ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Przejdź do strony',
    loading: 'Otwieranie książki…',
    unpacking: 'Rozpakowywanie…',
    modeSingle: 'Pojedyncza strona (S)',
    modeContinuous: 'Widok ciągły (S)',
    zoom: 'Powiększenie',
    zoomMode: 'Tryb powiększenia',
    fitWidth: 'Dopasuj szerokość',
    fitHeight: 'Dopasuj wysokość',
    fitPage: 'Dopasuj stronę',
    fullSize: 'Rzeczywisty rozmiar',
    fullSizeIcon: '1:1',
    custom: 'Własne powiększenie',
    zoomSlider: 'Pokaż suwak powiększenia',
    percent: (p) => `${p}%`,
    rotateLeft: 'Obróć w lewo',
    rotateRight: 'Obróć w prawo',
    toolbarPinned: 'Zawsze pokazuj pasek narzędzi',
    zoomIs: (label) => `Powiększenie: ${label}`,
    rotated: (deg) => `Obrócono o ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Od prawej do lewej (M)',
    mangaFromInfo: 'Od prawej do lewej – tak wskazuje książka (ComicInfo) (M)',
    fullscreen: 'Pełny ekran (F11)',
    nextBook: 'Następna książka (])',
    prevBook: 'Poprzednia książka ([)',
    pageFailed: 'Nie można wyświetlić tej strony.',
    retry: 'Spróbuj ponownie',
    bookFailed: 'Nie można odczytać tej książki.',
    openExternal: 'Otwórz w domyślnej aplikacji',
    download: 'Pobierz',
    readerLabel: (name) => `Czytnik: ${name}`,
    firstOfList: 'To pierwsza książka na liście.',
    lastOfList: 'To ostatnia książka na liście.',
  },

  menus: {
    menuBar: 'Menu',
    file: 'Plik',
    view: 'Widok',
    category: 'Kategoria',
    read: 'Czytanie',
    help: 'Pomoc',
    order: 'Kolejność',
    zoom: 'Powiększenie',
    paletteTitle: 'Paleta poleceń',
    palettePlaceholder: 'Wpisz polecenie…',
    paletteEmpty: 'Brak pasujących poleceń.',
    aboutTitle: 'Comic Commander – informacje',
    aboutText:
      'Przeglądarka komiksów CBZ, CBR, CB7, CBT i PDF – z siatką okładek i wbudowanym czytnikiem.',
    version: 'Wersja',
    platform: 'Platforma',
    license: 'Licencja',
    licenseText: 'MIT',
    components: 'Składniki',
    componentsText:
      'Składniki open source i ich licencje: THIRD-PARTY-NOTICES.txt (dołączony do aplikacji)',
    source: 'Kod źródłowy',
    close: 'Zamknij',
  },

  categories: {
    manageTitle: 'Zarządzanie kategoriami',
    listLabel: 'Kategorie',
    untitled: '(nowa kategoria)',
    add: 'Dodaj',
    remove: 'Usuń',
    moveUp: 'W górę',
    moveDown: 'W dół',
    importOld: 'Importuj starą konfigurację…',
    title: 'Tytuł',
    titlePlaceholder: 'Jeśli pusty: nazwa folderu',
    folder: 'Folder',
    folderPlaceholder: '/ścieżka/do/komiksów lub ~/Comics',
    folderPlaceholderWeb: 'Folder na serwerze, np. /comics',
    choose: 'Wybierz…',
    extensions: 'Typy plików',
    icon: 'Ikona',
    sizes: 'Rozmiary miniatur',
    width: 'Szerokość',
    height: 'Wysokość',
    suffix: 'Sufiks (sidecar)',
    suffixHint: 'Sufiks starych plików miniatur leżących obok książek, np. „_xl” dla „Tom_xl.jpg”.',
    defaultSize: 'Domyślny',
    addSize: 'Dodaj rozmiar',
    removeSize: 'Usuń rozmiar',
    initialFilter: 'Filtr początkowy',
    initialFilterHint: 'Stosowany przy pierwszym otwarciu kategorii.',
    empty:
      'Nie ma jeszcze żadnej kategorii. Dodaj ją lub zaimportuj konfigurację starej wersji Comic Commander.',
    save: 'Zapisz',
    cancel: 'Anuluj',
    discardQuestion: 'Odrzucić zmiany?',
    discard: 'Odrzuć',
    keepEditing: 'Edytuj dalej',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Wybierz folder.';
        case 'no_extension':
          return 'Wybierz co najmniej jeden typ plików.';
        case 'no_size':
          return 'Potrzebny jest co najmniej jeden rozmiar miniatur.';
        case 'too_many_sizes':
          return 'Najwyżej pięć rozmiarów miniatur.';
        case 'size_out_of_range':
          return 'Rozmiary muszą być liczbami całkowitymi od 32 do 2000 px.';
        case 'bad_suffix':
          return 'Sufiks nie może zawierać znaków / \\ : i może mieć najwyżej 20 znaków.';
      }
    },
    importTitle: 'Import starej konfiguracji',
    importIntro: (file) => `Kategorie znalezione w ${file}:`,
    importNone: 'Plik nie zawiera żadnej kategorii, której można użyć.',
    importColTitle: 'Tytuł',
    importColFolder: 'Folder',
    importColTypes: 'Typy plików',
    importColSizes: 'Rozmiary',
    importColNotes: 'Uwagi',
    importSkipped: 'Nie zaimportowano:',
    importAdd: 'Dodaj wybrane',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Nie znaleziono folderu (mimo to zaimportowano).';
        case 'unsupported_extension':
          return `Typ pliku ${note.detail ?? ''} nie jest obsługiwany.`;
        case 'duplicate':
          return 'Już istnieje.';
        case 'invalid_dims':
          return `Rozmiar ${note.detail ?? ''} wykracza poza zakres 32–2000 px.`;
        case 'invalid_dir':
          return 'Ścieżka folderu nie jest bezwzględna.';
        case 'no_extension':
          return 'Brak obsługiwanego typu plików.';
        case 'too_many':
          return 'Osiągnięto limit 50 kategorii.';
      }
    },
  },

  folders: {
    label: 'Foldery na serwerze',
    roots: 'Biblioteka',
    listLabel: (path) => `Foldery w ${path}`,
    up: 'Folder wyżej',
    open: 'Otwórz',
    use: 'Użyj tego folderu',
    close: 'Zamknij',
    loading: 'Wczytywanie…',
    empty: 'Nie ma tu folderów.',
    truncated: 'Widocznych jest tylko pierwszych 2000 folderów.',
  },

  jobs: {
    thumbsTitle: 'Tworzenie miniatur',
    thumbsIntro:
      'Tworzy brakujące okładki we wszystkich rozmiarach, dzięki czemu siatka przewija się bez czekania. Z aplikacji można nadal korzystać, a to okno – zamknąć.',
    scope: 'Kategorie',
    allCategories: 'Wszystkie kategorie',
    start: 'Rozpocznij',
    pause: 'Wstrzymaj',
    resume: 'Wznów',
    cancel: 'Anuluj',
    close: 'Zamknij',
    again: 'Uruchom ponownie',
    counting: (found, existing) => `Liczenie… brakujące: ${n(found)}, już gotowe: ${n(existing)}`,
    progressLabel: 'Postęp',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Utworzone',
    skipped: 'Bez obrazu',
    errors: 'Błędy',
    elapsed: 'Upłynęło',
    remaining: 'Pozostało',
    current: 'Teraz',
    paused: 'Wstrzymano',
    doneMessage: (count) =>
      pick(count, {
        one: 'Utworzono # miniaturę.',
        few: 'Utworzono # miniatury.',
        many: 'Utworzono # miniatur.',
        other: 'Utworzono # miniatury.',
      }),
    cancelledMessage: (count) =>
      pick(count, {
        one: 'Anulowano – dotąd utworzono # miniaturę.',
        few: 'Anulowano – dotąd utworzono # miniatury.',
        many: 'Anulowano – dotąd utworzono # miniatur.',
        other: 'Anulowano – dotąd utworzono # miniatury.',
      }),
    nothingToDo: 'Wszystkie okładki są już gotowe.',
    errorListTitle: (count) => `Książki z błędami (${n(count)})`,
    toolbar: (percent) => `Miniatury ${percent}%`,
    toolbarCounting: 'Miniatury: liczenie…',
    menuItem: 'Utwórz miniatury…',
  },

  filing: {
    title: {
      imports: 'Import nowych komiksów',
      loose: 'Grupowanie luźnych komiksów',
      empty: 'Usuwanie pustych folderów',
      regroup: 'Przegrupowanie komiksów',
    },
    intro: {
      imports: 'Przegląda książki w folderze importu i dla każdej proponuje miejsce.',
      loose:
        'Szuka książek, które leżą obok folderów biblioteki albo mają osobny folder na każdy tom („Godzilla 01”, „Godzilla 02”), i proponuje dla nich folder.',
      empty: 'Szuka folderów, w których nie ma żadnego pliku.',
      regroup:
        'Zmienia układ folderów serii. Przenoszone są całe foldery wraz z zawartością; ich nazwy się nie zmieniają.',
    },
    nothingChanges: 'Nic się nie zmieni bez Twojej zgody.',
    importFolder: (dir) => `Folder importu: ${dir}`,
    look: 'Sprawdź',
    lookAgain: 'Sprawdź ponownie',
    lookCancelled: 'Anulowano – niczego nie zmieniono.',
    keptPlan:
      'Ten plan powstał przed wczytaniem strony. Sprawdź ponownie, aby uwzględnić nowsze książki.',
    step: {
      listing: 'Tworzenie listy książek…',
      reading: 'Odczytywanie nowych książek…',
      comparing: 'Porównywanie z biblioteką…',
      planning: 'Dobieranie folderów…',
      folders: 'Szukanie pustych folderów…',
      filing: 'Przenoszenie…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} z ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Postęp',
    paused: 'Wstrzymano',
    pause: 'Wstrzymaj',
    resume: 'Wznów',
    cancel: 'Anuluj',
    close: 'Zamknij',
    nothing: {
      imports: 'W folderze importu nie ma książek.',
      loose: 'Wszystkie książki leżą w folderach biblioteki.',
      empty: 'Nie ma pustych folderów.',
      regroup: 'Wszystkie foldery serii mają już ten układ.',
    },
    layoutLabel: 'Nowe foldery',
    layout: {
      auto: 'Tak jak w bibliotece',
      letters2: 'a/ab/Seria',
      letters1: 'a/Seria',
      series: 'Seria',
      flat: 'Bez folderów',
    },
    proposed: (shape) =>
      `W bibliotece nie ma folderów, z których można odczytać układ. Propozycja: ${shape} – powyżej możesz wybrać inny.`,
    order: (branches) => `Rozpoznany układ: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nowe egzemplarze książek, które już są',
    discard: {
      delete: 'Usuń na zawsze',
      move: 'Przenieś do folderu duplikatów',
    },
    why: {
      new: 'Nowe',
      copy: 'Już w bibliotece',
      better: 'Lepsze niż w bibliotece',
      askCopy: 'Być może już w bibliotece',
      askBranch: 'Gdzie jest ich miejsce?',
      taken: 'Inny plik ma tam już tę nazwę',
      noSeries: 'Nazwa nie wskazuje serii',
      unreadable: 'Nie można odczytać',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Zajmą miejsce starego egzemplarza, który trafi do folderu duplikatów.',
      askCopy: 'Nic się z nimi nie stanie, dopóki czegoś nie wybierzesz.',
      askBranch: 'Nic się z nimi nie stanie, dopóki czegoś nie wybierzesz.',
      taken: 'Zostają tam, gdzie są.',
      noSeries: 'Umieść je w folderze o nazwie serii i sprawdź ponownie.',
      unreadable: 'Zostają tam, gdzie są.',
    },
    needsDuplicates:
      'Książki zastępuje tylko serwer z folderem duplikatów (CC_DUPLICATES_MOVE_DIR).',
    allTo: 'Wszystkie z nich',
    pages,
    sameAs: (path) => `taka sama jak ${path}`,
    maybeSameAs: (path) => `podobna do ${path}`,
    whatWith: (name) => `Co zrobić z: ${name}`,
    stay: 'Pozostaw na miejscu',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nowy folder)' : ''}`,
    discardIt: { delete: 'Usuń', move: 'Do duplikatów' },
    replaceIt: 'Zastąp starą',
    showMore: (count) => `Pokaż jeszcze ${n(count)}`,
    more: (count) =>
      pick(count, {
        one: 'Jeszcze # pojawi się przy następnym sprawdzeniu.',
        few: 'Jeszcze # pojawią się przy następnym sprawdzeniu.',
        many: 'Jeszcze # pojawi się przy następnym sprawdzeniu.',
        other: 'Jeszcze # pojawi się przy następnym sprawdzeniu.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: 'Okładka # książki z biblioteki nie jest znana',
        few: 'Okładki # książek z biblioteki nie są znane',
        many: 'Okładki # książek z biblioteki nie są znane',
        other: 'Okładki # książki z biblioteki nie są znane',
      })}: drugi egzemplarz da się wtedy rozpoznać tylko po nazwie. Pomoże polecenie „Utwórz miniatury”.`,
    mountPoints:
      'Miejsce dysku, który nie jest teraz zamontowany, też wygląda na puste: sprawdź, czy nie ma go na liście.',
    folderCount: (count) => `Puste, razem z pustymi podfolderami: ${folders(count)}`,
    emptyToo: 'Puste foldery też są usuwane.',
    intoSeries: 'Do folderu swojej serii',
    merges: 'Foldery tej samej serii',
    mergesHint:
      'Ich książki trafią do jednego folderu; książka, której nazwa pliku jest tam już zajęta, zostaje na miejscu.',
    nearly: 'Być może ta sama seria',
    seriesHint:
      'Wybierz książki jednej serii i wpisz jej nazwę: trafią do jej folderu – istniejącego lub nowego.',
    seriesName: 'Nazwa serii',
    giveSeries: 'Przypisz',
    clearSeries: 'Cofnij przypisanie',
    filterBooks: 'Filtruj książki',
    lastBooks: (count, when) => `Ostatnio przeniesiono: ${books(count)}, ${when}.`,
    undoingBooks: 'Książki wrócą tam, skąd zostały ostatnio zabrane.',
    regroupHint: (command: string) =>
      `Książki z tej samej serii nie są tu łączone. Służy do tego polecenie „${command}”.`,
    areaLabel: 'Część biblioteki',
    wholeCategory: 'Cała kategoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nowy układ',
    chooseShape: 'Wybierz',
    askShape:
      'Wybierz nowy układ: zanim cokolwiek zostanie przeniesione, zobaczysz listę folderów.',
    lastRun: (count, area, shape, when) =>
      `Ostatnio przeniesiono: ${folders(count)}${area ? ` z ${area}` : ''} do układu ${shape}, ${when}.`,
    undo: 'Cofnij…',
    undoing: 'Foldery wrócą tam, skąd zostały ostatnio zabrane.',
    notBack: 'Nie cofaj',
    nothingBack: 'Z ostatniego przeniesienia niczego nie można cofnąć.',
    filterFolders: 'Filtruj foldery',
    allFolders: 'Wszystkie',
    moveFolder: (from, to) => `Przenieś ${from} do ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – tam już coś jest, więc folder zostaje`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Nie wybrano żadnego folderu.'
        : `Do przeniesienia: ${folders(count)} (${books(bookCount)})`,
    regroupStays: 'Co pozostaje bez zmian',
    there: (count) =>
      pick(count, {
        one: '# folder jest już na właściwym miejscu',
        few: '# foldery są już na właściwym miejscu',
        many: '# folderów jest już na właściwym miejscu',
        other: '# folderu jest już na właściwym miejscu',
      }),
    loose: (count) =>
      pick(count, {
        one: '# luźna książka',
        few: '# luźne książki',
        many: '# luźnych książek',
        other: '# luźnej książki',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# inny folder',
        few: '# inne foldery',
        many: '# innych folderów',
        other: '# innego folderu',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: 'Przeniesiono # folder serii.',
        few: 'Przeniesiono # foldery serii.',
        many: 'Przeniesiono # folderów serii.',
        other: 'Przeniesiono # folderu serii.',
      }),
    emptyGone: (count) => `Usunięto pustych folderów: ${n(count)}.`,
    skippedFolders: (count) => `Pozostawiono na miejscu: ${folders(count)}`,
    unknownFolder: 'Folder',
    folderBecause: {
      already_exists: 'Coś o tej nazwie już tam jest.',
      not_found: 'Folderu już nie ma.',
      plan_expired: 'Folder zmienił się od czasu sprawdzenia.',
      other_drive: 'Trafiłby na inny dysk – foldery są tylko przenoszone, nigdy kopiowane.',
      move_failed: 'Nie udało się przenieść folderu.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} do umieszczenia${newFolders ? ` (nowe: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} do zastąpienia` : '',
        stay
          ? pick(stay, {
              one: '# książka zostaje',
              few: '# książki zostają',
              many: '# książek zostaje',
              other: '# książki zostaje',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nowy egzemplarz zostanie na zawsze usunięty z folderu importu.',
        few: '# nowe egzemplarze zostaną na zawsze usunięte z folderu importu.',
        many: '# nowych egzemplarzy zostanie na zawsze usuniętych z folderu importu.',
        other: '# nowego egzemplarza zostanie na zawsze usunięte z folderu importu.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nowy egzemplarz trafi do folderu duplikatów.',
        few: '# nowe egzemplarze trafią do folderu duplikatów.',
        many: '# nowych egzemplarzy trafi do folderu duplikatów.',
        other: '# nowego egzemplarza trafi do folderu duplikatów.',
      }),
    apply: {
      books: 'Wykonaj',
      regroup: 'Przenieś foldery',
      back: 'Przenieś z powrotem',
      folders: (count) => `Usuń ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        `Umieszczono ${booksAcc(filed)}`,
        replaced ? `zastąpiono ${n(replaced)}` : '',
        discarded ? `odrzucono ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Usunięto: ${folders(count)}.`,
    foldersLeft: (count) => `Nie są już puste, więc zostają: ${folders(count)}.`,
    stopped: 'Anulowano – reszta pozostała nietknięta.',
    coversLeft: (count) =>
      pick(count, {
        one: 'Nie udało się przenieść # obrazu okładki.',
        few: 'Nie udało się przenieść # obrazów okładek.',
        many: 'Nie udało się przenieść # obrazów okładek.',
        other: 'Nie udało się przenieść # obrazu okładki.',
      }),
    skipped: (count) => `Pozostawiono na miejscu: ${books(count)}`,
    unknownBook: 'Książka',
    skippedBecause: {
      already_exists: 'Jest tam już plik o tej nazwie.',
      duplicate_changed: 'Plik zmienił się od czasu sprawdzenia albo jednak nie jest kopią.',
      other_drive: 'Jest na innym dysku – pliki są tylko przenoszone, nigdy kopiowane.',
    },
    toolbar: (percent) => (percent === null ? 'Porządkowanie…' : `Porządkowanie ${percent}%`),
  },

  duplicates: {
    find: 'Znajdź duplikaty…',
    findTitle: 'Wyszukiwanie duplikatów',
    intro: (category) =>
      `Szuka w kategorii „${category}” książek, które występują podwójnie: ten sam plik, ten sam tom w innym skanie, pliku lub formacie albo ta sama nazwa.`,
    noCategory: 'Najpierw otwórz kategorię z książkami.',
    stages: 'Szukaj',
    stageIdentical: 'Identyczne pliki (zawsze)',
    stageSimilar: 'Te same pierwsze strony w innym pliku lub formacie',
    stageScan: 'Ten sam tom w innym skanie – porównuje wszystkie strony prawdopodobnych par',
    stageName: 'Ta sama nazwa (Tom 01 / Tom 1) – propozycja do potwierdzenia',
    markSimilar:
      'Od razu zaznaczaj do usunięcia egzemplarze z tymi samymi stronami (w przeciwnym razie tylko identyczne pliki – resztę potwierdzasz w każdej grupie)',
    markScan:
      'Zaznaczaj też inny skan tego samego tomu, gdy zgadza się co najmniej 90% stron (tylko w obrębie tego samego folderu najwyższego poziomu, nigdy ten z większymi stronami; wersja czarno-biała lub w innym języku może wyglądać tak samo)',
    scope: 'Gdzie szukać',
    scopeAll: (count) => `W całej kategorii (${books(count)})`,
    scopePart: (name, count) => `Tylko w „${name}” (${books(count)})`,
    threshold: 'Jak podobne muszą być pierwsze strony',
    thresholds: { strict: 'Bardzo podobne', normal: 'Normalnie', loose: 'Mniej więcej' },
    rulesTitle: 'Który egzemplarz zostaje',
    rulesHint: 'Od góry do dołu: decyduje pierwsza reguła, która odróżnia egzemplarze.',
    rule: {
      complete: 'Bez brakujących stron',
      noCopyName: 'Nazwa bez słowa „kopia”',
      nameStyle: 'Preferowany zapis nazwy',
      format: 'Preferowany format',
      resolution: 'Większe strony (od 15%)',
      noExtras: 'Bez dodatkowych stron na początku lub końcu',
      pages: 'Więcej stron',
      shortestPath: 'Krótsza ścieżka',
      largerFile: 'Większy plik',
      newest: 'Najnowszy',
      oldest: 'Najstarszy',
      hasComicInfo: 'Z ComicInfo',
      sameBytes: 'Pierwszy z identycznych plików',
      preferred: 'Ten z biblioteki',
    },
    nameStyle: 'Zapis nazw',
    nameStyles: {
      underscores: 'Z podkreśleniami (Asterix_01)',
      spaces: 'Ze spacjami (Asterix 01)',
    },
    ruleUp: (name) => `Przenieś „${name}” w górę`,
    ruleDown: (name) => `Przenieś „${name}” w dół`,
    formatOrder: 'Formaty, od preferowanego',
    formatUp: (name) => `Zwiększ priorytet ${name}`,
    start: 'Szukaj',
    again: 'Szukaj ponownie',
    pause: 'Wstrzymaj',
    resume: 'Wznów',
    cancel: 'Anuluj',
    close: 'Zamknij',
    show: (count) =>
      pick(count, {
        one: 'Pokaż # grupę',
        few: 'Pokaż # grupy',
        many: 'Pokaż # grup',
        other: 'Pokaż # grupy',
      }),
    phase: {
      listing: 'Tworzenie listy książek…',
      hashing: 'Porównywanie plików…',
      fingerprinting: 'Porównywanie pierwszych stron…',
      scanning: 'Porównywanie wszystkich stron prawdopodobnych par…',
      grouping: 'Grupowanie wyników…',
    },
    starting: 'Uruchamianie…',
    progressLabel: 'Postęp',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Wstrzymano',
    none: 'Nie znaleziono duplikatów.',
    found: (g, b) => `Znaleziono: ${groups(g)}, ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`bez sprawdzenia zawartości: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`nieotwarte: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['nie szukano innych skanów'] : []),
        ...(left.scanning ? [`bez porównania strona po stronie: ${books(left.scanning)}`] : []),
      ];
      return `Wyszukiwanie anulowano – wynik jest niepełny${parts.length ? ` (${parts.join('; ')})` : ''}. Ponowne wyszukiwanie zacznie od tego miejsca.`;
    },
    duration: (time) => `Czas ${time}`,
    times: (no, of, time, left) =>
      `Etap ${n(no)} z ${n(of)} · Czas ${time}${left === null ? '' : ` · do końca etapu: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'niecała minuta';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `około ${m} min`
        : m === 0
          ? `około ${h} godz.`
          : `około ${h} godz. ${m} min`;
    },
    truncatedNote: 'Ponad 200 000 książek – reszty nie sprawdzono.',
    notComparable: (count) =>
      `Nie udało się porównać stron: ${books(count)} (jednokolorowa strona tytułowa).`,
    scanNotComparable: (count) =>
      `Nie udało się porównać strona po stronie: ${books(count)} (mniej niż 5 stron, zbyt duże lub uszkodzone).`,
    failedBooks: (count) => `Nie udało się odczytać: ${books(count)}.`,
    cachePartly:
      'Nie udało się zapamiętać wszystkiego, co odczytano – następne wyszukiwanie odczyta część książek ponownie.',
    cacheNone:
      'Nie udało się zapisać tego, co odczytano – następne wyszukiwanie zacznie od początku.',
    toolbarDone: (g) => `Duplikaty: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Duplikaty…' : `Duplikaty ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Duplikaty · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `Do usunięcia: ${n(count)} z ${groupsGen(from)} (${bytes(size)})`,
    suggested: (count) => `do decyzji: ${n(count)}`,
    groupPlan: (remove, open) =>
      `1 zostaje, do usunięcia: ${n(remove)}${open ? `, do decyzji: ${n(open)}` : ''}`,
    undecided: (count) => `nierozstrzygnięte: ${n(count)}`,
    groupsLabel: 'Grupy',
    copiesLabel: (pos, count, kind) => `Grupa ${n(pos)} z ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'rozstrzygnięta',
    groupUndecided: 'nierozstrzygnięta',
    groupNothing: 'nic do usunięcia',
    groupShown: 'do wiadomości',
    onlyShown: (count) => `do wiadomości: ${n(count)}`,
    kind: {
      identical: 'identyczne',
      scan: 'ten sam tom',
      similar: 'te same pierwsze strony',
      contained: 'jedna w drugiej',
      partial: 'częściowo takie same',
      name: 'ta sama nazwa',
    },
    state: {
      keep: 'Zostaje',
      remove: 'Do usunięcia',
      suggested: 'Kopia? – Ty decydujesz',
      same: 'Ten sam plik (inna nazwa)',
      open: 'Nierozstrzygnięte',
      shown: 'To nie kopia – tylko do wiadomości',
    },
    reason: (rule) => `powód: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'Twój wybór',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `w środku ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} na stronę`,
    brokenPages: (count) =>
      pick(count, {
        one: '# strona nie do odczytania',
        few: '# strony nie do odczytania',
        many: '# stron nie do odczytania',
        other: '# strony nie do odczytania',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediana)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}% stron jest też w ${name === null ? 'zachowanym egzemplarzu' : `„${name}”`}`,
    containedIn: (name) => `zawiera się w „${name}”`,
    contains: (name) => `zawiera „${name}”`,
    samePages: 'wszystkie strony takie same',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} tylko tutaj, ${AT[at]}`
        : mine === 0
          ? `brakuje tu ${pick(theirs, { one: '# strony', few: '# stron', many: '# stron', other: '# strony' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# strona się różni',
                few: '# strony się różnią',
                many: '# stron się różni',
                other: '# strony się różni',
              })}, ${AT[at]}`
            : `${pages(mine)} tutaj, ${n(theirs)} tam, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'i jeszcze # różnica',
        few: 'i jeszcze # różnice',
        many: 'i jeszcze # różnic',
        other: 'i jeszcze # różnicy',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'wzorzec' : `różnica ${d} z 64`),
    links: (count) =>
      pick(count, {
        one: '# nazwa tego pliku',
        few: '# nazwy tego pliku',
        many: '# nazw tego pliku',
        other: '# nazwy tego pliku',
      }),
    keepThis: 'Zachowaj ten',
    mark: 'Usuń',
    unmark: 'Nie usuwaj',
    read: 'Czytaj',
    applyRules: 'Zastosuj reguły',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Uporządkuj…'
        : `Uporządkuj ${copies(count)} z ${groupsGen(from)} (${bytes(size)})…`,
    more: 'Więcej…',
    less: 'Mniej',
    advanced: 'Zaawansowane: czego szukać i który egzemplarz zostaje',
    script: 'Eksportuj skrypt…',
    rules: 'Reguły…',
    help: 'Enter zachowuje egzemplarz, spacja go zaznacza, Delete porządkuje zaznaczone.',
    webNote:
      'Enter zachowuje egzemplarz, spacja go zaznacza. Ten serwer nie ma folderu duplikatów: wyeksportuj skrypt i uruchom go samodzielnie albo wskaż folder (instrukcja serwera, „Cleaning up duplicates”).',
    empty: 'Nie ma już duplikatów.',
    dedupeTitle: { trash: 'Porządkowanie duplikatów', move: 'Przenoszenie do folderu duplikatów' },
    wayLegend: 'Dokąd',
    wayTrash: 'Do kosza',
    wayMove: 'Do folderu duplikatów',
    wayFolder: (path) => `Folder: ${path}`,
    wayNoFolder: 'Nie wybrano jeszcze folderu.',
    wayFolderHint:
      'Pusty folder na tym samym dysku. Ścieżka wewnątrz kategorii zostaje zachowana, skanowanie pomija ten folder, a opróżniasz go samodzielnie.',
    chooseFolder: 'Wybierz folder…',
    onlyCertain: (count) =>
      `Nie obejmuje: ${books(count)} – serwer przenosi tylko egzemplarze, w których zgadza się każdy bajt albo wszystkie strony.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: 'Nie udało się przenieść # obrazu okładki leżącego obok.',
        few: 'Nie udało się przenieść # obrazów okładek leżących obok.',
        many: 'Nie udało się przenieść # obrazów okładek leżących obok.',
        other: 'Nie udało się przenieść # obrazu okładki leżącego obok.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${pick(count, {
        one: '# książka',
        few: '# książki',
        many: '# książek',
        other: '# książki',
      })} z ${groupsGen(g)} ${pick(count, { one: 'trafi', few: 'trafią', many: 'trafi', other: 'trafi' })} ${TO[way]} (${bytes(size)}) razem z leżącymi obok obrazami okładek. Każda jest tuż przed tym jeszcze raz sprawdzana – plik zmieniony od czasu wyszukiwania zostaje.`,
    dedupeKeep: 'zostaje',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# grupa bez decyzji pozostaje bez zmian.',
        few: '# grupy bez decyzji pozostają bez zmian.',
        many: '# grup bez decyzji pozostaje bez zmian.',
        other: '# grupy bez decyzji pozostaje bez zmian.',
      }),
    dedupePartial:
      'Wyszukiwanie anulowano: wśród niesprawdzonych książek może być lepszy egzemplarz.',
    dedupeConfirm: (count, way) => `Przenieś ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Niczego nie przeniesiono ${TO[way]}.`
        : `Przeniesiono ${booksAcc(count)} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Anulowano – reszta zostaje tam, gdzie jest.',
    dedupeSkipped: (count) => `Pozostawiono na miejscu: ${books(count)}:`,
    scriptTitle: 'Eksport skryptu porządkującego',
    scriptIntro: (count, size) =>
      `Skrypt powłoki (${copies(count)}, ${bytes(size)}), który czytasz i uruchamiasz samodzielnie tam, gdzie leży biblioteka – Comic Commander nigdy go nie uruchamia. Przed każdym krokiem skrypt jeszcze raz sprawdza pliki.`,
    scriptAction: 'Co robi skrypt',
    scriptMove: 'Przenosi egzemplarze do folderu',
    scriptDelete: 'Usuwa egzemplarze na zawsze',
    scriptTarget: 'Folder na egzemplarze',
    scriptTargetHint:
      'Pusty lub już wcześniej do tego używany; ze ścieżką obowiązującą tam, gdzie działa skrypt.',
    scriptReplace: 'Zastąp początek ścieżek',
    scriptReplaceHint:
      'Gdy biblioteka ma inną ścieżkę tam, gdzie działa skrypt – w kontenerze /comics, na hoście /mnt/user/Comics.',
    scriptFrom: 'Początek tutaj',
    scriptTo: 'Początek tam',
    scriptPreview: 'Pierwsze kroki',
    scriptPreviewing: 'Tworzenie podglądu…',
    scriptMaking: 'Tworzenie skryptu…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# ścieżka zaczyna się inaczej i pozostaje bez zmian.',
        few: '# ścieżki zaczynają się inaczej i pozostają bez zmian.',
        many: '# ścieżek zaczyna się inaczej i pozostaje bez zmian.',
        other: '# ścieżki zaczyna się inaczej i pozostaje bez zmian.',
      }),
    scriptLeftOut: (count) =>
      `Pominięto ${copies(count)}: nazwy ze znakami sterującymi nie mogą znaleźć się w skrypcie.`,
    scriptSave: 'Zapisz…',
    scriptDownload: 'Pobierz',
    scriptStore: 'Zapisz na serwerze',
    scriptCopy: 'Kopiuj',
    scriptSaved: (name) => `Zapisano: ${name}. Uruchom poleceniem: sh <plik>`,
    scriptStored: (path) =>
      `Zapisano: ${path} – to ścieżka w kontenerze; na hoście szukaj w folderze podłączonym jako /config. Uruchom tam poleceniem: sh <plik>`,
    scriptCopied: 'Skopiowano.',
    scriptNotCopied: 'Nie udało się skopiować – użyj pliku.',
  },
};

export default texts;
