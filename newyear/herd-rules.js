// 走春牧羊的規則：撿毛球、種進花盆、走路讓牠長大、拔出小羊、羊走過開花。前台和 Worker（worker/src/newyear-herd.ts）共用。
// 前台先照規則做給玩家看，每十幾秒把「做了哪些事」送到雲端再做一次，以雲端的結果為準。
import OLDPARKS from './herd-parks.js?v=68';
import { FIELDS as NEWPARKS, land, noise, lawn, onTile, paved, place, places, rand, hash, parkAt, shore, zoneOf, MAP, START, street, toRoad } from './herd-map.js?v=68';
export * from './herd-breeds.js?v=68';
import * as World from './herd-map.js?v=68'; export { World };   // 規則實際用的那一份地圖：雲端、測試、工具要從這裡拿，網址不同會變成兩份
import { BREEDS, draw, KINDS, localBall, seasonBall, special } from './herd-breeds.js?v=68';
const FIELDS = [...OLDPARKS, ...NEWPARKS];   // 公園花田：舊地圖的在前面，編號不變
export const HOUR = 3600000, SLOT = 6 * HOUR, GRID = 820, OUT = 16, IDLE = 3600 / HOUR, SPEED = 172, FIRST = 4000, METRE = 40, REACH = 260;
/** 羊越多花盆越多：[需要幾隻, 花盆數] */
export const POTS = [[0, 2], [12, 3], [30, 4]];
export const sheepOf = p => KINDS.reduce((a, k) => a + (p.sheep[k] || 0), 0), potsOf = p => POTS.filter(q => sheepOf(p) >= q[0]).at(-1)[1], morePot = p => POTS.find(q => sheepOf(p) < q[0]) || null;

/** 採集能力：拔出的小羊越多等級越高，籃子越大 [累計拔幾隻, 籃子幾格] */
export const SACK = [[0, 10], [6, 15], [15, 20], [35, 25], [65, 30], [105, 35], [150, 40], [230, 45], [340, 50], [480, 55], [650, 60], [1000, 65], [1600, 70], [2500, 75], [4000, 80]];
/** 搬貨能力：派羊搬貨的趟數越多等級越高，隊伍變多、會搬新的貨（CARGO 的 lv）[累計幾趟, 同時幾隊, 搬運快幾成（沒寫就是 0）]。只能往後加，改前面的會讓人降級 */
export const HAUL = [[0, 3], [5, 3], [15, 3], [30, 4], [55, 4], [90, 5], [140, 5], [210, 6], [300, 6], [600, 6, .1], [1200, 7, .1], [2400, 7, .2], [4000, 8, .2]];
const lvOf = (l, n) => l.filter(q => n >= q[0]).length;
export const sackLv = p => lvOf(SACK, p.pulled || 0), haulLv = p => lvOf(HAUL, p.sent || 0), bagMax = p => SACK[sackLv(p) - 1][1], teamsOf = p => HAUL[haulLv(p) - 1][1], hurryOf = p => HAUL[haulLv(p) - 1][2] || 0;
/** 採集能力到 MIX_LV 級，同一種毛球 3 顆可以換 1 顆高一級的（最高換到稀有） */
export const MIX = 3, MIX_LV = 3, canMix = (p, b) => sackLv(p) >= MIX_LV && (p.bag[b] || 0) >= MIX && BREEDS[b].tier < 2;

/* ───── 毛球：每 6 小時換一批，大家看到的位置一樣，各撿各的 ───── */
export const slotAt = now => Math.floor(now / SLOT);
const known = new Map(), covered = (x, y) => places(x - 270, y - 60, x + 270, y + 330).some(p => y < p.y + 40 && y > p.y - 310);
/** 這一格這一批的毛球；算過就記住 */
export function ball(i, j, slot) { const k = `${i},${j},${slot}`; if (!known.has(k)) { if (known.size > 4000) known.clear(); known.set(k, findBall(i, j, slot)); } return known.get(k); }
function findBall(i, j, slot) {
  if (rand(i, j, 500 + slot % 9973 * 7) > .92) return null; const k = 501 + slot % 9973 * 7; let x = 0, y = 0, q0 = 0, z = '';
  for (; q0 < 8; q0++) { x = (i + .1 + rand(i, j, k + q0 * 20) * .8) * GRID; y = (j + .1 + rand(i, j, k + 1 + q0 * 20) * .8) * GRID; const z0 = zoneOf(x, y); if (lawn(x, y) && !covered(x, y)) { z = 'bamboo'; break; } const o = toRoad(x, y, 700); if (!o) continue; const u = (rand(i, j, k + 3 + q0 * 20) - .5) * o.h * 1.1; x = o.X - o.ty * u; y = o.Y + o.tx * u; if (Math.floor(x / GRID) === i && Math.floor(y / GRID) === j && street(x, y) && !covered(x, y)) { z = [z0, ...[1, -1].map(g => zoneOf(o.X - o.ty * (o.h + 110) * g, o.Y + o.tx * (o.h + 110) * g))].find(v => v === 'beach' || v === 'bamboo') || ([1, -1].some(g => zoneOf(o.X - o.ty * (o.h + 420) * g, o.Y + o.tx * (o.h + 420) * g) === 'beach') ? 'beach' : z0); break; } } if (q0 > 7) return null;   // 公園草地上的就在原地，其他都在路面上，種類看旁邊是什麼地方；別藏在景點後面
  const close = places(x - 700, y - 700, x + 700, y + 700), night = slot % 4 > 1, b = special(rand(i, j, k + 9), { near: close.map(q => q.k.slice(2)), night, at: slot * SLOT }) || draw(rand(i, j, k + 2), rand(i, j, k + 6), { zone: z === 'bamboo' ? 'park' : z === 'beach' || z === 'sea' ? 'water' : z === 'main' ? 'main' : 'lane', spot: close.length > 0, night });   // 每 6 小時一批：台北時間 8 點、14 點、20 點、2 點換
  return { id: `${i},${j},${slot}`, b, x, y };
}
export function balls(x0, y0, x1, y1, slot, got) { const out = []; for (let j = Math.floor(y0 / GRID); j <= y1 / GRID; j++) for (let i = Math.floor(x0 / GRID); i <= x1 / GRID; i++) { const b = ball(i, j, slot); if (b && !got.includes(b.id) && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) out.push(b); } return out; }

