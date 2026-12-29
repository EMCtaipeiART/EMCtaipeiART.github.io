// 撈元寶的規則（不碰畫面，fair-test.mjs 直接測這份）。按住把紙網放進水裡，放開撈起來；紙泡越久越爛、一次撈越重越傷紙。
// 水面座標 x 0～350、y 0～hgt（畫面自己換算）。
export const TIME = 60, NETS = 3, R = 43, PW = 350;
/* v 分數、kg 撈起來傷多少紙、r 大小、sp 游速、shy 多怕網子 */
export const THINGS = {
  coin: { v: 30, kg: 1, r: 15, sp: 10, shy: 0 }, ingot: { v: 80, kg: 4, r: 20, sp: 9, shy: 0 }, big: { v: 300, kg: 14, r: 30, sp: 7, shy: 0 },
  red: { v: 100, kg: 4, r: 20, sp: 46, shy: 1 }, black: { v: 140, kg: 4, r: 20, sp: 40, shy: .8 }, koi: { v: 320, kg: 11, r: 27, sp: 62, shy: 1.2 }, goldkoi: { v: 600, kg: 12, r: 27, sp: 88, shy: 1.5 },
  turtle: { v: 60, kg: 6, r: 20, sp: 18, shy: .2 }, crab: { v: 0, kg: 16, r: 21, sp: 30, shy: 0 }, lotus: { v: 50, kg: 0, r: 22, sp: 6, shy: 0 },
};
const FISH = ['red', 'black', 'koi', 'goldkoi'];
const DEAL = [['ingot', 24], ['coin', 22], ['red', 20], ['black', 11], ['koi', 8], ['crab', 7], ['big', 4], ['turtle', 4], ['lotus', 4], ['goldkoi', 3]];

