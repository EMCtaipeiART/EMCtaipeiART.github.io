import { env, exports } from 'cloudflare:workers';
import { runInDurableObject } from 'cloudflare:test';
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
  it('大廳照章節、通關秒數、擊倒數排；完全沒玩過的不列入', async () => {
    const s = stub('fps-top');
    await s.fpsSaveSync({ account: '慢', save: { ch: 4, t: 300, kills: 50, at: 1 } });
    await s.fpsSaveSync({ account: '快', save: { ch: 4, t: 200, kills: 10, lv: { laser: 22 }, w: 'laser', sl: { e: 'frost.e', s: 'build.e', q: 'copy.q' }, at: 1 } });
    await s.fpsSaveSync({ account: '高', save: { ch: 7, t: 400, kills: 1, packs: ['machi'], p: 'machi', at: 1 } });
    await s.fpsSaveSync({ account: '舊', save: old });
    await s.fpsSaveSync({ account: '沒玩', save: { at: 1 } });
    const top = (await s.fpsSaveTop()).body.top;
    expect(top.map((r: any) => r.nick)).toEqual(['高', '快', '慢', '舊']);
    expect(top[0].sl).toEqual(['machi.e', 'machi.s', 'machi.q']);
    expect(top[1]).toEqual({ rank: 2, nick: '快', ch: 4, t: 200, kills: 10, w: 'laser', lv: 22, sl: ['frost.e', 'build.e', 'copy.q'], face: '', arms: { stapler: 1, laser: 22 }, sk: {}, tal: {} });
  });
  it('大廳：登入的人看得到誰在線上與開著的房間，公開榜單看不到；離開或太久沒回報就不算在線', async () => {
    const s = stub('fps-lobby');
    let now = 1_000_000;
    await (runInDurableObject as any)(s, async (obj: any) => { obj.clock = () => now; });
    await s.fpsSaveSync({ account: '房主', save: { ch: 2, face: 'Anna', at: 1 }, room: 'AB2CD3' });
    await s.fpsSaveSync({ account: '快配', save: { ch: 1, at: 1 }, room: 'MQ0001' });
    const mine = (await s.fpsSaveSync({ account: '我', save: { kills: 3, face: '<b>Noise</b>', at: 1 }, room: 'not a code', lobby: true })).body.lobby;
    expect(mine.map((r: any) => [r.nick, r.online, r.room])).toEqual([['房主', true, 'AB2CD3'], ['快配', true, ''], ['我', true, '']]);
    expect(mine[0].face).toBe('Anna');
    expect(mine[2].face).toBe('bNoise/b');
    const open = (await s.fpsSaveTop()).body.top;
    expect(open.every((r: any) => !('online' in r) && !('room' in r))).toBe(true);
    // 沒要名單就不回；舊畫面沒帶角色不會把頭像洗掉
    const quiet = (await s.fpsSaveSync({ account: '房主', save: { ch: 2, at: 2 }, bye: true })).body;
    expect(quiet.lobby).toBeUndefined();
    expect(quiet.save.face).toBe('Anna');
    now += 60_000;
    let list = (await s.fpsSaveSync({ account: '我', save: {}, lobby: true })).body.lobby;
    expect(list.map((r: any) => !!r.online)).toEqual([false, true, true]);
    now += 120_000;
    list = (await s.fpsSaveSync({ account: '我', save: {}, lobby: true })).body.lobby;
    expect(list.map((r: any) => !!r.online)).toEqual([false, false, true]);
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
