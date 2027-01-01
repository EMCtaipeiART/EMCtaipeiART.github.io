// 辦公室翻身記｜遊戲規則（不碰畫面，方便測試）。數值要調整都在這個檔案最上面。
import { CHAPTERS } from './story.js';
export { CHAPTERS };
export const COLS = 7, ROWS = 9, SIZE = COLS * ROWS, SLOTS = 2, MAX_LV = 9, GEN_MAX = 3;
export const ENERGY_MAX = 100, ENERGY_MS = 60000;   // 能量上限；每幾毫秒回 1 點
export const COIN_PRICE = 1000, COIN_ENERGY = 100;   // 金幣換能量
export const COIN_DAILY = 3;                          // 金幣每天（台北時間）最多換幾次
export const COOL_PRICE = 500;                        // 遊戲幣解除一台產生器的冷卻（平台幣價格在後端）
export const COOL_DAILY = 10;                         // 遊戲幣每天（台北時間）最多解除幾次
export const SAVE_VERSION = 11;                      // 存檔格式版本；舊版遊戲讀不懂新版，雲端會擋住它覆蓋
export const RANK_MAX = 5;                          // 每條物品線的圖鑑等級上限（靠劇情提升）
export const RANK_BONUS = { reward: .15, lucky: .07 };   // 每升一級：該線訂單金幣 +20%、產生器多掉一階的機率 +10%
// 圖鑑升級：集碎片自己升。從 Lv.r 升到 r+1 要幾片
export const SHARD_COST = [20, 30, 40, 50];
export const SHARDS_PER_NEED = 3, SHARDS_BONUS = 6;   // 過關：任務用到的每條線給幾片；加碼關再多幾片
export const START_LINES = ['s', 't'];
export const chapterReward = n => ({ coins: 200 + n * 60, energy: 20, xp: 30 + n * 5 });   // 過第 n+1 關（n 從 0 起算）
// 獎勵、撿道具、兌換來的能量可以超過上限、沒有天花板（超過時不會自然回復，用掉才會繼續回）
export const LEVEL_REWARD = { energy: 30, xp: 10 };                        // 每升一級
export const orderXp = need => need.reduce((s, r) => s + r.lv * 5, 0);     // 交付訂單的經驗值
const levelCost = level => 40 + (level - 1) * 20;                          // 從 level 升下一級要多少經驗

/* ---------- 關卡＝劇情章節（story.js）。每關先做幾張一般訂單，再交劇情任務過關 ---------- */
// 一般訂單張數：前面 8 張，第 51 關起 9 張，第 101 關起 10 張
export const levelGoal = n => Math.min(10, 8 + Math.floor(n / 50));
// 一般訂單要求的物品等級：[從第幾關起（0 起算）, 最低, 最高]
const RANGES = [[100, 6, 8], [70, 5, 7], [40, 4, 6], [5, 4, 5], [0, 3, 5]];
// 全部過完後的「加班挑戰」：每幾張訂單算一輪、每輪獎勵
export const EXTRA_GOAL = 10;
export const extraReward = round => ({ coins: 500 + round * 50, energy: 50, xp: 80 });

export const LINES = {
  s: { gen: '文具櫃', items: ['迴紋針盒', '原子筆', '便利貼', '筆記本', '訂書機', '計算機', '豪華辦公禮盒', '速寫本', '鋼筆禮組'] },
  t: { gen: '茶水間', items: ['零食糖', '茶包', '熱咖啡', '珍珠奶茶', '甜甜圈', '草莓蛋糕', '豪華便當', '隨行杯', '尊榮保溫瓶'] },
  i: { gen: 'IT 倉庫', items: ['充電線', '隨身碟', '滑鼠', '鍵盤', '耳機', '平板', '空拍機', '無線耳機', '旗艦行動電源'] },
  m: { gen: '會議室', items: ['白板筆', '板擦', '簡報翻頁筆', '遙控器', '無線麥克風', '投影布捲', '手持相機', '雷射筆', '光纖影音線'] },
  d: { gen: '設計桌', items: ['橡皮擦', '螢光筆', '手寫筆', '麥克筆組', '色票', '色票本', '地板樣品', '設計師眼鏡', '聯名球鞋'] },
  w: { gen: '福利櫃', items: ['發票', '悠遊卡', '加班餐券', '優良員工貼紙', '置物櫃鑰匙', '員工證', '尾牙抽獎券', '堅果禮盒', '旗艦洗地機'] },
};
// 產生器各等級掉出 1、2、3 級物品的機率
const DROPS = [[1], [.75, .25], [.55, .35, .1]];
// 產生器各等級連續可點幾次，點完要冷卻多久（毫秒）
export const GEN_CAP = [40, 100, 200];   // 合成要划算：一台的上限比兩台低一級的加起來多
// 過關加送的產生器：[第幾關（1 起算）, 物品線]。加上開局／解鎖的，每條線剛好湊滿 4 台（可合到機台 3 級）。只能接在後面、不要調順序
export const BONUS_GENS = [[8, 'i'], [12, 'm'], [16, 'd'], [20, 'w'], [30, 's'], [35, 't'], [45, 'i'], [50, 'm'], [55, 'd'], [60, 'w'], [70, 's'], [75, 't'], [85, 'i'], [90, 'm'], [95, 'd'], [100, 'w']];
export const GEN_COOL_MS = [30, 30, 30].map(min => min * 60000);

