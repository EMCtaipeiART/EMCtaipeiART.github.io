// 走春牧羊（試走版）：手指帶路、羊群跟隨、走過開花。地圖規則在 herd-map.js；這裡只負責畫和走路。
import * as M from './herd-map.js?v=1';
import { image, whoAmI, atlasOf } from './who.js?v=19';
const $ = i => document.getElementById(i), cv = $('g'), c = cv.getContext('2d', { alpha: false }), ART = {}, TAU = Math.PI * 2, Q = new URLSearchParams(location.search);
const TREES = ['cherry', 'camphor', 'plum', 'kumquat', 'bamboo', 'pine', 'palm', 'azalea', 'rock', 'shrub', 'tea', 'sign'], BREED = ['white', 'plum', 'orange', 'gold'], VIEW = 410;
const files = [...M.GROUND.map(g => 'g-' + g), ...TREES.map(t => 't-' + t), ...BREED.flatMap(b => ['f', 's', 'b'].map(v => b + v)), ...Array.from({ length: 12 }, (_, i) => 'f' + i), ...Object.keys(M.PLACES), 'island'];
const RES = Math.min(1.7, Math.max(1, (devicePixelRatio || 1) * .72)), CH = 512, PX = Math.round(CH * RES), MASK = 256, G = 8, N = CH / G + 3;
const canvas = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };

