import { untilOver } from './until-over';

interface Event {
  kind: 'progress' | 'planned' | 'done';
}

describe('untilOver', () => {
  it('reports a lost connection only while the run was not over', () => {
    const seen: string[] = [];
    const run = (...events: Event[]) => {
      seen.length = 0;
      const r = untilOver<Event>((e) => seen.push(e.kind), ['planned']);
      events.forEach((e) => r.see(e));
      r.lost();
      return [...seen];
    };
    expect(run({ kind: 'progress' })).toEqual(['progress', 'failed']);
    expect(run({ kind: 'progress' }, { kind: 'done' })).toEqual(['progress', 'done']);
    expect(run({ kind: 'planned' })).toEqual(['planned']);
  });
});
