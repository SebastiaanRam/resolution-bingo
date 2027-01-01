import { describe, expect, it, vi } from 'vitest';
import { updatePlayer } from './admin.ts';
import { pushSubscriptions } from './db/schema.ts';
import { deliver, saveSubscription } from './push.ts';
import { player, seededDb, week } from './testing.ts';

const subscription = (name: string) => ({
  endpoint: `https://push.example/${name}`,
  keys: { p256dh: 'p', auth: 'a' }
});

describe('push', () => {
  it('prunes gone subscriptions and keeps the rest', async () => {
    const db = seededDb();
    const id = player(db, 0).id;
    for (const name of ['ok', 'gone', 'missing', 'flaky']) {
      saveSubscription(db, id, subscription(name));
    }
    const statuses: Record<string, number> = { gone: 410, missing: 404, flaky: 500 };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await deliver(db, [{ playerIds: [id], title: 't', body: 'b', url: '/' }], async (s) => {
      const status = statuses[s.endpoint.split('/').at(-1)!];
      if (status) throw Object.assign(new Error('push'), { statusCode: status });
    });

    const left = db.select().from(pushSubscriptions).all();
    expect(left.map((s) => s.endpoint.split('/').at(-1)).sort()).toEqual(['flaky', 'ok']);
    vi.restoreAllMocks();
  });

  it('sends nothing to dropped-out players', async () => {
    const db = seededDb();
    const [admin, gone] = [player(db, 0), player(db, 1)];
    saveSubscription(db, admin.id, subscription('admin'));
    saveSubscription(db, gone.id, subscription('gone'));
    updatePlayer(db, admin, gone.id, { droppedOut: true }, week(0));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const sentTo: string[] = [];
    const sender = async (s: { endpoint: string }) => void sentTo.push(s.endpoint);

    const message = { title: 't', body: 'b', url: '/' };
    await deliver(db, [{ playerIds: [admin.id, gone.id], ...message }], sender);
    await deliver(db, [{ playerIds: [gone.id], ...message }], sender);

    expect(sentTo).toEqual(['https://push.example/admin']);
    // The subscription stays, so a returning player gets pushes again.
    expect(db.select().from(pushSubscriptions).all()).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it('rejects a subscription that is not https', () => {
    const db = seededDb();
    expect(() =>
      saveSubscription(db, player(db, 0).id, { endpoint: 'http://localhost', keys: {} })
    ).toThrow(/Invalid/);
  });
});
