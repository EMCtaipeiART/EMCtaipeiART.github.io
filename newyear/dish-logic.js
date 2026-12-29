// 年夜飯搶菜的規則與所有數值（不碰畫面與連線，dish-test.mjs 直接測這份）。
// 四個人坐在圓桌的 0／90／180／270 度，轉盤帶著菜一直轉；角度都是「桌上的絕對角度」，畫面再轉成自己坐在下面。
export const TIME = 60, LAST = 15, SEATS = 4, SLOTS = 10, NEAR = .27, SHARP = .1, BIG_HP = 3, TAU = Math.PI * 2;
export const DISH = ['fish', 'chicken', 'jar', 'ball', 'green', 'prawn', 'dumpling', 'cake'], NAMES = { fish: '紅燒魚', chicken: '烤雞', jar: '佛跳牆', ball: '獅子頭', green: '長年菜', prawn: '大蝦', dumpling: '水餃', cake: '年糕', crab: '帝王蟹', gold: '金元寶' };
export const KINDS = [...DISH, 'crab', 'gold'];
export const seatAt = i => i * TAU / SEATS;
export const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const CD = .3, SPIN_CD = 3.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const seat = (name, o = {}) => ({ name, bot: false, remote: false, score: 0, combo: 0, best: 0, served: 0, nag: 0, stun: 0, cd: 0, spin: 0, think: 0, ...o });
export const mult = combo => 1 + Math.min(10, combo) * .1;
/** 轉盤上第 s 格離第 i 位玩家面前多遠（弧度，0＝正中間） */
export const gap = (g, s, i) => wrap(g.phi + s * TAU / SLOTS - seatAt(i));
/** 現在下筷子會夾到哪一格；面前沒有菜回傳 -1 */
export function facing(g, i, reach = NEAR) { let best = -1, d = reach; g.slots.forEach((o, s) => { const q = Math.abs(gap(g, s, i)); if (o && q < d) { d = q; best = s; } }); return best; }

/** 記下「按下那一刻」面前是哪盤：手指放開或房主收到時再結算，才不會因為延遲夾錯 */
export const look = (g, i) => { const s = facing(g, i); return s < 0 ? { s: -1, id: 0, q: 1 } : { s, id: g.slots[s].id, q: Math.round(gap(g, s, i) * 1000) / 1000 }; };

