/**
 * Every player action on a square or reward. Authorization and game rules are enforced
 * here, so the HTTP layer only has to identify the player.
 */
import { and, desc, eq } from 'drizzle-orm';
import { habitProgress } from '../domain/habit.ts';
import { nearMessage, newNearLines } from '../domain/lines.ts';
import * as rules from '../domain/rules.ts';
import { amsterdamDate, isoWeek } from '../domain/weeks.ts';
import type { Player } from './auth.ts';
import { cells, droppedRows, lineNames, loadBoard } from './board.ts';
import type { Db } from './db/index.ts';
import { logs, players, rewardClaims, squares } from './db/schema.ts';
import { GameError } from './errors.ts';
import type { Goal } from './input.ts';
import type { Notification } from './notifications.ts';
import { unlockRewards } from './unlocks.ts';

type Square = typeof squares.$inferSelect;

function allow(refusal: rules.Refusal) {
  if (refusal) throw new GameError(403, refusal);
}

function getPlayer(db: Db, id: number): Player {
  return db.select().from(players).where(eq(players.id, id)).get()!;
}

function getSquare(db: Db, actor: Player, squareId: number): Square {
  const square = db
    .select()
    .from(squares)
    .where(and(eq(squares.id, squareId), eq(squares.boardId, actor.boardId)))
    .get();
  if (!square) throw new GameError(404, 'That square does not exist.');
  return square;
}

function updateSquare(db: Db, id: number, values: Partial<typeof squares.$inferInsert>) {
  db.update(squares).set(values).where(eq(squares.id, id)).run();
}

const squareUrl = (id: number) => `/?square=${id}`;

/** Runs an action atomically and returns the notifications it produced. */
function action(db: Db, run: () => Notification[] | void): Notification[] {
  return db.transaction(() => run() ?? []);
}

function submit(db: Db, actor: Player, square: Square): Notification[] {
  updateSquare(db, square.id, { status: 'pending_approval' });
  const others = loadBoard(db, actor.boardId).players.filter((p) => p.id !== actor.id);
  return [
    {
      playerIds: others.map((p) => p.id),
      title: 'Needs approval',
      body: `${actor.name} finished “${square.title}”.`,
      url: squareUrl(square.id)
    }
  ];
}

const squareLogs = (db: Db, squareId: number) =>
  db
    .select()
    .from(logs)
    .where(eq(logs.squareId, squareId))
    .orderBy(desc(logs.loggedAt), desc(logs.id))
    .all();

export function logSquare(db: Db, actor: Player, squareId: number, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    allow(rules.canLog(actor, square));
    db.insert(logs)
      .values({ squareId, playerId: actor.id, loggedAt: now.toISOString(), isoWeek: isoWeek(now) })
      .run();
    const weeks = squareLogs(db, squareId).map((l) => l.isoWeek);
    if (habitProgress(weeks, square.weeklyTarget, now).complete) return submit(db, actor, square);
  });
}

export function undoLog(db: Db, actor: Player, squareId: number, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    const latest = squareLogs(db, squareId)[0];
    const latestDate = latest ? amsterdamDate(new Date(latest.loggedAt)) : null;
    allow(rules.canUndoLog(actor, square, latestDate, amsterdamDate(now)));
    db.delete(logs).where(eq(logs.id, latest.id)).run();
    if (square.type === 'habit' && square.status === 'pending_approval') {
      const weeks = squareLogs(db, squareId).map((l) => l.isoWeek);
      if (!habitProgress(weeks, square.weeklyTarget, now).complete) {
        updateSquare(db, squareId, { status: 'open' });
      }
    }
  });
}

export function markDone(db: Db, actor: Player, squareId: number) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    allow(rules.canMarkDone(actor, square));
    return submit(db, actor, square);
  });
}

export function reopen(db: Db, actor: Player, squareId: number) {
  return action(db, () => {
    allow(rules.canReopen(actor, getSquare(db, actor, squareId)));
    updateSquare(db, squareId, { status: 'open' });
  });
}

