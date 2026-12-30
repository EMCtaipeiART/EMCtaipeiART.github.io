// 年貨大亨（慢慢玩的大富翁）規則：全公司同一張棋盤。前台和 Worker（worker/src/newyear-rich.ts）共用這一份，擲骰和結帳只在 Worker 算。
// 改這個檔要連 Worker 一起部署（推 main 會自動部署）。數值平衡看 rich-test.mjs。
const DAY = 86400000, TZ = 8 * 3600000, H = 3600000;
/** 試玩季和正式季；換季自動換一張新棋盤。正式季玩到除夕當天晚上 */
export const SEASONS = [
  { id: 'trial', from: Date.UTC(2026, 11, 29) - TZ, to: Date.UTC(2027, 0, 18) - TZ, trial: true },
  { id: '2027', from: Date.UTC(2027, 0, 18) - TZ, to: Date.UTC(2027, 1, 5, 18) - TZ, trial: false },
];
export const seasonAt = now => SEASONS.find(s => now < s.to) || /** @type {typeof SEASONS[0]} */ (SEASONS[SEASONS.length - 1]);
/** 骰子每小時補 1 顆，補到 KEEP 顆為止；任務、同點、土地公送的可以超過 */
export const KEEP = 10, FIRST = 10, REFILL = H, START = 8000, SALARY = 2500, SAFE = 8 * H, LEASE = 48 * H, MAX_SHOPS = 4, BUYOUT = 1.3, UP = .5, RATE = [.07, .1, .13], TOLL_CAP = .1, TOP = 3, GOLD_ROLL = 20;
/** 道具卡：pass 自動用掉，其他要自己選時機。c＝雜貨鋪的價錢 */
export const ITEMS = {
  pick: { n: '如意骰', c: 700, t: '自己決定這次走 1～6 步' }, block: { n: '糯米路障', c: 400, t: '擺在路上，下一個經過的人會被黏住' },
  flag: { n: '招財旗', c: 900, t: '插在自己的店，一天內過路費兩倍' }, pass: { n: '免費券', c: 700, t: '下次踩到別人的店不用付錢，自動使用' },
};
export const BAG = 4, BLOCK_LIFE = 24 * H, FLAG_LIFE = 24 * H, FERRY = 300, CUP = [400, 700, 1150, 1800, 3000];
/** 結算獎勵（遊戲幣），正式季才有；沒進前十但擲滿 10 次領最後一格 */
export const PRIZE = r => r === 1 ? 3000 : r === 2 ? 2000 : r === 3 ? 1500 : r <= 10 ? 1000 : 500, PRIZE_MIN = 10;
/** 顧店：進一批貨，賣完回來收錢。g＝賺店價的幾成（再乘行情），賣越久賺越多，看你多久回來一次；COST＝本錢佔店價幾成；叫工班遠端擴建貴兩成 */
export const SELL = [{ n: '便宜賣', h: 1, g: .08 }, { n: '照定價', h: 3, g: .18 }, { n: '賣貴點', h: 8, g: .3 }], COST = .15, REMOTE = 1.2;
/** 自家攤位：每個人都有一間，不在地圖上、別人搶不走也不會到期；編號接在地圖後面（HOME）。慢慢擴建到 HOME_TOP 級 */
export const HOME_V = 2000, HOME_UP = .6, HOME_TOP = 6;
/** 行情每 4 小時換一次：兩種同行熱賣、兩種冷清 */
export const HEAT = { hot: 1.6, cold: .7 }, heatNext = now => (Math.floor(now / (4 * H)) + 1) * 4 * H;
/** 每日任務：三類各抽一個，每人每天不一樣。完成一個領一顆骰子，三個都領完再送一張道具 */
export const TASKS = [
  [{ k: 'roll', n: 8, t: '擲 8 次骰子' }, { k: 'zone', n: 4, t: '走進 4 個區' }, { k: 'lap', n: 1, t: '經過街口一次' }],
  [{ k: 'stock', n: 3, t: '幫店裡進貨 3 次' }, { k: 'sell', n: 3, t: '收 3 次貨款' }, { k: 'build', n: 1, t: '開店、頂讓或擴建一次' }],
  [{ k: 'draw', n: 2, t: '拆紅包或抽籤 2 次' }, { k: 'pay', n: 2, t: '逛同事的店 2 次' }, { k: 'stop', n: 2, t: '到擲筊、雜貨鋪、渡船或土地公廟 2 次' }],
];
const S = (n, g, p) => ({ k: 'shop', n, g, p }), RED = { k: 'red', n: '紅包' }, LOT = { k: 'lot', n: '籤詩' }, CUPS = { k: 'cup', n: '擲筊' }, STORE = { k: 'store', n: '雜貨鋪' }, SHIP = { k: 'ferry', n: '渡船頭' }, GOD = { k: 'shrine', n: '土地公廟' };
export const GROUPS = ['糖果鋪', '炒貨行', '花市', '布莊', '年菜館', '金店'];
/** 六個區，每區 8 站，順序就是地圖上繞一圈的順序 */
export const ZONES = ['糖果老街', '港邊市集', '花市庭園', '染布坊', '湖畔宴席', '金玉滿堂'], ZONE = 8;
export const TILES = [
  { k: 'gate', n: '街口' }, S('糖葫蘆', 0, 600), S('花生糖', 0, 700), RED, S('牛軋糖', 0, 800), STORE, S('麥芽糖', 0, 900), LOT,
  S('瓜子', 1, 1000), GOD, S('開心果', 1, 1100), RED, SHIP, S('烏魚子', 1, 1300), S('核桃', 1, 1400), CUPS,
  S('蘭花', 2, 1500), S('金桔', 2, 1600), LOT, S('發財樹', 2, 1700), { k: 'cave', n: '年獸洞' }, S('水仙', 2, 1750), RED, S('銀柳', 2, 1800),
  S('春聯', 3, 1900), STORE, S('燈籠', 3, 2100), S('新衣', 3, 2300), { k: 'pool', n: '聚寶盆' }, S('繡花鞋', 3, 2350), RED, S('圍巾', 3, 2400),
  S('年糕', 4, 2500), CUPS, S('佛跳牆', 4, 2800), RED, S('蘿蔔糕', 4, 2900), S('帝王蟹', 4, 3000), SHIP, LOT,
  S('金飾', 5, 3500), GOD, S('元寶', 5, 3700), RED, S('玉鐲', 5, 3850), STORE, S('金算盤', 5, 4000), CUPS,
];
export const N = TILES.length, HOME = N;
const ten = v => Math.max(10, Math.round(v / 10) * 10), dayOf = t => Math.floor((t + TZ) / DAY), hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
/** 年獸每 3 小時換一個地方蹲（避開四個角落） */
export const beastAt = now => { const slot = Math.floor(now / (3 * H)); let i = hash('beast' + slot) % N; while (!['shop', 'red', 'lot'].includes(TILES[i].k)) i = (i + 1) % N; return i; };
export const beastMoves = now => (Math.floor(now / (3 * H)) + 1) * 3 * H;
/** 廟會：每天輪到一個區，那一區的過路費兩倍 */
export const fairAt = now => (hash('fair') + dayOf(now) * 5) % ZONES.length;
/** 寶箱：每 4 小時在路上放兩個，先經過的人拿走 */
const chestSlot = now => Math.floor(now / (4 * H));
const chestSpots = now => { const q = chestSlot(now), a = 1 + hash('box' + q) % (N - 1), b = 1 + hash('chest' + q) % (N - 1); return a === b ? [a] : [a, b]; };
export const chestsAt = (s, now) => chestSpots(now).filter(i => s.box?.q !== chestSlot(now) || !s.box.got.includes(i));
/** 物價：越接近除夕越貴，一天漲 10% */
export const priceAt = (s, now) => 1 + .1 * Math.max(0, dayOf(now) - dayOf(SEASONS.find(x => x.id === s.season)?.from ?? now));
export const heatAt = (g, now) => { const q = Math.floor(now / (4 * H)), at = GROUPS.map((_, i) => i).sort((a, b) => hash(`${q}market${a}`) - hash(`${q}market${b}`)).indexOf(g); return at < 2 ? HEAT.hot : at > 3 ? HEAT.cold : 1; };
export const newState = season => ({ season, pool: 3000, tiles: Array(N).fill(null), players: {}, log: [], id: 0, blocks: {} });
/** 舊的 26 站棋盤換成 48 站：店、位置、現金都留著，每個人送兩張道具試試 */
const OLD = [0, 1, 2, 3, 4, 9, 8, 10, 7, 13, 16, 11, 17, 20, 19, 24, 26, 27, 28, 32, 18, 34, 35, 37, 40, 42];
export function migrate(s) {
  if (s.tiles.length === N) return s; const t = s.tiles; s.tiles = Array(N).fill(null); t.forEach((q, i) => { if (q) s.tiles[OLD[i]] = q; }); s.blocks = {};
  for (const e of s.log) if (e.i >= 0) e.i = OLD[e.i];
  for (const p of Object.values(s.players)) { p.pos = OLD[p.pos] ?? 0; p.can = false; p.last = null; p.bag = ['pick', 'block']; p.act = null; for (const e of p.news) if (e.i >= 0) e.i = OLD[e.i]; } return s;
}

