// 新做的立體造型（黑線框，和舊版怪物同一套 kit.js）：會動的辦公家具怪、影印機魔王、玩家的辦公椅與場上道具。
// 怪物座標：腳底在原點、高約 1、正面朝 +Z；回傳格式和 mobs3d.js 的 createMob 一樣。
import { G, Part, Decals, toonMaterial, face, label, oval } from '../kit.js?v=10';
import { GLTFLoader } from '../../character-studio/vendor/GLTFLoader.js';
import { gfxLevel } from './gfx-level.js';
const T = window.THREE;
const H = Math.PI / 2;
const INKC = 0x1a1a22, METAL = 0xc3cddd, STEEL = 0x8d99b3, DARK = 0x39425a, RED = 0xe8323f, GOLD = 0xffc933, WHITE = 0xfffdf6;

const BUILD = {
  trash(c) {   // 垃圾桶：蓋子一開一合、會衝撞
    c.P.add(G.cyl(.36, .29, .78, 22), 0x4f8fd8, { p: [0, .45, 0] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.P.add(G.box(.03, .66, .03, .01), 0x3a6fb0, { p: [Math.sin(a) * .335, .45, Math.cos(a) * .335], edge: 0 }); }
    c.P.add(G.cyl(.4, .4, .07, 22), 0x6fb2ff, { p: [0, .9, -.04], r: [-.35, 0, 0] });
    c.P.add(G.box(.18, .05, .06, .02), DARK, { p: [0, .95, .02], r: [-.35, 0, 0] });
    c.P.add(G.box(.18, .22, .02, .01), WHITE, { p: [.16, .98, .2], r: [.4, .3, .2] });
    c.P.add(G.ball(.08), 0xf4f0e0, { p: [-.12, .96, .14] });
    c.D.add(.42, .3, (g, W, Hh) => face(g, W, Hh, { eyes: 'angry', mouth: 'fangs', blush: '' }), { geo: new T.CylinderGeometry(.367, .34, .3, 24, 1, true, -.7, 1.4), p: [0, .52, 0] });
    c.L.add(G.tube([[-.16, .25, 0], [-.17, .1, .02]], .035, 8), DARK); c.L.add(G.ball(.09, .06, .13), DARK, { p: [-.17, .05, .05] });
    c.R.add(G.tube([[.16, .25, 0], [.17, .1, .02]], .035, 8), DARK); c.R.add(G.ball(.09, .06, .13), DARK, { p: [.17, .05, .05] });
    c.hip = .25;
  },
  cabinet(c) {   // 檔案櫃：坦克型，抽屜像嘴巴
    c.P.add(G.box(.62, .98, .5, .04), 0x9aa6b8, { p: [0, .56, 0] });
    for (let i = 0; i < 3; i++) {
      c.P.add(G.box(.54, .26, .04, .02), 0xb8c3d4, { p: [0, .3 + i * .3, .26] });
      c.P.add(G.box(.16, .04, .05, .01), DARK, { p: [0, .38 + i * .3, .29] });
    }
    c.P.add(G.box(.5, .16, .36, .02), 0xb8c3d4, { p: [0, .28, .36] });   // 吐出來的抽屜
    for (let i = 0; i < 4; i++) c.P.add(G.box(.42, .02, .26, .004), i % 2 ? 0xfffbe8 : 0xffe9a8, { p: [0, .37 + i * .015, .38], r: [0, (i - 1.5) * .08, 0], edge: .008 });
    c.D.add(.46, .22, (g, W, Hh) => { g.fillStyle = '#b8c3d4'; g.fillRect(0, 0, W, Hh); face(g, W, Hh, { eyes: 'evil', mouth: 'none', iris: '#c8101c', blush: '' }); }, { p: [0, .9, .282] });
    c.D.add(.3, .09, (g, W, Hh) => { g.fillStyle = '#fff7d6'; g.fillRect(0, 0, W, Hh); label(g, '2019 年度', W / 2, Hh / 2, Hh * .62, '#3a2a12', { max: W * .9 }); }, { p: [0, .62, .282], res: 500 });
    for (const s of [-1, 1]) c.P.add(G.ball(.13, .1, .12), STEEL, { p: [s * .36, .7, 0] });
    c.L.add(G.box(.18, .22, .22, .04), DARK, { p: [-.18, .12, 0] }); c.R.add(G.box(.18, .22, .22, .04), DARK, { p: [.18, .12, 0] });
    c.hip = .24;
  },
  cactus(c) {   // 仙人掌：盆栽怪，遠距離射刺
    c.P.add(G.cyl(.3, .22, .34, 18), 0xd8763a, { p: [0, .17, 0] });
    c.P.add(G.cyl(.33, .33, .07, 18), 0xe88a4c, { p: [0, .35, 0] });
    c.P.add(G.ball(.24, .4, .24), 0x3fb35a, { p: [0, .68, 0] });
    for (const s of [-1, 1]) {
      c.P.add(G.tube([[s * .2, .62, 0], [s * .36, .64, 0], [s * .38, .82, 0]], .085, 10), 0x3fb35a);
      c.P.add(G.ball(.085), 0x3fb35a, { p: [s * .38, .83, 0] });
    }
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .45 + (i % 5) * .11; c.P.add(G.cone(.018, .09, 5), 0xfff3c4, { p: [Math.sin(a) * .23, y, Math.cos(a) * .23], r: [Math.cos(a) * H, 0, -Math.sin(a) * H], edge: 0 }); }
    c.P.add(G.ball(.08), 0xff7ab8, { p: [.06, 1.06, 0] }); c.P.add(G.ball(.06), 0xffd0e4, { p: [-.04, 1.07, .03] });
    c.D.add(.32, .22, (g, W, Hh) => face(g, W, Hh, { eyes: 'sly', mouth: 'grin', blush: '#ff9ab8' }), { geo: new T.SphereGeometry(.247, 20, 12, H - .7, 1.4, H - .45, .9).scale(1, 1.65, 1), p: [0, .68, 0] });
    c.hip = .2;
  },
  chair(c) {   // 暴走辦公椅：衝很快
    c.P.add(G.box(.62, .12, .58, .05), 0xe8323f, { p: [0, .48, 0] });
    c.P.add(G.box(.58, .62, .1, .06), 0xe8323f, { p: [0, .86, -.27], r: [-.1, 0, 0] });
    c.P.add(G.cyl(.04, .04, .3, 10), METAL, { p: [0, .3, 0] });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.P.add(G.box(.06, .04, .34, .015), DARK, { p: [Math.sin(a) * .16, .14, Math.cos(a) * .16], r: [0, a, 0] }); c.P.add(G.ball(.06), INKC, { p: [Math.sin(a) * .32, .06, Math.cos(a) * .32] }); }
    for (const s of [-1, 1]) c.P.add(G.box(.05, .05, .36, .02), DARK, { p: [s * .32, .64, 0] });
    const angry = (g, W, Hh) => { g.fillStyle = '#e8323f'; g.fillRect(0, 0, W, Hh); face(g, W, Hh, { eyes: 'angry', mouth: 'teeth', blush: '' }); };
    c.D.add(.44, .3, angry, { p: [0, .88, -.215], r: [-.1, 0, 0] });
    c.D.add(.44, .3, angry, { p: [0, .88, -.325], r: [.1, Math.PI, 0] });
    c.float = true;   // 用滾的，不走路
  },
  copier(c) {   // 暴走影印機魔王
    c.P.add(G.box(1, .72, .78, .06), 0xe9edf3, { p: [0, .42, 0] });
    c.P.add(G.box(1.04, .16, .82, .04), 0x5b6478, { p: [0, .84, 0] });
    c.P.add(G.box(.86, .05, .62, .02), 0x2a3142, { p: [0, .93, 0] });
    c.P.add(G.box(.94, .12, .5, .03), 0x8fdcff, { p: [0, 1.02, -.08], r: [-.5, 0, 0] });   // 掀起的蓋子
    for (let i = 0; i < 3; i++) c.P.add(G.box(.8, .1, .06, .02), 0xc8cfdb, { p: [0, .2 + i * .14, .4] });
    c.P.add(G.box(.5, .04, .38, .01), WHITE, { p: [.62, .62, .1], r: [0, 0, -.2] });   // 出紙匣
    for (let i = 0; i < 3; i++) c.P.add(G.box(.42, .012, .3, .003), i % 2 ? 0xfffbe8 : WHITE, { p: [.62 + i * .01, .65 + i * .012, .1], r: [0, i * .1, -.2], edge: .006 });
    c.P.add(G.box(.2, .14, .03, .01), 0x182030, { p: [-.32, .78, .4] });
    for (let i = 0; i < 3; i++) c.P.add(G.ball(.025), [RED, GOLD, 0x5fe08a][i], { p: [-.4 + i * .08, .67, .41], edge: .006 });
    c.D.add(.66, .34, (g, W, Hh) => { g.fillStyle = '#c8cfdb'; g.fillRect(0, 0, W, Hh); face(g, W, Hh, { eyes: 'evil', mouth: 'teeth', iris: '#ff2a1a', blush: '' }); }, { p: [.08, .6, .393] });
    c.D.add(.18, .1, (g, W, Hh) => { g.fillStyle = '#9dffb0'; g.fillRect(0, 0, W, Hh); label(g, '卡紙', W / 2, Hh / 2, Hh * .62, '#c8101c'); }, { p: [-.32, .78, .417], res: 500 });
    for (const [x, z] of [[-.4, -.3], [.4, -.3], [-.4, .3], [.4, .3]]) c.P.add(G.ball(.07), INKC, { p: [x, .05, z] });
    c.float = true;
  },
};