/* ───── 貨物：派羊搬回辦公室。和毛球一樣每 6 小時換一批，各搬各的 ───── */
/** need：要幾份力氣；min：基本要幾分鐘；el：這種屬性的羊力氣加倍；rate：出現的機會；lv：搬貨能力幾級才會遇到（沒寫就是一開始） */
export const CARGO = {
  red: { n: '大紅包', need: 3, min: 2, gold: 50, rate: 24 }, cake: { n: '年糕', need: 4, min: 3, cake: 1, rate: 16 },
  plant: { n: '開運盆栽', need: 6, min: 4, cake: 1, balls: 1, el: 'wood', lv: 2, rate: 12 }, cracker: { n: '鞭炮串', need: 7, min: 5, gold: 150, el: 'fire', lv: 2, rate: 12 },
  goods: { n: '年貨籃', need: 7, min: 5, balls: 2, rate: 11 }, jar: { n: '醃菜甕', need: 10, min: 7, cake: 3, el: 'earth', lv: 3, rate: 9 },
  koi: { n: '年年有魚', need: 12, min: 9, balls: 3, el: 'water', lv: 4, rate: 7 }, gong: { n: '開運銅鑼', need: 12, min: 9, gold: 200, balls: 1, el: 'metal', lv: 5, rate: 5 },
  tang: { n: '大桔子', need: 12, min: 10, gold: 120, rare: 1, rate: 5 }, chest: { n: '聚寶箱', need: 18, min: 15, gold: 300, rare: 1, cake: 2, lv: 6, rate: 3 },
  tea: { n: '茶葉罐', need: 4, min: 3, grow: 12000, rate: 14 }, bag: { n: '福袋', need: 6, min: 4, luck: 1, rate: 12 },
  post: { n: '郵包', need: 5, min: 4, card: 1, lv: 2, rate: 9 }, drink: { n: '手搖飲箱', need: 6, min: 4, bell: 1, el: 'water', lv: 2, rate: 8 },
  lamp: { n: '燈籠串', need: 8, min: 6, balls: 1, grow: 20000, el: 'fire', lv: 3, rate: 9 }, cradle: { n: '小羊搖籃', need: 9, min: 8, lamb: 1, lv: 3, rate: 7 },
  bloom: { n: '迎春花車', need: 11, min: 9, local: 1, el: 'wood', lv: 4, rate: 8 }, pig: { n: '招財撲滿', need: 11, min: 9, gold: 400, el: 'metal', lv: 4, rate: 7 },
  season: { n: '節氣禮盒', need: 14, min: 12, season: 1, lv: 5, rate: 6 }, ore: { n: '玉石原礦', need: 15, min: 12, mid: 2, el: 'earth', lv: 7, rate: 6 },
  sky: { n: '許願天燈', need: 20, min: 15, rare: 2, el: 'fire', lv: 8, rate: 4 }, ship: { n: '七福寶船', need: 26, min: 20, gold: 600, rare: 1, local: 1, cake: 3, lv: 9, rate: 3 }
};
/** 福袋打開是哪一種，機會一樣 */
export const LUCK = [{ gold: 100 }, { cake: 3 }, { balls: 2 }, { mid: 1 }, { local: 1 }, { bell: 1 }, { rare: 1 }];
/** 這種貨送什麼：[種類, 完整說法, 地圖上的短說法]；畫面上所有獎勵文字都從這裡來 */
export const givesOf = g => [g.gold && ['gold', `${g.gold} 遊戲幣`, `${g.gold} 幣`], g.luck && ['luck', '打開才知道的驚喜', '驚喜'], g.season && ['season', '節氣羊毛球 1 顆', '節氣毛球'], g.local && ['local', '地方羊毛球 1 顆', '地方毛球'], g.rare && ['rare', `稀有毛球 ${g.rare} 顆`, `稀有毛球${g.rare > 1 ? '×' + g.rare : ''}`], g.mid && ['mid', `少見以上的毛球 ${g.mid} 顆`, `少見毛球×${g.mid}`], g.balls && ['balls', `毛球 ${g.balls} 顆`, `毛球×${g.balls}`], g.lamb && ['lamb', '小羊 1 隻', '小羊 1 隻'], g.card && ['card', '明信片 1 張', '明信片'], g.bell && ['bell', '加速鈴 30 分鐘', '加速鈴'], g.grow && ['grow', `每盆小羊少走 ${g.grow / METRE} 公尺`, '花盆長大'], g.cake && ['cake', `年糕 ${g.cake} 份`, `年糕×${g.cake}`]].filter(Boolean);
for (const k in CARGO) CARGO[k].get = givesOf(CARGO[k]).map(q => q[1]).join('、');
/** 離線導航可以指定搬哪些類型的貨：送的東西裡有這一項就算。傳說級是送稀有以上毛球的貨 */
export const LOADS = { top: { n: '傳說級', ok: g => g.rare }, gold: { n: '遊戲幣', ok: g => g.gold }, ball: { n: '毛球', ok: g => g.balls || g.mid || g.local || g.season || g.luck }, cake: { n: '年糕', ok: g => g.cake }, card: { n: '明信片', ok: g => g.card }, lamb: { n: '小羊', ok: g => g.lamb }, grow: { n: '加速長大', ok: g => g.grow || g.bell } };
/** 離線導航的設定：ball 最低撿到哪一級的毛球（0 常見～3 傳說）；card 明信片 all 都拿、new 只拿沒拿過的、off 不拿；load 要搬的類型，null 全部、空的就不搬 */
export const roamOf = p => p.roam || { ball: 0, card: 'all', load: null }, wants = (o, c) => !o.load || o.load.some(k => LOADS[k].ok(CARGO[c]));
export const YARD = 1700, FEED = 10000, GOLD_DAY = 5000, NEAR = 230, FIRST_TRIP = 40000, HOMEX = Math.round(START.x), HOMEY = Math.round(START.y);
const heaps = new Map(); onTile(() => { known.clear(); heaps.clear(); });   // 新的街道讀進來，附近的毛球和貨物重算
const pickLoad = (v, ok) => { const l = Object.keys(CARGO).filter(ok); let r = v * l.reduce((a, c) => a + CARGO[c].rate, 0); return l.find(c => (r -= CARGO[c].rate) < 0) || 'red'; };
/** 同一個位置，能力還不到的人看到的是一開始那幾種貨 */
export const forLv = (b, lv) => b && (CARGO[b.c].lv || 1) > lv ? { ...b, c: b.c0 } : b;
export function cargo(i, j, slot) { const k = `${i},${j},${slot}`; if (!heaps.has(k)) { if (heaps.size > 2000) heaps.clear(); heaps.set(k, findCargo(i, j, slot)); } return heaps.get(k); }
function findCargo(i, j, slot) {
  const k = 701 + slot % 9973 * 11, home = i === Math.floor(START.x / YARD) && j === Math.floor(START.y / YARD); if (!home && rand(i, j, k) > .74) return null;
  for (let q = 0; q < (home ? 40 : 9); q++) {
    let x = (i + .1 + rand(i, j, k + 1 + q * 3) * .8) * YARD, y = (j + .1 + rand(i, j, k + 2 + q * 3) * .8) * YARD; const o = toRoad(x, y, 900); if (!o) continue; const g = rand(i, j, k + 4) < .5 ? 1 : -1; x = o.X - o.ty * (o.h + 34) * g; y = o.Y + o.tx * (o.h + 34) * g; if (Math.floor(x / YARD) !== i || Math.floor(y / YARD) !== j || !soil(x, y) || toRoad(x, y).d < 34 || paved(x, y) || covered(x, y)) continue;   // 放在路邊的草地上
    const c = home ? 'red' : pickLoad(rand(i, j, k + 3), () => true), c0 = home ? 'red' : pickLoad(rand(i, j, k + 5), n => !CARGO[n].lv); return { id: `${i},${j},${slot}`, c, c0, x, y };
  }
  return null;
}
export function cargos(x0, y0, x1, y1, slot, took, lv = HAUL.length) { const out = []; for (let j = Math.floor(y0 / YARD); j <= y1 / YARD; j++) for (let i = Math.floor(x0 / YARD); i <= x1 / YARD; i++) { const b = forLv(cargo(i, j, slot), lv); if (b && !took.includes(b.id) && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) out.push(b); } return out; }
export const power = b => BREEDS[b].power, countOf = t => KINDS.reduce((a, k) => a + (t[k] || 0), 0), powerOf = (t, c) => KINDS.reduce((a, k) => a + (t[k] || 0) * powerAt(k, c), 0);
/** 一隻羊搬這種貨出幾份力：屬性對了加倍 */
export const powerAt = (k, c) => power(k) * (c && CARGO[c].el === BREEDS[k].type ? 2 : 1);
/** 帶出門的羊留一隻陪人，其他一起搬不搬得動 */
export const canCarry = (flock, c) => { const l = flock.map(k => powerAt(k, c)); return l.length > 1 && l.reduce((a, b) => a + b, 0) - Math.min(...l) >= CARGO[c].need; };
/** 多派羊會更快，最多快一倍；離辦公室越遠越久；第一趟很快 */
export const tripMs = (b, team, first, hurry = 0) => first ? FIRST_TRIP : Math.round((1 - hurry) * (CARGO[b.c].min * 60 + Math.hypot(b.x - HOMEX, b.y - HOMEY) / 90) * 1000 * Math.max(1 / FASTEST, Math.min(1, CARGO[b.c].need / Math.max(1, powerOf(team, b.c)))));
export const tripsOf = p => p.trips || [], back = (q, now) => now >= q.at + q.ms;
export const awayOf = p => { const o = { ...p.guard }; for (const q of tripsOf(p)) for (const k in q.t) o[k] = (o[k] || 0) + q.t[k]; return o; };
export const dayOf = now => Math.floor((now + 8 * HOUR) / (24 * HOUR));
/** 今天還能從走春牧羊領多少遊戲幣；另外還有所有小遊戲合計的每日上限（worker/src/game-gold.ts） */
export const goldLeft = (p, now) => Math.max(0, GOLD_DAY - (p.gday === dayOf(now) ? p.gold || 0 : 0));