/* ---------- 合成機：每條圖鑑（物品線）各一台，只吃自己那條線的物品，做出該線專屬的「合成道具」；過關任務會要它 ---------- */
// [物品線, 過第幾關（1 起算）送這台]。舊存檔過了該關會補發，state.mach＝已經發了幾台。只能接在後面、不要調順序
export const MACHINES = [['t', 5], ['s', 10], ['i', 15], ['m', 20], ['d', 25], ['w', 30]];
export const MACHINE_AT = MACHINES[0][1];
const MACHINE_NAMES = { s: '文具合成機', t: '茶水合成機', i: 'IT 合成機', m: '會議合成機', d: '設計合成機', w: '福利合成機' };
export const machineName = line => MACHINE_NAMES[line];
// 合成道具（物品線 x，圖 items/x1～x24.png）。編號是圖檔與存檔用的，不代表順序；順序看 TIERS
export const CRAFT = { gen: '合成道具', items: ['提神能量飲', '冷卻沙漏', '金幣存錢筒', '萬用升級星', '企劃提案書', '智慧咖啡機', '簡報直播組', '設計金獎盃', '翻身大獎座',
  '下午茶點心塔', '行動咖啡車', '復古打字機', '文具百寶箱', '智慧手錶', '遊戲主機', '機器人助理', '伺服器機櫃', '視訊會議螢幕', '全息投影機', '3D 印表機', '繪圖數位板', '設計師工作燈', '員工旅遊機票', '年終紅包'] };
// 每台機器的 4 種道具（由低到高）
const TIERS = { t: [1, 10, 6, 11], s: [5, 12, 4, 13], i: [14, 15, 16, 17], m: [2, 18, 7, 19], d: [22, 21, 20, 8], w: [3, 23, 24, 9] };
// 第 n 階配方：同一條線的兩樣物品＋製作時間（分鐘）
const TIER_RECIPE = [[3, 4, 15], [4, 5, 30], [5, 6, 60], [6, 7, 120]];
export const RECIPES = [];   // RECIPES[道具編號 - 1]
for (const [line, list] of Object.entries(TIERS)) list.forEach((lv, t) => {
  const [a, b, min] = TIER_RECIPE[t];
  RECIPES[lv - 1] = { lv, line, tier: t + 1, min, need: [{ line, lv: a }, { line, lv: b }] };
});
export const recipesOf = line => TIERS[line].map(lv => RECIPES[lv - 1]);
// 過關任務要幾個合成道具（2026-12-06 使用者要多一點、不同合成機的可以一起要）：
// 第 7～29 關隔一關要 1 個；第 30～59 關每關 1 個、每 3 關要 2 個；第 60 關起每關 2 個（不同合成機）。
// 階數：第 40 關前第 1 階、75 關前第 2 階、110 關前第 3 階，之後第 4 階。輪流挑已經拿到合成機的線（用得最少的優先），所以每台、每階都會輪到
export const CRAFT_FROM = 7;
export function craftCount(no) {   // no＝第幾關（1 起算）
  if (no < CRAFT_FROM) return 0;
  if (no < 30) return (no - CRAFT_FROM) % 2 ? 0 : 1;
  if (no < 60) return no % 3 ? 1 : 2;
  return 2;
}
const craftTier = no => no < 40 ? 1 : no < 75 ? 2 : no < 110 ? 3 : 4;
const PLAN = (() => {
  const plan = {}, used = {};
  for (let no = CRAFT_FROM; no <= 400; no++) {
    const tier = craftTier(no), open = MACHINES.filter(([, at]) => at < no).map(([line]) => line), picked = [];
    for (let k = 0; k < Math.min(craftCount(no), open.length); k++) {
      const line = open.filter(l => !picked.includes(l)).reduce((best, l) => ((used[l + tier] || 0) < (used[best + tier] || 0) ? l : best));
      used[line + tier] = (used[line + tier] || 0) + 1;
      picked.push(line);
    }
    plan[no] = picked.map(line => TIERS[line][tier - 1]);
  }
  return plan;
})();
export const craftNeed = n => PLAN[n + 1] || [];   // n＝章節（0 起算）；回傳要哪些合成道具（各來自不同合成機）
// 合成機狀態：idle（空著）／busy（製作中，wait 毫秒）／done（做好了等你拿）
export function machineStatus(m, now = Date.now()) {
  if (!m?.job) return { state: 'idle' };
  const full = RECIPES[m.job.lv - 1].min * 60000;
  const wait = Math.max(0, Math.min(full, m.job.readyAt - now));   // 時鐘被往回調也最多等一輪
  return { state: wait ? 'busy' : 'done', wait, full, lv: m.job.lv };
}
// 機內補料：只向下拆需求，不拆高階成品。先用棋盤，再用暫存。
export function craftPlan(state, lv) {
  const r = RECIPES[lv - 1], used = [], merged = [];
  const pool = ['cell', 'slot'].flatMap(a => area(state, a).flatMap((o, i) =>
    plain(o) && o.line === r.line ? [{ a, i, lv: o.lv }] : []));
  function take(level) {
    const index = pool.findIndex(p => p.lv === level);
    if (index >= 0) { used.push(...pool.splice(index, 1)); return 0; }
    if (level === 1) return 1;
    const missing = take(level - 1) + take(level - 1);
    if (!missing) merged.push(level);
    return missing;
  }
  const gaps = r.need.map(n => take(n.lv));
  return { used, merged, gaps, missing: gaps[0] + gaps[1] };
}

