// 畫面與操作。規則在 logic.js。
import * as G from './logic.js?v=14';
import { art } from './art.js';
import * as audio from './audio.js';
import { celebrate, afterParty, scene } from './effects.js';
import { talk } from './talk.js';
import { startTutorial, tutorialEvent, stopTutorial, tutorialOn } from './tutorial.js';
import { openHome, refreshHome, setSaveState } from './home.js?v=15';
import { createCloudSave } from './savesync.js';
import * as cloud from './cloud.js?v=14';
import { badges, projects, themes, submitProject, decorate } from './office.js?v=14';
import { ranking } from './home.js?v=15';
import { furnished, editRoom } from './room.js?v=14';
import { annual, finishStage, roadmap } from './year.js?v=14';
import { DAILY_NEED, DAILY_ENERGY, nextDayIn, dailyTasks, countDaily, atLeastDaily, claimDaily } from './daily.js?v=3';
import { newsHTML, unread, markRead } from './news.js?v=1';
import { GHOST, face, onFaces, wantFace } from './chars.js';
const { me, sync } = cloud;

// 存檔依身分分開，同一台電腦換人登入不會拿到別人的進度
const BASE_KEY = 'officeMergeSave';
const KEY = me ? `${BASE_KEY}:${me}` : BASE_KEY;
try {
  // 還沒登入前玩的進度，交給第一個登入的人
  if (me && !localStorage.getItem(KEY) && localStorage.getItem(BASE_KEY)) { localStorage.setItem(KEY, localStorage.getItem(BASE_KEY)); localStorage.removeItem(BASE_KEY); }
} catch (e) {}
const $ = id => document.getElementById(id);
const img = o => o.machine ? `art/machine-${o.line}.png` : o.gen ? art(o.line) : `items/${o.line}${o.lv}.png`;
const coin = () => `<img src="${art('coin')}" alt="遊戲幣">`;

let state = load();
let sel = null;        // { a, i }
let drag = null;
let fx = {};           // 本次重畫要播動畫的格子

function load() {
  try { const s = G.upgradeSave(JSON.parse(localStorage.getItem(KEY))); if (G.isValidSave(s)) return s; } catch (e) {}
  return G.newGame();
}
// player＝玩家做了動作（要上雲端）；回能量、開啟遊戲這類只寫本機
function save(player = true) {
  if (player) state.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  if (player) { cloudSave.changed(); queueDex(); noticeDaily(); }
  if (!state.gold || state.gold.shown !== state.coins) queueWallet();
}

/* ---------- 遊戲幣錢包：翻身記的遊戲幣和其他小遊戲共用一個雲端餘額 ---------- */
let cloudSeen = false;   // 雲端存檔讀成功過才對帳，免得拿這台的舊存檔併入錢包
const goldWallet = window.GameGold.wallet({
  game: 'merge',
  getSave: () => state,
  send: cloud.gold,
  persist: changed => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    if (changed) { cloudSave.changed(); $('coins').textContent = state.coins; }
  },
});
const syncWallet = () => (cloudSeen && cloud.canUseEnergy() ? goldWallet.sync() : null);
let walletTimer;
function queueWallet() {
  clearTimeout(walletTimer);
  walletTimer = setTimeout(syncWallet, 3000);
}

// 新拿到的物件同步到元宇宙圖鑑
let dexTimer;
function queueDex() {
  clearTimeout(dexTimer);
  dexTimer = setTimeout(async () => {
    const machines = Object.fromEntries(G.MACHINES.slice(0, state.mach || 0).map(([line]) => ['M' + line, true]));   // 拿到的合成機也記進圖鑑
    const added = await cloud.syncDex({ ...state.seen, ...machines });
    if (added && !$('home').open) toast(`元宇宙圖鑑新增 ${added} 款！`);
  }, 600);
}

/* ---------- 雲端存檔：玩到哪記到哪，換裝置接著玩 ---------- */
const SYNC_KEY = `officeMergeSync:${me}`;
const SAVE_TEXT = {
  off: me ? '進度只存在這台裝置：請回網站登入' : '訪客：進度只存在這台裝置',
  loading: '正在讀取雲端進度…', saving: '進度上傳中…', saved: '進度已存到雲端',
  offline: '連不上雲端，進度先存在這台裝置，會自動重傳', old: '遊戲有新版本：請重新整理頁面', login: '登入已過期：請回網站重新登入，進度先存在這台裝置',
};
// 本機預覽沒接假後端時 API 是空的
let lastSaveStatus = '';
const cloudSave = createCloudSave({
  enabled: cloud.canUseEnergy(),
  request: cloud.saveData,
  readMeta: () => { try { return JSON.parse(localStorage.getItem(SYNC_KEY) || 'null'); } catch (e) { return null; } },
  writeMeta: m => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(m)); } catch (e) {} },
  getState: () => state,
  adopt,
  onStatus: s => {
    if (s === 'saved') cloudSeen = true;
    if (s !== lastSaveStatus && (s === 'offline' || s === 'login' || s === 'old') && !$('home').open) toast(SAVE_TEXT[s]);
    lastSaveStatus = s;
    syncWarning(s);
    setSaveState(SAVE_TEXT[s], !ready && s === 'loading');
  },
});
let ready = false;   // 第一次讀檔完成前不能開始玩，免得剛玩的幾步被雲端蓋掉

// 進度沒有在上雲端時，畫面上一直掛著提醒（只跳一次提示容易被忽略，換裝置才發現沒記到）
function syncWarning(s) {
  const bad = me && ['off', 'login', 'offline', 'old'].includes(s);
  let bar = $('syncWarn');
  if (!bad) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'syncWarn'; document.body.append(bar); }
  bar.textContent = `⚠ ${SAVE_TEXT[s]}`;
}
// 切到別台玩過再回來（電腦視窗一直開著不會有切換事件）：隔一陣子沒同步，先讀雲端再讓人操作，免得在舊畫面上玩了又被換掉
const STALE_MS = 60000;
let resyncing = null;
function resync() {
  if (!cloud.canUseEnergy() || !ready) return null;
  return resyncing ||= (() => {
    const veil = document.createElement('div');
    veil.id = 'syncVeil'; veil.textContent = '同步進度中…';
    ($('home').open ? $('home') : document.body).append(veil);
    const timer = setTimeout(() => veil.remove(), 5000);   // 網路很慢時不一直擋著
    return cloudSave.load().then(claimEnergy).then(syncWallet).finally(() => { clearTimeout(timer); veil.remove(); resyncing = null; });
  })();
}
const stale = () => Date.now() - cloudSave.syncedAt > STALE_MS;
addEventListener('pointerdown', e => {
  if ($('home').open || cloudSave.status !== 'saved' || !stale() || !resync()) return;   // 只在原本同步正常時擋；登入過期、離線時不能卡住遊戲
  e.preventDefault(); e.stopPropagation();
}, true);
addEventListener('focus', () => { if (stale()) resync(); });
addEventListener('pageshow', e => { if (e.persisted) resync(); });