/* ───── 開放新區：外圈有霧，全公司種的花夠多就散開一圈 ───── */
/** at：全公司累計種幾朵花開放；r：離辦公室多遠以內走得到；a：這一區有什麼 */
export const RIDE_NEAR = 900;   // 雲端認定「在站旁邊」的距離，比畫面上按鈕出現的距離寬一點
export const AREAS = [
  { n: '辦公室周邊', at: 0, r: 4500, a: '復興北路、民生東路的巷子，有梅花羊、金桔羊、雪花羊' },
  { n: '南京復興', at: 8000, r: 7500, a: '捷運中山國中站、南京復興站' },
  { n: '小巨蛋與夜市', at: 30000, r: 11000, a: '小巨蛋、遼寧街夜市' },
  { n: '榮星與松山機場', at: 80000, r: 14500, a: '榮星花園、松山機場、捷運行天宮站' },
  { n: '行天宮與東區', at: 160000, r: 18500, a: '行天宮、捷運忠孝復興站、百貨公司' },
  { n: '民生三民', at: 280000, r: 23000, a: '捷運南京三民站、國父紀念館站、建國花市' },
  { n: '市中心', at: 450000, r: 41000, a: '台北 101、台北車站、中正紀念堂、美麗華摩天輪' },
  { n: '士林與公館', at: 650000, r: 51500, a: '士林夜市、台灣大學、公館夜市' },
  { n: '萬華與故宮', at: 1200000, r: 63000, a: '艋舺龍山寺、故宮博物院、內湖' },
  { n: '南港與文山', at: 3000000, r: 90000, a: '台北市立動物園、南港、木柵、天母' },
  { n: '北投', at: 6000000, r: 160000, a: '北投溫泉、新北投、關渡平原' }
];
/* ───── 搭捷運：走到捷運站旁邊，直接到另一個已開放的站。照真實路線的順序排，只用來選站；免費，搭車不算走路 ───── */
export const RAIL = [
  { n: '文湖線', c: '#b5792a', l: '動物園 木柵 萬芳社區 萬芳醫院 辛亥 麟光 六張犁 科技大樓 大安 忠孝復興 南京復興 中山國中 松山機場 大直 劍南路 西湖 港墘 文德 內湖 大湖公園 葫洲 東湖 南港軟體園區 南港展覽館' },
  { n: '淡水信義線', c: '#d9142c', l: '廣慈 象山 台北101 信義安和 大安 大安森林公園 東門 中正紀念堂 台大醫院 台北車站 中山 雙連 民權西路 圓山 劍潭 士林 芝山 明德 石牌 唭哩岸 奇岩 北投 新北投' },
  { n: '松山新店線', c: '#0b8457', l: '南京三民 小巨蛋 南京復興 松江南京 中山 北門 西門 小南門 中正紀念堂 古亭 台電大樓 公館 萬隆 景美' },
  { n: '中和新蘆線', c: '#e08a00', l: '大橋頭 民權西路 中山國小 行天宮 松江南京 忠孝新生 東門 古亭' },
  { n: '板南線', c: '#0a69b3', l: '南港展覽館 昆陽 後山埤 永春 國父紀念館 忠孝復興 忠孝新生 善導寺 台北車站 西門 龍山寺' }
].map(q => ({ ...q, l: q.l.split(' ') }));
const HALT = { 台北車站: '台北車站', 小巨蛋: '小巨蛋', 松山機場: '松山機場' }, SEEN = ['arena', 'airport', 'xing', 'night', 'creative', 'stadium', 'brewery', 'hall', 'art', 'museum', '101', 'palace', 'grand', 'cks', 'lungshan', 'zoo', 'wheel', 'spring', 'campus'];
/** 站名 → { i 景點編號, n 站名, x, y, by 旁邊的大景點, lines 有哪幾條線 } */
export const STOPS = new Map();
for (const [k, q] of RAIL.entries()) for (const n of q.l) { const had = STOPS.get(n); if (had) { had.lines.push(k); continue; } const e = World.SPOTS.find(v => v.n === (HALT[n] || `捷運${n}站`)); if (!e) continue; let by = '', d = 6000; for (const v of World.SPOTS) { const z = Math.hypot(v.x - e.x, v.y - e.y); if (v !== e && z < d && SEEN.includes(v.k.slice(2)) && v.n !== n) { d = z; by = v.n; } } STOPS.set(n, { i: e.i, n, x: e.x, y: e.y, by, lines: [k] }); }
const HALTS = new Map([...STOPS.values()].map(q => [q.i, q])); export const stopAt = i => HALTS.get(i);
/** 出站站在哪裡：景點門口最近的路 */
export function exitOf(q) {
  const x = Math.round(q.x), y = Math.round(q.y + 60); if (World.street(x, y)) return { x, y }; const o = World.toRoad(x, y, 700); if (!o) return null;
  for (let r = 0; r < 40; r += 4) for (let a = 0; a < 8; a++) { const X = Math.round(o.x + Math.cos(a * Math.PI / 4) * r), Y = Math.round(o.y + Math.sin(a * Math.PI / 4) * r); if (World.street(X, Y)) return { x: X, y: Y }; } return null;   // 路邊的點取整數後可能剛好踩出去，往旁邊挪一點
}
export const stopOpen = (q, area) => clear(q.x, q.y, area);
/** 搭車：人要在某一站旁邊，那一站也要開放了。前台（沒登入）和雲端共用；要先讀好那附近的街道 */
export function ride(p, to, area) {
  const q = stopAt(to); if (!q) return { error: '沒有這一站' }; if (!stopOpen(q, area)) return { error: '這一站還有霧，過不去' };
  let at = null, d = RIDE_NEAR; for (const v of HALTS.values()) { const e = Math.hypot(v.x - p.x, v.y + 50 - p.y); if (e < d) { d = e; at = v; } } if (!at) return { error: '走到捷運站旁邊再搭車' }; if (at === q) return { error: '你已經在這一站了' };
  const o = exitOf(q); if (!o) return { error: '這一站現在不能出站' }; p.x = o.x; p.y = o.y; return { n: q.n };
}
export const AREA_GIFT = 2, areaOf = n => AREAS.findLastIndex(q => n >= q.at);
/** 離霧還有多遠：正數在霧裡。邊緣有一點彎曲才自然；r 可以給中間值，散霧動畫用 */
export const fogAt = (x, y, r) => Math.max(shore(x, y) + 60, Math.hypot(x - HOMEX, y - HOMEY) - r - Math.min(r, 23000) * (noise(x, y, 2600, 410) - .5) * .16);   // 地圖外永遠是霧
export const clear = (x, y, area, slack = 0) => fogAt(x, y, AREAS[area].r) < slack;
/** 人在霧裡、或還站在舊地圖的位置，就回辦公室 */
export function goHome(p, area) { const old = p.map !== MAP; p.map = MAP; if (!old && clear(p.x, p.y, area, 60)) return false; p.x = Math.round(START.x); p.y = Math.round(START.y + 60); return true; }

/* ───── 同事：走近打招呼，每人每天一次；前幾次你拿到對方羊群的毛球，對方收到年糕 ───── */
export const HAIL = 200, GREETS = 5, TREATS = 3, metOf = (p, now) => p.met?.d === dayOf(now) ? p.met.l : [];

