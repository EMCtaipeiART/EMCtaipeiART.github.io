import { env } from 'cloudflare:workers';
import { reset, runInDurableObject } from 'cloudflare:test';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { emptyDatabase } from '../../backend/schema.mjs';
import type { DatabaseCoordinator } from '../src/database-coordinator';

beforeEach(async () => { await reset(); });
afterEach(() => vi.restoreAllMocks());
it('freezes writes and retains queues only when maintenance is on', async () => {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'next' }, commit: { sha: 'commit' } }));
  await runInDurableObject(stub, async (instance, state) => {
    const db = emptyDatabase();
    state.storage.sql.exec('INSERT INTO database_state(id, json, github_sha, updated_at) VALUES (?, ?, ?, ?)', 'primary', JSON.stringify(db), 'sha', new Date().toISOString());
    const queue = [{ t: new Date().toISOString(), action: 'test' }];
    await state.storage.put('auditQueue', queue);
    const internal = instance as unknown as { env: { MAINTENANCE_MODE: string }; mutate: (a: string, s: null, fn: () => unknown) => Promise<{ ok: boolean; reason?: string }>; snapshot: () => Promise<unknown> };
    const old = internal.env.MAINTENANCE_MODE;
    try {
      internal.env.MAINTENANCE_MODE = 'on';
      let called = false;
      expect(await internal.mutate('test', null, () => { called = true; return {}; })).toMatchObject({ ok: false, reason: 'MAINTENANCE' });
      expect(called).toBe(false);
      expect(await internal.snapshot()).toBeTruthy();
      expect(await instance.runAuditFlush(true)).toEqual({ queued: 1, written: 0 });
      expect(await state.storage.get('auditQueue')).toEqual(queue);
      expect(await instance.runBackup(true)).toEqual({ status: 'maintenance' });
      expect(await instance.runScheduledDispatch()).toEqual({ processed: 0, sent: 0, failed: 0 });
      expect(fetchMock).not.toHaveBeenCalled();
      internal.env.MAINTENANCE_MODE = 'off';
      expect(await internal.mutate('test', null, () => ({ result: { ok: true }, changedTables: [] }))).toMatchObject({ ok: true });
      expect(fetchMock).toHaveBeenCalled();
    } finally { internal.env.MAINTENANCE_MODE = old; }
  });
});