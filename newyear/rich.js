// 年貨大亨的畫面：全公司同一張棋盤。骰子、買賣都由雲端算（rich-rules.js 在 Worker 裡跑），這裡只播動畫和顯示最新狀態。
import { TILES, N, GROUPS, SEASONS, LEASE, MAX_SHOPS, RATE, SALARY, ITEMS, BAG, CUP, FERRY, ZONES, ZONE, SELL, HOME, KEEP, TASKS, HOME_TOP, batch, crew, heatAt, heatNext, homeKind, shopOf, owned, deal, tollOf, setOf, priceAt } from './rich-rules.js?v=20';
import { loader, W } from './fair.js?v=20';
import { atlasOf, faceImg, paint } from './who.js?v=20';
import { play } from './sound.js?v=20';
import { makeFx, GOLD, WARM, rnd, TAU } from './fx.js?v=20';
import { call, token, now, cloud } from './cloud.js?v=20';
const ART = {}, LV = ['攤車', '店面', '大樓']; export const loadRich = loader('rich', ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'store', 'cup', 'ferry', 'boat', 'box', 'pick', 'block', 'flag', 'pass', 'jf', 'jr', 'fish', 'gate', 'shrine', 'cave', 'pool', 'red', 'lot', 'empty', 'cracker', 'beast', ...[0, 1, 2, 3, 4, 5].flatMap(g => [1, 2, 3].map(l => `s${g}${l}`))], ART);
const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), wait = ms => new Promise(r => setTimeout(r, ms));
const HUE = ['#e8618c', '#e08a35', '#4fae5a', '#8d63d6', '#2ea6b8', '#e2b32c'];
export const left = (t, b = now()) => { const m = Math.max(0, Math.ceil((t - b) / 60000)); return m >= 1440 ? `${Math.floor(m / 1440)} 天${m % 1440 >= 60 ? ` ${Math.floor(m % 1440 / 60)} 小時` : ''}` : m >= 60 ? `${Math.floor(m / 60)} 小時` : `${m} 分`; };
/** 動態的一句話；me 用「你」稱呼 */
export function line(e, me = '') {
  const w = e.who === me ? '你' : esc(e.who || ''), o = e.o === me ? '你' : esc(e.o || ''), T = e.i >= 0 ? TILES[e.i].n : '';
  return { join: `${w}來到年貨大街`, buy: `${w}開了${T}攤`, up: `${w}把${T}擴建成${LV[(e.lv || 2) - 1]}`, take: `${w}頂下${o}的${T}店`, toll: `${w}付給${o} ${fmt(e.v)}`, beast: `年獸搶走${w} ${fmt(e.v)}`, pool: `${w}抱走聚寶盆 ${fmt(e.v)}`, rob: `${w}向${o}討走紅包 ${fmt(e.v)}`, big: `${w}拿到大紅包 ${fmt(e.v)}`, chest: `${w}在${T}撿到寶箱`, stop: `${w}被${o}的路障黏在${T}`, guard: `${w}趕跑年獸，領賞 ${fmt(e.v)}`, cup: `${w}連擲五個聖筊，抱走 ${fmt(e.v)}` }[e.k] || '';
}
/** 不在的時候的一句話 */
export const newsLine = e => { const w = `<b>${esc(e.who || '')}</b>`, T = e.i >= 0 ? TILES[e.i].n : ''; return { toll: [`${w} 踩到你的${T}店${e.sold ? '，順便把貨買光' : ''}`, e.v], take: [`${w} 把你的${T}店頂走了`, e.v], rob: [`${w} 向你討走紅包`, -e.v], gift: [`${w} 發紅包給你`, e.v], end: [`${T}店租約到期，退回本金`, e.v], stop: [`${w} 被你的路障黏在${T}`, 0] }[e.k] || ['', 0]; };