// 換成雲端那份進度
function adopt(data) {
  const next = G.upgradeSave(data);
  if (!G.isValidSave(next)) return false;
  const changedBoard = JSON.stringify(next.cells) !== JSON.stringify(state.cells) || next.done !== state.done;
  if (drag) { drag.ghost?.remove(); drag = null; }
  [...flights.keys()].forEach(land);
  if ($('panel').querySelector('.recipes, #office, #decorator')) $('panel').close();
  state = next; sel = null;
  applySocial(); markDaily();
  G.refill(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  render();
  refreshHome(state);
  if (changedBoard && ready) toast('已接續雲端上較新的進度');
  queueWallet();
  return true;
}

const at = p => (p.a === 'slot' ? state.slots : state.cells)[p.i];

let taskNeeds = [];   // 過關任務要的物品（含合成道具的材料）：棋盤上掛「任務」標籤
// 合成機倒數：時鐘轉圈＋剩餘時間
const clockHTML = m => `<i class="clock" style="--p:${Math.round((1 - m.wait / m.full) * 100)}"><b>${clock(m.wait)}</b></i>`;
function pieceHTML(o, anim) {
  if (o.machine) {
    const m = G.machineStatus(o);
    if (m.state === 'busy') wasCooling.add(o);
    const task = m.state === 'idle' && craftsToMake().some(r => G.RECIPES[r.lv - 1].line === o.line);
    const badge = m.state === 'busy' ? clockHTML(m) : m.state === 'done' ? '<i class="done">完成</i>' : task ? '<i class="done task">任務</i>' : '';
    return `<div class="item gen machine${m.state === 'busy' ? ' busy' : ''}${anim ? ' ' + anim : ''}"><img src="${img(o)}" alt="${G.nameOf(o)}">${badge}</div>`;
  }
  const cls = ['item', o.gen ? 'gen' : '', o.line === 'x' ? 'craft' : !o.gen && o.lv === G.MAX_LV ? 'max' : '', anim || ''].filter(Boolean).join(' ');
  const wait = o.gen ? G.genStatus(o).wait : 0;
  // 星星＝圖鑑等級（和圖鑑頁同一個數字）。機台等級只寫在下方說明欄
  const badge = o.gen ? `<i class="lv"><img src="${art('star')}" alt=""><b>${G.rankOf(state, o.line)}</b></i>${wait ? `<u class="cd">${clock(wait)}</u>` : ''}` : '';
  const tag = !o.gen && taskNeeds.some(r => same(o, r)) ? '<i class="tag">任務</i>' : '';
  return `<div class="${cls}${wait ? ' cooling' : ''}"><img src="${img(o)}" alt="${G.nameOf(o)}">${badge}${tag}</div>`;
}

const same = (a, b) => a && !a.box && !a.gen && a.line === b.line && a.lv === b.lv;
const owned = r => [...state.cells, ...state.slots].some(c => same(c, r));
// 任務要、但還沒做出來的合成道具
const jobFor = lv => state.cells.find(c => c?.machine && c.job?.lv === lv);
const craftsToMake = () => state.orders.flatMap(o => o.need).filter(r => r.line === 'x' && !owned(r) && !jobFor(r.lv));
// 合成道具的材料小圖（有了打勾）
const recipeMini = lv => `<span class="mini">${G.RECIPES[lv - 1].need.map(n => `<i class="${owned(n) ? 'ok' : ''}"><img src="${img(n)}" alt="${G.nameOf(n)}"></i>`).join('＋')}</span>`;

let cursor = 0;
function render() {
  const restoreFocus = $('board').contains(document.activeElement);
  if (sel && !at(sel)) sel = null;
  const isSel = (a, i) => sel && sel.a === a && sel.i === i ? ' sel' : '';
  const making = craftsToMake();
  const needs = [...state.orders.flatMap(o => o.need), ...making.flatMap(r => G.RECIPES[r.lv - 1].need)];
  const jobLines = new Set(making.map(r => G.RECIPES[r.lv - 1].line));
  const story = state.orders.find(o => o.story !== undefined);
  taskNeeds = [...(story?.need || []), ...making.flatMap(r => G.RECIPES[r.lv - 1].need)];
  $('board').innerHTML = state.cells.map((c, i) => {
    const wanted = needs.some(r => same(c, r)) || (c?.machine && jobLines.has(c.line) && G.machineStatus(c).state === 'idle') ? ' wanted' : '';
    const cls = `cell${i % 2 ? ' alt' : ''}${c && c.box ? ' boxed' : ''}${wanted}${isSel('cell', i)}`;
    const inner = !c ? '' : c.box ? `<img${fx[i] === 'open' ? ' class="pop-in"' : ''} src="${art('box')}" alt="紙箱">` : pieceHTML(c, fx[i]);
    const label = !c ? '空格' : c.box ? '紙箱' : G.nameOf(c);
    return `<div class="${cls}" role="button" tabindex="${cursor === i ? 0 : -1}" aria-label="${Math.floor(i/G.COLS)+1} 排 ${i%G.COLS+1} 格，${label}" data-a="cell" data-i="${i}">${inner}</div>`;
  }).join('');
  if (restoreFocus) $('board').children[cursor].focus({ preventScroll: true });
  $('slots').innerHTML = state.slots.map((o, i) => `<div class="slot${isSel('slot', i)}" data-a="slot" data-i="${i}">${o ? pieceHTML(o) : ''}</div>`).join('');
  const stage = G.stageInfo(state);
  $('orders').innerHTML = state.orders.map(o => {
    const ready = !!G.findNeed(state, o);
    const wants = o.need.map(r => {
      const has = [...state.cells, ...state.slots].some(c => same(c, r));
      const job = r.line === 'x' && !has && jobFor(r.lv);
      const station = r.line === 'x' && state.cells.find(c => c?.machine && c.line === G.RECIPES[r.lv-1].line);
      const badge = job ? (G.machineStatus(job).state === 'done' ? '取' : '製') : station && !station.job && !has && !G.craftPlan(state, r.lv).missing ? '合' : '';
      const mach = r.line === 'x' ? `<img class="by" src="art/machine-${G.RECIPES[r.lv - 1].line}.png" alt="">` : '';
      return `<button type="button" class="${has ? 'has' : ''}" data-line="${r.line}" data-lv="${r.lv}" title="看看 ${G.nameOf(r)} 的${r.line === 'x' ? '配方' : '圖鑑階段'}"><img src="${img(r)}" alt="${G.nameOf(r)}">${mach}${badge ? `<span class="jobTag">${badge}</span>` : ''}</button>`;
    }).join('');
    const story = o.story !== undefined, blocked = ready && G.needsSpace(state, o);
    const wait = story ? stage.goal - stage.have : 0;   // 劇情任務：一般訂單還差幾張
    wantFace(o.who);   // 新同事的頭像用到才讀
    const person = `<img class="face" src="${face(o.who)}" alt=""><div class="who">${o.who}</div>`;
    return `<article class="order${o.rush ? ' rush' : ''}${story ? ' story' : ''}${ready && wait <= 0 ? ' ready' : ''}${wait > 0 ? ' locked' : ''}">
      ${o.rush ? '<em>急件×2</em>' : ''}${story ? `<em>過關任務</em><button type="button" class="teller" data-story aria-label="看這一章的劇情">${person}</button>` : person}<div class="need">${wants}</div>
      <button type="button" class="deliver" data-order="${o.id}" ${ready && wait <= 0 ? '' : 'disabled'}>${wait > 0 ? `🔒 再 ${wait} 張` : `${blocked ? '需空位 ' : ready ? '交付 ' : ''}${coin()}${o.reward}`}</button></article>`;
  }).join('');
  $('coins').textContent = state.coins;
  $('stageNo').textContent = `第 ${stage.no} 關`;
  $('stageName').textContent = stage.ready ? '交過關任務！' : stage.name;
  $('stageCount').textContent = `${stage.have} / ${stage.goal}`;
  $('stageBar').style.width = stage.have / stage.goal * 100 + '%';
  const lv = G.levelInfo(state.xp);
  $('level').textContent = lv.level;
  $('xp').style.width = lv.have / lv.need * 100 + '%';
  renderEnergy();
  renderDaily();
  renderDesk();
  const gift = state.gifts[0];
  $('bGift').hidden = !gift;
  $('slotLabel').hidden = !!gift;
  if (gift) $('bGift').innerHTML = `<img src="${img(gift)}" alt="">領獎勵 ×${state.gifts.length}`;
  $('bDex').classList.toggle('new', state.lines.some(k => G.shardCost(state, k) && (state.shards[k] || 0) >= G.shardCost(state, k)));
  syncFlights();
  renderInfo();
  fx = {};
}

function genTip(o) {
  const { cap, left, wait } = G.genStatus(o);
  const merge = o.lv < G.GEN_MAX ? '兩台同級可合成' : '機台已最高級';
  return `機台 ${o.lv} 級・${wait ? `冷卻 ${clock(wait)}` : `還可點 ${left} / ${cap} 次・${merge}`}`;
}

// 每秒更新冷卻倒數；有產生器冷卻好了就重畫
let refreshAfterDrag = false;
const wasCooling = new WeakSet();
function renderCooling() {
  let ready = false, busy = false;
  for (const o of state.cells) {
    if (!o?.machine) continue;
    if (G.machineStatus(o).state === 'busy') { wasCooling.add(o); busy = true; } else if (wasCooling.delete(o)) ready = true;
  }
  for (const o of [...state.cells, ...state.slots]) {
    if (!o?.gen || o.machine) continue;
    if (G.genStatus(o).wait) { wasCooling.add(o); busy = true; } else if (wasCooling.delete(o)) ready = true;
  }
  if (drag) { if (ready) refreshAfterDrag = true; return; }
  if (refreshAfterDrag) { ready = true; refreshAfterDrag = false; }
  if ($('machLeft') && $('panel').open && machinePos) {
    const machine = at(machinePos);
    if (machine?.machine && G.machineStatus(machine).state === 'done') {
      machinePanel(machine.line, machinePos, machine.job.lv);
      ready = true;
    }
  }
  if (ready) { render(); audio.play('merge', 1); return; }
  if (!busy) return;
  document.querySelectorAll('[data-a]').forEach(el => {
    const o = at({ a: el.dataset.a, i: +el.dataset.i }), label = el.querySelector('.cd');
    const ring = el.querySelector('.clock');
    if (o?.machine && ring) { const m = G.machineStatus(o); ring.style.setProperty('--p', Math.round((1 - m.wait / m.full) * 100)); ring.firstElementChild.textContent = clock(m.wait); }
    else if (o?.gen && label) label.textContent = clock(G.genStatus(o).wait);
  });
  const mLeft = $('machLeft');
  if (mLeft && $('panel').open && machinePos) { const m = at(machinePos); if (m?.machine) mLeft.textContent = clock(G.machineStatus(m).wait); }
  // 只換文字，不重畫按鈕（每秒重畫會讓點擊失效）
  const tip = $('info').querySelector('.tip');
  if (sel && at(sel)?.machine && tip) tip.textContent = machineTip(at(sel));
  else if (sel && at(sel)?.gen && tip) tip.textContent = genTip(at(sel));
  const left = $('coolLeft');
  if (!left || !$('panel').open) return;
  const target = coolTarget();
  if (target) left.textContent = clock(G.genStatus(target).wait); else $('panel').close();
}

function renderInfo() {
  const o = sel && at(sel);
  if (!o) { $('info').innerHTML = '<div class="txt">點產生器拿物品，把兩個一樣的拖在一起合成。</div>'; return; }
  if (o.machine) { $('info').innerHTML = `<img src="${img(o)}" alt=""><div class="txt"><b>${G.nameOf(o)}</b><span class="tip">${machineTip(o)}</span></div><button type="button" class="unfreeze" id="bCraft">${G.machineStatus(o).state === 'done' ? '取出<br>道具' : '看<br>配方'}</button>`; return; }
  if (o.line === 'x') { $('info').innerHTML = `<img src="${img(o)}" alt=""><div class="txt"><b>${G.nameOf(o)}</b><span class="tip">${G.machineName(G.RECIPES[o.lv - 1].line)}做的道具，過關任務會用到</span></div><button type="button" class="unfreeze" id="bRecipe">看<br>配方</button>`; return; }
  // 物品：一顆按鈕告訴你是哪個產生器（哪條圖鑑）生出來的
  const tip = o.gen ? `<span class="tip">${genTip(o)}</span>` : `<button type="button" class="from" id="bFrom" title="看這條圖鑑"><img src="${art(o.line)}" alt=""><span>${G.LINES[o.line].gen}</span>›</button>`;
  $('info').innerHTML = `${o.gen ? `<img src="${img(o)}" alt="">` : ''}<div class="txt"><b>${o.gen ? `${G.LINES[o.line].gen} 圖鑑Lv.${G.rankOf(state, o.line)}` : G.nameOf(o)}</b>${tip}</div>` +
    (o.gen ? G.genStatus(o).wait ? '<button type="button" class="unfreeze" id="bCool">解除<br>冷卻</button>' : '' : `<button type="button" class="sell" id="bSell">出售<span>${coin()}${G.value(o.lv)}</span></button>`);
}

function machineTip(o) {
  const m = G.machineStatus(o);
  if (m.state === 'busy') return `製作「${G.CRAFT.items[m.lv - 1]}」中・還要 ${clock(m.wait)}`;
  if (m.state === 'done') return `「${G.CRAFT.items[m.lv - 1]}」做好了！點一下取出`;
  const job = craftsToMake().find(r => G.RECIPES[r.lv - 1].line === o.line);
  if (job) return `任務要「${G.nameOf(job)}」：點一下開始製作`;
  return `空著：點一下選配方，放入兩樣${G.LINES[o.line].gen}的物品開始製作`;
}

/* ---------- 創意合成機：選配方、放材料、等製作時間 ---------- */
let machinePos = null;
const minutes = min => min >= 60 ? `${min / 60} 小時` : `${min} 分鐘`;
// 過關任務要的合成道具（目前這關）
const wantedCraft = () => G.chapter(state)?.craft || [];
const haveMachine = line => G.MACHINES.slice(0, state.mach).some(([k]) => k === line);
// line＝哪一台的配方；pos＝那台合成機在棋盤上的位置（沒有就只看不做）。focus＝要標出的道具
function machinePanel(line, pos, focus = 0) {
  machinePos = pos ? { a: pos.a, i: pos.i } : null;
  const o = pos && at(pos), m = o?.machine ? G.machineStatus(o) : null;
  const name = lv => G.CRAFT.items[lv - 1];
  const at1 = G.MACHINES.find(([k]) => k === line)[1];
  const busy = !m ? (haveMachine(line) ? `<p class="hint">點棋盤上的${G.machineName(line)}才能開始製作（還在寄放區的話，先到左下角領出來）。</p>` : `<p class="hint">第 ${at1} 關過關後會送你一台${G.machineName(line)}。</p>`) :
    m.state === 'busy' ? `<div class="mach-busy"><img src="items/x${m.lv}.png" alt=""><div>正在製作「<b>${name(m.lv)}</b>」<br>還要 <b id="machLeft">${clock(m.wait)}</b></div></div>` :
    m.state === 'done' ? `<div class="mach-busy"><img src="items/x${m.lv}.png" alt=""><div>「<b>${name(m.lv)}</b>」做好了！<button type="button" class="buy" id="takeJob">取出道具</button></div></div>` : '';
  const priority = r => r.lv === focus ? 0 : wantedCraft().includes(r.lv) ? 1 : 2;
  const rows = G.recipesOf(line).sort((a,b) => priority(a) - priority(b)).map(r => {
    const want = wantedCraft().includes(r.lv);
    const plan = G.craftPlan(state, r.lv);
    const have = owned({ line: 'x', lv: r.lv });
    const parts = r.need.map((n,j) => `<span class="${plan.gaps[j] ? 'miss' : 'has'}"><img src="${img(n)}" alt="">${G.nameOf(n)}<small>${n.lv} 階 · ${plan.gaps[j] ? '未齊' : owned(n) ? '已備妥' : '可補齊'}</small></span>`).join('<i>＋</i>');
    const counts = {};
    for (const p of plan.used) counts[p.lv] = (counts[p.lv] || 0) + 1;
    const bill = Object.entries(counts).map(([lv,count]) => G.nameOf({line, lv:+lv}) + ' ×' + count).join('、');
    const total = r.need.reduce((sum,n) => sum + 2 ** (n.lv - 1), 0);
    const details = plan.missing ? `還差相當於 ${G.nameOf({line,lv:1})} ×${plan.missing}` : `消耗 ${bill}`;
    const action = plan.missing ? '材料不足' : have ? '再做一份' : plan.merged.length ? '補齊並製作' : '開始製作';
    return `<div class="recipe${want ? ' target' : ''}">${want ? '<em>過關任務</em>' : ''}<div class="parts">${parts}<i>→</i><span class="out"><img src="items/x${r.lv}.png" alt="">${name(r.lv)}<small>${have ? '已持有' : minutes(r.min)}</small></span></div>
      ${m?.state === 'idle' ? `<progress value="${total-plan.missing}" max="${total}" aria-label="備料進度"></progress><div class="foot"><small>${details}</small><button type="button" class="buy" data-craft="${r.lv}" ${plan.missing ? 'disabled' : ''}>${action}</button></div>` : ''}</div>`;
  }).join('');
  openPanel(G.machineName(line), `<div class="source"><img src="art/machine-${line}.png" alt=""><div>可用棋盤和暫存的低階物品補齊材料。<br><b>每交一張一般訂單，本關任務道具各省 10% 原工時。</b></div></div>${busy}<div class="recipes">${rows}</div>`);
  $('panel').scrollTop = 0;
  $('takeJob')?.addEventListener('click', () => { $('panel').close(); collectCraft(machinePos.i); });
  $('panelBody').querySelectorAll('[data-craft]').forEach(b => b.addEventListener('click', () => {
    const lv = +b.dataset.craft;
    if (owned({line:'x', lv}) && !confirm(`已持有「${name(lv)}」，確定要再做一份？`)) return;
    const res = G.assemble(state, machinePos.i, lv);
    if (!res) { audio.play('no'); toast('材料不夠'); return; }
    sel = { ...machinePos }; save(); render(); audio.play('merge', 3); $('panel').close();
    toast(`開始製作「${name(res.lv)}」，${minutes(G.RECIPES[res.lv - 1].min)}後完成`);
  }));
}
// 從道具或任務卡看配方：找做這個道具的那台機器
function recipePanel(lv) {
  const line = G.RECIPES[lv - 1].line, i = state.cells.findIndex(c => c?.machine && c.line === line);
  machinePanel(line, i < 0 ? null : { a: 'cell', i }, lv);
}
function collectCraft(i) {
  const res = G.collectCraft(state, i);
  if (!res) return false;
  if (res.full) { audio.play('no'); toast('棋盤滿了！先空出一格再取出'); return true; }
  sel = { a: 'cell', i: res.at }; save(); render(); audio.play('pop');
  popOut(i, res.at); toast(`做好了「${G.nameOf(res.item)}」！`);
  return true;
}
// 找棋盤上的合成機

let toastTimer;
function toast(text) {
  $('toast').textContent = text; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 1800);
}

