import { and, eq, inArray } from 'drizzle-orm';
import { sendNotification } from 'web-push';
import type { Db } from './db/index.ts';
import { players, pushSubscriptions } from './db/schema.ts';
import { GameError } from './errors.ts';
import type { Notification } from './notifications.ts';

export interface Subscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export type Sender = (subscription: Subscription, payload: string) => Promise<unknown>;

export function vapidConfig() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return null;
  return { publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY, subject: VAPID_SUBJECT };
}

/** Without VAPID keys, payloads go to stdout so development still works. */
function defaultSender(): Sender {
  const vapidDetails = vapidConfig();
  if (!vapidDetails) return async () => {};
  return (subscription, payload) =>
    sendNotification(subscription, payload, { vapidDetails, TTL: 60 * 60 * 24 });
}

export function saveSubscription(db: Db, playerId: number, body: Record<string, unknown>) {
  const { endpoint, keys } = body as Partial<Subscription>;
  if (
    typeof endpoint !== 'string' ||
    !endpoint.startsWith('https://') ||
    typeof keys?.p256dh !== 'string' ||
    typeof keys.auth !== 'string'
  ) {
    throw new GameError(400, 'Invalid push subscription.');
  }
  const values = { playerId, p256dh: keys.p256dh, auth: keys.auth };
  db.insert(pushSubscriptions)
    .values({ ...values, endpoint, createdAt: new Date().toISOString() })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values })
    .run();
}

export function removeSubscription(db: Db, playerId: number, endpoint: unknown) {
  db.delete(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.playerId, playerId),
        eq(pushSubscriptions.endpoint, String(endpoint))
      )
    )
    .run();
}

/** Every push goes through here. Dropped-out players never receive one. */
export async function deliver(
  db: Db,
  notifications: Notification[],
  sender: Sender = defaultSender()
) {
  const configured = vapidConfig() !== null;
  const dropped = new Set(
    db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.droppedOut, true))
      .all()
      .map((p) => p.id)
  );
  for (const { playerIds: addressed, ...message } of notifications) {
    const playerIds = addressed.filter((id) => !dropped.has(id));
    if (!playerIds.length) continue;
    const payload = JSON.stringify(message);
    // Log the event even when nobody has subscribed yet, so development is observable.
    if (!configured) console.log(`[push disabled] to players ${playerIds.join(',')}: ${payload}`);
    const targets = db
      .select()
      .from(pushSubscriptions)
      .where(inArray(pushSubscriptions.playerId, playerIds))
      .all();
    await Promise.all(
      targets.map(async ({ id, endpoint, p256dh, auth }) => {
        try {
          await sender({ endpoint, keys: { p256dh, auth } }, payload);
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, id)).run();
          } else {
            console.error('Push failed', status ?? error);
          }
        }
      })
    );
  }
}
