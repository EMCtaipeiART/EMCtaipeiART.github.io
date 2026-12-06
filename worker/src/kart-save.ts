// 辦公椅甩尾王（原辦公椅大亂鬥）：登入帳號的存檔（金幣、改裝、塗裝、戰績），跨裝置共用。
// 衝突規則：版本號 v 大的那份為準（每次存檔 +1）；數值一律夾在合理範圍內，避免亂填。
export const KART_UP = ['spd', 'acc', 'grip', 'ram', 'arm'] as const;
export const KART_ITEMS = ['coffee', 'stapler', 'bubble', 'clip', 'bomb', 'bowl', 'mega'] as const;
export const KART_CHAIRS = ['mesh', 'race', 'shell', 'folding', 'stool', 'ball', 'wood', 'sofa', 'massage', 'rocket', 'throne'] as const;
export const KART_STAGES = 12;
const BASIC_CHAIRS = 1;   // 新手只送第一張（網背主管椅）；2026-12-06 前已拿到的電競椅、圓背椅仍在存檔的 chairs 裡
export const KART_SKINS = ['def', 'mint', 'sakura', 'violet', 'ink', 'flame', 'gold', 'copper', 'silver', 'rosegold', 'neon', 'neonpink', 'neonblue', 'magenta'] as const;   // 要和 kart/index.html 的 SKINS 一致，否則雲端存檔會丟掉沒列到的顏色
const int = (v: unknown, lo: number, hi: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };

export interface KartSave {
  v: number; who: string; coins: number; up: Record<string, number>; stock: Record<string, number>; start: string; skins: string[]; skin: string; chairs: string[]; chair: string; uv: number; stars: Record<string, number>;
  st: { races: number; wins: number; hits: number; earned: number; best: number; drift: number }; m: { d: string; p: Record<string, number>; done: Record<string, number> }; dw: string;
  hist: { t: number; rank: number; pts: number; drift?: number; hits: number; prize: number; diff: number; laps: number }[];
  gold?: { id: string; earn: number; spend: number; shown: number; first: number };   // 和遊戲幣錢包對帳用
}

export function cleanKartSave(raw: unknown): KartSave {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const up: Record<string, number> = {}, stock: Record<string, number> = {};
  const old = r.uv !== 2;   // 舊版改裝最高 5 級，換算成新版（最高 20 級）要乘 3
  for (const k of KART_UP) up[k] = old ? int(r.up?.[k], 0, 5) * 3 : int(r.up?.[k], 0, 20);
  const stars: Record<string, number> = {};
  for (let i = 1; i <= KART_STAGES; i++) { const n = int(r.stars?.['s' + i], 0, 3); if (n) stars['s' + i] = n; }
  for (const k of KART_ITEMS) stock[k] = int(r.stock?.[k], 0, 99);
  const skins = Array.isArray(r.skins) ? [...new Set<string>(r.skins.filter((s: unknown) => (KART_SKINS as readonly string[]).includes(String(s))).map(String))] : [];
  if (!skins.includes('def')) skins.unshift('def');
  const chairs = [...new Set<string>([...KART_CHAIRS.slice(0, BASIC_CHAIRS), ...(Array.isArray(r.chairs) ? r.chairs.map(String).filter((c: string) => (KART_CHAIRS as readonly string[]).includes(c)) : [])])];
  const day = (s: unknown) => (/^\d{4}-\d{1,2}-\d{1,2}$/.test(String(s)) ? String(s) : '');
  const prog: Record<string, number> = {}, done: Record<string, number> = {};
  for (const k of ['dsum', 'race3', 'pod2', 'x5', 'wall', 'win1']) { prog[k] = int(r.m?.p?.[k], 0, 9_999_999); if (r.m?.done?.[k]) done[k] = 1; }
  const hist = (Array.isArray(r.hist) ? r.hist : []).slice(0, 30).map((h: any) => ({ t: int(h?.t, 0, 4e12), rank: int(h?.rank, 1, 8), pts: int(h?.pts, 0, 9_999_999), ...(h?.drift != null ? { drift: int(h.drift, 0, 9_999_999) } : {}), hits: int(h?.hits, 0, 99), prize: int(h?.prize, 0, 5000), diff: int(h?.diff, 0, 2), laps: int(h?.laps, 1, 9) }));
  return {
    uv: 2, stars, v: int(r.v, 0, 1e9), who: String(r.who ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 12), coins: int(r.coins, 0, 1e8), up, stock, start: (KART_ITEMS as readonly string[]).includes(String(r.start)) ? String(r.start) : '',
    skins, skin: skins.includes(String(r.skin)) ? String(r.skin) : 'def', chairs, chair: chairs.includes(String(r.chair)) ? String(r.chair) : 'mesh',
    st: { races: int(r.st?.races, 0, 1e6), wins: int(r.st?.wins, 0, 1e6), hits: int(r.st?.hits, 0, 1e7), earned: int(r.st?.earned, 0, 1e8), best: int(r.st?.best, 0, 9_999_999), drift: int(r.st?.drift, 0, 1e10) },
    m: { d: day(r.m?.d), p: prog, done }, dw: day(r.dw), hist,
    ...(typeof r.gold?.id === 'string' && /^[a-z0-9]{6,24}$/.test(r.gold.id) ? { gold: { id: String(r.gold.id), earn: int(r.gold.earn, 0, 1e8), spend: int(r.gold.spend, 0, 1e8), shown: int(r.gold.shown, 0, 1e8), first: int(r.gold.first, 0, 1e8) } } : {}),   // 沒有 gold 時不能用 String()："undefined" 也會通過格式檢查
  };
}

/** 與前端 powerOf 同一條公式 */
export function kartPower(s: KartSave): number {
  const up = KART_UP.reduce((a, k) => a + s.up[k], 0);
  const stars = Object.values(s.stars).reduce((a, n) => a + n, 0);
  return 100 + up * 20 + stars * 30 + s.st.wins * 8 + Math.floor(s.st.drift / 20000) + Math.max(0, s.skins.length - 1) * 10 + Math.max(0, s.chairs.length - BASIC_CHAIRS) * 20;
}
