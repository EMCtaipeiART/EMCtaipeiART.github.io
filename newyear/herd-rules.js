// 走春牧羊的規則：撿毛球、種進花盆、走路讓牠長大、拔出小羊、羊走過開花。前台和 Worker（worker/src/newyear-herd.ts）共用。
// 前台先照規則做給玩家看，每十幾秒把「做了哪些事」送到雲端再做一次，以雲端的結果為準。
import { edge, land, noise, place, places, rand, hash, zoneOf, MAP, MID, SHORE, START, street, toRoad } from './herd-map.js?v=16';
/** need：要走多遠才長大（40 ＝ 1 公尺）；bloom：走過開哪種花（art/herd/f?.webp） */
export const BREEDS = {
  white: { n: '紅花白羊', need: 20000, bloom: -1, tip: '花色跟著地區變' }, plum: { n: '梅花羊', need: 30000, bloom: 7, tip: '走過開梅花' }, orange: { n: '金桔羊', need: 30000, bloom: 5, tip: '走過開萬壽菊' },
  bamboo: { n: '竹葉羊', need: 36000, bloom: 6, tip: '走過開勿忘草' }, snow: { n: '雪花羊', need: 36000, bloom: 8, tip: '走過開水仙' }, sea: { n: '貝殼羊', need: 36000, bloom: 4, tip: '走過開紫羅蘭' },
  gold: { n: '財神羊', need: 60000, bloom: 1, tip: '走過開小黃菊' }, lion: { n: '舞獅羊', need: 60000, bloom: 9, tip: '走過開牡丹' }
};
export const KINDS = Object.keys(BREEDS), FOUND = { white: '到處都有', plum: '街道和巷子', orange: '街道和巷子', bamboo: '公園旁的路', snow: '大馬路旁', sea: '水邊最多，路上偶爾有', gold: '很少見，到處碰運氣', lion: '景點附近偶爾出現' };
export const HOUR = 3600000, SLOT = 6 * HOUR, GRID = 820, BAG = 10, OUT = 16, IDLE = 3600 / HOUR, SPEED = 172, FIRST = 4000, METRE = 40, REACH = 260;
/** 羊越多花盆越多：[需要幾隻, 花盆數] */
export const POTS = [[0, 2], [12, 3], [30, 4]];
export const sheepOf = p => KINDS.reduce((a, k) => a + (p.sheep[k] || 0), 0), potsOf = p => POTS.filter(q => sheepOf(p) >= q[0]).at(-1)[1], morePot = p => POTS.find(q => sheepOf(p) < q[0]) || null;

/* ───── 毛球：每 6 小時換一批，大家看到的位置一樣，各撿各的 ───── */
export const slotAt = now => Math.floor(now / SLOT);
const known = new Map(), covered = (x, y) => places(x - 270, y - 60, x + 270, y + 330).some(p => y < p.y + 40 && y > p.y - 310);
/** 這一格這一批的毛球；算過就記住 */
export function ball(i, j, slot) { const k = `${i},${j},${slot}`; if (!known.has(k)) { if (known.size > 4000) known.clear(); known.set(k, findBall(i, j, slot)); } return known.get(k); }
function findBall(i, j, slot) {
  if (rand(i, j, 500 + slot % 9973 * 7) > .92) return null; const k = 501 + slot % 9973 * 7; let x = 0, y = 0, q0 = 0, z = '';
  for (; q0 < 8; q0++) { x = (i + .1 + rand(i, j, k + q0 * 20) * .8) * GRID; y = (j + .1 + rand(i, j, k + 1 + q0 * 20) * .8) * GRID; const z0 = zoneOf(x, y), o = toRoad(x, y, 700); if (!o) continue; const u = (rand(i, j, k + 3 + q0 * 20) - .5) * o.h * 1.1; x = o.X - o.ty * u; y = o.Y + o.tx * u; if (Math.floor(x / GRID) === i && Math.floor(y / GRID) === j && street(x, y) && !covered(x, y)) { z = [z0, ...[1, -1].map(g => zoneOf(o.X - o.ty * (o.h + 110) * g, o.Y + o.tx * (o.h + 110) * g))].find(v => v === 'beach' || v === 'bamboo') || ([1, -1].some(g => zoneOf(o.X - o.ty * (o.h + 420) * g, o.Y + o.tx * (o.h + 420) * g) === 'beach') ? 'beach' : z0); break; } } if (q0 > 7) return null;   // 都在路面上，種類看旁邊是什麼地方；別藏在景點後面
  const q = rand(i, j, k + 2), near = places(x - 700, y - 700, x + 700, y + 700).length; let b = 'white';
  if (q < .05) b = 'gold'; else if (near && q < .16) b = 'lion'; else if (q > .16 && q < .2) b = 'sea'; else if (q > .4) b = z === 'bamboo' ? 'bamboo' : z === 'main' ? 'snow' : z === 'beach' ? 'sea' : hash(i, j, k + 3) % 2 ? 'plum' : 'orange';
  return { id: `${i},${j},${slot}`, b, x, y };
}
export function balls(x0, y0, x1, y1, slot, got) { const out = []; for (let j = Math.floor(y0 / GRID); j <= y1 / GRID; j++) for (let i = Math.floor(x0 / GRID); i <= x1 / GRID; i++) { const b = ball(i, j, slot); if (b && !got.includes(b.id) && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) out.push(b); } return out; }

