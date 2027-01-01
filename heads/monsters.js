// 頭頭是道：每關的怪物圖。優先用 heads/monsters/<id>.webp（Higgsfield 生成的絨毛玩偶怪），
// 沒有圖就用這裡的程式畫：胖圓身體、粗黑外框、縫線、刺繡眼睛，每隻有自己的配件。
import { STAGES } from './logic.js?v=10';

const SIZE = 256, urls = {};
const OUT = '#2a1a2e';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * (1 + f))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function felt(g, path, color) {
  g.save(); path(); const gr = g.createRadialGradient(SIZE * .38, SIZE * .3, 10, SIZE * .5, SIZE * .55, SIZE * .55);
  gr.addColorStop(0, shade(color, .35)); gr.addColorStop(.6, color); gr.addColorStop(1, shade(color, -.28));
  g.fillStyle = gr; g.fill(); g.lineWidth = 7; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); g.restore();
}
function stitch(g, path) { g.save(); path(); g.setLineDash([6, 7]); g.lineWidth = 2.5; g.strokeStyle = '#ffffffa0'; g.stroke(); g.restore(); }
function eyes(g, x, y, gap, r, mood = '') {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, y, r, r * 1.12, 0, 0, 6.29); g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke();
    g.fillStyle = OUT; g.beginPath(); g.arc(ex + s * r * .12, y + r * .15, r * .58, 0, 6.29); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + s * r * .12 - r * .2, y - r * .1, r * .2, 0, 6.29); g.fill();
    if (mood === 'angry') { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - s * r * 1.1, y - r * 1.5); g.lineTo(ex + s * r * .9, y - r * .95); g.stroke(); }
    if (mood === 'tired') { g.fillStyle = shade('#6a4a8a', 0); g.globalAlpha = .45; g.beginPath(); g.ellipse(ex, y + r * 1.15, r * .9, r * .3, 0, 0, 6.29); g.fill(); g.globalAlpha = 1;
      g.fillStyle = OUT; g.fillRect(ex - r * 1.05, y - r * 1.2, r * 2.1, r * .9); }
  }
  g.fillStyle = '#ff8fb1aa'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * gap * 1.65, y + r * 1.4, r * .6, r * .32, 0, 0, 6.29); g.fill(); }
}
function mouth(g, x, y, w, kind = 'grin') {
  g.lineWidth = 5; g.strokeStyle = OUT; g.lineCap = 'round';
  if (kind === 'fang') { g.fillStyle = '#7a1f2e'; g.beginPath(); g.ellipse(x, y, w, w * .55, 0, 0, Math.PI); g.fill(); g.stroke(); g.fillStyle = '#fff';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * .55, y); g.lineTo(x + s * w * .3, y + w * .42); g.lineTo(x + s * w * .1, y); g.fill(); } return; }
  if (kind === 'o') { g.fillStyle = '#7a1f2e'; g.beginPath(); g.ellipse(x, y, w * .45, w * .55, 0, 0, 6.29); g.fill(); g.stroke(); return; }
  if (kind === 'flat') { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * .2, x + w, y + w * .1); g.stroke(); return; }
  g.beginPath(); g.moveTo(x - w, y - w * .2); g.quadraticCurveTo(x, y + w * .8, x + w, y - w * .2); g.stroke();
}
const blob = (g, rx, ry, cy = SIZE * .56) => () => { g.beginPath(); g.ellipse(SIZE / 2, cy, rx, ry, 0, 0, 6.29); };
const rrect = (g, x, y, w, h, r) => () => { g.beginPath(); g.roundRect(x, y, w, h, r); };

