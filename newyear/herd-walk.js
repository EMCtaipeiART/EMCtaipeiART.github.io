// 走春牧羊的真實走路：拿著手機在路上走，人物跟著走。步數看手機晃動，方向看定位（沒有定位就看指南針）。
// 位置只留在這支手機的記憶體裡算方向與距離，不存檔、不上傳。Counter 與 Compass 不碰瀏覽器，herd-walk-test.mjs 直接測。
export const GAIN = 3, STRIDE = .7, RIDE = 4.2, AWAY = 2.3;   // 真的 1 公尺＝遊戲 3 公尺；一步 0.7 公尺；超過每秒 4.2 公尺當作搭車；收起手機時的平均速度上限
/** 計步：重力方向以外的上下晃動，要連續規律地踩四步才算開始走 */
export class Counter {
  constructor() { this.g = 9.8; this.s = 0; this.up = false; this.at = -1e9; this.run = 0; this.gap = 550; this.steps = 0; this.bad = 0; }
  /** 每筆感應資料叫一次，回傳這次新增幾步 */
  feed(x, y, z, t) {
    const m = Math.hypot(x, y, z), dt = Math.min(200, t - (this.t ?? t)); this.t = t; this.g += (m - this.g) * (1 - Math.exp(-dt / 900)); this.s += (m - this.g - this.s) * (1 - Math.exp(-dt / 55));
    if (Math.abs(m - this.g) > 16) { this.bad = t; this.run = 0; }   // 用力搖手機
    if (this.up) { if (this.s < .1) this.up = false; return 0; } if (this.s < .75) return 0; this.up = true; const gap = t - this.at; this.at = t; if (t - this.bad < 1500) return 0;
    if (gap < 270) { this.run = 0; this.bad = t; return 0; } if (gap > 1300) { this.run = 1; return 0; }
    this.run++; this.gap += (gap - this.gap) * .3; const n = this.run < 4 ? 0 : this.run === 4 ? 4 : 1; this.steps += n; return n;
  }
  walking(t) { return this.run >= 4 && t - this.at < Math.max(850, this.gap * 1.6); }
  get speed() { return Math.max(.6, Math.min(2.2, STRIDE * 1000 / this.gap)); }
}
export const gapOf = (a, b) => { const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k; return { d: Math.hypot(x, y) * 6371000, a: Math.atan2(x, y) }; };
/** 定位：算出往哪個方向走、是不是在搭車；沒有晃動感應時也用來算距離 */
export class Compass {
  constructor() { this.pin = null; this.dir = null; this.at = -1e9; this.ride = -1e9; this.last = null; this.v = 0; }
  /** p = { lat, lon, acc, speed, heading, t }，回傳這次確定走了幾公尺 */
  fix(p) {
    const old = this.last; this.last = p; if (p.acc > 60) return 0;
    if (p.speed > RIDE) this.ride = p.t; if (!this.pin || p.t - this.pin.t > 60000) { this.pin = p; return 0; }
    const q = gapOf(this.pin, p), s = (p.t - this.pin.t) / 1000, need = Math.max(7, (p.acc + this.pin.acc) * .45); if (p.speed > .5 && p.speed <= RIDE && Number.isFinite(p.heading) && p.heading !== null && p.acc < 25) { this.dir = p.heading * Math.PI / 180; this.at = p.t; }
    if (q.d < need) return 0; this.pin = p; this.v = q.d / Math.max(1, s); if (this.v > RIDE) { this.ride = p.t; return 0; } this.dir = q.a; this.at = p.t; return old ? q.d : 0;
  }
  riding(t) { return t - this.ride < 12000; }
}
/** 收起手機這段時間走了幾公尺（直線）；太近、太快、不準都不算 */
export function awayWalk(a, b) { if (!a || !b || a.acc > 60 || b.acc > 60) return 0; const d = gapOf(a, b).d, s = (b.t - a.t) / 1000; return s > 15 && d > Math.max(35, (a.acc + b.acc) * .8) && d / s < AWAY ? d : 0; }

