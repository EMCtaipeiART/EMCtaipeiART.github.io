// 年夜飯搶菜的畫面與同步：辦桌棚裡的圓桌轉盤，四個人搶長輩點的菜。規則在 dish-logic.js，連線在 room.js。
// 連線時房主算整張桌子，每秒 15 包；客人夾菜時把「自己看到的那盤」送過去由房主裁定。
import { createDish, createMirror, gap, KINDS, LAST, look, NAMES, NEAR, pack, promote, seatAt, SLOTS, TAU, wrap } from './dish-logic.js?v=16';
import { image } from './who.js?v=16';
import { play } from './sound.js?v=16';
import { makeFx, GOLD, WARM, rnd } from './fx.js?v=16';
const ART = {}, FILES = ['square', 'table', 'disc', 'sticks', ...KINDS], W = 390, SEND = 1 / 15;
const NAG = ['那盤沒人點！', '那是留給你阿公的！', '眼睛長哪裡？', '沒規矩！', '先問過長輩沒？', '夾錯了啦！'], NICE = ['乖！', '好孝順！', '就是這盤！', '有你真好！', '紅包加碼！'];
let loading = null;
export const loadDish = () => (loading ||= Promise.all(FILES.map(async f => { ART[f] = await image(`./art/dish/${f}.webp?v=1`); })).catch(e => { loading = null; throw e; }));
// table.webp 裡桌面橢圓的位置（佔圖寬／圖高的比例），換圖要重量
const TOP = { x: .5018, y: .3205, rx: .4157, ry: .3205 };

