// 椅戰到底：登入帳號的養成存檔（職級年資、零件、熟練、收集、加班難度、戰績），跨裝置共用。
// 遊戲幣（coins）與還沒對帳的錢包批次（gold）不在這裡：它們是小遊戲共用錢包的鏡像，各裝置自己跟錢包對帳。
// 合併規則：只會增加的數值取較大值、收集取聯集；「目前裝備哪一張椅子／哪把槍」這類選擇看 at（最後修改時間）較新的那份。
// 這樣舊裝置帶著舊存檔連上來，也不會把雲端較高的進度蓋掉。
const ID = /^[a-z][a-zA-Z0-9]{0,15}$/;
const int = (v: unknown, max: number) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0;
const ids = (v: unknown, max = 40) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && ID.test(x)) as string[])].slice(0, max) : [];
const levels = (v: unknown, max: number) => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, 40)) { const l = int(n, max); if (ID.test(k) && l) out[k] = l; }
  return out;
};
const pick = (v: unknown, d: string) => typeof v === 'string' && ID.test(v) ? v : d;

export interface ChairSave {
  v: 2; at: number; earned: number; exp: number; best: number; wins: number; kills: number; runs: number; coopRuns: number;
  up: Record<string, number>; mast: Record<string, number>; weapons: string[]; skills: string[]; chairs: string[]; perks: string[];
  slots: number; equip: string[]; chair: string; weapon: string; skill: string; ot: number; otSel: number;
}

export function cleanChairSave(raw: unknown): ChairSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const weapons = ids(r.weapons), skills = ids(r.skills), chairs = ids(r.chairs), perks = ids(r.perks);
  if (!weapons.includes('stapler')) weapons.unshift('stapler');
  if (!skills.includes('spin')) skills.unshift('spin');
  if (!chairs.includes('std')) chairs.unshift('std');
  const slots = Math.max(1, int(r.slots, 9)), ot = int(r.ot, 99);
  return {
    v: 2, at: int(r.at, 1e15), earned: int(r.earned, 1e10), exp: int(r.exp, 1e9), best: int(r.best, 20), wins: int(r.wins, 1e6), kills: int(r.kills, 1e9), runs: int(r.runs, 1e6), coopRuns: int(r.coopRuns, 1e6),
    up: levels(r.up, 99), mast: levels(r.mast, 99), weapons, skills, chairs, perks, slots,
    equip: ids(r.equip, 9).filter(p => perks.includes(p)).slice(0, slots),
    chair: chairs.includes(r.chair) ? r.chair : 'std', weapon: weapons.includes(r.weapon) ? r.weapon : 'stapler', skill: skills.includes(r.skill) ? r.skill : 'spin',
    ot, otSel: Math.min(ot, int(r.otSel, 99)),
  };
}

/** 合併兩份存檔（順序不影響結果，只差在 at 相同時以 a 的選擇為準） */
export function mergeChairSave(a: ChairSave, b: ChairSave): ChairSave {
  const newer = b.at > a.at ? b : a;
  const max = (k: 'earned' | 'exp' | 'best' | 'wins' | 'kills' | 'runs' | 'coopRuns' | 'slots' | 'ot') => Math.max(a[k], b[k]);
  const lv = (x: Record<string, number>, y: Record<string, number>) => { const o = { ...x }; for (const [k, n] of Object.entries(y)) o[k] = Math.max(o[k] || 0, n); return o; };
  const union = (x: string[], y: string[]) => [...new Set([...x, ...y])];
  return cleanChairSave({
    v: 2, at: Math.max(a.at, b.at),
    earned: max('earned'), exp: max('exp'), best: max('best'), wins: max('wins'), kills: max('kills'), runs: max('runs'), coopRuns: max('coopRuns'), slots: max('slots'), ot: max('ot'),
    up: lv(a.up, b.up), mast: lv(a.mast, b.mast),
    weapons: union(a.weapons, b.weapons), skills: union(a.skills, b.skills), chairs: union(a.chairs, b.chairs), perks: union(a.perks, b.perks),
    equip: newer.equip, chair: newer.chair, weapon: newer.weapon, skill: newer.skill, otSel: newer.otSel,
  });
}
