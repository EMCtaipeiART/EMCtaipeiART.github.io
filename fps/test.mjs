// 規則測試與平衡模擬：node fps/test.mjs（加 --long 會多印長期養成的模擬）
import assert from 'node:assert/strict';
import * as D from './data.js';
import { Horde, fireWeapon, procHits, explode, nearestMob, angleTo, moveCircle, blocked, applySnapshot } from './sim.js';
import { play as arenaPlay } from './arena.mjs';
import { newHero, mods, heal, addShield, hurt, tick } from './hero.js';

const pass = name => console.log('通過：' + name);
const seeded = n => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
const rich = (o = {}) => ({ ...D.newSave(), earned: 1e12, gems: 1e5, ...o });

// ── 金幣、商店 ──
{
  assert.equal(D.coinFor('grunt', false, 1, 1), 10);
  assert.ok(D.coinFor('brute', false, 1, 1) > D.coinFor('grunt', false, 1, 1));
  // 金幣和血量一起成長，越後面不會越打越虧
  for (const ch of [2, 5, 12, 25]) assert.ok(Math.abs(D.coinFor('boss', false, ch, 1) / D.waveInfo(ch, 1).hpMul / D.MON.boss.coin - 1) < .02, '第 ' + ch + ' 章金幣比例');
  let s = D.newSave();
  assert.equal(D.shop(s, 'weapon', 'mouse'), '金幣不夠');
  s.earned = 1000;
  s = D.shop(s, 'weapon', 'mouse');
  assert.equal(s.w, 'mouse'); assert.equal(D.coins(s), 600);
  s = D.shop(s, 'upgrade', 'mouse');
  assert.equal(s.lv.mouse, 2); assert.equal(D.coins(s), 520);
  assert.equal(D.shop(s, 'pack', 'build'), '金幣不夠');
  assert.equal(D.shop(s, 'upgrade', 'phone'), '要先買這把武器');
  s = D.shop(s, 'weapon', 'stapler');   // 換回已擁有的不扣錢
  assert.equal(D.coins(s), 520);
  pass('金幣與商店');
}
// ── 無上限升級與突破 ──
{
  let s = rich({ gems: 0 });
  s = D.shop(s, 'upgrade', 'stapler', 'max');
  assert.equal(s.lv.stapler, 10, '連升要停在突破關卡');
  assert.equal(D.shop(s, 'upgrade', 'stapler'), '結晶不夠，打倒魔王可以拿到');
  s.gems = D.upgradeGems(10);
  s = D.shop(s, 'upgrade', 'stapler');
  assert.equal(s.lv.stapler, 11); assert.equal(D.gemsLeft(s), 0); assert.equal(D.tierOf(11), 1);
  s = { ...s, gems: 1e5 };
  while (s.lv.stapler < 60) s = D.shop(s, 'upgrade', 'stapler', 'max');
  assert.ok(s.lv.stapler >= 60 && D.tierOf(s.lv.stapler) >= 5);
  for (let lv = 1; lv < 120; lv++) {
    assert.ok(D.upgradeCost(lv + 1) > D.upgradeCost(lv), '升級費要越來越貴 ' + lv);
    for (const id of Object.keys(D.WEAPONS)) assert.ok(D.weaponDps(id, lv + 1) >= D.weaponDps(id, lv), id + ' 升級不能變弱 ' + lv);
  }
  assert.ok(D.weaponDps('stapler', 41) > D.weaponDps('stapler', 31) * 2.5, '每一階火力要明顯成長');
  assert.equal(D.fmt(99999), '99999'); assert.equal(D.fmt(123456), '12.3萬'); assert.equal(D.fmt(3.4e8), '3.4億'); assert.equal(D.fmt(5.6e12), '5.6兆');
  pass('無上限升級與突破');
}
// ── 技能搭配與升級、能力 ──
{
  let s = rich();
  assert.equal(D.shop(s, 'slot', 'frost.s', 'e'), '要先買這個技能包');
  s = D.shop(D.shop(s, 'pack', 'frost'), 'pack', 'copy');
  assert.deepEqual(s.sl, { e: 'copy.e', s: 'copy.s', q: 'copy.q' });
  s = D.shop(s, 'slot', 'frost.s', 'e'); s = D.shop(s, 'slot', 'noise.q', 'q');
  assert.deepEqual(s.sl, { e: 'frost.s', s: 'copy.s', q: 'noise.q' });
  s = D.shop(s, 'slot', 'copy.s', 'e');   // 兩顆鈕互換
  assert.deepEqual(s.sl, { e: 'copy.s', s: 'frost.s', q: 'noise.q' });
  assert.equal(D.shop(s, 'slot', 'frost.q', 'e'), '這顆鈕放不了這一招');
  assert.equal(D.shop(s, 'slot', 'frost.e', 'q'), '這顆鈕放不了這一招');
  const before = D.coins(s);
  s = D.shop(s, 'skill', 'copy.s');
  assert.equal(s.sk['copy.s'], 2); assert.equal(D.coins(s), before - D.skillCost(1));
  assert.ok(D.skillDamage(10) > 2 && D.skillCdMul(30) >= .6);
  const gems = D.gemsLeft(s);
  s = D.shop(s, 'talent', 'hp');
  assert.equal(s.tal.hp, 1); assert.equal(D.gemsLeft(s), gems - D.talentCost(0)); assert.equal(D.maxHp(s), 220);
  for (const ref of Object.keys(D.PACKS).flatMap(p => D.SKILL_KEYS.map(k => p + '.' + k))) assert.ok(D.skillSummary(ref, 5).length > 3, ref);
  pass('技能搭配、招式升級與能力');
}
// ── 舊紀錄轉新版：買過的、升過的、剩下的金幣都不變 ──
{
  const old = { v: 1, earned: 30000, lv: { stapler: 10, mouse: 4, laser: 10 }, packs: ['noise', 'machi', 'frost'], w: 'laser', p: 'frost', best: 18, kills: 900, at: 500 };
  const oldSpent = 400 + 2200 + 4890 * 2 + (80 + 120 + 170) + 600 + 1100;
  const s = D.cleanSave(old);
  assert.equal(D.coins(s), 30000 - oldSpent, '剩餘金幣要一樣');
  assert.equal(D.gemsLeft(s), 0); assert.deepEqual(s.lv, old.lv); assert.deepEqual(s.packs, old.packs);
  assert.deepEqual(s.sl, { e: 'frost.e', s: 'frost.s', q: 'frost.q' }); assert.equal(s.ch, 0); assert.equal(s.best, 18);
  // 舊版遊戲晚一點存上來，不能把新版的搭配和進度蓋掉
  const now = { ...D.shop({ ...s, earned: 40000 }, 'slot', 'noise.q', 'q'), ch: 3, t: 250, gems: 12, at: 600 };
  const merged = D.mergeSave(now, { ...old, at: 900 });
  assert.equal(merged.sl.q, 'noise.q'); assert.equal(merged.ch, 3); assert.equal(merged.t, 250); assert.equal(merged.gems, 12);
  const other = { ...D.newSave(), earned: 1500, packs: ['noise', 'anna'], p: 'anna', best: 12, ch: 3, t: 200, sk: { 'anna.e': 4 }, tal: { hp: 2 }, at: 1 };
  const m2 = D.mergeSave(merged, other);
  assert.equal(m2.t, 200); assert.equal(m2.sk['anna.e'], 4); assert.equal(m2.tal.hp, 2); assert.ok(m2.packs.includes('anna') && m2.packs.includes('frost'));
  const dirty = D.cleanSave({ earned: -5, gems: 'x', lv: { stapler: 99999, nope: 3 }, packs: ['x', 'amber', 'constructor'], w: 'nope', p: 'x', sl: { e: 'amber.q', s: 'nope.s', q: 'frost.q' }, sk: { 'frost.e': 5, 'amber.e': 99 }, tal: { hp: 999, x: 3 }, d: { day: 'bad' } });
  assert.equal(dirty.earned, 0); assert.equal(dirty.gems, 0); assert.equal(dirty.lv.stapler, D.MAX_LV); assert.equal(dirty.w, 'stapler'); assert.equal(dirty.p, 'noise');
  assert.deepEqual(dirty.sl, { e: 'noise.e', s: 'noise.s', q: 'noise.q' }); assert.deepEqual(dirty.sk, { 'amber.e': D.SKILL_MAX }); assert.deepEqual(dirty.tal, { hp: D.TALENTS.hp.max }); assert.equal(dirty.d.day, '');
  pass('舊紀錄轉換與合併');
}
// ── 章節通關與每日任務 ──
{
  let s = D.newSave();
  const a = D.clearChapter(s, 1, 280); s = a.save;
  assert.ok(a.first && s.ch === 1 && s.t === 280 && a.gems === D.firstGems(1));
  const b = D.clearChapter(s, 1, 250); s = b.save;
  assert.ok(!b.first && b.gems === 0 && s.t === 250 && b.coins < a.coins);
  const far = D.clearChapter(s, 9, 100);   // 被帶去打很後面的章節：不解鎖、金幣有上限
  assert.ok(!far.first && far.save.ch === 1 && far.coins === D.chapterBonus(3, false));
  assert.equal(D.dayKey(Date.parse('2026-12-01T16:30:00Z')), '2026-12-02');
  let r = D.progressDaily(s, { k: 149 }, '2026-12-01'); assert.equal(r.done.length, 0);
  r = D.progressDaily(r.save, { k: 1, c: 2, b: 3 }, '2026-12-01'); assert.equal(r.done.length, 3);
  assert.equal(r.save.gems - s.gems, D.MISSIONS.reduce((n, m) => n + m.gems, 0));
  assert.equal(D.progressDaily(r.save, { k: 500, c: 5, b: 5 }, '2026-12-01').done.length, 0, '同一天只發一次');
  assert.equal(D.progressDaily(r.save, { k: 150 }, '2026-12-02').done.length, 1, '隔天重來');
  pass('章節獎勵與每日任務');
}
// ── 地圖：出生門與中央都能走 ──
{
  for (const [x, z] of D.DOORS) assert.ok(!blocked(x * .97, z * .97, .45), '出生門被擋住 ' + [x, z]);
  assert.ok(!blocked(0, 0, .5));
  pass('地圖出生點');
}
// ── 每把武器都打得到前方的怪，滿級比 1 級痛；突破後會暴擊、爆裂 ──
for (const id of Object.keys(D.WEAPONS)) {
  const total = lv => {
    const h = new Horde({ rng: seeded(3) }); h.start(1); h.info = D.waveInfo(1, 1);
    const m = h.spawn('brute', false, 0, -6); m.hp = m.max = 1e12;
    const r = fireWeapon(D.weaponStats(id, lv), { x: 0, z: 0 }, 0, h.mobs, { target: m, rnd: seeded(5) });
    const hits = r.rocket ? explode(0, -6, r.rocket.splash, r.rocket.dmg, h.mobs) : r.hits;
    h.hit(hits);
    return 1e12 - m.hp;
  };
  assert.ok(total(1) > 0, id + ' 打不到');
  assert.ok(total(10) > total(1) * 1.5, id + ' 升級沒有變強');
  assert.ok(total(41) > total(10) * 5, id + ' 高等沒有變強');
}
{
  const st = D.weaponStats('stapler', 25), hits = procHits([{ id: 1, dmg: 100 }], st, () => 0);
  assert.ok(hits[0].crit && hits[0].dmg === 200 && hits[0].pop === 100 * st.pop);
  assert.deepEqual(procHits([{ id: 1, dmg: 100 }], D.weaponStats('stapler', 5), () => 0), [{ id: 1, dmg: 100 }]);
  const h = new Horde({ rng: seeded(2) }); h.start(1); h.info = D.waveInfo(1, 1);
  const a = h.spawn('grunt', false, 0, -6), b = h.spawn('grunt', false, 1, -6);
  h.hit([{ id: a.id, dmg: 999, pop: 999 }]);
  assert.equal(h.mobs.length, 0, '爆裂要波及旁邊'); void b;
}
pass('六把武器命中、升級與突破效果');
// ── 每個技能包的招式在房主端不會出錯，高章節傷害跟得上 ──
for (const pk of Object.keys(D.PACKS)) for (const k of D.SKILL_KEYS) {
  const h = new Horde({ rng: seeded(9) });
  h.start(12); h.info = D.waveInfo(12, 1); h.breakT = 0; h.pending = []; h.spawnT = 99;
  for (let i = 0; i < 8; i++) { const m = h.spawn('brute', false, -3 + i * .9, -5); m.hp = m.max = 1e9; }
  const m = D.powerMul(40) * D.skillDamage(5);
  h.cast({ pk, k, l: 5, x: 0, z: 0, a: 0, tx: 0, tz: -5, m }, 0);
  const players = [{ id: 0, x: 0, z: 0, dead: false }];
  for (let t = 0; t < 5; t += .05) h.step(.05, players);
  assert.ok(h.mobs.every(o => Number.isFinite(o.x) && Number.isFinite(o.z)), pk + '.' + k);
  if (pk === 'machi' && k === 'q') assert.ok(h.mobs.some(o => 1e9 - o.hp > 170 * m * .9), '技能傷害要跟著武器等級');
}
pass('八個技能包招式');

