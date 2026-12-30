// 走春牧羊的世界：縮小版台北（1 公尺＝11 單位），以復興北路 231 巷的辦公室為中心，往外到整個台北市區。
// 中間 4.4 公里見方在 herd-taipei.js（tools/build-herd-taipei.mjs），外面的市區在 herd-city.js（外框、河、景點）和 city/ 裡一塊一塊的街道（tools/build-herd-city.mjs）；樹由座標算出來。
// 每個人看到的要一模一樣（只用整數雜湊與加減乘除）。花和明信片紀錄靠座標與景點順序對應，正式開放後不要再重做地圖資料。
import DATA from './herd-taipei.js?v=29';
import CITY from './herd-city.js?v=29';
export const SEED = 2027, MAP = 2, UNIT = 11;
export const GROUND = ['grass', 'moss', 'path', 'water', 'sand'];
export const hash = (x, y, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k + SEED, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return (h ^ h >>> 13) >>> 0; };
export const rand = (x, y, k) => hash(x, y, k) / 4294967296;
const fade = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => fade(clamp((v - a) / (b - a)));
/** 平滑雜訊 0～1，s 是一個起伏的大小 */
export function noise(x, y, s, k) { x /= s; y /= s; const i = Math.floor(x), j = Math.floor(y), u = fade(x - i), v = fade(y - j); return mix(mix(rand(i, j, k), rand(i + 1, j, k), u), mix(rand(i, j + 1, k), rand(i + 1, j + 1, k), u), v); }

/* ───── 讀資料：數字是差值加之字形編碼；全部放進 600 見方的格子方便查 ───── */
function* ints(s) { let n = 0, m = 1; for (let i = 0; i < s.length; i++) { const v = s.charCodeAt(i) - 48; n += (v & 31) * m; if (v & 32) m *= 32; else { yield n % 2 ? -(n + 1) / 2 : n / 2; n = 0; m = 1; } } }
const reader = s => { const g = ints(s); let end = false; const num = () => { const r = g.next(); end = !!r.done; return r.value; }; return { num, done: () => end, line: () => { const p = []; let x = 0, y = 0; for (let n = num(); n > 0; n--) { x += num(); y += num(); p.push([x, y]); } return p; } }; };
const G = 600, NAMES = DATA.names.split('|'), NONE = []; export const BOX = DATA.box, WORLD = CITY.world, FIELDS = CITY.fields;   // BOX：最早那塊地圖；WORLD：整個市區的外框
/** 把折線切在方框裡，一段段給出來 */
export function clipLine(p, [x0, y0, x1, y1]) {
  const out = []; let run = null; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1]; let s = 0, e = 1; for (const [q, d] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) { if (!q) { if (d < 0) s = 2; } else if (q < 0) s = Math.max(s, d / q); else e = Math.min(e, d / q); } if (s >= e) { run = null; continue; }
    const u = s ? [a[0] + dx * s, a[1] + dy * s] : a, v = e < 1 ? [a[0] + dx * e, a[1] + dy * e] : b; if (!run || s) out.push(run = [u]); run.push(v); if (e < 1) run = null; } return out;
}
const put = (g, o, x0, y0, x1, y1) => { for (let j = Math.floor(y0 / G); j <= y1 / G; j++) for (let i = Math.floor(x0 / G); i <= x1 / G; i++) { const k = i * 4096 + j, l = g.get(k); if (l) l.push(o); else g.set(k, [o]); } };
const at = (g, x, y) => g.get(Math.floor(x / G) * 4096 + Math.floor(y / G)) || NONE;
const span = (g, x0, y0, x1, y1) => { const a = Math.floor(x0 / G), b = Math.floor(y0 / G), c = Math.floor(x1 / G), d = Math.floor(y1 / G); if (a === c && b === d) return g.get(a * 4096 + b) || NONE; const out = new Set(); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) for (const o of g.get(i * 4096 + j) || NONE) out.add(o); return [...out]; };
const wide = (o, m) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of o.p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } o.x0 = x0 - m; o.x1 = x1 + m; o.y0 = y0 - m; o.y1 = y1 + m; return o; };
/** 太長的路切成一段段，查起來才快 */
const cut = (p, f) => { for (let i = 0; i < p.length - 1; i += 4) f(p.slice(i, i + 5)); };
export const ROAD = 46;   // 所有道路同一個半寬（c 是原本的等級：大馬路 112、一般 64、巷弄 34、跑道 210，只拿來分顏色和撿得到什麼羊）
export const LAWN = -.5;   // 公園外緣多寬也算草地（單位 200）：讓公園和旁邊的馬路接得起來
const ways = new Map(), wet = new Map(), green = new Map(), marks = new Map(); export const PARKS = [], WATERS = [], WAYS = [];   // 整條的形狀，畫地圖用
const road = (c, n, all) => { const h = c < 200 ? ROAD : c; WAYS.push({ c, n, p: all }); cut(all, p => { const o = wide({ h, c, n, p }, h + 170); put(ways, o, o.x0, o.y0, o.x1, o.y1); }); };
const water = s => { const r = reader(s); for (;;) { const h = r.num(); if (r.done()) break; const add = p => { const o = wide({ h, p }, h + 420); put(wet, o, o.x0, o.y0, o.x1, o.y1); }, p = r.line(); WATERS.push({ h, p }); if (h) cut(p, add); else add(p); } };
const park = (i, n, p) => { if (PARKS[i]) return; const o = wide({ n, i, p }, 210); PARKS[i] = o; put(green, o, o.x0, o.y0, o.x1, o.y1); };
const sign = (r, m) => { for (;;) { const n = r.num(); if (r.done()) break; const x = r.num(), y = r.num(), a = (r.num() - 200) / 100; put(marks, { n: NAMES[n + m], x, y, a }, x, y, x, y); } };
{ const r = reader(DATA.roads); for (;;) { const c = r.num(); if (r.done()) break; const n = r.num(), p = r.line(); if (c > 200) road(c, n, p); else for (const q of clipLine(p, BOX)) road(c, n, q); } }   // 原本畫到框外的尾巴切掉，外面換成新的街道
water(DATA.waters); water(CITY.waters);
let FIRST = 0; { const r = reader(DATA.parks); for (;;) { const n = r.num(); if (r.done()) break; park(FIRST++, n, r.line()); } } sign(reader(DATA.signs), 0);
/** 產生外圍街道的工具要用的舊地圖 */
export const oldMap = k => k === 'parks' ? PARKS.slice(0, FIRST) : WAYS.filter(r => r.n < DATA.names.split('|').length).map(r => ({ c: r.c, n: NAMES[r.n] || '', p: r.p.map(q => [...q]) }));

