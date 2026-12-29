// 戳戳樂的規則（不碰畫面，fair-test.mjs 直接測這份）。寵物連連看的玩法：
// 兩格一樣、而且連得起來（最多轉兩個彎、只能走空格或板子外圍）就消掉。有些格子還蓋著紙，要先戳開。
// 一關一關往上，每五關來一次加分關：整板蓋著紙，一次翻兩個，一樣才消、不一樣就蓋回去；剩下的秒數接下來五關每關都加。
export const KINDS = ['top', 'marble', 'soda', 'candy', 'propel', 'fan', 'ingot', 'cracker', 'sheep', 'robot', 'duck', 'peach'];
export const EVERY = 5, FLIP = .75, REST = 1.1;
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const SIZE = [[4, 5], [5, 6], [6, 6], [6, 7], [6, 8], [7, 8], [7, 8], [7, 8], [7, 10], [7, 10], [8, 9]], FALL = [null, null, 'down', 'left', 'up', 'right'];
const WAY = { down: '格子會往下掉', left: '格子會往左靠', up: '格子會往上飄', right: '格子會往右靠' };
const BONUS = [[4, 3], [4, 4], [4, 5], [4, 6], [5, 6], [6, 6], [6, 7], [6, 8]];
/** 第 n 關（1 起）：板子多大、幾種、幾格蓋紙、往哪補、幾秒 */
export function levelOf(n) {
  const [cols, rows] = SIZE[Math.min(n, SIZE.length) - 1], cells = cols * rows, fall = FALL[(n - 1) % FALL.length];
  return { cols, rows, kinds: Math.min(KINDS.length, 5 + n), paper: Math.round(cells * Math.min(.8, .2 + n * .04)), fall, say: fall ? WAY[fall] : '', time: Math.round(8 + cells / 2 * Math.max(.5, 3.5 * .895 ** (n - 1))) };
}
/** 第 b 次加分關：板子越來越大，每一對分到的秒數越來越少 */
export function bonusOf(b) { const [cols, rows] = BONUS[Math.min(b, BONUS.length) - 1]; return { cols, rows, time: Math.round(cols * rows / 2 * Math.max(1.6, 6.4 - b * .6)) }; }