export function assemble(state, i, lv, now = Date.now()) {
  const m = state.cells[i], r = RECIPES[lv - 1];
  if (!m?.machine || m.job || !r || m.line !== r.line) return null;
  const plan = craftPlan(state, lv);
  if (plan.missing) return null;
  for (const p of plan.used) area(state, p.a)[p.i] = null;
  for (const level of plan.merged) see(state, { line: r.line, lv: level });
  m.job = { lv, readyAt: now + r.min * 60000 };
  return { lv, used: plan.used };
}

// 開始製作：材料從棋盤或暫存格拿走；只能做這台機器那條線的道具
export function startCraft(state, i, lv, now = Date.now()) {
  const m = state.cells[i], r = RECIPES[lv - 1];
  if (!m?.machine || m.job || !r || r.line !== m.line) return null;
  const used = findNeed(state, r);
  if (!used) return { missing: true };
  for (const u of used) area(state, u.a)[u.i] = null;
  m.job = { lv, readyAt: now + r.min * 60000 };
  return { lv, used };
}
// 把物品拖進合成機：這台空著、物品是它某個配方的材料，另一樣材料也在棋盤或暫存格上，就一起放進去開始製作。
// prefer＝優先做的道具（任務要的）。回傳 { lv }（開始了）、{ missing: 還差的材料 }，不是這台的材料回傳 null
export const recipesWith = (m, o) => !!m?.machine && !!o && !o.box && !o.gen && !o.machine && o.line === m.line ? recipesOf(m.line).filter(r => r.need.some(n => n.lv === o.lv)) : [];
export const canLoad = (o, m) => recipesWith(m, o).length > 0 && !m.job;
export function loadCraft(state, from, i, prefer = [], now = Date.now()) {
  const m = state.cells[i], o = area(state, from.a)[from.i];
  const list = recipesWith(m, o);
  if (!list.length || m.job) return null;
  list.sort((p, q) => (prefer.includes(q.lv) ? 1 : 0) - (prefer.includes(p.lv) ? 1 : 0));
  let missing = null;
  for (const r of list) {
    const other = r.need.find(n => n.lv !== o.lv) || r.need[1];
    const at = ['cell', 'slot'].map(a => ({ a, i: area(state, a).findIndex((c, j) => plain(c) && c.line === other.line && c.lv === other.lv && !(a === from.a && j === from.i)) })).find(p => p.i >= 0);
    if (!at) { missing ||= { ...other, lv: other.lv, for: r.lv }; continue; }
    area(state, from.a)[from.i] = null; area(state, at.a)[at.i] = null;
    m.job = { lv: r.lv, readyAt: now + r.min * 60000 };
    return { lv: r.lv, used: [from, at] };
  }
  return { missing };
}
// 做好了：道具放到離機器最近的空格
export function collectCraft(state, i, now = Date.now()) {
  const m = state.cells[i];
  if (machineStatus(m, now).state !== 'done') return null;
  const at = nearestEmpty(state, i);
  if (at < 0) return { full: true };
  const item = { line: 'x', lv: m.job.lv };
  state.cells[at] = item; delete m.job; see(state, item);
  return { at, item };
}
export const lineName = k => k === 'x' ? CRAFT.gen : LINES[k].gen;
const lineOf = k => k === 'x' ? CRAFT : LINES[k];