/* ───── 查數字 ───── */
export const owned = (s, name) => s.tiles.reduce((a, t, i) => (t?.o === name && a.push(i), a), []);
export const netOf = (s, name) => (s.players[name]?.cash || 0) + (s.players[name]?.home?.v || 0) + (s.players[name]?.home?.biz?.c || 0) + s.tiles.reduce((a, t) => a + (t?.o === name ? t.v + (t.biz?.c || 0) : 0), 0);
/** 同一種店湊兩間 ×1.25、三間 ×1.45、四間以上 ×1.7 */
export const setOf = (s, i) => { const o = s.tiles[i]?.o, all = TILES.map((t, j) => t.g === TILES[i].g && t.k === 'shop' ? j : -1).filter(j => j >= 0), n = all.filter(j => s.tiles[j]?.o === o).length; return n > 3 ? 1.7 : n > 2 ? 1.45 : n > 1 ? 1.25 : 1; };
export const tollOf = (s, i, now) => { const t = s.tiles[i]; return t ? ten(t.v * RATE[t.lv - 1] * setOf(s, i) * (t.flag > now ? 2 : 1) * (Math.floor(i / ZONE) === fairAt(now) ? 2 : 1)) : 0; };
/** 站在這格的人可以做什麼買賣：{ k: buy 開店 | up 擴建 | take 頂讓, cost } */
export function deal(s, name, i, now) {
  const T = TILES[i], t = s.tiles[i]; if (T.k !== 'shop') return null;
  if (t?.o !== name && owned(s, name).length >= MAX_SHOPS) return { k: 'full', cost: 0 };
  if (!t) { const v = ten(T.p * priceAt(s, now)); return { k: 'buy', cost: v, v }; }
  if (t.o === name) return t.lv < TOP ? { k: 'up', cost: ten(t.v * UP), v: t.v + ten(t.v * UP) } : null;
  const v = Math.max(t.v, ten(T.p * priceAt(s, now) * (1 + UP) ** (t.lv - 1))), cost = ten(v * BUYOUT); return now - t.at < SAFE ? { k: 'safe', cost, until: t.at + SAFE } : { k: 'take', cost, v, o: t.o };
}
/** 某人顧的店：地圖上的一間，或自家攤位 */
export const shopOf = (s, name, i) => i === HOME ? s.players[name]?.home || null : Number.isInteger(i) && s.tiles[i]?.o === name ? s.tiles[i] : null;
/** 自家攤位賣哪一種貨，每個人固定 */
export const homeKind = name => hash('home' + name) % GROUPS.length;
const kindOf = (name, i) => i === HOME ? homeKind(name) : TILES[i].g;
/** 進一批貨：c 本錢、v 賣完拿回多少（含本錢）、ms 要賣多久 */
export const batch = (s, name, i, m, now) => { const t = shopOf(s, name, i), c = ten(t.v * COST); return { c, v: c + ten(t.v * SELL[m].g * heatAt(kindOf(name, i), now)), ms: SELL[m].h * H }; };
/** 不在店裡也能叫工班擴建，貴兩成；店的價值照原價算 */
export const crew = (s, name, i) => { const t = shopOf(s, name, i), h = i === HOME, up = ten(t.v * (h ? HOME_UP : UP)); return t.lv < (h ? HOME_TOP : TOP) ? { cost: h ? up : ten(up * REMOTE), v: t.v + up } : null; };
export const rankOf = s => Object.keys(s.players).map(n => ({ n, net: netOf(s, n) })).sort((a, b) => b.net - a.net);

