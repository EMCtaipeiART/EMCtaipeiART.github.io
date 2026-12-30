// 走春牧羊的羊：108 種，五行屬性、四級稀有度、能力值。前台和 Worker 共用，之後做對戰也讀這份。
// 32 種到處都有、40 種只在特定景點、24 種跟著節氣、12 種生肖一個月一種，節氣和生肖走完剛好一年。
// 新增品種一律加在最後面：同事羊群用「第幾種」記錄，順序改了會變成別種羊。
export const TYPES = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
export const TERMS = '春分 清明 穀雨 立夏 小滿 芒種 夏至 小暑 大暑 立秋 處暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒 立春 雨水 驚蟄'.split(' ');
const DAY = 86400000, AHEAD = 8 * 3600000, dayAt = ms => Math.floor((ms + AHEAD) / DAY);
/** 台北這一天是哪個節氣：算當天結束時太陽走到黃經幾度，15 度一個，交節氣的當天就算新的 */
export const termOf = ms => { const n = (dayAt(ms) + 1) - 8 / 24 - 10957.5, r = Math.PI / 180, g = (357.528 + .9856003 * n) * r, v = 280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g); return Math.floor((v % 360 + 360) % 360 / 15); };
export const monthOf = ms => new Date(ms + AHEAD).getUTCMonth() + 1;
/** 五行相剋：木剋土、土剋水、水剋火、火剋金、金剋木，每一種都剋一種、怕一種 */
export const BEATS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' }, WEAK = Object.fromEntries(Object.entries(BEATS).map(([a, b]) => [b, a])), EDGE = 1.12;
export const edge = (a, b) => BEATS[a] === b ? EDGE : BEATS[b] === a ? 1 / EDGE : 1;
/** 稀有度：rate 出現機會、base 能力基準、power 搬貨力氣、need 要走多遠長大（40 ＝ 1 公尺） */
export const TIERS = [{ n: '常見', rate: .62, base: 50, power: 1, need: 26000 }, { n: '少見', rate: .29, base: 51, power: 1, need: 36000 }, { n: '稀有', rate: .08, base: 52, power: 2, need: 60000 }, { n: '傳說', rate: .01, base: 53.4, power: 3, need: 90000 }];
/** 專長：體力、攻擊、防禦、速度的比例；四個相乘都接近 1（出手慢的補一點），所以同一級的羊強度相同，只是打法不同 */
const FORM = { even: ['均衡', 1, 1, 1, 1], rush: ['強攻', .9, 1.3, .86, 1], guard: ['堅守', 1.1, .85, 1.29, .84], swift: ['敏捷', .89, 1, .87, 1.32], tough: ['耐力', 1.34, .93, 1, .81] };
export const STATS = ['體力', '攻擊', '防禦', '速度'], FLOWERS = ['波斯菊', '小黃菊', '雛菊', '虞美人', '紫羅蘭', '萬壽菊', '勿忘草', '梅花', '水仙', '牡丹'];
const PLACE = { all: '到處都有', lane: '街道和巷子', main: '大馬路旁', park: '公園旁的路', water: '水邊最多，路上偶爾有', spot: '景點附近', night: '晚上 8 點到早上 8 點', luck: '很少見，到處碰運氣' };
/* 名字、屬性、稀有度、專長、出沒地點、開的花（-1 跟著地區變）、和哪一種大花同一家 */
const LIST = {
  white: ['紅花白羊', 'earth', 0, 'even', 'all', [-1], 'plum'], plum: ['梅花羊', 'wood', 0, 'swift', 'lane', [7], 'plum'], orange: ['金桔羊', 'fire', 0, 'even', 'lane', [5], 'orange'], bamboo: ['竹葉羊', 'wood', 1, 'guard', 'park', [6], 'bamboo'],
  snow: ['雪花羊', 'water', 1, 'guard', 'main', [8], 'snow'], sea: ['貝殼羊', 'water', 1, 'tough', 'water', [4], 'sea'], gold: ['財神羊', 'metal', 2, 'even', 'luck', [1], 'gold'], lion: ['舞獅羊', 'fire', 2, 'rush', 'spot', [9], 'lion'],
  sprout: ['幸運草羊', 'wood', 0, 'tough', 'park', [2, 6], 'bamboo'], pepper: ['辣椒羊', 'fire', 0, 'rush', 'lane', [3], 'orange'], mochi: ['年糕羊', 'earth', 0, 'tough', 'lane', [5, 2], 'orange'], peanut: ['花生羊', 'earth', 0, 'guard', 'main', [1, 2], 'orange'],
  bell: ['銅鈴羊', 'metal', 0, 'swift', 'main', [1, 5], 'snow'], milktea: ['珍奶羊', 'water', 0, 'even', 'main', [2, 0], 'sea'], rain: ['雨傘羊', 'water', 0, 'swift', 'water', [6, 4], 'sea'], camellia: ['茶花羊', 'wood', 1, 'even', 'park', [2, 8], 'plum'],
  lantern: ['燈籠羊', 'fire', 1, 'tough', 'night', [3, 5], 'orange'], yam: ['地瓜羊', 'fire', 1, 'guard', 'lane', [4, 5], 'orange'], pine: ['旺來羊', 'earth', 1, 'rush', 'main', [1], 'orange'], brick: ['紅磚羊', 'earth', 1, 'guard', 'spot', [3, 9], 'plum'],
  taro: ['芋頭羊', 'earth', 1, 'tough', 'lane', [4, 0], 'sea'], silver: ['銀飾羊', 'metal', 1, 'guard', 'spot', [8, 2], 'snow'], drum: ['鑼鼓羊', 'metal', 1, 'rush', 'spot', [9, 1], 'snow'], orchid: ['蘭花羊', 'wood', 2, 'swift', 'park', [4, 0], 'plum'],
  firework: ['煙火羊', 'fire', 2, 'swift', 'night', [3, 6], 'lion'], jade: ['玉石羊', 'earth', 2, 'guard', 'luck', [6, 8], 'gold'], metro: ['捷運羊', 'metal', 2, 'swift', 'spot', [6, 2], 'gold'], koi: ['錦鯉羊', 'water', 2, 'tough', 'water', [5, 8], 'sea'],
  tree: ['神木羊', 'wood', 3, 'tough', 'park', [7, 6], 'bamboo'], phoenix: ['鳳凰羊', 'fire', 3, 'rush', 'luck', [3, 9], 'lion'], dragon: ['金龍羊', 'metal', 3, 'even', 'spot', [1, 9], 'gold'], moon: ['月光羊', 'water', 3, 'swift', 'night', [8, 4], 'snow'],
  /* 地方限定：@ 後面是哪幾種景點（herd-map 的 PLACES 去掉 l-），;night 是晚上才有 */
  basketry: ['菜籃羊', 'earth', 0, 'even', '@market', [1, 5]], charm: ['平安符羊', 'earth', 0, 'guard', '@temple', [3, 1]], pinwheel: ['風車羊', 'wood', 0, 'swift', '@street', [0, 6]],
  picnic: ['野餐羊', 'earth', 0, 'tough', '@farm', [2, 0]], latte: ['拿鐵羊', 'water', 0, 'even', '@cafe', [5, 2]], oolong: ['烏龍茶羊', 'wood', 0, 'guard', '@tea', [6, 2]],
  platform: ['月台羊', 'metal', 1, 'swift', '@mrt', [6, 1]], stonelion: ['石獅羊', 'earth', 1, 'guard', '@gate', [8, 3]], runner: ['飛毛腿羊', 'fire', 1, 'swift', '@stadium', [3, 5]],
  painter: ['畫家羊', 'wood', 1, 'even', '@art,creative', [0, 4]], scholar: ['學士羊', 'wood', 1, 'tough', '@campus', [6, 8]], dino: ['恐龍羊', 'earth', 1, 'rush', '@museum', [2, 5]],
  cutlet: ['雞排羊', 'fire', 1, 'rush', '@night', [5, 1]], oyster: ['蚵仔煎羊', 'water', 1, 'tough', '@night', [4, 2]], shopper: ['購物羊', 'metal', 1, 'even', '@mall', [9, 2]],
  pilot: ['機長羊', 'metal', 1, 'swift', '@airport', [6, 8]], idol: ['偶像羊', 'fire', 1, 'rush', '@arena', [3, 9]], barley: ['麥香羊', 'metal', 1, 'tough', '@brewery', [5, 1]],
  tofu: ['豆花羊', 'water', 1, 'guard', '@night;night', [2, 8]], puppet: ['布袋戲羊', 'fire', 1, 'even', '@temple', [9, 3]], skyline: ['摩天羊', 'metal', 2, 'guard', '@101', [6, 8]],
  express: ['火車羊', 'metal', 2, 'rush', '@station', [1, 5]], sentry: ['儀隊羊', 'water', 2, 'guard', '@cks', [8, 6]], bellhop: ['門僮羊', 'fire', 2, 'even', '@grand', [9, 3]],
  ferris: ['摩天輪羊', 'water', 2, 'swift', '@wheel', [4, 0]], cabbage: ['翠玉白菜羊', 'wood', 2, 'guard', '@palace', [2, 6]], porkstone: ['肉形石羊', 'earth', 2, 'tough', '@palace', [5, 3]],
  incense: ['香火羊', 'fire', 2, 'tough', '@lungshan', [3, 9]], panda: ['貓熊羊', 'wood', 2, 'even', '@zoo', [6, 2]], koala: ['無尾熊羊', 'earth', 2, 'tough', '@zoo', [6, 8]],
  onsen: ['溫泉羊', 'water', 2, 'tough', '@spring', [8, 4]], blessing: ['祈福羊', 'wood', 2, 'swift', '@xing', [7, 9]], kite: ['風箏羊', 'wood', 2, 'swift', '@hall', [0, 1]],
  hipster: ['文青羊', 'wood', 2, 'even', '@creative', [4, 6]], kylin: ['麒麟羊', 'wood', 3, 'even', '@lungshan,xing', [9, 7]], cloudsea: ['雲海羊', 'water', 3, 'swift', '@101,wheel', [8, 6]],
  volcano: ['火山羊', 'fire', 3, 'rush', '@spring', [3, 5]], bronze: ['青銅鼎羊', 'metal', 3, 'guard', '@palace', [1, 8]], superstar: ['巨星羊', 'metal', 3, 'rush', '@arena', [9, 4]],
  rainbow: ['彩虹羊', 'earth', 3, 'tough', '@farm', [0, 2]], t0: ['春分羊', 'wood', 2, 'even', '~0', [0, 2]], t1: ['清明羊', 'wood', 1, 'guard', '~1', [6, 2]],
  /* 節氣：~ 後面是第幾個節氣，0 是春分，每個約 15 天 */
  t0: ['春分羊', 'wood', 2, 'even', '~0', [0, 2]], t1: ['清明羊', 'wood', 1, 'guard', '~1', [6, 2]], t2: ['穀雨羊', 'wood', 1, 'tough', '~2', [9, 6]],
  t3: ['立夏羊', 'fire', 2, 'rush', '~3', [3, 1]], t4: ['小滿羊', 'earth', 1, 'even', '~4', [1, 5]], t5: ['芒種羊', 'fire', 1, 'swift', '~5', [5, 3]],
  t6: ['夏至羊', 'fire', 2, 'tough', '~6', [1, 3]], t7: ['小暑羊', 'fire', 1, 'even', '~7', [0, 4]], t8: ['大暑羊', 'fire', 1, 'rush', '~8', [3, 6]],
  t9: ['立秋羊', 'metal', 2, 'swift', '~9', [5, 3]], t10: ['處暑羊', 'fire', 1, 'guard', '~10', [5, 4]], t11: ['白露羊', 'metal', 1, 'swift', '~11', [8, 6]],
  t12: ['秋分羊', 'metal', 2, 'even', '~12', [5, 8]], t13: ['寒露羊', 'metal', 1, 'guard', '~13', [1, 5]], t14: ['霜降羊', 'metal', 1, 'tough', '~14', [8, 5]],
  t15: ['立冬羊', 'water', 2, 'tough', '~15', [8, 7]], t16: ['小雪羊', 'water', 1, 'swift', '~16', [8, 2]], t17: ['大雪羊', 'water', 1, 'guard', '~17', [8, 6]],
  t18: ['冬至羊', 'water', 2, 'even', '~18', [7, 8]], t19: ['小寒羊', 'water', 1, 'rush', '~19', [7, 8]], t20: ['大寒羊', 'water', 1, 'tough', '~20', [7, 4]],
  t21: ['立春羊', 'wood', 2, 'swift', '~21', [7, 0]], t22: ['雨水羊', 'earth', 1, 'even', '~22', [6, 4]], t23: ['驚蟄羊', 'earth', 1, 'rush', '~23', [0, 3]],
  /* 生肖：# 後面是幾月 */
  z1: ['吱吱羊', 'water', 2, 'swift', '#1', [8, 4]], z2: ['哞哞羊', 'earth', 2, 'tough', '#2', [2, 6]], z3: ['虎虎羊', 'wood', 2, 'rush', '#3', [5, 9]],
  z4: ['蹦蹦羊', 'wood', 2, 'swift', '#4', [0, 2]], z5: ['龍龍羊', 'earth', 2, 'even', '#5', [1, 9]], z6: ['絲絲羊', 'fire', 2, 'guard', '#6', [3, 6]],
  z7: ['噠噠羊', 'fire', 2, 'swift', '#7', [3, 1]], z8: ['咩咩羊', 'earth', 2, 'even', '#8', [2, 7]], z9: ['嘰嘰羊', 'metal', 2, 'rush', '#9', [5, 1]],
  z10: ['咕咕羊', 'metal', 2, 'swift', '#10', [3, 1]], z11: ['汪汪羊', 'earth', 2, 'guard', '#11', [5, 2]], z12: ['呼嚕羊', 'water', 2, 'tough', '#12', [0, 9]]
};
export const BREEDS = Object.fromEntries(Object.entries(LIST).map(([k, [n, type, tier, form, home, bloom, like]]) => { const T = TIERS[tier], F = FORM[form]; const at = home[0] === '@' ? home.slice(1).split(';') : null; return [k, { n, type, tier, form: F[0], home, bloom, like, at: at?.[0].split(','), late: at?.[1] === 'night' || home === 'night', term: home[0] === '~' ? Number(home.slice(1)) : -1, month: home[0] === '#' ? Number(home.slice(1)) : 0, need: k === 'white' ? 20000 : T.need, power: T.power, stats: F.slice(1).map(v => Math.round(T.base * v)), tip: bloom[0] < 0 ? '花色跟著地區變' : `走過開${bloom.map(i => FLOWERS[i]).join('和')}` }]; }));
const WHERE = { market: '市場、花市', temple: '廟', street: '老街', farm: '大公園', cafe: '咖啡店', tea: '小公園', mrt: '捷運站', gate: '牌樓', stadium: '田徑場', art: '藝文園區', creative: '松山文創園區', campus: '大學', museum: '博物館、美術館', night: '夜市', mall: '百貨公司', airport: '松山機場', arena: '小巨蛋', brewery: '啤酒廠', 101: '台北 101', station: '台北車站', cks: '中正紀念堂', grand: '圓山大飯店', wheel: '美麗華摩天輪', palace: '故宮博物院', lungshan: '龍山寺', zoo: '動物園', spring: '北投溫泉', xing: '行天宮', hall: '國父紀念館' };
export const KINDS = Object.keys(BREEDS), LOCALS = KINDS.filter(k => BREEDS[k].at), TIMED = KINDS.filter(k => BREEDS[k].term >= 0 || BREEDS[k].month), POOL = KINDS.filter(k => !BREEDS[k].at && !TIMED.includes(k));
export const GROUPS = [['all', '到處都有', POOL], ['local', '地方限定', LOCALS], ['term', '節氣', TIMED.filter(k => !BREEDS[k].month)], ['month', '生肖', TIMED.filter(k => BREEDS[k].month)]];
export const spotOf = k => BREEDS[k].at?.map(v => WHERE[v]).join('、') || '', isTimed = k => TIMED.includes(k);
export const FOUND = Object.fromEntries(KINDS.map(k => { const q = BREEDS[k]; return [k, q.at ? `${spotOf(k)}附近${q.late ? '，晚上 8 點到早上 8 點' : ''}` : q.term >= 0 ? `${TERMS[q.term]}這段時間，到處都有` : q.month ? `每年 ${q.month} 月，到處都有` : PLACE[q.home]]; }));
/** 節氣羊、生肖羊現在有沒有 */
export const inSeason = (k, ms) => { const q = BREEDS[k]; return q.term >= 0 ? termOf(ms) === q.term : !q.month || monthOf(ms) === q.month; };
/** 這次或下一次出現是哪一天到哪一天 { on 現在有沒有, a, b }（a、b 是台北的日子）；算過的當天記住 */
const spans = new Map();
export function season(k, ms) { const d = dayAt(ms), id = k + d; if (spans.has(id)) return spans.get(id); if (spans.size > 200) spans.clear(); const at = v => inSeason(k, v * DAY - AHEAD + 3600000), on = at(d); let a = d; if (on) while (at(a - 1)) a--; else while (!at(a)) a++; let b = a; while (at(b + 1)) b++; const o = { on, a, b }; spans.set(id, o); return o; }
export const dateOf = d => { const v = new Date(d * DAY); return `${v.getUTCMonth() + 1}/${v.getUTCDate()}`; };
/** 同一種養越多星級越高：1、3、6、10、15、25、40、60、90、130 隻是一到十星。前五星每星能力多 1.5%，之後每星多 1%，滿星多 11%，不超過屬性相剋（EDGE） */
export const STARS = [1, 3, 6, 10, 15, 25, 40, 60, 90, 130], plus = s => .015 * Math.min(4, Math.max(0, s - 1)) + .01 * Math.max(0, s - 5), starOf = n => STARS.filter(v => n >= v).length, statsOf = (k, n = 1) => BREEDS[k].stats.map(v => Math.round(v * (1 + plus(starOf(n)))));
/** 羊群記成一串字，一個字一隻 */
const mark = k => { const i = KINDS.indexOf(k); return i < 36 ? i.toString(36) : String.fromCharCode(256 + i); }, kindAt = c => KINDS[c >= '\u0100' ? c.charCodeAt(0) - 256 : parseInt(c, 36)];   // 前 36 種和以前的記法一樣
export const packed = l => l.map(mark).join(''), unpack = s => [...(s || '')].map(kindAt).filter(Boolean);
/** 每種羊養幾隻，兩個字一種：種類、隻數。以前存成物件的也讀得懂 */
export const tally = o => KINDS.filter(k => o[k] > 0).map(k => mark(k) + String.fromCharCode(48 + Math.min(o[k], 9999))).join('');
export const untally = s => { if (typeof s !== 'string') return s; const o = {}; for (let i = 0; i + 1 < s.length; i += 2) { const k = kindAt(s[i]); if (k) o[k] = s.charCodeAt(i + 1) - 48; } return o; };
/** 限定的羊：地方羊站在那種景點旁邊、節氣和生肖在那段時間，各有自己的機會；r 是 0～1，沒抽到回空字串 */
export const RARITY = { local: [.2, .13, .055, .012], term: .035, month: .018, most: .5 };
export function special(r, { near = [], night = true, at = 0 } = {}) {
  const l = []; for (const k of TIMED) if (inSeason(k, at)) l.push([k, BREEDS[k].month ? RARITY.month : RARITY.term]); for (const k of near.length ? LOCALS : []) { const q = BREEDS[k]; if ((night || !q.late) && q.at.some(v => near.includes(v))) l.push([k, RARITY.local[q.tier]]); }
  const sum = l.reduce((v, q) => v + q[1], 0), z = Math.min(1, RARITY.most / sum); for (const [k, w] of l) if ((r -= w * z) < 0) return k; return '';
}
/** 貨物送的地方羊毛球 */
export function localBall(a, b) { const w = [.45, .38, .15, .02]; let t = 0; while (t < 3 && (a -= w[t]) >= 0) t++; const l = LOCALS.filter(k => BREEDS[k].tier === t); return l[Math.min(l.length - 1, b * l.length | 0)]; }
/** 節氣禮盒：從圖鑑擴充那天到現在出現過的節氣羊、生肖羊挑一種，還沒養過的優先，錯過的也補得回來 */
export const DEX_FROM = Date.UTC(2026, 11, 29, 16);
export function seasonBall(r, seen, ms) { const l = TIMED.filter(k => { for (let v = Math.max(DEX_FROM, ms - 366 * DAY); v <= ms; v += 5 * DAY) if (inSeason(k, v)) return true; return inSeason(k, ms); }), miss = l.filter(k => !seen.includes(k)), g = miss.length ? miss : l; return g[Math.min(g.length - 1, r * g.length | 0)]; }
/** 抽一種：a 決定稀有度、b 決定哪一種（都是 0～1）。住在這種地方的機會是別處的 6 倍；晚上才有的白天不出現 */
export function draw(a, b, { zone = '', spot = false, night = true, min = 0, max = 3 } = {}) {
  const T = TIERS.slice(min, max + 1), sum = T.reduce((v, q) => v + q.rate, 0); let tier = min, v = a * sum; while (tier < max && (v -= TIERS[tier].rate) >= 0) tier++;
  const w = k => { const h = BREEDS[k].home; return h === 'night' ? night ? 4 : 0 : h === 'all' || h === 'luck' ? 3 : h === zone || h === 'spot' && spot ? 6 : 1; }, l = POOL.filter(k => BREEDS[k].tier === tier && w(k)), all = l.reduce((s, k) => s + w(k), 0); let q = b * all; for (const k of l) if ((q -= w(k)) < 0) return k; return l.at(-1);
}
