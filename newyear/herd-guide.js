// 走春牧羊的導航：照著排好的路線自動走，地上畫指引線；離線或收起畫面時人物也照路線走。找路在 herd-nav.js，路線和一日券存在 st.p.nav、st.p.pass。
import * as M from './herd-map.js?v=63';
import * as R from './herd-rules.js?v=63';
import * as N from './herd-nav.js?v=63';
import { act, st, trek } from './herd-save.js?v=63';
import { now } from './cloud.js?v=20';
const REST = 4, AWAY = 20000, TAU = Math.PI * 2;   // REST：到站停幾秒，來得及拿明信片；AWAY：離開多久才算離線
let h = null, legs = [], sig = '', job = 0, busy = false, again = 0, rest = 0, hand = -9, stuck = null, t = 0;
export const setup = o => { h = o; };
export const nameOf = i => M.place(i, 0)?.n || '';
export const active = () => R.navOn(st.p, now());
const box = l => [Math.min(...l.map(q => q.x)) - 6000, Math.min(...l.map(q => q.y)) - 6000, Math.max(...l.map(q => q.x)) + 6000, Math.max(...l.map(q => q.y)) + 6000];
/** 從現在的位置重算整條路線；街道還沒讀進來就先讀 */
async function plot() {
  const l = st.p.nav?.l || [], id = ++job; sig = l.join(); stuck = null; if (!l.length) { legs = []; return true; } busy = true;
  try { await M.load(...box([h.me, ...l.map(i => M.place(i, 0))])); if (id !== job) return false; legs = N.plan({ x: h.me.x, y: h.me.y }, l, h.fog); again = 0; return true; } catch (e) { if (id === job) { legs = []; again = t + 8; h.say('那一帶的街道讀不到，等一下再試', 3200); } return false; } finally { if (id === job) busy = false; }
}
/** 改路線：l 是景點編號，on 是要不要開始走 */
export function set(l, on = !!st.p.nav?.on) { const r = act({ k: 'nav', l, on: on && l.length > 0 }); if (!r.error) { rest = 0; plot(); } return r; }
/** 介面要的資料：每一站多遠、總共多遠 */
export const info = () => ({ wait: busy || again > 0, l: (st.p.nav?.l || []).map((i, n) => ({ i, n: nameOf(i), d: legs[n]?.i === i ? legs[n].d : 0, ok: legs[n]?.i === i ? !!legs[n].l : true })), d: legs.reduce((a, q) => a + q.d, 0) });
/** 目前這一段離下一個轉折點的線有多遠：被手動帶開就要重新算 */
const strayed = () => { const q = legs[0]?.l; if (!q || q.length < 2) return true; const [a, b] = q, dx = b[0] - a[0], dy = b[1] - a[1], s = Math.max(0, Math.min(1, ((h.me.x - a[0]) * dx + (h.me.y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * s - h.me.x, a[1] + dy * s - h.me.y) > 40; };
function arrived() {
  const l = st.p.nav.l, n = nameOf(l[0]), left = l.slice(1), r = act({ k: 'nav', l: left, on: true }); if (r.error) return; legs.shift(); sig = left.join(); stuck = null; rest = t + REST; h.arrive(n, left.length ? nameOf(left[0]) : '');
}
/** 每格問一次要往哪走：回傳 [dx, dy]，不用導航就是 null。free 是這一格玩家沒有自己在走 */
export function step(dt, free) {
  t += dt; const p = st.p; if (!p?.nav?.l.length) { if (sig) { sig = ''; legs = []; } return null; } if (sig !== p.nav.l.join() && !busy) plot(); if (again && t > again && !busy) { again = 0; plot(); }
  if (!free) { hand = t; stuck = null; return null; } if (!active() || busy || again || t < rest || t - hand < 1.2) return null; if (!legs.length) return null;
  if (hand > 0) { hand = -9; if (strayed()) { plot(); return null; } }   // 玩家自己走開過：從現在的位置重新接回路線
  if (!legs[0].l) { const n = nameOf(p.nav.l[0]); set(p.nav.l.slice(1), true); h.say(`${n}現在走不到，先跳過`, 3000); return null; }
  const l = legs[0].l, me = h.me; while (l.length > 1 && Math.hypot(l[1][0] - me.x, l[1][1] - me.y) < (l.length > 2 ? 16 : 10)) l.shift(); if (l.length < 2) { arrived(); return null; }
  if (!stuck || Math.hypot(me.x - stuck.x, me.y - stuck.y) > 60) stuck = { x: me.x, y: me.y, t, n: stuck?.n || 0 }; else if (t - stuck.t > 2.5) { const n = stuck.n + 1; if (n > 1) { const q = l.slice(1).find(v => Math.hypot(v[0] - me.x, v[1] - me.y) > 12 && M.street(...v) && !h.fog(...v)); if (n < 4 && q && Math.hypot(q[0] - me.x, q[1] - me.y) < 500) { [me.x, me.y] = q; me.vx = me.vy = 0; while (l[1] !== q) l.shift(); stuck = { x: me.x, y: me.y, t, n }; return null; } }   // 重算過還是走不動：直接跨到路線的下一個轉折點
    if (n > 3) { set(p.nav.l, false); h.say('前面走不過去，導航先暫停', 3600); return null; } plot().then(() => { stuck = { x: me.x, y: me.y, t, n }; }); return null; }
  return [l[1][0] - me.x, l[1][1] - me.y];
}
/** 路程加時間 */
export const far = d => { const v = d / R.METRE; return `${v < 1000 ? `${Math.max(1, Math.round(v))} 公尺` : `${(v / 1000).toFixed(1)} 公里`}・約 ${Math.max(1, Math.round(d / R.SPEED / 60))} 分`; };
/** 還剩多遠到下一站、到終點 */
export function left() { let a = 0, b = 0; legs.forEach((q, n) => { if (!q.l) return; const d = n ? q.d : Math.hypot((q.l[1] || q.l[0])[0] - h.me.x, (q.l[1] || q.l[0])[1] - h.me.y) + N.long(q.l.slice(1)); if (!n) a = d; b += d; }); return [a, b]; }
/** 離線 ms 這麼久：人物照著路線走到哪裡。回傳 { x, y, d 走了多遠, n 到了哪幾站, end 走完了沒 }，沒在導航就是 null */
export async function drift(ms) {
  const p = st.p, was = p?.nav; if (!was?.on || !was.l.length || ms < AWAY) return null; const max = R.driftMax(p, now() - ms, now()); if (max < 200 || !await plot() || !legs.some(q => q.l)) return null;
  const q = N.along(legs, max), l = was.l.slice(q.done), n = was.l.slice(0, q.done).filter((_, k) => legs[k].l).map(nameOf); if (q.d < 80) return null; trek(q.d, q.l); act({ k: 'nav', l, on: l.length > 0 && R.passOn(p, now()) }); h.me.x = q.x; h.me.y = q.y; await plot(); return { x: q.x, y: q.y, d: q.d, n, end: !l.length };
}
/* ───── 畫：發亮的指引線，箭頭順著路往前跑；每一站一個號碼 ───── */
const lines = () => legs.filter(q => q.l && q.l.length > 1);
function trace(c, l, x0, y0, x1, y1, f = q => q) { let pen = false; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) { pen = false; continue; } if (!pen) c.moveTo(...f(a)); c.lineTo(...f(b)); pen = true; } }
export function draw(c, X, Y, W, H) {
  if (!lines().length) return; const go = active(), me = h.me; c.save(); c.translate(-X, -Y); c.lineJoin = c.lineCap = 'round';
  lines().map((q, n) => [q, n]).reverse().forEach(([q, n]) => { const l = q === legs[0] ? [[me.x, me.y], ...q.l.slice(1)] : q.l, path = () => { c.beginPath(); trace(c, l, X - 40, Y - 40, X + W + 40, Y + H + 40); }; c.globalAlpha = n ? .45 : go ? 1 : .6;
    path(); c.strokeStyle = '#ffffffb0'; c.lineWidth = 24; c.stroke(); c.strokeStyle = go ? '#ff8a1f' : '#9a8f7c'; c.lineWidth = 15; c.stroke(); c.strokeStyle = go ? '#ffc44d' : '#c9bfae'; c.lineWidth = 7; c.stroke();
    if (n) return; let s = go ? (t * 90) % 46 : 0; c.fillStyle = '#fff'; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), out = Math.max(a[0], b[0]) < X - 20 || Math.min(a[0], b[0]) > X + W + 20 || Math.max(a[1], b[1]) < Y - 20 || Math.min(a[1], b[1]) > Y + H + 20; if (out) { s = ((s - d) % 46 + 46) % 46; continue; } const r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (; s < d; s += 46) { const x = a[0] + (b[0] - a[0]) * s / d, y = a[1] + (b[1] - a[1]) * s / d; if (x < X - 20 || x > X + W + 20 || y < Y - 20 || y > Y + H + 20) continue; c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -7); c.lineTo(-1.5, 0); c.lineTo(-5, 7); c.fill(); c.restore(); } s -= d; }
  }); c.globalAlpha = 1;
  legs.forEach((q, n) => { const e = q.l?.at(-1); if (!e || e[0] < X - 60 || e[0] > X + W + 60 || e[1] < Y - 60 || e[1] > Y + H + 60) return; const u = (t * .6 + n * .3) % 1; c.strokeStyle = '#ff8a1f'; c.lineWidth = 4; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(e[0], e[1], 24 + u * 34, (24 + u * 34) * .55, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#d8341f'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(e[0], e[1], 17, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '900 18px "PingFang TC","Heiti TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n + 1, e[0], e[1] + 1); }); c.restore();
}
/** 小地圖和大地圖：X、Y 把地圖座標換成畫面座標，看不到的範圍先略過 */
export function chart(c, X, Y, x0, y0, x1, y1, w) { const l = lines(); if (!l.length) return; c.save(); c.lineJoin = c.lineCap = 'round'; for (const [a, b] of [['#fff', w + 3], ['#ff6a1a', w]]) { c.strokeStyle = a; c.lineWidth = b; c.beginPath(); for (const q of l) trace(c, q === legs[0] ? [[h.me.x, h.me.y], ...q.l.slice(1)] : q.l, x0, y0, x1, y1, p => [X(p[0]), Y(p[1])]); c.stroke(); } c.restore(); }
