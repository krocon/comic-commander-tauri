import { Host } from '../../core/backend/host';
import { SettingKey, SETTING_KEYS } from '../../core/settings/settings.models';

/** The sections of the settings dialog, in the order of its tabs (design 009 E7). */
export const SECTIONS = ['general', 'grid', 'reader', 'thumbs', 'storage', 'file'] as const;
export type Section = (typeof SECTIONS)[number];

/** Where a setting is shown. Settings that are only remembered state have no row. */
export const SETTING_SECTION: Readonly<Partial<Record<SettingKey, Section>>> = {
  'general.language': 'general',
  'appearance.theme': 'general',
  'grid.titles': 'grid',
  'grid.look': 'grid',
  'grid.size': 'grid',
  'reader.mode': 'reader',
  'reader.zoom': 'reader',
  'reader.rtl': 'reader',
  'reader.preload': 'reader',
  'reader.zoomSlider': 'reader',
  'reader.toolbarPinned': 'reader',
  'thumbs.auto': 'thumbs',
  'thumbs.threads': 'thumbs',
  'covers.readSidecars': 'thumbs',
  'covers.writeSidecars': 'thumbs',
  'covers.cacheLimitMb': 'storage',
  'reader.cacheLimitMb': 'storage',
};

/** Only the desktop app writes next to the books (design 009 E6). */
const DESKTOP_ONLY: readonly SettingKey[] = ['covers.writeSidecars'];

/** The settings of a section for this host, in schema order. */
export function rowsOf(section: Section, host: Host): SettingKey[] {
  return SETTING_KEYS.filter(
    (k) => SETTING_SECTION[k] === section && (host === 'desktop' || !DESKTOP_ONLY.includes(k)),
  );
}

/** Lower case, NFC – what the search compares. */
export function searchKey(text: string): string {
  return text.normalize('NFC').toLocaleLowerCase();
}

/** Every word of the query must be in the text (label + hint + options). */
export function matches(query: string, haystack: string): boolean {
  const hay = searchKey(haystack);
  return searchKey(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}
