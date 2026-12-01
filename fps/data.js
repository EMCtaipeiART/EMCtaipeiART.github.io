// 辦公室槍戰（打怪版）的資料與經濟規則：純資料＋純函式，瀏覽器與 node 測試共用。
// 數值都集中在這裡，調平衡只改這個檔案。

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

export const PLAYER = { hp: 200, speed: 6, radius: .45, regen: 10, regenDelay: 4, downTime: 12, reviveRange: 2.5, reviveTime: 2 };
export const WINDUP = .45;       // 近戰出手前的蓄力秒數（腳下亮紅圈，來得及跑開）
export const MAX_ALIVE = 36;   // 場上同時最多幾隻（連線快照要塞得進一則訊息）

export const MAX_LV = 10;
const UPGRADE = [80, 120, 170, 250, 360, 520, 750, 1080, 1560];
export const upgradeCost = lv => UPGRADE[lv - 1] ?? 0;

export const WEAPONS = {
  stapler: { name: '訂書機機槍', icon: '📌', price: 0, kind: 'bullet', dmg: 14, rate: 9, range: 20, color: 0xffd24a, desc: '穩定連射的機關槍，新手最好上手', m5: '雙排射擊', m10: '三排射擊' },
  mouse: { name: '滑鼠雙槍', icon: '🖱️', price: 400, kind: 'bullet', dmg: 11, rate: 13, range: 18, color: 0x7fe3ff, desc: '射速超快，子彈會自己往附近的怪偏', m5: '子彈多穿透 1 隻', m10: '同時打兩個目標' },
  shotgun: { name: '鍵盤霰彈槍', icon: '⌨️', price: 600, kind: 'shotgun', dmg: 22, rate: 2.1, range: 12, pellets: 8, cone: .34, color: 0xffffff, desc: '近距離一次轟一片，還能把怪震退', m5: '彈丸 +3', m10: '彈丸再 +3' },
  ruler: { name: '直尺穿透槍', icon: '📏', price: 900, kind: 'pierce', dmg: 75, rate: 1.7, range: 32, pierce: 4, color: 0xffb000, desc: '一槍貫穿一整排，射程最遠', m5: '穿透 +3 隻', m10: '傷害再 +40%' },
  phone: { name: '電話榴彈砲', icon: '☎️', price: 1400, kind: 'rocket', dmg: 75, rate: 1.2, range: 22, splash: 3.2, speed: 24, color: 0x6ff0c0, desc: '爆炸傷害，怪越擠越痛', m5: '爆炸範圍變大', m10: '落點再爆第二次' },
  laser: { name: '簡報雷射筆', icon: '🔦', price: 2200, kind: 'beam', dmg: 13, rate: 12, range: 17, width: .35, color: 0xff4fd8, desc: '持續光束，貫穿路上所有怪', m5: '光束加粗', m10: '兩側多兩道光束' },
};

/** 某把武器在某等級的實際數值 */
export function weaponStats(id, lv = 1) {
  const w = WEAPONS[id] || WEAPONS.stapler;
  const n = Math.max(1, Math.min(MAX_LV, lv | 0)), m5 = n >= 5, m10 = n >= MAX_LV;
  const s = { ...w, id, lv: n, dmg: w.dmg * (1 + .2 * (n - 1)), rate: w.rate * (1 + .03 * (n - 1)), streams: 1, pierce: w.pierce || 1, targets: 1, repeat: false, side: false };
  if (id === 'stapler') s.streams = m10 ? 3 : m5 ? 2 : 1;
  if (id === 'stapler' && s.streams > 1) s.dmg *= s.streams === 2 ? .68 : .55;   // 多排時每排較弱，總火力仍然增加
  if (id === 'mouse') { s.pierce = m5 ? 2 : 1; s.targets = m10 ? 2 : 1; }
  if (id === 'shotgun') s.pellets = w.pellets + (m5 ? 3 : 0) + (m10 ? 3 : 0);
  if (id === 'ruler') { s.pierce = w.pierce + (m5 ? 3 : 0); if (m10) s.dmg *= 1.4; }
  if (id === 'phone') { s.splash = w.splash + (m5 ? 1.2 : 0); s.repeat = m10; }
  if (id === 'laser') { s.width = w.width * (m5 ? 2 : 1); s.side = m10; s.pierce = 99; }
  return s;
}
/** 單一目標的理論每秒傷害（商店比較用） */
export function weaponDps(id, lv) {
  const s = weaponStats(id, lv);
  const per = s.kind === 'shotgun' ? s.dmg * s.pellets * .7 : s.kind === 'bullet' ? s.dmg * s.streams * s.targets : s.dmg;
  return Math.round(per * s.rate);
}

