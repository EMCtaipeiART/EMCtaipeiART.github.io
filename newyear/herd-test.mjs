// 走春牧羊的地圖規則：每個人看到的島要一模一樣，而且從起點走得到各地
import * as M from './herd-map.js';
let bad = 0; const ok = (t, n) => { if (!t) { bad++; console.error('✗ ' + n); } };
const sum = () => { let h = 0; for (let i = 0; i < 4000; i++) { const x = M.hash(i, 1) % M.SIZE, y = M.hash(i, 2) % M.SIZE, l = M.land(x, y); h = Math.imul(h ^ Math.round(l.river * 10), 16777619) ^ Math.round(l.sea); } return h >>> 0; };
ok(sum() === sum(), '同一個座標每次算出來相同'); ok(sum() === 280874381, '整座島的樣子沒有被改到（指紋 ' + sum() + '）；若是故意改版，請更新這個數字');
ok(M.zoneOf(M.START.x, M.START.y) !== 'sea' && M.open(M.START.x, M.START.y + 60), '起點可以站');
const zones = {}; for (let i = 0; i < 6000; i++) { const z = M.zoneOf(M.hash(i, 3) % M.SIZE, M.hash(i, 4) % M.SIZE); zones[z] = (zones[z] || 0) + 1; } for (const z in M.ZONES) ok(zones[z] > 200, `${M.ZONES[z]} 夠大（${zones[z]}）`);
// 沿著路，從起點能走到多少路口
const key = n => n.i + ',' + n.j, link = {}; let all = 0; for (const e of M.roads(0, 0, M.SIZE, M.SIZE)) { const a = e.p[0], b = e.p.at(-1); (link[a + ''] ||= []).push(b + ''); (link[b + ''] ||= []).push(a + ''); if (e.p.some(q => M.land(q[0], q[1]).sea > -30)) ok(false, '路跑進海裡'); }
const seen = new Set([[M.START.x, M.START.y] + '']), todo = [...seen]; while (todo.length) for (const n of link[todo.pop()] || []) if (!seen.has(n)) { seen.add(n); todo.push(n); } all = Object.keys(link).length; ok(seen.size / all > .97, `走得到的路口 ${seen.size}/${all}`);
const at = M.places(M.START.x - 2500, M.START.y - 2500, M.START.x + 2500, M.START.y + 2500); ok(at.length >= 3, '起點附近有景點'); const n = M.places(0, 0, M.SIZE, M.SIZE).length; ok(n > 150, '全島景點 ' + n);
console.log(bad ? `herd: ${bad} 項不對` : `herd ok（景點 ${n} 個、路口 ${seen.size} 個）`); process.exit(bad ? 1 : 0);
