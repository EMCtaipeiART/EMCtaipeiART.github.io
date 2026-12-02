// 玩家自己的戰鬥狀態：血量、護盾、增益、招式對自己與隊友的效果。純邏輯，遊戲與平衡模擬共用。
import { PLAYER, SHIELD, ARENA, skillBoost } from './data.js?v=10';
import { moveCircle, blocked, dirOf } from './sim.js?v=10';

const dist = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);

export const newHero = max => ({ x: 0, z: 3, yaw: 0, pitch: -.06, aim: 0, hp: max, max, dead: false, downT: 0, revT: 0, since: 9, inv: 0, shield: 0, shieldT: 0, cd: { e: 0, s: 0 }, ult: 0, buffs: [], dash: null, cool: 0, moving: false, firing: false });

export function buff(me, k, v, t, id) { me.buffs = me.buffs.filter(b => b.id !== id || b.k !== k); me.buffs.push({ k, v, t, id }); }
/** 目前的增益倍率；有護盾時火力提高 */
export function mods(me) {
  const m = { spd: 1, rate: 1, dmg: 1, lock: false };
  for (const b of me.buffs) { if (b.k === 'lock') m.lock = true; else m[b.k] *= b.v; }
  if (me.shield > 0) m.dmg *= 1 + SHIELD.bonus;
  return m;
}
export function addShield(me, frac) {
  if (me.dead || !(frac > 0)) return;
  me.shield = Math.min(me.max * SHIELD.cap, me.shield + me.max * frac); me.shieldT = SHIELD.time;
}
/** 招式回血：frac＝最大血量的幾成；回滿之後多出來的變成護盾 */
export function heal(me, frac) {
  if (me.dead || !(frac > 0)) return;
  const add = me.max * frac, room = Math.max(0, me.max - me.hp);
  me.hp = Math.min(me.max, me.hp + add);
  if (add > room) addShield(me, (add - room) / me.max);
}
/** 受傷：先扣護盾。回傳實際扣到的血量；無敵或倒下回傳 -1 */
export function hurt(me, d) {
  if (me.dead || me.inv > 0) return -1;
  d = Math.max(0, +d || 0);
  if (me.shield > 0) { const a = Math.min(me.shield, d); me.shield -= a; d -= a; }
  me.hp -= d; me.since = 0;
  return d;
}
/** 每一格：增益倒數、護盾過期、招式冷卻、一段時間沒受傷會慢慢回血（不會產生護盾） */
export function tick(me, dt, regenMul = 1) {
  for (const b of me.buffs) b.t -= dt;
  me.buffs = me.buffs.filter(b => b.t > 0);
  me.inv = Math.max(0, me.inv - dt); me.since += dt;
  if ((me.shieldT -= dt) <= 0) me.shield = 0;
  for (const k of ['e', 's']) me.cd[k] = Math.max(0, me.cd[k] - dt);
  if (!me.dead && me.since > PLAYER.regenDelay) me.hp = Math.min(me.max, me.hp + me.max * PLAYER.regen / PLAYER.hp * regenMul * dt);
}
export function dashStep(me, dt) {
  if (!me.dash) return false;
  moveCircle(me, me.dash.vx * dt, me.dash.vz * dt, PLAYER.radius);
  if ((me.dash.t -= dt) <= 0) me.dash = null;
  return true;
}

/**
 * 只作用在施放者自己身上的效果。env = { move:[x,z], moving, mobs, mates:[{x,z,hp,mx,dead}] }
 * 回傳 { from:[x,z] } 代表瞬移前的位置（畫特效用）。
 */
