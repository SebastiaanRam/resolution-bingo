import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  if (!locals.player?.isAdmin) error(403, 'Only the admin can see this.');
};
