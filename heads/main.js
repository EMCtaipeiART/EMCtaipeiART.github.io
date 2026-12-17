// 頭頭是道：畫面切換、存檔、轉蛋、商店、遊戲幣同步。
import { CHARS, GROUPS, ITEMS, byId, GACHA_PRICE, STARTER_PULLS, DUP_REFUND, SKILL_MAX, LEVEL_MAX, skillText, gaugeOf, expNeed, addExp,
  goldForScore, expForScore, pull, applyPull, freshSave, readSave, boardTypes, weekKey, rng } from './logic.js';
import { Game } from './game.js';
import { ready, facesFor, faceUrl } from './chars.js';
import { play, setSound, unlock } from './audio.js';

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');
const local = /(^|\.)(localhost|127\.0\.0\.1)$/.test(location.hostname);
const query = new URLSearchParams(location.search);

// ---- 深淺色：跟網站左側「深色／淺色」按鈕 ----
const THEME_KEY = 'designRequestThemeV1';
function syncTheme(t) {
  try { t = t || localStorage.getItem(THEME_KEY); } catch (e) {}
  if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
}
addEventListener('storage', e => { if (e.key === THEME_KEY) syncTheme(); });
addEventListener('message', e => { if (e.origin === location.origin && e.data?.type === 'pixelOfficeTheme') syncTheme(e.data.theme); });

// ---- 身分：元宇宙帶進來的 ?me=、或網站登入（本機預覽可用 ?as=） ----
const PEOPLE = CHARS.filter(c => c.group !== '寵物').map(c => c.id);
const match = name => PEOPLE.find(p => p.toLowerCase() === String(name || '').toLowerCase()) || '';
function identify() {
  if (local && match(query.get('as'))) return match(query.get('as'));
  const fromUrl = match(query.get('me')); if (fromUrl) return fromUrl;
  try {
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h && Date.now() - Number(h.at) < 86400000 && match(h.name)) return match(h.name);
    const get = k => localStorage.getItem(k) || sessionStorage.getItem(k) || '';
    if (localStorage.getItem('designRequestEditorLoggedOut') !== '1' && get('designRequestEditorToken'))
      return match(get('designRequestEditorDisplayName')) || match(get('designRequestEditorUser'));
  } catch (e) {}
  return '';
}
const me = identify();
const SAVE_KEY = 'headsSave:' + (me || 'guest');

// ---- 存檔 ----
let save;
try { save = readSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), me); } catch (e) { save = freshSave(me); }
if (save.week !== weekKey()) { save.week = weekKey(); save.weekBest = 0; }
function persist() { save.at = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
persist();

// ---- 遊戲幣：登入者的金幣＝跨遊戲錢包的鏡像（assets/game-gold.js），訪客只存本機 ----
const GG = window.GameGold;
const online = () => Boolean(!local && me && GG?.token());
const wallet = GG && GG.wallet({ game: 'heads', getSave: () => save, send: GG.post, persist: () => { persist(); paintCoins(); },
  onReply: r => { if (r.capped) toast('今天的遊戲幣已領滿，明天再來'); } });
const syncGold = () => { if (online() && wallet) wallet.sync(); };
if (GG) GG.absorb(save);

// ---- 小工具 ----
let toastT = 0;
function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const open = id => { $(id).hidden = false; play('tap'); };
const close = id => { $(id).hidden = true; };
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.modal').hidden = true; paintHome(); }));
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'resultM' && m.id !== 'pauseM') { m.hidden = true; paintHome(); } }));
function spend(n) { if (save.coins < n) return false; save.coins -= n; persist(); paintCoins(); return true; }
function paintCoins() { $('coinN').textContent = fmt(save.coins); }

