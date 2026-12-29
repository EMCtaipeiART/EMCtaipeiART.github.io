// 搶紅包的規則與所有數值（不碰畫面與連線，grab-test.mjs 直接測這份）。
// 座標：x 0～390；y 是離地高度（地板 0、往上為正），各家手機高度不同也能用同一份世界。
export const W = 390, TIME = 90, LAST = 15, CHEST = W / 2, SEATS = 4, MAX = 20, HEAD = 70, GOD = 6;
export const VALUE = { red: 10, gold: 40 };
export const KINDS = ['red', 'gold', 'paper', 'hat'];
const EDGE = 24, SKY = 720, DASH = .2, CD = 1.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const topOf = p => HEAD + p.stack.length * 8;

export const seat = (name, o = {}) => ({ name, bot: false, remote: false, x: CHEST, tx: CHEST, v: 0, dir: 1, stack: [], score: 0, dash: 0, dashDir: 1, hit: false, cd: 0, stun: 0, safe: 0, god: 0, slow: 0, bank: 0, bankN: 0, think: 0, steal: 0, robbed: 0, seen: 0, ...o });
/** 走路：自己的手機先動，連線時各人回報自己的位置，所以房主和客人共用這一段 */
export function walk(p, dt) {
  const top = (p.god > 0 ? 620 : Math.max(250, 560 - p.stack.length * 14)) * (p.slow > 0 ? .5 : 1);
  if (p.dash > 0) p.v = p.dashDir * 880; else { const want = p.stun > 0 ? 0 : clamp((p.tx - p.x) * 13, -top, top); p.v += (want - p.v) * Math.min(1, dt * (p.stun > 0 ? 6 : 15)); }
  if (Math.abs(p.v) > 30) p.dir = Math.sign(p.v); p.x = clamp(p.x + p.v * dt, EDGE, W - EDGE);
}

