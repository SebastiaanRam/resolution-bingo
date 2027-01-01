import { error, json, type RequestEvent } from '@sveltejs/kit';
import type { Player } from './auth.ts';
import { getDb, type Db } from './db/index.ts';
import { GameError } from './errors.ts';
import type { Notification } from './notifications.ts';
import { deliver } from './push.ts';

export async function readBody(event: RequestEvent): Promise<Record<string, unknown>> {
  if (!event.request.headers.get('content-type')?.startsWith('application/json')) {
    error(415, 'Send JSON.');
  }
  const body: unknown = await event.request.json().catch(() => null);
  if (!body || typeof body !== 'object') error(400, 'Invalid JSON.');
  return body as Record<string, unknown>;
}

export function numberParam(value: string | undefined): number {
  const id = Number(value);
  if (!Number.isInteger(id)) error(404, 'Not found.');
  return id;
}

/** Runs a mutation for the signed-in player and sends the resulting pushes. */
export async function mutate(
  event: RequestEvent,
  run: (db: Db, player: Player) => Notification[] | void
) {
  const player = event.locals.player;
  if (!player) error(401, 'Open your invite link to sign in.');
  const db = getDb();
  let notifications: Notification[];
  try {
    notifications = run(db, player) ?? [];
  } catch (cause) {
    if (cause instanceof GameError) error(cause.status, cause.message);
    throw cause;
  }
  // Not awaited: a slow push service must not delay the response.
  deliver(db, notifications).catch((cause) => console.error('Push delivery failed', cause));
  return json({ ok: true });
}
