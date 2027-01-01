// 走春牧羊・據點：景點可以佔領，留羊守著；同事走到現場，用自己的羊一路一路對決搶下來。
// 前台和 Worker 共用；勝負只由雲端決定。state = { 景點編號: { g: [組 | null] } }，組 = { n: 誰, t: [[品種, 幾隻]], at, safe, text, rec }
import * as R from './herd-rules.js?v=68';
/** @typedef {Record<string, { g: Array<null | { n: string, t: Array<[string, number]>, at: number, safe: number, text: string, rec: string }> }>} WarState */
const H = R.HOUR;
export const WAR = { hold: 3, tries: 5, again: 2 * H, safe: 12 * H, stay: 72 * H, near: 420, reach: 900, edge: 1.25, home: 1.05, curve: 8, hide: 2 };
export const SIZES = {
  s: { n: '小據點', groups: 1, lanes: 3, text: 15, rec: 0, gift: '年糕 1 份' },
  m: { n: '中據點', groups: 1, lanes: 5, text: 15, rec: 30, gift: '毛球 1 顆' },
  l: { n: '大據點', groups: 3, lanes: 5, text: 20, rec: 0, gift: '稀有毛球 1 顆' }
};
/** 開放哪些景點當據點（景點編號就是 herd-map 的 SPOTS 順序） */
export const POINTS = Object.fromEntries([...[234, 235, 239, 236].map(i => [i, 'l']), ...[0, 1, 2, 3, 4, 6, 226, 227].map(i => [i, 'm']), ...[139, 105, 106, 103, 38, 66, 172, 26, 157, 152, 28, 39, 20, 224, 21, 32].map(i => [i, 's'])]);
export const sizeOf = i => SIZES[POINTS[i]] || null;

const live = (q, now) => (q && now - q.at < WAR.stay ? q : null);
/** 這個據點現在每一組是誰守的（守滿 3 天的羊已經回家） */
export const groupsAt = (state, i, now) => Array.from({ length: sizeOf(i)?.groups || 0 }, (_, k) => live(state?.[i]?.g?.[k], now));
export const heldBy = (state, me, now) => Object.keys(POINTS).map(Number).filter(i => groupsAt(state, i, now).some(q => q?.n === me));
/** 這個人留在據點上的羊（這些不在身邊） */
export function guardOf(state, me, now) { const o = {}; for (const i of Object.keys(POINTS)) for (const q of groupsAt(state, Number(i), now)) if (q?.n === me) for (const [k] of q.t) if (k) o[k] = (o[k] || 0) + 1; return o; }
/** 在家、可以派出去的羊 */
export function atHome(p) { const away = R.awayOf(p), o = {}; for (const k of R.KINDS) { const n = (p.sheep[k] || 0) - (away[k] || 0); if (n > 0) o[k] = n; } return o; }

/** 一隻羊的戰力：四項能力加起來（星級看同一種養幾隻） */
export const powerOf = (k, n = 1) => R.statsOf(k, n).reduce((a, b) => a + b, 0);
export const edgeOf = (a, d) => (R.BEATS[R.BREEDS[a].type] === R.BREEDS[d].type ? WAR.edge : R.BEATS[R.BREEDS[d].type] === R.BREEDS[a].type ? 1 / WAR.edge : 1);
/** 一路的勝率：a、d 是 [品種, 幾隻]；守方有一點主場優勢 */
export function odds(a, d) { if (!a?.[0]) return 0; const x = (powerOf(...a) * edgeOf(a[0], d[0])) ** WAR.curve, y = (powerOf(...d) * WAR.home) ** WAR.curve; return x / (x + y); }
/** 贏過半數路的機率 */
export function chance(l) { let w = [1]; for (const p of l) { const next = Array(w.length + 1).fill(0); w.forEach((v, i) => { next[i] += v * (1 - p); next[i + 1] += v * p; }); w = next; } return w.reduce((a, v, i) => a + (i > l.length / 2 ? v : 0), 0); }
/** 幫忙挑羊：一路一路挑贏面最大的；沒有守方就挑最強的 */
export function suggest(p, foe, lanes) {
  const left = atHome(p), total = { ...left }, out = [];
  for (let i = 0; i < lanes; i++) {
    const d = foe?.[i], score = k => (d?.[0] ? odds([k, total[k]], d) : powerOf(k, total[k]));
    const best = Object.keys(left).filter(k => left[k] > 0).sort((a, b) => score(b) - score(a))[0]; if (!best) break; left[best]--; out.push(best);
  }
  return out;
}

const dayMark = (p, now) => { const d = R.dayOf(now); if (p.war?.d !== d) p.war = { d, n: 0, last: {}, paid: p.war?.paid || {} }; return p.war; };
export const triesLeft = (p, now) => WAR.tries - (p.war?.d === R.dayOf(now) ? p.war.n : 0);
const words = (s, max) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');

