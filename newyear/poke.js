// 戳戳樂的畫面：柑仔店的紙板、戳破的紙洞、連線的金線、消掉後格子滑動。規則在 poke-logic.js。
import { createPoke, COLS, ROWS, KINDS } from './poke-logic.js?v=11';
import { stage, loader, mid, W } from './fair.js?v=11';
import { play } from './sound.js?v=11';
import { GOLD, WHITE, rnd } from './fx.js?v=11';
const ART = {}; export const loadPoke = loader('poke', ['shop', 'p1', 'p2', 'p3', 'hole', ...KINDS], ART);
const TEAR = ['#e23a35', '#f7c62e', '#2fa35c'];
export function startPoke(canvas, atlas, hooks, opt = {}) {
  const g = createPoke(); let S = 47, SY = 47, L = 0, T = 0, bg = null, lines = [], bad = null, moved = new Map(), pops = new Map(), hinted = null, hot = 0;
  const cx = x => L + (x + .5) * S, cy = y => T + (y + .5) * SY, xy = i => [i % COLS, Math.floor(i / COLS)], at = i => { const [x, y] = xy(i); return [cx(x), cy(y)]; };
  // 路徑可能繞到板子外圍：外圍只留半格寬
  const px = x => x < 0 ? L - 10 : x >= COLS ? L + COLS * S + 10 : cx(x), py = y => y < 0 ? T - 11 : y >= ROWS ? T + ROWS * SY + 11 : cy(y);
  const scrap = (i, n = 7) => { const [x, y] = at(i); for (let j = 0; j < n; j++) o.s.fx.toss({ x: x + rnd(-12, 12), y: y + rnd(-12, 12), vx: rnd(-130, 130), vy: rnd(-260, -60), s: rnd(5, 11), im: bits[Math.floor(rnd(0, 3))], vr: rnd(-9, 9), life: .8 }); };
  const bits = TEAR.map(col => { const v = document.createElement('canvas'); v.width = 16; v.height = 12; const q = v.getContext('2d'); q.fillStyle = col; q.beginPath(); q.moveTo(1, 3); q.lineTo(9, 0); q.lineTo(16, 5); q.lineTo(12, 12); q.lineTo(3, 10); q.fill(); return v; });
  const ev = {
    board: e => { moved = new Map(); if (e.n > 1) { o.s.fx.say(W / 2, o.s.H * .42, `第 ${e.n} 板`, { size: 46, big: 1, life: 1.4 }); if (e.say) o.s.fx.say(W / 2, o.s.H * .42 + 48, e.say, { size: 23, big: 1, life: 1.6 }); play('shuffle'); } },
    poke: e => { scrap(e.i); play('paper'); pops.set(g.cells[e.i].id, o.s.t); navigator.vibrate?.(8); }, pick: e => { play('red', e.n * 2); pops.set(g.cells[e.i].id, o.s.t); }, drop: () => play('tap'),
    no: e => { bad = { i: e.i, t: .45 }; const [x, y] = at(e.i); o.s.fx.say(x, y - 20, '被擋住了', { size: 17, fill: '#ffc3b6' }); play('thud'); },
    set: e => {
      lines.push(...e.links.map(p => ({ p, t: 0 }))); const pts = e.list.map(at); for (const [x, y] of pts) { o.s.fx.burst(x, y, 9, { v: 210 }); o.s.fx.toss({ x, y, vx: (W / 2 - x) * .8, vy: -330, s: S * .8, im: ART[e.kind], vr: rnd(-4, 4), life: .8 }); }
      const [x, y] = pts[2]; o.s.fx.say(x, y - 8, '+' + e.v, { size: e.kind === 'ingot' ? 32 : 25, big: e.kind === 'ingot' }); if (e.combo > 1) o.s.fx.say(W / 2, T - 24, `連消 ×${e.combo}`, { size: Math.min(34, 22 + e.combo * 1.5), big: 1 }); if (e.kind === 'sheep') o.s.fx.say(W / 2, T + SY * 4, `羊羊加 ${Math.round(e.more)} 秒`, { size: 27, big: 1, fill: '#bfe8ff' });
      play('pong', Math.min(6, e.combo - 1)); if (e.kind === 'sheep') play('baa', 1.2); if (e.kind === 'ingot') play('gold'); navigator.vibrate?.(14); hooks.bump?.();
    },
    rip: e => { for (const i of e.list) scrap(i, 3); o.s.fx.say(W / 2, T + SY * 4, '鞭炮把紙全炸開！', { size: 28, big: 1, life: 1.2 }); o.s.fx.shake = 9; play('cracker'); }, clear: e => { o.s.fx.say(W / 2, o.s.H * .3, `清光！+${e.v.toLocaleString('en-US')}`, { size: 36, big: 1, life: 1.4 }); o.s.fx.flash = .35; for (let i = 0; i < 4; i++) o.s.fx.boom(rnd(40, W - 40), rnd(110, 300)); play('fever'); },
    mix: () => { o.s.fx.say(W / 2, o.s.H * .42, '沒得連了，重新排過', { size: 27, big: 1, life: 1.3 }); play('shuffle'); }, over: () => { o.s.fx.say(W / 2, o.s.H * .42, '時間到！', { size: 52, big: 1, life: 1.3 }); },
  };
  const o = {
    g, ev, spot: at, ready: '開戳！', end: 1.2,
    resize() {
      const H = o.s.H, im = ART.shop, k = im.width / W, h0 = im.height / k, a = h0 * .2, b = h0 * .2, cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(o.s.k, o.s.k); c.imageSmoothingQuality = 'high';
      c.drawImage(im, 0, a * k, im.width, (h0 - a - b) * k, 0, a - 1, W, H - a - b + 2); c.drawImage(im, 0, 0, im.width, a * k, 0, 0, W, a); c.drawImage(im, 0, (h0 - b) * k, im.width, b * k, 0, H - b, W, b); bg = cv;   // 紙板中段是素面，拉長看不出來
      const t0 = Math.max(118, h0 * .175 + 16), t1 = H - h0 * .15 - 14; S = 48; SY = Math.min(54, (t1 - t0 - 12) / ROWS); S = Math.min(48, SY + 3); L = (W - S * COLS) / 2; T = t0 + (t1 - t0 - SY * ROWS) / 2 + 2;
    },
    down(x, y) { const i = Math.floor((x - L) / S), j = Math.floor((y - T) / SY); if (i >= 0 && j >= 0 && i < COLS && j < ROWS) { hinted = null; g.tap(j * COLS + i); } },
    update(dt) {
      lines = lines.filter(l => (l.t += dt) < .5); if (bad && (bad.t -= dt) <= 0) bad = null; g.cells.forEach((q, i) => { if (!q) return; const [x, y] = at(i), m = moved.get(q.id); if (!m) moved.set(q.id, { x, y }); else { const e = Math.min(1, dt * 14); m.x += (x - m.x) * e; m.y += (y - m.y) * e; } });
      if (g.idle > 6 && !hinted && !g.over) { const f = g.find(true); hinted = f || (g.find() || []).filter(i => g.cells[i].paper); } if (g.idle < 6) hinted = null; const h = g.t < 10; if (h && !hot) hooks.hurry?.(true); if (!h && hot) hooks.hurry?.(false); hot = h; if (h && Math.ceil(g.t) !== Math.ceil(g.t + dt)) play('tick', Math.ceil(g.t));
    },
    draw() {
      const { c, fx, t } = o.s; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.restore();
      c.strokeStyle = '#b98a4a55'; c.lineWidth = 1; c.fillStyle = '#e2c08b66'; for (let i = 0; i < COLS * ROWS; i++) if (!g.cells[i]) { const [x, y] = at(i); c.beginPath(); c.roundRect(x - S * .36, y - SY * .36, S * .72, SY * .72, 8); c.fill(); c.stroke(); }
      const list = g.cells.map((q, i) => [q, i]).filter(q => q[0]).sort((a, b) => g.sel.includes(a[1]) - g.sel.includes(b[1]));
      for (const [q, i] of list) {
        const m = moved.get(q.id); if (!m) continue; const on = g.sel.includes(i), hint = hinted?.includes(i), pop = Math.max(0, 1 - (t - (pops.get(q.id) ?? -9)) * 5), sh = bad?.i === i ? Math.sin(bad.t * 60) * 4 : 0, x = m.x + sh, y = m.y - (on ? 3 : 0) + (hint ? Math.sin(t * 8) * 2.5 : 0), w = S * .98 * (1 + pop * .14 + (on ? .05 : 0)), h = SY * .98 * (1 + pop * .14 + (on ? .05 : 0));
        if (on || hint) { fx.lit(GOLD, x, y, S * 1.9, on ? .9 : .5 + .3 * Math.sin(t * 8)); } c.drawImage(q.paper ? ART['p' + q.paper] : ART.hole, x - w / 2, y - h / 2, w, h);
        if (!q.paper) { const z = Math.min(S, SY) * (.74 + pop * .12); c.drawImage(ART[q.k], x - z / 2, y - z / 2 + 1, z, z); } if (on) { c.strokeStyle = '#ffdf6b'; c.lineWidth = 3.5; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 9); c.stroke(); c.strokeStyle = '#8d0f16'; c.lineWidth = 1; c.stroke(); }
      }
      const wire = (p, a, w) => { c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; for (const [col, k] of [['#8d0f16', w + 5], ['#ffd257', w], ['#fffbe0', w * .35]]) { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](px(x), py(y))); c.stroke(); } c.restore(); };
      for (const p of g.links) wire(p, .95, 5); for (const l of lines) wire(l.p, 1 - l.t * 2, 7);
      if (!g.over && o.s.count <= 0 && g.stat.sets === 0 && !g.sel.length) fx.label('找三個一樣、連得起來的', W / 2, T - 20, 18, '#ffd35c'); else if (g.sel.length && g.sel.length < 3) fx.label(`再找 ${3 - g.sel.length} 個`, W / 2, T - 20, 18, '#ffd35c');
      fx.drawWorks(); fx.drawParts(); fx.drawTexts();
    },
  };
  return stage(canvas, o, hooks, opt);
}