/* ───── 貨物：派羊搬回辦公室。和毛球一樣每 6 小時換一批，各搬各的 ───── */
/** need：要幾份力氣；min：基本要幾分鐘 */
export const CARGO = {
  red: { n: '大紅包', need: 3, min: 2, gold: 30, get: '30 遊戲幣' }, cake: { n: '年糕', need: 4, min: 3, cake: 1, get: '年糕 1 份' },
  goods: { n: '年貨籃', need: 7, min: 5, balls: 2, get: '毛球 2 顆' }, tang: { n: '大桔子', need: 12, min: 10, gold: 120, rare: 1, get: '120 遊戲幣、稀有毛球 1 顆' }
};
export const YARD = 1700, TEAMS = 3, FEED = 10000, GOLD_DAY = 400, NEAR = 230, FIRST_TRIP = 40000, HOMEX = Math.round(START.x), HOMEY = Math.round(START.y);
const heaps = new Map();
export function cargo(i, j, slot) { const k = `${i},${j},${slot}`; if (!heaps.has(k)) { if (heaps.size > 2000) heaps.clear(); heaps.set(k, findCargo(i, j, slot)); } return heaps.get(k); }
function findCargo(i, j, slot) {
  const k = 701 + slot % 9973 * 11, home = i === Math.floor(START.x / YARD) && j === Math.floor(START.y / YARD); if (!home && rand(i, j, k) > .74) return null;
  for (let q = 0; q < (home ? 40 : 9); q++) {
    let x = (i + .1 + rand(i, j, k + 1 + q * 3) * .8) * YARD, y = (j + .1 + rand(i, j, k + 2 + q * 3) * .8) * YARD; const o = toRoad(x, y, 900); if (!o) continue; const g = rand(i, j, k + 4) < .5 ? 1 : -1; x = o.X - o.ty * (o.h + 34) * g; y = o.Y + o.tx * (o.h + 34) * g; if (Math.floor(x / YARD) !== i || Math.floor(y / YARD) !== j || !soil(x, y) || toRoad(x, y).d < 34 || street(x, y) || covered(x, y)) continue;   // 放在路邊的草地上
    const r = rand(i, j, k + 3); return { id: `${i},${j},${slot}`, c: home || r < .42 ? 'red' : r < .67 ? 'cake' : r < .87 ? 'goods' : 'tang', x, y };
  }
  return null;
}
export function cargos(x0, y0, x1, y1, slot, took) { const out = []; for (let j = Math.floor(y0 / YARD); j <= y1 / YARD; j++) for (let i = Math.floor(x0 / YARD); i <= x1 / YARD; i++) { const b = cargo(i, j, slot); if (b && !took.includes(b.id) && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) out.push(b); } return out; }
export const power = b => b === 'gold' || b === 'lion' ? 2 : 1, countOf = t => KINDS.reduce((a, k) => a + (t[k] || 0), 0), powerOf = t => KINDS.reduce((a, k) => a + (t[k] || 0) * power(k), 0);
/** 多派羊會更快，最多快一倍；離辦公室越遠越久；第一趟很快 */
export const tripMs = (b, team, first) => first ? FIRST_TRIP : Math.round((CARGO[b.c].min * 60 + Math.hypot(b.x - HOMEX, b.y - HOMEY) / 90) * 1000 * Math.max(.5, Math.min(1, CARGO[b.c].need / Math.max(1, powerOf(team)))));
export const tripsOf = p => p.trips || [], back = (q, now) => now >= q.at + q.ms;
export const awayOf = p => { const o = {}; for (const q of tripsOf(p)) for (const k in q.t) o[k] = (o[k] || 0) + q.t[k]; return o; };
export const dayOf = now => Math.floor((now + 8 * HOUR) / (24 * HOUR));
/** 今天還能從走春牧羊領多少遊戲幣 */
export const goldLeft = (p, now) => Math.max(0, GOLD_DAY - (p.gday === dayOf(now) ? p.gold || 0 : 0));

