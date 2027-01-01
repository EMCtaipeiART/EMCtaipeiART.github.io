// 頭頭是道：規則、角色、技能數值、轉蛋與存檔格式。這個檔案只放純函式，畫面與物理在 game.js。
// 改數值後跑 `node heads/test.mjs`（含 1,000 局的技能平衡模擬）。

export const SAVE_VERSION = 1;
export const GAME_SECONDS = 60;
export const MIN_LINK = 3;
export const FEVER_NEED = 120;        // 消幾顆進 Fever
export const FEVER_SECONDS = 10;
export const FEVER_MULT = 3;
export const COMBO_GAP = 2;           // 兩次消除間隔幾秒內算連擊
export const COMBO_CAP = 50;          // 連擊加成上限 +50%
export const GACHA_PRICE = 3000;      // 一次轉蛋（遊戲幣）
export const STARTER_PULLS = 5;       // 開局送的免費轉蛋（前 5 次保證不重複）
export const DUP_REFUND = 500;        // 技能已滿級又轉到同一位：退這麼多遊戲幣
export const SKILL_MAX = 10;            // 2026-12-24 Machi：技能從 Lv6 開到 Lv10
export const LEVEL_MAX = 30;
export const GHOST = '透明人';

// 角色。group：設計部／企劃部／專案部／同仁／寵物。img：寵物用小幫手頭像，其他人用元宇宙角色圖集。
// skill.kind 對應 game.js 的技能實作；val(lv) 回傳該等級的數值；gauge[lv-1] 是放一次要消掉幾顆自己的頭。
// Lv1→Lv6 照原本線性；Lv7～10 每級只長原本的 62.5%（Lv10 比 Lv6 再多一半的成長），舊角色數值不變、越後面越難升
const step = lv => lv <= 6 ? lv - 1 : 5 + (lv - 6) * .625;
const L = (a, b) => lv => a + (b - a) * step(Math.max(1, Math.min(SKILL_MAX, lv))) / 5;
const Li = (a, b) => lv => Math.round(L(a, b)(lv));
// 集氣量：Lv6 以後每級只少原本的四分之一（免得 Lv10 幾乎一直能放技能）
const G = (a, b) => Array.from({ length: SKILL_MAX }, (_, i) => Math.round(i < 6 ? a + (b - a) * i / 5 : b + (b - a) * (i - 5) * .25 / 5));

/** 還沒有專屬技能的新同事：五種入門招式，五個類型各一種，依名字固定分配（每台裝置算出來都一樣） */
const Nn = Li(9, 17);
export const NEW_SKILLS = [
  { name: '新人報到', kind: 'random', type: '消除', gauge: G(15, 11), val: Li(13, 24), text: v => `隨機消掉 ${v} 顆` },
  { name: '準時打卡', kind: 'newTime', type: '時間', gauge: G(17, 13), val: lv => ({ n: Nn(lv), sec: L(1, 2)(lv) }), text: v => `時間 +${v.sec.toFixed(1)} 秒，再隨機消掉 ${v.n} 顆` },
  { name: '熱血新鮮人', kind: 'newFever', type: '輔助', gauge: G(17, 13), val: lv => ({ n: Nn(lv), add: L(.12, .25)(lv) }), text: v => `Fever 條加 ${Math.round(v.add * 100)}%，再隨機消掉 ${v.n} 顆` },
  { name: '自我介紹', kind: 'newScore', type: '分數', gauge: G(17, 13), val: lv => ({ n: Nn(lv), sec: L(3, 5)(lv), mult: L(1.2, 1.4)(lv) }), text: v => `隨機消掉 ${v.n} 顆，接著 ${v.sec.toFixed(1)} 秒分數 ×${v.mult.toFixed(2)}` },
  { name: '見面禮', kind: 'newCoin', type: '資源', gauge: G(17, 13), val: lv => ({ n: Nn(lv), coin: Li(10, 25)(lv) }), text: v => `送 ${v.coin} 枚遊戲幣，再隨機消掉 ${v.n} 顆` },
];
export const newSkillOf = id => NEW_SKILLS[[...id].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 9973, 7) % NEW_SKILLS.length];