/* ───── 地面：每 512 一塊，先算好存起來 ───── */
const tiles = new Map(), TILE = { grass: 380, moss: 300, path: 158, water: 420, sand: 400, snow: 460 }, pat = {}, tmp = canvas(PX, PX), tq = tmp.getContext('2d'), mk = canvas(MASK, MASK), mq = mk.getContext('2d');
function lay(q, tex, x0, y0, f, tint) {   // f(像素) 給 0～1 的濃度；把材質套上這個形狀疊到地面
  const im = mq.createImageData(MASK, MASK), d = im.data; let any = 0; for (let p = 0; p < MASK * MASK; p++) { const a = f(p); if (a > 0) { any = 1; d[p * 4 + 3] = a > 1 ? 255 : a * 255; } } if (!any) return; mq.putImageData(im, 0, 0);
  tq.setTransform(1, 0, 0, 1, 0, 0); tq.globalCompositeOperation = 'copy'; tq.imageSmoothingQuality = 'high'; tq.drawImage(mk, 0, 0, PX, PX); tq.globalCompositeOperation = 'source-in'; tq.fillStyle = tint || paint(tq, tex, x0, y0); tq.fillRect(0, 0, PX, PX); q.drawImage(tmp, 0, 0);
}
function paint(q, tex, x0, y0) { const p = pat[tex] ||= q.createPattern(ART['g-' + tex], 'repeat'), z = TILE[tex] / 512 * RES, w = TILE[tex]; p.setTransform(new DOMMatrix([z, 0, 0, z, -(x0 % w) * RES, -(y0 % w) * RES])); return p; }
/** 分段做：一塊地面拆成十幾小步，走路時每格畫面只做一點，才不會頓 */
function* build(i, j) {
  const e = canvas(PX, PX), q = e.getContext('2d', { alpha: false }), x0 = i * CH, y0 = j * CH, l = M.roads(x0 - 140, y0 - 140, x0 + CH + 140, y0 + CH + 140), F = { sea: [], river: [], beach: [], cold: [], wood: [], road: [] };
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = x0 + (a - 1) * G, y = y0 + (b - 1) * G, t = M.land(x, y); F.sea.push(t.sea); F.river.push(t.river); F.beach.push(t.beach); F.cold.push(t.cold); F.wood.push(t.wood); F.road.push(Math.min(400, M.roadGap(x, y, l))); if (a === N - 1 && b % 9 === 8) yield; }
  // 粗格子算地形，細格子補邊緣的毛邊
  const s = CH / MASK, n = MASK * MASK, A = {}, W1 = new Float32Array(n), W2 = new Float32Array(n); for (const k in F) A[k] = new Float32Array(n);
  for (let v = 0, p = 0; v < MASK; v++) for (let u = 0; u < MASK; u++, p++) { const gx = (u + .5) * s / G + 1, gy = (v + .5) * s / G + 1, a = gx | 0, b = gy | 0, fx = gx - a, fy = gy - b, o = b * N + a, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy; for (const k in F) { const f = F[k]; A[k][p] = f[o] * w0 + f[o + 1] * w1 + f[o + N] * w2 + f[o + N + 1] * w3; } const x = x0 + (u + .5) * s, y = y0 + (v + .5) * s; W1[p] = M.noise(x, y, 34, 300) - .5; W2[p] = M.noise(x, y, 11, 301) - .5; if (u === MASK - 1 && v % 32 === 31) yield; }
  const rag = p => W1[p] * 16 + W2[p] * 9, wet = p => Math.max(A.river[p], A.sea[p]) + rag(p) * .5;
  q.fillStyle = paint(q, 'grass', x0, y0); q.fillRect(0, 0, PX, PX);
  yield; lay(q, 'moss', x0, y0, p => (A.wood[p] + W1[p] * .05 + W2[p] * .03) * 26 + .5);
  yield; lay(q, '', x0, y0, p => (A.cold[p] > -.03 && A.cold[p] < .06 ? .18 : 0) * (1 - Math.abs(A.cold[p] - .01) / .05), '#4a78b8');
  yield; lay(q, 'snow', x0, y0, p => (A.cold[p] + W1[p] * .045 + W2[p] * .03) * 60 + .5);
  yield; lay(q, 'sand', x0, y0, p => Math.max((A.beach[p] + rag(p) * 3) / 22 + .5, (A.river[p] + 30 + rag(p)) / 5));   // 沙灘和河岸
  // 大片明暗，讓重複的材質看不出格子
  yield; lay(q, '', x0, y0, p => { const x = x0 + (p % MASK) * s, y = y0 + (p / MASK | 0) * s; return A.cold[p] > -.01 || A.beach[p] > 0 ? 0 : (M.noise(x, y, 420, 310) - .5) * .42; }, '#2d6a1c'); yield; lay(q, '', x0, y0, p => { const x = x0 + (p % MASK) * s, y = y0 + (p / MASK | 0) * s; return A.cold[p] > -.01 ? 0 : (M.noise(x, y, 380, 311) - .52) * .42; }, '#fff6b0');
  yield; lay(q, '', x0, y0, p => (wet(p) + 9) / 7 * .42, '#7c5a26');
  yield; lay(q, 'water', x0, y0, p => wet(p) / 3);
  yield; lay(q, '', x0, y0, p => { const w = wet(p); return w > 0 && w < 16 ? (1 - Math.abs(w - 6) / 10) * .85 : 0; }, '#f4fffd'); yield; lay(q, '', x0, y0, p => Math.min(.5, (Math.max(A.river[p] - 22, A.sea[p] - 40)) / 260), '#126a9c');
  // 路：外圍一圈深色土邊、石板、內側亮面；過河的地方加橋影
  const R = M.ROAD, gap = p => A.road[p] + rag(p) * .55; yield; lay(q, '', x0, y0, p => wet(p) > -6 ? (R + 24 - A.road[p]) / 12 * .5 : 0, '#0b4668');
  yield; lay(q, '', x0, y0, p => (R + 9 - gap(p)) / 8 * .5, '#6b5423'); yield; lay(q, 'path', x0, y0, p => (R - gap(p)) / 3); yield; lay(q, '', x0, y0, p => { const g = gap(p); return g < R && g > R - 9 ? (g - R + 9) / 9 * .32 : 0; }, '#7d5a24');
  return e;
}
function makeTile(i, j, g = build(i, j)) { for (;;) { const r = g.next(); if (r.done) return r.value; } }
const queue = []; function tile(i, j, now) { const k = i + ',' + j; let e = tiles.get(k); if (e) { tiles.delete(k); tiles.set(k, e); return e; } if (now) { e = job?.k === k ? makeTile(i, j, job.g) : makeTile(i, j); if (job?.k === k) job = null; keep(k, e); return e; } if (job?.k !== k && !queue.some(q => q[2] === k)) queue.push([i, j, k]); return null; }
let job = null; function keep(k, e) { tiles.set(k, e); while (tiles.size > 14) { const o = tiles.keys().next().value, z = tiles.get(o); z.width = z.height = 0; tiles.delete(o); } }
function work(ms) { const end = performance.now() + ms; do { if (!job) { const q = queue.shift(); if (!q) return; if (tiles.has(q[2])) continue; job = { k: q[2], g: build(q[0], q[1]) }; } const r = job.g.next(); if (r.done) { keep(job.k, r.value); job = null; } } while (performance.now() < end); }

