// 走春牧羊的地面：一塊 512 見方，把草、公園、沙、水、石板一層層疊起來。全部用數字算，不碰畫布，
// 所以可以放在背景執行緒做（走路不會頓），也避開 iPhone 偶爾把材質貼成全黑的問題。
// 頁面用 new Worker 載入這個檔；收到 { tex } 記住材質，收到 { i, j, px } 回傳算好的像素。
import { land, LAWN, load, noise, roads, roadGap, ROAD } from './herd-map.js?v=44';
export const CH = 512, TILE = { grass: 380, moss: 300, path: 158, water: 420, sand: 400 };
const MASK = 256, S = MASK + 1, G = 8, N = CH / G + 3, step = CH / MASK, KEYS = ['river', 'wood', 'road', 'main', 'dark', 'light'];
const A = Object.fromEntries(KEYS.map(k => [k, new Float32Array(S * S)])), F = Object.fromEntries(KEYS.map(k => [k, new Float32Array(N * N)])), W1 = new Float32Array(S * S), W2 = new Float32Array(S * S), m = new Float32Array(S * S);
/** 餘數：西邊和北邊的座標是負的，也要落在 0～w */
const wrap = (v, w) => ((v % w) + w) % w;
const hex = v => [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
/** tex：{ 材質: { n 邊長, d RGBA } }，已縮到要用的大小。回傳 px×px 的 RGBA */
export function bake(i, j, px, tex) {
  const x0 = i * CH, y0 = j * CH, l = roads(x0 - 140, y0 - 140, x0 + CH + 140, y0 + CH + 140), big = l.filter(e => e.c > 100), out = new Uint8ClampedArray(px * px * 4);
  for (let b = 0, o = 0; b < N; b++) for (let a = 0; a < N; a++, o++) { const x = x0 + (a - 1) * G, y = y0 + (b - 1) * G, t = land(x, y); F.river[o] = t.river; F.wood[o] = t.wood; F.road[o] = Math.min(400, roadGap(x, y, l)); F.main[o] = Math.min(400, roadGap(x, y, big)); F.dark[o] = noise(x, y, 420, 310); F.light[o] = noise(x, y, 380, 311); }
  // 粗格子算地形，細格子補邊緣的毛邊；邊界取樣點和隔壁那塊相同，接起來沒有縫
  for (let v = 0, p = 0; v < S; v++) for (let u = 0; u < S; u++, p++) {
    const gx = u * step / G + 1, gy = v * step / G + 1, a = gx | 0, b = gy | 0, fx = gx - a, fy = gy - b, o = b * N + a, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
    for (const k of KEYS) { const f = F[k]; A[k][p] = f[o] * w0 + f[o + 1] * w1 + f[o + N] * w2 + f[o + N + 1] * w3; } const x = x0 + u * step, y = y0 + v * step; W1[p] = noise(x, y, 34, 300) - .5; W2[p] = noise(x, y, 11, 301) - .5;
  }
  // 每個輸出像素落在細格子的哪裡
  const at = new Int32Array(px), fr = new Float32Array(px), from = new Int32Array(MASK + 1); for (let x = px - 1; x >= 0; x--) { const q = x * MASK / px; at[x] = q | 0; fr[x] = q - at[x]; from[at[x]] = x; } from[MASK] = px;
  /** 疊一層：f(p) 給 0～1 的濃度；材質或純色 */
  const lay = (name, f, tint) => {
    let any = false; for (let p = 0; p < S * S; p++) { const a = f(p); m[p] = a > 1 ? 1 : a > 0 ? a : 0; if (a > 0) any = true; } if (!any) return;
    const c = tint && hex(tint), t = !tint && tex[name], w = TILE[name], cols = t && new Int32Array(px); if (t) for (let x = 0; x < px; x++) cols[x] = Math.min(t.n - 1, wrap(x0 + x * CH / px, w) / w * t.n | 0) * 4;
    for (let y = 0; y < px; y++) {
      const v = at[y], fy = fr[y], r0 = v * S, r1 = r0 + S, base = y * px * 4, row = t ? Math.min(t.n - 1, wrap(y0 + y * CH / px, w) / w * t.n | 0) * t.n * 4 : 0;
      for (let u = 0; u < MASK; u++) {
        const a = m[r0 + u], b = m[r0 + u + 1], d = m[r1 + u], e = m[r1 + u + 1]; if (!(a || b || d || e)) continue; const L = a + (d - a) * fy, R = b + (e - b) * fy, full = a === 1 && b === 1 && d === 1 && e === 1;
        for (let x = from[u], z = from[u + 1]; x < z; x++) {
          const o = base + x * 4; let r, g, h; if (t) { const q = row + cols[x]; r = t.d[q]; g = t.d[q + 1]; h = t.d[q + 2]; } else { r = c[0]; g = c[1]; h = c[2]; }
          if (full) { out[o] = r; out[o + 1] = g; out[o + 2] = h; } else { const k = L + (R - L) * fr[x]; out[o] += (r - out[o]) * k; out[o + 1] += (g - out[o + 1]) * k; out[o + 2] += (h - out[o + 2]) * k; }
        }
      }
    }
  };
  const rag = p => W1[p] * 16 + W2[p] * 9, wet = p => A.river[p] + rag(p) * .5, gap = p => A.road[p] + rag(p) * .55;
  lay('grass', () => 1); for (let o = 3; o < out.length; o += 4) out[o] = 255;
  lay('moss', p => (A.wood[p] - LAWN + W1[p] * .05 + W2[p] * .03) * 22 + .5);
  lay('sand', p => (A.river[p] + 30 + rag(p)) / 5);   // 河岸
  // 大片明暗，讓重複的材質看不出格子
  lay('', p => (A.dark[p] - .5) * .42, '#2d6a1c'); lay('', p => (A.light[p] - .52) * .42, '#fff6b0');
  lay('', p => Math.min(1, (wet(p) + 9) / 7) * .42, '#7c5a26');
  lay('water', p => wet(p) / 3);
  lay('', p => { const w = wet(p); return w > 0 && w < 16 ? (1 - Math.abs(w - 6) / 10) * .85 : 0; }, '#f4fffd'); lay('', p => Math.min(.5, (A.river[p] - 22) / 260), '#126a9c');
  // 路：外圍一圈深色土邊、石板、內側陰影；過河的地方加橋影
  lay('', p => wet(p) > -6 ? Math.min(1, (ROAD + 24 - A.road[p]) / 12) * .5 : 0, '#0b4668');
  lay('', p => Math.min(1, (ROAD + 9 - gap(p)) / 8) * .5, '#6b5423'); lay('path', p => (ROAD - gap(p)) / 3); lay('', p => { const g = gap(p); return g < ROAD && g > ROAD - 9 ? (g - ROAD + 9) / 9 * .32 : 0; }, '#7d5a24');
  lay('', p => (ROAD - 10 - A.main[p]) / 6 * .34 > .34 ? .34 : (ROAD - 10 - A.main[p]) / 6 * .34, '#aeb9c9');   // 大馬路偏灰藍，一眼分得出來
  return out;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { let tex = null; self.onmessage = e => { const q = e.data; if (q.tex) { tex = q.tex; return; } const x = q.i * CH, y = q.j * CH, go = () => { const d = bake(q.i, q.j, q.px, tex); self.postMessage({ k: q.k, d: d.buffer }, [d.buffer]); }, l = load(x - 700, y - 700, x + CH + 700, y + CH + 700); if (l) l.then(go, () => self.postMessage({ k: q.k })); else go(); }; }
