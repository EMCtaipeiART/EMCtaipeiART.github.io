// 雲端：開場領場次編號、結束交成績、讀排行。成績認登入帳號，沒登入的人只能看排行。
const API = 'https://machi-design-api.machi-chen.workers.dev/api';
export const token = () => {
  try {
    if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return '';
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h?.token && Date.now() - Number(h.at) < 86400000) return h.token;
    return localStorage.getItem('designRequestEditorToken') || sessionStorage.getItem('designRequestEditorToken') || '';
  } catch (e) { return ''; }
};
export const cloud = { rows: null, me: '', skew: 0 };           // skew：手機時鐘和伺服器差多少，中午場以伺服器為準
export const now = () => Date.now() + cloud.skew;
export async function rain(op, data = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), sent = Date.now();
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store', signal: c.signal, body: JSON.stringify({ action: 'newyearRain', op, token: token(), ...data }) });
    const j = await r.json();
    if (j.now) cloud.skew = j.now - (sent + Date.now()) / 2;
    if (j.rows) { cloud.rows = j.rows; cloud.me = j.me || ''; }
    return j;
  } catch (e) { return { ok: false, offline: true, error: '暫時連不上雲端' }; } finally { clearTimeout(t); }
}
export const BOARDS = [['week', '本週'], ['noon', '今日中午場'], ['best', '總榜']];
export const ranked = key => (cloud.rows || []).filter(r => r[key] > 0).sort((a, b) => b[key] - a[key]);
export const placeOf = key => ranked(key).findIndex(r => r.name === cloud.me) + 1;
export const mine = () => (cloud.rows || []).find(r => cloud.me && r.name === cloud.me) || null;