/* ───── 外圍的街道：一塊 TILE 見方一個檔，走到附近或打開大地圖才讀；雲端和測試用 addTile 一次放進來 ───── */
export const TILE = CITY.tile; const LEFT = new Set(CITY.tiles), asked = new Map(), ears = [];
/** 有新的一塊讀進來時通知（記住的結果要重算） */
export const onTile = f => { ears.push(f); };
export function addTile(k, d) {
  if (!LEFT.has(k)) return; LEFT.delete(k); const m = NAMES.length; NAMES.push(...d.names.split('|')); const at = n => n < 0 ? -1 : n + m;
  { const r = reader(d.roads); for (;;) { const c = r.num(); if (r.done()) break; const n = at(r.num()); road(c, n, r.line()); } } { const r = reader(d.parks); for (;;) { const i = r.num(); if (r.done()) break; const n = at(r.num()); park(FIRST + i, n, r.line()); } } sign(reader(d.signs), m); for (const f of ears) f(k);
}
const missing = (x0, y0, x1, y1) => { const l = []; if (LEFT.size && !(x0 > BOX[0] && y0 > BOX[1] && x1 < BOX[2] && y1 < BOX[3])) for (let j = Math.floor(y0 / TILE); j <= y1 / TILE; j++) for (let i = Math.floor(x0 / TILE); i <= x1 / TILE; i++) if (LEFT.has(`${i}_${j}`)) l.push(`${i}_${j}`); return l; };
/** 把這個範圍的街道讀進來；都有了就回傳 null，讀不到會丟出錯誤，下次再試 */
export function load(x0, y0, x1, y1) {
  const l = missing(x0, y0, x1, y1); if (!l.length) return null;
  return Promise.all(l.map(k => { if (!asked.has(k)) asked.set(k, import(new URL(`./city/${k}.js${new URL(import.meta.url).search}${retry[k] ? `&t=${retry[k]}` : ''}`, import.meta.url).href).then(m => addTile(k, m.default), e => { asked.delete(k); retry[k] = (retry[k] || 0) + 1; throw e; })); return asked.get(k); }));   // 失敗過的網址瀏覽器會記住，換個網址再試
}
const retry = {}, ready = (x, y) => !LEFT.size || x > BOX[0] && x < BOX[2] && y > BOX[1] && y < BOX[3] || !LEFT.has(`${Math.floor(x / TILE)}_${Math.floor(y / TILE)}`);

