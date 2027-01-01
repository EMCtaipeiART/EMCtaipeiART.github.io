// 走春牧羊的大地圖：一次只看一種東西（景點、花田、大花、貨物、同事），可以拖、可以放大；擠在一起的先合成一個數字，點一下就放大散開。
// 街道、公園、河直接照地圖資料畫，放大也清楚。只有要變的時候才重畫，不耗電。
import * as M from './herd-map.js?v=68';
import * as R from './herd-rules.js?v=68';
import { field, st } from './herd-save.js?v=68';
import { faceImg, paint } from './who.js?v=22';
import { now } from './cloud.js?v=22';
import { play } from './sound.js?v=21';
import * as GUIDE from './herd-guide.js?v=68';
import { POINTS, SIZES } from './herd-war.js?v=68';
import { groups, owners } from './herd-fort.js?v=68';
const $ = i => document.getElementById(i), pic = f => `art/herd/${f}.webp?v=12`, num = v => Math.round(v).toLocaleString(), safe = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TABS = [['spot', '景點'], ['field', '花田'], ['grand', '大花'], ['fort', '據點'], ['cargo', '貨物'], ['metro', '捷運'], ['folk', '同事']], PIN = 38, NEAR = 1900, DAY = 24 * R.HOUR;
let drawn = '', hooks = null, tab = 'spot', view = { x: 0, y: 0, s: 9000 }, items = [], pins = [], picked = null, group = null, box = 366, tall = 366, queued = false;
const far = q => Math.hypot(q.x - hooks.me.x, q.y - hooks.me.y), dist = q => { const v = far(q) / R.METRE; return v < 1000 ? `${Math.max(1, Math.round(v))} 公尺` : `${(v / 1000).toFixed(1)} 公里`; };
const WAY = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'], way = q => `往${WAY[(Math.round(Math.atan2(q.y - hooks.me.y, q.x - hooks.me.x) / Math.PI * 4) + 8) % 8]} ${dist(q)}`, days = v => v >= DAY ? `${Math.ceil(v / DAY)} 天` : `${Math.max(1, Math.ceil(v / R.HOUR))} 小時`;

