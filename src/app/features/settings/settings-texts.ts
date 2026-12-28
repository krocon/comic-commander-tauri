import { bytes, num } from '../../core/i18n/format';
import { translatable } from '../../core/i18n/i18n';
import { SettingKey } from '../../core/settings/settings.models';
import { SETTINGS_TEXTS_DE } from './settings-texts.de';
import { Section } from './settings-rows';

/** Texts of the settings dialog (English = source; German in `settings-texts.de.ts`). */
const EN = {
  title: 'Settings',
  search: 'Search settings',
  searchPlaceholder: 'Search…',
  sectionsLabel: 'Sections',
  sections: {
    general: 'General',
    grid: 'Covers',
    reader: 'Reader',
    thumbs: 'Thumbnails',
    storage: 'Cache',
    file: 'Export and import',
  } satisfies Record<Section, string>,
  results: (n: number) => (n === 1 ? '1 setting found' : `${num(n)} settings found`),
  noResults: 'No setting matches.',
  /** Label of every setting that has a row. */
  labels: {
    'general.language': 'Language',
    'appearance.theme': 'Colour scheme',
    'grid.titles': 'Show the file name under every cover',
    'grid.look': 'Look of a new category',
    'grid.size': 'Cover size of a new category',
    'reader.mode': 'Pages',
    'reader.zoom': 'Zoom',
    'reader.rtl': 'Read right to left (manga)',
    'reader.preload': 'Pages loaded ahead',
    'reader.zoomSlider': 'Show the zoom slider',
    'reader.toolbarPinned': 'Always show the toolbar',
    'thumbs.auto': 'Make missing covers after every scan',
    'thumbs.threads': 'Threads of the thumbnail job',
    'covers.readSidecars': 'Use thumbnails next to the books',
    'covers.writeSidecars': 'Write new covers next to the books',
    'covers.cacheLimitMb': 'Cover cache, at most (MB)',
    'reader.cacheLimitMb': 'Unpacked pages, at most (MB)',
  } satisfies Partial<Record<SettingKey, string>>,
  hints: {
    'general.language': 'Changes at once, without a restart.',
    'appearance.theme':
      'Dark is the scheme of the old Comic Commander; Paper and Ink are made for comics.',
    'grid.titles': '',
    'grid.look': 'A category you have opened before keeps its own look.',
    'grid.size': 'A category you have opened before keeps its own size.',
    'reader.mode': 'One page at a time, or all pages below each other.',
    'reader.zoom': 'What the reader fits a page to. The reader remembers what you choose there.',
    'reader.rtl': 'Books whose ComicInfo says so are read right to left anyway.',
    'reader.preload': 'More pages turn faster and use more memory.',
    'reader.zoomSlider': '',
    'reader.toolbarPinned': '',
    'thumbs.auto': 'Runs quietly in the background; off saves battery and a sleeping NAS.',
    'thumbs.threads':
      '0 picks a number that fits this machine (at most 4). More make as many covers at once; they need more memory and can be slower on a single hard disk.',
    'covers.readSidecars':
      'Files like “Band.jpg” or “Band_xl.jpg” that the old Comic Commander left there.',
    'covers.writeSidecars':
      'Off by default: Comic Commander writes nothing into your comic folders. On, every new cover is also saved next to its book (“Band.cbz.jpg”) – existing files are never replaced.',
    'covers.cacheLimitMb': 'The oldest covers go first when the cache is full.',
    'reader.cacheLimitMb': 'Pages of 7z and solid RAR books are unpacked once for reading.',
  } satisfies Partial<Record<SettingKey, string>>,
  /** Texts of the values of the enum settings. */
  options: {
    // the languages go by their own names, see `core/i18n/languages.ts`
    'general.language': { system: 'Like the system' },
    'appearance.theme': {
      dark: 'Dark',
      light: 'Light',
      system: 'Like the system',
      paper: 'Paper',
      ink: 'Ink',
    },
    'grid.look': { grid: 'Grid', shelf: 'Shelf' },
    'grid.size': {
      category: 'The default of the category',
      smallest: 'The smallest',
      largest: 'The largest',
    },
    'reader.mode': { single: 'Single page', continuous: 'Continuous' },
    'reader.zoom': {
      width: 'Fit width',
      height: 'Fit height',
      page: 'Fit page',
      full: 'Full size',
      custom: 'Custom zoom',
    },
  } satisfies Partial<Record<SettingKey, Record<string, string>>>,
  range: (min: number, max: number) => `${num(min)} – ${num(max)}`,
  changed: 'changed',
  resetSection: 'Reset this section',
  resetAll: 'Reset all settings',
  resetAllQuestion: 'Set all settings back to their defaults?',
  reset: 'Reset',
  cancel: 'Cancel',
  close: 'Close',
  // cache
  usageTitle: 'In use',
  usageLoading: 'Measuring…',
  coverUsage: (files: number, size: number) =>
    `Covers: ${num(files)} ${files === 1 ? 'file' : 'files'}, ${bytes(size)}`,
  pageUsage: (books: number, size: number) =>
    `Unpacked pages: ${num(books)} ${books === 1 ? 'book' : 'books'}, ${bytes(size)}`,
  clearCovers: 'Clear cover cache',
  clearPages: 'Clear unpacked pages',
  cleared: 'The cache was cleared.',
  clearFailed: 'The cache could not be cleared.',
  clearWhileJob: 'Not now – thumbnails are being generated.',
  // default app (desktop only)
  defaultAppTitle: 'Default app for comics',
  defaultAppIntroDirect:
    'Open comic files (.cbz, .cbr, .cb7, .cbt) directly in Comic Commander when double-clicked.',
  defaultAppIntroWindows:
    'Register Comic Commander for comic files (.cbz, .cbr, .cb7, .cbt). If Windows already assigns a format to another app, Windows Settings will open so you can confirm it.',
  defaultAppUnavailable:
    'Setting the default app is only available in the installed app package (not in a local development build).',
  defaultAppFormatsLabel: 'Comic formats',
  defaultAppLoading: 'Checking current default app…',
  defaultAppLoadFailed: 'Could not check the current default app.',
  defaultAppIsDefault: 'Default app',
  defaultAppOther: (app: string) => `Currently: ${app}`,
  defaultAppNotDefault: 'Not set',
  defaultAppUnknown: 'Unknown',
  defaultAppAllSet: 'Comic Commander is the default app for all comic formats.',
  defaultAppApplyAll: 'Set for all comic formats',
  defaultAppApplySelected: (n: number) =>
    n === 1 ? 'Set for 1 selected format' : `Set for ${num(n)} selected formats`,
  defaultAppOpenSettings: 'Set in Windows Settings…',
  defaultAppSelectAll: 'Select all',
  defaultAppRefresh: 'Check again',
  defaultAppApplied: 'Comic Commander is now the default app for the selected comic formats.',
  defaultAppOpenedSettings:
    'Registered. Confirm the comic formats in Windows Settings – status updates when you return.',
  defaultAppCancelled: 'Cancelled – the default app was not changed.',
  defaultAppPartial: (failed: string) => `Some formats could not be changed (${failed}).`,
  defaultAppFailed: (reason: string) => `Could not set the default app: ${reason}`,
  // export / import
  fileIntro:
    'All settings as one file – to keep them, or to take them to another computer. Categories and reading positions are not part of it.',
  fileIntroWeb:
    'All settings as one file. In a browser, language, colours and the reader belong to this device; the cache limits belong to the server.',
  export: 'Export…',
  import: 'Import…',
  exported: (name: string) => `Saved as ${name}.`,
  imported: (n: number) =>
    n === 1 ? '1 setting was taken over.' : `${num(n)} settings were taken over.`,
  importReplaces: 'An import replaces the current settings.',
  chooseFile: 'Settings file',
  // warnings
  warning: {
    broken: (file: string) =>
      `The settings file was broken and has been set aside${file ? ` (${file})` : ''}. The defaults are in use.`,
    unreadable: 'The settings could not be read. Changes are not saved.',
    newer_version: 'The settings were written by a newer version. Changes are not saved.',
    invalid_value: (key: string) => `An invalid value was dropped (${key}).`,
    unknown_dropped: 'An unknown setting was dropped.',
    not_imported:
      '“Write new covers next to the books” is never taken from a file – switch it on here if you want it.',
    other: 'There was a problem with the settings.',
  },
  saveFailed: (reason: string) => `The settings could not be saved: ${reason}`,
  dismiss: 'OK',
};

export type SettingsTextsEn = typeof EN;

export const SETTINGS_TEXTS = translatable('settings', EN, { de: SETTINGS_TEXTS_DE });
