// 三層樓的場景（寫實版）：Higgsfield 生成的材質貼圖（地毯、大理石、水磨石、橡木、牆面、隔板布、天花板、窗外城市）
// ＋ PBR 材質。同一種材質的零件併成一個網格；碰撞用 AABB（和舊版完全一樣，玩法不變）。
// 天花板只朝下顯示：鏡頭拉高到天花板上方時會自動看穿。
import { G, Decals, label } from '../kit.js?v=10';
import { mergeGeometries } from '../../character-studio/vendor/BufferGeometryUtils.js';
import { ARENA } from './config.js';
import { gfxLevel } from './gfx-level.js';
import { placeProps, hasModel } from './props.js?v=3';
const T = window.THREE;
const H = Math.PI / 2;
export const WALL_H = 5.2;
const LOW = gfxLevel() === 'low';

// ───────── 貼圖 ─────────
const loader = new T.TextureLoader(), texCache = new Map();
function tex(name, srgb = true) {
  const key = name;
  if (!texCache.has(key)) {
    const t = loader.load(new URL(`./tex/${name}.jpg?v=1`, import.meta.url).href);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    texCache.set(key, t);
  }
  return texCache.get(key);
}
/** 材質：s＝貼圖一格代表幾公尺（planar UV 用） */
function mat(o) {
  const { map, nmap, ns = .6, s = 1, ...rest } = o;
  const p = { ...rest };
  if (map) p.map = tex(map);
  let m;
  if (LOW) { delete p.roughness; delete p.metalness; delete p.envMapIntensity; m = new T.MeshLambertMaterial(p); }
  else { if (nmap) { p.normalMap = tex(nmap, false); p.normalScale = new T.Vector2(ns, ns); } m = new T.MeshStandardMaterial(p); }
  m.userData.s = s;
  return m;
}
function makeMats(kind) {
  const wallTint = kind === 'canteen' ? 0xf7ebdb : kind === 'lobby' ? 0xf1f3f7 : 0xeef3ee;
  return {
    carpet: mat({ map: 'carpet', nmap: 'carpet_n', ns: .9, s: 2.4, color: 0xd9dfdb, roughness: .97 }),
    marble: mat({ map: 'marble', nmap: 'marble_n', ns: .25, s: 3.2, color: 0xdfe1e6, roughness: .16, metalness: 0, envMapIntensity: 1.2 }),
    terrazzo: mat({ map: 'terrazzo', nmap: 'terrazzo_n', ns: .3, s: 2.4, color: 0xd9c8b4, roughness: .42 }),
    wall: mat({ map: 'plaster', nmap: 'plaster_n', ns: .5, s: 2, color: wallTint, roughness: .92 }),
    oak: mat({ map: 'oak', nmap: 'oak_n', ns: .35, s: 1.6, roughness: .48 }),
    fabric: mat({ map: 'fabric', nmap: 'fabric_n', ns: 1, s: .9, roughness: 1 }),
    ceiling: mat({ map: 'ceiling', nmap: 'ceiling_n', ns: .4, s: 1.2, color: 0xc9cbcf, roughness: .95, side: T.FrontSide }),
    white: mat({ color: 0xf1f1ee, roughness: .32, metalness: .35 }),
    lacquer: mat({ color: 0xfafafa, roughness: .22, metalness: 0 }),
    alu: mat({ color: 0xc9ced6, roughness: .28, metalness: .9 }),
    chrome: mat({ color: 0xe6e8ec, roughness: .1, metalness: 1 }),
    dark: mat({ color: 0x24272d, roughness: .42, metalness: .55 }),
    plastic: mat({ color: 0x1a1c21, roughness: .35, metalness: 0 }),
    screen: mat({ color: 0x0b1220, emissive: 0x58b8ff, emissiveIntensity: LOW ? .5 : 1.6, roughness: .15 }),
    lamp: mat({ color: 0xffffff, emissive: 0xfff3df, emissiveIntensity: LOW ? .6 : 3.2, roughness: .5 }),
    gold: mat({ color: 0xffc14d, emissive: 0xffb02e, emissiveIntensity: LOW ? .4 : 3, roughness: .4 }),
    glass: mat({ color: 0x9fd8ff, emissive: 0x9fd8ff, emissiveIntensity: LOW ? .2 : .55, roughness: .05, metalness: .2 }),
    leaf: mat({ color: 0x2f7a3c, roughness: .65 }),
    pot: mat({ color: 0x33363b, roughness: .55 }),
    ceramic: mat({ color: 0xfbfaf6, roughness: .25 }),
    navy: mat({ color: 0x24365e, roughness: .9 }),
    orange: mat({ color: 0xd8662c, roughness: .85 }),
    redBody: mat({ color: 0xc4202a, roughness: .25, metalness: .3 }),
    blueBody: mat({ color: 0x1f6fd0, roughness: .25, metalness: .3 }),
  };
}