/* ───── 路、水、公園 ───── */
/** 某個範圍內的路（一段一段的） */
export const roads = (x0, y0, x1, y1) => span(ways, x0, y0, x1, y1);
export const signs = (x0, y0, x1, y1) => span(marks, x0, y0, x1, y1);
const segment = (x, y, p, shut) => { let m = 1e18; for (let q = shut ? 0 : 1; q < p.length; q++) { const a = p[(q || p.length) - 1], b = p[q], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)), X = a[0] + dx * t - x, Y = a[1] + dy * t - y, d = X * X + Y * Y; if (d < m) m = d; } return Math.sqrt(m); };
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** 離路多遠：小於 ROAD 就在路上（不管那條路多寬）；l 是先篩過的路 */
export function roadGap(x, y, l) { let m = 1e9; for (const e of l) { if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1) continue; const d = segment(x, y, e.p) - e.h + ROAD; if (d < m) m = d; } return m; }
/** 離市區的外框多遠（正數在外面）；每 1024 存一個數字，中間用內插 */
const RIM = CITY.shore, RH = RIM.d.length / RIM.w; export function shore(x, y) { const u = (x - RIM.x) / RIM.z, v = (y - RIM.y) / RIM.z, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= RIM.w - 1 || j >= RH - 1) return 1920; const k = j * RIM.w + i, a = u - i, b = v - j, d = n => RIM.d.charCodeAt(n) - 63; return ((d(k) * (1 - a) + d(k + 1) * a) * (1 - b) + (d(k + RIM.w) * (1 - a) + d(k + RIM.w + 1) * a) * b) * 128; }
/** 超出走得到的範圍多遠；街道還沒讀進來的地方先當成外面 */
export const edge = (x, y) => { const e = shore(x, y); return ready(x, y) ? e : Math.max(e, 300); };
/** 地形：river 水（>0 是水）、wood 公園（>0 在裡面）、sea 地圖外 */
export function land(x, y) {
  let river = -400, wood = -1; for (const w of at(wet, x, y)) { if (x < w.x0 || x > w.x1 || y < w.y0 || y > w.y1) continue; const d = segment(x, y, w.p, !w.h), v = w.h ? w.h - d : inside(x, y, w.p) ? d : -d; if (v > river) river = v; }
  for (const g of at(green, x, y)) { if (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) continue; const d = segment(x, y, g.p, true) / 200, v = Math.min(.5, inside(x, y, g.p) ? d : -d); if (v > wood) wood = v; }
  return { sea: edge(x, y), river, wood };
}
/** 'main' 大馬路旁、'beach' 水邊、'bamboo' 公園、'meadow' 巷弄和草地 */
export const zoneOf = (x, y) => { const l = land(x, y); return l.river > 0 ? 'sea' : l.river > -300 ? 'beach' : l.wood > 0 ? 'bamboo' : roadGap(x, y, at(ways, x, y).filter(e => e.c > 100)) < ROAD + 215 ? 'main' : 'meadow'; };
/** 能不能走：水裡不行，除非在路上（有橋） */
export function open(x, y) { const l = land(x, y); if (l.sea > -30) return false; return l.river < -4 || roadGap(x, y, roads(x, y, x, y)) < ROAD + 8; }

