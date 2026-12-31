// 走春牧羊導航的檢查：node newyear/herd-nav-test.mjs
import assert from 'node:assert/strict';
import * as R from './herd-rules.js'; import * as M from './herd-map.js?v=60'; import * as N from './herd-nav.js'; import CITY from './city/all.js';
const S = { x: M.START.x, y: M.START.y + 60 }, near = N.find(S, N.door(M.SPOTS.find(q => q.n === '小巨蛋').i)); assert(near?.length > 2, '只有起點那塊地圖也找得到路');
for (const [k, d] of Object.entries(CITY)) M.addTile(k, d);
let miss = 0, off = 0, all = 0; for (const q of M.SPOTS) { const l = N.find(S, N.door(q.i)); if (!l) { miss++; continue; } let p = [S.x, S.y]; for (const v of l) { const d = Math.hypot(v[0] - p[0], v[1] - p[1]); for (let s = 0; s < d; s += 60) { all++; if (!M.street(p[0] + (v[0] - p[0]) * s / d, p[1] + (v[1] - p[1]) * s / d)) off++; } p = v; } assert(Math.hypot(p[0] - q.x, p[1] - q.y - 50) < R.CARD_NEAR, `${q.n}：到了要拿得到明信片`); }
assert.equal(miss, 0, '全部開放時每個景點都走得到'); assert(off < all / 10000, `路線要在路面或草地上（${off}/${all}）`);
for (const a of [0, 3, 6, 8]) { const fog = (x, y) => R.fogAt(x, y, R.AREAS[a].r) > -150; let n = 0, bad = 0; for (const q of M.SPOTS) { if (fog(q.x, q.y)) continue; n++; const l = N.find(S, N.door(q.i), fog); if (!l) bad++; else for (const v of l) assert(!fog(...v), '不穿過霧'); } assert(bad <= Math.max(1, n * .03), `第 ${a} 區走不到的太多 ${bad}/${n}`); }
{ const l = ['小巨蛋', '行天宮', '福安宮'].map(n => M.SPOTS.find(q => q.n === n).i), g = N.plan(S, l), sum = g.reduce((a, q) => a + q.d, 0); assert.equal(N.along(g, 0).done, 0); const h = N.along(g, g[0].d + 10); assert.equal(h.done, 1); assert.equal(Math.round(h.d), Math.round(g[0].d + 10)); const e = N.along(g, 1e12); assert.equal(e.done, 3); assert(Math.abs(e.d - sum) < 1); assert(Math.hypot(e.x - N.door(l[2]).x, e.y - N.door(l[2]).y) < 60); }
console.log(`導航：${M.SPOTS.length} 個景點都走得到，路線不離開路面`);
