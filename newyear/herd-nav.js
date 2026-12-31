// 走春牧羊的導航：把街道接成一張路網，算出從現在位置依序走過每個景點的路線。只算路，不碰畫面和瀏覽器，herd-nav-test.mjs 直接測。
import { edge, onTile, place, street, toRoad, WAYS } from './herd-map.js?v=62';
const CELL = 500, JOIN = 80;   // JOIN：路口的兩條路差這麼近就算接得起來（路面半寬 46）
let net = null; onTile(() => { net = null; });
const key = (x, y) => Math.round(x) + ',' + Math.round(y), onSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return { t, x: a[0] + dx * t, y: a[1] + dy * t, d: Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) }; };
/** 每一段路、路和路的交會點、斷在旁邊的路口都接起來 */
function build() {
  const segs = [], grid = new Map(), near = (x0, y0, x1, y1) => { const s = new Set(); for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const q of grid.get(i * 4096 + j) || []) s.add(q); return s; };
  const ends = []; for (const w of WAYS) { if (w.c >= 200) continue; for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], s = { a, b, w, cut: [], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }; segs.push(s); for (let v = Math.floor(s.y0 / CELL); v <= Math.floor(s.y1 / CELL); v++) for (let u = Math.floor(s.x0 / CELL); u <= Math.floor(s.x1 / CELL); u++) { const k = u * 4096 + v; if (grid.has(k)) grid.get(k).push(s); else grid.set(k, [s]); } } ends.push([w.p[0], w], [w.p.at(-1), w]); }
  const node = new Map(), at = (x, y) => { const k = key(x, y); let n = node.get(k); if (!n) node.set(k, n = { x: Math.round(x), y: Math.round(y), to: [] }); return n; }, link = (a, b) => { if (a === b || a.to.some(q => q.n === b)) return; const d = Math.hypot(a.x - b.x, a.y - b.y); a.to.push({ n: b, d }); b.to.push({ n: a, d }); };
  segs.forEach((s, i) => { s.i = i; });
  for (const s of segs) for (const o of near(s.x0, s.y0, s.x1, s.y1)) { if (o.i <= s.i || o.w === s.w || o.x0 > s.x1 || o.x1 < s.x0 || o.y0 > s.y1 || o.y1 < s.y0) continue; const ax = s.b[0] - s.a[0], ay = s.b[1] - s.a[1], bx = o.b[0] - o.a[0], by = o.b[1] - o.a[1], z = ax * by - ay * bx; if (Math.abs(z) < 1e-6) continue; const cx = o.a[0] - s.a[0], cy = o.a[1] - s.a[1], t = (cx * by - cy * bx) / z, u = (cx * ay - cy * ax) / z; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const x = s.a[0] + ax * t, y = s.a[1] + ay * t; s.cut.push([t, x, y]); o.cut.push([u, x, y]); }
  const gaps = []; for (const [p, w] of ends) for (const o of near(p[0] - JOIN, p[1] - JOIN, p[0] + JOIN, p[1] + JOIN)) { if (o.w === w) continue; const q = onSeg(p[0], p[1], o.a, o.b); if (q.d > JOIN || q.d < .5) continue; o.cut.push([q.t, q.x, q.y]); gaps.push([p, q]); }
  for (const s of segs) { let was = at(...s.a); for (const [, x, y] of s.cut.sort((a, b) => a[0] - b[0])) { const n = at(x, y); link(was, n); was = n; } link(was, at(...s.b)); }
  for (const [p, q] of gaps) link(at(...p), at(q.x, q.y));
  // 只認最大的那一片路網：公園裡幾條沒接到馬路的小徑，改從旁邊的馬路走草地過去
  let main = 0, m = 0, id = 0; for (const n of node.values()) { if (n.k) continue; n.k = ++id; let c = 0; for (const l = [n]; l.length; c++) for (const q of l.pop().to) if (!q.n.k) { q.n.k = id; l.push(q.n); } if (c > m) { m = c; main = id; } }
  return { near, at, on: s => at(...s.a).k === main };
}
const close = (g, x, y, r, ban) => { let best = null; for (const s of g.near(x - r, y - r, x + r, y + r)) { if (!g.on(s)) continue; const q = onSeg(x, y, s.a, s.b); if (q.d <= r && (!best || q.d < best.d) && !ban(q.x, q.y)) best = { ...q, s }; } return best; };
/** 兩點之間每一小步都能走才算通：公園、建築旁邊有很窄的縫，只查頭尾會直接跨過去，人卻走不過 */
const walkable = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 4; s < d; s += 4) if (!street(a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d)) return false; return true; };
/** 接上路網：人就在路上直接接；在公園草地或沒接到馬路的小徑上，就一步步找最近的出口。out 是走過去的轉折點 */
function snap(g, x, y, ban) {
  const q = close(g, x, y, 46, ban); if (q) return { ...q, out: [] }; const Z = 24, o = street(x, y) ? { x, y } : toRoad(x, y); if (!o) return null;
  const cx = Math.round(o.x / Z), cy = Math.round(o.y / Z), id = (i, j) => (i + 9000) * 20000 + j + 9000, from = new Map([[id(cx, cy), null]]), todo = [[cx, cy]];
  for (let h = 0; h < todo.length && h < 60000; h++) { const c = todo[h], [i, j] = c, e = h && close(g, i * Z, j * Z, 20, ban); if (e) { const l = [[e.x, e.y]]; for (let n = c; n; n = from.get(id(...n))) l.push([n[0] * Z, n[1] * Z]); return { ...e, out: ease([o.x, o.y], l.reverse().slice(1)) }; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, k = id(u, v); if (from.has(k) || !street(u * Z, v * Z) || ban(u * Z, v * Z) || !walkable(h ? [i * Z, j * Z] : [o.x, o.y], [u * Z, v * Z])) continue; from.set(k, c); todo.push([u, v]); } }
  { const e = close(g, x, y, 700, ban); return e && { ...e, out: [] }; }   // 被圍住、接不到馬路的地方：改到最近的馬路上
}
/** 拉直：看得到的下一點直接走過去 */
function ease(at, l) { const see = walkable, out = [at]; for (let i = 0; i < l.length;) { let k = i; for (let q = Math.min(l.length - 1, i + 80); q > i; q--) if (see(at, l[q])) { k = q; break; } out.push(at = l[k]); i = k + 1; } return out; }
/** 這一點左右在路網上的鄰居：同一段路上前後兩個交會點 */
const doors = (g, q) => { const l = [[0, ...q.s.a], ...q.s.cut, [1, ...q.s.b]].sort((a, b) => a[0] - b[0]); let i = l.findIndex(v => v[0] >= q.t); if (i < 1) i = 1; return [l[i - 1], l[i]].map(v => ({ n: g.at(v[1], v[2]), d: Math.hypot(v[1] - q.x, v[2] - q.y) })); };
class Heap { constructor() { this.l = []; } push(v) { const l = this.l; let i = l.push(v) - 1; while (i) { const p = i - 1 >> 1; if (l[p][0] <= l[i][0]) break; [l[p], l[i]] = [l[i], l[p]]; i = p; } } pop() { const l = this.l, top = l[0], e = l.pop(); if (l.length) { l[0] = e; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= l.length) break; if (c + 1 < l.length && l[c + 1][0] < l[c][0]) c++; if (l[i][0] <= l[c][0]) break; [l[c], l[i]] = [l[i], l[c]]; i = c; } } return top; } }
const clearWay = (a, b, ban) => { const n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 160); for (let i = 1; i <= n; i++) if (ban(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
/** 沿著馬路從 a 到 b 的轉折點（含終點）；走不到就是 null。fog(x, y) 是還沒開放的地方 */
export function find(a, b, fog = () => false) {
  const g = net ||= build(), ban = (x, y) => fog(x, y) || edge(x, y) > -30, s = snap(g, a.x, a.y, ban), e = snap(g, b.x, b.y, ban); if (!s || !e) return null; const out = [...s.out], tail = () => [...out, ...[...e.out].reverse()].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 2);
  if (s.s === e.s && clearWay(s, e, ban)) { out.push([s.x, s.y], [e.x, e.y]); return tail(); }
  const cost = new Map(), from = new Map(), open = new Heap(), goal = new Map(doors(g, e).map(q => [q.n, q.d])), h = n => Math.hypot(n.x - e.x, n.y - e.y); let best = null, low = Infinity;
  for (const q of doors(g, s)) if (!ban(q.n.x, q.n.y) && q.d < (cost.get(q.n) ?? Infinity)) { cost.set(q.n, q.d); open.push([q.d + h(q.n), q.n]); }
  while (open.l.length) { const [f, n] = open.pop(); if (f >= low) break; const c = cost.get(n); if (f > c + h(n) + .01) continue; if (goal.has(n) && c + goal.get(n) < low && clearWay(n, e, ban)) { low = c + goal.get(n); best = n; } for (const q of n.to) { const v = c + q.d; if (v >= (cost.get(q.n) ?? Infinity) || ban(q.n.x, q.n.y) || q.d > 160 && !clearWay(n, q.n, ban)) continue; cost.set(q.n, v); from.set(q.n, n); open.push([v + h(q.n), q.n]); } }
  if (!best) return null; const l = []; for (let n = best; n; n = from.get(n)) l.unshift([n.x, n.y]); out.push([s.x, s.y], ...l, [e.x, e.y]); return tail();
}
/** 景點要站在哪裡：建築前面的路上，拿得到明信片的距離 */
export function door(i) { const q = place(i, 0); if (!q) return null; const x = q.x, y = q.y + 50; if (street(x, y)) return { x, y }; const o = toRoad(x, y); return o ? { x: o.x, y: o.y } : { x, y }; }
export const long = l => { let d = 0; for (let i = 1; i < l.length; i++) d += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return d; };
/** 整條路線：stops 是景點編號，回傳每一站的 { i, l 轉折點, d 距離 }；走不到的站 l 是 null，從前一站接著算 */
export function plan(from, stops, fog) { const out = []; let at = from; for (const i of stops) { const b = door(i), l = b && find(at, b, fog); out.push({ i, l: l && [[at.x, at.y], ...l], d: l ? long([[at.x, at.y], ...l]) : 0 }); if (l) at = { x: l.at(-1)[0], y: l.at(-1)[1] }; } return out; }
/** 沿著路線往前走 s：回傳停在哪裡 x, y、走完幾站 done、實際走了多遠 d、經過的轉折點 l */
export function along(legs, s) {
  let d = 0, x = legs[0]?.l?.[0][0], y = legs[0]?.l?.[0][1], done = 0; const l = x === undefined ? [] : [[Math.round(x), Math.round(y)]], add = () => l.push([Math.round(x), Math.round(y)]);
  for (const g of legs) { if (!g.l) { done++; continue; } for (let i = 1; i < g.l.length; i++) { const [u, v] = g.l[i], n = Math.hypot(u - x, v - y); if (d + n > s) { const k = (s - d) / n; x += (u - x) * k; y += (v - y) * k; add(); return { x, y, done, d: s, l }; } d += n; x = u; y = v; add(); } done++; } return { x, y, done, d, l };
}
