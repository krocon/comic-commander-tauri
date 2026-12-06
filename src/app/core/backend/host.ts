import { InjectionToken } from '@angular/core';
import { isTauri } from '@tauri-apps/api/core';

/**
 * Where the frontend runs (design 016 E6): in the window of the desktop app (Tauri) or in a
 * browser, served by the Comic Commander server. One build serves both – it finds out here.
 */
export type Host = 'desktop' | 'web';

export function detectHost(): Host {
  return isTauri() ? 'desktop' : 'web';
}

/** Tests choose the host. */
export const HOST = new InjectionToken<Host>('HOST', { factory: detectHost });
