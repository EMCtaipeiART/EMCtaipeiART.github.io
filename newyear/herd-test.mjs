// 走春牧羊的台北地圖：資料沒有被改到、從辦公室走得到各地、景點和房子不壓在路上
import * as M from './herd-map.js'; import DATA from './herd-taipei.js';
let bad = 0; const ok = (t, n) => { if (!t) { bad++; console.error('✗ ' + n); } };
const sum = [...JSON.stringify(DATA)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0; ok(sum === 3640667441, '地圖資料沒有被改到（指紋 ' + sum + '）；若是故意改版，請更新這個數字');
const stand = (x, y) => M.open(x, y) && !M.built(x, y), S = M.START, all = M.places(0, 0, M.SIZE, M.SIZE);
ok(stand(S.x, S.y + 60) && M.roadGap(S.x, S.y + 60, M.roads(S.x, S.y + 60, S.x, S.y + 60)) < M.ROAD, '起點站在巷子上'); ok(M.where(S.x, S.y + 60) === '凱曜辦公室', '起點就是辦公室'); ok(all.length > 200 && all[0].k === 'l-office', '景點 ' + all.length); ok(M.places(S.x - 4500, S.y - 4500, S.x + 4500, S.y + 4500).length >= 6, '起點附近有景點');
ok(all.every((p, i) => M.place(i, 0) === p && !M.place(i, 1) && M.PLACES[p.k]), '景點編號');
// 每 90 走一步，從辦公室擴散出去，看走得到多少地方
const G = 90, N = Math.ceil(M.SIZE / G), key = (i, j) => j * N + i, seen = new Uint8Array(N * N), todo = [[Math.round(S.x / G), Math.round((S.y + 60) / G)]]; let far = 0, land = 0; seen[key(...todo[0])] = 1; while (todo.length) { const [i, j] = todo.pop(); far++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (!seen[key(x, y)] && stand(x * G, y * G)) { seen[key(x, y)] = 1; todo.push([x, y]); } } }
for (let j = 0; j < N; j += 3) for (let i = 0; i < N; i += 3) if (stand(i * G, j * G)) land++; ok(far / (land * 9) > .97, `走得到 ${(far / land / 9 * 100).toFixed(1)}%`);
const lost = all.filter(p => { for (let b = 0; b < 4; b++) for (let a = -2; a < 3; a++) if (seen[key(Math.round(p.x / G) + a, Math.round((p.y + 50) / G) + b - 1)]) return false; return true; }); ok(!lost.length, '走不到的景點 ' + lost.map(p => p.n));
const homes = M.houses(0, 0, M.SIZE, M.SIZE), on = homes.filter(h => M.roadGap(h.x, h.y - 20, M.roads(h.x, h.y - 20, h.x, h.y - 20)) < M.ROAD); ok(homes.length > 6000 && !on.length, `房子 ${homes.length}、壓在路上 ${on.length}`);
console.log(bad ? `herd: ${bad} 項不對` : `herd ok（景點 ${all.length} 個、房子 ${homes.length} 棟、走得到 ${(far / land / 9 * 100).toFixed(1)}%）`); process.exit(bad ? 1 : 0);