export function createDish({ seats, rng = Math.random, time = TIME }) {
  const g = { t: time, phi: rng() * TAU, w: .5, dir: rng() < .5 ? 1 : -1, kick: 0, slots: [], orders: [], players: seats.map(s => seat(s.name, { bot: Boolean(s.bot), remote: Boolean(s.remote) })), ev: [], over: false, turnIn: 11, bigIn: 13, id: 1, refill: Array(SLOTS).fill(0) };
  const emit = (k, o = {}) => g.ev.push({ k, ...o }), pick = a => a[Math.floor(rng() * a.length)], dbl = () => g.t <= LAST ? 2 : 1, ran = () => 1 - g.t / TIME;
  const wanted = k => g.orders.some(o => o.k === k && o.wait <= 0);
  function cook(s, k) { g.slots[s] = { id: g.id = g.id % 9000 + 1, k, hp: k === 'crab' ? BIG_HP : 1, age: 0 }; }
  function fresh() {                                             // 補菜：先補長輩點了但桌上沒有的
    const on = k => g.slots.filter(o => o?.k === k).length, miss = g.orders.map(o => o.k).filter(k => !on(k)); if (miss.length && rng() < .7) return pick(miss);
    if (rng() < .06 && !on('gold')) return 'gold'; const least = Math.min(...DISH.map(on)); return pick(DISH.filter(k => on(k) <= least + (rng() < .3 ? 1 : 0)));
  }
  function order(e, wait = 0) { const used = g.orders.filter(o => o.e !== e).map(o => o.k), all = DISH.filter(k => !used.includes(k)), here = all.filter(k => g.slots.some(o => o?.k === k)), life = 13 - ran() * 4 + rng() * 2; const q = { e, k: pick(here.length && rng() < .8 ? here : all), left: life, life, wait, mad: 0 }; const i = g.orders.findIndex(o => o.e === e); if (i < 0) g.orders.push(q); else g.orders[i] = q; }
  for (let s = 0; s < SLOTS; s++) { cook(s, DISH[s % DISH.length]); g.slots[s].age = 1; } for (let e = 0; e < 4; e++) order(e, e * .5);
  const gain = (p, v) => { p.score += v; return v; };

  /** 夾：slot／id 是連線客人自己畫面上看到的那盤，容許一點延遲 */
  g.grab = (i, see) => {
    const p = g.players[i]; if (g.over || !p || p.stun > 0 || p.cd > 0) return false; let s = see ? see.s : facing(g, i);
    if (see && !(g.slots[s] && g.slots[s].id === see.id && Math.abs(gap(g, s, i)) < NEAR + .45)) s = -1;
    p.cd = CD; if (s < 0) { p.cd = .5; emit('miss', { p: i }); return true; }
    const o = g.slots[s], sharp = (see ? Math.abs(see.q) : Math.abs(gap(g, s, i))) < SHARP, take = () => { g.slots[s] = null; g.refill[s] = 1 + rng() * .5; };
    if (o.k === 'crab') {
      o.hp--; o.age = 0; const done = o.hp <= 0, v = gain(p, (done ? 100 : 20) * dbl()); if (done) { take(); p.combo++; p.best = Math.max(p.best, p.combo); } emit('crab', { p: i, s, v, hp: o.hp });
    } else if (o.k === 'gold') { take(); emit('gold', { p: i, s, v: gain(p, 80 * dbl()) }); }
    else {
      const q = g.orders.find(q => q.k === o.k && q.wait <= 0); take();
      if (!q) { const v = Math.min(p.score, 40); p.score -= v; p.combo = 0; p.stun = 1.1 + .45 * Math.min(4, p.nag); p.nag++; emit('scold', { p: i, s, v, d: KINDS.indexOf(o.k), e: Math.floor(rng() * 4) }); return true; }
      const v = Math.round((30 + 20 * q.left / q.life + (sharp ? 10 : 0)) * mult(p.combo) / 5) * 5 * dbl(); p.combo++; p.best = Math.max(p.best, p.combo); p.served++; p.nag = Math.max(0, p.nag - .5); gain(p, v);
      emit('serve', { p: i, s, v, e: q.e, d: KINDS.indexOf(o.k), n: p.combo, x: sharp ? 1 : 0 }); order(q.e, .7);
    }
    return true;
  };
  /** 轉桌：往一邊推一把，附近的菜會被甩過來（也會被甩走） */
  g.spin = (i, d) => { const p = g.players[i]; if (g.over || !p || p.stun > 0 || p.spin > 0) return false; p.spin = SPIN_CD; g.kick = clamp(g.kick + d * 3.4, -4.5, 4.5); emit('spin', { p: i, d }); return true; };
  function bot(p, i, dt) {
    if ((p.think -= dt) > 0) return; p.think = .1 + rng() * .1; if (p.cd > 0 || p.stun > 0) return;
    const s = facing(g, i, .2); if (s < 0) return; const o = g.slots[s]; if (p.seen === o.id) return; const good = o.k === 'crab' || o.k === 'gold' || wanted(o.k);
    if (good) { if (rng() < .4 && Math.abs(g.kick) < 1.5) g.grab(i); else p.seen = o.k === 'crab' ? 0 : o.id; } else { p.seen = o.id; if (rng() < .012) g.grab(i); else if (rng() < .012 && p.spin <= 0) g.spin(i, rng() < .5 ? 1 : -1); }
  }

  g.update = dt => {
    if (g.over) return; const was = g.t; g.t = Math.max(0, g.t - dt);
    if (was > LAST && g.t <= LAST) emit('last'); if (Math.ceil(was) !== Math.ceil(g.t) && g.t <= 5 && g.t > 0) emit('tick', { n: Math.ceil(g.t) });
    if ((g.turnIn -= dt) <= 0 && g.t > 4) { g.turnIn = 8 + rng() * 5; g.dir *= -1; emit('turn', { d: g.dir }); }
    const top = g.dir * (.5 + ran() * .55); g.w += (top - g.w) * Math.min(1, dt * 2.2); g.kick *= Math.exp(-dt * 2.4); if (Math.abs(g.kick) < .02) g.kick = 0; g.phi = wrap(g.phi + (g.w + g.kick) * dt);
    if ((g.bigIn -= dt) <= 0 && g.t > 7) { const s = g.slots.findIndex((o, s) => !o || !wanted(o.k) && o.k !== 'gold' && !g.players.some((p, i) => Math.abs(gap(g, s, i)) < .5)); if (s >= 0) { cook(s, 'crab'); g.refill[s] = 0; g.bigIn = 15 + rng() * 4; emit('big', { s }); } else g.bigIn = .3; }
    g.slots.forEach((o, s) => { if (o) o.age += dt; else if ((g.refill[s] -= dt) <= 0) cook(s, fresh()); });
    for (const q of g.orders) { if (q.wait > 0) { q.wait -= dt; continue; } q.left -= dt; if (q.left <= 0) { emit('late', { e: q.e }); order(q.e, 1.1); } }
    g.players.forEach((p, i) => { for (const k of ['stun', 'cd', 'spin']) p[k] = Math.max(0, p[k] - dt); if (p.bot) bot(p, i, dt); });
    if (g.t <= 0) { g.over = true; emit('over'); }
  };
  return g;
}
export const rankOf = ps => ps.map((p, i) => ({ i, p })).sort((a, b) => b.p.score - a.p.score || b.p.served - a.p.served || a.i - b.i).map(o => o.i);
export const dishWord = r => ['整桌長輩都疼你', '差一筷子就第一', '有夾到，沒餓到', '菜都被別人夾走了'][r - 1] || '';