export function createGrab({ seats, rng = Math.random, time = TIME }) {
  const g = { t: time, players: seats.map((s, i) => seat(s.name, { bot: Boolean(s.bot), remote: Boolean(s.remote), greed: 6 + i % 3 * 2, x: W * (i + .5) / seats.length, tx: W * (i + .5) / seats.length })), items: [], ev: [], over: false, spawnIn: .2, hatIn: 16, id: 1 };
  const emit = (k, o = {}) => g.ev.push({ k, ...o });
  const ratio = () => g.t <= LAST ? 2 : 1;
  function put(k, o) { g.items.push({ id: g.id = g.id % 9000 + 1, k, x: 0, y: SKY, vx: 0, vy: 0, age: 0, d: 1 + Math.floor(rng() * 3), loose: false, ...o }); }
  function spawn() {
    const r = rng(), k = r < .82 ? 'red' : r < .92 ? 'gold' : 'paper'; let x = 30 + rng() * (W - 60); if (Math.abs(x - CHEST) < 40) x += x < CHEST ? -45 : 45;
    put(k, { x, vy: -(k === 'gold' ? 290 : 205 + rng() * 60) });
  }
  function scatter(p, n, dir) {                                 // 頭上的紅包噴出去，誰都能撿
    for (let i = 0; i < n; i++) { const s = p.stack.pop(); put(s, { x: p.x, y: topOf(p), vx: dir * (40 + rng() * 170) + (rng() - .5) * 150, vy: 130 + rng() * 190, loose: true }); }
  }
  g.dash = (i, dir) => {
    const p = g.players[i]; if (g.over || !p || p.stun > 0 || p.dash > 0 || p.cd > 0) return false;
    p.dash = DASH; p.dashDir = dir || p.dir; p.cd = p.god > 0 ? .5 : CD; p.hit = false; emit('dash', { p: i, d: p.dashDir }); return true;
  };
  /** 點一下往哪邊衝：130px 內有人就朝他，否則朝面對的方向 */
  g.aim = i => aimFrom(g.players, i);
  function bump(a, b, i, j) {
    a.hit = true; const dir = Math.sign(b.x - a.x) || a.dashDir;
    if (b.god > 0) { a.dash = 0; a.stun = .5; a.v = -dir * 420; emit('bounce', { p: i, q: j, x: b.x }); return; }
    if (b.dash > 0 && !b.hit) { for (const [q, s] of [[a, -dir], [b, dir]]) { q.dash = 0; q.hit = true; q.stun = .3; q.v = s * 520; } emit('clash', { p: i, q: j, x: (a.x + b.x) / 2 }); return; }
    const n = b.stack.length ? Math.max(2, Math.ceil(b.stack.length * .6)) : 0, m = Math.min(n, b.stack.length);
    scatter(b, m, dir); b.stun = .75; b.safe = 2.2; b.dash = 0; b.v = dir * 520; b.bankN = 0; a.steal += m; b.robbed += m; emit('bump', { p: i, q: j, x: b.x, n: m });
  }
  function bot(p, i, dt) {
    if ((p.think -= dt) > 0) return; p.think = .16 + rng() * .2;
    const near = g.players.map((q, j) => ({ q, j, d: Math.abs(q.x - p.x) })).filter(o => o.j !== i && o.q.safe <= 0 && o.q.god <= 0 && o.q.stack.length >= 5 && o.d < 100).sort((a, b) => b.q.stack.length - a.q.stack.length)[0];
    if (near && p.cd <= 0 && rng() < .15) { g.dash(i, Math.sign(near.q.x - p.x) || 1); return; }
    const full = p.stack.length >= (g.t < LAST + 6 && g.t > LAST ? 14 : p.greed || 7) || g.t < 5 && p.stack.length > 0 || p.bankN > 0 && p.stack.length > 0;
    if (full) { p.tx = CHEST + (rng() - .5) * 20; return; }
    let best = null, val = 0; for (const o of g.items) { if (o.k === 'paper') continue; const eta = o.loose ? .2 : Math.max(0, (o.y - topOf(p)) / -o.vy), d = Math.abs(o.x - p.x); if (d / 330 > eta + .5) continue; const v = ({ hat: 6, gold: 3 }[o.k] || 1) * (o.loose ? 1.6 : 1) / (.5 + eta + d / 300); if (v > val) { val = v; best = o; } }
    p.tx = best ? best.x + (rng() - .5) * 26 : p.x + (rng() - .5) * 60;
  }

  g.update = dt => {
    if (g.over) return;
    const was = g.t; g.t = Math.max(0, g.t - dt); if (was > LAST && g.t <= LAST) emit('last'); if (Math.ceil(was) !== Math.ceil(g.t) && g.t <= 5 && g.t > 0) emit('tick', { n: Math.ceil(g.t) });
    g.players.forEach((p, i) => {
      for (const k of ['cd', 'stun', 'safe', 'god', 'slow']) p[k] = Math.max(0, p[k] - dt);
      if (p.bot) bot(p, i, dt);
      if (p.remote && p.stun <= 0) { p.rx = clamp((p.rx ?? p.x) + p.v * dt * .6, EDGE, W - EDGE); p.x += (p.rx - p.x) * Math.min(1, dt * 22); } else walk(p, dt);
      if (p.dash > 0) { for (let j = 0; j < g.players.length; j++) { const q = g.players[j]; if (j !== i && !p.hit && q.safe <= 0 && p.dash > 0 && Math.abs(q.x - p.x) < 34) bump(p, q, i, j); } p.dash = Math.max(0, p.dash - dt); if (p.dash <= 0 && !p.hit) p.slow = Math.max(p.slow, .3); }
      // 站在聚寶盆前就會一個一個存；一口氣存到第 9 個起加倍，最後 15 秒再加倍
      if (p.stack.length && p.stun <= 0 && p.dash <= 0 && Math.abs(p.x - CHEST) < 36) {
        p.bank -= dt; if (p.bank <= 0) { p.bank = .085; const k = p.stack.pop(), v = VALUE[k] * (++p.bankN > 8 ? 2 : 1) * ratio(); p.score += v; emit('bank', { p: i, v, n: p.bankN, g: k === 'gold' ? 1 : 0 }); }
      } else { if (p.bankN) emit('banked', { p: i, n: p.bankN }); p.bankN = 0; p.bank = .12; }
    });
    g.spawnIn -= dt; g.hatIn -= dt;
    if (g.spawnIn <= 0) { spawn(); g.spawnIn += (g.t <= LAST ? .19 : .3) * (.75 + rng() * .5) * 3.4 / (g.players.length + 1); }
    if (g.hatIn <= 0 && g.t > 8) { put('hat', { x: 60 + rng() * (W - 120), vy: -170 }); g.hatIn = 22 + rng() * 6; emit('hat'); }
    for (const o of g.items) {
      o.age += dt;
      if (o.loose) { if (o.y > 0 || o.vy > 0) { o.vy -= 900 * dt; o.y += o.vy * dt; o.x += o.vx * dt; if (o.x < 14 || o.x > W - 14) { o.vx *= -.6; o.x = clamp(o.x, 14, W - 14); } if (o.y <= 0) { o.y = 0; if (o.vy < -160) { o.vy *= -.35; o.vx *= .5; } else { o.vy = 0; o.vx = 0; } } } if (o.age > 5) o.dead = true; }
      else { o.y += o.vy * dt; if (o.y < -30) o.dead = true; }
      if (o.dead || o.loose && o.age < .4) continue;
      let who = -1, dist = 99; g.players.forEach((p, i) => { const d = Math.abs(o.x - p.x), reach = o.k === 'paper' ? 26 : 33; if (p.stun <= 0 && d < reach && d < dist && o.y < topOf(p) + 8 && (o.loose || o.y > 18)) { who = i; dist = d; } });
      if (who < 0) continue; const p = g.players[who];
      if (o.k === 'paper') { o.dead = true; if (p.god <= 0) { p.slow = 2; emit('paper', { p: who }); } }
      else if (o.k === 'hat') { o.dead = true; p.god = GOD; p.stun = 0; p.slow = 0; p.cd = 0; emit('god', { p: who }); }
      else if (p.stack.length < MAX) { o.dead = true; p.stack.push(o.k); emit('catch', { p: who, g: o.k === 'gold' ? 1 : 0, x: Math.round(o.x), y: Math.round(o.y) }); }
    }
    g.items = g.items.filter(o => !o.dead);
    if (g.t <= 0) { g.over = true; emit('over'); }
  };
  return g;
}
export function aimFrom(players, i) { const p = players[i]; let best = 130, dir = p.dir; players.forEach((q, j) => { const d = Math.abs(q.x - p.x); if (j !== i && d < best && q.safe <= 0) { best = d; dir = Math.sign(q.x - p.x) || p.dir; } }); return dir; }
/** 名次：同分看搶到幾個 */
export const rankOf = players => players.map((p, i) => ({ i, p })).sort((a, b) => b.p.score - a.p.score || b.p.steal - a.p.steal || a.i - b.i).map(o => o.i);
export const grabWord = r => ['全場紅包都是你的', '差一點就是第一', '手氣還行，再搶一場', '紅包都被別人拿走了'][r - 1] || '';

