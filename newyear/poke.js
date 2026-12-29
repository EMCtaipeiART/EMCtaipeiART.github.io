// 戳戳樂的畫面：柑仔店的紙板、戳破的紙洞、連線的金線、消掉後格子滑動；加分關是翻牌，前面會先問要不要玩。規則在 poke-logic.js。
import { createPoke, bonusOf, EVERY, KINDS } from './poke-logic.js?v=17';
import { stage, loader, W } from './fair.js?v=17';
import { play } from './sound.js?v=17';
import { GOLD, WHITE, rnd } from './fx.js?v=17';
const ART = {}; export const loadPoke = loader('poke', ['shop', 'p1', 'p2', 'p3', 'hole', ...KINDS], ART);
const TEAR = ['#e23a35', '#f7c62e', '#2fa35c'];
export function startPoke(canvas, atlas, hooks, opt = {}) {
  const g = createPoke(); let S = 47, SY = 47, L = 0, T = 0, bg = null, lines = [], bad = null, moved = new Map(), pops = new Map(), hinted = null, hot = 0, t0 = 0, t1 = 0, flips = new Map();
  const cx = x => L + (x + .5) * S, cy = y => T + (y + .5) * SY, xy = i => [i % g.cols, Math.floor(i / g.cols)], at = i => { const [x, y] = xy(i); return [cx(x), cy(y)]; };
  // 路徑可能繞到板子外圍：外圍只留半格寬
  const px = x => x < 0 ? L - 10 : x >= g.cols ? L + g.cols * S + 10 : cx(x), py = y => y < 0 ? T - 11 : y >= g.rows ? T + g.rows * SY + 11 : cy(y);
  const scrap = (i, n = 7) => { const [x, y] = at(i); for (let j = 0; j < n; j++) o.s.fx.toss({ x: x + rnd(-12, 12), y: y + rnd(-12, 12), vx: rnd(-130, 130), vy: rnd(-260, -60), s: rnd(5, 11), im: bits[Math.floor(rnd(0, 3))], vr: rnd(-9, 9), life: .8 }); };
  const bits = TEAR.map(col => { const v = document.createElement('canvas'); v.width = 16; v.height = 12; const q = v.getContext('2d'); q.fillStyle = col; q.beginPath(); q.moveTo(1, 3); q.lineTo(9, 0); q.lineTo(16, 5); q.lineTo(12, 12); q.lineTo(3, 10); q.fill(); return v; });
  const big = (y, t, size, life) => o.s.fx.say(W / 2, y, t, { size, big: 1, life }); let asked = 0;
  /** 板子大小每關不同，格子盡量放大 */
  function fit() { const room = t1 - t0; SY = Math.min(74, room / g.rows); S = Math.min(74, 356 / g.cols, SY + 4); SY = Math.min(SY, S * 1.14); L = (W - S * g.cols) / 2; T = t0 + (room - SY * g.rows) / 2; }
  const card = () => { const h = 316, y = (o.s.H - h) / 2 + 6; return { x: 33, y, w: W - 66, h, yes: [W / 2 - 112, y + h - 122, 224, 54], no: [W / 2 - 80, y + h - 56, 160, 38] }; };
  const inside = ([a, b, w, h], x, y, m = 6) => x > a - m && x < a + w + m && y > b - m && y < b + h + m, quit = () => [W - 88, t0 - 36, 68, 28];
  const ev = {
    board: e => { moved = new Map(); flips = new Map(); fit(); const y = o.s.H * .42; if (e.n > 1) { big(y, `第 ${e.n} 關`, 46, 1.3); if (e.say) o.s.fx.say(W / 2, y + 52, e.say, { size: 23, big: 1, life: 1.6 }); if (e.plus) o.s.fx.say(W / 2, y + 104, `這關多 ${e.plus} 秒`, { size: 23, big: 1, life: 1.6, fill: '#bfe8ff' }); play('shuffle'); } },
    offer: () => { hot && hooks.hurry?.(false); hot = 0; setTimeout(() => play('charm'), 350); asked = o.s.t; }, skip: () => play('tap'),
    bonus: e => { moved = new Map(); flips = new Map(); fit(); big(o.s.H * .42, '加分關', 52, 1.2); play('fever'); }, miss: () => { play('thud'); }, shut: e => { for (const id of e.ids) flips.set(id, { t: o.s.t, open: 0 }); play('paper'); },
    fail: () => { big(o.s.H * .3, '時間到，這次沒加秒', 27, 1.3); play('lose'); },
    gain: e => { big(o.s.H * .36, `剩 ${e.sec} 秒！`, 44, 2.2); o.s.fx.say(W / 2, o.s.H * .36 + 56, `接下來 ${EVERY} 關，每關多 ${e.sec} 秒`, { size: 25, big: 1, life: 2.2, fill: '#bfe8ff' }); o.s.fx.flash = .35; for (let i = 0; i < 5; i++) o.s.fx.boom(rnd(40, W - 40), rnd(110, 320)); play('fever'); },
    poke: e => { const id = e.id; scrap(e.i, g.mode === 'bonus' ? 3 : 7); play('paper'); if (g.mode === 'bonus') flips.set(id, { t: o.s.t, open: 1 }); else pops.set(id, o.s.t); navigator.vibrate?.(8); }, pick: e => { play('red', 2); pops.set(e.id, o.s.t); }, drop: () => play('tap'),
    no: e => { bad = { i: e.i, t: .45 }; const [x, y] = at(e.i); o.s.fx.say(x, y - 20, '被擋住了', { size: 17, fill: '#ffc3b6' }); play('thud'); },
    set: e => {
      lines.push(...e.links.map(p => ({ p, t: 0 }))); const pts = e.list.map(at); for (const [x, y] of pts) { o.s.fx.burst(x, y, 9, { v: 210 }); o.s.fx.toss({ x, y, vx: (W / 2 - x) * .8, vy: -330, s: S * .8, im: ART[e.kind], vr: rnd(-4, 4), life: .8 }); }
      const [x, y] = pts[1]; o.s.fx.say(x, y - 8, '+' + e.v, { size: e.kind === 'ingot' ? 32 : 25, big: e.kind === 'ingot' }); if (e.combo > 1) o.s.fx.say(W / 2, T + 6, `連消 ×${e.combo}`, { size: Math.min(34, 22 + e.combo * 1.5), big: 1 }); if (e.kind === 'sheep') o.s.fx.say(W / 2, o.s.H * .45, `羊羊加 ${Math.round(e.more)} 秒`, { size: 27, big: 1, fill: '#bfe8ff' });
      play('pong', Math.min(6, e.combo - 1)); if (e.kind === 'sheep') play('baa', 1.2); if (e.kind === 'ingot') play('gold'); navigator.vibrate?.(14); hooks.bump?.();
    },
    rip: e => { for (const i of e.list) scrap(i, 3); o.s.fx.say(W / 2, o.s.H * .45, '鞭炮把紙全炸開！', { size: 28, big: 1, life: 1.2 }); o.s.fx.shake = 9; play('cracker'); }, clear: e => { big(o.s.H * .28, `過關！+${e.v.toLocaleString('en-US')}`, 34, 1.4); o.s.fx.flash = .35; for (let i = 0; i < 4; i++) o.s.fx.boom(rnd(40, W - 40), rnd(110, 300)); play('fever'); },
    mix: () => { o.s.fx.say(W / 2, o.s.H * .42, '沒得連了，重新排過', { size: 27, big: 1, life: 1.3 }); play('shuffle'); }, over: () => { o.s.fx.say(W / 2, o.s.H * .42, '時間到！', { size: 52, big: 1, life: 1.3 }); },
  };
  const o = {
    g, ev, spot: at, ready: '開戳！', end: 1.2,
    resize() {
      const H = o.s.H, im = ART.shop, k = im.width / W, h0 = im.height / k, a = h0 * .2, b = h0 * .2, cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(o.s.k, o.s.k); c.imageSmoothingQuality = 'high';
      c.drawImage(im, 0, a * k, im.width, (h0 - a - b) * k, 0, a - 1, W, H - a - b + 2); c.drawImage(im, 0, 0, im.width, a * k, 0, 0, W, a); c.drawImage(im, 0, (h0 - b) * k, im.width, b * k, 0, H - b, W, b); bg = cv;   // 紙板中段是素面，拉長看不出來
      t0 = Math.max(118, h0 * .175 + 16) + 26; t1 = H - h0 * .15 - 12; fit();
    },
    down(x, y) {
      if (g.mode === 'offer') { if (o.s.t - asked < .7) return; const q = card(); if (inside(q.yes, x, y)) g.choose(true); else if (inside(q.no, x, y)) g.choose(false); return; }
      if (g.mode === 'bonus' && inside(quit(), x, y)) { g.skip(); return; }
      const i = Math.floor((x - L) / S), j = Math.floor((y - T) / SY); if (i >= 0 && j >= 0 && i < g.cols && j < g.rows) { hinted = null; g.tap(j * g.cols + i); }
    },
    update(dt) {
      lines = lines.filter(l => (l.t += dt) < .5); if (bad && (bad.t -= dt) <= 0) bad = null; g.cells.forEach((q, i) => { if (!q) return; const [x, y] = at(i), m = moved.get(q.id); if (!m) moved.set(q.id, { x, y }); else { const e = Math.min(1, dt * 14); m.x += (x - m.x) * e; m.y += (y - m.y) * e; } });
      if (g.mode === 'board' && g.idle > 6 && !hinted && !g.over) { const f = g.find(true); hinted = f || (g.find() || []).filter(i => g.cells[i].paper); } if (g.idle < 6) hinted = null; const h = g.t < 10 && (g.mode === 'board' || g.mode === 'bonus'); if (h && !hot) hooks.hurry?.(true); if (!h && hot) hooks.hurry?.(false); hot = h; if (h && Math.ceil(g.t) !== Math.ceil(g.t + dt)) play('tick', Math.ceil(g.t));
    },
    draw() {
      const { c, fx, t } = o.s; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.restore();
      c.strokeStyle = '#b98a4a55'; c.lineWidth = 1; c.fillStyle = '#e2c08b66'; for (let i = 0; i < g.cols * g.rows; i++) if (!g.cells[i]) { const [x, y] = at(i); c.beginPath(); c.roundRect(x - S * .36, y - SY * .36, S * .72, SY * .72, 8); c.fill(); c.stroke(); }
      if (g.mode === 'bonus' || g.mode === 'gain') dim(.86);
      const list = g.cells.map((q, i) => [q, i]).filter(q => q[0]).sort((a, b) => g.sel.includes(a[1]) - g.sel.includes(b[1]));
      for (const [q, i] of list) {
        const m = moved.get(q.id); if (!m) continue; const F = flips.get(q.id), f = F ? Math.min(1, (t - F.t) * 5.5) : 1, turn = Math.abs(Math.cos(f * Math.PI)), paper = F ? (F.open ? f < .5 : f >= .5) : !!q.paper, on = g.sel.includes(i), hint = hinted?.includes(i), pop = Math.max(0, 1 - (t - (pops.get(q.id) ?? -9)) * 5), sh = bad?.i === i ? Math.sin(bad.t * 60) * 4 : 0, x = m.x + sh, y = m.y - (on ? 3 : 0) + (hint ? Math.sin(t * 8) * 2.5 : 0), w = S * .98 * Math.max(.04, turn) * (1 + pop * .14 + (on ? .05 : 0)), h = SY * .98 * (1 + pop * .14 + (on ? .05 : 0));
        if (on || hint) { fx.lit(GOLD, x, y, S * 1.9, on ? .9 : .5 + .3 * Math.sin(t * 8)); } c.drawImage(paper ? ART['p' + (q.paper || q.was)] : ART.hole, x - w / 2, y - h / 2, w, h);
        if (!paper) { const z = Math.min(S, SY) * (.76 + pop * .12), zw = z * Math.max(.04, turn); c.drawImage(ART[q.k], x - zw / 2, y - z / 2 + 1, zw, z); } if (on && turn > .6) { c.strokeStyle = g.back ? '#ff8a6b' : '#ffdf6b'; c.lineWidth = 3.5; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 9); c.stroke(); c.strokeStyle = '#8d0f16'; c.lineWidth = 1; c.stroke(); }
      }
      const wire = (p, a, w) => { c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; for (const [col, k] of [['#8d0f16', w + 5], ['#ffd257', w], ['#fffbe0', w * .35]]) { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](px(x), py(y))); c.stroke(); } c.restore(); };
      for (const l of lines) wire(l.p, 1 - l.t * 2, 7);
      if (g.mode !== 'offer') head(); fx.drawWorks(); fx.drawParts(); if (g.mode === 'offer') ask(); fx.drawTexts();
    },
  };
  const dim = a => { const { c } = o.s; c.fillStyle = `rgba(122,18,26,${a})`; c.beginPath(); c.roundRect(L - 8, T - 8, S * g.cols + 16, SY * g.rows + 16, 14); c.fill(); c.strokeStyle = '#f2c65c'; c.lineWidth = 2.5; c.stroke(); };
  /** 板子上方一排：第幾關、離加分關還有幾格、這輪每關多幾秒 */
  function head() {
    const { c } = o.s, y = t0 - 22; if (g.mode === 'bonus') { txt('翻兩個一樣的', 92, y + 1, 19, '#8d1218'); const [a, b, w, h] = quit(); c.fillStyle = '#5a0d12e6'; c.beginPath(); c.roundRect(a, b, w, h, 14); c.fill(); c.strokeStyle = '#e9b850'; c.lineWidth = 1.5; c.stroke(); txt('略過', a + w / 2, b + h / 2 + 1, 15, '#ffe9b8'); return; } if (g.mode === 'gain') return;
    txt(`第 ${g.level} 關`, 62, y + 1, 21, '#8d1218'); const n = (g.level - 1) % EVERY;
    for (let i = 0; i <= EVERY; i++) { const x = W / 2 - 56 + i * 20 + (i === EVERY ? 6 : 0); if (i === EVERY) { c.drawImage(ART.ingot, x - 13, y - 14, 28, 28); break; } c.beginPath(); c.arc(x, y, i === n ? 7 : 5.5, 0, 7); c.fillStyle = i < n ? '#ffcf4a' : i === n ? '#e2322d' : '#5a0d1288'; c.fill(); c.strokeStyle = i === n ? '#ffe9a8' : '#8a5a1c'; c.lineWidth = i === n ? 2.5 : 1.2; c.stroke(); }
    if (g.plus) txt(`每關 +${g.plus} 秒`, W - 66, y + 1, 17, '#1f5f8f');
  }
  const txt = (t, x, y, size, fill, w = 900) => { const { c } = o.s; c.font = `${w} ${size}px "Noto Serif TC","Songti TC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(t, x, y); };
  /** 加分關前的邀請卡 */
  function ask() {
    const { c, fx, t, H } = o.s, q = card(), e = Math.min(1, (t - asked) * 4), z = 1 - (1 - e) ** 3, B = bonusOf(g.bonus); c.save(); c.globalAlpha = z; c.fillStyle = '#12040ab8'; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.scale(.86 + z * .14, .86 + z * .14); c.translate(-W / 2, -H / 2);
    const box = (x, y, w, h, r, a, b, line, lw) => { const l = c.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, a); l.addColorStop(1, b); c.fillStyle = l; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
    c.shadowColor = '#0009'; c.shadowBlur = 26; c.shadowOffsetY = 10; box(q.x, q.y, q.w, q.h, 22, '#c3222a', '#7d0d17'); c.shadowColor = 'transparent'; box(q.x, q.y, q.w, q.h, 22, '#c3222a', '#7d0d17', '#f2c65c', 3); box(q.x + 11, q.y + 52, q.w - 22, 126, 13, '#fff6dd', '#f6dfae', '#d9a441', 1.5);
    fx.label('加分關', W / 2, q.y + 28, 31, '#ffd35c'); const yy = q.y + 92; ['duck', 0, 'duck', 0].forEach((k, i) => { const s = 46, x = W / 2 - 78 + i * 52; c.drawImage(k ? ART.hole : ART['p' + (i === 1 ? 1 : 3)], x - s / 2, yy - s / 2, s, s); if (k) c.drawImage(ART[k], x - 18, yy - 17, 36, 36); });
    txt(`${B.cols * B.rows} 格全蓋住，${B.time} 秒內翻成對`, W / 2, q.y + 135, 17, '#5b1a12'); txt(`剩幾秒，後面 ${EVERY} 關每關就多幾秒`, W / 2, q.y + 160, 17, '#b3161f');
    box(...q.yes, 27, '#ffe394', '#e2a032', '#fff3c8', 2); txt('玩加分關', W / 2, q.yes[1] + 28, 23, '#6d1210'); box(...q.no, 19, '#5a0d12', '#470910', '#d9a441', 1.5); txt('略過', W / 2, q.no[1] + 20, 17, '#ffe9b8'); c.restore();
  }
  return stage(canvas, o, hooks, opt);
}