const cache = new Map();
function template(file) {
  if (!cache.has(file)) {
    const c = { P: new Part(.017), L: new Part(.017), R: new Part(.017), D: new Decals(1024), hip: .25, float: false };
    (BUILD[file] || BUILD.trash)(c);
    cache.set(file, { body: c.P.geometry(), left: c.L.empty ? null : c.L.geometry([0, c.hip, 0]), right: c.R.empty ? null : c.R.geometry([0, c.hip, 0]), decals: c.D.empty ? null : c.D.build(), hip: c.hip, float: c.float });
  }
  return cache.get(file);
}
let shared = null;
export function createFurn(file) {
  const t = template(file);
  shared ||= toonMaterial();
  const mat = shared.clone(), root = new T.Group(), lean = new T.Group(), body = new T.Group();
  root.add(lean); lean.add(body); body.add(new T.Mesh(t.body, mat));
  const limbs = [t.left, t.right].map(g => { if (!g) return null; const m = new T.Mesh(g, mat); m.position.y = t.hip; body.add(m); return m; });
  const mats = [mat];
  if (t.decals) { const decal = new T.MeshBasicMaterial({ map: t.decals.map, transparent: true, alphaTest: .35 }); body.add(new T.Mesh(t.decals.geometry, decal)); mats.push(decal); }
  return { root, lean, body, limbs, mats, float: t.float };
}

