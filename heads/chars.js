// 大頭圖：優先用 heads/plush/<id>.webp（2026-12-31 第二版：ChatGPT 依每人特徵＋招式重畫的立體玩偶大頭，透明底、已裁到外框）。
// 沒有玩偶圖的（新同事）退回舊做法：雲端圖集或 pixel-plaza/sprites-hd 裁頭、烘成圓形大頭。遊戲每幀只貼圖。
import './people.js?v=11';
import { CHARS, GHOST, byId, addPeople } from './logic.js?v=11';

const CHAR_API = 'https://emc-ai-stage-classifier.machi-chen.workers.dev/api/public/characters';
const CACHE = 'plazaCloudChars';   // 和元宇宙、翻身記共用的人物清單快取
const SIZE = 192;
const faces = {}, raw = {}, plush = {}, urls = {};
const PLUSH = id => `./plush/${encodeURIComponent(id)}.webp?v=3`;

async function cloudList() {
  let j = null;
  try {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 4000);
    const r = await fetch(CHAR_API, { signal: stop.signal });
    clearTimeout(timer);
    if (r.ok) { j = await r.json(); try { localStorage.setItem(CACHE, JSON.stringify(j)); } catch (e) {} }
  } catch (e) {}
  if (!j?.characters) { try { j = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) {} }
  return j?.characters || {};
}
const image = src => new Promise((ok, bad) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => ok(img); img.onerror = bad; img.src = src; });

function bake(src, color, pet) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'), R = SIZE / 2, ring = 9;
  g.save(); g.beginPath(); g.arc(R, R, R - ring, 0, 6.29); g.clip();
  const bg = g.createRadialGradient(R * .7, R * .6, 4, R, R, R);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, color);
  g.fillStyle = bg; g.fillRect(0, 0, SIZE, SIZE);
  if (src) {
    g.imageSmoothingQuality = 'high';
    if (pet) g.drawImage(src, 0, 0, src.width, src.height, -SIZE * .02, SIZE * .02, SIZE * 1.04, SIZE * 1.04);
    else { const k = src.height / 240; g.drawImage(src, 40 * k, -6 * k, 160 * k, 160 * k, 0, 6, SIZE, SIZE); }   // 圖集第 0 格（正面）的頭
  }
  g.restore();
  g.lineWidth = ring; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(R, R, R - ring / 2 - 1, 0, 6.29); g.stroke();
  g.lineWidth = 5; g.strokeStyle = shade(color, -.28); g.beginPath(); g.arc(R, R, R - 3, 0, 6.29); g.stroke();
  // 高光
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(R * .55, R * .38, R * .22, R * .1, -.6, 0, 6.29); g.fill();
  return c;
}
/** 新同事還沒有玩偶圖時：從造型圖自動剪下大頭（去背、裁到外框），跟玩偶一樣是透明底的頭，不必等人工製作 */
function cutHead(src) {
  const k = src.height / 240, h = document.createElement('canvas'); h.width = h.height = 240;
  const g = h.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  // 上半整塊留著，下巴以下用橢圓收邊，去掉身體
  g.beginPath(); g.rect(0, 0, 240, 84); g.ellipse(120, 74, 90, 52, 0, 0, 6.29); g.clip();
  g.drawImage(src, 0, 0, 240 * k, 240 * k, 0, 0, 240, 240);
  const d = g.getImageData(0, 0, 240, 240).data; let x0 = 240, y0 = 240, x1 = -1, y1 = -1;
  for (let y = 0; y < 240; y++) for (let x = 0; x < 240; x++) if (d[(y * 240 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1, t = y1 - y0 + 1; if (w < 60 || t < 60) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = t; c.getContext('2d').drawImage(h, x0, y0, w, t, 0, 0, w, t);
  return bakePlush(c);
}
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * (1 + f))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** 玩偶圖：等比縮進正方形，寬度約等於碰撞圓的直徑 ×1.12（看起來飽滿、頭跟頭會微微疊在一起） */
function bakePlush(img, filter = '') {
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'), s = Math.min(SIZE / img.width, SIZE / img.height);
  g.imageSmoothingQuality = 'high'; if (filter) g.filter = filter;
  g.drawImage(img, (SIZE - img.width * s) / 2, (SIZE - img.height * s) / 2, img.width * s, img.height * s);
  c.plush = true; return c;
}
async function loadPlush(id) {
  try { plush[id] = await image(PLUSH(id)); faces[id] = bakePlush(plush[id]); urls[id] = PLUSH(id); return true; } catch (e) { return false; }
}
async function loadFallback(id, cloud, color = '#dfe6e2') {
  const c = byId[id];
  const sources = c?.img ? [c.img] : [];
  if (!c?.img) { if (cloud[id]) sources.push(`${CHAR_API}/${encodeURIComponent(id)}/atlas-hd.png?v=${cloud[id]}`); sources.push(`../pixel-plaza/sprites-hd/${encodeURIComponent(id)}.webp`, `../pixel-plaza/sprites-hd/${encodeURIComponent(GHOST)}.webp`); }
  let own = false;   // 有沒有拿到本人的造型（最後一個來源是透明人）
  for (const src of sources) { try { raw[id] = await image(src); own = src !== sources[sources.length - 1]; break; } catch (e) {} }
  if (own && !c?.img && id !== GHOST) { try { faces[id] = cutHead(raw[id]); } catch (e) {} if (faces[id]) return; }
  faces[id] = bake(raw[id], c?.color || color, Boolean(c?.img));
}

/** 遊戲盤面用：玩偶外圍加一圈該格的顏色描邊（Machi：有些頭太像，用不同顏色外框區分） */
const RING = ['#ff4f8b', '#ffb020', '#2f9bff', '#2fcf6a', '#a35cff', '#ff7a2f'];
function outlined(src, color) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'), m = document.createElement('canvas'); m.width = m.height = SIZE;
  const mg = m.getContext('2d'), pad = 9, s = (SIZE - pad * 2) / SIZE;
  // 描邊：把玩偶剪影往 16 個方向各推一點，填成純色
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; mg.drawImage(src, pad + Math.cos(a) * 7, pad + Math.sin(a) * 7, SIZE * s, SIZE * s); }
  mg.globalCompositeOperation = 'source-in'; mg.fillStyle = color; mg.fillRect(0, 0, SIZE, SIZE);
  g.drawImage(m, 0, 0);
  g.drawImage(src, pad, pad, SIZE * s, SIZE * s);
  c.plush = true; c.ring = color; return c;
}
// 先直接載玩偶圖（同站、小檔、平行）；只有缺玩偶圖的新同事才去問角色雲端（那邊冷啟動可能要好幾秒，不能擋住首頁）
export const ready = Promise.all([...CHARS.map(c => c.id), GHOST].map(async id => (await loadPlush(id)) ? null : id))
  .then(async miss => { miss = miss.filter(Boolean); if (!miss.length) return; const cloud = await cloudList(); await Promise.all(miss.map(id => loadFallback(id, cloud))); });
