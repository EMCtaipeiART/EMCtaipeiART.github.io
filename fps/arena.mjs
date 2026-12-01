// 模擬玩家：會繞場跑、看到紅圈往外走、照情況放招。測試與平衡量測共用，戰鬥規則和遊戲同一份。
import * as D from './data.js';
import { Horde, fireWeapon, procHits, explode, nearestMob, angleTo, moveCircle, dirOf } from './sim.js';
import { newHero, mods, hurt, tick, dashStep, selfSkill, allySkill, stepHeals, ultFromHit, ULT_PASSIVE } from './hero.js';

export const seeded = n => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };

/** 這個模擬玩家現在想不想放這一招 */
function wants(ref, me, mobs) {
  let near = 0, close = 0, field = mobs.length, boss = false;
  for (const m of mobs) { const d = Math.hypot(m.x - me.x, m.z - me.z) - m.r; if (d < 10) near++; if (d < 2.8) close++; if (m.kind === 'boss' && d < 16) boss = true; }
  const hp = me.hp / me.max;
  switch (ref) {
    case 'noise.e': return close >= 2;
    case 'noise.s': return near >= 4 || boss;
    case 'machi.e': return hp < .85 || close >= 3;
    case 'machi.s': return near >= 3 || hp < .65;
    case 'anna.e': return close >= 1 || hp < .7;
    case 'anna.s': return field >= 5 || boss;
    case 'amber.e': return hp < .85 || (me.shield <= 0 && near >= 4);
    case 'amber.s': return near >= 4 || boss || hp < .7;
    case 'leona.e': return near >= 2 || hp < .75;
    case 'leona.s': return hp < .55 || close >= 3;
    case 'copy.s': return near >= 2;
  }
  if (ref.endsWith('.q')) {
    if (['amber.q', 'leona.q'].includes(ref)) return hp < .65 || near >= 7 || boss;
    return field >= 8 || boss || (hp < .5 && near >= 3);
  }
  return near >= 3 || boss;
}

/**
 * 單人打一章。skills=false 表示完全不放招。
 * 回傳 { won, wave, kills, coins, gems, secs, hurtTaken }
 */