// ── 聯動、護盾、大廳頭像 ──
{
  const me = newHero(200);
  heal(me, .2); assert.equal(me.hp, 200); assert.equal(me.shield, 40, '滿血時回血變護盾');
  assert.equal(mods(me).dmg, 1 + D.SHIELD.bonus, '有護盾火力提高');
  assert.equal(hurt(me, 50), 10); assert.equal(me.hp, 190); assert.equal(me.shield, 0); assert.equal(mods(me).dmg, 1);
  addShield(me, 9); assert.equal(me.shield, 200 * D.SHIELD.cap, '護盾有上限');
  tick(me, D.SHIELD.time + .1); assert.equal(me.shield, 0, '護盾會過期');
  me.since = 99; me.hp = 200; tick(me, 1); assert.equal(me.shield, 0, '自然回血不產生護盾');
  for (const [id, w] of Object.entries(D.WEAPONS)) {
    assert.ok(D.STATUS[w.combo.on] && w.combo.bonus > 0 && w.rank.length === 3, id);
    const mob = { id: 1, stun: 0, slow: 0, mark: 0, [w.combo.on]: 1 }, st = D.weaponStats(id, 1);
    const [on] = procHits([{ id: 1, dmg: 100 }], st, () => .99, [mob]), [off] = procHits([{ id: 1, dmg: 100 }], st, () => .99, [{ id: 1, stun: 0, slow: 0, mark: 0 }]);
    assert.equal(on.combo, w.combo.on, id); assert.ok(Math.abs(on.dmg / off.dmg - 1 - w.combo.bonus) < 1e-9, id + ' 聯動加成');
  }
  for (const id of Object.keys(D.STATUS)) assert.ok(Object.values(D.PACKS).filter(p => D.SKILL_KEYS.some(k => p[k].st?.includes(id))).length >= 3, '每種狀態至少三個技能包做得到：' + id);
  assert.deepEqual(D.comboRefs('mouse', { e: 'frost.s', s: 'amber.e', q: 'noise.q' }), ['frost.s']);
  assert.equal(D.cleanSave({ face: ' <b>Anna ' }).face, 'bAnna');
  assert.equal(D.cleanSave({}).face, undefined);
  assert.equal(D.mergeSave({ face: 'Anna', at: 1 }, { at: 2 }).face, 'Anna');
  assert.equal(D.mergeSave({ face: 'Anna', at: 2 }, { face: 'Noise', at: 1 }).face, 'Anna');
  pass('聯動、護盾、大廳頭像');
}
// ── 養成進度模擬：不太會走位、完全不放技能的玩家打一章（模擬玩家在 arena.mjs）──
const play = o => arenaPlay({ limit: 900, ...o });
/** 單人從零開始一路打：每場打完把金幣全拿去升主武器，多的結晶點體魄 */
function career(chapters, weapon = 'stapler', log = false) {
  let s = D.newSave(), secs = 0, runs = 0, seed = 100;
  if (weapon !== 'stapler') { s.earned = D.WEAPONS[weapon].price; s = D.shop(s, 'weapon', weapon); }
  const report = [];
  const spend = () => {
    for (;;) { const n = D.shop(s, 'upgrade', weapon); if (typeof n === 'string') break; s = n; }
    for (;;) { if (D.upgradeGems(s.lv[weapon]) && D.gemsLeft(s) < D.upgradeGems(s.lv[weapon]) + 8) break; const n = D.shop(s, 'talent', 'hp'); if (typeof n === 'string') break; s = n; }
  };
  let stuck = 0;
  while (s.ch < chapters && runs < chapters * 12) {
    // 連輸兩次就退一章賺錢
    const ch = stuck >= 2 && s.ch >= 1 ? s.ch : s.ch + 1, r = play({ ch, lv: s.lv[weapon], weapon, hpLv: s.tal.hp || 0, seed: seed += 13 });
    runs++; secs += r.secs; stuck = r.won ? 0 : stuck + 1;
    s.earned += r.coins; s.gems += r.gems;
    if (r.won) { const c = D.clearChapter(s, ch, r.secs); s = c.save; if (c.first) report.push({ ch, runs, lv: s.lv[weapon], mins: +(secs / 60).toFixed(0), runSecs: r.secs }); }
    s = D.progressDaily(s, { k: 100, c: r.won ? 1 : 0, b: r.gems ? 1 : 0 }, 'd' + Math.floor(secs / 1800)).save;   // 假設一天玩半小時
    spend();
    if (log) console.log(`  章${ch} ${r.won ? '過' : '敗@' + r.wave} ${r.secs}s +${D.fmt(r.coins)} → Lv${s.lv[weapon]} 體魄${s.tal.hp || 0} 結晶${D.gemsLeft(s)}`);
  }
  return { ch: s.ch, runs, mins: Math.round(secs / 60), report, save: s };
}
{
  const first = play({});
  console.log('新手第 1 章（訂書機 1 級、會逃、不放技能）', first);
  console.log('建議等級實測：');
  for (const ch of [1, 2, 3, 5, 8, 12, 18]) {
    const lv = D.recommendedLv(ch), hpLv = Math.min(30, ch - 1);
    const seeds = Array.from({ length: 10 }, (_, i) => 11 + i * 17), runs = seeds.map(seed => play({ ch, lv, hpLv, seed }));
    console.log(`  第 ${ch} 章 建議 Lv${lv}：過 ${runs.filter(r => r.won).length}/10，${runs.map(r => r.won ? r.secs : '敗' + r.wave).join(',')}`);
    assert.ok(runs.filter(r => r.won).length >= 7, '照建議等級要打得過第 ' + ch + ' 章');
    assert.ok(runs.every(r => r.secs < 420), '一場不能超過 7 分鐘');
    if (ch > 2) { const weak = seeds.map(seed => play({ ch, lv: Math.max(1, lv - 12), hpLv, seed })); assert.ok(weak.filter(r => r.won).length <= 3, '等級差很多不該輕鬆過第 ' + ch + ' 章'); }
  }
  assert.ok(first.wave >= 3, '第一次玩至少要能打過 3 波');
  assert.ok(first.coins >= 300, '第一場要買得起升級');
  const c = career(12);
  const per = c.report.map((r, i) => r.runs - (c.report[i - 1]?.runs || 0));
  assert.ok(per.slice(5).reduce((a, b) => a + b, 0) >= 9, '中後期不能一場就過一章（長期養成）');
  console.log('從零打到第 12 章：', { runs: c.runs, mins: c.mins }); console.table(c.report);
  assert.equal(c.ch, 12, '一路升級要能持續推進');
  assert.ok(c.runs <= 12 * 4, '推進不能太卡');
  for (const id of Object.keys(D.WEAPONS).slice(1)) { const o = career(8, id); console.log(' ', id, '打到第', o.ch, '章，', o.runs, '場', o.mins, '分'); assert.equal(o.ch, 8, id + ' 要能推進'); }
  if (process.argv.includes('--long')) { const l = career(30); console.log('長期', l.ch, l.runs, '場', l.mins, '分'); console.table(l.report); }
  pass('平衡模擬');
}
// ── 連線快照塞得進中繼訊息，還原後內容一致 ──
{
  const h = new Horde({ rng: seeded(1) }); h.start(40); h.info = D.waveInfo(40, 4);
  for (let i = 0; i < D.MAX_ALIVE + 4; i++) h.spawn('boss', true, -23.4, -23.4);
  for (let i = 0; i < 8; i++) h.zones.push({ type: 'turret', x: -23.4, z: -23.4, r: 14 });
  const size = JSON.stringify({ t: 'm', ...h.snapshot() }).length;
  assert.ok(size < 4000, '快照太大 ' + size);
  const back = applySnapshot([], h.snapshot().ms);
  assert.equal(back.length, h.mobs.length); assert.equal(back[0].kind, 'boss'); assert.ok(back[0].elite);
  pass('連線快照（' + size + ' 字）');
}
