// 規則測試：node heads/test.mjs（不需要瀏覽器）。技能平衡模擬要開瀏覽器跑，做法寫在 README.md。
import assert from 'node:assert/strict';
import { skillVal, levelMult, baseScore, STAGE_OPEN, ATTACKS, TRAITS, traitMult, nearBonus, dayKey, dailyFor, freshDaily, dailyAfterGame, DAILY_POOL, ticketsLeft, mergeSave, CHARS, byId, GROUPS, SKILL_MAX, STARTER_PULLS, GACHA_PRICE, DUP_REFUND, skillText, gaugeOf, clearScore, linkMult, bubbleFor,
  STAGES, DIFFS, monsterFor, stageOpen, winStage, nextStage, linkDamage, pull, applyPull, freshSave, readSave, boardTypes, addExp, expNeed, LEVEL_MAX, goldForScore, weekKey, rng, isGhost, SAVE_VERSION,
  setGone, roster, liveOwned, compensateGone, addPeople, greetNew, newSkillOf, NEW_SKILLS, PALS, BOND, bondLv, bondGain, palNeed, palOf, cloudPart } from './logic.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

t('25 位角色、名字不重複、每位都有技能文字', () => {
  assert.equal(CHARS.length, 25);
  assert.equal(new Set(CHARS.map(c => c.id)).size, 25);
  assert.equal(CHARS.filter(c => c.group === '寵物').length, 4);
  for (const c of CHARS) {
    assert.ok(GROUPS.includes(c.group), c.id);
    for (let lv = 1; lv <= SKILL_MAX; lv++) { assert.ok(skillText(c.id, lv).length > 4, c.id); assert.ok(gaugeOf(c.id, lv) >= 5, c.id); }
    assert.ok(gaugeOf(c.id, 6) <= gaugeOf(c.id, 1), `${c.id} 技能升級後量表不能變長`);
  }
});
t('分數：連越長每顆越值錢', () => {
  assert.equal(linkMult(3), 1);
  assert.ok(clearScore(Array(10).fill(100), 10, 0, false) / 10 > clearScore(Array(3).fill(100), 3, 0, false) / 3);
  assert.equal(clearScore([100, 100, 100], 3, 0, true), 900);
  assert.equal(bubbleFor(6), ''); assert.equal(bubbleFor(7), 'small'); assert.equal(bubbleFor(10), 'big'); assert.equal(bubbleFor(13), 'star');
});
t('新手轉蛋：前 5 次一定是新角色', () => {
  for (let seed = 1; seed < 50; seed++) {
    const save = freshSave('Machi'), r = rng(seed);
    for (let i = 0; i < STARTER_PULLS; i++) assert.equal(applyPull(save, pull(save.owned, r, true)).result, 'new');
    assert.equal(Object.keys(save.owned).length, 1 + STARTER_PULLS);
  }
});
t('重複的升技能，滿級退遊戲幣', () => {
  const save = freshSave('Anna'), only = () => 0;   // 一直抽到第一位（Machi）
  applyPull(save, pull(save.owned, only));
  for (let i = 1; i < SKILL_MAX; i++) assert.equal(applyPull(save, pull(save.owned, only)).result, 'skill');
  assert.equal(save.owned.Machi.skill, SKILL_MAX);
  const coins = save.coins; assert.equal(applyPull(save, pull(save.owned, only)).result, 'refund'); assert.equal(save.coins, coins + DUP_REFUND);
});
t('訪客沒有角色，本人一開始就有自己', () => {
  assert.equal(freshSave('').main, ''); assert.equal(freshSave('廖秦葦').main, '廖秦葦');
  assert.equal(freshSave('坂本龍喵').main, '坂本龍喵', 'freshSave 本身不擋，身分判斷在 main.js 只認同事');
});
t('盤面 5 種：沒收集滿時請沒收集到的同事客串，不放透明人', () => {
  const save = freshSave('Machi'), types = boardTypes(save, rng(3));
  assert.equal(types.length, 5); assert.equal(types[0], 'Machi'); assert.equal(new Set(types).size, 5);
  assert.ok(types.every(id => byId[id] && !isGhost(id)));
  assert.equal(boardTypes(save, rng(3), true).length, 4);
});
t('存檔：版本不符或壞掉就重來，數值會被夾住', () => {
  assert.equal(readSave({ v: 0, coins: 999 }, 'Machi').coins, 0);
  const s = readSave({ v: SAVE_VERSION, coins: -5, owned: { Machi: { lv: 999, exp: -1, skill: 99 }, 假人: { lv: 1 } }, main: '假人' }, 'Machi');
  assert.equal(s.coins, 0); assert.equal(s.owned.Machi.lv, LEVEL_MAX); assert.equal(s.owned.Machi.skill, SKILL_MAX); assert.ok(!s.owned['假人']); assert.equal(s.main, 'Machi');
});
t('離職同仁下架：轉不到、不上盤面、主角換回自己，存檔保留，轉蛋券只補一次', () => {
  const raw = { ...freshSave('Machi'), owned: { Machi: { lv: 1, exp: 0, skill: 1 }, 邱品豪: { lv: 5, exp: 3, skill: 3 } }, main: '邱品豪' };
  const s = readSave(raw, 'Machi');
  assert.equal(s.main, 'Machi'); assert.equal(s.owned.邱品豪.lv, 5); assert.deepEqual(liveOwned(s), ['Machi']);
  assert.ok(!roster().some(c => c.id === '邱品豪'));
  for (let i = 0; i < 40; i++) { assert.ok(!boardTypes(s, rng(i)).includes('邱品豪')); assert.notEqual(pull(s.owned, rng(i)).id, '邱品豪'); }
  assert.deepEqual(compensateGone(s), [{ id: '邱品豪', n: 3 }]); assert.equal(s.tix.got, 3);
  assert.deepEqual(compensateGone(s), []);
  const other = mergeSave(readSave(raw, 'Machi'), s, 'Machi');   // 另一台裝置先合併雲端，再補就不會多補
  assert.deepEqual(compensateGone(other), []); assert.equal(other.tix.got, 3);
  setGone([]); assert.equal(readSave(raw, 'Machi').main, '邱品豪', '取消離職就復原'); setGone(['邱品豪']);
});
t('新同事排在寵物前面', () => {
  addPeople(['測試新人']); assert.equal(CHARS.findIndex(c => c.id === '測試新人') + 1, CHARS.findIndex(c => c.group === '寵物'));
  CHARS.splice(CHARS.findIndex(c => c.id === '測試新人'), 1); delete byId.測試新人;
});
t('新夥伴：每人介紹一次送一張券，新玩家與自己不送，換裝置不重複；入門招式依名字固定', () => {
  const names = ['測試甲', '測試乙']; addPeople(names);
  const s = readSave({ ...freshSave('Machi'), starter: 0, stats: { games: 3 } }, 'Machi');
  assert.deepEqual(greetNew(s, 'Machi').sort(), [...names].sort()); assert.equal(s.tix.got, 2); assert.deepEqual(greetNew(s, 'Machi'), []);
  const other = mergeSave(readSave({ ...freshSave('Machi'), starter: 0, stats: { games: 3 } }, 'Machi'), cloudPart(s), 'Machi');
  assert.deepEqual(greetNew(other, 'Machi'), []); assert.equal(other.tix.got, 2);
  const baby = freshSave('Machi'); assert.deepEqual(greetNew(baby, 'Machi'), []); assert.equal(baby.tix.got, 0);
  const self = readSave({ ...freshSave('測試甲'), starter: 0, stats: { games: 1 } }, '測試甲'); assert.deepEqual(greetNew(self, '測試甲'), ['測試乙']);
  assert.equal(byId.測試甲.skill, newSkillOf('測試甲')); assert.equal(new Set(NEW_SKILLS.map(k => k.type)).size, 5);
  const spread = new Set(); for (let i = 0; i < 60; i++) spread.add(newSkillOf('王小' + String.fromCodePoint(0x4e00 + i * 37)).name); assert.equal(spread.size, 5);
  for (const k of NEW_SKILLS) for (const lv of [1, 6, 10]) assert.ok(!/undefined|NaN/.test(k.text(k.val(lv))) && k.gauge[lv - 1] >= 4);
  for (const n of names) { CHARS.splice(CHARS.findIndex(c => c.id === n), 1); delete byId[n]; }
});
t('經驗與等級', () => {
  assert.deepEqual(addExp(1, 0, expNeed(1)), { lv: 2, exp: 0, up: 1 });
  assert.equal(addExp(LEVEL_MAX - 1, 0, 1e9).lv, LEVEL_MAX);
});
t('一局遊戲幣 50～400、週代號從週一開始', () => {
  assert.equal(goldForScore(0), 50); assert.equal(goldForScore(1e9), 400); assert.equal(goldForScore(250000), 250);
  assert.equal(weekKey(Date.UTC(2026, 11, 20, 15)), '2026-12-14');   // 台北 12/20（日）23:00 → 那週一 12/14
  assert.equal(weekKey(Date.UTC(2026, 11, 20, 16)), '2026-12-21');   // 台北 12/21（一）00:00
});
t('存檔合併只增不減（訪客存檔、雲端、另一台裝置）', () => {
  const a = readSave({ v: SAVE_VERSION, coins: 100, owned: { Machi: { lv: 3, exp: 5, skill: 1 } }, main: 'Machi', starter: 0, best: 900, at: 100 }, 'Machi');
  const b = { owned: { Machi: { lv: 1, exp: 0, skill: 4 }, Anna: { lv: 2, exp: 0, skill: 1 } }, main: 'Anna', starter: 5, best: 300, coins: 9999, at: 200 };
  const m = mergeSave(a, b, 'Machi');
  assert.deepEqual(Object.keys(m.owned).sort(), ['Anna', 'Machi']);
  assert.deepEqual(m.owned.Machi, { lv: 3, exp: 5, skill: 4 });
  assert.equal(m.starter, 0); assert.equal(m.best, 900); assert.equal(m.coins, 100); assert.equal(m.main, 'Anna');
  assert.deepEqual(mergeSave(m, b, 'Machi').owned, m.owned);   // 重複合併不會變多
});
t('每日任務：台北日期、每人每天 3 個且含「玩幾局」、進度全部跨局累計', () => {
  assert.equal(dayKey(Date.UTC(2026, 11, 18, 15, 59)), '2026-12-18'); assert.equal(dayKey(Date.UTC(2026, 11, 18, 16)), '2026-12-19');
  const ms = dailyFor('2026-12-18', 'Machi');
  assert.equal(ms.length, 3); assert.ok(ms.some(m => m.id === 'games')); assert.deepEqual(dailyFor('2026-12-18', 'Machi'), ms);
  assert.ok(ms.every(m => DAILY_POOL.includes(m)));
  let d = freshDaily('2026-12-18');
  d = dailyAfterGame(d, { score: 90000, cleared: 120, longest: 8, links: 30, bigLinks: 2, fevers: 1, skills: 2, bubbles: 3, maxCombo: 9 });
  d = dailyAfterGame(d, { score: 60000, cleared: 100, longest: 11, links: 25, bigLinks: 1, fevers: 1, skills: 0, bubbles: 1, maxCombo: 4 });
  assert.equal(d.prog.games, 2); assert.equal(d.prog.clear, 220); assert.equal(d.prog.scoreSum, 150000); assert.equal(d.prog.bigLink, 3); assert.equal(d.prog.links, 55);
  assert.ok(DAILY_POOL.every(m => !['score', 'long', 'combo'].includes(m.id)));   // 不再有單局／連續型任務
  assert.equal(ticketsLeft({ tix: { got: 3, used: 1 } }), 2);
});
t('關卡：規劃 150 關（開放 50）、難度越高血越多出招越快、解鎖順序、首次通關才給獎勵', () => {
  assert.equal(STAGES.length, 150); assert.equal(STAGE_OPEN, 50); assert.equal(DIFFS.length, 3);
  assert.equal(new Set(STAGES.map(s => s.id)).size, 150);
  assert.ok(STAGES.every(s => s.hp > 0 && s.gap >= 6 && s.atks.length >= 1 && s.atks.every(k => ATTACKS[k])));
  assert.ok(STAGES.filter(s => s.no === 10).every(s => s.mon === 'boss'), '每章第 10 關是大魔王');
  assert.ok(monsterFor(50, 'easy').maxHp > monsterFor(10, 'easy').maxHp && monsterFor(50, 'easy').maxHp < monsterFor(10, 'hell').maxHp, '第 5 章簡單比第 1 章地獄好打');
  assert.ok(monsterFor(50, 'hell').acts.every(a => a.n < 15), '後面章節招式數字有上限');
  { const all = freshSave('Machi'); for (let i = 1; i <= 60; i++) all.stages[i] = 3;
    assert.ok(stageOpen(all, 50, 'hell') && !stageOpen(all, 51, 'easy'), '第 51 關還沒開放');
    assert.deepEqual(nextStage(all), { stage: 50, diff: 'hell' }); }
  for (const st of STAGES) {
    const [e, n, h] = DIFFS.map(d => monsterFor(st.id, d.id));
    assert.ok(e.maxHp * 1.5 < n.maxHp && n.maxHp * 1.5 < h.maxHp, st.name); assert.equal(e.acts.length, 1); assert.equal(e.twin, false); assert.equal(h.twin, true); assert.equal(h.canRage, true); assert.ok(h.brk[0] > n.brk[0]); assert.ok(e.gap > n.gap && n.gap > h.gap, st.name);
    assert.ok(e.acts.length >= 1 && e.acts.every(a => a.n > 0), st.name);
  }
  assert.ok(linkDamage(12) / 12 > linkDamage(3) / 3 * 2, '連越長每顆傷害越高');
  const save = freshSave('Machi');
  assert.ok(stageOpen(save, 1, 'easy')); assert.ok(!stageOpen(save, 2, 'easy')); assert.ok(!stageOpen(save, 1, 'normal'));
  assert.deepEqual(nextStage(save), { stage: 1, diff: 'easy' });
  const w = winStage(save, 1, 'easy'); assert.ok(w.first && w.coin > 0); assert.equal(save.coins, w.coin);
  assert.equal(winStage(save, 1, 'easy').coin, 0, '重打不再給');
  assert.ok(stageOpen(save, 2, 'easy') && stageOpen(save, 1, 'normal') && !stageOpen(save, 1, 'hell'));
  const m = mergeSave(readSave({ ...save, v: SAVE_VERSION }, 'Machi'), { stages: { 1: 3, 4: 1, 99: 2, 151: 1 } }, 'Machi');
  assert.deepEqual(m.stages, { 1: 3, 4: 1, 99: 2 });
  const m2 = mergeSave({ ...m, week: 'w1', sweekBest: 10, sbest: 50 }, { week: 'w1', sweekBest: 30, sbest: 20, best: 5 }, 'Machi');
  assert.equal(m2.sweekBest, 30); assert.equal(m2.sbest, 50);
});
t('怪物招式：每關組合不同、第 5 關中魔王、第 10 關大魔王、特性倍率', () => {
  const open = STAGES.slice(0, STAGE_OPEN);
  assert.equal(new Set(open.map(s => s.mon + s.atks.join() + s.trait)).size, STAGE_OPEN, '開放的關卡招式＋特性都不一樣');
  assert.ok(open.every(s => s.boss === (s.no === 10 ? 'big' : s.no === 5 ? 'mid' : '')));
  assert.ok(open.filter(s => s.boss === 'big').every(s => s.rage.length >= 1 && s.rage.every(k => ATTACKS[k] && !s.atks.includes(k))));
  assert.ok(open.every(s => TRAITS[s.trait]));
  { const own = {}; for (const s of STAGES) for (const k of s.atks) (own[k] ||= new Set()).add(s.mon);
    assert.ok(Object.values(own).every(v => v.size === 1), '每一招只屬於一隻怪');
    assert.equal(new Set([...Object.keys(own), ...open.flatMap(s => s.rage)]).size, Object.keys(ATTACKS).length, '沒有用不到的招'); }
  assert.equal(traitMult('combo', { src: 'link', combo: 20 }), 1.8);
  assert.equal(traitMult('long', { src: 'link', n: 7 }), 1); assert.ok(traitMult('long', { src: 'link', n: 8 }) > 1);
  assert.equal(traitMult('bomb', { src: 'bomb' }), 2.5); assert.equal(traitMult('bomb', { src: 'skill' }), 1);
  assert.ok(nearBonus('near') > nearBonus('combo'));
});
t('換裝置：新裝置的空存檔不會蓋掉雲端選的主角，角色合併', () => {
  const cloud = { ...freshSave('Machi'), owned: { Machi: { lv: 3, exp: 0, skill: 2 }, Anna: { lv: 2, exp: 5, skill: 1 } }, main: 'Anna', at: 1000 };
  const fresh = readSave(JSON.parse(JSON.stringify(freshSave('Machi'))), 'Machi');
  assert.equal(fresh.at, 0);
  const m = mergeSave(fresh, cloud, 'Machi');
  assert.equal(m.main, 'Anna'); assert.deepEqual(Object.keys(m.owned).sort(), ['Anna', 'Machi']); assert.equal(m.owned.Machi.lv, 3);
});
t('主角等級倍數：Lv1 ×1、每級 +3%、Lv30 ×1.87；每顆頭基礎分不看等級', () => {
  assert.equal(levelMult(1), 1); assert.equal(levelMult(10), 1.27); assert.equal(levelMult(30), 1.87); assert.equal(levelMult(99), 1.87);
  assert.equal(baseScore(1), baseScore(30));
});
t('技能 Lv10：Lv1～6 數值不變、Lv7～10 只增不減且成長變慢、集氣量至少 4', () => {
  assert.equal(SKILL_MAX, 10);
  assert.equal(skillVal('Machi', 6), .5); assert.equal(skillVal('Anna', 6), 18); assert.equal(gaugeOf('Machi', 6), 20);
  for (const c of CHARS) {
    const n = lv => { const v = skillVal(c.id, lv); return typeof v === 'object' ? Object.values(v).reduce((a, b) => a + b, 0) : v; };
    for (let lv = 7; lv <= 10; lv++) { assert.ok(n(lv) >= n(lv - 1), c.id + lv); assert.ok(gaugeOf(c.id, lv) <= gaugeOf(c.id, lv - 1) && gaugeOf(c.id, lv) >= 4, c.id); }
    assert.ok(skillText(c.id, 10).length > 0);
  }
});
t('寵物夥伴：一次一隻、主角不能兼任、親密度合併只增不減', () => {
  const s = freshSave('Machi'); assert.equal(palOf(s), '');
  s.owned.腸汪 = { lv: 1, exp: 0, skill: 1 }; s.owned.北泡泡 = { lv: 1, exp: 0, skill: 1 };
  assert.equal(palOf(s), '腸汪', '沒選過就帶第一隻'); s.pal = '北泡泡'; assert.equal(palOf(s), '北泡泡');
  s.main = '北泡泡'; assert.equal(palOf(s), '腸汪'); s.pal = 'none'; assert.equal(palOf(s), ''); s.pal = '咪咪喵'; s.main = 'Machi'; assert.equal(palOf(s), '腸汪', '沒擁有的不能帶');
  assert.deepEqual(BOND.map(bondLv), [1, 2, 3, 4, 5]); assert.equal(bondLv(undefined), 1); assert.ok(palNeed(5) < palNeed(1));
  assert.equal(bondGain(false, 'hell'), 1); assert.ok(bondGain(true, 'hell') > bondGain(true, 'easy'));
  const a = readSave({ ...freshSave('Machi'), pal: '腸汪', bond: { 腸汪: 9, 亂寫: 3 }, at: 5 }, 'Machi'); assert.deepEqual(a.bond, { 腸汪: 9 });
  const m = mergeSave(a, { ...cloudPart(a), pal: '北泡泡', bond: { 腸汪: 2, 北泡泡: 4 }, at: 9 }, 'Machi');
  assert.deepEqual(m.bond, { 腸汪: 9, 北泡泡: 4 }); assert.equal(m.pal, '北泡泡');
  for (const st of STAGES) assert.ok(Object.values(PALS).some(p => p.vs.includes(st.mon)), st.mon);
});
assert.ok(GACHA_PRICE > 0);
console.log(`全部 ${n} 項通過`);