export function createPoke(rand = Math.random) {
  /* mode：board 一般關、offer 問要不要玩加分關、bonus 加分關、gain 結算秒數；wait 開場空檔，不扣秒也不能點 */
  const g = { mode: 'board', cols: 0, rows: 0, t: 0, full: 0, time: 0, score: 0, level: 1, bonus: 0, plus: 0, plusLeft: 0, cells: [], sel: [], back: 0, wait: 0, combo: 0, best: 0, since: 9, idle: 0, over: false, ev: [], left: 0, uid: 0, stat: { sets: 0, boards: 0, pokes: 0, mix: 0, bonus: 0, skip: 0 } };
  const emit = (k, o) => g.ev.push({ k, ...o });
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const empty = (x, y) => x < -1 || y < -1 || x > g.cols || y > g.rows ? false : x < 0 || y < 0 || x >= g.cols || y >= g.rows || !g.cells[y * g.cols + x];
  /** 兩格之間轉彎最少的路（最多兩個彎），回傳轉折點座標；連不起來回傳 null */
  g.path = (a, b) => {
    if (a === b) return null; const ax = a % g.cols, ay = Math.floor(a / g.cols), bx = b % g.cols, by = Math.floor(b / g.cols), seen = new Map(), key = (x, y) => (y + 1) * 16 + x + 1; let edge = [{ x: ax, y: ay, from: null, d: -1 }];
    for (let turn = 0; turn < 3; turn++) {
      const next = [], hits = [];
      for (const n of edge) for (let d = 0; d < 4; d++) { if (n.d >= 0 && (d === n.d || d === (n.d + 2) % 4)) continue; let x = n.x, y = n.y; for (;;) { x += DIR[d][0]; y += DIR[d][1]; if (x === bx && y === by) { hits.push({ n, len: 0 }); break; } if (!empty(x, y)) break; const k = key(x, y) * 2 + d % 2; if (!seen.has(k)) { seen.set(k, turn); next.push({ x, y, from: n, d }); } } }
      if (hits.length) { let best = null; for (const h of hits) { const p = [[bx, by]]; let len = 0; for (let n = h.n; n; n = n.from) { const q = p.at(-1); len += Math.abs(q[0] - n.x) + Math.abs(q[1] - n.y); p.push([n.x, n.y]); } if (!best || len < best.len) best = { p: p.reverse(), len }; } return best.p; }
      edge = next;
    }
    return null;
  };
  /** 找一對能消的；open 只看已經戳開的 */
  g.find = open => {
    const by = {}; g.cells.forEach((c, i) => { if (c && !(open && c.paper)) (by[c.k] ||= []).push(i); });
    for (const list of Object.values(by)) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) if (g.path(list[a], list[b])) return [list[a], list[b]];
    return null;
  };
  /** 沒得消就把剩下的內容重新排過（紙留在原位）；一直排不到就直接湊出一對 */
  function mix(quiet) {
    const idx = g.cells.map((c, i) => c ? i : -1).filter(i => i >= 0);
    for (let n = 0; n < 40 && !g.find(); n++) { const ks = shuffle(idx.map(i => g.cells[i].k)); idx.forEach((i, j) => { g.cells[i].k = ks[j]; }); }
    if (!g.find()) out: for (const a of idx) for (const b of idx) if (a !== b && g.path(a, b)) { const o = idx.find(i => i !== a && i !== b && g.cells[i].k === g.cells[a].k); [g.cells[o].k, g.cells[b].k] = [g.cells[b].k, g.cells[o].k]; break out; }
    if (!quiet) { g.stat.mix++; emit('mix', {}); }
  }
  function lay(r, kinds, paper) {
    const n = r.cols * r.rows, ks = [], pool = shuffle(KINDS.slice()).slice(0, kinds); for (let i = 0; i < n / 2; i++) ks.push(pool[i % pool.length], pool[i % pool.length]); shuffle(ks);
    const hide = new Set(shuffle(ks.map((_, i) => i)).slice(0, paper)); g.cols = r.cols; g.rows = r.rows; g.cells = ks.map((k, i) => ({ id: ++g.uid, k, paper: hide.has(i) ? 1 + Math.floor(rand() * 3) : 0 })); g.left = n; g.sel = []; g.back = 0; g.combo = 0; g.since = 9; g.idle = 0; g.wait = REST;
  }
  function deal() {
    const r = g.rule = levelOf(g.level); g.mode = 'board'; lay(r, r.kinds, r.paper); if (!g.find()) mix(true);
    const plus = g.plusLeft > 0 ? g.plus : 0; if (plus) g.plusLeft--; else g.plus = 0; g.t = g.full = r.time + plus; emit('board', { n: g.level, say: r.say, plus });
  }
  /** 加分關前問一次：玩或略過 */
  g.choose = yes => { if (g.mode !== 'offer') return; if (!yes) { g.stat.skip++; emit('skip', {}); next(); return; } const r = g.rule = bonusOf(g.bonus); g.mode = 'bonus'; lay(r, KINDS.length, r.cols * r.rows); g.t = g.full = r.time; emit('bonus', { n: g.bonus }); };
  /** 加分關打到一半也可以不玩了 */
  g.skip = () => { if (g.mode !== 'bonus') return; g.stat.skip++; emit('skip', {}); next(); };
  function next() { g.level++; deal(); }
  function settle() {
    const f = g.rule.fall; if (!f) return; const v = f === 'down' || f === 'up', A = v ? g.cols : g.rows, B = v ? g.rows : g.cols;
    for (let a = 0; a < A; a++) { const id = b => v ? b * g.cols + a : a * g.cols + b; let line = []; for (let b = 0; b < B; b++) if (g.cells[id(b)]) line.push(g.cells[id(b)]); const pad = Array(B - line.length).fill(null); line = f === 'down' || f === 'right' ? [...pad, ...line] : [...line, ...pad]; for (let b = 0; b < B; b++) g.cells[id(b)] = line[b]; }
  }
  const pay = (k, n) => { g.combo = g.since < 4.5 ? g.combo + 1 : 1; g.best = Math.max(g.best, g.combo); g.since = 0; g.stat.sets++; const v = Math.round((k === 'ingot' ? 60 : 20) * (1 + Math.min(10, g.combo - 1) * .05) * (1 + (n - 1) * .05)); g.score += v; return v; };
  const shut = () => { for (const i of g.sel) if (g.cells[i]) g.cells[i].paper = g.cells[i].was; emit('shut', { ids: g.sel.map(i => g.cells[i]?.id) }); g.sel = []; g.back = 0; };
  function flip(i) {
    if (g.back) shut(); const c = g.cells[i]; if (!c.paper) return; c.was = c.paper; c.paper = 0; g.stat.pokes++; g.sel.push(i); emit('poke', { i, id: c.id, k: c.k }); if (g.sel.length < 2) return;
    const list = g.sel; if (g.cells[list[0]].k !== c.k) { g.back = FLIP; g.combo = 0; emit('miss', { list }); return; }
    const v = pay('', g.level); g.sel = []; g.left -= 2; emit('set', { list, kind: c.k, links: [], v, combo: g.combo, more: 0 }); for (const s of list) g.cells[s] = null;
    if (g.left) return; const sec = Math.ceil(g.t), v2 = 100 * g.bonus; g.score += v2; g.stat.bonus++; g.plus = sec; g.plusLeft = EVERY; g.mode = 'gain'; g.wait = 2.4; emit('gain', { sec, v: v2 });
  }
  g.tap = i => {
    const c = g.cells[i]; if (g.over || g.wait > 0 || !c || g.mode === 'offer' || g.mode === 'gain') return; g.idle = 0; if (g.mode === 'bonus') { flip(i); return; }
    const a = g.sel[0]; if (c.paper) { c.paper = 0; g.score += 5; g.stat.pokes++; emit('poke', { i, id: c.id, k: c.k }); if (a === undefined || g.cells[a].k !== c.k || !g.path(a, i)) return; }
    if (a === i) { g.sel = []; emit('drop', {}); return; }
    if (a === undefined || g.cells[a].k !== c.k) { g.sel = [i]; emit('pick', { i, id: c.id }); return; }
    const p = g.path(a, i); if (!p) { emit('no', { i, a }); g.sel = [i]; return; }
    const v = pay(c.k, g.level), more = c.k === 'sheep' ? 3 : 0, list = [a, i]; g.t += more; emit('set', { list, kind: c.k, links: [p], v, combo: g.combo, more }); for (const s of list) g.cells[s] = null; g.left -= 2; g.sel = [];
    if (c.k === 'cracker') { const open = []; g.cells.forEach((q, j) => { if (q?.paper) { q.paper = 0; open.push(j); } }); if (open.length) { g.score += open.length * 5; emit('rip', { list: open }); } }
    if (!g.left) { const sec = Math.ceil(g.t), v = 50 + g.level * 10 + sec * 3; g.score += v; g.stat.boards++; emit('clear', { v, sec }); if (g.level % EVERY) next(); else { g.bonus++; g.mode = 'offer'; emit('offer', { n: g.bonus }); } return; }
    settle(); if (!g.find()) mix();
  };
  g.update = dt => {
    if (g.over || g.mode === 'offer') return; if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0 && g.mode === 'gain') next(); return; }
    g.time += dt; g.t -= dt; g.since += dt; g.idle += dt; if (g.back && (g.back -= dt) <= 0) shut();
    if (g.t <= 0) { g.t = 0; if (g.mode === 'bonus') { emit('fail', {}); next(); } else { g.over = true; emit('over', {}); } }
  };
  deal(); return g;
}
export const pokeWord = s => s >= 25000 ? '柑仔店老闆請你別再來了' : s >= 12000 ? '整條街的戳戳樂都被你戳完' : s >= 5000 ? '眼力很好，獎品抱回家' : '多戳幾個就上手了';
