import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { NEWYEAR_GAMES } from '../src/newyear-games';
import { openRain } from '../src/newyear-rain';
import { closeTile, tilePoints, tileRows, type TilePlayer } from '../src/newyear-tile';

const at = (s: string) => Date.parse(s + '+08:00');
const play = (old: TilePlayer | undefined, start: number, time: number, left = 0, more: Record<string, unknown> = {}) =>
  closeTile(old, openRain([], 'r1', start).runs, { runId: 'r1', time, left, tools: 0, combo: 4, day: new Date(start + 288e5).toISOString().slice(0, 10), score: tilePoints(left === 0, time, left), ...more }, start + 200_000);
const ok = (r: ReturnType<typeof play>) => { if (!r.ok) throw new Error(r.error); return r; };

describe('麻將消消樂 成績與排行', () => {
  const t = at('2027-02-01T10:00:00');
  it('不合理的成績不收', () => {
    expect(closeTile(undefined, [], { runId: 'r1' }, t).ok).toBe(false);
    expect(play(undefined, t, 1234).ok).toBe(true);
    expect(play(undefined, t, 150).ok).toBe(false);                       // 15 秒胡牌
    expect(play(undefined, t, 2500).ok).toBe(false);                      // 比實際經過的時間還長
    expect(play(undefined, t, 2150, 0, { tools: 3 }).ok).toBe(true);      // 含三次道具加時
    expect(play(undefined, t, 320, 0, { tools: 2 }).ok).toBe(false);
    expect(play(undefined, t, 1234, 5).ok).toBe(false);                   // 剩的張數一定是 3 的倍數
    expect(play(undefined, t, 1234, 0, { score: 400 }).ok).toBe(false);
    expect(play(undefined, t, 1234, 0, { day: '2027-01-31' }).ok).toBe(false);
  });
  it('跨日前後一分鐘開場都認，已有新一天的成績就不倒退', () => {
    const late = at('2027-02-01T23:59:40'), old = ok(play(undefined, late, 900, 0, { day: '2027-02-02' })).player;
    expect(old.day).toBe('2027-02-02');
    expect(play(old, late, 800, 0, { day: '2027-02-01' }).ok).toBe(false);
  });
  it('今天比最快，胡過的天數一天只算一次，沒胡的記剩幾張', () => {
    const a = ok(play(undefined, t, 1500, 30)).player;
    expect(tileRows({ Machi: a }, [], t)[0]).toMatchObject({ day: 0, left: 30, best: 0, days: 0 });
    const b = ok(play(a, t, 1500)), c = ok(play(b.player, t, 1200)), d = ok(play(c.player, t, 1300)).player;
    expect([b.record, c.record, d.days, d.plays]).toEqual([true, true, 1, 4]);
    expect(tileRows({ Machi: d }, [], t)[0]).toMatchObject({ day: 1200, left: 0, best: 1200, days: 1 });
    const next = at('2027-02-02T09:00:00'), e = ok(play(d, next, 1400)).player;
    expect(tileRows({ Machi: d }, [], next)[0]).toMatchObject({ day: 0, left: 0, best: 1200 });
    expect(tileRows({ Machi: e }, [], next)[0]).toMatchObject({ day: 1400, best: 1200, days: 2 });
    expect(tileRows({ Machi: e }, ['Machi'], next)).toHaveLength(0);
  });
  it('遊戲幣：胡牌 150～400，消掉 50 張以上給 50', () => {
    expect([[true, 700, 0], [true, 1300, 0], [true, 6000, 0], [false, 900, 48], [false, 900, 60]].map(([w, s, l]) => goldFor('tile', { score: tilePoints(w as boolean, s as number, l as number) }))).toEqual([400, 323, 150, 50, 0]);
    expect(NEWYEAR_GAMES.newyearTile).toMatchObject({ gold: 'tile', boardKey: 'newyearTile:board' });
  });
});
