// 七層樓的場景（寫實版；2026-12-12 改成往前推進的道路關長走廊）：Higgsfield 生成的材質貼圖（地毯、大理石、水磨石、橡木、牆面、隔板布、天花板、窗外城市）
// ＋ PBR 材質。同一種材質的零件併成一個網格；碰撞用 AABB（和舊版完全一樣，玩法不變）。
// 天花板只朝下顯示；鏡頭最高只到 ceil（天花板下方），吊牌、吊燈這類垂吊物放在 overhead，鏡頭靠近或擋住人物時淡出。
import { buildDistrict } from './district.js?v=1';
import { G, Decals, label } from '../kit.js?v=10';
import { mergeGeometries } from '../../character-studio/vendor/BufferGeometryUtils.js';
import { ROAD, wallsOf, decksOf, STEP, LOFT } from './config.js?v=6';
import { gfxLevel } from './gfx-level.js';
import { placeProps, hasModel } from './props.js?v=4';
const T = window.THREE;
const H = Math.PI / 2;
export const WALL_H = 5.2;
const LOW = gfxLevel() === 'low';
let BND = { x: ROAD.hw, z0: ROAD.z0, z1: ROAD.z1 };   // 目前樓層的走廊範圍（碰撞夾邊用）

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

/** 建立一層樓（道路關：往 -z 推進的長走廊）。回傳 { group, boxes, doors, gates, bounds, dispose } */
export function buildFloor(kind, floorIdx = 0, alternate = false) {
  const group = new T.Group(), boxes = [], M = makeMats(kind), B = new Builder(M), D = new Decals(1024), places = [];
  // 垂吊物（樓層吊牌、餐廳吊燈、大廳吊環）：每件各自一份可淡出的材質，鏡頭靠近或擋住人物時由 game.js 個別淡出
  const over = [];
  const hangItem = (box, make, dist = q => box.distanceToPoint(q)) => {
    const mats = new Map(), fm = k => { if (!mats.has(k)) { const c = M[k].clone(); c.transparent = true; mats.set(k, c); } return mats.get(k); };
    const b = new Builder(new Proxy({}, { get: (_, k) => fm(k) })), g = new T.Group();
    make(b, mats, g); b.build(g, { noCast: ['trim', 'alu'] }); group.add(g);
    over.push({ box, dist, g, mats: [...mats.values()], fade: 1 });
  };
  const bx = (x0, y0, z0, x1, y1, z1) => new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1));
  const R = ROAD, HW = R.hw, WH = WALL_H, Z1 = R.z1, Z0 = R.z0, L = Z1 - Z0, ZM = (Z1 + Z0) / 2;
  BND = { x: HW, z0: Z0, z1: Z1 };
  const solid = (x, z, w, d, h, tall) => boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, tall: tall ?? h > 2 });
  const inArena = z => (z <= R.mini[0] + 1 && z >= R.mini[1] - 1) || z <= R.boss[0] + 1;
  const WALLS = wallsOf(floorIdx);
  const nearGate = z => R.gates.some(g => Math.abs(z - g) < 4.5) || WALLS.some(w => Math.abs(z - w.z) < 4.5) || z > R.start - 4;
  const DECKS = decksOf(floorIdx), zr = d => [Math.min(d.z0, ...[d.ramp, d.ramp2].filter(Boolean).map(r => r.z0)), Math.max(d.z1, ...[d.ramp, d.ramp2].filter(Boolean).map(r => r.z1))];
  const onDeck = z => DECKS.some(d => { const [a, b] = zr(d); return z > a - 2.5 && z < b + 2.5; });
  const inSpine = z => WALLS.some(w => w.spine && z <= w.spine[0] + 1 && z >= w.spine[1] - 1);

  const pads = [];
  const district = floorIdx >= 3, outdoor = kind === 'roof' || kind === 'works';
  const [accent, skyTint, ceilingTint, title, perk] = [
    [0x34edcf, 0xc4faff, 0x64838c, '03   /   STUDIO', '大絕充能'],
    [0xff9647, 0xffbd86, 0x9b5231, '02   /   FOOD HALL', '恢復生命'],
    [0xffd56a, 0x5063ae, 0x252843, '01   /   ATRIUM', '補充護盾'],
    [0xffd536, 0x777777, 0x323540, 'B1   /   PARKING', '加速帶'],
    [0x34cfff, 0x446688, 0x121e3f, 'B2   /   DATA CORE', '停留充能'],
    [0xff8322, 0xffcf91, 0x63513c, '04   /   WORKS', '彈跳震地'],
    [0xff65ac, 0xfff7ed, 0xffffff, 'RF   /   SKY PARK', '跳躍穿環'],
  ][floorIdx];
  M.ceiling.color.setHex(ceilingTint);
  M.trim = mat({ color: accent, emissive: accent, emissiveIntensity: LOW ? .35 : .85 });
  M.wall.color.setHex([0xaed4da, 0xffd2a2, 0x657299, 0x575965, 0x192a54, 0xab927e, 0x96c2a5][floorIdx]);
  // 地板、天花板、嵌燈
  const floorKey = district ? ({garage:'wall',server:'navy',works:'terrazzo',roof:'oak'})[kind] : kind === 'cubicle' ? 'carpet' : kind === 'canteen' ? 'terrazzo' : 'marble';
  const fg = new T.PlaneGeometry(HW * 2 + 6, L + 6, 1, 1).rotateX(-H); fg.translate(0, 0, ZM);
  planarUV(fg, M[floorKey].userData.s);
  const floor = new T.Mesh(fg, M[floorKey]); floor.receiveShadow = true; group.add(floor);
  if (!outdoor) {
  const cg = new T.PlaneGeometry(HW * 2 + 2, L + 2).rotateX(H); cg.translate(0, 0, ZM); planarUV(cg, M.ceiling.userData.s);
  const ceil = new T.Mesh(cg, M.ceiling); ceil.position.y = WH; group.add(ceil);
  for (let x = -HW + 3; x <= HW - 3; x += 5.3) for (let z = Z1 - 3; z >= Z0 + 2; z -= 6) B.box('lamp', x, WH - .03, z, 1.8, .05, .5, { r: .01 });

  }
  if (!outdoor) {
  // 牆：西邊落地窗看得到城市，東邊實牆；起點與終點是實牆
  for (const [x, z, w, d] of [[HW + .4, ZM, .8, L + 1.6], [0, Z1 + .4, HW * 2 + 1.6, .8], [0, Z0 - .4, HW * 2 + 1.6, .8]]) {
    B.box('wall', x, WH / 2, z, w, WH, d, { r: .02 });
    B.box('dark', x, .09, z, w + .08, .18, d + .02, { r: .01 });
  }
  { const WIN0 = .85, WIN1 = 4.3, x = -HW - .4, z = ZM, d = L + 1.6;
    B.box('wall', x, WIN0 / 2, z, .8, WIN0, d, { r: .02 });
    B.box('wall', x, (WIN1 + WH) / 2, z, .8, WH - WIN1, d, { r: .02 });
    B.box('dark', x, .09, z, .88, .18, d, { r: .01 });
    B.box('alu', x, WIN0 + .03, z, 1, .06, d, { r: .01 });
    for (let t = -d / 2; t <= d / 2 + .01; t += 3) B.box('alu', x, (WIN0 + WIN1) / 2, z + t, .3, WIN1 - WIN0, .1, { r: .01 });
    B.box('alu', x, WIN1 - .04, z, 1, .08, d, { r: .01 });
  }
  }
  const sky = tex('skyline'); sky.wrapS = T.ClampToEdgeWrapping;
  const skyMat = new T.MeshBasicMaterial({ map: sky, fog: false, toneMapped: !LOW, color: skyTint });
  let skyline;
  if (outdoor) {
    // A mirrored panorama follows the camera so the horizon stays distant.
    const geo = new T.CylinderGeometry(95, 95, 66, 96, 12, true);
    const uv = geo.attributes.uv, colors = [];
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j) * 4;
      uv.setX(j, 1 - Math.abs(u % 2 - 1));
      colors.push(1, 1, 1, Math.min(1, (1 - uv.getY(j)) * 4));
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
    Object.assign(skyMat, { side: T.BackSide, transparent: true, depthWrite: false, vertexColors: true });
    skyline = new T.Mesh(geo, skyMat); skyline.renderOrder = -100; group.add(skyline);
  } else if (!district) {
    for (let z = Z1 - 30; z > Z0 - 30; z -= 62) {
      const view = new T.Mesh(new T.PlaneGeometry(64, 27.5), skyMat);
      view.position.set(-HW - 9, 6, z); view.rotation.y = H; group.add(view);
    }
  }
  if (district) buildDistrict({ T, B, M, mat, kind, group, solid, pads, accent, perk, alternate });
  // 樓層識別：工作室線燈、餐廳木格柵、門廳同心吊燈。
  if (!district) for (let z = 1; z > Z0 + 3; z -= 12) {
    if (kind === 'cubicle') {
      for (const x of [-4, 4]) B.box('trim', x, WH - .12, z - 5, .18, .16, 10);
    } else if (kind === 'canteen') {
      for (let j = 0; j < 6; j++) B.box('oak', 0, WH - .18, z - j, 16, .32, .25);
      for (const x of [-5, 5]) {
        hangItem(bx(x - .45, WH - 1.65, z - .45, x + .45, WH, z + .45), O => {
          O.box('dark', x, WH - .6, z, .06, 1.2, .06);
          O.add('trim', new T.SphereGeometry(.44, 12, 8), [x, WH - 1.2, z]);
        });
      }
    } else {
      for (const radius of [2.4, 3.4]) {
        const y = WH - .8 + (radius - 2.4) * .4;
        hangItem(bx(-radius - .1, y - .1, z - radius - .1, radius + .1, y + .1, z + radius + .1), O => O.add('trim', new T.TorusGeometry(radius, .065, 6, 40), [0, y, z], [H, 0, 0]),
          q => Math.max(0, Math.hypot(Math.hypot(q.x, q.z - z) - radius, q.y - y) - .065));   // 吊環是細圈：量到圈本身，不是整個外框
      }
      for (const x of [-9, 9]) B.box('trim', x, .01, z - 5, .09, .015, 11);
    }
  }
  for (const z of [-1, -39, -68, -117]) {
    if (outdoor) {
      for (const x of [-10.7, 10.7]) B.box('dark', x, 2.5, z, .16, 5, .16);
      B.box('dark', 0, 4.95, z, 21.5, .15, .15);
    }
    hangItem(bx(-3.35, 3.55, z - .2, 3.35, WH, z + .2), (O, mats, g) => {
      O.box('dark', 0, 4.12, z, 6.6, 1.05, .22);
      O.box('trim', 0, 3.6, z, 6.6, .06, .23);
      for (const x of [-2.8, 2.8]) O.box('alu', x, 4.9, z, .05, .6, .05);
      const d = new Decals(768).add(6.3, .86, (g2, w, h) => {
        label(g2, title + '    •    ' + perk, w / 2, h / 2, h * .57, '#fff', { max: w * .95 });
      }, { p: [0, 4.12, z + .12], res: 110 }).build();
      d.map.colorSpace = T.SRGBColorSpace;
      const lm = new T.MeshBasicMaterial({ map: d.map, transparent: true, alphaTest: .3 }); lm.userData.ownMap = true; mats.set('label', lm);
      g.add(new T.Mesh(d.geometry, lm));
    });
  }

  // 東牆的門（裝飾＋戰區裡的怪物出生點）
  const doors = [];
  for (let z = Z1 - 12; z > Z0 + 4; z -= 17) {
    const X = HW * 1.005, w = 2.4;
    if (outdoor) { doors.push([HW - 1.2, z]); continue; }
    B.box('dark', X, 1.35, z, .95, 2.7, w + .3, { r: .03 });
    B.box('plastic', X - .01, 1.25, z, 1.0, 2.4, w - .1, { r: .02 });
    B.box('gold', X, 2.82, z, 1.0, .12, w + .3, { r: .03 });
    doors.push([HW - 1.2, z]);
  }
  for (const [a, b] of [R.mini, R.boss]) for (const f of [.3, .7]) doors.push([-HW + 1.2, a + (b - a) * f]);

  // 安全門：兩側門柱＋黃黑警示地線（固定）；紅色光柵（可開關，關上時擋路也擋子彈）
  const gates = [];
  for (const gz of R.gates) {
    for (const s of [-1, 1]) { B.box('dark', s * (HW - .3), WH / 2, gz, .6, WH, .9, { r: .03 }); B.box('gold', s * (HW - .62), 2.2, gz, .06, 3.6, .16, { r: .02 }); }
    for (let x = -HW + .6; x < HW - .6; x += 1.2) B.box(Math.round((x + HW) / 1.2) % 2 ? 'gold' : 'plastic', x + .3, .012, gz + .6, .6, .02, .35, { r: .002 });
    const g = new T.Group(); g.position.set(0, 0, gz);
    const bars = new T.MeshBasicMaterial({ color: 0xff3d6e, transparent: true, opacity: .85, toneMapped: false }); if (!LOW) bars.color.multiplyScalar(3);
    const glassM = new T.MeshBasicMaterial({ color: 0xff6b8a, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide });
    const panel = new T.Mesh(new T.PlaneGeometry(HW * 2 - 1.2, 3.4), glassM); panel.position.y = 1.7; g.add(panel);
    for (const y of [.5, 1.2, 1.9, 2.6, 3.3]) { const b = new T.Mesh(new T.BoxGeometry(HW * 2 - 1.2, .05, .05), bars); b.position.y = y; g.add(b); }
    group.add(g);
    const box = { x0: -HW, x1: HW, z0: gz - .25, z1: gz + .25, h: 9, tall: true, gate: true };
    const gate = { z: gz, open: true, g, box,
      set(open) { if (this.open === open) return; this.open = open; g.visible = !open; const i = boxes.indexOf(box); if (open && i >= 0) boxes.splice(i, 1); if (!open && i < 0) boxes.push(box); } };
    g.visible = false; gates.push(gate);
  }

  // 隔間牆＋自動門（門後可能有長隔板分出左右兩條路）
  const walls = [], DW = R.doorW, DH = 2.8;
  const glassM = new T.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: .38, roughness: .05, metalness: .3, depthWrite: false });
  const panelGeo = new T.BoxGeometry(DW / 2 - .05, DH - .1, .06), stripGeo = new T.BoxGeometry(DW / 2 - .05, .08, .07);
  const stripM = new T.MeshBasicMaterial({ color: 0x8561dc, toneMapped: false }); if (!LOW) stripM.color.multiplyScalar(2.2);
  for (const w of WALLS) {
    const xs = [...w.doors].sort((a, b) => a - b); let x0 = -HW;
    const piece = (a, b) => { if (b - a < .05) return; const c = (a + b) / 2, len = b - a;
      B.box('wall', c, WH / 2, w.z, len, WH, .3, { r: .02 }); B.box('dark', c, .09, w.z, len, .18, .36, { r: .01 }); solid(c, w.z, len, .3, WH, true); };
    const ws = { z: w.z, doors: [], spine: w.spine || null };
    for (const dx of xs) {
      piece(x0, dx - DW / 2); x0 = dx + DW / 2;
      B.box('wall', dx, (DH + WH) / 2, w.z, DW, WH - DH, .3, { r: .02 });   // 門楣
      for (const s2 of [-1, 1]) B.box('dark', dx + s2 * (DW / 2 + .06), DH / 2, w.z, .14, DH, .4, { r: .02 });
      B.box('dark', dx, DH + .06, w.z, DW + .26, .12, .4, { r: .02 });
      const g = new T.Group(); g.position.set(dx, 0, w.z); group.add(g);
      const panels = [-1, 1].map(s2 => { const p = new T.Group(); const gl = new T.Mesh(panelGeo, glassM); gl.position.y = DH / 2; const st = new T.Mesh(stripGeo, stripM); st.position.y = 1.15; p.add(gl, st); p.position.x = s2 * DW / 4; g.add(p); return p; });
      const box = { x0: dx - DW / 2, x1: dx + DW / 2, z0: w.z - .2, z1: w.z + .2, h: 9, tall: true, door: true }; boxes.push(box);
      ws.doors.push({ x: dx, z: w.z, open: false, k: 0, panels,
        setOpen() { if (this.open) return; this.open = true; const i = boxes.indexOf(box); if (i >= 0) boxes.splice(i, 1); },
        step(dt) { if (!this.open || this.k >= 1) return; this.k = Math.min(1, this.k + dt * 2.5); panels.forEach((p, i) => { p.position.x = (i ? 1 : -1) * (DW / 4 + this.k * DW / 2.1); }); } });
    }
    piece(x0, HW);
    if (w.spine) {   // 長隔板：擋路（跳不過）但子彈打得過去
      const [a, b] = w.spine, c = (a + b) / 2, len = a - b;
      B.box('fabric', 0, .8, c, .12, 1.6, len, { r: .02 }); B.box('alu', 0, 1.62, c, .16, .05, len + .02, { r: .01 });
      solid(0, c, .3, len, 1.7, false);
    }
    walls.push(ws);
  }

  // ───────── 家具：道路段兩側擺設、中間留路；戰區只放幾根掩體柱 ─────────
  const plant = (x, z, s = 1, potKey = 'pot') => {
    if (hasModel('plant')) { places.push(['plant', x, z, x + z]); solid(x, z, .9 * s, .9 * s, .6 * s); return; }
    B.add(potKey, G.cyl(.4 * s, .32 * s, .7 * s, 20), [x, .35 * s, z]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = (.15 + (i % 3) * .14) * s; B.add('leaf', new T.IcosahedronGeometry(.42 * s, 1), [x + Math.cos(a) * r, (1.05 + (i % 3) * .28) * s, z + Math.sin(a) * r], [a, a * .7, 0], [1, .55, 1]); }
    solid(x, z, .9 * s, .9 * s, .6 * s);
  };
  const pillar = (x, z, round) => {
    if (round) { B.add('marble', G.cyl(.75, .75, WH, 32), [x, WH / 2, z]); B.add('chrome', G.cyl(.85, .85, .2, 32), [x, .1, z]); }
    else { B.box('wall', x, WH / 2, z, 1.4, WH, 1.4, { r: .03 }); B.box('dark', x, .09, z, 1.46, .18, 1.46, { r: .01 }); }
    solid(x, z, 1.5, 1.5, WH, true);
  };
  const monitor = (x, z, face) => {
    B.box('plastic', x, .79, z, .2, .02, .16);
    B.box('plastic', x, .93, z - face * .03, .04, .28, .04);
    B.box('plastic', x, 1.06, z, .62, .38, .03, { r: .008 });
    B.box('screen', x, 1.065, z + face * .017, .58, .34, .004, { r: .002 });
    B.box('plastic', x - .05, .755, z + face * .3, .44, .02, .14, { r: .006 });
  };
  const cluster = (cx, cz) => {   // 四張桌一組＋十字隔板（6 × 3.9）
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = cx + sx * 1.6, z = cz + sz * 1.3;
      if (hasModel('desk')) { places.push(['desk', x, z, sz > 0 ? 0 : Math.PI]); continue; }
      B.box('oak', x, .73, z, 2.8, .04, 1.3, { r: .01 });
      for (const lx of [-1.3, 1.3]) B.box('white', x + lx, .36, z, .06, .7, 1.1, { r: .01 });
      B.box('white', x, .5, z - sz * .55, 2.5, .25, .03, { r: .005 });
      monitor(x + sx * .3, z - sz * .35, sz);
    }
    solid(cx, cz, 6, 3.9, .75);
    B.box('fabric', cx, .78, cz, 6.2, 1.5, .08, { r: .02 });
    B.box('fabric', cx, .78, cz, .08, 1.5, 3.9, { r: .02 });
    B.box('alu', cx, 1.55, cz, 6.24, .04, .1, { r: .01 });
    B.box('alu', cx, 1.55, cz, .1, .04, 3.94, { r: .01 });
  };
  const cabinet = (x, z, ry) => {
    if (hasModel('copier')) { places.push([Math.round(z) % 2 ? 'copier' : 'cabinet', x, z, ry]); solid(x, z, 1.1, .9, 1.6); return; }
    B.box('alu', x, .8, z, 1.1, 1.6, .7, { r: .02 });
    for (let i = 0; i < 4; i++) B.box('chrome', x, .25 + i * .38, z + .36, .3, .03, .03, { r: .01 });
    solid(x, z, 1.1, .7, 1.6);
  };
  const table = (x, z) => {   // 餐桌＋兩條長椅（5.2 × 1.4）
    B.box('oak', x, .76, z, 5.2, .05, 1.4, { r: .015 });
    for (const lx of [-2.2, 2.2]) for (const lz of [-.5, .5]) B.add('chrome', G.cyl(.035, .035, .74, 10), [x + lx, .37, z + lz]);
    for (const s of [-1, 1]) { B.box('orange', x, .44, z + s * 1.05, 4.8, .1, .45, { r: .04 }); for (const lx of [-2, 2]) B.add('chrome', G.cyl(.03, .03, .4, 8), [x + lx, .2, z + s * 1.05]); }
    for (let i = 0; i < 3; i++) { const px = x - 1.6 + i * 1.6, pz = z + (i % 2 ? .25 : -.25); B.add('ceramic', G.cyl(.2, .15, .04, 20), [px, .8, pz]); B.add(['gold', 'leaf', 'orange'][i], new T.SphereGeometry(.1, 12, 8), [px, .85, pz], [0, 0, 0], [1, .55, 1]); }
    solid(x, z, 5.2, 1.4, .78);
  };
  const vending = (x, z, k) => {
    if (hasModel('vending')) { places.push(['vending', x, z, -H]); solid(x, z, 1.1, 1.6, 2.4, true); return; }
    B.box(k, x, 1.2, z, 1.1, 2.4, 1.6, { r: .04 });
    B.box('glass', x - .56, 1.45, z - .15, .03, 1.5, 1.05, { r: .01 });
    solid(x, z, 1.1, 1.6, 2.4, true);
  };
  const sofa = (x, z, r) => {
    const w = r ? 1.1 : 3.4, d = r ? 3.4 : 1.1;
    if (hasModel('sofa')) { places.push(['sofa', x, z, r ? (x > 0 ? -H : H) : Math.PI]); solid(x, z, w, d, .5); return; }
    B.box('navy', x, .3, z, w, .36, d, { r: .08 });
    B.box('navy', x + (r ? (x > 0 ? .42 : -.42) : 0), .7, z + (r ? 0 : .42), r ? .26 : w, .6, r ? d : .26, { r: .1 });
    solid(x, z, w, d, .5);
  };
  // 道路段：每隔一段在兩側交錯擺設（中間至少留 6 公尺寬的路）
  let i = 0;
  if (!district) for (let z = R.start - 8; z > Z0 + 6; z -= 7, i++) {
    if (nearGate(z) || inArena(z) || onDeck(z)) continue;
    const side = i % 2 ? 1 : -1;
    if (kind === 'cubicle') {
      if (i % 2 === 0) cluster(side * 6.6, z - 1);
      else if (i % 4 === 1) { if (!inSpine(z)) pillar(0, z, false); cabinet(side * (HW - .9), z - 2, side > 0 ? -H : H); }
      else { cabinet(side * (HW - .9), z, side > 0 ? -H : H); plant(-side * (HW - 1), z - 2.5); }
    } else if (kind === 'canteen') {
      if (i % 3 === 2) { vending(HW - .9, z, i % 2 ? 'redBody' : 'blueBody'); table(-6.4, z - 1); }
      else table(side * 6.4, z - 1);
      if (i % 4 === 0) table(-side * 6.4, z - 3.6);
    } else {
      if (i % 2 === 0) { pillar(-7.5, z, true); pillar(7.5, z, true); }
      else { sofa(side * 7.2, z, false); plant(-side * (HW - 1), z, 1.15, 'ceramic'); }
    }
  }
  // 高低差：平台、閣樓、斜坡（h ≤ STEP 直接走上去；閣樓有欄杆，只能走斜坡）
  const topKey = kind === 'lobby' ? 'marble' : 'oak', bodyKey = kind === 'lobby' ? 'lacquer' : 'wall';
  const wedge = (r, h1) => {   // 斜坡：箱子把頂面頂點依方向抬高
    const w = r.x1 - r.x0, d = r.z1 - r.z0, g = new T.BoxGeometry(w, 1, d), P = g.attributes.position, h0 = r.h0 || 0;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) + (r.x0 + r.x1) / 2, z = P.getZ(i) + (r.z0 + r.z1) / 2, top = P.getY(i) > 0;
      const t = r.dir === '-z' ? (r.z1 - z) / d : r.dir === '+z' ? (z - r.z0) / d : r.dir === '-x' ? (r.x1 - x) / w : (x - r.x0) / w;
      P.setXYZ(i, x, top ? h0 + (h1 - h0) * t + .01 : Math.max(0, h0 - .02), z);
    }
    g.computeVertexNormals(); B.add(topKey, g);
    // 斜坡兩側的金屬收邊
    const along = r.dir.endsWith('z'), len = along ? d : w, mid = (h0 + h1) / 2, ang = Math.atan2(h1 - h0, len) * (r.dir === '-z' || r.dir === '+x' ? 1 : -1);
    for (const s2 of [0, 1]) {
      if (along) B.box('alu', s2 ? r.x1 - .04 : r.x0 + .04, mid + .05, (r.z0 + r.z1) / 2, .08, .12, Math.hypot(len, h1 - h0), { rot: [ang, 0, 0] });
      else B.box('alu', (r.x0 + r.x1) / 2, mid + .05, s2 ? r.z1 - .04 : r.z0 + .04, Math.hypot(len, h1 - h0), .12, .08, { rot: [0, 0, -ang] });
    }
  };
  const decks = [];
  for (const d of DECKS) {
    const w = d.x1 - d.x0, dd = d.z1 - d.z0, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    B.box(bodyKey, cx, d.h / 2 - .04, cz, w, d.h - .08, dd, { r: .02 });
    B.box(topKey, cx, d.h - .04, cz, w + .1, .08, dd + .1, { r: .01 });
    B.box('dark', cx, d.h - .1, cz, w + .14, .06, dd + .14, { r: .01 });
    const box = { x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1, h: d.h, tall: false, deck: true, loft: d.h > LOFT };
    if (d.h > STEP) boxes.push(box);
    for (const r of [d.ramp, d.ramp2]) if (r) wedge(r, d.h);
    if (d.rail) {   // 欄杆：沿四邊，空出斜坡接口與靠外牆那一側
      const rails = [], gap = (a0, a1, cuts) => { let segs = [[a0, a1]]; for (const [c0, c1] of cuts) segs = segs.flatMap(([s0, s1]) => [[s0, Math.min(s1, c0)], [Math.max(s0, c1), s1]]).filter(([s0, s1]) => s1 - s0 > .3); return segs; };
      const rp = [d.ramp, d.ramp2].filter(Boolean);
      const edgeZ = (z, dir) => gap(d.x0, d.x1, rp.filter(r => r.dir.endsWith('z') && Math.min(Math.abs(r.z0 - z), Math.abs(r.z1 - z)) < .05).map(r => [r.x0, r.x1])).forEach(([a, b]) => rails.push([a, b, z, z]));
      const edgeX = (x, dir) => { if (Math.abs(Math.abs(x) - HW) < .4) return; gap(d.z0, d.z1, rp.filter(r => r.dir.endsWith('x') && Math.min(Math.abs(r.x0 - x), Math.abs(r.x1 - x)) < .05).map(r => [r.z0, r.z1])).forEach(([a, b]) => rails.push([x, x, a, b])); };
      edgeZ(d.z1, -1); edgeZ(d.z0, 1); edgeX(d.x0, 1); edgeX(d.x1, -1);
      for (const [x0, x1, z0, z1] of rails) {
        const ln = Math.max(x1 - x0, z1 - z0), along = x1 - x0 > z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        B.box('alu', mx, d.h + 1, mz, along ? ln : .07, .07, along ? .07 : ln, { r: .02 });
        B.add('glass', new T.BoxGeometry(along ? ln : .03, .8, along ? .03 : ln), [mx, d.h + .55, mz]);
        for (let k = 0; k <= Math.floor(ln / 1.6); k++) { const t = Math.min(ln, k * 1.6); B.box('alu', along ? x0 + t : x0, d.h + .5, along ? z0 : z0 + t, .07, 1, .07, { r: .02 }); }
        boxes.push({ x0: Math.min(x0, x1) - .12, x1: Math.max(x0, x1) + .12, z0: Math.min(z0, z1) - .12, z1: Math.max(z0, z1) + .12, h: d.h + 1.05, tall: false, rail: true, loft: true });
      }
    }
    decks.push({ ...d, box });
  }

  if (!district) {
  // 戰區：掩體柱＋角落擺設；魔王區盡頭是電梯
  for (const [a, b] of [R.mini, R.boss]) {
    const zc = (a + b) / 2;
    const side = (a === R.mini[0] ? 1 : -1) * (alternate ? -1 : 1);
    for (const sign of [-1, 1]) {
      if (kind === 'cubicle') {
        const x = sign * side * 5;
        pillar(x, zc + sign * 5, false);
        cabinet(x + sign * side * 1.5, zc + sign * 5, 0);
      } else if (kind === 'canteen') {
        table(sign * side * 4.9, zc + sign * 5);
        if (!alternate) table(-sign * side * 4.9, zc + sign * 5);
      } else {
        for (const dz of (alternate ? [-5, 5] : [-6, 0, 6])) pillar(sign * (alternate ? 5.6 : 7.6), zc + dz, true);
      }
    }
    // 每位玩家各自取用。冷卻時只留下底座。
    const x = side * 4.2;
    const marker = new T.Group();
    const glow = new T.MeshBasicMaterial({ color: accent, toneMapped: false, side: T.DoubleSide });
    const halo = new T.Mesh(new T.RingGeometry(1.23, 1.42, 48), glow);
    halo.rotation.x = -H;
    marker.add(halo);
    for (const angle of [0, H]) {
      const bar = new T.Mesh(new T.BoxGeometry(1.35, .035, .32), glow);
      bar.rotation.y = angle; marker.add(bar);
    }
    marker.position.set(x, .055, zc); group.add(marker);
    B.add('alu', new T.CylinderGeometry(1.48, 1.5, .025, 40), [x, .026, zc]);
    pads.push({ x, z: zc, marker, accent, perk, ready: 0 });
    if (kind === 'canteen') { vending(HW - .9, zc + 2, 'redBody'); vending(HW - .9, zc - 2, 'blueBody'); }
    else if (kind === 'cubicle') { cabinet(-(HW - .9), a - 3, H); cabinet(HW - .9, b + 6, -H); }
    else { plant(-(HW - 1), a - 3, 1.15, 'ceramic'); plant(HW - 1, a - 3, 1.15, 'ceramic'); }
  }
  // 戰區地面：大塊淡色地墊，一眼看出這裡要停下來打
  for (const [a, b] of [R.mini, R.boss]) B.box(kind === 'lobby' ? 'navy' : 'dark', 0, .006, (a + b) / 2, HW * 2 - 2.4, .012, (a - b) - 3, { r: .002 });
  }
  if (kind === 'lobby') {   // 起點的接待櫃檯
    B.box('lacquer', 0, .58, R.start - 9, 9, 1.15, 2, { r: .05 }); B.box('marble', 0, 1.2, R.start - 9, 9.2, .1, 2.2, { r: .03 }); solid(0, R.start - 9, 9, 2, 1.15);
    D.add(3.2, .5, (g, W, Hh) => { g.clearRect(0, 0, W, Hh); label(g, 'EMC 接待處', W / 2, Hh / 2, Hh * .62, '#1c3d6e', { max: W * .9 }); }, { p: [0, .66, R.start - 7.99], res: 260 });
  } else if (kind === 'canteen') {   // 起點的餐檯
    B.box('dark', 0, .5, R.start + 5.5, 12, 1, 1.4, { r: .02 }); B.box('marble', 0, 1.04, R.start + 5.5, 12.2, .08, 1.6, { r: .02 }); solid(0, R.start + 5.5, 12, 1.4, 1.05);
  }
  B.build(group, { noCast: ['lamp', 'screen', 'wall', 'gold', 'trim'] });
  if (!D.empty) { const d = D.build(); group.userData.decalMap = d.map; d.map.colorSpace = T.SRGBColorSpace; group.add(new T.Mesh(d.geometry, new T.MeshBasicMaterial({ map: d.map, transparent: true, alphaTest: .3 }))); }
  placeProps(places, group);
  return {
    group, boxes, doors, gates, walls, decks, pads, skyline, bounds: BND,
    ceil: outdoor ? Infinity : WH - .6,   // 鏡頭高度上限（天花板、嵌燈、木格柵下方）
    overhead: over,
    dispose() { group.userData.decalMap?.dispose(); for (const o of over) for (const m of o.mats) if (m.userData.ownMap) m.map.dispose(); group.traverse(o => { if (o.userData.shared) return; o.geometry?.dispose(); o.material?.dispose?.(); }); },
  };
}
/** 點在不在走廊範圍外（子彈出界用） */
export const outside = (x, z) => Math.abs(x) > BND.x + 1 || z > BND.z1 + 1 || z < BND.z0 - 1;

/** 圓形和 AABB 的推擠：回傳修正後的 [x, z] */
export function collide(x, z, r, boxes, y = 0, skip = null) {
  for (const b of boxes) {
    if (y > b.h - .05 || skip?.(b)) continue;   // 跳得夠高就越過矮家具
    const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; x += dx * k; z += dz * k; }
    else { const l = x - b.x0, rr = b.x1 - x, f = z - b.z0, bk = b.z1 - z, m = Math.min(l, rr, f, bk); if (m === l) x = b.x0 - r; else if (m === rr) x = b.x1 + r; else if (m === f) z = b.z0 - r; else z = b.z1 + r; }
  }
  const lx = BND.x - r;
  return [Math.max(-lx, Math.min(lx, x)), Math.max(BND.z0 + r, Math.min(BND.z1 - r, z))];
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
