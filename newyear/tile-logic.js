// 麻將消消樂的規則：不碰畫面，node 也能跑（tile-test.mjs）。
// 牌一層層疊著，沒被壓住的才能拿；拿到下面七格牌架，三張一樣就「碰」掉。全部消完＝胡牌，比誰用時最短。
// 每天一副：同一天的種子發出同一副牌，全公司同題。發牌是「從胡牌倒著擺回去」，所以每一副一定解得開。
export const KINDS = ['zhong', 'fa', 'bai', 'dong', 'xi', 'w1', 'w5', 'w9', 'p1', 'p3', 'p5', 's1', 's3', 's6', 'sheep', 'ingot'];
export const RACK = 7, TILES = 99, TOOLS = ['undo', 'out', 'mix'], FINE = 10;          // 每用一次道具，時間加 10 秒
export const COLS = 7, ROWS = 7;                                                      // 位置用半格：x 0～12、y 0～12

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const seedOf = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const shuffle = (list, r) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
const over = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;

/* 擺位：左右對稱的幾種堆法，一層比一層小，上層錯開半格 */
const SHAPES = [
  (x, y) => Math.abs(x) + Math.abs(y) <= 7.2, (x, y) => Math.max(Math.abs(x), Math.abs(y)) <= 5, (x, y) => x * x + y * y <= 31,
  (x, y) => Math.abs(x) > 1.4 || Math.abs(y) < 3, (x, y) => Math.abs(y) > 1.4 || Math.abs(x) < 3, (x, y) => (Math.abs(x) + Math.abs(y)) % 4 < 3,
];
function layout(r) {
  const spots = []; let left = TILES;
  for (let z = 0; left > 0 && z < 12; z++) {
    const odd = z % 2, wide = Math.max(3, 6 - Math.floor(z * .55)), shape = SHAPES[Math.floor(r() * SHAPES.length)], cells = [];
    for (let y = odd; y <= 12; y += 2) for (let x = odd; x <= 6; x += 2) {
      const dx = x - 6, dy = y - 6; if (Math.abs(dx) > wide || Math.abs(dy) > wide + 1 || !shape(dx, dy)) continue;
      if (z && !spots.some(s => s.z === z - 1 && over(s, { x, y }))) continue; if (r() < .1) continue; cells.push({ x, y });
    }
    shuffle(cells, r); let room = Math.min(left, z ? 22 - z : 27);
    for (const q of cells) { const two = q.x !== 6; if (room < (two ? 2 : 1)) continue; spots.push({ ...q, z }); if (two) spots.push({ x: 12 - q.x, y: q.y, z }); room -= two ? 2 : 1; left -= two ? 2 : 1; }
  }
  return left ? null : spots;
}
const lids = tiles => tiles.map((a, i) => tiles.flatMap((b, j) => j !== i && b.z > a.z && over(a, b) ? [j] : []));

/* 發牌：照一條拿得完的順序走一遍，手上最多同時留 5 種沒湊齊的牌；手上六張時一定有一對，只能拿來湊成三張 */
export function deal(seed) {
  const r = rng(seed); let tiles = null; while (!tiles) tiles = layout(r); const up = lids(tiles), gone = tiles.map(() => false), kinds = shuffle([...KINDS], r).slice(0, 14), order = [];
  const bag = shuffle(Array.from({ length: TILES / 3 }, (_, i) => kinds[i % kinds.length]), r); let hand = [];
  for (let n = 0; n < TILES; n++) {
    const free = tiles.map((_, i) => i).filter(i => !gone[i] && up[i].every(j => gone[j])), i = free[Math.floor(r() * free.length)];
    const held = hand.reduce((s, h) => s + h.n, 0), can = held < RACK - 1 && hand.length < 5 && bag.length > 0; let h;
    if (can && (!hand.length || r() < .62)) { const at = bag.findIndex(k => !hand.some(q => q.k === k)); if (at >= 0) { h = { k: bag.splice(at, 1)[0], n: 0 }; hand.push(h); } }
    if (!h) { const c = held === RACK - 1 ? hand.filter(q => q.n === 2) : hand; h = c[Math.floor(r() * c.length)]; } h.n++; tiles[i].k = h.k; gone[i] = true; order.push(i); if (h.n === 3) hand = hand.filter(q => q !== h);
  }
  return { tiles: tiles.map((t, id) => ({ id, ...t })), order };
}

