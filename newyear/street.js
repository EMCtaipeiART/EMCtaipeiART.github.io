// 大街上的同事：在大廳的人沿著石板路散步，正在玩的人站在那一款攤位旁邊。名單由雲端給（登入才有名字）。
// 位置都是地圖的百分比 [x, y]，y 往下，指腳底；換地圖圖片時要一起改 ROAD 和 STAND。
import { loadAtlas } from './who.js?v=22';
import { call, token } from './cloud.js?v=22';
const ROAD = [[38, 65.5], [46, 64], [54, 60.5], [60.5, 55.5], [60, 50.5], [52, 46.5], [42.5, 42.5], [41, 39.8], [47, 37], [58, 33.8], [63, 30], [57, 26], [50, 23.4], [54, 20.6], [64, 18.4],
  [58, 12], [50, 4], [47, -6], [48, -11], [55, -16], [62.5, -22], [61, -26.5], [52, -31], [42, -35], [37.5, -40], [42, -45], [50, -49], [58, -53], [58, -56], [50, -60], [48, -63]];   // 穿過雲海（y 14～-10）到山頂老夜市
const STAND = {
  rain: [[33, 86.5], [67, 86.5], [26, 87.8], [59, 88], [41, 88]], beast: [[56.5, 19.8], [49.5, 22.8], [57.5, 26], [49.5, 28.2], [63, 30.6]], grab: [[46, 36.6], [53.5, 35], [61, 32.8], [46, 41.4], [38, 44.6]],
  dish: [[58, 47], [50, 45.4], [62, 55], [54, 51.4], [43, 43.6]], tile: [[43.5, 60.6], [51.5, 57.6], [45.5, 65.2], [35.5, 59.2], [27.5, 59.4]], pin: [[46.5, -13.4], [57, -12.6], [51, -18.4], [63, -17.6], [68, -22.4]], poke: [[54, -29], [62, -26.8], [47, -32.6], [54.5, -34.2], [68, -24]], ring: [[42, -42.4], [49, -46.6], [35.5, -39.4], [55.5, -50], [44, -36.6]], scoop: [[62, -51], [56, -55.4], [61, -56.6], [52, -58.8], [64, -53.8]], rich: [[52.5, -65], [46, -64.4], [59, -64.2], [49, -61.6], [55.5, -61]],
  sheep: [[58.5, 63.4], [54, 66.4], [66, 62.4], [72.5, 64.6], [63.5, 59]],
};
const GO = { rain: 'goRain', beast: 'goBeast', grab: 'goGrab', dish: 'goDish', tile: 'goTile', sheep: 'goSheep', pin: 'goPin', poke: 'goPoke', ring: 'goRing', scoop: 'goScoop', rich: 'goRich' }, BUSY = Object.keys(GO).filter(k => k !== 'rain');
const MAX_WALK = 12, SPEED = 8, H = 1.7684, pals = new Map(), arts = new Map(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lens = ROAD.slice(1).map((p, i) => Math.hypot(p[0] - ROAD[i][0], (p[1] - ROAD[i][1]) * H)), LONG = lens.reduce((a, b) => a + b, 0), LOW = lens.slice(0, 14).reduce((a, b) => a + b, 0), TOP = LOW + 50;   // LOW：下面大街的長度；TOP：從哪裡開始是夜市
const hash = s => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7), size = y => y < 8 ? 10.5 + (y + 63) * .05 : 11 + (y - 18) * .062;
/** 路在某個高度的 x（walk.js 讓自己沿路走） */
export const roadX = y => { const P = [[50, 95], [50, 78], [41, 64.8], ...ROAD.slice(1)]; for (let i = 1; i < P.length; i++) if (y >= P[i][1]) { const a = P[i - 1], b = P[i]; return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1]))); } return P.at(-1)[0]; };
let box, pill, getAt, timer = 0, sent = '', raf = 0, last = 0;
function along(d) { d = Math.max(0, Math.min(LONG, d)); for (let i = 0; i < lens.length; i++) { if (d <= lens[i]) { const k = d / lens[i], a = ROAD[i], b = ROAD[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } d -= lens[i]; } return ROAD.at(-1); }
function nearest(p) { let best = 0, far = 1e9; for (let d = 0; d <= LONG; d += 2) { const q = along(d), r = Math.hypot(q[0] - p[0], (q[1] - p[1]) * H); if (r < far) { far = r; best = d; } } return best; }
/** 沿路走過去：先回到路上、順著路走、再走到定點 */
function route(from, to) { const a = nearest(from), b = nearest(to), out = []; if (Math.abs(a - b) > 6) for (let d = a; Math.abs(d - b) > 5; d += Math.sign(b - a) * 5) out.push(along(d)); out.push(to); return out; }

// 每人只留 12 個方向各 150px 的小圖，原圖用完就放掉；一次最多載三個人
let loading = 0; const queue = [];
function art(name) {
  if (!arts.has(name)) arts.set(name, new Promise(ok => { queue.push([name, ok]); pump(); }));
  return arts.get(name);
}
async function pump() {
  if (loading >= 3 || !queue.length) return; loading++; const [name, ok] = queue.shift(), i = await loadAtlas(name).catch(() => null);
  if (i) { const h = i.height, c = document.createElement('canvas'), n = Math.min(12, Math.round(i.width / h)); c.width = 150 * n; c.height = 150; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, h * n, h, 0, 0, 150 * n, 150); ok({ c, n }); } else ok(null);
  loading--; pump();
}
function face(p, f) { if (p.f === f || !p.art) return; p.f = f; const g = p.cv.getContext('2d'); g.clearRect(0, 0, 150, 150); g.drawImage(p.art.c, 150 * (f % p.art.n), 0, 150, 150, 0, 0, 150, 150); }
function put(p) { p.el.style.transform = `translate(${p.x.toFixed(2)}cqw,${(-(100 - p.y) * H).toFixed(2)}cqw)`; p.el.style.setProperty('--w', size(p.y).toFixed(2) + 'cqw'); p.el.style.zIndex = Math.round((p.y + 80) * 10) + (p.at === 'hall' ? 0 : 2000); }   // 正在玩的人永遠在散步的人前面
function make(name) {
  const el = document.createElement('div'), cv = document.createElement('canvas'), b = document.createElement('b'); el.className = 'pal'; cv.width = cv.height = 150; b.textContent = name; el.append(cv, b); box.append(el);
  const p = { name, el, cv, f: -1, art: null, x: 0, y: 0, way: [], at: '', rest: 2 + hash(name) % 6 }; el.style.setProperty('--d', -(hash(name) % 26) / 10 + 's');
  art(name).then(a => { p.art = a; face(p, 0); el.classList.add('on'); }); pals.set(name, p); return p;
}
function vanish(p) { pals.delete(p.name); p.el.classList.remove('on'); setTimeout(() => p.el.remove(), 500); }
/** 名單 → 每個人該站哪裡。同一攤照名字固定排序，才不會每次更新就換位置 */
function arrange(people) {
  const spots = new Map(), groups = {}; for (const q of [...people].sort((a, b) => hash(a.name) - hash(b.name))) (groups[STAND[q.at] ? q.at : 'hall'] ||= []).push(q);
  for (const k in STAND) {
    const g = groups[k] || [], held = new Set(), fresh = []; for (const q of g) { const p = pals.get(q.name); if (p?.at === k && p.slot != null && !held.has(p.slot)) { held.add(p.slot); spots.set(q.name, [k, p.slot]); } else fresh.push(q); }
    for (const q of fresh) { const n = STAND[k].findIndex((_, i) => !held.has(i)); if (n < 0) break; held.add(n); spots.set(q.name, [k, n]); }
  }
  (groups.hall || []).slice(0, MAX_WALK).forEach((q, i, all) => spots.set(q.name, ['hall', i % 3 === 2 ? TOP + hash(q.name) % 100 / 100 * (LONG - TOP) : 6 + (i + .5) / Math.max(3, all.length) * LOW * .62]));
  for (const p of [...pals.values()]) if (!spots.has(p.name)) vanish(p);
  for (const [name, [at, n]] of spots) {
    const old = pals.get(name), p = old || make(name); if (old && p.at === at && (at === 'hall' || p.slot === n)) continue;
    const jump = !old || at === 'rain' || p.at === 'rain'; p.at = at; p.slot = at === 'hall' ? null : n; p.home = n; const to = at === 'hall' ? stroll(p, n) : STAND[at][n];
    if (jump || calm) { [p.x, p.y] = to; p.way = []; put(p); if (old) { p.el.classList.remove('on'); setTimeout(() => p.el.classList.add('on'), 60); } face(p, 0); } else p.way = route([p.x, p.y], to);
  }
  for (const k of BUSY) { const g = groups[k] || [], b = document.getElementById(GO[k]), em = b.querySelector('em') || b.appendChild(document.createElement('em')); b.classList.toggle('busy', g.length > 0); em.textContent = g.some(q => q.wait) ? '有人在等' : `${g.length} 人在玩`; }
  wake();
}
const stroll = (p, d) => { const q = along(p.spot = Math.max(0, Math.min(LONG, d))); return [q[0] + (hash(p.name) % 7 - 3), q[1]]; };
function frame(t) {
  raf = 0; if (document.hidden || document.getElementById('hall').hidden) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; let busy = false;
  for (const p of pals.values()) {
    if (p.way.length) {
      busy = true; let go = SPEED * dt * (p.at === 'hall' ? .55 : 1.7) * size(p.y) / 14; const [tx, ty] = p.way[0], dx = tx - p.x, dy = (ty - p.y) * H, d = Math.hypot(dx, dy);
      if (d <= go) { [p.x, p.y] = p.way.shift(); if (!p.way.length) { p.el.classList.remove('walk'); face(p, 0); p.rest = 4 + Math.random() * 7; } }
      else { p.x += dx / d * go; p.y += dy / d * go / H; p.el.classList.add('walk'); face(p, (Math.round(Math.atan2(dx, dy) / Math.PI * 6) + 12) % 12); }
      put(p);
    } else if (p.at === 'hall' && !calm) { busy = true; if ((p.rest -= dt) <= 0) p.way = route([p.x, p.y], stroll(p, p.home + (Math.random() - .5) * 26)); }
  }
  if (busy) raf = requestAnimationFrame(frame);
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
async function beat() {
  clearTimeout(timer); const w = getAt(), hall = !document.getElementById('hall').hidden; sent = JSON.stringify(w);
  if (!document.hidden) { const j = await call('street', 'beat', w); if (j.ok) { pill.hidden = j.count < 1; pill.innerHTML = `線上 ${+j.count} 人${token() ? '' : '<small>登入看得到是誰</small>'}`; arrange(j.people || []); } }
  clearTimeout(timer); timer = setTimeout(beat, hall ? 12000 : 20000);
}
/** 換地方了就馬上回報，不等下一輪 */
export function nudge() { if (box && JSON.stringify(getAt()) !== sent) { clearTimeout(timer); timer = setTimeout(beat, 300); } if (box) wake(); }
export function open(at) {
  box = document.getElementById('folk'); pill = document.getElementById('online'); getAt = at; beat();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { beat(); wake(); } });
  addEventListener('pagehide', () => { if (token()) call('street', 'bye', {}, true); }); addEventListener('pageshow', e => { if (e.persisted) beat(); });
}
export const folk = () => [...pals.values()].map(p => ({ name: p.name, at: p.at, x: +p.x.toFixed(1), y: +p.y.toFixed(1), walking: p.way.length > 0 }));
