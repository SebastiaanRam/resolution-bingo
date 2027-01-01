/** Calls the real route handlers the way SvelteKit would, against an in-memory database. */
import { isHttpError, isRedirect, type RequestEvent } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { playerFromSession, SESSION_COOKIE } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { player, squareAt } from '#lib/server/testing.ts';
import { GET as join } from '../join/[token]/+server.ts';
import { GET as health } from './health/+server.ts';
import { POST as setup } from './setup/+server.ts';
import { POST as squareAction } from './squares/[id]/[action]/+server.ts';

beforeAll(() => {
  vi.stubEnv('DATABASE_PATH', ':memory:');
  vi.stubEnv('ADMIN_SECRET', 'test-secret');
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterAll(() => vi.unstubAllEnvs());

const cookies = new Map<string, string>();

function event(options: {
  body?: unknown;
  params?: Record<string, string>;
  row?: number;
  contentType?: string;
}) {
  return {
    request: new Request('http://bingo.test', {
      method: 'POST',
      headers: { 'content-type': options.contentType ?? 'application/json' },
      body: JSON.stringify(options.body ?? {})
    }),
    params: options.params ?? {},
    locals: { player: options.row === undefined ? null : player(getDb(), options.row) },
    cookies: { set: (name: string, value: string) => cookies.set(name, value) }
  } as unknown as RequestEvent;
}

type Handler = (event: never) => Response | Promise<Response>;

async function status(handler: Handler, request: RequestEvent) {
  try {
    return (await handler(request as never)).status;
  } catch (thrown) {
    if (isHttpError(thrown) || isRedirect(thrown)) return thrown.status;
    throw thrown;
  }
}

const act = (row: number | undefined, id: number, action: string, body?: unknown) =>
  status(squareAction, event({ row, body, params: { id: String(id), action } }));

describe('API', () => {
  it('is healthy', async () => {
    expect(await status(health as Handler, event({}))).toBe(200);
  });

  it('only sets up with the admin secret, once, and signs the admin in', async () => {
    expect(await status(setup, event({ body: { secret: 'wrong' } }))).toBe(403);
    expect(await status(setup, event({ body: { secret: 'test-secret' } }))).toBe(200);
    expect(playerFromSession(getDb(), cookies.get(SESSION_COOKIE))?.isAdmin).toBe(true);
    expect(await status(setup, event({ body: { secret: 'test-secret' } }))).toBe(409);
  });

  it('signs in through an invite link', async () => {
    cookies.clear();
    const token = player(getDb(), 2).inviteToken;
    expect(await status(join, event({ params: { token } }))).toBe(303);
    expect(playerFromSession(getDb(), cookies.get(SESSION_COOKIE))?.id).toBe(player(getDb(), 2).id);
    cookies.clear();
    await status(join, event({ params: { token: 'unknown' } }));
    expect(cookies.size).toBe(0);
  });

  it('authorizes every square action', async () => {
    const id = squareAt(getDb(), 0, 4).id;
    expect(await act(undefined, id, 'done')).toBe(401);
    expect(await act(1, id, 'done')).toBe(403);
    expect(await act(0, id, 'done')).toBe(200);
    expect(await act(0, id, 'approve')).toBe(403);
    expect(await act(1, id, 'approve')).toBe(200);
    expect(await act(1, 9999, 'approve')).toBe(404);
    expect(await act(0, id, 'nope')).toBe(404);
    expect(await act(0, id, 'claim', { claimed: 'yes' })).toBe(400);
  });

  it('only accepts JSON, so other sites cannot post forms', async () => {
    const request = event({
      row: 0,
      params: { id: '1', action: 'log' },
      contentType: 'text/plain'
    });
    expect(await status(squareAction, request)).toBe(415);
  });
});
