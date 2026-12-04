/** 辦公室丟鼠大賽戰績榜：每個登入帳號累計一筆，只存 Durable Object storage，不寫進 JSON 快照。 */
export type MouseTossStats = {
  games: number; wins: number; throws: number; hits: number; incoming: number; taken: number; caught: number;
  streak: number; bestStreak: number; fastest: number; fastestDiff: number; lastMatch: string; lastAt: number;
};
export type MouseTossBoard = Record<string, MouseTossStats>;

export const MOUSE_TOSS_KEY = 'mouseTossRank';
const EMPTY: MouseTossStats = { games: 0, wins: 0, throws: 0, hits: 0, incoming: 0, taken: 0, caught: 0, streak: 0, bestStreak: 0, fastest: 0, fastestDiff: 0, lastMatch: '', lastAt: 0 };

/** 記一場。回傳錯誤訊息，成功回空字串；同一場重送不重複累計。 */
export function addMouseTossMatch(board: MouseTossBoard, user: string, payload: Record<string, unknown>, now: number): string {
  const whole = (key: string, min: number, max: number) => {
    const value = Number(payload[key]);
    return Number.isInteger(value) && value >= min && value <= max ? value : null;
  };
  const matchId = String(payload.matchId ?? '').slice(0, 40);
  const diff = whole('diff', 0, 2), seconds = whole('seconds', 3, 900), caught = whole('caught', 0, 40);
  const throws = whole('throws', 0, 600), incoming = whole('incoming', 0, 600);
  const hits = whole('hits', 0, throws ?? 0), taken = whole('taken', 0, incoming ?? 0);
  if (!matchId || diff === null || seconds === null || caught === null || throws === null || incoming === null || hits === null || taken === null) return '戰績格式不正確';
  const old = board[user] || EMPTY;
  if (old.lastMatch === matchId) return '';
  if (now - old.lastAt < 8000) return '送得太快了，請稍後再試';
  const win = payload.win === true, streak = win ? old.streak + 1 : 0;
  const faster = win && (!old.fastest || seconds < old.fastest);
  board[user] = {
    games: old.games + 1, wins: old.wins + (win ? 1 : 0),
    throws: old.throws + throws, hits: old.hits + hits, incoming: old.incoming + incoming, taken: old.taken + taken, caught: old.caught + caught,
    streak, bestStreak: Math.max(old.bestStreak, streak),
    fastest: faster ? seconds : old.fastest, fastestDiff: faster ? diff : old.fastestDiff,
    lastMatch: matchId, lastAt: now
  };
  return '';
}

export function mouseTossRows(board: MouseTossBoard, hidden: string[]) {
  const skip = new Set(hidden);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, { lastMatch: _match, ...stats }]) => ({ name, ...stats }));
}