// 這一級產生器的能力：冷卻前可點幾次、掉出第 2 階以上的機率（%）
export const genPerk = lv => ({ cap: GEN_CAP[lv - 1], high: Math.round((1 - DROPS[lv - 1][0]) * 100) });
// 倍數點擊：×2 花 2 點能量、算 2 次連點，直接出高一階的物品；×4 花 4 點、高兩階（等於幫你合好，數值平衡不變）
export const MULTS = [1, 2, 4];
export const MULT_UNLOCK = { 2: 25, 4: 50 };   // 第幾關解鎖
export const multsFor = stageNo => MULTS.filter(m => stageNo >= (MULT_UNLOCK[m] || 0));
// 這台產生器現在剩幾次、還要冷卻多久
export function genStatus(g, now = Date.now()) {
  const cap = GEN_CAP[g.lv - 1], full = GEN_COOL_MS[g.lv - 1];
  const wait = g.readyAt ? Math.max(0, Math.min(full, g.readyAt - now)) : 0;
  const used = g.readyAt && !wait ? 0 : Math.min(cap, g.used || 0);
  return { cap, left: cap - used, wait };
}
// 訂單角色＝多元宇宙辦公室的人物（圖在 chars.js 載入）
export const PEOPLE = ['Amber', 'Anna', 'Leona', 'Machi', 'Noise', '余采馨', '吳冠賢', '廖秦葦', '李明庭', '鄭筱舢', '黎子瑄', '王藍庭', '陳雅筠', '謝榕', '傅思凱', '古晟如', '周鈴真', '朱祖翎', '王穗紜', '邱品豪'];
// 離職同仁（元宇宙標的名單；cloud.js 每次讀榜時更新，和頭頭是道共用同一個 key）：不再當訂單客人。
// PEOPLE 保留全名單，舊存檔才驗得過。還沒連線過就用預設。
export function leftPeople() {
  try { const list = JSON.parse(localStorage.getItem('headsLeft') || 'null'); if (Array.isArray(list)) return list; } catch (e) {}
  return ['邱品豪'];
}
/** 做好人物的新同事（PEOPLE 以外）：人物清單存在這台裝置（元宇宙、遊戲入口視窗、chars.js 都會更新） */
export function newPeople() {
  try { return Object.keys(JSON.parse(localStorage.getItem('plazaCloudChars') || 'null')?.characters || {}).filter(n => n !== '設計測試組' && n !== '透明人' && n.length <= 12 && !PEOPLE.includes(n)); } catch (e) { return []; }
}
export const customers = () => { const left = leftPeople(); return [...PEOPLE, ...newPeople()].filter(name => !left.includes(name)); };

export const value = lv => 2 ** (lv - 1);
export const nameOf = o => o.machine ? machineName(o.line) : o.gen ? `${LINES[o.line].gen}（機台 ${o.lv} 級）` : lineOf(o.line).items[o.lv - 1];
export function levelInfo(xp) {
  let level = 1, have = xp;
  while (have >= levelCost(level)) { have -= levelCost(level); level++; }
  return { level, have, need: levelCost(level) };
}
// 舊存檔沒有經驗值：換算成原本顯示的等級
const xpForLevel = level => Array.from({ length: level - 1 }, (_, i) => levelCost(i + 1)).reduce((a, b) => a + b, 0);

// 目前第幾關、一般訂單做了幾張（存檔或排行紀錄都能算）
export function stageInfo(state) {
  const n = state.chapter || 0;
  if (n < CHAPTERS.length) {
    const goal = levelGoal(n), have = Math.min(goal, state.progress || 0);
    const [, lo, hi] = RANGES.find(r => n >= r[0]);
    return { no: n + 1, name: CHAPTERS[n].title, goal, have, ready: have >= goal, range: [lo, hi], extra: false };
  }
  const extra = state.overtime || 0;
  return { no: CHAPTERS.length + 1 + Math.floor(extra / EXTRA_GOAL), name: '加班挑戰', goal: EXTRA_GOAL, have: extra % EXTRA_GOAL, ready: false, range: [4, 6], extra: true };
}
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
export const neighbors = i => {
  const x = i % COLS, y = Math.floor(i / COLS), out = [];
  if (x > 0) out.push(i - 1);
  if (x < COLS - 1) out.push(i + 1);
  if (y > 0) out.push(i - COLS);
  if (y < ROWS - 1) out.push(i + COLS);
  return out;
};

export function newGame(rnd = Math.random, now = Date.now()) {
  const at = (x, y) => y * COLS + x;
  const cells = Array.from({ length: SIZE }, (_, i) => {
    const x = i % COLS, y = Math.floor(i / COLS);
    if (x >= 1 && x <= 5 && y >= 2 && y <= 5) return null;
    const line = pick(START_LINES, rnd);
    return { box: true, hold: rnd() < .45 ? { line, lv: rnd() < .75 ? 1 : 2 } : null };
  });
  cells[at(1, 2)] = { gen: true, line: 's', lv: 1 };
  cells[at(5, 2)] = { gen: true, line: 't', lv: 1 };
  // 藏在紙箱裡的第二台產生器，打開後可合成升級
  cells[at(1, 6)] = { box: true, hold: { gen: true, line: 's', lv: 1 } };
  cells[at(5, 6)] = { box: true, hold: { gen: true, line: 't', lv: 1 } };
  for (const [x, y, line] of [[2, 4, 's'], [3, 4, 's'], [3, 3, 't'], [4, 4, 't']]) cells[at(x, y)] = { line, lv: 1 };
  const state = { v: 1, ver: SAVE_VERSION, desk: {startWeek: Math.floor((now+28800000-345600000)/604800000)}, lines: [...START_LINES], rank: {}, shards: {}, gifts: [], chapter: 0, progress: 0, overtime: 0, tut: false, heard: -1, spare: 0, mach: 0, cells, slots: Array(SLOTS).fill(null), coins: 0, done: 0, xp: 0, made: 0, seen: {}, orders: [], energy: ENERGY_MAX, energyAt: now };
  for (const c of cells) if (c && !c.box) see(state, c);
  fillOrders(state, rnd);
  return state;
}

function see(state, o) { if (o.line && !o.gen) state.seen[o.line + o.lv] = true; }