// ───────── 道具與玩家的椅子（實際尺寸，公尺）─────────
const one = (build, edge = .02) => { const P = new Part(edge), D = new Decals(512); build(P, D); return { geo: P.geometry(), dec: D.empty ? null : D.build() }; };
const propCache = new Map();
function prop(id, build, edge) {
  if (!propCache.has(id)) propCache.set(id, one(build, edge));
  const t = propCache.get(id), g = new T.Group();
  shared ||= toonMaterial();
  g.add(new T.Mesh(t.geo, shared));
  if (t.dec) { t.dec.mat ||= new T.MeshBasicMaterial({ map: t.dec.map, transparent: true, alphaTest: .35 }); g.add(new T.Mesh(t.dec.geometry, t.dec.mat)); }
  return g;
}

// 備用的簡單椅子：模型檔載不到時才用
function simpleChair(color) {
  const base = prop('chairBase', P => {
    P.add(G.cyl(.05, .05, .36, 12), METAL, { p: [0, .3, 0] });
    P.add(G.cyl(.085, .085, .12, 12), DARK, { p: [0, .16, 0] });
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      P.add(G.box(.07, .05, .36, .02), DARK, { p: [Math.sin(a) * .2, .13, Math.cos(a) * .2], r: [0, a, 0] });
      P.add(G.cyl(.055, .055, .06, 12), 0x1a1d26, { p: [Math.sin(a) * .38, .055, Math.cos(a) * .38], r: [0, a, H] });
    }
  });
  const topKey = 'chairTop' + color;
  const top = prop(topKey, P => {
    const dark = new T.Color(color).multiplyScalar(.72).getHex();
    P.add(G.box(.64, .13, .6, .06), color, { p: [0, .54, .02] });
    P.add(G.box(.6, .06, .56, .04), dark, { p: [0, .47, .02] });
    P.add(G.box(.08, .36, .06, .02), DARK, { p: [0, .68, -.3], r: [-.1, 0, 0] });
    P.add(G.box(.58, .46, .12, .07), color, { p: [0, .98, -.35], r: [-.12, 0, 0] });
    P.add(G.box(.44, .08, .1, .03), dark, { p: [0, .8, -.31], r: [-.12, 0, 0] });
    for (const s of [-1, 1]) {
      P.add(G.box(.05, .2, .05, .015), DARK, { p: [s * .33, .66, -.02] });
      P.add(G.box(.08, .05, .34, .02), 0x2b2f3a, { p: [s * .33, .77, .04] });
    }
  });
  return { base, top };
}

