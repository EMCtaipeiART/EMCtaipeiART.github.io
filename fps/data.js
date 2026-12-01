// 辦公室槍戰（打怪版）的資料與經濟規則：純資料＋純函式，瀏覽器與 node 測試共用。
// 數值都集中在這裡，調平衡只改這個檔案。
// 注意：目前金幣＝累計賺到－「用下面價目表算出的花費」。改已經賣出去的價格（武器、技能包、1～10 級升級費）會改到玩家餘額。

export const ARENA = 24;   // 場地半寬（公尺）

// 障礙物 [x0, z0, x1, z1, 高, 種類]。tall（柱子）會擋子彈與視線，矮家具只擋走路。
const mirror = (list) => list.flatMap(([x, z, w, d, h, kind]) => {
  const at = (sx, sz) => ({ x0: sx * x - w / 2, x1: sx * x + w / 2, z0: sz * z - d / 2, z1: sz * z + d / 2, h, kind, tall: kind === 'pillar' });
  const all = [at(1, 1), at(-1, 1), at(1, -1), at(-1, -1)];
  return all.filter((b, i) => all.findIndex(o => o.x0 === b.x0 && o.z0 === b.z0) === i);
});
export const OBSTACLES = mirror([
  [9, 9, 1.6, 1.6, 3.2, 'pillar'],
  [15, 5, 1.4, 4.4, .9, 'desk'],
  [5, 15, 4.4, 1.4, .9, 'desk'],
  [18, 18, 2.4, 2.4, 1.1, 'cabinet'],
  [0, 12, 4.8, 1.2, .7, 'sofa'],
]);
// 怪物出生門
export const DOORS = [[0, -22.6], [0, 22.6], [-22.6, 0], [22.6, 0], [-22, -12], [22, 12], [12, -22], [-12, 22]];

export const PLAYER = { hp: 200, speed: 6, radius: .45, regen: 6, regenDelay: 5, downTime: 12, reviveRange: 2.5, reviveTime: 2 };
/** 護盾：招式回血超過上限的部分會變成護盾；有護盾時火力提高 */
export const SHIELD = { cap: .6, time: 8, bonus: .25 };
/** 怪物身上的狀態（聯動的材料）：招式附加狀態，武器打有那個狀態的怪會更痛 */
export const STATUS = {
  slow: { n: '緩速', c: '#7fd8ff', d: '怪物移動變慢' },
  stun: { n: '定身', c: '#ffd166', d: '凍結或暈眩，怪物動不了' },
  mark: { n: '標記', c: '#ff8fe0', d: '受到的傷害 +40%' },
};
export const WINDUP = .45;       // 近戰出手前的蓄力秒數（腳下亮紅圈，來得及跑開）
export const MAX_ALIVE = 36;   // 場上同時最多幾隻（連線快照要塞得進一則訊息）

const num = (v, max = 1e15) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0;
/** 大數字縮寫：1.2萬、3.4億、5.6兆 */
export function fmt(v) {
  const n = Math.max(0, Math.round(+v || 0));
  for (const [size, unit, from] of [[1e16, '京', 1e16], [1e12, '兆', 1e12], [1e8, '億', 1e8], [1e4, '萬', 1e5]]) if (n >= from) { const k = n / size; return (k >= 100 ? Math.floor(k) : Math.floor(k * 10) / 10) + unit; }
  return String(n);
}

// ───────── 武器：等級沒有上限，每 10 級要用魔王結晶突破一次 ─────────
export const TIER_LV = 10;      // 幾級一階
export const MAX_LV = 500;      // 只是防呆上限，實際上金幣不可能升到
export const tierOf = lv => Math.max(0, Math.floor((lv - 1) / TIER_LV));
/** 突破外型：階級顏色（槍身光環、子彈顏色） */
export const TIERS = [null,
  { name: '星銀', color: 0x8fdcff }, { name: '鎏金', color: 0xffd166 }, { name: '翡翠', color: 0x4dffb0 },
  { name: '紫晶', color: 0xc78bff }, { name: '櫻彩', color: 0xff8fe0 }, { name: '極光', color: 0x66f6ff },
];
export const tierLook = tier => tier > 0 ? TIERS[(tier - 1) % (TIERS.length - 1) + 1] : null;
/** 突破效果：★1 起會暴擊（兩倍傷害），★2 起打倒的怪會爆開 */
export const critChance = tier => tier > 0 ? Math.min(.35, .06 + .04 * tier) : 0;
export const popMul = tier => tier >= 2 ? Math.min(5, 1.2 + .4 * (tier - 2)) : 0;   // 爆裂傷害＝這一發的幾倍
export const tierPerk = tier => tier <= 0 ? '' : tier === 1 ? `暴擊 ${Math.round(critChance(1) * 100)}%` : `暴擊 ${Math.round(critChance(tier) * 100)}%・擊倒爆裂`;

