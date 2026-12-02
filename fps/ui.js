// 畫面小零件：主程式與商店共用。
import { WEAPONS, STATUS, skillOf, tierOf, fmt } from './data.js?v=10';
import { artImage } from './art.js?v=10';

export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// 圖示旁已有名稱時使用空 alt，避免螢幕閱讀器重複朗讀。
export const artLabel = (tag, cls, kind, id, text, key) => {
  const node = el(tag, 'art-label ' + cls);
  node.title = text; node.append(artImage(kind, id, key), el('span', 'art-name', text)); return node;
};
export const setArtLabel = (node, kind, id, text) => {
  node.replaceChildren(artImage(kind, id), el('span', 'art-name', text)); node.classList.add('art-label');
};
export const coinLabel = amount => { const node = el('span', 'coin'); node.append(artImage('coin'), fmt(amount)); return node; };
export const gemLabel = amount => { const node = el('span', 'gem'); node.append(artImage('gem'), fmt(amount)); return node; };
export const lvText = lv => { const tier = tierOf(lv); return `Lv${lv}${tier ? ` ★${tier}` : ''}`; };
export const weaponLabel = p => artLabel('span', '', 'weapon', p.w, `${WEAPONS[p.w].name} ${lvText(p.lv)}`);
/** 狀態小標籤（緩速／定身／標記）。hot＝手上的武器剛好吃這個狀態 */
export const statusTag = (id, hot = false) => { const t = el('i', 'st st-' + id + (hot ? ' hot' : ''), STATUS[id].n + (hot ? '・連動' : '')); t.title = STATUS[id].d; return t; };
/** 三顆鈕裝的招式，用小圖排一列 */
export const skillIcons = refs => {
  const node = el('span', 'skill-icons');
  for (const ref of refs) { const s = skillOf(ref); if (!s) continue; const im = artImage('skill', s.pk, s.k, s.def.n); im.title = s.def.n; node.append(im); }
  return node;
};
