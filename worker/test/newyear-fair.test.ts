import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { closeFair, FAIR_LIMITS, fairRows, type FairBoard } from '../src/newyear-fair';
import { NEWYEAR_GAMES } from '../src/newyear-games';
import { openRain } from '../src/newyear-rain';

const T0 = Date.UTC(2027, 1, 3, 2), DAY = 86_400_000;            // 台北 2027/2/3（三）10:00
describe('年貨大街：山頂老夜市', () => {
  const play = (old: any, score: number, at = T0, ms = 60_000, more = {}) => { const { runs, run } = openRain([], 'r' + at + score, at); return closeFair(old, runs, { runId: run.id, score, combo: 5, count: 12, ...more }, at + ms, FAIR_LIMITS.ring); };
  it('留單場最高、週榜跨週歸零', () => {
    const a = play(undefined, 5000); expect(a).toMatchObject({ ok: true, record: true, player: { best: 5000, weekBest: 5000, plays: 1 } });
    if (!a.ok) return; const b = play(a.player, 3000, T0 + 7 * DAY); expect(b).toMatchObject({ ok: true, record: false, player: { best: 5000, weekBest: 3000, plays: 2 } });
    if (!b.ok) return; const board: FairBoard = { 甲: b.player, 乙: { ...a.player, best: 9000 } };
    expect(fairRows(board, [], T0 + 7 * DAY).map(r => [r.name, r.best, r.week])).toEqual([['乙', 9000, 0], ['甲', 5000, 3000]]); expect(fairRows(board, ['乙'], T0)).toHaveLength(1);
  });
  it('擋掉重複、太快、太久、亂送的分數', () => {
    const { runs, run } = openRain([], 'x', T0), ok = { runId: 'x', score: 100, combo: 1, count: 1 };
    const first = closeFair(undefined, runs, ok, T0 + 30_000, FAIR_LIMITS.ring); expect(first.ok).toBe(true); if (first.ok) expect(closeFair(first.player, first.runs, ok, T0 + 31_000, FAIR_LIMITS.ring).ok).toBe(false);
    expect(run.id).toBe('x'); expect(closeFair(undefined, runs, ok, T0 + 1000, FAIR_LIMITS.ring).ok).toBe(false); expect(closeFair(undefined, runs, ok, T0 + 31 * 60_000, FAIR_LIMITS.ring).ok).toBe(false);
    for (const bad of [{ score: -1 }, { score: 1.5 }, { score: 90_000 }, { combo: 'x' }, { count: 99_999 }]) expect(play(undefined, 100, T0, 20_000, bad).ok).toBe(false);
  });
  it('四款都接上，遊戲幣在 50～400', () => {
    for (const [action, game] of [['newyearPin', 'pin'], ['newyearPoke', 'poke'], ['newyearRing', 'ring'], ['newyearScoop', 'scoop']]) { expect(NEWYEAR_GAMES[action].gold).toBe(game); expect(goldFor(game, { score: 0 })).toBe(0); expect(goldFor(game, { score: 3000 })).toBeGreaterThanOrEqual(50); expect(goldFor(game, { score: 9_999_999 })).toBe(400); }
    expect(new Set(Object.values(NEWYEAR_GAMES).map(g => g.boardKey)).size).toBe(Object.keys(NEWYEAR_GAMES).length);
  });
});
