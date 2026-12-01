import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const stub = () => (env.MINIGAME_BOARD as any).getByName('fps-save-test');
const base = { v: 1, earned: 500, lv: { stapler: 3 }, packs: ['noise'], w: 'stapler', p: 'noise', best: 4, kills: 30, at: 100 };

describe('辦公室槍戰帳號紀錄', () => {
  it('同一帳號兩台裝置合併：數字取大、買過的都保留、裝備以較新的為準', async () => {
    const s = stub();
    await s.fpsSaveSync({ account: 'A', save: base });
    const r = await s.fpsSaveSync({ account: 'A', save: { earned: 300, lv: { stapler: 1, mouse: 2 }, packs: ['noise', 'machi'], w: 'mouse', p: 'machi', best: 7, kills: 10, at: 200 } });
    expect(r.body.save).toMatchObject({ earned: 500, best: 7, kills: 30, w: 'mouse', p: 'machi', lv: { stapler: 3, mouse: 2 }, packs: ['noise', 'machi'] });
    expect((await s.fpsSaveTop()).body.top).toEqual([{ rank: 1, nick: 'A', best: 7, kills: 30, w: 'mouse', lv: 2, p: 'machi' }]);
  });
  it('沒登入不記錄，亂填的內容會被清掉', async () => {
    const s = stub();
    expect((await s.fpsSaveSync({ account: '', save: base })).body).toEqual({ ok: true, login: false });
    const r = await s.fpsSaveSync({ account: 'B', save: { earned: -5, lv: { 'x<script>': 3, laser: 99 }, packs: ['<b>', 5], w: 'constructor', p: 'nothing', best: 'abc' } });
    expect(r.body.save).toMatchObject({ earned: 0, lv: { stapler: 1, laser: 10 }, packs: ['noise'], w: 'stapler', p: 'noise', best: 0 });
  });
  it('網址：沒帶登入資訊只回未登入，排行榜可直接查', async () => {
    const post = await exports.default.fetch('https://example.com/minigames/fpssave', { method: 'POST', body: JSON.stringify({ save: base }) });
    expect(await post.json()).toEqual({ ok: true, login: false });
    const get = await exports.default.fetch('https://example.com/minigames/fpssave');
    expect((await get.json() as any).ok).toBe(true);
    expect((await exports.default.fetch('https://example.com/minigames/fpssave', { method: 'PUT' })).status).toBe(405);
  });
});
