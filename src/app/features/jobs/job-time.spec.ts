import { formatDuration, percent, remainingMs, roughMinutes } from './job-time';

describe('job times', () => {
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65_400)).toBe('1:05');
    expect(formatDuration(3_725_000)).toBe('1:02:05');
    expect(formatDuration(-5)).toBe('0:00');
  });

  it('estimates the time left linearly, not too early', () => {
    expect(remainingMs(0, 100, 10_000)).toBeNull();
    expect(remainingMs(10, 100, 1000)).toBeNull();
    expect(remainingMs(25, 100, 10_000)).toBe(30_000);
    expect(remainingMs(100, 100, 10_000)).toBe(0);
    expect(remainingMs(1, 0, 10_000)).toBeNull();
  });

  it('rounds a time left the coarser the longer it is', () => {
    const min = (n: number) => roughMinutes(n * 60_000);
    expect(min(-1)).toBe(0);
    expect(min(0.9)).toBe(0);
    expect(min(1)).toBe(1);
    expect(min(7.4)).toBe(7);
    expect(min(41)).toBe(40);
    expect(min(58)).toBe(60);
    expect(min(134)).toBe(130);
  });

  it('percent', () => {
    expect(percent(0, 0)).toBe(0);
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 3)).toBe(100);
  });
});
