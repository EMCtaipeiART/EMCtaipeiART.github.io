/** 走春牧羊：規則在 newyear/herd-rules.js，和前台共用；這裡把前台送來的「走了多遠、做了哪些事、種了哪些花」重做一次並擋住不合理的數字。
 *  每人一份進度、每 2048 見方的土地一份花（全公司共用），都存 Durable Object storage，不進 JSON 快照。 */
import { act, areaOf, ball, bloomsIn, buy, CARDS, cardAt, cardCount, cardsOf, cargo, clear, dayOf, driftMax, fade, fieldAt, fieldStep, flockOf, GOODS, goHome, grandAt, GREETS, growField, METRE, metOf, LETTERS, newHerd, owns, postedOf, POSTS, pour, refresh, regionOk, ride, setPass, soaked, SPEED, stride, stroll, sowInto, tend, today, TREATS, WATER, WISHES, World } from '../../newyear/herd-rules.js';
import { trail, trailRegions, trekOver } from '../../newyear/herd-trek.js';
import { BREEDS, packed, tally, unpack } from '../../newyear/herd-breeds.js';
import CITY from '../../newyear/city/all.js';
const { MAP, open, PARKS, place, START } = World;   // 要用規則裡的那一份地圖，外圍的街道才會在裡面

/** 外圍市區的街道：第一次有人玩的時候放進地圖，之後就在記憶體裡 */
let whole = false; const city = () => { if (whole) return; whole = true; for (const [k, d] of Object.entries(CITY)) World.addTile(k, d); };

type Pot = { b: string; w: number; at: number; need: number } | null;
export const WAR_KEY = 'newyearHerdWar';   // 據點：誰守、守了什麼（規則在 newyear/herd-war.js）
export type Herd = { guard?: Record<string, number>; war?: { d: number; n: number; last: Record<string, number>; paid: Record<string, number> }; v: number; map?: number; seq: number; at: number; x: number; y: number; walk: number; blooms: number; pulled: number; got: string[]; bag: Record<string, number>; pots: Pot[]; sheep: Record<string, number>; out: Record<string, number> | null; seen: string[];
  trips?: Array<{ id: string; c: string; t: Record<string, number>; at: number; ms: number }>; took?: string[]; cake?: number; sent?: number; gday?: number; gold?: number; day?: { d: number; w: number; b: number; u: number; s: number; pick: number; got: number[] }; days?: number;
  went?: { q: number; n: number; w: number; b: Record<string, number>; full: number; c: unknown[]; s: Record<string, number>; k: Record<string, number>; gold: number; cake: number };
  roam?: { ball: number; card: string; load: string[] | null };
  met?: { d: number; l: string[] }; treat?: { d: number; n: number }; mail?: Array<{ n: string; cake: number; c?: string; w?: number }>; area?: number;
  own?: string[]; wear?: Record<string, string>; bell?: number; water?: { d: number; n: number; c: Record<string, string> }; shop?: { d: number; n: Record<string, number> }; bills?: string[]; mix?: number; plot?: Record<string, number[]>; reap?: { d: number; n: number }; aid?: Record<string, number[]>; big?: { d: number; n: number; l: string[] }; air?: number; foot?: { d: number; m: number; a: number; b: number; got: number[]; log: number[][] }; cards?: Record<string, number>; spots?: { d: number; l: string[] }; posted?: { d: number; l: string[] }; sets?: number; letters?: Array<{ n: string; c: string; w: number; d: number }>; pass?: { until: number; w?: number; n?: number }; nav?: { l: number[]; on: boolean } | null };
