// 椅戰到底（辦公室槍戰 3D 版）的所有數值。調平衡只改這個檔案；瀏覽器與 node 測試共用（不可 import three）。

export const ARENA = 22;          // 舊版方形場地半寬（只剩舊測試與一些尺寸參考在用）
// 道路關（2026-12-12 使用者定的）：每層樓是一條往前（-z）推進的長走廊。
// 道路段沿路刷怪；走進戰區入口關門，打倒小魔王／魔王才開門；魔王打完電梯出現在盡頭。
export const ROAD = {
  hw: 11,                          // 走廊半寬
  z1: 14, z0: -146,                // 起點後牆、終點牆
  start: 6,                        // 出生點 z
  gates: [-40, -66, -118],         // 安全門：小魔王區入口、出口、魔王區入口
  mini: [-40, -66], boss: [-118, -146],   // 兩個戰區的範圍（z 由大到小）
  ahead: [13, 26],                 // 道路段怪物出生在玩家前方幾公尺
  despawn: 34,                     // 小怪落後所有玩家這麼遠就回收
  miniT: 100, bossT: 190,
  // 隔間牆（2026-12-12 使用者要「有隔間、要過門」）：doors＝門的 x（寬 DOOR_W），spine＝門後房間被長隔板分成左右兩條路的 z 範圍。
  // 奇數樓層左右鏡像。門是自動門：有人走近就開，開了不再關。
  walls: [
    { z: -4, doors: [-6.5] },
    { z: -22, doors: [-7, 7], spine: [-24.5, -36.5] },
    { z: -83, doors: [6.5] },
    { z: -100, doors: [-7, 7], spine: [-102.5, -114.5] },
  ],
  doorW: 3.4,          // 小魔王血量至少照這個秒數的難度算（避免一路衝過去太好打）
};
/** 目前走到哪一段：0 道路一、1 小魔王戰、2 道路二、3 魔王戰、4 魔王倒下 */
export const STAGE = ['road1', 'mini', 'road2', 'boss', 'done'];
/** 某層樓的隔間牆（套用左右鏡像） */
// 每層格局不同（2026-12-13 使用者：「每一關都長一樣，可以做高低差、斜坡、閣樓、夾層」）
// walls：隔間牆；decks：墊高的平台（h＝高度，rail＝邊緣欄杆；ramp＝斜坡，dir＝往哪個方向變高，h0＝坡底高度）
// h ≤ STEP 的低平台直接走得上去；h > LOFT 的是閣樓，怪物要走斜坡才上得去。
export const STEP = .65, LOFT = 1.5;
export const LAYOUTS = [
  { // 3F 開放式隔間：東側夾層辦公區、西側閣樓
    walls: ROAD.walls,
    decks: [
      { x0: 3, x1: 10.7, z0: -19, z1: -10, h: 1.8, rail: true, ramp: { x0: 7.2, x1: 10.7, z0: -10, z1: -4.6, dir: '-z' } },
      { x0: -10.7, x1: -4.5, z0: -98.5, z1: -90, h: 2.4, rail: true, ramp: { x0: -10.7, x1: -7.6, z0: -90, z1: -84, dir: '-z' } },
    ],
  },
  { // 2F 員工餐廳：兩階梯田式用餐區、東側高架走道
    walls: [{ z: -8, doors: [0] }, { z: -25, doors: [-7.5, 7.5] }, { z: -84, doors: [-6] }, { z: -101, doors: [-7, 7], spine: [-103.5, -114.5] }],
    decks: [
      { x0: -10.7, x1: -1.5, z0: -22, z1: -11, h: .7, ramp: { x0: -1.5, x1: 1.8, z0: -20, z1: -13, dir: '-x' } },
      { x0: -10.7, x1: -6, z0: -20.5, z1: -12.5, h: 1.4, ramp: { x0: -6, x1: -3.6, z0: -19, z1: -14, dir: '-x', h0: .7 } },
      { x0: 6, x1: 10.7, z0: -81, z1: -72, h: 1.7, rail: true, ramp: { x0: 6, x1: 10.7, z0: -72, z1: -67.6, dir: '-z' } },
      { x0: -10.7, x1: -4, z0: -98, z1: -91, h: .55 },
    ],
  },
  { // 1F 接待大廳：中央挑高廣場（前後斜坡）、西側二樓陽台、東側小舞台
    walls: [{ z: -10, doors: [-5.5, 5.5] }, { z: -28, doors: [0] }, { z: -86, doors: [-3] }, { z: -104, doors: [7] }],
    decks: [
      { x0: -5, x1: 5, z0: -24, z1: -14.5, h: .9, ramp: { x0: -3, x1: 3, z0: -14.5, z1: -11, dir: '-z' }, ramp2: { x0: -3, x1: 3, z0: -27.4, z1: -24, dir: '+z' } },
      { x0: -10.7, x1: -5, z0: -82, z1: -71, h: 2.6, rail: true, ramp: { x0: -10.7, x1: -7.8, z0: -71, z1: -67.6, dir: '-z' } },
      { x0: 3, x1: 10.7, z0: -115, z1: -108, h: .55 },
    ],
  },
  { walls: [{ z: -32, doors: [-5, 5] }, { z: -104, doors: [0] }], decks: [] },
  { walls: [{ z: -13, doors: [-5, 5] }, { z: -32, doors: [0] }, { z: -83, doors: [5] }, { z: -106, doors: [-5] }], decks: [] },
  { walls: [{ z: -32, doors: [0] }, { z: -106, doors: [-5, 5] }], decks: [
    { x0: 3, x1: 10, z0: -23, z1: -12, h: 1.6, ramp: { x0: 4, x1: 9, z0: -12, z1: -6, dir: '-z' } },
    { x0: -10, x1: -3, z0: -97, z1: -86, h: 1.6, ramp: { x0: -9, x1: -4, z0: -86, z1: -80, dir: '-z' } },
  ] },
  { walls: [], decks: [] },
];
export const wallsOf = floor => (LAYOUTS[floor] || LAYOUTS[0]).walls;
export const decksOf = floor => (LAYOUTS[floor] || LAYOUTS[0]).decks;
/** 斜坡在 (x,z) 的高度；不在斜坡上回傳 -1 */
export function rampAt(r, h1, x, z) {
  if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) return -1;
  const h0 = r.h0 || 0, t = r.dir === '-z' ? (r.z1 - z) / (r.z1 - r.z0) : r.dir === '+z' ? (z - r.z0) / (r.z1 - r.z0) : r.dir === '-x' ? (r.x1 - x) / (r.x1 - r.x0) : (x - r.x0) / (r.x1 - r.x0);
  return h0 + (h1 - h0) * t;
}
/** 地面高度（平台或斜坡上） */
export function groundAt(decks, x, z) {
  let g = 0;
  for (const d of decks) {
    if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) g = Math.max(g, d.h);
    for (const r of [d.ramp, d.ramp2]) if (r) { const h = rampAt(r, d.h, x, z); if (h > g) g = h; }
  }
  return g;
}
export const FLOOR_TIME = 210;    // 舊版：每層撐幾秒魔王才出現（道路關不用，保留給舊數值估算）
export const MINIBOSS_AT = 105;
export const MAX_ALIVE = 45;