/* ───── 開放新區：外圈有霧，全公司種的花夠多就散開一圈 ───── */
/** at：全公司累計種幾朵花開放；r：離辦公室多遠以內走得到；a：這一區有什麼 */
export const AREAS = [
  { n: '辦公室周邊', at: 0, r: 4500, a: '復興北路、民生東路的巷子，有梅花羊、金桔羊、雪花羊' },
  { n: '南京復興', at: 8000, r: 7500, a: '捷運中山國中站、南京復興站' },
  { n: '小巨蛋與夜市', at: 30000, r: 11000, a: '小巨蛋、遼寧街夜市' },
  { n: '榮星與松山機場', at: 80000, r: 14500, a: '榮星花園、松山機場、捷運行天宮站' },
  { n: '行天宮與東區', at: 160000, r: 18500, a: '行天宮、捷運忠孝復興站、百貨公司' },
  { n: '民生三民', at: 280000, r: 23000, a: '捷運南京三民站、國父紀念館站、建國花市' },
  { n: '大台北', at: 450000, r: 99999, a: '松山文創園區、晴光夜市、基隆河' }
];
export const AREA_GIFT = 2, areaOf = n => AREAS.findLastIndex(q => n >= q.at);
/** 離霧還有多遠：正數在霧裡。邊緣有一點彎曲才自然；r 可以給中間值，散霧動畫用 */
export const fogAt = (x, y, r) => Math.max(edge(x, y) + 60, Math.hypot(x - HOMEX, y - HOMEY) - r * (1 + (noise(x, y, 2600, 410) - .5) * .16));   // 地圖外永遠是霧
export const clear = (x, y, area, slack = 0) => fogAt(x, y, AREAS[area].r) < slack;
/** 人在霧裡、或還站在舊地圖的位置，就回辦公室 */
export function goHome(p, area) { const old = p.map !== MAP; p.map = MAP; if (!old && clear(p.x, p.y, area, 60)) return false; p.x = Math.round(START.x); p.y = Math.round(START.y + 60); return true; }

/* ───── 同事：走近打招呼，每人每天一次；前幾次你拿到對方羊群的毛球，對方收到年糕 ───── */
export const HAIL = 200, GREETS = 5, TREATS = 3, metOf = (p, now) => p.met?.d === dayOf(now) ? p.met.l : [];