// 技能包：每包三招（E、Shift、大招 Q）。前五包沿用原本五位英雄的技能（改成打怪用），後三包是新的。
export const PACKS = {
  noise: { name: '截稿狂熱', icon: '⚡', price: 0, desc: '衝刺與爆發火力',
    e: { n: '閃身步', icon: '💨', cd: 5, d: '往移動方向急衝一段' },
    s: { n: '咖啡因', icon: '☕', cd: 12, d: '6 秒內移速與射速提高' },
    q: { n: '截稿狂暴', icon: '🔥', d: '8 秒內射速 ×1.6、傷害 ×1.4' } },
  machi: { name: '責任壁壘', icon: '🛡️', price: 600, desc: '擋怪、衝撞、震地',
    e: { n: '壁壘泡泡', icon: '🫧', cd: 12, d: '原地撐起泡泡 6 秒，怪物進不來，裡面的人回血' },
    s: { n: '衝鋒', icon: '🐂', cd: 8, d: '向前猛衝撞飛路上的怪，並回復 40% 血量' },
    q: { n: '震地', icon: '💥', d: '周圍 8 公尺重創並暈眩 1.5 秒' } },
  anna: { name: '精準標記', icon: '🎯', price: 700, desc: '標記弱點與鎖定射擊',
    e: { n: '彈跳', icon: '🦘', cd: 6, d: '朝移動方向的反方向跳開並回血' },
    s: { n: '標記', icon: '🔍', cd: 12, d: '附近的怪被標記 6 秒，受到傷害 +40%' },
    q: { n: '鎖頭', icon: '👁️', d: '6 秒內子彈自動鎖定、傷害 ×1.8' } },
  amber: { name: '茶歇補給', icon: '🍵', price: 700, desc: '補血與鼓舞全隊',
    e: { n: '治療光環', icon: '💚', cd: 14, d: '5 秒內持續治療身邊的人（含自己）' },
    s: { n: '加油鼓舞', icon: '📣', cd: 12, d: '附近的人 6 秒內移速與射速提高' },
    q: { n: '茶歇回復', icon: '🫖', d: '全隊回滿血，倒下的人立刻站起來' } },
  leona: { name: '電話客服', icon: '📞', price: 800, desc: '追蹤攻擊與保命',
    e: { n: '療癒訊號', icon: '📡', cd: 7, d: '發射追蹤訊號打最近的 5 隻怪，打中自己回血' },
    s: { n: '不再占線', icon: '✨', cd: 10, d: '瞬移到隊友身邊（單人則脫離怪群），2.5 秒無敵' },
    q: { n: '全頻道廣播', icon: '📢', d: '復活倒下的人，全隊獲得護盾' } },
  copy: { name: '影印分身', icon: '🖨️', price: 900, desc: '誘敵、地雷與分身',
    e: { n: '影印分身', icon: '👥', cd: 11, d: '放出分身吸引怪物，6 秒後爆炸' },
    s: { n: '紙花地雷', icon: '🎉', cd: 10, d: '腳邊撒下 3 顆地雷，怪踩到就爆' },
    q: { n: '分身大軍', icon: '🪖', d: '兩個分身跟著你開火 9 秒' } },
  frost: { name: '冷氣極寒', icon: '❄️', price: 1100, desc: '凍結與緩速控場',
    e: { n: '冰咖啡', icon: '🧊', cd: 8, d: '砸向最近的怪群，範圍內凍結 2 秒' },
    s: { n: '冷氣屏障', icon: '🌬️', cd: 13, d: '6 秒內身邊的怪緩速並持續受傷' },
    q: { n: '全場冷氣', icon: '🥶', d: '全場怪物凍結 4 秒並受傷' } },
  build: { name: '工程支援', icon: '🔧', price: 1300, desc: '砲台、磁吸與空投',
    e: { n: '投影砲台', icon: '📽️', cd: 15, d: '架設砲台 12 秒，自動射擊附近的怪' },
    s: { n: '磁吸滑鼠墊', icon: '🧲', cd: 11, d: '把周圍的怪吸到前方一點並造成傷害' },
    q: { n: '空降便當', icon: '🍱', d: '3 秒內便當轟炸全場的怪' } },
};
export const SKILL_KEYS = ['e', 's', 'q'];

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