/* ───── 明信片：走到景點拿，每種景點有白天的，有些還有夜晚的；公園花田的四張要花田盛開才拿得到；可以寄給同事 ───── */
export const CARDS = {
  'farm-d': ['羊咩牧場', '花田放風'], 'farm-n': ['羊咩牧場', '星空下的羊圈'], 'temple-d': ['福安宮', '新年第一炷香'], 'temple-n': ['福安宮', '廟口放天燈'], 'market-d': ['大花市', '春天擺滿攤'], 'market-n': ['大花市', '夜裡買花去'],
  'street-d': ['紅磚老街', '老街慢慢走'], 'street-n': ['紅磚老街', '燈籠亮起來'], 'tea-d': ['竹露茶亭', '竹林泡壺茶'], 'tea-n': ['竹露茶亭', '螢火蟲作伴'], 'gate-d': ['迎春牌樓', '過橋迎春'], 'gate-n': ['迎春牌樓', '煙火滿天'],
  'office-d': ['凱曜辦公室', '上班前先放羊'], 'arena-d': ['小巨蛋', '今晚看演唱會'], 'airport-d': ['松山機場', '圍牆邊看飛機'], 'xing-d': ['行天宮', '新年求平安'],
  'mrt-d': ['捷運站', '坐捷運去放風'], 'night-d': ['夜市', '從頭吃到尾'], 'creative-d': ['松山文創園區', '今天來寫生'], 'mall-d': ['百貨公司', '新年大採買'],
  'stadium-d': ['田徑場', '新年第一圈'], 'arena-n': ['小巨蛋', '燈光下加油'], 'brewery-d': ['啤酒廠', '一起滾木桶'], 'brewery-n': ['啤酒廠', '露天音樂會'], 'cafe-d': ['巷弄咖啡店', '樹下吃蛋糕'], 'cafe-n': ['巷弄咖啡店', '亮燈的街角'],
  'hall-d': ['國父紀念館', '廣場放風箏'], 'hall-n': ['國父紀念館', '屋頂上的煙火'], 'art-d': ['華山文創園區', '一起畫牆壁'], 'art-n': ['華山文創園區', '草地看電影'], 'museum-d': ['美術館', '我也是雕像'], 'museum-n': ['美術館', '星空下的白盒子'],
  'park-d': ['公園花田', '花田裡野餐'], 'cherry-d': ['公園花田', '櫻花樹下合照'], 'firefly-n': ['公園花田', '螢火蟲之夜'], 'lake-n': ['公園花田', '湖邊放水燈'],
  '101-d': ['台北 101', '爬上象山看日落'], 'station-d': ['台北車站', '拉著行李去旅行'], 'palace-d': ['故宮博物院', '翠玉白菜好想吃'], 'grand-d': ['圓山大飯店', '紅毯上跳支舞'], 'cks-d': ['中正紀念堂', '大廣場放風箏'], 'lungshan-d': ['艋舺龍山寺', '提燈籠祈福'],
  'zoo-d': ['動物園', '跟熊貓打招呼'], 'wheel-d': ['美麗華摩天輪', '最高的地方看夜景'], 'spring-d': ['北投溫泉', '泡湯暖呼呼'], 'campus-d': ['大學校園', '椰林大道騎車']
};
export const PARKCARDS = ['park-d', 'cherry-d', 'firefly-n', 'lake-n'], DECK = Object.keys(CARDS), CARD_NEAR = 250, CARD_DAY = 8, POSTS = 5, LETTERS = 12, NIGHT = .35;
export const WISHES = ['新年快樂，萬事如意！', '這裡好漂亮，下次一起來！', '祝你羊羊得意，好事成雙！', '工作辛苦了，記得休息喔！', '恭喜發財，紅包拿來！', '謝謝你這一年的幫忙！'];
/** 集到幾張送什麼 */
export const SETS = [{ n: 4, cake: 3, get: '年糕 3 份' }, { n: 8, rare: 1, get: '稀有毛球 1 顆' }, { n: 12, rare: 2, get: '稀有毛球 2 顆' }, { n: 16, cake: 5, get: '年糕 5 份' }, { n: 20, rare: 3, get: '稀有毛球 3 顆' }, { n: 24, cake: 8, get: '年糕 8 份' }, { n: 28, rare: 3, get: '稀有毛球 3 顆' }, { n: 32, cake: 10, get: '年糕 10 份' }, { n: 36, rare: 5, get: '稀有毛球 5 顆' }, { n: 40, cake: 12, get: '年糕 12 份' }, { n: 46, rare: 6, get: '稀有毛球 6 顆' }];
export const cardsOf = p => p.cards || {}, cardCount = p => DECK.filter(k => k in cardsOf(p)).length, spotsOf = (p, now) => p.spots?.d === dayOf(now) ? p.spots.l : [], postedOf = (p, now) => p.posted?.d === dayOf(now) ? p.posted.l : [];
/** 這個景點今天送哪一張；每天會換，夜晚的比較少 */
export function cardAt(i, j, now) { const q = Number.isInteger(i) && Number.isInteger(j) ? place(i, j) : null; if (!q) return null; const k = q.k.slice(2); return { c: k + (`${k}-n` in CARDS && rand(i, j, 900 + dayOf(now) % 9973 * 3) < NIGHT ? '-n' : '-d'), x: q.x, y: q.y + 50 }; }

/* ───── 景點大花：大家在同一個景點旁邊走，花力種滿就開一朵大花，開一天，走到的人都能收一份禮 ───── */
/** r：離景點多近算；ms：開多久；help：出多少花力算有幫忙；day：每天最多收幾朵；cake：幫忙的人多拿幾份年糕 */
export const GRAND = { r: 560, need: 1000, big: 2000, ms: 24 * HOUR, help: 100, day: 5, cake: 2 };
const FAMOUS = ['office', 'arena', 'airport', 'xing', 'mrt', 'night', 'creative', 'mall', 'stadium', 'brewery', 'hall', 'art', 'museum', '101', 'station', 'palace', 'grand', 'cks', 'lungshan', 'zoo', 'wheel', 'spring'], famous = i => FAMOUS.includes(place(i, 0)?.k.slice(2)), COMMON = ['plum', 'orange', 'bamboo', 'snow', 'sea'];
export const grandNeed = i => famous(i) ? GRAND.big : GRAND.need;
/** 第 i 個景點第 r 朵大花是哪一種（用羊的品種表示，送的毛球是同一家的羊）；有名的景點才開得出稀有的 */
export const grandKind = (i, r) => famous(i) && rand(i, r, 951) < .3 ? hash(i, r, 952) % 2 ? 'gold' : 'lion' : COMMON[hash(i, r, 953) % COMMON.length];
/** 這朵大花送哪一種毛球：同一家的羊裡挑，越稀有越難；每個人收到的一樣 */
export function grandBall(i, r) { const f = grandKind(i, r), w = f === 'gold' || f === 'lion' ? [0, 0, 1, .15] : [5, 3, 1, .12], l = KINDS.filter(k => BREEDS[k].like === f && w[BREEDS[k].tier]), all = l.reduce((a, k) => a + w[BREEDS[k].tier], 0); let q = rand(i, r, 954) * all; for (const k of l) if ((q -= w[BREEDS[k].tier]) < 0) return k; return f; }
/** 現在的樣子 [第幾朵, 花力, 什麼時候開的（0 還沒開）, 幾個人幫忙]；開滿一天就謝了，換下一朵從頭種 */
export const grandAt = (g, i, now) => { const q = Object.hasOwn(g, i) && g[i]; return !q ? [0, 0, 0, 0] : q[2] && now >= q[2] + GRAND.ms ? [q[0] + 1, 0, 0, 0] : [...q]; };
/** 替景點加花力；回傳有沒有算進去 */
export function tend(g, p, i, n, now) {
  if (!place(i, 0) || !(n > 0)) return false; const q = grandAt(g, i, now); if (q[2]) return false; const a = p.aid?.[i], had = a?.[0] === q[0] ? a[1] : 0;
  p.aid = { ...p.aid, [i]: [q[0], had + n] }; if (had < GRAND.help && had + n >= GRAND.help) q[3]++; q[1] = Math.min(grandNeed(i), q[1] + n); if (q[1] >= grandNeed(i)) q[2] = now; g[i] = q; return true;
}
export const grandGot = (p, i, r) => !!p.big?.l.includes(`${i},${r}`), grandDay = (p, now) => p.big?.d === dayOf(now) ? p.big.n : 0;

/* ───── 公園花田：大家在公園裡種花、走過花叢都算花力，種滿就盛開七天，謝了再從頭種下一輪 ───── */
/** help：出多少花力才能收禮；day：每天最多收幾份；steps：三個階段（at 是進度比例）送什麼 */
export const FIELD = { ms: 7 * 24 * HOUR, help: 150, day: 8, steps: [{ at: .3, n: '發芽', cake: 1, get: '年糕 1 份' }, { at: .6, n: '半開', ball: 1, get: '毛球 1 顆' }, { at: 1, n: '盛開', rare: 1, cake: 2, card: 1, get: '稀有毛球 1 顆、年糕 2 份、公園明信片' }] };
/** 第 i 座公園的花田：n 名字、x y 立牌在哪、cap 最多種得下幾朵；太小的公園不算花田 */
export const fieldOk = i => FIELDS[i]?.[3] >= 100, fieldInfo = i => { const [n, x, y, cap] = FIELDS[i]; return { i, n, x, y, cap }; }, FIELDLIST = FIELDS.map((_, i) => i).filter(fieldOk);
export const fieldNeed = i => { const c = FIELDS[i][3]; return c < 500 ? 2000 : c < 2000 ? 4000 : c < 10000 ? 8000 : 16000; };
/** 現在的樣子 [第幾輪, 花力, 什麼時候盛開的（0 還沒）, 幾個人幫忙] */
export const fieldAt = (g, i, now) => { const q = Object.hasOwn(g, i) && g[i]; return !q ? [0, 0, 0, 0] : q[2] && now >= q[2] + FIELD.ms ? [q[0] + 1, 0, 0, 0] : [...q]; };
/** 到第幾個階段了：0～3 */
export const fieldStep = (i, q) => q[2] ? 3 : FIELD.steps.filter(s => q[1] >= fieldNeed(i) * s.at).length;
export function growField(g, p, i, n, now) {
  if (!fieldOk(i) || !(n > 0)) return false; const q = fieldAt(g, i, now); if (q[2]) return false; const a = p.plot?.[i], mine = a?.[0] === q[0] ? a : [q[0], 0, 0], v = mine[1] + n;
  p.plot = { ...p.plot, [i]: [q[0], v, mine[2]] }; if (mine[1] < FIELD.help && v >= FIELD.help) q[3]++; q[1] = Math.min(fieldNeed(i), q[1] + n); if (q[1] >= fieldNeed(i)) q[2] = now; g[i] = q; return true;
}
export const fieldDay = (p, now) => p.reap?.d === dayOf(now) ? p.reap.n : 0;
/** 這座花田現在有哪幾份禮物可以收 */
export const fieldGifts = (p, i, q) => { const v = p.plot?.[i]; return v && v[0] === q[0] && v[1] >= FIELD.help ? FIELD.steps.map((_, s) => s).filter(s => s < fieldStep(i, q) && !(v[2] & 1 << s)) : []; };
export { parkAt };

