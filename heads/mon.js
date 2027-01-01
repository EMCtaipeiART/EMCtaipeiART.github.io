// 頭頭是道：怪物的行為（2027-01-01 全部重做，參考 Tsum Tsum 系列的魔王關：會預告、可以被打斷）。
// 每隻怪有自己的「進場 ENTER」「走法 MOVE」「招式 CAST」；數值在 logic.js 的 ATTACKS／BASE。
// 出招流程：集氣滿 → 預告 tell 秒（頭上驚嘆號、盤面畫出會被打到的地方）→ 放招。
// 預告期間被炸彈、技能、7 顆以上的連線、或在牠身邊連 4 顆以上打到，就「打斷」並暈 1.6 秒。
import { ATTACKS } from './logic.js?v=11';
import { glow } from './acts.js?v=10';

const W = 400, TAU = Math.PI * 2;
export const ENTER_SEC = 2;           // 進場演出秒數（點一下可跳過）
const SPR = ['clock', 'paper', 'egg', 'bug', 'eraser', 'brick', 'lock', 'undo', 'alert', 'wrap', 'ink', 'fire', 'burn', 'wisp', 'hand', 'bag', 'shield', 'hole'], C = 144;
let sheet = null;
export function warmMon() { if (!sheet && typeof Image !== 'undefined') { sheet = new Image(); sheet.src = 'fx/mon.webp?v=1'; } }
export function spr(g, name, x, y, size, rot = 0, a = 1, sx = 1, sy = 1) {
  if (!sheet?.complete || !sheet.naturalWidth || a <= 0 || size <= 0) return; const i = SPR.indexOf(name);
  g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.drawImage(sheet, i % 6 * C, (i / 6 | 0) * C, C, C, -size / 2, -size / 2, size, size); g.restore();
}
const cl = v => Math.max(0, Math.min(1, v)), out = p => 1 - (1 - cl(p)) ** 3, back = p => { p = cl(p) - 1; return 1 + 2.7 * p ** 3 + 1.7 * p * p; };
const bounce = p => { p = cl(p); const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; };
const lerp = (a, b, p) => a + (b - a) * p;
/** 一閃而過的道具圖（畫在最上層）：從 a 飛到 b */
const fly = (G, k, x, y, x2, y2, size, life = .5, o = {}) => G.fx.push({ type: 'spr', k, x, y, x2, y2, size, t: G.clock + (o.wait || 0), life, spin: o.spin || 0, arc: o.arc || 0, grow: o.grow ?? 1, rot: o.rot || 0 });
/** 挑怪物身邊、可以動手腳的頭（正在連的不動，免得連到一半被搶走） */
const targets = (G, n, f = () => true, at = G.mon) => G.liveHeads().filter(h => h.y > 0 && !h.big && !h.seal && !h.tb && !h.ice && !G.chain.includes(h) && f(h)).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)).slice(0, n);
const other = (G, h) => { const l = G.types.filter(t => t !== h.t); return l[Math.floor(G.rand() * l.length)] || h.t; };
const seal = (G, h, by, sec) => { if (G.heads.filter(o => o.seal && !o.die).length >= 18) return; h.seal = G.clock + sec; h.sb = by; h.pop = 1; };
const kick = (G, x, y, v, up = 260) => { for (const h of G.live()) { const d = Math.hypot(h.x - x, h.y - y) || 1, k = v * Math.max(.35, 1 - d / 520); h.vx += (h.x - x) / d * k; h.vy += (h.y - y) / d * k - up; h.w += (G.rand() - .5) * 12; } };
const thud = (G, n = 14) => { G.shake = Math.max(G.shake, n); G.sound?.('thud'); if (typeof navigator !== 'undefined') navigator.vibrate?.(40); };

