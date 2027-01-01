import { isoWeek, isoWeekFromIndex, weekIndex } from './weeks.ts';

export const REQUIRED_WEEKS = 10;
export const WINDOW_WEEKS = 12;

export interface WeekCell {
  isoWeek: string;
  count: number;
  qualified: boolean;
  current: boolean;
}

export interface HabitProgress {
  thisWeek: number;
  /** Qualifying weeks in the 12 weeks ending now, capped at 10. */
  rolling: number;
  /** True once any 12-week window holds 10 qualifying weeks. */
  complete: boolean;
  weeks: WeekCell[];
}

function countByWeek(loggedWeeks: string[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const week of loggedWeeks) {
    const index = weekIndex(week);
    counts.set(index, (counts.get(index) ?? 0) + 1);
  }
  return counts;
}

export function hasRequiredWeeks(qualifying: number[]): boolean {
  const sorted = [...qualifying].sort((a, b) => a - b);
  return sorted.some((start, i) => {
    const tenth = sorted[i + REQUIRED_WEEKS - 1];
    return tenth !== undefined && tenth - start < WINDOW_WEEKS;
  });
}

/** `loggedWeeks` holds one ISO week per log entry. */
export function habitProgress(loggedWeeks: string[], target: number, now: Date): HabitProgress {
  const counts = countByWeek(loggedWeeks);
  const current = weekIndex(isoWeek(now));
  const qualifying = [...counts].filter(([, n]) => n >= target).map(([index]) => index);

  const weeks = Array.from({ length: WINDOW_WEEKS }, (_, i) => {
    const index = current - WINDOW_WEEKS + 1 + i;
    const count = counts.get(index) ?? 0;
    return {
      isoWeek: isoWeekFromIndex(index),
      count,
      qualified: count >= target,
      current: index === current
    };
  });

  return {
    thisWeek: counts.get(current) ?? 0,
    rolling: Math.min(REQUIRED_WEEKS, weeks.filter((w) => w.qualified).length),
    complete: hasRequiredWeeks(qualifying),
    weeks
  };
}
