// 走春牧羊的羊：32 種，五行屬性、四級稀有度、能力值。前台和 Worker 共用，之後做對戰也讀這份。
// 新增品種一律加在最後面：同事羊群用「第幾種」記錄，順序改了會變成別種羊（最多 36 種）。
export const TYPES = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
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
  tree: ['神木羊', 'wood', 3, 'tough', 'park', [7, 6], 'bamboo'], phoenix: ['鳳凰羊', 'fire', 3, 'rush', 'luck', [3, 9], 'lion'], dragon: ['金龍羊', 'metal', 3, 'even', 'spot', [1, 9], 'gold'], moon: ['月光羊', 'water', 3, 'swift', 'night', [8, 4], 'snow']
};
export const BREEDS = Object.fromEntries(Object.entries(LIST).map(([k, [n, type, tier, form, home, bloom, like]]) => { const T = TIERS[tier], F = FORM[form]; return [k, { n, type, tier, form: F[0], home, bloom, like, need: k === 'white' ? 20000 : T.need, power: T.power, stats: F.slice(1).map(v => Math.round(T.base * v)), tip: bloom[0] < 0 ? '花色跟著地區變' : `走過開${bloom.map(i => FLOWERS[i]).join('和')}` }]; }));
export const KINDS = Object.keys(BREEDS), FOUND = Object.fromEntries(KINDS.map(k => [k, PLACE[BREEDS[k].home]]));
/** 同一種養越多星級越高：1、3、6、10、15 隻是一到五星，每一星能力多 1.5% */
export const STARS = [1, 3, 6, 10, 15], starOf = n => STARS.filter(v => n >= v).length, statsOf = (k, n = 1) => BREEDS[k].stats.map(v => Math.round(v * (1 + .015 * Math.max(0, starOf(n) - 1))));
/** 羊群記成一串字，一個字一隻 */
export const packed = l => l.map(k => KINDS.indexOf(k).toString(36)).join(''), unpack = s => [...(s || '')].map(c => KINDS[parseInt(c, 36)]).filter(Boolean);
/** 抽一種：a 決定稀有度、b 決定哪一種（都是 0～1）。住在這種地方的機會是別處的 6 倍；晚上才有的白天不出現 */
export function draw(a, b, { zone = '', spot = false, night = true, min = 0, max = 3 } = {}) {
  const T = TIERS.slice(min, max + 1), sum = T.reduce((v, q) => v + q.rate, 0); let tier = min, v = a * sum; while (tier < max && (v -= TIERS[tier].rate) >= 0) tier++;
  const w = k => { const h = BREEDS[k].home; return h === 'night' ? night ? 4 : 0 : h === 'all' || h === 'luck' ? 3 : h === zone || h === 'spot' && spot ? 6 : 1; }, l = KINDS.filter(k => BREEDS[k].tier === tier && w(k)), all = l.reduce((s, k) => s + w(k), 0); let q = b * all; for (const k of l) if ((q -= w(k)) < 0) return k; return l.at(-1);
}