/* ───── 玩家 ───── */
/* 散步模式：真的走了幾公尺。foot = { d 哪天, m 今天, a 累積, b 最遠一天, got 今天領過的目標, log 最近七天 [[哪天, 公尺]] } */
export const GOALS = [{ m: 500, cake: 1, get: '年糕 1 份' }, { m: 1000, cake: 2, ball: 1, get: '年糕 2 份、毛球 1 顆' }, { m: 3000, rare: 1, get: '稀有毛球 1 顆' }];
export const footOf = (p, now) => { const f = p.foot || { a: 0, b: 0, log: [] }, d = dayOf(now); return f.d === d ? f : { ...f, d, m: 0, got: [] }; };
export function stroll(p, m, now) { if (!(m > 0)) return; const f = footOf(p, now), v = f.m + m; p.foot = { d: f.d, m: v, a: f.a + m, b: Math.max(f.b, v), got: f.got, log: [...f.log.filter(q => q[0] > f.d - 7 && q[0] !== f.d), [f.d, Math.round(v)]] }; }
/* 每日任務：每天三項，走路、養羊、外出各抽一項，大家一樣，台北時間半夜換。
   p.day = { d 哪天, w b u s 當天開始時的步數、花數、拔羊數、派羊數, pick 今天撿幾顆, got 領過哪幾份 }，做了多少用現在減掉開始時的；p.days 三項都領過的天數 */
export const TASKS = {
  walk: { n: '走 1,000 公尺', to: 1000, g: 0, of: (p, d) => (p.walk - d.w) / METRE }, bloom: { n: '種花和澆花 1,500 朵', to: 1500, g: 0, of: (p, d) => p.blooms - d.b }, water: { n: '幫開著的花澆水 300 朵', to: 300, g: 0, of: (p, d, now) => wateredToday(p, now) },
  pick: { n: '撿 8 顆毛球', to: 8, g: 1, of: (p, d) => d.pick }, pull: { n: '拔出 3 隻小羊', to: 3, g: 1, of: (p, d) => p.pulled - d.u },
  send: { n: '派羊搬 3 趟貨', to: 3, g: 2, of: (p, d) => (p.sent || 0) - d.s }, card: { n: '到 2 個景點拿明信片', to: 2, g: 2, of: (p, d, now) => spotsOf(p, now).length }
};
export const TASK_GIFT = { gold: 100, cake: 1 }, TASK_ALL = { gold: 300, week: 7 };
/** 換日就重記起點；每次加步數、花數之前要先叫 */
export function today(p, now) { const d = dayOf(now); if (p.day?.d !== d) p.day = { d, w: p.walk, b: p.blooms, u: p.pulled, s: p.sent || 0, pick: 0, got: [] }; return p.day; }
export const tasksOn = d => [0, 1, 2].map(g => { const l = Object.keys(TASKS).filter(k => TASKS[k].g === g); return l[rand(d, g, 977) * l.length | 0]; });
/** 今天的任務：三項加上全部完成的禮物（i 是 3）；done 可以領了、got 領過了 */
export function tasksOf(p, now) { const d = today(p, now), l = tasksOn(d.d).map((k, i) => { const q = TASKS[k], v = Math.max(0, Math.min(q.to, Math.floor(q.of(p, d, now)))); return { i, k, n: q.n, to: q.to, v, done: v >= q.to, got: d.got.includes(i) }; }), v = l.filter(q => q.done).length; return [...l, { i: 3, k: 'all', n: '三項都完成', to: 3, v, done: v > 2, got: d.got.includes(3) }]; }
/** 發遊戲幣：每天在走春牧羊最多領 GOLD_DAY */
const earn = (p, n, now) => { const gold = Math.min(n, goldLeft(p, now)), d = dayOf(now); p.gold = (p.gday === d ? p.gold || 0 : 0) + gold; p.gday = d; return gold; };
export const newHerd = now => ({ v: 1, map: MAP, seq: 0, at: now, x: Math.round(START.x), y: Math.round(START.y + 60), walk: 0, blooms: 0, pulled: 0, got: [], bag: { white: 1, plum: 1 }, pots: [null, null], sheep: { white: 3, plum: 1, orange: 1 }, out: null, seen: ['white', 'plum', 'orange'] });
export const bagOf = p => KINDS.reduce((a, k) => a + (p.bag[k] || 0), 0);
/** 籃子算格子：同一種 STACK 顆疊一格。bagMax 是幾格；roomFor：這一種還放不放得下（還沒疊滿的那格可以繼續放） */
export const STACK = 3, cellsOf = n => Math.ceil((n || 0) / STACK), bagCells = p => KINDS.reduce((a, k) => a + cellsOf(p.bag[k]), 0), roomFor = (p, b) => (p.bag[b] || 0) % STACK > 0 || bagCells(p) < bagMax(p);
/** 花盆長了多少；放著每小時也會長 90 公尺 */
export const grown = (q, now) => Math.min(q.need, q.w + Math.max(0, now - q.at) * IDLE), ripe = (q, now) => !!q && grown(q, now) >= q.need;
/** 帶出門的羊：自己挑過就照挑的，不然力量大的先排，一樣大的各品種輪流，最多 16 隻 */
const RANKS = [...new Set(KINDS.map(k => BREEDS[k].power))].sort((a, b) => b - a).map(v => KINDS.filter(k => BREEDS[k].power === v).sort((a, b) => BREEDS[b].tier - BREEDS[a].tier));
export function flockOf(p) {
  const away = awayOf(p), home = {}; for (const k of KINDS) home[k] = Math.max(0, (p.sheep[k] || 0) - (away[k] || 0));
  if (p.out) { const l = []; for (const k of KINDS) for (let i = 0; i < Math.min(p.out[k] || 0, home[k]); i++) l.push(k); if (l.length) return l.slice(0, OUT); }
  const l = [], n = home; for (const g of RANKS) for (let any = 1; any && l.length < OUT;) { any = 0; for (const k of g) if (n[k] > 0 && l.length < OUT) { n[k]--; l.push(k); any = 1; } } return l;
}
/** 派羊時先幫忙選好的隊伍：力量拉到最大。搬這種貨出力最多的先上，加到需要的 FASTEST 倍為止（tripMs 最多快一倍，再多也不會更快），至少留一隻陪人 */
export const FASTEST = 2;
export function bestTeam(p, c) { const f = flockOf(p), t = {}; let left = CARGO[c].need * FASTEST; for (const k of [...f].sort((a, b) => powerAt(b, c) - powerAt(a, c)).slice(0, f.length - 1)) { if (left <= 0) break; t[k] = (t[k] || 0) + 1; left -= powerAt(k, c); } return t; }
/** 走了 w：花盆一起長 */
/** 加速鈴響著的那段路，小羊長得快；since 是這段路從什麼時候開始走的 */
export function stride(p, w, now = 0, since = now) { p.walk += w; const from = Math.max(since, (p.bell || 0) - SPEEDY.ms), on = !p.bell || !now ? 0 : from >= now ? Number(p.bell > now) : Math.max(0, Math.min(1, (p.bell - from) / (now - from))), v = w * (1 + on * (SPEEDY.x - 1)); for (const q of p.pots) if (q) q.w += v; }

