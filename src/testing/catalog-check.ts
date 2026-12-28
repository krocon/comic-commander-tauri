import { num } from '../app/core/i18n/format';
import { CATALOGS } from '../app/core/i18n/i18n';
import { Language } from '../app/core/i18n/languages';

/** Checks the texts of a language against the English ones (only for tests). */
type Fn = (...args: unknown[]) => unknown;

/** Numbers that meet every plural rule of the languages of the app. */
const COUNTS = [0, 1, 2, 3, 5, 7, 11, 20, 21, 22, 100, 1000000];
const NAMES = ['Qxa', 'Qxb', 'Qxc', 'Qxd', 'Qxe'];

/** Arguments the English text of `f` makes sense with: of every mix of numbers and names. */
function argsFor(f: Fn, count: number): unknown[] | null {
  for (let mix = 0; mix < 2 ** f.length; mix++) {
    const args = Array.from({ length: f.length }, (_, i) =>
      (mix >> i) & 1 ? NAMES[i] : count + i * 30,
    );
    try {
      const text = f(...args);
      if (typeof text === 'string' && text && !/NaN|undefined|\[object|Invalid/.test(text)) {
        return args;
      }
    } catch {
      // not these
    }
  }
  return null;
}

/**
 * What is wrong with the texts of a language: a missing one, an empty one, one that lost a name
 * or a number, a plural form that is not there. `texts` collects all of them.
 */
function check(path: string, en: unknown, tr: unknown, problems: string[], texts: Pair[]): void {
  if (typeof en === 'string') {
    if (typeof tr !== 'string') problems.push(`${path}: missing`);
    else if (!tr.trim() !== !en.trim()) problems.push(`${path}: empty or not`);
    else texts.push([path, en, tr]);
    return;
  }
  if (typeof en === 'function') {
    if (typeof tr !== 'function') {
      problems.push(`${path}: not a function`);
      return;
    }
    for (const count of COUNTS) {
      const args = argsFor(en as Fn, count);
      if (!args) continue;
      const a = (en as Fn)(...args) as string;
      const b = (tr as Fn)(...args);
      if (typeof b !== 'string' || !b.trim() || /NaN|undefined|\[object|#/.test(b)) {
        problems.push(`${path}(${args}): ${String(b)}`);
        continue;
      }
      for (const arg of args) {
        const shown = typeof arg === 'number' ? num(arg) : String(arg);
        // „1 book“ may be „one book“, and nobody writes „0 of 0“ everywhere
        if (arg === 0 || arg === 1 || arg === 2) continue;
        if (a.includes(shown) && !b.includes(shown)) {
          problems.push(`${path}(${args}): lost ${shown} – ${b}`);
        }
      }
      if (count === 5) texts.push([path, a, b]);
    }
    return;
  }
  if (en && typeof en === 'object') {
    if (!tr || typeof tr !== 'object') {
      problems.push(`${path}: missing`);
      return;
    }
    const of = (x: object, k: string) => (x as Record<string, unknown>)[k];
    for (const k of Object.keys(en)) check(`${path}.${k}`, of(en, k), of(tr, k), problems, texts);
    for (const k of Object.keys(tr).filter((k) => !(k in en))) {
      problems.push(`${path}.${k}: not in English`);
    }
  }
}
type Pair = readonly [path: string, en: string, tr: string];

const CYRILLIC = ['be', 'bg', 'mk', 'ru', 'sr', 'uk'];

/**
 * Everything that is wrong with the texts of `code`, `[]` if nothing is. The language must be
 * the current one: numbers are looked for as it writes them.
 */
export function problemsOf(code: Language, all: Readonly<Record<string, object>>): string[] {
  const problems: string[] = [];
  const texts: Pair[] = [];
  for (const [name, { en }] of CATALOGS) {
    if (!name.startsWith('test.')) check(name, en, all[name], problems, texts);
  }
  // `relativeTime()` speaks only English and German: a language says „3 min ago“ itself
  const { updated } = all['category'] as { updated?: (ms: number, now: number) => string };
  for (const age of [5_000, 3 * 60_000, 2 * 3_600_000]) {
    const text = updated?.(0, age) ?? '';
    if (/just now|\bago\b/.test(text)) problems.push(`category.updated: still English: ${text}`);
  }
  const words = texts.filter(([, en]) => /[a-z]{4}/i.test(en.replace(/Comic Commander/g, '')));
  // a few technical terms are the same everywhere
  const same = words.filter(([, en, tr]) => en === tr);
  if (same.length > words.length * 0.06) {
    problems.push(...same.map(([path, en]) => `${path}: still English: ${en}`));
  }
  // the script of the language, and only names in another one
  const script = CYRILLIC.includes(code)
    ? /\p{Script=Cyrillic}/u
    : code === 'el'
      ? /\p{Script=Greek}/u
      : null;
  const wrong = words.filter(([, , tr]) =>
    script ? !script.test(tr) : /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(tr),
  );
  if (wrong.length > (script ? words.length * 0.04 : 0)) {
    problems.push(...wrong.map(([path, , tr]) => `${path}: wrong script: ${tr}`));
  }
  return problems;
}