/** 全公司種了幾朵花、各區什麼時候開放（用來決定霧散到哪） */
export type HerdIsle = { n: number; t: number[] };
export const ISLE_KEY = 'newyear-herd:isle', LAND_PREFIX = 'newyear-herd:land:', herdArea = (isle: HerdIsle) => areaOf(isle.n) as number;
/** 景點大花：景點編號 → [第幾朵, 花力, 什麼時候開的, 幾個人幫忙] */
export type HerdGrand = Record<string, number[]>;
export const GRAND_KEY = 'newyear-herd:grand';
/** 公園花田：公園編號 → [第幾輪, 花力, 什麼時候盛開的, 幾個人幫忙] */
export const FIELD_KEY = 'newyear-herd:field';
/** 離這座公園多遠（公園的外框，在裡面是 0） */
const parkGap = (i: number, x: number, y: number) => { const g = (PARKS as Array<{ x0: number; y0: number; x1: number; y1: number }>)[i]; return g ? Math.hypot(Math.max(g.x0 - x, 0, x - g.x1), Math.max(g.y0 - y, 0, y - g.y1)) : 1e9; };
/** 島上每個人最後走到哪、帶哪些羊（f 是品種編號串） */
export type HerdFolk = Record<string, { x: number; y: number; at: number; f: string; b?: number; w?: number; s?: string | Record<string, number>; c?: number; r?: number; k?: number[]; m?: number; o?: Record<string, string> }>;
export const FOLK_KEY = 'newyear-herd:folk';
export type HerdLand = { c: Record<string, string>; who: Record<string, number>; t?: Record<string, number> };   // t 每塊地最後照顧的時間（小時），七天沒人照顧就謝了
export const herdKey = (name: string) => `newyear-herd:p:${name}`, landKey = (region: string) => `newyear-herd:land:${region}`;
export const herdNew = (now: number) => newHerd(now) as unknown as Herd;
/** 前台要看或要種的區；格式不對、在海上的丟掉，一次最多 12 區 */
export const herdRegions = (v: unknown): string[] => (city(), [...new Set((Array.isArray(v) ? v : Object.keys((v as object) || {})).map(String))].filter(regionOk).slice(0, 12));

/** 離線導航走過的路，照時間給上限；回傳路線和會種到花的區（要先讀出來再同步） */
const roam = (p: Herd | undefined, path: unknown, now: number): number[][] => p ? trail(path, driftMax(p, p.at, now) * 1.05) as number[][] : [];
export const herdTrail = (p: Herd | undefined, path: unknown, now: number): string[] => (city(), trailRegions(roam(p, path, now)) as string[]);

/** 同步一次。回傳哪些區的花有變、結果是不是這次才算的 */
export type News = Array<{ k: string; v: string | number }>;   // 值得讓全公司知道的事：由 newyear-herd-talk.ts 放上走馬燈
const DEX = [25, 50, 75, 100, Object.keys(BREEDS).length], GREAT = ['ship', 'chest'], rare3 = (b: unknown) => typeof b === 'string' && (BREEDS as Record<string, { tier: number }>)[b]?.tier > 2;
function brag(a: Record<string, unknown>, r: Record<string, unknown>, p: Herd, was: number, news: News) {
  const got = a.k === 'claim' ? r.balls : a.k === 'set' ? r.balls : ['pick', 'mix', 'goal', 'field', 'grand', 'task'].includes(String(a.k)) ? [r.b] : []; for (const b of (got as unknown[]) || []) if (rare3(b)) news.push({ k: 'ball', v: b as string });
  if (a.k === 'pull' && rare3(r.b)) news.push({ k: 'sheep', v: r.b as string }); if (a.k === 'claim' && GREAT.includes(String(r.c))) news.push({ k: 'load', v: r.c as string });
  for (const n of DEX) if (was < n && p.seen.length >= n) news.push({ k: 'dex', v: n });
}

