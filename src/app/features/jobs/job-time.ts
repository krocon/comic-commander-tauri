/**
 * Times of a job (design 007 E8, like the old app): `h:mm:ss` and a linear estimate of the
 * time left. Pure.
 */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/**
 * Time left, linear from the work done so far; `null` while there is too little to say
 * (nothing done yet, or less than two seconds of work).
 */
export function remainingMs(processed: number, total: number, elapsedMs: number): number | null {
  if (total <= 0 || processed <= 0 || elapsedMs < 2000) return null;
  if (processed >= total) return 0;
  return Math.round((elapsedMs / processed) * (total - processed));
}

/**
 * A time left as whole minutes, rounded the coarser the longer it is – nobody waits for the
 * minute after two hours: up to 10 min exact, then to 5, from an hour on to 10. `0` = less than
 * a minute.
 */
export function roughMinutes(ms: number): number {
  const minutes = Math.max(0, ms) / 60_000;
  if (minutes < 1) return 0;
  const step = minutes < 10 ? 1 : minutes < 60 ? 5 : 10;
  return Math.round(minutes / step) * step;
}

export function percent(processed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.floor((processed / total) * 100));
}
