// 頭頭是道雲端存檔：同一人不同裝置的進度只增不減地合併（角色、等級、技能、免費轉蛋剩餘、最高分、統計）。
// 遊戲幣不在這裡（走 gameGold 錢包）。規則和前端 heads/logic.js 的 mergeSave 一致，改一邊要改另一邊。
export interface HeadsChar { lv: number; exp: number; skill: number }
export interface HeadsSave {
  owned: Record<string, HeadsChar>; main: string; starter: number; best: number; week: string; weekBest: number; sweekBest: number;
  sbest: number;   // 闖關模式歷史最高分（best 是經典模式）
  stats: Record<string, number>; sound: boolean; at: number;
  daily: HeadsDaily; tix: { got: number; used: number };
  comp?: Record<string, number>;   // 離職下架補過的轉蛋券：角色 → 補過幾級技能
  met?: Record<string, number>;   // 介紹過的新夥伴（送過轉蛋券），只增不減
  pal?: string;   // 闖關帶的寵物夥伴（'none'＝不帶），跟著比較新的那份
  bond?: Record<string, number>;   // 寵物親密度點數，只增不減
  stages: Record<string, number>;   // 關卡進度：第幾關 → 通到哪個難度（1 簡單、2 普通、3 地獄）
}
export interface HeadsDaily { day: string; prog: Record<string, number>; claimed: string[]; bonus: boolean }
const DAILY_IDS = ['games', 'scoreSum', 'clear', 'bigLink', 'fever', 'skill', 'bubble', 'links'];   // 要和 heads/logic.js 的 DAILY_POOL 一致
const STAGE_COUNT = 150;   // 要和 heads/logic.js 的 STAGE_TOTAL 一致（規劃 150 關，目前開放到 50 關）
const PAL_IDS = ['坂本龍喵', '咪咪喵', '腸汪', '北泡泡'];   // 要和 heads/logic.js 的 PALS 一致
const STAT_KEYS = ['games', 'total', 'longest', 'skills', 'fevers', 'topCombo', 'topSkills', 'topFevers'];   // top＊＝單局最高
const int = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || lo));

export function cleanHeadsSave(raw: unknown): HeadsSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const owned: Record<string, HeadsChar> = {};
  const src = (r.owned && typeof r.owned === 'object' ? r.owned : {}) as Record<string, Record<string, unknown>>;
  for (const [id, o] of Object.entries(src).slice(0, 60)) {
    const key = String(id).slice(0, 12);
    if (!key || !o || typeof o !== 'object') continue;
    owned[key] = { lv: int(o.lv, 1, 30), exp: int(o.exp, 0, 1e7), skill: int(o.skill, 1, 10) };   // 技能上限 Lv10（heads/logic.js SKILL_MAX）
  }
  const st = (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Record<string, unknown>;
  const stats: Record<string, number> = {};
  for (const k of STAT_KEYS) stats[k] = int(st[k], 0, 1e12);
  const week = /^\d{4}-\d{2}-\d{2}$/.test(String(r.week || '')) ? String(r.week) : '';
  const main = String(r.main || '').slice(0, 12);
  const d = (r.daily && typeof r.daily === 'object' ? r.daily : {}) as Record<string, unknown>;
  const dp = (d.prog && typeof d.prog === 'object' ? d.prog : {}) as Record<string, unknown>;
  const prog: Record<string, number> = {};
  for (const k of DAILY_IDS) if (dp[k]) prog[k] = int(dp[k], 0, 1e9);
  const daily: HeadsDaily = { day: /^\d{4}-\d{2}-\d{2}$/.test(String(d.day || '')) ? String(d.day) : '', prog,
    claimed: (Array.isArray(d.claimed) ? d.claimed : []).map(String).filter(k => DAILY_IDS.includes(k)), bonus: d.bonus === true };
  const tx = (r.tix && typeof r.tix === 'object' ? r.tix : {}) as Record<string, unknown>;
  const cp = (r.comp && typeof r.comp === 'object' ? r.comp : {}) as Record<string, unknown>;
  const comp: Record<string, number> = {};
  for (const id of Object.keys(owned)) if (cp[id]) comp[id] = int(cp[id], 0, 10);
  const mt = (r.met && typeof r.met === 'object' ? r.met : {}) as Record<string, unknown>;
  const met: Record<string, number> = {};
  for (const k of Object.keys(mt).filter(k => k && k.length <= 12).slice(0, 200)) met[k] = 1;
  const sr = (r.stages && typeof r.stages === 'object' ? r.stages : {}) as Record<string, unknown>;
  const stages: Record<string, number> = {};
  for (let i = 1; i <= STAGE_COUNT; i++) { const v = Math.floor(Number(sr[i])) || 0; if (v > 0) stages[i] = Math.min(3, v); }
  const br = (r.bond && typeof r.bond === 'object' ? r.bond : {}) as Record<string, unknown>;
  const bond: Record<string, number> = {};
  for (const id of PAL_IDS) if (br[id]) bond[id] = int(br[id], 0, 9999);
  const pal = r.pal === 'none' || PAL_IDS.includes(String(r.pal)) ? String(r.pal) : '';
  return { owned, main: owned[main] ? main : '', starter: int(r.starter ?? 5, 0, 5), best: int(r.best, 0, 5e6), sbest: int(r.sbest, 0, 5e6), week,
    weekBest: int(r.weekBest, 0, 5e6), sweekBest: int(r.sweekBest, 0, 5e6), stats, sound: r.sound !== false, at: int(r.at, 0, 9e15), daily, tix: { got: int(tx.got, 0, 1e6), used: int(tx.used, 0, 1e6) }, comp, met, stages, pal, bond };
}