// ───────── 依材質收集零件、套 planar UV、合併 ─────────
class Builder {
  constructor(M) { this.M = M; this.list = new Map(); }
  add(key, geo, p = [0, 0, 0], r = [0, 0, 0], s) {
    const g = geo.index ? geo : geo;   // 原生幾何都有 index
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...(s || [1, 1, 1]))));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    planarUV(g, this.M[key].userData.s || 1);
    if (!this.list.has(key)) this.list.set(key, []);
    this.list.get(key).push(g.index ? g.toNonIndexed() : g);
    return this;
  }
  box(key, x, y, z, w, h, d, o = {}) { return this.add(key, G.box(w, h, d, o.r ?? .015), [x, y, z], o.rot); }
  build(group, opts = {}) {
    for (const [key, geos] of this.list) {
      const geo = mergeGeometries(geos); geos.forEach(g => g.dispose());
      const m = new T.Mesh(geo, this.M[key]);
      m.castShadow = !opts.noCast?.includes(key); m.receiveShadow = true;
      group.add(m);
    }
  }
}
function planarUV(g, s) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (ay >= ax && ay >= az) U.setXY(i, x / s, z / s);
    else if (ax >= az) U.setXY(i, z / s, y / s);
    else U.setXY(i, x / s, y / s);
  }
  U.needsUpdate = true;
}

