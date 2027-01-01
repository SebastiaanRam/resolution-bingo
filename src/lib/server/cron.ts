import { eq } from 'drizzle-orm';
import { schedule } from 'node-cron';
import { inactivityNudges, thursdayNudges, type ScheduleSquare } from '../domain/schedule.ts';
import { TIME_ZONE } from '../domain/weeks.ts';
import { activeBoard, loadBoard } from './board.ts';
import type { Db } from './db/index.ts';
import { squares } from './db/schema.ts';
import type { Notification } from './notifications.ts';
import { deliver, type Sender } from './push.ts';

function scheduleData(db: Db) {
  const board = activeBoard(db);
  if (!board) return null;
  const data = loadBoard(db, board.id);
  const withLogs: ScheduleSquare[] = data.squares.map((s) => ({
    ...s,
    logs: data.logs.filter((l) => l.squareId === s.id)
  }));
  return { players: data.players, squares: withLogs };
}

export async function runThursdayNudges(db: Db, now: Date, sender?: Sender) {
  const data = scheduleData(db);
  if (!data) return;
  const messages: Notification[] = thursdayNudges(data.players, data.squares, now).map((n) => ({
    playerIds: [n.playerId],
    title: n.title,
    body: `${n.done} of ${n.target} this week.`,
    url: `/?square=${n.squareId}`
  }));
  await deliver(db, messages, sender);
}

export async function runInactivityNudges(db: Db, now: Date, sender?: Sender) {
  const data = scheduleData(db);
  if (!data) return;
  const due = inactivityNudges(data.players, data.squares, now);
  for (const n of due) {
    db.update(squares)
      .set({ lastInactivityNudgeAt: now.toISOString() })
      .where(eq(squares.id, n.squareId))
      .run();
  }
  await deliver(
    db,
    due.map((n) => ({
      playerIds: [n.playerId],
      title: n.title,
      body: 'Quiet for 4 weeks. Still want it active?',
      url: `/?square=${n.squareId}`
    })),
    sender
  );
}

let started = false;

export function startCron(db: Db) {
  if (started) return;
  started = true;
  const options = { timezone: TIME_ZONE, noOverlap: true };
  const run = (job: (db: Db, now: Date) => Promise<void>) => () =>
    job(db, new Date()).catch((error) => console.error('Scheduled job failed', error));
  const tasks = [
    schedule('0 18 * * 4', run(runThursdayNudges), options),
    schedule('0 19 * * 0', run(runInactivityNudges), options)
  ];
  // adapter-node waits for the event loop to empty, and live cron timers would stop that.
  process.once('sveltekit:shutdown', () => {
    for (const task of tasks) task.destroy();
    started = false;
  });
}
