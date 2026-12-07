/** Which file manager „Show in …“ names (the catalogs pick their words). */
export type FileManager = 'finder' | 'explorer' | 'other';

export function fileManager(nav: Navigator | undefined = globalThis.navigator): FileManager {
  const p = nav?.platform ?? '';
  if (p.startsWith('Mac')) return 'finder';
  if (p.startsWith('Win')) return 'explorer';
  return 'other';
}
