// 戰場邏輯（不碰畫面）。
// Horde：怪物、波數與技能對怪物的效果，單人時在自己這台跑，連線時只有房主跑。
// fireWeapon／explode：開槍的人在自己這台算打到誰，再把傷害交給 Horde。
import { ARENA, OBSTACLES, DOORS, MON, MONSTERS, ELITE, WINDUP, WAVES, BREAK, waveInfo, skillBoost, TUNE } from './data.js?v=10';

const dist = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
// 角度 a 的方向向量（a = 0 面向 -z，和相機的 yaw 一致）
export const dirOf = a => [-Math.sin(a), -Math.cos(a)];
export const angleTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));

// ───────── 碰撞與視線 ─────────
export function blocked(x, z, r) {
  if (Math.abs(x) > ARENA - r || Math.abs(z) > ARENA - r) return true;
  for (const b of OBSTACLES) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  return false;
}
export function moveCircle(o, dx, dz, r) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .35));
  for (let i = 0; i < steps; i++) {
    if (!blocked(o.x + dx / steps, o.z, r)) o.x += dx / steps;
    if (!blocked(o.x, o.z + dz / steps, r)) o.z += dz / steps;
  }
}
/** 沿方向能飛多遠（只有柱子和外牆會擋子彈） */
export function rayLength(x, z, dx, dz, max) {
  let best = max;
  for (const [o, d] of [[x, dx], [z, dz]]) if (Math.abs(d) > 1e-6) { const t = ((d > 0 ? ARENA : -ARENA) - o) / d; if (t >= 0 && t < best) best = t; }
  for (const b of OBSTACLES) {
    if (!b.tall) continue;
    let t0 = 0, t1 = best, ok = true;
    for (const [o, d, lo, hi] of [[x, dx, b.x0, b.x1], [z, dz, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) ok = false; continue; }
      let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) ok = false;
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}
export function canSee(ax, az, bx, bz) {
  const d = dist(ax, az, bx, bz);
  return d < .01 || rayLength(ax, az, (bx - ax) / d, (bz - az) / d, d) >= d - .05;
}
function canWalk(ax, az, bx, bz, r) {
  const d = dist(ax, az, bx, bz), n = Math.ceil(d / .5);
  for (let i = 1; i < n; i++) if (blocked(ax + (bx - ax) * i / n, az + (bz - az) * i / n, r)) return false;
  return true;
}
/** 直線上依序打到的怪（半徑加寬 pad，讓新手比較容易打中） */
export function alongLine(x, z, a, range, mobs, pad = .1) {
  const [dx, dz] = dirOf(a), len = rayLength(x, z, dx, dz, range), out = [];
  for (const m of mobs) {
    if (m.hp <= 0) continue;
    const rx = m.x - x, rz = m.z - z, t = rx * dx + rz * dz;
    if (t < 0 || t > len + m.r) continue;
    if (Math.abs(rx * dz - rz * dx) > m.r + pad) continue;
    out.push({ m, t });
  }
  out.sort((p, q) => p.t - q.t);
  return { list: out, len, dx, dz };
}
export function nearestMob(x, z, mobs, range = 99, skip) {
  let best = null, bd = range;
  for (const m of mobs) {
    if (m.hp <= 0 || skip?.includes(m)) continue;
    const d = dist(x, z, m.x, m.z) - m.r;
    if (d < bd && canSee(x, z, m.x, m.z)) { bd = d; best = m; }
  }
  return best;
}
/** 第一人稱的瞄準輔助：準心附近有怪就吸過去 */
export function assistTarget(x, z, yaw, mobs, range, cone = .16) {
  let best = null, score = 1e9;
  for (const m of mobs) {
    if (m.hp <= 0) continue;
    const d = dist(x, z, m.x, m.z);
    if (d > range + m.r) continue;
    const off = Math.abs(wrapAngle(angleTo(x, z, m.x, m.z) - yaw)), room = Math.max(cone, Math.atan2(m.r, d) + .06);
    if (off > room || !canSee(x, z, m.x, m.z)) continue;
    const sc = off / room + d * .015;
    if (sc < score) { score = sc; best = m; }
  }
  return best;
}

// ───────── 開槍 ─────────
export function explode(x, z, radius, dmg, mobs) {
  const hits = [];
  for (const m of mobs) {
    if (m.hp <= 0) continue;
    const d = dist(x, z, m.x, m.z) - m.r;
    if (d > radius) continue;
    const k = 1 - .4 * clamp(d / radius, 0, 1), a = angleTo(x, z, m.x, m.z), [dx, dz] = dirOf(a);
    hits.push({ id: m.id, dmg: dmg * k, kx: dx * 4, kz: dz * 4 });
  }
  return hits;
}
/**
 * 開一次火。回傳 { hits:[{id,dmg,kx,kz}], shots:[{a,len,hit}], rocket }。
 * stats 來自 weaponStats；target 是瞄準中的怪（可為 null，朝 aim 直射）。
 */
export function fireWeapon(stats, from, aim, mobs, { target = null, mul = 1, rnd = Math.random } = {}) {
  const hits = [], shots = [];
  let rocket = null;
  const dmg = stats.dmg * mul;
  const line = (a, limit, damage, knock = 0, pad = .12) => {
    const r = alongLine(from.x, from.z, a, stats.range, mobs, pad);
    let end = r.len, n = 0;
    for (const { m, t } of r.list) {
      hits.push({ id: m.id, dmg: damage, kx: r.dx * knock, kz: r.dz * knock });
      if (++n >= limit) { end = t; break; }
    }
    shots.push({ a, len: end, hit: n > 0 });
  };
  if (stats.kind === 'bullet') {
    const aims = [aim];
    if (stats.targets > 1) { const second = nearestMob(from.x, from.z, mobs, stats.range, target ? [target] : null); if (second) aims.push(angleTo(from.x, from.z, second.x, second.z)); }
    for (const base of aims) for (let i = 0; i < stats.streams; i++) {
      const fan = (i - (stats.streams - 1) / 2) * .045;
      line(base + fan + (rnd() - .5) * .025, stats.pierce, dmg, 1.2, stats.id === 'mouse' ? .32 : .14);
    }
  } else if (stats.kind === 'shotgun') {
    for (let i = 0; i < stats.pellets; i++) line(aim + (i / (stats.pellets - 1) - .5) * stats.cone + (rnd() - .5) * .04, 1, dmg, 2.2);
  } else if (stats.kind === 'pierce') {
    line(aim, stats.pierce, dmg, 2.5, .25);
  } else if (stats.kind === 'beam') {
    for (const off of stats.side ? [0, -.28, .28] : [0]) line(aim + off, 99, off ? dmg * .55 : dmg, .4, stats.width);
  } else if (stats.kind === 'rocket') {
    const [dx, dz] = dirOf(aim);
    const reach = target ? Math.min(stats.range, dist(from.x, from.z, target.x, target.z)) : stats.range;
    rocket = { x: from.x, z: from.z, dx, dz, left: rayLength(from.x, from.z, dx, dz, reach), speed: stats.speed, dmg, splash: stats.splash, repeat: stats.repeat };
    shots.push({ a: aim, len: rocket.left, hit: false });
  }
  return { hits, shots, rocket };
}

/** 開槍的人那邊算：武器聯動（打有特定狀態的怪更痛）、暴擊與擊倒爆裂。marking＝這一發順便標記 */
export function procHits(hits, stats, rnd = Math.random, mobs, marking = false) {
  const combo = mobs && stats.combo;
  for (const h of hits) {
    if (combo) { const m = mobs.find(o => o.id === h.id); if (m && m[combo.on] > 0) { h.dmg *= 1 + combo.bonus; h.combo = combo.on; } }
    if (marking) h.mark = 3;
    if (stats.pop) h.pop = h.dmg * stats.pop;
    if (stats.crit && rnd() < stats.crit) { h.dmg *= 2; h.crit = true; }
  }
  return hits;
}

// ───────── 怪物群與波數 ─────────
const GN = ARENA * 2;
const cell = v => clamp(Math.floor(v + ARENA), 0, GN - 1);
const WALL = new Uint8Array(GN * GN);
for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) if (blocked(x - ARENA + .5, z - ARENA + .5, .35)) WALL[z * GN + x] = 1;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Horde {
  constructor({ rng = Math.random, emit = () => {} } = {}) {
    this.rng = rng; this.emit = emit;
    this.mobs = []; this.wave = 0; this.running = false;
    this.field = new Int16Array(GN * GN); this.queue = new Int32Array(GN * GN);
  }
  /** 開始挑戰第 ch 章 */
  start(ch = 1) {
    this.mobs = []; this.running = true; this.nextId = 1; this.pending = []; this.zones = []; this.later = [];
    this.fieldT = 0; this.deadT = 0; this.kills = 0; this.ch = ch; this.wave = 0; this.info = null; this.breakT = 3; this.time = 0;
  }
  get left() { return this.pending.length + this.mobs.length; }
  /** 休息時間可以提早開下一波 */
  skip() { if (this.running && this.breakT > 0) this.breakT = Math.min(this.breakT, .05); }

  beginWave(players) {
    this.wave++;
    const info = this.info = waveInfo(this.ch, this.wave, players), stage = (this.ch - 1) * WAVES + this.wave;
    const pool = MONSTERS.filter(m => m.weight && stage >= m.from), total = pool.reduce((n, m) => n + m.weight, 0);
    this.pending = [];
    for (let i = 0; i < info.count; i++) {
      let r = this.rng() * total, pick = pool[0];
      for (const m of pool) if ((r -= m.weight) < 0) { pick = m; break; }
      this.pending.push({ kind: pick.id, elite: this.rng() < info.eliteChance });
    }
    // 剛出現的新種類放在前面讓玩家看到
    for (const m of pool) if (m.from === stage && m.from > 1 && !this.pending.some(p => p.kind === m.id)) this.pending.unshift({ kind: m.id, elite: false });
    if (info.boss) this.pending.splice(Math.floor(this.pending.length / 2), 0, { kind: 'boss', elite: false });
    this.spawnT = 0;
    this.emit({ t: 'wave', n: this.wave, boss: info.boss, fresh: pool.filter(m => m.from === stage && m.from > 1).map(m => m.id) });
  }

  spawn(kind, elite, x, z) {
    const d = MON[kind], info = this.info || waveInfo(this.ch, Math.max(1, this.wave));
    const hp = Math.round(d.hp * info.hpMul * (elite ? ELITE.hp : 1) * (kind === 'boss' ? .6 + .4 * (this.nPlayers || 1) : 1));
    const m = { id: this.nextId++, kind, elite, x, z, hp, max: hp, r: d.r * (elite ? 1.2 : 1), v: Math.floor(this.rng() * d.files.length), cd: .8, stun: 0, slow: 0, mark: 0, kx: 0, kz: 0, slam: 5, call: 9 };
    this.mobs.push(m);
    return m;
  }
  spawnAtDoor(p, players) {
    const far = DOORS.filter(([x, z]) => players.every(o => o.dead || dist(x, z, o.x, o.z) > 11));
    const list = far.length ? far : DOORS;
    const [x, z] = list[Math.floor(this.rng() * list.length)];
    let sx = x + (this.rng() - .5) * 2.4, sz = z + (this.rng() - .5) * 2.4;
    if (blocked(sx, sz, MON[p.kind].r)) { sx = x * .92; sz = z * .92; }
    this.spawn(p.kind, p.elite, sx, sz);
    this.emit({ t: 'spawn', x: sx, z: sz, boss: p.kind === 'boss' });
  }

  buildField(targets) {
    const f = this.field, q = this.queue; f.fill(-1);
    let head = 0, tail = 0;
    for (const t of targets) { const i = cell(t.z) * GN + cell(t.x); if (f[i] < 0) { f[i] = 0; q[tail++] = i; } }
    while (head < tail) {
      const i = q[head++], x = i % GN, z = (i / GN) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + NEAR[k][0], nz = z + NEAR[k][1];
        if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue;
        const j = nz * GN + nx;
        if (f[j] >= 0 || WALL[j]) continue;
        f[j] = f[i] + 1; q[tail++] = j;
      }
    }
  }
  fieldDir(m) {
    const x = cell(m.x), z = cell(m.z), f = this.field;
    let best = f[z * GN + x] < 0 ? 32767 : f[z * GN + x], bx = 0, bz = 0;
    for (const [ox, oz] of NEAR) {
      const nx = x + ox, nz = z + oz;
      if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue;
      const v = f[nz * GN + nx];
      if (v < 0 || v >= best) continue;
      if (ox && oz && (WALL[z * GN + nx] || WALL[nz * GN + x])) continue;
      best = v; bx = nx - ARENA + .5 - m.x; bz = nz - ARENA + .5 - m.z;
    }
    const l = Math.hypot(bx, bz);
    return l > .01 ? [bx / l, bz / l] : null;
  }

  /** 傷害一批怪。by＝玩家編號 */
  hit(list, by = 0) {
    for (const h of list) {
      const m = this.mobs.find(o => o.id === h.id);
      if (!m || m.hp <= 0 || !(h.dmg > 0)) continue;
      m.hp -= h.dmg * (m.mark > 0 ? 1.4 : 1);
      if (h.mark > 0) m.mark = Math.max(m.mark, Math.min(8, h.mark));
      const heavy = m.kind === 'boss' ? .08 : m.kind === 'brute' || m.elite ? .35 : 1;
      m.kx += clamp(h.kx || 0, -14, 14) * heavy; m.kz += clamp(h.kz || 0, -14, 14) * heavy;
      if (m.hp <= 0) {
        this.die(m, by);
        if (h.pop > 0) this.boom(m.x, m.z, 2.4, h.pop, by, { knock: 3, c: 0xffd166 });   // 爆裂打到的不會再連鎖
      }
    }
  }
  die(m, by) {
    m.hp = 0;
    const i = this.mobs.indexOf(m);
    if (i >= 0) this.mobs.splice(i, 1);
    this.kills++;
    this.emit({ t: 'kill', id: m.id, by, x: +m.x.toFixed(2), z: +m.z.toFixed(2), kind: m.kind, elite: m.elite, w: Math.max(1, this.wave) });
  }
  around(x, z, r) { return this.mobs.filter(m => dist(x, z, m.x, m.z) - m.r <= r); }
  /** 附加狀態；魔王的定身時間只有三成五 */
  afflict(m, { stun = 0, slow = 0, mark = 0 } = {}) {
    if (stun) m.stun = Math.max(m.stun, m.kind === 'boss' ? stun * .35 : stun);
    if (slow) m.slow = Math.max(m.slow, slow);
    if (mark) m.mark = Math.max(m.mark, mark);
  }
  boom(x, z, r, dmg, by, extra = {}) {
    for (const m of [...this.around(x, z, r)]) {
      const [dx, dz] = dirOf(angleTo(x, z, m.x, m.z));
      this.afflict(m, extra);
      this.hit([{ id: m.id, dmg, kx: dx * (extra.knock || 0), kz: dz * (extra.knock || 0) }], by);
    }
    this.emit({ t: 'boom', x: +x.toFixed(2), z: +z.toFixed(2), r, c: extra.c || 0xffb000 });
  }

  /** 技能對怪物的效果。c = { pk, k, x, z, a, tx, tz, m(傷害倍率), l(招式等級) } */
  cast(c, by) {
    if (!this.running) return;
    const { x, z } = c, mul = clamp(c.m || 1, 1, 1e15), dur = skillBoost(clamp(c.l || 1, 1, 30)), id = c.pk + '.' + c.k, [dx, dz] = dirOf(c.a || 0);
    const zone = o => this.zones.push({ by, mul, tick: 0, ...o });
    const N = TUNE[id] || 1, hurt = (m, base, extra = {}) => { this.afflict(m, extra); this.hit([{ id: m.id, dmg: base * N * mul, kx: extra.kx, kz: extra.kz }], by); };
    const touch = (r, extra) => { for (const m of this.around(x, z, r)) this.afflict(m, extra); };
    if (id === 'noise.e') touch(4.5, { slow: 3 * dur });
    else if (id === 'machi.e') zone({ type: 'bubble', x, z, r: 3.6, life: 6 * dur });
    else if (id === 'machi.s') for (const m of [...this.mobs]) {
      const rx = m.x - x, rz = m.z - z, t = rx * dx + rz * dz;
      if (t > -1 && t < 9 && Math.abs(rx * dz - rz * dx) < m.r + 1.6) hurt(m, 90, { stun: 1.2, kx: (rx - dx * t) * 5 + dx * 6, kz: (rz - dz * t) * 5 + dz * 6 });
    }
    else if (id === 'machi.q') this.boom(x, z, 8, 170 * N * mul, by, { stun: 2, knock: 9 });
    else if (id === 'anna.e') touch(6, { mark: 4 * dur });
    else if (id === 'anna.s') touch(15, { mark: 6 * dur });
    else if (id === 'leona.e') {
      const near = [...this.mobs].sort((p, q) => dist(x, z, p.x, p.z) - dist(x, z, q.x, q.z)).slice(0, 5);
      near.forEach((m, i) => this.later.push({ t: .12 * i + .15, run: () => { if (m.hp > 0) { this.emit({ t: 'zap', x, z, tx: m.x, tz: m.z, c: 0x5ef0a4 }); hurt(m, 85, { mark: 4 * dur }); } } }));
    }
    else if (id === 'leona.s') touch(6, { slow: 3 * dur });
    else if (id === 'leona.q') { touch(10, { stun: 2 }); this.emit({ t: 'boom', x, z, r: 10, c: 0x5ef0a4 }); }
    else if (id === 'copy.e') zone({ type: 'decoy', x, z, r: 3.5, life: 6 });
    else if (id === 'copy.s') for (let i = 0; i < 3; i++) { const a = (c.a || 0) + i * Math.PI * 2 / 3; zone({ type: 'mine', x: clamp(x - Math.sin(a) * 2, -ARENA + 1, ARENA - 1), z: clamp(z - Math.cos(a) * 2, -ARENA + 1, ARENA - 1), r: 2.6, life: 18 }); }
    else if (id === 'copy.q') for (const side of [-1, 1]) zone({ type: 'clone', owner: by, side, x: x + side * 1.4, z, r: 14, life: 9 * dur, dps: 150 * N });
    else if (id === 'frost.e') { const tx = c.tx ?? x + dx * 8, tz = c.tz ?? z + dz * 8; this.emit({ t: 'zap', x, z, tx, tz, c: 0x9fe8ff }); this.boom(tx, tz, 3.8, 70 * N * mul, by, { stun: 2.5, c: 0x9fe8ff }); }
    else if (id === 'frost.s') zone({ type: 'chill', owner: by, x, z, r: 7, life: 6 * dur, dps: 26 * N });
    else if (id === 'frost.q') { for (const m of [...this.mobs]) hurt(m, 110, { stun: 4 }); this.emit({ t: 'boom', x, z, r: 22, c: 0x9fe8ff }); }
    else if (id === 'build.e') zone({ type: 'turret', x, z, r: 14, life: 12 * dur, dps: 110 * N });
    else if (id === 'build.s') {
      const tx = clamp(x + dx * 6, -ARENA + 2, ARENA - 2), tz = clamp(z + dz * 6, -ARENA + 2, ARENA - 2);
      for (const m of this.around(x, z, 11)) if (m.kind !== 'boss') { m.kx += (tx - m.x) * 5; m.kz += (tz - m.z) * 5; this.afflict(m, { stun: 1.4 }); }
      this.later.push({ t: .6, run: () => this.boom(tx, tz, 4, 80 * N * mul, by, { stun: 1, c: 0xb070ff }) });
    }
    else if (id === 'build.q') for (let i = 0; i < 14; i++) this.later.push({ t: .22 * i, run: () => {
      const m = this.mobs.length ? this.mobs[Math.floor(this.rng() * this.mobs.length)] : null;
      this.boom(m ? m.x : (this.rng() - .5) * 30, m ? m.z : (this.rng() - .5) * 30, 3.2, 130 * N * mul, by, { knock: 5, slow: 3, c: 0xff8a3d });
    } });
  }

  stepZones(dt, players) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const o = this.zones[i]; o.life -= dt; o.tick -= dt;
      if (o.owner !== undefined && o.type !== 'turret') {
        const p = players.find(q => q.id === o.owner);
        if (p) { o.x = p.x + (o.side || 0) * 1.4; o.z = p.z; }
      }
      if ((o.type === 'turret' || o.type === 'clone') && o.tick <= 0) {
        o.tick = .25;
        const m = nearestMob(o.x, o.z, this.mobs, o.r);
        if (m) { this.emit({ t: 'zap', x: +o.x.toFixed(1), z: +o.z.toFixed(1), tx: +m.x.toFixed(1), tz: +m.z.toFixed(1), c: 0xffe27a }); this.hit([{ id: m.id, dmg: o.dps * .25 * o.mul, mark: 3 }], o.by); }
      } else if (o.type === 'chill') {
        for (const m of this.around(o.x, o.z, o.r)) m.slow = Math.max(m.slow, .4);
        if (o.tick <= 0) { o.tick = .5; this.hit(this.around(o.x, o.z, o.r).map(m => ({ id: m.id, dmg: o.dps * .5 * o.mul })), o.by); }
      } else if (o.type === 'bubble') {
        for (const m of this.around(o.x, o.z, o.r + 1.5)) {
          m.slow = Math.max(m.slow, .6);
          const d = dist(o.x, o.z, m.x, m.z) || 1, edge = o.r + m.r;
          if (d >= edge) continue;
          const nx = o.x + (m.x - o.x) / d * edge, nz = o.z + (m.z - o.z) / d * edge;
          if (!blocked(nx, nz, m.r * .5)) { m.x = nx; m.z = nz; }
        }
      } else if (o.type === 'mine' && this.around(o.x, o.z, .5).length) {
        this.zones.splice(i, 1); this.boom(o.x, o.z, o.r, 150 * (TUNE['copy.s'] || 1) * o.mul, o.by, { knock: 8, slow: 4, c: 0xff5fa2 }); continue;
      }
      if (o.life <= 0) {
        this.zones.splice(i, 1);
        if (o.type === 'decoy') this.boom(o.x, o.z, o.r, 140 * (TUNE['copy.e'] || 1) * o.mul, o.by, { knock: 8, stun: 1.5, c: 0xffffff });
      }
    }
  }

  step(dt, players) {
    if (!this.running) return;
    this.nPlayers = Math.max(1, players.length);
    if (players.length && players.every(p => p.dead)) {
      if ((this.deadT += dt) > 1.2) { this.running = false; this.emit({ t: 'over', ch: this.ch, wave: this.wave, kills: this.kills }); return; }
    } else this.deadT = 0;
    this.time += dt;
    for (let i = this.later.length - 1; i >= 0; i--) if ((this.later[i].t -= dt) <= 0) this.later.splice(i, 1)[0].run();
    this.stepZones(dt, players);
    if (this.breakT > 0) { if ((this.breakT -= dt) <= 0) { this.breakT = 0; this.beginWave(this.nPlayers); } return; }
    this.spawnT -= dt;
    if (this.pending.length && this.spawnT <= 0 && this.mobs.length < this.info.alive) {
      this.spawnT = this.info.gap;
      this.spawnAtDoor(this.pending.shift(), players);
    }
    const alive = players.filter(p => !p.dead), decoys = this.zones.filter(o => o.type === 'decoy');
    const targets = [...alive, ...decoys];
    if ((this.fieldT -= dt) <= 0 && targets.length) { this.fieldT = .35; this.buildField(targets); }
    for (const m of [...this.mobs]) this.stepMob(m, dt, alive, decoys);
    // 互相推開，不要疊成一團
    for (let i = 0; i < this.mobs.length; i++) for (let j = i + 1; j < this.mobs.length; j++) {
      const a = this.mobs[i], b = this.mobs[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.r + b.r) * .85;
      if (d >= min) continue;
      const push = (min - d) * .5, ux = d > .001 ? dx / d : 1, uz = d > .001 ? dz / d : 0;
      moveCircle(a, -ux * push, -uz * push, a.r * .5); moveCircle(b, ux * push, uz * push, b.r * .5);
    }
    if (!this.pending.length && !this.mobs.length) {
      this.emit({ t: 'clear', n: this.wave });
      if (this.wave >= WAVES) { this.running = false; this.emit({ t: 'chapter', ch: this.ch, secs: Math.round(this.time) }); }
      else this.breakT = BREAK;
    }
  }

  stepMob(m, dt, alive, decoys) {
    const d = MON[m.kind], info = this.info;
    m.mark = Math.max(0, m.mark - dt); m.slow = Math.max(0, m.slow - dt); m.cd -= dt;
    if (m.kx || m.kz) {
      moveCircle(m, m.kx * dt, m.kz * dt, m.r * .5);
      const damp = Math.exp(-dt * 6); m.kx *= damp; m.kz *= damp;
      if (Math.abs(m.kx) + Math.abs(m.kz) < .05) m.kx = m.kz = 0;
    }
    if (m.stun > 0) { m.stun -= dt; m.wind = 0; return; }
    if (m.wind > 0) {   // 蓄力中：站定，時間到時目標還在範圍內才打得到
      if ((m.wind -= dt) <= 0) {
        m.wind = 0; m.cd = Math.max(.3, d.cd - WINDUP);
        const p = alive.find(q => q.id === m.aim);
        if (p && dist(m.x, m.z, p.x, p.z) <= m.r + 1.25) this.emit({ t: 'atk', to: p.id, id: m.id, d: Math.round(d.dmg * info.dmgMul * (m.elite ? 1.5 : 1)) });
      }
      return;
    }
    let t = null, best = 1e9;
    for (const p of alive) { const v = dist(m.x, m.z, p.x, p.z); if (v < best) { best = v; t = p; } }
    for (const o of decoys) { const v = dist(m.x, m.z, o.x, o.z) * .35; if (v < best && m.kind !== 'boss') { best = v; t = o; } }
    if (!t) return;
    const gap = dist(m.x, m.z, t.x, t.z), reach = m.r + .75, isPlayer = !t.type;
    if (m.kind === 'boss') {
      if ((m.slam -= dt) <= 0 && isPlayer) { m.slam = 6.5; this.emit({ t: 'slam', x: +t.x.toFixed(2), z: +t.z.toFixed(2), r: 3.4, wait: 1.5, d: Math.round(30 * info.dmgMul) }); }
      if ((m.call -= dt) <= 0) { m.call = 11; for (let i = 0; i < 3 && this.mobs.length < info.alive + 4; i++) { const a = i * 2.1; if (!blocked(m.x + Math.cos(a) * 2.2, m.z + Math.sin(a) * 2.2, .5)) this.spawn('grunt', false, m.x + Math.cos(a) * 2.2, m.z + Math.sin(a) * 2.2); } }
    }
    const ranged = d.range && isPlayer && gap < d.range && gap > reach + 1 && canSee(m.x, m.z, t.x, t.z);
    if (ranged) {
      if (m.cd <= 0) {
        m.cd = d.cd;
        const sp = 8, ux = (t.x - m.x) / gap, uz = (t.z - m.z) / gap;
        this.emit({ t: 'spit', x: +m.x.toFixed(2), z: +m.z.toFixed(2), vx: +(ux * sp).toFixed(2), vz: +(uz * sp).toFixed(2), d: Math.round(d.dmg * info.dmgMul) });
      }
      return;
    }
    if (gap <= reach) {
      if (m.cd <= 0 && isPlayer) { m.wind = WINDUP; m.aim = t.id; }
      return;
    }
    const dir = canWalk(m.x, m.z, t.x, t.z, m.r * .5) ? [(t.x - m.x) / gap, (t.z - m.z) / gap] : this.fieldDir(m) || [(t.x - m.x) / gap, (t.z - m.z) / gap];
    const speed = d.speed * info.speedMul * (m.slow > 0 ? .5 : 1) * (this.rng() * .1 + .95);
    moveCircle(m, dir[0] * speed * dt, dir[1] * speed * dt, Math.min(.5, m.r * .5));
  }

  // 連線快照：[編號, 種類, 圖樣, x×10, z×10, 血量‰, 狀態旗標, 最大血量]
  snapshot() {
    return { ch: this.ch, w: this.wave, left: this.left, brk: Math.ceil(this.breakT || 0),
      ms: this.mobs.map(m => [m.id, MON[m.kind].i, m.v, Math.round(m.x * 10), Math.round(m.z * 10), Math.max(1, Math.ceil(m.hp / m.max * 1000)), (m.elite ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.slow > 0 ? 4 : 0) | (m.mark > 0 ? 8 : 0) | (m.wind > 0 ? 16 : 0), m.max]),
      zs: this.zones.map(o => [o.type, Math.round(o.x * 10), Math.round(o.z * 10), o.r]) };
  }
}
/** 訪客端：用快照更新自己的怪物清單（位置平滑靠近） */
export function applySnapshot(list, ms) {
  const old = new Map(list.map(m => [m.id, m]));
  return ms.map(([id, ki, v, x, z, hp, f, max]) => {
    const def = MONSTERS[ki] || MONSTERS[0], elite = !!(f & 1);
    const m = old.get(id) || { id, kind: def.id, x: x / 10, z: z / 10 };
    Object.assign(m, { v, elite, r: def.r * (elite ? 1.2 : 1), tx: x / 10, tz: z / 10, max, hp: hp / 1000 * max, stun: f & 2 ? .2 : 0, slow: f & 4 ? .2 : 0, mark: f & 8 ? .2 : 0, wind: f & 16 ? .2 : 0 });
    return m;
  });
}
