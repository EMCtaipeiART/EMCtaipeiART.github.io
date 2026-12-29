// 羊羊疊疊樂的畫面：祥雲上的人物、羊塔、背景隨高度變化、落地彈性、結束拉遠看整座塔。規則在 sheep-logic.js。
import { createSheep, KINDS } from './sheep-logic.js?v=12';
import { image } from './who.js?v=12';
import { play } from './sound.js?v=12';
import { makeFx, GOLD, WHITE, rnd, TAU } from './fx.js?v=12';
const W = 390, ART = {}, FILES = ['farm', 'clouds', 'moon', 'cloud', 'drum', 'white', 'lamb', 'gold', 'sleep', 'boss', 'tired', 'joy', 'worry', 'shock', 'lantern'];
let loading = null;
export const loadSheep = () => (loading ||= Promise.all(FILES.map(async f => { ART[f] = await image(f === 'lantern' ? './art/lantern.webp?v=1' : `./art/sheep/${f}.webp?v=1`); })).then(() => { ART.farmFade = fade(ART.farm); }).catch(e => { loading = null; throw e; }));
// 牧場圖上緣淡出，才能和更高處的天空接起來
function fade(im) { const v = document.createElement('canvas'); v.width = im.width; v.height = im.height; const g = v.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'destination-in'; const l = g.createLinearGradient(0, 0, 0, im.height * .34); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, im.width, im.height); return v; }
const BIG = 1.1, GAP = 47;

