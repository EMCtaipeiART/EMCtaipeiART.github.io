// 走春牧羊：離線導航走過的路，照平常走路的規則補種花、澆花、撿毛球。由雲端算（worker/src/newyear-herd.ts），種花的位置和前台共用 verge()。
import * as M from './herd-map.js?v=65';
import * as R from './herd-rules.js?v=65';
/** 走幾單位種一次；離毛球多近算撿到（人物旁邊加上跟著的羊） */
export const SOW = 13; const GRAB = 110, LOOK = 55, WIDE = 330, TAU = Math.PI * 2;
/** 走過的路兩旁開花：從路邊往草地裡長，近的先開滿；公園裡種在身邊。put 種成了回 true 就停 */
export function verge(x, y, put) {
  if (M.lawn(x, y) && !M.paved(x, y)) { for (let q = 0; q < 4; q++) { const a = Math.random() * TAU, u = 18 + Math.random() * (60 + q * 45); if (put(x + Math.cos(a) * u, y + Math.sin(a) * u)) return; } return; }
  const o = M.toRoad(x, y, 170); if (!o) return; for (let q = 0; q < 3; q++) { const g = Math.random() < .5 ? 1 : -1, u = o.h + 10 + Math.random() ** 1.7 * (70 + q * 60), v = (Math.random() - .5) * 60; if (put(o.X - o.ty * u * g + o.tx * v, o.Y + o.tx * u * g + o.ty * v)) return; }
}
/** 送來的路線：[[x, y], …]，格式不對就當沒有；最多留 max 這麼長 */
export function trail(v, max) {
  const l = []; let d = 0; if (!Array.isArray(v) || v.length > 8000) return l;
  for (const q of v) { if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) return []; const a = l.at(-1), n = a ? Math.hypot(q[0] - a[0], q[1] - a[1]) : 0; if (a && !n) continue; if (d + n >= max) { if (a) { const k = (max - d) / n; l.push([a[0] + (q[0] - a[0]) * k, a[1] + (q[1] - a[1]) * k]); } break; } l.push([q[0], q[1]]); d += n; } return l.length > 1 ? l : [];
}
/** 沿著路線每隔 gap 叫一次 f(x, y, 走了多遠) */
function along(l, gap, f) { let s = 0, next = gap; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next <= s + d; next += gap) { const k = (next - s) / d; f(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, next); } s += d; } }
/** 這條路會種到哪幾區的花 */
export function trailRegions(l) { const s = new Set(), z = R.CELL * R.REGION, add = (x, y) => { for (const a of [-WIDE, WIDE]) for (const b of [-WIDE, WIDE]) s.add(`${Math.floor((x + a) / z)},${Math.floor((y + b) / z)}`); }; if (l.length) add(...l[0]); along(l, 400, add); if (l.length) add(...l.at(-1)); return [...s].filter(R.regionOk); }
/** 走一遍，時間跟著路程往前走。p 進度、lands 各區的花、t0 什麼時候開始走；did(動作, 結果, 圖鑑原本幾種) 每做一件事叫一次。
 *  毛球、明信片、貨物照 p.roam 的設定。隊伍滿了，先回來的會自動收貨再派出去；還沒收的留給玩家。
 *  回傳 { n 種了幾朵, w 澆花加幾朵, b 撿到的毛球, full 籃子滿了沒撿的, c 明信片 [哪張, 新的嗎], s 派去搬的貨, k 自動收的貨, gold、cake 收到的, sown 各區新種幾朵, touched 有變的區 } */