/* ───── 動作：直接改傳入的 state ───── */
/** 租約到期：退還本金、店面空出來。每個動作前先跑一次 */
export function expire(s, now) { s.tiles.forEach((t, i) => { if (!t || t.end > now) return; const p = s.players[t.o], v = t.v + close(t, now); if (p) p.cash += v; tell(s, t.o, t.end, { k: 'end', i, v }); s.tiles[i] = null; }); for (const i in s.blocks) if (now - s.blocks[i].at > BLOCK_LIFE) delete s.blocks[i]; return s; }
/** 店沒了：賣完的貨款照給，還沒賣完的退本錢 */
function close(t, now) { const b = t.biz; delete t.biz; return !b ? 0 : now >= b.end ? b.v : b.c; }
/** 照時間補骰子；舊資料沒有 at（改成每小時補之前），補到至少 6 顆再開始算 */
export function refill(p, now) {
  if (p.at === undefined) { p.at = now; p.rolls = Math.max(p.rolls, 6); }
  if (p.rolls >= KEEP) { p.at = now; return p; } const n = Math.max(0, Math.floor((now - p.at) / REFILL)); p.rolls = Math.min(KEEP, p.rolls + n); p.at = p.rolls >= KEEP ? now : p.at + n * REFILL; return p;
}
/** 下一顆骰子幾點補；滿了是 0 */
export const nextRoll = p => p.rolls >= KEEP ? 0 : p.at + REFILL;
/** 今天的三個任務與進度 */
export const tasksOf = (name, p, now) => TASKS.map((l, j) => { const T = l[hash(`${name}${dayOf(now)}task${j}`) % l.length], q = p.task?.d === dayOf(now) ? p.task : null; return { ...T, c: Math.min(T.n, q?.c[T.k] || 0), got: !!q?.got.includes(j) }; });
function mark(p, k, now) { const d = dayOf(now); if (p.task?.d !== d) p.task = { d, c: {}, got: [], z: [] }; p.task.c[k] = (p.task.c[k] || 0) + 1; }
/** 第一次來就發本錢，晚來的多發一點追上大家；換天歸零今天的次數 */
export function visit(s, name, now) {
  expire(s, now); const d = dayOf(now); let p = s.players[name];
  if (!p) { const late = Math.max(0, d - dayOf(SEASONS.find(x => x.id === s.season)?.from ?? now)); p = s.players[name] = { cash: START + Math.min(20, late) * 6000, pos: 0, rolls: FIRST, day: d, seq: 0, last: null, can: false, guard: 0, laps: 0, toll: 0, plays: 0, today: 0, news: [], bless: 0, bag: ['pick'], act: null, at: now, home: { lv: 1, v: HOME_V } }; say(s, now, { k: 'join', who: name }); }
  p.home ||= { lv: 1, v: HOME_V }; refill(p, now); if (d > p.day) { p.day = d; p.today = 0; }
  return p;
}
function say(s, at, e) { s.log.push({ id: ++s.id, at, ...e }); if (s.log.length > 40) s.log.splice(0, s.log.length - 40); }
/** 不在的時候發生的事，下次打開才看得到 */
function tell(s, name, at, e) { const p = s.players[name]; if (!p) return; p.news.push({ id: ++s.id, at, ...e }); if (p.news.length > 30) p.news.splice(0, p.news.length - 30); }

