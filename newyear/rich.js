// 年貨大亨的畫面：全公司同一張棋盤。骰子、買賣都由雲端算（rich-rules.js 在 Worker 裡跑），這裡只播動畫和顯示最新狀態。
import { TILES, N, GROUPS, SEASONS, LEASE, MAX_SHOPS, RATE, SALARY, deal, tollOf, setOf, priceAt } from './rich-rules.js?v=12';
import { loader, W } from './fair.js?v=12';
import { image, faces, ghostFace } from './who.js?v=12';
import { play } from './sound.js?v=12';
import { makeFx, GOLD, WARM, rnd, TAU } from './fx.js?v=12';
import { call, token, now, cloud } from './cloud.js?v=12';
const ART = {}, LV = ['攤車', '店面', '大樓']; export const loadRich = loader('rich', ['plaza', 'gate', 'shrine', 'cave', 'pool', 'red', 'lot', 'empty', 'cracker', 'beast', ...[0, 1, 2, 3, 4, 5].flatMap(g => [1, 2, 3].map(l => `s${g}${l}`))], ART);
const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), wait = ms => new Promise(r => setTimeout(r, ms));
const HUE = ['#e8618c', '#e08a35', '#4fae5a', '#8d63d6', '#2ea6b8', '#e2b32c'], TOP = 88;
export const left = (t, b = now()) => { const m = Math.max(0, Math.ceil((t - b) / 60000)); return m >= 1440 ? `${Math.floor(m / 1440)} 天 ${Math.floor(m % 1440 / 60)} 小時` : m >= 60 ? `${Math.floor(m / 60)} 小時` : `${m} 分`; };
/** 動態的一句話；me 用「你」稱呼 */
export function line(e, me = '') {
  const w = e.who === me ? '你' : esc(e.who || ''), o = e.o === me ? '你' : esc(e.o || ''), T = e.i >= 0 ? TILES[e.i].n : '';
  return { join: `${w}來到年貨大街`, buy: `${w}開了${T}攤`, up: `${w}把${T}擴建成${LV[(e.lv || 2) - 1]}`, take: `${w}頂下${o}的${T}店`, toll: `${w}付給${o} ${fmt(e.v)}`, beast: `年獸搶走${w} ${fmt(e.v)}`, pool: `${w}抱走聚寶盆 ${fmt(e.v)}`, rob: `${w}向${o}討走紅包 ${fmt(e.v)}`, big: `${w}拿到大紅包 ${fmt(e.v)}` }[e.k] || '';
}
/** 不在的時候的一句話 */
export const newsLine = e => { const w = `<b>${esc(e.who || '')}</b>`, T = e.i >= 0 ? TILES[e.i].n : ''; return { toll: [`${w} 踩到你的${T}店`, e.v], take: [`${w} 把你的${T}店頂走了`, e.v], rob: [`${w} 向你討走紅包`, -e.v], gift: [`${w} 發紅包給你`, e.v], end: [`${T}店租約到期，退回本金`, e.v] }[e.k] || ['', 0]; };