/** 第 w 波（players 人）的強度 */
export function waveInfo(w, players = 1) {
  const k = w - 1, extra = Math.max(0, players - 1);
  return {
    wave: w,
    count: Math.round((7 + 3 * w) * (1 + .6 * extra)),
    hpMul: 1 + .16 * k + .014 * k * k,
    dmgMul: 1 + .05 * k,
    speedMul: Math.min(1.35, 1 + .015 * k),
    coinMul: 1 + .2 * Math.floor(k / 3),
    eliteChance: w < 5 ? 0 : Math.min(.18, .03 + .01 * (w - 5)),
    boss: w % 5 === 0,
    gap: Math.max(.25, 1.15 - .06 * w) / (1 + .45 * extra),
    alive: Math.min(MAX_ALIVE, 9 + 2 * w + 4 * extra),
  };
}
/** 打倒一隻怪拿幾枚金幣（第 1 波的小怪＝10） */
export function coinFor(kind, elite, wave) {
  return Math.round(MON[kind].coin * waveInfo(wave).coinMul * (elite ? ELITE.coin : 1) / 5) * 5;
}
export const clearBonus = w => 20 + 10 * w;
/** 可以選的起始波數：第 1 波，之後每打過 5 波多一個存檔點 */
export function startWaves(best) {
  const out = [1];
  for (let w = 6; w <= best; w += 5) out.push(w);
  return out;
}

// ───────── 紀錄（金幣、武器、技能包）─────────
// 只記「累計賺到多少」和「擁有什麼」，目前金幣＝累計－花掉的；兩台裝置合併時不會互相蓋掉。
export const newSave = () => ({ v: 1, earned: 0, lv: { stapler: 1 }, packs: ['noise'], w: 'stapler', p: 'noise', best: 0, kills: 0, at: 0 });
const int = (v, max = 1e9) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0;
export function cleanSave(raw) {
  const s = newSave();
  if (!raw || typeof raw !== 'object') return s;
  s.earned = int(raw.earned); s.best = int(raw.best, 999); s.kills = int(raw.kills); s.at = int(raw.at, 1e15);
  for (const id of Object.keys(WEAPONS)) { const l = int(raw.lv?.[id], MAX_LV); if (l) s.lv[id] = l; }
  for (const id of Array.isArray(raw.packs) ? raw.packs : []) if (PACKS[id] && !s.packs.includes(id)) s.packs.push(id);
  if (s.lv[raw.w]) s.w = raw.w;
  if (s.packs.includes(raw.p)) s.p = raw.p;
  return s;
}
export function spent(s) {
  let n = 0;
  for (const [id, lv] of Object.entries(s.lv)) { n += WEAPONS[id]?.price || 0; for (let l = 1; l < lv; l++) n += upgradeCost(l); }
  for (const id of s.packs) n += PACKS[id]?.price || 0;
  return n;
}
export const coins = s => Math.max(0, s.earned - spent(s));
export function mergeSave(a, b) {
  a = cleanSave(a); b = cleanSave(b);
  const newer = b.at >= a.at ? b : a;
  const out = { ...newer, earned: Math.max(a.earned, b.earned), best: Math.max(a.best, b.best), kills: Math.max(a.kills, b.kills), lv: { ...a.lv }, packs: [...new Set([...a.packs, ...b.packs])] };
  for (const [id, l] of Object.entries(b.lv)) out.lv[id] = Math.max(l, out.lv[id] || 0);
  return out;
}
/** 買武器／升級／買技能包／換裝。成功回傳新紀錄，失敗回傳字串原因 */
export function shop(s, action, id) {
  const next = { ...s, lv: { ...s.lv }, packs: [...s.packs], at: Date.now() };
  const pay = cost => coins(s) >= cost;
  if (action === 'weapon') {
    if (!WEAPONS[id]) return '沒有這把武器';
    if (!s.lv[id]) { if (!pay(WEAPONS[id].price)) return '金幣不夠'; next.lv[id] = 1; }
    next.w = id;
  } else if (action === 'upgrade') {
    const l = s.lv[id];
    if (!l) return '要先買這把武器';
    if (l >= MAX_LV) return '已經滿級';
    if (!pay(upgradeCost(l))) return '金幣不夠';
    next.lv[id] = l + 1;
  } else if (action === 'pack') {
    if (!PACKS[id]) return '沒有這個技能包';
    if (!s.packs.includes(id)) { if (!pay(PACKS[id].price)) return '金幣不夠'; next.packs.push(id); }
    next.p = id;
  } else return '未知動作';
  return next;
}
