import { describe, expect, it } from 'vitest';
import {
  allLines,
  completedLines,
  isFullCard,
  nearLines,
  nearMessage,
  newNearLines,
  type Cell
} from './lines.ts';

const board = (filled: string[], size = 5): Cell[] =>
  Array.from({ length: size * size }, (_, i) => {
    const rowIndex = Math.floor(i / size);
    const colIndex = i % size;
    return { rowIndex, colIndex, filled: filled.includes(`${rowIndex},${colIndex}`) };
  });

const none = new Set<number>();
const keys = (lines: { key: string }[]) => lines.map((l) => l.key);

describe('lines', () => {
  it('derives line count from the grid size', () => {
    expect(allLines(5)).toHaveLength(12);
    expect(allLines(3)).toHaveLength(8);
  });

  it('detects completed rows, columns and diagonals', () => {
    const cells = board(['0,0', '0,1', '0,2', '1,1', '2,0', '2,2', '1,0'], 3);
    expect(keys(completedLines(cells, 3, none)).sort()).toEqual([
      'col:0',
      'diag:anti',
      'diag:main',
      'row:0'
    ]);
  });

  it('never completes the row of a dropped-out player', () => {
    const cells = board(['1,0', '1,1', '1,2', '1,3', '1,4']);
    expect(keys(completedLines(cells, 5, new Set([1])))).toEqual([]);
    expect(keys(completedLines(cells, 5, none))).toEqual(['row:1']);
  });

  it('still counts a dropped-out row towards columns', () => {
    const cells = board(['0,2', '1,2', '2,2', '3,2', '4,2']);
    expect(keys(completedLines(cells, 5, new Set([1])))).toEqual(['col:2']);
  });

  it('knows a full card', () => {
    const all = allLines(2).flatMap((l) => l.cells.map(([r, c]) => `${r},${c}`));
    expect(isFullCard(board(all, 2), 2)).toBe(true);
    expect(isFullCard(board(['0,0'], 2), 2)).toBe(false);
  });
});

describe('1 away', () => {
  it('finds lines with one square left, ignoring dropped rows', () => {
    const cells = board(['0,0', '0,1', '0,2', '0,3']);
    expect(keys(nearLines(cells, 5, none))).toEqual(['row:0']);
    expect(keys(nearLines(cells, 5, new Set([0])))).toEqual([]);
  });

  it('reports only lines that became 1 away', () => {
    const before = board(['0,0', '0,1', '0,2', '0,3', '1,1', '2,2']);
    const after = board(['0,0', '0,1', '0,2', '0,3', '1,1', '2,2', '3,3']);
    expect(keys(newNearLines(before, after, 5, none))).toEqual(['diag:main']);
  });

  it('describes the line in plain words', () => {
    const names = { rowNames: ['Max'], columnLetters: ['B', 'I', 'N', 'G', 'O'] };
    const [row, , , , , , , col, , , diag] = allLines(5);
    expect(nearMessage(diag, names)).toBe('1 square from diagonal bingo');
    expect(nearMessage(col, names)).toBe('1 square from N column bingo');
    expect(nearMessage(row, names)).toBe('1 square from Max’s row bingo');
  });
});