/* ───── 樹、景點：依格子快取 ───── */
const groves = new Map(); function grove(i, j) { const k = i * 9999 + j; let l = groves.get(k); if (!l) { const S = M.CELL * 6, x = i * S, y = j * S, r = M.roads(x - 160, y - 160, x + S + 160, y + S + 160), pl = M.places(x - 260, y - 100, x + S + 260, y + S + 420); l = []; for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) { const p = M.plant(i * 6 + a, j * 6 + b, r); if (p && !pl.some(o => Math.abs(p.x - o.x) < 215 && p.y > o.y - 300 && p.y < o.y + 40)) l.push(p); } groves.set(k, l); if (groves.size > 260) groves.delete(groves.keys().next().value); } return l; }

/* ───── 花：走過就種，存在格子裡 ───── */
const beds = new Map(), FL = 128; let planted = 0, colour = [0, 1, 2]; const COLOURS = [[0, 2, 9], [1, 5, 2], [4, 6, 2], [3, 7, 0], [8, 1, 6]];
function sow(x, y, t) { const l = M.land(x, y); if (l.sea > -26 || l.river > -14) return; const gi = Math.floor(x / FL), gj = Math.floor(y / FL), k = gi * 9999 + gj; let b = beds.get(k); if (!b) beds.set(k, b = []); if (b.length > 34 || b.some(f => (f.x - x) ** 2 + (f.y - y) ** 2 < 190)) return; if (M.roadGap(x, y, M.roads(x, y, x, y)) < M.ROAD - 4) return; b.push({ x, y, t, k: colour[Math.random() * colour.length | 0], z: 24 + Math.random() * 13, a: Math.random() * TAU }); planted++; }