/* ---------- 能量 ---------- */
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function renderEnergy() {
  const wait = G.nextEnergyIn(state);
  $('energy').textContent = state.energy;
  $('energyTime').textContent = wait ? clock(wait) : state.energy > G.ENERGY_MAX ? '超量' : '已滿';
  $('bEnergy').classList.toggle('low', state.energy === 0);
}
function tick() {
  const before = state.energy;
  G.refill(state);
  if (state.energy !== before) save(false);
  renderEnergy();
  renderDaily();
  renderCooling();
}
setInterval(tick, 1000);
addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* 雲端能量：撿道具與兌換的點數先記在後端，領下來才加進存檔 */
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} return ''; };
const CLAIM_KEY = `officeMergeClaim:${me}`, BUY_KEY = `officeMergeBuy:${me}`;
let claiming = null;
function claimEnergy() {
  if (!cloud.canUseEnergy()) return Promise.resolve(0);
  return claiming ||= (async () => {
    // 編號先存起來：回應遺失時用同一個編號重領，不會漏也不會重複
    const id = store(CLAIM_KEY) || crypto.randomUUID();
    store(CLAIM_KEY, id);
    const d = await cloud.energy('claim', { claimId: id });
    const got = G.addBonus(state, id, d.claimed);
    if (got) { save(); render(); audio.play('coin'); toast(`領到能量 +${got}`); }
    // 確定這筆已經進到雲端存檔才丟掉編號；否則下次用同一個編號再領一次（重複的不會加兩次）
    const stored = await cloudSave.flush();
    if (!d.claimed || (stored && state.claims?.includes(id))) store(CLAIM_KEY, '');
    return got;
  })().catch(() => 0).finally(() => { claiming = null; });
}
setInterval(() => { if (!document.hidden) claimEnergy(); }, 60000);
// 離開畫面立刻上傳；回來先看別台裝置有沒有玩過
addEventListener('visibilitychange', () => {
  if (document.hidden) { cloudSave.urgent(); cloudSave.flush(); } else resync();
});
addEventListener('pagehide', () => { cloudSave.urgent(); cloudSave.flush(); cloud.syncDex(state.seen, true); });
addEventListener('online', () => cloudSave.load());

async function exchangeBox() {
  const box = $('exchange');
  if (!box) return;
  if (!cloud.canUseEnergy()) { box.textContent = '登入網站後，可以用平台幣兌換能量。'; return; }
  box.textContent = '平台幣讀取中…';
  let info;
  try { info = await cloud.energy('status'); } catch (e) { box.textContent = `暫時無法兌換：${e.message}`; return; }
  if (!info.wallet) { box.textContent = '這個帳號沒有平台幣。'; return; }
  const pending = store(BUY_KEY), enough = info.balance >= info.price || pending;
  box.innerHTML = `<div>目前平台幣 <b>${info.balance}</b> 點</div><button type="button" class="buy" ${enough ? '' : 'disabled'}>用 ${info.price} 平台幣換 ${info.amount} 能量</button>${enough ? '' : '<div>平台幣不足</div>'}`;
  const button = box.querySelector('button');
  let armed = false;
  button.addEventListener('click', async () => {
    if (!armed) { armed = true; button.textContent = `再按一次確認扣 ${info.price} 平台幣`; button.classList.add('armed'); return; }
    button.disabled = true; button.textContent = '兌換中…';
    // 同一次兌換沿用同一個編號：網路中斷後再按不會重複扣款
    const requestId = store(BUY_KEY) || crypto.randomUUID();
    store(BUY_KEY, requestId);
    try {
      await cloud.energy('buy', { requestId });
      store(BUY_KEY, '');
      countDaily(state, 'buy'); save(); renderDaily();
      await claimEnergy();
      if ($('panel').open) energyPanel();
    } catch (e) {
      if (e.refused) store(BUY_KEY, '');
      toast(e.refused ? e.message : '連線中斷，請再按一次（不會重複扣款）');
      exchangeBox();
    }
  });
}

function energyPanel() {
  tick();
  const wait = G.nextEnergyIn(state);
  openPanel('能量', `<div class="big-num">${state.energy} / ${G.ENERGY_MAX}</div>
    <div id="coinShop"></div>
    <div id="exchange"></div>
    點一次產生器花 1 點，每分鐘回 1 點（關掉遊戲也會回）。<br>
    ${wait ? `下一點：${clock(wait)}　回滿約 ${G.ENERGY_MAX - state.energy} 分鐘` : '能量已滿！'}<br>
    升級送 ${G.LEVEL_REWARD.energy} 點、過關也會送能量（可超過上限）。能量用完時，合成、交付和販售都還能做。<br>
    在元宇宙撿地上的道具 +1、清掉四五樓的大便 +2 點能量；遊戲幣和平台幣也能換能量。`);
  coinBox();
  exchangeBox();
}

function coinBox() {
  const box = $('coinShop'), left = G.shopLeft(state), enough = state.coins >= G.COIN_PRICE && left > 0;
  box.className = 'shop';
  box.innerHTML = `<div>目前遊戲幣 <b>${state.coins}</b></div><button type="button" class="buy" ${enough ? '' : 'disabled'}>用 ${G.COIN_PRICE} 遊戲幣換 ${G.COIN_ENERGY} 能量</button><div>${left <= 0 ? '今天的次數用完了，明天再來' : `今天還可換 ${left} / ${G.COIN_DAILY} 次${enough ? '' : '・遊戲幣不足'}`}</div>`;
  const button = box.querySelector('button');
  let armed = false;
  button.addEventListener('click', () => {
    if (!armed) { armed = true; button.textContent = `再按一次確認扣 ${G.COIN_PRICE} 遊戲幣`; button.classList.add('armed'); return; }
    if (!G.buyEnergy(state)) return;
    countDaily(state, 'buy');
    save(); render(); audio.play('coin'); toast(`能量 +${G.COIN_ENERGY}`); energyPanel();
  });
}

/* ---------- 每日任務（規則在 daily.js） ---------- */
// 按讚、送券的次數以後端為準：先記在這裡，換成雲端存檔後再補回去
const socialToday = {};   // 代號 → { n, day }
const taipei = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
function applySocial() {
  let changed = false;
  for (const [id, v] of Object.entries(socialToday)) if (v.day === taipei()) changed = atLeastDaily(state, id, v.n) || changed;
  return changed;
}
function social(id, n) {
  socialToday[id] = { n, day: taipei() };
  if (ready && applySocial()) { save(); renderDaily(); }
}
cloud.onTicket(() => social('ticket', cloud.ticket.sentTo?.length || 0));

