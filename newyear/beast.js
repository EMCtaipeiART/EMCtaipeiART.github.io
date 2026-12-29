// 年獸來襲的畫面：城門屋脊上的年獸、接鞭炮往上丟、噴火與改稿單、舞獅大招、結束年獸逃跑。規則在 beast-logic.js。
import { createBeast, W, DIZZY } from './beast-logic.js?v=15';
import { image } from './who.js?v=15';
import { play } from './sound.js?v=15';
import { makeFx, GOLD, WARM, WHITE, rnd, TAU } from './fx.js?v=15';
const ART = {}, FILES = ['square', 'idle', 'open', 'hurt', 'dizzy', 'lion', 'cracker', 'big', 'rocket', 'bless', 'fire'];
const SIZE = { cracker: 50, big: 70, rocket: 31, bless: 56, fire: 54, paper: 60 };
let loading = null;
export const loadBeast = () => (loading ||= Promise.all([...FILES.map(async f => { ART[f] = await image(`./art/beast/${f}.webp?v=1`); }), image('./art/paper.webp?v=1').then(i => { ART.paper = i; })]).catch(e => { loading = null; throw e; }));
const CONF = ['#e0262d', '#ff6a4d', '#ffd267', '#b3131b'].map(f => { const v = document.createElement('canvas'); v.width = 10; v.height = 6; const g = v.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 10, 6); return v; });

