import { afterEach, beforeEach } from 'vitest';
import { setLanguage } from './app/core/i18n/i18n';

/**
 * Vitest setup (jsdom): what the GuiExpert Table needs and jsdom lacks (files-and-folders G11),
 * and a clean slate for what outlives a test (design 009): `localStorage` – in jsdom the app is
 * a browser, so the settings of the device live there – and the language of the catalogs.
 * Only for tests – never imported by app code.
 */
beforeEach(() => {
  try {
    globalThis.localStorage?.clear();
  } catch {
    // no storage in this environment
  }
});
afterEach(() => setLanguage('en'));

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe = (): void => undefined;
    unobserve = (): void => undefined;
    disconnect = (): void => undefined;
  } as unknown as typeof ResizeObserver;
}
