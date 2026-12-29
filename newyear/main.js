// 年貨大街大廳＋紅包雨的開場、暫停、結算。玩法規則在 logic.js，畫面在 rain.js。
import { whoAmI, loadAtlas, portrait, faces, ghostFace } from './who.js?v=3';
import { start, loadArt } from './rain.js?v=3';
import { rain, token, now, cloud, mine, ranked, placeOf, BOARDS } from './cloud.js?v=3';
import { ASK } from './logic.js?v=3';
import { play, unlock, toggle, isOn } from './sound.js?v=3';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), debug = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const me = whoAmI(), fmt = n => Number(n).toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let guestBest = 0;                                              // 沒登入：只在這次開著的時候記得
const myBest = () => mine()?.best || guestBest;
let atlas = null, run = null, toastT;
$('meName').textContent = me;
if (q.get('from') === 'plaza') $('exit').href = '../pixel-plaza/';
const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1500); };
const show = html => { $('panel').innerHTML = html; $('shade').hidden = false; }, hide = () => { $('shade').hidden = true; };
document.addEventListener('gesturestart', e => e.preventDefault());

/* 整點：每天台北中午 12:00～12:03 */
const NOON = 12 * 3600, SPAN = 180;
const sec = () => { const d = new Date(now() + 8 * 3600e3); return d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds(); };
const isNoon = () => q.has('noon') && debug || (sec() >= NOON && sec() < NOON + SPAN);
function clock() {
  const s = sec(), two = n => String(n).padStart(2, '0');
  if (isNoon()) { $('noon').textContent = '大雨進行中！金紅包加倍掉落'; return; }
  const d = (NOON - s + 86400) % 86400; $('noon').textContent = `下一場整點大雨 ${two(Math.floor(d / 3600))}:${two(Math.floor(d / 60) % 60)}:${two(d % 60)}`;
}
clock(); setInterval(clock, 1000);

/* 大廳的空氣：煙火、飄落花瓣、燈光塵 */
const air = $('air'), ag = air.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let motes = [], sparks = [], lt = 0, fw = .5;
function airFrame(t) {
  requestAnimationFrame(airFrame); if ($('hall').hidden || document.hidden || still) return;
  const dt = Math.min(.05, (t - lt) / 1000 || 0); lt = t; const d = Math.min(2, devicePixelRatio || 1), w = air.clientWidth, h = air.clientHeight;
  if (air.width !== Math.round(w * d)) { air.width = Math.round(w * d); air.height = Math.round(h * d); }
  ag.setTransform(d, 0, 0, d, 0, 0); ag.clearRect(0, 0, w, h);
  while (motes.length < 24) motes.push({ x: Math.random() * w, y: motes.length < 23 ? Math.random() * h : -10, s: 2.5 + Math.random() * 4, p: Math.random() * 7, v: 16 + Math.random() * 22, petal: Math.random() < .6 });
  motes = motes.filter(m => { m.p += dt; m.y += m.v * dt; m.x += Math.sin(m.p * 1.3) * 14 * dt; if (m.petal) { ag.save(); ag.translate(m.x, m.y); ag.rotate(m.p); ag.fillStyle = '#ff8fa3cc'; ag.beginPath(); ag.ellipse(0, 0, m.s, m.s * (.35 + Math.abs(Math.sin(m.p * 2)) * .4), 0, 0, 7); ag.fill(); ag.restore(); } else { ag.fillStyle = `rgba(255,214,130,${.35 + Math.sin(m.p * 3) * .3})`; ag.beginPath(); ag.arc(m.x, m.y, m.s * .35, 0, 7); ag.fill(); } return m.y < h + 10; });
  if ((fw -= dt) <= 0) { fw = 1.1 + Math.random() * 1.8; const x = w * (.08 + Math.random() * .5), y = h * (.05 + Math.random() * .16), c = ['255,212,120', '255,130,140', '160,200,255'][Math.floor(Math.random() * 3)]; for (let i = 0; i < 56; i++) { const a = Math.random() * 6.283, v = (i % 3 ? 58 + Math.random() * 30 : 14 + Math.random() * 38); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 0, c }); } }
  ag.globalCompositeOperation = 'lighter'; ag.lineCap = 'round';
  sparks = sparks.filter(s => { s.a += dt; const k = Math.exp(-1.6 * dt); s.vx *= k; s.vy = s.vy * k + 18 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const o = 1 - s.a / 1.5; if (o <= 0) return false; ag.strokeStyle = `rgba(${s.c},${o})`; ag.lineWidth = 1.3; ag.beginPath(); ag.moveTo(s.x, s.y); ag.lineTo(s.x - s.vx * .16, s.y - s.vy * .16); ag.stroke(); return true; });
  ag.globalCompositeOperation = 'source-over';
}
requestAnimationFrame(airFrame);

