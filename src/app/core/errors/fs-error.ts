import { ERROR_TEXTS } from './fs-error-texts';

/**
 * Errors from the backend: `FsError { code, message, path }` (Rust `error.rs`). New codes go
 * into both files and into the catalog `fs-error-texts.ts` (+ `.de.ts`). The UI never shows Rust's `message`.
 */
export type FsErrorCode =
  | 'not_found'
  | 'permission_denied'
  | 'not_a_directory'
  | 'invalid_path'
  | 'no_home_directory'
  | 'io'
  | 'invalid_categories'
  | 'invalid_legacy_config'
  | 'unknown_category'
  | 'archive_error'
  | 'archive_too_large'
  | 'archive_encrypted'
  | 'unsupported_format'
  | 'unsupported_image'
  | 'no_image'
  | 'timeout'
  | 'busy'
  | 'unknown_book'
  | 'program_not_found'
  | 'job_running'
  | 'invalid_menu'
  | 'outside_library'
  | 'invalid_settings'
  | 'duplicate_changed'
  | 'trash_failed'
  | 'already_exists'
  | 'other_drive'
  | 'read_only'
  | 'move_failed'
  | 'invalid_move_dir'
  | 'invalid_import_dir'
  | 'plan_expired'
  | 'old_set_aside'
  | 'moved_partly'
  | 'exports_full'
  | 'export_too_large'
  | 'invalid_export'
  /** Frontend only: no backend answers (`pnpm start` without one, or the connection is gone). */
  | 'backend_unavailable'
  /** Frontend only: something that is no `FsError` was thrown. */
  | 'unknown';

export interface FsError {
  code: FsErrorCode;
  message: string;
  path?: string | null;
}

const KNOWN: readonly FsErrorCode[] = [
  'not_found',
  'permission_denied',
  'not_a_directory',
  'invalid_path',
  'no_home_directory',
  'io',
  'invalid_categories',
  'invalid_legacy_config',
  'unknown_category',
  'archive_error',
  'archive_too_large',
  'archive_encrypted',
  'unsupported_format',
  'unsupported_image',
  'no_image',
  'timeout',
  'busy',
  'unknown_book',
  'program_not_found',
  'job_running',
  'invalid_menu',
  'outside_library',
  'invalid_settings',
  'duplicate_changed',
  'trash_failed',
  'already_exists',
  'other_drive',
  'read_only',
  'move_failed',
  'invalid_move_dir',
  'invalid_import_dir',
  'plan_expired',
  'old_set_aside',
  'moved_partly',
  'exports_full',
  'export_too_large',
  'invalid_export',
  'backend_unavailable',
  'unknown',
];

/** No backend answers – the desktop window is not there, the server is down or the connection lost. */
export function backendUnavailable(message = 'the backend does not answer'): FsError {
  return { code: 'backend_unavailable', message };
}

export function isFsError(value: unknown): value is FsError {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<FsError>;
  return typeof v.code === 'string' && typeof v.message === 'string';
}

/** Whatever was thrown → an `FsError` (unknown codes become `unknown`). */
export function toFsError(value: unknown): FsError {
  if (isFsError(value)) {
    return KNOWN.includes(value.code) ? value : { ...value, code: 'unknown' };
  }
  const message = value instanceof Error ? value.message : String(value);
  return { code: 'unknown', message };
}

/** User-facing text for an error, in the language of the UI (catalog `fs-error-texts.ts`). */
export function describeFsError(error: FsError): string {
  return ERROR_TEXTS[error.code] ?? ERROR_TEXTS.unknown;
}
