/** Helpers shared by the server tests. */
import { seedBoard } from './admin.ts';
import { activeBoard, loadBoard } from './board.ts';
import { openDb, type Db } from './db/index.ts';

export const NAMES = ['Sophie', 'Jules', 'Noor', 'Max', 'Lena'];

export function seededDb(path = ':memory:') {
  const db = openDb(path);
  seedBoard(db, NAMES, new Date('2027-01-04T09:00:00Z'));
  return db;
}

export const data = (db: Db) => loadBoard(db, activeBoard(db)!.id);
/** Players are read fresh each time, as they are on every request. */
export const player = (db: Db, row: number) => data(db).players[row];
export const squareAt = (db: Db, row: number, col: number) =>
  data(db).squares.find((s) => s.rowIndex === row && s.colIndex === col)!;

/** Noon on the Monday of the given week after 4 January 2027. */
export const week = (n: number) => new Date(Date.UTC(2027, 0, 4 + 7 * n, 12));
