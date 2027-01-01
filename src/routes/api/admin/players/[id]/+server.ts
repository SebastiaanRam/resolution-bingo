import { updatePlayer } from '#lib/server/admin.ts';
import { mutate, numberParam, readBody } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async (event) => {
  const id = numberParam(event.params.id);
  const body = await readBody(event);
  return mutate(event, (db, me) => updatePlayer(db, me, id, body, new Date()));
};
