// 綿羊彈珠台的規則與物理，和畫面無關（pin.js 負責畫）。座標：台面 360×620，左上角是原點，單位約等於手機上的 1px。
// 一局 5 隻羊；拉弓發射、鐵釘陣、三個彈簧、風車、桃符、聚寶盆、左右擋板；點亮「恭喜發財」放三隻羊、分數加倍。
export const BW = 360, BH = 620, BALLS = 5, STEP = 1 / 300;
export const LETTERS = '恭喜發財';
export const KINDS = { white: { r: 11.5, m: 1, mul: 1 }, gold: { r: 11.5, m: 1, mul: 3 }, fat: { r: 14.5, m: 1.5, mul: 1.5 }, bomb: { r: 11.5, m: 1, mul: 1 } };
const G = 520, VMAX = 1050, LANE = 325;                    // LANE：發射道的左牆
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n }, (_, i) => { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; return [cx + Math.cos(p) * r, cy + Math.sin(p) * r, cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });
/* 牆：[x1,y1,x2,y2,半徑]。外框的頂端是半圓，羊會沿著它繞進台面 */
export const WALLS = [
  [6, 178, 6, 470, 4], [354, 178, 354, 620, 4], [LANE, 212, LANE, 620, 4], ...arc(180, 178, 174, Math.PI, Math.PI * 2, 40).map(s => [...s, 4]),
  [54, 58, 80, 82, 4],                                                                                  // 左上擋片：把繞過來的羊彈回字道
  [6, 470, 24, 492, 4], [LANE, 470, 307, 492, 4],                                                     // 外側往內收，讓邊道窄一點
  [26, 480, 26, 532, 3], [26, 532, 92, 566, 3], [305, 480, 305, 532, 3], [305, 532, 239, 566, 3],      // 內側滑道，把羊送回擋板
  ...[100, 142, 184, 226, 268].map(x => [x, 112, x, 136, 3.5]),                                        // 恭喜發財的隔板
];
/* 三角彈片：碰到長邊會彈開 */
export const SLINGS = [[58, 462, 98, 520, 1], [273, 462, 233, 520, -1]];
export const BUMPERS = [{ x: 108, y: 282, r: 25, k: 'gong' }, { x: 223, y: 282, r: 25, k: 'drum' }, { x: 165, y: 352, r: 25, k: 'crack' }];
export const NAILS = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 6 - j % 2; i++) NAILS.push([58 + i * 43 + (j % 2) * 21.5, 192 + j * 30]);
export const EXTRA_NAILS = [[62, 372], [292, 250], [120, 420], [210, 420]]; NAILS.push(...EXTRA_NAILS);
export const TARGETS = [{ x: 316, y: 330 }, { x: 316, y: 362 }, { x: 316, y: 394 }], WHEEL = { x: 34, y: 300, r: 17 };
export const HOLES = [{ x: 180, y: 58, r: 15, k: 'bag' }, { x: 278, y: 436, r: 15, k: 'bowl' }];
export const FLIP = [{ x: 96, y: 568, s: 1 }, { x: 235, y: 568, s: -1 }], FLEN = 50, REST = .5, UP = -.5;
export const CUPS = [100, 300, 1000, 300, 100];                                                        // 掉到最底下的格子
const wool = r => r() < .34 ? 'gold' : r() < .5 ? 'fat' : 'bomb';

