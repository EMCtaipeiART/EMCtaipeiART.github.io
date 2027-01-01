// 頭頭是道：24 位角色的專屬招式（2026-12-31 第二版）。每招一個類別，放招期間由它接管手指、時間與舞台畫面。
// 介面：init() 開始、tick(dt) 每步、down/move/up(p) 手指、under(g) 畫在大頭下面、draw(g) 畫在大頭上面、lit(h) 哪些頭要亮著。
// this.auto＝沒有人操作（結算時的最後一招、機器人平衡測試），招式要自己用普通水準玩完。計時與怪物在放招期間都停住。
import { FEVER_NEED } from './logic.js?v=11';

const TAU = Math.PI * 2, W = 400;
const C = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const eOut = t => 1 - (1 - C(t)) ** 3, eIn = t => C(t) ** 3, eBack = t => { t = C(t) - 1; return Math.max(0, 1 + t * t * (2.7 * t + 1.7)); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const FONT = '"Fredoka","Huninn","Noto Sans TC",system-ui,sans-serif';

// ---------- 預先畫好的小圖（每格只貼圖，省電） ----------
const cache = {};
function pic(key, w, h, fn) { if (!cache[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); cache[key] = c; } return cache[key]; }
export const glow = col => pic('g' + col, 64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, col + 'ff'); q.addColorStop(.35, col + '99'); q.addColorStop(1, col + '00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
const light = (g, col, x, y, r, a = 1) => { const p = g.globalAlpha; g.globalAlpha = p * a; g.drawImage(glow(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = p; };
const flame = () => pic('flame', 64, 96, x => { const q = x.createLinearGradient(0, 96, 0, 0); q.addColorStop(0, '#fff3a0'); q.addColorStop(.35, '#ffb020'); q.addColorStop(.7, '#ff5a1f'); q.addColorStop(1, '#e0202000');
  x.fillStyle = q; x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(38, 30, 62, 44, 58, 70); x.bezierCurveTo(54, 94, 10, 94, 6, 70); x.bezierCurveTo(2, 48, 28, 36, 32, 2); x.fill(); });
// 碎片造型：每位角色消除時噴的東西不同
const BITS = {
  ice: x => { x.fillStyle = '#d8f4ff'; x.beginPath(); x.moveTo(16, 1); x.lineTo(26, 14); x.lineTo(17, 31); x.lineTo(7, 17); x.fill(); x.fillStyle = '#7fc8f5'; x.beginPath(); x.moveTo(16, 1); x.lineTo(17, 31); x.lineTo(7, 17); x.fill(); },
  paper: x => { x.rotate(.12); x.fillStyle = '#b9b2dd'; x.fillRect(7, 5, 20, 26); x.fillStyle = '#fff'; x.fillRect(5, 3, 20, 26); x.fillStyle = '#a99be0'; for (let i = 0; i < 4; i++) x.fillRect(8, 8 + i * 5, i % 2 ? 10 : 14, 2); },
  petal: x => { x.fillStyle = '#ffc4dc'; x.beginPath(); x.ellipse(16, 16, 7, 13, .5, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(14, 13, 3, 7, .5, 0, TAU); x.fill(); },
  bubble: x => { x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.fillStyle = '#bfe9ff66'; x.beginPath(); x.arc(16, 16, 12, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(11, 11, 4, 2.4, -.7, 0, TAU); x.fill(); },
  ink: x => { x.fillStyle = '#a35cff'; x.beginPath(); x.arc(16, 17, 9, 0, TAU); x.arc(25, 10, 4, 0, TAU); x.arc(7, 8, 3, 0, TAU); x.fill(); x.fillStyle = '#e0c4ff'; x.beginPath(); x.arc(13, 14, 3, 0, TAU); x.fill(); },
  fire: x => { x.scale(.5, .33); x.drawImage(flame(), 0, 0); },
  note: x => { x.fillStyle = '#ff6fb5'; x.beginPath(); x.ellipse(10, 25, 6, 4.5, -.4, 0, TAU); x.ellipse(24, 21, 6, 4.5, -.4, 0, TAU); x.fill(); x.fillRect(13, 6, 3, 19); x.fillRect(27, 3, 3, 18); x.beginPath(); x.moveTo(13, 6); x.lineTo(30, 2); x.lineTo(30, 8); x.lineTo(13, 12); x.fill(); },
  snow: x => { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(13, 17, 8, 0, TAU); x.arc(21, 15, 7, 0, TAU); x.arc(16, 11, 6, 0, TAU); x.fill(); },
  coin: x => { x.fillStyle = '#b86a00'; x.beginPath(); x.arc(16, 18, 12, 0, TAU); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(16, 15, 12, 0, TAU); x.fill(); x.strokeStyle = '#fff3a0'; x.lineWidth = 2.5; x.beginPath(); x.arc(16, 15, 8, 0, TAU); x.stroke(); },
  beam: x => { x.fillStyle = '#7ff5e6'; x.fillRect(4, 10, 3, 14); x.fillRect(10, 10, 6, 14); x.fillRect(19, 10, 2, 14); x.fillRect(24, 10, 4, 14); },
  pixel: x => { x.fillStyle = '#7dff6a'; x.fillRect(5, 5, 10, 10); x.fillStyle = '#3fa8ff'; x.fillRect(17, 12, 9, 9); x.fillStyle = '#fff'; x.fillRect(9, 20, 6, 6); },
  tea: x => { x.fillStyle = '#c9823f'; x.beginPath(); x.moveTo(16, 3); x.bezierCurveTo(28, 18, 26, 30, 16, 30); x.bezierCurveTo(6, 30, 4, 18, 16, 3); x.fill(); x.fillStyle = '#ffe2b8'; x.beginPath(); x.ellipse(12, 20, 2.5, 5, .3, 0, TAU); x.fill(); },
  bolt: x => { x.fillStyle = '#ffe066'; x.beginPath(); x.moveTo(19, 1); x.lineTo(6, 18); x.lineTo(15, 18); x.lineTo(11, 31); x.lineTo(26, 13); x.lineTo(17, 13); x.fill(); },
  steam: x => { x.fillStyle = '#ffffffcc'; x.beginPath(); x.arc(12, 18, 9, 0, TAU); x.arc(21, 14, 8, 0, TAU); x.fill(); },
  crumb: x => { x.fillStyle = '#f0c27a'; x.beginPath(); x.ellipse(16, 16, 11, 8, .4, 0, TAU); x.fill(); x.fillStyle = '#d98f3a'; x.beginPath(); x.ellipse(14, 19, 7, 3, .4, 0, TAU); x.fill(); },
  bead: x => { ['#ffa8c0', '#a88be0', '#5cc8b0', '#ffd23f'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(9 + (i % 2) * 14, 9 + (i >> 1) * 14, 6, 0, TAU); x.fill(); }); },
  slash: x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(1, 30); x.quadraticCurveTo(14, 12, 31, 2); x.quadraticCurveTo(18, 18, 1, 30); x.fill(); },
  chip: x => { const q = x.createRadialGradient(13, 13, 1, 16, 17, 13); q.addColorStop(0, '#ff7a6a'); q.addColorStop(.35, '#e0203a'); q.addColorStop(1, '#8a0c20'); x.fillStyle = q; x.beginPath(); x.moveTo(16, 1); x.bezierCurveTo(20, 10, 28, 13, 27, 21); x.bezierCurveTo(26, 32, 6, 32, 5, 21); x.bezierCurveTo(4, 13, 12, 10, 16, 1); x.fill(); x.fillStyle = '#ffffffcc'; x.beginPath(); x.ellipse(11, 19, 2, 4.5, .3, 0, TAU); x.fill(); },
};
export const bit = k => BITS[k] ? pic('b' + k, 32, 32, x => BITS[k](x)) : null;

// ---------- 共用畫法 ----------
function hero(g, G, x, y, s, rot = 0, sx = 1, sy = 1) {
  const im = G.heroImg || G.faces[G.main]; if (!im) return;
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = s / Math.max(iw, ih);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.drawImage(im, -iw * k / 2, -ih * k / 2, iw * k, ih * k); g.restore();
}
function word(g, s, x, y, size, fill = '#fff', stroke = '#0d2a1c') {
  g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .26; g.strokeStyle = stroke; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y);
}
/** 發亮的線：外圈寬而淡、裡面白芯 */
function neon(g, pts, col, w) {
  if (pts.length < 2) return; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
  const a = g.globalAlpha; g.strokeStyle = col; g.globalAlpha = a * .25; g.lineWidth = w * 2.6; g.stroke(); g.globalAlpha = a * .6; g.lineWidth = w * 1.5; g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = w * .4; g.stroke();
}
/** 折線上距離起點 d 的位置與方向 */
function along(pts, d) {
  for (let i = 1; i < pts.length; i++) { const l = dist(pts[i - 1], pts[i]); if (d <= l || i === pts.length - 1) { const t = l ? d / l : 0, a = pts[i - 1], b = pts[i]; return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), a: Math.atan2(b.y - a.y, b.x - a.x) }; } d -= l; }
  return { ...pts[0], a: 0 };
}
const lenOf = pts => pts.reduce((s, p, i) => i ? s + dist(pts[i - 1], p) : 0, 0);

class Act {
  constructor(G, v) { this.G = G; this.v = v; this.t = 0; this.ph = 0; this.pt = 0; this.tip = ''; this.dim = .5; this.still = false; this.got = []; this.auto = Boolean(G.bot) || G.phase !== 'play'; this.p = null; this.init(); }
  init() {} tick() {} down() {} move() {} up() {} under() {} draw() {}
  go(ph) { this.ph = ph; this.pt = 0; }
  step(dt) { this.t += dt; this.pt += dt; this.tick(dt); if (this.t > 14) this.done(); }
  /** 放招途中先把碰到的頭收走，最後 cash() 一次算分 */
  eat(list, kind) { const G = this.G; let n = 0; for (const h of list) { if (h.die || h.kind !== 'head') continue; h.bk = kind; G.kill(h); this.got.push(h); n++; } if (n) { G.sound?.('pick', Math.min(13, this.got.length)); G.shake = Math.max(G.shake, 2.5); } return n; }
  cash(label, dmg = 1) { const g = this.got; this.got = []; return this.G.clearSet(g, label, dmg, 'skill', { taken: true }); }
  done() { if (this.over) return; this.over = true; if (this.got.length) this.cash(); this.G.endAct(this); }
}

// ---------- 1 Machi：拍板定案（大頭自己砸下去，印泥甩到同一種頭身上再引爆） ----------
/** 開場那張逐格圖（28 格、320px、一排 6 格）拿來盤面上用；y 是火圈的位置，from～to 只畫哪一段高度 */
function castFrame(g, im, n, x, y, s, from = 0, to = 1) { n = C(n | 0, 0, 27); const S = 320, t = y - s * .8; g.drawImage(im, n % 6 * S, (n / 6 | 0) * S + S * from, S, S * (to - from), x - s / 2, t + s * from, s, s * (to - from)); }
class Stamp extends Act {
  init() { this.tip = '點一種頭，拍板！'; this.type = ''; this.set = []; this.art = this.G.castArt?.() || null; this.lit = h => !this.type || h.t === this.type || this.set.includes(h); }
  choose(t) { this.type = t; this.tip = ''; this.go(1); this.at = { x: W / 2, y: this.G.H * .52 }; this.G.sound?.('whoosh'); }
  down(p) { if (this.ph) return; const h = this.G.liveHeads().filter(h => !h.big).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (h && dist(h, p) < 80) this.choose(h.t); }
  tick() {
    const G = this.G;
    if (this.ph === 0 && ((this.auto && this.pt > .3) || this.pt > 3.5)) { const f = G.counts()[0]; if (!f) return this.done(); this.choose(f[0]); }
    else if (this.ph === 1 && this.pt > .42) {
      const { x, y } = this.at; G.shake = 20; G.flash = .3; G.dusk = 1; G.sound?.('stamp'); navigator.vibrate?.(60); this.go(2);
      G.lamp(x, y + 40, 360, '#ff8a3c', .8);
      this.set = G.liveHeads().filter(h => h.t === this.type && !h.big); G.liveHeads().forEach(h => { h.vy -= 260; h.jig = G.clock; });
      const sec = G.counts().find(c => c[0] !== this.type); if (sec && this.v > 0) this.set.push(...G.liveHeads().filter(h => h.t === sec[0] && !h.big).slice(0, Math.ceil(sec[1] * this.v)));
      this.set.sort((a, b) => dist(a, this.at) - dist(b, this.at)).forEach((h, i) => { h.inkT = .12 + dist(h, this.at) / 1500 + i * .004; });
      if (G.mon) G.mon.stun = Math.max(G.mon.stun, G.clock + 2 + this.v * 4);
    } else if (this.ph === 2) {
      for (const h of this.set) if (h.inkT && !h.inked && this.pt >= h.inkT) { h.inked = true; h.pop = 1; G.lamp(h.x, h.y, h.r * 2, '#ff6a3c', .25); }
      if (this.pt > .85) { G.clearSet(this.set, '拍板！', 1, 'skill', { kind: 'chip', step: .03 }); this.go(3); }
    } else if (this.ph === 3 && this.pt > .5 && (this.pt > 1 || this.set.every(h => h.gone))) this.done();
  }
  draw(g) {
    const G = this.G, bob = Math.sin(this.t * 5);
    if (!this.ph) { light(g, '#ffb03c', W / 2, 78, 120, .8); return hero(g, G, W / 2, 78 + bob * 5, 136, bob * .05, 1 + bob * .02, 1 - bob * .02); }
    const { x, y } = this.at, q = this.ph === 2 ? this.pt : this.ph === 3 ? .85 + this.pt : -1, n = q * 30;
    if (q >= 0) for (const h of [...this.set].sort((a, b) => a.y - b.y)) {   // 印泥甩出去，在每一顆頭背後炸開（臉重畫在上面，不會被蓋住）
      if (h.gone) continue; const p = q / h.inkT;
      if (p < 1) { const pos = k => ({ x: mix(x, h.x, k), y: mix(y + 30, h.y, k) - Math.sin(k * 3.14) * 90 }), im = bit('chip'); for (let i = 2; i >= 0; i--) { const u = p - i * .13; if (u < 0) continue; const a = pos(u), b = pos(u + .03), r = 17 - i * 4; g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x) + 1.57); g.drawImage(im, -r * .8, -r * 1.25, r * 1.6, r * 2.5); g.restore(); } }
      else if (this.art) { const m = (q - h.inkT) * 34, z = 1 + .22 * Math.exp(-(q - h.inkT) * 9); light(g, '#ff4a2c', h.x, h.y, h.r * 1.75, .8); castFrame(g, this.art, m < 11 ? m : 11 + Math.sin(m * .5) * 1.4, h.x, h.y + h.r * .95, h.r * 3); G.drawHead(g, h, h.r * z, h.r * z); }
      else light(g, '#ff3b30', h.x, h.y, h.r * 1.8, 1);
    }
    // 大頭：先往上縮一下，再砸下來壓扁、彈起，最後跳出畫面
    const base = y + 122, size = 224; let hy, sx = 1, sy = 1, k = 1;
    if (this.ph === 1) { const t = this.pt / .42, up = C(t / .4), dn = eIn((t - .4) / .6); hy = mix(78 - eOut(up) * 40, y, dn); k = mix(136 / size, 1, C(t * 1.6)); sx = up < 1 ? 1 + up * .1 : 1 - dn * .14; sy = up < 1 ? 1 - up * .1 : 1 + dn * .18; }
    else { const e = Math.exp(-6.5 * q) * Math.cos(q * 22), out = this.ph === 3 ? eOut(this.pt / .4) : 0; sx = 1 + .34 * e - out * .12; sy = 1 - .34 * e + out * .16; hy = y + size * .34 * e - out * (y + 220); }
    const splash = this.art && q >= 0 && n < 28;
    if (splash) castFrame(g, this.art, n, x, base, 470);
    if (hy > -180) hero(g, G, x, hy, size * k, 0, sx, sy);
    if (splash) castFrame(g, this.art, n, x, base, 470, .785, 1);
  }
}

