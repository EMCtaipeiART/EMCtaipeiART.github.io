// node newyear/test.mjs：用三種打法跑很多場，看分數分布與規則有沒有壞
import assert from 'node:assert';
import { create, bonusOf, W } from './logic.js';
const seed = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const BAD = ['paper', 'bill'];
function play(s, { save, careful, react = .12 }) {
  const rng = seed(s), g = create({ rng, h: 800 }); let think = 0, topples = 0;
  for (let i = 0; i < 60 * 90 && !g.over; i++) {
    think -= 1 / 60;
    if (g.ask && g.ask.left < 4.5) g.answer(rng() < .7);
    if (think <= 0) {
      think = react; const top = g.stack.length ? g.at(g.stack.length - 1).y : g.headY();
      const c = g.items.filter(o => !BAD.includes(o.k) && o.y < g.headY() + 20).sort((a, b) => (b.y - a.y) + (Math.abs(a.x - g.x) - Math.abs(b.x - g.x)) * .8)[0];
      let x = c ? c.x : W / 2;
      if (careful) { const b = g.items.find(o => BAD.includes(o.k) && o.y > top - 150 && o.y < g.headY() + 40 && Math.abs(o.x - x) < 60); if (b) x += b.x > x ? -70 : 70; }
      g.move(x); if (g.stack.length >= save || g.t < 2) g.deposit();
    }
    g.update(1 / 60); topples += g.ev.filter(e => e.k === 'topple').length; g.ev.length = 0;
    assert(Number.isFinite(g.score) && g.score >= 0 && g.x >= 20 && g.x <= W - 20 && g.stack.length <= 24);
  }
  assert(g.over); return { score: g.score, ...g.stat, topples };
}
assert.equal(bonusOf(4), 1); assert.equal(bonusOf(15), 2);
for (const [n, o] of Object.entries({ '小心存5個': { save: 5, careful: true }, '存10個': { save: 10, careful: true }, '貪心存16個': { save: 16, careful: true }, '亂接存10個': { save: 10 }, '手慢存10個': { save: 10, careful: true, react: .4 } })) {
  const r = Array.from({ length: 60 }, (_, i) => play(i + 1, o)), avg = k => (r.reduce((a, b) => a + b[k], 0) / r.length).toFixed(1);
  console.log(n.padEnd(8), '分數', avg('score'), '存', avg('saved'), '掉', avg('lost'), '塌', avg('topples'), '壞', avg('bad'), '狂熱', avg('fever'), '最高疊', avg('best'));
}
// 沒存的不算分；晃動不會讓座標壞掉
const g = create({ rng: seed(3) }); for (let i = 0; i < 4000 && !g.over; i++) { g.move(i % 40 < 20 ? 0 : W); g.update(1 / 60); if (g.ask) g.answer(false); } assert(g.over);
console.log('ok');