// ---------- 進場：p 0→1（2 秒），at(秒, 函式) 只做一次 ----------
export const ENTER = {
  // 鬧鐘：從天上掉下來彈兩下，站穩就鈴聲大作
  clock: (G, m, p, at) => { m.y = lerp(-90, G.H * .4, bounce(p / .6)); m.x = W / 2; m.rot = p > .6 && p < .95 ? Math.sin(p * 150) * .16 : 0; at(.22, () => thud(G, 9)); at(.62, () => { G.sound?.('alarm'); for (let i = 0; i < 3; i++) G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 130 + i * 70, color: '#ffd23f', t: G.clock + i * .12, life: .6 }); }); },
  // 章魚：墨汁先冒出來，再從盤面底下浮上來
  octo: (G, m, p, at) => { at(0, () => { G.sound?.('squish'); for (const [x, y, s] of [[130, .86, 190], [270, .8, 210], [200, .92, 260]]) fly(G, 'ink', x, G.H * y, x, G.H * y, s, 1.1, { grow: 1.3 }); }); m.x = W / 2 + Math.sin(p * 9) * 26 * (1 - p); m.y = lerp(G.H + 100, G.H * .42, back((p - .15) / .6)); m.sy = 1 + Math.sin(p * 16) * .1 * (1 - p); m.sx = 2 - m.sy; at(.42, () => kick(G, W / 2, G.H, 260, 300)); },
  // 影印機：從左邊滑進來煞車，吐出一疊紙
  copier: (G, m, p, at) => { m.y = G.H * .36; m.x = lerp(-110, W / 2, back(p / .5)); m.rot = p < .5 ? -.16 * (1 - p * 2) : 0; at(.04, () => G.sound?.('whoosh')); at(.55, () => { G.sound?.('paper'); for (let i = 0; i < 6; i++) fly(G, 'paper', m.x, m.y - 20, m.x + (i - 2.5) * 70, m.y + 150 + (i % 2) * 50, 58, .7, { wait: i * .06, spin: 7, arc: 130 }); }); },
  // 臭蟲：貼著右牆爬下來，繞到位
  bug: (G, m, p, at) => { const q = cl(p / .8); m.x = W - m.r * .72; m.y = lerp(-90, G.H * .45, q); m.rot = -Math.PI / 2 + Math.sin(p * 60) * .1; m.crawl = 1; at(.05, () => G.sound?.('scan')); for (let i = 0; i < 3; i++) at(.2 + i * .16, () => fly(G, 'bug', W - 24, m.y - 70, W - 30, m.y + 70, 46, .7, { rot: Math.PI })); },
  // 再改一版：復原箭頭轉一圈，像蓋章一樣「啪」蓋下來
  redo: (G, m, p, at) => { m.x = W / 2; m.y = G.H * .4; at(0, () => { fly(G, 'undo', m.x, m.y, m.x, m.y, 190, .95, { spin: -7, grow: .5 }); G.sound?.('scan'); }); const q = cl((p - .42) / .14); m.al = q; m.sx = m.sy = lerp(2.6, 1, q * q); at(.56, () => { thud(G, 13); G.ring(m.x, m.y, 210, '#ff7a66'); kick(G, m.x, m.y, 330, 160); }); },
  // 報表巨人：重重落地，整個盤面彈起來
  sheet: (G, m, p, at) => { const q = cl(p / .32); m.x = W / 2; m.y = lerp(-160, G.H - m.r - 8, q * q); const s = cl((p - .32) / .22); m.sy = p < .32 ? 1.12 : 1 - Math.sin(s * Math.PI) * .3; m.sx = 2 - m.sy; at(.32, () => { thud(G, 20); G.flash = .5; for (const h of G.live()) { h.vy = -620 - G.rand() * 260; h.w += (G.rand() - .5) * 14; } G.ring(m.x, m.y + m.r, 330, '#5fe08a'); }); },
  // 幽靈：燈光閃爍變暗，慢慢現形
  ghost: (G, m, p, at) => { at(0, () => { G.until.dark = G.clock + 1.75; G.sound?.('sing'); }); m.x = W / 2 + Math.sin(p * 7) * 46; m.y = G.H * .38 + Math.cos(p * 5) * 22; m.al = p < .75 ? (.12 + p) * (Math.sin(p * 70) > -.2 ? 1 : .2) : 1; for (let i = 0; i < 4; i++) at(.1 + i * .14, () => { const a = i * 1.7; fly(G, 'wisp', m.x + Math.cos(a) * 190, m.y + Math.sin(a) * 190, m.x, m.y, 60, .8); }); },
  // 火龍：先從畫面橫掃過去，再飛回上空噴一口火
  dragon: (G, m, p, at) => { at(0, () => G.sound?.('whoosh')); if (p < .4) { const q = p / .4; m.x = lerp(W + 150, -150, q); m.y = G.H * .55 - Math.sin(q * 3.14) * 60; m.face = -1; m.sx = m.sy = 1.45; m.rot = -.2; if (p > .16) at(.2, () => { for (const h of G.live()) { h.vx -= 420; h.vy -= 260 + G.rand() * 200; } G.shake = 10; }); } else { const q = out((p - .4) / .32); m.x = lerp(-120, W / 2, q); m.y = lerp(40, G.H * .24, q); m.face = 1; } at(.76, () => { G.sound?.('fire'); for (let i = 0; i < 7; i++) fly(G, 'fire', m.x, m.y + 30, m.x + (i - 3) * 34, m.y + 210, 74, .5, { wait: i * .03, grow: 1.5 }); }); },
  // 魔像：金磚一塊塊掉下來疊成身體
  kpi: (G, m, p, at) => { m.x = W / 2; m.y = G.H * .46; const B = [[-32, 34], [32, 34], [-32, -14], [32, -14], [0, -58], [0, 10]]; B.forEach(([x, y], i) => at(.03 + i * .08, () => { fly(G, 'brick', m.x + x, -60, m.x + x, m.y + y, 66, .24); G.fx.push({ type: 'spr', k: 'brick', x: m.x + x, y: m.y + y, x2: m.x + x, y2: m.y + y, size: 66, t: G.clock + .24, life: Math.max(.05, 1.3 - .03 * 2 - i * .16 - .24), hold: true }); G.later(.24, () => thud(G, 6)); })); m.al = p > .65 ? 1 : 0; const q = cl((p - .65) / .2); m.sx = m.sy = 1 + (1 - q) * .3; at(.65, () => { G.flash = .7; thud(G, 14); G.ring(m.x, m.y, 240, '#ffd23f'); }); },
  // 大魔王：天色變暗，漩渦打開，從裡面走出來
  boss: (G, m, p, at) => { m.x = W / 2; m.y = G.H * .4; at(0, () => { G.until.dark = G.clock + 1.3; G.sound?.('warn'); fly(G, 'hole', m.x, m.y, m.x, m.y, 300, 1.6, { spin: 9, grow: 1.15 }); }); const q = cl((p - .35) / .3); m.al = q > 0 ? 1 : 0; m.sx = m.sy = Math.max(.01, back(q)); m.rot = (1 - q) * 3; at(.62, () => { thud(G, 20); G.flash = 1; kick(G, m.x, m.y, 520, 260); for (let i = 0; i < 3; i++) G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 180 + i * 90, color: i % 2 ? '#fff' : '#b06bff', t: G.clock + i * .1, life: .7 }); }); },
};

