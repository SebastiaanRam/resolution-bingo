/** Board setup and the admin-only settings. */
import { and, eq } from 'drizzle-orm';
import { newInviteToken, type Player } from './auth.ts';
import { activeBoard } from './board.ts';
import type { Db } from './db/index.ts';
import { boards, columns, players, squares } from './db/schema.ts';
import { GameError } from './errors.ts';
import { bool, goal, text } from './input.ts';
import { unlockRewards } from './unlocks.ts';

const GRID = 5;
const LETTERS = ['B', 'I', 'N', 'G', 'O'];
const THEMES = ['Body', 'Mind', 'Social', 'Scary', 'Wildcard'];
const AVATAR_COLORS = ['#dcd3f4', '#eecfc0', '#cbdfcb', '#ddd8ec', '#eddfa6'];

const initialOf = (name: string) => [...name][0].toUpperCase();

export function seedBoard(db: Db, names: unknown[], now: Date): Player {
  return db.transaction(() => {
    if (activeBoard(db)) throw new GameError(409, 'The board is already set up.');
    const board = db
      .insert(boards)
      .values({
        title: 'The 2027 board',
        startDate: '2027-01-01',
        endDate: '2027-12-31',
        gridSize: GRID,
        rewardSquare: 'Square reward — to be agreed',
        rewardRow: 'Dinner on the rest of the group.',
        rewardLine: 'Column or diagonal reward — to be agreed',
        rewardFullCard: 'Group trip — to be agreed',
        createdAt: now.toISOString()
      })
      .returning()
      .get();

    THEMES.forEach((themeName, index) => {
      db.insert(columns)
        .values({
          boardId: board.id,
          index,
          letter: LETTERS[index],
          themeName,
          isWildcard: index === GRID - 1
        })
        .run();
    });

    const seeded = Array.from({ length: GRID }, (_, rowIndex) => {
      const given = names[rowIndex];
      const name =
        typeof given === 'string' && given.trim()
          ? text(given, 'Name', 20)
          : `Player ${rowIndex + 1}`;
      return db
        .insert(players)
        .values({
          boardId: board.id,
          rowIndex,
          name,
          initial: initialOf(name),
          avatarColor: AVATAR_COLORS[rowIndex],
          inviteToken: newInviteToken(),
          isAdmin: rowIndex === 0
        })
        .returning()
        .get();
    });

    for (const player of seeded) {
      THEMES.forEach((theme, colIndex) => {
        const wildcard = colIndex === GRID - 1;
        db.insert(squares)
          .values({
            boardId: board.id,
            ownerPlayerId: player.id,
            rowIndex: player.rowIndex,
            colIndex,
            title: `${theme} goal`,
            type: wildcard ? 'one_off' : 'habit'
          })
          .run();
      });
    }
    return seeded[0];
  });
}

function requireAdmin(actor: Player) {
  if (!actor.isAdmin) throw new GameError(403, 'Only the admin can change this.');
}

function findPlayer(db: Db, actor: Player, id: number) {
  const player = db
    .select()
    .from(players)
    .where(and(eq(players.id, id), eq(players.boardId, actor.boardId)))
    .get();
  if (!player) throw new GameError(404, 'That player does not exist.');
  return player;
}

export function updatePlayer(
  db: Db,
  actor: Player,
  id: number,
  body: Record<string, unknown>,
  now: Date
) {
  requireAdmin(actor);
  db.transaction(() => {
    findPlayer(db, actor, id);
    if (body.name !== undefined) {
      const name = text(body.name, 'Name', 20);
      db.update(players)
        .set({ name, initial: initialOf(name) })
        .where(eq(players.id, id))
        .run();
    }
    if (body.droppedOut !== undefined) {
      const droppedOut = bool(body.droppedOut);
      db.update(players).set({ droppedOut }).where(eq(players.id, id)).run();
      if (droppedOut) {
        // Park everything they were working on so no reminders go out.
        const parked = { isActive: false, activatedAt: null };
        db.update(squares).set(parked).where(eq(squares.adopterPlayerId, id)).run();
        db.update(squares).set(parked).where(eq(squares.ownerPlayerId, id)).run();
      } else {
        // A returning player may already have a complete row.
        unlockRewards(db, actor.boardId, now);
      }
    }
  });
}

export function regenerateInvite(db: Db, actor: Player, id: number) {
  requireAdmin(actor);
  findPlayer(db, actor, id);
  db.update(players).set({ inviteToken: newInviteToken() }).where(eq(players.id, id)).run();
  return findPlayer(db, actor, id);
}

export function updateColumn(db: Db, actor: Player, id: number, body: Record<string, unknown>) {
  requireAdmin(actor);
  const result = db
    .update(columns)
    .set({ themeName: text(body.themeName, 'Theme', 12) })
    .where(and(eq(columns.id, id), eq(columns.boardId, actor.boardId)))
    .run();
  if (!result.changes) throw new GameError(404, 'That column does not exist.');
}

export function updateSquareGoal(db: Db, actor: Player, id: number, body: Record<string, unknown>) {
  requireAdmin(actor);
  const result = db
    .update(squares)
    .set(goal(body))
    .where(and(eq(squares.id, id), eq(squares.boardId, actor.boardId)))
    .run();
  if (!result.changes) throw new GameError(404, 'That square does not exist.');
}

export function updateRewards(db: Db, actor: Player, body: Record<string, unknown>) {
  requireAdmin(actor);
  db.update(boards)
    .set({
      rewardSquare: text(body.rewardSquare, 'Square reward', 120),
      rewardRow: text(body.rewardRow, 'Row reward', 120),
      rewardLine: text(body.rewardLine, 'Column or diagonal reward', 120),
      rewardFullCard: text(body.rewardFullCard, 'Full card reward', 120)
    })
    .where(eq(boards.id, actor.boardId))
    .run();
}
