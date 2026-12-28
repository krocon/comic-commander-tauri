import { describe, expect, it } from 'vitest';
import { ACTION_IDS, ACTION_LABELS_EN, actionDef } from '../actions/action-catalog';
import { ACTION_LABELS_DE } from '../actions/action-catalog.de';
import '../errors/fs-error-texts';
import { describeFsError } from '../errors/fs-error';
import { SETTING_SECTION } from '../../features/settings/settings-rows';
import { SETTINGS_TEXTS } from '../../features/settings/settings-texts';
import { SCHEMA, SettingKey } from '../settings/settings.models';
import '../../features/categories/categories-texts';
import { CATEGORY_TEXTS } from '../../features/category/category-texts';
import '../../features/duplicates/duplicates-texts';
import '../../features/filing/filing-texts';
import '../../features/folders/folders-texts';
import { GRID_TEXTS } from '../../features/grid/grid-texts';
import '../../features/jobs/jobs-texts';
import '../../features/menus/menus-texts';
import '../../features/reader/reader-texts';
import { bytes, dateTime, num } from './format';
import { CATALOGS, setLanguage } from './i18n';
import { problemsOf } from '../../../testing/catalog-check';
import { LANGUAGE_CODES, LANGUAGES } from './languages';
// @ts-expect-error – node module in a spec (vitest runs in node)
import { readdirSync, readFileSync, statSync } from 'node:fs';

/** Same in both languages on purpose (names, symbols, technical terms). */
const SAME = new Set([
  'Filter',
  'Zoom',
  'Version',
  'MIT',
  'Esc',
  '1:1',
  'Icon',
  'Pause',
  'ComicInfo',
  'Thumbnails',
  'Cache',
  'OK',
  'Normal',
]);

/** Functions whose text is the same in both languages (a name and numbers). */
const SAME_FUNCTIONS = new Set(['jobs.toolbar', 'category.readingInfo', 'reader.zoomIs']);

const SAMPLE_ARGS: unknown[] = [2, 'x', 3, 4, 5];

function walk(path: string, en: unknown, de: unknown, problems: string[], same: string[]): void {
  if (typeof en === 'string') {
    if (typeof de !== 'string' || (de.trim() === '' && en.trim() !== '')) {
      problems.push(`${path}: missing or empty`);
    } else if (de === en && !SAME.has(en) && /[a-z]{3}/i.test(en)) {
      same.push(`${path}: "${en}"`);
    }
  } else if (typeof en === 'function') {
    if (typeof de !== 'function') {
      problems.push(`${path}: not a function`);
      return;
    }
    if (de.length !== (en as (...a: unknown[]) => unknown).length) {
      problems.push(`${path}: ${de.length} instead of ${en.length} parameters`);
    }
    let a: unknown;
    let b: unknown;
    try {
      a = (en as (...x: unknown[]) => unknown)(...SAMPLE_ARGS);
      b = (de as (...x: unknown[]) => unknown)(...SAMPLE_ARGS);
    } catch {
      return; // the sample arguments do not fit this function's types
    }
    if (typeof a === 'string' && (typeof b !== 'string' || b === '')) {
      problems.push(`${path}(): no text`);
    } else if (
      typeof a === 'string' &&
      a === b &&
      !SAME_FUNCTIONS.has(path) &&
      /[a-z]{4}/i.test(a.replace(/\bx\b/g, ''))
    ) {
      same.push(`${path}(): "${a}"`);
    }
  } else if (en && typeof en === 'object') {
    if (!de || typeof de !== 'object') {
      problems.push(`${path}: missing object`);
      return;
    }
    const ek = Object.keys(en).sort();
    const dk = Object.keys(de).sort();
    for (const k of ek) {
      walk(
        `${path}.${k}`,
        (en as Record<string, unknown>)[k],
        (de as Record<string, unknown>)[k],
        problems,
        same,
      );
    }
    for (const k of dk.filter((k) => !ek.includes(k))) {
      problems.push(`${path}.${k}: only in German`);
    }
  }
}