/* ───── 人物走在路上，公園草地也能走進去 ───── */
const WALK = e => e.h < 200, SHY = 8;   // 跑道不能走；SHY：腳離路邊留一點
const nearOn = (x, y, e) => { let m = 1e18, o = null; for (let q = 1; q < e.p.length; q++) { const a = e.p[q - 1], b = e.p[q], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L), X = a[0] + dx * t, Y = a[1] + dy * t, d = (X - x) ** 2 + (Y - y) ** 2; if (d < m) { m = d; const l = Math.sqrt(L); o = { X, Y, tx: dx / l, ty: dy / l }; } } o.d = Math.sqrt(m); o.h = e.h; return o; };
/** 在路面上 */
export function paved(x, y) { if (edge(x, y) > -30) return false; for (const e of at(ways, x, y)) if (WALK(e) && x > e.x0 && x < e.x1 && y > e.y0 && y < e.y1 && segment(x, y, e.p) <= e.h - SHY) return true; return false; }
/** 在公園的草地上：不含水池和景點的建築 */
export function lawn(x, y) {
  let in0 = false; for (const g of at(green, x, y)) if (x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1 && (inside(x, y, g.p) || segment(x, y, g.p, true) < -LAWN * 200)) { in0 = true; break; } if (!in0 || edge(x, y) > -30 || land(x, y).river > -10) return false;
  for (const p of at(built, x, y)) if (Math.abs(x - p.x) < PLACES[p.k][1] * .43 && y < p.y + 4 && y > p.y - 120) return false; return true;
}
/** 在哪一座公園裡（公園的編號，花田紀錄靠它）；不在公園是 -1 */
export function parkAt(x, y) { for (const g of at(green, x, y)) if (x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1 && inside(x, y, g.p)) return g.i; return -1; }
/** 這個範圍碰不碰得到公園（先粗略篩過，算整格的花才快） */
export const parkNear = (x0, y0, x1, y1) => span(green, x0, y0, x1, y1).some(g => g.x1 > x0 && g.x0 < x1 && g.y1 > y0 && g.y0 < y1);
export const nameAt = i => NAMES[i] || '';
/** 這一點站不站得住：路面或公園草地 */
export const street = (x, y) => paved(x, y) || lawn(x, y);
const pull = (x, y, o) => { const r = o.h - SHY - .5; return o.d <= r ? [x, y] : [o.X + (x - o.X) / o.d * r, o.Y + (y - o.Y) / o.d * r]; };
/** 最近的路：回傳路面上最近的一點 x, y，還有路中線 X, Y、方向 tx, ty、半寬 h、離中線 d；附近沒有路就是 null */
export function toRoad(x, y, far = 2600) { for (const r of [170, 700, far]) { let best = null; for (const e of r === 170 ? at(ways, x, y) : roads(x - r, y - r, x + r, y + r)) { if (!WALK(e)) continue; const o = nearOn(x, y, e); if ((!best || o.d - o.h < best.d - best.h) && edge(o.X, o.Y) < -30) best = o; } if (best && best.d - best.h < r) { [best.x, best.y] = pull(x, y, best); return best; } } return null; }
/** 往 (dx, dy) 走 s：前面是路就直走，到路邊就順著路走，快到路口會自己對準要轉進去的路；走不了回 null */
export function stride(x, y, dx, dy, s) {
  if (street(x + dx * s, y + dy * s)) return [x + dx * s, y + dy * s]; let best = null, m = .12;
  if (!paved(x, y)) { for (const a of [.3, -.3, .6, -.6, .9, -.9, 1.2, -1.2]) { const u = x + (dx * Math.cos(a) - dy * Math.sin(a)) * s * .9, v = y + (dx * Math.sin(a) + dy * Math.cos(a)) * s * .9; if (street(u, v)) return [u, v]; } return null; }   // 在草地上碰到水邊或建築就貼著邊走
  const l = []; for (const e of at(ways, x, y)) if (WALK(e)) l.push(nearOn(x, y, e));
  for (const o of l) if (o.d < o.h) for (const g of [1, -1]) { const v = (o.tx * dx + o.ty * dy) * g; if (v <= m) continue; const [X, Y] = pull(x + o.tx * g * s, y + o.ty * g * s, nearOn2(x + o.tx * g * s, y + o.ty * g * s)); if (((X - x) * dx + (Y - y) * dy) > s * .05) { m = v; best = [X, Y]; } }
  if (best && m > .5) return best;
  for (const o of l) if (o.d < 150 && Math.abs(o.tx * dx + o.ty * dy) > .7 && street(o.X + dx * 60, o.Y + dy * 60)) { const d = Math.hypot(o.X - x, o.Y - y); if (d < 2) continue; const u = x + (o.X - x) / d * s, v = y + (o.Y - y) / d * s; if (street(u, v)) return [u, v]; }
  return best;
}
const nearOn2 = (x, y) => { let b = null; for (const e of at(ways, x, y)) if (WALK(e)) { const o = nearOn(x, y, e); if (!b || o.d - o.h < b.d - b.h) b = o; } return b || { X: x, Y: y, d: 0, h: 99 }; };
/** 沿著路從 a 走到 b 的轉折點；找不到就是空的 */
export function route(ax, ay, bx, by) {
  const Z = 20, R = 80, n = R * 2 + 1, from = new Int32Array(n * n).fill(-1), cx = Math.round(ax / Z), cy = Math.round(ay / Z), id = (i, j) => (j - cy + R) * n + i - cx + R, gi = Math.round(bx / Z), gj = Math.round(by / Z), todo = [[cx, cy]]; from[id(cx, cy)] = id(cx, cy); let end = null, m = 1e9;
  for (let q = 0; q < todo.length; q++) { const [i, j] = todo[q], d = Math.hypot(i - gi, j - gj); if (d < m) { m = d; end = [i, j]; if (d < 1.5) break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (Math.abs(u - cx) > R || Math.abs(v - cy) > R || from[id(u, v)] >= 0 || !street(u * Z, v * Z)) continue; from[id(u, v)] = id(i, j); todo.push([u, v]); } }
  if (!end) return []; const l = [m < 1.5 ? [bx, by] : [end[0] * Z, end[1] * Z]]; let c = id(...end); while (from[c] !== c) { c = from[c]; l.unshift([(c % n + cx - R) * Z, ((c / n | 0) + cy - R) * Z]); }
  // 拉直：看得到的下一點直接走過去
  const see = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 14; s < d; s += 14) if (!street(a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d)) return false; return true; }, out = []; let at0 = [ax, ay]; for (let i = 0; i < l.length;) { let k = i; for (let q = Math.min(l.length - 1, i + 60); q > i; q--) if (see(at0, l[q])) { k = q; break; } out.push(l[k]); at0 = l[k]; i = k + 1; } return out;
}

