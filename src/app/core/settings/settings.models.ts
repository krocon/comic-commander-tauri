import type { Language } from '../i18n/languages';
import schemaJson from './settings-schema.json';

/**
 * Settings DTOs and schema (design 009 E3). The schema JSON is shared with Rust
 * (`src-tauri/src/settings-schema.json` is a copy, a Rust test keeps both alike); keep
 * `SettingsValues` in sync with it (spec). Übernommen aus files-and-folders-tauri
 * `core/settings/settings.models.ts` (Design 015), gekürzt.
 */
export interface SettingsValues {
  'general.language': 'system' | Language;
  'appearance.theme': 'dark' | 'light' | 'system' | 'paper' | 'ink';
  /** The file name under every cover (design 004 E1). */
  'grid.titles': boolean;
  /** The look of a category that has no view state of its own yet (design 015 E1). */
  'grid.look': 'grid' | 'shelf';
  /** The cover size a category starts with: its own default, its smallest or its largest. */
  'grid.size': 'category' | 'smallest' | 'largest';
  'reader.mode': 'single' | 'continuous';
  'reader.zoom': 'width' | 'height' | 'page' | 'full' | 'custom';
  /** The free zoom in percent (counts for `custom`). */
  'reader.zoomPercent': number;
  'reader.rtl': boolean;
  /** Pages loaded ahead of the one shown. */
  'reader.preload': number;
  'reader.zoomSlider': boolean;
  'reader.toolbarPinned': boolean;
  'covers.cacheLimitMb': number;
  'reader.cacheLimitMb': number;
  /** Use the thumbnails the old Comic Commander left next to the books (design 003 E5). */
  'covers.readSidecars': boolean;
  /** Also write new covers next to the books – the only thing ever written there. */
  'covers.writeSidecars': boolean;
  /** Threads of the thumbnail job; 0 = as many as fit the machine. */
  'thumbs.threads': number;
  /** Make missing covers after every scan (design 007 E2). */
  'thumbs.auto': boolean;
  /** Duplicates (design 010 E11): the stages of the search … */
  'duplicates.similar': boolean;
  /** … another scan of the same volume (design 018): candidates are compared page by page … */
  'duplicates.scan': boolean;
  'duplicates.name': boolean;
  /** … how different two pages may be (0–16 of 64 bits) … */
  'duplicates.threshold': number;
  /**
   * Copies with the same pages are marked for the trash by the rules. Off (the default): only
   * byte-identical copies are – the others are a suggestion the user confirms per group.
   */
  'duplicates.markSimilar': boolean;
  /** The same for another scan of the volume, when (nearly) all pages agree (018 E6). Off. */
  'duplicates.markScan': boolean;
  /** … and which copy stays: read with `sanitizeRules` / `sanitizeFormatOrder` (`dup-rules.ts`). */
  'duplicates.rules': readonly unknown[];
  'duplicates.formatOrder': readonly unknown[];
  /** What the rule "name style" prefers (design 018 B). */
  'duplicates.nameStyle': 'underscores' | 'spaces';
  /** Desktop app: the folder copies are moved to (design 018 E7); '' = not chosen yet. */
  'duplicates.moveDir': string;
  /** Filing books (design 021): how new folders are made; `auto` = as the library has them. */
  'filing.layout': 'auto' | 'letters2' | 'letters1' | 'series' | 'flat';
  /** What happens to a new book the library has already. */
  'filing.discard': 'delete' | 'move';
}

export type SettingKey = keyof SettingsValues;

/** `device`: belongs to this screen – in a browser it stays there; `app`: the backend's. */
export type SettingScope = 'device' | 'app';

interface SpecBase {
  readonly scope: SettingScope;
}
export type SettingSpec = SpecBase &
  (
    | { readonly type: 'bool'; readonly default: boolean }
    | { readonly type: 'enum'; readonly values: readonly string[]; readonly default: string }
    | { readonly type: 'int'; readonly min: number; readonly max: number; readonly default: number }
    | { readonly type: 'path'; readonly maxLength: number; readonly default: string }
    | {
        readonly type: 'json';
        readonly default: unknown;
        readonly maxItems: number;
        readonly maxBytes: number;
      }
  );

export const SCHEMA = schemaJson as unknown as Readonly<Record<SettingKey, SettingSpec>>;
export const SETTING_KEYS = Object.keys(SCHEMA) as SettingKey[];

