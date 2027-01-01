import { redirect } from '@sveltejs/kit';
import { activeBoard } from '#lib/server/board.ts';
import { getDb } from '#lib/server/db/index.ts';
import { boardView } from '#lib/server/view.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
  const db = getDb();
  const hasBoard = activeBoard(db) !== null;
  if (!hasBoard && url.pathname !== '/setup') redirect(303, '/setup');
  return { view: locals.player ? boardView(db, locals.player, new Date()) : null };
};
