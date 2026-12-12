// 同事的 3D 模型（元宇宙同一份 glb）：切成關節、坐在辦公椅上雙手握槍。
// 切關節的做法照 pixel-plaza/index.html 的 attach3d（節點名 machi_<部位>__<材質>[_n]，_n＝模型自帶外框不另外描）。
import { GLTFLoader } from '../../character-studio/vendor/GLTFLoader.js';
import { mergeGeometries } from '../../character-studio/vendor/BufferGeometryUtils.js';
import { CHARS, PIVOT3D, MANNEQUIN } from './config.js?v=3';
import { gfxLevel } from './gfx-level.js';
const PBR = gfxLevel() !== 'low';   // 中／高畫質：人物也吃燈光與陰影
const T = window.THREE;

export const MODEL_K = .25;      // 模型單位 → 公尺（站高約 1.5 公尺）
const INK = .085;                // 外框厚度（模型單位）
const cache = new Map();

function solidPart(g, uv, img) {   // 髮殼外框只保留貼圖上不透明的三角形
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const a = x.getImageData(0, 0, cv.width, cv.height).data, ix = g.index.array, keep = [];
  const on = (u, v) => a[(Math.min(cv.height - 1, Math.max(0, v * cv.height | 0)) * cv.width + Math.min(cv.width - 1, Math.max(0, u * cv.width | 0))) * 4 + 3] > 200;
  for (let i = 0; i < ix.length; i += 3) {
    const t = [ix[i], ix[i + 1], ix[i + 2]], U = t.map(k => uv.getX(k)), V = t.map(k => uv.getY(k));
    if (t.every((_, j) => on(U[j], V[j])) && on((U[0] + U[1] + U[2]) / 3, (V[0] + V[1] + V[2]) / 3)) keep.push(...t);
  }
  g.setIndex(keep); return g;
}

async function loadParts(name) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const url = CHARS[name].url, loader = new GLTFLoader();
    // 預覽站不能放 .glb 時，模型改成 base64 的 .js 模組（export default '…'）
    const gltf = /\.js(\?|$)/.test(url) ? await loader.parseAsync(Uint8Array.from(atob((await import(new URL(url, document.baseURI).href)).default), c => c.charCodeAt(0)).buffer, '') : await loader.loadAsync(url);
    gltf.scene.updateMatrixWorld(true);
    const light = new T.Vector3(-.4, .75, .55).normalize(), parts = {}, extraMats = [];
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const limb = (/machi_([A-Za-z]+)__/.exec(o.name) || [0, 'body'])[1], P = parts[limb] ||= { solid: [], ink: [], extra: [] };
      const src = o.material, mname = src.name, geo = o.geometry.clone().applyMatrix4(o.matrixWorld), outline = !/_n(_\d+)?$/.test(o.name) && mname !== 'bang';
      if (!geo.index) { const idx = []; for (let i = 0; i < geo.attributes.position.count; i++) idx.push(i); geo.setIndex(idx); }
      const pos = geo.attributes.position, nor = geo.attributes.normal;
      const inked = () => { const g = new T.BufferGeometry(), a = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) a.set([pos.getX(i) + nor.getX(i) * INK, pos.getY(i) + nor.getY(i) * INK, pos.getZ(i) + nor.getZ(i) * INK], i * 3);
        g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setIndex(geo.index.clone()); return g; };
      if (src.emissiveMap || src.map) {   // 臉、頭髮：貼圖
        const map = src.emissiveMap || src.map, cut = mname !== 'face';
        P.extra.push({ geo, map, cut });
        if (outline && cut && map.image) P.ink.push(solidPart(inked(), geo.attributes.uv, map.image));
        else if (outline) P.ink.push(inked());
        return;
      }
      const col3 = src.color.clone().add(src.emissive ? src.emissive.clone().multiplyScalar(src.emissiveIntensity ?? 1) : new T.Color(0)), col = new Float32Array(pos.count * 3), n = new T.Vector3();
      for (let i = 0; i < pos.count; i++) { const k = PBR ? 1 : .9 + .16 * Math.max(0, n.fromBufferAttribute(nor, i).dot(light)); col.set([col3.r * k, col3.g * k, col3.b * k], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', pos.clone()); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('normal', nor.clone()); g.setIndex(geo.index.clone()); P.solid.push(g);
      if (outline) P.ink.push(inked());
    });
    for (const P of Object.values(parts)) { P.solidGeo = P.solid.length ? mergeGeometries(P.solid) : null; P.inkGeo = P.ink.length ? mergeGeometries(P.ink) : null; }
    return parts;
  })());
  return cache.get(name);
}

