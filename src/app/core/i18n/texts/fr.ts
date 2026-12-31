import { fileManager } from '../file-manager';
import { bytes, dateTime, num as n } from '../format';
import { forLanguage } from '../plural';
import type { Texts } from '../texts';

const { pick } = forLanguage('fr');

/** The no-break space before „:“, „;“, „?“ and „%“ and inside « ». */
const S = ' ';
const quote = (text: string) => `«${S}${text}${S}»`;

const books = (count: number) =>
  pick(count, { one: '# livre', many: '# de livres', other: '# livres' });
const folders = (count: number) =>
  pick(count, { one: '# dossier', many: '# de dossiers', other: '# dossiers' });
const files = (count: number) =>
  pick(count, { one: '# fichier', many: '# de fichiers', other: '# fichiers' });
const pages = (count: number) =>
  pick(count, { one: '# page', many: '# de pages', other: '# pages' });
const groups = (count: number) =>
  pick(count, { one: '# groupe', many: '# de groupes', other: '# groupes' });
const copies = (count: number) =>
  pick(count, { one: '# exemplaire', many: '# d’exemplaires', other: '# exemplaires' });

/** « il y a 3 min », « le 28 déc. 2026, 18:56 ». */
const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `le ${dateTime(ms)}`;
};

const REVEAL = {
  finder: 'Afficher dans le Finder',
  explorer: 'Afficher dans l’Explorateur',
  other: 'Afficher dans le gestionnaire de fichiers',
}[fileManager()];

const TO = { trash: 'dans la corbeille', move: 'dans le dossier des doublons' };
const AT = { start: 'au début', middle: 'au milieu', end: 'à la fin' };