const a = n => `<img src="art/${n}.webp?v=1" alt="">`;
function intro() {
  play('tap'); const b = myBest();
  show(`<img class="head" src="art/logo-rain.webp?v=1" alt="紅包雨"><ul class="how">
  <li><span><svg viewBox="0 0 48 34"><path d="M5 17h38M11 10l-7 7 7 7M37 10l7 7-7 7"/><circle cx="24" cy="17" r="6" fill="#f3c25c"/></svg></span><div><b>左右拖曳</b>接紅包，疊在頭上<br>電腦按 <b>A</b>、<b>D</b> 移動，<b>S</b> 存</div></li>
  <li><span>${a('bowl')}</span><div><b>往下滑</b>存進聚寶盆才算分<br>5 個 ×1.2、10 個 ×1.5、15 個 ×2</div></li>
  <li><span>${a('red2')}${a('gold')}${a('boss')}</span><div>紅包、金紅包；<b>黑色</b>是老闆給的，有風險</div></li>
  <li><span>${a('paper')}${a('bill')}</span><div>改稿單、帳單<b>別碰</b>；接到鞭炮能全部炸掉</div></li>
  <li><span>${a('c1')}${a('c4')}</span><div>集滿<b>恭喜發財</b>，滿天金紅包 8 秒</div></li></ul>
  <p class="best">${b ? '個人最高 ' + fmt(b) + ' 分' : '疊越高晃越大，太貪心會倒'}</p><button class="btn red" data-act="start"><span>開始</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="close"><span>回大街</span></button></div>`);
}
function begin() {
  runId = token() ? rain('start') : null;                        // 不等回應，遊戲先開始
  hide(); unlock(); run?.stop(); $('hall').hidden = true; const G = $('game'); G.hidden = false; G.classList.remove('fever'); $('ask').hidden = true;
  [...$('letters').children].forEach(i => i.classList.remove('on')); $('score').textContent = '0'; $('time').textContent = '60'; document.querySelector('.clock').classList.remove('hurry');
  let shown = 60, sc = 0; const safe = parseFloat(getComputedStyle($('ask')).paddingBottom) - 20 || 0;
  const put = v => { if (v === sc) return; sc = v; const s = $('score'); s.textContent = fmt(v); s.classList.remove('up'); void s.offsetWidth; s.classList.add('up'); };
  run = start($('cv'), atlas, {
    safe, score: put,
    time: t => { const n = Math.ceil(t); if (n !== shown) $('time').textContent = shown = n; if (run) put(run.g.score); if (asking) $('ask').querySelector('.fuse i').style.transform = `scaleX(${Math.max(0, asking.left / 6)})`; },
    hurry: () => document.querySelector('.clock').classList.add('hurry'),
    letter: i => $('letters').children[i].classList.add('on'),
    fever: on => { G.classList.toggle('fever', on); if (!on) [...$('letters').children].forEach(i => i.classList.remove('on')); },
    ask, over: result,
  }, { noon: isNoon(), fast: debug && q.has('fast') });
  if (debug) window.RAIN = run;
}
let asking = null, runId = null;
function ask(o) {
  asking = o; const box = $('ask'); box.hidden = !o; if (!o) return;
  const [text, good, bad] = ASK[o.i], bs = box.querySelectorAll('.ans button'); box.querySelector('p').textContent = text;
  (o.flip ? [bad, good] : [good, bad]).forEach((t, i) => { bs[i].textContent = t; bs[i].onclick = () => run.g.answer(t === good); });
}
function pause() { if (!run || run.paused || run.g.over || !$('shade').hidden) return; run.pause(true); show('<h2>休息一下</h2><p class="best">剩 ' + Math.ceil(run.g.t) + ' 秒</p><button class="btn red" data-act="resume"><span>繼續</span></button><div class="row"><button class="btn gold" data-act="start"><span>重新開始</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>'); }
function result(r) {
  if ($('game').hidden) return; const old = myBest(), rec = r.score > old, turn = run; if (!token()) guestBest = Math.max(old, r.score);
  const word = r.score >= 6000 ? '財神都要跟你借' : r.score >= 4000 ? '今年荷包滿滿' : r.score >= 2000 ? '年終有著落了' : '再多接幾個就有感覺了';
  show(`<img class="head" src="art/logo-rain.webp?v=1" alt=""><p class="best word">${word}</p><div class="total" id="tot">0</div>${rec ? '<span class="new">個人新高</span>' : `<p class="best">個人最高 ${fmt(old)}</p>`}
  <div class="stats"><div><b>${r.saved}</b>存入紅包</div><div><b>${r.best}</b>最高疊幾個</div><div><b>${r.combo}</b>最長連接</div></div><p class="note">${r.left ? `有 ${r.left} 個來不及存，不算分` : r.lost ? `途中掉了 ${r.lost} 個` : '一個都沒掉，完美！'}</p><div class="cloud" id="cloud"></div>
  <button class="btn red" data-act="start"><span>再來一場</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>`);
  upload(r, turn, runId);
  const t0 = performance.now(), el = $('tot'), up = t => { const p = Math.min(1, (t - t0) / 900); el.textContent = fmt(Math.round(r.score * (1 - (1 - p) ** 3))); if (p < 1 && el.isConnected) requestAnimationFrame(up); }; requestAnimationFrame(up); setTimeout(() => { if (el.isConnected) el.textContent = fmt(r.score); }, 1000);
}
/* 結算後送上雲端：名次與遊戲幣顯示在結算面板 */
async function upload(r, turn, pending) {
  const box = $('cloud'), put = html => { if (box.isConnected) box.innerHTML = html; };
  if (!pending) return put('<p>登入設計需求系統後，成績會列入排行，還能領遊戲幣</p>');
  put('<p>紀錄上傳中…</p>');
  const s = await pending;
  if (!s.ok) return put(`<p>${s.offline ? '開場時連不上雲端，這場沒有列入紀錄' : esc(s.reason === 'TOKEN_EXPIRED' ? '登入已過期，重新登入後才會列入紀錄' : s.error)}</p>`);
  const send = async () => {
    put('<p>紀錄上傳中…</p>');
    const j = await rain('save', { runId: s.runId, score: r.score, stack: r.best, combo: r.combo, saved: r.saved });
    if (!j.ok) { put(`<p>${esc(j.error || '紀錄沒有送出')}</p>${j.offline ? '<button type="button" class="again">重新送出</button>' : ''}`); const b = box.querySelector('.again'); if (b) b.onclick = send; return; }
    const w = placeOf('week'), n = j.noon ? placeOf('noon') : 0, g = j.gold; nextTab = n ? 'noon' : 'week';
    put(`<p class="place">${n ? `今日中午場第 <b>${n}</b> 名・` : ''}${w ? `本週第 <b>${w}</b> 名` : '已列入紀錄'}</p>${g ? `<p class="coin">${a('coin')}${g.awarded > 0 ? `遊戲幣 +${fmt(g.awarded)}，目前 ${fmt(g.balance)}` : g.today >= g.cap ? `今天的遊戲幣已領滿 ${fmt(g.cap)}` : `遊戲幣目前 ${fmt(g.balance)}`}</p>` : ''}`);
    if (g?.awarded > 0 && box.isConnected && run === turn) play('gold');
  };
  send();
}

