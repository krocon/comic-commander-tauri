/** Texts of the folder picker of the server (design 016 E8; English = source, German follows in prompt 009). */
export const FOLDERS_TEXTS = {
  label: 'Folders on the server',
  /** Shown as the place when the library has several roots. */
  roots: 'Library',
  listLabel: (path: string) => `Folders in ${path}`,
  up: 'Up one folder',
  open: 'Open',
  use: 'Use this folder',
  close: 'Close',
  loading: 'Loading…',
  empty: 'No folders in here.',
  truncated: 'Only the first 2,000 folders are shown.',
};