export function createScoop(rand = Math.random, hgt = 480) {
  const g = { t: TIME, score: 0, nets: NETS, paper: 100, x: PW / 2, y: hgt * .6, down: false, swap: 0, speed: 0, list: [], over: false, ev: [], hgt, dip: 0, combo: 0, stat: { got: 0, most: 0, torn: 0, koi: 0 } }; let id = 0, more = 0;
  const emit = (k, o) => g.ev.push({ k, ...o });
  const draw = () => { let n = rand() * DEAL.reduce((a, b) => a + b[1], 0); for (const [k, w] of DEAL) if ((n -= w) <= 0) return k; return 'ingot'; };
  function add(k, inside) {
    const side = Math.floor(rand() * 4), q = THINGS[k], o = { id: id++, k, x: side === 0 ? -30 : side === 1 ? PW + 30 : 30 + rand() * (PW - 60), y: side === 2 ? -30 : side === 3 ? hgt + 30 : 30 + rand() * (hgt - 60), a: rand() * 6.283, turn: 0, sp: q.sp, fear: 0, ph: rand() * 9, born: 0 };
    if (inside) { o.x = 30 + rand() * (PW - 60); o.y = 30 + rand() * (hgt - 60); } else o.a = Math.atan2(hgt / 2 - o.y, PW / 2 - o.x) + (rand() - .5) * .8; g.list.push(o); return o;
  }
  for (const k of ['ingot', 'ingot', 'ingot', 'coin', 'coin', 'coin', 'red', 'red', 'red', 'black', 'black', 'koi', 'big', 'lotus']) add(k, true);
  g.over_ = () => g.list.filter(o => Math.hypot(o.x - g.x, o.y - g.y) < R - 5);
  g.move = (x, y) => { x = Math.max(8, Math.min(PW - 8, x)); y = Math.max(8, Math.min(hgt - 8, y)); g.path = (g.path || 0) + Math.hypot(x - g.x, y - g.y); g.x = x; g.y = y; };
  g.dipIn = () => { if (g.over || g.swap > 0 || g.down) return false; g.down = true; g.dip = 0; emit('dip', { x: g.x, y: g.y }); return true; };
  const tear = lost => { g.paper = 0; g.down = false; g.nets--; g.stat.torn++; g.combo = 0; g.swap = .9; emit('tear', { x: g.x, y: g.y, lost: lost.length }); for (const o of lost) { o.fear = 1.2; o.a = rand() * 6.283; } if (g.nets <= 0) { g.over = true; emit('over', {}); } };
  g.lift = () => {
    if (!g.down) return; g.down = false; const inside = g.over_(); if (!inside.length) { g.paper -= 1; emit('empty', { x: g.x, y: g.y }); if (g.paper <= 0) tear([]); return; }
    const kg = inside.reduce((s, o) => s + THINGS[o.k].kg, 0); if (kg >= g.paper) { emit('heavy', {}); return tear(inside); }
    g.paper -= kg; const goods = inside.filter(o => o.k !== 'crab'), crab = goods.length < inside.length, n = goods.filter(o => o.k !== 'lotus').length, times = 1 + Math.max(0, n - 1) * .3;
    if (goods.some(o => o.k === 'lotus')) g.paper = Math.min(100, g.paper + 45); if (goods.some(o => o.k === 'turtle')) g.t = Math.min(TIME, g.t + 4);
    const v = Math.round(goods.reduce((s, o) => s + THINGS[o.k].v, 0) * times / 10) * 10; g.score += v; g.stat.got += n; g.stat.most = Math.max(g.stat.most, n); g.stat.koi += goods.filter(o => o.k === 'koi' || o.k === 'goldkoi').length;
    g.list = g.list.filter(o => !inside.includes(o)); emit('catch', { x: g.x, y: g.y, v, n, times, list: inside.map(o => ({ k: o.k, x: o.x, y: o.y, a: o.a })), crab, lotus: goods.some(o => o.k === 'lotus'), turtle: goods.some(o => o.k === 'turtle') });
  };
  g.update = dt => {
    if (g.over) return; g.t -= dt; const sp = (g.path || 0) / Math.max(dt, .001); g.path = 0; g.speed += (Math.min(900, sp) - g.speed) * Math.min(1, dt * 12);
    if (g.swap > 0 && (g.swap -= dt) <= 0) { g.swap = 0; g.paper = 100; emit('fresh', {}); }
    if (g.down) { g.dip += dt; g.paper -= dt * (7 + g.speed * .022 + Math.max(0, (TIME - g.t) / TIME) * 5); if (g.paper <= 0) tear(g.over_()); }
    for (const o of g.list) {
      const q = THINGS[o.k], fish = FISH.includes(o.k); o.ph += dt; o.born += dt; o.fear = Math.max(0, o.fear - dt);
      if (q.shy && g.down) { const dx = o.x - g.x, dy = o.y - g.y, d = Math.hypot(dx, dy), scare = 34 + g.speed * .16 * q.shy; if (d > R * .55 && d < R + scare && g.speed > 60) { const to = Math.atan2(dy, dx); o.a += Math.atan2(Math.sin(to - o.a), Math.cos(to - o.a)) * Math.min(1, dt * 6); o.fear = Math.max(o.fear, .35); } }
      if ((o.turn -= dt) <= 0) { o.turn = .5 + rand() * 1.6; o.w = (rand() - .5) * (fish ? 2 : 1.2); } o.a += (o.w || 0) * dt;
      const m = 26; let ax = 0, ay = 0; if (o.x < m) ax = 1; if (o.x > PW - m) ax = -1; if (o.y < m) ay = 1; if (o.y > hgt - m) ay = -1; if (ax || ay) { const to = Math.atan2(ay || Math.sin(o.a) * .4, ax || Math.cos(o.a) * .4); o.a += Math.atan2(Math.sin(to - o.a), Math.cos(to - o.a)) * Math.min(1, dt * 4); }
      const v = q.sp * (1 + (o.fear > 0 ? 1.1 : 0)) * (fish ? .75 + .35 * Math.sin(o.ph * 2.2) : 1); o.x += Math.cos(o.a) * v * dt; o.y += Math.sin(o.a) * v * dt; if (o.born > 1.5) { o.x = Math.max(-4, Math.min(PW + 4, o.x)); o.y = Math.max(-4, Math.min(hgt + 4, o.y)); }
    }
    if ((more -= dt) <= 0 && g.list.length < 17) { more = .38; const k = draw(); if (!(k === 'crab' && g.list.filter(o => o.k === 'crab').length >= 2) && !(['lotus', 'big', 'goldkoi', 'turtle'].includes(k) && g.list.some(o => o.k === k))) add(k); }
    if (g.t <= 0) { g.t = 0; g.over = true; emit('over', {}); }
  };
  return g;
}
export const scoopWord = s => s >= 9000 ? '整缸都被你撈光了' : s >= 5000 ? '紙網在你手上像鐵網' : s >= 2200 ? '年年有餘，元寶到手' : '下水別太久，紙會爛';
