// node newyear/dish-test.mjs：三個電腦配一位玩家（高手／一般／新手／亂按／不動）各跑 80 場，再驗證房主與客人同步
import assert from 'node:assert';
import { createDish, createMirror, facing, gap, KINDS, look, pack, promote, rankOf } from './dish-logic.js';
const rnd = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const seats = [{ name: '我' }, { name: 'B1', bot: true }, { name: 'B2', bot: true }, { name: 'B3', bot: true }];
const human = (rate, err, off) => () => { let seen = 0, ready = 0; return (g, r, now) => { const p = g.players[0], s = facing(g, 0, off); if (s < 0 || p.cd > 0 || p.stun > 0 || now < ready) return; const o = g.slots[s]; if (seen === o.id && o.k !== 'crab') return; seen = o.id; ready = now + .22; const good = ['crab', 'gold'].includes(o.k) || g.orders.some(q => q.k === o.k && q.wait <= 0); if (good ? r() < rate : r() < err) g.grab(0); }; };
const WHO = { 高手: human(.95, .01, .09), 一般: human(.75, .05, .2), 新手: human(.5, .12, .26), 亂按: () => g => g.grab(0), 不動: () => () => {} }, res = {};
let big = 0;
for (const [n, play] of Object.entries(WHO)) {
  const sc = [], first = [], others = [], ev = {};
  for (let s = 1; s <= 80; s++) { const g = createDish({ seats, rng: rnd(s) }), r = rnd(s + 999), act = play(); for (let i = 0; !g.over; i++) { act(g, r, i / 60); g.update(1 / 60); for (const e of g.ev.splice(0)) if (e.p === 0 || e.p === undefined) ev[e.k] = (ev[e.k] || 0) + 1; if (i % 60 === 0) big = Math.max(big, JSON.stringify(pack(g)).length); } sc.push(g.players[0].score); others.push(...g.players.slice(1).map(p => p.score)); first.push(rankOf(g.players)[0] === 0 ? 1 : 0); }
  res[n] = avg(sc); console.log(n, '平均', res[n], '最高', Math.max(...sc), '贏', Math.round(avg(first.map(v => v * 100))) + '%', '電腦平均', avg(others), '上菜', (ev.serve / 80 || 0).toFixed(1), '被唸', (ev.scold / 80 || 0).toFixed(1), '蟹', (ev.crab / 80 || 0).toFixed(1), '元寶', (ev.gold / 80 || 0).toFixed(1), '等不到', (ev.late / 80 || 0).toFixed(1));
}
assert(res.高手 > res.一般 && res.一般 > res.新手 && res.新手 > res.亂按); assert(res.不動 === 0); assert(big < 2500);
{ // 同步：來回各 60ms，客人用自己畫面判斷下筷
  const g = createDish({ seats: [{ name: 'H', bot: true }, { name: 'C', remote: true }, ...seats.slice(2)], rng: rnd(4) }), m = createMirror(seats, 1), down = [], up = []; let err = 0, n = 0, ok = 0, all = 0;
  for (let i = 0; !g.over; i++) { const now = i / 60, s = facing(m, 1, .15), o = m.slots[s]; if (o && m.orders.some(q => q.k === o.k && q.wait <= 0)) { const see = look(m, 1); if (m.grab(1, see)) { all++; up.push([now + .06, see]); } }
    if (i % 4 === 0) down.push([now + .06, JSON.stringify(pack(g))]); while (up[0]?.[0] <= now) g.grab(1, up.shift()[1]); while (down[0]?.[0] <= now) m.apply(JSON.parse(down.shift()[1])); g.update(1 / 60); m.update(1 / 60); for (const e of g.ev.splice(0)) if (e.k === 'serve' && e.p === 1) ok++; if (i > 60) { err += Math.abs(gap(g, 0, 1) - gap(m, 0, 1)) % 6; n++; } }
  while (down.length) m.apply(JSON.parse(down.shift()[1])); console.log('同步角度誤差', (err / n).toFixed(3), '客人下筷', all, '成功上菜', ok, '分數', g.players[1].score, m.players[1].score); assert(err / n < .15 && ok / all > .7 && Math.abs(g.players[1].score - m.players[1].score) < 160);
}
{ const g = createDish({ seats, rng: rnd(2) }), m = createMirror(seats, 0); for (let i = 0; i < 1800; i++) g.update(1 / 60); m.apply(JSON.parse(JSON.stringify(pack(g)))); const q = promote(m, 0, rnd(8)), b = q.players.map(p => p.score); while (!q.over) q.update(1 / 60); assert(q.players.every((p, i) => p.score >= b[i]) && q.players[1].score > b[1]); }
assert(KINDS.length === 10); console.log('封包最大', big, 'ok');