/** 等級帶來的傷害倍率：1～10 級和舊版相同，之後每級 ×1.1、每突破一次再 ×1.25 */
export const levelDamage = lv => lv <= TIER_LV ? 1 + .2 * (lv - 1) : 2.8 * 1.1 ** (lv - TIER_LV) * 1.25 ** tierOf(lv);
const levelRate = lv => 1 + .03 * (Math.min(lv, TIER_LV) - 1);
/** 整體火力倍率（技能傷害跟著它走） */
export const powerMul = lv => levelDamage(lv) * levelRate(lv);

const UPGRADE = [80, 120, 170, 250, 360, 520, 750, 1080, 1560];
const round3 = v => { const k = 10 ** Math.max(1, Math.floor(Math.log10(v)) - 2); return Math.round(v / k) * k; };
/** 從 lv 升到 lv+1 要多少金幣 */
export const upgradeCost = lv => lv < 1 ? 0 : lv <= UPGRADE.length ? UPGRADE[lv - 1] : round3(8000 * 1.145 ** (lv - TIER_LV));
/** 從 lv 升到 lv+1 要幾顆結晶（只有 10、20、30… 級那一步需要） */
export const upgradeGems = lv => lv > 0 && lv % TIER_LV === 0 ? 3 + 2 * (lv / TIER_LV) : 0;

export const WEAPONS = {
  stapler: { name: '訂書機機槍', icon: '📌', price: 0, kind: 'bullet', dmg: 16.3, rate: 9, range: 20, color: 0xffd24a, desc: '穩定連射的機關槍，新手最好上手', m5: '雙排射擊', m10: '三排射擊', combo: { on: 'mark', bonus: .35 }, rank: [4, 3, 3] },
  mouse: { name: '滑鼠雙槍', icon: '🖱️', price: 400, kind: 'bullet', dmg: 11.8, rate: 13, range: 18, color: 0x7fe3ff, desc: '射速超快，子彈會自己往附近的怪偏', m5: '子彈多穿透 1 隻', m10: '同時打兩個目標', combo: { on: 'slow', bonus: .35 }, rank: [4, 3, 3] },
  shotgun: { name: '鍵盤霰彈槍', icon: '⌨️', price: 600, kind: 'shotgun', dmg: 20, rate: 2.1, range: 12, pellets: 8, cone: .34, color: 0xffffff, desc: '近距離一次轟一片，還能把怪震退', m5: '彈丸 +3', m10: '彈丸再 +3', combo: { on: 'stun', bonus: .5 }, rank: [5, 3, 1] },
  ruler: { name: '直尺穿透槍', icon: '📏', price: 900, kind: 'pierce', dmg: 75, rate: 1.7, range: 32, pierce: 4, color: 0xffb000, desc: '一槍貫穿一整排，射程最遠', m5: '穿透 +3 隻', m10: '傷害再 +40%', combo: { on: 'stun', bonus: .45 }, rank: [3, 4, 5] },
  phone: { name: '電話榴彈砲', icon: '☎️', price: 1400, kind: 'rocket', dmg: 75, rate: 1.2, range: 22, splash: 3.2, speed: 24, color: 0x6ff0c0, desc: '爆炸傷害，怪越擠越痛', m5: '爆炸範圍變大', m10: '落點再爆第二次', combo: { on: 'slow', bonus: .35 }, rank: [2, 5, 4] },
  laser: { name: '簡報雷射筆', icon: '🔦', price: 2200, kind: 'beam', dmg: 13, rate: 12, range: 17, width: .35, color: 0xff4fd8, desc: '持續光束，貫穿路上所有怪', m5: '光束加粗', m10: '兩側多兩道光束', combo: { on: 'mark', bonus: .3 }, rank: [3, 5, 2] },
};

