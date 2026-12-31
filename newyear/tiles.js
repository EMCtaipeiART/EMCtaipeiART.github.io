// 麻將消消樂的畫面：麻將桌、疊起來的牌、七格牌架、碰牌特效。規則在 tile-logic.js。
// 牌面在開場時合成好（空白牌＋字或筒條），每張牌只是貼一張圖；被壓住的用調暗的版本，掀開時淡入變亮。
import { createTiles, KINDS, RACK } from './tile-logic.js?v=20';
import { image } from './who.js?v=20';
import { play } from './sound.js?v=20';
import { makeFx, GOLD, rnd } from './fx.js?v=20';
const ART = {}, FILES = ['room', 'tile', 'rack', 'dot1', 'dotb', 'dotr', 'bamg', 'bamr', 'bird', 'sheep', 'ingot', 'zhong', 'fa', 'dong', 'xi', 'w1', 'w5', 'w9', 'bai', 'ama', 'amad'], W = 390;
let loading = null;
export const loadTiles = () => (loading ||= Promise.all(FILES.map(async f => { ART[f] = await image(`./art/tile/${f}.webp?v=1`); })).catch(e => { loading = null; throw e; }));
// 牌面：一整張圖的，或用筒、條排出正確數量。座標是牌面寬高的比例
const ONE = { zhong: ['zhong', .74], fa: ['fa', .82], dong: ['dong', .82], xi: ['xi', .82], w1: ['w1', .7], w5: ['w5', .7], w9: ['w9', .7], bai: ['bai', .74], p1: ['dot1', .84], s1: ['bird', .82], sheep: ['sheep', .9], ingot: ['ingot', .9] };
const SET = {
  p3: [['dotb', .24, .2], ['dotr', .5, .5], ['dotb', .76, .8]], p5: [['dotb', .25, .2], ['dotb', .75, .2], ['dotr', .5, .5], ['dotb', .25, .8], ['dotb', .75, .8]],
  s3: [['bamr', .5, .25], ['bamg', .27, .75], ['bamg', .73, .75]], s6: [.2, .5, .8].flatMap(x => [['bamg', x, .25], ['bamr', x, .75]]),
};

