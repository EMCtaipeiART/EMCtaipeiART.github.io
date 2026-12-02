// UI 美術唯一入口：路徑、DOM 圖片與可安全畫入 canvas 的預載圖片。
import { WEAPONS, PACKS, TALENTS, SKILL_KEYS, skillOf } from './data.js?v=10';

export function artURL(kind, id, key = 'q') {
  let file, ext = 'webp';
  if (kind === 'weapon') file = `w_${WEAPONS[id] ? id : 'stapler'}`;
  else if (kind === 'skill' || kind === 'pack') file = `${PACKS[id] ? id : 'noise'}_${kind === 'pack' ? 'q' : SKILL_KEYS.includes(key) ? key : 'q'}`;
  else if (kind === 'scene') {
    if (!/^logo$/.test(id)) throw new Error('未知場景素材');
    file = `scene/${id}`;
  }
  else if (kind === 'coin' || kind === 'cover') file = kind;
  else if (kind === 'gem') { file = 'gem'; ext = 'svg'; }
  else if (kind === 'talent') { file = `t_${TALENTS[id] ? id : 'hp'}`; ext = 'svg'; }
  else throw new Error('未知美術類別');
  return new URL(`./art/${file}.${ext}?v=10`, import.meta.url).href;
}

export function artImage(kind, id, key, alt = '', cls = '') {
  const im = document.createElement('img');
  im.className = `art ${cls}`.trim(); im.alt = alt || (kind === 'coin' ? '金幣' : kind === 'gem' ? '結晶' : ''); im.draggable = false;
  im.width = im.height = ['coin', 'gem', 'talent'].includes(kind) ? 96 : 192;
  if (kind === 'cover') { im.width = 1200; im.height = 1200; im.fetchPriority = 'high'; }
  if (kind === 'scene' && id === 'logo') { im.width = 900; im.height = 283; im.fetchPriority = 'high'; }
  im.decoding = 'async'; im.src = artURL(kind, id, key);
  // 網路失敗時保留旁邊的文字；不要顯示瀏覽器的破圖符號。
  im.addEventListener('error', () => { im.style.visibility = 'hidden'; if (kind === 'scene' && id === 'logo') { im.hidden = true; im.previousElementSibling?.classList.remove('sr-only'); } });
  return im;
}

const cache = new Map();
export function loadArt(kind, id, key) {
  const url = artURL(kind, id, key);
  if (!cache.has(url)) cache.set(url, new Promise(resolve => {
    const im = new Image();
    // 必須在 src 之前設定；同源圖片／允許 CORS 的重新導向才可畫進 canvas。
    im.crossOrigin = 'anonymous';
    im.onload = async () => { try { await Promise.race([im.decode(), new Promise(r => setTimeout(r, 1500))]); } catch (_) {} resolve(im); };
    im.onerror = () => resolve(null);
    im.src = url;
  }));
  return cache.get(url);
}
/** slots＝三顆鈕裝的招式代號 */
export const preloadLoadout = (weapon, slots) => Promise.all([
  loadArt('weapon', weapon), ...Object.values(slots).map(ref => { const s = skillOf(ref); return s && loadArt('skill', s.pk, s.k); }), loadArt('coin'),
]);
export const preloadAllArt = () => Promise.all([
  ...Object.keys(WEAPONS).map(id => loadArt('weapon', id)),
  ...Object.keys(PACKS).flatMap(id => SKILL_KEYS.map(k => loadArt('skill', id, k))),
  loadArt('coin'), loadArt('gem'), loadArt('cover'),
]);