export function herdSync(p: Herd, me: string, payload: Record<string, unknown>, lands: Record<string, HerdLand>, now: number, isle: HerdIsle = { n: 1e9, t: [] }, grand: HerdGrand = {}, field: HerdGrand = {}): { ok: boolean; dirty: boolean; grown?: boolean; tilled?: boolean; error?: string; changed: string[]; gold: Array<[string, number]>; news?: News } {
  city(); const seq = Number(payload.seq), changed: string[] = [], gold: Array<[string, number]> = [];   // gold：[哪一趟, 遊戲幣]，由呼叫的人發進錢包
  if (seq === p.seq) return { ok: true, dirty: false, changed, gold };                                  // 斷線重送：上次已經算過
  if (seq !== p.seq + 1) return { ok: false, dirty: false, error: '別的裝置剛剛玩過，已更新到最新', changed, gold };
  // 走路最快就是 SPEED；離線太久只認 3 分鐘份，免得一次灌一大段
  const walk = Math.max(0, Math.min(Number(payload.walk) || 0, Math.min(180000, now - p.at) / 1000 * SPEED * 1.15 + 400)), x = Math.round(Number(payload.x)), y = Math.round(Number(payload.y));
  const area = herdArea(isle), fog = (x: number, y: number) => !clear(x, y, area, 120); goHome(p, area);
  // 散步：real 真的走了幾公尺，away 人物沒走到、只讓花盆長大的路。照經過的時間給額度（每秒 2.3 公尺，最多存 2 小時）；
  // 沒用到的留著，因為收起手機再打開時，常常先存一次檔、定位才回來補算
  const air = Math.min(7200, (p.air || 0) + Math.max(0, now - p.at) / 1000), real = Math.max(0, Math.min(Number(payload.real) || 0, air * 2.3 + 10)), away = Math.max(0, Math.min(Number(payload.away) || 0, air * 2.3 * 3 * METRE + 400));
  p.air = Math.max(0, air - Math.max(real / 2.3, away / (2.3 * 3 * METRE))); stroll(p, real, now);
  // 導航：離線（或畫面收起來）時人物照著路線走的距離，照上次存檔到現在的時間給上限
  const trek = Math.max(0, Math.min(Number(payload.trek) || 0, driftMax(p, p.at, now) * 1.05));
  const path = trek ? roam(p, payload.path, now) : [], from = p.at, near = path.length > 0 && Math.hypot(path[0][0] - p.x, path[0][1] - p.y) <= walk * 1.3 + 400;
  const news: News = [];
  if (near) {   // 離線走的路照平常的規則種花、澆花、撿毛球、拿明信片、派羊搬貨；要在換日之前做，時間跟著路程走。went 給前台看這次收穫
    for (const r of trailRegions(path) as string[]) lands[r] ||= { c: {}, who: {} };
    const { sown: mine, touched, ...o } = trekOver(p, path, lands, from, now, fog, (a: Record<string, unknown>, r: Record<string, unknown>, was: number) => { if (r.gold) gold.push([String(r.id), Number(r.gold)]); brag(a, r, p, was, news); });
    isle.n += o.n; for (const [r, n] of Object.entries(mine as Record<string, number>)) lands[r].who[me] = (lands[r].who[me] || 0) + n; changed.push(...(touched as Set<string>)); p.went = { q: seq, ...o };
  }
  today(p, now); p.seq = seq; stride(p, walk + away + trek, now, p.at); p.at = now;
  if (!fog(x, y) && Number.isFinite(x) && Number.isFinite(y) && open(x, y) && Math.hypot(x - p.x, y - p.y) <= walk * 1.3 + trek + 400) { p.x = x; p.y = y; }
  let error = '', grown = false, tilled = false, power = Math.min(900, 30 + Math.round(walk * .5)); const far = (q: { x: number; y: number }, r: number) => fog(q.x, q.y) || Math.hypot(q.x - p.x, q.y - p.y) > walk * 1.3 + r;
  // 景點大花：花力和種花一樣照走的路給上限，要在景點附近
  for (const [k, v] of Object.entries((payload.grand || {}) as Record<string, unknown>).slice(0, 12)) { const i = /^\d{1,3}$/.test(k) ? Number(k) : -1, q = place(i, 0) as { x: number; y: number } | null, n = Math.min(power, Math.floor(Number(v) || 0)); if (!q || !(n > 0) || far(q, 1200)) continue; const old = grand[k]?.[2]; if (tend(grand, p, i, n, now)) { power -= n; grown = true; if (grand[k]?.[2] && grand[k][2] !== old) news.push({ k: 'grand', v: i }); } }
  // 公園花田：一樣照走的路給上限，要在那座公園裡或旁邊
  let till = Math.min(900, 30 + Math.round(walk * .5)); for (const [k, v] of Object.entries((payload.field || {}) as Record<string, unknown>).slice(0, 12)) { const i = /^\d{1,3}$/.test(k) ? Number(k) : -1, n = Math.min(till, Math.floor(Number(v) || 0)); if (!(n > 0) || parkGap(i, p.x, p.y) > walk * 1.3 + 500) continue; const old = field[k]?.[2]; if (growField(field, p, i, n, now)) { till -= n; tilled = true; if (field[k]?.[2] && field[k][2] !== old) news.push({ k: 'field', v: i }); } }
  for (const a of (Array.isArray(payload.acts) ? payload.acts : []).slice(0, 40) as Array<Record<string, unknown>>) {
    if (a?.k === 'pick') { const [i, j] = String(a.id).split(','); if (Math.hypot((Number(i) + .5) * 820 - p.x, (Number(j) + .5) * 820 - p.y) > walk * 1.3 + 1700) { error ||= '毛球太遠了'; continue; } const b = ball(...(String(a.id).split(',').map(Number) as [number, number, number])) as { x: number; y: number } | null; if (b && fog(b.x, b.y)) { error ||= '那裡還有霧'; continue; } }
    if (a?.k === 'nav' && Array.isArray(a.l) && a.l.some(i => { const q = place(Number(i), 0) as { x: number; y: number } | null; return q && fog(q.x, q.y); })) { error ||= '有景點還沒開放'; continue; }
    if (a?.k === 'area' && !(Number(a.s) <= area)) { error ||= '這一區還沒開放'; continue; }
    if (a?.k === 'card') { const [i, j] = String(a.id).split(',').map(Number), b = cardAt(i, j, now) as { x: number; y: number } | null; if (!b || fog(b.x, b.y) || Math.hypot(b.x - p.x, b.y - p.y) > walk * 1.3 + 900) { error ||= '景點太遠了'; continue; } }
    if (a?.k === 'grand') { const q = place(Number(a.i), 0) as { x: number; y: number } | null, g = grandAt(grand, Number(a.i), now) as number[]; if (!q || far(q, 1200)) { error ||= '景點太遠了'; continue; } if (!g[2] || g[0] !== a.r) { error ||= '這朵大花已經謝了'; continue; } }
    if (a?.k === 'field') { const i = Number(a.i), g = fieldAt(field, i, now) as number[]; if (parkGap(i, p.x, p.y) > walk * 1.3 + 500) { error ||= '花田太遠了'; continue; } if (g[0] !== a.r || !(Number(a.s) < fieldStep(i, g))) { error ||= '花田還沒長到這個階段'; continue; } }
    if (a?.k === 'send') { const [i, j, s] = String(a.id).split(',').map(Number), b = cargo(i, j, s) as { x: number; y: number } | null; if (!b || fog(b.x, b.y) || Math.hypot(b.x - p.x, b.y - p.y) > walk * 1.3 + 900) { error ||= '貨物太遠了'; continue; } }
    const was = p.seen.length, r = act(p, a, now) as { error?: string; gold?: number; id?: string }; if (r.error) { error ||= r.error; continue; } if (r.gold) gold.push([String(r.id), r.gold]); brag(a, r, p, was, news);
  }
  let left = Math.min(900, 30 + Math.round(walk * .5)); const sown = (payload.sown || {}) as Record<string, Record<string, string>>, off = (k: string) => { const [i, j] = k.split(',').map(Number); return Math.hypot((i + .5) * 2048 - p.x, (j + .5) * 2048 - p.y) > walk * 1.3 + 3400; };
  // 澆花：先算澆花再種新的，這次剛種的才不會算進去；有幾朵以雲端這份為準，不看前台送來的數字。不加進全公司的花數
  // 剛進場羊群一站就會澆到周圍十塊地，所以底數比種花高；每塊地都要在走過的附近
  let can = Math.min(1200, 150 + Math.round(walk)); const wet = (payload.wet || {}) as Record<string, unknown>;
  for (const k of herdRegions(wet)) { if (!lands[k] || !Array.isArray(wet[k])) continue; const [ri, rj] = k.split(',').map(Number); for (const i of (wet[k] as unknown[]).slice(0, 256)) { if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i > 255 || Math.hypot((ri * 16 + i % 16 + .5) * 128 - p.x, (rj * 16 + (i >> 4) + .5) * 128 - p.y) > walk * 1.3 + 900 || soaked(p, k, i, now)) continue; const n = Math.min(WATER, bloomsIn(lands[k].c[i])); if (n && n <= can) { can -= pour(p, k, i, n, now); if (refresh(lands[k], i, now) && !changed.includes(k)) changed.push(k); } } }
  for (const k of herdRegions(sown)) { if (off(k)) continue; const l = (lands[k] ||= { c: {}, who: {} }), cells = Object.keys(sown[k] || {}), bare = cells.filter(i => !l.c[i]), was = cells.map(i => l.c[i]), n = sowInto(l.c, k, sown[k] || {}, left) as number; if (n) { left -= n; p.blooms += n; isle.n += n; l.who[me] = (l.who[me] || 0) + n; if (!changed.includes(k)) changed.push(k); cells.forEach((i, q) => { if (l.c[i] !== was[q]) refresh(l, i, now, true); }); for (const i of bare) if (l.c[i]) pour(p, k, Number(i), 0, now); } }
  for (let s = area + 1; s <= herdArea(isle); s++) { isle.t[s] = now; news.push({ k: 'area', v: s }); }
  return { ok: true, dirty: true, grown, tilled, changed, gold, news, ...(error ? { error } : {}) };
}

