// 身分與雲端闖關榜。後端是設計需求系統的 Worker（action: officeMergeRank）。
import { PEOPLE, stageInfo } from './logic.js';
import { DEX, dexIds } from './dexmap.js';

const local = /(^|\.)(localhost|127\.0\.0\.1)$/.test(location.hostname);
const query = new URLSearchParams(location.search);
// 本機開發不打正式後端（避免測試資料上榜）；要測連線時用 ?api=<本機假後端>
export const API = local ? (query.get('api') || '') : 'https://machi-design-api.machi-chen.workers.dev/api';

const match = name => PEOPLE.find(p => p.toLowerCase() === String(name || '').toLowerCase()) || '';

// 身分：元宇宙／小幫手帶進來的 ?me=，否則沿用網站登入（24 小時內有效）。不能自己挑，避免誤用別人的名字上榜。
function identify() {
  const fromUrl = match(query.get('me'));
  if (fromUrl) return fromUrl;
  try {
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h && Date.now() - Number(h.at) < 86400000 && match(h.name)) return match(h.name);
    // 直接開網址（手機、書籤）：沿用網站目前的登入
    const get = k => localStorage.getItem(k) || sessionStorage.getItem(k) || '';
    if (localStorage.getItem('designRequestEditorLoggedOut') !== '1' && get('designRequestEditorToken'))
      return match(get('designRequestEditorDisplayName')) || match(get('designRequestEditorUser')) || get('designRequestEditorUser').slice(0, 40);   // 名單以外的新同事：用登入的名字
  } catch (e) {}
  return '';
}
export const me = identify();

// 網站登入憑證：領能量、用平台幣兌換時後端靠它認人
function token() {
  try {
    const get = k => localStorage.getItem(k) || sessionStorage.getItem(k) || '';
    if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return '';
    const site = get('designRequestEditorToken');
    if (site) return site;
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    return h && Date.now() - Number(h.at) < 86400000 ? String(h.token || '') : '';
  } catch (e) { return ''; }
}
let expiredToken = '';
const activeToken = () => { const t = token(); return t && t !== expiredToken ? t : ''; };
export const canUseEnergy = () => Boolean(API && me && activeToken());

async function post(payload, keepalive = false) {
  const t = activeToken();
  const guarded = payload.action === 'pixelOfficeProgress' || (payload.action === 'officeMergeRank' && payload.op === 'save');
  if (guarded && !t && !Object.hasOwn(payload, 'editorToken')) throw Object.assign(new Error('請先登入'), { reason: 'TOKEN_EXPIRED', refused: true });
  if (!Object.hasOwn(payload, 'editorToken')) payload = { ...payload, editorToken: t };
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(payload), cache: 'no-store', signal: stop.signal, keepalive });
    const d = await r.json();
    if (!d.ok) { if (d.reason === 'TOKEN_EXPIRED') expiredToken = payload.editorToken || t; throw Object.assign(new Error(d.reason === 'TOKEN_EXPIRED' ? '請先登入' : (d.error || '後端回覆失敗')), { refused: true, reason: d.reason }); }
    return d;
  } finally { clearTimeout(timer); }
}

// 能量：後端依登入憑證認人，和目前遊戲的人物不同就不碰（避免加到別人的存檔）
export async function energy(op, extra = {}) {
  const d = await post({ action: 'officeMergeEnergy', op, token: token(), ...extra });
  if (d.name !== me) throw new Error(`目前登入的是 ${d.name}，和遊戲人物 ${me} 不同`);
  return d;
}

// 遊戲幣錢包對帳（和其他小遊戲共用）
export const gold = body => post({ ...body, token: token() });

// 雲端存檔。keepalive：關掉分頁的瞬間送出的存檔也能送達
export async function saveData(op, extra = {}) {
  const d = await post({ action: 'officeMergeSave', op, token: token(), ...extra }, op === 'save');
  if (d.name !== me) throw Object.assign(new Error(`登入的是 ${d.name}，請重新登入`), { refused: true });
  return d;
}

// 遊戲裡第一次拿到的物件，記到元宇宙的圖鑑（沒有的才會新增，元宇宙那邊標紅色 NEW）。回傳這次元宇宙新增幾款。
const DEX_KEY = `officeMergeDex2:${me}`;   // 2：合成機與合成道具改併進地上／會議室兩區，全部重送一次（後端取聯集，不會重複）
let dexBusy = false;
export async function syncDex(seen, keepalive = false) {
  if (!API || !me || !activeToken() || dexBusy) return 0;
  let sent = [];
  try { sent = JSON.parse(localStorage.getItem(DEX_KEY) || '[]'); } catch (e) {}
  const keys = Object.keys(seen || {}).filter(k => DEX[k] && !sent.includes(k));
  if (!keys.length) return 0;
  dexBusy = true;
  try {
    const d = await post({ action: 'pixelOfficeProgress', name: me, op: 'save', progress: { from: 'merge', dex: dexIds(keys) } }, keepalive);
    if (!Number.isInteger(d.added)) return 0;   // 後端還是舊版：下次再送
    try { localStorage.setItem(DEX_KEY, JSON.stringify([...sent, ...keys])); } catch (e) {}
    return d.added;
  } catch (e) { return 0; } finally { dexBusy = false; }
}

// 冷卻券：送同事、查持有、使用。後端驗證每天 1 張與 7 天效期（action: officeMergeTicket）
export let ticket = null;   // 最近一次的狀態：{ count, next, sentTo（今天送過的人）, minutes }
const ticketListeners = new Set();
export const onTicket = fn => ticketListeners.add(fn);
export async function tickets(op, extra = {}) {
  const d = await post({ action: 'officeMergeTicket', op, ...extra });
  if (d.name !== me) throw Object.assign(new Error(`目前登入的是 ${d.name}，和遊戲人物 ${me} 不同`), { refused: true });
  ticket = d;
  ticketListeners.forEach(fn => fn());
  return d;
}

let ranks = {};
export let status = API ? 'loading' : 'off';   // loading | ok | refused | error | off
const listeners = new Set();
export const onRanks = fn => listeners.add(fn);
export const getRanks = () => ranks;

async function call(payload) {
  const list = async body => {
    const d = await post({ action: 'officeMergeRank', ...body }); ranks = d.ranks || {};
    if (Array.isArray(d.left)) { try { localStorage.setItem('headsLeft', JSON.stringify(d.left)); } catch (e) {} }   // 離職名單：logic.js 的訂單客人會避開
  };
  try {
    await list(payload);
    status = 'ok';
  } catch (e) {
    status = 'error';
    // 成績被退（登入過期、名字對不上）：排行照樣讀得到，畫面另外提醒沒有上榜
    if (e.refused && payload.op === 'save') try { await list({ op: 'list' }); status = 'refused'; } catch (e2) {}
  }
  listeners.forEach(fn => fn());
}

// 有身分就上傳自己的進度（後端只往上記），順便拿回全部排名。剛進來、還沒完成訂單的新人也要送，不然別人的大廳看不到他
export function sync(state) {
  if (!API) return;
  const at = stageInfo(state);
  return call(me && activeToken() ? { op: 'save', name: me, done: state.done, xp: state.xp, level: at.no, progress: at.have } : { op: 'list' });
}

export async function visitOffice(op, to) {
  if (!canUseEnergy()) throw new Error('請先登入設計需求系統，再進入遊戲參觀同事的辦公桌。');
  const d = await post({ action: 'officeMergeVisit', op, to, viewer: me, gallery: 12 });
  if (d.name !== me) throw new Error('請重新登入自己的帳號');
  return d;
}
