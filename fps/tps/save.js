// 跨局存檔（只存這台裝置）：金幣、椅子升級、解鎖、Perk。和舊版槍戰的存檔分開。
import { CHAIR_UP, WEAPONS, CHAIR_SKILLS, PERKS, CHARS } from './config.js';

const clean = s => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12);
const get = k => { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
export function whoAmI() {
  try {
    if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return '';
    const h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
    if (h && h.name && Date.now() - Number(h.at) < 86400000) return clean(h.name);
  } catch (e) {}
  if (get('designRequestEditorToken')) return clean(get('designRequestEditorDisplayName') || get('designRequestEditorUser'));
  const q = new URLSearchParams(location.search).get('as');
  if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return clean(q);
  return '';
}

const n = (v, max) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0;
export const newSave = () => ({ v: 1, coins: 0, earned: 0, up: {}, weapons: ['stapler'], skills: ['spin'], perks: [], slots: 1, equip: [], char: 'Noise', weapon: 'stapler', skill: 'spin', best: 0, wins: 0, kills: 0, runs: 0 });
export function cleanSave(raw) {
  const s = newSave();
  if (!raw || typeof raw !== 'object') return s;
  s.coins = n(raw.coins, 1e9); s.earned = n(raw.earned, 1e10); s.best = n(raw.best, 3); s.wins = n(raw.wins, 1e6); s.kills = n(raw.kills, 1e9); s.runs = n(raw.runs, 1e6);
  for (const k of Object.keys(CHAIR_UP)) { const l = n(raw.up?.[k], CHAIR_UP[k].max); if (l) s.up[k] = l; }
  for (const w of Array.isArray(raw.weapons) ? raw.weapons : []) if (WEAPONS[w] && !s.weapons.includes(w)) s.weapons.push(w);
  for (const k of Array.isArray(raw.skills) ? raw.skills : []) if (CHAIR_SKILLS[k] && !s.skills.includes(k)) s.skills.push(k);
  for (const p of Array.isArray(raw.perks) ? raw.perks : []) if (PERKS[p] && !s.perks.includes(p)) s.perks.push(p);
  s.slots = Math.max(1, n(raw.slots, 2));
  s.equip = (Array.isArray(raw.equip) ? raw.equip : []).filter((p, i, a) => s.perks.includes(p) && a.indexOf(p) === i).slice(0, s.slots);
  if (CHARS[raw.char]) s.char = raw.char;
  if (s.weapons.includes(raw.weapon)) s.weapon = raw.weapon;
  if (s.skills.includes(raw.skill)) s.skill = raw.skill;
  return s;
}

const safeStorage = () => { try { return globalThis.localStorage; } catch (e) { return null; } };
export function createStore(storage = safeStorage()) {
  const who = (typeof location !== 'undefined' && whoAmI()) || '_guest', KEY = 'emcChairSaveV1:' + who;
  let save; try { save = cleanSave(JSON.parse(storage?.getItem(KEY) || 'null')); } catch (e) { save = newSave(); }
  return {
    who, get: () => save,
    set(next) { save = cleanSave(next); try { storage?.setItem(KEY, JSON.stringify(save)); } catch (e) {} return save; },
  };
}
