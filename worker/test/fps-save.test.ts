import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const stub = (name = 'fps-save-test') => (env.MINIGAME_BOARD as any).getByName(name);
// 舊版遊戲（只有 10 級、沒有章節與技能搭配）存的格式
const old = { v: 1, earned: 500, lv: { stapler: 3 }, packs: ['noise'], w: 'stapler', p: 'noise', best: 4, kills: 30, at: 100 };

describe('辦公室槍戰帳號紀錄', () => {
  it('舊版紀錄直接沿用：金幣、等級、技能包都保留', async () => {
    const r = await stub('fps-old').fpsSaveSync({ account: 'A', save: old });
    expect(r.body.save).toMatchObject({ v: 2, earned: 500, gems: 0, lv: { stapler: 3 }, packs: ['noise'], best: 4, kills: 30, ch: 0, sk: {}, tal: {} });
    expect(r.body.save.sl).toBeUndefined();
  });
  it('同一帳號兩台裝置合併：數字取大、買過與升過的都保留、裝備以較新的為準', async () => {
    const s = stub('fps-merge');
    await s.fpsSaveSync({ account: 'A', save: { earned: 5e6, gems: 20, lv: { stapler: 25 }, packs: ['noise', 'frost'], w: 'stapler', p: 'noise', sl: { e: 'frost.e', s: 'noise.s', q: 'noise.q' }, sk: { 'frost.e': 4 }, tal: { hp: 2 }, ch: 5, t: 240, kills: 900, d: { day: '2026-12-01', k: 40, c: 1, b: 0, got: 1 }, at: 100 } });
    const r = await s.fpsSaveSync({ account: 'A', save: { earned: 3e6, gems: 25, lv: { stapler: 12, mouse: 31 }, packs: ['noise', 'machi'], w: 'mouse', p: 'machi', sl: { e: 'machi.e', s: 'machi.s', q: 'machi.q' }, sk: { 'frost.e': 2, 'machi.q': 3 }, tal: { hp: 1, coin: 3 }, ch: 5, t: 210, kills: 100, d: { day: '2026-12-01', k: 90, c: 0, b: 2, got: 4 }, at: 200 } });
    expect(r.body.save).toMatchObject({ earned: 5e6, gems: 25, w: 'mouse', p: 'machi', lv: { stapler: 25, mouse: 31 }, packs: ['noise', 'frost', 'machi'], sl: { e: 'machi.e', s: 'machi.s', q: 'machi.q' }, sk: { 'frost.e': 4, 'machi.q': 3 }, tal: { hp: 2, coin: 3 }, ch: 5, t: 210, kills: 900, d: { day: '2026-12-01', k: 90, c: 1, b: 2, got: 5 } });
  });
  it('還沒更新的舊畫面再存一次，不會蓋掉新進度', async () => {
    const s = stub('fps-mixed');
    await s.fpsSaveSync({ account: 'A', save: { earned: 9000, gems: 8, lv: { stapler: 15 }, sl: { e: 'noise.s', s: 'noise.e', q: 'noise.q' }, tal: { hp: 1 }, ch: 3, t: 200, at: 100 } });
    const r = await s.fpsSaveSync({ account: 'A', save: { ...old, lv: { stapler: 10 }, at: 200 } });
    expect(r.body.save).toMatchObject({ earned: 9000, gems: 8, lv: { stapler: 15 }, tal: { hp: 1 }, ch: 3, t: 200, sl: { e: 'noise.s', s: 'noise.e', q: 'noise.q' } });
  });
  it('排行榜照章節、通關秒數、擊倒數排；沒通過任何一章的不列入', async () => {
    const s = stub('fps-top');
    await s.fpsSaveSync({ account: '慢', save: { ch: 4, t: 300, kills: 50, at: 1 } });
    await s.fpsSaveSync({ account: '快', save: { ch: 4, t: 200, kills: 10, lv: { laser: 22 }, w: 'laser', sl: { e: 'frost.e', s: 'build.e', q: 'copy.q' }, at: 1 } });
    await s.fpsSaveSync({ account: '高', save: { ch: 7, t: 400, kills: 1, packs: ['machi'], p: 'machi', at: 1 } });
    await s.fpsSaveSync({ account: '舊', save: old });
    const top = (await s.fpsSaveTop()).body.top;
    expect(top.map((r: any) => r.nick)).toEqual(['高', '快', '慢']);
    expect(top[0].sl).toEqual(['machi.e', 'machi.s', 'machi.q']);
    expect(top[1]).toEqual({ rank: 2, nick: '快', ch: 4, t: 200, kills: 10, w: 'laser', lv: 22, sl: ['frost.e', 'build.e', 'copy.q'] });
  });
  it('沒登入不記錄，亂填的內容會被清掉', async () => {
    const s = stub();
    expect((await s.fpsSaveSync({ account: '', save: old })).body).toEqual({ ok: true, login: false });
    const r = await s.fpsSaveSync({ account: 'B', save: { earned: -5, gems: 'x', lv: { 'x<script>': 3, laser: 9999 }, packs: ['<b>', 5], w: 'constructor', p: 'nothing', best: 'abc', sl: { e: '<img>', s: 'noise.s', q: 'noise.q' }, sk: { 'noise.e': 99, bad: 5 }, tal: { hp: 999 }, ch: 1e9, d: { day: 'today' } } });
    expect(r.body.save).toMatchObject({ earned: 0, gems: 0, lv: { stapler: 1, laser: 500 }, packs: ['noise'], w: 'stapler', p: 'noise', best: 0, sk: { 'noise.e': 30 }, tal: { hp: 100 }, ch: 999 });
    expect(Object.keys(r.body.save.lv)).toEqual(['stapler', 'laser']);
    expect(r.body.save.sl).toBeUndefined();
    expect(r.body.save.d).toBeUndefined();
  });
  it('網址：沒帶登入資訊只回未登入，排行榜可直接查', async () => {
    const post = await exports.default.fetch('https://example.com/minigames/fpssave', { method: 'POST', body: JSON.stringify({ save: old }) });
    expect(await post.json()).toEqual({ ok: true, login: false });
    const get = await exports.default.fetch('https://example.com/minigames/fpssave');
    expect((await get.json() as any).ok).toBe(true);
    expect((await exports.default.fetch('https://example.com/minigames/fpssave', { method: 'PUT' })).status).toBe(405);
  });
});