let dailySeen = null;   // 上次看到的完成數，多了就提示
function markDaily() { const { count } = dailyTasks(state); dailySeen = { day: state.daily.day, count }; }
function noticeDaily() {
  const { count, got } = dailyTasks(state);
  const more = count > (dailySeen?.day === state.daily.day ? dailySeen.count : 0);
  markDaily();
  if (!more || got) return;
  setTimeout(() => toast(count >= DAILY_NEED ? `每日任務達標！點「每日」領 ${DAILY_ENERGY} 能量` : `每日任務完成 ${count} / ${DAILY_NEED}`), 1900);   // 等訂單的提示先播完
}
function renderDaily() {
  const d = dailyTasks(state);
  const text = d.got ? '✓' : d.ready ? '領獎' : `${d.count}/${DAILY_NEED}`;
  for (const id of ['bDaily', 'bHomeDaily']) {
    const b = $(id), label = b.querySelector('b');
    if (label.textContent !== text) label.textContent = text;
    b.classList.toggle('ready', d.ready);
    b.classList.toggle('got', d.got);
  }
}
const taskIcon = icon => icon === 'zap' ? '<i class="zap"></i>' : icon === 'heart' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5.2 5.2 0 0 1 12 5.4a5.2 5.2 0 0 1 9.5 2.9C21.5 12 19 15.5 12 21Z"/></svg>' : `<img src="${icon}" alt="">`;
function dailyPanel() {
  const d = dailyTasks(state), left = Math.ceil(nextDayIn(Date.now()) / 60000);
  openPanel('每日任務', `<div id="daily">
    <div class="daily-prize${d.ready ? ' ready' : ''}"><i class="zap"></i><div><b>能量 +${DAILY_ENERGY}</b><small>完成任 ${DAILY_NEED} 個任務就能領</small>
      <span class="pips">${Array.from({ length: DAILY_NEED }, (_, i) => `<i class="${i < d.count ? 'on' : ''}"></i>`).join('')}</span></div>
      <button type="button" class="buy" data-daily-claim ${d.ready ? '' : 'disabled'}>${d.got ? '已領取' : d.ready ? '領取' : `${d.count} / ${DAILY_NEED}`}</button></div>
    <ul>${d.list.map(t => `<li class="${t.done ? 'done' : ''}"><span class="ico">${taskIcon(t.icon)}</span><div><b>${t.name}</b><div class="bar"><s style="width:${t.have / t.goal * 100}%"></s><span>${t.have} / ${t.goal}</span></div></div>
      ${t.done ? '<em>✓ 完成</em>' : `<button type="button" data-daily-go="${t.go}">前往</button>`}</li>`).join('')}</ul>
    <p class="hint">每天 00:00 換新，還剩 ${Math.floor(left / 60)} 小時 ${left % 60} 分，獎品當天要領。${cloud.canUseEnergy() ? '' : '<br>按讚和送券要先登入網站。'}</p></div>`);
  $('panel').scrollTop = 0;
}
$('bDaily').addEventListener('click', dailyPanel);
$('bHomeDaily').addEventListener('click', dailyPanel);
$('panelBody').addEventListener('click', e => {
  if (e.target.closest('[data-daily-claim]')) {
    const got = claimDaily(state);
    if (!got) { dailyPanel(); return; }
    save(); render(); cloudSave.flush(); $('panel').close();
    celebrate({ kind: 'level', medal: DAILY_NEED, title: '任務達成！', text: '每日任務獎品入袋', extra: `<div class="prize"><span title="能量"><i class="zap"></i>+${got}</span></div>`, button: '太好了' });
    return;
  }
  const go = e.target.closest('[data-daily-go]')?.dataset.dailyGo;
  if (!go) return;
  $('panel').close();
  if (go === 'energy') { energyPanel(); return; }
  if (go === 'home') { openHome(state); return; }
  if ($('home').open && !$('bStart').disabled) $('home').close();
});

/* ---------- 遊戲公告（內容在 news.js） ---------- */
function newsPanel() {
  openPanel('遊戲公告', newsHTML());
  $('panel').scrollTop = 0;
  markRead(); $('bNews').classList.remove('new');
}
$('bNews').classList.toggle('new', unread());
$('bNews').addEventListener('click', newsPanel);
$('panelBody').addEventListener('click', e => {
  if (e.target.closest('[data-news-ok]')) $('panel').close();
  else if (e.target.closest('[data-news-daily]')) dailyPanel();
});

/* ---------- 解除冷卻：遊戲幣或平台幣 ---------- */
const COOL_KEY = `officeMergeCool:${me}`;
const TICKET_KEY = `officeMergeTicketUse:${me}`;
let cooling = null;      // { pos, line }：面板正在處理哪一台
function coolTarget() {
  if (!cooling) return null;
  const o = at(cooling.pos);
  return o?.gen && o.line === cooling.line && G.genStatus(o).wait ? o : null;
}
function cooled() {
  sel = { ...cooling.pos };
  save(); render(); cloudSave.flush(); audio.play('coin'); $('panel').close();
  toast(`${G.LINES[cooling.line].gen}冷卻解除！`);
}
function coolPanel(pos) {
  cooling = { pos: { a: pos.a, i: pos.i }, line: at(pos).line };
  const o = coolTarget();
  if (!o) return;
  openPanel('解除冷卻', `<p class="hint">${G.nameOf(o)}還要 <b id="coolLeft">${clock(G.genStatus(o).wait)}</b>。解除後馬上可以再點 ${G.genStatus(o).cap} 次。</p><div id="coolTicket" class="shop"></div><div id="coolCoin" class="shop"></div><div id="coolPay" class="shop"></div>`);
  coolTicket($('coolTicket'));
  const box = $('coolCoin'), left = G.coolLeft(state), enough = state.coins >= G.COOL_PRICE && left > 0;
  box.innerHTML = `<div>目前遊戲幣 <b>${state.coins}</b></div><button type="button" class="buy" ${enough ? '' : 'disabled'}>用 ${G.COOL_PRICE} 遊戲幣解除</button><div>${left <= 0 ? '今天的次數用完了，明天再來' : `今天還可解除 ${left} / ${G.COOL_DAILY} 次${enough ? '' : '・遊戲幣不足'}`}</div>`;
  const button = box.querySelector('button');
  let armed = false;
  button.addEventListener('click', () => {
    if (!armed) { armed = true; button.textContent = `再按一次確認扣 ${G.COOL_PRICE} 遊戲幣`; button.classList.add('armed'); return; }
    if (G.buyCooldown(state, cooling.pos)) cooled();
  });
  coolWallet($('coolPay'));
}
// 同事送的冷卻券：用掉一張縮短 30 分鐘。先在後端扣券（同一個編號重送不會多扣），成功才套用到這台
async function coolTicket(box) {
  if (!cloud.canUseEnergy()) { box.textContent = '登入網站後，同事送的冷卻券才能使用。'; return; }
  box.textContent = '冷卻券讀取中…';
  let info;
  try { info = await cloud.tickets('status'); } catch (e) { box.textContent = `暫時無法讀取冷卻券：${e.message}`; return; }
  if (!box.isConnected) return;
  const pending = store(TICKET_KEY), enough = info.count > 0 || pending;
  const day = new Date(info.next).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Taipei' });
  box.innerHTML = `<div>同事送的冷卻券 <b>${info.count}</b> 張${info.count ? `（最近 ${day} 到期）` : ''}</div><button type="button" class="buy" ${enough ? '' : 'disabled'}>${pending ? '用券（上次已扣的那張，不重複扣）' : `用 1 張券消除 ${info.minutes} 分鐘冷卻`}</button>${enough ? '' : '<div>沒有券。到首頁大廳，同事也可以送你。</div>'}`;
  const button = box.querySelector('button');
  button.addEventListener('click', async () => {
    if (!coolTarget()) return;
    button.disabled = true; button.textContent = '處理中…';
    const useId = store(TICKET_KEY) || crypto.randomUUID();
    store(TICKET_KEY, useId);
    try {
      await cloud.tickets('use', { useId });
      const target = cooling.pos;
      if (!coolTarget()) { toast('這台已經冷卻好了，這張券留到下次使用'); return; }
      const result = G.useTicket(state, target);
      store(TICKET_KEY, '');
      if (result === 'cleared') cooled();
      else { save(); render(); cloudSave.flush(); audio.play('coin'); toast(`冷卻縮短 ${info.minutes} 分鐘`); coolPanel(target); }
    } catch (e) {
      if (e.refused) store(TICKET_KEY, '');
      toast(e.refused ? e.message : '連線中斷，請再按一次（不會重複扣券）');
      if (box.isConnected) coolTicket(box);
    }
  });
}
async function coolWallet(box) {
  if (!cloud.canUseEnergy()) { box.textContent = '登入網站後，也可以用平台幣解除。'; return; }
  box.textContent = '平台幣讀取中…';
  let info;
  try { info = await cloud.energy('status'); } catch (e) { box.textContent = `暫時無法用平台幣：${e.message}`; return; }
  if (!box.isConnected) return;
  if (!info.wallet || !info.coolPrice) { box.textContent = info.wallet ? '平台幣解除暫時無法使用，請稍後再試。' : '這個帳號沒有平台幣。'; return; }
  // 付過款但還沒用掉（斷線、或剛好冷卻完）：沿用同一個編號，不會再扣一次
  const pending = store(COOL_KEY), enough = info.balance >= info.coolPrice || pending;
  const label = pending ? '解除冷卻（上次的兌換，不重複扣款）' : `用 ${info.coolPrice} 平台幣解除`;
  box.innerHTML = `<div>目前平台幣 <b>${info.balance}</b> 點</div><button type="button" class="buy" ${enough ? '' : 'disabled'}>${label}</button>${enough ? '' : '<div>平台幣不足</div>'}`;
  const button = box.querySelector('button');
  let armed = Boolean(pending);
  button.addEventListener('click', async () => {
    if (!armed) { armed = true; button.textContent = `再按一次確認扣 ${info.coolPrice} 平台幣`; button.classList.add('armed'); return; }
    if (!coolTarget()) return;
    button.disabled = true; button.textContent = '處理中…';
    const requestId = store(COOL_KEY) || crypto.randomUUID();
    store(COOL_KEY, requestId);
    try {
      await cloud.energy('buy', { requestId, item: 'cool' });
      if (coolTarget() && G.skipCooldown(state, cooling.pos)) { store(COOL_KEY, ''); cooled(); }
      else toast('這台已經冷卻好了，這次兌換留到下次使用');
    } catch (e) {
      if (e.refused) store(COOL_KEY, '');
      toast(e.refused ? e.message : '連線中斷，請再按一次（不會重複扣款）');
      if (box.isConnected) coolWallet(box);
    }
  });
}

/* ---------- 物品從產生器蹦出來 ---------- */
const flights = new Map();   // 目的格 → { item, el }
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cellEl = i => $('board').children[i];

function land(i) {
  const f = flights.get(i);
  if (!f) return;
  flights.delete(i); f.el.remove();
  cellEl(i)?.firstElementChild?.classList.remove('flying');
}

// 重畫後：飛行中的目的格先藏起來；東西已經被移走就收掉動畫
function syncFlights() {
  for (const [i, f] of flights) {
    if (state.cells[i] !== f.item) land(i);
    else cellEl(i).firstElementChild.classList.add('flying');
  }
}