/** 某把武器在某等級的實際數值 */
export function weaponStats(id, lv = 1) {
  const w = WEAPONS[id] || WEAPONS.stapler;
  id = WEAPONS[id] ? id : 'stapler';
  const n = Math.max(1, Math.min(MAX_LV, lv | 0)), m5 = n >= 5, m10 = n >= TIER_LV, tier = tierOf(n), look = tierLook(tier);
  const s = { ...w, id, lv: n, tier, dmg: w.dmg * levelDamage(n), rate: w.rate * levelRate(n), crit: critChance(tier), pop: popMul(tier), color: look ? look.color : w.color, streams: 1, pierce: w.pierce || 1, targets: 1, repeat: false, side: false };
  if (id === 'stapler') s.streams = m10 ? 3 : m5 ? 2 : 1;
  if (id === 'stapler' && s.streams > 1) s.dmg *= s.streams === 2 ? .68 : .55;   // 多排時每排較弱，總火力仍然增加
  if (id === 'mouse') { s.pierce = m5 ? 2 : 1; s.targets = m10 ? 2 : 1; }
  if (id === 'shotgun') s.pellets = w.pellets + (m5 ? 3 : 0) + (m10 ? 3 : 0);
  if (id === 'ruler') { s.pierce = w.pierce + (m5 ? 3 : 0); if (m10) s.dmg *= 1.4; }
  if (id === 'phone') { s.splash = w.splash + (m5 ? 1.2 : 0); s.repeat = m10; }
  if (id === 'laser') { s.width = w.width * (m5 ? 2 : 1); s.side = m10; s.pierce = 99; }
  return s;
}
/** 單一目標的理論每秒傷害（商店比較用，含暴擊） */
export function weaponDps(id, lv) {
  const s = weaponStats(id, lv);
  const per = s.kind === 'shotgun' ? s.dmg * s.pellets * .7 : s.kind === 'bullet' ? s.dmg * s.streams * s.targets : s.dmg;
  return Math.round(per * s.rate * (1 + s.crit));
}

