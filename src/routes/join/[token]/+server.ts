import { redirect } from '@sveltejs/kit';
import { cookieOptions, playerByInvite, SESSION_COOKIE, sessionValue } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) => {
  const db = getDb();
  const player = playerByInvite(db, event.params.token);
  if (!player) redirect(303, '/?invite=invalid');
  event.cookies.set(SESSION_COOKIE, sessionValue(db, player), cookieOptions(event.request));
  redirect(303, '/');
};
