/** 年貨大街「山頂老夜市」四款（綿羊彈珠台、戳戳樂、套圈圈、撈元寶）：成績與排行共用一份。場次編號沿用紅包雨的 openRain，比單場最高分。 */
import { RAIN_LIMITS, rainWeek, type RainRun } from './newyear-rain';

export type FairPlayer = { best: number; combo: number; count: number; plays: number; lastAt: number; lastRun: string; week: string; weekBest: number };
export type FairBoard = Record<string, FairPlayer>;
/** minMs 最短一場；maxScore 單場上限；perSecond 平均每秒最多幾分（擋明顯亂送的數字）；burst 開頭多給的空間 */
export type FairLimits = { minMs: number; maxScore: number; perSecond: number; burst: number };
export const FAIR_LIMITS: Record<string, FairLimits> = {
  pin: { minMs: 8_000, maxScore: 5_000_000, perSecond: 2_500, burst: 10_000 },
  poke: { minMs: 40_000, maxScore: 400_000, perSecond: 700, burst: 3_000 },
  ring: { minMs: 5_000, maxScore: 100_000, perSecond: 2_000, burst: 4_000 },
  scoop: { minMs: 3_000, maxScore: 60_000, perSecond: 600, burst: 3_000 }
};
export const fairBoardKey = (game: string) => `newyear-${game}:board`;
export const fairRunsKey = (game: string) => (holder: string) => `newyear-${game}:runs:${holder}`;

export type FairResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: FairPlayer };
export function closeFair(old: FairPlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number, limits: FairLimits): FairResult {
  const whole = (key: string, max: number) => { const v = Number(payload[key]); return Number.isInteger(v) && v >= 0 && v <= max ? v : null; };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  const ms = now - run.at;
  if (ms < limits.minMs) return { ok: false, error: '這場還沒打完' };
  if (ms > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const score = whole('score', limits.maxScore), combo = whole('combo', 5_000), count = whole('count', 5_000);
  if (score === null || combo === null || count === null || score > ms / 1000 * limits.perSecond + limits.burst) return { ok: false, error: '成績不正確' };
  const p: FairPlayer = old ? { ...old } : { best: 0, combo: 0, count: 0, plays: 0, lastAt: 0, lastRun: '', week: '', weekBest: 0 };
  const record = score > p.best, week = rainWeek(run.at);
  p.best = Math.max(p.best, score); p.weekBest = p.week === week ? Math.max(p.weekBest, score) : score; p.week = week;
  p.combo = Math.max(p.combo, combo); p.count = Math.max(p.count, count); p.plays += 1; p.lastAt = now; p.lastRun = run.id;
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score, record, player: p };
}

export function fairRows(board: FairBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), week = rainWeek(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => ({ name, best: p.best, week: p.week === week ? p.weekBest : 0, combo: p.combo, count: p.count, plays: p.plays })).sort((a, b) => b.best - a.best);
}