// ───────── 技能：買技能包解鎖三招，三顆鈕可以跨包自由搭配，每招可再升級 ─────────
export const PACKS = {
  noise: { name: '截稿狂熱', icon: '⚡', price: 0, desc: '衝刺與爆發火力',
    e: { n: '閃身步', icon: '💨', cd: 5, d: '急衝一段並短暫無敵，原地的怪緩速，接著 3 秒射速提高', up: '持續時間', st: ['slow'] },
    s: { n: '咖啡因', icon: '☕', cd: 12, d: '6 秒內移速與射速提高', up: '持續時間' },
    q: { n: '截稿狂暴', icon: '🔥', d: '8 秒內射速 ×1.6、傷害 ×1.4', up: '持續時間' } },
  machi: { name: '責任壁壘', icon: '🛡️', price: 600, desc: '擋怪、衝撞、震地',
    e: { n: '壁壘泡泡', icon: '🫧', cd: 12, d: '原地撐起泡泡 6 秒，怪進不來還會緩速，裡面的人回血', up: '持續時間與回血', st: ['slow'] },
    s: { n: '衝鋒', icon: '🐂', cd: 8, d: '向前猛衝撞暈路上的怪，並回復 30% 血量', up: '衝撞傷害', atk: true, st: ['stun'] },
    q: { n: '震地', icon: '💥', d: '周圍 8 公尺重創並暈眩 2 秒', up: '傷害', atk: true, st: ['stun'] } },
  anna: { name: '精準標記', icon: '🎯', price: 700, desc: '標記弱點與鎖定射擊',
    e: { n: '彈跳', icon: '🦘', cd: 6, d: '往反方向跳開並回血，標記原地附近的怪', up: '回血量', st: ['mark'] },
    s: { n: '標記', icon: '🔍', cd: 12, d: '附近的怪被標記 6 秒，受到傷害 +40%', up: '持續時間', st: ['mark'] },
    q: { n: '鎖頭', icon: '👁️', d: '7 秒內子彈自動鎖定、傷害 ×1.8，打中就標記', up: '持續時間', st: ['mark'] } },
  amber: { name: '茶歇補給', icon: '🍵', price: 700, desc: '補血、護盾與鼓舞全隊',
    e: { n: '治療光環', icon: '💚', cd: 14, d: '5 秒內持續治療身邊的人，回滿後變護盾', up: '持續時間與回血' },
    s: { n: '加油鼓舞', icon: '📣', cd: 12, d: '附近的人獲得護盾，6 秒內移速與射速提高', up: '持續時間與護盾' },
    q: { n: '茶歇回復', icon: '🫖', d: '全隊回滿血加護盾、傷害提高，倒下的人立刻站起來', up: '護盾與時間' } },
  leona: { name: '電話客服', icon: '📞', price: 800, desc: '追蹤攻擊與保命',
    e: { n: '療癒訊號', icon: '📡', cd: 8, d: '追蹤訊號打最近的 5 隻怪並標記，自己回血', up: '傷害與回血', atk: true, st: ['mark'] },
    s: { n: '不再占線', icon: '✨', cd: 10, d: '瞬移脫離（連線時到隊友身邊）、短暫無敵並回血，原地的怪緩速', up: '回血量', st: ['slow'] },
    q: { n: '全頻道廣播', icon: '📢', d: '復活倒下的人、全隊護盾與射速提高，震暈周圍的怪', up: '護盾量', st: ['stun'] } },
  copy: { name: '影印分身', icon: '🖨️', price: 900, desc: '誘敵、地雷與分身',
    e: { n: '影印分身', icon: '👥', cd: 11, d: '放出分身吸引怪物，6 秒後爆炸震暈', up: '爆炸傷害', atk: true, st: ['stun'] },
    s: { n: '紙花地雷', icon: '🎉', cd: 10, d: '腳邊撒下 3 顆地雷，踩到就爆並緩速', up: '爆炸傷害', atk: true, st: ['slow'] },
    q: { n: '分身大軍', icon: '🪖', d: '兩個分身跟著你開火 9 秒，打中就標記', up: '傷害與時間', atk: true, st: ['mark'] } },
  frost: { name: '冷氣極寒', icon: '❄️', price: 1100, desc: '凍結與緩速控場',
    e: { n: '冰咖啡', icon: '🧊', cd: 8, d: '砸向最近的怪群，範圍內凍結 2.5 秒', up: '傷害', atk: true, st: ['stun'] },
    s: { n: '冷氣屏障', icon: '🌬️', cd: 13, d: '6 秒內身邊的怪緩速並持續受傷', up: '傷害與時間', atk: true, st: ['slow'] },
    q: { n: '全場冷氣', icon: '🥶', d: '全場怪物凍結 4 秒並受傷', up: '傷害', atk: true, st: ['stun'] } },
  build: { name: '工程支援', icon: '🔧', price: 1300, desc: '砲台、磁吸與空投',
    e: { n: '投影砲台', icon: '📽️', cd: 15, d: '架設砲台 12 秒自動射擊，打中就標記', up: '傷害與時間', atk: true, st: ['mark'] },
    s: { n: '磁吸滑鼠墊', icon: '🧲', cd: 11, d: '把周圍的怪吸成一團、暈住並造成傷害', up: '傷害', atk: true, st: ['stun'] },
    q: { n: '空降便當', icon: '🍱', d: '3 秒內便當轟炸全場，打中的怪緩速', up: '傷害', atk: true, st: ['slow'] } },
};
export const SKILL_KEYS = ['e', 's', 'q'];
/** 這三招裡有哪幾招能替這把武器製造聯動狀態 */
export const comboRefs = (weapon, slots) => { const on = WEAPONS[weapon]?.combo.on; return SKILL_KEYS.map(k => slots?.[k]).filter(ref => skillOf(ref)?.def.st?.includes(on)); };
/** 平衡用的招式傷害倍率：數字由 fps/balance.mjs 量出來後調整（沒列的是 1） */
export const TUNE = { 'leona.e': .55, 'build.e': .74, 'frost.s': 2.2, 'copy.s': 1.65, 'frost.e': 1.2, 'machi.q': 1.2 };
export const SKILL_MAX = 30;
/** 技能代號是「包.招」，例如 'frost.s' */
export function skillOf(ref) {
  const [pk, k] = String(ref || '').split('.');
  return Object.hasOwn(PACKS, pk) && SKILL_KEYS.includes(k) ? { ref: `${pk}.${k}`, pk, k, pack: PACKS[pk], def: PACKS[pk][k] } : null;
}
export const skillCost = lv => lv >= 1 && lv < SKILL_MAX ? round3(150 * 1.4 ** (lv - 1)) : 0;
export const skillDamage = lv => 1 + .12 * (Math.max(1, lv) - 1);                 // 攻擊招式傷害
export const skillBoost = lv => 1 + Math.min(.6, .03 * (Math.max(1, lv) - 1));    // 持續時間、回血、護盾
export const skillCdMul = lv => Math.max(.6, 1 - .025 * (Math.max(1, lv) - 1));   // 冷卻
export const skillCharge = lv => 1 + Math.min(.6, .025 * (Math.max(1, lv) - 1));  // 大招充能速度
/** 這一招升到某級的效果說明 */
export function skillSummary(ref, lv) {
  const s = skillOf(ref); if (!s) return '';
  const out = [], pct = v => Math.round((v - 1) * 100);
  if (s.def.atk) out.push(`傷害 +${pct(skillDamage(lv))}%`);
  const extra = s.def.up && s.def.up.replace(/傷害與?|爆炸傷害|衝撞傷害/g, '');
  if (extra) out.push(`${extra} +${pct(skillBoost(lv))}%`);
  out.push(s.k === 'q' ? `充能 +${pct(skillCharge(lv))}%` : `冷卻 ${(s.def.cd * skillCdMul(lv)).toFixed(1)} 秒`);
  return out.join('・');
}

