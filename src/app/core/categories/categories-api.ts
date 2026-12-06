import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { call } from '../backend/call';
import { HOST } from '../backend/host';
import { FsError } from '../errors/fs-error';
import {
  CategoriesConfig,
  CategoriesLoaded,
  FolderListing,
  LegacyImport,
} from './categories.models';

/** Largest old config read in the browser (Rust `legacy_import::MAX_BYTES`). */
export const MAX_IMPORT_BYTES = 1 << 20;

/** Typed facade of the category commands; tests bind `FakeCategoriesApi`. */
export abstract class CategoriesApi {
  abstract load(): Promise<CategoriesLoaded>;
  /** Cleans and writes; rejects with `invalid_categories`. Returns what was saved (with ids). */
  abstract save(config: CategoriesConfig): Promise<CategoriesConfig>;
  /** Desktop: native folder dialog; `null` = cancelled. */
  abstract pickFolder(start?: string): Promise<string | null>;
  /**
   * Browser: the folders of `path` on the server for the folder picker (design 016 E8);
   * `null` = where the library begins.
   */
  abstract listFolders(path: string | null): Promise<FolderListing>;
  /** File dialog + preview of an old `config.json`; `null` = cancelled. Saves nothing. */
  abstract importLegacy(): Promise<LegacyImport | null>;
  /** The folder offered on the first start: `~/Comics`, on the server the library root. */
  abstract defaultComicsDir(): Promise<string | null>;
}

/**
 * Lets the user pick one file in the browser; `null` = cancelled. The input element exists
 * only for the dialog.
 */
export function pickFile(doc: Document, accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.hidden = true;
    const done = (file: File | null) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener('change', () => done(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => done(null));
    doc.body.append(input);
    input.click();
  });
}

@Injectable()
export class BackendCategoriesApi extends CategoriesApi {
  private readonly host = inject(HOST);
  private readonly document = inject(DOCUMENT);

  load(): Promise<CategoriesLoaded> {
    return call<CategoriesLoaded>('load_categories');
  }

  save(config: CategoriesConfig): Promise<CategoriesConfig> {
    return call<CategoriesConfig>('save_categories', { config });
  }

  pickFolder(start?: string): Promise<string | null> {
    return call<string | null>('pick_folder', { start: start ?? null });
  }

  listFolders(path: string | null): Promise<FolderListing> {
    return call<FolderListing>('list_folders', { path });
  }

  /**
   * Desktop: Rust opens the file dialog and reads the file. Browser: the file dialog of the
   * browser, the text goes to the server (`import_legacy_text`).
   */
  async importLegacy(): Promise<LegacyImport | null> {
    if (this.host !== 'web') return call<LegacyImport | null>('import_legacy_config');
    const file = await pickFile(this.document, '.json,application/json');
    if (!file) return null;
    if (file.size > MAX_IMPORT_BYTES) {
      const tooBig: FsError = { code: 'invalid_legacy_config', message: 'file too big' };
      throw tooBig;
    }
    return call<LegacyImport>('import_legacy_text', { text: await file.text(), name: file.name });
  }

  defaultComicsDir(): Promise<string | null> {
    return call<string | null>('default_comics_dir');
  }
}