// ---------- 走法：回傳想要的速度；特殊走法直接改位置 ----------
const goto = (m, gx, gy, sp) => { const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) || 1, s = Math.min(sp, d * 2); return [dx / d * s, dy / d * s]; };
export const MOVE = {
  // 一格一格跳，左右左右像秒針
  clock: (G, m, dt) => { m.hop = (m.hop || 0) + dt; const T = .8, q = m.hop % T / T; m.z = Math.sin(Math.min(1, q / .6) * Math.PI) * 26; m.sy = q > .6 && q < .78 ? .88 : 1; m.sx = 2 - m.sy; if (m.hop > T * 5) { m.hop = 0; m.dir = -(m.dir || 1); m.gy = G.H * (.3 + G.rand() * .35); } return q < .6 ? [(m.dir || 1) * m.walk * 1.7, ((m.gy || G.H * .4) - m.y) * .8] : [0, 0]; },
  // 一收一放往前游
  octo: (G, m, dt, c) => { const q = Math.max(0, Math.sin(c * 3.4)); m.sy = 1 + q * .12 - .05; m.sx = 2 - m.sy; pickGoal(G, m, 3.2); const [x, y] = goto(m, m.goal.x, m.goal.y, m.walk * 2.6 * q); return [x, y]; },
  // 只在一條軌道上左右滑
  copier: (G, m) => { if (m.x < m.r + 14) m.dir = 1; if (m.x > W - m.r - 14) { m.dir = -1; } m.rail ||= G.H * .36; return [(m.dir || 1) * m.walk * 1.25, (m.rail - m.y) * 3]; },
  // 沿著盤面四周的牆爬
  bug: (G, m, dt) => { m.crawl = 1; const L = m.r * .72, w = W - L * 2, h = G.H - L * 2 - 40, P = 2 * (w + h); if (m.s === undefined) m.s = w + Math.max(0, Math.min(h, m.y - L - 40)); m.s = (m.s + m.walk * 1.7 * dt) % P; let s = m.s, x, y, r; if (s < w) { x = L + s; y = L + 40; r = Math.PI; } else if ((s -= w) < h) { x = W - L; y = L + 40 + s; r = -Math.PI / 2; } else if ((s -= h) < w) { x = W - L - s; y = G.H - L; r = 0; } else { s -= w; x = L; y = G.H - L - s; r = Math.PI / 2; } const k = Math.min(1, dt * 7); m.x += (x - m.x) * k; m.y += (y - m.y) * k; let d = r - (m.rot || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); m.rot = (m.rot || 0) + d * Math.min(1, dt * 9); return null; },
  // 站著不動，過幾秒咻一下換位置
  redo: (G, m, dt, c) => { m.tp ??= c + 2.6; const q = c - m.tp; if (q > 0 && q < .18) m.sx = 1 - q / .18; else if (q >= .18 && !m.tpd) { m.tpd = 1; m.x = 80 + G.rand() * (W - 160); m.y = 120 + G.rand() * (G.H - 280); m.vx = m.vy = 0; G.ring(m.x, m.y, 100, '#fff'); G.sound?.('tap'); } else if (q >= .18 && q < .4) m.sx = back((q - .18) / .22); else if (q >= .4) { m.sx = 1; m.tpd = 0; m.tp = c + 2.2 + G.rand() * 1.4; } m.sx = Math.max(.02, m.sx); return [0, 0]; },
  // 踩在盤面底部，一步一步慢慢走
  sheet: (G, m, dt, c) => { if (m.x < m.r + 10) m.dir = 1; if (m.x > W - m.r - 10) m.dir = -1; const q = c * 1.5 % 1; m.rot = Math.sin(c * 1.5 * Math.PI) * .07; if (q < (m.sq || 0)) G.shake = Math.max(G.shake, 2.5); m.sq = q; return [(m.dir || 1) * m.walk * .75 * (q < .55 ? 1.5 : 0), (G.H - m.r - 8 - m.y) * 5]; },
  // 穿過大頭飄來飄去
  ghost: (G, m, dt, c) => { m.al = .72 + Math.sin(c * 2) * .14; return [Math.cos(c * .7) * m.walk * 1.3, Math.sin(c * 1.15) * m.walk + (G.H * .42 - m.y) * .4]; },
  // 在上空畫 8 字飛
  dragon: (G, m, dt, c) => { m.z = Math.abs(Math.sin(c * 5)) * 10; return [(W / 2 + Math.sin(c * .9) * 118 - m.x) * 2.4, (G.H * .23 + Math.sin(c * 1.8) * 42 - m.y) * 2.4]; },
  // 走一步停一下，落腳會震
  kpi: (G, m, dt, c) => { m.st = (m.st ?? 0) + dt; if (m.st > 1.9) { m.st = 0; m.goal = { x: 80 + G.rand() * (W - 160), y: G.H * (.28 + G.rand() * .4) }; m.stp = 0; } if (m.st > .7) { if (!m.stp) { m.stp = 1; G.shake = Math.max(G.shake, 4); } m.z = 0; return [0, 0]; } m.z = Math.sin(m.st / .7 * Math.PI) * 14; return goto(m, m.goal.x, m.goal.y, m.walk * 2.6); },
  // 威風地繞著中央盤旋
  boss: (G, m, dt, c) => [(W / 2 + Math.cos(c * .55) * 86 - m.x) * 1.6, (G.H * .4 + Math.sin(c * .8) * 60 - m.y) * 1.6],
};
function pickGoal(G, m, sec) { if (G.clock > m.goalT) { m.goal = { x: 80 + G.rand() * (W - 160), y: 120 + G.rand() * (G.H - 280) }; m.goalT = G.clock + sec; } }