export function approve(db: Db, actor: Player, squareId: number, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    allow(rules.canApprove(actor, square));
    const before = loadBoard(db, actor.boardId);
    const at = now.toISOString();
    updateSquare(db, squareId, {
      status: 'filled',
      isActive: false,
      approvedByPlayerId: actor.id,
      approvedAt: at,
      filledAt: at
    });

    const after = loadBoard(db, actor.boardId);
    const everyone = after.players.map((p) => p.id);
    const worker = getPlayer(db, rules.workingPlayerId(square));
    const send = (title: string, body: string, url = squareUrl(squareId)): Notification => ({
      playerIds: everyone,
      title,
      body,
      url
    });

    return [
      send('Square filled', `${actor.name} approved ${worker.name}’s “${square.title}”.`),
      ...unlockRewards(db, actor.boardId, now).map((label) => send('Bingo', label, '/rewards')),
      ...newNearLines(cells(before), cells(after), after.board.gridSize, droppedRows(after)).map(
        (line) => send('Almost bingo', `${nearMessage(line, lineNames(after))}.`, '/')
      )
    ];
  });
}

export function setActive(db: Db, actor: Player, squareId: number, active: boolean, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    const otherActive = loadBoard(db, actor.boardId).squares.filter(
      (s) => s.id !== squareId && s.isActive && rules.workingPlayerId(s) === actor.id
    ).length;
    allow(rules.canSetActive(actor, square, active, otherActive));
    if (active === square.isActive) return;
    updateSquare(db, squareId, {
      isActive: active,
      activatedAt: active ? now.toISOString() : null
    });
  });
}

/** A new goal starts from zero: old logs go and the square reopens. */
function replaceGoal(
  db: Db,
  square: Square,
  goal: Goal,
  now: Date,
  extra: Partial<typeof squares.$inferInsert> = {}
) {
  db.delete(logs).where(eq(logs.squareId, square.id)).run();
  updateSquare(db, square.id, {
    ...goal,
    status: 'open',
    activatedAt: square.isActive ? now.toISOString() : null,
    lastInactivityNudgeAt: null,
    ...extra
  });
}

export function swap(db: Db, actor: Player, squareId: number, goal: Goal, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    allow(rules.canSwap(actor, square));
    replaceGoal(db, square, goal, now);
    db.update(players)
      .set({ swapsUsed: actor.swapsUsed + 1 })
      .where(eq(players.id, actor.id))
      .run();
  });
}

export function adopt(db: Db, actor: Player, squareId: number, goal: Goal, now: Date) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    const owner = getPlayer(db, square.ownerPlayerId);
    const adopter = square.adopterPlayerId ? getPlayer(db, square.adopterPlayerId) : null;
    allow(rules.canAdopt(actor, square, owner, adopter));
    replaceGoal(db, square, goal, now, {
      adopterPlayerId: actor.id,
      isActive: false,
      activatedAt: null
    });
  });
}

/** The square reward belongs to whoever did the work; an admin can correct it. */
export function claimSquare(db: Db, actor: Player, squareId: number, claimed: boolean) {
  return action(db, () => {
    const square = getSquare(db, actor, squareId);
    if (rules.workingPlayerId(square) !== actor.id && !actor.isAdmin) {
      throw new GameError(403, 'This is not your reward.');
    }
    if (square.status !== 'filled') throw new GameError(403, 'This square is not filled yet.');
    updateSquare(db, squareId, { rewardClaimed: claimed });
  });
}

/** Line and full card rewards are shared, so any player can tick them off. */
export function claimReward(db: Db, actor: Player, id: number, claimed: boolean, now: Date) {
  return action(db, () => {
    const result = db
      .update(rewardClaims)
      .set({ claimed, claimedAt: claimed ? now.toISOString() : null })
      .where(and(eq(rewardClaims.id, id), eq(rewardClaims.boardId, actor.boardId)))
      .run();
    if (!result.changes) throw new GameError(404, 'That reward does not exist.');
  });
}
