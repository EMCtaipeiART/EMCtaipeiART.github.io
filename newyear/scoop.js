// 撈元寶的畫面：從正上方看的木水缸、水光、影子、紙網。規則在 scoop-logic.js。
import { createScoop, THINGS, R, PW } from './scoop-logic.js?v=13';
import { stage, loader, mid, W } from './fair.js?v=13';
import { play } from './sound.js?v=13';
import { GOLD, WHITE, glow, rnd, TAU } from './fx.js?v=13';
const ART = {}; export const loadScoop = loader('scoop', ['tub', 'net1', 'net2', 'net3', ...Object.keys(THINGS)], ART);
const DROP = glow('190,245,255'), OX = 20;
export function startScoop(canvas, atlas, hooks, opt = {}) {
  let H0 = canvas.getBoundingClientRect(), OY = 118, bg = null, water = null; const hgtOf = H => H - OY - 104, g = createScoop(Math.random, hgtOf(H0.height / H0.width * W)); let hold = null, seen = false, net = { x: PW / 2, y: g.hgt * .6, z: 1 }, waves = [], torn = 0, hot = false, soak = 0, bowl = 0;
  const X = x => x + OX, Y = y => y + OY, wave = (x, y, n = 1) => { for (let i = 0; i < n; i++) waves.push({ x, y, t: -i * .16 }); };
  const ev = {
    dip: e => { wave(e.x, e.y, 2); play('dep'); play('drop', 1); }, empty: e => { wave(e.x, e.y); play('drop', 0); }, heavy: () => { o.s.fx.say(W / 2, Y(g.hgt * .4), '太重了！', { size: 30, big: 1, fill: '#ffc3b6' }); }, fresh: () => play('tap'),
    tear: e => { torn = .9; o.s.fx.say(X(e.x), Y(e.y) - 52, '紙破了！', { size: 29, big: 1, fill: '#ffc3b6' }); o.s.fx.shake = 7; o.s.fx.burst(X(e.x), Y(e.y), 18, { v: 230, im: DROP }); wave(e.x, e.y, 3); play('paper'); play('lose'); navigator.vibrate?.(50); hooks.hearts?.(g.nets); },
    catch: e => {
      const x = X(e.x), y = Y(e.y); wave(e.x, e.y, 2); o.s.fx.burst(x, y, 16, { v: 260, im: DROP }); if (e.n) bowl = .6;
      for (const q of e.list) o.s.fx.toss(q.k === 'crab' ? { x: X(q.x), y: Y(q.y), vx: rnd(-160, 160), vy: -360, s: THINGS.crab.r * 2.4, im: ART.crab, vr: 7 } : { x: X(q.x), y: Y(q.y), vx: rnd(-50, 50), vy: rnd(-520, -400), s: THINGS[q.k].r * (q.k in { red: 1, black: 1, koi: 1, goldkoi: 1 } ? 1.7 : 2.2), im: ART[q.k], r: q.a, vr: rnd(-3, 3), life: 1 });
      if (e.v) o.s.fx.say(x, y - 56, '+' + e.v.toLocaleString('en-US'), { size: e.v >= 400 ? 36 : 26, big: 1 }); if (e.n > 1) o.s.fx.say(x, y - 92, `一網 ${e.n} 個 ×${e.times.toFixed(1)}`, { size: 21, big: 1, fill: '#ffe9a8' });
      if (e.crab) { o.s.fx.say(x, y + 30, '螃蟹夾破紙！', { size: 21, fill: '#ffc3b6' }); play('askBad'); o.s.fx.shake = 5; } if (e.lotus) o.s.fx.say(W / 2, Y(g.hgt * .3), '蓮花補紙網', { size: 25, big: 1, fill: '#ffc9e0' }); if (e.turtle) o.s.fx.say(W / 2, Y(g.hgt * .3) + 34, '烏龜加 4 秒', { size: 25, big: 1, fill: '#bff5b5' });
      if (e.v) { play('gold'); play('red', Math.min(10, e.n * 2)); if (e.v >= 600) { play('saved'); o.s.fx.flash = .2; } } navigator.vibrate?.(16);
    }, over: () => { o.s.fx.say(W / 2, o.s.H * .42, g.nets ? '時間到！' : '紙網用完了', { size: 46, big: 1, life: 1.4 }); },
  };
  const aim = (x, y, touch) => g.move(x - OX, y - OY - (touch ? 62 : 0));
  const o = {
    g, ev, ready: '開撈！', end: 1.2,
    resize() {
      const H = o.s.H, im = ART.tub, k = im.width / W, h0 = im.height / k, up = OY - h0 * .148, a = h0 * .3, b = h0 * .3, cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(o.s.k, o.s.k); c.imageSmoothingQuality = 'high'; g.hgt = hgtOf(H);
      const m0 = up + a, m1 = H - b, mh = h0 - a - b; c.drawImage(im, 0, 0, im.width, 6, 0, 0, W, up + 1);
      // 中段照原比例鋪，不夠長就上下翻轉接著鋪，水紋和木框才不會被拉長
      for (let y = m0, i = 0; y < m1 + 62; y += mh - .5, i++) { const h = Math.min(mh, m1 + 62 - y); c.save(); if (i % 2) { c.translate(0, y); c.scale(1, -1); c.drawImage(im, 0, (a + mh - h) * k, im.width, h * k, 0, -h, W, h); } else c.drawImage(im, 0, a * k, im.width, h * k, 0, y, W, h); c.restore(); }
      c.drawImage(im, 0, 0, im.width, a * k, 0, up, W, a); const low = document.createElement('canvas'); low.width = im.width; low.height = Math.round(b * k); const q = low.getContext('2d'); q.drawImage(im, 0, im.height - low.height, im.width, low.height, 0, 0, im.width, low.height); q.globalCompositeOperation = 'destination-in'; const l = q.createLinearGradient(0, 0, 0, 60 * k); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, '#000'); q.fillStyle = l; q.fillRect(0, 0, im.width, low.height); c.drawImage(low, 0, H - b, W, b); bg = cv; water = [OX, OY, PW, g.hgt];   // low：下緣淡進來，看不到接縫
    },
    down(x, y, id, touch) { if (hold) return; hold = { id, touch }; aim(x, y, touch); g.path = 0; net.x = g.x; net.y = g.y; g.dipIn(); }, move(x, y, id, touch) { if (hold ? hold.id === id : !touch) aim(x, y, touch); if (!g.down) g.path = 0; },
    up(x, y, id) { if (hold?.id !== id) return; hold = null; if (g.down && g.stat.got + 1) g.lift(); }, calm() { if (hold) { hold = null; g.lift(); } },
    update(dt) { net.x += (g.x - net.x) * Math.min(1, dt * 30); net.y += (g.y - net.y) * Math.min(1, dt * 30); net.z += ((g.down ? 0 : 1) - net.z) * Math.min(1, dt * 16); waves = waves.filter(w => (w.t += dt) < .8); torn = Math.max(0, torn - dt); bowl = Math.max(0, bowl - dt); if (g.down && (soak += dt) > .3) { soak = 0; wave(g.x, g.y); } const h = g.t < 10; if (h && !hot) hooks.hurry?.(true); if (!h && hot) hooks.hurry?.(false); hot = h; if (h && !g.over && Math.ceil(g.t) !== Math.ceil(g.t + dt)) play('tick', Math.ceil(g.t)); if (g.stat.got) seen = true; },
    draw() {
      const { c, fx, t } = o.s, [wx, wy, ww, wh] = water; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.restore(); c.save(); c.beginPath(); c.roundRect(wx - 4, wy - 4, ww + 8, wh + 8, 50); c.clip();
      for (const q of g.list) { const s = THINGS[q.k].r; c.fillStyle = '#05507a40'; c.beginPath(); c.ellipse(X(q.x) + 7, Y(q.y) + 12, s * .8, s * .7, 0, 0, TAU); c.fill(); }
      const inside = g.down ? g.over_() : []; if (g.down || net.z < .6) drawNet(true);
      for (const q of g.list) { const fish = q.k === 'red' || q.k === 'black' || q.k === 'koi' || q.k === 'goldkoi', im = ART[q.k], turn = fish || q.k === 'turtle' ? q.a + Math.PI / 2 + Math.sin(q.ph * (fish ? 9 : 4)) * .09 : Math.sin(q.ph * 1.2) * .16, w = THINGS[q.k].r * (fish ? 1.75 : 2.15), on = inside.includes(q); if (on) fx.lit(WHITE, X(q.x), Y(q.y), w * 2.1, .5); if (q.k === 'goldkoi' || q.k === 'big') fx.lit(GOLD, X(q.x), Y(q.y), w * 2.4, .35); c.globalAlpha = Math.min(1, q.born * 3); mid(c, im, X(q.x), Y(q.y) + Math.sin(q.ph * 2) * 1.5, w * (on ? 1.07 : 1), turn); c.globalAlpha = 1; }
      // 水光慢慢漂：拿底圖的水面疊一層
      c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .5; const k = o.s.k, dx = Math.sin(t * .5) * 14, dy = Math.cos(t * .37) * 16; c.drawImage(bg, (wx + 24) * k, (wy + 24) * k, (ww - 48) * k, (wh - 48) * k, wx - 24 + dx, wy - 24 + dy, ww + 48, wh + 48); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      for (const w of waves) if (w.t > 0) { const q = w.t / .8; c.globalAlpha = (1 - q) * .7; c.strokeStyle = '#f2ffff'; c.lineWidth = 3 * (1 - q) + .6; c.beginPath(); c.arc(X(w.x), Y(w.y), R * (.75 + q * .9), 0, TAU); c.stroke(); } c.globalAlpha = 1; c.restore();
      if (!g.down && net.z >= .6) drawNet(false);
      if (!seen && o.s.count <= 0 && !g.over) fx.label(g.down ? '網到了就放開' : '按住下水，放開撈起', W / 2, Y(g.hgt) + 44, 20, '#ffe08a');
      fx.drawWorks(); fx.drawParts(); fx.drawTexts();
    },
  };
  function drawNet(wet) {
    if (g.over && !g.nets) return; const { c, fx } = o.s, im = torn > .15 ? ART.net3 : g.paper < 42 ? ART.net2 : ART.net1, w = R * 2.24 * (1 + net.z * .13), h = w * im.height / im.width, x = X(net.x), y = Y(net.y) - net.z * 13, top = w * .5; if (g.swap > 0 && torn <= .15) return;
    if (!wet) { c.fillStyle = '#04305040'; c.beginPath(); c.arc(X(net.x) + 12, Y(net.y) + 20, R, 0, TAU); c.fill(); } c.save(); c.globalAlpha = wet ? .82 : 1; const shake = g.down && g.paper < 25 ? Math.sin(o.s.t * 60) * 1.6 : 0; c.drawImage(im, x - w / 2 + shake, y - top, w, h); c.restore();
    if (g.swap <= 0) { const p = Math.max(0, g.paper / 100); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#0a2a3a99'; c.beginPath(); c.arc(x, y, w / 2 + 6, -Math.PI * .9, -Math.PI * .1); c.stroke(); c.strokeStyle = p < .3 ? '#ff5a3c' : p < .55 ? '#ffc23c' : '#8ff08a'; c.beginPath(); c.arc(x, y, w / 2 + 6, -Math.PI * .9, -Math.PI * (.9 - .8 * p)); c.stroke(); }
  }
  return stage(canvas, o, hooks, opt);
}
