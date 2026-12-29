// node newyear/fair-test.mjs ：戳戳樂、套圈圈、撈元寶的規則，用電腦玩家試各種程度
import { createPoke, COLS, ROWS } from './poke-logic.js';
import { createRing, FLY, ROW, GOODS, MAX } from './ring-logic.js';
import { createScoop, THINGS, PW } from './scoop-logic.js';
import { goldFor } from '../worker/src/game-gold.ts';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.log('壞了：' + m); } };
const mid = a => a.sort((x, y) => x - y)[a.length >> 1], line = (n, k, a) => { const s = a.map(x => x.score), m = mid(s.slice()); console.log(`${n}：分數 ${Math.min(...s)}／${m}／${Math.max(...s)}，時間 ${mid(a.map(x => x.time)).toFixed(0)} 秒，遊戲幣 ${goldFor(k, { score: m })}，${a[0].more || ''}`); };

/* 戳戳樂：路徑只走空格、最多兩個彎；每板都清得完 */
{ const g = createPoke(rng(3)); g.cells = Array(COLS * ROWS).fill(null); const put = (x, y, k) => { g.cells[y * COLS + x] = { k, paper: 0 }; return y * COLS + x; };
  const a = put(0, 0, 'top'), b = put(3, 0, 'top'), w = put(1, 0, 'fan'); ok(g.path(a, b)?.length === 4, '同一排中間有東西要能繞外圈'); ok(g.path(a, w)?.length === 2, '相鄰直接連');
  const c = put(3, 4, 'top'); for (const [x, y] of [[2, 4], [4, 4], [3, 3], [3, 5]]) put(x, y, 'fan'); ok(!g.path(a, c), '四面被圍住不能連'); g.left = 9; g.cells[w] = null; g.cells[3 * COLS + 3] = null; const s = g.score; g.tap(a); g.tap(c); g.tap(b); ok(g.score > s && !g.cells[a] && !g.cells[b] && !g.cells[c], '三格要消掉'); }
function poke(seed, think) { const g = createPoke(rng(seed)), r = rng(seed + 9); let wait = 1; while (!g.over && g.time < 700) { g.update(.1); g.ev.length = 0; if ((wait -= .1) > 0) continue; const f = g.find(true); if (f) { for (const i of [f[1], f[0], f[2]]) g.tap(i); wait = think * (.6 + r() * .8); } else { const p = g.cells.map((c, i) => c?.paper ? i : -1).filter(i => i >= 0); if (p.length) g.tap(p[Math.floor(r() * p.length)]); else { ok(false, '沒紙又沒得消'); break; } wait = .35; } ok(g.cells.filter(Boolean).length === g.left, '剩餘格數對不上'); } ok(g.over, '戳戳樂要會結束'); return { score: g.score, time: g.time, more: `清 ${g.stat.boards} 板、${g.stat.sets} 組、重排 ${g.stat.mix}` }; }
for (const [n, t] of [['新手', 5], ['一般', 3.4], ['高手', 2.2], ['神人', 1.4]]) line('戳戳樂 ' + n, 'poke', Array.from({ length: 15 }, (_, i) => poke(i + 1, t)));
{ const g = createPoke(rng(5)); let n = 0; while (g.stat.boards < 7 && n++ < 4000) { g.t = 75; const f = g.find(); if (!f) { ok(false, '沒有可消的組'); break; } for (const i of f) if (g.cells[i].paper) g.tap(i); g.sel = []; g.links = []; for (const i of [f[1], f[0], f[2]]) g.tap(i); } ok(g.stat.boards === 7, '七板都要清得完 ' + g.stat.boards); }

/* 套圈圈 */
function ring(seed, err, greedy) { const g = createRing(rng(seed)), r = rng(seed + 9); let wait = 1, rest = 0; while (!g.over && g.t < 400) { g.update(1 / 60); g.ev.length = 0; if ((wait -= 1 / 60) > 0 || !g.can()) continue; let best = null; g.rows.forEach((R, i) => { for (const o of R.list) { if (o.back) continue; const x = g.xOf(i, o) + R.dir * g.speed(i) * FLY; if (x < 40 || x > 350) continue; const v = o.k === 'bomb' ? -1 : o.k === 'pine' ? 500 : GOODS[o.k].v * (greedy ? 1 : r()); if (!best || v > best.v) best = { v, x, i }; } }); if (best) { g.toss(best.x + (r() + r() + r() - 1.5) * err * 2, best.i, greedy ? 2.4 : err > 30 ? r() * .6 : r() * 2); wait = 1.1 + r(); } } ok(g.over && g.given <= MAX, '套圈圈要會結束'); ok(g.rows.every((R, i) => R.list.every(o => Number.isFinite(g.xOf(i, o)))), '位置'); return { score: g.score, time: g.t, more: `中 ${g.stat.hits}、丟 ${g.thrown}、正中 ${g.stat.perfect}` }; }
for (const [n, e, k] of [['新手', 34, 0], ['一般', 20, 0], ['高手', 12, 1], ['神人', 5, 1]]) line('套圈圈 ' + n, 'ring', Array.from({ length: 25 }, (_, i) => ring(i + 1, e, k)));

/* 撈元寶 */
function scoop(seed, lag, want) { const g = createScoop(rng(seed), 470), r = rng(seed + 9); let wait = .5, aim = null, time = 0, hold = 0; while (!g.over && time < 100) {
    g.update(1 / 60); time += 1 / 60; g.ev.length = 0; if ((wait -= 1 / 60) > 0 || g.swap > 0) continue;
    if (!g.down) { let best = null; for (const o of g.list) { const q = THINGS[o.k]; if (o.k === 'crab' || o.x < 20 || o.x > PW - 20 || o.y < 20 || o.y > 450) continue; const near = g.list.filter(p => Math.hypot(p.x - o.x, p.y - o.y) < 40), kg = near.reduce((s, p) => s + THINGS[p.k].kg, 0), v = near.reduce((s, p) => s + THINGS[p.k].v, 0) * (near.length > 1 ? 1.3 : 1); if (near.some(p => p.k === 'crab') || kg > g.paper - 12 && g.paper > 25) continue; if (!best || v * (1 + r() * want) > best.v) best = { v, o }; } if (!best) { wait = .2; continue; } g.move(best.o.x + (r() - .5) * 30, best.o.y + (r() - .5) * 30); g.path = 0; g.dipIn(); hold = lag * (.7 + r() * .6); wait = hold; }
    else { g.lift(); wait = .45 + r() * .5; } } ok(g.over, '撈元寶要會結束'); return { score: g.score, time, more: `撈 ${g.stat.got}、最多一次 ${g.stat.most}、破 ${g.stat.torn}` }; }
for (const [n, l, w] of [['新手', 1.3, 2], ['一般', .8, 1], ['高手', .45, .3], ['神人', .28, 0]]) line('撈元寶 ' + n, 'scoop', Array.from({ length: 25 }, (_, i) => scoop(i + 1, l, w)));
console.log(bad ? '有問題 ' + bad : 'ok'); process.exit(bad ? 1 : 0);
