// 椅戰到底（3D 版）數值與存檔測試：node fps/tps-test.mjs
import assert from 'node:assert/strict';
import * as C from './tps/config.js';
import { newSave, cleanSave, createStore } from './tps/save.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

t('角色、武器、樓層資料完整', () => {
  assert.equal(C.CHAR_IDS.length, 6);
  for (const c of Object.values(C.CHARS)) { assert.ok(c.url.endsWith('.glb') || c.url.includes('.glb?')); assert.ok(c.ult.n && c.passive); }
  assert.deepEqual(C.WEAPON_IDS, ['stapler', 'shotgun', 'ruler', 'phone', 'laser', 'mouse']);
  assert.equal(C.WEAPONS.stapler.price, 0);
  assert.equal(C.FLOORS.length, 3);
  for (const f of C.FLOORS) { for (const k of [...Object.keys(f.mobs), ...Object.keys(f.late), f.mini, f.boss]) assert.ok(C.MOBS[k], k); assert.ok(C.MOBS[f.boss].boss); }
});
t('難度隨時間與樓層上升，同時隻數有上限', () => {
  const a = C.pace(0, 0), b = C.pace(0, 200), c = C.pace(2, 200);
  assert.ok(b.hpMul > a.hpMul && c.hpMul > b.hpMul && b.perSec > a.perSec);
  assert.ok(c.alive <= C.MAX_ALIVE);
});
t('升級三選一：不重複、不超過上限、滿了給便當', () => {
  const st = { lv: {}, sides: {}, weapon: 'stapler' };
  for (let i = 0; i < 200; i++) { const o = C.rollUpgrades(st); assert.equal(new Set(o).size, o.length); assert.ok(o.length === 3); assert.ok(!o.includes('side:stapler')); }
  const full = { lv: Object.fromEntries(Object.entries(C.UPGRADES).map(([k, u]) => [k, u.max])), sides: { shotgun: 5, ruler: 5 }, weapon: 'stapler' };
  assert.deepEqual(C.rollUpgrades(full), ['heal']);
  const two = { lv: {}, sides: { shotgun: 1, ruler: 2 }, weapon: 'stapler' };
  for (let i = 0; i < 100; i++) for (const id of C.rollUpgrades(two)) if (id.startsWith('side:')) assert.ok(['side:shotgun', 'side:ruler'].includes(id), '最多兩把副武器');
});
t('主武器傷害與射速都滿才進化', () => {
  assert.equal(C.canEvolve({ lv: { dmg: 5, rate: 4 } }), false);
  assert.equal(C.canEvolve({ lv: { dmg: 5, rate: 5 } }), true);
  assert.equal(C.canEvolve({ lv: { dmg: 5, rate: 5 }, evolved: true }), false);
});
t('經驗需求遞增；整局約 20～30 級', () => {
  let sum = 0, lv = 1; for (; lv < 60 && sum < 1500; lv++) { assert.ok(C.xpNeed(lv + 1) > C.xpNeed(lv)); sum += C.xpNeed(lv); }
  assert.ok(lv > 18 && lv < 40, String(lv));
});
t('金幣結算', () => {
  const r = { kills: 400, elites: 3, minis: 1, bosses: 1, floors: 1, quests: 2, win: false };
  const c = C.runCoins(r); assert.ok(c > 100 && c < 400, String(c));
  assert.equal(C.runCoins(r, true), Math.round(c * 1.25));
  assert.ok(C.upCost(9) > C.upCost(0));
});
t('存檔清理：壞資料不會讓遊戲壞掉', () => {
  assert.deepEqual(cleanSave(null), newSave());
  const s = cleanSave({ coins: -5, up: { seat: 99, bogus: 3 }, weapons: ['shotgun', 'nope'], weapon: 'laser', skills: ['slam'], skill: 'slam', perks: ['revive', 'study'], equip: ['revive', 'study', 'revive'], slots: 1, char: '路人', best: 9 });
  assert.equal(s.coins, 0); assert.equal(s.up.seat, C.CHAIR_UP.seat.max); assert.ok(!('bogus' in s.up));
  assert.deepEqual(s.weapons, ['stapler', 'shotgun']); assert.equal(s.weapon, 'stapler');
  assert.equal(s.skill, 'slam'); assert.deepEqual(s.equip, ['revive']); assert.equal(s.char, 'Noise'); assert.equal(s.best, 3);
});
t('存檔讀寫', () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const st = createStore(storage); st.set({ ...st.get(), coins: 321, char: 'Amber' });
  const again = createStore(storage); assert.equal(again.get().coins, 321); assert.equal(again.get().char, 'Amber');
});
console.log(`\n${n} 項通過`);
