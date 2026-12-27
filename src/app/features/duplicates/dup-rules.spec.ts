import { dupGroup, dupMember, dupPair } from '../../../testing/fake-duplicates-api';
import { book } from '../../../testing/fixtures';
import {
  comparisonOf,
  DupMember,
  DupPair,
  liveGroup,
  Relation,
  relationBetween,
  Verdict,
} from '../../core/duplicates/duplicates.models';
import { BookEntry } from '../../core/scan/scan.models';
import cases from './dup-rules.cases.json';
import {
  decide,
  DecideOptions,
  DEFAULT_FORMAT_ORDER,
  DEFAULT_RULES,
  DupRule,
  isCopyName,
  keepManually,
  RULE_KINDS,
  RuleKind,
  sanitizeFormatOrder,
  sanitizeRules,
  summarize,
} from './dup-rules';

const only = (...kinds: RuleKind[]): DupRule[] => kinds.map((kind) => ({ kind, on: true }));

/** A group from `[book, member overrides]` pairs, with the map the engine reads. */
function group(...entries: [BookEntry, Partial<DupMember>?][]) {
  const books = new Map(entries.map(([b]) => [b.id, b] as const));
  const g = dupGroup(
    1,
    entries.map(([b, m]) => dupMember(b.id, m)),
  );
  return { g, books };
}

describe('isCopyName (design 010 E6)', () => {
  it('knows the copies a file manager makes, in German and English', () => {
    for (const name of [
      'Kopie von Asterix 01.cbz',
      'Copy of Asterix 01.cbz',
      'Asterix 01 - Kopie.cbz',
      'Asterix 01 - Copy.cbz',
      'Asterix 01 copy.cbz',
      'Asterix 01 copy 2.cbz',
      'Asterix 01 Kopie (3).cbz',
      'Höhle - Kopie.cbz',
    ]) {
      expect(isCopyName(name), name).toBe(true);
    }
  });

  it('a number in brackets is a volume, not a copy', () => {
    for (const name of ['Asterix (1).cbz', 'Asterix 01.cbz', 'Copyright 01.cbz', 'Kopien 2.cbz']) {
      expect(isCopyName(name), name).toBe(false);
    }
  });
});

