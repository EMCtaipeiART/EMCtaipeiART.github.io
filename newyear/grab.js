// 搶紅包的畫面與同步：財神廟前的紅毯，2～4 人頂著紅包塔互撞、存進聚寶盆。規則在 grab-logic.js，連線在 room.js。
// 連線時房主算整個世界，每秒 15 包送給大家；客人自己的位置自己先動，再回報給房主。
import { createGrab, createMirror, pack, promote, W, LAST, CHEST, GOD, topOf } from './grab-logic.js?v=16';
import { image } from './who.js?v=16';
import { play } from './sound.js?v=16';
import { makeFx, GOLD, WARM, WHITE, rnd, TAU } from './fx.js?v=16';
const ART = {}, FILES = { square: 'grab/square', hat: 'grab/hat', ram: 'grab/ram', crown: 'grab/crown', red1: 'red1', red2: 'red2', red3: 'red3', gold: 'gold', paper: 'paper', bowl: 'bowl', s1: 's1', s2: 's2', s3: 's3', s6: 's6' };
const SIZE = { red1: 34, red2: 34, red3: 34, gold: 44, paper: 52, hat: 74 }, SEND = 1 / 15;
let loading = null;
export const loadGrab = () => (loading ||= Promise.all(Object.entries(FILES).map(async ([k, f]) => { ART[k] = await image(`./art/${f}.webp?v=1`); })).catch(e => { loading = null; throw e; }));

