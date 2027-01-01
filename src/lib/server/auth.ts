import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Db } from './db/index.ts';
import { appMeta, players } from './db/schema.ts';

export const SESSION_COOKIE = 'rb_session';
const ONE_YEAR = 60 * 60 * 24 * 365;

export type Player = typeof players.$inferSelect;

export const newInviteToken = () => randomBytes(24).toString('base64url');

function signingSecret(db: Db): string {
  db.insert(appMeta)
    .values({ key: 'session_secret', value: randomBytes(32).toString('base64url') })
    .onConflictDoNothing()
    .run();
  return db.select().from(appMeta).where(eq(appMeta.key, 'session_secret')).get()!.value;
}

export function safeEqual(a: string, b: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// The invite token is part of the signature, so regenerating a link signs that player out.
const signature = (db: Db, player: Player) =>
  createHmac('sha256', signingSecret(db))
    .update(`${player.id}.${player.inviteToken}`)
    .digest('base64url');

export const sessionValue = (db: Db, player: Player) => `${player.id}.${signature(db, player)}`;

export function playerFromSession(db: Db, value: string | undefined): Player | null {
  const [id, mac] = value?.split('.') ?? [];
  if (!id || !mac) return null;
  const player = db
    .select()
    .from(players)
    .where(eq(players.id, Number(id)))
    .get();
  return player && safeEqual(mac, signature(db, player)) ? player : null;
}

export function playerByInvite(db: Db, token: string): Player | null {
  return db.select().from(players).where(eq(players.inviteToken, token)).get() ?? null;
}

export function cookieOptions(request: Request) {
  // adapter-node assumes https, so rely on what the proxy or ORIGIN actually says.
  const protocol = request.headers.get('x-forwarded-proto') ?? process.env.ORIGIN ?? '';
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: protocol.startsWith('https'),
    maxAge: ONE_YEAR
  };
}