// ---------- 招式：tell 預告秒數、aim 決定打哪裡、under 預告畫面（q 0→1）、fire 放招 ----------
const zone = (g, q, c) => { g.fillStyle = `rgba(255,70,60,${.12 + q * .16 + Math.sin(c * 16) * .04})`; g.strokeStyle = `rgba(255,110,90,${.55 + Math.sin(c * 16) * .25})`; g.lineWidth = 4; };
const box = (g, x, y, w, h, r = 16) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.setLineDash([12, 9]); g.stroke(); g.setLineDash([]); };
export const CAST = {
  ring: { tell: 1.3, under: (g, G, k, q, c) => { for (let i = 0; i < 3; i++) { const r = ((q * 2 + i / 3) % 1) * 170; g.globalAlpha = 1 - r / 170; g.strokeStyle = '#ffb02e'; g.lineWidth = 6; g.beginPath(); g.arc(G.mon.x, G.mon.y, r + 40, 0, TAU); g.stroke(); } g.globalAlpha = 1; },
    fire: (G, k) => { const m = G.mon; G.sound?.('alarm'); thud(G, 12); kick(G, m.x, m.y, 620, 420); for (let i = 0; i < 4; i++) G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 140 + i * 90, color: i % 2 ? '#fff' : '#ff7a66', t: G.clock + i * .09, life: .6 }); G.time = Math.max(1, G.time - k.n); G.text(W / 2, G.H * .3, `−${k.n} 秒`, 1.6, '#ff8f7a'); } },
  tbomb: { tell: 1.1, aim: (G, k) => { k.list = targets(G, k.n); }, mark: 1, fire: (G, k) => { G.sound?.('tick'); for (const h of k.list) if (!h.die) { fly(G, 'clock', G.mon.x, G.mon.y, h.x, h.y, 50, .32, { arc: 70 }); h.tb = G.clock + 6.5; h.pop = 1; } } },
  wrap: { tell: 1.2, aim: (G, k) => { k.list = targets(G, k.n); }, mark: 1,
    under: (g, G, k, q) => { g.strokeStyle = '#8a4fc0'; g.lineCap = 'round'; for (const h of k.list) { const m = G.mon, e = out(q), x = lerp(m.x, h.x, e), y = lerp(m.y, h.y, e), s = Math.sin(G.clock * 9 + h.id) * 24; g.lineWidth = 13; g.beginPath(); g.moveTo(m.x, m.y + 16); g.quadraticCurveTo((m.x + x) / 2 + s, (m.y + y) / 2 - s, x, y); g.stroke(); } },
    fire: (G, k) => { G.sound?.('squish'); for (const h of k.list) if (!h.die) seal(G, h, 'wrap', 9); } },
  ink: { tell: 1, fire: (G, k) => { G.sound?.('squish'); for (let i = 0; i < k.n; i++) { const x = 70 + G.rand() * (W - 140), y = G.H * (.34 + G.rand() * .5), r = 60 + G.rand() * 16; fly(G, 'ink', G.mon.x, G.mon.y, x, y, 90, .34, { arc: 60, wait: i * .1 }); G.later(.34 + i * .1, () => { G.hz.push({ k: 'ink', x, y, r, t: G.clock, until: G.clock + 7, rot: G.rand() * 6 }); G.shake = Math.max(G.shake, 5); }); } } },
  copy: { tell: 1, fire: (G, k) => { G.sound?.('scan'); G.hz.push({ k: 'scan', t: G.clock, until: G.clock + 1.1, sec: k.n }); } },
  jam: { tell: 1.1, aim: (G, k) => { k.dir = G.mon.x < W / 2 ? 1 : -1; }, under: (g, G, k, q, c) => { const m = G.mon; zone(g, q, c); g.beginPath(); g.moveTo(m.x, m.y); g.arc(m.x, m.y, 210, k.dir > 0 ? .1 : Math.PI - 1, k.dir > 0 ? 1 : Math.PI - .1); g.closePath(); g.fill(); g.stroke(); },
    fire: (G, k) => { const m = G.mon; for (let i = 0; i < k.n; i++) G.later(i * .09, () => { if (count(G, 'junk') >= 12) return; const j = junk(G, 'paper', m.x + k.dir * (m.r + 20), m.y + 10, 27 + G.rand() * 4), a = .15 + G.rand() * .8; j.vx = k.dir * Math.cos(a) * 760; j.vy = Math.sin(a) * 620; G.sound?.('paper'); }); } },
  egg: { tell: 1.1, fire: (G, k) => { const m = G.mon; G.sound?.('bubble'); for (let i = 0; i < k.n && count(G, 'junk') < 12; i++) { const e = junk(G, 'egg', m.x + (W / 2 - m.x) * .35 + (i - 1) * 24, m.y + (G.H / 2 - m.y) * .3, 25); e.hatch = G.clock + 6 + i * .3; e.vx = (W / 2 - m.x) * 2; } } },
  glitch: { tell: 1, aim: (G, k) => { k.list = targets(G, k.n, () => true, { x: 60 + G.rand() * 280, y: G.H * .7 }); }, mark: 1, fire: (G, k) => { G.sound?.('scan'); for (const h of k.list) if (!h.die) { h.gl = G.clock + 5.5; h.glT = G.clock + .4; } } },
  undo: { tell: 1.6, under: (g, G, k, q) => { const m = G.mon; spr(g, 'undo', m.x, m.y, m.r * 3.3, -G.clock * 5, .35 + q * .5); },
    fire: (G, k) => { const m = G.mon, c = G.clock, lost = m.log.filter(o => c - o.t < 8).reduce((a, o) => a + o.d, 0), v = Math.round(Math.min(lost, m.maxHp * k.n / 100)); G.sound?.('magic'); G.ring(m.x, m.y, 170, '#ff7a66'); if (v > 0) { m.hp = Math.min(m.maxHp, m.hp + v); G.onHit?.(-v, m.hp, m.maxHp, false); G.text(m.x, m.y - m.r - 10, `復原 +${v}`, 1.2, '#ff9d8a'); } m.log = []; } },
  erase: { tell: 1.2, aim: (G, k) => { k.y = G.H * (.45 + G.rand() * .4); k.dir = G.rand() < .5 ? 1 : -1; }, under: (g, G, k, q, c) => { zone(g, q, c); box(g, 6, k.y - 44, W - 12, 88); spr(g, 'eraser', k.dir > 0 ? 34 : W - 34, k.y, 74 + Math.sin(c * 14) * 5); },
    fire: (G, k) => { for (let i = 0; i < k.n; i++) G.later(i * .95, () => { G.sound?.('whoosh'); G.hz.push({ k: 'erase', t: G.clock, until: G.clock + .8, y: i ? Math.max(120, k.y - 110) : k.y, dir: i % 2 ? -k.dir : k.dir, done: new Set() }); }); } },
  stomp: { tell: 1.25, pose: (m, q) => { m.z = q < .25 ? -q * 30 : Math.sin(cl((q - .25) / .75) * Math.PI * .5) * 230; m.sy = q < .25 ? 1 - q : 1.08; m.sx = 2 - m.sy; }, under: (g, G, k, q, c) => { const m = G.mon; zone(g, q, c); g.beginPath(); g.ellipse(m.x, m.y + m.r * .4, 60 + q * 110, 30 + q * 60, 0, 0, TAU); g.fill(); g.stroke(); },
    fire: (G, k) => { const m = G.mon; m.z = 0; thud(G, 20); G.flash = .4; targets(G, k.n).forEach(h => seal(G, h, 'flat', 7)); for (const h of G.live()) if (!h.seal) { h.vy = -520 - G.rand() * 300; h.w += (G.rand() - .5) * 14; } G.ring(m.x, m.y + m.r * .6, 300, '#5fe08a'); } },
  cells: { tell: 1.4, aim: (G, k) => { const w = W / 4, rows = Math.floor(G.H * .62 / w), l = []; for (let y = 0; y < rows; y++) for (let x = 0; x < 4; x++) if (Math.hypot(x * w + 50 - G.mon.x, G.H - y * w - 50 - G.mon.y) > 90) l.push([x * w, G.H - (y + 1) * w]); k.cells = []; for (let i = 0; i < k.n && l.length; i++) k.cells.push(l.splice(Math.floor(G.rand() * l.length), 1)[0]); }, under: (g, G, k, q, c) => { g.strokeStyle = 'rgba(120,255,170,.28)'; g.lineWidth = 2; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(i * 100, G.H * .38); g.lineTo(i * 100, G.H); } for (let y = G.H - 100; y > G.H * .36; y -= 100) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); for (const [x, y] of k.cells) { zone(g, q, c); box(g, x + 4, y + 4, 92, 92, 12); spr(g, 'lock', x + 50, y + 50, 40 + q * 20, 0, .9); } },
    fire: (G, k) => { G.sound?.('lock'); G.shake = Math.max(G.shake, 6); for (const [x, y] of k.cells) for (const h of targets(G, 5, h => h.x > x && h.x < x + 100 && h.y > y && h.y < y + 100, { x: x + 50, y: y + 50 })) seal(G, h, 'lock', 6.5); } },
  dark: { tell: 1, under: (g, G, k, q, c) => { g.fillStyle = `rgba(4,12,24,${Math.sin(c * 40) > 0 ? .1 : q * .55})`; g.fillRect(-20, -20, W + 40, G.H + 40); }, fire: (G, k) => { G.until.dark = G.clock + k.n; G.sound?.('sing'); } },
  possess: { tell: 1.2, aim: (G, k) => { k.list = targets(G, k.n); }, mark: 1, fire: (G, k) => { G.sound?.('sing'); for (const h of k.list) if (!h.die) { fly(G, 'wisp', G.mon.x, G.mon.y, h.x, h.y, 56, .4); seal(G, h, 'wisp', 7); h.float = true; } } },
  fire: { tell: 1.35, aim: (G, k) => { k.x = Math.max(70, Math.min(W - 70, G.mon.x)); }, under: (g, G, k, q, c) => { zone(g, q, c); const y = G.mon.y + 20; g.beginPath(); g.moveTo(G.mon.x - 20, y); g.lineTo(G.mon.x + 20, y); g.lineTo(k.x + 88, G.H - 4); g.lineTo(k.x - 88, G.H - 4); g.closePath(); g.fill(); g.stroke(); },
    fire: (G, k) => { const m = G.mon; G.sound?.('fire'); G.shake = Math.max(G.shake, 12); for (let i = 0; i < 16; i++) fly(G, 'fire', m.x, m.y + 24, k.x + (G.rand() - .5) * 150, G.H * (.55 + G.rand() * .42), 78, .46, { wait: i * .028, grow: 1.7, rot: Math.PI + (G.rand() - .5) }); G.lamp?.(k.x, G.H * .7, 260, '#ff9147', .7); G.later(.4, () => targets(G, k.n, h => Math.abs(h.x - k.x) < 30 + 58 * cl((h.y - m.y) / (G.H - m.y)), { x: k.x, y: G.H * .7 }).forEach(h => seal(G, h, 'burn', 8))); } },
  dive: { tell: 1.2, aim: (G, k) => { k.y = G.H * (.5 + G.rand() * .3); k.dir = G.mon.x < W / 2 ? 1 : -1; }, pose: (m, q, G, k) => { m.x = lerp(m.x, k.dir > 0 ? m.r : W - m.r, .06); m.y = lerp(m.y, k.y, .05); m.face = k.dir; }, under: (g, G, k, q, c) => { zone(g, q, c); box(g, 6, k.y - 62, W - 12, 124); g.fillStyle = 'rgba(255,240,220,.75)'; for (let i = 0; i < 3; i++) { const x = W / 2 + k.dir * ((q * 3 + i / 3) % 1 * 220 - 110); g.beginPath(); g.moveTo(x + k.dir * 18, k.y); g.lineTo(x - k.dir * 10, k.y - 22); g.lineTo(x - k.dir * 10, k.y + 22); g.fill(); } },
    fire: (G, k) => { const m = G.mon; m.rdx = k.dir; m.rdy = 0; m.y = k.y; m.rushT = G.clock + 1; G.sound?.('whoosh'); G.shake = 10; } },
  target: { tell: 1.1, fire: (G, k) => { const m = G.mon; m.shield = G.clock + 10; m.need = k.n; G.sound?.('lock'); G.ring(m.x, m.y, 150, '#ffd23f'); G.text(m.x, m.y + m.r + 24, `連 ${k.n} 顆打破！`, 1.15, '#ffd166'); } },
  brick: { tell: 1.2, aim: (G, k) => { k.xs = Array.from({ length: k.n }, (_, i) => 45 + (i + G.rand()) * (W - 90) / k.n); }, under: (g, G, k, q, c) => { for (const x of k.xs) { zone(g, q, c); g.beginPath(); g.ellipse(x, 40, 30, 12, 0, 0, TAU); g.fill(); g.stroke(); spr(g, 'brick', x, -30 + q * 34, 56); } },
    fire: (G, k) => { k.xs.forEach((x, i) => G.later(i * .1, () => { if (count(G, 'junk') >= 12) return; const b = junk(G, 'brick', x, 10, 30); b.hp = 2; b.vy = 700; thud(G, 6); })); } },
  steal: { tell: 1.4, under: (g, G, k, q, c) => { const m = G.mon; spr(g, 'hand', m.x + Math.sin(c * 5) * 20, m.y + m.r + 20 + q * 40, 90 + q * 30); },
    fire: (G, k) => { const m = G.mon, v = Math.min(G.gauge, G.need * k.n / 10); G.gauge = Math.max(0, G.gauge - v); G.feverGauge *= 1 - k.n / 20; G.sound?.('coin', 1); fly(G, 'hand', m.x, m.y + 40, 60, G.H - 30, 130, .3); fly(G, 'bag', 60, G.H - 30, m.x, m.y, 100, .6, { wait: .3, arc: 80 }); G.text(W / 2, G.H * .32, `集氣 −${k.n * 10}%`, 1.4, '#d9a8ff'); } },
  hole: { tell: 1.4, under: (g, G, k, q, c) => { spr(g, 'hole', G.mon.x, G.mon.y, 60 + q * 230, c * 6, .4 + q * .5); },
    fire: (G, k) => { const m = G.mon, set = new Set(G.liveHeads().map(h => h.id)); G.chain = []; G.pullSet = set; G.pullAt = { x: m.x, y: m.y }; G.until.pull = G.clock + .9; G.sound?.('scan'); G.hz.push({ k: 'hole', t: G.clock, until: G.clock + .95 }); G.later(.95, () => { if (G.pullSet === set) { G.pullSet = null; G.pullAt = null; } if (!G.alive() || m.dead || G.act) return; G.scramble(); kick(G, m.x, m.y, 760, 200); thud(G, 18); G.flash = .5; }); } },
  summon: { tell: 1.2, aim: (G, k) => { const l = SUMMON[G.rand() * SUMMON.length | 0]; k.who = l[0]; k.sub = l[1]; G.monArt?.(k.who); }, under: (g, G, k, q) => { const m = G.mon, sd = m.x < W / 2 ? 1 : -1, im = G.monArt?.(k.who); spr(g, 'hole', m.x + sd * 118, m.y, 120 * out(q * 2), G.clock * 7, .9); if (im?.complete && im.naturalWidth) { const s = 96 * back(q * 1.6); g.drawImage(im, m.x + sd * 118 - s / 2, m.y - s / 2, s, s); } },
    fire: (G, k) => { G.onCard?.(`${ATTACKS[k.sub].name}！`, 'warn'); const a = { kind: k.sub, n: ATTACKS[k.sub].amt(G.mon.power * .9, G.mon.lvl * .5) }; CAST[k.sub].aim?.(G, a); CAST[k.sub].fire(G, a); } },
};
const SUMMON = [['clock', 'tbomb'], ['octo', 'wrap'], ['octo', 'ink'], ['copier', 'copy'], ['bug', 'egg'], ['redo', 'erase'], ['sheet', 'cells'], ['ghost', 'possess'], ['kpi', 'brick']];
const count = (G, k) => G.heads.filter(o => o.kind === k && !o.die).length;
function junk(G, jk, x, y, r) { const j = G.add('', x, y); j.kind = 'junk'; j.jk = jk; j.r = r; return j; }

