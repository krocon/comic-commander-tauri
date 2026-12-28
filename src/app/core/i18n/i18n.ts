import { computed, signal } from '@angular/core';
import { Language, LANGUAGE_CODES, LANGUAGES, matchLanguage } from './languages';

/**
 * Runtime i18n without a library (design 015 E5). English is the source; a
 * catalog is a typed object of strings and functions. {@link translatable}
 * returns a proxy that reads the language signal on every access – templates and
 * `computed`s follow a language switch without a reload, and components keep
 * `readonly t = XX_TEXTS`.
 */
export type { Language } from './languages';

/** Same keys and signatures as the English catalog, strings widened. */
export type Translation<T> = T extends (...args: infer A) => infer R
  ? (...args: A) => Translation<R>
  : T extends string
    ? string
    : T extends readonly (infer E)[]
      ? readonly Translation<E>[]
      : T extends object
        ? { readonly [K in keyof T]: Translation<T[K]> }
        : T;

const current = signal<Language>('en');

/** The UI language (reactive). */
export const language = current.asReadonly();

/** The texts of the languages that were loaded, by catalog. */
const loaded = new Map<Language, Readonly<Record<string, object>>>();
let wanted: Language = 'en';

/**
 * Switches the UI – at once if the texts are there, else as soon as they are: until then the
 * old language stays, and it stays for good if they cannot be loaded. The last call wins.
 */
export async function setLanguage(lang: Language): Promise<void> {
  wanted = lang;
  const load = LANGUAGES[lang].load;
  if (load && !loaded.has(lang)) {
    try {
      loaded.set(lang, (await load()).default as unknown as Record<string, object>);
    } catch {
      return; // the server is gone, or has a newer version of the app
    }
    if (wanted !== lang) return;
  }
  current.set(lang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

/** The language of the last session, or of the system: known before the settings are read. */
export const LANGUAGE_HINT_KEY = 'cc.language';

export function languageHint(hint: string | null | undefined): Language {
  return LANGUAGE_CODES.find((code) => code === hint) ?? systemLanguage();
}

function systemLocales(): readonly string[] {
  if (typeof navigator === 'undefined') {
    return [];
  }
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

/** The language of the system: the first preferred one that the app speaks, else English. */
export function systemLanguage(locales: readonly string[] = systemLocales()): Language {
  for (const tag of locales) {
    const match = matchLanguage(tag);
    if (match) return match;
  }
  return 'en';
}

/** What `Intl` calls a language whose code it does not know, or that has two scripts. */
const TAGS: Partial<Record<Language, readonly [base: string, region: string]>> = {
  cnr: ['sr-Latn', 'ME'],
  sr: ['sr-Cyrl', 'RS'],
  'sr-Latn': ['sr-Latn', 'RS'],
};

/**
 * Chromium leaves out the numbers and dates of some languages and would show those of the
 * system instead. These write them the same way – dates in digits then, see `format.ts`.
 */
const NEIGHBOURS: Partial<Record<Language, string>> = {
  be: 'uk-UA',
  bs: 'hr-HR',
  cy: 'en-GB',
  eu: 'es-ES',
  ga: 'en-IE',
  gl: 'es-ES',
  is: 'da-DK',
  lb: 'de-LU',
  mk: 'de-DE',
  mt: 'en-GB',
  sq: 'fr-FR',
};

/**
 * Locale for `Intl` (dates, numbers, plurals): the system locale if it is in the UI
 * language (keeps the region: `de-AT`, `en-GB`), else the UI language with the
 * system's region (`en-DE`: English words, German date order), else the language –
 * or a neighbour if `Intl` does not know it.
 */
export function localeFor(
  lang: Language,
  locales: readonly string[] = systemLocales(),
  known: (tag: string) => boolean = supported,
): string {
  const sys = locales[0] ?? '';
  if (matchLanguage(sys) === lang && known(sys)) {
    return sys;
  }
  const [base, home] = TAGS[lang] ?? [lang, ''];
  const region = sys.split('-').find((p, i) => i > 0 && /^[A-Za-z]{2}$/.test(p)) ?? home;
  const mixed = region ? `${base}-${region.toUpperCase()}` : base;
  const own = [mixed, base].find((tag) => known(tag));
  return own ?? NEIGHBOURS[lang] ?? base;
}

function supported(tag: string): boolean {
  try {
    if (Intl.DateTimeFormat.supportedLocalesOf([tag]).length === 0) return false;
    // Chromium says yes to Bosnian – and then calls January „M01“
    return !/^M\d/.test(new Intl.DateTimeFormat(tag, { month: 'short' }).format(0));
  } catch {
    return false;
  }
}

/** The `Intl` locale of the current language (reactive). */
export const locale = computed(() => localeFor(current()));
/** It is the one of a neighbour: its words for the months would be foreign. */
export const borrowed = computed(() => locale() === NEIGHBOURS[current()]);

/** All catalogs (completeness test). */
export const CATALOGS = new Map<
  string,
  { readonly en: object; readonly tr: Readonly<Record<string, object>> }
>();
/** Phrase books keyed by the English text (long label lists, e.g. colour tokens). */
export const PHRASEBOOKS = new Map<
  string,
  Readonly<Record<string, Readonly<Record<string, string>>>>
>();

/**
 * A catalog that follows the language. A key missing in a translation (never with
 * the types, but e.g. in a hot-reloaded partial file) falls back to English.
 */
export function translatable<T extends object>(
  name: string,
  en: T,
  tr: { readonly de: Translation<T> },
): Translation<T> {
  CATALOGS.set(name, { en, tr: tr as Record<string, object> });
  return new Proxy(en, {
    get(target, prop, receiver) {
      const lang = current();
      if (lang !== 'en') {
        const all = lang === 'de' ? tr.de : loaded.get(lang)?.[name];
        const cat = all as Record<PropertyKey, unknown> | undefined;
        if (cat && prop in cat) {
          return cat[prop];
        }
      }
      return Reflect.get(target, prop, receiver);
    },
  }) as unknown as Translation<T>;
}

/** Translates an English text through a phrase book (reactive); unknown texts stay English. */
export function phrasebook(
  name: string,
  tr: { readonly de: Readonly<Record<string, string>> },
): (en: string) => string {
  PHRASEBOOKS.set(name, tr);
  return (en) => {
    const lang = current();
    return lang === 'de' ? (tr.de[en] ?? en) : en;
  };
}