export function trekOver(p, l, lands, t0, now, fog = (x, y) => false, did = (a, r, was) => {}) {
  const out = { n: 0, w: 0, b: {}, full: 0, c: [], s: {}, k: {}, gold: 0, cake: 0, sown: {}, touched: new Set() }, f = R.flockOf(p), flock = f.length ? f : ['white'], z = R.CELL / R.SIDE, met = new Set(), set = R.roamOf(p); let ok = false;
  const put = (x, y, breed) => {
    const gi = Math.floor(x / R.CELL), gj = Math.floor(y / R.CELL), q = Math.floor((y - gj * R.CELL) / z) * R.SIDE + Math.floor((x - gi * R.CELL) / z), k = R.regionOf(gi, gj), i = R.indexOf(gi, gj), g = lands[k]; if (!g) return false;
    const v = g.c[i] || R.EMPTY; if (v[q] === '.') { const e = R.bed(gi, gj, q); if (!R.soil(e.x, e.y) || fog(e.x, e.y) || M.roadGap(e.x, e.y, M.roads(e.x, e.y, e.x, e.y)) < M.ROAD + 5) return false; g.c[i] = v.slice(0, q) + R.KINDCHAR[R.kindOf(breed, x, y, Math.random())] + v.slice(q + 1); if (v === R.EMPTY) R.pour(p, k, i, 0, now); else pour(k, i, v, g); R.refresh(g, i, now, true); p.blooms++; out.n++; out.sown[k] = (out.sown[k] || 0) + 1; out.touched.add(k); return true; }
    pour(k, i, v, g); return false;
  };
  const pour = (k, i, v, g) => { if (R.soaked(p, k, i, now)) return; out.w += R.pour(p, k, i, R.bloomsIn(v), now); if (R.refresh(g, i, now)) out.touched.add(k); };
  const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; }, make = (a, at) => { const was = p.seen.length, r = R.act(p, a, at); if (!r.error) did(a, r, was); return r; };
  const pick = (x, y, at) => { const slot = R.slotAt(at); for (let j = Math.floor((y - GRAB) / R.GRID); j <= (y + GRAB) / R.GRID; j++) for (let i = Math.floor((x - GRAB) / R.GRID); i <= (x + GRAB) / R.GRID; i++) { const b = R.ball(i, j, slot); if (!b || R.BREEDS[b.b].tier < set.ball || met.has(b.id) || p.got.includes(b.id) || fog(b.x, b.y) || Math.hypot(b.x - x, b.y - y) > GRAB) continue; met.add(b.id); if (!R.roomFor(p, b.b)) out.full++; else if (!make({ k: 'pick', id: b.id }, at).error) add(out.b, b.b); } };
  const post = (x, y, at) => { const n = R.CARD_NEAR - 20; for (const q of M.places(x - n, y - n - 50, x + n, y + n)) { const b = R.cardAt(q.i, q.j, at); if (!b || Math.hypot(b.x - x, b.y - y) > n || fog(b.x, b.y) || set.card === 'new' && b.c in R.cardsOf(p)) continue; const r = make({ k: 'card', id: `${q.i},${q.j}` }, at); if (!r.error) { out.c.push([r.c, r.fresh ? 1 : 0]); out.cake += r.cake; } } };
  const claim = at => { for (const q of R.tripsOf(p).filter(v => R.back(v, at))) { const r = make({ k: 'claim', id: q.id }, at); if (r.error) continue; add(out.k, r.c); out.gold += r.gold; out.cake += r.cake; for (const b of r.balls) add(out.b, b); if (r.card) out.c.push([r.card, 1]); } };
  const haul = (x, y, at) => { for (const b of R.cargos(x - R.NEAR, y - R.NEAR, x + R.NEAR, y + R.NEAR, R.slotAt(at), p.took || [], R.haulLv(p))) { if (Math.hypot(b.x - x, b.y - y) > R.NEAR || fog(b.x, b.y) || !R.wants(set, b.c)) continue; if (R.tripsOf(p).length >= R.teamsOf(p) || !R.canCarry(R.flockOf(p), b.c)) claim(at); if (R.tripsOf(p).length >= R.teamsOf(p) || !R.canCarry(R.flockOf(p), b.c)) continue; if (!make({ k: 'send', id: b.id, t: R.bestTeam(p, b.c) }, at).error) add(out.s, b.c); } };
  let last = -1e9; along(l, SOW, (x, y, s) => {
    if (s - last >= LOOK) { last = s; ok = M.open(x, y) && !fog(x, y); const at = Math.min(now, Math.round(t0 + s / R.SPEED * 1000)); R.today(p, at); if (ok) { pick(x, y, at); if (set.card !== 'off') post(x, y, at); if (!set.load || set.load.length) haul(x, y, at); } }
    if (ok) verge(x, y, (a, b) => put(a, b, flock[Math.random() * flock.length | 0]));
  });
  return out;
}
