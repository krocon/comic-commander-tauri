import { DupGroup, DupMember, DupPair, Verdict } from '../../core/duplicates/duplicates.models';
import { FilingItem, FilingPlan } from '../../core/filing/filing.models';
import { BookEntry } from '../../core/scan/scan.models';
import { filingItem, filingPlan } from '../../../testing/fake-filing-api';
import { book } from '../../../testing/fixtures';
import { DEFAULT_RULES } from '../duplicates/dup-rules';
import { Choice, FilingRules, settle, suggest, targetOf } from './filing-rules';

const RULES: FilingRules = {
  rules: DEFAULT_RULES,
  options: { markScan: true },
  discard: 'delete',
};

const member = (b: BookEntry, overrides: Partial<DupMember> = {}): DupMember => ({
  bookId: b.id,
  relation: 'scan',
  pages: 48,
  medianWidth: 1000,
  medianHeight: 1500,
  ...overrides,
});

const pair = (a: BookEntry, b: BookEntry, verdict: Verdict = 'same'): DupPair => ({
  a: a.id,
  b: b.id,
  verdict,
  coverA: verdict === 'same' ? 1 : 0,
  coverB: verdict === 'same' ? 1 : 0,
  gaps: [],
});

const group = (members: DupMember[], pairs: DupPair[] = [], id = 1): DupGroup => ({
  id,
  kind: 'scan',
  members,
  pairs,
});

/** A plan with one library book in `_deu` and the given new ones. */
function planOf(items: FilingItem[], old: BookEntry[], groups: DupGroup[], more = {}): FilingPlan {
  return filingPlan({
    items,
    partners: old.map((b) => ({ book: b, branch: 0 })),
    groups,
    ...more,
  });
}

const old = book('_deu/a/as/Asterix/Asterix 05.cbz');
const fresh = book('Asterix 05 neu.cbz');

