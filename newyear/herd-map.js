// 走春牧羊的世界：一座大島，地形、河、路、樹、村子全部由座標算出來，不存地圖檔。
// 每個人用同一個 SEED，看到的島一模一樣（只用整數雜湊與加減乘除，不用三角函數，各家手機算出來才會相同）。
// 改這裡的數字會讓整座島換樣子，正式開放後不要再動。
export const SEED = 2027, SIZE = 60000, MID = SIZE / 2, SHORE = 27000;
export const GROUND = ['grass', 'moss', 'path', 'water', 'sand', 'snow'];
export const hash = (x, y, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k + SEED, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return (h ^ h >>> 13) >>> 0; };
export const rand = (x, y, k) => hash(x, y, k) / 4294967296;
const fade = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => fade(clamp((v - a) / (b - a)));
/** 平滑雜訊 0～1，s 是一個起伏的大小 */
export function noise(x, y, s, k) { x /= s; y /= s; const i = Math.floor(x), j = Math.floor(y), u = fade(x - i), v = fade(y - j); return mix(mix(rand(i, j, k), rand(i + 1, j, k), u), mix(rand(i, j + 1, k), rand(i + 1, j + 1, k), u), v); }
const fbm = (x, y, s, k) => noise(x, y, s, k) * .57 + noise(x, y, s / 2.1, k + 1) * .29 + noise(x, y, s / 4.3, k + 2) * .14;

/* ───── 村子與路：每 STEP 一個路口，往右、往下各連一條彎路 ───── */
const STEP = 1500, nodes = new Map(), edges = new Map();
export function node(i, j) { const k = i * 4096 + j; let n = nodes.get(k); if (!n) { const x = (i + .2 + rand(i, j, 11) * .6) * STEP, y = (j + .2 + rand(i, j, 12) * .6) * STEP, r = Math.sqrt((x - MID) ** 2 + (y - MID) ** 2); n = { i, j, x, y, on: r < SHORE * .9, r }; nodes.set(k, n); } return n; }
function edge(i, j, d) {
  const k = (i * 4096 + j) * 2 + d; let e = edges.get(k); if (e !== undefined) return e; const a = node(i, j), b = d ? node(i, j + 1) : node(i + 1, j); e = null;
  if (a.on && b.on && rand(i, j, 20 + d) < .74) { const dx = b.x - a.x, dy = b.y - a.y, u = (rand(i, j, 30 + d) - .5) * .75, v = (rand(i, j, 40 + d) - .5) * .75, c1 = [a.x + dx * .33 - dy * u, a.y + dy * .33 + dx * u], c2 = [a.x + dx * .67 - dy * v, a.y + dy * .67 + dx * v], p = []; for (let q = 0; q <= 22; q++) { const t = q / 22, s = 1 - t; p.push([a.x * s * s * s + 3 * c1[0] * s * s * t + 3 * c2[0] * s * t * t + b.x * t * t * t, a.y * s * s * s + 3 * c1[1] * s * s * t + 3 * c2[1] * s * t * t + b.y * t * t * t]); } if (p.some(q => land(q[0], q[1]).sea > -60)) { edges.set(k, null); return null; } const X = p.map(q => q[0]), Y = p.map(q => q[1]); e = { p, x0: Math.min(...X) - 160, x1: Math.max(...X) + 160, y0: Math.min(...Y) - 160, y1: Math.max(...Y) + 160 }; }
  edges.set(k, e); return e;
}
/** 某個範圍內的路 */
export function roads(x0, y0, x1, y1) { const out = []; for (let j = Math.floor(y0 / STEP) - 2; j <= y1 / STEP + 1; j++) for (let i = Math.floor(x0 / STEP) - 2; i <= x1 / STEP + 1; i++) for (const d of [0, 1]) { const e = edge(i, j, d); if (e && e.x1 > x0 && e.x0 < x1 && e.y1 > y0 && e.y0 < y1) out.push(e); } return out; }
/** 離路中心多遠；l 是先篩過的路 */
export function roadGap(x, y, l) { let m = 1e9; for (const e of l) { if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1) continue; const p = e.p; for (let q = 1; q < p.length; q++) { const a = p[q - 1], b = p[q], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)), X = a[0] + dx * t - x, Y = a[1] + dy * t - y, d = X * X + Y * Y; if (d < m) m = d; } } return Math.sqrt(m); }

