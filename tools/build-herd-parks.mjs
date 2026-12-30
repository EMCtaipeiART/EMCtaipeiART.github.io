// 算出每座公園的花田資料（newyear/herd-parks.js）：名字、立牌的位置、最多種得下幾朵花。
// 先跑 build-herd-city.mjs，再跑這支：node tools/build-herd-parks.mjs。公園的順序固定（花田紀錄靠它）。
// 舊地圖的公園已經上線，herd-parks.js 不再重算；這支只算外圍市區的公園，寫進 herd-city.js 的 fields。
import fs from 'node:fs';
import OLD from '../newyear/herd-parks.js';
import CITY from '../newyear/herd-city.js';
import TILES from '../newyear/city/all.js';
import { bed, CELL, FULL, soil, World as M } from '../newyear/herd-rules.js';
const segs = (x, y, p) => { let m = 1e9; for (let i = 0; i < p.length; i++) { const a = p[(i || p.length) - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return m; };
for (const k in TILES) M.addTile(k, TILES[k]);
const used = new Map(); for (const [n] of OLD) used.set(n, 1); const out = M.PARKS.slice(OLD.length).map((g, k) => { const i = k + OLD.length;
  const X = g.p.map(q => q[0]), Y = g.p.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); let cap = 0, sx = 0, sy = 0;
  for (let j = Math.floor(y0 / CELL); j <= y1 / CELL; j++) for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let s = 0; s < FULL; s++) { const q = bed(a, j, s); if (M.parkAt(q.x, q.y) === i && soil(q.x, q.y) && M.lawn(q.x, q.y) && M.roadGap(q.x, q.y, M.roads(q.x, q.y, q.x, q.y)) >= M.ROAD + 5) { cap++; sx += q.x; sy += q.y; } }
  sx /= cap; sy /= cap; let best = null; for (let y = y0; y <= y1; y += 40) for (let x = x0; x <= x1; x += 40) { if (M.parkAt(x, y) !== i || !M.lawn(x, y) || !M.lawn(x - 60, y) || !M.lawn(x + 60, y)) continue; const e = Math.min(260, segs(x, y, g.p), M.roadGap(x, y, M.roads(x - 260, y - 260, x + 260, y + 260)) - M.ROAD), near = M.places(x - 420, y - 200, x + 420, y + 460).length, v = e - Math.hypot(x - sx, y - sy) * .12 - near * 200; if (!best || v > best.v) best = { v, x: Math.round(x), y: Math.round(y) }; }
  let n = M.nameAt(g.n); if (!n) { let d = 1e9, w = ''; for (const r of M.WAYS) if (r.n >= 0 && r.c < 200) { const q = Math.min(...r.p.slice(1).map((b, k) => segs(sx, sy, [r.p[k], b]))); if (q < d) { d = q; w = M.nameAt(r.n); } } n = w.replace(/[一二三四五六七八九十]段/, '') + '旁的公園'; }
  if (used.has(n)) { used.set(n, used.get(n) + 1); n += ` ${used.get(n)}`; } else used.set(n, 1); return best && cap ? [n, best.x, best.y, cap] : [n, Math.round(sx) || 0, Math.round(sy) || 0, 0];
});
{ const f = new URL('../newyear/herd-city.js', import.meta.url), note = fs.readFileSync(f, 'utf8').split('\n')[0]; fs.writeFileSync(f, `${note}\nexport default ${JSON.stringify({ ...CITY, fields: out })};\n`); }
const c = out.map(q => q[3]).sort((a, b) => a - b); console.log(out.length, 'min', c[0], 'mid', c[c.length >> 1], 'max', c.at(-1), 'sum', c.reduce((a, b) => a + b, 0), 'none', c.filter(v => !v).length); console.log(out.map(q => q[0] + ':' + q[3]).join(' '));