describe('suggest (design 020 E8)', () => {
  it('files new books, asks for the branch, leaves what has no place', () => {
    const all = [
      filingItem(book('a.cbz'), 0),
      filingItem(book('b.cbz'), null),
      filingItem(book('01.cbz'), 0, { targets: [null, null] }),
      filingItem(book('c.cbz'), 0, {
        targets: [{ folder: 'x', new: false, taken: true }, null],
      }),
      filingItem(book('kaputt.cbz'), 0, { problem: 'archive_error' }),
    ];
    const rows = suggest(filingPlan({ items: all }), RULES);
    expect(rows.map((r) => r.why)).toEqual(['new', 'askBranch', 'noSeries', 'taken', 'unreadable']);
    expect(rows.map((r) => r.suggested.kind)).toEqual(['file', 'stay', 'stay', 'stay', 'stay']);
  });

  it('discards the new one of two with the same bytes, whatever the rules say about its name', () => {
    const named = book('_deu/a/as/Asterix/Asterix 05 - Copy.cbz');
    const plan = planOf(
      [filingItem(fresh, 0)],
      [named],
      [group([member(named, { exact: 1 }), member(fresh, { exact: 1 })])],
    );
    const [row] = suggest(plan, RULES);
    expect([row.why, row.suggested.kind, row.other?.id]).toEqual(['copy', 'discard', named.id]);
    // even in another language: the same bytes are the same book
    plan.items[0].branch = 1;
    expect(suggest(plan, RULES)[0].suggested.kind).toBe('discard');
  });

  it('a better scan takes the place of the old one, a worse one goes', () => {
    const groups = (width: number) => [
      group([member(old), member(fresh, { medianWidth: width })], [pair(old, fresh)]),
    ];
    const plan = (width: number, more = {}) =>
      planOf([filingItem(fresh, 0)], [old], groups(width), more);
    expect(suggest(plan(2000), RULES)[0]).toMatchObject({
      why: 'better',
      suggested: { kind: 'replace' },
      replaces: old.id,
    });
    expect(suggest(plan(500), RULES)[0]).toMatchObject({
      why: 'copy',
      suggested: { kind: 'discard' },
    });
    // nothing tells them apart: the one in the library stays – not the one with the shorter path
    expect(suggest(plan(1000), RULES)[0]).toMatchObject({ why: 'copy', other: { id: old.id } });
    // without a duplicates folder nothing is replaced
    const bare = suggest(plan(2000, { canReplace: false }), RULES)[0];
    expect(bare).toMatchObject({ why: 'better', suggested: { kind: 'stay' }, replaces: null });
  });

  it('never decides alone about another language: the pictures are the same', () => {
    for (const branch of [1, null]) {
      const plan = planOf(
        [filingItem(fresh, branch)],
        [old],
        [group([member(old), member(fresh, { medianWidth: 2000 })], [pair(old, fresh)])],
      );
      const [row] = suggest(plan, RULES);
      expect([row.why, row.suggested.kind]).toEqual(['askCopy', 'stay']);
      // … the user may
      expect([row.canDiscard, row.replaces]).toEqual([true, old.id]);
    }
  });

  it('the same name with other pages is a new book, without a comparison it is asked for', () => {
    const named = (pairs: DupPair[]) =>
      planOf(
        [filingItem(fresh, 0)],
        [old],
        [group([member(old, { relation: 'name' }), member(fresh, { relation: 'name' })], pairs)],
      );
    expect(suggest(named([pair(old, fresh, 'different')]), RULES)[0].why).toBe('new');
    const [row] = suggest(named([]), RULES);
    expect([row.why, row.suggested.kind, row.canDiscard]).toEqual(['askCopy', 'stay', false]);
    // an issue that is part of a collected volume is no copy of it
    expect(suggest(named([pair(old, fresh, 'contained')]), RULES)[0].why).toBe('new');
  });

  it('of several new copies one is filed, the others go', () => {
    const [a, b] = [book('a/Asterix 9.cbz'), book('b/Asterix 9.cbz')];
    const plan = planOf(
      [filingItem(a, 0), filingItem(b, 0)],
      [],
      [group([member(a, { exact: 1 }), member(b, { exact: 1 })])],
    );
    const rows = suggest(plan, RULES);
    expect(rows.map((r) => r.suggested.kind)).toEqual(['file', 'discard']);
    const s = settle(rows, new Map(), 'delete');
    expect(s.orders.groups).toEqual([
      { keep: a.id, remove: [{ bookId: b.id, relation: 'identical' }] },
    ]);
  });

  it('another name of the same file is never discarded', () => {
    const plan = planOf(
      [filingItem(fresh, 0)],
      [old],
      [group([member(old, { exact: 1 }), member(fresh, { exact: 1, sameAs: old.id })])],
    );
    const [row] = suggest(plan, RULES);
    expect([row.why, row.canDiscard, row.replaces]).toEqual(['askCopy', false, null]);
  });

  it('copies wait when they should go to a duplicates folder that is not there', () => {
    const plan = planOf(
      [filingItem(fresh, 0)],
      [old],
      [group([member(old, { exact: 1 }), member(fresh, { exact: 1 })])],
      { canReplace: false },
    );
    const [row] = suggest(plan, { ...RULES, discard: 'move' });
    expect([row.why, row.suggested.kind, row.canDiscard]).toEqual(['copy', 'stay', false]);
    expect(suggest(plan, RULES)[0].suggested.kind).toBe('discard');
  });
});

