// 年獸來襲的規則與所有數值（不碰畫面，beast-test.mjs 直接測這份）。寬固定 390，高依螢幕比例。
export const W = 390, TIME = 60, DIZZY = 5, RAGE = 15;              // RAGE：最後幾秒暴怒
export const DMG = { cracker: 20, big: 75, rocket: 45, lion: 450 };
const CHARGE = { cracker: 3.4, big: 9, rocket: 5.5 }, SPEED = { cracker: 1, big: .92, rocket: 1.35, bless: .85 };
export const COMBO = [[50, 2], [25, 1.5], [10, 1.2], [0, 1]];       // 連接越多傷害越高，被打到才歸零
export const comboOf = n => COMBO.find(c => n >= c[0])[1];
const EDGE = 22, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

export function createBeast({ h = 780, rng = Math.random } = {}) {
  const g = {
    h, t: TIME, x: W / 2, tx: W / 2, v: 0, items: [], shots: [], bads: [], combo: 0, power: 0, shield: false, stun: 0, busy: 0, safe: 0,
    b: { x: W / 2, tx: W / 2, st: 'idle', left: 0, mouth: 0 }, atkIn: 3.4, atkN: 0, spawnIn: .3, blessIn: 9, dmg: 0, over: false, ev: [], volley: null, lion: null,
    stat: { catch: 0, combo: 0, crit: 0, lion: 0, hurt: 0, stop: 0 },
  };
  const emit = (k, o = {}) => g.ev.push({ k, ...o }), rage = () => g.t <= RAGE;
  g.footY = () => g.h * .885; g.headY = () => g.footY() - 90; g.beastY = () => g.h * .3; g.mult = () => comboOf(g.combo);

  function hurtBeast(base, k, x, y) {
    const open = g.b.st === 'open', dizzy = g.b.st === 'dizzy', d = Math.round(base * (open ? 2.5 : dizzy ? 2 : g.b.st === 'stun' ? 1.5 : 1));
    g.dmg += d; if (open) g.stat.crit++; emit('hit', { d, crit: open, kind: k, x, y, dizzy });
    if (open && k !== 'lion' && ++g.b.mouth >= 3) { g.b.st = 'stun'; g.b.left = 2.2; g.stat.stop++; emit('stop'); }   // 丟進嘴裡三次就噎住，火吐不出來
  }
  function drop() {
    const p = 1 - g.t / TIME, r = rng(), k = r < .76 ? 'cracker' : r < .86 ? 'big' : 'rocket'; let x = 30 + rng() * (W - 60);
    const last = g.items[g.items.length - 1]; if (last && last.y < 40 + g.h * .1 && Math.abs(last.x - x) < 50) x = 30 + (x + 140) % (W - 60);
    put(k, x, lerp(200, 300, p));
  }
  function put(k, x, vy) { g.items.push({ k, x, x0: x, y: -46, vy: vy * SPEED[k] * (.92 + rng() * .16), ph: rng() * 6.28, r: (rng() - .5) * .5, vr: k === 'rocket' ? 0 : (rng() - .5) * 1.1, age: 0 }); }
  function attack() {
    g.atkN++; g.b.mouth = 0;
    if (g.atkN % 3 === 0) { g.b.st = 'roar'; g.b.left = .85; emit('roar'); }
    else { g.b.st = 'open'; g.b.left = rage() ? 1.15 : 1.4; emit('open'); }
  }
  function fire() {
    const n = rage() ? 4 : g.atkN < 3 ? 2 : 3; g.volley = { n, wait: 0 }; g.b.st = 'fire'; g.b.left = n * .3 + .2; emit('fire');
  }
  function papers() {                                              // 一整排改稿單，留一個缺口
    const cols = 6, gap = clamp(Math.floor(g.x / W * cols) + (rng() < .5 ? -1 : 1) * (1 + Math.floor(rng() * 2)), 0, cols - 2);
    for (let i = 0; i < cols; i++) if (i !== gap && i !== gap + 1) g.bads.push({ k: 'paper', x: (i + .5) * W / cols, y: g.beastY() + 40 - Math.abs(i - 2.5) * 6, vx: 0, vy: 205 + rng() * 14, r: 0, vr: (rng() - .5) * 2, age: 0 });
    emit('papers', { gap });
  }
  function struck(o) {
    if (g.shield) { g.shield = false; g.safe = .6; emit('block', { x: o.x, y: o.y }); return; }
    g.combo = 0; g.stat.hurt++; g.safe = 1.3;
    if (o.k === 'fire') { g.stun = .75; g.power = Math.max(0, g.power - 15); emit('hurt', { x: o.x, y: o.y }); } else { g.busy = 1.3; emit('paper', { x: o.x, y: o.y }); }
  }
  g.move = x => { g.tx = clamp(x, EDGE, W - EDGE); };
  g.ult = () => {
    if (g.over || g.lion || g.power < 100) return false;
    g.power = 0; g.lion = { q: 0, x0: g.x }; g.stat.lion++; g.bads = []; g.volley = null; g.b.st = 'idle'; g.b.left = 0; emit('lion'); return true;
  };

  g.update = dt => {
    if (g.over) return;
    const before = g.t; g.t = Math.max(0, g.t - dt);
    if (before > RAGE && g.t <= RAGE) emit('rage');
    if (Math.ceil(before) !== Math.ceil(g.t) && g.t <= 5 && g.t > 0) emit('tick', { n: Math.ceil(g.t) });
    for (const k of ['stun', 'busy', 'safe']) g[k] = Math.max(0, g[k] - dt);
    const want = g.stun > 0 ? 0 : clamp((g.tx - g.x) * 14, -840, 840); g.v += (want - g.v) * Math.min(1, dt * 17); g.x = clamp(g.x + g.v * dt, EDGE, W - EDGE);

    // 年獸
    const b = g.b, moving = b.st === 'idle' && !g.lion;
    if (moving) { const s = rage() ? 150 : 85, d = b.tx - b.x; if (Math.abs(d) < 4) b.tx = 105 + rng() * (W - 210); else b.x += Math.sign(d) * Math.min(Math.abs(d), s * dt); }
    if (b.st !== 'idle' && (b.left -= dt) <= 0) {
      const was = b.st; b.st = 'idle';
      if (was === 'open') fire(); else if (was === 'roar') papers(); else if (was === 'dizzy') emit('wake');
      if (b.st === 'idle') g.atkIn = (rage() ? 1.2 : lerp(3, 1.9, 1 - g.t / TIME)) * (.85 + rng() * .3);
    }
    if (moving && (g.atkIn -= dt) <= 0 && g.t > 1.5) attack();
    if (g.volley && (g.volley.wait -= dt) <= 0) {
      const y = g.beastY() + 20, tm = (g.headY() + 40 - y) / 330, aim = clamp(g.x + g.v * .15 + (rng() - .5) * 60, 20, W - 20);
      g.bads.push({ k: 'fire', x: b.x, y, vx: (aim - b.x) / tm, vy: 330, r: 0, vr: 0, age: 0 }); emit('spit', { x: b.x, y }); g.volley.wait = .3; if (--g.volley.n <= 0) g.volley = null;
    }
    // 舞獅
    if (g.lion && (g.lion.q += dt / .75) >= 1) { g.lion = null; b.st = 'dizzy'; b.left = DIZZY; hurtBeast(DMG.lion / 2, 'lion', b.x, g.beastY()); emit('dizzy'); }
    // 掉下來的鞭炮
    g.spawnIn -= dt; g.blessIn -= dt;
    if (g.spawnIn <= 0) { drop(); g.spawnIn += (b.st === 'dizzy' ? .21 : lerp(.52, .36, 1 - g.t / TIME)) * (.8 + rng() * .4); }
    if (g.blessIn <= 0) { put('bless', 40 + rng() * (W - 80), 200); g.blessIn = 13 + rng() * 4; }
    const top = g.headY() - 14, low = g.footY() - 22, free = g.stun <= 0 && g.busy <= 0;
    for (const o of g.items) {
      o.age += dt; o.y += o.vy * dt; o.x = clamp(o.x0 + Math.sin(o.age * 2.3 + o.ph) * 9, 20, W - 20); o.r += o.vr * dt;
      if (free && o.y > top && o.y < low && Math.abs(o.x - g.x) < 40) {
        o.dead = true;
        if (o.k === 'bless') { g.shield = true; emit('bless', { x: o.x, y: o.y }); continue; }
        g.combo++; g.stat.catch++; g.stat.combo = Math.max(g.stat.combo, g.combo); const full = g.power >= 100; if (b.st !== 'dizzy' && !g.lion) g.power = Math.min(100, g.power + CHARGE[o.k]);   // 暈眩時不集氣，不然會一直暈下去
       
        g.shots.push({ k: o.k, x: o.x, y: o.y, q: 0, base: DMG[o.k] * g.mult(), ph: (rng() - .5) * 80 }); emit('catch', { kind: o.k, x: o.x, y: o.y }); if (!full && g.power >= 100) emit('ready');
      } else if (o.y > g.h + 40) o.dead = true;
    }
    for (const s of g.shots) if ((s.q += dt / (s.k === 'rocket' ? .32 : .44)) >= 1) { s.dead = true; hurtBeast(s.base, s.k, b.x + s.ph * .6, g.beastY() + s.ph * .3); }
    for (const o of g.bads) {
      o.age += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt;
      if (g.safe <= 0 && o.y > top + 8 && o.y < low && Math.abs(o.x - g.x) < (o.k === 'fire' ? 27 : 34)) { o.dead = true; struck(o); } else if (o.y > g.h + 40) o.dead = true;
    }
    const live = o => !o.dead; g.items = g.items.filter(live); g.shots = g.shots.filter(live); g.bads = g.bads.filter(live);
    if (g.t <= 0) { for (const s of g.shots) g.dmg += Math.round(s.base); g.shots = []; if (g.lion) { g.dmg += DMG.lion / 2; g.lion = null; } g.over = true; emit('over'); }
  };
  return g;
}
export const beastWord = d => d >= 9000 ? '年獸看到你就繞路' : d >= 6500 ? '這一季最強驅獸人' : d >= 4000 ? '年獸記住你了' : d >= 1800 ? '炸得牠哇哇叫' : '年獸打了個噴嚏';
