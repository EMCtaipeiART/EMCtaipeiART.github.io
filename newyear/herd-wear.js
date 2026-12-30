// 走春牧羊的裝扮：羊的配件疊在哪裡。32 種羊身形一樣，每種配件三個角度（f 正面、s 側面、b 背面）各一張圖、共用同一組位置。
/** [中心在羊寬的幾成, 上緣離腳底多高, 多寬]，都以羊的寬度當 1 */
const FIT = { scarf: { f: [.5, .55, .62], s: [.64, .62, .6], b: [.5, .65, .74] }, collar: { f: [.5, .53, .64], s: [.64, .6, .58], b: [.5, .65, .76] }, hat: { f: [.5, 1.16, .46], s: [.66, 1.16, .42], b: [.5, 1.16, .46] } };
export const TOP = .24;   // 帽子可能比羊高，上面多留的空間
export const worn = o => [o?.n, o?.h].filter(k => FIT[k]);
/** 需要哪些圖 */
export const parts = (v, o) => worn(o).map(k => `wr-${k}-${v}`);
/** 把配件疊到羊身上，畫成一張 w 像素寬的圖；get(圖名) 給圖。回傳的圖上面多了 TOP 倍寬的空白 */
export function dress(im, v, o, w, get) {
  const h = w * im.height / im.width, e = document.createElement('canvas'), up = Math.round(w * TOP); e.width = Math.round(w); e.height = Math.round(h) + up; const c = e.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, up, w, h);
  for (const k of worn(o)) { const [x, y, s] = FIT[k][v], a = get(`wr-${k}-${v}`), z = s * w; c.drawImage(a, x * w - z / 2, h + up - y * w, z, z * a.height / a.width); } return e;
}
const load = {}, img = f => load[f] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete load[f]; no(); }; i.src = `art/herd/${f}.webp?v=12`; });
const done = {};
/** 給面板用的圖片網址：戴好配件的羊 */
export const portrait = (b, v, o) => { const k = b + v + worn(o); return done[k] ||= Promise.all([b + v, ...parts(v, o)].map(img)).then(([im, ...l]) => { const n = Object.fromEntries(parts(v, o).map((f, i) => [f, l[i]])); return dress(im, v, o, im.width, f => n[f]).toDataURL(); }).catch(() => { delete done[k]; return ''; }); };
