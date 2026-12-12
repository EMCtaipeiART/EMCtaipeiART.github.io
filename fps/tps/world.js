// 三層樓的場景（黑線框卡通風）：整層的家具併成一個網格，碰撞用 AABB。
import { G, Part, Decals, toonMaterial, label } from '../kit.js?v=10';
import { ARENA } from './config.js';
const T = window.THREE;
const H = Math.PI / 2;
const DARK = 0x39425a, METAL = 0xc3cddd, WOOD = 0xc98d52, WHITE = 0xfffdf6;

function floorTex(kind, dark) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const S = 512;
  if (kind === 'cubicle') {   // 綠色地毯＋淡格線
    g.fillStyle = dark ? '#2f6b4f' : '#9fd3b4'; g.fillRect(0, 0, S, S);
    g.globalAlpha = .18; for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? '#000' : '#fff'; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
    g.globalAlpha = .35; g.strokeStyle = dark ? '#4f9a74' : '#7fbf9a'; g.lineWidth = 4; g.strokeRect(0, 0, S, S);
  } else if (kind === 'canteen') {   // 暖色磁磚
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? (dark ? '#8a5a36' : '#f2c89a') : (dark ? '#6e4428' : '#e8b27c'); g.fillRect(x * 128, y * 128, 128, 128); }
    g.strokeStyle = dark ? '#3a2214' : '#c98d52'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
  } else {   // 大理石
    g.fillStyle = dark ? '#5a6a86' : '#eef2f8'; g.fillRect(0, 0, S, S);
    g.globalAlpha = .25; g.strokeStyle = dark ? '#8fa0c0' : '#b8c3d4'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); let x = Math.random() * S, y = Math.random() * S; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 120; y += Math.random() * 90; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = .6; g.lineWidth = 5; g.strokeRect(0, 0, S, S);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(ARENA / 2, ARENA / 2); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace;
  return t;
}

