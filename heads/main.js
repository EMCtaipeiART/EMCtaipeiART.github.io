// 頭頭是道：畫面切換、存檔、轉蛋、商店、遊戲幣同步。
import { CHARS, setGone, isGone, roster, liveOwned, settleMain, compensateGone, greetNew,  GROUPS, ITEMS, byId, GACHA_PRICE, STARTER_PULLS, DUP_REFUND, SKILL_MAX, LEVEL_MAX, skillText, gaugeOf, expNeed, addExp,
  goldForScore, expForScore, levelMult, pull, applyPull, dayKey, dailyFor, freshDaily, dailyAfterGame, DAILY_BONUS, ticketsLeft, freshSave, readSave, mergeSave, cloudPart, boardTypes, weekKey, rng,
  STAGES, DIFFS, ATTACKS, monsterFor, stageOpen, stageCleared, stageReward, winStage, nextStage, diffOf, CLASSIC,
  CHAPTERS, CHAPTERS_OPEN, STAGE_OPEN, STAGE_TOTAL, chapterOf, TRAITS, PALS, BOND, BOND_MAX, bondLv, bondGain, bondText, palNeed, palOf, DUO_TEXT } from './logic.js?v=11';
import { Game } from './game.js?v=36';
import { bit } from './acts.js?v=10';
import { monsterUrl, monstersReady, tinted } from './monsters.js?v=13';
import { ready, newcomers, facesFor, faceUrl, personUrl, heroImage } from './chars.js?v=15';
import { play, setAudio, unlock, music, pauseMusic } from './audio.js?v=9';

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
      return match(get('designRequestEditorDisplayName')) || match(get('designRequestEditorUser')) || get('designRequestEditorUser').slice(0, 12);   // 還沒有角色的同事也用自己的名字存進度
  } catch (e) {}
  // 隔天元宇宙帶來的身分過期、或直接開網址時：沿用上次在這台裝置認出的人，存檔才不會變成訪客
  try { return match(localStorage.getItem('headsLastMe')); } catch (e) { return ''; }
}
const me = identify();
try { if (me) localStorage.setItem('headsLastMe', me); } catch (e) {}
const SAVE_KEY = 'headsSave:' + (me || 'guest');

// ---- 存檔 ----
let save;
try { save = readSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), me); } catch (e) { save = freshSave(me); }
// 認領這台裝置上的訪客存檔（以前沒認出身分時玩的進度），合併後不會重複加
if (me) try {
  const g = JSON.parse(localStorage.getItem('headsSave:guest') || 'null');
  if (g && g.v === save.v && Object.keys(g.owned || {}).length) { const c = save.coins; save = mergeSave(save, g, me); save.coins = Math.max(c, Number(g.coins) || 0); }
} catch (e) {}
if (save.week !== weekKey()) { save.week = weekKey(); save.weekBest = 0; save.sweekBest = 0; }
let cloudT = 0;
// at＝主角／音效最後一次「真的被改」的時間（2026-12-22 修：以前每次存檔都更新，打開舊裝置就會用舊主角蓋掉別台的選擇）
let prefWas = save.main + '|' + save.sound + '|' + save.pal;
function persist() { const pref = save.main + '|' + save.sound + '|' + save.pal; if (pref !== prefWas) { prefWas = pref; save.at = Date.now(); } try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} clearTimeout(cloudT); cloudT = setTimeout(cloudSync, 1500); }
// ---- 雲端存檔（登入的人）：角色收藏、等級、技能、免費轉蛋次數、最高分；伺服器只增不減，換裝置或清掉瀏覽器資料也找得回來 ----
/** 套用離職名單：從收藏、轉蛋、盤面下架，收集過的人補轉蛋券。正在玩時先不動，局末存檔同步時再套 */
function applyLeft(left) {
  if (!Array.isArray(left) || game) return;
  try { localStorage.setItem('headsLeft', JSON.stringify(left)); } catch (e) {}
  setGone(left); settleMain(save, me);
  const got = compensateGone(save); prefWas = save.main + '|' + save.sound + '|' + save.pal;
  if (got.length) { persist(); toast(`${got.map(g => g.id).join('、')}已下架，補你 ${got.reduce((a, g) => a + g.n, 0)} 張轉蛋券`); }
  paintHome();
}
let cloudBusy = false, cloudAgain = false;
async function cloudSync() {
  if (!online()) return;
  if (cloudBusy) { cloudAgain = true; return; }   // 上傳中又有新進度：這次傳完再傳一次，免得新轉到的角色只留在這台
  cloudBusy = true; cloudAgain = false;
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store',
      body: JSON.stringify({ action: 'headsSave', op: 'sync', save: cloudPart(save), token: GG.token() }) });
    const j = await r.json();
    if (j.ok && j.save) {
      const before = JSON.stringify(cloudPart(save)), coins = save.coins, gold = save.gold;
      save = mergeSave(save, j.save, me); save.coins = coins; if (gold) save.gold = gold; prefWas = save.main + '|' + save.sound + '|' + save.pal;
      if (JSON.stringify(cloudPart(save)) !== before) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} if (!game) paintHome?.(); }
      applyLeft(j.left); synced = true; greet();
    }
    if (cloudFail !== !j.ok) { cloudFail = !j.ok; if (!game) paintHome?.(); }
  } catch (e) {} finally { cloudBusy = false; if (cloudAgain) setTimeout(cloudSync, 300); }
}
let cloudFail = false, synced = false, known = false;
/** 新夥伴登場：有人剛做好角色就介紹一次、送一張轉蛋券。等名單載好、登入的人等雲端存檔合併完（不會重複送），而且首頁沒有別的視窗才跳 */
function greet() {
  if (game || !known || (online() && !synced)) return;
  const rookie = save.starter > 0 && !save.stats.games;   // 全新玩家：不跳視窗，只把現有的新同事記成認識（開場的新手轉蛋視窗開著也要記）
  if (!rookie && [...document.querySelectorAll('#app .modal')].some(m => !m.hidden)) return;
  const was = Object.keys(save.met).length, list = greetNew(save, me);
  if (Object.keys(save.met).length !== was) persist();   // 沒有新人就不存，免得同步一直觸發
  if (!list.length) return;
  $('hiFaces').innerHTML = list.slice(0, 3).map(id => `<figure><img src="${faceUrl(id)}" alt=""><figcaption>${esc(id)}</figcaption></figure>`).join('');
  $('hiText').textContent = list.length > 3 ? `還有 ${list.length - 3} 位也加入了，快去轉蛋認識大家。` : list.map(id => list.length > 1 ? `${id}：${byId[id].skill.name}` : `${byId[id].skill.name}，${skillText(id, 1)}`).join('\n');
  $('hiTix').textContent = `送你 ${list.length} 張免費轉蛋券`;
  paintHome(); open('hiM');
}
// 切回這個分頁／App 時再拉一次雲端（手機常常整天開著舊分頁，別台轉到的角色要馬上看得到）
// 遊戲幣（在別款遊戲賺花的）與排名也一起更新；停在首頁時排名每 60 秒讀一次，分頁在背景或正在玩時不讀
const comeBack = () => { cloudSync(); syncGold(); if (!game) loadRank(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) comeBack(); });
addEventListener('pageshow', e => { if (e.persisted) comeBack(); });
setInterval(() => { if (!document.hidden && !game) loadRank(); }, 60000);

// ---- 遊戲幣：登入者的金幣＝跨遊戲錢包的鏡像（assets/game-gold.js），訪客只存本機 ----
const GG = window.GameGold;
const online = () => Boolean(!local && me && GG?.token());
const wallet = GG && GG.wallet({ game: 'heads', getSave: () => save, send: GG.post, persist: () => { persist(); paintCoins(); if (!pulling && !$('gachaM').hidden) paintGacha(); },
  onReply: r => { if (r.capped) toast('今天的遊戲幣已領滿，明天再來'); } });
const syncGold = () => { if (online() && wallet) wallet.sync(); };
if (GG) GG.absorb(save);
persist();

// ---- 小工具 ----
let toastT = 0;
function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const open = id => { $(id).hidden = false; play('tap'); };
const close = id => { $(id).hidden = true; };
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.modal').hidden = true; paintHome(); }));
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'resultM' && m.id !== 'pauseM') { m.hidden = true; paintHome(); } }));
function spend(n) { if (save.coins < n) return false; save.coins -= n; persist(); paintCoins(); return true; }
function paintCoins() { $('coinN').textContent = fmt(save.coins); $('gachaDot').hidden = !(save.starter > 0 || save.coins >= GACHA_PRICE); }

// ---- 首頁 ----
function paintHome() {
  paintCoins();
  const cl = mode === 'classic';
  $('bestN').textContent = fmt(cl ? save.best : save.sbest || 0); $('weekN').textContent = fmt(cl ? save.weekBest : save.sweekBest || 0);
  $('bestL').textContent = cl ? '經典最高分' : '闖關最高分';
  document.querySelectorAll('#modeTabs [data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-selected', b.dataset.mode === mode); });
  $('home').dataset.mode = mode;
  const main = save.main, o = save.owned[main];
  $('playB').disabled = !main;
  $('playL').textContent = '開始遊戲';
  $('playStage').textContent = cl ? '經典・60 秒' : `第 ${pick.stage} 關・${diffOf(pick.diff).name}`;
  $('heroFace').src = faceUrl(main || '透明人');
  $('heroName').textContent = main || '還沒有角色';
  $('heroLv').textContent = o ? `Lv.${o.lv}` : '';
  $('heroExp').style.width = !o ? '0' : o.lv >= LEVEL_MAX ? '100%' : `${o.exp / expNeed(o.lv) * 100}%`;
  $('heroSkill').textContent = main ? byId[main].skill.name : '先去轉蛋';
  $('heroSkillLv').textContent = o ? `技能 Lv.${o.skill}` : `免費轉蛋 ${save.starter} 次`;
  paintRank(); paintDaily(); paintDuoStrip();
  $('who').textContent = me ? (!online() ? `${me}・這台裝置還沒登入設計需求系統，角色和遊戲幣不會跟其他裝置同步` : cloudFail ? `${me}・登入已過期，請重新登入設計需求系統才能同步角色` : `${me}・角色與遊戲幣跟其他裝置同步`) : '訪客模式：進度只存在這台裝置';
}
$('meStrip').addEventListener('click', () => { if (!save.main) { $('gachaB').click(); return; } paintBox(save.main); open('boxM'); });

