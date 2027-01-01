import { beforeEach, describe, expect, it } from 'vitest';
import { updatePlayer, updateSquareGoal } from './admin.ts';
import type { Db } from './db/index.ts';
import * as game from './game.ts';
import { data, player, seededDb, squareAt, week } from './testing.ts';

const oneOff = { title: 'Try improv', type: 'one_off', weeklyTarget: 1 } as const;

let db: Db;
beforeEach(() => {
  db = seededDb();
});

/** Makes a square one-off, marks it done and approves it. */
function fill(row: number, col: number) {
  const id = squareAt(db, row, col).id;
  updateSquareGoal(db, player(db, 0), id, { ...oneOff });
  const square = squareAt(db, row, col);
  const worker = data(db).players.find(
    (p) => p.id === (square.adopterPlayerId ?? square.ownerPlayerId)
  )!;
  game.markDone(db, worker, id);
  const approver = data(db).players.find(
    (p) => p.id !== worker.id && p.id !== square.ownerPlayerId
  )!;
  return game.approve(db, approver, id, week(0));
}

describe('logging', () => {
  it('submits a habit after ten qualifying weeks and undo takes it back', () => {
    const id = squareAt(db, 0, 0).id;
    for (let n = 0; n < 9; n++) game.logSquare(db, player(db, 0), id, week(n));
    expect(squareAt(db, 0, 0).status).toBe('open');

    const sent = game.logSquare(db, player(db, 0), id, week(9));
    expect(squareAt(db, 0, 0).status).toBe('pending_approval');
    expect(sent[0].playerIds).toHaveLength(4);
    expect(sent[0].playerIds).not.toContain(player(db, 0).id);

    game.undoLog(db, player(db, 0), id, week(9));
    expect(squareAt(db, 0, 0).status).toBe('open');
    expect(data(db).logs).toHaveLength(9);
  });

  it('refuses to undo yesterday’s log', () => {
    const id = squareAt(db, 0, 0).id;
    game.logSquare(db, player(db, 0), id, new Date('2027-03-01T12:00:00Z'));
    expect(() => game.undoLog(db, player(db, 0), id, new Date('2027-03-02T12:00:00Z'))).toThrow(
      /today/
    );
  });

  it('refuses other players', () => {
    expect(() => game.logSquare(db, player(db, 1), squareAt(db, 0, 0).id, week(0))).toThrow(
      /not your square/
    );
  });
});

describe('approval', () => {
  it('cannot be done by the owner', () => {
    const id = squareAt(db, 0, 4).id;
    game.markDone(db, player(db, 0), id);
    expect(() => game.approve(db, player(db, 0), id, week(0))).toThrow(/Someone else/);
    game.approve(db, player(db, 1), id, week(0));
    expect(squareAt(db, 0, 4)).toMatchObject({
      status: 'filled',
      approvedByPlayerId: player(db, 1).id,
      filledAt: week(0).toISOString()
    });
  });

  it('can be withdrawn by the player', () => {
    const id = squareAt(db, 0, 4).id;
    game.markDone(db, player(db, 0), id);
    game.reopen(db, player(db, 0), id);
    expect(squareAt(db, 0, 4).status).toBe('open');
  });

  it('unlocks a row once and announces 1 away', () => {
    for (let col = 0; col < 3; col++) fill(0, col);
    expect(fill(0, 3).map((n) => n.title)).toContain('Almost bingo');
    expect(fill(0, 4).map((n) => n.title)).toContain('Bingo');
    expect(data(db).claims).toMatchObject([{ key: 'row:0', tier: 'row', label: 'Sophie’s row' }]);
  });

  it('unlocks the full card', () => {
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) fill(row, col);
    const keys = data(db).claims.map((c) => c.key);
    expect(keys).toHaveLength(13);
    expect(keys).toContain('full_card');
  });
});

describe('pacing', () => {
  it('allows two active squares and frees the slot when one is filled', () => {
    const [a, b, c] = [0, 1, 4].map((col) => squareAt(db, 0, col).id);
    game.setActive(db, player(db, 0), a, true, week(0));
    game.setActive(db, player(db, 0), c, true, week(0));
    expect(() => game.setActive(db, player(db, 0), b, true, week(0))).toThrow(/2 active/);
    game.markDone(db, player(db, 0), c);
    game.approve(db, player(db, 1), c, week(0));
    game.setActive(db, player(db, 0), b, true, week(0));
    expect(squareAt(db, 0, 1).isActive).toBe(true);
  });
});

describe('swaps', () => {
  it('clears logs, reopens and stops after two', () => {
    const id = squareAt(db, 0, 0).id;
    const goal = { title: 'Swim', type: 'habit', weeklyTarget: 2 } as const;
    game.logSquare(db, player(db, 0), id, week(0));
    game.swap(db, player(db, 0), id, goal, week(0));
    expect(data(db).logs).toHaveLength(0);
    expect(squareAt(db, 0, 0)).toMatchObject({ title: 'Swim', weeklyTarget: 2, status: 'open' });
    game.swap(db, player(db, 0), id, goal, week(0));
    expect(player(db, 0).swapsUsed).toBe(2);
    expect(() => game.swap(db, player(db, 0), id, goal, week(0))).toThrow(/both swaps/);
  });
});

describe('dropout and adoption', () => {
  const drop = (row: number) =>
    updatePlayer(db, player(db, 0), player(db, row).id, { droppedOut: true }, week(0));

  it('moves the square, its logs and its reward to the adopter', () => {
    const id = squareAt(db, 1, 0).id;
    game.logSquare(db, player(db, 1), id, week(0));
    expect(() => game.adopt(db, player(db, 2), id, { ...oneOff }, week(0))).toThrow();
    drop(1);
    game.adopt(db, player(db, 2), id, { ...oneOff }, week(0));
    expect(squareAt(db, 1, 0).adopterPlayerId).toBe(player(db, 2).id);
    expect(data(db).logs).toHaveLength(0);

    fill(1, 0);
    expect(() => game.claimSquare(db, player(db, 3), id, true)).toThrow(/not your reward/);
    game.claimSquare(db, player(db, 2), id, true);
    expect(squareAt(db, 1, 0).rewardClaimed).toBe(true);
  });

  it('counts the abandoned row for columns but never for a row reward', () => {
    drop(1);
    for (let col = 0; col < 5; col++) {
      game.adopt(db, player(db, 2), squareAt(db, 1, col).id, { ...oneOff }, week(0));
      fill(1, col);
    }
    expect(data(db).claims).toEqual([]);
    for (const row of [0, 2, 3, 4]) fill(row, 2);
    expect(data(db).claims.map((c) => c.key)).toEqual(['col:2']);
  });
});