// ---------- 2 Amber：提案大成功（拉霸） ----------
class Slot extends Act {
  init() { this.tip = '點一下停一格！'; this.r = [0, 1, 2].map(i => ({ p: this.G.rand() * 5, v: 6.2 + i * .9, stop: -1 })); this.n = 0; this.last = 0; this.S = ['coin', 'star', 'coin', 'ok', 'star']; this.dim = .62; }
  down() { if (this.ph || this.t < .25) return; this.hit(); }
  hit() { const r = this.r[this.n]; if (!r) return; r.stop = Math.round(r.p + .12) % 5; r.p = r.stop; r.v = 0; r.b = this.t; this.last = this.t; this.G.sound?.('stop', this.n); this.G.shake = 5; if (++this.n === 3) { this.tip = ''; this.go(1); } }
  tick(dt) {
    for (const r of this.r) r.p = (r.p + r.v * dt) % 5; const G = this.G;
    if (!this.ph && (this.t - this.last > 2.6 || (this.auto && this.t - this.last > .35 && (this.n === 0 || G.rand() < .06 || this.S[Math.round(this.r[this.n].p + .12) % 5] === this.S[this.r[0].stop] && G.rand() < .02)))) this.hit();
    if (this.ph === 1 && this.pt > .35) {
      const s = this.r.map(r => this.S[r.stop]), same = new Set(s).size === 1 ? 3 : new Set(s).size === 2 ? 2 : 1; this.same = same; this.go(2);
      G.until.coin = G.clock + this.v.sec + 1.2; G.coinMult = this.v.mult + (same === 3 ? 2 : same === 2 ? 1 : 0);
      G.clearSet(G.randomHeads(same === 3 ? 22 : same === 2 ? 13 : 7).sort((a, b) => a.y - b.y), same === 3 ? '大獎！' : '', 1, 'skill', { kind: 'coin', step: .03 });
      G.sound?.(same === 3 ? 'fever' : 'magic'); if (same === 3) { G.flash = 1; G.shake = 14; G.onCard?.('提案大成功！', 'max'); }
    }
    if (this.ph === 2 && this.pt > .9) this.done();
  }
  sym(g, k, x, y, s) { if (k === 'ok') hero(g, this.G, x, y, s * 1.15); else if (k === 'coin') g.drawImage(bit('coin'), x - s / 2, y - s / 2, s, s); else { g.save(); g.translate(x, y); this.G.star(g, 0, 0, s * .5, '#ff7a2f'); this.G.star(g, -1, -2, s * .4, '#ffd23f'); g.restore(); } }
  draw(g) {
    const G = this.G, x0 = 42, y0 = G.H * .3, w = 316, h = 176, out = this.ph === 2 ? eIn((this.pt - .5) / .4) : 0, y = y0 - (1 - eBack(this.t / .35)) * 420 - out * 520;
    g.save(); g.translate(0, y - y0); g.fillStyle = '#6b1020'; g.strokeStyle = '#2a0610'; g.lineWidth = 5; g.beginPath(); g.roundRect(x0 - 16, y0 - 22, w + 32, h + 60, 30); g.fill(); g.stroke();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(x0 - 7, y0 - 9, w + 14, h + 18, 20); g.fill();
    for (let i = 0; i < 22; i++) { const a = i / 22, px = a < .5 ? x0 - 11 + a * 2 * (w + 22) : x0 - 11 + (2 - a * 2) * (w + 22), py = a < .5 ? y0 - 15 : y0 + h + 24, on = (i + (this.t * 8 | 0)) % 3 === 0; g.fillStyle = on ? '#fffbe0' : '#ff9a3c'; g.beginPath(); g.arc(px, py, on ? 5.5 : 4, 0, TAU); g.fill(); }
    for (let i = 0; i < 3; i++) { const r = this.r[i], cx = x0 + 54 + i * 104, b = r.b ? Math.exp(-(this.t - r.b) * 9) * Math.sin((this.t - r.b) * 40) * 12 : 0; g.save(); g.beginPath(); g.roundRect(cx - 47, y0, 94, h, 14); g.clip();
      const q = g.createLinearGradient(0, y0, 0, y0 + h); q.addColorStop(0, '#c9b896'); q.addColorStop(.5, '#fffdf4'); q.addColorStop(1, '#c9b896'); g.fillStyle = q; g.fillRect(cx - 47, y0, 94, h);
      const f = r.p - Math.floor(r.p); for (let k = -2; k <= 2; k++) { const id = ((Math.floor(r.p) + k) % 5 + 5) % 5; if (r.v) g.globalAlpha = .75; this.sym(g, this.S[id], cx, y0 + h / 2 + (f - k) * 88 + b, 74); g.globalAlpha = 1; } g.restore(); }
    g.strokeStyle = '#e0303a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 - 4, y0 + h / 2 - 44); g.lineTo(x0 + w + 4, y0 + h / 2 - 44); g.moveTo(x0 - 4, y0 + h / 2 + 44); g.lineTo(x0 + w + 4, y0 + h / 2 + 44); g.stroke();
    if (this.same >= 2 && this.t * 10 % 2 < 1) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect(x0, y0 + h / 2 - 44, w, 88, 10); g.stroke(); }
    hero(g, G, W / 2, y0 - 74, 130, Math.sin(this.t * 6) * .08); g.restore();
    if (this.same === 3) for (let i = 0; i < 14; i++) { const t = this.pt * 1.3 - (i % 5) * .05; if (t < 0) continue; const vx = (i - 6.5) * 34, X = W / 2 + vx * t, Y = y0 + h - 560 * t + 900 * t * t; g.drawImage(bit('coin'), X - 14, Y - 14, 28, 28); }
  }
}

// ---------- 3 Anna：改稿魔法（畫筆） ----------
class Ink extends Act {
  init() { this.tip = '畫一筆，畫到的都變成 Anna'; this.pts = []; this.set = []; this.dim = .35; this.lit = h => h.t === this.G.main || this.set.includes(h) || !this.set.length; }
  add(p) { const G = this.G; this.pts.push({ x: p.x, y: p.y }); if (this.pts.length > 90) this.pts.shift();
    for (const h of G.liveHeads()) if (this.set.length < this.v && h.t !== G.main && !h.big && !this.set.includes(h) && dist(h, p) < h.r * 1.02) { this.set.push(h); h.pop = .8; h.mk = 'ink'; G.sound?.('pick', this.set.length); }
    if (this.set.length >= this.v) this.cast(); }
  down(p) { if (!this.ph) { this.on = true; this.lp = p; this.add(p); } }
  move(p) { if (this.ph || !this.on) return; const n = Math.max(1, Math.ceil(dist(p, this.lp) / 10)), a = this.lp; for (let i = 1; i <= n && !this.ph; i++) this.add({ x: mix(a.x, p.x, i / n), y: mix(a.y, p.y, i / n) }); this.lp = p; }
  up() { if (!this.ph && this.on) { this.on = false; if (this.set.length) this.cast(); } }
  cast() { this.tip = ''; this.go(1); this.i = 0; }
  tick() {
    const G = this.G;
    if (!this.ph && (this.auto || this.t > 5)) { this.path ||= G.near({ x: W / 2, y: G.H * .62 }, this.v, h => h.t !== G.main && !h.big).sort((a, b) => a.x - b.x); const k = Math.min(this.path.length - 1, (this.ap = (this.ap || 0) + .07) | 0), h = this.path[k]; if (!h) return this.done(); if (this.ap % 1 < .08) this.add(h); if (this.ap >= this.path.length) this.cast(); }
    if (this.ph === 1) { while (this.i < this.set.length && this.pt > this.i * .045) { const h = this.set[this.i++]; if (h.die) continue; h.t = G.main; h.mk = ''; h.seal = 0; h.pop = 1; G.puffAt(h.x, h.y, 'ink', 5); if (this.i % 3 === 1) G.sound?.('bubble'); }
      if (this.i >= this.set.length && this.pt > this.set.length * .045 + .35) { G.sound?.('magic'); this.done(); } }
  }
  draw(g) { g.globalAlpha = this.ph ? 1 - C(this.pt * 1.6) : 1; neon(g, this.pts, '#a35cff', 16); g.globalAlpha = 1; const l = this.pts[this.pts.length - 1] || { x: W / 2 + Math.sin(this.t * 3) * 50, y: this.G.H * .4 };
    if (!this.ph) { light(g, '#d9a8ff', l.x, l.y, 46); g.save(); g.translate(l.x, l.y); g.rotate(.55 + Math.sin(this.t * 9) * .08); g.lineWidth = 3; g.strokeStyle = '#2a1608'; g.fillStyle = '#b57bff'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-16, -20, -10, -34); g.lineTo(10, -34); g.quadraticCurveTo(16, -20, 0, 0); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; g.fillRect(-9, -52, 18, 18); g.strokeRect(-9, -52, 18, 18); g.fillStyle = '#7a4218'; g.beginPath(); g.roundRect(-7, -128, 14, 78, 7); g.fill(); g.stroke(); g.restore(); word(g, `${this.v - this.set.length}`, C(l.x + 46, 30, W - 30), Math.max(30, l.y - 26), 26, '#e8d0ff'); }
    hero(g, this.G, 66, 66, 108, Math.sin(this.t * 5) * .08); }
}

