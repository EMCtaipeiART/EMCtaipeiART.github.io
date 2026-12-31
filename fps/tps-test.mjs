// 椅戰到底（3D 版）數值與存檔測試：node fps/tps-test.mjs
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as C from './tps/config.js';
import { newSave, cleanSave, createStore, modelFor, mergeSave, cloudPart } from './tps/save.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

t('人物模型、椅子、武器、樓層資料完整', () => {
  assert.equal(C.CHAR_IDS.length, 6);
  for (const c of Object.values(C.CHARS)) assert.ok(c.url.endsWith('.glb') || c.url.includes('.glb?'));
  assert.ok(C.CHARS[C.MANNEQUIN]);
  assert.equal(C.CHAIR_IDS.length, 6);
  assert.equal(new Set(Object.values(C.CHAIRS).map(c => c.kit)).size, 6, '每張椅子的大絕不同');
  for (const c of Object.values(C.CHAIRS)) { assert.ok(c.ult.n && c.passive && c.rank >= 1); }
  assert.equal(C.CHAIRS.std.price, 0); assert.equal(C.CHAIRS.std.rank, 1);
  for (const id of C.CHAIR_IDS) for (const ext of ['glb', 'webp']) assert.ok(existsSync(new URL(`./tps/models/chairs/${id}.${ext}`, import.meta.url)), `椅子 ${id} 缺 ${ext}`);
  assert.deepEqual(C.WEAPON_IDS, ['stapler', 'shotgun', 'ruler', 'phone', 'laser', 'mouse']);
  assert.equal(C.WEAPONS.stapler.price, 0);
  assert.equal(C.FLOORS.length, 7);
  for (const f of C.FLOORS) { for (const k of [...Object.keys(f.mobs), ...Object.keys(f.late), f.mini, f.boss]) assert.ok(C.MOBS[k], k); assert.ok(C.MOBS[f.boss].boss); }
});
t('七區路線、存檔與多人數值', () => {
  assert.equal(C.LAYOUTS.length, C.FLOORS.length);
  assert.equal(new Set(C.FLOORS.map(f => f.id)).size, 7);
  C.FLOORS.forEach((f, i) => {
    for (const n of [1, 4]) assert.ok(Object.values(C.pace(i, 120, 0, n)).every(v => Number.isFinite(v) || typeof v === 'boolean'));
    assert.equal(cleanSave({ best: i + 1 }).best, i + 1);
  });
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
t('遊戲幣結算（加班難度加成）', () => {
  const r = { kills: 400, elites: 3, minis: 1, bosses: 1, floors: 1, quests: 2, win: false };
  const c = C.runCoins(r); assert.ok(c > 100 && c < 400, String(c));
  assert.equal(C.runCoins(r, true), Math.round(c * 1.25));
  assert.ok(C.runCoins(r, false, 5) > c);
  assert.ok(C.upCost(29) > C.upCost(0));
});
t('職級：一天 4 局、平均 200 年資，約一年升到 60 級', () => {
  const total = C.totalExpTo(C.RANK_MAX), days = total / (4 * 200);
  assert.ok(days > 330 && days < 400, String(days));
  assert.deepEqual(C.rankOf(0), { rank: 1, into: 0, need: C.rankNeed(1) });
  assert.equal(C.rankOf(total).rank, 60); assert.equal(C.rankOf(total - 1).rank, 59);
  const mid = { kills: 600, minis: 1, bosses: 1, floors: 1, quests: 2, win: false }, win = { kills: 1200, minis: 3, bosses: 3, floors: 3, quests: 5, win: true };
  const a = C.runExp(mid), b = C.runExp(win);
  assert.ok(a > 120 && a < 260 && b > 380 && b < 600, a + ' ' + b);
  assert.equal(C.partCap(1), 3); assert.equal(C.partCap(54), 30); assert.equal(C.mastCap(60), 20);
  for (const id of [...C.WEAPON_IDS]) assert.ok(C.WEAPONS[id].rank <= 20);
  assert.equal(C.rankTitle(1), '實習生'); assert.equal(C.rankTitle(60), '董事長');
});
t('多人與加班：人越多怪越多越硬，魔王另外加', () => {
  const one = C.pace(1, 100), four = C.pace(1, 100, 0, 4), ot = C.pace(1, 100, 10);
  assert.ok(four.hpMul > one.hpMul && four.alive > one.alive && four.perSec > one.perSec);
  assert.ok(ot.hpMul > one.hpMul && ot.dmgMul > one.dmgMul);
  assert.ok(C.coop(4).boss > C.coop(4).hp && C.coop(1).hp === 1);
  assert.ok(four.alive <= 100, '快照封包裝得下');
});
t('帳號對應 3D 人物（大小寫不拘），沒有模型回傳 null', () => {
  assert.equal(modelFor(['machi']), 'Machi'); assert.equal(modelFor(['', 'noise']), 'Noise'); assert.equal(modelFor(['路人']), null);
});
t('存檔清理：壞資料不會讓遊戲壞掉', () => {
  assert.deepEqual(cleanSave(null), newSave());
  const s = cleanSave({ coins: -5, up: { seat: 99, bogus: 3 }, weapons: ['shotgun', 'nope'], weapon: 'laser', skills: ['slam'], skill: 'slam', perks: ['revive', 'study'], equip: ['revive', 'study', 'revive'], slots: 1, chairs: ['gamer', 'x'], chair: 'mesh', best: 9, ot: 99, otSel: 50, gold: { id: 'bad id!' } });
  assert.equal(s.coins, 0); assert.equal(s.up.seat, C.CHAIR_UP.seat.max); assert.ok(!('bogus' in s.up));
  assert.deepEqual(s.weapons, ['stapler', 'shotgun']); assert.equal(s.weapon, 'stapler');
  assert.equal(s.skill, 'slam'); assert.deepEqual(s.equip, ['revive']); assert.equal(s.best, 7);
  assert.deepEqual(s.chairs, ['std', 'gamer']); assert.equal(s.chair, 'std'); assert.equal(s.ot, C.OT_MAX); assert.equal(s.otSel, C.OT_MAX); assert.equal(s.gold, null);
  const g = cleanSave({ gold: { id: 'abc123xyz', earn: 5, spend: 2, shown: 9, first: 1 } }); assert.equal(g.gold.earn, 5);
});
t('存檔讀寫', () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const st = createStore(storage); st.set({ ...st.get(), coins: 321, exp: 5000, chairs: ['std', 'exec'], chair: 'exec' });
  const again = createStore(storage); assert.equal(again.get().coins, 321); assert.equal(again.get().chair, 'exec'); assert.equal(again.get().exp, 5000);
});
import { createChain, advanceChain } from './tps/chain.js';
t('個人連擊每五擊回充，四秒中斷，保留單局紀錄', () => {
  const chain = createChain();
  for (let i = 1; i <= 10; i++) assert.equal(advanceChain(chain, i), i % 5 === 0);
  assert.equal(advanceChain(chain, 14), false);
  assert.equal(chain.count, 1);
  assert.equal(chain.best, 10);
  assert.equal(chain.bonuses, 2);
  assert.equal(createChain().best, 0);
});
t('跨裝置存檔合併：舊裝置不會蓋掉新進度，遊戲幣留本機', () => {
  const pc = cleanSave({ at: 100, exp: 5000, best: 5, runs: 40, kills: 900, up: { seat: 6 }, weapons: ['stapler', 'laser'], chairs: ['std', 'gamer'], chair: 'gamer', weapon: 'laser', coins: 999, ot: 3 });
  const phone = cleanSave({ at: 50, exp: 300, best: 1, runs: 2, up: { seat: 1, wheel: 2 }, chairs: ['std', 'sofa'], chair: 'sofa', coins: 10, gold: { id: 'abcdef12', earn: 5, spend: 0, shown: 10, first: 0 } });
  const m = mergeSave(phone, cloudPart(pc));
  assert.equal(m.exp, 5000); assert.equal(m.best, 5); assert.equal(m.runs, 40); assert.equal(m.ot, 3);
  assert.deepEqual(m.up, { seat: 6, wheel: 2 });
  assert.deepEqual([...m.chairs].sort(), ['gamer', 'sofa', 'std']);
  assert.equal(m.chair, 'gamer', '裝備選擇看較新的那份'); assert.equal(m.weapon, 'laser');
  assert.equal(m.coins, 10, '遊戲幣是錢包鏡像，留本機'); assert.equal(m.gold.id, 'abcdef12');
  assert.equal(cloudPart(pc).coins, undefined); assert.equal(cloudPart(pc).gold, undefined);
  assert.deepEqual(mergeSave(m, cloudPart(phone)), m, '再合併一次不會變');
  const mem = new Map(), st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const s = createStore(st); s.set({ ...s.get(), exp: 10 });
  assert.ok(s.get().at > 0);
  assert.equal(s.merge(cloudPart(pc)), true); assert.equal(s.get().exp, 5000);
  assert.equal(s.merge(cloudPart(pc)), false);
});
t('登入後認領這台裝置的舊紀錄（未登入、其他名字）並刪掉未登入那份', () => {
  const mem = new Map(), st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  mem.set('emcChairSaveV1:_guest', JSON.stringify(cleanSave({ at: 10, exp: 800, kills: 50, chairs: ['std', 'sofa'], coins: 77 })));
  mem.set('emcChairSaveV1:machi', JSON.stringify(cleanSave({ at: 20, exp: 9000, best: 4, runs: 30, up: { seat: 5 }, weapons: ['stapler', 'laser'] })));
  mem.set('emcChairSaveV1:別人', JSON.stringify(cleanSave({ exp: 99999 })));
  mem.set('emcChairSaveV1:Machi', JSON.stringify(cleanSave({ at: 5, exp: 100, coins: 12 })));
  const s = createStore(st, 'Machi', ['Machi', 'machi']);
  assert.equal(s.get().exp, 9000); assert.equal(s.get().best, 4); assert.equal(s.get().kills, 50); assert.equal(s.get().up.seat, 5);
  assert.deepEqual([...s.get().chairs].sort(), ['sofa', 'std']); assert.ok(s.get().weapons.includes('laser'));
  assert.equal(s.get().coins, 12, '遊戲幣只留目前帳號那份');
  assert.ok(!mem.has('emcChairSaveV1:_guest'), '未登入紀錄只被認領一次'); assert.ok(mem.has('emcChairSaveV1:machi'));
  assert.equal(JSON.parse(mem.get('emcChairSaveV1:Machi')).exp, 9000, '合併結果有寫回');
  assert.equal(s.cloud().exp, 9000, '下次同步會把舊紀錄送上雲端');
  const g = createStore(st, '_guest'); assert.equal(g.get().exp, 0, '未登入不會去讀別人的存檔');
});
console.log(`\n${n} 項通過`);