/** 換成台北地圖以前留下的位置沒有意義了：還沒回來玩的人先站在辦公室附近，回來就從辦公室出發 */
export function herdSettle(folk: HerdFolk) {
  city();
  for (const n of Object.keys(folk)) { const f = folk[n]; if (f.m === MAP) continue; const h = [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7); f.m = MAP; f.x = START.x; f.y = START.y + 60; for (let i = 0; i < 24; i++) { const a = h % 628 / 100 + i * 2.4, r = 260 + (h + i * 97) % 640, x = Math.round(START.x + Math.cos(a) * r), y = Math.round(START.y + 60 + Math.sin(a) * r); if (open(x, y)) { f.x = x; f.y = y; break; } } }
  return folk;
}

/** 記下這個人走到哪；兩週沒來的拿掉 */
export function herdMark(folk: HerdFolk, me: string, p: Herd, now: number) {
  folk[me] = { m: MAP, x: p.x, y: p.y, at: now, f: packed(flockOf(p) as string[]), b: p.blooms, ...(p.wear?.n || p.wear?.h ? { o: { ...(p.wear.n ? { n: p.wear.n } : {}), ...(p.wear.h ? { h: p.wear.h } : {}) } } : {}),   // o 羊戴的配件
    // 人物資訊：走了幾公尺、每種羊幾隻、幾張明信片、派羊幾次
    w: Math.round(p.walk / METRE), s: tally(p.sheep) as string, c: cardCount(p) as number, r: p.sent || 0, ...(p.foot ? { k: [p.foot.d, p.foot.m, p.foot.a, p.foot.b].map(Math.round) } : {}) };   // k 散步：哪天、那天幾公尺、累積、最遠一天
  for (const n of Object.keys(folk)) if (now - folk[n].at > 14 * 86400000) delete folk[n];
}
export const herdFolkFor = (folk: HerdFolk, me: string, hidden: string[]): HerdFolk => Object.fromEntries(Object.entries(folk).filter(([n]) => n !== me && !hidden.includes(n)));

