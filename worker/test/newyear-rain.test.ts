import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { closeRain, isNoonRain, openRain, RAIN_LIMITS, rainRows, rainWeek, type RainPlayer } from '../src/newyear-rain';

const at = (s: string) => Date.parse(s + '+08:00');
const play = (old: RainPlayer | undefined, start: number, score: number, extra = {}) => {
  const { runs } = openRain([], 'r1', start);
  return closeRain(old, runs, { runId: 'r1', score, stack: 12, combo: 30, saved: 80, ...extra }, start + 62_000);
};
const ok = (r: ReturnType<typeof play>) => { if (!r.ok) throw new Error(r.error); return r; };

describe('整點紅包雨 場次與排行', () => {
  it('中午場只算台北 12:00～12:03 開場', () => {
    expect(isNoonRain(at('2027-01-18T11:59:50'))).toBe(false);
    expect(isNoonRain(at('2027-01-18T12:00:00'))).toBe(true);
    expect(isNoonRain(at('2027-01-18T12:03:04'))).toBe(true);
    expect(isNoonRain(at('2027-01-18T12:03:06'))).toBe(false);
  });
  it('沒有編號、太快、太久、分數離譜都不收；交過的編號不能再用', () => {
    const t = at('2027-01-18T15:00:00'), { runs } = openRain([], 'r1', t), body = { runId: 'r1', score: 3000, stack: 10, combo: 20, saved: 50 };
    expect(closeRain(undefined, runs, { ...body, runId: 'x' }, t + 60_000).error).not.toBe('');
    expect(closeRain(undefined, runs, body, t + 10_000).error).not.toBe('');
    expect(closeRain(undefined, runs, body, t + RAIN_LIMITS.maxMs + 1).error).not.toBe('');
    expect(closeRain(undefined, runs, { ...body, score: 40_001 }, t + 60_000).error).not.toBe('');
    expect(closeRain(undefined, runs, { ...body, score: 12.5 }, t + 60_000).error).not.toBe('');
    const done = ok(closeRain(undefined, runs, body, t + 60_000));
    expect(done).toMatchObject({ score: 3000, record: true, runs: [] });
    expect(closeRain(done.player, done.runs, body, t + 61_000).error).not.toBe('');
  });
  it('最高分只增不減；週榜跨週、中午榜跨日歸零', () => {
    const noon = at('2027-01-18T12:01:00');                       // 週一
    const a = ok(play(undefined, noon, 5000)).player;
    const b = ok(play(a, at('2027-01-18T15:00:00'), 3000));
    expect(b.record).toBe(false);
    expect(rainRows({ Machi: b.player }, [], at('2027-01-18T18:00:00'))[0]).toMatchObject({ best: 5000, week: 5000, noon: 5000, plays: 2, saved: 160 });
    expect(rainRows({ Machi: b.player }, [], at('2027-01-19T09:00:00'))[0]).toMatchObject({ best: 5000, week: 5000, noon: 0 });
    expect(rainRows({ Machi: b.player }, [], at('2027-01-25T00:00:01'))[0]).toMatchObject({ best: 5000, week: 0 });
    expect(rainWeek(at('2027-01-24T23:59:59'))).toBe('2027-01-18');
    expect(rainRows({ Machi: b.player }, ['Machi'], noon)).toHaveLength(0);
  });
  it('遊戲幣：太低不給，一場 50～400', () => {
    expect([100, 600, 4000, 6000, 20_000].map(score => goldFor('rain', { score }))).toEqual([0, 50, 200, 300, 400]);
  });
});
