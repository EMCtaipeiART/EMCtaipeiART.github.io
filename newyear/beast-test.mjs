// node newyear/beast-test.mjs：不同反應的玩家各跑 80 場，看傷害、被打次數、舞獅次數
import assert from 'node:assert';
import { createBeast, W } from './beast-logic.js';
const seed = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
function play(s, { lag, dodge, ult = true, still = false }) {
  const g = createBeast({ rng: seed(s) }), r = seed(s + 999); let next = 0, target = null;
  for (let i = 0; i < 60 * 70 && !g.over; i++) {
    if (!still && i / 60 >= next) {
      next = i / 60 + lag * (.7 + r() * .6); const y = g.headY();
      const good = g.items.filter(o => o.y < y + 20).map(o => { const t = Math.max(0, (y - o.y) / o.vy), d = Math.abs(o.x - g.x); return { o, v: ({ big: 3, rocket: 2, bless: g.shield ? 0 : 3 }[o.k] || 1) / (.35 + t) - (d / 600 > t ? 9 : 0) }; }).sort((a, b) => b.v - a.v)[0];
      let x = good ? good.o.x : g.x;
      if (r() < dodge) { const bad = g.bads.filter(o => o.y < y + 40 && (y - o.y) / o.vy < .7); const hot = c => bad.some(o => Math.abs(o.x + o.vx * Math.max(0, (y - o.y) / o.vy) - c) < 42); if (hot(x)) { const c = Array.from({ length: 14 }, (_, j) => 25 + j * 26).filter(c => !hot(c)).sort((a, b) => Math.abs(a - g.x) - Math.abs(b - g.x)); if (c.length) x = c[0]; } }
      target = x + (r() - .5) * 26; g.move(target);
    }
    if (ult && g.power >= 100 && r() < .02) g.ult();
    g.update(1 / 60); g.ev.length = 0; assert(Number.isFinite(g.x + g.dmg + g.b.x) && g.dmg >= 0 && g.power <= 100);
  }
  assert(g.over); return { dmg: g.dmg, ...g.stat };
}
const res = {};
for (const [name, o] of Object.entries({ 高手: { lag: .08, dodge: 1 }, 一般: { lag: .22, dodge: .75 }, 一般不放大招: { lag: .22, dodge: .75, ult: false }, 新手: { lag: .45, dodge: .4 }, 站著不動: { still: true } })) {
  const r = Array.from({ length: 80 }, (_, i) => play(i + 1, o)), avg = k => Math.round(r.reduce((a, b) => a + b[k], 0) / r.length * 10) / 10; res[name] = avg('dmg');
  console.log(name, '傷害', avg('dmg'), '最高', Math.max(...r.map(x => x.dmg)), '接', avg('catch'), '連', avg('combo'), '丟進嘴', avg('crit'), '噎住', avg('stop'), '舞獅', avg('lion'), '被打', avg('hurt'));
}
assert(res.高手 > res.一般 && res.一般 > res.新手 && res.新手 > res.站著不動 && res.一般 > res.一般不放大招 * 1.1); console.log('ok');
