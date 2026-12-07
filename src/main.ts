import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { applyThemeHint } from './app/core/theme/theme.service';

// the colour scheme of the last session, before the first paint of the app (design 009 E1)
function deviceStore(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // blocked site data
  }
}
applyThemeHint(document, deviceStore());

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
