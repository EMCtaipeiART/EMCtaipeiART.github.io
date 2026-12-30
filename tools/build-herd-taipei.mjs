// 把午餐地圖（map.emc-art.com）的 atlas.json（OpenStreetMap 資料）整理成走春牧羊的台北地圖 newyear/herd-taipei.js。
// 用法：node tools/build-herd-taipei.mjs <atlas.json 路徑>。同一份輸入每次產生的結果相同；正式開放後景點清單固定在 herd-places.json。
import fs from 'node:fs';
const src = process.argv[2]; if (!src) { console.error('用法：node tools/build-herd-taipei.mjs <atlas.json>'); process.exit(1); }
const F = JSON.parse(fs.readFileSync(src)).features, LA = 25.0571965, LO = 121.5457264, U = 11, OX = 30600, OY = 30300, KX = 111320 * Math.cos(LA * Math.PI / 180), KY = 110900;
const xy = p => [OX + (p[1] - LO) * KX * U, OY - (p[0] - LA) * KY * U], at = (mx, my) => [OX + mx * U, OY - my * U];   // at：離辦公室往東、往北幾公尺
const BOX = [...at(-2170, 2290), ...at(2230, -2110)].map(Math.round), inBox = ([x, y], m = 0) => x > BOX[0] - m && x < BOX[2] + m && y > BOX[1] - m && y < BOX[3] + m;
/* 折線簡化 */
function thin(p, e) { if (p.length < 3) return p; const a = p[0], b = p.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const t = L ? Math.max(0, Math.min(1, ((p[i][0] - a[0]) * dx + (p[i][1] - a[1]) * dy) / L)) : 0, d = Math.hypot(a[0] + dx * t - p[i][0], a[1] + dy * t - p[i][1]); if (d > m) { m = d; k = i; } } return m > e ? [...thin(p.slice(0, k + 1), e), ...thin(p.slice(k), e).slice(1)] : [a, b]; }
const ring = (p, e) => { const q = p.slice(0, -1); let k = 0, m = 0; q.forEach((v, i) => { const d = Math.hypot(v[0] - q[0][0], v[1] - q[0][1]); if (d > m) { m = d; k = i; } }); return [...thin(q.slice(0, k + 1), e), ...thin([...q.slice(k), q[0]], e).slice(1, -1)]; };
const area = p => Math.abs(p.reduce((a, q, i) => { const b = p[(i + 1) % p.length]; return a + q[0] * b[1] - b[0] * q[1]; }, 0) / 2);
const names = [], nameOf = n => { if (!n) return -1; let i = names.indexOf(n); if (i < 0) i = names.push(n) - 1; return i; };
/* 路：h 是半寬，只分三種：大馬路、一般道路、巷弄。同一條路的雙向車道合成一條中線，太密的巷弄只留一部分；高架、匝道、弄、沒有名字的不畫 */
const BIG = 112, MIDDLE = 64, LANE = 34, H = { primary: BIG, secondary: BIG, tertiary: MIDDLE, residential: LANE, unclassified: LANE, living_street: LANE, pedestrian: LANE }, len = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), HOMELANE = '復興北路231巷';
const near = (x, y, p) => { let m = 1e9, r = null; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L / L)), X = a[0] + dx * t, Y = a[1] + dy * t, d = Math.hypot(X - x, Y - y); if (d < m) { m = d; r = { d, x: X, y: Y, a: [dx / L, dy / L] }; } } return r; };
/** 同名的路段頭尾相接，順著方向串成長線 */
function chain(l) {
  l = l.map(p => [...p]); const turn = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1); };
  for (;;) { let best = null; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) if (i !== j) for (const r of [0, 1]) for (const q of [0, 1]) { const a = r ? [...l[i]].reverse() : l[i], b = q ? [...l[j]].reverse() : l[j]; if (Math.hypot(a.at(-1)[0] - b[0][0], a.at(-1)[1] - b[0][1]) > 6) continue; const c = turn(a.at(-2), b[0], b[1]); if (c > .75 && (!best || c > best.c)) best = { c, i, j, p: [...a, ...b.slice(1)] }; } if (!best) return l; l = l.filter((_, k) => k !== best.i && k !== best.j).concat([best.p]); }
}
const even = p => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 60)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const raw = new Map(); for (const f of F) { if (f.type !== 'road' || !H[f.kind] || f.path.length < 2 || !f.name || /弄|高架|快速|匝道|地下道|隧道/.test(f.name)) continue; const p = f.path.map(xy); if (!p.some(q => inBox(q, 200))) continue; const o = raw.get(f.name) || { n: f.name, h: 0, l: [], k: {} }; o.l.push(p); o.k[H[f.kind]] = (o.k[H[f.kind]] || 0) + len(p); raw.set(f.name, o); }
const roads = [], wayOf = o => Number(Object.entries(o.k).sort((a, b) => b[1] - a[1])[0][0]);
for (const o of raw.values()) { o.h = wayOf(o); o.l = chain(o.l).sort((a, b) => len(b) - len(a)); }
const order = [...raw.values()].sort((a, b) => (b.n === HOMELANE) - (a.n === HOMELANE) || b.h - a.h || /巷/.test(a.n) - /巷/.test(b.n) || len(b.l[0]) - len(a.l[0]) || (a.n < b.n ? -1 : 1));
for (const o of order) for (const way of o.l) {
  const p = even(way), dir = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  // 旁邊已經有同方向的路就不再畫：同名的是對向車道，巷弄要隔遠一點
  const taken = p.map((q, i) => { const v = dir(i); for (const r of roads) { const c = near(q[0], q[1], r.p); if (c && Math.abs(c.a[0] * v[0] + c.a[1] * v[1]) > .8 && c.d < (r.n === o.n ? 620 : r.h + o.h + (o.n === HOMELANE ? 0 : o.h === LANE ? 480 : 110))) return true; } return false; });
  for (let i = 0; i < p.length;) { if (taken[i]) { i++; continue; } let j = i; while (j < p.length && !taken[j]) j++; let q = p.slice(i, j); i = j; if (len(q) < (o.n === HOMELANE ? 0 : o.h === LANE ? 700 : 400)) continue;
    if (o.h > LANE) { const twin = o.l.filter(w => w !== way), mv = q.map((v, k) => { const d = dir(p.indexOf(v)); let s = 0; for (const w of twin) { const c = near(v[0], v[1], w); if (c.d < 620 && c.d > 20 && Math.abs(c.a[0] * d[0] + c.a[1] * d[1]) > .8 && Math.abs((c.x - v[0]) * d[0] + (c.y - v[1]) * d[1]) < 30) { const e = (c.x - v[0]) * -d[1] + (c.y - v[1]) * d[0]; if (Math.abs(e) > Math.abs(s)) s = e; } } return s / 2; }); q = q.map((v, k) => { let a = 0, n = 0; for (let e = -9; e < 10; e++) if (mv[k + e] !== undefined) { a += mv[k + e]; n++; } const d = dir(p.indexOf(v)); return [v[0] - d[1] * a / n, v[1] + d[0] * a / n]; }); }
    roads.push({ h: o.h, n: o.n, p: thin(q, o.h > LANE ? 26 : 16) }); }
}
// 同一條路中間的缺口補起來
for (const a of roads) for (const b of roads) if (a !== b && a.n.replace(/[一二三四五六七八九十]段$/, '') === b.n.replace(/[一二三四五六七八九十]段$/, '')) for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const u = i ? a.p.at(-1) : a.p[0], v = j ? b.p.at(-1) : b.p[0], w = i ? a.p.at(-2) : a.p[1], L = Math.hypot(v[0] - u[0], v[1] - u[1]), K = Math.hypot(u[0] - w[0], u[1] - w[1]) || 1; if (L > 8 && L < 900 && ((v[0] - u[0]) * (u[0] - w[0]) + (v[1] - u[1]) * (u[1] - w[1])) / L / K > .8) { if (i) a.p.push([...v]); else a.p.unshift([...v]); } }
// 畫出來和走起來全部同寬；c 留著原本的等級（分顏色、分大馬路旁和巷弄）
const WIDE = 46; for (const r of roads) { r.c = r.h; r.h = WIDE; }
// 斷掉的路口接起來
for (const r of roads) for (const e of [0, 1]) { const q = e ? r.p.at(-1) : r.p[0]; if (!inBox(q, -40)) continue; let best = null; for (const o of roads) { if (o === r) continue; const c = near(q[0], q[1], o.p); if (!best || c.d - o.h < best.g) best = { ...c, g: c.d - o.h }; } if (best && best.g > -10 && best.d < 760) { if (e) r.p.push([best.x, best.y]); else r.p.unshift([best.x, best.y]); } }
for (let n = 0; n < 3; n++) for (let i = roads.length; i--;) { const r = roads[i]; if (r.c > LANE || r.n === HOMELANE) continue; const loose = [r.p[0], r.p.at(-1)].filter(q => inBox(q, -40) && !roads.some(o => o !== r && near(q[0], q[1], o.p).d < o.h + 20)).length; if (loose === 2 || loose && len(r.p) < 1100) roads.splice(i, 1); }
// 人物只能走在路上，所以每條路都要連得到辦公室：連不到的接到最近的路，太遠就不畫
const reach = r => r.bb ||= [Math.min(...r.p.map(q => q[0])) - 120, Math.min(...r.p.map(q => q[1])) - 120, Math.max(...r.p.map(q => q[0])) + 120, Math.max(...r.p.map(q => q[1])) + 120], apart = (a, b) => { const u = reach(a), v = reach(b); return u[0] > v[2] || v[0] > u[2] || u[1] > v[3] || v[1] > u[3]; };
const joined = (a, b) => !apart(a, b) && (even(a.p).some(q => near(q[0], q[1], b.p).d < a.h + b.h - 26) || even(b.p).some(q => near(q[0], q[1], a.p).d < a.h + b.h - 26));
for (let n = 0; n < 60; n++) {
  const on = new Set(roads.filter(r => r.n === HOMELANE).slice(0, 1)), todo = [...on]; while (todo.length) { const a = todo.pop(); for (const b of roads) if (!on.has(b) && joined(a, b)) { on.add(b); todo.push(b); } }
  const off = roads.filter(r => !on.has(r)); if (!off.length) break; let best = null; for (const r of off) for (const e of [0, 1]) { const q = e ? r.p.at(-1) : r.p[0]; for (const o of on) { const c = near(q[0], q[1], o.p); if (!best || c.d < best.d) best = { ...c, r, e }; } }
  if (best.d < 1500) { best.r.bb = null; if (best.e) best.r.p.push([best.x, best.y]); else best.r.p.unshift([best.x, best.y]); } else for (const r of off) roads.splice(roads.indexOf(r), 1);
}
roads.push({ h: 210, c: 210, n: '松山機場跑道', p: [at(-640, 1385), at(1900, 1330)] });
const waters = F.filter(f => f.type === 'water' && f.path.length > 1).map(f => { const p = f.path.map(xy), shut = f.path.length > 3 && f.path[0] + '' === f.path.at(-1) + ''; if (!shut) { if (!['基隆河', ''].includes(f.name)) return null; return { h: f.name ? 620 : 62, p: thin(p, 20) }; } return { h: 0, p: ring(p, 10) }; }).filter(w => w && w.p.some(q => inBox(q, 900)) && (w.h || area(w.p) > 90000));
const parks = F.filter(f => f.type === 'park' && f.path.length > 3 && !/球場|練習場|游泳/.test(f.name || '')).map(f => ({ n: f.name || '', p: ring(f.path.map(xy), 14) })).filter(w => w.p.length > 2 && w.p.some(q => inBox(q)) && area(w.p) > 160000);
// 公園草地可以走進去：離馬路遠的開一條小路通到公園，太遠或隔著水就不畫這座公園
const holds = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const soaked = (x, y, m) => waters.some(w => { const d = near(x, y, w.h ? w.p : [...w.p, w.p[0]]).d; return w.h ? d < w.h + m : d < m || holds(x, y, w.p); });
for (let i = parks.length; i--;) { const p = parks[i], l = []; for (const q of even([...p.p, p.p[0]])) { if (!inBox(q, -60)) continue; let b = null; for (const r of roads) { if (r.h > 200) continue; const c = near(q[0], q[1], r.p); if (inBox([c.x, c.y], -60) && (!b || c.d < b.d)) b = { d: c.d, q, c }; } if (b && b.d < 1700) l.push(b); }
  const ways = []; for (const { d, q, c } of l.sort((a, b) => a.d - b.d)) { if (ways.some(w => Math.hypot(w.q[0] - q[0], w.q[1] - q[1]) < 3500) || soaked(q[0], q[1], 60)) continue; let dry = true; for (let s = 0; s < d && dry; s += 30) dry = !soaked(c.x + (q[0] - c.x) * s / d, c.y + (q[1] - c.y) * s / d, 20); if (dry) ways.push({ d, q, c }); }   // 大公園每隔一段開一個入口
  if (!ways.length) { parks.splice(i, 1); continue; } for (const { d, q, c } of ways) if (d >= 125) roads.push({ h: WIDE, c: LANE, n: '', p: [[c.x, c.y], [q[0], q[1]]] }); }
