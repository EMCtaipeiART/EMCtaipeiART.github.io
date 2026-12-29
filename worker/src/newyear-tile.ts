/** 年貨大街「麻將消消樂」：每天一副全公司同題，比誰胡牌用時最短。時間單位是 0.1 秒（含道具加時）。沒胡的記剩幾張，排在胡牌的人後面。 */
import { RAIN_LIMITS, rainDay, type RainRun } from './newyear-rain';

export type TilePlayer = {
  best: number; days: number; combo: number; plays: number; lastAt: number; lastRun: string;   // best：歷來最快；days：胡過牌的天數
  day: string; dayBest: number; dayLeft: number;                                                // 今天這副：最快用時（0＝還沒胡）、最少剩幾張
};
export type TileBoard = Record<string, TilePlayer>;
export const TILE_BOARD_KEY = 'newyearTile:board';
export const tileRunsKey = (holder: string) => `newyearTile:runs:${holder}`;
export const TILE_LIMITS = { tiles: 99, fine: 100, minPlay: 200, maxTime: 18_000 };             // 99 張最快也要 20 秒

/** 發遊戲幣用的分數：胡牌 150～400（75 秒內滿分），沒胡但消掉 50 張以上給 50。前台 tile-logic.js 的 tilePoints 要一致 */
export const tilePoints = (win: boolean, time: number, left: number) => win ? Math.max(150, Math.min(400, Math.round(400 - (time / 10 - 75) * 1.4))) : Math.min(50, TILE_LIMITS.tiles - left);

export type TileResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: TilePlayer };
export function closeTile(old: TilePlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number): TileResult {
  const whole = (key: string, max: number) => {
    const v = Number(payload[key]);
    return Number.isInteger(v) && v >= 0 && v <= max ? v : null;
  };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  const ms = now - run.at;
  if (ms > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const day = String(payload.day ?? '');
  if (day !== rainDay(run.at - 60_000) && day !== rainDay(run.at + 60_000)) return { ok: false, error: '這副不是今天的牌，不列入紀錄' };
  const time = whole('time', TILE_LIMITS.maxTime), left = whole('left', TILE_LIMITS.tiles), tools = whole('tools', 3), combo = whole('combo', 33), win = left === 0;
  if (time === null || left === null || tools === null || combo === null || left % 3 !== 0) return { ok: false, error: '成績不正確' };
  const played = time - tools * TILE_LIMITS.fine;
  if (played < 0 || played * 100 > ms + 3000 || (win && played < TILE_LIMITS.minPlay) || Number(payload.score) !== tilePoints(win, time, left)) return { ok: false, error: '成績不正確' };
  const p: TilePlayer = old ? { ...old } : { best: 0, days: 0, combo: 0, plays: 0, lastAt: 0, lastRun: '', day: '', dayBest: 0, dayLeft: 0 };
  const record = win && (!p.best || time < p.best), first = p.day !== day;
  // 跨日前開場、跨日後才交，而且已經有新一天的成績：不倒退
  if (first && day < p.day) return { ok: false, error: '這副已經換成新的牌，不列入紀錄' };
  if (first) { p.day = day; p.dayBest = 0; p.dayLeft = TILE_LIMITS.tiles; }
  if (win) { if (!p.dayBest) p.days += 1; p.dayBest = p.dayBest ? Math.min(p.dayBest, time) : time; }
  p.dayLeft = Math.min(p.dayLeft, left);
  if (record) p.best = time;
  p.combo = Math.max(p.combo, combo); p.plays += 1; p.lastAt = now; p.lastRun = run.id;
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score: tilePoints(win, time, left), record, player: p };
}

export function tileRows(board: TileBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), day = rainDay(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => {
    const today = p.day === day;
    return { name, best: p.best, days: p.days, day: today ? p.dayBest : 0, left: today && !p.dayBest ? p.dayLeft : 0, combo: p.combo, plays: p.plays };
  });
}
