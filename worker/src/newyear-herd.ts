/** 走春牧羊：規則在 newyear/herd-rules.js，和前台共用；這裡把前台送來的「走了多遠、做了哪些事、種了哪些花」重做一次並擋住不合理的數字。
 *  每人一份進度、每 2048 見方的土地一份花（全公司共用），都存 Durable Object storage，不進 JSON 快照。 */
import { act, newHerd, regionOk, SPEED, stride, sowInto } from '../../newyear/herd-rules.js';
import { open } from '../../newyear/herd-map.js';

type Pot = { b: string; w: number; at: number; need: number } | null;
export type Herd = { v: number; seq: number; at: number; x: number; y: number; walk: number; blooms: number; pulled: number; got: string[]; bag: Record<string, number>; pots: Pot[]; sheep: Record<string, number>; out: Record<string, number> | null; seen: string[] };
export type HerdLand = { c: Record<string, string>; who: Record<string, number> };
export const herdKey = (name: string) => `newyear-herd:p:${name}`, landKey = (region: string) => `newyear-herd:land:${region}`;
export const herdNew = (now: number) => newHerd(now) as unknown as Herd;
/** 前台要看或要種的區；格式不對、在海上的丟掉，一次最多 12 區 */
export const herdRegions = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : Object.keys((v as object) || {})).map(String))].filter(regionOk).slice(0, 12);

/** 同步一次。回傳哪些區的花有變、結果是不是這次才算的 */
export function herdSync(p: Herd, me: string, payload: Record<string, unknown>, lands: Record<string, HerdLand>, now: number): { ok: boolean; dirty: boolean; error?: string; changed: string[] } {
  const seq = Number(payload.seq), changed: string[] = [];
  if (seq === p.seq) return { ok: true, dirty: false, changed };                                  // 斷線重送：上次已經算過
  if (seq !== p.seq + 1) return { ok: false, dirty: false, error: '別的裝置剛剛玩過，已更新到最新', changed };
  // 走路最快就是 SPEED；離線太久只認 3 分鐘份，免得一次灌一大段
  const walk = Math.max(0, Math.min(Number(payload.walk) || 0, Math.min(180000, now - p.at) / 1000 * SPEED * 1.15 + 400)), x = Math.round(Number(payload.x)), y = Math.round(Number(payload.y));
  p.seq = seq; stride(p, walk); p.at = now;
  if (Number.isFinite(x) && Number.isFinite(y) && open(x, y) && Math.hypot(x - p.x, y - p.y) <= walk * 1.3 + 400) { p.x = x; p.y = y; }
  let error = '';
  for (const a of (Array.isArray(payload.acts) ? payload.acts : []).slice(0, 40) as Array<Record<string, unknown>>) {
    if (a?.k === 'pick') { const [i, j] = String(a.id).split(','); if (Math.hypot((Number(i) + .5) * 820 - p.x, (Number(j) + .5) * 820 - p.y) > walk * 1.3 + 1700) { error ||= '毛球太遠了'; continue; } }
    const r = act(p, a, now) as { error?: string }; if (r.error) error ||= r.error;
  }
  let left = Math.min(900, 30 + Math.round(walk * .5)); const sown = (payload.sown || {}) as Record<string, Record<string, string>>;
  for (const k of herdRegions(sown)) { const [i, j] = k.split(',').map(Number); if (Math.hypot((i + .5) * 2048 - p.x, (j + .5) * 2048 - p.y) > walk * 1.3 + 3400) continue; const l = (lands[k] ||= { c: {}, who: {} }), n = sowInto(l.c, k, sown[k] || {}, left) as number; if (n) { left -= n; p.blooms += n; l.who[me] = (l.who[me] || 0) + n; changed.push(k); } }
  return { ok: true, dirty: true, changed, ...(error ? { error } : {}) };
}
