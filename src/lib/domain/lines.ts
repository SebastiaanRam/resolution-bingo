export type LineKind = 'row' | 'column' | 'diagonal';

export interface Line {
  kind: LineKind;
  /** Reward key: row:N, col:N, diag:main or diag:anti. */
  key: string;
  index: number;
  cells: [row: number, col: number][];
}

export interface Cell {
  rowIndex: number;
  colIndex: number;
  filled: boolean;
}

export function allLines(size: number): Line[] {
  const range = Array.from({ length: size }, (_, i) => i);
  return [
    ...range.map((r): Line => ({
      kind: 'row',
      key: `row:${r}`,
      index: r,
      cells: range.map((c) => [r, c])
    })),
    ...range.map((c): Line => ({
      kind: 'column',
      key: `col:${c}`,
      index: c,
      cells: range.map((r) => [r, c])
    })),
    { kind: 'diagonal', key: 'diag:main', index: 0, cells: range.map((i) => [i, i]) },
    { kind: 'diagonal', key: 'diag:anti', index: 1, cells: range.map((i) => [i, size - 1 - i]) }
  ];
}

const filledSet = (cells: Cell[]) =>
  new Set(cells.filter((c) => c.filled).map((c) => `${c.rowIndex},${c.colIndex}`));

/** Lines that can still earn a reward: rows of dropped-out players never do. */
function eligibleLines(size: number, droppedRows: ReadonlySet<number>): Line[] {
  return allLines(size).filter((l) => l.kind !== 'row' || !droppedRows.has(l.index));
}

function linesWithFilled(
  cells: Cell[],
  size: number,
  droppedRows: ReadonlySet<number>,
  wanted: number
): Line[] {
  const filled = filledSet(cells);
  return eligibleLines(size, droppedRows).filter(
    (line) => line.cells.filter(([r, c]) => filled.has(`${r},${c}`)).length === wanted
  );
}

export function completedLines(cells: Cell[], size: number, droppedRows: ReadonlySet<number>) {
  return linesWithFilled(cells, size, droppedRows, size);
}

/** Lines one square away from bingo, diagonals first. */
export function nearLines(cells: Cell[], size: number, droppedRows: ReadonlySet<number>) {
  const order: LineKind[] = ['diagonal', 'column', 'row'];
  return linesWithFilled(cells, size, droppedRows, size - 1).sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)
  );
}

export function isFullCard(cells: Cell[], size: number): boolean {
  return filledSet(cells).size === size * size;
}

export function newNearLines(
  before: Cell[],
  after: Cell[],
  size: number,
  droppedRows: ReadonlySet<number>
): Line[] {
  const known = new Set(nearLines(before, size, droppedRows).map((l) => l.key));
  return nearLines(after, size, droppedRows).filter((l) => !known.has(l.key));
}

export interface LineNames {
  rowNames: string[];
  columnLetters: string[];
}

export function lineName(line: Line, names: LineNames): string {
  if (line.kind === 'diagonal') return 'diagonal';
  if (line.kind === 'column') return `${names.columnLetters[line.index]} column`;
  return `${names.rowNames[line.index]}’s row`;
}

export function nearMessage(line: Line, names: LineNames): string {
  return `1 square from ${lineName(line, names)} bingo`;
}
