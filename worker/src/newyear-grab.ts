/** 年貨大街「搶紅包」：2～4 人同場 90 秒。單場分數分本週與總榜；另外計「搶贏次數」（場上至少兩位真人且拿第一）。 */
import { RAIN_LIMITS, rainWeek, type RainRun } from './newyear-rain';

export type GrabPlayer = { best: number; week: string; weekBest: number; wins: number; steals: number; plays: number; lastAt: number; lastRun: string };
export type GrabBoard = Record<string, GrabPlayer>;
export const GRAB_BOARD_KEY = 'newyearGrab:board';
export const grabRunsKey = (holder: string) => `newyearGrab:runs:${holder}`;
export const GRAB_LIMITS = { minMs: 80_000, maxScore: 9_000, maxSteals: 400 };   // 一般 1,000～2,500 分
export type GrabResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: GrabPlayer };

export function closeGrab(old: GrabPlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number): GrabResult {
  const whole = (key: string, min: number, max: number) => { const v = Number(payload[key]); return Number.isInteger(v) && v >= min && v <= max ? v : null; };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  const ms = now - run.at;
  if (ms < GRAB_LIMITS.minMs) return { ok: false, error: '這場還沒打完' };
  if (ms > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const score = whole('score', 0, GRAB_LIMITS.maxScore), steal = whole('steal', 0, GRAB_LIMITS.maxSteals), place = whole('place', 1, 4), humans = whole('humans', 1, 4);
  if (score === null || steal === null || place === null || humans === null || score % 10) return { ok: false, error: '成績不正確' };
  const p: GrabPlayer = old ? { ...old } : { best: 0, week: '', weekBest: 0, wins: 0, steals: 0, plays: 0, lastAt: 0, lastRun: '' };
  const record = score > p.best, week = rainWeek(run.at);
  if (p.week !== week) { p.week = week; p.weekBest = 0; }
  p.best = Math.max(p.best, score); p.weekBest = Math.max(p.weekBest, score);
  if (place === 1 && humans >= 2) p.wins += 1;
  p.steals += steal; p.plays += 1; p.lastAt = now; p.lastRun = run.id;
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score, record, player: p };
}

export function grabRows(board: GrabBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), week = rainWeek(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => ({
    name, best: p.best, week: p.week === week ? p.weekBest : 0, wins: p.wins, steals: p.steals, plays: p.plays
  })).sort((a, b) => b.best - a.best);
}
