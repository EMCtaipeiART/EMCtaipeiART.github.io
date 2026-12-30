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
export const cloud = { rain: null, sheep: null, beast: null, grab: null, dish: null, tile: null, pin: null, poke: null, ring: null, scoop: null, rich: null, pool: null, due: 0, me: '', skew: 0 };           // skew：手機時鐘和伺服器差多少，中午場以伺服器為準
export const now = () => Date.now() + cloud.skew;
const ACTION = { rain: 'newyearRain', sheep: 'newyearSheep', beast: 'newyearBeast', grab: 'newyearGrab', dish: 'newyearDish', tile: 'newyearTile', pin: 'newyearPin', poke: 'newyearPoke', ring: 'newyearRing', scoop: 'newyearScoop', rich: 'newyearRich', herd: 'newyearHerd', street: 'newyearStreet' };
export async function call(game, op, data = {}, last = false) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), sent = Date.now();
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store', keepalive: last, signal: c.signal, body: JSON.stringify({ action: ACTION[game], op, token: token(), ...data }) });
    const j = await r.json();
    if (j.now) cloud.skew = j.now - (sent + Date.now()) / 2;
    if (j.rows) { cloud[game] = j.rows; cloud.me = j.me || ''; }
    if (j.beast) { cloud.pool = j.beast; cloud.due = j.due || 0; }   // 年獸共用血量、還能領的擊退獎勵
    return j;
  } catch (e) { return { ok: false, offline: true, error: '暫時連不上雲端' }; } finally { clearTimeout(t); }
}
export const BOARDS = { rain: [['week', '本週'], ['noon', '今日中午場'], ['best', '總榜']], sheep: [['week', '本週'], ['best', '總榜']], beast: [['total', '累計功勞'], ['week', '本週單場'], ['best', '單場最高']], grab: [['week', '本週單場'], ['wins', '搶贏次數'], ['best', '單場最高']], dish: [['week', '本週單場'], ['wins', '同桌第一'], ['best', '單場最高']], tile: [['day', '今天這副'], ['days', '胡牌天數'], ['best', '最快紀錄']] };
for (const k of ['pin', 'poke', 'ring', 'scoop']) BOARDS[k] = [['week', '本週'], ['best', '總榜']];
BOARDS.rich = [['net', '身家'], ['toll', '收過路費'], ['shops', '店面']];
// 麻將比用時，越短越前面；今天還沒胡的人排在後面，比剩幾張
const quick = (key, r) => r[key] || (key === 'day' && r.left ? 1e6 + r.left : 0);
// 羊塔同層數時比完美次數
export const ranked = (game, key) => game === 'tile' && key !== 'days' ? (cloud.tile || []).filter(r => quick(key, r)).sort((a, b) => quick(key, a) - quick(key, b)) : (cloud[game] || []).filter(r => r[key] > 0).sort((a, b) => b[key] - a[key] || (b[key + 'Perfect'] || 0) - (a[key + 'Perfect'] || 0));
export const placeOf = (game, key) => ranked(game, key).findIndex(r => r.name === cloud.me) + 1;
export const mine = game => (cloud[game] || []).find(r => cloud.me && r.name === cloud.me) || null;