// ---------- 4 Leona：清點盤查（掃描線） ----------
class Scan extends Act {
  init() { const v = this.v; this.half = (v >= 3.7 ? 4 : v >= 2.5 ? 3 : v >= 1.6 ? 2 : 1) * 38; this.tip = '看準時機點一下！'; this.y = this.G.H * .5; this.dim = .6; this.n = 0; this.lit = h => Math.abs(h.y - this.y) < this.half; }
  hit() { this.tip = ''; this.go(1); this.G.sound?.('laser'); this.set = this.G.liveHeads().filter(h => Math.abs(h.y - this.y) < this.half); this.set.forEach(h => { h.mk = 'bar'; }); }
  down() { if (!this.ph && this.t > .2) this.hit(); }
  tick() { const G = this.G; if (!this.ph) { this.y = G.H * .56 + Math.sin(this.t * 2.5) * G.H * .38; this.n = G.liveHeads().filter(this.lit).length; this.best = Math.max(this.best || 0, this.n); if (this.t > 6 || (this.auto && this.t > 1.3 && this.n >= this.best - 1)) this.hit(); }
    else if (this.ph === 1 && this.pt > .45) { G.flash = .6; G.shake = 12; G.clearSet(this.set.sort((a, b) => a.x - b.x), '清點！', 2, 'skill', { kind: 'beam', step: .022 }); this.go(2); } else if (this.ph === 2 && this.pt > .55) this.done(); }
  draw(g) { const y = this.y, h = this.half, fire = this.ph === 2 ? 1 - C(this.pt / .5) : this.ph === 1 ? .35 : 0, G = this.G;
    g.save(); const q = g.createLinearGradient(0, y - h, 0, y + h); q.addColorStop(0, '#2ff5e000'); q.addColorStop(.5, `rgba(47,245,224,${.22 + fire * .6})`); q.addColorStop(1, '#2ff5e000'); g.fillStyle = q; g.fillRect(0, y - h, W, h * 2);
    g.strokeStyle = '#7ff5e6'; g.lineWidth = 2; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(0, y - h); g.lineTo(W, y - h); g.moveTo(0, y + h); g.lineTo(W, y + h); g.stroke(); g.setLineDash([]);
    if (this.ph !== 1 || this.t * 24 % 2 < 1) neon(g, [{ x: 0, y }, { x: W, y }], '#1fd8c4', 5 + fire * 44); if (this.ph === 1) { const X = W * C(this.pt / .4); light(g, '#a8fff2', X, y, 90); }
    if (!this.ph) word(g, `${this.n} 顆`, W - 52, y - h - 18 < 20 ? y + h + 20 : y - h - 18, 26, '#7ff5e6'); g.restore(); hero(g, G, 62, C(y, 70, G.H - 70), 112, 0); }
}

// ---------- 5 Noise：系統備援（倒帶重開機） ----------
class Rewind extends Act {
  init() { this.still = true; this.h = this.G.hist.slice(); this.dim = .3; this.G.sound?.('rewind'); }
  tick() { const G = this.G;
    if (!this.ph) { const n = this.h.length; if (n > 1) { const f = (1 - eOut(this.pt / 1)) * (n - 1), i = Math.floor(f), A = this.h[i], B = this.h[Math.min(n - 1, i + 1)], k = f - i; for (const h of G.heads) { const a = A.get(h.id), b = B.get(h.id) || a; if (a) { h.x = mix(a[0], b[0], k); h.y = mix(a[1], b[1], k); h.vx = h.vy = 0; } } } if (this.pt > 1) { this.go(1); G.sound?.('off'); } }
    else if (this.ph === 1 && this.pt > .55) { const at = G.focus(), v = this.v; this.at = at; G.cleanseAll(); const add = Math.min(v.sec, 18 - (G.rewound || 0)); if (add > 0) { G.rewound = (G.rewound || 0) + add; G.time += add; G.text(W / 2, G.H * .28, `+${add} 秒`, 1.8, '#7dff6a'); } G.flash = .8; G.shake = 10; this.still = false; G.clearSet(G.circle(at, v.r + 34).sort((a, b) => dist(a, at) - dist(b, at)), '重開機！', 1, 'skill', { kind: 'pixel', step: .02 }); this.go(2); }
    else if (this.ph === 2 && this.pt > .6) this.done(); }
  draw(g) { const G = this.G, H = G.H, cv = G.canvas, k = G.k;
    if (!this.ph) { for (let i = 0; i < 6; i++) { const y = (i * 137 + (this.t * 14 | 0) * 71) % H, h = 8 + (i * 29) % 26, dx = ((i * 53 + (this.t * 14 | 0) * 37) % 40) - 20; g.drawImage(cv, 0, y * k, cv.width, h * k, dx, y, W, h); }
      g.fillStyle = 'rgba(60,255,120,.07)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
      const b = this.t * 420 % (H + 90) - 90; g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, H - b, W, 60); word(g, '◀◀', W / 2 - 74, H * .3, 40, '#7dff6a', '#06200c'); word(g, `-${(this.pt * 3).toFixed(1)}s`, W / 2 + 34, H * .3, 40, '#7dff6a', '#06200c'); hero(g, G, W / 2, H * .3 - 96, 130); }
    else if (this.ph === 1) { const p = this.pt / .55, o = p < .35 ? 1 - p / .35 : p < .65 ? 0 : eOut((p - .65) / .35), hh = Math.max(3, H * o) / 2; g.fillStyle = '#020806'; g.fillRect(-20, -20, W + 40, H / 2 - hh + 20); g.fillRect(-20, H / 2 + hh, W + 40, H / 2 + 20); g.fillStyle = '#eaffea'; if (o < .1) { light(g, '#7dff6a', W / 2, H / 2, 180, .8); g.fillRect(W * p * .3, H / 2 - 2, W - W * p * .6, 4); } hero(g, G, W / 2, H / 2, 150 * C((p - .3) * 3)); }
    else { const p = C(this.pt / .5); g.globalAlpha = 1 - p; g.strokeStyle = '#7dff6a'; g.lineWidth = 8; for (let i = 0; i < 3; i++) { const s = (60 + i * 44) * (1 + p * 1.6); g.strokeRect(this.at.x - s, this.at.y - s, s * 2, s * 2); } g.globalAlpha = 1; } }
}

// ---------- 7 李明庭：需求一次到位（吹泡泡） ----------
class Blow extends Act {
  init() { this.tip = '按住吹泡泡，變綠就放開！'; this.s = 0; this.dim = .45; }
  down() { if (!this.ph) this.hold = true; } up() { if (!this.ph && this.hold) this.rel(); }
  rel() { this.hold = false; this.tip = ''; this.k = this.s > 1.12 ? 0 : Math.max(2, Math.round(this.v * (.42 + .6 * this.s))); this.go(1); this.G.sound?.('bubble'); }
  tick(dt) { const G = this.G; if (!this.ph) { if (this.auto || (this.t > 3 && !this.hold && !this.s)) this.hold = this.ap = true; if (this.hold) { this.s += dt / 1.5; if ((this.s * 12 | 0) !== this.lt) { this.lt = this.s * 12 | 0; G.sound?.('puff', this.lt); } } if (this.ap && this.s > .84) this.rel(); if (this.s > 1.14) { this.k = Math.max(2, Math.round(this.v * .4)); this.tip = ''; G.shake = 10; G.sound?.('pop'); G.text(W / 2, G.H * .4, '吹破了！', 1.6, '#ff9fb8'); this.burst = true; this.make(); } }
    else if (this.ph === 1 && this.pt > .5) { G.sound?.('pop'); G.shake = 8; this.make(); } else if (this.ph === 2 && this.pt > .55) { this.set.forEach((h, i) => { if (h.die) return; G.toBubble(h, this.k >= 7 && !i ? 'star' : 'big'); h.pop = 1; }); G.sound?.('bubble'); this.done(); } }
  make() { const G = this.G; this.from = this.pos(); G.clearSet(G.circle(this.from, this.from.r * .75), '啵！', 1, 'skill', { kind: 'bubble', step: .02 }); this.set = this.G.randomHeads(this.k, h => !h.big); this.go(2); }
  pos() { const H = this.G.H, r = 24 + this.s * 104; return { x: W / 2 + Math.sin(this.t * 5) * 4, y: H * .74 - 58 - r - (this.ph === 1 ? eOut(this.pt / .5) * 70 : 0), r }; }
  draw(g) { const G = this.G, b = this.pos(), ok = this.s > .78 && this.s < 1.08; if (this.ph < 2) { G.drawBubble(g, { x: b.x, y: b.y, id: 1, size: ok ? 'time2' : this.s >= 1.08 ? 'hot' : 'plain' }, b.r * (1 + Math.sin(this.t * 22) * (this.s > 1.05 ? .03 : .008)), G.clock); if (!this.ph) { g.strokeStyle = '#8ff0b0'; g.lineWidth = 5; g.setLineDash([10, 9]); g.beginPath(); g.arc(W / 2, G.H * .74 - 58 - (24 + .8 * 104), 24 + .8 * 104 + 6, 0, TAU); g.stroke(); g.setLineDash([]); } }
    else for (const h of this.set) { const p = eOut(this.pt / .5), x = mix(this.from.x, h.x, p), y = mix(this.from.y, h.y, p) - Math.sin(p * 3.14) * 60; G.drawBubble(g, { x, y, id: h.id, size: 'big' }, 16 + p * 20, G.clock); }
    hero(g, G, W / 2, G.H * .74, 150, 0, 1 + (this.hold ? .05 : 0), 1 - (this.hold ? .05 : 0)); }
}