// 依經過的時間回能量。energyAt＝上次結算到的時間點
export function refill(state, now = Date.now()) {
  if (state.energy >= ENERGY_MAX || now < state.energyAt) { state.energyAt = now; return; }
  const got = Math.floor((now - state.energyAt) / ENERGY_MS);
  if (got <= 0) return;
  state.energy = Math.min(ENERGY_MAX, state.energy + got);
  state.energyAt = state.energy >= ENERGY_MAX ? now : state.energyAt + got * ENERGY_MS;
}
// 距離下一點還有幾毫秒（滿了回 0）
export const nextEnergyIn = (state, now = Date.now()) => state.energy >= ENERGY_MAX ? 0 : Math.max(0, state.energyAt + ENERGY_MS - now);

export const rankOf = (state, line) => state.rank?.[line] || 1;
export const shardCost = (state, line) => rankOf(state, line) < RANK_MAX ? SHARD_COST[rankOf(state, line) - 1] : 0;
export function upgradeRank(state, line) {
  const cost = shardCost(state, line);
  if (!cost || !state.lines.includes(line) || (state.shards[line] || 0) < cost) return false;
  state.shards = { ...state.shards, [line]: state.shards[line] - cost };
  state.rank = { ...state.rank, [line]: rankOf(state, line) + 1 };
  return true;
}
// 第 n 關（0 起算）的過關禮：圖鑑碎片和材料（比任務要的低兩階）
export function chapterLoot(n) {
  const c = CHAPTERS[n], shards = {};
  const materials = c.need.map(code => ({ line: code[0], lv: Math.max(1, Number(code.slice(1)) - 2) }));
  for (const m of materials) shards[m.line] = (shards[m.line] || 0) + SHARDS_PER_NEED;
  if (c.rank) shards[c.rank] = (shards[c.rank] || 0) + SHARDS_BONUS;
  return { shards, materials, gen: BONUS_GENS.find(g => g[0] === n + 1)?.[1] || '' };
}
// 過關數到了就把加送的產生器放進寄放區；spare 記已經發到第幾台（舊存檔第一次讀進來會一次補齊）
function grantGens(state) {
  while (state.spare < BONUS_GENS.length && BONUS_GENS[state.spare][0] <= state.chapter) {
    state.gifts = [...state.gifts, { gen: true, line: BONUS_GENS[state.spare][1], lv: 1 }];
    state.spare++;
  }
  const got = [];
  while (state.mach < MACHINES.length && MACHINES[state.mach][1] <= state.chapter) {
    got.push(MACHINES[state.mach][0]);
    state.gifts = [...state.gifts, { machine: true, line: MACHINES[state.mach][0] }];
    state.mach++;
  }
  return got;
}
function addShards(state, shards) {
  state.shards = { ...state.shards };
  for (const [line, n] of Object.entries(shards)) state.shards[line] = (state.shards[line] || 0) + n;
}
// 棋盤放不下的材料先寄放，有空格再一個個領
export function claimGift(state) {
  const at = state.cells.findIndex(c => !c);
  if (at < 0 || !state.gifts.length) return null;
  const item = state.gifts[0];
  state.gifts = state.gifts.slice(1);
  state.cells[at] = { ...item }; see(state, item);
  return { at, item };
}

// 目前關卡決定難度；每第 5 張是急件大單
export function makeOrder(state, rnd = Math.random) {
  state.made++;
  const n = state.done, rush = state.made % 5 === 0;
  const [lo, hi] = stageInfo(state).range;
  const taken = state.orders.map(o => o.who);
  const who = pick(customers().filter(name => !taken.includes(name)), rnd);
  const count = rush || n < 2 ? 1 : rnd() < .5 ? 2 : 1;
  const need = Array.from({ length: count }, () => ({
    line: pick(state.lines, rnd),
    lv: rush ? Math.min(MAX_LV, hi + 1) : lo + Math.floor(rnd() * (hi - lo + 1)),
  }));
  const reward = Math.round(need.reduce((s, r) => s + value(r.lv) * 5 * (1 + RANK_BONUS.reward * (rankOf(state, r.line) - 1)), 0)) * (rush ? 2 : 1);
  return { id: state.made, who, need, reward, rush };
}

// 劇情還沒走完時，第一張訂單固定是目前章節的任務
function storyOrder(state) {
  const c = chapter(state);
  state.made++;
  return { id: state.made, who: c.say[0][0], need: c.need, reward: chapterReward(state.chapter).coins, rush: false, story: state.chapter };
}
// 補滿三張訂單，並讓第一張和目前章節一致
function fillOrders(state, rnd) {
  const first = state.orders[0];
  if (chapter(state)) {
    if (first?.story !== state.chapter) state.orders.splice(0, first ? 1 : 0, storyOrder(state));
  } else if (first && first.story !== undefined) state.orders.splice(0, 1, makeOrder(state, rnd));
  while (state.orders.length < 3) state.orders.push(makeOrder(state, rnd));
}

