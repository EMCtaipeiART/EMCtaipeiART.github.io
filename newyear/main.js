// 年貨大街大廳＋各遊戲的說明、開場、暫停、結算、排行。紅包雨在 logic.js／rain.js，羊羊疊疊樂在 sheep-logic.js／sheep.js，年獸來襲在 beast-logic.js／beast.js，搶紅包在 grab-logic.js／grab.js（連線 room.js）。
import { GHOST, whoAmI, loadAtlas, portrait, faces, ghostFace } from './who.js?v=6';
import { start, loadArt } from './rain.js?v=6';
import { startSheep, loadSheep } from './sheep.js?v=6';
import { startBeast, loadBeast } from './beast.js?v=6';
import { startGrab, loadGrab } from './grab.js?v=6';
import { grabWord, rankOf, SEATS } from './grab-logic.js?v=6';
import * as room from './room.js?v=6';
import { beastWord } from './beast-logic.js?v=6';
import { wordOf } from './sheep-logic.js?v=6';
import { call, token, now, cloud, mine, ranked, placeOf, BOARDS } from './cloud.js?v=6';
import { ASK } from './logic.js?v=6';
import { play, unlock, toggle, isOn } from './sound.js?v=6';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), debug = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const me = whoAmI(), fmt = n => Number(n).toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let game = 'rain'; const guestBest = { rain: 0, sheep: 0, beast: 0, grab: 0 }, NAMES = { rain: '紅包雨', sheep: '羊羊疊疊樂', beast: '年獸來襲', grab: '搶紅包' };                                             // 沒登入：只在這次開著的時候記得
const myBest = (k = game) => mine(k)?.best || guestBest[k];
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
  game = 'rain'; play('tap'); const b = myBest();
  show(`<img class="head" src="art/logo-rain.webp?v=1" alt="紅包雨"><ul class="how">
  <li><span><svg viewBox="0 0 48 34"><path d="M5 17h38M11 10l-7 7 7 7M37 10l7 7-7 7"/><circle cx="24" cy="17" r="6" fill="#f3c25c"/></svg></span><div><b>左右拖曳</b>接紅包，疊在頭上<br>電腦按 <b>A</b>、<b>D</b> 移動，<b>S</b> 存</div></li>
  <li><span>${a('bowl')}</span><div><b>往下滑</b>存進聚寶盆才算分<br>5 個 ×1.2、10 個 ×1.5、15 個 ×2</div></li>
  <li><span>${a('red2')}${a('gold')}${a('boss')}</span><div>紅包、金紅包；<b>黑色</b>是老闆給的，有風險</div></li>
  <li><span>${a('paper')}${a('bill')}</span><div>改稿單、帳單<b>別碰</b>；接到鞭炮能全部炸掉</div></li>
  <li><span>${a('c1')}${a('c4')}</span><div>集滿<b>恭喜發財</b>，滿天金紅包 8 秒</div></li></ul>
  <p class="best">${b ? '個人最高 ' + fmt(b) + ' 分' : '疊越高晃越大，太貪心會倒'}</p><button class="btn red" data-act="start"><span>開始</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="close"><span>回大街</span></button></div>`);
}
function introSheep() {
  game = 'sheep'; play('tap'); const b = myBest(), s = n => `<img src="art/sheep/${n}.webp?v=1" alt="">`; loadSheep().catch(() => {});
  show(`<img class="head sheep" src="art/logo-sheep.webp?v=1" alt="羊羊疊疊樂"><ul class="how sheep-how">
  <li><span><svg viewBox="0 0 48 34"><path d="M24 3v17M17 14l7 7 7-7"/><path d="M8 29h32" stroke="#c98d2e"/></svg></span><div><b>點一下</b>放下羊，疊得越高越好<br>電腦按 <b>空白鍵</b>或點滑鼠</div></li>
  <li><span>${s('joy')}</span><div>對準正中央是<b>完美</b>，塔會變穩<br>連續 6 次完美補一盞燈</div></li>
  <li><span>${s('worry')}</span><div>疊歪會累積<b>搖晃</b>，滿了整截倒下<br>沒接到或倒塌扣一盞燈，共 3 盞</div></li>
  <li><span>${s('gold')}${s('sleep')}</span><div><b>金羊</b>多帶兩隻，<b>睡羊</b>讓塔安穩</div></li>
  <li><span>${s('boss')}${s('tired')}</span><div><b>老闆羊</b>很重會晃，<b>加班羊</b>衝得快</div></li></ul>
  <p class="best">${b ? '個人最高 ' + fmt(b) + ' 層' : '越高晃得越大，看你能不能疊到月亮上'}</p><button class="btn red" data-act="start"><span>開疊</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="close"><span>回大街</span></button></div>`);
}
/* 年獸：全公司共用血量 */
const pct = p => p.left <= 0 ? '已擊退' : `剩 ${Math.max(1, Math.ceil(p.left / p.hp * 100))}%`;
const poolHtml = () => { const p = cloud.pool; return p ? `<div class="pool"><p><span>${p.season === 'trial' ? '試玩血量' : '全公司共用血量'}</span><b>${p.down ? '年獸被打跑了！' : fmt(p.left)}</b></p><i><em style="width:${p.left / p.hp * 100}%"></em></i><small>${p.people ? `${p.people} 人出過手` : '還沒有人出手'}${p.reward ? `・打跑後各領 ${fmt(p.reward)} 遊戲幣` : p.season === 'trial' ? '・1/25 正式開打時血量重算' : ''}</small></div>` : '<div class="pool"><p><span>全公司共用血量</span><b>讀取中…</b></p><i><em style="width:0"></em></i><small>打出的傷害會一起算</small></div>'; };
function beastSpot() { const p = cloud.pool; if (p) $('beastLeft').textContent = pct(p); }
function introBeast() {
  game = 'beast'; play('tap'); const b = myBest(), s = n => `<img src="art/beast/${n}.webp?v=1" alt="">`; loadBeast().catch(() => {});
  show(`<img class="head beast" src="art/logo-beast.webp?v=1" alt="年獸來襲"><div id="pool">${poolHtml()}</div><ul class="how beast-how">
  <li><span>${s('cracker')}${s('big')}${s('rocket')}</span><div><b>左右拖曳</b>接鞭炮，會自動丟年獸<br>電腦按 <b>A</b>、<b>D</b> 移動</div></li>
  <li><span>${s('open')}</span><div>張嘴時丟進去傷害 <b>×2.5</b>，丟三發讓牠<b>噎住</b></div></li>
  <li><span>${s('fire')}${a('paper')}</span><div>火球、改稿單<b>要閃</b>；<b>福字</b>擋一次</div></li>
  <li><span>${s('gong')}</span><div>集滿氣<b>往上滑</b>或按鑼出動舞獅，<b>暈 5 秒、傷害加倍</b>（空白鍵）</div></li></ul>
  <button class="btn red" data-act="start"><span>開打</span></button><p class="best">${b ? '單場最高 ' + fmt(b) + ' 傷害' : '連接越多傷害越高，被打到歸零'}</p><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="close"><span>回大街</span></button></div><button type="button" id="claim" class="again" data-act="claim" ${cloud.due ? '' : 'hidden'}>領取擊退獎勵</button>`);
  call('beast', 'board').then(() => { beastSpot(); if ($('pool')) $('pool').innerHTML = poolHtml(); if ($('claim')) $('claim').hidden = !cloud.due; });
}
let claiming = false;
async function claim() {
  if (claiming) return; claiming = true; const j = await call('beast', 'claim'); claiming = false;
  if (!j.ok) return toast(j.error || '沒有領到，請再試一次');
  toast(j.gold?.awarded ? `遊戲幣 +${fmt(j.gold.awarded)}${cloud.due ? '，剩下的明天再領' : ''}` : '今天的遊戲幣已領滿，明天再來領'); if (j.gold?.awarded) play('gold'); if ($('claim')) $('claim').hidden = !cloud.due;
}
let opening = false;
/* 各款的圖進遊戲前才載；回傳 false 表示載入失敗，或等圖時已經關掉視窗 */
async function prepare(kind, load, words) {
  if (opening) return false; opening = true;
  try { toast(words); await load(); } catch (e) { toast('圖片載入失敗，請再試一次'); return false; } finally { opening = false; }
  $('toast').classList.remove('on'); return game === kind && !$('shade').hidden;
}
async function beginBeast() {
  if (!await prepare('beast', loadBeast, '年獸下山中…')) return;
  runId = token() ? call('beast', 'start') : null;
  hide(); unlock(); run?.stop(); $('hall').hidden = true; const G = $('game'); G.hidden = false; G.className = 'beast'; $('ask').hidden = true; asking = null; document.querySelector('.clock').classList.remove('hurry');
  $('score').textContent = '0'; $('time').textContent = '60'; const gong = $('gong'), p = cloud.pool; gong.classList.remove('ready'); gong.style.setProperty('--p', 0);
  let sec = 60, dmg = -1, pow = -1;
  run = startBeast($('cv'), atlas, {
    ready: on => gong.classList.toggle('ready', on), hurry: () => document.querySelector('.clock').classList.add('hurry'), over: resultBeast,
    frame: g => {
      const n = Math.ceil(g.t); if (n !== sec) $('time').textContent = sec = n; if (g.power !== pow) gong.style.setProperty('--p', pow = g.power);
      if (g.dmg !== dmg) { const s = $('score'); s.textContent = fmt(dmg = g.dmg); s.classList.remove('up'); void s.offsetWidth; s.classList.add('up'); const left = p ? Math.max(0, p.left - dmg) : 0; $('hpNum').textContent = p ? left ? fmt(left) : '已擊退' : ''; $('hpBar').style.width = p ? left / p.hp * 100 + '%' : '100%'; }
    },
  }, { fast: debug && q.has('fast') });
  if (debug) window.BEAST = run;
}
async function beginSheep() {
  if (!await prepare('sheep', loadSheep, '趕羊中…')) return;
  runId = token() ? call('sheep', 'start') : null;
  hide(); unlock(); run?.stop(); $('hall').hidden = true; const G = $('game'); G.hidden = false; G.className = 'sheep'; $('ask').hidden = true; asking = null; document.querySelector('.clock').classList.remove('hurry');
  const lamps = [...$('hearts').children], hearts = n => lamps.forEach((l, i) => l.classList.toggle('off', i >= n)); hearts(3); $('time').textContent = '0'; $('shaky').style.transform = 'scaleX(0)';
  const own = myBest(), first = ranked('sheep', 'best')[0], marks = []; if (first && first.name !== cloud.me && first.best !== own) marks.push({ n: first.best, t: `第一名 ${first.name} ${first.best} 層` }); if (own) marks.push({ n: own, t: `我的紀錄 ${own} 層`, own: true });
  run = startSheep($('cv'), atlas, {
    marks, hearts, layers: n => { const t = $('time'); if (t.textContent === String(n)) return; t.textContent = n; t.classList.remove('up'); void t.offsetWidth; t.classList.add('up'); },
    risk: v => { $('shaky').style.transform = `scaleX(${v.toFixed(3)})`; $('shaky').parentNode.classList.toggle('hot', v > .6); }, over: resultSheep,
  }, { fast: debug && q.has('fast') });
  if (debug) window.SHEEP = run;
}
/* ───── 搶紅包：快速配對／開房間／輸入房號／和電腦打 ───── */
let link = null, seatsNow = [], wantStart = 0, waitT = 0, joining = false, lastWay = 'solo';
const BOTS = ['Leona', 'Anna', 'Amber', 'Noise', '吳冠賢', '謝榕', '余采馨', '朱祖翎', '李明庭', '黎子瑄'], cleanName = n => String(n || GHOST).slice(0, 12), inRoom = () => Boolean($('roomBox'));
const g_ = n => `<img src="art/grab/${n}.webp?v=1" alt="">`;
function introGrab() {
  game = 'grab'; play('tap'); dropRoom(); const b = myBest(); loadGrab().catch(() => {});
  show(`<img class="head grab" src="art/logo-grab.webp?v=1" alt="搶紅包"><ul class="how grab-how">
  <li><span>${a('red1')}${a('gold')}</span><div><b>左右拖曳</b>接紅包，疊在頭上<br>電腦按 <b>A</b>、<b>D</b> 移動</div></li>
  <li><span>${g_('ram')}</span><div><b>輕點一下</b>衝撞，撞掉別人的塔<br>電腦按 <b>空白鍵</b></div></li>
  <li><span>${a('bowl')}</span><div>站到<b>聚寶盆</b>前存了才算分<br>連存第 9 個起加倍</div></li>
  <li><span>${g_('hat')}</span><div><b>財神帽</b>讓你 6 秒撞不倒<br>最後 15 秒分數 ×2</div></li></ul>
  <button class="btn red" data-act="quick"><span>找同事一起搶</span></button><div class="row"><button class="btn gold" data-act="make"><span>開房間</span></button><button class="btn gold" data-act="solo"><span>和電腦打</span></button></div>
  <form class="code" id="codeForm"><input id="code" inputmode="latin" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="輸入房號" aria-label="房號"><button type="submit" class="again">加入</button></form>
  <p class="best">${b ? '單場最高 ' + fmt(b) + ' 分・' : ''}<button type="button" class="link" data-act="rank">排行榜</button>・<button type="button" class="link" data-act="close">回大街</button></p>`);
  $('codeForm').onsubmit = e => { e.preventDefault(); const c = room.cleanCode($('code').value); if (!c) return toast('房號是 G 開頭的 6 碼'); enter(() => room.join(c), 'room'); };
}
function dropRoom() { room.cancel(); clearInterval(waitT); waitT = 0; joining = false; if (link) { link.on = link.lost = null; link.close(); link = null; } seatsNow = []; }
async function enter(open, way) {
  if (joining) return; dropRoom(); joining = true; lastWay = way; unlock(); game = 'grab';
  show('<h2>搶紅包</h2><p class="best word">連線中…</p><button class="btn gold" data-act="leave"><span>取消</span></button>');
  const r = await open(); if (!r) return; joining = false;
  if (r.error) { introGrab(); toast(r.error); return; }
  link = room.open(r); seatsNow = r.host ? [{ id: 0, name: me, here: true }] : []; wantStart = r.host && link.public ? performance.now() + 15000 : 0; roomWire(); if (!r.host) link.send({ t: 'hi', n: me }); roomView();
}
const roster = () => link?.host && link.send({ t: 'ros', s: seatsNow.map(s => [s.id, s.name, s.here ? 1 : 0]), left: wantStart ? Math.max(0, Math.ceil((wantStart - performance.now()) / 1000)) : -1 });
function roomWire() {
  link.on = m => {
    if (link.host) {
      if (m.t === 'hi') { const s = seatsNow.find(s => s.id === m.i), fresh = !s; if (s) Object.assign(s, { name: cleanName(m.n), here: true }); else seatsNow.push({ id: m.i, name: cleanName(m.n), here: true }); seatsNow.sort((x, y) => x.id - y.id); if (wantStart) wantStart = Math.max(wantStart, performance.now() + 6000); if (fresh) play('charm'); }
      else if (m.t === 'gone') seatsNow = seatsNow.filter(s => s.id !== m.i); else return;
      roster(); if (inRoom()) roomView();
    } else if (m.i === 0 && m.t === 'ros' && Array.isArray(m.s)) { if (m.s.length > seatsNow.length && seatsNow.length) play('charm'); seatsNow = m.s.slice(0, SEATS).map(s => ({ id: Number(s[0]), name: cleanName(s[1]), here: Boolean(s[2]) })); wantStart = m.left >= 0 ? performance.now() + m.left * 1000 : 0; if (inRoom()) roomView(); }
    else if (m.i === 0 && m.t === 'st' && Array.isArray(m.s)) beginGrab(m.s.slice(0, SEATS).map(s => ({ id: s[0] === null ? null : Number(s[0]), name: cleanName(s[1]), bot: s[0] === null })));
    else if (m.t === 'gone' && m.i === 0) closed('房主離開了');
  };
  link.lost = () => closed('連線中斷了');
  clearInterval(waitT); waitT = setInterval(() => { const n = wantStart ? Math.max(0, Math.ceil((wantStart - performance.now()) / 1000)) : 0; if ($('left')) $('left').textContent = n; if (link?.host && wantStart && inRoom() && (n <= 0 || seatsNow.length >= SEATS && seatsNow.every(s => s.here) && n <= 12)) go(); }, 250);
}
function closed(why) { const seen = inRoom(); dropRoom(); if (seen) introGrab(); toast(why); }
async function roomView() {
  const l = link; if (!l) return; const list = Array.from({ length: SEATS }, (_, i) => seatsNow[i]);
  const html = `<div id="roomBox"></div><h2>${l.public ? '等同事加入' : '搶紅包房間'}</h2>${l.public ? '' : `<p class="roomcode"><small>房號</small><b>${l.room}</b></p>`}
  <div class="seatlist">${list.map(s => s ? `<div class="on${s.name === me && (l.host ? s.id === 0 : s.id === l.id) ? ' own' : ''}"><span class="face"><img data-who="${esc(s.name)}" src="${ghostFace}" alt=""></span><b>${esc(s.name)}</b><small>${s.id === 0 ? '房主' : s.here ? '準備好了' : '看結算中'}</small></div>` : '<div><span class="face empty">＋</span><b>空位</b><small>電腦補上</small></div>').join('')}</div>
  <p class="best">${wantStart ? '<b id="left"></b> 秒後開搶，空位由電腦補' : l.host ? '人到齊就開搶，空位由電腦補' : '等房主開搶…'}</p>
  ${l.host ? '<button class="btn red" data-act="go"><span>現在開搶</span></button>' : ''}<div class="row">${l.public ? '' : '<button class="btn gold" data-act="invite"><span>邀請同事</span></button>'}<button class="btn gold" data-act="leave"><span>離開</span></button></div>`;
  show(html); if (wantStart) $('left').textContent = Math.max(0, Math.ceil((wantStart - performance.now()) / 1000));
  const f = await faces(seatsNow.map(s => s.name)); document.querySelectorAll('[data-who]').forEach(i => { i.onerror = () => { i.onerror = null; i.src = ghostFace; }; if (f[i.dataset.who]) i.src = f[i.dataset.who]; });
}
async function invite() {
  const url = `${location.origin}${location.pathname}?room=${link.room}`, text = `來搶紅包！房號 ${link.room}`;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '搶紅包', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('邀請連結已複製'); } catch (e) { toast(`把房號 ${link.room} 給同事`); }
}
const fill = seats => { const free = BOTS.filter(n => !seats.some(s => s.name === n)).sort(() => Math.random() - .5); while (seats.length < SEATS) seats.push({ id: null, name: '電腦' + free.pop(), bot: true }); return seats; };
function go() { if (!link?.host) return; const seats = fill(seatsNow.map(s => ({ id: s.id, name: s.name, bot: false }))); link.send({ t: 'st', s: seats.map(s => [s.id, s.name]) }); wantStart = 0; beginGrab(seats); }
function solo() { dropRoom(); lastWay = 'solo'; game = 'grab'; beginGrab(fill([{ id: 0, name: me, bot: false }])); }
/* 打完回房間：房主重新開門，客人再報到一次 */
function back2room() {
  hall(true); if (!link) { introGrab(); return; } roomWire();
  if (link.host) { seatsNow = seatsNow.map(s => ({ ...s, here: s.id === 0 || s.here })); link.send({ t: 'open' }); wantStart = link.public ? performance.now() + 15000 : 0; roster(); } else link.send({ t: 'hi', n: me });
  roomView();
}
const again = () => lastWay === 'solo' ? solo() : link ? back2room() : lastWay === 'quick' ? enter(room.quick, 'quick') : introGrab();
async function beginGrab(seats) {
  const net = link, mineAt = seats.findIndex(s => net ? s.id === net.id : s.id === 0); if (mineAt < 0) return; clearInterval(waitT); waitT = 0;
  if (opening) return; opening = true; let queue = [], cut = false; if (net) { net.on = m => queue.push(m); net.lost = () => { cut = true; }; }
  show('<h2>搶紅包</h2><p class="best word">進場中…</p>'); let imgs;
  try { const slow = new Promise(r => setTimeout(r, 6000, null)); imgs = (await Promise.all([loadGrab(), ...seats.map((s, i) => i === mineAt ? atlas : Promise.race([loadAtlas(s.bot ? s.name.replace('電腦', '') : s.name), slow]))])).slice(1); }
  catch (e) { opening = false; dropRoom(); introGrab(); toast('圖片載入失敗，請再試一次'); return; }
  opening = false; if (net && net !== link || !net && link) return;
  runId = token() ? call('grab', 'start') : null; const humans = seats.filter(s => !s.bot).length; seatsNow.forEach(s => { s.here = s.id === 0; });
  hide(); unlock(); run?.stop(); $('hall').hidden = true; const G = $('game'); G.hidden = false; G.className = 'grab'; $('ask').hidden = true; asking = null; document.querySelector('.clock').classList.remove('hurry'); $('score').textContent = '0'; $('time').textContent = '90';
  const face = await faces(seats.map(s => s.name.replace('電腦', ''))), box = $('seats'); box.innerHTML = seats.map((s, i) => `<div class="${i === mineAt ? 'own' : ''}"><span class="face"><img src="${esc(face[s.name.replace('電腦', '')])}" alt=""></span><em>${esc(i === mineAt ? '我' : s.bot ? '電腦' : s.name)}</em><b>0</b></div>`).join(''); box.querySelectorAll('img').forEach(i => { i.onerror = () => { i.onerror = null; i.src = ghostFace; }; });
  const cells = [...box.children], ram = $('ram'); let sec = 90, sc = 0, cool = -1;
  run = startGrab($('cv'), imgs, seats, mineAt, net, {
    hurry: () => document.querySelector('.clock').classList.add('hurry'), offline: () => { link = null; }, over: g => resultGrab(g, seats, mineAt, humans),
    board: g => { const lead = rankOf(g.players)[0], top = g.players[lead].score; g.players.forEach((p, i) => { const b = cells[i].lastChild, t = fmt(p.score); if (b.textContent !== t) b.textContent = t; cells[i].classList.toggle('lead', i === lead && top > 0); }); },
    frame: g => { const n = Math.ceil(g.t), p = g.players[mineAt], cd = p.cd > 0 ? Math.round((1 - p.cd / 1.5) * 20) * 5 : 100; if (n !== sec) $('time').textContent = sec = n; if (cd !== cool) { ram.style.setProperty('--p', cool = cd); ram.classList.toggle('ready', cd >= 100); } if (p.score !== sc) { const s = $('score'); s.textContent = fmt(sc = p.score); s.classList.remove('up'); void s.offsetWidth; s.classList.add('up'); } },
  }, { fast: debug && q.has('fast') });
  if (net) { queue.forEach(m => net.on?.(m)); if (cut) net.lost?.(); } if (debug) window.GRAB = run;
}
async function resultGrab(g, seats, at, humans) {
  if ($('game').hidden) return; const order = rankOf(g.players), place = order.indexOf(at) + 1, p = g.players[at], old = myBest(), rec = p.score > old, turn = run; if (!token()) guestBest.grab = Math.max(old, p.score);
  if (link) roomWire(); clearInterval(waitT); waitT = 0;
  show(`<img class="head grab" src="art/logo-grab.webp?v=1" alt=""><p class="best word">第 ${place} 名・${grabWord(place)}</p><div class="total"><span id="tot">0</span><small>分</small></div>${rec ? '<span class="new">個人新高</span>' : `<p class="best">單場最高 ${fmt(old)}</p>`}
  <div class="podium">${order.map((i, n) => `<div class="rk${n === 0 ? ' top t1' : ''}${i === at ? ' own' : ''}"><i>${n + 1}</i><span class="face"><img src="${esc($('seats').children[i].querySelector('img').src)}" alt=""></span><span class="nm">${esc(seats[i].name.replace('電腦', ''))}<small>${seats[i].bot ? '電腦・' : ''}搶到 ${g.players[i].steal} 個</small></span><b>${fmt(g.players[i].score)}</b></div>`).join('')}</div><div class="cloud" id="cloud"></div>
  <button class="btn red" data-act="again"><span>${link ? '回房間再搶' : '再搶一場'}</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>`);
  upload('grab', { score: p.score, steal: p.steal, place, humans }, turn, runId); countUp(p.score);
}
function begin() {
  if (game === 'grab') return again();
  if (game === 'sheep') return beginSheep(); if (game === 'beast') return beginBeast();
  runId = token() ? call('rain', 'start') : null;                        // 不等回應，遊戲先開始
  hide(); unlock(); run?.stop(); $('hall').hidden = true; const G = $('game'); G.hidden = false; G.className = ''; $('ask').hidden = true;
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
function pause() { if (!run || run.paused || run.g.over || !$('shade').hidden) return;
  if (game === 'grab' && run.online) { if (document.hidden) run.detach(); else { show('<h2>還在搶</h2><p class="best">連線對戰不能暫停，離開後由電腦接手</p><button class="btn red" data-act="close"><span>繼續搶</span></button><button class="btn gold" data-act="hall"><span>離開</span></button>'); return; } }
  run.pause(true); show('<h2>休息一下</h2><p class="best">' + (game === 'sheep' ? `目前 ${run.g.stack.length} 層` : `剩 ${Math.ceil(run.g.t)} 秒`) + '</p><button class="btn red" data-act="resume"><span>繼續</span></button><div class="row"><button class="btn gold" data-act="start"><span>重新開始</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>'); }
function result(r) {
  if ($('game').hidden) return; const old = myBest(), rec = r.score > old, turn = run; if (!token()) guestBest.rain = Math.max(old, r.score);
  const word = r.score >= 6000 ? '財神都要跟你借' : r.score >= 4000 ? '今年荷包滿滿' : r.score >= 2000 ? '年終有著落了' : '再多接幾個就有感覺了';
  show(`<img class="head" src="art/logo-rain.webp?v=1" alt=""><p class="best word">${word}</p><div class="total" id="tot">0</div>${rec ? '<span class="new">個人新高</span>' : `<p class="best">個人最高 ${fmt(old)}</p>`}
  <div class="stats"><div><b>${r.saved}</b>存入紅包</div><div><b>${r.best}</b>最高疊幾個</div><div><b>${r.combo}</b>最長連接</div></div><p class="note">${r.left ? `有 ${r.left} 個來不及存，不算分` : r.lost ? `途中掉了 ${r.lost} 個` : '一個都沒掉，完美！'}</p><div class="cloud" id="cloud"></div>
  <button class="btn red" data-act="start"><span>再來一場</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>`);
  upload('rain', { score: r.score, stack: r.best, combo: r.combo, saved: r.saved }, turn, runId); countUp(r.score);
}
function resultSheep(r) {
  if ($('game').hidden) return; const old = myBest(), rec = r.score > old, turn = run; if (!token()) guestBest.sheep = Math.max(old, r.score);
  show(`<img class="head sheep" src="art/logo-sheep.webp?v=1" alt=""><p class="best word">${wordOf(r.score)}</p><div class="total"><span id="tot">0</span><small>層</small></div>${rec ? '<span class="new">個人新高</span>' : `<p class="best">個人最高 ${fmt(old)} 層</p>`}
  <div class="stats"><div><b>${r.perfect}</b>完美次數</div><div><b>${r.combo}</b>最長連續完美</div><div><b>${r.topple}</b>倒塌次數</div></div><div class="cloud" id="cloud"></div>
  <button class="btn red" data-act="start"><span>再疊一次</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>`);
  upload('sheep', { score: r.score, perfect: r.perfect, combo: r.combo }, turn, runId); countUp(r.score);
}
function resultBeast(r) {
  if ($('game').hidden) return; const old = myBest(), rec = r.score > old, turn = run; if (!token()) guestBest.beast = Math.max(old, r.score);
  show(`<img class="head beast" src="art/logo-beast.webp?v=1" alt=""><p class="best word">${beastWord(r.score)}</p><div class="total"><span id="tot">0</span><small>傷害</small></div>${rec ? '<span class="new">個人新高</span>' : `<p class="best">單場最高 ${fmt(old)}</p>`}
  <div class="stats"><div><b>${r.combo}</b>最長連接</div><div><b>${r.crit}</b>丟進嘴裡</div><div><b>${r.lion}</b>舞獅出動</div></div><div id="pool">${poolHtml()}</div><div class="cloud" id="cloud"></div>
  <button class="btn red" data-act="start"><span>再打一場</span></button><div class="row"><button class="btn gold" data-act="rank"><span>排行榜</span></button><button class="btn gold" data-act="hall"><span>回大街</span></button></div>`);
  upload('beast', { score: r.score, combo: r.combo, lions: r.lion }, turn, runId); countUp(r.score);
}
function countUp(score) {
  const t0 = performance.now(), el = $('tot'), up = t => { const p = Math.min(1, (t - t0) / 900); el.textContent = fmt(Math.round(score * (1 - (1 - p) ** 3))); if (p < 1 && el.isConnected) requestAnimationFrame(up); }; requestAnimationFrame(up); setTimeout(() => { if (el.isConnected) el.textContent = fmt(score); }, 1000);
}
/* 結算後送上雲端：名次與遊戲幣顯示在結算面板 */
async function upload(kind, data, turn, pending) {
  const box = $('cloud'), put = html => { if (box.isConnected) box.innerHTML = html; };
  if (!pending) return put('<p>登入設計需求系統後，成績會列入排行，還能領遊戲幣</p>');
  put('<p>紀錄上傳中…</p>');
  const s = await pending;
  if (!s.ok) return put(`<p>${s.offline ? '開場時連不上雲端，這場沒有列入紀錄' : esc(s.reason === 'TOKEN_EXPIRED' ? '登入已過期，重新登入後才會列入紀錄' : s.error)}</p>`);
  const send = async () => {
    put('<p>紀錄上傳中…</p>');
    const j = await call(kind, 'save', { runId: s.runId, ...data });
    if (!j.ok) { put(`<p>${esc(j.error || '紀錄沒有送出')}</p>${j.offline ? '<button type="button" class="again">重新送出</button>' : ''}`); const b = box.querySelector('.again'); if (b) b.onclick = send; return; }
    const beast = kind === 'beast', w = placeOf(kind, beast ? 'total' : 'week'), n = j.noon ? placeOf(kind, 'noon') : 0, g = j.gold; nextTab = n ? 'noon' : BOARDS[kind][0][0]; if (kind === 'beast') { beastSpot(); if (box.isConnected) $('pool').innerHTML = poolHtml(); }
    put(`<p class="place">${n ? `今日中午場第 <b>${n}</b> 名・` : ''}${w ? `${beast ? '累計功勞' : '本週'}第 <b>${w}</b> 名` : '已列入紀錄'}</p>${g ? `<p class="coin">${a('coin')}${g.awarded > 0 ? `遊戲幣 +${fmt(g.awarded)}，目前 ${fmt(g.balance)}` : g.today >= g.cap ? `今天的遊戲幣已領滿 ${fmt(g.cap)}` : `遊戲幣目前 ${fmt(g.balance)}`}</p>` : ''}`);
    if (g?.awarded > 0 && box.isConnected && run === turn) play('gold');
  };
  send();
}

/* 排行榜 */
let home = 'rain', tab = 'week', nextTab = 'week', backTo = null;
async function board(from) {
  backTo = from; tab = from ? nextTab : ''; if (!BOARDS[game].some(b => b[0] === tab)) tab = BOARDS[game][0][0];
  show('<h2>排行榜</h2><div class="tabs pick" role="tablist">' + Object.keys(NAMES).map(k => `<button type="button" role="tab" data-game="${k}" aria-selected="${k === game}">${NAMES[k]}</button>`).join('') + `</div><div class="tabs n${BOARDS[game].length}" role="tablist">` + BOARDS[game].map(([k, n]) => `<button type="button" role="tab" data-tab="${k}">${n}</button>`).join('') + '</div><div class="list" id="list"></div><p class="best" id="mineLine"></p><button class="btn red" data-act="back"><span>' + (from ? '返回' : '回大街') + '</span></button>');
  const kind = game; drawBoard(); const j = await call(kind, 'board'); if ($('list') && kind === game) drawBoard(!j.ok);
}
async function drawBoard(fail) {
  const el = $('list'), kind = game, key = tab, rows = ranked(kind, key); if (!el) return;
  const sheep = kind === 'sheep', beast = kind === 'beast', grab = kind === 'grab', loaded = cloud[kind]; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const none = fail && !loaded ? '暫時連不上雲端，請稍後再看' : !loaded ? '讀取中…' : tab === 'noon' ? '今天中午場還沒有人上榜<br>12:00～12:03 開場的才算' : '還沒有人上榜，第一名等你';
  if (!rows.length) el.innerHTML = `<p class="none">${none}</p>`;
  else {
    const f = await faces(rows.map(r => r.name)); if (!el.isConnected || kind !== game || key !== tab) return;
    el.innerHTML = rows.map((r, i) => `<div class="rk${i < 3 ? ' top t' + (i + 1) : ''}${r.name === cloud.me ? ' own' : ''}"><i>${i + 1}</i><span class="face"><img loading="lazy" src="${esc(f[r.name])}" alt=""></span><span class="nm">${esc(r.name)}<small>${sheep ? `完美 ${r[key + 'Perfect']} 次` : beast ? `最長 ${r.combo} 連` : grab ? tab === 'wins' ? `共搶到 ${fmt(r.steals)} 個` : `搶贏 ${r.wins} 次` : `最高疊 ${r.stack} 個`}・玩 ${r.plays} 場</small></span><b>${fmt(r[key])}${sheep ? ' 層' : key === 'wins' ? ' 次' : ''}</b></div>`).join('');
    el.querySelectorAll('.face img').forEach(i => { i.onerror = () => { i.onerror = null; i.src = ghostFace; }; });
    el.querySelector('.own')?.scrollIntoView({ block: 'nearest' });
  }
  const p = placeOf(kind, key); $('mineLine').textContent = !token() ? '登入設計需求系統後，成績才會列入排行' : p ? `你目前第 ${p} 名` : loaded ? '你還沒上這個榜' : '';
}
const hall = keep => { if (keep !== true) dropRoom(); hide(); run?.stop(); run = null; $('game').hidden = true; $('hall').hidden = false; };
$('shade').onclick = e => { const gm = e.target.closest('[data-game]'); if (gm) { game = gm.dataset.game; play('tap'); const keep = backTo; nextTab = ''; board(keep); return; } const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; play('tap'); drawBoard(); return; } const k = e.target.closest('[data-act]')?.dataset.act; if (!k) return; play('tap'); ({ claim, start: begin, again, go, solo, invite, make: () => enter(room.create, 'room'), quick: () => enter(room.quick, 'quick'), leave: () => { dropRoom(); introGrab(); }, close: () => hide(), hall: () => hall(), rank: () => { const p = $('panel'), kept = [...p.childNodes]; home = game; board(kept); }, back: () => { if (backTo) game = home; if (backTo) $('panel').replaceChildren(...backTo); else hide(); backTo = null; }, resume: () => { hide(); run.pause(false); } })[k](); };
$('goRain').onclick = intro; $('goSheep').onclick = introSheep; $('goBeast').onclick = introBeast; $('goGrab').onclick = introGrab; $('ram').addEventListener('pointerdown', e => { e.preventDefault(); if (game === 'grab') run?.ult(); }); $('gong').addEventListener('pointerdown', e => { e.preventDefault(); if (game === 'beast') run?.ult(); }); $('rank').onclick = () => { play('tap'); board(null); }; $('pause').onclick = pause;
document.querySelectorAll('.spot:not(.open)').forEach(b => b.onclick = () => { play('tap'); toast(b.dataset.n + ' 準備中，敬請期待'); });
$('snd').onclick = () => { $('snd').classList.toggle('off', !toggle()); play('tap'); }; $('snd').classList.toggle('off', !isOn());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('keydown', e => { if (e.key === 'Escape') pause(); });

call('rain', 'board').then(clock); call('sheep', 'board'); call('grab', 'board'); call('beast', 'board').then(beastSpot);
const bar = document.querySelector('.bar i');
Promise.all([loadArt(p => bar.style.width = 6 + p * 94 + '%'), loadAtlas(me).then(i => { atlas = i; if (i) $('meImg').src = portrait(i); }), document.fonts?.load('900 20px "Noto Serif TC"', '恭喜發財').catch(() => {})])
  .then(() => { $('load').classList.add('off'); const r = room.cleanCode(q.get('room')); if (r) { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]room=[^&]*/, '').replace(/^&/, '?')); enter(() => room.join(r), 'room'); } setTimeout(() => loadSheep().catch(() => {}), 1200); }, () => { document.querySelector('.bar').outerHTML = '<p>圖片載入失敗，請重新整理</p>'; });
