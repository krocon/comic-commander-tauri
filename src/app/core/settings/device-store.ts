import { InjectionToken } from '@angular/core';

/** The part of `localStorage` the settings need (tests pass a map). */
export type DeviceStore = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Where a browser keeps the settings of this screen (design 009 E5): language, colours, grid
 * and reader belong to the device in front of you, not to the server. `null`: site data is
 * blocked – the settings then live until the page is closed.
 */
export const DEVICE_STORE = new InjectionToken<DeviceStore | null>('DEVICE_STORE', {
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

export const DEVICE_SETTINGS_KEY = 'cc.settings';
