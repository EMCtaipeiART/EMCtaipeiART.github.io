// 年貨大亨的畫面：全公司同一張棋盤。骰子、買賣都由雲端算（rich-rules.js 在 Worker 裡跑），這裡只播動畫和顯示最新狀態。
import { TILES, N, GROUPS, SEASONS, LEASE, MAX_SHOPS, RATE, SALARY, deal, tollOf, setOf, priceAt } from './rich-rules.js?v=15';
import { loader, W } from './fair.js?v=15';
import { image, faces, ghostFace } from './who.js?v=15';
import { play } from './sound.js?v=15';
import { makeFx, GOLD, WARM, rnd, TAU } from './fx.js?v=15';
import { call, token, now, cloud } from './cloud.js?v=15';
const ART = {}, LV = ['攤車', '店面', '大樓']; export const loadRich = loader('rich', ['map', 'gate', 'shrine', 'cave', 'pool', 'red', 'lot', 'empty', 'cracker', 'beast', ...[0, 1, 2, 3, 4, 5].flatMap(g => [1, 2, 3].map(l => `s${g}${l}`))], ART);
const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), wait = ms => new Promise(r => setTimeout(r, ms));
const HUE = ['#e8618c', '#e08a35', '#4fae5a', '#8d63d6', '#2ea6b8', '#e2b32c'];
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