const okName = n => typeof n === 'string' && n.length > 0 && n.length <= 12;
// 舊存檔補上新欄位；訂單角色（會計、老闆…）換成現在的人物，棋盤進度保留
export function upgradeSave(s, rnd = Math.random, now = Date.now()) {
  if (!s) return s;
  if (!Number.isFinite(s.energy) || !Number.isFinite(s.energyAt)) { s.energy = ENERGY_MAX; s.energyAt = now; }
  s.ver = SAVE_VERSION;
  s.desk ||= {};
  s.desk.startWeek ??= Math.floor((now+28800000-345600000)/604800000);
  if (!Array.isArray(s.lines)) s.lines = [...START_LINES];
  s.rank ||= {};
  s.shards ||= {};
  if (!Array.isArray(s.gifts)) s.gifts = [];
  if (!Number.isInteger(s.chapter)) s.chapter = 0;
  if (!Number.isInteger(s.progress)) s.progress = 0;
  if (!Number.isInteger(s.overtime)) s.overtime = 0;
  if (!Number.isInteger(s.spare)) s.spare = 0;
  if (!Number.isInteger(s.mach)) s.mach = 0;
  // 第一版的合成機沒有分線：改成第一台（茶水）
  for (const o of [...(s.cells || []), ...s.gifts]) if (o?.machine && !o.line) o.line = MACHINES[0][0];
  grantGens(s);
  if (!Number.isFinite(s.xp)) s.xp = xpForLevel(1 + Math.floor((s.done || 0) / 3));
  // tut：看過新手教學；heard：看過開場對話的章節。玩過的舊存檔不用重看
  if (typeof s.tut !== 'boolean') s.tut = s.done > 0 || s.chapter > 0;
  if (!Number.isInteger(s.heard)) s.heard = s.tut ? s.chapter : -1;
  if (Array.isArray(s.orders)) {
    if (s.orders.some(o => !okName(o?.who) || !Array.isArray(o.need))) s.orders = [];
    // 客人不在名單上（離職、舊版角色、這台還不認得的新同事）：換一位同事接手，需求和獎勵不變（劇情訂單不動）
    const live = customers();
    for (const o of s.orders) if (o.story === undefined && !live.includes(o.who)) o.who = pick(live.filter(n => !s.orders.some(x => x.who === n)), rnd);
    fillOrders(s, rnd);
  }
  return s;
}

const area = (state, a) => a === 'slot' ? state.slots : state.cells;
const plain = o => !!o && !o.box && !o.gen && !o.machine;
// 合成機和合成元件不能合成（元件每一種都不同，不是一條升級路線）
export const canMerge = (a, b) => !!a && !!b && !a.box && !b.box && !a.machine && !b.machine && a.line !== 'x' && !!a.gen === !!b.gen &&
  a.line === b.line && a.lv === b.lv && a.lv < (a.gen ? GEN_MAX : MAX_LV);

// from / to：{ a: 'cell' | 'slot', i }
export function move(state, from, to) {
  if (from.a === to.a && from.i === to.i) return null;
  const src = area(state, from.a), dst = area(state, to.a);
  const a = src[from.i], b = dst[to.i];
  if (!a || a.box || (b && b.box)) return null;
  if (a.machine && to.a === 'slot') return null;   // 合成機只能放在棋盤上
  if (b?.machine && from.a === 'slot') return null;
  if (to.a === 'cell' && canMerge(a, b)) {
    // 合出來的產生器是全新的：次數和冷卻重算
    const next = b.gen ? { gen: true, line: b.line, lv: b.lv + 1 } : { ...b, lv: b.lv + 1 };
    dst[to.i] = next; src[from.i] = null; see(state, next);
    const opened = [];
    for (const j of neighbors(to.i)) {
      const c = state.cells[j];
      if (c && c.box) { state.cells[j] = c.hold; if (c.hold) see(state, c.hold); opened.push(j); }
    }
    return { type: 'merge', item: next, opened };
  }
  src[from.i] = b; dst[to.i] = a;
  return { type: 'move' };
}

// 離第 i 格最近的空格（沒有回 -1）
function nearestEmpty(state, i) {
  const x = i % COLS, y = Math.floor(i / COLS);
  const dist = j => Math.abs(j % COLS - x) + Math.abs(Math.floor(j / COLS) - y);
  const empty = state.cells.map((c, j) => c ? -1 : j).filter(j => j >= 0).sort((p, q) => dist(p) - dist(q));
  return empty.length ? empty[0] : -1;
}
// 點產生器：花 1 點能量，把物品放到最近的空格。點滿上限的產生器要冷卻
export function spawn(state, i, rnd = Math.random, now = Date.now(), mult = 1) {
  const g = state.cells[i];
  if (!g || !g.gen) return null;
  refill(state, now);
  if (g.readyAt) {
    const { wait } = genStatus(g, now);
    if (wait) { g.readyAt = now + wait; return { cooling: wait }; }   // 時鐘被往回調也最多等一輪
    delete g.readyAt; delete g.used;
  }
  // 剩餘次數不夠 ×N：自動降到剩餘次數內最大的倍數（剩 1 次就出 ×1）
  const left = GEN_CAP[g.lv - 1] - (g.used || 0);
  while (mult > 1 && mult > left) mult /= 2;
  if (state.energy < mult) return { tired: true };
  const spot = nearestEmpty(state, i);
  if (spot < 0) return { full: true };
  const odds = DROPS[g.lv - 1];
  let r = rnd(), lv = 1;
  for (let k = 0; k < odds.length; k++) { if (r < odds[k]) { lv = k + 1; break; } r -= odds[k]; }
  const rank = rankOf(state, g.line);
  if (rank > 1 && rnd() < RANK_BONUS.lucky * (rank - 1)) lv = Math.min(MAX_LV, lv + 1);
  lv = Math.min(MAX_LV, lv + Math.log2(mult));
  const item = { line: g.line, lv };
  state.cells[spot] = item; see(state, item);
  state.energy -= mult;
  g.used = (g.used || 0) + mult;
  if (g.used >= GEN_CAP[g.lv - 1]) g.readyAt = now + GEN_COOL_MS[g.lv - 1];
  return { at: spot, item, mult };
}