/* 骰子：丟進漆盤裡的立方體。世界座標 x 右、y 往前、z 往上，斜 55 度往下看；不管轉到哪個角度，最低的那個角永遠貼著盤面（或在彈跳的弧線上） */
const FACES = [[1, [0, 0, 1]], [6, [0, 0, -1]], [2, [0, 1, 0]], [5, [0, -1, 0]], [3, [1, 0, 0]], [4, [-1, 0, 0]]], PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
const rx = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)], ry = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)], rz = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
/** 把某一面轉到朝上 */
const UP_ = { 1: v => v, 6: v => rx(v, Math.PI), 2: v => rx(v, Math.PI / 2), 5: v => rx(v, -Math.PI / 2), 3: v => ry(v, -Math.PI / 2), 4: v => ry(v, Math.PI / 2) };
const SE = Math.sin(.96), CE = Math.cos(.96), CORNERS = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(d => [a, b, d])));
const hull = q => { q = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = l => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(q), ...half([...q].reverse())]; };
/** x, y：盤面上的位置；r：半邊長；hop：離盤面多高；roll：還要滾多少角度才停；dir：往哪個方向滾 */
function drawDie(c, x, y, r, n, yaw, hop, roll, dir) {
  const turn = v => rz(rx(rz(rz(UP_[n](v), yaw), -dir), roll), dir), low = -Math.min(...CORNERS.map(v => turn(v)[2])) * .94, lift = low + hop / r, P = v => { const q = turn(v); return [x + q[0] * r, y + (q[1] * SE - (q[2] + lift) * CE) * r]; };
  // 影子：把八個角照著光的方向壓到盤面上，貼著骰子底部
  const sh = hull(CORNERS.map(v => { const q = turn(v), z = q[2] + lift; return [x + (q[0] * .95 + z * .3) * r, y + (q[1] * .95 + z * .12) * SE * r]; })); c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = `rgba(30,0,6,${Math.max(.16, .5 - hop / 130)})`; c.lineWidth = 3 + hop * .12; c.beginPath(); sh.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1;
  for (const [k, f] of FACES) {
    const m = turn(f); if (m[1] * CE + m[2] * SE < .03) continue; const u = f[0] ? [0, 1, 0] : [1, 0, 0], w = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], at = (a, b) => P([0, 1, 2].map(i => f[i] + u[i] * a + w[i] * b));
    const l = Math.min(1, .62 + .38 * Math.max(0, m[2]) + .1 * Math.max(0, -m[0])), col = `rgb(${Math.round(255 * l)},${Math.round(247 * l * l ** .22)},${Math.round(228 * l * l ** .5)})`; c.fillStyle = c.strokeStyle = col; c.lineWidth = r * .3; c.beginPath(); for (const [i, [a, b]] of [[-.85, -.85], [.85, -.85], [.85, .85], [-.85, .85]].entries()) { const p = at(a, b); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.stroke(); c.fill();
    for (const [a, b] of PIPS[k]) { const o = at(a * .5, b * .5), i = at(a * .5 + .19, b * .5), j = at(a * .5, b * .5 + .19), g = k === 1 ? 1.7 : 1; c.save(); c.transform((i[0] - o[0]) * g, (i[1] - o[1]) * g, (j[0] - o[0]) * g, (j[1] - o[1]) * g, o[0], o[1]); c.fillStyle = k === 1 || k === 4 ? '#c8161d' : '#3a0d12'; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  }
}
/** 彈三下，一下比一下低，最後貼在盤上 */
const HOPS = [[0, .34, 1], [.34, .6, .42], [.6, .76, .13]], hopAt = p => { for (const [a, b, h] of HOPS) if (p < b) { const q = (p - a) / (b - a); return h * 4 * q * (1 - q); } return 0; };

/* ───── 地圖：世界 2000×3000，照 art/rich/m0～m5.webp（六塊 1000×1000，由左而右、由上而下）裡畫好的步道描出來的一圈，從下方正中央順時針繞；48 站等距，每 8 站一區 ───── */
export const MW = 2000, MH = 3000;
const PTS = [[987, 2689], [890, 2700], [800, 2669], [704, 2673], [608, 2655], [518, 2621], [449, 2552], [382, 2483], [389, 2388], [365, 2300], [289, 2239], [242, 2159], [277, 2071], [349, 2006], [393, 1922], [339, 1844], [256, 1795], [213, 1714], [272, 1637], [351, 1581], [379, 1496], [306, 1434], [237, 1370], [282, 1291], [368, 1245], [412, 1166], [345, 1099], [289, 1025], [346, 953], [426, 899], [424, 812], [344, 758], [325, 675], [409, 628], [498, 588], [514, 507], [500, 423], [587, 381], [683, 364], [780, 355], [873, 326], [970, 318], [1065, 336], [1154, 375], [1240, 420], [1335, 443], [1429, 466], [1517, 507], [1582, 579], [1657, 638], [1736, 694], [1725, 781], [1646, 838], [1604, 919], [1675, 980], [1752, 1038], [1723, 1120], [1643, 1175], [1606, 1258], [1674, 1324], [1739, 1393], [1702, 1478], [1627, 1540], [1597, 1626], [1645, 1710], [1618, 1798], [1567, 1879], [1607, 1962], [1688, 2016], [1713, 2107], [1672, 2193], [1617, 2273], [1606, 2368], [1591, 2464], [1532, 2541], [1450, 2592], [1367, 2643], [1272, 2657], [1179, 2683], [1083, 2699]];
/** 店面蓋在哪塊草坪（底部中心）；沒列的（紅包、籤詩）直接浮在站牌上 */
const PLOT = { 0: [858, 2616], 1: [644, 2561], 2: [513, 2474], 4: [526, 2369], 5: [450, 2272], 6: [366, 2156], 8: [277, 1974], 9: [450, 1844], 10: [166, 1652], 12: [647, 1549], 13: [338, 1380], 14: [199, 1265], 15: [302, 1175], 16: [394, 1030], 17: [336, 882], 19: [299, 621], 20: [435, 705], 21: [565, 480], 23: [751, 336], 24: [915, 298], 25: [1151, 341], 26: [1280, 407], 27: [1438, 442], 28: [1458, 559], 29: [1677, 594], 31: [1633, 742], 32: [1716, 925], 33: [1664, 1070], 34: [1720, 1261], 36: [1833, 1366], 37: [1705, 1616], 38: [1285, 1767], 40: [1516, 2031], 41: [1673, 1925], 42: [1606, 2131], 44: [1473, 2358], 45: [1451, 2471], 46: [1302, 2546], 47: [1104, 2605] };
/** 看全圖時區名放哪 */
const ZC = [[640, 2480], [720, 1330], [700, 660], [1360, 640], [1270, 1250], [1330, 2300]];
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
  const cam = { x: me.at >= 0 ? me.x : MW / 2, y: me.at >= 0 ? me.y : 2600, z: 1, vx: 0, vy: 0, to: null, follow: me.at >= 0 ? 'me' : '', all: false }; let drag = null;
  const midY = () => (H - 60) / 2, fit = () => Math.min(W / MW, (H - 268) / MH), sx = x => (x - cam.x) * cam.z + W / 2, sy = y => (y - cam.y) * cam.z + midY();
  function clampCam() { const hw = W / 2 / cam.z, up = (midY() - (cam.all ? 84 : 142)) / cam.z, dn = (H - 178 - midY()) / cam.z, lim = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); cam.x = lim(cam.x, hw, MW - hw); cam.y = lim(cam.y, up, MH - dn); }
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k = canvas.width / W; H = canvas.height / k; }
  size(); clampCam();
  const go = (x, y) => { cam.to = [x, y]; cam.follow = ''; cam.vx = cam.vy = 0; }, home = () => { cam.follow = me.at >= 0 ? 'me' : ''; cam.to = null; cam.all = false; $('game').classList.remove('far'); };
  /* 同事：頭像（店主標記）和整個人（站在路上） */
  function load(n) { if (n in pins) return; pins[n] = null; atlasOf(n).then(im => { const a = im.height, z = document.createElement('canvas'); z.width = z.height = 72; const q = z.getContext('2d'); q.fillStyle = '#ffe9bd'; q.beginPath(); q.arc(36, 36, 33, 0, TAU); q.fill(); q.save(); q.clip(); q.imageSmoothingQuality = 'high'; q.drawImage(im, a * .24, a * .06, a * .52, a * .52, 3, 3, 66, 66); q.restore(); q.strokeStyle = n === cloud.me ? '#ffd23f' : '#7c1218'; q.lineWidth = 6; q.stroke(); pins[n] = z; bodies[n] = im; }).catch(() => {}); }
  /** 同事換位置就沿路一站一站走過去；同一站的人左右排開 */
  function crowd(dt) {
    const here = {}; for (const p of S.people) { load(p.n); if (p.n === cloud.me) continue; const w = walkers[p.n] ||= { n: p.n, s: p.pos, to: p.pos, ox: 0, oy: 0, face: 0 }; if (p.pos !== w.to) { w.to = p.pos; } const gap = ((w.to - w.s) % N + N) % N; w.go = gap > .002 && gap < N - .002; if (w.go) w.s += Math.min(gap, dt * 1.5); else w.s = w.to; (here[p.pos] ||= []).push(w); }
    for (const n in walkers) if (!S.people.some(p => p.n === n)) delete walkers[n];
    for (const i in here) here[i].forEach((w, j) => { const q = j + 1, x = (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 19 % 46, y = (q % 3 - 1) * 9; w.ox += (x - w.ox) * Math.min(1, dt * 5); w.oy += (y - w.oy) * Math.min(1, dt * 5); });
    for (const n in walkers) { const w = walkers[n], [x, y] = along(w.s); if (w.go) { const [x2, y2] = along(w.s + .06); w.face = faceTo(x2 - x, y2 - y); } else w.face = 0; w.x = x + w.ox; w.y = y + w.oy; }
  }
  function round(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  const colOf = T => T.k === 'shop' ? HUE[T.g] : { gate: '#d0302a', shrine: '#d0302a', cave: '#7a62a6', pool: '#e0a12a', red: '#e0383c', lot: '#c17a2a', store: '#3f8f6b', cup: '#b8433a', ferry: '#2f7fa8' }[T.k];
  /* 路上的站牌：每一站一塊圓石，中間是同行的顏色 */
  const bead = bake(12, 12, q => { q.drawImage(GOLD, 0, 0, 12, 12); q.fillStyle = '#fff0b8'; q.beginPath(); q.arc(6, 6, 2, 0, TAU); q.fill(); });
  function drawBeads(i) { const p = SPOT[i]; if (p.up) return; const dx = p.bx - p.x, dy = p.by - 6 - p.y, l = Math.hypot(dx, dy), n = Math.floor(l / 15); for (let j = 2; j < n; j++) { const q = j / n, w = Math.sin(t * 3 - j * .7 + i); c.globalAlpha = .62 + .38 * w; stamp(bead, p.x + dx * q - 6, p.y + dy * q - 6); } c.globalAlpha = 1; }
  const kept = {}, keep = (k, f) => kept[k] ||= f(), stamp = (e, x, y) => c.drawImage(e, x, y, e.w, e.h);
  function drawStone(i) {
    const { x, y } = SPOT[i], q = S.tiles[i], T = TILES[i], on = pick === i, col = colOf(T); stamp(keep(`o${col}${!!q?.mine}`, () => stone(col, q?.mine)), x - 42, y - 28);
    if (hot(i)) fx.lit(GOLD, x, y, 120, .3 + .2 * Math.sin(t * 3 + i));
    if (aim && aimOk(i)) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; const b = 36 + (t * 26 + i * 4) % 14; c.globalAlpha = 1 - (b - 36) / 14; c.beginPath(); c.ellipse(x, y + 1, b, b * .62, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (on) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; const b = 38 + Math.sin(t * 5) * 2; c.beginPath(); c.ellipse(x, y + 1, b, b * .62, 0, 0, TAU); c.stroke(); }
  }
  function drawThing(i) {
    const { bx: x, up } = SPOT[i], T = TILES[i], q = S.tiles[i], shop = T.k === 'shop', y = up ? SPOT[i].y - 14 : SPOT[i].by, id = shop ? q ? `s${T.g}${q.lv}` : 'empty' : T.k, z = shop ? q ? [0, 104, 116, 124][q.lv] : 72 : { red: 50, lot: 38, pool: 114, shrine: 110, cave: 134, gate: 150, store: 122, cup: 118, ferry: 124 }[T.k] || 110, e = keep(id, () => house(ART[id], z, q || !shop));
    stamp(e, x - e.w / 2, y - e.h + 16 + (up ? Math.sin(t * 2.4 + i) * 3 : 0)); if (T.k === 'pool') fx.lit(GOLD, x, y - 50, 160, .25 + .13 * Math.sin(t * 3));
    if (q?.flag) { const e = prop('flag', 34); stamp(e, x - z / 2 - 24, y - e.h + 12 + Math.sin(t * 3) * 1.5); }
    if (q) { if (pins[q.o]) c.drawImage(pins[q.o], x + z / 2 - 20, y - e.h + 24, 30, 30); else load(q.o); }
  }
  /** 路上的小東西：寶箱（會跳）、路障 */
  const prop = (id, z) => keep('p' + id, () => house(ART[id], z, id === 'box'));
  function drawBox(i) { const { x, y } = SPOT[i], e = prop('box', 48), b = Math.abs(Math.sin(t * 2.8 + i)) * 7; fx.lit(GOLD, x, y - 16, 130, .45 + .15 * Math.sin(t * 4)); stamp(e, x - e.w / 2, y - e.h + 18 - b); }
  function drawBlock(i) { const { x, y } = SPOT[i], e = prop('block', 54); stamp(e, x - e.w / 2, y - e.h + 24); }
  function drawSign(i) {
    const { bx: x, by: y } = SPOT[i], T = TILES[i], q = S.tiles[i], a = T.n, b = T.k === 'pool' ? fmt(S.pool) : q ? fmt(tolls[i] ||= tollOf({ season: S.season.id, tiles: S.tiles }, i, now())) : '';
    const e = keep(`n${a}|${b}|${hot(i) && !!q}`, () => { c.font = '700 13px "Noto Sans TC",sans-serif'; const wa = c.measureText(a).width, wb = b ? c.measureText(b).width + 6 : 0, w = wa + wb + 16; return bake(w + 6, 26, g => { g.font = '700 13px "Noto Sans TC",sans-serif'; g.fillStyle = '#5c0d13f0'; g.beginPath(); g.roundRect(3, 3, w, 20, 10); g.fill(); g.strokeStyle = colOf(T); g.lineWidth = 2; g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#fff3d3'; g.fillText(a, 11, 13.5); if (b) { g.fillStyle = hot(i) || q?.flag ? '#ff9f6b' : '#ffd23f'; g.fillText(b, 17 + wa, 13.5); } }); }); stamp(e, x - e.w / 2, y - 1);
  }
  const hot = i => Math.floor(i / ZONE) === S.fair;
  let tolls = {};
  function drawWalker(w) {
    if (!bodies[w.n]) return; const z = 50, im = bodies[w.n], f = Math.min(w.face, Math.round(im.width / im.height) - 1), hop = w.go ? Math.abs(Math.sin(t * 9)) * 5 : 0; stamp(keep(`b${w.n}|${f}`, () => bake(z, z + 6, q => { const a = im.height; q.fillStyle = '#1a020866'; q.beginPath(); q.ellipse(z / 2, z - 4, 12, 4.5, 0, 0, TAU); q.fill(); q.drawImage(im, f * a, 0, a, a, 0, 0, z, z); })), w.x - z / 2, w.y - z + 5 - hop);
    if (who === w.n || w.go || cam.follow === w.n) tag(w.n, w.x, w.y - z - 1 - hop, '#fff3d3');
  }
  function tag(s, x, y, col) { c.font = '700 12px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width + 14; c.fillStyle = '#2a0a10d8'; round(x - w / 2, y - 9, w, 18, 9); c.fill(); c.fillStyle = col; c.fillText(s, x, y + .5); }
  /** 全圖上的區名 */
  function label(n, x, y, u, fair) { const a = fair ? n + '・廟會' : n; c.font = `900 ${15 * u}px "Noto Serif TC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(a).width + 20 * u; c.fillStyle = fair ? '#c8262bf0' : '#2a0a10d8'; round(x - w / 2, y - 13 * u, w, 26 * u, 13 * u); c.fill(); c.strokeStyle = '#f0c063'; c.lineWidth = 1.5 * u; c.stroke(); c.fillStyle = '#ffeec2'; c.fillText(a, x, y + u); }
  function drawMe() {
    if (me.at < 0 || !atlas) return; if (me.boat) { const e = prop('boat', 150), b = Math.sin(t * 3) * 2.5, d = me.boat; c.save(); c.translate(me.x, me.y); c.scale(d, 1); stamp(e, -e.w / 2 - 34, 40 - e.h + b); c.restore(); } const a = atlas.height, z = 68, f = Math.min(me.face, Math.round(atlas.width / a) - 1), y = me.y - Math.sin(me.hop * Math.PI) * 24; c.fillStyle = '#1a02086c'; c.beginPath(); c.ellipse(me.x, me.y + 1, 17, 6, 0, 0, TAU); c.fill(); fx.lit(GOLD, me.x, me.y - 14, 110, .28 + .1 * Math.sin(t * 4)); stamp(keep('me' + f, () => bake(z, z, q => q.drawImage(atlas, f * a, 0, a, a, 0, 0, z, z))), me.x - z / 2, y - z + 7);
    if (!busy) { const b = Math.sin(t * 5) * 2, u = y - z - 4 + b; c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a1511'; c.lineWidth = 2; c.beginPath(); c.moveTo(me.x - 8, u - 6); c.lineTo(me.x + 8, u - 6); c.lineTo(me.x, u + 4); c.closePath(); c.stroke(); c.fill(); }
  }
  /* 固定在畫面上的東西：骰子、事件卡 */
  function drawTop() {
    const x = W / 2, y = midY() - 40;
    if (card) {
      const q = Math.min(1, card.t / .22), a = card.t > card.life - .25 ? Math.max(0, (card.life - card.t) / .25) : 1, s = (.7 + .3 * q + Math.sin(q * Math.PI) * .08), w = 232, h = 178; c.save(); c.globalAlpha = a * q; c.translate(x, y); c.scale(s, s); c.fillStyle = '#1a0206a0'; round(-w / 2 + 2, -h / 2 + 6, w, h, 18); c.fill(); const gr = c.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#d32a2c'); gr.addColorStop(1, '#8a0f15'); c.fillStyle = gr; round(-w / 2, -h / 2, w, h, 18); c.fill(); c.strokeStyle = '#f7cf73'; c.lineWidth = 3; round(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 14); c.stroke();
      const im = ART[card.im], z = Math.min(86, 86 * im.width / im.height); fx.lit(GOLD, 0, -36, 150, .5); c.drawImage(im, -z / 2, -36 - z * im.height / im.width / 2, z, z * im.height / im.width); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffeec2'; let f = 19; c.font = `900 ${f}px "Noto Serif TC",serif`; while (c.measureText(card.a).width > w - 26 && f > 11) c.font = `900 ${--f}px "Noto Serif TC",serif`; c.fillText(card.a, 0, 28); if (card.b) { c.fillStyle = card.bad ? '#ffc3b6' : '#ffd23f'; c.font = '900 27px "Noto Serif TC",serif'; c.fillText(card.b, 0, 59); } c.restore();
    } else if (dice && !dice.gone) {
      const q = Math.min(1, (dice.age || 0) / .18), out = dice.bye ? Math.max(0, 1 - dice.bye / .2) : 1; c.save(); c.globalAlpha = q * out; c.translate(x, y); const s = .8 + .2 * q; c.scale(s, s); fx.lit(GOLD, 0, 0, 330, .4); stamp(keep('tray', tray), -130, -112); if (dice.cup) drawCup(); else drawDice(); c.restore();
      if (dice.sum && !dice.bye) { c.font = '900 24px "Noto Serif TC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const a = Math.min(1, dice.sumT / .16), w = c.measureText(dice.sum).width + 34; c.save(); c.globalAlpha = a; c.translate(x, y + 118); c.scale(.7 + .3 * a, .7 + .3 * a); c.fillStyle = '#8a0f15'; round(-w / 2, -20, w, 40, 20); c.fill(); c.strokeStyle = '#f7cf73'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ffeec2'; c.fillText(dice.sum, 0, 1.5); c.restore(); }
    }
  }
  /** 漆盤：金邊、紅底，有一點深度，骰子就落在這個面上 */
  const tray = () => bake(260, 224, q => {
    const E = (y, r, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(130, y, r, r * SE, 0, 0, TAU); q.fill(); }, G = (a, b, y0 = 10, y1 = 200) => { const g = q.createLinearGradient(40, y0, 200, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    E(118, 124, '#14000666'); E(112, 122, '#5a2c08'); E(107, 122, G('#fff0b4', '#b87a22')); E(107, 115, G('#7c0d14', '#c4262a')); E(110, 106, G('#8f1118', '#5c070d')); const g = q.createRadialGradient(118, 92, 10, 130, 110, 104); g.addColorStop(0, '#d8353a'); g.addColorStop(.6, '#b01c22'); g.addColorStop(1, '#7d0d14'); E(112, 101, g);
    q.strokeStyle = '#f0c06370'; q.lineWidth = 1.6; for (const r of [92, 87]) { q.beginPath(); q.ellipse(130, 112, r, r * SE, 0, 0, TAU); q.stroke(); }
    q.save(); q.translate(130, 112); q.scale(1, SE); q.strokeStyle = '#f0c06340'; q.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; q.beginPath(); q.arc(Math.cos(a) * 25, Math.sin(a) * 25, 19, 0, TAU); q.stroke(); } q.restore();
  });
  /** 等雲端回覆時在盤裡一直滾，結果到了再彈三下停住 */
  function drawDice() {
    const f = dice.n, one = f?.length === 1, w = f ? Math.min(1, dice.t / dice.dur) : 0, still = 1 - w, a0 = dice.spin, L = (one ? [0] : [0, 1]).map(i => {
      const s = one ? 0 : i ? 1 : -1, a = a0 * 3.6 + i * Math.PI, k = still * still, X = Math.cos(a) * 46 * k + s * 44 * (1 - k), Y = Math.sin(a) * 40 * k + (one ? 0 : s * 7) * (1 - k), hop = f ? hopAt(w) * 62 : Math.abs(Math.sin(a0 * 8.5 + i * 1.3)) * 15;
      return { X, Y: Y * SE, n: f ? f[i] : 1 + (Math.floor(a0 * 1.9 + i * 2) % 6), yaw: .42 * (s || 1) + i * .5, hop, roll: f ? 9.5 * still * still * (w < .96 ? 1 : (1 - w) / .04) : a0 * 13 + i, dir: a + Math.PI / 2 };
    }); L.sort((p, q) => p.Y - q.Y).forEach(d => drawDie(c, d.X, d.Y + 10, one ? 30 : 26, d.n, d.yaw, d.hop, d.roll, d.dir));
  }
  /** 筊杯：一平一凸＝聖筊、兩平＝笑筊、兩凸＝陰筊 */
  function drawCup() {
    const r = dice.res, w = r ? Math.min(1, dice.t / dice.dur) : 0, side = r ? { yes: [1, 0], laugh: [1, 1], no: [0, 0] }[r] : null; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, hop = r ? hopAt(w) * 80 : 24 + Math.abs(Math.sin(dice.spin * 8 + i)) * 26, a = (r ? (1 - w) ** 2 * 9 : dice.spin * 11) * s + s * .45, flat = side && w > .5 ? side[i] : Math.floor(dice.spin * 9 + i) % 2, im = ART[flat ? 'jf' : 'jr'], z = 74, X = s * 38, Y = s * 6 + 4;
      c.fillStyle = `rgba(30,0,6,${.5 - hop / 260})`; c.beginPath(); c.ellipse(X + 3 + hop * .15, Y + 9, 34 - hop * .08, 19 - hop * .05, a, 0, TAU); c.fill(); c.save(); c.translate(X, Y - hop); c.rotate(a); c.drawImage(im, -z / 2, -z * im.height / im.width / 2, z, z * im.height / im.width); c.restore(); }
  }
  function draw() {
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high'; c.fillStyle = '#0a1238'; c.fillRect(0, 0, W, H); c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5);
    const z = cam.z; c.save(); c.translate(W / 2, midY()); c.scale(z, z); c.translate(-cam.x, -cam.y);
    const far = z < .7; if (far) { c.fillStyle = '#f0c063'; round(-9, -9, MW + 18, MH + 18, 34); c.fill(); c.save(); round(0, 0, MW, MH, 26); c.clip(); } for (let i = 0; i < 6; i++) { const x = i % 2 * 1000, y = (i >> 1) * 1000; if (sx(x) < W && sx(x + 1000) > 0 && sy(y) < H && sy(y + 1000) > 0) c.drawImage(ART['m' + i], x, y, 1000.5, 1000.5); } if (far) c.restore();
    const see = (x, y) => { const a = sx(x), b = sy(y); return a > -90 * z && a < W + 90 * z && b > -40 && b < H + 130 * z; }, list = [];
    for (let i = 0; i < N; i++) { const p = SPOT[i]; if (see(p.x, p.y) || see(p.bx, p.by)) drawBeads(i); if (see(p.x, p.y)) drawStone(i); if (see(p.bx, p.by)) list.push([p.up ? p.y - 5 : p.by, () => { drawThing(i); drawSign(i); }]); }
    for (const i of S.chests || []) if (see(...spot(i))) list.push([SPOT[i].y + 2, () => drawBox(i)]); for (const b of S.blocks || []) if (see(...spot(b.i))) list.push([SPOT[b.i].y + 3, () => drawBlock(b.i)]);
    if (see(...spot(S.beast))) { const [x, y] = spot(S.beast), e = keep('beast', () => bake(72, 72, q => q.drawImage(ART.beast, 0, 0, 72, 72 * ART.beast.height / ART.beast.width))), b = Math.abs(Math.sin(t * 2.4)) * 5; list.push([y + 1, () => { fx.lit(WARM, x, y - 20, 150, .35); stamp(e, x - 36, y - 62 - b); }]); }
    if (!far) for (const n in walkers) { const w = walkers[n]; if (see(w.x, w.y)) list.push([w.y, () => drawWalker(w)]); } if (!far) list.push([me.y + 6, drawMe]); list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    if (far) { const d = (p, x, y, r) => { if (!p) return; c.drawImage(p, x - r, y - r * 1.5, r * 2, r * 2); }; for (const w of Object.values(walkers).sort((a, b) => a.y - b.y)) d(pins[w.n], w.x + w.ox * .9, w.y, 12 / z); if (me.at >= 0) { fx.lit(GOLD, me.x, me.y - 10, 90 / z, .8); d(pins[cloud.me], me.x, me.y, 17 / z); } for (const i of S.chests || []) c.drawImage(ART.box, SPOT[i].x - 13 / z, SPOT[i].y - 13 / z, 26 / z, 26 / z * ART.box.height / ART.box.width); ZONES.forEach((n, i) => label(n, ...ZC[i], 1 / z, i === S.fair)); }
    c.restore();
    const gr = c.createLinearGradient(0, 0, 0, far ? 96 : 175); gr.addColorStop(0, '#150a30f0'); gr.addColorStop(.72, '#150a30b0'); gr.addColorStop(1, '#150a3000'); c.fillStyle = gr; c.fillRect(0, 0, W, 175); const g2 = c.createLinearGradient(0, H - 200, 0, H); g2.addColorStop(0, '#2a051000'); g2.addColorStop(1, '#2a0510e0'); c.fillStyle = g2; c.fillRect(0, H - 200, W, 200);
    fx.drawWorks(); drawTop(); fx.drawParts(); fx.drawTexts(); c.restore();
  }
  function frame(q) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; t += dt; fx.update(dt); if (dice) { dice.t += dt; dice.age += dt; dice.spin += dt; if (dice.sum) dice.sumT += dt; if (dice.bye) dice.bye += dt; } place(dt); if (card && (card.t += dt) > card.life) card = null; shown += (cash - shown) * Math.min(1, dt * 7); if (Math.abs(cash - shown) < 1) shown = cash; g.score = Math.round(shown); hooks.frame?.(g, S); crowd(dt);
    cam.z += ((cam.all ? fit() : 1) - cam.z) * Math.min(1, dt * 8); const w = cam.follow === 'me' ? me : walkers[cam.follow], e = Math.min(1, dt * 7);
    if (!drag) { if (w) { cam.x += (w.x - cam.x) * e; cam.y += (w.y - 20 - cam.y) * e; } else if (cam.to) { cam.x += (cam.to[0] - cam.x) * e; cam.y += (cam.to[1] - cam.y) * e; } else { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const f = Math.exp(-4 * dt); cam.vx *= f; cam.vy *= f; } } clampCam(); draw();
  }

  /* 走進哪一區就報一次區名 */
  let zone = -1, zoneT = 0; function place(dt) { if ((zoneT += dt) < .25) return; zoneT = 0; if (cam.all) return $('zone').classList.remove('on'); let b = 1e9, z = 0; for (let i = 0; i < N; i++) { const d = Math.hypot(SPOT[i].x - cam.x, SPOT[i].y - cam.y); if (d < b) { b = d; z = Math.floor(i / ZONE); } } if (z === zone) return; zone = z; const e = $('zone'); e.innerHTML = `${ZONES[z]}${z === S.fair ? '<b>今天廟會・過路費兩倍</b>' : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  /* ───── 道具 ───── */
  let aim = ''; const aimOk = i => aim === 'flag' ? !!S.tiles[i]?.mine && !S.tiles[i].flag : aim === 'block' ? i > 0 && !S.blocks.some(b => b.i === i) : false;
  function bag() { const y = S.you, B = $('bag'), l = y?.bag || []; B.hidden = !y || cam.all; B.innerHTML = Array.from({ length: BAG }, (_, i) => l[i] ? `<button type="button" data-item="${l[i]}" class="${aim === l[i] && l.indexOf(l[i]) === i ? 'on' : ''}" aria-label="${ITEMS[l[i]].n}"><img src="art/rich/${l[i]}.webp?v=1" alt=""></button>` : '<i></i>').join(''); }
  const act2 = (a, b = '') => `<span class="two">${a}${b}</span>`, small = (d, t, c = 'gold', off = false) => `<button type="button" class="btn ${c}" ${d} ${off ? 'disabled' : ''}><span>${t}</span></button>`, X = small('data-do="cancel"', '取消', 'red');
  /** 拿著道具時，操作列改成問要怎麼用 */
  function itemBar(y) {
    const T = ITEMS[aim], im = `<img src="art/rich/${aim}.webp?v=1" alt="">`, say = (t, b) => `${im}<div><b>${T.n}</b><small>${t}</small></div>${b}`;
    if (aim === 'pick') return `${im}<div class="steps"><b>${y.rolls ? '要走幾步？' : T.n}</b>${y.rolls ? `<p>${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-step="${n}">${n}</button>`).join('')}</p>` : `<small>${T.t}，要有骰子次數才能用</small>`}</div>${X}`;
    if (aim === 'pass') return say(T.t, X); if (pick >= 0 && aimOk(pick)) return say(`放在<em>${TILES[pick].n}</em>（第 ${pick} 站）`, act2(small('data-do="use"', '放這裡'), X));
    return say(aim === 'flag' ? S.tiles.some(t => t?.mine && !t.flag) ? '點一間<em>自己的店</em>，一天內過路費兩倍' : '你還沒有可以插旗的店' : '點地圖上的<em>一站</em>，下一個經過的人會被黏住', X);
  }
  /** 停在擲筊、渡船頭、雜貨鋪 */
  function stopBar(y, st) {
    const u = priceAt(st, now()), ten = v => Math.max(10, Math.round(v / 10) * 10), a = y.act;
    if (a.k === 'cup') { if (a.end) return ''; const nx = fmt(ten(CUP[a.n] * u)); return `<img src="art/rich/cup.webp?v=1" alt=""><div><b>擲筊${a.n ? `<i style="background:#b3161d">${a.n} 聖筊</i>` : ''}</b><small>${a.n ? `手上 <em>${fmt(a.v)}</em>，再一個聖筊變 ${nx}` : `擲出聖筊贏 <em>${nx}</em>，最多加碼到 ${fmt(ten(CUP.at(-1) * u))}`}<br>陰筊就全部收回</small></div>${act2(small('data-do="cup"', a.n ? '再擲' : '擲筊', 'gold', busy), a.n ? small('data-do="take"', '收下', 'red', busy) : '')}`; }
    if (a.k === 'ferry') { const c = ten(FERRY * u); return `<img src="art/rich/ferry.webp?v=1" alt=""><div><b>渡船頭</b><small>搭船到<em>對岸的${ZONES[y.pos < N / 2 ? 4 : 1]}</em><br>路上還能釣到錢或道具</small></div>${small('data-do="ferry"', `搭船 ${fmt(c)}`, 'gold', busy || y.cash < c)}`; }
    return `<div class="goods"><b>雜貨鋪<small>${y.bag.length >= BAG ? '包包滿了，先用掉一張' : '每次可以買一張道具'}</small></b><p>${Object.entries(ITEMS).map(([id, T]) => { const c = ten(T.c * u); return `<button type="button" data-shop="${id}" data-cost="${c}" ${busy || y.cash < c || y.bag.length >= BAG ? 'disabled' : ''}><img src="art/rich/${id}.webp?v=1" alt=""><u>${T.n}</u><em>${fmt(c)}</em></button>`; }).join('')}</p></div>`;
  }

  /* ───── 顧店與每日任務：從下面滑上來的一張單子 ───── */
  let sheet = '', sheetHtml = ''; const mst = t => { const m = Math.max(1, Math.ceil((t - now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} 小時${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分`; };
  const book = () => ({ season: S.season.id, tiles: S.tiles, players: { [cloud.me]: S.you } }), shops = () => S.you ? [HOME, ...owned(book(), cloud.me)] : [], done = b => b && b.end <= now();
  function shopRow(i) {
    const st = book(), t = shopOf(st, cloud.me, i), g = i === HOME ? homeKind(cloud.me) : TILES[i].g, h = heatAt(g, now()), up = crew(st, cloud.me, i), cash = S.you.cash, b = t.biz; let low;
    if (done(b)) low = `<button type="button" class="sb gold wide" data-care="collect" data-i="${i}">賣完了，收錢 ${fmt(b.v)}</button>`;
    else if (b) low = `<div class="sold"><i style="width:${Math.round(Math.min(1, (now() - b.at) / (b.end - b.at)) * 100)}%"></i><span>${SELL[b.m].n}中，${mst(b.end)}後收 ${fmt(b.v)}</span></div>`;
    else low = `<div class="sells">${SELL.map((x, m) => { const q = batch(st, cloud.me, i, m, now()); return `<button type="button" class="sb" data-care="stock" data-i="${i}" data-m="${m}" data-cost="${q.c}" data-v="${q.v}" ${cash < q.c ? 'disabled' : ''}><b>${x.n}</b><small>${x.h} 小時</small><em>賺 ${fmt(q.v - q.c)}</em></button>`; }).join('')}</div>`;
    return `<li><div class="hd"><img src="art/rich/s${g}${i === HOME ? Math.ceil(t.lv / 2) : t.lv}.webp?v=1" alt=""><div><b>${i === HOME ? '自家攤位' : TILES[i].n}<i style="background:${HUE[g]}">${GROUPS[g]}${h > 1 ? '・熱賣' : h < 1 ? '・冷清' : ''}</i></b><small>${i === HOME ? `第 ${t.lv} 級${up ? '' : '，已經最大'}・別人搶不走` : `${LV[t.lv - 1]}・過路費 ${fmt(tollOf(st, i, now()))}・租約 ${Math.max(1, Math.ceil((t.end - now()) / 3600000))} 小時`}${b ? '' : `<br>進貨本錢 ${fmt(batch(st, cloud.me, i, 0, now()).c)}`}</small></div>${up ? `<button type="button" class="sb red" data-care="build" data-i="${i}" data-cost="${up.cost}" ${cash < up.cost ? 'disabled' : ''}><b>擴建</b><small>${fmt(up.cost)}</small></button>` : ''}</div>${low}</li>`;
  }
  function sheetBody() {
    const y = S.you; if (sheet === 'task') { const got = y.tasks.filter(q => q.got).length; return `<h3>今天的任務</h3><p class="mk">完成一個領一顆骰子，三個都領完再送一張道具</p><ul>${y.tasks.map((q, j) => `<li class="task"><div><b>${q.t}</b><div class="sold"><i style="width:${q.c / q.n * 100}%"></i><span>${q.c}／${q.n}</span></div></div><button type="button" class="sb gold" data-care="reward" data-i="${j}" ${q.got || q.c < q.n ? 'disabled' : ''}>${q.got ? '領過了' : '領骰子'}</button></li>`).join('')}</ul><p class="mk">${got === TASKS.length ? '今天都完成了，明天換新的' : `已領 ${got}／${TASKS.length}，每天半夜換新任務`}</p>`; }
    const l = shops(), n = l.filter(i => done(shopOf(book(), cloud.me, i).biz)).length, hot = GROUPS.map((n, g) => [n, heatAt(g, now())]);
    return `<h3>顧店</h3><p class="mk"><span>熱賣 <b class="up">${hot.filter(q => q[1] > 1).map(q => q[0]).join('、')}</b></span><span>冷清 <b>${hot.filter(q => q[1] < 1).map(q => q[0]).join('、')}</b></span><span>${mst(heatNext(now()))}後換行情</span></p><ul>${l.map(shopRow).join('')}</ul>${n > 1 ? `<button type="button" class="sb gold wide" data-care="collect" data-i="-1">${n} 間一起收錢</button>` : l.length === 1 ? '<p class="mk">停在空店面可以開店，最多再顧 ' + MAX_SHOPS + ' 間</p>' : ''}`;
  }
  function drawSheet() {
    const y = S.you, on = !!y && !S.season.over, B = $('care'), c1 = on ? shops().filter(i => { const b = shopOf(book(), cloud.me, i).biz; return !b || done(b); }).length : 0, c2 = on ? y.tasks.filter(q => !q.got && q.c >= q.n).length : 0; $('duty').hidden = !on || cam.all;
    for (const [id, n] of [['goCare', c1], ['goTask', c2]]) { const e = $(id).querySelector('i'); if (e.textContent !== String(n || '')) e.textContent = n || ''; } if (!on) sheet = '';
    B.hidden = !sheet; if (!sheet) { sheetHtml = ''; return; } const h = sheetBody(); if (h === sheetHtml) return; const top = sheetHtml ? $('careIn').scrollTop : 0; sheetHtml = h; $('careIn').innerHTML = h; $('careIn').scrollTop = top;
  }
  const openSheet = k => { if (busy) return; play('tap'); sheet = sheet === k ? '' : k; aim = ''; who = ''; pick = -1; sheetHtml = ''; bar(); };
  async function care(d) {
    if (busy || dead) return; const op = d.care, i = +d.i, j = await send(op, op === 'stock' ? { i, m: +d.m, cost: +d.cost, v: +d.v } : op === 'build' ? { i, cost: +d.cost } : { i }); if (!j) return; busy = false; take(j); const y = Math.max(190, $('care').offsetTop * W / canvas.clientWidth - 34), big = (t, z = 26) => fx.say(W / 2, y, t, { size: z, big: 1, life: 1.2 });
    if (op === 'collect') { play('gold'); big(`收到 ${fmt(j.deal.cost)}`); fx.burst(W / 2, y, 26, { v: 260 }); } else if (op === 'stock') play('drop', 6); else if (op === 'build') { play('saved'); play('cracker'); big('擴建完成！', 30); fx.burst(W / 2, y, 30, { v: 280 }); }
    else { play('saved'); big(j.deal.id ? `骰子 +1，再送${ITEMS[j.deal.id].n}` : j.deal.v ? `骰子 +1，再送 ${fmt(j.deal.v)}` : '骰子 +1', 26); fx.burst(W / 2, y, 26, { v: 260 }); } navigator.vibrate?.(15); back();
  }
  /** 每秒看一次：貨賣完了、骰子補好了 */
  let asked = 0; function tickCare() { if (dead || paused || document.hidden || busy) return; drawSheet(); const y = S.you; if (!y || S.season.over) return; if (y.next && now() > y.next + 500 && now() - asked > 8000) { asked = now(); look(); } else if (!y.rolls) rollText(); }
  const rollText = () => { const y = S.you, h = `<span>${mst(y.next)}後補骰子</span><small>先去顧店，做任務也能拿骰子</small>`; if ($('roll').innerHTML !== h) $('roll').innerHTML = h; };

  /* ───── 下方操作列 ───── */
  const rate = i => fmt(TILES[i].p * priceAt({ season: S.season.id }, now()));
  function bar() {
    if (dead) return; const y = S.you, D = $('deal'), R = $('roll'), i = pick >= 0 ? pick : y?.pos ?? 0, T = TILES[i], q = S.tiles[i], own = q?.o === cloud.me && !!q; let act = '', a = T.n, b = '', im = T.k === 'shop' ? q ? `s${T.g}${q.lv}` : 'empty' : T.k;
    const st = { season: S.season.id, tiles: S.tiles, players: {} };
    strip(); if (who) { const r = (S.rows || []).find(r => r.name === who), p = S.people.find(p => p.n === who); if (p) { D.innerHTML = `${faceImg(who)}<div><b>${esc(who)}</b><small>目前在<em>${TILES[p.pos].n}</em>${r ? `・繞 ${r.laps} 圈・擲 ${r.plays} 次<br>身家 ${fmt(r.net)}・${r.shops} 間店` : ''}</small></div>`; paint(D); } else who = ''; }
    if (T.k === 'shop') {
      a = `${T.n}<i style="background:${HUE[T.g]}">${GROUPS[T.g]}</i>`; const set = q ? setOf(st, i) : 1, more = (q?.flag > now() ? '・招財旗 ×2' : '') + (hot(i) ? '・廟會 ×2' : ''); b = q ? `${own ? '你' : esc(q.o)}的${LV[q.lv - 1]}・過路費 <em>${fmt(tollOf(st, i, now()))}</em>${set > 1 ? `・同行 ×${set}` : ''}${more}<br>租約剩 ${left(q.end)}` : `空店面・開店 ${rate(i)}<br>過路費 ${fmt(TILES[i].p * priceAt(st, now()) * RATE[0])} 起，租期兩天`;
      if (y && y.can && i === y.pos && !S.season.over) { const d = deal(st, cloud.me, i, now()), poor = d && d.cost > y.cash; if (d?.k === 'safe') b += `・${left(d.until)}後可頂讓`; else if (d?.k === 'full') b += `・你已經有 ${MAX_SHOPS} 間店`; else if (d) act = `<button type="button" class="btn gold" data-buy="${d.cost}" ${poor ? 'disabled' : ''}><span>${{ buy: '開店', up: '擴建', take: '頂讓' }[d.k]} ${fmt(d.cost)}</span></button>`; else if (own) b += '・已經蓋到最大'; }
      if (own && !act && !S.season.over) act = small('data-do="care"', '顧店');
    } else b = { gate: `經過就領過年獎金 ${fmt(SALARY * priceAt(st, now()))}`, shrine: '每天第一次來，多一次骰子', cave: '被咬走一點現金，有鞭炮就沒事', pool: '停在這裡整盆抱走', red: '拆紅包：錢、鞭炮，還能向首富討', lot: '抽籤：上籤擴建，下籤破財', cup: '聖筊一直加碼，陰筊全部收回', ferry: '付船錢直接到對岸，還能釣魚', store: '停下來可以買一張道具' }[T.k];
    bag(); let own2 = ''; if (y && !busy && !S.season.over) { if (aim) own2 = itemBar(y); else if (y.act && pick < 0 && !who) own2 = stopBar(y, st); } if (own2) { who = ''; D.innerHTML = own2; }
    else if (!who) D.innerHTML = `<img src="art/rich/${im}.webp?v=1" alt=""><div><b>${a}</b><small>${b}</small></div>${act}`;
    $('game').style.setProperty('--lift', Math.max(0, D.offsetHeight - 58) + 'px');
    R.disabled = busy || (!!y && y.rolls < 1) || (S.season.over && !y?.prize); R.innerHTML = !y ? '<span>登入後一起玩</span><small>現在先看看大家的棋盤</small>' : S.season.over ? y.prize ? `<span>領結算獎勵 ${fmt(y.prize)}</span>` : `<span>結算第 ${y.place || '-'} 名</span>` : y.rolls > 0 ? `<span>擲骰子</span><small>還有 ${y.rolls} 次${y.next ? `・${mst(y.next)}後補一次` : `・已存滿 ${KEEP} 次`}</small>` : '';
    if (y && !S.season.over && y.rolls < 1) rollText(); drawSheet();
  }
  /* 上面那排同事：照身家排，點了就跳過去看 */
  let stripKey = '';
  function strip() {
    const l = [...(S.you ? [cloud.me] : []), ...S.people.map(p => p.n).filter(n => n !== cloud.me)], key = l.join() + '|' + who + '|' + cam.follow + S.people.map(p => p.pos); $('mates').hidden = !l.length; $('ticker').innerHTML = tick(); if (key === stripKey) return; stripKey = key;
    const keep = $('mates').scrollLeft; $('mates').innerHTML = l.map(n => { const p = S.people.find(p => p.n === n); return `<button type="button" data-n="${esc(n)}" class="${n === (who || (cam.follow === 'me' ? cloud.me : '')) ? 'on' : ''}">${faceImg(n)}<i>${n === cloud.me ? '我' : esc(n)}</i><u>${p ? TILES[p.pos].n : ''}</u></button>`; }).join(''); $('mates').scrollLeft = keep; paint($('mates'));
  }
  const tick = () => { const s = S.season, e = S.log.filter(e => line(e)).slice(-1)[0]; return `<b>${s.over ? '這一季已經結算' : `${s.trial ? '試玩・正式開局' : '除夕結算'}還有 ${left(s.end)}`}</b>${e ? `<span>${line(e, cloud.me)}</span>` : `<span>今天${ZONES[S.fair]}廟會，過路費兩倍</span>`}`; };
  function see(n) { pick = -1; play('tap'); if (n === cloud.me) { who = ''; home(); } else { who = n; cam.follow = n; cam.to = null; cam.all = false; $('game').classList.remove('far'); } bar(); }
  const back = () => { tolls = {}; if (aim && !S.you?.bag.includes(aim)) aim = ''; if (S.you) { cash = S.you.cash; if (!busy) { if (me.at < 0) home(); put(S.you.pos); } } hooks.state?.(S); bar(); };
  const take = j => { if (!j.tiles) return false; if (j.tiles.length !== N) { hooks.toast('年貨大亨更新了，請重新整理頁面'); return false; } S = j; return true; };
  /** 走到下一站：沿著彎路走；ride＝直接飛過去 */
  async function step(i, ms = 270, ride = false) { const s0 = me.at, x0 = me.x, y0 = me.y, [x1, y1] = spot(i), t0 = performance.now(); while (!dead) { const p = Math.min(1, (performance.now() - t0) / ms), [x, y] = ride ? [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p] : along(s0 + p); if (Math.hypot(x - me.x, y - me.y) > .5) me.face = faceTo(x - me.x, y - me.y); me.x = x; me.y = y; me.hop = p; if (p === 1) break; await new Promise(requestAnimationFrame); } me.hop = 0; me.at = i; }
  const tell = async (im, a, v = 0, o = {}) => { card = { im, a, b: o.b || (v ? (v > 0 ? '+' : '－') + fmt(Math.abs(v)) : ''), bad: v < 0, t: 0, life: 1.65 }; cash += v; play(o.s || (v < 0 ? 'lose' : v ? 'gold' : 'charm')); if (v > 0) fx.burst(sx(me.x), sy(me.y), 18, { v: 230 }); if (v < 0) navigator.vibrate?.(35); await wait(1500); };
  async function show(ev) {
    for (const e of ev) {
      if (dead) return;
      if (e.k === 'move') {
        dice.n = e.d; dice.t = 0; dice.dur = 1.05; for (const [, b, h] of HOPS) setTimeout(() => { if (!dead) play('land', h); }, b * 1050); await wait(1050); navigator.vibrate?.(12); const sum = e.d.reduce((a, b) => a + b); dice.sumT = 0; dice.sum = e.double ? `同點 ${sum} 步，多擲一次` : `走 ${sum} 步`; if (e.double) play('charm'); await wait(e.double ? 950 : 720); dice.bye = .01; await wait(200); dice.gone = 1;
        const L = ev.filter(q => q.at); for (let i = 1; i <= e.n && !dead; i++) {
          const at = (e.from + i) % N; await step(at, e.n > 8 ? 230 : 270); play('drop', i % 11); navigator.vibrate?.(5);
          for (const q of L) if (q.at === i) {
            if (q.k === 'salary') { cash += q.v; fx.say(sx(me.x), sy(me.y) - 50, `過年獎金 +${fmt(q.v)}`, { size: 22, life: 1.4 }); play('gold'); fx.burst(sx(me.x), sy(me.y), 20); }
            else if (q.k === 'chest') { S.chests = S.chests.filter(c => c !== at); me.face = 0; await tell('box', q.id ? `寶箱裡有${ITEMS[q.id].n}` : '撿到寶箱', q.v || 0, { b: q.id ? '收進包包' : '', s: 'saved' }); }
            else if (q.k === 'stop') { S.blocks = S.blocks.filter(b => b.i !== at); fx.shake = 8; await tell('block', `被${q.o}的糯米黏住了`, 0, { b: '停在這裡', s: 'lose' }); }
          }
        } dice = null; me.face = 0; }
      else if (e.at) continue;
      else if (e.k === 'toll') await tell(S.tiles[me.at] ? `s${TILES[me.at].g}${S.tiles[me.at].lv}` : 'gate', `付給${e.o}${e.cut ? '（算你便宜）' : '過路費'}`, -e.v);
      else if (e.k === 'pass') await tell('pass', `用掉免費券，不用付給${e.o}`, 0, { b: '免費通過' });
      else if (e.k === 'free') await tell('beast', `年獸擋在門口，${e.o}收不到錢`);
      else if (e.k === 'beast') { fx.shake = 14; await tell('beast', '年獸撲上來搶錢', -e.v, { s: 'roar' }); }
      else if (e.k === 'cave') { fx.shake = 10; await tell('cave', '闖進年獸洞', -e.v, { s: 'roar' }); }
      else if (e.k === 'guard') { fx.boom(sx(me.x), sy(me.y) - 20); await tell('cracker', e.v ? '鞭炮趕跑年獸，領賞' : '鞭炮把年獸嚇跑了', e.v || 0, { s: 'cracker' }); }
      else if (e.k === 'pool') { fx.flash = .3; for (let i = 0; i < 4; i++) fx.boom(rnd(70, 320), rnd(150, 420)); await tell('pool', '聚寶盆整盆抱走', e.v, { s: 'fever' }); }
      else if (e.k === 'bless') await tell('shrine', '土地公保佑', 0, { b: '多擲一次' });
      else if (e.k === 'gain') await tell({ shrine: 'shrine', lot: 'lot' }[e.id] || 'red', { shrine: '添香油，土地公回禮', lot: '中籤：小財進門', big: '老闆的大紅包' }[e.id] || '拆開紅包', e.v);
      else if (e.k === 'item') await tell('cracker', '拿到一串鞭炮', 0, { b: '能擋年獸一次' });
      else if (e.k === 'card') await tell(e.id || 'red', e.id ? `拿到${ITEMS[e.id].n}` : '包包滿了，換成現金', e.v || 0, { b: e.id ? '收進包包' : '' });
      else if (e.k === 'fish') await tell(e.id || 'fish', e.id ? `釣到${ITEMS[e.id].n}` : '釣到一袋錢', e.v || 0, { b: e.id ? '收進包包' : '' });
      else if (e.k === 'ferry') { cash -= e.cost; me.boat = SPOT[e.to].x > SPOT[e.from].x ? 1 : -1; play('charm'); await step(e.to, 2600, true); me.boat = false; me.face = 0; play('land'); }
      else if (e.k === 'rob') await tell('red', `向首富${e.o}討紅包`, e.v);
      else if (e.k === 'gift') await tell('red', e.to.length ? `發紅包給${e.to.join('、')}` : '想發紅包，可是沒有人在', -e.v);
      else if (e.k === 'grow') await tell('lot', `上上籤：${TILES[e.i].n}店免費擴建`, 0, { s: 'saved' });
      else if (e.k === 'again') await tell('lot', '上籤：手氣正旺', 0, { b: '多擲一次' });
      else if (e.k === 'fix') await tell('lot', '下籤：屋頂漏水要修', -e.v);
      else if (e.k === 'ride' || e.k === 'chase') { await tell(e.k === 'ride' ? 'gate' : 'beast', e.k === 'ride' ? `坐花轎到${TILES[e.to].n}` : '下下籤：被年獸追進洞裡', 0, { s: e.k === 'ride' ? 'charm' : 'growl' }); await step(e.to, 900, true); }
    }
  }
  async function roll(num = 0) {
    if (busy || dead) return; const y = S.you; if (!y) return hooks.login?.();
    if (S.season.over) { if (!y.prize) return; busy = true; const j = await call('rich', 'claim'); busy = false; if (dead) return; take(j); hooks.toast(j.ok ? j.gold?.awarded ? `遊戲幣 +${fmt(j.gold.awarded)}` : '今天的遊戲幣已領滿，明天再來領' : j.error || '沒有領到，請再試一次'); return back(); }
    if (y.rolls < 1) return; busy = true; sheet = ''; pick = -1; who = ''; aim = ''; home(); card = null; dice = { t: 0, age: 0, spin: 0, dur: 9, n: null }; play('shuffle'); bar(); const [j] = await Promise.all([call('rich', 'roll', { seq: y.seq + 1, ...(num ? { step: num } : {}) }), wait(650)]); if (dead) return;
    if (!j.ok) { dice = null; busy = false; take(j); hooks.toast(j.error || '骰子掉到桌下了，請再試一次'); return back(); }
    const next = j, old = S; S = { ...next, log: old.log, tiles: old.tiles, people: old.people, pool: old.pool, beast: old.beast, chests: old.chests, blocks: old.blocks, you: { ...next.you, can: false, act: null } }; await show(j.ev); if (dead) return; take(next); busy = false; dice = null; back(); if (j.gold?.awarded) fx.say(W / 2, midY() - 165, `遊戲幣 +${j.gold.awarded}`, { size: 19, life: 1.6 });
  }
  async function send(op, data) { busy = true; bar(); const j = await call('rich', op, data); if (dead) return null; if (j.ok) return j; busy = false; dice = null; take(j); hooks.toast(j.error || '沒有成功，請再試一次'); back(); return null; }
  async function throwCup() {
    if (busy || dead) return; const a = S.you.act; home(); card = null; dice = { t: 0, age: 0, spin: 0, dur: 9, cup: true }; play('shuffle'); const [j] = await Promise.all([send('cup', { t: a.t + 1 }), wait(600)]); if (!j) return;
    const e = j.ev[0]; dice.res = e.r; dice.t = 0; dice.dur = 1; for (const [, b, h] of HOPS) setTimeout(() => { if (!dead) play('land', h); }, b * 1000); await wait(1000); if (dead) return; dice.sumT = 0; dice.sum = { yes: `聖筊！${e.top ? '五連聖筊 ' : ''}${fmt(e.v)}`, laugh: '笑筊，再擲一次', no: '陰筊，下次再來' }[e.r];
    if (e.r === 'yes') { play(e.top ? 'fever' : 'gold'); fx.burst(W / 2, midY() - 40, e.top ? 60 : 22, { v: 280 }); if (e.top) for (let i = 0; i < 4; i++) fx.boom(rnd(70, 320), rnd(150, 420)); } else play(e.r === 'no' ? 'lose' : 'charm'); await wait(e.top ? 1500 : 950); if (dead) return; dice = null; busy = false; take(j); back();
  }
  async function other(op, data) {
    if (busy || dead) return; if (op === 'cup') { const j = await send('cup', { go: false }); if (!j) return; busy = false; take(j); play('gold'); fx.say(W / 2, midY() - 120, `收下 +${fmt(j.ev[0].v)}`, { size: 28, big: 1, life: 1.3 }); fx.burst(sx(me.x), sy(me.y), 24); return back(); }
    const j = await send(op, data); if (!j) return; const id = data?.id; aim = ''; if (op === 'ferry') { home(); const next = j; await show(j.ev); if (dead) return; busy = false; take(next); return back(); }
    busy = false; take(j); if (op === 'store') { play('saved'); fx.say(W / 2, midY() - 120, `買到${ITEMS[id].n}`, { size: 28, big: 1, life: 1.2 }); } else { play('saved'); pick = -1; const [x, y] = spot(data.i); go(x, y); fx.say(W / 2, midY() - 120, id === 'flag' ? '招財旗插好了' : '路障擺好了', { size: 28, big: 1, life: 1.2 }); } back();
  }
  async function buy(cost) {
    if (busy || dead) return; busy = true; const i = S.you.pos, was = S.tiles[i]; bar(); const j = await call('rich', 'buy', { i, cost }); busy = false; if (dead) return; take(j); if (!j.ok) hooks.toast(j.error || '沒有買成，請再試一次');
    else { who = ''; home(); const x = sx(SPOT[i].bx), y = sy(SPOT[i].by); fx.burst(x, y - 30, 34, { v: 300 }); fx.ring(x, y, 70); fx.boom(x, y - 60); fx.say(W / 2, midY() - 130, { buy: '開張大吉！', up: '擴建完成！', take: `頂下${was?.o || ''}的店！` }[j.deal.k], { size: 32, big: 1, life: 1.5 }); play('saved'); play('cracker'); navigator.vibrate?.(30); } back();
  }
  /** 看看大家做了什麼；隔天開著沒關也要補骰子 */
  async function look() { if (busy || dead || paused || document.hidden) return; const day = x => Math.floor((x + 8 * 3600000) / 86400000), j = await call('rich', S.you && day(S.now) !== day(now()) ? 'open' : 'board'); if (busy || dead || !take(j)) return; back(); }
  /* 手指：滑動看地圖，輕點看店或看人 */
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  function down(e) { if (paused) return; if (sheet) { sheet = ''; play('tap'); return bar(); } const [x, y] = at(e); drag = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), moved: false }; cam.vx = cam.vy = 0; try { canvas.setPointerCapture(e.pointerId); } catch (e) {} }
  function move(e) { if (!drag || e.pointerId !== drag.id) return; const [x, y] = at(e); if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 7) return; if (!drag.moved) { drag.moved = true; cam.follow = ''; cam.to = null; drag.x = x; drag.y = y; drag.t = performance.now(); stripKey = ''; strip(); return; } const n = performance.now(), dt = Math.max(.008, (n - drag.t) / 1000), dx = (drag.x - x) / cam.z, dy = (drag.y - y) / cam.z; cam.x += dx; cam.y += dy; cam.vx = cam.vx * .5 + dx / dt * .5; cam.vy = cam.vy * .5 + dy / dt * .5; drag.x = x; drag.y = y; drag.t = n; }
  function up(e) { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.moved) { if (performance.now() - d.t > 90) cam.vx = cam.vy = 0; const v = Math.hypot(cam.vx, cam.vy); if (v > 2200) { cam.vx *= 2200 / v; cam.vy *= 2200 / v; } return; } if (e.type === 'pointercancel' || busy) return; tapAt(d.x0, d.y0); }
  function tapAt(x, y) {
    const wx = (x - W / 2) / cam.z + cam.x, wy = (y - midY()) / cam.z + cam.y, r = cam.all ? 1.5 : 1; let hit = -1, man = '', best = 1e9;
    for (const n in walkers) { const w = walkers[n], d = Math.hypot((wx - w.x) * 1.3, wy - w.y + 20); if (d < 25 * r && d < best) { best = d; man = n; } } if (man && !aim) return see(man); best = 1e9;
    for (let i = 0; i < N; i++) { const p = SPOT[i], d = Math.min(Math.hypot(wx - p.x, (wy - p.y) * 1.4) - 34, Math.hypot(wx - p.bx, wy - p.by + 32) - (p.up ? 34 : 50)); if (d < 0 && d < best) { best = d; hit = i; } } if (hit < 0 && !cam.all) { pick = -1; who = ''; return bar(); }
    play('tap'); who = ''; pick = hit; if (aim && !cam.all && hit >= 0 && !aimOk(hit)) { hooks.toast(aim === 'flag' ? '招財旗要插在自己的店' : '這裡不能擺'); pick = -1; } if (cam.all) { cam.all = false; $('game').classList.remove('far'); go(...(hit < 0 ? [wx, wy] : spot(hit))); } bar();
  }
  const wheel = e => { e.preventDefault(); cam.follow = ''; cam.to = null; cam.x += e.deltaX / cam.z; cam.y += e.deltaY / cam.z; }, mate = e => { const b = e.target.closest('[data-n]'); if (b && !busy) see(b.dataset.n); }, zoom = () => { if (busy) return; play('tap'); cam.all = !cam.all; $('game').classList.toggle('far', cam.all); bag(); drawSheet(); if (!cam.all && !cam.follow && !cam.to) home(); };
  const click = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b || busy) return; if (d.care) care(d); else if (d.do === 'care') openSheet('shop'); else if (d.close) { sheet = ''; play('tap'); bar(); } else if (d.buy) buy(+d.buy); else if (d.step) roll(+d.step); else if (d.shop) other('store', { id: d.shop, cost: +d.cost }); else if (d.do === 'cancel') { aim = ''; pick = -1; play('tap'); bar(); } else if (d.do === 'use') other('use', { id: aim, i: pick }); else if (d.do === 'cup') throwCup(); else if (d.do === 'take') other('cup'); else if (d.do === 'ferry') other('ferry'); }, hold = e => { const b = e.target.closest('[data-item]'); if (!b || busy) return; play('tap'); aim = aim === b.dataset.item ? '' : b.dataset.item; who = ''; pick = -1; bar(); }, key = e => { if (e.code === 'Space' && !e.repeat && !paused && $('shade').hidden) { e.preventDefault(); roll(); } };
  const L = [[canvas, 'pointerdown', down], [canvas, 'pointermove', move], [canvas, 'pointerup', up], [canvas, 'pointercancel', up], [canvas, 'wheel', wheel, { passive: false }], [$('mates'), 'click', mate], [$('whole'), 'click', zoom], [$('deal'), 'click', click], [$('care'), 'click', click], [$('goCare'), 'click', () => openSheet('shop')], [$('goTask'), 'click', () => openSheet('task')], [$('bag'), 'click', hold], [$('roll'), 'click', () => roll()], [window, 'resize', size], [window, 'keydown', key], [document, 'visibilitychange', look]]; L.forEach(([a, n, f, o]) => a.addEventListener(n, f, o)); poll = setInterval(look, 25000); const sec = setInterval(tickCare, 1000); back(); raf = requestAnimationFrame(q => { last = q; frame(q); });
  return { g, state: () => S, busy: () => busy, roll, buy, look, cam, walkers, SPOT, sx, sy, midY, pause(v) { paused = v; if (!v) look(); }, get paused() { return false; }, stop() { dead = true; clearInterval(poll); clearInterval(sec); $('care').hidden = $('duty').hidden = true; cancelAnimationFrame(raf); L.forEach(([a, n, f]) => a.removeEventListener(n, f)); } };
}
