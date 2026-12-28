import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { LANGUAGE_HINT_KEY, languageHint, setLanguage } from './app/core/i18n/i18n';
import { applyThemeHint } from './app/core/theme/theme.service';

// the colour scheme of the last session, before the first paint of the app (design 009 E1)
function deviceStore(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // blocked site data
  }
}
const device = deviceStore();
applyThemeHint(document, device);

// … and its language: no English in between while the settings are read
function languageOfLastSession(): string | null {
  try {
    return device?.getItem(LANGUAGE_HINT_KEY) ?? null;
  } catch {
    return null;
  }
}

setLanguage(languageHint(languageOfLastSession()))
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