// ---- 每週排名（Worker headsRank；所有人讀得到，登入的人送成績）----
const API = 'https://machi-design-api.machi-chen.workers.dev/api';
// 2026-12-20 Machi：首頁分「經典模式」與「闖關模式」，各有自己的每週排名（Worker 用 mode:'stage' 分開記）
let mode = (() => { try { const m = localStorage.getItem('headsMode'); if (m === 'classic' || m === 'stage') return m; const p = JSON.parse(localStorage.getItem('headsStagePick') || 'null'); if (p?.diff === CLASSIC) return 'classic'; } catch (e) {} return 'stage'; })();
const rankBox = { classic: null, stage: null };
let ranks = null;
async function loadRank(body = {}, m = mode) {
  if (local) return;
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'headsRank', ...body, mode: m }), cache: 'no-store' });
    const j = await r.json(); if (j?.ok && !online()) applyLeft(j.left);   // 有登入的人等雲端存檔合併完再補（cloudSync）
    if (j?.ok) { rankBox[m] = j.ranks || []; if (m === mode) { ranks = rankBox[m]; paintRank(); } }
  } catch (e) {}
}
function setMode(m) {
  if (m === mode) return; mode = m; try { localStorage.setItem('headsMode', m); } catch (e) {}
  ranks = rankBox[m]; paintHome(); loadRank();   // 先畫上次讀到的，再換成最新的
}
$('modeTabs').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) { setMode(b.dataset.mode); play('tap'); } });
let rankHtml = '';
/** 內容沒變就不重畫，定時更新時名單才不會一直重跳動畫 */
function setRankList(html) { if (html !== rankHtml) $('rankList').innerHTML = rankHtml = html; }
function paintRank() {
  const d = new Date(Date.now() + 8 * 3600_000), left = 7 - (d.getUTCDay() + 6) % 7;
  $('rankLeft').textContent = `剩 ${left} 天`;
  $('rankTitle').textContent = mode === 'classic' ? '經典・本週排名' : '闖關・本週排名';
  let list = ranks ? ranks.slice() : [];
  // 自己的本週成績（還沒上傳或本機預覽）也放進去比
  const wk = (mode === 'classic' ? save.weekBest : save.sweekBest) || 0;
  if (me && wk > 0 && !list.some(r => r.name === me)) list.push({ name: me, score: wk, main: save.main });
  if (me) list = list.map(r => r.name === me && wk > r.score ? { ...r, score: wk, main: save.main } : r);
  list.sort((a, b) => b.score - a.score);
  if (!list.length) { setRankList(`<li class="rank-empty">${ranks || local ? '本週還沒有人上榜<br>玩一局搶第一！' : '讀取排名中…'}</li>`); return; }
  setRankList(list.slice(0, 30).map((r, i) => `<li class="${r.name === me ? 'me' : ''}" data-who="${esc(r.name)}" role="button" tabindex="0" style="animation-delay:${i * 40}ms"><span class="no">${i + 1}</span><img src="${personUrl(r.name)}" alt=""><span class="nm"><b>${esc(r.name)}</b>${byId[r.main] ? `<small class="rk-main"><img src="${faceUrl(r.main)}" alt="">${esc(r.main)}</small>` : ''}</span><span class="sc">${fmt(r.score)}</span></li>`).join(''));
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// ---- 設定（音效／音樂音量與開關，存在這台裝置 localStorage headsAudio）----
let aud = (() => { try { const a = JSON.parse(localStorage.getItem('headsAudio')); if (a && typeof a === 'object') return { sfx: 1, mus: 1, sfxOn: true, musOn: true, ...a }; } catch (e) {} const on = save.sound !== false; return { sfx: 1, mus: 1, sfxOn: on, musOn: on }; })();
function applyAudio(store) {
  setAudio(aud); if (store) try { localStorage.setItem('headsAudio', JSON.stringify(aud)); } catch (e) {}
  for (const k of ['sfx', 'mus']) {
    const on = aud[k + 'On'], v = Math.round(aud[k] * 100);
    $(k + 'R').value = v; $(k + 'R').disabled = !on; $(k + 'R').style.setProperty('--v', v + '%');
    $(k + 'V').textContent = on ? v : '關'; $(k + 'T').classList.toggle('on', on); $(k + 'T').setAttribute('aria-checked', on);
    $(k + 'R').closest('.set-row').classList.toggle('off', !on);
  }
  $('setB').classList.toggle('off', !aud.sfxOn && !aud.musOn);
}
applyAudio(false);
$('setB').addEventListener('click', () => { open('setM'); applyAudio(false); });
$('pauseSetB').addEventListener('click', () => { open('setM'); applyAudio(false); });
for (const k of ['sfx', 'mus']) {
  $(k + 'R').addEventListener('input', e => { aud[k] = e.target.value / 100; applyAudio(true); });
  $(k + 'R').addEventListener('change', () => { if (k === 'sfx') play('tap'); });
  $(k + 'T').addEventListener('click', () => { aud[k + 'On'] = !aud[k + 'On']; applyAudio(true); play('tap'); });
}

// ---- 收藏：上方是選到的角色（大圖、等級、技能），下方是全部角色格子 ----
let sel = '';
function paintBox(pick) {
  sel = pick || sel || save.main; if (!sel || isGone(sel)) sel = roster()[0].id;
  const owned = liveOwned(save).length, c = byId[sel], o = save.owned[sel];
  $('boxCount').textContent = `已收集 ${owned} / ${roster().length} 位・轉到重複的會升技能等級`;
  $('cFace').src = faceUrl(sel); $('cFace').style.filter = o ? '' : 'brightness(0) opacity(.3)';
  $('cName').textContent = o ? sel : '？？？';
  $('cLv').textContent = o ? `Lv.${o.lv}` : 'Lv.-'; $('cExp').style.width = !o ? '0' : o.lv >= LEVEL_MAX ? '100%' : `${o.exp / expNeed(o.lv) * 100}%`;
  const sk = o?.skill || 1;
  $('cSkill').textContent = c.skill.name; $('cSkillLv').textContent = `技能 Lv.${sk}`;
  $('cPips').innerHTML = Array.from({ length: SKILL_MAX }, (_, i) => `<i class="${i < sk && o ? 'on' : ''}"></i>`).join('');
  $('cSkillText').textContent = skillText(sel, sk);
  $('cGauge').textContent = `${c.skill.type}型・消 ${gaugeOf(sel, sk)} 顆可放一次`;
  $('cHint').textContent = !o ? '還沒轉到這位，去轉蛋看看' : o.skill < SKILL_MAX ? `再轉到 ${SKILL_MAX - o.skill} 次可練滿技能` : '技能已練滿！';
  const P = PALS[sel]; $('cPal').hidden = !P;
  if (P) { const n = save.bond[sel] || 0, lv = bondLv(n); $('cPal').innerHTML = `<b>闖關夥伴・${P.role}</b>${hearts(lv)}<small>${bondLeft(n)}</small><p>${P.text[0]}<br><span class="${lv >= 2 ? '' : 'lock'}">2 級：合體技，和主角技能一起放</span><br><span class="${lv >= 3 ? '' : 'lock'}">3 級：${P.text[1]}</span></p>`; }
  $('cMain').disabled = !o || sel === save.main; $('cMain').textContent = sel === save.main ? '目前的主角' : o ? '設為主角' : '還沒收集到';
  $('boxGrid').innerHTML = `<div class="box-row">${roster().map(c => {
    const o = save.owned[c.id];
    return `<button class="cell${o ? '' : ' locked'}${c.id === save.main ? ' main' : ''}${c.id === sel ? ' sel' : ''}" data-id="${c.id}" type="button"><img src="${faceUrl(c.id)}" alt="">${o ? `<i class="sl">Lv${o.lv}</i>` : ''}<span>${o ? c.id : '？？？'}</span></button>`;
  }).join('')}</div>`;
}
$('boxB').addEventListener('click', () => { paintBox(save.main); open('boxM'); });
$('boxGrid').addEventListener('click', e => {
  const b = e.target.closest('.cell'); if (!b) return;
  const top = $('boxGrid').scrollTop; paintBox(b.dataset.id); $('boxGrid').scrollTop = top; play('pick', 2);
  const f = $('cFace'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = '';
});
$('cMain').addEventListener('click', () => { save.main = sel; persist(); paintBox(); paintHome(); play('magic'); toast(`主角換成 ${save.main}`); });

// ---- 點排名看個人數據（Worker headsRank op:profile；自己用本機存檔補最新）----
const profCache = {};
async function openProfile(who) {
  open('profM'); paintProfile(who, profCache[who] || null, !profCache[who]);
  if (local) { paintProfile(who, null, false); return; }
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'headsRank', op: 'profile', name: who, mode }), cache: 'no-store' });
    const j = await r.json(); if (j?.ok && j.profile) { profCache[who] = j.profile; if (!$('profM').hidden && $('profM').dataset.who === who) paintProfile(who, j.profile, false); }
  } catch (e) { paintProfile(who, null, false); }
}
function paintProfile(who, p, loading) {
  const m = $('profM'); m.dataset.who = who;
  const mine = who === me;
  p = { ...(p || {}) }; p.stats = { ...(p.stats || {}) };
  // 經典模式的數字在最上層（舊版 Worker 也這樣回），闖關模式在 p.stage
  const C = { best: p.best, bestRank: p.bestRank, players: p.players, weekScore: p.weekScore, weekRank: p.weekRank, weekPlayers: p.weekPlayers };
  const S = { ...(p.stage || {}) }; S.cleared = Array.isArray(S.cleared) ? S.cleared : [0, 0, 0];
  if (mine) {   // 自己：本機存檔可能比雲端新
    C.best = Math.max(C.best || 0, save.best); C.weekScore = Math.max(C.weekScore || 0, save.weekBest || 0);
    S.best = Math.max(S.best || 0, save.sbest || 0); S.weekScore = Math.max(S.weekScore || 0, save.sweekBest || 0);
    S.cleared = [1, 2, 3].map((lv, i) => Math.max(S.cleared[i] || 0, Object.values(save.stages || {}).filter(v => v >= lv).length));
    p.owned = liveOwned(save).length;
    for (const k of ['games', 'longest', 'topCombo', 'topSkills', 'topFevers']) p.stats[k] = Math.max(p.stats[k] || 0, save.stats?.[k] || 0);
    p.main = save.main || p.main; p.mainLv = save.owned[save.main]?.lv || p.mainLv;
  }
  // 目前分頁的名次用首頁排名表補
  const cur = mode === 'classic' ? C : S, rk = (ranks || []).find(r => r.name === who);
  const sorted = [...$('rankList').querySelectorAll('li[data-who]')].map(li => li.dataset.who);
  if (!cur.weekRank && sorted.includes(who)) { cur.weekRank = sorted.indexOf(who) + 1; cur.weekPlayers = cur.weekPlayers || sorted.length; }
  cur.weekScore = Math.max(cur.weekScore || 0, rk?.score || 0); p.main = p.main || rk?.main || '';
  const main = byId[p.main] && !isGone(p.main) ? p.main : '';
  $('pfFace').src = personUrl(who);
  $('pfName').textContent = who;
  $('pfMain').innerHTML = main ? `<img src="${faceUrl(main)}" alt="">主角 ${esc(main)}${p.mainLv ? ` Lv.${p.mainLv}` : ''}` : '';
  const dash = loading ? '…' : '—', n = v => v ? fmt(v) : dash;
  const block = (k, x, title) => `<section class="pf-mode ${k}${k === mode ? ' cur' : ''}"><h3>${title}</h3><div class="pf-ranks">
    <div class="pf-rank wk"><small>本週名次</small><b class="num3d">${x.weekRank || dash}</b><span>${x.weekRank ? `共 ${x.weekPlayers || '?'} 人・${fmt(x.weekScore)} 分` : x.weekScore ? `本週 ${fmt(x.weekScore)} 分` : '本週還沒上榜'}</span></div>
    <div class="pf-rank all"><small>歷史最高分</small><b class="num3d gold">${n(x.best)}</b><span>${x.bestRank ? `全站第 ${x.bestRank} 名` : loading ? '讀取中…' : ''}</span></div></div>
    ${k === 'stage' ? `<ul class="pf-clear">${DIFFS.map((d, i) => `<li class="${d.id}"><small>${d.name}</small><b>${x.cleared[i] || 0}</b><span>/ ${STAGE_OPEN}</span></li>`).join('')}</ul>` : ''}</section>`;
  const blocks = { classic: block('classic', C, '經典模式'), stage: block('stage', S, '闖關模式') };
  $('pfRanks').innerHTML = mode === 'classic' ? blocks.classic + blocks.stage : blocks.stage + blocks.classic;
  const st = p.stats, times = v => v ? fmt(v) + ' 次' : dash;
  // 除了局數，其餘都是單局最高（累計的 total／skills／fevers 只留在存檔、不顯示）；收集總數不算離職同仁
  const cells = [['遊玩局數', n(st.games)], ['最高連擊', n(st.topCombo)], ['最長連線', st.longest ? st.longest + ' 顆' : dash], ['單局技能', times(st.topSkills)], ['單局 Fever', times(st.topFevers)], ['收集角色', p.owned ? `${p.owned} / ${roster().length}` : dash]];
  $('pfStats').innerHTML = cells.map(([k, v]) => `<li><small>${k}</small><b>${v}</b></li>`).join('');
  $('pfNote').textContent = !loading && !p.cloud && !mine ? '這位同事還沒有雲端存檔，只顯示本週成績。' : '';
}
$('rankList').addEventListener('click', e => { const li = e.target.closest('li[data-who]'); if (li) openProfile(li.dataset.who); });
$('rankList').addEventListener('keydown', e => { const li = e.target.closest('li[data-who]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openProfile(li.dataset.who); } });

// ---- 每日任務 ----
function daily() { const day = dayKey(); if (save.daily?.day !== day) save.daily = freshDaily(day); return save.daily; }
const missions = () => dailyFor(dayKey(), me || 'guest');
const doneOf = m => (daily().prog[m.id] || 0) >= m.need;
function dailyDone() { return missions().filter(doneOf).length; }
function dailyClaimable() { const d = daily(), ms = missions(); return ms.some(m => doneOf(m) && !d.claimed.includes(m.id)) || (!d.bonus && ms.every(m => d.claimed.includes(m.id))); }
const TASK_ICO = { games: 'games', scoreSum: 'score', clear: 'clear', bigLink: 'big', fever: 'fever', skill: 'skill', bubble: 'bubble', links: 'links' };
const taskIco = id => `ui/i-${TASK_ICO[id] || 'games'}.webp?v=6`;
function paintDaily() {
  const d = daily(), ms = missions();
  $('dailyPips').innerHTML = ms.map(m => `<i class="${d.claimed.includes(m.id) ? 'got' : doneOf(m) ? 'done' : ''}"></i>`).join('') + `<i class="chest${d.bonus ? ' got' : ''}"></i>`;
  const left = ms.filter(m => !doneOf(m)).length;
  $('dailyTip').textContent = d.bonus ? '今天全部完成！' : dailyClaimable() ? '有獎勵可以領！' : `還有 ${left} 個任務`;
  $('dailyDot').hidden = !dailyClaimable(); $('dailyB').classList.toggle('ready', dailyClaimable());
  if ($('dailyM').hidden) return;
  const now = new Date(Date.now() + 8 * 3600_000), h = 23 - now.getUTCHours(), mi = 59 - now.getUTCMinutes();
  $('dailyReset').textContent = `每天 00:00 換新任務・還剩 ${h} 小時 ${mi} 分`;
  $('dailyList').innerHTML = ms.map(m => {
    const v = Math.min(m.need, d.prog[m.id] || 0), got = d.claimed.includes(m.id), ok = v >= m.need;
    return `<li class="${got ? 'got' : ok ? 'done' : ''}"><img class="dm-ico" src="${taskIco(m.id)}" alt=""><div class="dm-txt"><b>${m.text}</b><span class="meter"><i style="width:${v / m.need * 100}%"></i></span><small>${fmt(v)} / ${fmt(m.need)}</small></div>
      <button class="fat ${ok && !got ? 'yb' : 'side'} dm-claim" data-claim="${m.id}" type="button"${ok && !got ? '' : ' disabled'}>${got ? '已領取' : ok ? '領取' : `<i class="coin-ico"></i>${fmt(m.coin)}`}</button></li>`;
  }).join('');
  const all = ms.every(m => d.claimed.includes(m.id));
  $('dailyBonus').className = `daily-bonus${d.bonus ? ' got' : all ? ' ready' : ''}`;
  $('dailyBonus').innerHTML = `<span class="db-chest"></span><div><b>全部完成大獎</b><small>轉蛋券 ×${DAILY_BONUS.tickets}＋<i class="coin-ico"></i>${fmt(DAILY_BONUS.coin)}</small></div>
    <button class="fat ${all && !d.bonus ? 'yb' : 'side'}" data-claim="bonus" type="button"${all && !d.bonus ? '' : ' disabled'}>${d.bonus ? '已領取' : all ? '開寶箱！' : `${d.claimed.length}/3`}</button>`;
}
function claimDaily(id) {
  const d = daily(), ms = missions();
  if (id === 'bonus') {
    if (d.bonus || !ms.every(m => d.claimed.includes(m.id))) return;
    d.bonus = true; save.coins += DAILY_BONUS.coin; save.tix.got += DAILY_BONUS.tickets;
    play('gacha'); toast(`大獎入袋！轉蛋券 +${DAILY_BONUS.tickets}、遊戲幣 +${fmt(DAILY_BONUS.coin)}`); navigator.vibrate?.([30, 50, 30, 50, 60]);
  } else {
    const m = ms.find(x => x.id === id); if (!m || !doneOf(m) || d.claimed.includes(id)) return;
    d.claimed.push(id); save.coins += m.coin; play('card'); toast(`遊戲幣 +${fmt(m.coin)}`);
  }
  persist(); syncGold(); paintCoins(); paintDaily();
  const btn = document.querySelector(`[data-claim="${id}"]`); btn?.closest('li,.daily-bonus')?.classList.add('pop');
}
$('dailyB').addEventListener('click', () => { open('dailyM'); paintDaily(); });
$('dailyM').addEventListener('click', e => { const b = e.target.closest('[data-claim]'); if (b && !b.disabled) claimDaily(b.dataset.claim); });

// ---- 轉蛋 ----
// 演出等級：新角色＝金色彩虹（彩帶＋NEW!）、技能升級＝藍色、技能已滿退幣＝白色
const pullRand = rng((Date.now() ^ (Math.random() * 2 ** 32)) >>> 0);
let pulling = false;
const TIER = { new: 'gold', skill: 'blue', refund: 'plain' };
const CAP_COLORS = ['#ff8fb1', '#ffd166', '#6fd3ff', '#7be39a', '#c99bff', '#ff9f80', '#9ad0ff', '#ffb3e6', '#a8f0c8'];
$('globe').innerHTML = CAP_COLORS.map((c, i) => `<i style="--c:${c};--x:${[14, 56, 98, 30, 74, 116, 44, 88, 62][i]}px;--y:${[102, 112, 100, 62, 70, 58, 24, 26, 140][i]}px;--r:${i * 47}deg"></i>`).join('');
function paintGacha() {
  const free = save.starter > 0;
  $('gachaNote').textContent = free ? `新手禮：還有 ${save.starter} 次免費轉蛋（前 ${STARTER_PULLS} 次保證是新角色）` : `一次 ${fmt(GACHA_PRICE)} 遊戲幣・重複的會升技能，技能滿級改退 ${DUP_REFUND} 遊戲幣`;
  const tk = ticketsLeft(save);
  $('pullB').innerHTML = free ? '免費轉一次！' : tk ? `用轉蛋券<small>剩 ${tk} 張</small>` : `轉一次<small><i class="coin-ico"></i>${fmt(GACHA_PRICE)}</small>`;
  $('pullB').disabled = pulling || (!free && !tk && save.coins < GACHA_PRICE);
  $('pull10B').hidden = free; $('pull10B').innerHTML = `十連轉<small><i class="coin-ico"></i>${fmt(GACHA_PRICE * 10)}</small>`;
  $('pull10B').disabled = pulling || save.coins < GACHA_PRICE * 10;
  $('pullB').parentNode.classList.toggle('one', free);
}
function gachaIdle() { $('reveal').hidden = true; $('multi').hidden = true; $('machine').hidden = false; $('capsule').hidden = true; $('gStage').className = 'g-stage'; }
$('gachaB').addEventListener('click', () => { gachaIdle(); paintGacha(); open('gachaM'); });
function confetti(n = 60) {
  const box = $('confetti'), cols = ['#ff4f8b', '#ffd23f', '#2f9bff', '#2fcf6a', '#a35cff', '#ff7a2f', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 200;
    p.style.cssText = `--c:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 60}px;--rot:${Math.random() * 720 - 360}deg;--d:${.9 + Math.random() * .7}s;--w:${6 + Math.random() * 6}px`;
    if (i % 3 === 0) p.className = 'round';
    box.append(p); setTimeout(() => p.remove(), 1800);
  }
}
function flash() { const f = $('gFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
async function crank(times) {
  const m = $('machine'); m.classList.remove('spin'); void m.offsetWidth; m.classList.add('spin');
  for (let i = 0; i < times * 4; i++) { play('tick'); await wait(110); }
  m.classList.remove('spin');
}
function resultText(res) {
  return res.result === 'new' ? 'NEW! 新角色' : res.result === 'skill' ? `技能 UP! Lv.${save.owned[res.id].skill}` : `技能已滿・退 ${DUP_REFUND} 遊戲幣`;
}
async function pullOne(free) {
  const res = applyPull(save, pull(save.owned, pullRand, free)); persist();
  const tier = TIER[res.result], cap = $('capsule');
  await crank(2);
  cap.className = `capsule ${tier}`; cap.style.setProperty('--cap', tier === 'gold' ? '#ffd23f' : tier === 'blue' ? '#59b8ff' : '#e6e6e6'); cap.hidden = false; play('bubble');
  await wait(800);
  $('machine').hidden = true; cap.classList.add('front'); await wait(450);
  cap.classList.add('shake'); play('tap'); await wait(tier === 'gold' ? 1300 : 700);
  if (tier === 'gold') { cap.classList.add('glow'); play('magic'); await wait(500); }
  cap.classList.add('open'); flash(); play(tier === 'plain' ? 'pop' : 'reveal'); await wait(260); cap.hidden = true;
  $('rFace').src = faceUrl(res.id); $('rName').textContent = res.id; $('rWhat').textContent = resultText(res);
  $('gStage').className = `g-stage ${tier}`; $('reveal').hidden = false;
  if (tier === 'gold') { confetti(70); setTimeout(() => confetti(40), 450); } else if (tier === 'blue') confetti(24);
}
async function pullTen() {
  const list = []; for (let i = 0; i < 10; i++) list.push(applyPull(save, pull(save.owned, pullRand, false)));
  persist();
  await crank(3);
  $('machine').hidden = true; const box = $('multi');
  box.innerHTML = list.map((r, i) => `<div class="mcell ${TIER[r.result]}" style="--i:${i}"><div class="capsule mini ${TIER[r.result]}" style="--cap:${TIER[r.result] === 'gold' ? '#ffd23f' : TIER[r.result] === 'blue' ? '#59b8ff' : '#e6e6e6'}"><i class="top"></i><i class="bottom"></i><i class="shine"></i></div><img src="${faceUrl(r.id)}" alt=""><b>${r.id}</b><span>${r.result === 'new' ? 'NEW!' : r.result === 'skill' ? `技能 Lv.${save.owned[r.id].skill}` : `+${DUP_REFUND}`}</span></div>`).join('');
  box.hidden = false; play('bubble'); await wait(900);
  const cells = [...box.children];
  for (let i = 0; i < cells.length; i++) { cells[i].classList.add('open'); play(list[i].result === 'new' ? 'card' : 'pop'); await wait(list[i].result === 'new' ? 320 : 170); }
  const nNew = list.filter(r => r.result === 'new').length;
  flash(); if (nNew) { $('gStage').className = 'g-stage gold multi-on'; confetti(80); play('reveal'); } else $('gStage').className = 'g-stage blue multi-on';
  toast(nNew ? `十連轉：${nNew} 位新角色！` : '十連轉：大家的技能都升級了');
}
async function doPull(ten) {
  if (pulling) return;
  const free = !ten && save.starter > 0, price = ten ? GACHA_PRICE * 10 : GACHA_PRICE;
  const ticket = !ten && !free && ticketsLeft(save) > 0;   // 每日任務的轉蛋券：單抽時先用券
  if (ticket) { save.tix.used++; persist(); }
  else if (!free && !spend(price)) { toast('遊戲幣不夠'); return; }
  if (free) save.starter--;
  pulling = true; unlock(); paintGacha(); gachaIdle();
  try { if (ten) await pullTen(); else await pullOne(free); }
  finally { pulling = false; paintGacha(); paintCoins(); syncGold(); }
}
$('pullB').addEventListener('click', () => doPull(false));
$('pull10B').addEventListener('click', () => doPull(true));
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- 選關卡（每關一隻怪，簡單／普通／地獄）----
let pick = (() => { try { const p = JSON.parse(localStorage.getItem('headsStagePick') || 'null'); if (p && p.diff !== CLASSIC && stageOpen(save, p.stage, p.diff)) return p; } catch (e) {} return nextStage(save); })();
let chap = chapterOf(pick.stage);   // 選關畫面目前看的章節
const savePick = () => { try { localStorage.setItem('headsStagePick', JSON.stringify(pick)); } catch (e) {} };
const crowns = id => DIFFS.map((d, i) => `<i class="${stageCleared(save, id) > i ? 'on ' : ''}${d.id}"></i>`).join('');
// 後面章節的怪物換顏色：CSS 變數 --hue，style.css 的怪物圖濾鏡都帶 hue-rotate(var(--hue))
const hueStyle = st => st.hue ? ` style="--hue:${st.hue}deg"` : '';
function paintStage() {
  $('diffTabs').innerHTML = DIFFS.map(d => `<button class="diff ${d.id}${d.id === pick.diff ? ' on' : ''}" data-diff="${d.id}" type="button">${d.name}</button>`).join('');
  // 章節：15 章（每章 10 關），目前開放到第 CHAPTERS_OPEN 章，後面的顯示「敬請期待」
  $('chapTabs').innerHTML = CHAPTERS.map((c, i) => {
    const n = i + 1, soon = n > CHAPTERS_OPEN, got = STAGES.slice(i * 10, n * 10).filter(st => stageCleared(save, st.id) > 0).length;
    return `<button class="chap${n === chap ? ' on' : ''}${soon ? ' soon' : ''}" data-chap="${n}" type="button"><b>${n}</b><small>${soon ? '敬請期待' : `${got}/10`}</small></button>`;
  }).join('');
  const ch = CHAPTERS[chap - 1];
  $('chapName').innerHTML = `第 ${chap} 章・${ch.name}<small>${chap > CHAPTERS_OPEN ? '還沒開放，敬請期待' : `全部 ${STAGE_TOTAL} 關・目前開放到第 ${STAGE_OPEN} 關`}</small>`;
  $('stageList').innerHTML = STAGES.slice((chap - 1) * 10, chap * 10).map(st => {
    const open = stageOpen(save, st.id, pick.diff), soon = st.id > STAGE_OPEN;
    return `<button class="st-card${open ? '' : ' locked'}${soon ? ' soon' : ''}${st.id === pick.stage ? ' sel' : ''}" data-id="${st.id}" type="button"${open ? '' : ' aria-disabled="true"'}>
      <span class="st-no">${st.id}</span><img src="${monsterUrl(st)}" alt=""${open ? hueStyle(st) : ''}><b>${open ? st.name : soon ? '敬請期待' : '？？？'}</b><span class="crowns">${crowns(st.id)}</span></button>`;
  }).join('');
  const m = monsterFor(pick.stage, pick.diff), open = stageOpen(save, pick.stage, pick.diff), done = stageCleared(save, pick.stage) > DIFFS.findIndex(d => d.id === pick.diff);
  const mainType = byId[save.main]?.skill.type, weakHit = mainType === m.weak;
  $('stageInfo').innerHTML = `<img class="si-face" src="${monsterUrl(m)}" alt=""${hueStyle(m)}><div class="si-main">
      <b class="si-name">${m.boss ? `<span class="boss-tag ${m.boss}">${m.boss === 'big' ? '大魔王' : '中魔王'}</span>` : ''}第 ${m.id} 關 ${open ? m.name : '？？？'}<span class="mon-diff ${m.diff}">${m.diffName}</span></b>
      <q>${open ? m.line : prevHint(m.id, pick.diff)}</q>
      <div class="si-tags"><span>血量 <b>${fmt(m.maxHp)}</b></span><span>每 ${m.gap.toFixed(1)} 秒出招</span><span class="weak${weakHit ? ' hit' : ''}">弱點 ${m.weak}型${weakHit ? '・剋制 +30%' : ''}</span><span class="trait">${TRAITS[m.trait].name}</span></div>
      <p class="si-trait"><b>${TRAITS[m.trait].name}</b>${TRAITS[m.trait].text}${m.boss === 'big' ? '・半血進入第二階段（無敵 2 秒、出招變快、會連招）' : m.canRage ? `・半血暴怒，出招變快${m.acts.length > 1 ? '、會連招' : ''}` : ''}</p>
      <ul class="si-atks">${m.acts.map(a => `<li><b>${ATTACKS[a.kind].name}</b>${ATTACKS[a.kind].text(a.n)}</li>`).join('')}${m.twin ? '<li><b>連招</b>兩招接著出</li>' : ''}${m.rageActs.map(a => `<li class="rage"><b>第二階段・${ATTACKS[a.kind].name}</b>${ATTACKS[a.kind].text(a.n)}</li>`).join('')}</ul>
      <p class="si-trait"><b>打斷出招</b>頭上出現驚嘆號時，戳泡泡、放技能、一次連 ${m.brk[0]} 顆，或在牠身邊連 ${m.brk[1]} 顆，就能打斷並讓牠暈一下${m.armor > 1 ? '。暴怒後有護甲，要打中兩下才會斷（放技能一下就斷）' : ''}</p>
      <small class="si-reward">${done ? '已通過・再打可刷分數' : `首次通過 <i class="coin-ico"></i>${fmt(stageReward(m.id, m.diff))}`}・分數 ×${m.scoreMult}</small></div>`;
  $('stageGo').disabled = !open;
  $('stageGo').textContent = open ? `挑戰 ${m.name}！` : '還沒解鎖';
  $('stageNote').textContent = diffOf(pick.diff).note;
}
function prevHint(id, diff) {
  const d = DIFFS.findIndex(x => x.id === diff);
  if (id > STAGE_OPEN) return `第 ${id} 關還沒開放，敬請期待`;
  return d === 0 ? `先打倒第 ${id - 1} 關（簡單）` : `先通過這關的${DIFFS[d - 1].name}難度`;
}
function openStage() { if (!stageOpen(save, pick.stage, pick.diff)) pick = nextStage(save); chap = chapterOf(pick.stage); paintStage(); open('stageM'); setTimeout(() => $('stageList').querySelector('.sel')?.scrollIntoView({ block: 'nearest' }), 30); }
$('diffTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-diff]'); if (!b) return;
  pick = { ...pick, diff: b.dataset.diff };
  if (!stageOpen(save, pick.stage, pick.diff)) { const last = [...STAGES].reverse().find(st => stageOpen(save, st.id, pick.diff)); if (last) pick.stage = last.id; }
  chap = chapterOf(pick.stage); savePick(); play('tap'); paintStage();
});
$('chapTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-chap]'); if (!b) return;
  chap = Number(b.dataset.chap); play('tap');
  // 這章有能打的關卡就選第一個還沒過的
  const list = STAGES.slice((chap - 1) * 10, chap * 10).filter(st => stageOpen(save, st.id, pick.diff));
  const st = list.find(x => stageCleared(save, x.id) <= diffIndexOf(pick.diff)) || list[list.length - 1];
  if (st) { pick = { ...pick, stage: st.id }; savePick(); }
  paintStage(); $('stageList').scrollTop = 0;
});
const diffIndexOf = id => Math.max(0, DIFFS.findIndex(d => d.id === id));
$('stageList').addEventListener('click', e => {
  const b = e.target.closest('.st-card'); if (!b) return;
  const id = Number(b.dataset.id);
  if (!stageOpen(save, id, pick.diff)) { toast(prevHint(id, pick.diff)); play('tap'); return; }
  const top = $('stageList').scrollTop; pick = { ...pick, stage: id }; savePick(); play('pick', 2); paintStage(); $('stageList').scrollTop = top;
});
$('stageGo').addEventListener('click', () => {
  if (!stageOpen(save, pick.stage, pick.diff)) return;
  if (duoPicking && duo) { duoPicking = false; close('stageM'); duoHello(); paintDuo(); open('duoM'); lobbyTick(); return; }
  close('stageM'); save.items = save.items.filter(id => true); while (cost() > save.coins) save.items.pop(); paintItems(); open('itemsM');
});

// ---- 開局道具 ----
function paintItems() {
  const st = mode === 'stage' ? monsterFor(pick.stage, pick.diff) : null;
  $('itemsStage').hidden = !st; if (st) $('itemsStage').textContent = `第 ${st.id} 關 ${st.name}・${st.diffName}`;
  $('itemsList').innerHTML = ITEMS.map(it => {
    const on = save.items.includes(it.id), cant = !on && (save.items.length >= 3 || save.coins < it.price + cost());
    return `<button class="item${on ? ' on' : ''}" data-id="${it.id}" type="button"${cant ? ' disabled' : ''}><img class="ico" src="./ui/it-${it.id}.webp?v=1" alt="" width="58" height="58"><span><b>${it.name}</b><small>${it.desc}</small></span><span class="price"><i class="coin-ico"></i>${fmt(it.price)}</span></button>`;
  }).join('');
  paintPals(st);
  $('goB').textContent = cost() ? `出發！（${fmt(cost())}）` : '出發！';
}
// ---- 夥伴：闖關模式一次帶一隻寵物（規則在 logic.js 的 PALS，戰鬥在 pal.js）----
const hearts = lv => `<span class="hearts" aria-label="親密度 ${lv} 級">${Array.from({ length: BOND_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
const bondLeft = n => { const lv = bondLv(n); return lv >= BOND_MAX ? '最高級' : `再 ${BOND[lv] - (n || 0)} 點升級`; };
function paintPals(st) {
  $('palBox').hidden = !st; if (!st) return;
  const now = palOf(save);
  $('palRow').innerHTML = Object.entries(PALS).map(([id, p]) => {
    const own = Boolean(save.owned[id]), main = id === save.main;
    return `<button class="pal${id === now ? ' on' : ''}${own ? '' : ' none'}" data-pal="${id}" type="button" aria-pressed="${id === now}"${main ? ' disabled' : ''}>${p.vs.includes(st.mon) ? '<em>剋這關</em>' : ''}<img src="ui/pal-${p.no}.webp?v=1" alt="" width="62" height="62"><b>${id}</b><small>${main ? '主角中' : own ? p.role : '還沒轉到'}</small></button>`;
  }).join('');
  if (!now) { $('palInfo').innerHTML = `<p>${Object.keys(PALS).some(id => save.owned[id]) ? '這局不帶夥伴，點一隻就會跟你去' : '轉蛋轉到寵物，就能帶去打怪'}</p>`; return; }
  const n = save.bond[now] || 0, lv = bondLv(n), P = PALS[now];
  $('palInfo').innerHTML = `<div>${hearts(lv)}<small>${bondLeft(n)}</small></div><p>${P.text[0]}${lv >= 3 ? `；${P.text[1]}` : ''}</p>`;
}
$('palRow').addEventListener('click', e => {
  const b = e.target.closest('.pal'); if (!b || b.disabled) return; const id = b.dataset.pal;
  if (!save.owned[id]) { toast(`${id}還沒轉到，去轉蛋看看`); play('tap'); return; }
  save.pal = palOf(save) === id ? 'none' : id; persist(); play(save.pal === 'none' ? 'tap' : PALS[id].no < 3 ? 'meow' : 'bark'); paintItems();
});
const cost = () => save.items.reduce((a, id) => a + (ITEMS.find(i => i.id === id)?.price || 0), 0);
$('itemsList').addEventListener('click', e => {
  const b = e.target.closest('.item'); if (!b || b.disabled) return;
  const id = b.dataset.id; save.items = save.items.includes(id) ? save.items.filter(x => x !== id) : [...save.items, id];
  play('tap'); paintItems();
});
// 開始鍵：經典模式直接選道具開局；闖關模式先選關
function openPlay() { if (mode === 'classic') { save.items = save.items.filter(id => true); while (cost() > save.coins) save.items.pop(); paintItems(); open('itemsM'); } else openStage(); }
$('playB').addEventListener('click', () => { if (!save.main) return; unlock(); openPlay(); });
$('goB').addEventListener('click', () => {
  const c = cost(); if (c && !spend(c)) { toast('遊戲幣不夠'); return; }
  const items = [...save.items]; save.items = []; persist();
  close('itemsM'); startGame(items);
});

// ---- 遊戲 ----
let game = null, lastItems = [];
let playTrack = 'play1';
// 經典模式也讓同種頭 2～4 顆成串掉（2026-12-20 Machi：經典模式連線機率要增加；以前是一顆一顆隨機）
const CLASSIC_RUN = [2, 4];
function startGame(items, opt = {}) {
  for (const k in hudCache) delete hudCache[k];
  lastItems = items;
  // 遊戲中音樂四首輪流（每局換下一首），Fever 切 fever、結算放 result
  playTrack = 'play' + (((Number(localStorage.getItem('headsTrack')) || 0) % 4) + 1);
  try { localStorage.setItem('headsTrack', String((Number(localStorage.getItem('headsTrack')) || 0) + 1)); } catch (e) {}
  music(playTrack);
  $('home').hidden = true; $('play').hidden = false;
  const o = save.owned[save.main];
  const types = boardTypes(save, Math.random, items.includes('four'));
  const levels = Object.fromEntries(Object.entries(save.owned).map(([id, v]) => [id, v.lv]));
  $('skillFace').src = faceUrl(save.main);
  game?.destroy();
  rollReset(); palToldAt = 0; $('palCall').classList.remove('on');
  const classic = (opt.mode || mode) === 'classic', stage = opt.stage || pick.stage, diff = opt.diff || pick.diff;
  let monster = classic ? null : monsterFor(stage, diff);
  if (monster && opt.coop) monster = { ...monster, maxHp: Math.round(monster.maxHp * COOP_HP) };   // 雙打：兩個人一起打，血量加厚
  const palId = classic ? '' : palOf(save), palLv = bondLv(save.bond[palId]);
  $('palB').hidden = !palId; $('play').classList.toggle('with-pal', Boolean(palId)); if (palId) { $('palFace').src = `ui/pal-${PALS[palId].no}.webp?v=1`; $('palB').className = 'pal-btn'; $('palB').setAttribute('aria-label', `叫${palId}來幫忙`); }
  $('monBar').hidden = classic; if (monster) paintMonster(monster);
  if (save.main) warmCut(save.main); warmUi();
  game = new Game({ canvas: $('cv'), types, main: save.main, skillLv: o.skill, levels, faces: facesFor(types), items, sound: play, monArt, heroImg: heroImage(save.main),
    classic, palId, palLv, monster, monImg: monster ? tinted(monsterUrl(monster), monster.hue) : null, runRange: classic ? CLASSIC_RUN : diffOf(diff).run, onHit: monHit, onMonster: monEvent,
    onHud: hud, onEnd: end, onCutin: cutin, onCard: card, onFever: feverFx });
  game.castArt = () => cutArt?.id === save.main && cutArt.ok ? cutArt.im : null;   // Machi 的招式在盤面上也用開場那張逐格圖
  lastReady = false; $('play').classList.remove('fever-on'); $('feverIn').hidden = true;
  const guests = types.filter(t => !save.owned[t] && byId[t]);
  $('statusTip').textContent = guests.length ? `客串：${guests.join('、')}（收集到就能當主角）` : `盤面：${types.join('、')}`;
}
const arts = {}, monArt = id => arts[id] ||= tinted(monsterUrl({ mon: id }), 0);   // 大魔王「召喚部下」叫出來的怪
// ---- 怪物血條 ----
let lagT = 0;
function paintMonster(m) {
  $('monImg').src = monsterUrl(m); $('monImg').style.setProperty('--hue', (m.hue || 0) + 'deg'); $('monName').textContent = m.name;
  $('monDiff').textContent = m.diffName; $('monDiff').className = `mon-diff ${m.diff}`;
  const weak = byId[save.main]?.skill.type === m.weak;
  $('monWeak').textContent = (weak ? '剋制 +30%' : `弱點 ${m.weak}型`) + `・${TRAITS[m.trait].name}`; $('monWeak').classList.toggle('hit', weak);
  $('monBar').classList.toggle('boss', Boolean(m.boss)); $('monBar').classList.remove('rage');
  $('monBar').className = 'mon-bar'; $('monHp').style.width = $('monLag').style.width = '100%'; $('monHpN').textContent = `${fmt(m.maxHp)} / ${fmt(m.maxHp)}`; $('monDmg').textContent = '';
}
function monHit(dmg, hp, max, strong, remote) {
  if (duoGame?.kind === 'coop' && !remote && duo) { if (dmg > 0) { duoGame.dealt += dmg; duoGame.buf += dmg; } else duo.link.send({ t: 'heal', v: -dmg }); }
  const pct = hp / max * 100;
  $('monHp').style.width = pct + '%'; $('monHpN').textContent = `${fmt(hp)} / ${fmt(max)}`;
  clearTimeout(lagT); lagT = setTimeout(() => { $('monLag').style.width = pct + '%'; }, 450);
  const f = $('monFace'); f.classList.remove(dmg > 0 ? 'hit' : 'heal'); void f.offsetWidth; f.classList.add(dmg > 0 ? 'hit' : 'heal');
  const p = document.createElement('i'); p.textContent = dmg > 0 ? '-' + fmt(dmg) : '+' + fmt(-dmg);
  p.className = dmg < 0 ? 'heal' : strong ? 'big' : ''; p.style.left = (30 + Math.random() * 50) + '%';
  $('monDmg').append(p); setTimeout(() => p.remove(), 900);
  if (dmg < 0) $('monLag').style.width = pct + '%';
}
function monEvent(ev) {
  const b = $('monBar');
  if (ev === 'down' && duoGame?.kind === 'coop' && duo) { duoFlush(); duo.link.send({ t: 'down' }); }
  if (ev === 'down') { b.classList.add('dead'); $('monAtk').style.width = '0'; navigator.vibrate?.([40, 60, 40, 60, 120]); return; }
  if (ev === 'attack') { b.classList.remove('attack'); void b.offsetWidth; b.classList.add('attack'); }
  if (ev === 'break') navigator.vibrate?.([15, 25, 40]);
  if (ev === 'rage') { b.classList.add('rage'); navigator.vibrate?.([60, 40, 60]); }
}
let lastCombo = 0, palToldAt = 0;
/** 分數與遊戲幣跑表：數字一路滾上去，跳分時跳出「+N」、分數框彈一下、金幣轉一圈 */
const roll = { score: { el: 'scoreN', box: 'score-cap', shown: 0, to: 0 }, coin: { el: 'coinRun', box: 'runPill', shown: 0, to: 0 } };
function rollReset() { for (const k in roll) { roll[k].shown = roll[k].to = 0; $(roll[k].el).textContent = '0'; } $('scorePops').textContent = ''; goldTo = 0; goldGen++; }
/** 金幣回饋：有賺到就從剛剛消掉的地方飛出金幣（3～8 枚，數字以實際賺到的為準）進錢包，飛到了數字才跳。只動 transform／opacity */
let goldTo = 0, goldGen = 0, flyI = 0; const flyPool = [], calm = matchMedia('(prefers-reduced-motion:reduce)');
function goldRun(v) {
  const d = v - goldTo; if (!d) return; goldTo = v; if (d < 0 || !game) { rollTo('coin', v); return; }
  const cv = $('cv').getBoundingClientRect(), to = $('runPill').getBoundingClientRect(), k = cv.width / 400, P = game.popAt?.length ? game.popAt : [{ x: 200, y: 300 }], n = Math.min(8, Math.max(3, d)), gen = goldGen;
  if (!cv.width || calm.matches || !Element.prototype.animate) { rollTo('coin', v); return; }
  const tx = to.left + 12, ty = to.top + to.height / 2;
  for (let i = 0; i < n; i++) {
    const el = flyPool[flyI % 16] ||= Object.assign(document.createElement('i'), { className: 'coin-ico fly-coin' }); flyI++; if (!el.isConnected) $('play').append(el);
    const p = P[Math.floor(i * P.length / n)], x = cv.left + p.x * k, y = cv.top + p.y * k, a = Math.random() * 6.28, ox = x + Math.cos(a) * 34, oy = y - 26 + Math.sin(a) * 22, at = (X, Y, s) => `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${s})`;
    el.getAnimations().forEach(q => q.cancel());
    const q = el.animate([{ transform: at(x, y, .2), opacity: 0 }, { transform: at(ox, oy, 1.25), opacity: 1, offset: .28, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at((ox + tx) / 2 + (ox < tx ? -30 : 30), (oy + ty) / 2, 1), opacity: 1, offset: .68 }, { transform: at(tx, ty, .75), opacity: 1 }], { duration: 640, delay: 120 + i * 45, fill: 'none' });
    q.onfinish = () => { if (gen !== goldGen) return; play('coin', i); rollTo('coin', Math.max(roll.coin.to, i === n - 1 ? v : v - d + Math.round(d * (i + 1) / n))); };
  }
}
function rollTo(k, v) {
  const r = roll[k]; if (v === r.to) return;
  const d = v - r.to; r.to = v;
  const box = k === 'score' ? $('scoreN').parentNode : $('runPill'); box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump');
  if (k === 'score' && d > 0) { const p = document.createElement('i'); p.textContent = '+' + fmt(d); if (d >= 3000) p.className = 'big'; $('scorePops').append(p); setTimeout(() => p.remove(), 900); }
  if (!rollTo.on) { rollTo.on = true; requestAnimationFrame(rollStep); }
}
function rollStep() {
  let busy = false;
  for (const k in roll) { const r = roll[k]; if (r.shown === r.to) continue; const gap = r.to - r.shown; r.shown = Math.abs(gap) < 2 ? r.to : r.shown + Math.ceil(gap * .18); $(r.el).textContent = fmt(r.shown); busy = true; }
  if (busy) requestAnimationFrame(rollStep); else rollTo.on = false;
}
// 省電：20 秒沒碰畫面，裝飾動畫（按鈕呼吸、標題飄動、雨滴…）先停在原地，一碰就繼續（樣式在 ui.css 的 .nap）
let wake;
{ let napT = 0; wake = () => { $('app').classList.remove('nap'); clearTimeout(napT); napT = setTimeout(() => $('app').classList.add('nap'), 20_000); };
  for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, wake, { capture: true, passive: true }); wake(); }
// 省電：HUD 每秒更新 20 次，值沒變就不碰 DOM（每次寫入都會讓瀏覽器重排重畫）
const hudCache = {};
function setText(id, v) { v = String(v); if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function setStyle(id, k, v) { const key = id + '.' + k; if (hudCache[key] !== v) { hudCache[key] = v; $(id).style[k] = v; } }
function hud(s) {
  if (duoGame && duo && performance.now() - duoGame.sentAt > 500) { duoGame.sentAt = performance.now(); duoFlush(); duo.link.send({ t: 'sc', s: s.score }); }
  rollTo('score', s.score); goldRun(Math.min(400, Math.round(s.score / 1000)) + Math.min(300, Math.round(s.coins || 0)));   // 局中從 0 累積（算法和結算相同，結算另有保底 50）
  const t = $('timer'); setText('timerN', Math.ceil(s.time)); setStyle('timerFill', 'strokeDashoffset', (263.9 * (1 - Math.min(1, s.time / s.total))).toFixed(1));
  t.classList.toggle('low', s.time <= 10); t.classList.toggle('frozen', s.frozen);
  // Fever 中：條變成倒數（從滿慢慢減少）並顯示剩幾秒；平常是集氣
  setStyle('feverFill', 'width', s.fever > 0 ? `${(s.fever / s.feverMax * 100).toFixed(1)}%` : `${Math.min(100, s.feverGauge / 120 * 100).toFixed(1)}%`);
  const fvPct = Math.min(100, Math.floor(s.feverGauge / 120 * 100));
  setText('feverTxt', s.fever > 0 ? `剩 ${Math.ceil(s.fever)} 秒` : `FEVER ${fvPct}%`); $('feverBar').classList.toggle('near', !(s.fever > 0) && fvPct >= 80);
  if (s.fever > 0) { const k = Math.max(0, Math.min(1, s.fever / s.feverMax)); $('feverBar').style.setProperty('--fv', `${(k * 100).toFixed(1)}%`); setText('fvSec', Math.ceil(s.fever)); setStyle('fvBar', 'clipPath', `inset(0 ${((1 - k) * 100).toFixed(1)}% 0 0 round 99px)`); $('fvTop').classList.toggle('last', s.fever <= 3); }
  $('feverBar').classList.toggle('on', s.fever > 0); $('board').classList.toggle('fever', s.fever > 0);
  if (s.ready && !lastReady && s.phase === 'play') skillReadyFx();
  lastReady = s.ready;
  setStyle('skillRing', 'strokeDashoffset', (276.5 * (1 - Math.min(1, s.gauge / s.need))).toFixed(1));
  $('skillB').classList.toggle('ready', s.ready);
  if (s.pal) {
    const b = $('palB'), q = s.pal; setStyle('palRing', 'strokeDashoffset', (276.5 * (1 - Math.min(1, q.p))).toFixed(1));
    if (q.ready && !b.classList.contains('ready')) palReadyFx(q.duo); else if (q.duo && q.ready && !b.classList.contains('duo')) palReadyFx(true);
    if (q.ready && performance.now() - palToldAt > 7000) palNudge(q.duo);   // 沒按就每 7 秒再提醒一次
    if (!q.ready) $('palCall').classList.remove('on');
    b.classList.toggle('ready', q.ready); b.classList.toggle('duo', q.duo); b.classList.toggle('out', q.out); setText('palTag', q.duo ? '合體！' : '出動！');
  }
  const tip = $('aimTip');
  if (s.act) { tip.hidden = false; setText('aimTip', s.act); } else tip.hidden = true;
  const cb = $('comboN');
  const live = s.combo >= 1 && s.comboLeft > 0; cb.classList.toggle('on', live); if (live) setStyle('comboBar', 'transform', `scaleX(${s.comboLeft.toFixed(2)})`);
  if (s.combo !== lastCombo) { if (s.combo) cb.firstChild.textContent = s.combo; cb.dataset.tier = s.combo >= 30 ? 4 : s.combo >= 20 ? 3 : s.combo >= 10 ? 2 : s.combo >= 5 ? 1 : 0; cb.classList.remove('bump'); void cb.offsetWidth; if (s.combo) cb.classList.add('bump'); lastCombo = s.combo; }
  $('shuffleB').disabled = !s.canShuffle;
  if (s.phase === 'play') setText('statusTip', s.boost ? '分數加倍中！' : s.ice ? '凍結中，快連！' : s.wild ? '不同人的頭也能連！' : s.act !== null ? byId[save.main].skill.name : s.frozen ? '時間停止中' : s.ready ? '技能好了，按左下大頭！' : `再消 ${Math.max(0, s.need - s.gauge)} 顆 ${save.main} 就能放技能`);
  else setText('statusTip', s.phase === 'ready' ? '準備開工…' : '下班結算中…');
  $('play').classList.toggle('danger', Boolean(s.danger));
  if (s.mon && !s.mon.dead) {
    setStyle('monAtk', 'width', `${Math.min(100, s.mon.charge * 100).toFixed(1)}%`);
    const b = $('monBar'); b.classList.toggle('warn', s.mon.charge > .78 && !s.mon.stun); b.classList.toggle('shield', s.mon.shield || s.mon.inv); b.classList.toggle('stun', s.mon.stun);
  }
}
/** Fever 進場：全畫面彩虹橫幅＋光芒，整個遊戲畫面換成彩虹色系直到結束 */
let lastReady = false;
function feverFx(on) {
  $('play').classList.toggle('fever-on', on);
  if (game && game.phase !== 'done') music(on ? 'fever' : playTrack, { restart: on });
  if (!on) { card('FEVER 結束', 'small'); return; }
  const f = $('feverIn'); f.hidden = true; void f.offsetWidth; f.hidden = false;
  navigator.vibrate?.([40, 60, 40, 60, 80]);
  clearTimeout(feverFx.t); feverFx.t = setTimeout(() => { f.hidden = true; }, 1600);
}
/** 技能集滿：技能鈕爆光＋「技能 OK！」提示泡泡＋音效＋震動 */
function skillReadyFx() {
  const b = $('skillB'); b.classList.remove('just'); void b.offsetWidth; b.classList.add('just');
  const c = $('skillCall'); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  play('magic'); navigator.vibrate?.([30, 50, 30]);
  clearTimeout(skillReadyFx.t); skillReadyFx.t = setTimeout(() => c.classList.remove('on'), 2600);
}
/** 遊戲字卡：粗圓體大字從畫面中間彈出（kind 決定顏色與大小） */
function card(text, kind) {
  const el = $('card'); el.className = 'card'; void el.offsetWidth;
  el.firstChild.textContent = text; el.className = `card on ${kind}`;
  if (kind !== 'count' && kind !== 'ready') play('card');
  clearTimeout(card.t); card.t = setTimeout(() => { el.className = 'card'; }, kind === 'ready' ? 1100 : kind === 'count' ? 800 : 1000);
}
// 每位角色自己的開場：[主色, 副色, 登場動作, 底紋, 飛散的東西]
const CUT = {
  Machi: ['#ff9d1f', '#c81e2e', 'drop', 'rays', 'chip'], Amber: ['#ffc21f', '#8a1030', 'spin', 'dots', 'coin'], Anna: ['#b06bff', '#3a1a78', 'swing', 'waves', 'ink'], Leona: ['#1fd8c4', '#063a4a', 'scan', 'grid', 'beam'],
  Noise: ['#2f6bff', '#062a18', 'glitch', 'grid', 'pixel'], 廖秦葦: ['#8fdcff', '#1f5fae', 'freeze', 'shard', 'ice'], 李明庭: ['#ffb8cf', '#e0709f', 'puff', 'dots', 'bubble'], 鄭筱舢: ['#ffcf2f', '#e05a10', 'shout', 'rings', 'bolt'],
  吳冠賢: ['#ff5a5a', '#1f2a5a', 'swing', 'cross', 'bolt'], 余采馨: ['#ff5ab5', '#3a1080', 'beat', 'rings', 'note'], 黎子瑄: ['#8fd84a', '#a87a00', 'puff', 'rays', 'coin'], 王藍庭: ['#3f8cff', '#0f2a78', 'rush', 'track', 'steam'],
  陳雅筠: ['#a35cff', '#ff9a3c', 'rush', 'speed', 'slash'], 謝榕: ['#e8c48a', '#7a9a6a', 'pour', 'waves', 'tea'], 傅思凱: ['#ff6a1f', '#8a0a10', 'shout', 'speed', 'fire'], 古晟如: ['#b48aff', '#2a1060', 'beat', 'bars', 'note'],
  周鈴真: ['#ffe066', '#ff7ab6', 'swing', 'dots', 'petal'], 朱祖翎: ['#c4b8ff', '#4a3aa0', 'copy', 'bars', 'paper'], 王穗紜: ['#e0303a', '#14141c', 'slash', 'cross', 'slash'], 蔡宜君: ['#9be07a', '#2f8a4a', 'grow', 'rings', 'petal'],
  坂本龍喵: ['#3a4a9a', '#ff9f4a', 'drop', 'dots', 'steam'], 咪咪喵: ['#ffb86a', '#d9702a', 'stretch', 'stripe', 'bead'], 腸汪: ['#d98f4a', '#7a3a14', 'hop', 'stripe', 'crumb'], 北泡泡: ['#cfeaff', '#6aa8e0', 'puff', 'shard', 'snow'],
};
// 開場的逐格特效：每位一張 28 格的透明圖（Magnific 做的影片去背，tools/pack-cutin.py），只在開局時載入自己主角那張。
// front：下緣從幾成高度開始畫在大頭前面（1＝全部在後面）
const FRONT = { Machi: .72, Amber: .9, Anna: .64, Leona: .72, Noise: 1, 廖秦葦: .8, 李明庭: .8, 鄭筱舢: 1, 吳冠賢: 1, 余采馨: 1, 黎子瑄: .8, 王藍庭: 1, 陳雅筠: 1, 謝榕: .68, 傅思凱: .85, 古晟如: 1, 周鈴真: .8, 朱祖翎: .76, 王穗紜: 1, 蔡宜君: .74, 坂本龍喵: .76, 咪咪喵: .78, 腸汪: .62, 北泡泡: .72 };
let cutArt = null;
/** 結算與 FEVER 的零件圖：開局時先載好，出現時才不會閃一下 */
let uiArt = null;
function warmUi() { uiArt ||= ['t-win', 't-off', 't-lose', 'cloud', 'drop', 'coin', 'new', 'fv-banner', 'fv-frame'].map(n => { const im = new Image(); im.src = `ui/${n}.webp?v=4`; return im; }); }
function warmCut(id) { if (cutArt?.id === id) return; const im = new Image(), q = cutArt = { id, im, ok: false }; im.src = `fx/cut/${encodeURIComponent(id)}.webp?v=1`; im.decode().then(() => { q.ok = true; }, () => {}); }
function playCut(id) {
  const q = cutArt?.id === id && cutArt.ok ? cutArt.im : null; $('cutin').classList.toggle('vfx', Boolean(q)); if (!q) return;
  const S = 320, b = $('cutBack').getContext('2d'), f = $('cutFront').getContext('2d'), cut = Math.round(S * (FRONT[id] ?? .72)), t0 = performance.now(), run = playCut.n = (playCut.n || 0) + 1; let was = -1;
  b.clearRect(0, 0, S, S); f.clearRect(0, 0, S, S);
  const step = now => { if (run !== playCut.n) return; const n = Math.floor((now - t0 - 230) / 1000 * 28);   // 230 毫秒：大頭落地的瞬間
    if (n >= 28 || $('cutin').hidden) { b.clearRect(0, 0, S, S); f.clearRect(0, 0, S, S); return; }
    if (n >= 0 && n !== was) { was = n; const x = n % 6 * S, y = (n / 6 | 0) * S; b.clearRect(0, 0, S, S); b.drawImage(q, x, y, S, S, 0, 0, S, S); f.clearRect(0, 0, S, S); if (cut < S) { f.globalCompositeOperation = 'source-over'; f.drawImage(q, x, y + cut, S, S - cut, 0, cut, S, S - cut); const g = f.createLinearGradient(0, cut, 0, cut + 18); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); f.globalCompositeOperation = 'destination-out'; f.fillStyle = g; f.fillRect(0, cut, S, 18); } }
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function cutin(id, name, pal = '') {
  const c = $('cutin'), [c1, c2, enter, pat, kind] = CUT[id] || ['#5fe08a', '#1c6a42', 'spin', 'rays', 'coin'];
  c.className = `cutin in-${enter} pt-${pat}`; c.style.setProperty('--c1', c1); c.style.setProperty('--c2', c2);
  $('cutFace').src = faceUrl(id); $('cutName').textContent = name; $('cutPal').hidden = !pal; if (pal) { $('cutPal').src = `ui/pal-${PALS[pal].no}.webp?v=1`; c.classList.add('duo'); }
  const im = bit(kind)?.toDataURL(); $('cutBits').innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="background-image:url(${im});--a:${i * 36 + (i % 3) * 9}deg;--d:${34 + i * 7 % 22}vmin;--s:${(.7 + i * .37 % .8).toFixed(2)}"></i>`).join('');
  c.hidden = true; void c.offsetWidth; c.hidden = false; playCut(id);
  clearTimeout(cutin.t); cutin.t = setTimeout(() => { c.hidden = true; }, c.classList.contains('vfx') ? 1250 : 1000);
}
$('skillB').addEventListener('click', () => { if (game?.useSkill()) { play('skill'); $('skillCall').classList.remove('on'); } });
/** 寵物集滿：大隻的從按鈕跳出來、光圈擴散，每次集滿都提醒（以前一局只提醒第一次，所以不明顯） */
function palReadyFx(duo) { const p = $('palPop'); p.src = $('palFace').src; p.classList.remove('on'); $('palB').classList.remove('pop'); void p.offsetWidth; p.classList.add('on'); $('palB').classList.add('pop'); navigator.vibrate?.(30); play('palready'); palToldAt = performance.now(); clearTimeout(palNudge.w); palNudge.w = setTimeout(() => { if ($('palB').classList.contains('ready')) palNudge($('palB').classList.contains('duo')); }, 1250); }
function palNudge(duo) { palToldAt = performance.now(); const c = $('palCall'); c.textContent = duo ? '合體技好了，點我！' : '我準備好了，點我！'; c.classList.add('on'); clearTimeout(palNudge.t); palNudge.t = setTimeout(() => c.classList.remove('on'), 2600); }
$('palB').addEventListener('click', () => { const r = game?.usePal(); if (r) { $('palCall').classList.remove('on'); navigator.vibrate?.([20, 30, 40]); if (r === 'duo') play('palduo'); } });
$('shuffleB').addEventListener('click', () => { if (game?.shuffle()) play('magic'); });
addEventListener('keydown', e => {
  if ($('play').hidden || !game) return;
  if (e.code === 'Space') { e.preventDefault(); game.useSkill(); }
  if (e.code === 'KeyE' && !game.paused) $('palB').click();
  if (e.code === 'Escape') togglePause(true);
});
function togglePause(p) { if (!game || game.phase === 'done') return; game.paused = p; $('pauseM').hidden = !p; pauseMusic(p); }
$('pauseB').addEventListener('click', () => togglePause(true));
$('resumeB').addEventListener('click', () => togglePause(false));
$('quitB').addEventListener('click', () => { game?.destroy(); game = null; $('pauseM').hidden = true; backHome(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.phase === 'play') togglePause(true); else if (document.hidden) pauseMusic(true); else if (!game?.paused) pauseMusic(false); });