export function selfSkill(me, c, { move = [0, 0], moving = false, mobs = [], mates = [] } = {}) {
  const id = c.pk + '.' + c.k, boost = skillBoost(c.l);
  const dash = (dx, dz, len, t) => { me.dash = { vx: dx * len / t, vz: dz * len / t, t }; };
  const [ax, az] = dirOf(c.a);
  if (id === 'noise.e') { const [dx, dz] = moving ? move : [ax, az]; dash(dx, dz, 7, .24); me.inv = Math.max(me.inv, .45); buff(me, 'rate', 1.45, 3 * boost, 'dash'); }
  else if (id === 'noise.s') { buff(me, 'spd', 1.4, 6 * boost, 'coffee'); buff(me, 'rate', 1.35, 6 * boost, 'coffee'); }
  else if (id === 'noise.q') { buff(me, 'rate', 1.6, 8 * boost, 'rage'); buff(me, 'dmg', 1.4, 8 * boost, 'rage'); }
  else if (id === 'machi.s') { dash(ax, az, 9, .35); me.inv = Math.max(me.inv, .6); heal(me, .3); }
  else if (id === 'anna.e') { const [dx, dz] = moving ? [-move[0], -move[1]] : [-ax, -az]; dash(dx, dz, 7, .3); me.inv = Math.max(me.inv, .5); heal(me, .2 * boost); }
  else if (id === 'anna.q') { buff(me, 'lock', 1, 7 * boost, 'lock'); buff(me, 'dmg', 1.8, 7 * boost, 'lock'); }
  else if (id === 'leona.e') heal(me, .2 * boost);
  else if (id === 'leona.s') {
    const from = [me.x, me.z], mate = mates.filter(p => !p.dead).sort((p, q) => p.hp / p.mx - q.hp / q.mx)[0];
    let spot = null;
    if (mate) spot = [mate.x + .9, mate.z + .4];
    else {   // 挑一個離怪最遠的點
      let best = -1;
      for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, x = me.x + Math.cos(t) * 10, z = me.z + Math.sin(t) * 10; if (blocked(x, z, .6)) continue; let near = 30; for (const m of mobs) near = Math.min(near, dist(x, z, m.x, m.z)); if (near > best) { best = near; spot = [x, z]; } }
    }
    if (spot && !blocked(spot[0], spot[1], PLAYER.radius) && Math.abs(spot[0]) < ARENA && Math.abs(spot[1]) < ARENA) [me.x, me.z] = spot;
    me.inv = 2; heal(me, .3 * boost);
    return { from };
  }
  return {};
}
/** 每個人收到施放時都會套用：補血區、附近隊友的增益與護盾、復活。heals 是這個人看到的補血區清單 */
export function allySkill(me, c, by, heals, level) {
  const id = c.pk + '.' + c.k, boost = skillBoost(level), near = r => dist(c.x, c.z, me.x, me.z) < r;
  const up = frac => { if (!me.dead) return; me.dead = false; me.hp = Math.round(me.max * frac); me.inv = 2.5; };
  if (id === 'machi.e') heals.push({ x: c.x, z: c.z, r: 3.6, hps: .1 * boost, t: 6 * boost });
  else if (id === 'amber.e') heals.push({ x: c.x, z: c.z, r: 7, hps: .12 * boost, t: 5 * boost, follow: by });
  else if (id === 'amber.s') { if (near(12)) { buff(me, 'spd', 1.3, 6 * boost, 'cheer'); buff(me, 'rate', 1.3, 6 * boost, 'cheer'); addShield(me, .25 * boost); } }
  else if (id === 'amber.q') { up(1); heal(me, 1); addShield(me, .3 * boost); buff(me, 'dmg', 1.3, 8 * boost, 'tea'); }
  else if (id === 'leona.q') { up(.6); addShield(me, .6 * boost); buff(me, 'rate', 1.3, 8 * boost, 'radio'); }
}
/** 站在補血區裡回血。posOf(玩家編號) 給跟著人走的補血區用 */
export function stepHeals(me, heals, dt, posOf = () => null) {
  for (let i = heals.length - 1; i >= 0; i--) {
    const h = heals[i], src = (h.follow === undefined ? null : posOf(h.follow)) || h;
    if (dist(src.x, src.z, me.x, me.z) < h.r) heal(me, h.hps * dt);
    if ((h.t -= dt) <= 0) heals.splice(i, 1);
  }
}
/** 打出傷害累積的大招能量（0～100）；per＝打掉多少「第 1 章血量」算滿 1% */
export const ultFromHit = (dmg, mobHp, hpMul, rate) => Math.min(dmg, mobHp) / (75 * hpMul) * rate;
export const ULT_PASSIVE = .6;   // 每秒自然累積