/** seats：[{name, id（連線編號，電腦為 null）, bot}]；me：我是第幾個；link：連線（單機為 null） */
export function startGrab(canvas, atlases, seats, me, link, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W); let H = 780, k = 1, raf = 0, last = 0, clock = 0, paused = false, count = 3.2, done = false, sent = 0;
  let tick = 0, quiet = 0, nextFw = 1, out = [], flies = [], ghosts = [], host = !link || link.host, board = 0;
  const feel = seats.map(() => ({ turn: 0, bob: 0, lean: 0, lv: 0, pop: 0 })), of = id => seats.findIndex(s => s.id === id);
  let g = host ? createGrab({ seats: seats.map((s, i) => ({ name: s.name, bot: s.bot, remote: !s.bot && i !== me })) }) : createMirror(seats, me);
  let BG, EDGE, SP = {};
  const layer = (w, h, f) => { const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k); const q = v.getContext('2d'); q.scale(k, k); q.imageSmoothingQuality = 'high'; f(q); return v; };
  const foot = () => H * .845, sy = y => foot() - y;
  function bake() {
    const bh = Math.max(H * 1.02, (W + 16) * 1.5), wd = bh / 1.5, mw = W + 16;
    BG = layer(mw, bh, q => { q.drawImage(ART.square, (mw - wd) / 2, 0, wd, bh); const o = bh - H, l = q.createLinearGradient(0, o + H * .22, 0, o + H * .8); l.addColorStop(0, 'rgba(14,8,46,0)'); l.addColorStop(.25, 'rgba(14,8,46,.5)'); l.addColorStop(.75, 'rgba(14,8,46,.5)'); l.addColorStop(1, 'rgba(14,8,46,.08)'); q.fillStyle = l; q.fillRect(0, o + H * .22, mw, H * .58); });
    EDGE = document.createElement('canvas'); EDGE.width = 98; EDGE.height = Math.round(H / 4); { const q = EDGE.getContext('2d'); q.scale(.25, .25); const v = q.createRadialGradient(W / 2, H / 2, H * .32, W / 2, H / 2, H * .7); v.addColorStop(0, 'rgba(255,190,40,0)'); v.addColorStop(1, 'rgba(255,170,30,1)'); q.fillStyle = v; q.fillRect(0, 0, W + 4, H + 4); }
    for (const n of Object.keys(SIZE)) { const w = SIZE[n], h = w * ART[n].height / ART[n].width, z = Math.max(w, h) * 1.9; SP[n] = { z, v: layer(z, z, q => { if (n !== 'paper') { q.globalAlpha = n === 'hat' ? 1 : n === 'gold' ? .85 : .5; q.drawImage(GOLD, 0, 0, z, z); q.globalAlpha = 1; } q.drawImage(ART[n], (z - w) / 2, (z - h) / 2, w, h); }) }; }
  }
  const stamp = (n, x, y, r = 0) => { const o = SP[n]; c.save(); c.translate(x, y); if (r) c.rotate(r); c.drawImage(o.v, -o.z / 2, -o.z / 2, o.z, o.z); c.restore(); };
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; bake(); }
  size();

  const nick = i => seats[i].name.replace('電腦', ''), rows = [-26, -16, -6], deep = seats.map((s, i) => i === me ? 9 : rows[(i - (i > me)) % 3]);   // 每個人站的前後不同，擠在一起才看得清楚
  const P = i => g.players[i], head = i => sy(topOf(P(i)) + 34), mine = i => i === me;
  const ON = {
    dash: e => { if (mine(e.p)) { play('whoosh'); navigator.vibrate?.(8); } },
    bump: e => {
      const y = foot() - 60, near = mine(e.p) || mine(e.q); feel[e.q].lv += 9; fx.burst(e.x, y, near ? 26 : 12, { v: 300, im: WARM }); fx.ring(e.x, y, 60); fx.shake = Math.max(fx.shake, near ? 13 : 4); play(near ? 'boom' : 'pop');
      if (mine(e.p)) { fx.say(e.x, y - 90, e.n ? `撞出 ${e.n} 個！` : '撞到了！', { size: 30, big: 1 }); navigator.vibrate?.(30); } else if (mine(e.q)) { fx.say(P(me).x, y - 90, e.n ? `掉了 ${e.n} 個！快撿` : '被撞了！', { size: 28, big: 1, fill: '#ffc3b6' }); navigator.vibrate?.([50, 30, 50]); }
    },
    clash: e => { fx.burst(e.x, foot() - 60, 22, { v: 280 }); fx.say(e.x, foot() - 150, '對撞！', { size: 26 }); fx.shake = 8; play('boom'); },
    bounce: e => { fx.burst(e.x, foot() - 70, 20, { v: 260 }); if (mine(e.p)) fx.say(P(me).x, foot() - 150, '財神撞不得', { size: 24, fill: '#ffc3b6' }); play('gold'); },
    catch: e => { if (mine(e.p)) { fx.burst(e.x, sy(e.y), e.g ? 12 : 4, { v: 130 }); play(e.g ? 'gold' : 'red', P(me).stack.length); } },
    bank: e => { flies.push({ x: P(e.p).x, y: sy(topOf(P(e.p))), q: 0, g: e.g }); if (mine(e.p)) { play('coin'); fx.say(CHEST + (e.n % 3 - 1) * 34, foot() - 6 - e.n % 4 * 15, `+${e.v}`, { size: e.v > 20 ? 25 : 19, life: .6 }); if (e.n === 9) fx.say(W / 2, H * .5, '連存加倍！', { size: 34, big: 1 }); } },
    paper: e => { feel[e.p].pop = 1; if (mine(e.p)) { fx.say(P(me).x, head(me), '又改稿？！', { size: 25, fill: '#ffc3b6' }); play('paper'); navigator.vibrate?.(30); } },
    hat: () => { fx.say(W / 2, H * .36, '財神帽掉下來了！', { size: 27, big: 1 }); play('charm'); },
    god: e => { fx.flash = mine(e.p) ? .35 : .12; fx.say(W / 2, H * .5, mine(e.p) ? '財神附身！撞飛他們' : `${nick(e.p)} 財神附身`, { size: 31, big: 1, life: 1.2 }); play('fever'); },
    last: () => { fx.say(W / 2, H * .5, '最後 15 秒 分數 ×2', { size: 34, big: 1, life: 1.5 }); fx.shake = 8; play('boss'); hooks.hurry?.(); }, tick: e => play('tick', e.n),
    over: () => { done = true; g.over = true; g.items = []; play('over'); play('cracker'); fx.say(W / 2, H * .5, '時間到！', { size: 50, big: 1, life: 2 }); },
  };
  const fire = e => { if (e.k === 'banked') return; ON[e.k]?.(e); };

  /* 連線 */
  function leave() { const l = link; link = null; if (l) { l.on = l.lost = null; l.close(); } }
  function takeover(why) { if (host || done) return; host = true; g = promote(g, me); quiet = 0; if (why) fx.say(W / 2, H * .5, why, { size: 25, big: 1, life: 1.6 }); }
  const gone = id => { const i = of(id); if (i < 0 || done) return; if (id === 0 && !host) { leave(); hooks.offline?.(); takeover('房主離開，電腦接手'); return; } if (host && g.players[i]) { g.players[i].bot = true; g.players[i].remote = false; fx.say(W / 2, H * .5, `${nick(i)} 離開，電腦接手`, { size: 24, big: 1, life: 1.6 }); } };
  function onMsg(m) {
    if (m.t === 'gone') return gone(m.i);
    if (host) { const i = of(m.i), p = g.players[i]; if (!p || !p.remote) return; if (m.t === 'u' && Number.isFinite(m.x) && Number.isFinite(m.v)) { if (p.stun <= 0) { p.rx = Math.max(24, Math.min(W - 24, m.x)); p.v = Math.max(-900, Math.min(900, m.v)); if (Math.abs(p.v) > 30) p.dir = Math.sign(p.v); } } else if (m.t === 'd' && count <= 0) g.dash(i, m.d < 0 ? -1 : 1); return; }
    if (m.t === 's' && m.i === 0 && Array.isArray(m.P) && Array.isArray(m.I) && !done) { quiet = 0; if (count > 0) count = 0; g.apply(m); for (const e of m.E || []) if (!(e.k === 'dash' && e.p === me)) fire(e); }
  }
  if (link) { link.on = onMsg; link.lost = () => { const h = host; link = null; if (!done) { if (h) g.players.forEach((p, i) => { if (i !== me && p.remote) { p.remote = false; p.bot = true; } }); else takeover(); fx.say(W / 2, H * .5, '連線中斷，電腦接手', { size: 25, big: 1, life: 1.6 }); } hooks.offline?.(); }; }
  function sync(dt) {
    if (!link || done && !host) return; tick += dt; const end = out.some(e => e.k === 'over'); if (tick < SEND && !end) return; tick = end ? 0 : tick % SEND;
    if (host) { if (!done || end) link.send({ t: 's', ...pack(g), E: out.splice(0, 14) }); } else { const p = P(me); link.send({ t: 'u', x: Math.round(p.x), v: Math.round(p.v) }); }
  }

  function update(dt) {
    clock += dt; fx.update(dt);
    if (count > 0) { const b = Math.ceil(count); count -= dt; const n = Math.ceil(count); if (n !== b || b === 4) { if (n > 0) { play('count'); fx.say(W / 2, H * .5, String(n), { size: 104, big: 1, life: .8 }); } else { play('go'); fx.say(W / 2, H * .5, '開搶！', { size: 68, big: 1, life: 1 }); } } }
    else if (!done) { g.update(dt); if (!host && (quiet += dt) > 4) { leave(); hooks.offline?.(); takeover('房主斷線，電腦接手'); } }
    const ev = g.ev.splice(0); if (host && link) out.push(...ev.map(e => ({ ...e, ...(e.x !== undefined ? { x: Math.round(e.x) } : {}) }))); for (const e of ev) fire(e); sync(dt);
    g.players.forEach((p, i) => { const f = feel[i]; f.bob += dt * (3 + Math.abs(p.v) * .035); f.turn += (p.v / 420 - f.turn) * Math.min(1, dt * 12); f.lv += (-p.v * .0011 - f.lean) * 90 * dt - f.lv * 7 * dt; f.lean += f.lv * dt; f.lean = Math.max(-.5, Math.min(.5, f.lean)); f.pop = Math.max(0, f.pop - dt / 2); if (p.dash > 0 && ghosts.length < 40) ghosts.push({ i, x: p.x, a: .5, d: p.dashDir }); });
    ghosts = ghosts.filter(o => (o.a -= dt * 3) > 0); flies = flies.filter(o => (o.q += dt * 3.4) < 1);
    if ((board -= dt) <= 0) { board = .12; hooks.board?.(g); } hooks.frame?.(g);
    if ((nextFw -= dt) <= 0) { nextFw = done ? .2 : rnd(2.5, 4.5); fx.boom(rnd(30, W - 30), rnd(H * .05, H * .2)); }
    if (done && (sent += dt) > 1.7 && sent < 99) { sent = 99; hooks.over?.(g); }
  }

  const star = (x, y, r) => { c.save(); c.translate(x, y); c.fillStyle = '#ffd75e'; c.strokeStyle = '#8a3b06'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); c.restore(); };
  function body(i, x, y, a = 1) {
    const f = feel[i], im = atlases[i], CH = 100 * (P(i).god > 0 ? 1.14 : 1); if (!im) return; const fr = f.turn > .62 ? 2 : f.turn > .2 ? 1 : f.turn < -.62 ? 10 : f.turn < -.2 ? 11 : 0, s = im.height;
    c.globalAlpha *= a; c.drawImage(im, fr * s, 0, s, s, x - CH / 2, y - CH * .965, CH, CH); c.globalAlpha = 1;
  }
  function person(i) {
    const p = P(i), f = feel[i], y = foot() + deep[i], hop = p.stun > 0 || p.dash > 0 ? 0 : Math.abs(Math.sin(f.bob)) * Math.min(7, 1.1 + Math.abs(p.v) * .016), up = p.god > 0 ? 12 : 0;
    c.fillStyle = 'rgba(20,2,8,.42)'; c.beginPath(); c.ellipse(p.x, y + 2, 28, 6.5, 0, 0, TAU); c.fill();
    if (mine(i)) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(p.x, y + 2, 33, 9, 0, 0, TAU); c.stroke(); }
    if (p.god > 0) fx.lit(GOLD, p.x, y - 60, 230, .75 + Math.sin(clock * 9) * .15);
    c.save(); c.translate(p.x, y - hop); c.rotate(p.stun > 0 ? Math.sin(clock * 32) * .1 : p.dash > 0 ? p.dashDir * .2 : Math.max(-.12, Math.min(.12, p.v * .00025)));
    const blink = p.safe > 0 && p.stun <= 0 && Math.sin(clock * 36) > 0; body(i, 0, 0, blink ? .5 : 1);
    // 紅包塔：越高越晃
    const n = p.stack.length, top = -topOf(p) + n * 8 - 8 - up; for (let j = 0; j < n; j++) { const au = p.stack[j] === 'gold', im = ART[au ? 's6' : 's' + (j * 7 % 3 + 1)], w = 46, h = w * im.height / im.width, b = f.lean * (j + 1) * (j + 5) * .12; c.save(); c.translate(b * 4 + (j % 2 ? 1.5 : -1.5), top - j * 8); c.rotate(f.lean * .5); c.drawImage(im, -w / 2, -h / 2, w, h); if (au) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55; c.drawImage(GOLD, -w * .7, -h, w * 1.4, h * 2); } c.restore(); }
    if (p.god > 0) fx.img(ART.hat, 0, top - n * 8 - 6, 66, f.lean * .5, p.god < 1.2 && Math.sin(clock * 24) > 0 ? .4 : 1);
    if (p.slow > .35) fx.img(ART.paper, Math.sin(clock * 9) * 2, -58, 46, Math.sin(clock * 11) * .12);
    if (p.stun > 0) for (let q = 0; q < 3; q++) { const a = clock * 6 + q * TAU / 3; star(Math.cos(a) * 25, -92 + Math.sin(a) * 6, 6); }
    c.restore();
    if (p.dash > 0) { fx.lit(WARM, p.x + p.dashDir * 26, y - 50, 120, .9); fx.img(ART.ram, p.x + p.dashDir * 28, y - 48, 50, p.dashDir * .12); }
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'medium'; const S = fx.shake, sx = S ? rnd(-S, S) * .5 : 0, s2 = S ? rnd(-S, S) * .5 : 0;
    c.drawImage(BG, -8 + sx * .5, H - BG.height / k + s2 * .5, BG.width / k, BG.height / k); fx.drawWorks(); c.save(); c.translate(sx, s2);
    for (const o of g.items) if (!o.loose) stamp(o.k === 'red' ? 'red' + o.d : o.k, o.x, sy(o.y), Math.sin(o.age * 2.6 + o.d) * .16);
    for (const o of ghosts) { c.save(); c.translate(o.x, foot() + deep[o.i]); c.rotate(o.d * .2); body(o.i, 0, 0, o.a * .5); c.restore(); }
    g.players.map((p, i) => i).sort((a, b) => deep[a] - deep[b]).forEach(person);
    c.font = '900 12px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#3a070a'; c.fillStyle = '#fff'; seats.forEach((s, i) => { if (s.bot || mine(i)) return; const y = foot() + deep[i] - 118 - P(i).stack.length * 8; c.strokeText(s.name, P(i).x, y); c.fillText(s.name, P(i).x, y); });
    for (const o of g.items) if (o.loose) { if (o.age > 3.6 && Math.sin(o.age * 26) > 0) c.globalAlpha = .35; stamp(o.k === 'red' ? 'red' + o.d : o.k, o.x, sy(o.y) - 6, o.y > 0 ? o.age * 9 : (o.id % 5 - 2) * .3); c.globalAlpha = 1; }
    // 聚寶盆在人的前面，站到盆前自動存
    const by = foot() + 68, hot = P(me).stack.length > 0; fx.lit(GOLD, CHEST, by - 14, 170, hot ? .65 + Math.sin(clock * 5) * .2 : .4); fx.img(ART.bowl, CHEST, by, 104);
    if (hot && Math.abs(P(me).x - CHEST) > 60 && P(me).stack.length >= 6 && count <= 0) { const d = Math.sign(CHEST - P(me).x), x = P(me).x + d * (50 + Math.sin(clock * 8) * 5), y = foot() - 34; c.fillStyle = '#ffe08a'; c.strokeStyle = '#5a0d12'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + d * 13, y); c.lineTo(x - d * 5, y - 12); c.lineTo(x - d * 5, y + 12); c.closePath(); c.stroke(); c.fill(); }
    for (const o of flies) { const q = o.q, x = o.x + (CHEST - o.x) * q, y = o.y + (by - 24 - o.y) * q - Math.sin(q * Math.PI) * 46; fx.img(o.g ? ART.gold : ART.red1, x, y, 26, q * 7); }
    fx.drawParts(); fx.drawTexts(); c.restore();
    if (g.t < LAST && !done && count <= 0) { c.globalAlpha = .26 + Math.sin(clock * 7) * .1; c.drawImage(EDGE, 0, 0, W, H); c.globalAlpha = 1; }
    if (P(me).god > 0) { const w = 150, x = W / 2 - w / 2, y = H * .27; c.fillStyle = '#2b0a12cc'; c.fillRect(x, y, w, 7); c.fillStyle = '#ffd75e'; c.fillRect(x + 1, y + 1, (w - 2) * P(me).god / GOD, 5); }
    if (fx.flash > 0) { c.globalAlpha = Math.min(.65, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  // 房主切到背景時 requestAnimationFrame 會停，畫面卡頓時也要用固定小步追上，連線才不會變慢動作
  function frame(t) { raf = requestAnimationFrame(frame); let dt = Math.min(link ? .5 : .05, (t - last) / 1000 || 0); last = t; if (paused) return; while (dt > 0) { update(Math.min(.034, dt)); dt -= .034; } draw(); }

  // 操作：手指放哪都能拖，輕點一下（或另一根手指點、按羊頭鈕）往旁邊的人衝撞。電腦 A／D、左右鍵移動，空白鍵／W／↑ 衝撞
  const move = x => { P(me).tx = Math.max(24, Math.min(W - 24, x)); };
  const ram = () => { if (paused || count > 0 || done) return; const d = g.aim(me); if (g.dash(me, d) && !host) { link?.send({ t: 'd', d }); play('whoosh'); navigator.vibrate?.(8); } };
  let pid = null, lx = 0, t0 = 0, far = 0; const px = e => { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
  const down = e => { if (pid !== null) { ram(); return; } pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (x) {} lx = px(e); t0 = e.timeStamp; far = 0; };
  const drag = e => { if (e.pointerId !== pid) return; const x = px(e); far += Math.abs(x - lx); if (far > 6) move(P(me).tx + (x - lx) * 1.5); lx = x; };
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointerup' && far < 9 && e.timeStamp - t0 < 260) ram(); else move(P(me).x + P(me).v * .06); };
  const LR = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, keys = new Set(), stopRun = () => { keys.clear(); move(P(me).x + P(me).v * .05); };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const on = e.type === 'keydown', n = LR[e.code]; if (n) { e.preventDefault(); if (on) keys.add(n); else if (keys.delete(n) && !keys.size) stopRun(); } else if (on && !paused && ['Space', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); if (!e.repeat) ram(); } };
  const kt = setInterval(() => { if (keys.size && !paused) move(P(me).x + (keys.has('r') - keys.has('l')) * 90); }, 16), L = [['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up]], K = [['keydown', key], ['keyup', key], ['blur', stopRun], ['resize', size]];
  L.forEach(([n, f]) => canvas.addEventListener(n, f)); K.forEach(([n, f]) => addEventListener(n, f)); if (opt.fast) count = 0;
  raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { get g() { return g; }, ult: ram, get online() { return Boolean(link); }, get host() { return host; },
    /** 切到背景：離開連線，自己這邊換成和電腦打完，別人那邊由電腦接手 */
    detach() { if (!link || done) return; const h = host; leave(); if (h) g.players.forEach((p, i) => { if (i !== me && p.remote) { p.remote = false; p.bot = true; } }); else takeover(); hooks.offline?.(); },
    pause: v => { paused = v; last = performance.now(); if (v) keys.clear(); }, get paused() { return paused; },
    stop() { cancelAnimationFrame(raf); clearInterval(kt); L.forEach(([n, f]) => canvas.removeEventListener(n, f)); K.forEach(([n, f]) => removeEventListener(n, f)); if (link) link.on = link.lost = null; } };
}
