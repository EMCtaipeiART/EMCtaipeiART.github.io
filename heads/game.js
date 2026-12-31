// 頭頭是道：一局的盤面、物理、連線、技能與畫面。規則數值在 logic.js。
import { GAME_SECONDS, MIN_LINK, FEVER_NEED, FEVER_SECONDS, COMBO_GAP, BUBBLE_R, byId, baseScore, clearScore, bubbleFor,
  skillVal, gaugeOf, isGhost, rng, linkDamage, SKILL_DAMAGE, ATTACKS, traitMult, nearBonus } from './logic.js?v=3';
import { ACTS, bit, glow, drawMark, drawBloom, frost } from './acts.js?v=2';
import { warm, drawHit, HIT_FRAMES } from './fx.js?v=1';

export const W = 400;
export let H = 600;                       // 世界座標：寬固定 400，高依開局時外框比例 560～720（瘦長手機瓶子也跟著變高，不留空白）
const COUNT = 46, GRAV = 2000, STEP = 1 / 120;
const CENTER = { x: W / 2, y: H * 0.6 };
const BIG_R = 54;
const LINK_REACH = 1.62;          // 兩顆頭中心距離 ≤（半徑和）× 這個值就能連（原 1.32，Machi 嫌太難勾）
const BIG_CHANCE = .05, BIG_MAX = 2;
const TIME_BUBBLE_SEC = 3, TIME_BONUS_MAX = 15;   // 時鐘泡泡：戳破 +3 秒，一局最多加 15 秒  // 補新頭時隨機掉下大頭（算 5 顆、分數 ×5）

export class Game {
  /**
   * opts：canvas, types（這局 5 種頭）, main, skillLv, levels（id→角色等級）, faces（id→烘好的圓頭 canvas）,
   *       items（開局道具 id 陣列）, seed, sound（audio.js 的 play）, onHud(state), onEnd(result), onCutin(id, name)
   *       classic（經典計分模式：沒有怪物、頭照舊隨機掉）, monster（logic.js monsterFor 的結果，這關的怪）, runRange（補頭時同一種連續掉幾顆，難度決定）, onHit(dmg, hp, max, strong), onMonster(event, data)
   */
  constructor(opts) {
    Object.assign(this, opts);
    const fb = this.canvas.parentElement.getBoundingClientRect();
    H = fb.width > 0 ? Math.round(Math.max(560, Math.min(720, W * (fb.height - 24) / (fb.width - 24)))) : 600;
    CENTER.y = H * .6; this.count = Math.round(COUNT * H / 600);
    this.ctx = this.canvas.getContext('2d');
    this.rand = rng(opts.seed || (Date.now() >>> 0));
    this.heads = []; this.fx = []; this.texts = []; this.chain = []; this.uid = 1;
    this.time = GAME_SECONDS + (this.items.includes('time') ? 5 : 0);
    this.clock = 0; this.extra = 0; this.timeBubbles = 0; this.score = 0; this.combo = 0; this.lastClear = -9; this.maxCombo = 0;
    this.fever = 0; this.feverGauge = 0; this.fevers = 0; this.gauge = 0; this.skills = 0; this.longest = 0; this.cleared = 0; this.bubbles = 0; this.links = 0; this.bigLinks = 0;
    this.need = gaugeOf(this.main, this.skillLv);
    this.until = { freeze: 0, wild: 0, ice: 0, combo: 0, boost: 0, coin: 0, pull: 0, cutin: 0, gray: 0, extra: 0 };
    this.boostMult = 1; this.coinMult = 1; this.comboPer = 1; this.wildTypes = 2; this.expMult = 1; this.bonusCoins = 0;
    this.pullType = ''; this.pullSet = null;
    this.act = null; this.H = H; this.hist = []; this.histT = 0; this.pullAt = null; this.blob = null; this.shards = []; this.iceQ = []; this.shake = 0; this.phase = 'ready'; this.paused = false; this.spawnT = 0; this.endT = 0;
    this.scoreMult = this.items.includes('score') ? 1.1 : 1;
    // 這關的怪物：血量、出招計時（t 累積到 gap 就出招）、暈眩、防護罩
    this.mon = this.monster ? { ...this.monster, hp: this.monster.maxHp, t: 0, next: 0, stun: 0, shield: 0, dealt: 0, dead: false,
      x: W / 2, y: -100, vx: 0, vy: 0, r: this.monster.boss === 'big' ? 72 : this.monster.boss === 'mid' ? 66 : 58, inv: 0, rage: false, acts: [...this.monster.acts], goal: { x: W / 2, y: H * .42 }, goalT: 2.2, rushT: 0, rdx: 0, rdy: 0, rushed: false, face: 1 } : null;
    if (this.mon) this.count -= 5;   // 怪物在盤面裡佔位，頭少幾顆
    if (this.mon) this.scoreMult *= this.mon.scoreMult || 1;
    this.weak = Boolean(this.mon && byId[this.main]?.skill.type === this.mon.weak);
    // 同一種頭成串掉落（Machi：相同頭像排列太少、想把連線拉長）：每次決定一種頭，連續掉 runRange 顆、落點靠在一起
    this.run = { t: '', left: 0, x: W / 2 }; this.runRange = this.runRange || [3, 5];
    for (let i = 0; i < this.count; i++) { const r = this.nextType(); this.add(r.t, this.clampX(r.x + (this.rand() - .5) * 70), H - 40 - i * 13 - this.rand() * 10); }
    if (this.items.includes('bubble')) this.toBubble(this.heads[this.heads.length - 1], 'big');
    this.bind(); this.resize();
    this.last = performance.now(); this.acc = 0;
    this.raf = requestAnimationFrame(t => this.frame(t));
  }

  // ---------- 物件 ----------
  pick() { return this.types[Math.floor(this.rand() * this.types.length)]; }
  clampX(x) { return Math.max(40, Math.min(W - 40, x)); }
  /** 下一顆要掉什麼：一串同種連續掉，主角稍微多一點（闖關約 26%、經典約 22%，其他各約 18%） */
  nextType() {
    const r = this.run;
    if (r.left <= 0) {
      // 怪物「亂入新人」期間：陌生同事的頭也會一串串掉下來
      if (this.extraType && this.clock < this.until.extra && this.rand() < .22) r.t = this.extraType;
      else r.t = this.types.includes(this.main) && this.rand() < (this.classic ? .22 : .26) ? this.main : this.pick();
      const [a, b] = this.runRange; r.left = a + Math.floor(this.rand() * (b - a + 1)); r.x = 40 + this.rand() * (W - 80);
    }
    r.left--; return r;
  }
  add(t, x, y) {
    const h = { id: this.uid++, t, x, y, vx: (this.rand() - .5) * 120, vy: 0, a: (this.rand() - .5) * 1.6, w: (this.rand() - .5) * 6, r: 32 + this.rand() * 6, kind: 'head', big: false, sticker: 0, die: 0, pop: 0, wob: this.rand() * 6.28, born: this.clock };
    this.heads.push(h); return h;
  }
  toBubble(h, size) { if (!h) return; h.kind = 'bubble'; h.size = size; h.r = size === 'star' ? 40 : size === 'big' ? 36 : size === 'time' ? 34 : 32; h.t = ''; h.sticker = 0; h.big = false; }
  live() { return this.heads.filter(h => !h.die); }
  liveHeads() { return this.heads.filter(h => !h.die && h.kind === 'head'); }
  /** 過 sec 秒（遊戲時間，暫停時不走）再做 */
  later(sec, fn) { (this.todo ||= []).push({ t: this.clock + sec, fn }); }
  alive() { return this.phase !== 'done'; }

