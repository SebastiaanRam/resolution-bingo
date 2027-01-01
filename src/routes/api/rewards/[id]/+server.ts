import { claimReward } from '#lib/server/game.ts';
import { mutate, numberParam, readBody } from '#lib/server/http.ts';
import { bool } from '#lib/server/input.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
  const id = numberParam(event.params.id);
  const body = await readBody(event);
  return mutate(event, (db, me) => claimReward(db, me, id, bool(body.claimed), new Date()));
};
