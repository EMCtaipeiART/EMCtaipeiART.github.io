/** 遊戲幣（和平台幣分開的另一個錢包）：數值以「辦公室翻身記」金幣為基準。只存 Durable Object storage，不寫進 JSON 快照。 */
export const GAME_GOLD_DAILY_CAP = 5000;   // 翻身記以外的小遊戲合計，每人每天（台北時間）最多領這麼多

export type GameGoldWallet = {
  balance: number; total: number; day: string; today: number;
  refs: Array<[string, number]>;                       // 每個場次已經發了多少（重送不重複發）
  lastAt: Record<string, number>;                      // 前端自行回報的遊戲：上一次領取時間
  log: Array<{ at: number; game: string; amount: number }>;
  migrated?: Record<string, number>;                   // 有自己金幣的遊戲（翻身記、賽車）：舊餘額併入的時間，每個帳號每款一次
  batches?: Array<[string, number, number]>;           // 同步批次已入帳的 [id, 賺, 花]，重送或另一台裝置的同一批不重複算
  mergeToday?: number;                                 // 翻身記今天入帳多少（不佔小遊戲每日上限，只做防呆）
  headsToday?: number;                                 // 頭頭是道今天入帳多少（2026-12-20 起不佔小遊戲每日上限，只做防呆）
};
export type GameGoldResult = { awarded: number; balance: number; today: number; cap: number };

export const goldWalletKey = (holder: string) => `gameGold:${holder}`;
const taipeiDay = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 各遊戲一場可以領多少。數值要調整都在這裡。 */
export function goldFor(game: string, data: { win?: boolean; diff?: number; score?: number; online?: boolean }): number {
  const score = Number(data.score) || 0;
  if (game === 'toss' && data.online) return data.win ? 300 : 80;
  if (game === 'toss') return data.win ? [200, 300, 450][Number(data.diff)] ?? 300 : 50;
  if (game === 'duel' || game === 'soccer') return data.win ? 300 : 80;
  if (game === 'hoops' || game === 'deadline' || game === 'deadline2') return score < 100 ? 0 : clamp(Math.round(score / 10), 50, 400);
  if (game === 'rain') return score < 300 ? 0 : clamp(Math.round(score / 20), 50, 400);   // 過年紅包雨：60 秒一場，一般打 2,000～6,000 分
  if (game === 'sheep') return score < 5 ? 0 : clamp(Math.round(score * 7), 50, 400);          // 過年羊羊疊疊樂：分數＝層數，一般 20～45 層
  if (game === 'beast') return score < 1500 ? 0 : clamp(Math.round(score / 20), 50, 400);   // 過年年獸來襲：分數＝傷害，一般 5,000～8,000
  if (game === 'grab') return score < 200 ? 0 : clamp(Math.round(score / 7), 50, 400);     // 過年搶紅包：90 秒一場，一般 1,000～2,500 分
  if (game === 'dish') return score < 300 ? 0 : clamp(Math.round(score / 13), 50, 400);    // 過年年夜飯搶菜：60 秒一場，一般 2,000～4,500 分
  if (game === 'tile') return score < 50 ? 0 : clamp(Math.round(score), 50, 400);          // 過年麻將消消樂：分數由 newyear-tile.ts 的 tilePoints 算，胡牌 150～400
  // 過年山頂老夜市：綿羊彈珠台一般 1～10 萬分、戳戳樂 5,000～15,000、套圈圈 4,000～16,000、撈元寶 2,500～7,000
  if (game === 'pin') return score < 3000 ? 0 : clamp(Math.round(score / 250), 50, 400);
  if (game === 'poke') return score < 500 ? 0 : clamp(Math.round(score / 45), 50, 400);
  if (game === 'ring') return score < 300 ? 0 : clamp(Math.round(score / 45), 50, 400);
  if (game === 'scoop') return score < 300 ? 0 : clamp(Math.round(score / 18), 50, 400);
  if (game === 'vent') return score < 500 ? 0 : clamp(Math.round(score / 20), 50, 300);
  // 遠征隊：單場打贏 500；劇情模式五關打完才送一次成績（總分遠高於單場），一次給五關
  if (game === 'exp') return score <= 0 ? 0 : score > 20000 ? 2500 : 500;
  return 0;
}

