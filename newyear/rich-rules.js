// 年貨大亨（慢慢玩的大富翁）規則：全公司同一張棋盤。前台和 Worker（worker/src/newyear-rich.ts）共用這一份，擲骰和結帳只在 Worker 算。
// 改這個檔要連 Worker 一起部署（推 main 會自動部署）。數值平衡看 rich-test.mjs。
const DAY = 86400000, TZ = 8 * 3600000, H = 3600000;
/** 試玩季和正式季；換季自動換一張新棋盤。正式季玩到除夕當天晚上 */
export const SEASONS = [
  { id: 'trial', from: Date.UTC(2026, 11, 29) - TZ, to: Date.UTC(2027, 0, 18) - TZ, trial: true },
  { id: '2027', from: Date.UTC(2027, 0, 18) - TZ, to: Date.UTC(2027, 1, 5, 18) - TZ, trial: false },
];
export const seasonAt = now => SEASONS.find(s => now < s.to) || /** @type {typeof SEASONS[0]} */ (SEASONS[SEASONS.length - 1]);
export const DAILY = 5, KEEP = 10, FIRST = 6, START = 8000, SALARY = 2500, SAFE = 8 * H, LEASE = 48 * H, MAX_SHOPS = 4, BUYOUT = 1.3, UP = .5, RATE = [.1, .14, .18], TOLL_CAP = .25, TOP = 3, GOLD_ROLL = 20;
/** 結算獎勵（遊戲幣），正式季才有；沒進前十但擲滿 10 次領最後一格 */
export const PRIZE = r => r === 1 ? 3000 : r === 2 ? 2000 : r === 3 ? 1500 : r <= 10 ? 1000 : 500, PRIZE_MIN = 10;
const S = (n, g, p) => ({ k: 'shop', n, g, p }), RED = { k: 'red', n: '紅包' }, LOT = { k: 'lot', n: '籤詩' };
export const GROUPS = ['糖果鋪', '炒貨行', '花市', '布莊', '年菜館', '金店'];
export const TILES = [
  { k: 'gate', n: '街口' }, S('糖葫蘆', 0, 600), S('花生糖', 0, 700), RED, S('牛軋糖', 0, 800),
  { k: 'shrine', n: '土地公廟' }, S('瓜子', 1, 1000), S('開心果', 1, 1100), LOT, S('烏魚子', 1, 1300), S('蘭花', 2, 1500), RED, S('金桔', 2, 1600),
  { k: 'cave', n: '年獸洞' }, S('發財樹', 2, 1700), S('春聯', 3, 1900), S('燈籠', 3, 2100), S('新衣', 3, 2300),
  { k: 'pool', n: '聚寶盆' }, S('年糕', 4, 2500), LOT, S('佛跳牆', 4, 2800), RED, S('帝王蟹', 4, 3000), S('金飾', 5, 3500), S('元寶', 5, 4000),
];
export const N = TILES.length;
const ten = v => Math.max(10, Math.round(v / 10) * 10), dayOf = t => Math.floor((t + TZ) / DAY), hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
/** 年獸每 3 小時換一個地方蹲（避開四個角落） */
export const beastAt = now => { const slot = Math.floor(now / (3 * H)); let i = hash('beast' + slot) % N; while (['gate', 'shrine', 'cave', 'pool'].includes(TILES[i].k)) i = (i + 1) % N; return i; };
export const beastMoves = now => (Math.floor(now / (3 * H)) + 1) * 3 * H;
/** 物價：越接近除夕越貴，一天漲 10% */
export const priceAt = (s, now) => 1 + .1 * Math.max(0, dayOf(now) - dayOf(SEASONS.find(x => x.id === s.season)?.from ?? now));
export const newState = season => ({ season, pool: 3000, tiles: Array(N).fill(null), players: {}, log: [], id: 0 });

/* ───── 查數字 ───── */
export const owned = (s, name) => s.tiles.reduce((a, t, i) => (t?.o === name && a.push(i), a), []);
export const netOf = (s, name) => (s.players[name]?.cash || 0) + s.tiles.reduce((a, t) => a + (t?.o === name ? t.v : 0), 0);
/** 同一種店湊兩間 ×1.25、湊齊 ×1.6 */
export const setOf = (s, i) => { const o = s.tiles[i]?.o, all = TILES.map((t, j) => t.g === TILES[i].g && t.k === 'shop' ? j : -1).filter(j => j >= 0), n = all.filter(j => s.tiles[j]?.o === o).length; return n === all.length ? 1.6 : n > 1 ? 1.25 : 1; };
export const tollOf = (s, i) => { const t = s.tiles[i]; return t ? ten(t.v * RATE[t.lv - 1] * setOf(s, i)) : 0; };
/** 站在這格的人可以做什麼買賣：{ k: buy 開店 | up 擴建 | take 頂讓, cost } */
export function deal(s, name, i, now) {
  const T = TILES[i], t = s.tiles[i]; if (T.k !== 'shop') return null;
  if (t?.o !== name && owned(s, name).length >= MAX_SHOPS) return { k: 'full', cost: 0 };
  if (!t) { const v = ten(T.p * priceAt(s, now)); return { k: 'buy', cost: v, v }; }
  if (t.o === name) return t.lv < TOP ? { k: 'up', cost: ten(t.v * UP), v: t.v + ten(t.v * UP) } : null;
  const v = Math.max(t.v, ten(T.p * priceAt(s, now) * (1 + UP) ** (t.lv - 1))), cost = ten(v * BUYOUT); return now - t.at < SAFE ? { k: 'safe', cost, until: t.at + SAFE } : { k: 'take', cost, v, o: t.o };
}
export const rankOf = s => Object.keys(s.players).map(n => ({ n, net: netOf(s, n) })).sort((a, b) => b.net - a.net);

