import { error, json } from '@sveltejs/kit';
import { seedBoard } from '#lib/server/admin.ts';
import { cookieOptions, safeEqual, SESSION_COOKIE, sessionValue } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { GameError } from '#lib/server/errors.ts';
import { readBody } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
  const body = await readBody(event);
  const secret = process.env.ADMIN_SECRET;
  if (!secret) error(503, 'Set ADMIN_SECRET on the server first.');
  if (typeof body.secret !== 'string' || !safeEqual(body.secret, secret)) {
    error(403, 'That admin secret is not right.');
  }
  const db = getDb();
  try {
    const admin = seedBoard(db, Array.isArray(body.names) ? body.names : [], new Date());
    event.cookies.set(SESSION_COOKIE, sessionValue(db, admin), cookieOptions(event.request));
  } catch (cause) {
    if (cause instanceof GameError) error(cause.status, cause.message);
    throw cause;
  }
  return json({ ok: true });
};
