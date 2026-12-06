import { Injectable } from '@angular/core';
import { call, callStream } from '../backend/call';
import { backendUnavailable } from '../errors/fs-error';
import { ScanEvent } from './scan.models';

/** Typed facade of the scan commands; tests bind `FakeScanApi`. */
export abstract class ScanApi {
  /** Sends the cache (if any) and scans the category; all results arrive as events. */
  abstract open(categoryId: string, onEvent: (event: ScanEvent) => void): Promise<void>;
  abstract cancel(categoryId: string): Promise<void>;
}

/**
 * Follows the events of one scan and knows what it means for the store when they stop (the
 * connection to the server is gone, design 016 E5): a scan that was not over has failed for us
 * – the cached books stay –, a ComicInfo pass that was running is over. Pure.
 */
export function trackScan(): { see(event: ScanEvent): void; lost(): ScanEvent | null } {
  let cached = false;
  let over = false;
  let meta = false;
  return {
    see(e) {
      if (e.kind === 'cached') cached = true;
      else if (e.kind === 'done' || e.kind === 'cancelled' || e.kind === 'failed') over = true;
      else if (e.kind === 'metaProgress' || e.kind === 'meta') meta = true;
      else if (e.kind === 'metaDone') meta = false;
    },
    lost() {
      if (!over) {
        return { kind: 'failed', error: backendUnavailable('connection lost'), cacheKept: cached };
      }
      return meta ? { kind: 'metaDone', cancelled: true } : null;
    },
  };
}

@Injectable()
export class BackendScanApi extends ScanApi {
  open(categoryId: string, onEvent: (event: ScanEvent) => void): Promise<void> {
    const scan = trackScan();
    return callStream<void, ScanEvent>(
      'open_category',
      { id: categoryId },
      (e) => {
        scan.see(e);
        onEvent(e);
      },
      () => {
        const last = scan.lost();
        if (last) onEvent(last);
      },
    );
  }

  cancel(categoryId: string): Promise<void> {
    return call<void>('cancel_scan', { id: categoryId });
  }
}