export function startTiles(canvas, atlas, dealt, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W), g = createTiles(dealt); let H = 780, k = 1, raf = 0, last = 0, clock = 0, paused = false, count = opt.fast ? 0 : 2.6, done = 0, sent = false, nextFw = 2, idle = 0, joy = 0, ama = 0, amad = false, nope = { id: -1, q: 0 }, tip = -1;
  let BG, RK, SP = {}, SHADE, tw = 50, th = 65, bx = 0, by = 0, ry = 600, top = 104, foot = 80; const RISE = .1, rackW = 384, rackH = 76, INNER = rackW * .862;
  const V = g.tiles.map(() => ({ x: 0, y: 0, s: 1, lit: 0, wait: 0, fly: 0 })), dying = []; let shelf = [];
  const layer = (w, h, f) => { const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k); const q = v.getContext('2d'); q.scale(k, k); q.imageSmoothingQuality = 'high'; f(q); return v; };
  const box = (q, x, y, w, h, r) => { q.beginPath(); if (q.roundRect) q.roundRect(x, y, w, h, r); else q.rect(x, y, w, h); };
  function face(q, n, w, h) {
    const fw = w * .84, fh = h * .74, cx = w / 2, cy = h * .455, put = (im, x, y, iw, ih) => q.drawImage(im, x - iw / 2, y - ih / 2, iw, ih);
    if (SET[n]) { for (const [f, x, y] of SET[n]) { const im = ART[f], px = cx + (x - .5) * fw, py = cy + (y - .5) * fh; if (f[0] === 'd') put(im, px, py, fw * .41, fw * .41); else put(im, px, py, fh * .47 * im.width / im.height, fh * .47); } return; }
    const [f, s] = ONE[n], im = ART[f], z = Math.min(fw * s * 1.1, fh * .98 * im.width / im.height); put(im, cx, cy, z, z * im.height / im.width);
  }
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k;
    const m = hooks.room?.(); if (m) { top = (m.top - r.top) / r.height * H; foot = (r.bottom - m.foot) / r.height * H; }
    ry = H - foot - rackH - 8; const xs = g.tiles.map(t => t.x), ys = g.tiles.map(t => t.y), deep = Math.max(...g.tiles.map(t => t.z)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), room = ry - top - 14, rows = (y1 - y0) / 2;
    tw = Math.min(60, (W - 26) / ((x1 - x0) / 2 + 1), room / (rows * 1.17 + 1.32 + deep * RISE)); th = tw * ART.tile.height / ART.tile.width;
    bx = W / 2 - (x0 + x1) / 4 * tw; by = top + 4 + (room - (rows * 1.17 * tw + th + deep * RISE * tw)) / 2 + deep * RISE * tw + th / 2 - y0 / 2 * 1.17 * tw;
    BG = layer(W, H, q => { const im = ART.room, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; q.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); });
    RK = layer(rackW, rackH, q => q.drawImage(ART.rack, 0, 0, rackW, rackH));
    SHADE = layer(tw + 24, th + 24, q => { q.shadowColor = 'rgba(0,20,8,.6)'; q.shadowBlur = 6 * k; q.shadowOffsetY = 1000 * k; q.fillStyle = '#000'; box(q, 12, -988, tw, th, 7); q.fill(); });
    for (const n of [...KINDS, 'back']) { const lit = layer(tw, th, q => { q.drawImage(ART.tile, 0, 0, tw, th); if (n !== 'back') face(q, n, tw, th); }); SP[n] = { lit, dim: layer(tw, th, q => { q.drawImage(lit, 0, 0, tw, th); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(24,30,58,.56)'; q.fillRect(0, 0, tw, th); }) }; }
  }
  size();
  const homeOf = t => ({ x: bx + t.x * tw / 2, y: by + t.y / 2 * 1.17 * tw - t.z * RISE * tw, s: 1 }), small = () => Math.min(1, (INNER / RACK - 1.5) / tw, rackH * .78 / th);
  const slotAt = n => { const w = INNER / Math.max(RACK, shelf.length); return { x: (W - INNER) / 2 + w * (n + .5), y: ry + rackH * .5, s: small() }; }, sideAt = n => ({ x: 30 + n * 45, y: H - foot / 2 - 4, s: 42 / tw });
  const want = t => t.at === 'side' ? sideAt(g.side.indexOf(t.id)) : t.at === 'board' ? homeOf(t) : slotAt(shelf.indexOf(t.id));
  // 開場：一層層落到桌上
  V.forEach((v, i) => { Object.assign(v, homeOf(g.tiles[i])); if (count > 0) { v.y = -90 - rnd(0, 60); v.wait = .15 + g.tiles[i].z * .16 + rnd(0, .16); } });

  const TOOL = { undo: '退回一張', out: '先放旁邊', mix: '重新洗牌' };
  const ON = {
    pick: e => { const t = g.tiles[e.id]; let at = shelf.length; shelf.forEach((i, n) => { if (g.tiles[i].k === t.k && !dying.some(d => d.ids.includes(i))) at = n + 1; }); shelf.splice(at, 0, e.id); V[e.id].fly = 1; play('tile', shelf.length); navigator.vibrate?.(6); },
    no: e => { nope = { id: e.id, q: 1 }; play('thud'); },
    tri: e => { dying.push({ ids: e.ids, q: 0, n: e.n }); },
    stuck: () => { fx.say(W / 2 - 42, ry - 34, '牌架滿了！用道具救一下', { size: 22, big: 1, life: 2.2, fill: '#ffc3b6' }); fx.shake = 9; ama = 1.6; amad = true; play('overtime'); hooks.stuck?.(true); navigator.vibrate?.([50, 40, 50]); },
    tool: e => {
      fx.say(W / 2, ry - 34, `${TOOL[e.t]}　+10 秒`, { size: 23, big: 1, life: 1.2 }); hooks.stuck?.(false); play(e.t === 'mix' ? 'shuffle' : 'whoosh'); shelf = shelf.filter(i => ['rack', 'gone'].includes(g.tiles[i].at));
      if (e.t === 'mix') g.tiles.forEach((t, i) => { if (t.at === 'board') Object.assign(V[i], { x: W / 2 + rnd(-60, 60), y: by + 3.5 * tw + rnd(-60, 60), wait: rnd(0, .18) }); });
    },
    win: () => { done = .001; },
    lose: () => { done = .001; amad = true; ama = 9; fx.say(W / 2, ry - 40, '相公了…', { size: 52, big: 1, life: 2.4, fill: '#ffc3b6' }); fx.shake = 14; play('lose'); hooks.stuck?.(false); navigator.vibrate?.([60, 40, 90]); },
  };
  function pong(d) {
    const vs = d.ids.map(i => V[i]), x = vs.reduce((s, v) => s + v.x, 0) / 3; for (const v of vs) fx.burst(v.x, v.y, 9, { v: 210 }); fx.ring(x, ry + rackH / 2, 70); shelf = shelf.filter(i => !d.ids.includes(i)); joy = 1; amad = false; ama = Math.max(ama, 1.1); play('pong', d.n);
    fx.say(x, ry - 26, d.n > 1 ? `連碰 ×${d.n}` : '碰！', { size: Math.min(42, 29 + d.n * 2.4), big: 1, life: .85 }); if (d.n >= 3) { fx.flash = Math.max(fx.flash, .1); fx.shake = 4; } navigator.vibrate?.(14);
    if (g.won && !dying.length) { ama = 9; fx.say(W / 2, H * .4, '胡了！', { size: 92, big: 1, life: 2.6 }); fx.flash = .5; for (let i = 0; i < 5; i++) fx.boom(rnd(40, W - 40), rnd(H * .12, H * .5)); play('fever'); play('cracker'); }
  }
  function update(dt) {
    clock += dt; fx.update(dt); joy = Math.max(0, joy - dt * 1.6); ama = Math.max(0, ama - dt); nope.q = Math.max(0, nope.q - dt * 4); idle += dt;
    if (count > 0) { const b = Math.ceil(count); count -= dt; if (b === 3 && Math.ceil(count) === 2) play('shuffle'); if (count <= 0) { play('go'); fx.say(W / 2, H * .42, '開打！', { size: 62, big: 1 }); } } else g.update(dt);
    for (const e of g.ev.splice(0)) ON[e.k]?.(e);
    const m = 1 - Math.exp(-dt * (count > 0 ? 11 : 17));
    g.tiles.forEach((t, i) => { const v = V[i]; if (t.at === 'gone' && !shelf.includes(i)) return; if ((v.wait -= dt) > 0) return; const q = want(t); v.x += (q.x - v.x) * m; v.y += (q.y - v.y) * m; v.s += (q.s - v.s) * m; v.fly = Math.max(0, v.fly - dt * 4); v.lit += ((t.at !== 'board' || g.free(i) ? 1 : 0) - v.lit) * Math.min(1, dt * 9); });
    for (const d of dying) d.q += dt; while (dying.length && dying[0].q > .24) pong(dying.shift());
    hooks.frame?.(g);
    if (g.won && done && (nextFw -= dt) <= 0) { nextFw = .28; fx.boom(rnd(30, W - 30), rnd(H * .1, H * .5)); }
    if (done && !dying.length && (done += dt) > (g.won ? 2.6 : 1.9) && !sent) { sent = true; hooks.over?.(g); }
  }
  function tile(i) {
    const t = g.tiles[i], v = V[i], sp = SP[paused ? 'back' : t.k], d = dying.find(q => q.ids.includes(i)); let s = v.s * (1 + Math.sin(v.fly * Math.PI) * .16), x = v.x; if (d) s *= 1 + Math.max(0, d.q - .1) * 1.5; if (nope.id === i && nope.q) x += Math.sin(nope.q * 26) * 3;
    const w = tw * s, h = th * s; c.drawImage(SHADE, x - w / 2 - 12 * s, v.y - h / 2 - 9 * s, (tw + 24) * s, (th + 24) * s);
    if (v.lit < .99) c.drawImage(sp.dim, x - w / 2, v.y - h / 2, w, h); if (v.lit > .01) { c.globalAlpha = Math.min(1, v.lit); c.drawImage(sp.lit, x - w / 2, v.y - h / 2, w, h); c.globalAlpha = 1; }
  }
  const order = g.tiles.map(t => t.id).sort((a, b) => g.tiles[a].z - g.tiles[b].z || g.tiles[a].y - g.tiles[b].y || g.tiles[a].x - g.tiles[b].x);
  // 發呆 8 秒：提示一張現在拿最划算的牌
  function hint() { let best = -1, high = 0; if (g.over || g.stuck) return -1; const f = g.tiles.filter(t => (t.at === 'board' || t.at === 'side') && g.free(t.id)); for (const t of f) { const h = g.rack.filter(i => g.tiles[i].k === t.k).length, n = h + f.filter(q => q.k === t.k).length, v = n >= 3 ? 10 + h : h; if (v > high) { high = v; best = t.id; } } return best; }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'medium'; c.drawImage(BG, 0, 0, W, H); fx.drawWorks(); c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5);
    if (idle > 8 && !paused) { if (tip < 0) tip = hint(); } else tip = -1;
    // 自己站在左下角；有牌移出來時讓位
    if (atlas && !g.side.length) { const a = atlas.height, CH = 104, hop = Math.sin(joy * Math.PI) * 14; c.drawImage(atlas, 0, 0, a, a, 6, H - foot - 2 - hop + Math.sin(clock * 2.2), CH, CH); }
    for (const i of order) if (g.tiles[i].at === 'board') { if (i !== tip) { tile(i); continue; } const z = tw * (2 + Math.sin(clock * 6) * .2), y = V[i].y; fx.lit(GOLD, V[i].x, y, z, 1); V[i].y -= Math.abs(Math.sin(clock * 5)) * 5; tile(i); V[i].y = y; }
    // 阿嬤從牌架後面探頭
    if (ama > 0) { const im = amad ? ART.amad : ART.ama, h = 92, w = h * im.width / im.height, q = Math.min(1, ama * 4), up = q * q * (3 - 2 * q); c.save(); c.beginPath(); c.rect(0, 0, W, ry + 12); c.clip(); c.drawImage(im, W - w - 8, ry + 14 - h * up - Math.abs(Math.sin(clock * 9)) * 4 * Math.min(1, joy + (amad ? 1 : 0)), w, h); c.restore(); }
    c.drawImage(RK, (W - rackW) / 2, ry, rackW, rackH);
    if (g.rack.length >= RACK - 1 && !done) { c.save(); c.globalAlpha = .45 + Math.sin(clock * 9) * .3; c.strokeStyle = '#ff4a36'; c.lineWidth = 3; box(c, (W - INNER) / 2, ry + 7, INNER, rackH - 21, 9); c.stroke(); c.restore(); }
    for (const i of g.side) tile(i); for (const i of shelf) if (V[i].fly <= .1) tile(i); for (const i of shelf) if (V[i].fly > .1) tile(i);
    if (opt.goal && !done) fx.label(opt.goal, W / 2, top - 5, 13, '#ffd97a', .95);
    fx.drawParts(); fx.drawTexts(); c.restore(); if (fx.flash > 0) { c.globalAlpha = Math.min(.65, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function frame(t) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) update(dt); draw(); }
  // 點牌：點到最上面那張；那張被壓住時，旁邊 7 點內能拿的也算
  function hit(x, y) {
    for (const i of g.side) if (Math.abs(x - V[i].x) < 23 && Math.abs(y - V[i].y) < 30) return i;
    const on = order.filter(i => g.tiles[i].at === 'board'), inside = (i, m) => { const h = homeOf(g.tiles[i]); return Math.abs(x - h.x) < tw / 2 + m && Math.abs(y - h.y) < th / 2 + m; }, first = on.filter(i => inside(i, 0)).pop();
    if (first !== undefined && g.free(first)) return first; const near = on.filter(i => g.free(i) && inside(i, 7)).pop(); return near ?? first ?? -1;
  }
  const live = () => !paused && count <= 0 && !g.over, use = n => { if (!live()) return false; idle = 0; if (!g.use(n)) { play('thud'); return false; } return true; };
  const down = e => { e.preventDefault(); if (!live()) return; const r = canvas.getBoundingClientRect(), i = hit((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); idle = 0; if (i < 0) return; if (g.stuck) { nope = { id: i, q: 1 }; play('thud'); return; } g.pick(i); };
  const key = e => { const n = { Digit1: 'undo', Digit2: 'out', Digit3: 'mix' }[e.code]; if (n && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) use(n); };
  canvas.addEventListener('pointerdown', down); addEventListener('keydown', key); addEventListener('resize', size); raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { g, use, get ready() { return count <= 0; }, spot: i => { const r = canvas.getBoundingClientRect(), h = g.tiles[i].at === 'side' ? V[i] : homeOf(g.tiles[i]); return [r.left + h.x / W * r.width, r.top + h.y / H * r.height]; }, pause: v => { paused = v; last = performance.now(); }, get paused() { return paused; },
    stop() { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', down); removeEventListener('keydown', key); removeEventListener('resize', size); } };
}