// ---------- 流程 ----------
export function initMon(G, M) {
  warmMon();
  return { ...M, hp: M.maxHp, t: M.gap * .4, next: 0, stun: 0, shield: 0, need: 0, dealt: 0, dead: false, x: W / 2, y: -200, vx: 0, vy: 0, r: M.boss === 'big' ? 72 : M.boss === 'mid' ? 66 : 58, inv: 0, rage: false, acts: [...M.acts],
    goal: { x: W / 2, y: G.H * .42 }, goalT: 0, rushT: 0, rdx: 0, rdy: 0, face: 1, sx: 1, sy: 1, rot: 0, al: 1, z: 0, cast: null, log: [], ent: 0, did: new Set() };
}
/** 進場：回傳 true 表示還在演 */
export function stepEnter(G, dt) {
  const m = G.mon; m.ent = Math.min(ENTER_SEC, m.ent + dt); const p = m.ent / ENTER_SEC;
  m.sx = m.sy = m.al = 1; m.rot = m.z = 0;
  ENTER[m.mon](G, m, p, (t, f) => { if (p >= t && !m.did.has(t)) { m.did.add(t); if (!m.skip) f(); } });
  if (p >= 1) { m.goalT = 0; m.vx = m.vy = 0; m.face = 1; if (!m.crawl) m.rot = 0; m.sx = m.sy = 1; }
  return p < 1;
}
/** 點一下跳過進場：直接站到定位 */
export function skipEnter(G) { const m = G.mon; m.skip = true; stepEnter(G, ENTER_SEC); G.until.dark = 0; G.fx = G.fx.filter(f => f.type !== 'spr'); }
/** 怪物這一格：集氣、預告、放招 */
export function stepCast(G, dt) {
  const m = G.mon, c = G.clock;
  if (c < G.until.freeze || c < m.stun || G.act) return;
  if (m.cast) { const k = m.cast; k.p += dt; if (k.p >= k.T) { m.cast = null; m.t = 0; m.z = 0; m.sx = m.sy = 1; if (!G.pal?.block()) { G.sound?.('hitme'); CAST[k.kind].fire(G, k); } G.onMonster?.('attack', k); if (m.twin && !k.twin && m.acts.length > 1) G.later(.9, () => { if (!m.dead && !m.cast && G.phase === 'play') begin(G, true); }); } return; }
  m.t += dt; if (m.t >= m.gap && c >= m.rushT) begin(G);
}
function begin(G, twin = false) {
  const m = G.mon, a = m.acts[m.next++ % m.acts.length], K = CAST[a.kind], k = { ...a, p: 0, T: K.tell * (m.tell || 1) * (m.rage ? .8 : 1), twin, arm: m.rage ? m.armor || 1 : 1 };
  K.aim?.(G, k); m.cast = k; m.sx = m.sy = 1; m.z = 0;
  G.onCard?.(`${twin ? '連招・' : ''}${ATTACKS[a.kind].name}！`, 'warn'); G.sound?.('tell'); G.onMonster?.('tell', a);
  if ((m.casts = (m.casts || 0) + 1) <= 3) G.text(m.x, m.y + m.r + 20, '快打斷牠！', 1.05, '#ffe066');
}
/** 受到攻擊：預告中就看能不能打斷；KPI 金盾看有沒有連夠 */
export function onStrike(G, ctx, near) {
  const m = G.mon, c = G.clock;
  if (m.need && c < m.shield && (ctx.src === 'skill' || (ctx.src === 'link' && ctx.n >= m.need))) { m.shield = 0; m.need = 0; G.ring(m.x, m.y, 200, '#ffd23f'); G.text(m.x, m.y - m.r - 20, '破盾！', 1.3, '#ffe066'); G.sound?.('break'); G.shake = Math.max(G.shake, 9); fly(G, 'shield', m.x, m.y, m.x, m.y, m.r * 2.8, .4, { grow: 1.6 }); }
  if (m.cast && (ctx.src === 'bomb' || ctx.src === 'skill' || (ctx.src === 'link' && (ctx.n >= (m.brk?.[0] || 7) || (near && ctx.n >= (m.brk?.[1] || 4)))))) crack(G, ctx);
}
/** 打中出招中的怪：地獄暴怒後有護甲，要打兩下才斷（技能一下就斷） */
function crack(G, ctx) {
  const m = G.mon, k = m.cast; k.arm = ctx.src === 'skill' ? 0 : (k.arm || 1) - 1;
  if (k.arm > 0) { G.text(m.x, m.y - m.r - 24, '再一下！', 1.35, '#ffe066'); G.sound?.('lock'); G.ring(m.x, m.y, 130, '#ffe066'); return; }
  breakCast(G, m.stunSec || 1.6, '打斷！');
}
/** 打斷正在出的招並暈眩（寵物「坂本龍喵」拍一下也走這裡） */
export function breakCast(G, sec, word) {
  const m = G.mon, c = G.clock; m.cast = null; m.t = m.gap * .15; m.z = 0; m.sx = m.sy = 1; m.rushT = Math.min(m.rushT, c); m.stun = Math.max(m.stun, c + sec);
  G.text(m.x, m.y - m.r - 24, word, 1.5, '#7bf0a8'); G.sound?.('break'); G.ring(m.x, m.y, 180, '#7bf0a8'); G.shake = Math.max(G.shake, 8); G.onMonster?.('break', m);
}
/** 走路。回傳 null＝位置已經自己算好 */
export function walk(G, dt) {
  const m = G.mon, k = m.cast; m.sx = m.sy = 1; m.z = 0; if (!m.crawl) m.rot = 0;
  if (k) { const q = k.p / k.T, f = CAST[k.kind].pose; if (f) f(m, q, G, k); else { m.sx = 1 + Math.sin(G.clock * 26) * .05; m.sy = 1 + q * .12; } return m.crawl ? null : [0, 0]; }
  return MOVE[m.mon](G, m, dt, G.clock);
}
/** 盤面上的東西：墨汁、掃描線、橡皮擦、倒數鬧鐘、孵蛋、當機 */
export function stepBoard(G) {
  const c = G.clock;
  for (const z of G.hz) {
    if (z.k === 'scan') { const y = (c - z.t) / 1 * (G.H + 60) - 30; for (const h of G.heads) if (h.kind === 'head' && h.y < y && !z['h' + h.id]) { z['h' + h.id] = 1; h.cp = c + z.sec; } }
    if (z.k === 'erase') { const q = (c - z.t) / .8, x = z.dir > 0 ? lerp(-50, W + 50, q) : lerp(W + 50, -50, q); z.x = x; for (const h of G.liveHeads()) if (!z.done.has(h.id) && Math.abs(h.y - z.y) < 52 && (h.x - x) * z.dir < 0) { z.done.add(h.id); if (!h.big && !G.chain.includes(h)) { h.t = other(G, h); h.pop = 1; h.vy -= 120; } } }
  }
  if (G.hz.length) G.hz = G.hz.filter(z => c < z.until);
  const live = G.phase === 'play';
  for (const h of G.heads) {
    if (h.die) continue;
    if (h.tb && c > h.tb) { h.tb = 0; if (live) { G.time = Math.max(1, G.time - 1); G.text(h.x, h.y - 20, '−1 秒', 1.2, '#ff8f7a'); G.sound?.('alarm'); G.ring(h.x, h.y, 90, '#ff7a66'); h.vy -= 500; G.shake = Math.max(G.shake, 6); } }
    if (h.hatch && c > h.hatch) { h.hatch = 0; G.kill(h); G.sound?.('squish'); if (live) for (const o of targets(G, 4, () => true, h)) { fly(G, 'bug', h.x, h.y, o.x, o.y, 40, .5, { spin: 3 }); G.later(.5, () => { if (!o.die && !G.chain.includes(o)) { o.t = other(G, o); o.pop = 1; } }); } }
    if (h.gl) { if (c > h.gl) h.gl = 0; else if (c > h.glT) { h.glT = c + 1.1; if (!G.chain.includes(h)) { h.t = other(G, h); h.pop = .6; } } }
    if (h.float && !h.seal) h.float = false;
  }
}
/** 有消除：擦掉附近的墨汁、解除旁邊的倒數鬧鐘 */
export function wipe(G, list) {
  for (const z of G.hz) if (z.k === 'ink' && list.some(h => Math.hypot(h.x - z.x, h.y - z.y) < z.r + 10)) z.until = Math.min(z.until, G.clock + .25);
  for (const o of G.heads) if (o.tb && !o.die && list.some(h => h !== o && Math.hypot(h.x - o.x, h.y - o.y) <= (h.r + o.r) * 1.35)) { o.tb = 0; o.pop = 1; }
}

