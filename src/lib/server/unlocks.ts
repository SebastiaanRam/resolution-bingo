import { completedLines, isFullCard, lineName } from '../domain/lines.ts';
import { cells, droppedRows, lineNames, loadBoard } from './board.ts';
import type { Db } from './db/index.ts';
import { rewardClaims } from './db/schema.ts';

/** Records rewards for newly completed lines and returns their labels. */
export function unlockRewards(db: Db, boardId: number, now: Date): string[] {
  const data = loadBoard(db, boardId);
  const size = data.board.gridSize;
  const known = new Set(data.claims.map((c) => c.key));
  const names = lineNames(data);

  const earned = completedLines(cells(data), size, droppedRows(data)).map((line) => {
    const name = lineName(line, names);
    return {
      tier: line.kind as 'row' | 'column' | 'diagonal' | 'full_card',
      key: line.key,
      label: line.key.startsWith('diag')
        ? line.key === 'diag:main'
          ? 'Diagonal from top left'
          : 'Diagonal from top right'
        : name.charAt(0).toUpperCase() + name.slice(1)
    };
  });
  if (isFullCard(cells(data), size)) {
    earned.push({ tier: 'full_card', key: 'full_card', label: 'Full card' });
  }

  const fresh = earned.filter((e) => !known.has(e.key));
  for (const reward of fresh) {
    db.insert(rewardClaims)
      .values({ ...reward, boardId, unlockedAt: now.toISOString() })
      .run();
  }
  return fresh.map((r) => r.label);
}
