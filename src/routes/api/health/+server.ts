import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';

export const GET = () => {
  getDb().$client.prepare('select 1').get();
  return json({ status: 'ok' });
};
