/** 遊戲幣（和平台幣分開的另一個錢包）：數值以「辦公室翻身記」金幣為基準。只存 Durable Object storage，不寫進 JSON 快照。 */
export const GAME_GOLD_DAILY_CAP = 5000;   // 翻身記以外的小遊戲合計，每人每天（台北時間）最多領這麼多

export type GameGoldWallet = {
  balance: number; total: number; day: string; today: number;
  refs: Array<[string, number]>;                       // 每個場次已經發了多少（重送不重複發）
  lastAt: Record<string, number>;                      // 前端自行回報的遊戲：上一次領取時間
  log: Array<{ at: number; game: string; amount: number }>;
};
export type GameGoldResult = { awarded: number; balance: number; today: number; cap: number };

export const goldWalletKey = (holder: string) => `gameGold:${holder}`;
const taipeiDay = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 各遊戲一場可以領多少。數值要調整都在這裡。 */
export function goldFor(game: string, data: { win?: boolean; diff?: number; score?: number }): number {
  const score = Number(data.score) || 0;
  if (game === 'toss') return data.win ? [200, 300, 450][Number(data.diff)] ?? 300 : 50;
  if (game === 'duel' || game === 'soccer') return data.win ? 300 : 80;
  if (game === 'hoops' || game === 'deadline' || game === 'deadline2') return score < 100 ? 0 : clamp(Math.round(score / 10), 50, 400);
  if (game === 'vent') return score < 500 ? 0 : clamp(Math.round(score / 20), 50, 300);
  // 遠征隊：單場打贏 500；劇情模式五關打完才送一次成績（總分遠高於單場），一次給五關
  if (game === 'exp') return score <= 0 ? 0 : score > 20000 ? 2500 : 500;
  return 0;
}

export function readWallet(raw: GameGoldWallet | undefined, now: number): GameGoldWallet {
  const wallet: GameGoldWallet = raw ? { ...raw, refs: [...raw.refs], lastAt: { ...raw.lastAt }, log: [...raw.log] } : { balance: 0, total: 0, day: '', today: 0, refs: [], lastAt: {}, log: [] };
  if (wallet.day !== taipeiDay(now)) { wallet.day = taipeiDay(now); wallet.today = 0; }
  return wallet;
}

/** 讓場次 ref 的累計發放量補到 target（受每日上限限制）。直接改傳入的錢包，回傳這次實際發了多少。 */
export function grantGold(wallet: GameGoldWallet, game: string, target: number, ref: string, now: number): number {
  const index = wallet.refs.findIndex(item => item[0] === ref);
  const already = index >= 0 ? wallet.refs[index][1] : 0;
  const amount = Math.min(Math.max(0, Math.floor(target) - already), GAME_GOLD_DAILY_CAP - wallet.today);
  if (amount <= 0) return 0;
  wallet.balance += amount; wallet.total += amount; wallet.today += amount;
  if (index >= 0) wallet.refs[index] = [ref, already + amount];
  else wallet.refs = [...wallet.refs, [ref, amount] as [string, number]].slice(-200);
  wallet.log = [...wallet.log, { at: now, game, amount }].slice(-50);
  return amount;
}

export const goldResult = (wallet: GameGoldWallet, awarded: number): GameGoldResult => ({ awarded, balance: wallet.balance, today: wallet.today, cap: GAME_GOLD_DAILY_CAP });