// ───────── 能力：用魔王結晶解鎖的永久天賦 ─────────
export const TALENTS = {
  hp: { name: '體魄', max: 30, per: .1, label: '最大血量' },
  coin: { name: '招財', max: 20, per: .05, label: '拿到的金幣' },
  regen: { name: '續航', max: 5, per: .25, label: '回血速度' },
  spd: { name: '腳程', max: 5, per: .04, label: '移動速度' },
  ult: { name: '蓄能', max: 5, per: .1, label: '大招充能' },
};
export const talentCost = lv => 2 + lv;   // 從 lv 升到 lv+1 要幾顆結晶
export const talentMul = (save, id) => 1 + TALENTS[id].per * (save?.tal?.[id] || 0);
export const maxHp = save => Math.round(PLAYER.hp * talentMul(save, 'hp'));

// 怪物（圖片沿用遠征隊的怪物圖）
export const MONSTERS = [
  { id: 'grunt', name: '便條怪', files: ['note', 'client_note', 'rush_note', 'upload_note', 'meeting_note'], hp: 55, speed: 2.3, dmg: 7, cd: 1.1, r: .55, size: 1.5, coin: 10, from: 1, weight: 6 },
  { id: 'runner', name: '分身怪', files: ['clone', 'client_clone', 'rush_clone', 'upload_clone'], hp: 40, speed: 3.9, dmg: 5, cd: .9, r: .5, size: 1.35, coin: 15, from: 2, weight: 3 },
  { id: 'spitter', name: '會議怪', files: ['meeting'], hp: 90, speed: 2, dmg: 10, cd: 2.8, r: .6, size: 1.75, coin: 25, from: 3, weight: 2, range: 10 },
  { id: 'brute', name: '裝甲怪', files: ['armor', 'client_armor', 'rush_armor', 'upload_armor', 'meeting_armor'], hp: 260, speed: 1.6, dmg: 17, cd: 1.4, r: .85, size: 2.4, coin: 40, from: 4, weight: 1.5 },
  { id: 'boss', name: '九頭奧客', files: ['hydra'], hp: 1400, speed: 1.4, dmg: 22, cd: 1.6, r: 1.5, size: 4.8, coin: 300, from: 5, weight: 0 },
];
export const MON = Object.fromEntries(MONSTERS.map((m, i) => [m.id, { ...m, i }]));
export const ELITE = { hp: 4, size: 1.3, coin: 5, name: '菁英' };

