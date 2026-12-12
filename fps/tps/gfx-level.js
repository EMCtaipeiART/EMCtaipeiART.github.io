// 畫質等級（高／中／低）：網址 ?gfx=high|mid|low ＞ 本機記住的設定 ＞ 自動（手機中、電腦高）。
// 不可 import three（shim.js 要在載入 three 模組前就知道等級）。
export const GFX_KEY = 'emcChairGfx';
export const GFX_LEVELS = ['high', 'mid', 'low'];
export const GFX_NAMES = { high: '高', mid: '中', low: '低' };

export function gfxLevel() {
  const q = new URLSearchParams(location.search).get('gfx');
  if (GFX_LEVELS.includes(q)) return q;
  try { const s = localStorage.getItem(GFX_KEY); if (GFX_LEVELS.includes(s)) return s; } catch (e) {}
  const touch = matchMedia('(pointer: coarse)').matches;
  return touch ? 'mid' : 'high';
}
export function setGfxLevel(v) { try { localStorage.setItem(GFX_KEY, v); } catch (e) {} }