function sparks(x, y, size) {
  for (let k = 0; k < 7; k++) {
    const s = document.createElement('img');
    s.src = art('star'); s.className = 'spark'; s.alt = '';
    s.style.left = x + 'px'; s.style.top = y + 'px';
    document.body.append(s);
    const a = Math.PI * 2 * k / 7 + Math.random() * .5, d = size * (.6 + Math.random() * .4);
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) rotate(160deg) scale(1)`, opacity: 0 },
    ], { duration: 420, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => s.remove();
  }
}

function popOut(from, to) {
  if (calm.matches) return;
  const gen = cellEl(from), a = gen.getBoundingClientRect(), b = cellEl(to).getBoundingClientRect();
  // 產生器先壓扁再彈起
  gen.firstElementChild.animate([
    { transform: 'scale(1)' }, { transform: 'scale(1.22,.76)', offset: .25 },
    { transform: 'scale(.86,1.18)', offset: .55 }, { transform: 'scale(1.06,.96)', offset: .78 }, { transform: 'scale(1)' },
  ], { duration: 340, easing: 'ease-out' });
  sparks(a.left + a.width / 2, a.top + a.height * .35, a.width);

  const el = document.createElement('img');
  el.src = img(state.cells[to]); el.className = 'flyer'; el.alt = '';
  Object.assign(el.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
  document.body.append(el);
  land(to);
  flights.set(to, { item: state.cells[to], el });
  cellEl(to).firstElementChild.classList.add('flying');
  const dx = a.left - b.left, dy = a.top - b.top;
  const high = Math.min(dy, 0) - a.height * 1.15;
  const anim = el.animate([
    { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(-40deg)`, easing: 'cubic-bezier(.2,.7,.5,1)' },
    { transform: `translate(${dx * .55}px,${high}px) scale(1.35) rotate(12deg)`, offset: .45, easing: 'cubic-bezier(.5,0,.9,.6)' },
    { transform: 'translate(0px,0px) scale(1.08) rotate(0deg)', offset: .78 },
    { transform: 'translate(0px,5px) scale(1.3,.78)', offset: .89 },
    { transform: 'translate(0px,0px) scale(1.08)' },
  ], { duration: 580, fill: 'forwards' });
  anim.onfinish = () => { if (flights.get(to)?.el === el) land(to); };
}
addEventListener('resize', () => [...flights.keys()].forEach(land));

/* ---------- 拖曳與點擊 ---------- */
const spot = el => { const s = el && el.closest('[data-a]'); return s ? { a: s.dataset.a, i: +s.dataset.i, el: s } : null; };

function onDown(e) {
  if (drag || e.button > 0) return;
  const p = spot(e.target);
  if (!p) return;
  const o = at(p);
  if (!o || o.box) { if (o) toast('在紙箱旁邊合成就能打開'); return; }
  e.preventDefault();
  drag = { from: p, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, ghost: null, over: null };
}

function onMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.moved = true;
    const o = at(drag.from);
    drag.ghost = document.createElement('div');
    drag.ghost.id = 'ghost';
    drag.ghost.innerHTML = pieceHTML(o);
    document.body.append(drag.ghost);
    drag.from.el.firstElementChild.classList.add('drag-src');
    document.querySelectorAll('.cell[data-a]').forEach(el => {
      const i = +el.dataset.i;
      if (!(drag.from.a === 'cell' && drag.from.i === i) && (G.canMerge(o, state.cells[i]) || G.canLoad(o, state.cells[i]))) el.classList.add('can');
    });
  }
  const half = drag.ghost.offsetWidth / 2;
  drag.ghost.style.transform = `translate(${e.clientX - half}px,${e.clientY - half}px) scale(1.12)`;
  const over = spot(document.elementFromPoint(e.clientX, e.clientY));
  drag.over?.classList.remove('over');
  drag.over = over?.el;
  drag.over?.classList.add('over');
}

function onUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  d.ghost?.remove();
  if (e.type === 'pointercancel') { render(); return; }
  if (!d.moved) { tap(d.from); return; }
  const to = spot(document.elementFromPoint(e.clientX, e.clientY));
  dropPiece(d.from, to);
}

function dropPiece(from, to) {
  // 共用材料可能對應多個成品，先預覽再扣料。
  if (to?.a === 'cell') {
    const m = state.cells[to.i], choices = G.recipesWith(m, at(from));
    if (choices.length) {
      const target = choices.find(r => wantedCraft().includes(r.lv)) || choices[0];
      sel = to; render(); machinePanel(m.line, to, target.lv);
      return;
    }
  }
  if (to) {
    const res = G.move(state, from, to);
    if (res) {
      sel = { a: to.a, i: to.i };
      if (res.type === 'merge') {
        countDaily(state, 'merge');
        audio.play('merge', res.item.lv);
        fx[to.i] = 'pop';
        res.opened.forEach(j => { fx[j] = state.cells[j] ? 'pop-in' : 'open'; });
        if (!res.item.gen && res.item.lv === G.MAX_LV) toast(`合出最高級：${G.nameOf(res.item)}！`);
        navigator.vibrate?.(15);
      }
      save();
      if (res.type === 'merge') {
        tutorialEvent('merge');
        if (res.item.gen) {
          const { line, lv } = res.item, now = G.genPerk(lv), was = G.genPerk(lv - 1);
          celebrate({ kind: 'level', medal: lv, title: '機台升級！', text: `${G.LINES[line].gen}升到機台 ${lv} 級`,
            extra: `<small>冷卻前可點 ${was.cap} → <b>${now.cap}</b> 次<br>掉出高階物品的機率 ${was.high}% → <b>${now.high}%</b></small>`, button: '太好了' });
        }
      }
    }
  }
  render();
}

// 倍數點擊：1／2／4；選過的倍數記在這台裝置，下次回來沿用（還沒解鎖就退回 ×1）
const MULT_KEY = `${KEY}:mult`;
let mult = 1;
function showMult() { const b = $('bMulti'); b.textContent = `×${mult}`; b.classList.toggle('on', mult > 1); }
{
  const saved = +store(MULT_KEY);
  if (G.multsFor(G.stageInfo(state).no).includes(saved)) { mult = saved; showMult(); }
}
function tap(p) {
  const o = at(p);
  sel = { a: p.a, i: p.i };
  let born = null;
  if (o.machine && p.a === 'cell') { if (!collectCraft(p.i)) { render(); machinePanel(o.line, p); } return; }
  if (o.gen && p.a === 'cell') {
    const res = G.spawn(state, p.i, Math.random, Date.now(), mult);
    if (res.cooling) { audio.play('no'); toast(`${G.LINES[o.line].gen}冷卻中，${clock(res.cooling)} 後可以再點`); }
    else if (res.tired) { audio.play('no'); toast(mult > 1 ? `×${mult} 要 ${mult} 點能量` : `能量用完了！${clock(G.nextEnergyIn(state))} 後回 1 點`); if (mult === 1) energyPanel(); }
    else if (res.full) { audio.play('no'); toast('棋盤滿了！合成或賣掉一些物品'); }
    else { born = res.at; countDaily(state, 'spend', res.mult); audio.play('pop'); save(); }
  }
  render();
  if (born !== null) { popOut(p.i, born); navigator.vibrate?.(8); tutorialEvent('spawn'); }
}
$('bMulti').addEventListener('click', () => {
  const open = G.multsFor(G.stageInfo(state).no);
  if (open.length === 1) { audio.play('no'); toast(`第 ${G.MULT_UNLOCK[2]} 關解鎖 ×2，第 ${G.MULT_UNLOCK[4]} 關解鎖 ×4`); return; }
  mult = open[(open.indexOf(mult) + 1) % open.length] || 1;
  showMult(); store(MULT_KEY, mult > 1 ? String(mult) : '');
  toast(mult > 1 ? `×${mult}：花 ${mult} 點能量，直接出高 ${Math.log2(mult)} 階的物品` : '恢復一般點擊');
});

$('board').addEventListener('keydown', e => {
  if (drag || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-G.COLS, ArrowDown:G.COLS}[e.key];
  if (!delta && !['Enter', ' ', 'Escape'].includes(e.key)) return;
  e.preventDefault();
  if (delta) {
    const next = cursor + delta;
    if (!state.cells.hasOwnProperty(next) || (Math.abs(delta) === 1 && Math.floor(next/G.COLS) !== Math.floor(cursor/G.COLS))) return;
    const cells = $('board').children;
    cells[cursor].tabIndex = -1;
    cursor = next;
    cells[cursor].tabIndex = 0;
    cells[cursor].focus();
    return;
  }
  if (e.repeat || resyncing || (cloudSave.status === 'saved' && stale() && resync())) return;
  const p = {a:'cell', i:cursor}, o = at(p);
  if (e.key === 'Escape') { sel = null; render(); return; }
  if (e.key === ' ' && sel && at(sel)) { dropPiece(sel, p); return; }
  if (o && !o.box) tap(p);
});

for (const id of ['board', 'slots']) $(id).addEventListener('pointerdown', onDown);
addEventListener('pointermove', onMove);
addEventListener('pointerup', onUp);
addEventListener('pointercancel', onUp);

$('info').addEventListener('click', e => {
  if (sel && e.target.closest('#bCool')) { coolPanel(sel); return; }
  if (sel && e.target.closest('#bCraft')) { if (!collectCraft(sel.i)) machinePanel(at(sel).line, sel); return; }
  if (sel && e.target.closest('#bRecipe')) { recipePanel(at(sel).lv); return; }
  if (sel && e.target.closest('#bFrom')) { const item = at(sel); chainPanel(item.line, item.lv, true); return; }
  if (!e.target.closest('#bSell') || !sel) return;
  const o = at(sel);
  if ((o.lv >= 4 || taskNeeds.some(n => same(o,n))) && !confirm(`確定賣掉「${G.nameOf(o)}」？`)) return;
  const got = G.sell(state, sel);
  sel = null; save(); render(); audio.play('coin'); toast(`+${got} 遊戲幣`);
});

$('orders').addEventListener('click', e => {
  const go = e.target.closest('[data-order]');
  if (go) {
    const res = G.deliver(state, +go.dataset.order);
    if (res?.blocked) { audio.play('no'); toast(res.blocked === 'space' ? '棋盤要空出一格放新的產生器' : `再完成 ${res.left} 張一般訂單才能交`); return; }
    if (res) {
      countDaily(state, 'order');
      if (res.order.rush) countDaily(state, 'rush');
      sel = null; save(); render(); audio.play('coin'); sync(state);
      const c = res.cleared;
      if (!res.cleared?.chapter) toast(`${res.order.who}：謝啦！+${res.order.reward} 遊戲幣・+${res.xp} 經驗${res.boosted ? `・${res.boosted} 台加速！` : ''}`);
      if (c?.chapter) scene(() => talk([c.chapter.end], `第 ${c.no} 關・${c.chapter.title}`));
      if (c) celebrate({ kind: 'clear', medal: c.no, title: '過關！',
        text: c.chapter ? `第 ${c.no} 關「${c.chapter.title}」完成` : '加班挑戰完成一輪',
        extra: `${c.chapter ? `<small class="gain">${gainText(c.chapter)}</small>` : ''}${prize(c, c.coins)}${loot(c)}${c.kept ? `<small>棋盤放不下的獎勵先寄放著（${c.kept} 個），左下角可以領</small>` : ''}<small>下一關：第 ${c.next.no} 關「${c.next.name}」</small>`, button: '前往下一關' });
      for (const up of res.levelUps) celebrate({ kind: 'level', medal: up.level, title: '升級！', text: `你升到 Lv.${up.level} 了`, extra: prize(up), button: '太好了' });
      // 獎勵播完，接著講下一章
      if (c?.chapter && G.chapter(state)) { scene(playIntro); afterParty(storyPanel); }
    }
    return;
  }
  if (e.target.closest('[data-story]')) { replayChapter(state.chapter).then(storyPanel); return; }
  const n = e.target.closest('[data-line]');
  if (n) chainPanel(n.dataset.line, +n.dataset.lv);
});