// ───────── 章節：一章 5 波、第 5 波魔王，打完就通關（大約 5 分鐘）─────────
export const WAVES = 5;
export const BREAK = 6;            // 波與波之間休息秒數
export const MAX_CH = 999;
const CHAPTER_NAMES = ['晨會風暴', '急件地獄', '改稿輪迴', '客戶突襲', '加班深淵', '提案修羅場', '印刷危機', '上線前夜'];
export function chapterName(ch) {
  const loop = Math.floor((ch - 1) / CHAPTER_NAMES.length);
  return CHAPTER_NAMES[(ch - 1) % CHAPTER_NAMES.length] + (loop ? ` ${loop + 1}` : '');
}
export const chapterHp = ch => 1.6 ** (ch - 1);
export const chapterCoin = ch => 1.6 ** (ch - 1);   // 金幣和血量同步成長，越後面賺越多
/** 第 ch 章第 w 波（players 人）的強度 */
export function waveInfo(ch, w, players = 1) {
  const c = ch - 1, g = c * WAVES + w, extra = Math.max(0, players - 1);
  return {
    ch, wave: w,
    count: Math.round(((w >= WAVES ? 44 : 28 + 3 * w) + Math.min(8, c)) * (1 + .6 * extra)),   // 前四波也很多隻（34～40），第 5 波最多且魔王登場
    hpMul: chapterHp(ch) * (1 + .14 * (w - 1)),
    dmgMul: (1 + .08 * c) * (1 + .05 * (w - 1)) * (c === 0 ? .75 : 1),   // 第 1 章怪多，新手武器 1 級也要打得過
    speedMul: Math.min(1.35, 1 + .02 * c + .01 * (w - 1)),
    coinMul: chapterCoin(ch) * (1 + .1 * (w - 1)),
    eliteChance: g < 5 ? 0 : Math.min(.18, .03 + .008 * (g - 5)),
    boss: w >= WAVES,
    gap: Math.max(.3, 1.25 - .06 * w - .03 * Math.min(c, 8)) / (1 + .45 * extra),
    alive: Math.min(MAX_ALIVE, 10 + 2 * w + Math.min(c, 8) + 4 * extra),
  };
}
/** 打倒一隻怪拿幾枚金幣（第 1 章第 1 波的小怪＝10） */
export const coinFor = (kind, elite, ch, w) => Math.round(MON[kind].coin * waveInfo(ch, w).coinMul * (elite ? ELITE.coin : 1));
export const waveBonus = (ch, w) => Math.round((20 + 10 * w) * chapterCoin(ch));
export const chapterBonus = (ch, first) => Math.round((first ? 1000 : 250) * chapterCoin(ch));
export const bossGems = ch => 1 + Math.floor((ch - 1) / 5);
export const firstGems = ch => 4 + Math.floor((ch - 1) / 5);
/** 建議武器等級（單人通關大概需要的火力） */
export function recommendedLv(ch) {
  const need = chapterHp(ch) * (ch > 1 ? 1.2 : .75);
  let lv = 1; while (lv < MAX_LV && powerMul(lv) < need) lv++;
  return lv;
}
/** 拿獎勵時用的章節：被帶去打超過自己進度太多的章節，金幣以「自己能打的下一章再多一章」計 */
export const rewardChapter = (save, ch) => Math.min(ch, save.ch + 2);
/** 通關一章的結算：回傳新紀錄與拿到的東西。secs＝這場花的秒數 */
export function clearChapter(save, ch, secs) {
  const first = ch === save.ch + 1, at = rewardChapter(save, ch);
  const coins = Math.round(chapterBonus(at, first) * talentMul(save, 'coin')), gems = first ? firstGems(ch) : 0;
  const next = { ...save, earned: save.earned + coins, gems: save.gems + gems, at: Date.now() };
  const t = Math.max(1, Math.round(secs));
  if (first) { next.ch = ch; next.t = t; }
  else if (ch === save.ch) next.t = save.t ? Math.min(save.t, t) : t;
  return { save: next, first, coins, gems };
}

// ───────── 每日任務（台北時間換日）─────────
export const dayKey = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
export const MISSIONS = [
  { id: 'kill', key: 'k', goal: 150, name: '打倒 150 隻怪', coins: 600, gems: 1 },
  { id: 'clear', key: 'c', goal: 2, name: '通關 2 次章節', coins: 800, gems: 2 },
  { id: 'boss', key: 'b', goal: 3, name: '打倒 3 隻魔王', coins: 800, gems: 2 },
];
export const freshDaily = (day = dayKey()) => ({ day, k: 0, c: 0, b: 0, got: 0 });
export const dailyOf = (save, day = dayKey()) => save.d?.day === day ? save.d : freshDaily(day);
export const missionCoins = (save, m) => Math.round(m.coins * chapterCoin(Math.max(1, save.ch)) * talentMul(save, 'coin'));
/** 累加今天的進度，達標的任務直接發獎。回傳 { save, done:[{name,coins,gems}] } */
export function progressDaily(save, add, day = dayKey()) {
  const d = { ...dailyOf(save, day) }, done = [];
  for (const key of ['k', 'c', 'b']) d[key] += add[key] || 0;
  let { earned, gems } = save;
  MISSIONS.forEach((m, i) => {
    if (d.got & (1 << i) || d[m.key] < m.goal) return;
    d.got |= 1 << i;
    const coins = missionCoins(save, m);
    earned += coins; gems += m.gems; done.push({ name: m.name, coins, gems: m.gems });
  });
  return { save: { ...save, d, earned, gems }, done };
}

