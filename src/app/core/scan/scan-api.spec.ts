import { stats } from '../../../testing/fixtures';
import { trackScan } from './scan-api';
import { ScanEvent } from './scan.models';

/** What the store is told when the events stop after `events`. */
function lostAfter(...events: ScanEvent[]): ScanEvent | null {
  const scan = trackScan();
  events.forEach((e) => scan.see(e));
  return scan.lost();
}

const cached: ScanEvent = {
  kind: 'cached',
  books: [],
  scannedAt: 1,
  stats: stats(),
  complete: true,
};
const done: ScanEvent = { kind: 'done', scannedAt: 2, stats: stats() };

describe('a scan whose events stop (the connection to the server is gone)', () => {
  it('has failed when it was not over – the cached books stay', () => {
    expect(lostAfter()).toMatchObject({
      kind: 'failed',
      cacheKept: false,
      error: { code: 'backend_unavailable' },
    });
    expect(
      lostAfter({ kind: 'started', firstScan: true }, { kind: 'batch', books: [] }),
    ).toMatchObject({ kind: 'failed', cacheKept: false });
    expect(lostAfter(cached, { kind: 'started', firstScan: false })).toMatchObject({
      kind: 'failed',
      cacheKept: true,
    });
  });

  it('needs no word when the scan was over', () => {
    expect(lostAfter(cached, done)).toBeNull();
    expect(lostAfter({ kind: 'cancelled' })).toBeNull();
    expect(
      lostAfter({ kind: 'failed', error: { code: 'io', message: 'x' }, cacheKept: false }),
    ).toBeNull();
    expect(
      lostAfter(
        done,
        { kind: 'metaProgress', done: 1, total: 9 },
        { kind: 'metaDone', cancelled: false },
      ),
    ).toBeNull();
  });

  it('ends a ComicInfo pass that was running', () => {
    expect(lostAfter(done, { kind: 'metaProgress', done: 1, total: 9 })).toEqual({
      kind: 'metaDone',
      cancelled: true,
    });
    expect(lostAfter(done, { kind: 'meta', items: [] })).toEqual({
      kind: 'metaDone',
      cancelled: true,
    });
  });
});
