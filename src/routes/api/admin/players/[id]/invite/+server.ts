import { regenerateInvite } from '#lib/server/admin.ts';
import { cookieOptions, SESSION_COOKIE, sessionValue } from '#lib/server/auth.ts';
import { mutate, numberParam, readBody } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
  const id = numberParam(event.params.id);
  await readBody(event);
  return mutate(event, (db, me) => {
    const player = regenerateInvite(db, me, id);
    // Admins who regenerate their own link stay signed in on this device.
    if (player.id === me.id) {
      event.cookies.set(SESSION_COOKIE, sessionValue(db, player), cookieOptions(event.request));
    }
  });
};
