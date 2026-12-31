import catalog from '../../../../src-tauri/testdata/series-key.cases.json';
import { isNear, listNumber, seriesKey, unescapeName } from './series-key';

/** The catalog is shared with Rust (`filing/name.rs`): both sides call the same names one series. */
describe('series keys (design 023 E1, E7)', () => {
  it('names that are the same', () => {
    for (const [a, b] of catalog.same) {
      expect(seriesKey(a), `${a} / ${b}`).toBe(seriesKey(b));
      expect(isNear(a, b), `${a} / ${b}`).toBe(false);
    }
  });

  it('names that are not', () => {
    for (const [a, b] of catalog.other) {
      expect(seriesKey(a), `${a} / ${b}`).not.toBe(seriesKey(b));
    }
  });

  it('names that only look alike', () => {
    for (const [a, b] of catalog.near) {
      expect(seriesKey(a), `${a} / ${b}`).not.toBe(seriesKey(b));
      expect(isNear(a, b) && isNear(b, a), `${a} / ${b}`).toBe(true);
    }
    for (const [a, b] of catalog.far) {
      expect(isNear(a, b) || isNear(b, a), `${a} / ${b}`).toBe(false);
    }
  });

  it('writes a key without blanks, and keeps what has no letters', () => {
    expect(seriesKey('  Im_roten   Bereich - ')).toBe('imrotenbereich');
    expect(seriesKey('The "Best" of')).toBe('thebestof');
    expect(seriesKey('M und M')).toBe('m m');
    expect(seriesKey('300')).toBe('300');
    expect(seriesKey('010')).toBe('010');
    expect(seriesKey('Und')).toBe('und');
    expect(seriesKey('🦸')).toBe('🦸');
    expect(seriesKey(' - ')).toBeNull();
    expect(seriesKey('')).toBeNull();
    expect(seriesKey(null)).toBeNull();
    // a key stands for itself (restored view state)
    for (const [a] of catalog.same) {
      expect(seriesKey(seriesKey(a)), a).toBe(seriesKey(a));
    }
  });
});

describe('names as they were written once', () => {
  it('reads letters written as codes', () => {
    expect(unescapeName('Die R%e4cher')).toBe('Die Rächer');
    expect(unescapeName('Die R%C3%A4cher')).toBe('Die Rächer');
    expect(unescapeName('100% DC')).toBe('100% DC');
    expect(unescapeName('a%20b %+e4 Ern%e')).toBe('a%20b %+e4 Ern%e');
    expect(unescapeName('%80%e4')).toBe('%80ä');
  });

  it('knows the number of a list', () => {
    expect(listNumber('198-Usagi Yojimbo 153 (Scanlation #198).cbr')).toBe('198');
    expect(listNumber('000a-Rasl 01 (scanlation) (2012).cbr')).toBe('000a');
    expect(listNumber('198-Usagi Yojimbo 153.cbr')).toBeNull();
    expect(listNumber('024 - Donald (Scanlation).cbr')).toBeNull();
    expect(listNumber('5-Rork (Scanlation).cbr')).toBeNull();
  });
});
