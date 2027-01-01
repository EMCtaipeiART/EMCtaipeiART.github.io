// 走春牧羊的同事：附近的同事和他們的羊群。正在玩的會走動，離線的留在最後的位置休息。位置每十幾秒更新一次，中間用走的補起來。
import { street, toRoad } from './herd-map.js?v=68';
import * as R from './herd-rules.js?v=68';
import { folk } from './herd-save.js?v=68';
import { now } from './cloud.js?v=22';
import { atlasOf, walkOf } from './who.js?v=22';
const LIVE = 60000, SEE = 1500, MOST = 6, LAMBS = 8, TAU = Math.PI * 2, crew = new Map(), looks = new Map();
export const live = f => now() - f.at < LIVE;
/** 人物橫排 12 個角度縮成固定大小，順便找腳底在哪 */
export function prep(im, s = 210) { const h = im.height, n = Math.min(12, Math.round(im.width / h)), e = document.createElement('canvas'); e.width = s * n; e.height = s; const q = e.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, h * n, h, 0, 0, s * n, s); const d = q.getImageData(0, 0, s, s).data; let foot = s - 1; for (; foot > s / 2; foot--) { let hit = 0; for (let x = 0; x < s; x++) if (d[(foot * s + x) * 4 + 3] > 60) hit++; if (hit > 3) break; } return { c: e, n, s, foot: (foot + 1) / s }; }
/** 加上元宇宙的走路圖：同樣 12 個角度，兩排是左腳和右腳跨出去 */
export function legs(a, im) { const e = document.createElement('canvas'); e.width = a.s * 12; e.height = a.s * 2; const q = e.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, e.width, e.height); a.walk = e; }
export const PACE = 22;   // 走幾步距換一格：站、左腳、站、右腳
/** 畫一個人；step 是走了多遠，-1 是站著。沒有走路圖的人維持彈跳 */
export function body(c, a, x, y, face, step, hop = 0) {
  const z = 104, col = a.s * (face % a.n); c.save(); if (step >= 0 && a.walk) { const q = Math.floor(step / PACE) % 4, up = Math.abs(Math.cos((step / PACE - .5) * Math.PI / 2)) * 3.2; c.translate(x, y - up); c.drawImage(q % 2 ? a.walk : a.c, col, q === 3 ? a.s : 0, a.s, a.s, -z / 2, -z * a.foot, z, z); }
  else { const w = step >= 0 ? step * .052 : 0; c.translate(x, y - (step >= 0 ? Math.abs(Math.sin(w)) * 6 : hop)); c.rotate(Math.sin(w) * .035); c.drawImage(a.c, col, 0, a.s, a.s, -z / 2, -z * a.foot, z, z); } c.restore();
}
function look(n) { if (!looks.has(n)) { looks.set(n, null); atlasOf(n).then(im => { looks.set(n, prep(im)); if (looks.size > 9) for (const k of looks.keys()) if (!crew.has(k)) { looks.delete(k); break; } }).catch(() => {}); } return looks.get(n); }
function stroll(n) { const a = looks.get(n); if (a && !a.asked) { a.asked = 1; walkOf(n).then(im => { if (im) legs(a, im); }).catch(() => {}); } }   // 真的看到對方在走才去讀走路圖
/** 每 0.3 秒：看看誰在附近，回傳最近、可以打招呼的那位 */
export function scan(me, met) {
  const l = [...folk].map(([n, f]) => ({ n, f, d: Math.hypot(f.x - me.x, f.y - me.y) })).filter(q => q.d < SEE).sort((a, b) => a.d - b.d).slice(0, MOST), on = new Set(l.map(q => q.n)); for (const n of crew.keys()) if (!on.has(n)) crew.delete(n);
  for (const { n, f: g } of l) {
    const o = street(g.x, g.y) ? g : toRoad(g.x, g.y), f = o ? { ...g, x: o.x, y: o.y } : g; let a = crew.get(n); if (!a) crew.set(n, a = { n, x: f.x, y: f.y, dx: 0, dy: 1, face: 0, step: 0, l: [], hi: -9 }); if (Math.hypot(f.x - a.x, f.y - a.y) > 1800) { a.x = f.x; a.y = f.y; a.l = []; } a.tx = f.x; a.ty = f.y; a.on = live(f); a.o = f.o; look(n);
    const kinds = R.unpack(f.f).slice(0, 16), show = kinds.length > LAMBS ? kinds.filter((_, i) => Math.floor(i * LAMBS / kinds.length) !== Math.floor((i - 1) * LAMBS / kinds.length)) : kinds; if (a.key !== f.f) { a.key = f.f; a.l = show.map((b, i) => a.l[i] ? { ...a.l[i], b } : { b, x: a.x + Math.sin(i * 2.4) * 60, y: a.y + 50 + Math.cos(i * 2.4) * 24, dir: i % 2 ? 1 : -1, h: i * 1.7, v: 'f', z: .88 + (i * 7 % 5) * .05 }); }
  }
  let best = null, d = R.HAIL; for (const a of crew.values()) { const q = Math.hypot(a.x - me.x, a.y - me.y); if (q < d && !met.includes(a.n)) { d = q; best = a.n; } } return best;
}
export function step(dt, t, me) {
  for (const a of crew.values()) {
    let x = a.tx - a.x, y = a.ty - a.y, d = Math.hypot(x, y); const v = d < 6 ? 0 : Math.min(a.on ? R.SPEED * 1.15 : 60, d * 1.2 + 20); a.go = v > 14; if (a.go) { a.dx = x / d; a.dy = y / d; a.x += a.dx * v * dt; a.y += a.dy * v * dt; a.step += v * dt; stroll(a.n); a.face = (Math.round(Math.atan2(a.dx, a.dy) / (TAU / 12)) + 12) % 12; } else if (a.on || t - a.hi < 4) { const r = Math.hypot(me.x - a.x, me.y - a.y); a.face = r < 260 ? (Math.round(Math.atan2(me.x - a.x, me.y - a.y + 60) / (TAU / 12)) + 12) % 12 : 0; } else a.face = 0;
    for (const o of [me, ...crew.values()]) if (o !== a) { const X = a.x - o.x || .1, Y = a.y - o.y, r = Math.hypot(X, Y); if (r < 74) { a.x += X / r * (74 - r) * dt * 4; a.y += Y / r * (74 - r) * dt * 4; } }   // 不疊在一起
    a.l.forEach((s, i) => { const n = i + .8, g = i * 2.4, bx = a.go ? -a.dx * (46 + n * 13) - a.dy * Math.sin(g) * 40 : Math.sin(g) * (52 + n * 6), by = a.go ? -a.dy * (40 + n * 11) + a.dx * Math.sin(g) * 34 : 34 + Math.cos(g) * (22 + n * 3); let X = a.x + bx - s.x, Y = a.y + by - s.y; const r = Math.hypot(X, Y), w = r < 8 ? 0 : Math.min(a.go ? 270 : 80, r * (a.go ? 3 : 1.3)); s.go = w > 18; if (!s.go) { if (t - (s.turn || 0) > 1) s.v = 'f'; return; } X /= r; Y /= r; s.x += X * w * dt; s.y += Y * w * dt; s.h += dt * (5 + w * .035); if (t - (s.turn || 0) > .25) { s.v = Math.abs(Y) < Math.abs(X) * 1.1 ? 's' : Y > 0 ? 'f' : 'b'; s.turn = t; if (Math.abs(X) > .2) s.dir = X > 0 ? 1 : -1; } });
  }
}
/** 打過招呼：頭上冒出一句話 */
export const cheer = (n, t) => { const a = crew.get(n); if (a) a.hi = t; };
const ago = v => v < 3600000 ? `${Math.max(1, Math.round(v / 60000))} 分鐘前` : v < 86400000 ? `${Math.round(v / 3600000)} 小時前` : `${Math.round(v / 86400000)} 天前`;
export function draw(c, k, X, Y, W, H, t) {   // k：herd.js 給的工具 { put, sh, sheep }
  for (const a of crew.values()) {
    for (const s of a.l) if (s.x > X - 40 && s.x < X + W + 40 && s.y > Y - 10 && s.y < Y + H + 70) k.sheep(s, a.o);
    if (a.x < X - 80 || a.x > X + W + 80 || a.y < Y - 20 || a.y > Y + H + 150) continue;
    k.put(a.y, () => {
      const x = a.x - X, y = a.y - Y, cheer = t - a.hi < 3.5, hop = cheer ? Math.abs(Math.sin(t * 7)) * 9 : 0, im = looks.get(a.n); k.sh(x, y - 2, 54, 20); if (k.shield && im) k.shield(x, y); if (im) body(c, im, x, y, a.face, a.go ? a.step : -1, hop);
      const f = folk.get(a.n), sub = a.on || !f ? '' : `${ago(now() - f.at)}來過`; c.save(); c.textAlign = 'center'; c.font = '800 13px "PingFang TC","Heiti TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; const w = c.measureText(a.n).width + 28, top = y - 116; c.fillStyle = '#fffaf0f2'; c.strokeStyle = a.on ? '#1c9a3f' : '#d79b36'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - w / 2, top, w, 21, 11); c.fill(); c.stroke(); c.fillStyle = a.on ? '#25b84d' : '#c9ae83'; c.beginPath(); c.arc(x - w / 2 + 10, top + 10.5, 4, 0, TAU); c.fill(); c.fillStyle = '#7a2b12'; c.fillText(a.n, x + 5, top + 15.5);
      if (sub) { c.font = '700 11px "PingFang TC","Heiti TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = '#fffaf0'; c.strokeText(sub, x, top - 6); c.fillText(sub, x, top - 6); }
      if (cheer) { const q = Math.min(1, (t - a.hi) * 5), txt = '新年快樂！'; c.translate(x, top - 6); c.scale(q, q); c.font = '900 15px "PingFang TC","Heiti TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; const u = c.measureText(txt).width + 26; c.fillStyle = '#e8372c'; c.beginPath(); c.roundRect(-u / 2, -32, u, 28, 14); c.fill(); c.beginPath(); c.moveTo(-7, -5); c.lineTo(7, -5); c.lineTo(0, 4); c.fill(); c.fillStyle = '#fff4d6'; c.fillText(txt, 0, -12.5); } c.restore();
    });
  }
}
/** 小地圖和全島圖上的點 */
export const dots = () => [...folk].map(([n, f]) => ({ ...f, n, on: live(f), b: f.b || 0, ago: live(f) ? '' : `${ago(now() - f.at)}來過` }));
/** 地圖上這一點踩到哪位同事；疊在一起時選前面那位 */
export const at = (x, y) => [...crew.values()].filter(a => Math.abs(x - a.x) < 34 && y < a.y + 10 && y > a.y - 130).sort((a, b) => b.y - a.y)[0] || null;