/* 連線用：房主把世界壓成一小包，客人還原 */
const r = v => Math.round(v), d2 = v => Math.round(v * 100);
export const pack = g => ({ T: d2(g.t), P: g.players.map(p => [r(p.x), r(p.v), p.dir, d2(p.dash), d2(p.stun), d2(p.safe), d2(p.god), d2(p.slow), d2(p.cd), p.score, p.stack.map(k => k === 'gold' ? 'g' : 'r').join(''), p.bankN, p.steal, p.dashDir]), I: g.items.map(o => [o.id, KINDS.indexOf(o.k), r(o.x), r(o.y), r(o.vx), r(o.vy), o.loose ? 1 : 0, o.d]) });
/** 客人的世界：別人照房主說的平滑跟上，自己的位置以自己手機為準（被撞時例外） */
export function createMirror(seats, me) {
  const g = { t: TIME, players: seats.map((s, i) => seat(s.name, { bot: Boolean(s.bot), x: W * (i + .5) / seats.length, tx: W * (i + .5) / seats.length })), items: [], ev: [], over: false, mirror: true };
  g.aim = i => aimFrom(g.players, i);
  g.dash = (i, dir) => { const p = g.players[i]; if (g.over || p.stun > 0 || p.dash > 0 || p.cd > 0) return false; p.dash = DASH; p.dashDir = dir; p.cd = p.god > 0 ? .5 : CD; p.lock = .35; return true; };
  g.apply = m => {
    g.t = m.T / 100;
    m.P.forEach((a, i) => { const p = g.players[i]; if (!p) return; const mine = i === me, stun = a[4] / 100;
      if (mine) { if (stun > 0 && p.stun <= 0) { p.x = a[0]; p.v = a[1]; p.dash = 0; } if (!(p.lock > 0)) p.cd = a[8] / 100; } else { p.rx = a[0]; p.v = a[1]; p.dir = a[2]; p.dash = a[3] / 100; p.dashDir = a[13]; p.cd = a[8] / 100; }
      p.stun = stun; p.safe = a[5] / 100; p.god = a[6] / 100; p.slow = a[7] / 100; p.score = a[9]; p.stack = [...a[10]].map(c => c === 'g' ? 'gold' : 'red'); p.bankN = a[11]; p.steal = a[12]; });
    const old = new Map(g.items.map(o => [o.id, o]));
    g.items = m.I.map(a => { const o = old.get(a[0]); if (o) { Object.assign(o, { ex: a[2] - o.x, ey: a[3] - o.y, vx: a[4], vy: a[5] }); return o; } return { id: a[0], k: KINDS[a[1]], x: a[2], y: a[3], vx: a[4], vy: a[5], loose: Boolean(a[6]), d: a[7], age: 0, ex: 0, ey: 0 }; });
  };
  g.update = dt => {
    if (g.over) return; g.t = Math.max(0, g.t - dt);
    g.players.forEach((p, i) => { for (const k of ['cd', 'stun', 'safe', 'god', 'slow']) p[k] = Math.max(0, p[k] - dt); if (p.lock > 0) p.lock -= dt; if (i === me) { walk(p, dt); if (p.dash > 0) p.dash = Math.max(0, p.dash - dt); } else { p.rx = clamp((p.rx ?? p.x) + p.v * dt, EDGE, W - EDGE); p.x += (p.rx - p.x) * Math.min(1, dt * 14); } });
    for (const o of g.items) { o.age += dt; const q = Math.min(1, dt * 12), fx = o.ex * q, fy = o.ey * q; o.ex -= fx; o.ey -= fy; if (o.loose && (o.y > 0 || o.vy > 0)) o.vy -= 900 * dt; o.x += o.vx * dt + fx; o.y += o.vy * dt + fy; if (o.loose && o.y < 0) { o.y = 0; o.vx = o.vy = 0; } }
  };
  return g;
}
/** 房主斷線或自己要離開連線：客人用眼前的狀態自己當房主，其他人換成電腦，把這場打完 */
export function promote(m, me, rng = Math.random) {
  const g = createGrab({ seats: m.players.map((p, i) => ({ name: p.name, bot: i !== me })), rng, time: m.t });
  m.players.forEach((p, i) => { const q = g.players[i]; for (const k of ['x', 'v', 'dir', 'stack', 'score', 'dash', 'dashDir', 'cd', 'stun', 'safe', 'god', 'slow', 'steal']) q[k] = p[k]; q.tx = i === me ? p.tx : p.x; });
  g.items = m.items.map(({ ex, ey, ...o }) => ({ ...o })); return g;
}