// 完成章節得到什麼（要在升級前後都說得對：用章節本身推算）
function gainText(c) {
  if (!c.unlock) return c.rank ? `圖鑑碎片加碼：${G.LINES[c.rank].gen}` : '過關獎勵';
  return `解鎖新物品線「${G.LINES[c.unlock].gen}」`;
}

// 過關禮：材料和圖鑑碎片
const loot = r => `<div class="loot">${(r.machine || []).map(k => `<figure class="shard"><img src="art/machine-${k}.png" alt=""><figcaption>${G.machineName(k)} ×1</figcaption></figure>`).join('')}${r.gen ? `<figure class="shard"><img src="${art(r.gen)}" alt=""><figcaption>${G.LINES[r.gen].gen}產生器 ×1</figcaption></figure>` : ''}${r.materials.map(m => `<figure><img src="${img(m)}" alt="${G.nameOf(m)}"><figcaption>${G.nameOf(m)}</figcaption></figure>`).join('')}${Object.entries(r.shards).map(([line, n]) => `<figure class="shard"><span><img src="${art(line)}" alt=""></span><figcaption>${G.LINES[line].gen}碎片 ×${n}</figcaption></figure>`).join('')}</div>`;
const prize = (r, coins) => `<div class="prize">${coins ? `<span>${coin()}+${coins}</span>` : ''}<span title="經驗值"><i class="xp">XP</i>+${r.xp}</span><span title="能量"><i class="zap"></i>+${r.energy}</span></div>`;

// 任務物品提示：整條合成路線，標出要的是第幾階、手上有幾個
// fromBoard：從下方說明欄點進來（看來源），不是看任務要什麼
function chainPanel(line, lv, fromBoard = false) {
  if (line === 'x') { recipePanel(lv); return; }
  const L = G.LINES[line], have = Array(G.MAX_LV + 1).fill(0);
  for (const c of [...state.cells, ...state.slots]) if (c && !c.box && !c.gen && c.line === line) have[c.lv]++;
  const steps = L.items.map((name, i) => {
    const n = i + 1, known = n === lv || have[n] || state.seen[line + n];
    return `<figure class="${[known ? '' : 'unk', n === lv ? 'target' : '', n > lv ? 'beyond' : ''].join(' ')}">
      ${n === lv ? `<em>${fromBoard ? '目前這個' : '任務要這個'}</em>` : ''}${have[n] ? `<i>×${have[n]}</i>` : ''}
      <img src="items/${line}${n}.png" alt=""><b>第 ${n} 階</b>${known ? name : '？？？'}</figure>`;
  }).join('');
  // 手上的低階物品折算成 1 級，算出還差多少
  const owned = have.reduce((s, count, n) => n && n <= lv ? s + count * G.value(n) : s, 0);
  const lack = Math.max(0, G.value(lv) - owned);
  const rank = G.rankOf(state, line);
  const foot = fromBoard ? (lv < G.MAX_LV ? `再合一個相同的，升到第 ${lv + 1} 階` : '已是最高階')
    : have[lv] ? '已經有了，回到訂單按「交付」就能交件（兩樣物品都要湊齊）。' : lack ? `還差約 <b>${lack}</b> 個第 1 階的量` : '材料夠了，合起來就好！';
  openPanel(`${L.items[lv - 1]}・第 ${lv} 階`, `<div class="source"><img src="${art(line)}" alt=""><div>來自「<b>${L.gen}</b>」圖鑑 Lv.${rank}<br>點${L.gen}取得第 1 階，兩個相同的合成下一階。</div></div>
    <div class="dex chain">${steps}</div>
    <div class="lack">${foot}</div>`);
}

/* ---------- 圖鑑與說明 ---------- */
import { initVisits } from './visits.js?v=17';
initVisits({openPanel,onLikes:n=>social('like',n),deskScene,claimEnergy,titles:()=>badges(state),ranked:()=>ranking(state).ranked.filter(p=>p.rank).map(p=>p.name)});
function deskScene(room = null, owner = me || GHOST) {
  const d = room || state.desk || {}, titles = badges(state);
  const title = (room || titles[d.title]?.[2]) ? titles[d.title][0] : titles.filter(t => t[2]).at(-1)[0];
  return furnished(d,owner,title,themes[d.theme || 0]?.[0] || themes[0][0]);
}

function renderDesk() {
  document.body.dataset.room = state.desk?.theme || 0;
  const order = state.orders.find(o => o.story !== undefined);
  $('goalSide').innerHTML = order ? `<h3>第 ${state.chapter + 1} 關 · 過關清單</h3>${order.need.map(o => {
    const job = o.line === 'x' && jobFor(o.lv);
    const hint = owned(o) ? '✓ 已備妥' : job ? (G.machineStatus(job).state === 'done' ? '可取出' : '製作中') :
      o.line === 'x' ? (G.craftPlan(state,o.lv).missing ? '查看配方' : '可開始製作') : G.lineName(o.line)+' · '+o.lv+' 階';
    return `<button data-line="${o.line}" data-lv="${o.lv}" class="${owned(o)?'got':''}"><img src="${img(o)}" alt=""><span>${G.nameOf(o)}<small>${hint}</small></span></button>`;
  }).join('')}<p>一般訂單 ${state.progress} / ${G.levelGoal(state.chapter)}</p>` : '';
  const jobs = projects(state), current=annual(state);
  if (!current.complete && !current.locked) jobs.unshift(current);
  $('bOffice').classList.toggle('available', jobs.some(j => !j.done && j.ready));
  $('deskSide').innerHTML = `${deskScene()}<h3>專案進度</h3>${jobs.map(j => `<p>${j.name}<b>${j.done ? '已完成' : j.ready ? '可合成' : '備料中'}</b></p>`).join('')}
    <button class="buy" data-tab="0">查看專案</button><button class="buy" data-tab="1">布置辦公桌</button>`;
}

function yearCard() {
  const p=annual(state);
  if(p.complete) return '<article class="brief annual">年度專案 52 / 52 · 年度金盃已解鎖！</article>';
  const prize=G.nameOf({line:p.prize[0],lv:+p.prize[1]});
  const need=p.need.map(o=>`<button data-material="${o.line}${o.lv}"><img src="${img(o)}" alt="">${G.nameOf(o)}<small>${owned(o)?'✓ 備妥':o.lv+' 階'}</small></button>`).join('＋');
  return `<article class="brief annual"><small>年度專案 · ${p.season} · 第 ${p.index+1} / 52 週</small>
    <h3>${p.name}</h3><progress value="${p.step}" max="156"></progress>
    ${p.locked?'下週一解鎖 · 先準備材料':p.stage+' · '+(p.phase+1)+' / 3'}
    <div class="mix">${need} → <div><img src="items/${p.prize}.png" alt="">${prize}<small>展出獎勵</small></div></div>
    ${p.extra?'完成本週解鎖小物「'+p.extra+'」':''}
    <button class="buy" data-year="${p.step}" ${p.ready?'':'disabled'}>${p.locked?'等待開放':p.missing?'先解鎖'+G.lineName(p.missing):p.ready?'完成'+p.stage+' · 能量 +'+p.energy:'準備材料'}</button>
    <small>每週一開放一案，依序補做，不限期。已開放 ${p.open} 案。</small></article>`;
}

function projectCards() {
  const n = state.desk?.passed || 0;
  return yearCard() + roadmap(state) + projects(state).map(p => `<article class="brief"><small>${p.label}</small><h3>${p.name}</h3>
    <div class="mix">${p.need.map(o => `<button data-material="${o.line}${o.lv}"><img src="${img(o)}" alt="">${G.nameOf(o)}<small>${owned(o) ? '✓ 備妥' : o.lv+' 階 · 缺'}</small></button>`).join('＋')} → <div><img src="items/${p.prize}.png" alt="">${G.nameOf({line:p.prize[0],lv:+p.prize[1]})}<small>桌面擺飾</small></div></div>
    <button class="buy" data-submit="${p.id}" ${p.done || !p.ready ? 'disabled' : ''}>${p.done ? '本週已完成' : (p.ready ? '合成擺飾' : '材料未齊')+' · 能量 +'+p.energy}</button></article>`).join('') +
    `<p>點材料可看合成路線。每週一台北時間 00:00 換新委託。擺飾只供展示，不占棋盤。</p>
    <b>主管考驗 ${n} / 15</b> · ${n === 15 ? '全部通過' : '第 '+((n+1)*10)+' 關開放下個考驗，可回頭補做。'}`;
}

function teamCard() {
  const { ranked } = ranking(state);
  const players = ranked.filter(p => p.done > 0);
  const total = players.reduce((sum,p) => sum + p.done,0);
  const sent = cloud.ticket?.sentTo || [];
  const helped = sent.length;
  return `<article class="brief"><small>全員合作 · 累計訂單</small><h3>一起辦尾牙</h3>
    <p>${players.length} 位同事完成 ${total} 張訂單</p>
    <progress max="1000" value="${total % 1000}"></progress>
    每 1,000 張完成一桌，已完成 ${Math.floor(total/1000)} 桌。<br>
    全員累計達 1,000 張且你今天送券給 2 位上榜同事，解鎖紀念擺飾。<br>
    <button class="buy" data-team ${state.desk?.display?.includes('w3') || !cloud.canUseEnergy() || total < 1000 || helped < 2 ? 'disabled':''}>${state.desk?.display?.includes('w3') ? '已領取' : '領取加班餐券擺飾 '+Math.min(2,helped)+'/2'}</button>
    <button class="buy" data-list="board">人氣榜與今日訪客</button>
    <button class="buy" data-hall>前往大廳送券</button></article>`;
}