describe('decide – which copy stays (design 010 E1)', () => {
  it('the first rule that separates decides; the others are copies', () => {
    const a = book('A/Band 01.cbr', { format: 'cbr' });
    const b = book('B/Band 1.cbz');
    const { g, books } = group([a], [b]);
    expect(decide(g, books, DEFAULT_RULES)).toEqual({
      keep: b.id,
      reason: 'format',
      remove: [a.id],
      suggested: [],
    });
  });

  it('a rule that does not separate passes on to the next', () => {
    const a = book('long/folder/Band 1.cbz');
    const b = book('Band 1.cbz');
    const { g, books } = group([a, { pages: 48 }], [b, { pages: 48 }]);
    const d = decide(g, books, DEFAULT_RULES);
    expect(d.keep).toBe(b.id);
    expect(d.reason).toBe('shortestPath');
  });

  it('nothing separates: undecided, nothing is marked – never the whole group', () => {
    const a = book('x/Band 1.cbz');
    const b = book('y/Band 1.cbz');
    const { g, books } = group([a, { exact: 1 }], [b, { exact: 2 }]);
    expect(decide(g, books, DEFAULT_RULES)).toEqual({
      keep: null,
      reason: null,
      remove: [],
      suggested: [],
    });
    // and with every rule there is always one book that is not a copy
    for (const kind of RULE_KINDS) {
      const d = decide(g, books, only(kind));
      expect(d.remove.length, kind).toBeLessThan(2);
      if (d.keep) expect(d.remove).not.toContain(d.keep);
    }
  });

  it('every rule prefers what its name says', () => {
    const cases: [RuleKind, [BookEntry, Partial<DupMember>?], [BookEntry, Partial<DupMember>?]][] =
      [
        ['noCopyName', [book('a/Band 1.cbz')], [book('b/Band 1 - Kopie.cbz')]],
        ['format', [book('a/x.cbz')], [book('b/x.pdf', { format: 'pdf' })]],
        [
          'resolution',
          [book('a/x.cbz'), { width: 2000, height: 3000 }],
          [book('b/x.cbz'), { width: 1000, height: 1500 }],
        ],
        ['pages', [book('a/x.cbz'), { pages: 49 }], [book('b/x.cbz'), { pages: 48 }]],
        ['shortestPath', [book('x.cbz')], [book('deep/down/x.cbz')]],
        ['largerFile', [book('a/x.cbz', { size: 9 })], [book('b/x.cbz', { size: 8 })]],
        ['newest', [book('a/x.cbz', { modifiedMs: 20 })], [book('b/x.cbz', { modifiedMs: 10 })]],
        ['oldest', [book('a/x.cbz', { modifiedMs: 10 })], [book('b/x.cbz', { modifiedMs: 20 })]],
        [
          'hasComicInfo',
          [book('a/x.cbz', { meta: { series: 'X' } })],
          [book('b/x.cbz', { meta: {} })],
        ],
      ];
    for (const [kind, keep, other] of cases) {
      // in both orders: the position in the group never decides
      for (const entries of [
        [keep, other],
        [other, keep],
      ]) {
        const { g, books } = group(...entries);
        const d = decide(g, books, only(kind));
        expect(d.keep, kind).toBe(keep[0].id);
        expect(d.reason, kind).toBe(kind);
        expect(d.remove, kind).toEqual([other[0].id]);
      }
    }
  });

  it('a value somebody lacks does not separate (no fingerprint, no date)', () => {
    const a = book('a/x.cbz', { modifiedMs: null });
    const b = book('b/x.cbz', { modifiedMs: 5 });
    const { g, books } = group([a, { pages: 48, exact: 1 }], [b, { exact: 2 }]);
    expect(decide(g, books, only('pages', 'resolution', 'newest', 'oldest')).keep).toBeNull();
  });

  it("rules that are off do not count, the order of the format is the user's", () => {
    const cbz = book('a/x.cbz');
    const pdf = book('b/x.pdf', { format: 'pdf' });
    const { g, books } = group([cbz, { exact: 1 }], [pdf, { exact: 2 }]);
    expect(decide(g, books, [{ kind: 'format', on: false }]).keep).toBeNull();
    expect(
      decide(g, books, only('format'), { formatOrder: ['pdf', 'cbz', 'cbr', 'cb7', 'cbt'] }).keep,
    ).toBe(pdf.id);
    expect(decide(g, books, only('format'), { formatOrder: DEFAULT_FORMAT_ORDER }).keep).toBe(
      cbz.id,
    );
  });

  it('another name of the same file is no copy: never kept by a rule, never removed', () => {
    const a = book('a/x.cbz');
    const link = book('x.cbz');
    const c = book('deep/down/x.cbr', { format: 'cbr' });
    const { g, books } = group([a], [link, { sameAs: a.id }], [c]);
    const d = decide(g, books, DEFAULT_RULES);
    expect(d.keep).toBe(a.id);
    expect(d.remove).toEqual([c.id]);
    // a file and its second name alone are no duplicates
    const pair = group([a], [link, { sameAs: a.id }]);
    expect(decide(pair.g, pair.books, DEFAULT_RULES).keep).toBeNull();
    expect(keepManually(pair.g, pair.books, link.id).keep).toBeNull();
  });

  it('a copy that only has the same name is suggested, not marked (design 010 E6)', () => {
    const keep = book('a/Band 1.cbz');
    const same = book('b/Band 1 - Kopie.cbz');
    const named = book('c/Band 01.cbr', { format: 'cbr' });
    const { g, books } = group(
      [keep, { exact: 1 }],
      [same, { exact: 1 }],
      [named, { relation: 'name', exact: undefined }],
    );
    const d = decide(g, books, DEFAULT_RULES);
    // the copy name drops one, the format the other: the last rule that separated is the reason
    expect(d).toEqual({
      keep: keep.id,
      reason: 'format',
      remove: [same.id],
      suggested: [named.id],
    });
    // the same pages are a suggestion too – unless the user asked to mark them (E2E 010: books
    // whose pages look alike were grouped, and nobody had looked at the group)
    const sim = group(
      [keep, { relation: 'similar', exact: undefined, distance: 0, look: 1 }],
      [named, { relation: 'similar', exact: undefined, distance: 3, look: 1 }],
    );
    expect(decide(sim.g, sim.books, DEFAULT_RULES)).toMatchObject({
      keep: keep.id,
      remove: [],
      suggested: [named.id],
    });
    expect(decide(sim.g, sim.books, DEFAULT_RULES, { markSimilar: true })).toMatchObject({
      keep: keep.id,
      remove: [named.id],
      suggested: [],
    });
    // marking similar copies never marks one that only shares the name
    expect(decide(g, books, DEFAULT_RULES, { markSimilar: true }).suggested).toEqual([named.id]);
    // the user saw it and says so: then it goes too
    expect(keepManually(g, books, keep.id)).toEqual({
      keep: keep.id,
      reason: 'manual',
      remove: [same.id, named.id],
      suggested: [],
    });
  });

  it('books that are gone since the search are left out', () => {
    const a = book('a/x.cbz');
    const b = book('b/x.cbr', { format: 'cbr' });
    const c = book('c/x.cbt', { format: 'cbt' });
    const { g, books } = group([a], [b], [c]);
    books.delete(a.id);
    expect(decide(g, books, DEFAULT_RULES)).toMatchObject({ keep: b.id, remove: [c.id] });
    books.delete(c.id);
    expect(decide(g, books, DEFAULT_RULES).keep).toBeNull();
    expect(keepManually(g, books, a.id).keep).toBeNull();
  });

  it('keeping by hand removes every other book of the group', () => {
    const a = book('a/x.cbz');
    const b = book('b/x.cbz');
    const c = book('c/x.cbz');
    const { g, books } = group([a], [b], [c]);
    expect(keepManually(g, books, b.id)).toEqual({
      keep: b.id,
      reason: 'manual',
      remove: [a.id, c.id],
      suggested: [],
    });
    expect(keepManually(g, books, 'unknown').keep).toBeNull();
  });
});