export function startBeast(canvas, atlas, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W); let H = 780, k = 1, g, raf = 0, last = 0, clock = 0, paused = false, count = 3.2, done = false;
  let jolt = 0, turn = 0, bob = 0, sent = 0, lionOut = 0, nextFw = 1, streak = 0, streakAt = -9, wave = 0;
  // 不會變的東西先畫成剛好的大小：背景＋牆面壓暗、暴怒紅框、帶光暈的掉落物、年獸各姿勢。每格只剩貼圖，手機才跑得順
  let BG, EDGE, SP = {}, POSE = {};
  const layer = (w, h, f) => { const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k); const q = v.getContext('2d'); q.scale(k, k); q.imageSmoothingQuality = 'high'; f(q); return v; };
  function bake() {
    const bh = Math.max(H * 1.03, (W + 24) * 1.5), wd = bh / 1.5, mw = W + 24;
    BG = layer(mw, bh, q => { q.drawImage(ART.square, (mw - wd) / 2, 0, wd, bh); const o = bh - H, l = q.createLinearGradient(0, o + H * .45, 0, o + H * .82); l.addColorStop(0, 'rgba(12,10,50,0)'); l.addColorStop(.25, 'rgba(12,10,50,.5)'); l.addColorStop(.8, 'rgba(12,10,50,.42)'); l.addColorStop(1, 'rgba(12,10,50,0)'); q.fillStyle = l; q.fillRect(0, o + H * .45, mw, H * .37); });
    EDGE = document.createElement('canvas'); EDGE.width = 98; EDGE.height = Math.round(H / 4); { const q = EDGE.getContext('2d'); q.scale(.25, .25); const v = q.createRadialGradient(W / 2, H / 2, H * .32, W / 2, H / 2, H * .7); v.addColorStop(0, 'rgba(220,30,10,0)'); v.addColorStop(1, 'rgba(220,30,10,1)'); q.fillStyle = v; q.fillRect(0, 0, W + 4, H + 4); }
    for (const n of ['cracker', 'big', 'rocket', 'bless', 'fire', 'paper']) { const w = SIZE[n], h = w * ART[n].height / ART[n].width, z = Math.max(w * 2.3, h * 1.25); SP[n] = { z, v: layer(z, z, q => { if (n !== 'paper') { const a = n === 'cracker' || n === 'fire' ? WARM : GOLD, e = Math.min(z, w * 2.3); q.globalAlpha = n === 'cracker' ? .6 : .75; q.drawImage(a, (z - e) / 2, (z - e) / 2, e, e); q.globalAlpha = 1; } q.drawImage(ART[n], (z - w) / 2, (z - h) / 2, w, h); }) }; }
    const w = bw(); for (const n of ['idle', 'open', 'hurt', 'dizzy']) { const h = w * ART[n].height / ART[n].width; POSE[n] = { h, v: layer(w, h, q => q.drawImage(ART[n], 0, 0, w, h)) }; }
  }
  const stamp = (n, x, y, r = 0, z = 1) => { const o = SP[n], s = o.z * z; c.save(); c.translate(x, y); if (r) c.rotate(r); c.drawImage(o.v, -s / 2, -s / 2, s, s); c.restore(); };
  const bw = () => Math.min(286, H * .325), ridge = () => H * .455;
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; if (g) g.h = H; bake(); }
  size(); g = createBeast({ h: H });
  const confetti = (x, y, n) => { for (let i = 0; i < n; i++) fx.toss({ x, y, vx: rnd(-240, 240), vy: rnd(-320, -20), g: 520, s: rnd(6, 11), im: CONF[i % 4], r: rnd(0, 6), vr: rnd(-12, 12), life: rnd(.7, 1.3) }); };

  const ON = {
    catch: e => { fx.burst(e.x, e.y, 5, { v: 130 }); play('toss', g.combo); if (g.combo && g.combo % 10 === 0) { fx.say(W / 2, H * .6, `${g.combo} 連接！傷害 ×${g.mult()}`, { size: 27, big: 1 }); play('charm'); } },
    hit: e => {
      jolt = Math.min(1, jolt + (e.kind === 'lion' ? 1 : e.kind === 'big' ? .75 : .42)); streak = clock - streakAt < .5 ? streak + 1 : 0; streakAt = clock; const x = e.x + rnd(-14, 14), y = e.y + rnd(-10, 10);
      fx.burst(x, y, e.crit || e.kind === 'big' ? 22 : 10, { v: 260, im: e.crit ? WARM : GOLD }); confetti(x, y, e.kind === 'lion' ? 40 : e.kind === 'big' ? 14 : 5);
      fx.say(x + (streak % 3 - 1) * 46, y - 26 - streak % 3 * 16, String(e.d), { size: e.crit ? 36 : e.kind === 'big' || e.kind === 'lion' ? 32 : 22, fill: e.crit ? '#ff9b3d' : '#ffc94f', life: .75 });
      if (e.crit) { fx.shake = Math.max(fx.shake, 7); fx.say(e.x, y + 44, '丟進嘴裡！', { size: 22, life: .7 }); } if (e.kind === 'big') fx.shake = Math.max(fx.shake, 6); play(e.kind === 'big' || e.crit ? 'boom' : 'pop'); navigator.vibrate?.(e.crit ? 20 : 8);
    },
    open: () => play('growl'), stop: () => { fx.say(W / 2, H * .53, '噎住了！', { size: 40, big: 1, life: 1.2 }); fx.flash = .25; play('boss'); },
    fire: () => play('roar'), spit: () => play('whoosh'), roar: () => { play('roar'); fx.shake = 10; fx.say(W / 2, H * .53, '小心改稿單！', { size: 29, big: 1, life: 1, fill: '#ffd4cb' }); }, papers: () => play('paper'),
    hurt: e => { fx.burst(e.x, e.y, 24, { im: WARM, v: 260 }); fx.say(g.x, g.headY() - 20, '好燙！', { size: 28, fill: '#ffc3b6' }); fx.shake = 14; play('overtime'); navigator.vibrate?.(70); },
    paper: () => { fx.say(g.x, g.headY() - 20, '又改稿？！', { size: 27, fill: '#ffc3b6' }); fx.shake = 8; play('paper'); navigator.vibrate?.(45); },
    bless: e => { fx.burst(e.x, e.y, 20, { v: 220 }); fx.say(g.x, g.headY() - 20, '福氣護身', { size: 25 }); play('charm'); }, block: e => { fx.ring(g.x, g.headY() + 40, 70); fx.burst(e.x, e.y, 26, { v: 280 }); fx.say(g.x, g.headY() - 20, '擋住了！', { size: 27 }); play('saved'); },
    ready: () => { hooks.ready?.(true); play('ready'); fx.say(W / 2, H * .6, '氣滿了！往上滑', { size: 30, big: 1, life: 1.2 }); },
    lion: () => { hooks.ready?.(false); fx.flash = .3; fx.say(W / 2, H * .62, '舞獅出動！', { size: 46, big: 1, life: 1.2 }); play('fever'); navigator.vibrate?.([30, 40, 60]); },
    dizzy: () => { lionOut = 1; fx.flash = .55; fx.shake = 20; for (let i = 0; i < 4; i++) fx.boom(rnd(50, W - 50), rnd(H * .08, H * .36)); fx.say(W / 2, H * .53, '年獸暈了！傷害加倍', { size: 32, big: 1, life: 1.5 }); play('cracker'); play('boom'); },
    wake: () => play('growl'), rage: () => { fx.say(W / 2, H * .53, '年獸暴怒！', { size: 42, big: 1, life: 1.4, fill: '#ff9c86' }); fx.shake = 14; play('roar'); hooks.hurry?.(); },
    tick: e => play('tick', e.n), over: () => { done = true; for (const o of [...g.items, ...g.bads]) fx.burst(o.x, o.y, 6, { v: 150 }); g.items = []; g.bads = []; play('over'); play('cracker'); fx.say(W / 2, H * .53, '年獸逃走了！', { size: 42, big: 1, life: 2 }); },
  };

  function update(dt) {
    clock += dt; fx.update(dt); jolt = Math.max(0, jolt - dt * 3.4); lionOut = Math.max(0, lionOut - dt * 2.2);
    if (count > 0) { const b = Math.ceil(count); count -= dt; const n = Math.ceil(count); if (n !== b || b === 4) { if (n > 0) { play('count'); fx.say(W / 2, H * .6, String(n), { size: 104, big: 1, life: .8 }); } else { play('go'); fx.say(W / 2, H * .6, '開打！', { size: 68, big: 1, life: 1 }); } } }
    else g.update(dt);
    for (const e of g.ev.splice(0)) ON[e.k]?.(e);
    hooks.frame?.(g);
    bob += dt * (3 + Math.abs(g.v) * .035); turn += (g.v / 420 - turn) * Math.min(1, dt * 12);
    wave = g.b.st === 'roar' ? (wave + dt * 1.6) % 1 : 0;
    if ((nextFw -= dt) <= 0) { nextFw = done ? .16 : rnd(2, 3.6); fx.boom(rnd(30, W - 30), rnd(H * .08, H * .3)); }
    if (done && (sent += dt) > 2 && sent < 99) { sent = 99; hooks.over?.({ score: g.dmg, ...g.stat }); }
  }

  function beast() {
    const b = g.b, w = bw(), ps = POSE[done ? 'hurt' : b.st === 'dizzy' || b.st === 'stun' ? 'dizzy' : b.st !== 'idle' ? 'open' : jolt > .3 ? 'hurt' : 'idle'], im = ps.v, h = ps.h;
    const mad = g.t <= 15 && !done, away = done ? Math.min(1, sent / 1.5) : 0, x = b.x + Math.sin(clock * 47) * jolt * 7 + (b.st === 'roar' ? rnd(-2.5, 2.5) : 0) + away * away * 260, y = ridge() - Math.abs(Math.sin(clock * 9)) * (done ? 26 : 0) - (b.st === 'idle' ? Math.abs(Math.sin(clock * (mad ? 7 : 4))) * 3 : 0);
    if (mad) fx.lit(WARM, x, y - h * .5, w * 1.7, .5 + Math.sin(clock * 8) * .12);
    const br = 1 + Math.sin(clock * 2.6) * .012, sq = 1 - jolt * .09; c.save(); c.globalAlpha = 1 - away * .9; c.translate(x, y + 8); c.rotate(b.st === 'dizzy' ? Math.sin(clock * 5) * .045 : 0); c.scale((2 - sq) * (1 - away * .35), sq * br * (1 - away * .35)); c.drawImage(im, -w / 2, -h, w, h); c.restore();
    if (jolt > .5 && !done) fx.lit(WHITE, x, y - h * .5, w * .9, (jolt - .5) * .8);
    if (b.st === 'open') { const p = 1 - b.left / 1.4, z = 60 + p * 120; fx.lit(WARM, x, y - h * .47, z * (1 + Math.sin(clock * 30) * .08), .85); }
    if (b.st === 'roar') for (let i = 0; i < 3; i++) { const q = (wave + i / 3) % 1; c.save(); c.globalAlpha = (1 - q) * .7; c.strokeStyle = '#ffe2b0'; c.lineWidth = 4 * (1 - q) + 1; c.beginPath(); c.arc(x, y - h * .47, 30 + q * 170, .15 * Math.PI, .85 * Math.PI); c.stroke(); c.restore(); }
    if (b.st === 'dizzy' || b.st === 'stun') for (let i = 0; i < 5; i++) { const a = clock * 4 + i * TAU / 5, yy = y - h * .93 + Math.sin(a) * 13; star(x + Math.cos(a) * w * .3, yy, 8 + Math.sin(a) * 2.5); }
  }
  function star(x, y, r) { c.save(); c.translate(x, y); c.fillStyle = '#ffd75e'; c.strokeStyle = '#8a3b06'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); c.restore(); }

  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'medium'; const S = fx.shake, sx = S ? rnd(-S, S) * .5 : 0, sy = S ? rnd(-S, S) * .5 : 0, pan = (g.x - W / 2) / (W / 2);
    c.drawImage(BG, -12 - pan * 6 + sx * .5, H - BG.height / k + sy * .5, BG.width / k, BG.height / k);
    fx.drawWorks(); c.save(); c.translate(sx, sy); beast();
    // 還在年獸身前的先畫小、畫淡，過了屋脊才變實，和往上丟的分得開
    for (const o of g.items) { const q = Math.max(0, Math.min(1, (o.y - ridge() + 70) / 90)); c.globalAlpha = .4 + q * .6; stamp(o.k, o.x, o.y, o.k === 'bless' ? Math.sin(o.age * 3) * .14 : o.r, .72 + q * .28); } c.globalAlpha = 1;
    for (const o of g.bads) if (o.k === 'fire') stamp('fire', o.x, o.y - 8, Math.atan2(-o.vx, o.vy), 1 + Math.sin(clock * 40) * .05); else stamp('paper', o.x, o.y, Math.sin(o.age * 4 + o.x) * .22);
    // 人物
    const foot = g.footY(), hop = g.stun > 0 ? 0 : Math.abs(Math.sin(bob)) * Math.min(8, 1.2 + Math.abs(g.v) * .018), CH = 108;
    c.fillStyle = 'rgba(10,4,14,.42)'; c.beginPath(); c.ellipse(g.x, foot + 2, 32, 7, 0, 0, TAU); c.fill();
    c.save(); c.translate(g.x, foot - hop); if (g.stun > 0) c.rotate(Math.sin(clock * 30) * .09); else c.rotate(Math.max(-.13, Math.min(.13, g.v * .00026))); if (g.safe > 0 && Math.sin(clock * 38) > 0) c.globalAlpha = .5;
    if (atlas) { const fr = turn > .62 ? 2 : turn > .2 ? 1 : turn < -.62 ? 10 : turn < -.2 ? 11 : 0, a = atlas.height; c.drawImage(atlas, fr * a, 0, a, a, -CH / 2, -CH * .965, CH, CH); } c.restore();
    if (g.stun > 0) for (let i = 0; i < 3; i++) { const a = clock * 6 + i * TAU / 3; star(g.x + Math.cos(a) * 26, g.headY() - 4 + Math.sin(a) * 6, 6); }
    if (g.busy > 0) fx.img(ART.paper, g.x + Math.sin(clock * 9) * 3, g.headY() + 30, 54, Math.sin(clock * 11) * .12, Math.min(1, g.busy * 3));
    if (g.shield) { fx.lit(GOLD, g.x, foot - 46, 170, .5); for (let i = 0; i < 2; i++) { const a = clock * 2.6 + i * Math.PI; fx.img(ART.bless, g.x + Math.cos(a) * 46, foot - 46 + Math.sin(a) * 10, 26 + Math.sin(a) * 4); } }
    if (g.combo >= 10 && count <= 0 && !done) fx.label(`${g.combo} 連・×${g.mult()}`, 74, H - 34, 21, '#ffc94f');
    // 往上丟的鞭炮
    for (const s of g.shots) { const q = s.q, tx = g.b.x + s.ph * .6, ty = g.beastY() + s.ph * .3, x = s.x + (tx - s.x) * q, y = s.y + (ty - s.y) * q - Math.sin(q * Math.PI) * 40; const q0 = Math.max(0, q - .16), bx = s.x + (tx - s.x) * q0, by = s.y + (ty - s.y) * q0 - Math.sin(q0 * Math.PI) * 40; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,170,60,.45)'; c.lineWidth = 15 * (1 - q * .4); c.beginPath(); c.moveTo(bx, by); c.lineTo(x, y); c.stroke(); c.strokeStyle = 'rgba(255,240,190,.8)'; c.lineWidth = 5; c.stroke(); c.restore(); stamp(s.k, x, y, s.k === 'rocket' ? Math.atan2(tx - s.x, s.y - ty) : q * 9, .8 - q * .25); }
    if (g.lion || lionOut > 0) { const q = g.lion ? g.lion.q : 1, e = q * q, x0 = g.lion ? g.lion.x0 : g.b.x, x = x0 + (g.b.x - x0) * q, y = H * .95 + (g.beastY() + 30 - H * .95) * (1 - (1 - q) ** 2), w = 190 + e * 90; fx.lit(GOLD, x, y, w * 1.9, g.lion ? .8 : lionOut * .8); fx.img(ART.lion, x, y + (1 - lionOut) * (g.lion ? 0 : 60), w, Math.sin(q * 5) * .12, g.lion ? 1 : lionOut); }
    fx.drawParts(); fx.drawTexts(); c.restore();
    if (g.t < 15 && !done && count <= 0) { c.globalAlpha = .28 + Math.sin(clock * 7) * .08; c.drawImage(EDGE, 0, 0, W, H); c.globalAlpha = 1; }
    if (g.b.st === 'dizzy' && !done) { const w = 150, x = W / 2 - w / 2, y = H * .485; c.fillStyle = '#2b0a12cc'; c.fillRect(x, y, w, 7); c.fillStyle = '#ffd75e'; c.fillRect(x + 1, y + 1, (w - 2) * g.b.left / DIZZY, 5); }
    if (fx.flash > 0) { c.globalAlpha = Math.min(.65, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function frame(t) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) { update(dt); draw(); } }

  // 操作：手指放哪都能拖；往上滑或按鑼＝舞獅。電腦 A／D、左右鍵移動，空白鍵／W／↑ 放舞獅，認 e.code
  const ult = () => { if (!paused && count <= 0) g.ult(); };
  let pid = null, lx = 0, trail = [];
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const down = e => { if (pid !== null) return; pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (x) {} const p = pos(e); lx = p.x; trail = [{ ...p, t: e.timeStamp }]; };
  const move = e => { if (e.pointerId !== pid) return; const p = pos(e); trail.push({ ...p, t: e.timeStamp }); while (trail.length > 2 && e.timeStamp - trail[0].t > 130) trail.shift(); const dx = p.x - trail[0].x, dy = p.y - trail[0].y; if (-dy > 60 && -dy > Math.abs(dx) * 1.6) { ult(); trail = [{ ...p, t: e.timeStamp }]; } g.move(g.tx + (p.x - lx) * 1.5); lx = p.x; };
  const up = e => { if (e.pointerId === pid) pid = null; };
  const LR = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, keys = new Set(), stopRun = () => { keys.clear(); g.move(g.x + g.v * .05); };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const on = e.type === 'keydown', n = LR[e.code]; if (n) { e.preventDefault(); if (on) keys.add(n); else if (keys.delete(n) && !keys.size) stopRun(); } else if (on && !paused && ['Space', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); if (!e.repeat) ult(); } };
  const kt = setInterval(() => { if (keys.size && !paused) g.move(g.x + (keys.has('r') - keys.has('l')) * 90); }, 16), L = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]], K = [['keydown', key], ['keyup', key], ['blur', stopRun], ['resize', size]];
  L.forEach(([n, f]) => canvas.addEventListener(n, f)); K.forEach(([n, f]) => addEventListener(n, f)); if (opt.fast) count = 0;
  raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { g, ult, pause: v => { paused = v; last = performance.now(); if (v) keys.clear(); }, get paused() { return paused; }, stop() { cancelAnimationFrame(raf); clearInterval(kt); L.forEach(([n, f]) => canvas.removeEventListener(n, f)); K.forEach(([n, f]) => removeEventListener(n, f)); } };
}
