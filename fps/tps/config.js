// 椅戰到底（辦公室槍戰 3D 版）的所有數值。調平衡只改這個檔案；瀏覽器與 node 測試共用（不可 import three）。

export const ARENA = 22;          // 場地半寬（公尺）
export const FLOOR_TIME = 210;    // 每層樓撐幾秒魔王才出現
export const MINIBOSS_AT = 105;   // 第幾秒出小魔王
export const MAX_ALIVE = 45;

// ───────── 角色：6 位同事（模型在 pixel-plaza 的 3D 人物）─────────
// pivot 和 pixel-plaza/index.html 的 MODEL3D 一致；傅思凱沒有寫，用 PIVOT3D。
export const PIVOT3D = { hips: [0, 1.5, .18], legL: [.52, 1.52, .18], legR: [-.52, 1.52, .18], armL: [.62, 2.78, .13], armR: [-.62, 2.78, .13], head: [0, 3.1, .2] };
export const CHARS = {
  Noise: { url: '../pixel-plaza/assets/people3d/noise.glb?v=5', color: 0xff8a3d, pivot: { hips: [0, 1.208, -0.235], legL: [0.466, 1.148, -0.235], legR: [-0.466, 1.148, -0.235], armL: [0.679, 2.506, -0.217], armR: [-0.679, 2.506, -0.195], head: [0, 2.793, -0.235] },
    passive: '射速 +12%', ult: { n: '截稿狂暴', d: '8 秒內射速 ×1.6、傷害 ×1.4' } },
  Machi: { url: '../pixel-plaza/assets/machi3d/machi.glb?v=3', color: 0x3fa7ff, pivot: { hips: [0, 1.329, -0.06], legL: [0.453, 1.208, -0.06], legR: [-0.453, 1.208, -0.06], armL: [0.709, 2.37, 0.273], armR: [-0.709, 2.37, 0.273], head: [0, 3.2, -0.06] },
    passive: '最大血量 +25%', ult: { n: '震地', d: '周圍 8 公尺重創並暈眩 2 秒' } },
  Anna: { url: '../pixel-plaza/assets/people3d/anna.glb?v=6', color: 0xff6fa8, pivot: { hips: [0, 1.269, 0.301], legL: [0.606, 1.209, 0.301], legR: [-0.606, 1.209, 0.301], armL: [0.664, 2.536, 0.166], armR: [-0.664, 2.536, 0.166], head: [0, 2.959, 0.301] },
    passive: '暴擊率 +10%', ult: { n: '鎖頭', d: '7 秒內自動鎖定、傷害 ×1.8' } },
  Amber: { url: '../pixel-plaza/assets/people3d/amber.glb?v=5', color: 0x5fe08a, pivot: { hips: [0, 1.57, 0.124], legL: [0.28, 1.51, 0.124], legR: [-0.28, 1.51, 0.124], armL: [0.634, 2.656, 0.11], armR: [-0.634, 2.656, 0.11], head: [0, 3.26, 0.124] },
    passive: '每秒回血 +2', ult: { n: '茶歇回復', d: '回滿血，再加一層大護盾' } },
  Leona: { url: '../pixel-plaza/assets/people3d/leona.glb?v=7', color: 0xc78bff, pivot: { hips: [0, 1.481, 0.444], legL: [0.632, 1.421, 0.444], legR: [-0.632, 1.421, 0.444], armL: [0.558, 2.99, 0.619], armR: [-0.664, 2.99, 0.619], head: [0, 3.171, 0.444] },
    passive: '拾取範圍 +40%', ult: { n: '全頻道廣播', d: '全場怪物暈眩 2.5 秒，自己得到護盾' } },
  傅思凱: { url: '../pixel-plaza/assets/people3d/eric.glb?v=1', color: 0xffd166, pivot: null,
    passive: '砲台傷害 +30%', ult: { n: '工程支援', d: '身邊放下 2 座投影砲台，持續 12 秒' } },
};
export const CHAR_IDS = Object.keys(CHARS);