/* 難度要每天差不多：試幾副，挑「一般人」勝率最接近目標的。種子一樣，每支手機算出來都一樣 */
const AIM = .6;
export function daily(day) {
  let best = null; for (let n = 0; n < 10; n++) { const seed = seedOf(`${day}#${n}`), d = deal(seed); let won = 0; for (let i = 0; i < 44; i++) if (autoplay(d.tiles, rng(seed + i * 7919 + 1), 1).won) won++; const off = Math.abs(won / 44 - AIM); if (!best || off < best.off - 1e-9) best = { ...d, seed, off, ease: won / 44 }; if (off < .05) break; }
  return best;
}
/* 模擬玩家：level 0 亂拿、1 一般（會湊對、偶爾看走眼）、2 高手（會想拿了之後翻出什麼） */
export function autoplay(tiles, r, level) {
  const up = lids(tiles), down = tiles.map(() => []), cover = up.map(u => u.length), rack = {}, gone = tiles.map(() => false); up.forEach((u, i) => u.forEach(j => down[j].push(i))); let held = 0, steps = 0;
  for (let n = tiles.length; n > 0; n--) {
    const free = []; for (let i = 0; i < tiles.length; i++) if (!gone[i] && !cover[i]) free.push(i); const seen = {}; for (const i of free) seen[tiles[i].k] = (seen[tiles[i].k] || 0) + 1; let pick = free[0], top = -1e9;
    for (const i of free) { const k = tiles[i].k, h = rack[k] || 0; let v = r(); if (level) { v = v * (level === 1 ? 1.5 : .3) + h * 3 + (h + seen[k] >= 3 ? 4 : 0) + (h === 2 ? 6 : 0) - (h ? 0 : held * .7); let opens = 0; for (const j of down[i]) if (cover[j] === 1) opens += level === 2 && (rack[tiles[j].k] || 0) ? 2.2 : .8; v += opens * (level === 2 ? 1 : .5); if (level === 1 && r() < .12) v -= 6; } if (v > top) { top = v; pick = i; } }
    gone[pick] = true; steps++; for (const j of down[pick]) cover[j]--; const k = tiles[pick].k; rack[k] = (rack[k] || 0) + 1; held++; if (rack[k] === 3) { rack[k] = 0; held -= 3; } if (held >= RACK) return { won: false, steps };
  }
  return { won: true, steps };
}

/* ── 一局 ── t 是花掉的秒數（含道具加時） */
export function createTiles(dealt, rand = Math.random) {
  const g = { tiles: dealt.tiles.map(t => ({ ...t, at: 'board' })), rack: [], side: [], t: 0, fines: 0, left: dealt.tiles.length, tools: { undo: 1, out: 1, mix: 1 }, chain: 0, best: 0, sinceTri: 9, stuck: false, over: false, won: false, ev: [], last: null };
  const up = lids(g.tiles); const say = (k, o = {}) => g.ev.push({ k, ...o });
  g.free = id => { const t = g.tiles[id]; return t.at === 'side' || t.at === 'board' && up[id].every(j => g.tiles[j].at !== 'board'); };
  g.can = k => !g.over && g.tools[k] > 0 && (k === 'undo' ? g.last !== null && g.rack.includes(g.last.id) : k === 'out' ? g.rack.length > 0 && !g.side.length : g.left - g.rack.length - g.side.length > 1 && !g.stuck);
  g.pick = id => {
    const t = g.tiles[id]; if (g.over || g.stuck || !t || t.at === 'rack' || t.at === 'gone') return false; if (!g.free(id)) { say('no', { id }); return false; }
    g.last = { id, from: t.at }; g.side = g.side.filter(i => i !== id); t.at = 'rack'; let at = g.rack.length; g.rack.forEach((i, n) => { if (g.tiles[i].k === t.k) at = n + 1; }); g.rack.splice(at, 0, id); say('pick', { id });
    const same = g.rack.filter(i => g.tiles[i].k === t.k);
    if (same.length === 3) { for (const i of same) g.tiles[i].at = 'gone'; g.rack = g.rack.filter(i => !same.includes(i)); g.left -= 3; g.last = null; g.chain = g.sinceTri < 3.2 ? g.chain + 1 : 1; g.sinceTri = 0; g.best = Math.max(g.best, g.chain); say('tri', { ids: same, n: g.chain }); if (!g.left) { g.over = g.won = true; say('win'); } }
    else if (g.rack.length >= RACK) { if (g.can('undo') || g.can('out')) { g.stuck = true; say('stuck'); } else { g.over = true; say('lose'); } }
    return true;
  };
  g.use = k => {
    if (!g.can(k)) return false; g.tools[k]--; g.fines++; g.t += FINE;
    if (k === 'undo') { const { id, from } = g.last; g.rack = g.rack.filter(i => i !== id); g.tiles[id].at = from; if (from === 'side') g.side.push(id); g.last = null; }
    if (k === 'out') { g.side = g.rack.splice(0, 3); for (const i of g.side) g.tiles[i].at = 'side'; g.last = null; }
    // 洗牌：剩下的牌換位置，牌架上已經有的那幾種優先翻到最上面
    if (k === 'mix') { const on = g.tiles.filter(t => t.at === 'board'), have = new Set(g.rack.map(i => g.tiles[i].k)), ks = shuffle(on.map(t => t.k), rand).sort((a, b) => have.has(b) - have.has(a)), order = [...on].sort((a, b) => g.free(b.id) - g.free(a.id) || b.z - a.z); order.forEach((t, i) => { t.k = ks[i]; }); }
    g.stuck = false; say('tool', { t: k }); return true;
  };
  g.giveUp = () => { if (!g.over) { g.over = true; say('lose'); } };
  g.update = dt => { if (g.over) return; g.t += dt; g.sinceTri += dt; };
  return g;
}
/* 發遊戲幣用的分數，和後端 newyear-tile.ts 的 tilePoints 一致；time 單位 0.1 秒 */
export const tilePoints = (win, time, left) => win ? Math.max(150, Math.min(400, Math.round(400 - (time / 10 - 75) * 1.4))) : Math.min(50, TILES - left);
export const clockOf = s => { const n = Math.round(s * 10) / 10, m = Math.floor(n / 60), r = (n - m * 60).toFixed(1); return `${m}:${r.padStart(4, '0')}`; };
export const tileWord = s => s <= 90 ? '雀神附身' : s <= 135 ? '阿嬤都說你厲害' : s <= 200 ? '手氣正旺' : '穩穩胡一把';
