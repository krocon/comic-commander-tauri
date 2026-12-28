import { Pace } from './pace';

describe('Pace', () => {
  it('a steady pace gives the time left', () => {
    const p = new Pace();
    for (let s = 0; s <= 20; s++) p.add(s, s * 1000);
    expect(p.remaining(100)).toBe(80_000);
  });

  it('counts from where it joined, not from zero (a tab opened in the middle)', () => {
    const p = new Pace();
    for (let s = 0; s <= 20; s++) p.add(5000 + s, s * 1000);
    expect(p.remaining(5120)).toBe(100_000);
  });

  it('says nothing while it would be a guess', () => {
    const p = new Pace();
    expect(p.remaining(10)).toBeNull();
    p.add(0, 0);
    p.add(50, 5_000); // too short
    expect(p.remaining(100)).toBeNull();
    const few = new Pace();
    few.add(0, 0);
    few.add(2, 60_000); // too few
    expect(few.remaining(100)).toBeNull();
  });

  it('follows the last minutes, not the average', () => {
    const p = new Pace();
    let done = 0;
    let now = 0;
    p.add(done, now);
    for (let i = 0; i < 600; i++) p.add((done += 10), (now += 1000));
    for (let i = 0; i < 200; i++) p.add((done += 1), (now += 1000));
    expect(p.remaining(done + 60)).toBe(60_000);
  });
});