export function play({ ch = 1, lv = 1, weapon = 'stapler', hpLv = 0, seed = 11, kite = true, skills = false, sl = { e: 'noise.e', s: 'noise.s', q: 'noise.q' }, skLv = 1, limit = 600 }) {
  const save = { ...D.newSave(), tal: { hp: hpLv }, ch: ch - 1 };
  const max = D.maxHp(save), rnd = seeded(seed + 7), stats = D.weaponStats(weapon, lv);
  const me = Object.assign(newHero(max), { id: 0, x: 0, z: 0 });
  let coins = 0, gems = 0, wave = 0, won = false, over = false, kills = 0, taken = 0, t = 0, rockets = [];
  const events = [], heals = [], spits = [], slams = [];
  const h = new Horde({ rng: seeded(seed), emit: e => events.push(e) });
  h.start(ch);
  const strike = d => { const got = hurt(me, d); if (got > 0) taken += got; };
  const apply = hits => {
    if (!hits.length) return;
    const hpMul = D.waveInfo(ch, Math.max(1, h.wave)).hpMul;
    for (const x of hits) { const m = h.mobs.find(o => o.id === x.id); if (m) me.ult = Math.min(100, me.ult + ultFromHit(x.dmg, m.hp, hpMul, D.skillCharge(skLv))); }
    h.hit(hits);
  };
  while (!over && !won && t < limit) {
    const dt = .05; t += dt;
    h.step(dt, [me]);
    tick(me, dt);
    stepHeals(me, heals, dt);
    me.ult = Math.min(100, me.ult + dt * ULT_PASSIVE * D.skillCharge(skLv));
    const m = mods(me), target = nearestMob(me.x, me.z, h.mobs, stats.range);
    if (!me.dead && (me.cool -= dt) <= 0 && target) {
      me.cool = 1 / (stats.rate * m.rate);
      const r = fireWeapon(stats, me, angleTo(me.x, me.z, target.x, target.z), h.mobs, { target, rnd, mul: m.dmg });
      if (r.rocket) rockets.push({ ...r.rocket, t: r.rocket.left / r.rocket.speed, marking: m.lock });
      apply(procHits(r.hits, stats, rnd, h.mobs, m.lock));
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const q = rockets[i]; if ((q.t -= dt) > 0) continue;
      const x = q.x + q.dx * q.left, z = q.z + q.dz * q.left;
      for (let n = 0; n < (q.repeat ? 2 : 1); n++) apply(procHits(explode(x, z, q.splash, q.dmg, h.mobs), stats, rnd, h.mobs, q.marking));
      rockets.splice(i, 1);
    }
    const near = nearestMob(me.x, me.z, h.mobs, 5);
    if (!me.dead && !dashStep(me, dt)) {
      let move = [0, 0];
      if (kite && near) { const a = Math.atan2(me.z, me.x) + .5, tx = Math.cos(a) * 12, tz = Math.sin(a) * 12, d = Math.hypot(tx - me.x, tz - me.z) || 1; move = [(tx - me.x) / d * .8, (tz - me.z) / d * .8]; }
      const warn = kite && slams.find(s => Math.hypot(s.x - me.x, s.z - me.z) < s.r + .3 && s.wait < 1.1);
      if (warn) { const a = Math.atan2(me.z - warn.z, me.x - warn.x) + .01; move = [Math.cos(a), Math.sin(a)]; }
      moveCircle(me, move[0] * D.PLAYER.speed * m.spd * dt, move[1] * D.PLAYER.speed * m.spd * dt, .45);
    }
    if (skills && !me.dead && h.mobs.length) for (const slot of D.SKILL_KEYS) {
      const ref = sl[slot], q = slot === 'q';
      if (q ? me.ult < 100 : me.cd[slot] > 0) continue;
      if (!h.mobs.length || !wants(ref, me, h.mobs)) continue;   // 前一招可能剛好清光
      const s = D.skillOf(ref), aimAt = nearestMob(me.x, me.z, h.mobs, 18) || h.mobs[0];
      if (q) me.ult = 0; else me.cd[slot] = s.def.cd * D.skillCdMul(skLv);
      const a = angleTo(me.x, me.z, aimAt.x, aimAt.z), [ax, az] = dirOf(a);
      const c = { pk: s.pk, k: s.k, l: skLv, x: me.x, z: me.z, a, tx: aimAt.x, tz: aimAt.z, m: D.powerMul(lv) * D.skillDamage(skLv) * (me.shield > 0 ? 1 + D.SHIELD.bonus : 1) };
      // 閃身類：往離怪的方向跑
      const away = ref === 'noise.e';
      selfSkill(me, c, { move: away ? [-ax, -az] : [ax, az], moving: away, mobs: h.mobs });
      allySkill(me, c, 0, heals, skLv);
      h.cast(c, 0);
    }
    for (const e of events.splice(0)) {
      if (e.t === 'atk') strike(e.d);
      if (e.t === 'spit') spits.push({ ...e, life: 2 });
      if (e.t === 'slam') slams.push({ ...e });
      if (e.t === 'kill') { kills++; coins += D.coinFor(e.kind, e.elite, ch, e.w); if (e.kind === 'boss') gems += D.bossGems(ch); }
      if (e.t === 'clear') { wave = e.n; coins += D.waveBonus(ch, e.n); me.hp = max; }
      if (e.t === 'chapter') won = true;
      if (e.t === 'over') over = true;
    }
    for (let i = spits.length - 1; i >= 0; i--) { const s = spits[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; if (Math.hypot(s.x - me.x, s.z - me.z) < .7) { strike(s.d); spits.splice(i, 1); } else if (s.life <= 0) spits.splice(i, 1); }
    for (let i = slams.length - 1; i >= 0; i--) { const s = slams[i]; if ((s.wait -= dt) <= 0) { if (Math.hypot(s.x - me.x, s.z - me.z) < s.r) strike(s.d); slams.splice(i, 1); } }
    if (me.hp <= 0) me.dead = true;
  }
  return { won, wave, kills, coins, gems, secs: Math.round(t), hurtTaken: Math.round(taken / max * 100) / 100 };
}
