// node newyear/sheep-test.mjs：不同手準程度各跑 200 場，看層數、時間、失敗原因
import assert from 'node:assert';
import { createSheep, HEARTS } from './sheep-logic.js';
const seed = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const gauss = r => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.283 * r());
// 模擬玩家：預測塔頂在落地時的位置，按下時間有 err 秒的誤差
function play(s, err) {
  const r = seed(s), g = createSheep({ rng: r }); let due = null;
  for (let i = 0; i < 60 * 600 && !g.over; i++) {
    if (g.cur && due === null && g.hold > .28) {
      const sw0 = Math.sin((g.t + .36) * (1.75 + Math.min(.5, g.stack.length * .008))) * g.amp();
      const d = g.cloudX() + g.wind * .36 - g.topX() - sw0; if (due === null && Math.abs(d) < 13) due = Math.max(0, .03 + gauss(r) * err);
    }
    if (due !== null && (due -= 1 / 60) <= 0) { g.drop(); due = null; }
    g.update(1 / 60); if (g.fall === null && !g.cur) due = null; g.ev.length = 0;
    assert(g.stack.every(o => Number.isFinite(o.x)) && g.hearts <= HEARTS && g.risk >= 0);
  }
  return { n: g.stat.best, t: g.t, over: g.over, ...g.stat };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const [name, err] of [['很準', .025], ['熟手', .045], ['一般', .07], ['新手', .11], ['亂按', .25]]) {
  const r = Array.from({ length: 200 }, (_, i) => play(i + 1, err)), avg = k => (r.reduce((a, b) => a + b[k], 0) / r.length).toFixed(1);
  console.log(name, '層數中位', med(r.map(x => x.n)), '最高', Math.max(...r.map(x => x.n)), '秒', avg('t'), '完美', avg('perfect'), '沒接到', avg('miss'), '倒塌', avg('topple'), '沒結束', r.filter(x => !x.over).length);
}
const g = createSheep({ rng: seed(5) }); for (let i = 0; i < 60 * 300 && !g.over; i++) g.update(1 / 60); assert(g.over, '不按也要會結束');
console.log('ok');
