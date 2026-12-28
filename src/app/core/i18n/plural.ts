import { num } from './format';
import { Language } from './languages';

/** The forms of a phrase with a number; `#` is the number. A form not given: `other`. */
export type PluralForms = Readonly<
  { other: string } & Partial<Record<Exclude<Intl.LDMLPluralRule, 'other'>, string>>
>;

export interface PluralTexts {
  /** The form for `count`, with the number in it: `pick(3, { one: '# book', other: '# books' })`. */
  pick(count: number, forms: PluralForms): string;
}

/** The plural forms of a language (CLDR, by `Intl`) – for the catalogs in `texts/`. */
export function forLanguage(lang: Language): PluralTexts {
  const rules = new Intl.PluralRules(lang === 'cnr' ? 'sr-Latn' : lang);
  return {
    pick: (count, forms) =>
      (forms[rules.select(count)] ?? forms.other).replaceAll('#', () => num(count)),
  };
}