// ───────── 人物模型：自動套用登入帳號（pixel-plaza 有 3D 模型的 6 位同事）─────────
// pivot 和 pixel-plaza/index.html 的 MODEL3D 一致；傅思凱沒有寫，用 PIVOT3D。沒有模型的帳號與訪客坐「代班假人」（借 Noise 的身形、灰色、不畫臉）。
export const PIVOT3D = { hips: [0, 1.5, .18], legL: [.52, 1.52, .18], legR: [-.52, 1.52, .18], armL: [.62, 2.78, .13], armR: [-.62, 2.78, .13], head: [0, 3.1, .2] };
export const CHARS = {
  Noise: { url: '../pixel-plaza/assets/people3d/noise.glb?v=5', pivot: { hips: [0, 1.208, -0.235], legL: [0.466, 1.148, -0.235], legR: [-0.466, 1.148, -0.235], armL: [0.679, 2.506, -0.217], armR: [-0.679, 2.506, -0.195], head: [0, 2.793, -0.235] } },
  Machi: { url: '../pixel-plaza/assets/machi3d/machi.glb?v=3', pivot: { hips: [0, 1.329, -0.06], legL: [0.453, 1.208, -0.06], legR: [-0.453, 1.208, -0.06], armL: [0.709, 2.37, 0.273], armR: [-0.709, 2.37, 0.273], head: [0, 3.2, -0.06] } },
  Anna: { url: '../pixel-plaza/assets/people3d/anna.glb?v=6', pivot: { hips: [0, 1.269, 0.301], legL: [0.606, 1.209, 0.301], legR: [-0.606, 1.209, 0.301], armL: [0.664, 2.536, 0.166], armR: [-0.664, 2.536, 0.166], head: [0, 2.959, 0.301] } },
  Amber: { url: '../pixel-plaza/assets/people3d/amber.glb?v=5', pivot: { hips: [0, 1.57, 0.124], legL: [0.28, 1.51, 0.124], legR: [-0.28, 1.51, 0.124], armL: [0.634, 2.656, 0.11], armR: [-0.634, 2.656, 0.11], head: [0, 3.26, 0.124] } },
  Leona: { url: '../pixel-plaza/assets/people3d/leona.glb?v=7', pivot: { hips: [0, 1.481, 0.444], legL: [0.632, 1.421, 0.444], legR: [-0.632, 1.421, 0.444], armL: [0.558, 2.99, 0.619], armR: [-0.664, 2.99, 0.619], head: [0, 3.171, 0.444] } },
  傅思凱: { url: '../pixel-plaza/assets/people3d/eric.glb?v=1', pivot: null },
};
export const MANNEQUIN = 'Noise';   // 代班假人借用的身形