export const CHARS = [
  { id: 'Machi', group: '設計部', color: '#ff8fb1', skill: { name: '拍板定案', kind: 'clearMost', type: '消除', gauge: G(24, 20), val: L(0, .5),
    text: v => `點一種頭，大印章蓋下去全部消掉${v ? `，再消掉另一種的 ${Math.round(v * 100)}%` : ''}，怪物嚇呆 ${(2 + v * 4).toFixed(0)} 秒` } },
  { id: 'Amber', group: '設計部', color: '#ffb44d', skill: { name: '提案大成功', kind: 'coinRain', type: '資源', gauge: G(16, 12), val: lv => ({ sec: L(5, 8)(lv), mult: Li(3, 4)(lv) }),
    text: v => `三格拉霸，點一下停一格，圖案一樣越多消越多；${v.sec.toFixed(1)} 秒內每消一顆多掉 ${v.mult}～${v.mult + 2} 倍金幣、對怪物傷害 +30%` } },
  { id: 'Anna', group: '設計部', color: '#c99bff', skill: { name: '改稿魔法', kind: 'convert', type: '輔助', gauge: G(20, 16), val: Li(11, 18),
    text: v => `在盤面畫一筆，畫到的最多 ${v} 顆變成 Anna，封印也會解開` } },
  { id: 'Leona', group: '設計部', color: '#6fd3ff', skill: { name: '清點盤查', kind: 'rows', type: '消除', gauge: G(14, 10), val: L(1, 3),
    text: v => `掃描線上下跑，看準點一下，消掉那 ${v >= 3.7 ? '四' : v >= 2.5 ? '三' : v >= 1.6 ? '兩' : '一'}橫排（對怪物傷害 ×2）` } },
  { id: 'Noise', group: '設計部', color: '#7be39a', skill: { name: '系統備援', kind: 'timeBurst', type: '時間', gauge: G(26, 22), val: lv => ({ sec: Li(2, 4)(lv), r: L(70, 110)(lv) }),
    text: v => `畫面倒帶再重新開機：時間 +${v.sec} 秒（一局最多 18 秒），消掉怪物旁（或中央）一圈，並清光廢紙與封印` } },
  { id: '廖秦葦', group: '企劃部／專案部', color: '#ffd166', skill: { name: '時程凍結', kind: 'freeze', type: '時間', gauge: G(23, 19), val: L(3.2, 5.6),
    text: v => `時間凍結 ${v.toFixed(1)} 秒，期間連到的頭先結冰，結束時一條一條碎開、連擊一路往上加` } },
  { id: '李明庭', group: '企劃部／專案部', color: '#ff9f80', skill: { name: '需求一次到位', kind: 'bubbles', type: '消除', gauge: G(10, 6), val: Li(5, 7),
    text: v => `按住吹泡泡，吹到綠圈再放開，最多變出 ${Math.max(2, Math.round(v * 1.02))} 顆大泡泡，戳破一顆旁邊的會連環爆；吹太久會破` } },
  { id: '鄭筱舢', group: '企劃部／專案部', color: '#9ad0ff', skill: { name: '會議召集', kind: 'gather', type: '輔助', gauge: G(10, 6), val: Li(16, 24),
    text: v => `按住一種頭喊集合，${v} 顆同伴會跟著手指聚過來，最先到的${v >= 22 ? '兩' : '一'}顆變成特大頭` } },
  { id: '吳冠賢', group: '企劃部／專案部', color: '#8fe3d0', skill: { name: '跨部門串連', kind: 'wild', type: '輔助', gauge: G(20, 16), val: L(4, 6.5),
    text: v => `${v.toFixed(1)} 秒內紅線牽起不同人的頭，放開還會通電、把旁邊的也消掉` } },
  { id: '余采馨', group: '企劃部／專案部', color: '#ffa8d8', skill: { name: '連環催稿', kind: 'combo', type: '分數', gauge: G(16, 12), val: lv => ({ sec: L(10, 15)(lv), add: L(3, 4.5)(lv) }),
    text: v => `跟著拍子點左右圈圈，打中就消、全中有大獎；之後 ${v.sec.toFixed(0)} 秒連擊不中斷，每段加成 ${v.add.toFixed(1)}%` } },
  { id: '黎子瑄', group: '企劃部／專案部', color: '#b8e07a', skill: { name: '大筆預算', kind: 'bigHead', type: '消除', gauge: G(25, 21), val: Li(1, 3),
    text: v => `狂點把自己吹大再爆開，留下 ${v} 顆特大黎子瑄，連到算 5 顆` } },
  { id: '王藍庭', group: '企劃部／專案部', color: '#7fa8ff', skill: { name: '進度追蹤', kind: 'cross', type: '消除', gauge: G(15, 11), val: L(46, 70),
    text: v => `手指畫一條軌道，火車沿路開過去，載走路上的頭（寬 ${Math.round(v)}）` } },
  { id: '陳雅筠', group: '同仁', color: '#ffbe8a', skill: { name: '點名時間', kind: 'taps', type: '消除', gauge: G(16, 12), val: Li(2, 5),
    text: v => `左右滑動騎單車衝 ${v >= 4 ? 3 : 2} 趟，撞到的都消掉，小心三角錐` } },
  { id: '謝榕', group: '同仁', color: '#f5a3a3', skill: { name: '午茶時間', kind: 'fever', type: '分數', gauge: G(25, 21), val: L(.4, 1),
    text: v => `按住倒茶，倒到金線就放開，越準消越多、Fever 槽加越多（基本 +${Math.round(v * 100)}%）` } },
  { id: '傅思凱', group: '同仁', color: '#a0e0ff', skill: { name: '加班衝刺', kind: 'scoreBoost', type: '分數', gauge: G(24, 20), val: lv => ({ sec: L(5, 8)(lv), mult: L(1.28, 1.5)(lv) }),
    text: v => `左右輪流狂點集怒氣，變火球到處衝撞；接著 ${v.sec.toFixed(1)} 秒分數與傷害最高 ×${(1 + (v.mult - 1) * .85).toFixed(2)}` } },
  { id: '古晟如', group: '同仁', color: '#d9b8ff', skill: { name: '整理桌面', kind: 'sort', type: '輔助', gauge: G(28, 24), val: L(0, 1),
    text: v => `把同一種頭排成一欄一欄，點一欄高歌消掉${v > 0 ? '，再加上別欄的一部分' : ''}，順便丟掉廢紙` } },
  { id: '周鈴真', group: '同仁', color: '#ffe066', skill: { name: '便利貼標記', kind: 'stickers', type: '分數', gauge: G(17, 13), val: lv => ({ n: Li(6, 10)(lv), mult: Math.min(3, Li(2, 3)(lv)) }),   // 倍數最多 ×3，Lv7 以後只加張數
    text: v => `便利貼變蝴蝶飛到 ${v.n} 顆頭上，貼到的不管是誰都能互相連，那條分數與傷害 ×${v.mult}` } },
  { id: '朱祖翎', group: '同仁', color: '#c4c4ff', skill: { name: '影印機連發', kind: 'copier', type: '消除', gauge: G(15, 11), val: Li(13, 24),
    text: v => `點一個地方掃描，影印貼到對稱的另外三處，四塊一起消掉（約 ${v} 顆）` } },
  { id: '王穗紜', group: '同仁', color: '#8ee6b0', skill: { name: '斜線支援', kind: 'xclear', type: '消除', gauge: G(16, 12), val: lv => ({ w: L(34, 54)(lv), sec: lv >= 6 ? 1 : 0 }),
    text: v => `往任一方向甩出飛鏢，撞牆會反彈，切過的慢一拍一起裂開${v.sec ? '，再 +1 秒' : ''}` } },
  { id: '邱品豪', group: '同仁', color: '#ffc6a0', skill: { name: '經驗分享', kind: 'exp', type: '資源', gauge: G(14, 10), val: lv => ({ mult: L(1.5, 2)(lv), n: Li(6, 12)(lv), hit: L(.06, .12)(lv) }),
    text: v => `一針見血：直接打掉怪物 ${Math.round(v.hit * 100)}% 血量，這局經驗 ×${v.mult.toFixed(1)}，並隨機消掉 ${v.n} 顆` } },
  { id: '蔡宜君', group: '同仁', color: '#bfe3ff', skill: { name: '花開報到', kind: 'seeds', type: '消除', gauge: G(15, 11), val: Li(4, 7),
    text: v => `種下 ${v} 顆種子，在旁邊消除兩次就會開花，把周圍一起消掉；放著不管 11 秒後也會開` } },
  { id: '坂本龍喵', group: '寵物', color: '#ffcf8a', img: '../assets/xiaohua.webp', skill: { name: '午睡貓掌', kind: 'paw', type: '消除', gauge: G(20, 16), val: L(110, 160),
    text: v => `點三下拍三掌，每掌消一圈（半徑 ${Math.round(v * .6)}），怪物被拍暈` } },
  { id: '咪咪喵', group: '寵物', color: '#f2d3a6', img: '../assets/xiaomai.webp', skill: { name: '伸懶腰', kind: 'bottom', type: '消除', gauge: G(17, 13), val: L(1.7, 2.7),
    text: v => `選左邊或右邊，身體越伸越長繞著盤面走，碰到的都消掉` } },
  { id: '腸汪', group: '寵物', color: '#e0a26a', img: '../assets/xiaozong.webp', skill: { name: '搖尾巴', kind: 'wag', type: '輔助', gauge: G(16, 12), val: Li(5, 10),
    text: v => `滑動帶路，像貪食蛇一樣吃頭變長，最多吃 ${Math.round(7 + v * 1.8)} 顆，封印也會甩掉` } },
  { id: '北泡泡', group: '寵物', color: '#e8f4ff', img: '../assets/xiaoxue.webp', skill: { name: '笑咪咪泡泡', kind: 'puff', type: '消除', gauge: G(18, 14), val: L(36, 56),
    text: v => `盤面上的北泡泡全部膨起來，碰在一起就合成一大團雲，再噗一聲散開` } },
];
export const byId = Object.fromEntries(CHARS.map(c => [c.id, c]));
/** 名單以外、自己做好角色的新同事：也變成可以玩的頭，技能先用共用的一招 */
export function addPeople(names) {
  for (const id of names) if (id && !byId[id] && id !== GHOST) { const c = { id, group: '同仁', color: '#bfe3ff', skill: newSkillOf(id), fresh: true }, i = CHARS.findIndex(x => x.group === '寵物'); CHARS.splice(i < 0 ? CHARS.length : i, 0, c); byId[id] = c; }   // 排在寵物前面
}
// ---- 離職同仁（2026-12-31 Machi：下架並補轉蛋券）----
// 名單來自元宇宙管理者工具的「離職人員」（Worker 的 headsRank／headsSave 會帶 left）。下架＝轉蛋、盤面、收藏、主角都不再出現；
// 存檔裡的 owned 不刪，取消離職就整個復原。
let gone = new Set(['邱品豪']);   // 還沒連上時的預設
export const setGone = names => { gone = new Set(names); };
export const isGone = id => gone.has(id);
export const roster = () => CHARS.filter(c => !gone.has(c.id));
export const liveOwned = save => Object.keys(save.owned).filter(id => !gone.has(id));
/** 主角沒有或已離職：換回自己，沒有自己就換第一位還在的 */
export function settleMain(save, me) {
  if (save.owned[save.main] && !gone.has(save.main)) return;
  save.main = me && save.owned[me] && !gone.has(me) ? me : liveOwned(save)[0] || '';
}
/** 每 1 級技能補 1 張轉蛋券。comp 記住每位補過幾級，換裝置或重複呼叫都不會多補。回傳這次補的 [{ id, n }] */
export function compensateGone(save) {
  const out = [];
  for (const id of gone) {
    const o = save.owned[id], n = o ? Math.max(1, o.skill || 1) - (save.comp[id] || 0) : 0;
    if (n > 0) { save.comp[id] = (save.comp[id] || 0) + n; save.tix.got += n; out.push({ id, n }); }
  }
  return out;
}
/** 新夥伴：名單外、剛做好角色的同事，每人介紹一次並送 1 張轉蛋券。回傳這次要介紹的名字（直接改 save）。
 *  全新的玩家先全部記成認識（他自己有新手轉蛋），自己也不算。met 會同步雲端，換裝置不會重複送 */
