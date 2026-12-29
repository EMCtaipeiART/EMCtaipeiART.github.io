import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { openRain } from '../src/newyear-rain';
import { closeSheep, sheepRows, type SheepPlayer } from '../src/newyear-sheep';

const at = (s: string) => Date.parse(s + '+08:00');
const play = (old: SheepPlayer | undefined, start: number, score: number, perfect = 5, secs = 50) =>
  closeSheep(old, openRain([], 'r1', start).runs, { runId: 'r1', score, perfect, combo: Math.min(3, perfect) }, start + secs * 1000);
const ok = (r: ReturnType<typeof play>) => { if (!r.ok) throw new Error(r.error); return r; };

describe('羊羊疊疊樂 成績與排行', () => {
  const t = at('2027-01-18T15:00:00');
  it('沒有編號、時間太短、層數快得不合理都不收', () => {
    expect(closeSheep(undefined, [], { runId: 'r1', score: 10, perfect: 1, combo: 1 }, t).ok).toBe(false);
    expect(play(undefined, t, 5, 1, 2).ok).toBe(false);
    expect(play(undefined, t, 200, 5, 30).ok).toBe(false);
    expect(play(undefined, t, 30.5).ok).toBe(false);
    expect(play(undefined, t, 30).ok).toBe(true);
    expect(play(undefined, t, 0, 0).ok).toBe(true);
  });
  it('比層數，同層數比完美次數；週榜跨週歸零', () => {
    const a = ok(play(undefined, t, 30, 5)).player, b = ok(play(a, t, 30, 9)), c = ok(play(b.player, t, 12, 12)).player;
    expect(b.record).toBe(false);
    expect(sheepRows({ Machi: c }, [], t)[0]).toMatchObject({ best: 30, bestPerfect: 9, week: 30, weekPerfect: 9, plays: 3 });
    expect(sheepRows({ Machi: c }, [], at('2027-01-25T00:00:01'))[0]).toMatchObject({ best: 30, week: 0 });
    const d = ok(play(undefined, t, 30, 2)).player;
    expect(sheepRows({ Anna: d, Machi: c }, [], t).map(r => r.name)).toEqual(['Machi', 'Anna']);
    expect(sheepRows({ Anna: d, Machi: c }, ['Machi'], t)).toHaveLength(1);
  });
  it('遊戲幣：5 層起算，一場 50～400', () => {
    expect([4, 5, 31, 46, 90].map(score => goldFor('sheep', { score }))).toEqual([0, 50, 217, 322, 400]);
  });
});