// ───────── 椅子：取代原本的角色選擇；每張椅子有自己的被動與大絕（kit 決定效果）─────────
// rank＝要幾等職級才能買；price＝遊戲幣
export const CHAIRS = {
  std: { name: '標準辦公椅', color: 0x2fae6a, kit: 'frenzy', rank: 1, price: 0, passive: '射速 +12%', ult: { n: '截稿狂暴', d: '8 秒內射速 ×1.6、傷害 ×1.4' } },
  exec: { name: '主管皮椅', color: 0x5a3a2a, kit: 'quake', rank: 3, price: 600, passive: '最大血量 +25%', ult: { n: '震地', d: '周圍 8 公尺重創並暈眩 2 秒' } },
  gamer: { name: '電競賽車椅', color: 0xff3d6e, kit: 'lock', rank: 6, price: 1200, passive: '暴擊率 +10%', ult: { n: '鎖頭', d: '7 秒內傷害 ×1.8、暴擊率大增' } },
  sofa: { name: '茶水間沙發椅', color: 0x4fb87a, kit: 'tea', rank: 10, price: 2000, passive: '每秒回血 +2', ult: { n: '茶歇回復', d: '回滿血，再加一層大護盾（多人時隊友也回血）' } },
  mesh: { name: '人體工學網椅', color: 0x7a6cff, kit: 'broadcast', rank: 15, price: 3000, passive: '拾取範圍 +40%', ult: { n: '全頻道廣播', d: '全場怪物暈眩 2.5 秒，自己得到護盾' } },
  stool: { name: '工程師高腳椅', color: 0xffb000, kit: 'engineer', rank: 20, price: 4500, passive: '砲台傷害 +30%', ult: { n: '工程支援', d: '身邊放下 2 座投影砲台，持續 12 秒' } },
};
export const CHAIR_IDS = Object.keys(CHAIRS);
export const CHAR_IDS = Object.keys(CHARS);

