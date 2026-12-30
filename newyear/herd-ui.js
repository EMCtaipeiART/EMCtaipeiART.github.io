// 走春牧羊的介面：花盆、籃子、羊圈、拔羊的演出。
import * as R from './herd-rules.js?v=2';
import { act, st } from './herd-save.js?v=2';
import { now } from './cloud.js?v=20';
import { play, unlock } from './sound.js?v=19';
const $ = i => document.getElementById(i), pic = f => `art/herd/${f}.webp?v=2`, m = w => Math.ceil(w / R.METRE).toLocaleString();
let open = '', slot = 0, was = '', hooks = {}, toastT = 0;
export function say(t, ms = 2200) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
/** 花盆與按鈕：內容有變才重畫 */
export function hud(force) {
  const p = st.p, t = now(), more = R.morePot(p), pots = p.pots.map(q => q ? { b: q.b, r: R.ripe(q, t), g: R.grown(q, t) / q.need, left: m(q.need - R.grown(q, t)) } : null), key = JSON.stringify([pots.map(q => q && [q.b, q.r, q.left]), R.bagOf(p), R.sheepOf(p), p.blooms, more]);
  if (key === was && !force) return; was = key;
  if ($('dock').children.length !== pots.length + (more ? 1 : 0)) $('dock').innerHTML = pots.map((_, i) => `<button class="pot" data-i="${i}"><span class="ball"></span><img alt=""><b></b><i><u></u></i></button>`).join('') + (more ? `<div class="pot lock"><img src="${pic('pot0')}" alt=""><b>${more[0]} 隻羊<br>多一盆</b></div>` : '');
  pots.forEach((q, i) => { const e = $('dock').children[i], im = e.querySelector('img'), src = pic('pot' + (!q ? 0 : q.r ? 3 : q.g > .5 ? 2 : 1)); if (im.getAttribute('src') !== src) im.src = src; e.className = 'pot' + (q ? q.r ? ' ripe' : ' grow' : ' free'); e.querySelector('b').textContent = !q ? '種毛球' : q.r ? '拔羊！' : `${q.left} 公尺`; e.querySelector('u').style.width = (q ? q.g * 100 : 0) + '%'; e.querySelector('.ball').style.backgroundImage = q ? `url(${pic('w-' + q.b)})` : ''; e.setAttribute('aria-label', !q ? '空花盆，種毛球' : `${R.BREEDS[q.b].n}，${q.r ? '可以拔了' : `還要走 ${q.left} 公尺`}`); });
  $('nbag').textContent = `${R.bagOf(p)}/${R.BAG}`; $('nsheep').textContent = R.sheepOf(p); $('count').lastChild.textContent = p.blooms.toLocaleString();
}
/** 新手一步一步的提示 */
export function hint() { const p = st.p, t = now(); if (open) return ''; if (p.pots.some(q => R.ripe(q, t))) return p.pulled < 4 ? '長好了，點花盆把小羊拔出來！' : ''; if (p.pulled < 4 && R.bagOf(p) && p.pots.some(q => !q)) return '點下面的花盆，種下毛球'; if (p.pulled < 2 && p.pots.some(Boolean)) return '按住畫面散步，小羊會跟著長大'; if (p.pulled < 4 && !R.bagOf(p)) return '跟著箭頭去撿毛球'; return ''; }
const card = (k, n, foot, off) => `<img src="${pic(k)}" alt="" class="${off ? 'off' : ''}"><b>${n}</b>${foot}`;
function sheet(v) {
  open = v; const e = $('sheet'), p = st.p; e.classList.toggle('on', !!v); if (!v) return;
  if (v === 'plant' || v === 'bag') { const l = R.KINDS.filter(k => p.bag[k] > 0), show = v === 'plant' ? l : R.KINDS;
    e.innerHTML = `<h2>${v === 'plant' ? '種哪一顆？' : `毛球籃子 ${R.bagOf(p)}/${R.BAG}`}</h2><button class="x" aria-label="關閉"></button><div class="grid">${show.map(k => { const q = R.BREEDS[k], n = p.bag[k] || 0, first = p.pulled + p.pots.filter(Boolean).length < 2; return v === 'plant' ? `<button data-b="${k}">${card('w-' + k, `${q.n} ×${n}`, `<small>走 ${m(first ? R.FIRST : q.need)} 公尺</small>`)}</button>` : `<div>${card('w-' + k, `${q.n} ×${n}`, `<small>${R.FOUND[k]}</small>`, !n)}</div>`; }).join('')}</div><p>${v === 'plant' ? l.length ? '關掉遊戲也會慢慢長，走路長得快很多。' : '籃子空了，跟著箭頭去撿毛球。' : '毛球每 6 小時換一批，不同地方撿到的品種不一樣。'}</p>`; }
  else { const f = R.flockOf(p), n = {}; f.forEach(k => { n[k] = (n[k] || 0) + 1; });
    e.innerHTML = `<h2>羊圈 ${R.sheepOf(p)} 隻<span>帶出門 ${f.length}/${R.OUT}</span></h2><button class="x" aria-label="關閉"></button><div class="grid">${R.KINDS.map(k => { const q = R.BREEDS[k], c = p.sheep[k] || 0; return p.seen.includes(k) ? `<div>${card(k + 'f', `${q.n} ×${c}`, `<small>${q.tip}</small><span class="step"><button data-o="${k}" data-d="-1" aria-label="少帶一隻${q.n}" ${n[k] ? '' : 'disabled'}>−</button><em>${n[k] || 0}</em><button data-o="${k}" data-d="1" aria-label="多帶一隻${q.n}" ${(n[k] || 0) < c && f.length < R.OUT ? '' : 'disabled'}>＋</button></span>`)}</div>` : `<div>${card(k + 'f', '還沒養過', `<small>${R.FOUND[k]}</small>`, true)}</div>`; }).join('')}</div>${p.out ? '<button class="auto" data-auto="1">自動搭配</button>' : ''}`; }
}
export const redraw = () => { hud(true); if (open) sheet(open); };
function pull(i) {
  const r = act({ k: 'pull', i }); if (r.error) return say(r.error); const q = R.BREEDS[r.b], e = $('pull'); play('drop', 2); setTimeout(() => { play('pop'); play('baa'); }, 620); if (r.fresh) setTimeout(() => play('saved'), 900);
  e.innerHTML = `<div class="stage"><i class="rays"></i><img class="p" src="${pic('pot3')}" alt=""><img class="e" src="${pic('pot0')}" alt=""><img class="s" src="${pic(r.b + 'f')}" alt=""></div><h2>${r.fresh ? '<em>第一次遇到</em>' : ''}${q.n}</h2><p>${q.tip}${r.pot ? '・多了一個花盆' : ''}</p>`; e.className = 'on'; const end = () => { clearTimeout(t); e.className = ''; e.onclick = null; hooks.flock?.(); }, t = setTimeout(end, 3000); setTimeout(() => { if (e.className) e.onclick = end; }, 900); hud(true);
}
export function start(h) {
  hooks = h; hud(true);
  $('dock').onclick = e => { const b = e.target.closest('button.pot'); if (!b) return; const i = Number(b.dataset.i), q = st.p.pots[i]; play('tap'); if (!q) { slot = i; sheet('plant'); } else if (R.ripe(q, now())) pull(i); else say(`${R.BREEDS[q.b].n}還要走 ${m(q.need - R.grown(q, now()))} 公尺`); };
  $('bag').onclick = () => { play('tap'); sheet(open === 'bag' ? '' : 'bag'); }; $('farm').onclick = () => { play('tap'); sheet(open === 'farm' ? '' : 'farm'); };
  $('help').onclick = () => { play('tap'); sheet(''); rules('繼續走春'); };
  $('sheet').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'x') return sheet('');
    if (b.dataset.b) { const r = act({ k: 'plant', i: slot, b: b.dataset.b }); if (r.error) say(r.error); else { play('land'); say(`種下${R.BREEDS[r.b].n}了，走路讓牠長大`); } sheet(''); hud(true); return; }
    if (b.dataset.o || b.dataset.auto) { let o = null; if (b.dataset.o) { o = {}; R.flockOf(st.p).forEach(k => { o[k] = (o[k] || 0) + 1; }); o[b.dataset.o] = (o[b.dataset.o] || 0) + Number(b.dataset.d); } const r = act({ k: 'out', o }); if (r.error) return say(r.error); play('tap'); hooks.flock?.(); sheet('farm'); } };
}
const ring = l => l.map(k => `<img src="${pic(k)}" alt="">`).join('');
/** 開頭與「？」的遊戲規則；數字直接讀規則檔，改數值不用改這裡 */
export function rules(ready) {
  const e = $('rules'), B = R.BREEDS, needs = R.KINDS.map(k => B[k].need), rows = [
    [ring(['whitef', 'plumf', 'orangef']), '帶羊散步', '手指按住畫面，往想去的方向拖，羊群就會跟著走。點一下是走到那裡，電腦可以用方向鍵。'],
    [ring(['f7', 'f5', 'f4']), '走過開花', '羊踩過的草地會開花，每種羊開的花不一樣。花會留在島上，全公司都看得到。'],
    [ring(['w-white', 'w-plum', 'w-gold']), '撿毛球', `跟著箭頭找毛球，走近就會撿起來。籃子最多放 ${R.BAG} 顆，毛球每 ${R.SLOT / R.HOUR} 小時換一批。`],
    [ring(['pot0', 'pot1', 'pot2']), '種進花盆', `點花盆選一顆種下，走路就會長大。前兩盆只要 ${m(R.FIRST)} 公尺，之後依品種要 ${m(Math.min(...needs))}～${m(Math.max(...needs))} 公尺。關掉遊戲每小時也會長 ${m(R.IDLE * R.HOUR)} 公尺。`],
    [ring(['pot3']), '拔出小羊', `花盆搖起來就是長好了，點一下拔出來。養到 ${R.POTS[1][0]} 隻有第 3 個花盆，${R.POTS[2][0]} 隻有第 4 個。`],
    [ring(['lionf', 'snowf', 'seaf']), '收集八種羊', `不同地方撿得到不同的羊，走遠一點才收得齊。一次最多帶 ${R.OUT} 隻出門，點羊圈可以挑要帶誰。`]];
  e.innerHTML = `<div class="book"><h1>走春牧羊</h1><p class="lead">帶著羊群逛大島，走到哪、花開到哪。</p>${rows.map(r => `<section><span>${r[0]}</span><div><h3>${r[1]}</h3><p>${r[2]}</p></div></section>`).join('')}<h3 class="sub">哪裡撿得到</h3><div class="grid">${R.KINDS.map(k => `<div>${card(k + 'f', B[k].n, `<small>${R.FOUND[k]}</small>`)}</div>`).join('')}</div><p class="note">登入後進度自動存到雲端；沒登入只存在這台裝置。</p></div><button class="go" ${ready ? '' : 'disabled'}>${ready || '載入中…'}</button>`;
  e.classList.add('on'); e.querySelector('.go').onclick = () => { unlock(); play('go'); e.classList.remove('on'); };
}
export const ready = () => { const b = $('rules').querySelector('.go'); b.disabled = false; b.textContent = '開始走春'; };
export const shut = () => { if (open) sheet(''); };
