// 跨年場景「頂樓跨年派對」（四樓＋五樓）：傍晚天空、城市燈火、2027 燈牌、倒數高塔、熱氣球、舊月曆、拉炮、氣泡飲塔、DJ 台、許願氣球。
// 規格見 UI-SPEC.md §7.6。整組由後端場景開關控制；測試用網址 ?scene=nye。
// 位置全部寫死或用固定種子；只有 SPOTS5／SPOTS4 登記碰撞（沿用聖誕版驗證過的位置），其餘放在走不到的露台、牆頂、櫃頂。
import * as THREE from 'three';
import {mergeGeometries} from '../character-studio/vendor/BufferGeometryUtils.js';
import {festKit} from './fest-kit.js?v=3';
import {DJ_TRACKS, DJ_STOP, DJ_FAR} from './dj.js?v=3';

const C = {gold:0xffc733, amber:0xd98a1a, white:0xfbf7ff, ink:0x24203a, plum:0x4a2f7a, pink:0xff5fa8, cyan:0x43d3ff, red:0xe8455a, mint:0x4fe0a0, wood:0x8a5a34, woodDark:0x5d3a20, silver:0xc9cfe0};
const PARTY = [C.gold, C.pink, C.cyan, C.white, C.mint, 0x9b6bff];
export const NY_AT = Date.parse('2027-01-01T00:00:00+08:00');
const REHEARSAL_AT = Date.parse('2026-12-31T18:00:00+08:00');   // 12/31 是上班日：下班前先彩排一次
const SHOW_MS = 180000, HOURLY_MS = 45000, SIGN_SHOW_MS = 25000, SIGN_REST_MS = 180000;
export const NYE_RIDE = 16;   // 座位編號：16～21 熱氣球、22～25 飛行香檳（0～15 是聖誕雪橇與麋鹿）
const GLOW_MS = 15000;
const PILLARS5 = [[742, 449, 31, 402], [753, 922, 53, 875]], BALLS4 = [[660, 690], [660, 1290]];   // 五樓柱子 [中心 x, 正面 z, 寬, 中心 z]；四樓鏡球吊點（px）
const FLOOR_SIGN = [[22.6, 29.95], [120, 9.2]];   // 地板大 2027 的中心（世界座標；五樓設計部前走道、四樓北邊走道）
const PARTY_GAP_MS = 600000, PARTY_MS = 25000;   // 派對時刻：每 10 分鐘一次、25 秒
// 飛行香檳：[停機坪 px, 飛行路線 px（低空掠過辦公室再繞出露台）]
const FLY5 = [[[346, 640], [[180, -170], [1080, -170], [1290, 420], [760, 700], [1290, 1180], [900, 1690], [250, 1690], [-150, 1180], [480, 700], [-150, 330]]], [[1142, 640], [[1020, 1690], [120, 1690], [-150, 900], [620, 510], [-150, 80], [300, -170], [900, -170], [620, 270], [1290, 640], [1290, 1400]]]];
const FLY4 = [[[250, 578], [[100, -120], [1200, -120], [1500, 500], [800, 700], [1500, 1200], [1000, 1780], [200, 1780], [-160, 1200], [420, 700], [-160, 300]]], [[930, 1298], [[1100, 1780], [100, 1780], [-160, 900], [700, 580], [-160, 100], [300, -120], [900, -120], [700, 300], [1500, 640], [1500, 1500]]]];

// 有碰撞的佈置區：[x px, z px, 大小, 種類, 碰撞往右多寬]；五樓是位移後的實際值，四樓是本機座標（位置與聖誕樹區相同）
const SPOTS5 = [[1137, 62, 1.15, 'dj'], [62, 40, 1.15, 'sign'], [1141, 1330, 1.05, 'wish'], [452, 1450, 1, 'tower']];
const SPOTS4 = [[1335, 135, 1.15, 'dj'], [35, 40, 1.15, 'sign'], [528, 640, .82, 'wish'], [1340, 640, 1.05, 'tower'], [1340, 1610, 1.2, 'sign'], [470, 1620, 1, 'wish']];
// 舊月曆散步路線（和聖誕薑餅人相同，沿走道繞圈）；改家具後要確認沒有穿過桌子和牆
const WALK5 = [[[40, 268], [346, 268], [346, 749], [40, 749]], [[346, 512], [1142, 512], [1142, 749], [346, 749]], [[346, 268], [1142, 268], [1142, 512], [346, 512]], [[452, 1060], [570, 1060], [570, 1330], [452, 1330]]];
const WALK4 = [[[-30, 305], [528, 305], [528, 578], [-30, 578]], [[-30, 810], [528, 810], [528, 1275], [-30, 1275]], [[528, 738], [1345, 738], [1345, 1298], [528, 1298]], [[820, 305], [1320, 305], [1320, 270], [820, 270]]];

const WISHES = ['2027 客戶一次過稿 🙏', '2027 準時下班，天天天亮著走', '2027 檔名只有一個「最終版」', '2027 急件通通變慢件', '2027 靈感比死線早到', '2027 冰箱零食永遠補滿', '2027 開會十五分鐘結束', '2027 改稿不超過三次', '2027 電腦不當機、檔案不損毀', '2027 大家都健康，椎間盤也健康', '2027 Logo 不用再大一點', '2027 中樂透，但還是來上班（才怪）'];
const PAGES = [['12 月', '撕！年底衝刺的加班，掰掰'], ['10 月', '撕！十月的急件，掰掰'], ['8 月', '撕！八月的第八版改稿，掰掰'], ['6 月', '撕！六月的「再大一點」，掰掰'], ['4 月', '撕！四月的「明天就要」，掰掰'], ['2 月', '撕！二月的「最終版_final2」，掰掰'], ['', '2026 辛苦了！最後一頁也撕掉了 📅']];

// 頭飾：派對帽、2027 眼鏡（推在頭上）、第一人小皇冠。座標用人物模型的尺寸（身高約 6），原點在帽緣高度
export function nyeHead(kind){
  const g = new THREE.Group(), mats = {}, mat = c => mats[c] ||= new THREE.MeshStandardMaterial({color:c, roughness:.55, metalness:0});
  const add = (geo, c, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  if (kind === 'party') {   // 金粉相間的尖帽＋彩球
    const H = 2.1, R = .95, N = 6;
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; add(new THREE.CylinderGeometry(R * (1 - b) + .02, R * (1 - a) + .02, H / N + .01, 24), i % 2 ? C.gold : 0x7a3fd0, 0, .3 + H * (a + b) / 2, -.05); }
    add(new THREE.TorusGeometry(R, .13, 8, 28), C.pink, 0, .3, -.05, Math.PI / 2);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(new THREE.SphereGeometry(.17, 8, 6), [C.pink, C.white, C.cyan][i % 3], Math.sin(a) * .16, 2.42 + (i % 2) * .16, -.05 + Math.cos(a) * .16); }
  } else if (kind === 'glasses') {   // 2 0 2 7 四個字的派對眼鏡
    const bar = (w, h, x, y, rz = 0) => add(new THREE.BoxGeometry(w, h, .2), C.gold, x, y, 1.22, 0, rz), Y = .55;
    const two = x => { bar(.62, .16, x, Y + .42); bar(.16, .42, x + .23, Y + .22); bar(.62, .16, x, Y); bar(.16, .42, x - .23, Y - .22); bar(.62, .16, x, Y - .42); };
    two(-1.18); add(new THREE.TorusGeometry(.36, .1, 8, 24), C.pink, -.4, Y, 1.22); two(.42); bar(.62, .16, 1.18, Y + .42); bar(.17, .95, 1.22, Y - .06, -.28);
    for (const d of [-1, 1]) { const m = add(new THREE.BoxGeometry(.1, .14, 1.5), C.gold, d * 1.45, Y - .1, .5); m.rotation.y = d * -.06; }
  } else {   // 小皇冠
    const band = add(new THREE.CylinderGeometry(.95, .85, .5, 28, 1, true), C.gold, 0, .55, -.05); band.material.side = THREE.DoubleSide;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.sin(a) * .92, z = -.05 + Math.cos(a) * .92; add(new THREE.ConeGeometry(.26, .75, 4), C.gold, x, 1.05, z); add(new THREE.SphereGeometry(.13, 8, 6), i % 2 ? C.red : C.cyan, x, 1.48, z); }
  }
  return g;
}

