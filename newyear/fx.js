// 小遊戲共用的畫布特效：柔光、粒子、跳字、煙火。每個遊戲 makeFx(c, W) 拿一份自己的。
export const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function glow(rgb) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${rgb},.95)`); r.addColorStop(.35, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }
export const GOLD = glow('255,205,96'), WARM = glow('255,120,50'), WHITE = glow('255,250,225'), COOL = glow('120,205,255');
const HUE = ['255,206,110', '255,120,128', '150,196,255', '255,170,90', '214,150,255'], FONT = '"Noto Serif TC","Songti TC",serif';
export function makeFx(c, W) {
  let parts = [], texts = [], works = [], rings = [];
  const fx = {
    shake: 0, flash: 0,
    img(im, x, y, w, r = 0, a = 1) { const h = w * im.height / im.width; c.save(); c.globalAlpha *= a; c.translate(x, y); if (r) c.rotate(r); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); },
    lit(im, x, y, s, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(im, x - s / 2, y - s / 2, s, s); c.restore(); },
    say(x, y, t, o = {}) { if (o.big) for (const q of texts) if (q.big && Math.abs(q.y - y) < 50) q.age = q.life; texts.push({ x: Math.max(64, Math.min(W - 64, x)), y, t, age: 0, life: o.life || .9, size: o.size || 24, fill: o.fill || '#ffc94f', big: o.big }); },
    burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * (o.v || 220); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 60), g: o.g ?? 520, age: 0, life: rnd(.4, .9) * (o.life || 1), s: rnd(5, 14) * (o.s || 1), im: o.im || GOLD, r: 0, vr: 0 }); } if (parts.length > 240) parts.splice(0, parts.length - 240); },
    toss(p) { parts.push({ g: 900, age: 0, life: 1.3, r: 0, vr: 0, solid: true, ...p }); },
    ring(x, y, w) { rings.push({ x, y, w, age: 0, life: .45 }); },
    boom(x, y) { const col = HUE[Math.floor(rnd(0, 5))], n = calm ? 24 : 70, v = rnd(105, 175); works.push({ x, y, vx: 0, vy: 0, age: 0, life: .35, core: true }); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = v * (i % 3 ? rnd(.72, 1.02) : rnd(.2, .6)); works.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rnd(.9, 1.9), col: i % 3 ? col : '255,240,200', w: rnd(.7, 1.7), tw: rnd(0, 9) }); } },
    update(dt) {
      fx.shake = Math.max(0, fx.shake - dt * 28); fx.flash = Math.max(0, fx.flash - dt * 1.6); const live = p => (p.age += dt) < p.life;
      parts = parts.filter(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; return live(p); });
      works = works.filter(p => { const d = Math.exp(-1.9 * dt); p.vx *= d; p.vy = p.vy * d + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return live(p); });
      texts = texts.filter(live); rings = rings.filter(live);
    },
    drawWorks() { if (!works.length) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const p of works) { const q = p.age / p.life; if (p.core) { c.globalAlpha = 1 - q; const z = 60 + q * 150; c.drawImage(WHITE, p.x - z / 2, p.y - z / 2, z, z); continue; } const tail = .16 + q * .1; c.globalAlpha = Math.max(0, (1 - q) * (q > .5 ? .55 + .45 * Math.sin(p.age * 38 + p.tw) : 1)); c.strokeStyle = `rgb(${p.col})`; c.lineWidth = p.w * (1.2 - q * .6); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * tail, p.y - p.vy * tail); c.stroke(); } c.restore(); },
    drawParts(dy = 0) {
      for (const r of rings) { const q = r.age / r.life; c.save(); c.globalAlpha = 1 - q; c.strokeStyle = '#ffe08a'; c.lineWidth = 5 * (1 - q) + 1; c.beginPath(); c.ellipse(r.x, r.y + dy, r.w * (.6 + q * .75), r.w * (.16 + q * .2), 0, 0, TAU); c.stroke(); c.restore(); }
      for (const p of parts) { const a = 1 - p.age / p.life; if (p.solid) fx.img(p.im, p.x, p.y + dy, p.s, p.r, Math.min(1, a * 3)); else { const z = p.s * (1.2 + a); c.globalAlpha = a; c.drawImage(p.im, p.x - z / 2, p.y + dy - z / 2, z, z); c.globalAlpha = 1; } }
    },
    drawTexts() { for (const t of texts) { const q = t.age / t.life, s = t.big ? (q < .12 ? .5 + q / .12 * .62 : q < .2 ? 1.12 - (q - .12) * 1.5 : 1) : 1; fx.label(t.t, t.x, t.y - (t.big ? 14 : 42) * q, t.size * s, t.fill, Math.min(1, (1 - q) * 6)); } },
    label(t, x, y, size, fill, a = 1) { c.save(); c.globalAlpha = Math.max(0, a); c.font = `900 ${size}px ${FONT}`; const m = c.measureText(t).width; if (m > W - 24) c.font = `900 ${size * (W - 24) / m}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(4, size * .2); c.strokeStyle = '#5a0d12'; c.strokeText(t, x, y); const l = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); l.addColorStop(0, '#fffdf0'); l.addColorStop(1, fill); c.fillStyle = l; c.fillText(t, x, y); c.restore(); },
  };
  return fx;
}
