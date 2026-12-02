// 六把武器的立體造型（黑線框）。第一人稱帶雙手，隊友手上的版本不帶手。
// 座標：槍管朝 -Z、上方 +Y、握把在原點附近，全長約 1。
import { G, Part, Decals, toonMaterial, label, oval } from './kit.js?v=10';
import { tierLook } from './data.js?v=10';
const T = window.THREE;
const H = Math.PI / 2;
const SKIN = 0xffc79c, SLEEVE = 0x1fae72, CUFF = 0xffc938, METAL = 0xcfd8e6, DARK = 0x39425a, GOLD = 0xffd166;

/** 握住東西的一隻手＋袖子；side：1 右手、-1 左手 */
function hand(P, x, y, z, side = 1) {
  P.add(G.ball(.085, .1, .095), SKIN, { p: [x + side * .035, y, z] });
  for (let i = 0; i < 3; i++) {
    const dy = .055 - i * .055;
    P.add(G.tube([[x + side * .08, y + dy, z - .015], [x + side * .03, y + dy - .004, z - .105], [x - side * .055, y + dy - .01, z - .075]], .027, 10), SKIN, { edge: .012 });
    P.add(G.ball(.027), SKIN, { p: [x - side * .055, y + dy - .01, z - .075], edge: .012 });
  }
  P.add(G.tube([[x + side * .04, y + .06, z + .03], [x - side * .035, y + .1, z - .015]], .032, 8), SKIN, { edge: .012 });
  P.add(G.ball(.032), SKIN, { p: [x - side * .035, y + .1, z - .015], edge: .012 });
  const from = [x + side * .08, y - .06, z + .07], to = [x + side * .38, y - .5, z + .5];
  const a = new T.Vector3(...from), b = new T.Vector3(...to), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir), e = new T.Euler().setFromQuaternion(q), r = [e.x, e.y, e.z];
  const mid = k => a.clone().addScaledVector(dir, len * k).toArray();
  P.add(G.cyl(.105, .062, len * .86), SLEEVE, { p: mid(.57), r });
  P.add(G.cyl(.074, .07, .065), 0xfffaf0, { p: mid(.1), r });
  P.add(G.cyl(.084, .08, .045), CUFF, { p: mid(.18), r });
}