/** 建立一層樓。回傳 { group, boxes, doors, dispose } */
export function buildFloor(kind, dark) {
  const group = new T.Group(), boxes = [], P = new Part(.03), D = new Decals(1024);
  const box = (x, z, w, d, h, color, o = {}) => {
    P.add(G.box(w, h, d, o.r ?? .05), color, { p: [x, (o.y || 0) + h / 2, z] });
    if (o.solid !== false) boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: (o.y || 0) + h, tall: h > 2 });
  };
  const A = ARENA;
  // 地板
  const floor = new T.Mesh(new T.PlaneGeometry(A * 2 + 8, A * 2 + 8), new T.MeshLambertMaterial({ map: floorTex(kind, dark) }));
  floor.rotation.x = -H; group.add(floor);
  // 外牆（矮一點，第三人稱鏡頭才看得到場內）＋踢腳板＋窗
  const wallC = kind === 'canteen' ? 0xf6e2c4 : kind === 'lobby' ? 0xdfe6f2 : 0xe4f2e8, trim = kind === 'canteen' ? 0xc98d52 : kind === 'lobby' ? 0x8d99b3 : 0x4f9a74;
  for (const [x, z, w, d] of [[0, -A - .4, A * 2 + 1.6, .8], [0, A + .4, A * 2 + 1.6, .8], [-A - .4, 0, .8, A * 2], [A + .4, 0, .8, A * 2]]) {
    P.add(G.box(w, 2.4, d, .05), wallC, { p: [x, 1.2, z] });
    P.add(G.box(w + .02, .25, d + .06, .03), trim, { p: [x, .125, z] });
    P.add(G.box(w + .04, .12, d + .1, .03), trim, { p: [x, 2.42, z] });
  }
  // 門（怪物出生點）
  const doors = [];
  for (const [x, z, r] of [[0, -A, 0], [0, A, 0], [-A, 0, H], [A, 0, H], [-A * .6, -A, 0], [A * .6, A, 0], [-A, A * .6, H], [A, -A * .6, H]]) {
    const w = 2.4, inX = Math.abs(x) >= A - .01;
    P.add(G.box(inX ? .9 : w, 2.2, inX ? w : .9, .04), 0x2b2f3a, { p: [x * 1.005, 1.1, z * 1.005] });
    P.add(G.box(inX ? .95 : w + .3, .2, inX ? w + .3 : .95, .03), 0xffd166, { p: [x * 1.005, 2.25, z * 1.005] });
    doors.push([x * .94, z * .94]);
  }
  // 各樓層家具
  if (kind === 'cubicle') {
    const cluster = (cx, cz) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = cx + sx * 1.6, z = cz + sz * 1.3;
        box(x, z, 2.8, 1.3, .75, WOOD, { solid: false });
        P.add(G.box(.5, .34, .05, .02), 0x2b2f3a, { p: [x, 1.02, z - sz * .3] });
        P.add(G.box(.44, .28, .02, .01), 0x7fe3ff, { p: [x, 1.02, z - sz * .27 + .005 * sz], edge: 0 });
      }
      boxes.push({ x0: cx - 3, x1: cx + 3, z0: cz - 1.95, z1: cz + 1.95, h: .75 });
      box(cx, cz, 6.2, .1, 1.45, 0x86bfa0, { solid: false });   // 中間隔板
      box(cx, cz, .1, 3.9, 1.45, 0x86bfa0, { solid: false });
      P.add(G.box(6.24, .06, .14, .02), 0x2f6b4f, { p: [cx, 1.46, cz] });
    };
    for (const [x, z] of [[-10, -9], [10, -9], [-10, 9], [10, 9], [0, 0]]) cluster(x, z);
    for (const [x, z] of [[-6, -15], [6, 15], [-15, 4], [15, -4]]) { box(x, z, 1.4, 1.4, 3.2, 0xeef6f0); P.add(G.box(1.5, .3, 1.5, .04), 0x4f9a74, { p: [x, 3, z] }); }
    for (const [x, z] of [[-18, -18], [18, 18], [18, -18], [-18, 18]]) { box(x, z, 1.1, .7, 1.6, 0x9aa6b8); }   // 影印機旁的櫃子
    for (const [x, z] of [[-4, 17], [4, -17]]) { P.add(G.cyl(.4, .32, .6, 14), 0xd8763a, { p: [x, .3, z] }); P.add(G.ball(.7, .9, .7), 0x3fb35a, { p: [x, 1.2, z] }); boxes.push({ x0: x - .45, x1: x + .45, z0: z - .45, z1: z + .45, h: .6 }); }
  } else if (kind === 'canteen') {
    for (const z of [-11, -4, 4, 11]) for (const x of [-11, 0, 11]) {
      box(x, z, 5.2, 1.4, .78, WOOD);
      for (const s of [-1, 1]) P.add(G.box(4.8, .44, .45, .05), 0xe8832f, { p: [x, .22, z + s * 1.05] });
      for (let i = 0; i < 3; i++) { P.add(G.cyl(.18, .14, .1, 12), WHITE, { p: [x - 1.6 + i * 1.6, .83, z + (i % 2 ? .25 : -.25)] }); P.add(G.ball(.12, .07, .12), [0xffd166, 0x5fe08a, 0xff8a3d][i], { p: [x - 1.6 + i * 1.6, .9, z + (i % 2 ? .25 : -.25)], edge: .012 }); }
    }
    box(0, -A + 1.6, 14, 1.4, 1.05, 0xb8c3d4);   // 餐檯
    P.add(G.box(14.2, .1, 1.6, .03), 0x8d99b3, { p: [0, 1.1, -A + 1.6] });
    for (let i = 0; i < 6; i++) P.add(G.box(1.8, .2, .9, .05), [0xffd166, 0xff8a3d, 0x5fe08a, 0xe8323f, 0xffffff, 0x7fe3ff][i], { p: [-5.5 + i * 2.2, 1.2, -A + 1.6] });
    for (const x of [-17, -15, 15, 17]) { box(x, A - 1.2, 1.6, 1.1, 2.4, x < 0 ? 0xe8323f : 0x3fa7ff); P.add(G.box(1.1, 1.2, .05, .03), 0xdff4ff, { p: [x, 1.5, A - 1.77] }); }
  } else {
    box(0, -12, 9, 2, 1.15, 0xffffff);   // 接待櫃檯
    P.add(G.box(9.2, .12, 2.2, .04), 0x3fa7ff, { p: [0, 1.2, -12] });
    D.add(3.2, .5, (g, W, Hh) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh); label(g, 'EMC 接待處', W / 2, Hh / 2, Hh * .62, '#1c5aa0', { max: W * .9 }); }, { p: [0, .62, -10.99], res: 260 });
    for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6], [-16, -14], [16, -14], [-16, 14], [16, 14]]) { P.add(G.cyl(.75, .75, 3.6, 20), 0xf4f6fb, { p: [x, 1.8, z] }); P.add(G.cyl(.95, .95, .25, 20), 0x8d99b3, { p: [x, .12, z] }); boxes.push({ x0: x - .75, x1: x + .75, z0: z - .75, z1: z + .75, h: 3.6, tall: true }); }
    for (const [x, z, r] of [[-5, 8, 0], [5, 8, 0], [0, 15, H]]) { const w = r ? 1.1 : 3.4, d = r ? 3.4 : 1.1; box(x, z, w, d, .5, 0x3fa7ff); P.add(G.box(r ? .3 : w, .8, r ? d : .3, .08), 0x2f7fd0, { p: [x + (r ? -.4 : 0), .8, z + (r ? 0 : .4)] }); }
    for (const [x, z] of [[-19, 0], [19, 0], [0, 19.5], [-12, 19], [12, 19]]) { P.add(G.cyl(.55, .42, .8, 14), 0xffffff, { p: [x, .4, z] }); P.add(G.ball(.9, 1.2, .9), 0x3fb35a, { p: [x, 1.6, z] }); boxes.push({ x0: x - .6, x1: x + .6, z0: z - .6, z1: z + .6, h: .8 }); }
  }
  const mat = toonMaterial();
  group.add(new T.Mesh(P.geometry(), mat));
  if (!D.empty) { const d = D.build(); group.add(new T.Mesh(d.geometry, new T.MeshBasicMaterial({ map: d.map, transparent: true, alphaTest: .3 }))); }
  return { group, boxes, doors, dispose() { group.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); } };
}

/** 圓形和 AABB 的推擠：回傳修正後的 [x, z] */
export function collide(x, z, r, boxes, y = 0) {
  for (const b of boxes) {
    if (y > b.h - .05) continue;   // 跳得夠高就越過矮家具
    const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; x += dx * k; z += dz * k; }
    else { const l = x - b.x0, rr = b.x1 - x, f = z - b.z0, bk = b.z1 - z, m = Math.min(l, rr, f, bk); if (m === l) x = b.x0 - r; else if (m === rr) x = b.x1 + r; else if (m === f) z = b.z0 - r; else z = b.z1 + r; }
  }
  const lim = ARENA - r;
  return [Math.max(-lim, Math.min(lim, x)), Math.max(-lim, Math.min(lim, z))];
}
/** 線段有沒有被高的柱子擋住（子彈、視線） */
export function blocked(x0, z0, x1, z1, boxes) {
  for (const b of boxes) {
    if (!b.tall) continue;
    let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const [p, d, lo, hi] of [[x0, dx, b.x0, b.x1], [z0, dz, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
      let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) break;
    }
    if (t0 <= t1 && t0 <= 1) return true;
  }
  return false;
}
