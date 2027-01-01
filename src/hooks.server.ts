import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { playerFromSession, SESSION_COOKIE } from '#lib/server/auth.ts';
import { startCron } from '#lib/server/cron.ts';
import { getDb } from '#lib/server/db/index.ts';

/** Migrate and start the scheduler as soon as the server boots. */
export const init: ServerInit = () => {
  startCron(getDb());
};

export const handle: Handle = ({ event, resolve }) => {
  event.locals.player = playerFromSession(getDb(), event.cookies.get(SESSION_COOKIE));
  return resolve(event);
};
