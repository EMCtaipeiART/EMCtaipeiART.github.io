// 套圈圈的規則（不碰畫面，fair-test.mjs 直接測這份）。四層架子，越後面越值錢、越小、跑得越快；一局 15 個圈，連中會送圈。
// 丟之前可以先畫圈蓄旋轉（spin：圈數，順時針為正，最多 3）：飛行會往旋轉的方向彎，轉越多彎越大、分數加成也越高。
// x 用畫面寬 390 的座標，row 0 是最前面那層。
export const RINGS = 15, MAX = 32, FLY = .62, W = 390, SPIN = 3, CURVE = 128;
/** 旋轉讓落點偏多少 px */
export const curve = s => Math.max(-1, Math.min(1, s / SPIN)) * CURVE;
/** 旋轉的分數倍率：1～1.6 */
export const twist = s => 1 + Math.round(Math.min(1, Math.abs(s) / SPIN) * 6) / 10;
/* 每層：畫面高度比例（腳底）、東西大小、速度 */
export const ROW = [{ y: .632, s: 78, v: 34 }, { y: .524, s: 66, v: 46 }, { y: .428, s: 57, v: 58 }, { y: .358, s: 49, v: 72 }];
export const GOODS = {
  soda: { v: 60, w: .30 }, tumbler: { v: 80, w: .40 }, wine: { v: 130, w: .28 }, drum: { v: 120, w: .46 }, vase: { v: 220, w: .36 }, sheep: { v: 240, w: .42 }, cat: { v: 400, w: .36 }, ingot: { v: 600, w: .40 }, pine: { v: 100, w: .36 }, bomb: { v: -200, w: .42 },
};
const POOL = [['soda', 'tumbler', 'soda', 'drum'], ['wine', 'drum', 'tumbler'], ['vase', 'sheep', 'wine'], ['cat', 'ingot', 'cat']];

export function createRing(rand = Math.random) {
  const g = { rings: RINGS, score: 0, combo: 0, best: 0, over: false, ev: [], rows: [], fly: [], t: 0, wait: 0, thrown: 0, stat: { hits: 0, perfect: 0, top: 0, bomb: 0, spin: 0 }, given: RINGS };
  const emit = (k, o) => g.ev.push({ k, ...o }), pick = r => { const q = rand(); return q < .09 ? 'bomb' : q < .15 ? 'pine' : POOL[r][Math.floor(rand() * POOL[r].length)]; };
  let id = 0; const gap = r => 118 - r * 12;
  g.rows = ROW.map((_, r) => { const n = 5, G = gap(r) + 6; return { dir: r % 2 ? -1 : 1, span: n * G, list: Array.from({ length: n }, (_, i) => ({ id: id++, k: pick(r), x: i * G, back: 0, hop: 0 })) }; });
  g.speed = r => ROW[r].v * (1 + Math.min(.9, g.thrown * .028));
  /** 某樣東西現在在畫面哪個 x（-60～W+60 循環） */
  g.xOf = (r, o) => { const R = g.rows[r], v = ((o.x % R.span) + R.span) % R.span; return v - (R.span - W) / 2; };
  g.can = () => !g.over && g.rings > 0 && g.wait <= 0;
  /** x 是落點（已含旋轉的偏移） */
  g.toss = (x, r, spin = 0) => { if (!g.can()) return false; g.rings--; g.thrown++; g.wait = .42; g.fly.push({ x: Math.max(16, Math.min(W - 16, x)), r, t: 0, spin }); emit('toss', { x, r, spin }); return true; };
  function land(f) {
    const near = g.rows[f.r].list.filter(o => !o.back).map(o => ({ o, d: g.xOf(f.r, o) - f.x })).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0], s = ROW[f.r].s, reach = near ? s * (.2 + GOODS[near.o.k].w * .42) : 0;
    if (!near || Math.abs(near.d) > reach) { const close = near && Math.abs(near.d) < reach * 1.7; g.combo = 0; emit('miss', { ...f, close }); return; }
    const o = near.o, q = GOODS[o.k], perfect = Math.abs(near.d) < reach * .36, X = g.xOf(f.r, o); o.back = 1.3; g.stat.hits++;
    if (o.k === 'bomb') { g.combo = 0; g.stat.bomb++; g.score = Math.max(0, g.score + q.v); emit('bomb', { x: X, r: f.r }); return; }
    g.combo++; g.best = Math.max(g.best, g.combo); if (perfect) g.stat.perfect++; if (f.r === 3) g.stat.top++; const tw = twist(f.spin); if (tw >= 1.2) g.stat.spin++;
    const v = Math.round(q.v * (1 + f.r * .1) * (perfect ? 1.5 : 1) * tw * (1 + Math.min(10, g.combo - 1) * .1) / 10) * 10; g.score += v; emit('hit', { x: X, r: f.r, kind: o.k, v, perfect, twist: tw, combo: g.combo });
    const gift = (o.k === 'pine' ? 2 : 0) + (g.combo % 4 === 0 ? 1 : 0), n = Math.min(gift, MAX - g.given); if (n > 0) { g.rings += n; g.given += n; emit('gift', { n, pine: o.k === 'pine' }); }
  }
  g.update = dt => {
    if (g.over) return; g.t += dt; g.wait -= dt;
    g.rows.forEach((R, r) => { for (const o of R.list) { const was = g.xOf(r, o); o.x += R.dir * g.speed(r) * dt; if (o.back > 0 && (o.back -= dt) <= 0) { o.back = 0; o.k = pick(r); o.hop = .3; } if (o.hop > 0) o.hop -= dt; const now = g.xOf(r, o); if (Math.abs(now - was) > 200) o.k = pick(r); } });
    g.fly = g.fly.filter(f => { if ((f.t += dt / FLY) < 1) return true; land(f); return false; });
    if (!g.rings && !g.fly.length) { g.over = true; emit('over', {}); }
  };
  return g;
}
export const ringWord = s => s >= 26000 ? '老闆臉都綠了，攤子差點被搬空' : s >= 13000 ? '百發百中，夜市傳說' : s >= 5000 ? '手感不錯，再來一輪' : '圈圈要丟在它要去的地方';