/* ───── 牧羊人與羊群 ───── */
const me = { x: M.START.x, y: M.START.y + 60, vx: 0, vy: 0, f: 0, step: 0 }, flock = []; let atlas = null, trail = [], t = 0, cam = { x: me.x, y: me.y }, hold = null, goal = null, moved = 0; const keys = new Set();
if (Q.get('at')) { const [x, y] = Q.get('at').split(',').map(Number); cam.x = me.x = x; cam.y = me.y = y; }
for (let i = 0; i < 14; i++) flock.push({ b: BREED[[0, 1, 0, 2, 0, 3, 1, 0, 2, 0, 1, 0, 2, 3][i]], x: me.x + Math.sin(i * 2.4) * (50 + i * 6), y: me.y + 70 + Math.cos(i * 2.4) * (20 + i * 3) + i * 5, vx: 0, vy: 0, v: 'f', dir: 1, h: i * 1.7, z: .9 + (i * 7 % 5) * .05 });
for (const s of flock) if (!M.open(s.x, s.y)) { s.x = me.x; s.y = me.y; }
let W = 400, H = 800, k = 1, dpr = 1; function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = Math.max(VIEW, Math.min(620, r.width)); k = r.width / W; H = r.height / k; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); } addEventListener('resize', size);
const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }, eyeY = () => H * .54;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); hold = { p: spot(e), id: e.pointerId, t }; goal = null; $('tip').style.opacity = 0; });
cv.addEventListener('pointermove', e => { if (hold?.id === e.pointerId) hold.p = spot(e); });
const up = e => { if (hold?.id !== e.pointerId) return; if (e.type === 'pointerup' && t - hold.t < .3) goal = [cam.x + hold.p[0] - W / 2, cam.y + hold.p[1] - eyeY()]; hold = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const DIR = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }; addEventListener('keydown', e => { if (DIR[e.key]) { keys.add(e.key); $('tip').style.opacity = 0; } }); addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => { keys.clear(); hold = null; });
const near = (x, y) => { const S = M.CELL * 6, i = Math.floor(x / S), j = Math.floor(y / S), out = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (const p of grove(i + a, j + b)) if (Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < 90) out.push(p); return out; };
function blocked(x, y) { if (!M.open(x, y)) return true; for (const p of M.places(x - 180, y - 40, x + 180, y + 130)) { const w = M.PLACES[p.k][1] * .43; if (Math.abs(x - p.x) < w && y < p.y + 4 && y > p.y - 120) return true; } return false; }
function shove(o, r) { for (const p of near(o.x, o.y)) { const R = r + (p.k === 'rock' || p.k === 'azalea' || p.k === 'shrub' ? 24 : p.k === 'tea' ? 44 : 15) * p.z, dx = o.x - p.x, dy = (o.y - p.y + 6) * 1.5, d = Math.hypot(dx, dy); if (d < R && d > .01) { o.x += dx / d * (R - d); o.y += dy / d * (R - d) / 1.5; } } }
function update(dt) {
  t += dt; let dx = 0, dy = 0; for (const q of keys) { dx += DIR[q][0]; dy += DIR[q][1]; } let want = dx || dy ? 1 : 0;
  if (hold) { dx = hold.p[0] - (me.x - cam.x + W / 2); dy = hold.p[1] - (me.y - 24 - cam.y + eyeY()); const d = Math.hypot(dx, dy); want = d < 22 ? 0 : Math.min(1, .45 + d / 190); } else if (goal && !want) { dx = goal[0] - me.x; dy = goal[1] - me.y; const d = Math.hypot(dx, dy); if (d < 10) goal = null; else want = Math.min(1, .3 + d / 80); }
  const d = Math.hypot(dx, dy) || 1, V = 172 * want, e = 1 - Math.exp(-dt * 9); me.vx += (dx / d * V - me.vx) * e; me.vy += (dy / d * V - me.vy) * e;
  const ox = me.x, oy = me.y, nx = me.x + me.vx * dt, ny = me.y + me.vy * dt; if (!blocked(nx, ny)) { me.x = nx; me.y = ny; } else if (!blocked(nx, me.y)) me.x = nx; else if (!blocked(me.x, ny)) me.y = ny; else goal = null; const px = me.x, py = me.y; shove(me, 12); if (blocked(me.x, me.y)) { me.x = px; me.y = py; }
  const sp = Math.hypot(me.x - ox, me.y - oy); me.go = sp > dt * 14; if (me.go) { me.step += sp; moved += sp; const a = Math.atan2(me.vx, me.vy); me.f = (Math.round(a / (TAU / 12)) + 12) % 12; const h = trail[0]; if (!h || Math.hypot(h[0] - me.x, h[1] - me.y) > 12) { trail.unshift([me.x, me.y]); trail.length = Math.min(trail.length, 60); } }
  // 羊：跟著走過的路，彼此不擠
  flock.forEach((s, i) => {
    const n = i + .8, back = 5 + n * .62 + (i * 7 % 3), at = trail[Math.min(trail.length - 1, back | 0)] || [me.x, me.y + 90], q = trail[Math.min(trail.length - 1, back + 4 | 0)] || at, ux = at[0] - q[0], uy = at[1] - q[1], ul = Math.hypot(ux, uy) || 1, side = Math.sin(i * 2.4) * (46 + n * 4.6) + Math.sin(i * 5.1 + t * .5) * 14; let gx = at[0] - uy / ul * side, gy = at[1] + ux / ul * side * .8;
    if (!me.go && t - (s.idle || 0) > 0) { s.idle = t + 2 + Math.random() * 5; s.off = [(Math.random() - .5) * 150, (Math.random() - .5) * 100]; } if (!me.go && s.off) { gx += s.off[0]; gy += s.off[1]; }
    let ax = gx - s.x, ay = gy - s.y; const far = Math.hypot(ax, ay); if (far > 900) { s.x = gx; s.y = gy; return; } const v = far < 9 ? 0 : Math.min(me.go ? 285 : 70, far * (me.go ? 4.2 : 1.4)); ax = ax / (far || 1) * v; ay = ay / (far || 1) * v;
    for (const o of flock) if (o !== s) { const X = s.x - o.x, Y = (s.y - o.y) * 1.25, r = Math.hypot(X, Y); if (r < 58 && r > .01) { ax += X / r * (58 - r) * 5; ay += Y / r * (58 - r) * 4.5; } } { const X = s.x - me.x, Y = (s.y - me.y - 14) * 1.05, r = Math.hypot(X, Y); if (r < 74 && r > .01) { ax += X / r * (74 - r) * 6; ay += Y / r * (74 - r) * 6; } }
    s.vx += (ax - s.vx) * Math.min(1, dt * 7); s.vy += (ay - s.vy) * Math.min(1, dt * 7); const X = s.x + s.vx * dt, Y = s.y + s.vy * dt; if (!blocked(X, Y)) { s.x = X; s.y = Y; } else if (!blocked(X, s.y)) s.x = X; else if (!blocked(s.x, Y)) s.y = Y; else if (far > 260) { s.x = at[0]; s.y = at[1]; } if (far > 30) shove(s, 10);
    const w = Math.hypot(s.vx, s.vy); s.go = w > 22; if (s.go) { s.h += dt * (5 + w * .035); const ang = Math.abs(s.vy) / (Math.abs(s.vx) + .01), v = ang < 1.1 ? 's' : s.vy > 0 ? 'f' : 'b'; if (v !== s.v && t - (s.turn || 0) > .22) { s.v = v; s.turn = t; } if (Math.abs(s.vx) > 14) s.dir = s.vx > 0 ? 1 : -1; if (Math.random() < dt * 8) sow(s.x + (Math.random() - .5) * 60, s.y + (Math.random() - .5) * 34, t + Math.random() * .4); } else if (t - (s.turn || 0) > 1.2 && s.v === 'b') { s.v = 'f'; s.turn = t; }
  });
  const lead = me.go ? .32 : 0; cam.x += (me.x + me.vx * lead - cam.x) * (1 - Math.exp(-dt * 4)); cam.y += (me.y + me.vy * lead - cam.y) * (1 - Math.exp(-dt * 4));
}