const BUILD = {
  stapler(P) {
    P.add(G.box(.19, .1, .72, .045), 0xff3f93, { p: [0, .14, -.18], r: [.05, 0, 0] });
    P.add(G.box(.14, .035, .5, .015), 0xff9ac6, { p: [0, .2, -.2], r: [.05, 0, 0] });
    P.add(G.box(.2, .075, .66, .03), 0xd91f72, { p: [0, .015, -.17] });
    P.add(G.box(.13, .05, .56, .015), METAL, { p: [0, .075, -.2] });
    P.add(G.cyl(.075, .075, .24), DARK, { p: [0, .08, .17], r: [0, 0, H] });
    P.add(G.cyl(.045, .045, .06), GOLD, { p: [.13, .08, .17], r: [0, 0, H] });
    P.add(G.box(.11, .27, .13, .04), 0xd91f72, { p: [0, -.11, .07], r: [-.3, 0, 0] });
    P.add(G.torus(.065, .016, Math.PI), DARK, { p: [0, -.035, -.08], r: [Math.PI, H, 0] });
    for (let i = 0; i < 7; i++) P.add(G.box(.05, .045, .075, .01), i % 2 ? METAL : 0xf4f8ff, { p: [-.14 - Math.sin(i * .45) * .035, .07 - i * .042, -.2 + i * .008], r: [0, 0, .25 + i * .06], edge: .012 });
    P.add(G.box(.17, .07, .07, .02), METAL, { p: [0, .09, -.55] });
    P.add(G.cyl(.035, .035, .1), DARK, { p: [0, .085, -.61], r: [H, 0, 0] });
    return { muzzles: [[0, .085, -.67]], hands: [[0, -.12, .08, 1], [-.02, -.02, -.37, -1]] };
  },
  mouse(P, D, spread) {
    for (const s of [-1, 1]) {
      const x = s * spread;
      P.add(G.ball(.14, .1, .23), 0xf6fbff, { p: [x, .08, -.17] });
      P.add(G.box(.012, .02, .2, .004), DARK, { p: [x, .178, -.27], edge: 0 });
      P.add(G.cyl(.045, .045, .04), 0x35c6ff, { p: [x, .175, -.22], r: [0, 0, H], edge: .012 });
      P.add(G.torus(.105, .018, Math.PI), 0x35c6ff, { p: [x, .075, -.12], r: [H, 0, Math.PI] });
      P.add(G.cyl(.055, .065, .14), METAL, { p: [x, .06, -.42], r: [H, 0, 0] });
      P.add(G.cyl(.065, .065, .05), 0xff9a2e, { p: [x, .06, -.5], r: [H, 0, 0] });
      P.add(G.box(.1, .25, .12, .04), 0xff9a2e, { p: [x, -.1, -.02], r: [-.28, 0, 0] });
    }
    return { muzzles: [[-spread, .06, -.57], [spread, .06, -.57]], hands: [[-spread, -.11, -.01, -1], [spread, -.11, -.01, 1]] };
  },
  shotgun(P) {
    P.add(G.box(.42, .12, .52, .04), 0xfff6df, { p: [0, .07, -.13] });
    P.add(G.box(.46, .05, .56, .02), 0xffb62e, { p: [0, -.005, -.13] });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) P.add(G.box(.05, .04, .075, .012), (r + c) % 3 ? 0xffffff : GOLD, { p: [-.155 + c * .062, .145, -.31 + r * .11], edge: .009 });
    for (const x of [-.105, .105]) {
      P.add(G.cyl(.085, .075, .3), 0xff7a1f, { p: [x, .05, -.5], r: [-H, 0, 0] });
      P.add(G.torus(.085, .022), GOLD, { p: [x, .05, -.65] });
      P.add(G.ball(.06), x < 0 ? 0x46d6ff : 0xff4f9a, { p: [x, .05, -.66] });
    }
    P.add(G.box(.12, .26, .14, .045), 0xffb62e, { p: [0, -.13, .06], r: [-.3, 0, 0] });
    P.add(G.torus(.065, .016, Math.PI), DARK, { p: [0, -.05, -.09], r: [Math.PI, H, 0] });
    return { muzzles: [[-.105, .05, -.72], [.105, .05, -.72]], hands: [[0, -.14, .07, 1], [-.12, -.05, -.34, -1]] };
  },
  ruler(P, D) {
    P.add(G.box(.085, .13, 1.12, .02), 0xffd62e, { p: [0, .05, -.32] });
    for (const s of [-1, 1]) D.add(1.06, .11, (g, w, h) => { g.strokeStyle = '#5a3a00'; g.lineWidth = 2.5; for (let i = 0; i <= 30; i++) { const x = 6 + i * (w - 12) / 30; g.beginPath(); g.moveTo(x, 1); g.lineTo(x, i % 5 ? h * .3 : h * .55); g.stroke(); if (i % 5 === 0 && i && i < 30) label(g, String(i), x, h * .75, h * .34, '#5a3a00'); } }, { p: [s * .046, .05, -.32], r: [0, s * H, 0], res: 440 });
    P.add(G.cyl(.065, .065, .34), 0x3a4568, { p: [0, .22, -.14], r: [H, 0, 0] });
    for (const z of [-.33, .05]) { P.add(G.cyl(.088, .088, .065), 0xff8a1f, { p: [0, .22, z], r: [H, 0, 0] }); P.add(G.ball(.062, .062, .018), 0x59e0ff, { p: [0, .22, z + (z < 0 ? -.035 : .035)], edge: .01 }); }
    for (const z of [-.23, -.05]) P.add(G.box(.035, .08, .04, .008), DARK, { p: [0, .14, z] });
    P.add(G.box(.11, .25, .12, .04), 0xff5a3c, { p: [0, -.11, .02], r: [-.3, 0, 0] });
    P.add(G.box(.1, .17, .2, .05), 0xff8a1f, { p: [0, .02, .3] });
    P.add(G.torus(.062, .026), 0xff5a3c, { p: [0, .05, -.89] });
    return { muzzles: [[0, .05, -.94]], hands: [[0, -.12, .02, 1], [-.01, -.06, -.46, -1]] };
  },
  phone(P, D) {
    P.add(G.box(.37, .2, .46, .08), 0x37cc5f, { p: [0, .02, -.08] });
    P.add(G.cyl(.13, .14, .035), 0xfff6df, { p: [0, .135, -.02] });
    P.add(G.torus(.085, .018), GOLD, { p: [0, .158, -.02], r: [H, 0, 0] });
    for (let i = 0; i < 8; i++) { const a = i * .72; P.add(G.cyl(.018, .018, .02), DARK, { p: [Math.cos(a) * .085, .165, -.02 + Math.sin(a) * .085], edge: 0 }); }
    P.add(G.tube([[-.25, .17, .02], [-.2, .29, -.04], [0, .33, -.07], [.2, .29, -.04], [.25, .17, .02]], .045, 22), 0x4fe07a);
    for (const x of [-.255, .255]) P.add(G.ball(.095, .06, .095), 0x37cc5f, { p: [x, .17, .02] });
    const coil = []; for (let i = 0; i <= 80; i++) { const k = i / 80, a = i * .8; coil.push([-.27 + Math.cos(a) * .035 - Math.sin(k * 3.1) * .05, .12 - k * .3, .02 + k * .2 + Math.sin(a) * .035]); }
    P.add(G.tube(coil, .013, 140), 0x1f9a48, { edge: .008 });
    P.add(G.cyl(.12, .1, .26), 0x1f9a48, { p: [0, .02, -.42], r: [-H, 0, 0] });
    P.add(G.torus(.12, .03), GOLD, { p: [0, .02, -.55] });
    P.add(G.ball(.095), 0x9dffe6, { p: [0, .02, -.59] });
    P.add(G.box(.12, .24, .14, .045), 0x1f9a48, { p: [0, -.18, .07], r: [-.3, 0, 0] });
    return { muzzles: [[0, .02, -.72]], hands: [[0, -.19, .08, 1], [-.13, -.07, -.3, -1]] };
  },
  laser(P) {
    P.add(G.cyl(.07, .07, .62), 0x414a6b, { p: [0, .06, -.2], r: [H, 0, 0] });
    P.add(G.ball(.07), 0xff3f6e, { p: [0, .06, .11] });
    for (const z of [.02, -.36]) P.add(G.cyl(.082, .082, .06), 0xff3f6e, { p: [0, .06, z], r: [H, 0, 0] });
    P.add(G.box(.05, .04, .16, .018), GOLD, { p: [0, .135, -.13] });
    P.add(G.cyl(.058, .085, .13), METAL, { p: [0, .06, -.56], r: [H, 0, 0] });
    P.add(G.torus(.062, .02), GOLD, { p: [0, .06, -.63] });
    P.add(G.ball(.05), 0xff7ae6, { p: [0, .06, -.64] });
    return { muzzles: [[0, .06, -.7]], hands: [[0, -.015, -.06, 1]] };
  },
};

