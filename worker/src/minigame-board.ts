import { DurableObject } from 'cloudflare:workers';
import { dayKey } from './minigames/core/rng.js';
import { cleanKartSave, kartPower } from './kart-save';
import { cleanChairSave, mergeChairSave, type ChairSave } from './chair-save';
import { cleanBeat, createPlayTable, playStats, purgePlays, recordBeat } from './play-log';
import { COUNTDOWN_SECS, GAMES, verifyRun, type GameId } from './minigame-verify';

/**
 * 小遊戲正式排行榜（單一實例，SQLite 儲存）。
 * 「一局一張票」：開局由伺服器發 runId、決定日期（客戶端時鐘無效）；提交時伺服器重算分數、
 * 票只能用一次（單執行緒＋交易，同時兩個請求只會成功一個）、真實經過時間必須夠長。
 * 身分是匿名裝置碼＋暱稱（榜上顯示「暱稱#後四碼」），不連結任何人事或工作狀態資料。
 * 回傳 { status, body }，由 index.ts 轉成帶 CORS 的 Response。
 */
export const LIMITS = { openRuns: 3, perDeviceHour: 40, perIpHour: 120, retentionDays: 90, runRetentionDays: 7, boardSize: 20, grace: 45 };
const HEX32 = /^[0-9a-f]{32}$/;
const HOUR = 3600_000, DAY = 86_400_000;
export const FRIDGE_SLOTS = ['boba', 'bento', 'onigiri', 'sandwich', 'yogurt', 'pudding', 'drink', 'energy', 'egg', 'chips', 'cookie', 'candy', 'noodle', 'coffee', 'cake', 'donut', 'choco'] as const;
const FRIDGE_MAX = 8, FRIDGE_TAKE_LIMIT = 30, FRIDGE_STOCK_LIMIT = 5;
/** 下班時段（台北 19:00–隔天 9:00、週末全天）偷吃：每人每個時段最多幾個、兩次之間至少隔多久 */
export const FRIDGE_NIGHT_LIMIT = 5, FRIDGE_NIGHT_GAP = 60_000;
type Reply = { status: number; body: Record<string, unknown> };
const reply = (status: number, body: Record<string, unknown>): Reply => ({ status, body });
const hex = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
export const cleanNick = (v: unknown) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 12);

/**
 * 辦公室槍戰（打怪版）的帳號紀錄：金幣與結晶只記累計拿到多少，加上擁有的武器、技能、能力與章節進度。
 * 價目與解鎖規則都在 fps/data.js；這裡只檢查格式與範圍，新增武器或技能不用改後端。
 */
export type FpsSave = {
  v: 2; earned: number; gems: number; lv: Record<string, number>; packs: string[]; w: string; p: string;
  sl?: { e: string; s: string; q: string }; sk: Record<string, number>; tal: Record<string, number>;
  ch: number; t: number; best: number; kills: number; d?: { day: string; k: number; c: number; b: number; got: number }; at: number; face?: string;
};
/** 椅戰到底的公開戰績（大廳排行與線上名單用）；數值只檢查範圍 */
export type ChairProf = { rank: number; chair: string; weapon: string; power: number; runs: number; wins: number; best: number; kills: number; mvp: number; dmgBest: number; ot: number; lastRun: number; hist: { at: number; win: number; fl: number; dmg: number; k: number; mvp: number; n: number; s: number }[] };
export function cleanChairProf(raw: unknown, prev: ChairProf | null = null): ChairProf {
  const r = bag(raw), id = (v: unknown, d: string) => typeof v === 'string' && /^[a-z]{2,12}$/.test(v) ? v : d;
  const hist = (Array.isArray(r.hist) ? r.hist : prev?.hist || []).slice(0, 10).map((h: any) => ({ at: whole(h?.at, 1e15), win: h?.win ? 1 : 0, fl: whole(h?.fl, 7), dmg: whole(h?.dmg, 1e8), k: whole(h?.k, 1e5), mvp: h?.mvp ? 1 : 0, n: Math.max(1, whole(h?.n, 4)), s: whole(h?.s, 7200) }));
  return {
    rank: Math.max(1, whole(r.rank, 60)), chair: id(r.chair, 'std'), weapon: id(r.weapon, 'stapler'), power: whole(r.power, 1e6),
    runs: whole(r.runs, 1e6), wins: whole(r.wins, 1e6), best: whole(r.best, 7), kills: whole(r.kills, 1e9), ot: whole(r.ot, 99),
    mvp: Math.max(whole(r.mvp, 1e6), prev?.mvp || 0), dmgBest: Math.max(whole(r.dmgBest, 1e8), prev?.dmgBest || 0), lastRun: whole(r.lastRun ?? prev?.lastRun, 1e15), hist: prev && !Array.isArray(r.hist) ? prev.hist : hist,
  };
}
/** 椅戰到底公開房間：多久沒回報就消失、最多列幾間；房號是 fps/net.js genCode 的 6 碼 */
export const CHAIR_ROOM = { ttl: 30_000, max: 40 };
const CHAIR_ROOM_CODE = /^[A-Z0-9]{6}$/;
/** 大廳：幾分鐘內回報過算在線上；名單最多幾個人 */
export const FPS_LOBBY = { onlineMs: 150_000, size: 50 };
const FPS_ROOM = /^(?!MQ)[A-Z0-9]{6}$/;
const cleanFace = (v: unknown) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>&"]/g, '').trim().slice(0, 24) : '';
const FPS_ID = /^[a-z]{2,12}$/;
const FPS_SKILL = /^[a-z]{2,12}\.[esq]$/;
const whole = (v: unknown, max: number) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0;
const bag = (v: unknown): Record<string, any> => v && typeof v === 'object' ? v as Record<string, any> : {};
const levels = (v: unknown, key: RegExp, min: number, max: number) => {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(bag(v)).slice(0, 60)) { const l = whole(n, max); if (key.test(id) && l >= min) out[id] = l; }
  return out;
};
export function cleanFpsSave(raw: unknown): FpsSave {
  const r = bag(raw);
  const lv: Record<string, number> = { stapler: 1, ...levels(r.lv, FPS_ID, 1, 500) };
  const packs = [...new Set(['noise', ...(Array.isArray(r.packs) ? r.packs.slice(0, 30) : []).filter((id: unknown): id is string => typeof id === 'string' && FPS_ID.test(id))])];
  const save: FpsSave = {
    v: 2, earned: whole(r.earned, 1e30), gems: whole(r.gems, 1e9), lv, packs, w: Object.hasOwn(lv, r.w) ? r.w : 'stapler', p: packs.includes(r.p) ? r.p : 'noise',
    sk: levels(r.sk, FPS_SKILL, 2, 30), tal: levels(r.tal, FPS_ID, 1, 100),
    ch: whole(r.ch, 999), t: whole(r.t, 36000), best: whole(r.best, 4995), kills: whole(r.kills, 1e12), at: whole(r.at, 1e15),
  };
  const sl = bag(r.sl);
  if ([sl.e, sl.s, sl.q].every(ref => typeof ref === 'string' && FPS_SKILL.test(ref))) save.sl = { e: sl.e, s: sl.s, q: sl.q };
  const d = bag(r.d);
  if (typeof d.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.day)) save.d = { day: d.day, k: whole(d.k, 1e9), c: whole(d.c, 1e6), b: whole(d.b, 1e6), got: whole(d.got, 255) };
  const face = cleanFace(r.face);
  if (face) save.face = face;
  return save;
}
/** 兩台裝置的紀錄合併：數字取大、買過的都算、裝備以較新的為準（和 fps/data.js 的 mergeSave 相同） */
export function mergeFpsSave(a: FpsSave, b: FpsSave): FpsSave {
  const newer = b.at >= a.at ? b : a, older = newer === b ? a : b;
  const top = (x: Record<string, number>, y: Record<string, number>) => { const o = { ...x }; for (const [id, n] of Object.entries(y)) o[id] = Math.max(n, o[id] || 0); return o; };
  const d = a.d && b.d
    ? (a.d.day === b.d.day ? { day: a.d.day, k: Math.max(a.d.k, b.d.k), c: Math.max(a.d.c, b.d.c), b: Math.max(a.d.b, b.d.b), got: a.d.got | b.d.got } : a.d.day > b.d.day ? a.d : b.d)
    : a.d || b.d;
  const sl = newer.sl || older.sl;   // 舊版遊戲存的紀錄沒有技能搭配，保留另一份
  const face = newer.face || older.face;
  return {
    ...newer, earned: Math.max(a.earned, b.earned), gems: Math.max(a.gems, b.gems), best: Math.max(a.best, b.best), kills: Math.max(a.kills, b.kills),
    lv: top(a.lv, b.lv), packs: [...new Set([...a.packs, ...b.packs])], sk: top(a.sk, b.sk), tal: top(a.tal, b.tal),
    ch: Math.max(a.ch, b.ch), t: a.ch === b.ch ? Math.min(a.t || b.t, b.t || a.t) : a.ch > b.ch ? a.t : b.t,
    ...(sl ? { sl } : {}), ...(d ? { d } : {}), ...(face ? { face } : {}),
  };
}