function officePanel(tab = 0, note = '') {
  const d = state.desk || {}, titles = badges(state);
  const sections = ['專案','布置','成就','同事'];
  const body = [
    projectCards,
    () => `<button class="decorate" data-edit>自由布置 · 桌面小物與收藏</button><b>餘額 ${state.coins} 遊戲幣</b>` + themes.map(([name,level,cost],i) => {
      const price = !i || d.themes?.includes(i) ? 0 : cost;
      const active = (d.theme || 0) === i;
      return `<button class="choice" data-room="${i}" data-theme="${i}" ${active || level>state.chapter || price>state.coins ? 'disabled':''}><i></i>${name}<small>${active ? '使用中' : level>state.chapter ? '通過第 '+level+' 關' : price ? price+' 遊戲幣' : '換上'}</small></button>`;
    }).join('') + '<p>小物可重複擺放，不消耗棋盤物品。高階道具可透過圖鑑或專案解鎖。關閉編輯器前請按儲存布置。</p>',
    () => `<b>已解鎖 ${titles.filter(t=>t[2]).length} / ${titles.length} 個成就</b><div class="tiers">` + titles.map(([title,goal,earned],i) => `<button class="choice" data-title="${i}" ${earned ? '' : 'disabled'}>${earned ? '★ '+title : i===7 ? '？？？' : title}<small>${earned ? d.title === i ? '佩戴中' : '佩戴' : goal}</small></button>`).join('') + '</div>',
    teamCard
  ][tab]();
  openPanel('我的辦公桌', `<div id="office">${deskScene()}<nav>${sections.map((label,i)=>`<button data-tab="${i}" aria-pressed="${tab===i}">${label}</button>`).join('')}</nav><strong role="status">${note}</strong>${body}</div>`);
  $('panel').scrollTop = 0;
}

async function officeAction(e) {
  const b = e.target.closest('button');
  if (!b || b.disabled || drag) return;
  const a = b.dataset;
  if (a.tab) return officePanel(+a.tab);
  if (a.hall !== undefined) { $('panel').close(); openHome(state); return; }
  if (a.material) { chainPanel(a.material[0],+a.material[1]); return; }
  let tab = 1, note = '已更新布置';
  if (a.edit!==undefined) {
    const original=state;
    return editRoom(state,me || GHOST,openPanel,(layout,seat,pad)=>{
      if(original!==state) return officePanel(1,'進度已更新，請重新布置');
      const d=state.desk ||= {};
      d.desktop=layout; d.seat=seat; d.pad=pad;
      d.designBest=Math.max(d.designBest||0,new Set(layout.map(p=>p[0])).size);
      save();render();audio.play('merge',3);officePanel(1,'布置已儲存');
    },()=>officePanel(1));
  }
  if (a.year!==undefined) {
    const p=annual(state);
    if(!p.ready || p.step!==+a.year) return officePanel(0,'專案進度已更新');
    if(!confirm('消耗'+p.need.map(G.nameOf).join('、')+'各一件，完成「'+p.stage+'」？')) return;
    if(!finishStage(state,p.step)) return officePanel(0,'請重新確認材料');
    sel=null;tab=0;note=p.stage+'完成，能量 +'+p.energy+(p.phase===2?'，收藏已入庫'+(p.extra?'，解鎖'+p.extra:''):'');
  } else if (a.submit) {
    const p = projects(state).find(j => j.id === a.submit);
    if (!p) return officePanel(0,'委託已更新');
    if (!confirm(`消耗${p.need.map(G.nameOf).join('、')}各一件，合成「${p.name}」的擺飾？`)) return;
    if (!submitProject(state,a.submit)) return officePanel(0,'請重新確認材料');
    sel = null; tab = 0; note = `收藏已入庫，能量 +${p.energy}`;
  } else if (a.theme) {
    const id = +a.theme, [name,,price] = themes[id];
    if (price && !state.desk?.themes?.includes(id) && !confirm(`花 ${price} 遊戲幣購入「${name}」？`)) return;
    if (!decorate(state,id)) return officePanel(1,'無法購買，請確認餘額');
  } else if (a.title && badges(state)[+a.title]?.[2]) {
    (state.desk ||= {}).title = +a.title; tab = 2; note = '已更換稱號';
  } else if (a.team !== undefined && cloud.canUseEnergy() && cloud.ticket?.sentTo?.length >= 2) {
    b.disabled = true;
    try { await cloud.tickets('status'); } catch { if (b.isConnected) officePanel(3,'連線失敗，請再試一次'); return; }
    if (!b.isConnected || !$('panel').open) return;
    if (cloud.ticket.sentTo.length < 2 || ranking(state).ranked.reduce((n,p)=>n+p.done,0)<1000) return officePanel(3,'請確認今日送券進度');
    const d = state.desk ||= {};
    if (d.display?.includes('w3')) return;
    (d.display ||= []).push('w3'); d.show = 'w3';
  } else return;
  save(); render(); audio.play('merge',3); officePanel(tab,note);
}
$('goalSide').onclick = e => {
  const b = e.target.closest('button');
  if (b && !drag) chainPanel(b.dataset.line,+b.dataset.lv);
};
$('bOffice').onclick = () => officePanel();
$('deskSide').onclick = officeAction;
$('panelBody').addEventListener('click', e => { if (e.target.closest('#office')) officeAction(e); });

function openPanel(title, html) { $('panelTitle').textContent = title; $('panelBody').innerHTML = html; $('panel').showModal(); }
$('panelClose').addEventListener('click', () => $('panel').close());

const stars = n => '★'.repeat(n) + '☆'.repeat(G.RANK_MAX - n);
const unlockChapter = line => G.CHAPTERS.findIndex(c => c.unlock === line) + 1;
function dexPanel() {
  const keys = Object.keys(G.LINES);
  openPanel(`圖鑑 ${Object.keys(state.seen).length} / ${keys.length * G.MAX_LV + G.CRAFT.items.length}`, `<p class="hint">過關會拿到圖鑑碎片，集滿就能按「升級」。每升一級：該線訂單遊戲幣 +${G.RANK_BONUS.reward * 100}%、產生器多掉一階的機率 +${Math.round(G.RANK_BONUS.lucky * 100)}%。</p>` + keys.map(k => {
    const line = G.LINES[k], open = state.lines.includes(k), rank = G.rankOf(state, k);
    const cost = G.shardCost(state, k), have = state.shards[k] || 0;
    const upgrade = !open || !cost ? '' : `<div class="upgrade"><div class="bar"><s style="width:${Math.min(100, have / cost * 100)}%"></s><span>碎片 ${have} / ${cost}</span></div><button type="button" class="buy" data-upgrade="${k}" ${have >= cost ? '' : 'disabled'}>升級</button></div>`;
    return `<h3 class="dex-head${open ? '' : ' locked'}"><img src="${art(k)}" alt="">${line.gen}<span>${open ? `<em>${stars(rank)}</em> 圖鑑 Lv.${rank}` : `🔒 第 ${unlockChapter(k)} 關過關解鎖`}</span></h3>${upgrade}<div class="dex">${line.items.map((name, n) => {
      const ok = state.seen[k + (n + 1)];
      return `<figure class="${ok ? '' : 'unk'}"><img src="items/${k}${n + 1}.png" alt="">${n + 1}. ${ok ? name : '？？？'}</figure>`;
    }).join('')}</div>`;
  }).join('') + G.MACHINES.map(([k, no], n) => {
    const open = n < state.mach;
    return `<h3 class="dex-head${open ? '' : ' locked'}"><img src="art/machine-${k}.png" alt="">${G.machineName(k)}<span>${open ? '合成道具' : `🔒 第 ${no} 關過關取得`}</span></h3><div class="dex">${G.recipesOf(k).map(r => {
      const ok = state.seen['x' + r.lv];
      return `<figure class="${ok ? '' : 'unk'}"><img src="items/x${r.lv}.png" alt="">${r.tier}. ${ok ? G.CRAFT.items[r.lv - 1] : '？？？'}</figure>`;
    }).join('')}</div>`;
  }).join(''));
  $('panelBody').querySelectorAll('[data-upgrade]').forEach(button => button.addEventListener('click', () => {
    const line = button.dataset.upgrade;
    if (!G.upgradeRank(state, line)) return;
    const top = $('panel').scrollTop;
    save(); render(); $('panel').close(); dexPanel(); $('panel').scrollTop = top;
    celebrate({ kind: 'level', medal: G.rankOf(state, line), title: '圖鑑升級！', text: `${G.LINES[line].gen}圖鑑升到 Lv.${G.rankOf(state, line)}`,
      extra: `<small>該線訂單遊戲幣 +${Math.round(G.RANK_BONUS.reward * 100 * (G.rankOf(state, line) - 1))}%、掉高一階機率 +${Math.round(G.RANK_BONUS.lucky * 100 * (G.rankOf(state, line) - 1))}%</small>`, button: '太好了' });
  }));
}
$('bDex').addEventListener('click', dexPanel);

/* ---------- 劇情模式 ---------- */
const chapterTitle = n => `第 ${n + 1} 關・${G.CHAPTERS[n].title}`;
const replayChapter = n => G.CHAPTERS[n] ? talk(G.CHAPTERS[n].say, chapterTitle(n)) : Promise.resolve();
// 這一章的開場對話還沒看過就播
async function playIntro() {
  const n = state.chapter;
  if (!G.chapter(state) || state.heard === n) return;
  await replayChapter(n);
  state.heard = n; save();
}
function storyPanel() {
  const c = G.chapter(state);
  const past = state.chapter ? `<details><summary>回顧劇情（${state.chapter} 關）</summary><div class="replays">${G.CHAPTERS.slice(0, state.chapter).map((p, i) => `<button type="button" data-replay="${i}">▶ ${chapterTitle(i)}</button>`).reverse().join('')}</div></details>` : '';
  const bindReplays = () => $('panelBody').querySelectorAll('[data-replay]').forEach(b => b.addEventListener('click', () => { const n = Number(b.dataset.replay), p = G.CHAPTERS[n]; talk([...p.say, p.end], chapterTitle(n)); }));
  if (!c) { openPanel('劇情', `<p class="hint">全部 ${G.CHAPTERS.length} 關完成！現在是無限的加班挑戰。</p>${past}`); bindReplays(); return; }
  const items = c.need.map(r => {
    const has = [...state.cells, ...state.slots].some(o => same(o, r));
    const sub = r.line === 'x' ? `<small>${G.machineName(G.RECIPES[r.lv - 1].line)}製作</small>${has ? '' : recipeMini(r.lv)}` : `<small>${G.LINES[r.line].gen} ${r.lv} 階</small>`;
    return `<button type="button" class="${has ? 'has' : ''}${r.line === 'x' ? ' craft' : ''}" data-line="${r.line}" data-lv="${r.lv}"><img src="${img(r)}" alt="">${G.nameOf(r)}${sub}</button>`;
  }).join('');
  const reward = G.chapterReward(state.chapter);
  const stage = G.stageInfo(state);
  openPanel(`第 ${c.no} / ${G.CHAPTERS.length} 關・${c.title}`, `<button type="button" class="replay" id="bReplay"><img src="${face(c.say[0][0])}" alt="">▶ 再看一次對話</button>
    <div class="goal"><b>${gainText(c)}</b><div class="goal-items">${items}</div>${prize(reward, reward.coins)}${loot(G.chapterLoot(state.chapter))}
    <small>${stage.ready ? '湊齊後，在上方的「過關任務」卡按交付' : `先完成一般訂單 ${stage.have} / ${stage.goal} 張，再交過關任務`}</small><button type="button" class="finish" id="bGo">開始任務</button></div>${past}`);
  $('panelBody').querySelectorAll('[data-line]').forEach(b => b.addEventListener('click', () => chainPanel(b.dataset.line, +b.dataset.lv)));
  $('bGo').addEventListener('click', () => $('panel').close());
  $('bReplay').addEventListener('click', () => replayChapter(state.chapter));
  bindReplays();
}