// ---------- 8 鄭筱舢：會議召集（聚集漩渦） ----------
class Gather extends Act {
  init() { this.tip = '按住一種頭，喊牠們過來集合'; this.dim = .4; this.lit = h => !this.type || h.t === this.type; }
  pick(p, t) { const G = this.G; this.at = { ...p }; this.type = t || G.liveHeads().filter(h => !h.big).sort((a, b) => dist(a, p) - dist(b, p))[0]?.t; if (!this.type) return; G.pullSet = new Set(G.near(p, this.v, h => h.t === this.type).map(h => h.id)); G.pullAt = this.at; G.until.pull = G.clock + 1.6; this.tip = ''; this.go(1); G.sound?.('horn'); }
  down(p) { if (!this.ph) this.pick(p); } move(p) { if (this.ph === 1) { this.at.x = C(p.x, 60, W - 60); this.at.y = C(p.y, 90, this.G.H - 70); } }
  tick() { const G = this.G; if (!this.ph && (this.auto || this.t > 4)) { const f = G.counts()[0]; if (!f) return this.done(); this.pick({ x: W / 2, y: G.H * .62 }, f[0]); } if (this.ph === 1) { if ((this.pt * 5 | 0) !== this.lk) { this.lk = this.pt * 5 | 0; G.shake = Math.max(G.shake, 3); } if (this.pt > 1.6) { G.near(this.at, this.v >= 22 ? 2 : 1, h => h.t === this.type && !h.big).forEach(h => { h.big = true; h.r = 54; h.pop = 1; }); G.sound?.('magic'); this.done(); } } }
  draw(g) { const G = this.G, a = this.at; if (a) { for (let i = 0; i < 5; i++) { const p = 1 - (this.pt * 1.4 + i / 5) % 1, r = 24 + p * 210; g.globalAlpha = (1 - p) * .85; g.strokeStyle = i % 2 ? '#fff' : '#ffb020'; g.lineWidth = 3 + (1 - p) * 9; g.beginPath(); g.arc(a.x, a.y, r, this.t * 3 + i, this.t * 3 + i + 4.6); g.stroke(); } g.globalAlpha = 1; }
    const s = this.ph ? 1 + Math.sin(this.t * 40) * .035 : 1; hero(g, G, W / 2, 84, 150, 0, s, s); if (this.ph) word(g, '集合！', W / 2, 178, 40, '#ffd23f', '#6b3f00'); }
}

// ---------- 10 余采馨：連環催稿（節奏遊戲） ----------
class Rhythm extends Act {
  init() { const n = 7 + Math.round(C(this.v.sec - 10, 0, 7) * .6), r = this.G.rand; this.N = Array.from({ length: n }, (_, i) => ({ t: 1 + i * .32, l: i % 4 === 3 ? (r() < .5 ? 0 : 1) : i % 2, s: 0 })); this.tip = '跟著拍子點左邊、右邊'; this.dim = .74; this.ok = 0; this.hitT = [-9, -9]; this.yy = this.G.H * .78; this.lx = [W * .27, W * .73]; }
  down(p) { const l = p.x < W / 2 ? 0 : 1, n = this.N.find(n => !n.s && n.l === l && Math.abs(n.t - this.t) < .24); this.hitT[l] = this.t; if (!n) { this.G.sound?.('tap'); return; } this.score(n, Math.abs(n.t - this.t) < .1); }
  score(n, perfect) { const G = this.G; n.s = 1; this.ok++; this.hitT[n.l] = this.t; this.tip = ''; G.bumpCombo(); G.sound?.('pick', this.ok); G.text(this.lx[n.l], this.yy - 56, perfect ? '完美！' : '不錯', perfect ? 1.2 : .95, perfect ? '#ffd23f' : '#fff'); G.puffAt(this.lx[n.l], this.yy, 'note', 5); const l = G.randomHeads(perfect ? 2 : 1, h => (h.x < W / 2 ? 0 : 1) === n.l); this.eat(l.length ? l : G.randomHeads(1), 'note'); }
  tick() { const G = this.G; for (const n of this.N) { if (n.s) continue; if (this.auto && this.t > n.t && (n.a ??= G.rand() < .8)) this.score(n, G.rand() < .5); else if (this.t > n.t + .24) { n.s = -1; G.text(this.lx[n.l], this.yy - 56, '漏掉', .9, '#9aa8b0'); } }
    if (!this.ph && this.N.every(n => n.s)) { if (this.ok === this.N.length) { G.onCard?.('FULL COMBO!', 'max'); G.sound?.('fever'); G.flash = 1; G.shake = 12; this.eat(G.randomHeads(5), 'note'); } this.cash(`${this.ok}/${this.N.length}`); G.until.combo = G.clock + this.v.sec; G.comboPer = this.v.add; this.go(1); } if (this.ph && this.pt > .7) this.done(); }
  under(g) { const H = this.G.H; for (let i = 0; i < 4; i++) { const a = Math.sin(this.t * 1.7 + i * 1.6) * .5, x = 50 + i * 100, c = ['#ff4fa8', '#6fd3ff', '#ffd23f', '#a35cff'][i]; g.save(); g.translate(x, -20); g.rotate(a * .6); const q = g.createLinearGradient(0, 0, 0, H * .9); q.addColorStop(0, c + 'aa'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(78, H); g.lineTo(-78, H); g.fill(); g.restore(); } }
  draw(g) { const G = this.G, y = this.yy, beat = 1 - (this.t / .32 % 1); hero(g, G, W / 2, G.H * .3, 210 + beat * 14, Math.sin(this.t * 8.7) * .07);
    g.fillStyle = 'rgba(10,4,24,.55)'; g.fillRect(0, y - 52, W, 104); g.fillStyle = '#ff4fa8'; g.fillRect(0, y - 54, W, 3); g.fillRect(0, y + 51, W, 3);
    for (const l of [0, 1]) { const k = Math.exp(-(this.t - this.hitT[l]) * 9), x = this.lx[l], c = l ? '#6fd3ff' : '#ff7ac0'; light(g, c, x, y, 70, .5 + k * .5); g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, 38 + k * 10, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = c; g.stroke(); }
    for (const n of this.N) { const d = n.t - this.t; if (n.s || d > .95 || d < -.24) continue; const p = 1 - d / .95, x = mix(W / 2, this.lx[n.l], C(p)), yy = mix(G.H * .34, y, p), r = 12 + p * 22; g.globalAlpha = C(p * 3); g.fillStyle = n.l ? '#2f9bff' : '#ff4f8b'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, yy, r, 0, TAU); g.fill(); g.stroke(); g.drawImage(bit('note'), x - r * .6, yy - r * .6, r * 1.2, r * 1.2); g.globalAlpha = 1; } }
}

// ---------- 11 黎子瑄：大筆預算（狂點吹大） ----------
class Pump extends Act {
  init() { this.tip = '狂點！把自己吹大'; this.n = 0; this.dim = .4; this.G.blob = { x: W / 2, y: this.G.H * .6, r: 30 }; this.r = 30; this.k = 0; }
  down() { if (!this.ph) { this.n++; this.k = 1; this.G.sound?.('puff', this.n); this.G.puffAt(W / 2 + (this.G.rand() - .5) * 120, this.G.H * .6, 'coin', 2); } }
  tick(dt) { const G = this.G; this.k = Math.max(0, this.k - dt * 7); if (!this.ph) { if (this.auto && this.t > (this.n + 1) * .16) this.down(); this.r = mix(this.r, 50 + Math.min(16, this.n) * 7, .06); G.blob.r = this.r; if (this.t > 2.6) { this.tip = ''; this.go(1); } }
    else if (this.ph === 1) { G.blob.r = this.r * (1 - eIn(this.pt / .3) * .3); if (this.pt > .3) { const b = G.blob, q = C(this.n / 15); G.blob = null; G.flash = .8; G.shake = 16; G.sound?.('boom'); G.clearSet(G.circle(b, this.r + 18).sort((a, c) => dist(a, b) - dist(c, b)), q >= 1 ? '預算爆表！' : '', 1, 'skill', { kind: 'coin', step: .02 }); G.near(b, this.v, h => !h.big).forEach(h => { h.t = G.main; h.big = true; h.r = 54; h.pop = 1; h.seal = 0; }); G.sound?.('magic'); this.go(2); } }
    else if (this.pt > .5) this.done(); }
  draw(g) { const b = this.G.blob; if (!b) { const p = C(this.pt / .4); g.globalAlpha = 1 - p; g.strokeStyle = '#ffd23f'; g.lineWidth = 26 * (1 - p); g.beginPath(); g.arc(W / 2, this.G.H * .6, this.r + p * 170, 0, TAU); g.stroke(); g.globalAlpha = 1; return; } const r = b.r, k = this.k * .1, tr = this.r > 120 ? Math.sin(this.t * 60) * 2 : 0; light(g, '#ffe28a', b.x, b.y, r * 1.6, .8); hero(g, this.G, b.x + tr, b.y, r * 2.25, 0, 1 + k, 1 - k); if (!this.ph) word(g, `×${this.n}`, b.x, b.y - r - 26, 34 + this.k * 12, '#ffd23f', '#6b3f00'); }
}

