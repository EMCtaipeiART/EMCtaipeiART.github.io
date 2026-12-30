// 走春牧羊的天氣：台北現在的天氣（雲端 newyear-weather.ts 每 10 分鐘更新）、是不是晚上、封面換哪一張、街上的雨和雲影。
// 看各種天氣長什麼樣：網址加 ?sky=rain（sun part gray fog rain heavy storm typhoon）、?night=1 或 0。
import { call, now } from './cloud.js?v=20';
const TAU = Math.PI * 2, Q = new URLSearchParams(location.search), calmly = matchMedia('(prefers-reduced-motion:reduce)').matches;
/** [名稱, 圖示, 晚上的圖示, 說明] */
export const KINDS = {
  sun: ['晴天', 'sun', 'moon', '適合出門走走'], part: ['多雲', 'part', 'mpart', '雲飄過來飄過去'], gray: ['陰天', 'gray', 'gray', '不曬，走起來很舒服'], fog: ['起霧', 'fog', 'fog', '看不清楚，走路慢一點'],
  rain: ['下雨', 'rain', 'rain', '出門記得帶傘'], heavy: ['大雨', 'rain', 'rain', '路面濕滑，等雨小一點再出門'], storm: ['雷雨', 'storm', 'storm', '外面在打雷，先躲雨'], typhoon: ['颱風天', 'typhoon', 'typhoon', '請待在室內，不要出門散步'] };
export const sky = { k: '', t: null, rise: 360, set: 1080, ty: '', at: 0 };
const keep = o => { if (o && KINDS[o.k]) Object.assign(sky, { ty: '' }, o); if (KINDS[Q.get('sky')]) sky.k = Q.get('sky'); };
try { const o = JSON.parse(localStorage.getItem('herdSky')); if (o && Date.now() - o.got < 3 * 3600000) keep(o); else if (o) Object.assign(sky, { rise: o.rise, set: o.set }); } catch (e) {} keep();
/** 台北是不是晚上（照當天的日出日落） */
export const dark = () => { if (Q.has('night')) return Q.get('night') === '1'; const m = Math.floor((now() / 60000 + 480) % 1440); return m < sky.rise || m >= sky.set; };
/** 天色多暗：日落後 30 分鐘慢慢暗下來，日出前 30 分鐘慢慢亮起來；0 是白天、1 是全黑 */
export const deep = () => { if (Q.has('night')) return Q.get('night') === '1' ? 1 : +Q.get('night') || 0; const m = (now() / 60000 + 480) % 1440, a = m >= sky.set ? (m - sky.set) / 30 : m < sky.rise ? (sky.rise - m) / 30 : 0; return Math.min(1, a); };
export const wet = () => sky.k === 'rain' || sky.k === 'heavy' || sky.k === 'storm', bad = () => sky.k === 'storm' || sky.k === 'typhoon';
export const icon = () => (KINDS[sky.k] || KINDS.sun)[dark() ? 2 : 1], degree = () => Number.isFinite(sky.t) && sky.t !== null ? `${sky.t}°` : '', name = () => !sky.k ? '' : sky.k === 'sun' && dark() ? '晴朗' : KINDS[sky.k][0];
export const words = () => !sky.k ? ['查不到現在的天氣', '等一下再試'] : [`台北現在${name()}${degree() ? ' ' + degree().replace('°', ' 度') : ''}`, (sky.k === 'typhoon' && sky.ty ? `颱風${sky.ty}接近，` : '') + (sky.k === 'sun' && dark() ? '看得到月亮' : KINDS[sky.k][3])];
/** 風有多大：花草搖晃的倍數 */
export const wind = () => sky.k === 'typhoon' ? 3.4 : sky.k === 'storm' || sky.k === 'heavy' ? 1.8 : 1;
let last = 0; const tell = () => dispatchEvent(new Event('herdsky'));
/** 每 10 分鐘問一次；日夜交替也會通知 */
export async function look() { const t = Date.now(); if (t - last < 600000) return; last = t; const j = await call('sky', '', { action: 'newyearSky' }); if (!j?.ok) { last = t - 540000; return; } if (j.sky) { keep({ ...j.sky, got: t }); try { localStorage.setItem('herdSky', JSON.stringify({ ...j.sky, got: t })); } catch (e) {} } else if (!Q.get('sky')) sky.k = ''; tell(); }
let was = dark(); setInterval(() => { if (document.hidden) return; look(); if (dark() !== was) { was = dark(); tell(); } }, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });

/* ───── 街上的天氣：全部畫在畫布最上面一層，一次描完，不佔電 ───── */
const soft = (w, col) => { const e = document.createElement('canvas'); e.width = w; e.height = w * .55; const q = e.getContext('2d'); q.scale(1, .55); for (const [x, y, r] of [[.27, .54, .25], [.5, .36, .33], [.73, .55, .25], [.5, .64, .33]]) { const g = q.createRadialGradient(x * w, y * w, 0, x * w, y * w, r * w); g.addColorStop(0, col); g.addColorStop(.45, col.slice(0, 7) + '48'); g.addColorStop(1, col.slice(0, 7) + '00'); q.fillStyle = g; q.fillRect(0, 0, w, w); } return e; };   // 圓都留在畫布裡，邊緣才不會切出直線
const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
let shadow, mist, glow; const mod = (a, b) => (a % b + b) % b;
/** 飄動的雲影或霧：固定在世界座標上再加風 */
function drift(c, im, W, H, X, Y, t, n, size, v, a) { c.globalAlpha = a; for (let i = 0; i < n; i++) { const w = size * (.8 + i * .23 % .5), h = w * .55, x = mod(i * 397 + t * v - X, W + w * 2) - w * 1.2, y = mod(i * 271 + i * i * 90 - Y, H + h) - h * .7; c.drawImage(im, x, y, w, h); } c.globalAlpha = 1; }
function rain(c, W, H, t, X, Y, n, len, slant, fast, col) {
  c.strokeStyle = col; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < n; i++) { const s = .75 + rnd(i) * .5, y = mod(rnd(i + 500) * 2000 + t * fast * s, H + len * 2) - len, x = mod(rnd(i + 900) * 1700 + y * slant - X * .5, W + 60) - 30; c.moveTo(x, y); c.lineTo(x + len * s * slant, y + len * s); } c.stroke();
}
/** 雨滴打在地上的水花：跟著地面走 */
function splash(c, W, H, t, X, Y, n) { c.strokeStyle = '#f2fbff'; c.lineWidth = 1.4; for (let i = 0; i < n; i++) { const p = t * 1.7 + i * .618, q = p % 1, g = Math.floor(p) * 7 + i, x = mod(rnd(g) * 5000 - X, W), y = mod(rnd(g + 77) * 5000 - Y, H); c.globalAlpha = (1 - q) * .75; c.beginPath(); c.ellipse(x, y, 2 + q * 11, 1 + q * 5, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
const LEAF = ['#5f9e35', '#8abf3f', '#d9a02e', '#ff9fc0'];
function leaves(c, W, H, t, n) { for (let i = 0; i < n; i++) { const v = 300 + i * 67 % 190, x = mod(i * 131 + t * v, W + 80) - 40, y = mod(i * 89 + t * 46 + Math.sin(t * 3 + i) * 34, H); c.save(); c.translate(x, y); c.rotate(t * (4 + i % 3) + i); c.fillStyle = LEAF[i % 4]; c.beginPath(); c.ellipse(0, 0, 7, 3.2, 0, 0, TAU); c.fill(); c.restore(); } }
function gusts(c, W, H, t) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const p = t * .55 + i * .27, q = p % 1, y = mod(Math.floor(p) * 217 + i * 190, H * .8) + 60, x = -140 + q * (W + 280); c.globalAlpha = Math.sin(q * 3.14) * .5; c.beginPath(); c.moveTo(x - 110, y); c.bezierCurveTo(x - 50, y - 14, x - 10, y + 12, x + 40, y); c.arc(x + 40, y - 10, 10, 1.57, -2.4, true); c.stroke(); } c.globalAlpha = 1; }
/** home：首頁封面本來就畫好天氣了，只加會動的雨、霧和落葉 */
export function air(c, W, H, t, X, Y, home) {
  const k = sky.k; if (!k) return; const lit = home ? 1 : 1 - deep(), veil = (col, a) => { if (a < .005) return; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; };
  if (home) { if (k === 'fog') { mist ||= soft(200, '#ffffffc0'); return drift(c, mist, W, H, X, Y, t, 5, 420, 12, .5); } const gale = k === 'typhoon'; rain(c, W, H, t, 0, 0, gale ? 70 : k === 'rain' ? 40 : 65, gale ? 30 : 22, gale ? .8 : .12, gale ? 900 : 640, '#eaf6ff8c'); if (gale) leaves(c, W, H, t, calmly ? 4 : 9); return; }
  if (k === 'sun') { if (dark()) return; glow ||= (() => { const e = document.createElement('canvas'); e.width = 128; e.height = 256; const q = e.getContext('2d'), g = q.createRadialGradient(0, 0, 0, 0, 0, 200); g.addColorStop(0, '#fff3b0b0'); g.addColorStop(.5, '#ffe58a38'); g.addColorStop(1, '#ffe58a00'); q.fillStyle = g; q.fillRect(0, 0, 128, 256); return e; })(); c.globalAlpha = .75 + Math.sin(t * .6) * .12; c.drawImage(glow, 0, 0, W, H * .8); c.globalAlpha = 1; return; }
  shadow ||= soft(160, '#17303a70'); if (k !== 'fog' && lit) drift(c, shadow, W, H, X, Y, t, k === 'part' ? 2 : 3, 300, k === 'typhoon' ? 120 : 14, (k === 'part' ? .55 : .5) * lit);
  if (k === 'part') return; if (k === 'gray') return veil('#5d7390', .13 * lit);
  if (k === 'fog') { mist ||= soft(200, '#ffffffc0'); veil('#eef4f6', .16 * lit); return drift(c, mist, W, H, X * .8, Y * .8, t, 6, 360, 10, .3 + .32 * lit); }
  const big = k !== 'rain', gale = k === 'typhoon'; veil('#2c4a70', (gale ? .2 : big ? .17 : .12) * lit); splash(c, W, H, t, X, Y, big ? 34 : 22);
  rain(c, W, H, t, X, Y, gale ? 120 : big ? 115 : 75, gale ? 27 : big ? 27 : 20, gale ? .8 : big ? .2 : .12, gale ? 900 : big ? 760 : 560, lit < .5 ? '#cfe2ff78' : big ? '#eef9ffc0' : '#eef9ffb0');
  if (gale) { leaves(c, W, H, t, calmly ? 5 : 12); if (!calmly) gusts(c, W, H, t); }
  if (k === 'storm' && !calmly) { const q = t % 11; if (q < .7) veil('#fffbe0', Math.sin(q / .7 * 3.14) * .16); }   // 閃電：11 秒一次、慢慢亮慢慢暗，不刺眼
}
/** 撐傘：畫在人物後面，傘面在頭上 */
export function umbrella(c, im, x, y, t) { const w = 92, h = w * im.height / im.width; c.save(); c.translate(x, y - 50); c.rotate(Math.sin(t * 1.3 + x * .01) * .03); c.drawImage(im, -w / 2, -h, w, h); c.restore(); }