// ───────── 紀錄（金幣、結晶、武器、技能、能力、章節）─────────
// 只記「累計賺到多少」和「擁有什麼」，目前金幣／結晶＝累計－花掉的；兩台裝置合併時不會互相蓋掉。
export const newSave = () => ({ v: 2, earned: 0, gems: 0, lv: { stapler: 1 }, packs: ['noise'], w: 'stapler', p: 'noise', sl: { e: 'noise.e', s: 'noise.s', q: 'noise.q' }, sk: {}, tal: {}, ch: 0, t: 0, best: 0, kills: 0, d: freshDaily(''), at: 0 });
/** 大廳頭像用的角色名字 */
export const cleanFace = v => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>&"]/g, '').trim().slice(0, 24) : '';
/** 三顆鈕裝的招式：要是自己有的包；大招鈕只能放大招，另外兩顆只能放一般招式且不重複 */
function cleanSlots(raw, packs, fallback) {
  const out = {}, base = packs.includes(fallback) ? fallback : 'noise';
  const ok = (ref, slot) => { const s = skillOf(ref); return s && packs.includes(s.pk) && (slot === 'q') === (s.k === 'q'); };
  for (const slot of SKILL_KEYS) if (ok(raw?.[slot], slot)) out[slot] = raw[slot];
  if (out.e === out.s) delete out.s;
  for (const slot of SKILL_KEYS) {
    if (out[slot]) continue;
    const picks = slot === 'q' ? [`${base}.q`] : [`${base}.${slot}`, `noise.${slot}`, 'noise.e', 'noise.s'];
    out[slot] = picks.find(ref => ref !== out.e && ref !== out.s) || picks[0];
  }
  return out;
}
export function cleanSave(raw) {
  const s = newSave();
  if (!raw || typeof raw !== 'object') return s;
  s.earned = num(raw.earned, 1e30); s.gems = num(raw.gems, 1e9); s.best = num(raw.best, WAVES * MAX_CH); s.kills = num(raw.kills, 1e12); s.at = num(raw.at);
  s.ch = num(raw.ch, MAX_CH); s.t = num(raw.t, 36000);
  for (const id of Object.keys(WEAPONS)) { const l = num(raw.lv?.[id], MAX_LV); if (l) s.lv[id] = l; }
  for (const id of Array.isArray(raw.packs) ? raw.packs : []) if (Object.hasOwn(PACKS, id) && !s.packs.includes(id)) s.packs.push(id);
  if (s.lv[raw.w]) s.w = raw.w;
  if (s.packs.includes(raw.p)) s.p = raw.p;
  s.sl = cleanSlots(raw.sl, s.packs, s.p);
  for (const [ref, v] of Object.entries(raw.sk || {})) { const l = num(v, SKILL_MAX), k = skillOf(ref); if (l > 1 && k && s.packs.includes(k.pk)) s.sk[ref] = l; }
  for (const id of Object.keys(TALENTS)) { const l = num(raw.tal?.[id], TALENTS[id].max); if (l) s.tal[id] = l; }
  const d = raw.d;
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.day)) s.d = { day: d.day, k: num(d.k, 1e9), c: num(d.c, 1e6), b: num(d.b, 1e6), got: num(d.got, 255) };
  const face = cleanFace(raw.face); if (face) s.face = face;
  return s;
}
export function spent(s) {
  let n = 0;
  for (const [id, lv] of Object.entries(s.lv)) { n += WEAPONS[id]?.price || 0; for (let l = 1; l < lv; l++) n += upgradeCost(l); }
  for (const id of s.packs) n += PACKS[id]?.price || 0;
  for (const lv of Object.values(s.sk || {})) for (let l = 1; l < lv; l++) n += skillCost(l);
  return n;
}
export function spentGems(s) {
  let n = 0;
  for (const lv of Object.values(s.lv)) for (let l = TIER_LV; l < lv; l += TIER_LV) n += upgradeGems(l);
  for (const lv of Object.values(s.tal || {})) for (let l = 0; l < lv; l++) n += talentCost(l);
  return n;
}
export const coins = s => Math.max(0, s.earned - spent(s));
export const gemsLeft = s => Math.max(0, s.gems - spentGems(s));
export function mergeSave(a, b) {
  const slotsA = a?.sl, slotsB = b?.sl;
  a = cleanSave(a); b = cleanSave(b);
  const newer = b.at >= a.at ? b : a, older = newer === b ? a : b;
  const top = (x = {}, y = {}) => { const o = { ...x }; for (const [k, v] of Object.entries(y)) o[k] = Math.max(v, o[k] || 0); return o; };
  const out = { ...newer, earned: Math.max(a.earned, b.earned), gems: Math.max(a.gems, b.gems), best: Math.max(a.best, b.best), kills: Math.max(a.kills, b.kills), lv: top(a.lv, b.lv), packs: [...new Set([...a.packs, ...b.packs])], sk: top(a.sk, b.sk), tal: top(a.tal, b.tal) };
  out.ch = Math.max(a.ch, b.ch);
  out.t = a.ch === b.ch ? Math.min(a.t || b.t, b.t || a.t) : (a.ch > b.ch ? a.t : b.t);
  out.d = a.d.day === b.d.day ? { day: a.d.day, k: Math.max(a.d.k, b.d.k), c: Math.max(a.d.c, b.d.c), b: Math.max(a.d.b, b.d.b), got: a.d.got | b.d.got } : (a.d.day > b.d.day ? a.d : b.d);
  // 較新的那份如果是舊版遊戲存的（沒有技能欄位），保留另一份的搭配
  const raw = newer === b ? [slotsB, slotsA] : [slotsA, slotsB];
  out.sl = cleanSlots(raw[0] || raw[1] || older.sl, out.packs, out.p);
  if (!out.face && older.face) out.face = older.face;
  return out;
}
/** 買東西／升級／換裝。arg：upgrade 的 'max'、slot 的按鈕代號。成功回傳新紀錄，失敗回傳字串原因 */
export function shop(s, action, id, arg) {
  const next = { ...s, lv: { ...s.lv }, packs: [...s.packs], sl: { ...s.sl }, sk: { ...s.sk }, tal: { ...s.tal }, at: Date.now() };
  const pay = cost => coins(s) >= cost;
  if (action === 'weapon') {
    if (!Object.hasOwn(WEAPONS, id)) return '沒有這把武器';
    if (!s.lv[id]) { if (!pay(WEAPONS[id].price)) return '金幣不夠'; next.lv[id] = 1; }
    next.w = id;
  } else if (action === 'upgrade') {
    let l = s.lv[id];
    if (!l) return '要先買這把武器';
    if (l >= MAX_LV) return '已經滿級';
    if (upgradeGems(l) > gemsLeft(s)) return '結晶不夠，打倒魔王可以拿到';
    if (!pay(upgradeCost(l))) return '金幣不夠';
    next.lv[id] = ++l;
    // 連升：一路升到下一個突破關卡或金幣用完
    if (arg === 'max') while (l < MAX_LV && l % TIER_LV && coins(next) >= upgradeCost(l)) next.lv[id] = ++l;
  } else if (action === 'pack') {
    if (!Object.hasOwn(PACKS, id)) return '沒有這個技能包';
    if (!s.packs.includes(id)) { if (!pay(PACKS[id].price)) return '金幣不夠'; next.packs.push(id); }
    next.p = id; next.sl = { e: `${id}.e`, s: `${id}.s`, q: `${id}.q` };
  } else if (action === 'slot') {
    const k = skillOf(id), slot = arg;
    if (!k || !SKILL_KEYS.includes(slot) || (slot === 'q') !== (k.k === 'q')) return '這顆鈕放不了這一招';
    if (!s.packs.includes(k.pk)) return '要先買這個技能包';
    const other = slot === 'e' ? 's' : slot === 's' ? 'e' : null;
    if (other && next.sl[other] === k.ref) next.sl[other] = s.sl[slot];   // 兩顆鈕互換
    next.sl[slot] = k.ref;
  } else if (action === 'skill') {
    const k = skillOf(id);
    if (!k || !s.packs.includes(k.pk)) return '要先買這個技能包';
    const l = s.sk[k.ref] || 1;
    if (l >= SKILL_MAX) return '已經滿級';
    if (!pay(skillCost(l))) return '金幣不夠';
    next.sk[k.ref] = l + 1;
  } else if (action === 'talent') {
    if (!Object.hasOwn(TALENTS, id)) return '沒有這個能力';
    const l = s.tal[id] || 0;
    if (l >= TALENTS[id].max) return '已經滿級';
    if (gemsLeft(s) < talentCost(l)) return '結晶不夠，打倒魔王可以拿到';
    next.tal[id] = l + 1;
  } else return '未知動作';
  return next;
}