const DRAW = {
  clock(g, c) {
    for (const s of [-1, 1]) { felt(g, () => { g.beginPath(); g.arc(128 + s * 62, 52, 26, 0, 6.29); }, '#ffd23f'); }
    g.lineWidth = 7; g.strokeStyle = OUT; g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 64); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 46, 220); g.lineTo(128 + s * 62, 246); g.stroke(); }
    felt(g, blob(g, 98, 96, 140), c); stitch(g, blob(g, 86, 84, 140));
    g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(128, 168, 44, 0, 6.29); g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(128, 168); g.lineTo(128, 136); g.moveTo(128, 168); g.lineTo(150, 176); g.stroke();
    eyes(g, 128, 108, 32, 15, 'angry'); mouth(g, 128, 134, 16, 'fang');
  },
  octo(g, c) {
    for (let i = 0; i < 5; i++) { const x = 52 + i * 38; felt(g, () => { g.beginPath(); g.moveTo(x - 16, 150); g.quadraticCurveTo(x - 24 + (i % 2) * 20, 210, x + (i - 2) * 8, 236); g.quadraticCurveTo(x + 22, 205, x + 16, 150); g.closePath(); }, shade(c, -.08)); }
    felt(g, () => { g.beginPath(); g.ellipse(128, 118, 96, 88, 0, Math.PI * .95, Math.PI * 2.05); g.quadraticCurveTo(128, 200, 30, 130); g.closePath(); }, c);
    stitch(g, () => { g.beginPath(); g.ellipse(128, 118, 82, 74, 0, Math.PI, Math.PI * 2); });
    eyes(g, 128, 118, 32, 14, 'tired'); mouth(g, 128, 150, 14, 'flat');
    g.fillStyle = '#ff4f6d'; g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 168); g.lineTo(116, 182); g.lineTo(128, 214); g.lineTo(140, 182); g.closePath(); g.fill(); g.stroke();
  },
  copier(g, c) {
    felt(g, rrect(g, 40, 70, 176, 160, 34), c); stitch(g, rrect(g, 52, 82, 152, 136, 26));
    felt(g, rrect(g, 30, 52, 196, 40, 18), shade(c, -.15));
    g.fillStyle = '#fff'; g.strokeStyle = OUT; g.lineWidth = 4; g.save(); g.translate(128, 196); g.rotate(.08); g.beginPath(); g.rect(-44, -6, 88, 56); g.fill(); g.stroke();
    g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-32, 12 + i * 12); g.lineTo(30, 12 + i * 12); g.stroke(); } g.restore();
    g.fillStyle = '#7a1f2e'; g.beginPath(); g.roundRect(70, 180, 116, 22, 10); g.fill(); g.lineWidth = 4; g.stroke();
    eyes(g, 128, 130, 36, 16, 'angry');
    g.fillStyle = '#ff5050'; g.beginPath(); g.arc(196, 72, 7, 0, 6.29); g.fill();
  },
  bug(g, c) {
    g.lineWidth = 6; g.strokeStyle = OUT; g.lineCap = 'round';
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(128 + s * 70, 150 + i * 28); g.lineTo(128 + s * 112, 140 + i * 36); g.stroke(); }
      g.beginPath(); g.moveTo(128 + s * 26, 70); g.quadraticCurveTo(128 + s * 50, 30, 128 + s * 70, 28); g.stroke(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(128 + s * 72, 28, 10, 0, 6.29); g.fill(); g.stroke(); }
    felt(g, blob(g, 92, 90, 152), c); stitch(g, blob(g, 80, 78, 152));
    g.lineWidth = 5; g.beginPath(); g.moveTo(128, 120); g.lineTo(128, 238); g.stroke();
    g.fillStyle = '#ff5a5a'; for (const [x, y, r] of [[82, 190, 14], [176, 186, 12], [96, 222, 9], [164, 222, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.lineWidth = 3; g.stroke(); }
    felt(g, blob(g, 58, 44, 104), shade(c, -.2)); eyes(g, 128, 100, 24, 13); mouth(g, 128, 122, 16, 'grin');
  },
  redo(g, c) {
    const path = () => { g.beginPath(); g.moveTo(50, 230); g.lineTo(52, 110); g.quadraticCurveTo(60, 40, 128, 38); g.quadraticCurveTo(196, 40, 204, 110); g.lineTo(206, 230);
      for (let i = 0; i < 5; i++) g.quadraticCurveTo(206 - i * 31.2 - 15, 214 + (i % 2) * 12, 206 - (i + 1) * 31.2, 230); g.closePath(); };
    felt(g, path, c);
    g.strokeStyle = '#c9cfd6'; g.lineWidth = 3; for (const [a, b, d, e] of [[70, 80, 110, 120], [150, 60, 190, 100], [80, 170, 120, 150]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
    g.strokeStyle = '#e0303a'; g.lineWidth = 4; g.beginPath(); g.moveTo(70, 190); g.quadraticCurveTo(100, 170, 120, 196); g.quadraticCurveTo(140, 214, 170, 186); g.stroke();
    g.beginPath(); g.arc(170, 150, 14, 0, 6.29); g.stroke(); g.beginPath(); g.moveTo(160, 140); g.lineTo(180, 160); g.stroke();
    eyes(g, 128, 108, 30, 14); mouth(g, 128, 134, 18, 'grin');
    g.save(); g.translate(214, 150); g.rotate(.5); g.fillStyle = '#e0303a'; g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.roundRect(-8, -52, 16, 80, 6); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-8, 28); g.lineTo(0, 46); g.lineTo(8, 28); g.closePath(); g.fill(); g.stroke(); g.restore();
  },
  sheet(g, c) {
    for (const s of [-1, 1]) felt(g, rrect(g, 128 + s * 96 - 22, 120, 44, 80, 20), shade(c, -.15));
    felt(g, rrect(g, 50, 46, 156, 190, 26), c);
    g.strokeStyle = '#ffffff90'; g.lineWidth = 2.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(54, 46 + i * 31.6); g.lineTo(202, 46 + i * 31.6); g.stroke(); }
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(50 + i * 39, 50); g.lineTo(50 + i * 39, 232); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(70, 84, 116, 60, 18); g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke();
    eyes(g, 128, 112, 28, 13, 'angry'); mouth(g, 128, 176, 20, 'flat');
  },
  ghost(g, c) {
    const path = () => { g.beginPath(); g.moveTo(46, 220); g.lineTo(48, 120); g.quadraticCurveTo(54, 40, 128, 38); g.quadraticCurveTo(202, 40, 208, 120); g.lineTo(210, 220);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(210 - i * 41 - 20, 250, 210 - (i + 1) * 41, 220); g.closePath(); };
    felt(g, path, c); stitch(g, () => { g.beginPath(); g.arc(128, 120, 62, Math.PI * 1.1, Math.PI * 1.9); });
    eyes(g, 128, 112, 30, 14, 'tired'); mouth(g, 128, 146, 12, 'o');
    g.save(); g.translate(206, 170); g.fillStyle = '#ffd23f'; g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.lineTo(10, -26); g.lineTo(-10, -26); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.stroke(); g.globalAlpha = .35; g.fillStyle = '#fff6a0'; g.beginPath(); g.arc(0, 8, 30, 0, Math.PI); g.fill(); g.restore();
  },
  dragon(g, c) {
    for (const s of [-1, 1]) felt(g, () => { g.beginPath(); g.moveTo(128 + s * 70, 120); g.lineTo(128 + s * 124, 80); g.lineTo(128 + s * 112, 128); g.lineTo(128 + s * 124, 150); g.lineTo(128 + s * 76, 170); g.closePath(); }, '#ffb36b');
    for (const s of [-1, 1]) felt(g, () => { g.beginPath(); g.moveTo(128 + s * 30, 66); g.lineTo(128 + s * 46, 22); g.lineTo(128 + s * 58, 74); g.closePath(); }, '#fff1c9');
    felt(g, blob(g, 86, 92, 148), c); stitch(g, blob(g, 74, 80, 148));
    g.fillStyle = '#ffe1a8'; g.beginPath(); g.ellipse(128, 190, 46, 38, 0, 0, 6.29); g.fill();
    eyes(g, 128, 120, 28, 14, 'angry'); mouth(g, 128, 150, 18, 'o');
    g.save(); g.translate(128, 176); g.fillStyle = '#ffd23f'; g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-26, 30, 0, 56); g.quadraticCurveTo(26, 30, 0, 0); g.fill(); g.stroke(); g.restore();
  },
  kpi(g, c) {
    g.lineWidth = 6; g.strokeStyle = OUT; g.beginPath(); g.moveTo(128, 60); g.lineTo(128, 24); g.stroke();
    g.fillStyle = '#ff4f6d'; g.beginPath(); g.moveTo(128, 6); g.lineTo(146, 30); g.lineTo(110, 30); g.closePath(); g.fill(); g.stroke();
    felt(g, rrect(g, 44, 58, 168, 178, 40), c); stitch(g, rrect(g, 56, 70, 144, 154, 32));
    const bars = [['#2f9bff', 26], ['#2fcf6a', 40], ['#ff7a2f', 56]];
    bars.forEach(([col, h], i) => { g.fillStyle = col; g.strokeStyle = OUT; g.lineWidth = 3.5; g.beginPath(); g.roundRect(84 + i * 32, 214 - h, 24, h, 5); g.fill(); g.stroke(); });
    eyes(g, 128, 110, 32, 15, 'angry'); mouth(g, 128, 140, 14, 'flat');
  },
  boss(g, c) {
    felt(g, () => { g.beginPath(); g.moveTo(40, 150); g.quadraticCurveTo(128, 100, 216, 150); g.lineTo(236, 246); g.lineTo(20, 246); g.closePath(); }, '#e0303a');
    for (const s of [-1, 1]) felt(g, () => { g.beginPath(); g.moveTo(128 + s * 40, 70); g.quadraticCurveTo(128 + s * 86, 44, 128 + s * 92, 6); g.quadraticCurveTo(128 + s * 64, 50, 128 + s * 66, 86); g.closePath(); }, '#fff1c9');
    felt(g, blob(g, 94, 92, 150), c); stitch(g, blob(g, 82, 80, 150));
    felt(g, () => { g.beginPath(); g.moveTo(88, 76); g.lineTo(92, 36); g.lineTo(110, 58); g.lineTo(128, 28); g.lineTo(146, 58); g.lineTo(164, 36); g.lineTo(168, 76); g.closePath(); }, '#ffd23f');
    g.fillStyle = '#ff4f6d'; g.beginPath(); g.arc(128, 62, 7, 0, 6.29); g.fill();
    eyes(g, 128, 130, 32, 15, 'angry'); mouth(g, 128, 168, 26, 'fang');
  },
};

