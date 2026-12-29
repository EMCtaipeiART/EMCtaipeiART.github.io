// 套圈圈的畫面：四層紅布架、會走的獎品、竹圈。像丟寶貝球：按住竹圈畫圈蓄旋轉，再往上甩，會往旋轉的方向彎。規則在 ring-logic.js。
import { createRing, ROW, GOODS, SPIN, curve, twist } from './ring-logic.js?v=13';
import { stage, loader, cover, mid, W } from './fair.js?v=13';
import { play } from './sound.js?v=13';
import { GOLD, WARM, COOL, rnd, TAU } from './fx.js?v=13';
const ART = {}; export const loadRing = loader('ring', ['stall', ...Object.keys(GOODS)], ART);
export function startRing(canvas, atlas, hooks, opt = {}) {
  const g = createRing(); let bg = null, aim = null, keyAim = null, falls = [], got = [], lift = 0, ready = 1, ph = 0, spinV = 0, keySpin = 0, trail = []; const TALL = { soda: 1.12, wine: 1.18, vase: 1, pine: 1.12, sheep: .92, tumbler: .95, cat: .95, ingot: .85, drum: .8, bomb: .95 };
  const Yr = r => o.s.H * ROW[r].y, hand = () => [W / 2, o.s.H * .83], bob = (r, q) => q.hop > 0 ? Math.sin(q.hop / .3 * Math.PI) * 12 : 0, tall = (k, r) => ROW[r].s * TALL[k];
  /** 竹圈：half 0 後半圈、1 前半圈、2 整圈 */
  function hoop(x, y, w, tilt = .34, rot = 0, half = 2, a = 1, p = 0) {
    const c = o.s.c, A = half === 0 ? [Math.PI, TAU] : half === 1 ? [0, Math.PI] : [0, TAU], ln = Math.max(3, w * .1); c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(1, tilt); c.lineCap = 'butt';
    const arc = (r, col, lw, dy = 0) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(0, dy, r, r, 0, A[0], A[1]); c.stroke(); }; arc(w / 2, '#6b3c10', ln * 1.5, ln * .5); arc(w / 2, '#d99a3a', ln * 1.25); arc(w / 2 + ln * .15, '#ffd98a', ln * .45, -ln * .2);
    c.strokeStyle = '#a3161d'; c.lineWidth = ln * 1.6; for (let i = 0; i < 6; i++) { const q = (((i * TAU / 6 + .3 + p) % TAU) + TAU) % TAU; if (q >= A[0] && q <= A[1] || half === 2) { c.beginPath(); c.arc(0, 0, w / 2, q - .09, q + .09); c.stroke(); } } c.restore();
  }
  const ev = {
    toss: () => { play('whoosh'); navigator.vibrate?.(8); ready = 0; },
    miss: e => { const x = e.x, y = Yr(e.r); falls.push({ x, y: y - 6, vx: rnd(-60, 60), vy: -150, w: ROW[e.r].s * .8, t: 0, rot: 0 }); if (e.close) { o.s.fx.say(x, y - 44, '差一點！', { size: 21, fill: '#ffd9b0' }); play('coin'); } else play('dep'); },
    hit: e => { const y = Yr(e.r), h = tall(e.kind, e.r); got.push({ ...e, y, t: 0 }); o.s.fx.burst(e.x, y - h * .6, e.perfect ? 22 : 12, { v: 240 }); o.s.fx.ring(e.x, y, ROW[e.r].s * .8); if (e.twist > 1) o.s.fx.say(W / 2, o.s.H * .765, `旋轉 ×${e.twist}`, { size: 22, fill: '#bfe6ff', life: 1 }); o.s.fx.say(e.x, y - h - 12, '+' + e.v.toLocaleString('en-US'), { size: e.v >= 500 ? 34 : 25, big: e.v >= 500 }); if (e.perfect) o.s.fx.say(W / 2, o.s.H * .7, e.combo > 1 ? `正中！連中 ×${e.combo}` : '正中！', { size: 32, big: 1 }); else if (e.combo > 1) o.s.fx.say(W / 2, o.s.H * .7, `連中 ×${e.combo}`, { size: 27, big: 1 }); play(e.r === 3 ? 'saved' : 'gold'); play('red', Math.min(10, e.combo + 1)); if (e.kind === 'sheep') play('baa', 1.2); navigator.vibrate?.(18); if (e.kind === 'ingot') { o.s.fx.flash = .25; for (let i = 0; i < 3; i++) o.s.fx.boom(rnd(60, W - 60), rnd(110, 230)); } },
    bomb: e => { const y = Yr(e.r) - 24; o.s.fx.burst(e.x, y, 32, { v: 400, im: WARM }); o.s.fx.shake = 13; o.s.fx.say(e.x, y - 40, '炸了！-200', { size: 28, big: 1, fill: '#ffc3b6' }); play('boom'); navigator.vibrate?.(50); }, gift: e => { o.s.fx.say(W / 2, o.s.H * .815, `${e.pine ? '旺來！' : '連中'}送 ${e.n} 個圈`, { size: 25, big: 1, life: 1.2, fill: '#bff5b5' }); play('charm'); },
    over: () => { o.s.fx.say(W / 2, o.s.H * .48, '圈圈丟完了', { size: 42, big: 1, life: 1.4 }); },
  };
  /* 手勢：累計手指轉向＝旋轉圈數；最近一次往上的那一段＝要丟多遠、朝哪邊。沒畫圈時可以慢慢拖著瞄準 */
  const calmed = a => Math.abs(a.spin) < .45, start = (x, y, id) => ({ id, x0: x, y0: y, x, y, lx: x, ly: y, hx: x, hy: y, top: y, dir: null, spin: 0, last: o.s.t });
  function feel(a, x, y) {
    a.x = x; a.y = y; const dx = x - a.lx, dy = y - a.ly; if (Math.hypot(dx, dy) < 5) return; const d = Math.atan2(dy, dx); a.lx = x; a.ly = y;
    if (a.dir !== null) { let q = d - a.dir; q -= Math.round(q / TAU) * TAU; if (Math.abs(q) < 1.5) { a.spin = Math.max(-SPIN, Math.min(SPIN, a.spin + q / TAU)); if (Math.abs(q) > .05) a.last = o.s.t; const n = Math.floor(Math.abs(a.spin)); if (n > (a.n || 0)) { play('red', n * 3); navigator.vibrate?.(12); } a.n = n; } } a.dir = d;
    if (calmed(a)) { a.hx = a.x0; a.hy = a.y0; a.top = y; } else { a.top = Math.min(a.top, y); if (y > a.top + 24 || y > a.hy) { a.hx = x; a.hy = y; a.top = y; } }
  }
  const aimAt = a => { const up = a.hy - a.y, min = calmed(a) ? 26 : 70; if (up < min) return null; const x = W / 2 + (a.x - a.hx) * (calmed(a) ? 1.75 : 1.1), s = calmed(a) ? 0 : a.spin; return { s, x0: x, x: Math.max(20, Math.min(W - 20, x + curve(s))), r: Math.min(3, Math.floor((up - min) / 42)) }; };
  const keyAt = () => keyAim && { s: keyAim.s, x0: keyAim.x - curve(keyAim.s), x: keyAim.x, r: keyAim.r };
  /** 飛行路線：先朝甩的方向出去，越後面彎得越多 */
  const path = (f, e) => { const [hx, hy] = hand(), y1 = Yr(f.r) - ROW[f.r].s * .8, x0 = f.x - curve(f.spin); return [hx + (x0 - hx) * e + (f.x - x0) * e ** 2.4, hy + (y1 - hy) * e - Math.sin(e * Math.PI) * (90 + f.r * 26)]; };
  const held = () => { const [hx, hy] = hand(); return aim ? [hx + Math.max(-90, Math.min(90, aim.x - aim.x0)) * .75, hy + Math.max(-90, Math.min(50, aim.y - aim.y0)) * .6 - lift * 8] : [hx, hy]; };
  const o = {
    g, ev, target: () => aim ? aimAt(aim) : keyAt(), ready: '開丟！', end: 1.2,
    resize() { const cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(o.s.k, o.s.k); c.imageSmoothingQuality = 'high'; cover(c, ART.stall, o.s.H); bg = cv; },
    down(x, y, id) { aim = start(x, y, id); keyAim = null; }, move(x, y, id) { if (aim?.id === id) feel(aim, x, y); },
    up(x, y, id) { if (aim?.id !== id) return; feel(aim, x, y); const p = aimAt(aim); aim = null; if (p) g.toss(p.x, p.r, p.s); }, cancel() { aim = null; }, calm() { aim = null; keySpin = 0; if (keyAim) keyAim.v = 0; },
    key(k, on) { const d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }[k], q = { KeyQ: -1, KeyE: 1 }[k]; if (d || q) keyAim ||= { x: W / 2, r: 1, v: 0, s: 0 }; if (q) { keySpin = on ? q : keySpin === q ? 0 : keySpin; return true; } if (d) { if (d[0]) keyAim.v = on ? d[0] : keyAim.v === d[0] ? 0 : keyAim.v; else if (on) keyAim.r = Math.max(0, Math.min(3, keyAim.r + d[1])); return true; } if (['Space', 'Enter'].includes(k)) { if (on && keyAim && g.toss(keyAim.x, keyAim.r, keyAim.s)) keyAim.s = 0; return true; } return false; },
    update(dt) { if (keyAim) { keyAim.s = Math.max(-SPIN, Math.min(SPIN, keyAim.s + keySpin * 2.4 * dt)); keyAim.x = Math.max(20, Math.min(W - 20, keyAim.x + keyAim.v * 260 * dt)); } if (aim && o.s.t - aim.last > .5 && aim.spin) { const w = Math.abs(aim.spin) - 1.1 * dt; aim.spin = w > 0 ? Math.sign(aim.spin) * w : 0; aim.n = Math.floor(w); }   // 停太久旋轉會慢慢掉
      const now = aim ? aim.spin : keyAim?.s || 0; spinV += (now * 9 - spinV) * Math.min(1, dt * 10); ph += spinV * dt; if (Math.abs(now) > 1 && Math.random() < dt * 26 * Math.abs(now) / SPIN) { const [x, y] = held(), q = Math.random() * TAU; o.s.fx.burst(x + Math.cos(q) * 62, y + Math.sin(q) * 27, 1, { v: 70 }); }
      for (const f of g.fly) trail.push({ f, x: path(f, f.t)[0], y: path(f, f.t)[1], w: 124 + (ROW[f.r].s * .86 - 124) * f.t, t: 0, p: Math.abs(f.spin) / SPIN }); trail = trail.filter(q => (q.t += dt) < .26);
      ready = Math.min(1, ready + dt * 3.2); lift += ((aim ? 1 : 0) - lift) * Math.min(1, dt * 12); got = got.filter(q => (q.t += dt) < 1.15); falls = falls.filter(q => { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 5; return (q.t += dt) < .9; }); },
    draw() {
      const { c, fx, t, H } = o.s; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.restore(); fx.drawWorks(); const target = aim ? aimAt(aim) : keyAt();
      for (let r = 3; r >= 0; r--) {
        const y = Yr(r), s = ROW[r].s;
        if (target?.r === r) { const p = .5 + .5 * Math.sin(t * 10); fx.lit(GOLD, target.x, y, s * 2, .45 + p * .25); hoop(target.x, y - 2, s * .82, .32, 0, 2, .75); }
        for (const q of g.rows[r].list) { if (q.back) continue; const x = g.xOf(r, q); if (x < -70 || x > W + 70) continue; const im = ART[q.k], h = tall(q.k, r), w = h * im.width / im.height; c.fillStyle = '#2a000866'; c.beginPath(); c.ellipse(x, y - 1, w * .5, s * .1, 0, 0, TAU); c.fill(); c.save(); c.translate(x, y + 2 - bob(r, q)); c.rotate(Math.sin(t * 3 + q.id) * .025); c.drawImage(im, -w / 2, -h, w, h); c.restore(); if (q.k === 'ingot' || q.k === 'pine') fx.lit(GOLD, x, y - h * .5, s * 1.5, .22 + .12 * Math.sin(t * 5 + q.id)); }
        for (const q of got.filter(q => q.r === r)) { const im = ART[q.kind], h = tall(q.kind, r), w = h * im.width / im.height, d = Math.min(1, q.t / .22), up = Math.max(0, q.t - .42), a = 1 - Math.max(0, (q.t - .8) / .35), yy = y - up * up * 420; const ry = yy - h * (.9 - d * .62); hoop(q.x, ry, s * .86, .34, 0, 0, a); c.globalAlpha = a; c.drawImage(im, q.x - w / 2, yy + 2 - h, w, h); c.globalAlpha = 1; hoop(q.x, ry, s * .86, .34, 0, 1, a); }
      }
      for (const q of falls) hoop(q.x, q.y, q.w, .34 + Math.abs(Math.sin(q.rot)) * .5, q.rot * .4, 2, Math.min(1, (.9 - q.t) * 3));
      const [hx, hy] = hand(); for (const q of trail) if (q.p > .15) { c.globalAlpha = (1 - q.t / .26) * .5 * q.p; c.fillStyle = q.f.spin > 0 ? '#ffd86b' : '#8fd8ff'; c.beginPath(); c.ellipse(q.x, q.y, q.w * .5 * (1 - q.t * 2), q.w * .16, 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
      for (const f of g.fly) { const e = f.t, [x, y] = path(f, e), w = 124 + (ROW[f.r].s * .86 - 124) * e; hoop(x, y, w, .36 + .3 * Math.sin(e * Math.PI), Math.sin(e * 9) * .1 + f.spin * .09 * Math.sin(e * Math.PI), 2, 1, ph + f.spin * 12 * e); }
      const [x, y] = held(), sp = aim ? aim.spin : keyAim?.s || 0, pw = Math.abs(sp) / SPIN;
      if (g.rings > 0) { const p = 1 - (1 - ready) ** 2; fx.lit(sp < 0 ? COOL : GOLD, x, y, 170 + pw * 110, .3 + pw * .5); hoop(x, y + (1 - p) * 130, 128, .42, sp * .05, 2, 1, ph); }
      if (pw > .12 && ready > .5) {   // 旋轉量：繞著竹圈長出來的弧，箭頭指向會彎的方向
        const col = sp > 0 ? '#ffd86b' : '#8fd8ff', a0 = -Math.PI / 2, a1 = a0 + sp / SPIN * Math.PI * .92; c.save(); c.translate(x, y); c.lineCap = 'round'; for (const [w, k] of [[9, '#3a0508'], [5, col]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, 84, 42, 0, a0, a1, sp < 0); c.stroke(); } c.restore();
        fx.label(`${sp > 0 ? '右彎' : '左彎'} ×${twist(sp)}`, W / 2, H * .955, 22, col);
      }
      if (target) { c.fillStyle = '#fff3c0'; const f = { x: target.x, r: target.r, spin: target.s }; f.x = target.x; for (let i = 1; i < 12; i++) { const e = (i + t * 2 % 1) / 12, [x, y] = path(f, e); c.globalAlpha = .9 * (1 - e * .35); c.beginPath(); c.arc(x, y, 3.6 - e * 1.4, 0, TAU); c.fill(); } c.globalAlpha = 1; }
      if (g.thrown < 2 && o.s.count <= 0 && !aim && !keyAim && ready >= 1) {   // 示範：光點先繞兩圈，再往上甩
        const q = t * .42 % 1, k = Math.min(1, q / .62), up = Math.max(0, (q - .62) / .38), a = Math.PI / 2 + k * TAU * 2, r = 46 * Math.min(1, k * 6), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .8, gx = hx + dx + up * 26, gy = hy + dy - up * 150; fx.label('畫圈轉一轉，再往上甩', W / 2, H * .725, 21, '#ffe08a'); c.globalAlpha = up > .7 ? (1 - up) / .3 : 1; fx.lit(GOLD, gx, gy, 70, .9); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(gx, gy, 9, 0, TAU); c.fill(); c.globalAlpha = 1;
      }
      fx.drawParts(); fx.drawTexts();
    },
  };
  return stage(canvas, o, hooks, opt);
}
