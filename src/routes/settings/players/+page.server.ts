import { error } from '@sveltejs/kit';
import { loadBoard } from '#lib/server/board.ts';
import { getDb } from '#lib/server/db/index.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  if (!locals.player?.isAdmin) error(403, 'Only the admin can see this.');
  const origin = process.env.ORIGIN || url.origin;
  const { players } = loadBoard(getDb(), locals.player.boardId);
  return {
    links: Object.fromEntries(players.map((p) => [p.id, `${origin}/join/${p.inviteToken}`]))
  };
};
