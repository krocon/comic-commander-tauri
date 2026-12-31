import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('fi');
const books = (count: number) => pick(count, { one: '# kirja', other: '# kirjaa' });
const folders = (count: number) => pick(count, { one: '# kansio', other: '# kansiota' });
const groups = (count: number) => pick(count, { one: '# ryhmä', other: '# ryhmää' });
/** „5 kappaletta 3 ryhmästä“. */
const fromGroups = (count: number) => pick(count, { one: '# ryhmästä', other: '# ryhmästä' });
const copies = (count: number) => pick(count, { one: '# kappale', other: '# kappaletta' });
const pages = (count: number) => pick(count, { one: '# sivu', other: '# sivua' });
const toRemove = (count: number) => pick(count, { one: '# poistettava', other: '# poistettavaa' });

const TO = { trash: 'roskakoriin', move: 'kaksoiskappalekansioon' };
const AT = { start: 'alussa', middle: 'keskellä', end: 'lopussa' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Näytä Finderissa';
    case 'explorer':
      return 'Näytä Resurssienhallinnassa';
    default:
      return 'Näytä tiedostonhallinnassa';
  }
}

function ago(ms: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - ms) / 60_000);
  if (minutes < 1) return 'juuri äsken';
  if (minutes < 60) return `${minutes} min sitten`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} t sitten` : dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategoria ${i + 1}`]),
    ),
    'app.palette': 'Komentopaletti…',
    'app.manageCategories': 'Hallitse kategorioita…',
    'app.importConfig': 'Tuo vanhat määritykset…',
    'app.generateThumbs': 'Luo pikkukuvat…',
    'app.findDuplicates': 'Etsi kaksoiskappaleet…',
    'app.showDuplicates': 'Näytä kaksoiskappaleet',
    'app.importBooks': 'Tuo uudet sarjakuvat…',
    'app.groupBooks': 'Ryhmitä irralliset sarjakuvat…',
    'app.regroupBooks': 'Ryhmitä sarjakuvat uudelleen…',
    'app.removeEmptyFolders': 'Poista tyhjät kansiot…',
    'app.settings': 'Asetukset…',
    'app.defaultApp': 'Aseta sarjakuvien oletussovellukseksi…',
    'app.about': 'Tietoja Comic Commanderista',
    'app.quit': 'Lopeta',
    'app.rescan': 'Skannaa kategoria uudelleen',
    'app.focusMenu': 'Valikkorivi',
    'view.focusFilter': 'Suodatin',
    'view.mode.flat': 'Näkymä: kaikki kirjat',
    'view.mode.series': 'Näkymä: sarjat',
    'view.mode.folders': 'Näkymä: kansiot',
    'view.look.grid': 'Ulkoasu: ruudukko',
    'view.look.shelf': 'Ulkoasu: hylly',
    'view.look.toggle': 'Vaihda ruudukko / hylly',
    'view.sizeUp': 'Suuremmat kansikuvat',
    'view.sizeDown': 'Pienemmät kansikuvat',
    'view.sort.path': 'Järjestys: kansio ja nimi',
    'view.sort.name': 'Järjestys: tiedostonimi',
    'view.sort.series': 'Järjestys: sarja ja numero',
    'view.sort.date': 'Järjestys: uusimmat ensin',
    'view.sort.size': 'Järjestys: suurimmat ensin',
    'view.toTop': 'Alkuun',
    'view.toBottom': 'Loppuun',
    'grid.left': 'Kohdistin vasemmalle',
    'grid.right': 'Kohdistin oikealle',
    'grid.up': 'Kohdistin ylös',
    'grid.down': 'Kohdistin alas',
    'grid.pageUp': 'Sivu ylös',
    'grid.pageDown': 'Sivu alas',
    'grid.home': 'Ensimmäinen kirja',
    'grid.end': 'Viimeinen kirja',
    'grid.read': 'Lue',
    'grid.menu': 'Kirjan toiminnot…',
    'grid.escape': 'Tyhjennä suodatin',
    'grid.levelUp': 'Yksi taso ylös',
    'book.openExternal': 'Avaa oletussovelluksessa',
    'book.download': 'Lataa',
    'book.reveal': reveal(),
    'book.filterSeries': 'Suodata sarjan mukaan',
    'book.openFolder': 'Avaa kansio',
    'book.copyPath': 'Kopioi polku',
    'reader.next': 'Seuraava sivu',
    'reader.prev': 'Edellinen sivu',
    'reader.right': 'Sivu oikealle',
    'reader.left': 'Sivu vasemmalle',
    'reader.first': 'Ensimmäinen sivu',
    'reader.last': 'Viimeinen sivu',
    'reader.rightEnd': 'Viimeinen sivu oikealle',
    'reader.leftEnd': 'Viimeinen sivu vasemmalle',
    'reader.toggleMode': 'Yksi sivu / jatkuva',
    'reader.zoom.width': 'Sovita leveyteen',
    'reader.zoom.height': 'Sovita korkeuteen',
    'reader.zoom.page': 'Sovita koko sivu',
    'reader.zoom.full': 'Täysi koko',
    'reader.zoom.next': 'Seuraava zoomaustila',
    'reader.zoom.prev': 'Edellinen zoomaustila',
    'reader.zoomIn': 'Lähennä',
    'reader.zoomOut': 'Loitonna',
    'reader.toggleZoomSlider': 'Näytä zoomauksen liukusäädin',
    'reader.rotateLeft': 'Kierrä vasemmalle',
    'reader.rotateRight': 'Kierrä oikealle',
    'reader.toggleToolbar': 'Näytä työkalupalkki aina',
    'reader.toggleRtl': 'Oikealta vasemmalle (manga)',
    'reader.fullscreen': 'Koko näyttö',
    'reader.nextBook': 'Seuraava kirja',
    'reader.prevBook': 'Edellinen kirja',
    'reader.close': 'Takaisin kansikuviin',
  },
  errors: {
    not_found: 'Kansiota ei ole olemassa.',
    permission_denied: 'Käyttö estetty.',
    not_a_directory: 'Tämä ei ole kansio.',
    invalid_path: 'Anna absoluuttinen polku (tai polku, jonka alussa on ~).',
    no_home_directory: 'Kotikansiotasi ei löytynyt.',
    io: 'Kansiota ei voitu lukea.',
    invalid_categories: 'Kategorioita ei voitu tallentaa – tarkista antamasi tiedot.',
    invalid_legacy_config: 'Tämä tiedosto ei ole vanhan Comic Commanderin määritystiedosto.',
    unknown_category: 'Tätä kategoriaa ei enää ole.',
    archive_error: 'Kirja on vioittunut tai muodossa, jota ei voi lukea.',
    archive_too_large: 'Kirja on liian suuri turvallisesti luettavaksi.',
    archive_encrypted: 'Kirja on salattu.',
    unsupported_format: 'Tätä kirjamuotoa ei vielä tueta.',
    unsupported_image: 'Kuvaa ei voi lukea.',
    no_image: 'Kirjassa ei ole yhtään kuvaa.',
    timeout: 'Kirjan lukeminen kesti liian kauan.',
    busy: 'Juuri nyt on liikaa tekemistä – yritä uudelleen.',
    unknown_book: 'Kirja ei ole enää luettelossa – skannaa kategoria uudelleen.',
    program_not_found: 'Tiedostonhallintaa ei voitu käynnistää.',
    job_running: 'Tämä työ on jo käynnissä.',
    invalid_menu: 'Valikkoa ei voitu muodostaa.',
    outside_library: 'Kansion on oltava palvelimen kirjastossa.',
    invalid_settings: 'Tässä tiedostossa ei ole Comic Commanderista vietyjä asetuksia.',
    duplicate_changed:
      'Tiedosto on muuttunut haun jälkeen tai ei olekaan täsmälleen sama – se jätettiin paikalleen.',
    trash_failed: 'Tiedostoa ei voitu siirtää roskakoriin.',
    already_exists: 'Kaksoiskappalekansiossa on jo samanniminen tiedosto.',
    other_drive:
      'Kaksoiskappalekansio on toisella levyllä – tiedostoja vain siirretään, niitä ei koskaan kopioida.',
    read_only: 'Kirjasto on kirjoitussuojattu: mitään ei voi siirtää.',
    move_failed: 'Tiedostoa ei voitu siirtää.',
    invalid_move_dir:
      'Tähän kansioon ei voi siirtää kaksoiskappaleita. Valitse tyhjä (tai aiemmin käytetty) kansio, joka ei ole kategoria eikä sisällä sellaista.',
    invalid_import_dir:
      'Palvelimen tuontikansiota ei voi käyttää: sen on oltava olemassa ja kirjoitettavissa, eikä siinä saa olla kategoriaa.',
    plan_expired: 'Tämä suunnitelma ei ole enää voimassa – tarkista uudelleen.',
    old_set_aside:
      'Vanha kirja on kaksoiskappalekansiossa: uutta ei saatu sen paikalle, eikä vanhaa voitu siirtää takaisin.',
    moved_partly:
      'Vain osa kansiosta voitiin siirtää: loput ovat yhä vanhassa paikassa. Katso molemmat paikat.',
    exports_full: 'Palvelimen skriptikansio on täynnä – poista sieltä vanhoja skriptejä.',
    export_too_large: 'Skriptistä tulisi liian suuri. Siivoa ensin osa kappaleista.',
    invalid_export: 'Anna absoluuttiset polut, esimerkiksi /mnt/user/Comics.',
    backend_unavailable: 'Taustapalvelu ei vastaa.',
    unknown: 'Jokin meni vikaan.',
  },
  settings: {
    title: 'Asetukset',
    search: 'Hae asetuksista',
    searchPlaceholder: 'Hae…',
    sectionsLabel: 'Osiot',
    sections: {
      general: 'Yleiset',
      grid: 'Kansikuvat',
      reader: 'Lukija',
      thumbs: 'Pikkukuvat',
      storage: 'Välimuisti',
      file: 'Vienti ja tuonti',
    },
    results: (count) => pick(count, { one: '# asetus löytyi', other: '# asetusta löytyi' }),
    noResults: 'Mikään asetus ei vastaa hakua.',
    labels: {
      'general.language': 'Kieli',
      'appearance.theme': 'Väriteema',
      'grid.titles': 'Näytä tiedostonimi jokaisen kansikuvan alla',
      'grid.look': 'Uuden kategorian ulkoasu',
      'grid.size': 'Kansikuvien koko uudessa kategoriassa',
      'reader.mode': 'Sivut',
      'reader.zoom': 'Zoomaus',
      'reader.rtl': 'Lue oikealta vasemmalle (manga)',
      'reader.preload': 'Etukäteen ladattavat sivut',
      'reader.zoomSlider': 'Näytä zoomauksen liukusäädin',
      'reader.toolbarPinned': 'Näytä työkalupalkki aina',
      'thumbs.auto': 'Luo puuttuvat kansikuvat jokaisen skannauksen jälkeen',
      'thumbs.threads': 'Säikeet pikkukuvia luotaessa',
      'covers.readSidecars': 'Käytä kirjojen vieressä olevia pikkukuvia',
      'covers.writeSidecars': 'Tallenna uudet kansikuvat kirjojen viereen',
      'covers.cacheLimitMb': 'Kansikuvien välimuisti, enintään (MB)',
      'reader.cacheLimitMb': 'Puretut sivut, enintään (MB)',
    },
    hints: {
      'general.language': 'Vaihtuu heti ilman uudelleenkäynnistystä.',
      'appearance.theme':
        'Tumma on vanhan Comic Commanderin teema; Paperi ja Muste on tehty sarjakuville.',
      'grid.titles': '',
      'grid.look': 'Aiemmin avaamasi kategoria säilyttää oman ulkoasunsa.',
      'grid.size': 'Aiemmin avaamasi kategoria säilyttää oman kokonsa.',
      'reader.mode': 'Yksi sivu kerrallaan tai kaikki sivut allekkain.',
      'reader.zoom': 'Mihin lukija sovittaa sivun. Lukija muistaa, mitä siellä valitset.',
      'reader.rtl':
        'Jos kirjan ComicInfo sanoo niin, kirja luetaan joka tapauksessa oikealta vasemmalle.',
      'reader.preload':
        'Mitä enemmän sivuja, sitä nopeammin ne vaihtuvat ja sitä enemmän muistia kuluu.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Toimii huomaamatta taustalla. Pois päältä se säästää akkua ja antaa lepotilassa olevan NASin nukkua.',
      'thumbs.threads':
        '0 valitsee tälle koneelle sopivan määrän (enintään 4). Suurempi arvo luo yhtä monta kansikuvaa samanaikaisesti; se vaatii enemmän muistia ja voi olla yksittäisellä kiintolevyllä hitaampi.',
      'covers.readSidecars':
        'Tiedostot kuten ”Band.jpg” tai ”Band_xl.jpg”, jotka vanha Comic Commander on jättänyt sinne.',
      'covers.writeSidecars':
        'Oletuksena pois päältä: Comic Commander ei kirjoita mitään sarjakuvakansioihisi. Kun tämä on päällä, jokainen uusi kansikuva tallennetaan myös kirjan viereen (”Band.cbz.jpg”) – olemassa olevia tiedostoja ei koskaan korvata.',
      'covers.cacheLimitMb': 'Kun välimuisti on täynnä, vanhimmat kansikuvat poistuvat ensin.',
      'reader.cacheLimitMb':
        '7z-kirjojen ja yhtenäisesti pakattujen (solid) RAR-kirjojen sivut puretaan kerran lukemista varten.',
    },
    options: {
      'general.language': { system: 'Järjestelmän mukaan' },
      'appearance.theme': {
        dark: 'Tumma',
        light: 'Vaalea',
        system: 'Järjestelmän mukaan',
        paper: 'Paperi',
        ink: 'Muste',
      },
      'grid.look': { grid: 'Ruudukko', shelf: 'Hylly' },
      'grid.size': {
        category: 'Kategorian oletus',
        smallest: 'Pienin',
        largest: 'Suurin',
      },
      'reader.mode': { single: 'Yksi sivu', continuous: 'Jatkuva' },
      'reader.zoom': {
        width: 'Sovita leveyteen',
        height: 'Sovita korkeuteen',
        page: 'Sovita koko sivu',
        full: 'Täysi koko',
        custom: 'Mukautettu zoomaus',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'muutettu',
    resetSection: 'Palauta tämän osion oletukset',
    resetAll: 'Palauta kaikki oletusasetukset',
    resetAllQuestion: 'Palautetaanko kaikki asetukset oletusarvoihin?',
    reset: 'Palauta',
    cancel: 'Peruuta',
    close: 'Sulje',
    usageTitle: 'Käytössä',
    usageLoading: 'Mitataan…',
    coverUsage: (files, size) =>
      `Kansikuvat: ${pick(files, { one: '# tiedosto', other: '# tiedostoa' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Puretut sivut: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Tyhjennä kansikuvien välimuisti',
    clearPages: 'Poista puretut sivut',
    cleared: 'Välimuisti tyhjennettiin.',
    clearFailed: 'Välimuistia ei voitu tyhjentää.',
    clearWhileJob: 'Ei juuri nyt – pikkukuvia luodaan parhaillaan.',
    defaultAppTitle: 'Sarjakuvien oletussovellus',
    defaultAppIntroDirect:
      'Avaa sarjakuvatiedostot (.cbz, .cbr, .cb7, .cbt) kaksoisosoittamalla suoraan Comic Commanderissa.',
    defaultAppIntroWindows:
      'Rekisteröi Comic Commander sarjakuvatiedostoille (.cbz, .cbr, .cb7, .cbt). Jos Windows avaa jonkin muodon jo toisella sovelluksella, Windowsin asetukset avautuvat, jotta voit vahvistaa valinnan.',
    defaultAppUnavailable:
      'Oletussovelluksen voi asettaa vain asennetussa sovelluksessa (ei paikallisessa kehitysversiossa).',
    defaultAppFormatsLabel: 'Sarjakuvamuodot',
    defaultAppLoading: 'Tarkistetaan nykyistä oletussovellusta…',
    defaultAppLoadFailed: 'Nykyistä oletussovellusta ei voitu tarkistaa.',
    defaultAppIsDefault: 'Oletussovellus',
    defaultAppOther: (app) => `Nyt: ${app}`,
    defaultAppNotDefault: 'Ei asetettu',
    defaultAppUnknown: 'Tuntematon',
    defaultAppAllSet: 'Comic Commander on kaikkien sarjakuvamuotojen oletussovellus.',
    defaultAppApplyAll: 'Aseta kaikille sarjakuvamuodoille',
    defaultAppApplySelected: (count) =>
      pick(count, { one: 'Aseta # valitulle muodolle', other: 'Aseta # valitulle muodolle' }),
    defaultAppOpenSettings: 'Aseta Windowsin asetuksissa…',
    defaultAppSelectAll: 'Valitse kaikki',
    defaultAppRefresh: 'Tarkista uudelleen',
    defaultAppApplied: 'Comic Commander on nyt valittujen sarjakuvamuotojen oletussovellus.',
    defaultAppOpenedSettings:
      'Rekisteröity. Vahvista sarjakuvamuodot Windowsin asetuksissa – tila päivittyy, kun palaat.',
    defaultAppCancelled: 'Peruutettu – oletussovellusta ei muutettu.',
    defaultAppPartial: (failed) => `Joitakin muotoja ei voitu muuttaa (${failed}).`,
    defaultAppFailed: (reason) => `Oletussovellusta ei voitu asettaa: ${reason}`,
    fileIntro:
      'Kaikki asetukset yhtenä tiedostona – talteen tai toiselle tietokoneelle siirrettäviksi. Kategoriat ja lukukohdat eivät ole mukana.',
    fileIntroWeb:
      'Kaikki asetukset yhtenä tiedostona. Selaimessa kieli, värit ja lukija kuuluvat tälle laitteelle, välimuistin rajat palvelimelle.',
    export: 'Vie…',
    import: 'Tuo…',
    exported: (name) => `Tallennettu nimellä ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# asetus otettiin käyttöön.',
        other: '# asetusta otettiin käyttöön.',
      }),
    importReplaces: 'Tuonti korvaa nykyiset asetukset.',
    chooseFile: 'Asetustiedosto',
    warning: {
      broken: (file) =>
        `Asetustiedosto oli rikki, ja se siirrettiin syrjään${file ? ` (${file})` : ''}. Käytössä ovat oletusasetukset.`,
      unreadable: 'Asetuksia ei voitu lukea. Muutoksia ei tallenneta.',
      newer_version: 'Asetukset ovat uudemmasta versiosta. Muutoksia ei tallenneta.',
      invalid_value: (key) => `Virheellinen arvo hylättiin (${key}).`,
      unknown_dropped: 'Tuntematon asetus hylättiin.',
      not_imported:
        'Asetusta ”Tallenna uudet kansikuvat kirjojen viereen” ei koskaan oteta tiedostosta – laita se päälle täällä, jos haluat.',
      other: 'Asetuksissa oli ongelma.',
    },
    saveFailed: (reason) => `Asetuksia ei voitu tallentaa: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Kategoria',
    noCategory: 'Ei kategoriaa',
    manage: 'Hallitse kategorioita…',
    importOld: 'Tuo vanhat määritykset…',
    rescan: 'Skannaa uudelleen',
    cancel: 'Peruuta',
    listLabel: 'Sarjakuvat',
    books,
    updated: (ms, now) => `päivitetty ${ago(ms, now)}`,
    refreshing: 'päivitetään…',
    stopInfo: 'Keskeytä ComicInfo-tietojen luku (jatkuu seuraavassa skannauksessa)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Kirjoista luetaan sarja, numero ja tekijät (ComicInfo.xml) – ' +
      (left === null ? 'jäljellä oleva aika ei ole vielä tiedossa' : `${left} jäljellä`),
    scanning: (count, dirs) =>
      `Skannataan… ${books(count)} ${pick(dirs, { one: '# kansiossa', other: '# kansiossa' })}`,
    cancelled: (count) => `Skannaus peruutettiin – tähän mennessä löytyi ${books(count)}`,
    unreachable: (ms) => `Kansioon ei saada yhteyttä – näytetään tilanne ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# linkitetty kansio ohitettiin',
        other: '# linkitettyä kansiota ohitettiin',
      }),
    unreadableDirs: (count) =>
      pick(count, { one: '# kansiota ei voitu lukea', other: '# kansiota ei voitu lukea' }),
    truncated: 'Liikaa kirjoja – luettelo päättyy 500 000 kirjaan.',
    noBooks: (exts) => `Tässä kansiossa ei ole kirjoja, joiden tyyppi on ${exts.join(' ')}.`,
    firstStartTitle: 'Ei vielä kategorioita',
    firstStartText:
      'Kategoria on kansio, jossa on sarjakuvia. Se skannataan kaikkine alikansioineen. Voit lisätä useita kategorioita.',
    createCategory: 'Luo kategoria…',
    useComics: (dir) => `Käytä kansiota ${dir}`,
    editCategory: 'Muokkaa kategoriaa…',
    configBroken: 'Kategoriatiedosto oli rikki, ja se siirrettiin syrjään.',
    serverRestarted:
      'Palvelin on käynnistetty uudelleen – tässä näkyvät kansikuvat ja sivut ovat vanhentuneita.',
    reload: 'Lataa uudelleen',
    settingsProblem: 'Asetuksissa on ongelma.',
    openSettings: 'Avaa asetukset…',
  },
  grid: {
    gridLabel: 'Sarjakuvat',
    filter: 'Suodatin',
    filterPlaceholder: 'Suodatin  (+pakko  -ei  "sanat peräkkäin")',
    filterHint:
      'Sanat: ainakin yksi niistä. +sana on pakollinen, -sana ei saa esiintyä. "sanat peräkkäin" (tai \'…\'): täsmälleen peräkkäin.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Tyhjennä suodatin',
    thumbSize: 'Kansikuvien koko',
    sort: 'Järjestys',
    sortModes: {
      path: 'Kansio ja nimi',
      name: 'Tiedostonimi',
      series: 'Sarja ja numero',
      date: 'Uusimmat ensin',
      size: 'Suurimmat ensin',
    },
    views: { flat: 'Kaikki kirjat', series: 'Sarjat', folders: 'Kansiot' },
    viewLabel: 'Näkymä',
    looks: { grid: 'Ruudukko', shelf: 'Hylly' },
    lookLabel: 'Ulkoasu',
    topOf: { flat: '', series: 'Kaikki sarjat', folders: 'Kaikki kansiot' },
    levelNav: 'Taso',
    groupLabel: (kind, name, count, total, read) =>
      `${kind === 'series' ? 'Sarja' : 'Kansio'} ${name}, ${
        count === total ? '' : `${n(count)} / `
      }${kind === 'series' ? pick(total, { one: '# osa', other: '# osaa' }) : books(total)}${
        read ? `, ${n(read)} luettu` : ''
      }`,
    groupMenu: (name) => `Toiminnot: ${name}`,
    openGroup: 'Avaa',
    readGroup: 'Lue ensimmäinen lukematon',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nimi', folder: 'kansio' },
    toTop: 'Alkuun',
    toBottom: 'Loppuun',
    noMatch: 'Mikään kirja ei vastaa suodatinta.',
    focused: (name, pos, count) => `${name}, ${n(pos)} / ${n(count)}`,
    bookMenu: (name) => `Toiminnot: ${name}`,
    read: 'Lue',
    openExternal: 'Avaa oletussovelluksessa',
    download: 'Lataa',
    reveal: reveal(),
    filterSeries: 'Suodata sarjan mukaan',
    openFolder: 'Avaa kansio',
    copyPath: 'Kopioi polku',
    copied: 'Polku kopioitiin.',
    notCopied: 'Polkua ei voitu kopioida – selain sallii sen vain HTTPS-yhteydellä.',
  },
  reader: {
    back: 'Takaisin kansikuviin',
    backKey: 'Esc',
    page: (page, count) => `Sivu ${page} / ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Siirry sivulle',
    loading: 'Avataan kirjaa…',
    unpacking: 'Puretaan…',
    modeSingle: 'Yksi sivu (S)',
    modeContinuous: 'Jatkuva (S)',
    zoom: 'Zoomaus',
    zoomMode: 'Zoomaustila',
    fitWidth: 'Sovita leveyteen',
    fitHeight: 'Sovita korkeuteen',
    fitPage: 'Sovita koko sivu',
    fullSize: 'Täysi koko',
    fullSizeIcon: '1:1',
    custom: 'Mukautettu zoomaus',
    zoomSlider: 'Näytä zoomauksen liukusäädin',
    percent: (p) => `${p} %`,
    rotateLeft: 'Kierrä vasemmalle',
    rotateRight: 'Kierrä oikealle',
    toolbarPinned: 'Näytä työkalupalkki aina',
    zoomIs: (label) => `Zoomaus: ${label}`,
    rotated: (deg) => `Kierretty ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Oikealta vasemmalle (M)',
    mangaFromInfo: 'Oikealta vasemmalle – kirja sanoo niin (ComicInfo) (M)',
    fullscreen: 'Koko näyttö (F11)',
    nextBook: 'Seuraava kirja (])',
    prevBook: 'Edellinen kirja ([)',
    pageFailed: 'Tätä sivua ei voi näyttää.',
    retry: 'Yritä uudelleen',
    bookFailed: 'Tätä kirjaa ei voi lukea.',
    openExternal: 'Avaa oletussovelluksessa',
    download: 'Lataa',
    readerLabel: (name) => `Lukija: ${name}`,
    firstOfList: 'Tämä on luettelon ensimmäinen kirja.',
    lastOfList: 'Tämä on luettelon viimeinen kirja.',
  },
  menus: {
    menuBar: 'Valikko',
    file: 'Tiedosto',
    view: 'Näytä',
    category: 'Kategoria',
    read: 'Lue',
    help: 'Ohje',
    order: 'Järjestys',
    zoom: 'Zoomaus',
    paletteTitle: 'Komentopaletti',
    palettePlaceholder: 'Kirjoita komento…',
    paletteEmpty: 'Mikään komento ei vastaa hakua.',
    aboutTitle: 'Tietoja Comic Commanderista',
    aboutText:
      'Sarjakuvaselain CBZ-, CBR-, CB7-, CBT- ja PDF-tiedostoille – kansikuvat ruudukkona, lukija sisäänrakennettuna.',
    version: 'Versio',
    platform: 'Alusta',
    license: 'Lisenssi',
    licenseText: 'MIT',
    components: 'Komponentit',
    componentsText:
      'Avoimen lähdekoodin komponentit ja niiden lisenssit: THIRD-PARTY-NOTICES.txt (tulee sovelluksen mukana)',
    source: 'Lähdekoodi',
    close: 'Sulje',
  },
  categories: {
    manageTitle: 'Hallitse kategorioita',
    listLabel: 'Kategoriat',
    untitled: '(uusi kategoria)',
    add: 'Lisää',
    remove: 'Poista',
    moveUp: 'Siirrä ylös',
    moveDown: 'Siirrä alas',
    importOld: 'Tuo vanhat määritykset…',
    title: 'Otsikko',
    titlePlaceholder: 'Tyhjänä kansion nimi',
    folder: 'Kansio',
    folderPlaceholder: '/polku/sarjakuviin tai ~/Comics',
    folderPlaceholderWeb: 'Palvelimella oleva kansio, esim. /comics',
    choose: 'Valitse…',
    extensions: 'Tiedostotyypit',
    icon: 'Kuvake',
    sizes: 'Pikkukuvien koot',
    width: 'Leveys',
    height: 'Korkeus',
    suffix: 'Nimen loppuliite',
    suffixHint:
      'Kirjojen vieressä olevien vanhojen pikkukuvatiedostojen loppuliite, esim. ”_xl” tiedostossa ”Band_xl.jpg”.',
    defaultSize: 'Oletus',
    addSize: 'Lisää koko',
    removeSize: 'Poista koko',
    initialFilter: 'Alkusuodatin',
    initialFilterHint: 'Käytetään, kun kategoria avataan ensimmäisen kerran.',
    empty: 'Ei vielä kategorioita. Lisää kategoria tai tuo vanhan Comic Commanderin määritykset.',
    save: 'Tallenna',
    cancel: 'Peruuta',
    discardQuestion: 'Hylätäänkö muutokset?',
    discard: 'Hylkää',
    keepEditing: 'Jatka muokkaamista',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Valitse kansio.';
        case 'no_extension':
          return 'Valitse ainakin yksi tiedostotyyppi.';
        case 'no_size':
          return 'Pikkukuville tarvitaan ainakin yksi koko.';
        case 'too_many_sizes':
          return 'Pikkukuvilla voi olla enintään viisi kokoa.';
        case 'size_out_of_range':
          return 'Kokojen on oltava kokonaislukuja väliltä 32–2000 px.';
        case 'bad_suffix':
          return 'Loppuliitteessä ei saa olla merkkejä / \\ : ja sen pituus on enintään 20 merkkiä.';
      }
    },
    importTitle: 'Tuo vanhat määritykset',
    importIntro: (file) => `Kategoriat tiedostossa ${file}:`,
    importNone: 'Tiedostossa ei ole yhtään käyttökelpoista kategoriaa.',
    importColTitle: 'Otsikko',
    importColFolder: 'Kansio',
    importColTypes: 'Tiedostotyypit',
    importColSizes: 'Koot',
    importColNotes: 'Huomautukset',
    importSkipped: 'Ei tuotu:',
    importAdd: 'Lisää valitut',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Kansiota ei löytynyt (tuotiin silti).';
        case 'unsupported_extension':
          return `Tiedostotyyppiä ${note.detail ?? ''} ei tueta.`;
        case 'duplicate':
          return 'On jo olemassa.';
        case 'invalid_dims':
          return `Koko ${note.detail ?? ''} ei ole välillä 32–2000 px.`;
        case 'invalid_dir':
          return 'Kansion polku ei ole absoluuttinen.';
        case 'no_extension':
          return 'Ei yhtään tuettua tiedostotyyppiä.';
        case 'too_many':
          return '50 kategorian enimmäismäärä on täynnä.';
      }
    },
  },
  folders: {
    label: 'Palvelimen kansiot',
    roots: 'Kirjasto',
    listLabel: (path) => `Kansiot sijainnissa ${path}`,
    up: 'Yksi kansio ylöspäin',
    open: 'Avaa',
    use: 'Käytä tätä kansiota',
    close: 'Sulje',
    loading: 'Ladataan…',
    empty: 'Täällä ei ole kansioita.',
    truncated: 'Vain ensimmäiset 2 000 kansiota näytetään.',
  },
  jobs: {
    thumbsTitle: 'Luo pikkukuvat',
    thumbsIntro:
      'Luo puuttuvat kansikuvat kaikenkokoisina, jotta ruudukkoa voi vierittää odottamatta. Voit käyttää sovellusta sillä aikaa ja sulkea tämän ikkunan.',
    scope: 'Kategoriat',
    allCategories: 'Kaikki kategoriat',
    start: 'Aloita',
    pause: 'Keskeytä',
    resume: 'Jatka',
    cancel: 'Peruuta',
    close: 'Sulje',
    again: 'Suorita uudelleen',
    counting: (found, existing) => `Lasketaan… ${n(found)} puuttuu, ${n(existing)} on jo valmiina`,
    progressLabel: 'Edistyminen',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Luotu',
    skipped: 'Ei kuvaa',
    errors: 'Virheet',
    elapsed: 'Kulunut',
    remaining: 'Jäljellä',
    current: 'Nyt',
    paused: 'Keskeytetty',
    doneMessage: (generated) =>
      pick(generated, { one: '# pikkukuva luotiin.', other: '# pikkukuvaa luotiin.' }),
    cancelledMessage: (generated) => `Peruutettu – tähän mennessä luotu ${n(generated)}.`,
    nothingToDo: 'Kaikki kansikuvat ovat jo valmiina.',
    errorListTitle: (count) => `Epäonnistuneet kirjat (${n(count)})`,
    toolbar: (percent) => `Pikkukuvat ${percent} %`,
    toolbarCounting: 'Pikkukuvat: lasketaan…',
    menuItem: 'Luo pikkukuvat…',
  },
  filing: {
    title: {
      imports: 'Tuo uudet sarjakuvat',
      loose: 'Ryhmitä irralliset sarjakuvat',
      empty: 'Poista tyhjät kansiot',
      regroup: 'Ryhmitä sarjakuvat uudelleen',
    },
    intro: {
      imports: 'Käy läpi tuontikansion kirjat ja ehdottaa jokaiselle paikkaa.',
      loose:
        'Etsii kirjoja, jotka ovat irrallaan kirjaston kansioiden vieressä tai joiden jokainen osa on omassa kansiossaan (”Godzilla 01”, ”Godzilla 02”), ja ehdottaa kansiota.',
      empty: 'Etsii kansioita, joissa ei ole yhtään tiedostoa.',
      regroup:
        'Järjestää sarjojen kansiot uuteen rakenteeseen. Kansiot siirretään kokonaisina kaikkine sisältöineen, ja niiden nimet säilyvät.',
    },
    nothingChanges: 'Mikään ei muutu, ennen kuin annat luvan.',
    importFolder: (dir) => `Tuontikansio: ${dir}`,
    look: 'Tarkista',
    lookAgain: 'Tarkista uudelleen',
    lookCancelled: 'Peruutettu – mitään ei muutettu.',
    keptPlan:
      'Tämä suunnitelma tehtiin ennen sivun lataamista. Tarkista uudelleen, niin uudemmatkin kirjat tulevat mukaan.',
    step: {
      listing: 'Luetteloidaan kirjoja…',
      reading: 'Luetaan uusia kirjoja…',
      comparing: 'Verrataan kirjastoon…',
      planning: 'Valitaan kansioita…',
      folders: 'Etsitään tyhjiä kansioita…',
      filing: 'Siirretään…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} / ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Edistyminen',
    paused: 'Keskeytetty',
    pause: 'Keskeytä',
    resume: 'Jatka',
    cancel: 'Peruuta',
    close: 'Sulje',
    nothing: {
      imports: 'Tuontikansiossa ei ole kirjoja.',
      loose: 'Kaikki kirjat ovat kirjaston kansioissa.',
      empty: 'Tyhjiä kansioita ei ole.',
      regroup: 'Kaikki sarjakansiot noudattavat jo tätä rakennetta.',
    },
    layoutLabel: 'Uudet kansiot',
    layout: {
      auto: 'Kuten kirjastossa',
      letters2: 'a/ab/Sarja',
      letters1: 'a/Sarja',
      series: 'Sarja',
      flat: 'Ei kansioita',
    },
    proposed: (shape) =>
      `Kirjastossa ei ole kansioita, joista rakenteen voisi päätellä. Ehdotus: ${shape} – voit valita yltä toisen.`,
    order: (branches) => `Tunnistettu kansiorakenne: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Uudet kappaleet kirjoista, jotka ovat jo kirjastossa',
    discard: {
      delete: 'Poista pysyvästi',
      move: 'Siirrä kaksoiskappalekansioon',
    },
    why: {
      new: 'Uudet',
      copy: 'Jo kirjastossa',
      better: 'Parempi kuin kirjastossa oleva',
      askCopy: 'Ehkä jo kirjastossa',
      askBranch: 'Mihin nämä kuuluvat?',
      taken: 'Toisella tiedostolla on siellä jo tämä nimi',
      noSeries: 'Sarja ei selviä nimestä',
      unreadable: 'Ei voi lukea',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Ne tulevat vanhan tilalle, ja vanha siirtyy kaksoiskappalekansioon.',
      askCopy: 'Niille ei tapahdu mitään, ellet valitse jotakin.',
      askBranch: 'Niille ei tapahdu mitään, ellet valitse jotakin.',
      taken: 'Ne jäävät paikoilleen.',
      noSeries: 'Laita ne sarjan nimiseen kansioon ja tarkista uudelleen.',
      unreadable: 'Ne jäävät paikoilleen.',
    },
    needsDuplicates:
      'Vain palvelin, jolla on kaksoiskappalekansio (CC_DUPLICATES_MOVE_DIR), voi korvata kirjan.',
    allTo: 'Kaikki nämä',
    pages,
    sameAs: (path) => `sama kuin ${path}`,
    maybeSameAs: (path) => `samankaltainen kuin ${path}`,
    whatWith: (name) => `Mitä tehdään: ${name}`,
    stay: 'Jätä paikalleen',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (uusi kansio)' : ''}`,
    discardIt: { delete: 'Poista', move: 'Kaksoiskappaleisiin' },
    replaceIt: 'Korvaa vanha',
    showMore: (count) => `Näytä ${n(count)} lisää`,
    more: (count) =>
      pick(count, {
        one: 'Vielä # tulee mukaan seuraavassa tarkistuksessa.',
        other: 'Vielä # tulee mukaan seuraavassa tarkistuksessa.',
      }),
    unseen: (count) =>
      `${pick(count, {
        one: '# kirjaston kirjan kansikuvaa ei tunneta',
        other: '# kirjaston kirjan kansikuvia ei tunneta',
      })}: toinen kappale huomataan silloin vain nimestä. ”Luo pikkukuvat” auttaa.`,
    mountPoints:
      'Myös sellaisen levyn kansio, joka ei ole nyt liitettynä, näyttää tyhjältä: tarkista luettelo sen varalta.',
    folderCount: (count) => `Tyhjiä, sisäkkäiset tyhjät kansiot mukaan lukien: ${folders(count)}`,
    emptyToo: 'Myös tyhjät kansiot poistetaan.',
    intoSeries: 'Oman sarjansa kansioon',
    merges: 'Saman sarjan kansiot',
    mergesHint:
      'Niiden kirjat siirtyvät yhteen kansioon; kirja, jonka tiedostonimi on siellä jo käytössä, jää paikalleen.',
    nearly: 'Ehkä sama sarja',
    seriesHint:
      'Valitse yhden sarjan kirjat ja kirjoita sarjan nimi: ne siirtyvät sarjan kansioon – olemassa olevaan tai uuteen.',
    seriesName: 'Sarjan nimi',
    giveSeries: 'Määritä',
    clearSeries: 'Poista määritys',
    filterBooks: 'Suodata kirjoja',
    lastBooks: (count, when) => `Edellinen ajo: ${books(count)}, ${when}.`,
    undoingBooks: 'Kirjat palaavat sinne, mistä edellinen ajo ne siirsi.',
    regroupHint: (command: string) =>
      `Saman sarjan kirjoja ei koota yhteen täällä. Sen tekee ”${command}”.`,
    areaLabel: 'Kirjaston osa',
    wholeCategory: 'Koko kategoria',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Uusi kansiorakenne',
    chooseShape: 'Valitse',
    askShape:
      'Valitse uusi kansiorakenne: näet ensin luettelon kansioista, ennen kuin mitään siirretään.',
    lastRun: (count, area, shape, when) =>
      `Edellinen ajo: ${folders(count)}${area ? `, ${area}` : ''} → ${shape}, ${when}.`,
    undo: 'Kumoa…',
    undoing: 'Kansiot palaavat sinne, mistä edellinen ajo ne siirsi.',
    notBack: 'Älä kumoa',
    nothingBack: 'Edellisestä ajosta ei voi kumota mitään.',
    filterFolders: 'Suodata kansioita',
    allFolders: 'Kaikki',
    moveFolder: (from, to) => `Siirrä ${from} kohteeseen ${to}`,
    bookCount: books,
    takenFolder: (count) =>
      `${books(count)} – kohteessa on jo jotakin, joten kansio jää paikalleen`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Yhtään kansiota ei ole valittu.'
        : `${pick(count, {
            one: 'Siirretään # kansio, jossa on',
            other: 'Siirretään # kansiota, joissa on',
          })} ${books(bookCount)}`,
    regroupStays: 'Ennalleen jää',
    there: (count) =>
      pick(count, {
        one: '# kansio on jo oikeassa paikassa',
        other: '# kansiota on jo oikeassa paikassa',
      }),
    loose: (count) => pick(count, { one: '# irrallinen kirja', other: '# irrallista kirjaa' }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# muu kansio, jossa on',
        other: '# muuta kansiota, joissa on',
      })} ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, { one: '# sarjakansio siirretty.', other: '# sarjakansiota siirretty.' }),
    emptyGone: (count) => `Tyhjiä kansioita poistettu: ${n(count)}.`,
    skippedFolders: (count) => `Jäi paikalleen: ${folders(count)}`,
    unknownFolder: 'Kansio',
    folderBecause: {
      already_exists: 'Siellä on jo jotakin samannimistä.',
      not_found: 'Kansiota ei enää ole.',
      plan_expired: 'Kansio on muuttunut tarkistuksen jälkeen.',
      other_drive:
        'Kohde on toisella levyllä – kansioita vain siirretään, niitä ei koskaan kopioida.',
      move_failed: 'Kansiota ei voitu siirtää.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${pick(file, {
              one: '# kirja siirretään kansioon',
              other: '# kirjaa siirretään kansioihin',
            })}${
              newFolders
                ? ` (${pick(newFolders, { one: '# uusi kansio', other: '# uutta kansiota' })})`
                : ''
            }`
          : '',
        replace ? pick(replace, { one: '# kirja korvataan', other: '# kirjaa korvataan' }) : '',
        stay ? pick(stay, { one: '# kirja jää paikalleen', other: '# kirjaa jää paikalleen' }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# uusi kappale poistetaan tuontikansiosta pysyvästi.',
        other: '# uutta kappaletta poistetaan tuontikansiosta pysyvästi.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# uusi kappale siirretään kaksoiskappalekansioon.',
        other: '# uutta kappaletta siirretään kaksoiskappalekansioon.',
      }),
    apply: {
      books: 'Suorita',
      regroup: 'Siirrä kansiot',
      back: 'Siirrä ne takaisin',
      folders: (count) => `Poista ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# kirja siirretty kansioon',
          other: '# kirjaa siirretty kansioihin',
        }),
        replaced ? `${n(replaced)} korvattu` : '',
        discarded
          ? pick(discarded, { one: '# kappale hylätty', other: '# kappaletta hylätty' })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Poistettu: ${folders(count)}.`,
    foldersLeft: (count) => `Ei enää tyhjiä, joten ne jäävät: ${folders(count)}.`,
    stopped: 'Peruutettu – loput jätettiin ennalleen.',
    coversLeft: (count) =>
      pick(count, {
        one: '# kansikuvatiedostoa ei voitu siirtää mukana.',
        other: '# kansikuvatiedostoa ei voitu siirtää mukana.',
      }),
    skipped: (count) => `Jäi paikalleen: ${books(count)}`,
    unknownBook: 'Kirja',
    skippedBecause: {
      already_exists: 'Samanniminen tiedosto on jo olemassa.',
      duplicate_changed:
        'Tiedosto on muuttunut tarkistuksen jälkeen tai ei olekaan kaksoiskappale.',
      other_drive:
        'Se on toisella levyllä – tiedostoja vain siirretään, niitä ei koskaan kopioida.',
    },
    toolbar: (percent) =>
      percent === null ? 'Järjestetään kirjoja…' : `Järjestetään kirjoja ${percent} %`,
  },
  duplicates: {
    find: 'Etsi kaksoiskappaleet…',
    findTitle: 'Etsi kaksoiskappaleet',
    intro: (category) =>
      `Etsii kategoriasta ”${category}” kirjoja, jotka ovat siellä kahdesti: sama tiedosto, sama osa toisena skannauksena, toisessa tiedostossa tai muodossa, tai sama nimi.`,
    noCategory: 'Avaa ensin kategoria, jossa on kirjoja.',
    stages: 'Etsi',
    stageIdentical: 'Täysin samat tiedostot (aina)',
    stageSimilar: 'Samat ensimmäiset sivut toisessa tiedostossa tai muodossa',
    stageScan: 'Sama osa toisena skannauksena – vertaa mahdollisten osumien kaikkia sivuja',
    stageName: 'Sama nimi (Band 01 / Band 1) – ehdotus, jonka sinä vahvistat',
    markSimilar:
      'Merkitse kappaleet, joissa on samat sivut, heti poistettaviksi (muuten vain täysin samat tiedostot – muut vahvistat ryhmä kerrallaan)',
    markScan:
      'Merkitse myös saman osan toinen skannaus, kun vähintään 90 % sivuista on samoja (vain saman ylimmän kansion alla, ei koskaan sitä, jossa on suuremmat sivut; mustavalkoinen tai erikielinen versio voi näyttää samalta)',
    scope: 'Mistä etsitään',
    scopeAll: (count) => `Koko kategoria (${books(count)})`,
    scopePart: (name, count) => `Vain ”${name}” (${books(count)})`,
    threshold: 'Kuinka samanlaisia ensimmäisten sivujen on oltava',
    thresholds: { strict: 'Hyvin samanlaisia', normal: 'Normaali', loose: 'Suunnilleen' },
    rulesTitle: 'Mikä kappale säilytetään',
    rulesHint: 'Ylhäältä alas: ensimmäinen sääntö, joka erottaa kappaleet toisistaan, ratkaisee.',
    rule: {
      complete: 'Sivuja ei puutu',
      noCopyName: 'Nimessä ei ole sanaa ”kopio”',
      nameStyle: 'Ensisijainen nimeämistapa',
      format: 'Ensisijainen muoto',
      resolution: 'Suuremmat sivut (vähintään 15 %)',
      noExtras: 'Ei ylimääräisiä sivuja alussa tai lopussa',
      pages: 'Enemmän sivuja',
      shortestPath: 'Lyhyempi polku',
      largerFile: 'Suurempi tiedosto',
      newest: 'Uusin',
      oldest: 'Vanhin',
      hasComicInfo: 'Mukana ComicInfo',
      sameBytes: 'Täysin samoista tiedostoista ensimmäinen',
      preferred: 'Kirjastossa oleva',
    },
    nameStyle: 'Nimeämistapa',
    nameStyles: {
      underscores: 'Alaviivat (Asterix_01)',
      spaces: 'Välilyönnit (Asterix 01)',
    },
    ruleUp: (name) => `Siirrä ”${name}” ylös`,
    ruleDown: (name) => `Siirrä ”${name}” alas`,
    formatOrder: 'Muodot, ensisijainen ensin',
    formatUp: (name) => `Nosta ${name} ylemmäs`,
    start: 'Etsi',
    again: 'Etsi uudelleen',
    pause: 'Keskeytä',
    resume: 'Jatka',
    cancel: 'Peruuta',
    close: 'Sulje',
    show: (count) => `Näytä ${groups(count)}`,
    phase: {
      listing: 'Luetteloidaan kirjoja…',
      hashing: 'Verrataan tiedostoja…',
      fingerprinting: 'Verrataan ensimmäisiä sivuja…',
      scanning: 'Verrataan mahdollisten osumien kaikkia sivuja…',
      grouping: 'Ryhmitellään…',
    },
    starting: 'Aloitetaan…',
    progressLabel: 'Edistyminen',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Keskeytetty',
    none: 'Kaksoiskappaleita ei löytynyt.',
    found: (g, b) =>
      `${pick(g, {
        one: 'Löytyi # ryhmä, jossa on',
        other: 'Löytyi # ryhmää, joissa on',
      })} ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# kirjan sisältöä ei verrattu',
                other: '# kirjan sisältöä ei verrattu',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# kirjaa ei avattu',
                other: '# kirjaa ei avattu',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['muita skannauksia ei etsitty'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# kirjaa ei verrattu sivu sivulta',
                other: '# kirjaa ei verrattu sivu sivulta',
              }),
            ]
          : []),
      ];
      return `Haku peruutettiin – tulos ei ole täydellinen${parts.length ? `: ${parts.join(', ')}` : ''}. Uusi haku jatkaa siitä.`;
    },
    duration: (time) => `Kesto ${time}`,
    times: (no, of, time, left) =>
      `Vaihe ${n(no)} / ${n(of)} · Kesto ${time}${left === null ? '' : ` · tätä vaihetta jäljellä ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'alle minuutti';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `noin ${m} min` : m === 0 ? `noin ${h} t` : `noin ${h} t ${m} min`;
    },
    truncatedNote: 'Yli 200 000 kirjaa – loppuja ei tutkittu.',
    notComparable: (count) =>
      pick(count, {
        one: '# kirjaa ei voitu verrata sivujen perusteella (yksivärinen kansisivu).',
        other: '# kirjaa ei voitu verrata sivujen perusteella (yksivärinen kansisivu).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# kirjaa ei voitu verrata sivu sivulta (alle 5 sivua, liian suuri tai rikki).',
        other: '# kirjaa ei voitu verrata sivu sivulta (alle 5 sivua, liian suuri tai rikki).',
      }),
    failedBooks: (count) =>
      pick(count, { one: '# kirjaa ei voitu lukea.', other: '# kirjaa ei voitu lukea.' }),
    cachePartly:
      'Haku ei voinut muistaa kaikkea lukemaansa – seuraava lukee osan kirjoista uudelleen.',
    cacheNone: 'Haku ei voinut tallentaa lukemaansa – seuraava aloittaa alusta.',
    toolbarDone: (g) => `Kaksoiskappaleet: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Kaksoiskappaleet…'
        : `Kaksoiskappaleet ${percent} %${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Kaksoiskappaleet · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${toRemove(count)} ${fromGroups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} sinun päätettävänäsi`,
    groupPlan: (remove, open) =>
      `1 säilytetään, ${toRemove(remove)}${open ? `, ${n(open)} sinun päätettävänäsi` : ''}`,
    undecided: (count) => `${n(count)} päättämättä`,
    groupsLabel: 'Ryhmät',
    copiesLabel: (pos, count, kind) => `Ryhmä ${n(pos)} / ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'päätetty',
    groupUndecided: 'päättämättä',
    groupNothing: 'ei poistettavaa',
    groupShown: 'vain tiedoksi',
    onlyShown: (count) => `${n(count)} vain tiedoksi`,
    kind: {
      identical: 'täysin samat',
      scan: 'sama osa',
      similar: 'samat ensimmäiset sivut',
      contained: 'toinen sisältyy toiseen',
      partial: 'osittain samat',
      name: 'sama nimi',
    },
    state: {
      keep: 'Säilytetään',
      remove: 'Poistetaan',
      suggested: 'Kaksoiskappale? – sinä päätät',
      same: 'Sama tiedosto (toinen nimi)',
      open: 'Päättämättä',
      shown: 'Ei kaksoiskappale – vain tiedoksi',
    },
    reason: (rule) => `syy: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'sinun valintasi',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `oikeasti ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} sivua kohti`,
    brokenPages: (count) =>
      pick(count, { one: '# sivua ei voi lukea', other: '# sivua ei voi lukea' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (mediaani)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))} % sivuista on ${name === null ? 'säilytettävässä kappaleessa' : `kirjassa ”${name}”`}`,
    containedIn: (name) => `sisältyy kirjaan ”${name}”`,
    contains: (name) => `sisältää kirjan ”${name}”`,
    samePages: 'kaikki sivut samat',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} vain tässä, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: 'tästä puuttuu # sivu', other: 'tästä puuttuu # sivua' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# sivu eroaa', other: '# sivua eroaa' })} ${AT[at]}`
            : `tässä ${pages(mine)}, toisessa ${n(theirs)}, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'ja # muu ero', other: 'ja # muuta eroa' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'vertailukohta' : `ero ${d} / 64`),
    links: (count) =>
      pick(count, { one: '# nimi tällä tiedostolla', other: '# nimeä tällä tiedostolla' }),
    keepThis: 'Säilytä tämä',
    mark: 'Poista',
    unmark: 'Älä poista',
    read: 'Lue',
    applyRules: 'Käytä sääntöjä',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Siivoa…' : `Siivoa ${copies(count)} ${fromGroups(from)} (${bytes(size)})…`,
    more: 'Näytä lisää…',
    less: 'Näytä vähemmän',
    advanced: 'Lisäasetukset: mitä etsitään ja mikä kappale säilytetään',
    script: 'Vie skripti…',
    rules: 'Säännöt…',
    help: 'Enter säilyttää kappaleen, välilyönti merkitsee kappaleen, Delete siivoaa merkityt.',
    webNote:
      'Enter säilyttää kappaleen, välilyönti merkitsee kappaleen. Tällä palvelimella ei ole kaksoiskappalekansiota: vie skripti ja suorita se itse tai määritä kansio (palvelimen ohje, ”Cleaning up duplicates”).',
    empty: 'Kaksoiskappaleita ei ole enää.',
    dedupeTitle: { trash: 'Siivoa kaksoiskappaleet', move: 'Siirrä kaksoiskappalekansioon' },
    wayLegend: 'Minne',
    wayTrash: 'Roskakoriin',
    wayMove: 'Kaksoiskappalekansioon',
    wayFolder: (path) => `Kansio: ${path}`,
    wayNoFolder: 'Kansiota ei ole vielä valittu.',
    wayFolderHint:
      'Tyhjä kansio samalla levyllä. Polku kategorian alla säilyy, skannaukset ohittavat kansion, ja sinä tyhjennät sen itse.',
    chooseFolder: 'Valitse kansio…',
    onlyCertain: (count) =>
      `${pick(count, { one: '# kirja ei ole mukana', other: '# kirjaa ei ole mukana' })}: palvelin siirtää vain kappaleet, joissa kaikki tavut tai kaikki sivut ovat samat.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# vieressä olevaa kansikuvatiedostoa ei voitu siirtää mukana.',
        other: '# vieressä olevaa kansikuvatiedostoa ei voitu siirtää mukana.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} ${fromGroups(g)} siirretään ${TO[way]} (${bytes(size)}), ja vieressä olevat kansikuvatiedostot siirtyvät mukana. Jokainen tarkistetaan vielä juuri ennen siirtoa – tiedosto, joka on muuttunut haun jälkeen, jää paikalleen.`,
    dedupeKeep: 'säilytetään',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# ryhmä, josta ei ole päätetty, jää ennalleen.',
        other: '# ryhmää, joista ei ole päätetty, jää ennalleen.',
      }),
    dedupePartial:
      'Haku peruutettiin: tutkimatta jääneiden kirjojen joukossa voi olla parempi kappale.',
    dedupeConfirm: (count, way) => `Siirrä ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Mitään ei siirretty ${TO[way]}.`
        : `${books(count)} siirretty ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Peruutettu – loput jäävät paikoilleen.',
    dedupeSkipped: (count) =>
      pick(count, { one: '# kirja jäi paikalleen:', other: '# kirjaa jäi paikalleen:' }),
    scriptTitle: 'Vie siivousskripti',
    scriptIntro: (count, size) =>
      `${pick(count, { one: 'Komentotulkkiskripti # kappaleelle', other: 'Komentotulkkiskripti # kappaleelle' })} (${bytes(size)}). Luet ja suoritat sen itse siellä, missä kirjasto on – Comic Commander ei koskaan suorita sitä. Jokainen vaihe tarkistaa tiedostot uudelleen.`,
    scriptAction: 'Mitä skripti tekee',
    scriptMove: 'Siirtää kappaleet kansioon',
    scriptDelete: 'Poistaa kappaleet pysyvästi',
    scriptTarget: 'Kappaleiden kansio',
    scriptTargetHint:
      'Tyhjä tai aiemmin tähän käytetty kansio sillä polulla, joka sillä on skriptin suorituspaikassa.',
    scriptReplace: 'Korvaa polkujen alku',
    scriptReplaceHint:
      'Kun kirjastolla on eri polku siellä, missä skripti suoritetaan – kontissa /comics, isäntäkoneella /mnt/user/Comics.',
    scriptFrom: 'Alku täällä',
    scriptTo: 'Alku siellä',
    scriptPreview: 'Ensimmäiset vaiheet',
    scriptPreviewing: 'Luodaan esikatselua…',
    scriptMaking: 'Luodaan skriptiä…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# polku alkaa eri tavalla ja jää ennalleen.',
        other: '# polkua alkaa eri tavalla ja jää ennalleen.',
      }),
    scriptLeftOut: (count) =>
      `${copies(count)} jätettiin pois: skriptissä ei voi olla nimiä, joissa on ohjausmerkkejä.`,
    scriptSave: 'Tallenna…',
    scriptDownload: 'Lataa',
    scriptStore: 'Tallenna palvelimelle',
    scriptCopy: 'Kopioi',
    scriptSaved: (name) => `Tallennettu: ${name}. Suorita se komennolla: sh <tiedosto>`,
    scriptStored: (path) =>
      `Tallennettu: ${path} – tämä on polku kontissa. Isäntäkoneella skripti on kansiossa, joka on liitetty polkuun /config. Suorita se siellä komennolla: sh <tiedosto>`,
    scriptCopied: 'Kopioitu.',
    scriptNotCopied: 'Kopiointi ei onnistunut – käytä tiedostoa.',
  },
};

export default texts;