export function greetNew(save, me) {
  const list = CHARS.filter(c => c.fresh && c.id !== me && !gone.has(c.id) && !save.met[c.id]).map(c => c.id), starter = save.starter > 0 && !save.stats.games;
  for (const id of list) save.met[id] = 1;
  if (starter) return [];
  save.tix.got += list.length;
  return list;
}
const cleanMet = raw => Object.fromEntries(Object.keys(raw && typeof raw === 'object' ? raw : {}).filter(k => k && k.length <= 12).slice(0, 200).map(k => [k, 1]));
const cleanComp = (raw, owned) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([id]) => owned[id]).map(([id, v]) => [id, clampInt(v, 0, SKILL_MAX)]));
export const GROUPS = ['設計部', '企劃部／專案部', '同仁', '寵物'];
export const skillVal = (id, lv) => byId[id].skill.val(Math.max(1, Math.min(SKILL_MAX, lv || 1)));
export const skillText = (id, lv) => byId[id].skill.text(skillVal(id, lv));
export const gaugeOf = (id, lv) => byId[id].skill.gauge[Math.max(1, Math.min(SKILL_MAX, lv || 1)) - 1];

// 開局道具（遊戲幣，當局用掉）
export const ITEMS = [
  { id: 'time', name: '加時 5 秒', desc: '這局 65 秒', price: 300 },
  { id: 'score', name: '分數 +10%', desc: '這局總分 +10%', price: 400 },
  { id: 'bubble', name: '開局泡泡', desc: '開場就有 1 顆大泡泡', price: 500 },
  { id: 'four', name: '4 種頭', desc: '盤面少一種，最好連長', price: 1200 },
];

// ---- 分數 ----
// 2026-12-24 Machi：等級改成「局末總分 × 主角等級倍數」比較有感，每顆頭的基礎分不再看等級（避免兩層加成疊太多）
export const baseScore = () => 100;
/** 主角等級倍數：Lv1 ×1.00，每級 +3%，Lv10 ×1.27、Lv20 ×1.57、Lv30 ×1.87 */
export const levelMult = lv => +(1 + 0.03 * (Math.min(LEVEL_MAX, Math.max(1, lv)) - 1)).toFixed(2);
export const linkMult = n => 1 + 0.15 * Math.max(0, n - 3);
export const comboMult = (combo, per = 1) => 1 + Math.min(COMBO_CAP, combo * per) / 100;   // per：每段連擊加幾 %
/** 一次消除的分數。heads：被消的每顆的基礎分（各自角色等級）；n：連線長度（特大頭算 5 顆） */
export function clearScore(bases, n, combo, fever, mult = 1, comboPer = 1) {
  const sum = bases.reduce((a, b) => a + b, 0);
  return Math.round(sum * linkMult(n) * comboMult(combo, comboPer) * (fever ? FEVER_MULT : 1) * mult);
}
export const bubbleFor = n => n >= 13 ? 'star' : n >= 10 ? 'big' : n >= 7 ? 'small' : '';
export const BUBBLE_R = { small: 62, big: 92, star: 150, time: 70 };

// 一局的遊戲幣與經驗
export const goldForScore = score => Math.max(50, Math.min(400, Math.round(score / 1000)));
export const expForScore = score => Math.max(10, Math.round(score / 2000));
export const expNeed = lv => 120 + lv * 60;
/** 加經驗，回傳新的 {lv, exp, up}（up＝升了幾級） */
export function addExp(lv, exp, gain) {
  let up = 0; exp += gain;
  while (lv < LEVEL_MAX && exp >= expNeed(lv)) { exp -= expNeed(lv); lv++; up++; }
  if (lv >= LEVEL_MAX) exp = 0;
  return { lv, exp, up };
}

