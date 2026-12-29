// node newyear/pin-test.mjs ：彈珠台物理不會卡住／飛出去，各程度玩家的分數與時間
import { createPin, BH, FLIP } from './pin-logic.js';
import { goldFor } from '../worker/src/game-gold.ts';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let bad = 0; const no = m => { bad++; if (bad < 8) console.log('壞了：' + m); };
function game(seed, skill) {                                       // skill：會不會打擋板、反應誤差
  const r = rng(seed), g = createPin(r); let t = 0, wait = 0; const off = [0, 0];
  while (!g.over && t < 900) {
    if (g.state === 'ready') { if ((wait += 1 / 60) > .4) { wait = 0; g.launch(.35 + r() * .65); } }
    for (let i = 0; i < 2; i++) { const f = FLIP[i]; if (off[i] > 0) { off[i] -= 1 / 60; if (off[i] <= 0) g.press(i, false); } else if (skill && g.balls.some(b => b.vy > 0 && b.y > 530 && b.y < 572 && (b.x - f.x) * f.s > 10 && (b.x - f.x) * f.s < 66) && r() < skill) { g.press(i, true); off[i] = .16; } }
    g.update(1 / 60); t += 1 / 60; for (const b of g.balls) if (!(b.x > -5 && b.x < 366 && b.y > -8 && b.y < BH + 60)) { no(`飛出去 ${seed} ${b.x} ${b.y}`); return { score: g.score, t, g }; } g.ev.length = 0;
  }
  if (!g.over) no(`沒結束 seed ${seed} 分數 ${g.score}`); return { score: g.score, t, g };
}
for (const [name, skill] of [['都不打', 0], ['新手', .04], ['一般', .1], ['高手', .25]]) {
  const N = 24, a = Array.from({ length: N }, (_, i) => game(i * 7 + 1, skill)), s = a.map(x => x.score).sort((x, y) => x - y), av = f => (a.reduce((q, x) => q + f(x), 0) / N);
  console.log(`${name}：分數 ${s[2]}／${s[12]}／${s[21]}，時間 ${av(x => x.t).toFixed(0)} 秒，恭喜發財 ${av(x => x.g.stat.sets).toFixed(2)}，進洞 ${av(x => x.g.stat.holes).toFixed(1)}，風車 ${av(x => x.g.stat.wheels).toFixed(0)}，遊戲幣 ${goldFor('pin', { score: s[12] })}，每秒最高 ${Math.max(...a.map(x => x.score / x.t)).toFixed(0)}`);
}
// 不同力道落在哪
const land = {}; for (let p = 0; p <= 10; p++) for (let i = 0; i < 12; i++) { const g = createPin(rng(i + 50)); g.launch(p / 10 + i * .002); let k = '滑回來'; for (let t = 0; t < 500; t++) { g.update(1 / 60); const e = g.ev.find(e => e.k === 'letter' || e.k === 'hole' || e.k === 'weak'); if (e) { k = e.k === 'letter' ? '恭喜發財'[e.i] : e.k === 'hole' ? '洞' : '滑回來'; break; } if (g.balls[0]?.in && g.balls[0].y > 160) { k = '側邊'; break; } } (land[p] ||= {})[k] = (land[p][k] || 0) + 1; }
console.log('力道', JSON.stringify(land)); console.log(bad ? '有問題' : 'ok'); process.exit(bad ? 1 : 0);
