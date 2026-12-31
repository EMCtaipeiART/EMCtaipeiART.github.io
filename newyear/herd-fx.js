// 特效：每一段都是逐格動畫（fx/*.webp，一張圖排好所有格），用 Higgsfield 做好黑底影片後去背。
// 上半是畫面特效：每段自己一張小畫布疊在羊的後面或前面，放完就拿掉，不玩的時候不耗電。
// 下半是地圖上的光（under、over、pillar、hint、rush），由 herd.js 每格呼叫，只貼一小塊圖。
import * as SFX from './herd-sfx.js?v=44';
const safe = f => (...a) => { try { return f(...a); } catch (e) { console.warn('特效', e); } }, STILL = matchMedia('(prefers-reduced-motion:reduce)').matches, V = new URL(import.meta.url).searchParams.get('v') || '';
/** n 格數、cols 一排幾格、hit 爆開的那一格（登場的瞬間對準它）、fps 播放速度 */
const CLIP = {
  fire: { n: 36, cols: 6, w: 320, h: 320, hit: 4, fps: 21 },
  water: { n: 36, cols: 6, w: 320, h: 320, hit: 4, fps: 21 },
  earth: { n: 36, cols: 6, w: 320, h: 320, hit: 9, fps: 21 },
  metal: { n: 36, cols: 6, w: 320, h: 320, hit: 4, fps: 21 },
  wood: { n: 36, cols: 6, w: 320, h: 320, hit: 6, fps: 21 },
  rare: { n: 36, cols: 6, w: 360, h: 360, hit: 13, fps: 21 },
  item: { n: 36, cols: 6, w: 320, h: 320, hit: 4, fps: 20 },
  star: { n: 36, cols: 6, w: 256, h: 256, hit: 6, fps: 20 },
  hit: { n: 24, cols: 6, w: 200, h: 200, hit: 3, fps: 24 },
  fuse: { n: 36, cols: 6, w: 320, h: 320, hit: 16, fps: 21 },
  rise: { n: 30, cols: 6, w: 270, h: 480, hit: 7, fps: 20 },
  bloom: { n: 36, cols: 6, w: 320, h: 320, hit: 7, fps: 20 },
  aura: { n: 16, cols: 16, w: 160, h: 117, fps: 14, small: 1, foot: 0.56 },
  beam: { n: 16, cols: 16, w: 128, h: 325, fps: 16, small: 1, foot: 0.885 },
  legend: { n: 42, cols: 6, w: 324, h: 576, hit: 14, fps: 21 },
};
export const TINT = ['#a8e86a', '#6cc6ff', '#c98cff', '#ffd05a'];
const HUE = { wood: 0, fire: 1, water: 2, metal: 3, earth: 4 }, RARE = 5, kept = new Map();
/** 圖先抓好解開，要用的時候才不會慢一拍；大張的只留最近幾張，手機記憶體才夠 */
function sheet(n) { let q = kept.get(n); if (!q) { q = { im: new Image(), ok: false }; q.im.src = `fx/${n}.webp?v=${V}`; q.done = q.im.decode().then(() => { q.ok = true; }, () => { kept.delete(n); }); } kept.delete(n); kept.set(n, q); const big = [...kept.keys()].filter(k => !CLIP[k].small); if (big.length > 6) kept.delete(big[0]); return q; }
export const warm = safe((...l) => { if (!STILL) l.forEach(sheet); });
let live = [], raf = 0;
/** 放一段：host 裡面的 x、y（預設舞台正中），size 是寬度，wait 秒後爆開，front 疊在羊前面，tint 換色（只給白色的 hit 用）；both 是前後各一層，數字是爆開後前面那層留多少 */
const play = safe((n, { host, x, y, size = 380, wait = 0, rate = 1, front = false, tint = '', alpha = 1, both } = {}) => {
  if (STILL || document.hidden) return; const box = typeof host === 'string' ? document.querySelector(host) : host || document.querySelector('#pull .stage'); if (!box) return;
  const m = CLIP[n], q = sheet(n), fps = m.fps * rate, put = top => { const e = document.createElement('canvas'); e.width = m.w; e.height = m.h; e.className = 'vfx' + (top ? ' front' : ''); e.style.cssText = `width:${size}px;height:${size * m.h / m.w}px;opacity:${alpha};${x === undefined ? 'left:50%' : `left:${x}px`};${y === undefined ? '' : `top:${y}px`}`; top ? box.append(e) : box.prepend(e); return e; };
  const e = put(front); live.push({ e, c: e.getContext('2d', { willReadFrequently: true }), m, q, fps, t0: performance.now() + (wait - m.hit / fps) * 1000, was: -1, both, twin: both === undefined ? null : put(true), tint: tint && [1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16) / 255) }); if (!raf) raf = requestAnimationFrame(tick);
});
/** 去黑底：最亮的顏色當透明度，顏色還原；白色的換成 tint，最亮的地方留白 */
function key(d, tint) { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], m = r > g ? r > b ? r : b : g > b ? g : b; if (m < 5) { d[i + 3] = 0; continue; } const a = Math.min(255, (m - 4) * 1.3), k = 255 / m; if (tint) { const w = m > 200 ? (m - 200) / 55 : 0; d[i] = 255 * (tint[0] + (1 - tint[0]) * w); d[i + 1] = 255 * (tint[1] + (1 - tint[1]) * w); d[i + 2] = 255 * (tint[2] + (1 - tint[2]) * w); } else { const u = Math.min(k, 255 / a); d[i] = r * u; d[i + 1] = g * u; d[i + 2] = b * u; } d[i + 3] = a; } }
function tick(now) {
  live = live.filter(o => { const f = Math.floor((now - o.t0) / 1000 * o.fps); if (f >= o.m.n || !o.e.isConnected) { o.e.remove(); o.twin?.remove(); return false; } if (f < 0 || f === o.was || !o.q.ok) return true; o.was = f; const { c, m } = o;
    c.clearRect(0, 0, m.w, m.h); c.drawImage(o.q.im, f % m.cols * m.w, (f / m.cols | 0) * m.h, m.w, m.h, 0, 0, m.w, m.h); const im = c.getImageData(0, 0, m.w, m.h); key(im.data, o.tint); c.putImageData(im, 0, 0);
    if (o.twin) { const left = f <= m.hit ? 1 : o.both + (1 - o.both) * Math.max(0, 1 - (f - m.hit) / (m.n * .14)); o.twin.style.opacity = left; if (left > .01) o.twin.getContext('2d').putImageData(im, 0, 0); } return true; });
  raf = live.length ? requestAnimationFrame(tick) : 0;
}
const mid = e => { const o = document.getElementById('app').getBoundingClientRect(), r = (typeof e === 'string' ? document.querySelector(e) : e)?.getBoundingClientRect(); return r?.width ? [r.x + r.width / 2 - o.x, r.y + r.height / 2 - o.y] : [o.width / 2, o.height * .42]; };
const tall = () => Math.max(560, document.getElementById('app').clientHeight) * 9 / 16 * 1.12;
export const clear = () => { SFX.hush(); for (const o of live) { o.e.remove(); o.twin?.remove(); } live = []; };
/** 羊、毛球登場。常見只有一下俐落的光，少見放小的屬性，稀有先開魔法陣，傳說是整個畫面；wait 是圖跳出來的時間 */
export const reveal = safe((tier, type, wait = .6) => {
  { const on = { scene: true }; if (tier < 2) { SFX.cue('hit', wait, on); SFX.cue(type, wait + .04, { ...on, vol: tier ? .85 : .55 }); } SFX.cue('leap', wait, on);
    if (tier === 2) { SFX.hold(.35, wait + 2.2); SFX.cue('rare', wait, on); SFX.cue('fanr', wait + .06, on); SFX.cue(type, wait + .42, { ...on, vol: .7 }); }
    if (tier === 3) { SFX.hold(.12, wait + 3.2); SFX.cue('legend', wait, on); SFX.cue('fanl', wait + .08, on); SFX.cue(type, wait + .5, { ...on, vol: .6 }); } }
  if (tier === 0) { play('hit', { wait, size: 330, tint: TINT[0] }); play(type, { wait: wait + .04, size: 300, rate: 1.5, alpha: .85 }); }
  if (tier === 1) { play('hit', { wait, size: 380, tint: TINT[1] }); play(type, { wait: wait + .04, size: 390, rate: 1.25 }); }
  if (tier === 2) { play('rare', { wait, size: 540, both: 0 }); play(type, { wait: wait + .42, size: 430 }); }
  if (tier === 3) { const o = document.getElementById('app').getBoundingClientRect(), b = document.querySelector('#pull .stage').getBoundingClientRect(), low = 80, h = 2 * (o.bottom - b.top - 134 - low) * 1.12; play('legend', { wait, size: Math.max(tall(), h * 9 / 16, o.width * 1.3), y: 134 + low, both: .12 }); play(type, { wait: wait + .5, size: 540 }); }
});
/** 道具、禮物登場 */
export const present = safe((wait = .3, size = 440) => { SFX.cue('item', wait, { scene: true }); play('item', { wait, size }); });
/** 能力升級、開新區、集滿：能量從腳下往上衝 */
export const rise = safe((wait = .3) => { SFX.hold(.4, 1.8); SFX.cue('rise', wait, { scene: true }); const size = tall() * .82, o = { wait, size, y: 236 - size * 16 / 9 * .22 }; play('rise', { ...o, both: .15 }); });
/** 花開、收花的禮物 */
export const bloom = safe((wait = .4, size = 500) => { SFX.cue('bloom', wait, { scene: true }); play('bloom', { wait, size }); });
/** 三顆毛球轉在一起 */
export const fuse = safe((type, wait = .95) => { SFX.hold(.4, 2); SFX.cue('fuse', wait, { scene: true }); SFX.cue(type, wait + .3, { scene: true, vol: .5 }); play(type, { wait: wait + .3, size: 400, alpha: .9 }); play('fuse', { wait, size: 460, both: 0 }); });
/** 升星：星星在星級那一排打亮 */
export const star = safe((e, wait = 0) => { SFX.cue('star', wait, { scene: true }); const [x, y] = mid(e); play('star', { host: '#app', x, y, size: 104, wait, front: true, rate: 1.8 }); });
/** 按鈕、花盆上的一下：kind 是 leaf 種下、gold 得到、heart 打招呼、spark 一般 */
export const pop = safe((e, kind = 'spark', wait = 0) => { if (kind === 'leaf') SFX.cue('sow', wait); if (kind === 'heart') SFX.cue('greet', wait); const [x, y] = Array.isArray(e) ? e : mid(e); play('hit', { host: '#app', x, y, size: 170, wait, front: true, rate: 1.5, tint: { leaf: '#8fe04c', gold: '#ffc83a', heart: '#ff86ae', spark: '#ffd873' }[kind] }); if (kind === 'leaf') play('wood', { host: '#app', x, y, size: 170, wait, front: true, rate: 1.7 }); if (kind === 'heart') play('bloom', { host: '#app', x, y, size: 260, wait, front: true, rate: 1.4 }); });
/** 地圖上撿到毛球：x、y 是畫面位置，great 是傳說或新的限定羊 */
export const grab = safe((x, y, tier, type, great) => { const o = { host: '#app', x, y, front: true }; play('hit', { ...o, size: [110, 140, 190, 250][tier], rate: 1.6, tint: TINT[tier] }); if (tier > 1 || great) play(type, { ...o, size: great ? 250 : 170, rate: great ? 1.35 : 1.6, wait: .06 }); });
/* ───── 地圖上的光：c 是遊戲的畫布，每格呼叫 ───── */
const cell = (c, n, row, f, x, y, w, a, from = 0, to = 1) => { const q = sheet(n); if (!q.ok) return; const m = CLIP[n], h = w * m.h / m.w, sy = row * m.h + m.h * from, sh = m.h * (to - from); c.globalAlpha = a; c.drawImage(q.im, f % m.cols * m.w, sy, m.w, sh, x - w / 2, y + h * (from - m.foot), w, h * (to - from)); c.globalAlpha = 1; };
const beat = (n, t, seed = 0) => STILL ? 0 : Math.floor(t * CLIP[n].fps + seed * 7);
/** 腳下的光環：後半圈先畫（under），前半圈蓋在羊的腳前面（over），看起來才是繞著羊 */
export const under = (c, x, y, tier, type, t, seed) => { if (tier > 1) cell(c, 'aura', tier > 2 ? HUE[type] : RARE, beat('aura', t, seed), x, y, tier > 2 ? 92 : 74, tier > 2 ? 1 : .5, 0, CLIP.aura.foot); };
export const over = (c, x, y, tier, type, t, seed) => { if (tier > 1) cell(c, 'aura', tier > 2 ? HUE[type] : RARE, beat('aura', t, seed), x, y, tier > 2 ? 92 : 74, tier > 2 ? 1 : .5, CLIP.aura.foot, 1); };
/** 傳說毛球的光柱，遠遠就看得到 */
export const pillar = (c, x, y, t) => { cell(c, 'aura', 3, beat('aura', t), x, y, 100, 1); cell(c, 'beam', 0, beat('beam', t), x, y, 120, .95); };
/** 稀有毛球底下的紫色光環 */
export const hint = (c, x, y, tier, t) => { if (tier === 2) cell(c, 'aura', RARE, beat('aura', t), x, y, 86, .9); };
/** 加速鈴響著時腳下的金色光環 */
export const rush = (c, x, y, t, front) => cell(c, 'aura', 3, beat('aura', t * 1.6), x, y, 96, .9, front ? CLIP.aura.foot : 0, front ? 1 : CLIP.aura.foot);
