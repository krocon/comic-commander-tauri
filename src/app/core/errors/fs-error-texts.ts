import { translatable } from '../i18n/i18n';
import type { FsErrorCode } from './fs-error';
import { ERROR_TEXTS_DE } from './fs-error-texts.de';

/** User-facing texts of the error codes (English = source; German in `fs-error-texts.de.ts`). */
const EN = {
  not_found: 'The folder does not exist.',
  permission_denied: 'Access denied.',
  not_a_directory: 'This is not a folder.',
  invalid_path: 'Please enter an absolute path (or one starting with ~).',
  no_home_directory: 'Your home folder could not be determined.',
  io: 'The folder could not be read.',
  invalid_categories: 'The categories could not be saved – please check the entries.',
  invalid_legacy_config: 'This file is no configuration of the old Comic Commander.',
  unknown_category: 'This category no longer exists.',
  archive_error: 'The book is damaged or uses a format that cannot be read.',
  archive_too_large: 'The book is too large to be read safely.',
  archive_encrypted: 'The book is encrypted.',
  unsupported_format: 'This book format is not supported yet.',
  unsupported_image: 'The image cannot be read.',
  no_image: 'The book contains no image.',
  timeout: 'Reading the book took too long.',
  busy: 'Too much to do right now – please try again.',
  unknown_book: 'The book is no longer in the list – scan the category again.',
  program_not_found: 'The file manager could not be started.',
  job_running: 'This job is running already.',
  invalid_menu: 'The menu could not be built.',
  outside_library: 'The folder must be inside the library of the server.',
  invalid_settings: 'This file is no export of the Comic Commander settings.',
  duplicate_changed:
    'The file has changed since the search or is no exact copy after all – it was left where it is.',
  trash_failed: 'The file could not be moved to the trash.',
  already_exists: 'The duplicates folder has a file with this name already.',
  other_drive: 'The duplicates folder is on another drive – files are only moved, never copied.',
  read_only: 'The library is read-only: nothing can be moved.',
  move_failed: 'The file could not be moved.',
  invalid_move_dir:
    'This folder cannot take duplicates. Choose an empty folder (or the one used before) that is not a category and holds none.',
  invalid_import_dir:
    'The import folder of the server cannot be used: it must exist, be writable and hold no category.',
  plan_expired: 'This plan is not valid any more – look again.',
  old_set_aside:
    'The old book is in the duplicates folder: the new one could not take its place, and it could not be moved back.',
  moved_partly:
    'Only a part of the folder could be moved: the rest is still at its old place. Look at both.',
  exports_full: 'The folder for scripts on the server is full – remove old ones there.',
  export_too_large: 'The script would be too large. Clean up a part of the copies first.',
  invalid_export: 'Please enter absolute paths, like /mnt/user/Comics.',
  backend_unavailable: 'The backend does not answer.',
  unknown: 'Something went wrong.',
} satisfies Record<FsErrorCode, string>;

export type ErrorTextsEn = typeof EN;

export const ERROR_TEXTS = translatable('errors', EN, { de: ERROR_TEXTS_DE });