export function createPin(rand = Math.random) {
  const g = {
    score: 0, left: BALLS, ball: 0, balls: [], state: 'ready', kind: 'white', letters: [0, 0, 0, 0], targets: [1, 1, 1], wheel: 0, wheelV: 0, hot: 0, combo: 0, best: 0, since: 9, stat: { sets: 0, holes: 0, hits: 0, wheels: 0 },
    flip: [REST, REST], held: [false, false], over: false, ev: [], save: 0, bump: [0, 0, 0], sling: [0, 0], t: 0, long: 0, order: [], charm: 0,
  };
  const spare = [wool(rand), wool(rand)], at = 1 + Math.floor(rand() * 2); g.order = ['white', 'white', 'white', 'white', 'white']; g.order[at] = spare[0]; g.order[4] = spare[1] === spare[0] ? 'gold' : spare[1];
  const emit = (k, d) => g.ev.push({ k, ...d }), mult = b => KINDS[b.k].mul * (g.hot ? 2 : 1);
  const add = (n, b, x, y, big) => { const v = Math.round(n * mult(b) / 10) * 10; g.score += v; emit('score', { v, x, y, big }); };
  const put = (k, x, y, vx, vy, o) => { const b = { k, r: KINDS[k].r, x, y, vx, vy, spin: 0, face: 0, in: false, still: 0, hits: 0, hole: null, wait: 0, squash: 0, ...o }; g.balls.push(b); return b; };
  function ready() { g.state = 'ready'; g.kind = g.order[g.ball]; g.balls = []; put(g.kind, (LANE + 354) / 2, 560, 0, 0); g.combo = 0; g.save = 0; g.used = false; g.long = 0; emit('ready', { kind: g.kind }); }
  /** 拉弓：power 0～1。太小力會滑回來，可以再拉一次 */
  g.launch = power => { if (g.state !== 'ready' || g.over) return false; const b = g.balls[0], p = Math.max(0, Math.min(1, power)); b.vy = -(700 + p * 300); b.vx = 0; g.state = 'play'; g.save = g.used ? 0 : 7; emit('launch', { power: p }); return true; };
  g.press = (i, on) => { if (on && !g.held[i]) emit('flip', { i }); g.held[i] = on; };
  function pushOut(b, nx, ny, d, e, kick) {
    b.x += nx * d; b.y += ny * d; const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; const t = -b.vx * ny + b.vy * nx; b.spin += (t / b.r - b.spin) * .4; if (v < -120) b.squash = Math.min(1, -v / 500); }
    if (kick) { const w = b.vx * nx + b.vy * ny; if (w < kick) { b.vx += (kick - w) * nx; b.vy += (kick - w) * ny; } } return -v;
  }
  const near = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy))); return [s[0] + dx * t, s[1] + dy * t, t]; };
  function seg(b, s, e, kick) { const [px, py] = near(b.x, b.y, s), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || .001, R = b.r + (s[4] || 0); return d < R ? pushOut(b, dx / d, dy / d, R - d, e, kick) : -1; }
  function disc(b, x, y, r, e, kick) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || .001, R = b.r + r; return d < R ? pushOut(b, dx / d, dy / d, R - d, e, kick) : -1; }
  function chain(b) { g.combo = g.since < 1.6 ? g.combo + 1 : 1; g.since = 0; g.best = Math.max(g.best, g.combo); b.hits++; g.stat.hits++;
    if (b.k === 'bomb' && b.hits % 7 === 0) { add(700, b, b.x, b.y, true); emit('blast', { x: b.x, y: b.y }); for (const o of g.balls) if (!o.hole) { o.vy -= 260; } } }
  function lit(b, i) {
    if (!g.letters[i]) { g.letters[i] = 1; add(200, b, 0, 0); emit('letter', { i }); } else add(50, b, 0, 0);
    if (g.letters.every(Boolean)) { g.letters = [0, 0, 0, 0]; g.stat.sets++; g.hot = 1; add(1500, b, 165, 230, true); emit('set', { n: g.stat.sets }); g.save = Math.max(g.save, 10); const n = 3 - g.balls.length; for (let j = 0; j < n; j++) put('white', 165 + (j ? 24 : -24), 60 + j * 4, j ? 90 : -90, 40, { in: true }); }
  }
  function step(b) {
    if (b.hole) { if ((b.wait -= STEP) <= 0) { const h = b.hole; b.hole = null; b.free = .5; if (h.k === 'bag') { b.vx = (rand() - .5) * 200; b.vy = 170; } else { b.vx = -170 - rand() * 90; b.vy = -420 - rand() * 90; } emit('eject', { x: h.x, y: h.y }); } return; }
    if (b.free > 0) b.free -= STEP; const old = b.x; b.vy += G * (1 + Math.min(.6, Math.max(0, g.long - 30) / 90)) * STEP; const v = Math.hypot(b.vx, b.vy); if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v; } b.x += b.vx * STEP; b.y += b.vy * STEP; b.face += b.spin * STEP; b.spin *= .9985; b.squash = Math.max(0, b.squash - STEP * 6);
    if (!b.in && b.y < 176 && b.x < 316) { b.in = true; emit('enter', {}); }
    for (const s of WALLS) seg(b, s, .42);
    if (b.in) seg(b, [LANE, 212, 352, 176, 4], .4);                                                     // 進了台面，發射道就關起來
    for (let i = 0; i < NAILS.length; i++) { const n = disc(b, NAILS[i][0], NAILS[i][1], 3.2, .62); if (n > 40) { add(10, b, 0, 0); emit('nail', { i, v: n }); } }
    for (let i = 0; i < 3; i++) { const q = BUMPERS[i]; if (disc(b, q.x, q.y, q.r, .5, 400) > -1 && g.bump[i] < .7) { g.bump[i] = 1; chain(b); add(100 + Math.min(10, g.combo) * 10, b, q.x, q.y - 26); emit('bump', { i, n: g.combo }); } }
    for (let i = 0; i < 2; i++) { const s = SLINGS[i], n = seg(b, [s[0], s[1], s[2], s[3], 5], .4), side = (b.x - s[0]) * (s[3] - s[1]) - (b.y - s[1]) * (s[2] - s[0]); if (n > 60 && side * s[4] > 0) { const L = Math.hypot(s[2] - s[0], s[3] - s[1]); b.vx += s[4] * (s[3] - s[1]) / L * 330; b.vy -= s[4] * (s[2] - s[0]) / L * 330; g.sling[i] = 1; add(50, b, 0, 0); emit('sling', { i }); } }
    for (let i = 0; i < 3; i++) if (g.targets[i]) { const q = TARGETS[i]; if (seg(b, [q.x, q.y - 12, q.x, q.y + 12, 4], .5) > 30) { g.targets[i] = 0; chain(b); add(200, b, q.x - 22, q.y); emit('target', { i }); if (!g.targets.some(Boolean)) { add(1000, b, 200, 380, true); emit('targets', {}); g.charm = 1.2; g.save = Math.max(g.save, 8); } } }
    { const d = Math.hypot(b.x - WHEEL.x, b.y - WHEEL.y); if (d < WHEEL.r + b.r - 6 && !b.wheel) { b.wheel = true; g.wheelV = Math.max(g.wheelV, Math.min(20, 4 + Math.hypot(b.vx, b.vy) / 40)); emit('wheel', {}); } else if (d > WHEEL.r + b.r + 4) b.wheel = false; }
    if (b.y > 116 && b.y < 132) for (let i = 0; i < 4; i++) if (Math.abs(b.x - (121 + i * 42)) < 17 && b.lane !== i) { b.lane = i; lit(b, i); } if (b.y > 150 || b.y < 100) b.lane = -1;
    if (b.in && !(b.free > 0)) for (const h of HOLES) if (Math.hypot(b.x - h.x, b.y - h.y) < h.r - 3 && Math.hypot(b.vx, b.vy) < (h.k === 'bag' ? 430 : 620)) { b.hole = h; b.wait = 1; b.x = h.x; b.y = h.y; b.vx = b.vy = b.spin = 0; g.stat.holes++; chain(b); add(h.k === 'bag' ? 1000 : 500, b, h.x, h.y - 24, true); emit('hole', { h: h.k }); if (h.k === 'bag') { const i = g.letters.indexOf(0); if (i >= 0) lit(b, i); } return; }
    // 擋板：把手轉動的速度算進去
    for (let i = 0; i < 2; i++) { const f = FLIP[i], a = g.flip[i], ex = f.x + Math.cos(a) * FLEN * f.s, ey = f.y + Math.sin(a) * FLEN, [px, py, t] = near(b.x, b.y, [f.x, f.y, ex, ey]), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || .001, R = b.r + 8 - t * 3;
      if (d < R) { const nx = dx / d, ny = dy / d, w = g.flipV[i]; b.x += nx * (R - d); b.y += ny * (R - d); const sx = -Math.sin(a) * w * FLEN * t * f.s, sy = Math.cos(a) * w * FLEN * t, vn = (b.vx - sx) * nx + (b.vy - sy) * ny; if (vn < 0) { const e = w ? .35 : .22; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; if (w < 0 && vn < -200) { b.squash = 1; emit('hit', { i, x: b.x, y: b.y }); } } } }
    b.still = Math.hypot(b.vx, b.vy) < 14 && !(b.y > 480 && b.x > LANE) ? b.still + STEP : 0; if (b.still > 1.1) { b.still = 0; b.vx += (rand() - .5) * 260; b.vy -= 190; }   // 卡住就自己跳一下
    if (!b.in && b.y > 562 && b.vy >= 0) { b.y = 562; b.vx = b.vy = 0; if (g.balls.length === 1) { g.state = 'ready'; emit('weak', {}); } }
    if (Math.abs(b.x - old) > 30) b.x = old;
  }
  g.update = dt => {
    if (g.over) return; g.t += dt; if (g.state === 'play') g.long += dt; g.since += dt; if (g.save > 0 && g.balls.some(b => b.in)) g.save -= dt; if (g.charm > 0 && (g.charm -= dt) <= 0) g.targets = [1, 1, 1];
    if (g.wheelV > 0) { const o = Math.floor(g.wheel / Math.PI); g.wheel += g.wheelV * dt; g.wheelV = Math.max(0, g.wheelV - dt * (4 + g.wheelV * .5)); const n = Math.floor(g.wheel / Math.PI) - o; if (n > 0 && g.balls[0]) { add(20 * n, g.balls[0], 0, 0); g.stat.wheels += n; emit('spin', {}); } }
    for (let i = 0; i < 3; i++) g.bump[i] = Math.max(0, g.bump[i] - dt * 7); for (let i = 0; i < 2; i++) g.sling[i] = Math.max(0, g.sling[i] - dt * 7);
    g.flipV = [0, 0]; let rest = dt; while (rest > 1e-6) {
      rest -= STEP; for (let i = 0; i < 2; i++) { const to = g.held[i] ? UP : REST, a = g.flip[i], v = g.held[i] ? -19 : 10, n = g.held[i] ? Math.max(to, a + v * STEP) : Math.min(to, a + v * STEP); g.flipV[i] = (n - a) / STEP; g.flip[i] = n; }
      if (g.state !== 'play') continue; for (const b of g.balls) step(b);
      for (let i = 0; i < g.balls.length; i++) for (let j = i + 1; j < g.balls.length; j++) { const p = g.balls[i], q = g.balls[j]; if (p.hole || q.hole) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .001, R = p.r + q.r; if (d < R) { const nx = dx / d, ny = dy / d, h = (R - d) / 2; p.x -= nx * h; p.y -= ny * h; q.x += nx * h; q.y += ny * h; const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (v < 0) { p.vx += v * nx * .9; p.vy += v * ny * .9; q.vx -= v * nx * .9; q.vy -= v * ny * .9; } } }
      for (let i = g.balls.length - 1; i >= 0; i--) { const b = g.balls[i]; if (b.y < BH + 16) continue; g.balls.splice(i, 1);
        if (g.save > 0) { emit('saved', { x: b.x }); if (g.balls.length) put(b.k, 165, 60, (rand() - .5) * 160, 30, { in: true, hits: b.hits }); else { g.state = 'ready'; g.used = true; g.save = 0; put(b.k, (LANE + 354) / 2, 560, 0, 0); emit('again', {}); } continue; }
        const c = Math.max(0, Math.min(4, Math.floor((b.x - 110) / 22))); add(CUPS[c], b, 121 + c * 22, 590); emit('drain', { c, v: CUPS[c], last: !g.balls.length }); if (g.balls.length === 1 && g.hot) { g.hot = 0; emit('cool', {}); }
        if (!g.balls.length) { g.hot = 0; g.ball++; g.left = BALLS - g.ball; g.state = 'wait'; g.rest = .9; } }
    }
    if (g.state === 'wait' && (g.rest -= dt) <= 0) { if (g.left <= 0) { g.over = true; emit('over', {}); } else ready(); }
  };
  g.flipV = [0, 0]; ready(); return g;
}
export const pinWord = s => s >= 150000 ? '彈珠台之神，羊都認你當大哥' : s >= 80000 ? '這手感，小時候零用錢沒白花' : s >= 30000 ? '羊群玩得很開心' : '暖身而已，再來一局';
