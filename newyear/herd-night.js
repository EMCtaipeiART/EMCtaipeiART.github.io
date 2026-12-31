// 走春牧羊的街道夜景：路燈長在哪裡、把整個畫面染成夜色、在燈旁邊挖亮、再補上燈光的光暈和螢火蟲。
// 夜色先畫在很小的一張畫布上再放大蓋一次，光源再多也只多貼幾張小圖，不佔電。
import * as M from './herd-map.js?v=52';
const G = 330, TAU = Math.PI * 2, first = new Map(), lamps = new Map(); M.onTile(() => { first.clear(); lamps.clear(); });
const free = (x, y) => { const l = M.land(x, y); return l.sea < -60 && l.river < -24 && M.roadGap(x, y, M.roads(x, y, x, y)) > M.ROAD + 9 && !M.places(x - 270, y - 30, x + 270, y + 230).some(p => Math.abs(x - p.x) < M.PLACES[p.k][1] / 2 + 34); };
/** 這一格想放的燈：有路就立在路旁（先挑路的上面那一側，才不會擋住走路的人），沒有路的公園放矮燈 */
function wish(i, j, tree) {
  const k = i + ',' + j; if (first.has(k)) return first.get(k); const x = (i + .35 + M.rand(i, j, 700) * .3) * G, y = (j + .35 + M.rand(i, j, 701) * .3) * G, near = M.toRoad(x, y, 170), r = near && near.d - near.h < 170 ? near : null; let o = null;
  if (r) { let nx = -r.ty, ny = r.tx; if (ny > .15 || Math.abs(ny) <= .15 && M.rand(i, j, 702) < .5) { nx = -nx; ny = -ny; } for (const s of [1, -1]) for (const a of [0, 46, -46]) { const u = r.X + r.tx * a + nx * s * (r.h + 20), v = r.Y + r.ty * a + ny * s * (r.h + 20); if (!o && free(u, v) && !tree(u, v)) o = { x: u, y: v, k: 0 }; } }
  else if (M.lawn(x, y) && free(x, y) && !tree(x, y)) o = { x, y, k: 1 };
  if (o) o.w = M.rand(i, j, 703); first.set(k, o); return o;
}
/** 畫面範圍裡的燈；兩盞太近只留一盞 */
export function lampsIn(x0, y0, x1, y1, tree) {
  const l = []; for (let j = Math.floor(y0 / G) - 1; j <= y1 / G + 1; j++) for (let i = Math.floor(x0 / G) - 1; i <= x1 / G + 1; i++) {
    const k = i + ',' + j; let o = lamps.get(k);
    if (o === undefined) { if (lamps.size > 900) { lamps.clear(); first.clear(); } o = wish(i, j, tree); if (o) for (let n = 0; n < 9; n++) { const q = n !== 4 && wish(i + n % 3 - 1, j + (n / 3 | 0) - 1, tree); if (q && q.w > o.w && Math.hypot(q.x - o.x, q.y - o.y) < 190) { o = null; break; } } lamps.set(k, o); }
    if (o && o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1) l.push(o); }
  return l;
}
const dot = (n, stops) => { const e = document.createElement('canvas'); e.width = e.height = n; const q = e.getContext('2d'), g = q.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [a, col] of stops) g.addColorStop(a, col); q.fillStyle = g; q.fillRect(0, 0, n, n); return e; };
let low, lq, pool, halo, fly; const Z = 7, mix = (a, b, t) => Math.round(a + (b - a) * t), DUSK = [255, 186, 150], NIGHT = [100, 114, 204], RAIN = [94, 110, 178];
/** a 是天色多暗（0～1）；lights 是 [x, y, 半徑, 亮度, 光暈大小]，光暈 0 就只照亮地面 */
export function night(c, W, H, t, X, Y, a, wet, lights) {
  if (!low) { low = document.createElement('canvas'); lq = low.getContext('2d'); pool = dot(64, [[0, '#ffdca8ff'], [.35, '#ffc98ab8'], [.7, '#e89a5a40'], [1, '#d0783000']]); halo = dot(96, [[0, '#ffe9a8d0'], [.18, '#ffc45a80'], [.5, '#ff8f3a2c'], [1, '#ff702000']]); fly = dot(24, [[0, '#fbffd0'], [.3, '#d8ff6ab0'], [1, '#a0f04000']]); }
  const w = Math.ceil(W / Z), h = Math.ceil(H / Z); if (low.width !== w || low.height !== h) { low.width = w; low.height = h; }
  const to = wet ? RAIN : NIGHT, col = [0, 1, 2].map(i => a < .4 ? mix(255, DUSK[i], a / .4) : mix(DUSK[i], to[i], (a - .4) / .6)), on = Math.min(1, a * 2);
  lq.globalCompositeOperation = 'source-over'; lq.globalAlpha = 1; lq.fillStyle = `rgb(${col})`; lq.fillRect(0, 0, w, h); lq.globalCompositeOperation = 'lighter'; for (const [x, y, r, b] of lights) { lq.globalAlpha = Math.min(1, b * on); lq.drawImage(pool, (x - r) / Z, (y - r * .8) / Z, r * 2 / Z, r * 1.6 / Z); }
  c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(low, 0, 0, w * Z, h * Z); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = '#070a2a'; c.fillRect(0, 0, W, H);   // 補一點藍，草地才不會變成墨綠
  for (const [x, y, , b, s] of lights) if (s) { c.globalAlpha = Math.min(1, b * on) * (.88 + Math.sin(t * 1.7 + x * .05 + X * .05) * .06); c.drawImage(halo, x - s, y - s, s * 2, s * 2); }
  if (!wet) for (let i = 0; i < 12; i++) { const p = Math.sin(t * (.9 + i % 4 * .2) + i * 2.1); if (p < 0) continue; const x = ((i * 397 + Math.sin(t * .4 + i) * 46 - X) % (W + 60) + W + 60) % (W + 60) - 30, y = ((i * 283 + Math.cos(t * .33 + i * 2) * 34 - Y) % (H + 60) + H + 60) % (H + 60) - 30; c.globalAlpha = p * on * .95; c.drawImage(fly, x - 9, y - 9, 18, 18); }
  c.restore();
}