/** 建立一層樓。回傳 { group, boxes, doors, dispose } */
export function buildFloor(kind) {
  const group = new T.Group(), boxes = [], M = makeMats(kind), B = new Builder(M), D = new Decals(1024);
  const A = ARENA, WH = WALL_H;
  const solid = (x, z, w, d, h, tall) => boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, tall: tall ?? h > 2 });

  // 地板
  const floorKey = kind === 'cubicle' ? 'carpet' : kind === 'canteen' ? 'terrazzo' : 'marble';
  const fg = new T.PlaneGeometry(A * 2 + 8, A * 2 + 8, 1, 1).rotateX(-H);
  planarUV(fg, M[floorKey].userData.s);
  const floor = new T.Mesh(fg, M[floorKey]); floor.receiveShadow = true; group.add(floor);
  // 天花板（只朝下）＋嵌燈
  const cg = new T.PlaneGeometry(A * 2 + 2, A * 2 + 2).rotateX(H); planarUV(cg, M.ceiling.userData.s);
  const ceil = new T.Mesh(cg, M.ceiling); ceil.position.y = WH; group.add(ceil);
  for (let x = -A + 4; x <= A - 4; x += 6) for (let z = -A + 4; z <= A - 4; z += 6) B.box('lamp', x, WH - .03, z, 1.8, .05, .5, { r: .01 });

  // 外牆：腰牆＋落地窗（北牆、西牆看得到窗外城市）＋上緣牆；另外兩面是實牆加踢腳板
  const winWalls = [[0, -A - .4, A * 2 + 1.6, .8, 'z'], [-A - .4, 0, .8, A * 2, 'x']];
  const solidWalls = [[0, A + .4, A * 2 + 1.6, .8], [A + .4, 0, .8, A * 2]];
  for (const [x, z, w, d] of solidWalls) {
    B.box('wall', x, WH / 2, z, w, WH, d, { r: .02 });
    B.box('dark', x, .09, z, w + .02, .18, d + .08, { r: .01 });
  }
  const WIN0 = .85, WIN1 = 4.3;
  for (const [x, z, w, d, ax] of winWalls) {
    B.box('wall', x, WIN0 / 2, z, w, WIN0, d, { r: .02 });
    B.box('wall', x, (WIN1 + WH) / 2, z, w, WH - WIN1, d, { r: .02 });
    B.box('dark', x, .09, z, w + .02, .18, d + .08, { r: .01 });
    B.box('alu', x, WIN0 + .03, z, ax === 'z' ? w : d + .2, .06, ax === 'z' ? d + .2 : w, { r: .01 });
    const len = ax === 'z' ? w : d;
    for (let t = -len / 2; t <= len / 2 + .01; t += 3) {   // 窗框直料
      const mx = ax === 'z' ? x + t : x, mz = ax === 'z' ? z : z + t;
      B.box('alu', mx, (WIN0 + WIN1) / 2, mz, ax === 'z' ? .1 : .3, WIN1 - WIN0, ax === 'z' ? .3 : .1, { r: .01 });
    }
    B.box('alu', x, WIN1 - .04, z, ax === 'z' ? w : d + .2, .08, ax === 'z' ? d + .2 : w, { r: .01 });
  }
  // 窗外城市（Higgsfield 生成的夕陽城市景）
  const sky = tex('skyline'); sky.wrapS = T.ClampToEdgeWrapping;
  const skyMat = new T.MeshBasicMaterial({ map: sky, fog: false, toneMapped: !LOW, color: LOW ? 0xffffff : 0xf2f2f2 });
  for (const [x, z, ry] of [[0, -A - 7, 0], [-A - 7, 0, H]]) {
    const pl = new T.Mesh(new T.PlaneGeometry(64, 27.5), skyMat); pl.position.set(x, 6, z); pl.rotation.y = ry; group.add(pl);
  }

  // 門（怪物出生點）：深色金屬門框＋暗玻璃門＋上方黃色指示燈
  const doors = [];
  for (const [x, z] of [[0, -A], [0, A], [-A, 0], [A, 0], [-A * .6, -A], [A * .6, A], [-A, A * .6], [A, -A * .6]]) {
    const inX = Math.abs(x) >= A - .01, w = 2.4, X = x * 1.005, Z = z * 1.005;
    B.box('dark', X, 1.35, Z, inX ? .95 : w + .3, 2.7, inX ? w + .3 : .95, { r: .03 });
    B.box('plastic', X * .999, 1.25, Z * .999, inX ? 1.0 : w - .1, 2.4, inX ? w - .1 : 1.0, { r: .02 });
    B.box('gold', X, 2.82, Z, inX ? 1.0 : w + .3, .12, inX ? w + .3 : 1.0, { r: .03 });
    doors.push([x * .94, z * .94]);
  }

  // ───────── 各樓層家具（碰撞和舊版一樣）─────────
  const plant = (x, z, s = 1, potKey = 'pot') => {
    if (hasModel('plant')) { solid(x, z, .9 * s, .9 * s, .6 * s); return; }
    B.add(potKey, G.cyl(.4 * s, .32 * s, .7 * s, 20), [x, .35 * s, z]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = (.15 + (i % 3) * .14) * s; B.add('leaf', new T.IcosahedronGeometry(.42 * s, 1), [x + Math.cos(a) * r, (1.05 + (i % 3) * .28) * s, z + Math.sin(a) * r], [a, a * .7, 0], [1, .55, 1]); }
    solid(x, z, .9 * s, .9 * s, .6 * s);
  };
  const monitor = (x, z, face) => {   // face：螢幕朝 +z(1) 或 -z(-1)
    B.box('plastic', x, .79, z, .2, .02, .16);
    B.box('plastic', x, .93, z - face * .03, .04, .28, .04);
    B.box('plastic', x, 1.06, z, .62, .38, .03, { r: .008 });
    B.box('screen', x, 1.065, z + face * .017, .58, .34, .004, { r: .002 });
    B.box('plastic', x - .05, .755, z + face * .3, .44, .02, .14, { r: .006 });
  };
  if (kind === 'cubicle') {
    const cluster = (cx, cz) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = cx + sx * 1.6, z = cz + sz * 1.3;
        if (hasModel('desk')) continue;
        B.box('oak', x, .73, z, 2.8, .04, 1.3, { r: .01 });
        for (const lx of [-1.3, 1.3]) B.box('white', x + lx, .36, z, .06, .7, 1.1, { r: .01 });
        B.box('white', x, .5, z - sz * .55, 2.5, .25, .03, { r: .005 });
        monitor(x + sx * .3, z - sz * .35, sz);
      }
      solid(cx, cz, 6, 3.9, .75);
      B.box('fabric', cx, .78, cz, 6.2, 1.5, .08, { r: .02 });   // 中間隔板
      B.box('fabric', cx, .78, cz, .08, 1.5, 3.9, { r: .02 });
      B.box('alu', cx, 1.55, cz, 6.24, .04, .1, { r: .01 });
      B.box('alu', cx, 1.55, cz, .1, .04, 3.94, { r: .01 });
    };
    for (const [x, z] of [[-10, -9], [10, -9], [-10, 9], [10, 9], [0, 0]]) cluster(x, z);
    for (const [x, z] of [[-6, -15], [6, 15], [-15, 4], [15, -4]]) {   // 結構柱（頂到天花板）
      B.box('wall', x, WH / 2, z, 1.4, WH, 1.4, { r: .03 });
      B.box('dark', x, .09, z, 1.46, .18, 1.46, { r: .01 });
      solid(x, z, 1.4, 1.4, WH, true);
    }
    for (const [x, z] of [[-18, -18], [18, 18], [18, -18], [-18, 18]]) {   // 檔案櫃（有模型時換成影印機＋檔案櫃）
      if (hasModel('copier')) { solid(x, z, 1.1, .7, 1.6); continue; }
      B.box('alu', x, .8, z, 1.1, 1.6, .7, { r: .02 });
      for (let i = 0; i < 4; i++) B.box('chrome', x, .25 + i * .38, z + .36, .3, .03, .03, { r: .01 });
      solid(x, z, 1.1, .7, 1.6);
    }
    for (const [x, z] of [[-4, 17], [4, -17]]) plant(x, z);
  } else if (kind === 'canteen') {
    for (const z of [-11, -4, 4, 11]) for (const x of [-11, 0, 11]) {
      B.box('oak', x, .76, z, 5.2, .05, 1.4, { r: .015 });
      for (const lx of [-2.2, 2.2]) for (const lz of [-.5, .5]) B.add('chrome', G.cyl(.035, .035, .74, 10), [x + lx, .37, z + lz]);
      for (const s of [-1, 1]) { B.box('orange', x, .44, z + s * 1.05, 4.8, .1, .45, { r: .04 }); for (const lx of [-2, 2]) B.add('chrome', G.cyl(.03, .03, .4, 8), [x + lx, .2, z + s * 1.05]); }
      for (let i = 0; i < 3; i++) {
        const px = x - 1.6 + i * 1.6, pz = z + (i % 2 ? .25 : -.25);
        B.add('ceramic', G.cyl(.2, .15, .04, 20), [px, .8, pz]);
        B.add(['gold', 'leaf', 'orange'][i], new T.SphereGeometry(.1, 12, 8), [px, .85, pz], [0, 0, 0], [1, .55, 1]);
      }
      solid(x, z, 5.2, 1.4, .78);
    }
    B.box('dark', 0, .5, -A + 1.6, 14, 1, 1.4, { r: .02 });   // 餐檯
    B.box('marble', 0, 1.04, -A + 1.6, 14.2, .08, 1.6, { r: .02 });
    B.box('glass', 0, 1.45, -A + 1.4, 13.6, .03, .7, { r: .01, rot: [-.5, 0, 0] });
    for (let i = 0; i < 6; i++) B.box(['gold', 'orange', 'leaf', 'redBody', 'ceramic', 'glass'][i], -5.5 + i * 2.2, 1.13, -A + 1.6, 1.8, .1, .9, { r: .03 });
    solid(0, -A + 1.6, 14, 1.4, 1.05);
    for (const x of [-17, -15, 15, 17]) {   // 販賣機
      const z = A - 1.2, k = x < 0 ? 'redBody' : 'blueBody';
      if (hasModel('vending')) { solid(x, z, 1.6, 1.1, 2.4, true); continue; }
      B.box(k, x, 1.2, z, 1.6, 2.4, 1.1, { r: .04 });
      B.box('glass', x - .15, 1.45, z - .56, 1.05, 1.5, .03, { r: .01 });
      B.box('plastic', x + .55, 1.4, z - .56, .25, .5, .03, { r: .01 });
      solid(x, z, 1.6, 1.1, 2.4, true);
    }
  } else {
    B.box('lacquer', 0, .58, -12, 9, 1.15, 2, { r: .05 });   // 接待櫃檯
    B.box('marble', 0, 1.2, -12, 9.2, .1, 2.2, { r: .03 });
    B.box('glass', 0, .12, -10.98, 8.6, .05, .04, { r: .01 });
    solid(0, -12, 9, 2, 1.15);
    D.add(3.2, .5, (g, W, Hh) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, W, Hh); label(g, 'EMC 接待處', W / 2, Hh / 2, Hh * .62, '#1c3d6e', { max: W * .9 }); }, { p: [0, .66, -10.99], res: 260 });
    for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6], [-16, -14], [16, -14], [-16, 14], [16, 14]]) {
      B.add('marble', G.cyl(.75, .75, WH, 32), [x, WH / 2, z]);
      B.add('chrome', G.cyl(.85, .85, .2, 32), [x, .1, z]);
      solid(x, z, 1.5, 1.5, WH, true);
    }
    for (const [x, z, r] of [[-5, 8, 0], [5, 8, 0], [0, 15, H]]) {   // 沙發
      const w = r ? 1.1 : 3.4, d = r ? 3.4 : 1.1;
      if (hasModel('sofa')) { solid(x, z, w, d, .5); continue; }
      B.box('navy', x, .3, z, w, .36, d, { r: .08 });
      B.box('navy', x + (r ? -.42 : 0), .7, z + (r ? 0 : .42), r ? .26 : w, .6, r ? d : .26, { r: .1 });
      for (const s of [-1, 1]) B.box('navy', x + (r ? 0 : s * (w / 2 - .12)), .55, z + (r ? s * (d / 2 - .12) : 0), r ? w : .24, .4, r ? .24 : d, { r: .08 });
      solid(x, z, w, d, .5);
    }
    for (const [x, z] of [[-19, 0], [19, 0], [0, 19.5], [-12, 19], [12, 19]]) plant(x, z, 1.15, 'ceramic');
  }
  B.build(group, { noCast: ['lamp', 'screen', 'wall', 'gold'] });
  if (!D.empty) { const d = D.build(); d.map.colorSpace = T.SRGBColorSpace; group.add(new T.Mesh(d.geometry, new T.MeshBasicMaterial({ map: d.map, transparent: true, alphaTest: .3 }))); }
  placeProps(kind, group);   // Higgsfield 圖轉 3D 的家具（有模型時才會出現）
  return {
    group, boxes, doors,
    dispose() { group.traverse(o => { if (o.userData.shared) return; o.geometry?.dispose(); o.material?.dispose?.(); }); },
  };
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