export class MinigameBoard extends DurableObject<Env> {
  /** 測試可覆寫的時鐘 */
  clock: () => number = () => Date.now();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const sql = ctx.storage.sql;
      sql.exec(`CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, nick TEXT NOT NULL, created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS runs (run_id TEXT PRIMARY KEY, game TEXT NOT NULL, day TEXT NOT NULL, device TEXT NOT NULL, ip_hash TEXT NOT NULL,
        issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'open', score INTEGER)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL UNIQUE, game TEXT NOT NULL, day TEXT NOT NULL,
        device TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, v TEXT NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS exp_scores (id INTEGER PRIMARY KEY AUTOINCREMENT, nick TEXT NOT NULL, score INTEGER NOT NULL, secs INTEGER NOT NULL, ip_hash TEXT NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE INDEX IF NOT EXISTS idx_exp_scores ON exp_scores(score DESC)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fps_scores (id INTEGER PRIMARY KEY AUTOINCREMENT, nick TEXT NOT NULL, win INTEGER NOT NULL, dmg INTEGER NOT NULL, kills INTEGER NOT NULL, hero TEXT NOT NULL, mode INTEGER NOT NULL, secs INTEGER NOT NULL, ip_hash TEXT NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE INDEX IF NOT EXISTS idx_fps_scores ON fps_scores(nick, at)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fps_save (account TEXT PRIMARY KEY, data TEXT NOT NULL, best INTEGER NOT NULL, kills INTEGER NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS kart_save (account TEXT PRIMARY KEY, data TEXT NOT NULL, power INTEGER NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS chair_room (room TEXT PRIMARY KEY, key TEXT NOT NULL, host TEXT NOT NULL, n INTEGER NOT NULL, ot INTEGER NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS chair_save (account TEXT PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS chair_prof (account TEXT PRIMARY KEY, data TEXT NOT NULL, power INTEGER NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT '')`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fps_seen (account TEXT PRIMARY KEY, at INTEGER NOT NULL, room TEXT NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fridge_stock (slot TEXT PRIMARY KEY, qty INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fridge_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fridge_events (id INTEGER PRIMARY KEY AUTOINCREMENT, floor INTEGER NOT NULL, nick TEXT NOT NULL, kind TEXT NOT NULL, slot TEXT NOT NULL DEFAULT '', flag TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fridge_stats (day TEXT NOT NULL, nick TEXT NOT NULL, took INTEGER NOT NULL DEFAULT 0, stocked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, nick))`);
      sql.exec(`CREATE TABLE IF NOT EXISTS fridge_night (shift TEXT NOT NULL, nick TEXT NOT NULL, took INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (shift, nick))`);
      for (const t of ['runs', 'scores']) { try { sql.exec(`ALTER TABLE ${t} ADD COLUMN account TEXT NOT NULL DEFAULT ''`); } catch { /* 已有欄位 */ } }   // 登入者本人（伺服器用登入 token 驗證過的名字）
      createPlayTable(sql);
      sql.exec(`CREATE INDEX IF NOT EXISTS idx_scores_board ON scores(game, day, score DESC)`);
      sql.exec(`CREATE INDEX IF NOT EXISTS idx_runs_device ON runs(device, issued_at)`);
      sql.exec(`CREATE INDEX IF NOT EXISTS idx_runs_ip ON runs(ip_hash, issued_at)`);
      if ((await ctx.storage.getAlarm()) === null) await ctx.storage.setAlarm(Date.now() + DAY);
    });
  }

  private sql() { return this.ctx.storage.sql; }
  private one<T = Record<string, any>>(q: string, ...b: any[]): T | undefined { return this.sql().exec(q, ...b).toArray()[0] as T | undefined; }
  private all<T = Record<string, any>>(q: string, ...b: any[]): T[] { return this.sql().exec(q, ...b).toArray() as T[]; }

  private async ipHash(ip: string, day: string): Promise<string> {
    let salt = this.one<{ v: string }>('SELECT v FROM salts WHERE day = ?', day)?.v;
    if (!salt) { salt = hex(16); this.sql().exec('INSERT OR IGNORE INTO salts (day, v) VALUES (?, ?)', day, salt); salt = this.one<{ v: string }>('SELECT v FROM salts WHERE day = ?', day)!.v; }
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + ip));
    return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // ───────── 設計部遠征隊排行榜（輕量：不驗證遊戲過程，只做範圍與頻率限制） ─────────
  private expBoard(): Record<string, unknown> {
    const rows = this.all<{ nick: string; score: number; secs: number; at: number }>('SELECT nick, MAX(score) AS score, secs, at FROM exp_scores GROUP BY nick ORDER BY score DESC, at ASC LIMIT 20');
    return { ok: true, rows: rows.map((r, i) => ({ rank: i + 1, nick: r.nick, score: r.score, secs: r.secs, at: r.at })) };
  }
  async expGet(): Promise<Reply> { return reply(200, this.expBoard()); }
  async expSubmit(req: { nick?: unknown; score?: unknown; secs?: unknown; ip?: unknown }): Promise<Reply> {
    const nick = cleanNick(req.nick) || '玩家', score = Math.floor(Number(req.score)), secs = Math.floor(Number(req.secs));
    if (!Number.isFinite(score) || !Number.isFinite(secs) || score < 0 || score > 30000 || secs < 40 || secs > 3600) return reply(400, { ok: false, error: 'bad-score' });
    const now = this.clock(), ip = await this.ipHash(String(req.ip ?? 'unknown'), dayKey(new Date(now)));
    if (this.one<{ n: number }>('SELECT COUNT(*) AS n FROM exp_scores WHERE ip_hash = ? AND at > ?', ip, now - HOUR)!.n >= 15) return reply(429, { ok: false, error: 'rate-limited' });
    this.sql().exec('INSERT INTO exp_scores (nick, score, secs, ip_hash, at) VALUES (?, ?, ?, ?, ?)', nick, score, secs, ip, now);
    this.sql().exec('DELETE FROM exp_scores WHERE at < ?', now - LIMITS.retentionDays * DAY);
    const rank = this.one<{ n: number }>('SELECT COUNT(*) AS n FROM (SELECT nick, MAX(score) AS sc FROM exp_scores GROUP BY nick) WHERE sc > (SELECT MAX(score) FROM exp_scores WHERE nick = ?)', nick)!.n + 1;
    return reply(200, { ...this.expBoard(), me: { nick, score, rank } });
  }

  // ───────── 辦公室槍戰排行榜（勝場、單場最高傷害）：只收登入帳號的成績；輕量，不重放遊戲過程，只做範圍與頻率限制 ─────────
  private fpsBoards(range: string): { wins: Record<string, unknown>[]; dmg: Record<string, unknown>[] } {
    const from = range === 'week' ? this.clock() - 7 * DAY : 0;
    const wins = this.all<{ nick: string; wins: number; games: number }>('SELECT nick, SUM(win) AS wins, COUNT(*) AS games FROM fps_scores WHERE at > ? GROUP BY nick HAVING wins > 0 ORDER BY wins DESC, games ASC, nick LIMIT 20', from);
    const dmg = this.all<{ nick: string; dmg: number; hero: string }>('SELECT nick, MAX(dmg) AS dmg, hero FROM fps_scores WHERE at > ? GROUP BY nick HAVING dmg > 0 ORDER BY dmg DESC, nick LIMIT 20', from);
    return { wins: wins.map((r, i) => ({ rank: i + 1, nick: r.nick, wins: r.wins, games: r.games })), dmg: dmg.map((r, i) => ({ rank: i + 1, nick: r.nick, dmg: r.dmg, hero: r.hero })) };
  }
  async fpsGet(req: { range?: unknown } = {}): Promise<Reply> { const range = req.range === 'week' ? 'week' : 'all'; return reply(200, { ok: true, range, ...this.fpsBoards(range) }); }
  async fpsSubmit(req: { nick?: unknown; win?: unknown; dmg?: unknown; kills?: unknown; hero?: unknown; mode?: unknown; diff?: unknown; secs?: unknown; ip?: unknown }): Promise<Reply> {
    const nick = cleanNick(req.nick), dmg = Math.floor(Number(req.dmg)), kills = Math.floor(Number(req.kills)), secs = Math.floor(Number(req.secs)), win = req.win === 1 || req.win === true ? 1 : 0, mode = req.mode === 1 ? 1 : 0, diff = Math.floor(Number(req.diff));
    const hero = String(req.hero ?? '').replace(/[^a-z]/g, '').slice(0, 12);
    if (!nick || nick === '未登入') return reply(200, { ok: true, recorded: false, reason: 'login-required', ...this.fpsBoards('all') });
    if (!Number.isFinite(dmg) || !Number.isFinite(kills) || !Number.isFinite(secs) || dmg < 0 || dmg > 8000 || kills < 0 || kills > 80 || secs < 30 || secs > 1800 || !['machi', 'noise', 'anna', 'amber', 'leona'].includes(hero)) return reply(400, { ok: false, error: 'bad-score' });
    if (!mode && !(diff >= 1)) return reply(200, { ok: true, recorded: false, reason: 'easy-mode', ...this.fpsBoards('all') });   // 單人「簡單」不計入排行榜
    const now = this.clock(), ip = await this.ipHash(String(req.ip ?? 'unknown'), dayKey(new Date(now)));
    if (this.one<{ n: number }>('SELECT COUNT(*) AS n FROM fps_scores WHERE ip_hash = ? AND at > ?', ip, now - HOUR)!.n >= 30 || this.one<{ n: number }>('SELECT COUNT(*) AS n FROM fps_scores WHERE nick = ? AND at > ?', nick, now - HOUR)!.n >= 20) return reply(429, { ok: false, error: 'rate-limited' });
    this.sql().exec('INSERT INTO fps_scores (nick, win, dmg, kills, hero, mode, secs, ip_hash, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', nick, win, dmg, kills, hero, mode, secs, ip, now);
    this.sql().exec('DELETE FROM fps_scores WHERE at < ?', now - LIMITS.retentionDays * DAY);
    const mine = this.one<{ wins: number; games: number; best: number }>('SELECT SUM(win) AS wins, COUNT(*) AS games, MAX(dmg) AS best FROM fps_scores WHERE nick = ?', nick);
    return reply(200, { ok: true, recorded: true, ...this.fpsBoards('all'), me: { nick, wins: mine?.wins ?? 0, games: mine?.games ?? 0, best: mine?.best ?? 0 } });
  }

  // ───────── 辦公室槍戰（打怪版）：登入帳號的金幣、武器、技能包紀錄，跨裝置共用 ─────────
  fpsSaveSync(req: { account?: unknown; save?: unknown; room?: unknown; bye?: unknown; lobby?: unknown }): Reply {
    const nick = cleanNick(req.account);
    if (!nick || nick === '未登入') return reply(200, { ok: true, login: false });
    const old = this.one<{ data: string }>('SELECT data FROM fps_save WHERE account = ?', nick);
    let save = cleanFpsSave(req.save);
    if (old) { try { save = mergeFpsSave(cleanFpsSave(JSON.parse(old.data)), save); } catch { /* 舊資料壞掉就用新的 */ } }
    this.sql().exec('INSERT OR REPLACE INTO fps_save (account, data, best, kills, at) VALUES (?, ?, ?, ?, ?)', nick, JSON.stringify(save), save.best, save.kills, this.clock());
    // 大廳在線狀態：真的離開就移除；否則記下時間和開著的房間碼
    if (req.bye === true) this.sql().exec('DELETE FROM fps_seen WHERE account = ?', nick);
    else {
      const room = typeof req.room === 'string' && FPS_ROOM.test(req.room) ? req.room : '';
      this.sql().exec('INSERT OR REPLACE INTO fps_seen (account, at, room) VALUES (?, ?, ?)', nick, this.clock(), room);
    }
    return reply(200, { ok: true, login: true, nick, save, ...(req.lobby === true ? { lobby: this.fpsPlayers(true) } : {}) });
  }
  /**
   * 大廳名單：玩過的人照通過章節、通關秒數、累計擊倒排，附身上的裝備與養成進度。
   * withPresence 只給驗證過登入的人：誰在線上、開著哪個房間；公開網址看不到這些。
   */
  private fpsPlayers(withPresence: boolean) {
    const rows = this.all<{ account: string; data: string }>('SELECT account, data FROM fps_save ORDER BY at ASC');
    const list = rows.flatMap(r => { try { const s = cleanFpsSave(JSON.parse(r.data)); return s.ch > 0 || s.kills > 0 || s.earned > 0 ? [{ nick: r.account, s }] : []; } catch { return []; } });
    list.sort((a, b) => b.s.ch - a.s.ch || (a.s.t || Infinity) - (b.s.t || Infinity) || b.s.kills - a.s.kills);
    const seen = new Map(withPresence ? this.all<{ account: string; room: string }>('SELECT account, room FROM fps_seen WHERE at > ?', this.clock() - FPS_LOBBY.onlineMs).map(r => [r.account, r.room] as const) : []);
    const ranked = list.map(({ nick, s }, i) => ({
      rank: i + 1, nick, ch: s.ch, t: s.t, kills: s.kills, w: s.w, lv: s.lv[s.w] || 1, sl: s.sl ? [s.sl.e, s.sl.s, s.sl.q] : [`${s.p}.e`, `${s.p}.s`, `${s.p}.q`],
      face: s.face || '', arms: s.lv, sk: s.sk, tal: s.tal,
      ...(seen.has(nick) ? { online: true, room: seen.get(nick) || '' } : {}),
    }));
    // 超過名額時，在線上的人優先留下
    return [...ranked].sort((a, b) => Number(seen.has(b.nick)) - Number(seen.has(a.nick))).slice(0, FPS_LOBBY.size).sort((a, b) => a.rank - b.rank);
  }
  // ───────── 辦公椅甩尾王：帳號存檔與甩尾排行（單場最高甩尾分數） ─────────
  kartSaveSync(req: { account?: unknown; save?: unknown }): Reply {
    const nick = cleanNick(req.account);
    if (!nick || nick === '未登入') return reply(200, { ok: true, login: false });
    const old = this.one<{ data: string }>('SELECT data FROM kart_save WHERE account = ?', nick);
    let save = cleanKartSave(req.save);
    if (old) { try { const o = cleanKartSave(JSON.parse(old.data)), mine = save; if (o.v > save.v) save = o; save.chairs = [...new Set([...o.chairs, ...mine.chairs])]; for (const k in save.up) save.up[k] = Math.max(o.up[k] || 0, mine.up[k] || 0); for (const x of [o, mine]) for (const k in x.stars) save.stars[k] = Math.max(save.stars[k] || 0, x.stars[k]); } catch { /* 舊資料壞掉就用新的 */ } }   // 買過的椅子、改裝等級、星星只會增加：舊版頁面存檔不會把它洗掉
    this.sql().exec('INSERT OR REPLACE INTO kart_save (account, data, power, at) VALUES (?, ?, ?, ?)', nick, JSON.stringify(save), kartPower(save), this.clock());
    return reply(200, { ok: true, login: true, nick, save, top: this.kartTop() });
  }
  private kartTop() {
    // 先讀全部存檔再依單場最高甩尾排序（同事人數不多）；舊存檔沒有甩尾紀錄時以戰力排在後面
    return this.all<{ account: string; data: string }>('SELECT account, data FROM kart_save ORDER BY power DESC, at ASC LIMIT 200').flatMap(r => { try { const s = cleanKartSave(JSON.parse(r.data)); return s.st.races > 0 || kartPower(s) > 100 ? [{ nick: r.account, best: s.st.best, power: kartPower(s), races: s.st.races, wins: s.st.wins, earned: s.st.earned, last: s.hist[0] || null, who: s.who, skin: s.skin, chair: s.chair, up: [s.up.spd, s.up.acc, s.up.grip, s.up.ram, s.up.arm] }] : []; } catch { return []; } })
      .sort((a, b) => b.best - a.best || b.power - a.power).slice(0, 30).map((r, i) => ({ rank: i + 1, ...r }));
  }
  // ───────── 椅戰到底（3D 槍戰）：大廳戰績表與線上玩家戰力。只收登入帳號；只做格式與頻率限制，不重放遊戲過程 ─────────
  chairSync(req: { account?: unknown; prof?: unknown; run?: unknown; state?: unknown; save?: unknown }): Reply {
    const nick = cleanNick(req.account);
    if (!nick || nick === '未登入') return reply(200, { ok: true, login: false, ...this.chairBoards(false) });
    const now = this.clock(), old = this.one<{ data: string }>('SELECT data FROM chair_prof WHERE account = ?', nick);
    let prev: ChairProf | null = null; try { prev = old ? cleanChairProf(JSON.parse(old.data)) : null; } catch { prev = null; }
    const prof = cleanChairProf(req.prof, prev);
    // 養成存檔：雲端那份和這台裝置送來的合併（只增不減），合併結果回傳給裝置
    let save: ChairSave | null = null;
    const oldSave = this.one<{ data: string }>('SELECT data FROM chair_save WHERE account = ?', nick);
    try { save = oldSave ? cleanChairSave(JSON.parse(oldSave.data)) : null; } catch { save = null; }
    if (req.save && typeof req.save === 'object') {
      save = save ? mergeChairSave(save, cleanChairSave(req.save)) : cleanChairSave(req.save);
      this.sql().exec('INSERT OR REPLACE INTO chair_save (account, data, at) VALUES (?, ?, ?)', nick, JSON.stringify(save), now);
    }
    // 戰績榜只增不減：舊裝置（還沒同步到最新存檔）回報的較低數字不會把榜上的成績拉下來
    if (prev) for (const k of ['rank', 'power', 'runs', 'wins', 'best', 'kills', 'ot'] as const) prof[k] = Math.max(prof[k], prev[k]);
    if (save) { prof.runs = Math.max(prof.runs, save.runs); prof.wins = Math.max(prof.wins, save.wins); prof.best = Math.max(prof.best, Math.min(7, save.best)); prof.kills = Math.max(prof.kills, save.kills); prof.ot = Math.max(prof.ot, save.ot); }
    const run = bag(req.run);
    if (req.run && (!prev || now - (prev.lastRun || 0) > 20_000)) {   // 一局結束才送；太密的忽略
      const r = { at: now, win: run.win ? 1 : 0, fl: whole(run.fl, 7), dmg: whole(run.dmg, 1e8), k: whole(run.k, 1e5), mvp: run.mvp ? 1 : 0, n: Math.max(1, whole(run.n, 4)), s: whole(run.s, 7200) };
      prof.hist = [r, ...prof.hist].slice(0, 10); prof.lastRun = now;
      prof.dmgBest = Math.max(prof.dmgBest, r.dmg); if (r.mvp && r.n > 1) prof.mvp++;
    }
    const state = req.state === 'play' ? 'play' : req.state === 'bye' ? 'bye' : 'lobby';
    this.sql().exec('INSERT OR REPLACE INTO chair_prof (account, data, power, at, state) VALUES (?, ?, ?, ?, ?)', nick, JSON.stringify(prof), prof.power, state === 'bye' ? now - FPS_LOBBY.onlineMs - 1 : now, state);
    return reply(200, { ok: true, login: true, nick, prof, ...(save ? { save } : {}), ...this.chairBoards(true) });
  }
  private chairBoards(withOnline: boolean) {
    const rows = this.all<{ account: string; data: string; at: number; state: string }>('SELECT account, data, at, state FROM chair_prof ORDER BY power DESC, at ASC LIMIT 200');
    const list = rows.flatMap(r => { try { return [{ nick: r.account, p: cleanChairProf(JSON.parse(r.data)), at: r.at, state: r.state }]; } catch { return []; } });
    const pub = (x: typeof list[number]) => ({ nick: x.nick, power: x.p.power, rank: x.p.rank, chair: x.p.chair, weapon: x.p.weapon, runs: x.p.runs, wins: x.p.wins, best: x.p.best, kills: x.p.kills, mvp: x.p.mvp, dmgBest: x.p.dmgBest });
    const top = list.slice(0, 30).map((x, i) => ({ pos: i + 1, ...pub(x) }));
    const now = this.clock();
    const online = withOnline ? list.filter(x => now - x.at < FPS_LOBBY.onlineMs && x.state !== 'bye').map(x => ({ ...pub(x), state: x.state === 'play' ? 'play' : 'lobby' })) : [];
    return { top, online };
  }
  /** 椅戰到底的公開房間：房主每 10 秒回報一次，CHAIR_ROOM.ttl 內沒回報就從大廳消失；私人房間不會登記 */
  chairRoom(req: { op?: unknown; room?: unknown; key?: unknown; n?: unknown; ot?: unknown; state?: unknown; host?: unknown }): Reply {
    const now = this.clock();
    this.sql().exec('DELETE FROM chair_room WHERE at < ?', now - CHAIR_ROOM.ttl);
    const room = typeof req.room === 'string' && CHAIR_ROOM_CODE.test(req.room) ? req.room : '';
    const key = typeof req.key === 'string' && /^[a-z0-9]{8,24}$/.test(req.key) ? req.key : '';
    if (req.op === 'open' || req.op === 'close') {
      if (!room || !key) return reply(400, { ok: false, error: 'bad-room' });
      const old = this.one<{ key: string }>('SELECT key FROM chair_room WHERE room = ?', room);
      if (old && old.key !== key) return reply(409, { ok: false, error: 'taken' });
      if (req.op === 'close') this.sql().exec('DELETE FROM chair_room WHERE room = ?', room);
      else {
        const n = this.one<{ c: number }>('SELECT COUNT(*) AS c FROM chair_room')?.c || 0;
        if (!old && n >= CHAIR_ROOM.max) return reply(429, { ok: false, error: 'full' });
        this.sql().exec('INSERT OR REPLACE INTO chair_room (room, key, host, n, ot, state, at) VALUES (?, ?, ?, ?, ?, ?, ?)', room, key, (cleanNick(req.host) !== '未登入' && cleanNick(req.host)) || '訪客', Math.max(1, Math.min(4, whole(req.n, 4))), whole(req.ot, 20), req.state === 'play' ? 'play' : 'wait', now);
      }
    }
    return reply(200, { ok: true, rooms: this.chairRooms() });
  }
  private chairRooms() {
    return this.all<{ room: string; host: string; n: number; ot: number; state: string; at: number }>('SELECT room, host, n, ot, state, at FROM chair_room WHERE at >= ? ORDER BY state = \'play\', at DESC LIMIT ?', this.clock() - CHAIR_ROOM.ttl, CHAIR_ROOM.max)
      .map(r => ({ room: r.room, host: r.host, n: r.n, ot: r.ot, state: r.state }));
  }
  chairTop(): Reply { return reply(200, { ok: true, ...this.chairBoards(false) }); }

  kartSaveTop(): Reply { return reply(200, { ok: true, top: this.kartTop() }); }
  fpsSaveTop(): Reply {
    return reply(200, { ok: true, top: this.fpsPlayers(false) });
  }

  // ───────── 開局：發票 ─────────
  async startRun(req: { game?: unknown; device?: unknown; nick?: unknown; ip?: unknown; account?: unknown }): Promise<Reply> {
    const game = String(req.game ?? '') as GameId;
    if (!(game in GAMES)) return reply(400, { ok: false, error: 'bad-game' });
    const now = this.clock(), day = dayKey(new Date(now));
    const ip = await this.ipHash(String(req.ip ?? 'unknown'), day);
    let device = typeof req.device === 'string' && HEX32.test(req.device) ? req.device : '';
    const account = cleanNick(req.account);   // 由 index.ts 用登入 token 驗證後帶入；有值就以帳號為準
    const nick = account || cleanNick(req.nick);
    if (device && !this.one('SELECT 1 FROM devices WHERE id = ?', device)) device = '';   // 沒見過的裝置碼不採用，由伺服器重發
    // 以下到 INSERT 為止都是同步的：檢查與寫入之間不會被別的請求插隊
    if (!device) device = hex(16);
    if (!this.one('SELECT 1 FROM devices WHERE id = ?', device)) this.sql().exec('INSERT INTO devices (id, nick, created_at, last_seen) VALUES (?, ?, ?, ?)', device, nick || '玩家', now, now);
    else this.sql().exec('UPDATE devices SET last_seen = ?, nick = CASE WHEN ? != \'\' THEN ? ELSE nick END WHERE id = ?', now, nick, nick, device);
    const perDevice = this.one<{ n: number }>('SELECT COUNT(*) AS n FROM runs WHERE device = ? AND issued_at > ?', device, now - HOUR)!.n;
    const open = this.one<{ n: number }>('SELECT COUNT(*) AS n FROM runs WHERE device = ? AND used = 0 AND expires_at > ?', device, now)!.n;
    const perIp = this.one<{ n: number }>('SELECT COUNT(*) AS n FROM runs WHERE ip_hash = ? AND issued_at > ?', ip, now - HOUR)!.n;
    if (perDevice >= LIMITS.perDeviceHour || open >= LIMITS.openRuns || perIp >= LIMITS.perIpHour) return reply(429, { ok: false, error: 'rate-limited' });
    const runId = hex(16), spec = GAMES[game];
    const expires = now + (spec.duration + COUNTDOWN_SECS + LIMITS.grace) * 1000;
    this.sql().exec('INSERT INTO runs (run_id, game, day, device, ip_hash, issued_at, expires_at, account) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', runId, game, day, device, ip, now, expires, account);
    const nickNow = this.one<{ nick: string }>('SELECT nick FROM devices WHERE id = ?', device)!.nick;
    return reply(200, { ok: true, runId, game, day, duration: spec.duration, expiresAt: expires, device, nick: account || nickNow, tag: account ? '' : device.slice(0, 4), account, verification: spec.level });
  }

  // ───────── 提交：驗證、重算、記分 ─────────
  submit(req: { runId?: unknown; device?: unknown; log?: unknown }): Reply {
    const runId = String(req.runId ?? ''), device = String(req.device ?? '');
    if (!HEX32.test(runId) || !HEX32.test(device)) return reply(400, { ok: false, error: 'bad-request' });
    const now = this.clock();
    return this.ctx.storage.transactionSync(() => {
      const run = this.one<{ game: GameId; day: string; device: string; account: string; issued_at: number; expires_at: number; used: number; status: string; score: number | null }>(
        'SELECT game, day, device, account, issued_at, expires_at, used, status, score FROM runs WHERE run_id = ?', runId);
      if (!run) return reply(404, { ok: false, error: 'no-run' });
      if (run.device !== device) return reply(403, { ok: false, error: 'wrong-device' });
      if (run.used) {   // 冪等：同一張票重送，回第一次的結果，不會再記一次
        if (run.status === 'ok') return reply(200, { ok: true, replay: true, score: run.score, ...this.standing(run.game, run.day, device, run.score!, run.account) });
        return reply(409, { ok: false, error: 'already-used', status: run.status });
      }
      const reject = (status: number, error: string) => { this.sql().exec('UPDATE runs SET used = 1, status = ? WHERE run_id = ?', 'rejected:' + error, runId); return reply(status, { ok: false, error }); };
      if (now > run.expires_at) return reject(410, 'expired');
      const verdict = verifyRun(run.game, run.day, req.log);
      if (!verdict.ok) return reject(422, verdict.error);
      // 真實時間下限：宣稱玩了多久，就必須真的過了那麼久（容許 2 秒誤差）
      const elapsed = (now - run.issued_at) / 1000;
      if (elapsed < COUNTDOWN_SECS + verdict.endT - 2) return reject(422, 'too-fast-real-time');
      this.sql().exec('INSERT INTO scores (run_id, game, day, device, score, at, account) VALUES (?, ?, ?, ?, ?, ?, ?)', runId, run.game, run.day, device, verdict.score, now, run.account);
      this.sql().exec('UPDATE runs SET used = 1, status = \'ok\', score = ? WHERE run_id = ?', verdict.score, runId);
      return reply(200, { ok: true, score: verdict.score, detail: verdict.detail, ...this.standing(run.game, run.day, device, verdict.score, run.account), ...(run.account ? { goldFor: { holder: run.account, game: run.game, ref: runId } } : {}) });
    });
  }

  private standing(game: GameId, day: string, device: string, score: number, account = '') {
    // 有登入就以帳號為同一個人（換裝置也算同一人）；沒登入才用裝置碼
    const key = account ? 'a:' + account : 'd:' + device;
    const better = this.one<{ n: number }>("SELECT COUNT(*) AS n FROM (SELECT MAX(score) AS m FROM scores WHERE game = ? AND day = ? GROUP BY CASE WHEN account != '' THEN 'a:' || account ELSE 'd:' || device END) WHERE m > ?", game, day, score)!.n;
    const mine = this.one<{ m: number }>("SELECT MAX(score) AS m FROM scores WHERE game = ? AND day = ? AND CASE WHEN account != '' THEN 'a:' || account ELSE 'd:' || device END = ?", game, day, key)?.m ?? score;
    return { rank: better + 1, dayBest: mine, isDayBest: score >= mine, day, board: this.boardRows(game, day, day) };
  }

  // ───────── 榜單 ─────────
  private boardRows(game: GameId, from: string, to: string, limit: number = LIMITS.boardSize) {
    return this.all<{ account: string; device: string; nick: string; score: number }>(
      `SELECT s.account AS account, s.device AS device, d.nick AS nick, MAX(s.score) AS score FROM scores s JOIN devices d ON d.id = s.device
       WHERE s.game = ? AND s.day >= ? AND s.day <= ? GROUP BY CASE WHEN s.account != '' THEN 'a:' || s.account ELSE 'd:' || s.device END
       ORDER BY score DESC, MIN(s.at) ASC LIMIT ?`, game, from, to, limit
    ).map((r, i) => ({ rank: i + 1, name: r.account ? r.account : r.nick + '#' + r.device.slice(0, 4), account: !!r.account, score: r.score }));
  }
  /** 每款遊戲的前三名（名字與分數），給「遊戲排行榜」總覽用 */
  top3(req: { range?: unknown }): Reply {
    const range = req.range === 'week' ? 'week' : req.range === 'all' ? 'all' : 'today';
    const now = this.clock(), to = dayKey(new Date(now)), from = range === 'all' ? '0000-01-01' : range === 'week' ? dayKey(new Date(now - 6 * DAY)) : to;
    const games = (Object.keys(GAMES) as GameId[]).map(game => ({ game, entries: this.boardRows(game, from, to, 3) }));
    return reply(200, { ok: true, range, from, to, games });
  }
  private cache = new Map<string, { at: number; body: Record<string, unknown> }>();
  board(req: { game?: unknown; range?: unknown }): Reply {
    const game = String(req.game ?? '') as GameId;
    if (!(game in GAMES)) return reply(400, { ok: false, error: 'bad-game' });
    const range = req.range === 'week' ? 'week' : req.range === 'all' ? 'all' : 'today';
    const now = this.clock(), key = game + '|' + range + '|' + dayKey(new Date(now));
    const hit = this.cache.get(key);
    if (hit && now - hit.at < 30_000) return reply(200, hit.body);
    const to = dayKey(new Date(now)), from = range === 'all' ? '0000-01-01' : range === 'week' ? dayKey(new Date(now - 6 * DAY)) : to;
    const body = { ok: true, game, range, from, to, verification: GAMES[game].level, entries: this.boardRows(game, from, to) };
    this.cache.set(key, { at: now, body });
    if (this.cache.size > 40) this.cache.clear();
    return reply(200, body);
  }

  // ───────── 遊玩紀錄（實例 'playlog'，見 play-log.ts）─────────
  async playBeat(req: { beat: Record<string, unknown>; account: string; ip: string }): Promise<Reply> {
    const beat = cleanBeat(req.beat), now = this.clock();
    if (!beat) return reply(400, { ok: false, error: 'bad-play' });
    const ip = await this.ipHash(req.ip, dayKey(new Date(now)));
    const result = recordBeat(this.sql(), beat, req.account, ip, now);
    return reply(result.status, { ok: !result.error, ...(result.error ? { error: result.error } : {}) });
  }
  async playStats(req: { days?: unknown; game?: unknown; who?: unknown }): Promise<Record<string, unknown>> { return playStats(this.sql(), req, this.clock()); }

  // ───────── 清理 ─────────
  purge(now = this.clock()) {
    const cutoffDay = dayKey(new Date(now - LIMITS.retentionDays * DAY));
    this.sql().exec('DELETE FROM scores WHERE day < ?', cutoffDay);
    this.sql().exec('DELETE FROM runs WHERE issued_at < ?', now - LIMITS.runRetentionDays * DAY);
    this.sql().exec('DELETE FROM salts WHERE day < ?', dayKey(new Date(now - 2 * DAY)));
    this.sql().exec('DELETE FROM devices WHERE last_seen < ? AND id NOT IN (SELECT device FROM scores)', now - LIMITS.retentionDays * DAY);
    this.sql().exec('DELETE FROM fridge_night WHERE last < ?', now - 3 * DAY);
    purgePlays(this.sql(), now);
    this.cache.clear();
  }
  // ───────── 茶水間冰箱：零食庫存、偷吃、補貨（五樓、四樓各一台，庫存分開；動作事件讓所有人同步看到）─────────
  /** 四樓的資料表鍵加「4:」前綴，五樓維持原樣 */
  private fk(floor: number, k: string) { return floor === 4 ? '4:' + k : k; }
  private meta(floor: number, k: string) { return this.one<{ v: string }>('SELECT v FROM fridge_meta WHERE k = ?', this.fk(floor, k))?.v ?? ''; }
  private setMeta(floor: number, k: string, v: string) { this.sql().exec('INSERT OR REPLACE INTO fridge_meta (k, v) VALUES (?, ?)', this.fk(floor, k), v); }

  /** 每天第一次被問到時自動進貨（台北日期）；庫存只補不到底線的格子，限量金布丁只在某些日子出現 */
  private fridgeDay(floor: number): string {
    const now = this.clock(), day = dayKey(new Date(now));
    if (this.meta(floor, 'day') !== day) {
      const h = [...day + floor].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
      FRIDGE_SLOTS.forEach((slot, i) => {
        const base = 2 + ((h >>> ((i * 3) % 29)) % 4), key = this.fk(floor, slot);
        const cur = this.one<{ qty: number }>('SELECT qty FROM fridge_stock WHERE slot = ?', key)?.qty ?? 0;
        this.sql().exec('INSERT OR REPLACE INTO fridge_stock (slot, qty) VALUES (?, ?)', key, Math.max(cur, base));
      });
      this.sql().exec('INSERT OR REPLACE INTO fridge_stock (slot, qty) VALUES (?, ?)', this.fk(floor, 'rare'), h % 3 === 0 ? 1 : 0);
      this.setMeta(floor, 'day', day);
      this.setMeta(floor, 'stocker', '自動進貨');
      this.setMeta(floor, 'stockAt', String(now));
    }
    // 桌上的紙箱：每 4 小時換一批（每批 3 箱、3 種不同零食），先搶先贏
    const hour = new Date(now + 8 * 3600_000).getUTCHours(), batch = day + '-' + Math.floor(hour / 4);
    if (this.meta(floor, 'batch') !== batch) {
      const pool = [...FRIDGE_SLOTS], boxes: string[] = [];
      while (boxes.length < 3) boxes.push(pool.splice(crypto.getRandomValues(new Uint8Array(1))[0] % pool.length, 1)[0]);
      this.setMeta(floor, 'batch', batch);
      this.setMeta(floor, 'boxes', JSON.stringify(boxes));
    }
    return day;
  }

  private fridgeView(day: string, floor: number, since = -1): Record<string, unknown> {
    const stock: Record<string, number> = {};
    for (const r of this.all<{ slot: string; qty: number }>('SELECT slot, qty FROM fridge_stock')) {
      if (floor === 4 ? r.slot.startsWith('4:') : !r.slot.includes(':')) stock[floor === 4 ? r.slot.slice(2) : r.slot] = r.qty;
    }
    const days = [0, 1, 2, 3, 4, 5, 6].map(n => dayKey(new Date(this.clock() - n * DAY)));
    const top = (col: 'took' | 'stocked') => this.all<{ nick: string; n: number }>(
      `SELECT nick, SUM(${col}) AS n FROM fridge_stats WHERE day IN (${days.map(() => '?').join(',')}) GROUP BY nick HAVING n > 0 ORDER BY n DESC, nick LIMIT 3`, ...days);
    const evMax = this.one<{ m: number | null }>('SELECT MAX(id) AS m FROM fridge_events WHERE floor = ?', floor)?.m ?? 0;
    const events = since < 0 ? [] : this.all('SELECT id, nick, kind, slot, flag FROM fridge_events WHERE floor = ? AND id > ? AND at > ? ORDER BY id LIMIT 20', floor, since, this.clock() - 20_000);
    return { ok: true, day, floor, stock, stocker: this.meta(floor, 'stocker'), stockAt: Number(this.meta(floor, 'stockAt')) || 0, kings: top('took'), heroes: top('stocked'), boxes: JSON.parse(this.meta(floor, 'boxes') || '[]'), evMax, events };
  }
  private logEvent(floor: number, nick: string, kind: string, slot = '', flag = '') {
    this.sql().exec('INSERT INTO fridge_events (floor, nick, kind, slot, flag, at) VALUES (?, ?, ?, ?, ?, ?)', floor, nick, kind, slot, flag, this.clock());
    this.sql().exec('DELETE FROM fridge_events WHERE at < ?', this.clock() - 120_000);
  }

  /** 元宇宙排行榜／稱號用：每人從冰箱實際拿到的次數（伺服器紀錄，四樓五樓合計；每天最多 FRIDGE_TAKE_LIMIT 個）。
   *  took＝since 起累計、max＝單日最多、rush＝單日吃到 20 個（衝廁所）的天數。瀏覽器自己回報的次數可以被灌水，以這份為準。 */
  async fridgeTotals(since: string): Promise<Record<string, { took: number; max: number; rush: number }>> {
    const out: Record<string, { took: number; max: number; rush: number }> = {};
    for (const r of this.all<{ nick: string; took: number; max: number; rush: number }>(
      'SELECT nick, SUM(took) AS took, MAX(took) AS max, SUM(CASE WHEN took >= 20 THEN 1 ELSE 0 END) AS rush FROM fridge_stats WHERE day >= ? AND took > 0 GROUP BY nick', String(since)))
      out[r.nick] = { took: Number(r.took) || 0, max: Math.min(FRIDGE_TAKE_LIMIT, Number(r.max) || 0), rush: Number(r.rush) || 0 };
    return out;
  }

  async fridge(req: { floor?: unknown; since?: unknown } = {}): Promise<Reply> {
    const floor = Number(req.floor) === 4 ? 4 : 5, since = req.since === null || req.since === undefined || req.since === '' ? -1 : Math.max(0, Number(req.since) || 0);
    return reply(200, this.fridgeView(this.fridgeDay(floor), floor, since));
  }

  async fridgeAct(req: { action?: unknown; slot?: unknown; nick?: unknown; floor?: unknown }): Promise<Reply> {
    const floor = Number(req.floor) === 4 ? 4 : 5, day = this.fridgeDay(floor), nick = cleanNick(req.nick) || '匿名', action = String(req.action ?? '');
    const view = () => this.fridgeView(day, floor);
    const bump = (col: 'took' | 'stocked', by = 1) => this.sql().exec(
      `INSERT INTO fridge_stats (day, nick, ${col}) VALUES (?, ?, ?) ON CONFLICT(day, nick) DO UPDATE SET ${col} = ${col} + ?`, day, nick, by, by);
    const used = this.one<{ took: number; stocked: number }>('SELECT took, stocked FROM fridge_stats WHERE day = ? AND nick = ?', day, nick);
    const slot = String(req.slot ?? '');
    if (action === 'open') {
      const last = this.one<{ at: number }>("SELECT at FROM fridge_events WHERE floor = ? AND nick = ? AND kind = 'open' ORDER BY id DESC LIMIT 1", floor, nick)?.at ?? 0;
      if (this.clock() - last > 3000) this.logEvent(floor, nick, 'open');
      return reply(200, view());
    }
    if (action === 'take') {
      if (!(FRIDGE_SLOTS as readonly string[]).includes(slot) && slot !== 'rare') return reply(400, { ok: false, error: 'bad-slot' });
      if ((used?.took ?? 0) >= FRIDGE_TAKE_LIMIT) return reply(429, { ok: false, error: 'full-stomach', ...view() });
      const now = this.clock(), t = new Date(now + 8 * 3600_000), hour = t.getUTCHours(), weekend = [0, 6].includes(t.getUTCDay());
      const caught = weekend || hour < 9 || hour >= 19;
      // 下班時段另有限制（加班時不能無限偷吃）：時段以台北早上 9 點切換，跨午夜仍算同一晚
      const shift = dayKey(new Date(now - 9 * 3600_000));   // 四樓、五樓合計
      const night = caught ? this.one<{ took: number; last: number }>('SELECT took, last FROM fridge_night WHERE shift = ? AND nick = ?', shift, nick) : undefined;
      if (caught && (night?.took ?? 0) >= FRIDGE_NIGHT_LIMIT) return reply(429, { ok: false, error: 'night-limit', limit: FRIDGE_NIGHT_LIMIT, ...view() });
      if (caught && night && now - night.last < FRIDGE_NIGHT_GAP) return reply(429, { ok: false, error: 'night-wait', wait: Math.ceil((FRIDGE_NIGHT_GAP - (now - night.last)) / 1000), ...view() });
      // 庫存歸零就不能拿：只在 qty > 0 時扣 1，沒扣到（空了或沒有這格）一律回 empty，不記次數
      const key = this.fk(floor, slot);
      if (this.sql().exec('UPDATE fridge_stock SET qty = qty - 1 WHERE slot = ? AND qty > 0', key).rowsWritten < 1) return reply(409, { ok: false, error: 'empty', ...view() });
      bump('took');
      if (caught) this.sql().exec('INSERT INTO fridge_night (shift, nick, took, last) VALUES (?, ?, 1, ?) ON CONFLICT(shift, nick) DO UPDATE SET took = took + 1, last = ?', shift, nick, now, now);
      const surprise = slot === 'rare' ? 'rare' : slot === 'yogurt' && crypto.getRandomValues(new Uint8Array(1))[0] < 32 ? 'expired' : null;
      this.logEvent(floor, nick, 'take', slot, caught ? 'caught' : surprise ?? '');
      return reply(200, { ...view(), took: slot, surprise, caught, count: (used?.took ?? 0) + 1, nightLeft: caught ? FRIDGE_NIGHT_LIMIT - (night?.took ?? 0) - 1 : undefined });   // count：這個人今天拿的第幾個（吃太多的反應用）
    }
    if (action === 'box') {
      const boxes: string[] = JSON.parse(this.meta(floor, 'boxes') || '[]'), at = boxes.indexOf(slot);
      if (at < 0) return reply(409, { ok: false, error: 'no-box', ...view() });
      if ((used?.stocked ?? 0) >= FRIDGE_STOCK_LIMIT) return reply(429, { ok: false, error: 'enough', ...view() });
      boxes.splice(at, 1);
      this.setMeta(floor, 'boxes', JSON.stringify(boxes));
      this.sql().exec('UPDATE fridge_stock SET qty = MIN(?, qty + 3) WHERE slot = ?', FRIDGE_MAX, this.fk(floor, slot));
      bump('stocked');
      this.setMeta(floor, 'stocker', nick);
      this.setMeta(floor, 'stockAt', String(this.clock()));
      this.logEvent(floor, nick, 'box', slot);
      return reply(200, { ...view(), stocked: slot });
    }
    if (action === 'stock') {
      if ((used?.stocked ?? 0) >= FRIDGE_STOCK_LIMIT) return reply(429, { ok: false, error: 'enough', ...view() });
      if (!(FRIDGE_SLOTS as readonly string[]).includes(slot)) return reply(400, { ok: false, error: 'bad-slot' });
      this.sql().exec('UPDATE fridge_stock SET qty = MIN(?, qty + 2) WHERE slot = ?', FRIDGE_MAX, this.fk(floor, slot));
      bump('stocked');
      this.setMeta(floor, 'stocker', nick);
      this.setMeta(floor, 'stockAt', String(this.clock()));
      return reply(200, { ...view(), stocked: slot });
    }
    return reply(400, { ok: false, error: 'bad-action' });
  }

  async alarm() { this.purge(); await this.ctx.storage.setAlarm(this.clock() + DAY); }
}
