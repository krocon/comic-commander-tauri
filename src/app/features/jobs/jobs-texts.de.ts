import { num as n } from '../../core/i18n/format';
import type { Translation } from '../../core/i18n/i18n';
import type { JobsTextsEn } from './jobs-texts';

export const JOBS_TEXTS_DE: Translation<JobsTextsEn> = {
  thumbsTitle: 'Thumbnails erzeugen',
  thumbsIntro:
    'Erzeugt die fehlenden Cover in allen Größen, damit das Raster ohne Warten scrollt. Die App bleibt bedienbar; du kannst diesen Dialog schließen.',
  scope: 'Kategorien',
  allCategories: 'Alle Kategorien',
  start: 'Starten',
  pause: 'Pause',
  resume: 'Fortsetzen',
  cancel: 'Abbrechen',
  close: 'Schließen',
  again: 'Noch einmal',
  counting: (found: number, existing: number) =>
    `Zähle … ${n(found)} fehlen, ${n(existing)} sind schon da`,
  progressLabel: 'Fortschritt',
  counts: (processed: number, total: number) => `${n(processed)} / ${n(total)}`,
  generated: 'Erzeugt',
  skipped: 'Kein Bild',
  errors: 'Fehler',
  elapsed: 'Vergangen',
  remaining: 'Übrig',
  current: 'Jetzt',
  paused: 'Pausiert',
  doneMessage: (generated: number) =>
    generated === 1 ? '1 Thumbnail wurde erzeugt.' : `${n(generated)} Thumbnails wurden erzeugt.`,
  cancelledMessage: (generated: number) => `Abgebrochen – bisher ${n(generated)} erzeugt.`,
  nothingToDo: 'Alle Cover sind schon da.',
  errorListTitle: (count: number) => `Bücher mit Fehlern (${n(count)})`,
  toolbar: (percent: number) => `Thumbnails ${percent} %`,
  toolbarCounting: 'Thumbnails: zähle …',
  menuItem: 'Thumbnails erzeugen …',
};