/** 首頁先出來，再去問最新的人物清單：別人新做好角色、這台裝置還不認得的，補進名單並載入大頭。有新人才回傳名字 */
export const newcomers = ready.then(async () => {
  const cloud = await cloudList(), fresh = Object.keys(cloud).filter(n => n !== '設計測試組' && n !== GHOST && n.length <= 12 && !byId[n]);
  await Promise.all(fresh.map(async id => { if (!(await loadPlush(id))) await loadFallback(id, cloud, '#bfe3ff'); }));
  addPeople(fresh);   // 大頭準備好才加進名單，轉蛋和盤面不會拿到沒有圖的人
  return fresh;
}).catch(() => []);
/** 這局要用的圖：透明人可能有好幾種（透明人、透明人2…），都用同一張圖但外框顏色不同 */
export function facesFor(types) {
  const out = {}, ghostColors = ['#d7e3dc', '#e3dccf', '#d7dbe8', '#e8d7df'];
  types.forEach((t, i) => {
    const f = faces[t] || (plush[GHOST] ? bakePlush(plush[GHOST], `hue-rotate(${i * 70}deg) saturate(1.6)`) : bake(raw[GHOST], ghostColors[i % 4], false));
    out[t] = f.plush ? outlined(f, RING[i % RING.length]) : f;
  });
  return out;
}
/** 招式舞台用的大圖（玩偶原圖，比盤面用的清楚） */
export const heroImage = id => plush[id] || faces[id];
export const face = id => faces[id];
/** DOM 用的圖片網址（有玩偶圖就直接用檔案網址，不必每張轉 dataURL） */
export const faceUrl = id => urls[id] || (faces[id] ? (urls[id] = faces[id].toDataURL()) : '');
/** 「同事本人」的大頭照（排名、個人數據、對戰名單）：用之前比較像本人的那組 who/（2027-01-01 Machi：人物保持原本頭像，只有遊戲角色用新的毛氈頭）。沒有的新同事用遊戲角色圖 */
const WHO = new Set(['Amber', 'Anna', 'Leona', 'Machi', 'Noise', '余采馨', '傅思凱', '古晟如', '吳冠賢', '周鈴真', '廖秦葦', '朱祖翎', '李明庭', '王穗紜', '王藍庭', '蔡宜君', '謝榕', '透明人', '邱品豪', '鄭筱舢', '陳雅筠', '黎子瑄']);
export const personUrl = id => { const k = byId[id] ? id : GHOST; return WHO.has(k) ? `./who/${encodeURIComponent(k)}.webp?v=1` : faceUrl(k); };