// ---- 轉蛋 ----
/** rand：0～1 的亂數函式。starter＝新手免費轉蛋，前 5 次保證抽到還沒有的 */
export function pull(owned, rand, starter = false) {
  const all = roster().map(c => c.id), fresh = all.filter(id => !owned[id]);
  const pool = starter && fresh.length ? fresh : all;
  const id = pool[Math.floor(rand() * pool.length) % pool.length];
  const had = owned[id];
  if (!had) return { id, result: 'new' };
  if ((had.skill || 1) < SKILL_MAX) return { id, result: 'skill' };
  return { id, result: 'refund' };
}
/** 把轉蛋結果套進存檔（直接改 save），回傳說明 */
export function applyPull(save, res) {
  const o = save.owned;
  if (res.result === 'new') o[res.id] = { lv: 1, exp: 0, skill: 1 };
  else if (res.result === 'skill') o[res.id].skill = Math.min(SKILL_MAX, (o[res.id].skill || 1) + 1);
  else save.coins += DUP_REFUND;
  if (res.result === 'new' && !save.main) save.main = res.id;
  return res;
}

// ---- 存檔 ----
// ---- 寵物夥伴（2027-01-01 Machi：一次只帶一隻，戰鬥中跑來支援；只有闖關模式）----
// 行為與畫面在 pal.js。親密度：一起打完一局 +1、過關再依難度 +1～3；5 級，越高默契條集越快，Lv2 合體技、Lv3 多一個動作。
// text[0] 是基本支援、text[1] 是 Lv3 學會的；vs：特別剋的怪
export const PALS = {
  坂本龍喵: { no: 1, role: '打斷', act: '貓掌拍怪', vs: ['redo', 'boss'], text: ['跳上去一掌拍下去，一定打斷，怪物暈 3 秒', '再補一掌，怪物暈更久，附近的頭一起拍掉'] },
  咪咪喵: { no: 2, role: '清場', act: '伸懶腰', vs: ['copier', 'kpi'], text: ['伸一個超長懶腰，清掉一整排', '翻身再伸一次，多清一排'] },
  腸汪: { no: 3, role: '救援', act: '咬開救人', vs: ['octo', 'sheet', 'dragon', 'bug'], text: ['跑過盤面，被纏住、鎖住、燒焦的頭全部咬開，再叼來一顆泡泡', '叼來的變成威力更大的星星泡泡'] },
  北泡泡: { no: 4, role: '保護', act: '雲朵護盾', vs: ['clock', 'ghost'], text: ['用雲包住盤面 6 秒，擋下一招並讓怪物暈一下，時間停 3 秒', '雲多撐 3 秒，可以擋兩招'] },
};
export const BOND = [0, 4, 12, 28, 52], BOND_MAX = BOND.length;
export const bondLv = n => BOND.filter(v => (n || 0) >= v).length;
export const palNeed = lv => 104 - lv * 8;   // 默契條：消幾顆頭滿
export const bondGain = (win, diff) => 1 + (win ? 1 + Math.max(0, DIFFS.findIndex(d => d.id === diff)) : 0);
export const bondText = lv => ['', '一起過關就會變熟', '學會合體技', '學會新動作', '默契條集得更快', '開場就有半條默契'][lv];
/** 這局帶哪一隻：要已擁有、不能是現在的主角；沒選過就帶第一隻可以帶的，選了「不帶」就是空字串 */
export function palOf(save) {
  const ok = Object.keys(PALS).filter(id => save.owned[id] && id !== save.main && !isGone(id));
  return save.pal === 'none' ? '' : ok.includes(save.pal) ? save.pal : ok[0] || '';
}
/** 合體技加成：看主角的技能類型 */
export const DUO_TEXT = { 消除: '再多清一大片', 時間: '再多 4 秒', 輔助: '6 秒內傷害與分數 ×1.5', 分數: 'Fever 條直接加一半', 資源: '多拿 40 遊戲幣' };
const cleanBond = b => Object.fromEntries(Object.keys(PALS).filter(id => b?.[id]).map(id => [id, clampInt(b[id], 0, 9999)]));

export function freshSave(me) {
  const save = { v: SAVE_VERSION, coins: 0, owned: {}, main: '', starter: STARTER_PULLS, best: 0, sbest: 0, week: '', weekBest: 0, sweekBest: 0,
    stats: { games: 0, total: 0, longest: 0, skills: 0, fevers: 0, topCombo: 0, topSkills: 0, topFevers: 0 }, items: [], sound: true, at: 0,
    daily: freshDaily(''), tix: { got: 0, used: 0 }, comp: {}, met: {}, stages: {}, pal: '', bond: {} };
  if (me && byId[me]) { save.owned[me] = { lv: 1, exp: 0, skill: 1 }; save.main = me; }
  return save;
}
export function readSave(raw, me) {
  const base = freshSave(me);
  if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION) return base;
  const save = { ...base, ...raw, stats: { ...base.stats, ...(raw.stats || {}) } };
  save.owned = {};
  for (const [id, o] of Object.entries(raw.owned || {})) if (byId[id]) save.owned[id] = {
    lv: clampInt(o.lv, 1, LEVEL_MAX), exp: clampInt(o.exp, 0, 1e7), skill: clampInt(o.skill, 1, SKILL_MAX) };
  if (me && byId[me] && !save.owned[me]) save.owned[me] = { lv: 1, exp: 0, skill: 1 };
  settleMain(save, me);
  save.coins = clampInt(save.coins, 0, 1e9);
  save.items = (Array.isArray(raw.items) ? raw.items : []).filter(id => ITEMS.some(i => i.id === id));
  const d = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
  save.daily = { day: /^\d{4}-\d{2}-\d{2}$/.test(String(d.day || '')) ? d.day : '', prog: {}, claimed: (Array.isArray(d.claimed) ? d.claimed : []).filter(k => DAILY_POOL.some(m => m.id === k)), bonus: Boolean(d.bonus) };
  for (const m of DAILY_POOL) if (d.prog?.[m.id]) save.daily.prog[m.id] = clampInt(d.prog[m.id], 0, 1e9);
  save.tix = { got: clampInt(raw.tix?.got, 0, 1e6), used: clampInt(raw.tix?.used, 0, 1e6) };
  save.comp = cleanComp(raw.comp, save.owned); save.met = cleanMet(raw.met);
  save.stages = cleanStages(raw.stages);
  save.pal = raw.pal === 'none' || PALS[raw.pal] ? raw.pal : ''; save.bond = cleanBond(raw.bond);
  return save;
}
/** 合併兩份存檔（同一人不同裝置／訪客存檔／雲端）：只增不減。角色取等級與技能較高的、免費轉蛋取剩較少的、
 *  最高分與統計取大的；主角與音效跟著比較新的那份。遊戲幣不在這裡合併（雲端錢包管），回傳沿用 a 的 coins。 */
