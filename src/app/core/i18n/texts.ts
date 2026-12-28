import type { ErrorTextsEn } from '../errors/fs-error-texts';
import type { SettingsTextsEn } from '../../features/settings/settings-texts';
import type { CategoryTextsEn } from '../../features/category/category-texts';
import type { GridTextsEn } from '../../features/grid/grid-texts';
import type { ReaderTextsEn } from '../../features/reader/reader-texts';
import type { MenusTextsEn } from '../../features/menus/menus-texts';
import type { CategoriesTextsEn } from '../../features/categories/categories-texts';
import type { FoldersTextsEn } from '../../features/folders/folders-texts';
import type { JobsTextsEn } from '../../features/jobs/jobs-texts';
import type { FilingTextsEn } from '../../features/filing/filing-texts';
import type { DuplicatesTextsEn } from '../../features/duplicates/duplicates-texts';
import type { Translation } from './i18n';

/**
 * All texts of the app in one language: the catalogs by name. The files in `texts/` hold one of
 * these each; the types see to it that no text is missing, `catalogs.spec.ts` checks the rest.
 */
export interface Texts {
  /** Labels by action id. */
  actions: Readonly<Record<string, string>>;
  errors: Translation<ErrorTextsEn>;
  settings: Translation<SettingsTextsEn>;
  category: Translation<CategoryTextsEn>;
  grid: Translation<GridTextsEn>;
  reader: Translation<ReaderTextsEn>;
  menus: Translation<MenusTextsEn>;
  categories: Translation<CategoriesTextsEn>;
  folders: Translation<FoldersTextsEn>;
  jobs: Translation<JobsTextsEn>;
  filing: Translation<FilingTextsEn>;
  duplicates: Translation<DuplicatesTextsEn>;
}
