// 紅包雨的規則與所有數值（不碰畫面，test.mjs 直接測這份）。座標用虛擬尺寸：寬固定 390，高依螢幕比例。
export const W = 390, TIME = 60, FEVER = 8, NEED = ['恭', '喜', '發', '財'];
export const VALUE = { red: 10, gold: 50, boss: 100, coin: 15 };
export const BONUS = [[15, 2], [10, 1.5], [5, 1.2], [0, 1]];          // 一次存越多，加成越高
export const bonusOf = n => BONUS.find(b => n >= b[0])[1];
export const MAX_STACK = 24;
const EDGE = 20, TUG = 3;                                          // TUG：塔甩動時把人一起扯過去的力道

// 親戚的靈魂拷問：[問題, 高招, 老實回答]
export const ASK = [
  ['有對象了嗎？', '阿姨您今天好年輕！', '還沒有耶…'],
  ['年終領多少啊？', '夠買您愛吃的蛋捲！', '呃…不太多…'],
  ['什麼時候買房？', '先幫您把年菜買好！', '頭期款還在存…'],
  ['是不是又胖了？', '這叫福氣啦！', '真的有胖嗎…'],
  ['還在畫圖喔？', '您手上紅包就是我畫的！', '每天都在改稿…'],
  ['怎麼還沒升官？', '老闆說我是秘密武器！', '我也很想知道…'],
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

export function create({ h = 780, rng = Math.random, noon = false } = {}) {
  const g = {
    h, noon, t: TIME, x: W / 2, tx: W / 2, v: 0, stack: [], lean: 0, lv: 0,
    score: 0, items: [], letters: [false, false, false, false], fever: 0, double: 0, slow: 0, stuck: 0,
    combo: 0, dep: null, ask: null, asked: false, over: false, spawnIn: .5, charmIn: 5, ev: [],
    stat: { red: 0, gold: 0, best: 0, saved: 0, bad: 0, lost: 0, fever: 0, combo: 0 },
  };
  const footY = () => g.h * .8, headY = () => footY() - 92;
  const step = () => Math.min(15.5, Math.max(8, (headY() - 175) / Math.max(1, g.stack.length)));
  const emit = (k, o = {}) => g.ev.push({ k, ...o });
  // 紅包塔上第 i 個的位置（越上面歪越多）
  const at = i => ({ x: g.x + g.lean * (i + 1) * (i + 6) * .6, y: headY() - 7 - i * step() });
  Object.assign(g, { footY, headY, step, at });

  function pick() {
    const p = 1 - g.t / TIME;
    if (g.fever > 0) return rng() < .5 ? 'coin' : rng() < .55 ? 'gold' : 'red';
    const table = { red: 60, gold: g.noon ? 18 : 9, boss: 4, cracker: 5, paper: lerp(8, 17, p), bill: lerp(5, 11, p) };
    let r = rng() * Object.values(table).reduce((a, b) => a + b);
    for (const k in table) if ((r -= table[k]) < 0) return k;
    return 'red';
  }
  function add(k, extra = {}) {
    const p = 1 - g.t / TIME, sp = { gold: 1.32, coin: 1.25, cracker: 1.1, paper: .82, bill: .9, charm: .85 }[k] || 1;
    let x = 28 + rng() * (W - 56);
    const last = g.items[g.items.length - 1]; if (last && Math.abs(last.x - x) < 46 && last.y < 60) x = 28 + (x + 150) % (W - 56);
    g.items.push({ k, x, x0: x, y: -50, vy: lerp(175, 300, p) * sp * (.9 + rng() * .2), sway: k === 'gold' ? 34 : k === 'paper' || k === 'bill' ? 24 : 8,
      ph: rng() * 6.28, r: (rng() - .5) * .5, vr: (rng() - .5) * (k === 'red' ? 1.2 : .7), age: 0, d: 1 + Math.floor(rng() * 3), ...extra });
  }
  function lose(n, why) {
    n = Math.min(n, g.stack.length); if (!n) return 0;
    const out = []; for (let i = 0; i < n; i++) { const a = at(g.stack.length - 1); out.push({ ...a, d: g.stack.pop().d }); }
    g.stat.lost += n; emit('lose', { list: out, why }); return n;
  }
  function push(k, val, d) {
    if (g.stack.length >= MAX_STACK) { const a = at(g.stack.length - 1); emit('full', a); return; }
    g.stack.push({ v: val, d }); g.stat.best = Math.max(g.stat.best, g.stack.length);
  }
  function hit(o) {
    const pos = { x: o.x, y: o.y };
    if (o.k === 'red' || o.k === 'gold' || o.k === 'coin') {
      g.combo++; g.stat.combo = Math.max(g.stat.combo, g.combo);
      const v = (VALUE[o.k] + Math.min(5, Math.floor(g.combo / 5))) * (g.double > 0 ? 2 : 1);
      if (o.k === 'coin') { g.score += v; emit('coin', { ...pos, v }); return; }
      g.stat[o.k]++; push(o.k, v, o.k === 'gold' ? 6 : 1 + (g.stat.red % 5)); emit(o.k, { ...pos, v });
    } else if (o.k === 'boss') {
      if (rng() < .68) { const v = VALUE.boss * (g.double > 0 ? 2 : 1); push('boss', v, 6); g.combo++; emit('boss', { ...pos, v }); }
      else { g.slow = 3; g.combo = 0; g.stat.bad++; emit('overtime', pos); }
    } else if (o.k === 'cracker') {
      let n = 0; for (const q of g.items) if (!q.dead && (q.k === 'paper' || q.k === 'bill')) { q.dead = true; n++; emit('burn', { x: q.x, y: q.y }); }
      g.score += n * 15; g.lv += (rng() < .5 ? -1 : 1) * .35; emit('cracker', { ...pos, n, v: n * 15 });
    } else if (o.k === 'paper') { g.stuck = 2.6; g.combo = 0; g.stat.bad++; emit('paper', pos); lose(2, 'paper'); }
    else if (o.k === 'bill') { g.combo = 0; g.stat.bad++; const v = Math.min(g.score, 40); g.score -= v; emit('bill', { ...pos, v }); }
    else if (o.k === 'charm') {
      g.letters[o.c] = true; emit('charm', { ...pos, c: o.c });
      if (g.letters.every(Boolean)) { g.fever = FEVER; g.stat.fever++; g.charmIn = FEVER + 5; for (const q of g.items) if (q.k === 'paper' || q.k === 'bill') q.dead = true; emit('fever'); }
    }
  }
  g.deposit = () => {
    if (g.over || g.dep || g.ask || !g.stack.length) return false;
    const n = g.stack.length; g.dep = { n, m: bonusOf(n), sum: 0, wait: 0 }; emit('dep', { n }); return true;
  };
  g.answer = good => {
    if (!g.ask) return; const ok = good === true; g.ask = null;
    if (ok) { g.double = 8; emit('askOk'); } else { emit('askBad'); lose(3, 'ask'); }
  };
  g.move = x => { g.tx = clamp(x, EDGE, W - EDGE); };

  g.update = real => {
    if (g.over) return;
    if (g.ask) { g.ask.left -= real; if (g.ask.left <= 0) g.answer(false); }
    const dt = g.ask ? real * .08 : real;
    const before = g.t; g.t = Math.max(0, g.t - dt);
    if (!g.asked && g.t <= 32 && g.t > 12 && g.fever <= 0 && !g.dep) g.asked = true, g.ask = { i: Math.floor(rng() * ASK.length), flip: rng() < .5, left: 6 }, emit('ask');
    if (Math.ceil(before) !== Math.ceil(g.t) && g.t <= 10 && g.t > 0) emit('tick', { n: Math.ceil(g.t) });
    for (const k of ['double', 'slow', 'stuck']) g[k] = Math.max(0, g[k] - dt);
    if (g.fever > 0 && (g.fever -= dt) <= 0) { g.fever = 0; g.letters.fill(false); emit('feverEnd'); }

    // 移動：頭上越多越慢
    const n = g.stack.length, vmax = Math.max(330, 820 - n * 21) * (g.slow > 0 ? .45 : 1) * (g.dep ? .5 : 1);
    const want = clamp((g.tx - g.x) * 13, -vmax, vmax), v0 = g.v;
    g.v += (want - g.v) * Math.min(1, dt * 16); g.x = clamp(g.x + (g.v + g.lv * n * TUG) * dt, EDGE, W - EDGE);
    // 紅包塔：彈簧擺動，越高越晃，急轉太多次會倒一截
    const acc = clamp((g.v - v0) / Math.max(dt, .001), -9000, 9000);
    // 越高：彈力越強、越不容易停、甩得越大
    g.lv += (-g.lean * (40 + n * 2.6) - g.lv * Math.max(1.5, 4.6 - n * .16) - acc * .0025 * (.4 + n * .1)) * dt; g.lean += g.lv * dt;
    if (n >= 9 && Math.abs(g.lean) > .68 - n * .0125) { lose(Math.ceil(n * .4), 'topple'); g.lv *= -.3; g.lean *= .4; g.combo = 0; emit('topple'); }
    g.lean = clamp(g.lean, -.62, .62);

    // 存進聚寶盆
    if (g.dep) {
      g.dep.wait -= dt;
      while (g.dep && g.dep.wait <= 0) {
        if (!g.stack.length) { const v = Math.round(g.dep.sum * g.dep.m); g.score += v; emit('saved', { v, n: g.dep.n, m: g.dep.m }); g.stat.saved += g.dep.n; g.dep = null; break; }
        const a = at(g.stack.length - 1), s = g.stack.pop(); g.dep.sum += s.v; g.dep.wait += .042; emit('drop', { ...a, d: s.d, i: g.dep.n - g.stack.length });
      }
    }
    // 掉落
    g.spawnIn -= dt; g.charmIn -= dt;
    if (g.spawnIn <= 0) { add(pick()); g.spawnIn += (g.fever > 0 ? .1 : lerp(.56, .3, 1 - g.t / TIME) * (g.noon ? .75 : 1)) * (.75 + rng() * .5); }
    if (g.charmIn <= 0 && g.fever <= 0) { const miss = g.letters.map((b, i) => b ? -1 : i).filter(i => i >= 0); add('charm', { c: miss[Math.floor(rng() * miss.length)] }); g.charmIn = 4.6; }
    const topI = g.stack.length - 1, top = topI >= 0 ? at(topI) : { x: g.x, y: headY() };
    for (const o of g.items) {
      if (o.dead) continue;
      o.age += dt; o.y += o.vy * dt; o.x = clamp(o.x0 + Math.sin(o.age * 2.4 + o.ph) * o.sway, 20, W - 20); o.r += o.vr * dt;
      if (g.dep) continue;                                  // 彎腰存紅包時接不到
      if (o.y > top.y - 16 && o.y < headY() + 46) {
        // 沿著塔身找最近的一層
        const i = clamp(Math.round((headY() - 7 - o.y) / step()), -1, topI), cx = i < 0 ? g.x : at(i).x;
        const reach = o.k === 'paper' || o.k === 'bill' ? 31 : 44;   // 好東西判定寬、壞東西判定窄
        if (Math.abs(o.x - cx) < reach) { o.dead = true; hit(o); }
      } else if (o.y > g.h * .86) { o.dead = true; if (o.k === 'gold') emit('miss', { x: o.x, y: o.y }); }
    }
    g.items = g.items.filter(o => !o.dead);
    if (g.t <= 0) { g.over = true; if (g.dep) { const v = Math.round((g.dep.sum + g.stack.reduce((a, s) => a + s.v, 0)) * g.dep.m); g.score += v; g.stat.saved += g.dep.n; g.stack = []; g.dep = null; } emit('over', { left: g.stack.length }); }
  };
  return g;
}
