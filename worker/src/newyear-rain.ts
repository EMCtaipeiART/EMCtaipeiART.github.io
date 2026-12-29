/** 年貨大街「整點紅包雨」：場次與排行。只存 Durable Object storage，不寫進 JSON 快照。
 *  開場領場次編號（start），結束憑編號交成績（save）：一個編號只能用一次，而且真的過了一場的時間才收。 */
export type RainRun = { id: string; at: number; noon: boolean };
export type RainPlayer = {
  best: number; bestAt: number; stack: number; combo: number; plays: number; saved: number; lastAt: number; lastRun: string;   // lastRun：上一個收過的場次，斷線重送時不當成錯誤
  week: string; weekBest: number;                       // 台北時間週一起算
  noonDay: string; noonBest: number;                    // 中午 12:00～12:03 開場的場次，當天有效
};
export type RainBoard = Record<string, RainPlayer>;

export const RAIN_BOARD_KEY = 'newyearRain:board';
export const rainRunsKey = (holder: string) => `newyearRain:runs:${holder}`;
export const RAIN_LIMITS = { minMs: 55_000, maxMs: 30 * 60_000, maxScore: 40_000, runs: 3 };

const TZ = 8 * 3600_000, DAY = 86_400_000;
export const rainDay = (now: number) => new Date(now + TZ).toISOString().slice(0, 10);
export function rainWeek(now: number): string {
  const d = new Date(now + TZ), back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * DAY).toISOString().slice(0, 10);
}
/** 中午場：12:00～12:03 之間開場，前後各放寬 5 秒給網路延遲 */
export function isNoonRain(now: number): boolean {
  const s = ((now + TZ) % DAY) / 1000;
  return s >= 12 * 3600 - 5 && s < 12 * 3600 + 185;
}

export function openRain(runs: RainRun[] | undefined, id: string, now: number): { runs: RainRun[]; run: RainRun } {
  const run = { id, at: now, noon: isNoonRain(now) };
  return { run, runs: [...(runs || []).filter(r => now - r.at < RAIN_LIMITS.maxMs), run].slice(-RAIN_LIMITS.runs) };
}

export type RainResult = { ok: false; error: string } | { ok: true; error: ''; run: RainRun; runs: RainRun[]; score: number; record: boolean; player: RainPlayer };
/** 驗證並算出新的個人紀錄；不改傳入的資料。 */
export function closeRain(old: RainPlayer | undefined, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number): RainResult {
  const whole = (key: string, max: number) => {
    const v = Number(payload[key]);
    return Number.isInteger(v) && v >= 0 && v <= max ? v : null;
  };
  const run = (runs || []).find(r => r.id === String(payload.runId ?? ''));
  if (!run) return { ok: false, error: '這場沒有場次編號或已經交過成績' };
  if (now - run.at < RAIN_LIMITS.minMs) return { ok: false, error: '這場還沒打完' };
  if (now - run.at > RAIN_LIMITS.maxMs) return { ok: false, error: '這場放太久了，不列入紀錄' };
  const score = whole('score', RAIN_LIMITS.maxScore), stack = whole('stack', 24), combo = whole('combo', 1000), saved = whole('saved', 1000);
  if (score === null || stack === null || combo === null || saved === null) return { ok: false, error: '成績不正確' };
  const p: RainPlayer = old ? { ...old } : { best: 0, bestAt: 0, stack: 0, combo: 0, plays: 0, saved: 0, lastAt: 0, lastRun: '', week: '', weekBest: 0, noonDay: '', noonBest: 0 };
  const record = score > p.best, week = rainWeek(run.at), day = rainDay(run.at);
  if (record) { p.best = score; p.bestAt = now; }
  p.stack = Math.max(p.stack, stack); p.combo = Math.max(p.combo, combo);
  p.plays += 1; p.saved += saved; p.lastAt = now; p.lastRun = run.id;
  p.weekBest = p.week === week ? Math.max(p.weekBest, score) : score; p.week = week;
  if (run.noon) { p.noonBest = p.noonDay === day ? Math.max(p.noonBest, score) : score; p.noonDay = day; }
  return { ok: true, error: '', run, runs: (runs || []).filter(r => r !== run), score, record, player: p };
}

/** 給前台的排行：過期的週榜、中午榜算 0 */
export function rainRows(board: RainBoard, hidden: string[], now: number) {
  const skip = new Set(hidden), week = rainWeek(now), day = rainDay(now);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, p]) => ({
    name, best: p.best, week: p.week === week ? p.weekBest : 0, noon: p.noonDay === day ? p.noonBest : 0, stack: p.stack, combo: p.combo, plays: p.plays, saved: p.saved
  })).sort((a, b) => b.best - a.best);
}
