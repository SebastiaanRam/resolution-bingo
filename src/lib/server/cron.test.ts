import { getTasks } from 'node-cron';
import { describe, expect, it, vi } from 'vitest';
import { runInactivityNudges, runThursdayNudges, startCron } from './cron.ts';
import { logSquare, setActive } from './game.ts';
import { saveSubscription } from './push.ts';
import { player, seededDb, squareAt, week } from './testing.ts';

function setup() {
  const db = seededDb();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const me = player(db, 0);
  saveSubscription(db, me.id, {
    endpoint: 'https://push.example/me',
    keys: { p256dh: 'p', auth: 'a' }
  });
  const id = squareAt(db, 0, 0).id;
  setActive(db, me, id, true, week(0));
  const sent: string[] = [];
  const sender = async (_: unknown, payload: string) => void sent.push(payload);
  return { db, id, sent, sender };
}

describe('scheduled jobs', () => {
  it('nudges on Thursday until the weekly target is logged', async () => {
    const { db, id, sent, sender } = setup();
    const thursday = new Date('2027-01-07T17:00:00Z');
    await runThursdayNudges(db, thursday, sender);
    logSquare(db, player(db, 0), id, week(0));
    await runThursdayNudges(db, thursday, sender);
    expect(sent).toHaveLength(1);
  });

  it('records the quiet check-in so it is not repeated', async () => {
    const { db, sent, sender } = setup();
    await runInactivityNudges(db, new Date('2027-02-07T18:00:00Z'), sender);
    await runInactivityNudges(db, new Date('2027-02-14T18:00:00Z'), sender);
    expect(sent).toHaveLength(1);
    expect(squareAt(db, 0, 0).lastInactivityNudgeAt).toBe('2027-02-07T18:00:00.000Z');
  });
});

describe('scheduler lifecycle', () => {
  it('drops its timers on shutdown so the process can exit', () => {
    startCron(seededDb());
    expect(getTasks().size).toBe(2);
    process.emit('sveltekit:shutdown' as 'exit', 0);
    expect(getTasks().size).toBe(0);
  });
});
