// 走春牧羊的規則：撿毛球、種進花盆、走路讓牠長大、拔出小羊、羊走過開花。前台和 Worker（worker/src/newyear-herd.ts）共用。
// 前台先照規則做給玩家看，每十幾秒把「做了哪些事」送到雲端再做一次，以雲端的結果為準。
import { land, noise, open, places, rand, hash, zoneOf, MID, SHORE, START } from './herd-map.js?v=2';
/** need：要走多遠才長大（40 ＝ 1 公尺）；bloom：走過開哪種花（art/herd/f?.webp） */
export const BREEDS = {
  white: { n: '紅花白羊', need: 20000, bloom: -1, tip: '花色跟著地區變' }, plum: { n: '梅花羊', need: 30000, bloom: 7, tip: '走過開梅花' }, orange: { n: '金桔羊', need: 30000, bloom: 5, tip: '走過開萬壽菊' },
  bamboo: { n: '竹葉羊', need: 36000, bloom: 6, tip: '走過開勿忘草' }, snow: { n: '雪花羊', need: 36000, bloom: 8, tip: '走過開水仙' }, sea: { n: '貝殼羊', need: 36000, bloom: 4, tip: '走過開紫羅蘭' },
  gold: { n: '財神羊', need: 60000, bloom: 1, tip: '走過開小黃菊' }, lion: { n: '舞獅羊', need: 60000, bloom: 9, tip: '走過開牡丹' }
};
export const KINDS = Object.keys(BREEDS), FOUND = { white: '到處都有', plum: '春日花田', orange: '春日花田', bamboo: '聽風竹林', snow: '瑞雪山', sea: '金沙海灘', gold: '很少見，到處碰運氣', lion: '景點附近偶爾出現' };
export const HOUR = 3600000, SLOT = 6 * HOUR, GRID = 820, BAG = 10, OUT = 16, IDLE = 3600 / HOUR, SPEED = 172, FIRST = 4000, METRE = 40, REACH = 260;
/** 羊越多花盆越多：[需要幾隻, 花盆數] */
export const POTS = [[0, 2], [12, 3], [30, 4]];
export const sheepOf = p => KINDS.reduce((a, k) => a + (p.sheep[k] || 0), 0), potsOf = p => POTS.filter(q => sheepOf(p) >= q[0]).at(-1)[1], morePot = p => POTS.find(q => sheepOf(p) < q[0]) || null;

/* ───── 毛球：每 6 小時換一批，大家看到的位置一樣，各撿各的 ───── */
export const slotAt = now => Math.floor(now / SLOT);
const known = new Map();
/** 這一格這一批的毛球；算過就記住 */
export function ball(i, j, slot) { const k = `${i},${j},${slot}`; if (!known.has(k)) { if (known.size > 4000) known.clear(); known.set(k, findBall(i, j, slot)); } return known.get(k); }
function findBall(i, j, slot) {
  if (rand(i, j, 500 + slot % 9973 * 7) > .66) return null; const k = 501 + slot % 9973 * 7, x = (i + .15 + rand(i, j, k) * .7) * GRID, y = (j + .15 + rand(i, j, k + 1) * .7) * GRID;
  if (!open(x, y)) return null; for (const p of places(x - 230, y - 40, x + 230, y + 240)) if (y < p.y + 24 && y > p.y - 200) return null;   // 別藏在建築後面
  const z = zoneOf(x, y), q = rand(i, j, k + 2), near = places(x - 700, y - 700, x + 700, y + 700).length; let b = 'white';
  if (q < .05) b = 'gold'; else if (near && q < .16) b = 'lion'; else if (q > .4) b = z === 'bamboo' ? 'bamboo' : z === 'snow' ? 'snow' : z === 'beach' ? 'sea' : hash(i, j, k + 3) % 2 ? 'plum' : 'orange';
  return { id: `${i},${j},${slot}`, b, x, y };
}
export function balls(x0, y0, x1, y1, slot, got) { const out = []; for (let j = Math.floor(y0 / GRID); j <= y1 / GRID; j++) for (let i = Math.floor(x0 / GRID); i <= x1 / GRID; i++) { const b = ball(i, j, slot); if (b && !got.includes(b.id) && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) out.push(b); } return out; }

