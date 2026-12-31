/**
 * The filter of the cover grid (design 004, legacy §6): words separated by spaces, `+word` must
 * occur, `-word` must not occur, the other words: at least one of them (OR). Without case and
 * with NFC = NFD ({@link searchKey}, `filterKey()` of `book-order.ts` for the books). A lone `+` or `-` is ignored.
 *
 * Deviation from the template: only the leading `+`/`-` is removed – the template removed every
 * `-` in a NOT word (`-spider-man` looked for `spiderman`).
 *
 * Design 011 E8: field terms `series:`, `year:`, `writer:`, `publisher:` (with `+`/`-` like
 * words, values with spaces in `"…"`), matched against `bookInfo()`. `year:` takes `2015` or
 * `2010-2015`. Unknown fields, an empty value or a year that is none stay plain words (searched
 * in the path as before) – old filters keep working.
 *
 * Design 019: `'…'` or `"…"` at the beginning of a term is a phrase: its words (letters and
 * digits, everything else separates) one right after the other in the path, whole words. While
 * the quote is open the last one may be the beginning of a word.
 *
 * Umlauts and their spelling without a German keyboard are the same, in both directions:
 * `göttin` finds `Goettin` ({@link searchKey}, on the filter and on what it is looked for in).
 */
import { seriesKey } from './series-key';

export type FieldName = 'series' | 'year' | 'writer' | 'publisher';

export interface FieldTerm {
  field: FieldName;
  /** `series`: a series key without blanks; `writer`/`publisher`: the value – as `searchKey()`. */
  text: string;
  /** `year`: the range. */
  from: number;
  to: number;
}

export interface ParsedFilter {
  ors: string[];
  musts: string[];
  nots: string[];
  orFields: FieldTerm[];
  mustFields: FieldTerm[];
  notFields: FieldTerm[];
  /** Phrases as they are looked for in a `wordKey()`. */
  orPhrases: string[];
  mustPhrases: string[];
  notPhrases: string[];
}

/** What a field term is matched against (`bookInfo()` of the book). */
export interface FieldValues {
  seriesKey: string | null;
  year: number | null;
  writer: string | null;
  publisher: string | null;
}

const FIELD = /^(series|year|writer|publisher):(.*)$/u;
const FIELD_NAME = /(?:series|year|writer|publisher):/uy;
const BLANK = /\s/u;
/** Straight quotes and those a system puts in while typing. */
const SINGLE = "'‚‘’";
const DOUBLE = '"„“”«»';
const WORD = /[\p{L}\p{N}\p{M}]+/gu;

const UMLAUT = /[äöüß]/gu;
const SPELLED: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/** How the filter reads a text: NFC, lower case, umlauts spelled out. */
export function searchKey(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(UMLAUT, (c) => SPELLED[c]);
}

/**
 * The filter for one series (menu „Filter series“): its name as a phrase, `"Die Göttin"` – or
 * `series:"…"` when the path of a volume does not say it (ComicInfo). `words`: the `wordKey()` of
 * every volume.
 */
