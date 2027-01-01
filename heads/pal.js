// 頭頭是道：寵物夥伴（一次帶一隻，闖關模式）。消頭集「默契條」，集滿點按鈕就跑進盤面幫忙，演出 1.5～2 秒。
// 名單、文字、親密度在 logic.js 的 PALS／BOND；動作圖 fx/pals.webp（tools/pack-pals.py，4 欄：跑A、跑B、出招、開心）。
import { PALS, palNeed, byId } from './logic.js?v=6';
import { breakCast } from './mon.js?v=3';

const W = 400, CW = 264, CH = 196, POSE = { a: 0, b: 1, act: 2, joy: 3 };
const cl = v => Math.max(0, Math.min(1, v)), lerp = (a, b, p) => a + (b - a) * cl(p), out = p => 1 - (1 - cl(p)) ** 3;
let sheet = null, puffs = null;
const img = s => { const i = new Image(); i.src = s; return i; }, ok = i => i?.complete && i.naturalWidth;
export function warmPal() { if (sheet || typeof Image === 'undefined') return; sheet = img('fx/pals.webp?v=1'); puffs = img('ui/pal-cloud.webp?v=1'); }

export class Pal {
  constructor(G, id, lv) {
    Object.assign(this, { G, id, lv, no: PALS[id].no, need: palNeed(lv), g: lv >= 5 ? palNeed(lv) / 2 : 0, run: null, uses: 0, duos: 0, guard: 0, blocks: 0, wait: false });
    this.rate = PALS[id].vs.includes(G.mon.mon) ? 1.25 : 1;   // 剋這隻怪：默契條集得快
    warmPal();
  }
  add(n) { if (!this.run && !this.wait && this.G.phase === 'play') this.g = Math.min(this.need, this.g + n * this.rate); }
  ready() { const G = this.G; return this.g >= this.need && !this.run && !this.wait && G.phase === 'play' && !G.paused && !G.act && G.clock >= G.until.cutin && !G.mon.dead; }
  busy() { return Boolean(this.run || this.G.clock < this.guard); }
  hud() { const r = this.ready(); return { p: this.g / this.need, ready: r, duo: r && this.lv >= 2 && this.G.skillReady(), out: Boolean(this.run) }; }
  /** 護盾擋下一招 */
  block() {
    const G = this.G; if (G.clock >= this.guard || this.blocks <= 0) return false;
    if (--this.blocks <= 0) this.guard = G.clock + .35;
    G.mon.stun = Math.max(G.mon.stun, G.clock + 2.5); G.text(W / 2, G.H * .34, '擋下來了！', 1.5, '#bfeaff'); G.sound?.('puff', 12); G.shake = Math.max(G.shake, 6);
    G.ring(W / 2, G.H * .5, 260, '#ffffff'); G.puffAt(W / 2, G.H * .4, 'snow', 10); return true;
  }
  /** 合體技：先放主角的招，招式結束後寵物接著上，再加上主角技能類型的加成 */
  duo() {
    const G = this.G; this.wait = true; this.duos++; G.useSkill(false, this.id);
    const t0 = G.clock, go = () => {
      if (G.phase !== 'play' || G.mon.dead) { this.wait = false; return; }
      if (G.act || G.clock < t0 + 1.3) { G.later(.15, go); return; }
      this.wait = false; this.go(true);
    };
    G.later(1.3, go);
  }
  go(duo = false) {
    const G = this.G; this.g = 0; this.uses++; G.lastClear += .3;
    const dir = G.mon.x < W / 2 ? 1 : -1;
    this.run = { t: 0, did: new Set(), duo, dir, x: dir > 0 ? -90 : W + 90, y: G.H * .6, pose: 'a', s: 1, sx: 1, sy: 1, a: 1, rot: 0, z: 0, plan: null };
    G.onCard?.(`${PALS[this.id].act}！`, 'mate'); G.sound?.(this.no < 3 ? 'meow' : 'bark');
    this.run.plan = this[['paw', 'stretch', 'rescue', 'cloud'][this.no - 1]](this.run);
    G.until.freeze = Math.max(G.until.freeze, G.clock + .7);   // 跑進來這一下計時器停住，不吃玩家的時間
  }
  cheer() { const r = this.run; if (r) r.leave = true; this.guard = 0; }
  trot(r) { r.pose = Math.floor(this.G.clock * 11) % 2 ? 'a' : 'b'; r.z = Math.abs(Math.sin(this.G.clock * 17)) * 12; }
  /** 支援完的加成（合體技） */
  bonus(x, y) {
    const G = this.G, t = byId[G.main]?.skill.type;
    if (t === '消除') G.clearSet(G.near({ x, y }, 12), '合體！', 1, 'skill', { step: .02 });
    else if (t === '時間') { G.time += 4; G.extraDuo = (G.extraDuo || 0) + 4; G.onCard?.('+4 秒！', 'time'); }
    else if (t === '輔助') { const on = G.clock < G.until.boost; G.boostMult = on ? Math.max(G.boostMult, 1.5) : 1.5; G.until.boost = Math.max(G.until.boost, G.clock + 6); G.text(W / 2, G.H * .3, '威力 ×1.5！', 1.4, '#ffe066'); }
    else if (t === '分數') { G.addFever(60); G.text(W / 2, G.H * .3, 'Fever 大補帖！', 1.4, '#ffe066'); }
    else { G.bonusCoins += 40; G.text(W / 2, G.H * .3, '遊戲幣 +40', 1.4, '#ffe066'); G.sound?.('coin', 3); }
    G.spark(x, y, 380, '#ffd23f', { fps: 32 }); G.lamp(x, y, 320, '#ffd23f', .7); G.streaks(x, y, 14, '#ffd23f', 460);
  }

