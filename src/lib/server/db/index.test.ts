import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { openDb } from './index.ts';

const dir = mkdtempSync(join(tmpdir(), 'bingo-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('openDb', () => {
  it('sets the pragmas, migrates, and can reopen the same file', () => {
    const path = join(dir, 'nested', 'bingo.db');
    openDb(path).$client.close();
    const db = openDb(path);
    expect(db.$client.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(db.$client.pragma('busy_timeout', { simple: true })).toBe(5000);
    expect(db.$client.pragma('foreign_keys', { simple: true })).toBe(1);
    const tables = db.$client.prepare("select name from sqlite_master where type = 'table'").all();
    expect(tables.map((t) => (t as { name: string }).name)).toEqual(
      expect.arrayContaining(['boards', 'squares', 'logs', 'reward_claims', 'push_subscriptions'])
    );
    db.$client.close();
  });
});
