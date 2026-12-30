// 走春牧羊的台北地圖：資料沒有被改到、從辦公室走得到各地、景點不壓在路上
import * as M from './herd-map.js'; import DATA from './herd-taipei.js';
let bad = 0; const ok = (t, n) => { if (!t) { bad++; console.error('✗ ' + n); } };
const sum = [...JSON.stringify(DATA)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0; ok(sum === 3177743792, '地圖資料沒有被改到（指紋 ' + sum + '）；若是故意改版，請更新這個數字');
const stand = (x, y) => M.open(x, y), S = M.START, all = M.places(0, 0, M.SIZE, M.SIZE);
ok(stand(S.x, S.y + 60) && M.roadGap(S.x, S.y + 60, M.roads(S.x, S.y + 60, S.x, S.y + 60)) < M.ROAD, '起點站在巷子上'); ok(M.where(S.x, S.y + 60) === '凱曜辦公室', '起點就是辦公室'); ok(all.length > 200 && all[0].k === 'l-office', '景點 ' + all.length); ok(M.places(S.x - 4500, S.y - 4500, S.x + 4500, S.y + 4500).length >= 6, '起點附近有景點');
ok(all.every((p, i) => M.place(i, 0) === p && !M.place(i, 1) && M.PLACES[p.k]), '景點編號');
// 人物只走在路上：每 24 走一步，從辦公室沿著路擴散出去
const G = 24, N = Math.ceil(M.SIZE / G), key = (i, j) => j * N + i, seen = new Uint8Array(N * N), todo = [[Math.round(S.x / G), Math.round((S.y + 60) / G)]]; let far = 0, land = 0; seen[key(...todo[0])] = 1; while (todo.length) { const [i, j] = todo.pop(); far++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (!seen[key(x, y)] && M.street(x * G, y * G)) { seen[key(x, y)] = 1; todo.push([x, y]); } } }
for (let j = 0; j < N; j += 3) for (let i = 0; i < N; i += 3) if (M.street(i * G, j * G)) land++; ok(far / (land * 9) > .99, `走得到 ${(far / land / 9 * 100).toFixed(1)}%`);
{ const o = M.toRoad(S.x, S.y - 300); ok(o && M.street(o.x, o.y), '草地上的人會回到路上'); let x = S.x, y = S.y + 60, stuck = 0; for (let q = 0; q < 900; q++) { const a = Math.floor(q / 90) * 2.4, p = M.stride(x, y, Math.cos(a), Math.sin(a), 3); if (p) [x, y] = p; else stuck++; if (!M.street(x, y)) { ok(false, '走出路面 ' + [q, x, y]); break; } } ok(stuck < 500, '順著路走 ' + stuck); const w = M.route(S.x, S.y + 60, S.x + 900, S.y + 60); ok(w.every(q => M.street(...q)), '點地走路都在路上'); }
const on = all.filter(p => [-.4, 0, .4].some(u => { const x = p.x + M.PLACES[p.k][1] * u, y = p.y - 20; return M.roadGap(x, y, M.roads(x, y, x, y)) < M.ROAD - 4; })); ok(!on.length, '壓在路上的景點 ' + on.map(p => p.n));
const lost = all.filter(p => { for (let b = -10; b < 11; b++) for (let a = -10; a < 11; a++) { const i = Math.round(p.x / G) + a, j = Math.round((p.y + 50) / G) + b; if (seen[key(i, j)] && Math.hypot(i * G - p.x, j * G - p.y - 50) < 210) return false; } return true; }); ok(!lost.length, '門口沒有路的景點 ' + lost.map(p => p.n));
console.log(bad ? `herd: ${bad} 項不對` : `herd ok（景點 ${all.length} 個、走得到 ${(far / land / 9 * 100).toFixed(1)}%）`); process.exit(bad ? 1 : 0);
