import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { AboutApi, BackendAboutApi } from './core/about/about-api';
import { BackendCategoriesApi, CategoriesApi } from './core/categories/categories-api';
import { BackendScanApi, ScanApi } from './core/scan/scan-api';
import { BackendCoversApi, CoversApi } from './core/covers/covers-api';
import { BackendBooksApi, BooksApi } from './core/books/books-api';
import { BackendReaderApi, ReaderApi } from './core/reader/reader-api';
import { BackendJobsApi, JobsApi } from './core/jobs/jobs-api';
import { BackendSettingsApi, SettingsApi } from './core/settings/settings-api';

/**
 * Zoneless (Angular 22 default, no zone.js). Every backend facade is bound here; tests
 * replace them with the fakes from `src/testing/`. The same facades serve the desktop app and
 * the browser (design 016 E6): `core/backend/` picks the transport.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: CategoriesApi, useClass: BackendCategoriesApi },
    { provide: ScanApi, useClass: BackendScanApi },
    { provide: CoversApi, useClass: BackendCoversApi },
    { provide: BooksApi, useClass: BackendBooksApi },
    { provide: ReaderApi, useClass: BackendReaderApi },
    { provide: JobsApi, useClass: BackendJobsApi },
    { provide: AboutApi, useClass: BackendAboutApi },
    { provide: SettingsApi, useClass: BackendSettingsApi },
  ],
};