/** 地形：sea 海（>0 是水）、river 河（>0 是水）、cold 雪山、wood 竹林、beach 沙灘；數值越大越濃 */
export function land(x, y) {
  const dx = x - MID, dy = y - MID, r = Math.sqrt(dx * dx + dy * dy) + (fbm(x, y, 9000, 50) - .5) * 11000, wx = (noise(x, y, 1500, 60) - .5) * 520, wy = (noise(x, y, 1500, 61) - .5) * 520, n = fbm(x + wx, y + wy, 7600, 70), near = step(1300, 2600, Math.sqrt(dx * dx + dy * dy));
  const cold = -dy / SHORE + (fbm(x, y, 6500, 80) - .5) * 1.1 - .42, wood = fbm(x, y, 5200, 90) - .53;
  // 河：雜訊的等高線，自然會彎；離中間太近的不要
  const river = near * (62 + 46 * noise(x, y, 2600, 71)) - Math.abs(n - .5) * 7600 * 1.7;
  return { sea: r - SHORE, river, beach: r - SHORE + 1500, cold: Math.min(cold, (SHORE - 1900 - r) / 3000), wood };
}
export const zoneOf = (x, y) => { const l = land(x, y); return l.sea > 0 ? 'sea' : l.beach > 0 ? 'beach' : l.cold > 0 ? 'snow' : l.wood > 0 ? 'bamboo' : 'meadow'; };
export const ZONES = { meadow: '春日花田', bamboo: '聽風竹林', snow: '瑞雪山', beach: '金沙海灘', sea: '海上' };
export const ROAD = 46;
/** 能不能走：水裡不行，除非在路上（有橋） */
export function open(x, y) { const l = land(x, y); if (l.sea > -30) return false; return l.river < -4 || roadGap(x, y, roads(x, y, x, y)) < ROAD + 8; }

/* ───── 樹、石頭、花叢：每 CELL 一格最多一個 ───── */
export const CELL = 74;
const PLANT = { meadow: [['cherry', 3], ['camphor', 3], ['plum', 2], ['azalea', 3], ['shrub', 3], ['rock', 1], ['tea', 1]], bamboo: [['bamboo', 9], ['shrub', 2], ['rock', 2], ['camphor', 1]], snow: [['pine', 8], ['rock', 2], ['plum', 1]], beach: [['palm', 5], ['rock', 2], ['shrub', 1]] };
export const RADIUS = { cherry: 150, camphor: 150, plum: 140, kumquat: 90, bamboo: 150, pine: 142, palm: 150, azalea: 74, rock: 78, shrub: 62, tea: 104, sign: 74 };
/** 這一格長什麼；l 是附近的路 */
export function plant(i, j, l) {
  const x = (i + .15 + rand(i, j, 100) * .7) * CELL, y = (j + .15 + rand(i, j, 101) * .7) * CELL, t = land(x, y); if (t.sea > -90 || t.river > -26) return null;
  const z = t.beach > 0 ? 'beach' : t.cold > 0 ? 'snow' : t.wood > 0 ? 'bamboo' : 'meadow', gap = roadGap(x, y, l); if (gap < ROAD + 26) return null;
  // 成片成片地長，中間留空地；路邊多種一點花叢
  const lump = noise(x, y, 620, 110), side = gap < 150, p = z === 'bamboo' ? .16 + lump * .62 : z === 'meadow' ? Math.max(0, lump - .4) * 1.15 : z === 'snow' ? Math.max(0, lump - .3) * .8 : Math.max(0, lump - .5) * .55; if (rand(i, j, 102) > p + (side ? .1 : .015)) return null;
  const L = side && z === 'meadow' && rand(i, j, 103) < .55 ? [['azalea', 3], ['shrub', 3], ['kumquat', 1], ['rock', 1]] : PLANT[z], sum = L.reduce((a, b) => a + b[1], 0); let q = rand(i, j, 104) * sum; for (const [k, w] of L) if ((q -= w) < 0) return { k, x, y, z: .82 + rand(i, j, 105) * .36, flip: rand(i, j, 106) < .5, i, j };
  return null;
}
/** 出生點：島中間的路口 */
export const START = (() => { const c = Math.floor(MID / STEP); return node(c, c); })();

/* ───── 景點：村口有手繪的廟、花市、牧場、老街、茶亭、牌樓 ───── */
export const PLACES = { 'l-temple': ['福安宮', 330], 'l-market': ['大花市', 310], 'l-farm': ['羊咩牧場', 330], 'l-street': ['紅磚老街', 320], 'l-tea': ['竹露茶亭', 280], 'l-gate': ['迎春牌樓', 290] };
const HOME = { 0: 'l-farm', 1: 'l-temple', 4096: 'l-market' }, spots = new Map();
/** 這個路口有沒有景點；x, y 是建築底部中間（蓋在路口上方，不擋路） */
export function place(i, j) {
  const k = i * 4096 + j; if (spots.has(k)) return spots.get(k); const n = node(i, j); let p = null;
  if (n.on) { const near = HOME[(i - START.i) * 4096 + (j - START.j)], x = n.x + (rand(i, j, 121) - .5) * 60, y = n.y - 92, l = land(x, y - 60); if ((near || rand(i, j, 120) < .3) && l.sea < -300 && l.river < -90) { const z = zoneOf(x, y), L = z === 'bamboo' ? ['l-tea', 'l-tea', 'l-temple', 'l-gate'] : z === 'meadow' ? ['l-market', 'l-farm', 'l-street', 'l-temple', 'l-gate'] : ['l-temple', 'l-street', 'l-gate']; p = { k: near || L[hash(i, j, 122) % L.length], x, y, i, j }; } }
  spots.set(k, p); return p;
}
export function places(x0, y0, x1, y1) { const out = []; for (let j = Math.floor(y0 / STEP) - 1; j <= y1 / STEP + 1; j++) for (let i = Math.floor(x0 / STEP) - 1; i <= x1 / STEP + 1; i++) { const p = place(i, j); if (p && p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1) out.push(p); } return out; }
