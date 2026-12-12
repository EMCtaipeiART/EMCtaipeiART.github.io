// 舊的立體造型模組（kit.js／guns.js／mobs3d.js）用全域 window.THREE（原本是 r128）。
// 新版用 r170：先把它掛到 window.THREE，補上 r170 已移除的常數，再載入那些模組。
import * as T0 from 'three';
const THREE = { ...T0, LuminanceFormat: T0.RedFormat };
window.THREE = THREE;
export default THREE;
