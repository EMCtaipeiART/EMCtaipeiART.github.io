/** 年貨大街「年獸來襲」：全公司共用一條血量。血量不另外存，直接加總每個人這一季的累計傷害，兩邊永遠對得上。 */
import { RAIN_LIMITS, rainWeek, type RainRun } from './newyear-rain';

export type BeastPlayer = {
  best: number; combo: number; lions: number; plays: number; lastAt: number; lastRun: string;
  week: string; weekBest: number;
  season: BeastSeason; total: number;                    // 這一季累計打了多少，換季歸零
  claimed: number;                                       // 擊退獎勵已經領了多少遊戲幣
};
export type BeastSeason = 'trial' | 'main';
export type BeastBoard = Record<string, BeastPlayer>;
export const BEAST_BOARD_KEY = 'newyearBeast:board';
export const beastRunsKey = (holder: string) => `newyearBeast:runs:${holder}`;
export const BEAST_START = Date.parse('2027-01-25T00:00:00+08:00');   // 正式開打；之前是試玩，傷害另外算、沒有擊退獎勵
export const BEAST_HP = 2_000_000, BEAST_REWARD = 2_000;              // 一般一場約 5,000～8,000 傷害，約 300 場打倒
const MAX_DAMAGE = 25_000, MAX_LIONS = 8;

export const beastSeason = (now: number): BeastSeason => now >= BEAST_START ? 'main' : 'trial';
export function beastPool(board: BeastBoard, now: number) {
  const season = beastSeason(now), list = Object.values(board).filter(p => p.season === season && p.total > 0);
  const dealt = list.reduce((sum, p) => sum + p.total, 0);
  return { season, hp: BEAST_HP, left: Math.max(0, BEAST_HP - dealt), people: list.length, down: dealt >= BEAST_HP, reward: season === 'main' ? BEAST_REWARD : 0 };
}
/** 還能領多少擊退獎勵：正式季、年獸倒了、自己出過手 */
export function beastDue(board: BeastBoard, holder: string, now: number): number {
  const p = board[holder], pool = beastPool(board, now);
  return pool.down && pool.reward && p && p.season === 'main' && p.total > 0 ? Math.max(0, pool.reward - p.claimed) : 0;
}

export type BeastResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: BeastPlayer };
export function closeBeast(old: BeastPlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number): BeastResult {
  const whole = (key: string, max: number) => {
    const v = Number(payload[key]);
    return Number.isInteger(v) && v >= 0 && v <= max ? v : null;
  };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  if (now - run.at < RAIN_LIMITS.minMs) return { ok: false, error: '這場還沒打完' };
  if (now - run.at > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const score = whole('score', MAX_DAMAGE), combo = whole('combo', 400), lions = whole('lions', MAX_LIONS);
  if (score === null || combo === null || lions === null) return { ok: false, error: '成績不正確' };
  const p: BeastPlayer = old ? { ...old } : { best: 0, combo: 0, lions: 0, plays: 0, lastAt: 0, lastRun: '', week: '', weekBest: 0, season: 'trial', total: 0, claimed: 0 };
  const record = score > p.best, week = rainWeek(run.at), season = beastSeason(run.at);   // 以開場時間算哪一季、哪一週
  p.best = Math.max(p.best, score); p.combo = Math.max(p.combo, combo); p.lions += lions; p.plays += 1; p.lastAt = now; p.lastRun = run.id;
  p.weekBest = p.week === week ? Math.max(p.weekBest, score) : score; p.week = week;
  if (p.season === season) p.total += score; else if (season === 'main') { p.season = season; p.total = score; }
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score, record, player: p };
}

export function beastRows(board: BeastBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), week = rainWeek(now), season = beastSeason(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => ({
    name, best: p.best, week: p.week === week ? p.weekBest : 0, total: p.season === season ? p.total : 0, combo: p.combo, plays: p.plays
  })).sort((a, b) => b.best - a.best);
}