/** 檢查隊伍：數量剛好、家裡有、至少留一隻陪自己 */
function team(p, t, lanes) {
  if (!Array.isArray(t) || t.length !== lanes) return { error: `要派 ${lanes} 隻羊` };
  const home = atHome(p), use = {}; for (const k of t) { if (!Object.hasOwn(home, k)) return { error: '家裡沒有這種羊' }; use[k] = (use[k] || 0) + 1; if (use[k] > home[k]) return { error: '這種羊不夠' }; }
  if (Object.values(home).reduce((a, b) => a + b, 0) <= lanes) return { error: '至少要留一隻羊陪你' };
  return { t: t.map(k => [k, p.sheep[k]]) };
}

/**
 * 一個據點動作。會改 p（玩家）和 state（大家的據點）。
 * a = { do: 'hold' | 'fight' | 'say' | 'leave', i, g, t, text, rec }
 */
export function warAct(p, state, me, a, now, { area = R.AREAS.length - 1, rnd = Math.random } = {}) {
  const i = Number(a?.i), size = sizeOf(i), at = R.World.place(i, 0); if (!me || !size || !at) return { error: '這裡不是據點' };
  const groups = groupsAt(state, i, now), g = Number(a.g) || 0; if (!(g >= 0 && g < size.groups) || !Number.isInteger(g)) return { error: '沒有這一組' };
  const q = groups[g], mine = groups.findIndex(v => v?.n === me), save = () => { state[i] = { g: groups }; p.guard = guardOf(state, me, now); };
  if (a.do === 'say' || a.do === 'leave') {
    if (q?.n !== me) return { error: '這一組不是你在守' };
    if (a.do === 'leave') groups[g] = null; else { q.text = words(a.text, size.text); q.rec = words(a.rec, size.rec); }
    save(); return { done: a.do };
  }
  if (a.do !== 'hold' && a.do !== 'fight') return { error: '不認得的動作' };
  if (!R.clear(at.x, at.y, area, 120)) return { error: '這一區還沒開放' };
  if (Math.hypot(p.x - at.x, p.y - at.y) > WAR.reach) return { error: '要走到據點旁邊' };
  if (mine >= 0) return { error: '你在這個據點已經有一組羊了' };
  if (heldBy(state, me, now).length >= WAR.hold) return { error: `最多同時守 ${WAR.hold} 處，先撤回一處` };
  if (a.do === 'hold' && q) return { error: '有人守著了，要挑戰才能拿下' };
  if (a.do === 'fight' && !q) return { error: '這一組沒有人守，直接佔領就好' };
  const made = team(p, a.t, size.lanes); if (made.error) return made;
  const mark = { n: me, t: made.t, at: now, safe: 0, text: '', rec: '' };
  if (a.do === 'hold') { groups[g] = mark; save(); return { done: 'hold', size: POINTS[i] }; }
  if (now < q.safe) return { error: '剛被拿下，還在保護中' };
  const day = dayMark(p, now); if (day.n >= WAR.tries) return { error: `今天挑戰滿 ${WAR.tries} 次了` };
  if (now - (day.last[i] || 0) < WAR.again) return { error: '這個據點剛打過，2 小時後再來' };
  day.n++; day.last[i] = now;
  const lanes = made.t.map((s, n) => rnd() < odds(s, q.t[n])), win = lanes.filter(Boolean).length > size.lanes / 2;
  if (win) { groups[g] = { ...mark, safe: now + WAR.safe }; save(); }
  return { done: 'fight', win, lanes, from: q.n, size: POINTS[i], foe: q.t.map(s => s[0]), mine: made.t.map(s => s[0]) };
}

/** 隔天領守點獎勵：昨天以前就守著的才算，每處每天一次。回傳這次領到的 */
export function settle(p, state, me, now, rnd = Math.random) {
  const midnight = R.dayOf(now) * 24 * H - 8 * H, out = [];
  for (const i of heldBy(state, me, now)) {
    if (!groupsAt(state, i, now).some(q => q?.n === me && q.at < midnight)) continue;
    const day = dayMark(p, now); if (day.paid[i] === day.d) continue;
    const size = POINTS[i]; let b = '';
    if (size === 's') p.cake = (p.cake || 0) + 1;
    else { const l = R.POOL.filter(k => (size === 'l' ? R.BREEDS[k].tier === 2 : R.BREEDS[k].tier < 2) && R.roomFor(p, k)); if (!l.length) continue; b = l[rnd() * l.length | 0]; p.bag[b] = (p.bag[b] || 0) + 1; }
    day.paid[i] = day.d; out.push({ i, b });
  }
  return out;
}

/** 給某個人看的版本：大據點的守方每組只露 3 隻 */
export function view(state, me, now) {
  const o = {};
  for (const key of Object.keys(POINTS)) {
    const i = Number(key), l = groupsAt(state, i, now); if (!l.some(Boolean)) continue;
    o[i] = l.map(q => q && { n: q.n, at: q.at, safe: q.safe, text: q.text, rec: q.rec, t: q.t.map((s, n) => (POINTS[i] === 'l' && q.n !== me && n >= q.t.length - WAR.hide ? ['', 0] : s)) });
  }
  return o;
}