/** Every `*.ts` below `dir` that is no spec. */
function sources(dir: string): string[] {
  return (readdirSync(dir) as string[]).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(path).isDirectory()) return sources(path);
    return name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('translation catalogs (design 009 E4)', () => {
  it('every catalog file of the app is registered', () => {
    const files = sources('src/app').filter((f) => /-texts\.ts$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(9);
    for (const f of files) {
      expect(readFileSync(f, 'utf8'), f).toContain('translatable(');
    }
    // + the actions
    expect(CATALOGS.size).toBeGreaterThanOrEqual(files.length + 1);
  });

  it('German has every key of English, with the same signatures, and translates the texts', () => {
    const problems: string[] = [];
    const same: string[] = [];
    for (const [name, { en, tr }] of CATALOGS) {
      if (name.startsWith('test.') || name === 'actions') continue;
      walk(name, en, tr['de'], problems, same);
    }
    expect(problems).toEqual([]);
    expect(same).toEqual([]);
  });

  describe.each(LANGUAGE_CODES.filter((c) => LANGUAGES[c].load))('%s', (code) => {
    it('has every text, with its names, numbers and plural forms', async () => {
      const all = (await LANGUAGES[code].load!()).default as unknown as Record<string, object>;
      // numbers as this language writes them
      await setLanguage(code);
      expect(problemsOf(code, all)).toEqual([]);
    });
  });

  it('every action has a German label', () => {
    expect(ACTION_IDS.length).toBeGreaterThan(90);
    for (const id of ACTION_IDS) {
      expect(ACTION_LABELS_DE[id], id).toBeTruthy();
    }
    const untranslated = ACTION_IDS.filter(
      (id) => ACTION_LABELS_DE[id] === ACTION_LABELS_EN[id] && !SAME.has(ACTION_LABELS_EN[id]),
    );
    expect(untranslated).toEqual([]);
    expect(Object.keys(ACTION_LABELS_DE).filter((id) => !ACTION_IDS.includes(id))).toEqual([]);
  });

  it('every setting with a row has a label, a hint entry and texts for its options', () => {
    const t = SETTINGS_TEXTS;
    for (const key of Object.keys(SETTING_SECTION) as SettingKey[]) {
      expect((t.labels as Record<string, string>)[key], key).toBeTruthy();
      expect(key in t.hints, key).toBe(true);
      const spec = SCHEMA[key];
      if (spec.type === 'enum') {
        const options = (t.options as Record<string, Record<string, string>>)[key];
        // a language goes by its own name
        const values = key === 'general.language' ? ['system'] : [...spec.values];
        expect(Object.keys(options ?? {}).sort(), key).toEqual(values.sort());
      }
    }
  });

  it('the UI follows the language without a reload: texts, actions, errors, numbers, dates', () => {
    const settings = actionDef('app.settings')!;
    expect(settings.label).toBe('Settings…');
    expect(GRID_TEXTS.filterCount(1234, 56789)).toBe('1,234 / 56,789');
    expect(describeFsError({ code: 'archive_encrypted', message: '' })).toBe(
      'The book is encrypted.',
    );
    expect(CATEGORY_TEXTS.books(1234)).toBe('1,234 books');
    expect(bytes(1536)).toBe('1.5 KB');
    setLanguage('de');
    expect(settings.label).toBe('Einstellungen …');
    expect(GRID_TEXTS.filterCount(1234, 56789)).toBe('1.234 / 56.789');
    expect(GRID_TEXTS.looks.shelf).toBe('Regal');
    expect(describeFsError({ code: 'archive_encrypted', message: '' })).toBe(
      'Das Buch ist verschlüsselt.',
    );
    expect(describeFsError({ code: 'nonsense' as never, message: '' })).toBe(
      'Etwas ist schiefgegangen.',
    );
    expect(CATEGORY_TEXTS.books(1)).toBe('1 Buch');
    expect(CATEGORY_TEXTS.books(1234)).toBe('1.234 Bücher');
    expect(num(1234.5)).toBe('1.234,5');
    expect(bytes(1536)).toBe('1,5 KB');
    expect(bytes(3 * 1024 ** 3)).toBe('3 GB');
    // 3 March 2021, 14:05 local time: day before month, 24 hours
    expect(dateTime(new Date(2021, 2, 3, 14, 5).getTime())).toMatch(/03\.03\.2021, 14:05/);
    setLanguage('en');
    expect(settings.label).toBe('Settings…');
  });

  it('no component or template carries its own user-facing text', () => {
    // texts live in the catalogs; what a template shows comes through `t.` (or a store)
    const offenders: string[] = [];
    const files = [
      ...sources('src/app').filter((f) => !/-texts(\.de)?\.ts$/.test(f) && !/\.de\.ts$/.test(f)),
      ...(function html(dir: string): string[] {
        return (readdirSync(dir) as string[]).flatMap((name) => {
          const path = `${dir}/${name}`;
          if (statSync(path).isDirectory()) return html(path);
          return name.endsWith('.html') ? [path] : [];
        });
      })('src/app'),
    ];
    for (const f of files) {
      const text: string = readFileSync(f, 'utf8');
      // text nodes of templates: `>Some words<` (two words or more, not an interpolation)
      for (const m of text.matchAll(/>\s*([A-Z][a-z]+(?: [A-Za-z]+)+[.…!?]?)\s*</g)) {
        offenders.push(`${f}: "${m[1]}"`);
      }
      // literal attributes a user reads or hears
      for (const m of text.matchAll(
        /\s(?:aria-label|title|placeholder|alt)="([A-Z][a-z]+[^"{]*)"/g,
      )) {
        offenders.push(`${f}: ${m[0].trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