describe('rules and format order from the settings', () => {
  it('takes known kinds once; new ones get their default at their place', () => {
    expect(sanitizeRules(null)).toEqual(DEFAULT_RULES);
    expect(sanitizeRules('x')).toEqual(DEFAULT_RULES);
    const stored = sanitizeRules([
      { kind: 'pages', on: true },
      { kind: 'nonsense', on: true },
      { kind: 'pages', on: false },
      { kind: 'format', on: 'yes' },
      null,
    ]);
    expect(stored.filter((r) => ['pages', 'format'].includes(r.kind))).toEqual([
      { kind: 'pages', on: true },
      { kind: 'format', on: false },
    ]);
    expect(stored.map((r) => r.kind).sort()).toEqual([...RULE_KINDS].sort());
    // what version 1.1 stored: the order of the user stays, the new rules come in between
    const old = ['format', 'noCopyName', 'resolution', 'pages', 'shortestPath'] as const;
    expect(
      sanitizeRules(old.map((kind) => ({ kind, on: kind !== 'pages' })))
        .slice(0, 8)
        .map((r) => `${r.kind}${r.on ? '' : ' off'}`),
    ).toEqual([
      'complete',
      'format',
      'noCopyName',
      'nameStyle off',
      'resolution',
      'noExtras',
      'pages off',
      'shortestPath',
    ]);
  });

  it('keeps every format once', () => {
    expect(sanitizeFormatOrder(['pdf', 'pdf', 'exe', 'cbr'])).toEqual([
      'pdf',
      'cbr',
      'cbz',
      'cb7',
      'cbt',
    ]);
    expect(sanitizeFormatOrder(undefined)).toEqual([...DEFAULT_FORMAT_ORDER]);
  });
});

describe('summarize', () => {
  it('counts groups, books, copies to remove with their bytes, and undecided groups', () => {
    const a = book('a/x.cbz', { size: 100 });
    const b = book('b/x.cbr', { format: 'cbr', size: 70 });
    const link = book('x.cbz');
    const c = book('c/y.cbz');
    const d = book('d/y.cbz');
    const books = new Map([a, b, link, c, d].map((x) => [x.id, x] as const));
    const g1 = dupGroup(1, [
      dupMember(a.id),
      dupMember(b.id),
      dupMember(link.id, { sameAs: a.id }),
    ]);
    const g2 = dupGroup(2, [dupMember(c.id), dupMember(d.id, { exact: 2 })]);
    const g3 = dupGroup(3, [
      dupMember(c.id, { relation: 'partial', exact: undefined }),
      dupMember(d.id, { relation: 'partial', exact: undefined }),
    ]);
    const decisions = new Map([
      [1, decide(g1, books, DEFAULT_RULES)],
      [2, decide(g2, books, DEFAULT_RULES)],
    ]);
    expect(summarize([g1, g2, g3], decisions, books)).toEqual({
      groups: 3,
      books: 6,
      toRemove: 1,
      groupsToRemove: 1,
      suggested: 0,
      bytes: 70,
      undecided: 1,
      onlyShown: 1,
    });
  });
});

interface Case {
  name: string;
  rules?: RuleKind[];
  options?: DecideOptions;
  members: {
    id: string;
    path: string;
    relation: Relation;
    exact?: number;
    look?: number;
    pages?: number;
    width?: number;
    height?: number;
    median?: [number, number];
    broken?: number;
    open?: boolean;
  }[];
  pairs: {
    a: string;
    b: string;
    verdict?: Verdict;
    cover?: [number, number];
    gaps?: ['start' | 'middle' | 'end', number, number][];
  }[];
  keep: string | null;
  reason: string | null;
  remove: string[];
  suggested: string[];
}