// 6 張椅子的模型（fps/tps/chairs-src 的 Sculta 腳本 → tools/build-chairs.mjs 合併零件、加黑框）。
// 每檔四個網格：base／top 各有 soft（布、皮、塑膠）與 metal（金屬），顏色在頂點上；用到哪張才下載哪張。
const chairCache = new Map(), CHAIR_VER = 1;
let chairMats = null;
function chairModel(id) {
  if (!chairCache.has(id)) chairCache.set(id, new GLTFLoader().loadAsync(new URL(`./models/chairs/${id}.glb?v=${CHAIR_VER}`, import.meta.url).href).then(g => {
    const out = { base: [], top: [] };
    g.scene.traverse(o => { if (o.isMesh) { const [part, kind] = o.name.split('_'); o.geometry.computeBoundingSphere(); out[part].push([kind, o.geometry]); } });
    return out;
  }).catch(e => { chairCache.delete(id); throw e; }));
  return chairCache.get(id);
}
const SPIKE_AT = { std: [.98, -.44], exec: [1.1, -.5], gamer: [1.08, -.46], sofa: [.86, -.54], mesh: [1.02, -.46], stool: [.86, -.42] };   // 尖刺椅背的中心（高、後）

/** 玩家的辦公椅：base（五爪腳＋滾輪，會跟著移動方向轉）、top（坐墊＋椅背，跟著瞄準方向）。ready：模型放好了 */
export function createChair(id = 'std', color = 0x2fae6a) {
  const group = new T.Group(), base = new T.Group(), top = new T.Group(), low = gfxLevel() === 'low';
  group.add(base, top);
  // 尖刺椅背（升級後才顯示）
  const [sy, sz] = SPIKE_AT[id] || SPIKE_AT.std;
  const spikes = prop('spikes', P => { for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; P.add(G.cone(.05, .2, 6), METAL, { p: [Math.sin(a) * .34, Math.cos(a) * .22, 0], r: [-H - .3, 0, -a * .6] }); } });
  spikes.position.set(0, sy, sz); spikes.visible = false; top.add(spikes);
  const ready = chairModel(id).then(m => {
    shared ||= toonMaterial();
    chairMats ||= { soft: shared, metal: low ? shared : new T.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .3 }) };
    for (const [to, part] of [[base, 'base'], [top, 'top']]) for (const [kind, geo] of m[part]) {
      const o = new T.Mesh(geo, chairMats[kind] || chairMats.soft); o.castShadow = o.receiveShadow = !low; to.add(o);
    }
  }).catch(e => { console.warn('椅子模型載入失敗，改用簡單版', id, e); const s = simpleChair(color); base.add(s.base); top.add(s.top); });
  return { group, base, top, spikes, ready };
}