// ---------- 12 王藍庭：進度追蹤（畫軌道開火車） ----------
class Train extends Act {
  init() { this.tip = '畫一條軌道，火車開過去'; this.pts = []; this.max = 430 + this.v * 3; this.dim = .45; this.w = this.v * .47 + 12; }
  down(p) { if (!this.ph) { this.on = true; this.pts = [p]; } }
  move(p) { if (this.ph || !this.on) return; const l = this.pts[this.pts.length - 1]; if (dist(l, p) < 12) return; this.pts.push(p); if (lenOf(this.pts) > this.max) this.run(); }
  up() { if (!this.ph && this.on) { this.on = false; if (lenOf(this.pts) > 90) this.run(); else this.pts = []; } }
  run() { let P = this.pts; const a = P[0], b = P[Math.min(P.length - 1, 3)], y = P[P.length - 1], z = P[Math.max(0, P.length - 4)], ext = (p, q, d) => { const l = dist(p, q) || 1; return { x: p.x + (p.x - q.x) / l * d, y: p.y + (p.y - q.y) / l * d }; }; this.pts = [ext(a, b, 180), ...P, ext(y, z, 420)]; this.len = lenOf(this.pts); this.d = 0; this.tip = ''; this.go(1); this.G.sound?.('whistle'); }
  tick(dt) { const G = this.G, H = G.H; if (!this.ph && (this.auto || this.t > 5)) { const s = G.rand() < .5; this.pts = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return { x: s ? 30 + t * 340 : 370 - t * 340, y: H * .45 + t * H * .42 + Math.sin(t * 6.3) * 60 }; }); this.run(); }
    if (this.ph === 1 && this.pt > .3) { this.d += dt * 760; const p = this.pos = along(this.pts, this.d); this.eat(G.liveHeads().filter(h => dist(h, p) < this.w + h.r * .45), 'steam'); if (this.t * 20 % 2 < .2) G.puffAt(p.x, p.y - 40, 'steam', 1); if (this.d > this.len) { this.cash('全線通車！'); this.go(2); } } if (this.ph === 2 && this.pt > .35) this.done(); }
  under(g) { const P = this.pts; if (P.length < 2) return; g.globalAlpha = this.ph === 2 ? 1 - this.pt / .35 : 1; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.setLineDash([8, 14]); g.strokeStyle = '#7a4a26'; g.lineWidth = 50; g.stroke(); g.setLineDash([]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  draw(g) { const P = this.pts, G = this.G; if (P.length > 1 && this.ph < 2) for (const o of [-15, 15]) { g.beginPath(); P.forEach((p, i) => { const q = P[i + 1] || p, r = P[i + 1] ? p : P[i - 1], a = Math.atan2(q.y - r.y, q.x - r.x) + Math.PI / 2, x = p.x + Math.cos(a) * o, y = p.y + Math.sin(a) * o; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineJoin = 'round'; g.strokeStyle = '#1c2a4a'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#cfe0ff'; g.lineWidth = 4; g.stroke(); }
    if (this.ph !== 1) { if (!this.ph) hero(g, G, W / 2, 76, 130, Math.sin(this.t * 5) * .05); return; }
    const n = Math.min(7, this.got.length); for (let i = n; i >= 0; i--) { const d = (this.d || 0) - i * 58; if (d < 0) continue; const p = along(this.pts, d); g.save(); g.translate(p.x, p.y + Math.sin(this.t * 30 + i) * 1.5); g.save(); g.rotate(p.a); g.fillStyle = i ? ['#e0303a', '#ffb020', '#2fbf68', '#2f7bff'][i % 4] : '#1f4fd0'; g.strokeStyle = '#0d1a3a'; g.lineWidth = 4; g.beginPath(); g.roundRect(-29, -28, 58, 56, 14); g.fill(); g.stroke(); if (!i) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(28, -24); g.lineTo(46, 0); g.lineTo(28, 24); g.fill(); g.stroke(); } g.restore(); if (i) { const f = G.faces[this.got[i - 1].t]; if (f) g.drawImage(f, -25, -34, 50, 50); } else hero(g, G, 0, -14, 88); g.restore(); } }
}

// ---------- 13 陳雅筠：點名時間（單車衝刺） ----------
class Bike extends Act {
  init() { this.tip = '左右滑動騎車，閃開三角錐'; this.x = W / 2; this.tx = W / 2; this.pass = 0; this.N = this.v >= 4 ? 3 : 2; this.R = 17 + this.v * 2; this.max = 13 + this.v * 4; this.y = this.G.H + 50; this.tr = []; this.dim = .45; this.spin = 0; this.cones(); }
  cones() { const H = this.G.H, r = this.G.rand; this.cs = [0, 1].map(i => ({ x: 50 + r() * 300, y: H * (.36 + i * .3), k: 0 })); }
  down(p) { this.tx = p.x; } move(p) { this.tx = p.x; }
  tick(dt) { const G = this.G, H = G.H, up = this.pass % 2 === 0; if (this.t < .3) return; if (this.t > 1.2) this.tip = '';
    if (this.auto) this.tx = this.goal ??= G.near({ x: 40 + G.rand() * 320, y: H * .6 }, 1)[0]?.x ?? 200;
    this.spin = Math.max(0, this.spin - dt * 2.4); this.x += (C(this.tx, 30, W - 30) - this.x) * Math.min(1, dt * 11); this.y += (up ? -1 : 1) * dt * (this.spin ? 220 : 620);
    this.tr.push({ x: this.x, y: this.y }); if (this.tr.length > 26) this.tr.shift(); if (!this.spin && this.got.length < this.max) this.eat(G.liveHeads().filter(h => dist(h, this) < this.R + h.r * .5), 'slash');
    for (const c of this.cs) if (!c.k && dist(c, this) < 38) { c.k = this.t; this.spin = 1; G.shake = 8; G.sound?.('pop'); }
    if (up ? this.y < -60 : this.y > H + 60) { if (++this.pass >= this.N) { this.cash('全勤！'); this.done(); } else { this.cones(); this.tr = []; this.goal = undefined; this.x = C(this.tx, 40, W - 40); } } }
  draw(g) { const G = this.G; neon(g, this.tr, '#a35cff', 15); for (const c of this.cs) { const p = c.k ? C((this.t - c.k) / .5) : 0; g.save(); g.globalAlpha = 1 - p; g.translate(c.x + p * 90, c.y - p * 120); g.rotate(p * 6); g.fillStyle = '#ff6a1f'; g.strokeStyle = '#4a1a00'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -30); g.lineTo(20, 20); g.lineTo(-20, 20); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(-11, -4, 22, 8); g.fillStyle = '#ff6a1f'; g.fillRect(-26, 18, 52, 8); g.restore(); }
    g.save(); g.translate(this.x, this.y); g.rotate(C((this.tx - this.x) / 160, -.4, .4) + this.spin * 12); light(g, '#d9b8ff', 0, 10, this.R * 1.7, .8); g.strokeStyle = '#1c1030'; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 25, 44, 17, 17, 0, 0, TAU); g.stroke(); g.lineWidth = 2; const a = this.t * 22; g.beginPath(); g.moveTo(s * 25 - Math.cos(a) * 14, 44 - Math.sin(a) * 14); g.lineTo(s * 25 + Math.cos(a) * 14, 44 + Math.sin(a) * 14); g.stroke(); g.lineWidth = 7; } g.strokeStyle = '#8a3cff'; g.beginPath(); g.moveTo(-25, 44); g.lineTo(-6, 22); g.lineTo(25, 44); g.moveTo(-6, 22); g.lineTo(20, 20); g.stroke(); hero(g, G, 0, -12, 92); g.restore(); }
}

// ---------- 14 謝榕：午茶時間（倒茶） ----------
class Tea extends Act {
  init() { this.tip = '按住倒茶，倒到金線就放開'; this.L = 0; this.line = .62 + this.G.rand() * .26; this.dim = .35; this.px = W / 2; }
  top(l = this.L) { return this.G.H - l * this.G.H * .74; }
  down(p) { if (!this.ph) { this.hold = true; this.px = p.x; } } move(p) { this.px = p.x; } up() { if (!this.ph && this.hold) this.end(); }
  end() { this.hold = false; this.tip = ''; const d = Math.abs(this.L - this.line); this.q = this.L > 1 ? .15 : C(1 - d / .4, .15); this.go(1); this.G.text(W / 2, this.top() - 34, this.L > 1 ? '溢出來了！' : d < .05 ? '一滴不差！' : d < .14 ? '好喝！' : '還可以', 1.5, d < .14 ? '#ffd23f' : '#fff'); this.G.sound?.(d < .14 ? 'magic' : 'bubble'); }
  tick(dt) { const G = this.G; if (!this.ph) { if (this.auto || (this.t > 3.5 && !this.L)) { this.hold = this.ap = true; this.err ??= (G.rand() - .5) * .22; } if (this.hold) { this.L += dt * .52; if ((this.L * 14 | 0) !== this.lk) { this.lk = this.L * 14 | 0; G.sound?.('pour'); } } if (this.L > 1.05 || (this.ap && this.L > this.line + this.err)) this.end(); }
    const y = this.top(); if (this.L) for (const h of G.liveHeads()) if (h.y > y) { h.vy -= dt * 2300 * C((h.y - y) / 60); h.vx += Math.sin(this.t * 4 + h.wob) * 9; h.vy *= .985; }
    if (this.ph === 1 && this.pt > .5) { const v = this.v, n = Math.round((5 + 7 * v) * (.45 + .65 * this.q)), l = G.liveHeads().filter(h => h.y > y - 10).sort((a, b) => a.y - b.y).slice(0, n), f = v * (.42 + .4 * this.q); G.clearSet(l, '午茶！', 1, 'skill', { kind: 'tea', step: .025 }); if (G.fever > 0) G.fever += 1 + f * 3; else if (f >= .95) G.startFever(Math.max(0, v - .8) * 4); else { G.feverGauge += f * FEVER_NEED; if (G.feverGauge >= FEVER_NEED) G.startFever(0); } this.go(2); }
    if (this.ph === 2) { this.L = Math.max(0, this.L - dt * 1.7); if (this.pt > .7) this.done(); } }
  draw(g) { const G = this.G, H = G.H, y = this.top(), wv = x => y + Math.sin(x * .035 + this.t * 5) * 5 + Math.sin(x * .08 - this.t * 7) * 2; if (this.L > .01) { const q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, 'rgba(255,196,110,.62)'); q.addColorStop(1, 'rgba(150,76,20,.72)'); g.fillStyle = q; g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 14) g.lineTo(x, wv(x)); g.lineTo(W + 10, H + 10); g.fill(); g.strokeStyle = '#fff1d0'; g.lineWidth = 5; g.beginPath(); for (let x = -10; x <= W + 10; x += 14) x < 0 ? g.moveTo(x, wv(x)) : g.lineTo(x, wv(x)); g.stroke(); }
    if (!this.ph) { const l = this.top(this.line); g.strokeStyle = '#6b3f00'; g.lineWidth = 9; g.setLineDash([18, 10]); g.beginPath(); g.moveTo(0, l); g.lineTo(W, l); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke(); g.setLineDash([]); }
    const cx = C(this.px, 90, W - 90); if (this.hold) { g.fillStyle = 'rgba(214,138,62,.92)'; const yy = Math.min(H, y + 10); g.beginPath(); g.moveTo(cx - 58, 92); g.quadraticCurveTo(cx - 70, 130, cx - 66 + Math.sin(this.t * 20) * 3, yy); g.lineTo(cx - 48 + Math.sin(this.t * 17) * 3, yy); g.quadraticCurveTo(cx - 50, 130, cx - 42, 96); g.fill(); light(g, '#ffe2b8', cx - 57, yy, 40); } if (this.ph < 2) hero(g, G, cx + 14, 74, 150, this.hold ? -.5 : Math.sin(this.t * 4) * .05); }
}

// ---------- 15 傅思凱：加班衝刺（左右連打＋火球衝撞） ----------
class Rage extends Act {
  init() { this.tip = '左、右、左、右輪流狂點！'; this.n = 0; this.side = -1; this.dim = .5; this.k = 0; this.tr = []; }
  down(p) { if (this.ph) return; const s = p.x < W / 2 ? 0 : 1; if (s === this.side) return; this.side = s; this.n++; this.k = 1; this.G.sound?.('step', this.n); this.G.shake = Math.min(9, 2 + this.n * .4); }
  tick(dt) { const G = this.G, H = G.H; this.k = Math.max(0, this.k - dt * 7);
    if (!this.ph) { if (this.auto && this.t > (this.n + 1) * .17) this.down({ x: this.side === 0 ? 300 : 100 }); if (this.t > 2.5) { this.q = C(this.n / 16, .15); this.tip = ''; const a = -1 + G.rand() * .5; this.x = W / 2; this.y = H * .5; this.vx = Math.cos(a) * 860 * (G.rand() < .5 ? -1 : 1); this.vy = -Math.sin(a) * 860; this.go(1); G.sound?.('boom'); G.flash = .6; } }
    else if (this.ph === 1) { this.x += this.vx * dt; this.y += this.vy * dt; if (this.x < 40 || this.x > W - 40) { this.vx = Math.abs(this.vx) * (this.x < 40 ? 1 : -1); G.shake = 10; } if (this.y < H * .25 || this.y > H - 40) { this.vy = Math.abs(this.vy) * (this.y < H * .25 ? 1 : -1); G.shake = 10; } this.tr.push({ x: this.x, y: this.y }); if (this.tr.length > 16) this.tr.shift();
      if (this.got.length < 4 + 7 * this.q) this.eat(G.liveHeads().filter(h => dist(h, this) < 34 + h.r * .5), 'fire'); if (this.pt > 1 + this.q * .7) { const m = 1 + (this.v.mult - 1) * (.45 + .4 * this.q); G.until.boost = G.clock + this.v.sec; G.boostMult = m; this.cash(); G.text(W / 2, H * .3, `分數 ×${m.toFixed(1)}`, 1.6, '#ffb020'); G.sound?.('magic'); this.go(2); } } else if (this.pt > .3) this.done(); }
  draw(g) { const G = this.G, H = G.H, q = C(this.n / 16); if (!this.ph) { const x = W / 2, y = H * .5, s = 150 + q * 60; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, f = (this.t * 2.2 + i * .37) % 1, r = s * .42, h = (50 + q * 110) * (1 - f * .4); g.globalAlpha = (1 - f) * (.35 + q * .65); g.drawImage(flame(), x + Math.cos(a) * r - 26, y + Math.sin(a) * r * .7 - h * .7 - f * 70, 52, h); } g.restore(); hero(g, G, x + Math.sin(this.t * 50) * q * 5, y, s, 0, 1 + this.k * .06, 1 - this.k * .05);
      for (const d of [0, 1]) { const on = this.side !== d, X = d ? W - 50 : 50; g.globalAlpha = on ? 1 : .35; g.fillStyle = on ? '#ff6a1f' : '#555'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(X, H * .74, 36 + (on ? Math.sin(this.t * 14) * 4 : 0), 0, TAU); g.fill(); g.stroke(); word(g, d ? '右' : '左', X, H * .74 + 1, 34); g.globalAlpha = 1; }
      g.fillStyle = '#2a0a00cc'; g.beginPath(); g.roundRect(60, H * .24, 280, 24, 12); g.fill(); g.fillStyle = q >= 1 ? '#fff3a0' : '#ff6a1f'; g.beginPath(); g.roundRect(64, H * .24 + 4, Math.max(16, 272 * q), 16, 8); g.fill(); }
    else if (this.ph === 1) { g.save(); g.globalCompositeOperation = 'lighter'; this.tr.forEach((p, i) => { const k = i / this.tr.length; g.globalAlpha = k * .8; const s = 40 + k * 70; g.drawImage(glow('#ff6a1f'), p.x - s, p.y - s, s * 2, s * 2); }); g.restore(); light(g, '#ffe28a', this.x, this.y, 90); hero(g, G, this.x, this.y, 112, this.pt * 14); } }
}

