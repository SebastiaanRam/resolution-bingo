import { json } from '@sveltejs/kit';
import { mutate, readBody } from '#lib/server/http.ts';
import { removeSubscription, saveSubscription, vapidConfig } from '#lib/server/push.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => json({ publicKey: vapidConfig()?.publicKey ?? null });

export const POST: RequestHandler = async (event) => {
  const body = await readBody(event);
  return mutate(event, (db, me) => saveSubscription(db, me.id, body));
};

export const DELETE: RequestHandler = async (event) => {
  const body = await readBody(event);
  return mutate(event, (db, me) => removeSubscription(db, me.id, body.endpoint));
};
