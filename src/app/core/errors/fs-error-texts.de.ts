import type { Translation } from '../i18n/i18n';
import type { ErrorTextsEn } from './fs-error-texts';

export const ERROR_TEXTS_DE: Translation<ErrorTextsEn> = {
  not_found: 'Der Ordner existiert nicht.',
  permission_denied: 'Zugriff verweigert.',
  not_a_directory: 'Das ist kein Ordner.',
  invalid_path: 'Bitte einen absoluten Pfad eingeben (oder einen, der mit ~ beginnt).',
  no_home_directory: 'Dein Benutzerordner konnte nicht ermittelt werden.',
  io: 'Der Ordner konnte nicht gelesen werden.',
  invalid_categories:
    'Die Kategorien konnten nicht gespeichert werden – bitte die Einträge prüfen.',
  invalid_legacy_config: 'Diese Datei ist keine Konfiguration des alten Comic Commanders.',
  unknown_category: 'Diese Kategorie gibt es nicht mehr.',
  archive_error: 'Das Buch ist beschädigt oder hat ein Format, das nicht gelesen werden kann.',
  archive_too_large: 'Das Buch ist zu groß, um es sicher zu lesen.',
  archive_encrypted: 'Das Buch ist verschlüsselt.',
  unsupported_format: 'Dieses Buchformat wird noch nicht unterstützt.',
  unsupported_image: 'Das Bild kann nicht gelesen werden.',
  no_image: 'Das Buch enthält kein Bild.',
  timeout: 'Das Lesen des Buchs hat zu lange gedauert.',
  busy: 'Gerade ist zu viel zu tun – bitte noch einmal versuchen.',
  unknown_book: 'Das Buch steht nicht mehr in der Liste – die Kategorie neu einlesen.',
  program_not_found: 'Der Dateimanager konnte nicht gestartet werden.',
  job_running: 'Dieser Auftrag läuft schon.',
  invalid_menu: 'Das Menü konnte nicht aufgebaut werden.',
  outside_library: 'Der Ordner muss in der Bibliothek des Servers liegen.',
  invalid_settings: 'Diese Datei ist kein Export der Comic-Commander-Einstellungen.',
  duplicate_changed:
    'Die Datei hat sich seit der Suche geändert oder ist doch keine genaue Kopie – sie blieb, wo sie ist.',
  trash_failed: 'Die Datei konnte nicht in den Papierkorb gelegt werden.',
  already_exists: 'Im Dubletten-Ordner gibt es schon eine Datei mit diesem Namen.',
  other_drive:
    'Der Dubletten-Ordner liegt auf einem anderen Laufwerk – Dateien werden nur verschoben, nie kopiert.',
  read_only: 'Die Sammlung ist schreibgeschützt: Nichts lässt sich verschieben.',
  move_failed: 'Die Datei konnte nicht verschoben werden.',
  invalid_move_dir:
    'Dieser Ordner kann keine Dubletten aufnehmen. Wähle einen leeren Ordner (oder den bisherigen), der keine Kategorie ist und keine enthält.',
  invalid_import_dir:
    'Der Import-Ordner des Servers lässt sich nicht nutzen: Er muss da und beschreibbar sein und darf keine Kategorie enthalten.',
  plan_expired: 'Dieser Plan gilt nicht mehr – sieh noch einmal nach.',
  old_set_aside:
    'Das alte Buch liegt im Dubletten-Ordner: Das neue konnte seinen Platz nicht einnehmen, und es ließ sich nicht zurückholen.',
  moved_partly:
    'Nur ein Teil des Ordners ließ sich verschieben: Der Rest liegt noch am alten Platz. Sieh dir beide an.',
  exports_full: 'Der Ordner für Skripte auf dem Server ist voll – räume dort alte weg.',
  export_too_large: 'Das Skript würde zu groß. Räume zuerst einen Teil der Exemplare auf.',
  invalid_export: 'Bitte absolute Pfade eingeben, etwa /mnt/user/Comics.',
  backend_unavailable: 'Das Backend antwortet nicht.',
  unknown: 'Etwas ist schiefgegangen.',
};