/* ───── 商城：用遊戲幣買。價格和每天限量都在這裡，前台和雲端共用；扣錢只在雲端做 ───── */
export const SPEEDY = { ms: 30 * 60000, x: 1.5 };
/** day 每天最多買幾個；slot 是裝扮的位置（n 脖子、h 頭上、pot 花盆），買一次永久；card 是只能寄給同事的明信片 */
export const GOODS = {
  cake: { n: '年糕', price: 150, day: 3, d: '餵花盆，少走 250 公尺' }, bell: { n: '散步加速鈴', price: 500, day: 1, d: '30 分鐘內走路，小羊長大快 1.5 倍' }, ball: { n: '指定毛球', prices: [300, 600], day: 1, d: '從養過的常見、少見羊挑一種' },
  scarf: { n: '新年圍巾', price: 800, slot: 'n' }, collar: { n: '金鈴鐺領圈', price: 1200, slot: 'n' }, hat: { n: '紅色小帽子', price: 2000, slot: 'h' }, potb: { n: '青花瓷盆', price: 1000, slot: 'pot' }, potg: { n: '金元寶盆', price: 1500, slot: 'pot' },
  'luck-bow': { n: '羊羊拜年', price: 300, card: 1 }, 'luck-fire': { n: '煙火滿城', price: 300, card: 1 }, 'luck-gold': { n: '金元寶山', price: 300, card: 1 }, 'luck-pot': { n: '圍爐團圓', price: 300, card: 1 }
};
for (const k in GOODS) if (GOODS[k].card) CARDS[k] = ['祝福明信片', GOODS[k].n];   // 不算進收藏冊的張數
export const owns = (p, g) => (p.own || []).includes(g), boughtOf = (p, g, now) => p.shop?.d === dayOf(now) ? p.shop.n[g] || 0 : 0;
/** 買得到的毛球：養過的常見、少見羊 */
export const forSale = p => KINDS.filter(k => p.seen.includes(k) && !(BREEDS[k].term >= 0 || BREEDS[k].month) && GOODS.ball.prices[BREEDS[k].tier]);
export const priceOf = (g, b) => g === 'ball' ? GOODS.ball.prices[BREEDS[b]?.tier] : GOODS[g]?.price;
/** 買一樣東西；gold 是手上的遊戲幣。成功才改 p，回傳要扣多少 */
export function buy(p, gold, g, b, now) {
  const q = Object.hasOwn(GOODS, g) && GOODS[g]; if (!q) return { error: '沒有這樣商品' }; if (!q.day && owns(p, g)) return { error: '已經有了' };
  if (g === 'ball' && !forSale(p).includes(b)) return { error: '只能買養過的常見、少見毛球' }; if (q.day && boughtOf(p, g, now) >= q.day) return { error: '今天買完了，明天再來' }; if (g === 'ball' && !roomFor(p, b)) return { error: '籃子滿了，先種幾顆或丟掉不要的' };
  const price = priceOf(g, b); if (!(gold >= price)) return { error: `遊戲幣不夠，還差 ${(price - gold).toLocaleString('en-US')}` };
  if (q.day) p.shop = { d: dayOf(now), n: { ...(p.shop?.d === dayOf(now) ? p.shop.n : {}), [g]: boughtOf(p, g, now) + 1 } }; else p.own = [...(p.own || []), g];
  if (g === 'cake') p.cake = (p.cake || 0) + 1; else if (g === 'ball') p.bag[b] = (p.bag[b] || 0) + 1; else if (g === 'bell') p.bell = Math.max(now, p.bell || 0) + SPEEDY.ms; else if (q.slot) p.wear = { ...p.wear, [q.slot]: g };
  return { price };
}
/* ───── 導航一日券：用到當天晚上 12:00，不會自動再扣，一個禮拜（週一到週日）最多買 3 張。p.pass = { until 用到什麼時候, w 哪一週買的, n 那週買了幾張 }，p.nav = { l 還沒走到的景點, on 是不是正在走 } ───── */
export const PASS = { price: 10000, week: 3 }, NAVS = 10, DRIFT = 12 * HOUR;   // NAVS：一條路線最多幾站；DRIFT：離線最多幫忙走多久
export const passOn = (p, now) => (p.pass?.until || 0) > now, navOn = (p, now) => !!p.nav?.on && passOn(p, now);
const DAYMS = 24 * HOUR, midnight = t => Math.ceil((t + 8 * HOUR) / DAYMS) * DAYMS - 8 * HOUR, weekOf = now => Math.floor((dayOf(now) + 3) / 7);   // midnight：台北時間接下來的晚上 12:00；weekOf：週一換新的一週
/** 現在買會用到什麼時候：沒有券就是今天晚上 12:00，還沒到期就再往後一天 */
export const passEnd = (p, now) => passOn(p, now) ? midnight(p.pass.until) + DAYMS : midnight(now + 1);
/** 這個禮拜還能買幾張 */
export const passLeft = (p, now) => PASS.week - (p.pass?.w === weekOf(now) ? p.pass.n || 0 : 0);
/** 買一張。from 是按下去時看到的到期時間，對不上代表那次已經扣過（斷線重按），不再扣。to、price 是畫面上看到的新到期時間和價錢，不一樣就不扣 */
export function setPass(p, gold, from, to, price, now) {
  if (price !== PASS.price || !Number.isFinite(to)) return { error: '導航的規則更新了，重新整理後再買', price: 0 }; if (from !== (p.pass?.until || 0)) return { price: 0 };
  const left = passLeft(p, now), end = passEnd(p, now); if (left < 1) return { error: `這個禮拜的 ${PASS.week} 張買完了，下週一再買`, price: 0 }; if (to !== end) return { error: '剛好換日了，看一下新的到期時間再按一次', price: 0 };
  if (!(gold >= PASS.price)) return { error: `遊戲幣不夠，還差 ${(PASS.price - gold).toLocaleString('en-US')}`, price: 0 }; p.pass = { until: end, w: weekOf(now), n: PASS.week - left + 1 }; return { price: PASS.price };
}
/** 離線時人物照著路線走，最多可以走多遠；since 是上次存檔的時間 */
export const driftMax = (p, since, now) => p.nav?.on && p.nav.l.length ? Math.max(0, Math.min(DRIFT, Math.min(now, p.pass?.until || 0) - since)) / 1000 * SPEED : 0;
/** 做一件事，成功回 true 或小羊品種，不行回錯誤字串 */
export function act(p, a, now) {
  while (p.pots.length < potsOf(p)) p.pots.push(null); const day = today(p, now);
  if (a.k === 'task') {
    const q = tasksOf(p, now)[a.i]; if (!Number.isInteger(a.i) || !q) return { error: '沒有這個任務' }; if (q.got) return { error: '今天領過了' }; if (!q.done) return { error: '這個任務還沒做完' }; day.got = [...day.got, q.i];
    if (q.i < 3) { p.cake = (p.cake || 0) + TASK_GIFT.cake; return { i: q.i, id: `task-${day.d}-${q.i}`, gold: earn(p, TASK_GIFT.gold, now), coins: TASK_GIFT.gold, cake: TASK_GIFT.cake, b: '' }; }
    p.days = (p.days || 0) + 1; const t = p.days % TASK_ALL.week ? 1 : 2, b = draw(rand(day.d, p.days, 978), rand(day.d, p.days, 979), { min: t, max: t }); p.bag[b] = (p.bag[b] || 0) + 1; return { i: 3, id: `task-${day.d}-3`, gold: earn(p, TASK_ALL.gold, now), coins: TASK_ALL.gold, cake: 0, b };
  }
  if (a.k === 'pick') {
    const [i, j, s] = String(a.id).split(',').map(Number), slot = slotAt(now); if (!(s === slot || (s === slot - 1 && now % SLOT < 300000))) return { error: '毛球換新一批了' };
    const b = ball(i, j, s); if (!b || p.got.includes(b.id)) return { error: '這顆已經撿過了' }; if (!roomFor(p, b.b)) return { error: '籃子滿了，先種幾顆或丟掉不要的' };
    p.got = p.got.filter(g => Number(g.split(',')[2]) >= slot - 1).concat(b.id); p.bag[b.b] = (p.bag[b.b] || 0) + 1; day.pick++; return { b: b.b, x: b.x, y: b.y };
  }
  if (a.k === 'plant') { const i = Number(a.i), b = BREEDS[a.b] && a.b; if (!b || !(p.bag[b] > 0)) return { error: '籃子裡沒有這種毛球' }; if (!(i >= 0 && i < p.pots.length) || p.pots[i]) return { error: '這個花盆有東西了' }; p.bag[b]--; p.pots[i] = { b, w: 0, at: now, need: p.pulled + p.pots.filter(Boolean).length < 2 ? FIRST : BREEDS[b].need }; return { b }; }
  if (a.k === 'goal') { const i = Number(a.i), g = GOALS[i], f = footOf(p, now); if (!Number.isInteger(i) || !g || f.m < g.m) return { error: '還沒走到這個目標' }; if (f.got.includes(i)) return { error: '今天領過了' }; p.foot = { ...f, got: [...f.got, i] }; if (g.cake) p.cake = (p.cake || 0) + g.cake; const b = g.rare || g.ball ? draw(rand(f.d, p.pulled, 961 + i), rand(f.d, p.pulled, 971 + i), g.rare ? { min: 2 } : { max: 1 }) : ''; if (b) p.bag[b] = (p.bag[b] || 0) + 1; return { i, cake: g.cake || 0, b }; }
  if (a.k === 'drop') { const b = BREEDS[a.b] && a.b; if (!b || !(p.bag[b] > 0)) return { error: '籃子裡沒有這種毛球' }; p.bag[b]--; return { b }; }
  if (a.k === 'mix') { const b = BREEDS[a.b] && a.b; if (sackLv(p) < MIX_LV) return { error: `採集能力 ${MIX_LV} 級才能換` }; if (!b || !canMix(p, b)) return { error: `同一種要 ${MIX} 顆才能換` }; const t = BREEDS[b].tier + 1, n = p.mix = (p.mix || 0) + 1, w = draw(rand(n, p.pulled, 991), rand(n, p.pulled, 992), { min: t, max: t }); p.bag[b] -= MIX; p.bag[w] = (p.bag[w] || 0) + 1; return { b: w, from: b }; }
  if (a.k === 'field') {   // 花田到了沒、第幾輪由呼叫的人先查
    const { i, r, s } = a, v = Number.isInteger(i) && p.plot?.[i], q = FIELD.steps[s]; if (!q || !fieldOk(i)) return { error: '這裡沒有花田' }; if (!(v && v[0] === r && v[1] >= FIELD.help)) return { error: `在花田裡出過 ${FIELD.help} 點花力才能收` }; if (v[2] & 1 << s) return { error: '這份收過了' }; const n = fieldDay(p, now); if (n >= FIELD.day) return { error: `花田的禮物每天最多收 ${FIELD.day} 份` };
    p.plot = { ...p.plot, [i]: [v[0], v[1], v[2] | 1 << s] }; p.reap = { d: dayOf(now), n: n + 1 }; const won = q.ball || q.rare ? draw(rand(i, r, 995 + s), rand(i, r, 998 + s), q.rare ? { min: 2, zone: 'park' } : { max: 1, zone: 'park' }) : '', c = q.card ? PARKCARDS.map((_, k) => PARKCARDS[(hash(i, r, 994) + k) % PARKCARDS.length]).find(k => !(k in cardsOf(p))) || '' : '', cake = q.cake || 0;
    if (won) p.bag[won] = (p.bag[won] || 0) + 1; if (c) p.cards = { ...cardsOf(p), [c]: dayOf(now) }; if (cake) p.cake = (p.cake || 0) + cake; return { s, b: won, c, cake };
  }
  if (a.k === 'pull') { const i = Number(a.i), q = p.pots[i]; if (!q) return { error: '花盆是空的' }; if (!ripe(q, now)) return { error: '還沒長好' }; const fresh = !p.seen.includes(q.b); if (fresh) p.seen.push(q.b); p.sheep[q.b] = (p.sheep[q.b] || 0) + 1; if (p.out && flockOf(p).length < OUT) p.out[q.b] = (p.out[q.b] || 0) + 1; p.pots[i] = null; p.pulled++; const n = potsOf(p); const pot = n > p.pots.length; while (p.pots.length < n) p.pots.push(null); return { b: q.b, fresh, pot }; }
  if (a.k === 'feed') { const q = p.pots[Number(a.i)]; if (!(p.cake > 0)) return { error: '沒有年糕了' }; if (!q || ripe(q, now)) return { error: '這盆不用餵' }; p.cake--; q.w += FEED; return {}; }
  if (a.k === 'area') { const s = Math.floor(Number(a.s)); if (!(s > (p.area || 0) && s < AREAS.length)) return { error: '這一區的禮物領過了' }; p.area = s; p.cake = (p.cake || 0) + AREA_GIFT; return { cake: AREA_GIFT }; }
  if (a.k === 'card') {
    const [i, j] = String(a.id).split(',').map(Number), b = cardAt(i, j, now), l = spotsOf(p, now); if (!b) return { error: '這裡沒有明信片' }; const id = `${i},${j}`; if (l.includes(id)) return { error: '這裡今天拿過了，明天再來' }; if (l.length >= CARD_DAY) return { error: `明信片每天最多拿 ${CARD_DAY} 張` };
    p.spots = { d: dayOf(now), l: l.concat(id) }; const fresh = !(b.c in cardsOf(p)); if (fresh) p.cards = { ...cardsOf(p), [b.c]: dayOf(now) }; else p.cake = (p.cake || 0) + 1; return { c: b.c, fresh, cake: fresh ? 0 : 1 };
  }
  if (a.k === 'grand') {   // 花有沒有開、離得近不近由呼叫的人先查
    const { i, r } = a; if (!Number.isInteger(i) || !Number.isInteger(r) || r < 0 || !place(i, 0)) return { error: '這裡沒有大花' }; if (grandGot(p, i, r)) return { error: '這朵大花收過了' }; const n = grandDay(p, now); if (n >= GRAND.day) return { error: `大花的禮物每天最多收 ${GRAND.day} 份` };
    p.big = { d: dayOf(now), n: n + 1, l: [...(p.big?.l || []), `${i},${r}`].slice(-60) }; const b = grandBall(i, r), v = p.aid?.[i], help = v?.[0] === r && v[1] >= GRAND.help; p.bag[b] = (p.bag[b] || 0) + 1; if (help) p.cake = (p.cake || 0) + GRAND.cake; return { b, f: grandKind(i, r), help, cake: help ? GRAND.cake : 0 };
  }
  if (a.k === 'set') { const i = p.sets || 0, g = SETS[i], won = []; if (!g || cardCount(p) < g.n) return { error: '明信片還不夠' }; p.sets = i + 1; p.cake = (p.cake || 0) + (g.cake || 0); for (let n = 0; n < (g.rare || 0); n++) { const b = draw(rand(i * 8 + n, p.pulled, 981), rand(i * 8 + n, p.pulled, 982), { min: 2 }); p.bag[b] = (p.bag[b] || 0) + 1; won.push(b); } return { n: g.n, cake: g.cake || 0, balls: won }; }
  if (a.k === 'nav') {   // 設定整條路線；景點開放了沒由呼叫的人先查
    const l = (Array.isArray(a.l) ? a.l : []).map(Number).filter((i, n, q) => i !== q[n - 1]); if (!l.length) { p.nav = null; return {}; } if (a.on && !passOn(p, now)) return { error: '買了導航一日券才能用' }; if (l.length > NAVS) return { error: `一條路線最多 ${NAVS} 站` }; if (!l.every(i => Number.isInteger(i) && i >= 0 && World.place(i, 0))) return { error: '找不到這個景點' }; p.nav = { l, on: !!a.on }; return {};
  }
  if (a.k === 'roam') {   // 離線導航要拿什麼
    const { ball, card, load } = a.o || {}; if (!(Number.isInteger(ball) && ball >= 0 && ball < 4) || !['all', 'new', 'off'].includes(card) || !(load === null || Array.isArray(load) && load.every(k => Object.hasOwn(LOADS, k)))) return { error: '設定不正確' };
    p.roam = { ball, card, load: load && Object.keys(LOADS).filter(k => load.includes(k)) }; return {};
  }
  if (a.k === 'read') { p.mail = (p.mail || []).slice(Math.max(0, Math.floor(Number(a.n)) || 0)); return {}; }
  if (a.k === 'send') {   // 派身邊的羊去搬，至少留一隻
    const [i, j, s] = String(a.id).split(',').map(Number), slot = slotAt(now); if (!(s === slot || (s === slot - 1 && now % SLOT < 300000))) return { error: '貨物換新一批了' };
    const b = forLv(cargo(i, j, s), haulLv(p)), took = p.took || [], trips = tripsOf(p); if (!b || took.includes(b.id)) return { error: '這個已經搬過了' }; if (trips.length >= teamsOf(p)) return { error: `最多同時派 ${teamsOf(p)} 隊，先收貨` };
    const f = flockOf(p), t = {}; for (const k of KINDS) { const n = Math.floor(Number(a.t?.[k]) || 0); if (n > 0) { if (n > f.filter(v => v === k).length) return { error: '身邊沒有這麼多羊' }; t[k] = n; } }
    if (powerOf(t, b.c) < CARGO[b.c].need) return { error: `要 ${CARGO[b.c].need} 份力氣才搬得動` }; if (countOf(t) >= f.length) return { error: '至少留一隻羊陪你' };
    p.took = took.filter(g => Number(g.split(',')[2]) >= slot - 1).concat(b.id); const q = { id: b.id, c: b.c, t, at: now, ms: tripMs(b, t, !p.sent, hurryOf(p)) }; p.trips = trips.concat(q); p.sent = (p.sent || 0) + 1; if (p.out) for (const k in t) p.out[k] = Math.max(0, (p.out[k] || 0) - t[k]); return { trip: q };
  }
  if (a.k === 'claim') {
    const q = tripsOf(p).find(v => v.id === a.id); if (!q) return { error: '這一隊已經收過了' }; if (!back(q, now)) return { error: '羊還在路上' };
    p.trips = p.trips.filter(v => v !== q); if (p.out) for (const k in q.t) p.out[k] = (p.out[k] || 0) + Math.min(q.t[k], Math.max(0, OUT - flockOf(p).length));
    const [i, j, s] = q.id.split(',').map(Number), u = n => rand(i, j, n + s % 9973 * 5), luck = !!CARGO[q.c].luck, g = luck ? LUCK[u(821) * LUCK.length | 0] : CARGO[q.c], won = []; const give = b => { p.bag[b] = (p.bag[b] || 0) + 1; won.push(b); };
    for (let n = 0; n < (g.balls || 0); n++) give(draw(rand(i, j, 801 + s % 9973 * 5 + n), rand(i, j, 803 + s % 9973 * 5 + n), { max: 1 })); for (let n = 0; n < (g.rare || 0); n++) give(draw(u(805 + n * 2), u(806 + n * 2), { min: 2 }));
    for (let n = 0; n < (g.mid || 0); n++) give(draw(u(811 + n), u(813 + n), { min: 1 })); if (g.local) give(localBall(u(815), u(816))); if (g.season) give(seasonBall(u(817), p.seen, s * SLOT));
    let lamb = '', fresh = false, card = '', grow = 0, cake = g.cake || 0;
    if (g.lamb) { lamb = draw(u(818), u(819), { max: 1 }); fresh = !p.seen.includes(lamb); if (fresh) p.seen.push(lamb); if (p.out && flockOf(p).length < OUT) p.out[lamb] = (p.out[lamb] || 0) + 1; p.sheep[lamb] = (p.sheep[lamb] || 0) + 1; }
    if (g.card) { const l = DECK.filter(k => !PARKCARDS.includes(k) && !(k in cardsOf(p))); if (l.length) { card = l[u(820) * l.length | 0]; p.cards = { ...cardsOf(p), [card]: dayOf(now) }; } else cake += 3; }   // 都集滿了換年糕
    if (g.grow) { for (const v of p.pots) if (v && !ripe(v, now)) { v.w += g.grow; grow++; } if (!grow) cake++; }   // 花盆是空的換年糕
    if (g.bell) p.bell = Math.max(now, p.bell || 0) + SPEEDY.ms;
    if (cake) p.cake = (p.cake || 0) + cake; const gold = earn(p, g.gold || 0, now); return { c: q.c, gold, coins: g.gold || 0, full: !!g.gold && gold < g.gold, cake, balls: won, lamb, fresh, card, grow: grow ? g.grow : 0, bell: g.bell || 0, id: q.id };
  }
  if (a.k === 'wear') { const g = String(a.g || ''), s = String(a.s), q = Object.hasOwn(GOODS, g) && GOODS[g]; if (!['n', 'h', 'pot'].includes(s) || (g && (!q || q.slot !== s || !owns(p, g)))) return { error: '還沒有這個裝扮' }; p.wear = { ...p.wear, [s]: g }; return {}; }
  if (a.k === 'out') { if (a.o === null) { p.out = null; return {}; } const o = {}; let n = 0; for (const k of KINDS) { const v = Math.max(0, Math.min(p.sheep[k] || 0, Math.floor(Number(a.o?.[k]) || 0), OUT - n)); if (v) { o[k] = v; n += v; } } if (!n) return { error: '至少帶一隻羊' }; p.out = o; return {}; }
  return { error: '沒有這個動作' };
}