function draw(st) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(SIZE / 2, SIZE - 10, 86, 12, 0, 0, 6.29); g.fill();
  (DRAW[st.mon] || DRAW.boss)(g, st.color);
  return c.toDataURL('image/png');
}
const exists = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = src; });
/** 怪物圖網址：有 monsters/<id>.webp 就用，否則用程式畫的 */
export function monsterUrl(stageOrId) {
  const st = typeof stageOrId === 'object' ? stageOrId : STAGES.find(s => s.id === Number(stageOrId)) || STAGES[0];
  return urls[st.mon] || (urls[st.mon] = draw(st));
}
// 有放圖檔的怪物 id 才去載（避免每次開頁面打 10 個 404）；放了 monsters/<id>.webp 就把 id 加進來
// 2026-12-20 Machi 同意用 Higgsfield（GPT Image 2.6）生成 10 隻絨毛玩偶怪物，256px 透明底
const HAS_IMG = ['clock', 'octo', 'copier', 'bug', 'redo', 'sheet', 'ghost', 'dragon', 'kpi', 'boss'];
for (const id of HAS_IMG) urls[id] = `./monsters/${id}.webp?v=1`;
// 圖載不到（離線、檔案不見）才退回程式畫的版本
export const monstersReady = Promise.all(HAS_IMG.map(async id => { if (!(await exists(urls[id]))) delete urls[id]; }));

/** 後面章節的怪物換顏色：回傳盤面用的圖。hue＝0 直接用原圖；其他用和 CSS hue-rotate() 相同的矩陣先烘一張 canvas，
 *  跟選關畫面、血條上（CSS --hue）的顏色一致。回傳物件有 complete／naturalWidth，game.js 照樣判斷「圖好了沒」。 */
export function tinted(url, hue) {
  const img = new Image(); img.src = url;
  if (!hue) return img;
  const cv = document.createElement('canvas'); cv.complete = false; cv.naturalWidth = 0;
  img.onload = () => {
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    try {
      const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, a = hue * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const m = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928,
        .213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283,
        .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], gg = p[i + 1], b = p[i + 2];
        p[i] = m[0] * r + m[1] * gg + m[2] * b; p[i + 1] = m[3] * r + m[4] * gg + m[5] * b; p[i + 2] = m[6] * r + m[7] * gg + m[8] * b;
      }
      g.putImageData(d, 0, 0);
    } catch (e) {}
    cv.complete = true; cv.naturalWidth = cv.width;
  };
  return cv;
}