/* ───── 動作：直接改傳入的 state ───── */
/** 租約到期：退還本金、店面空出來。每個動作前先跑一次 */
export function expire(s, now) { s.tiles.forEach((t, i) => { if (!t || t.end > now) return; const p = s.players[t.o]; if (p) p.cash += t.v; tell(s, t.o, t.end, { k: 'end', i, v: t.v }); s.tiles[i] = null; }); return s; }
/** 補今天的骰子；第一次來就發本錢，晚來的多發一點追上大家 */
export function visit(s, name, now) {
  expire(s, now); const d = dayOf(now); let p = s.players[name];
  if (!p) { const late = Math.max(0, d - dayOf(SEASONS.find(x => x.id === s.season)?.from ?? now)); p = s.players[name] = { cash: START + Math.min(20, late) * 1000, pos: 0, rolls: FIRST, day: d, seq: 0, last: null, can: false, guard: 0, laps: 0, toll: 0, plays: 0, today: 0, news: [], bless: 0 }; say(s, now, { k: 'join', who: name }); }
  if (d > p.day) { p.rolls = Math.max(p.rolls, Math.min(KEEP, p.rolls + DAILY * (d - p.day))); p.day = d; p.today = 0; }
  return p;
}
function say(s, at, e) { s.log.push({ id: ++s.id, at, ...e }); if (s.log.length > 40) s.log.splice(0, s.log.length - 40); }
/** 不在的時候發生的事，下次打開才看得到 */
function tell(s, name, at, e) { const p = s.players[name]; if (!p) return; p.news.push({ id: ++s.id, at, ...e }); if (p.news.length > 30) p.news.splice(0, p.news.length - 30); }

