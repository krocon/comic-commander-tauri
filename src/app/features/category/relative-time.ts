import { dateTime } from '../../core/i18n/format';
import { language } from '../../core/i18n/i18n';

/** „just now“, „3 min ago“, „2 h ago“, else date + time – in the language of the UI. */
export function relativeTime(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  const de = language() === 'de';
  if (s < 60) return de ? 'gerade eben' : 'just now';
  if (s < 3600) return de ? `vor ${Math.floor(s / 60)} Min.` : `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return de ? `vor ${Math.floor(s / 3600)} Std.` : `${Math.floor(s / 3600)} h ago`;
  return de ? `am ${dateTime(ms)}` : `on ${dateTime(ms)}`;
}
