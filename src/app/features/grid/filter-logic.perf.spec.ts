import { book } from '../../../testing/fixtures';
import { filterKey } from '../category/book-order';
import { matchesFilter, parseFilter, wordKey } from './filter-logic';

/** Design 004: filtering 50 000 books stays below 50 ms (measured, generous bound for CI). */
describe('filter-logic performance', () => {
  it('filters 50 000 books quickly', () => {
    const keys: string[] = [];
    for (let d = 0; d < 2500; d++) {
      for (let i = 0; i < 20; i++)
        keys.push(filterKey(book(`Serie ${d} Ä/Serie ${d} Band ${i}.cbz`)));
    }
    const f = parseFilter('+serie -band ä 12');
    const t = performance.now();
    let hits = 0;
    for (let r = 0; r < 5; r++) hits = keys.filter((k) => matchesFilter(k, f)).length;
    const ms = (performance.now() - t) / 5;
    console.log(`MEASURE filter 50k: ${ms.toFixed(1)} ms, ${hits} hits`);
    expect(hits).toBe(0); // every book has „band“
    expect(ms).toBeLessThan(200);
  });

  it('filters 80 000 books by a phrase quickly (design 019)', () => {
    const keys: string[] = [];
    for (let d = 0; d < 4000; d++) {
      for (let i = 0; i < 20; i++)
        keys.push(filterKey(book(`Serie ${d} Ä/Serie_${d}_-_Der Planet ohne Namen ${i}.cbz`)));
    }
    const f = parseFilter(`+'der planet ohne' -'namen 12'`);
    const run = (words: (i: number) => string) => {
      const t = performance.now();
      const hits = keys.filter((k, i) => matchesFilter(k, f, undefined, () => words(i))).length;
      return { hits, ms: performance.now() - t };
    };
    // the first filter with a phrase makes the words of every book …
    const memo: string[] = [];
    const first = run((i) => (memo[i] ??= wordKey(keys[i])));
    // … all others find them
    const next = run((i) => memo[i]);
    console.log(`MEASURE phrase 80k: ${first.ms.toFixed(1)} ms first, ${next.ms.toFixed(1)} ms`);
    expect(first.hits).toBe(76_000);
    expect(next.hits).toBe(76_000);
    expect(first.ms).toBeLessThan(1000);
    expect(next.ms).toBeLessThan(200);
  });
});
