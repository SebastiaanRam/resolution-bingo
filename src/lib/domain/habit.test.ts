import { describe, expect, it } from 'vitest';
import { habitProgress, hasRequiredWeeks } from './habit.ts';
import { isoWeekFromIndex, weekIndex } from './weeks.ts';

const start = weekIndex('2026-W50');
const now = new Date('2027-03-03T12:00:00Z'); // 2027-W09

/** One log per week offset from `start`, repeated `times`. */
const logs = (offsets: number[], times = 1) =>
  offsets.flatMap((o) => Array<string>(times).fill(isoWeekFromIndex(start + o)));

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('10 of 12 weeks', () => {
  it('needs ten qualifying weeks', () => {
    expect(hasRequiredWeeks(range(9))).toBe(false);
    expect(hasRequiredWeeks(range(10))).toBe(true);
  });

  it('allows two missed weeks inside the window', () => {
    expect(hasRequiredWeeks([0, 1, 2, 4, 5, 6, 8, 9, 10, 11])).toBe(true);
  });

  it('rejects ten weeks spread over thirteen', () => {
    expect(hasRequiredWeeks([0, 1, 2, 4, 5, 6, 8, 9, 10, 12])).toBe(false);
  });

  it('finds a qualifying window after an earlier gap', () => {
    expect(hasRequiredWeeks([0, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29])).toBe(true);
  });

  it('works across the 2026/2027 year boundary', () => {
    expect(habitProgress(logs(range(10)), 1, now).complete).toBe(true);
  });
});

describe('weekly target', () => {
  it('only counts weeks that reach the target', () => {
    expect(habitProgress(logs(range(10), 2), 3, now).complete).toBe(false);
    expect(habitProgress(logs(range(10), 3), 3, now).complete).toBe(true);
  });
});

describe('progress shown to the player', () => {
  it('reports this week and the trailing 12 weeks', () => {
    const current = weekIndex('2027-W09') - start;
    const progress = habitProgress(
      [...logs([current], 2), ...logs([current - 1, current - 2, current - 20], 3)],
      3,
      now
    );
    expect(progress.thisWeek).toBe(2);
    expect(progress.rolling).toBe(2);
    expect(progress.weeks).toHaveLength(12);
    expect(progress.weeks.at(-1)).toMatchObject({ isoWeek: '2027-W09', current: true });
  });
});
