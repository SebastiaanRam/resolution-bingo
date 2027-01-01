export const TIME_ZONE = 'Europe/Amsterdam';

const DAY_MS = 86_400_000;
/** Day number of Monday 1970-01-05, the origin for week indexes. */
const FIRST_MONDAY = 4;

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/** Calendar date (YYYY-MM-DD) in Amsterdam for an instant. */
export function amsterdamDate(instant: Date): string {
  return dateFormat.format(instant);
}

/** Days since 1970-01-01 for a calendar date, free of DST effects. */
export function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/** Whole Amsterdam calendar days from `from` to `to`. */
export function daysBetween(from: Date, to: Date): number {
  return dayNumber(amsterdamDate(to)) - dayNumber(amsterdamDate(from));
}

function mondayOfWeekOne(isoYear: number): number {
  // 4 January is always in ISO week 1.
  const jan4 = Date.UTC(isoYear, 0, 4) / DAY_MS;
  const weekday = (new Date(jan4 * DAY_MS).getUTCDay() + 6) % 7;
  return jan4 - weekday;
}

/** Consecutive integer per ISO week, so windows work across year boundaries. */
export function weekIndex(isoWeek: string): number {
  const [year, week] = isoWeek.split('-W').map(Number);
  return (mondayOfWeekOne(year) + (week - 1) * 7 - FIRST_MONDAY) / 7;
}

export function isoWeekFromIndex(index: number): string {
  const monday = index * 7 + FIRST_MONDAY;
  // The Thursday of a week decides which ISO year it belongs to.
  const year = new Date((monday + 3) * DAY_MS).getUTCFullYear();
  const week = (monday - mondayOfWeekOne(year)) / 7 + 1;
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** ISO week (YYYY-Www, Monday to Sunday) of an instant, in Amsterdam time. */
export function isoWeek(instant: Date): string {
  const day = dayNumber(amsterdamDate(instant));
  return isoWeekFromIndex(Math.floor((day - FIRST_MONDAY) / 7));
}
