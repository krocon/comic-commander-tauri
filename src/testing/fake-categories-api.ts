import { Injectable } from '@angular/core';
import { CategoriesApi } from '../app/core/categories/categories-api';
import {
  CategoriesConfig,
  CategoriesLoaded,
  FolderListing,
  LegacyImport,
} from '../app/core/categories/categories.models';
import { FsError } from '../app/core/errors/fs-error';
import { config } from './fixtures';

/** Test double of `CategoriesApi` (never import in app code). */
@Injectable()
export class FakeCategoriesApi extends CategoriesApi {
  loaded: CategoriesLoaded = { config: config([]), warning: null };
  readonly saved: CategoriesConfig[] = [];
  saveError: unknown = null;
  pickResult: string | null = '/picked/folder';
  importResult: LegacyImport | null = null;
  comicsDir: string | null = null;
  private seq = 0;

  load(): Promise<CategoriesLoaded> {
    return Promise.resolve(structuredClone(this.loaded));
  }

  /** Like Rust: assigns ids and titles, keeps `activeId` valid. */
  save(cfg: CategoriesConfig): Promise<CategoriesConfig> {
    if (this.saveError) return Promise.reject(this.saveError);
    const categories = cfg.categories.map((c) => ({
      ...c,
      id: c.id || `c${String(++this.seq).padStart(12, '0')}`,
      title: c.title || 'Folder',
    }));
    const activeId = categories.some((c) => c.id === cfg.activeId)
      ? cfg.activeId
      : (categories[0]?.id ?? null);
    const saved = { version: 1, activeId, categories };
    this.saved.push(saved);
    return Promise.resolve(structuredClone(saved));
  }

  pickFolder(): Promise<string | null> {
    return Promise.resolve(this.pickResult);
  }

  /** The folders of the server (design 016 E8): path → listing or error; `''` = the start. */
  readonly folders = new Map<string, FolderListing | FsError>();
  readonly listed: (string | null)[] = [];
  /** Listings are held back until `releaseFolders()` when set. */
  holdFolders = false;
  private heldFolders: (() => void)[] = [];

  listFolders(path: string | null): Promise<FolderListing> {
    this.listed.push(path);
    const answer = this.folders.get(path ?? '') ?? {
      code: 'not_found',
      message: `no test folder ${path}`,
    };
    return new Promise((resolve, reject) => {
      const settle = () =>
        'folders' in answer ? resolve(structuredClone(answer)) : reject(answer);
      if (this.holdFolders) this.heldFolders.push(settle);
      else settle();
    });
  }

  releaseFolders(): void {
    const held = this.heldFolders;
    this.heldFolders = [];
    held.forEach((f) => f());
  }

  importLegacy(): Promise<LegacyImport | null> {
    return Promise.resolve(this.importResult);
  }

  defaultComicsDir(): Promise<string | null> {
    return Promise.resolve(this.comicsDir);
  }
}
