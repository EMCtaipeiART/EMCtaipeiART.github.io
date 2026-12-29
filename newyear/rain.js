// 紅包雨的畫面：背景分層視差、燈籠、煙火、拖光、紅包塔、粒子。規則都在 logic.js。
import { create, W, bonusOf } from './logic.js?v=14';
import { image } from './who.js?v=14';
import { play } from './sound.js?v=14';
const ART = {}, FILES = ['far', 'near', 'lantern', 'bowl', 'red1', 'red2', 'red3', 'gold', 'boss', 'cracker', 'paper', 'bill', 'coin', 'c1', 'c2', 'c3', 'c4', 's1', 's2', 's3', 's4', 's5', 's6'];
export const loadArt = onStep => { let n = 0; return Promise.all(FILES.map(async f => { ART[f] = await image(`./art/${f}.webp?v=1`); onStep?.(++n / FILES.length); })); };
const SIZE = { red: 43, gold: 47, boss: 48, cracker: 54, paper: 48, bill: 40, coin: 34, charm: 47 };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 預先畫好的柔光，比 shadowBlur 省很多
function glow(rgb) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${rgb},.95)`); r.addColorStop(.35, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }
const GOLD = glow('255,205,96'), WARM = glow('255,120,50'), WHITE = glow('255,250,225');
const BLUE = glow('150,190,255');

export function start(canvas, atlas, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }); let H = 780, k = 1, g, raf = 0, last = 0, clock = 0, paused = false, count = 3.2, done = false;
  const parts = [], texts = [], flies = [], works = []; let shake = 0, flash = 0, bowlPop = 0, turn = 0, bob = 0, nextFw = .6, sink = 0, hintAt = 0;
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    k = canvas.width / W; H = canvas.height / k; if (g) g.h = H;
  }
  size(); g = create({ h: H, noon: opt.noon });
  const bowl = () => { const w = Math.min(158, H * .2); return { x: W / 2, y: H - 10 - (hooks.safe || 0), w, h: w * .887 }; };
  const img = (im, x, y, w, r = 0, a = 1) => { const h = w * im.height / im.width; c.save(); c.globalAlpha *= a; c.translate(x, y); if (r) c.rotate(r); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); };
  const lit = (im, x, y, s, a) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(im, x - s / 2, y - s / 2, s, s); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  const say = (x, y, t, o = {}) => { if (o.big && y < H * .5) for (const q of texts) if (q.big && Math.abs(q.y - y) < 60) q.age = q.life; texts.push({ x: Math.max(60, Math.min(W - 60, x)), y, t, age: 0, life: o.life || .9, size: o.size || 24, fill: o.fill || '#ffc94f', big: o.big }); };
  function burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * (o.v || 220); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 60), g: o.g ?? 520, age: 0, life: rnd(.4, .9) * (o.life || 1), s: rnd(5, 14) * (o.s || 1), im: o.im || GOLD, r: rnd(0, TAU), vr: rnd(-6, 6), solid: o.solid }); } if (parts.length > 260) parts.splice(0, parts.length - 260); }

  const ON = {
    red: e => { burst(e.x, e.y, 6, { v: 130 }); say(e.x, e.y - 14, '+' + e.v, { size: 21 }); play('red', g.combo); if (g.combo && g.combo % 10 === 0) say(W / 2, H * .36, g.combo + ' 連接！', { size: 34, big: 1, life: 1.1 }); },
    gold: e => { burst(e.x, e.y, 20, { v: 240 }); say(e.x, e.y - 14, '+' + e.v, { size: 31, fill: '#fff1a6' }); flash = Math.max(flash, .18); play('gold'); navigator.vibrate?.(12); },
    coin: e => { burst(e.x, e.y, 5, { v: 120, s: .8 }); say(e.x, e.y - 10, '+' + e.v, { size: 18 }); play('coin'); },
    boss: e => { burst(e.x, e.y, 34, { v: 320 }); say(W / 2, H * .34, '老闆大紅包！+' + e.v, { size: 31, big: 1, life: 1.4 }); shake = 6; play('boss'); },
    overtime: e => { say(W / 2, H * .34, '「明天記得加班」', { size: 31, big: 1, life: 1.6, fill: '#d6defa' }); shake = 8; play('overtime'); },
    cracker: e => { for (let i = 0; i < 9; i++) burst(e.x + rnd(-60, 60), e.y + rnd(-60, 60), 7, { v: 260, im: i % 2 ? WARM : GOLD }); if (e.n) say(e.x, e.y - 20, `炸掉 ${e.n} 張 +${e.v}`, { size: 25 }); else say(e.x, e.y - 20, '劈哩啪啦！', { size: 25 }); shake = 12; flash = .4; play('cracker'); navigator.vibrate?.([20, 30, 20]); },
    burn: e => burst(e.x, e.y, 12, { im: WARM, v: 180, g: -120 }),
    paper: e => { say(W / 2, H * .34, '又改稿？！', { size: 34, big: 1, life: 1.2, fill: '#ffd4cb' }); shake = 9; play('paper'); navigator.vibrate?.(40); },
    bill: e => { say(e.x, e.y - 14, e.v ? '帳單 -' + e.v : '帳單！', { size: 25, fill: '#ffc3b6' }); shake = 5; play('bill'); },
    charm: e => { burst(e.x, e.y, 18, { v: 200 }); play('charm'); hooks.letter?.(e.c); },
    fever: () => { say(W / 2, H * .32, '恭喜發財！', { size: 50, big: 1, life: 1.8 }); flash = .6; shake = 10; for (let i = 0; i < 4; i++) boom(rnd(40, W - 40), rnd(H * .1, H * .3)); play('fever'); hooks.fever?.(true); navigator.vibrate?.([30, 40, 60]); },
    feverEnd: () => hooks.fever?.(false),
    lose: e => { for (const o of e.list) parts.push({ x: o.x, y: o.y, vx: rnd(-190, 190), vy: rnd(-260, -60), g: 900, age: 0, life: 1.1, s: 46, im: ART['s' + o.d], r: 0, vr: rnd(-8, 8), solid: true }); play('lose'); },
    topple: () => { say(W / 2, H * .3, '疊太高，倒啦！', { size: 34, big: 1, life: 1.3, fill: '#ffd4cb' }); shake = 10; navigator.vibrate?.(60); },
    dep: () => play('dep'),
    drop: e => { flies.push({ x: e.x, y: e.y, age: 0, d: e.d, i: e.i }); },
    saved: e => { const b = bowl(); say(W / 2, b.y - b.h - 46, `存入 +${e.v}`, { size: 34, big: 1, life: 1.3 }); hintAt = clock + 1.3; if (e.m > 1) say(W / 2, b.y - b.h - 12, `一次 ${e.n} 個 ×${e.m}`, { size: 18, big: 1, life: 1.3 }); burst(b.x, b.y - b.h * .8, 30, { v: 330, up: 220 }); for (let i = 0; i < Math.min(12, e.n); i++) parts.push({ x: b.x + rnd(-40, 40), y: b.y - b.h * .8, vx: rnd(-170, 170), vy: rnd(-460, -220), g: 1100, age: 0, life: .9, s: rnd(16, 28), im: ART.coin, r: rnd(0, 6), vr: rnd(-9, 9), solid: true }); play('saved'); hooks.score?.(g.score); navigator.vibrate?.(25); },
    ask: () => { play('ask'); hooks.ask?.(g.ask); }, askOk: () => { play('askOk'); say(W / 2, H * .34, '回得漂亮！紅包 ×2', { size: 33, big: 1, life: 1.5 }); hooks.ask?.(null); }, askBad: () => { play('askBad'); say(W / 2, H * .34, '被唸了一頓…', { size: 33, big: 1, life: 1.4, fill: '#d6defa' }); hooks.ask?.(null); },
    miss: e => say(e.x, H * .82, '可惜', { size: 18, fill: '#e9d9b0' }), full: e => say(e.x, e.y, '滿了，快存！', { size: 20 }),
    tick: e => { play('tick', e.n); hooks.hurry?.(e.n); }, over: e => { done = true; play('over'); setTimeout(() => hooks.over?.({ score: g.score, left: e.left, ...g.stat }), 900); },
  };
  // 煙火：三層速度的光絲，尾巴會閃爍、下墜（每發隨機主色＋白金芯）
  const HUE = ['255,206,110', '255,120,128', '150,196,255', '255,170,90', '214,150,255'];
  function boom(x, y) { const col = HUE[Math.floor(rnd(0, 5))], n = calm ? 24 : 74, v = rnd(105, 175); works.push({ x, y, vx: 0, vy: 0, age: 0, life: .35, core: true }); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = v * (i % 3 ? rnd(.72, 1.02) : rnd(.2, .6)); works.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rnd(.9, 1.9), col: i % 3 ? col : '255,240,200', w: rnd(.7, 1.7), tw: rnd(0, 9) }); } }

  function update(dt) {
    clock += dt; shake = Math.max(0, shake - dt * 28); flash = Math.max(0, flash - dt * 1.6); bowlPop = Math.max(0, bowlPop - dt * 5);
    if (count > 0) { const b = Math.ceil(count); count -= dt; if (Math.ceil(count) !== b || b === 4) { const n = Math.ceil(count); if (n > 0) { play('count'); say(W / 2, H * .42, String(n), { size: 110, big: 1, life: .8 }); } else { play('go'); say(W / 2, H * .42, '開搶！', { size: 72, big: 1, life: 1 }); } } }
    else if (!done) g.update(dt);
    for (const e of g.ev.splice(0)) ON[e.k]?.(e);
    hooks.time?.(g.t);
    nextFw -= dt * (g.fever > 0 ? 3.5 : 1); if (nextFw <= 0) { nextFw = rnd(1.4, 2.8); boom(rnd(30, W - 30), rnd(H * .06, H * .3)); }
    const sp = Math.abs(g.v); bob += dt * (3 + sp * .035); turn += (g.v / 420 - turn) * Math.min(1, dt * 12); sink += ((g.dep ? 1 : 0) - sink) * Math.min(1, dt * 14);
    const step = (a, f) => { for (let i = a.length - 1; i >= 0; i--) { a[i].age += dt; if (a[i].age >= a[i].life) a.splice(i, 1); else f(a[i]); } };
    step(parts, p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; });
    step(works, p => { const d = Math.exp(-1.9 * dt); p.vx *= d; p.vy = p.vy * d + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    step(texts, () => {});
    for (let i = flies.length - 1; i >= 0; i--) if ((flies[i].age += dt * 3.1) >= 1) { const b = bowl(); bowlPop = 1; burst(b.x + rnd(-30, 30), b.y - b.h * .85, 3, { v: 130 }); play('drop', flies[i].i); flies.splice(i, 1); }
  }

  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high';
    const sx = shake ? rnd(-shake, shake) * .5 : 0, sy = shake ? rnd(-shake, shake) * .5 : 0, pan = (g.x - W / 2) / (W / 2);
    const fw = Math.max(W + 34, H * 1.02 * ART.far.width / ART.far.height), fh = fw * ART.far.height / ART.far.width;
    c.drawImage(ART.far, (W - fw) / 2 - pan * 7 + sx * .4, H - fh + sy * .4, fw, fh);
    if (works.length) { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (const p of works) { const q = p.age / p.life; if (p.core) { c.globalAlpha = 1 - q; const z = 60 + q * 150; c.drawImage(WHITE, p.x - z / 2, p.y - z / 2, z, z); continue; } const tail = .16 + q * .1, a = (1 - q) * (q > .5 ? .55 + .45 * Math.sin(p.age * 38 + p.tw) : 1); c.globalAlpha = Math.max(0, a); c.strokeStyle = `rgb(${p.col})`; c.lineWidth = p.w * (1.2 - q * .6); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * tail, p.y - p.vy * tail); c.stroke(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    // 近景攤位：左右兩半各自貼齊邊緣，跟著移動多一點
    const nh = H * 1.04, nw = nh * ART.near.width / ART.near.height, half = ART.near.width / 2, nx = pan * 13;
    c.drawImage(ART.near, 0, 0, half, ART.near.height, -14 - nx + sx * .7, H - nh + sy * .7, nw / 2, nh); c.drawImage(ART.near, half, 0, half, ART.near.height, W + 14 - nw / 2 - nx + sx * .7, H - nh + sy * .7, nw / 2, nh);
    for (const [x, len, ph, w] of [[26, 150, 0, 50], [W - 26, 176, 1.7, 56]]) { const r = Math.sin(clock * 1.1 + ph) * .05 - g.v * .00006; c.save(); c.translate(x - nx * 1.2, -34); c.rotate(r); c.strokeStyle = '#7a3a1c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.stroke(); lit(WARM, 0, len + w * .8, w * 3.4, .42 + Math.sin(clock * 3 + ph) * .05); const h = w * ART.lantern.height / ART.lantern.width; c.drawImage(ART.lantern, -w / 2, len, w, h); c.restore(); }
    if (g.fever > 0) { c.save(); c.translate(W / 2, H * .42); c.rotate(clock * .22); const a = Math.min(1, g.fever, (8 - g.fever) * 3) * .34; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); const l = c.createLinearGradient(0, 0, 0, H * .8); l.addColorStop(0, `rgba(255,190,70,${a})`); l.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = l; c.beginPath(); c.moveTo(0, 0); c.lineTo(-52, H * .8); c.lineTo(52, H * .8); c.fill(); } c.restore(); }
    c.save(); c.translate(sx, sy);
    // 掉落物（塔後面先畫壞東西以外的拖光）
    for (const o of g.items) {
      const im = o.k === 'red' ? ART['red' + o.d] : o.k === 'charm' ? ART['c' + (o.c + 1)] : ART[o.k], w = SIZE[o.k];
      if (o.k === 'gold' || o.k === 'charm' || o.k === 'boss') { c.save(); const l = c.createLinearGradient(0, o.y - 120, 0, o.y); l.addColorStop(0, 'rgba(255,200,90,0)'); l.addColorStop(1, `rgba(255,196,84,${o.k === 'gold' ? .62 : .36})`); c.fillStyle = l; c.beginPath(); c.moveTo(o.x - w * .16, o.y - 120); c.lineTo(o.x + w * .16, o.y - 120); c.lineTo(o.x + w * .44, o.y); c.lineTo(o.x - w * .44, o.y); c.fill(); c.restore(); lit(GOLD, o.x, o.y, w * 2.5, .55); }
      if (o.k === 'cracker') lit(WARM, o.x - 24, o.y + 30, rnd(40, 62), .9);
      const spin = o.k === 'coin' ? Math.abs(Math.cos(o.age * 7 + o.ph)) * .8 + .2 : 1; c.save(); c.translate(o.x, o.y); c.rotate(o.k === 'charm' ? Math.sin(o.age * 3) * .16 : o.r); c.scale(spin, 1); const h = w * im.height / im.width; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
    }
    // 人物
    const foot = g.footY(), hop = Math.abs(Math.sin(bob)) * Math.min(8, 1.2 + Math.abs(g.v) * .018), air = 1 - hop / 40, squash = 1 - sink * .09 + Math.sin(clock * 3.2) * .008;
    c.fillStyle = 'rgba(10,4,14,.42)'; c.beginPath(); c.ellipse(g.x, foot + 2, 33 * air, 7.5 * air, 0, 0, TAU); c.fill();
    const CH = 112; c.save(); c.translate(g.x, foot - hop); c.rotate(Math.max(-.13, Math.min(.13, g.v * .00026))); c.scale(2 - squash, squash);
    if (atlas) { const fr = turn > .62 ? 2 : turn > .2 ? 1 : turn < -.62 ? 10 : turn < -.2 ? 11 : 0, a = atlas.height; c.drawImage(atlas, fr * a, 0, a, a, -CH / 2, -CH * .965, CH, CH); }
    c.restore();
    // 紅包塔
    const n = g.stack.length, dy = -hop + sink * 9, bw = 60;
    if (n >= 5) lit(GOLD, g.at(n >> 1).x, g.at(n >> 1).y, 120 + n * 9, .1 + n * .008);
    for (let i = 0; i < n; i++) { const p = g.at(i), im = ART['s' + g.stack[i].d], h = bw * im.height / im.width; c.save(); c.translate(p.x + (i % 2 ? 1.5 : -1.5), p.y + dy); c.rotate(g.lean * Math.min(1.1, .25 + i * .06)); c.drawImage(im, -bw / 2, -h / 2, bw, h); c.restore(); }
    if (g.stuck > 0) img(ART.paper, g.x + Math.sin(clock * 9) * 3, g.headY() + 33 - hop, 54, Math.sin(clock * 11) * .12, Math.min(1, g.stuck * 3));
    if (g.slow > 0) { for (let i = 0; i < 3; i++) lit(BLUE, g.x + Math.cos(clock * 5 + i * 2.1) * 31, g.headY() + 5 + Math.sin(clock * 5 + i * 2.1) * 9, 18, .9); }
    // 聚寶盆
    const b = bowl(), pop = 1 + bowlPop * .07 + (n >= 10 && !g.dep ? Math.sin(clock * 7) * .025 : 0); lit(GOLD, b.x, b.y - b.h * .6, b.w * 2.1, .3 + bowlPop * .4 + (n >= 5 ? .14 : 0));
    const bh = b.h * pop, w2 = b.w * (2 - pop) ; c.drawImage(ART.bowl, b.x - w2 / 2, b.y - bh, w2, bh);
    for (const f of flies) { const t = f.age, ex = b.x, ey = b.y - b.h * .82, x = f.x + (ex - f.x) * t, y = f.y + (ey - f.y) * t * t - Math.sin(t * Math.PI) * 26, im = ART['s' + f.d], w = 60 * (1 - t * .4); img(im, x, y, w, t * 4 * (f.i % 2 ? 1 : -1)); }
    for (const p of parts) { const a = 1 - p.age / p.life; if (p.solid) img(p.im, p.x, p.y, p.s, p.r, Math.min(1, a * 2.4)); else { const z = p.s * (1.2 + a); c.globalAlpha = a; c.drawImage(p.im, p.x - z / 2, p.y - z / 2, z, z); c.globalAlpha = 1; } }
    if (n >= 5 && !g.dep && count <= 0 && clock > hintAt) { const y = b.y - b.h - 17 + Math.sin(clock * 6) * 2; c.fillStyle = '#6e0c12'; c.strokeStyle = '#f7cf73'; c.lineWidth = 1.6; c.beginPath(); if (c.roundRect) c.roundRect(b.x - 88, y - 15, 176, 29, 15); else c.rect(b.x - 88, y - 15, 176, 29); c.fill(); c.stroke(); c.font = '900 15px "Noto Serif TC","Songti TC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffeab0'; c.fillText(`往下滑，存 ${n} 個${bonusOf(n) > 1 ? ' ×' + bonusOf(n) : ''}`, b.x, y); }
    for (const t of texts) { const q = t.age / t.life, s = t.big ? (q < .12 ? .5 + q / .12 * .62 : q < .2 ? 1.12 - (q - .12) * 1.5 : 1) : 1; label(t.t, t.x, t.y - (t.big ? 14 : 46) * q, t.size * s, t.fill, Math.min(1, (1 - q) * 6)); }
    c.restore();
    if (g.t < 10 && !done && count <= 0) { const l = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .68); l.addColorStop(0, 'rgba(200,20,20,0)'); l.addColorStop(1, `rgba(210,20,20,${.22 + Math.sin(clock * 8) * .1})`); c.fillStyle = l; c.fillRect(0, 0, W, H); }
    if (flash > 0) { c.globalAlpha = Math.min(.7, flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function label(t, x, y, size, fill, a) { c.save(); c.globalAlpha = Math.max(0, a); c.font = `900 ${size}px "Noto Serif TC","Songti TC",serif`; const m = c.measureText(t).width; if (m > W - 24) c.font = `900 ${size * (W - 24) / m}px "Noto Serif TC","Songti TC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(4, size * .2); c.strokeStyle = '#5a0d12'; c.strokeText(t, x, y); const l = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); l.addColorStop(0, '#fffdf0'); l.addColorStop(1, fill); c.fillStyle = l; c.fillText(t, x, y); c.restore(); }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!paused) { update(dt); draw(); } }

  // 操作：手指放哪都能拖（相對移動）；快速往下滑，或點聚寶盆＝存
  let pid = null, lx = 0, trail = [], t0 = 0, p0 = { x: 0, y: 0 };
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const down = e => { if (pid !== null) return; pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (x) {} const p = pos(e); lx = p.x; trail = [{ ...p, t: e.timeStamp }]; t0 = e.timeStamp; p0 = p; };
  const move = e => { if (e.pointerId !== pid) return; const p = pos(e); trail.push({ ...p, t: e.timeStamp }); while (trail.length > 2 && e.timeStamp - trail[0].t > 130) trail.shift(); const dx = p.x - trail[0].x, dy = p.y - trail[0].y; if (dy > 46 && dy > Math.abs(dx) * 1.5 && count <= 0) { if (g.deposit()) trail = [{ ...p, t: e.timeStamp }]; } g.move(g.tx + (p.x - lx) * 1.5); lx = p.x; };
  const up = e => { if (e.pointerId !== pid) return; pid = null; const p = pos(e), b = bowl(); if (e.type === 'pointerup' && e.timeStamp - t0 < 260 && Math.hypot(p.x - p0.x, p.y - p0.y) < 12 && Math.abs(p.x - b.x) < b.w * .55 && p.y > b.y - b.h - 30 && count <= 0) g.deposit(); };   // 輕點聚寶盆
  // 電腦：A／D 或左右鍵移動，S／↓／空白鍵存。認實體按鍵位置，中文輸入法或大寫鎖定時也有效；放開就停
  const LR = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, SAVE = ['ArrowDown', 'KeyS', 'Space'];
  const keys = new Set(), stopRun = () => { keys.clear(); g.move(g.x + g.v * .05); };
  const key = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const isDown = e.type === 'keydown', n = LR[e.code];
    if (n) { e.preventDefault(); if (isDown) keys.add(n); else if (keys.delete(n) && !keys.size) stopRun(); }
    else if (isDown && !paused && SAVE.includes(e.code)) { e.preventDefault(); if (!e.repeat && count <= 0) g.deposit(); }
  };
  const kt = setInterval(() => { if (keys.size && !paused) g.move(g.x + (keys.has('r') - keys.has('l')) * 90); }, 16);
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('blur', stopRun); addEventListener('resize', size);
  if (opt.fast) count = 0;
  raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { g, pause: v => { paused = v; last = performance.now(); if (v) keys.clear(); }, get paused() { return paused; }, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60); draw(); },
    stop() { cancelAnimationFrame(raf); clearInterval(kt); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('blur', stopRun); removeEventListener('resize', size); } };
}
