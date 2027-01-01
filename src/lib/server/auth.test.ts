import { describe, expect, it } from 'vitest';
import { regenerateInvite, seedBoard, updateColumn } from './admin.ts';
import { cookieOptions, playerByInvite, playerFromSession, sessionValue } from './auth.ts';
import { data, player, seededDb, week } from './testing.ts';

describe('invite sessions', () => {
  it('accepts a signed cookie and rejects a forged one', () => {
    const db = seededDb();
    const cookie = sessionValue(db, player(db, 1));
    expect(playerFromSession(db, cookie)?.name).toBe('Jules');
    expect(playerFromSession(db, cookie.replace(/^\d+/, String(player(db, 0).id)))).toBeNull();
    expect(playerFromSession(db, 'nonsense')).toBeNull();
    expect(playerFromSession(db, undefined)).toBeNull();
  });

  it('signs a player out when their link is regenerated', () => {
    const db = seededDb();
    const before = player(db, 1);
    const cookie = sessionValue(db, before);
    regenerateInvite(db, player(db, 0), before.id);
    expect(playerFromSession(db, cookie)).toBeNull();
    expect(playerByInvite(db, before.inviteToken)).toBeNull();
  });

  it('marks the cookie Secure only over https', () => {
    const request = (proto: string) =>
      new Request('http://x', { headers: { 'x-forwarded-proto': proto } });
    expect(cookieOptions(request('https'))).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      secure: true
    });
    expect(cookieOptions(request('http')).secure).toBe(false);
  });
});

describe('setup and admin', () => {
  it('seeds one 5x5 board with player 0 as admin', () => {
    const db = seededDb();
    const board = data(db);
    expect(board.squares).toHaveLength(25);
    expect(board.columns.map((c) => c.letter)).toEqual(['B', 'I', 'N', 'G', 'O']);
    expect(board.players.map((p) => p.isAdmin)).toEqual([true, false, false, false, false]);
    expect(new Set(board.players.map((p) => p.inviteToken)).size).toBe(5);
    expect(() => seedBoard(db, [], week(0))).toThrow(/already/);
  });

  it('is closed to other players', () => {
    const db = seededDb();
    const column = data(db).columns[0].id;
    expect(() => updateColumn(db, player(db, 1), column, { themeName: 'X' })).toThrow(/admin/);
    expect(() => regenerateInvite(db, player(db, 1), player(db, 0).id)).toThrow(/admin/);
  });
});
