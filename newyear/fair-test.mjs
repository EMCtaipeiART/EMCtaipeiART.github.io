// node newyear/fair-test.mjs ：戳戳樂、套圈圈、撈元寶的規則，用電腦玩家試各種程度
import { createPoke, levelOf, bonusOf } from './poke-logic.js';
import { createRing, FLY, ROW, GOODS, MAX } from './ring-logic.js';
import { createScoop, THINGS, PW } from './scoop-logic.js';
import { goldFor } from '../worker/src/game-gold.ts';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.log('壞了：' + m); } };
const mid = a => a.sort((x, y) => x - y)[a.length >> 1], line = (n, k, a) => { const s = a.map(x => x.score), m = mid(s.slice()); console.log(`${n}：分數 ${Math.min(...s)}／${m}／${Math.max(...s)}，時間 ${mid(a.map(x => x.time)).toFixed(0)} 秒，遊戲幣 ${goldFor(k, { score: m })}，${a[0].more || ''}`); };

/* 戳戳樂：兩兩消除、路徑只走空格最多兩個彎、每關清得完；每五關一次加分關，剩的秒數接下來五關每關都加 */
{ const g = createPoke(rng(3)); g.wait = 0; g.cols = 7; g.rows = 9; g.rule.fall = null; g.cells = Array(63).fill(null); const put = (x, y, k, paper = 0) => { g.cells[y * 7 + x] = { k, paper }; return y * 7 + x; };
  const a = put(0, 0, 'top'), b = put(3, 0, 'top'), w = put(1, 0, 'fan'); ok(g.path(a, b)?.length === 4, '同一排中間有東西要能繞外圈'); ok(g.path(a, w)?.length === 2, '相鄰直接連');
  const c = put(3, 4, 'top'); for (const [x, y] of [[2, 4], [4, 4], [3, 3], [3, 5]]) put(x, y, 'fan'); ok(!g.path(a, c), '四面被圍住不能連'); g.left = 8; g.tap(a); g.tap(c); ok(g.cells[a] && g.cells[c], '連不到不能消'); g.tap(a); g.tap(b); ok(!g.cells[a] && !g.cells[b] && g.left === 6, '兩格就消掉');
  const p = put(6, 8, 'duck', 1), q = put(6, 6, 'duck'); g.tap(p); ok(g.cells[p]?.paper === 0, '蓋著紙的先戳開'); g.tap(p); g.tap(q); ok(!g.cells[p] && !g.cells[q], '戳開後能消'); }
const clearAll = g => { const lv = g.level; let n = 0; while (g.mode === 'board' && g.level === lv && n++ < 900) { g.wait = 0; g.t = g.full; const f = g.find(); if (!f) { ok(false, '沒有可消的'); return; } for (const i of f) if (g.cells[i].paper) g.tap(i); g.sel = []; for (const i of f) g.tap(i); } };
{ const g = createPoke(rng(5)); for (let i = 0; i < 5; i++) clearAll(g); ok(g.mode === 'offer' && g.level === 5 && g.stat.boards === 5, '清完第五關要問加分關'); const t = g.time; g.update(5); ok(g.time === t && g.mode === 'offer', '問的時候不扣秒'); g.choose(true); ok(g.mode === 'bonus' && g.cells.every(c => c.paper), '加分關全部蓋著'); g.wait = 0;
  const k0 = g.cells[0].k, x = g.cells.findIndex(c => c.k !== k0); g.tap(0); g.tap(x); ok(!g.cells[0].paper && !g.cells[x].paper, '翻開兩個'); ok(g.ev.filter(e => e.k === 'poke').length >= 2 && g.ev.some(e => e.k === 'poke' && e.id === g.cells[0].id), '翻開要通知畫面'); g.update(1); ok(g.cells[0].paper && g.cells[x].paper && g.left === 12, '不一樣要蓋回去');
  const map = {}; g.cells.forEach((c, i) => (map[c.k] ||= []).push(i)); for (const l of Object.values(map)) for (const i of l) g.tap(i); ok(g.mode === 'gain', '加分關清光'); const sec = g.plus; ok(sec > 0 && sec <= bonusOf(1).time, '剩幾秒就加幾秒'); for (let i = 0; i < 40; i++) g.update(.1); ok(g.level === 6 && g.mode === 'board', '接著第六關');
  for (let n = 6; n <= 10; n++) { ok(g.level === n && g.full === levelOf(n).time + sec, `第 ${n} 關要加 ${sec} 秒`); clearAll(g); } ok(g.mode === 'offer' && g.bonus === 2, '第十關後第二次加分關'); g.choose(false); ok(g.level === 11 && g.full === levelOf(11).time && g.plus === 0, '略過就沒有加秒'); for (let i = 0; i < 5; i++) clearAll(g); g.choose(true); g.wait = 0; g.update(999); ok(g.level === 16 && g.mode === 'board' && !g.over && g.full === levelOf(16).time, '加分關沒過也能繼續'); for (let i = 0; i < 12; i++) { clearAll(g); if (g.mode === 'offer') g.choose(false); } ok(g.level === 28, '後面的大板也清得完 ' + g.level); }
