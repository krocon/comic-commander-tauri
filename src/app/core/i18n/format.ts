import { computed } from '@angular/core';
import { locale } from './i18n';

/**
 * Numbers, dates and sizes in the language of the UI (design 009 E4): `Intl` with the locale of
 * `i18n.ts`, reactive like the catalogs – a text built with these follows a language switch.
 */
const numbers = computed(() => new Intl.NumberFormat(locale()));
const oneDigit = computed(() => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }));
const dateTimes = computed(
  () => new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }),
);
const dates = computed(() => new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }));

/** `12,345` / `12.345`. */
export function num(n: number): string {
  return numbers().format(n);
}

export function dateTime(ms: number): string {
  return dateTimes().format(ms);
}

export function date(ms: number): string {
  return dates().format(ms);
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** A file size in binary steps with at most one decimal: `1.4 GB` / `1,4 GB`. */
export function bytes(n: number): string {
  let value = Math.max(0, n);
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${unit === 0 ? numbers().format(value) : oneDigit().format(value)} ${UNITS[unit]}`;
}
