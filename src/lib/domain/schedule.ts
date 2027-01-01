import { workingPlayerId } from './rules.ts';
import type { RulePlayer, RuleSquare } from './types.ts';
import { daysBetween, isoWeek } from './weeks.ts';

export const QUIET_DAYS = 28;

export interface ScheduleSquare extends RuleSquare {
  title: string;
  weeklyTarget: number;
  activatedAt: string | null;
  lastInactivityNudgeAt: string | null;
  logs: { loggedAt: string; isoWeek: string }[];
}

export interface Nudge {
  playerId: number;
  squareId: number;
  title: string;
}

function activeOpenSquares(players: RulePlayer[], squares: ScheduleSquare[]) {
  const playing = new Set(players.filter((p) => !p.droppedOut).map((p) => p.id));
  return squares.filter(
    (s) => s.isActive && s.status === 'open' && playing.has(workingPlayerId(s))
  );
}

const nudge = (s: ScheduleSquare): Nudge => ({
  playerId: workingPlayerId(s),
  squareId: s.id,
  title: s.title
});

/** Thursday evening: active habits still short of this week's target. */
export function thursdayNudges(
  players: RulePlayer[],
  squares: ScheduleSquare[],
  now: Date
): (Nudge & { done: number; target: number })[] {
  const week = isoWeek(now);
  return activeOpenSquares(players, squares)
    .filter((s) => s.type === 'habit')
    .map((s) => ({
      ...nudge(s),
      done: s.logs.filter((l) => l.isoWeek === week).length,
      target: s.weeklyTarget
    }))
    .filter((n) => n.done < n.target);
}

/** Sunday evening: active habits quiet for 4 weeks, at most once per 28 days. */
export function inactivityNudges(
  players: RulePlayer[],
  squares: ScheduleSquare[],
  now: Date
): Nudge[] {
  const quietFor = (iso: string) => daysBetween(new Date(iso), now) >= QUIET_DAYS;
  return activeOpenSquares(players, squares)
    .filter((s) => s.type === 'habit')
    .filter((s) => {
      // Quiet time starts at the last log or at activation, whichever is later.
      const since = [s.activatedAt, ...s.logs.map((l) => l.loggedAt)]
        .filter((v): v is string => v !== null)
        .sort()
        .at(-1);
      if (!since || !quietFor(since)) return false;
      return !s.lastInactivityNudgeAt || quietFor(s.lastInactivityNudgeAt);
    })
    .map(nudge);
}