  // ---------- 四隻的動作：回傳 (t, at) => 還沒演完 ----------
  /** 坂本龍喵：衝到怪物旁邊跳起來一掌，怪物必定被打斷、暈眩 */
  paw(r) {
    const G = this.G, m = G.mon, two = this.lv >= 3, end = two ? 1.25 : .85;
    const slap = k => () => {
      breakCast(G, k ? 3.5 : 3, k ? '再補一掌！' : '啪！'); G.hitstop = .1; G.sound?.('stamp'); G.sound?.('boom');
      G.spark(m.x, m.y, m.r * 5.4, '#ffb3c6', { fps: 30 }); G.lamp(m.x, m.y, 260, '#ffd0dc', .5); m.hitT = G.clock; G.shake = 14;
      m.face = r.dir; G.hurt(k ? 3 : two ? 10 : 15, m.x, m.y, false, { src: 'pal' });
      if (k) G.clearSet(G.near(m, 5), '', .3, 'pal', { step: .02 });
    };
    return (t, at) => {
      const tx = m.x - r.dir * (m.r + 42);
      if (t < .4) { this.trot(r); r.x = lerp(r.dir > 0 ? -90 : W + 90, tx, t / .4); r.y = lerp(G.H * .7, m.y + 40, t / .4); }
      else if (t < end) { const q = (t - .4) % .4 / .4; r.x = tx + r.dir * Math.sin(q * Math.PI) * 34; r.y = m.y + 34; r.z = Math.sin(q * Math.PI) * 54; r.pose = 'act'; r.s = 1.12; r.rot = -.25 + q * .4; }
      at(.58, slap(0)); if (two) at(.98, slap(1));
      return t < end;
    };
  }
  /** 咪咪喵：找頭最多（被動手腳的優先）的一排，橫著伸一個超長懶腰 */
  stretch(r) {
    const G = this.G, rows = [], two = this.lv >= 3; r.dir = 1; r.x = -90;
    const best = () => { let y0 = G.H * .7, v0 = -1; for (let y = G.H * .3; y < G.H - 66; y += 18) { if (rows.some(o => Math.abs(o - y) < 84)) continue; let v = 0; for (const h of G.live()) if (Math.abs(h.y - y) < 40) v += h.kind === 'junk' || h.seal || h.tb || h.cp > G.clock ? 2.2 : h.kind === 'head' ? 1 : 0; if (v > v0) { v0 = v; y0 = y; } } rows.push(y0); return y0; };
    const y1 = best(), y2 = two ? best() : 0, end = two ? 1.5 : .95;
    const wipe = y => () => {
      const list = G.live().filter(h => Math.abs(h.y - y) < 35); for (const h of list) if (h.kind === 'junk') G.kill(h); else { h.seal = 0; h.tb = h.gl = h.cp = 0; }
      list.sort((a, b) => (a.x - b.x) * r.dir); G.clearSet(list, '', .6, 'pal', { step: .03 }); G.shake = Math.max(G.shake, 7); G.sound?.('whoosh');
    };
    return (t, at) => {
      const k = two && t > .98 ? 1 : 0, y = k ? y2 : y1, s = t - k * .55;
      if (t < .32) { this.trot(r); r.x = lerp(-90, 70, t / .32); r.y = y1 + 30; }
      else { r.dir = k ? -1 : 1; const q = out((s - .32) / .34) * (1 - cl((s - .86) / .12) * .5); r.pose = 'act'; r.y = y + 50; r.sx = lerp(.5, 2.75, q); r.sy = lerp(1.05, 1.02, q); r.x = W / 2 + (1 - q) * (k ? 130 : -130); r.z = 0; }
      at(.44, wipe(y1)); if (two) at(1.02, wipe(y2));
      return t < end;
    };
  }
  /** 腸汪：一路跑過被動手腳的頭，逐一咬開；再叼一顆泡泡回來（Lv3 是星星泡泡） */
  rescue(r) {
    const G = this.G, bad = () => G.live().filter(h => h.kind === 'junk' || h.seal || h.tb || h.gl || h.cp > G.clock);
    const list = bad().sort((a, b) => (a.x - b.x) * r.dir).slice(0, 24), x0 = r.x, D = .95; let n = 0;
    const pts = list.length ? list : G.randomHeads(4).sort((a, b) => (a.x - b.x) * r.dir);
    return (t, at) => {
      const p = t / D, i = Math.min(pts.length - 1, Math.floor(p * pts.length)), h = pts[Math.max(0, i)];
      this.trot(r); r.x = lerp(x0, r.dir > 0 ? W - 60 : 60, p); if (h) r.y += (h.y + 36 - r.y) * .09; if (Math.floor(t * 7) % 2) r.pose = 'act';
      for (const o of list) if (!o.bit && !o.die && (r.x - o.x) * r.dir > -30) { o.bit = true; n++; o.seal = 0; o.tb = o.gl = o.cp = 0; o.pop = 1; if (o.kind === 'junk') G.kill(o); G.spark(o.x, o.y, 90, '#ffd9a0', { fps: 60 }); G.sound?.('pick', n); }
      at(.5, () => { G.hz = G.hz.filter(z => z.k !== 'ink'); G.until.dark = Math.min(G.until.dark, G.clock + .3); });
      at(D - .02, () => {
        if (n) { G.text(r.x, r.y - 90, `救出 ${n} 顆！`, 1.4, '#ffe0a8'); G.clearSet(list.filter(o => o.kind === 'head' && !o.die), '', this.lv < 3 ? 1.6 : 1, 'pal', { step: .03 }); }
        if (this.lv < 3) G.hurt(8, r.x, r.y - 60, false, { src: 'pal' }); const b = G.add('', r.x, r.y - 50); G.toBubble(b, this.lv >= 3 ? 'star' : 'big'); b.pop = 1; b.vy = -300; G.sound?.('bubble');
      });
      return t < D;
    };
  }
  /** 北泡泡：衝到中間「蓬」一聲變成大雲，護盾罩住盤面 */
  cloud(r) {
    const G = this.G, x0 = r.x, up = this.lv >= 3; this.guard = G.clock + (up ? 9 : 6); this.blocks = up ? 2 : 1;   // 一按就生效，來得及擋
    G.until.freeze = Math.max(G.until.freeze, G.clock + 3);
    return (t, at) => {
      if (t < .32) { this.trot(r); r.x = lerp(x0, W / 2, t / .32); r.y = G.H * .62; }
      else { const q = (t - .32) / .6; r.x = W / 2; r.y = G.H * .62 + 40 * out(q); r.z = 0; r.pose = 'act'; r.s = 1 + out(q * 2) * 1.1 + Math.sin(q * 9) * .05; r.a = q > .72 ? 1 - (q - .72) / .28 * .9 : 1; }
      at(.34, () => { G.sound?.('puff', 8); G.puffAt(W / 2, G.H * .55, 'snow', 14); G.ring(W / 2, G.H * .55, 280, '#ffffff'); G.lamp(W / 2, G.H * .5, 340, '#dff2ff', .7); for (const h of G.live()) { h.vx += (h.x - W / 2) * 1.6; h.vy -= 180; } });
      return t < .92;
    };
  }