/* ───── 玩家 ───── */
export const newHerd = now => ({ v: 1, seq: 0, at: now, x: Math.round(START.x), y: Math.round(START.y + 60), walk: 0, blooms: 0, pulled: 0, got: [], bag: { white: 1, plum: 1 }, pots: [null, null], sheep: { white: 3, plum: 1, orange: 1 }, out: null, seen: ['white', 'plum', 'orange'] });
export const bagOf = p => KINDS.reduce((a, k) => a + (p.bag[k] || 0), 0);
/** 花盆長了多少；放著每小時也會長 90 公尺 */
export const grown = (q, now) => Math.min(q.need, q.w + Math.max(0, now - q.at) * IDLE), ripe = (q, now) => !!q && grown(q, now) >= q.need;
/** 帶出門的羊：自己挑過就照挑的，不然每個品種輪流排，最多 16 隻 */
export function flockOf(p) {
  if (p.out) { const l = []; for (const k of KINDS) for (let i = 0; i < Math.min(p.out[k] || 0, p.sheep[k] || 0); i++) l.push(k); if (l.length) return l.slice(0, OUT); }
  const l = [], n = { ...p.sheep }; while (l.length < OUT) { let any = 0; for (const k of KINDS) if (n[k] > 0 && l.length < OUT) { n[k]--; l.push(k); any = 1; } if (!any) break; } return l;
}
/** 走了 w：花盆一起長 */
export function stride(p, w) { p.walk += w; for (const q of p.pots) if (q) q.w += w; }
/** 做一件事，成功回 true 或小羊品種，不行回錯誤字串 */
export function act(p, a, now) {
  while (p.pots.length < potsOf(p)) p.pots.push(null);
  if (a.k === 'pick') {
    const [i, j, s] = String(a.id).split(',').map(Number), slot = slotAt(now); if (!(s === slot || (s === slot - 1 && now % SLOT < 300000))) return { error: '毛球換新一批了' };
    const b = ball(i, j, s); if (!b || p.got.includes(b.id)) return { error: '這顆已經撿過了' }; if (bagOf(p) >= BAG) return { error: '籃子滿了，先種幾顆' };
    p.got = p.got.filter(g => Number(g.split(',')[2]) >= slot - 1).concat(b.id); p.bag[b.b] = (p.bag[b.b] || 0) + 1; return { b: b.b, x: b.x, y: b.y };
  }
  if (a.k === 'plant') { const i = Number(a.i), b = BREEDS[a.b] && a.b; if (!b || !(p.bag[b] > 0)) return { error: '籃子裡沒有這種毛球' }; if (!(i >= 0 && i < p.pots.length) || p.pots[i]) return { error: '這個花盆有東西了' }; p.bag[b]--; p.pots[i] = { b, w: 0, at: now, need: p.pulled + p.pots.filter(Boolean).length < 2 ? FIRST : BREEDS[b].need }; return { b }; }
  if (a.k === 'pull') { const i = Number(a.i), q = p.pots[i]; if (!q) return { error: '花盆是空的' }; if (!ripe(q, now)) return { error: '還沒長好' }; const fresh = !p.seen.includes(q.b); if (fresh) p.seen.push(q.b); p.sheep[q.b] = (p.sheep[q.b] || 0) + 1; if (p.out && flockOf(p).length < OUT) p.out[q.b] = (p.out[q.b] || 0) + 1; p.pots[i] = null; p.pulled++; const n = potsOf(p); const pot = n > p.pots.length; while (p.pots.length < n) p.pots.push(null); return { b: q.b, fresh, pot }; }
  if (a.k === 'out') { if (a.o === null) { p.out = null; return {}; } const o = {}; let n = 0; for (const k of KINDS) { const v = Math.max(0, Math.min(p.sheep[k] || 0, Math.floor(Number(a.o?.[k]) || 0), OUT - n)); if (v) { o[k] = v; n += v; } } if (!n) return { error: '至少帶一隻羊' }; p.out = o; return {}; }
  return { error: '沒有這個動作' };
}

/* ───── 花：每 128 見方一格、格裡 25 個位置，存成 25 個字的字串（. 是空的，a～j 是花的種類）；16×16 格是一區 ───── */
export const CELL = 128, SIDE = 5, FULL = SIDE * SIDE, EMPTY = '.'.repeat(FULL), REGION = 16, KINDCHAR = 'abcdefghij';
export const regionOf = (gi, gj) => `${gi >> 4},${gj >> 4}`, indexOf = (gi, gj) => (gj & 15) * 16 + (gi & 15);
/** 第 s 個位置長在哪裡 */
export function bed(gi, gj, s) { const z = CELL / SIDE, a = gi * 25 + s % SIDE, b = gj * 25 + (s / SIDE | 0); return { x: gi * CELL + (s % SIDE + .1 + rand(a, b, 601) * .8) * z, y: gj * CELL + ((s / SIDE | 0) + .1 + rand(a, b, 602) * .8) * z, z: 24 + rand(a, b, 603) * 13, a: rand(a, b, 604) * 6.28 }; }
export const soil = (x, y) => { const l = land(x, y); return l.sea < -26 && l.river < -14; };
const LOCAL = [[0, 2, 9], [1, 5, 2], [4, 6, 2], [3, 7, 0], [8, 1, 6]];
export function kindOf(b, x, y, r) { const k = BREEDS[b].bloom; if (k >= 0) return k; const l = LOCAL[Math.floor(noise(x, y, 1400, 400) * 4.99)]; return l[r * l.length | 0]; }
/** 把新種的花併進一區；已經有花的位置不蓋。回傳真的種下幾朵 */
export function sowInto(region, key, cells, max) {
  const [ri, rj] = key.split(',').map(Number); let n = 0;
  for (const [i, v] of Object.entries(cells)) { const c = Number(i); if (!(Number.isInteger(c) && c >= 0 && c < 256) || typeof v !== 'string' || v.length !== FULL) continue; const old = region[c] || EMPTY; let out = ''; for (let s = 0; s < FULL; s++) { let ch = old[s]; if (ch === '.' && KINDCHAR.includes(v[s]) && n < max) { const q = bed(ri * 16 + c % 16, rj * 16 + (c >> 4), s); if (soil(q.x, q.y)) { ch = v[s]; n++; } } out += ch; } if (out !== old) region[c] = out; }
  return n;
}
export const regionOk = key => { const m = /^(\d{1,2}),(\d{1,2})$/.exec(key); return !!m && Math.hypot((Number(m[1]) + .5) * 2048 - MID, (Number(m[2]) + .5) * 2048 - MID) < SHORE * 1.35; };