// 領到雲端發的能量（撿道具、平台幣兌換）。同一個領取編號只加一次
export function addBonus(state, id, amount, now = Date.now()) {
  state.claims ||= [];
  if (!Number.isInteger(amount) || amount <= 0 || state.claims.includes(id)) return 0;
  refill(state, now);
  state.energy += amount;
  state.claims = [...state.claims, id].slice(-20);
  return amount;
}

// 金幣換能量
const taipeiDay = now => new Date(now + 8 * 3600000).toISOString().slice(0, 10);
export const shopLeft = (state, now = Date.now()) => COIN_DAILY - (state.shop?.day === taipeiDay(now) ? state.shop.n : 0);
export function buyEnergy(state, now = Date.now()) {
  if (state.coins < COIN_PRICE || shopLeft(state, now) <= 0) return false;
  const day = taipeiDay(now);
  state.shop = { day, n: (state.shop?.day === day ? state.shop.n : 0) + 1 };
  refill(state, now);
  state.coins -= COIN_PRICE; state.energy += COIN_ENERGY;
  return true;
}

// 解除冷卻：這格要是正在冷卻的產生器才有作用，解除後次數回滿
export function skipCooldown(state, from, now = Date.now()) {
  const g = area(state, from.a)[from.i];
  if (!g?.gen || !genStatus(g, now).wait) return false;
  delete g.readyAt; delete g.used;
  return true;
}
// 冷卻券（同事送的，後端管每日 1 張與 7 天效期）：縮短 30 分鐘的冷卻，剩不到就直接解除。回傳 'cleared'／'reduced'／false
export const TICKET_MS = 30 * 60000;
export function useTicket(state, from, now = Date.now()) {
  const g = area(state, from.a)[from.i];
  const wait = g?.gen ? genStatus(g, now).wait : 0;
  if (!wait) return false;
  if (wait <= TICKET_MS) { delete g.readyAt; delete g.used; return 'cleared'; }
  g.readyAt = now + wait - TICKET_MS;
  return 'reduced';
}
export const coolLeft = (state, now = Date.now()) => COOL_DAILY - (state.cool?.day === taipeiDay(now) ? state.cool.n : 0);
export function buyCooldown(state, from, now = Date.now()) {
  if (state.coins < COOL_PRICE || coolLeft(state, now) <= 0 || !skipCooldown(state, from, now)) return false;
  const day = taipeiDay(now);
  state.cool = { day, n: (state.cool?.day === day ? state.cool.n : 0) + 1 };
  state.coins -= COOL_PRICE;
  return true;
}

export function sell(state, from) {
  const src = area(state, from.a), o = src[from.i];
  if (!o || o.box || o.gen || o.machine || o.line === 'x') return 0;   // 合成元件不能賣（過關要用）
  src[from.i] = null;
  state.coins += value(o.lv);
  return value(o.lv);
}

/* ---------- 劇情 ---------- */
// 目前章節；全部完成回傳 null
export function chapter(state) {
  const c = CHAPTERS[state.chapter];
  if (!c) return null;
  const need = c.need.map(code => ({ line: code[0], lv: Number(code.slice(1)) }));
  const craft = craftNeed(state.chapter);
  for (const lv of craft) need.push({ line: 'x', lv });
  return { ...c, no: state.chapter + 1, need, craft };
}
// 解鎖新物品線的任務要有地方放產生器（交出去的棋盤物品空出來的格子也算）
export function needsSpace(state, order) {
  if (order.story === undefined || !CHAPTERS[order.story]?.unlock) return false;
  const used = findNeed(state, order);
  return !!used && !state.cells.some(o => !o) && !used.some(u => u.a === 'cell');
}