/* 連線用：房主把桌子壓成一小包，客人還原後自己往下轉 */
const d3 = v => Math.round(v * 1000), d2 = v => Math.round(v * 100);
export const pack = g => ({ T: d2(g.t), A: d3(g.phi), W: d3(g.w), K: d3(g.kick), S: g.slots.map(o => o ? [o.id, KINDS.indexOf(o.k), o.hp] : 0), O: g.orders.map(q => [q.e, DISH.indexOf(q.k), d2(q.left), d2(q.life), d2(Math.max(0, q.wait))]), P: g.players.map(p => [p.score, p.combo, p.best, p.served, d2(p.stun), d2(p.cd), d2(p.spin)]) });
export function createMirror(seats, me) {
  const g = { t: TIME, phi: 0, w: 0, kick: 0, slots: Array(SLOTS).fill(null), orders: [], players: seats.map(s => seat(s.name, { bot: Boolean(s.bot) })), ev: [], over: false, off: 0, first: true };
  // 自己下筷：先看自己畫面上面前是哪盤，回傳給房主裁定；分數等房主回來才算
  g.grab = (i, see) => { const p = g.players[i]; if (g.over || p.stun > 0 || p.cd > 0) return false; p.cd = see.s < 0 ? .5 : CD; p.lock = .3; return true; };
  g.spin = (i, d) => { const p = g.players[i]; if (g.over || p.stun > 0 || p.spin > 0) return false; p.spin = SPIN_CD; p.lock = .3; return true; };
  g.apply = m => {
    g.t = m.T / 100; const a = m.A / 1000; if (g.first) { g.phi = a; g.first = false; } g.off = wrap(a - g.phi); g.w = m.W / 1000; g.kick = m.K / 1000;
    g.slots = m.S.map((o, s) => o ? g.slots[s]?.id === o[0] ? Object.assign(g.slots[s], { hp: o[2] }) : { id: o[0], k: KINDS[o[1]], hp: o[2], age: 0 } : null);
    g.orders = m.O.map(o => ({ e: o[0], k: DISH[o[1]], left: o[2] / 100, life: o[3] / 100, wait: o[4] / 100 }));
    m.P.forEach((q, i) => { const p = g.players[i]; if (!p) return; [p.score, p.combo, p.best, p.served] = q; p.stun = q[4] / 100; if (i !== me || !(p.lock > 0)) { p.cd = q[5] / 100; p.spin = q[6] / 100; } });
  };
  g.update = dt => {
    if (g.over) return; g.t = Math.max(0, g.t - dt); g.kick *= Math.exp(-dt * 2.4); const c = g.off * Math.min(1, dt * 9); g.off -= c; g.phi = wrap(g.phi + (g.w + g.kick) * dt + c);
    for (const o of g.slots) if (o) o.age += dt; for (const q of g.orders) if (q.wait > 0) q.wait -= dt; else q.left = Math.max(0, q.left - dt); for (const p of g.players) { if (p.lock > 0) p.lock -= dt; for (const k of ['stun', 'cd', 'spin']) p[k] = Math.max(0, p[k] - dt); }
  };
  return g;
}
/** 房主離開：客人用眼前這桌接著打，其他人換成電腦 */
export function promote(m, me, rng = Math.random) {
  const g = createDish({ seats: m.players.map((p, i) => ({ name: p.name, bot: i !== me })), rng, time: m.t }); g.t = m.t; Object.assign(g, { phi: m.phi, w: m.w, dir: Math.sign(m.w) || 1, kick: m.kick });
  if (!m.first) { g.slots = m.slots.map(o => o && { ...o }); g.orders = m.orders.map(q => ({ ...q })); g.id = Math.max(1, ...g.slots.map(o => o ? o.id : 0)); }
  m.players.forEach((p, i) => { for (const k of ['score', 'combo', 'best', 'served', 'stun', 'cd', 'spin']) g.players[i][k] = p[k]; }); return g;
}
