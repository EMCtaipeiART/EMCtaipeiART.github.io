// 走春牧羊的訊息：最上面的走馬燈、公共頻道、私人訊息。內容由 herd-save.js 跟雲端同步時順便帶回來，開著視窗時才問得比較勤。
import { chat, st, wire } from './herd-save.js?v=68';
import * as R from './herd-rules.js?v=68';
import { place } from './herd-map.js?v=68';
import { faceImg, paint } from './who.js?v=22';
import { now } from './cloud.js?v=22';
import { play } from './sound.js?v=21';
const $ = i => document.getElementById(i), STILL = matchMedia('(prefers-reduced-motion:reduce)').matches;
const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let hooks = {}, tab = 'all', to = '', box = null, thread = [], shown = new Set(), poll = 0, touched = 0, asking = false, draft = null;
const total = () => Object.values(wire.box).reduce((a, q) => a + (q.n || 0), 0), mine = n => n === hooks.name;
/** 動態說成一句話；看不懂的（之後新加的種類）回傳空字串就不顯示 */
export function tell(q) {
  const n = q.n, b = R.BREEDS[q.v]?.n;
  if (q.k === 'on') return `${n}上線了`;
  if (q.k === 'dm') return `${n}傳了一則私人訊息給你`;
  if (q.k === 'ball') return b ? `恭喜${n}得到傳說的${b}毛球！` : '';
  if (q.k === 'sheep') return b ? `恭喜${n}養出傳說的${b}！` : '';
  if (q.k === 'load') return R.CARGO[q.v] ? `${n}的羊搬回${R.CARGO[q.v].n}！` : '';
  if (q.k === 'dex') return `${n}收集到第 ${q.v} 種羊！`;
  if (q.k === 'area') return R.AREAS[q.v] ? `新區開放：${R.AREAS[q.v].n}！` : '';
  if (q.k === 'grand') { const o = place(q.v, 0); return o ? `${o.n}的大花開了！` : ''; }
  if (q.k === 'hold' || q.k === 'take') { const o = place(Number(q.v), 0); return o ? `${n}${q.k === 'take' ? '打贏了' : '佔領了'}${o.n}的據點！` : ''; }
  if (q.k === 'field') return R.fieldOk(q.v) ? `${R.fieldInfo(q.v).n}的花田盛開了！` : '';
  return '';
}
const hot = q => !!q.k && !['on', 'dm'].includes(q.k), words = q => q.k ? tell(q) : `${q.n}：${q.s}`;

/* ───── 走馬燈：新消息一則一則從右邊跑過去，跑完就收起來；還有沒看的私人訊息會留著提醒 ───── */
const queue = []; let running = false;
const covered = () => document.hidden || !document.body.classList.contains('ready') || $('home').classList.contains('on') || $('rules').classList.contains('on') || $('wire').offsetWidth === 0;
function rest() {
  const n = total(), e = $('wire'); e.classList.remove('hot'); e.classList.toggle('on', !!n);
  if (n) e.querySelector('.lane').innerHTML = `<b class="rest">有 ${n > 99 ? '99+' : n} 則私人訊息還沒看</b>`;
}
function run() {
  if (running || !queue.length || covered()) return;
  const q = queue.shift(), e = $('wire'), lane = e.querySelector('.lane'), b = document.createElement('b'); running = true; b.textContent = words(q); e.classList.add('on'); e.classList.toggle('hot', hot(q)); lane.replaceChildren(b);
  const w = lane.clientWidth, z = b.offsetWidth, end = () => { running = false; if (queue.length && !covered()) run(); else rest(); }; if (STILL) { setTimeout(end, 4500); return; }
  b.animate([{ transform: `translateX(${w}px)` }, { transform: `translateX(${-z}px)` }], { duration: (w + z) / 110 * 1000 }).finished.then(end, end);
}
function news() {
  const l = wire.fresh.splice(0).filter(q => !mine(q.n) || hot(q)).sort((a, b) => a.t - b.t); for (const q of l) if (words(q)) queue.push(q); if (queue.length > 8) queue.splice(0, queue.length - 8);
  const n = total(), i = $('wire').querySelector('i'); i.hidden = !n; i.textContent = $('ntalk').textContent = n > 99 ? '99+' : n || ''; $('talk').classList.toggle('new', !!n); if (!running && !queue.length) rest(); run(); if (box) render();
}

