// 頭頭是道雲端存檔：同一人不同裝置的進度只增不減地合併（角色、等級、技能、免費轉蛋剩餘、最高分、統計）。
// 遊戲幣不在這裡（走 gameGold 錢包）。規則和前端 heads/logic.js 的 mergeSave 一致，改一邊要改另一邊。
export interface HeadsChar { lv: number; exp: number; skill: number }
export interface HeadsSave {
  owned: Record<string, HeadsChar>; main: string; starter: number; best: number; week: string; weekBest: number;
  stats: Record<string, number>; sound: boolean; at: number;
}
const STAT_KEYS = ['games', 'total', 'longest', 'skills', 'fevers'];
const int = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || lo));

export function cleanHeadsSave(raw: unknown): HeadsSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const owned: Record<string, HeadsChar> = {};
  const src = (r.owned && typeof r.owned === 'object' ? r.owned : {}) as Record<string, Record<string, unknown>>;
  for (const [id, o] of Object.entries(src).slice(0, 60)) {
    const key = String(id).slice(0, 12);
    if (!key || !o || typeof o !== 'object') continue;
    owned[key] = { lv: int(o.lv, 1, 30), exp: int(o.exp, 0, 1e7), skill: int(o.skill, 1, 6) };
  }
  const st = (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Record<string, unknown>;
  const stats: Record<string, number> = {};
  for (const k of STAT_KEYS) stats[k] = int(st[k], 0, 1e12);
  const week = /^\d{4}-\d{2}-\d{2}$/.test(String(r.week || '')) ? String(r.week) : '';
  const main = String(r.main || '').slice(0, 12);
  return { owned, main: owned[main] ? main : '', starter: int(r.starter ?? 5, 0, 5), best: int(r.best, 0, 5e6), week,
    weekBest: int(r.weekBest, 0, 5e6), stats, sound: r.sound !== false, at: int(r.at, 0, 9e15) };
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
  let week = a.week, weekBest = a.weekBest;
  if (b.week && b.week === a.week) weekBest = Math.max(a.weekBest, b.weekBest);
  else if (b.week && b.week > a.week) { week = b.week; weekBest = b.weekBest; }
  const newer = b.at > a.at;
  let main = newer && owned[b.main] ? b.main : a.main;
  if (!owned[main]) main = Object.keys(owned)[0] || '';
  return { owned, main, starter: Math.min(a.starter, b.starter), best: Math.max(a.best, b.best), week, weekBest, stats,
    sound: newer ? b.sound : a.sound, at: Math.max(a.at, b.at) };
}
