import { describe, expect, it } from 'vitest';
import { amsterdamDate, daysBetween, isoWeek, isoWeekFromIndex, weekIndex } from './weeks.ts';

describe('isoWeek', () => {
  it('puts early January 2027 in the last week of 2026', () => {
    expect(isoWeek(new Date('2027-01-01T12:00:00Z'))).toBe('2026-W53');
    expect(isoWeek(new Date('2027-01-04T12:00:00Z'))).toBe('2027-W01');
  });

  it('switches week at Amsterdam midnight, not UTC midnight', () => {
    // Sunday 3 January 23:30 UTC is already Monday in Amsterdam (UTC+1).
    expect(isoWeek(new Date('2027-01-03T22:59:00Z'))).toBe('2026-W53');
    expect(isoWeek(new Date('2027-01-03T23:30:00Z'))).toBe('2027-W01');
  });

  it('follows summer time', () => {
    // UTC+2: Sunday 22:30 UTC is Monday 00:30 in Amsterdam.
    expect(isoWeek(new Date('2027-07-04T22:30:00Z'))).toBe('2027-W27');
  });
});

describe('week indexes', () => {
  it('are consecutive across a 53-week year', () => {
    expect(weekIndex('2026-W53') - weekIndex('2026-W52')).toBe(1);
    expect(weekIndex('2027-W01') - weekIndex('2026-W53')).toBe(1);
  });

  it('round-trip', () => {
    for (let i = weekIndex('2026-W01'); i <= weekIndex('2029-W01'); i++) {
      expect(weekIndex(isoWeekFromIndex(i))).toBe(i);
    }
  });
});

describe('calendar days', () => {
  it('counts days across a DST change as whole days', () => {
    // 19:00 Amsterdam on 14 March and on 11 April 2027, either side of the spring change.
    const before = new Date('2027-03-14T18:00:00Z');
    const after = new Date('2027-04-11T17:00:00Z');
    expect(daysBetween(before, after)).toBe(28);
    expect(amsterdamDate(after)).toBe('2027-04-11');
  });
});
