// node newyear/grab-test.mjs：四個電腦對打 60 場看分數，再驗證房主／客人的同步
import assert from 'node:assert';
import { createGrab, createMirror, pack, promote, rankOf, TIME, W, walk } from './grab-logic.js';
const rnd = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const bots = n => Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: true }));
for (const n of [2, 3, 4]) {
  const all = [], win = [], ev = {}; let big = 0;
  for (let s = 1; s <= 60; s++) {
    const g = createGrab({ seats: bots(n), rng: rnd(s) });
    while (!g.over) { g.update(1 / 60); for (const e of g.ev.splice(0)) ev[e.k] = (ev[e.k] || 0) + 1; assert(g.players.every(p => p.x >= 0 && p.x <= W && p.stack.length <= 20)); if (JSON.stringify(pack(g)).length > big) big = JSON.stringify(pack(g)).length; }
    const o = rankOf(g.players); all.push(...g.players.map(p => p.score)); win.push(g.players[o[0]].score); assert(g.players[o[0]].score >= g.players[o[n - 1]].score);
  }
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log(n + ' 人', '平均', avg(all), '第一名平均', avg(win), '最高', Math.max(...all), '最低', Math.min(...all), '每場：撞到', (ev.bump / 60).toFixed(1), '對撞', ((ev.clash || 0) / 60).toFixed(1), '財神帽', ((ev.god || 0) / 60).toFixed(1), '封包最大', big);
  assert(big < 3500, '一包不能超過中繼上限 4096');
}
// 同步：客人自己走、每 1/15 秒收一包（延遲 120ms），撞到與分數要和房主一致
{
  const g = createGrab({ seats: [{ name: 'H', bot: true }, { name: 'C', remote: true }, { name: 'B', bot: true }], rng: rnd(7) }), m = createMirror([{ name: 'H' }, { name: 'C' }, { name: 'B' }], 1), down = [], up = []; let drift = 0, n = 0;
  for (let i = 0; !g.over; i++) {
    const now = i / 60, me = m.players[1]; if (i % 20 === 0) { const o = m.items.find(o => o.y > 60 && o.y < 330 && o.k !== 'paper'); me.tx = me.stack.length > 6 ? W / 2 : o ? o.x : me.x; }
    if (i % 90 === 0 && m.dash(1, m.aim(1))) up.push([now + .06, 'd', me.dashDir]);
    if (i % 4 === 0) { up.push([now + .06, 'u', me.x, me.v]); down.push([now + .06, JSON.stringify(pack(g))]); }
    while (up[0]?.[0] <= now) { const a = up.shift(), p = g.players[1]; if (a[1] === 'd') g.dash(1, a[2]); else if (p.stun <= 0) { p.rx = a[2]; p.v = a[3]; } }
    while (down[0]?.[0] <= now) m.apply(JSON.parse(down.shift()[1]));
    g.update(1 / 60); m.update(1 / 60); g.ev.length = 0; if (i > 120) { drift += Math.abs(g.players[1].x - me.x) + Math.abs(g.players[0].x - m.players[0].x); n += 2; }
  }
  while (down.length) m.apply(JSON.parse(down.shift()[1]));
  console.log('同步平均誤差', (drift / n).toFixed(1), 'px，客人分數', g.players[1].score, m.players[1].score); assert(drift / n < 26); assert(Math.abs(g.players[1].score - m.players[1].score) <= 160 && g.players[1].score > 0);
}
// 中途斷線：客人接手後能打到結束，分數不倒退
{
  const g = createGrab({ seats: bots(4), rng: rnd(3) }), m = createMirror(bots(4).map(b => ({ name: b.name })), 2); for (let i = 0; i < 2400; i++) g.update(1 / 60); m.apply(JSON.parse(JSON.stringify(pack(g))));
  const own = promote(m, 2, rnd(5)), before = own.players.map(p => p.score); assert(Math.abs(own.t - 50) < .1 && !own.players[2].bot && own.players[0].bot); while (!own.over) own.update(1 / 60); own.players.forEach((p, i) => assert(p.score >= before[i])); assert(own.players[0].score > before[0]);
}
console.log('ok');
