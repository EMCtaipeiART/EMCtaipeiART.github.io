/** 辦公室丟鼠大賽戰績榜：每個登入帳號累計一筆，只存 Durable Object storage，不寫進 JSON 快照。 */
export type MouseTossStats = {
  games: number; wins: number; throws: number; hits: number; incoming: number; taken: number; caught: number;
  streak: number; bestStreak: number; fastest: number; fastestDiff: number; lastMatch: string; lastAt: number;
  pvp?: number; pvpWins?: number;                       // 連線對戰場數與勝場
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
  const win = payload.win === true, online = payload.online === true, streak = win ? old.streak + 1 : 0;
  const faster = win && !online && (!old.fastest || seconds < old.fastest);   // 最快下班只算打電腦
  board[user] = {
    games: old.games + 1, wins: old.wins + (win ? 1 : 0),
    throws: old.throws + throws, hits: old.hits + hits, incoming: old.incoming + incoming, taken: old.taken + taken, caught: old.caught + caught,
    streak, bestStreak: Math.max(old.bestStreak, streak),
    fastest: faster ? seconds : old.fastest, fastestDiff: faster ? diff : old.fastestDiff,
    lastMatch: matchId, lastAt: now,
    pvp: (old.pvp || 0) + (online ? 1 : 0), pvpWins: (old.pvpWins || 0) + (online && win ? 1 : 0)
  };
  return '';
}

export function mouseTossRows(board: MouseTossBoard, hidden: string[]) {
  const skip = new Set(hidden);
  return Object.entries(board).filter(([name]) => !skip.has(name)).map(([name, { lastMatch: _match, ...stats }]) => ({ name, ...stats }));
}

/* ── 道具商店：用遊戲幣買，撿起來用一次扣一個。價格要改在這裡（畫面照這裡顯示）。 ── */
export const TOSS_PRICES: Record<string, number> = { snack: 150, shield: 120, homing: 150, triple: 150, freeze: 100, report: 200 };
export const TOSS_LOAD_MAX = 3, TOSS_STOCK_MAX = 99;
export type TossBag = { stock: Record<string, number>; load: string[]; done: string[] };   // done＝處理過的購買／使用編號
export const tossBagKey = (holder: string) => `mouseTossBag:${holder}`;
export const readBag = (raw?: TossBag): TossBag => ({ stock: { ...(raw?.stock || {}) }, load: [...(raw?.load || [])], done: [...(raw?.done || [])] });
const isItem = (id: string) => Object.prototype.hasOwnProperty.call(TOSS_PRICES, id);
const remember = (bag: TossBag, id: string) => { bag.done = [...bag.done, id].slice(-300); };

/** 買道具：直接改傳入的背包與錢包。回傳錯誤訊息，成功回空字串；同一個編號重送不會重複扣款。 */
export function buyTossItem(bag: TossBag, wallet: { balance: number }, item: string, qty: number, requestId: string): string {
  if (!isItem(item) || !Number.isInteger(qty) || qty < 1 || qty > 20 || !requestId) return '購買資料不正確';
  if (bag.done.includes('buy:' + requestId)) return '';
  const owned = bag.stock[item] || 0, cost = TOSS_PRICES[item] * qty;
  if (owned + qty > TOSS_STOCK_MAX) return `同一種道具最多放 ${TOSS_STOCK_MAX} 個`;
  if (wallet.balance < cost) return '遊戲幣不夠';
  wallet.balance -= cost;
  bag.stock[item] = owned + qty;
  if (!owned && !bag.load.includes(item) && bag.load.length < TOSS_LOAD_MAX) bag.load = [...bag.load, item];
  remember(bag, 'buy:' + requestId);
  return '';
}
export function useTossItem(bag: TossBag, item: string, useId: string): string {
  if (!isItem(item) || !useId) return '使用資料不正確';
  if (bag.done.includes('use:' + useId)) return '';
  if (!(bag.stock[item] > 0)) return '這個道具用完了';
  bag.stock[item] -= 1;
  remember(bag, 'use:' + useId);
  return '';
}
export function equipTossItems(bag: TossBag, load: unknown): string {
  if (!Array.isArray(load)) return '道具清單不正確';
  const next = [...new Set(load.map(String))].filter(isItem);
  if (next.length > TOSS_LOAD_MAX) return `最多帶 ${TOSS_LOAD_MAX} 種道具上場`;
  bag.load = next;
  return '';
}
