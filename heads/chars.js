// 大頭圖：和元宇宙同一份「最新角色」（角色工坊發佈過的用雲端圖集，沒有的用 pixel-plaza/sprites-hd），
// 寵物用小幫手頭像。每位烘成一張 192px 的圓形大頭（淺色底＋白邊＋角色色外框），遊戲每幀只貼圖。
import { CHARS, GHOST, byId } from './logic.js';

const CHAR_API = 'https://emc-ai-stage-classifier.machi-chen.workers.dev/api/public/characters';
const CACHE = 'plazaCloudChars';   // 和元宇宙、翻身記共用的人物清單快取
const SIZE = 192;
const faces = {}, raw = {};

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
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * (1 + f))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

async function load(id, cloud) {
  const c = byId[id];
  const sources = c?.img ? [c.img] : [];
  if (!c?.img) { if (cloud[id]) sources.push(`${CHAR_API}/${encodeURIComponent(id)}/atlas-hd.png?v=${cloud[id]}`); sources.push(`../pixel-plaza/sprites-hd/${encodeURIComponent(id)}.webp`, `../pixel-plaza/sprites-hd/${encodeURIComponent(GHOST)}.webp`); }
  for (const src of sources) { try { raw[id] = await image(src); break; } catch (e) {} }
  faces[id] = bake(raw[id], c?.color || '#dfe6e2', Boolean(c?.img));
}

export const ready = cloudList().then(cloud => Promise.all([...CHARS.map(c => c.id), GHOST].map(id => load(id, cloud))));
/** 這局要用的圖：透明人可能有好幾種（透明人、透明人2…），都用同一張圖但外框顏色不同 */
export function facesFor(types) {
  const out = {}, ghostColors = ['#d7e3dc', '#e3dccf', '#d7dbe8', '#e8d7df'];
  types.forEach((t, i) => { out[t] = faces[t] || bake(raw[GHOST], ghostColors[i % 4], false); });
  return out;
}
export const face = id => faces[id];
/** DOM 用的圖片網址 */
const urls = {};
export const faceUrl = id => urls[id] || (faces[id] ? (urls[id] = faces[id].toDataURL()) : '');
