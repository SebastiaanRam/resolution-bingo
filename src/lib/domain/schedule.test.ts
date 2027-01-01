import { describe, expect, it } from 'vitest';
import { inactivityNudges, thursdayNudges, type ScheduleSquare } from './schedule.ts';
import { isoWeek } from './weeks.ts';

const players = [
  { id: 1, droppedOut: false, swapsUsed: 0 },
  { id: 2, droppedOut: true, swapsUsed: 0 }
];

const log = (iso: string) => ({ loggedAt: iso, isoWeek: isoWeek(new Date(iso)) });

const square = (extra: Partial<ScheduleSquare> = {}): ScheduleSquare => ({
  id: 1,
  ownerPlayerId: 1,
  adopterPlayerId: null,
  rowIndex: 0,
  colIndex: 0,
  type: 'habit',
  status: 'open',
  isActive: true,
  title: 'Read 20 pages',
  weeklyTarget: 2,
  activatedAt: '2027-01-04T09:00:00.000Z',
  lastInactivityNudgeAt: null,
  logs: [],
  ...extra
});

describe('Thursday nudge', () => {
  const thursday = new Date('2027-03-04T17:00:00Z');

  it('goes out while the weekly target is unmet', () => {
    const s = square({ logs: [log('2027-03-01T10:00:00.000Z')] });
    expect(thursdayNudges(players, [s], thursday)).toEqual([
      { playerId: 1, squareId: 1, title: 'Read 20 pages', done: 1, target: 2 }
    ]);
  });

  it('is skipped once the target is met', () => {
    const s = square({
      logs: [log('2027-03-01T10:00:00.000Z'), log('2027-03-03T10:00:00.000Z')]
    });
    expect(thursdayNudges(players, [s], thursday)).toEqual([]);
  });

  it('ignores parked, pending, one-off and dropped-out squares', () => {
    const squares = [
      square({ isActive: false }),
      square({ status: 'pending_approval' }),
      square({ type: 'one_off' }),
      square({ ownerPlayerId: 2 })
    ];
    expect(thursdayNudges(players, squares, thursday)).toEqual([]);
  });

  it('goes to the adopter of an adopted square', () => {
    const s = square({ ownerPlayerId: 2, adopterPlayerId: 1 });
    expect(thursdayNudges(players, [s], thursday)[0].playerId).toBe(1);
  });
});

describe('4 quiet weeks check-in', () => {
  const sunday = new Date('2027-04-11T17:00:00Z');

  it('fires 28 calendar days after the last log, across DST', () => {
    const quiet = square({ logs: [log('2027-03-14T18:00:00.000Z')] });
    const recent = square({ logs: [log('2027-03-15T18:00:00.000Z')] });
    expect(inactivityNudges(players, [quiet], sunday)).toHaveLength(1);
    expect(inactivityNudges(players, [recent], sunday)).toHaveLength(0);
  });

  it('counts from activation when nothing was logged', () => {
    expect(inactivityNudges(players, [square()], sunday)).toHaveLength(1);
    const fresh = square({ activatedAt: '2027-04-01T09:00:00.000Z' });
    expect(inactivityNudges(players, [fresh], sunday)).toHaveLength(0);
  });

  it('skips one-off squares, which have nothing to log', () => {
    expect(inactivityNudges(players, [square({ type: 'one_off' })], sunday)).toEqual([]);
  });

  it('is sent at most once every 28 days', () => {
    const s = square({ lastInactivityNudgeAt: '2027-03-14T18:00:00.000Z' });
    expect(inactivityNudges(players, [s], new Date('2027-04-04T17:00:00Z'))).toHaveLength(0);
    expect(inactivityNudges(players, [s], sunday)).toHaveLength(1);
  });
});
