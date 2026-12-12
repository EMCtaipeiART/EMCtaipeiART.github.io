// 舊的立體造型模組（kit.js／guns.js／mobs3d.js）用全域 window.THREE（原本是 r128）。
// 新版用 r170：先把它掛到 window.THREE，補上 r170 已移除的常數，再載入那些模組。
// 畫質「中／高」時把舊模組的卡通材質（MeshToonMaterial）換成寫實的 PBR 材質，才吃得到陰影、環境反射。
import * as T0 from 'three';
import { gfxLevel } from './gfx-level.js';
const THREE = { ...T0, LuminanceFormat: T0.RedFormat };
if (gfxLevel() !== 'low') {
  THREE.MeshToonMaterial = class extends T0.MeshStandardMaterial {
    constructor(o = {}) { const { gradientMap, ...rest } = o; super({ roughness: .62, metalness: .04, ...rest }); }
  };
}
window.THREE = THREE;
export default THREE;
