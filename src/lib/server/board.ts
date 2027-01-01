import { asc, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from './db/index.ts';
import { boards, columns, logs, players, rewardClaims, squares } from './db/schema.ts';

export function activeBoard(db: Db) {
  return (
    db.select().from(boards).where(eq(boards.isActive, true)).orderBy(desc(boards.id)).get() ?? null
  );
}

export function loadBoard(db: Db, boardId: number) {
  const board = db.select().from(boards).where(eq(boards.id, boardId)).get()!;
  const allSquares = db
    .select()
    .from(squares)
    .where(eq(squares.boardId, boardId))
    .orderBy(asc(squares.rowIndex), asc(squares.colIndex))
    .all();
  return {
    board,
    columns: db
      .select()
      .from(columns)
      .where(eq(columns.boardId, boardId))
      .orderBy(asc(columns.index))
      .all(),
    players: db
      .select()
      .from(players)
      .where(eq(players.boardId, boardId))
      .orderBy(asc(players.rowIndex))
      .all(),
    squares: allSquares,
    logs: db
      .select()
      .from(logs)
      .where(
        inArray(
          logs.squareId,
          allSquares.map((s) => s.id)
        )
      )
      .orderBy(asc(logs.loggedAt), asc(logs.id))
      .all(),
    claims: db
      .select()
      .from(rewardClaims)
      .where(eq(rewardClaims.boardId, boardId))
      .orderBy(asc(rewardClaims.unlockedAt), asc(rewardClaims.id))
      .all()
  };
}

export type BoardData = ReturnType<typeof loadBoard>;

export function droppedRows(data: Pick<BoardData, 'players'>): Set<number> {
  return new Set(data.players.filter((p) => p.droppedOut).map((p) => p.rowIndex));
}

export function cells(data: Pick<BoardData, 'squares'>) {
  return data.squares.map((s) => ({
    rowIndex: s.rowIndex,
    colIndex: s.colIndex,
    filled: s.status === 'filled'
  }));
}

export function lineNames(data: Pick<BoardData, 'players' | 'columns'>) {
  return {
    rowNames: data.players.map((p) => p.name),
    columnLetters: data.columns.map((c) => c.letter)
  };
}
