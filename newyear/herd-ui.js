// 走春牧羊的介面：花盆、籃子、羊圈、拔羊的演出。
import * as R from './herd-rules.js?v=68';
import { NEWS } from './herd-news.js?v=68';
import { faceImg, GHOST, paint } from './who.js?v=22';
import { act, greet, isle, pass, post, purse, shop, st } from './herd-save.js?v=68';
import { portrait, worn } from './herd-wear.js?v=68';
import { now } from './cloud.js?v=22';
import * as SFX from './herd-sfx.js?v=68';
import * as FX from './herd-fx.js?v=68';
import * as FOOT from './herd-walk.js?v=68';
import * as SKY from './herd-sky.js?v=68';
import * as GUIDE from './herd-guide.js?v=68';
import * as FORT from './herd-fort.js?v=68';
import { play, unlock } from './sound.js?v=21';
const $ = i => document.getElementById(i), pic = f => `art/herd/${f}.webp?v=12`, m = w => Math.ceil(w / R.METRE).toLocaleString();
let view = null, wish = 0, whom = '', toss = '', inn = null, pal = null, asked = false, here = null, team = {}, open = '', slot = 0, was = '', hooks = {}, toastT = 0;
/** more：第二行小字 */
export function say(t, ms = 2200, more = '') { const e = $('say'); e.textContent = t; if (more) { const s = document.createElement('small'); s.textContent = more; e.append(s); } e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
const num = v => Math.round(v).toLocaleString();
const mmss = v => { const q = Math.max(0, Math.ceil(v / 1000)); return q >= 60 ? `${q / 60 | 0} 分 ${String(q % 60).padStart(2, '0')} 秒` : `${q} 秒`; };
/** 走到貨物旁邊：出現「派羊」按鈕 */
export function near(b) { if (b?.id === here?.id) return; here = b; $('send').hidden = !b; if (b) $('send').innerHTML = `派羊搬${R.CARGO[b.c].n}<small>送 ${R.givesOf(R.CARGO[b.c]).map(q => q[2]).join('＋')}</small>`; else if (open === 'send') sheet(''); }
/** 走到捷運站旁邊：出現「搭捷運」按鈕 */
const full = q => q.n.endsWith('車站') ? q.n : q.n + '站'; let halt = null, line = 0, aboard = false; export const riding = () => aboard;
export function stand(q) { if (!st.p.pulled || aboard) q = null; if (q?.i === halt?.i) return; halt = q; $('ride').hidden = !q; if (!q && open === 'metro') sheet(''); }
function metro() {
  const L = R.RAIL[line], area = isle.area, chip = k => `<i style="background:${R.RAIL[k].c}"></i>`; return `<h2>搭捷運<span>從${full(halt)}出發，免費</span></h2><button class="x" aria-label="關閉"></button><div class="lines">${R.RAIL.map((q, k) => `<button data-line="${k}" class="${k === line ? 'on' : ''}" style="--c:${q.c}">${q.n}${halt.lines.includes(k) ? '<u></u>' : ''}</button>`).join('')}</div><div class="rail" style="--c:${L.c}">${L.l.map(n => R.STOPS.get(n)).filter(Boolean).map(q => { const me = q.i === halt.i, ok = R.stopOpen(q, area), a = ok ? -1 : R.AREAS.findIndex((v, k) => R.stopOpen(q, k)); return `<button data-ride="${q.i}" class="${me ? 'me' : ok ? '' : 'shut'}" ${me || !ok ? 'disabled' : ''}><b>${q.n}${q.lines.length > 1 ? `<span>${q.lines.filter(k => k !== line).map(chip).join('')}</span>` : ''}</b><small>${me ? '你在這一站' : ok ? q.by ? '旁邊是' + q.by : '' : a < 0 ? '還沒開放' : `全公司種到 ${R.AREAS[a].at / 10000} 萬朵開放`}</small></button>`; }).join('')}</div>`;
}
async function board(i) {
  const q = R.stopAt(i), from = halt; if (!q || !from || aboard) return; const k = from.lines.find(v => q.lines.includes(v)) ?? q.lines[0]; aboard = true; sheet(''); play('go'); const e = $('trip');
  e.style.setProperty('--c', R.RAIL[k].c); e.innerHTML = `<div class="view"></div><img class="train" src="${pic('train')}" alt=""><p><small>${R.RAIL[k].n}</small><b>${from.n}<i></i>${q.n}</b></p>`; e.className = 'on';
  let r; try { [r] = await Promise.all([hooks.ride(i), new Promise(f => setTimeout(f, 2600))]); } catch (x) { r = { error: '連不上雲端，等一下再試' }; }
  aboard = false; halt = null; $('ride').hidden = true; e.className = 'off'; setTimeout(() => { if (!aboard) { e.className = ''; e.innerHTML = ''; } }, 450); if (r.error) return nay(r.error, 3200); play('saved'); say(`${full(q)}到了`, 2600, q.by ? '旁邊是' + q.by : '');
}
/** 走到景點旁邊：出現「拿明信片」按鈕（先拔過一隻羊再教這個） */
export function stop(id, why = '') {   // why：'got' 這裡今天拿過了、'full' 今天拿滿了，只提示不能按；新手提示要出現時讓給它
  if (!st.p.pulled) id = why = ''; inn = id || null; if (id || hint()) why = ''; const b = $('take'), t = id ? '拿明信片' : why === 'full' ? `今天的明信片拿滿 ${R.CARD_DAY} 張了` : why ? '今天拿過了，明天再來' : ''; b.hidden = !t; b.disabled = !id; if (t && b.textContent !== t) b.textContent = t;
}
let prize = null, harvest = null; let telling = false; export const busy = () => !!(telling || open || $('pull').className || $('rules').classList.contains('on'));
/** 走到開著的大花旁邊：出現「收大花的禮物」按鈕 */
export function gift2(q) { prize = st.p.pulled ? q : null; $('bloom').hidden = !prize; }
/** 在花田裡、有禮物可以收：出現「收花田的禮物」按鈕 */
export function gift3(q) { harvest = st.p.pulled ? q : null; $('crop').hidden = !harvest; }
/** 正在看整個畫面的慶祝或收穫卡 */
export const cheering = () => $('pull').classList.contains('on');
const party = (html, ms = 5000, cls = '', then) => { const e = $('pull'); e.innerHTML = html; e.className = 'on ' + cls; const end = () => { clearTimeout(t); e.className = ''; e.onclick = null; FX.clear(); then?.(); }, t = setTimeout(end, ms); setTimeout(() => { if (e.className) e.onclick = end; }, 900); };
/** 就在旁邊的時候大花開了 */
export function bloomed(n, b, h) { party(`<div class="stage grand"><i class="rays"></i><img class="s" src="${pic('b-' + b)}" alt=""></div><h2><em>大花開了</em>${n}</h2><p>${h > 1 ? `${h} 個人一起種出來的，` : ''}開一天，走到的人都能收禮物</p>`); FX.bloom(.45, 560); }
/** 就在這座公園裡的時候盛開了 */
export function ripened(n, h) { party(`<div class="stage grand"><i class="rays"></i><img class="s" src="${pic('d-lamb')}" alt=""></div><h2><em>花田盛開了</em>${n}</h2><p>${h > 1 ? `${h} 個人一起種出來的，` : ''}會開 ${R.FIELD.ms / 864e5} 天</p>`); FX.bloom(.45, 560); }
function gather3() {
  const q = harvest; if (!q) return; const got = { cake: 0, balls: [], c: '' }; let top = 0, bad = ''; for (const s of q.l) { const r = act({ k: 'field', i: q.i, r: q.r, s }); if (r.error) { bad ||= r.error; continue; } top = s + 1; got.cake += r.cake; if (r.b) got.balls.push(r.b); got.c ||= r.c; } gift3(null); if (!top) return say(bad);
  party(`<div class="stage grand"><i class="rays"></i><img class="s" src="${pic(top > 2 ? 'd-lamb' : 'd-sign')}" alt=""></div><h2><em>花田${R.FIELD.steps[top - 1].n}</em>${q.n}</h2><div class="got">${got.balls.map(b => `<p><img src="${pic('w-' + b)}" alt="">${R.BREEDS[b].n}的毛球</p>`).join('')}${got.cake ? `<p><img src="${pic('c-slice')}" alt="">年糕 ${got.cake} 份</p>` : ''}${got.c ? `<p><img src="${art(got.c)}" alt="">明信片「${R.CARDS[got.c][1]}」</p>` : ''}</div>`); FX.bloom(); hud(true);
}
function reap() { if (!prize) return; const q = prize, r = act({ k: 'grand', i: q.i, r: q.r }); gift2(null); if (r.error) return nay(r.error); party(`<div class="stage grand"><i class="rays"></i><img class="s" src="${pic('b-' + r.f)}" alt=""></div><h2>${q.n}的大花</h2><div class="got"><p><img src="${pic('w-' + r.b)}" alt="">${R.BREEDS[r.b].n}的毛球</p>${r.help ? `<p><img src="${pic('c-slice')}" alt="">你有幫忙種，多送年糕 ${r.cake} 份</p>` : ''}</div>`); FX.bloom(); hud(true); }
const WAY = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'], way = q => `${WAY[(Math.round(Math.atan2(q.y - hooks.me.y, q.x - hooks.me.x) / Math.PI * 4) + 8) % 8]}方 ${far(Math.hypot(q.x - hooks.me.x, q.y - hooks.me.y) / R.METRE)}`;
/** 開著的大花，和快要開的 */
function grandList() {
  const l = hooks.grands(), dist = q => Math.hypot(q.x - hooks.me.x, q.y - hooks.me.y), on = l.filter(q => q.on).sort((a, b) => a.got - b.got || dist(a) - dist(b)).slice(0, 8), up = l.filter(q => !q.on).sort((a, b) => b.p / b.need - a.p / a.need).slice(0, 4);
  return `<h3>景點大花<small>今天收了 ${R.grandDay(st.p, now())}/${R.GRAND.day}</small></h3>${on.map(q => `<div class="trip"><img src="${pic('b-' + q.b)}" alt=""><div><b>${q.n}</b><small>${way(q)}・${q.left}</small></div><em class="${q.got ? '' : 'can'}">${q.got ? '收過了' : '可以收'}</em></div>`).join('')}${up.map(q => `<div class="trip"><img src="${pic(q.p / q.need >= .5 ? 'b-bud' : 'b-sprout')}" alt=""><div><b>${q.n}</b><small>${way(q)}</small></div><span><em>${num(q.p)}/${num(q.need)}</em><i><u style="width:${q.p / q.need * 100}%"></u></i></span></div>`).join('')}<p>${l.length ? '' : '還沒有人開始種。'}帶羊在景點旁邊走就會累積花力，大家一起算。${st.online ? '' : '登入後走的才算。'}</p>`;
}
/** 花田：可以收禮的、快盛開的、離最近的 */
function fieldList() {
  const l = hooks.fields(), dist = q => Math.hypot(q.x - hooks.me.x, q.y - hooks.me.y), pick = [...new Set([...l.filter(q => q.gifts), ...l.filter(q => !q.on && q.p).sort((a, b) => b.p / b.need - a.p / a.need).slice(0, 4), ...l.filter(q => !q.on).sort((a, b) => dist(a) - dist(b)).slice(0, 3)])].slice(0, 9), on = l.filter(q => q.on).length;
  return `<h3>公園花田<small>盛開 ${on}/${l.length} 座・今天收了 ${R.fieldDay(st.p, now())}/${R.FIELD.day}</small></h3>${pick.map(q => `<div class="trip"><img src="${pic(q.on ? 'd-lamb' : 'd-sign')}" alt=""><div><b>${q.n}</b><small>${way(q)}${q.on ? '・' + q.left : ''}</small></div>${q.gifts ? `<em class="can">${q.gifts} 份可以收</em>` : `<span><em>${num(q.p)}/${num(q.need)}</em><i><u style="width:${q.p / q.need * 100}%"></u></i></span>`}</div>`).join('')}<p>在公園裡種花、走過花叢都算花力，種滿會盛開 ${R.FIELD.ms / 864e5} 天。${st.online ? '' : '登入後走的才算。'}</p>`;
}
const md = d => { const q = new Date(d * 86400000); return `${q.getUTCMonth() + 1}.${q.getUTCDate()}`; }, art = c => `art/herd/p-${c}.webp?v=12`;
/** 一張明信片：q = { c 哪一張, d 哪天, n 誰寄的, w 哪句祝福 } */
const postcard = q => `<div class="pc"><div><img src="${art(q.c)}" alt="${R.CARDS[q.c].join('，')}"><i class="mark">走春<b>${md(q.d)}</b></i></div><p><b>${R.CARDS[q.c][1]}</b><small>${R.CARDS[q.c][0]}</small></p>${q.n ? `<p class="wish">${R.WISHES[q.w] || ''}<small>${safe(q.n)} 寄來的</small></p>` : ''}</div>`;
function show(top, q, foot, ms) { const e = $('pull'); e.innerHTML = `<h2 class="top">${top}</h2>${postcard(q)}${foot ? `<p>${foot}</p>` : ''}`; e.className = 'on card'; const end = () => { clearTimeout(t); e.className = ''; e.onclick = null; }, t = setTimeout(end, ms); setTimeout(() => { if (e.className) e.onclick = end; }, 900); }
function take() { if (!inn) return; const r = act({ k: 'card', id: inn }); stop(null); if (r.error) return nay(r.error); SFX.cue(r.fresh ? 'loot' : 'grab', 0, { vol: .7 }); if (r.fresh) setTimeout(() => FX.pop('#pull .pc', 'gold'), 260); show(r.fresh ? '拿到新的明信片' : '這張已經有了', { c: r.c, d: R.dayOf(now()) }, r.fresh ? `收集了 ${R.cardCount(st.p)}/${R.DECK.length} 張，可以寄給同事` : `換成年糕 ${r.cake} 份`, 6000); hud(true); }
/** 集滿一組就送禮，每組一次 */
export function sets() {
  const g = R.SETS[st.p.sets || 0]; if (!g || R.cardCount(st.p) < g.n || telling || open || $('pull').className || $('rules').classList.contains('on')) return; const r = act({ k: 'set' }); if (r.error) return; const e = $('pull'); 
  e.innerHTML = `<div class="stage"><i class="rays"></i><img class="s" src="${pic(r.balls.length ? 'goldf' : 'c-cake')}" alt=""></div><h2><em>明信片收集</em>集滿 ${r.n} 張了</h2><div class="got">${r.cake ? `<p><img src="${pic('c-slice')}" alt="">年糕 ${r.cake} 份</p>` : ''}${r.balls.map(b => `<p><img src="${pic('w-' + b)}" alt="">${R.BREEDS[b].n}的毛球</p>`).join('')}</div>`; e.className = 'on'; FX.rise(); const end = () => { FX.clear(); clearTimeout(t); e.className = ''; e.onclick = null; }, t = setTimeout(end, 5000); setTimeout(() => { if (e.className) e.onclick = end; }, 900); hud(true);
}
function album() {
  const p = st.p, have = R.cardsOf(p), g = R.SETS[p.sets || 0], n = R.cardCount(p), l = [...(p.letters || [])].reverse();
  return `<h2>明信片 ${n}/${R.DECK.length}<span>今天拿了 ${R.spotsOf(p, now()).length}/${R.CARD_DAY}</span></h2><button class="x" aria-label="關閉"></button><div class="deck">${R.DECK.map(c => c in have ? `<button data-card="${c}"><img src="${art(c)}" alt="" loading="lazy"><b>${R.CARDS[c][1]}</b></button>` : `<div><i>?</i><b>${R.CARDS[c][0]}</b></div>`).join('')}</div>${(p.own || []).some(c => R.CARDS[c]) ? `<h3>祝福明信片<small>不算進收集張數</small></h3><div class="deck">${p.own.filter(c => R.CARDS[c]).map(c => `<button data-card="${c}"><img src="${art(c)}" alt="" loading="lazy"><b>${R.CARDS[c][1]}</b></button>`).join('')}</div>` : ''}<p>${g ? `集到 ${g.n} 張送${g.get}。` : '全部收齊了！'}走到景點就能拿，每個景點每天一次。夜晚的比較少見，公園花田的四張要花田盛開才拿得到。</p>${l.length ? `<h3>同事寄來的</h3>${l.map((q, i) => `<button class="trip" data-let="${i}">${faceImg(q.n)}<div><b>${safe(q.n)}</b><small>${R.WISHES[q.w] || ''}</small></div><img class="mini" src="${art(q.c)}" alt=""></button>`).join('')}` : ''}`;
}
function cardSheet() {
  const p = st.p, t = now(), sent = R.postedOf(p, t), l = hooks.dots(), left = R.POSTS - sent.length;
  return `<h2>寄給同事<span>今天還能寄 ${left} 張</span></h2><button class="x" aria-label="關閉"></button>${postcard({ c: view, d: R.cardsOf(p)[view] || R.dayOf(t) })}${!st.online ? '<p>登入後才能寄給同事。</p>' : !l.length ? '<p>還沒有同事來過，等對方玩過一次就能寄。</p>' : `<h3>寫一句祝福</h3><div class="wishes">${R.WISHES.map((w, i) => `<button data-w="${i}" class="${i === wish ? 'on' : ''}">${w}</button>`).join('')}</div><h3>寄給誰</h3><div class="to">${l.map((f, i) => `<button data-to="${i}" ${sent.includes(f.n) || left < 1 ? 'disabled' : ''}>${faceImg(f.n)}<b>${safe(f.n)}</b>${sent.includes(f.n) ? '<small>今天寄過了</small>' : ''}</button>`).join('')}</div><p>寄出後，自己這張也會留著。</p>`}`;
}
let mailing = false;
async function mail(i) { const f = hooks.dots()[i]; if (!f || mailing) return; mailing = true; play('tap'); say(`正在寄給${f.n}…`, 9000); const r = await post(f.n, view, wish); mailing = false; if (!r.ok) return nay(r.error || '連不上雲端，等一下再試'); play('saved'); say(`明信片寄給${f.n}了`, 3000); hud(true); if (open === 'card') { const y = $('sheet').scrollTop; sheet('card'); $('sheet').scrollTop = y; } }
const safe = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/** 走到同事旁邊：出現「打招呼」按鈕。順便看看有沒有人來跟我打過招呼 */
export function meet(n) { if (n !== pal) { pal = n; $('hail').hidden = !n; if (n) $('hail').textContent = `跟${n}打招呼`; } const l = st.p.mail; if (!l?.length || open || $('pull').className) { asked ||= !l?.length; return; } if (asked) { const q = l[0]; if (q.c) show(`${safe(q.n)}寄明信片給你`, { ...q, d: R.dayOf(now()) }, '收進明信片收藏冊了', 9000); else say(`${q.n}跟你打招呼${q.cake ? '，送你年糕 1 份' : ''}`, 3200); SFX.cue('greet'); act({ k: 'read', n: 1 }); hud(true); } else { asked = true; sheet('mail'); act({ k: 'read', n: l.length }); } }
async function hail(n) { const b = $('hail'); if (!n || b.disabled) return; b.disabled = true; play('tap'); const r = await greet(n); b.disabled = false; if (!r.ok) { if (open === 'who') sheet('who'); return nay(r.error || '連不上雲端，等一下再試'); } hooks.cheer?.(n); FX.pop([innerWidth / 2 - $('app').getBoundingClientRect().x, innerHeight * .5], 'heart'); say(r.ball ? `${n}送你${R.BREEDS[r.ball].n}的毛球，你也送上新年祝福` : `跟${n}說了新年快樂`, 3200); meet(null); hud(true); if (open === 'who') sheet('who'); }
const nextArea = () => R.AREAS[isle.area + 1];
export function foggy() { const q = nextArea(); if (q) say(`前面還有霧，全公司再種 ${num(Math.max(1, q.at - isle.n))} 朵花就會散開`, 3600); }
/** 新區開放的演出，每人每次領一份開區禮 */
export function opened(area) {
  if (open || $('pull').className || $('rules').classList.contains('on')) return; const r = act({ k: 'area', s: area }); if (r.error) return; const q = R.AREAS[area], e = $('pull'); 
  e.innerHTML = `<div class="stage isle"><i class="rays"></i><img class="s" src="${pic('cloud0')}" alt=""><img class="s two" src="${pic(area >= 6 ? 'seaf' : area >= 2 ? 'snowf' : 'bamboof')}" alt=""></div><h2><em>迷霧散開了</em>${q.n}</h2><p>${q.a}</p><div class="got"><p><img src="${pic('c-slice')}" alt="">開區禮：年糕 ${r.cake} 份</p></div>`; e.className = 'on'; FX.rise(.45); const end = () => { FX.clear(); clearTimeout(t); e.className = ''; e.onclick = null; hooks.clear?.(area); }, t = setTimeout(end, 5000); setTimeout(() => { if (e.className) e.onclick = end; }, 900); hud(true);
}
function isleSheet() {
  const q = nextArea(), from = R.AREAS[isle.area].at, l = ranks().filter(f => f.b > 0);
  return `<h2>全公司種了 ${num(isle.n)} 朵花</h2><button class="x" aria-label="關閉"></button>${q ? `<div class="goal"><b>再 ${num(Math.max(1, q.at - isle.n))} 朵，開放「${q.n}」</b><i><u style="width:${Math.max(2, Math.min(100, (isle.n - from) / (q.at - from) * 100))}%"></u></i></div>` : '<div class="goal"><b>整個台北市區都開放了！</b></div>'}<p class="wet">你種的花 <b>${num(st.p.blooms)}</b> 朵，今天澆花加了 <b>${num(R.wateredToday(st.p, now()))}</b> 朵</p>${fieldList()}${grandList()}<h3>開放區域</h3><ol class="areas">${R.AREAS.map((a, i) => `<li class="${i <= isle.area ? 'ok' : ''}"><b>${a.n}</b><small>${a.a}</small><em>${i <= isle.area ? '已開放' : `${num(a.at)} 朵`}</em></li>`).join('')}</ol>${l.length ? `<h3>種最多花</h3>${l.map(rankRow).join('')}` : ''}${st.online ? '' : '<p>登入後種的花才會算進全公司。</p>'}`;
}
/* ───── 人物資訊：自己和同事都看得到 ───── */
export const ME = '@me';
const mine = () => { const p = st.p; return { n: hooks.name, me: 1, on: true, b: p.blooms, w: Math.round(p.walk / R.METRE), s: p.sheep, c: R.cardCount(p), r: p.sent || 0, k: p.foot && [p.foot.d, p.foot.m, p.foot.a, p.foot.b], f: R.flockOf(p).map(k => R.KINDS.indexOf(k)).join(''), x: hooks.me.x, y: hooks.me.y, ago: '' }; };
const called = f => f.me ? hooks.name === GHOST ? '訪客（我）' : `${safe(f.n)}（我）` : safe(f.n);
/** 全部的人，種花多的在前面 */
const ranks = () => [...hooks.dots(), ...(st.online ? [mine()] : [])].sort((a, b) => b.b - a.b);
const rankRow = (f, i) => `<button class="rank" data-who="${f.me ? ME : safe(f.n)}"><b>${i + 1}</b>${faceImg(f.n)}<span>${called(f)}${f.on && !f.me ? '<i class="live">散步中</i>' : ''}</span><em>${num(f.b)} 朵</em></button>`;
/** back：從別的畫面（大地圖）打開時，返回要做什麼 */
export function who(n, back) { whom = n; if (n === ME || hooks.dots().some(f => f.n === n)) { sheet('who'); if (back) { origin = back; sheet('who'); } $('sheet').scrollTop = 0; } }
const far = w => w < 1000 ? `${num(w)} 公尺` : `${(w / 1000).toFixed(1)} 公里`;
function whoSheet() {
  const all = ranks(), f = whom === ME ? mine() : hooks.dots().find(q => q.n === whom); if (!f) return ''; const at = all.findIndex(q => q.n === f.n) + 1, gap = Math.hypot(f.x - hooks.me.x, f.y - hooks.me.y), met = !f.me && st.online && R.metOf(st.p, now()).includes(f.n), n = {}; [...(f.f || '')].forEach(c => { const k = R.KINDS[c]; if (k) n[k] = (n[k] || 0) + 1; });
  const own = R.untally(f.s) || n, kinds = R.KINDS.filter(k => own[k] > 0), tile = (v, w) => `<div><b>${v}</b><small>${w}</small></div>`, others = [mine(), ...hooks.dots().sort((a, b) => b.on - a.on || b.at - a.at)].filter(q => q.n !== f.n);
  return `<div class="card">${faceImg(f.n)}<div><h2>${called(f)}</h2><p><i class="${f.on ? 'on' : ''}"></i>${f.me ? '' : f.on ? '散步中・' : `${f.ago}・`}${hooks.where(f.x, f.y)}${f.me ? '' : `<br>離你 ${far(gap / R.METRE)}`}</p></div></div><button class="x" aria-label="關閉"></button>
  <div class="nums">${tile(num(f.b), '種的花')}${tile(at && f.b ? `第 ${at} 名` : '還沒上榜', '種花排名')}${tile('w' in f ? far(f.w) : '—', '走過的路')}${tile(f.s ? num(kinds.reduce((a, k) => a + own[k], 0)) + ' 隻' : '—', '養的羊')}${tile('c' in f ? `${f.c}/${R.DECK.length}` : '—', '明信片')}${tile('r' in f ? `${num(f.r)} 次` : '—', '派羊搬貨')}</div>${f.k ? `<h3>散步紀錄</h3>${footNums({ m: f.k[0] === R.dayOf(now()) ? f.k[1] : 0, a: f.k[2], b: f.k[3] })}` : ''}
  <h3>${f.s ? `養過的羊 ${kinds.length}/${R.KINDS.length} 種` : '帶在身邊的羊'}</h3><div class="herd">${kinds.map(k => `<div><img src="${pic(k + 'f')}" alt="" loading="lazy"><small>${R.BREEDS[k].n} ×${own[k]}</small></div>`).join('')}</div>
  ${f.me ? '<div class="two"><button data-to2="farm">打開羊群</button><button data-to2="cards">明信片收藏冊</button></div>' : `<div class="two"><button data-hail="1" ${st.online && !met && gap < R.HAIL * 1.3 ? '' : 'disabled'}>${!st.online ? '登入後能打招呼' : met ? '今天打過招呼了' : gap < R.HAIL * 1.3 ? '打招呼' : '走近能打招呼'}</button><button data-to2="cards">寄明信片</button>${st.online ? `<button data-chat="${safe(f.n)}">傳訊息</button>` : ''}</div>`}
  ${others.length > (f.me ? 0 : 1) || !f.me ? `<h3>看其他人</h3><div class="crew">${others.map(q => `<button data-who="${q.me ? ME : safe(q.n)}" class="${q.on ? 'on' : ''}">${faceImg(q.n)}<b>${q.me ? '我' : safe(q.n)}</b></button>`).join('')}</div>` : ''}`;
}
function folkSheet() { const l = ranks(), on = l.filter(f => f.on && !f.me).length; return `<h2>地圖上的同事 ${l.filter(f => !f.me).length} 位<span>${on ? `${on} 位正在散步` : '現在沒有人在散步'}</span></h2><button class="x" aria-label="關閉"></button>${l.length ? l.map(rankRow).join('') : '<p>還沒有同事來過，第一個種花的就是你。</p>'}<p>依種的花排名，點一位看詳細資訊。</p>`; }

/* ───── 散步模式 ───── */
let touched = 0, dark = false, lamp = '', plain = false; addEventListener('pointerdown', () => { touched = performance.now(); }, true);
const len = m => m < 1000 ? `${Math.floor(m)} 公尺` : `${(m / 1000).toFixed(2)} 公里`, SAY = { walk: '走路中', rest: '等你邁開腳步', ride: '搭車中，先休息', off: '' };
const lasted = () => { const s = Math.max(0, Math.floor((Date.now() - FOOT.real.t) / 1000)), z = v => String(v).padStart(2, '0'); return s < 3600 ? `${s / 60 | 0}:${z(s % 60)}` : `${s / 3600 | 0}:${z((s / 60 | 0) % 60)}:${z(s % 60)}`; };
export const dim = () => dark;
/** 天氣牌子：左上角和首頁各一個，點了說明 */
const skyChip = () => SKY.sky.k ? `<img src="${pic('w0-' + SKY.icon())}" alt="">${SKY.degree()} <span>${SKY.name()}</span>` : '';
function skyShow() { const h = skyChip(); $('sky').innerHTML = h; $('sky').hidden = !h; const e = $('home').querySelector('.sky'); if (e) { e.innerHTML = h; e.hidden = !h; } window.herdCover(SKY.sky, SKY.dark()); wetHome(); }
const skySay = () => { play('tap'); const [a, b] = SKY.words(); say(a, 3600, b); }; addEventListener('herdsky', skyShow);
/** 首頁的雨：開著首頁才動，每秒 20 格 */
let drip = 0; function wetHome() { const e = $('home').querySelector('.air'), on = e && $('home').classList.contains('on') && ['rain', 'heavy', 'storm', 'typhoon', 'fog'].includes(SKY.sky.k); if (!on) { clearInterval(drip); drip = 0; if (e) e.getContext('2d').clearRect(0, 0, e.width, e.height); return; } if (drip) return; const c = e.getContext('2d'), t0 = performance.now(); drip = setInterval(() => { if (!e.isConnected || !$('home').classList.contains('on')) { clearInterval(drip); drip = 0; return; } if (document.hidden) return; const w = e.width = e.clientWidth, h = e.height = e.clientHeight; SKY.air(c, w, h, (performance.now() - t0) / 1000, 0, 0, true); }, 50); }
function night(v) { dark = v; $('dim').classList.toggle('on', v); if (v) footed(true); }
/** 今天的目標：進度條上三個點，走到就打勾 */
const goalBar = () => { const f = R.footOf(st.p, now()), top = R.GOALS.at(-1).m, next = R.GOALS.find((g, i) => !f.got.includes(i)), pos = [22, 48, 100], w = f.m >= top ? 100 : (() => { let a = 0, x = 0; for (let i = 0; i < 3; i++) { const g = R.GOALS[i].m; if (f.m < g) return x + (pos[i] - x) * (f.m - a) / (g - a); a = g; x = pos[i]; } return 100; })(); return `<div class="aim"><i><u style="width:${w}%"></u></i>${R.GOALS.map((g, i) => `<span class="${f.got.includes(i) ? 'ok' : ''}" style="left:${pos[i]}%"><em></em>${g.m < 1000 ? g.m + ' 公尺' : g.m / 1000 + ' 公里'}</span>`).join('')}</div><p class="nextgoal">${next ? `今天再走 ${len(Math.max(1, next.m - f.m))}，送${next.get}` : '今天的目標都走完了！'}</p>`; };
/** 走到目標就自動領，不用停下來按 */
function reach() { const f = R.footOf(st.p, now()); R.GOALS.forEach((g, i) => { if (f.m < g.m || f.got.includes(i)) return; const r = act({ k: 'goal', i }); if (r.error) return; SFX.cue('star', 0, { vol: .75 }); FX.pop('#walk', 'gold'); try { navigator.vibrate?.(200); } catch (e) {} say(`今天走到 ${len(g.m)}，拿到${r.cake ? `年糕 ${r.cake} 份` : ''}${r.cake && r.b ? '、' : ''}${r.b ? `${R.BREEDS[r.b].n}的毛球` : ''}`, 5000); lamp = ''; }); }
/** 每 0.3 秒更新；走了一陣子沒碰畫面就變暗省電 */
function footed(force) {
  const on = FOOT.real.on, s = FOOT.state(), f = R.footOf(st.p, now()); reach(); $('walk').classList.toggle('on', on); document.body.classList.toggle('stroll', on && !plain); if (!on) { if (dark) night(false); lamp = ''; $('kfoot').textContent = '散步'; return; }
  const k = `${s}${Math.floor(FOOT.real.m)}${FOOT.real.steps}${dark ? '' : lasted()}`; if (k !== lamp || force) {
    lamp = k; const dist = len(FOOT.real.m); $('kfoot').textContent = dist; if (dark) $('dim').innerHTML = `<b>${dist}</b><span>${FOOT.real.motion ? `${num(FOOT.real.steps)} 步・` : ''}${SAY[s]}</span><span class="g">${$('stroll').querySelector('.nextgoal')?.textContent || ''}</span><small>走路請看路，點一下回到畫面</small>`;
    if (!plain) { if (!$('stroll').children.length) $('stroll').innerHTML = `<div class="board"><p class="st"></p><b class="far"></b><div class="nums"></div><div class="gb"></div></div><div class="ctl"><button data-foot="plain">遊戲畫面</button><button data-foot="dim">省電畫面</button><button data-foot="stop" class="end">結束散步</button></div>`; const q = v => $('stroll').querySelector(v); q('.st').innerHTML = `<i class="${s}"></i>${SAY[s]}${FOOT.real.geo === 'no' ? '・方向看手機朝向' : ''}`; q('.far').textContent = dist; q('.nums').innerHTML = `${FOOT.real.motion ? `<div><b>${num(FOOT.real.steps)}</b><small>步數</small></div>` : ''}<div><b>${lasted()}</b><small>時間</small></div><div><b>${len(f.m)}</b><small>今天</small></div>`; const h = goalBar(); if (q('.gb').dataset.k !== h) { q('.gb').dataset.k = h; q('.gb').innerHTML = h; } }
  }
  if (!dark && !open && s === 'walk' && performance.now() - touched > 40000) night(true);
}
/** 最近七天的長條 */
function week() { const f = R.footOf(st.p, now()), l = Array.from({ length: 7 }, (_, i) => { const d = f.d - 6 + i; return [d, d === f.d ? f.m : f.log.find(q => q[0] === d)?.[1] || 0]; }), top = Math.max(500, ...l.map(q => q[1])); return `<div class="week">${l.map(([d, m]) => `<div class="${d === f.d ? 'now' : ''}"><small>${m ? m < 1000 ? Math.round(m) : (m / 1000).toFixed(1) + 'k' : ''}</small><i style="height:${m ? Math.max(5, m / top * 100) * .56 : 2}px"></i><b>${d === f.d ? '今天' : '日一二三四五六'[new Date(d * 86400000).getUTCDay()]}</b></div>`).join('')}</div>`; }
const footNums = f => `<div class="nums">${[[len(f.m), '今天'], [len(f.a), '累積'], [len(f.b), '最遠一天']].map(v => `<div><b>${v[0]}</b><small>${v[1]}</small></div>`).join('')}</div>`;
let trip = null;
function footSheet() {
  const f = R.footOf(st.p, now()), x = '<button class="x" aria-label="關閉"></button>', rec = `<h3>今天的目標</h3>${goalBar()}<h3>散步紀錄</h3>${footNums(f)}${f.a ? week() : ''}`;
  if (trip) return `<h2>散步回來了</h2>${x}<div class="foot"><b>${trip.m}</b><span>${trip.s}</span></div>${rec}`;
  return `<h2>散步模式</h2>${x}<p class="lead2">拿著手機在路上走，人物會往同一個方向跟著走。真的走 1 公尺，遊戲裡走 ${FOOT.GAIN} 公尺。</p><button class="act" data-foot="go">開始散步</button>${rec}<h3>出門前看一下</h3><ul class="tips"><li>走路請看路，過馬路先收起手機。</li><li>遊戲要開著才會算，沒碰畫面會自動變暗省電。收起手機再打開，會補算這段直線距離；搭車不算。</li><li>會問「動作」和「位置」權限，用來計步和看方向。位置只在這支手機裡計算，不會存也不會傳出去；同事只看得到你走了多遠。</li></ul>`;
}
async function footGo(b) { b.disabled = true; b.dataset.busy = 1; b.textContent = '等你按同意…'; const ok = await FOOT.start({ away: m => say(`收起手機時走了 ${num(m)} 公尺，小羊也長大了`, 4500) }); if (!ok) { b.disabled = false; delete b.dataset.busy; b.textContent = '再試一次'; return say('沒有拿到權限，請到瀏覽器設定允許動作或位置', 5000); } touched = performance.now(); plain = false; lamp = ''; $('stroll').innerHTML = ''; sheet(''); footed(true); if (SKY.bad()) { const [a, b] = SKY.words(); say(a, 9000, b); } }
function footDo(b) {
  const v = b.dataset.foot; play('tap'); if (v === 'go') return footGo(b); if (v === 'dim') { sheet(''); return night(true); } if (v === 'plain') { plain = true; footed(true); return say('點設定裡的散步模式回到散步畫面', 3000); }
  hooks.footSave(); reach(); trip = { m: len(FOOT.real.m), s: `${FOOT.real.motion ? `${num(FOOT.real.steps)} 步・` : ''}走了 ${lasted()}` }; FOOT.stop(); footed(true); sheet('foot'); $('sheet').scrollTop = 0;
}

/* ───── 首頁 ───── */
let face = null;
export function hero(im) { face = im; const e = $('hero'); if (!e) return; const h = im.height, q = e.getContext('2d'); q.clearRect(0, 0, e.width, e.height); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, h, h, 0, 0, e.width, e.height); e.classList.add('on'); }
/* ───── 公告：內容在 herd-news.js ───── */
let told = ''; try { told = localStorage.getItem('herdNews') || ''; } catch (x) {}
const fresh = () => told !== NEWS[0].id;
function news() {
  told = NEWS[0].id; try { localStorage.setItem('herdNews', told); } catch (x) {} document.querySelector('#home .news em')?.remove();
  const e = $('rules'); e.innerHTML = `<div class="book"><h1>公告</h1>${NEWS.map(q => `<h2 class="day"><small>${q.day}</small>${q.title}</h2>${q.rows.map(r => `<section><span${r[0][0].startsWith('p-') ? ' class="wide"' : ''}>${ring(r[0])}</span><div><h3>${r[1]}</h3><p>${r[2]}</p></div></section>`).join('')}${q.foot ? `<p class="note">${q.foot}</p>` : ''}`).join('')}</div><button class="go">知道了</button>`;
  e.classList.add('on'); e.querySelector('.go').onclick = () => { unlock(); play('tap'); e.classList.remove('on'); };
}
function stats(up) { const p = st.p, q = up && nextArea(), a = up && R.AREAS[isle.area].at; return `${up ? `<div class="nums">${[[num(p.blooms), '種的花'], [num(R.sheepOf(p)) + ' 隻', '養的羊'], [`${R.cardCount(p)}/${R.DECK.length}`, '明信片'], [far(p.walk / R.METRE), '走過的路']].map(v => `<div><b>${v[0]}</b><small>${v[1]}</small></div>`).join('')}</div><button class="all" data-h="isle"><span>全公司種了 <b>${num(isle.n)}</b> 朵花</span><i><u style="width:${q ? Math.max(3, Math.min(100, (isle.n - a) / (q.at - a) * 100)) : 100}%"></u></i><small>${q ? `再 ${num(Math.max(1, q.at - isle.n))} 朵開放「${q.n}」` : '整個台北市區都開放了'}</small></button>` : '<p class="wait">帶著羊群逛台北，走到哪、花開到哪</p>'}`; }
export function home() {
  const e = $('home'), p = st.p, up = document.body.classList.contains('ready') && p; sheet(''); e.classList.add('on'); clearInterval(drip); drip = 0; dispatchEvent(new Event('herdhome'));
  const pets = up ? [...new Set(R.flockOf(p))].slice(-3) : ['white']; while (pets.length < 2) pets.push('white');
  e.innerHTML = `<div class="top"><a class="hb" href="../index.html" id="leave">離開</a><button class="hb sky" data-h="sky" aria-label="現在天氣" hidden></button>${up && !st.online ? '<span class="hb off">沒登入，只存這台</span>' : ''}<button class="hb snd" data-h="sound" aria-label="聲音開關">${$('snd').innerHTML}</button></div><h1><img src="art/herd/logo.webp?v=1" alt="走春牧羊"></h1>
  <div class="scene">${pets.map((k, i) => `<img class="pet p${i}" src="${pic(k + (i === 1 ? 's' : 'f'))}" alt="">`).join('')}<canvas id="hero" width="480" height="480"></canvas></div>
  <button class="news" data-h="news"><b>公告</b><span>${NEWS[0].title}</span>${fresh() ? '<em>NEW</em>' : ''}</button>
  <div class="panel">${stats(up)}</div>
  <button class="go" ${up ? '' : 'disabled'}>${up ? p.walk > 0 ? '繼續走春' : '開始走春' : '載入中…'}</button>
  ${FOOT.can() ? `<button class="make out" data-h="foot" ${up ? '' : 'disabled'}>散步模式</button>` : ''}
  <nav><button data-h="rules">玩法說明</button><button data-h="shop" ${up ? '' : 'disabled'}>商城</button><button data-h="me" ${up ? '' : 'disabled'}>我的資訊</button><button data-h="folk" ${up ? '' : 'disabled'}>其他同事</button></nav>${up && hooks.name === GHOST && window.playerGate ? '<button class="make" data-h="make">創建自己的人物</button>' : ''}`;
  e.insertAdjacentHTML('afterbegin', '<canvas class="air"></canvas>'); skyShow(); if (face) hero(face); const close = () => e.classList.remove('on');
  const enter = then => { unlock(); SFX.ready(); play('go'); sheet(''); let seen = p.pulled > 0; try { seen ||= !!localStorage.getItem('herdRules'); localStorage.setItem('herdRules', '1'); } catch (x) {} const ok = () => { close(); then?.(); }; if (seen) ok(); else rules('開始走春', ok); }; e.querySelector('.go').onclick = () => enter();
  e.onclick = v => { const h = v.target.closest('[data-h]')?.dataset.h; if (!h) { if (v.target.id === 'hero' && up) { play('tap'); who(ME); } else if (open && !v.target.closest('.go')) sheet(''); return; } if (h === 'sound') return dispatchEvent(new Event('herdsound')); if (h === 'sky') return skySay(); play('tap'); if (h === 'rules') rules('回首頁'); else if (h === 'news') news(); else if (h === 'me') who(ME); else if (h === 'foot') enter(() => sheet('foot')); else if (h === 'make') window.playerGate.open(); else { if (h === 'shop') purse(); sheet(h); $('sheet').scrollTop = 0; } };
  if (up && worn(p.wear).length) pets.forEach((k, i) => portrait(k, i === 1 ? 's' : 'f', p.wear).then(u => { const q = u && e.querySelector('.pet.p' + i); if (q) { q.src = u; q.classList.add('tall'); } }));
  if (up && fresh() && p.pulled > 0 && hooks.name !== GHOST) news();   // 玩過的人自動看一次；新的人先看玩法
  $('leave').onclick = v => { if (new URLSearchParams(location.search).has('embed') && parent !== window) { v.preventDefault(); parent.postMessage({ type: 'expeditionExit' }, location.origin); } };
}
const flockCount = () => { const n = {}; R.flockOf(st.p).forEach(k => { n[k] = (n[k] || 0) + 1; }); return n; };
/** 先幫忙選好剛好夠力氣的隊伍：力氣小的先上，至少留一隻 */
function pickTeam(b) { team = R.bestTeam(st.p, b.c); }
function clock() { const p = st.p, t = now(), fast = (p.bell || 0) - t, z = $('fast'); z.hidden = !(fast > 0); if (fast > 0) z.textContent = `加速 ${Math.floor(fast / 60000)}:${String(Math.floor(fast / 1000) % 60).padStart(2, '0')}`; const l = R.tripsOf(p), done = l.filter(q => R.back(q, t)).length, e = $('team'), key = `${l.length},${done}`; if (e.dataset.k !== key) { if (done && done > Number(e.dataset.k?.split(',')[1] ?? 9) && !open) { FX.pop('#team', 'gold'); say('羊搬回來了，點推車收貨', 2600); } e.dataset.k = key; e.classList.toggle('done', !!done); $('nteam').textContent = done ? '收貨' : `${l.length}/${R.teamsOf(p)}`; if (open === 'team') sheet('team'); } if (open === 'team') for (const q of l) { const s = $('sheet').querySelector(`[data-left="${q.id}"]`); if (s) { s.textContent = mmss(q.at + q.ms - t); s.nextSibling.firstChild.style.width = Math.min(100, (t - q.at) / q.ms * 100) + '%'; } } }
/** 花盆的圖：n 是長到哪個階段，買了別的盆子就換 */
const potPic = (n, k = st.p.wear?.pot) => pic((k || 'pot') + n);
/** 花盆展開或收起；還在學怎麼玩的時候一直展開 */
let spread = null; try { spread = localStorage.getItem('herdPots') === '1' ? true : null; } catch (e) {}
function potted(v) { spread = v; try { localStorage.setItem('herdPots', v ? '1' : '0'); } catch (e) {} potBox(); }
const potBox = () => { const v = spread ?? st.p.pulled < 4; $('app').classList.toggle('potted', v); $('pots').setAttribute('aria-expanded', v); };
/** 走到據點旁邊：出現據點按鈕 */
let fortSpot = null; export function fort(q) { fortSpot = q; const b = $('fort'); b.hidden = !q; if (q && b.textContent !== q.t) b.textContent = q.t; }
export function openFort(i) { FORT.show(i); sheet('fort'); $('sheet').scrollTop = 0; }
/** 花盆與按鈕：內容有變才重畫 */
export function hud(force) {
  clock(); tasked(); footed(); const p = st.p, t = now(), more = R.morePot(p), pots = p.pots.map(q => q ? { b: q.b, r: R.ripe(q, t), g: R.grown(q, t) / q.need, left: m(q.need - R.grown(q, t)) } : null), key = JSON.stringify([pots.map(q => q && [q.b, q.r, q.left]), R.bagOf(p), R.bagCells(p), R.sheepOf(p), p.blooms, more, R.bagMax(p), R.cardCount(p), p.wear?.pot]);
  { const q = nextArea(), a = R.AREAS[isle.area].at; $('isle').style.width = (q ? Math.max(4, Math.min(100, (isle.n - a) / (q.at - a) * 100)) : 100) + '%'; }
  if (key === was && !force) return; was = key;
  if ($('dock').children.length !== pots.length + (more ? 1 : 0)) $('dock').innerHTML = pots.map((_, i) => `<button class="pot" data-i="${i}"><span class="ball"></span><img alt=""><b></b><i><u></u></i></button>`).join('') + (more ? `<div class="pot lock"><img src="${pic('pot0')}" alt=""><b>${more[0]} 隻羊<br>多一盆</b></div>` : '');
  pots.forEach((q, i) => { const e = $('dock').children[i], im = e.querySelector('img'), src = potPic(!q ? 0 : q.r ? 3 : q.g > .5 ? 2 : 1); if (im.getAttribute('src') !== src) im.src = src; e.className = 'pot' + (q ? q.r ? ' ripe' : ' grow' : ' free'); e.querySelector('b').textContent = !q ? '種毛球' : q.r ? '拔羊！' : `${q.left} 公尺`; e.querySelector('u').style.width = (q ? q.g * 100 : 0) + '%'; e.querySelector('.ball').style.backgroundImage = q ? `url(${pic('w-' + q.b)})` : ''; e.setAttribute('aria-label', !q ? '空花盆，種毛球' : `${R.BREEDS[q.b].n}，${q.r ? '可以拔了' : `還要走 ${q.left} 公尺`}`); });
  { const ripe = pots.filter(q => q?.r).length, free = pots.filter(q => !q).length, g = pots.filter(q => q && !q.r).sort((a, b) => b.g - a.g)[0], e = $('pots'), src = potPic(ripe ? 3 : g ? g.g > .5 ? 2 : 1 : 0), im = e.querySelector('img'); if (im.getAttribute('src') !== src) im.src = src; e.className = 'pot' + (ripe ? ' ripe' : ''); e.querySelector('b').textContent = ripe ? `可拔 ${ripe} 隻` : free ? `空 ${free} 盆` : `${g.left} 公尺`; potBox(); }
  { const l = pots.filter(q => q?.r).map(q => R.BREEDS[q.b]); if (l.length) FX.warm('hit', ...(l.some(q => q.tier === 2) ? ['rare'] : []), ...(l.some(q => q.tier > 2) ? ['legend'] : []), ...new Set(l.map(q => q.type))); }
  $('nbag').textContent = `${R.bagCells(p)}/${R.bagMax(p)}`; $('nsheep').textContent = R.sheepOf(p); $('ncard').textContent = `${R.cardCount(p)}/${R.DECK.length}`; $('nbloom').textContent = p.blooms.toLocaleString();
}
/** 新手一步一步的提示 */
export function hint() { const p = st.p, t = now(); if (open || here || inn || prize) return ''; if (R.tripsOf(p).some(q => R.back(q, t)) && p.sent < 4) return '羊回來了，點右邊的推車收貨'; if (p.pots.some(q => R.ripe(q, t))) return p.pulled < 4 ? '長好了，點花盆把小羊拔出來！' : ''; if (p.pulled < 4 && R.bagOf(p) && p.pots.some(q => !q)) return '點下面的花盆，種下毛球'; if (p.pulled < 2 && p.pots.some(Boolean)) return '按住畫面散步，小羊會跟著長大'; if (p.pulled < 4 && !R.bagOf(p)) return '跟著箭頭去撿毛球'; if (!p.sent && p.pulled) return '跟著紅色箭頭，派羊去搬紅包'; return ''; }
/** 貨物送什麼：圖示加文字，派羊、收貨、規則都用這個 */
const GIVE = { gold: 'c-coin', luck: 'c-bag', season: 'w-t0', local: 'w-picnic', rare: 'w-gold', mid: 'w-bamboo', balls: 'w-white', lamb: 'whitef', card: 'c-post', bell: 'c-bell', grow: 'pot1', cake: 'c-slice' };
const gives = g => `<div class="gives"><em>搬回來送</em>${R.givesOf(g).map(q => `<span><img src="${pic(GIVE[q[0]])}" alt="">${q[1]}</span>`).join('')}</div>`;
/** 能力條：等級、升級進度、下一級多什麼 */
const skill = (n, l, lv, have, unit, gain) => { const a = l[lv - 1][0], q = l[lv]; return `<div class="skill"><p><b>${n} Lv.${lv}</b><span>${q ? `再${unit[0]} ${q[0] - have} ${unit[1]}升級` : '滿級'}</span></p><i><u style="width:${q ? Math.max(3, (have - a) / (q[0] - a) * 100) : 100}%"></u></i>${q ? `<small>下一級：${gain(lv + 1)}</small>` : ''}</div>`; };
const sackGain = v => `籃子有 ${R.SACK[v - 1][1]} 格${v === R.MIX_LV ? `，${R.MIX} 顆可以換 1 顆高一級的` : ''}`, newLoad = v => Object.keys(R.CARGO).filter(k => R.CARGO[k].lv === v);
const haulGain = v => [newLoad(v).length ? `會搬${newLoad(v).map(k => R.CARGO[k].n).join('、')}` : '', R.HAUL[v - 1][1] > R.HAUL[v - 2][1] ? `同時派 ${R.HAUL[v - 1][1]} 隊` : '', (R.HAUL[v - 1][2] || 0) > (R.HAUL[v - 2][2] || 0) ? `搬運時間少 ${R.HAUL[v - 1][2] * 100}%` : ''].filter(Boolean).join('，');
const card = (k, n, foot, off) => `<img src="${pic(k)}" alt="" class="${off ? 'off' : ''}"><b>${n}</b>${foot}`;
/* ───── 面板的出口：叉叉固定在右上角，資訊頁下面固定一顆返回；從哪一頁點進來就回到哪一頁 ───── */
const PAGE = { folk: '同事名單', who: '人物資訊', farm: '羊群', dex: '圖鑑', breed: '這種羊', cards: '收藏冊', card: '明信片', isle: '種花進度', foot: '散步模式', mail: '同事的心意', bag: '籃子', fort: '據點', team: '搬貨隊', shop: '商城', pick: '挑毛球', nav: '導航' };
let trail = [], cur = null, deep = false, origin = null;
const spot = v => ({ v, whom, breed, view }), same = (a, b) => a && b && a.v === b.v && (a.v !== 'who' || a.whom === b.whom) && (a.v !== 'breed' || a.breed === b.breed) && (a.v !== 'card' || a.view === b.view);
/** 面板裡點進去的（deep）才記上一頁；換一個人、羊圈換分頁算同一層 */
function track(v) {
  if (!v) { trail = []; cur = origin = null; return; } const q = spot(v); if (same(q, cur)) return; if (!deep) { trail = []; origin = null; } else { const i = trail.findIndex(p => same(p, q)); if (i >= 0) trail.length = i; else if (cur && !(cur.v === v && v === 'who') && !(['farm', 'dex'].includes(cur.v) && ['farm', 'dex'].includes(v))) trail.push({ ...cur, y: $('sheet').scrollTop }); } cur = q;
}
function sheet(v) { track(v); draw(v); FX.warm(...({ shop: ['item'], bag: ['fuse'], team: ['item'] }[v] || [])); if (v && open === v) exits(v); }
function exits(v, e = $('sheet')) {
  const x = e.querySelector('.x'), bar = document.createElement('div'); bar.className = 'exit'; if (x) bar.append(x); e.prepend(bar); e.classList.toggle('info', !!PAGE[v]); if (!PAGE[v]) return;
  const b = document.createElement('div'); b.className = 'exitb'; b.innerHTML = `<button data-exit="1">${trail.length ? '返回' + PAGE[trail.at(-1).v] : origin ? '返回地圖' : $('home').classList.contains('on') ? '回首頁' : '返回遊戲'}</button>`; e.append(b);
}
function goBack() { play('tap'); const q = trail.pop(); if (!q) { const o = origin; sheet(''); return o?.(); } ({ whom, breed, view } = q); cur = spot(q.v); draw(q.v); if (open !== q.v) return; exits(q.v); $('sheet').scrollTop = q.y; }
/* ───── 即時更新：撿到東西、收到禮物、同事走動，開著的面板和首頁自己跟著變 ───── */
/** 只改有變的地方，不重做整頁，捲到哪裡、按到一半都不受影響 */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.face !== b.dataset?.face) return a.replaceWith(b); if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; } if (a.nodeType !== 1) return;
  for (const q of [...b.attributes]) if (a.getAttribute(q.name) !== q.value && !(q.name === 'src' && a.dataset.face)) a.setAttribute(q.name, q.value); for (const q of [...a.attributes]) if (!b.hasAttribute(q.name)) a.removeAttribute(q.name); kids(a, b);
}
function kids(a, b) { const x = [...a.childNodes], y = [...b.childNodes]; y.forEach((n, i) => x[i] ? morph(x[i], n) : a.append(n)); x.slice(y.length).forEach(n => n.remove()); }
/** 一直在變的（走路、種花）不算，其他有變就馬上更新；走路這類每 2 秒跟一次 */
const SLOW = new Set(['seq', 'at', 'x', 'y', 'w', 'walk', 'blooms', 'foot', 'plot', 'aid', 'water']); let mark = '', lately = 0, held = false; const faces = paint;
export function live() {
  if (!st.p || held) return; const k = JSON.stringify(st.p, (n, v) => SLOW.has(n) ? 0 : v) + st.gold, t = performance.now(); if (k === mark && t - lately < 2000) return; mark = k; lately = t;
  const e = $('sheet'), h = $('home'); if (h.classList.contains('on') && document.body.classList.contains('ready')) { const q = document.createElement('div'); q.innerHTML = stats(true); kids(h.querySelector('.panel'), q); }
  if (!open || e.querySelector('[data-busy]')) return; const v = open, q = document.createElement('div'); draw(v, q, () => {}); if (open !== v) return; exits(v, q); kids(e, q); faces(e);
}
/** 籃子滿了還碰到毛球：這一種還差幾顆可以換，或怎麼空出位置。回傳 say() 要的 [標題, 多久, 說明] */
/** 離下一顆星還差幾隻：養著的加上花盆裡正在長的（grow）一起算，每個畫面都用這個，數字才會一樣 */
const nextStar = k => { const grow = st.p.pots.filter(q => q?.b === k).length, n = (st.p.sheep[k] || 0) + grow, s = R.starOf(n), next = R.STARS[s]; return { grow, star: s + 1, left: next ? next - n : 0, soon: grow && s > R.starOf(n - grow) ? s : 0 }; };   // soon：花盆長好就會先升到幾星
const more = (k, w = '再養') => { const q = nextStar(k); const t = q.left ? `${w} ${q.left} 隻升 ${q.star} 星` : ''; return q.soon ? `花盆長好就 ${q.soon} 星${t && '，' + t}` : `${t || '已經滿星'}${q.grow ? `（花盆裡 ${q.grow} 隻已算）` : ''}`; };
/** 拔羊畫面下面那行：再養幾隻升星、再拔幾隻籃子變大 */
function toNext(k) { const p = st.p, lv = R.sackLv(p), q = R.SACK[lv]; return [nextStar(k).left ? `${R.BREEDS[k].n}：${more(k)}` : '', q ? `再拔 ${q[0] - p.pulled} 隻小羊，籃子變 ${q[1]} 格` : ''].filter(Boolean); }
export function bagFull(k) {
  const p = st.p, n = p.bag[k] || 0, q = R.BREEDS[k], up = R.TIERS[q.tier + 1]?.n, able = R.KINDS.find(b => b !== k && R.canMix(p, b)), l = [];
  if (R.sackLv(p) < R.MIX_LV) l.push(`再拔 ${R.SACK[R.MIX_LV - 1][0] - p.pulled} 隻小羊，同一種 ${R.MIX} 顆就可以換 1 顆高一級的`);
  else if (q.tier > 1) l.push(`${R.TIERS[q.tier].n}毛球很難得，空出一格再回來撿`);
  else if (n >= R.MIX) l.push(`${q.n}有 ${n} 顆，現在就可以換 1 顆${up}的`); else l.push(`${q.n}湊滿 ${R.MIX} 顆可以換 1 顆${up}的`);
  l.push(n ? `種掉一顆${q.n}，那一格就有空位了` : `種掉或丟掉幾顆，空出一格就能撿`);
  if (able && !(q.tier < 2 && n >= R.MIX)) l.push(`打開籃子，${R.BREEDS[able].n}可以先換成高一級的`); return [`籃子 ${R.bagMax(p)} 格都滿了，撿不下${q.n}的毛球`, 5200, l.join('\n')];
}
/** 籃子裡這一種還差幾顆可以換 */
const mixLeft = (p, k) => R.sackLv(p) >= R.MIX_LV && R.BREEDS[k].tier < 2 && !R.canMix(p, k) ? `<small class="lack">還差 ${R.MIX - (p.bag[k] || 0)} 顆可換</small>` : '';
function draw(v, e = $('sheet'), paint = faces) {
  if (v !== 'shop' && v !== 'pick' && v !== 'nav') sure = ''; if (v !== 'bag') toss = ''; if (v !== 'foot') trip = null; open = v; const p = st.p; e.classList.toggle('on', !!v); if (!v) return;
  if (v === 'plant') e.innerHTML = plantSheet();
  else if (v === 'bag') { const l = R.KINDS.filter(k => p.bag[k] > 0).sort((a, b) => R.BREEDS[b].tier - R.BREEDS[a].tier);
    e.innerHTML = `<h2>毛球籃子 ${R.bagCells(p)}/${R.bagMax(p)} 格<span>共 ${R.bagOf(p)} 顆</span></h2><button class="x" aria-label="關閉"></button>${skill('採集能力', R.SACK, R.sackLv(p), p.pulled, ['拔', '隻小羊'], sackGain)}<div class="grid big">${l.map(k => { const q = R.BREEDS[k], n = p.bag[k] || 0; return `<div ${frame(k)}>${band(k)}${card('w-' + k, `${q.n} ×${n}`, `${why(k).tag}${n ? `<div class="tools">${R.canMix(p, k) ? `<button class="mixb" data-mix="${k}">${R.MIX} 顆換${R.TIERS[q.tier + 1].n}</button>` : mixLeft(p, k)}<small>佔 ${R.cellsOf(n)} 格</small><button class="toss${toss === k ? ' sure' : ''}" data-toss="${k}" aria-label="丟掉一顆${q.n}的毛球">${toss === k ? '確定丟' : '丟掉'}</button></div>` : ''}`, !n)}</div>`; }).join('')}</div><p>${`同一種 ${R.STACK} 顆疊一格。${l.length ? `${R.sackLv(p) >= R.MIX_LV ? `同一種 ${R.MIX} 顆可以換 1 顆高一級的，最高換到稀有。` : ''}不要的可以丟掉，丟了拿不回來。` : '籃子空了，跟著箭頭去撿毛球。'}毛球每 6 小時換一批，哪裡撿得到哪一種，看羊群的圖鑑。`}</p>`; }
  else if (v === 'isle') { e.innerHTML = isleSheet(); paint(e); }
  else if (v === 'folk') { e.innerHTML = folkSheet(); paint(e); }
  else if (v === 'foot') e.innerHTML = footSheet();
  else if (v === 'who') { const h = whoSheet(); if (!h) return sheet(''); e.innerHTML = h; paint(e); }
  else if (v === 'mail') { const l = p.mail || [], n = l.reduce((a, q) => a + q.cake, 0); e.innerHTML = `<h2>${l.some(q => q.c) ? '同事寄來的心意' : '同事來打過招呼'}${n ? `<span>收到年糕 ${n} 份</span>` : ''}</h2><button class="x" aria-label="關閉"></button>${l.map(q => q.c ? `<div class="trip">${faceImg(q.n)}<div><b>${safe(q.n)}寄明信片給你</b><small>${R.WISHES[q.w] || ''}</small></div><img class="mini" src="${art(q.c)}" alt=""></div>` : `<div class="trip">${faceImg(q.n)}<div><b>${safe(q.n)}</b><small>${q.cake ? '新年快樂！送你年糕 1 份' : '新年快樂！'}</small></div></div>`).join('')}${l.some(q => q.c) ? '<p>明信片都收進收藏冊了，點設定裡的明信片可以回寄。</p>' : ''}${n ? '<p>年糕可以餵花盆，讓小羊快點長大。</p>' : ''}`; paint(e); }
  else if (v === 'cards') { e.innerHTML = album(); paint(e); }
  else if (v === 'metro') { if (!halt) return sheet(''); e.innerHTML = metro(); }
  else if (v === 'card') { e.innerHTML = cardSheet(); paint(e); }
  else if (v === 'pot') { const q = p.pots[slot]; if (!q) return sheet(''); e.innerHTML = `<h2>${R.BREEDS[q.b].n}<span>還要走 ${m(q.need - R.grown(q, now()))} 公尺</span></h2><button class="x" aria-label="關閉"></button><button class="act" data-feed="1"><img src="${pic('c-slice')}" alt="">餵年糕，少走 ${m(R.FEED)} 公尺</button><p>還有 ${p.cake} 份年糕。</p>`; }
  else if (v === 'send') { if (!here) return sheet(''); const g = R.CARGO[here.c], n = flockCount(), w = R.powerOf(team, here.c), l = R.flockOf(p).length, ok = w >= g.need;
    const on = R.KINDS.filter(k => team[k]); e.innerHTML = `<h2 class="with"><img src="${pic('c-' + here.c)}" alt=""><i>派羊搬${g.n}</i></h2><button class="x" aria-label="關閉"></button>${gives(g)}${swap ? '' : `<div class="squad">${on.map(k => `<span><img src="${pic(k + 'f')}" alt="${R.BREEDS[k].n}"><b>×${team[k]}</b></span>`).join('') || '<em>還沒選羊</em>'}</div>`}<div class="load"><i><u style="width:${Math.min(100, w / g.need * 100)}%"></u></i><b>力氣 ${w}/${g.need}</b></div>${swap ? `<p>多派幾隻會更快回來。${g.el ? `${R.TYPES[g.el]}屬性的羊搬這個，力氣加倍。` : ''}至少留一隻陪你。</p><div class="grid">${R.KINDS.filter(k => n[k]).map(k => `<div ${frame(k)}>${ewe(k, `${own(k)}<small>身邊 ${n[k]} 隻<br>力氣 ${R.powerAt(k, here.c)}${g.el && R.BREEDS[k].type === g.el ? ' <i class="x2">加倍</i>' : ''}</small><span class="step"><button data-t="${k}" data-d="-1" aria-label="少派一隻${R.BREEDS[k].n}" ${team[k] ? '' : 'disabled'}>−</button><em>${team[k] || 0}</em><button data-t="${k}" data-d="1" aria-label="多派一隻${R.BREEDS[k].n}" ${(team[k] || 0) < n[k] && R.countOf(team) < l - 1 ? '' : 'disabled'}>＋</button></span>`)}</div>`).join('')}</div>` : ''}<div class="goes"><button class="own" data-swap="1">${swap ? '收起來' : '換羊'}</button><button class="act" data-go="1" ${ok ? '' : 'disabled'}>${ok ? `出發，約 ${mmss(R.tripMs(here, team, !p.sent, R.hurryOf(p)))}` : `還差 ${g.need - w} 份力氣`}</button></div>`; }
  else if (v === 'team') { const l = R.tripsOf(p), t = now(); e.innerHTML = `<h2>搬貨隊 ${l.length}/${R.teamsOf(p)}<span>今天領了 ${num(R.GOLD_DAY - R.goldLeft(p, t))}/${num(R.GOLD_DAY)} 遊戲幣</span></h2><button class="x" aria-label="關閉"></button>${skill('搬貨能力', R.HAUL, R.haulLv(p), p.sent || 0, ['派', '趟'], haulGain)}${l.filter(q => R.back(q, t)).length > 1 ? `<button class="act sweep" data-c="all">全部收貨（${l.filter(q => R.back(q, t)).length} 隊）</button>` : ''}${l.map(q => { const g = R.CARGO[q.c], ok = R.back(q, t); return `<div class="trip"><img src="${pic('c-' + q.c)}" alt=""><div><b>${g.n}</b><small>${R.countOf(q.t)} 隻羊・送 ${g.get}</small></div>${ok ? `<button data-c="${q.id}">收貨</button>` : `<span><em data-left="${q.id}">${mmss(q.at + q.ms - t)}</em><i><u style="width:${Math.min(100, (t - q.at) / q.ms * 100)}%"></u></i></span>`}</div>`; }).join('')}<p>${l.length ? '關掉遊戲，羊也會繼續搬。' : '路上看到紅包、年糕這些貨物，走過去就能派羊搬。'}${p.cake ? `<br>年糕 ${p.cake} 份，點長到一半的花盆可以餵。` : ''}</p><h3>會搬的貨物</h3><div class="grid">${Object.entries(R.CARGO).sort((a, b) => (a[1].lv || 1) - (b[1].lv || 1)).map(([k, g]) => { const ok = (g.lv || 1) <= R.haulLv(p); return `<div>${card('c-' + k, g.n, `<small>${ok ? `${g.need} 份力氣${g.el ? type(g.el) : ''}` : `Lv.${g.lv} 解鎖`}<br>送 ${g.get}</small>`, !ok)}</div>`; }).join('')}</div>`; }
  else if (v === 'task') e.innerHTML = taskSheet();
  else if (v === 'fort') { e.innerHTML = FORT.html(); paint(e); }
  else if (v === 'shop') e.innerHTML = shopSheet();
  else if (v === 'nav') e.innerHTML = navSheet();
  else if (v === 'pick') e.innerHTML = pickSheet();
  else if (v === 'dex') e.innerHTML = dexSheet();
  else if (v === 'breed') e.innerHTML = breedSheet();
  else e.innerHTML = farmSheet();
}
/* ───── 商城：按一次變「確定買」，再按才扣遊戲幣 ───── */
let swap = false, sure = '', paying = false, dolls = {};
const coin = v => `<span class="coin"><img src="${pic('c-coin')}" alt="遊戲幣">${num(v)}</span>`, tag2 = g => R.GOODS[g].card ? art(g) : pic({ cake: 'c-slice', bell: 'c-bell', ball: 'w-plum' }[g] || g + '0');
/** 預覽：我的羊戴上這個的樣子；還沒畫好先空著，畫好再補 */
function doll(o) { const k = R.flockOf(st.p)[0] || 'white', id = k + worn(o); if (dolls[id] === undefined) { dolls[id] = ''; portrait(k, 'f', o).then(u => { if (!u) { delete dolls[id]; return; } dolls[id] = u; mark = ''; }); } return dolls[id] || pic(k + 'f'); }
/** 買的按鈕：缺錢、買完、沒登入都直接寫在上面 */
function buyBtn(g, b = '') {
  const k = g + '|' + b, q = R.GOODS[g], left = q.day ? q.day - R.boughtOf(st.p, g, now()) : 1, cost = R.priceOf(g, b); if (!st.online) return `<button disabled>${coin(cost)}</button>`; if (left < 1) return '<button disabled>明天再來</button>';
  return `<button data-buy="${k}" class="${sure === k ? 'sure' : ''}" ${st.gold >= cost ? '' : 'disabled'} aria-label="買${q.n}，${cost} 遊戲幣">${sure === k ? '確定買' : coin(cost)}</button>`;
}
function wearBtn(g) { const q = R.GOODS[g], on = st.p.wear?.[q.slot] === g; return R.owns(st.p, g) ? `<button data-wear="${g}" class="${on ? 'worn' : 'own'}">${on ? q.slot === 'pot' ? '換回原本' : '拿下來' : q.slot === 'pot' ? '換上' : '戴上'}</button>` : buyBtn(g); }
function shopSheet() {
  const p = st.p, t = now(), row = (g, btn, more = '') => `<div class="trip"><img src="${tag2(g)}" alt=""><div><b>${R.GOODS[g].n}</b><small>${R.GOODS[g].d}${more}</small></div>${btn}</div>`, left = g => `<br>今天還能買 ${R.GOODS[g].day - R.boughtOf(p, g, t)} 個`, of = f => Object.keys(R.GOODS).filter(g => f(R.GOODS[g])), other = { n: 'h', h: 'n' };
  return `<h2>商城${st.online ? `<span class="purse">${st.gold === null ? '' : coin(st.gold)}</span>` : ''}</h2><button class="x" aria-label="關閉"></button>${st.online ? '' : '<p class="need">登入後才有遊戲幣，才能買東西。</p>'}<div class="shop">
  <h3>補給</h3>${row('cake', buyBtn('cake'), left('cake'))}${row('bell', buyBtn('bell'), p.bell > t ? `<br>響著，還有 ${Math.ceil((p.bell - t) / 60000)} 分鐘` : left('bell'))}${row('ball', R.boughtOf(p, 'ball', t) >= R.GOODS.ball.day ? '<button disabled>明天再來</button>' : '<button data-to2="pick" class="own">挑一種</button>', left('ball'))}<div class="trip"><img src="art/herd/i-nav.webp?v=1" alt=""><div><b>導航一日券</b><small>選好景點，人物自己走過去<br>${R.passOn(p, t) ? `可以用到 ${day(p.pass.until)}` : `一天 ${num(R.PASS.price)} 遊戲幣`}</small></div><button data-to2="nav" class="own">${R.passOn(p, t) ? '排路線' : '看內容'}</button></div>
  <h3>羊的配件<small>整群羊都會戴，同事也看得到</small></h3><div class="grid three">${of(q => q.slot === 'n' || q.slot === 'h').map(g => { const q = R.GOODS[g], o = { [other[q.slot]]: p.wear?.[other[q.slot]], [q.slot]: g }; return `<div><img class="doll" src="${doll(o)}" alt=""><b>${q.n}</b>${wearBtn(g)}</div>`; }).join('')}</div>
  <h3>花盆</h3><div class="grid three duo">${of(q => q.slot === 'pot').map(g => `<div><img class="doll" src="${potPic(2, g)}" alt=""><b>${R.GOODS[g].n}</b>${wearBtn(g)}</div>`).join('')}</div>
  <h3>祝福明信片<small>買一次，之後每天都能寄給同事</small></h3><div class="deck two2">${of(q => q.card).map(g => `<div><img src="${art(g)}" alt="" loading="lazy"><b>${R.GOODS[g].n}</b>${R.owns(p, g) ? `<button data-card="${g}" class="own">寄給同事</button>` : buyBtn(g)}</div>`).join('')}</div></div>
  <p>玩小遊戲、派羊搬貨都能拿到遊戲幣，所有小遊戲共用。</p>`;
}
function pickSheet() { const l = R.forSale(st.p); return `<h2>挑一種毛球<span class="purse">${st.gold === null ? '' : coin(st.gold)}</span></h2><button class="x" aria-label="關閉"></button><div class="shop"><div class="grid three">${l.map(k => { return `<div ${frame(k)}>${card('w-' + k, R.BREEDS[k].n, `${rare(R.BREEDS[k])}<small>${more(k)}</small>`)}${buyBtn('ball', k)}</div>`; }).join('')}</div></div><p>養過的常見、少見羊都買得到，每天 1 顆。稀有和傳說的要自己找。</p>`; }
/* ───── 導航：一日券和路線都在這一頁 ───── */
const day = v => { const s = new Date(v + 288e5 - 1).toISOString(), at = new Date(v + 288e5).toISOString().slice(11, 16); return `${s.slice(5, 10).split('-').map(Number).join(' 月 ')} 日${at === '00:00' ? '晚上 12:00' : ' ' + at}`; }, lasts = ms => { const v = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(v / 60); return h ? `${h} 小時${v % 60 ? ` ${v % 60} 分` : ''}` : `${v} 分鐘`; };
let ends = 0;   // 畫面上寫的新到期時間：按下去照這個買，剛好跨過 12 點雲端會請人再看一次
function navSheet() {
  const p = st.p, t = now(), on = R.passOn(p, t), q = GUIDE.info(), go = R.navOn(p, t), P = R.PASS, poor = st.gold !== null && st.gold < P.price, left = R.passLeft(p, t), none = `這個禮拜的 ${P.week} 張買完了，下週一再買`, head = `<h2>導航${on ? `<span>用到 ${day(p.pass.until)}</span>` : st.online && st.gold !== null ? `<span class="purse">${coin(st.gold)}</span>` : ''}</h2><button class="x" aria-label="關閉"></button>`;
  ends = R.passEnd(p, t); const list = q.l.length ? `<div class="legs">${q.l.map((v, n) => `<div class="leg2"><u>${n + 1}</u><div><b>${safe(v.n)}</b><small>${!v.ok ? '現在走不到，會先跳過' : v.d ? GUIDE.far(v.d) : '計算中…'}</small></div><button data-nav="up" data-n="${n}" aria-label="${v.n}往前移" ${n ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="m6 14.500 6-6 6 6"/></svg></button><button data-nav="cut" data-n="${n}" aria-label="移除${v.n}"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>`).join('')}</div>` : on ? '<p class="none">還沒有路線。打開地圖點景點，按「加入路線」，會照加入的順序走。</p>' : '';
  const map = `<button class="more" data-nav="map">${q.l.length ? '再加景點' : '打開地圖選景點'}（${q.l.length}/${R.NAVS}）</button>`;
  if (!on) return `${head}<div class="pass"><img src="art/herd/i-nav.webp?v=1" alt=""><div><b>導航一日券</b><strong>${coin(P.price)}<small>／到今晚 12:00</small></strong></div></div><ul class="perks"><li>選好景點，人物沿著地上的指引線自己走</li><li>一次排 ${R.NAVS} 站，到了自動往下一站</li><li>關掉遊戲也會繼續走，照樣種花、撿毛球、拿明信片、搬貨</li><li>隨時可以暫停、停止，也能自己帶路</li></ul>${list}
  ${!st.online ? '<p class="need">登入後才能買。</p>' : `<button class="act" data-nav="buy" ${poor || left < 1 ? 'disabled' : ''}>${left < 1 ? '這個禮拜買完了' : poor ? `還差 ${num(P.price - st.gold)} 遊戲幣` : sure === 'pass' ? `確定，扣 ${num(P.price)} 遊戲幣` : p.pass ? '再買一天' : '買一天'}</button><p>${left < 1 ? none : `現在買可以用到 ${day(ends)}，還有 ${lasts(ends - t)}。這個禮拜還能買 ${left} 張（每週最多 ${P.week} 張，週一重新計算）。`}只扣這一次，到期就停，不會自動再扣。</p>`}`;
  return `${head}${list}${q.l.length ? `<p class="sum">全程 ${q.wait ? '計算中…' : GUIDE.far(q.d)}</p><div class="two">${go ? '<button data-nav="pause">暫停</button>' : '<button data-nav="go">開始導航</button>'}<button data-nav="stop" class="own">${sure === 'stop' ? '確定清掉' : '停止並清掉'}</button></div>` : ''}${map}${roamBox(p)}<div class="renew"><p>${left < 1 ? none : poor ? `再加一天還差 ${num(P.price - st.gold)} 遊戲幣` : `再加一天可以用到 ${day(ends)}，這個禮拜還能買 ${left} 張`}</p><button data-nav="buy" ${poor || left < 1 ? 'disabled' : ''}>${sure === 'pass' ? `確定，扣 ${num(P.price)}` : '再加一天'}</button></div><p>關掉遊戲後人物會繼續走，最多 ${R.DRIFT / R.HOUR} 小時，路上照樣種花、撿毛球、拿明信片、派羊搬貨。籃子滿了就不撿；隊伍滿了，先回來的會自動收貨再出發。想自己走就直接拖畫面，放開後會接回路線。</p>`;
}
/** 離線時要拿什麼：毛球和明信片選一種，貨物可以選好幾類 */
function roamBox(p) {
  const o = R.roamOf(p), chip = (k, v, n, on) => `<button data-roam="${k}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`, row = (n, img, l, tip) => `<div class="opt"><h3><img src="${pic(img)}" alt="">${n}</h3><div>${l.join('')}</div>${tip ? `<small>${tip}</small>` : ''}</div>`;
  return `<div class="opts"><h2>導航時幫我拿</h2>${row('毛球', 'basket', ['全部', '少見以上', '稀有以上', '只撿傳說'].map((n, i) => chip('ball', i, n, o.ball === i)), '導航走路時照這個撿，自己帶路就全部都撿')}${row('明信片', 'c-post', [['all', '都拿'], ['new', '只拿沒拿過的'], ['off', '不拿']].map(([v, n]) => chip('card', v, n, o.card === v)), `關掉遊戲後自動拿，每天最多 ${R.CARD_DAY} 張，拿過的會換成年糕`)}${row('搬貨', 'c-cart', [chip('load', 'all', '全部', !o.load), ...Object.keys(R.LOADS).map(k => chip('load', k, R.LOADS[k].n, !!o.load?.includes(k))), chip('load', 'off', '不搬', o.load?.length === 0)], o.load?.includes('top') ? `傳說級：${Object.values(R.CARGO).filter(R.LOADS.top.ok).map(g => g.n).join('、')}` : '關掉遊戲後自動搬。可以選好幾類，貨物有送其中一樣就會搬')}</div>`;
}
function roamSet(b) {
  const o = { ...R.roamOf(st.p) }, k = b.dataset.roam, v = b.dataset.v; if (k === 'ball') o.ball = Number(v); else if (k === 'card') o.card = v; else if (v === 'all') o.load = null; else if (v === 'off') o.load = []; else { const l = o.load || []; o.load = l.includes(v) ? l.filter(q => q !== v) : [...l, v]; if (!o.load.length) o.load = null; }
  const r = act({ k: 'roam', o }); if (r.error) return nay(r.error); play('tap'); const y = $('sheet').scrollTop; sheet('nav'); $('sheet').scrollTop = y;
}
async function navDo(b) {
  const k = b.dataset.nav, n = Number(b.dataset.n), l = [...(st.p.nav?.l || [])], y = $('sheet').scrollTop, again = () => { if (open === 'nav') { sheet('nav'); $('sheet').scrollTop = y; } }; if (paying) return; play('tap');
  if (k === 'map') { sheet(''); return hooks.map(); }
  if (k === 'up') { [l[n - 1], l[n]] = [l[n], l[n - 1]]; GUIDE.set(l); return again(); } if (k === 'cut') { l.splice(n, 1); GUIDE.set(l); guide(); return again(); }
  if (k === 'go') { if (steer(true)) sheet(''); return; } if (k === 'pause') { steer(false); return again(); }
  const ask = { buy: 'pass', stop: 'stop' }[k]; if (ask && sure !== ask) { sure = ask; return again(); } sure = ''; if (k === 'stop') { GUIDE.set([]); guide(); say('導航停止了'); return again(); }
  paying = true; b.disabled = true; b.dataset.busy = 1; b.textContent = '處理中…'; const had = R.passOn(st.p, now()), r = await pass(ends).catch(() => ({})); paying = false; delete b.dataset.busy; again(); if (!r.ok) return nay(r.error || '連不上雲端，等一下再試', 3200);
  if (had) return say(`加了一天，可以用到 ${day(st.p.pass.until)}`, 3000);
  guide(); party(`<div class="stage item"><i class="rays"></i><img class="s" src="art/herd/i-nav.webp?v=1" alt=""></div><h2><em>買到了</em>導航一日券</h2><p>可以用到 ${day(st.p.pass.until)}，${st.p.nav ? '路線排好了，按開始就走' : '打開地圖選景點吧'}</p>`, 4200, 'l2'); FX.present(.28);
}
/** 開始或暫停；沒有一日券就帶去買。真的開始走回 true */
export function steer(go, back) { const l = st.p.nav?.l || []; if (go && !R.passOn(st.p, now())) { route(back); return !!back; } const r = GUIDE.set(l, go); if (r.error) { nay(r.error); return false; } guide(); say(go ? `出發，先到${GUIDE.nameOf(l[0])}` : '導航暫停了'); return go; }
/** 打開導航那一頁；back 是返回地圖 */
export function route(back) { deep = false; purse(); sheet('nav'); origin = back || null; exits('nav'); $('sheet').scrollTop = 0; }
export function arrive(n, next) { SFX.cue('grab'); FX.pop('#guide', 'gold'); if (next) say(`${n}到了`, 3400, `等一下往${next}`); else say(`${n}到了，路線走完了`, 3800); guide(); }
/** 回來時說離線走了多遠、種了幾朵花、撿到哪些毛球；首頁還開著就等進到遊戲。走不到 100 公尺只跳一行提示 */
export function drifted(q) {
  telling = true; const from = performance.now(), go = () => {   // telling：收穫卡還沒出來，其他慶祝先等等
    if ($('home').classList.contains('on') || $('rules').classList.contains('on') || $('pull').classList.contains('on')) return setTimeout(go, 500); const w = st.went; if (!w && st.online && performance.now() - from < 8000) return setTimeout(go, 300);
    const place = q.end ? `${q.n.at(-1)}到了，路線走完了` : q.n.length ? `經過${q.n.slice(-2).join('、')}，繼續往下一站` : '繼續往下一站', l = w ? R.KINDS.filter(k => w.b[k]).sort((a, b) => R.BREEDS[b].tier - R.BREEDS[a].tier || w.b[b] - w.b[a]) : [], n = l.reduce((a, k) => a + w.b[k], 0), f = w ? w.n + w.w : 0, sum = o => Object.values(o || {}).reduce((a, v) => a + v, 0), cards = w?.c || [], sent = sum(w?.s), took = sum(w?.k), fresh = cards.filter(q => q[1]).length; telling = false; hud(true); hooks.flock?.();
    if (!w || q.d < 4000 || document.querySelector('#sheet.on,#big.on')) return say(`離開的時候走了 ${m(q.d)} 公尺`, 6000, w ? `種了 ${num(f)} 朵花${n ? `、撿到 ${n} 顆毛球` : ''}${cards.length ? `、拿到 ${cards.length} 張明信片` : ''}${sent ? `、派了 ${sent} 隊搬貨` : ''}` : place);
    party(`<h2><em>歡迎回來</em>走了 ${m(q.d)} 公尺</h2><p>${place}</p><div class="haul"><div><img src="art/herd/i-bloom.webp?v=1" alt=""><b>${num(f)}</b><small>朵花</small></div><div><img src="${pic('basket')}" alt=""><b>${n}</b><small>顆毛球</small></div>${cards.length ? `<div><img src="${pic('c-post')}" alt=""><b>${cards.length}</b><small>張明信片</small></div>` : ''}${sent ? `<div><img src="${pic('c-cart')}" alt=""><b>${sent}</b><small>趟搬貨</small></div>` : ''}</div>${l.length ? `<div class="wools">${l.slice(0, 8).map(k => `<span><img src="${pic('w-' + k)}" alt="${R.BREEDS[k].n}"><b>${w.b[k]}</b></span>`).join('')}${l.length > 8 ? `<i>還有 ${l.length - 8} 種</i>` : ''}</div>` : ''}${w.full ? `<p>籃子滿了，有 ${w.full} 顆沒撿到</p>` : ''}${fresh || took ? `<p>${[fresh && `${fresh} 張新的明信片`, took && `收了 ${took} 份貨${w.gold ? `，得到 ${num(w.gold)} 遊戲幣` : ''}`].filter(Boolean).join('；')}</p>` : ''}<p class="tap">點一下繼續</p>`, 20000, 'back'); FX.clear();
  }; go(); guide();
}
/** 左下角的導航列：往哪裡、還有多遠，暫停、繼續、停止 */
let bar = '', stopping = 0;
export function guide() {
  const p = st.p, l = p?.nav?.l || [], e = $('guide'), t = now(), ok = R.passOn(p, t), show = l.length > 0 && !!p.pass; e.classList.toggle('on', show); $('knav').textContent = ok && l.length ? p.nav.on ? '走路中' : '暫停' : ''; if (!show) { bar = ''; return; } if (stopping && performance.now() > stopping) stopping = 0;
  const go = ok && p.nav.on, [a] = GUIDE.left(), html = `<button data-g="open"><img src="art/herd/i-nav.webp?v=1" alt=""><span><b>${ok ? `往${safe(GUIDE.nameOf(l[0]))}` : '導航到期了'}</b><small>${!ok ? '再買就能續走' : go ? `${a ? m(a) + ' 公尺' : '計算中…'}${l.length > 1 ? `<i>・共 ${l.length} 站</i>` : ''}` : '已暫停'}</small></span></button>${ok ? `<button data-g="${go ? 'pause' : 'go'}" class="${go ? '' : 'yes'}">${go ? '暫停' : '繼續'}</button>` : '<button data-g="open" class="yes">再買</button>'}<button data-g="stop" class="end">${stopping ? '確定' : '停止'}</button>`; if (html !== bar) { bar = html; e.innerHTML = html; }
}
async function pay(b) {
  const k = b.dataset.buy, [g, c] = k.split('|'), y = $('sheet').scrollTop, again = () => { if (open === 'shop' || open === 'pick') { const v = open; sheet(v); $('sheet').scrollTop = y; } }; if (paying) return; play('tap'); if (sure !== k) { sure = k; return again(); }
  paying = true; sure = ''; b.disabled = true; b.dataset.busy = 1; b.textContent = '購買中…'; const r = await shop(g, c).catch(() => ({})); paying = false; delete b.dataset.busy; hud(true); if (!r.ok) { again(); return nay(r.error || '連不上雲端，等一下再試', 3200); }
  const q = R.GOODS[g]; if (open === 'pick') { goBack(); } else again(); 
  const goods = g === 'ball' ? ['w-' + c, `${R.BREEDS[c].n}的毛球`, '放進籃子了'] : g === 'bell' ? ['c-bell', '加速鈴響了', '30 分鐘內多走一點，小羊長得快'] : g === 'cake' ? ['c-slice', '年糕', `現在有 ${st.p.cake} 份，可以餵花盆`] : null;
  const u = goods ? pic(goods[0]) : !q.slot ? art(g) : q.slot === 'pot' ? potPic(0) : await portrait(R.flockOf(st.p)[0] || 'white', 'f', st.p.wear);
  party(`<div class="stage item${!goods && !q.slot ? ' flat' : ''}"><i class="rays"></i><img class="s" src="${u}" alt=""></div><h2><em>${goods ? '買到了' : '新道具'}</em>${goods ? goods[1] : q.n}</h2><p>${goods ? goods[2] : q.slot === 'pot' ? '花盆都換好了' : q.slot ? '整群羊都戴上了' : '可以寄給同事了'}</p>`, goods ? 2600 : 4200, 'l2'); FX.present(.28);
}
/* ───── 圖鑑：分到處都有、地方限定、節氣、生肖四頁，點一種看屬性、能力、哪裡撿得到 ───── */
let group = 'all'; const span = q => q.a === q.b ? R.dateOf(q.a) : `${R.dateOf(q.a)}～${R.dateOf(q.b)}`;
let breed = 'white'; const rare = q => `<i class="t${q.tier}">${R.TIERS[q.tier].n}</i>`, type = t => `<i class="el ${t}">${R.TYPES[t]}</i>`;
const penTabs = v => { const n = st.p.seen.filter(k => R.BREEDS[k]).length; return `<div class="tabs"><button data-to2="farm" class="${v === 'farm' ? 'on' : ''}">帶出門</button><button data-to2="dex" class="${v === 'dex' ? 'on' : ''}">圖鑑 ${n}/${R.KINDS.length}</button></div>`; };
/** 羊的卡片，圖鑑、帶出門、派羊共用：外框和上面的色帶是稀有度，圓圈是屬性，下面是星級 */
const band = k => `<i class="band">${type(R.BREEDS[k].type)}<s>${R.TIERS[R.BREEDS[k].tier].n}</s></i>`, ewe = (k, foot, off) => band(k) + card(k + 'f', R.BREEDS[k].n, foot, off);
const stars = n => `<i class="lv${n >= R.STARS.length ? ' max' : ''}">${n} 星</i>`;
const own = k => { const n = st.p.sheep[k] || 0; return n ? `<span class="has">${stars(R.starOf(n))}<em>×${n}</em></span>` : `<span class="has none">${st.p.seen.includes(k) ? '現在沒養' : '還沒養過'}</span>`; };
const HIGH = [3, 2, 1, 0], frame = (k, more = '') => `class="ewe f${R.BREEDS[k].tier}${more}"`;
/** 這顆毛球種了有什麼好處：g 0 圖鑑還缺、1 手上的種完就升星、2 其他；花盆裡正在長的先算進去 */
function why(k) {
  const p = st.p, { grow, star, left, soon } = nextStar(k), pot = grow ? `<i class="inpot">${soon ? `花盆長好就 ${soon} 星` : `花盆裡有 ${grow} 顆`}</i>` : '';
  if (!p.seen.includes(k) && !grow) return { g: 0, left: 0, tag: '<i class="why new">圖鑑還缺</i>' }; if (!left) return { g: 2, left: 999, tag: `<i class="why">已經滿星</i>${pot}` };
  return left <= (p.bag[k] || 0) ? { g: 1, left, tag: `<i class="why up">種 ${left} 顆升 ${star} 星</i>${pot}` } : { g: 2, left, tag: `<i class="why">差 ${left} 隻升 ${star} 星</i>${pot}` };
}
function plantSheet() {
  const p = st.p, first = p.pulled + p.pots.filter(Boolean).length < 2, l = R.KINDS.filter(k => p.bag[k] > 0).map(k => [k, why(k)]).sort((a, b) => R.BREEDS[b[0]].tier - R.BREEDS[a[0]].tier || a[1].left - b[1].left), best = l.find(q => q[1].g === 0) || l.find(q => q[1].g === 1);
  const one = ([k, w]) => { const q = R.BREEDS[k]; return `<button data-b="${k}" ${frame(k)} aria-label="種${q.n}">${best?.[0] === k ? '<i class="pickme">推薦</i>' : ''}${band(k)}<span class="turn"><img src="${pic('w-' + k)}" alt=""><img src="${pic(k + 'f')}" alt=""></span><b>${q.n}</b>${w.g ? w.tag : ''}<small><span>${p.bag[k]} 顆・</span><span>${m(first ? R.FIRST : q.need)} 公尺</span></small></button>`; };
  return `<h2>種哪一顆？</h2><button class="x" aria-label="關閉"></button>${['圖鑑還缺的', '種了就升星', '其他毛球'].map((t, g) => { const q = l.filter(v => v[1].g === g); return q.length ? `<h3 class="tier sow">${t}</h3><div class="grid big seeds">${q.map(one).join('')}</div>` : ''; }).join('')}<p>${l.length ? '點一顆就種下去，走路會長得比較快。' : '籃子空了，跟著箭頭去撿毛球。'}</p>`;
}
/** 帶出門的列表：三個篩選加一個排序。排序的那個數字在每一列會變紅，一眼看得到在比什麼 */
const sift = { tier: '', type: '', star: '', by: 'tier' }, SORT = { tier: '稀有度', star: '星級', n: '數量', sum: '能力總和', 0: '體力', 1: '攻擊', 2: '防禦', 3: '速度', power: '力氣' };
const pick1 = (id, name, l) => `<label class="${id !== 'by' && sift[id] !== '' ? 'on' : ''}"><small>${name}</small><select data-sift="${id}" aria-label="${name}">${l.map(([v, t]) => `<option value="${v}"${String(sift[id]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
function farmSheet() {
  const p = st.p, f = R.flockOf(p), away = R.awayOf(p), n = {}; f.forEach(k => { n[k] = (n[k] || 0) + 1; });
  const all = R.KINDS.filter(k => p.sheep[k] > 0).map(k => { const q = R.BREEDS[k], v = R.statsOf(k, p.sheep[k]); return { k, q, v, n: p.sheep[k], tier: q.tier, type: q.type, star: R.starOf(p.sheep[k]), power: q.power, sum: v.reduce((a, b) => a + b, 0), 0: v[0], 1: v[1], 2: v[2], 3: v[3] }; });
  const by = sift.by, rank = (a, b) => b[by] - a[by] || b.tier - a.tier || b.star - a.star || b.n - a.n, l = all.filter(w => (sift.tier === '' || w.tier === +sift.tier) && (!sift.type || w.type === sift.type) && (!sift.star || w.star >= +sift.star)).sort(rank);
  const hot = (id, t) => `<span class="${by === String(id) ? 'hot' : ''}">${t}</span>`;
  const row = w => { const k = w.k, c = w.n - (away[k] || 0); return `<div class="row f${w.tier}${n[k] ? ' out' : ''}"><button class="look" data-dex="${k}" aria-label="看${w.q.n}的能力"><i class="pic"><img src="${pic(k + 'f')}" alt="" loading="lazy">${type(w.type)}</i><span class="who"><b>${w.q.n}</b><em class="${by === 'star' ? 'hot' : ''}">★${w.star}</em><em class="${by === 'n' ? 'hot' : ''}">×${w.n}</em></span><span class="nums4">${w.v.map((v, i) => hot(i, R.STATS[i][0] + v)).join('')}${by === 'sum' ? hot('sum', '共' + w.sum) : hot('power', '力' + w.power)}</span></button>${away[k] && !c ? '<em class="gone">搬貨中</em>' : `<span class="step"><button data-o="${k}" data-d="-1" aria-label="少帶一隻${w.q.n}" ${n[k] ? '' : 'disabled'}>−</button><em>${n[k] || 0}</em><button data-o="${k}" data-d="1" aria-label="多帶一隻${w.q.n}" ${(n[k] || 0) < c && f.length < R.OUT ? '' : 'disabled'}>＋</button></span>`}</div>`; };
  const mine = all.filter(w => n[w.k]).sort((a, b) => b.tier - a.tier || b.n - a.n), top = Math.max(1, ...all.map(w => w.star));
  return `${penTabs('farm')}<button class="x" aria-label="關閉"></button><div class="pinned"><p class="top"><b>帶出門 ${f.length}/${R.OUT}</b>${p.out ? '<button class="auto" data-auto="1">自動搭配</button>' : '<span>自動搭配中</span>'}</p><div class="line">${mine.map(w => `<span class="f${w.tier}"><img src="${pic(w.k + 'f')}" alt="${w.q.n}"><b>${n[w.k]}</b></span>`).join('')}</div>
  <div class="sifts">${pick1('tier', '稀有度', [['', '全部'], ...HIGH.map(i => [i, R.TIERS[i].n])])}${pick1('type', '屬性', [['', '全部'], ...Object.entries(R.TYPES)])}${pick1('star', '星級', [['', '全部'], ...Array.from({ length: top - 1 }, (_, i) => [i + 2, i + 2 === R.STARS.length ? '滿星' : `${i + 2} 星以上`])])}${pick1('by', '排序', Object.entries(SORT).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])))}</div></div>
  <div class="rows">${l.length ? l.map(row).join('') : '<p>沒有符合的羊，換個條件看看。</p>'}</div>`;
}
const ORDER = ['tier', 'star', 'n', 'sum', '0', '1', '2', '3', 'power'];
function dexSheet() {
  const p = st.p, met = k => p.seen.includes(k);
  return `${penTabs('dex')}<button class="x" aria-label="關閉"></button><div class="tabs four">${R.GROUPS.map(([g, n, l]) => `<button data-group="${g}" class="${g === group ? 'on' : ''}">${n}<small>${l.filter(met).length}/${l.length}</small></button>`).join('')}</div>${dexList(met)}<p>外框顏色是稀有度，左上角是屬性。點一種羊看能力和哪裡撿得到。</p>`;
}
/** 有期限的照時間排：現在有的在最前面，再來是下一個 */
function dexList(met) {
  const t = now(), l = R.GROUPS.find(g => g[0] === group)[2], one = (k, more = '') => `<button data-dex="${k}" ${frame(k, met(k) ? '' : ' unmet')}>${ewe(k, own(k) + more, !met(k))}</button>`;
  if (group === 'all' || group === 'local') return HIGH.map(i => { const T = R.TIERS[i], q = l.filter(k => R.BREEDS[k].tier === i); return `<h3 class="tier"><i class="t${i}">${T.n}</i>${q.filter(met).length}/${q.length}</h3><div class="grid">${q.map(k => one(k, group === 'all' ? '' : `<small>${R.spotOf(k)}${R.BREEDS[k].late ? '<br>晚上才有' : ''}</small>`)).join('')}</div>`; }).join('');
  const s = l.map(k => [k, R.season(k, t)]).sort((a, b) => b[1].on - a[1].on || a[1].a - b[1].a); return `<div class="grid timed">${s.map(([k, q]) => one(k, `<small class="${q.on ? 'on' : ''}">${q.on ? `現在有，到 ${R.dateOf(q.b)}` : span(q)}</small>`)).join('')}</div>`;
}
function breedSheet() {
  const k = breed, q = R.BREEDS[k], n = st.p.sheep[k] || 0, met = st.p.seen.includes(k), star = R.starOf(n), v = R.statsOf(k, Math.max(1, n)), next = R.STARS[star];
  return `<button class="x" aria-label="關閉"></button><div class="one"><div class="ewe f${q.tier}${met ? '' : ' unmet'}">${band(k)}<img src="${pic(k + 'f')}" alt="" class="${met ? '' : 'off'}"></div><div><h2>${q.n}</h2><p>${R.TYPES[q.type]}屬性・${q.form}型・${R.GROUPS.find(g => g[2].includes(k))[1]}</p><p>${n ? `${stars(star)}${star > 1 ? `<b>能力 +${Math.round(R.plus(star) * 1000) / 10}%</b>` : ''}` : ''}</p><p class="star" aria-label="${star} 星">${R.STARS.map((_, i) => `<i class="${i < star ? 'on' : ''}"></i>`).join('')}</p><p>${n ? `養了 ${n} 隻，${next ? more(k, '再') : '已經滿星'}` : met ? '現在沒有養' : '還沒養過，養到 1 隻就有 1 顆星'}</p></div></div>
  <div class="stats">${R.STATS.map((t, i) => `<p><span>${t}</span><i><u style="width:${Math.min(100, v[i] / 78 * 100)}%"></u></i><b>${v[i]}</b></p>`).join('')}</div>
  <div class="facts"><p><b>哪裡撿</b>${R.FOUND[k]}</p>${R.isTimed(k) ? (q => `<p><b>什麼時候</b>${q.on ? `現在就有，到 ${R.dateOf(q.b)}` : span(q)}</p>`)(R.season(k, now())) : ''}<p><b>長大</b>走 ${m(q.need)} 公尺</p><p><b>種的花</b>${q.bloom[0] < 0 ? '跟著地區變' : q.bloom.map(i => R.FLOWERS[i]).join('、')}</p><p><b>搬貨力氣</b>${q.power}</p><p><b>剋</b>${type(R.BEATS[q.type])}</p><p><b>怕</b>${type(R.WEAK[q.type])}</p></div>`;
}
export const redraw = () => { hud(true); if (open && document.activeElement?.tagName !== 'SELECT') sheet(open); };   // 選單開著時不重畫，不然會自己關掉
function pull(i) {
  const lv = R.sackLv(st.p), old = { ...st.p.sheep }, r = act({ k: 'pull', i }); if (r.error) return nay(r.error); const up = R.sackLv(st.p) > lv, q = R.BREEDS[r.b], e = $('pull'), T = q.tier, wait = [.6, .6, .9, 1.35][T], n = st.p.sheep[r.b], star = R.starOf(n), rise = star > R.starOf(old[r.b] || 0) && star > 1; SFX.cue('pot', wait - .04, { scene: true }); setTimeout(() => { if (!e.className) return; play('baa'); if (T > 2) try { navigator.vibrate?.([60, 50, 180]); } catch (x) {} }, wait * 1000 + [280, 280, 700, 1500][T]); if (r.fresh && T < 2) SFX.cue('greet', wait + .5, { scene: true }); if (rise) setTimeout(() => { if (e.querySelector('.rise')) { FX.star('#pull .rise i:last-child'); } }, wait * 1000 + 900);
  e.innerHTML = `<div class="stage"><i class="rays"></i>${T > 1 ? `<b class="stamp">${R.TIERS[T].n}</b>` : ''}<img class="p" src="${potPic(3)}" alt=""><img class="e" src="${potPic(0)}" alt=""><img class="s" src="${pic(r.b + 'f')}" alt=""></div><h2>${r.fresh ? '<em>第一次遇到</em>' : ''}${q.n}</h2><p class="kind">${rare(q)}${type(q.type)}</p>${rise ? `<p class="rise"><span>${'<i></i>'.repeat(star)}</span>升到 ${star} 星，能力 +${Math.round(R.plus(star) * 1000) / 10}%</p>` : ''}<p>${q.tip}${r.pot ? '・多了一個花盆' : ''}</p>${up ? `<p class="lvup">採集能力升到 Lv.${lv + 1}！<br>${sackGain(lv + 1)}</p>` : ''}<p class="next">${toNext(r.b).join('<br>')}</p>`; e.className = 'on l' + T; FX.reveal(T, q.type, wait); const end = () => { FX.clear(); clearTimeout(t); e.className = ''; e.onclick = null; hooks.flock?.(); }, t = setTimeout(end, (up || rise ? 5000 : 3000) + [0, 0, 900, 2600][T]); setTimeout(() => { if (e.className) e.onclick = end; }, 400 + wait * 1000); hud(true);
}
/** 收禮物的畫面：好幾份一起收時，同樣的東西加在一起。l 是規則回來的結果（收貨、任務都用這個） */
function gain(l, title, art) {
  const e = $('pull'), sum = k => l.reduce((a, r) => a + (r[k] || 0), 0), got = [], coins = sum('coins'), gold = sum('gold'), cake = sum('cake'), grow = sum('grow'), bell = sum('bell'), balls = {}; for (const r of l) for (const b of [r.b, ...(r.balls || [])]) if (b) balls[b] = (balls[b] || 0) + 1;
  if (coins) got.push([st.online ? gold ? `${num(gold)} 遊戲幣${gold < coins ? '，今天領滿了' : ''}` : '今天的遊戲幣領滿了' : '登入後才領得到遊戲幣', 'c-coin']); if (cake) got.push([`年糕 ${cake} 份，可以餵花盆`, 'c-slice']); if (bell) got.push([`加速鈴響了，${30 * bell} 分鐘內小羊長得快`, 'c-bell']); if (grow) got.push([`每盆小羊少走 ${m(grow)} 公尺`, 'pot1']);
  for (const r of l) { if (r.card) got.push([`明信片「${R.CARDS[r.card][1]}」`, 'c-post']); if (r.lamb) got.push([`${R.BREEDS[r.lamb].n}加入羊群${r.fresh ? '，圖鑑新的一種！' : ''}`, r.lamb + 'f']); } for (const b in balls) got.push([`${R.BREEDS[b].n}的毛球${balls[b] > 1 ? ` ${balls[b]} 顆` : ''}${st.p.seen.includes(b) ? '' : '，還沒養過'}`, 'w-' + b]);
  sheet(''); e.innerHTML = `<div class="stage"><i class="rays"></i><img class="s" src="${pic(art)}" alt=""></div><h2>${title}</h2><div class="got${got.length > 5 ? ' many' : ''}">${got.map((q, i) => `<p style="--i:${i}"><img src="${pic(q[1])}" alt="">${q[0]}</p>`).join('')}</div>`; e.className = 'on gift'; { const best = Object.keys(balls).sort((a, b) => R.BREEDS[b].tier - R.BREEDS[a].tier)[0], top = best ? R.BREEDS[best].tier : 0; if (top > 1) { e.classList.add('l' + top); FX.reveal(top, R.BREEDS[best].type, .7); } else FX.present(.6); } const end = () => { FX.clear(); clearTimeout(t); e.className = ''; e.onclick = null; hooks.flock?.(); }, t = setTimeout(end, 4200 + Math.max(0, got.length - 4) * 600); setTimeout(() => { if (e.className) e.onclick = end; }, 900); hud(true);
}
/** 收貨：id 是哪一隊，'all' 是回來的全部一起收 */
function gift(id) {
  const l = []; let bad = ''; for (const q of R.tripsOf(st.p).filter(q => id === 'all' ? R.back(q, now()) : q.id === id)) { const r = act({ k: 'claim', id: q.id }); if (r.error) bad = r.error; else l.push(r); } if (!l.length) return nay(bad || '羊還在路上');
  gain(l, l.length > 1 ? `收到 ${l.length} 份貨` : `收到${R.CARGO[l[0].c].n}`, 'c-' + l[0].c);
}
/* ───── 每日任務 ───── */
const TASKART = { walk: 'whites', bloom: 'f0', water: 'f6', pick: 'w-white', pull: 'pot3', send: 'c-cart', card: 'p-farm-d', all: 'c-gift' }, giftOf = i => i < 3 ? `${R.TASK_GIFT.gold} 遊戲幣、年糕 ${R.TASK_GIFT.cake} 份` : `${R.TASK_ALL.gold} 遊戲幣、${((st.p.days || 0) + 1) % R.TASK_ALL.week ? '少見' : '稀有'}毛球 1 顆`;
let did = null;
/** 右上角的數字；剛做完一項就說一聲 */
function tasked() {
  const l = R.tasksOf(st.p, now()), e = $('task'), can = l.filter(q => q.done && !q.got).length, all = l[3].got, key = `${st.p.day.d}|${l.map(q => q.v + (q.got ? 'g' : '')).join()}`; if (e.dataset.k === key) return; e.dataset.k = key; e.classList.toggle('done', !!can); $('todo').hidden = !!all; $('todo').classList.toggle('done', !!can); $('ntodo').textContent = can ? '領獎' : `${l[3].v}/3`; $('ntask').textContent = can ? '領獎' : all ? '完成' : `${l[3].v}/3`;
  const id = st.p.day.d + ':', now3 = l.slice(0, 3).filter(q => q.done).map(q => id + q.i); if (did && did.d === id) for (const q of l.slice(0, 3)) if (q.done && !q.got && !did.l.includes(id + q.i) && !open) { SFX.cue('star', 0, { vol: .75 }); FX.pop('#todo', 'gold'); say(l[3].done ? '今天的任務都完成了，點左邊的卷軸領獎' : `任務完成：${q.n}`, 3200); } did = { d: id, l: now3 }; if (open === 'task') { const y = $('sheet').scrollTop; sheet('task'); $('sheet').scrollTop = y; }
}
function taskSheet() {
  const l = R.tasksOf(st.p, now()), can = l.filter(q => q.done && !q.got).length, days = st.p.days || 0, W = R.TASK_ALL.week, row = q => `<div class="trip job${q.got ? ' ok' : ''}${q.i > 2 ? ' top' : ''}"><img src="${pic(TASKART[q.k])}" alt=""><div><b>${q.n}</b><small>送 ${giftOf(q.i)}</small><i><u style="width:${q.v / q.to * 100}%"></u></i></div>${q.got ? '<em>領過了</em>' : q.done ? `<button data-task="${q.i}">領取</button>` : `<em>${num(q.v)}/${num(q.to)}</em>`}</div>`;
  return `<h2>每日任務<span>半夜 12 點換新</span></h2><button class="x" aria-label="關閉"></button>${l.map(row).join('')}${can > 1 ? `<button class="act sweep" data-task="all">全部領取</button>` : ''}<p>三項都完成並領完，算完成一天。${days ? `已經完成 ${days} 天，` : ''}每 ${W} 天的禮物換成稀有毛球，不用連續${days % W ? `，再 ${W - days % W} 天` : ''}。</p>`;
}
function reward(i) { const l = [], todo = R.tasksOf(st.p, now()).filter(q => q.done && !q.got && (i === 'all' || q.i === Number(i))); for (const q of todo) { const r = act({ k: 'task', i: q.i }); if (r.error) return nay(r.error); l.push(r); } if (l.length) gain(l, l.some(r => r.i > 2) ? '今天的任務全部完成！' : '任務獎勵', 'c-gift'); }
/** 圖抓失敗就再試兩次，不要留下破圖 */
document.addEventListener('error', e => { const i = e.target; if (i?.tagName !== 'IMG' || !i.getAttribute('src')?.includes('art/')) return; if (i.dataset.w) return; const n = Number(i.dataset.r || 0); if (n > 1) { i.style.visibility = 'hidden'; return; } i.dataset.r = n + 1; i.dataset.w = 1; const u = i.src.replace(/&r=\d/, ''); setTimeout(() => { delete i.dataset.w; i.src = u + '&r=' + (n + 1); }, 500 + n * 1500); }, true);
/** 不能按的時候快速搖頭。灰掉的按鈕收不到 click，所以看手指放開的位置；滑動捲頁不算，正在處理中的也不搖 */
let tapped = null, press = null, nodded = 0;
function shake(b) {
  if (!b || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  requestAnimationFrame(() => {
    if (!b.isConnected) { const d = [...b.attributes].filter(a => a.name.startsWith('data-') && a.name !== 'data-busy').map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''); b = b.id ? $(b.id) : d && document.querySelector(b.tagName + d); if (!b) return; }   // 畫面重畫過：找同一顆
    b.getAnimations().filter(a => a.id === 'nope').forEach(a => a.cancel());
    b.animate([0, -7, 7, -6, 5, -3, 0].map(x => ({ transform: `translateX(${x}px) rotate(${x * .45}deg)` })), { id: 'nope', duration: 340, easing: 'ease-in-out', composite: 'add' });
  });
}
/** 不行的提示：說明原因，剛剛按的那顆搖頭 */
function nay(t, ms) { shake(tapped); say(t, ms); }
const deny = (x, y) => { if (!press || Math.hypot(x - press[0], y - press[1]) > 12 || performance.now() - nodded < 120) return; const b = document.elementFromPoint(x, y)?.closest('button:disabled,.pot.lock'); if (!b || b.dataset.busy) return; nodded = performance.now(); shake(b); };
document.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; }, true); document.addEventListener('pointerup', e => deny(e.clientX, e.clientY), true);
document.addEventListener('touchstart', e => { const t = e.touches[0]; press = [t.clientX, t.clientY]; }, { capture: true, passive: true }); document.addEventListener('touchend', e => { const t = e.changedTouches[0]; deny(t.clientX, t.clientY); }, { capture: true, passive: true });
document.addEventListener('click', e => { tapped = e.target.closest?.('button') || null; }, true);
export function start(h) {
  hooks = h; hud(true);
  FORT.setup({ near: h.fortNear, say, nay, again: top => { if (open !== 'fort') return; sheet('fort'); if (top) $('sheet').scrollTop = 0; }, done: () => { hooks.flock?.(); hud(true); if (open === 'fort') { sheet('fort'); $('sheet').scrollTop = 0; } } });
  $('fort').onclick = () => { if (!fortSpot) return; play('tap'); openFort(fortSpot.i); };
  $('dock').onclick = e => { const b = e.target.closest('button.pot'); if (!b) return; const i = Number(b.dataset.i), q = st.p.pots[i]; play('tap'); if (!q) { slot = i; sheet('plant'); } else if (R.ripe(q, now())) pull(i); else if (st.p.cake > 0) { slot = i; sheet('pot'); } else nay(`${R.BREEDS[q.b].n}還要走 ${m(q.need - R.grown(q, now()))} 公尺`); };
  $('todo').onclick = $('task').onclick = () => { play('tap'); sheet(open === 'task' ? '' : 'task'); $('sheet').scrollTop = 0; };
  $('shop').onclick = () => { play('tap'); if (open === 'shop' || open === 'pick') return sheet(''); purse(); sheet('shop'); $('sheet').scrollTop = 0; };
  $('bag').onclick = () => { play('tap'); sheet(open === 'bag' ? '' : 'bag'); }; $('farm').onclick = () => { play('tap'); sheet(['farm', 'dex', 'breed'].includes(open) ? '' : 'farm'); };
  $('team').onclick = () => { play('tap'); sheet(open === 'team' ? '' : 'team'); }; $('ride').onclick = () => { if (!halt) return; play('tap'); if (!halt.lines.includes(line)) line = halt.lines[0]; for (const f of ['view', 'train']) new Image().src = pic(f); sheet('metro'); $('sheet').scrollTop = 0; $('sheet').querySelector('.me')?.scrollIntoView({ block: 'center' }); }; $('send').onclick = () => { if (!here) return; play('tap'); if (R.tripsOf(st.p).length >= R.teamsOf(st.p)) return nay(`最多同時派 ${R.teamsOf(st.p)} 隊，等羊回來再派`); pickTeam(here); swap = false; sheet('send'); $('sheet').scrollTop = 0; };
  $('navi').onclick = () => { play('tap'); if (open === 'nav') return sheet(''); route(); };
  $('guide').onclick = e => { const b = e.target.closest('button'), k = b?.dataset.g; if (!k) return; play('tap'); if (k === 'open') return route(); if (k === 'stop') { if (!stopping) stopping = performance.now() + 3500; else { stopping = 0; GUIDE.set([]); say('導航停止了'); } return guide(); } steer(k === 'go'); };
  $('hail').onclick = () => hail(pal); $('walk').hidden = !FOOT.can(); $('walk').onclick = () => { play('tap'); if (FOOT.real.on) { plain = false; sheet(''); return footed(true); } sheet(open === 'foot' ? '' : 'foot'); }; $('stroll').onclick = e => { const b = e.target.closest('button'); if (b) footDo(b); }; $('dim').onclick = () => night(false); $('sky').onclick = skySay; $('snd').onclick = () => dispatchEvent(new Event('herdsound')); $('tohome').onclick = () => { play('tap'); home(); }; $('take').onclick = take; $('bloom').onclick = reap; $('crop').onclick = gather3; $('cards').onclick = () => { play('tap'); sheet(open === 'cards' ? '' : 'cards'); $('sheet').scrollTop = 0; }; $('count').onclick = () => { play('tap'); sheet(open === 'isle' ? '' : 'isle'); };
  // 設定面板：不常用的都在這裡，點了就打開那一項；花盆平常收成一顆
  const menu = v => $('menu').classList.toggle('on', v); $('gear').onclick = () => { play('tap'); sheet(''); menu(true); }; $('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (e.target.id === 'menu' || b && b.id !== 'snd') { if (!b || b.className === 'x') play('tap'); menu(false); } });
  $('pots').onclick = () => { play('tap'); potted(true); }; $('potoff').onclick = () => { play('tap'); potted(false); };
  $('help').onclick = () => { play('tap'); sheet(''); rules('繼續走春'); };
  $('sheet').addEventListener('pointerdown', () => { held = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { setTimeout(() => { held = false; }, 60); });   // 按著的時候不更新
  $('sheet').addEventListener('click', () => { deep = true; }, true);
  $('sheet').addEventListener('change', e => { const q = e.target.dataset.sift; if (!q) return; sift[q] = e.target.value; e.target.blur(); play('tap'); sheet('farm'); $('sheet').scrollTop = 0; });
  $('sheet').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'x') return sheet(''); if (b.dataset.exit) return goBack();
    if (b.dataset.fort) return FORT.click(b);
    if (b.dataset.swap) { swap = !swap; play('tap'); sheet('send'); $('sheet').scrollTop = 0; return; }
    if (b.dataset.buy) return pay(b); if (b.dataset.nav) return navDo(b); if (b.dataset.roam) return roamSet(b); if (b.dataset.wear) { const g = b.dataset.wear, s = R.GOODS[g].slot, y = $('sheet').scrollTop, r = act({ k: 'wear', s, g: st.p.wear?.[s] === g ? '' : g }); play('tap'); if (r.error) nay(r.error); hud(true); sheet('shop'); $('sheet').scrollTop = y; if (!r.error && st.p.wear?.[s] === g) { SFX.cue('grab'); FX.pop($('sheet').querySelector(`[data-wear="${g}"]`)?.parentNode.querySelector('img'), 'spark'); } return; }
    if (b.dataset.foot) return footDo(b);
    if (b.dataset.mix) { const y = $('sheet').scrollTop, r = act({ k: 'mix', b: b.dataset.mix }); if (r.error) return nay(r.error); toss = ''; hud(true); sheet('bag'); $('sheet').scrollTop = y; const o = R.BREEDS[r.b]; party(`<div class="stage fuse"><i class="rays"></i>${[0, 1, 2].map(i => `<img class="m m${i}" src="${pic('w-' + r.from)}" alt="">`).join('')}<img class="s" src="${pic('w-' + r.b)}" alt=""></div><h2>${st.p.seen.includes(r.b) ? '' : '<em>還沒養過</em>'}${o.n}的毛球</h2><p class="kind">${rare(o)}${type(o.type)}</p><p>${R.MIX} 顆${R.BREEDS[r.from].n}換來的</p>`, 4200, 'l' + o.tier); FX.fuse(o.type); return; }
    if (b.dataset.toss) { const k = b.dataset.toss, y = $('sheet').scrollTop; play('tap'); if (toss !== k) toss = k; else { const r = act({ k: 'drop', b: k }); if (r.error) nay(r.error); else say(`丟掉 1 顆${R.BREEDS[k].n}的毛球`); if (!(st.p.bag[k] > 0)) toss = ''; hud(true); } sheet('bag'); $('sheet').scrollTop = y; return; }
    if (b.dataset.group) { group = b.dataset.group; play('tap'); sheet('dex'); e.currentTarget.scrollTop = 0; return; } if (b.dataset.dex) { breed = b.dataset.dex; play('tap'); sheet('breed'); e.currentTarget.scrollTop = 0; return; } if (b.dataset.chat) { play('tap'); const n = b.dataset.chat; sheet(''); return hooks.chat(n); } if (b.dataset.who) { play('tap'); return who(b.dataset.who); } if (b.dataset.hail) { b.disabled = true; b.dataset.busy = 1; return hail(whom); } if (b.dataset.to2) { play('tap'); const n = whom; sheet(b.dataset.to2); e.currentTarget.scrollTop = 0; if (n !== ME && b.dataset.to2 === 'cards') say(R.cardCount(st.p) ? `選一張明信片，再選${n}` : '走到景點先收集一張明信片'); return; }
    if (b.dataset.card) { view = b.dataset.card; play('tap'); sheet('card'); e.currentTarget.scrollTop = 0; return; } if (b.dataset.w) { wish = Number(b.dataset.w); play('tap'); for (const q of $('sheet').querySelectorAll('[data-w]')) q.className = q === b ? 'on' : ''; return; } if (b.dataset.to) return mail(Number(b.dataset.to));
    if (b.dataset.let) { const q = [...st.p.letters].reverse()[Number(b.dataset.let)]; play('tap'); sheet(''); return show(`${safe(q.n)}寄來的明信片`, q, '', 20000); }
    if (b.dataset.b) { const r = act({ k: 'plant', i: slot, b: b.dataset.b }); if (r.error) nay(r.error); else { say(`種下${R.BREEDS[r.b].n}了，走路讓牠長大`); FX.pop(`#dock .pot[data-i="${slot}"]`, 'leaf'); } sheet(''); hud(true); return; }
    if (b.dataset.line) { line = Number(b.dataset.line); play('tap'); sheet('metro'); $('sheet').scrollTop = 0; return; } if (b.dataset.ride) return board(Number(b.dataset.ride));
    if (b.dataset.t) { team[b.dataset.t] = Math.max(0, (team[b.dataset.t] || 0) + Number(b.dataset.d)); play('tap'); const y = $('sheet').scrollTop; sheet('send'); $('sheet').scrollTop = y; return; }
    if (b.dataset.go) { const g = here, lv = R.haulLv(st.p), r = hooks.send(g, team); if (r.error) return nay(r.error); say(`${R.countOf(team)} 隻羊去搬${R.CARGO[g.c].n}了`); sheet(''); near(null); hud(true); if (R.haulLv(st.p) > lv) setTimeout(() => { party(`<div class="stage"><i class="rays"></i><img class="s" src="${pic('c-' + (newLoad(lv + 1).at(-1) || 'ship'))}" alt=""></div><h2><em>搬貨能力</em>升到 Lv.${lv + 1}</h2><p>${haulGain(lv + 1)}</p>`); FX.rise(); }, 1500); return; }
    if (b.dataset.c) return gift(b.dataset.c); if (b.dataset.task) return reward(b.dataset.task);
    if (b.dataset.feed) { const r = act({ k: 'feed', i: slot }); if (r.error) nay(r.error); else { SFX.cue('feed'); say(`吃了年糕，少走 ${m(R.FEED)} 公尺`); FX.pop(`#dock .pot[data-i="${slot}"]`, 'gold'); } sheet(''); hud(true); return; }
    if (b.dataset.o || b.dataset.auto) { let o = null; if (b.dataset.o) { o = {}; R.flockOf(st.p).forEach(k => { o[k] = (o[k] || 0) + 1; }); o[b.dataset.o] = (o[b.dataset.o] || 0) + Number(b.dataset.d); } const r = act({ k: 'out', o }); if (r.error) return nay(r.error); play('tap'); hooks.flock?.(); sheet('farm'); } };
  $('sheet').addEventListener('click', () => { deep = false; });   // 要排在 onclick 後面
}
const ring = l => l.map(k => `<img src="${pic(k)}" alt="">`).join('');
/** 開頭與「？」的遊戲規則；數字直接讀規則檔，改數值不用改這裡 */
export function rules(ready, then) {
  const e = $('rules'), B = R.BREEDS, needs = R.KINDS.map(k => B[k].need), rows = [
    [ring(['whitef', 'plumf', 'orangef']), '帶羊散步', '人物走在路上，公園的草地也能走進去。手指按住畫面往想去的方向拖，會順著路走，羊群跟在後面；點一下是走到那裡。電腦可以按 WASD 或方向鍵，放開就停。'],
    ...(FOOT.can() ? [[ring(['whites']), '散步模式', `點設定裡的散步模式，拿著手機在路上走，人物會往同一個方向跟著走。真的走 1 公尺，遊戲裡走 ${FOOT.GAIN} 公尺。每天走到 ${R.GOALS.map(g => len(g.m)).join('、')}都有獎勵。遊戲要開著才會算，搭車不算。`]] : []),
    [ring(['f7', 'f5', 'f4']), '走過開花', '走過的路，兩旁草地會開花；走進公園，走到哪就開到哪，適合種一大片花田。每種羊開的花不同，花會留著，全公司都看得到。'],
    [ring(['f2', 'f6', 'f3']), '澆花', `走過已經開好的花會幫忙澆花，那一小塊地有幾朵就加幾朵到你的花數，一塊最多 ${R.WATER} 朵。同一塊地每天算一次，隔天可以再澆，所以花開滿的地方也不會白走。`],
    [ring(['f8', 'f1', 'f11']), '花開 7 天', `花種下後開 ${R.BLOOM_LIFE / 24} 天，時間到就謝了，空出來的地可以再種。有人走過澆水，那一小塊地就重新算 ${R.BLOOM_LIFE / 24} 天。剩不到 ${R.WILT / 24} 天的花會變枯黃，走過去就能救回來。謝掉的花不會扣你的花數，也不會扣全公司的總數。`],
    [ring(['d-sign', 'd-lamb']), '公園花田', `每座公園都是一塊花田。在公園裡種花、走過花叢都算花力，大家一起算，進度到 ${R.FIELD.steps.map(q => q.at * 100 + '%').join('、')} 各有一份禮物，出過 ${R.FIELD.help} 點花力的人走進公園就能收。種滿會盛開 ${R.FIELD.ms / 864e5} 天，送${R.FIELD.steps[2].get}，謝了再種下一輪。每天最多收 ${R.FIELD.day} 份。`],
    [ring(['b-plum', 'b-snow', 'b-orange']), '景點大花', `每個景點旁邊都有一株大花。大家帶羊在景點旁邊走，兩旁每開一格花就加 1 點花力，開滿的地方再走也算，一般景點 ${num(R.GRAND.need)} 點、小巨蛋這類大景點 ${num(R.GRAND.big)} 點就會開。大花開一天，走到的人都能收一顆毛球，出過 ${R.GRAND.help} 點花力的人多拿年糕 ${R.GRAND.cake} 份。每天最多收 ${R.GRAND.day} 朵，什麼顏色的大花送同一家的羊，大景點有機會開出稀有的毛球。`],
    [ring(['l-101', 'l-night', 'l-temple']), '佔據點', `28 個景點可以佔領：大、中、小三級，走到旁邊就能派羊守著，或挑戰同事。一路一隻對一隻，看能力和五行相剋（木剋土、土剋水、水剋火、火剋金、金剋木），贏過半數就拿下。每人最多守 3 處，一天挑戰 5 次，剛拿下的有 12 小時保護，守滿 3 天羊自己回家，羊不會少。守到隔天有獎勵；守著的人可以寫話給同事看，大據點的話在大地圖上就看得到。`],
    [ring(['cloud0']), '開放新區', `外圈有霧。全公司種的花加起來夠多，霧就散開一圈，最先要 ${R.AREAS[1].at.toLocaleString()} 朵，一共 ${R.AREAS.length} 區。每開一區，大家都能領年糕 ${R.AREA_GIFT} 份。點左上角的花可以看進度和開著的大花。`],
    [`<img class="snap wide" src="${pic('train')}" alt="">`, '搭捷運', `走到捷運站旁邊，按「搭捷運」選一站，就會直接到那裡，免費，想搭幾次都可以。還有霧的站要等新區開放。搭車不算走路，小羊不會長大。點小地圖的「捷運」可以找最近的站。`],
    [`<img class="snap wide" src="art/herd/i-nav.webp?v=1" alt="">`, '導航一日券', `一張 ${num(R.PASS.price)} 遊戲幣，在設定裡的導航購買，用到當天晚上 12:00，到期就停，不會自動再扣；還沒到期可以再加一天，每個禮拜最多買 ${R.PASS.week} 張，週一重新計算。點小地圖選景點加入路線，一次最多 ${R.NAVS} 站，按開始後人物沿著地上的指引線自己走，到了停一下再往下一站。左下角可以暫停、繼續、停止；想自己走就直接拖畫面，放開後會接回路線。關掉遊戲人物也會繼續走，最多 ${R.DRIFT / R.HOUR} 小時，照樣種花、撿毛球、拿明信片、派羊搬貨，籃子滿了就不撿。在導航頁可以選只撿傳說毛球、只拿沒拿過的明信片、只搬哪幾類貨物。`],
    [ring(['c-task']), '每日任務', `點左邊的卷軸看今天的三項任務，全部領完就會收起來，設定裡也找得到，大家都一樣，半夜 12 點換新。每項送 ${R.TASK_GIFT.gold} 遊戲幣和年糕 ${R.TASK_GIFT.cake} 份，三項都完成再送 ${R.TASK_ALL.gold} 遊戲幣和一顆少見毛球；每完成 ${R.TASK_ALL.week} 天，那天換成稀有毛球，不用連續。`],
    [ring(['w-white', 'w-plum', 'w-gold']), '撿毛球', `跟著箭頭找毛球，走近就會撿起來。籃子一開始有 ${R.SACK[0][1]} 格，同一種 ${R.STACK} 顆疊一格，拔出的小羊越多，採集能力越高，籃子最多變成 ${R.SACK.at(-1)[1]} 格，能放 ${R.SACK.at(-1)[1] * R.STACK} 顆；Lv.${R.MIX_LV} 起同一種 ${R.MIX} 顆可以換 1 顆高一級的。不要的可以丟掉。毛球每 ${R.SLOT / R.HOUR} 小時換一批。`],
    [ring(['pot0', 'pot1', 'pot2']), '種進花盆', `點花盆選一顆種下，走路就會長大。前兩盆只要 ${m(R.FIRST)} 公尺，之後依品種要 ${m(Math.min(...needs))}～${m(Math.max(...needs))} 公尺。關掉遊戲每小時也會長 ${m(R.IDLE * R.HOUR)} 公尺。`],
    [ring(['pot3']), '拔出小羊', `花盆搖起來就是長好了，點一下拔出來。養到 ${R.POTS[1][0]} 隻有第 3 個花盆，${R.POTS[2][0]} 隻有第 4 個。`],
    [ring(['c-red', 'c-koi', 'c-chest']), '派羊搬貨', `跟著紅色箭頭找貨物，走近就能派羊搬回辦公室，搬好點推車收貨。派的趟數越多，搬貨能力越高：貨物從 ${Object.values(R.CARGO).filter(g => !g.lv).length} 種解鎖到 ${Object.keys(R.CARGO).length} 種，同時派的隊伍從 ${R.HAUL[0][1]} 隊變成 ${R.HAUL.at(-1)[1]} 隊。有些貨物指定屬性，那種屬性的羊力氣加倍。至少留一隻陪你。羊派越多，回來越快；稀有羊一隻抵兩隻，傳說羊一隻抵三隻。`],
    [ring(['shop', 'c-coin', 'c-bell']), '商城', '點設定裡的商城，用遊戲幣買年糕、毛球、加速鈴，還有羊的配件、花盆和祝福明信片。配件整群羊都會戴，同事也看得到。'],
    [ring(['bamboof', 'goldf', 'c-slice']), '遇到同事', `街上看得到同事和他們的羊群，名牌亮綠點的正在散步。走近可以打招呼，每人每天一次：你拿到一顆對方羊群的毛球（每天前 ${R.GREETS} 位），對方收到年糕（每天前 ${R.TREATS} 次）。點人物可以看對方的資訊，點自己也可以；點小地圖的「同事」看大家在哪裡。`],
    [`<img class="snap" src="${art('mrt-d')}" alt="">`, '收集明信片', `走到小巨蛋、捷運站、廟、咖啡店這些景點就能拿明信片，每個景點每天一次（點小地圖的「景點」可以找，打勾的今天拿過了），每天最多 ${R.CARD_DAY} 張，重複的換年糕。一共 ${R.DECK.length} 張，集到 ${R.SETS.map(q => q.n).join('、')} 張都有禮物。點設定裡的明信片可以寄給同事，每天 ${R.POSTS} 張，寄出後自己也留著。`],
    [ring(['lionf', 'snowf', 'seaf']), `收集 ${R.KINDS.length} 種羊`, `羊分${R.TIERS.map(q => q.n).join('、')}四級，外框依序是綠、藍、紫、金紅色，越稀有越難撿、長得越慢，搬貨力氣也越大。圖鑑分四頁：${R.GROUPS.map(g => `${g[1]} ${g[2].length} 種`).join('、')}。地方限定要到那種景點附近找，節氣羊一種只出現大約 15 天，生肖羊每個月一種，錯過的可以從節氣禮盒或同事的羊群拿到。傳說羊和還沒養過的限定羊，毛球在附近時箭頭會先帶你去找。同一種養越多星級越高，能力會變強。一次最多帶 ${R.OUT} 隻出門，點右邊的羊群可以挑要帶誰、看圖鑑。`]];
  e.innerHTML = `<div class="book"><h1>走春牧羊</h1><p class="lead">帶著羊群逛台北，走到哪、花開到哪。</p>${rows.map(r => `<section><span>${r[0]}</span><div><h3>${r[1]}</h3><p>${r[2]}</p></div></section>`).join('')}<h3 class="sub">現在天氣</h3><p class="note">街上和首頁跟著台北現在的天氣變：晴天、多雲、陰天、起霧、下雨、雷雨，發布陸上颱風警報而且台北在警戒範圍時是颱風天。天黑後首頁和音樂換成夜晚，街上點起燈籠路燈。點設定裡的天氣可以看說明。資料來源：Open-Meteo、中央氣象署。</p><h3 class="sub">五行屬性</h3><p class="note">每種羊有一個屬性：${Object.entries(R.BEATS).map(([a, b]) => R.TYPES[a] + '剋' + R.TYPES[b]).join('、')}。能力和屬性在羊群的圖鑑裡看得到。</p><h3 class="sub">搬什麼、送什麼</h3><div class="grid">${Object.entries(R.CARGO).map(([k, g]) => `<div>${card('c-' + k, g.n, `<small>${g.need} 份力氣${g.el ? type(g.el) : ''}<br>送 ${g.get}${g.lv ? `<br>搬貨 Lv.${g.lv}` : ''}</small>`)}</div>`).join('')}</div><p class="note">年糕可以餵花盆，讓小羊少走 ${m(R.FEED)} 公尺。遊戲幣每天最多領 ${R.GOLD_DAY}，要登入才會入帳。</p><p class="note">登入後進度自動存到雲端；沒登入只存在這台裝置。</p></div><button class="go" ${ready ? '' : 'disabled'}>${ready || '載入中…'}</button>`;
  e.classList.add('on'); e.querySelector('.go').onclick = () => { unlock(); play('go'); e.classList.remove('on'); then?.(); };
}
export const ready = () => home();
export const shut = () => { if (open) sheet(''); };