export function mergeSave(a, b, me) {
  if (!b || typeof b !== 'object') return a;
  const B = readSave({ ...freshSave(me), ...b, v: SAVE_VERSION, coins: 0 }, me);
  const out = { ...a, owned: { ...a.owned }, stats: { ...a.stats } };
  for (const [id, o] of Object.entries(B.owned)) {
    const m = out.owned[id];
    if (!m) { out.owned[id] = { ...o }; continue; }
    const hi = o.lv > m.lv || (o.lv === m.lv && o.exp > m.exp) ? o : m;
    out.owned[id] = { lv: hi.lv, exp: hi.exp, skill: Math.max(m.skill, o.skill) };
  }
  out.starter = Math.min(a.starter, B.starter);
  out.best = Math.max(a.best || 0, B.best || 0); out.sbest = Math.max(a.sbest || 0, B.sbest || 0);
  for (const k of Object.keys(out.stats)) out.stats[k] = Math.max(Number(out.stats[k]) || 0, Number(B.stats[k]) || 0);
  if (B.week && B.week === a.week) { out.weekBest = Math.max(a.weekBest || 0, B.weekBest || 0); out.sweekBest = Math.max(a.sweekBest || 0, B.sweekBest || 0); }
  else if (B.week && B.week > (a.week || '')) { out.week = B.week; out.weekBest = B.weekBest || 0; out.sweekBest = B.sweekBest || 0; }
  const newer = (Number(B.at) || 0) > (Number(a.at) || 0);
  if (newer && out.owned[B.main]) out.main = B.main;
  if (newer && B.pal) out.pal = B.pal;
  out.bond = { ...(a.bond || {}) }; for (const [k, v] of Object.entries(B.bond)) out.bond[k] = Math.max(out.bond[k] || 0, v);
  if (newer) { out.sound = B.sound; out.at = Number(B.at) || 0; }
  out.daily = mergeDaily(a.daily, B.daily);
  out.tix = { got: Math.max(a.tix?.got || 0, B.tix.got), used: Math.max(a.tix?.used || 0, B.tix.used) };
  out.stages = { ...(a.stages || {}) }; for (const [k, v] of Object.entries(B.stages)) out.stages[k] = Math.max(out.stages[k] || 0, v);
  out.comp = { ...(a.comp || {}) }; for (const [k, v] of Object.entries(B.comp)) out.comp[k] = Math.max(out.comp[k] || 0, v);
  out.met = { ...(a.met || {}), ...B.met };
  settleMain(out, me);
  return out;
}
/** 上傳雲端的部分（不含遊戲幣與道具） */
export const cloudPart = s => ({ owned: s.owned, main: s.main, starter: s.starter, best: s.best, sbest: s.sbest, week: s.week, weekBest: s.weekBest, sweekBest: s.sweekBest, stats: s.stats, sound: s.sound, at: s.at, daily: s.daily, tix: s.tix, comp: s.comp, met: s.met, stages: s.stages, pal: s.pal, bond: s.bond });
const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || lo));

// ---- 每日任務（台北時間每天 00:00 換）----
// 每天從題庫抽 3 個（同一天同一人固定），各給遊戲幣；3 個都領完再開大獎：轉蛋券 1 張＋遊戲幣。
// 遊戲幣算進小遊戲共用的每日上限（伺服器管），轉蛋券不算遊戲幣。
// 2026-12-20 Machi 定：任務一律是「累計」（跨局加總），不要單局達標或連續條件。
export const DAILY_POOL = [
  { id: 'games', text: '玩 3 局', need: 3, coin: 300 },
  { id: 'scoreSum', text: '累計拿到 250,000 分', need: 250000, coin: 400 },
  { id: 'clear', text: '累計消掉 300 顆頭', need: 300, coin: 300 },
  { id: 'bigLink', text: '累計連 7 顆以上 5 次', need: 5, coin: 400 },
  { id: 'fever', text: '進入 Fever 2 次', need: 2, coin: 300 },
  { id: 'skill', text: '放技能 3 次', need: 3, coin: 300 },
  { id: 'bubble', text: '戳破 6 顆泡泡', need: 6, coin: 300 },
  { id: 'links', text: '累計連線消除 50 次', need: 50, coin: 400 },
];
export const DAILY_BONUS = { coin: 500, tickets: 1 };
export function dayKey(t = Date.now()) { return new Date(t + 8 * 3600_000).toISOString().slice(0, 10); }
export function dailyFor(day, who = '') {
  let h = 2166136261; for (const ch of day + '|' + who) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = rng(h >>> 0), pool = [...DAILY_POOL];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  if (!pool.slice(0, 3).some(m => m.id === 'games')) pool[2] = DAILY_POOL[0];   // 每天都有一個「玩幾局」的簡單任務
  return pool.slice(0, 3);
}
export function freshDaily(day) { return { day, prog: {}, claimed: [], bonus: false }; }
/** 一局結束後更新任務進度（全部跨局累計） */
export function dailyAfterGame(d, r) {
  const p = { ...d.prog }, add = (k, v) => { p[k] = (p[k] || 0) + Math.max(0, v || 0); };
  add('games', 1); add('scoreSum', r.score); add('clear', r.cleared); add('bigLink', r.bigLinks); add('fever', r.fevers); add('skill', r.skills); add('bubble', r.bubbles); add('links', r.links);
  return { ...d, prog: p };
}
/** 合併兩份每日任務（同一天：進度取大、已領取聯集；不同天：留比較新的那天） */
export function mergeDaily(a, b) {
  if (!b || !b.day) return a; if (!a || !a.day || b.day > a.day) return { ...freshDaily(b.day), ...b, prog: { ...(b.prog || {}) }, claimed: [...(b.claimed || [])] };
  if (b.day < a.day) return a;
  const prog = { ...a.prog }; for (const [k, v] of Object.entries(b.prog || {})) prog[k] = Math.max(prog[k] || 0, Number(v) || 0);
  return { day: a.day, prog, claimed: [...new Set([...(a.claimed || []), ...(b.claimed || [])])], bonus: Boolean(a.bonus || b.bonus) };
}
export const ticketsLeft = s => Math.max(0, (s.tix?.got || 0) - (s.tix?.used || 0));