export function startDish(canvas, atlases, seats, me, link, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W); let H = 780, k = 1, raf = 0, last = 0, clock = 0, paused = false, count = 3.2, done = false, sent = 0;
  let tick = 0, quiet = 0, nextFw = 1, out = [], flies = [], host = !link || link.host, board = 0, joy = seats.map(() => 0); const of = id => seats.findIndex(s => s.id === id), nick = i => seats[i].name.replace('電腦', '');
  let g = host ? createDish({ seats: seats.map((s, i) => ({ name: s.name, bot: s.bot, remote: !s.bot && i !== me })) }) : createMirror(seats, me); const reach = seats.map(() => ({ q: 0, s: -1, x: 0, y: 0 }));
  let BG, TB, DISC, SP = {}, cy = 480, rx = 182, ry = 118;
  const layer = (w, h, f) => { const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k); const q = v.getContext('2d'); q.scale(k, k); q.imageSmoothingQuality = 'high'; f(q); return v; };
  const DR = () => rx * .9, RR = () => rx * .7, flat = () => ry / rx;            // 轉盤半徑、菜的半徑、透視壓扁
  const spot = (th, r = RR()) => ({ x: W / 2 + Math.sin(th) * r, y: cy + Math.cos(th) * r * flat(), z: .76 + .24 * (Math.cos(th) + 1) / 2 });
  function bake() {
    cy = H * .6; const tw = rx / TOP.rx, th = tw * ART.table.height / ART.table.width; ry = th * TOP.ry;
    const bh = Math.max(H * 1.02, (W + 16) * 1.5), wd = bh / 1.5, mw = W + 16; BG = layer(mw, bh, q => { q.drawImage(ART.square, (mw - wd) / 2, 0, wd, bh); });
    TB = { w: tw, h: th, v: layer(tw, th, q => q.drawImage(ART.table, 0, 0, tw, th)) };
    DISC = layer(rx * 1.8, rx * 1.8, q => q.drawImage(ART.disc, 0, 0, rx * 1.8, rx * 1.8));
    for (const n of KINDS) { const im = ART[n], w = n === 'crab' ? 100 : 78, h = w * im.height / im.width, z = Math.max(w, h) * 1.35; SP[n] = { z, w, h, v: layer(z, z, q => { q.fillStyle = 'rgba(20,4,4,.35)'; q.beginPath(); q.ellipse(z / 2, z / 2 + h * .3, w * .46, h * .22, 0, 0, TAU); q.fill(); if (n === 'gold' || n === 'crab') { q.globalAlpha = .8; q.drawImage(GOLD, 0, 0, z, z); q.globalAlpha = 1; } q.drawImage(im, (z - w) / 2, (z - h) / 2, w, h); }) }; }
  }
  const stamp = (n, x, y, z = 1, r = 0, a = 1) => { const o = SP[n], s = o.z * z; c.save(); c.globalAlpha *= a; c.translate(x, y); if (r) c.rotate(r); c.drawImage(o.v, -s / 2, -s / 2, s, s); c.restore(); };
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; bake(); }
  size();

  const P = i => g.players[i], mine = i => i === me, cardAt = e => ({ x: 8 + (e + .5) * (W - 16) / 4, y: 172 }), handAt = i => spot(wrap(seatAt(i) - seatAt(me)));
  const poke = (i, s) => { const r = reach[i], at = s >= 0 ? spot(gap(g, s, me)) : handAt(i); Object.assign(r, { q: 1, x: at.x, y: at.y }); return at; }, from = (i, s) => mine(i) && reach[i].q > .2 ? reach[i] : poke(i, s);
  const ON = {
    miss: e => { if (!mine(e.p)) poke(e.p, -1); else { fx.say(W / 2, handAt(me).y - 44, '夾空了', { size: 22, fill: '#ffe3c0', life: .6 }); play('paper'); } },
    serve: e => {
      const a = from(e.p, e.s), b = cardAt(e.e); flies.push({ k: KINDS[e.d], x: a.x, y: a.y, tx: b.x, ty: b.y, q: 0, ok: 1 }); hooks.cards?.yes(e.e); joy[e.p] = 1; fx.burst(a.x, a.y, mine(e.p) ? 16 : 6, { v: 200 });
      if (mine(e.p)) { fx.say(a.x, a.y - 40, `+${e.v}`, { size: e.x ? 34 : 27 }); if (e.x) fx.say(a.x, a.y - 78, '夾得準！', { size: 19, life: .7 }); if (e.n % 5 === 0) { fx.say(W / 2, cy - ry - 26, `連續 ${e.n} 道！`, { size: 30, big: 1 }); play('charm'); } else fx.say(b.x, b.y + 84, NICE[e.v % NICE.length], { size: 17, life: .8 }); play('gold'); navigator.vibrate?.(12); }
      else { fx.say(Math.max(70, Math.min(W - 70, a.x)), a.y - 34, `${nick(e.p)} +${e.v}`, { size: 16, fill: '#fff', life: .7 }); play('toss'); }
    },
    scold: e => { const a = from(e.p, e.s); flies.push({ k: KINDS[e.d], x: a.x, y: a.y, tx: a.x + rnd(-60, 60), ty: a.y - 110, q: 0 }); hooks.cards?.mad(e.e); if (mine(e.p)) { const b = cardAt(e.e); fx.say(Math.max(112, Math.min(W - 112, b.x)), b.y + 88, NAG[(e.s + e.d) % NAG.length], { size: 24, life: 1.4, fill: '#ffb09a' }); fx.say(a.x, a.y - 44, e.v ? `-${e.v}` : '夾錯了', { size: 27, fill: '#ffb09a' }); fx.shake = 12; play('overtime'); navigator.vibrate?.([60, 40, 60]); } },
    crab: e => { const a = from(e.p, e.s); fx.burst(a.x, a.y, e.hp > 0 ? 14 : 40, { v: 280, im: WARM }); fx.say(a.x, a.y - 48, `+${e.v}`, { size: e.hp > 0 ? 24 : 38, fill: mine(e.p) ? '#ffc94f' : '#fff' }); if (e.hp > 0) { if (mine(e.p)) fx.say(W / 2, cy - ry - 26, `再夾 ${e.hp} 下！`, { size: 27, big: 1, life: .8 }); play('pop'); } else { joy[e.p] = 1; flies.push({ k: 'crab', x: a.x, y: a.y, tx: mine(e.p) ? W / 2 : handAt(e.p).x, ty: mine(e.p) ? H - 70 : cy - ry - 40, q: 0, ok: 1 }); fx.say(W / 2, cy - ry - 26, mine(e.p) ? '帝王蟹到手！' : `${nick(e.p)} 夾走帝王蟹`, { size: 29, big: 1, life: 1.2 }); play(mine(e.p) ? 'fever' : 'boom'); fx.shake = 9; } },
    gold: e => { const a = from(e.p, e.s); joy[e.p] = 1; fx.burst(a.x, a.y, 30, { v: 260 }); fx.say(a.x, a.y - 44, `+${e.v}`, { size: 33, fill: mine(e.p) ? '#ffc94f' : '#fff' }); play(mine(e.p) ? 'boss' : 'coin'); },
    spin: e => { fx.shake = Math.max(fx.shake, 5); fx.say(W / 2, cy - ry - 26, mine(e.p) ? '轉桌！' : `${nick(e.p)} 轉桌`, { size: mine(e.p) ? 32 : 24, big: 1, life: .7 }); play('whoosh'); if (mine(e.p)) navigator.vibrate?.(15); },
    turn: () => { fx.say(W / 2, cy, '換邊轉', { size: 25, big: 1, life: .8 }); play('ready'); }, big: () => { fx.say(W / 2, cy - ry - 26, '帝王蟹上桌！要夾 3 下', { size: 27, big: 1, life: 1.2 }); play('boss'); },
    late: e => { hooks.cards?.mad(e.e); play('paper'); }, last: () => { fx.say(W / 2, cy - ry - 26, '最後 15 秒 分數 ×2', { size: 32, big: 1, life: 1.5 }); fx.shake = 8; play('boss'); hooks.hurry?.(); }, tick: e => play('tick', e.n),
    over: () => { done = true; g.over = true; play('over'); play('cracker'); fx.say(W / 2, cy, '吃飽了！', { size: 54, big: 1, life: 2 }); },
  };
  const fire = e => ON[e.k]?.(e), say = t => fx.say(W / 2, cy - ry - 26, t, { size: 24, big: 1, life: 1.6 });

  /* 連線 */
  function leave() { const l = link; link = null; if (l) { l.on = l.lost = null; l.close(); } }
  function takeover(why) { if (host || done) return; host = true; g = promote(g, me); quiet = 0; if (why) say(why); }
  const robots = () => g.players.forEach((p, i) => { if (i !== me && p.remote) { p.remote = false; p.bot = true; } });
  function onMsg(m) {
    if (m.t === 'gone') { const i = of(m.i); if (i < 0 || done) return; if (m.i === 0 && !host) { leave(); hooks.offline?.(); takeover('房主離開，電腦接手'); } else if (host) { P(i).remote = false; P(i).bot = true; say(`${nick(i)} 離開，電腦接手`); } return; }
    if (host) { const i = of(m.i); if (i < 0 || !P(i).remote || count > 0) return; if (m.t === 'd' && Number.isInteger(m.s) && m.s < SLOTS && Number.isFinite(m.q)) g.grab(i, { s: m.s, id: m.id, q: m.q }); else if (m.t === 'w') g.spin(i, m.d < 0 ? -1 : 1); return; }
    if (m.t === 's' && m.i === 0 && Array.isArray(m.S) && Array.isArray(m.P) && !done) { quiet = 0; if (count > 0) count = 0; for (const e of m.E || []) if (!(e.p === me && (e.k === 'miss' || e.k === 'spin'))) fire(e); if (!done) g.apply(m); else m.P.forEach((q, i) => { P(i).score = q[0]; P(i).served = q[3]; }); }
  }
  if (link) { link.on = onMsg; link.lost = () => { const h = host; link = null; if (!done) { if (h) robots(); else takeover(); say('連線中斷，電腦接手'); } hooks.offline?.(); }; }
  function sync(dt) { if (!link || !host) return; const end = out.some(e => e.k === 'over'); tick += dt; if (tick < SEND && !end || done && !end) return; tick = end ? 0 : tick % SEND; link.send({ t: 's', ...pack(g), E: out.splice(0, 14) }); }

  function update(dt) {
    clock += dt; fx.update(dt);
    if (count > 0) { const b = Math.ceil(count); count -= dt; const n = Math.ceil(count); if (n !== b || b === 4) { if (n > 0) { play('count'); fx.say(W / 2, cy, String(n), { size: 104, big: 1, life: .8 }); } else { play('go'); fx.say(W / 2, cy, '開動！', { size: 68, big: 1, life: 1 }); } } }
    else if (!done) { g.update(dt); if (!host && (quiet += dt) > 4) { leave(); hooks.offline?.(); takeover('房主斷線，電腦接手'); } }
    const ev = g.ev.splice(0); if (host && link) out.push(...ev); for (const e of ev) fire(e); sync(dt);
    for (const r of reach) r.q = Math.max(0, r.q - dt * 4.2); joy = joy.map(v => Math.max(0, v - dt * 2)); flies = flies.filter(o => (o.q += dt * (o.ok ? 2.4 : 2)) < 1);
    if ((board -= dt) <= 0) { board = .1; hooks.board?.(g); if (!done) hooks.cards?.set(g.orders); } hooks.frame?.(g);
    if ((nextFw -= dt) <= 0) { nextFw = done ? .2 : rnd(3, 5); fx.boom(rnd(30, W - 30), rnd(H * .06, H * .22)); }
    if (done && (sent += dt) > 1.7 && sent < 99) { sent = 99; hooks.over?.(g); }
  }

  const star = (x, y, r) => { c.save(); c.translate(x, y); c.fillStyle = '#ffd75e'; c.strokeStyle = '#8a3b06'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); c.restore(); };
  // 人：對面看正面、左右各轉過來朝向桌子、自己在最下面背對鏡頭
  function person(i) {
    const p = P(i), rel = Math.round(wrap(seatAt(i) - seatAt(me)) / (Math.PI / 2)), im = atlases[i], own = rel === 0, side = rel === 1 ? 1 : rel === -1 ? -1 : 0, CH = own ? 150 : 104, hop = Math.abs(Math.sin(joy[i] * Math.PI)) * 12 + (own ? 0 : Math.abs(Math.sin(clock * 2 + i)) * 1.5);
    const x = own ? W / 2 : side ? W / 2 + side * 152 : W / 2, y = own ? H + 46 : side ? cy - ry * .34 : cy - ry + 34; c.save(); c.translate(x, y - hop); if (p.stun > 0) c.rotate(Math.sin(clock * 30) * .06);
    if (im) { const s = im.height, fr = own ? 6 : side > 0 ? 10 : side < 0 ? 2 : 0; c.drawImage(im, fr * s, 0, s, s, -CH / 2, -CH * .965, CH, CH); } c.restore();
    if (p.stun > 0) for (let q = 0; q < 3; q++) { const a = clock * 6 + q * TAU / 3; star(x + Math.cos(a) * CH * .26, y - CH * .93 + Math.sin(a) * 6, own ? 8 : 6); }
    if (!own) { c.font = '900 12px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#3a070a'; c.fillStyle = seats[i].bot ? '#f3d9a8' : '#fff'; const nx = Math.max(30, Math.min(W - 30, x)); c.strokeText(nick(i), nx, y - CH - 4); c.fillText(nick(i), nx, y - CH - 4); }
  }
  function sticks(i) {                                             // 筷子從自己的座位伸向那盤菜
    const r = reach[i], own = mine(i), h = handAt(i), rel = wrap(seatAt(i) - seatAt(me)), base = { x: W / 2 + Math.sin(rel) * rx * 1.12, y: own ? H - 62 : cy + Math.cos(rel) * ry * 1.1 }; if (!own && r.q <= 0) return;
    const q = Math.sin(Math.min(1, r.q) * Math.PI / 2), rest = own ? { x: W / 2 + 46, y: h.y + 96 } : base, tx = rest.x + ((r.x || h.x) - rest.x) * q, ty = rest.y + ((r.y || h.y) - rest.y) * q, a = own ? .3 * (1 - q) : Math.atan2(tx - base.x, base.y - ty) || 0, L = own ? 150 : 84, w = L * ART.sticks.width / ART.sticks.height;
    c.save(); c.translate(tx, ty); c.rotate(own ? a : Math.atan2(h.x - base.x, base.y - h.y)); c.drawImage(ART.sticks, -w / 2, -6, w, L); c.restore();
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'medium'; const S = fx.shake, sx = S ? rnd(-S, S) * .5 : 0, s2 = S ? rnd(-S, S) * .5 : 0;
    c.drawImage(BG, -8 + sx * .5, H - BG.height / k + s2 * .5, BG.width / k, BG.height / k); fx.drawWorks(); c.save(); c.translate(sx, s2);
    const list = g.players.map((p, i) => i); list.filter(i => !mine(i)).forEach(person);
    c.drawImage(TB.v, W / 2 - TB.w * TOP.x, cy - TB.h * TOP.y, TB.w, TB.h);
    c.save(); c.translate(W / 2, cy); c.fillStyle = 'rgba(40,0,6,.4)'; c.beginPath(); c.ellipse(0, 7, DR() * 1.01, DR() * flat() * 1.01, 0, 0, TAU); c.fill(); c.scale(1, flat()); c.rotate(-(g.phi - seatAt(me))); c.drawImage(DISC, -DR(), -DR(), DR() * 2, DR() * 2); c.restore();
    // 面前的夾菜區
    const h = handAt(me), hot = P(me).cd <= 0 && P(me).stun <= 0, near = g.slots.some((o, s) => o && Math.abs(gap(g, s, me)) < NEAR); c.save(); c.globalAlpha = hot ? .95 : .35; c.strokeStyle = near ? '#fff0b0' : '#ffd05e'; c.lineWidth = near ? 4 : 2.5; c.setLineDash([9, 7]); c.lineDashOffset = -clock * 22; c.beginPath(); c.ellipse(h.x, h.y + 8, 46, 30, 0, 0, TAU); c.stroke(); c.restore();
    g.slots.map((o, s) => ({ o, th: gap(g, s, me) })).filter(q => q.o).sort((a, b) => Math.cos(a.th) - Math.cos(b.th)).forEach(({ o, th }) => { const p = spot(th), pop = o.age < .25 && o.hp === (o.k === 'crab' ? 3 : 1) ? .4 + o.age * 2.4 : 1, front = Math.abs(th) < NEAR ? 1.12 : 1; stamp(o.k, p.x, p.y - 6, p.z * pop * front, o.k === 'crab' && o.age < .3 ? Math.sin(o.age * 60) * .1 : 0); if (o.k === 'crab') for (let q = 0; q < 3; q++) { c.fillStyle = q < o.hp ? '#ff5a3c' : '#4a1a10'; c.strokeStyle = '#fff3cf'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x + (q - 1) * 13, p.y - 42 * p.z, 4.5, 0, TAU); c.fill(); c.stroke(); } });
    list.filter(i => !mine(i)).forEach(sticks); person(me); sticks(me);
    for (const o of flies) { const q = o.q, e = q * q * (3 - 2 * q); stamp(o.k, o.x + (o.tx - o.x) * e, o.y + (o.ty - o.y) * e - Math.sin(q * Math.PI) * 50, 1.05 - q * .5, o.ok ? 0 : q * 5, o.ok ? 1 : 1 - q); }
    if (P(me).combo >= 3 && !done) fx.label(`連續 ${P(me).combo} 道・×${(1 + Math.min(10, P(me).combo) * .1).toFixed(1)}`, 82, H - 30, 19, '#ffc94f');
    fx.drawParts(); fx.drawTexts(); c.restore();
    if (g.t < LAST && !done && count <= 0) { c.save(); c.globalAlpha = .5 + Math.sin(clock * 7) * .25; c.strokeStyle = '#ffb52e'; c.lineWidth = 7; c.strokeRect(3, 3, W - 6, H - 6); c.restore(); }
    if (fx.flash > 0) { c.globalAlpha = Math.min(.65, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function frame(t) { raf = requestAnimationFrame(frame); let dt = Math.min(link ? .5 : .05, (t - last) / 1000 || 0); last = t; if (paused) return; while (dt > 0) { update(Math.min(.034, dt)); dt -= .034; } draw(); }

  // 操作：點一下＝夾「按下那一刻」面前的菜；左右滑＝轉桌。電腦空白鍵／W／↑ 夾，A／D、左右鍵轉桌
  const live = () => !paused && count <= 0 && !done;
  function grab(see) { if (!live()) return; if (!g.grab(me, see)) return; poke(me, see.s); if (!host) { link?.send({ t: 'd', ...see }); if (see.s < 0) ON.miss({ p: me }); } }
  function spin(d) { if (!live()) return; if (g.spin(me, d) && !host) { link?.send({ t: 'w', d }); ON.spin({ p: me, d }); } }
  let pid = null, x0 = 0, y0 = 0, see = null, timer = 0; const px = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const commit = () => { clearTimeout(timer); if (see) { const s = see; see = null; grab(s); } };
  const down = e => { if (pid !== null || !live()) return; pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (x) {} [x0, y0] = px(e); see = look(g, me); timer = setTimeout(commit, 95); };
  const drag = e => { if (e.pointerId !== pid) return; const [x] = px(e), d = x - x0; if (see && Math.abs(d) > 9) { see = null; clearTimeout(timer); } if (!see && Math.abs(d) > 42) { spin(Math.sign(d)); x0 = x; } };
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointerup') commit(); else { see = null; clearTimeout(timer); } };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || !live()) return; const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (d) { e.preventDefault(); if (!e.repeat) spin(d); } else if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); if (!e.repeat) grab(look(g, me)); } };
  const L = [['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up]], K = [['keydown', key], ['resize', size]]; L.forEach(([n, f]) => canvas.addEventListener(n, f)); K.forEach(([n, f]) => addEventListener(n, f)); if (opt.fast) count = 0;
  raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { get g() { return g; }, ult: () => spin(g.w > 0 ? -1 : 1), grab: () => grab(look(g, me)), get online() { return Boolean(link); }, get host() { return host; },
    detach() { if (!link || done) return; const h = host; leave(); if (h) robots(); else takeover(); hooks.offline?.(); },
    pause: v => { paused = v; last = performance.now(); }, get paused() { return paused; },
    stop() { cancelAnimationFrame(raf); clearTimeout(timer); L.forEach(([n, f]) => canvas.removeEventListener(n, f)); K.forEach(([n, f]) => removeEventListener(n, f)); if (link) link.on = link.lost = null; } };
}