export function mergeHeadsSave(a: HeadsSave | null | undefined, b: HeadsSave): HeadsSave {
  if (!a) return b;
  const owned: Record<string, HeadsChar> = { ...a.owned };
  for (const [id, o] of Object.entries(b.owned)) {
    const m = owned[id];
    if (!m) { owned[id] = { ...o }; continue; }
    const hi = o.lv > m.lv || (o.lv === m.lv && o.exp > m.exp) ? o : m;
    owned[id] = { lv: hi.lv, exp: hi.exp, skill: Math.max(m.skill, o.skill) };
  }
  const stats: Record<string, number> = {};
  for (const k of STAT_KEYS) stats[k] = Math.max(a.stats[k] || 0, b.stats[k] || 0);
  let week = a.week, weekBest = a.weekBest, sweekBest = a.sweekBest || 0;
  if (b.week && b.week === a.week) { weekBest = Math.max(a.weekBest, b.weekBest); sweekBest = Math.max(sweekBest, b.sweekBest || 0); }
  else if (b.week && b.week > a.week) { week = b.week; weekBest = b.weekBest; sweekBest = b.sweekBest || 0; }
  const newer = b.at > a.at;
  let main = newer && owned[b.main] ? b.main : a.main;
  if (!owned[main]) main = Object.keys(owned)[0] || '';
  const ad = a.daily || { day: '', prog: {}, claimed: [], bonus: false }, bd = b.daily;
  let daily = ad;
  if (bd.day > ad.day) daily = bd;
  else if (bd.day === ad.day) {
    const prog = { ...ad.prog }; for (const [k, v] of Object.entries(bd.prog)) prog[k] = Math.max(prog[k] || 0, v);
    daily = { day: ad.day, prog, claimed: [...new Set([...ad.claimed, ...bd.claimed])], bonus: ad.bonus || bd.bonus };
  }
  const at = a.tix || { got: 0, used: 0 };
  const comp: Record<string, number> = { ...(a.comp || {}) };
  for (const [k, v] of Object.entries(b.comp || {})) comp[k] = Math.max(comp[k] || 0, v);
  const stages: Record<string, number> = { ...(a.stages || {}) };
  for (const [k, v] of Object.entries(b.stages || {})) stages[k] = Math.max(stages[k] || 0, v);
  const bond: Record<string, number> = { ...(a.bond || {}) };
  for (const [k, v] of Object.entries(b.bond || {})) bond[k] = Math.max(bond[k] || 0, v);
  const met: Record<string, number> = { ...(a.met || {}), ...(b.met || {}) };
  const pal = newer && b.pal ? b.pal : a.pal || '';
  return { owned, main, starter: Math.min(a.starter, b.starter), best: Math.max(a.best, b.best), sbest: Math.max(a.sbest || 0, b.sbest || 0), week, weekBest, sweekBest, stats,
    sound: newer ? b.sound : a.sound, at: Math.max(a.at, b.at), daily, tix: { got: Math.max(at.got, b.tix.got), used: Math.max(at.used, b.tix.used) }, comp, met, stages, pal, bond };
}
