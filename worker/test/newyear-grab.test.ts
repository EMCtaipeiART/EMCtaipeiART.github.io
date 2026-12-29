import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { closeGrab, grabRows, type GrabPlayer } from '../src/newyear-grab';
import { NEWYEAR_GAMES } from '../src/newyear-games';
import { openRain } from '../src/newyear-rain';

const at = (s: string) => Date.parse(s + '+08:00');
const play = (old: GrabPlayer | undefined, start: number, o: Record<string, unknown> = {}, secs = 95) =>
  closeGrab(old, openRain([], 'r1', start).runs, { runId: 'r1', score: 1400, steal: 12, place: 1, humans: 3, ...o }, start + secs * 1000);
const ok = (r: ReturnType<typeof play>) => { if (!r.ok) throw new Error(r.error); return r; };

describe('搶紅包 成績與排行', () => {
  const t = at('2027-01-25T15:00:00');
  it('沒有編號、沒打完、分數不合理都不收', () => {
    expect(closeGrab(undefined, [], { runId: 'r1', score: 10, steal: 0, place: 1, humans: 1 }, t).ok).toBe(false);
    expect(play(undefined, t, {}, 40).ok).toBe(false);
    for (const o of [{ score: 9010 }, { score: 1403 }, { score: -10 }, { place: 5 }, { humans: 0 }, { steal: 1.5 }]) expect(play(undefined, t, o).ok).toBe(false);
    expect(play(undefined, t, { score: 0, steal: 0, place: 4 }).ok).toBe(true);
  });
  it('只有真人對戰拿第一才算搶贏；週榜跨週歸零', () => {
    const a = ok(play(undefined, t)).player, b = ok(play(a, t, { humans: 1, score: 2000 })), c = ok(play(b.player, t, { place: 2, score: 900 })).player;
    expect(b.record).toBe(true);
    expect(grabRows({ Machi: c }, [], t)[0]).toMatchObject({ best: 2000, week: 2000, wins: 1, steals: 36, plays: 3 });
    expect(grabRows({ Machi: c }, [], at('2027-02-01T00:00:01'))[0]).toMatchObject({ best: 2000, week: 0, wins: 1 });
    expect(grabRows({ Machi: c }, ['Machi'], t)).toHaveLength(0);
  });
  it('年夜飯搶菜用同一套格式，時間與上限不同', () => {
    const go = (score: number, secs: number) => NEWYEAR_GAMES.newyearDish.close({}, 'Machi', openRain([], 'r1', t).runs, { runId: 'r1', score, steal: 28, place: 1, humans: 2 }, t + secs * 1000).ok;
    expect([go(4305, 64), go(4305, 40), go(15_005, 64)]).toEqual([true, false, false]);
    expect([295, 300, 3000, 6000].map(score => goldFor('dish', { score }))).toEqual([0, 50, 231, 400]);
    expect(NEWYEAR_GAMES.newyearDish).toMatchObject({ gold: 'dish', boardKey: 'newyearDish:board' });
  });
  it('遊戲幣 50～400，未滿 200 分不給；已登記在對照表', () => {
    expect([190, 200, 1400, 2500, 5000].map(score => goldFor('grab', { score }))).toEqual([0, 50, 200, 357, 400]);
    expect(NEWYEAR_GAMES.newyearGrab.gold).toBe('grab');
  });
});