export function startSheep(canvas, atlas, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W), g = createSheep(); let H = 780, k = 1, raf = 0, last = 0, clock = 0, paused = false, done = false;
  let cam = 0, camX = 0, joy = 0, hitAt = -9, out = 0, count = opt.fast ? 0 : 2.2, nextFw = 1, risk = 0, skyC = 0, skyM = 0, sent = false, glide = 0;
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; }
  size();
  const ground = () => H * .855, cloudY = () => Math.max(170, H * .235), sx = x => W / 2 + x - camX;
  const bottomOf = i => { let y = 0; for (let j = 0; j < i; j++) y += KINDS[g.stack[j].k].h; return y; };
  const topY = () => bottomOf(g.stack.length), sy = y => ground() + cam - y;
  const sprite = (im, x, y, w, r = 0, sq = 1) => { const h = w * im.height / im.width; c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(1 + (1 - sq) * .7, sq); c.drawImage(im, -w / 2, -h, w, h); c.restore(); };

  const ON = {
    next: e => { glide = 0; if (e.sheep === 'gold') { play('charm'); } },
    drop: () => play('dep'),
    land: e => {
      const i = Math.min(e.i, g.stack.length), x = sx(e.x + g.swayAt(i)), y = sy(bottomOf(i));   // 同一刻可能接著倒塌，那隻羊未必還在塔上
      hitAt = clock;
      if (e.grade === 'perfect') { joy = .75; fx.ring(x, y, 60); fx.burst(x, y, 16, { v: 230 }); fx.say(x, y - 74, g.combo > 1 ? `完美 ×${g.combo}` : '完美！', { size: Math.min(38, 25 + g.combo * 1.6), big: 1 }); play('red', Math.min(10, g.combo + 1)); play('baa', 1.15); if (g.combo >= 4) fx.flash = Math.max(fx.flash, .12); navigator.vibrate?.(10); }
      else if (e.grade === 'good') { fx.burst(x, y, 7, { v: 140 }); fx.say(x, y - 70, '不錯', { size: 22 }); play('land'); play('baa', 1); }
      else if (e.grade === 'gift') { fx.burst(x, y, 14, { v: 220 }); fx.ring(x, y, 56); play('coin'); }
      else { fx.shake = 5; fx.say(x, y - 70, '歪了！', { size: 26, fill: '#ffc3b6' }); play('land'); play('baa', .8); navigator.vibrate?.(30); }
      if (e.sheep === 'sleep') { fx.say(W / 2, H * .44, '睡著了，整座塔安穩下來', { size: 23, big: 1, life: 1.3, fill: '#bcd8ff' }); } if (e.sheep === 'boss') fx.shake = 9;
      hooks.layers?.(g.stack.length, g.stat.best);
    },
    gift: () => { fx.say(W / 2, H * .44, '金羊帶兩隻朋友來！', { size: 27, big: 1, life: 1.4 }); play('gold'); fx.flash = .22; },
    miss: e => { const x = sx(e.x), y = sy(topY()); fx.toss({ x, y: y - 24, vx: (e.d > 0 ? 1 : -1) * rnd(90, 150), vy: -190, s: KINDS[e.sheep].w * BIG, im: ART.shock, vr: (e.d > 0 ? 1 : -1) * 5 }); fx.say(W / 2, H * .44, '沒接到！', { size: 34, big: 1, fill: '#ffc3b6' }); fx.shake = 8; play('lose'); play('baa', 1.5); hooks.hearts?.(g.hearts); navigator.vibrate?.(60); },
    topple: e => { for (const o of e.list) fx.toss({ x: sx(o.x), y: sy(topY()) - (o.i - g.stack.length) * GAP - 26, vx: rnd(-210, 210), vy: rnd(-330, -80), s: KINDS[o.k].w * BIG, im: o.k === 'white' ? ART.shock : ART[o.k], vr: rnd(-7, 7) }); fx.say(W / 2, H * .44, `倒了 ${e.list.length} 層！`, { size: 38, big: 1, life: 1.3, fill: '#ffc3b6' }); fx.shake = 16; play('lose'); play('boss'); play('baa', 1.5); hooks.layers?.(g.stack.length, g.stat.best); hooks.hearts?.(g.hearts); navigator.vibrate?.([40, 40, 80]); },
    heart: () => { fx.say(W / 2, H * .38, '連續完美，補一盞燈！', { size: 24, big: 1, life: 1.3 }); play('charm'); hooks.hearts?.(g.hearts); },
    mark: e => { fx.say(W / 2, H * .36, `疊到 ${e.m} 層！`, { size: 46, big: 1, life: 1.5 }); fx.flash = .35; for (let i = 0; i < 4; i++) fx.boom(rnd(40, W - 40), rnd(H * .08, H * .36)); play('saved'); play('cracker'); },
    wind: e => { if (e.v) { fx.say(W / 2, H * .4, e.v > 0 ? '寒流來了 →' : '← 寒流來了', { size: 28, big: 1, life: 1.3, fill: '#bcd8ff' }); play('wind'); } hooks.wind?.(e.v); },
    over: () => { done = true; play('over'); },
  };

  function update(dt) {
    clock += dt; joy = Math.max(0, joy - dt); glide = Math.min(1, glide + dt * 5); fx.update(dt);
    if (count > 0) { const b = Math.ceil(count); count -= dt; if (b === 3 && Math.ceil(count) === 2) { play('count'); fx.say(W / 2, H * .46, '準備', { size: 52, big: 1, life: .8 }); } if (count <= 0) { play('go'); fx.say(W / 2, H * .46, '開疊！', { size: 58, big: 1 }); } }
    else g.update(dt);
    for (const e of g.ev.splice(0)) ON[e.k]?.(e);
    risk += (Math.min(1, g.risk) - risk) * Math.min(1, dt * 7); hooks.risk?.(risk);
    const want = Math.max(0, topY() - (ground() - H * .6)); cam += (want - cam) * Math.min(1, dt * 5); camX += (g.topX() - camX) * Math.min(1, dt * 4);
    // 過了高度門檻才用一秒左右換景，不停在兩張圖半透明重疊的狀態
    const v = alt(), to = (now, on) => Math.max(0, Math.min(1, now + (on ? dt : -dt) / 1.1)); skyC = to(skyC, v > 6); skyM = to(skyM, v > 30);
    if (done) { out = Math.min(1, out + dt / 1.5); if (out >= 1 && !sent) { sent = true; setTimeout(() => hooks.over?.({ score: g.stat.best, ...g.stat }), 450); } }
    if ((nextFw -= dt) <= 0) { nextFw = done ? .3 : rnd(1.8, 3.4); fx.boom(rnd(30, W - 30), rnd(H * .06, H * .32)); }
  }

  const alt = () => (done ? cam * (1 - ease(out)) : cam) / GAP, ease = t => t * t * (3 - 2 * t);
  const cover = (im, a, dy) => { if (a <= 0) return; const h = Math.max(H * 1.16, W * im.height / im.width), w = h * im.width / im.height; c.globalAlpha = a; c.drawImage(im, (W - w) / 2 - camX * .05, H - h + Math.min(h - H, dy), w, h); c.globalAlpha = 1; };
  function backdrop() {
    const v = alt(), l = c.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#081044'); l.addColorStop(1, '#1c3b8c'); c.fillStyle = l; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = .25 + .4 * Math.abs(Math.sin(clock * 1.3 + i * 2.1)); const r = i % 5 ? .7 : 1.3; c.fillRect(i * 97.3 % W, (i * 57.7 + v * 3) % (H * .8), r * 1.4, r * 1.4); } c.globalAlpha = 1;
    if (skyM < 1) cover(ART.clouds, skyC, Math.max(0, v - 5) * 3.2); cover(ART.moon, skyM, Math.max(0, v - 28) * 2);
    const fw = W + 70, fh = fw * ART.farm.height / ART.farm.width, fy = H - fh + (done ? cam * (1 - ease(out)) : cam) * .82; fx.drawWorks(); if (fy < H) c.drawImage(ART.farmFade, (W - fw) / 2 - camX * .3, fy, fw, fh);
  }
  function tower() {
    const n = g.stack.length, base = sy(0); if (base < H + 90 || done) sprite(ART.drum, sx(0), base + 46, 188);
    const age = clock - hitAt, hop = i => { const d = n - 1 - i; return d > 4 ? 1 : 1 - .2 * Math.exp(-7 * age - d * .75) * Math.cos(age * 24 - d * .9); };
    let y = 0; for (let i = 0; i < n; i++) {
      const o = g.stack[i], kd = KINDS[o.k], yy = sy(y); y += kd.h; if (!done && (yy < -80 || yy > H + 90)) continue;
      const d = n - 1 - i, im = o.k !== 'white' ? ART[o.k] : risk > .68 && d < 5 ? ART.worry : joy > 0 && d < 3 ? ART.joy : ART.white, s = g.swayAt(i), s1 = i ? g.swayAt(i - 1) : 0;
      sprite(im, sx(o.x + s), yy + 5, kd.w * BIG, (s - s1) / 60 + (risk > .68 && d < 5 ? Math.sin(clock * 34 + i) * .012 : 0), hop(i));
    }
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high'; backdrop();
    c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5);
    const keep = cam; if (done && out > 0) { const q = ease(out), z = 1 + (Math.min(1, (H * .52) / Math.max(1, topY() + 40)) - 1) * q; cam = keep * (1 - q); const gy = ground() + 46; c.translate(W / 2, gy); c.scale(z, z); c.translate(-W / 2, -gy); }
    // 紀錄線：自己的最高與第一名在哪個高度
    if (!done) for (const m of hooks.marks || []) { const y = sy(topY() + (m.n - g.stack.length) * GAP); if (y > 118 && y < H * .92 && m.n > 2) { c.save(); c.setLineDash([7, 6]); c.strokeStyle = m.own ? '#8fe0ff' : '#ffd86b'; c.lineWidth = 2; c.globalAlpha = .85; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.restore(); c.font = '900 12px "Noto Sans TC",sans-serif'; const w = c.measureText(m.t).width + 16; c.fillStyle = m.own ? '#174a78' : '#7a1219'; c.beginPath(); if (c.roundRect) c.roundRect(6, y - 23, w, 20, 10); else c.rect(6, y - 23, w, 20); c.fill(); c.fillStyle = m.own ? '#d5f3ff' : '#ffe9b4'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(m.t, 14, y - 12.5); } }
    tower();
    if (!done) {
      const lean = Math.cos(g.ph), x = sx(g.cloudX()), y = cloudY() + Math.sin(clock * 2.3) * 3;
      if (g.fall) { const f = g.fall, y0 = y + 20 + KINDS[f.k].w * BIG * .66, y1 = sy(topY()) + 5; sprite(f.k === 'white' ? ART.joy : ART[f.k], sx(f.x), y0 + (y1 - y0) * f.q * f.q, KINDS[f.k].w * BIG, 0, 1.06); }
      if (g.cur && count <= 0) { const w = KINDS[g.cur].w * BIG, yy = y + 20 + w * .66;
        // 落點光柱：前 8 層給新手看，之後淡掉
        const hint = Math.max(0, 1 - g.stack.length / 8) * .3; if (hint > 0) { const len = Math.max(0, sy(topY()) - yy); c.save(); c.beginPath(); c.rect(0, yy - 8, W, len + 8); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = hint * 1.8; c.drawImage(GOLD, x - w * .5, yy - len * 1.15, w, len * 2.3); c.restore(); }
        if (g.cur === 'gold') fx.lit(GOLD, x, yy - w * .3, w * 2.1, .7);
        c.strokeStyle = '#b3131b'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x - lean * 5, yy - w * .6); c.stroke(); sprite(ART[g.cur], x - lean * 7, yy - 26 * (1 - glide), w, -lean * .1, .6 + .4 * glide); }
      fx.lit(WHITE, x, y, 190, .2); if (atlas) { const a = atlas.height, CH = 82; c.save(); c.translate(x, y - 13); c.rotate(-lean * .07); c.drawImage(atlas, (lean > .5 ? 1 : lean < -.5 ? 11 : 0) * a, 0, a, a, -CH / 2, -CH * .95, CH, CH); c.restore(); }
      fx.img(ART.cloud, x, y, 124);
      if (g.wind) { c.strokeStyle = 'rgba(200,226,255,.55)'; c.lineCap = 'round'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const s = Math.sign(g.wind), px = ((clock * 420 * s + i * 137) % (W + 120) + W + 120) % (W + 120) - 60, py = H * .2 + i * 53 % (H * .55); c.beginPath(); c.moveTo(px, py); c.lineTo(px - s * 38, py + 3); c.stroke(); } }
    }
    cam = keep; fx.drawParts(); if (!done) fx.drawTexts(); c.restore();
    if (risk > .6 && !done) { const l = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .68); l.addColorStop(0, 'rgba(200,20,20,0)'); l.addColorStop(1, `rgba(210,20,20,${(risk - .6) * .9 + Math.sin(clock * 9) * .05})`); c.fillStyle = l; c.fillRect(0, 0, W, H); }
    if (done && out > .35) fx.label(`${g.stat.best} 層`, W / 2, H * .2, 62, '#ffc94f', Math.min(1, (out - .35) * 4));
    if (fx.flash > 0) { c.globalAlpha = Math.min(.6, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function frame(t) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) { update(dt); draw(); } }
  const act = () => { if (!paused && count <= 0) g.drop(); }, down = e => { e.preventDefault(); act(); };
  const key = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !['Space', 'ArrowDown', 'KeyS', 'Enter'].includes(e.code) || e.target.closest?.('button')) return; if (!paused) { e.preventDefault(); act(); } };
  canvas.addEventListener('pointerdown', down); addEventListener('keydown', key); addEventListener('resize', size);
  raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { g, pause: v => { paused = v; last = performance.now(); }, get paused() { return paused; }, stop() { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', down); removeEventListener('keydown', key); removeEventListener('resize', size); } };
}