// ---------- 16 古晟如：整理桌面（等化器高歌） ----------
class Equal extends Act {
  init() { const G = this.G, H = G.H; this.still = true; this.dim = .6; this.tip = '點一欄，放聲高歌！'; for (const o of G.heads) if (o.kind === 'junk' && !o.die) G.kill(o);
    const by = {}; for (const h of G.live()) { if (h.kind === 'junk') continue; const k = h.kind === 'bubble' ? '~' : h.t; (by[k] ||= []).push(h); h.seal = 0; } this.bub = by['~'] || []; delete by['~']; this.C = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([t, l]) => ({ t, l })); const n = this.C.length; this.cw = (W - 20) / Math.max(1, n);
    this.C.forEach((c, i) => { c.x = 10 + this.cw * (i + .5); c.gap = Math.min(54, (H * .74) / c.l.length); c.l.forEach((h, k) => { h.sx = h.x; h.sy = h.y; h.tx = c.x; h.ty = H - 36 - k * c.gap; h.ii = k; }); }); this.bub.forEach((h, i) => { h.sx = h.x; h.sy = h.y; h.tx = 50 + i * 60 % 300; h.ty = 60; h.ii = 0; }); this.lit = h => this.ph < 2 || h.kind !== 'head' || h.t === this.sel?.t; G.sound?.('magic'); }
  pick(c) { if (!c) return this.done(); this.sel = c; this.tip = ''; this.go(2); this.G.sound?.('sing'); }
  down(p) { if (this.ph === 1) this.pick(this.C[C(Math.floor((p.x - 10) / this.cw), 0, this.C.length - 1)]); }
  tick() { const G = this.G; const e = this.ph ? 1 : eOut(this.t / .55); this.C.forEach((c, i) => { const amp = this.ph === 2 ? (c === this.sel ? .16 : 0) : .09; c.l.forEach(h => { if (h.die) return; const b = this.ph ? 1 + amp * (Math.sin(this.t * 9 + i * 1.7) + .6 * Math.sin(this.t * 15 + i)) : 1; h.x = mix(h.sx, h.tx, e); h.y = mix(h.sy, G.H - 36 - (G.H - 36 - h.ty) * b, e); h.vx = h.vy = h.w = 0; h.a *= .92; }); }); for (const h of this.bub) if (!h.die) { h.x = mix(h.sx, h.tx, e); h.y = mix(h.sy, h.ty, e); h.vx = h.vy = 0; }
    if (!this.ph && this.t > .55) this.go(1); if (this.ph === 1 && (this.pt > 4 || (this.auto && this.pt > .4))) this.pick(this.C[0]);
    if (this.ph === 2 && this.pt > .6 && !this.cut) { this.cut = true; const l = [...this.sel.l], o = this.C.find(c => c !== this.sel); if (o && this.v > 0) l.push(...o.l.slice(-Math.ceil(o.l.length * Math.min(1, this.v) * .5))); G.shake = 10; G.clearSet(l, '高歌！', 1, 'skill', { kind: 'note', step: .035 }); } if (this.ph === 2 && this.pt > 1.15) { this.still = false; this.done(); } }
  under(g) { this.C.forEach((c, i) => { const h = c.l.length * c.gap + 30; g.fillStyle = c === this.sel ? '#d9b8ff66' : ['#ff4f8b33', '#ffb02033', '#2f9bff33', '#2fcf6a33', '#a35cff33', '#ff7a2f33'][i % 6]; g.beginPath(); g.roundRect(c.x - this.cw / 2 + 4, this.G.H - h, this.cw - 8, h + 10, 16); g.fill(); }); }
  draw(g) { const G = this.G, s = this.ph === 2; if (s) { const x = this.sel.x, H = G.H, a = 1 - C((this.pt - .7) / .4); g.globalAlpha = a; const q = g.createLinearGradient(0, H, 0, 90); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#d9a8ffcc'); q.addColorStop(1, '#a35cff00'); g.fillStyle = q; const w = this.cw * (.35 + .12 * Math.sin(this.t * 40)); g.fillRect(x - w, 60, w * 2, H); for (let i = 0; i < 4; i++) { const p = (this.t * 2 + i / 4) % 1; g.globalAlpha = a * (1 - p); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, 92, 60 + p * 260, .3, 2.84); g.stroke(); } g.globalAlpha = 1; } hero(g, G, W / 2, 88, s ? 180 : 140, Math.sin(this.t * 6) * .05, 1, s ? 1 + Math.sin(this.t * 34) * .03 : 1); }
}

// ---------- 17 周鈴真：便利貼標記（紙蝴蝶） ----------
class Notes extends Act {
  init() { const G = this.G, at = { x: 90 + G.rand() * 220, y: G.H * (.55 + G.rand() * .2) }; this.set = G.near(at, this.v.n, h => !h.sticker && !h.big); this.dim = .3; this.from = { x: W / 2, y: 96 }; this.i = 0; }
  tick() { const G = this.G; while (this.i < this.set.length && this.t > .75 + this.i * .07) { const h = this.set[this.i++]; if (!h.die) { h.sticker = this.v.mult; h.pop = 1; } G.sound?.('pick', this.i); } if (this.t > 1.1 + this.set.length * .07) { G.text(W / 2, G.H * .32, '貼到的可以互相連！', 1, '#ffe066'); this.done(); } }
  draw(g) { this.set.forEach((h, i) => { const p = C((this.t - .1 - i * .07) / .65); if (p <= 0 || p >= 1) return; const e = p * p * (3 - 2 * p), x = mix(this.from.x, h.x, e) + Math.sin(p * 9 + i) * 34 * (1 - p), y = mix(this.from.y, h.y, e) - Math.sin(p * 3.14) * 80, f = Math.abs(Math.sin(this.t * 22 + i)); g.save(); g.translate(x, y); g.rotate(Math.sin(p * 8 + i) * .5); for (const s of [-1, 1]) { g.save(); g.scale(s * (.25 + f * .75), 1); g.fillStyle = s > 0 ? '#ffe066' : '#ffd23f'; g.strokeStyle = '#a87a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, 2); g.lineTo(23, -17); g.lineTo(20, 3); g.lineTo(13, 18); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }); hero(g, this.G, this.from.x, this.from.y, 150 * (1 - eIn((this.t - 1) / .5)), Math.sin(this.t * 7) * .07); }
}

// ---------- 18 朱祖翎：影印機連發（掃描一塊、貼到對稱的三處） ----------
class Copier extends Act {
  init() { this.tip = '點要影印的地方'; this.s = 37 + this.v * 1.5; this.dim = .4; this.c = { x: W * .3, y: this.G.H * .7 }; }
  spots() { const H = this.G.H, y1 = H * .4, { x, y } = this.c, m = y1 + H - y; return [{ x, y }, { x: W - x, y }, { x, y: m }, { x: W - x, y: m }]; }
  clamp(p) { return { x: C(p.x, this.s, W * .5 - this.s * .55 > this.s ? W - this.s : W - this.s), y: C(p.y, this.G.H * .4 + this.s * .4, this.G.H - this.s * .6) }; }
  down(p) { if (!this.ph) { this.c = this.clamp(p); this.on = true; } } move(p) { if (!this.ph && this.on) this.c = this.clamp(p); } up() { if (!this.ph && this.on) this.scan(); }
  scan() { this.tip = ''; this.go(1); this.G.sound?.('scan'); }
  tick() { const G = this.G; if (!this.ph && (this.auto || this.t > 4)) { let b = -1; for (let x = 60; x < W; x += 40) for (let y = G.H * .5; y < G.H - 40; y += 40) { this.c = this.clamp({ x, y }); const n = this.list().length; if (n > b) { b = n; this.bc = { ...this.c }; } } this.c = this.bc; this.scan(); }
    if (this.ph === 1 && this.pt > .5) { const k = G.k, s = this.s, p = this.paper = document.createElement('canvas'); p.width = p.height = 140; const x = p.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 140, 140); try { x.drawImage(G.canvas, (this.c.x - s) * k, (this.c.y - s) * k, s * 2 * k, s * 2 * k, 6, 6, 128, 128); } catch (e) {} this.go(2); G.sound?.('paper'); }
    if (this.ph === 2 && this.pt > .55) { G.shake = 9; const c = this.c; G.clearSet(this.list().sort((a, b) => dist(a, c) - dist(b, c)), '影印！', 1, 'skill', { kind: 'paper', step: .022 }); this.go(3); G.sound?.('stamp'); } if (this.ph === 3 && this.pt > .45) this.done(); }
  list() { const s = this.s + 8, S = this.spots(); return this.G.liveHeads().filter(h => S.some(q => Math.abs(h.x - q.x) < s && Math.abs(h.y - q.y) < s)); }
  draw(g) { const s = this.s, S = this.spots(), c = this.c; if (this.ph < 2) S.forEach((q, i) => { g.globalAlpha = i ? .5 : 1; g.fillStyle = 'rgba(200,190,255,.22)'; g.fillRect(q.x - s, q.y - s, s * 2, s * 2); g.strokeStyle = i ? '#c4b8ff' : '#fff'; g.lineWidth = i ? 3 : 5; if (i) g.setLineDash([9, 7]); g.strokeRect(q.x - s, q.y - s, s * 2, s * 2); g.setLineDash([]); g.globalAlpha = 1; });
    if (this.ph === 1) { const x = c.x - s + C(this.pt / .45) * s * 2; g.save(); g.beginPath(); g.rect(c.x - s, c.y - s, s * 2, s * 2); g.clip(); const q = g.createLinearGradient(x - 50, 0, x + 10, 0); q.addColorStop(0, '#c8ff9a00'); q.addColorStop(1, '#eaffd0ee'); g.fillStyle = q; g.fillRect(x - 50, c.y - s, 60, s * 2); g.fillStyle = '#fff'; g.fillRect(x + 6, c.y - s, 5, s * 2); g.restore(); }
    if (this.paper) S.forEach((q, i) => { const p = this.ph === 2 ? eOut((this.pt - i * .04) / .42) : 1, x = mix(c.x, q.x, p), y = mix(c.y, q.y, p) - Math.sin(p * 3.14) * 130 * (i ? 1 : .4), k = s * (1 + Math.sin(p * 3.14) * .25), o = this.ph === 3 ? C(this.pt / .4) : 0; g.save(); g.globalAlpha = 1 - o; g.translate(x, y - o * 60); g.rotate((1 - p) * (i - 1.5) * 1.4 + o * .5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-k + 5, -k + 8, k * 2, k * 2); g.drawImage(this.paper, -k, -k, k * 2, k * 2); g.restore(); });
    hero(g, this.G, W / 2, 80, 136, this.ph === 1 ? Math.sin(this.t * 50) * .05 : Math.sin(this.t * 4) * .06); }
}

// ---------- 19 王穗紜：斜線支援（反彈飛鏢） ----------
class Shuriken extends Act {
  init() { this.tip = '往任一方向甩出飛鏢'; this.dim = .5; this.w = 20 + this.v.w * .3; this.max = 980 + this.v.w * 9; this.P = []; this.set = []; this.c = { x: W / 2, y: this.G.H * .55 }; }
  down(p) { if (!this.ph) { this.a = p; this.b = p; } } move(p) { if (this.a) this.b = p; }
  up() { if (this.ph || !this.a) return; const d = dist(this.a, this.b); this.throw(d > 24 ? Math.atan2(this.b.y - this.a.y, this.b.x - this.a.x) : Math.atan2(this.a.y - this.c.y, this.a.x - this.c.x)); }
  throw(a) { if (Math.abs(Math.sin(a)) < .22) a += .3; if (Math.abs(Math.cos(a)) < .22) a += .3; this.vx = Math.cos(a) * 1500; this.vy = Math.sin(a) * 1500; this.x = this.c.x; this.y = this.c.y; this.P = [{ x: this.x, y: this.y }]; this.d = 0; this.tip = ''; this.go(1); this.G.sound?.('slash'); }
  tick(dt) { const G = this.G, H = G.H; if (!this.ph && (this.auto || this.t > 4)) this.throw(G.rand() * TAU);
    if (this.ph === 1) { this.x += this.vx * dt; this.y += this.vy * dt; this.d += 1500 * dt; let b = 0; if (this.x < 14 || this.x > W - 14) { this.vx = Math.abs(this.vx) * (this.x < 14 ? 1 : -1); b = 1; } if (this.y < H * .26 || this.y > H - 14) { this.vy = Math.abs(this.vy) * (this.y < H * .26 ? 1 : -1); b = 1; } if (b) { this.P.push({ x: this.x, y: this.y }); G.shake = 5; G.sound?.('tick'); } const a = Math.atan2(this.vy, this.vx); for (const h of G.liveHeads()) if (!this.set.includes(h) && dist(h, this) < this.w + h.r * .35) { this.set.push(h); h.mk = 'cut'; h.cut = a - (h.a || 0); } if (this.d > this.max) { this.P.push({ x: this.x, y: this.y }); this.go(2); } }
    if (this.ph === 2 && this.pt > .42) { G.flash = .9; G.shake = 14; G.sound?.('slash'); if (this.v.sec && (G.rewound || 0) < 18) { G.rewound = (G.rewound || 0) + this.v.sec; G.time += this.v.sec; G.text(W / 2, H * .28, `+${this.v.sec} 秒`, 1.4, '#7be39a'); } G.clearSet(this.set, '一刀兩斷！', 1, 'skill', { kind: 'slash', step: .01 }); this.go(3); } if (this.ph === 3 && this.pt > .45) this.done(); }
  draw(g) { const G = this.G, pts = this.ph === 1 ? [...this.P, { x: this.x, y: this.y }] : this.P; if (this.ph) { g.globalAlpha = this.ph === 3 ? 1 - C(this.pt / .3) : this.ph === 2 ? .5 + .5 * Math.sin(this.pt * 40) : 1; neon(g, pts, '#e0303a', this.ph === 3 ? 12 : 5); g.globalAlpha = 1; this.P.forEach((p, i) => { if (!i) return; g.globalAlpha = .45; hero(g, G, C(p.x, 40, W - 40), C(p.y, 40, G.H - 40), 74, i); g.globalAlpha = 1; }); }
    if (this.ph === 1) { g.save(); g.translate(this.x, this.y); g.rotate(this.t * 40); g.fillStyle = '#e8eef5'; g.strokeStyle = '#1c2430'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 11 : 34; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#1c2430'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.restore(); }
    if (!this.ph) { hero(g, G, this.c.x, this.c.y, 140, Math.sin(this.t * 6) * .06); if (this.a && dist(this.a, this.b) > 24) { const a = Math.atan2(this.b.y - this.a.y, this.b.x - this.a.x); neon(g, [{ x: this.c.x + Math.cos(a) * 80, y: this.c.y + Math.sin(a) * 80 }, { x: this.c.x + Math.cos(a) * 170, y: this.c.y + Math.sin(a) * 170 }], '#e0303a', 9); } } }
}

// ---------- 20 蔡宜君：花開報到（種下種子） ----------
class Seeds extends Act {
  init() { const G = this.G; this.dim = .3; const l = G.liveHeads().filter(h => !h.seed && !h.big && h.y > 0), out = []; while (out.length < this.v && l.length) { let b = null, bd = -1; for (const h of l) { const d = out.length ? Math.min(...out.map(o => dist(o, h))) : G.rand(); if (d > bd) { bd = d; b = h; } } out.push(b); l.splice(l.indexOf(b), 1); } this.set = out; this.i = 0; }
  tick() { const G = this.G; while (this.i < this.set.length && this.t > .6 + this.i * .09) { const h = this.set[this.i++]; h.seed = { s: 0, t: G.clock + 11 }; h.pop = 1; G.sound?.('bubble'); G.puffAt(h.x, h.y, 'petal', 3); } if (this.t > .95 + this.set.length * .09) { G.text(W / 2, G.H * .32, '旁邊消除就會長大開花', 1, '#b8ffb0'); this.done(); } }
  draw(g) { const o = { x: W / 2, y: 96 }; this.set.forEach((h, i) => { const p = C((this.t - .05 - i * .09) / .55); if (p <= 0 || p >= 1) return; const x = mix(o.x, h.x, p), y = mix(o.y, h.y, p) - Math.sin(p * 3.14) * 110; light(g, '#b8ff9a', x, y, 26); g.save(); g.translate(x, y); g.rotate(this.t * 9 + i); g.fillStyle = '#8a5a2a'; g.strokeStyle = '#3a2208'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 11, 7.5, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }); hero(g, this.G, o.x, o.y, 150 * (1 - eIn((this.t - 1) / .45)), Math.sin(this.t * 6) * .08); }
}

// ---------- 21 坂本龍喵：午睡貓掌（三連拍） ----------
class Paw extends Act {
  init() { this.n = 3; this.R = this.v * .6; this.hits = []; this.dim = .4; this.say(); this.w = 0; }
  say() { this.tip = `點盤面拍下去！還有 ${this.n} 掌`; }
  down(p) { if (this.n < 1 || this.t < .2 || (this.hits.length && this.t - this.hits[this.hits.length - 1].t < .28)) return; this.n--; this.hits.push({ x: p.x, y: p.y, t: this.t, s: p.x < W / 2 ? -1 : 1 }); this.w = this.t; if (this.n) this.say(); else this.tip = ''; this.G.sound?.('whoosh'); }
  tick() { const G = this.G; if (this.n && ((this.auto && this.t > .35 + this.hits.length * .5) || this.t - this.w > 2.8)) { let b = -1, B = G.focus(); for (let y = G.H * .3; y < G.H; y += 34) for (let x = 60; x < W; x += 56) { const n = G.circle({ x, y }, this.R).length; if (n > b) { b = n; B = { x, y }; } } this.down(B); }
    for (const h of this.hits) if (!h.d && this.t - h.t > .15) { h.d = 1; G.shake = 14; G.sound?.('boom'); navigator.vibrate?.(35); G.clearSet(G.circle(h, this.R).sort((a, b) => dist(a, h) - dist(b, h)), '喵！', 1, 'skill', { kind: 'steam', step: .015 }); for (const o of G.liveHeads()) { const d = dist(o, h); if (d < this.R * 2.2) { o.vx += (o.x - h.x) / d * 420; o.vy += (o.y - h.y) / d * 300 - 120; } } if (G.mon) G.mon.stun = Math.max(G.mon.stun, G.clock + (dist(G.mon, h) < this.R + G.mon.r ? 2.5 : 1)); }
    const l = this.hits[2]; if (l && this.t - l.t > .75) this.done(); }
  draw(g) { const G = this.G; for (const h of this.hits) { const a = this.t - h.t, p = a < .15 ? eIn(a / .15) : 1, o = eIn((a - .3) / .4), sq = a > .15 && a < .3 ? 1 + Math.sin((a - .15) / .15 * 3.14) * .16 : 1, R = this.R; if (o >= 1) continue; const off = (1 - p) + o; g.save(); g.translate(h.x + h.s * off * 460, h.y - (1 - p) * 60); g.rotate(h.s * .5); if (a > .15) { g.save(); g.globalAlpha = .5 * (1 - C((a - .15) / .3)); g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R * (1 + (a - .15) * 2.6), 0, TAU); g.stroke(); g.restore(); } g.scale(sq, sq); g.strokeStyle = '#4a2a14'; g.lineWidth = 6; g.save(); g.rotate(h.s * -.5); const q = g.createLinearGradient(0, -R * .7, 0, R * .7); q.addColorStop(0, '#ffb45c'); q.addColorStop(.5, '#fff3e0'); q.addColorStop(1, '#6b4630'); g.fillStyle = q; g.beginPath(); g.roundRect(h.s > 0 ? 0 : -600, -R * .62, 600, R * 1.24, R * .5); g.fill(); g.stroke(); g.restore(); g.fillStyle = '#fff6ea'; g.beginPath(); g.ellipse(0, 0, R * .98, R * .9, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ff9fb8'; g.beginPath(); g.ellipse(0, R * .26, R * .42, R * .33, 0, 0, TAU); g.fill(); for (const [x, y] of [[-.6, -.16], [-.23, -.52], [.23, -.52], [.6, -.16]]) { g.beginPath(); g.ellipse(x * R, y * R, R * .17, R * .21, x * .5, 0, TAU); g.fill(); } g.fillStyle = '#ffffff88'; g.beginPath(); g.ellipse(-R * .12, R * .14, R * .12, R * .06, -.4, 0, TAU); g.fill(); g.restore(); } hero(g, G, W / 2, 80, 136, Math.sin(this.t * 3) * .1); }
}

// ---------- 22 咪咪喵：伸懶腰（越伸越長） ----------
class Stretch extends Act {
  init() { this.tip = '點左邊或右邊，從那裡開始伸'; this.dim = .4; this.L = this.v * 292; }
  start(s) { const H = this.G.H, X = x => s < 0 ? x : W - x, y1 = H - 42, up = Math.min(230, H * .36), P = [{ x: X(-60), y: y1 }, { x: X(W - 90), y: y1 }]; for (let i = 1; i <= 8; i++) { const a = Math.PI / 2 - i / 8 * Math.PI / 2; P.push({ x: X(W - 90 + Math.cos(a) * 48), y: y1 - 48 + Math.sin(a) * 48 }); } P.push({ x: X(W - 42), y: y1 - up + 48 }); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P.push({ x: X(W - 90 + Math.cos(a) * 48), y: y1 - up + 48 - Math.sin(a) * 48 }); } P.push({ x: X(-900), y: y1 - up }); this.P = P; this.d = 40; this.tail = 0; this.s = s; this.tip = ''; this.go(1); this.G.sound?.('meow'); }
  down(p) { if (!this.ph && this.t > .15) this.start(p.x < W / 2 ? -1 : 1); }
  tick(dt) { const G = this.G; if (!this.ph && (this.auto || this.t > 4)) this.start(G.rand() < .5 ? -1 : 1); if (this.ph === 1) { this.d += dt * 720 * (1 - .3 * C(this.d / this.L)); const p = along(this.P, this.d); this.eat(G.liveHeads().filter(h => dist(h, p) < 42 + h.r * .45), 'bead'); if (this.d >= this.L) { this.go(2); G.sound?.('bubble'); } } if (this.ph === 2 && this.pt > .4) { this.tail += dt * this.L / .3; if (this.tail >= this.d) { G.shake = 10; this.cash('好～長！'); this.go(3); } } if (this.ph === 3 && this.pt > .2) this.done(); }
  draw(g) { const G = this.G; if (!this.ph) { for (const s of [-1, 1]) { const x = s < 0 ? 58 : W - 58, y = G.H - 60 + Math.sin(this.t * 6) * 5; hero(g, G, x, y, 108, 0, -s, 1); word(g, s < 0 ? '▶' : '◀', x + -s * 74, y, 34, '#ffd23f', '#6b3f00'); } return; } if (this.ph === 3) return;
    const pts = [], w = 64 + (this.ph === 2 && this.pt < .4 ? Math.sin(this.pt * 40) * 3 : 0); for (let d = this.tail; d < this.d; d += 14) pts.push(along(this.P, d)); const H0 = along(this.P, this.d); pts.push(H0); const line = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; line('#7a4a1a', w + 9); line('#f5cf96', w); g.lineCap = 'butt'; g.setLineDash([11, 27]); line('#d99a4c', w - 4); g.setLineDash([]); g.lineCap = 'round'; line('#fff6e4', w * .2);
    const q = along(this.P, Math.max(this.tail, this.d - 62)); g.fillStyle = '#fff6e4'; g.strokeStyle = '#7a4a1a'; g.lineWidth = 4; for (const o of [-1, 1]) { g.beginPath(); g.arc(q.x + Math.cos(q.a + o * 1.57) * 34, q.y + Math.sin(q.a + o * 1.57) * 34, 15, 0, TAU); g.fill(); g.stroke(); } hero(g, G, H0.x, H0.y, 120, 0, Math.cos(H0.a) < -.2 ? -1 : 1, 1); }
}

// ---------- 23 腸汪：搖尾巴（貪食蛇） ----------
class Snake extends Act {
  init() { const G = this.G; this.tip = '滑動帶路，吃越多身體越長！'; this.T = 2.3 + this.v * .1; this.max = 7 + this.v * 1.8; this.x = W / 2; this.y = G.H * .3; this.a = 1.57; this.tg = null; this.tr = []; this.dim = .4; for (const h of G.liveHeads()) if (h.seal) { h.seal = 0; h.pop = 1; } G.sound?.('bark'); }
  down(p) { this.tg = p; } move(p) { this.tg = p; }
  tick(dt) { const G = this.G; if (this.t < .25) return; if (!this.ph) { let T = this.tg; if (!T || dist(T, this) < 12 || this.auto) T = G.near(this, 1)[0] || { x: W / 2, y: G.H * .6 }; let d = Math.atan2(T.y - this.y, T.x - this.x) - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); this.a += C(d, -dt * 9, dt * 9); this.x = C(this.x + Math.cos(this.a) * dt * 390, 26, W - 26); this.y = C(this.y + Math.sin(this.a) * dt * 390, 60, G.H - 26); this.tr.unshift({ x: this.x, y: this.y }); if (this.tr.length > 900) this.tr.pop(); this.eat(G.liveHeads().filter(h => dist(h, this) < 24 + h.r * .55), 'crumb'); if (this.t > 1.4) this.tip = ''; if (this.t > this.T || this.got.length >= this.max) this.go(1); } else if (this.ph === 1 && this.pt > .45) { G.shake = 12; G.sound?.('pop'); this.seg().forEach(p => G.puffAt(p.x, p.y, 'crumb', 4)); this.cash('吃飽飽！'); this.go(2); } else if (this.ph === 2 && this.pt > .3) this.done(); }
  seg() { const st = Math.max(1, Math.round(30 / (390 / 120))), o = []; for (let i = 1; i <= Math.min(26, this.got.length + 1); i++) { const p = this.tr[Math.min(this.tr.length - 1, i * st)]; if (p) o.push(p); } return o; }
  draw(g) { const G = this.G; if (this.ph === 2) return; const S = this.seg(), k = this.ph === 1 ? 1 + Math.sin(this.pt * 60) * .08 + this.pt * .4 : 1; if (S.length) { const pts = [{ x: this.x, y: this.y }, ...S]; g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#4a2210', 48], ['#b5673a', 40], ['#d98f5a', 14]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); } const e = S[S.length - 1], w = Math.sin(this.t * 26) * 16; g.strokeStyle = '#8a4a26'; g.lineWidth = 10; g.beginPath(); g.moveTo(e.x, e.y); g.quadraticCurveTo(e.x + w, e.y - 24, e.x + w * 1.8, e.y - 42); g.stroke(); S.forEach((p, i) => { const f = G.faces[this.got[i]?.t]; if (f) g.drawImage(f, p.x - 17 * k, p.y - 17 * k, 34 * k, 34 * k); }); } hero(g, G, this.x, this.y, 104 * k, 0, Math.cos(this.a) < 0 ? -1 : 1, 1 + Math.sin(this.t * 24) * .04); if (!this.ph) { g.fillStyle = '#0008'; g.beginPath(); g.roundRect(120, 14, 160, 14, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(122, 16, Math.max(8, 156 * (1 - this.t / this.T)), 10, 5); g.fill(); } }
}

// ---------- 24 北泡泡：笑咪咪泡泡（合體成雲） ----------
class Puff extends Act {
  init() { const G = this.G; this.dim = .4; let own = G.liveHeads().filter(h => h.t === G.main); if (own.length < 3) { G.convert(G.randomHeads(3 - own.length, h => h.t !== G.main && !h.big), G.main); own = G.liveHeads().filter(h => h.t === G.main); } this.own = own; own.forEach(h => { h.r0 = h.r; }); this.lit = h => h.t === G.main; G.sound?.('puff', 6); }
  tick() { const G = this.G; if (!this.ph) { const e = eBack(this.t / .7); for (const h of this.own) h.r = h.r0 * (1 + e * .42); if (this.t > .75) { const L = this.own.filter(h => !h.die), seen = new Set(); this.K = []; for (const h of L) { if (seen.has(h)) continue; const q = [h], c = []; seen.add(h); while (q.length) { const a = q.pop(); c.push(a); for (const b of L) if (!seen.has(b) && dist(a, b) < (a.r + b.r) * 1.12) { seen.add(b); q.push(b); } } const x = c.reduce((s, o) => s + o.x, 0) / c.length, y = c.reduce((s, o) => s + o.y, 0) / c.length; this.K.push({ x, y, c, r: this.v * 1.2 + 20 * Math.sqrt(c.length) }); } this.go(1); G.sound?.('bubble'); } }
    else if (this.ph === 1) { for (const k of this.K) for (const h of k.c) { h.x = mix(h.x, k.x, .04); h.y = mix(h.y, k.y, .04); h.vx = h.vy = 0; } if (this.pt > .5) { const set = new Set(); for (const k of this.K) { k.c.forEach(h => set.add(h)); G.circle(k, k.r).forEach(h => set.add(h)); } for (const h of this.own) if (h.r0) { h.r = h.r0; h.r0 = 0; } G.shake = 13; G.flash = .7; G.sound?.('boom'); G.clearSet([...set], '噗！', 1, 'skill', { kind: 'snow', step: .012 }); this.go(2); } } else if (this.pt > .6) this.done(); }
  done() { for (const h of this.own) if (h.r0) { h.r = h.r0; h.r0 = 0; } super.done(); }
  draw(g) { const G = this.G; if (this.ph < 1) return; for (const k of this.K) { const p = this.ph === 1 ? eBack(this.pt / .4) : 1 + eOut(this.pt / .45) * .5, a = this.ph === 1 ? 1 : 1 - C(this.pt / .45), r = k.r * p; g.globalAlpha = a * .96; g.fillStyle = '#c9dcec'; for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + this.t * .4; g.beginPath(); g.arc(k.x + Math.cos(t) * r * .62, k.y + Math.sin(t) * r * .55 + 5, r * .42, 0, TAU); g.fill(); } g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + this.t * .4; g.beginPath(); g.arc(k.x + Math.cos(t) * r * .6, k.y + Math.sin(t) * r * .52, r * .4, 0, TAU); g.fill(); } g.beginPath(); g.arc(k.x, k.y, r * .72, 0, TAU); g.fill(); hero(g, G, k.x, k.y, r * 1.5); g.globalAlpha = 1; } }
}

export const ACTS = { clearMost: Stamp, coinRain: Slot, convert: Ink, rows: Scan, timeBurst: Rewind, bubbles: Blow, gather: Gather, combo: Rhythm, bigHead: Pump, cross: Train, taps: Bike, fever: Tea, scoreBoost: Rage, sort: Equal, stickers: Notes, copier: Copier, xclear: Shuriken, seeds: Seeds, paw: Paw, bottom: Stretch, wag: Snake, puff: Puff };

/** 大頭身上的記號：蓋章、墨水、條碼、結冰、切口、種子（座標已移到頭的中心並跟著轉） */
export function drawMark(g, G, h, rx, ry) {
  if (h.ice) { g.fillStyle = 'rgba(150,215,255,.5)'; g.strokeStyle = '#eafaff'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i % 2 ? .98 : 1.16; g.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(-rx * .7, -ry * .1); g.lineTo(-rx * .2, -ry * .75); g.lineTo(rx * .02, -ry * .7); g.lineTo(-rx * .55, ry * .1); g.fill(); }
  if (h.mk === 'ink') { g.globalAlpha *= .5; g.fillStyle = '#a35cff'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  else if (h.mk === 'bar') { g.save(); g.rotate(-(h.a || 0)); g.fillStyle = '#eafffb'; g.fillRect(-rx * .7, ry * .1, rx * 1.4, ry * .56); g.fillStyle = '#06302c'; for (let i = 0; i < 9; i++) g.fillRect(-rx * .6 + i * rx * .135, ry * .17, 1.5 + (h.id + i * 3) % 3, ry * .42); g.restore(); }
  else if (h.mk === 'cut') { g.save(); g.rotate(h.cut || 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-rx * 1.25, 0); g.quadraticCurveTo(0, -4, rx * 1.25, 0); g.quadraticCurveTo(0, 4, -rx * 1.25, 0); g.fill(); g.restore(); }
  if (h.seed) { g.save(); g.rotate(-(h.a || 0)); const s = h.seed.s, sw = Math.sin(G.clock * 3 + h.id) * .12; g.translate(0, -ry * .5); g.rotate(sw); g.strokeStyle = '#1f7a2e'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -10 - s * 6); g.stroke(); g.fillStyle = '#5fd84a'; g.strokeStyle = '#1f7a2e'; g.lineWidth = 2.5; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 9, -10 - s * 3, 10, 5.5, d * -.5, 0, TAU); g.fill(); g.stroke(); } if (s) { g.translate(0, -20); g.fillStyle = '#ff7ab6'; g.strokeStyle = '#8a1f50'; g.beginPath(); g.ellipse(0, 0, 9, 12, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffd0e4'; g.beginPath(); g.ellipse(-3, -2, 2.5, 6, .2, 0, TAU); g.fill(); } g.restore(); }
}
/** 盛開的花（蔡宜君） */
export function drawBloom(g, f, p) {
  const s = f.r * eBack(p * 2.2), a = p > .6 ? (1 - p) / .4 : 1; g.globalAlpha = a; g.translate(f.x, f.y); g.rotate(p * .8);
  for (const [n, k, c, d] of [[8, 1, '#ff8fc0', '#c2407a'], [8, .68, '#ffc4dc', '#e0709f']]) for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU + (k < 1 ? .39 : 0)); g.fillStyle = c; g.strokeStyle = d; g.lineWidth = 3; g.beginPath(); g.ellipse(s * .56 * k, 0, s * .46 * k, s * .25 * k, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#b86a00'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, s * .22, 0, TAU); g.fill(); g.stroke();
}
/** 時程凍結：冰從四邊長進來（只在開始時畫一次貼圖） */
export function frost(H) { return pic('frost' + H, 200, Math.round(H / 2), (x, w, h) => { let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { const e = i % 4, px = e < 2 ? R() * w : e === 2 ? 0 : w, py = e === 0 ? 0 : e === 1 ? h : R() * h, l = 14 + R() * 34, a = Math.atan2(h / 2 - py, w / 2 - px) + (R() - .5) * 1.6; x.fillStyle = `rgba(${200 + R() * 55 | 0},240,255,${.25 + R() * .4})`; x.beginPath(); x.moveTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.lineTo(px + Math.cos(a + 1.57) * (5 + R() * 8), py + Math.sin(a + 1.57) * 8); x.lineTo(px - Math.cos(a + 1.57) * 8, py - Math.sin(a + 1.57) * (5 + R() * 8)); x.fill(); } }); }
