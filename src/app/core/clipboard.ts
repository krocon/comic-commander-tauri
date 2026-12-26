/**
 * The clipboard of the browser exists in a secure context only: the desktop app, HTTPS and
 * localhost – not `http://<address of the NAS>:8080` (design 018 C.4).
 */
export function canCopy(win: Window & typeof globalThis = window): boolean {
  return win.isSecureContext && typeof win.navigator.clipboard?.writeText === 'function';
}

/** Copies `text`; `false` = it did not work. */
export async function copyText(text: string): Promise<boolean> {
  if (!canCopy()) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
