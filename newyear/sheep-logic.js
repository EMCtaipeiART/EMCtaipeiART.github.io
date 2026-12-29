// 羊羊疊疊樂的規則與所有數值（不碰畫面，sheep-test.mjs 直接測這份）。x 是世界座標，塔底在 0。
export const HEARTS = 3, PERFECT = 7, GOOD = 15;              // 誤差幾 px 以內算完美／不錯
export const KINDS = {                                         // w 寬、h 疊起來一層的高度、sp 祥雲速度倍率
  white: { w: 96, h: 47, sp: 1 }, lamb: { w: 74, h: 38, sp: 1 }, gold: { w: 98, h: 48, sp: 1.12 },
  sleep: { w: 98, h: 47, sp: .72 }, boss: { w: 112, h: 54, sp: .95 }, tired: { w: 96, h: 47, sp: 1.42 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

export function createSheep({ rng = Math.random } = {}) {
  const g = {
    t: 0, stack: [], hearts: HEARTS, risk: 0, kick: 0, combo: 0, ph: 0, dir: 1, cur: null, fall: null, wait: .5, hold: 0,
    wind: 0, windIn: 5, best: 0, over: false, ev: [], gifts: 0, mark: 0,
    stat: { best: 0, perfect: 0, combo: 0, drops: 0, miss: 0, topple: 0 },
  };
  const emit = (k, o = {}) => g.ev.push({ k, ...o });
  const n = () => g.stack.length, top = () => g.stack[n() - 1] || null;
  g.topX = () => top()?.x || 0;
  // 塔頂現在晃到哪（px）：越高晃越大，疊歪會再加
  g.amp = () => Math.min(34, Math.max(0, n() - 4) * .62) + Math.max(0, n() - 40) * .3 + g.kick;
  g.sway = () => Math.sin(g.t * (1.75 + Math.min(.5, n() * .008))) * g.amp();
  g.swayAt = i => g.sway() * ((i + 1) / Math.max(1, n())) ** 1.7;
  g.reach = () => 122;                                        // 祥雲左右擺多遠
  const level = () => Math.min(1, n() / 46);
  const speed = () => 2.15 + 2.7 * (1 - Math.exp(-n() / 30)) + n() * .016;      // 越高擺越快，沒有上限，所以一定會結束
  g.cloudX = () => g.topX() + Math.sin(g.ph) * g.reach();

  function pick() {
    if (g.stat.drops < 3) return 'white';
    const late = n() >= 7, t = { white: 50, lamb: 13, sleep: 8, gold: 6, boss: late ? 11 : 0, tired: late ? 12 : 0 };
    if (g.cur === 'gold') t.gold = 0;
    let r = rng() * Object.values(t).reduce((a, b) => a + b);
    for (const k in t) if ((r -= t[k]) < 0) return k;
    return 'white';
  }
  function next() { g.cur = pick(); g.hold = 0; emit('next', { sheep: g.cur }); }
  function add(k, x) {
    g.stack.push({ k, x, at: g.t }); g.stat.best = Math.max(g.stat.best, n());
    const m = Math.floor(n() / 10) * 10; if (m > g.mark) { g.mark = m; emit('mark', { m }); }
  }
  function hurt() { g.hearts--; g.combo = 0; if (g.hearts <= 0) { g.over = true; g.cur = null; emit('over'); } }
  function topple() {
    const cut = Math.min(n() - 1, Math.max(3, Math.round(n() * .22))), list = [];
    for (let i = 0; i < cut; i++) { const j = n() - 1; list.push({ ...top(), i: j, x: top().x + g.swayAt(j) }); g.stack.pop(); }
    g.risk = .3; g.kick = 0; g.stat.topple++; emit('topple', { list }); hurt();
  }
  function land(f) {
    const base = top(), sw = g.sway(), tx = (base?.x || 0) + sw, d = f.x - tx, w = KINDS[f.k].w;
    const limit = base ? (KINDS[base.k].w + w) / 2 * lerp(.57, .4, Math.min(1, n() / 80)) : 112;   // 塔底的大鼓很寬
    if (Math.abs(d) > limit) { g.stat.miss++; g.risk = Math.min(.95, g.risk + .08); emit('miss', { sheep: f.k, x: f.x, d }); hurt(); return; }
    const a = Math.abs(d), grade = !base ? 'good' : a <= PERFECT ? 'perfect' : a <= GOOD ? 'good' : 'off';
    add(f.k, !base ? d : base.x + (grade === 'perfect' ? d * .15 : d));
    if (grade === 'perfect') {
      g.combo++; g.stat.perfect++; g.stat.combo = Math.max(g.stat.combo, g.combo); g.risk = Math.max(0, g.risk - .09); g.kick *= .4;
      if (g.combo % 6 === 0 && g.hearts < HEARTS) { g.hearts++; emit('heart'); }
    } else { g.combo = 0; if (grade === 'off') { const q = (a - GOOD) / (limit - GOOD); g.risk += .1 + q * .42; g.kick = Math.min(26, g.kick + 4 + q * 16); } }
    if (f.k === 'boss') { g.risk += .05; g.kick = Math.min(26, g.kick + 5); }
    if (f.k === 'sleep') { g.risk = Math.max(0, g.risk - .45); g.kick = 0; }
    emit('land', { sheep: f.k, grade, d, i: n() - 1, x: top().x });
    if (f.k === 'gold') { g.gifts = 2; g.giftIn = .32; emit('gift'); }
    if (g.risk >= 1 && n() > 4) topple();
  }
  g.drop = () => {
    if (g.over || !g.cur || g.fall || g.gifts) return false;
    g.fall = { k: g.cur, x: g.cloudX(), q: 0, blow: g.wind }; g.cur = null; g.stat.drops++; emit('drop', { sheep: g.fall.k }); return true;
  };
  g.update = dt => {
    if (g.over) return;
    g.t += dt; g.kick *= Math.exp(-.16 * dt);
    const kind = g.cur || g.fall?.k || 'white';
    if (!g.fall && !g.gifts) g.ph += dt * speed() * KINDS[kind].sp;
    if (g.fall) {
      const f = g.fall; f.q += dt / .36; f.x += f.blow * dt; if (f.q >= 1) { g.fall = null; land(f); g.wait = .16; }
    } else if (g.gifts) {
      g.giftIn -= dt; if (g.giftIn <= 0) { add('white', g.topX()); g.gifts--; g.giftIn = .26; emit('land', { sheep: 'white', grade: 'gift', d: 0, i: n() - 1, x: g.topX() }); if (!g.gifts) g.wait = .16; }
    } else if (!g.cur && (g.wait -= dt) <= 0) {
      next();
      if (n() >= 14 && --g.windIn <= 0) { g.wind = g.wind ? 0 : (rng() < .5 ? -1 : 1) * lerp(38, 78, level()); g.windIn = g.wind ? 3 : 4 + Math.floor(rng() * 4); emit('wind', { v: g.wind }); }
    }
    if (g.cur && (g.hold += dt) > 7) g.drop();                 // 拖太久祥雲會自己放
  };
  return g;
}
/** 結算給遊戲幣用的提示（實際數字以伺服器為準） */
export const wordOf = n => n >= 60 ? '羊都疊到月亮上了' : n >= 40 ? '辦公室最高羊塔建築師' : n >= 22 ? '羊群對你很放心' : n >= 10 ? '疊得有模有樣' : '羊羊說再試一次';