/** 打招呼：每位同事每天一次。前 5 位會送我一顆他羊群裡的毛球；對方每天前 3 次收到年糕，並留一張打招呼的紀錄 */
export function herdGreet(p: Herd, me: string, to: string, other: Herd | undefined, folk: HerdFolk, now: number): { error?: string; ball?: string } {
  const spot = Object.hasOwn(folk, to) ? folk[to] : undefined; if (!other || !spot || to === me) return { error: '找不到這位同事' };
  const met = metOf(p, now) as string[], day = dayOf(now); if (met.includes(to)) return { error: '今天打過招呼了' };
  if (Math.hypot(spot.x - p.x, spot.y - p.y) > 1500) return { error: '走近一點再打招呼' };
  p.met = { d: day, l: [...met, to] }; let ball = '';
  if (met.length < GREETS && spot.f) { const n = [...(me + to)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, day); const l = (unpack(spot.f) as string[]).filter(k => (BREEDS as Record<string, { tier: number }>)[k].tier < 3); ball = l[n % l.length] || 'white';   // 傳說羊的毛球不會從打招呼拿到
    p.bag[ball] = (p.bag[ball] || 0) + 1; }
  const had = other.treat?.d === day ? other.treat.n : 0, cake = had < TREATS ? 1 : 0; other.treat = { d: day, n: had + cake }; if (cake) other.cake = (other.cake || 0) + 1;
  other.mail = [...(other.mail || []), { n: me, cake }].slice(-12); return ball ? { ball } : {};
}

