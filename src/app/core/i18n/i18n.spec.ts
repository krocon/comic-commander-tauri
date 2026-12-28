import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { language, localeFor, phrasebook, setLanguage, systemLanguage, translatable } from './i18n';
import { Language, LANGUAGE_CODES, LANGUAGES, matchLanguage } from './languages';
import { forLanguage } from './plural';
import { computed } from '@angular/core';

/**
 * A language no other spec knows: the spec files share this module, and what one of them loaded
 * is there for the next.
 */
let made = 0;
function newLanguage(load: () => Promise<{ default: object }>): Language {
  const code = `x-test-${++made}`;
  Object.assign(LANGUAGES, { [code]: { name: code, locale: 'en-GB', load } });
  onTestFinished(() => void delete (LANGUAGES as Record<string, unknown>)[code]);
  return code as Language;
}

describe('i18n', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    void setLanguage('en');
  });

  it('follows the language signal, functions included', () => {
    const t = translatable(
      'test.a',
      { hi: 'Hello', n: (k: number) => `${k} files`, sub: { x: 'X' } },
      { de: { hi: 'Hallo', n: (k: number) => `${k} Dateien`, sub: { x: 'Ix' } } },
    );
    const c = computed(() => t.hi);
    expect(c()).toBe('Hello');
    setLanguage('de');
    expect(language()).toBe('de');
    expect(c()).toBe('Hallo');
    expect(t.n(3)).toBe('3 Dateien');
    expect(t.sub.x).toBe('Ix');
  });

  it('falls back to English for a missing key', () => {
    const t = translatable('test.b', { a: 'A', b: 'B' }, { de: { a: 'Ä' } as never });
    setLanguage('de');
    expect(t.a).toBe('Ä');
    expect(t.b).toBe('B');
  });

  it('phrase books translate by the English text', () => {
    const tr = phrasebook('test.c', { de: { Red: 'Rot' } });
    setLanguage('de');
    expect(tr('Red')).toBe('Rot');
    expect(tr('Blue')).toBe('Blue');
  });

  it('takes the first language of the system that the app speaks', () => {
    expect(systemLanguage(['de-AT', 'en'])).toBe('de');
    expect(systemLanguage(['en-GB'])).toBe('en');
    expect(systemLanguage(['fr-FR'])).toBe('fr');
    expect(systemLanguage(['ja-JP', 'zh', 'uk-UA', 'en'])).toBe('uk');
    expect(systemLanguage(['ja-JP'])).toBe('en');
    expect(systemLanguage([])).toBe('en');
  });

  it('finds the language of a tag, by its alias, too', () => {
    const all = {
      'de-CH': 'de',
      pt_BR: 'pt',
      no: 'nb',
      'nn-NO': 'nb',
      mo: 'ro',
      sh: 'sr-Latn',
      'sr-Latn-RS': 'sr-Latn',
      'sr-Cyrl-RS': 'sr',
      'sr-ME': 'cnr',
      'sr-Latn-ME': 'cnr',
      'sr-Cyrl-ME': 'cnr',
      'SR-LATN': 'sr-Latn',
      ja: undefined,
      '': undefined,
    };
    for (const [tag, code] of Object.entries(all)) expect(matchLanguage(tag), tag).toBe(code);
  });

  it('locales for Intl', () => {
    expect(localeFor('de', ['de-AT'])).toBe('de-AT');
    expect(localeFor('en', ['de-DE'])).toBe('en-DE');
    expect(localeFor('de', ['en-US'])).toBe('de-US');
    expect(localeFor('de', [])).toBe('de');
    // Serbian in one script is no locale for the other one
    expect(localeFor('sr', ['sr-Latn-RS'])).toBe('sr-Cyrl-RS');
    expect(localeFor('sr-Latn', ['sr-RS'])).toBe('sr-Latn-RS');
    expect(localeFor('cnr', [])).toBe('sr-Latn-ME');
    for (const code of LANGUAGE_CODES) {
      expect(() => new Intl.NumberFormat(localeFor(code, ['de-DE'])), code).not.toThrow();
    }
  });

  it('a language Intl has no words for borrows the numbers of a neighbour', () => {
    const none = (tag: string) => !/^(ga|bs)/.test(tag);
    expect(localeFor('ga', ['ga-IE'], none)).toBe('en-IE');
    expect(localeFor('bs', ['de-DE'], none)).toBe('hr-HR');
    expect(localeFor('fr', ['fr-CH'], none)).toBe('fr-CH');
  });

  it('loads a language before it shows it', async () => {
    const t = translatable('test.d', { hi: 'Hello' }, { de: { hi: 'Hallo' } });
    let give: (texts: object) => void = () => undefined;
    const load = vi.fn(
      () => new Promise<{ default: object }>((r) => (give = (x) => r({ default: x }))),
    );
    const nl = newLanguage(load);
    const done = setLanguage(nl);
    expect([language(), t.hi]).toEqual(['en', 'Hello']);
    give({ 'test.d': { hi: 'Hallo daar' } });
    await done;
    expect([language(), t.hi, document.documentElement.lang]).toEqual([nl, 'Hallo daar', nl]);
    // once is enough
    setLanguage('en');
    setLanguage(nl);
    expect([language(), load.mock.calls.length]).toEqual([nl, 1]);
  });

  it('the last choice wins; a language that cannot be loaded changes nothing', async () => {
    let give: (texts: object) => void = () => undefined;
    const late = setLanguage(
      newLanguage(() => new Promise((r) => (give = (x) => r({ default: x })))),
    );
    setLanguage('de');
    give({});
    await late;
    expect(language()).toBe('de');
    await setLanguage(newLanguage(() => Promise.reject(new Error('offline'))));
    expect(language()).toBe('de');
  });

  it('plural forms by the rules of the language of the text', () => {
    const forms = { one: '# kniha', few: '# knihy', many: '# knihy', other: '# knih' };
    const books = forLanguage('cs').pick;
    expect([1, 3, 5].map((n) => books(n, forms))).toEqual(['1 kniha', '3 knihy', '5 knih']);
    // a form that is not given: the general one
    expect(forLanguage('ru').pick(3, { one: '# x', other: '# y' })).toBe('3 y');
    // a number as the language of the UI writes it
    setLanguage('de');
    expect(forLanguage('de').pick(1234, { one: '# Buch', other: '# Bücher' })).toBe('1.234 Bücher');
  });
});