/* ───── 樹、石頭、花叢：每 CELL 一格最多一個 ───── */
export const CELL = 74;
const PLANT = { meadow: [['cherry', 3], ['camphor', 4], ['plum', 2], ['azalea', 4], ['shrub', 3], ['kumquat', 1]], bamboo: [['cherry', 4], ['camphor', 4], ['bamboo', 2], ['azalea', 3], ['shrub', 2], ['plum', 1], ['tea', 1]], beach: [['camphor', 2], ['shrub', 3], ['rock', 2], ['azalea', 1]] };
export const RADIUS = { cherry: 150, camphor: 150, plum: 140, kumquat: 90, bamboo: 150, azalea: 74, rock: 78, shrub: 62, tea: 104 };
/** 這一格長什麼；l 是附近的路 */
export function plant(i, j, l) {
  const x = (i + .15 + rand(i, j, 100) * .7) * CELL, y = (j + .15 + rand(i, j, 101) * .7) * CELL, t = land(x, y); if (t.sea > -90 || t.river > -26) return null;
  const gap = roadGap(x, y, l); if (gap < ROAD + 26) return null; const z = t.river > -300 ? 'beach' : t.wood > .06 ? 'bamboo' : 'meadow', lump = noise(x, y, 620, 110), side = gap < 150;
  // 公園裡成片，街上種在路邊和街廓裡
  const p = z === 'bamboo' ? .05 + lump * .24 : z === 'meadow' ? .06 + Math.max(0, lump - .4) * .75 : Math.max(0, lump - .4) * .7; if (rand(i, j, 102) > p + (side ? .1 : .015)) return null;
  const L = side && z === 'meadow' && rand(i, j, 103) < .6 ? [['azalea', 3], ['shrub', 3], ['kumquat', 2]] : PLANT[z], sum = L.reduce((a, b) => a + b[1], 0); let q = rand(i, j, 104) * sum; for (const [k, w] of L) if ((q -= w) < 0) return { k: BIGTREE[k] && (roadGap(x, y - 70, l) < ROAD || roadGap(x, y - 120, l) < ROAD) ? LOW[((i + j) % 3 + 3) % 3] : k, x, y, z: .82 + rand(i, j, 105) * .36, flip: rand(i, j, 106) < .5, i, j };
  return null;
}
const BIGTREE = { cherry: 1, camphor: 1, plum: 1, bamboo: 1 }, LOW = ['azalea', 'shrub', 'azalea'];
/** 出生點：辦公室門口（往下 60 是巷子中間） */
export const START = { x: DATA.start[0], y: DATA.start[1] - 60 };