// ---- 首頁 ----
function paintHero(id, img, name, group, lv, exp, skill, skillLv, text, gauge) {
  const c = byId[id], o = save.owned[id] || { lv: 1, exp: 0, skill: 1 };
  $(img).src = faceUrl(id); $(name).textContent = id; if (group) $(group).textContent = c.group;
  $(lv).textContent = `Lv.${o.lv}`; $(exp).style.width = o.lv >= LEVEL_MAX ? '100%' : `${o.exp / expNeed(o.lv) * 100}%`;
  $(skill).textContent = c.skill.name; $(skillLv).textContent = `技能 Lv.${o.skill}`;
  $(text).textContent = skillText(id, o.skill);
  $(gauge).textContent = `${c.skill.type}型・消 ${gaugeOf(id, o.skill)} 顆 ${id} 可放一次`;
}
function paintHome() {
  paintCoins();
  $('soundB').classList.toggle('off', !save.sound); setSound(save.sound);
  $('bestN').textContent = fmt(save.best); $('weekN').textContent = fmt(save.weekBest);
  $('gachaDot').hidden = !(save.starter > 0 || save.coins >= GACHA_PRICE);
  const main = save.main;
  $('playB').disabled = !main;
  if (main) paintHero(main, 'heroFace', 'heroName', 'heroGroup', 'heroLv', 'heroExp', 'heroSkill', 'heroSkillLv', 'heroSkillText', 'heroGauge');
  else { $('heroFace').src = faceUrl('透明人'); $('heroName').textContent = '還沒有角色'; $('heroGroup').textContent = ''; $('heroSkill').textContent = '先去轉蛋'; $('heroSkillText').textContent = `新手禮：免費轉蛋 ${save.starter} 次`; $('heroGauge').textContent = ''; $('heroLv').textContent = ''; }
  $('who').textContent = me ? (online() ? `${me}・遊戲幣和其他小遊戲共用` : `${me}・登入設計需求系統後，遊戲幣才會存到雲端`) : '訪客模式：進度只存在這台裝置';
}
$('heroFace').addEventListener('click', () => { const i = $('heroFace'); i.classList.remove('boing'); void i.offsetWidth; i.classList.add('boing'); play('pick', 4); });
$('soundB').addEventListener('click', () => { save.sound = !save.sound; setSound(save.sound); persist(); paintHome(); play('tap'); });

// ---- 角色 ----
function paintBox() {
  const owned = Object.keys(save.owned).length;
  $('boxCount').textContent = `已收集 ${owned} / ${CHARS.length} 位・轉到重複的會升技能等級`;
  $('boxGrid').innerHTML = GROUPS.map(g => `<section><h3>${g}</h3><div class="box-row">${CHARS.filter(c => c.group === g).map(c => {
    const o = save.owned[c.id];
    return `<button class="cell${o ? '' : ' locked'}${c.id === save.main ? ' main' : ''}" data-id="${c.id}" type="button"><img src="${faceUrl(c.id)}" alt="">${o ? `<i class="sl">S${o.skill}</i>` : ''}<span>${o ? c.id : '？？？'}</span></button>`;
  }).join('')}</div></section>`).join('');
}
$('boxB').addEventListener('click', () => { paintBox(); open('boxM'); });
$('boxGrid').addEventListener('click', e => {
  const b = e.target.closest('.cell'); if (!b) return;
  const id = b.dataset.id, o = save.owned[id];
  if (!o) { toast('還沒轉到這位，去轉蛋看看'); b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { duration: 350 }); return; }
  paintHero(id, 'cFace', 'cName', 'cGroup', 'cLv', 'cExp', 'cSkill', 'cSkillLv', 'cSkillText', 'cGauge');
  $('cHint').textContent = o.skill < SKILL_MAX ? `再轉到 ${SKILL_MAX - o.skill} 次可練滿技能` : '技能已練滿！';
  $('cMain').disabled = id === save.main; $('cMain').textContent = id === save.main ? '目前的主角' : '設為主角';
  $('cMain').dataset.id = id; open('charM');
});
$('cMain').addEventListener('click', () => { save.main = $('cMain').dataset.id; persist(); close('charM'); paintBox(); paintHome(); play('magic'); toast(`主角換成 ${save.main}`); });