/* ───── 花：每 128 見方一格、格裡 25 個位置，存成 25 個字的字串（. 是空的，a～j 是花的種類）；16×16 格是一區 ───── */
export const CELL = 128, SIDE = 5, FULL = SIDE * SIDE, EMPTY = '.'.repeat(FULL), REGION = 16, KINDCHAR = 'abcdefghij';
export const regionOf = (gi, gj) => `${gi >> 4},${gj >> 4}`, indexOf = (gi, gj) => (gj & 15) * 16 + (gi & 15);
/** 第 s 個位置長在哪裡 */
export function bed(gi, gj, s) { const z = CELL / SIDE, a = gi * 25 + s % SIDE, b = gj * 25 + (s / SIDE | 0); return { x: gi * CELL + (s % SIDE + .1 + rand(a, b, 601) * .8) * z, y: gj * CELL + ((s / SIDE | 0) + .1 + rand(a, b, 602) * .8) * z, z: 24 + rand(a, b, 603) * 13, a: rand(a, b, 604) * 6.28 }; }
export const soil = (x, y) => { const l = land(x, y); return l.sea < -26 && l.river < -14; };
const LOCAL = [[0, 2, 9], [1, 5, 2], [4, 6, 2], [3, 7, 0], [8, 1, 6]];
export function kindOf(b, x, y, r) { const k = BREEDS[b].bloom; if (k[0] >= 0) return k[r * k.length | 0]; const l = LOCAL[Math.floor(noise(x, y, 1400, 400) * 4.99)]; return l[r * l.length | 0]; }
/** 把新種的花併進一區；已經有花的位置不蓋。回傳真的種下幾朵 */
/** 澆花：每天第一次走進有花的一塊地（128 見方，和存花的格子一樣），那裡有幾朵就加幾朵到自己的花數，最多 WATER 朵。
 *  p.water = { d 哪天, n 今天加了幾朵, c 區 → 64 個十六進位字，一個位元一塊地 }；n 是 0 時只記下來不加（空地自己種的，當天回頭走不再算） */