  step(dt) {
    const r = this.run, G = this.G; if (!r) return; r.t += dt;
    const at = (s, f) => { if (r.t >= s && !r.did.has(s)) { r.did.add(s); if (!G.mon.dead && G.phase === 'play') f(); } };
    if (!r.end) {
      r.s = r.sx = r.sy = r.a = 1; r.rot = 0;
      if (r.leave || !r.plan(r.t, at)) { r.end = r.t; r.ex = Math.max(50, Math.min(W - 50, r.x)); r.s = r.sx = r.sy = r.a = 1; r.rot = 0; if (r.duo && !G.mon.dead && G.phase === 'play') this.bonus(r.ex, r.y - 40); }
      return;
    }
    const q = r.t - r.end;   // 開心揮手 → 跑走
    if (q < .5) { r.pose = 'joy'; r.x = r.ex; r.z = Math.abs(Math.sin(q * 12)) * 14; r.s = 1 + Math.sin(cl(q / .2) * Math.PI) * .1; }
    else { if (!r.go) { r.go = r.ex < W / 2 ? -1 : 1; r.dir = r.go; } this.trot(r); r.x = r.ex + r.go * (q - .5) * 620; if (r.x < -110 || r.x > W + 110) this.run = null; }
  }
  draw(g, c) {
    const G = this.G, r = this.run, left = this.guard - c;
    if (left > 0 && ok(puffs)) {   // 護盾：雲朵繞在盤面邊緣輕輕飄，快結束時淡掉
      const a = Math.min(1, left * 2.5) * .94, H = G.H, n = 7;
      g.globalAlpha = a; const im = puffs, k = im.naturalHeight / im.naturalWidth;
      for (let i = 0; i < n; i++) for (const s of [0, 1]) { const y = (i + .5) * H / n, w = 92 + (i * 37 + s * 23) % 30, x = (s ? W + 20 : -20) + Math.sin(c * 1.6 + i * 1.9 + s * 2) * 7; g.drawImage(im, x - w / 2, y - w * k / 2, w, w * k); }
      for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const x = (i + .5) * W / 5, w = 112 + (i * 31 + s * 17) % 26, y = (s ? H + 14 : -8) + Math.sin(c * 1.4 + i * 2.3 + s) * 6; g.drawImage(im, x - w / 2, y - w * k / 2, w, w * k); }
      g.globalAlpha = 1;
    }
    if (!r || !ok(sheet)) return;
    const S = .74 * r.s, w = CW * S, h = CH * S;
    g.save(); g.globalAlpha = r.a; g.translate(r.x, r.y);
    g.fillStyle = 'rgba(10,30,20,.25)'; g.beginPath(); g.ellipse(0, 2, w * .3 * r.sx, 9, 0, 0, 6.29); g.fill();
    g.translate(0, -r.z); g.rotate(r.rot * r.dir); g.scale(r.dir * r.sx, r.sy);
    g.drawImage(sheet, POSE[r.pose] * CW, (this.no - 1) * CH, CW, CH, -w / 2, -h + 4, w, h); g.restore();
  }
}
