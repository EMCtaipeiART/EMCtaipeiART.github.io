// 戳戳樂的規則（不碰畫面，fair-test.mjs 直接測這份）。寵物連連看的玩法改成三個一組：
// 三格一樣、而且連得起來（每段最多轉兩個彎、只能走空格或板子外圍）就消掉。有些格子還蓋著紙，要先戳開。
export const COLS = 7, ROWS = 9, TIME = 75;
export const KINDS = ['top', 'marble', 'soda', 'candy', 'propel', 'fan', 'ingot', 'cracker', 'sheep', 'robot', 'duck', 'peach'];
/* 每一板：種類數、蓋紙格數、消掉後格子往哪補、每組加幾秒 */
export const LEVELS = [
  { kinds: 7, paper: 14, fall: null, add: 2.8 }, { kinds: 8, paper: 20, fall: 'down', add: 2.4, say: '格子會往下掉' }, { kinds: 9, paper: 24, fall: 'left', add: 2, say: '格子會往左靠' },
  { kinds: 10, paper: 28, fall: 'up', add: 1.7, say: '格子會往上飄' }, { kinds: 11, paper: 32, fall: 'right', add: 1.4, say: '格子會往右靠' }, { kinds: 12, paper: 36, fall: 'down', add: 1.1, say: '全部種類都來了' },
];
const at = (x, y) => y * COLS + x, DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function createPoke(rand = Math.random) {
  const g = { t: TIME, time: 0, score: 0, level: 0, cells: [], sel: [], links: [], combo: 0, best: 0, since: 9, idle: 0, over: false, ev: [], left: 0, stat: { sets: 0, boards: 0, pokes: 0, mix: 0 } };
  const emit = (k, o) => g.ev.push({ k, ...o }), rule = () => LEVELS[Math.min(g.level, LEVELS.length - 1)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  g.rule = rule;
  const empty = (x, y) => x < -1 || y < -1 || x > COLS || y > ROWS ? false : x < 0 || y < 0 || x >= COLS || y >= ROWS || !g.cells[at(x, y)];
  /** 兩格之間轉彎最少的路（最多兩個彎），回傳轉折點座標；連不起來回傳 null */
  g.path = (a, b) => {
    if (a === b) return null; const ax = a % COLS, ay = Math.floor(a / COLS), bx = b % COLS, by = Math.floor(b / COLS), seen = new Map(), key = (x, y) => (y + 1) * 16 + x + 1; let edge = [{ x: ax, y: ay, from: null, d: -1 }];
    for (let turn = 0; turn < 3; turn++) {
      const next = [], hits = [];
      for (const n of edge) for (let d = 0; d < 4; d++) { if (n.d >= 0 && (d === n.d || d === (n.d + 2) % 4)) continue; let x = n.x, y = n.y; for (;;) { x += DIR[d][0]; y += DIR[d][1]; if (x === bx && y === by) { hits.push({ n, len: 0 }); break; } if (!empty(x, y)) break; const k = key(x, y) * 2 + d % 2; if (!seen.has(k)) { seen.set(k, turn); next.push({ x, y, from: n, d }); } } }
      if (hits.length) { let best = null; for (const h of hits) { const p = [[bx, by]]; let len = 0; for (let n = h.n; n; n = n.from) { const q = p.at(-1); len += Math.abs(q[0] - n.x) + Math.abs(q[1] - n.y); p.push([n.x, n.y]); } if (!best || len < best.len) best = { p: p.reverse(), len }; } return best.p; }
      edge = next;
    }
    return null;
  };
  /** 找一組能消的三格；open 只看已經戳開的 */
  g.find = open => {
    const by = {}; g.cells.forEach((c, i) => { if (c && !(open && c.paper)) (by[c.k] ||= []).push(i); });
    for (const list of Object.values(by)) if (list.length >= 3) for (const m of list) { const near = []; for (const o of list) if (o !== m && g.path(m, o)) { near.push(o); if (near.length === 2) return [near[0], m, near[1]]; } }
    return null;
  };
  /** 沒得消就把剩下的內容重新排過（紙留在原位） */
  function mix(quiet) { const idx = g.cells.map((c, i) => c ? i : -1).filter(i => i >= 0); for (let n = 0; n < 60; n++) { const ks = shuffle(idx.map(i => g.cells[i].k)); idx.forEach((i, j) => { g.cells[i].k = ks[j]; }); if (g.find()) break; } if (!quiet) { g.stat.mix++; emit('mix', {}); } }
  function deal() {
    const r = rule(), sets = COLS * ROWS / 3, ks = [], pool = shuffle(KINDS.slice()).slice(0, r.kinds); for (let i = 0; i < sets; i++) for (let j = 0; j < 3; j++) ks.push(pool[i % pool.length]); shuffle(ks);
    const paper = new Set(shuffle(ks.map((_, i) => i)).slice(0, r.paper)); g.cells = ks.map((k, i) => ({ id: g.level * 100 + i, k, paper: paper.has(i) ? 1 + Math.floor(rand() * 3) : 0 })); g.left = ks.length; g.sel = []; g.links = []; if (!g.find()) mix(true); emit('board', { n: g.level + 1, say: r.say });
  }
  function settle() {
    const f = rule().fall; if (!f) return; const v = f === 'down' || f === 'up', A = v ? COLS : ROWS, B = v ? ROWS : COLS;
    for (let a = 0; a < A; a++) { const id = b => v ? at(a, b) : at(b, a); let line = []; for (let b = 0; b < B; b++) if (g.cells[id(b)]) line.push(g.cells[id(b)]); const pad = Array(B - line.length).fill(null); line = f === 'down' || f === 'right' ? [...pad, ...line] : [...line, ...pad]; for (let b = 0; b < B; b++) g.cells[id(b)] = line[b]; }
  }
  g.tap = i => {
    const c = g.cells[i]; if (g.over || !c) return; g.idle = 0;
    if (c.paper) { c.paper = 0; g.score += 10; g.stat.pokes++; emit('poke', { i, k: c.k }); if (!g.sel.length || g.cells[g.sel[0]].k !== c.k || !g.sel.some(s => g.path(s, i))) return; }
    if (g.sel.includes(i)) { g.sel = []; g.links = []; emit('drop', {}); return; }
    if (!g.sel.length || g.cells[g.sel[0]].k !== c.k) { g.sel = [i]; g.links = []; emit('pick', { i, n: 1 }); return; }
    const p = g.sel.map(s => g.path(s, i)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
    if (!p) { emit('no', { i, a: g.sel.slice() }); g.sel = [i]; g.links = []; return; }
    g.sel.push(i); g.links.push(p); if (g.sel.length < 3) { emit('pick', { i, n: g.sel.length }); return; }
    const r = rule(), list = g.sel; g.combo = g.since < 4.5 ? g.combo + 1 : 1; g.best = Math.max(g.best, g.combo); g.since = 0; g.stat.sets++;
    const add = Math.round((c.k === 'ingot' ? 300 : 100) * (1 + Math.min(10, g.combo - 1) * .15) * (1 + g.level * .15) / 10) * 10, more = r.add + (c.k === 'sheep' ? 4 : 0); g.score += add; g.t = Math.min(TIME, g.t + more);
    emit('set', { list, kind: c.k, links: g.links, v: add, combo: g.combo, more }); for (const s of list) g.cells[s] = null; g.left -= 3; g.sel = []; g.links = [];
    if (c.k === 'cracker') { const open = []; g.cells.forEach((q, j) => { if (q?.paper) { q.paper = 0; open.push(j); } }); if (open.length) { g.score += open.length * 10; emit('rip', { list: open }); } }
    if (!g.left) { const v = 1000 + g.level * 500; g.score += v; g.stat.boards++; g.t = Math.min(TIME, g.t + 8); emit('clear', { v }); g.level++; deal(); return; }
    settle(); if (!g.find()) mix();
  };
  g.update = dt => { if (g.over) return; g.time += dt; g.t -= dt * Math.max(1, .4 + g.time / 150); g.since += dt; g.idle += dt; if (g.t <= 0) { g.t = 0; g.over = true; emit('over', {}); } };
  deal(); return g;
}
export const pokeWord = s => s >= 25000 ? '柑仔店老闆請你別再來了' : s >= 12000 ? '整條街的戳戳樂都被你戳完' : s >= 5000 ? '眼力很好，獎品抱回家' : '多戳幾個就上手了';
