import { DeviceStore } from '../../core/settings/device-store';

/** Where the copies go and how the collection is called where the script runs. */
export interface ScriptPaths {
  target: string;
  replace: boolean;
  from: string;
  to: string;
}

export const SCRIPT_PATHS_KEY = 'cc.dedupeScript';
/** Longer than any path; a broken entry must not fill the dialog. */
const MAX_PATH = 4096;

type Stored = Record<string, ScriptPaths>;

function valid(value: unknown): value is ScriptPaths {
  const v = value as ScriptPaths | null;
  const text = (t: unknown) => typeof t === 'string' && t.length <= MAX_PATH;
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.replace === 'boolean' &&
    text(v.target) &&
    text(v.from) &&
    text(v.to)
  );
}

function read(store: DeviceStore | null): Stored {
  try {
    const all: unknown = JSON.parse(store?.getItem(SCRIPT_PATHS_KEY) ?? '{}');
    if (typeof all !== 'object' || all === null) return {};
    return Object.fromEntries(Object.entries(all).filter(([, v]) => valid(v))) as Stored;
  } catch {
    return {};
  }
}

/**
 * What was entered for the last script of this category, on this device. Not whether it
 * deleted: that is chosen anew every time.
 */
export function rememberedPaths(
  store: DeviceStore | null,
  categoryId: string,
): ScriptPaths | undefined {
  const all = read(store);
  return Object.hasOwn(all, categoryId) ? all[categoryId] : undefined;
}

export function rememberPaths(
  store: DeviceStore | null,
  categoryId: string,
  paths: ScriptPaths,
): void {
  try {
    store?.setItem(
      SCRIPT_PATHS_KEY,
      JSON.stringify({ ...read(store), [categoryId]: { ...paths } }),
    );
  } catch {
    // full or blocked: it is typed again
  }
}