// ---------- 畫面 ----------
/** 預告範圍（畫在大頭上、怪物下，半透明） */
export function drawUnder(g, G, c) { const k = G.mon?.cast; if (!k || G.mon.dead) return; g.save(); CAST[k.kind].under?.(g, G, k, k.p / k.T, c); g.restore(); }
/** 畫在大頭上面、怪物下面：標記、墨汁、掃描線、橡皮擦、漩渦 */
export function drawOver(g, G, c) {
  const k = G.mon?.cast;
  if (k && CAST[k.kind].mark && !G.mon.dead) { g.save(); g.lineWidth = 4; g.strokeStyle = `rgba(255,110,90,${.65 + Math.sin(c * 16) * .3})`; g.setLineDash([9, 7]); g.lineDashOffset = -c * 40; for (const h of k.list) if (!h.die) { g.beginPath(); g.arc(h.x, h.y, h.r * (1.35 - .3 * k.p / k.T), 0, TAU); g.stroke(); } g.restore(); }
  for (const z of G.hz) {
    if (z.k === 'ink') { const a = Math.min(1, (z.until - c) * 4), s = back((c - z.t) * 5); spr(g, 'ink', z.x, z.y, z.r * 2.5 * s, z.rot, a * .96); }
    if (z.k === 'scan') { const y = (c - z.t) * (G.H + 60) - 30, l = g.createLinearGradient(0, y - 60, 0, y + 8); l.addColorStop(0, 'rgba(190,255,240,0)'); l.addColorStop(.85, 'rgba(190,255,240,.5)'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, y - 60, W, 68); }
    if (z.k === 'erase' && z.x !== undefined) { spr(g, 'eraser', z.x, z.y + Math.sin(c * 40) * 6, 108, z.dir * .1); }
    if (z.k === 'hole') spr(g, 'hole', G.mon.x, G.mon.y, 290 * Math.min(1, (z.until - c) * 5), c * 12, .9);
  }
}
/** 大頭身上的狀態（座標已在大頭中心、跟著轉） */
export function drawState(g, G, h, rx, ry) {
  const c = G.clock;
  if (h.seal) {
    if (h.sb !== 'wisp') { g.fillStyle = h.sb === 'burn' ? 'rgba(30,18,14,.55)' : 'rgba(40,50,60,.36)'; g.beginPath(); g.ellipse(0, 0, rx * .97, ry * .97, 0, 0, TAU); g.fill(); } else { g.fillStyle = 'rgba(225,235,255,.42)'; g.beginPath(); g.ellipse(0, 0, rx * .97, ry * .97, 0, 0, TAU); g.fill(); }
    if (h.sb === 'wrap') spr(g, 'wrap', 0, 0, rx * 2.5, Math.sin(c * 3 + h.id) * .12);
    else if (h.sb === 'burn') spr(g, 'burn', 0, 0, rx * 2.45, h.id, 1, 1 + Math.sin(c * 11 + h.id) * .03);
    else if (h.sb === 'lock') spr(g, 'lock', 0, 2, rx * 1.35, -(h.a || 0));
    else if (h.sb === 'wisp') spr(g, 'wisp', rx * .3, -ry * .35, rx * 1.25, Math.sin(c * 4 + h.id) * .15 - (h.a || 0));
  }
  if (h.tb) { const l = h.tb - c; g.rotate(-(h.a || 0)); spr(g, 'clock', 0, 0, rx * 1.75 * (1 + (l < 2 ? Math.abs(Math.sin(c * 14)) * .14 : 0)), l < 2 ? Math.sin(c * 40) * .12 : 0); G.num(g, String(Math.ceil(l)), 0, 3, 23, '#fff', '#a02c1c'); g.rotate(h.a || 0); }
}
export function drawJunk(g, G, h, r) {
  const c = G.clock, k = h.jk || 'paper', l = h.hatch ? h.hatch - c : 9, sh = l < 2 ? Math.sin(c * 40) * .14 : 0;
  spr(g, k, h.x, h.y, r * 2.35, (k === 'egg' ? 0 : h.a || 0) + sh);
  if (k === 'brick' && h.hp < 2) { g.save(); g.translate(h.x, h.y); g.rotate(h.a || 0); g.strokeStyle = '#7a4a00'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-r * .7, -r * .6); g.lineTo(-r * .1, -r * .1); g.lineTo(-r * .35, r * .25); g.lineTo(r * .3, r * .8); g.stroke(); g.restore(); }
}
/** 怪物身上：預告的驚嘆號與倒數圈、KPI 金盾 */
export function drawAura(g, G, c) {
  const m = G.mon, r = m.r;
  if (m.cast) { const q = m.cast.p / m.cast.T; g.lineCap = 'round'; g.strokeStyle = 'rgba(40,10,10,.45)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r * 1.22, 0, TAU); g.stroke(); g.strokeStyle = '#ff5a48'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r * 1.22, -Math.PI / 2, -Math.PI / 2 + TAU * q); g.stroke(); spr(g, 'alert', r * .95, -r * .95, 46 * (back(q * 6) + Math.sin(c * 14) * .06)); }
  if (m.need && c < m.shield) { spr(g, 'shield', 0, 4, r * 2.7, 0, .82 + Math.sin(c * 5) * .08); G.num(g, `${m.need}+`, 0, 8, 34, '#fff', '#8a2a12'); }
}
/** 關燈：只有手指、怪物、泡泡附近看得到 */
let dk = null;
export function drawDark(g, G, c) {
  const left = G.until.dark - c; if (left <= 0) return; const H = G.H;
  if (!dk) { dk = document.createElement('canvas'); dk.width = 110; } if (dk.height !== Math.round(H / 4) + 10) dk.height = Math.round(H / 4) + 10;
  const q = dk.getContext('2d'), a = Math.min(1, left * 3) * .9; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 110, dk.height); q.fillStyle = `rgba(5,14,26,${a})`; q.fillRect(0, 0, 110, dk.height); q.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { q.drawImage(glow('#ffffff'), (x + 20 - r) / 4, (y + 20 - r) / 4, r / 2, r / 2); q.drawImage(glow('#ffffff'), (x + 20 - r) / 4, (y + 20 - r) / 4, r / 2, r / 2); };
  const P = G.pointer || G.lampAt || { x: W / 2, y: H * .72 }; G.lampAt = { x: P.x, y: P.y }; hole(P.x, P.y, 190); if (G.mon && !G.mon.dead) hole(G.mon.x, G.mon.y, 130); for (const h of G.chain) hole(h.x, h.y, 70); for (const h of G.heads) if (h.kind === 'bubble' && !h.die) hole(h.x, h.y, 60);
  g.drawImage(dk, -20, -20, 440, dk.height * 4);
}
/** 進場的名牌：關卡、名字、一句台詞 */
export function drawPlate(g, G) {
  const m = G.mon, p = m.ent / ENTER_SEC; if (p < .3 || G.phase !== 'ready' || G.readyShown) return;
  const q = out((p - .3) / .14), o = p > .93 ? (1 - p) / .07 : 1, y = G.H * .76, boss = m.boss === 'big' ? '大魔王' : m.boss === 'mid' ? '中魔王' : `第 ${m.id} 關`;
  g.save(); g.globalAlpha = o; g.translate(W / 2 + (1 - q) * (m.id % 2 ? 420 : -420), y); g.rotate(-.035);
  g.fillStyle = m.boss ? '#e8483a' : '#0e8f45'; g.fillRect(-240, -46, 480, 96); g.fillStyle = '#fff'; g.fillRect(-240, -40, 480, 84);
  g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Fredoka","Huninn","Noto Sans TC",system-ui,sans-serif';
  g.font = `700 13px ${F}`; const w = g.measureText?.(boss)?.width || 50; g.fillStyle = m.boss ? '#e8483a' : '#16b657'; g.beginPath(); g.roundRect(-w / 2 - 12, -55, w + 24, 24, 12); g.fill(); g.fillStyle = '#fff'; g.fillText(boss, 0, -42);
  g.fillStyle = '#0f5a35'; let s = 34; g.font = `700 ${s}px ${F}`; const nw = g.measureText?.(m.name)?.width || 0; if (nw > 330) g.font = `700 ${s * 330 / nw}px ${F}`; g.fillText(m.name, 0, -6); g.font = `600 15px ${F}`; g.fillStyle = '#4a7660'; g.fillText(`「${m.line}」`, 0, 25); g.restore();
}
export function drawSprFx(g, f, c) {   // fx type 'spr'
  const p = cl((c - f.t) / f.life), e = f.hold ? 1 : p, x = lerp(f.x, f.x2, e), y = lerp(f.y, f.y2, e) - Math.sin(e * Math.PI) * f.arc || lerp(f.y, f.y2, e);
  if (f.hold) spr(g, f.k, f.x2, f.y2, f.size); else spr(g, f.k, x, y, f.size * lerp(1, f.grow, p), f.rot + f.spin * p, p > .7 ? (1 - p) / .3 : 1);
}