/* ───── 畫 ───── */
const shade = canvas(64, 32); { const q = shade.getContext('2d'); q.scale(1, .5); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#16300a88'); g.addColorStop(.55, '#16300a55'); g.addColorStop(1, '#16300a00'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }
const small = {}; function mini(key, im, w) { return small[key + w] ||= (() => { const s = Math.min(1, w * k * dpr * 1.05 / im.width), e = canvas(Math.max(1, im.width * s | 0), Math.max(1, im.height * s | 0)), q = e.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, e.width, e.height); return e; })(); }
const petals = []; let seen = '';
function draw() {
  const X = Math.round((cam.x - W / 2) * k * dpr) / (k * dpr), Y = Math.round((cam.y - eyeY()) * k * dpr) / (k * dpr); c.setTransform(k * dpr, 0, 0, k * dpr, 0, 0); c.imageSmoothingQuality = 'high';
  const i0 = Math.floor(X / CH), i1 = Math.floor((X + W) / CH), j0 = Math.floor(Y / CH), j1 = Math.floor((Y + H) / CH); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) c.drawImage(tile(i, j, true), i * CH - X, j * CH - Y, CH + .4, CH + .4);
  // 走的方向前面先備好一塊，避免走到才算
  if (me.go) { const a = me.vx > 40 ? i1 + 1 : me.vx < -40 ? i0 - 1 : null, b = me.vy > 40 ? j1 + 1 : me.vy < -40 ? j0 - 1 : null; queue.length = 0; if (a !== null) for (let j = j0; j <= j1; j++) tile(a, j); if (b !== null) for (let i = i0; i <= i1; i++) tile(i, b); }
  const list = [], put = (y, f) => list.push([y, f]), sh = (x, y, w, h = w * .42) => c.drawImage(shade, x - w / 2, y - h / 2, w, h);
  for (let j = Math.floor((Y - 20) / FL); j <= (Y + H + 50) / FL; j++) for (let i = Math.floor((X - 30) / FL); i <= (X + W + 30) / FL; i++) for (const f of beds.get(i * 9999 + j) || []) { const a = t - f.t; if (a < 0) continue; put(f.y, () => { const g = Math.min(1, a / .5), full = a > 1.5, im = ART['f' + (full ? f.k : a > .8 ? 11 : 10)], p = full ? 1 + Math.max(0, .35 - (a - 1.5)) * Math.sin((a - 1.5) * 16) : .5 + g * .25, z = f.z * p * 1.12, h = z * im.height / im.width, e = mini('f' + (full ? f.k : a > .8 ? 11 : 10), im, 38); c.save(); c.translate(f.x - X, f.y - Y); c.transform(1, 0, Math.sin(t * 1.6 + f.a) * .05, 1, 0, 0); c.drawImage(e, -z / 2, -h, z, h); c.restore(); }); }
  const S = M.CELL * 6; for (let j = Math.floor(Y / S); j <= (Y + H + 170) / S; j++) for (let i = Math.floor((X - 90) / S); i <= (X + W + 90) / S; i++) for (const p of grove(i, j)) { if (p.x < X - 100 || p.x > X + W + 100 || p.y < Y - 20 || p.y > Y + H + 190) continue; put(p.y, () => { const im = ART['t-' + p.k], w = M.RADIUS[p.k] * p.z, h = w * im.height / im.width, x = p.x - X, y = p.y - Y; sh(x, y - 3, w * .78, w * .27); const hide = me.y < p.y && me.y > p.y - h * .85 && Math.abs(me.x - p.x) < w * .42; p.o = (p.o ?? 1) + ((hide ? .5 : 1) - (p.o ?? 1)) * .14; c.save(); c.globalAlpha = p.o; c.translate(x, y); const sway = p.k === 'rock' || p.k === 'tea' || p.k === 'sign' ? 0 : Math.sin(t * .9 + p.x) * .012; c.transform(p.flip ? -1 : 1, 0, sway, 1, 0, 0); c.drawImage(mini(p.k, im, M.RADIUS[p.k] * 1.15), -w / 2, -h + 4, w, h); c.restore(); if (p.k === 'cherry' && petals.length < 26 && Math.random() < .006) petals.push({ x: p.x + (Math.random() - .5) * w * .8, y: p.y - h * .6, a: Math.random() * 6, l: 0 }); }); }
  for (const p of M.places(X - 220, Y - 40, X + W + 220, Y + H + 420)) put(p.y - 8, () => { const im = ART[p.k], [n, w] = M.PLACES[p.k], h = w * im.height / im.width, x = p.x - X, y = p.y - Y; sh(x, y - 14, w * 1.02, w * .3); c.drawImage(mini(p.k, im, w), x - w / 2, y - h + 6, w, h); });
  for (const s of flock) put(s.y, () => { const im = ART[s.b + s.v], w = 56 * s.z, h = w * im.height / im.width, x = s.x - X, y = s.y - Y, b = s.go ? Math.abs(Math.sin(s.h)) : 0, q = s.go ? Math.sin(s.h * 2) * .04 : Math.sin(t * 2 + s.h) * .018; sh(x, y - 2, w * (.92 - b * .16), w * .32); c.save(); c.translate(x, y - b * 8); c.rotate(s.go ? Math.sin(s.h) * .06 : 0); c.scale((s.v === 's' ? s.dir : 1) * (1 - q), 1 + q); c.drawImage(mini(s.b + s.v, im, 60), -w / 2, -h, w, h); c.restore(); });
  put(me.y, () => { const x = me.x - X, y = me.y - Y, b = me.go ? Math.abs(Math.sin(me.step * .052)) * 6 : 0, z = 104; sh(x, y - 2, 54, 20); if (!atlas) return; const n = atlas.n; c.save(); c.translate(x, y - b); c.rotate(me.go ? Math.sin(me.step * .052) * .035 : 0); c.drawImage(atlas.c, atlas.s * (me.f % n), 0, atlas.s, atlas.s, -z / 2, -z * atlas.foot, z, z); c.restore(); });
  list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
  for (let i = petals.length; i--;) { const p = petals[i]; p.l += .016; p.x += Math.sin(p.a + p.l * 2) * .5 + .35; p.y += .55; if (p.l > 4) { petals.splice(i, 1); continue; } c.save(); c.globalAlpha = Math.min(1, 4 - p.l) * .9; c.translate(p.x - X, p.y - Y); c.rotate(p.a + p.l * 2); c.fillStyle = '#ffb3cf'; c.beginPath(); c.ellipse(0, 0, 4, 2.4, 0, 0, TAU); c.fill(); c.restore(); }
  if (hold) { const [x, y] = hold.p; c.strokeStyle = '#fffbe0cc'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 20 + Math.sin(t * 6) * 2, 0, TAU); c.stroke(); }
}
let last = 0, hud = 0; const mini2 = $('map').firstChild.getContext('2d');
function panel() {
  let n = M.ZONES[M.zoneOf(me.x, me.y)]; const p = M.places(me.x - 260, me.y - 160, me.x + 260, me.y + 60)[0]; if (p) n = M.PLACES[p.k][0]; if (n !== seen) $('zone').textContent = seen = n; $('count').lastChild.textContent = planted;
  const z = 640 / M.SIZE, r = 26; mini2.imageSmoothingQuality = 'high'; mini2.drawImage(ART.island, me.x * z - r, me.y * z - r, r * 2, r * 2, 0, 0, 168, 168); mini2.fillStyle = '#fff'; mini2.beginPath(); mini2.arc(84, 84, 13, 0, TAU); mini2.fill(); mini2.fillStyle = '#e8372c'; mini2.beginPath(); mini2.arc(84, 84, 9, 0, TAU); mini2.fill();
}
function frame(now) { requestAnimationFrame(frame); if ($('big').classList.contains('on')) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; update(dt); work(3); draw(); if ((hud -= dt) < 0) { hud = .3; panel(); } }
$('map').onclick = () => { const i = $('big').querySelector('i'); i.style.left = me.x / M.SIZE * 100 + '%'; i.style.top = me.y / M.SIZE * 100 + '%'; $('big').classList.add('on'); }; $('big').onclick = () => $('big').classList.remove('on');
document.addEventListener('gesturestart', e => e.preventDefault());
// 花的顏色跟著地區換
setInterval(() => { colour = COLOURS[Math.floor(M.noise(me.x, me.y, 1400, 400) * 4.99)]; }, 700);
try {
  await Promise.all(files.map(async f => { ART[f] = await image(`./art/herd/${f}.webp?v=1`); })); size();
  atlasOf(whoAmI()).then(im => { const h = im.height, n = Math.min(12, Math.round(im.width / h)), s = 240, e = canvas(s * n, s), q = e.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, h * n, h, 0, 0, s * n, s); const d = q.getImageData(0, 0, s, s).data; let foot = s - 1; for (; foot > s / 2; foot--) { let hit = 0; for (let x = 0; x < s; x++) if (d[(foot * s + x) * 4 + 3] > 60) hit++; if (hit > 3) break; } atlas = { c: e, n, s, foot: (foot + 1) / s }; }).catch(() => {});
  window.emcPower?.rate(() => $('big').classList.contains('on') ? 30 : 60); requestAnimationFrame(frame); window.herd = { me, flock, M, tiles, makeTile, get planted() { return planted; }, set hold(p) { hold = p && { p, id: 0, t }; } };
} catch (e) { $('zone').textContent = '圖片沒載到，請重新整理'; throw e; }
