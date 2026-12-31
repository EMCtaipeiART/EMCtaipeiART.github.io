import { describe, expect, it } from 'vitest';
import { arrive, AWAY, type Box, clean, happen, KEEP, LONG, say, seen, TALKS, threadKey, whisper, wireFor, wireOf } from '../src/newyear-herd-talk';
import { herdNew, herdSync } from '../src/newyear-herd';
import { DatabaseCoordinator } from '../src/database-coordinator';
const T = Date.UTC(2027, 0, 20, 2), id = (n: number) => `abcdefgh${n}`;
describe('走春牧羊：公共頻道、私人訊息、動態', () => {
  it('公共頻道：重送不會變兩則、太快會擋、空的不送、只留最近的', () => {
    const w = wireOf(undefined); expect(say(w, '甲', ' 新年\n快樂 ', id(1), T).fresh!.s).toBe('新年 快樂'); expect(say(w, '甲', '新年快樂', id(1), T).fresh).toBeUndefined(); expect(w.talk).toHaveLength(1);
    expect(say(w, '甲', ' \u200b ', id(2), T).error).toBeTruthy(); expect(say(w, '甲', '嗨', 'x', T).error).toBeTruthy(); for (let i = 3; i < 7; i++) say(w, '甲', '嗨', id(i), T); expect(say(w, '甲', '嗨', id(8), T).error).toContain('太快'); expect(say(w, '乙', '嗨', id(8), T).fresh).toBeTruthy();
    expect(new Set(w.talk.map(q => q.t)).size).toBe(w.talk.length); for (let i = 0; i < 150; i++) say(w, '甲', '嗨', id(100 + i), T + i * 9000); expect(w.talk).toHaveLength(TALKS); say(w, '乙', '早', id(999), T + KEEP * 2); expect(w.talk).toHaveLength(1);
  });
  it('字數上限、控制字元和方向符號拿掉', () => { expect([...clean('🐑'.repeat(99))]).toHaveLength(LONG); expect(clean('a\u202eb\u0000c')).toBe('a b c'); expect(clean(null)).toBe(''); });
  it('私人訊息：兩個人共用一條，對方有未讀，看過就清掉', () => {
    expect(threadKey('甲', '乙')).toBe(threadKey('乙', '甲')); const d = { l: [] }, a: Box = {}, b: Box = {}; whisper(d, a, b, '甲', '乙', '在嗎', id(1), T); whisper(d, a, b, '甲', '乙', '在嗎', id(1), T); whisper(d, a, b, '甲', '乙', '吃飯', id(2), T);
    expect(b['甲']).toMatchObject({ n: 2, s: '吃飯' }); expect(a['乙']).toMatchObject({ n: 0, me: 1 }); expect(seen(b, '甲')).toBe(true); expect(seen(b, '甲')).toBe(false); expect(seen(b, '__proto__')).toBe(false); expect(d.l).toHaveLength(2);
  });
  it('上線：半小時內只算一次；前台只拿到新的，隱藏的人不出現', () => {
    const w = wireOf(undefined); expect(arrive(w, '甲', 0, T)).toBe(true); expect(arrive(w, '甲', 0, T + 60000)).toBe(false); expect(arrive(w, '乙', T, T + 60000)).toBe(false); expect(arrive(w, '甲', T, T + AWAY + 1)).toBe(true);
    happen(w, [{ n: '丙', k: 'ball', v: 'dragon' }], T + AWAY + 1); say(w, '丙', '哈', id(1), T + 5); expect(wireFor(w, undefined, [], 0, T + AWAY + 9).feed).toHaveLength(3); expect(wireFor(w, { 丙: { t: T, n: 1, s: 'x' } }, ['丙'], 0, T + AWAY + 9)).toMatchObject({ talk: [], box: {} }); expect(wireFor(w, undefined, [], T + AWAY + 1, T + AWAY + 9).feed).toHaveLength(1);
  });
  it('拔出傳說羊會上動態，一般的不會', () => {
    const p = herdNew(T); p.pots = [{ b: 'dragon', w: 1e9, at: T, need: 10 }, { b: 'white', w: 1e9, at: T, need: 10 }] as typeof p.pots; const r = herdSync(p, '甲', { seq: 1, walk: 0, acts: [{ k: 'pull', i: 0 }, { k: 'pull', i: 1 }] }, {}, T + 9000); expect(r.error).toBeUndefined(); expect(r.news).toEqual([{ k: 'sheep', v: 'dragon' }]);
  });
  it('後端整條走一遍：登入才拿得到訊息，私人訊息只有兩個人看得到', async () => {
    const db = new Map<string, unknown>(), copy = (v: unknown) => v === undefined ? v : structuredClone(v), storage = { get: async (k: string | string[]) => Array.isArray(k) ? new Map(k.filter(q => db.has(q)).map(q => [q, copy(db.get(q))])) : copy(db.get(k)), put: async (k: string | Record<string, unknown>, v?: unknown) => { if (typeof k === 'string') db.set(k, copy(v)); else for (const q in k) db.set(q, copy(k[q])); }, list: async () => new Map() };
    const self = { ctx: { storage }, minigameViewer: async (t: string) => t, snapshot: async () => ({ database: [] }) }, run = (me: string, op: string, more = {}) => (DatabaseCoordinator.prototype as unknown as Record<string, (p: unknown) => Promise<any>>).newyearHerd.call(self, { action: 'newyearHerd', op, token: me, ...more });
    for (const n of ['甲', '乙', '丙']) { const r = await run(n, 'open'); expect(r.ok).toBe(true); expect(r.wire.feed.at(-1)).toMatchObject({ n, k: 'on' }); expect((await run(n, 'sync', { seq: 1, walk: 0, x: r.you.x, y: r.you.y })).ok).toBe(true); }
    expect(await run('甲', 'say', { s: '大家好', id: id(1) })).toMatchObject({ ok: true }); expect((await run('乙', 'land')).wire.talk[0]).toMatchObject({ n: '甲', s: '大家好' }); expect((await run('', 'land')).wire).toBeUndefined(); expect((await run('', 'say', { s: 'x', id: id(2) })).ok).toBe(false); expect((await run('', 'talk', { to: '甲' })).ok).toBe(false);
    expect((await run('甲', 'say', { to: '乙', s: '悄悄話', id: id(3) })).thread.l).toHaveLength(1); expect((await run('乙', 'land')).wire.box['甲']).toMatchObject({ n: 1, s: '悄悄話' }); expect(JSON.stringify([await run('丙', 'land'), await run('丙', 'talk', { to: '甲' })])).not.toContain('悄悄話'); expect((await run('乙', 'talk', { to: '甲' })).thread.l[0].s).toBe('悄悄話'); expect((await run('乙', 'land')).wire.box['甲'].n).toBe(0);
    for (const to of ['甲', '沒這個人', '__proto__']) expect((await run('甲', 'say', { to, s: '嗨', id: id(4) })).ok).toBe(false);
  });
});
