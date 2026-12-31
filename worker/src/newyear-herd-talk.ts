/** 走春牧羊的訊息：公共頻道、私人訊息、全公司動態（走馬燈）。都是純函式，讀寫由 database-coordinator 做。
 *  只存在 Durable Object storage，不進 JSON 快照也不會變成 GitHub commit；內容不寫進任何紀錄。要登入才讀得到，名字取自登入身分。 */
export type Line = { t: number; n: string; s: string; i: string };                 // t 時間（同時當編號，一定越來越大）、n 誰、s 內容、i 這次送出的編號（重送不會變兩則）
export type Happen = { t: number; n: string; k: string; v?: string | number };      // k：on 上線、ball 傳說毛球、sheep 傳說羊、load 大貨物、dex 圖鑑、area 新區、grand 大花、field 花田
export type Wire = { talk: Line[]; feed: Happen[] };
export type Thread = { l: Line[] };
export type Box = Record<string, { t: number; n: number; s: string; me?: 1 }>;     // 對方 → 最後一則（時間、我還沒看幾則、內容、是不是我說的）
export const WIRE_KEY = 'newyear-herd:wire', boxKey = (n: string) => `newyear-herd:box:${n}`, threadKey = (a: string, b: string) => `newyear-herd:dm:${[a, b].sort().join('|')}`;
export const LONG = 60, TALKS = 100, FEEDS = 40, DMS = 80, KEEP = 7 * 86400000, KEEP_DM = 30 * 86400000, AWAY = 1800000;
export const wireOf = (v: unknown): Wire => { const w = v as Wire | undefined; return { talk: w?.talk || [], feed: w?.feed || [] }; };

/** 去掉控制字元、看不見的字和會把版面弄亂的方向符號 */
export const clean = (v: unknown): string => [...String(v ?? '').slice(0, 400).replace(/[\p{Cc}\p{Zl}\p{Zp}\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, LONG).join('');
const next = (l: Array<{ t: number }>, now: number) => Math.max(now, (l.at(-1)?.t || 0) + 1);
/** 加一則；回傳 error 或 fresh（重送的不算新的） */
function put(l: Line[], me: string, s: unknown, id: unknown, now: number): { error?: string; fresh?: Line } {
  const i = String(id || ''); if (!/^[a-z0-9]{8,24}$/.test(i)) return { error: '訊息沒有送出去，再試一次' }; if (l.some(q => q.i === i && q.n === me)) return {};
  const v = clean(s); if (!v) return { error: '先打幾個字再送出' }; if (l.filter(q => q.n === me && now - q.t < 15000).length >= 5) return { error: '傳得太快了，等幾秒再送' };
  const fresh = { t: next(l, now), n: me, s: v, i }; l.push(fresh); return { fresh };
}
export function say(w: Wire, me: string, s: unknown, id: unknown, now: number) { const r = put(w.talk, me, s, id, now); w.talk = w.talk.filter(q => now - q.t < KEEP).slice(-TALKS); return r; }
export function whisper(d: Thread, mine: Box, theirs: Box, me: string, to: string, s: unknown, id: unknown, now: number) {
  const r = put(d.l, me, s, id, now); d.l = d.l.filter(q => now - q.t < KEEP_DM).slice(-DMS); if (!r.fresh) return r;
  mine[to] = { t: r.fresh.t, n: 0, s: r.fresh.s, me: 1 }; theirs[me] = { t: r.fresh.t, n: (theirs[me]?.n || 0) + 1, s: r.fresh.s }; for (const b of [mine, theirs]) for (const k of Object.keys(b)) if (now - b[k].t > KEEP_DM) delete b[k]; return r;
}
/** 看過這個人傳來的訊息了；有變才回傳 true */
export const seen = (b: Box, from: string): boolean => { if (!Object.hasOwn(b, from) || !b[from].n) return false; b[from].n = 0; return true; };
export function happen(w: Wire, l: Array<Omit<Happen, 't'>>, now: number): boolean { for (const q of l) w.feed.push({ t: next(w.feed, now), ...q }); if (l.length) w.feed = w.feed.filter(q => now - q.t < KEEP).slice(-FEEDS); return l.length > 0; }
/** 進場：離開超過半小時再回來才算上線一次，重新整理不會一直洗版 */
export const arrive = (w: Wire, me: string, last: number, now: number): boolean => now - last > AWAY / 3 && !w.feed.some(q => q.k === 'on' && q.n === me && now - q.t < AWAY) && happen(w, [{ n: me, k: 'on' }], now);
/** 給前台的：只送上次之後的新內容 */
export const wireFor = (w: Wire, b: Box | undefined, hidden: string[], since: unknown, now: number) => { const t = Math.max(0, Number(since) || 0), ok = (q: { t: number; n: string }) => q.t > t && now - q.t < KEEP && !hidden.includes(q.n); return { talk: w.talk.filter(ok), feed: w.feed.filter(ok), box: Object.fromEntries(Object.entries(b || {}).filter(([n]) => !hidden.includes(n))) }; };
