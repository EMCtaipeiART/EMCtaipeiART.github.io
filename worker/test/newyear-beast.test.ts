import { describe, expect, it } from 'vitest';
import { goldFor } from '../src/game-gold';
import { BEAST_HP, BEAST_REWARD, BEAST_START, beastDue, beastPool, beastRows, closeBeast, type BeastPlayer } from '../src/newyear-beast';
import { openRain } from '../src/newyear-rain';

const play = (old: BeastPlayer | undefined, start: number, score: number, secs = 62, extra = {}) =>
  closeBeast(old, openRain([], 'r1', start).runs, { runId: 'r1', score, combo: 20, lions: 2, ...extra }, start + secs * 1000);
const ok = (r: ReturnType<typeof play>) => { if (!r.ok) throw new Error(r.error); return r.player; };
const T = BEAST_START + 3600_000, TRIAL = BEAST_START - 86400_000;

describe('年獸來襲 共用血量與排行', () => {
  it('時間不夠、數字不合理都不收', () => {
    expect(play(undefined, T, 5000, 30).ok).toBe(false);
    expect(play(undefined, T, 99999).ok).toBe(false);
    expect(play(undefined, T, -5).ok).toBe(false);
    expect(play(undefined, T, 5000, 62, { lions: 50 }).ok).toBe(false);
    expect(closeBeast(undefined, [], { runId: 'r1', score: 1, combo: 1, lions: 0 }, T).ok).toBe(false);
  });
  it('血量＝大家累計傷害；試玩的傷害不帶進正式季，紀錄保留', () => {
    const a = ok(play(undefined, TRIAL, 6000)), b = ok(play(a, TRIAL, 4000));
    expect(b).toMatchObject({ best: 6000, total: 10000, plays: 2, season: 'trial' });
    expect(beastPool({ A: b }, TRIAL)).toMatchObject({ season: 'trial', left: BEAST_HP - 10000, people: 1, reward: 0 });
    expect(beastPool({ A: b }, T)).toMatchObject({ season: 'main', left: BEAST_HP, people: 0 });
    const c = ok(play(b, T, 3000));
    expect(c).toMatchObject({ best: 6000, total: 3000, season: 'main' });
    expect(beastPool({ A: c, B: ok(play(undefined, T, 7000)) }, T).left).toBe(BEAST_HP - 10000);
    expect(beastRows({ A: c }, [], T)[0]).toMatchObject({ total: 3000, best: 6000 });
    expect(beastRows({ A: c }, ['A'], T)).toHaveLength(0);
  });
  it('擊退獎勵：正式季、打倒了、出過手的人才有，領過就扣掉', () => {
    const p = ok(play(undefined, T, 5000)), big = { ...p, total: BEAST_HP };
    expect(beastDue({ A: p }, 'A', T)).toBe(0);
    expect(beastDue({ A: p, B: big }, 'A', T)).toBe(BEAST_REWARD);
    expect(beastDue({ A: { ...p, claimed: 1500 }, B: big }, 'A', T)).toBe(BEAST_REWARD - 1500);
    expect(beastDue({ B: big }, 'C', T)).toBe(0);
    expect(beastDue({ B: { ...big, season: 'trial' } }, 'B', TRIAL)).toBe(0);
  });
  it('遊戲幣：1,500 起算，一場 75～400', () => {
    expect([1499, 1500, 6000, 12000].map(score => goldFor('beast', { score }))).toEqual([0, 75, 300, 400]);
  });
});