/* 排行榜 */
let tab = 'week', nextTab = 'week', backTo = null;
async function board(from) {
  backTo = from; tab = from ? nextTab : 'week'; show('<h2>紅包雨排行榜</h2><div class="tabs" role="tablist">' + BOARDS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}">${n}</button>`).join('') + '</div><div class="list" id="list"></div><p class="best" id="mineLine"></p><button class="btn red" data-act="back"><span>' + (from ? '返回' : '回大街') + '</span></button>');
  drawBoard(); const j = await rain('board'); if ($('list')) drawBoard(!j.ok);
}
async function drawBoard(fail) {
  const el = $('list'), rows = ranked(tab); if (!el) return;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const none = fail && !cloud.rows ? '暫時連不上雲端，請稍後再看' : !cloud.rows ? '讀取中…' : tab === 'noon' ? '今天中午場還沒有人上榜<br>12:00～12:03 開場的才算' : '還沒有人上榜，第一名等你';
  if (!rows.length) el.innerHTML = `<p class="none">${none}</p>`;
  else {
    const f = await faces(rows.map(r => r.name)); if (!el.isConnected) return;
    el.innerHTML = rows.map((r, i) => `<div class="rk${i < 3 ? ' top t' + (i + 1) : ''}${r.name === cloud.me ? ' own' : ''}"><i>${i + 1}</i><span class="face"><img loading="lazy" src="${esc(f[r.name])}" alt=""></span><span class="nm">${esc(r.name)}<small>最高疊 ${r.stack} 個・玩 ${r.plays} 場</small></span><b>${fmt(r[tab])}</b></div>`).join('');
    el.querySelectorAll('.face img').forEach(i => { i.onerror = () => { i.onerror = null; i.src = ghostFace; }; });
    el.querySelector('.own')?.scrollIntoView({ block: 'nearest' });
  }
  const p = placeOf(tab); $('mineLine').textContent = !token() ? '登入設計需求系統後，成績才會列入排行' : p ? `你目前第 ${p} 名` : cloud.rows ? '你還沒上這個榜' : '';
}
const hall = () => { hide(); run?.stop(); run = null; $('game').hidden = true; $('hall').hidden = false; };
$('shade').onclick = e => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; play('tap'); drawBoard(); return; } const k = e.target.closest('[data-act]')?.dataset.act; if (!k) return; play('tap'); ({ start: begin, close: hide, hall, rank: () => { const p = $('panel'), kept = [...p.childNodes]; board(kept); }, back: () => { if (backTo) $('panel').replaceChildren(...backTo); else hide(); backTo = null; }, resume: () => { hide(); run.pause(false); } })[k](); };
$('goRain').onclick = intro; $('rank').onclick = () => { play('tap'); board(null); }; $('pause').onclick = pause;
document.querySelectorAll('.spot').forEach(b => b.onclick = () => { play('tap'); toast(b.dataset.n + ' 準備中，敬請期待'); });
$('snd').onclick = () => { $('snd').classList.toggle('off', !toggle()); play('tap'); }; $('snd').classList.toggle('off', !isOn());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('keydown', e => { if (e.key === 'Escape') pause(); });

rain('board').then(clock);
const bar = document.querySelector('.bar i');
Promise.all([loadArt(p => bar.style.width = 6 + p * 94 + '%'), loadAtlas(me).then(i => { atlas = i; if (i) $('meImg').src = portrait(i); }), document.fonts?.load('900 20px "Noto Serif TC"', '恭喜發財').catch(() => {})])
  .then(() => { $('load').classList.add('off'); }, () => { document.querySelector('.bar').outerHTML = '<p>圖片載入失敗，請重新整理</p>'; });