export function readWallet(raw: GameGoldWallet | undefined, now: number): GameGoldWallet {
  const wallet: GameGoldWallet = raw ? { ...raw, refs: [...raw.refs], lastAt: { ...raw.lastAt }, log: [...raw.log] } : { balance: 0, total: 0, day: '', today: 0, refs: [], lastAt: {}, log: [] };
  if (wallet.day !== taipeiDay(now)) { wallet.day = taipeiDay(now); wallet.today = 0; wallet.mergeToday = 0; wallet.headsToday = 0; }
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

export const MERGE_DAILY_SANITY = 100_000;      // 翻身記一天正常約 1 萬，超過這個量視為異常
// 頭頭是道：不佔小遊戲每日 5,000 上限（轉蛋一次 3,000 太難存），自己一天上限 30,000（2026-12-20 Machi 玩過後定的）
export const HEADS_DAILY_SANITY = 30_000;
const MIGRATE_LIMIT = 5_000_000;

/**
 * 翻身記、賽車、椅戰到底、頭頭是道把自己的金幣併入錢包。遊戲端把「這一批賺了多少、花了多少」累計著送上來：
 * 同一批重送只補差額；舊餘額（first）每個帳號每款只併入一次。賽車、椅戰到底賺的算在每日上限裡；翻身記、頭頭是道不算（各自只有防呆上限）。直接改傳入的錢包。
 */
export function syncGold(wallet: GameGoldWallet, game: 'merge' | 'kart' | 'chair' | 'heads', batch: { id: string; earn: number; spend: number; first: number }, now: number) {
  const whole = (v: number) => clamp(Math.floor(Number(v)) || 0, 0, 100_000_000);
  const migrated = { ...(wallet.migrated || {}) };
  if (!migrated[game]) {
    const first = game === 'heads' ? 0 : Math.min(whole(batch.first), MIGRATE_LIMIT);   // 頭頭是道一開始就用共用錢包，沒有舊餘額要併入
    wallet.balance += first; wallet.total += first;
    if (first) wallet.log = [...wallet.log, { at: now, game: `${game}:併入`, amount: first }].slice(-50);
    migrated[game] = now; wallet.migrated = migrated;
  }
  const key = `${game}:${batch.id}`, batches = wallet.batches || [];
  const done = batches.find(item => item[0] === key) || [key, 0, 0];
  const earn = Math.max(0, whole(batch.earn) - done[1]), spend = Math.max(0, whole(batch.spend) - done[2]);
  const daily = game !== 'merge' && game !== 'heads';
  const room = daily ? GAME_GOLD_DAILY_CAP - wallet.today : game === 'heads' ? HEADS_DAILY_SANITY - (wallet.headsToday || 0) : MERGE_DAILY_SANITY - (wallet.mergeToday || 0);
  const awarded = Math.min(earn, Math.max(0, room));
  if (daily) wallet.today += awarded; else if (game === 'heads') wallet.headsToday = (wallet.headsToday || 0) + awarded; else wallet.mergeToday = (wallet.mergeToday || 0) + awarded;
  wallet.total += awarded;
  wallet.balance = Math.max(0, wallet.balance + awarded - spend);
  if (awarded) wallet.log = [...wallet.log, { at: now, game, amount: awarded }].slice(-50);
  if (earn || spend) wallet.batches = [...batches.filter(item => item[0] !== key), [key, done[1] + earn, done[2] + spend] as [string, number, number]].slice(-80);
  return { awarded, capped: awarded < earn };
}

export const goldResult = (wallet: GameGoldWallet, awarded: number): GameGoldResult => ({ awarded, balance: wallet.balance, today: wallet.today, cap: GAME_GOLD_DAILY_CAP });