export const real = { on: false, m: 0, t: 0, steps: 0, bank: 0, geo: 'wait', motion: false };
let feet, sky, north = null, lock = null, watch = null, left = null, back = 0, gpsTill = 0, hooks = {};
const clock = () => performance.now();
const add = m => { real.m += m; real.bank += m; };
const onMotion = e => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; real.motion = true; const n = feet.feed(a.x, a.y, a.z, clock()); if (n && !sky.riding(Date.now())) { real.steps += n; add(n * STRIDE); } };
const onTurn = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h !== null && Number.isFinite(h)) north = h * Math.PI / 180; };
const onFix = q => {
  const c = q.coords, p = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, speed: c.speed ?? 0, heading: c.heading, t: q.timestamp > 1e12 ? q.timestamp : Date.now() }; real.geo = 'ok';
  if (left && back) { if (p.t < back - 2000) return; const m = awayWalk(left, p); if (m) { add(m); hooks.away?.(m); sky.pin = p; } if (m || p.acc <= 60 || Date.now() - back > 30000) left = null; }
  const m = sky.fix(p); if (m && !real.motion) { add(m); gpsTill = clock() + 6000; }
};
async function awake() { try { if (real.on && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch (e) {} }
const onSee = () => { if (document.hidden) { left = sky.last; back = 0; feet.run = 0; } else { back = Date.now(); awake(); } };
export const can = () => matchMedia('(pointer:coarse)').matches && ('DeviceMotionEvent' in window || 'geolocation' in navigator);
/** 一定要在按下按鈕的當下呼叫：iPhone 只准這時候問權限 */
export async function start(h) {
  if (real.on) return true; hooks = h; const ask = E => typeof E?.requestPermission === 'function' ? E.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  const both = [ask(window.DeviceMotionEvent), ask(window.DeviceOrientationEvent)]; feet = new Counter(); sky = new Compass(); Object.assign(real, { m: 0, t: Date.now(), steps: 0, bank: 0, geo: 'wait', motion: false }); north = left = null; back = gpsTill = 0;
  const [mo, or] = await Promise.all(both), moves = mo === 'granted' && 'DeviceMotionEvent' in window;
  if (moves) addEventListener('devicemotion', onMotion); if (or === 'granted') for (const n of ['deviceorientationabsolute', 'deviceorientation']) addEventListener(n, onTurn);
  const geo = await new Promise(ok => { if (!navigator.geolocation) return ok(false); const t = setTimeout(() => ok(true), 15000); watch = navigator.geolocation.watchPosition(q => { clearTimeout(t); onFix(q); ok(true); }, e => { if (e.code === 1) { real.geo = 'no'; clearTimeout(t); ok(false); } }, { enableHighAccuracy: true, maximumAge: 3000 }); });
  if (!geo) real.geo = 'no'; real.on = true; if (!geo && !moves) { stop(); return false; } document.addEventListener('visibilitychange', onSee); awake(); return true;
}
export function stop() { real.on = false; removeEventListener('devicemotion', onMotion); for (const n of ['deviceorientationabsolute', 'deviceorientation']) removeEventListener(n, onTurn); document.removeEventListener('visibilitychange', onSee); if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; lock?.release?.().catch(() => {}); lock = null; left = null; }
/** 現在走多快（公尺／秒）、往哪（弧度，北是 0；不知道就是 null）；沒在走回傳 null */
export function pace() {
  if (!real.on || sky.riding(Date.now())) return null; const t = clock(), feetOn = feet.walking(t); if (!feetOn && t > gpsTill) return null;
  return { v: feetOn ? feet.speed : Math.max(.6, Math.min(2.2, sky.v)), a: Date.now() - sky.at < 9000 ? sky.dir : north ?? sky.dir };
}
/** 把還沒用掉的真實距離領走（公尺） */
export const take = () => { const m = real.bank; real.bank = 0; return m; };
export const state = () => !real.on ? 'off' : sky.riding(Date.now()) ? 'ride' : pace() ? 'walk' : 'rest';
