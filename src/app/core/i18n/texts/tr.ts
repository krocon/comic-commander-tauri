import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import type { Texts } from '../texts';

// A noun stays in the singular after a number: no plural forms needed.
const books = (count: number) => `${n(count)} kitap`;
const folders = (count: number) => `${n(count)} klasör`;
const pages = (count: number) => `${n(count)} sayfa`;
const groups = (count: number) => `${n(count)} grup`;
const copies = (count: number) => `${n(count)} kopya`;

const TO = { trash: 'çöp sepetine', move: 'yinelenenler klasörüne' };
const AT = { start: 'başta', middle: 'ortada', end: 'sonda' };

function reveal(): string {
  switch (fileManager()) {
    case 'finder':
      return 'Finder’da göster';
    case 'explorer':
      return 'Dosya Gezgini’nde göster';
    default:
      return 'Dosya yöneticisinde göster';
  }
}

/** „az önce“, „3 dk. önce“, „2 sa. önce“, else date and time. */
function ago(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.floor(s / 60)} dk. önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa. önce`;
  return dateTime(ms);
}

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Kategori ${i + 1}`]),
    ),
    'app.palette': 'Komut paleti…',
    'app.manageCategories': 'Kategorileri yönet…',
    'app.importConfig': 'Eski yapılandırmayı içe aktar…',
    'app.generateThumbs': 'Küçük resimleri oluştur…',
    'app.findDuplicates': 'Yinelenenleri bul…',
    'app.showDuplicates': 'Yinelenenleri göster',
    'app.importBooks': 'Yeni çizgi romanları içe aktar…',
    'app.groupBooks': 'Dağınık çizgi romanları grupla…',
    'app.regroupBooks': 'Çizgi romanları yeniden grupla…',
    'app.removeEmptyFolders': 'Boş klasörleri sil…',
    'app.settings': 'Ayarlar…',
    'app.defaultApp': 'Çizgi romanlar için varsayılan uygulama yap…',
    'app.about': 'Comic Commander hakkında',
    'app.quit': 'Çık',
    'app.rescan': 'Kategoriyi yeniden tara',
    'app.focusMenu': 'Menü çubuğu',
    'view.focusFilter': 'Filtre',
    'view.mode.flat': 'Görünüm: tüm kitaplar',
    'view.mode.series': 'Görünüm: seriler',
    'view.mode.folders': 'Görünüm: klasörler',
    'view.look.grid': 'Stil: ızgara',
    'view.look.shelf': 'Stil: raf',
    'view.look.toggle': 'Izgara / raf arasında geçiş yap',
    'view.sizeUp': 'Daha büyük kapaklar',
    'view.sizeDown': 'Daha küçük kapaklar',
    'view.sort.path': 'Sıralama: klasör ve ad',
    'view.sort.name': 'Sıralama: dosya adı',
    'view.sort.series': 'Sıralama: seri ve numara',
    'view.sort.date': 'Sıralama: önce en yeni',
    'view.sort.size': 'Sıralama: önce en büyük',
    'view.toTop': 'Başa git',
    'view.toBottom': 'Sona git',
    'grid.left': 'İmleç sola',
    'grid.right': 'İmleç sağa',
    'grid.up': 'İmleç yukarı',
    'grid.down': 'İmleç aşağı',
    'grid.pageUp': 'Bir sayfa yukarı',
    'grid.pageDown': 'Bir sayfa aşağı',
    'grid.home': 'İlk kitap',
    'grid.end': 'Son kitap',
    'grid.read': 'Oku',
    'grid.menu': 'Kitap işlemleri…',
    'grid.escape': 'Filtreyi temizle',
    'grid.levelUp': 'Bir düzey yukarı',
    'book.openExternal': 'Varsayılan uygulamayla aç',
    'book.download': 'İndir',
    'book.reveal': reveal(),
    'book.filterSeries': 'Seriyi filtrele',
    'book.openFolder': 'Klasörü aç',
    'book.copyPath': 'Yolu kopyala',
    'reader.next': 'Sonraki sayfa',
    'reader.prev': 'Önceki sayfa',
    'reader.right': 'Sağdaki sayfa',
    'reader.left': 'Soldaki sayfa',
    'reader.first': 'İlk sayfa',
    'reader.last': 'Son sayfa',
    'reader.rightEnd': 'En sağdaki sayfa',
    'reader.leftEnd': 'En soldaki sayfa',
    'reader.toggleMode': 'Tek sayfa / kesintisiz',
    'reader.zoom.width': 'Genişliğe sığdır',
    'reader.zoom.height': 'Yüksekliğe sığdır',
    'reader.zoom.page': 'Tüm sayfayı sığdır',
    'reader.zoom.full': 'Gerçek boyut',
    'reader.zoom.next': 'Sonraki yakınlaştırma modu',
    'reader.zoom.prev': 'Önceki yakınlaştırma modu',
    'reader.zoomIn': 'Yakınlaştır',
    'reader.zoomOut': 'Uzaklaştır',
    'reader.toggleZoomSlider': 'Yakınlaştırma kaydırıcısını göster',
    'reader.rotateLeft': 'Sola döndür',
    'reader.rotateRight': 'Sağa döndür',
    'reader.toggleToolbar': 'Araç çubuğunu her zaman göster',
    'reader.toggleRtl': 'Sağdan sola (manga)',
    'reader.fullscreen': 'Tam ekran',
    'reader.nextBook': 'Sonraki kitap',
    'reader.prevBook': 'Önceki kitap',
    'reader.close': 'Kapaklara dön',
  },
  errors: {
    not_found: 'Klasör yok.',
    permission_denied: 'Erişim reddedildi.',
    not_a_directory: 'Bu bir klasör değil.',
    invalid_path: 'Lütfen tam bir yol girin (veya ~ ile başlayan bir yol).',
    no_home_directory: 'Kullanıcı klasörünüz belirlenemedi.',
    io: 'Klasör okunamadı.',
    invalid_categories: 'Kategoriler kaydedilemedi – lütfen girdileri kontrol edin.',
    invalid_legacy_config: 'Bu dosya eski Comic Commander sürümünün yapılandırması değil.',
    unknown_category: 'Bu kategori artık yok.',
    archive_error: 'Kitap hasarlı veya okunamayan bir biçimde.',
    archive_too_large: 'Kitap güvenle okunamayacak kadar büyük.',
    archive_encrypted: 'Kitap şifrelenmiş.',
    unsupported_format: 'Bu kitap biçimi henüz desteklenmiyor.',
    unsupported_image: 'Resim okunamıyor.',
    no_image: 'Kitapta hiç resim yok.',
    timeout: 'Kitabın okunması çok uzun sürdü.',
    busy: 'Şu anda çok fazla iş var – lütfen yeniden deneyin.',
    unknown_book: 'Kitap artık listede değil – kategoriyi yeniden tarayın.',
    program_not_found: 'Dosya yöneticisi başlatılamadı.',
    job_running: 'Bu iş zaten çalışıyor.',
    invalid_menu: 'Menü oluşturulamadı.',
    outside_library: 'Klasör, sunucunun kitaplığı içinde olmalıdır.',
    invalid_settings: 'Bu dosya, dışa aktarılmış Comic Commander ayarlarını içermiyor.',
    duplicate_changed:
      'Dosya aramadan sonra değişmiş veya aslında birebir kopya değil – yerinde bırakıldı.',
    trash_failed: 'Dosya çöp sepetine taşınamadı.',
    already_exists: 'Yinelenenler klasöründe bu adda bir dosya zaten var.',
    other_drive:
      'Yinelenenler klasörü başka bir sürücüde – dosyalar yalnızca taşınır, asla kopyalanmaz.',
    read_only: 'Kitaplık salt okunur: hiçbir şey taşınamaz.',
    move_failed: 'Dosya taşınamadı.',
    invalid_move_dir:
      'Bu klasör yinelenenler için uygun değil. Kategori olmayan ve içinde kategori bulunmayan boş bir klasör (veya önceki klasörü) seçin.',
    invalid_import_dir:
      'Sunucunun içe aktarma klasörü kullanılamıyor: klasör var olmalı, yazılabilir olmalı ve içinde kategori bulunmamalıdır.',
    plan_expired: 'Bu plan artık geçerli değil – yeniden kontrol edin.',
    old_set_aside:
      'Eski kitap yinelenenler klasöründe: yenisi onun yerini alamadı ve eskisi geri taşınamadı.',
    moved_partly:
      'Klasörün yalnızca bir bölümü taşınabildi: kalanı hâlâ eski yerinde. İkisine de bakın.',
    exports_full: 'Sunucudaki betik klasörü dolu – oradaki eski betikleri silin.',
    export_too_large: 'Betik çok büyük olurdu. Önce kopyaların bir bölümünü temizleyin.',
    invalid_export: 'Lütfen tam yollar girin, örneğin /mnt/user/Comics.',
    backend_unavailable: 'Arka uç yanıt vermiyor.',
    unknown: 'Bir sorun oluştu.',
  },
  settings: {
    title: 'Ayarlar',
    search: 'Ayarlarda ara',
    searchPlaceholder: 'Ara…',
    sectionsLabel: 'Bölümler',
    sections: {
      general: 'Genel',
      grid: 'Kapaklar',
      reader: 'Okuyucu',
      thumbs: 'Küçük resimler',
      storage: 'Önbellek',
      file: 'Dışa ve içe aktarma',
    },
    results: (count) => `${n(count)} ayar bulundu`,
    noResults: 'Eşleşen ayar yok.',
    labels: {
      'general.language': 'Dil',
      'appearance.theme': 'Renk şeması',
      'grid.titles': 'Her kapağın altında dosya adını göster',
      'grid.look': 'Yeni kategorinin stili',
      'grid.size': 'Yeni kategorinin kapak boyutu',
      'reader.mode': 'Sayfalar',
      'reader.zoom': 'Yakınlaştırma',
      'reader.rtl': 'Sağdan sola oku (manga)',
      'reader.preload': 'Önceden yüklenen sayfalar',
      'reader.zoomSlider': 'Yakınlaştırma kaydırıcısını göster',
      'reader.toolbarPinned': 'Araç çubuğunu her zaman göster',
      'thumbs.auto': 'Her taramadan sonra eksik kapakları oluştur',
      'thumbs.threads': 'Küçük resimler için iş parçacığı sayısı',
      'covers.readSidecars': 'Kitapların yanındaki küçük resimleri kullan',
      'covers.writeSidecars': 'Yeni kapakları kitapların yanına kaydet',
      'covers.cacheLimitMb': 'Kapak önbelleği, en fazla (MB)',
      'reader.cacheLimitMb': 'Açılmış sayfalar, en fazla (MB)',
    },
    hints: {
      'general.language': 'Yeniden başlatmadan hemen değişir.',
      'appearance.theme':
        'Koyu, eski Comic Commander şemasıdır; Kâğıt ve Mürekkep çizgi romanlar için hazırlandı.',
      'grid.titles': '',
      'grid.look': 'Daha önce açtığınız kategoriler kendi stilini korur.',
      'grid.size': 'Daha önce açtığınız kategoriler kendi boyutunu korur.',
      'reader.mode': 'Her seferinde tek sayfa veya tüm sayfalar alt alta.',
      'reader.zoom': 'Okuyucunun sayfayı neye sığdıracağı. Okuyucu, orada seçtiğinizi hatırlar.',
      'reader.rtl': 'ComicInfo bilgisinde böyle belirtilen kitaplar zaten sağdan sola okunur.',
      'reader.preload': 'Daha fazla sayfa daha hızlı çevrilir ama daha çok bellek kullanır.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Arka planda sessizce çalışır; kapatmak pilden tasarruf sağlar ve uyuyan NAS’ı uyandırmaz.',
      'thumbs.threads':
        '0, bu bilgisayara uygun sayıyı seçer (en fazla 4). Daha yüksek değerler aynı anda o kadar kapak oluşturur; daha çok bellek gerektirir ve tek bir sabit diskte daha yavaş olabilir.',
      'covers.readSidecars':
        'Eski Comic Commander sürümünün orada bıraktığı “Cilt.jpg” veya “Cilt_xl.jpg” gibi dosyalar.',
      'covers.writeSidecars':
        'Varsayılan olarak kapalıdır: Comic Commander çizgi roman klasörlerinize hiçbir şey yazmaz. Açıkken her yeni kapak kitabının yanına da kaydedilir (“Cilt.cbz.jpg”) – var olan dosyalar asla değiştirilmez.',
      'covers.cacheLimitMb': 'Önbellek dolunca önce en eski kapaklar silinir.',
      'reader.cacheLimitMb':
        '7z ve katı (solid) RAR kitaplarının sayfaları okumak için bir kez açılır.',
    },
    options: {
      'general.language': { system: 'Sistemle aynı' },
      'appearance.theme': {
        dark: 'Koyu',
        light: 'Açık',
        system: 'Sistemle aynı',
        paper: 'Kâğıt',
        ink: 'Mürekkep',
      },
      'grid.look': { grid: 'Izgara', shelf: 'Raf' },
      'grid.size': {
        category: 'Kategorinin varsayılanı',
        smallest: 'En küçük',
        largest: 'En büyük',
      },
      'reader.mode': { single: 'Tek sayfa', continuous: 'Kesintisiz' },
      'reader.zoom': {
        width: 'Genişliğe sığdır',
        height: 'Yüksekliğe sığdır',
        page: 'Tüm sayfayı sığdır',
        full: 'Gerçek boyut',
        custom: 'Özel yakınlaştırma',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'değiştirildi',
    resetSection: 'Bu bölümü sıfırla',
    resetAll: 'Tüm ayarları sıfırla',
    resetAllQuestion: 'Tüm ayarlar varsayılan değerlerine döndürülsün mü?',
    reset: 'Sıfırla',
    cancel: 'İptal',
    close: 'Kapat',
    usageTitle: 'Kullanılan alan',
    usageLoading: 'Ölçülüyor…',
    coverUsage: (files, size) => `Kapaklar: ${n(files)} dosya, ${bytes(size)}`,
    pageUsage: (count, size) => `Açılmış sayfalar: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Kapak önbelleğini temizle',
    clearPages: 'Açılmış sayfaları sil',
    cleared: 'Önbellek temizlendi.',
    clearFailed: 'Önbellek temizlenemedi.',
    clearWhileJob: 'Şimdi olmaz – küçük resimler oluşturuluyor.',
    defaultAppTitle: 'Çizgi romanlar için varsayılan uygulama',
    defaultAppIntroDirect:
      'Çizgi roman dosyaları (.cbz, .cbr, .cb7, .cbt) çift tıklandığında doğrudan Comic Commander ile açılır.',
    defaultAppIntroWindows:
      'Comic Commander uygulamasını çizgi roman dosyaları (.cbz, .cbr, .cb7, .cbt) için kaydedin. Windows bir biçimi zaten başka bir uygulamaya atadıysa onaylayabilmeniz için Windows Ayarları açılır.',
    defaultAppUnavailable:
      'Varsayılan uygulama yalnızca kurulu uygulamada ayarlanabilir (yerel geliştirme sürümünde değil).',
    defaultAppFormatsLabel: 'Çizgi roman biçimleri',
    defaultAppLoading: 'Geçerli varsayılan uygulama kontrol ediliyor…',
    defaultAppLoadFailed: 'Geçerli varsayılan uygulama kontrol edilemedi.',
    defaultAppIsDefault: 'Varsayılan uygulama',
    defaultAppOther: (app) => `Şu anda: ${app}`,
    defaultAppNotDefault: 'Ayarlanmadı',
    defaultAppUnknown: 'Bilinmiyor',
    defaultAppAllSet: 'Comic Commander, tüm çizgi roman biçimleri için varsayılan uygulama.',
    defaultAppApplyAll: 'Tüm çizgi roman biçimleri için ayarla',
    defaultAppApplySelected: (count) => `Seçilen ${n(count)} biçim için ayarla`,
    defaultAppOpenSettings: 'Windows Ayarları’nda ayarla…',
    defaultAppSelectAll: 'Tümünü seç',
    defaultAppRefresh: 'Yeniden kontrol et',
    defaultAppApplied:
      'Comic Commander artık seçilen çizgi roman biçimleri için varsayılan uygulama.',
    defaultAppOpenedSettings:
      'Kaydedildi. Çizgi roman biçimlerini Windows Ayarları’nda onaylayın – geri döndüğünüzde durum güncellenir.',
    defaultAppCancelled: 'İptal edildi – varsayılan uygulama değiştirilmedi.',
    defaultAppPartial: (failed) => `Bazı biçimler değiştirilemedi (${failed}).`,
    defaultAppFailed: (reason) => `Varsayılan uygulama ayarlanamadı: ${reason}`,
    fileIntro:
      'Tüm ayarlar tek dosyada – saklamak veya başka bir bilgisayara aktarmak için. Kategoriler ve okuma konumları buna dahil değildir.',
    fileIntroWeb:
      'Tüm ayarlar tek dosyada. Tarayıcıda dil, renkler ve okuyucu bu cihaza, önbellek sınırları ise sunucuya aittir.',
    export: 'Dışa aktar…',
    import: 'İçe aktar…',
    exported: (name) => `${name} adıyla kaydedildi.`,
    imported: (count) => `${n(count)} ayar alındı.`,
    importReplaces: 'İçe aktarma, geçerli ayarların yerini alır.',
    chooseFile: 'Ayar dosyası',
    warning: {
      broken: (file) =>
        `Ayar dosyası bozuktu ve bir kenara kaldırıldı${file ? ` (${file})` : ''}. Varsayılan ayarlar kullanılıyor.`,
      unreadable: 'Ayarlar okunamadı. Değişiklikler kaydedilmiyor.',
      newer_version: 'Ayarlar daha yeni bir sürümle yazılmış. Değişiklikler kaydedilmiyor.',
      invalid_value: (key) => `Geçersiz bir değer yok sayıldı (${key}).`,
      unknown_dropped: 'Bilinmeyen bir ayar yok sayıldı.',
      not_imported:
        '“Yeni kapakları kitapların yanına kaydet” ayarı asla dosyadan alınmaz – istiyorsanız buradan açın.',
      other: 'Ayarlarla ilgili bir sorun oluştu.',
    },
    saveFailed: (reason) => `Ayarlar kaydedilemedi: ${reason}`,
    dismiss: 'Tamam',
  },
  category: {
    menuLabel: 'Kategori',
    noCategory: 'Kategori yok',
    manage: 'Kategorileri yönet…',
    importOld: 'Eski yapılandırmayı içe aktar…',
    rescan: 'Yeniden tara',
    cancel: 'İptal',
    listLabel: 'Çizgi romanlar',
    books,
    updated: (ms, now) => `güncellendi: ${ago(ms, now)}`,
    refreshing: 'yenileniyor…',
    stopInfo: 'ComicInfo okumayı durdur (sonraki taramada devam eder)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      `Kitaplardan seri, numara ve yazarlar okunuyor (ComicInfo.xml) – ${
        left === null ? 'kalan süre henüz bilinmiyor' : `kalan süre: ${left}`
      }`,
    scanning: (count, dirs) => `Taranıyor… ${n(dirs)} klasörde ${books(count)}`,
    cancelled: (count) => `Tarama iptal edildi – şimdiye kadar ${books(count)} bulundu`,
    unreachable: (ms) => `Klasöre ulaşılamıyor – gösterilen durum: ${dateTime(ms)}`,
    skippedDirLinks: (count) => `${n(count)} bağlantılı klasör atlandı`,
    unreadableDirs: (count) => `${folders(count)} okunamıyor`,
    truncated: 'Çok fazla kitap var – liste 500.000 kitapta sona eriyor.',
    noBooks: (exts) => `Bu klasörde şu türlerde kitap yok: ${exts.join(' ')}`,
    firstStartTitle: 'Henüz kategori yok',
    firstStartText:
      'Kategori, çizgi roman içeren bir klasördür; tüm alt klasörleriyle birlikte taranır. Birden fazla ekleyebilirsiniz.',
    createCategory: 'Kategori oluştur…',
    useComics: (dir) => `${dir} klasörünü kullan`,
    editCategory: 'Kategoriyi düzenle…',
    configBroken: 'Kategori dosyası bozuktu ve bir kenara kaldırıldı.',
    serverRestarted:
      'Sunucu yeniden başlatıldı – burada görünen kapaklar ve sayfalar artık güncel değil.',
    reload: 'Yeniden yükle',
    settingsProblem: 'Ayarlarla ilgili bir sorun var.',
    openSettings: 'Ayarları aç…',
  },
  grid: {
    gridLabel: 'Çizgi romanlar',
    filter: 'Filtre',
    filterPlaceholder: 'Filtre  (+olsun  -olmasın  "art arda")',
    filterHint:
      'Sözcükler: en az biri. +sözcük mutlaka geçmeli, -sözcük geçmemeli. "art arda sözcükler" (veya \'…\'): tam olarak bu sırayla.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Filtreyi temizle',
    thumbSize: 'Kapak boyutu',
    sort: 'Sıralama',
    sortModes: {
      path: 'Klasör ve ad',
      name: 'Dosya adı',
      series: 'Seri ve numara',
      date: 'Önce en yeni',
      size: 'Önce en büyük',
    },
    views: { flat: 'Tüm kitaplar', series: 'Seriler', folders: 'Klasörler' },
    viewLabel: 'Görünüm',
    looks: { grid: 'Izgara', shelf: 'Raf' },
    lookLabel: 'Stil',
    topOf: { flat: '', series: 'Tüm seriler', folders: 'Tüm klasörler' },
    levelNav: 'Düzey',
    groupLabel: (kind, name, count, total, read) =>
      `${kind === 'series' ? 'Seri' : 'Klasör'}: ${name}, ${
        count === total ? n(total) : `${n(count)} / ${n(total)}`
      } ${kind === 'series' ? 'cilt' : 'kitap'}${read ? `, ${n(read)} okundu` : ''}`,
    groupMenu: (name) => `İşlemler: ${name}`,
    openGroup: 'Aç',
    readGroup: 'İlk okunmamışı oku',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'ad', folder: 'klasör' },
    toTop: 'Başa git',
    toBottom: 'Sona git',
    noMatch: 'Filtreyle eşleşen kitap yok.',
    focused: (name, pos, count) => `${name}, ${n(pos)} / ${n(count)}`,
    bookMenu: (name) => `İşlemler: ${name}`,
    read: 'Oku',
    openExternal: 'Varsayılan uygulamayla aç',
    download: 'İndir',
    reveal: reveal(),
    filterSeries: 'Seriyi filtrele',
    openFolder: 'Klasörü aç',
    copyPath: 'Yolu kopyala',
    copied: 'Yol kopyalandı.',
    notCopied: 'Yol kopyalanamadı – tarayıcı buna yalnızca HTTPS üzerinden izin verir.',
  },
  reader: {
    back: 'Kapaklara dön',
    backKey: 'Esc',
    page: (page, count) => `Sayfa ${page} / ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Sayfaya git',
    loading: 'Kitap açılıyor…',
    unpacking: 'Arşiv açılıyor…',
    modeSingle: 'Tek sayfa (S)',
    modeContinuous: 'Kesintisiz (S)',
    zoom: 'Yakınlaştırma',
    zoomMode: 'Yakınlaştırma modu',
    fitWidth: 'Genişliğe sığdır',
    fitHeight: 'Yüksekliğe sığdır',
    fitPage: 'Tüm sayfayı sığdır',
    fullSize: 'Gerçek boyut',
    fullSizeIcon: '1:1',
    custom: 'Özel yakınlaştırma',
    zoomSlider: 'Yakınlaştırma kaydırıcısını göster',
    percent: (p) => `%${p}`,
    rotateLeft: 'Sola döndür',
    rotateRight: 'Sağa döndür',
    toolbarPinned: 'Araç çubuğunu her zaman göster',
    zoomIs: (label) => `Yakınlaştırma: ${label}`,
    rotated: (deg) => `${deg}° döndürüldü`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Sağdan sola (M)',
    mangaFromInfo: 'Sağdan sola – kitapta böyle belirtilmiş (ComicInfo) (M)',
    fullscreen: 'Tam ekran (F11)',
    nextBook: 'Sonraki kitap (])',
    prevBook: 'Önceki kitap ([)',
    pageFailed: 'Bu sayfa gösterilemiyor.',
    retry: 'Yeniden dene',
    bookFailed: 'Bu kitap okunamıyor.',
    openExternal: 'Varsayılan uygulamayla aç',
    download: 'İndir',
    readerLabel: (name) => `Okuyucu: ${name}`,
    firstOfList: 'Bu, listenin ilk kitabı.',
    lastOfList: 'Bu, listenin son kitabı.',
  },
  menus: {
    menuBar: 'Menü',
    file: 'Dosya',
    view: 'Görünüm',
    category: 'Kategori',
    read: 'Oku',
    help: 'Yardım',
    order: 'Sıralama',
    zoom: 'Yakınlaştırma',
    paletteTitle: 'Komut paleti',
    palettePlaceholder: 'Bir komut yazın…',
    paletteEmpty: 'Eşleşen komut yok.',
    aboutTitle: 'Comic Commander hakkında',
    aboutText:
      'CBZ, CBR, CB7, CBT ve PDF için çizgi roman tarayıcısı – kapaklar ızgarada, okuyucu içinde.',
    version: 'Sürüm',
    platform: 'Platform',
    license: 'Lisans',
    licenseText: 'MIT',
    components: 'Bileşenler',
    componentsText:
      'Açık kaynaklı bileşenler ve lisansları: THIRD-PARTY-NOTICES.txt (uygulamayla birlikte gelir)',
    source: 'Kaynak kodu',
    close: 'Kapat',
  },
  categories: {
    manageTitle: 'Kategorileri yönet',
    listLabel: 'Kategoriler',
    untitled: '(yeni kategori)',
    add: 'Ekle',
    remove: 'Kaldır',
    moveUp: 'Yukarı taşı',
    moveDown: 'Aşağı taşı',
    importOld: 'Eski yapılandırmayı içe aktar…',
    title: 'Başlık',
    titlePlaceholder: 'Boşsa klasör adı',
    folder: 'Klasör',
    folderPlaceholder: '/çizgi/romanların/yolu veya ~/Comics',
    folderPlaceholderWeb: 'Sunucuda bir klasör, örn. /comics',
    choose: 'Seç…',
    extensions: 'Dosya türleri',
    icon: 'Simge',
    sizes: 'Küçük resim boyutları',
    width: 'Genişlik',
    height: 'Yükseklik',
    suffix: 'Küçük resim dosyası son eki',
    suffixHint:
      'Kitapların yanındaki eski küçük resim dosyalarının son eki, örn. “Cilt_xl.jpg” için “_xl”.',
    defaultSize: 'Varsayılan',
    addSize: 'Boyut ekle',
    removeSize: 'Boyutu kaldır',
    initialFilter: 'Başlangıç filtresi',
    initialFilterHint: 'Kategori ilk kez açıldığında kullanılır.',
    empty:
      'Henüz kategori yok. Bir kategori ekleyin veya eski Comic Commander yapılandırmasını içe aktarın.',
    save: 'Kaydet',
    cancel: 'İptal',
    discardQuestion: 'Değişiklikler atılsın mı?',
    discard: 'At',
    keepEditing: 'Düzenlemeye devam et',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Lütfen bir klasör seçin.';
        case 'no_extension':
          return 'En az bir dosya türü seçin.';
        case 'no_size':
          return 'En az bir küçük resim boyutu gerekli.';
        case 'too_many_sizes':
          return 'En fazla beş küçük resim boyutu olabilir.';
        case 'size_out_of_range':
          return 'Boyutlar 32 ile 2000 px arasında tam sayılar olmalıdır.';
        case 'bad_suffix':
          return 'Son ek / \\ : içeremez ve en fazla 20 karakter olabilir.';
      }
    },
    importTitle: 'Eski yapılandırmayı içe aktar',
    importIntro: (file) => `${file} dosyasında bulunan kategoriler:`,
    importNone: 'Dosyada kullanılabilir kategori yok.',
    importColTitle: 'Başlık',
    importColFolder: 'Klasör',
    importColTypes: 'Dosya türleri',
    importColSizes: 'Boyutlar',
    importColNotes: 'Notlar',
    importSkipped: 'İçe aktarılmayanlar:',
    importAdd: 'Seçilenleri ekle',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Klasör bulunamadı (yine de içe aktarılır).';
        case 'unsupported_extension':
          return `${note.detail ?? ''} dosya türü desteklenmiyor.`;
        case 'duplicate':
          return 'Zaten var.';
        case 'invalid_dims':
          return `${note.detail ?? ''} boyutu 32–2000 px aralığının dışında.`;
        case 'invalid_dir':
          return 'Klasörün yolu tam değil.';
        case 'no_extension':
          return 'Desteklenen dosya türü yok.';
        case 'too_many':
          return '50 kategori sınırına ulaşıldı.';
      }
    },
  },
  folders: {
    label: 'Sunucudaki klasörler',
    roots: 'Kitaplık',
    listLabel: (path) => `${path} içindeki klasörler`,
    up: 'Bir üst klasör',
    open: 'Aç',
    use: 'Bu klasörü kullan',
    close: 'Kapat',
    loading: 'Yükleniyor…',
    empty: 'Burada klasör yok.',
    truncated: 'Yalnızca ilk 2.000 klasör gösteriliyor.',
  },
  jobs: {
    thumbsTitle: 'Küçük resimleri oluştur',
    thumbsIntro:
      'Izgaranın beklemeden kayması için eksik kapakları tüm boyutlarda oluşturur. Uygulamayı kullanmaya devam edebilir, bu iletişim kutusunu kapatabilirsiniz.',
    scope: 'Kategoriler',
    allCategories: 'Tüm kategoriler',
    start: 'Başlat',
    pause: 'Duraklat',
    resume: 'Sürdür',
    cancel: 'İptal',
    close: 'Kapat',
    again: 'Yeniden çalıştır',
    counting: (found, existing) => `Sayılıyor… ${n(found)} eksik, ${n(existing)} zaten var`,
    progressLabel: 'İlerleme',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Oluşturulan',
    skipped: 'Resim yok',
    errors: 'Hatalar',
    elapsed: 'Geçen süre',
    remaining: 'Kalan süre',
    current: 'Şu an',
    paused: 'Duraklatıldı',
    doneMessage: (count) => `${n(count)} küçük resim oluşturuldu.`,
    cancelledMessage: (count) =>
      `İptal edildi – şimdiye kadar ${n(count)} küçük resim oluşturuldu.`,
    nothingToDo: 'Tüm kapaklar zaten var.',
    errorListTitle: (count) => `Hata veren kitaplar (${n(count)})`,
    toolbar: (percent) => `Küçük resimler: %${percent}`,
    toolbarCounting: 'Küçük resimler: sayılıyor…',
    menuItem: 'Küçük resimleri oluştur…',
  },
  filing: {
    title: {
      imports: 'Yeni çizgi romanları içe aktar',
      loose: 'Dağınık çizgi romanları grupla',
      empty: 'Boş klasörleri sil',
      regroup: 'Çizgi romanları yeniden grupla',
    },
    intro: {
      imports: 'İçe aktarma klasöründeki kitaplara bakar ve her biri için bir yer önerir.',
      loose:
        'Kitaplıktaki klasörlerin yanında duran veya her cildi ayrı bir klasörde olan (“Godzilla 01”, “Godzilla 02”) kitapları arar ve bir klasör önerir.',
      empty: 'İçinde hiç dosya olmayan klasörleri arar.',
      regroup:
        'Serilerin klasörlerini başka bir düzene sokar. Klasörler içindeki her şeyle birlikte taşınır; adları değişmez.',
    },
    nothingChanges: 'Siz onaylamadan hiçbir şey değişmez.',
    importFolder: (dir) => `İçe aktarma klasörü: ${dir}`,
    look: 'Kontrol et',
    lookAgain: 'Yeniden kontrol et',
    lookCancelled: 'İptal edildi – hiçbir şey değiştirilmedi.',
    keptPlan:
      'Bu plan, sayfa yüklenmeden önce hazırlandı. Daha yeni kitapları da eklemek için yeniden kontrol edin.',
    step: {
      listing: 'Kitaplar listeleniyor…',
      reading: 'Yeni kitaplar okunuyor…',
      comparing: 'Kitaplıkla karşılaştırılıyor…',
      planning: 'Klasörler seçiliyor…',
      folders: 'Boş klasörler aranıyor…',
      filing: 'Taşınıyor…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} / ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'İlerleme',
    paused: 'Duraklatıldı',
    pause: 'Duraklat',
    resume: 'Sürdür',
    cancel: 'İptal',
    close: 'Kapat',
    nothing: {
      imports: 'İçe aktarma klasöründe kitap yok.',
      loose: 'Tüm kitaplar kitaplığın klasörlerinde.',
      empty: 'Boş klasör yok.',
      regroup: 'Tüm seri klasörleri zaten bu düzende.',
    },
    layoutLabel: 'Yeni klasörler',
    layout: {
      auto: 'Kitaplıktaki gibi',
      letters2: 'a/ab/Seri',
      letters1: 'a/Seri',
      series: 'Seri',
      flat: 'Klasör yok',
    },
    proposed: (shape) =>
      `Kitaplıkta düzeni belirlemeye yarayacak klasör yok. Öneri: ${shape} – yukarıdan başka bir düzen seçebilirsiniz.`,
    order: (branches) => `Algılanan düzen: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Zaten var olan kitapların yeni kopyaları',
    discard: {
      delete: 'Kalıcı olarak sil',
      move: 'Yinelenenler klasörüne taşı',
    },
    why: {
      new: 'Yeni',
      copy: 'Zaten kitaplıkta',
      better: 'Kitaplıktakinden daha iyi',
      askCopy: 'Belki zaten kitaplıkta',
      askBranch: 'Nereye konsun?',
      taken: 'Orada bu adda başka bir dosya var',
      noSeries: 'Adında seri belirtilmemiş',
      unreadable: 'Okunamıyor',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Eski kitabın yerini alırlar; eskisi yinelenenler klasörüne taşınır.',
      askCopy: 'Bir seçim yapmadığınız sürece bunlara bir şey olmaz.',
      askBranch: 'Bir seçim yapmadığınız sürece bunlara bir şey olmaz.',
      taken: 'Oldukları yerde kalırlar.',
      noSeries: 'Bunları serinin adını taşıyan bir klasöre koyun ve yeniden kontrol edin.',
      unreadable: 'Oldukları yerde kalırlar.',
    },
    needsDuplicates:
      'Yalnızca yinelenenler klasörü (CC_DUPLICATES_MOVE_DIR) olan bir sunucu kitap değiştirir.',
    allTo: 'Bunların tümü',
    pages,
    sameAs: (path) => `şununla aynı: ${path}`,
    maybeSameAs: (path) => `şuna benziyor: ${path}`,
    whatWith: (name) => `${name} için yapılacak işlem`,
    stay: 'Yerinde bırak',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (yeni klasör)' : ''}`,
    discardIt: { delete: 'Sil', move: 'Yinelenenlere taşı' },
    replaceIt: 'Eskisini değiştir',
    showMore: (count) => `${n(count)} tane daha göster`,
    more: (count) => `${n(count)} tane daha sonraki kontrolde gelecek.`,
    unseen: (count) =>
      `Kitaplıktaki ${n(count)} kitabın kapağı bilinmiyor: bunların kopyası yalnızca adından anlaşılır. “Küçük resimleri oluştur” işe yarar.`,
    mountPoints:
      'O anda bağlı olmayan bir sürücünün klasörü de boş görünür: listede böyle bir klasör olup olmadığına bakın.',
    folderCount: (count) => `Boş, içlerindeki boş klasörlerle birlikte: ${folders(count)}`,
    emptyToo: 'Boş klasörler de silinir.',
    intoSeries: 'Serilerinin klasörüne',
    merges: 'Aynı serinin klasörleri',
    mergesHint:
      'Kitapları tek bir klasöre taşınır; dosya adı orada zaten kullanılan kitap yerinde kalır.',
    nearly: 'Belki aynı seri',
    seriesHint:
      'Bir serinin kitaplarını seçip adını yazın: serinin klasörüne taşınırlar – var olana ya da yeni birine.',
    seriesName: 'Serinin adı',
    giveSeries: 'Ata',
    clearSeries: 'Atamayı kaldır',
    filterBooks: 'Kitapları filtrele',
    lastBooks: (count, when) => `Son işlem: ${books(count)}, ${when}.`,
    undoingBooks: 'Kitaplar, son işlemde alındıkları yere geri döner.',
    regroupHint: (command: string) =>
      `Aynı serinin kitapları burada bir araya getirilmez. Bunu “${command}” yapar.`,
    areaLabel: 'Kitaplığın bölümü',
    wholeCategory: 'Tüm kategori',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Yeni düzen',
    chooseShape: 'Lütfen seçin',
    askShape: 'Yeni düzeni seçin: hiçbir şey taşınmadan önce klasörlerin listesi gösterilir.',
    lastRun: (count, area, shape, when) =>
      `Son işlem: ${folders(count)}${area ? ` (${area})` : ''}, düzen: ${shape}, ${when}.`,
    undo: 'Geri al…',
    undoing: 'Klasörler, son işlemde alındıkları yere geri döner.',
    notBack: 'Geri alma',
    nothingBack: 'Son işlemden geri alınabilecek bir şey yok.',
    filterFolders: 'Klasörleri filtrele',
    allFolders: 'Tümü',
    moveFolder: (from, to) => `Taşı: ${from} → ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – orada zaten bir şey var, bu yüzden kalıyor`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Hiçbir klasör seçilmedi.'
        : `${folders(count)} taşınacak, içinde ${books(bookCount)}`,
    regroupStays: 'Olduğu gibi kalanlar',
    there: (count) => `${folders(count)} zaten doğru yerde`,
    loose: (count) => `${n(count)} dağınık kitap`,
    others: (count, bookCount) => `${n(count)} başka klasör, içinde ${books(bookCount)}`,
    regrouped: (count) => `${n(count)} seri klasörü taşındı.`,
    emptyGone: (count) => `Silinen boş klasör: ${n(count)}.`,
    skippedFolders: (count) => `Yerinde kaldı: ${folders(count)}`,
    unknownFolder: 'Bir klasör',
    folderBecause: {
      already_exists: 'Orada bu adda bir şey zaten var.',
      not_found: 'Klasör artık yok.',
      plan_expired: 'Klasör kontrolden sonra değişti.',
      other_drive: 'Başka bir sürücüye giderdi – klasörler yalnızca taşınır, asla kopyalanmaz.',
      move_failed: 'Klasör taşınamadı.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} yerleştirilecek${newFolders ? ` (yeni: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} değiştirilecek` : '',
        stay ? `${books(stay)} yerinde kalacak` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) => `${n(count)} yeni kopya, içe aktarma klasöründen kalıcı olarak silinecek.`,
    moves: (count) => `${n(count)} yeni kopya, yinelenenler klasörüne taşınacak.`,
    apply: {
      books: 'Uygula',
      regroup: 'Klasörleri taşı',
      back: 'Geri taşı',
      folders: (count) => `${n(count)} klasörü sil`,
    },
    done: (filed, replaced, discarded) =>
      [
        `${books(filed)} yerleştirildi`,
        replaced ? `${n(replaced)} kitap değiştirildi` : '',
        discarded ? `${copies(discarded)} elendi` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Silindi: ${folders(count)}.`,
    foldersLeft: (count) => `Artık boş olmadığı için kaldı: ${folders(count)}.`,
    stopped: 'İptal edildi – kalanlara dokunulmadı.',
    coversLeft: (count) => `${n(count)} kapak resmi birlikte taşınamadı.`,
    skipped: (count) => `Yerinde kaldı: ${books(count)}`,
    unknownBook: 'Bir kitap',
    skippedBecause: {
      already_exists: 'Orada bu adda bir dosya zaten var.',
      duplicate_changed: 'Dosya kontrolden sonra değişti veya aslında kopya değil.',
      other_drive: 'Başka bir sürücüde – dosyalar yalnızca taşınır, asla kopyalanmaz.',
    },
    toolbar: (percent) => (percent === null ? 'Yerleştiriliyor…' : `Yerleştiriliyor: %${percent}`),
  },
  duplicates: {
    find: 'Yinelenenleri bul…',
    findTitle: 'Yinelenenleri bul',
    intro: (category) =>
      `“${category}” kategorisinde birden çok kez bulunan kitapları arar: aynı dosya; aynı cildin başka bir taraması, dosyası veya biçimi; ya da aynı ad.`,
    noCategory: 'Önce içinde kitap olan bir kategori açın.',
    stages: 'Aranacaklar',
    stageIdentical: 'Birebir aynı dosyalar (her zaman)',
    stageSimilar: 'Başka bir dosyada veya biçimde aynı ilk sayfalar',
    stageScan: 'Aynı cildin başka bir taraması – olası eşleşmelerin tüm sayfalarını karşılaştırır',
    stageName: 'Aynı ad (Cilt 01 / Cilt 1) – sizin onayladığınız bir öneri',
    markSimilar:
      'Sayfaları aynı olan kopyaları hemen kaldırılmak üzere işaretle (aksi hâlde yalnızca birebir aynı dosyalar – diğerlerini grup grup onaylarsınız)',
    markScan:
      'Sayfaların en az %90 oranında aynı olması durumunda aynı cildin başka bir taramasını da işaretle (yalnızca aynı en üst klasör altında, asla sayfaları daha büyük olanı değil; siyah beyaz veya başka dildeki bir baskı aynı görünebilir)',
    scope: 'Aranacak yer',
    scopeAll: (count) => `Tüm kategori (${books(count)})`,
    scopePart: (name, count) => `Yalnızca “${name}” (${books(count)})`,
    threshold: 'İlk sayfalar ne kadar benzemeli',
    thresholds: { strict: 'Çok', normal: 'Normal', loose: 'Kabaca' },
    rulesTitle: 'Hangi kopya kalacak',
    rulesHint: 'Yukarıdan aşağıya: kopyaları birbirinden ayıran ilk kural belirler.',
    rule: {
      complete: 'Eksik sayfası yok',
      noCopyName: 'Adında “kopya” geçmiyor',
      nameStyle: 'Tercih edilen ad stili',
      format: 'Tercih edilen biçim',
      resolution: 'Daha büyük sayfalar (%15 ve üzeri)',
      noExtras: 'Başta veya sonda fazladan sayfa yok',
      pages: 'Daha çok sayfa',
      shortestPath: 'Daha kısa yol',
      largerFile: 'Daha büyük dosya',
      newest: 'En yeni',
      oldest: 'En eski',
      hasComicInfo: 'İçinde ComicInfo var',
      sameBytes: 'Birebir aynı dosyaların ilki',
      preferred: 'Kitaplıktaki kopya',
    },
    nameStyle: 'Ad stili',
    nameStyles: {
      underscores: 'Alt çizgili (Asterix_01)',
      spaces: 'Boşluklu (Asterix 01)',
    },
    ruleUp: (name) => `Yukarı taşı: “${name}”`,
    ruleDown: (name) => `Aşağı taşı: “${name}”`,
    formatOrder: 'Biçimler, önce tercih edilen',
    formatUp: (name) => `${name} biçimini öne al`,
    start: 'Ara',
    again: 'Yeniden ara',
    pause: 'Duraklat',
    resume: 'Sürdür',
    cancel: 'İptal',
    close: 'Kapat',
    show: (count) => `${n(count)} grubu göster`,
    phase: {
      listing: 'Kitaplar listeleniyor…',
      hashing: 'Dosyalar karşılaştırılıyor…',
      fingerprinting: 'İlk sayfalar karşılaştırılıyor…',
      scanning: 'Olası eşleşmelerin tüm sayfaları karşılaştırılıyor…',
      grouping: 'Gruplanıyor…',
    },
    starting: 'Başlatılıyor…',
    progressLabel: 'İlerleme',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Duraklatıldı',
    none: 'Yinelenen kitap bulunamadı.',
    found: (g, b) => `${groups(g)} bulundu, içinde ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`${n(left.hashing)} kitabın içeriği aynı mı diye bakılmadı`] : []),
        ...(left.fingerprinting > 0 ? [`${books(left.fingerprinting)} açılmadı`] : []),
        ...(left.scanning === undefined ? ['başka taramalar aranmadı'] : []),
        ...(left.scanning ? [`${books(left.scanning)} sayfa sayfa karşılaştırılmadı`] : []),
      ];
      return `Arama iptal edildi – sonuç eksik${parts.length ? `: ${parts.join(', ')}` : ''}. Yeniden arama kaldığı yerden sürer.`;
    },
    duration: (time) => `Süre: ${time}`,
    times: (no, of, time, left) =>
      `Aşama ${n(no)} / ${n(of)} · Süre: ${time}${left === null ? '' : ` · bu aşamada kalan: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'bir dakikadan az';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `yaklaşık ${m} dk.`
        : m === 0
          ? `yaklaşık ${h} sa.`
          : `yaklaşık ${h} sa. ${m} dk.`;
    },
    truncatedNote: '200.000 kitaptan fazlası var – kalanlara bakılmadı.',
    notComparable: (count) =>
      `${books(count)} sayfalarına göre karşılaştırılamadı (tek renkli kapak sayfası).`,
    scanNotComparable: (count) =>
      `${books(count)} sayfa sayfa karşılaştırılamadı (5 sayfadan az, çok büyük veya bozuk).`,
    failedBooks: (count) => `${books(count)} okunamadı.`,
    cachePartly:
      'Arama, okuduklarının tümünü saklayamadı – sonraki arama bazı kitapları yeniden okur.',
    cacheNone: 'Arama, okuduklarını kaydedemedi – sonraki arama baştan başlar.',
    toolbarDone: (g) => `Yinelenenler: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Yinelenenler…'
        : `Yinelenenler: %${percent}${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Yinelenenler · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(from)} gruptan ${n(count)} kopya kaldırılacak (${bytes(size)})`,
    suggested: (count) => `${n(count)} kopya için karar sizin`,
    groupPlan: (remove, open) =>
      `1 kopya kalacak, ${n(remove)} kaldırılacak${open ? `, ${n(open)} için karar sizin` : ''}`,
    undecided: (count) => `${n(count)} kararsız`,
    groupsLabel: 'Gruplar',
    copiesLabel: (pos, count, kind) => `Grup ${n(pos)} / ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'karar verildi',
    groupUndecided: 'karar verilmedi',
    groupNothing: 'kaldırılacak bir şey yok',
    groupShown: 'yalnızca bilgi için',
    onlyShown: (count) => `${n(count)} yalnızca bilgi için`,
    kind: {
      identical: 'birebir aynı',
      scan: 'aynı cilt',
      similar: 'ilk sayfalar aynı',
      contained: 'biri diğerinin içinde',
      partial: 'kısmen aynı',
      name: 'aynı ad',
    },
    state: {
      keep: 'Kalacak',
      remove: 'Kaldırılacak',
      suggested: 'Kopya mı? – karar sizin',
      same: 'Aynı dosya (başka ad)',
      open: 'Karar verilmedi',
      shown: 'Kopya değil – yalnızca bilgi için',
    },
    reason: (rule) => `neden: ${rule.charAt(0).toLocaleLowerCase('tr')}${rule.slice(1)}`,
    reasonManual: 'siz seçtiniz',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `aslında ${container}`,
    pages,
    perPage: (size) => `sayfa başına ${bytes(size)}`,
    brokenPages: (count) => `${pages(count)} okunamıyor`,
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (medyan)`,
    cover: (share, name) =>
      `${name === null ? 'kalacak kopyayla' : `“${name}” ile`} ortak sayfalar: %${n(Math.round(share * 100))}`,
    containedIn: (name) => `“${name}” içinde yer alıyor`,
    contains: (name) => `“${name}” kitabını içeriyor`,
    samePages: 'tüm sayfalar aynı',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${AT[at]} ${pages(mine)} yalnızca burada`
        : mine === 0
          ? `${AT[at]} ${pages(theirs)} burada eksik`
          : mine === theirs
            ? `${AT[at]} ${pages(mine)} farklı`
            : `${AT[at]} burada ${pages(mine)}, orada ${n(theirs)}`,
    moreGaps: (count) => `ve ${n(count)} fark daha`,
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'karşılaştırma temeli' : `fark: 64 üzerinden ${d}`),
    links: (count) => `bu dosyanın ${n(count)} adı var`,
    keepThis: 'Bunu tut',
    mark: 'Kaldır',
    unmark: 'Kaldırma',
    read: 'Oku',
    applyRules: 'Kuralları uygula',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Temizle…' : `${n(from)} gruptan ${n(count)} kopyayı temizle (${bytes(size)})…`,
    more: 'Daha fazla…',
    less: 'Daha az',
    advanced: 'Gelişmiş: neyin aranacağı ve hangi kopyanın kalacağı',
    script: 'Betiği dışa aktar…',
    rules: 'Kurallar…',
    help: 'Enter bir kopyayı tutar, boşluk tuşu işaretler, Delete işaretli kopyaları temizler.',
    webNote:
      'Enter bir kopyayı tutar, boşluk tuşu işaretler. Bu sunucuda yinelenenler klasörü yok: bir betik dışa aktarıp kendiniz çalıştırın veya bir klasör belirtin (sunucu kılavuzu, “Cleaning up duplicates”).',
    empty: 'Yinelenen kitap kalmadı.',
    dedupeTitle: { trash: 'Yinelenenleri temizle', move: 'Yinelenenler klasörüne taşı' },
    wayLegend: 'Nereye',
    wayTrash: 'Çöp sepetine',
    wayMove: 'Yinelenenler klasörüne',
    wayFolder: (path) => `Klasör: ${path}`,
    wayNoFolder: 'Henüz klasör seçilmedi.',
    wayFolderHint:
      'Aynı sürücüde boş bir klasör. Kategorinin altındaki yol korunur, taramalar bu klasörü atlar ve klasörü siz boşaltırsınız.',
    chooseFolder: 'Klasör seç…',
    onlyCertain: (count) =>
      `${books(count)} dahil değil: sunucu yalnızca baytları veya tüm sayfaları aynı olan kopyaları taşır.`,
    dedupeCovers: (count) => `Yanlarındaki ${n(count)} kapak resmi birlikte taşınamadı.`,
    dedupeIntro: (count, g, size, way) =>
      `${n(g)} gruptan ${books(count)} ${TO[way]} taşınacak (${bytes(size)}); yanlarındaki kapak resimleri de birlikte gider. Her biri hemen öncesinde yeniden kontrol edilir – aramadan sonra değişen dosya yerinde kalır.`,
    dedupeKeep: 'kalacak',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) => `Karar verilmeyen ${groups(count)} olduğu gibi kalacak.`,
    dedupePartial: 'Arama iptal edildi: bakılmayan kitaplar arasında daha iyi bir kopya olabilir.',
    dedupeConfirm: (count, way) => `${n(count)} kopyayı ${TO[way]} taşı`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Hiçbir kitap ${TO[way]} taşınmadı.`
        : `${books(count)} ${TO[way]} taşındı (${bytes(size)}).`,
    dedupeCancelled: 'İptal edildi – kalanlar yerinde duruyor.',
    dedupeSkipped: (count) => `${books(count)} yerinde kaldı:`,
    scriptTitle: 'Temizlik betiğini dışa aktar',
    scriptIntro: (count, size) =>
      `${copies(count)} (${bytes(size)}) için, okuyup kitaplığın bulunduğu yerde kendiniz çalıştıracağınız bir kabuk betiği – Comic Commander onu asla çalıştırmaz. Betik her adımda dosyaları yeniden kontrol eder.`,
    scriptAction: 'Betiğin yapacağı işlem',
    scriptMove: 'Kopyaları bir klasöre taşı',
    scriptDelete: 'Kopyaları kalıcı olarak sil',
    scriptTarget: 'Kopyalar için klasör',
    scriptTargetHint:
      'Boş veya daha önce bunun için kullanılmış bir klasör; betiğin çalıştığı yerdeki yoluyla.',
    scriptReplace: 'Yolların başını değiştir',
    scriptReplaceHint:
      'Betiğin çalıştığı yerde kitaplığın yolu farklıysa – konteynerde /comics, ana makinede /mnt/user/Comics.',
    scriptFrom: 'Buradaki başlangıç',
    scriptTo: 'Oradaki başlangıç',
    scriptPreview: 'İlk adımlar',
    scriptPreviewing: 'Önizleme hazırlanıyor…',
    scriptMaking: 'Betik hazırlanıyor…',
    scriptUnmatched: (count) => `${n(count)} yol farklı başlıyor ve olduğu gibi kalıyor.`,
    scriptLeftOut: (count) =>
      `${copies(count)} dışarıda bırakıldı: denetim karakteri içeren adlar betikte yer alamaz.`,
    scriptSave: 'Kaydet…',
    scriptDownload: 'İndir',
    scriptStore: 'Sunucuya kaydet',
    scriptCopy: 'Kopyala',
    scriptSaved: (name) => `Kaydedildi: ${name}. Çalıştırmak için: sh <dosya>`,
    scriptStored: (path) =>
      `Kaydedildi: ${path} – bu, konteynerdeki yoldur; ana makinede /config için bağlanan klasöre bakın. Orada çalıştırmak için: sh <dosya>`,
    scriptCopied: 'Kopyalandı.',
    scriptNotCopied: 'Kopyalanamadı – lütfen dosyayı kullanın.',
  },
};

export default texts;