export function createNye({scene, rects, U, FX4, floor4, fridges, wallBoxes, outlineMat, HULL_LAYER, FLAT, now, people, camera, claims, claim, quote, hop, dance, multiverse, floorTiles, hemiLight, sun, embed, share, label, music, player, renderer}){
  const K = festKit({scene, outlineMat, HULL_LAYER, FLAT, U, seed:20270101, renderer}), {rnd, add, kit, scatter, piece, hitBox, loopOf, walker, pause} = K;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) <= 640 || matchMedia('(pointer: coarse)').matches;
  const picks = [], paper = K.confetti(small ? 160 : 320, PARTY), sky = K.fireworks(small ? 700 : 1600), bulbs = K.lights([C.gold, 0xfff2cf, C.gold, C.pink], 0x3a2a55);
  const pick = (obj, act, tip) => { obj.userData.pick = {kind:'fest', act, tip}; picks.push(obj); };
  // 互動全員同步：自己點的走 play（做動作＋送出去），別人點的走 remote（只做動作、頭上飄一行字說是誰）
  const acts = {}, act = (k, fn) => { (acts[k] = acts[k] || []).push(fn); return acts[k].length - 1; };
  const play = (k, i, v = 0) => { acts[k][i](v, ''); share(k, i, v); };
  const remote = (k, i, v, who) => { const fn = acts[k] && acts[k][i]; if (fn && Number.isInteger(v) && v >= 0) fn(v, who); };
  const pop = (x, y, z, n = 60, o) => { if (!still) paper.burst(x, y, z, n, o); };
  const near = (x, z, r) => people().filter(c => c.holder.visible && c.ride == null && Math.hypot(c.holder.position.x - x, c.holder.position.z - z) < r);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const FONT = '"Fredoka","Noto Sans TC","Microsoft JhengHei",sans-serif';

  // ---------- 造型 ----------
  const balloon = (k, x, y, z, r, color) => { k.ball(r, color, x, y, z, true, 1.18); k.cone(r * .2, r * .24, color, x, y - r * 1.26, z, false, 8); k.box(.012, y - r * 1.3, .012, C.silver, x, (y - r * 1.3) / 2, z, false); };
  const bunch = colors => { const k = kit(); k.box(.34, .26, .34, C.plum, 0, .13, 0); k.box(.36, .06, .36, C.gold, 0, .27, 0, false);
    [[0, 2.1, 0, .3], [-.36, 1.72, .1, .27], [.36, 1.75, .06, .27], [-.17, 1.42, .3, .25], [.2, 1.38, .3, .25], [-.05, 1.72, -.3, .26]].forEach(([x, y, z, r], i) => balloon(k, x, y, z, r, colors[i % colors.length])); return k.done(); };
  const bunches = [bunch([C.gold, C.ink, C.white]), bunch([C.pink, C.gold, C.white]), bunch([C.cyan, C.gold, 0x9b6bff])];
  const post = (() => { const k = kit(); k.cyl(.05, .07, 1, C.ink, 0, .5, 0); k.ball(.1, C.gold, 0, 1.05, 0); return k.done(); })();
  const bar = (() => { const k = kit(); k.cyl(.48, .48, .06, C.white, 0, 1.02, 0, true, 20); k.cyl(.47, .3, .5, C.plum, 0, .75, 0, true, 14); k.cyl(.06, .06, .5, C.ink, 0, .3, 0, false); k.cyl(.3, .3, .05, C.ink, 0, .03, 0);
    for (const [x, z] of [[-.2, .1], [.18, -.12], [.05, .24]]) { k.cyl(.05, .02, .2, 0xffe08a, x, 1.2, z); k.cyl(.045, .045, .02, C.gold, x, 1.06, z, false); } k.ball(.11, C.gold, .2, 1.14, .16); return k.done(); })();
  const heater = (() => { const k = kit(); k.cyl(.26, .3, .5, C.ink, 0, .25, 0); k.cyl(.05, .05, 1.5, C.silver, 0, 1.2, 0); k.cyl(.12, .14, .26, 0xff9a3c, 0, 1.98, 0, true); k.cone(.5, .24, C.silver, 0, 2.2, 0, true, 18); return k.done(); })();
  const popper = (() => { const k = kit(); k.part(t => new THREE.CylinderGeometry(.2 + t, .07 + t, .52 + 2 * t, 14), C.pink, 0, .32, 0, true, .5); k.part(t => new THREE.CylinderGeometry(.225, .215, .07, 14), C.gold, 0, .52, .11, false, .5); k.part(t => new THREE.CylinderGeometry(.18, .18, .01, 14), C.ink, 0, .557, .13, false, .5);
    [[-.13, .7, .1, C.cyan], [.12, .74, .14, C.white], [0, .8, .22, C.mint], [-.04, .7, .3, C.pink], [.15, .64, .3, C.gold], [-.17, .62, .26, 0x9b6bff]].forEach(([x, y, z, c], i) => k.box(.05, .26, .03, c, x, y, z, false, .5, 0, -x * 4 + (i % 2 ? .2 : -.2))); return k.done(); })();

  // ---------- 露台：木棧板、燈串欄杆、高腳桌、暖爐、氣球；外圍是城市燈火 ----------
  const OUT = 7.5, LANE = 1.5;   // LANE：樓層外緣往外 1.5 是熱氣球的航道，不放東西
  const deckTex = canvasTex(1024, 1024, (g, w, h) => { for (let i = 0; i < 8; i++) { const y = i * 128, tone = ['#6b4a50', '#75535a', '#634349', '#6f4d54'][i % 4], lg = g.createLinearGradient(0, y, 0, y + 128); lg.addColorStop(0, '#8b6a6c'); lg.addColorStop(.06, tone); lg.addColorStop(.93, tone); lg.addColorStop(1, '#3f2a33'); g.fillStyle = lg; g.fillRect(0, y, w, 128);
    for (let k = 0; k < 46; k++) { const yy = y + 6 + rnd() * 116, x = rnd() * w, L = 120 + rnd() * 420; g.strokeStyle = rnd() < .6 ? 'rgba(38,20,28,' + (.08 + rnd() * .16) + ')' : 'rgba(255,214,190,' + (.04 + rnd() * .08) + ')'; g.lineWidth = 1 + rnd() * 1.6; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + L * .3, yy + rnd() * 5 - 2.5, x + L * .6, yy + rnd() * 5 - 2.5, x + L, yy); g.stroke(); }
    g.fillStyle = 'rgba(28,14,24,.85)'; g.fillRect(0, y, w, 4); g.fillRect((i * 389) % 1024, y, 4, 128); for (const d of [-14, 14]) { g.beginPath(); g.arc((i * 389) % 1024 + d, y + 26, 3.4, 0, 7); g.arc((i * 389) % 1024 + d, y + 102, 3.4, 0, 7); g.fill(); } } });
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(1 / 4, 1 / 4);
  const deckMat = FLAT ? new THREE.MeshLambertMaterial({map:deckTex}) : new THREE.MeshStandardMaterial({map:deckTex, roughness:.5, envMap:K.env, envMapIntensity:.35}), sideMat = new THREE.MeshLambertMaterial({color:0x3a2c55});
  const FLOORS = [
    {f:[-3, 1201 * U + 3, -100 * U, 1560 * U + 3], in:[.35, 1201 * U - .35, -2.25, 1560 * U - .35], n:5},
    {f:[(FX4 + floor4[0]) * U, (FX4 + floor4[1]) * U, floor4[2] * U, floor4[3] * U], in:[(FX4 + floor4[0]) * U + .85, (FX4 + floor4[1]) * U - .85, floor4[2] * U + .85, floor4[3] * U - .85], n:4}
  ];
  const lists = {bunch:[[], [], []], post:[], bar:[], heater:[]}, putBunch = (x, y, z, s) => lists.bunch[Math.floor(rnd() * 3)].push([x, y, z, s, rnd() * 6.28]);
  // 大樓窗戶：深色牆面＋亮著的窗；貼圖左下角一格留給屋頂
  const cityTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#2b2350'; g.fillRect(0, 0, w, h); for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) { if (y > 29 && x < 2) continue; const lit = rnd(); g.fillStyle = lit < .42 ? ['#ffd98a', '#ffc36b', '#ffe9b8', '#9fd8ff'][Math.floor(rnd() * 4)] : '#3c3268'; g.fillRect(x * 16 + 4, y * 16 + 4, 8, 9); } });
  cityTex.wrapS = cityTex.wrapT = THREE.RepeatWrapping; cityTex.magFilter = THREE.LinearFilter;
  const cityMat = new THREE.MeshBasicMaterial({map:cityTex}), city = [];
  const tower = (x, z, w, d, top) => { const H = 16, g = new THREE.BoxGeometry(w, H, d), uv = g.attributes.uv; const ox = Math.floor(rnd() * 16) / 16, oy = Math.floor(rnd() * 32) / 32;
    for (let i = 0; i < 24; i++) { const face = i >> 2; if (face === 2 || face === 3) uv.setXY(i, .02, .02); else uv.setXY(i, ox + uv.getX(i) * Math.round((face < 2 ? d : w) * 2.2) / 16, oy + uv.getY(i) * Math.round(H * 1.8) / 32); }
    g.translate(x, top - H / 2, z); city.push(g); };
  const layerMats = Array.from({length:8}, () => new THREE.MeshBasicMaterial({color:0x5b3f86, toneMapped:false}));
  const digits = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({color:0x6a5c86, toneMapped:false}));
  const balloons = [];
  const SEG = {2:'abged', 0:'abcdef', 7:'abc'}, STROKE = {a:[0, 1.15, 1.3, .34], g:[0, 0, 1.3, .34], d:[0, -1.15, 1.3, .34], b:[.48, .58, .34, 1.4], c:[.48, -.58, .34, 1.4], e:[-.48, -.58, .34, 1.4], f:[-.48, .58, .34, 1.4]};
  // ---------- 燈泡字：一顆一顆的圓燈泡＋光暈，整批用一個 InstancedMesh 和一個 Points 畫；g＝哪一塊燈牌（0～3 露台四個數字、4 招牌字、5 招牌外框、6 以上地板字每個數字），i＝第幾顆（跑馬燈用） ----------
  const LED = [], led = (x, y, z, rad, g, i, c = 0) => LED.push({x, y, z, rad, g, i, c});
  const GLYPH = {2:['111', '001', '111', '100', '111'], 0:['111', '101', '101', '101', '111'], 7:['111', '001', '001', '001', '001']};
  const glyph = (num, x, y, z, dx, dy, rad, g, at, c) => GLYPH[num].forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') led(x + (k - 1) * dx, y + (2 - j) * dy, z, rad, g, at + j + k, c); }));
  const frameLeds = (x, y, z, w, h, rad) => { const nx = Math.round(w / .2), ny = Math.round(h / .2); let i = 0; for (let k = 0; k < nx; k++) led(x - w / 2 + w * k / nx, y + h / 2, z, rad, 5, i++); for (let k = 0; k < ny; k++) led(x + w / 2, y + h / 2 - h * k / ny, z, rad, 5, i++); for (let k = 0; k < nx; k++) led(x + w / 2 - w * k / nx, y - h / 2, z, rad, 5, i++); for (let k = 0; k < ny; k++) led(x - w / 2, y - h / 2 + h * k / ny, z, rad, 5, i++); };
  const flat = (geos, mat) => { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.userData.noShift = true; return m; };

  for (const {f:[x0, x1, z0, z1], in:[a0, a1, b0, b1], n:floorNo} of FLOORS) {
    const O0 = x0 - OUT, O1 = x1 + OUT, P0 = z0 - OUT, P1 = z1 + OUT, mid = (x0 + x1) / 2;
    const shape = new THREE.Shape([[O0, -P0], [O1, -P0], [O1, -P1], [O0, -P1]].map(p => new THREE.Vector2(...p))); shape.holes.push(new THREE.Path([[a0, -b0], [a0, -b1], [a1, -b1], [a1, -b0]].map(p => new THREE.Vector2(...p))));
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape), deckMat); deck.rotation.x = -Math.PI / 2; deck.position.y = .014; deck.userData.noMask = true; deck.receiveShadow = !FLAT; add(deck);
    for (const [w, d, x, z] of [[O1 - O0, .1, mid, P0], [O1 - O0, .1, mid, P1], [.1, P1 - P0, O0, (P0 + P1) / 2], [.1, P1 - P0, O1, (P0 + P1) / 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), sideMat); m.position.set(x, -.59, z); m.userData.noMask = true; add(m); }
    // 內圈欄杆燈串
    const c0 = a0 - .75, c1 = a1 + .75, d0 = b0 - .6, d1 = b1 + .75;
    for (const [sx, sz, ex, ez] of [[c0, d0, c1, d0], [c1, d0, c1, d1], [c1, d1, c0, d1], [c0, d1, c0, d0]]) { const n = Math.round(Math.hypot(ex - sx, ez - sz) / 2.6);
      for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, ax = sx + (ex - sx) * t, az = sz + (ez - sz) * t; lists.post.push([ax, 0, az, 1]); bulbs.strand(ax, 1, az, sx + (ex - sx) * u, 1, sz + (ez - sz) * u, .28, .42); } }
    // 派對桌、暖爐、氣球：沿四邊散布；南邊（靠鏡頭）矮一點，北邊中間留給燈牌與高塔
    const along = (side, d, out) => side === 0 ? [x0 + d, z0 - out] : side === 1 ? [x1 + out, z0 + d] : side === 2 ? [x0 + d, z1 + out] : [x0 - out, z0 + d];
    for (let side = 0; side < 4; side++) { const len = side % 2 ? z1 - z0 : x1 - x0, south = side === 2; let i = 0;
      for (let d = 1.6; d < len; d += 2.5 + rnd() * .8, i++) { const [x, z] = along(side, d, LANE + 1.7 + rnd() * 2.6); if (side === 0 && Math.abs(x - mid) < 8.4) continue;
        const kind = i % 4; if (kind === 0) lists.bar.push([x, 0, z, 1.05]); else if (kind === 2 && !south) lists.heater.push([x, 0, z, 1]); else putBunch(x, 0, z, south ? .75 : 1.05 + rnd() * .3); } }
    // 城市：露台外的大樓，北邊高、南邊低（不擋鏡頭）
    for (let gx = O0 - 28; gx <= O1 + 28; gx += 5.2) for (let gz = P0 - 34; gz <= P1 + 16; gz += 5.4) { const x = gx + (rnd() - .5) * 1.4, z = gz + (rnd() - .5) * 1.4, w = 2.6 + rnd() * 1.6, d = 2.6 + rnd() * 1.4, r = rnd(); if (x > O0 - 2.6 && x < O1 + 2.6 && z > P0 - 2.8 && z < P1 + 2.6) continue; tower(x, z, w, d, z < P0 ? -3.5 + r * 4.5 : -6.5 + r * 4); }

    // ---------- 倒數高塔：八層，倒數時一層一層往上亮 ----------
    const tz = z0 - 6.2, base = kit(); base.box(2.6, .5, 1.9, C.ink, 0, .25, 0); base.box(2.3, .16, 1.7, C.gold, 0, .56, 0, false);
    layerMats.forEach((_, i) => base.part(t => new THREE.CylinderGeometry(1.02 - i * .055 + t, .74 - i * .055 + t, .6 + 2 * t, 4), 0x3c2c66, 0, .96 + i * .62, 0, true, 0, Math.PI / 4)); base.cyl(.05, .09, .9, C.silver, 0, 6.05, 0); base.ball(.17, C.gold, 0, 6.5, 0);
    const tg = new THREE.Group(); tg.position.set(mid, 0, tz); piece(tg, base.done()); layerMats.forEach((mat, i) => { const w = (1.02 - i * .055) * 1.42; const m = new THREE.Mesh(mergeGeometries([-.2, -.1, 0].map(y => new THREE.BoxGeometry(w + .05 - (y + .1) * -.08, .035, w + .05 - (y + .1) * -.08).translate(0, y, 0))), mat); m.position.y = 1.2 + i * .62; tg.add(m); }); tg.traverse(o => o.userData.noShift = true); add(tg);
    pick(tg, () => quote('🗼 ' + towerSays()), '倒數高塔');
    hitBox(tg, 2.6, 6.6, 2);

    // ---------- 2027 燈牌：一個數字一個數字點亮，全公司共用 ----------
    [2, 0, 2, 7].forEach((num, i) => {
      const g = new THREE.Group(), left = i < 2; g.position.set(mid + [-6.2, -3.6, 3.6, 6.2][i], 0, z0 - 4.6); g.scale.setScalar(1.32);
      const stand = kit(); stand.box(1.9, .3, .9, C.ink, 0, .15, 0); stand.box(1.94, .08, .94, C.gold, 0, .32, 0, false);
      const strokes = SEG[num]; for (const s of strokes) { const [x, y, w, h] = STROKE[s]; stand.box(w + .12, h + .12, .4, 0x2f2350, x, y + 1.78, -.06); } piece(g, stand.done());
      g.add(flat([...strokes].map(s => { const [x, y, w, h] = STROKE[s]; return new THREE.BoxGeometry(w, h, .1).translate(x, y + 1.78, .17); }), digits[i]));
      for (const s of strokes) { const [x, y, w, h] = STROKE[s], long = Math.max(w, h), k = Math.round(long / .3); for (let j = 0; j < k; j++) { const o = ((j + .5) / k - .5) * long, bx = x + (w > h ? o : 0), by = y + 1.78 + (w > h ? 0 : o); led(g.position.x + bx * 1.32, by * 1.32, g.position.z + .3 * 1.32, .13, i, Math.round((bx - by + 4) * 3)); } }
      g.traverse(o => o.userData.noShift = true); add(g); hitBox(g, 1.9, 3.4, 1.1); pick(g, () => lightDigit(i), '2027 燈牌：點亮「' + num + '」');
    });

    // ---------- 熱氣球：沿露台慢慢飄，可以坐上去 ----------
    const a = x0 - LANE, b = x1 + LANE, c = z0 - LANE, d = z1 + LANE, ring = {P:[[a, c], [b, c], [b, d], [a, d]], L:[b - a, d - c, b - a, d - c], len:2 * (b - a + d - c)};
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), lift = new THREE.Group(); g.add(lift);
      const pal = [[C.pink, C.white], [C.gold, 0x7a3fd0], [C.cyan, C.white]][i], k = kit();
      for (let s = 0; s < 12; s++) k.part(() => new THREE.SphereGeometry(1.25, 4, 14, s / 12 * 6.2832, 6.2832 / 12).scale(1, 1.12, 1), pal[s % 2], 0, 4.75, 0, false);
      k.part(t => new THREE.SphereGeometry(1.25 + t, 24, 14).scale(1, 1.12, 1), pal[0], 0, 4.75, 0, true); k.cyl(.62, .36, .5, pal[1], 0, 3.42, 0, true, 16); k.torus(1.262, .035, C.gold, 0, 4.75, 0, false, Math.PI / 2);
      k.box(1.12, .1, 1.12, C.woodDark, 0, .05, 0); for (const [w, dd, x, z] of [[1.16, .09, 0, .53], [1.16, .09, 0, -.53], [.09, 1.16, .53, 0], [.09, 1.16, -.53, 0]]) { k.box(w, .52, dd, C.wood, x, .36, z); k.box(w + .05, .09, dd + .06, C.gold, x, .65, z, false); }
      for (const x of [-.5, .5]) for (const z of [-.5, .5]) k.cyl(.02, .02, 2.62, C.ink, x * .84, 1.96, z * .84, false, 5);
      piece(lift, k.done()); const flame = new THREE.Mesh(new THREE.ConeGeometry(.13, .42, 8), new THREE.MeshBasicMaterial({color:0xffb347, toneMapped:false})); flame.position.y = 3.05; lift.add(flame);
      const phase = i * 2.1 + floorNo; walker(g, ring, 1.7, i * ring.len / 3, t => { lift.position.y = still ? .5 : .75 + Math.sin(t * .55 + phase) * .45; lift.rotation.z = still ? 0 : Math.sin(t * .8 + phase) * .035; flame.scale.y = 1 + Math.sin(t * 6 + phase) * .18; }, false);
      hitBox(g, 1.9, 2.2, 1.9, 0, 1.6); balloons.push({g, floor:floorNo, balloon:true, lift}); }
  }
  add(new THREE.Mesh(mergeGeometries(city), cityMat)).userData.noMask = true;
  for (const it of multiverse.items) it.g.visible = false;   // 平行辦公室小島換成城市

  // ---------- 室內：牆頂三角旗＋燈串、櫃頂拉炮與氣球、地上彩紙 ----------
  const flags = [], tri = new THREE.Shape([[-.13, 0], [.13, 0], [0, -.28]].map(p => new THREE.Vector2(...p)));
  for (const [x, y, w, h] of wallBoxes) { const hz = w >= h, len = (hz ? w : h) * U; if (len < .7) continue; const spans = Math.max(1, Math.round(len / 1.9));
    for (let i = 0; i < spans; i++) { const p = i / spans, q = (i + 1) / spans, A = hz ? [(x + w * p) * U, (y + h / 2) * U] : [(x + w / 2) * U, (y + h * p) * U], B = hz ? [(x + w * q) * U, (y + h / 2) * U] : [(x + w / 2) * U, (y + h * q) * U]; bulbs.strand(A[0], 1.62, A[1], B[0], 1.62, B[1], .16, .5);
      const n = Math.max(2, Math.round(len / spans / .34)); for (let j = 0; j < n; j++) { const t = (j + .5) / n; flags.push([A[0] + (B[0] - A[0]) * t, 1.6 - Math.sin(t * Math.PI) * .16, A[1] + (B[1] - A[1]) * t, hz ? 0 : Math.PI / 2]); } } }
  { const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri), new THREE.MeshLambertMaterial({side:THREE.DoubleSide}), flags.length), col = new THREE.Color(), o = K.dummy; flags.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set([C.gold, C.ink, C.white, C.pink][i % 4])); }); m.computeBoundingSphere(); m.userData.noMask = true; add(m); }
  { const n = small ? 500 : 1100, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.15, .08).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial(), n), col = new THREE.Color(), o = K.dummy; m.receiveShadow = !FLAT;
    for (let i = 0; i < n; i++) { const [q0, q1, r0, r1] = FLOORS[i % 2].in; o.position.set(q0 + rnd() * (q1 - q0), .02 + (i % 5) * .001, r0 + rnd() * (r1 - r0)); o.rotation.set(0, rnd() * 6.28, 0); o.scale.setScalar(.8 + rnd() * .6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(PARTY[i % PARTY.length])); }
    m.computeBoundingSphere(); m.userData.noMask = true; add(m); }
  // ---------- 燈光秀：點任何一塊 2027 燈泡字，全公司一起亮 15 秒 ----------
  let glowUntil = 0; const SHOW_TIP = '2027 燈泡字：開燈光秀';
  const glowId = act('glow', (v, who) => { glowUntil = performance.now() + GLOW_MS; if (who && player()) { const p = player().holder.position; label(p.x, 3.2, p.z, '💡 ' + who + ' 開了燈光秀'); } });
  const lightShow = () => { if (performance.now() < glowUntil - GLOW_MS + 1500) return; play('glow', glowId); quote('💡 啪！2027 燈光秀，全公司一起亮起來'); };
  // 地板上的大 2027：平貼在走道、可以走過去；有人踩到哪個數字，那個數字就變彩虹（人物位置大家同步，所以每個人都看得到）
  const steps = [];
  FLOOR_SIGN.forEach(([sx, sz]) => [2, 0, 2, 7].forEach((num, i) => { const cx = sx + (i - 1.5) * 1.5, q = .74, g = 6 + steps.length, plates = [], rims = [];
    for (const s of SEG[num]) { const [x, y, w, h] = STROKE[s], long = Math.max(w, h), k = Math.round(long / .33); for (const [list, e, up] of [[plates, .04, .022], [rims, .2, .018]]) list.push(new THREE.PlaneGeometry((w + e) * q, (h + e) * q).rotateX(-Math.PI / 2).translate(cx + x * q, up, sz - y * q)); for (let j = 0; j < k; j++) { const o = ((j + .5) / k - .5) * long, bx = x + (w > h ? o : 0), by = y + (w > h ? 0 : o); led(cx + bx * q, .06, sz - by * q, .085, g, Math.round((bx - by + 4) * 3)); } }
    add(flat(rims, new THREE.MeshBasicMaterial({color:C.ink}))).userData.noMask = true; add(flat(plates, new THREE.MeshBasicMaterial({color:[0xc93b86, 0xb9741a, 0x1f8fb8, 0x7440c9][i]}))).userData.noMask = true; steps.push({x:cx, z:sz, on:false}); }));
  // 五樓兩根柱子：正面掛直式燈泡招牌，柱頂一顆鏡球；四樓沒有柱子，鏡球用吊桿掛著
  const BALLS = [];
  for (const [cx, front, w, zc] of PILLARS5) { const g = new THREE.Group(); g.position.set(cx * U, 0, front * U + .04); const W = w * U - .1, k = kit(); k.box(W, 3.1, .08, C.gold, 0, 1.72, 0); k.box(W - .1, 3, .02, 0x3a1f66, 0, 1.72, .045, false); piece(g, k.done());
    const big = W > 1.2, dx = big ? .19 : .1, dy = big ? .22 : .17, rad = big ? .078 : .044; [2, 0, 2, 7].forEach((num, i) => glyph(num, cx * U + (i % 2 ? 1 : -1) * dx * 1.95, (i < 2 ? 2.42 : 1.08), front * U + .13, dx, dy, rad, 4, i * 5, i + 1)); frameLeds(cx * U, 1.72, front * U + .1, W - .05, 3.05, .036);
    hitBox(g, W, 3.3, .3); pick(g, lightShow, SHOW_TIP); g.traverse(o => { o.userData.noShift = true; }); add(g); BALLS.push([cx * U, 4.05, zc * U, 0]); }
  for (const [x, z] of BALLS4) BALLS.push([(x + FX4) * U, 4.3, z * U, 1]);
  let djTrack = -1;   // 兩個 DJ 台共用同一張歌單，點一次換下一首
  const POPS = [];
  for (const top of [355, 592, 828]) { const x = 399 * U, z = (top + 47) * U; POPS.push([x, 2.02, z]); putBunch(x, 2.02, z - .95, .55); }
  for (const f of fridges) { POPS.push([f.cx - .2, 1.92, f.cz - .08]); }

  // ---------- 有碰撞的佈置區 ----------
  const lightMats = [C.pink, C.cyan, C.gold].map(c => new THREE.MeshBasicMaterial({color:c, toneMapped:false}));
  const DJ_SHOWS = ['彩虹雷射', '彩色光圈', '星光漩渦', '火花噴泉'], DJ_SHOW_MS = 10000;   // 每點一次從下一種開始，播放中每 10 秒換一種
  const parties = [], stacks = [], flyers = [];
  const djKit = (() => { const k = kit(); k.box(1.5, .82, .62, C.ink, 0, .41, 0); k.box(1.56, .07, .68, C.gold, 0, .85, 0);
    for (const x of [-.44, .44]) { k.cyl(.24, .24, .05, 0x15131f, x, .91, 0, true, 22); k.cyl(.08, .08, .055, C.pink, x, .915, 0, false, 16); } k.box(.26, .06, .42, C.silver, 0, .91, 0); for (const z of [-.12, 0, .12]) k.box(.16, .03, .04, C.cyan, 0, .95, z, false);
    for (const x of [-.96, .96]) { k.box(.38, 1.5, .44, 0x2c2744, x, .75, -.08); k.cyl(.16, .16, .05, 0x15131f, x, .42, .15, false, 18, Math.PI / 2); k.cyl(.07, .07, .06, C.silver, x, .42, .16, false, 12, Math.PI / 2); k.cyl(.11, .11, .05, 0x15131f, x, 1.05, .15, false, 16, Math.PI / 2); } return k.done(); })();
  const tableKit = (() => { const k = kit(); k.cyl(.78, .7, .62, C.plum, 0, .31, 0, true, 24); k.cyl(.8, .8, .05, C.white, 0, .64, 0, true, 24); return k.done(); })();
  const glassKit = (() => { const k = kit(); k.cyl(.12, .05, .15, 0xe9f4ff, 0, .24, 0, true, 12); k.cyl(.018, .018, .14, 0xe9f4ff, 0, .11, 0, false, 6); k.cyl(.075, .075, .02, 0xe9f4ff, 0, .02, 0, false, 12); return k.done(); })();
  const oneBalloon = PARTY.map(c => { const k = kit(); k.ball(.27, c, 0, 0, 0, true, 1.18); k.cone(.055, .07, c, 0, -.34, 0, false, 8); k.box(.012, .6, .012, C.silver, 0, -.68, 0, false); k.box(.3, .18, .02, C.white, 0, -1.04, 0); k.box(.2, .025, .024, C.pink, 0, -1.02, 0, false); return k.done(); });
  for (const [list, ox] of [[SPOTS5, 0], [SPOTS4, FX4]]) for (const [px, pz, s, kind] of list) {
    const x = (px + ox) * U, z = pz * U, wide = kind === 'dj' ? 1.25 : .82; rects.push([x - .82 * s, z - .75 * s, x + wide * s, z + .8 * s]);
    if (kind === 'bunch') { putBunch(x - .3 * s, 0, z, 1.15 * s); putBunch(x + .38 * s, 0, z + .3 * s, .85 * s); POPS.push([x + .05, 0, z + .55 * s, 1.15]); continue; }
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); add(g);
    if (kind === 'sign') {   // 立地燈泡招牌：2027
      const k = kit(); k.box(1.5, .14, .7, C.ink, 0, .07, 0); for (const d of [-.5, .5]) k.box(.1, .8, .1, C.ink, d, .5, 0); k.box(1.9, 1.12, .2, C.gold, 0, 1.42, 0); k.box(1.74, .96, .02, 0x3a1f66, 0, 1.42, .11, false); piece(g, k.done());
      [2, 0, 2, 7].forEach((num, i) => glyph(num, x + (-.6 + i * .4) * s, 1.42 * s, z + .15 * s, .125 * s, .155 * s, .058 * s, 4, i * 4, i + 1)); frameLeds(x, 1.42 * s, z + .13 * s, 1.82 * s, 1.04 * s, .036 * s);
      hitBox(g, 1.9, 2.1, .8); pick(g, lightShow, SHOW_TIP); g.traverse(o => { o.userData.noShift = true; }); continue; }
    if (kind === 'dj') {
      g.position.x += .2 * s; piece(g, djKit); const strip = lightMats.map((m, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .03), m); b.position.set((i - 1) * .47, .44, .325); g.add(b); return b; });
      const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:C.pink, transparent:true, opacity:0, depthWrite:false})); glow.position.set(-.3, .026, 1.9); glow.userData.noMask = true; g.add(glow);
      hitBox(g, 2.5, 1.7, .9); const o = {x:g.position.x, z:g.position.z, strip, glow, until:0, beat:0, from:0, style:-1, f:ox ? 1 : 0}; parties.push(o);
      const id = act('dj', (v, who) => { if (v === DJ_STOP) { parties.forEach(q => { q.until = 0; }); music(v, o); if (who) label(o.x, 2.3, o.z, '🎧 ' + who + ' 關掉了音樂'); return; } djTrack = v % 100 % DJ_TRACKS.length; parties.forEach(q => { q.until = 0; }); o.from = performance.now(); o.until = o.from + DJ_TRACKS[djTrack].ms; o.beat = 0; o.style = Math.floor(v / 100) % DJ_SHOWS.length; music(djTrack, o); if (who) label(o.x, 2.3, o.z, '🎧 ' + who + ' 播了〈' + DJ_TRACKS[djTrack].name + '〉'); });
      pick(g, () => { const on = performance.now() < o.until; if (on && DJ_TRACKS.length < 2) { play('dj', id, DJ_STOP); quote('🎧 音樂先停，想跳再點一次'); return; } play('dj', id, (djTrack + 1) % DJ_TRACKS.length + (o.style + 1) % DJ_SHOWS.length * 100); const p = player() && player().holder.position, far = p && Math.hypot(p.x - o.x, p.z - o.z) > DJ_FAR - 1; quote(far ? '🎧 DJ 台開播了，走近一點才聽得到音樂' : '🎧 ' + DJ_SHOWS[o.style] + '！大家跳起來，再點一次' + (DJ_TRACKS.length < 2 ? '關掉' : '換下一首')); }, 'DJ 台：播跳舞音樂');
    } else if (kind === 'tower') {
      piece(g, tableKit); const slots = [[], [], []]; [[3, .66], [2, 1], [1, 1.34]].forEach(([n, y], l) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) slots[2 - l].push([(i - (n - 1) / 2) * .27, y, (j - (n - 1) / 2) * .27]); });
      for (const [gx, gy, gz] of slots.flat()) piece(g, glassKit, gx, gy, gz);
      const juice = slots.map(l => { const m = flat(l.map(([gx, gy, gz]) => new THREE.CylinderGeometry(.105, .06, .1, 12).translate(gx, gy + .265, gz)), new THREE.MeshBasicMaterial({color:0xffc23d, toneMapped:false})); m.visible = false; g.add(m); return m; });
      hitBox(g, 1.6, 1.9, 1.6); const o = {x, z, s, juice, level:0, until:0}; stacks.push(o);
      const id = act('jar', (v, who) => { if (v > 2 || o.until) return; o.level = v + 1; juice.forEach((m, l) => { m.visible = l <= v; }); if (v === 2) { o.until = performance.now() + 8000; pop(x, 1.8 * s, z, 50); } if (who) label(x, 2.4 * s, z, '🥂 ' + who + (v === 2 ? ' 把飲塔倒滿了！' : ' 倒了一層')); });
      pick(g, () => { if (o.until) return; play('jar', id, o.level); if (!o.until) quote(['🥂 倒滿一層了！氣泡往下流，再點一下', '🥂 只差最下面一層！'][o.level - 1]); else { quote('🍾 氣泡飲塔倒滿，變成噴泉啦！（無酒精，喝完還要改稿）'); } }, '氣泡飲塔：幫忙倒滿');
    } else {
      const k = kit(); k.box(.7, .5, .6, C.pink, 0, .25, 0); k.box(.74, .1, .64, C.gold, 0, .52, 0); k.box(.12, .5, .62, C.gold, 0, .25, 0, false); piece(g, k.done());
      const group = PARTY.map((_, i) => { const a = i / 6 * 6.283, p = piece(g, oneBalloon[i], Math.sin(a) * .42, 1.95 + (i % 3) * .3, Math.cos(a) * .3); return {p, x:p.position.x, y:p.position.y, z:p.position.z, at:0}; });
      hitBox(g, 1.5, 3, 1.3); flyers.push(...group.map(b => Object.assign(b, {s})));
      const id = act('wish', (v, who) => { const b = group[Math.floor(v / 100)], w = WISHES[v % 100]; if (!b || !w) return; b.at = performance.now(); if (who) label(x, 2.9 * s, z, '🎈 ' + who + '：' + w); });
      pick(g, () => { const b = group.findIndex(q => !q.at), w = Math.floor(Math.random() * WISHES.length); if (b < 0) return; play('wish', id, b * 100 + w); quote('🎈 願望放飛：' + WISHES[w]); }, '許願氣球：放一顆');
    }
    g.traverse(o => { o.userData.noShift = true; });
  }
  POPS.forEach(([x, y, z, s = 1.05]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); piece(g, popper); hitBox(g, .7, .95, .7); g.traverse(o => { o.userData.noShift = true; }); add(g); let last = 0;
    const id = act('pop', (v, who) => { pop(x, y + .7 * s, z, 70, {speed:5, up:6.5}); near(x, z, 5).forEach(hop); if (who) label(x, y + 1.3 * s, z, '🎉 ' + who + ' 拉了拉炮'); });
    pick(g, () => { if (performance.now() - last < 900) return; last = performance.now(); play('pop', id); quote(['🎉 砰！旁邊的人嚇到跳起來', '🎉 砰！彩帶掃地的人是你喔', '🎉 砰！新年快樂！'][Math.floor(Math.random() * 3)]); }, '拉炮：拉一下'); });
  lists.bunch.forEach((l, i) => scatter(bunches[i], l)); scatter(post, lists.post, false); scatter(bar, lists.bar); scatter(heater, lists.heater);

  // ---------- 逃跑的 2026 舊月曆 ----------
  const pageTex = PAGES.map(([m]) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8455a'; g.fillRect(0, 0, w, 70); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 50px ' + FONT; g.fillText('2026', w / 2, 38); g.fillStyle = '#24203a';
    if (m) { g.font = '700 74px ' + FONT; g.fillText(m, w / 2, 122); } else { g.font = '700 54px ' + FONT; g.fillText('辛苦了', w / 2, 122); }
    g.beginPath(); g.arc(88, 186, 13, 0, 7); g.arc(168, 186, 13, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#24203a'; g.lineCap = 'round'; g.beginPath(); m ? g.arc(128, 194, 24, .3, 2.84) : g.arc(128, 226, 22, 3.5, 5.9); g.stroke(); }));
  const pageMats = pageTex.map(map => new THREE.MeshBasicMaterial({map, side:THREE.DoubleSide}));
  const calBody = (() => { const k = kit(); k.box(.78, .8, .2, 0xfff4e0, 0, .4, 0); k.box(.84, .12, .25, C.red, 0, .82, 0); for (const x of [-.22, .22]) k.torus(.06, .02, C.silver, x, .9, 0, false); return k.done(); })();
  const limb = (() => { const k = kit(); k.cyl(.05, .05, .3, C.ink, 0, -.15, 0, false, 8); k.box(.13, .08, .2, C.red, 0, -.32, .04); return k.done(); })(), arm = (() => { const k = kit(); k.cyl(.045, .045, .26, C.ink, 0, -.13, 0, false, 8); k.ball(.075, C.white, 0, -.29, 0); return k.done(); })();
  const face = new THREE.PlaneGeometry(.72, .72), loose = [];
  for (const [list, ox] of [[WALK5, 0], [WALK4, FX4]]) list.forEach((pts, i) => {
    const g = new THREE.Group(), hopper = new THREE.Group(), pad = new THREE.Group(); g.add(hopper); hopper.add(pad); pad.position.y = .36; piece(pad, calBody);
    const page = new THREE.Mesh(face, pageMats[0]); page.position.set(0, .39, .112); pad.add(page); const back = new THREE.Mesh(face, pageMats[0]); back.position.set(0, .39, -.112); back.rotation.y = Math.PI; pad.add(back);
    const legs = [-.18, .18].map(x => piece(hopper, limb, x, .36, 0)), arms = [-1, 1].map(d => piece(hopper, arm, d * .42, .85, 0)); let torn = 0;
    const w = walker(g, loopOf(pts, ox), 1.05 + (i % 3) * .12, i * 7.3 + (ox ? 3 : 0), t => { const run = w && w.hold ? 0 : 1, s = still ? 0 : Math.sin(t * 9 + i) * run; legs[0].rotation.x = s * .8; legs[1].rotation.x = -s * .8; arms.forEach((a, k) => { const d = k ? 1 : -1; a.rotation.set(run ? 0 : 0, 0, d * (run ? 1.5 + s * d * .4 : 2.6 + Math.sin(t * 22) * .2)); }); hopper.position.y = still ? 0 : Math.abs(Math.cos(t * 9 + i)) * .09 * run; hopper.rotation.z = run ? s * .07 : Math.sin(t * 30) * .06; });
    const show = () => { page.material = back.material = pageMats[torn]; pad.scale.z = 1.5 - torn * .19; };
    show(); hitBox(g, 1, 1.5, .9);
    const id = act('cal', (v, who) => { if (v >= PAGES.length) return; torn = v; pause(w, now() / 1000, .9); if (who) label(g.position.x, 1.9, g.position.z, '📅 ' + who + ' 撕了一頁');
      const m = new THREE.Mesh(face, pageMats[torn]); m.position.copy(g.position); m.position.y = .8; m.rotation.y = g.rotation.y; m.userData.noMask = true; add(m); loose.push({m, t:0, a:Math.random() * 6.28});
      torn++; if (torn >= PAGES.length) { torn = 0; pop(g.position.x, .9, g.position.z, 60); } show(); });
    pick(g, () => { if (w.hold) return; quote(PAGES[torn][1]); play('cal', id, torn); }, '逃跑的舊月曆：撕一頁');
  });

  // ---------- 2027 燈牌狀態：同一小時內一輪接一輪；全亮後放煙火、亮三分鐘再熄 ----------
  const signId = (hour, round, i) => 'l:nye:' + hour + ':' + round + ':' + i;
  function sign(ms){ const hour = Math.floor(ms / 3600000); for (let round = 0; ; round++) { const at = [0, 1, 2, 3].map(i => claims[signId(hour, round, i)]); const done = at.every(Boolean) ? Math.max(...at.map(a => a[1])) : 0; if (!done || ms < done + SIGN_REST_MS) return {hour, round, lit:at.map(Boolean), done}; } }
  function lightDigit(i){ const ms = now(), s = sign(ms); if (s.done) { quote('✨ 四個數字都亮著，三分鐘後重新點燈'); return; } if (s.lit[i]) { quote('這個數字已經亮了，去點其他的吧'); return; }
    if (!claim(signId(s.hour, s.round, i))) return; const left = s.lit.filter(x => !x).length - 1; quote(left ? '💡 點亮了！還差 ' + left + ' 個數字，找同事一起點' : '🎆 2027 全亮！煙火升空！'); }
  function towerSays(){ const left = NY_AT - now(); if (left <= 0) return '2027 新年快樂！每到整點還會放煙火'; const h = Math.floor(left / 3600000); return '距離 2027 還有 ' + (h >= 24 ? Math.floor(h / 24) + ' 天 ' + h % 24 + ' 小時' : h + ' 小時 ' + Math.floor(left / 60000) % 60 + ' 分') + '，每到整點放煙火'; }

  // ---------- 倒數畫面（最後 60 秒）與新年字幕 ----------
  const hud = document.createElement('div'); hud.id = 'nyeCount'; hud.hidden = true; hud.setAttribute('aria-live', 'polite'); document.body.appendChild(hud);
  { const st = document.createElement('style'); st.textContent = '#nyeCount{position:fixed;left:50%;top:22%;transform:translate(-50%,-50%);z-index:24;pointer-events:none;text-align:center;font-family:"Fredoka","Noto Sans TC",system-ui,sans-serif;font-weight:700;color:#ffd24a;-webkit-text-stroke:8px #2a1b52;paint-order:stroke fill;line-height:1.1;white-space:nowrap}#nyeCount[hidden]{display:none}#nyeCount small{display:block;font-size:22px;color:#fff;-webkit-text-stroke-width:6px}#nyeCount b{display:block;font-size:64px}#nyeCount.big b{font-size:min(34vw,210px)}#nyeCount.done b{font-size:min(11vw,92px)}@media (max-width:640px){#nyeCount{top:21%}#nyeCount small{font-size:15px}#nyeCount b{font-size:42px}#nyeCount.done b{font-size:9vw}}'; document.head.appendChild(st); }
  let hudKey = '';
  function countdown(ms){
    let key = '', html = '', cls = '';
    for (const [at, dry] of [[REHEARSAL_AT, true], [NY_AT, false]]) { const d = at - ms;
      if (d > 0 && d <= 60000) { const s = Math.ceil(d / 1000); key = at + ':' + s; cls = s <= 10 ? 'big' : ''; html = '<small>' + (dry ? '跨年倒數彩排' : '2027 倒數') + '</small><b>' + s + '</b>'; }
      else if (d <= 0 && d > -10000) { key = at + ':done'; cls = 'done'; html = dry ? '<small>彩排成功！午夜見</small><b>2027 我們來了！</b>' : '<small>元宇宙辦公室祝大家</small><b>2027 新年快樂！</b>'; } }
    if (embed || key === hudKey) return; hudKey = key; hud.hidden = !key; hud.className = cls; hud.innerHTML = html;
  }
  const inShow = ms => [REHEARSAL_AT, NY_AT].some(at => ms >= at && ms < at + SHOW_MS);
  // 投影機畫面：倒數到 2027；key 沒變就不用重畫
  function screenKey(ms){ const left = NY_AT - ms; return left > 0 ? 'n' + Math.ceil(left / 1000) : 'ny'; }
  function drawScreen(canvas, ms){ const w = canvas.width = 1024, h = canvas.height = 576, g = canvas.getContext('2d'), bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#2a1b5e'); bg.addColorStop(1, '#8a2f73'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    PARTY.forEach((c, i) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); for (let j = 0; j < 7; j++) { const x = (i * 173 + j * 151) % w, y = (i * 97 + j * 83) % 130; g.fillRect(x, j % 2 ? y : h - y - 14, 22, 12); } });
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const left = NY_AT - ms;
    if (left <= 0) { g.font = '700 190px ' + FONT; g.fillStyle = '#ffd24a'; g.fillText('2027', w / 2, 235); g.fillStyle = '#fff'; g.font = '700 92px ' + FONT; g.fillText('新年快樂', w / 2, 400); return; }
    const s = Math.ceil(left / 1000), p = n => String(n).padStart(2, '0'), day = Math.floor(s / 86400); g.font = '700 66px ' + FONT; g.fillText('距離 2027 還有' + (day ? ' ' + day + ' 天' : ''), w / 2, 185); g.fillStyle = '#ffd24a'; g.font = '700 178px ' + FONT; g.fillText(p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60), w / 2, 350); }

  // ---------- 天空與燈光：淺色＝傍晚、深色＝夜晚 ----------
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 64; skyCanvas.height = 512; const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace;
  function theme(dark){
    const g = skyCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); (dark ? ['#120b36', '#231452', '#3b1d6b'] : ['#ff9d6e', '#b75f9a', '#4a3585']).forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); skyTex.needsUpdate = true; scene.background = skyTex;
    paintDance(dark); cityMat.color.set(dark ? 0xb8b4ff : 0xffffff); deckMat.color.set(dark ? 0x9a8fd8 : 0xffffff);
    if (!dark) { hemiLight.color.set(0xf0dcff); hemiLight.groundColor.set(0xe0a58c); hemiLight.intensity = FLAT ? 2 : .7; sun.color.set(0xffdcb4); sun.intensity = FLAT ? 0 : 1.95; }
  }

  // ---------- 煙火：時間表算得出來，每個人同時看到；位置跟著自己的畫面，走到哪都看得到 ----------
  const fwd = new THREE.Vector3(); let lastShot = -1;
  function shoot(ms, center){
    const s = sign(ms), signOn = s.done && ms < s.done + SIGN_SHOW_MS, big = inShow(ms), hourly = ms % 3600000 < HOURLY_MS; if (!(signOn || big || hourly)) return;
    const gap = big ? 560 : 850, n = Math.floor(ms / gap); if (n === lastShot) return; lastShot = n;
    let k = (n * 2654435761) >>> 0; const r = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }; r();
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const side = (r() - .5) * 26, ahead = 7 + r() * 9, x = center.x + fwd.x * ahead - fwd.z * side, z = center.z + fwd.z * ahead + fwd.x * side;
    sky.burst(x, 3.4 + r() * 1.8, z, PARTY[Math.floor(r() * PARTY.length)], {n:small ? 60 : 110, speed:3.6 + r() * 2.4, ring:r() < .25, r});
  }

  let last = 0, sigKey = '';
  function update(ms, center){
    const dt = Math.min(.05, (ms - last) / 1000 || 0), t = now(); last = ms;
    if (still) bulbs_(null); else bulbs_(ms);
    K.moveWalkers(t / 1000, people()); countdown(t); flyBottles(ms, t, dt); celebrate(ms, t, center); treads(ms);
    // 燈牌
    const s = sign(t), key = s.lit.join(); if (key !== sigKey) { sigKey = key; s.lit.forEach((on, i) => { digits[i].color.set(on ? 0xe8912a : 0x5e4a86); }); }
    // 高塔：平常金色慢慢往上流；倒數最後一分鐘依進度一層一層亮
    const cd = [REHEARSAL_AT, NY_AT].map(a => a - t).find(d => d > 0 && d <= 60000), full = inShow(t);
    layerMats.forEach((m, i) => { const on = cd ? (60000 - cd) / 60000 * 8 >= i ? 1 : .1 : full || still ? 1 : .35 + .65 * Math.pow(Math.max(0, Math.sin(t / 900 - i * .55)), 2); m.color.set(cd || full ? C.gold : i % 2 ? C.pink : C.gold).multiplyScalar(.25 + 1.1 * on); });
    if (!still) { shoot(t, center); sky.step(dt); paper.step(dt); }
    for (const p of parties) { const on = ms < p.until, b = Math.floor(ms / 480); p.glow.material.opacity = on ? .18 : 0; if (on && b !== p.beat) { p.beat = b; p.glow.material.color.set([C.pink, C.cyan, C.gold][b % 3]); p.strip.forEach((m, i) => { m.material = lightMats[(i + b) % 3]; }); near(p.x, p.z, 8).forEach(c => { if (!dance(c, p.until) && b % 2) hop(c); }); } }
    for (const o of stacks) { if (!o.until) continue; if (ms > o.until) { o.until = 0; o.level = 0; o.juice.forEach(m => { m.visible = false; }); continue; } if (!still && Math.floor(ms / 130) !== o.tick) { o.tick = Math.floor(ms / 130); sky.burst(o.x, 1.75 * o.s, o.z, C.gold, {n:7, speed:.9, up:2.1, life:.8}); } }
    for (const b of flyers) { if (!b.at) { b.p.position.y = b.y + (still ? 0 : Math.sin(ms / 900 + b.x * 9) * .05); continue; } const e = (ms - b.at) / 1000, back = e > 9; if (e > 10) { b.at = 0; b.p.scale.setScalar(1); b.p.position.set(b.x, b.y, b.z); continue; } if (back) { b.p.position.set(b.x, b.y, b.z); b.p.scale.setScalar(Math.max(.01, e - 9)); } else { b.p.position.set(b.x + Math.sin(e * 1.6) * .35, b.y + e * e * .12 + e * .55, b.z); b.p.scale.setScalar(e > 7.5 ? Math.max(.01, 1 - (e - 7.5)) : 1); } }
    for (let i = loose.length - 1; i >= 0; i--) { const l = loose[i]; l.t += dt; l.m.position.x += Math.sin(l.a) * dt * 1.3; l.m.position.z += Math.cos(l.a) * dt * 1.3; l.m.position.y = .8 + l.t * 2.2 - l.t * l.t * .55; l.m.rotation.x += dt * 5; l.m.rotation.z += dt * 3; l.m.scale.setScalar(Math.max(.01, Math.min(1, 3 - l.t))); if (l.t > 3) { l.m.removeFromParent(); loose.splice(i, 1); } }
  }
  // ---------- 飛行香檳：平常停在停機坪上，有人騎就噴著氣泡低空飛奔；路線只看時間，每個人看到同一個位置 ----------
  const bottles = [], bottleKit = (() => { const k = kit(), X = Math.PI / 2;   // 瓶底朝前（+z），瓶口在後面噴
    k.cyl(.4, .4, 1.25, 0x2c8a55, 0, 0, .3, true, 20, X); k.part(t => new THREE.SphereGeometry(.4 + t, 18, 12), 0x2c8a55, 0, 0, .92); k.cyl(.4, .15, .5, 0x2c8a55, 0, 0, -.57, true, 18, X); k.cyl(.15, .14, .6, C.gold, 0, 0, -1.1, true, 14, X); k.torus(.16, .045, C.amber, 0, 0, -1.38, true);
    k.cyl(.412, .412, .62, 0xfff3d8, 0, 0, .32, false, 24, X); for (const z of [-.02, .66]) k.cyl(.42, .42, .06, C.gold, 0, 0, z, false, 24, X);
    k.box(.5, .08, .56, C.pink, 0, .42, .12); k.box(.54, .05, .08, C.gold, 0, .45, .38, false); k.box(.54, .05, .08, C.gold, 0, .45, -.14, false); k.cyl(.03, .03, .7, C.gold, 0, .72, .55, false, 8, 0, 0, X); k.cyl(.03, .03, .4, C.gold, 0, .55, .55, false, 8);
    for (const d of [-1, 1]) { k.ball(.1, C.white, d * .17, .14, 1.27); k.ball(.045, C.ink, d * .17, .15, 1.36, false); k.ball(.05, C.pink, d * .29, .01, 1.2, false); } k.torus(.09, .02, C.ink, 0, -.02, 1.3, false); return k.done(); })();
  const wingKit = (() => { const k = kit(); for (const [x, z, r] of [[.24, 0, .2], [.48, -.05, .17], [.68, -.12, .12]]) k.part(t => { const g = new THREE.SphereGeometry(r + t, 12, 8); g.scale(1.3, .4, 1); return g; }, C.white, x, 0, z); return k.done(); })();
  const label27 = new THREE.MeshBasicMaterial({map:canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fff3d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a3fd0'; g.font = '700 84px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2027', w / 2, h / 2 + 4); }), side:THREE.DoubleSide});
  const padGeo = new THREE.RingGeometry(.72, .92, 40).rotateX(-Math.PI / 2), padMat = new THREE.MeshBasicMaterial({color:C.gold, transparent:true, opacity:.85, depthWrite:false, toneMapped:false});
  for (const [list, ox, floorNo] of [[FLY5, 0, 5], [FLY4, FX4, 4]]) list.forEach(([[px, pz], pts], i) => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); piece(body, bottleKit); for (const d of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.56, .28), label27); m.position.set(d * .425, .02, .32); m.rotation.y = d * Math.PI / 2; body.add(m); }
    const wings = [-1, 1].map(d => { const w = piece(body, wingKit, d * .34, .12, .1); if (d < 0) w.rotation.y = Math.PI; return w; });
    const pad = new THREE.Mesh(padGeo, padMat); pad.position.set((px + ox) * U, .03, pz * U); pad.userData.noMask = true; add(pad);
    g.position.set((px + ox) * U, 0, pz * U); hitBox(g, 1.5, 1.7, 2.9, 0, 1.35, 0); g.traverse(o => { o.userData.noShift = o.userData.noMask = true; }); add(g);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3((x + ox) * U, 0, z * U)), true, 'centripetal'); curve.arcLengthDivisions = 400;
    bottles.push({g, body, wings, floor:floorNo, festRide:true, back:0, up:() => body.position.y - .02, busy:'這瓶香檳有人騎了，換一瓶或等一下', on:'🍾 啵！抓緊了，香檳起飛！按方向鍵或點地面就下來', tip:'飛行香檳：騎上去飛奔', curve, len:curve.getLength(), pad:g.position.clone(), k:0, seat:NYE_RIDE + balloons.length + (floorNo === 5 ? 0 : 2) + i, foam:0, phase:i * 2.3 + floorNo});
  });
  const flyAt = new THREE.Vector3(), flyDir = new THREE.Vector3();
  function flyBottles(ms, t, dt){
    for (const b of bottles) { const rider = people().find(c => c.ride === b.seat), T = t / 1000, was = b.k; b.k = Math.max(0, Math.min(1, b.k + (rider ? dt / 1.5 : -dt / 1.5))); const e = b.k * b.k * (3 - 2 * b.k), u = (T * (still ? 3 : 7.5) / b.len + b.phase) % 1; b.curve.getPointAt(u, flyAt); b.curve.getTangentAt(u, flyDir);
      if (rider && was === 0) { pop(b.pad.x, 1.4, b.pad.z, 90, {speed:5, up:7}); label(b.pad.x, 2.8, b.pad.z, '🍾 啵！' + rider.name + ' 起飛'); }
      b.g.position.set(b.pad.x + (flyAt.x - b.pad.x) * e, 0, b.pad.z + (flyAt.z - b.pad.z) * e); const yaw = Math.atan2(flyDir.x, flyDir.z), idle = Math.sin(T * .5 + b.phase) * .5, turn = Math.atan2(Math.sin(yaw - idle), Math.cos(yaw - idle)); b.g.rotation.y = idle + turn * e;
      b.body.position.y = 1.35 + (still ? 0 : Math.sin(T * 2.2 + b.phase) * .12) + e * (1.45 + (still ? 0 : Math.sin(T * 1.7 + b.phase) * .35)); b.body.rotation.x = still ? 0 : Math.sin(T * 2.2 + b.phase) * .05 - e * .12; b.body.rotation.z = still ? 0 : Math.sin(T * 1.3 + b.phase) * .16 * e; const flap = still ? .2 : Math.sin(T * (8 + 10 * e)) * .5; b.wings.forEach((w, i) => { w.rotation.z = i ? flap : -flap; });
      if (rider) { rider.holder.position.set(b.g.position.x, b.up(), b.g.position.z); rider.face = b.g.rotation.y; }   // 飛得快：同一格就把人帶上，才不會慢半拍
      if (!still && ms - b.foam > (b.k > 0 ? 45 : 700)) { b.foam = ms; const s = Math.sin(b.g.rotation.y), c = Math.cos(b.g.rotation.y); sky.burst(b.g.position.x - s * 1.5, b.body.position.y + .05, b.g.position.z - c * 1.5, b.foam % 3 < 1 ? C.gold : C.white, {n:b.k > 0 ? 5 : 2, speed:b.k > 0 ? .9 : .4, up:.6, life:b.k > 0 ? 1 : .7}); } }
  }

  // ---------- 派對地板：紫金舞池磚＋慢慢換色的亮磚、掃過地面的彩光 ----------
  // 深色亮面石材：兩種相近的深紫大理石、細紋理、細金線，每 4 格一朵裝飾藝術風的金色星芒
  const TS = small ? 1024 : 2048, danceTex = floorTiles.map(({t}) => { const c = document.createElement('canvas'); c.width = c.height = TS; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8; tex.repeat.copy(t.repeat).multiplyScalar(.25); return {c, tex}; });
  function paintDance(dark){ danceTex.forEach(({c, tex}, f) => { const g = c.getContext('2d'), S = 128, base = dark ? ['#1f1646', '#271c55'] : ['#54438f', '#5f4d9d'], gold = dark ? '#c9973a' : '#f0c765'; let k = 11; const r = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }; g.setTransform(TS / 1024, 0, 0, TS / 1024, 0, 0);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * S, Y = y * S; g.save(); g.beginPath(); g.rect(X, Y, S, S); g.clip(); g.fillStyle = base[(x + y) % 2]; g.fillRect(X, Y, S, S);
      for (let i = 0; i < 5; i++) { const cx = X + r() * S, cy = Y + r() * S, q = g.createRadialGradient(cx, cy, 0, cx, cy, 34 + r() * 46); q.addColorStop(0, r() < .5 ? 'rgba(168,140,255,.13)' : 'rgba(12,4,40,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X, Y, S, S); }
      for (let i = 0; i < 3; i++) { let a = X + r() * S, b = Y - 4; g.strokeStyle = 'rgba(214,196,255,' + (.07 + r() * .13) + ')'; g.lineWidth = .7 + r() * 1.1; g.beginPath(); g.moveTo(a, b); while (b < Y + S) { a += (r() - .5) * 34; b += 10 + r() * 22; g.lineTo(a, b); } g.stroke(); }
      const sh = g.createLinearGradient(X, Y, X + S, Y + S); sh.addColorStop(0, 'rgba(255,255,255,.09)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = sh; g.fillRect(X, Y, S, S); g.restore(); }
    g.fillStyle = 'rgba(8,3,26,.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * S - 1.5, 0, 3, 1024); g.fillRect(0, i * S - 1.5, 1024, 3); } g.fillStyle = gold; for (let i = 0; i < 8; i += 2) { g.fillRect(i * S - 1.2, 0, 2.4, 1024); g.fillRect(0, i * S - 1.2, 1024, 2.4); }
    for (const X of [256, 768]) for (const Y of [256, 768]) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, R = i % 2 ? 30 : 56; for (const d of [-1, 1]) { g.fillStyle = d < 0 ? gold : dark ? '#7d5a22' : '#c08a35'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); g.lineTo(X + Math.cos(a + d * .39) * 13, Y + Math.sin(a + d * .39) * 13); g.fill(); } } g.strokeStyle = gold; g.lineWidth = 1.6; g.beginPath(); g.arc(X, Y, 40, 0, 7); g.stroke(); }
    tex.needsUpdate = true; const m = floorTiles[f].mat; m.map = tex; m.emissive.set(0x000000); if (!FLAT) { m.roughness = .3; m.envMap = K.env; m.envMapIntensity = dark ? .3 : .42; } }); }
  // 發光玻璃磚：邊緣亮、中間透，像燈光舞池
  const glassTile = canvasTex(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 88); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(.6, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.beginPath(); g.roundRect(3, 3, 122, 122, 10); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(6, 6, 116, 116, 8); g.stroke(); });
  const discoN = small ? 40 : 76, disco = new THREE.InstancedMesh(new THREE.PlaneGeometry(.94, .94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:glassTile, transparent:true, opacity:.5, depthWrite:false}), discoN), discoCol = new THREE.Color(), DISCO = [C.gold, C.pink, C.cyan, 0x9b6bff, C.mint].map(c => new THREE.Color(c));
  { const o = K.dummy; for (let i = 0; i < discoN; i++) { const F = FLOORS[i % 2], [q0, q1, r0, r1] = F.in, [f0, , g0] = F.f; o.position.set(f0 + Math.floor(q0 - f0 + 1 + rnd() * (q1 - q0 - 2)) + .5, .011, g0 + Math.floor(r0 - g0 + 1 + rnd() * (r1 - r0 - 2)) + .5); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); disco.setMatrixAt(i, o.matrix); disco.setColorAt(i, DISCO[i % 5]); } disco.computeBoundingSphere(); disco.userData.noMask = true; add(disco); }
  const spotTex = canvasTex(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.7, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  // 鏡球：會轉，灑出一圈光點；光束從鏡球打到地上的彩色光圈
  const facet = canvasTex(256, 128, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const q = rnd(); g.fillStyle = q < .22 ? '#ffffff' : q < .4 ? '#ffd9f0' : q < .55 ? '#bfe9ff' : q < .8 ? '#a7a6d8' : '#6d6aa8'; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = '#3a3566'; g.fillRect(x * 16, y * 16, 16, 1.5); g.fillRect(x * 16, y * 16, 1.5, 16); } });
  const balls = BALLS.map(([x, y, z, hang]) => { const g = new THREE.Group(); g.position.set(x, y, z); const k = kit(); k.ball(.56, C.ink, 0, 0, 0, true); hang ? k.cyl(.03, .03, 9, C.ink, 0, 4.9, 0, false, 6) : k.cyl(.12, .2, .2, C.gold, 0, -.58, 0, true, 14); if (hang) k.cyl(.13, .13, .16, C.gold, 0, .58, 0, true, 14); piece(g, k.done());
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.575, 32, 16), K.env ? new THREE.MeshStandardMaterial({map:facet, metalness:.95, roughness:.12, envMap:K.env, envMapIntensity:1.25, flatShading:true}) : new THREE.MeshBasicMaterial({map:facet})); g.add(ball); g.traverse(o => { o.userData.noShift = true; }); add(g);
    const dots = new THREE.Mesh(mergeGeometries(Array.from({length:small ? 60 : 96}, (_, i) => { const a = i * 2.4, d = 1.6 + Math.sqrt(i) * 1.05; return new THREE.PlaneGeometry(.1 + d * .007, .1 + d * .007).rotateY(0).rotateX(-Math.PI / 2).rotateY(a).translate(Math.cos(a) * d, 0, Math.sin(a) * d); })), new THREE.MeshBasicMaterial({color:0xfff4d8, transparent:true, opacity:.5, depthWrite:false, toneMapped:false})); dots.position.set(x, .024, z); dots.userData.noMask = true; add(dots); return {x, y, z, ball, dots}; });
  const lampAt = [], beamGeo = far => { const g = new THREE.CylinderGeometry(far, .06, 1, 20, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 1; a[i * 4 + 3] = g.attributes.position.getZ(i) > .5 ? .12 : 1; } g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; };
  // 光束：邊緣柔化、越遠越淡
  const beamMat = (color, opacity) => Object.assign(new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)}, o:{value:opacity}}, transparent:true, side:THREE.DoubleSide, depthWrite:false,
    vertexShader:'attribute vec4 color; varying float vA; varying vec3 vN, vV; void main(){ vA = color.a; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader:'uniform vec3 c; uniform float o; varying float vA; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c, o * vA * smoothstep(0.0, .75, f)); }'}), {opacity});
  const beam1 = beamGeo(1);
  const beam = (color, o) => { const m = new THREE.Mesh(beam1, beamMat(color, o)); m.onBeforeRender = () => { m.material.uniforms.o.value = m.material.opacity; }; m.userData.noMask = m.userData.noShift = true; m.renderOrder = 3; add(m); return m; };
  // DJ 台燈光秀：點了 DJ 台才出現，四種輪流；互動代號 dj 的 v＝第幾首＋100×從哪一種開始，所以每個人看到同一種
  const DJB = small ? 6 : 8, djBeams = still ? [] : Array.from({length:DJB}, (_, i) => { const m = beam(DISCO[i % 5], .5); m.visible = false; return m; });
  const djTiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(.94, .94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:glassTile, transparent:true, opacity:.85, depthWrite:false, toneMapped:false}), 80); djTiles.frustumCulled = false; djTiles.userData.noMask = true; djTiles.visible = false; add(djTiles);
  const djRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({transparent:true, depthWrite:false, toneMapped:false})); m.userData.noMask = true; m.visible = false; m.renderOrder = 2; add(m); return m; });
  const djStars = still ? null : new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent:true, depthWrite:false, toneMapped:false}), small ? 50 : 90);
  if (djStars) { djStars.frustumCulled = false; djStars.userData.noMask = true; djStars.visible = false; djStars.renderOrder = 3; add(djStars); }
  let djFor = null, djCells = [], djTick = -1, djSpark = 0; const djCol = new THREE.Color();
  function djShow(ms){
    const p = parties.find(q => ms < q.until); if (!p) { if (djFor) { djFor = null; for (const m of [...djBeams, ...djRings, djTiles, djStars]) if (m) m.visible = false; } return; }
    const cx = p.x - .3, cz = p.z + 3.2, o = K.dummy, T = (ms - p.from) / 1000, kind = (p.style + Math.floor((ms - p.from) / DJ_SHOW_MS)) % DJ_SHOWS.length;
    if (djFor !== p) { djFor = p; djTick = -1; djCells = []; const {f:[f0, , g0], in:[q0, q1, r0, r1]} = FLOORS[p.f]; for (let i = -5; i <= 5; i++) for (let j = -4; j <= 5; j++) { const x = f0 + Math.floor(cx - f0) + i + .5, z = g0 + Math.floor(cz - g0) + j + .5, d = Math.hypot(x - cx, z - cz); if (d < 4.7 && x > q0 && x < q1 && z > r0 && z < r1 && djCells.length < 80) { o.position.set(x, .0162, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); djTiles.setMatrixAt(djCells.length, o.matrix); djCells.push({x, z, d, a:Math.atan2(z - cz, x - cx), i, j}); } } djTiles.count = djCells.length; djTiles.instanceMatrix.needsUpdate = true; djTiles.visible = true; }
    const tick = still ? kind : Math.floor(T * 2.1) + kind * 1000;   // 每秒約換兩次色，不做高頻閃爍
    if (tick !== djTick) { djTick = tick; const b = still ? 0 : Math.floor(T * 2.1); djCells.forEach((c, i) => { const n = kind === 0 ? c.i + b : kind === 1 ? Math.floor(c.d) - b : kind === 2 ? Math.floor((c.a / 6.2832 + 1) * 5 + c.d * .5) - b : (c.i + c.j & 1) * 2 + b; djTiles.setColorAt(i, djCol.copy(DISCO[(n % 5 + 5) % 5])); }); djTiles.instanceColor.needsUpdate = true; }
    if (still) return;
    const fade = Math.min(1, T * 2, (p.until - ms) / 800);
    djBeams.forEach((m, i) => { const a = i / DJB * 6.2832, u = m.material; m.visible = true; u.uniforms.c.value.copy(DISCO[(i + kind) % 5]);
      if (kind === 0) { const w = (i / (DJB - 1) - .5) * 2; m.position.set(p.x, 1.35, p.z + .2); m.lookAt(cx + w * 5.5 + Math.sin(T * 1.5) * 1.6, .05 + (i % 2) * 2.6, cz + 1.8 + Math.sin(T * 1.1 + i) * 1.2); m.scale.set(.42, .42, 7.5); u.opacity = .85; }
      else if (kind === 1) { m.position.set(cx + Math.cos(a) * 4, .05, cz + Math.sin(a) * 3.6); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(.6, .6, 4.2); u.opacity = .4 + .4 * Math.sin(T * 3 - i * .8); }
      else if (kind === 2) { m.position.set(cx, 5.2, cz); m.lookAt(cx + Math.cos(a + T * .9) * 4, .02, cz + Math.sin(a + T * .9) * 3.8); m.scale.set(.7, .7, 6.4); u.opacity = .7; }
      else { m.position.set(cx + (i % 2 ? 3.9 : -3.9), .05, cz - 2 + Math.floor(i / 2) * 4.6 / (DJB / 2 - 1)); m.lookAt(cx + (i % 2 ? 1 : -1) * (1.5 + Math.sin(T * 1.7 + i) * 2), 6, cz); m.scale.set(.5, .5, 5.5); u.opacity = .65; }
      u.opacity *= fade; });
    djRings.forEach((m, i) => { m.visible = kind === 1; const q = (T * .55 + i / 3) % 1, s = .5 + q * 4.6; m.position.set(cx, .03 + i * .002, cz); m.scale.set(s, 1, s); m.material.opacity = (1 - q) * fade; m.material.color.copy(DISCO[(i * 2 + 1) % 5]); });
    djStars.visible = kind === 2 || kind === 0; if (djStars.visible) { const n = djStars.count; for (let i = 0; i < n; i++) { const h = i / n, a = i * 2.4 + T * (1.6 - h), r = kind === 2 ? .8 + h * 3.6 : 1 + (i * 7 % 10) * .4, tw = .6 + .4 * Math.sin(T * 3 + i * 1.7); o.position.set(cx + Math.cos(a) * r, kind === 2 ? .3 + ((h * 5 + T * .35) % 1) * 3.6 : .5 + ((i * .618 + T * .16) % 1) * 3.4, cz + Math.sin(a) * r * .9); o.rotation.set(-.6, 0, 0); o.scale.setScalar((kind === 2 ? .42 : .26) * tw * fade + .001); o.updateMatrix(); djStars.setMatrixAt(i, o.matrix); djStars.setColorAt(i, djCol.copy(DISCO[i % 5]).lerp(HALF, .35)); } djStars.instanceMatrix.needsUpdate = djStars.instanceColor.needsUpdate = true; }
    if (kind === 3 && ms > djSpark) { djSpark = ms + 110; for (const [dx, dz] of [[-3.6, -1.2], [3.6, -1.2], [-3.6, 2.4], [3.6, 2.4]]) sky.burst(cx + dx, .3, cz + dz, [C.gold, C.pink, C.cyan][Math.floor(T) % 3], {n:small ? 6 : 12, speed:1.1, up:7, life:1.1}); }
  }
  const HALF = new THREE.Color(0xffffff);
  // 露台探照燈：往夜空掃
  const searches = FLOORS.flatMap(({f:[x0, x1, z0, z1]}, f) => [[x0 - 5, z0 - 5], [(x0 + x1) / 2 - 9.6, z0 - 5.4], [(x0 + x1) / 2 + 9.6, z0 - 5.4], [x1 + 5, z0 - 5], [x0 - 5.4, (z0 + z1) / 2], [x1 + 5.4, (z0 + z1) / 2]].map(([x, z], i) => { lampAt.push([x, 0, z, 1]); const m = beam(DISCO[(i + f) % 5], .34); m.position.set(x, .55, z); m.scale.set(1.5, 1.5, 13); return {m, i:i + f * 2}; }));
  { const k = kit(); k.cyl(.34, .42, .24, C.ink, 0, .12, 0); k.cyl(.36, .26, .34, C.gold, 0, .4, 0, true, 18); k.cyl(.28, .28, .03, 0xfff6d8, 0, .58, 0, false, 18); scatter(k.done(), lampAt); }
  // 燈泡：本體＋光暈；每 0.1 秒更新一次亮度
  const ledMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({toneMapped:false}), LED.length), HALO = new THREE.Color(0xffa940);
  { const o = K.dummy, col = new THREE.Color(0xffffff); LED.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.rad); o.updateMatrix(); ledMesh.setMatrixAt(i, o.matrix); ledMesh.setColorAt(i, col); }); ledMesh.computeBoundingSphere(); ledMesh.userData.noMask = true; add(ledMesh); }
  const haloTex = canvasTex(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.3, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const haloMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:haloTex, transparent:true, opacity:.55, depthWrite:false, toneMapped:false}), LED.length);
  { const o = K.dummy; LED.forEach((b, i) => { o.position.set(b.x, b.y, b.z + b.rad * .6); if (b.g > 5) { o.position.set(b.x, .1, b.z); o.rotation.set(-Math.PI / 2, 0, 0); } else o.rotation.set(-.35, 0, 0); o.scale.setScalar(b.rad * 5.5); o.updateMatrix(); haloMesh.setMatrixAt(i, o.matrix); haloMesh.setColorAt(i, new THREE.Color(C.gold)); }); haloMesh.computeBoundingSphere(); haloMesh.userData.noMask = true; haloMesh.renderOrder = 2; add(haloMesh); }
  let ledTick = -1; const ledCol = new THREE.Color(), WARM = new THREE.Color(0xffe39a), TINT = [0xffdc7a, 0xff9ccb, 0x8fe6ff, 0xffdc7a].map(c => new THREE.Color(c)), DIM = new THREE.Color(0xe09a48);
  function twinkle(ms, show, lit){ const tick = still ? 0 : Math.floor(ms / 100); if (tick === ledTick && !still) return; if (still && ledTick === lit.join() + show) return; ledTick = still ? lit.join() + show : tick; for (const q of steps) q.on = people().some(c => c.holder.visible && c.ride == null && Math.abs(c.holder.position.x - q.x) < .75 && Math.abs(c.holder.position.z - q.z) < 1.15);
    LED.forEach((b, i) => { const off = b.g < 4 && !lit[b.g], run = still ? 1 : b.g === 5 ? ((b.i - tick) % 4 + 4) % 4 === 0 ? 1.35 : .5 : .85 + .45 * Math.sin(tick * .55 - b.i * .7);
      if ((show || b.g > 5 && steps[b.g - 6].on) && !still) ledCol.setHSL(((b.i * .055 - tick * .035) % 1 + 1) % 1, 1, .66).multiplyScalar(b.g === 5 ? run : 1.15); else if (off) ledCol.copy(DIM).multiplyScalar(still ? .9 : .75 + .35 * Math.sin(tick * .16 - b.i * .35)); else ledCol.copy(b.g === 5 ? DISCO[b.i % 5] : b.c ? TINT[b.c - 1] : WARM).multiplyScalar(run);
      ledMesh.setColorAt(i, ledCol); haloMesh.setColorAt(i, show || off ? ledCol : ledCol.multiply(HALO)); }); ledMesh.instanceColor.needsUpdate = haloMesh.instanceColor.needsUpdate = true; haloMesh.material.opacity = show ? .8 : .55; }
  const spots = still ? [] : FLOORS.flatMap((F, f) => [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:spotTex, color:DISCO[i], transparent:true, opacity:.3, depthWrite:false})); m.position.y = .018 + i * .001; m.userData.noMask = true; add(m); return {m, F, i:i + f * 5, home:balls[f * 2 + i % 2], ray:beam(DISCO[i], .2)}; }));
  // 踩磚變色：有人走過、跑過的那一格亮起來，離開後 0.9 秒內縮回去變回原色。依人物位置在各自畫面上算，位置本來就同步，所以每個人都看得到
  const treadN = small ? 160 : 320, treadMat = new THREE.MeshBasicMaterial({map:glassTile, transparent:true, depthWrite:false, toneMapped:false}), tread = new THREE.InstancedMesh(new THREE.PlaneGeometry(.95, .95).rotateX(-Math.PI / 2), treadMat, treadN), TREAD = [C.gold, C.pink, C.cyan, C.mint, 0xff8a3c, 0xfff1a8].map(c => new THREE.Color(c)), treadOn = new Map(), treadLast = new WeakMap(), TREAD_MS = 900;
  tread.frustumCulled = false; tread.userData.noMask = true; tread.count = 0; add(tread);
  function step(x, z, ms){ const f = x > FX4 * U - 6 ? 1 : 0, {f:[f0, , g0], in:[q0, q1, r0, r1]} = FLOORS[f]; if (x < q0 || x > q1 || z < r0 || z > r1) return; const i = Math.floor(x - f0), j = Math.floor(z - g0), key = f * 1e6 + i * 1000 + j, t = treadOn.get(key); if (t) t.at = ms; else if (treadOn.size < treadN) treadOn.set(key, {x:f0 + i + .5, z:g0 + j + .5, c:TREAD[(i * 5 + j * 7 + f) % 6 | 0], from:ms, at:ms}); }
  function treads(ms){
    for (const c of people()) { const p = c.holder.position, l = treadLast.get(c); if (!c.holder.visible || c.ride != null || c.sitting) { treadLast.delete(c); continue; }
      const d = l ? Math.hypot(p.x - l.x, p.z - l.z) : 0, n = d < 4 ? Math.ceil(d / .4) : 0; for (let k = 1; k < n; k++) step(l.x + (p.x - l.x) * k / n, l.z + (p.z - l.z) * k / n, ms); for (const ex of [-.32, .32]) for (const ez of [-.32, .32]) step(p.x + ex, p.z + ez, ms); if (l) { l.x = p.x; l.z = p.z; } else treadLast.set(c, {x:p.x, z:p.z}); }
    let i = 0; const o = K.dummy; for (const [key, t] of treadOn) { const out = 1 - (ms - t.at) / TREAD_MS; if (out <= 0) { treadOn.delete(key); continue; } const k = still ? 1 : Math.min(1, (ms - t.from) / 110 + .45) * Math.min(1, out * 1.6); o.position.set(t.x, .0165, t.z); o.rotation.set(0, 0, 0); o.scale.set(k, 1, k); o.updateMatrix(); tread.setMatrixAt(i, o.matrix); tread.setColorAt(i++, t.c); }
    tread.count = i; tread.instanceMatrix.needsUpdate = true; if (tread.instanceColor) tread.instanceColor.needsUpdate = true;
  }
  let discoTick = -1, partyTick = -1, fallAt = 0, partyNo = 0;
  const partyOn = t => { const p = t % PARTY_GAP_MS; return p < PARTY_MS ? p : -1; };
  function celebrate(ms, t, center){
    const s = sign(t), on = partyOn(t) >= 0 || ms < glowUntil || inShow(t) || (s.done > 0 && t < s.done + SIGN_SHOW_MS) || parties.some(p => ms < p.until), tick = Math.floor(t / (on ? 700 : 1600)); twinkle(ms, on, s.lit); djShow(ms);
    if (!still) { for (const b of balls) { b.ball.rotation.y = t / 1400 % 6.2832; b.dots.rotation.y = -(t / 5200 % 6.2832); b.dots.material.opacity = on ? .85 : .45; } for (const {m, i} of searches) { m.rotation.set(-1.15 + Math.sin(t / 2600 + i * 1.7) * .3, Math.sin(t / 3700 + i * 2.3) * .7, 0, 'YXZ'); m.material.opacity = on ? .6 : .34; } }
    if (!still && tick !== discoTick) { discoTick = tick; for (let i = 0; i < discoN; i++) disco.setColorAt(i, discoCol.copy(DISCO[(i * 7 + tick) % 5])); disco.instanceColor.needsUpdate = true; } disco.material.opacity = on ? .72 : .5;
    const w = t / 3000; for (const {m, F, i, home, ray} of spots) { const [q0, q1, r0, r1] = F.in; m.position.x = Math.max(q0 + 2, Math.min(q1 - 2, home.x + Math.sin(w + i * 1.9) * 8.5)); m.position.z = Math.max(r0 + 2, Math.min(r1 - 2, home.z + Math.sin(w * .73 + i * 2.7) * 7)); m.material.opacity = on ? .5 : .28;
      ray.position.set(home.x, home.y, home.z); ray.lookAt(m.position.x, .02, m.position.z); ray.scale.set(1.5, 1.5, ray.position.distanceTo(m.position)); ray.material.opacity = on ? .42 : .2; }
    if (!still && ms - fallAt > (on ? 110 : 420)) { fallAt = ms; pop(center.x + (Math.random() - .5) * 20, 6.5, center.z + (Math.random() - .5) * 15, on ? 3 : 1, {speed:.6, up:.1}); }
    if (partyOn(t) >= 0 && !still) { const beat = Math.floor(t / 960); if (beat !== partyTick) { partyTick = beat; const until = ms + 1500; for (const c of near(center.x, center.z, 16)) if (!dance(c, until) && beat % 2) hop(c); } }
    const n = Math.floor(t / PARTY_GAP_MS); if (partyOn(t) >= 0 && n !== partyNo && !embed) { partyNo = n; quote('🥳 派對時刻！大家一起跳 25 秒'); }
  }
  const bulbs_ = bulbs.done();
  K.moveWalkers(now() / 1000, []);
  const ride = []; [...balloons, ...bottles].forEach((b, i) => { ride[NYE_RIDE + i] = b; });
  return {update, remote, theme, picks, sleighs:ride, pop, screenKey, drawScreen, sign, routes:{5:WALK5, 4:WALK4}};
}
