// 頭頭是道的光影：逐格衝擊光（fx/hit.webp，24 格黑底動畫）依角色顏色先染好，之後每格只貼一小塊圖，不必即時混色。
const N = 24, COLS = 6, S = 112, sheets = new Map(); let src = null;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : '#ffffff';
/** 黑底變透明：越亮越不透明，最亮的地方留白芯，其餘是角色的顏色 */
function tint(col) {
  const c = document.createElement('canvas'); c.width = S * COLS; c.height = S * N / COLS; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, [r, g, b] = rgb(col);
  for (let i = 0; i < d.length; i += 4) { const m = d[i]; if (m < 6) { d[i + 3] = 0; continue; } const w = m > 170 ? (m - 170) / 85 : 0; d[i] = r + (255 - r) * w; d[i + 1] = g + (255 - g) * w; d[i + 2] = b + (255 - b) * w; d[i + 3] = Math.min(255, m * 1.35); }
  x.putImageData(im, 0, 0); return c;
}
/** 開局前先染好這局會用到的顏色，一次染一張，不卡畫面 */
export function warm(cols) {
  const go = () => { const c = cols.map(hex).find(k => !sheets.has(k)); if (!c) return; if (sheets.size > 11) sheets.delete(sheets.keys().next().value); sheets.set(c, tint(c)); setTimeout(go, 30); };
  if (src?.complete && src.naturalWidth) return go();
  src = new Image(); src.onload = go; src.src = new URL('fx/hit.webp?v=1', import.meta.url).href;
}
export const HIT_FRAMES = N;
/** 畫第 n 格，置中在 x、y，寬 w */
export function drawHit(g, col, n, x, y, w, rot = 0) {
  const s = sheets.get(hex(col)) || sheets.get('#ffffff'); if (!s || n < 0 || n >= N) return;
  const sx = n % COLS * S, sy = (n / COLS | 0) * S; if (!rot) { g.drawImage(s, sx, sy, S, S, x - w / 2, y - w / 2, w, w); return; }
  g.translate(x, y); g.rotate(rot); g.drawImage(s, sx, sy, S, S, -w / 2, -w / 2, w, w); g.rotate(-rot); g.translate(-x, -y);
}
