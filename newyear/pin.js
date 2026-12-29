// 綿羊彈珠台的畫面：斜著看的木頭台子（真的透視，不是平面圖）、拉弓、擋板、會滾的羊。規則和物理在 pin-logic.js。
import { createPin, BW, BH, WALLS, SLINGS, BUMPERS, NAILS, TARGETS, WHEEL, HOLES, FLIP, FLEN, CUPS, LETTERS } from './pin-logic.js?v=18';
import { stage, loader, cover, mid, W } from './fair.js?v=18';
import { play } from './sound.js?v=18';
import { GOLD, WARM, WHITE, rnd, TAU } from './fx.js?v=18';
const ART = {}; export const loadPin = loader('pin', ['board', 'white', 'gold', 'fat', 'bomb', 'dizzy', 'joy', 'gong', 'drum', 'crack', 'wheel', 'bowl', 'bag', 'charm', 'nail', 'bat', 'plunger', '/high'], ART);
const K = .27, NAME = { gold: '金羊上場，分數 ×3', fat: '胖羊上場，撞得又大力又值錢', bomb: '爆炸羊上場，撞 7 下就爆' };
export function startPin(canvas, atlas, hooks, opt = {}) {
  const g = createPin(); let top = 100, HB = 600, S = 1.03, baked = null, pull = null, power = 0, keyPull = false, flash = [0, 0, 0, 0], lamp = 0, hint = 0, msg = 0; const held = new Map(), faces = new WeakMap();
  const f = t => t / (1 + K * (1 - t)), sc = y => S / (1 + K * (1 - y / BH)), X = (x, y) => W / 2 + (x - BW / 2) * sc(y), Y = (y, z = 0) => top + HB * f(y / BH) - z * sc(y), sq = y => HB * (1 + K) / (1 + K * (1 - y / BH)) ** 2 / BH / sc(y);
  function line(c, pts, w, color, z) { c.lineWidth = w; c.strokeStyle = color; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x, y), Y(y, z))); c.stroke(); }
  /** 立體的木條：側面一層層往上疊，最上面是亮面和金線 */
  function rail(c, pts, w, h = 9) { c.lineCap = 'round'; c.lineJoin = 'round'; line(c, pts.map(([x, y]) => [x + 5, y + 6]), w + 3, '#0006', 0); for (let z = 0; z < h; z++) line(c, pts, w, z < 2 ? '#2a0508' : '#6d0d14', z); line(c, pts, w, '#c4242c', h); line(c, pts, Math.max(1.6, w * .32), '#ffd77e', h + .5); }
  function bake() {
    const s = o.s, cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(s.k, s.k); c.imageSmoothingQuality = 'high';
    cover(c, ART.high, s.H); c.fillStyle = '#14041acc'; c.fillRect(0, 0, W, s.H);
    // 台子的木框：外圈深木、內圈亮木
    const box = (d, y0, y1) => { c.beginPath(); c.moveTo(X(-d, 0), Y(0) - y0); c.lineTo(X(BW + d, 0), Y(0) - y0); c.lineTo(X(BW + d, BH), Y(BH) + y1); c.lineTo(X(-d, BH), Y(BH) + y1); c.closePath(); };
    let l = c.createLinearGradient(0, top, 0, top + HB); l.addColorStop(0, '#7a3f17'); l.addColorStop(1, '#a9632a'); box(16, 16, s.H); c.fillStyle = l; c.fill(); c.strokeStyle = '#3a1706'; c.lineWidth = 2; c.stroke(); box(9, 9, 6); c.strokeStyle = '#e0a24f'; c.lineWidth = 2; c.stroke();
    // 台面印刷：一條一條照透視貼
    const im = ART.board, y0 = Math.floor(Y(0)), n = Math.ceil(HB) + 1; for (let i = 0; i < n; i += .5) { const q = Math.min(1, i / HB), t = q * (1 + K) / (1 + K * q), y = t * BH; c.drawImage(im, 0, Math.min(im.height - 2, t * im.height), im.width, 2, X(0, y), y0 + i, BW * sc(y), 1.1); }
    l = c.createLinearGradient(0, top, 0, top + HB); l.addColorStop(0, '#1a030844'); l.addColorStop(.25, '#1a030822'); l.addColorStop(1, '#1a03084d'); c.fillStyle = l; c.fillRect(X(0, 0) - 60, y0, BW * S + 120, HB);
    c.fillStyle = '#2a0508b0'; c.beginPath(); c.moveTo(X(329, 212), Y(212)); c.lineTo(X(350, 212), Y(212)); c.lineTo(X(350, BH), Y(BH)); c.lineTo(X(329, BH), Y(BH)); c.fill();   // 發射道
    // 圓角以外的地方用木頭蓋住
    c.fillStyle = '#8a4a1d'; c.beginPath(); c.moveTo(X(-2, -2), Y(-2)); c.lineTo(X(BW + 2, -2), Y(-2)); c.lineTo(X(BW + 2, 178), Y(178)); for (let i = 0; i <= 40; i++) { const a = -Math.PI * i / 40, x = 180 + Math.cos(a) * 176, y = 178 + Math.sin(a) * 176; c.lineTo(X(x, y), Y(y)); } c.lineTo(X(-2, 178), Y(178)); c.closePath(); c.fill();
    for (const [x, y] of [[26, 26], [334, 26]]) mid(c, ART.nail, X(x, y), Y(y), 13);
    c.fillStyle = '#12020799'; c.beginPath(); c.moveTo(X(92, 604), Y(604)); c.lineTo(X(239, 604), Y(604)); c.lineTo(X(239, BH), Y(BH) + 30); c.lineTo(X(92, BH), Y(BH) + 30); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle';
    // 最前面的木板
    const yb = Y(BH) + 3; l = c.createLinearGradient(0, yb, 0, s.H); l.addColorStop(0, '#c98338'); l.addColorStop(.06, '#8f4a1c'); l.addColorStop(1, '#4d2109'); c.fillStyle = l; c.fillRect(0, yb, W, s.H - yb + 2); c.fillStyle = '#ffd98a88'; c.fillRect(0, yb, W, 1.4);
    CUPS.forEach((v, i) => { c.font = '900 9.5px "Noto Sans TC",sans-serif'; c.fillStyle = i === 2 ? '#ffe28a' : '#e9c9a0'; c.fillText(v, X(121 + i * 22, 610), Y(610)); });
    for (const h of HOLES) { const y = h.y + (h.k === 'bag' ? 4 : 2); c.save(); c.translate(X(h.x, y), Y(y)); c.scale(1, .92); mid(c, ART[h.k], 0, 0, (h.k === 'bag' ? 54 : 50) * sc(y)); c.restore(); }
    const pts = [[6, 470], [6, 178]]; for (let i = 0; i <= 40; i++) { const a = Math.PI + Math.PI * i / 40; pts.push([180 + Math.cos(a) * 174, 178 + Math.sin(a) * 174]); } pts.push([354, 178], [354, 620]); rail(c, pts, 9, 12); rail(c, [[6, 470], [24, 492], [24, 600]].slice(0, 2), 8); rail(c, [[325, 212], [325, 620]], 8, 11); rail(c, [[325, 470], [307, 492]], 8); rail(c, [[26, 480], [26, 532], [92, 566]], 6); rail(c, [[305, 480], [305, 532], [239, 566]], 6); rail(c, [[54, 58], [80, 82]], 7);
    for (const w of WALLS.filter(w => w[1] === 112)) rail(c, [[w[0], 112], [w[0], 136]], 7, 10);
    for (const [i, q] of SLINGS.entries()) { const bx = i ? 273 : 58; rail(c, [[q[0], q[1]], [q[2], q[3]], [bx, 506], [q[0], q[1]]], 5, 9); }
    for (const [x, y] of NAILS) { c.fillStyle = '#0007'; c.beginPath(); c.ellipse(X(x + 5, y + 5), Y(y + 5), 6 * sc(y), 3.4 * sc(y), .5, 0, TAU); c.fill(); c.lineWidth = 3.4 * sc(y); c.strokeStyle = '#a8761f'; c.beginPath(); c.moveTo(X(x, y), Y(y)); c.lineTo(X(x, y), Y(y, 9)); c.stroke(); mid(c, ART.nail, X(x, y), Y(y, 10), 11 * sc(y)); }
    baked = cv;
  }
  const say = (t, big = 26, fill) => o.s.fx.say(W / 2, Y(400), t, { size: big, big: 1, life: 1.3, fill }), pan = (x, y) => [X(x, y), Y(y)];
  const ev = {
    ready: e => { if (NAME[e.kind]) { say(NAME[e.kind], 25); play('charm'); play('baa', e.kind === 'fat' ? .7 : 1.2); } hint = 0; }, weak: () => { say('拉遠一點', 26, '#ffd9b0'); }, again: () => say('接住了，再彈一次！', 27, '#bfe8ff'), saved: e => { play('saved'); o.s.fx.burst(X(e.x, 600), Y(600), 20, { v: 260 }); },
    launch: e => { play('whoosh'); play('baa', 1.1 + e.power * .4); navigator.vibrate?.(15); }, flip: () => play('thud'), hit: e => { play('land'); o.s.fx.burst(...pan(e.x, e.y), 5, { v: 160, s: .7 }); navigator.vibrate?.(8); },
    nail: e => { if (e.v > 70) play('coin', 0); lamp = Math.max(lamp, .1); }, sling: e => { play('land'); }, spin: () => play('tick', 9), wheel: () => play('charm'),
    bump: e => { const b = BUMPERS[e.i], [x, y] = pan(b.x, b.y); o.s.fx.ring(x, y, 44); o.s.fx.burst(x, y - 10, 9, { v: 240, im: e.i === 2 ? WARM : GOLD }); if (e.i === 0) play('red', e.n); else if (e.i === 1) play('count'); else play('pop'); if (e.n > 2) play('red', Math.min(10, e.n)); if (e.n % 4 === 1) play('baa', rnd(.9, 1.5)); o.s.fx.shake = Math.max(o.s.fx.shake, 3); navigator.vibrate?.(8); },
    score: e => { if (e.x) o.s.fx.say(X(e.x, e.y), Y(e.y, 24), '+' + e.v.toLocaleString('en-US'), { size: e.big ? 30 : 17, big: e.big, life: e.big ? 1.1 : .7 }); }, target: e => { play('paper'); o.s.fx.burst(...pan(TARGETS[e.i].x, TARGETS[e.i].y), 10, { v: 200 }); }, targets: () => { say('桃符全倒，護羊 8 秒！', 27); play('gold'); },
    letter: e => { flash[e.i] = 1; play('gold'); o.s.fx.burst(...pan(121 + e.i * 42, 150), 12, { v: 180 }); }, set: () => { say('恭喜發財！三羊開泰，分數 ×2', 30); play('fever'); play('cracker'); o.s.fx.flash = .4; for (let i = 0; i < 4; i++) o.s.fx.boom(rnd(40, W - 40), rnd(90, 260)); }, cool: () => {},
    hole: e => { play(e.h === 'bag' ? 'saved' : 'gold'); play('baa', 1.4); o.s.fx.flash = .15; }, eject: () => play('whoosh'), blast: e => { play('boom'); o.s.fx.shake = 12; o.s.fx.burst(...pan(e.x, e.y), 34, { v: 420, im: WARM }); o.s.fx.ring(...pan(e.x, e.y), 90); navigator.vibrate?.(40); }, drain: e => { play(e.v >= 1000 ? 'gold' : 'lose'); if (e.last) play('baa', .7); },
  };
  const fire = () => { const p = power; pull = null; keyPull = false; power = 0; if (p < .06) { hint = 9; return; } g.launch(p); };
  const o = {
    g, ev, ready: '拉弓！', end: 1.1,
    resize() { const H = o.s.H; top = Math.min(118, H * .148); HB = Math.min(H - top - 26, 655); S = 1.02; if (H - top - HB > 90) top += (H - top - HB - 70) * .3; bake(); },
    down(x, y, id) { if (g.state === 'ready') { pull = { id, y }; power = 0; return; } const i = x < W / 2 ? 0 : 1; held.set(id, i); g.press(i, true); },
    move(x, y, id) { if (pull?.id === id) power = Math.max(0, Math.min(1, (y - pull.y) / 110)); },
    up(x, y, id) { if (pull?.id === id) return fire(); if (held.has(id)) { const i = held.get(id); held.delete(id); if (![...held.values()].includes(i)) g.press(i, false); } }, cancel(x, y, id) { if (pull?.id === id) { pull = null; power = 0; } else o.up(x, y, id); },
    calm() { held.clear(); g.press(0, false); g.press(1, false); pull = null; keyPull = false; power = 0; },
    key(k, on) { const i = ['KeyA', 'ArrowLeft', 'KeyZ'].includes(k) ? 0 : ['KeyD', 'ArrowRight', 'Slash'].includes(k) ? 1 : -1; if (i >= 0) { g.press(i, on); return true; } if (!['Space', 'ArrowDown', 'KeyS'].includes(k)) return false; if (g.state === 'ready') { if (on) keyPull = true; else if (keyPull) fire(); } else if (k === 'Space') { g.press(0, on); g.press(1, on); } return true; },
    update(dt) { if (keyPull) power = Math.min(1, power + dt * .75); if (g.state !== 'ready') { pull = null; keyPull = false; power = 0; } else hint += dt; flash = flash.map(v => Math.max(0, v - dt * 1.5)); lamp = Math.max(0, lamp - dt); msg += dt; },
    draw() {
      const { c, fx, t } = o.s; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(baked, 0, 0); c.restore();
      const flat = (x, y, fn) => { c.save(); c.translate(X(x, y), Y(y)); c.scale(sc(y), sc(y) * sq(y)); fn(); c.restore(); }, up = (im, x, y, w, z = 0, r = 0) => mid(c, im, X(x, y), Y(y, z), w * sc(y), r);
      for (let i = 0; i < 4; i++) { const on = g.letters[i] || g.hot, x = 121 + i * 42; if (on) fx.lit(GOLD, X(x, 155), Y(155), 62 + flash[i] * 60, .6 + flash[i] * .4); flat(x, 155, () => { c.fillStyle = on ? '#d9252c' : '#3b0d12'; c.strokeStyle = on ? '#ffe69a' : '#a8793f'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.stroke(); c.font = '900 17px "Noto Serif TC","Songti TC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = on ? '#fff6c8' : '#b08a5c'; c.fillText(LETTERS[i], 0, 1); }); }
      // 護羊燈
      if (g.save > 0 && g.state === 'play') { const a = g.save < 2 ? .5 + .5 * Math.sin(t * 16) : 1; fx.lit(WHITE, X(165, 540), Y(540), 90, .45 * a); fx.label('護羊中', X(165, 540), Y(540), 14, '#9fe0ff', a); } if (g.hot) fx.label('分數 ×2', X(165, 236), Y(236), 20 + Math.sin(t * 9) * 1.5, '#ffd35c');
      up(ART.wheel, WHEEL.x, WHEEL.y, 40, 12, g.wheel);
      const items = []; BUMPERS.forEach((b, i) => items.push([b.y, () => { const h = g.bump[i]; c.fillStyle = '#0006'; c.beginPath(); c.ellipse(X(b.x + 6, b.y + 10), Y(b.y + 10), 29 * sc(b.y), 20 * sc(b.y), 0, 0, TAU); c.fill(); if (h > 0) fx.lit(i === 2 ? WARM : GOLD, X(b.x, b.y), Y(b.y), 130, h); up(ART[b.k], b.x, b.y, 58 * (1 + h * .16), 6); }]));
      TARGETS.forEach((q, i) => items.push([q.y, () => { if (g.targets[i]) up(ART.charm, q.x, q.y, 21, 12); else { c.globalAlpha = .35; up(ART.charm, q.x, q.y, 18, 1); c.globalAlpha = 1; } }]));
      for (let i = 0; i < 2; i++) { const s = SLINGS[i]; if (g.sling[i] > 0) items.push([500, () => fx.lit(GOLD, X((s[0] + s[2]) / 2, 490), Y(490), 110, g.sling[i])]);
        const q = FLIP[i]; items.push([q.y - 1, () => flat(q.x, q.y, () => { c.scale(q.s, 1); const a = g.flip[i]; c.rotate(a); const w = FLEN + 20, h = w * ART.bat.height / ART.bat.width; c.globalAlpha = .4; c.filter = 'none'; c.fillStyle = '#000'; c.beginPath(); c.ellipse(28, 9, 34, 7, .05, 0, TAU); c.fill(); c.globalAlpha = 1; c.drawImage(ART.bat, -11, -h / 2 - 5, w, h); })]); }
      for (const b of g.balls) { if (b.hole && b.wait > .15 && b.wait < .8) continue; items.push([b.y, () => ball(c, fx, b, t)]); }
      items.sort((p, q) => p[0] - q[0]).forEach(q => q[1]());
      // 拉弓：把手、彈簧和力道尺
      if (g.state === 'ready' || g.state === 'wait') { const y = 578 + power * 34; c.save(); c.beginPath(); c.rect(X(326, 600), Y(560), 60, o.s.H); c.clip(); mid(c, ART.plunger, X(339, 600), Y(BH) + 26 + power * 26, 25); c.restore(); }
      if (g.state === 'ready' && o.s.count <= 0) {
        const x = X(303, 560), y1 = Y(552), y0 = Y(330); c.fillStyle = '#1b0509d9'; c.beginPath(); c.roundRect(x - 9, y0 - 8, 18, y1 - y0 + 16, 9); c.fill(); c.strokeStyle = '#f7cf73'; c.lineWidth = 1.5; c.stroke(); const l = c.createLinearGradient(0, y1, 0, y0); l.addColorStop(0, '#6fd36a'); l.addColorStop(.6, '#ffd257'); l.addColorStop(1, '#e33a2c'); c.fillStyle = l; const h = (y1 - y0) * power; c.beginPath(); c.roundRect(x - 5, y1 - h, 10, h, 5); c.fill();
        for (const p of [.21, .78]) mid(c, ART.bag, x - 21, y1 - (y1 - y0) * p, 21); if (power < .02) { const q = (t * .9) % 1; fx.label('往下拉，放開彈出去', W / 2 - 16, Y(452), 21, '#ffe08a'); c.strokeStyle = '#fff3c0'; c.globalAlpha = 1 - q; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); const ax = X(268, 560), ay = Y(480) + q * 40; c.moveTo(ax, ay - 34); c.lineTo(ax, ay); c.moveTo(ax - 10, ay - 10); c.lineTo(ax, ay); c.lineTo(ax + 10, ay - 10); c.stroke(); c.globalAlpha = 1; }
      }
      if (msg < 14 && g.state === 'play' && !g.stat.flipped) { fx.label('點左邊／右邊打擋板', W / 2 - 14, Y(452), 18, '#ffe08a', Math.min(1, 14 - msg)); if (g.held[0] || g.held[1]) g.stat.flipped = 1; }
      fx.drawWorks(); fx.drawParts(); fx.drawTexts();
    },
  };
  function ball(c, fx, b, t) {
    const s = sc(b.y), z = b.r * .8, x = X(b.x, b.y), y = Y(b.y, z), d = b.r * 2.95 * s; let m = faces.get(b); if (!m) faces.set(b, m = { im: b.k, until: 0, hits: 0 });
    if (b.hits !== m.hits) { m.hits = b.hits; m.until = t + .5; } const im = b.k !== 'white' ? ART[b.k] : t < m.until ? ART.dizzy : b.vy < -250 ? ART.joy : ART.white;
    c.fillStyle = '#0007'; c.beginPath(); c.ellipse(X(b.x + 6, b.y + 7), Y(b.y + 7), b.r * 1.05 * s, b.r * .7 * s, 0, 0, TAU); c.fill(); if (b.k === 'gold' || g.hot) fx.lit(GOLD, x, y, d * 2.1, .6); if (b.k === 'bomb') fx.lit(WARM, x, y, d * 1.8, .3 + .25 * Math.sin(t * 14));
    const v = Math.atan2(b.vy, b.vx), q = b.squash * .28; c.save(); c.translate(x, y); c.rotate(v); c.scale(1 - q, 1 + q); c.rotate(b.face - v); const h = d * im.height / im.width, off = b.k === 'bomb' ? d * .08 : 0; c.drawImage(im, -d / 2, -h / 2 - off, d, h); c.restore();
  }
  return stage(canvas, o, hooks, opt);
}