/* ───── 每一頁有哪些東西：top 越大越優先顯示 ───── */
const LIST = {
  spot() { const got = R.spotsOf(st.p, now()); return M.SPOTS.map(q => { const ok = got.includes(`${q.i},0`), c = R.cardAt(q.i, 0, now())?.c, fresh = c && !(c in R.cardsOf(st.p)); return { id: 's' + q.i, x: q.x, y: q.y, n: q.n, im: pic(q.k), ok, go: q.i, top: (fresh && !ok ? 3 : 0) + (R.grandNeed(q.i) > R.GRAND.need ? 2 : 0), d: ok ? '今天拿過明信片了' : fresh ? '有還沒收集到的明信片' : '可以拿明信片' }; }); },
  field() { return R.FIELDLIST.map(i => { const f = R.fieldInfo(i), q = field(i), need = R.fieldNeed(i), p = q[1] / need, gifts = R.fieldGifts(st.p, i, q).length, mine = st.p.plot?.[i]; return { id: 'f' + i, x: f.x, y: f.y, n: f.n, im: pic(q[2] ? 'd-lamb' : 'd-sign'), ring: q[2] ? 1 : p, hot: gifts > 0, top: gifts * 9 + (q[2] ? 3 : p * 4) + need / 8000, d: `${q[2] ? `盛開中，還剩 ${days(q[2] + R.FIELD.ms - now())}` : `花力 ${num(q[1])}/${num(need)}`}${gifts ? `・有 ${gifts} 份禮物可以收` : mine?.[0] === q[0] && mine[1] >= R.FIELD.help ? '・有幫忙' : ''}` }; }); },
  grand() { return hooks.grands().map(q => ({ id: 'g' + q.i, go: q.i, x: q.x, y: q.y, n: q.n, im: pic(q.on ? 'b-' + q.b : q.p / q.need >= .5 ? 'b-bud' : 'b-sprout'), ring: q.on ? 1 : q.p / q.need, hot: q.on && !q.got, ok: q.on && !!q.got, top: q.on ? q.got ? 2 : 9 : q.p / q.need, d: q.on ? `開著，${q.left}・${q.got ? '收過了' : '可以收禮物'}` : `花力 ${num(q.p)}/${num(q.need)}` })); },
  fort() { return Object.keys(POINTS).map(k => { const i = Number(k), q = M.SPOTS[i], o = owners(i), big = POINTS[i] === 'l', says = groups(i).filter(g => g?.text); return { id: 'w' + i, go: i, fort: i, x: q.x, y: q.y, n: q.n, im: pic(q.k), hot: big && says.length > 0, top: (big ? 5 : POINTS[i] === 'm' ? 2 : 0) + (o.length ? 3 : 0), d: `${SIZES[POINTS[i]].n}・${o.length ? safe(o.join('、')) + '守著' : '沒人守'}${big ? says.map(g => `<br>「${safe(g.text)}」${safe(g.n)}`).join('') : ''}` }; }); },
  metro() { return [...R.STOPS.values()].map(q => ({ id: 'm' + q.i, go: q.i, x: q.x, y: q.y, n: q.n, im: pic(q.n === '台北車站' ? 'l-station' : 'l-mrt'), top: q.lines.length, d: q.lines.map(k => R.RAIL[k].n).join('、') + (q.by ? '・旁邊是' + q.by : '') })); },
  cargo() { const m = hooks.me, r = 7000, f = R.flockOf(st.p); return R.cargos(m.x - r, m.y - r, m.x + r, m.y + r, R.slotAt(now()), st.p.took || [], R.haulLv(st.p)).map(b => { const g = R.CARGO[b.c], can = R.canCarry(f, b.c); return { id: 'c' + b.id, x: b.x, y: b.y, n: g.n, im: pic('c-' + b.c), dim: !can, top: (can ? 9 : 0) + g.need / 5, d: `送 ${g.get}・要 ${g.need} 份力氣${g.el ? `，${R.TYPES[g.el]}羊加倍` : ''}` }; }); },
  folk() { return hooks.dots().map(f => ({ id: 'p' + f.n, x: f.x, y: f.y, n: f.n, who: f.n, on: f.on, top: f.on ? 9 : 0, d: f.on ? '正在散步' : f.ago })); }
};
const EMPTY = { fort: '', grand: '還沒有人開始種大花，帶羊在景點旁邊走就會累積花力', cargo: '附近沒有貨物，換個地方走走', folk: '還沒有同事來過', spot: '', field: '', metro: '' };
const TIP = { fort: '走到據點旁邊，派羊佔領或挑戰；大據點的公告在這裡就看得到', metro: '走到捷運站旁邊，就能搭車到其他開放的站', spot: '走到景點可以拿明信片，打勾的今天拿過了', field: '在公園裡種花、走過花叢都算花力，一起種到盛開', grand: '開著的大花走過去就能收一顆毛球', cargo: '只列出附近的貨物，灰色的是現在帶的羊搬不動', folk: '綠框的正在散步，點頭像看資訊' };