// 交付訂單。一般訂單推進本關進度；劇情任務要進度滿了才能交，交了就過關。
// 回傳 { order, xp, levelUps, cleared（過了哪一關：章節、獎勵、下一關；或 null） }；不能交回傳 { blocked: 'locked' | 'space' }
export function deliver(state, id, rnd = Math.random, now = Date.now()) {
  const k = state.orders.findIndex(o => o.id === id);
  if (k < 0) return null;
  const order = state.orders[k], used = findNeed(state, order);
  if (!used) return null;
  const isStory = order.story !== undefined, before = stageInfo(state);
  if (isStory && !before.ready) return { blocked: 'locked', left: before.goal - before.have };
  if (needsSpace(state, order)) return { blocked: 'space' };
  for (const u of used) area(state, u.a)[u.i] = null;
  const level = levelInfo(state.xp).level;
  const total = isStory ? { ...chapterReward(order.story) } : { coins: order.reward, xp: orderXp(order.need), energy: 0 };
  const xp = total.xp;
  state.done++;
  refill(state, now);
  let cleared = null;
  if (isStory) {
    const c = chapter(state), reward = chapterReward(order.story);
    let placed = null;
    if (c.unlock) {
      state.lines = [...state.lines, c.unlock];
      placed = state.cells.findIndex(o => !o);
      state.cells[placed] = { gen: true, line: c.unlock, lv: 1 };
    }
    const loot = chapterLoot(order.story);
    addShards(state, loot.shards);
    state.gifts = [...state.gifts, ...loot.materials];
    state.chapter++; state.progress = 0;
    const machine = grantGens(state);
    const dropped = [];
    for (let got = claimGift(state); got; got = claimGift(state)) dropped.push(got.at);
    cleared = { no: before.no, name: before.name, chapter: c, placed, ...reward, ...loot, machine, dropped, kept: state.gifts.length, next: stageInfo(state) };
  } else if (!before.extra) state.progress = Math.min(before.goal, state.progress + 1);
  else {
    state.overtime++;
    if (state.overtime % EXTRA_GOAL === 0) {
      const bonus = extraReward(state.overtime / EXTRA_GOAL);
      for (const key of Object.keys(total)) total[key] += bonus[key];
      const shards = { [pick(state.lines, rnd)]: SHARDS_BONUS };
      addShards(state, shards);
      cleared = { no: before.no, name: before.name, chapter: null, ...bonus, shards, materials: [], next: stageInfo(state) };
    }
  }
  const levelUps = grant(state, total, level);
  state.orders.splice(k, 1);
  if (isStory && chapter(state)) state.orders.splice(k, 0, storyOrder(state));
  else state.orders.splice(k, 0, makeOrder(state, rnd));
  // 每張一般訂單替本關正在做的道具省下原工時的 10%。
  let boosted = 0;
  if (!isStory) {
    const targets = chapter(state)?.craft || [];
    for (const m of state.cells) {
      if (!m?.machine || !targets.includes(m.job?.lv)) continue;
      const status = machineStatus(m, now);
      if (status.state !== 'busy') continue;
      m.job.readyAt = now + Math.max(0, status.wait - status.full / 10);
      boosted++;
    }
  }
  return { order, xp, cleared, levelUps, boosted };
}

// 發獎勵（金幣、經驗、能量），回傳這次升到的各級
function grant(state, { coins = 0, xp = 0, energy = 0 }, level) {
  state.coins += coins; state.xp += xp; state.energy += energy;
  const ups = [];
  while (level < levelInfo(state.xp).level) {
    level++; state.xp += LEVEL_REWARD.xp; state.energy += LEVEL_REWARD.energy;
    ups.push({ level, ...LEVEL_REWARD });
  }
  return ups;
}

// 回傳交付訂單要拿走的位置；不夠就回傳 null
export function findNeed(state, order) {
  const used = [];
  for (const want of order.need) {
    let found = null;
    for (const a of ['cell', 'slot']) {
      const i = area(state, a).findIndex((o, i) => plain(o) && o.line === want.line && o.lv === want.lv && !used.some(u => u.a === a && u.i === i));
      if (i >= 0) { found = { a, i }; break; }
    }
    if (!found) return null;
    used.push(found);
  }
  return used;
}

export function isValidSave(s) {
  const job = j => j === undefined || (!!j && !!RECIPES[j.lv - 1] && Number.isFinite(j.readyAt));
  const max = o => o.gen ? GEN_MAX : o.line === 'x' ? CRAFT.items.length : MAX_LV;
  const item = o => !!o && (o.machine ? !!TIERS[o.line] && job(o.job) : !!(o.line === 'x' && !o.gen ? CRAFT : LINES[o.line]) && Number.isInteger(o.lv) && o.lv >= 1 && o.lv <= max(o));
  const cell = c => c === null || (c && c.box ? c.hold === null || item(c.hold) : item(c));
  return !!s && s.v === 1 && Array.isArray(s.cells) && s.cells.length === SIZE && s.cells.every(cell) &&
    Array.isArray(s.slots) && s.slots.length === SLOTS && s.slots.every(o => o === null || (item(o) && !o.machine)) &&
    Number.isFinite(s.coins) && Number.isFinite(s.done) && Number.isFinite(s.made) && !!s.seen &&
    Array.isArray(s.lines) && s.lines.every(k => !!LINES[k]) && !!s.rank && !!s.shards && Array.isArray(s.gifts) && s.gifts.every(item) && Number.isInteger(s.chapter) && s.chapter >= 0 && s.chapter <= CHAPTERS.length && Number.isInteger(s.progress) && Number.isInteger(s.overtime) &&
    Number.isInteger(s.energy) && s.energy >= 0 && Number.isFinite(s.energyAt) && Number.isFinite(s.xp) &&
    Array.isArray(s.orders) && s.orders.length === 3 &&
    s.orders.every(o => o && okName(o.who) && Array.isArray(o.need) && o.need.every(n => item(n) && !!n.line && !n.gen) && Number.isFinite(o.reward));
}