const texts: Texts = {
  actions: {
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`app.category.${i + 1}`, `Catégorie ${i + 1}`]),
    ),
    'app.palette': 'Palette de commandes…',
    'app.manageCategories': 'Gérer les catégories…',
    'app.importConfig': 'Importer l’ancienne configuration…',
    'app.generateThumbs': 'Générer les miniatures…',
    'app.findDuplicates': 'Rechercher les doublons…',
    'app.showDuplicates': 'Afficher les doublons',
    'app.importBooks': 'Importer de nouvelles BD…',
    'app.groupBooks': 'Regrouper les BD isolées…',
    'app.regroupBooks': 'Réorganiser les BD…',
    'app.removeEmptyFolders': 'Supprimer les dossiers vides…',
    'app.settings': 'Paramètres…',
    'app.defaultApp': 'Définir comme app par défaut pour les BD…',
    'app.about': 'À propos de Comic Commander',
    'app.quit': 'Quitter',
    'app.rescan': 'Réanalyser la catégorie',
    'app.focusMenu': 'Barre de menus',
    'view.focusFilter': 'Filtre',
    'view.mode.flat': 'Vue : tous les livres',
    'view.mode.series': 'Vue : séries',
    'view.mode.folders': 'Vue : dossiers',
    'view.look.grid': 'Présentation : grille',
    'view.look.shelf': 'Présentation : étagère',
    'view.look.toggle': 'Basculer grille / étagère',
    'view.sizeUp': 'Couvertures plus grandes',
    'view.sizeDown': 'Couvertures plus petites',
    'view.sort.path': 'Tri : dossier et nom',
    'view.sort.name': 'Tri : nom de fichier',
    'view.sort.series': 'Tri : série et numéro',
    'view.sort.date': 'Tri : plus récents d’abord',
    'view.sort.size': 'Tri : plus volumineux d’abord',
    'view.toTop': 'Aller en haut',
    'view.toBottom': 'Aller en bas',
    'grid.left': 'Curseur à gauche',
    'grid.right': 'Curseur à droite',
    'grid.up': 'Curseur vers le haut',
    'grid.down': 'Curseur vers le bas',
    'grid.pageUp': 'Page vers le haut',
    'grid.pageDown': 'Page vers le bas',
    'grid.home': 'Premier livre',
    'grid.end': 'Dernier livre',
    'grid.read': 'Lire',
    'grid.menu': 'Actions pour le livre…',
    'grid.escape': 'Effacer le filtre',
    'grid.levelUp': 'Niveau supérieur',
    'book.openExternal': 'Ouvrir avec l’app par défaut',
    'book.download': 'Télécharger',
    'book.reveal': REVEAL,
    'book.filterSeries': 'Filtrer sur la série',
    'book.openFolder': 'Ouvrir le dossier',
    'book.copyPath': 'Copier le chemin',
    'reader.next': 'Page suivante',
    'reader.prev': 'Page précédente',
    'reader.right': 'Page à droite',
    'reader.left': 'Page à gauche',
    'reader.first': 'Première page',
    'reader.last': 'Dernière page',
    'reader.rightEnd': 'Dernière page à droite',
    'reader.leftEnd': 'Dernière page à gauche',
    'reader.toggleMode': 'Page par page / en continu',
    'reader.zoom.width': 'Ajuster à la largeur',
    'reader.zoom.height': 'Ajuster à la hauteur',
    'reader.zoom.page': 'Ajuster à la page',
    'reader.zoom.full': 'Taille réelle',
    'reader.zoom.next': 'Mode de zoom suivant',
    'reader.zoom.prev': 'Mode de zoom précédent',
    'reader.zoomIn': 'Zoom avant',
    'reader.zoomOut': 'Zoom arrière',
    'reader.toggleZoomSlider': 'Afficher le curseur de zoom',
    'reader.rotateLeft': 'Pivoter à gauche',
    'reader.rotateRight': 'Pivoter à droite',
    'reader.toggleToolbar': 'Toujours afficher la barre d’outils',
    'reader.toggleRtl': 'De droite à gauche (manga)',
    'reader.fullscreen': 'Plein écran',
    'reader.nextBook': 'Livre suivant',
    'reader.prevBook': 'Livre précédent',
    'reader.close': 'Retour aux couvertures',
  },
  errors: {
    not_found: 'Le dossier n’existe pas.',
    permission_denied: 'Accès refusé.',
    not_a_directory: 'Ce n’est pas un dossier.',
    invalid_path: 'Saisissez un chemin absolu (ou commençant par ~).',
    no_home_directory: 'Votre dossier personnel n’a pas pu être déterminé.',
    io: 'Le dossier n’a pas pu être lu.',
    invalid_categories: 'Les catégories n’ont pas pu être enregistrées – vérifiez les champs.',
    invalid_legacy_config: 'Ce fichier n’est pas une configuration de l’ancien Comic Commander.',
    unknown_category: 'Cette catégorie n’existe plus.',
    archive_error: 'Le livre est endommagé ou son format ne peut pas être lu.',
    archive_too_large: 'Le livre est trop volumineux pour être lu en toute sécurité.',
    archive_encrypted: 'Le livre est chiffré.',
    unsupported_format: 'Ce format de livre n’est pas encore pris en charge.',
    unsupported_image: 'L’image ne peut pas être lue.',
    no_image: 'Le livre ne contient aucune image.',
    timeout: 'La lecture du livre a pris trop de temps.',
    busy: 'Trop d’opérations en cours – réessayez.',
    unknown_book: 'Le livre n’est plus dans la liste – réanalysez la catégorie.',
    program_not_found: 'Le gestionnaire de fichiers n’a pas pu être lancé.',
    job_running: 'Cette tâche est déjà en cours.',
    invalid_menu: 'Le menu n’a pas pu être créé.',
    outside_library: 'Le dossier doit se trouver dans la bibliothèque du serveur.',
    invalid_settings: 'Ce fichier n’est pas un export des paramètres de Comic Commander.',
    duplicate_changed:
      'Le fichier a changé depuis la recherche ou n’est finalement pas une copie exacte – il est resté à sa place.',
    trash_failed: 'Le fichier n’a pas pu être placé dans la corbeille.',
    already_exists: 'Le dossier des doublons contient déjà un fichier portant ce nom.',
    other_drive:
      'Le dossier des doublons est sur un autre disque – les fichiers sont seulement déplacés, jamais copiés.',
    read_only: 'La bibliothèque est en lecture seule : rien ne peut être déplacé.',
    move_failed: 'Le fichier n’a pas pu être déplacé.',
    invalid_move_dir:
      'Ce dossier ne peut pas recevoir de doublons. Choisissez un dossier vide (ou celui utilisé jusqu’ici) qui n’est pas une catégorie et n’en contient aucune.',
    invalid_import_dir:
      'Le dossier d’importation du serveur est inutilisable : il doit exister, être accessible en écriture et ne contenir aucune catégorie.',
    plan_expired: 'Ce plan n’est plus valable – relancez l’examen.',
    old_set_aside:
      'L’ancien livre est dans le dossier des doublons : le nouveau n’a pas pu prendre sa place, et l’ancien n’a pas pu y être remis.',
    moved_partly:
      'Seule une partie du dossier a pu être déplacée : le reste se trouve encore à l’ancien emplacement. Vérifiez les deux.',
    exports_full: 'Le dossier des scripts sur le serveur est plein – supprimez-y les plus anciens.',
    export_too_large:
      'Le script serait trop volumineux. Retirez d’abord une partie des exemplaires.',
    invalid_export: 'Saisissez des chemins absolus, par exemple /mnt/user/Comics.',
    backend_unavailable: 'Le service ne répond pas.',
    unknown: 'Une erreur est survenue.',
  },
  settings: {
    title: 'Paramètres',
    search: 'Rechercher dans les paramètres',
    searchPlaceholder: 'Rechercher…',
    sectionsLabel: 'Sections',
    sections: {
      general: 'Général',
      grid: 'Couvertures',
      reader: 'Lecteur',
      thumbs: 'Miniatures',
      storage: 'Cache',
      file: 'Export et import',
    },
    results: (count) =>
      pick(count, {
        one: '# paramètre trouvé',
        many: '# de paramètres trouvés',
        other: '# paramètres trouvés',
      }),
    noResults: 'Aucun paramètre ne correspond.',
    labels: {
      'general.language': 'Langue',
      'appearance.theme': 'Thème de couleurs',
      'grid.titles': 'Afficher le nom du fichier sous chaque couverture',
      'grid.look': 'Présentation d’une nouvelle catégorie',
      'grid.size': 'Taille des couvertures d’une nouvelle catégorie',
      'reader.mode': 'Pages',
      'reader.zoom': 'Zoom',
      'reader.rtl': 'Lire de droite à gauche (manga)',
      'reader.preload': 'Pages chargées à l’avance',
      'reader.zoomSlider': 'Afficher le curseur de zoom',
      'reader.toolbarPinned': 'Toujours afficher la barre d’outils',
      'thumbs.auto': 'Créer les couvertures manquantes après chaque analyse',
      'thumbs.threads': 'Threads pour générer les miniatures',
      'covers.readSidecars': 'Utiliser les miniatures placées à côté des livres',
      'covers.writeSidecars': 'Enregistrer les nouvelles couvertures à côté des livres',
      'covers.cacheLimitMb': 'Cache des couvertures, au maximum (Mo)',
      'reader.cacheLimitMb': 'Pages décompressées, au maximum (Mo)',
    },
    hints: {
      'general.language': 'Prend effet immédiatement, sans redémarrage.',
      'appearance.theme':
        'Sombre est le thème de l’ancien Comic Commander ; Papier et Encre sont conçus pour la BD.',
      'grid.titles': '',
      'grid.look': 'Une catégorie que vous avez déjà ouverte garde sa présentation.',
      'grid.size': 'Une catégorie que vous avez déjà ouverte garde sa taille.',
      'reader.mode': 'Une page à la fois, ou toutes les pages les unes sous les autres.',
      'reader.zoom': 'Ce à quoi le lecteur ajuste une page. Il retient le choix que vous y faites.',
      'reader.rtl':
        'Les livres dont le ComicInfo l’indique sont de toute façon lus de droite à gauche.',
      'reader.preload':
        'Avec plus de pages, on tourne les pages plus vite, mais il faut plus de mémoire.',
      'reader.zoomSlider': '',
      'reader.toolbarPinned': '',
      'thumbs.auto':
        'Se fait discrètement en arrière-plan ; désactivez l’option pour ménager la batterie ou un NAS en veille.',
      'thumbs.threads':
        '0 choisit un nombre adapté à cette machine (4 au maximum). Une valeur plus élevée crée autant de couvertures à la fois ; il faut alors plus de mémoire, et un simple disque dur peut devenir plus lent.',
      'covers.readSidecars':
        'Des fichiers comme « Tome.jpg » ou « Tome_xl.jpg » laissés là par l’ancien Comic Commander.',
      'covers.writeSidecars':
        'Désactivé par défaut : Comic Commander n’écrit rien dans vos dossiers de BD. Si l’option est activée, chaque nouvelle couverture est aussi enregistrée à côté de son livre (« Tome.cbz.jpg ») – les fichiers existants ne sont jamais remplacés.',
      'covers.cacheLimitMb':
        'Quand le cache est plein, les couvertures les plus anciennes sont supprimées en premier.',
      'reader.cacheLimitMb':
        'Les pages des livres 7z et RAR solides sont décompressées une fois pour la lecture.',
    },
    options: {
      'general.language': { system: 'Comme le système' },
      'appearance.theme': {
        dark: 'Sombre',
        light: 'Clair',
        system: 'Comme le système',
        paper: 'Papier',
        ink: 'Encre',
      },
      'grid.look': { grid: 'Grille', shelf: 'Étagère' },
      'grid.size': {
        category: 'La taille par défaut de la catégorie',
        smallest: 'La plus petite',
        largest: 'La plus grande',
      },
      'reader.mode': { single: 'Page par page', continuous: 'En continu' },
      'reader.zoom': {
        width: 'Ajuster à la largeur',
        height: 'Ajuster à la hauteur',
        page: 'Ajuster à la page',
        full: 'Taille réelle',
        custom: 'Zoom personnalisé',
      },
    },
    range: (min, max) => `${n(min)} – ${n(max)}`,
    changed: 'modifié',
    resetSection: 'Réinitialiser cette section',
    resetAll: 'Réinitialiser tous les paramètres',
    resetAllQuestion: 'Rétablir les valeurs par défaut de tous les paramètres ?',
    reset: 'Réinitialiser',
    cancel: 'Annuler',
    close: 'Fermer',
    usageTitle: 'Espace utilisé',
    usageLoading: 'Calcul en cours…',
    coverUsage: (count, size) => `Couvertures${S}: ${files(count)}, ${bytes(size)}`,
    pageUsage: (count, size) => `Pages décompressées${S}: ${books(count)}, ${bytes(size)}`,
    clearCovers: 'Vider le cache des couvertures',
    clearPages: 'Supprimer les pages décompressées',
    cleared: 'Le cache a été vidé.',
    clearFailed: 'Le cache n’a pas pu être vidé.',
    clearWhileJob: 'Pas maintenant – des miniatures sont en cours de génération.',
    defaultAppTitle: 'App par défaut pour les BD',
    defaultAppIntroDirect:
      'Ouvrir les fichiers BD (.cbz, .cbr, .cb7, .cbt) directement dans Comic Commander par un double-clic.',
    defaultAppIntroWindows:
      'Associer Comic Commander aux fichiers BD (.cbz, .cbr, .cb7, .cbt). Si Windows a déjà attribué un format à une autre app, les Paramètres Windows s’ouvrent pour que vous puissiez confirmer.',
    defaultAppUnavailable:
      'L’app par défaut ne peut être définie que depuis l’app installée (pas depuis une version de développement locale).',
    defaultAppFormatsLabel: 'Formats de BD',
    defaultAppLoading: 'Vérification de l’app par défaut actuelle…',
    defaultAppLoadFailed: 'L’app par défaut actuelle n’a pas pu être vérifiée.',
    defaultAppIsDefault: 'App par défaut',
    defaultAppOther: (app) => `Actuellement${S}: ${app}`,
    defaultAppNotDefault: 'Non définie',
    defaultAppUnknown: 'Inconnue',
    defaultAppAllSet: 'Comic Commander est l’app par défaut pour tous les formats de BD.',
    defaultAppApplyAll: 'Définir pour tous les formats de BD',
    defaultAppApplySelected: (count) =>
      pick(count, {
        one: 'Définir pour # format sélectionné',
        many: 'Définir pour # de formats sélectionnés',
        other: 'Définir pour # formats sélectionnés',
      }),
    defaultAppOpenSettings: 'Définir dans les Paramètres Windows…',
    defaultAppSelectAll: 'Tout sélectionner',
    defaultAppRefresh: 'Vérifier à nouveau',
    defaultAppApplied:
      'Comic Commander est maintenant l’app par défaut pour les formats de BD sélectionnés.',
    defaultAppOpenedSettings:
      'Association enregistrée. Confirmez les formats de BD dans les Paramètres Windows – l’état sera actualisé à votre retour.',
    defaultAppCancelled: 'Annulé – l’app par défaut n’a pas été modifiée.',
    defaultAppPartial: (failed) => `Certains formats n’ont pas pu être modifiés (${failed}).`,
    defaultAppFailed: (reason) => `L’app par défaut n’a pas pu être définie${S}: ${reason}`,
    fileIntro:
      'Tous les paramètres dans un seul fichier – pour les conserver ou les reprendre sur un autre ordinateur. Les catégories et les positions de lecture n’en font pas partie.',
    fileIntroWeb:
      'Tous les paramètres dans un seul fichier. Dans un navigateur, la langue, les couleurs et le lecteur sont propres à cet appareil ; les limites du cache sont celles du serveur.',
    export: 'Exporter…',
    import: 'Importer…',
    exported: (name) => `Enregistré sous ${name}.`,
    imported: (count) =>
      pick(count, {
        one: '# paramètre a été repris.',
        many: '# de paramètres ont été repris.',
        other: '# paramètres ont été repris.',
      }),
    importReplaces: 'Un import remplace les paramètres actuels.',
    chooseFile: 'Fichier de paramètres',
    warning: {
      broken: (file) =>
        `Le fichier des paramètres était endommagé et a été mis de côté${file ? ` (${file})` : ''}. Les valeurs par défaut s’appliquent.`,
      unreadable:
        'Les paramètres n’ont pas pu être lus. Les modifications ne sont pas enregistrées.',
      newer_version:
        'Les paramètres proviennent d’une version plus récente. Les modifications ne sont pas enregistrées.',
      invalid_value: (key) => `Une valeur non valide a été ignorée (${key}).`,
      unknown_dropped: 'Un paramètre inconnu a été ignoré.',
      not_imported:
        '« Enregistrer les nouvelles couvertures à côté des livres » n’est jamais repris d’un fichier – activez l’option ici si vous le souhaitez.',
      other: 'Un problème est survenu avec les paramètres.',
    },
    saveFailed: (reason) => `Les paramètres n’ont pas pu être enregistrés${S}: ${reason}`,
    dismiss: 'OK',
  },
  category: {
    menuLabel: 'Catégorie',
    noCategory: 'Aucune catégorie',
    manage: 'Gérer les catégories…',
    importOld: 'Importer l’ancienne configuration…',
    rescan: 'Réanalyser',
    cancel: 'Annuler',
    listLabel: 'BD',
    books,
    updated: (ms, now) => `mis à jour ${ago(ms, now)}`,
    refreshing: 'actualisation…',
    stopInfo: 'Arrêter la lecture de ComicInfo (reprendra à la prochaine analyse)',
    readingInfo: (done, total) => `ComicInfo ${n(done)} / ${n(total)}`,
    infoHint: (left) =>
      'Lecture de la série, du numéro et des auteurs dans les livres (ComicInfo.xml) – ' +
      (left === null ? 'temps restant encore inconnu' : `encore ${left}`),
    scanning: (bookCount, dirs) => `Analyse… ${books(bookCount)} dans ${folders(dirs)}`,
    cancelled: (count) =>
      'Analyse annulée – ' +
      pick(count, {
        one: '# livre trouvé jusqu’ici',
        many: '# de livres trouvés jusqu’ici',
        other: '# livres trouvés jusqu’ici',
      }),
    unreachable: (ms) => `Dossier inaccessible – affichage de l’état du ${dateTime(ms)}`,
    skippedDirLinks: (count) =>
      pick(count, {
        one: '# dossier lié ignoré',
        many: '# de dossiers liés ignorés',
        other: '# dossiers liés ignorés',
      }),
    unreadableDirs: (count) =>
      pick(count, {
        one: '# dossier illisible',
        many: '# de dossiers illisibles',
        other: '# dossiers illisibles',
      }),
    truncated: 'Trop de livres – la liste s’arrête à 500 000.',
    noBooks: (exts) => `Aucun livre de type ${exts.join(' ')} dans ce dossier.`,
    firstStartTitle: 'Aucune catégorie pour l’instant',
    firstStartText:
      'Une catégorie est un dossier de BD ; il est analysé avec tous ses sous-dossiers. Vous pouvez en ajouter plusieurs.',
    createCategory: 'Créer une catégorie…',
    useComics: (dir) => `Utiliser ${dir}`,
    editCategory: 'Modifier la catégorie…',
    configBroken: 'Le fichier des catégories était endommagé et a été mis de côté.',
    serverRestarted:
      'Le serveur a redémarré – les couvertures et les pages affichées ici ne sont plus à jour.',
    reload: 'Recharger',
    settingsProblem: 'Il y a un problème avec les paramètres.',
    openSettings: 'Ouvrir les paramètres…',
  },
  grid: {
    gridLabel: 'BD',
    filter: 'Filtre',
    filterPlaceholder: 'Filtre  (+avec  -sans  "à la suite")',
    filterHint:
      'Mots : au moins l’un d’eux. +mot doit figurer, -mot ne doit pas figurer. "plusieurs mots" (ou \'…\') : exactement à la suite.',
    filterCount: (shown, total) => `${n(shown)} / ${n(total)}`,
    clearFilter: 'Effacer le filtre',
    thumbSize: 'Taille des couvertures',
    sort: 'Tri',
    sortModes: {
      path: 'Dossier et nom',
      name: 'Nom de fichier',
      series: 'Série et numéro',
      date: 'Plus récents d’abord',
      size: 'Plus volumineux d’abord',
    },
    views: { flat: 'Tous les livres', series: 'Séries', folders: 'Dossiers' },
    viewLabel: 'Vue',
    looks: { grid: 'Grille', shelf: 'Étagère' },
    lookLabel: 'Présentation',
    topOf: { flat: '', series: 'Toutes les séries', folders: 'Tous les dossiers' },
    levelNav: 'Niveau',
    groupLabel: (kind, name, count, total, read) => {
      const all =
        kind === 'series'
          ? pick(total, { one: '# tome', many: '# de tomes', other: '# tomes' })
          : books(total);
      return (
        `${kind === 'series' ? 'Série' : 'Dossier'} ${name}, ` +
        (count === total ? all : `${n(count)} sur ${all}`) +
        (read ? `, ${pick(read, { one: '# lu', many: '# lus', other: '# lus' })}` : '')
      );
    },
    groupMenu: (name) => `Actions pour ${name}`,
    openGroup: 'Ouvrir',
    readGroup: 'Lire le premier non lu',
    bookTitle: (relPath, line) => (line ? `${relPath}\n${line}` : relPath),
    sourceOf: { comicinfo: 'ComicInfo', name: 'nom', folder: 'dossier' },
    toTop: 'Aller en haut',
    toBottom: 'Aller en bas',
    noMatch: 'Aucun livre ne correspond au filtre.',
    focused: (name, pos, count) => `${name}, ${n(pos)} sur ${n(count)}`,
    bookMenu: (name) => `Actions pour ${name}`,
    read: 'Lire',
    openExternal: 'Ouvrir avec l’app par défaut',
    download: 'Télécharger',
    reveal: REVEAL,
    filterSeries: 'Filtrer sur la série',
    openFolder: 'Ouvrir le dossier',
    copyPath: 'Copier le chemin',
    copied: 'Chemin copié.',
    notCopied: 'Le chemin n’a pas pu être copié – un navigateur ne l’autorise qu’en HTTPS.',
  },
  reader: {
    back: 'Retour aux couvertures',
    backKey: 'Échap',
    page: (page, count) => `Page ${page} sur ${count}`,
    pageCount: (page, count) => `${page} / ${count}`,
    slider: 'Aller à la page',
    loading: 'Ouverture du livre…',
    unpacking: 'Décompression…',
    modeSingle: 'Page par page (S)',
    modeContinuous: 'En continu (S)',
    zoom: 'Zoom',
    zoomMode: 'Mode de zoom',
    fitWidth: 'Ajuster à la largeur',
    fitHeight: 'Ajuster à la hauteur',
    fitPage: 'Ajuster à la page',
    fullSize: 'Taille réelle',
    fullSizeIcon: '1:1',
    custom: 'Zoom personnalisé',
    zoomSlider: 'Afficher le curseur de zoom',
    percent: (p) => `${p}${S}%`,
    rotateLeft: 'Pivoter à gauche',
    rotateRight: 'Pivoter à droite',
    toolbarPinned: 'Toujours afficher la barre d’outils',
    zoomIs: (label) => `Zoom${S}: ${label}`,
    rotated: (deg) => `Pivoté de ${deg}°`,
    withKey: (label, key) => (key ? `${label} (${key})` : label),
    manga: 'De droite à gauche (M)',
    mangaFromInfo: 'De droite à gauche – c’est indiqué dans le livre (ComicInfo) (M)',
    fullscreen: 'Plein écran (F11)',
    nextBook: 'Livre suivant (])',
    prevBook: 'Livre précédent ([)',
    pageFailed: 'Cette page ne peut pas être affichée.',
    retry: 'Réessayer',
    bookFailed: 'Ce livre ne peut pas être lu.',
    openExternal: 'Ouvrir avec l’app par défaut',
    download: 'Télécharger',
    readerLabel: (name) => `Lecteur${S}: ${name}`,
    firstOfList: 'C’est le premier livre de la liste.',
    lastOfList: 'C’est le dernier livre de la liste.',
  },
  menus: {
    menuBar: 'Menu',
    file: 'Fichier',
    view: 'Affichage',
    category: 'Catégorie',
    read: 'Lecture',
    help: 'Aide',
    order: 'Tri',
    zoom: 'Zoom',
    paletteTitle: 'Palette de commandes',
    palettePlaceholder: 'Saisir une commande…',
    paletteEmpty: 'Aucune commande ne correspond.',
    aboutTitle: 'À propos de Comic Commander',
    aboutText:
      'Un navigateur de BD pour CBZ, CBR, CB7, CBT et PDF – les couvertures en grille, le lecteur intégré.',
    version: 'Version',
    platform: 'Plateforme',
    license: 'Licence',
    licenseText: 'MIT',
    components: 'Composants',
    componentsText:
      'Composants open source et leurs licences : THIRD-PARTY-NOTICES.txt (fourni avec l’app)',
    source: 'Code source',
    close: 'Fermer',
  },
  categories: {
    manageTitle: 'Gérer les catégories',
    listLabel: 'Catégories',
    untitled: '(nouvelle catégorie)',
    add: 'Ajouter',
    remove: 'Supprimer',
    moveUp: 'Monter',
    moveDown: 'Descendre',
    importOld: 'Importer l’ancienne configuration…',
    title: 'Titre',
    titlePlaceholder: 'Nom du dossier si vide',
    folder: 'Dossier',
    folderPlaceholder: '/chemin/vers/bd ou ~/Comics',
    folderPlaceholderWeb: 'Un dossier du serveur, p. ex. /comics',
    choose: 'Choisir…',
    extensions: 'Types de fichiers',
    icon: 'Icône',
    sizes: 'Tailles des miniatures',
    width: 'Largeur',
    height: 'Hauteur',
    suffix: 'Suffixe de fichier',
    suffixHint:
      'Suffixe des anciens fichiers de miniatures à côté des livres, p. ex. « _xl » pour « Tome_xl.jpg ».',
    defaultSize: 'Par défaut',
    addSize: 'Ajouter une taille',
    removeSize: 'Supprimer la taille',
    initialFilter: 'Filtre initial',
    initialFilterHint: 'S’applique à la première ouverture de la catégorie.',
    empty:
      'Aucune catégorie pour l’instant. Ajoutez-en une ou importez la configuration de l’ancien Comic Commander.',
    save: 'Enregistrer',
    cancel: 'Annuler',
    discardQuestion: 'Abandonner vos modifications ?',
    discard: 'Abandonner',
    keepEditing: 'Continuer',
    problem: (code) => {
      switch (code) {
        case 'base_dir_missing':
          return 'Choisissez un dossier.';
        case 'no_extension':
          return 'Choisissez au moins un type de fichier.';
        case 'no_size':
          return 'Il faut au moins une taille de miniature.';
        case 'too_many_sizes':
          return 'Cinq tailles de miniatures au maximum.';
        case 'size_out_of_range':
          return 'Les tailles doivent être des nombres entiers de 32 à 2000 px.';
        case 'bad_suffix':
          return 'Le suffixe ne doit pas contenir / \\ : et compte au plus 20 caractères.';
      }
    },
    importTitle: 'Importer l’ancienne configuration',
    importIntro: (file) => `Catégories trouvées dans ${file}${S}:`,
    importNone: 'Le fichier ne contient aucune catégorie utilisable.',
    importColTitle: 'Titre',
    importColFolder: 'Dossier',
    importColTypes: 'Types de fichiers',
    importColSizes: 'Tailles',
    importColNotes: 'Remarques',
    importSkipped: 'Non importé :',
    importAdd: 'Ajouter la sélection',
    note: (note) => {
      switch (note.code) {
        case 'missing_dir':
          return 'Dossier introuvable (importé quand même).';
        case 'unsupported_extension':
          return `Le type de fichier ${note.detail ?? ''} n’est pas pris en charge.`;
        case 'duplicate':
          return 'Existe déjà.';
        case 'invalid_dims':
          return `La taille ${note.detail ?? ''} n’est pas comprise entre 32 et 2000 px.`;
        case 'invalid_dir':
          return 'Le chemin du dossier n’est pas absolu.';
        case 'no_extension':
          return 'Aucun type de fichier pris en charge.';
        case 'too_many':
          return 'La limite de 50 catégories est atteinte.';
      }
    },
  },
  folders: {
    label: 'Dossiers du serveur',
    roots: 'Bibliothèque',
    listLabel: (path) => `Dossiers dans ${path}`,
    up: 'Dossier parent',
    open: 'Ouvrir',
    use: 'Utiliser ce dossier',
    close: 'Fermer',
    loading: 'Chargement…',
    empty: 'Aucun dossier ici.',
    truncated: 'Seuls les 2 000 premiers dossiers sont affichés.',
  },
  jobs: {
    thumbsTitle: 'Générer les miniatures',
    thumbsIntro:
      'Crée les couvertures manquantes dans toutes les tailles, pour que la grille défile sans attente. L’app reste utilisable ; vous pouvez fermer cette fenêtre.',
    scope: 'Catégories',
    allCategories: 'Toutes les catégories',
    start: 'Démarrer',
    pause: 'Pause',
    resume: 'Reprendre',
    cancel: 'Annuler',
    close: 'Fermer',
    again: 'Recommencer',
    counting: (found, existing) =>
      `Décompte… ${pick(found, { one: '# manquante', many: '# manquantes', other: '# manquantes' })}, ${n(existing)} déjà là`,
    progressLabel: 'Progression',
    counts: (processed, total) => `${n(processed)} / ${n(total)}`,
    generated: 'Générées',
    skipped: 'Sans image',
    errors: 'Erreurs',
    elapsed: 'Écoulé',
    remaining: 'Restant',
    current: 'En cours',
    paused: 'En pause',
    doneMessage: (count) =>
      pick(count, {
        one: '# miniature a été générée.',
        many: '# de miniatures ont été générées.',
        other: '# miniatures ont été générées.',
      }),
    cancelledMessage: (count) =>
      'Annulé – ' +
      pick(count, {
        one: '# miniature générée jusqu’ici.',
        many: '# de miniatures générées jusqu’ici.',
        other: '# miniatures générées jusqu’ici.',
      }),
    nothingToDo: 'Toutes les couvertures sont déjà là.',
    errorListTitle: (count) => `Livres en échec (${n(count)})`,
    toolbar: (percent) => `Miniatures ${percent}${S}%`,
    toolbarCounting: 'Miniatures : décompte…',
    menuItem: 'Générer les miniatures…',
  },
  filing: {
    title: {
      imports: 'Importer de nouvelles BD',
      loose: 'Regrouper les BD isolées',
      empty: 'Supprimer les dossiers vides',
      regroup: 'Réorganiser les BD',
    },
    intro: {
      imports: 'Examine les livres du dossier d’importation et propose un emplacement pour chacun.',
      loose:
        'Recherche les livres placés à côté des dossiers de la bibliothèque, ou les tomes rangés chacun dans son propre dossier (« Godzilla 01 », « Godzilla 02 »), et propose un dossier.',
      empty: 'Recherche les dossiers qui ne contiennent aucun fichier.',
      regroup:
        'Change l’organisation des dossiers de séries. Les dossiers sont déplacés en entier, avec tout leur contenu ; leurs noms restent.',
    },
    nothingChanges: 'Rien ne change sans votre accord.',
    importFolder: (dir) => `Dossier d’importation${S}: ${dir}`,
    look: 'Examiner',
    lookAgain: 'Examiner à nouveau',
    lookCancelled: 'Annulé – rien n’a été modifié.',
    keptPlan:
      'Ce plan a été établi avant le chargement de la page. Relancez l’examen pour inclure les livres plus récents.',
    step: {
      listing: 'Inventaire des livres…',
      reading: 'Lecture des nouveaux livres…',
      comparing: 'Comparaison avec la bibliothèque…',
      planning: 'Choix des dossiers…',
      folders: 'Recherche des dossiers vides…',
      filing: 'Déplacement…',
    },
    counts: (done, total) => (total > 0 ? `${n(done)} sur ${n(total)}` : done > 0 ? n(done) : ''),
    progressLabel: 'Progression',
    paused: 'En pause',
    pause: 'Pause',
    resume: 'Reprendre',
    cancel: 'Annuler',
    close: 'Fermer',
    nothing: {
      imports: 'Le dossier d’importation ne contient aucun livre.',
      loose: 'Tous les livres sont dans les dossiers de la bibliothèque.',
      empty: 'Il n’y a aucun dossier vide.',
      regroup: 'Tous les dossiers de séries suivent déjà cette organisation.',
    },
    layoutLabel: 'Nouveaux dossiers',
    layout: {
      auto: 'Comme dans la bibliothèque',
      letters2: 'a/ab/Série',
      letters1: 'a/Série',
      series: 'Série',
      flat: 'Aucun dossier',
    },
    proposed: (shape) =>
      `La bibliothèque n’a aucun dossier dont déduire une organisation. Proposition${S}: ${shape} – vous pouvez en choisir une autre ci-dessus.`,
    order: (branches) => `Organisation reconnue${S}: ${branches}`,
    branch: (b, shape) => (b.name ? `${b.name} (${shape})` : shape),
    discardLabel: 'Nouveaux exemplaires de livres déjà présents',
    discard: {
      delete: 'Supprimer définitivement',
      move: 'Déplacer vers le dossier des doublons',
    },
    why: {
      new: 'Nouveaux',
      copy: 'Déjà dans la bibliothèque',
      better: 'Meilleurs que ceux de la bibliothèque',
      askCopy: 'Peut-être déjà dans la bibliothèque',
      askBranch: 'Où les ranger ?',
      taken: 'Un autre fichier y porte déjà ce nom',
      noSeries: 'Le nom n’indique aucune série',
      unreadable: 'Illisibles',
    },
    whyHint: {
      new: '',
      copy: '',
      better:
        'Ils prennent la place de l’ancien exemplaire, qui part dans le dossier des doublons.',
      askCopy: 'Rien ne leur arrive tant que vous ne choisissez rien.',
      askBranch: 'Rien ne leur arrive tant que vous ne choisissez rien.',
      taken: 'Ils restent à leur place.',
      noSeries: 'Placez-les dans un dossier portant le nom de la série et relancez l’examen.',
      unreadable: 'Ils restent à leur place.',
    },
    needsDuplicates:
      'Seul un serveur doté d’un dossier des doublons (CC_DUPLICATES_MOVE_DIR) remplace un livre.',
    allTo: 'Pour tous',
    pages,
    sameAs: (path) => `identique à ${path}`,
    maybeSameAs: (path) => `semblable à ${path}`,
    whatWith: (name) => `Que faire de ${name}`,
    stay: 'Laisser à sa place',
    fileIn: (folder, isNew) => `→ ${folder || '/'}${isNew ? ' (nouveau dossier)' : ''}`,
    discardIt: { delete: 'Supprimer', move: 'Vers les doublons' },
    replaceIt: 'Remplacer l’ancien',
    showMore: (count) => `Afficher ${n(count)} de plus`,
    more: (count) =>
      pick(count, {
        one: '# autre livre suivra au prochain examen.',
        many: '# d’autres livres suivront au prochain examen.',
        other: '# autres livres suivront au prochain examen.',
      }),
    unseen: (count) =>
      pick(count, {
        one: 'La couverture de # livre de la bibliothèque n’est pas connue : un autre exemplaire n’en est reconnu qu’à son nom.',
        many: 'Les couvertures de # de livres de la bibliothèque ne sont pas connues : un autre exemplaire n’en est reconnu qu’à son nom.',
        other:
          'Les couvertures de # livres de la bibliothèque ne sont pas connues : un autre exemplaire n’en est reconnu qu’à son nom.',
      }) + ' « Générer les miniatures » y remédie.',
    mountPoints:
      'L’emplacement d’un disque qui n’est pas monté en ce moment paraît vide, lui aussi : vérifiez qu’il n’y en a pas dans la liste.',
    folderCount: (count) => `Vides, avec leurs sous-dossiers vides${S}: ${folders(count)}`,
    emptyToo: 'Les dossiers vides sont aussi supprimés.',
    intoSeries: 'Dans le dossier de leur série',
    merges: 'Dossiers d’une même série',
    mergesHint:
      'Leurs livres vont dans un seul dossier ; un livre dont le nom de fichier y est déjà pris reste à sa place.',
    nearly: 'Peut-être la même série',
    seriesHint:
      'Choisissez les livres d’une série et saisissez son nom : ils vont dans son dossier, celui qui existe ou un nouveau.',
    seriesName: 'Nom de la série',
    giveSeries: 'Attribuer',
    clearSeries: 'Retirer la série',
    filterBooks: 'Filtrer les livres',
    lastBooks: (count, when) => `Dernière exécution${S}: ${books(count)}, ${when}.`,
    undoingBooks: 'Les livres retournent là où la dernière exécution les a pris.',
    regroupHint: (command: string) =>
      `Les livres d’une même série ne sont pas réunis ici. C’est le rôle de ${quote(command)}.`,
    areaLabel: 'Partie de la bibliothèque',
    wholeCategory: 'Toute la catégorie',
    area: (name, count) => `${name} (${books(count)})`,
    shapeLabel: 'Nouvelle organisation',
    chooseShape: 'À choisir',
    askShape:
      'Choisissez la nouvelle organisation : la liste des dossiers s’affiche ensuite, avant tout déplacement.',
    lastRun: (count, area, shape, when) =>
      `Dernière exécution${S}: ${folders(count)}${area ? ` de ${area}` : ''} vers ${shape}, ${when}.`,
    undo: 'Revenir en arrière…',
    undoing: 'Les dossiers retournent là où la dernière exécution les a pris.',
    notBack: 'Laisser tel quel',
    nothingBack: 'Rien de la dernière exécution ne peut être annulé.',
    filterFolders: 'Filtrer les dossiers',
    allFolders: 'Tous',
    moveFolder: (from, to) => `Déplacer ${from} vers ${to}`,
    bookCount: books,
    takenFolder: (count) =>
      `${books(count)} – l’emplacement est déjà occupé, le dossier reste donc à sa place`,
    regroupSummary: (count, bookCount) =>
      count === 0
        ? 'Aucun dossier n’est sélectionné.'
        : `${folders(count)} (${books(bookCount)}) à déplacer`,
    regroupStays: 'Ce qui reste tel quel',
    there: (count) =>
      pick(count, {
        one: '# dossier est déjà bien rangé',
        many: '# de dossiers sont déjà bien rangés',
        other: '# dossiers sont déjà bien rangés',
      }),
    loose: (count) =>
      pick(count, {
        one: '# livre isolé',
        many: '# de livres isolés',
        other: '# livres isolés',
      }),
    others: (count, bookCount) =>
      `${pick(count, {
        one: '# autre dossier',
        many: '# d’autres dossiers',
        other: '# autres dossiers',
      })} (${books(bookCount)})`,
    regrouped: (count) =>
      pick(count, {
        one: '# dossier de série déplacé.',
        many: '# de dossiers de séries déplacés.',
        other: '# dossiers de séries déplacés.',
      }),
    emptyGone: (count) => `Dossiers vides supprimés${S}: ${n(count)}.`,
    skippedFolders: (count) => `Laissés à leur place${S}: ${folders(count)}`,
    unknownFolder: 'Un dossier',
    folderBecause: {
      already_exists: 'Quelque chose porte déjà ce nom à cet endroit.',
      not_found: 'Le dossier n’existe plus.',
      plan_expired: 'Le dossier a changé depuis l’examen.',
      other_drive:
        'Il irait sur un autre disque – les dossiers sont seulement déplacés, jamais copiés.',
      move_failed: 'Le dossier n’a pas pu être déplacé.',
    },
    summary: (file, newFolders, replace, stay) =>
      [
        file
          ? `${books(file)} à ranger${newFolders ? ` (nouveaux${S}: ${folders(newFolders)})` : ''}`
          : '',
        replace ? `${books(replace)} à remplacer` : '',
        stay
          ? pick(stay, {
              one: '# livre reste en place',
              many: '# de livres restent en place',
              other: '# livres restent en place',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    deletes: (count) =>
      pick(count, {
        one: '# nouvel exemplaire sera supprimé définitivement du dossier d’importation.',
        many: '# de nouveaux exemplaires seront supprimés définitivement du dossier d’importation.',
        other: '# nouveaux exemplaires seront supprimés définitivement du dossier d’importation.',
      }),
    moves: (count) =>
      pick(count, {
        one: '# nouvel exemplaire sera déplacé vers le dossier des doublons.',
        many: '# de nouveaux exemplaires seront déplacés vers le dossier des doublons.',
        other: '# nouveaux exemplaires seront déplacés vers le dossier des doublons.',
      }),
    apply: {
      books: 'Exécuter',
      regroup: 'Déplacer les dossiers',
      back: 'Remettre en place',
      folders: (count) => `Supprimer ${folders(count)}`,
    },
    done: (filed, replaced, discarded) =>
      [
        pick(filed, {
          one: '# livre rangé',
          many: '# de livres rangés',
          other: '# livres rangés',
        }),
        replaced
          ? pick(replaced, { one: '# remplacé', many: '# remplacés', other: '# remplacés' })
          : '',
        discarded
          ? pick(discarded, {
              one: '# exemplaire écarté',
              many: '# d’exemplaires écartés',
              other: '# exemplaires écartés',
            })
          : '',
      ]
        .filter(Boolean)
        .join(', ') + '.',
    foldersRemoved: (count) => `Supprimés${S}: ${folders(count)}.`,
    foldersLeft: (count) => `Conservés, car ils ne sont plus vides${S}: ${folders(count)}.`,
    stopped: 'Annulé – le reste n’a pas été touché.',
    coversLeft: (count) =>
      pick(count, {
        one: '# image de couverture n’a pas pu suivre.',
        many: '# d’images de couverture n’ont pas pu suivre.',
        other: '# images de couverture n’ont pas pu suivre.',
      }),
    skipped: (count) => `Laissés à leur place${S}: ${books(count)}`,
    unknownBook: 'Un livre',
    skippedBecause: {
      already_exists: 'Un fichier y porte déjà ce nom.',
      duplicate_changed: 'Le fichier a changé depuis l’examen ou n’est finalement pas un doublon.',
      other_drive:
        'Il est sur un autre disque – les fichiers sont seulement déplacés, jamais copiés.',
    },
    toolbar: (percent) => (percent === null ? 'Rangement…' : `Rangement ${percent}${S}%`),
  },
  duplicates: {
    find: 'Rechercher les doublons…',
    findTitle: 'Rechercher les doublons',
    intro: (category) =>
      `Recherche dans ${quote(category)} les livres présents en double${S}: le même fichier, le même tome dans un autre scan, un autre fichier ou un autre format, ou le même nom.`,
    noCategory: 'Ouvrez d’abord une catégorie contenant des livres.',
    stages: 'Rechercher',
    stageIdentical: 'Les fichiers identiques (toujours)',
    stageSimilar: 'Les mêmes premières pages dans un autre fichier ou format',
    stageScan: 'Le même tome dans un autre scan – compare toutes les pages des candidats probables',
    stageName: 'Le même nom (Tome 01 / Tome 1) – une suggestion que vous confirmez',
    markSimilar:
      'Marquer d’emblée à retirer les exemplaires dont les pages sont identiques (sinon seulement les fichiers identiques – les autres se confirment groupe par groupe)',
    markScan:
      'Marquer aussi un autre scan du même tome si au moins 90 % des pages concordent (seulement sous le même dossier principal, jamais celui dont les pages sont plus grandes ; une version en noir et blanc ou dans une autre langue peut sembler identique)',
    scope: 'Où chercher',
    scopeAll: (count) => `Dans toute la catégorie (${books(count)})`,
    scopePart: (name, count) => `Seulement dans ${quote(name)} (${books(count)})`,
    threshold: 'Ressemblance requise des premières pages',
    thresholds: { strict: 'Très forte', normal: 'Normale', loose: 'Approximative' },
    rulesTitle: 'Quel exemplaire garder',
    rulesHint: 'De haut en bas : la première règle qui distingue les exemplaires décide.',
    rule: {
      complete: 'Aucune page manquante',
      noCopyName: 'Un nom sans « copie »',
      nameStyle: 'Le style de nom préféré',
      format: 'Le format préféré',
      resolution: 'Les pages plus grandes (dès 15 %)',
      noExtras: 'Aucune page en trop au début ou à la fin',
      pages: 'Plus de pages',
      shortestPath: 'Le chemin le plus court',
      largerFile: 'Le fichier le plus volumineux',
      newest: 'Le plus récent',
      oldest: 'Le plus ancien',
      hasComicInfo: 'Avec ComicInfo',
      sameBytes: 'Le premier des fichiers identiques',
      preferred: 'Celui de la bibliothèque',
    },
    nameStyle: 'Style des noms',
    nameStyles: {
      underscores: 'Avec traits de soulignement (Asterix_01)',
      spaces: 'Avec espaces (Asterix 01)',
    },
    ruleUp: (name) => `Monter ${quote(name)}`,
    ruleDown: (name) => `Descendre ${quote(name)}`,
    formatOrder: 'Formats, le préféré en premier',
    formatUp: (name) => `Donner plus de priorité à ${name}`,
    start: 'Rechercher',
    again: 'Relancer la recherche',
    pause: 'Pause',
    resume: 'Reprendre',
    cancel: 'Annuler',
    close: 'Fermer',
    show: (count) => `Afficher ${groups(count)}`,
    phase: {
      listing: 'Inventaire des livres…',
      hashing: 'Comparaison des fichiers…',
      fingerprinting: 'Comparaison des premières pages…',
      scanning: 'Comparaison de toutes les pages des candidats…',
      grouping: 'Tri des résultats…',
    },
    starting: 'Démarrage…',
    progressLabel: 'Progression',
    counts: (done, total) => `${n(done)} / ${n(total)}`,
    paused: 'En pause',
    none: 'Aucun doublon trouvé.',
    found: (g, b) =>
      `${pick(g, {
        one: '# groupe trouvé',
        many: '# de groupes trouvés',
        other: '# groupes trouvés',
      })}, avec ${books(b)}.`,
    cancelledNote: (left) => {
      const parts = [
        ...(left.hashing > 0
          ? [
              pick(left.hashing, {
                one: '# livre dont le contenu n’a pas été comparé',
                many: '# de livres dont le contenu n’a pas été comparé',
                other: '# livres dont le contenu n’a pas été comparé',
              }),
            ]
          : []),
        ...(left.fingerprinting > 0
          ? [
              pick(left.fingerprinting, {
                one: '# livre non ouvert',
                many: '# de livres non ouverts',
                other: '# livres non ouverts',
              }),
            ]
          : []),
        ...(left.scanning === undefined ? ['autres scans non recherchés'] : []),
        ...(left.scanning
          ? [
              pick(left.scanning, {
                one: '# livre non comparé page par page',
                many: '# de livres non comparés page par page',
                other: '# livres non comparés page par page',
              }),
            ]
          : []),
      ];
      return `La recherche a été annulée – le résultat est incomplet${parts.length ? `${S}: ${parts.join(', ')}` : ''}. Une nouvelle recherche reprendra à cet endroit.`;
    },
    duration: (time) => `Durée ${time}`,
    times: (no, of, time, left) =>
      `Phase ${n(no)} sur ${n(of)} · Durée ${time}${left === null ? '' : ` · encore ${left} pour cette phase`}`,
    about: (minutes) => {
      if (minutes < 1) return 'moins d’une minute';
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return h === 0 ? `environ ${m} min` : m === 0 ? `environ ${h} h` : `environ ${h} h ${m} min`;
    },
    truncatedNote: 'Plus de 200 000 livres – le reste n’a pas été examiné.',
    notComparable: (count) =>
      pick(count, {
        one: '# livre n’a pas pu être comparé par ses pages (page de titre d’une seule couleur).',
        many: '# de livres n’ont pas pu être comparés par leurs pages (page de titre d’une seule couleur).',
        other:
          '# livres n’ont pas pu être comparés par leurs pages (page de titre d’une seule couleur).',
      }),
    scanNotComparable: (count) =>
      pick(count, {
        one: '# livre n’a pas pu être comparé page par page (moins de 5 pages, trop volumineux ou endommagé).',
        many: '# de livres n’ont pas pu être comparés page par page (moins de 5 pages, trop volumineux ou endommagés).',
        other:
          '# livres n’ont pas pu être comparés page par page (moins de 5 pages, trop volumineux ou endommagés).',
      }),
    failedBooks: (count) =>
      pick(count, {
        one: '# livre n’a pas pu être lu.',
        many: '# de livres n’ont pas pu être lus.',
        other: '# livres n’ont pas pu être lus.',
      }),
    cachePartly:
      'La recherche n’a pas pu mémoriser tout ce qu’elle a lu – la prochaine relira certains livres.',
    cacheNone:
      'La recherche n’a pas pu enregistrer ce qu’elle a lu – la prochaine repartira de zéro.',
    toolbarDone: (g) => `Doublons${S}: ${groups(g)}`,
    toolbar: (percent, left) =>
      percent === null
        ? 'Doublons…'
        : `Doublons ${percent}${S}%${left === null ? '' : ` · ${left}`}`,
    viewTitle: (category) => `Doublons · ${category}`,
    summary: (g, b) => `${groups(g)}, ${books(b)}`,
    toRemove: (count, from, size) => `${n(count)} à retirer de ${groups(from)} (${bytes(size)})`,
    suggested: (count) => `${n(count)} à confirmer`,
    groupPlan: (remove, open) =>
      `1 gardé, ${n(remove)} à retirer${open ? `, ${n(open)} à confirmer` : ''}`,
    undecided: (count) => `${n(count)} en suspens`,
    groupsLabel: 'Groupes',
    copiesLabel: (pos, count, kind) => `Groupe ${n(pos)} sur ${n(count)} · ${kind}`,
    groupOption: (name, kind, count, state) => `${name}, ${kind}, ${books(count)}, ${state}`,
    groupDecided: 'décidé',
    groupUndecided: 'en suspens',
    groupNothing: 'rien à retirer',
    groupShown: 'pour information',
    onlyShown: (count) => `${n(count)} pour information`,
    kind: {
      identical: 'identiques',
      scan: 'même tome',
      similar: 'mêmes premières pages',
      contained: 'l’un dans l’autre',
      partial: 'en partie identiques',
      name: 'même nom',
    },
    state: {
      keep: 'Gardé',
      remove: 'À retirer',
      suggested: 'Un doublon ? – à vous de décider',
      same: 'Même fichier (autre nom)',
      open: 'En suspens',
      shown: 'Pas un doublon – pour information',
    },
    reason: (rule) => `car${S}: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}`,
    reasonManual: 'choisi par vous',
    facts: (format, size) => `${format} · ${bytes(size)}`,
    containerNote: (container) => `en réalité ${container}`,
    pages,
    perPage: (size) => `${bytes(size)} par page`,
    brokenPages: (count) =>
      pick(count, {
        one: '# page illisible',
        many: '# de pages illisibles',
        other: '# pages illisibles',
      }),
    medianPixels: (w, h) => `${n(w)} × ${n(h)} px (médiane)`,
    cover: (share, name) =>
      `${n(Math.round(share * 100))}${S}% de ses pages sont dans ${name === null ? 'l’exemplaire gardé' : quote(name)}`,
    containedIn: (name) => `contenu dans ${quote(name)}`,
    contains: (name) => `contient ${quote(name)}`,
    samePages: 'toutes les pages identiques',
    gap: (at, mine, theirs) =>
      theirs === 0
        ? `${pages(mine)} seulement ici, ${AT[at]}`
        : mine === 0
          ? `${pick(theirs, {
              one: '# page manque ici',
              many: '# de pages manquent ici',
              other: '# pages manquent ici',
            })}, ${AT[at]}`
          : mine === theirs
            ? `${pick(mine, {
                one: '# page diffère',
                many: '# de pages diffèrent',
                other: '# pages diffèrent',
              })} ${AT[at]}`
            : `${pages(mine)} ici, ${n(theirs)} là-bas, ${AT[at]}`,
    moreGaps: (count) =>
      pick(count, {
        one: 'et # autre différence',
        many: 'et # d’autres différences',
        other: 'et # autres différences',
      }),
    pixels: (w, h) => `${n(w)} × ${n(h)} px`,
    distance: (d) => (d === 0 ? 'la référence' : `diffère de ${d} sur 64`),
    links: (count) =>
      pick(count, {
        one: '# nom pour ce fichier',
        many: '# de noms pour ce fichier',
        other: '# noms pour ce fichier',
      }),
    keepThis: 'Garder celui-ci',
    mark: 'Retirer',
    unmark: 'Ne pas retirer',
    read: 'Lire',
    applyRules: 'Appliquer les règles',
    cleanUp: (count, from, size) =>
      count === 0 ? 'Retirer…' : `Retirer ${copies(count)} de ${groups(from)} (${bytes(size)})…`,
    more: 'Plus…',
    less: 'Moins',
    advanced: 'Avancé : quoi rechercher et quel exemplaire garder',
    script: 'Exporter un script…',
    rules: 'Règles…',
    help: 'Entrée garde un exemplaire, Espace en marque un, Suppr retire les exemplaires marqués.',
    webNote:
      'Entrée garde un exemplaire, Espace en marque un. Ce serveur n’a pas de dossier des doublons : exportez un script et exécutez-le vous-même, ou indiquez un dossier (guide du serveur, « Cleaning up duplicates »).',
    empty: 'Plus aucun doublon.',
    dedupeTitle: {
      trash: 'Retirer les doublons',
      move: 'Déplacer vers le dossier des doublons',
    },
    wayLegend: 'Destination',
    wayTrash: 'Dans la corbeille',
    wayMove: 'Dans le dossier des doublons',
    wayFolder: (path) => `Dossier${S}: ${path}`,
    wayNoFolder: 'Aucun dossier choisi pour l’instant.',
    wayFolderHint:
      'Un dossier vide sur le même disque. Le chemin à l’intérieur de la catégorie est conservé, les analyses ignorent ce dossier, et c’est vous qui le videz.',
    chooseFolder: 'Choisir un dossier…',
    onlyCertain: (count) =>
      pick(count, {
        one: '# livre n’est pas inclus',
        many: '# de livres ne sont pas inclus',
        other: '# livres ne sont pas inclus',
      }) +
      ' : le serveur ne déplace que les exemplaires dont les octets ou toutes les pages sont identiques.',
    dedupeCovers: (count) =>
      pick(count, {
        one: '# image de couverture placée à côté n’a pas pu suivre.',
        many: '# d’images de couverture placées à côté n’ont pas pu suivre.',
        other: '# images de couverture placées à côté n’ont pas pu suivre.',
      }),
    dedupeIntro: (count, g, size, way) =>
      `${books(count)} de ${groups(g)} ${pick(count, {
        one: 'sera placé',
        many: 'seront placés',
        other: 'seront placés',
      })} ${TO[way]} (${bytes(size)}), avec les images de couverture placées à côté. Chaque fichier est vérifié une dernière fois juste avant – s’il a changé depuis la recherche, il reste à sa place.`,
    dedupeKeep: 'gardé',
    dedupeRemove: TO,
    dedupeSkippedGroups: (count) =>
      pick(count, {
        one: '# groupe sans décision reste tel quel.',
        many: '# de groupes sans décision restent tels quels.',
        other: '# groupes sans décision restent tels quels.',
      }),
    dedupePartial:
      'La recherche a été annulée : un meilleur exemplaire se trouve peut-être parmi les livres non examinés.',
    dedupeConfirm: (count, way) => `Placer ${books(count)} ${TO[way]}`,
    dedupeRunning: (done, total) => `${n(done)} / ${n(total)}`,
    dedupeDone: (count, size, way) =>
      count === 0
        ? `Rien n’a été placé ${TO[way]}.`
        : `${pick(count, {
            one: '# livre placé',
            many: '# de livres placés',
            other: '# livres placés',
          })} ${TO[way]} (${bytes(size)}).`,
    dedupeCancelled: 'Annulé – le reste ne bouge pas.',
    dedupeSkipped: (count) =>
      pick(count, {
        one: '# livre est resté à sa place :',
        many: '# de livres sont restés à leur place :',
        other: '# livres sont restés à leur place :',
      }),
    scriptTitle: 'Exporter un script de nettoyage',
    scriptIntro: (count, size) =>
      `Un script shell pour ${copies(count)} (${bytes(size)}), à lire et à exécuter vous-même, là où se trouve la bibliothèque – Comic Commander ne l’exécute jamais. Chaque étape vérifie de nouveau les fichiers.`,
    scriptAction: 'Ce que fait le script',
    scriptMove: 'Déplacer les exemplaires dans un dossier',
    scriptDelete: 'Supprimer définitivement les exemplaires',
    scriptTarget: 'Dossier pour les exemplaires',
    scriptTargetHint:
      'Vide ou déjà utilisé pour cela, avec le chemin valable là où le script s’exécute.',
    scriptReplace: 'Remplacer le début des chemins',
    scriptReplaceHint:
      'Si la bibliothèque porte un autre nom là où le script s’exécute – dans un conteneur /comics, sur l’hôte /mnt/user/Comics.',
    scriptFrom: 'Début ici',
    scriptTo: 'Début là-bas',
    scriptPreview: 'Premières étapes',
    scriptPreviewing: 'Création de l’aperçu…',
    scriptMaking: 'Création du script…',
    scriptUnmatched: (count) =>
      pick(count, {
        one: '# chemin commence autrement et reste tel quel.',
        many: '# de chemins commencent autrement et restent tels quels.',
        other: '# chemins commencent autrement et restent tels quels.',
      }),
    scriptLeftOut: (count) =>
      pick(count, {
        one: '# exemplaire laissé de côté',
        many: '# d’exemplaires laissés de côté',
        other: '# exemplaires laissés de côté',
      }) + ' : un script ne peut pas contenir de noms avec des caractères de contrôle.',
    scriptSave: 'Enregistrer…',
    scriptDownload: 'Télécharger',
    scriptStore: 'Enregistrer sur le serveur',
    scriptCopy: 'Copier',
    scriptSaved: (name) => `Enregistré${S}: ${name}. À exécuter avec${S}: sh <fichier>`,
    scriptStored: (path) =>
      `Enregistré${S}: ${path} – c’est le chemin dans le conteneur${S}; sur l’hôte, cherchez dans le dossier associé à /config. À exécuter là-bas avec${S}: sh <fichier>`,
    scriptCopied: 'Copié.',
    scriptNotCopied: 'La copie a échoué – utilisez plutôt le fichier.',
  },
};

export default texts;
