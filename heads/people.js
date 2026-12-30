// 新同事做好角色後，人物清單會存在這台裝置（元宇宙和遊戲入口視窗都會更新），開場先把他們加進角色名單。
import * as L from './logic.js';
try { L.addPeople?.(Object.keys(JSON.parse(localStorage.getItem('plazaCloudChars') || 'null')?.characters || {}).filter(n => n !== '設計測試組' && n.length <= 12)); } catch (e) {}