export const DEFAULTS: SettingsValues = Object.fromEntries(
  SETTING_KEYS.map((k) => [k, SCHEMA[k].default]),
) as unknown as SettingsValues;

/** Same rules as Rust `Spec::accepts`. */
export function acceptsValue(spec: SettingSpec, v: unknown): boolean {
  switch (spec.type) {
    case 'bool':
      return typeof v === 'boolean';
    case 'enum':
      return typeof v === 'string' && spec.values.includes(v);
    case 'int':
      return Number.isInteger(v) && (v as number) >= spec.min && (v as number) <= spec.max;
    case 'path':
      return typeof v === 'string' && v.length <= spec.maxLength && !/\p{Cc}/u.test(v);
    case 'json':
      return (
        Array.isArray(v) &&
        v.length <= spec.maxItems &&
        new TextEncoder().encode(JSON.stringify(v)).length <= spec.maxBytes
      );
  }
}

export function isSettingKey(key: string): key is SettingKey {
  return Object.prototype.hasOwnProperty.call(SCHEMA, key);
}

/** Equal by value (JSON) – a value equal to the default is not stored. */
export function sameValue(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

export type SettingsWarningCode =
  | 'broken'
  | 'unreadable'
  | 'newer_version'
  | 'invalid_value'
  | 'unknown_dropped'
  /** An import: a setting that is never taken from a file (`BY_HAND`). */
  | 'not_imported';

/** = Rust `settings::SettingsWarning`. */
export interface SettingsWarning {
  readonly code: SettingsWarningCode | string;
  readonly key: string | null;
  /** A file name (never a path). */
  readonly file: string | null;
}

/** = Rust `settings::LoadedSettings`. */
export interface LoadedSettings {
  /** Values that differ from the defaults (plus unknown keys of a newer version). */
  readonly settings: Readonly<Record<string, unknown>>;
  readonly warnings: readonly SettingsWarning[];
  readonly persist: boolean;
}

/** = Rust `settings::ImportReport`. */
export interface ImportReport {
  readonly imported: number;
  readonly warnings: readonly SettingsWarning[];
}

/** = Rust `model::CacheUsage`. */
export interface CacheUsage {
  readonly coverFiles: number;
  readonly coverBytes: number;
  readonly pageBooks: number;
  readonly pageBytes: number;
}

export type CacheKind = 'covers' | 'pages' | 'all';

/** Comic extensions that can be associated with Comic Commander (= Rust `COMIC_FORMATS`). */
export const COMIC_ASSOCIATION_FORMATS = ['cbz', 'cbr', 'cb7', 'cbt'] as const;
export type ComicAssociationFormat = (typeof COMIC_ASSOCIATION_FORMATS)[number];

/** = Rust `platform::default_app::DefaultState`. */
export type DefaultAppState = 'default' | 'other' | 'unknown';

/** = Rust `platform::default_app::FormatDefaultStatus`. */
export interface FormatDefaultStatus {
  readonly ext: ComicAssociationFormat | string;
  readonly state: DefaultAppState;
  readonly currentApp: string | null;
}

/** = Rust `platform::default_app::DefaultAppMode`. */
export type DefaultAppMode = 'direct' | 'system_settings' | 'unavailable';

/** = Rust `platform::default_app::DefaultAppStatus`. */
export interface DefaultAppStatus {
  readonly mode: DefaultAppMode;
  readonly formats: readonly FormatDefaultStatus[];
}

/** = Rust `platform::default_app::SetDefaultOutcome`. */
export type SetDefaultOutcome = 'applied' | 'partial' | 'opened_system_settings' | 'cancelled';

/** = Rust `platform::default_app::SetDefaultAppResult`. */
export interface SetDefaultAppResult {
  readonly status: DefaultAppStatus;
  readonly outcome: SetDefaultOutcome;
  readonly failed: readonly string[];
}

/** The export file (= Rust `settings::bundle`). */
export const BUNDLE_FORMAT = 'comic-commander-settings';
export const BUNDLE_VERSION = 1;
export const BUNDLE_FILE_NAME = 'comic-commander-settings.json';
/** Size limit of an export when reading (= Rust `MAX_FILE_BYTES`). */
export const MAX_BUNDLE_BYTES = 1024 * 1024;
