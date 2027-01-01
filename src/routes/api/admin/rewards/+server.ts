import { updateRewards } from '#lib/server/admin.ts';
import { mutate, readBody } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async (event) => {
  const body = await readBody(event);
  return mutate(event, (db, me) => updateRewards(db, me, body));
};
