import { describe, expect, it } from 'vitest';
import {
  canAdopt,
  canApprove,
  canLog,
  canMarkDone,
  canReopen,
  canSetActive,
  canSwap,
  canUndoLog,
  workingPlayerId
} from './rules.ts';
import type { RulePlayer, RuleSquare } from './types.ts';

const player = (id: number, extra: Partial<RulePlayer> = {}): RulePlayer => ({
  id,
  droppedOut: false,
  swapsUsed: 0,
  ...extra
});

const square = (extra: Partial<RuleSquare> = {}): RuleSquare => ({
  id: 1,
  ownerPlayerId: 1,
  adopterPlayerId: null,
  rowIndex: 0,
  colIndex: 0,
  type: 'habit',
  status: 'open',
  isActive: false,
  ...extra
});

describe('logging', () => {
  it('is limited to the working player on an open habit', () => {
    expect(canLog(player(1), square())).toBeNull();
    expect(canLog(player(2), square())).not.toBeNull();
    expect(canLog(player(1), square({ status: 'pending_approval' }))).not.toBeNull();
    expect(canLog(player(1), square({ type: 'one_off' }))).not.toBeNull();
    expect(canMarkDone(player(1), square({ type: 'one_off' }))).toBeNull();
    expect(canMarkDone(player(1), square())).not.toBeNull();
  });

  it('only undoes a log from today', () => {
    expect(canUndoLog(player(1), square(), '2027-03-01', '2027-03-01')).toBeNull();
    expect(canUndoLog(player(1), square(), '2027-02-28', '2027-03-01')).not.toBeNull();
    expect(canUndoLog(player(1), square(), null, '2027-03-01')).not.toBeNull();
  });

  it('returns a pending square to open', () => {
    expect(canReopen(player(1), square({ status: 'pending_approval' }))).toBeNull();
    expect(canReopen(player(1), square({ status: 'filled' }))).not.toBeNull();
  });
});

describe('approval', () => {
  const pending = square({ status: 'pending_approval' });

  it('takes one other player', () => {
    expect(canApprove(player(2), pending)).toBeNull();
    expect(canApprove(player(1), pending)).not.toBeNull();
    expect(canApprove(player(2), square())).not.toBeNull();
  });

  it('excludes both owner and adopter of an adopted square', () => {
    const adopted = square({ status: 'pending_approval', adopterPlayerId: 2 });
    expect(canApprove(player(1), adopted)).not.toBeNull();
    expect(canApprove(player(2), adopted)).not.toBeNull();
    expect(canApprove(player(3), adopted)).toBeNull();
  });
});

describe('swaps', () => {
  it('allows two per person', () => {
    expect(canSwap(player(1, { swapsUsed: 1 }), square())).toBeNull();
    expect(canSwap(player(1, { swapsUsed: 2 }), square())).not.toBeNull();
  });

  it('refuses filled squares and other people', () => {
    expect(canSwap(player(1), square({ status: 'filled' }))).not.toBeNull();
    expect(canSwap(player(2), square())).not.toBeNull();
  });
});

describe('active squares', () => {
  it('caps at two', () => {
    expect(canSetActive(player(1), square(), true, 1)).toBeNull();
    expect(canSetActive(player(1), square(), true, 2)).not.toBeNull();
    expect(canSetActive(player(1), square(), false, 2)).toBeNull();
  });
});

describe('dropout and adoption', () => {
  const gone = player(1, { droppedOut: true });

  it('lets an active player adopt an open square', () => {
    expect(canAdopt(player(2), square(), gone, null)).toBeNull();
    expect(canAdopt(player(2), square(), player(1), null)).not.toBeNull();
    expect(canAdopt(player(2), square({ status: 'filled' }), gone, null)).not.toBeNull();
    expect(canAdopt(player(2, { droppedOut: true }), square(), gone, null)).not.toBeNull();
  });

  it('allows re-adoption only when the adopter dropped out too', () => {
    const adopted = square({ adopterPlayerId: 2 });
    expect(canAdopt(player(3), adopted, gone, player(2))).not.toBeNull();
    expect(canAdopt(player(3), adopted, gone, player(2, { droppedOut: true }))).toBeNull();
  });

  it('moves the work to the adopter', () => {
    const adopted = square({ adopterPlayerId: 2 });
    expect(workingPlayerId(adopted)).toBe(2);
    expect(canLog(player(2), adopted)).toBeNull();
    expect(canLog(player(1), adopted)).not.toBeNull();
  });

  it('stops a dropped-out player from logging', () => {
    expect(canLog(gone, square())).not.toBeNull();
  });
});