/** 這週的代號（台北時間，週一開始），週紀錄用 */
export function weekKey(t = Date.now()) {
  const d = new Date(t + 8 * 3600_000), day = (d.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return mon.toISOString().slice(0, 10);
}

/** 這局盤面上的 5 種（或 4 種）頭：主角＋從已擁有的隨機挑；不夠就請還沒收集到的同事來客串（Lv1、不能放技能），再不夠才補透明人 */
export function boardTypes(save, rand, four = false) {
  const n = four ? 4 : 5, main = save.main;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const others = shuffle(liveOwned(save).filter(id => id !== main));
  const guests = shuffle(roster().map(c => c.id).filter(id => !save.owned[id]));
  const list = [main, ...others, ...guests].slice(0, n);
  let g = 0; while (list.length < n) list.push(GHOST + (g++ ? g : ''));
  return list;
}
export const isGhost = id => String(id).startsWith(GHOST);

/** 可重現的亂數（mulberry32） */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- 關卡與怪物（2026-12-20，參考 Marvel Tsum Tsum：每關一隻怪、消除扣怪的血、簡單／普通／地獄）----
// 傷害：連 n 顆 → n ×（1 + 0.15 ×（n − 3）），連越長越痛；Fever ×1.5；主角技能型別剛好是怪物弱點 ×1.3。
// 技能、泡泡消掉的每顆算 1.5。怪物每隔一段時間放自己的招（會先預告、可以打斷），難度決定血量、出招間隔與力道。
// 2027-01-01 三種難度拉開：hp＝血量倍率（關卡 1 → 10，之後固定）、acts＝幾招、twin＝一律連招、rage＝每隻怪半血都暴怒、brk＝打斷要連幾顆［一般, 在牠身邊］
// 地獄（2027-01-01 二次加重）：wall＝［關卡, 血量］折線，不看第幾章的基礎血量，專門給等級高、帶寵物的玩家；tell 預告變短、stun 打斷後暈幾秒、armor 暴怒後要幾下才打斷
export const DIFFS = [
  { id: 'easy', name: '簡單', hp: [.9, .7], gap: 1.35, power: .65, score: 1, reward: 300, run: [4, 6], acts: 1, brk: [7, 4], note: '怪物只會一招、血量少，同款頭掉得多' },
  { id: 'normal', name: '普通', hp: [1.7, 2.2], gap: 1, power: 1, score: 1.25, reward: 600, run: [3, 5], brk: [7, 4], note: '兩招輪流出、血量加厚，要會打斷和放技能' },
  { id: 'hell', name: '地獄', hp: [0, 0], wall: [[1, 2500], [10, 2900], [50, 3300], [150, 6500]], gap: .72, power: 1.5, score: 1.6, reward: 1200, run: [2, 5], twin: true, rage: true, brk: [9, 6], tell: .85, stun: .9, armor: 2, tough: { combo: 1.2, sheet: 1.15, copier: 1.05 }, note: '血量超厚、兩招連著出，半血暴怒後要打兩下才斷招' },
];
// 招式（2027-01-01 全部重做，參考 Tsum Tsum 的魔王關）：每隻怪有自己的招，出招前會預告，可以打斷。做法在 mon.js 的 CAST。
const by = (lo, mid, hi) => p => p < .9 ? lo : p < 1.3 ? mid : hi;
export const ATTACKS = {
  // 死線鬧鐘
  tbomb: { name: '倒數鬧鐘', text: n => `在 ${n} 顆頭上裝倒數鬧鐘，6 秒內沒消掉（或消掉旁邊的），每顆 −1 秒`, amt: (p, s) => Math.round(1 + p * 1.5 + s * .08) },
  ring: { name: '催稿鈴', text: n => `鈴聲把大頭震開，時間 −${n} 秒`, amt: by(1, 2, 3) },
  // 開不完會章魚
  wrap: { name: '觸手纏繞', text: n => `伸出觸手纏住 ${n} 顆頭，旁邊有消除才會鬆開`, amt: (p, s) => Math.round(3 + p * 2.5 + s * .2) },
  ink: { name: '墨汁潑灑', text: n => `噴 ${n} 灘墨汁遮住盤面，在附近消除就擦掉`, amt: (p, s) => Math.round(1 + p * 1.2 + s * .06) },
  // 卡紙影印機
  copy: { name: '黑白影印', text: n => `掃描線掃過盤面，大頭變黑白影本 ${n} 秒，要看臉認人`, amt: p => Math.round(3 + p * 1.5) },
  jam: { name: '卡紙噴射', text: n => `往前方噴出 ${n} 團廢紙，旁邊有消除才清得掉`, amt: (p, s) => Math.round(2 + p * 2 + s * .2) },
  // 臭蟲大王
  egg: { name: '下蛋', text: n => `生 ${n} 顆蟲蛋，6 秒後孵化，把旁邊的頭咬成別人；趁早在旁邊消除`, amt: (p, s) => Math.round(1 + p + s * .05) },
  glitch: { name: '當機', text: n => `${n} 顆頭當機，一直變來變去`, amt: (p, s) => Math.round(4 + p * 3 + s * .2) },
  // 再改一版
  undo: { name: '復原上一步', text: n => `把最近 8 秒受的傷補回來（最多 ${n}% 血量），一定要打斷`, amt: p => Math.round(5 + p * 5) },
  erase: { name: '橡皮擦', text: n => `橡皮擦掃過 ${n} 排，掃到的頭全部換人`, amt: by(1, 1, 2) },
  // 報表巨人
  stomp: { name: '巨人跺腳', text: n => `跳起來重重踩下，踩扁 ${n} 顆頭，其他全部彈飛`, amt: (p, s) => Math.round(3 + p * 2.5 + s * .2) },
  cells: { name: '鎖定儲存格', text: n => `鎖住 ${n} 個格子裡的頭，旁邊有消除就解開`, amt: by(2, 3, 4) },
  // 加班幽靈
  dark: { name: '關燈', text: n => `關燈 ${n} 秒，只有手指附近看得到`, amt: p => Math.round(3 + p * 1.5) },
  possess: { name: '附身', text: n => `附身在 ${n} 顆頭上，讓它們飄起來不能連`, amt: (p, s) => Math.round(3 + p * 2 + s * .2) },
  // 客訴火龍
  fire: { name: '噴火', text: n => `往下噴出一道火，燒焦 ${n} 顆頭，旁邊有消除就熄火`, amt: (p, s) => Math.round(4 + p * 3 + s * .2) },
  dive: { name: '俯衝', text: () => '從空中俯衝橫掃盤面，把大頭撞飛', amt: () => 1 },
  // KPI 魔像
  target: { name: '目標上調', text: n => `舉起金盾 10 秒，傷害只剩三成；一次連 ${n} 顆以上或放技能就打破`, amt: by(6, 7, 8) },
  brick: { name: '業績金磚', text: n => `砸下 ${n} 塊金磚，旁邊要消除兩次才敲得碎`, amt: (p, s) => Math.round(1 + p * 1.5 + s * .1) },
  // 年終大魔王
  steal: { name: '沒收年終', text: n => `大手抓走 ${n * 10}% 技能集氣`, amt: by(3, 4, 5) },
  summon: { name: '召喚部下', text: () => '叫前面打過的怪出來幫牠出一招', amt: () => 1 },
  hole: { name: '黑洞', text: () => '把大頭全部吸過去攪亂，再一口氣炸開', amt: () => 1 },
};
// 怪物的特性（每關一種）：弱點讓某種打法特別痛，玩家照著打就輕鬆；皮厚是抗性
export const TRAITS = {
  combo: { name: '怕連擊', text: '連擊越多傷害越高（最多 ×1.8）' },
  long: { name: '怕長連線', text: '一次連 8 顆以上傷害 ×1.45' },
  bomb: { name: '怕炸彈', text: '泡泡炸到牠傷害 ×2.5，還會暈 1 秒' },
  skill: { name: '怕技能', text: '技能的傷害 ×1.8' },
  fever: { name: '怕 Fever', text: 'Fever 中傷害 ×2.2（平常 ×1.5）' },
  near: { name: '怕近身', text: '在牠身邊消除傷害 ×2.2（平常 ×1.5）' },
};
export const TRAIT_KEYS = Object.keys(TRAITS);
/** 特性的傷害倍率：src＝link（連線）／skill（技能）／bomb（泡泡）；n＝這次連幾顆、combo＝連擊數 */
export function traitMult(trait, { src = 'link', n = 0, combo = 0, fever = false } = {}) {
  if (trait === 'combo' && src === 'link') return 1 + .1 * Math.min(8, combo);
  if (trait === 'long' && src === 'link' && n >= 8) return 1.45;
  if (trait === 'bomb' && src === 'bomb') return 2.5;
  if (trait === 'skill' && src === 'skill') return 1.8;
  if (trait === 'fever' && fever) return 2.2 / 1.5;
  return 1;
}
export const nearBonus = trait => trait === 'near' ? 2.2 : NEAR_BONUS;
// 闖關長期規劃（2026-12-20 Machi 定的）：總共 150 關＝15 章 × 10 關，之後可能再加；目前先開放到第 50 關（第 1～5 章）。
// 每章 10 隻怪照固定順序出場（第 10 關一定是大魔王），後面的章節換顏色（hue）、名字加稱號、第 3 章起會連招、血量與出招速度往上加。
// BASE 的 hp：第 1 章簡單難度的血量；gap：出招間隔（秒）；weak：弱點技能型別
const BASE = [
  { mon: 'clock', name: '死線鬧鐘', color: '#ff6b6b', hp: 150, gap: 12, weak: '時間', atks: ['tbomb', 'ring'], trait: 'combo', line: '叮鈴鈴！截稿時間到了！' },
  { mon: 'octo', name: '開不完會章魚', color: '#b48cff', hp: 175, gap: 11.5, weak: '輔助', atks: ['wrap', 'ink'], trait: 'near', line: '再開一個會就好…' },
  { mon: 'copier', name: '卡紙影印機', color: '#7fc8c0', hp: 200, gap: 11, weak: '消除', atks: ['copy', 'jam'], trait: 'bomb', line: '卡紙卡紙卡紙！' },
  { mon: 'bug', name: '臭蟲大王', color: '#8fd16a', hp: 225, gap: 10.5, weak: '分數', atks: ['egg', 'glitch'], trait: 'skill', line: '在我電腦上是好的啊～' },
  { mon: 'redo', name: '再改一版', color: '#f2f2f2', hp: 255, gap: 10, weak: '輔助', atks: ['undo', 'erase'], easy: 'erase', ease: .92, trait: 'long', line: '還是用第一版好了。' },
  { mon: 'sheet', name: '報表巨人', color: '#4fbf7a', hp: 285, gap: 9.5, weak: '消除', atks: ['stomp', 'cells'], trait: 'combo', line: '這格公式誰改的？' },
  { mon: 'ghost', name: '加班幽靈', color: '#9fd0ff', hp: 315, gap: 9, weak: '時間', atks: ['dark', 'possess'], trait: 'fever', line: '今晚也不回家喔～' },
  { mon: 'dragon', name: '客訴火龍', color: '#ff9147', hp: 350, gap: 8.8, weak: '分數', atks: ['fire', 'dive'], ease: .82, trait: 'near', line: '叫你們主管出來！' },
  { mon: 'kpi', name: 'KPI 魔像', color: '#ffc94d', hp: 390, gap: 8.5, weak: '資源', atks: ['target', 'brick'], trait: 'bomb', line: '目標再往上調 20%。' },
  { mon: 'boss', name: '年終大魔王', color: '#8a5cd6', hp: 440, gap: 8, weak: '消除', atks: ['steal', 'summon'], trait: 'long', line: '想領年終？先打倒我！' },
];
// 章節：名稱、怪物稱號、顏色旋轉角度（CSS hue-rotate）
export const CHAPTERS = [
  { name: '新人報到', title: '', hue: 0 },
  { name: '加班修羅場', title: '暴走', hue: 160 },
  { name: '跨部門大亂鬥', title: '暗黑', hue: 250 },
  { name: '提案季', title: '黃金', hue: 45 },
  { name: '年終決戰', title: '究極', hue: 310 },
  { name: '尾牙驚魂', title: '狂歡', hue: 100 },
  { name: '出差風暴', title: '颱風', hue: 200 },
  { name: '搬家大作戰', title: '巨大', hue: 20 },
  { name: '稽核來襲', title: '鐵面', hue: 280 },
  { name: '品牌改版', title: '彩虹', hue: 130 },
  { name: '新品上市', title: '爆紅', hue: 340 },
  { name: '展覽地獄', title: '閃耀', hue: 70 },
  { name: '總部巡查', title: '菁英', hue: 220 },
  { name: '併購危機', title: '霸王', hue: 0 },
  { name: '傳說設計部', title: '傳說', hue: 180 },
];
export const STAGE_TOTAL = CHAPTERS.length * 10;   // 150 關（規劃）
export const STAGE_OPEN = 50;                       // 目前開放到第幾關；開新章節改這裡（Worker heads-save.ts 的 STAGE_COUNT 已涵蓋 150）
/** 第 n 關的數值：第 1 章照原本 10 關；之後每關血量 +6、出招間隔 −0.05 秒（最快 6 秒）
 *  每章第 5 關是中魔王（血 ×1.1、半血時暴怒出招變快）、第 10 關是大魔王（血 ×1.15、半血進入第二階段：無敵 2 秒、出招變快、會連招、多一招黑洞）。
 *  特性：第 1 章照 BASE，之後每章換一種（避開和上一章同關一樣），所以 50 關的「怪＋特性」都不一樣。 */
function makeStage(id) {
  const c = Math.floor((id - 1) / 10), i = (id - 1) % 10, b = BASE[i], ch = CHAPTERS[c];
  // 招式是每隻怪自己的，不混用；第 3 章起會「連招」（兩招接著出）
  const atks = [...b.atks], twin = c >= 2;
  const boss = i === 9 ? 'big' : i === 4 ? 'mid' : '';
  const trait = c === 0 ? b.trait : TRAIT_KEYS[(TRAIT_KEYS.indexOf(b.trait) + c * 2 + (c > 2 ? 1 : 0)) % TRAIT_KEYS.length];
  const hp = id <= 10 ? Math.round(b.hp * (i === 4 ? 1.1 : 1)) : Math.round((440 + 6 * (id - 10)) * (i === 9 ? 1.15 : i === 4 ? 1.1 : 1) * (.9 + i * .011) * (b.ease || 1));   // ease：招式特別傷的怪，第 2 章起血量少一點
  const gap = id <= 10 ? b.gap : +Math.max(6, b.gap - .05 * (id - 10) - c * .1).toFixed(2);
  const rage = boss === 'big' ? ['hole'] : [];   // 大魔王第二階段多一招
  return { ...b, id, chapter: c + 1, no: i + 1, hue: ch.hue, name: ch.title ? ch.title + b.name : b.name, base: b.name, hp, gap, atks, trait, boss, rage, twin,
    lvl: Math.min(10, i + 1) + c * 1.5 };   // lvl：招式強度與走路速度用（第 1 章＝關卡號碼）
}
export const STAGES = Array.from({ length: STAGE_TOTAL }, (_, k) => makeStage(k + 1));
export const OPEN_STAGES = STAGES.slice(0, STAGE_OPEN);
export const chapterOf = id => Math.floor((Number(id) - 1) / 10) + 1;
export const CHAPTERS_OPEN = Math.ceil(STAGE_OPEN / 10);
// 經典計分模式：2026-12-20 Machi 要保留以前的玩法（沒有怪物、純拚分數、頭照舊隨機掉落）
export const CLASSIC = 'classic';
export const stageOf = id => STAGES.find(s => s.id === Number(id)) || STAGES[0];
export const diffOf = id => DIFFS.find(d => d.id === id) || DIFFS[0];
export const diffIndex = id => Math.max(0, DIFFS.findIndex(d => d.id === id));
/** 這關這個難度的怪物數值 */
export function monsterFor(stageId, diffId) {
  const s = stageOf(stageId), d = diffOf(diffId);
  const k = d.hp[0] + (d.hp[1] - d.hp[0]) * (Math.min(10, s.id) - 1) / 9;
  // 地獄的血牆：折線內插 × 這隻怪的係數（中魔王 1.1、大魔王 1.15、招式特別傷的怪少一點）
  const wall = d.wall && d.wall.slice(1).reduce((v, [x, y], i) => s.id > d.wall[i][0] ? d.wall[i][1] + (y - d.wall[i][1]) * Math.min(1, (s.id - d.wall[i][0]) / (x - d.wall[i][0])) : v, d.wall[0][1]) * (s.boss === 'big' ? 1.15 : s.boss === 'mid' ? 1.1 : 1) * (s.ease || 1) * (d.tough?.[s.trait] || 1) * (d.tough?.[s.mon] || 1);
  const atks = d.acts === 1 ? [s.easy || s.atks[0]] : s.atks;   // 簡單只出一招
  return { ...s, diff: d.id, diffName: d.name, maxHp: Math.round(wall || s.hp * k), gap: +(s.gap * d.gap).toFixed(2), power: d.power, scoreMult: d.score,
    atks, twin: d.acts === 1 ? false : Boolean(d.twin || s.twin), canRage: Boolean(s.boss || d.rage), brk: d.brk, tell: d.tell || 1, stunSec: d.stun || 1.6, armor: d.armor || 1,
    acts: atks.map(k => ({ kind: k, n: ATTACKS[k].amt(d.power, s.lvl) })),
    rageActs: (s.rage || []).map(k => ({ kind: k, n: ATTACKS[k].amt(d.power, s.lvl) })),
    // 怪物在盤面裡走動的速度、火龍俯衝的速度
    walk: Math.round(45 + 35 * d.power + s.lvl * 2), rushSpeed: Math.round(330 + 170 * d.power) };
}
export const linkDamage = n => n * (1 + 0.15 * Math.max(0, n - 3));
export const SKILL_DAMAGE = 1.5;
export const NEAR_BONUS = 1.5;   // 在怪物身邊消除（連線有頭碰到怪）傷害 ×1.5
/** 第幾關通到哪個難度（0＝沒過、1＝簡單、2＝普通、3＝地獄） */
export const stageCleared = (save, id) => Math.max(0, Math.min(3, Number(save.stages?.[id]) || 0));
/** 能不能挑戰：簡單要先過前一關簡單；普通要先過這關簡單；地獄要先過這關普通 */
export function stageOpen(save, id, diffId) {
  if (diffId === CLASSIC) return true;   // 經典計分模式（沒有怪物）隨時都能玩
  if (!(Number(id) >= 1 && Number(id) <= STAGE_OPEN)) return false;   // 還沒開放的關卡
  const d = diffIndex(diffId);
  if (d === 0) return Number(id) === 1 || stageCleared(save, Number(id) - 1) >= 1;
  return stageCleared(save, id) >= d;
}
// 首次通過獎勵：第 1 章每關 +50，之後每關 +25
export const stageReward = (id, diffId) => diffOf(diffId).reward + (Math.min(10, Number(id)) - 1) * 50 + Math.max(0, Number(id) - 10) * 25;
/** 打倒怪物：記錄進度，第一次通過這個難度回傳獎勵遊戲幣（直接改 save） */
export function winStage(save, id, diffId) {
  const lv = diffIndex(diffId) + 1, had = stageCleared(save, id);
  save.stages = { ...(save.stages || {}) };
  if (lv <= had) return { first: false, coin: 0 };
  save.stages[id] = lv; const coin = stageReward(id, diffId); save.coins += coin;
  return { first: true, coin };
}
/** 第一個還沒打過的關卡（選關畫面預設選這個） */
export function nextStage(save) {
  for (const d of [0, 1, 2]) for (const s of OPEN_STAGES) if (stageOpen(save, s.id, DIFFS[d].id) && stageCleared(save, s.id) <= d) return { stage: s.id, diff: DIFFS[d].id };
  return { stage: STAGE_OPEN, diff: 'hell' };
}
export function cleanStages(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (let id = 1; id <= STAGE_TOTAL; id++) { const v = Math.floor(Number(raw[id])) || 0; if (v > 0) out[id] = Math.min(3, v); }
  return out;
}