// ───────── 武器：我們原本的 6 把（造型在 fps/guns.js）─────────
// dmg 每發傷害、rate 每秒發數、speed 子彈速度、range 射程
export const WEAPONS = {
  stapler: { name: '訂書機機槍', kind: 'bullet', dmg: 11, rate: 8, speed: 60, range: 34, spread: .025, color: 0xffd24a, price: 0, desc: '起始機槍，穩定連射' },
  shotgun: { name: '鍵盤霰彈槍', kind: 'shotgun', dmg: 9, rate: 1.7, speed: 48, range: 15, pellets: 7, cone: .3, knock: 5, color: 0xffffff, price: 180, desc: '近距離扇形轟一片，還會震退' },
  ruler: { name: '直尺穿透槍', kind: 'pierce', dmg: 46, rate: 1.4, speed: 95, range: 42, pierce: 5, color: 0xffb000, price: 220, desc: '一發貫穿一整排' },
  phone: { name: '電話榴彈砲', kind: 'rocket', dmg: 38, rate: 1.1, speed: 28, range: 30, splash: 3.2, color: 0x6ff0c0, price: 260, desc: '像煙火一樣炸開一大片' },
  laser: { name: '簡報雷射筆', kind: 'beam', dmg: 5.5, rate: 14, range: 19, color: 0xff4fd8, price: 300, desc: '持續光束，貫穿路上所有怪' },
  mouse: { name: '滑鼠雙槍', kind: 'bullet', dmg: 7, rate: 13, speed: 55, range: 28, spread: .05, homing: 5, color: 0x7fe3ff, price: 240, desc: '射速超快，子彈會追附近的怪' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);
/** 副武器的火力（主武器的幾成）；每升一級 +25% */
export const SIDE_MUL = .55, SIDE_LV = .25;

// ───────── 椅子技能（E）─────────
export const CHAIR_SKILLS = {
  spin: { name: '旋轉攻擊', cd: 8, price: 0, desc: '原地狂轉 2 秒，周圍持續傷害並擊退' },
  rocket: { name: '火箭椅', cd: 9, price: 300, desc: '向前噴射衝撞，撞到怪或停下時爆炸' },
  slam: { name: '砸地衝擊波', cd: 8, price: 300, desc: '跳到半空砸下，衝擊波暈眩一圈怪' },
};

// ───────── 玩家基本值 ─────────
export const PLAYER = { hp: 120, speed: 7.2, accel: 34, drag: 4.2, radius: .55, regen: .6, jump: 7.6, gravity: 22, dash: 19, dashTime: .26, dashCd: 1.8, iframe: .4, magnet: 3.4, ultMax: 100, ultPerKill: 1.1 };

// ───────── 跨局永久升級：椅子零件 ─────────
export const CHAIR_UP = {
  seat: { name: '加厚坐墊', max: 10, per: .08, label: '最大血量' },
  wheel: { name: '靜音滾輪', max: 10, per: .03, label: '移動速度' },
  lift: { name: '氣壓桿', max: 10, per: .05, label: '衝刺與椅子技能冷卻縮短' },
  back: { name: '人體工學椅背', max: 10, per: .08, label: '椅子技能傷害' },
};
export const upCost = lv => Math.round(40 * 1.38 ** lv / 5) * 5;
export const PERKS = {
  reroll: { name: '多一次重抽', price: 200, desc: '升級選項每局可多重抽 2 次' },
  study: { name: '在職進修', price: 250, desc: '經驗值 +15%' },
  headstart: { name: '提早上工', price: 250, desc: '開局直接升 2 級' },
  revive: { name: '代理人', price: 400, desc: '倒下時復活一次（回一半血）' },
  greed: { name: '年終獎金', price: 300, desc: '這局拿到的金幣 +25%' },
};
export const SLOT_PRICE = 500;   // 第二格 Perk 欄位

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
export const xpNeed = lv => Math.round(3 + 2.2 * lv + .08 * lv * lv);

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
export const ELITE = { hp: 14, size: 1.55, dmg: 1.6, xp: 15 };
export const WINDUP = .5;   // 近戰出手前的蓄力秒數（腳下紅圈）

// ───────── 樓層 ─────────
export const FLOORS = [
  { id: 'cubicle', name: '3F 開放式隔間', short: '3F', mobs: { grunt: 6, runner: 3, chair: 3, trash: 1.5, spitter: 1 }, late: { brute: 1, cabinet: .6 }, mini: 'brute', boss: 'copier', hp: 1, bg: [0x1f4a35, 0xcfeadb] },
  { id: 'canteen', name: '2F 員工餐廳', short: '2F', mobs: { grunt: 4, runner: 5, chair: 4, trash: 2, cactus: 1.5, spitter: 1 }, late: { brute: 1.2, cabinet: 1 }, mini: 'spitter', boss: 'hydra', hp: 2.6, bg: [0x4a3320, 0xf3e3cf] },
  { id: 'lobby', name: '1F 接待大廳', short: '1F', mobs: { grunt: 3, runner: 4, chair: 3, trash: 2, cactus: 2.5, spitter: 2 }, late: { brute: 1.5, cabinet: 1.4 }, mini: 'cabinet', boss: 'hydra', hp: 6, bg: [0x23324a, 0xdde6f2], bossPhases: 3 },
];
/** 某層樓第 t 秒的難度 */
export function pace(floor, t) {
  const f = FLOORS[floor];
  return {
    hpMul: f.hp * (1 + t / 80),
    dmgMul: (1 + floor * .35) * (1 + t / 260),
    perSec: (.9 + t / 38) * (1 + floor * .2),
    alive: Math.min(MAX_ALIVE, Math.round(16 + t / 7 + floor * 6)),
    eliteChance: t < 40 ? 0 : Math.min(.06, .01 + t / 6000 + floor * .01),
    late: t > 70,
  };
}

// ───────── 金幣（局外貨幣）─────────
export const COIN = { kill: .25, elite: 4, mini: 25, boss: 60, floor: 40, quest: 20, win: 120 };
export function runCoins(r, greed = false) {
  const c = Math.floor(r.kills * COIN.kill) + r.elites * COIN.elite + r.minis * COIN.mini + r.bosses * COIN.boss + r.floors * COIN.floor + r.quests * COIN.quest + (r.win ? COIN.win : 0);
  return Math.round(c * (greed ? 1.25 : 1));
}

// ───────── 支線任務 ─────────
export const QUESTS = {
  crates: { name: '打爛紙箱', d: n => `打爛 5 個紙箱（${n}/5）`, goal: 5, time: 60, reward: '免費升一級' },
  litter: { name: '撿垃圾', d: n => `撿起地上的紙團（${n}/8）`, goal: 8, time: 80, reward: '回一半血' },
  zone: { name: '死亡圈逼近', d: n => `待在安全圈裡（剩 ${n} 秒）`, goal: 22, time: 34, reward: '大量經驗' },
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