export function roll(s, name, now, rand) {
  const p = visit(s, name, now); if (p.rolls < 1) return { ok: false, error: '今天的骰子用完了，明天再來' };
  const die = () => 1 + Math.floor(rand() * 6), d = [die(), die()], ev = [], from = p.pos; p.rolls--; p.plays++; p.today++; p.seq++; p.can = false; s.pool += 100;
  if (d[0] === d[1]) p.rolls++;
  const to = (from + d[0] + d[1]) % N; ev.push({ k: 'move', d, from, to, double: d[0] === d[1] });
  if (to < from) { const v = ten(SALARY * priceAt(s, now)); p.cash += v; p.laps++; ev.push({ k: 'salary', v, on: to === 0 }); }
  p.pos = to; land(s, name, p, now, rand, ev, true); p.last = ev; return { ok: true, ev };
}
const lose = (s, p, v) => { v = Math.min(p.cash, ten(v)); p.cash -= v; s.pool += v; return v; };
function land(s, name, p, now, rand, ev, first) {
  const i = p.pos, T = TILES[i], up = priceAt(s, now), beast = beastAt(now) === i, pick = a => a[Math.floor(rand() * a.length)];
  if (beast) { if (p.guard) { p.guard--; ev.push({ k: 'guard', by: 'beast' }); } else { const v = lose(s, p, Math.min(5000, Math.max(300, p.cash * .1))); ev.push({ k: 'beast', v }); say(s, now, { k: 'beast', who: name, v }); } }
  if (T.k === 'shop') {
    const t = s.tiles[i]; p.can = true;
    if (t && t.o !== name) {
      if (beast) ev.push({ k: 'free', o: t.o });
      else { const full = tollOf(s, i), v = Math.min(full, ten(p.cash * TOLL_CAP), p.cash); p.cash -= v; const o = s.players[t.o]; if (o) { o.cash += v; o.toll += v; } ev.push({ k: 'toll', o: t.o, v, cut: v < full }); say(s, now, { k: 'toll', who: name, o: t.o, i, v }); tell(s, t.o, now, { k: 'toll', who: name, i, v }); }
    }
  } else if (T.k === 'shrine') {
    if (p.bless !== p.day) { p.bless = p.day; p.rolls++; ev.push({ k: 'bless' }); } else { p.cash += 500; ev.push({ k: 'gain', id: 'shrine', v: 500 }); }
  } else if (T.k === 'cave') {
    if (p.guard) { p.guard--; ev.push({ k: 'guard', by: 'cave' }); } else ev.push({ k: 'cave', v: lose(s, p, Math.min(4000, Math.max(200, p.cash * .08))) });
  } else if (T.k === 'pool') {
    const v = s.pool; p.cash += v; s.pool = 1000; ev.push({ k: 'pool', v }); say(s, now, { k: 'pool', who: name, v });
  } else if (T.k === 'red') {
    const q = rand(), rich = rankOf(s).filter(x => x.n !== name && s.players[x.n].cash > 1000)[0];
    if (q < .16) { p.guard = Math.min(3, p.guard + 1); ev.push({ k: 'item' }); }
    else if (q < .36 && rich) { const o = s.players[rich.n], v = ten(Math.min(3000, o.cash * .08)); o.cash -= v; p.cash += v; ev.push({ k: 'rob', o: rich.n, v }); say(s, now, { k: 'rob', who: name, o: rich.n, v }); tell(s, rich.n, now, { k: 'rob', who: name, v }); }
    else if (q < .46) { const all = Object.keys(s.players).filter(n => n !== name), to = []; for (let j = 0; j < 3 && all.length; j++) to.push(all.splice(Math.floor(rand() * all.length), 1)[0]); const v = 200; let paid = 0; for (const n of to) { if (p.cash < v) break; p.cash -= v; paid += v; s.players[n].cash += v; tell(s, n, now, { k: 'gift', who: name, v }); } ev.push({ k: 'gift', to, v: paid }); }
    else if (q < .54) { const v = ten(3000 * up); p.cash += v; ev.push({ k: 'gain', id: 'big', v }); say(s, now, { k: 'big', who: name, v }); }
    else { const v = ten((300 + Math.floor(rand() * 13) * 100) * up); p.cash += v; ev.push({ k: 'gain', id: 'red', v }); }
  } else if (T.k === 'lot') {
    const q = rand(), mine = owned(s, name).filter(j => s.tiles[j].lv < TOP);
    if (q < .2 && mine.length) { const j = pick(mine), t = s.tiles[j]; t.v += ten(t.v * UP); t.lv++; ev.push({ k: 'grow', i: j }); }
    else if (q < .42) { p.rolls++; ev.push({ k: 'again' }); }
    else if (q < .6 && first) { p.pos = pick([5, 18]); ev.push({ k: 'ride', from: i, to: p.pos }); land(s, name, p, now, rand, ev, false); }
    else if (q < .74) { const v = lose(s, p, Math.min(3000, Math.max(200, p.cash * .06))); ev.push({ k: 'fix', v }); }
    else if (q < .84 && first) { p.pos = 13; ev.push({ k: 'chase', from: i, to: 13 }); land(s, name, p, now, rand, ev, false); }
    else { const v = ten(1200 * up); p.cash += v; ev.push({ k: 'gain', id: 'lot', v }); }
  }
}
/** 買賣：站著的那格、每次停下只能做一次；cost 是玩家看到的價錢，對不上（剛好有人先買走）就退回 */
export function trade(s, name, now, i, cost) {
  const p = visit(s, name, now), d = deal(s, name, i, now);
  if (p.pos !== i || !p.can) return { ok: false, error: '要停在這一格才能買賣' };
  if (!d) return { ok: false, error: '這間店已經蓋到最大了' }; if (d.k === 'full') return { ok: false, error: `一個人最多顧 ${MAX_SHOPS} 間店` }; if (d.k === 'safe') return { ok: false, error: '剛換老闆，還在保護期' };
  if (d.cost !== cost) return { ok: false, error: '價錢剛剛變了，請再看一次' }; if (p.cash < d.cost) return { ok: false, error: '現金不夠' };
  p.cash -= d.cost; p.can = false; const t = s.tiles[i];
  if (d.k === 'buy') s.tiles[i] = { o: name, lv: 1, v: d.v, at: now, end: now + LEASE };
  else if (d.k === 'up') { t.lv++; t.v = d.v; t.end = now + LEASE; }
  else { const o = s.players[t.o]; if (o) o.cash += d.cost; tell(s, t.o, now, { k: 'take', who: name, i, v: d.cost }); s.tiles[i] = { ...t, o: name, v: d.v, at: now, end: now + LEASE }; }
  say(s, now, { k: d.k, who: name, i, v: d.cost, ...(d.o ? { o: d.o } : {}), lv: s.tiles[i].lv }); return { ok: true, k: d.k, cost: d.cost };
}
/** 結算後某人可以領多少 */
export function prizeOf(s, name, now) { const S1 = SEASONS.find(x => x.id === s.season), p = s.players[name]; if (!p || S1?.trial || now < S1.to || p.plays < PRIZE_MIN || p.claimed) return 0; return PRIZE(rankOf(s).findIndex(x => x.n === name) + 1); }