export function seriesFilter(series: string, words: readonly string[]): string {
  const name = series.replace(/"/gu, ' ').replace(/\s+/gu, ' ').trim();
  const phrase = wordKey(searchKey(name));
  const said = phrase.trim() !== '' && words.every((w) => w.includes(phrase));
  return said ? `"${name}"` : `series:"${name}"`;
}

/** The words of a filter key, one blank between and around them: a phrase is one `includes()`. */
export function wordKey(key: string): string {
  return ` ${(key.match(WORD) ?? []).join(' ')} `;
}

/** Where the quote opened at `open` closes; the length of the text = it is still open. */
function closing(text: string, open: number, inField: boolean): number {
  const quote = text[open];
  const kind = SINGLE.includes(quote) ? SINGLE : DOUBLE;
  const straight = quote === kind[0];
  const find = (quotes: string, blankAfter: boolean): number => {
    for (let i = open + 1; i < text.length; i++) {
      if (!quotes.includes(text[i])) continue;
      if (!blankAfter || i + 1 === text.length || BLANK.test(text[i + 1])) return i;
    }
    return -1;
  };
  // `series:"…"` is what „filter series“ writes: other quotes belong to the name
  if (inField && quote === '"') {
    const end = find(quote, false);
    return end < 0 ? text.length : end;
  }
  let end = straight ? find(quote, true) : -1;
  if (end < 0) end = find(kind, true);
  return end < 0 ? text.length : end;
}

/** What `matchesFilter()` looks for in a `wordKey()`; `null`: no word in it. */
function phraseOf(content: string, open: boolean): string | null {
  const words = wordKey(content);
  if (!words.trim()) return null;
  // still typing the last word: it may be the beginning of one
  const last = content.slice(-1);
  return open && last.match(WORD) ? words.slice(0, -1) : words;
}

function withoutBlanks(key: string): string {
  return key.replace(/ /gu, '');
}

/** `quoted`: the value without its quotes. */
function fieldTerm(body: string, quoted: string | null): FieldTerm | null {
  const m = FIELD.exec(body);
  if (!m) return null;
  const value = (quoted ?? m[2]).trim();
  if (!value) return null;
  const field = m[1] as FieldName;
  if (field === 'year') {
    const y = /^(\d{4})(?:-(\d{4}))?$/u.exec(value);
    if (!y) return null;
    const a = Number(y[1]);
    const b = y[2] ? Number(y[2]) : a;
    return { field, text: '', from: Math.min(a, b), to: Math.max(a, b) };
  }
  // a key has blanks only where it is short or between digits: a part of a name knows neither
  const text = field === 'series' ? withoutBlanks(seriesKey(value) ?? '') : value;
  return text ? { field, text, from: 0, to: 0 } : null;
}

function pick<T>(sign: string, or: T, must: T, not: T): T {
  return sign === '+' ? must : sign === '-' ? not : or;
}

export function parseFilter(text: string): ParsedFilter {
  const f: ParsedFilter = {
    ors: [],
    musts: [],
    nots: [],
    orFields: [],
    mustFields: [],
    notFields: [],
    orPhrases: [],
    mustPhrases: [],
    notPhrases: [],
  };
  const t = searchKey(text);
  let i = 0;
  while (i < t.length) {
    if (BLANK.test(t[i])) {
      i++;
      continue;
    }
    const sign = t[i] === '+' || t[i] === '-' ? t[i] : '';
    i += sign.length;
    if (i < t.length && (SINGLE + DOUBLE).includes(t[i])) {
      const end = closing(t, i, false);
      const phrase = phraseOf(t.slice(i + 1, end), end === t.length);
      if (phrase) pick(sign, f.orPhrases, f.mustPhrases, f.notPhrases).push(phrase);
      i = end + 1;
      continue;
    }
    const from = i;
    let quoted: string | null = null;
    FIELD_NAME.lastIndex = i;
    const name = FIELD_NAME.exec(t);
    const quote = i + (name?.[0].length ?? 0);
    if (name && quote < t.length && (SINGLE + DOUBLE).includes(t[quote])) {
      const end = closing(t, quote, true);
      quoted = t.slice(quote + 1, end);
      i = Math.min(end + 1, t.length);
    } else {
      while (i < t.length && !BLANK.test(t[i])) i++;
    }
    const body = t.slice(from, i);
    // a lone `+` or `-`
    if (!body) continue;
    const term = fieldTerm(body, quoted);
    if (term) pick(sign, f.orFields, f.mustFields, f.notFields).push(term);
    else pick(sign, f.ors, f.musts, f.nots).push(body);
  }
  return f;
}

export function isEmptyFilter(f: ParsedFilter): boolean {
  return (
    !f.ors.length &&
    !f.musts.length &&
    !f.nots.length &&
    !f.orFields.length &&
    !f.mustFields.length &&
    !f.notFields.length &&
    !hasPhrases(f)
  );
}

/** Does the filter use field terms (then the grid needs `bookInfo()`)? */
export function hasFieldTerms(f: ParsedFilter): boolean {
  return f.orFields.length > 0 || f.mustFields.length > 0 || f.notFields.length > 0;
}

/** Does the filter use phrases (then the grid needs `wordKey()`)? */
export function hasPhrases(f: ParsedFilter): boolean {
  return f.orPhrases.length > 0 || f.mustPhrases.length > 0 || f.notPhrases.length > 0;
}

function fieldMatches(t: FieldTerm, v: FieldValues | null): boolean {
  if (!v) return false;
  switch (t.field) {
    case 'series':
      return v.seriesKey !== null && withoutBlanks(v.seriesKey).includes(t.text);
    case 'year':
      return v.year !== null && v.year >= t.from && v.year <= t.to;
    case 'writer':
      return v.writer !== null && searchKey(v.writer).includes(t.text);
    case 'publisher':
      return v.publisher !== null && searchKey(v.publisher).includes(t.text);
  }
}

/**
 * `key`: `filterKey()` of the book; `values`: the book's fields, `words`: its `wordKey()` –
 * both asked only when needed.
 */
export function matchesFilter(
  key: string,
  f: ParsedFilter,
  values?: () => FieldValues | null,
  words?: () => string,
): boolean {
  let v: FieldValues | null | undefined;
  const get = () => (v === undefined ? (v = values?.() ?? null) : v);
  const inWords = (phrase: string) => words !== undefined && words().includes(phrase);
  if (f.ors.length || f.orFields.length || f.orPhrases.length) {
    const any =
      f.ors.some((w) => key.includes(w)) ||
      f.orPhrases.some(inWords) ||
      f.orFields.some((t) => fieldMatches(t, get()));
    if (!any) return false;
  }
  for (const w of f.musts) if (!key.includes(w)) return false;
  for (const w of f.nots) if (key.includes(w)) return false;
  for (const p of f.mustPhrases) if (!inWords(p)) return false;
  for (const p of f.notPhrases) if (inWords(p)) return false;
  for (const t of f.mustFields) if (!fieldMatches(t, get())) return false;
  for (const t of f.notFields) if (fieldMatches(t, get())) return false;
  return true;
}