/* 查詢 */
const segGap = (x, y, p, shut) => { let m = 1e9; for (let i = shut ? 0 : 1; i < p.length; i++) { const a = p[(i || p.length) - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return m; };
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const bb = (o, m) => { const X = o.p.map(q => q[0]), Y = o.p.map(q => q[1]); return [Math.min(...X) - m, Math.min(...Y) - m, Math.max(...X) + m, Math.max(...Y) + m]; };
const G = 600, grid = l => { const g = new Map(); for (const o of l) { const b = bb(o, (o.h || 0) + 500); for (let j = Math.floor(b[1] / G); j <= b[3] / G; j++) for (let i = Math.floor(b[0] / G); i <= b[2] / G; i++) { const k = i + ',' + j; if (!g.has(k)) g.set(k, []); g.get(k).push(o); } } return (x, y) => g.get(Math.floor(x / G) + ',' + Math.floor(y / G)) || []; };
const nearR = grid(roads), nearW = grid(waters), nearP = grid(parks);
const road = (x, y) => { let m = 500; for (const r of nearR(x, y)) m = Math.min(m, segGap(x, y, r.p) - r.h); return m; }, wet = (x, y) => { let m = 500; for (const w of nearW(x, y)) m = Math.min(m, w.h ? segGap(x, y, w.p) - w.h : (inside(x, y, w.p) ? -1 : 1) * segGap(x, y, w.p, 1)); return m; }, park = (x, y) => nearP(x, y).find(p => inside(x, y, p.p));
/* 擺景點：正面朝南，不壓路、不擋到北邊的路、彼此不重疊 */
const put = [], cell = new Map(), ck = (x, y) => Math.floor(x / 600) + ',' + Math.floor(y / 600), clash = (x, y, w, h, k) => { const i = Math.floor(x / 600), j = Math.floor(y / 600); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (const o of cell.get(i + a + ',' + (j + b)) || []) if (Math.abs(o.x - x) < (o.w + w) / 2 * 1.02 && y - h * (o.k ? 1 : .8) < o.y + (o.k ? 175 : 34) && o.y - o.h * .8 < y + (k ? 175 : 34)) return true; return false; };
/** 門口（建築前面一點）離走得到的路多遠 */
let porch = 70; const door = (x, y) => { let m = 500; for (const r of nearR(x, y)) if (r.h < 200) m = Math.min(m, segGap(x, y + 50, r.p) - r.h); return m; };
const fits = (x, y, w, h, s = 0, k = '') => { if (!inBox([x, y], -120)) return false; for (const u of [-.46, -.23, 0, .23, .46]) { if (road(x + w * u, y + 6) < 4 || road(x + w * u, y - 30) < 4 || road(x + w * u, y - h * .4) < 4 || road(x + w * u, y - h * .7) < 0 || road(x + w * u, y - h - 8) < -12 - s || wet(x + w * u, y) < 40 || wet(x + w * u, y - 110) < 40) return false; } return door(x, y) < porch && !clash(x, y, w, h, k); };
const add = o => { put.push(o); const k = ck(o.x, o.y); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(o); return o; };
const seek = (x, y, w, h, far, s, k) => { for (let r = 0; r <= far; r += 45) for (let a = 0; a < (r ? 16 : 1); a++) { const X = Math.round(x + Math.cos(a * .3927) * r), Y = Math.round(y + Math.sin(a * .3927) * r); if (fits(X, Y, w, h, s, k)) return [X, Y]; } return null; };
/* 景點 */
const SIZE = { office: [330, 330], arena: [430, 290], airport: [450, 300], xing: [390, 300], mrt: [360, 300], night: [330, 290], creative: [400, 330], mall: [360, 330], temple: [310, 280], market: [300, 250], farm: [320, 260], street: [310, 255], tea: [270, 250], gate: [280, 260] }, places = [];
const spot = (k, n, x, y, far = 700) => { const [w, h] = SIZE[k], q = seek(x, y, w, h, far, 60, k); if (!q) return false; add({ x: q[0], y: q[1], w: w + 40, h, k: 'place' }); places.push({ k, n, x: q[0], y: q[1] }); return true; };
// 起點：辦公室門口的巷子
const lane = roads.filter(r => r.n === '復興北路231巷'); let start = null, best = 1e9; for (const r of lane) for (let i = 1; i < r.p.length; i++) for (let t = 0; t <= 1; t += .02) { const x = r.p[i - 1][0] + (r.p[i][0] - r.p[i - 1][0]) * t, y = r.p[i - 1][1] + (r.p[i][1] - r.p[i - 1][1]) * t, d = Math.hypot(x - OX, y - OY); if (d < best) { best = d; start = [Math.round(x), Math.round(y)]; } }
// 景點的順序和名字固定（明信片、大花的紀錄靠它），清單在 tools/herd-places.json；壓到路的往旁邊挪
for (const [k, n, x, y] of JSON.parse(fs.readFileSync(new URL('./herd-places.json', import.meta.url)))) { porch = 70; if (spot(k, n, x, y, 1500)) continue; porch = 150; if (!spot(k, n, x, y, 5000)) throw new Error('放不下 ' + n); }
/* 路名：畫在路面上，同名的隔遠一點 */
const signs = [], by = new Map(); for (const r of roads.filter(r => r.n && r.h).sort((a, b) => b.h - a.h)) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < r.n.length * 24 + 40) continue; const x = Math.round((a[0] + b[0]) / 2), y = Math.round((a[1] + b[1]) / 2); if (!inBox([x, y]) || (by.get(r.n) || []).some(q => Math.hypot(q[0] - x, q[1] - y) < (r.h > 60 ? 1700 : 1500)) || signs.some(q => Math.abs(q[1] - x) < 260 && Math.abs(q[2] - y) < 200)) continue; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang <= -Math.PI / 2) ang += Math.PI; signs.push([nameOf(r.n), x, y, Math.round(ang * 100) + 200]); by.set(r.n, [...(by.get(r.n) || []), [x, y]]); }
/* 壓縮：差值、之字形、可見字元 */
const enc = l => l.map(v => { v = Math.round(v); let n = v < 0 ? -v * 2 - 1 : v * 2, s = ''; while (n >= 32) { s += String.fromCharCode((32 | n & 31) + 48); n = Math.floor(n / 32); } return s + String.fromCharCode(n + 48); }).join('');
const line = p => { let a = 0, b = 0; const o = [p.length]; for (const q of p) { const x = Math.round(q[0]), y = Math.round(q[1]); o.push(x - a, y - b); a = x; b = y; } return o; };
const out = { box: BOX, start, names: null, roads: enc(roads.flatMap(r => [r.c, nameOf(r.n), ...line(r.p)])), waters: enc(waters.flatMap(r => [r.h, ...line(r.p)])), parks: enc(parks.flatMap(r => [nameOf(r.n), ...line(r.p)])), signs: enc(signs.flat()), places: places.map(p => [p.k, p.n, p.x, p.y]) }; out.names = names.join('|');
fs.writeFileSync(new URL('../newyear/herd-taipei.js', import.meta.url), `// 由 tools/build-herd-taipei.mjs 產生，不要手改。街道資料 © OpenStreetMap 貢獻者（ODbL），2026-10-02 擷取。\nexport default ${JSON.stringify(out)};\n`);
const d = (p, r) => p.filter(q => Math.hypot(q.x - start[0], q.y - start[1]) < r).length; console.log({ start, box: BOX, roads: roads.length, waters: waters.length, parks: parks.length, signs: signs.length, places: places.length, near: [4500, 7500, 11000].map(r => d(places, r)), kinds: places.reduce((a, p) => (a[p.k] = (a[p.k] || 0) + 1, a), {}), kb: fs.statSync(new URL('../newyear/herd-taipei.js', import.meta.url)).size / 1024 | 0 });