export const WATER = 10, wateredToday = (p, now) => p.water?.d === dayOf(now) ? p.water.n : 0;
export const soaked = (p, k, i, now) => p.water?.d === dayOf(now) && !!(parseInt(p.water.c[k]?.[i >> 2] || '0', 16) >> (i & 3) & 1);
export function pour(p, k, i, n, now) {
  if (soaked(p, k, i, now)) return 0; const d = dayOf(now); if (p.water?.d !== d) p.water = { d, n: 0, c: {} };
  const s = p.water.c[k] || '0'.repeat(64), h = i >> 2; p.water.c[k] = s.slice(0, h) + (parseInt(s[h], 16) | 1 << (i & 3)).toString(16) + s.slice(h + 1);
  n = Math.min(WATER, n); p.water.n += n; p.blooms += n; return n;
}
/** 花的時效：種下或澆水後開 7 天，一塊地一起算。l = { c 格 → 花, t 格 → 最後照顧的時間（小時） }；
 *  這個規則上線前種的花沒有記時間，從上線那時算起（BLOOM_FROM，改了會讓舊花提早或延後謝） */
export const BLOOM_LIFE = 7 * 24, WILT = 48, BLOOM_FROM = Math.floor(Date.UTC(2026, 11, 30, 15) / HOUR), hourOf = now => Math.floor(now / HOUR);
export const bloomLeft = (l, i, h) => (l.t?.[i] ?? BLOOM_FROM) + BLOOM_LIFE - h;
/** 照顧過這塊地：重新算 7 天。五小時內照顧過的不重記，少寫幾次雲端；回傳有沒有改 */
export function refresh(l, i, now, sown) { const h = hourOf(now); if (!sown && l.t?.[i] > h - 5) return false; (l.t ||= {})[i] = h; return true; }
/** 把謝掉的花清掉，回傳清了幾塊地 */
export function fade(l, now) { const h = hourOf(now); let n = 0; for (const i in l.c) if (bloomLeft(l, i, h) <= 0) { delete l.c[i]; if (l.t) delete l.t[i]; n++; } return n; }
export const bloomsIn = v => { let n = 0; for (const x of v || '') if (x !== '.') n++; return n; };
export function sowInto(region, key, cells, max) {
  const [ri, rj] = key.split(',').map(Number); let n = 0;
  for (const [i, v] of Object.entries(cells)) { const c = Number(i); if (!(Number.isInteger(c) && c >= 0 && c < 256) || typeof v !== 'string' || v.length !== FULL) continue; const old = region[c] || EMPTY; let out = ''; for (let s = 0; s < FULL; s++) { let ch = old[s]; if (ch === '.' && KINDCHAR.includes(v[s]) && n < max) { const q = bed(ri * 16 + c % 16, rj * 16 + (c >> 4), s); if (soil(q.x, q.y)) { ch = v[s]; n++; } } out += ch; } if (out !== old) region[c] = out; }
  return n;
}
export const regionOk = key => { const m = /^(0|-?[1-9]\d?),(0|-?[1-9]\d?)$/.exec(key); return !!m && shore((Number(m[1]) + .5) * 2048, (Number(m[2]) + .5) * 2048) < 1400; };
