// 平衡量測：每把武器、每個招式放進同一批隨機搭配裡打，比較平均表現。
//   node fps/balance.mjs          量測並檢查有沒有特別強或特別弱的（超出範圍會失敗）
//   node fps/balance.mjs --n=192  多跑一點，數字比較穩
import assert from 'node:assert/strict';
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as D from './data.js';
import { play, seeded } from './arena.mjs';

export const LIMIT = { weapon: .08, skill: .1, ult: .1 };   // 和同類平均最多差多少
const CHAPTERS = [5, 9, 14];
const GAPS = [6, 9];   // 比建議等級低幾級（刻意打得吃力，差異才看得出來）

/** 表現分：打贏 100 分起、越快越高；打輸看清掉多少怪（最多 70 分） */
const score = r => r.won ? 100 + Math.max(0, 330 - r.secs) * .5 : Math.min(1, r.kills / 190) * 70;
const run = job => { const r = play({ ...job, skills: true, skLv: 6 }); return [score(r), r.won ? 1 : 0]; };

if (!isMainThread) {
  parentPort.postMessage(workerData.map(([key, job]) => [key, run(job)]));
} else {
  const N = +(process.argv.find(a => a.startsWith('--n=')) || '--n=96').slice(4);
  const weapons = Object.keys(D.WEAPONS), packs = Object.keys(D.PACKS);
  const normal = packs.flatMap(p => [`${p}.e`, `${p}.s`]), ults = packs.map(p => `${p}.q`);
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const jobs = [];
  for (let i = 0; i < N; i++) {
    const r = seeded(1000 + i * 7919);
    for (let k = 0; k < 5; k++) r();
    const ch = CHAPTERS[i % CHAPTERS.length], base = { ch, lv: Math.max(3, D.recommendedLv(ch) - GAPS[(i / CHAPTERS.length | 0) % GAPS.length]), hpLv: ch - 1, seed: 100 + i * 37 };
    const weapon = pick(r, weapons), e = pick(r, normal), s = pick(r, normal.filter(x => x !== e)), q = pick(r, ults);
    for (const w of weapons) jobs.push([`weapon ${w}`, { ...base, weapon: w, sl: { e, s, q } }]);
    for (const x of normal) jobs.push([`skill ${x}`, { ...base, weapon, sl: { e: x, s: s === x ? e : s, q } }]);
    for (const x of ults) jobs.push([`ult ${x}`, { ...base, weapon, sl: { e, s, q: x } }]);
  }
  const cores = Math.max(1, os.cpus().length - 1);
  const parts = Array.from({ length: cores }, (_, c) => jobs.filter((_, i) => i % cores === c));
  const results = (await Promise.all(parts.map(part => new Promise((ok, bad) => { const w = new Worker(new URL(import.meta.url), { workerData: part }); w.once('message', ok); w.once('error', bad); })))).flat();
  const total = new Map();
  for (const [key, [v, won]] of results) { const t = total.get(key) || [0, 0, 0]; t[0] += v; t[1]++; t[2] += won; total.set(key, t); }
  const bad = [];
  for (const [kind, label] of [['weapon', '武器'], ['skill', '招式'], ['ult', '大招']]) {
    const rows = [...total].filter(([k]) => k.startsWith(kind + ' ')).map(([k, [sum, n, won]]) => [k.slice(kind.length + 1), sum / n, won / n]);
    const mean = rows.reduce((a, b) => a + b[1], 0) / rows.length;
    console.log(`\n${label}（平均 ${mean.toFixed(1)} 分，容許 ±${LIMIT[kind] * 100}%）`);
    for (const [id, v, rate] of rows.sort((a, b) => b[1] - a[1])) {
      const off = v / mean - 1, name = kind === 'weapon' ? D.WEAPONS[id].name : D.skillOf(id).def.n, over = Math.abs(off) > LIMIT[kind];
      console.log(`  ${over ? '✗' : ' '} ${name.padEnd(7, '　')} ${id.padEnd(8)} ${v.toFixed(1).padStart(6)}  ${off >= 0 ? '+' : ''}${(off * 100).toFixed(1)}%  過關 ${Math.round(rate * 100)}%`);
      if (over) bad.push(`${name} ${(off * 100).toFixed(1)}%`);
    }
  }
  console.log(`\n共 ${results.length} 場模擬`);
  assert.equal(bad.length, 0, '超出平衡範圍：' + bad.join('、'));
  console.log('通過：武器、招式、大招都在平衡範圍內');
}
