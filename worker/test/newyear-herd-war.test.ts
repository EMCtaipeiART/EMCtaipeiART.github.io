import { describe, expect, it, vi } from 'vitest';
import { DatabaseCoordinator } from '../src/database-coordinator';
import { World } from '../../newyear/herd-rules.js';

describe('走春牧羊：據點（雲端整條走一遍）', () => {
  it('佔領、別人挑戰、被搶走後羊自己回來；沒登入只能看', async () => {
    const db = new Map<string, unknown>(), copy = (v: unknown) => v === undefined ? v : structuredClone(v);
    const storage = {
      get: async (k: string | string[]) => Array.isArray(k) ? new Map(k.filter(q => db.has(q)).map(q => [q, copy(db.get(q))])) : copy(db.get(k)),
      put: async (k: string | Record<string, unknown>, v?: unknown) => { for (const [a, b] of Object.entries(typeof k === 'string' ? { [k]: v } : k)) db.set(a, copy(b)); },
      list: async () => new Map()
    };
    const self = { ctx: { storage }, minigameViewer: async (t: string) => t, snapshot: async () => ({ database: [] }) };
    const run = (me: string, op: string, more = {}) => (DatabaseCoordinator.prototype as unknown as { newyearHerd: (this: unknown, p: unknown) => Promise<Record<string, any>> }).newyearHerd.call(self, { action: 'newyearHerd', op, token: me, ...more });
    const place = World.place(139, 0)!;
    for (const me of ['甲', '乙']) {
      await run(me, 'open');
      const p = db.get(`newyear-herd:p:${me}`);
      Object.assign(p as object, { x: place.x, y: place.y, sheep: me === '甲' ? { white: 5 } : { dragon: 5, plum: 5, sea: 5 } });
    }
    const held = await run('甲', 'war', { a: { do: 'hold', i: 139, t: ['white', 'white', 'white'] } });
    expect(held.ok).toBe(true); expect(held.you.guard).toEqual({ white: 3 }); expect(held.war[139][0].n).toBe('甲');
    expect((await run('', 'land', { regions: [] })).war[139][0].n).toBe('甲');
    expect((await run('', 'war', { a: { do: 'leave', i: 139 } })).ok).toBe(false);
    const dice = vi.spyOn(Math, 'random').mockReturnValue(0);   // 勝負是擲骰子，測試固定讓挑戰者贏
    const last = await run('乙', 'war', { a: { do: 'fight', i: 139, t: ['dragon', 'dragon', 'sea'] } });
    dice.mockRestore();
    expect(last.ok).toBe(true); expect(last.result.win).toBe(true); expect(last.war[139][0].n).toBe('乙');
    const back = await run('甲', 'open');
    expect(back.you.guard).toEqual({}); expect(JSON.stringify(back.wire.feed)).toContain('take');
  });
});