/* ───── 底圖 ───── */
/** 畫面的高度是多少地圖單位（寬度是 view.s） */
const high = () => view.s * tall / box, cv = () => $('chart'), px = v => v / view.s * box, X = x => px(x - view.x), Y = y => px(y - view.y);
function trace(c, p, shut) { c.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length; i++) c.lineTo(X(p[i][0]), Y(p[i][1])); if (shut) c.closePath(); }
const bounds = new Map(), seen = (o, m) => { let b = bounds.get(o); if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of o.p) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } bounds.set(o, b); } return b[2] + m > view.x && b[0] - m < view.x + view.s && b[3] + m > view.y && b[1] - m < view.y + high(); };
function base() {
  const e = cv(), z = Math.min(2, devicePixelRatio || 1), n = Math.round(box * z), o = Math.round(tall * z); if (e.width !== n || e.height !== o) { e.width = n; e.height = o; } const c = e.getContext('2d'); c.setTransform(z, 0, 0, z, 0, 0); c.fillStyle = '#bfe39a'; c.fillRect(0, 0, box, tall); c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#7cc466'; c.beginPath(); for (const g of M.PARKS) if (g && seen(g, 0)) trace(c, g.p, true); c.fill();
  for (const w of M.WATERS) if (seen(w, w.h)) { c.beginPath(); trace(c, w.p, !w.h); if (w.h) { c.strokeStyle = '#74c6e6'; c.lineWidth = Math.max(1, px(w.h * 2)); c.stroke(); } else { c.fillStyle = '#74c6e6'; c.fill(); } }
  const least = view.s > 80000 ? 100 : view.s > 26000 ? 60 : 0, l = M.WAYS.filter(r => r.c >= least && seen(r, 60)), w = r => r.c > 200 ? px(420) : Math.max(r.c > 100 ? 2.6 : r.c > 60 ? 1.8 : 1.1, px(r.c > 100 ? 120 : 84)); for (const top of [0, 1]) for (const r of l) { c.beginPath(); trace(c, r.p); c.lineWidth = w(r) + (top ? 0 : 1.8); c.strokeStyle = r.c > 200 ? '#c9ccd2' : top ? r.c > 100 ? '#fff0bf' : '#fffdf4' : '#d8b97e'; c.stroke(); }
  if (view.s < 11000) { c.font = '700 11px "PingFang TC","Heiti TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = '#fffdf4'; c.fillStyle = '#8a6a3c'; const used = new Set(), at = []; for (const q of M.signs(view.x, view.y, view.x + view.s, view.y + high())) { const x = X(q.x), y = Y(q.y); if (used.has(q.n) || x < 30 || y < 12 || x > box - 30 || y > tall - 12 || /巷/.test(q.n) && view.s > 5000 || at.some(o => Math.hypot(o[0] - x, o[1] - y) < 58)) continue; used.add(q.n); at.push([x, y]); c.save(); c.translate(x, y); c.rotate(q.a); c.strokeText(q.n, 0, 0); c.fillText(q.n, 0, 0); c.restore(); } }
  c.imageSmoothingQuality = 'high'; { const [a, b, d, f] = M.WORLD; c.drawImage(hooks.veil, X(a), Y(b), px(hooks.veil.width * hooks.FOG), px(hooks.veil.height * hooks.FOG)); c.fillStyle = '#fff6e8'; c.beginPath(); c.rect(0, 0, box, tall); c.rect(X(a) + 2, Y(b) + 2, px(hooks.veil.width * hooks.FOG) - 4, px(hooks.veil.height * hooks.FOG) - 4); c.fill('evenodd'); }
}

/* ───── 圖釘：先放重要的，太近的併進旁邊那一個 ───── */
function layout() {
  const l = items.map(q => ({ ...q, no: nth(q), px: X(q.x), py: Y(q.y), more: [] })).filter(q => q.px > -20 && q.py > -20 && q.px < box + 20 && q.py < tall + 20).sort((a, b) => (b.id === picked) - (a.id === picked) || !!b.no - !!a.no || b.top - a.top || far(a) - far(b)); pins = [];
  for (const q of l) { let by = null, d = PIN; for (const o of pins) { const e = Math.hypot(o.px - q.px, o.py - q.py); if (e < d) { d = e; by = o; } } if (by) by.more.push(q); else pins.push(q); }
  const me = { x: X(hooks.me.x), y: Y(hooks.me.y) }, rect = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2], hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], used = pins.map(q => rect(q.px, q.py, PIN, PIN)); used.push(rect(me.x, me.y, 22, 22));
  for (const q of pins) { if (q.more.length && q.id !== picked) continue; const w = q.n.length * 11.5 + 6, r = rect(q.px, q.py + 27, w, 15); if (r[0] < 0 || r[2] > box || r[3] > tall || used.some(o => hit(o, r))) continue; used.push(r); q.label = true; }
}
const ringOf = q => q.ring === undefined ? '' : `background:conic-gradient(${q.ring >= 1 ? '#ff8a2b' : '#2fae4f'} ${Math.max(2, q.ring * 100)}%,#e9d9b4 0)`;
const pin = (q, i) => `<button data-pin="${i}" class="${q.who ? 'man' : ''}${q.on ? ' on' : ''}${q.hot ? ' hot' : ''}${q.dim ? ' dim' : ''}${q.id === picked ? ' sel' : ''}" style="left:${q.px.toFixed(1)}px;top:${q.py.toFixed(1)}px;${ringOf(q)}" aria-label="${safe(q.n)}${q.more.length ? `和附近 ${q.more.length} 個` : ''}">${q.who ? faceImg(q.n) : `<i style="background-image:url(${q.im})"></i>`}${q.more.length ? `<em>${q.more.length + 1}</em>` : q.ok ? '<u></u>' : ''}${q.no ? `<s>${q.no}</s>` : ''}${q.label ? `<b>${safe(q.n)}</b>` : ''}</button>`;
/** 這個景點是路線的第幾站（沒有是 0） */
const nth = q => q.go === undefined ? 0 : (st.p.nav?.l || []).indexOf(q.go) + 1;
/** 下面那一列：排好的路線有幾站、多遠，按了就開始 */
function course() { const e = $('course'), q = GUIDE.info(), on = GUIDE.active(); e.hidden = !q.l.length; if (!q.l.length) return; const html = `<button data-route="1"><b>路線 ${q.l.length} 站</b><small>${q.d ? GUIDE.far(q.d) : '計算中…'}</small></button><button data-go="${on ? '' : 1}" class="${on ? 'less' : ''}">${on ? '暫停' : '開始導航'}</button>`; if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } }
function info() {
  const e = $('about'), q = items.find(v => v.id === picked); if (group) { e.innerHTML = `<p>這裡有 ${group.length} 個，點一個看</p><div class="pick">${group.map(v => `<button data-item="${safe(v.id)}">${safe(v.n)}</button>`).join('')}</div>`; return; }
  e.innerHTML = q ? `<div><b>${safe(q.n)}</b><small>${q.d}</small></div><em>${way(q)}</em>${q.go === undefined ? '' : `<button data-add="${q.go}" class="${nth(q) ? 'less' : ''}">${nth(q) ? '移出路線' : '加入路線'}</button>`}${q.fort === undefined ? '' : `<button data-fort-see="${q.fort}">守方</button>`}${q.who ? `<button data-person="${safe(q.who)}">看資訊</button>` : ''}` : `<p>${items.length ? TIP[tab] : EMPTY[tab] || TIP[tab]}</p>`;
}
/** 縮到最小剛好看到整個市區 */
const most = () => Math.max(M.WORLD[2] - M.WORLD[0], (M.WORLD[3] - M.WORLD[1]) * box / tall) * 1.06;
function draw() {
  queued = false; if (!$('big').classList.contains('on')) return; view.s = clamp(view.s, NEAR, most()); const [x0, y0, x1, y1] = M.WORLD, m = view.s * .2; view.x = clamp(view.x, x0 - m, Math.max(x0 - m, x1 + m - view.s)); view.y = clamp(view.y, y0 - m, Math.max(y0 - m, y1 + m - high()));
  { const h = R.HOMEX, v = R.HOMEY, r = hooks.rim + 3000, a = Math.max(view.x, h - r), b = Math.max(view.y, v - r), d = Math.min(view.x + view.s, h + r), f = Math.min(view.y + high(), v + r); if (a < d && b < f) M.load(a, b, d, f)?.then(redraw, () => {}); }   // 看到哪裡讀到哪裡，還有霧的地方先不讀
  base(); GUIDE.chart(cv().getContext('2d'), X, Y, view.x, view.y, view.x + view.s, view.y + high(), 4); course(); layout(); const e = $('pins'); e.innerHTML = pins.map(pin).join('') + `<span class="here" style="left:${X(hooks.me.x)}px;top:${Y(hooks.me.y)}px"></span>`; if (tab === 'folk') paint(e);
}
const fit = () => { const e = $('plan'); box = e.clientWidth; tall = e.clientHeight; };
const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
/** 以畫面上 (x, y) 為中心放大或縮小 */
function zoom(k, x = box / 2, y = tall / 2) { const s = clamp(view.s / k, NEAR, most()); view.x += x / box * (view.s - s); view.y += y / box * (view.s - s); view.s = s; group = null; redraw(); }
function center(x, y, s = view.s) { view = { x: x - s / 2, y: y - s * tall / box / 2, s }; }
const list = () => LIST[tab]().filter(q => q.who || !hooks.inFog(q.x, q.y)); let fingers = 0;
/** 開著的時候跟著雲端更新：同事走到哪、花田長到哪 */
export function liveAtlas() { if (!$('big').classList.contains('on')) return; { const q = GUIDE.info(), k = q.l.map(v => v.i) + '|' + Math.round(q.d); if (k !== drawn) { drawn = k; course(); redraw(); } } if (fingers || group) return; const l = list(); if (JSON.stringify(l) === JSON.stringify(items)) return; items = l; info(); redraw(); }
function choose(v) { tab = v; picked = group = null; items = list(); if (v === 'field' && view.s < 15000) center(view.x + view.s / 2, view.y + high() / 2, 15000); for (const b of $('big').querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === v); info(); redraw(); }
function press(i) {
  const q = pins[i]; if (!q) return; play('tap'); if (q.more.length) { const all = [q, ...q.more], w = Math.max(...all.map(v => v.x)) - Math.min(...all.map(v => v.x)), h = Math.max(...all.map(v => v.y)) - Math.min(...all.map(v => v.y)); if (view.s > NEAR * 1.05 && Math.max(w, h) > NEAR * .04) { center((Math.max(...all.map(v => v.x)) + Math.min(...all.map(v => v.x))) / 2, (Math.max(...all.map(v => v.y)) + Math.min(...all.map(v => v.y))) / 2, clamp(Math.max(w, h) * 1.9, Math.max(NEAR, view.s / 4), view.s / 1.7)); picked = group = null; info(); return redraw(); } group = all; picked = null; info(); return redraw(); }
  group = null; picked = q.id; info(); redraw();
}
export function openAtlas(h) {
  hooks = h; const e = $('big'); e.classList.add('on'); course(); fit(); center(h.me.x, h.me.y, 9000); choose(tab);
}
export const shutAtlas = () => $('big').classList.remove('on');
{ // 拖著移動、兩指或滾輪放大縮小
  const e = $('plan'), at = new Map(); let gap = 0, slid = 0;
  const spot = v => { const r = e.getBoundingClientRect(); return [v.clientX - r.left, v.clientY - r.top]; };
  e.addEventListener('pointerdown', v => { at.set(v.pointerId, spot(v)); fingers = at.size; if (at.size === 1) slid = 0; gap = 0; });
  e.addEventListener('pointermove', v => { const a = at.get(v.pointerId); if (!a) return; const b = spot(v); at.set(v.pointerId, b); slid += Math.hypot(b[0] - a[0], b[1] - a[1]); if (at.size === 1) { if (slid < 6) return; e.setPointerCapture?.(v.pointerId); view.x -= (b[0] - a[0]) / box * view.s; view.y -= (b[1] - a[1]) / box * view.s; return redraw(); } const [p, q] = [...at.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap && d > 10) zoom(d / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); gap = d; });
  const up = v => { at.delete(v.pointerId); setTimeout(() => { fingers = at.size; }, 60); gap = 0; }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, up);
  e.addEventListener('wheel', v => { v.preventDefault(); const [x, y] = spot(v); zoom(Math.exp(-v.deltaY * .0022), x, y); }, { passive: false });
  e.addEventListener('click', v => { if (slid >= 6) return; const b = v.target.closest('[data-pin]'); if (b) return press(Number(b.dataset.pin)); if (picked || group) { picked = group = null; info(); redraw(); } });
  $('big').addEventListener('click', v => { const b = v.target.closest('button'); if (!b || b.dataset.pin) return; play('tap'); if (b.dataset.fortSee) { shutAtlas(); return hooks.fort(Number(b.dataset.fortSee)); } if (b.dataset.tab) return choose(b.dataset.tab); if (b.dataset.zoom) return zoom(Number(b.dataset.zoom)); if (b.id === 'locate') { center(hooks.me.x, hooks.me.y, Math.min(view.s, 9000)); group = null; return redraw(); } if (b.dataset.item) { picked = b.dataset.item; group = null; info(); return redraw(); } if (b.dataset.add) { const i = Number(b.dataset.add), l = st.p.nav?.l || [], had = l.includes(i); if (!had && l.length >= R.NAVS) return hooks.say(`一條路線最多 ${R.NAVS} 站`); const r = GUIDE.set(had ? l.filter(v => v !== i) : [...l, i]); if (r.error) return hooks.say(r.error); info(); course(); return redraw(); } if (b.dataset.route) { shutAtlas(); return hooks.route(); } if (b.dataset.go !== undefined) { if (hooks.go(!!b.dataset.go)) shutAtlas(); return course(); } if (b.dataset.person) { shutAtlas(); return hooks.who(b.dataset.person); } if (b.className === 'x') shutAtlas(); });
  addEventListener('resize', () => { if ($('big').classList.contains('on')) { fit(); redraw(); } });
}
