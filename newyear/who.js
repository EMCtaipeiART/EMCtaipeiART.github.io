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
    if (localStorage.getItem('designRequestEditorLoggedOut') !== '1' && get('designRequestEditorToken')) { const l = [get('designRequestEditorDisplayName'), get('designRequestEditorUser')].filter(Boolean); let c = {}; try { c = JSON.parse(localStorage.getItem(CACHE) || 'null')?.characters || {}; } catch (e) {} return l.find(n => c[n]) || l[0] || GHOST; }
  } catch (e) {}
  return GHOST;
}
export const image = src => new Promise((ok, bad) => { const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = bad; i.src = src; });
let known; const cloud = () => (known ||= readCloud()), versions = async () => (await cloud()).characters || {};
async function readCloud() {
  if (local) return {};
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 3500), r = await fetch(CHAR_API, { signal: c.signal }); clearTimeout(t);
    if (r.ok) return await r.json();
  } catch (e) {}
  try { return JSON.parse(localStorage.getItem(CACHE) || 'null') || {}; } catch (e) { return {}; }
}
let made; const manifest = () => (made ||= fetch('../pixel-plaza/walk-manifest.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
/** 走路圖（12 個角度 × 左右腳兩排）。挑圖規則和元宇宙相同：雲端的優先，比造型舊的不用；沒有就回 null */
export async function walkOf(name) {
  const j = await cloud(), m = (await manifest())[name], look = j.characters?.[name], w = j.walks?.[name], list = [w && !(m && w < (look || 0)) && `${CHAR_API}/${encodeURIComponent(name)}/walk-hd.png?v=${w}`, !(look && m && m < look) && `../pixel-plaza/sprites-walk-hd/${encodeURIComponent(name)}.webp${m ? `?v=${m}` : ''}`].filter(Boolean);
  for (const src of list) { try { return await image(src); } catch (e) {} } return null;
}
export async function loadAtlas(name) {
  const v = name === GHOST ? {} : await versions(), dir = n => `../pixel-plaza/sprites-hd/${encodeURIComponent(n)}.webp`;
  for (const src of [v[name] && `${CHAR_API}/${encodeURIComponent(name)}/atlas-hd.png?v=${v[name]}`, dir(name), dir(GHOST)].filter(Boolean)) { try { return await image(src); } catch (e) {} }
  return null;
}
/* 圓框頭像：從高解析人物圖裁出正面的臉，存成一張小圖。不要把整排角度的長圖直接放進圓框——iPhone 有時不裁，會整排跑出來，小圖放大也會糊。 */
const HEADS = 'newyearHeads', HS = 144, heads = {}, asked = {}; let store = {}, busy = 0; const line = [];
try { store = JSON.parse(localStorage.getItem(HEADS) || '{}') || {}; } catch (e) {}
export const ghostFace = './art/ghost-head.webp?v=1';
export const faceOf = name => heads[name] || ghostFace;
/** 一次最多載三張大圖，免得排行榜一打開就塞滿網路 */
const turn = job => new Promise((ok, bad) => { const go = () => { busy++; job().then(ok, bad).finally(() => { busy--; line.shift()?.(); }); }; busy < 3 ? go() : line.push(go); });
export const atlasOf = name => turn(() => loadAtlas(name)).then(im => im || Promise.reject());
function crop(im) {
  const a = im.height, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = HS; const l = c.createRadialGradient(HS / 2, HS / 2, 0, HS / 2, HS / 2, HS * .7); l.addColorStop(0, '#ffeec2'); l.addColorStop(1, '#eebf6a'); c.fillStyle = l; c.fillRect(0, 0, HS, HS);
  c.imageSmoothingQuality = 'high'; c.drawImage(im, a * .23, a * .013, a * .54, a * .54, 0, 0, HS, HS); return cv.toDataURL('image/jpeg', .9);
}
export function headOf(name) {
  return asked[name] ||= (async () => {
    const v = String((await versions())[name] || 0), old = store[name]; if (old?.v === v && old.u) return heads[name] = old.u;
    const im = await turn(() => loadAtlas(name)); if (!im) throw 0; const u = heads[name] = crop(im); store[name] = { v, u }; try { localStorage.setItem(HEADS, JSON.stringify(store)); } catch (e) {} return u;
  })().catch(() => { delete asked[name]; return ghostFace; });
}
/** 圓框頭像的 HTML；放進畫面後呼叫 paint(外層) 才會載真人的臉，看不到的先不載 */
const safe = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const faceImg = name => `<span class="face"><img data-face="${safe(name)}" src="${faceOf(name)}" alt=""></span>`;
const watch = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { watch.unobserve(e.target); headOf(e.target.dataset.face).then(u => { e.target.src = u; }); } }, { rootMargin: '80px' });
export const paint = root => root.querySelectorAll('img[data-face]').forEach(i => { if (!heads[i.dataset.face]) watch.observe(i); });