/* ───── 景點 ───── */
/** [總稱, 圖的寬度]；每一個自己的名字在 place().n */
export const PLACES = { 'l-office': ['凱曜辦公室', 340], 'l-arena': ['小巨蛋', 440], 'l-airport': ['松山機場', 460], 'l-xing': ['行天宮', 400], 'l-mrt': ['捷運站', 370], 'l-night': ['夜市', 340], 'l-creative': ['松山文創園區', 410], 'l-mall': ['百貨公司', 370], 'l-temple': ['福安宮', 330], 'l-market': ['大花市', 310], 'l-farm': ['羊咩牧場', 330], 'l-street': ['紅磚老街', 320], 'l-tea': ['竹露茶亭', 280], 'l-gate': ['迎春牌樓', 290], 'l-stadium': ['田徑場', 450], 'l-brewery': ['啤酒廠', 390], 'l-cafe': ['巷弄咖啡店', 320], 'l-hall': ['國父紀念館', 420], 'l-art': ['華山文創園區', 410], 'l-museum': ['美術館', 420],
  'l-101': ['台北 101', 240], 'l-station': ['台北車站', 440], 'l-palace': ['故宮博物院', 450], 'l-grand': ['圓山大飯店', 430], 'l-cks': ['中正紀念堂', 430], 'l-lungshan': ['艋舺龍山寺', 420], 'l-zoo': ['動物園', 420], 'l-wheel': ['美麗華摩天輪', 340], 'l-spring': ['北投溫泉', 400], 'l-campus': ['大學校園', 450] };
export const SPOTS = [...DATA.places, ...CITY.places].map(([k, n, x, y], i) => ({ k: 'l-' + k, n, x, y, i, j: 0 })), built = new Map(); for (const p of SPOTS) put(built, p, p.x - 240, p.y - 125, p.x + 240, p.y + 10);
/** 第 i 個景點（編號寫成「i,0」）；x, y 是建築底部中間 */
export const place = (i, j) => (j === 0 && SPOTS[i]) || null;
const spots = new Map(); for (const p of SPOTS) put(spots, p, p.x, p.y, p.x, p.y);
export const places = (x0, y0, x1, y1) => span(spots, x0, y0, x1, y1).filter(p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1).sort((a, b) => a.i - b.i);
/** 這裡叫什麼：景點、公園、路名 */
export function where(x, y) {
  const p = places(x - 260, y - 160, x + 260, y + 60)[0]; if (p) return p.n; for (const g of at(green, x, y)) if (g.n >= 0 && inside(x, y, g.p)) return NAMES[g.n];
  let d = 330, n = ''; for (const e of at(ways, x, y)) if (e.n >= 0) { const q = Math.max(0, segment(x, y, e.p) - e.h) + (e.c < 60 ? 20 : 0); if (q < d) { d = q; n = NAMES[e.n]; } } return n || (land(x, y).river > -500 ? '河岸' : '台北街頭');
}
