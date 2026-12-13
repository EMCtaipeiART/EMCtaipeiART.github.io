import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { cleanChairSave, mergeChairSave } from '../src/chair-save';

const stub = (name: string) => (env.MINIGAME_BOARD as any).getByName(name);

describe('椅戰到底跨裝置存檔', () => {
  it('合併只增不減，裝備選擇看較新的那份', () => {
    const pc = cleanChairSave({ at: 100, exp: 5000, best: 5, runs: 40, up: { seat: 6 }, weapons: ['stapler', 'laser'], chair: 'std', weapon: 'laser', coins: 999 });
    const phone = cleanChairSave({ at: 200, exp: 300, best: 1, up: { seat: 1, wheel: 2 }, chairs: ['std', 'sofa'], chair: 'sofa' });
    const m = mergeChairSave(pc, phone);
    expect(m).toMatchObject({ exp: 5000, best: 5, runs: 40, up: { seat: 6, wheel: 2 }, chair: 'sofa', weapon: 'stapler', at: 200 });
    expect(m.weapons).toContain('laser');
    expect((m as any).coins).toBeUndefined();
    expect(cleanChairSave({ chairs: ['<x>'], chair: '<x>', exp: -5 })).toMatchObject({ chairs: ['std'], chair: 'std', exp: 0 });
  });
  it('電腦存上去，手機舊存檔連上來拿到電腦的進度，榜上成績也不會被拉低', async () => {
    const s = stub('chair-save-a');
    await s.chairSync({ account: 'Machi', prof: { rank: 12, power: 900, runs: 40, best: 5, kills: 900 }, save: { at: 100, exp: 5000, best: 5, runs: 40, kills: 900 } });
    const r = await s.chairSync({ account: 'Machi', prof: { rank: 1, power: 100, runs: 2, best: 1, kills: 10 }, save: { at: 50, exp: 300, runs: 2, best: 1, kills: 10 } });
    expect(r.body.save).toMatchObject({ exp: 5000, best: 5, runs: 40 });
    expect(r.body.prof).toMatchObject({ rank: 12, power: 900, runs: 40, best: 5, kills: 900 });
    expect(r.body.top[0]).toMatchObject({ nick: 'Machi', power: 900, best: 5 });
    const g = await s.chairSync({ account: '未登入', save: { exp: 1 } });
    expect(g.body.login).toBe(false);
    expect(g.body.save).toBeUndefined();
  });
});