describe('settle', () => {
  const choose = (...list: [BookEntry, Choice][]) =>
    new Map(list.map(([b, c]) => [b.id, c] as const));

  // review 020 #1: a copy goes only against the book it was judged against
  describe('a new copy and a better new one, next to a book of the library', () => {
    const [a, b] = [book('Asterix 05 A.cbz'), book('Asterix 05 B.cbz')];
    const all = (oldPair: Partial<DupPair>, branch: number) =>
      suggest(
        planOf(
          [filingItem(a, branch), filingItem(b, branch)],
          [old],
          [
            group(
              [member(old), member(a, { medianWidth: 3000 }), member(b, { medianWidth: 2000 })],
              [{ ...pair(old, a), ...oldPair }, { ...pair(old, b), ...oldPair }, pair(a, b)],
            ),
          ],
        ),
        RULES,
      );

    it('another language: the copy goes against the new one, never the one of the library', () => {
      const rows = all({}, 1);
      const s = settle(rows, new Map(), 'delete');
      expect(s.orders.groups).toEqual([
        { keep: a.id, remove: [{ bookId: b.id, relation: 'scan' }] },
      ]);
      // the better one goes: the other one is not deleted along with it
      const t = settle(rows, choose([a, { kind: 'discard' }]), 'delete');
      expect(t.choices.get(b.id)).toEqual({ kind: 'stay' });
      expect(t.orders.groups).toEqual([
        { keep: old.id, remove: [{ bookId: a.id, relation: 'scan' }] },
      ]);
    });

    it('the one of the library lacks pages: no new copy is deleted against it', () => {
      const gaps = [{ at: 'middle' as const, a: 0, b: 7, pageA: 20, pageB: 20 }];
      const rows = all({ coverA: 1, coverB: 0.85, gaps }, 0);
      const s = settle(rows, new Map(), 'delete');
      expect(s.orders.groups.find((g) => g.keep === old.id)).toBeUndefined();
      expect(s.orders.groups).toContainEqual({
        keep: a.id,
        remove: [{ bookId: b.id, relation: 'scan' }],
      });
      // not even when the user says so – the server would refuse it; moving is no loss
      const t = settle(rows, choose([a, { kind: 'discard' }]), 'delete');
      expect(t.orders.groups.flatMap((g) => g.remove).map((r) => r.bookId)).toEqual([b.id]);
    });
  });

  it('gives one place to one book', () => {
    const [a, b, c] = [book('x/A 1.cbz'), book('y/a 1.CBZ'), book('z/A 1.cbz')];
    const rows = suggest(
      filingPlan({ items: [filingItem(a, 0), filingItem(b, 0), filingItem(c, 1)] }),
      RULES,
    );
    const s = settle(rows, new Map(), 'delete');
    expect(s.orders.file).toEqual([
      { bookId: a.id, branch: 0 },
      { bookId: c.id, branch: 1 },
    ]);
    expect([s.file, s.stay, s.newFolders]).toEqual([2, 1, 1]);
    // the first one stays behind: the place is free
    const other = settle(rows, choose([a, { kind: 'stay' }]), 'delete');
    expect(other.orders.file.map((f) => f.bookId)).toEqual([b.id, c.id]);
  });

  it('a copy goes only against a book that stays', () => {
    const [a, b] = [book('a.cbz'), book('b.cbz')];
    const rows = suggest(
      planOf(
        [filingItem(a, 0), filingItem(b, 0)],
        [],
        [group([member(a, { exact: 1 }), member(b, { exact: 1 })])],
      ),
      RULES,
    );
    const s = settle(rows, choose([a, { kind: 'discard' }], [b, { kind: 'discard' }]), 'delete');
    expect([s.discard, s.stay]).toEqual([1, 1]);
    expect(s.orders.groups).toHaveLength(1);
  });

  it('one new book takes the place, the other copies go against it', () => {
    const [a, b] = [book('a.cbz'), book('b.cbz')];
    const rows = suggest(
      planOf(
        [filingItem(a, 0), filingItem(b, 0)],
        [old],
        [
          group(
            [
              member(old),
              member(a, { medianWidth: 2000 }),
              member(b, { medianWidth: 2000, exact: 7 }),
            ],
            [pair(old, a), pair(old, b), pair(a, b)],
          ),
        ],
      ),
      RULES,
    );
    const s = settle(rows, choose([a, { kind: 'replace' }], [b, { kind: 'replace' }]), 'move');
    expect([s.replace, s.stay]).toEqual([1, 1]);
    const t = settle(rows, choose([a, { kind: 'replace' }], [b, { kind: 'discard' }]), 'move');
    expect(t.orders).toEqual({
      file: [],
      discard: 'move',
      groups: [
        {
          keep: a.id,
          remove: [
            { bookId: b.id, relation: 'scan' },
            { bookId: old.id, relation: 'scan' },
          ],
        },
      ],
    });
  });

  it('refuses what a book cannot do', () => {
    const rows = suggest(
      filingPlan({ items: [filingItem(fresh, 0, { problem: 'archive_error' })] }),
      RULES,
    );
    for (const c of [
      { kind: 'file', branch: 0 },
      { kind: 'file', branch: 9 },
      { kind: 'discard' },
      { kind: 'replace' },
    ] as Choice[]) {
      expect(settle(rows, choose([fresh, c]), 'delete').stay).toBe(1);
    }
    expect(targetOf(filingItem(fresh, 0), 0)?.folder).toBe('_deu/a/as/Asterix');
  });
});