/* ───── 明信片：走到景點拿，六種老景點各有白天和夜晚兩張、八種台北景點各一張；可以寄給同事 ───── */
export const CARDS = {
  'farm-d': ['羊咩牧場', '花田放風'], 'farm-n': ['羊咩牧場', '星空下的羊圈'], 'temple-d': ['福安宮', '新年第一炷香'], 'temple-n': ['福安宮', '廟口放天燈'], 'market-d': ['大花市', '春天擺滿攤'], 'market-n': ['大花市', '夜裡買花去'],
  'street-d': ['紅磚老街', '老街慢慢走'], 'street-n': ['紅磚老街', '燈籠亮起來'], 'tea-d': ['竹露茶亭', '竹林泡壺茶'], 'tea-n': ['竹露茶亭', '螢火蟲作伴'], 'gate-d': ['迎春牌樓', '過橋迎春'], 'gate-n': ['迎春牌樓', '煙火滿天'],
  'office-d': ['凱曜辦公室', '上班前先放羊'], 'arena-d': ['小巨蛋', '今晚看演唱會'], 'airport-d': ['松山機場', '圍牆邊看飛機'], 'xing-d': ['行天宮', '新年求平安'],
  'mrt-d': ['捷運站', '坐捷運去放風'], 'night-d': ['夜市', '從頭吃到尾'], 'creative-d': ['松山文創園區', '今天來寫生'], 'mall-d': ['百貨公司', '新年大採買']
};
export const DECK = Object.keys(CARDS), CARD_NEAR = 250, CARD_DAY = 8, POSTS = 5, LETTERS = 12, NIGHT = .35;
export const WISHES = ['新年快樂，萬事如意！', '這裡好漂亮，下次一起來！', '祝你羊羊得意，好事成雙！', '工作辛苦了，記得休息喔！', '恭喜發財，紅包拿來！', '謝謝你這一年的幫忙！'];
/** 集到幾張送什麼 */
export const SETS = [{ n: 4, cake: 3, get: '年糕 3 份' }, { n: 8, rare: 1, get: '稀有毛球 1 顆' }, { n: 12, rare: 2, get: '稀有毛球 2 顆' }, { n: 16, cake: 5, get: '年糕 5 份' }, { n: 20, rare: 3, get: '稀有毛球 3 顆' }];
export const cardsOf = p => p.cards || {}, cardCount = p => DECK.filter(k => k in cardsOf(p)).length, spotsOf = (p, now) => p.spots?.d === dayOf(now) ? p.spots.l : [], postedOf = (p, now) => p.posted?.d === dayOf(now) ? p.posted.l : [];
/** 這個景點今天送哪一張；每天會換，夜晚的比較少 */
export function cardAt(i, j, now) { const q = Number.isInteger(i) && Number.isInteger(j) ? place(i, j) : null; if (!q) return null; const k = q.k.slice(2); return { c: k + (`${k}-n` in CARDS && rand(i, j, 900 + dayOf(now) % 9973 * 3) < NIGHT ? '-n' : '-d'), x: q.x, y: q.y + 50 }; }

/* ───── 景點大花：大家在同一個景點旁邊走，花力種滿就開一朵大花，開一天，走到的人都能收一份禮 ───── */
/** r：離景點多近算；ms：開多久；help：出多少花力算有幫忙；day：每天最多收幾朵；cake：幫忙的人多拿幾份年糕 */
export const GRAND = { r: 560, need: 1000, big: 2000, ms: 24 * HOUR, help: 100, day: 5, cake: 2 };
const FAMOUS = ['office', 'arena', 'airport', 'xing', 'mrt', 'night', 'creative', 'mall'], famous = i => FAMOUS.includes(place(i, 0)?.k.slice(2)), COMMON = ['plum', 'orange', 'bamboo', 'snow', 'sea'];
export const grandNeed = i => famous(i) ? GRAND.big : GRAND.need;
/** 第 i 個景點第 r 朵大花是哪一種（用羊的品種表示，送的毛球也是這一種）；有名的景點才開得出稀有的 */
export const grandKind = (i, r) => famous(i) && rand(i, r, 951) < .3 ? hash(i, r, 952) % 2 ? 'gold' : 'lion' : COMMON[hash(i, r, 953) % COMMON.length];
/** 現在的樣子 [第幾朵, 花力, 什麼時候開的（0 還沒開）, 幾個人幫忙]；開滿一天就謝了，換下一朵從頭種 */
export const grandAt = (g, i, now) => { const q = Object.hasOwn(g, i) && g[i]; return !q ? [0, 0, 0, 0] : q[2] && now >= q[2] + GRAND.ms ? [q[0] + 1, 0, 0, 0] : [...q]; };
/** 替景點加花力；回傳有沒有算進去 */
export function tend(g, p, i, n, now) {
  if (!place(i, 0) || !(n > 0)) return false; const q = grandAt(g, i, now); if (q[2]) return false; const a = p.aid?.[i], had = a?.[0] === q[0] ? a[1] : 0;
  p.aid = { ...p.aid, [i]: [q[0], had + n] }; if (had < GRAND.help && had + n >= GRAND.help) q[3]++; q[1] = Math.min(grandNeed(i), q[1] + n); if (q[1] >= grandNeed(i)) q[2] = now; g[i] = q; return true;
}
export const grandGot = (p, i, r) => !!p.big?.l.includes(`${i},${r}`), grandDay = (p, now) => p.big?.d === dayOf(now) ? p.big.n : 0;

