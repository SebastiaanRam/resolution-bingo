/** Builds the client-safe board state. Invite tokens and secrets never go in here. */
import { habitProgress, REQUIRED_WEEKS } from '../domain/habit.ts';
import { nearLines, nearMessage } from '../domain/lines.ts';
import * as rules from '../domain/rules.ts';
import { amsterdamDate } from '../domain/weeks.ts';
import type { Player } from './auth.ts';
import { cells, droppedRows, lineNames, loadBoard } from './board.ts';
import type { Db } from './db/index.ts';

export function boardView(db: Db, me: Player, now: Date) {
  const data = loadBoard(db, me.boardId);
  const { board, columns, players, claims } = data;
  const today = amsterdamDate(now);
  const byId = new Map(players.map((p) => [p.id, p]));

  const squares = data.squares.map((s) => {
    const logs = data.logs.filter((l) => l.squareId === s.id);
    const progress = habitProgress(
      logs.map((l) => l.isoWeek),
      s.weeklyTarget,
      now
    );
    const latest = logs.at(-1);
    const latestDate = latest ? amsterdamDate(new Date(latest.loggedAt)) : null;
    const owner = byId.get(s.ownerPlayerId)!;
    const adopter = s.adopterPlayerId ? byId.get(s.adopterPlayerId)! : null;
    const workerId = rules.workingPlayerId(s);
    const otherActive = data.squares.filter(
      (o) => o.id !== s.id && o.isActive && rules.workingPlayerId(o) === me.id
    ).length;
    const ok = (refusal: rules.Refusal) => refusal === null;

    return {
      id: s.id,
      rowIndex: s.rowIndex,
      colIndex: s.colIndex,
      title: s.title,
      type: s.type,
      weeklyTarget: s.weeklyTarget,
      status: s.status,
      isActive: s.isActive,
      ownerId: s.ownerPlayerId,
      adopterId: s.adopterPlayerId,
      workerId,
      mine: workerId === me.id,
      approvedBy: s.approvedByPlayerId ? byId.get(s.approvedByPlayerId)!.name : null,
      rewardClaimed: s.rewardClaimed,
      thisWeek: progress.thisWeek,
      rolling: progress.rolling,
      weeks: progress.weeks,
      can: {
        log: ok(rules.canLog(me, s)),
        markDone: ok(rules.canMarkDone(me, s)),
        undo: ok(rules.canUndoLog(me, s, latestDate, today)),
        reopen: ok(rules.canReopen(me, s)),
        approve: ok(rules.canApprove(me, s)),
        swap: ok(rules.canSwap(me, s)),
        adopt: ok(rules.canAdopt(me, s, owner, adopter)),
        activate: ok(rules.canSetActive(me, s, true, otherActive)),
        manage: workerId === me.id && !me.droppedOut && s.status !== 'filled'
      }
    };
  });

  return {
    me: {
      id: me.id,
      name: me.name,
      isAdmin: me.isAdmin,
      swapsLeft: Math.max(0, rules.MAX_SWAPS - me.swapsUsed)
    },
    board: {
      title: board.title,
      gridSize: board.gridSize,
      rewardSquare: board.rewardSquare,
      rewardRow: board.rewardRow,
      rewardLine: board.rewardLine,
      rewardFullCard: board.rewardFullCard
    },
    requiredWeeks: REQUIRED_WEEKS,
    columns: columns.map(({ id, index, letter, themeName, isWildcard }) => ({
      id,
      index,
      letter,
      themeName,
      isWildcard
    })),
    players: players.map(({ id, rowIndex, name, initial, avatarColor, droppedOut }) => ({
      id,
      rowIndex,
      name,
      initial,
      avatarColor,
      droppedOut
    })),
    squares,
    near: nearLines(cells(data), board.gridSize, droppedRows(data)).map((line) => ({
      kind: line.kind,
      message: nearMessage(line, lineNames(data))
    })),
    rewards: claims.map(({ id, tier, key, label, claimed }) => ({ id, tier, key, label, claimed }))
  };
}

export type BoardView = ReturnType<typeof boardView>;
export type SquareView = BoardView['squares'][number];