/** 突破外型：槍口套上階級顏色的光環，槍身上方浮著幾顆結晶（一階一顆，最多五顆） */
function breakthrough(P, info, tier) {
  const { color } = tierLook(tier);
  for (const [x, y, z] of info.muzzles) {
    P.add(G.torus(.125, .024), color, { p: [x, y, z + .08], edge: .012 });
    if (tier >= 2) P.add(G.torus(.095, .018), 0xfff6df, { p: [x, y, z + .2], edge: .01 });
    if (tier >= 3) for (const a of [0, 2.09, 4.19]) P.add(G.ball(.026, .026, .07), color, { p: [x + Math.sin(a) * .165, y + Math.cos(a) * .165, z + .1], edge: .01 });
  }
  const top = id => id === 'ruler' ? .42 : id === 'phone' ? .43 : .3;
  const n = Math.min(5, tier), base = top(info.id);
  for (const [x] of info.id === 'mouse' ? info.muzzles : [[0]]) for (let i = 0; i < n; i++)
    P.add(G.ball(.034, .056, .034), color, { p: [x, base + (i % 2) * .035, -.08 - (i - (n - 1) / 2) * .105], edge: .011 });
}

const cache = new Map();
function template(id, hands, spread, tier) {
  const key = `${id}/${hands}/${spread}/${tier}`;
  if (!cache.has(key)) {
    const P = new Part(.014), D = new Decals(512), info = (BUILD[id] || BUILD.stapler)(P, D, spread);
    if (tier > 0) breakthrough(P, { ...info, id }, tier);
    if (hands) for (const [x, y, z, s] of info.hands) hand(P, x, y, z, s);
    cache.set(key, { geometry: P.geometry(), decals: D.empty ? null : D.build(), muzzles: info.muzzles });
  }
  return cache.get(key);
}
let shared = null;
/** 回傳一把槍（幾何共用）；userData.muzzles 是槍口在槍身座標的位置 */
export function createGun(id, { hands = false, spread = .14, tier = 0 } = {}) {
  const t = template(id, hands, spread, Math.min(12, tier | 0));
  shared ||= toonMaterial();
  const g = new T.Group();
  g.add(new T.Mesh(t.geometry, shared));
  if (t.decals) { t.decals.material ||= new T.MeshBasicMaterial({ map: t.decals.map, transparent: true, alphaTest: .3 }); g.add(new T.Mesh(t.decals.geometry, t.decals.material)); }
  g.userData.muzzles = t.muzzles;
  return g;
}