/* ───── 玩家 ───── */
/* 散步模式：真的走了幾公尺。foot = { d 哪天, m 今天, a 累積, b 最遠一天, got 今天領過的目標, log 最近七天 [[哪天, 公尺]] } */
export const GOALS = [{ m: 500, cake: 1, get: '年糕 1 份' }, { m: 1000, cake: 2, ball: 1, get: '年糕 2 份、毛球 1 顆' }, { m: 3000, rare: 1, get: '稀有毛球 1 顆' }];
export const footOf = (p, now) => { const f = p.foot || { a: 0, b: 0, log: [] }, d = dayOf(now); return f.d === d ? f : { ...f, d, m: 0, got: [] }; };
export function stroll(p, m, now) { if (!(m > 0)) return; const f = footOf(p, now), v = f.m + m; p.foot = { d: f.d, m: v, a: f.a + m, b: Math.max(f.b, v), got: f.got, log: [...f.log.filter(q => q[0] > f.d - 7 && q[0] !== f.d), [f.d, Math.round(v)]] }; }
export const newHerd = now => ({ v: 1, map: MAP, seq: 0, at: now, x: Math.round(START.x), y: Math.round(START.y + 60), walk: 0, blooms: 0, pulled: 0, got: [], bag: { white: 1, plum: 1 }, pots: [null, null], sheep: { white: 3, plum: 1, orange: 1 }, out: null, seen: ['white', 'plum', 'orange'] });
export const bagOf = p => KINDS.reduce((a, k) => a + (p.bag[k] || 0), 0);
/** 花盆長了多少；放著每小時也會長 90 公尺 */
export const grown = (q, now) => Math.min(q.need, q.w + Math.max(0, now - q.at) * IDLE), ripe = (q, now) => !!q && grown(q, now) >= q.need;
/** 帶出門的羊：自己挑過就照挑的，不然每個品種輪流排，最多 16 隻 */
export function flockOf(p) {
  const away = awayOf(p), home = {}; for (const k of KINDS) home[k] = Math.max(0, (p.sheep[k] || 0) - (away[k] || 0));
  if (p.out) { const l = []; for (const k of KINDS) for (let i = 0; i < Math.min(p.out[k] || 0, home[k]); i++) l.push(k); if (l.length) return l.slice(0, OUT); }
  const l = [], n = home; while (l.length < OUT) { let any = 0; for (const k of KINDS) if (n[k] > 0 && l.length < OUT) { n[k]--; l.push(k); any = 1; } if (!any) break; } return l;
}
/** 走了 w：花盆一起長 */
export function stride(p, w) { p.walk += w; for (const q of p.pots) if (q) q.w += w; }
/** 做一件事，成功回 true 或小羊品種，不行回錯誤字串 */
export function act(p, a, now) {
  while (p.pots.length < potsOf(p)) p.pots.push(null);
  if (a.k === 'pick') {
    const [i, j, s] = String(a.id).split(',').map(Number), slot = slotAt(now); if (!(s === slot || (s === slot - 1 && now % SLOT < 300000))) return { error: '毛球換新一批了' };
    const b = ball(i, j, s); if (!b || p.got.includes(b.id)) return { error: '這顆已經撿過了' }; if (bagOf(p) >= BAG) return { error: '籃子滿了，先種幾顆或丟掉不要的' };
    p.got = p.got.filter(g => Number(g.split(',')[2]) >= slot - 1).concat(b.id); p.bag[b.b] = (p.bag[b.b] || 0) + 1; return { b: b.b, x: b.x, y: b.y };
  }
  if (a.k === 'plant') { const i = Number(a.i), b = BREEDS[a.b] && a.b; if (!b || !(p.bag[b] > 0)) return { error: '籃子裡沒有這種毛球' }; if (!(i >= 0 && i < p.pots.length) || p.pots[i]) return { error: '這個花盆有東西了' }; p.bag[b]--; p.pots[i] = { b, w: 0, at: now, need: p.pulled + p.pots.filter(Boolean).length < 2 ? FIRST : BREEDS[b].need }; return { b }; }
  if (a.k === 'goal') { const i = Number(a.i), g = GOALS[i], f = footOf(p, now); if (!Number.isInteger(i) || !g || f.m < g.m) return { error: '還沒走到這個目標' }; if (f.got.includes(i)) return { error: '今天領過了' }; p.foot = { ...f, got: [...f.got, i] }; if (g.cake) p.cake = (p.cake || 0) + g.cake; const b = g.rare ? (f.d % 2 ? 'gold' : 'lion') : g.ball ? KINDS[f.d % 6] : ''; if (b) p.bag[b] = (p.bag[b] || 0) + 1; return { i, cake: g.cake || 0, b }; }
  if (a.k === 'drop') { const b = BREEDS[a.b] && a.b; if (!b || !(p.bag[b] > 0)) return { error: '籃子裡沒有這種毛球' }; p.bag[b]--; return { b }; }
  if (a.k === 'pull') { const i = Number(a.i), q = p.pots[i]; if (!q) return { error: '花盆是空的' }; if (!ripe(q, now)) return { error: '還沒長好' }; const fresh = !p.seen.includes(q.b); if (fresh) p.seen.push(q.b); p.sheep[q.b] = (p.sheep[q.b] || 0) + 1; if (p.out && flockOf(p).length < OUT) p.out[q.b] = (p.out[q.b] || 0) + 1; p.pots[i] = null; p.pulled++; const n = potsOf(p); const pot = n > p.pots.length; while (p.pots.length < n) p.pots.push(null); return { b: q.b, fresh, pot }; }
  if (a.k === 'feed') { const q = p.pots[Number(a.i)]; if (!(p.cake > 0)) return { error: '沒有年糕了' }; if (!q || ripe(q, now)) return { error: '這盆不用餵' }; p.cake--; q.w += FEED; return {}; }
  if (a.k === 'area') { const s = Math.floor(Number(a.s)); if (!(s > (p.area || 0) && s < AREAS.length)) return { error: '這一區的禮物領過了' }; p.area = s; p.cake = (p.cake || 0) + AREA_GIFT; return { cake: AREA_GIFT }; }
  if (a.k === 'card') {
    const [i, j] = String(a.id).split(',').map(Number), b = cardAt(i, j, now), l = spotsOf(p, now); if (!b) return { error: '這裡沒有明信片' }; const id = `${i},${j}`; if (l.includes(id)) return { error: '這裡今天拿過了，明天再來' }; if (l.length >= CARD_DAY) return { error: `明信片每天最多拿 ${CARD_DAY} 張` };
    p.spots = { d: dayOf(now), l: l.concat(id) }; const fresh = !(b.c in cardsOf(p)); if (fresh) p.cards = { ...cardsOf(p), [b.c]: dayOf(now) }; else p.cake = (p.cake || 0) + 1; return { c: b.c, fresh, cake: fresh ? 0 : 1 };
  }
  if (a.k === 'grand') {   // 花有沒有開、離得近不近由呼叫的人先查
    const { i, r } = a; if (!Number.isInteger(i) || !Number.isInteger(r) || r < 0 || !place(i, 0)) return { error: '這裡沒有大花' }; if (grandGot(p, i, r)) return { error: '這朵大花收過了' }; const n = grandDay(p, now); if (n >= GRAND.day) return { error: `大花的禮物每天最多收 ${GRAND.day} 份` };
    p.big = { d: dayOf(now), n: n + 1, l: [...(p.big?.l || []), `${i},${r}`].slice(-60) }; const b = grandKind(i, r), v = p.aid?.[i], help = v?.[0] === r && v[1] >= GRAND.help; p.bag[b] = (p.bag[b] || 0) + 1; if (help) p.cake = (p.cake || 0) + GRAND.cake; return { b, help, cake: help ? GRAND.cake : 0 };
  }
  if (a.k === 'set') { const i = p.sets || 0, g = SETS[i], won = []; if (!g || cardCount(p) < g.n) return { error: '明信片還不夠' }; p.sets = i + 1; p.cake = (p.cake || 0) + (g.cake || 0); for (let n = 0; n < (g.rare || 0); n++) { const b = n % 2 ? 'lion' : 'gold'; p.bag[b] = (p.bag[b] || 0) + 1; won.push(b); } return { n: g.n, cake: g.cake || 0, balls: won }; }
  if (a.k === 'read') { p.mail = (p.mail || []).slice(Math.max(0, Math.floor(Number(a.n)) || 0)); return {}; }
  if (a.k === 'send') {   // 派身邊的羊去搬，至少留一隻
    const [i, j, s] = String(a.id).split(',').map(Number), slot = slotAt(now); if (!(s === slot || (s === slot - 1 && now % SLOT < 300000))) return { error: '貨物換新一批了' };
    const b = cargo(i, j, s), took = p.took || [], trips = tripsOf(p); if (!b || took.includes(b.id)) return { error: '這個已經搬過了' }; if (trips.length >= TEAMS) return { error: `最多同時派 ${TEAMS} 隊，先收貨` };
    const f = flockOf(p), t = {}; for (const k of KINDS) { const n = Math.floor(Number(a.t?.[k]) || 0); if (n > 0) { if (n > f.filter(v => v === k).length) return { error: '身邊沒有這麼多羊' }; t[k] = n; } }
    if (powerOf(t) < CARGO[b.c].need) return { error: `要 ${CARGO[b.c].need} 份力氣才搬得動` }; if (countOf(t) >= f.length) return { error: '至少留一隻羊陪你' };
    p.took = took.filter(g => Number(g.split(',')[2]) >= slot - 1).concat(b.id); const q = { id: b.id, c: b.c, t, at: now, ms: tripMs(b, t, !p.sent) }; p.trips = trips.concat(q); p.sent = (p.sent || 0) + 1; if (p.out) for (const k in t) p.out[k] = Math.max(0, (p.out[k] || 0) - t[k]); return { trip: q };
  }
  if (a.k === 'claim') {
    const q = tripsOf(p).find(v => v.id === a.id); if (!q) return { error: '這一隊已經收過了' }; if (!back(q, now)) return { error: '羊還在路上' };
    p.trips = p.trips.filter(v => v !== q); if (p.out) for (const k in q.t) p.out[k] = (p.out[k] || 0) + Math.min(q.t[k], Math.max(0, OUT - flockOf(p).length));
    const g = CARGO[q.c], [i, j, s] = q.id.split(',').map(Number), won = []; const give = b => { p.bag[b] = (p.bag[b] || 0) + 1; won.push(b); };
    for (let n = 0; n < (g.balls || 0); n++) give(KINDS[hash(i, j, 801 + s % 9973 * 5 + n) % 6]); if (g.rare) give(hash(i, j, 805 + s % 9973 * 5) % 2 ? 'gold' : 'lion');
    if (g.cake) p.cake = (p.cake || 0) + g.cake; const gold = Math.min(g.gold || 0, goldLeft(p, now)), d = dayOf(now); p.gold = (p.gday === d ? p.gold || 0 : 0) + gold; p.gday = d; return { c: q.c, gold, full: !!g.gold && gold < g.gold, cake: g.cake || 0, balls: won, id: q.id };
  }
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
export function kindOf(b, x, y, r) { const k = BREEDS[b].bloom; if (k >= 0) return k; const l = LOCAL[Math.floor(noise(x, y, 1400, 400) * 4.99)]; return l[r * l.length | 0]; }
/** 把新種的花併進一區；已經有花的位置不蓋。回傳真的種下幾朵 */
export function sowInto(region, key, cells, max) {
  const [ri, rj] = key.split(',').map(Number); let n = 0;
  for (const [i, v] of Object.entries(cells)) { const c = Number(i); if (!(Number.isInteger(c) && c >= 0 && c < 256) || typeof v !== 'string' || v.length !== FULL) continue; const old = region[c] || EMPTY; let out = ''; for (let s = 0; s < FULL; s++) { let ch = old[s]; if (ch === '.' && KINDCHAR.includes(v[s]) && n < max) { const q = bed(ri * 16 + c % 16, rj * 16 + (c >> 4), s); if (soil(q.x, q.y)) { ch = v[s]; n++; } } out += ch; } if (out !== old) region[c] = out; }
  return n;
}
export const regionOk = key => { const m = /^(\d{1,2}),(\d{1,2})$/.exec(key); return !!m && Math.hypot((Number(m[1]) + .5) * 2048 - MID, (Number(m[2]) + .5) * 2048 - MID) < SHORE * 1.35; };