/* ───── 視窗 ───── */
function clock(t) { const d = new Date(t), z = v => String(v).padStart(2, '0'), day = new Date(now()).toDateString() === d.toDateString(); return `${day ? '' : `${d.getMonth() + 1}/${d.getDate()} `}${z(d.getHours())}:${z(d.getMinutes())}`; }
function line(q) {
  if (q.k) return `<div class="it${hot(q) ? ' hot' : ''}">${safe(tell(q))}</div>`;
  if (mine(q.n)) return `<div class="ln me"><div><small>${clock(q.t)}</small><p>${safe(q.s)}</p></div></div>`;
  return `<div class="ln">${faceImg(q.n)}<div><small>${safe(q.n)}　${clock(q.t)}</small><p>${safe(q.s)}</p></div></div>`;
}
function people() {
  const l = hooks.dots(), on = Object.fromEntries(l.map(f => [f.n, f])), names = [...new Set([...Object.keys(wire.box), ...Object.keys(on)])].filter(n => !mine(n)).sort((a, b) => (wire.box[b]?.t || 0) - (wire.box[a]?.t || 0) || !!on[b]?.on - !!on[a]?.on || (on[b]?.at || 0) - (on[a]?.at || 0));   // 剛上線的人可能還不在名單裡，傳過訊息就要列出來
  return names.map(n => { const q = wire.box[n], f = on[n]; return `<button class="to" data-to="${safe(n)}">${faceImg(n)}<span><b>${safe(n)}</b><small class="${!q && f?.on ? 'live' : ''}">${q ? (q.me ? '我：' : '') + safe(q.s) : f.on ? '散步中' : f.ago}</small></span>${q?.n ? `<i>${q.n}</i>` : ''}</button>`; }).join('') || '<p class="none">還沒有其他同事來過。</p>';
}
function head() {
  const n = total(), x = '<button class="x" aria-label="關閉"></button>'; if (to) return `<button data-ch="back">返回</button><h2>${safe(to)}</h2>${x}`;
  return `<button data-ch="all" class="${tab === 'all' ? 'on' : ''}">公共頻道</button><button data-ch="me" class="${tab === 'me' ? 'on' : ''}">私人訊息<i ${n ? '' : 'hidden'}>${n}</i></button>${x}`;
}
let was = '', heading = '';
function render(fresh) {
  const e = box.querySelector('.chatlog'), h = head(), list = tab === 'me' && !to; if (h !== heading) box.querySelector('header').innerHTML = heading = h; box.querySelector('form').hidden = list; e.classList.toggle('list', list);
  if (list) { const v = people(); if (v !== was || fresh) { e.innerHTML = was = v; paint(e); } if (fresh) e.scrollTop = 0; return; }
  const l = to ? thread : [...wire.talk, ...wire.feed].filter(q => !q.k || tell(q)).sort((a, b) => a.t - b.t), low = e.scrollHeight - e.scrollTop - e.clientHeight < 60; if (fresh) { shown = new Set(); e.innerHTML = was = ''; }
  const only = to ? `只有你和${safe(to)}看得到，留 30 天` : '訊息留 7 天';
  if (!l.length) { if (!e.children.length) e.innerHTML = `<p class="none">${to ? '' : '還沒有人說話，跟大家打聲招呼吧。<br>'}${only}。</p>`; return; }
  const key = q => `${q.t}${q.n}${q.k || ''}`, add = l.filter(q => !shown.has(key(q))); if (!add.length) return; if (!shown.size) e.innerHTML = `<div class="day">${only}</div>`;
  const me = add.some(q => mine(q.n) && !q.k); for (const q of add) shown.add(key(q)); e.insertAdjacentHTML('beforeend', add.map(line).join('')); paint(e); if (fresh || low || me) e.scrollTop = e.scrollHeight;
}
function oops(t, net) { const e = box.querySelector('.oops'); e.textContent = t || ''; e.dataset.net = net ? '1' : ''; }
/** 問新訊息：開著視窗每 4 秒，兩分鐘沒動就每 15 秒 */
async function ask() {
  clearTimeout(poll); if (!box) return;
  if (!asking && !document.hidden) { asking = true; const who = to, j = await chat('talk', who ? { to: who } : {}); asking = false; if (!box) return; take(j, who); if (to !== who) return ask(); }
  clearTimeout(poll); poll = setTimeout(ask, performance.now() - touched > 120000 ? 15000 : 4000);
}
function take(j, who) {
  if (j.thread && who === to && j.thread.to === to) { thread = j.thread.l; render(); }
  if (j.reason === 'TOKEN_EXPIRED') oops('登入過期了，重新登入才能傳訊息'); else if (j.offline) oops('連不上雲端，等一下會再試', true); else if (box.querySelector('.oops').dataset.net) oops('');
}
async function send() {
  const i = box.querySelector('input'), b = box.querySelector('form button'), s = i.value.trim(), who = to; if (!s || b.disabled) return;
  if (draft?.s !== s || draft.to !== who) draft = { s, to: who, id: Math.random().toString(36).slice(2, 10).padEnd(8, '0') + Date.now().toString(36) };   // 沒送成功再按一次，用同一個編號就不會變兩則
  b.disabled = true; const j = await chat('say', { s, id: draft.id, ...(who ? { to: who } : {}) }); if (!box) return; b.disabled = false;
  if (!j.ok) { if (j.offline || j.reason === 'TOKEN_EXPIRED') take(j, who); else oops(j.error || '沒有送出去，再試一次'); return; }
  draft = null; oops(''); if (to === who && i.value.trim() === s) i.value = ''; take(j, who); render();
}
function go(t, n = '') { tab = t; to = n; thread = []; touched = performance.now(); oops(''); const i = box.querySelector('input'); i.value = ''; i.placeholder = n ? `傳給${n}` : '跟大家說句話'; render(true); ask(); }
/** iPhone 鍵盤會蓋住畫面：把視窗縮到鍵盤上面 */
function fit() { const e = $('chat'), v = window.visualViewport; if (!box || !v) return; const up = innerHeight - v.height > 120; e.classList.toggle('typing', up); e.style.height = up ? v.height + 'px' : ''; e.style.top = up ? v.offsetTop + 'px' : ''; if (up) { const l = box.querySelector('.chatlog'); l.scrollTop = l.scrollHeight; } }
export function show(who = '') {
  if (!st.online) return; const e = $('chat'); e.innerHTML = '<div class="box"><header></header><div class="chatlog"></div><p class="oops" role="status"></p><form><input maxlength="60" enterkeyhint="send" autocomplete="off" aria-label="訊息內容"><button type="submit">送出</button></form></div>';
  box = e.firstChild; heading = ''; e.classList.add('on'); dispatchEvent(new Event('herdhome')); go(who || total() ? 'me' : 'all', who);   // herdhome：放開走路的手指和按鍵
}
export function shut() { if (!box) return; document.activeElement?.blur?.(); box = null; clearTimeout(poll); const e = $('chat'); e.className = e.innerHTML = e.style.height = e.style.top = ''; }
export function start(h) {
  hooks = h; if (!st.online) return; $('wire').hidden = $('talk').hidden = false; $('app').classList.add('wired'); addEventListener('herdwire', news); setInterval(run, 1500); news();
  $('wire').onclick = $('talk').onclick = () => { play('tap'); hooks.shut(); show(); }; const e = $('chat'); for (const n of ['resize', 'scroll']) window.visualViewport?.addEventListener(n, fit);
  e.addEventListener('pointerdown', q => { touched = performance.now(); if (q.target.closest('form button')) q.preventDefault(); });   // 按送出時鍵盤不要收起來
  e.addEventListener('click', q => { if (q.target === e) return shut(); const b = q.target.closest('header button, .to'); if (!b) return; play('tap'); if (b.className === 'x') return shut(); if (b.dataset.to) return go('me', b.dataset.to); go(b.dataset.ch === 'all' ? 'all' : 'me'); });
  e.addEventListener('submit', q => { q.preventDefault(); touched = performance.now(); send(); });
  e.addEventListener('keydown', q => { touched = performance.now(); if (q.key === 'Enter' && (q.isComposing || q.keyCode === 229)) q.preventDefault(); else if (q.key === 'Escape') shut(); });   // 注音選字時按 Enter 不送出
  document.addEventListener('visibilitychange', () => { if (!document.hidden && box) ask(); });
}