/** 打贏這關之後的下一關：同難度往後一關；還沒解鎖或打到底，就用第一個還沒過的關卡 */
const stageAfter = (id, diff) => stageOpen(save, id + 1, diff) ? { stage: id + 1, diff } : nextStage(save);
function end(r) {
  const lost = Boolean(r.stage && !r.stage.win);
  wake(); music(lost ? null : 'result'); if (lost) play('lose');
  const dg = duoGame;
  // 局末總分 × 主角等級倍數（經驗值照原始分數算，免得等級越高升級越快）
  const lvNow = save.owned[save.main]?.lv || 1, lvMul = levelMult(lvNow), rawScore = r.score;
  r = { ...r, raw: rawScore, score: Math.round(rawScore * lvMul) };
  const doneBefore = dailyDone();
  save.daily = dailyAfterGame(daily(), r);
  if (dailyDone() > doneBefore) setTimeout(() => toast('每日任務完成！回首頁領獎勵'), 1600);
  const o = save.owned[save.main];
  const gold = goldForScore(r.score) + r.bonusCoins;
  const gain = Math.round(expForScore(r.raw) * r.expMult);
  const before = o.lv, next = addExp(o.lv, o.exp, gain); o.lv = next.lv; o.exp = next.exp;
  const staked = dg && dg.kind !== 'coop';   // 經典對戰：這局遊戲幣先押著，比完再發
  if (!staked) save.coins += gold;
  $('rCoinBox').hidden = Boolean(staked);   // 對戰的遊戲幣在下方對戰結果顯示
  const st = r.stage, coop = dg?.kind === 'coop';
  // 雙打：這關自己有解鎖才記進度與首次獎勵（被隊友帶著打沒開的關卡不算）
  const won = st?.win && (!coop || stageOpen(save, st.id, st.diff)) ? winStage(save, st.id, st.diff) : null;
  if (won) { pick = stageAfter(st.id, st.diff); savePick(); }
  // 主按鈕：贏了往下一關、輸了再挑戰；雙打的關卡由房主選，隊友照舊顯示「再玩一次」
  const onward = won && (!dg || duo?.role === 'host') && !(pick.stage === st.id && pick.diff === st.diff);
  $('againT').textContent = onward ? '下一關' : lost && !dg ? '再挑戰一次' : '再玩一次';
  $('againB').querySelector('path').setAttribute('d', onward ? 'M5 12h13M12 5l7 7-7 7' : 'M20 7v5h-5M20 12a8 8 0 1 0-2 6');
  // 經典與闖關各記各的最高分與本週最高分
  if (save.week !== weekKey()) { save.week = weekKey(); save.weekBest = 0; save.sweekBest = 0; }
  const bk = st ? 'sbest' : 'best', wkk = st ? 'sweekBest' : 'weekBest';
  const best = !coop && r.score > (save[bk] || 0);
  if (!coop) { save[bk] = Math.max(save[bk] || 0, r.score); save[wkk] = Math.max(save[wkk] || 0, r.score); }   // 雙打的分數不進排行
  const sts = save.stats; sts.games++; sts.total += r.score; sts.longest = Math.max(sts.longest, r.longest); sts.skills += r.skills; sts.fevers += r.fevers;
  sts.topCombo = Math.max(sts.topCombo || 0, r.maxCombo || 0); sts.topSkills = Math.max(sts.topSkills || 0, r.skills || 0); sts.topFevers = Math.max(sts.topFevers || 0, r.fevers || 0);
  paintStageResult(st, won); paintBond(r.pal, st);
  persist(); syncGold();
  if (online() && !coop) loadRank({ op: 'save', score: r.score, main: save.main, token: GG.token() }, st ? 'stage' : 'classic');
  lastRaw = rawScore; lastGold = gold; lastSolo = !dg && !st;
  $('rChal').hidden = !(lastSolo && online());
  // 從挑戰書分頁「指定同事」開的這局：結算後直接問要不要送出
  if (chalAim && lastSolo && online() && Date.now() - chalAim.at < 5 * 60_000) { const to = chalAim.to; setTimeout(() => sendChallenge(to), 1200); }
  chalAim = null;
  duoEnd(dg, r, rawScore, st, gold);
  $('rBest').hidden = !best; $('rMain').src = heroImage(save.main)?.src || faceUrl(save.main); $('rMainName').textContent = save.main;
  $('rMain').alt = save.main;
  $('rLv').textContent = `Lv.${o.lv}`; $('rExp').style.width = '0';
  $('rUp').textContent = next.up ? `升級！Lv.${before} → Lv.${o.lv}` : `經驗 +${gain}`;
  $('rUp').classList.toggle('up', Boolean(next.up));
  const statIcons = [
    '<path d="m9 15 6-6M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1"/>',
    '<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
    '<path d="M12 2 9 9l-7 3 7 3 3 7 3-7 7-3-7-3z"/>',
    '<path d="M13 2c1 6-5 7-3 11 2 0 4-2 5-4 5 5 5 12-3 13C3 21 2 14 6 10c0 4 2 4 2 4-1-5 4-7 5-12z"/>'
  ];
  $('rList').innerHTML = [['最長連線', r.longest], ['最高連擊', r.maxCombo], ['技能', r.skills], ['Fever', r.fevers]].map(([a, b], i) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${statIcons[i]}</svg><b>${b}</b><span>${a}</span></li>`).join('');
  $('rCoin').textContent = '0';
  const sheet = $('resultM').firstElementChild; sheet.classList.remove('best', 'show'); sheet.classList.toggle('lost', lost); void sheet.offsetWidth;
  $('rBest').hidden = true; $('resultM').hidden = false; sheet.classList.add('show');
  $('resultM').querySelector('.res-content').scrollTop = 0;
  { const t = $('rTitle'), txt = t.textContent, n = { '打倒了！': 'win', '下班囉！': 'off', '闖關失敗': 'lose' }[txt]; if (n) t.innerHTML = `<img src="ui/t-${n}.webp?v=4" alt="${txt}">`; }   // 標題是生好的圖
  // 結算演出：分數跑表（滴滴聲）→ 新紀錄印章 → 遊戲幣跑表
  $('rLvMul').hidden = true;
  countUp($('rScore'), rawScore, 1300, true, () => {
    // 原始分數跑完 → 跳出「主角 Lv.X ×倍數」→ 分數再往上衝到最終分數
    $('rLvMul').innerHTML = `<img src="${faceUrl(save.main)}" alt="">${esc(save.main)} Lv.${lvNow} 加成 <b>×${lvMul.toFixed(2)}</b>`;
    $('rLvMul').hidden = false; $('rLvMul').classList.remove('land'); void $('rLvMul').offsetWidth; $('rLvMul').classList.add('land'); play(lvMul > 1 ? 'magic' : 'tap');
    countUp($('rScore'), r.score, lvMul > 1 ? 900 : 1, lvMul > 1, () => {
    const sc = $('rScore'); sc.classList.remove('land'); void sc.offsetWidth; sc.classList.add('land');
    if (best) { $('rBest').hidden = false; sheet.classList.toggle('best', !lost); }
    countUp($('rCoin'), gold, 700, true, () => { const c = $('rCoinBox'); c.classList.remove('land'); void c.offsetWidth; c.classList.add('land'); play('go'); });
    }, rawScore);
  });
  setTimeout(() => { $('rExp').style.width = o.lv >= LEVEL_MAX ? '100%' : `${o.exp / expNeed(o.lv) * 100}%`; }, 300);
  if (best && !lost) play('gacha');
}
/** 結算：夥伴親密度 */
function paintBond(pal, st) {
  const el = $('rPal'); el.hidden = !(pal && st); if (el.hidden) return;
  const was = save.bond[pal.id] || 0, a = bondLv(was), n = save.bond[pal.id] = was + bondGain(st.win, st.diff), b = bondLv(n);
  el.innerHTML = `<img src="ui/pal-${PALS[pal.id].no}.webp?v=1" alt="" width="54" height="54"><div><b>${pal.id}<small>${pal.uses ? `支援 ${pal.uses} 次${pal.duos ? `・合體 ${pal.duos} 次` : ''}` : '這局沒有出動'}</small></b>${hearts(b)}<span>${b > a ? `親密度升級！${bondText(b)}` : `親密度 +${n - was}・${bondLeft(n)}`}</span></div>`;
  el.classList.toggle('up', b > a); if (b > a) setTimeout(() => play('bondup'), 1400);
}
function paintStageResult(st, won) {
  const box = $('rStage');
  if (!st) { box.hidden = true; $('rTitle').textContent = '下班囉！'; return; }
  const m = monsterFor(st.id, st.diff); box.hidden = false;
  box.className = `res-stage ${st.win ? 'win' : 'lose'}`;
  $('rTitle').textContent = st.win ? '打倒了！' : '闖關失敗';
  box.innerHTML = `<img src="${monsterUrl(m)}" alt=""${hueStyle(m)}><div><b>第 ${m.id} 關 ${m.name}<span class="mon-diff ${m.diff}">${m.diffName}</span></b>
    ${st.win ? '' : `<span class="mon-left"><i style="width:${Math.max(3, Math.min(100, st.hpLeft * 100))}%"></i></span>`}
    <small>${st.win ? (st.left ? `剩 ${st.left} 秒擊倒・時間獎勵 +${fmt(st.bonus)}` : '最後關頭逆轉擊倒！') : `時間到，怪物還剩 ${Math.max(1, Math.round(st.hpLeft * 100))}% 血量`}</small>
    ${won?.first ? `<span class="first">首次通過 <i class="coin-ico"></i>+${fmt(won.coin)}</span>` : ''}</div>`;
}
function countUp(el, to, dur = 900, ticks = false, done, from = 0) {
  const t0 = performance.now(); let last = 0;
  const f = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
    if (ticks && t - last > 70 && p < 1) { last = t; play('tick'); }
    if (p < 1) requestAnimationFrame(f); else done?.(); };
  requestAnimationFrame(f);
}
function backHome() { music(null); $('resultM').hidden = true; $('play').hidden = true; $('home').hidden = false; paintHome(); }
$('homeB').addEventListener('click', () => { game?.destroy(); game = null; duoGame = null; backHome(); });
$('againB').addEventListener('click', () => {
  if (duoGame) { $('resultM').hidden = true; game?.destroy(); game = null; music(null); duoGame = null; backHome(); openDuo(); return; }
  $('resultM').hidden = true; game?.destroy(); game = null; music(null);
  save.items = lastItems.filter(id => true); while (cost() > save.coins) save.items.pop(); persist(); paintItems();
  $('play').hidden = true; $('home').hidden = false; paintHome();
  if (mode === 'stage' && stageOpen(save, pick.stage, pick.diff)) { chap = chapterOf(pick.stage); open('itemsM'); } else openPlay();   // 關卡已經決定好，不用再繞回選關清單
});
const embedded = query.has('embed') && parent !== window;
$('exitB').addEventListener('click', e => { if (embedded) { e.preventDefault(); parent.postMessage({ type: 'expeditionExit' }, location.origin); return; } if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } });


// ==== 雙人（2026-12-24 Machi）====
// 經典模式：即時挑戰（兩人同時玩 60 秒，比原始分數）＋挑戰書（事後比分，Worker headsChallenge）。
// 闖關模式：即時雙打，兩人各自的盤面打同一隻怪（血量 ×COOP_HP），傷害即時同步。
// 比分一律用「原始分數」（不乘主角等級倍數）；技能等級照算。不能帶開局道具。
// 經典對戰獎勵（Machi 定的）：贏家拿自己這局的遊戲幣＋對方這局的遊戲幣，輸家 0，平手各拿各的。對方中途離線就拿自己的。
const COOP_HP = 1.8;
let duo = null, duoGame = null, lastRaw = 0, lastGold = 0, lastSolo = false, chalBox = null, duoTab = 'live', chalAim = null;
const NET = window.HeadsNet;
const duoKind = () => mode === 'classic' ? 'classic' : 'stage';
function paintDuoStrip() {
  const cl = mode === 'classic';
  $('duoT').textContent = cl ? '經典對戰' : '闖關雙打';
  $('duoS').textContent = cl ? '即時比分或丟挑戰書・贏家拿走雙方獎金' : '和同事一起打同一隻怪';
  $('duoDot').hidden = !(cl && chalBox?.incoming?.length);
}
/** 結算勝負獎金：贏＝自己＋對方的這局遊戲幣、平手＝自己的、輸＝0 */
function duoReward(res, mine, theirs) {
  const coin = res === 'win' ? mine + theirs : res === 'draw' ? mine : 0;
  if (coin) { save.coins += coin; persist(); paintCoins(); syncGold(); }
  return coin;
}
const stakeText = (res, coin, theirs) => res === 'win' ? `贏得雙方獎金 <i class="coin-ico"></i>+${fmt(coin)}${theirs ? `（含對方 ${fmt(theirs)}）` : ''}` : res === 'draw' ? `平手，拿回自己的 <i class="coin-ico"></i>+${fmt(coin)}` : '這局的遊戲幣歸對方';
const resOf = (a, b) => a > b ? 'win' : a < b ? 'lose' : 'draw';
function openDuo() {
  if (!save.main) return;
  duoTab = mode === 'classic' ? duoTab : 'live';
  paintDuo(); open('duoM');
  if (mode === 'classic') loadChallenges();
  lobbyTick();
}
function paintDuo() {
  const cl = (duo?.mode || duoKind()) === 'classic';
  $('duoTitle').textContent = cl ? '經典對戰' : '闖關雙打';
  $('duoTabs').hidden = !cl;
  document.querySelectorAll('#duoTabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === duoTab));
  $('duoLive').hidden = cl && duoTab !== 'live'; $('duoMail').hidden = !cl || duoTab !== 'mail';
  $('mailDot').hidden = !chalBox?.incoming?.length;
  $('duoNote').textContent = cl ? '兩個人同時玩 60 秒，比原始分數（不乘等級倍數）。贏家拿走雙方這局的遊戲幣，輸家沒有，平手各拿各的。'
    : `兩個人各自連線，一起打同一隻怪（血量 ×${COOP_HP}）。打的是在等待的人選的關卡；這關你有解鎖才會記進度。`;
  const meCard = { name: me || '訪客', main: save.main, lv: save.owned[save.main]?.lv || 1 };
  const card = (p, tag) => p ? `<div class="duo-p"><img src="${personUrl(p.name)}" alt=""><b>${esc(p.name)}</b><small>${tag}・主角 ${esc(p.main || '')} Lv.${p.lv || 1}</small></div>`
    : `<div class="duo-p wait"><span class="duo-spin"></span><b>等待對手…</b><small>${duo ? '同事按「連線」就會開始' : ''}</small></div>`;
  $('duoPair').innerHTML = card(meCard, duo?.peer ? (duo.role === 'host' ? '房主' : '加入') : '你') + `<i class="duo-vs">${cl ? 'VS' : '&'}</i>` + card(duo?.peer, duo?.role === 'host' ? '加入' : '房主');
  const waiting = !duo || (duo.role === 'host' && !duo.peer);
  $('duoBtns').hidden = !waiting; $('duoRoom').hidden = !duo || waiting && !(duoKind() === 'stage');
  paintWait();
  if (duo) {
    const st = duo.role === 'host' ? { stage: pick.stage, diff: pick.diff } : duo.cfg || {};
    $('duoStage').textContent = cl ? '經典模式・60 秒' : st.stage ? `第 ${st.stage} 關 ${monsterFor(st.stage, st.diff).name}・${diffOf(st.diff).name}` : '';
    $('duoPick').hidden = cl || duo.role !== 'host';
    $('duoGo').hidden = duo.role !== 'host' || !duo.peer; $('duoGo').textContent = '再來一場！';
    $('duoLeave').hidden = !duo.peer; $('duoLeave').textContent = '離開';
  }
}
$('duoB').addEventListener('click', () => { unlock(); openDuo(); });
$('duoTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; duoTab = b.dataset.tab; play('tap'); paintDuo(); if (duoTab === 'mail') loadChallenges(); else lobbyTick(); });
function duoHello() { duo?.link.send({ t: 'hi', name: me || '訪客', main: save.main, lv: save.owned[save.main]?.lv || 1, mode: duo.mode, cfg: duo.role === 'host' ? { stage: pick.stage, diff: pick.diff } : undefined }); }
async function duoStart(fn, label) {
  if (!NET) { toast('連線元件載入失敗，重新整理再試'); return; }
  $('duoNote').textContent = label; $('duoBtns').classList.add('busy');
  const r = await fn(); $('duoBtns').classList.remove('busy');
  if (!r) return; if (r.error) { toast(r.error); paintDuo(); return; }
  duo = { role: r.role, room: r.room, mode: duoKind(), peer: null, cfg: null };
  duo.link = NET.open(r, onDuoMsg, onDuoLost);
  duoHello(); paintDuo(); play('pick', 2);
}
// 等待名單（2026-12-24 Machi：不要房間碼，列出誰在等、按「連線」就玩）：打開雙人視窗就自己開房並登記
let lobby = [], lobbyTimer = 0, hosting = false;
async function lobbyApi(op) {
  if (!online()) return null;
  const st = duo?.role === 'host' ? duo : null;
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store', body: JSON.stringify({ action: 'headsLobby', token: GG.token(), op, kind: duoKind(),
    room: st?.room, main: save.main, lv: save.owned[save.main]?.lv || 1, stage: pick.stage, diff: pick.diff }) }); return await r.json(); } catch (e) { return null; }
}
async function ensureHosting() {
  if (duo || hosting || !NET || !online()) return;
  hosting = true; const r = await NET.create(); hosting = false;
  if (!r || r.error || $('duoM').hidden || duo) { if (r?.ws) r.ws.close(); return; }
  duo = { role: r.role, room: r.room, mode: duoKind(), peer: null, cfg: null };
  duo.link = NET.open(r, onDuoMsg, onDuoLost);
  duoHello(); lobbyTick(); paintDuo();
}
async function lobbyTick() {
  clearTimeout(lobbyTimer);
  const live = !$('duoM').hidden && !(duoKind() === 'classic' && duoTab !== 'live');
  if (!live || duoGame) return;
  if (!duo) ensureHosting();
  if (!duo || !duo.peer) {
    const j = await lobbyApi(duo?.role === 'host' && !duo.peer ? 'wait' : 'list');
    if (j?.ok) { lobby = j.waiting || []; paintWait(); }
  }
  lobbyTimer = setTimeout(lobbyTick, 4000);
}
function paintWait() {
  if (!online()) { $('duoWaitH').textContent = '登入設計需求系統後，才看得到等待中的同事'; $('duoWait').innerHTML = ''; return; }
  const cl = duoKind() === 'classic';
  $('duoWaitH').textContent = lobby.length ? '正在等待的同事' : '目前沒有人在等，你已經在等待名單上，同事打開就看得到你';
  $('duoWait').innerHTML = lobby.map(e => `<li><img src="${personUrl(e.name)}" alt=""><div><b>${esc(e.name)}</b><small>主角 ${esc(e.main)} Lv.${e.lv}${cl ? '' : `・第 ${e.stage} 關 ${esc(diffOf(e.diff).name)}`}</small></div><button class="fat go" data-room="${esc(e.room)}" type="button">連線</button></li>`).join('');
}
$('duoWait').addEventListener('click', async e => {
  const b = e.target.closest('[data-room]'); if (!b || !NET) return;
  b.disabled = true; play('tap');
  const room = b.dataset.room; lobbyApi('leave'); duoLeave(true);
  const r = await NET.join(room);
  if (!r || r.error) { toast(r?.error ? '對方已經開始或離開了，換一位試試' : '連線失敗'); paintDuo(); lobbyTick(); return; }
  duo = { role: r.role, room: r.room, mode: duoKind(), peer: null, cfg: null };
  duo.link = NET.open(r, onDuoMsg, onDuoLost); duoHello(); paintDuo(); play('pick', 2);
});
/** 房主：有人連進來就自動開始（關卡用房主目前選的） */
function autoGo() {
  if (!duo?.peer || duo.role !== 'host' || duoGame) return;
  if (duo.mode === 'stage' && !stageOpen(save, pick.stage, pick.diff)) { pick = nextStage(save); savePick(); }
  const cfg = { mode: duo.mode, stage: pick.stage, diff: pick.diff };
  duo.link.send({ t: 'go', ...cfg }); setTimeout(() => duoPlay(cfg), 350);
}
function duoLeave(quiet) { if (duo) { if (duo.role === 'host') lobbyApi('leave'); duo.link.close(); duo = null; } NET?.cancel(); if (!quiet) paintDuo(); }
$('duoLeave').addEventListener('click', () => { duoLeave(); play('tap'); lobbyTick(); });
// 關掉雙人視窗：還沒開打就離開房間、從等待名單拿掉
document.querySelector('#duoM [data-close]').addEventListener('click', () => { clearTimeout(lobbyTimer); if (!duoGame) duoLeave(true); });
$('duoPick').addEventListener('click', () => { close('duoM'); duoPicking = true; openStage(); });
let duoPicking = false;
$('duoGo').addEventListener('click', () => {
  if (!duo?.peer || duo.role !== 'host') return;
  if (duo.mode === 'stage' && !stageOpen(save, pick.stage, pick.diff)) { toast('先選一個你已經解鎖的關卡'); return; }
  const cfg = { mode: duo.mode, stage: pick.stage, diff: pick.diff };
  duo.link.send({ t: 'go', ...cfg }); setTimeout(() => duoPlay(cfg), 350);
});
function duoPlay(cfg) {
  if (!duo) return;
  document.querySelectorAll('.modal').forEach(m => { if (m.id !== 'resultM') m.hidden = true; });
  duoGame = { kind: cfg.mode === 'classic' ? 'versus' : 'coop', peer: duo.peer, peerScore: 0, peerDealt: 0, peerEnd: null, myEnd: null, buf: 0, dealt: 0, sentAt: 0, lost: false };
  startGame([], { mode: cfg.mode, stage: cfg.stage, diff: cfg.diff, coop: cfg.mode !== 'classic' });
  paintDuoBar();
}
function duoFlush() { if (duoGame?.buf > 0 && duo) { duo.link.send({ t: 'dmg', d: duoGame.buf }); duoGame.buf = 0; } }
function paintDuoBar() {
  const g = duoGame, bar = $('duoBar'); bar.hidden = !g || g.kind === 'chal';
  if (!g || g.kind === 'chal') return;
  const p = g.peer || {}; $('duoFace').src = personUrl(p.name); $('duoName').textContent = p.name || '對手';
  $('duoInfo').textContent = g.lost ? '離線了' : g.kind === 'versus' ? fmt(g.peerScore) : `已打 ${fmt(g.peerDealt)}`;
  bar.classList.toggle('coop', g.kind === 'coop'); bar.classList.toggle('ahead', g.kind === 'versus' && g.peerScore > (game?.score || 0));
}
function onDuoMsg(m) {
  if (!duo) return;
  if (m.t === 'hi') { const first = !duo.peer; duo.peer = { name: String(m.name || '同事').slice(0, 12), main: String(m.main || '').slice(0, 12), lv: Number(m.lv) || 1 };
    if (duo.role === 'guest' && m.mode) { duo.mode = m.mode === 'stage' ? 'stage' : 'classic'; duo.cfg = m.cfg || null; }
    if (first) { duoHello(); play('magic'); toast(`${duo.peer.name} 連線了，準備開始！`); if (duo.role === 'host') { lobbyApi('leave'); setTimeout(autoGo, 1200); } } if (!$('duoM').hidden) paintDuo(); return; }
  if (m.t === 'go' && duo.role === 'guest') { duoPlay({ mode: m.mode === 'stage' ? 'stage' : 'classic', stage: Number(m.stage) || 1, diff: String(m.diff || 'easy') }); return; }
  const g = duoGame; if (!g) return;
  if (m.t === 'sc') { g.peerScore = Number(m.s) || 0; paintDuoBar(); }
  if (m.t === 'dmg' && g.kind === 'coop') { const d = Math.max(0, Math.min(1e5, Number(m.d) || 0)); g.peerDealt += d; game?.applyRemote(d); paintDuoBar(); }
  if (m.t === 'heal' && g.kind === 'coop') game?.applyRemote(-Math.max(0, Math.min(1e5, Number(m.v) || 0)));
  if (m.t === 'down' && g.kind === 'coop' && game?.mon && !game.mon.dead) game.applyRemote(game.mon.hp);
  if (m.t === 'end') { g.peerEnd = { raw: Number(m.raw) || 0, score: Number(m.score) || 0, dealt: Number(m.dealt) || 0, gold: Math.max(0, Math.min(1000, Number(m.gold) || 0)) }; duoShow(); }
}
function onDuoLost() {
  const g = duoGame; duo = null;
  if (g && !g.peerEnd) { g.lost = true; paintDuoBar(); toast('對方離線了'); duoShow(); }
  if (!$('duoM').hidden) paintDuo();
}
/** 一局結束：雙人局送出自己的分數，等對方也結束再比；挑戰書則送到伺服器比 */
function duoEnd(g, r, raw, st, gold) {
  $('rDuo').hidden = !g; if (!g) return;
  g.myEnd = { raw, score: r.score, win: Boolean(st?.win), gold };
  if (g.kind === 'chal') { duoChalReply(g, raw, gold); return; }
  duoFlush(); duo?.link.send({ t: 'end', raw, score: r.score, dealt: g.dealt, gold });
  duoShow();
}
function duoShow() {
  const g = duoGame, box = $('rDuo'); if (!g || !g.myEnd || g.kind === 'chal') return;
  const p = g.peer || { name: '對手' };
  if (!g.peerEnd && !g.lost) { box.className = 'res-duo wait'; box.innerHTML = `<span class="duo-spin"></span>等 ${esc(p.name)} 結束…`; return; }
  if (g.kind === 'coop') {
    box.className = 'res-duo coop';
    box.innerHTML = `<b>${g.myEnd.win ? '一起打倒了！' : '差一點，再一起試一次！'}</b><small>你打了 ${fmt(g.dealt)}・${esc(p.name)} 打了 ${fmt(g.peerEnd?.dealt || g.peerDealt)}</small>`;
    return;
  }
  if (g.done) return; g.done = true;
  if (g.lost && !g.peerEnd) { const coin = duoReward('draw', g.myEnd.gold, 0); box.className = 'res-duo'; box.innerHTML = `<b>${esc(p.name)} 中途離線</b><small>這場不算勝負，拿回自己的 <i class="coin-ico"></i>+${fmt(coin)}</small>`; $('rCoin').textContent = fmt(coin); return; }
  const res = resOf(g.myEnd.raw, g.peerEnd.raw), coin = duoReward(res, g.myEnd.gold, g.peerEnd.gold);
  $('rCoin').textContent = fmt(coin);
  box.className = 'res-duo ' + res;
  box.innerHTML = `<b>${res === 'win' ? '你贏了！' : res === 'lose' ? '輸了，再來一場！' : '平手！'}</b>
    <span class="duo-sc"><i>你</i>${fmt(g.myEnd.raw)}<em>vs</em>${fmt(g.peerEnd.raw)}<i>${esc(p.name)}</i></span>
    <small>${stakeText(res, coin, res === 'win' ? g.peerEnd.gold : 0)}</small>`;
  if (res === 'win') play('gacha');
}
// ---- 挑戰書（經典模式，事後比分）----
async function chalApi(body) {
  if (!online()) return { ok: false, error: '登入設計需求系統後才能發挑戰書' };
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store', body: JSON.stringify({ action: 'headsChallenge', token: GG.token(), ...body }) }); return await r.json(); }
  catch (e) { return { ok: false, error: '連線失敗，稍後再試' }; }
}
async function loadChallenges() {
  if (!online()) { chalBox = null; paintMail(); return; }
  const j = await chalApi({ op: 'list' }); if (j.ok) { chalBox = j; settleMine(); } paintMail(); paintDuoStrip();
}
/** 自己發的挑戰書有人應戰了：結果出來時領獎（每位應戰者只算一次） */
function settleMine() {
  save.chalSeen = Array.isArray(save.chalSeen) ? save.chalSeen.slice(-200) : [];
  const msgs = [];
  for (const c of chalBox?.mine || []) for (const rp of c.replies) {
    const k = c.id + ':' + rp.name; if (save.chalSeen.includes(k)) continue;
    save.chalSeen.push(k); const res = resOf(c.score, rp.score), coin = duoReward(res, c.gold || 0, rp.gold || 0);
    if (save.chalStake) delete save.chalStake[c.id];
    msgs.push(`${rp.name} 應戰 ${res === 'win' ? '你贏了' : res === 'lose' ? '你輸了' : '平手'}${coin ? ` +${coin}` : ''}`);
  }
  // 過期沒人應戰（伺服器 7 天清掉）：押注退回
  const live = new Set((chalBox?.mine || []).map(c => c.id));
  for (const [id, v] of Object.entries(save.chalStake || {})) if (!live.has(id) && Date.now() - (v.at || 0) > 7 * 86400_000 - 60_000) {
    delete save.chalStake[id]; if (v.gold) { save.coins += v.gold; msgs.push(`挑戰書過期，退回 ${v.gold}`); }
  }
  if (msgs.length) { persist(); paintCoins(); syncGold(); toast('挑戰書結果：' + msgs.slice(0, 2).join('、')); }
}
function paintMail() {
  $('mailDot').hidden = !chalBox?.incoming?.length;
  if ($('mailTo').options.length < 2) peopleOptions($('mailTo'), '');
  $('mailNew').hidden = !online();
  if (!online()) { $('mailList').innerHTML = ''; $('mailNote').textContent = '登入設計需求系統後，才能收發挑戰書'; return; }
  if (!chalBox) { $('mailList').innerHTML = ''; $('mailNote').textContent = '讀取中…'; return; }
  const ago = t => { const h = Math.floor((Date.now() - t) / 3600_000); return h < 1 ? '剛剛' : h < 24 ? `${h} 小時前` : `${Math.floor(h / 24)} 天前`; };
  const face = n => `<img src="${personUrl(n)}" alt="">`;
  const rows = [
    ...chalBox.incoming.map(c => `<li class="in">${face(c.from)}<div><b>${esc(c.from)} 向${c.to ? '你' : '大家'}挑戰</b><small>經典模式・${fmt(c.score)} 分・${ago(c.at)}</small></div><button class="fat go" data-acc="${esc(c.id)}" type="button">應戰</button></li>`),
    ...chalBox.mine.map(c => `<li class="mine">${face(me)}<div><b>我的挑戰書・${fmt(c.score)} 分</b><small>${c.to ? `給 ${esc(c.to)}` : '給大家'}・${ago(c.at)}${c.replies.length ? '' : '・還沒人應戰'}</small>
      ${c.replies.map(rp => `<span class="rp ${resOf(c.score, rp.score)}">${esc(rp.name)} ${fmt(rp.score)}</span>`).join('')}</div></li>`),
    ...chalBox.answered.map(c => { const rp = c.replies.find(x => x.name === me); const res = resOf(rp.score, c.score);
      return `<li class="done">${face(c.from)}<div><b>應戰 ${esc(c.from)}・${res === 'win' ? '贏' : res === 'lose' ? '輸' : '平手'}</b><small>你 ${fmt(rp.score)} vs ${fmt(c.score)}・${ago(rp.at)}</small></div></li>`; }),
  ];
  $('mailList').innerHTML = rows.join('');
  $('mailNote').textContent = rows.length ? '挑戰書 7 天後過期' : '還沒有挑戰書。也可以在經典模式結算畫面按「用這個分數發起挑戰」';
}
$('mailList').addEventListener('click', e => {
  const b = e.target.closest('[data-acc]'); if (!b) return;
  const c = chalBox?.incoming.find(x => x.id === b.dataset.acc); if (!c) return;
  close('duoM'); duoGame = { kind: 'chal', chal: c }; toast(`應戰 ${c.from}：要超過 ${fmt(c.score)} 分（原始分數）`);
  startGame([], { mode: 'classic' }); paintDuoBar();
});
async function duoChalReply(g, raw, gold) {
  const box = $('rDuo'); box.className = 'res-duo wait'; box.innerHTML = '<span class="duo-spin"></span>送出成績…';
  const j = await chalApi({ op: 'reply', id: g.chal.id, score: raw, main: save.main, gold });
  if (!j.ok) { const coin = duoReward('draw', gold, 0); box.className = 'res-duo'; box.innerHTML = `<b>${esc(j.error || '送出失敗')}</b><small>拿回自己的 <i class="coin-ico"></i>+${fmt(coin)}</small>`; $('rCoin').textContent = fmt(coin); return; }
  chalBox = j; const res = resOf(raw, g.chal.score), coin = duoReward(res, gold, g.chal.gold || 0); $('rCoin').textContent = fmt(coin);
  box.className = 'res-duo ' + res;
  box.innerHTML = `<b>${res === 'win' ? '挑戰成功！' : res === 'lose' ? '挑戰失敗' : '平手！'}</b><span class="duo-sc"><i>你</i>${fmt(raw)}<em>vs</em>${fmt(g.chal.score)}<i>${esc(g.chal.from)}</i></span><small>${stakeText(res, coin, res === 'win' ? g.chal.gold || 0 : 0)}</small>`;
  paintDuoStrip();
}
function peopleOptions(sel, pickName) {
  sel.innerHTML = `<option value="">任何同事都可以應戰</option>` + PEOPLE.filter(n => n !== me && !isGone(n)).map(n => `<option value="${esc(n)}">指定：${esc(n)}</option>`).join('');
  sel.value = pickName && PEOPLE.includes(pickName) && !isGone(pickName) ? pickName : '';
}
function openChal(to = '') {
  peopleOptions($('chalTo'), to);
  $('chalNote').textContent = `用這局的原始分數 ${fmt(lastRaw)} 發挑戰書，並押上這局的 ${fmt(lastGold)} 遊戲幣。對方玩一局經典模式比分數：贏家拿走雙方的遊戲幣，輸家沒有，平手各拿各的。7 天沒人應戰就退回。`;
  open('chalM');
}
$('rChal').addEventListener('click', () => openChal());
$('mailPlay').addEventListener('click', () => {
  if (!online()) { toast('登入設計需求系統後才能發挑戰書'); return; }
  chalAim = { to: $('mailTo').value, at: Date.now() }; close('duoM');
  toast(chalAim.to ? `玩一局，用分數挑戰 ${chalAim.to}` : '玩一局，用分數挑戰大家'); startGame([], { mode: 'classic' });
});
async function sendChallenge(to) {
  if (save.coins < lastGold) { toast('遊戲幣不夠押這局的獎金'); return false; }
  $('chalSend').disabled = true;
  const j = await chalApi({ op: 'create', score: lastRaw, main: save.main, to, gold: lastGold });
  $('chalSend').disabled = false;
  if (!j.ok) { toast(j.error || '送出失敗'); return false; }
  save.coins -= lastGold; save.chalStake = { ...(save.chalStake || {}), [j.challenge.id]: { gold: lastGold, at: Date.now() } }; persist(); paintCoins(); syncGold();
  chalBox = j; close('chalM'); $('rChal').hidden = true; toast(`挑戰書送出了！${to ? `已送給 ${to}` : '大家都能應戰'}（押 ${fmt(lastGold)}）`); play('go');
  return true;
}
$('chalSend').addEventListener('click', () => sendChallenge($('chalTo').value));

// ---- 開始 ----
paintHome();
// 排名與遊戲幣不必等大頭圖，先送出；圖好了再重畫一次
syncGold(); loadRank();
monstersReady.then(() => { if (!$('stageM').hidden) paintStage(); });
ready.then(() => {
  paintHome();
  if (save.starter > 0 && (!save.main || save.starter === STARTER_PULLS)) { gachaIdle(); paintGacha(); open('gachaM'); toast(`歡迎！新手禮送你 ${save.starter} 次免費轉蛋`); }
  else if (save.starter > 0) toast(`還有 ${save.starter} 次免費轉蛋`);
  // 更新公告：每台裝置看一次（新玩家正在轉新手蛋時先不打擾）；換新公告時改 NEWS_ID 與 index.html 的 #newsM 內容
  else if (localStorage.getItem('headsNews') !== NEWS_ID) open('newsM');
});
// 新同事剛做好的角色：清單到了再補進名單，排名、雙人名單就會換成他的頭
newcomers.then(list => { if (!list.length) return; PEOPLE.push(...list); if (!game) paintHome(); cloudSync(); });   // 再同步一次，之前不認得的新同事角色才會從雲端補回來
newcomers.then(() => { known = true; greet(); });
for (const id of ['newsM', 'gachaM', 'resultM']) if ($(id)) new MutationObserver(() => { if ($(id).hidden) setTimeout(greet, 350); }).observe($(id), { attributes: true, attributeFilter: ['hidden'] });   // 別的視窗關掉後再介紹
$('hiGo').addEventListener('click', () => { close('hiM'); $('gachaB').click(); });
$('hiOk').addEventListener('click', () => { close('hiM'); play('tap'); });
const NEWS_ID = '2027-01-01-pals';
const seenNews = () => { localStorage.setItem('headsNews', NEWS_ID); $('newsDot').hidden = true; };
$('newsDot').hidden = localStorage.getItem('headsNews') === NEWS_ID;
$('newsB').addEventListener('click', () => { unlock(); play('tap'); open('newsM'); });
$('newsOk').addEventListener('click', () => { seenNews(); close('newsM'); play('tap'); });
document.querySelector('#newsM [data-close]').addEventListener('click', seenNews);
// 測試用：本機可以從主控台看狀態
if (local) window.__heads = { get save() { return save; }, get game() { return game; } };
