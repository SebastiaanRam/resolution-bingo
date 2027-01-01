import { error } from '@sveltejs/kit';
import * as game from '#lib/server/game.ts';
import { mutate, numberParam, readBody } from '#lib/server/http.ts';
import { bool, goal } from '#lib/server/input.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
  const id = numberParam(event.params.id);
  const body = await readBody(event);
  const now = new Date();
  return mutate(event, (db, me) => {
    switch (event.params.action) {
      case 'log':
        return game.logSquare(db, me, id, now);
      case 'undo':
        return game.undoLog(db, me, id, now);
      case 'done':
        return game.markDone(db, me, id);
      case 'reopen':
        return game.reopen(db, me, id);
      case 'approve':
        return game.approve(db, me, id, now);
      case 'active':
        return game.setActive(db, me, id, bool(body.active), now);
      case 'swap':
        return game.swap(db, me, id, goal(body), now);
      case 'adopt':
        return game.adopt(db, me, id, goal(body), now);
      case 'claim':
        return game.claimSquare(db, me, id, bool(body.claimed));
      default:
        error(404, 'Unknown action.');
    }
  });
};