/** 拿到道具；包包滿了就換成錢 */
function gift(s, p, id, now) { if (p.bag.length < BAG) { p.bag.push(id); return { id }; } const v = ten(500 * priceAt(s, now)); p.cash += v; return { v }; }
const anyItem = rand => Object.keys(ITEMS)[Math.floor(rand() * 4)];
/** 擲筊贏到一半就走：贏的錢照樣入袋 */
function settle(p) { if (p.act?.k === 'cup' && !p.act.end) { p.cash += p.act.v; p.act.end = true; } p.act = null; }

/** 擲骰子；step＝用如意骰指定的步數 */
export function roll(s, name, now, rand, step = 0) {
  const p = visit(s, name, now); if (p.rolls < 1) return { ok: false, error: '骰子用完了，每小時會補一顆' };
  if (step) { const i = p.bag.indexOf('pick'); if (i < 0 || !(step >= 1 && step <= 6 && Number.isInteger(step))) return { ok: false, error: '你沒有如意骰' }; p.bag.splice(i, 1); }
  const die = () => 1 + Math.floor(rand() * 6), d = step ? [step] : [die(), die()], ev = [], from = p.pos, dbl = d[0] === d[1], sum = d.reduce((a, b) => a + b), mv = { k: 'move', d, from, to: from, n: 0, double: dbl }; settle(p); p.rolls--; p.plays++; p.today++; p.seq++; p.can = false; s.pool += 100; ev.push(mv); mark(p, 'roll', now);
  if (dbl) p.rolls++;
  // 一站一站走：路過街口領獎金、撿寶箱、被路障黏住
  for (let j = 1; j <= sum; j++) {
    const i = (from + j) % N; mv.to = i; mv.n = j;
    if (i === 0) { const v = ten(SALARY * priceAt(s, now)); p.cash += v; p.laps++; mark(p, 'lap', now); ev.push({ k: 'salary', v, at: j }); }
    if (chestsAt(s, now).includes(i)) { const q = chestSlot(now); if (s.box?.q !== q) s.box = { q, got: [] }; s.box.got.push(i); let g; if (rand() < .5) g = gift(s, p, anyItem(rand), now); else { g = { v: ten((500 + Math.floor(rand() * 11) * 100) * priceAt(s, now)) }; p.cash += g.v; } ev.push({ k: 'chest', at: j, ...g }); say(s, now, { k: 'chest', who: name, i }); }
    const b = s.blocks[i]; if (b && b.o !== name) { delete s.blocks[i]; ev.push({ k: 'stop', o: b.o, at: j }); tell(s, b.o, now, { k: 'stop', who: name, i }); say(s, now, { k: 'stop', who: name, o: b.o, i }); break; }
  }
  for (let j = 0; j <= mv.n; j++) { const z = Math.floor((from + j) % N / ZONE); if (!p.task.z.includes(z)) { p.task.z.push(z); mark(p, 'zone', now); } }
  p.pos = mv.to; land(s, name, p, now, rand, ev, true); p.last = ev; return { ok: true, ev };
}
const lose = (s, p, v) => { v = Math.min(p.cash, ten(v)); p.cash -= v; s.pool += v; return v; };
function land(s, name, p, now, rand, ev, first) {
  const i = p.pos, T = TILES[i], up = priceAt(s, now), beast = beastAt(now) === i, pick = a => a[Math.floor(rand() * a.length)];
  if (beast) { if (p.guard) { const v = ten(1000 * up); p.guard--; p.cash += v; ev.push({ k: 'guard', by: 'beast', v }); say(s, now, { k: 'guard', who: name, v }); } else { const v = lose(s, p, Math.min(5000, Math.max(300, p.cash * .1))); ev.push({ k: 'beast', v }); say(s, now, { k: 'beast', who: name, v }); } }
  if (T.k === 'red' || T.k === 'lot') mark(p, 'draw', now); else if (['cup', 'store', 'ferry', 'shrine'].includes(T.k)) mark(p, 'stop', now);
  if (T.k === 'shop') {
    const t = s.tiles[i]; p.can = true;
    if (t && t.o !== name) {
      mark(p, 'pay', now); const sold = t.biz?.end > now; if (sold) t.biz.end = now;   // 客人上門，把還沒賣完的貨一次買光
      if (beast) ev.push({ k: 'free', o: t.o });
      else if (p.bag.includes('pass')) { p.bag.splice(p.bag.indexOf('pass'), 1); ev.push({ k: 'pass', o: t.o }); }
      else { const full = tollOf(s, i, now), v = Math.min(full, ten(p.cash * TOLL_CAP), p.cash); p.cash -= v; const o = s.players[t.o]; if (o) { o.cash += v; o.toll += v; } ev.push({ k: 'toll', o: t.o, v, cut: v < full }); say(s, now, { k: 'toll', who: name, o: t.o, i, v }); tell(s, t.o, now, { k: 'toll', who: name, i, v, ...(sold ? { sold } : {}) }); }
    }
  } else if (T.k === 'cup') { p.act = { k: 'cup', n: 0, v: 0, t: 0 };
  } else if (T.k === 'ferry' || T.k === 'store') { p.act = { k: T.k };
  } else if (T.k === 'shrine') {
    if (p.bless !== p.day) { p.bless = p.day; p.rolls++; ev.push({ k: 'bless' }); } else { p.cash += 500; ev.push({ k: 'gain', id: 'shrine', v: 500 }); }
  } else if (T.k === 'cave') {
    if (p.guard) { p.guard--; ev.push({ k: 'guard', by: 'cave' }); } else ev.push({ k: 'cave', v: lose(s, p, Math.min(4000, Math.max(200, p.cash * .08))) });
  } else if (T.k === 'pool') {
    const v = s.pool; p.cash += v; s.pool = 1000; ev.push({ k: 'pool', v }); say(s, now, { k: 'pool', who: name, v });
  } else if (T.k === 'red') {
    const q = rand(), rich = rankOf(s).filter(x => x.n !== name && s.players[x.n].cash > 1000)[0];
    if (q < .1) { p.guard = Math.min(3, p.guard + 1); ev.push({ k: 'item' }); }
    else if (q < .2) ev.push({ k: 'card', ...gift(s, p, anyItem(rand), now) });
    else if (q < .36 && rich) { const o = s.players[rich.n], v = ten(Math.min(3000, o.cash * .08)); o.cash -= v; p.cash += v; ev.push({ k: 'rob', o: rich.n, v }); say(s, now, { k: 'rob', who: name, o: rich.n, v }); tell(s, rich.n, now, { k: 'rob', who: name, v }); }
    else if (q < .46) { const all = Object.keys(s.players).filter(n => n !== name), to = []; for (let j = 0; j < 3 && all.length; j++) to.push(all.splice(Math.floor(rand() * all.length), 1)[0]); const v = 200; let paid = 0; for (const n of to) { if (p.cash < v) break; p.cash -= v; paid += v; s.players[n].cash += v; tell(s, n, now, { k: 'gift', who: name, v }); } ev.push({ k: 'gift', to, v: paid }); }
    else if (q < .54) { const v = ten(3000 * up); p.cash += v; ev.push({ k: 'gain', id: 'big', v }); say(s, now, { k: 'big', who: name, v }); }
    else { const v = ten((300 + Math.floor(rand() * 13) * 100) * up); p.cash += v; ev.push({ k: 'gain', id: 'red', v }); }
  } else if (T.k === 'lot') {
    const q = rand(), mine = owned(s, name).filter(j => s.tiles[j].lv < TOP);
    if (q < .2 && mine.length) { const j = pick(mine), t = s.tiles[j]; t.v += ten(t.v * UP); t.lv++; ev.push({ k: 'grow', i: j }); }
    else if (q < .42) { p.rolls++; ev.push({ k: 'again' }); }
    else if (q < .6 && first) { p.pos = pick([9, 28, 41]); ev.push({ k: 'ride', from: i, to: p.pos }); land(s, name, p, now, rand, ev, false); }
    else if (q < .74) { const v = lose(s, p, Math.min(3000, Math.max(200, p.cash * .06))); ev.push({ k: 'fix', v }); }
    else if (q < .84 && first) { p.pos = 20; ev.push({ k: 'chase', from: i, to: 20 }); land(s, name, p, now, rand, ev, false); }
    else { const v = ten(1200 * up); p.cash += v; ev.push({ k: 'gain', id: 'lot', v }); }
  }
}
/** 買賣：站著的那格、每次停下只能做一次；cost 是玩家看到的價錢，對不上（剛好有人先買走）就退回 */
export function trade(s, name, now, i, cost) {
  const p = visit(s, name, now), d = deal(s, name, i, now);
  if (p.pos !== i || !p.can) return { ok: false, error: '要停在這一格才能買賣' };
  if (!d) return { ok: false, error: '這間店已經蓋到最大了' }; if (d.k === 'full') return { ok: false, error: `一個人最多顧 ${MAX_SHOPS} 間店` }; if (d.k === 'safe') return { ok: false, error: '剛換老闆，還在保護期' };
  if (d.cost !== cost) return { ok: false, error: '價錢剛剛變了，請再看一次' }; if (p.cash < d.cost) return { ok: false, error: '現金不夠' };
  p.cash -= d.cost; p.can = false; mark(p, 'build', now); const t = s.tiles[i];
  if (d.k === 'buy') s.tiles[i] = { o: name, lv: 1, v: d.v, at: now, end: now + LEASE };
  else if (d.k === 'up') { t.lv++; t.v = d.v; t.end = now + LEASE; }
  else { const o = s.players[t.o], v = d.cost + close(t, now); if (o) o.cash += v; tell(s, t.o, now, { k: 'take', who: name, i, v }); s.tiles[i] = { ...t, o: name, v: d.v, at: now, end: now + LEASE }; }
  say(s, now, { k: d.k, who: name, i, v: d.cost, ...(d.o ? { o: d.o } : {}), lv: s.tiles[i].lv }); return { ok: true, k: d.k, cost: d.cost };
}
/* ───── 顧店：不用骰子、不用站在店裡 ───── */
/** 進貨。cost 是玩家看到的本錢，v 是看到的貨款，行情剛好換了就退回重看 */
export function stock(s, name, now, i, m, cost, v) {
  const p = visit(s, name, now), t = shopOf(s, name, i); if (!t) return { ok: false, error: '這間店不是你的了' }; if (!Object.hasOwn(SELL, m)) return { ok: false, error: '請選一種賣法' }; if (t.biz) return { ok: false, error: '這批貨還沒收錢' };
  const b = batch(s, name, i, m, now); if (b.c !== cost || b.v !== v) return { ok: false, error: '行情剛剛變了，請再看一次' }; if (p.cash < b.c) return { ok: false, error: '現金不夠進貨' };
  p.cash -= b.c; t.biz = { m, c: b.c, v: b.v, at: now, end: now + b.ms }; mark(p, 'stock', now); return { ok: true, k: 'stock', i, cost: b.c };
}
/** 收貨款；i＝-1 把賣完的全部收一收 */
export function collect(s, name, now, i) {
  const p = visit(s, name, now), l = (i < 0 ? [...owned(s, name), HOME] : shopOf(s, name, i) ? [i] : []).filter(j => shopOf(s, name, j).biz?.end <= now); if (!l.length) return { ok: false, error: '還沒有賣完的貨' };
  let v = 0; for (const j of l) { const t = shopOf(s, name, j); v += t.biz.v; delete t.biz; mark(p, 'sell', now); } p.cash += v; return { ok: true, k: 'collect', i: l[0], cost: v };
}
/** 叫工班擴建：地圖上的店貴兩成，自家攤位照原價 */
export function build(s, name, now, i, cost) {
  const p = visit(s, name, now), t = shopOf(s, name, i); if (!t) return { ok: false, error: '這間店不是你的了' }; const q = crew(s, name, i); if (!q) return { ok: false, error: '這間店已經蓋到最大了' };
  if (q.cost !== cost) return { ok: false, error: '價錢剛剛變了，請再看一次' }; if (p.cash < cost) return { ok: false, error: '現金不夠' };
  p.cash -= cost; t.v = q.v; t.lv++; mark(p, 'build', now); if (i !== HOME) { t.end = now + LEASE; say(s, now, { k: 'up', who: name, i, v: cost, lv: t.lv }); } return { ok: true, k: 'build', i, cost };
}
/** 領任務獎勵：一個任務一顆骰子，第三個再加一張道具 */
export function reward(s, name, now, rand, j) {
  const p = visit(s, name, now), q = Number.isInteger(j) ? tasksOf(name, p, now)[j] : null; if (!q || q.c < q.n) return { ok: false, error: '這個任務還沒完成' }; if (q.got) return { ok: false, error: '這個獎勵領過了' };
  p.task.got.push(j); p.rolls++; const all = p.task.got.length === TASKS.length; return { ok: true, k: 'reward', i: j, ...(all ? gift(s, p, anyItem(rand), now) : {}) };
}
/** 擲筊：聖筊（一半機會）往上加碼，笑筊再擲一次，陰筊全部收回；go＝false 是見好就收。t 是第幾擲，重送不會多擲 */
export function cup(s, name, now, rand, go, t) {
  const p = visit(s, name, now), a = p.act; if (a?.k !== 'cup') return { ok: false, error: '要停在擲筊的攤位才能擲' };
  if (go && t === a.t && a.last) return { ok: true, ev: [a.last] }; if (a.end) return { ok: false, error: '這一輪已經結束了' };
  if (!go) { p.cash += a.v; a.end = true; a.last = { k: 'cup', r: 'take', v: a.v, n: a.n }; return { ok: true, ev: [a.last] }; }
  if (t !== a.t + 1) return { ok: false, error: '請再看一次結果' }; a.t = t; const q = rand();
  if (q < .5) { a.n++; a.v = ten(CUP[a.n - 1] * priceAt(s, now)); a.last = { k: 'cup', r: 'yes', v: a.v, n: a.n }; if (a.n === CUP.length) { p.cash += a.v; a.end = a.last.top = true; say(s, now, { k: 'cup', who: name, v: a.v }); } }
  else if (q < .75) a.last = { k: 'cup', r: 'laugh', v: a.v, n: a.n };
  else { a.last = { k: 'cup', r: 'no', v: a.v, n: a.n }; a.v = 0; a.end = true; }
  return { ok: true, ev: [a.last] };
}
/** 渡船：付船錢到對岸，路上順手釣到東西 */
export function ferry(s, name, now, rand) {
  const p = visit(s, name, now), cost = ten(FERRY * priceAt(s, now)); if (p.act?.k !== 'ferry') return { ok: false, error: '要停在渡船頭才能搭船' }; if (p.cash < cost) return { ok: false, error: '現金不夠付船錢' };
  const from = p.pos, to = TILES.findIndex((T, i) => T.k === 'ferry' && i !== from); p.cash -= cost; p.act = null; p.pos = to; let g; if (rand() < .3) g = gift(s, p, anyItem(rand), now); else { g = { v: ten((100 + Math.floor(rand() * 9) * 100) * priceAt(s, now)) }; p.cash += g.v; }
  return { ok: true, ev: [{ k: 'ferry', from, to, cost }, { k: 'fish', ...g }] };
}
/** 雜貨鋪：每次停下可以買一張道具 */
export function store(s, name, now, id, cost) {
  const p = visit(s, name, now); if (p.act?.k !== 'store') return { ok: false, error: '要停在雜貨鋪才能買' }; if (!Object.hasOwn(ITEMS, id)) return { ok: false, error: '沒有這種道具' }; if (p.bag.length >= BAG) return { ok: false, error: '包包滿了，先用掉一張' };
  const c = ten(ITEMS[id].c * priceAt(s, now)); if (c !== cost) return { ok: false, error: '價錢剛剛變了，請再看一次' }; if (p.cash < c) return { ok: false, error: '現金不夠' }; p.cash -= c; p.bag.push(id); p.act = null; return { ok: true, k: 'item', id, cost: c };
}
/** 把道具用在地圖的某一站 */
export function use(s, name, now, id, i) {
  const p = visit(s, name, now), at = p.bag.indexOf(id), t = s.tiles[i]; if (at < 0) return { ok: false, error: '你沒有這張道具' }; if (!Number.isInteger(i) || i < 0 || i >= N) return { ok: false, error: '請點地圖上的一站' };
  if (id === 'flag') { if (t?.o !== name) return { ok: false, error: '招財旗要插在自己的店' }; if (t.flag > now) return { ok: false, error: '這間店已經插旗了' }; t.flag = now + FLAG_LIFE; }
  else if (id === 'block') { if (i === 0) return { ok: false, error: '街口不能擺路障' }; if (s.blocks[i]) return { ok: false, error: '這裡已經有路障了' }; if (Object.values(s.blocks).some(b => b.o === name)) return { ok: false, error: '你的上一個路障還在路上' }; s.blocks[i] = { o: name, at: now }; }
  else return { ok: false, error: '這張道具不用選地點' };
  p.bag.splice(at, 1); return { ok: true, k: 'use', id, i };
}
/** 結算後某人可以領多少 */
export function prizeOf(s, name, now) { const S1 = SEASONS.find(x => x.id === s.season), p = s.players[name]; if (!p || S1?.trial || now < S1.to || p.plays < PRIZE_MIN || p.claimed) return 0; return PRIZE(rankOf(s).findIndex(x => x.n === name) + 1); }