export const createCrate = () => prop('crate', (P, D) => {
  P.add(G.box(.9, .7, .9, .03), 0xd59a5b, { p: [0, .35, 0] });
  P.add(G.box(.92, .05, .2, .01), 0xf2e0b8, { p: [0, .71, 0] });
  D.add(.5, .26, (g, W, Hh) => { g.fillStyle = '#d59a5b'; g.fillRect(0, 0, W, Hh); label(g, '易碎品', W / 2, Hh / 2, Hh * .55, '#7a1a10'); }, { p: [0, .38, .452] });
});
export const createLitter = () => prop('litter', P => { P.add(new T.IcosahedronGeometry(.2, 0), WHITE); P.add(new T.IcosahedronGeometry(.12, 0), 0xe9e4d4, { p: [.13, .05, .06] }); }, .016);
export const createTurret = () => prop('turret', (P, D) => {
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; P.add(G.tube([[0, .7, 0], [Math.sin(a) * .34, 0, Math.cos(a) * .34]], .025, 6), DARK); }
  P.add(G.box(.42, .26, .5, .05), 0x6fb2ff, { p: [0, .86, 0] });
  P.add(G.cyl(.1, .12, .14, 14), 0x203048, { p: [0, .86, .3], r: [H, 0, 0] });
  P.add(G.ball(.06), 0xfff3a0, { p: [0, .86, .38], edge: .01 });
  D.add(.3, .12, (g, W, Hh) => { g.fillStyle = '#6fb2ff'; g.fillRect(0, 0, W, Hh); label(g, '投影中', W / 2, Hh / 2, Hh * .6, '#0a2a50'); }, { p: [.212, .86, 0], r: [0, H, 0], res: 500 });
});
export const createDrone = () => prop('drone', P => {
  P.add(G.box(.34, .1, .34, .04), 0x4a5468, { p: [0, 0, 0] });
  P.add(G.ball(.07), 0x5fe08a, { p: [0, -.06, .14], edge: .01 });
  for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) { P.add(G.cyl(.02, .02, .08, 6), DARK, { p: [x, .06, z] }); P.add(G.box(.26, .012, .04, .005), METAL, { p: [x, .1, z], r: [0, x * z > 0 ? .6 : -.6, 0], edge: .008 }); }
}, .014);
export const createStaple = () => prop('staple', P => { P.add(G.box(.5, .08, .08, .02), METAL, { p: [0, 0, 0] }); for (const s of [-1, 1]) P.add(G.box(.08, .08, .22, .02), METAL, { p: [s * .21, 0, -.08] }); }, .014);
export const createElevator = () => prop('elevator', (P, D) => {
  P.add(G.box(3.2, 3.2, .4, .06), 0xb8c3d4, { p: [0, 1.6, 0] });
  P.add(G.box(2.3, 2.6, .1, .03), 0xdde6f2, { p: [0, 1.3, .22] });
  P.add(G.box(.04, 2.6, .12, .01), 0x8d99b3, { p: [0, 1.3, .24] });
  D.add(1.2, .4, (g, W, Hh) => { g.fillStyle = '#1c9a52'; g.fillRect(0, 0, W, Hh); label(g, '電梯 ▼ 下一層', W / 2, Hh / 2, Hh * .5, '#ffffff', { max: W * .92 }); }, { p: [0, 2.92, .205], res: 300 });
});
