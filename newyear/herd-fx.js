// 特效：拿到東西、升級、開獎時的光、星點、花瓣、彩帶。蓋在最上面的一張畫布，放完就停，不玩的時候不耗電。
// 上半是畫面特效（burst、ring、reveal…），下半的 aura 是地圖上傳說羊、稀有羊身邊的光，由 herd.js 每格呼叫。
const safe = f => (...a) => { try { return f(...a); } catch (e) { console.warn('特效', e); } }, TAU = Math.PI * 2, R = Math.random, STILL = matchMedia('(prefers-reduced-motion:reduce)').matches, MOST = 240;
export const TINT = ['#8fd14f', '#45b4ff', '#b872ff', '#ffc431'];
const pad = (w, h = w) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; }, kept = {};
/** 小圖先畫好存起來，每顆粒子只是貼上去 */
function art(kind, col) {
  return kept[kind + col] ||= (() => { const e = pad(64), q = e.getContext('2d'); q.translate(32, 32);
    if (kind === 'glow') { const g = q.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(-32, -32, 64, 64); }
    if (kind === 'star') { const g = q.createRadialGradient(0, 0, 0, 0, 0, 28); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(-32, -32, 64, 64); q.fillStyle = '#fff'; q.strokeStyle = col; q.lineWidth = 2; q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 6 : 27; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); q.stroke(); q.fill(); }
    if (kind === 'petal') { const g = q.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, '#fff'); g.addColorStop(.35, col); g.addColorStop(1, col); q.fillStyle = g; q.beginPath(); q.moveTo(0, 24); q.bezierCurveTo(-26, 4, -16, -24, 0, -17); q.bezierCurveTo(16, -24, 26, 4, 0, 24); q.fill(); }
    if (kind === 'leaf') { const g = q.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#d9ff9c'); g.addColorStop(1, col); q.fillStyle = g; q.beginPath(); q.moveTo(0, 28); q.quadraticCurveTo(-26, 0, 0, -28); q.quadraticCurveTo(26, 0, 0, 28); q.fill(); q.strokeStyle = '#ffffff90'; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 24); q.lineTo(0, -20); q.stroke(); }
    if (kind === 'flame') { const g = q.createRadialGradient(0, 12, 0, 0, 6, 28); g.addColorStop(0, '#fffbd0'); g.addColorStop(.4, '#ffc02e'); g.addColorStop(.8, col); g.addColorStop(1, col + '00'); q.fillStyle = g; q.beginPath(); q.moveTo(0, -30); q.bezierCurveTo(8, -12, 24, -2, 18, 14); q.bezierCurveTo(14, 30, -14, 30, -18, 14); q.bezierCurveTo(-22, 0, -6, -8, 0, -30); q.fill(); }
    if (kind === 'drop') { const g = q.createRadialGradient(-7, -7, 1, 0, 0, 24); g.addColorStop(0, '#fff'); g.addColorStop(.3, col + '70'); g.addColorStop(.85, col + 'c0'); g.addColorStop(1, '#ffffffd0'); q.fillStyle = g; q.beginPath(); q.arc(0, 0, 22, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.ellipse(-8, -9, 6, 4, -.7, 0, TAU); q.fill(); }
    if (kind === 'gem') { q.beginPath(); q.moveTo(0, -27); q.lineTo(17, -6); q.lineTo(0, 27); q.lineTo(-17, -6); q.closePath(); q.fillStyle = col; q.fill(); q.fillStyle = '#fff9'; q.beginPath(); q.moveTo(0, -27); q.lineTo(-17, -6); q.lineTo(0, -4); q.fill(); q.fillStyle = '#fff4'; q.beginPath(); q.moveTo(0, -4); q.lineTo(17, -6); q.lineTo(0, 27); q.fill(); }
    if (kind === 'coin') { q.fillStyle = '#b86a00'; q.beginPath(); q.arc(0, 0, 25, 0, TAU); q.fill(); const g = q.createLinearGradient(-20, -20, 20, 20); g.addColorStop(0, '#fff6b8'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#f59a0c'); q.fillStyle = g; q.beginPath(); q.arc(0, -1, 22, 0, TAU); q.fill(); q.fillStyle = '#c87700'; q.fillRect(-7, -8, 14, 14); q.fillStyle = '#fff3b0'; q.fillRect(-4.5, -5.5, 9, 9); }
    if (kind === 'heart') { q.fillStyle = col; q.strokeStyle = '#fff'; q.lineWidth = 4; q.beginPath(); q.moveTo(0, 22); q.bezierCurveTo(-34, -4, -18, -28, 0, -11); q.bezierCurveTo(18, -28, 34, -4, 0, 22); q.stroke(); q.fill(); }
    if (kind === 'paper') { q.fillStyle = col; q.fillRect(-15, -24, 30, 48); q.fillStyle = '#ffffff50'; q.fillRect(-15, -24, 30, 16); }
    return e; })();
}
/** 每種屬性飛出來的東西：木是葉子和花瓣、火是火焰、水是水珠、金是金幣、土是寶石 */
const EL = { wood: [['leaf', '#4fae3a'], ['petal', '#ff8fb8'], ['leaf', '#8ccf3c']], fire: [['flame', '#ff4a1c'], ['glow', '#ff8a1e'], ['flame', '#ff7a1c']], water: [['drop', '#39a8ff'], ['drop', '#7fd8ff'], ['glow', '#5cc4ff']], metal: [['coin', ''], ['star', '#ffd23f'], ['coin', '']], earth: [['gem', '#ffab2e'], ['gem', '#ff7b54'], ['glow', '#ffc970']] };
const PARTY = ['#ff4d5e', '#ffc431', '#3fc56b', '#3fa9ff', '#c36bff', '#ff8fc0'].map(q => ['paper', q]), PETAL = [['petal', '#ff8fb8'], ['petal', '#ffb3cf'], ['petal', '#ffd36b'], ['petal', '#ffffff']], GOLD = [['coin', ''], ['coin', ''], ['star', '#ffd23f']];
let cv, c, D = 1, W = 0, H = 0, l = [], raf = 0, was = 0;
function ready() { if (!cv) { cv = document.getElementById('fx'); c = cv?.getContext('2d'); } if (!cv) return false; const r = cv.parentNode.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); if (r.width !== W || r.height !== H || d !== D) { W = r.width; H = r.height; D = d; cv.width = W * D; cv.height = H * D; } return !document.hidden; }
function add(q) { if (l.length >= MOST) return; l.push({ age: 0, wait: 0, ...q }); if (!raf) { was = 0; raf = requestAnimationFrame(tick); } }
function tick(now) {
  const dt = Math.min(.04, was ? (now - was) / 1000 : .016); was = now; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
  l = l.filter(q => (q.age += dt) < q.wait + q.life); for (const q of l) { const a = q.age - q.wait; if (a < 0) continue; const u = a / q.life; KIND[q.t](q, u, dt); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (l.length) raf = requestAnimationFrame(tick); else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); raf = 0; }
}
const out = u => 1 - (1 - u) ** 3, KIND = {
  bit(q, u, dt) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy = q.vy * d + q.g * dt; q.x += (q.vx + (q.sway ? Math.sin(q.age * 3 + q.spin * 9) * q.sway : 0)) * dt; q.y += q.vy * dt; const s = q.s * Math.min(1, u * 9) * (q.keep ? 1 : 1 - u * u * .7), a = Math.min(1, (1 - u) * 2.6), r = q.r + q.spin * q.age, cs = Math.cos(r) * D, sn = Math.sin(r) * D, f = q.flip ? Math.cos(q.age * q.flip) : 1; c.globalCompositeOperation = q.lit ? 'lighter' : 'source-over'; c.globalAlpha = a; c.setTransform(cs * f, sn * f, -sn, cs, q.x * D, q.y * D); c.drawImage(q.im, -s / 2, -s / 2, s, s); c.setTransform(D, 0, 0, D, 0, 0); },
  suck(q, u) { const e = u * u, r = q.d * (1 - e), a = q.a + e * 2.2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, u * 4); const s = q.s * (1 - e * .5); c.drawImage(q.im, q.x + Math.cos(a) * r - s / 2, q.y + Math.sin(a) * r - s / 2, s, s); },
  ring(q, u) { c.globalCompositeOperation = q.lit ? 'lighter' : 'source-over'; c.globalAlpha = (1 - u) * .95; c.strokeStyle = q.col; c.lineWidth = q.w * (1 - u) + .5; c.beginPath(); c.ellipse(q.x, q.y, q.d * out(u), q.d * out(u) * q.flat, 0, 0, TAU); c.stroke(); },
  flash(q, u) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = (1 - u) ** 2 * q.o; c.fillStyle = q.col; c.fillRect(0, 0, W, H); },
  beam(q, u) { const w = q.w * Math.min(1, u * 6) * (1 - u * u * .6), g = c.createLinearGradient(q.x - w, 0, q.x + w, 0); g.addColorStop(0, q.col + '00'); g.addColorStop(.3, q.col + '60'); g.addColorStop(.5, '#fffbe6'); g.addColorStop(.7, q.col + '60'); g.addColorStop(1, q.col + '00'); c.globalCompositeOperation = q.lit ? 'lighter' : 'source-over'; c.globalAlpha = Math.min(1, (1 - u) * 1.8) * .85; c.fillStyle = g; c.fillRect(q.x - w, 0, w * 2, q.y); }
};
/** 從一點往外噴 */
export const burst = safe((x, y, set, n, { v = 260, s = 22, life = 1.1, g = 260, up = 0, wait = 0, drag = 1.8, lit = false, sway = 0, spread = 0 } = {}) => {
  if (STILL || !ready()) return; for (let i = 0; i < n; i++) { const [k, col] = set[i % set.length], a = R() * TAU, e = v * (.35 + R() * .8), solid = k !== 'glow' && k !== 'star'; add({ t: 'bit', x: x + (R() - .5) * spread, y: y + (R() - .5) * spread * .4, vx: Math.cos(a) * e, vy: Math.sin(a) * e - up, g: k === 'flame' || k === 'glow' ? -g * .35 : g, drag, s: s * (.6 + R() * .8), life: life * (.7 + R() * .6), wait: wait + R() * .06, r: R() * TAU * (k === 'flame' || k === 'heart' ? .05 : 1), spin: k === 'flame' || k === 'heart' ? 0 : (R() - .5) * 6, flip: k === 'coin' || k === 'paper' ? 5 + R() * 6 : 0, sway, lit: lit && !solid, im: art(k, col) }); }
});
export const ring = safe((x, y, d, col, { w = 9, life = .7, wait = 0, flat = 1, lit = false } = {}) => { if (!STILL && ready()) add({ t: 'ring', x, y, d, col, w, life, wait, flat, lit }); });
/** 從上面飄下來：花瓣、彩帶、金幣 */
function fall(set, n, { life = 3.4, s = 20, over = 1.2, wait = 0, v = 120 } = {}) { if (STILL || !ready()) return; for (let i = 0; i < n; i++) { const [k, col] = set[i % set.length]; add({ t: 'bit', x: R() * W, y: -30, vx: (R() - .5) * 50, vy: v * (.8 + R() * .7), g: 50, drag: .35, s: s * (.7 + R() * .7), life: life * (.8 + R() * .5), wait: wait + R() * over, r: R() * TAU, spin: (R() - .5) * 4, flip: k === 'petal' || k === 'star' ? 0 : 3 + R() * 5, sway: 45, keep: 1, im: art(k, col) }); } }
const mid = e => { if (Array.isArray(e)) return e; const n = typeof e === 'string' ? document.querySelector(e) : e, o = document.getElementById('app').getBoundingClientRect(), g = n?.closest('.stage')?.getBoundingClientRect(); if (g) return [g.x + g.width / 2 - o.x, g.y - o.y + n.offsetTop + (n.offsetHeight || 190) / 2]; const r = n?.getBoundingClientRect(); return r?.width ? [r.x + r.width / 2 - o.x, r.y + r.height / 2 - o.y] : [o.width / 2, o.height * .42]; };
export const clear = () => { l = []; };
/** 羊、毛球登場：越稀有越盛大。wait 是圖跳出來的時間 */
export const reveal = safe((tier, type, e, wait = .6) => {
  if (STILL || !ready()) return; const [x, y] = mid(e), col = TINT[tier], set = EL[type]; burst(x, y, [['star', col], ['glow', col]], [14, 20, 28, 40][tier], { wait, v: [220, 270, 340, 430][tier], s: [22, 24, 28, 32][tier], lit: true, g: 120 }); if (!tier) return;
  ring(x, y, 170, col, { wait, lit: true }); burst(x, y, set, [0, 8, 18, 32][tier], { wait, v: [0, 220, 300, 400][tier], s: [0, 20, 26, 32][tier], up: 120, life: 1.5 }); if (tier < 2) return;
  for (let i = 0; i < (tier > 2 ? 34 : 16); i++) add({ t: 'suck', x, y, d: 130 + R() * 150, a: R() * TAU, s: 14 + R() * 16, life: wait * (.55 + R() * .4), wait: R() * wait * .3, im: art('glow', i % 3 ? col : '#ffffff') });
  ring(x, y, 250, '#ffffff', { wait: wait + .12, life: .9, w: 5, lit: true }); if (tier < 3) return;
  add({ t: 'beam', x, y: H, w: 130, col, life: .95, wait, lit: true }); add({ t: 'flash', col: '#fffbe0', o: .95, life: .5, wait }); ring(x, y, 380, col, { wait: wait + .2, life: 1.1, w: 16, lit: true }); fall(set, 26, { wait: wait + .5, over: 2.2, s: 24 }); fall([['star', col]], 14, { wait: wait + .4, over: 2.4, s: 22 });
});
/** 收到禮物、道具登場 */
export const present = safe((e, wait = .6) => { const [x, y] = mid(e); ring(x, y, 190, '#ffd86b', { wait, lit: true }); burst(x, y, [['star', '#ffc431'], ['glow', '#ffb02e'], ['star', '#ff8fb8']], 28, { wait, v: 310, s: 27, lit: true, g: 110 }); });
export const confetti = (n = 60) => { fall(PARTY, n, { s: 17, over: .9, v: 190 }); }, petals = (n = 40) => fall(PETAL, n, { over: 1.6, s: 21 }), coins = (n = 26, wait = .5) => fall(GOLD, n, { wait, over: .9, s: 27, v: 280, life: 2.4 });
/** 按鈕、花盆上的小爆點：kind 是 leaf 種下、gold 得到、heart 打招呼、spark 一般 */
export const pop = safe((e, kind = 'spark', wait = 0) => { const [x, y] = mid(e), set = { leaf: EL.wood, gold: [['star', '#ffb51e'], ['coin', '']], heart: [['heart', '#ff5f8f'], ['heart', '#ff9dbd']], spark: [['star', '#ffb51e'], ['glow', '#ffc431']] }[kind]; ring(x, y, 58, kind === 'leaf' ? '#5fbf3f' : kind === 'heart' ? '#ff7fa8' : '#ffb51e', { w: 6, life: .5, wait }); burst(x, y, set, 13, { v: 170, s: 20, up: 70, life: .85, wait }); });
/** 地圖上撿到毛球：x、y 是畫面位置，great 是傳說或新的限定羊 */
export const grab = safe((x, y, tier, type, great) => {
  if (STILL || !ready()) return; const col = TINT[tier]; ring(x, y, 46 + tier * 22, col, { w: 6, flat: .55 }); burst(x, y, [['star', col], ['glow', col]], 7 + tier * 4, { v: 150 + tier * 40, s: 19 + tier * 2, up: 60, life: .8 }); if (tier > 1 || great) { burst(x, y, EL[type], 14, { v: 260, s: 26, up: 130, life: 1.3 }); ring(x, y, 170, col, { wait: .1, life: .9, flat: .55 }); }
  if (great) { add({ t: 'beam', x, y: y + 12, w: 62, col: TINT[3], life: 1.3 }); add({ t: 'flash', col: '#fff6cf', o: .6, life: .4 }); burst(x, y, EL[type], 16, { v: 380, s: 30, up: 160, life: 1.6, wait: .12 }); }
});
/* ───── 地圖上的光：c 是遊戲的畫布，每格呼叫，只貼先畫好的小圖 ───── */
const HUE = { wood: '#86d94a', fire: '#ff7a2e', water: '#4fb8ff', metal: '#ffcf3a', earth: '#ffab52' };
const disc = col => kept['disc' + col] ||= (() => { const e = pad(128, 64), q = e.getContext('2d'); q.scale(1, .5); const g = q.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, col + 'd0'); g.addColorStop(.55, col + '80'); g.addColorStop(.72, '#ffffffc0'); g.addColorStop(.8, col + 'b0'); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); return e; })();
const post = col => kept['post' + col] ||= (() => { const e = pad(32, 128), q = e.getContext('2d'), g = q.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, col + '00'); g.addColorStop(.5, '#fffbe0'); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(0, 0, 32, 128); q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, 0, 0, 128); m.addColorStop(0, '#0000'); m.addColorStop(.7, '#000c'); m.addColorStop(1, '#000'); q.fillStyle = m; q.fillRect(0, 0, 32, 128); return e; })();
/** 腳底的光圈，畫在羊的下面 */
export function under(c, x, y, tier, type, t, seed) { if (tier < 3) return; const w = 74 + Math.sin(t * 2.6 + seed) * 6; c.globalAlpha = .85; c.drawImage(disc(HUE[type]), x - w / 2, y - w / 4 - 2, w, w / 2); c.globalAlpha = 1; }
/** 身邊往上飄的東西，畫在羊的上面：傳說三個、稀有偶爾閃一下 */
export function over(c, x, y, tier, type, t, seed) {
  if (tier < 2) return; const n = tier > 2 ? 3 : 1; for (let i = 0; i < n; i++) { const q = (t * (tier > 2 ? .42 : .3) + seed * .37 + i / n) % 1, s = (tier > 2 ? 17 : 14) * Math.sin(q * Math.PI); if (tier < 3 && q > .6 || s < 1) continue; const a = i * 2.1 + seed + t * .5, [k, col] = tier > 2 ? EL[type][i] : ['star', TINT[2]]; c.globalAlpha = .95; c.drawImage(art(k, col), x + Math.cos(a) * 27 - s / 2, y - 4 - q * 58 - s / 2, s, s); } c.globalAlpha = 1;
}
/** 傳說毛球的光柱，遠遠就看得到 */
export function pillar(c, x, y, t, col = '#ffc431') { const w = 34 + Math.sin(t * 3) * 5; c.globalAlpha = .8; c.drawImage(post(col), x - w / 2, y - 210, w, 214); c.globalAlpha = 1; }
/** 毛球底下的稀有色光暈 */
export function hint(c, x, y, tier, t) { if (tier !== 2) return; const w = 86 + Math.sin(t * 2.5) * 6; c.globalAlpha = .55; c.drawImage(art('glow', TINT[2]), x - w / 2, y - w / 2, w, w); c.globalAlpha = 1; }
/** 加速鈴響著時，腳邊跟著金色星點 */
export function rush(c, x, y, t) { for (let i = 0; i < 5; i++) { const q = (t * .9 + i / 5) % 1, a = i * 2.4 + t, s = 15 * Math.sin(q * Math.PI); c.globalAlpha = .9; c.drawImage(art('star', '#ffb51e'), x + Math.cos(a) * 26 - s / 2, y + 2 - q * 34 - s / 2, s, s); } c.globalAlpha = 1; }
