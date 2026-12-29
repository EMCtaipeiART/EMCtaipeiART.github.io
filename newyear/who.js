// 身分與人物圖。身分規則和翻身記相同：?me=、元宇宙帶進來的登入、網站登入；都沒有就是透明人。
// 人物圖和元宇宙用同一份最新角色（橫排 12 個角度，0 正面、1~3 轉右、9~11 轉左）。
const CHAR_API = 'https://emc-ai-stage-classifier.machi-chen.workers.dev/api/public/characters', CACHE = 'plazaCloudChars';
export const GHOST = '透明人';
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export function whoAmI() {
  const q = new URLSearchParams(location.search).get('me'); if (q && q.length < 20) return q;
  try {
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h?.name && Date.now() - Number(h.at) < 86400000) return String(h.name);
    const get = k => localStorage.getItem(k) || sessionStorage.getItem(k) || '';
    if (localStorage.getItem('designRequestEditorLoggedOut') !== '1' && get('designRequestEditorToken')) return get('designRequestEditorDisplayName') || get('designRequestEditorUser') || GHOST;
  } catch (e) {}
  return GHOST;
}
export const image = src => new Promise((ok, bad) => { const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = bad; i.src = src; });
let known; const versions = () => (known ||= readVersions());
async function readVersions() {
  if (local) return {};
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 3500), r = await fetch(CHAR_API, { signal: c.signal }); clearTimeout(t);
    if (r.ok) return (await r.json()).characters || {};
  } catch (e) {}
  try { return JSON.parse(localStorage.getItem(CACHE) || 'null')?.characters || {}; } catch (e) { return {}; }
}
export async function loadAtlas(name) {
  const v = name === GHOST ? {} : await versions(), dir = n => `../pixel-plaza/sprites-hd/${encodeURIComponent(n)}.webp`;
  for (const src of [v[name] && `${CHAR_API}/${encodeURIComponent(name)}/atlas-hd.png?v=${v[name]}`, dir(name), dir(GHOST)].filter(Boolean)) { try { return await image(src); } catch (e) {} }
  return null;
}
// 排行榜的小頭像：最新角色的小圖（約 50 KB），沒有就用網站內的備份
export async function faces(names) {
  const v = await versions(); return Object.fromEntries(names.map(n => [n, v[n] ? `${CHAR_API}/${encodeURIComponent(n)}/atlas.png?v=${v[n]}` : `../pixel-plaza/sprites-hd/${encodeURIComponent(n)}.webp`]));
}
export const ghostFace = `../pixel-plaza/sprites-hd/${encodeURIComponent(GHOST)}.webp`;
export function portrait(atlas) {
  const h = atlas.height, c = document.createElement('canvas'); c.width = c.height = 480;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(atlas, 0, 0, h, h, 0, 0, 480, 480); return c.toDataURL();
}
