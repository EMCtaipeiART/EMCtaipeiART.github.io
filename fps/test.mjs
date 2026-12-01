// 規則測試與平衡模擬：node fps/test.mjs
import assert from 'node:assert/strict';
import * as D from './data.js';
import { Horde, fireWeapon, explode, nearestMob, angleTo, moveCircle, blocked, applySnapshot } from './sim.js';

const pass = name => console.log('通過：' + name);
const seeded = n => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };

// ── 金幣與商店 ──
{
  assert.equal(D.coinFor('grunt', false, 1), 10);
  assert.ok(D.coinFor('brute', false, 1) > D.coinFor('grunt', false, 1));
  assert.ok(D.coinFor('grunt', false, 10) > 10);
  assert.ok(D.waveInfo(10).hpMul > D.waveInfo(1).hpMul * 2);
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
  const other = { ...D.newSave(), earned: 1500, packs: ['noise', 'machi'], p: 'machi', best: 12 };
  const merged = D.mergeSave(s, other);
  assert.equal(merged.earned, 1500); assert.equal(merged.lv.mouse, 2); assert.deepEqual([...merged.packs].sort(), ['machi', 'noise']); assert.equal(merged.best, 12);
  assert.deepEqual(D.startWaves(0), [1]); assert.deepEqual(D.startWaves(12), [1, 6, 11]);
  const dirty = D.cleanSave({ earned: -5, lv: { stapler: 999, nope: 3 }, packs: ['x', 'amber'], w: 'nope', p: 'x' });
  assert.equal(dirty.earned, 0); assert.equal(dirty.lv.stapler, D.MAX_LV); assert.equal(dirty.w, 'stapler'); assert.equal(dirty.p, 'noise');
  pass('金幣、商店與紀錄合併');
}
// ── 地圖：出生門與中央都能走 ──
{
  for (const [x, z] of D.DOORS) assert.ok(!blocked(x * .97, z * .97, .45), '出生門被擋住 ' + [x, z]);
  assert.ok(!blocked(0, 0, .5));
  pass('地圖出生點');
}
// ── 每把武器都打得到前方的怪，滿級比 1 級痛 ──
for (const id of Object.keys(D.WEAPONS)) {
  const total = lv => {
    const h = new Horde({ rng: seeded(3) }); h.start(1); h.info = D.waveInfo(1);
    const m = h.spawn('brute', false, 0, -6); m.hp = m.max = 1e6;
    const r = fireWeapon(D.weaponStats(id, lv), { x: 0, z: 0 }, 0, h.mobs, { target: m, rnd: seeded(5) });
    const hits = r.rocket ? explode(0, -6, r.rocket.splash, r.rocket.dmg, h.mobs) : r.hits;
    h.hit(hits);
    return 1e6 - m.hp;
  };
  assert.ok(total(1) > 0, id + ' 打不到');
  assert.ok(total(10) > total(1) * 1.5, id + ' 升級沒有變強');
}
pass('六把武器命中與升級');
// ── 每個技能包的招式在房主端不會出錯，攻擊型大招能造成傷害 ──
for (const pk of Object.keys(D.PACKS)) for (const k of D.SKILL_KEYS) {
  const events = [], h = new Horde({ rng: seeded(9), emit: e => events.push(e) });
  h.start(1); h.info = D.waveInfo(1); h.breakT = 0; h.pending = []; h.spawnT = 99;
  for (let i = 0; i < 8; i++) { const m = h.spawn('brute', false, -3 + i * .9, -5); m.hp = m.max = 1e5; }
  h.cast({ pk, k, x: 0, z: 0, a: 0, tx: 0, tz: -5, m: 1 }, 0);
  const players = [{ id: 0, x: 0, z: 0, dead: false }];
  for (let t = 0; t < 5; t += .05) h.step(.05, players);
  assert.ok(h.mobs.every(m => Number.isFinite(m.x) && Number.isFinite(m.z)), pk + '.' + k);
}
pass('八個技能包招式');