/** The catalogue `dup-rules.cases.json` as group and books; ids are the names in the case. */
function fromCase(c: Case) {
  const entries = c.members.map((m) => {
    const format = m.path.slice(m.path.lastIndexOf('.') + 1) as BookEntry['format'];
    return { ...book(m.path, { format }), id: m.id };
  });
  const members = c.members.map((m) => ({
    ...dupMember(m.id, { relation: m.relation, exact: m.exact, look: m.look, pages: m.pages }),
    ...(m.broken ? { broken: m.broken } : {}),
    ...(m.open ? { open: true } : {}),
    ...(m.width ? { width: m.width, height: m.height } : {}),
    ...(m.median ? { medianWidth: m.median[0], medianHeight: m.median[1] } : {}),
  }));
  const pairs: DupPair[] = c.pairs.map((p) => dupPair(p.a, p.b, p.verdict, p.gaps, p.cover));
  return {
    g: dupGroup(1, members, undefined, pairs),
    books: new Map(entries.map((b) => [b.id, b] as const)),
  };
}

describe('another scan of the volume (design 018 B, catalogue)', () => {
  for (const c of cases as unknown as Case[]) {
    it(c.name, () => {
      const { g, books } = fromCase(c);
      const rules = c.rules ? only(...c.rules) : DEFAULT_RULES;
      expect(decide(g, books, rules, c.options)).toEqual({
        keep: c.keep,
        reason: c.reason,
        remove: c.remove,
        suggested: c.suggested,
      });
    });
  }

  it('Enter keeps no book that is only shown and marks none', () => {
    const c = (cases as unknown as Case[]).find((x) => x.members.some((m) => m.id === 'g'))!;
    const { g, books } = fromCase(c);
    expect(keepManually(g, books, 'g').keep).toBeNull();
    expect(keepManually(g, books, 'b')).toMatchObject({ keep: 'b', remove: ['a'], suggested: [] });
  });

  it('a name match whose pages were compared and are others needs a mark of its own', () => {
    const [a, b] = [book('a/Heft 1.cbz'), book('b/Heft 01.cbz')];
    const { books } = group([a], [b]);
    const named = { relation: 'name', exact: undefined } as const;
    const g = dupGroup(1, [dupMember(a.id, named), dupMember(b.id, named)], 'name', [
      dupPair(a.id, b.id, 'different', [], [0, 0]),
    ]);
    expect(keepManually(g, books, a.id)).toMatchObject({ remove: [], suggested: [b.id] });
  });
});

describe('the relation between two books of a group', () => {
  const plain = (id: string, m: Partial<DupMember> = {}) =>
    dupMember(id, { relation: 'similar', exact: undefined, ...m });

  it('goes by the bytes, then all pages, then the first ones, then the name', () => {
    const [a, a2, b, c, d] = [
      plain('a', { exact: 1, look: 1 }),
      plain('a2', { exact: 1, look: 1 }),
      plain('b', { look: 1 }),
      plain('c', { look: 1 }),
      plain('d'),
    ];
    const g = dupGroup(1, [a, a2, b, c, d], undefined, [
      dupPair('a', 'b', 'same', [['end', 1, 0]], [0.9, 1]),
      dupPair('b', 'c', 'different', [], [0.1, 0.1]),
      dupPair('b', 'd', 'contained', [], [1, 0.2]),
    ]);
    expect(relationBetween(g, a, a2)).toBe('identical');
    // the pair stands for all books with the same bytes, in both directions
    expect(relationBetween(g, a2, b)).toBe('scan');
    expect(comparisonOf(g, b, a2)).toEqual({
      verdict: 'same',
      cover: 1,
      coverOther: 0.9,
      gaps: [{ at: 'end', mine: 0, theirs: 1 }],
    });
    expect(relationBetween(g, a, c)).toBe('similar');
    // begin alike, go on differently
    expect(relationBetween(g, b, c)).toBe('partial');
    expect(relationBetween(g, d, b)).toBe('contained');
    expect(relationBetween(g, d, a)).toBe('name');
    // the representative is gone: another book of the same bytes takes its place
    const live = liveGroup(g, (id) => id !== 'a');
    expect(relationBetween(live, live.members[0], live.members[1])).toBe('scan');
    const without = liveGroup(g, (id) => id !== 'a' && id !== 'a2');
    expect(without.pairs?.length).toBe(2);
  });
});