/* ───── 地圖：世界 1000×1500，照 art/rich/map.webp 裡畫好的步道描出來的一圈（石板 → 踏石 → 石階 → 金雲廣場 → 紅橋 → 木棧道），26 站等距 ───── */
export const MW = 1000, MH = 1500;
const PTS = [[527, 1191], [386, 1186], [279, 1165], [201, 1142], [161, 1103], [161, 1060], [158, 1017], [121, 977], [76, 942], [61, 904], [78, 864], [118, 828], [141, 793], [131, 738], [108, 677], [91, 632], [114, 586], [164, 536], [207, 498], [174, 453], [131, 407], [104, 370], [128, 317], [167, 262], [237, 216], [337, 194], [461, 199], [561, 233], [635, 236], [705, 272], [768, 317], [784, 367], [748, 420], [728, 463], [768, 519], [837, 566], [891, 619], [904, 679], [871, 743], [798, 788], [725, 838], [708, 888], [755, 942], [818, 987], [844, 1042], [824, 1097], [771, 1142], [660, 1180]];
/** 店面蓋在哪塊空地（底部中心）；沒列的（紅包、籤詩）直接浮在站牌上 */
const PLOT = { 0: [527, 1372], 1: [352, 1342], 2: [345, 1092], 4: [272, 955], 5: [172, 938], 6: [295, 797], 7: [381, 676], 9: [350, 484], 10: [212, 160], 12: [296, 160], 13: [337, 342], 14: [721, 217], 15: [812, 314], 16: [900, 314], 17: [838, 499], 18: [930, 503], 19: [936, 940], 21: [848, 944], 23: [705, 1078], 24: [748, 1342], 25: [560, 1146] };
const ROAD = [], ACC = [0];
for (let i = 0, L = PTS.length; i < L; i++) { const [a, b, d, e] = [-1, 0, 1, 2].map(j => PTS[(i + j + L) % L]); for (let j = 0; j < 24; j++) { const t = j / 24; ROAD.push([0, 1].map(k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3))); } }
for (let i = 1; i <= ROAD.length; i++) { const p = ROAD[i % ROAD.length], q = ROAD[i - 1]; ACC.push(ACC[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
const LEN = ACC[ROAD.length], GAP = LEN / N;
/** 沿路走了 s 站（可以是小數）的位置 */
const along = s => { const d = ((s % N + N) % N) * GAP; let a = 0, b = ROAD.length; while (b - a > 1) { const m = (a + b) >> 1; ACC[m] <= d ? a = m : b = m; } const p = ROAD[a], q = ROAD[(a + 1) % ROAD.length], t = (d - ACC[a]) / (ACC[a + 1] - ACC[a] || 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
const faceTo = (dx, dy) => (Math.round(Math.atan2(dx, dy) / (Math.PI / 6)) + 12) % 12;
const SPOT = [...Array(N).keys()].map(i => { const [x, y] = along(i), p = PLOT[i]; return { x, y, bx: p ? p[0] : x, by: p ? p[1] : y + 20, up: !p }; });

/* 先把會重複畫的東西畫成小圖，手機才跑得順 */
const RES = 2.4;
function bake(w, h, f) { const e = document.createElement('canvas'); e.width = Math.ceil(w * RES); e.height = Math.ceil(h * RES); const q = e.getContext('2d'); q.scale(RES, RES); q.imageSmoothingQuality = 'high'; f(q); e.w = w; e.h = h; return e; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))})`; };
/** 站牌：有厚度的漆器圓座，金邊、中間一朵梅花 */
const stone = (col, mine) => bake(84, 64, q => {
  const E = (y, r, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(42, y, r, r * .62, 0, 0, TAU); q.fill(); }, G = (a, b) => { const g = q.createLinearGradient(10, 6, 70, 52); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  E(37, 35, '#1a060a70'); E(34, 33, '#6b3a10'); E(32, 33, '#a86a1e'); E(28, 33, G('#fff3c0', mine ? '#ffc21a' : '#c98d2e')); E(28, 28.5, shade(col, -.45)); E(29, 27, G(shade(col, .38), shade(col, -.12)));
  q.save(); q.translate(42, 28.5); q.scale(1, .62); q.fillStyle = '#ffffff4a'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; q.beginPath(); q.arc(Math.cos(a) * 9, Math.sin(a) * 9, 7.2, 0, TAU); q.fill(); } q.fillStyle = '#ffe9a8'; q.beginPath(); q.arc(0, 0, 4, 0, TAU); q.fill(); q.strokeStyle = '#ffffff66'; q.lineWidth = 1.5; q.beginPath(); q.arc(0, 0, 23, 0, TAU); q.stroke(); q.restore(); });
const house = (im, z, lit) => { const h = z * im.height / im.width; return bake(z * 1.5, h + 30, q => { const x = z * .75, y = h + 14; if (lit) { q.globalAlpha = .4; q.globalCompositeOperation = 'lighter'; q.drawImage(WARM, x - z * .75, y - h * .5 - z * .62, z * 1.5, z * 1.24); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; } q.fillStyle = '#0a101a70'; q.beginPath(); q.ellipse(x, y - 3, z * .5, z * .16, 0, 0, TAU); q.fill(); q.drawImage(im, x - z / 2, y - h, z, h); }); };

export function startRich(canvas, atlas, hooks, first, debug) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W), g = { over: false, score: 0, ev: [] }, pins = {}, bodies = {}; let raf = 0, last = 0, H = 780, k = 1, t = 0, dead = false, paused = false, S = first, busy = false, pick = -1, who = '', poll = 0;
  let me = { at: S.you?.pos ?? -1, x: 0, y: 0, hop: 0, face: 0 }, dice = null, card = null, cash = S.you?.cash || 0, shown = cash; const walkers = {};
  const spot = i => [SPOT[i].x, SPOT[i].y], put = i => { me.at = i; [me.x, me.y] = spot(i); };
  if (me.at >= 0) put(me.at);
  /* 鏡頭：cx, cy＝畫面中心對到的世界座標；z＝縮放。follow：'me'、同事名字，或空的（自己滑） */
  const cam = { x: me.at >= 0 ? me.x : MW / 2, y: me.at >= 0 ? me.y : 1150, z: 1, vx: 0, vy: 0, to: null, follow: me.at >= 0 ? 'me' : '', all: false }; let drag = null;
  const midY = () => (H - 60) / 2, fit = () => Math.min(W / MW, (H - 268) / MH), sx = x => (x - cam.x) * cam.z + W / 2, sy = y => (y - cam.y) * cam.z + midY();
  function clampCam() { const hw = W / 2 / cam.z, up = (midY() - (cam.all ? 84 : 142)) / cam.z, dn = (H - 178 - midY()) / cam.z, lim = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); cam.x = lim(cam.x, hw, MW - hw); cam.y = lim(cam.y, up, MH - dn); }
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; }
  size(); clampCam();
  const go = (x, y) => { cam.to = [x, y]; cam.follow = ''; cam.vx = cam.vy = 0; }, home = () => { cam.follow = me.at >= 0 ? 'me' : ''; cam.to = null; cam.all = false; $('game').classList.remove('far'); };
  /* 同事：頭像（店主標記）和整個人（站在路上） */
  function load(n) { if (n in pins) return; pins[n] = null; faces([n]).then(f => image(f[n]).catch(() => image(ghostFace))).then(im => { const a = im.height, z = document.createElement('canvas'); z.width = z.height = 72; const q = z.getContext('2d'); q.fillStyle = '#ffe9bd'; q.beginPath(); q.arc(36, 36, 33, 0, TAU); q.fill(); q.save(); q.clip(); q.imageSmoothingQuality = 'high'; q.drawImage(im, a * .24, a * .06, a * .52, a * .52, 3, 3, 66, 66); q.restore(); q.strokeStyle = n === cloud.me ? '#ffd23f' : '#7c1218'; q.lineWidth = 6; q.stroke(); pins[n] = z; bodies[n] = im; }).catch(() => {}); }
  /** 同事換位置就沿路一站一站走過去；同一站的人左右排開 */
  function crowd(dt) {
    const here = {}; for (const p of S.people) { load(p.n); if (p.n === cloud.me) continue; const w = walkers[p.n] ||= { n: p.n, s: p.pos, to: p.pos, ox: 0, oy: 0, face: 0 }; if (p.pos !== w.to) { w.to = p.pos; } const gap = ((w.to - w.s) % N + N) % N; w.go = gap > .002 && gap < N - .002; if (w.go) w.s += Math.min(gap, dt * 1.5); else w.s = w.to; (here[p.pos] ||= []).push(w); }
    for (const n in walkers) if (!S.people.some(p => p.n === n)) delete walkers[n];
    for (const i in here) here[i].forEach((w, j) => { const q = j + 1, x = (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 19 % 46, y = (q % 3 - 1) * 9; w.ox += (x - w.ox) * Math.min(1, dt * 5); w.oy += (y - w.oy) * Math.min(1, dt * 5); });
    for (const n in walkers) { const w = walkers[n], [x, y] = along(w.s); if (w.go) { const [x2, y2] = along(w.s + .06); w.face = faceTo(x2 - x, y2 - y); } else w.face = 0; w.x = x + w.ox; w.y = y + w.oy; }
  }
  function round(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  const colOf = T => T.k === 'shop' ? HUE[T.g] : { gate: '#d0302a', shrine: '#d0302a', cave: '#7a62a6', pool: '#e0a12a', red: '#e0383c', lot: '#c17a2a' }[T.k];
  /* 路上的站牌：每一站一塊圓石，中間是同行的顏色 */
  const bead = bake(12, 12, q => { q.drawImage(GOLD, 0, 0, 12, 12); q.fillStyle = '#fff0b8'; q.beginPath(); q.arc(6, 6, 2, 0, TAU); q.fill(); });
  function drawBeads(i) { const p = SPOT[i]; if (p.up) return; const dx = p.bx - p.x, dy = p.by - 6 - p.y, l = Math.hypot(dx, dy), n = Math.floor(l / 15); for (let j = 2; j < n; j++) { const q = j / n, w = Math.sin(t * 3 - j * .7 + i); c.globalAlpha = .62 + .38 * w; stamp(bead, p.x + dx * q - 6, p.y + dy * q - 6); } c.globalAlpha = 1; }
  const kept = {}, keep = (k, f) => kept[k] ||= f(), stamp = (e, x, y) => c.drawImage(e, x, y, e.w, e.h);
  function drawStone(i) {
    const { x, y } = SPOT[i], q = S.tiles[i], T = TILES[i], on = pick === i, col = colOf(T); stamp(keep(`o${col}${!!q?.mine}`, () => stone(col, q?.mine)), x - 42, y - 28);
    if (on) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; const b = 38 + Math.sin(t * 5) * 2; c.beginPath(); c.ellipse(x, y + 1, b, b * .62, 0, 0, TAU); c.stroke(); }
  }
  function drawThing(i) {
    const { bx: x, up } = SPOT[i], T = TILES[i], q = S.tiles[i], shop = T.k === 'shop', y = up ? SPOT[i].y - 14 : SPOT[i].by, id = shop ? q ? `s${T.g}${q.lv}` : 'empty' : T.k, z = shop ? q ? [0, 80, 88, 94][q.lv] : 58 : { red: 46, lot: 34, pool: 90, shrine: 84, cave: 104, gate: 136 }[T.k] || 88, e = keep(id, () => house(ART[id], z, q || !shop));
    stamp(e, x - e.w / 2, y - e.h + 16 + (up ? Math.sin(t * 2.4 + i) * 3 : 0)); if (T.k === 'pool') fx.lit(GOLD, x, y - 50, 160, .25 + .13 * Math.sin(t * 3));
    if (q) { if (pins[q.o]) c.drawImage(pins[q.o], x + z / 2 - 20, y - e.h + 24, 30, 30); else load(q.o); }
  }
  function drawSign(i) {
    const { bx: x, by: y } = SPOT[i], T = TILES[i], q = S.tiles[i], a = T.n, b = i === 18 ? fmt(S.pool) : q ? fmt(tolls[i] ||= tollOf({ season: S.season.id, tiles: S.tiles }, i)) : '';
    const e = keep(`n${a}|${b}`, () => { c.font = '700 13px "Noto Sans TC",sans-serif'; const wa = c.measureText(a).width, wb = b ? c.measureText(b).width + 6 : 0, w = wa + wb + 16; return bake(w + 6, 26, g => { g.font = '700 13px "Noto Sans TC",sans-serif'; g.fillStyle = '#5c0d13f0'; g.beginPath(); g.roundRect(3, 3, w, 20, 10); g.fill(); g.strokeStyle = colOf(T); g.lineWidth = 2; g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#fff3d3'; g.fillText(a, 11, 13.5); if (b) { g.fillStyle = '#ffd23f'; g.fillText(b, 17 + wa, 13.5); } }); }); stamp(e, x - e.w / 2, y - 1);
  }
  let tolls = {};
  function drawWalker(w) {
    if (!bodies[w.n]) return; const z = 50, im = bodies[w.n], f = Math.min(w.face, Math.round(im.width / im.height) - 1), hop = w.go ? Math.abs(Math.sin(t * 9)) * 5 : 0; stamp(keep(`b${w.n}|${f}`, () => bake(z, z + 6, q => { const a = im.height; q.fillStyle = '#1a020866'; q.beginPath(); q.ellipse(z / 2, z - 4, 12, 4.5, 0, 0, TAU); q.fill(); q.drawImage(im, f * a, 0, a, a, 0, 0, z, z); })), w.x - z / 2, w.y - z + 5 - hop);
    if (who === w.n || w.go || cam.follow === w.n) tag(w.n, w.x, w.y - z - 1 - hop, '#fff3d3');
  }
  function tag(s, x, y, col) { c.font = '700 12px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width + 14; c.fillStyle = '#2a0a10d8'; round(x - w / 2, y - 9, w, 18, 9); c.fill(); c.fillStyle = col; c.fillText(s, x, y + .5); }
  function drawMe() {
    if (me.at < 0 || !atlas) return; const a = atlas.height, z = 68, f = Math.min(me.face, Math.round(atlas.width / a) - 1), y = me.y - Math.sin(me.hop * Math.PI) * 24; c.fillStyle = '#1a02086c'; c.beginPath(); c.ellipse(me.x, me.y + 1, 17, 6, 0, 0, TAU); c.fill(); fx.lit(GOLD, me.x, me.y - 14, 110, .28 + .1 * Math.sin(t * 4)); stamp(keep('me' + f, () => bake(z, z, q => q.drawImage(atlas, f * a, 0, a, a, 0, 0, z, z))), me.x - z / 2, y - z + 7);
    if (!busy) { const b = Math.sin(t * 5) * 2, u = y - z - 4 + b; c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a1511'; c.lineWidth = 2; c.beginPath(); c.moveTo(me.x - 8, u - 6); c.lineTo(me.x + 8, u - 6); c.lineTo(me.x, u + 4); c.closePath(); c.stroke(); c.fill(); }
  }
  /* 固定在畫面上的東西：骰子、事件卡 */
  function drawTop() {
    const x = W / 2, y = midY() - 40;
    if (card) {
      const q = Math.min(1, card.t / .22), a = card.t > card.life - .25 ? Math.max(0, (card.life - card.t) / .25) : 1, s = (.7 + .3 * q + Math.sin(q * Math.PI) * .08), w = 232, h = 178; c.save(); c.globalAlpha = a * q; c.translate(x, y); c.scale(s, s); c.fillStyle = '#1a0206a0'; round(-w / 2 + 2, -h / 2 + 6, w, h, 18); c.fill(); const gr = c.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#d32a2c'); gr.addColorStop(1, '#8a0f15'); c.fillStyle = gr; round(-w / 2, -h / 2, w, h, 18); c.fill(); c.strokeStyle = '#f7cf73'; c.lineWidth = 3; round(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14); c.stroke();
      const im = ART[card.im], z = Math.min(86, 86 * im.width / im.height); fx.lit(GOLD, 0, -36, 150, .5); c.drawImage(im, -z / 2, -36 - z * im.height / im.width / 2, z, z * im.height / im.width); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffeec2'; let f = 19; c.font = `900 ${f}px "Noto Serif TC",serif`; while (c.measureText(card.a).width > w - 26 && f > 11) c.font = `900 ${--f}px "Noto Serif TC",serif`; c.fillText(card.a, 0, 28); if (card.b) { c.fillStyle = card.bad ? '#ffc3b6' : '#ffd23f'; c.font = '900 27px "Noto Serif TC",serif'; c.fillText(card.b, 0, 59); } c.restore();
    } else if (dice && !dice.gone) { const p = Math.min(1, dice.t / dice.dur), e = 1 - (1 - p) ** 3; fx.lit(GOLD, x, y, 240, .35); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, sp = dice.n ? (1 - e) * 13 * s : dice.t * 13 * s, jump = dice.n ? Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 80 : 30 + Math.sin(dice.t * 17 + i) * 16; drawDie(c, x + s * 42, y - jump, 27, dice.n ? dice.n[i] : 1 + (Math.floor(dice.t * 14 + i * 3) % 6), .5 * s + (1 - e) * 4 * s, sp, jump); } }
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high'; c.fillStyle = '#0a1238'; c.fillRect(0, 0, W, H); c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5);
    const m = ART.map, z = cam.z; c.save(); c.translate(W / 2, midY()); c.scale(z, z); c.translate(-cam.x, -cam.y);
    const far = z < .7; if (far) { c.fillStyle = '#f0c063'; round(-9, -9, MW + 18, MH + 18, 34); c.fill(); c.save(); round(0, 0, MW, MH, 26); c.clip(); } c.drawImage(m, 0, 0, MW, MH); if (far) c.restore();
    const see = (x, y) => { const a = sx(x), b = sy(y); return a > -90 * z && a < W + 90 * z && b > -40 && b < H + 130 * z; }, list = [];
    for (let i = 0; i < N; i++) { const p = SPOT[i]; if (see(p.x, p.y) || see(p.bx, p.by)) drawBeads(i); if (see(p.x, p.y)) drawStone(i); if (see(p.bx, p.by)) list.push([p.up ? p.y - 5 : p.by, () => { drawThing(i); drawSign(i); }]); }
    if (see(...spot(S.beast))) { const [x, y] = spot(S.beast), e = keep('beast', () => bake(72, 72, q => q.drawImage(ART.beast, 0, 0, 72, 72 * ART.beast.height / ART.beast.width))), b = Math.abs(Math.sin(t * 2.4)) * 5; list.push([y + 1, () => { fx.lit(WARM, x, y - 20, 150, .35); stamp(e, x - 36, y - 62 - b); }]); }
    if (!far) for (const n in walkers) { const w = walkers[n]; if (see(w.x, w.y)) list.push([w.y, () => drawWalker(w)]); } if (!far) list.push([me.y + 6, drawMe]); list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    if (far) { const d = (p, x, y, r) => { if (!p) return; c.drawImage(p, x - r, y - r * 1.5, r * 2, r * 2); }; for (const w of Object.values(walkers).sort((a, b) => a.y - b.y)) d(pins[w.n], w.x + w.ox * .9, w.y, 12 / z); if (me.at >= 0) { fx.lit(GOLD, me.x, me.y - 10, 90 / z, .8); d(pins[cloud.me], me.x, me.y, 17 / z); } }
    c.restore();
    const gr = c.createLinearGradient(0, 0, 0, far ? 96 : 175); gr.addColorStop(0, '#150a30f0'); gr.addColorStop(.72, '#150a30b0'); gr.addColorStop(1, '#150a3000'); c.fillStyle = gr; c.fillRect(0, 0, W, 175); const g2 = c.createLinearGradient(0, H - 200, 0, H); g2.addColorStop(0, '#2a051000'); g2.addColorStop(1, '#2a0510e0'); c.fillStyle = g2; c.fillRect(0, H - 200, W, 200);
    fx.drawWorks(); drawTop(); fx.drawParts(); fx.drawTexts(); c.restore();
  }
  function frame(q) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; t += dt; fx.update(dt); if (dice) dice.t += dt; if (card && (card.t += dt) > card.life) card = null; shown += (cash - shown) * Math.min(1, dt * 7); if (Math.abs(cash - shown) < 1) shown = cash; g.score = Math.round(shown); hooks.frame?.(g, S); crowd(dt);
    cam.z += ((cam.all ? fit() : 1) - cam.z) * Math.min(1, dt * 8); const w = cam.follow === 'me' ? me : walkers[cam.follow], e = Math.min(1, dt * 7);
    if (!drag) { if (w) { cam.x += (w.x - cam.x) * e; cam.y += (w.y - 20 - cam.y) * e; } else if (cam.to) { cam.x += (cam.to[0] - cam.x) * e; cam.y += (cam.to[1] - cam.y) * e; } else { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const f = Math.exp(-4 * dt); cam.vx *= f; cam.vy *= f; } } clampCam(); draw();
  }

  /* ───── 下方操作列 ───── */
  const rate = i => fmt(TILES[i].p * priceAt({ season: S.season.id }, now()));
  function bar() {
    if (dead) return; const y = S.you, D = $('deal'), R = $('roll'), i = pick >= 0 ? pick : y?.pos ?? 0, T = TILES[i], q = S.tiles[i], own = q?.o === cloud.me && !!q; let act = '', a = T.n, b = '', im = T.k === 'shop' ? q ? `s${T.g}${q.lv}` : 'empty' : T.k;
    const st = { season: S.season.id, tiles: S.tiles, players: {} };
    strip(); if (who) { const r = (S.rows || []).find(r => r.name === who), p = S.people.find(p => p.n === who); if (p) { D.innerHTML = `<span class="face"><img src="${esc(FACE[who] || ghostFace)}" alt="" onerror="this.onerror=null;this.src='${ghostFace}'"></span><div><b>${esc(who)}</b><small>目前在<em>${TILES[p.pos].n}</em>${r ? `・繞 ${r.laps} 圈・擲 ${r.plays} 次<br>身家 ${fmt(r.net)}・${r.shops} 間店` : ''}</small></div>`; } else who = ''; }
    if (T.k === 'shop') {
      a = `${T.n}<i style="background:${HUE[T.g]}">${GROUPS[T.g]}</i>`; const set = q ? setOf(st, i) : 1; b = q ? `${own ? '你' : esc(q.o)}的${LV[q.lv - 1]}・過路費 <em>${fmt(tollOf(st, i))}</em>${set > 1 ? `（同行 ×${set}）` : ''}<br>租約剩 ${left(q.end)}` : `空店面・開店 ${rate(i)}<br>過路費 ${fmt(TILES[i].p * priceAt(st, now()) * RATE[0])} 起，租期兩天`;
      if (y && y.can && i === y.pos && !S.season.over) { const d = deal(st, cloud.me, i, now()), poor = d && d.cost > y.cash; if (d?.k === 'safe') b += `・${left(d.until)}後可頂讓`; else if (d?.k === 'full') b += `・你已經有 ${MAX_SHOPS} 間店`; else if (d) act = `<button type="button" class="btn gold" data-buy="${d.cost}" ${poor ? 'disabled' : ''}><span>${{ buy: '開店', up: '擴建', take: '頂讓' }[d.k]} ${fmt(d.cost)}</span></button>`; else if (own) b += '・已經蓋到最大'; }
    } else b = { gate: `經過就領過年獎金 ${fmt(SALARY * priceAt(st, now()))}`, shrine: '每天第一次來，多一次骰子', cave: '被咬走一點現金，有鞭炮就沒事', pool: '停在這裡整盆抱走', red: '拆紅包：錢、鞭炮，還能向首富討', lot: '抽籤：上籤擴建，下籤破財' }[T.k];
    if (!who) D.innerHTML = `<img src="art/rich/${im}.webp?v=1" alt=""><div><b>${a}</b><small>${b}</small></div>${act}`;
    R.disabled = busy || (!!y && y.rolls < 1) || (S.season.over && !y?.prize); R.innerHTML = !y ? '<span>登入後一起玩</span><small>現在先看看大家的棋盤</small>' : S.season.over ? y.prize ? `<span>領結算獎勵 ${fmt(y.prize)}</span>` : `<span>結算第 ${y.place || '-'} 名</span>` : y.rolls > 0 ? `<span>擲骰子</span><small>還有 ${y.rolls} 次</small>` : '<span>明天再來</span><small>每天 5 次，最多存 10 次</small>';
  }
  /* 上面那排同事：照身家排，點了就跳過去看 */
  const FACE = {}; let stripKey = '';
  function strip() {
    const l = [...(S.you ? [cloud.me] : []), ...S.people.map(p => p.n).filter(n => n !== cloud.me)], key = l.join() + '|' + who + '|' + cam.follow + Object.keys(FACE).length + S.people.map(p => p.pos); $('mates').hidden = !l.length; $('ticker').innerHTML = tick(); if (key === stripKey) return; stripKey = key;
    const miss = l.filter(n => !(n in FACE)); if (miss.length) faces(miss).then(f => { Object.assign(FACE, f); if (!dead) { stripKey = ''; strip(); } });
    const keep = $('mates').scrollLeft; $('mates').innerHTML = l.map(n => { const p = S.people.find(p => p.n === n); return `<button type="button" data-n="${esc(n)}" class="${n === (who || (cam.follow === 'me' ? cloud.me : '')) ? 'on' : ''}"><span class="face"><img src="${esc(FACE[n] || ghostFace)}" alt="" onerror="this.onerror=null;this.src='${ghostFace}'"></span><i>${n === cloud.me ? '我' : esc(n)}</i><u>${p ? TILES[p.pos].n : ''}</u></button>`; }).join(''); $('mates').scrollLeft = keep;
  }
  const tick = () => { const s = S.season, e = S.log.filter(e => line(e)).slice(-1)[0]; return `<b>${s.over ? '這一季已經結算' : `${s.trial ? '試玩・正式開局' : '除夕結算'}還有 ${left(s.end)}`}</b>${e ? `<span>${line(e, cloud.me)}</span>` : ''}`; };
  function see(n) { pick = -1; play('tap'); if (n === cloud.me) { who = ''; home(); } else { who = n; cam.follow = n; cam.to = null; cam.all = false; $('game').classList.remove('far'); } bar(); }
  const back = () => { tolls = {}; if (S.you) { cash = S.you.cash; if (!busy) { if (me.at < 0) home(); put(S.you.pos); } } hooks.state?.(S); bar(); };
  const take = j => { if (!j.tiles) return false; S = j; return true; };
  /** 走到下一站：沿著彎路走；ride＝直接飛過去 */
  async function step(i, ms = 270, ride = false) { const s0 = me.at, x0 = me.x, y0 = me.y, [x1, y1] = spot(i), t0 = performance.now(); while (!dead) { const p = Math.min(1, (performance.now() - t0) / ms), [x, y] = ride ? [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p] : along(s0 + p); if (Math.hypot(x - me.x, y - me.y) > .5) me.face = faceTo(x - me.x, y - me.y); me.x = x; me.y = y; me.hop = p; if (p === 1) break; await new Promise(requestAnimationFrame); } me.hop = 0; me.at = i; }
  const tell = async (im, a, v = 0, o = {}) => { card = { im, a, b: o.b || (v ? (v > 0 ? '+' : '－') + fmt(Math.abs(v)) : ''), bad: v < 0, t: 0, life: 1.65 }; cash += v; play(o.s || (v < 0 ? 'lose' : v ? 'gold' : 'charm')); if (v > 0) fx.burst(sx(me.x), sy(me.y), 18, { v: 230 }); if (v < 0) navigator.vibrate?.(35); await wait(1500); };
  async function show(ev) {
    for (const e of ev) {
      if (dead) return;
      if (e.k === 'move') { dice.n = e.d; dice.t = 0; dice.dur = .75; await wait(820); play('land'); if (e.double) { fx.say(W / 2, midY() - 118, '同點！多擲一次', { size: 25, big: 1, life: 1.2 }); play('charm'); } await wait(260); const n = (e.to - e.from + N) % N; dice.gone = 1; for (let i = 1; i <= n && !dead; i++) { await step((e.from + i) % N); play('drop', i % 11); navigator.vibrate?.(5); if ((e.from + i) % N === 0) { const s = ev.find(q => q.k === 'salary'); if (s) { cash += s.v; fx.say(sx(me.x), sy(me.y) - 50, `過年獎金 +${fmt(s.v)}`, { size: 22, life: 1.4 }); play('gold'); fx.burst(sx(me.x), sy(me.y), 20); } } } dice = null; me.face = 0; }
      else if (e.k === 'toll') await tell(S.tiles[me.at] ? `s${TILES[me.at].g}${S.tiles[me.at].lv}` : 'gate', `付給${e.o}${e.cut ? '（算你便宜）' : '過路費'}`, -e.v);
      else if (e.k === 'free') await tell('beast', `年獸擋在門口，${e.o}收不到錢`);
      else if (e.k === 'beast') { fx.shake = 14; await tell('beast', '年獸撲上來搶錢', -e.v, { s: 'roar' }); }
      else if (e.k === 'cave') { fx.shake = 10; await tell('cave', '闖進年獸洞', -e.v, { s: 'roar' }); }
      else if (e.k === 'guard') { fx.boom(sx(me.x), sy(me.y) - 20); await tell('cracker', '鞭炮把年獸嚇跑了', 0, { s: 'cracker' }); }
      else if (e.k === 'pool') { fx.flash = .3; for (let i = 0; i < 4; i++) fx.boom(rnd(70, 320), rnd(150, 420)); await tell('pool', '聚寶盆整盆抱走', e.v, { s: 'fever' }); }
      else if (e.k === 'bless') await tell('shrine', '土地公保佑', 0, { b: '多擲一次' });
      else if (e.k === 'gain') await tell({ shrine: 'shrine', lot: 'lot' }[e.id] || 'red', { shrine: '添香油，土地公回禮', lot: '中籤：小財進門', big: '老闆的大紅包' }[e.id] || '拆開紅包', e.v);
      else if (e.k === 'item') await tell('cracker', '拿到一串鞭炮', 0, { b: '能擋年獸一次' });
      else if (e.k === 'rob') await tell('red', `向首富${e.o}討紅包`, e.v);
      else if (e.k === 'gift') await tell('red', e.to.length ? `發紅包給${e.to.join('、')}` : '想發紅包，可是沒有人在', -e.v);
      else if (e.k === 'grow') await tell('lot', `上上籤：${TILES[e.i].n}店免費擴建`, 0, { s: 'saved' });
      else if (e.k === 'again') await tell('lot', '上籤：手氣正旺', 0, { b: '多擲一次' });
      else if (e.k === 'fix') await tell('lot', '下籤：屋頂漏水要修', -e.v);
      else if (e.k === 'ride' || e.k === 'chase') { await tell(e.k === 'ride' ? 'gate' : 'beast', e.k === 'ride' ? `坐花轎到${TILES[e.to].n}` : '下下籤：被年獸追進洞裡', 0, { s: e.k === 'ride' ? 'charm' : 'growl' }); await step(e.to, 900, true); }
    }
  }
  async function roll() {
    if (busy || dead) return; const y = S.you; if (!y) return hooks.login?.();
    if (S.season.over) { if (!y.prize) return; busy = true; const j = await call('rich', 'claim'); busy = false; if (dead) return; take(j); hooks.toast(j.ok ? j.gold?.awarded ? `遊戲幣 +${fmt(j.gold.awarded)}` : '今天的遊戲幣已領滿，明天再來領' : j.error || '沒有領到，請再試一次'); return back(); }
    if (y.rolls < 1) return; busy = true; pick = -1; who = ''; home(); card = null; dice = { t: 0, dur: 9, n: null }; play('shuffle'); bar(); const [j] = await Promise.all([call('rich', 'roll', { seq: y.seq + 1 }), wait(650)]); if (dead) return;
    if (!j.ok) { dice = null; busy = false; take(j); hooks.toast(j.error || '骰子掉到桌下了，請再試一次'); return back(); }
    const next = j, old = S; S = { ...next, log: old.log, tiles: old.tiles, people: old.people, pool: old.pool, beast: old.beast, you: { ...next.you, can: false } }; await show(j.ev); if (dead) return; take(next); busy = false; dice = null; back(); if (j.gold?.awarded) fx.say(W / 2, midY() - 165, `遊戲幣 +${j.gold.awarded}`, { size: 19, life: 1.6 });
  }
  async function buy(cost) {
    if (busy || dead) return; busy = true; const i = S.you.pos, was = S.tiles[i]; bar(); const j = await call('rich', 'buy', { i, cost }); busy = false; if (dead) return; take(j); if (!j.ok) hooks.toast(j.error || '沒有買成，請再試一次');
    else { who = ''; home(); const x = sx(SPOT[i].bx), y = sy(SPOT[i].by); fx.burst(x, y - 30, 34, { v: 300 }); fx.ring(x, y, 70); fx.boom(x, y - 60); fx.say(W / 2, midY() - 130, { buy: '開張大吉！', up: '擴建完成！', take: `頂下${was?.o || ''}的店！` }[j.deal.k], { size: 32, big: 1, life: 1.5 }); play('saved'); play('cracker'); navigator.vibrate?.(30); } back();
  }
  /** 看看大家做了什麼；隔天開著沒關也要補骰子 */
  async function look() { if (busy || dead || paused || document.hidden) return; const day = x => Math.floor((x + 8 * 3600000) / 86400000), j = await call('rich', S.you && day(S.now) !== day(now()) ? 'open' : 'board'); if (busy || dead || !take(j)) return; back(); }
  /* 手指：滑動看地圖，輕點看店或看人 */
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  function down(e) { if (paused) return; const [x, y] = at(e); drag = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), moved: false }; cam.vx = cam.vy = 0; try { canvas.setPointerCapture(e.pointerId); } catch (e) {} }
  function move(e) { if (!drag || e.pointerId !== drag.id) return; const [x, y] = at(e); if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 7) return; if (!drag.moved) { drag.moved = true; cam.follow = ''; cam.to = null; drag.x = x; drag.y = y; drag.t = performance.now(); stripKey = ''; strip(); return; } const n = performance.now(), dt = Math.max(.008, (n - drag.t) / 1000), dx = (drag.x - x) / cam.z, dy = (drag.y - y) / cam.z; cam.x += dx; cam.y += dy; cam.vx = cam.vx * .5 + dx / dt * .5; cam.vy = cam.vy * .5 + dy / dt * .5; drag.x = x; drag.y = y; drag.t = n; }
  function up(e) { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.moved) { if (performance.now() - d.t > 90) cam.vx = cam.vy = 0; const v = Math.hypot(cam.vx, cam.vy); if (v > 2200) { cam.vx *= 2200 / v; cam.vy *= 2200 / v; } return; } if (e.type === 'pointercancel' || busy) return; tapAt(d.x0, d.y0); }
  function tapAt(x, y) {
    const wx = (x - W / 2) / cam.z + cam.x, wy = (y - midY()) / cam.z + cam.y, r = cam.all ? 1.5 : 1; let hit = -1, man = '', best = 1e9;
    for (const n in walkers) { const w = walkers[n], d = Math.hypot((wx - w.x) * 1.3, wy - w.y + 20); if (d < 25 * r && d < best) { best = d; man = n; } } if (man) return see(man); best = 1e9;
    for (let i = 0; i < N; i++) { const p = SPOT[i], d = Math.min(Math.hypot(wx - p.x, (wy - p.y) * 1.4) - 34, Math.hypot(wx - p.bx, wy - p.by + 32) - (p.up ? 34 : 50)); if (d < 0 && d < best) { best = d; hit = i; } } if (hit < 0 && !cam.all) { pick = -1; who = ''; return bar(); }
    play('tap'); who = ''; pick = hit; if (cam.all) { cam.all = false; $('game').classList.remove('far'); go(...(hit < 0 ? [wx, wy] : spot(hit))); } bar();
  }
  const wheel = e => { e.preventDefault(); cam.follow = ''; cam.to = null; cam.x += e.deltaX / cam.z; cam.y += e.deltaY / cam.z; }, mate = e => { const b = e.target.closest('[data-n]'); if (b && !busy) see(b.dataset.n); }, zoom = () => { if (busy) return; play('tap'); cam.all = !cam.all; $('game').classList.toggle('far', cam.all); if (!cam.all && !cam.follow && !cam.to) home(); };
  const click = e => { const b = e.target.closest('[data-buy]'); if (b) buy(+b.dataset.buy); }, key = e => { if (e.code === 'Space' && !e.repeat && !paused && $('shade').hidden) { e.preventDefault(); roll(); } };
  const L = [[canvas, 'pointerdown', down], [canvas, 'pointermove', move], [canvas, 'pointerup', up], [canvas, 'pointercancel', up], [canvas, 'wheel', wheel, { passive: false }], [$('mates'), 'click', mate], [$('whole'), 'click', zoom], [$('deal'), 'click', click], [$('roll'), 'click', roll], [window, 'resize', size], [window, 'keydown', key], [document, 'visibilitychange', look]]; L.forEach(([a, n, f, o]) => a.addEventListener(n, f, o)); poll = setInterval(look, 25000); back(); raf = requestAnimationFrame(q => { last = q; frame(q); });
  return { g, state: () => S, busy: () => busy, roll, buy, look, cam, walkers, SPOT, sx, sy, midY, pause(v) { paused = v; if (!v) look(); }, get paused() { return false; }, stop() { dead = true; clearInterval(poll); cancelAnimationFrame(raf); L.forEach(([a, n, f]) => a.removeEventListener(n, f)); } };
}