// ---- 轉蛋 ----
const pullRand = rng((Date.now() ^ (Math.random() * 2 ** 32)) >>> 0);
function paintGacha() {
  const free = save.starter > 0;
  $('gachaNote').textContent = free ? `新手禮：還有 ${save.starter} 次免費轉蛋（前 ${STARTER_PULLS} 次保證是新角色）` : `一次 ${fmt(GACHA_PRICE)} 遊戲幣・重複的會升技能，技能滿級改退 ${DUP_REFUND} 遊戲幣`;
  $('pullB').textContent = free ? '免費轉一次！' : `轉一次（${fmt(GACHA_PRICE)}）`;
  $('pullB').disabled = !free && save.coins < GACHA_PRICE;
}
$('gachaB').addEventListener('click', () => { $('reveal').hidden = true; $('machine').hidden = false; $('capsule').hidden = true; paintGacha(); open('gachaM'); });
let pulling = false;
$('pullB').addEventListener('click', async () => {
  if (pulling) return;
  const free = save.starter > 0;
  if (!free && !spend(GACHA_PRICE)) { toast('遊戲幣不夠'); return; }
  if (free) save.starter--;
  pulling = true; unlock();
  const res = applyPull(save, pull(save.owned, pullRand, free)); persist();
  $('pullB').disabled = true; $('reveal').hidden = true; $('machine').hidden = false;
  const m = $('machine'), cap = $('capsule');
  m.classList.add('spin'); play('tap');
  await wait(650); m.classList.remove('spin');
  cap.style.setProperty('--cap', byId[res.id].color); cap.className = 'capsule'; cap.hidden = false; play('bubble');
  await wait(700); cap.classList.add('shake'); await wait(1000); cap.classList.add('open'); play('gacha');
  await wait(380); cap.hidden = true;
  $('rFace').src = faceUrl(res.id); $('rName').textContent = res.id;
  $('rWhat').textContent = res.result === 'new' ? 'NEW！新角色' : res.result === 'skill' ? `技能升級 Lv.${save.owned[res.id].skill}` : `技能已滿，退回 ${DUP_REFUND} 遊戲幣`;
  $('machine').hidden = true; $('reveal').hidden = false;
  pulling = false; paintGacha(); paintCoins(); syncGold();
});
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- 開局道具 ----
function paintItems() {
  $('itemsList').innerHTML = ITEMS.map(it => {
    const on = save.items.includes(it.id), cant = !on && (save.items.length >= 3 || save.coins < it.price + cost());
    return `<button class="item${on ? ' on' : ''}" data-id="${it.id}" type="button"${cant ? ' disabled' : ''}><span class="ico">${{ time: '+5', score: '%', bubble: '泡', four: '4' }[it.id]}</span><span><b>${it.name}</b><small>${it.desc}</small></span><span class="price"><i class="coin-ico"></i>${fmt(it.price)}</span></button>`;
  }).join('');
  $('goB').textContent = cost() ? `出發！（${fmt(cost())}）` : '出發！';
}
const cost = () => save.items.reduce((a, id) => a + (ITEMS.find(i => i.id === id)?.price || 0), 0);
$('itemsList').addEventListener('click', e => {
  const b = e.target.closest('.item'); if (!b || b.disabled) return;
  const id = b.dataset.id; save.items = save.items.includes(id) ? save.items.filter(x => x !== id) : [...save.items, id];
  play('tap'); paintItems();
});
$('playB').addEventListener('click', () => { if (!save.main) return; unlock(); save.items = save.items.filter(id => true); while (cost() > save.coins) save.items.pop(); paintItems(); open('itemsM'); });
$('goB').addEventListener('click', () => {
  const c = cost(); if (c && !spend(c)) { toast('遊戲幣不夠'); return; }
  const items = [...save.items]; save.items = []; persist();
  close('itemsM'); startGame(items);
});

// ---- 遊戲 ----
let game = null, lastItems = [];
function startGame(items) {
  lastItems = items;
  $('home').hidden = true; $('play').hidden = false;
  const o = save.owned[save.main];
  const types = boardTypes(save, Math.random, items.includes('four'));
  const levels = Object.fromEntries(Object.entries(save.owned).map(([id, v]) => [id, v.lv]));
  $('skillFace').src = faceUrl(save.main);
  game?.destroy();
  game = new Game({ canvas: $('cv'), types, main: save.main, skillLv: o.skill, levels, faces: facesFor(types), items, sound: play,
    onHud: hud, onEnd: end, onCutin: cutin });
  const guests = types.filter(t => !save.owned[t] && byId[t]);
  $('statusTip').textContent = guests.length ? `客串：${guests.join('、')}（收集到就能當主角）` : `盤面：${types.join('、')}`;
}
let lastCombo = 0;
function hud(s) {
  $('scoreN').textContent = fmt(s.score);
  const t = $('timer'); $('timerN').textContent = Math.ceil(s.time); $('timerFill').style.width = `${Math.min(100, s.time / s.total * 100)}%`;
  t.classList.toggle('low', s.time <= 10); t.classList.toggle('frozen', s.frozen);
  $('feverFill').style.width = `${Math.min(100, s.feverGauge / 120 * 100)}%`;
  $('feverBar').classList.toggle('on', s.fever > 0); $('board').classList.toggle('fever', s.fever > 0);
  $('skillRing').style.strokeDashoffset = 276.5 * (1 - Math.min(1, s.gauge / s.need));
  $('skillB').classList.toggle('ready', s.ready);
  const tip = $('aimTip');
  if (s.aim) { tip.hidden = false; tip.textContent = s.aim.kind === 'taps' ? `點盤面！還有 ${s.aim.taps} 次` : '點一下要消除的位置'; } else tip.hidden = true;
  const cb = $('comboN');
  if (s.combo !== lastCombo) { cb.textContent = s.combo >= 2 ? `${s.combo} Combo` : ''; cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); lastCombo = s.combo; }
  if (s.phase === 'play') $('statusTip').textContent = s.boost ? '分數加倍中！' : s.wild ? '任兩種頭都能連！' : s.frozen ? '時間停止中' : s.ready ? '技能好了，按右邊大頭！' : `再消 ${Math.max(0, s.need - s.gauge)} 顆 ${save.main} 就能放技能`;
  else $('statusTip').textContent = '下班結算中…';
}
function cutin(id, name) {
  const c = $('cutin'); $('cutFace').src = faceUrl(id); $('cutName').textContent = name;
  c.hidden = false; const band = c.firstElementChild; band.style.animation = 'none'; void band.offsetWidth; band.style.animation = '';
  setTimeout(() => { c.hidden = true; }, 900);
}
$('skillB').addEventListener('click', () => { if (game?.useSkill()) play('skill'); });
addEventListener('keydown', e => {
  if ($('play').hidden || !game) return;
  if (e.code === 'Space') { e.preventDefault(); game.useSkill(); }
  if (e.code === 'Escape') togglePause(true);
});
function togglePause(p) { if (!game || game.phase === 'done') return; game.paused = p; $('pauseM').hidden = !p; }
$('pauseB').addEventListener('click', () => togglePause(true));
$('resumeB').addEventListener('click', () => togglePause(false));
$('quitB').addEventListener('click', () => { game?.destroy(); game = null; $('pauseM').hidden = true; backHome(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.phase === 'play') togglePause(true); });