/** 寄明信片：每天 5 張、每位同事一張；自己那張留著，對方也會收進收藏冊 */
export function herdPost(p: Herd, me: string, to: string, other: Herd | undefined, folk: HerdFolk, c: string, w: number, now: number): { error?: string } {
  if (!other || !Object.hasOwn(folk, to) || to === me) return { error: '找不到這位同事' }; const luck = !!(GOODS as Record<string, { card?: number }>)[c]?.card; if (!Object.hasOwn(CARDS, c) || !(luck ? owns(p, c) : Object.hasOwn(cardsOf(p), c))) return { error: '還沒有這張明信片' }; if (!(Number.isInteger(w) && w >= 0 && w < WISHES.length)) return { error: '選一句祝福再寄' };
  const l = postedOf(p, now) as string[], day = dayOf(now) as number; if (l.includes(to)) return { error: '今天寄給對方了' }; if (l.length >= POSTS) return { error: `每天最多寄 ${POSTS} 張` };
  p.posted = { d: day, l: [...l, to] }; if (!luck && !Object.hasOwn(cardsOf(other), c)) other.cards = { ...cardsOf(other), [c]: day };
  other.letters = [...(other.letters || []), { n: me, c, w, d: day }].slice(-LETTERS); other.mail = [...(other.mail || []), { n: me, cake: 0, c, w }].slice(-12); return {};
}

/** 七天沒人照顧的花謝了。只清花，誰種過幾朵（who）和全公司總數都不動 */
export const herdFade = (l: HerdLand, now: number): number => fade(l, now) as number;

/** 搭捷運：換到另一站，不算走路 */
export const herdRide = (p: Herd, to: unknown, isle: HerdIsle): { error?: string } => { city(); goHome(p, herdArea(isle)); return ride(p, Number(to), herdArea(isle)) as { error?: string }; };

/** 商城：id 是這次購買的編號，斷線重按同一個編號不會再扣一次。回傳要從錢包扣多少 */
export function herdBuy(p: Herd, balance: number, g: string, b: string, id: string, now: number): { error?: string; price: number } {
  if (!/^[a-z0-9]{8,24}$/.test(id)) return { error: '購買資料不正確', price: 0 }; if (p.bills?.includes(id)) return { price: 0 };
  const r = buy(p, balance, g, b, now) as { error?: string; price?: number }; if (r.error) return { error: r.error, price: 0 }; p.bills = [...(p.bills || []), id].slice(-12); return { price: r.price || 0 };
}

/** 買導航一日券。回傳要從錢包扣多少；重送不會多扣（from 是按下去時的到期時間） */
export const herdPass = (p: Herd, balance: number, from: unknown, to: unknown, price: unknown, now: number) => setPass(p, balance, from, to, price, now) as { error?: string; price: number };

/** 還沒有總數時，把已經種下的花加起來；之後每次同步累加 */
export const herdCount = (lands: Iterable<HerdLand>): HerdIsle => { let n = 0; for (const l of lands) for (const v of Object.values(l.who || {})) n += v; const t: number[] = []; for (let s = 1; s <= (areaOf(n) as number); s++) t[s] = 0; return { n, t }; };
