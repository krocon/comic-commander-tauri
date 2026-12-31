/**
 * What two names of a series are compared by (design 023 E1) – the same as when books are filed:
 * port of Rust `filing/name.rs`, shared catalog `src-tauri/testdata/series-key.cases.json`. Pure.
 */

const SPELLED: Readonly<Record<string, string>> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  // `Käpt'n`, `Käpt’n`, `Käpt´n`
  "'": '',
  '’': '',
  '‘': '',
  '`': '',
  '´': '',
};
const PLAIN = /^[a-z0-9 ]*$/u;
const MARK = /\p{M}/gu;
const NO_WORD = /[^\p{Alphabetic}\p{N}]+/u;
const LETTER = /\p{Alphabetic}/u;
/** `Betty & Dodge`, `Betty und Dodge`, `Betty and Dodge` – and `King Kong` is not `King und Kong`. */
const JOINS: ReadonlySet<string> = new Set(['und', 'and']);
const EDGE = /^[\s\-–—:.,_#]+|[\s\-–—:.,_#]+$/gu;

/** Shortest key that is compared without blanks: `M M` is not `MM`. */
const MIN_TIGHT = 5;
/** Shortest names that may be one with a letter lost, or changed; shortest word that changed. */
const MIN_LOST = 6;
const MIN_CHANGED = 8;
const MIN_WORD = 4;
/** Umlauts as hexadecimal codes whose `%` was lost: `Re4cher`. */
const CODES = /e4|f6|fc|df|c4|d6|dc/gu;
const CODED: Readonly<Record<string, string>> = {
  e4: 'ae',
  f6: 'oe',
  fc: 'ue',
  df: 'ss',
  c4: 'ae',
  d6: 'oe',
  dc: 'ue',
};

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** `R%e4cher` → `Rächer` (E2): `%XX` from 0x80 up, as UTF-8 when it is that, else as Latin-1. */
export function unescapeName(text: string): string {
  if (!text.includes('%')) return text;
  return text.replace(/(?:%[89a-f][0-9a-f])+/giu, (run, at: number) => {
    // `100%DC`: per cent (no look-behind: the WebView of macOS 12 does not know it)
    if (/\d/u.test(text[at - 1] ?? '')) return run;
    const bytes = Uint8Array.from(run.slice(1).split('%'), (h) => parseInt(h, 16));
    try {
      return utf8.decode(bytes);
    } catch {
      // control characters are no letters
      return [...bytes]
        .map((b, i) => (b < 0xa0 ? run.slice(i * 3, i * 3 + 3) : String.fromCharCode(b)))
        .join('');
    }
  });
}

/** `198` of `198-Usagi Yojimbo 153 (Scanlation #198)`: the list of a translator, no volume (E3). */
export function listNumber(name: string): string | null {
  const m = /^(\d{2,4}[a-z]?)-[\p{Alphabetic}\p{N}]/u.exec(name);
  return m && /scanlation/iu.test(name) ? m[1] : null;
}

function fold(text: string): string {
  const low = unescapeName(text).normalize('NFC').toLowerCase();
  if (PLAIN.test(low)) return low;
  // signs that are words: `Die drei ???` and `Die drei !!!` are two series
  const spoken = low
    .replace(/&/gu, ' und ')
    .replace(/\?{3,}/gu, ' fragezeichen ')
    .replace(/!{3,}/gu, ' ausrufezeichen ');
  let out = '';
  for (const c of spoken) out += SPELLED[c] ?? c.normalize('NFKD').replace(MARK, '');
  return out;
}

/** The words, numbers without leading zeros. */
function allWords(text: string): string[] {
  return fold(text)
    .split(NO_WORD)
    .filter((w) => w !== '')
    .map((w) => (/^0+$/u.test(w) ? '0' : w.replace(/^0+(?=[1-9])/u, '')));
}

/** The words with one blank between them; `joins`: with `und`, but not at the ends. */
function wordsKey(text: string, joins = false): string {
  const words = allWords(text);
  if (!joins) return words.filter((w) => !JOINS.has(w)).join(' ');
  const counts = words.map((w) => !JOINS.has(w));
  return words
    .slice(Math.max(counts.indexOf(true), 0), counts.lastIndexOf(true) + 1)
    .map((w) => (JOINS.has(w) ? 'und' : w))
    .join(' ');
}

/** Without blanks – but not between two digits. */
function tight(key: string): string {
  return key.replace(/ /gu, (blank, at: number) =>
    /\d/u.test(key[at - 1] ?? '') && /\d/u.test(key[at + 1] ?? '') ? blank : '',
  );
}

const length = (s: string) => [...s].length;

function computed(series: string): string {
  const key = wordsKey(series, true);
  if (!LETTER.test(key)) {
    // `300`, `010`: as it is written
    const plain = series.normalize('NFC').toLowerCase().replace(/_/gu, ' ');
    return plain.replace(/\s+/gu, ' ').replace(EDGE, '');
  }
  const t = tight(key);
  return length(t) < MIN_TIGHT ? key : t;
}

/** A library has thousands of books, but only so many series. */
const MAX_KNOWN = 50_000;
const known = new Map<string, string>();

/** The key series are grouped and filtered by; `null`: nothing is left of the name. */
export function seriesKey(series: string | null): string | null {
  if (!series) return null;
  let key = known.get(series);
  if (key === undefined) {
    key = computed(series);
    if (known.size >= MAX_KNOWN) known.clear();
    known.set(series, key);
  }
  return key === '' ? null : key;
}

function withoutUmlauts(t: string): string {
  return t.replace(/ae/gu, 'a').replace(/oe/gu, 'o').replace(/ue/gu, 'u');
}

function oneLetter(a: string, b: string): boolean {
  const digits = (s: string) => s.replace(/\D/gu, '');
  const wa = a.split(' ');
  const wb = b.split(' ');
  if (
    Math.min(length(a), length(b)) < MIN_CHANGED ||
    wa.length !== wb.length ||
    digits(a) !== digits(b)
  ) {
    return false;
  }
  const other = wa.map((w, i) => [w, wb[i]]).filter(([x, y]) => x !== y);
  if (other.length !== 1) return false;
  const [x, y] = other[0].map((w) => [...w]).sort((p, q) => p.length - q.length);
  if (x.length < MIN_WORD || y.length - x.length > 1) return false;
  let same = 0;
  while (same < x.length && x[same] === y[same]) same++;
  // `Batwoman`, `Catwoman`
  if (same === 0) return false;
  const behind = x.slice(x.length === y.length ? same + 1 : same);
  return behind.join('') === y.slice(same + 1).join('');
}

/**
 * Two series that may be one (E7): an umlaut was lost (`Ra cher`) or became a code (`Re4cher`),
 * or one letter is another one, or an `und` is missing (`Fix Foxi`). Never certain – `Atlantis`,
 * `Atlantic`.
 */
export function isNear(a: string, b: string): boolean {
  if (seriesKey(a) === seriesKey(b)) return false;
  const [ka, kb] = [wordsKey(a), wordsKey(b)];
  const [ta, tb] = [tight(ka), tight(kb)];
  if (ta === tb) return LETTER.test(ta) && (length(ta) >= MIN_TIGHT || ka === kb);
  const bare = withoutUmlauts(ta);
  if (length(bare) >= MIN_LOST && bare === withoutUmlauts(tb)) return true;
  const decode = (t: string) => t.replace(CODES, (c) => CODED[c]);
  return decode(ta) === tb || ta === decode(tb) || oneLetter(ka, kb);
}