/* ---------- 新手教學 ---------- */
const cellsWhere = test => state.cells.map((o, i) => o && !o.box && test(o, i) ? $('board').children[i] : null).filter(Boolean);
// 可以點的文具櫃（沒冷卻、有能量、有空格）
const readyGen = () => state.energy > 0 && state.cells.some(o => !o) ? cellsWhere(o => o.gen && !G.genStatus(o).wait).slice(0, 1) : [];
// 最靠近的一組可合成物品
function mergePair() {
  let best = null;
  state.cells.forEach((a, i) => state.cells.forEach((b, j) => {
    if (j <= i || !a || a.box || a.gen || !G.canMerge(a, b)) return;
    const d = Math.abs(i % G.COLS - j % G.COLS) + Math.abs(Math.floor(i / G.COLS) - Math.floor(j / G.COLS));
    if (!best || d < best.d) best = { d, i, j };
  }));
  return best ? [$('board').children[best.i], $('board').children[best.j]] : [];
}
const one = selector => () => [document.querySelector(selector)];
const TUTORIAL = [
  { text: '歡迎加入！點一下發亮的產生器，拿出一個物品（花 1 點能量）。', target: readyGen, wait: 'spawn' },
  { text: '把兩個一樣的物品拖在一起，就會合成高一級。試試看！', target: mergePair, wait: 'merge' },
  { text: '紙箱裡藏著東西。在紙箱旁邊合成，紙箱就會打開。', target: () => cellsWhere(() => false).concat([...document.querySelectorAll('.cell.boxed')].slice(0, 7)) },
  { text: '上面是同事的訂單。湊齊物品後按「交付」拿遊戲幣和經驗；點物品圖示可以看怎麼合出來。', target: one('#orders') },
  { text: '紫色卡片是「過關任務」。先完成指定張數的一般訂單，再交出它就能過關。', target: one('.order.story') },
  { text: '這裡是本關進度。左邊「主選單」可以看同仁闖關榜。', target: one('.stagebar') },
  { text: '能量每分鐘回 1 點，用完了可以點這裡用遊戲幣或平台幣兌換。', target: one('#bEnergy') },
  { text: '產生器連點到上限會冷卻 30 分鐘。點選它可以花遊戲幣或平台幣解除。', target: () => cellsWhere(o => o.gen) },
  { text: '左邊是暫存格；中間顯示點選物品的說明，用不到的可以出售。', target: () => [document.querySelector('.drawer'), $('info')] },
  { text: '圖鑑收集你合出的物品，過關拿到碎片就能升級。祝你翻身成功！', target: one('#bDex') },
];
function beginTutorial() {
  sel = null; render();
  startTutorial(TUTORIAL, () => { state.tut = true; save(); });
}
// 進入棋盤：先看本章開場對話，新手接著上教學
let entering = false;
async function enterBoard() {
  if (entering || tutorialOn()) return;
  entering = true;
  await playIntro();
  entering = false;
  if (!state.tut && !$('home').open) beginTutorial();
}
$('home').addEventListener('close', () => scene(enterBoard));

$('bHelp').addEventListener('click', () => {
  openPanel('怎麼玩', `<h3>目標</h3>幫同事準備他們要的東西，賺遊戲幣。
    每一關先完成指定張數的一般訂單，再交紫色「過關任務」卡。<br>點訂單上的物品圖示，可以看它的合成階段。
    <h3>劇情與圖鑑</h3>共 ${G.CHAPTERS.length} 關，一關一段劇情；點過關任務卡上的同事頭像看對話。部分關卡過關後解鎖新物品線。遊戲裡第一次拿到的物件，元宇宙圖鑑沒有的會一起解鎖。每次過關還會拿到材料和圖鑑碎片，碎片集滿到「圖鑑」按升級。
    <h3>冷卻</h3>每台產生器連點到上限（機台 1 級 ${G.GEN_CAP[0]} 次、2 級 ${G.GEN_CAP[1]} 次、3 級 ${G.GEN_CAP[2]} 次）要冷卻 ${G.GEN_COOL_MS[0] / 60000} 分鐘。
    <h3>產生器升級</h3>兩台同款同級拖在一起升一級（最高 ${G.GEN_MAX} 級）：可點次數更多、更常掉高階物品，次數和冷卻也會重算。部分關卡過關會再送一台。點選冷卻中的產生器，按「解除冷卻」可花 ${G.COOL_PRICE} 遊戲幣或平台幣立刻解除。
    <h3>產生器的標記</h3>右下星星＝圖鑑等級（集碎片升級）。機台等級點選產生器看下方說明，兩台同級可合成升級。
    <h3>鍵盤操作</h3>Tab 進入棋盤，方向鍵移動，Enter 點選，空白鍵把選取物移到目前格子或合成，Esc 取消選取。<h3>合成機</h3>每條圖鑑都有一台專屬合成機，第 ${G.MACHINES.map(([, no]) => no).join('、')} 關過關後陸續送你（${G.MACHINES.map(([k]) => G.machineName(k)).join('、')}）。拖材料到合成機或點任務道具，確認用料再製作。機內補料會登錄圖鑑，不開紙箱。交一般訂單可讓製作中的本關道具各省原工時 10%。任務圖示的「合、製、取」代表材料齊全、製作中、可取出。每台可以做 4 種。任務要的物品和材料會掛紫色「任務」標籤。第 ${G.CRAFT_FROM} 關起，過關任務會要合成道具：前期隔一關要 1 個，第 30 關起每關都要，第 60 關起每關要 2 個不同合成機的道具，越後面要越高級的。
    <h3>每日任務</h3>每天 5 個任務，完成任 ${DAILY_NEED} 個就能領 ${DAILY_ENERGY} 點能量；台北時間 00:00 換新，獎品當天要領。
    <h3>能量</h3>上限 100 點，點一次產生器花 1 點，每分鐘回 1 點。
    <h3>操作</h3>點產生器拿物品。<br>把兩個一樣的拖在一起，合成高一級。<br>在紙箱旁邊合成，紙箱就會打開。<br>紙箱裡藏著第二台產生器，合成後更容易掉高級物品。<br>訂單湊齊後按「交付」。用不到的可以點選後賣掉，或放到左下暫存格。
    <h3>存檔</h3>登入後每一步都會存到雲端，換手機或電腦登入同一帳號就能接著玩。<br>目前：${SAVE_TEXT[cloudSave.status]}
    <div class="row"><button type="button" class="buy" id="bTutorial">重看新手教學</button><button type="button" class="danger" id="bReset">重新開始</button></div>`);
  $('bTutorial').addEventListener('click', () => { $('panel').close(); beginTutorial(); });
  $('bReset').addEventListener('click', () => {
    if (!confirm('確定重新開始？目前進度會清掉。')) return;
    stopTutorial(); const { daily } = state; state = G.newGame(); state.daily = daily;   // 重玩不能再領一次每日獎品
    sel = null; save(); render(); $('panel').close(); enterBoard();
  });
});

$('bEnergy').addEventListener('click', () => { energyPanel(); claimEnergy(); });
$('bMenu').addEventListener('click', () => openHome(state));
onFaces(render);

function soundPanel() {
  const row = (key, label) => {
    const on = audio.prefs[key], vol = audio.prefs[key + 'Vol'];
    return `<div class="sound${on ? '' : ' muted'}">
      <button type="button" class="switch${on ? ' on' : ''}" data-sound="${key}" aria-pressed="${on}">${label}<span>${on ? '開' : '關'}</span></button>
      <label>音量<input type="range" min="0" max="100" step="5" value="${vol}" data-vol="${key}" aria-label="${label}音量" ${on ? '' : 'disabled'}><output>${vol}</output></label></div>`;
  };
  const songs = `<div class="tracks"><div>${[0, ...audio.TRACKS.map((_, i) => i + 1)].map(n => `<button type="button" data-track="${n}" aria-pressed="${(audio.prefs.pick || 0) === n}" ${audio.prefs.music ? '' : 'disabled'}>${n ? `第 ${n} 首` : '輪播'}</button>`).join('')}<button type="button" class="skip" data-skip ${audio.prefs.music ? '' : 'disabled'}>下一首 ›</button></div><small id="nowPlaying"></small></div>`;
  openPanel('聲音', row('music', '背景音樂') + songs + row('sfx', '音效'));
  const showTrack = () => {
    const label = $('nowPlaying');
    if (!label) return;
    label.textContent = audio.prefs.music && audio.trackNo() ? `正在播放：第 ${audio.trackNo()} 首` : '';
    $('panelBody').querySelectorAll('[data-track]').forEach(b => b.setAttribute('aria-pressed', String((audio.prefs.pick || 0) === Number(b.dataset.track))));
  };
  audio.watchTrack(showTrack); showTrack();
  $('panelBody').querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => audio.setTrack(Number(b.dataset.track))));
  $('panelBody').querySelector('[data-skip]').addEventListener('click', () => audio.skip());
  $('panelBody').querySelectorAll('[data-sound]').forEach(button => button.addEventListener('click', () => {
    audio.setPref(button.dataset.sound, !audio.prefs[button.dataset.sound]);
    $('panel').close(); syncSoundIcon(); soundPanel();
  }));
  $('panelBody').querySelectorAll('[data-vol]').forEach(slider => {
    slider.addEventListener('input', () => {
      audio.setVolume(slider.dataset.vol, Number(slider.value));
      slider.nextElementSibling.textContent = slider.value;
    });
    // 放開音效拉桿時放一聲，聽得到調到多大
    if (slider.dataset.vol === 'sfx') slider.addEventListener('change', () => audio.play('merge', 2));
  });
}
const syncSoundIcon = () => $('bSound').classList.toggle('off', !audio.prefs.music && !audio.prefs.sfx);
$('bSound').addEventListener('click', soundPanel);
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, audio.unlock, { capture: true });
syncSoundIcon();

$('bGift').addEventListener('click', () => {
  const got = G.claimGift(state);
  if (!got) { audio.play('no'); toast('棋盤沒有空格，先合成或賣掉一些物品'); return; }
  fx[got.at] = 'pop-in'; sel = null; save(); render(); audio.play('pop');
});

$('banner').addEventListener('click', () => openHome(state));
$('banner').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHome(state); } });

$('coinIcon').src = art('coin');
G.refill(state);
markDaily();
save(false);
render();
openHome(state);
setSaveState(SAVE_TEXT[cloudSave.status], cloudSave.status === 'loading');
syncWarning(cloudSave.status);
cloudSave.load().finally(() => {
  ready = true;
  // 新公告每台裝置自動跳一次；還沒玩過的新手先不打擾，只亮紅點
  if (state.tut && unread() && $('home').open && !$('panel').open) newsPanel();
  queueDex();
  setSaveState(SAVE_TEXT[cloudSave.status], false);
  claimEnergy();
  syncWallet();
  applySocial();
  if (cloud.canUseEnergy()) cloud.visitOffice('status').then(d => social('like', d.liked.length)).catch(() => {});
});