let flatMat = null, inkMat = null, dummyMat = null;
function mats() {
  if (flatMat) return;
  flatMat = PBR ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0 }) : new T.MeshBasicMaterial({ vertexColors: true });
  dummyMat = PBR ? new T.MeshStandardMaterial({ color: 0x9aa3ad, roughness: .45, metalness: .1 }) : new T.MeshLambertMaterial({ color: 0x9aa3ad });   // 代班假人：灰色、不畫臉
  inkMat = new T.MeshBasicMaterial({ color: 0x0b0807, side: T.BackSide });
  inkMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz += normalize(mvPosition.xyz) * 0.03; gl_Position = projectionMatrix * mvPosition;'); };
  inkMat.customProgramCacheKey = () => 'tps-ink';
}

/**
 * 坐姿人物：回傳 { group, J, pose(state) }。group 原點＝椅子坐墊中心地面，正面朝 +Z。
 * seatY：坐墊上緣高度（公尺）。
 */
export async function createPerson(name, seatY = .6) {
  mats();
  const dummy = !CHARS[name]; if (dummy) name = MANNEQUIN;   // 沒有 3D 模型的帳號（含訪客）
  const parts = await loadParts(name), PV = CHARS[name].pivot || PIVOT3D;
  const group = new T.Group(), root = new T.Group(); group.add(root);
  root.scale.setScalar(MODEL_K);
  root.position.y = seatY - PV.hips[1] * MODEL_K + .05;
  root.position.z = .02;
  const joint = (id, parent, from = [0, 0, 0]) => { const g = new T.Group(), p = PV[id]; g.position.set(p[0] - from[0], p[1] - from[1], p[2] - from[2]); parent.add(g); return g; };
  const tintMats = [];
  const fill = (g, id, at) => {
    const P = parts[id]; if (!P) return;
    const add = m => { m.position.set(-at[0], -at[1], -at[2]); g.add(m); };
    if (P.solidGeo) add(new T.Mesh(P.solidGeo, dummy ? dummyMat : flatMat));
    if (P.inkGeo && !dummy) add(new T.Mesh(P.inkGeo, inkMat));
    if (dummy) { for (const e of P.extra) if (!e.cut) add(new T.Mesh(e.geo, dummyMat)); return; }   // 臉畫成空白、不畫頭髮
    for (const e of P.extra) { const o = { map: e.map, alphaTest: e.cut ? .5 : 0, side: e.cut ? T.DoubleSide : T.FrontSide }, m = PBR ? new T.MeshStandardMaterial({ ...o, roughness: .75, emissive: 0xffffff, emissiveMap: e.map, emissiveIntensity: .25 }) : new T.MeshBasicMaterial(o); tintMats.push(m); add(new T.Mesh(e.geo, m)); }
  };
  const J = { legL: joint('legL', root), legR: joint('legR', root), upper: joint('hips', root) };
  for (const id of ['armL', 'armR', 'head']) J[id] = joint(id, J.upper, PV.hips);
  fill(J.upper, 'body', PV.hips);
  for (const id of ['legL', 'legR', 'armL', 'armR', 'head']) fill(J[id], id, PV[id]);
  group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  // 坐姿：大腿往前平放、小腿垂下靠滾輪；雙手往前握槍
  let t0 = Math.random() * 9;
  function pose(s = {}) {
    const t = (t0 += s.dt || 0), lean = s.lean || 0, spin = s.spin || 0, hurt = s.hurt || 0, fire = s.fire || 0;
    J.legL.rotation.set(-1.42 + Math.sin(t * 2) * .02, 0, .08); J.legR.rotation.set(-1.42 - Math.sin(t * 2) * .02, 0, -.08);
    J.upper.rotation.set(-.06 + lean * .25 + hurt * .2, s.twist || 0, (s.roll || 0) * .3);
    J.upper.scale.y = 1 + Math.sin(t * 2.4) * .01;
    const aim = s.aim ?? 1, kick = fire * .12;
    J.armL.rotation.set(-1.25 * aim - .2 + kick + spin * .6, 0, -.32 * aim + spin * 1.2);
    J.armR.rotation.set(-1.32 * aim - .2 + kick + spin * .6, 0, .3 * aim - spin * 1.2);
    J.head.rotation.set(-(s.pitch || 0) * .5 - .05, (s.look || 0) * .5, 0);
  }
  pose();
  return { group, J, pose, tint: c => tintMats.forEach(m => m.color.set(c)) };
}
