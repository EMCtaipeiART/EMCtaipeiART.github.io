/** 年貨大街「羊羊疊疊樂」：成績與排行。場次編號沿用紅包雨的 openRain；比的是最高疊到幾層，同層數比完美次數。 */
import { RAIN_LIMITS, rainWeek, type RainRun } from './newyear-rain';

export type SheepPlayer = {
  best: number; bestPerfect: number; combo: number; plays: number; lastAt: number; lastRun: string;
  week: string; weekBest: number; weekPerfect: number;
};
export type SheepBoard = Record<string, SheepPlayer>;
export const SHEEP_BOARD_KEY = 'newyearSheep:board';
export const sheepRunsKey = (holder: string) => `newyearSheep:runs:${holder}`;
export const SHEEP_LIMITS = { minMs: 5_000, maxLayers: 500, perSecond: 2.2 };   // 一隻從放下到下一隻至少約 0.7 秒，金羊一次三層

export type SheepResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: SheepPlayer };
const higher = (a: number, ap: number, b: number, bp: number) => a > b || (a === b && ap > bp);

export function closeSheep(old: SheepPlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number): SheepResult {
  const whole = (key: string, max: number) => {
    const v = Number(payload[key]);
    return Number.isInteger(v) && v >= 0 && v <= max ? v : null;
  };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  const ms = now - run.at;
  if (ms < SHEEP_LIMITS.minMs) return { ok: false, error: '這場還沒打完' };
  if (ms > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const score = whole('score', SHEEP_LIMITS.maxLayers), perfect = whole('perfect', SHEEP_LIMITS.maxLayers), combo = whole('combo', SHEEP_LIMITS.maxLayers);
  if (score === null || perfect === null || combo === null || combo > perfect || score > ms / 1000 * SHEEP_LIMITS.perSecond + 4) return { ok: false, error: '成績不正確' };
  const p: SheepPlayer = old ? { ...old } : { best: 0, bestPerfect: 0, combo: 0, plays: 0, lastAt: 0, lastRun: '', week: '', weekBest: 0, weekPerfect: 0 };
  const record = score > p.best, week = rainWeek(run.at);
  if (higher(score, perfect, p.best, p.bestPerfect)) { p.best = score; p.bestPerfect = perfect; }
  if (p.week !== week) { p.week = week; p.weekBest = 0; p.weekPerfect = 0; }
  if (higher(score, perfect, p.weekBest, p.weekPerfect)) { p.weekBest = score; p.weekPerfect = perfect; }
  p.combo = Math.max(p.combo, combo); p.plays += 1; p.lastAt = now; p.lastRun = run.id;
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score, record, player: p };
}

export function sheepRows(board: SheepBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), week = rainWeek(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => ({
    name, best: p.best, bestPerfect: p.bestPerfect, week: p.week === week ? p.weekBest : 0, weekPerfect: p.week === week ? p.weekPerfect : 0, combo: p.combo, plays: p.plays
  })).sort((a, b) => b.best - a.best || b.bestPerfect - a.bestPerfect);
}
