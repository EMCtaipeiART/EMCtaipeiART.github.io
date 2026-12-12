// Higgsfield 圖轉 3D 生成的寫實家具（GLB）。模型放在 fps/tps/models/，有列在 MODELS 才會載入。
// 擺放位置對齊 world.js 的碰撞方塊；模型載入前場景照常可玩（程式建模的家具先頂著）。
import { GLTFLoader } from '../../character-studio/vendor/GLTFLoader.js';
import { gfxLevel } from './gfx-level.js';
const T = window.THREE;

/** id → { file, fit: 放好後的外框尺寸 [寬 x, 高 y, 深 z]（公尺，對齊碰撞方塊）} ；模型正面朝 +z */
export const MODELS = {
  desk: { file: 'desk.glb?v=1', fit: [2.5, 1.22, 1.2] },        // 桌面高約 .75
  plant: { file: 'plant.glb?v=1', fit: [1.15, 1.95, 1.15] },
  copier: { file: 'copier.glb?v=1', fit: [1.1, 1.5, .9] },
  cabinet: { file: 'cabinet.glb?v=1', fit: [.9, 1.6, .75] },
  vending: { file: 'vending.glb?v=1', fit: [1.6, 2.4, 1.1] },
  sofa: { file: 'sofa.glb?v=1', fit: [3.4, .95, 1.15] },
};
export const hasModel = id => gfxLevel() !== 'low' && !!MODELS[id];
/** 擺放位置由 world.js 建走廊時一起算好，傳 [id, x, z, 轉向(rad)] 清單進來 */

const cache = new Map(), loader = new GLTFLoader();
function load(id) {
  if (!cache.has(id)) {
    const m = MODELS[id];
    cache.set(id, loader.loadAsync(new URL(`./models/${m.file}`, import.meta.url).href).then(g => {
      const root = g.scene, box = new T.Box3().setFromObject(root), size = box.getSize(new T.Vector3());
      root.scale.set(m.fit[0] / size.x, m.fit[1] / size.y, m.fit[2] / size.z);
      const b2 = new T.Box3().setFromObject(root), c = b2.getCenter(new T.Vector3());
      root.position.set(-c.x, -b2.min.y, -c.z);
      const wrap = new T.Group(); wrap.add(root);
      wrap.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; o.userData.shared = true;
        const mt = o.material; if (!mt) return;
        // 圖轉 3D 的模型常把底色也塞進自發光貼圖，會整個發亮：只保留真的要亮的（m.glow）
        if (!m.glow) { mt.emissiveMap = null; mt.emissive?.setHex(0); } else mt.emissiveIntensity = m.glow;
        mt.side = T.FrontSide; mt.envMapIntensity = .8;
      });
      return wrap;
    }).catch(e => { console.warn('家具模型載入失敗', id, e); return null; }));
  }
  return cache.get(id);
}

export function placeProps(list, group) {
  if (gfxLevel() === 'low') return;
  for (const [id, x, z, ry] of list) {
    if (!MODELS[id]) continue;
    load(id).then(t => { if (!t || !group.parent) return; const o = t.clone(); o.position.set(x, 0, z); o.rotation.y = ry; group.add(o); });
  }
}

// 一進遊戲就先載入（中／高畫質），換樓層時家具不會晚一步才冒出來
if (gfxLevel() !== 'low') for (const id of Object.keys(MODELS)) load(id);
