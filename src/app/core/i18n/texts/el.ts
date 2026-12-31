import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('el');

const books = (count: number) => pick(count, { one: '# βιβλίο', other: '# βιβλία' });
const folders = (count: number) => pick(count, { one: '# φάκελος', other: '# φάκελοι' });
/** Accusative: „σε 3 φακέλους“. */
const foldersAcc = (count: number) => pick(count, { one: '# φάκελο', other: '# φακέλους' });
const pages = (count: number) => pick(count, { one: '# σελίδα', other: '# σελίδες' });
const groups = (count: number) => pick(count, { one: '# ομάδα', other: '# ομάδες' });
const copies = (count: number) => pick(count, { one: '# αντίτυπο', other: '# αντίτυπα' });
const minutesOf = (count: number) => pick(count, { one: '# λεπτό', other: '# λεπτά' });
const hoursOf = (count: number) => pick(count, { one: '# ώρα', other: '# ώρες' });

/** „μόλις τώρα“, „πριν από 3 λεπτά“, „πριν από 2 ώρες“, else date and time. */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'μόλις τώρα';
  if (s < 3600) return `πριν από ${minutesOf(Math.floor(s / 60))}`;
  if (s < 86400) return `πριν από ${hoursOf(Math.floor(s / 3600))}`;
  return `στις ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Εμφάνιση στο Finder',
  explorer: 'Εμφάνιση στην Εξερεύνηση αρχείων',
  other: 'Εμφάνιση στη διαχείριση αρχείων',
}[fileManager()];

const TO = { trash: 'στον Κάδο', move: 'στον φάκελο διπλοτύπων' };
const AT = { start: 'στην αρχή', middle: 'στη μέση', end: 'στο τέλος' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Κατηγορία ${i + 1}`]),
    ),
    'app.palette': 'Παλέτα εντολών…',
    'app.manageCategories': 'Διαχείριση κατηγοριών…',
    'app.importConfig': 'Εισαγωγή παλιάς διαμόρφωσης…',
    'app.generateThumbs': 'Δημιουργία μικρογραφιών…',
    'app.findDuplicates': 'Εύρεση διπλοτύπων…',
    'app.showDuplicates': 'Εμφάνιση διπλοτύπων',
    'app.importBooks': 'Εισαγωγή νέων κόμικς…',
    'app.groupBooks': 'Ομαδοποίηση σκόρπιων κόμικς…',
    'app.regroupBooks': 'Νέα ομαδοποίηση κόμικς…',
    'app.removeEmptyFolders': 'Κατάργηση κενών φακέλων…',
    'app.settings': 'Ρυθμίσεις…',
    'app.defaultApp': 'Ορισμός ως προεπιλογής για κόμικς…',
    'app.about': 'Πληροφορίες για το Comic Commander',
    'app.quit': 'Έξοδος',
    'app.rescan': 'Νέα σάρωση κατηγορίας',
    'app.focusMenu': 'Γραμμή μενού',
    'view.focusFilter': 'Φίλτρο',
    'view.mode.flat': 'Προβολή: όλα τα βιβλία',
    'view.mode.series': 'Προβολή: σειρές',
    'view.mode.folders': 'Προβολή: φάκελοι',
    'view.look.grid': 'Εμφάνιση: πλέγμα',
    'view.look.shelf': 'Εμφάνιση: ράφι',
    'view.look.toggle': 'Εναλλαγή πλέγματος / ραφιού',
    'view.sizeUp': 'Μεγαλύτερα εξώφυλλα',
    'view.sizeDown': 'Μικρότερα εξώφυλλα',
    'view.sort.path': 'Ταξινόμηση: φάκελος και όνομα',
    'view.sort.name': 'Ταξινόμηση: όνομα αρχείου',
    'view.sort.series': 'Ταξινόμηση: σειρά και αριθμός',
    'view.sort.date': 'Ταξινόμηση: πρώτα τα νεότερα',
    'view.sort.size': 'Ταξινόμηση: πρώτα τα μεγαλύτερα',
    'view.toTop': 'Στην κορυφή',
    'view.toBottom': 'Στο τέλος',
    'grid.left': 'Δρομέας αριστερά',
    'grid.right': 'Δρομέας δεξιά',
    'grid.up': 'Δρομέας επάνω',
    'grid.down': 'Δρομέας κάτω',
    'grid.pageUp': 'Μία σελίδα επάνω',
    'grid.pageDown': 'Μία σελίδα κάτω',
    'grid.home': 'Πρώτο βιβλίο',
    'grid.end': 'Τελευταίο βιβλίο',
    'grid.read': 'Ανάγνωση',
    'grid.menu': 'Ενέργειες για το βιβλίο…',
    'grid.escape': 'Απαλοιφή φίλτρου',
    'grid.levelUp': 'Ένα επίπεδο επάνω',
    'book.openExternal': 'Άνοιγμα με την προεπιλεγμένη εφαρμογή',
    'book.download': 'Λήψη',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Φιλτράρισμα κατά σειρά',
    'book.openFolder': 'Άνοιγμα φακέλου',
    'book.copyPath': 'Αντιγραφή διαδρομής',
    'reader.next': 'Επόμενη σελίδα',
    'reader.prev': 'Προηγούμενη σελίδα',
    'reader.right': 'Σελίδα προς τα δεξιά',
    'reader.left': 'Σελίδα προς τα αριστερά',
    'reader.first': 'Πρώτη σελίδα',
    'reader.last': 'Τελευταία σελίδα',
    'reader.rightEnd': 'Τέρμα δεξιά',
    'reader.leftEnd': 'Τέρμα αριστερά',
    'reader.toggleMode': 'Μία σελίδα / συνεχόμενα',
    'reader.zoom.width': 'Προσαρμογή στο πλάτος',
    'reader.zoom.height': 'Προσαρμογή στο ύψος',
    'reader.zoom.page': 'Ολόκληρη η σελίδα',
    'reader.zoom.full': 'Πλήρες μέγεθος',
    'reader.zoom.next': 'Επόμενη λειτουργία ζουμ',
    'reader.zoom.prev': 'Προηγούμενη λειτουργία ζουμ',
    'reader.zoomIn': 'Μεγέθυνση',
    'reader.zoomOut': 'Σμίκρυνση',
    'reader.toggleZoomSlider': 'Εμφάνιση ρυθμιστικού ζουμ',
    'reader.rotateLeft': 'Περιστροφή αριστερά',
    'reader.rotateRight': 'Περιστροφή δεξιά',
    'reader.toggleToolbar': 'Η γραμμή εργαλείων πάντα ορατή',
    'reader.toggleRtl': 'Από δεξιά προς τα αριστερά (manga)',
    'reader.fullscreen': 'Πλήρης οθόνη',
    'reader.nextBook': 'Επόμενο βιβλίο',
    'reader.prevBook': 'Προηγούμενο βιβλίο',
    'reader.close': 'Επιστροφή στα εξώφυλλα',
  },
  errors: {
    not_found: 'Ο φάκελος δεν υπάρχει.',
    permission_denied: 'Δεν επιτρέπεται η πρόσβαση.',
    not_a_directory: 'Αυτό δεν είναι φάκελος.',
    invalid_path: 'Εισαγάγετε μια απόλυτη διαδρομή (ή μια διαδρομή που αρχίζει με ~).',
    no_home_directory: 'Δεν ήταν δυνατός ο εντοπισμός του προσωπικού σας φακέλου.',
    io: 'Δεν ήταν δυνατή η ανάγνωση του φακέλου.',
    invalid_categories: 'Δεν ήταν δυνατή η αποθήκευση των κατηγοριών – ελέγξτε τις καταχωρίσεις.',
    invalid_legacy_config: 'Αυτό το αρχείο δεν είναι διαμόρφωση του παλιού Comic Commander.',
    unknown_category: 'Αυτή η κατηγορία δεν υπάρχει πια.',
    archive_error: 'Το βιβλίο είναι κατεστραμμένο ή έχει μορφή που δεν μπορεί να διαβαστεί.',
    archive_too_large: 'Το βιβλίο είναι πολύ μεγάλο για να διαβαστεί με ασφάλεια.',
    archive_encrypted: 'Το βιβλίο είναι κρυπτογραφημένο.',
    unsupported_format: 'Αυτή η μορφή βιβλίου δεν υποστηρίζεται ακόμη.',
    unsupported_image: 'Δεν είναι δυνατή η ανάγνωση της εικόνας.',
    no_image: 'Το βιβλίο δεν περιέχει καμία εικόνα.',
    timeout: 'Η ανάγνωση του βιβλίου διήρκεσε πάρα πολύ.',
    busy: 'Αυτή τη στιγμή εκτελούνται πάρα πολλές εργασίες – δοκιμάστε ξανά.',
    unknown_book: 'Το βιβλίο δεν υπάρχει πια στη λίστα – σαρώστε ξανά την κατηγορία.',
    program_not_found: 'Δεν ήταν δυνατό το άνοιγμα της διαχείρισης αρχείων.',
    job_running: 'Αυτή η εργασία εκτελείται ήδη.',
    invalid_menu: 'Δεν ήταν δυνατή η δημιουργία του μενού.',
    outside_library: 'Ο φάκελος πρέπει να βρίσκεται μέσα στη βιβλιοθήκη του διακομιστή.',
    invalid_settings: 'Αυτό το αρχείο δεν περιέχει ρυθμίσεις που εξήχθησαν από το Comic Commander.',
    duplicate_changed:
      'Το αρχείο άλλαξε μετά την αναζήτηση ή τελικά δεν είναι ακριβές αντίγραφο – έμεινε στη θέση του.',
    trash_failed: 'Δεν ήταν δυνατή η μετακίνηση του αρχείου στον Κάδο.',
    already_exists: 'Στον φάκελο διπλοτύπων υπάρχει ήδη αρχείο με αυτό το όνομα.',
    other_drive:
      'Ο φάκελος διπλοτύπων βρίσκεται σε άλλον δίσκο – τα αρχεία μόνο μετακινούνται, δεν αντιγράφονται ποτέ.',
    read_only: 'Η βιβλιοθήκη είναι μόνο για ανάγνωση: δεν μπορεί να μετακινηθεί τίποτα.',
    move_failed: 'Δεν ήταν δυνατή η μετακίνηση του αρχείου.',
    invalid_move_dir:
      'Αυτός ο φάκελος δεν μπορεί να δεχτεί διπλότυπα. Επιλέξτε έναν κενό φάκελο (ή αυτόν που χρησιμοποιούσατε) που δεν είναι κατηγορία και δεν περιέχει κατηγορίες.',
    invalid_import_dir:
      'Ο φάκελος εισαγωγής του διακομιστή δεν μπορεί να χρησιμοποιηθεί: πρέπει να υπάρχει, να είναι εγγράψιμος και να μην περιέχει κατηγορίες.',
    plan_expired: 'Αυτό το πλάνο δεν ισχύει πια – κάντε νέο έλεγχο.',
    old_set_aside:
      'Το παλιό βιβλίο βρίσκεται στον φάκελο διπλοτύπων: το νέο δεν μπόρεσε να πάρει τη θέση του και το παλιό δεν μπόρεσε να επιστρέψει.',
    moved_partly:
      'Μετακινήθηκε μόνο ένα μέρος του φακέλου: το υπόλοιπο είναι ακόμη στην παλιά θέση. Δείτε και τις δύο θέσεις.',
    exports_full:
      'Ο φάκελος για σενάρια στον διακομιστή είναι γεμάτος – αφαιρέστε από εκεί τα παλιά.',
    export_too_large: 'Το σενάριο θα ήταν πολύ μεγάλο. Εκκαθαρίστε πρώτα ένα μέρος των αντιτύπων.',
    invalid_export: 'Εισαγάγετε απόλυτες διαδρομές, π.χ. /mnt/user/Comics.',
    backend_unavailable: 'Η υπηρεσία παρασκηνίου δεν ανταποκρίνεται.',
    unknown: 'Κάτι πήγε στραβά.',
  },
  settings: {
    title: 'Ρυθμίσεις',
    search: 'Αναζήτηση στις ρυθμίσεις',
    searchPlaceholder: 'Αναζήτηση…',
    sectionsLabel: 'Ενότητες',
    sections: {
      general: 'Γενικά',
      grid: 'Εξώφυλλα',
      reader: 'Ανάγνωση',
      thumbs: 'Μικρογραφίες',
      storage: 'Κρυφή μνήμη',
      file: 'Εξαγωγή και εισαγωγή',
    },
    results: (count) => pick(count, { one: 'Βρέθηκε # ρύθμιση', other: 'Βρέθηκαν # ρυθμίσεις' }),
    noResults: 'Δεν βρέθηκε καμία ρύθμιση.',
    labels: {
      'general.language': 'Γλώσσα',
      'appearance.theme': 'Συνδυασμός χρωμάτων',
      'grid.titles': 'Εμφάνιση του ονόματος αρχείου κάτω από κάθε εξώφυλλο',
      'grid.look': 'Εμφάνιση νέας κατηγορίας',
      'grid.size': 'Μέγεθος εξωφύλλων νέας κατηγορίας',
      'reader.mode': 'Σελίδες',
      'reader.zoom': 'Ζουμ',
      'reader.rtl': 'Ανάγνωση από δεξιά προς τα αριστερά (manga)',
      'reader.preload': 'Σελίδες που φορτώνονται εκ των προτέρων',
      'reader.zoomSlider': 'Εμφάνιση ρυθμιστικού ζουμ',
      'reader.toolbarPinned': 'Η γραμμή εργαλείων πάντα ορατή',
      'thumbs.auto': 'Δημιουργία των εξωφύλλων που λείπουν μετά από κάθε σάρωση',
      'thumbs.threads': 'Νήματα για τη δημιουργία μικρογραφιών',
      'covers.readSidecars': 'Χρήση των μικρογραφιών δίπλα στα βιβλία',
      'covers.writeSidecars': 'Αποθήκευση νέων εξωφύλλων δίπλα στα βιβλία',
      'covers.cacheLimitMb': 'Κρυφή μνήμη εξωφύλλων, το πολύ (MB)',
      'reader.cacheLimitMb': 'Αποσυμπιεσμένες σελίδες, το πολύ (MB)',
    },
    hints: {
      'general.language': 'Αλλάζει αμέσως, χωρίς επανεκκίνηση.',
      'appearance.theme':
        'Το Σκούρο είναι ο συνδυασμός του παλιού Comic Commander· το Χαρτί και το Μελάνι είναι φτιαγμένα για κόμικς.',
      'grid.titles': '',
      'grid.look': 'Μια κατηγορία που έχετε ήδη ανοίξει διατηρεί τη δική της εμφάνιση.',
      'grid.size': 'Μια κατηγορία που έχετε ήδη ανοίξει διατηρεί το δικό της μέγεθος.',
      'reader.mode': 'Μία σελίδα τη φορά ή όλες οι σελίδες η μία κάτω από την άλλη.',
      'reader.zoom':
        'Πώς προσαρμόζεται η σελίδα κατά την ανάγνωση. Ό,τι επιλέξετε εκεί απομνημονεύεται.',
      'reader.rtl':
        'Όσα βιβλία το δηλώνουν στο ComicInfo διαβάζονται ούτως ή άλλως από δεξιά προς τα αριστερά.',
      'reader.preload':
        'Με περισσότερες σελίδες το ξεφύλλισμα είναι ταχύτερο, αλλά χρησιμοποιείται περισσότερη μνήμη.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Εκτελείται αθόρυβα στο παρασκήνιο· αν το απενεργοποιήσετε, εξοικονομείται μπαταρία και δεν ξυπνά ένα NAS σε αναστολή.',
      'thumbs.threads':
        'Το 0 επιλέγει έναν αριθμό κατάλληλο για αυτόν τον υπολογιστή (έως 4). Μεγαλύτερος αριθμός δημιουργεί τόσα εξώφυλλα ταυτόχρονα, αλλά χρειάζεται περισσότερη μνήμη και μπορεί να είναι πιο αργός σε έναν μόνο σκληρό δίσκο.',
      'covers.readSidecars':
        'Αρχεία όπως «Τόμος.jpg» ή «Τόμος_xl.jpg» που άφησε εκεί το παλιό Comic Commander.',
      'covers.writeSidecars':
        'Κανονικά ανενεργό: το Comic Commander δεν γράφει τίποτα στους φακέλους σας με κόμικς. Όταν είναι ενεργό, κάθε νέο εξώφυλλο αποθηκεύεται και δίπλα στο βιβλίο του («Τόμος.cbz.jpg») – τα υπάρχοντα αρχεία δεν αντικαθίστανται ποτέ.',
      'covers.cacheLimitMb':
        'Όταν γεμίσει η κρυφή μνήμη, διαγράφονται πρώτα τα παλαιότερα εξώφυλλα.',
      'reader.cacheLimitMb':
        'Οι σελίδες των βιβλίων 7z και συμπαγούς RAR αποσυμπιέζονται μία φορά για την ανάγνωση.',
    },
    options: {
      'general.language': { system: 'Όπως το σύστημα' },
      'appearance.theme': {
        dark: 'Σκούρο',
        light: 'Ανοιχτό',
        system: 'Όπως το σύστημα',
        paper: 'Χαρτί',
        ink: 'Μελάνι',
      },
      'grid.look': { grid: 'Πλέγμα', shelf: 'Ράφι' },
      'grid.size': {
        category: 'Το προεπιλεγμένο της κατηγορίας',
        smallest: 'Το μικρότερο',
        largest: 'Το μεγαλύτερο',
      },
      'reader.mode': { single: 'Μία σελίδα', continuous: 'Συνεχόμενα' },
      'reader.zoom': {
        width: 'Προσαρμογή στο πλάτος',
        height: 'Προσαρμογή στο ύψος',
        page: 'Ολόκληρη η σελίδα',
        full: 'Πλήρες μέγεθος',
        custom: 'Προσαρμοσμένο ζουμ',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'άλλαξε',
    resetSection: 'Επαναφορά αυτής της ενότητας',
    resetAll: 'Επαναφορά όλων των ρυθμίσεων',
    resetAllQuestion: 'Επαναφορά όλων των ρυθμίσεων στις προεπιλογές;',
    reset: 'Επαναφορά',
    cancel: 'Ακύρωση',
    close: 'Κλείσιμο',
    usageTitle: 'Σε χρήση',
    usageLoading: 'Υπολογισμός…',
    coverUsage: (files, size) =>
      `Εξώφυλλα: ${pick(files, { one: '# αρχείο', other: '# αρχεία' })}, ${bytes(size)}`,
    pageUsage: (count, size) => `Αποσυμπιεσμένες σελίδες: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Εκκαθάριση εξωφύλλων',
    clearPages: 'Εκκαθάριση αποσυμπιεσμένων σελίδων',
    cleared: 'Η κρυφή μνήμη εκκαθαρίστηκε.',
    clearFailed: 'Δεν ήταν δυνατή η εκκαθάριση της κρυφής μνήμης.',
    clearWhileJob: 'Όχι τώρα – δημιουργούνται μικρογραφίες.',
    defaultAppTitle: 'Προεπιλεγμένη εφαρμογή για κόμικς',
    defaultAppIntroDirect:
      'Ανοίξτε τα αρχεία κόμικς (.cbz, .cbr, .cb7, .cbt) με διπλό κλικ κατευθείαν στο Comic Commander.',
    defaultAppIntroWindows:
      'Καταχωρίστε το Comic Commander για αρχεία κόμικς (.cbz, .cbr, .cb7, .cbt). Αν τα Windows έχουν ήδη αντιστοιχίσει μια μορφή σε άλλη εφαρμογή, θα ανοίξουν οι Ρυθμίσεις των Windows για να το επιβεβαιώσετε.',
    defaultAppUnavailable:
      'Ο ορισμός προεπιλεγμένης εφαρμογής είναι δυνατός μόνο στην εγκατεστημένη εφαρμογή (όχι σε τοπική έκδοση ανάπτυξης).',
    defaultAppFormatsLabel: 'Μορφές κόμικς',
    defaultAppLoading: 'Έλεγχος της τρέχουσας προεπιλεγμένης εφαρμογής…',
    defaultAppLoadFailed: 'Δεν ήταν δυνατός ο έλεγχος της τρέχουσας προεπιλεγμένης εφαρμογής.',
    defaultAppIsDefault: 'Προεπιλεγμένη εφαρμογή',
    defaultAppOther: (app) => `Τώρα: ${app}`,
    defaultAppNotDefault: 'Δεν έχει οριστεί',
    defaultAppUnknown: 'Άγνωστο',
    defaultAppAllSet:
      'Το Comic Commander είναι η προεπιλεγμένη εφαρμογή για όλες τις μορφές κόμικς.',
    defaultAppApplyAll: 'Ορισμός για όλες τις μορφές κόμικς',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Ορισμός για # επιλεγμένη μορφή',
        other: 'Ορισμός για # επιλεγμένες μορφές',
      }),
    defaultAppOpenSettings: 'Ορισμός στις Ρυθμίσεις των Windows…',
    defaultAppSelectAll: 'Επιλογή όλων',
    defaultAppRefresh: 'Νέος έλεγχος',
    defaultAppApplied:
      'Το Comic Commander είναι πλέον η προεπιλεγμένη εφαρμογή για τις επιλεγμένες μορφές κόμικς.',
    defaultAppOpenedSettings:
      'Καταχωρίστηκε. Επιβεβαιώστε τις μορφές κόμικς στις Ρυθμίσεις των Windows – η κατάσταση ενημερώνεται μόλις επιστρέψετε.',
    defaultAppCancelled: 'Ακυρώθηκε – η προεπιλεγμένη εφαρμογή δεν άλλαξε.',
    defaultAppPartial: (failed) => `Ορισμένες μορφές δεν ήταν δυνατό να αλλάξουν (${failed}).`,
    defaultAppFailed: (reason) =>
      `Δεν ήταν δυνατός ο ορισμός της προεπιλεγμένης εφαρμογής: ${reason}`,
    fileIntro:
      'Όλες οι ρυθμίσεις σε ένα αρχείο – για να τις φυλάξετε ή να τις μεταφέρετε σε άλλον υπολογιστή. Οι κατηγορίες και τα σημεία όπου σταματήσατε την ανάγνωση δεν περιλαμβάνονται.',
    fileIntroWeb:
      'Όλες οι ρυθμίσεις σε ένα αρχείο. Στο πρόγραμμα περιήγησης, η γλώσσα, τα χρώματα και η ανάγνωση αφορούν αυτή τη συσκευή· τα όρια της κρυφής μνήμης αφορούν τον διακομιστή.',
    export: 'Εξαγωγή…',
    import: 'Εισαγωγή…',
    exported: (name) => `Αποθηκεύτηκε ως ${name}.`,
    imported: (count) =>
      pick(count, { one: 'Εισήχθη # ρύθμιση.', other: 'Εισήχθησαν # ρυθμίσεις.' }),
    importReplaces: 'Η εισαγωγή αντικαθιστά τις τρέχουσες ρυθμίσεις.',
    chooseFile: 'Αρχείο ρυθμίσεων',
    warning: {
      broken: (file) =>
        `Το αρχείο ρυθμίσεων ήταν κατεστραμμένο και μπήκε στην άκρη${file ? ` (${file})` : ''}. Ισχύουν οι προεπιλογές.`,
      unreadable: 'Δεν ήταν δυνατή η ανάγνωση των ρυθμίσεων. Οι αλλαγές δεν αποθηκεύονται.',
      newer_version: 'Οι ρυθμίσεις γράφτηκαν από νεότερη έκδοση. Οι αλλαγές δεν αποθηκεύονται.',
      invalid_value: (key) => `Μια μη έγκυρη τιμή απορρίφθηκε (${key}).`,
      unknown_dropped: 'Μια άγνωστη ρύθμιση απορρίφθηκε.',
      not_imported:
        'Η «Αποθήκευση νέων εξωφύλλων δίπλα στα βιβλία» δεν εισάγεται ποτέ από αρχείο – αν τη θέλετε, ενεργοποιήστε την εδώ.',
      other: 'Υπήρξε πρόβλημα με τις ρυθμίσεις.',
    },
    saveFailed: (reason) => `Δεν ήταν δυνατή η αποθήκευση των ρυθμίσεων: ${reason}`,
    dismiss: 'ΟΚ',
  },
  category: {
    menuLabel: 'Κατηγορία',
    noCategory: 'Καμία κατηγορία',
    manage: 'Διαχείριση κατηγοριών…',
    importOld: 'Εισαγωγή παλιάς διαμόρφωσης…',
    rescan: 'Νέα σάρωση',
    cancel: 'Ακύρωση',
    listLabel: 'Κόμικς',
    books,
    updated: (ms, now) => `ενημερώθηκε ${ago(ms, now)}`,
    refreshing: 'ενημέρωση…',
    stopInfo: 'Διακοπή ανάγνωσης του ComicInfo (συνεχίζεται στην επόμενη σάρωση)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Διαβάζονται από τα βιβλία η σειρά, ο αριθμός και οι δημιουργοί (ComicInfo.xml) – ' +
      (left === null
        ? 'ο χρόνος που απομένει δεν είναι ακόμη γνωστός'
        : `χρόνος που απομένει: ${left}`),
    scanning: (count, dirs) => `Σάρωση… ${books(count)} σε ${foldersAcc(dirs)}`,
    cancelled: (count) => `Η σάρωση ακυρώθηκε – ως τώρα: ${books(count)}`,
    unreachable: (ms) =>
      `Ο φάκελος δεν είναι προσβάσιμος – εμφανίζεται η κατάσταση από ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: 'Παραλείφθηκε # συνδεδεμένος φάκελος',
        other: 'Παραλείφθηκαν # συνδεδεμένοι φάκελοι',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# φάκελος δεν διαβάζεται',
        other: '# φάκελοι δεν διαβάζονται',
      }),
    truncated: 'Πάρα πολλά βιβλία – η λίστα σταματά στα 500.000.',
    noBooks: (exts) => `Δεν υπάρχουν βιβλία τύπου ${exts.join(' ')} σε αυτόν τον φάκελο.`,
    firstStartTitle: 'Δεν υπάρχει ακόμη κατηγορία',
    firstStartText:
      'Μια κατηγορία είναι ένας φάκελος με κόμικς· σαρώνεται μαζί με όλους τους υποφακέλους. Μπορείτε να προσθέσετε πολλές.',
    createCategory: 'Δημιουργία κατηγορίας…',
    useComics: (dir) => `Χρήση του ${dir}`,
    editCategory: 'Επεξεργασία κατηγορίας…',
    configBroken: 'Το αρχείο κατηγοριών ήταν κατεστραμμένο και μπήκε στην άκρη.',
    serverRestarted:
      'Ο διακομιστής επανεκκινήθηκε – τα εξώφυλλα και οι σελίδες που βλέπετε εδώ δεν ισχύουν πια.',
    reload: 'Επαναφόρτωση',
    settingsProblem: 'Υπάρχει πρόβλημα με τις ρυθμίσεις.',
    openSettings: 'Άνοιγμα ρυθμίσεων…',
  },
  grid: {
    gridLabel: 'Κόμικς',
    filter: 'Φίλτρο',
    filterPlaceholder: 'Φίλτρο  (+πρέπει  -όχι  "στη σειρά")',
    filterHint:
      'Λέξεις: τουλάχιστον μία από αυτές. Η +λέξη πρέπει να υπάρχει, η -λέξη όχι. "λέξεις στη σειρά" (ή \'…\'): ακριβώς η μία μετά την άλλη.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Απαλοιφή φίλτρου',
    thumbSize: 'Μέγεθος εξωφύλλων',
    sort: 'Ταξινόμηση',
    sortModes: {
      path: 'Φάκελος και όνομα',
      name: 'Όνομα αρχείου',
      series: 'Σειρά και αριθμός',
      date: 'Πρώτα τα νεότερα',
      size: 'Πρώτα τα μεγαλύτερα',
    },
    views: { flat: 'Όλα τα βιβλία', series: 'Σειρές', folders: 'Φάκελοι' },
    viewLabel: 'Προβολή',
    looks: { grid: 'Πλέγμα', shelf: 'Ράφι' },
    lookLabel: 'Εμφάνιση',
    topOf: { flat: '', series: 'Όλες οι σειρές', folders: 'Όλοι οι φάκελοι' },
    levelNav: 'Επίπεδο',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series' ? pick(total, { one: '# τόμος', other: '# τόμοι' }) : books(total);
      const ofAll =
        kind === 'series' ? pick(total, { one: '# τόμο', other: '# τόμους' }) : books(total);
      return `${kind === 'series' ? 'Σειρά' : 'Φάκελος'} ${name}, ${
        count === total ? all : `${n(count)} από ${ofAll}`
      }${read ? `, έχουν διαβαστεί: ${n(read)}` : ''}`;
    },
    groupMenu: (name) => `Ενέργειες για: ${name}`,
    openGroup: 'Άνοιγμα',
    readGroup: 'Ανάγνωση του πρώτου αδιάβαστου',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'όνομα', folder: 'φάκελος' },
    toTop: 'Στην κορυφή',
    toBottom: 'Στο τέλος',
    noMatch: 'Κανένα βιβλίο δεν ταιριάζει με το φίλτρο.',
    focused: (name, pos, count) => `${name}, ${n(pos)} από ${n(count)}`,
    bookMenu: (name) => `Ενέργειες για: ${name}`,
    read: 'Ανάγνωση',
    openExternal: 'Άνοιγμα με την προεπιλεγμένη εφαρμογή',
    download: 'Λήψη',
    reveal: REVEAL,
    filterSeries: 'Φιλτράρισμα κατά σειρά',
    openFolder: 'Άνοιγμα φακέλου',
    copyPath: 'Αντιγραφή διαδρομής',
    copied: 'Η διαδρομή αντιγράφηκε.',
    notCopied:
      'Δεν ήταν δυνατή η αντιγραφή της διαδρομής – το πρόγραμμα περιήγησης το επιτρέπει μόνο μέσω HTTPS.',
  },
  reader: {
    back: 'Επιστροφή στα εξώφυλλα',
    backKey: 'Esc',
    page: (page, count) => `Σελίδα ${page} από ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Μετάβαση στη σελίδα',
    loading: 'Άνοιγμα του βιβλίου…',
    unpacking: 'Αποσυμπίεση…',
    modeSingle: 'Μία σελίδα (S)',
    modeContinuous: 'Συνεχόμενα (S)',
    zoom: 'Ζουμ',
    zoomMode: 'Λειτουργία ζουμ',
    fitWidth: 'Προσαρμογή στο πλάτος',
    fitHeight: 'Προσαρμογή στο ύψος',
    fitPage: 'Ολόκληρη η σελίδα',
    fullSize: 'Πλήρες μέγεθος',
    fullSizeIcon: '1:1',
    custom: 'Προσαρμοσμένο ζουμ',
    zoomSlider: 'Εμφάνιση ρυθμιστικού ζουμ',
    percent: (p) => `${p}%`,
    rotateLeft: 'Περιστροφή αριστερά',
    rotateRight: 'Περιστροφή δεξιά',
    toolbarPinned: 'Η γραμμή εργαλείων πάντα ορατή',
    zoomIs: (label) => `Ζουμ: ${label}`,
    rotated: (deg) => `Περιστροφή κατά ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'Από δεξιά προς τα αριστερά (M)',
    mangaFromInfo: 'Από δεξιά προς τα αριστερά – έτσι ορίζεται στο βιβλίο (ComicInfo) (M)',
    fullscreen: 'Πλήρης οθόνη (F11)',
    nextBook: 'Επόμενο βιβλίο (])',
    prevBook: 'Προηγούμενο βιβλίο ([)',
    pageFailed: 'Αυτή η σελίδα δεν μπορεί να εμφανιστεί.',
    retry: 'Νέα προσπάθεια',
    bookFailed: 'Αυτό το βιβλίο δεν μπορεί να διαβαστεί.',
    openExternal: 'Άνοιγμα με την προεπιλεγμένη εφαρμογή',
    download: 'Λήψη',
    readerLabel: (name) => `Ανάγνωση: ${name}`,
    firstOfList: 'Αυτό είναι το πρώτο βιβλίο της λίστας.',
    lastOfList: 'Αυτό είναι το τελευταίο βιβλίο της λίστας.',
  },
  menus: {
    menuBar: 'Μενού',
    file: 'Αρχείο',
    view: 'Προβολή',
    category: 'Κατηγορία',
    read: 'Ανάγνωση',
    help: 'Βοήθεια',
    order: 'Ταξινόμηση',
    zoom: 'Ζουμ',
    paletteTitle: 'Παλέτα εντολών',
    palettePlaceholder: 'Πληκτρολογήστε μια εντολή…',
    paletteEmpty: 'Δεν βρέθηκε καμία εντολή.',
    aboutTitle: 'Πληροφορίες για το Comic Commander',
    aboutText:
      'Περιήγηση σε κόμικς CBZ, CBR, CB7, CBT και PDF – εξώφυλλα σε πλέγμα και ενσωματωμένη ανάγνωση.',
    version: 'Έκδοση',
    platform: 'Πλατφόρμα',
    license: 'Άδεια χρήσης',
    licenseText: 'MIT',
    components: 'Στοιχεία',
    componentsText:
      'Στοιχεία ανοικτού κώδικα και οι άδειές τους: THIRD-PARTY-NOTICES.txt (συνοδεύει την εφαρμογή)',
    source: 'Πηγαίος κώδικας',
    close: 'Κλείσιμο',
  },
  categories: {
    manageTitle: 'Διαχείριση κατηγοριών',
    listLabel: 'Κατηγορίες',
    untitled: '(νέα κατηγορία)',
    add: 'Προσθήκη',
    remove: 'Κατάργηση',
    moveUp: 'Μετακίνηση επάνω',
    moveDown: 'Μετακίνηση κάτω',
    importOld: 'Εισαγωγή παλιάς διαμόρφωσης…',
    title: 'Τίτλος',
    titlePlaceholder: 'Αν μείνει κενό, το όνομα του φακέλου',
    folder: 'Φάκελος',
    folderPlaceholder: '/διαδρομή/προς/κόμικς ή ~/Comics',
    folderPlaceholderWeb: 'Ένας φάκελος στον διακομιστή, π.χ. /comics',
    choose: 'Επιλογή…',
    extensions: 'Τύποι αρχείων',
    icon: 'Εικονίδιο',
    sizes: 'Μεγέθη μικρογραφιών',
    width: 'Πλάτος',
    height: 'Ύψος',
    suffix: 'Κατάληξη αρχείου',
    suffixHint:
      'Κατάληξη παλιών αρχείων μικρογραφιών δίπλα στα βιβλία, π.χ. «_xl» για «Τόμος_xl.jpg».',
    defaultSize: 'Προεπιλογή',
    addSize: 'Προσθήκη μεγέθους',
    removeSize: 'Κατάργηση μεγέθους',
    initialFilter: 'Αρχικό φίλτρο',
    initialFilterHint: 'Ισχύει όταν η κατηγορία ανοίγει για πρώτη φορά.',
    empty:
      'Δεν υπάρχει ακόμη κατηγορία. Προσθέστε μία ή εισαγάγετε τη διαμόρφωση του παλιού Comic Commander.',
    save: 'Αποθήκευση',
    cancel: 'Ακύρωση',
    discardQuestion: 'Απόρριψη των αλλαγών;',
    discard: 'Απόρριψη',
    keepEditing: 'Συνέχεια επεξεργασίας',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Επιλέξτε έναν φάκελο.';
        case 'no_extension':
          return 'Επιλέξτε τουλάχιστον έναν τύπο αρχείου.';
        case 'no_size':
          return 'Χρειάζεται τουλάχιστον ένα μέγεθος μικρογραφιών.';
        case 'too_many_sizes':
          return 'Το πολύ πέντε μεγέθη μικρογραφιών.';
        case 'size_out_of_range':
          return 'Τα μεγέθη πρέπει να είναι ακέραιοι αριθμοί από 32 έως 2000 px.';
        case 'bad_suffix':
          return 'Η κατάληξη δεν επιτρέπεται να περιέχει / \\ : και έχει το πολύ 20 χαρακτήρες.';
      }
    },
    importTitle: 'Εισαγωγή παλιάς διαμόρφωσης',
    importIntro: (file) => `Κατηγορίες που βρέθηκαν στο ${file}:`,
    importNone: 'Το αρχείο δεν περιέχει καμία κατηγορία που να μπορεί να χρησιμοποιηθεί.',
    importColTitle: 'Τίτλος',
    importColFolder: 'Φάκελος',
    importColTypes: 'Τύποι αρχείων',
    importColSizes: 'Μεγέθη',
    importColNotes: 'Σημειώσεις',
    importSkipped: 'Δεν εισήχθησαν:',
    importAdd: 'Προσθήκη επιλεγμένων',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Ο φάκελος δεν βρέθηκε (εισάγεται παρ’ όλα αυτά).';
        case 'unsupported_extension':
          return `Ο τύπος αρχείου ${note.detail ?? ''} δεν υποστηρίζεται.`;
        case 'duplicate':
          return 'Υπάρχει ήδη.';
        case 'invalid_dims':
          return `Το μέγεθος ${note.detail ?? ''} είναι εκτός των ορίων 32–2000 px.`;
        case 'invalid_dir':
          return 'Η διαδρομή του φακέλου δεν είναι απόλυτη.';
        case 'no_extension':
          return 'Δεν υπάρχει υποστηριζόμενος τύπος αρχείου.';
        case 'too_many':
          return 'Συμπληρώθηκε το όριο των 50 κατηγοριών.';
      }
    },
  },
  folders: {
    label: 'Φάκελοι στον διακομιστή',
    roots: 'Βιβλιοθήκη',
    listLabel: (path) => `Φάκελοι στη διαδρομή ${path}`,
    up: 'Ένας φάκελος επάνω',
    open: 'Άνοιγμα',
    use: 'Χρήση αυτού του φακέλου',
    close: 'Κλείσιμο',
    loading: 'Φόρτωση…',
    empty: 'Δεν υπάρχουν φάκελοι εδώ.',
    truncated: 'Εμφανίζονται μόνο οι πρώτοι 2.000 φάκελοι.',
  },
  jobs: {
    thumbsTitle: 'Δημιουργία μικρογραφιών',
    thumbsIntro:
      'Δημιουργεί τα εξώφυλλα που λείπουν σε όλα τα μεγέθη, ώστε η κύλιση στο πλέγμα να μην έχει αναμονή. Η εφαρμογή παραμένει διαθέσιμη και μπορείτε να κλείσετε αυτό το παράθυρο.',
    scope: 'Κατηγορίες',
    allCategories: 'Όλες οι κατηγορίες',
    start: 'Έναρξη',
    pause: 'Παύση',
    resume: 'Συνέχεια',
    cancel: 'Ακύρωση',
    close: 'Κλείσιμο',
    again: 'Νέα εκτέλεση',
    counting: (found, existing) =>
      `Καταμέτρηση… λείπουν: ${n(found)}, υπάρχουν ήδη: ${n(existing)}`,
    progressLabel: 'Πρόοδος',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Έτοιμα',
    skipped: 'Χωρίς εικόνα',
    errors: 'Σφάλματα',
    elapsed: 'Πέρασαν',
    remaining: 'Απομένουν',
    current: 'Τώρα',
    paused: 'Σε παύση',
    doneMessage: (generated) =>
      pick(generated, {
        one: 'Δημιουργήθηκε # μικρογραφία.',
        other: 'Δημιουργήθηκαν # μικρογραφίες.',
      }),
    cancelledMessage: (generated) => `Ακυρώθηκε – δημιουργήθηκαν ως τώρα: ${n(generated)}.`,
    nothingToDo: 'Όλα τα εξώφυλλα υπάρχουν ήδη.',
    errorListTitle: (count) => `Βιβλία με σφάλματα (${n(count)})`,
    toolbar: (percent) => `Μικρογραφίες ${percent}%`,
    toolbarCounting: 'Μικρογραφίες: καταμέτρηση…',
    menuItem: 'Δημιουργία μικρογραφιών…',
  },
  filing: {
    title: {
      imports: 'Εισαγωγή νέων κόμικς',
      loose: 'Ομαδοποίηση σκόρπιων κόμικς',
      empty: 'Κατάργηση κενών φακέλων',
      regroup: 'Νέα ομαδοποίηση κόμικς',
    },
    intro: {
      imports: 'Εξετάζει τα βιβλία στον φάκελο εισαγωγής και προτείνει μια θέση για το καθένα.',
      loose:
        'Αναζητά βιβλία που βρίσκονται έξω από τους φακέλους της βιβλιοθήκης, ή κάθε τόμο σε δικό του φάκελο («Godzilla 01», «Godzilla 02»), και προτείνει έναν φάκελο.',
      empty: 'Αναζητά φακέλους χωρίς κανένα αρχείο.',
      regroup:
        'Οργανώνει τους φακέλους των σειρών με άλλη διάταξη. Μετακινούνται ολόκληροι φάκελοι, με όλα όσα περιέχουν· τα ονόματά τους δεν αλλάζουν.',
    },
    nothingChanges: 'Τίποτα δεν αλλάζει πριν το εγκρίνετε.',
    importFolder: (dir) => `Φάκελος εισαγωγής: ${dir}`,
    look: 'Έλεγχος',
    lookAgain: 'Νέος έλεγχος',
    lookCancelled: 'Ακυρώθηκε – δεν άλλαξε τίποτα.',
    keptPlan:
      'Αυτό το πλάνο έγινε πριν φορτωθεί η σελίδα. Κάντε νέο έλεγχο για να συμπεριληφθούν και τα νεότερα βιβλία.',
    step: {
      listing: 'Καταγραφή των βιβλίων…',
      reading: 'Ανάγνωση των νέων βιβλίων…',
      comparing: 'Σύγκριση με τη βιβλιοθήκη…',
      planning: 'Επιλογή των φακέλων…',
      folders: 'Αναζήτηση κενών φακέλων…',
      filing: 'Μετακίνηση…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} από ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Πρόοδος',
    paused: 'Σε παύση',
    pause: 'Παύση',
    resume: 'Συνέχεια',
    cancel: 'Ακύρωση',
    close: 'Κλείσιμο',
    nothing: {
      imports: 'Ο φάκελος εισαγωγής δεν περιέχει βιβλία.',
      loose: 'Όλα τα βιβλία βρίσκονται στους φακέλους της βιβλιοθήκης.',
      empty: 'Δεν υπάρχουν κενοί φάκελοι.',
      regroup: 'Όλοι οι φάκελοι των σειρών έχουν ήδη αυτή τη διάταξη.',
    },
    layoutLabel: 'Νέοι φάκελοι',
    layout: {
      auto: 'Όπως στη βιβλιοθήκη',
      letters2: 'α/αβ/Σειρά',
      letters1: 'α/Σειρά',
      series: 'Σειρά',
      flat: 'Χωρίς φακέλους',
    },
    proposed: (shape) =>
      `Η βιβλιοθήκη δεν έχει φακέλους από τους οποίους να φαίνεται μια διάταξη. Πρόταση: ${shape} – επιλέξτε άλλη παραπάνω.`,
    order: (branches) => `Διάταξη που αναγνωρίστηκε: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Νέα αντίτυπα βιβλίων που υπάρχουν ήδη',
    discard: {
      delete: 'Οριστική διαγραφή',
      move: 'Μετακίνηση στον φάκελο διπλοτύπων',
    },
    why: {
      new: 'Νέα',
      copy: 'Υπάρχουν ήδη στη βιβλιοθήκη',
      better: 'Καλύτερα από αυτά της βιβλιοθήκης',
      askCopy: 'Ίσως υπάρχουν ήδη στη βιβλιοθήκη',
      askBranch: 'Πού ανήκουν;',
      taken: 'Ένα άλλο αρχείο έχει ήδη αυτό το όνομα εκεί',
      noSeries: 'Το όνομα δεν δείχνει καμία σειρά',
      unreadable: 'Δεν διαβάζονται',
    },
    whyHint: {
      new: '',
      copy: '',
      better: 'Παίρνουν τη θέση του παλιού, που μετακινείται στον φάκελο διπλοτύπων.',
      askCopy: 'Δεν γίνεται τίποτα με αυτά, εκτός αν επιλέξετε κάτι.',
      askBranch: 'Δεν γίνεται τίποτα με αυτά, εκτός αν επιλέξετε κάτι.',
      taken: 'Μένουν στη θέση τους.',
      noSeries: 'Βάλτε τα σε έναν φάκελο με το όνομα της σειράς και κάντε νέο έλεγχο.',
      unreadable: 'Μένουν στη θέση τους.',
    },
    needsDuplicates:
      'Μόνο ένας διακομιστής με φάκελο διπλοτύπων (CC_DUPLICATES_MOVE_DIR) αντικαθιστά βιβλία.',
    allTo: 'Όλα αυτά',
    pages,
    sameAs: (path) => `ίδιο με ${path}`,
    maybeSameAs: (path) => `μοιάζει με ${path}`,
    whatWith: (name) => `Τι θα γίνει με: ${name}`,
    stay: 'Να μείνει στη θέση του',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (νέος φάκελος)' : ''}`,
    discardIt: { delete: 'Διαγραφή', move: 'Στα διπλότυπα' },
    replaceIt: 'Αντικατάσταση του παλιού',
    showMore: (count) => `Εμφάνιση ${n(count)} ακόμη`,
    more: (count) => `Άλλα ${n(count)} θα εμφανιστούν στον επόμενο έλεγχο.`,
    unseen: (count) =>
      `${pick(count, {
        one: 'Το εξώφυλλο # βιβλίου της βιβλιοθήκης δεν είναι γνωστό',
        other: 'Τα εξώφυλλα # βιβλίων της βιβλιοθήκης δεν είναι γνωστά',
      })}: ένα δεύτερο αντίτυπό τους αναγνωρίζεται μόνο από το όνομα. Βοηθά η «Δημιουργία μικρογραφιών».`,
    mountPoints:
      'Κενός φαίνεται και ο φάκελος ενός δίσκου που δεν είναι συνδεδεμένος αυτή τη στιγμή: ελέγξτε μήπως υπάρχει τέτοιος στη λίστα.',
    folderCount: (count) => `Κενοί, μαζί με τους κενούς φακέλους μέσα τους: ${folders(count)}`,
    emptyToo: 'Καταργούνται και οι κενοί φάκελοι.',
    intoSeries: 'Στον φάκελο της σειράς τους',
    merges: 'Φάκελοι της ίδιας σειράς',
    mergesHint:
      'Τα βιβλία τους πηγαίνουν σε έναν φάκελο· ένα βιβλίο που το όνομα αρχείου του υπάρχει ήδη εκεί μένει στη θέση του.',
    nearly: 'Ίσως η ίδια σειρά',
    seriesHint:
      'Επιλέξτε τα βιβλία μιας σειράς και πληκτρολογήστε το όνομά της: πηγαίνουν στον φάκελό της – τον υπάρχοντα ή έναν νέο.',
    seriesName: 'Όνομα της σειράς',
    giveSeries: 'Αντιστοίχιση',
    clearSeries: 'Αναίρεση αντιστοίχισης',
    filterBooks: 'Φιλτράρισμα βιβλίων',
    lastBooks: (count, when) => `Τελευταία φορά: ${books(count)}, ${when}.`,
    undoingBooks: 'Τα βιβλία επιστρέφουν εκεί όπου ήταν πριν από την τελευταία μετακίνηση.',
    regroupHint: (command: string) =>
      `Τα βιβλία της ίδιας σειράς δεν συγκεντρώνονται εδώ. Αυτό το κάνει η εντολή «${command}».`,
    areaLabel: 'Τμήμα της βιβλιοθήκης',
    wholeCategory: 'Ολόκληρη η κατηγορία',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Νέα διάταξη',
    chooseShape: 'Επιλέξτε',
    askShape: 'Επιλέξτε τη νέα διάταξη: πριν μετακινηθεί οτιδήποτε, θα δείτε τη λίστα των φακέλων.',
    lastRun: (count, area, shape, when) =>
      `Τελευταία φορά: ${folders(count)}${area ? ` από ${area}` : ''} σε ${shape}, ${when}.`,
    undo: 'Αναίρεση…',
    undoing: 'Οι φάκελοι επιστρέφουν εκεί όπου ήταν πριν από την τελευταία μετακίνηση.',
    notBack: 'Όχι αναίρεση',
    nothingBack: 'Από την τελευταία μετακίνηση δεν μπορεί να αναιρεθεί τίποτα.',
    filterFolders: 'Φιλτράρισμα φακέλων',
    allFolders: 'Όλοι',
    moveFolder: (from, to) => `Μετακίνηση από ${from} σε ${to}`,
    bookCount: books,
    takenFolder: (count) => `${books(count)} – υπάρχει ήδη κάτι εκεί, γι’ αυτό ο φάκελος μένει`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Δεν έχει επιλεγεί κανένας φάκελος.'
        : `Για μετακίνηση: ${folders(count)} με ${books(bookCount)}`,
    regroupStays: 'Μένουν όπως είναι',
    there: (count) =>
      pick(count, {
        one: '# φάκελος είναι ήδη στη σωστή θέση',
        other: '# φάκελοι είναι ήδη στη σωστή θέση',
      }),
    loose: (count) => pick(count, { one: '# σκόρπιο βιβλίο', other: '# σκόρπια βιβλία' }),
    others: (count, bookCount) =>
      `${pick(count, { one: '# άλλος φάκελος', other: '# άλλοι φάκελοι' })} με ${books(bookCount)}`,
    regrouped: (count) =>
      pick(count, {
        one: 'Μετακινήθηκε # φάκελος σειράς.',
        other: 'Μετακινήθηκαν # φάκελοι σειρών.',
      }),
    emptyGone: (count) => `Κενοί φάκελοι που καταργήθηκαν: ${n(count)}.`,
    skippedFolders: (count) => `Έμειναν στη θέση τους: ${folders(count)}`,
    unknownFolder: 'Ένας φάκελος',
    folderBecause: {
      already_exists: 'Υπάρχει ήδη κάτι με αυτό το όνομα εκεί.',
      not_found: 'Ο φάκελος δεν υπάρχει πια.',
      plan_expired: 'Ο φάκελος άλλαξε μετά τον έλεγχο.',
      other_drive:
        'Θα πήγαινε σε άλλον δίσκο – οι φάκελοι μόνο μετακινούνται, δεν αντιγράφονται ποτέ.',
      move_failed: 'Δεν ήταν δυνατή η μετακίνηση του φακέλου.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} για τακτοποίηση${
              newFolders
                ? ` (${pick(newFolders, { one: '# νέος φάκελος', other: '# νέοι φάκελοι' })})`
                : ''
            }`
          : '',
        replace ? `${books(replace)} για αντικατάσταση` : '',
        stay
          ? pick(stay, {
              one: '# βιβλίο μένει στη θέση του',
              other: '# βιβλία μένουν στη θέση τους',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# νέο αντίτυπο διαγράφεται οριστικά από τον φάκελο εισαγωγής.',
        other: '# νέα αντίτυπα διαγράφονται οριστικά από τον φάκελο εισαγωγής.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# νέο αντίτυπο μετακινείται στον φάκελο διπλοτύπων.',
        other: '# νέα αντίτυπα μετακινούνται στον φάκελο διπλοτύπων.',
      }),
    apply: {
      books: 'Εκτέλεση',
      regroup: 'Μετακίνηση φακέλων',
      back: 'Επαναφορά φακέλων',
      folders: (count) => pick(count, { one: 'Κατάργηση # φακέλου', other: 'Κατάργηση # φακέλων' }),
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, { one: 'Τακτοποιήθηκε # βιβλίο', other: 'Τακτοποιήθηκαν # βιβλία' }),
        replaced ? `αντικαταστάθηκαν: ${n(replaced)}` : '',
        discarded ? `απορρίφθηκαν: ${copies(discarded)}` : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Καταργήθηκαν: ${folders(count)}.`,
    foldersLeft: (count) => `Δεν είναι πια κενοί, γι’ αυτό μένουν: ${folders(count)}.`,
    stopped: 'Ακυρώθηκε – τα υπόλοιπα έμειναν ως έχουν.',
    coversLeft: (count) =>
      pick(count, {
        one: '# εικόνα εξωφύλλου δεν μπόρεσε να μετακινηθεί.',
        other: '# εικόνες εξωφύλλων δεν μπόρεσαν να μετακινηθούν.',
      }),
    skipped: (count) => `Έμειναν στη θέση τους: ${books(count)}`,
    unknownBook: 'Ένα βιβλίο',
    skippedBecause: {
      already_exists: 'Υπάρχει ήδη αρχείο με αυτό το όνομα εκεί.',
      duplicate_changed: 'Το αρχείο άλλαξε μετά τον έλεγχο ή τελικά δεν είναι δεύτερο αντίτυπο.',
      other_drive:
        'Βρίσκεται σε άλλον δίσκο – τα αρχεία μόνο μετακινούνται, δεν αντιγράφονται ποτέ.',
    },
    toolbar: (percent) => (percent === null ? 'Τακτοποίηση…' : `Τακτοποίηση ${percent}%`),
  },
  duplicates: {
    find: 'Εύρεση διπλοτύπων…',
    findTitle: 'Εύρεση διπλοτύπων',
    intro: (category) =>
      `Αναζητά στην κατηγορία «${category}» βιβλία που υπάρχουν δύο φορές: το ίδιο αρχείο, τον ίδιο τόμο σε άλλη σάρωση, αρχείο ή μορφή, ή το ίδιο όνομα.`,
    noCategory: 'Ανοίξτε πρώτα μια κατηγορία με βιβλία.',
    stages: 'Τι να αναζητηθεί',
    stageIdentical: 'Πανομοιότυπα αρχεία (πάντα)',
    stageSimilar: 'Οι ίδιες πρώτες σελίδες σε άλλο αρχείο ή μορφή',
    stageScan: 'Ο ίδιος τόμος σε άλλη σάρωση – συγκρίνει όλες τις σελίδες των πιθανών ζευγαριών',
    stageName: 'Το ίδιο όνομα (Τόμος 01 / Τόμος 1) – μια πρόταση που επιβεβαιώνετε εσείς',
    markSimilar:
      'Άμεση σήμανση για αφαίρεση των αντιτύπων με τις ίδιες σελίδες (αλλιώς μόνο των πανομοιότυπων αρχείων – τα υπόλοιπα τα επιβεβαιώνετε ανά ομάδα)',
    markScan:
      'Σήμανση και μιας άλλης σάρωσης του ίδιου τόμου, όταν συμφωνεί τουλάχιστον το 90% των σελίδων (μόνο μέσα στον ίδιο κύριο φάκελο, ποτέ αυτής με τις μεγαλύτερες σελίδες· η ασπρόμαυρη έκδοση ή μια άλλη γλώσσα μπορεί να μοιάζουν ίδιες)',
    scope: 'Πού να γίνει αναζήτηση',
    scopeAll: (count) => `Σε ολόκληρη την κατηγορία (${books(count)})`,
    scopePart: (name, count) => `Μόνο στο «${name}» (${books(count)})`,
    threshold: 'Πόσο όμοιες πρέπει να είναι οι πρώτες σελίδες',
    thresholds: { strict: 'Πολύ όμοιες', normal: 'Κανονικά', loose: 'Περίπου' },
    rulesTitle: 'Ποιο αντίτυπο μένει',
    rulesHint: 'Από πάνω προς τα κάτω: αποφασίζει ο πρώτος κανόνας που ξεχωρίζει τα αντίτυπα.',
    rule: {
      complete: 'Δεν λείπει καμία σελίδα',
      noCopyName: 'Όνομα χωρίς «copy»',
      nameStyle: 'Ο προτιμώμενος τρόπος γραφής του ονόματος',
      format: 'Η προτιμώμενη μορφή',
      resolution: 'Οι μεγαλύτερες σελίδες (από 15%)',
      noExtras: 'Χωρίς επιπλέον σελίδες στην αρχή ή στο τέλος',
      pages: 'Περισσότερες σελίδες',
      shortestPath: 'Η συντομότερη διαδρομή',
      largerFile: 'Το μεγαλύτερο αρχείο',
      newest: 'Το νεότερο',
      oldest: 'Το παλαιότερο',
      hasComicInfo: 'Με ComicInfo',
      sameBytes: 'Το πρώτο από τα πανομοιότυπα αρχεία',
      preferred: 'Αυτό της βιβλιοθήκης',
    },
    nameStyle: 'Τρόπος γραφής των ονομάτων',
    nameStyles: {
      underscores: 'Με κάτω παύλες (Asterix_01)',
      spaces: 'Με κενά (Asterix 01)',
    },
    ruleUp: (name) => `Μετακίνηση του «${name}» επάνω`,
    ruleDown: (name) => `Μετακίνηση του «${name}» κάτω`,
    formatOrder: 'Μορφές, πρώτη η προτιμώμενη',
    formatUp: (name) => `Μεγαλύτερη προτίμηση για ${name}`,
    start: 'Αναζήτηση',
    again: 'Νέα αναζήτηση',
    pause: 'Παύση',
    resume: 'Συνέχεια',
    cancel: 'Ακύρωση',
    close: 'Κλείσιμο',
    show: (count) => pick(count, { one: 'Εμφάνιση # ομάδας', other: 'Εμφάνιση # ομάδων' }),
    phase: {
      listing: 'Καταγραφή των βιβλίων…',
      hashing: 'Σύγκριση αρχείων…',
      fingerprinting: 'Σύγκριση των πρώτων σελίδων…',
      scanning: 'Σύγκριση όλων των σελίδων των πιθανών ζευγαριών…',
      grouping: 'Ομαδοποίηση…',
    },
    starting: 'Έναρξη…',
    progressLabel: 'Πρόοδος',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'Σε παύση',
    none: 'Δεν βρέθηκαν διπλότυπα.',
    found: (g, b) =>
      `${pick(g, { one: 'Βρέθηκε # ομάδα', other: 'Βρέθηκαν # ομάδες' })} με ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0 ? [`χωρίς έλεγχο για ίδιο περιεχόμενο: ${books(left.hashing)}`] : []),
        ...(left.fingerprinting > 0 ? [`δεν ανοίχτηκαν: ${books(left.fingerprinting)}`] : []),
        ...(left.scanning === undefined ? ['δεν αναζητήθηκαν άλλες σαρώσεις'] : []),
        ...(left.scanning ? [`δεν συγκρίθηκαν σελίδα προς σελίδα: ${books(left.scanning)}`] : []),
      ];
      return `Η αναζήτηση ακυρώθηκε – το αποτέλεσμα δεν είναι πλήρες${parts.length ? ` (${parts.join(', ')})` : ''}. Μια νέα αναζήτηση συνεχίζει από εκεί.`;
    },
    duration: (time) => `Διάρκεια ${time}`,
    times: (no, of, time, left) =>
      `Φάση ${n(no)} από ${n(of)} · Διάρκεια ${time}${left === null ? '' : ` · υπόλοιπο φάσης: ${left}`}`,
    about: (minutes) => {
      if (minutes < 1) return 'λιγότερο από ένα λεπτό';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0
        ? `περίπου ${minutesOf(m)}`
        : m === 0
          ? `περίπου ${hoursOf(h)}`
          : `περίπου ${h} ώ. ${m} λ.`;
    },
    truncatedNote: 'Πάνω από 200.000 βιβλία – τα υπόλοιπα δεν εξετάστηκαν.',
    notComparable: (count) =>
      `${pick(count, {
        one: '# βιβλίο δεν μπόρεσε να συγκριθεί',
        other: '# βιβλία δεν μπόρεσαν να συγκριθούν',
      })} με βάση τις σελίδες (μονόχρωμη σελίδα τίτλου).`,
    scanNotComparable: (count) =>
      `${pick(count, {
        one: '# βιβλίο δεν μπόρεσε να συγκριθεί',
        other: '# βιβλία δεν μπόρεσαν να συγκριθούν',
      })} σελίδα προς σελίδα (λιγότερες από 5 σελίδες, πολύ μεγάλο ή κατεστραμμένο).`,
    failedBooks: (count) =>
      pick(count, {
        one: '# βιβλίο δεν μπόρεσε να διαβαστεί.',
        other: '# βιβλία δεν μπόρεσαν να διαβαστούν.',
      }),
    cachePartly:
      'Η αναζήτηση δεν μπόρεσε να αποθηκεύσει όλα όσα διάβασε – η επόμενη θα διαβάσει ξανά ορισμένα βιβλία.',
    cacheNone:
      'Η αναζήτηση δεν μπόρεσε να αποθηκεύσει όσα διάβασε – η επόμενη θα αρχίσει από την αρχή.',
    toolbarDone: (g) => `Διπλότυπα: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null ? 'Διπλότυπα…' : `Διπλότυπα ${percent}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Διπλότυπα · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) =>
      `${n(count)} για αφαίρεση από ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `για ${n(count)} αποφασίζετε εσείς`,
    groupPlan: (remove, open) =>
      `1 μένει, ${n(remove)} για αφαίρεση${open ? `, για ${n(open)} αποφασίζετε εσείς` : ''}`,
    undecided: (count) => `${n(count)} σε εκκρεμότητα`,
    groupsLabel: 'Ομάδες',
    copiesLabel: (pos, count, kind) => `Ομάδα ${n(pos)} από ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'αποφασίστηκε',
    groupUndecided: 'σε εκκρεμότητα',
    groupNothing: 'τίποτα για αφαίρεση',
    groupShown: 'μόνο για ενημέρωση',
    onlyShown: (count) => `${n(count)} μόνο για ενημέρωση`,
    kind: {
      identical: 'πανομοιότυπα',
      scan: 'ίδιος τόμος',
      similar: 'ίδιες πρώτες σελίδες',
      contained: 'το ένα μέσα στο άλλο',
      partial: 'εν μέρει ίδια',
      name: 'ίδιο όνομα',
    },
    state: {
      keep: 'Μένει',
      remove: 'Θα αφαιρεθεί',
      suggested: 'Δεύτερο αντίτυπο; – αποφασίστε εσείς',
      same: 'Ίδιο αρχείο (άλλο όνομα)',
      open: 'Σε εκκρεμότητα',
      shown: 'Όχι δεύτερο αντίτυπο – μόνο για ενημέρωση',
    },
    reason: (rule) => `λόγος: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'δική σας επιλογή',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `εσωτερικά είναι ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} ανά σελίδα`,
    brokenPages: (count) =>
      pick(count, { one: '# σελίδα δεν διαβάζεται', other: '# σελίδες δεν διαβάζονται' }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (διάμεσος)`,
    cover: (share, name) =>
      `το ${n(Math.round(share * 100))}% των σελίδων υπάρχει και ${name === null ? 'στο αντίτυπο που μένει' : `στο «${name}»`}`,
    containedIn: (name) => `περιέχεται στο «${name}»`,
    contains: (name) => `περιέχει το «${name}»`,
    samePages: 'όλες οι σελίδες ίδιες',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} μόνο εδώ, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, { one: 'εδώ λείπει # σελίδα', other: 'εδώ λείπουν # σελίδες' })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, { one: '# σελίδα διαφέρει', other: '# σελίδες διαφέρουν' })} ${AT[at]}`
            : `${pages(mine)} εδώ, ${n(theirs)} εκεί, ${AT[at]}`,
    moreGaps: (count) => pick(count, { one: 'και # ακόμη διαφορά', other: 'και # ακόμη διαφορές' }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'η βάση της σύγκρισης' : `διαφέρει κατά ${d} από 64`),
    links: (count) =>
      pick(count, { one: '# όνομα για αυτό το αρχείο', other: '# ονόματα για αυτό το αρχείο' }),
    keepThis: 'Να μείνει αυτό',
    mark: 'Αφαίρεση',
    unmark: 'Να μην αφαιρεθεί',
    read: 'Ανάγνωση',
    applyRules: 'Εφαρμογή κανόνων',
    cleanUp: (count, from, size) =>
      count === 0
        ? 'Εκκαθάριση…'
        : `${pick(count, { one: 'Εκκαθάριση # αντιτύπου', other: 'Εκκαθάριση # αντιτύπων' })} από ${groups(from)} (${bytes(size)})…`,
    more: 'Περισσότερα…',
    less: 'Λιγότερα',
    advanced: 'Για προχωρημένους: τι αναζητείται και ποιο αντίτυπο μένει',
    script: 'Εξαγωγή σεναρίου…',
    rules: 'Κανόνες…',
    help: 'Το Enter κρατά ένα αντίτυπο, το πλήκτρο διαστήματος το σημειώνει, το Delete εκκαθαρίζει τα σημειωμένα.',
    webNote:
      'Το Enter κρατά ένα αντίτυπο, το πλήκτρο διαστήματος το σημειώνει. Αυτός ο διακομιστής δεν έχει φάκελο διπλοτύπων: εξαγάγετε ένα σενάριο και εκτελέστε το εσείς ή ορίστε έναν φάκελο (οδηγός διακομιστή, «Cleaning up duplicates»).',
    empty: 'Δεν υπάρχουν άλλα διπλότυπα.',
    dedupeTitle: {
      trash: 'Εκκαθάριση διπλοτύπων',
      move: 'Μετακίνηση στον φάκελο διπλοτύπων',
    },
    wayLegend: 'Πού',
    wayTrash: 'Στον Κάδο',
    wayMove: 'Στον φάκελο διπλοτύπων',
    wayFolder: (path) => `Φάκελος: ${path}`,
    wayNoFolder: 'Δεν έχει επιλεγεί ακόμη φάκελος.',
    wayFolderHint:
      'Ένας κενός φάκελος στον ίδιο δίσκο. Η διαδρομή κάτω από την κατηγορία διατηρείται, οι σαρώσεις παραλείπουν τον φάκελο και τον αδειάζετε εσείς.',
    chooseFolder: 'Επιλογή φακέλου…',
    onlyCertain: (count) =>
      `${pick(count, {
        one: '# βιβλίο δεν περιλαμβάνεται',
        other: '# βιβλία δεν περιλαμβάνονται',
      })}: ο διακομιστής μετακινεί μόνο αντίτυπα με τα ίδια byte ή με όλες τις σελίδες ίδιες.`,
    dedupeCovers: (count) =>
      pick(count, {
        one: '# εικόνα εξωφύλλου δίπλα τους δεν μπόρεσε να μετακινηθεί.',
        other: '# εικόνες εξωφύλλων δίπλα τους δεν μπόρεσαν να μετακινηθούν.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} από ${groups(g)} ${pick(count, { one: 'μετακινείται', other: 'μετακινούνται' })} ${TO[way]} (${bytes(size)}), μαζί με τις εικόνες εξωφύλλων δίπλα τους. Το καθένα ελέγχεται ξανά ακριβώς πριν – ένα αρχείο που άλλαξε μετά την αναζήτηση μένει.`,
    dedupeKeep: 'μένει',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# ομάδα χωρίς απόφαση μένει όπως είναι.',
        other: '# ομάδες χωρίς απόφαση μένουν όπως είναι.',
      }),
    dedupePartial:
      'Η αναζήτηση ακυρώθηκε: ανάμεσα στα βιβλία που δεν εξετάστηκαν μπορεί να υπάρχει καλύτερο αντίτυπο.',
    dedupeConfirm: (count, way) => `Μετακίνηση ${n(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Δεν μετακινήθηκε τίποτα ${TO[way]}.`
        : `${pick(count, { one: 'Μετακινήθηκε # βιβλίο', other: 'Μετακινήθηκαν # βιβλία' })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Ακυρώθηκε – τα υπόλοιπα μένουν στη θέση τους.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# βιβλίο έμεινε στη θέση του:',
        other: '# βιβλία έμειναν στη θέση τους:',
      }),
    scriptTitle: 'Εξαγωγή σεναρίου εκκαθάρισης',
    scriptIntro: (count, size) =>
      `Ένα σενάριο κελύφους για ${copies(count)} (${bytes(size)}), που το διαβάζετε και το εκτελείτε εσείς, εκεί όπου βρίσκεται η βιβλιοθήκη – το Comic Commander δεν το εκτελεί ποτέ. Κάθε βήμα ελέγχει ξανά τα αρχεία.`,
    scriptAction: 'Τι κάνει το σενάριο',
    scriptMove: 'Μετακινεί τα αντίτυπα σε έναν φάκελο',
    scriptDelete: 'Διαγράφει οριστικά τα αντίτυπα',
    scriptTarget: 'Φάκελος για τα αντίτυπα',
    scriptTargetHint:
      'Κενός ή χρησιμοποιημένος ήδη για αυτόν τον σκοπό, με τη διαδρομή που ισχύει εκεί όπου εκτελείται το σενάριο.',
    scriptReplace: 'Αντικατάσταση της αρχής των διαδρομών',
    scriptReplaceHint:
      'Όταν η βιβλιοθήκη έχει άλλο όνομα εκεί όπου εκτελείται το σενάριο – στο κοντέινερ /comics, στον κεντρικό υπολογιστή /mnt/user/Comics.',
    scriptFrom: 'Αρχή εδώ',
    scriptTo: 'Αρχή εκεί',
    scriptPreview: 'Πρώτα βήματα',
    scriptPreviewing: 'Δημιουργία προεπισκόπησης…',
    scriptMaking: 'Δημιουργία σεναρίου…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# διαδρομή αρχίζει διαφορετικά και μένει όπως είναι.',
        other: '# διαδρομές αρχίζουν διαφορετικά και μένουν όπως είναι.',
      }),
    scriptLeftOut: (count) =>
      `${pick(count, { one: 'Παραλείφθηκε # αντίτυπο', other: 'Παραλείφθηκαν # αντίτυπα' })}: ονόματα με χαρακτήρες ελέγχου δεν μπορούν να μπουν σε σενάριο.`,
    scriptSave: 'Αποθήκευση…',
    scriptDownload: 'Λήψη',
    scriptStore: 'Αποθήκευση στον διακομιστή',
    scriptCopy: 'Αντιγραφή',
    scriptSaved: (name) => `Αποθηκεύτηκε: ${name}. Εκτέλεση με: sh <αρχείο>`,
    scriptStored: (path) =>
      `Αποθηκεύτηκε: ${path} – αυτή είναι η διαδρομή στο κοντέινερ· στον κεντρικό υπολογιστή δείτε τον φάκελο που αντιστοιχεί στο /config. Εκτελέστε το εκεί με: sh <αρχείο>`,
    scriptCopied: 'Αντιγράφηκε.',
    scriptNotCopied: 'Η αντιγραφή δεν λειτούργησε – χρησιμοποιήστε το αρχείο.',
  },
};

export default texts;