/** 骰子：小立方體，朝上那面就是點數 */
const FACES = [[1, [0, -1, 0]], [6, [0, 1, 0]], [2, [0, 0, 1]], [5, [0, 0, -1]], [3, [1, 0, 0]], [4, [-1, 0, 0]]], PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
const rx = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)], ry = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)], rz = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
const SET = { 1: v => v, 6: v => rx(v, Math.PI), 2: v => rx(v, Math.PI / 2), 5: v => rx(v, -Math.PI / 2), 3: v => rz(v, -Math.PI / 2), 4: v => rz(v, Math.PI / 2) };
function drawDie(c, x, y, s, n, yaw, spin, tip) {
  const turn = v => rx(ry(rz(rx(SET[n](v), spin), spin * .7), yaw), .82), P = v => { const q = turn(v); return [x + q[0] * s, y + q[1] * s, q[2]]; };
  const list = FACES.map(([k, f]) => { const u = f[0] ? [0, 1, 0] : [1, 0, 0], w = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]; return { k, f, u, w, n: turn(f) }; }).filter(q => q.n[2] > .02);
  c.fillStyle = '#1a02085c'; c.beginPath(); c.ellipse(x, y + s * 1.35 + tip, s * 1.35, s * .5, 0, 0, TAU); c.fill(); c.lineJoin = 'round';
  for (const q of list) {
    const at = (a, b) => P([q.f[0] + q.u[0] * a + q.w[0] * b, q.f[1] + q.u[1] * a + q.w[1] * b, q.f[2] + q.u[2] * a + q.w[2] * b]), l = .8 + .2 * Math.max(0, -q.n[1] * .75 + q.n[2] * .5), col = `rgb(${255 * (.35 + .65 * l)},${246 * l},${222 * l * l})`;
    c.fillStyle = c.strokeStyle = col; c.lineWidth = s * .34; c.beginPath(); for (const [i, [a, b]] of [[-.83, -.83], [.83, -.83], [.83, .83], [-.83, .83]].entries()) { const p = at(a, b); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.stroke(); c.fill();
    for (const [a, b] of PIPS[q.k]) { const o = at(a * .5, b * .5), i = at(a * .5 + .19, b * .5), j = at(a * .5, b * .5 + .19), r = q.k === 1 ? 1.6 : 1; c.save(); c.transform((i[0] - o[0]) * r, (i[1] - o[1]) * r, (j[0] - o[0]) * r, (j[1] - o[1]) * r, o[0], o[1]); c.fillStyle = q.k === 1 || q.k === 4 ? '#c8161d' : '#a3121a'; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  }
}

export function startRich(canvas, atlas, hooks, first, debug) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W), g = { over: false, score: 0, ev: [] }, pins = {}; let raf = 0, last = 0, H = 780, k = 1, CW = 62, RH = 58, bg = null, t = 0, dead = false, paused = false, S = first, busy = false, pick = -1, pickT = 0, poll = 0;
  let me = { at: S.you?.pos ?? -1, x: 0, y: 0, hop: 0, face: 0 }, dice = null, card = null, cash = S.you?.cash || 0, shown = cash, ghosts = {};
  /* 棋盤位置：0 在左下角，順著下排往右、右邊往上、上排往左、左邊往下 */
  const cell = i => i < 6 ? [i, 8] : i < 14 ? [5, 13 - i] : i < 19 ? [18 - i, 0] : [0, i - 18], spot = i => { const [x, y] = cell(i); return [(W - CW * 6) / 2 + CW * (x + .5), TOP + RH * (y + .5)]; };
  const mid = () => [W / 2, TOP + RH * 4.35];
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; RH = Math.max(48, Math.min(69, (H - TOP - 148) / 9));
    bg = document.createElement('canvas'); bg.width = canvas.width; bg.height = canvas.height; const b = bg.getContext('2d'), im = ART.plaza, u = im.width / W, cy = mid()[1]; b.scale(k, k); b.imageSmoothingQuality = 'high';
    const part = (sy, sh, dy, dh) => b.drawImage(im, 0, sy * im.height, im.width, sh * im.height, 0, dy, W, dh); part(.77, .11, 60, H - 60); part(0, .124, 0, .124 * im.height / u); part(.885, .115, H - .115 * im.height / u, .115 * im.height / u);
    // 中間的廣場：四邊淡掉，和後面的木板接起來
    const h = Math.round(.63 * im.height), p = document.createElement('canvas'); p.width = im.width; p.height = h; const q = p.getContext('2d'); q.drawImage(im, 0, .135 * im.height, im.width, h, 0, 0, im.width, h); q.globalCompositeOperation = 'destination-in'; for (const [x1, y1, x2, y2] of [[0, 0, 0, h], [0, 0, im.width, 0]]) { const l = q.createLinearGradient(x1, y1, x2, y2); l.addColorStop(0, '#0000'); l.addColorStop(x2 ? .12 : .02, '#000'); l.addColorStop(x2 ? .88 : .95, '#000'); l.addColorStop(1, '#0000'); q.fillStyle = l; q.fillRect(0, 0, im.width, h); }
    const s = Math.min(1.12, RH * 7 / (h / u)); b.drawImage(p, W / 2 - W * s / 2, cy - h / u * s * .52, W * s, h / u * s);
  }
  size(); if (me.at >= 0) [me.x, me.y] = spot(me.at);
  /* 其他人的圓頭像 */
  function pinOf(n) { if (n in pins) return pins[n]; pins[n] = null; faces([n]).then(f => image(f[n]).catch(() => image(ghostFace))).then(im => { const a = im.height, z = document.createElement('canvas'); z.width = z.height = 72; const q = z.getContext('2d'); q.fillStyle = '#ffe9bd'; q.beginPath(); q.arc(36, 36, 33, 0, TAU); q.fill(); q.save(); q.clip(); q.imageSmoothingQuality = 'high'; q.drawImage(im, a * .24, a * .06, a * .52, a * .52, 3, 3, 66, 66); q.restore(); q.strokeStyle = n === cloud.me ? '#ffd23f' : '#7c1218'; q.lineWidth = 6; q.stroke(); pins[n] = z; }).catch(() => {}); return null; }
  function round(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function drawTile(i) {
    const [x, y] = spot(i), T = TILES[i], q = S.tiles[i], shop = T.k === 'shop', w = CW - 3, h = RH - 3, lip = 13, l = x - w / 2, u = y - h / 2, col = shop ? HUE[T.g] : { gate: '#b3231f', shrine: '#b3231f', cave: '#5a4a78', pool: '#c98d1e', red: '#c4262b', lot: '#a8641e' }[T.k];
    c.fillStyle = '#25040999'; round(l + 1, u + 4, w, h, 9); c.fill(); c.fillStyle = col; round(l, u, w, h, 9); c.fill(); c.fillStyle = '#0000002e'; round(l, u + h - lip, w, lip, [0, 0, 9, 9]); c.fill();
    const gr = c.createLinearGradient(0, u, 0, u + h - lip); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(1, '#efcf95'); c.fillStyle = gr; round(l + 2.5, u + 2.5, w - 5, h - lip - 3, 7); c.fill();
    if (q?.mine || pick === i) { c.strokeStyle = pick === i ? '#fff' : '#ffd23f'; c.lineWidth = 2.5; round(l, u, w, h, 9); c.stroke(); }
  }
  function drawName(i) { const [x, y] = spot(i), u = y + (RH - 3) / 2 - 6.2; c.font = '700 10.5px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#3a0a10b0'; const s = i === 18 ? fmt(S.pool) : TILES[i].n; c.strokeText(s, x, u); c.fillStyle = '#fffbe9'; c.fillText(s, x, u); }
  function drawThing(i) {
    const [x, y] = spot(i), T = TILES[i], q = S.tiles[i], shop = T.k === 'shop', im = shop ? q ? ART[`s${T.g}${q.lv}`] : null : ART[T.k], foot = y + RH / 2 - 16, m = Math.min(1, RH / 60);
    if (im) { const z = m * (shop ? [0, 40, 47, 51][q.lv] : { red: 38, lot: 25, pool: 46 }[T.k] || 48), hh = z * im.height / im.width, b = T.k === 'pool' ? Math.sin(t * 2) * 1.5 : 0; c.drawImage(im, x - z / 2, foot - hh + 2 + b, z, hh); if (T.k === 'pool') fx.lit(GOLD, x, foot - 16, 76, .28 + .12 * Math.sin(t * 3)); }
    else if (shop) { c.globalAlpha = .92; const e = ART.empty; c.drawImage(e, x - 16, foot - 32, 32, 32 * e.height / e.width); c.globalAlpha = 1; }
    if (q) { const p = pinOf(q.o); if (p) c.drawImage(p, x - CW / 2 - 1, y - RH / 2 - 3, 21, 21); }
    if (S.beast === i) { const e = ART.beast, z = 42, b = Math.abs(Math.sin(t * 2.4)) * 3; c.drawImage(e, x - z / 2 + 7, foot - z + 5 - b, z, z * e.height / e.width); }
  }
  function drawPeople() {
    const by = {}; for (const p of S.people) if (p.n !== cloud.me) (by[ghosts[p.n]?.pos ?? p.pos] ||= []).push(p.n);
    for (const i in by) { const [x, y] = spot(+i), l = by[i], z = 19, m = Math.min(3, l.length); for (let j = 0; j < m; j++) { const p = pinOf(l[j]); if (p) c.drawImage(p, x + CW / 2 - z - 1 - j * 12, y + RH / 2 - z - 9, z, z); } if (l.length > 3) { c.fillStyle = '#2a0a10e0'; round(x + CW / 2 - 17, y + RH / 2 - 40, 18, 13, 6); c.fill(); c.fillStyle = '#ffe9b4'; c.font = '700 9.5px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+' + (l.length - 3), x + CW / 2 - 8, y + RH / 2 - 33.5); } }
  }
  function drawMe() {
    if (me.at < 0 || !atlas) return; const a = atlas.height, z = 58, f = Math.min(me.face, Math.round(atlas.width / a) - 1), y = me.y + RH * .28 - Math.sin(me.hop * Math.PI) * 24; c.fillStyle = '#1a02085c'; c.beginPath(); c.ellipse(me.x, me.y + RH * .27, 15, 5, 0, 0, TAU); c.fill(); fx.lit(GOLD, me.x, me.y + 4, 90, .28 + .1 * Math.sin(t * 4)); c.drawImage(atlas, f * a, 0, a, a, me.x - z / 2, y - z + 3, z, z);
    if (me.hop === 0 && !busy) { const b = Math.sin(t * 5) * 2; c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a1511'; c.lineWidth = 2; c.beginPath(); c.moveTo(me.x - 6, y - z - 6 + b); c.lineTo(me.x + 6, y - z - 6 + b); c.lineTo(me.x, y - z + 2 + b); c.closePath(); c.stroke(); c.fill(); }
  }
  function drawMid() {
    const [x, y] = mid();
    if (card) {
      const q = Math.min(1, card.t / .22), a = card.t > card.life - .25 ? Math.max(0, (card.life - card.t) / .25) : 1, s = (.7 + .3 * q + Math.sin(q * Math.PI) * .08), w = 218, h = 172; c.save(); c.globalAlpha = a * q; c.translate(x, y); c.scale(s, s); c.fillStyle = '#1a0206a0'; round(-w / 2 + 2, -h / 2 + 6, w, h, 18); c.fill(); const gr = c.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#d32a2c'); gr.addColorStop(1, '#8a0f15'); c.fillStyle = gr; round(-w / 2, -h / 2, w, h, 18); c.fill(); c.strokeStyle = '#f7cf73'; c.lineWidth = 3; round(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14); c.stroke();
      const im = ART[card.im], z = Math.min(82, 82 * im.width / im.height); fx.lit(GOLD, 0, -36, 150, .5); c.drawImage(im, -z / 2, -36 - z * im.height / im.width / 2, z, z * im.height / im.width); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffeec2'; let f = 18; c.font = `900 ${f}px "Noto Serif TC",serif`; while (c.measureText(card.a).width > w - 26 && f > 11) c.font = `900 ${--f}px "Noto Serif TC",serif`; c.fillText(card.a, 0, 26); if (card.b) { c.fillStyle = card.bad ? '#ffc3b6' : '#ffd23f'; c.font = '900 27px "Noto Serif TC",serif'; c.fillText(card.b, 0, 57); } c.restore();
    } else if (dice) { const p = Math.min(1, dice.t / dice.dur), e = 1 - (1 - p) ** 3; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, sp = dice.n ? (1 - e) * 13 * s : dice.t * 13 * s, jump = dice.n ? Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 80 : 30 + Math.sin(dice.t * 17 + i) * 16; drawDie(c, x + s * 34, y - jump, 22, dice.n ? dice.n[i] : 1 + (Math.floor(dice.t * 14 + i * 3) % 6), .5 * s + (1 - e) * 4 * s, sp, jump); } }
    else {   // 平常：結算倒數＋最近發生的事
      const s = S.season, rows = S.log.filter(e => line(e)).slice(-4).reverse(), w = 228, h = 38 + Math.max(1, rows.length) * 19; c.fillStyle = '#3a060ac9'; round(x - w / 2, y - h / 2, w, h, 13); c.fill(); c.strokeStyle = '#f0c063'; c.lineWidth = 1.5; round(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 10); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd97a'; c.font = '900 13px "Noto Serif TC",serif'; c.fillText(s.over ? '這一季已經結算' : `${s.trial ? '試玩・正式開局' : '除夕結算'}還有 ${left(s.end)}`, x, y - h / 2 + 17); c.font = '500 11.5px "Noto Sans TC",sans-serif'; c.fillStyle = '#ffeec9';
      const text = q => q.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); if (!rows.length) c.fillText('還沒有人開店，搶頭香', x, y - h / 2 + 38); rows.forEach((e, i) => { c.globalAlpha = 1 - i * .16; let q = text(line(e, cloud.me)); while (c.measureText(q).width > w - 18) q = q.slice(0, -2) + '…'; c.fillText(q, x, y - h / 2 + 38 + i * 19); }); c.globalAlpha = 1;
    }
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high'; c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.restore(); fx.drawWorks();
    const order = [...Array(N).keys()].sort((a, b) => cell(a)[1] - cell(b)[1]); for (const i of order) drawTile(i); for (const i of order) drawThing(i); for (const i of order) drawName(i); drawPeople(); drawMid(); drawMe(); fx.drawParts(); fx.drawTexts(); c.restore();
  }
  function frame(q) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; t += dt; fx.update(dt); if (dice) dice.t += dt; if (card && (card.t += dt) > card.life) card = null; if (pick >= 0 && !busy && (pickT -= dt) <= 0) { pick = -1; bar(); } shown += (cash - shown) * Math.min(1, dt * 7); if (Math.abs(cash - shown) < 1) shown = cash; g.score = Math.round(shown); hooks.frame?.(g, S); draw(); }

  /* ───── 下方操作列 ───── */
  const rate = i => fmt(TILES[i].p * priceAt({ season: S.season.id }, now()));
  function bar() {
    if (dead) return; const y = S.you, D = $('deal'), R = $('roll'), i = pick >= 0 ? pick : y?.pos ?? 0, T = TILES[i], q = S.tiles[i], own = q?.o === cloud.me && !!q; let act = '', a = T.n, b = '', im = T.k === 'shop' ? q ? `s${T.g}${q.lv}` : 'empty' : T.k;
    const st = { season: S.season.id, tiles: S.tiles, players: {} };
    if (T.k === 'shop') {
      a = `${T.n}<i style="background:${HUE[T.g]}">${GROUPS[T.g]}</i>`; const set = q ? setOf(st, i) : 1; b = q ? `${own ? '你' : esc(q.o)}的${LV[q.lv - 1]}・過路費 <em>${fmt(tollOf(st, i))}</em>${set > 1 ? `（同行 ×${set}）` : ''}<br>租約剩 ${left(q.end)}` : `空店面・開店 ${rate(i)}<br>過路費 ${fmt(TILES[i].p * priceAt(st, now()) * RATE[0])} 起，租期兩天`;
      if (y && y.can && i === y.pos && !S.season.over) { const d = deal(st, cloud.me, i, now()), poor = d && d.cost > y.cash; if (d?.k === 'safe') b += `・${left(d.until)}後可頂讓`; else if (d?.k === 'full') b += `・你已經有 ${MAX_SHOPS} 間店`; else if (d) act = `<button type="button" class="btn gold" data-buy="${d.cost}" ${poor ? 'disabled' : ''}><span>${{ buy: '開店', up: '擴建', take: '頂讓' }[d.k]} ${fmt(d.cost)}</span></button>`; else if (own) b += '・已經蓋到最大'; }
    } else b = { gate: `經過就領過年獎金 ${fmt(SALARY * priceAt(st, now()))}`, shrine: '每天第一次來，多一次骰子', cave: '被咬走一點現金，有鞭炮就沒事', pool: '停在這裡整盆抱走', red: '拆紅包：錢、鞭炮，還能向首富討', lot: '抽籤：上籤擴建，下籤破財' }[T.k];
    D.innerHTML = `<img src="art/rich/${im}.webp?v=1" alt=""><div><b>${a}</b><small>${b}</small></div>${act}`;
    R.disabled = busy || (!!y && y.rolls < 1) || (S.season.over && !y?.prize); R.innerHTML = !y ? '<span>登入後一起玩</span><small>現在先看看大家的棋盤</small>' : S.season.over ? y.prize ? `<span>領結算獎勵 ${fmt(y.prize)}</span>` : `<span>結算第 ${y.place || '-'} 名</span>` : y.rolls > 0 ? `<span>擲骰子</span><small>還有 ${y.rolls} 次</small>` : '<span>明天再來</span><small>每天 5 次，最多存 10 次</small>';
  }
  const back = () => { if (S.you) { cash = S.you.cash; if (!busy) { me.at = S.you.pos; [me.x, me.y] = spot(me.at); } } hooks.state?.(S); bar(); };
  const take = j => { if (!j.tiles) return false; S = j; return true; };
  async function step(i, ms = 150) { const [x1, y1] = spot(i), x0 = me.x, y0 = me.y, t0 = performance.now(); me.face = x1 > x0 + 5 ? 3 : x1 < x0 - 5 ? 9 : y1 < y0 ? 6 : 0; while (!dead) { const p = Math.min(1, (performance.now() - t0) / ms); me.x = x0 + (x1 - x0) * p; me.y = y0 + (y1 - y0) * p; me.hop = p; if (p === 1) break; await new Promise(requestAnimationFrame); } me.hop = 0; me.at = i; }
  const tell = async (im, a, v = 0, o = {}) => { card = { im, a, b: o.b || (v ? (v > 0 ? '+' : '－') + fmt(Math.abs(v)) : ''), bad: v < 0, t: 0, life: 1.65 }; cash += v; play(o.s || (v < 0 ? 'lose' : v ? 'gold' : 'charm')); if (v > 0) fx.burst(me.x, me.y, 18, { v: 230 }); if (v < 0) navigator.vibrate?.(35); await wait(1500); };
  async function show(ev) {
    for (const e of ev) {
      if (dead) return;
      if (e.k === 'move') { dice.n = e.d; dice.t = 0; dice.dur = .75; await wait(820); play('land'); if (e.double) { fx.say(W / 2, mid()[1] - 62, '同點！多擲一次', { size: 25, big: 1, life: 1.2 }); play('charm'); } await wait(260); const n = (e.to - e.from + N) % N; dice.hold = 1; for (let i = 1; i <= n && !dead; i++) { await step((e.from + i) % N); play('drop', i % 11); navigator.vibrate?.(5); if ((e.from + i) % N === 0) { const s = ev.find(q => q.k === 'salary'); if (s) { cash += s.v; fx.say(me.x, me.y - 40, `過年獎金 +${fmt(s.v)}`, { size: 22, life: 1.4 }); play('gold'); fx.burst(me.x, me.y, 20); } } } dice = null; me.face = 0; }
      else if (e.k === 'toll') await tell(S.tiles[me.at] ? `s${TILES[me.at].g}${S.tiles[me.at].lv}` : 'gate', `付給${e.o}${e.cut ? '（算你便宜）' : '過路費'}`, -e.v);
      else if (e.k === 'free') await tell('beast', `年獸擋在門口，${e.o}收不到錢`);
      else if (e.k === 'beast') { fx.shake = 14; await tell('beast', '年獸撲上來搶錢', -e.v, { s: 'roar' }); }
      else if (e.k === 'cave') { fx.shake = 10; await tell('cave', '闖進年獸洞', -e.v, { s: 'roar' }); }
      else if (e.k === 'guard') { fx.boom(me.x, me.y - 20); await tell('cracker', '鞭炮把年獸嚇跑了', 0, { s: 'cracker' }); }
      else if (e.k === 'pool') { fx.flash = .3; for (let i = 0; i < 4; i++) fx.boom(rnd(70, 320), rnd(150, 420)); await tell('pool', '聚寶盆整盆抱走', e.v, { s: 'fever' }); }
      else if (e.k === 'bless') await tell('shrine', '土地公保佑', 0, { b: '多擲一次' });
      else if (e.k === 'gain') await tell({ shrine: 'shrine', lot: 'lot' }[e.id] || 'red', { shrine: '添香油，土地公回禮', lot: '中籤：小財進門', big: '老闆的大紅包' }[e.id] || '拆開紅包', e.v);
      else if (e.k === 'item') await tell('cracker', '拿到一串鞭炮', 0, { b: '能擋年獸一次' });
      else if (e.k === 'rob') await tell('red', `向首富${e.o}討紅包`, e.v);
      else if (e.k === 'gift') await tell('red', e.to.length ? `發紅包給${e.to.join('、')}` : '想發紅包，可是沒有人在', -e.v);
      else if (e.k === 'grow') await tell('lot', `上上籤：${TILES[e.i].n}店免費擴建`, 0, { s: 'saved' });
      else if (e.k === 'again') await tell('lot', '上籤：手氣正旺', 0, { b: '多擲一次' });
      else if (e.k === 'fix') await tell('lot', '下籤：屋頂漏水要修', -e.v);
      else if (e.k === 'ride' || e.k === 'chase') { await tell(e.k === 'ride' ? 'gate' : 'beast', e.k === 'ride' ? `坐花轎到${TILES[e.to].n}` : '下下籤：被年獸追進洞裡', 0, { s: e.k === 'ride' ? 'charm' : 'growl' }); await step(e.to, 700); }
    }
  }
  async function roll() {
    if (busy || dead) return; const y = S.you; if (!y) return hooks.login?.();
    if (S.season.over) { if (!y.prize) return; busy = true; const j = await call('rich', 'claim'); busy = false; if (dead) return; take(j); hooks.toast(j.ok ? j.gold?.awarded ? `遊戲幣 +${fmt(j.gold.awarded)}` : '今天的遊戲幣已領滿，明天再來領' : j.error || '沒有領到，請再試一次'); return back(); }
    if (y.rolls < 1) return; busy = true; pick = -1; card = null; dice = { t: 0, dur: 9, n: null }; play('shuffle'); bar(); const [j] = await Promise.all([call('rich', 'roll', { seq: y.seq + 1 }), wait(650)]); if (dead) return;
    if (!j.ok) { dice = null; busy = false; take(j); hooks.toast(j.error || '骰子掉到桌下了，請再試一次'); return back(); }
    const next = j, old = S; S = { ...next, log: old.log, tiles: old.tiles, people: old.people, pool: old.pool, beast: old.beast, you: { ...next.you, can: false } }; await show(j.ev); if (dead) return; take(next); busy = false; dice = null; back(); if (j.gold?.awarded) fx.say(W / 2, mid()[1] - 84, `遊戲幣 +${j.gold.awarded}`, { size: 19, life: 1.6 });
  }
  async function buy(cost) {
    if (busy || dead) return; busy = true; const i = S.you.pos, was = S.tiles[i]; bar(); const j = await call('rich', 'buy', { i, cost }); busy = false; if (dead) return; take(j); if (!j.ok) hooks.toast(j.error || '沒有買成，請再試一次');
    else { const [x, y] = spot(i); fx.burst(x, y - 10, 34, { v: 300 }); fx.ring(x, y, 60); fx.boom(x, y - 60); fx.say(W / 2, mid()[1] - 70, { buy: '開張大吉！', up: '擴建完成！', take: `頂下${was?.o || ''}的店！` }[j.deal.k], { size: 32, big: 1, life: 1.5 }); play('saved'); play('cracker'); navigator.vibrate?.(30); } back();
  }
  /** 看看大家做了什麼；隔天開著沒關也要補骰子 */
  async function look() { if (busy || dead || paused || document.hidden) return; const day = x => Math.floor((x + 8 * 3600000) / 86400000), j = await call('rich', S.you && day(S.now) !== day(now()) ? 'open' : 'board'); if (busy || dead || !take(j)) return; back(); }
  const tap = e => { if (busy || paused) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let hit = -1; for (let i = 0; i < N; i++) { const [a, b] = spot(i); if (Math.abs(x - a) < CW / 2 && Math.abs(y - b) < RH / 2) hit = i; } if (hit !== pick) { pick = hit; pickT = 8; play('tap'); bar(); } };
  const click = e => { const b = e.target.closest('[data-buy]'); if (b) buy(+b.dataset.buy); }, key = e => { if (e.code === 'Space' && !e.repeat && !paused && $('shade').hidden) { e.preventDefault(); roll(); } };
  const L = [[canvas, 'pointerdown', tap], [$('deal'), 'click', click], [$('roll'), 'click', roll], [window, 'resize', () => { size(); if (me.at >= 0) [me.x, me.y] = spot(me.at); }], [window, 'keydown', key], [document, 'visibilitychange', look]]; L.forEach(([a, n, f]) => a.addEventListener(n, f)); poll = setInterval(look, 25000); back(); raf = requestAnimationFrame(q => { last = q; frame(q); });
  return { g, state: () => S, busy: () => busy, roll, buy, look, spot, pause(v) { paused = v; if (!v) look(); }, get paused() { return false; }, stop() { dead = true; clearInterval(poll); cancelAnimationFrame(raf); L.forEach(([a, n, f]) => a.removeEventListener(n, f)); } };
}
