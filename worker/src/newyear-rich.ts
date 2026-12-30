/** 年貨大亨（全公司同一張棋盤，慢慢玩）：規則在 newyear/rich-rules.js，和前台共用；這裡只管每個動作的進出與給前台看的資料。
 *  一季一份狀態，存 Durable Object storage，不進 JSON 快照。 */
import { beastAt, beastMoves, build, chestsAt, collect, cup, expire, fairAt, ferry, GOLD_ROLL, HOME_V, migrate, netOf, newState, nextRoll, owned, prizeOf, rankOf, refill, reward, roll, seasonAt, stock, store, tasksOf, trade, use, visit } from '../../newyear/rich-rules.js';

type Ev = Record<string, any>;
export type RichPlayer = { cash: number; pos: number; rolls: number; day: number; seq: number; last: Ev[] | null; can: boolean; guard: number; laps: number; toll: number; plays: number; today: number; news: Ev[]; bless: number; bag: string[]; act: Ev | null; claimed?: number; at?: number; task?: { d: number; c: Record<string, number>; got: number[]; z: number[] }; home?: { lv: number; v: number; biz?: Biz } };
type Biz = { m: number; c: number; v: number; at: number; end: number };
export type RichState = { season: string; pool: number; tiles: Array<{ o: string; lv: number; v: number; at: number; end: number; flag?: number; biz?: Biz } | null>; blocks: Record<string, { o: string; at: number }>; box?: { q: number; got: number[] }; players: Record<string, RichPlayer>; log: Ev[]; id: number };
export const richKey = (season: string) => `newyear-rich:${season}`;
export const RICH_OPS = ['open', 'roll', 'buy', 'claim', 'cup', 'ferry', 'store', 'use', 'stock', 'collect', 'build', 'reward'];

export type RichDone = { ok: boolean; error?: string; dirty: boolean; ev?: Ev[]; deal?: Ev; gold?: { target: number; ref: string }; prize?: number };
/** 做一個動作（直接改 state）。骰子一律用 rand 在伺服器擲。 */
export function richAct(state: RichState, me: string, op: string, payload: Record<string, unknown>, now: number, rand: () => number): RichDone {
  migrate(state);
  const season = seasonAt(now)!, over = now >= season.to, p0 = state.players[me], ref = (p: RichPlayer) => `rich:${state.season}:${p.day}`;
  if (op === 'claim') {
    const v = prizeOf(state, me, now); if (!v) return { ok: false, dirty: false, error: '目前沒有可以領的結算獎勵' };
    return { ok: true, dirty: false, prize: v };
  }
  if (over) return { ok: op === 'open', dirty: false, error: '這一季已經結算' };
  if (op === 'open') { const p = visit(state, me, now) as RichPlayer, seen = Number(payload.seen) || 0; p.news = p.news.filter(n => n.id > seen); return { ok: true, dirty: true }; }
  if (op === 'roll') {
    const seq = Number(payload.seq);
    // 送出後斷線再送同一次：回上一次的結果，不會多扣骰子
    if (p0 && seq === p0.seq && p0.last) return { ok: true, dirty: false, ev: p0.last };
    if (seq !== (p0?.seq ?? 0) + 1) return { ok: false, dirty: false, error: '別的裝置剛剛擲過了，已更新到最新' };
    const r = roll(state, me, now, rand, Number(payload.step) || 0) as { ok: boolean; error?: string; ev?: Ev[] }, p = state.players[me];
    return r.ok ? { ok: true, dirty: true, ev: r.ev, gold: { target: Math.min(10, p.today) * GOLD_ROLL, ref: ref(p) } } : { ok: false, dirty: true, error: r.error };
  }
  const id = String(payload.id || ''), i = Number(payload.i), cost = Number(payload.cost);
  const r = (op === 'cup' ? cup(state, me, now, rand, payload.go !== false, Number(payload.t)) : op === 'ferry' ? ferry(state, me, now, rand) : op === 'store' ? store(state, me, now, id, cost) : op === 'use' ? use(state, me, now, id, i) : op === 'stock' ? stock(state, me, now, i, Number(payload.m), cost, Number(payload.v)) : op === 'collect' ? collect(state, me, now, i) : op === 'build' ? build(state, me, now, i, cost) : op === 'reward' ? reward(state, me, now, rand, i) : trade(state, me, now, i, cost)) as { ok: boolean; error?: string; k?: string; id?: string; i?: number; cost?: number; v?: number; ev?: Ev[] };
  if (r.ok && r.ev) return { ok: true, dirty: true, ev: r.ev };
  return r.ok ? { ok: true, dirty: true, deal: { k: r.k, cost: r.cost, id: r.id, i: r.i, v: r.v } } : { ok: false, dirty: true, error: r.error };
}

/** 給前台的畫面資料；隱藏的同仁不列名 */
export function richView(state: RichState, me: string, hidden: string[], now: number) {
  const season = seasonAt(now)!, over = now >= season.to, skip = new Set(hidden), nm = (n: string) => skip.has(n) && n !== me ? '同事' : n, p = me ? state.players[me] : undefined;
  migrate(state); if (!over) { expire(state, now); if (p) refill(p, now); }
  const rank = (rankOf(state) as Array<{ n: string; net: number }>).filter(r => !skip.has(r.n));
  const clean = (e: Ev) => { const x = { ...e }; if (x.who) x.who = nm(x.who); if (x.o) x.o = nm(x.o); return x; };
  return {
    season: { id: season.id, end: season.to, trial: season.trial, over }, pool: state.pool, beast: beastAt(now), beastNext: beastMoves(now), fair: fairAt(now), chests: chestsAt(state, now),
    blocks: Object.entries(state.blocks).map(([i, b]) => ({ i: Number(i), o: nm(b.o) })),
    tiles: state.tiles.map(t => t && { o: nm(t.o), lv: t.lv, v: t.v, at: t.at, end: t.end, ...(t.flag && t.flag > now ? { flag: t.flag } : {}), ...(t.o === me ? { mine: true, ...(t.biz ? { biz: t.biz } : {}) } : {}) }),
    people: rank.map(r => ({ n: r.n, pos: state.players[r.n].pos })), log: state.log.slice(-15).map(clean),
    you: p ? { cash: p.cash, pos: p.pos, rolls: p.rolls, next: nextRoll(p as RichPlayer & { at: number }), tasks: tasksOf(me, p, now), home: p.home || { lv: 1, v: HOME_V }, seq: p.seq, can: p.can, guard: p.guard, bag: p.bag, act: p.act, toll: p.toll, laps: p.laps, net: netOf(state, me), place: rank.findIndex(r => r.n === me) + 1, news: p.news.map(clean), today: p.today, prize: prizeOf(state, me, now) } : null,
    rows: rank.map(r => { const q = state.players[r.n]; return { name: r.n, best: r.net, net: r.net, toll: q.toll, shops: owned(state, r.n).length, laps: q.laps, plays: q.plays }; })
  };
}
export const richNew = (now: number) => newState(seasonAt(now)!.id) as unknown as RichState;