function end(r) {
  const o = save.owned[save.main];
  const gold = goldForScore(r.score) + r.bonusCoins;
  const gain = Math.round(expForScore(r.score) * r.expMult);
  const before = o.lv, next = addExp(o.lv, o.exp, gain); o.lv = next.lv; o.exp = next.exp;
  save.coins += gold;
  const best = r.score > save.best; save.best = Math.max(save.best, r.score);
  if (save.week !== weekKey()) { save.week = weekKey(); save.weekBest = 0; }
  save.weekBest = Math.max(save.weekBest, r.score);
  const st = save.stats; st.games++; st.total += r.score; st.longest = Math.max(st.longest, r.longest); st.skills += r.skills; st.fevers += r.fevers;
  persist(); syncGold();
  $('rBest').hidden = !best; $('rMain').src = faceUrl(save.main); $('rMainName').textContent = save.main;
  $('rLv').textContent = `Lv.${o.lv}`; $('rExp').style.width = '0';
  $('rUp').textContent = next.up ? `升級！Lv.${before} → Lv.${o.lv}` : `經驗 +${gain}`;
  $('rList').innerHTML = [['最長連線', r.longest], ['技能', r.skills + ' 次'], ['Fever', r.fevers + ' 次'], ['最高連擊', r.maxCombo]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
  $('rCoin').textContent = fmt(gold);
  $('resultM').hidden = false;
  countUp($('rScore'), r.score);
  setTimeout(() => { $('rExp').style.width = o.lv >= LEVEL_MAX ? '100%' : `${o.exp / expNeed(o.lv) * 100}%`; }, 300);
  if (best) play('gacha');
}
function countUp(el, to) {
  const t0 = performance.now(), dur = 900;
  const f = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function backHome() { $('resultM').hidden = true; $('play').hidden = true; $('home').hidden = false; paintHome(); }
$('homeB').addEventListener('click', () => { game?.destroy(); game = null; backHome(); });
$('againB').addEventListener('click', () => {
  $('resultM').hidden = true; game?.destroy(); game = null;
  save.items = lastItems.filter(id => true); while (cost() > save.coins) save.items.pop(); persist(); paintItems();
  $('play').hidden = true; $('home').hidden = false; paintHome(); open('itemsM');
});
const embedded = query.has('embed') && parent !== window;
$('exitB').addEventListener('click', e => { if (embedded) { e.preventDefault(); parent.postMessage({ type: 'expeditionExit' }, location.origin); return; } if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } });

// ---- 開始 ----
paintHome();
ready.then(() => {
  paintHome();
  if (save.starter > 0 && (!save.main || save.starter === STARTER_PULLS)) { $('reveal').hidden = true; $('machine').hidden = false; paintGacha(); open('gachaM'); toast(`歡迎！新手禮送你 ${save.starter} 次免費轉蛋`); }
  else if (save.starter > 0) toast(`還有 ${save.starter} 次免費轉蛋`);
  syncGold();
});
// 測試用：本機可以從主控台看狀態
if (local) window.__heads = { get save() { return save; }, get game() { return game; } };