  // ---------- 輸入 ----------
  bind() {
    const c = this.canvas;
    this.onDown = e => { if (!e.isPrimary) return; c.setPointerCapture?.(e.pointerId); this.down(this.world(e)); e.preventDefault(); };
    this.onMove = e => { if (!e.isPrimary) return; this.move(this.world(e)); e.preventDefault(); };
    this.onUp = e => { if (!e.isPrimary) return; this.up(); };
    this.onResize = () => this.resize();
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    addEventListener('resize', this.onResize);
  }
  destroy() {
    cancelAnimationFrame(this.raf); this.phase = 'done'; this.lightEl?.remove();
    const c = this.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('resize', this.onResize);
  }
  resize() {
    // 畫布固定 2:3：依外框可用空間算出最大的 2:3 尺寸（CSS 的 aspect-ratio＋max-width 在窄螢幕會被拉長）
    const box = this.canvas.parentElement.getBoundingClientRect(), cs = getComputedStyle(this.canvas.parentElement);
    const bw = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), bh = box.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const cw = Math.min(bw, bh * W / H);
    this.canvas.style.width = cw + 'px'; this.canvas.style.height = cw * H / W + 'px';
    // 省電（2026-12-24 同仁反映手機發燙）：手機畫布最多 1.5 倍解析度（2 倍要多畫 78% 像素，肉眼幾乎看不出差別）
    const touch = matchMedia('(pointer: coarse)').matches, r = this.canvas.getBoundingClientRect(), dpr = Math.min(touch ? 1.5 : 2, devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * dpr)); this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.k = this.canvas.width / W;
    // 光影層（只在尺寸改變時畫一次）：上方打光、四周暗角
    const glow = c => { const G = document.createElement('canvas'); G.width = G.height = 64; const x = G.getContext('2d'), q = x.createRadialGradient(32, 32, 8, 32, 32, 32);
      q.addColorStop(0, c + 'ff'); q.addColorStop(.45, c + 'aa'); q.addColorStop(1, c + '00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return G; };
    this.glowW = glow('#ffffff'); this.glowG = glow('#ffd250');
    warm(['#ffffff', '#ffd23f', ...this.types.map(t => this.colOf(t))]);
    const L = this.light = document.createElement('canvas'); L.width = W; L.height = H; const g = L.getContext('2d');
    let gr = g.createRadialGradient(W * .5, -H * .1, 20, W * .5, H * .1, H * .75);
    gr.addColorStop(0, 'rgba(255,255,240,.32)'); gr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75);
    gr.addColorStop(0, 'rgba(0,20,10,0)'); gr.addColorStop(1, 'rgba(0,20,10,.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // 固定的斜光（取代以前一直移動的掃光，每格都要重畫很耗電）
    { const lg = g.createLinearGradient(W * .1, 0, W * .55, H * .45); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.08)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
    // 光影層改成蓋在畫布上的圖片，交給瀏覽器合成，不必每格在畫布裡混色
    const el = this.lightEl || (this.lightEl = document.createElement('div'));
    if (!el.isConnected) this.canvas.after(el);
    Object.assign(el.style, { position: 'absolute', zIndex: 2, pointerEvents: 'none', transition: 'opacity .25s', left: this.canvas.offsetLeft + 'px', top: this.canvas.offsetTop + 'px',
      width: this.canvas.style.width, height: this.canvas.style.height, borderRadius: getComputedStyle(this.canvas).borderRadius,
      backgroundImage: `url(${L.toDataURL()})`, backgroundSize: '100% 100%' });
  }
  world(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  hit(p, slack = 1.2) {
    let best = null, bd = 1e9;
    for (const h of this.heads) { if (h.die) continue; const d = Math.hypot(h.x - p.x, h.y - p.y); if (d < h.r * slack && d < bd) { bd = d; best = h; } }
    return best;
  }
  down(p) {
    if (!this.paused && this.act) { this.press = true; this.act.down(p); return; }
    if (this.paused || this.phase !== 'play' || this.clock < this.until.cutin) return;
    const h = this.hit(p);
    if (!h) return;
    if (h.kind === 'bubble') { this.popBubble(h); return; }
    if (h.kind !== 'head' || h.seal || h.ice) { h.pop = .5; this.sound?.('tap'); return; }   // 廢紙、被封印的頭不能連
    h.par = null; this.chain = [h]; this.tip = h; this.lastP = p; this.pointer = p; h.pop = .6; this.sound?.('pick', 0); navigator.vibrate?.(6);
  }
  /** end：要從連線上的哪一顆接出去（預設最後一顆） */
  canJoin(h, end = this.chain[this.chain.length - 1]) {
    if (h.kind !== 'head' || h.seal || h.ice || this.chain.includes(h)) return false;
    if (Math.hypot(h.x - end.x, h.y - end.y) > (h.r + end.r) * LINK_REACH) return false;
    if (this.clock < this.until.wild) {
      const set = new Set(this.chain.map(c => c.t)); set.add(h.t);
      return set.size <= this.wildTypes;
    }
    if (h.sticker && end.sticker) return true;   // 周鈴真：貼到便利貼的頭可以互相連
    return h.t === this.chain[0].t;
  }
  move(p) {
    if (this.act) { if (this.press && !this.paused) this.act.move(p); return; }
    if (!this.chain.length || this.phase !== 'play') { this.lastP = p; return; }
    // 手指滑很快時兩次事件之間會跳過頭：沿路每 8 單位取一個點檢查
    const from = this.lastP || p, steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 8));
    for (let i = 1; i <= steps; i++) this.moveTo({ x: from.x + (p.x - from.x) * i / steps, y: from.y + (p.y - from.y) * i / steps });
    this.lastP = p; this.pointer = p;
  }
  moveTo(p) {
    // 找手指附近能接上的同種頭（判定圈放大）。連線上任何一顆都能接出去（2027-01-01 Machi：拖回來要能反向再選），
    // 接在離它最近的那顆，h.par 記住接在誰身上（畫線用）。手指滑回連線上不會取消，放開時不滿 3 顆才不算。
    let best = null, bd = 1e9, par = null;
    for (const h of this.heads) {
      if (h.die || h.kind !== 'head' || h.seal || h.ice || this.chain.includes(h)) continue;
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d >= h.r * 1.3 || d >= bd) continue;
      let at = null, ad = 1e9;
      for (const o of this.chain) { const q = Math.hypot(h.x - o.x, h.y - o.y) - (o === this.tip ? h.r * .5 : 0); if (q < ad && this.canJoin(h, o)) { ad = q; at = o; } }
      if (at) { bd = d; best = h; par = at; }
    }
    if (!best) return;
    best.par = par; this.chain.push(best);
    { const col = this.colOf(best.t); this.spark(best.x, best.y, best.r * 2.9, col, { fps: 84 }); this.lamp(best.x, best.y, best.r * 2, col, .2); }
    this.tip = best; best.pop = .6; this.sound?.('pick', this.chain.length); navigator.vibrate?.(6);
  }
  up() {
    this.press = false; if (this.act) { this.act.up(); return; }
    this.lastP = null; this.pointer = null;
    if (!this.chain.length) return;
    const chain = this.chain; this.chain = [];
    const n = chain.reduce((a, h) => a + (h.big ? 5 : 1), 0);
    if (n < MIN_LINK || this.phase !== 'play') return;
    if (this.clock < this.until.ice) {   // 廖秦葦：凍結期間連到的先結冰，最後一次碎開（碎冰不集氣，不然能一直凍下去）
      chain.forEach((h, i) => { h.ice = 1; h.pop = .8; if (i % 2 === 0) this.puffAt(h.x, h.y, 'ice', 2); }); this.shards.push(chain); this.sound?.('ice', this.shards.length);
      this.text(chain[chain.length - 1].x, chain[chain.length - 1].y - 24, `凍住 ${n} 顆`, 1, '#bfeaff'); return;
    }
    this.clearLink(chain, n);
    if (this.clock < this.until.wild) this.shock(chain);
  }
  /** 吳冠賢：放開紅線就通電，旁邊的頭一起被電到 */
  shock(chain) {
    const near = this.liveHeads().map(h => ({ h, c: chain.reduce((b, o) => Math.hypot(o.x - h.x, o.y - h.y) < Math.hypot(b.x - h.x, b.y - h.y) ? o : b) })).filter(o => !o.h.ice && Math.hypot(o.c.x - o.h.x, o.c.y - o.h.y) < (o.c.r + o.h.r) * 1.25).slice(0, 1 + Math.round(chain.length * .25));
    near.forEach(o => this.fx.push({ type: 'zap', x: o.c.x, y: o.c.y, x2: o.h.x, y2: o.h.y, t: this.clock, life: .35 }));
    if (near.length) { this.sound?.('zap'); this.clearSet(near.map(o => o.h), '通電！', 1, 'skill', { kind: 'bolt' }); }
  }
  // ---------- 光影（2027-01-01 Machi：光影特效要更有遊戲感） ----------
  colOf(t) { const c = this.faces?.[t]?.ring || byId[t]?.color; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#ffffff'; }
  /** 逐格衝擊光：size 寬度、wait 幾秒後爆、mon 跟著怪物走 */
  spark(x, y, size, col, { wait = 0, fps = 42, rot = Math.random() * 6.28, mon = false } = {}) { this.fx.push({ type: 'hit', x, y, r: size, color: col, rot, fps, mon, t: this.clock + wait, life: HIT_FRAMES / fps }); }
  /** 打在盤面上的光：照亮旁邊的頭，很快暗掉 */
  lamp(x, y, r, col, life = .4, wait = 0) { this.fx.push({ type: 'lamp', x, y, r, color: col, t: this.clock + wait, life }); }
  puffAt(x, y, kind, n = 4) { for (let i = 0; i < n; i++) { const a = this.rand() * 6.28, v = 60 + this.rand() * 200; this.fx.push({ type: 'bit', k: kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 8 + this.rand() * 8, rot: this.rand() * 6, w: (this.rand() - .5) * 14, t: this.clock, life: .45 + this.rand() * .3 }); } }

  // ---------- 消除與分數 ----------
  bases(list) { return list.map(h => isGhost(h.t) || !h.t ? 100 : baseScore(this.levels[h.t] || 1) * (h.big ? 5 : 1)); }
  bumpCombo() {
    this.combo = this.clock - this.lastClear <= COMBO_GAP || this.clock < this.until.combo ? this.combo + 1 : 0;
    this.lastClear = this.clock; this.maxCombo = Math.max(this.maxCombo, this.combo);
  }
  mult() { return this.scoreMult * (this.clock < this.until.boost ? this.boostMult : 1); }
  clearLink(chain, n) {
    this.bumpCombo(); this.popAt = chain.map(h => ({ x: h.x, y: h.y })); if (this.combo) this.sound?.('combo', this.combo);
    const step = Math.min(.05, .6 / chain.length), mile = this.combo >= 10 && this.combo % 10 === 0;
    const sticker = Math.max(1, ...chain.map(h => h.sticker || 1));
    const pts = clearScore(this.bases(chain), n, this.combo, this.fever > 0, this.mult() * sticker, this.clock < this.until.combo ? this.comboPer : 1);
    this.score += pts; this.longest = Math.max(this.longest, n); this.cleared += n; this.links++; if (n >= 7) this.bigLinks++;
    const tail = chain[chain.length - 1];
    const near = this.nearMon(chain);
    this.hurt(linkDamage(n) * sticker * (near ? nearBonus(this.mon?.trait) : 1), tail.x, tail.y, false, { src: 'link', n, col: this.colOf(chain[0].t) }); this.cleanse(chain);
    if (near) this.text(this.mon.x, this.mon.y - this.mon.r - 10, '近身攻擊！', 1.1, '#ffd166');
    const own = chain.filter(h => h.t === this.main).reduce((a, h) => a + (h.big ? 5 : 1), 0);
    this.gauge = Math.min(this.need, this.gauge + own);
    this.addFever(n);
    if (this.clock < this.until.coin) this.bonusCoins += n * this.coinMult;
    const end = chain[chain.length - 1];
    let cnt = 0; chain.forEach((h, i) => { h.pop = 0; h.seq = cnt += h.big ? 5 : 1; this.kill(h, i * step); });   // seq：爆到這顆時報第幾顆
    // 遊戲字卡：連越長字越誇張
    const card = n >= 20 ? ['無敵啦！', 'max'] : n >= 14 ? ['太神啦！', 'big'] : n >= 10 ? ['超讚！', 'mid'] : n >= 7 ? ['讚！', 'small'] : null;
    if (mile) { this.onCard?.(`${this.combo} COMBO!`, 'combo-up'); this.sound?.('comboUp', this.combo); navigator.vibrate?.([20, 30, 40]); this.spark(W - 62, 62, 330, '#ffd23f', { fps: 32 }); this.lamp(W - 62, 62, 300, '#ffd23f', .6); this.streaks(W - 62, 62, 12, '#ffd23f', 420); }
    else if (card) this.onCard?.(card[0], card[1]);
    this.later((chain.length - 1) * step + .16, () => { this.cnt = null; this.text(end.x, end.y - 20, (sticker > 1 ? `×${sticker} ` : '') + pts.toLocaleString('en-US'), n >= 7 ? 1.4 : 1); });   // 先一顆顆報數，最後才跳出分數
    const b = bubbleFor(n);
    if (b) this.later(chain.length * .035 + .08, () => { const h = this.add('', end.x, end.y); this.toBubble(h, b); h.pop = 1; this.sound?.('bubble'); });
    // 時鐘泡泡：連 9 顆以上一半機率、每 10 連擊必出（場上最多 2 顆、還能加時間才出）
    const wantTime = (n >= 9 && this.rand() < .5) || (this.combo > 0 && this.combo % 10 === 0);
    if (wantTime && this.phase === 'play' && this.extra + this.timeBubbles * TIME_BUBBLE_SEC < TIME_BONUS_MAX && this.heads.filter(o => o.size === 'time' && !o.die).length < 2)
      this.later(chain.length * .035 + .22, () => { const h = this.add('', end.x + 20, end.y - 30); this.toBubble(h, 'time'); h.pop = 1; this.sound?.('bubble'); });
    this.sound?.('clear', n);
    // 依序爆到最後一顆才是最大的一下：小連線一道光；7 顆以上盤面先暗再被打亮；10 顆以上再疊一層金光
    const col = this.colOf(chain[0].t), last = (chain.length - 1) * step + .13;
    this.spark(end.x, end.y, 130 + Math.min(n, 20) * 13, col, { wait: last }); this.lamp(end.x, end.y, 90 + Math.min(n, 20) * 10, col, .5, last);
    if (n >= 7) { this.hitstop = .09; this.dusk = 1;
      this.later(last, () => { this.dusk = 1; this.flash = Math.max(this.flash, .35); this.shake = Math.max(this.shake, n >= 10 ? 12 : 6); this.fx.push({ type: 'ring', x: end.x, y: end.y, r: 160 + n * 8, color: col, t: this.clock, life: .55 }); });
      if (n >= 10) { this.spark(end.x, end.y, 330 + Math.min(n, 20) * 10, '#ffd23f', { wait: last + .07, fps: 34 }); this.lamp(end.x, end.y, 330, '#ffd23f', .7, last + .05); } }
  }
  /** 技能、泡泡消掉一批（不看連線長度，固定 1.2 倍） */
  clearSet(list, label = '', dmgMult = 1, src = 'skill', o = {}) {   // o：kind 碎片造型、step 依序爆開的間隔、taken 招式途中已經收走的
    list = [...new Set(list)].filter(h => (o.taken || !h.die) && h.kind === 'head');
    if (!list.length) return 0;
    this.cleanse(list); this.popAt = list.map(h => ({ x: h.x, y: h.y }));
    const pts = Math.round(clearScore(this.bases(list), 3, this.combo, this.fever > 0, this.mult()) * 1.2);
    this.score += pts; this.addFever(list.length); this.cleared += list.length;
    if (this.clock < this.until.coin) this.bonusCoins += list.length * this.coinMult;
    let cx = 0, cy = 0;
    list.forEach((h, i) => { cx += h.x; cy += h.y; if (o.taken) return; if (o.kind) h.bk = o.kind; this.kill(h, Math.min(o.step ? .9 : .5, i * (o.step || 0.012))); });
    this.text(cx / list.length, cy / list.length, (label ? label + ' ' : '') + pts.toLocaleString('en-US'), 1.3);
    this.hurt(list.length * SKILL_DAMAGE * dmgMult, cx / list.length, cy / list.length, false, { src });
    this.sound?.('clear', Math.min(12, list.length));
    return pts;
  }
  // ---------- 怪物 ----------
  /** 打怪：d＝基本傷害（連線長度換算），乘上弱點、Fever、加班衝刺、金幣雨，防護罩時只剩三成 */
  hurt(d, x = W / 2, y = H / 2, raw = false, ctx = {}) {
    const m = this.mon; if (!m || m.dead || !(d > 0) || this.phase === 'ready' || this.phase === 'done') return 0;
    const c = this.clock;
    if (c < m.inv) { if (c > (this.invTextT || 0)) { this.invTextT = c + .7; this.text(m.x, m.y - m.r - 14, '無敵！', 1.1, '#ffe066'); } return 0; }   // 無敵狀態：完全不受傷
    const tm = raw ? 1 : traitMult(m.trait, { ...ctx, combo: this.combo, fever: this.fever > 0 });
    if (tm > 1.05 && c > (this.weakTextT || 0)) { this.weakTextT = c + .8; this.text(m.x, m.y + m.r + 18, '弱點！', 1.15, '#7bf0ff'); }
    const k = raw ? 1 : tm * (this.weak ? 1.3 : 1) * (this.fever > 0 ? 1.5 : 1) * (c < this.until.boost ? this.boostMult : 1) * (c < this.until.coin ? 1.3 : 1) * (c < m.shield ? .3 : 1);
    const dmg = Math.max(1, Math.round(d * k));
    m.hp = Math.max(0, m.hp - dmg); m.dealt += dmg;
    // 光彈飛到了才打亮怪物
    this.later(raw ? 0 : .42, () => { m.hitT = this.clock; }); if (!raw && !m.dead) this.spark(m.x, m.y, m.r * (dmg >= 25 ? 4.4 : 3), ctx.col || '#ffd23f', { wait: .42, mon: true });
    this.checkRage();
    for (let i = 0; i < Math.min(6, 1 + Math.floor(dmg / 8)); i++) this.fx.push({ type: 'shot', color: ctx.col, x: x + (this.rand() - .5) * 30, y: y + (this.rand() - .5) * 30, t: c + i * .03, life: .5 });
    this.onHit?.(dmg, m.hp, m.maxHp, dmg >= 25 || k >= 1.5);
    if (m.hp <= 0) this.monsterDown();
    return dmg;
  }
  /** 雙打：隊友打到（d>0）或怪物在隊友那邊補血（d<0），照數字直接套用，不再乘加成、不回傳給隊友 */
  applyRemote(d) {
    const m = this.mon; if (!m || m.dead || !d || this.phase === 'done') return;
    m.hp = Math.max(0, Math.min(m.maxHp, m.hp - d));
    if (d > 0) { m.hitT = this.clock; this.fx.push({ type: 'shot', x: m.x + (this.rand() - .5) * 40, y: m.y + (this.rand() - .5) * 40, t: this.clock, life: .5 }); }
    this.checkRage();
    this.onHit?.(d, m.hp, m.maxHp, false, true);
    if (m.hp <= 0) this.monsterDown();
  }
  /** 中魔王、大魔王半血暴怒：出招變快；大魔王進入第二階段（無敵 2 秒、多兩招） */
  checkRage() {
    const m = this.mon, c = this.clock;
    if (m.boss && !m.rage && m.hp > 0 && m.hp <= m.maxHp * .5) {
      m.rage = true; m.gap = +(m.gap * (m.boss === 'big' ? .75 : .82)).toFixed(2); m.acts = [...m.acts, ...(m.rageActs || [])];
      if (m.boss === 'big') { m.inv = c + 2; m.t = Math.min(m.t, m.gap * .3); }
      this.onCard?.(m.boss === 'big' ? '第二階段！' : '暴怒了！', 'warn'); this.sound?.('warn'); this.shake = 12; this.flash = .8;
      this.fx.push({ type: 'ring', x: m.x, y: m.y, r: 260, color: '#ff4f6d', t: c, life: .8 });
      this.onMonster?.('rage', m);
    }
  }
  /** 連線（或一批頭）有沒有碰到怪物 */
  nearMon(list) { const m = this.mon; return Boolean(m && !m.dead && list.some(h => Math.hypot(h.x - m.x, h.y - m.y) <= (h.r + m.r) * 1.3)); }
  /** 怪物在盤面裡走動：朝隨機目標慢慢走、偶爾橫衝直撞；時間停止、暈眩、瞄準技能時停住 */
  updateMon(dt) {
    const m = this.mon; if (!m || m.dead) return;
    const c = this.clock, rushing = c < m.rushT;
    const still = !rushing && (c < this.until.freeze || c < m.stun || this.act || this.phase === 'done' || this.phase === 'bonus' || this.phase === 'bonusSkill');
    if (c > m.goalT && !rushing) { m.goal = { x: 80 + this.rand() * (W - 160), y: 120 + this.rand() * (H - 280) }; m.goalT = c + 2 + this.rand() * 2.5; }
    let tx = 0, ty = 0;
    if (rushing) { tx = m.rdx * m.rushSpeed; ty = m.rdy * m.rushSpeed; }
    else if (!still) { const dx = m.goal.x - m.x, dy = m.goal.y - m.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(m.walk * (m.y < m.r + 10 ? 4 : 1), d * 2); tx = dx / d * sp; ty = dy / d * sp; }
    const k = Math.min(1, dt * (rushing ? 8 : 2.5)); m.vx += (tx - m.vx) * k; m.vy += (ty - m.vy) * k;
    m.x += m.vx * dt; m.y += m.vy * dt;
    if (Math.abs(m.vx) > 8) m.face = m.vx > 0 ? 1 : -1;
    if (m.y > -20) {   // 進場後不出盤面；橫衝時撞牆反彈
      if (m.x < m.r) { m.x = m.r; m.rdx = Math.abs(m.rdx); m.vx = Math.abs(m.vx); }
      if (m.x > W - m.r) { m.x = W - m.r; m.rdx = -Math.abs(m.rdx); m.vx = -Math.abs(m.vx); }
      if (m.y < m.r + 6) { m.y = m.r + 6; m.rdy = Math.abs(m.rdy); m.vy = Math.abs(m.vy); }
      if (m.y > H - m.r - 6) { m.y = H - m.r - 6; m.rdy = -Math.abs(m.rdy); m.vy = -Math.abs(m.vy); }
    }
  }
  /** 怪物把頭推開（怪物很重，只有頭被推），衝撞時順便把頭撞飛、轉起來 */
  pushByMon(h) {
    const m = this.mon; if (!m || m.dead || h.die) return;
    const dx = h.x - m.x, dy = h.y - m.y, rr = h.r + m.r * .92, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr || d2 === 0) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    h.x = m.x + nx * rr; h.y = m.y + ny * rr;
    const vn = (h.vx - m.vx) * nx + (h.vy - m.vy) * ny, rushing = this.clock < m.rushT;
    if (vn < 0) { h.vx -= vn * nx * 1.2; h.vy -= vn * ny * 1.2; }
    if (rushing) { h.vx += nx * 260 + m.vx * .5; h.vy += ny * 260 + m.vy * .5 - 120; h.w += (this.rand() - .5) * 16; }
  }
  startRush() {
    const m = this.mon; if (!m || m.dead) return;
    const a = this.rand() * Math.PI * 2; m.rdx = Math.cos(a); m.rdy = Math.sin(a) * .8 + (m.y < H * .4 ? .5 : -.3);
    const l = Math.hypot(m.rdx, m.rdy) || 1; m.rdx /= l; m.rdy /= l; m.rushT = this.clock + 1.3;
    this.chain = []; this.onCard?.('橫衝直撞！', 'warn'); this.sound?.('warn'); this.shake = 8; navigator.vibrate?.([30, 30, 30]);
    this.onMonster?.('attack', { kind: 'rush' });
  }
  monsterDown() {
    const m = this.mon; if (m.dead) return;
    m.dead = true; m.deadT = this.clock;
    this.fx.push({ type: 'ring', x: m.x, y: m.y, r: 220, color: '#ffd23f', t: this.clock, life: .7 }, { type: 'ring', x: m.x, y: m.y, r: 140, color: '#ffffff', t: this.clock, life: .5 }, { type: 'monDie', x: m.x, y: m.y, r: m.r, t: this.clock, life: 1 });
    this.dusk = 1; [[620, '#ffd23f', 0], [420, '#ffffff', .1], [520, '#ffd23f', .32]].forEach(([r, q, w]) => this.spark(m.x, m.y, r, q, { wait: w, fps: 30 })); this.lamp(m.x, m.y, 420, '#ffd23f', 1); this.streaks(m.x, m.y, 18, '#ffd23f', 520);
    if (this.phase === 'play') {   // 時間內打倒：剩下的秒數換成分數，直接進結算演出（戳剩下的泡泡、放最後一次技能）
      const left = Math.ceil(this.time), bonus = Math.round((5000 + left * 600) * (m.scoreMult || 1));   // 不要太大，免得快速打倒簡單關比認真打高難度還高分
      this.leftSec = left; this.winBonus = bonus; this.score += bonus;
      this.phase = 'bonus'; this.chain = []; this.endT = this.clock + .8;
      this.act?.done(); this.until.freeze = this.clock;
      this.text(W / 2, H * .42, `剩 ${left} 秒 +${bonus.toLocaleString('en-US')}`, 1.5, '#ffd166');
    }
    this.onCard?.('STAGE CLEAR!', 'max'); this.sound?.('fever'); this.shake = 12; this.flash = 1;
    this.onMonster?.('down', m);
  }
  /** 盤面上被封印的頭、廢紙：旁邊有消除就解開／清掉 */
  cleanse(list) {
    for (const o of this.heads) {   // 蔡宜君：旁邊有消除，種子就長大；自己被消掉就直接開花
      if (!o.seed || (o.die && !list.includes(o)) || o.kind !== 'head') continue;
      if (list.includes(o)) o.seed.s = 9; else if (list.some(h => Math.hypot(h.x - o.x, h.y - o.y) <= (h.r + o.r) * 1.4)) { o.seed.s++; o.pop = 1; }
      if (o.seed.s >= 2) this.bloomQ = [...(this.bloomQ || []), { x: o.x, y: o.y, h: o, t: this.clock + .22 }], o.seed = null;
    }
    for (const o of this.heads) {
      if (o.die || (o.kind !== 'junk' && !o.seal)) continue;
      if (!list.some(h => h !== o && Math.hypot(h.x - o.x, h.y - o.y) <= (h.r + o.r) * 1.35)) continue;
      if (o.kind === 'junk') this.kill(o); else { o.seal = 0; o.pop = 1; }
    }
  }
  cleanseAll() { for (const o of this.heads) { if (o.die) continue; if (o.kind === 'junk') this.kill(o); else if (o.seal) { o.seal = 0; o.pop = 1; } } }
  monsterAttack() {
    const m = this.mon, a = m.acts[m.next++ % m.acts.length], c = this.clock;
    switch (a.kind) {
      case 'seal': this.near(m, a.n, h => !h.seal && !h.big).forEach(h => { h.seal = c + 9; h.pop = 1; }); this.ring(m.x, m.y, 150, '#e0303a'); break;   // 封住怪物身邊的頭
      case 'junk': for (let i = 0; i < a.n && this.heads.filter(o => o.kind === 'junk' && !o.die).length < 12; i++) {
        const j = this.add('', m.x, m.y), ang = this.rand() * 6.28; j.kind = 'junk'; j.r = 27 + this.rand() * 4; j.x += Math.cos(ang) * (m.r + 30); j.y += Math.sin(ang) * (m.r + 30); j.vx = Math.cos(ang) * 420; j.vy = Math.sin(ang) * 420 - 200; } break;   // 從怪物身上丟出廢紙
      case 'time': this.time = Math.max(1, this.time - a.n); this.text(W / 2, H * .3, `−${a.n} 秒`, 1.6, '#ff6b6b'); break;
      case 'heal': { const v = Math.round(m.maxHp * a.n / 100); m.hp = Math.min(m.maxHp, m.hp + v); this.onHit?.(-v, m.hp, m.maxHp, false); break; }
      case 'swap': { const others = this.types.filter(t => t !== this.main); if (others.length) this.near(m, a.n, h => h.t === this.main && !h.big).forEach(h => { h.t = others[Math.floor(this.rand() * others.length)]; h.pop = 1; }); break; }
      case 'shield': m.shield = c + a.n; break;
      case 'gray': this.until.gray = c + a.n; this.chain = []; break;   // 去色：大頭全變黑白，只能看臉
      case 'shuffle': this.scramble(); this.ring(m.x, m.y, 200, '#ffffff'); break;
      case 'extra': if (this.extraType) { this.near(m, a.n, h => !h.big && h.t !== this.extraType).forEach(h => { h.t = this.extraType; h.pop = 1; h.seal = 0; }); this.until.extra = c + 8; this.ring(m.x, m.y, 170, '#ffd166'); } break;
      case 'invinc': m.inv = c + a.n; this.ring(m.x, m.y, 130, '#ffe066'); break;
    }
    this.onCard?.(`${ATTACKS[a.kind].name}！`, 'warn'); this.sound?.('warn'); this.shake = 7; navigator.vibrate?.([20, 40, 20]);
    this.onMonster?.('attack', a);
  }
  addFever(n) {
    if (this.fever > 0) return;
    this.feverGauge += n;
    if (this.feverGauge >= FEVER_NEED) this.startFever(0);
  }
  startFever(extra) {
    this.feverGauge = 0; this.fever = FEVER_SECONDS + extra; this.feverMax = this.fever; this.fevers++;
    this.until.freeze = Math.max(this.until.freeze, this.clock + 3);
    this.onFever?.(true); this.sound?.('fever'); this.shake = 10; this.flash = 1;
  }
  kill(h, delay = 0) {
    h.die = this.clock + delay;
    h.vx *= .2; h.vy *= .2;
  }
  popBubble(h) {
    this.bubbles = (this.bubbles || 0) + 1;
    if (h.die) return;
    const r = BUBBLE_R[h.size] || 70;
    this.kill(h);
    this.spark(h.x, h.y, r * 2.5, h.size === 'star' ? '#ffd23f' : '#ffffff', { fps: 36 }); this.lamp(h.x, h.y, r * 1.5, h.size === 'star' ? '#ffd23f' : '#8fd8ff', .5);
    this.ring(h.x, h.y, r, h.size === 'time' ? '#8ff0b0' : h.size === 'star' ? '#ffd166' : '#bfe9ff');
    this.fx.push({ type: 'ring', x: h.x, y: h.y, r: r * .6, color: 'rgba(255,255,255,.95)', t: this.clock, life: .35 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, v = 220 + this.rand() * 160; this.fx.push({ type: 'drop', x: h.x, y: h.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + this.rand() * 4, color: h.size === 'time' ? '#b8ffd0' : h.size === 'star' ? '#ffe9a0' : '#d8f3ff', t: this.clock, life: .5 }); }
    if (h.size === 'time' && this.phase === 'play') {   // 時鐘泡泡：延長遊戲時間（一局最多 +15 秒）
      const add = Math.min(TIME_BUBBLE_SEC, TIME_BONUS_MAX - this.extra);
      if (add > 0) { this.extra += add; this.time += add; this.onCard?.(`+${add} 秒！`, 'time'); this.sound?.('go'); this.flash = .6; }
    }
    // 李明庭當主角：一顆破，附近的泡泡跟著連環爆
    if (this.main === '李明庭') this.later(.14, () => { for (const o of this.live()) if (o.kind === 'bubble' && o.y > 0 && Math.hypot(o.x - h.x, o.y - h.y) < r + 95) this.popBubble(o); });
    const list = this.liveHeads().filter(o => Math.hypot(o.x - h.x, o.y - h.y) < r + o.r * .4);
    const m = this.mon, hitMon = m && !m.dead && Math.hypot(m.x - h.x, m.y - h.y) < r + m.r;
    this.clearSet(list, h.size === 'star' ? '★' : '', 1, hitMon ? 'bomb' : 'skill');
    // 泡泡在怪物旁邊爆開：直接炸到怪物（Marvel Tsum Tsum 的炸彈打怪）；「怕炸彈」的怪還會暈 1 秒
    if (hitMon) { this.hurt({ small: 8, big: 14, star: 26, time: 8 }[h.size] || 8, h.x, h.y, false, { src: 'bomb' }); if (m.trait === 'bomb' && !m.dead) m.stun = Math.max(m.stun, this.clock + 1); }
    this.sound?.('pop'); this.shake = h.size === 'small' ? 3 : 7;
  }
  text(x, y, s, size = 1, color = '#fff') { this.texts.push({ x: Math.max(88, Math.min(W - 88, x)), y, s, size, color, t: this.clock }); }
  ring(x, y, r, color) { this.fx.push({ type: 'ring', x, y, r, color, t: this.clock }); }

  // ---------- 技能 ----------
  skillReady() { return this.gauge >= this.need && this.phase === 'play' && !this.act && this.clock >= this.until.cutin; }
  useSkill(force = false) {
    if (!force && !this.skillReady()) return false;
    this.gauge = 0; this.skills++; this.chain = [];
    const c = byId[this.main], v = skillVal(this.main, this.skillLv);
    this.until.cutin = this.clock + 1.05; this.until.freeze = Math.max(this.until.freeze, this.clock + 1.05); this.lastClear += .25;   // 開場特效演完再放招，連擊不會因為開場變長而斷
    this.onCutin?.(this.main, c.skill.name);
    this.sound?.('skill');
    this.later(.9, () => this.fire(c.skill.kind, v));
    return true;
  }
  /** 範圍技能的中心：怪物還在就打怪物身邊，否則打盤面中央 */
  focus() { const m = this.mon; return m && !m.dead && m.y > 0 ? { x: m.x, y: m.y } : CENTER; }
  randomHeads(n, filter = () => true) {
    const list = this.liveHeads().filter(filter);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list.slice(0, n);
  }
  near(p, n, filter = () => true) { return this.liveHeads().filter(filter).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n); }
  circle(p, r) { return this.liveHeads().filter(h => Math.hypot(h.x - p.x, h.y - p.y) < r + h.r * .4); }
  counts() { const m = {}; for (const h of this.liveHeads()) if (!h.big) m[h.t] = (m[h.t] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); }
  convert(list, t) { for (const h of list) { h.t = t; h.pop = 1; h.seal = 0; } this.sound?.('magic'); }
  fire(kind, v) {
    const A = ACTS[kind];
    // 結算時的最後一招沒有人能連線：輔助型的招改成多消一批
    if (this.phase !== 'play' && ['freeze', 'wild', 'gather', 'stickers', 'convert', 'seeds', 'bubbles'].includes(kind)) this.later(A ? 2.2 : .3, () => this.clearSet(this.randomHeads(13), '', 1, 'skill', { step: .03 }));
    if (A) { if (this.lightEl) this.lightEl.style.opacity = .2; this.act = new A(this, v); this.onHud?.(this.hud()); return; }
    switch (kind) {
      case 'freeze': this.until.ice = this.clock + v; this.until.freeze = Math.max(this.until.freeze, this.clock + v + .6); this.text(W / 2, H * .3, '時間凍結！快連！', 1.5, '#bfeaff'); this.sound?.('ice', 8); break;
      case 'wild': this.until.wild = this.clock + v; this.wildTypes = this.skillLv >= 6 ? 3 : 2; this.text(W / 2, H * .3, '不同人也能連！', 1.5, '#ff8f8f'); this.sound?.('zap'); break;
      case 'random': this.clearSet(this.randomHeads(v), '報到！'); break;
      case 'exp': this.expMult = Math.max(this.expMult, v.mult); if (this.mon) this.hurt(this.mon.maxHp * v.hit, W / 2, H * .3, true); this.clearSet(this.randomHeads(v.n)); this.text(W / 2, H * .3, `經驗 ×${v.mult.toFixed(1)}`, 1.5, '#ffc6a0'); break;
    }
  }
  /** 招式結束：計時器再停一下下才恢復 */
  endAct(a) { if (this.act !== a) return; this.act = null; if (this.lightEl) this.lightEl.style.opacity = ''; this.blob = null; this.press = false; this.pointer = null; if (a.constructor.name !== 'Gather') this.pullAt = null; for (const h of this.heads) if (h.mk) h.mk = ''; this.until.freeze = Math.max(this.clock + .25, this.until.freeze > this.clock + 5 ? 0 : this.until.freeze); this.onHud?.(this.hud()); }
  /** 冰開始碎：一條一條依序結算，連擊一路往上加 */
  stepIce() {
    const c = this.clock;
    if (this.shards.length && c >= this.until.ice && !this.act) { this.iceQ.push(...this.shards); this.shards = []; this.iceT = c; this.sound?.('shatter'); this.flash = .9; this.shake = 14; this.onCard?.('全部碎裂！', 'big'); }
    if (this.iceQ.length && c >= this.iceT) { const l = this.iceQ.shift().filter(h => !h.die); this.iceT = c + .16; if (l.length) { l.forEach(h => { h.ice = 0; h.bk = 'ice'; }); const keep = this.gauge; this.clearLink(l, l.reduce((a, h) => a + (h.big ? 5 : 1), 0)); this.gauge = keep; this.sound?.('shatter'); } }
    if (this.bloomQ?.length && c >= this.bloomQ[0].t) { const b = this.bloomQ.shift(), h = b.h; if (!h.die) { b.x = h.x; b.y = h.y; } this.fx.push({ type: 'bloom', x: b.x, y: b.y, r: 74, t: c, life: .8 }); this.sound?.('magic'); this.clearSet([h, ...this.circle(b, 58)], '開花！', 1, 'skill', { kind: 'petal', step: .02 }); }
    for (const h of this.heads) if (h.seed && c > h.seed.t && !h.die) { h.seed = null; (this.bloomQ ||= []).push({ x: h.x, y: h.y, h, t: c }); }
  }

  // ---------- 洗牌（右下黃色鈕）：盤面上的頭互換種類、全部彈一下；不限次數，冷卻 1.5 秒 ----------
  canShuffle() { return this.phase === 'play' && !this.paused && !this.act && this.clock >= this.until.cutin && this.clock >= (this.shuffleT || 0); }
  /** 搖一搖：頭不換種類，只往上輕彈、轉一下，卡住時把頭鬆開；冷卻 0.6 秒 */
  nudge() {
    if (this.phase !== 'play' || this.paused || this.act || this.clock < this.until.cutin || this.clock < (this.nudgeT || 0)) return false;
    this.nudgeT = this.clock + .6; this.chain = [];
    for (const h of this.liveHeads()) { h.vy -= 160 + this.rand() * 260; h.vx += (this.rand() - .5) * 340; h.w += (this.rand() - .5) * 10; }
    this.shake = 5; return true;
  }
  shuffle() {
    if (!this.canShuffle()) return false;
    this.shuffleT = this.clock + 1.5; this.scramble(); return true;
  }
  /** 把盤面的頭重新洗過（玩家洗牌、怪物「大洗牌」共用） */
  scramble() {
    this.chain = [];
    const list = this.liveHeads().filter(h => !h.big), types = list.map(h => h.t);
    for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
    list.forEach((h, i) => { h.t = types[i]; h.pop = 1; h.vy -= 350 + this.rand() * 350; h.vx += (this.rand() - .5) * 300; h.w += (this.rand() - .5) * 14; });
    this.fx.push({ type: 'ring', x: CENTER.x, y: CENTER.y, r: 260, color: 'rgba(255,255,255,.8)', t: this.clock, life: .5 });
  }

  // ---------- 迴圈 ----------
  frame(t) {
    if (this.phase === 'done') return;
    // 省電：最多 60 格／秒（iPhone 120Hz 螢幕不必畫兩倍）；暫停時不重畫
    // 盤面靜下來（沒在連線、沒有特效、頭都停了）時改成 30 格／秒，動起來馬上回 60
    if (t - this.last < this.gap()) { this.raf = requestAnimationFrame(tt => this.frame(tt)); return; }
    if (this.paused) { this.last = t; this.raf = requestAnimationFrame(tt => this.frame(tt)); return; }
    let dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    if (this.hitstop > 0) { this.hitstop -= dt; dt *= .25; }   // 長連線消除時頓一下，打擊感
    if (!this.paused) { this.acc += dt; while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; } }
    this.draw();
    this.raf = requestAnimationFrame(tt => this.frame(tt));
  }
  /** 畫面是不是正在動：手指按著、有特效或飄字、震動、頭還在掉、怪物衝撞、開場或結算 */
  /** 每格最少間隔（毫秒）：手指在連線／特效時 60 格，只有頭在滾動 40 格，靜止 30 格 */
  gap() { return this.busy() ? 15 : this.moving ? 23 : 31; }
  busy() {
    if (this.pointer || this.chain.length || this.fx.length || this.texts.length || this.shake > .5 || this.hitstop > 0 || this.flash > .05 || this.phase !== 'play') return true;
    if (this.mon && !this.mon.dead && this.clock < this.mon.rushT) return true;
    return false;
  }
  step(dt) {
    this.clock += dt;
    const c = this.clock;
    if (this.todo?.length) { const due = this.todo.filter(o => c >= o.t); if (due.length) { this.todo = this.todo.filter(o => c < o.t); due.forEach(o => o.fn()); } }
    if (this.act) { this.until.freeze = Math.max(this.until.freeze, c + .1); this.act.step(dt); }
    if (this.shards.length || this.iceQ.length || this.bloomQ?.length || byId[this.main]?.skill.kind === 'seeds') this.stepIce();
    if (byId[this.main]?.skill.kind === 'timeBurst' && !this.act && c >= this.histT) { this.histT = c + .12; this.hist.push(new Map(this.heads.filter(h => !h.die).map(h => [h.id, [h.x, h.y]]))); if (this.hist.length > 26) this.hist.shift(); }
    // 計時
    if (this.phase === 'ready') {   // 開場：READY → GO!
      if (!this.readyShown) { this.readyShown = true; this.onCard?.('READY?', 'ready'); }
      if (c > 1.25) { this.phase = 'play'; this.onCard?.('GO!', 'go'); this.sound?.('go'); this.flash = .8; }
    } else if (this.phase === 'play') {
      const before = Math.ceil(this.time);
      if (c >= this.until.freeze) this.time = Math.max(0, this.time - dt);
      const sec = Math.ceil(this.time);
      if (sec !== before && sec <= 10 && sec > 0) {   // 最後 10 秒：心跳聲、紅光，最後 3 秒大數字倒數
        this.sound?.(sec <= 3 ? 'warn' : 'beat'); this.danger = 1;
        if (sec === 10) this.onCard?.('最後 10 秒！', 'warn');
        if (sec <= 3) { this.onCard?.(String(sec), 'count'); this.shake = Math.max(this.shake, 4); }
      }
      if (this.fever > 0) { this.fever = Math.max(0, this.fever - dt); if (this.fever === 0) this.onFever?.(false); }
      const m = this.mon;
      if (m && !m.dead) {   // 怪物出招計時：時間停止、暈眩、瞄準技能時不動
        if (!(c < this.until.freeze || c < m.stun || this.act)) m.t += dt;
        if (!m.rushed && m.t >= m.gap * .5) { m.rushed = true; this.startRush(); }   // 兩次出招中間會橫衝直撞一次
        if (m.t >= m.gap) { m.t = 0; m.rushed = false; this.monsterAttack(); }
      }
      if (this.time <= 0 && !this.act) { this.phase = 'bonus'; this.chain = []; this.endT = c; this.onCard?.('TIME UP!', 'up'); this.sound?.('end'); this.shake = 10; this.flash = 1; }
    } else if (this.phase === 'bonus') {
      const bub = this.heads.find(h => h.kind === 'bubble' && !h.die);
      if (c - this.endT > 1.2) {
        if (bub) { this.popBubble(bub); this.endT = c - .9; }
        else if (this.gauge >= this.need && !this.finalSkill) { this.finalSkill = true; this.phase = 'bonusSkill'; this.useSkill(true); this.endT = c; }
        else if (c - this.endT > 1.6) this.finish();
      }
    } else if (this.phase === 'bonusSkill') {
      if (c - this.endT > 2.4 && !this.act && !this.iceQ.length && !this.shards.length) { this.phase = 'bonus'; this.endT = c; }
    }
    // 移除已消掉的、補新頭
    for (const h of this.heads) if (h.die && c >= h.die && !h.gone) { h.gone = c; this.burst(h); }
    this.heads = this.heads.filter(h => !h.gone || c - h.gone < 0);
    const missing = this.count - this.heads.filter(h => !h.die).length;
    this.spawnT -= dt;
    if (missing > 0 && this.spawnT <= 0 && !this.act?.still) {
      const r = this.nextType(), h = this.add(r.t, this.clampX(r.x + (this.rand() - .5) * 60), -40 - this.rand() * 40); this.spawnT = 0.035;
      if (this.phase === 'play' && this.rand() < BIG_CHANCE && this.heads.filter(o => o.big && !o.die).length < BIG_MAX) { h.big = true; h.r = BIG_R; h.y -= 30; }
    }
    // 物理（整理、倒帶這種招式自己排頭的位置，期間不算物理）
    this.updateMon(dt);
    const hs = this.act?.still ? [] : this.heads, pull = c < this.until.pull;
    for (const h of hs) {
      if (h.die) continue;
      h.vy += GRAV * dt;
      if (pull && this.pullSet?.has(h.id)) { const P = this.pullAt || CENTER, dx = P.x - h.x, dy = P.y - h.y, d = Math.hypot(dx, dy) || 1; h.vx += dx / d * 5200 * dt; h.vy += dy / d * 5200 * dt - GRAV * dt * .8; }
      h.vx *= .992; h.vy *= .992; h.w *= .985; h.w -= h.a * 6 * dt; if (h.a > .8) { h.a = .8; h.w = Math.min(h.w, 0); } else if (h.a < -.8) { h.a = -.8; h.w = Math.max(h.w, 0); }   // 歪的頭會慢慢轉回來一點，不會整顆倒過來
      h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.w * dt;
      if (h.pop) h.pop = Math.max(0, h.pop - dt * 3);
      if (h.seal && c > h.seal) { h.seal = 0; h.pop = 1; }
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < hs.length; i++) {
        const a = hs[i]; if (a.die) continue;
        for (let j = i + 1; j < hs.length; j++) {
          const b = hs[j]; if (b.die) continue;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
          if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= rr * rr || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = (rr - d) / 2;
          const wa = b.r * b.r / (a.r * a.r + b.r * b.r), wb = 1 - wa;
          a.x -= nx * over * wa * 2; a.y -= ny * over * wa * 2; b.x += nx * over * wb * 2; b.y += ny * over * wb * 2;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { const imp = rv * 0.6; a.vx += nx * imp * wa; a.vy += ny * imp * wa; b.vx -= nx * imp * wb; b.vy -= ny * imp * wb; }
          const tv = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;   // 擦過時互相帶動旋轉
          a.w += tv / a.r * .02; b.w -= tv / b.r * .02;
        }
        this.pushByMon(a);
        if (this.blob) { const b = this.blob, dx = a.x - b.x, dy = a.y - b.y, rr = a.r + b.r, d = Math.hypot(dx, dy) || 1; if (d < rr) { a.x = b.x + dx / d * rr; a.y = b.y + dy / d * rr; const vn = (a.vx * dx + a.vy * dy) / d; if (vn < 0) { a.vx -= vn * dx / d; a.vy -= vn * dy / d; } } }
        this.walls(a);
      }
    }
    // 防卡死：連續 1.5 秒找不到能連 3 顆的組合，就把一顆頭旁邊的兩顆換成同一種
    this.moveT = (this.moveT || 0) - dt;
    if (this.moveT <= 0 && this.phase === 'play') {
      this.moveT = .5;
      if (this.hasMove()) this.stuck = 0;
      else if ((this.stuck = (this.stuck || 0) + .5) >= 1.5) { this.unstick(); this.stuck = 0; }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 5);
    if (this.dusk > 0) this.dusk = Math.max(0, this.dusk - dt * 2.6);
    if (this.danger > 0) this.danger = Math.max(0, this.danger - dt * 1.6);
    this.lightA = (this.lightA || 0) + dt;
    this.fx = this.fx.filter(f => c - f.t < (f.life || .6));
    this.texts = this.texts.filter(s => c - s.t < 1.1);
    this.hudT = (this.hudT || 0) - dt;
    if (this.hudT <= 0) { this.hudT = 1 / 20; this.onHud?.(this.hud()); }
  }
  neighbors(h, list) { return list.filter(o => o !== h && Math.hypot(o.x - h.x, o.y - h.y) <= (o.r + h.r) * LINK_REACH); }
  hasMove() {
    const list = this.liveHeads().filter(h => h.y > 0 && !h.seal && !h.ice);
    for (const h of list) {
      if (h.big) return true;
      const same = this.neighbors(h, list).filter(o => o.t === h.t);
      if (same.length >= 2) return true;
      for (const o of same) if (this.neighbors(o, list).some(x => x !== h && x.t === h.t)) return true;
    }
    return false;
  }
  unstick() {
    const list = this.liveHeads().filter(h => h.y > 40 && !h.seal);
    const h = list[Math.floor(this.rand() * list.length)]; if (!h) return;
    const near = this.neighbors(h, list).filter(o => !o.big).slice(0, 2);
    this.convert(near, h.t); h.pop = 1;
  }
  walls(h) {
    const R0 = 90;
    if (h.x < h.r) { h.x = h.r; if (h.vx < 0) h.vx *= -.2; }
    if (h.x > W - h.r) { h.x = W - h.r; if (h.vx > 0) h.vx *= -.2; }
    if (h.y > H - h.r) { h.y = H - h.r; if (h.vy > 0) h.vy *= -.15; h.vx *= .96; h.w += (h.vx / h.r - h.w) * .1; }   // 在底部滾動
    for (const cx of [R0, W - R0]) {   // 瓶底兩個圓角
      if ((cx === R0 ? h.x < R0 : h.x > W - R0) && h.y > H - R0) {
        const dx = h.x - cx, dy = h.y - (H - R0), d = Math.hypot(dx, dy), lim = R0 - h.r;
        if (d > lim && lim > 0) { h.x = cx + dx / d * lim; h.y = H - R0 + dy / d * lim; const vn = (h.vx * dx + h.vy * dy) / d; if (vn > 0) { h.vx -= vn * dx / d * 1.2; h.vy -= vn * dy / d * 1.2; } }
      }
    }
  }
  /** 能量碎片：拖著尾巴往外射，尖端白、尾巴是角色顏色 */
  streaks(x, y, n, color, v, wait = 0) { for (let i = 0; i < n; i++) { const a = (i + Math.random() * .8) / n * 6.28, s = v * (.5 + Math.random() * .7); this.fx.push({ type: 'streak', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3 + Math.random() * 3, color, t: this.clock + wait, life: .34 + Math.random() * .14 }); } }
  burst(h) {
    const color = h.kind === 'bubble' ? '#bfe9ff' : this.colOf(h.t);
    // 大頭：先被壓扁、彈起來、鼓成一顆再爆開（ghost 的動作），光在爆開那一刻才亮；招式消掉的直接爆
    const quick = Boolean(h.bk) || h.kind !== 'head', w = quick ? 0 : .15;
    if (h.seq) { this.cnt = { n: h.seq, x: h.x, y: h.y, t: this.clock }; this.sound?.('popn', h.seq); }
    for (const o of this.heads) if (!o.die && Math.abs(o.x - h.x) < 90 && Math.hypot(o.x - h.x, o.y - h.y) < (o.r + h.r) * 1.35) o.jig = this.clock + w;   // 旁邊的頭被震得抖一下
    if (h.bk) this.puffAt(h.x, h.y, h.bk, 5);   // 招式消掉的：噴該角色專屬的碎片
    else this.streaks(h.x, h.y, 5, color, 300, w);
    this.spark(h.x, h.y, h.r * 4.2, color, { fps: 58, wait: w }); this.lamp(h.x, h.y, h.r * 2, color, .2, w);
    if (h.big) { this.spark(h.x, h.y, 330, '#ffd23f', { wait: w + .04, fps: 34 }); this.lamp(h.x, h.y, 260, '#ffd23f', .6, w); this.streaks(h.x, h.y, 10, '#ffd23f', 460); this.dusk = Math.max(this.dusk || 0, .8); this.shake = Math.max(this.shake, 7); }
    this.fx.push({ type: 'ghost', h: { ...h }, quick, t: this.clock, life: quick ? .25 : .3 });
  }
  hud() {
    return { score: this.score, time: this.time, total: GAME_SECONDS + (this.items.includes('time') ? 5 : 0) + this.extra, gauge: this.gauge, need: this.need,
      fever: this.fever, feverMax: this.feverMax || FEVER_SECONDS, feverGauge: this.feverGauge, combo: this.combo, comboLeft: this.clock < this.until.combo ? 1 : Math.max(0, Math.min(1, 1 - (this.clock - this.lastClear) / COMBO_GAP)), ready: this.skillReady(), act: this.act ? this.act.tip : null, ice: this.clock < this.until.ice,
      frozen: this.clock < this.until.freeze && this.phase === 'play', coins: this.bonusCoins, canShuffle: this.canShuffle(), danger: this.phase === 'play' && this.time <= 10, phase: this.phase, boost: this.clock < this.until.boost, wild: this.clock < this.until.wild,
      mon: this.mon ? { hp: this.mon.hp, max: this.mon.maxHp, charge: this.mon.t / this.mon.gap, shield: this.clock < this.mon.shield, inv: this.clock < this.mon.inv, rage: this.mon.rage, gray: this.clock < this.until.gray, stun: !this.mon.dead && this.phase === 'play' && (this.clock < this.mon.stun || this.clock < this.until.freeze), dead: this.mon.dead } : null };
  }
  finish() {
    if (this.phase === 'done') return;
    this.phase = 'done'; cancelAnimationFrame(this.raf);
    const score = Math.round(this.score);
    this.onEnd?.({ score, cleared: this.cleared, bubbles: this.bubbles || 0, longest: this.longest, links: this.links, bigLinks: this.bigLinks, skills: this.skills, fevers: this.fevers, maxCombo: this.maxCombo, bonusCoins: Math.min(300, Math.round(this.bonusCoins)), expMult: this.expMult,
      stage: this.mon ? { id: this.mon.id, diff: this.mon.diff, win: this.mon.dead, hpLeft: this.mon.hp / this.mon.maxHp, dealt: this.mon.dealt, left: this.leftSec || 0, bonus: this.winBonus || 0 } : null });
  }

  // ---------- 繪圖 ----------
  draw() {
    const g = this.ctx, k = this.k, c = this.clock;
    let moving = false;
    for (const h of this.heads) { const dx = h.x - (h.px ?? -99), dy = h.y - (h.py ?? -99); if (dx * dx + dy * dy > 2) moving = true; h.px = h.x; h.py = h.y; }
    this.moving = moving;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const sx = this.shake ? (Math.random() - .5) * this.shake : 0, sy = this.shake ? (Math.random() - .5) * this.shake : 0;
    g.setTransform(k, 0, 0, k, sx * k, sy * k);
    // 連線中：同種的頭以外變暗
    const linking = this.chain.length ? this.chain[0].t : '', wild = c < this.until.wild, tone = wild ? '#ff4a5a' : linking ? this.colOf(linking) : '';
    // 頭
    const sorted = [...this.heads].sort((a, b) => (a.big - b.big));
    // 接觸陰影（不跟著頭轉，固定在下方，讓頭有份量）
    g.fillStyle = 'rgba(10,40,25,.22)';
    g.beginPath();   // 一次畫完全部陰影（每顆各填一次比較耗電）
    for (const h of sorted) { if (h.gone || (h.die && c >= h.die)) continue; const ex = h.x + h.r * .08, ey = h.y + h.r * .62; g.moveTo(ex + h.r * .86, ey); g.ellipse(ex, ey, h.r * .86, h.r * .42, 0, 0, 6.29); }
    g.fill();
    if (this.fever > 0) {   // Fever：盤面泛彩虹光
      const hue = (c * 90) % 360, fg = g.createLinearGradient(0, 0, W, H);
      fg.addColorStop(0, `hsla(${hue},90%,65%,.16)`); fg.addColorStop(1, `hsla(${(hue + 120) % 360},90%,65%,.16)`); g.fillStyle = fg; g.fillRect(-20, -20, W + 40, H + 40);
    }
    const act = this.act, lit = act?.lit;
    if (act) { const a = act.dim * Math.min(1, act.t * 6); g.fillStyle = `rgba(3,16,12,${a})`; g.fillRect(-20, -20, W + 40, H + 40); act.under(g); g.globalAlpha = 1; }
    if (tone) {   // 連線中的頭把自己的顏色照到背後（畫在大頭下面，不蓋臉）
      const im = glow(tone); g.globalAlpha = Math.min(.95, .5 + this.chain.length * .04) * (.88 + .12 * Math.sin(c * 12));
      for (const h of this.chain) { const r = h.r * 2.3; g.drawImage(im, h.x - r, h.y - r, r * 2, r * 2); } g.globalAlpha = 1;
    }
    for (const h of sorted) {
      if (h.gone) continue;
      let s = 1;
      if (h.die) { const p = Math.max(0, c - h.die + .001); if (c < h.die) s = 1.1 + Math.sin(c * 46 + h.id) * .05; else continue; void p; }
      const inChain = this.chain.includes(h);
      if (inChain) s *= 1.12 + Math.sin(c * 16 + h.id) * .03;
      if (h.pop) s *= 1 + Math.sin(h.pop * Math.PI) * .25;
      const breathe = 1 + Math.sin(c * 2.2 + h.wob) * .015;
      const jt = c - (h.jig ?? -9), sq = Math.max(-.12, Math.min(.12, h.vy / 3500)) + (jt > 0 && jt < .5 ? Math.sin(jt * 34) * .13 * Math.exp(-jt * 8) : 0);
      const rx = h.r * s * breathe * (1 + sq * .6), ry = h.r * s * breathe * (1 - sq);
      const same = linking && (h.t === linking || wild);
      g.globalAlpha = lit ? (lit(h) ? 1 : .38) : linking && !inChain && !same ? Math.max(.34, .58 - this.chain.length * .022) : 1;
      // 發光改用預先畫好的光暈圖（shadowBlur 每格每顆都要模糊運算，手機很耗電）
      if (inChain || h.big || same) { const gl = inChain ? glow(tone) : same ? this.glowW : this.glowG, R1 = h.r * s * (inChain ? 1.6 : same ? 1.35 : 1.5), a0 = g.globalAlpha;
        g.globalAlpha = inChain ? 1 : same ? .55 : .9; g.drawImage(gl, h.x - R1, h.y - R1, R1 * 2, R1 * 2); g.globalAlpha = a0; }
      if (h.big && !h.die) {   // 大頭：會呼吸的金光＋兩道繞著跑的能量弧
        const a0 = g.globalAlpha, R0 = h.r * (1.62 + Math.sin(c * 4) * .1), q = h.r * 1.2; g.globalAlpha = a0 * .75; g.drawImage(this.glowG, h.x - R0, h.y - R0, R0 * 2, R0 * 2); g.globalAlpha = a0; g.lineCap = 'round';
        for (let i = 0; i < 2; i++) { const a = c * 3.4 + i * 3.14; g.strokeStyle = '#ffb21f'; g.lineWidth = 6; g.beginPath(); g.arc(h.x, h.y, q, a, a + 1.25); g.stroke(); g.strokeStyle = '#fffbe0'; g.lineWidth = 2.5; g.beginPath(); g.arc(h.x, h.y, q, a + .35, a + 1.25); g.stroke(); }
      }
      if (h.kind === 'bubble') this.drawBubble(g, h, rx, c);
      else if (h.kind === 'junk') this.drawJunk(g, h, rx);
      else this.drawHead(g, h, rx, ry);
      g.globalAlpha = 1;
    }
    // 盤面打光：大爆發的瞬間先壓暗，再由燈光照亮附近
    if (this.dusk > 0) { g.fillStyle = `rgba(3,12,22,${this.dusk * .5})`; g.fillRect(-20, -20, W + 40, H + 40); }
    if (this.fx.some(f => f.type === 'lamp')) {
      g.globalCompositeOperation = 'lighter';
      for (const f of this.fx) if (f.type === 'lamp' && c >= f.t) { const p = (c - f.t) / f.life, r = f.r * (.75 + p * .35); g.globalAlpha = (1 - p) ** 2 * .8; g.drawImage(glow(f.color), f.x - r, f.y - r, r * 2, r * 2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    this.drawMon(g, c);
    if (c < this.until.ice || this.iceQ.length) { const k = Math.min(1, (c - (this.iceT0 ||= c)) * 2.5); g.globalAlpha = k * .95; g.drawImage(frost(H), 0, 0, W, H); g.globalAlpha = 1; const left = this.until.ice - c; if (left > 0) this.num(g, left.toFixed(1), W / 2, 46, 40, '#eafaff', '#1f6fb0'); } else this.iceT0 = 0;
    if (c < this.until.wild) this.threads(g, c);
    if (act) { g.save(); g.globalAlpha = 1; try { act.draw(g); } catch (e) { console.error('招式畫面', e); act.done(); } g.restore(); g.globalAlpha = 1; }
    // 連線
    if (this.chain.length && this.pointer) {   // 從最後一顆到手指的淡線，看得出正在拉
      const l = this.tip && this.chain.includes(this.tip) ? this.tip : this.chain[this.chain.length - 1]; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([2, 12]);
      g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(this.pointer.x, this.pointer.y); g.stroke(); g.setLineDash([]);
    }
    if (this.chain.length > 1) {
      g.lineCap = g.lineJoin = 'round';
      g.beginPath(); const from = i => this.chain.includes(this.chain[i].par) ? this.chain[i].par : this.chain[i - 1];   // 每一段從它接上的那顆畫過來，反向接出去會分岔
      for (let i = 1; i < this.chain.length; i++) { const a = from(i), b = this.chain[i]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
      const len = this.chain.length, fat = 1 + Math.min(.45, len * .03) + Math.sin(c * 18) * .05;   // 越連越粗、會脈動
      g.globalAlpha = .22; g.strokeStyle = tone; g.lineWidth = 27 * fat; g.stroke(); g.globalAlpha = .5; g.lineWidth = 19 * fat; g.stroke(); g.globalAlpha = 1; g.lineWidth = 12 * fat; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 5.5 * fat; g.stroke();
      if (len >= 7) {   // 7 顆以上開始放電，每秒換 24 次形狀
        const z = c * 24 | 0; g.beginPath(); for (let i = 1; i < len; i++) { const a = from(i), b = this.chain[i], dx = b.x - a.x, dy = b.y - a.y; g.moveTo(a.x, a.y); for (let k = 1; k < 4; k++) { const o = Math.sin(z * 7.3 + i * 5 + k * 11) * .17; g.lineTo(a.x + dx * k / 4 - dy * o, a.y + dy * k / 4 + dx * o); } g.lineTo(b.x, b.y); }
        g.strokeStyle = tone; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
      }
      for (let i = 1; i < len; i++) { const a = from(i), b = this.chain[i], f = (c * 3 + i * .37) % 1, r = 10; g.drawImage(this.glowW, a.x + (b.x - a.x) * f - r, a.y + (b.y - a.y) * f - r, r * 2, r * 2); }   // 沿線流動的光
      const last = this.tip && this.chain.includes(this.tip) ? this.tip : this.chain[this.chain.length - 1], n = this.chain.reduce((a, h) => a + (h.big ? 5 : 1), 0);
      this.badge(g, last.x + last.r * .7, last.y - last.r * .8, String(n));
    }
    // 特效
    for (const f of this.fx) this.drawFx(g, f, c);
    if (this.cnt && c - this.cnt.t < .4) { const q = this.cnt, t = c - q.t, z = Math.min(64, 34 + q.n * 1.6) * (1 + .5 * Math.max(0, 1 - t / .09)); g.globalAlpha = Math.min(1, (.4 - t) * 8); this.num(g, String(q.n), Math.max(40, Math.min(W - 40, q.x)), Math.max(40, q.y - 34), z, q.n >= 10 ? '#ffd23f' : '#fff', q.n >= 10 ? '#a02c00' : '#1c5a3a'); g.globalAlpha = 1; }
    for (const s of this.texts) {
      const p = (c - s.t) / 1.1, pop = p < .15 ? .6 + p / .15 * .5 : 1.1 - Math.min(.1, (p - .15));
      g.save(); g.translate(s.x, s.y - p * 40); g.scale(pop * s.size, pop * s.size);
      g.globalAlpha = p > .75 ? (1 - p) / .25 : 1;
      g.font = '700 24px "Fredoka","Huninn","Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = 'rgba(20,40,30,.9)'; g.lineJoin = 'round'; g.strokeText(s.s, 0, 0);
      g.fillStyle = s.color; g.fillText(s.s, 0, 0); g.restore();
    }
    // 往上飄的光點：只在 Fever 時出現（平常省電）
    if (this.fever > 0) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const t = (c * .12 + i / 16) % 1, x = (i * 97 % W) + Math.sin(c + i) * 14, y = H - t * (H + 40); g.globalAlpha = Math.sin(t * Math.PI) * .55; g.fillStyle = `hsl(${(i * 40 + c * 120) % 360},100%,75%)`; g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, 6.29); g.fill(); }
      g.restore();
    }
    // 最後 10 秒：四周紅光跟著心跳閃，越接近結束越紅
    if (this.phase === 'play' && this.time <= 10 && this.time > 0) {
      const a = (.28 + (10 - this.time) * .04) * (.5 + .5 * (this.danger || 0)), vg = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .72);
      vg.addColorStop(0, 'rgba(255,0,40,0)'); vg.addColorStop(1, `rgba(255,20,50,${Math.min(.75, a)})`); g.fillStyle = vg; g.fillRect(-20, -20, W + 40, H + 40);
    }
    if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * .38})`; g.fillRect(-20, -20, W + 40, H + 40); }
  }
  num(g, t, x, y, size, fill, stroke) { g.font = `700 ${size}px "Fredoka","Huninn",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = stroke; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); }
  /** 吳冠賢：相鄰、可以連的頭之間拉著細紅線 */
  threads(g, c) {
    const l = this.liveHeads(), k = Math.min(1, (this.until.wild - c) * 2); g.strokeStyle = '#e0203a'; g.lineWidth = 2.5; g.globalAlpha = .55 * k; g.beginPath();
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * 1.12; if (dx * dx + dy * dy > m * m) continue; const s = Math.sin(c * 5 + a.id) * 7; g.moveTo(a.x, a.y); g.quadraticCurveTo((a.x + b.x) / 2 - dy / 9 + s, (a.y + b.y) / 2 + dx / 9 + s, b.x, b.y); }
    g.stroke(); g.globalAlpha = 1; this.num(g, (this.until.wild - c).toFixed(1), W / 2, 46, 40, '#ffe0e0', '#a01024');
  }
  drawHead(g, h, rx, ry) {
    const img = this.faces[h.t];
    g.save(); g.translate(h.x, h.y);
    g.rotate(h.a || 0);
    const f = img?.ring ? 1.07 : img?.plush ? 1.02 : 1;   // 畫的大小≈碰撞圓，頭跟頭貼著不疊進去（Machi：正版不會疊太多）
    if (img) g.drawImage(img, -rx * f, -ry * f, rx * 2 * f, ry * 2 * f);
    else { g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.29); g.fill(); }
    if (this.clock < this.until.gray && h.kind === 'head') {   // 怪物的去色光線：顏色（含外框色）全拿掉
      g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.beginPath(); g.ellipse(0, 0, rx * f * 1.04, ry * f * 1.04, 0, 0, 6.29); g.fill(); g.globalCompositeOperation = 'source-over'; }
    if (h.seal) {   // 怪物的封印：灰一層＋紅色印章，旁邊有消除就解開
      g.fillStyle = 'rgba(70,70,80,.45)'; g.beginPath(); g.arc(0, 0, rx * .98, 0, 6.29); g.fill();
      g.rotate(-.25); g.strokeStyle = '#e0303a'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, rx * .62, 0, 6.29); g.stroke();
      g.fillStyle = 'rgba(255,240,240,.85)'; g.beginPath(); g.arc(0, 0, rx * .56, 0, 6.29); g.fill();
      g.fillStyle = '#e0303a'; g.font = `900 ${Math.round(rx * .66)}px "Huninn","Noto Sans TC",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('封', 0, 2); g.rotate(.25);
    }
    if (h.mk || h.ice || h.seed) drawMark(g, this, h, rx, ry);
    if (h.sticker) {
      g.rotate(.2); g.fillStyle = '#ffe066'; g.strokeStyle = '#c99a00'; g.lineWidth = 2;
      const s = rx * .55; g.beginPath(); g.roundRect(rx * .25, -ry * .95, s, s, 4); g.fill(); g.stroke();
      g.fillStyle = '#6b4a00'; g.font = `900 ${Math.round(s * .5)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×' + h.sticker, rx * .25 + s / 2, -ry * .95 + s / 2);
    }
    if (h.big) {   // 大頭：右上金色「×5」立體徽章（不跟頭一起轉）
      g.rotate(-(h.a || 0)); const bx = rx * .62, by = -ry * .72, br = 15;
      g.fillStyle = '#8a5300'; g.beginPath(); g.arc(bx, by + 3, br, 0, 6.29); g.fill();
      const bg = g.createRadialGradient(bx - 4, by - 6, 2, bx, by, br); bg.addColorStop(0, '#fff7c0'); bg.addColorStop(.5, '#ffd23f'); bg.addColorStop(1, '#f59e0b');
      g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, 6.29); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
      g.font = '700 15px "Fredoka",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#8a5300'; g.strokeText('×5', bx, by + 1); g.fillStyle = '#fff'; g.fillText('×5', bx, by + 1);
    }
    g.restore();
  }
  /** 立體泡泡：球體漸層＋外圈發光＋彩虹反光＋下方倒影，字是立體字；會軟軟地抖 */
  drawBubble(g, h, r, c) {
    const pal = { small: ['#e6f7ff', '#7fd0ff', '#2f8de0'], big: ['#efe6ff', '#a98bff', '#5b3fd6'], star: ['#fff8d0', '#ffd23f', '#e07b00'], time2: ['#e6fff0', '#5fe08a', '#138a48'], hot: ['#ffe8e8', '#ff8f9f', '#d02040'], time: ['#e6fff0', '#5fe08a', '#138a48'] }[h.size] || ['#e6f7ff', '#7fd0ff', '#2f8de0'];
    const wob = Math.sin(c * 5 + h.id) * .04;
    g.save(); g.translate(h.x, h.y + Math.sin(c * 3 + h.id) * 2); g.scale(1 + wob, 1 - wob);
    const og = g.createRadialGradient(0, 0, r * .85, 0, 0, r * 1.3); og.addColorStop(0, pal[1] + 'aa'); og.addColorStop(1, pal[1] + '00');
    g.fillStyle = og; g.beginPath(); g.arc(0, 0, r * 1.3, 0, 6.29); g.fill();
    const gr = g.createRadialGradient(-r * .35, -r * .4, r * .08, 0, 0, r);
    gr.addColorStop(0, pal[0]); gr.addColorStop(.55, pal[1]); gr.addColorStop(1, pal[2]);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    if (g.createConicGradient) {   // 慢慢轉的彩虹反光
      const cg = g.createConicGradient(c * 1.5, 0, 0); ['#ff7ab633', '#ffd16633', '#8ff0b033', '#6fd3ff33', '#c99bff33', '#ff7ab633'].forEach((col, i) => cg.addColorStop(i / 5, col));
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r * .96, 0, 6.29); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-r * .38, -r * .45, r * .26, r * .14, -.6, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(-r * .62, -r * .12, r * .07, 0, 6.29); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r * .8, .5, 1.6); g.stroke();
    if (h.size === 'time') {   // 時鐘面
      g.fillStyle = '#ffffffe6'; g.beginPath(); g.arc(0, 2, r * .5, 0, 6.29); g.fill(); g.strokeStyle = '#138a48'; g.lineWidth = 3; g.stroke();
      g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 2 - r * .32); g.moveTo(0, 2); const a = c * 3; g.lineTo(Math.cos(a) * r * .26, 2 + Math.sin(a) * r * .26); g.stroke();
      g.font = `700 ${Math.round(r * .42)}px "Fredoka",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#0d4a28'; g.strokeText('+3', 0, r * .78); g.fillStyle = '#fff'; g.fillText('+3', 0, r * .78);
    } else if (h.size === 'small' || h.size === 'big' || h.size === 'star') {
      const t = h.size === 'star' ? '★' : h.size === 'big' ? '大' : '泡';
      g.font = `700 ${Math.round(r * .7)}px "Fredoka","Huninn",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = pal[2]; g.strokeText(t, 0, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillText(t, 0, 6);
      g.fillStyle = '#fff'; g.fillText(t, 0, 3);
    }
    g.restore();
  }
  /** 盤面裡的怪物：玩偶圖會上下彈、走路左右晃，被打到閃白；出招前紅光、防護罩、暈眩星星、頭上小血條 */
  drawMon(g, c) {
    const m = this.mon; if (!m || m.dead) return;
    const r = m.r, img = this.monImg, hit = c - (m.hitT || -9), rushing = c < m.rushT;
    const bob = Math.sin(c * 4) * 3, wob = Math.sin(c * 9) * (Math.hypot(m.vx, m.vy) > 20 ? .08 : .02);
    g.save(); g.translate(m.x, m.y);
    g.fillStyle = 'rgba(10,30,20,.28)'; g.beginPath(); g.ellipse(0, r * .9, r * .8, r * .22, 0, 0, 6.29); g.fill();
    const warn = m.t / m.gap > .78 && c >= m.stun && c >= this.until.freeze;
    if (warn || rushing) { const a = .35 + .3 * Math.sin(c * 20); g.globalAlpha = a; g.drawImage(this.glowG, -r * 1.7, -r * 1.7, r * 3.4, r * 3.4); g.globalAlpha = 1;
      g.strokeStyle = `rgba(255,60,80,${a + .2})`; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r * 1.08, 0, 6.29); g.stroke(); }
    g.save(); g.translate(0, bob); g.rotate(wob + (rushing ? Math.sin(c * 30) * .12 : 0));
    const sq = hit < .15 ? 1 - Math.sin(hit / .15 * Math.PI) * .12 : 1; g.scale(m.face * (2 - sq), sq);
    const S = r * 2.3;
    if (img?.complete && img.naturalWidth) g.drawImage(img, -S / 2, -S / 2, S, S);
    else { g.fillStyle = m.color; g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill(); }
    if (hit < .12) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - hit / .12) * .7; if (img?.complete) g.drawImage(img, -S / 2, -S / 2, S, S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.restore();
    if (c < m.inv) { const a = .5 + .3 * Math.sin(c * 14); g.globalAlpha = a; g.strokeStyle = '#ffe066'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, r * 1.2, 0, 6.29); g.stroke(); g.fillStyle = 'rgba(255,224,102,.22)'; g.fill(); g.globalAlpha = 1;
      g.font = '900 18px "Huninn","Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#6b3f00'; g.strokeText('無敵', 0, r * 1.45); g.fillStyle = '#ffe066'; g.fillText('無敵', 0, r * 1.45); }
    if (m.boss) this.crown(g, 0, -r * 1.62 - 8, m.boss === 'big' ? 1.15 : .85, m.boss === 'big' ? '#ffd23f' : '#d8e2ea', m.rage);
    if (c < m.shield) { g.globalAlpha = .55 + .2 * Math.sin(c * 8); g.strokeStyle = '#8fe0ff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r * 1.15, 0, 6.29); g.stroke(); g.fillStyle = 'rgba(143,224,255,.18)'; g.fill(); g.globalAlpha = 1; }
    if (c < m.stun) for (let i = 0; i < 3; i++) { const a = c * 4 + i * 2.09; this.star(g, Math.cos(a) * r * .7, -r * 1.05 + Math.sin(a) * 8, 8, '#fff3a0'); }
    // 頭上小血條
    const w = r * 1.6, p = m.hp / m.maxHp; g.fillStyle = 'rgba(20,10,30,.75)'; g.beginPath(); g.roundRect(-w / 2 - 3, -r * 1.32 - 3, w + 6, 14, 7); g.fill();
    g.fillStyle = p > .3 ? '#ff4f6d' : '#ffb020'; g.beginPath(); g.roundRect(-w / 2, -r * 1.32, w * p, 8, 4); g.fill();
    g.restore();
  }
  /** 魔王頭上的皇冠（大魔王金色、中魔王銀色），暴怒時發紅光 */
  crown(g, x, y, s, color, rage) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (rage) { g.shadowColor = '#ff3050'; g.shadowBlur = 14; }
    g.fillStyle = color; g.strokeStyle = '#2a1a2e'; g.lineWidth = 3.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-22, 10); g.lineTo(-24, -8); g.lineTo(-11, 2); g.lineTo(0, -14); g.lineTo(11, 2); g.lineTo(24, -8); g.lineTo(22, 10); g.closePath(); g.fill(); g.stroke();
    g.shadowBlur = 0; g.fillStyle = '#ff4f6d'; for (const px of [-12, 0, 12]) { g.beginPath(); g.arc(px, 4, 3, 0, 6.29); g.fill(); }
    g.restore();
  }
  star(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
  /** 怪物丟下來的廢紙團：揉皺的紙球，不能連，旁邊有消除才清得掉 */
  drawJunk(g, h, r) {
    g.save(); g.translate(h.x, h.y); g.rotate(h.a || 0);
    const pts = 11; g.beginPath();
    for (let i = 0; i < pts; i++) { const a = i / pts * 6.283, rr = r * (.86 + ((h.id * 7 + i * 13) % 5) * .045); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); const gr = g.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c9cfd6');
    g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = '#5b6470'; g.stroke();
    g.strokeStyle = '#8a939e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * .5, -r * .1); g.lineTo(-r * .05, r * .15); g.lineTo(r * .4, -r * .25); g.moveTo(-r * .2, -r * .55); g.lineTo(r * .05, -r * .2); g.moveTo(-r * .35, r * .5); g.lineTo(r * .3, r * .35); g.stroke();
    g.strokeStyle = '#e05a5a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(r * .1, r * .05); g.lineTo(r * .45, r * .3); g.stroke();
    g.restore();
  }
  badge(g, x, y, s) {
    g.save(); g.translate(x, y); g.fillStyle = '#ff6fa8'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 15, 0, 6.29); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '900 16px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 1); g.restore();
  }
  drawFx(g, f, c) {
    const p = (c - f.t) / (f.life || .6);
    g.save();
    if (f.type === 'lamp' || c < f.t) { g.restore(); return; }
    if (f.type === 'hit') { const m = f.mon && this.mon && !this.mon.dead ? this.mon : f; g.globalAlpha = p < .4 ? 1 : (1 - p) / .6; drawHit(g, f.color, (c - f.t) * f.fps | 0, m.x, m.y, f.r, f.rot); }
    else if (f.type === 'streak') { const e = 1 - (1 - p) ** 2.4, d = f.life * .55, x = f.x + f.vx * d * e, y = f.y + f.vy * d * e, l = (1 - p) * .16; g.lineCap = 'round'; g.globalAlpha = Math.min(1, (1 - p) * 2); g.strokeStyle = f.color; g.lineWidth = f.r * (1 - p * .6); g.beginPath(); g.moveTo(x - f.vx * l, y - f.vy * l); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth *= .5; g.beginPath(); g.moveTo(x - f.vx * l * .4, y - f.vy * l * .4); g.lineTo(x, y); g.stroke(); }
    else if (f.type === 'dot') { const tt = c - f.t; g.globalAlpha = 1 - p; g.fillStyle = f.color; g.beginPath(); g.arc(f.x + f.vx * tt, f.y + f.vy * tt + 300 * tt * tt, f.r * (1 - p * .5), 0, 6.29); g.fill(); }
    else if (f.type === 'ghost' && !f.quick) {
      const h = f.h, a = Math.min(1, p / .28), b = Math.max(0, Math.min(1, (p - .28) / .3)), e = Math.max(0, (p - .58) / .42), k = 1 - Math.pow(1 - e, 2);
      const sx = e ? 1 + k * .55 : b ? 1.3 - b * .45 : 1 + a * .3, sy = e ? 1 + k * .55 : b ? .66 + b * .56 : 1 - a * .34, y = h.y + h.r * .3 * a * (1 - b) - h.r * .55 * Math.sin(b * 1.57);
      g.globalAlpha = 1 - e * e; this.drawHead(g, { ...h, y, a: (h.a || 0) * (1 - b) }, h.r * sx, h.r * sy);
      if (e) { const im = this.popRing ||= glow('#ffffff'), r = h.r * (1.1 + k); g.globalAlpha = Math.sin(e * 3.14) * .6; g.drawImage(im, h.x - r, y - r, r * 2, r * 2); }
    }
    else if (f.type === 'ghost') { const h = f.h, s = 1 + p * .5; g.globalAlpha = 1 - p; if (h.kind === 'bubble') this.drawBubble(g, h, h.r * s, c); else if (h.kind === 'junk') this.drawJunk(g, h, h.r * s); else this.drawHead(g, h, h.r * s, h.r * s); }
    else if (f.type === 'ring') { g.globalAlpha = 1 - p; g.strokeStyle = f.color; g.lineWidth = 10 * (1 - p) + 2; g.beginPath(); g.arc(f.x, f.y, f.r * (.4 + (1 - (1 - p) ** 2.5) * .7), 0, 6.29); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth *= .35; g.stroke(); }
    else if (f.type === 'pop') { const im = this.popRing ||= glow('#ffffff'), r = f.r * (.8 + p * 1.1); g.globalAlpha = (1 - p) * .85; g.drawImage(im, f.x - r, f.y - r, r * 2, r * 2); g.strokeStyle = f.color; g.lineWidth = 7 * (1 - p); g.beginPath(); g.arc(f.x, f.y, r, 0, 6.29); g.stroke(); }
    else if (f.type === 'bit') { const im = bit(f.k), tt = c - f.t; if (im) { g.globalAlpha = Math.min(1, (1 - p) * 2); g.translate(f.x + f.vx * tt, f.y + f.vy * tt + (f.k === 'steam' || f.k === 'fire' ? -200 : 420) * tt * tt); g.rotate(f.rot + f.w * tt); const r = f.r * (f.k === 'steam' ? 1 + p : 1 - p * .3); g.drawImage(im, -r, -r, r * 2, r * 2); } }
    else if (f.type === 'zap') { g.globalAlpha = 1 - p; g.lineCap = 'round'; for (const [col, w] of [['#ff5a5a', 9], ['#ffe066', 5], ['#fff', 2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(f.x, f.y); for (let i = 1; i < 4; i++) { const q = i / 4, o = Math.sin(i * 9 + (c * 40 | 0) * 2.3) * 13; g.lineTo(f.x + (f.x2 - f.x) * q + o, f.y + (f.y2 - f.y) * q - o); } g.lineTo(f.x2, f.y2); g.stroke(); } }
    else if (f.type === 'bloom') drawBloom(g, f, p);
    else if (f.type === 'drop') { const tt = c - f.t; g.globalAlpha = 1 - p; g.fillStyle = f.color; g.beginPath(); g.arc(f.x + f.vx * tt, f.y + f.vy * tt + 400 * tt * tt, f.r * (1 - p * .6), 0, 6.29); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    else if (f.type === 'star') {
      const tt = c - f.t; g.globalAlpha = 1 - p; g.translate(f.x + f.vx * tt, f.y + f.vy * tt + 260 * tt * tt); g.rotate(f.rot + tt * 6); g.fillStyle = '#fff6b0';
      const r = f.r * (1 - p * .4); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill();
    }
    else if (f.type === 'shot') {   // 打怪的光點：從消除的位置飛向上方的怪物
      if (c < f.t) { g.restore(); return; }
      const mx = this.mon && !this.mon.dead ? this.mon.x : W / 2, my = this.mon && !this.mon.dead ? this.mon.y : -30;
      const e = Math.min(1, p), q = e * e, x = f.x + (mx - f.x) * q + Math.sin(e * 3.14) * (f.x < mx ? -40 : 40), y = f.y + (my - f.y) * q;
      const im = f.color ? glow(f.color) : this.glowG;   // 彗星：後面拖五段越來越小的光
      for (let i = 5; i >= 0; i--) { const b = Math.max(0, e - i * .045), u = b * b, r = i ? 19 - i * 2.4 : 10; g.globalAlpha = 1 - i * .15; g.drawImage(i ? im : this.glowW, f.x + (mx - f.x) * u + Math.sin(b * 3.14) * (f.x < mx ? -40 : 40) - r, f.y + (my - f.y) * u - r, r * 2, r * 2); }
    }
    else if (f.type === 'monDie') {   // 怪物被打倒：轉圈縮小消失
      const img = this.monImg, S = f.r * 2.3 * (1 + p * .4) * (1 - p * p); g.globalAlpha = 1 - p; g.translate(f.x, f.y - p * 60); g.rotate(p * 7);
      if (img?.complete && img.naturalWidth) g.drawImage(img, -S / 2, -S / 2, S, S);
    }
    g.restore();
  }
}