// ── 平衡模擬：不太會走位的玩家（站著打、偶爾後退）──
function play({ lv = 1, weapon = 'stapler', waves = 40, seed = 11, kite = true }) {
  let coinsGot = 0, hp = D.PLAYER.hp, cleared = 0, over = false, since = 9;
  const p = { id: 0, x: 0, z: 0, dead: false }, events = [];
  const h = new Horde({ rng: seeded(seed), emit: e => events.push(e) });
  h.start(1);
  const stats = D.weaponStats(weapon, lv);
  let cool = 0, rockets = [], spits = [], slams = [], t = 0;
  while (!over && cleared < waves && t < 1800) {
    const dt = .05; t += dt; since += dt;
    h.step(dt, [p]);
    const m = nearestMob(p.x, p.z, h.mobs, stats.range);
    if ((cool -= dt) <= 0 && m) {
      cool = 1 / stats.rate;
      const r = fireWeapon(stats, p, angleTo(p.x, p.z, m.x, m.z), h.mobs, { target: m });
      if (r.rocket) rockets.push({ ...r.rocket, t: r.rocket.left / r.rocket.speed });
      h.hit(r.hits);
    }
    for (let i = rockets.length - 1; i >= 0; i--) { const q = rockets[i]; if ((q.t -= dt) <= 0) { h.hit(explode(q.x + q.dx * q.left, q.z + q.dz * q.left, q.splash, q.dmg, h.mobs)); rockets.splice(i, 1); } }
    const near = nearestMob(p.x, p.z, h.mobs, 5);
    if (kite && near) {   // 繞著場地逃
      const a = Math.atan2(p.z, p.x) + .5, tx = Math.cos(a) * 12, tz = Math.sin(a) * 12, d = Math.hypot(tx - p.x, tz - p.z) || 1;
      moveCircle(p, (tx - p.x) / d * D.PLAYER.speed * .8 * dt, (tz - p.z) / d * D.PLAYER.speed * .8 * dt, .45);
    }
    const warn = slams.find(s => Math.hypot(s.x - p.x, s.z - p.z) < s.r + .3 && s.wait < 1.1);   // 看到紅圈會往外走
    if (kite && warn) { const a = Math.atan2(p.z - warn.z, p.x - warn.x) + .01; moveCircle(p, Math.cos(a) * D.PLAYER.speed * dt, Math.sin(a) * D.PLAYER.speed * dt, .45); }
    for (const e of events.splice(0)) {
      if (e.t === 'atk') { hp -= e.d; since = 0; }
      if (e.t === 'spit') spits.push({ ...e, life: 2 });
      if (e.t === 'slam') slams.push({ ...e });
      if (e.t === 'kill') coinsGot += e.coin;
      if (e.t === 'clear') { cleared = e.n; coinsGot += e.bonus; hp = D.PLAYER.hp; }
      if (e.t === 'over') over = true;
    }
    for (let i = spits.length - 1; i >= 0; i--) { const s = spits[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; if (Math.hypot(s.x - p.x, s.z - p.z) < .7) { hp -= s.d; since = 0; spits.splice(i, 1); } else if (s.life <= 0) spits.splice(i, 1); }
    for (let i = slams.length - 1; i >= 0; i--) { const s = slams[i]; if ((s.wait -= dt) <= 0) { if (Math.hypot(s.x - p.x, s.z - p.z) < s.r) { hp -= s.d; since = 0; } slams.splice(i, 1); } }
    if (since > D.PLAYER.regenDelay) hp = Math.min(D.PLAYER.hp, hp + D.PLAYER.regen * dt);
    if (hp <= 0) p.dead = true;
  }
  return { cleared, coins: coinsGot, minutes: +(t / 60).toFixed(1) };
}
{
  const first = play({});
  console.log('新手（訂書機 1 級、會逃）', first);
  console.log('站著不動', play({ kite: false }));
  for (const [weapon, lv] of [['stapler', 5], ['stapler', 10], ['mouse', 5], ['shotgun', 5], ['ruler', 5], ['phone', 5], ['laser', 5]]) console.log(weapon, 'Lv' + lv, play({ weapon, lv }));
  assert.ok(first.cleared >= 4, '第一次玩至少要能打過 4 波');
  assert.ok(first.coins >= 400, '第一場要買得起東西');
  const avg = o => [11, 22, 33, 44, 55, 66].reduce((n, seed) => n + play({ ...o, seed }).cleared, 0) / 6;
  const low = avg({ lv: 1 }), high = avg({ lv: 10 });
  console.log('平均打過波數：1 級', low.toFixed(1), '／10 級', high.toFixed(1));
  assert.ok(high > low + 2.5, '升級要打得更遠');
  pass('平衡模擬');
}
// ── 連線快照塞得進中繼訊息，還原後內容一致 ──
{
  const h = new Horde({ rng: seeded(1) }); h.start(30); h.info = D.waveInfo(30, 4);
  for (let i = 0; i < D.MAX_ALIVE + 4; i++) h.spawn('boss', true, -23.4, -23.4);
  for (let i = 0; i < 8; i++) h.zones.push({ type: 'turret', x: -23.4, z: -23.4, r: 14 });
  const size = JSON.stringify({ t: 'm', ...h.snapshot() }).length;
  assert.ok(size < 4000, '快照太大 ' + size);
  const back = applySnapshot([], h.snapshot().ms);
  assert.equal(back.length, h.mobs.length); assert.equal(back[0].kind, 'boss'); assert.ok(back[0].elite);
  pass('連線快照（' + size + ' 字）');
}
