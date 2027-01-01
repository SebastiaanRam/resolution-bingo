import type { RulePlayer, RuleSquare } from './types.ts';

export const MAX_SWAPS = 2;
export const MAX_ACTIVE = 2;

/** Each check returns why the action is refused, or null when it is allowed. */
export type Refusal = string | null;

/** The player who works on a square: the adopter if there is one. */
export function workingPlayerId(square: RuleSquare): number {
  return square.adopterPlayerId ?? square.ownerPlayerId;
}

function requireWorker(player: RulePlayer, square: RuleSquare): Refusal {
  if (workingPlayerId(square) !== player.id) return 'This is not your square.';
  if (player.droppedOut) return 'You have dropped out of this board.';
  return null;
}

export function canLog(player: RulePlayer, square: RuleSquare): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (square.type !== 'habit') return 'Only habit squares can be logged.';
  if (square.status !== 'open') return 'This square is not open.';
  return null;
}

export function canMarkDone(player: RulePlayer, square: RuleSquare): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (square.type !== 'one_off') return 'Habit squares complete through logging.';
  if (square.status !== 'open') return 'This square is not open.';
  return null;
}

export function canUndoLog(
  player: RulePlayer,
  square: RuleSquare,
  latestLogDate: string | null,
  today: string
): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (square.status === 'filled') return 'This square is already filled.';
  if (latestLogDate !== today) return 'Only a log from today can be undone.';
  return null;
}

export function canReopen(player: RulePlayer, square: RuleSquare): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (square.status !== 'pending_approval') return 'This square is not waiting for approval.';
  return null;
}

export function canApprove(player: RulePlayer, square: RuleSquare): Refusal {
  if (square.status !== 'pending_approval') return 'This square is not waiting for approval.';
  if (player.id === square.ownerPlayerId || player.id === square.adopterPlayerId) {
    return 'Someone else has to approve your square.';
  }
  return null;
}

export function canSwap(player: RulePlayer, square: RuleSquare): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (square.status === 'filled') return 'A filled square cannot be swapped.';
  if (player.swapsUsed >= MAX_SWAPS) return 'You have used both swaps this year.';
  return null;
}

export function canSetActive(
  player: RulePlayer,
  square: RuleSquare,
  active: boolean,
  otherActiveCount: number
): Refusal {
  const refusal = requireWorker(player, square);
  if (refusal) return refusal;
  if (!active) return null;
  if (square.status === 'filled') return 'This square is already filled.';
  if (otherActiveCount >= MAX_ACTIVE) return `You can have ${MAX_ACTIVE} active squares.`;
  return null;
}

export function canAdopt(
  player: RulePlayer,
  square: RuleSquare,
  owner: RulePlayer,
  adopter: RulePlayer | null
): Refusal {
  if (player.droppedOut) return 'You have dropped out of this board.';
  if (player.id === owner.id) return 'This is already your square.';
  if (!owner.droppedOut) return 'Only squares of dropped-out players can be adopted.';
  if (adopter && !adopter.droppedOut) return 'Someone already adopted this square.';
  if (square.status !== 'open') return 'Only open squares can be adopted.';
  return null;
}
