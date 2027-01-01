// 走春牧羊的進度與花。先在手機上照規則做給玩家看，再把這段時間走的路、做的事、種的花一起送到雲端；雲端回來的才算數。
// 沒登入就只存在這台裝置，仍看得到大家種的花。
import * as R from './herd-rules.js?v=68';
import { call, token, now } from './cloud.js?v=22';
const KEY = 'newyearHerd', copy = o => JSON.parse(JSON.stringify(o)), blank = () => ({ walk: 0, away: 0, real: 0, trek: 0, path: [], acts: [], sown: {}, wet: {}, grand: {}, field: {}, n: 0 });
export const st = { p: null, online: !!token(), msg: '', gold: null, went: null };   // gold：手上的遊戲幣
let base = null, pend = blank(), fly = null, busy = false, turn = 0, due = 0, me = null, wait = 0;
export const folk = new Map();    // 同事 → { x, y, at, f }
let folkAt = 0; export const isle = { n: 0, area: 0, known: false, grand: {}, news: [], field: {}, ripe: [], war: {} };   // 全公司種了幾朵花、霧散到第幾區、據點誰在守
/** 公共頻道、私人訊息、動態：每次跟雲端說話都順便帶回新內容。多問 2 秒以前的，同一則用時間加名字認 */
export const wire = { talk: [], feed: [], box: {}, at: 0, first: true, fresh: [] };
const since = () => ({ since: Math.max(0, wire.at - 2000) });
function wired(w) {
  for (const k of ['talk', 'feed']) { for (const q of w[k]) { if (wire[k].some(o => o.t === q.t && o.n === q.n)) continue; wire[k].push(q); wire.at = Math.max(wire.at, q.t); if (now() - q.t < (wire.first ? 1800000 : 600000)) wire.fresh.push(q); } wire[k] = wire[k].slice(-120); }
  for (const n in w.box) if (w.box[n].n && !wire.first && w.box[n].t > (wire.box[n]?.t || 0)) wire.fresh.push({ t: w.box[n].t, n, k: 'dm' }); wire.box = w.box; wire.first = false; dispatchEvent(new Event('herdwire'));
}
/** talk 讀新訊息（to 是私人訊息的對象，會記成看過了）、say 說一句話 */
export async function chat(op, body) { const j = await call('herd', op, { ...since(), ...body }); if (j.wire) wired(j.wire); return j; }
const meet = j => { if (j.me) st.me = j.me; if (j.war) isle.war = j.war; if (j.paid) st.msg = `守點獎勵：${j.paid.map(q => (q.b ? `${R.BREEDS[q.b].n}的毛球` : '年糕 1 份')).join('、')}`; if (j.wire) wired(j.wire); if (j.balance !== undefined) st.gold = j.balance; if (j.grand) { if (isle.fresh) for (const i in j.grand) if (j.grand[i][2] && !(isle.grand[i]?.[0] === j.grand[i][0] && isle.grand[i][2]) && now() - j.grand[i][2] < 600000) isle.news.push(Number(i)); isle.grand = j.grand; } if (j.field) { if (isle.fresh) for (const i in j.field) if (j.field[i][2] && !(isle.field[i]?.[0] === j.field[i][0] && isle.field[i][2]) && now() - j.field[i][2] < 600000) isle.ripe.push(Number(i)); isle.field = j.field; } isle.fresh ||= !!j.grand; if (j.isle) { isle.n = j.isle.n; isle.area = R.areaOf(isle.n); isle.known = true; } if (!j.folk) return; folkAt = now(); folk.clear(); for (const n in j.folk) folk.set(n, j.folk[n]); };
export const lands = new Map();   // 區碼 → { c: {格: 花}, at: 讀取時間, ok: 可以種了 }
const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
let mine = {}, when = {};        // 沒登入的人自己種的花、每塊地最後照顧的時間
const land = k => ({ c: mine[k] ||= {}, t: when[k] ||= {} });
const soak = (p, w) => { for (const k in w) for (const i in w[k]) R.pour(p, k, Number(i), w[k][i], now()); };
function rebuild() { const p = copy(base); R.today(p, now()); for (const b of [fly, pend]) if (b) { R.stride(p, b.walk + b.away + b.trek, now(), base.at); R.stroll(p, b.real, now()); for (const a of b.acts) R.act(p, a, now()); p.blooms += b.n; soak(p, b.wet); for (const i in b.field) { const r = R.fieldAt(isle.field, i, now())[0], v = p.plot?.[i]; p.plot = { ...p.plot, [i]: v?.[0] === r ? [r, v[1] + b.field[i], v[2]] : [r, b.field[i], 0] }; } } st.p = p; }
/** 進場：登入的人讀雲端，連不上就先擋著（不然會拿舊進度蓋過去） */
export async function openHerd(who) {
  me = who; if (st.online) { const j = await call('herd', 'open', since()); if (j.you) { base = j.you; rebuild(); meet(j); return true; } if (j.reason !== 'TOKEN_EXPIRED') return false; st.online = false; }
  const j = await call('herd', 'land', { regions: [] }); meet(j); const l = local(); base = l?.p || R.newHerd(now()); R.goHome(base, isle.area); mine = l?.land || {}; when = l?.when || {}; for (const k in mine) R.fade(land(k), now()); rebuild(); return true;
}
/** 這個景點的大花現在的樣子，加上我還沒送出去的花力；種滿要等雲端算過才會開 */
export function grand(i) { const q = R.grandAt(isle.grand, i, now()); if (!q[2]) q[1] = Math.min(R.grandNeed(i), q[1] + (fly?.grand[i] || 0) + (pend.grand[i] || 0)); return q; }
/** 羊在景點旁邊踩過一格花：加 1 點花力 */
export function tended(i) { if (!st.online) return; const q = grand(i); if (q[2] || q[1] >= R.grandNeed(i)) return; pend.grand[i] = (pend.grand[i] || 0) + 1; due = q[1] + 1 >= R.grandNeed(i) ? Math.min(due || Infinity, now() + 300) : due || now() + 12000; }
/** 公園花田現在的樣子，加上我還沒送出去的花力；盛開要等雲端算過 */
export function field(i) { const q = R.fieldAt(isle.field, i, now()); if (!q[2]) q[1] = Math.min(R.fieldNeed(i), q[1] + (fly?.field[i] || 0) + (pend.field[i] || 0)); return q; }
/** 在公園裡種了一朵花、或走過一格花叢：加 1 點花力 */
export function tilled(i) { if (!st.online) return; const q = field(i), top = R.fieldNeed(i); if (q[2] || q[1] >= top) return; const s = R.fieldStep(i, q); pend.field[i] = (pend.field[i] || 0) + 1; q[1]++; const v = st.p.plot?.[i]; st.p.plot = { ...st.p.plot, [i]: v?.[0] === q[0] ? [q[0], v[1] + 1, v[2]] : [q[0], 1, 0] }; due = q[1] >= top || R.fieldStep(i, q) > s ? Math.min(due || Infinity, now() + 300) : due || now() + 12000; }
let walked = 0; const resting = () => (window.emcPower?.idle || 0) > 120000 && Date.now() - walked > 120000;   // 放著沒玩：少問幾次雲端
export const at = (x, y) => { me = { x, y }; };
export function walk(d) { R.today(st.p, now()); walked = Date.now(); pend.walk += d; R.stride(st.p, d, now()); due ||= now() + 12000; }
/** 真的走了、但人物沒走到的路（被河擋住、開著選單、收起手機）：小羊照樣長大 */
export function away(d) { R.today(st.p, now()); pend.away += d; R.stride(st.p, d, now()); due ||= now() + 12000; }
/** 導航：離線時人物照路線走了多遠；path 是走過的轉折點，花和毛球由雲端照這條路算，結果放在 st.went；lag 是上次存檔到現在多久 */
export function trek(d, path) { R.today(st.p, now()); st.went = null; pend.trek += d; pend.path = pend.path.concat(path); R.stride(st.p, d, now()); due = Math.min(due || Infinity, now() + 300); }
export const lag = () => base ? now() - base.at : 0;
/** 買導航一日券。帶著現在的到期時間、看到的新到期時間和價錢，斷線重按不會多扣 */
export const pass = to => ask('pass', { from: st.p.pass?.until || 0, to, price: R.PASS.price });
/** 散步模式：真的走了幾公尺 */
export function strolled(m) { if (!(m > 0)) return; pend.real += m; R.stroll(st.p, m, now()); due ||= now() + 12000; }
export function act(a) { const r = R.act(st.p, a, now()); if (!r.error) { pend.acts.push(a); due = Math.min(due || Infinity, now() + 700); } return r; }
/** 在格子的某個位置開一朵花；那一區還沒讀到或已經有花就不種 */
export function sow(gi, gj, s, kind) {
  const k = R.regionOf(gi, gj), l = lands.get(k); if (!l?.ok) return false; const i = R.indexOf(gi, gj), v = l.c[i] || R.EMPTY; if (v[s] !== '.') return false;
  const put = o => o.slice(0, s) + R.KINDCHAR[kind] + o.slice(s + 1); l.c[i] = put(v); const q = pend.sown[k] ||= {}; q[i] = put(q[i] || R.EMPTY); pend.n++; st.p.blooms++; R.refresh(l, i, now(), true); (l.own ||= {})[i] = now(); if (v === R.EMPTY) damp(k, i, 0); return true;
}
/** 記下這塊地今天算過了，回傳加了幾朵；沒加的（0）是空地自己種的 */
const damp = (k, i, n) => { if (R.soaked(st.p, k, i, now())) return 0; (pend.wet[k] ||= {})[i] = n; return R.pour(st.p, k, i, n, now()); };
/** 走過開著的花：這塊地今天還沒澆過就澆。自己剛種、還沒存好的不算 */
export function water(gi, gj) {
  const k = R.regionOf(gi, gj), l = lands.get(k), i = R.indexOf(gi, gj), v = l?.ok && l.c[i]; if (!v || R.soaked(st.p, k, i, now())) return 0;
  let n = 0; for (let s = 0; s < v.length; s++) if (v[s] !== '.' && !(pend.sown[k]?.[i]?.[s] > '.') && !(fly?.sown[k]?.[i]?.[s] > '.')) n++; if (!n) return 0; const dry = R.bloomLeft(l, i, R.hourOf(now())) <= R.WILT, got = damp(k, i, n); if (got) { R.refresh(l, i, now()); (l.own ||= {})[i] = now(); l.dry = dry; } return got;
}
/** 雲端回來的花：謝掉的、換過的都照雲端；剛剛自己種、澆的那幾塊可能還沒算進去，先留著 */
function renew(l, k, c, age, t) { const mineNow = i => t - (l.own?.[i] || 0) < 180000 || !!pend.sown[k]?.[i] || !!fly?.sown[k]?.[i], keep = {}, old = {}; for (const i in l.c) if (mineNow(i)) { keep[i] = l.c[i]; if (l.t?.[i]) old[i] = l.t[i]; } l.c = { ...c }; l.t = { ...age }; merge(l, keep); for (const i in old) l.t[i] = Math.max(old[i], l.t[i] || 0); for (const i in l.own) if (!mineNow(i)) delete l.own[i]; }
const merge = (l, c) => { for (const i in c) { const a = l.c[i]; l.c[i] = a ? [...a].map((x, s) => c[i][s] !== '.' ? c[i][s] : x).join('') : c[i]; } };
export async function sync(last) {
  if (!st.p || (busy && !last)) return; if (!fly) { if (pend.walk + pend.away + pend.real + pend.trek < 1 && !pend.acts.length && !pend.n && !Object.keys(pend.wet).length) { due = 0; return; } fly = { ...pend, acts: pend.acts.slice(0, 40) }; pend = { ...blank(), acts: pend.acts.slice(40) }; } due = 0;
  if (!st.online) { const p = base; R.today(p, now()); p.seq++; R.stride(p, fly.walk + fly.away); R.stroll(p, fly.real, now()); for (const a of fly.acts) R.act(p, a, now()); p.blooms += fly.n; soak(p, fly.wet); p.at = now(); p.x = Math.round(me.x); p.y = Math.round(me.y); for (const k in fly.sown) { const l = mine[k] ||= {}; for (const i in fly.sown[k]) { l[i] = lands.get(k)?.c[i] || fly.sown[k][i]; R.refresh(land(k), i, now(), true); } } for (const k in fly.wet) for (const i in fly.wet[k]) if (mine[k]?.[i]) R.refresh(land(k), i, now()); fly = null; try { localStorage.setItem(KEY, JSON.stringify({ p, land: mine, when })); } catch (e) {} return; }
  // 切到背景時會不等上一次就再送一次：只認最後送的那次，而且那一包還沒算過才處理，不然會把後面新做的事一起清掉
  busy = true; const no = ++turn, f = fly, j = await call('herd', 'sync', { ...since(), seq: base.seq + 1, walk: Math.round(f.walk), away: Math.round(f.away), ...(f.trek ? { trek: Math.round(f.trek), path: f.path } : {}), real: Math.round(f.real * 10) / 10, x: Math.round(me.x), y: Math.round(me.y), acts: f.acts, sown: f.sown, wet: Object.fromEntries(Object.entries(f.wet).map(([k, w]) => [k, Object.keys(w).filter(i => w[i]).map(Number)]).filter(w => w[1].length)), grand: f.grand, field: f.field }, last); if (no === turn) busy = false; if (fly !== f) return; meet(j);
  if (j.you) { base = j.you; fly = null; if (f.path.length && base.went?.q === base.seq) { st.went = base.went; for (const l of lands.values()) l.at = 0; } wait = 0; if (!j.ok) { pend = blank(); st.moved = [base.x, base.y]; } st.msg = j.error || (j.gold && !j.gold.awarded ? '今天小遊戲的遊戲幣領滿了，這次沒有入帳' : j.paid ? st.msg : ''); rebuild(); }
  else { st.msg = j.reason === 'TOKEN_EXPIRED' ? '登入過期了，重新登入才會繼續存檔' : wait ? '' : '連不上雲端，等一下會再存'; wait = Math.min(60000, (wait || 4000) * 2); due = now() + wait; }
}
/** 打招呼、寄明信片：先把自己的進度送上去，再請雲端處理兩邊 */
/** 據點：佔領、挑戰、寫話、撤回，結果由雲端決定 */
export const warAct = a => (st.online ? ask('war', { a }) : Promise.resolve({ error: '登入後才能佔點' }));
export const greet = to => ask('greet', { to }), post = (to, c, w) => ask('post', { to, c, w });
/** 商城：連不上時留著這次的編號，再按一次不會扣兩次 */
const bills = {}; export async function shop(item, b = '') { const k = item + b, id = bills[k] ||= Math.random().toString(36).slice(2, 12).padEnd(10, '0') + Date.now().toString(36), j = await ask('buy', { item, b, id }); if (j.you) delete bills[k]; return j; }
export const purse = () => st.online && call('herd', 'shop').then(j => { if (j.balance !== undefined) st.gold = j.balance; }).catch(() => {});
async function ask(op, body) {
  for (let n = 0; busy && n < 30; n++) await new Promise(r => setTimeout(r, 200)); if (busy) return { error: '連不上雲端，等一下再試' };
  await sync(); if (fly) return { error: '連不上雲端，等一下再試' }; busy = true; const no = ++turn, j = await call('herd', op, body); if (no === turn) busy = false; if (j.balance !== undefined) st.gold = j.balance; if (j.war) isle.war = j.war; if (j.you && j.you.seq >= base.seq) { base = j.you; rebuild(); } return j;
}
/** 搭捷運：先把走過的路存好，再換位置。成功就把人放到新的站（st.moved） */
export async function ride(to) {
  if (st.online) { const j = await ask('ride', { to }); if (!j.ok) return { error: j.error || '連不上雲端，等一下再試' }; }
  else { await sync(); const r = R.ride(base, to, isle.area); if (r.error) return r; try { localStorage.setItem(KEY, JSON.stringify({ p: base, land: mine, when })); } catch (e) {} rebuild(); }
  return { x: base.x, y: base.y };
}
let asking = false;
/** 每格畫面叫一次：該存就存、附近的花還沒讀就去讀 */
export function tick() {
  if (due && now() > due && !busy) sync(); if (asking) return;
  const rest = resting(), need = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = `${Math.floor((me.x + a * 1100) / 2048)},${Math.floor((me.y + b * 1100) / 2048)}`, l = lands.get(k); if (!need.includes(k) && R.regionOk(k) && !(l && now() - l.at < (rest ? 300000 : 90000))) need.push(k); }
  let fresh = 45000; for (const f of folk.values()) if (now() - f.at < 60000) fresh = 12000; if (rest) fresh = 90000;   // 有人正在玩就問勤一點
  if (!need.length && now() - folkAt < fresh) return; folkAt = now(); asking = true;
  call('herd', 'land', { ...since(), regions: need }).then(j => { meet(j); const t = now(); for (const k of need) { let l = lands.get(k); if (!l) lands.set(k, l = { c: {}, at: 0, ok: false }); if (j.land) { renew(l, k, j.land[k] || {}, j.age?.[k], t); l.at = t; l.ok = true; } else l.at = t - 80000; if (!st.online) { if (mine[k]) { const m = land(k); R.fade(m, t); merge(l, m.c); for (const i in m.t) (l.t ||= {})[i] = Math.max(m.t[i], l.t[i] || 0); } l.ok = true; } } if (lands.size > 60) for (const k of lands.keys()) { if (lands.size <= 40) break; if (!need.includes(k) && !pend.sown[k] && !fly?.sown[k]) lands.delete(k); } }).finally(() => { asking = false; });
}
const leave = () => { if (document.visibilityState === 'hidden') sync(true); }; document.addEventListener('visibilitychange', leave); addEventListener('pagehide', () => sync(true));