for (let b = 2; b < 9; b++) { const p = bonusOf(b - 1), q = bonusOf(b); ok(q.cols * q.rows > p.cols * p.rows && q.time / q.cols / q.rows < p.time / p.cols / p.rows, '加分關要越大越快'); }
/** think 找一對要幾秒；keep 加分關記得住的機率 */
function poke(seed, think, keep) {
  const g = createPoke(rng(seed)), r = rng(seed + 9); let wait = 1, mem = {}, gain = [], max = 0;
  while (!g.over && g.time < 1700) {
    g.update(.1); for (const e of g.ev.splice(0)) if (e.k === 'gain') gain.push(e.sec); else if (e.k === 'fail') gain.push(0); else if (e.k === 'bonus') mem = {}; if ((wait -= .1) > 0 || g.wait > 0) continue; max = g.level;
    if (g.mode === 'offer') { g.choose(true); continue; }
    if (g.mode === 'bonus') { const shut = g.cells.map((c, i) => c?.paper ? i : -1).filter(i => i >= 0), known = i => mem[i]; let i; if (g.sel.length === 1) i = shut.find(j => known(j) === g.cells[g.sel[0]].k); else for (const j of shut) if (known(j) && shut.some(q => q !== j && known(q) === known(j))) { i = j; break; } if (i === undefined) { const fresh = shut.filter(j => !known(j)), l = fresh.length ? fresh : shut; i = l[Math.floor(r() * l.length)]; } const k = g.cells[i].k; g.tap(i); if (r() < keep) mem[i] = k; wait = think * .3 + .25 + (g.back ? .35 : 0); continue; }
    const f = g.find(true); if (f) { for (const i of f) g.tap(i); wait = think * (.6 + r() * .8); } else { const p = g.cells.map((c, i) => c?.paper ? i : -1).filter(i => i >= 0); if (p.length) g.tap(p[Math.floor(r() * p.length)]); else { ok(false, '沒紙又沒得消'); break; } wait = .35; } ok(g.cells.filter(Boolean).length === g.left, '剩餘格數對不上');
  } return { score: g.score, time: g.time, lv: max, more: '', gain };
}
for (const [n, t, k] of [['新手', 3.2, .5], ['一般', 2.2, .7], ['高手', 1.5, .85], ['神人', 1, .97]]) { const a = Array.from({ length: 15 }, (_, i) => poke(i + 1, t, k)), lv = a.map(x => x.lv).sort((x, y) => x - y); a[0].more = `關卡 ${lv[0]}／${lv[7]}／${lv[14]}，加分關秒數 ${a[0].gain}｜${a[1].gain}`; line('戳戳樂 ' + n, 'poke', a); }
{ const s = []; for (let n = 1; n <= 15; n++) { const l = levelOf(n); s.push(`${n}:${l.cols}x${l.rows} ${l.time}秒`); } console.log(s.join(' ')); }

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
