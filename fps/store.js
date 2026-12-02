// 玩家身分與紀錄：先存這台裝置，有登入網站就同步到雲端帳號（跨裝置）。
import { newSave, cleanSave, mergeSave } from './data.js?v=10';

const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const Q = new URLSearchParams(location.search);
const API = ((LOCAL && Q.get('api')) || 'https://machi-design-api.machi-chen.workers.dev') + '/minigames/fpssave';
const get = k => { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
const clean = s => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12);

function identity() {
  try {
    if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return { name: '', token: '' };
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h && h.name && Date.now() - Number(h.at) < 86400000) return { name: clean(h.name), token: h.token || get('designRequestEditorToken') };
  } catch (e) {}
  const token = get('designRequestEditorToken');
  if (token) return { name: clean(get('designRequestEditorDisplayName') || get('designRequestEditorUser')), token };
  if (LOCAL && Q.get('as')) return { name: clean(Q.get('as')), token: Q.get('token') || '' };
  return { name: '', token: '' };
}
export const me = identity();

// V4 鍵存新格式；還沒有就讀舊版（V3）的紀錄轉過來。舊的鍵不刪（登入併入訪客紀錄時除外）。
const WHO = me.name || '_guest', KEY = 'emcFpsSaveV4:' + WHO;
const readSave = k => { try { const v = localStorage.getItem(k); return v ? cleanSave(JSON.parse(v)) : null; } catch (e) { return null; } };
const load = who => readSave('emcFpsSaveV4:' + who) || readSave('emcFpsSaveV3:' + who);
let save = load(WHO);
if (me.name) {   // 登入前在這台玩的訪客紀錄併進帳號（只併一次）
  const guest = load('_guest');
  if (guest) { save = save ? mergeSave(guest, save) : guest; try { localStorage.removeItem('emcFpsSaveV4:_guest'); localStorage.removeItem('emcFpsSaveV3:_guest'); localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
}
save = save || newSave();

export const getSave = () => save;
let status = me.token ? '紀錄同步中…' : '沒有登入：紀錄只存在這台裝置';
const listeners = [];
export const onChange = fn => listeners.push(fn);
export const getStatus = () => status;
const notify = () => listeners.forEach(fn => fn(save));
const writeLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// 大廳：登入的人上傳紀錄時順便回報「我在這裡（開著哪個房間）」，並拿回大家的裝備與進度
let rows = null, rowsLive = false, presence = () => ({});
export const setPresence = fn => { presence = fn; };
export const getLobby = () => ({ rows, live: rowsLive });
let timer = 0;
/** 換掉紀錄（買東西、打完一波…）。soon＝很快上傳雲端 */
export function setSave(next, soon = true) {
  save = next; writeLocal(); notify();
  if (soon) { clearTimeout(timer); timer = setTimeout(() => sync(), 1500); }
}
/** leaving＝頁面快被收起來（用 keepalive 送）；gone＝真的離開遊戲了，大廳不再顯示在線 */
export async function sync(leaving = false, gone = false) {
  clearTimeout(timer);
  if (!me.token) return;
  try {
    const body = JSON.stringify({ token: me.token, save, ...(gone ? { bye: true } : { lobby: !leaving, room: presence().room || '' }) });
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: leaving, signal: leaving ? undefined : AbortSignal.timeout(9000) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'error');
    if (!j.login) { status = '登入已過期：回網站重新登入，紀錄才會存到帳號'; rowsLive = false; }
    else {
      save = mergeSave(j.save, save); writeLocal(); status = `紀錄已存到帳號「${j.nick}」`;
      if (Array.isArray(j.lobby)) { rows = j.lobby; rowsLive = true; }
    }
  } catch (e) { status = '雲端暫時連不上：紀錄先存在這台裝置'; }
  notify();
}
/** 更新大廳名單：登入的人跟著紀錄一起同步（看得到誰在線上），沒登入只讀公開的進度榜 */
export async function loadLobby() {
  if (me.token) { await sync(); if (rowsLive) return; }
  try {
    const res = await fetch(API, { signal: AbortSignal.timeout(9000) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'error');
    rows = j.top || []; rowsLive = false;
  } catch (e) { rows = rows || false; }   // false＝讀不到
  notify();
}
