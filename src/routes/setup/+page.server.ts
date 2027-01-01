import { redirect } from '@sveltejs/kit';
import { activeBoard, loadBoard } from '#lib/server/board.ts';
import { getDb } from '#lib/server/db/index.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  const db = getDb();
  const board = activeBoard(db);
  if (!board) return { invites: null };
  // Once seeded, only the admin may see the links again.
  if (!locals.player?.isAdmin) redirect(303, '/');
  const origin = process.env.ORIGIN || url.origin;
  return {
    invites: loadBoard(db, board.id).players.map((p) => ({
      name: p.name,
      link: `${origin}/join/${p.inviteToken}`
    }))
  };
};