// ───────── 武器：我們原本的 6 把（造型在 fps/guns.js）─────────
// dmg 每發傷害、rate 每秒發數、speed 子彈速度、range 射程
export const WEAPONS = {
  stapler: { name: '訂書機機槍', kind: 'bullet', dmg: 11, rate: 8, speed: 60, range: 34, spread: .025, color: 0xffd24a, rank: 1, price: 0, desc: '起始機槍，穩定連射' },
  shotgun: { name: '鍵盤霰彈槍', kind: 'shotgun', dmg: 9, rate: 1.7, speed: 48, range: 15, pellets: 7, cone: .3, knock: 5, color: 0xffffff, rank: 2, price: 400, desc: '近距離扇形轟一片，還會震退' },
  ruler: { name: '直尺穿透槍', kind: 'pierce', dmg: 46, rate: 1.4, speed: 95, range: 42, pierce: 5, color: 0xffb000, rank: 4, price: 700, desc: '一發貫穿一整排' },
  phone: { name: '電話榴彈砲', kind: 'rocket', dmg: 38, rate: 1.1, speed: 28, range: 30, splash: 3.2, color: 0x6ff0c0, rank: 7, price: 1100, desc: '像煙火一樣炸開一大片' },
  laser: { name: '簡報雷射筆', kind: 'beam', dmg: 5.5, rate: 14, range: 19, color: 0xff4fd8, rank: 11, price: 1600, desc: '持續光束，貫穿路上所有怪' },
  mouse: { name: '滑鼠雙槍', kind: 'bullet', dmg: 7, rate: 13, speed: 55, range: 28, spread: .05, homing: 5, color: 0x7fe3ff, rank: 16, price: 2200, desc: '射速超快，子彈會追附近的怪' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);
/** 副武器的火力（主武器的幾成）；每升一級 +25% */
export const SIDE_MUL = .55, SIDE_LV = .25;

// ───────── 椅子技能（E）─────────
export const CHAIR_SKILLS = {
  spin: { name: '旋轉攻擊', cd: 8, rank: 1, price: 0, desc: '原地狂轉 2 秒，周圍持續傷害並擊退' },
  rocket: { name: '火箭椅', cd: 9, rank: 5, price: 900, desc: '向前噴射衝撞，撞到怪或停下時爆炸' },
  slam: { name: '砸地衝擊波', cd: 8, rank: 9, price: 1300, desc: '跳到半空砸下，衝擊波暈眩一圈怪' },
};

// ───────── 玩家基本值 ─────────
export const PLAYER = { hp: 150, speed: 7.2, accel: 34, drag: 4.2, radius: .55, regen: 1, jump: 7.6, gravity: 22, dash: 19, dashTime: .26, dashCd: 1.8, iframe: .5, magnet: 3.4, ultMax: 100, ultPerKill: 1.1 };

// ───────── 職級（年資）：只能靠玩這款累積，決定工坊能解鎖與升到多高 ─────────
// 一年份的估算寫在 fps/README.md「一年養成估算」：一天 4 局 × 平均約 200 年資 ≈ 800／天，升到 60 級約 354 天。
export const RANK_MAX = 60;
export const rankNeed = r => 300 + 150 * r;   // 第 r 級升到 r+1 要多少年資
export function rankOf(exp) {
  let r = 1, e = Math.max(0, Math.floor(exp || 0));
  while (r < RANK_MAX && e >= rankNeed(r)) { e -= rankNeed(r); r++; }
  return { rank: r, into: e, need: r < RANK_MAX ? rankNeed(r) : 0 };
}
export const totalExpTo = rank => { let t = 0; for (let r = 1; r < rank; r++) t += rankNeed(r); return t; };
const TITLES = [[1, '實習生'], [5, '助理'], [10, '專員'], [15, '資深專員'], [20, '組長'], [25, '副理'], [30, '經理'], [35, '資深經理'], [40, '協理'], [45, '處長'], [50, '副總'], [55, '總經理'], [60, '董事長']];
export const rankTitle = r => TITLES.filter(t => r >= t[0]).pop()[1];
/** 一局的年資：擊倒、樓層、魔王、支線、通關；加班難度每級 +10% */
export function runExp(r, ot = 0) {
  const e = Math.floor(r.kills / 8) + r.floors * 25 + r.minis * 10 + r.bosses * 40 + r.quests * 8 + (r.win ? 80 : 0);
  return Math.round(e * (1 + .1 * ot));
}

// ───────── 跨局永久升級：椅子零件（8 種，各 30 級；能升到幾級看職級）─────────
export const CHAIR_UP = {
  seat: { name: '加厚坐墊', max: 30, per: .03, label: '最大血量' },
  wheel: { name: '靜音滾輪', max: 30, per: .01, label: '移動速度' },
  lift: { name: '氣壓桿', max: 30, per: .012, label: '衝刺與椅子技能冷卻縮短' },
  back: { name: '人體工學椅背', max: 30, per: .04, label: '椅子技能與大絕傷害' },
  arm: { name: '可調扶手', max: 30, per: .02, label: '所有武器傷害' },
  head: { name: '護頸頭枕', max: 30, per: .005, label: '暴擊率' },
  base: { name: '鋁合金五爪腳', max: 30, per: .008, label: '受到的傷害減少' },
  pouch: { name: '椅背置物袋', max: 30, per: .01, label: '局內經驗值' },
};
/** 職級 r 時，零件最多升到幾級（職級 54 才能全滿） */
export const partCap = r => Math.min(30, 3 + Math.floor(r / 2));
export const upCost = lv => Math.round(60 * 1.12 ** lv / 10) * 10;
// 武器熟練度：每把 20 級、每級傷害 +4%；能升到幾級看職級
export const MASTERY = { max: 20, per: .04 };
export const mastCap = r => Math.min(20, 1 + Math.floor(r / 3));
export const mastCost = lv => Math.round(80 * 1.15 ** lv / 10) * 10;
export const PERKS = {
  reroll: { name: '多一次重抽', rank: 3, price: 300, desc: '升級選項每局可多重抽 2 次' },
  study: { name: '在職進修', rank: 4, price: 400, desc: '局內經驗值 +15%' },
  tidy: { name: '整理控', rank: 6, price: 450, desc: '拾取範圍 +30%' },
  thick: { name: '厚臉皮', rank: 8, price: 700, desc: '受到的傷害 -10%' },
  headstart: { name: '提早上工', rank: 10, price: 800, desc: '開局直接升 2 級' },
  refill: { name: '續杯咖啡', rank: 12, price: 900, desc: '開局大絕就充好一半' },
  mentor: { name: '帶新人', rank: 14, price: 1000, desc: '多人時自己與隊友都拿到經驗 +10%' },
  otpay: { name: '加班費', rank: 18, price: 1400, desc: '每過一層樓多回 20% 血' },
  revive: { name: '代理人', rank: 22, price: 1800, desc: '倒下時復活一次（回一半血）' },
  greed: { name: '年終獎金', rank: 26, price: 2200, desc: '這局拿到的遊戲幣 +25%' },
  lucky: { name: '抽籤王', rank: 30, price: 3500, desc: '升級時多一張卡可以選（四選一）' },
  senior: { name: '老鳥', rank: 40, price: 6000, desc: '年資 +15%' },
};
export const SLOTS = [{ rank: 1, price: 0 }, { rank: 12, price: 800 }, { rank: 35, price: 2500 }];   // Perk 欄位
// 加班難度：第一次通關後開放，每打贏一級開下一級（最多 20）
export const OT_MAX = 20;
export const overtime = ot => ({ hp: 1 + .18 * ot, dmg: 1 + .08 * ot, rate: 1 + .04 * ot, coin: 1 + .08 * ot });
// 多人合作：人越多，怪越多、越硬，魔王血量另外加
export const coop = n => { const k = Math.max(0, Math.min(3, (n || 1) - 1)); return { hp: 1 + .45 * k, alive: 1 + .35 * k, rate: 1 + .55 * k, boss: 1 + .9 * k }; };

// ───────── 局內升級（三選一）─────────
// 每項最多 max 級；kind 用來分類與上色
export const UPGRADES = {
  dmg: { name: '火力加強', kind: 'weapon', max: 5, d: l => `主武器傷害 +${20 * l}%` },
  rate: { name: '連射改裝', kind: 'weapon', max: 5, d: l => `主武器射速 +${12 * l}%` },
  multi: { name: '多管發射', kind: 'weapon', max: 3, d: l => `每次多射 ${l} 發` },
  pierce: { name: '貫穿彈頭', kind: 'weapon', max: 3, d: l => `子彈多貫穿 ${l} 隻` },
  crit: { name: '要害瞄準', kind: 'weapon', max: 5, d: l => `暴擊率 +${7 * l}%（兩倍傷害）` },
  poison: { name: '毒・過期便當', kind: 'element', max: 5, d: l => `打中附加中毒，每秒 ${Math.round(15 * l)}% 傷害，可疊 5 層` },
  fire: { name: '火・熱咖啡', kind: 'element', max: 5, d: l => `${15 + 7 * l}% 機率點燃；燒著的怪倒下會引燃旁邊` },
  ice: { name: '冰・冷氣團', kind: 'element', max: 5, d: l => `打中緩速 ${8 * l}%，疊滿會凍住` },
  shock: { name: '電・延長線', kind: 'element', max: 5, d: l => `${12 + 6 * l}% 機率電到附近 ${2 + Math.floor(l / 2)} 隻` },
  orbit: { name: '迴轉訂書針', kind: 'orbit', max: 5, d: l => `${l + 1} 支訂書針繞著椅子轉` },
  drone: { name: '空拍無人機', kind: 'orbit', max: 5, d: l => `無人機自動射擊（${l} 級）` },
  turret: { name: '投影砲台', kind: 'orbit', max: 5, d: l => `每 ${Math.max(5, 12 - l * 1.5)} 秒放一座砲台` },
  spikes: { name: '尖刺椅背', kind: 'chair', max: 5, d: l => `碰到、衝刺穿過的怪受 ${25 * l} 傷害` },
  cool: { name: '椅子保養', kind: 'chair', max: 5, d: l => `椅子技能冷卻 -${10 * l}%、衝刺冷卻 -${8 * l}%` },
  hp: { name: '多吃便當', kind: 'body', max: 5, d: l => `最大血量 +${15 * l}%，並回血` },
  regen: { name: '保溫杯', kind: 'body', max: 5, d: l => `每秒回 ${l} 點血` },
  speed: { name: '咖啡因', kind: 'body', max: 5, d: l => `移動速度 +${6 * l}%` },
  magnet: { name: '磁吸滑鼠墊', kind: 'body', max: 5, d: l => `拾取範圍 +${30 * l}%` },
  shield: { name: '公文夾護盾', kind: 'body', max: 5, d: l => `每 ${12 - l} 秒補一層 ${10 + 6 * l} 點護盾` },
};
/** 加裝副武器：每把一項，最多同時掛 2 把 */
export const SIDE_MAX = 2;
export const KIND_COLOR = { weapon: '#ffd166', element: '#ff8fe0', orbit: '#7fe3ff', chair: '#ffb070', body: '#5fe08a', side: '#c78bff', evolve: '#ffe066' };

/** 第 lv 級升到下一級要多少經驗 */
export const xpNeed = lv => Math.round(3 + 1.9 * lv + .08 * lv * lv);

// ───────── 怪物 ─────────
// model：mob＝舊版立體怪（mobs3d.js 的檔名清單），furn＝新做的家具怪（furniture-mobs.js）
// ai：chase 追著打、range 保持距離丟東西、charge 蓄力衝撞、tank 慢慢逼近
export const MOBS = {
  grunt: { name: '便條怪', model: 'mob', files: ['note', 'client_note', 'rush_note', 'upload_note', 'meeting_note'], hp: 26, speed: 3.1, dmg: 8, r: .55, size: 1.5, xp: 1, ai: 'chase' },
  runner: { name: '分身怪', model: 'mob', files: ['clone', 'client_clone', 'rush_clone', 'upload_clone'], hp: 18, speed: 5, dmg: 6, r: .5, size: 1.35, xp: 1, ai: 'chase' },
  chair: { name: '暴走辦公椅', model: 'furn', files: ['chair'], hp: 22, speed: 6.2, dmg: 7, r: .5, size: .85, xp: 1, ai: 'chase' },
  trash: { name: '垃圾桶', model: 'furn', files: ['trash'], hp: 45, speed: 2.6, dmg: 14, r: .6, size: 1.15, xp: 2, ai: 'charge' },
  spitter: { name: '會議怪', model: 'mob', files: ['meeting'], hp: 40, speed: 2.4, dmg: 9, r: .6, size: 1.7, xp: 2, ai: 'range', range: 12 },
  cactus: { name: '仙人掌', model: 'furn', files: ['cactus'], hp: 34, speed: 1.6, dmg: 8, r: .5, size: 1.25, xp: 2, ai: 'range', range: 14 },
  cabinet: { name: '檔案櫃', model: 'furn', files: ['cabinet'], hp: 150, speed: 1.7, dmg: 18, r: .8, size: 1.6, xp: 5, ai: 'tank' },
  brute: { name: '裝甲怪', model: 'mob', files: ['armor', 'client_armor', 'rush_armor', 'upload_armor', 'meeting_armor'], hp: 120, speed: 2.1, dmg: 16, r: .85, size: 2.3, xp: 4, ai: 'tank' },
  copier: { name: '暴走影印機', model: 'furn', files: ['copier'], hp: 3200, speed: 1.9, dmg: 22, r: 1.6, size: 2.6, xp: 60, ai: 'boss', boss: true },
  hydra: { name: '九頭奧客', model: 'mob', files: ['hydra'], hp: 4200, speed: 1.7, dmg: 26, r: 1.7, size: 4.6, xp: 80, ai: 'boss', boss: true },
};
// 小魔王：血量＝FLOORS[].miniHp ×時間／加班／人數成長（約 t=100 時 ×1.6），傷害×MINI_DMG，傷害×MINI_DMG（不再疊菁英倍率）
export const MINI_DMG = 1.25;
export const ELITE = { hp: 8, size: 1.55, dmg: 1.6, xp: 15 };
export const WINDUP = .5;   // 近戰出手前的蓄力秒數（腳下紅圈）

// ───────── 樓層 ─────────
export const FLOORS = [
  { id: 'cubicle', name: '3F 開放式隔間', short: '3F', mobs: { grunt: 6, runner: 3, chair: 3, trash: 1.5, spitter: 1 }, late: { brute: 1, cabinet: .6 }, mini: 'brute', boss: 'copier', hp: .8, dmg: .8, rate: .75, miniHp: 1000, bossHp: .9, bg: [0x1f4a35, 0xcfeadb] },
  { id: 'canteen', name: '2F 員工餐廳', short: '2F', mobs: { grunt: 4, runner: 5, chair: 4, trash: 2, cactus: 1.5, spitter: 1 }, late: { brute: 1.2, cabinet: 1 }, mini: 'spitter', boss: 'hydra', hp: 2.6, dmg: 1.1, rate: 1.05, miniHp: 1900, bossHp: 1.5, bg: [0x4a3320, 0xf3e3cf] },
  { id: 'lobby', name: '1F 接待大廳', short: '1F', mobs: { grunt: 3, runner: 4, chair: 3, trash: 2, cactus: 2.5, spitter: 2 }, late: { brute: 1.5, cabinet: 1.4 }, mini: 'cabinet', boss: 'hydra', hp: 6, dmg: 1.45, rate: 1.25, miniHp: 3400, bossHp: 2.6, bg: [0x23324a, 0xdde6f2], bossPhases: 3 },
  { id: 'garage', name: 'B1 地下停車場', short: 'B1', hint: '駛過黃箭頭，加速 3 秒並重置衝刺', mobs: { runner: 6, chair: 5, brute: 1 }, late: { cabinet: 1, spitter: 2 }, mini: 'chair', boss: 'copier', hp: 6.5, dmg: 1.48, rate: 1.28, miniHp: 3700, bossHp: 2.2, bg: [0x263244, 0x555d69] },
  { id: 'server', name: 'B2 機房', short: 'B2', hint: '站在藍色節點 1.2 秒，重置椅子技能並充能 25%', mobs: { spitter: 4, cabinet: 2, grunt: 5 }, late: { runner: 3 }, mini: 'cabinet', boss: 'hydra', hp: 7, dmg: 1.52, rate: 1.32, miniHp: 4100, bossHp: 1.85, bg: [0x122650, 0x385179] },
  { id: 'works', name: '4F 施工樓層', short: '4F', hint: '踩橘色彈跳板升空，落地震退周圍敵人', mobs: { brute: 2, trash: 4, chair: 3, grunt: 4 }, late: { spitter: 2 }, mini: 'brute', boss: 'copier', hp: 7.5, dmg: 1.58, rate: 1.35, miniHp: 4500, bossHp: 2.6, bg: [0x633a28, 0xf3bf92] },
  { id: 'roof', name: 'RF 屋頂花園', short: 'RF', hint: '低重力跳躍，穿過粉色花圈恢復生命並獲得短暫無敵', mobs: { cactus: 4, runner: 4, spitter: 2, chair: 2 }, late: { brute: 1, cabinet: 1 }, mini: 'cactus', boss: 'hydra', hp: 8, dmg: 1.65, rate: 1.38, miniHp: 4900, bossHp: 2.3, bossPhases: 3, bg: [0x426875, 0xc6f2fb] },
];
/** 某層樓第 t 秒的難度；ot＝加班難度、n＝多人合作人數 */
export function pace(floor, t, ot = 0, n = 1) {
  const f = FLOORS[floor], o = overtime(ot), c = coop(n);
  return {
    // 2026-12-12 使用者說第一關都過不了：時間成長放慢、第一層怪少又弱，後面樓層再逐層加難
    hpMul: f.hp * (1 + t / 160) * o.hp * c.hp,
    dmgMul: f.dmg * (1 + t / 420) * o.dmg,
    perSec: (.7 + t / 60) * f.rate * o.rate * c.rate,
    alive: Math.min(Math.round(MAX_ALIVE * c.alive), Math.round((11 + t / 10 + floor * 7) * c.alive)),
    eliteChance: t < (floor ? 50 : 90) ? 0 : Math.min(.06 + ot * .004, .005 + t / 8000 + floor * .012 + ot * .002),
    late: t > (floor ? 70 : 110),
  };
}

// ───────── 多人：扶起隊友、貢獻值 ─────────
/** 倒下的隊友：站到旁邊 secs 秒扶起來，回 hp 比例血；每人每層樓最多被扶 perFloor 次（用完要撐到下一層） */
export const REVIVE = { secs: 3, range: 2.4, hp: .4, perFloor: 2 };
/** 站在閣樓上（居高臨下）的傷害倍率 */
export const HIGH_GROUND = 1.25;
/** 貢獻值：傷害、擊倒、扶起、補血的權重（倒下另外列，不扣分）（結算表與 MVP 用） */
export function contribution(st) { return Math.max(0, Math.round(st.dmg / 40 + st.kills * 3 + st.rev * 40 + st.heal / 6)); }
/** 大廳顯示的戰力：職級、零件、熟練、收集與加班難度 */
export function powerOf(sv, rank) {
  const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  return Math.round(rank * 40 + sum(sv.up) * 9 + sum(sv.mast) * 6 + (sv.weapons?.length || 1) * 25 + (sv.chairs?.length || 1) * 25 + (sv.perks?.length || 0) * 15 + (sv.ot || 0) * 30);
}

// ───────── 金幣（局外貨幣）─────────
// 局內賺到的就是小遊戲共用的遊戲幣（和賽車一起算每日上限）
export const COIN = { kill: .25, elite: 4, mini: 25, boss: 60, floor: 40, quest: 20, win: 120 };
export function runCoins(r, greed = false, ot = 0) {
  const c = Math.floor(r.kills * COIN.kill) + r.elites * COIN.elite + r.minis * COIN.mini + r.bosses * COIN.boss + r.floors * COIN.floor + r.quests * COIN.quest + (r.win ? COIN.win : 0);
  return Math.round(c * (greed ? 1.25 : 1) * overtime(ot).coin);
}

// ───────── 支線任務 ─────────
export const QUESTS = {
  crates: { name: '打爛紙箱', d: n => `打爛 5 個紙箱（${n}/5）`, goal: 5, time: 60, reward: '免費升一級' },
  litter: { name: '撿垃圾', d: n => `撿起地上的紙團（${n}/8）`, goal: 8, time: 80, reward: '回一半血' },
};

/** 抽三個升級選項：純函式（rand 可注入，測試用） */
export function rollUpgrades(st, rand = Math.random, count = 3) {
  const pool = [];
  for (const [id, u] of Object.entries(UPGRADES)) { const l = st.lv[id] || 0; if (l < u.max) pool.push({ id, kind: u.kind, w: u.kind === 'weapon' ? 1.3 : 1 }); }
  const sides = Object.keys(st.sides || {});
  for (const w of WEAPON_IDS) {
    if (w === st.weapon) continue;
    const l = st.sides?.[w] || 0;
    if (l ? l < 5 : sides.length < SIDE_MAX) pool.push({ id: 'side:' + w, kind: 'side', w: l ? 1 : .7 });
  }
  const out = [];
  while (out.length < count && pool.length) {
    let total = pool.reduce((a, p) => a + p.w, 0), x = rand() * total, i = 0;
    while (i < pool.length - 1 && (x -= pool[i].w) > 0) i++;
    out.push(pool.splice(i, 1)[0].id);
  }
  if (!out.length) out.push('heal');
  return out;
}
/** 主武器傷害與射速都升滿就進化 */
export const canEvolve = st => !st.evolved && (st.lv.dmg || 0) >= UPGRADES.dmg.max && (st.lv.rate || 0) >= UPGRADES.rate.max;
