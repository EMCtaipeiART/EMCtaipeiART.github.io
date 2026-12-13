// 跨局存檔（存在這台裝置）：職級年資、椅子、零件、武器熟練、Perk、加班難度。
// 遊戲幣（coins）是小遊戲共用錢包的鏡像：gold 記著還沒送上伺服器的這一批（見 assets/game-gold.js），由 game.js 同步。
import { FLOORS, CHAIR_UP, WEAPONS, CHAIR_SKILLS, PERKS, CHAIRS, CHARS, SLOTS, OT_MAX, MASTERY } from './config.js?v=6';

const clean = s => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12);
const get = k => { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
function handoff() {
  try { const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null'); if (h && h.name && Date.now() - Number(h.at) < 86400000) return h; } catch (e) {}
  return null;
}
export function whoAmI() {
  try { if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return ''; } catch (e) {}
  const h = handoff(); if (h) return clean(h.name);
  if (get('designRequestEditorToken')) return clean(get('designRequestEditorDisplayName') || get('designRequestEditorUser'));
  const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('as');
  if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return clean(q);
  return '';
}
/** 登入帳號對應的 3D 人物（和元宇宙一樣比對名字、帳號、信箱前綴）；沒有模型回傳 null（坐代班假人） */
export function modelFor(names) {
  const keys = Object.keys(CHARS);
  for (const v of names) { const k = String(v || '').trim().toLowerCase(); if (!k) continue; const hit = keys.find(n => n.toLowerCase() === k); if (hit) return hit; }
  return null;
}
export function myModel(who = whoAmI()) {
  if (!who) return null;
  const h = handoff();
  return modelFor([who, h?.user, String(h?.email || '').split('@')[0], get('designRequestEditorUser')]);
}

const n = (v, max) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0;
export const newSave = () => ({ v: 2, coins: 0, earned: 0, exp: 0, up: {}, mast: {}, weapons: ['stapler'], skills: ['spin'], chairs: ['std'], perks: [], slots: 1, equip: [], chair: 'std', weapon: 'stapler', skill: 'spin', ot: 0, otSel: 0, best: 0, wins: 0, kills: 0, runs: 0, coopRuns: 0, gold: null });
export function cleanSave(raw) {
  const s = newSave();
  if (!raw || typeof raw !== 'object') return s;
  s.coins = n(raw.coins, 1e9); s.earned = n(raw.earned, 1e10); s.exp = n(raw.exp, 1e9); s.best = n(raw.best, FLOORS.length); s.wins = n(raw.wins, 1e6); s.kills = n(raw.kills, 1e9); s.runs = n(raw.runs, 1e6); s.coopRuns = n(raw.coopRuns, 1e6);
  for (const k of Object.keys(CHAIR_UP)) { const l = n(raw.up?.[k], CHAIR_UP[k].max); if (l) s.up[k] = l; }
  for (const w of Object.keys(WEAPONS)) { const l = n(raw.mast?.[w], MASTERY.max); if (l) s.mast[w] = l; }
  for (const w of Array.isArray(raw.weapons) ? raw.weapons : []) if (WEAPONS[w] && !s.weapons.includes(w)) s.weapons.push(w);
  for (const k of Array.isArray(raw.skills) ? raw.skills : []) if (CHAIR_SKILLS[k] && !s.skills.includes(k)) s.skills.push(k);
  for (const k of Array.isArray(raw.chairs) ? raw.chairs : []) if (CHAIRS[k] && !s.chairs.includes(k)) s.chairs.push(k);
  for (const p of Array.isArray(raw.perks) ? raw.perks : []) if (PERKS[p] && !s.perks.includes(p)) s.perks.push(p);
  s.slots = Math.max(1, n(raw.slots, SLOTS.length));
  s.equip = (Array.isArray(raw.equip) ? raw.equip : []).filter((p, i, a) => s.perks.includes(p) && a.indexOf(p) === i).slice(0, s.slots);
  if (s.chairs.includes(raw.chair)) s.chair = raw.chair;
  if (s.weapons.includes(raw.weapon)) s.weapon = raw.weapon;
  if (s.skills.includes(raw.skill)) s.skill = raw.skill;
  s.ot = n(raw.ot, OT_MAX); s.otSel = Math.min(s.ot, n(raw.otSel, OT_MAX));
  const g = raw.gold;
  if (g && typeof g === 'object' && /^[a-z0-9]{6,24}$/.test(String(g.id))) s.gold = { id: String(g.id), earn: n(g.earn, 1e9), spend: n(g.spend, 1e9), shown: n(g.shown, 1e9), first: n(g.first, 1e9) };
  return s;
}

const safeStorage = () => { try { return globalThis.localStorage; } catch (e) { return null; } };
export function createStore(storage = safeStorage()) {
  const who = (typeof location !== 'undefined' && whoAmI()) || '_guest', KEY = 'emcChairSaveV1:' + who;
  let save; try { save = cleanSave(JSON.parse(storage?.getItem(KEY) || 'null')); } catch (e) { save = newSave(); }
  const write = () => { try { storage?.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  return {
    who, get: () => save,
    set(next) { save = cleanSave(next); write(); return save; },
    persist() { save = cleanSave(save); write(); return save; },   // 遊戲幣錢包直接改了 save 物件後存檔
  };
}
