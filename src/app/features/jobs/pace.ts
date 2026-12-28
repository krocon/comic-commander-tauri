/** The speed is that of the last three minutes … */
const WINDOW_MS = 180_000;
/** … measured for at least this long and over at least so many items. */
const MIN_SPAN_MS = 10_000;
const MIN_ITEMS = 5;
/** Samples lie at least so far apart (bounds the list). */
const SAMPLE_EVERY_MS = 1000;

/**
 * The time left of a pass that only reports `done` of `total` (the ComicInfo pass, design 011) –
 * the rules of Rust `duplicates/pace.rs`: the last minutes instead of the average, and rather
 * nothing than a guess. It measures from the first report it sees, so a page opened in the middle
 * is right too. Pure, with the clock of the caller.
 */
export class Pace {
  /** Oldest first; the first one is the start of the window. */
  private readonly samples: { at: number; done: number }[] = [];
  private last: { at: number; done: number } | null = null;

  add(done: number, now: number): void {
    this.last = { at: now, done };
    const newest = this.samples.at(-1);
    if (!newest || now - newest.at >= SAMPLE_EVERY_MS) this.samples.push(this.last);
    // keep one sample at or before the start of the window
    while (this.samples.length > 1 && now - this.samples[1].at >= WINDOW_MS) this.samples.shift();
  }

  /** Milliseconds left as of the last report; `null` while that would be a guess. */
  remaining(total: number): number | null {
    const first = this.samples[0];
    if (!first || !this.last) return null;
    const span = this.last.at - first.at;
    const items = this.last.done - first.done;
    if (span < MIN_SPAN_MS || items < MIN_ITEMS) return null;
    return Math.round((Math.max(0, total - this.last.done) * span) / items);
  }
}
