import { translatable } from '../../core/i18n/i18n';
import { MENUS_TEXTS_DE } from './menus-texts.de';

/** Texts of the menus (English = source; German in `menus-texts.de.ts`). */
const EN = {
  menuBar: 'Menu',
  file: 'File',
  view: 'View',
  category: 'Category',
  read: 'Read',
  help: 'Help',
  order: 'Order',
  zoom: 'Zoom',
  paletteTitle: 'Command palette',
  palettePlaceholder: 'Type a command…',
  paletteEmpty: 'No command matches.',
  aboutTitle: 'About Comic Commander',
  aboutText:
    'A comic browser for CBZ, CBR, CB7, CBT and PDF – covers as a grid, a reader built in.',
  version: 'Version',
  platform: 'Platform',
  license: 'License',
  licenseText: 'MIT',
  components: 'Components',
  componentsText:
    'Open-source components and their licences: THIRD-PARTY-NOTICES.txt (ships with the app)',
  source: 'Source',
  close: 'Close',
};

export type MenusTextsEn = typeof EN;

export const MENUS_TEXTS = translatable('menus', EN, { de: MENUS_TEXTS_DE });
