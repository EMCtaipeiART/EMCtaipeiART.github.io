// 年貨大亨：模擬 25 個人玩完正式季，看身家分布、店面易主、有沒有人被踢出局；也檢查錢不會變負或變成小數
import assert from 'node:assert'; import * as R from './rich-rules.js';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const S = R.SEASONS[1], fmt = n => Math.round(n).toLocaleString('en-US');
/** 誰幾點來：0 一天三次、1 整天每小時都來、2 保守但一天三次、3 晚一週加入、4 偶爾來一次 */
const COME = [s => s % 4 === 0, () => true, s => s % 4 === 0, s => s === 3 || s === 8, (s, i) => s === i % 9];
/** 顧店：收錢、照下次多久會來選賣法、領任務、有閒錢就叫工班 */
function care(s, me, now, r, k, stat) {
  const a = R.collect(s, me, now, -1); if (a.ok) stat.care += a.cost;
  for (const i of [...R.owned(s, me), R.HOME]) { if (!R.shopOf(s, me, i).biz) { const m = [1, 0, 1, 2, 2][k], b = R.batch(s, me, i, m, now); if (R.stock(s, me, now, i, m, b.c, b.v).ok) { stat.care -= b.c; stat.cares++; } } const q = R.crew(s, me, i); if (q && k !== 2 && s.players[me].cash > q.cost * 3 && r() < .5 && R.build(s, me, now, i, q.cost).ok) stat.crew++; }
  for (let j = 0; j < 3; j++) if (R.reward(s, me, now, r, j).ok) stat.tasks++;
}
function season(seed, people = 25) {
  const r = rng(seed), s = R.newState(S.id), days = Math.round((S.to - S.from) / 86400000), kind = i => i % 5, stat = { take: 0, up: 0, buy: 0, toll: 0, tolls: 0, rolls: 0, dull: 0, pool: 0, cups: 0, cupWin: 0, ferry: 0, chest: 0, stop: 0, items: 0, care: 0, cares: 0, tasks: 0, crew: 0, salary: 0 };
  for (let d = 0; d < days; d++) for (let slot = 0; slot < 9; slot++) for (let i = 0; i < people; i++) {
    const k = kind(i), now = S.from + d * 86400000 + (9 + slot) * 3600000 + i * 60000, me = 'p' + i; if (now >= S.to || !COME[k](slot, i) || (k === 4 && r() < .6) || (k === 3 && d < 6)) continue; R.visit(s, me, now); care(s, me, now, r, k, stat);
    for (let g = 0; g < 14 && s.players[me].rolls > 0; g++) {
      const P0 = s.players[me]; assert(P0.rolls >= 0); if (P0.bag.includes('block') && r() < .5) { const own = R.owned(s, me)[0]; if (own >= 0) R.use(s, me, now, 'block', own); } if (P0.bag.includes('flag')) for (const o of R.owned(s, me)) if (R.use(s, me, now, 'flag', o).ok) { stat.items++; break; }
      const q = R.roll(s, me, now + g * 1000, r, P0.bag.includes('pick') ? 1 + Math.floor(r() * 6) : 0); assert(q.ok); for (const e of q.ev) { if (e.k === 'salary') stat.salary += e.v; if (e.k === 'chest') stat.chest++; if (e.k === 'stop') stat.stop++; }
      const A = s.players[me].act; if (A?.k === 'cup') { stat.cups++; const c = s.players[me].cash; for (let t = 1; !A.end; t++) R.cup(s, me, now, r, A.n < 3, t > 1 && A.n >= 3 ? A.t : A.t + 1); stat.cupWin += s.players[me].cash - c; } else if (A?.k === 'ferry' && r() < .5) { stat.ferry += R.ferry(s, me, now, r).ok; } else if (A?.k === 'store') { const id = Object.keys(R.ITEMS)[Math.floor(r() * 4)]; R.store(s, me, now, id, Math.max(10, Math.round(R.ITEMS[id].c * R.priceAt(s, now) / 10) * 10)); } stat.rolls++; const p = s.players[me], o = R.deal(s, me, p.pos, now), toll = q.ev.find(e => e.k === 'toll'); if (toll) { stat.toll += toll.v; stat.tolls++; } if (q.ev.find(e => e.k === 'pool')) stat.pool++; let did = false;
      if (p.can && o && !['safe', 'full'].includes(o.k) && p.cash >= o.cost && (k !== 2 || p.cash > o.cost * 3)) { const b = R.trade(s, me, now, p.pos, o.cost); assert(b.ok, b.error); stat[o.k]++; did = true; }
      if (!did && q.ev.length === 1) stat.dull++; for (const n in s.players) assert(Number.isInteger(s.players[n].cash) && s.players[n].cash >= 0, '現金'); assert(s.players[me].rolls <= 25);
    }
    care(s, me, now + 60000, r, k, stat);
  }
  const rank = R.rankOf(s), by = k => rank.filter(x => kind(+x.n.slice(1)) === k); return { s, rank, stat, by, days };
}
for (const [seed, n] of [[1, 25], [2, 25], [3, 8], [4, 45]]) { const t = season(seed, n), a = t.rank, avg = k => { const q = t.by(k); return q.length ? fmt(q.reduce((x, y) => x + y.net, 0) / q.length) : '-'; };
  console.log(`${n} 人 ${t.days} 天：第一 ${fmt(a[0].net)}、中位 ${fmt(a[a.length >> 1].net)}、最後 ${fmt(a.at(-1).net)}｜保守 ${avg(2)}、晚一週來 ${avg(3)}、偶爾玩 ${avg(4)}、一天三次 ${avg(0)}、整天掛著 ${avg(1)}｜擲 ${t.stat.rolls}、開店 ${t.stat.buy}、擴建 ${t.stat.up}、頂讓 ${t.stat.take}、過路費 ${t.stat.tolls} 次平均 ${fmt(t.stat.toll / t.stat.tolls)}、聚寶盆 ${t.stat.pool}、寶箱 ${t.stat.chest}、路障 ${t.stat.stop}、插旗 ${t.stat.items}、渡船 ${t.stat.ferry}、擲筊 ${t.stat.cups} 次平均 ${fmt(t.stat.cupWin / t.stat.cups)}、沒事發生 ${(t.stat.dull / t.stat.rolls * 100).toFixed(0)}%、顧店 ${t.stat.cares} 批淨賺 ${fmt(t.stat.care)}、街口獎金共 ${fmt(t.stat.salary)}、工班 ${t.stat.crew}、任務 ${t.stat.tasks}｜店價 ${fmt(Math.min(...t.s.tiles.filter(Boolean).map(x => x.v)))}～${fmt(Math.max(...t.s.tiles.filter(Boolean).map(x => x.v)))}、有店的人 ${new Set(t.s.tiles.filter(Boolean).map(x => x.o)).size}、資料 ${(JSON.stringify(t.s).length / 1024).toFixed(0)}KB`); }
{ // 規則細節
  const s = R.newState('2027'), now = S.from + 5 * 3600000; R.visit(s, '甲', now); R.visit(s, '乙', now); const p = s.players['甲']; p.pos = 1; p.can = true;
  assert.equal(R.trade(s, '甲', now, 1, 999).ok, false); assert(R.trade(s, '甲', now, 1, 600).ok); assert.equal(R.trade(s, '甲', now, 1, 300).ok, false, '一次只能買一次');
  const q = s.players['乙']; q.pos = 1; q.can = true; assert.equal(R.deal(s, '乙', 1, now).k, 'safe'); const later = now + R.SAFE; assert(R.trade(s, '乙', later, 1, 780).ok); assert.equal(s.tiles[1].o, '乙'); assert.equal(p.cash, 8000 - 600 + 780); assert.equal(s.tiles[1].v, 600); R.expire(s, later + R.LEASE); assert.equal(s.tiles[1], null, '租約到期'); assert.equal(s.players['乙'].cash, 8000 - 780 + 600); assert.equal(p.news.at(-1).k, 'take');
  q.rolls = 0; assert.equal(R.roll(s, '乙', later, () => .5).ok, false); R.visit(s, '乙', now + 86400000 * 4); assert.equal(q.rolls, R.KEEP); assert.equal(R.prizeOf(s, '乙', S.to + 1), 0); q.plays = 10; assert.equal(R.prizeOf(s, '乙', S.to + 1) > 0, true); assert.equal(R.prizeOf(s, '乙', S.to - 1), 0);
  // 每小時補一顆，補滿就停；零頭留到下一次
  q.rolls = 0; q.at = now; const H = 3600000; R.refill(q, now + 2.5 * H); assert.equal(q.rolls, 2); assert.equal(R.nextRoll(q), now + 3 * H); R.refill(q, now + 3 * H); assert.equal(q.rolls, 3); R.refill(q, now + 99 * H); assert.equal(q.rolls, R.KEEP); assert.equal(R.nextRoll(q), 0);
  // 顧店：進貨、沒賣完不能收、客人上門提早賣完、被頂走退本錢、擴建貴兩成
  { const s = R.newState('2027'); for (const n of ['甲', '乙']) R.visit(s, n, now); const p = s.players['甲'], q = s.players['乙']; s.tiles[1] = { o: '甲', lv: 1, v: 1000, at: now - R.SAFE, end: now + R.LEASE }; const b = R.batch(s, '甲', 1, 2, now), net = R.netOf(s, '甲');
    assert.equal(R.stock(s, '乙', now, 1, 2, b.c, b.v).ok, false); assert.equal(R.stock(s, '甲', now, 1, 2, b.c, b.v + 10).ok, false); assert(R.stock(s, '甲', now, 1, 2, b.c, b.v).ok); assert.equal(R.netOf(s, '甲'), net, '進貨不影響身家'); assert.equal(R.stock(s, '甲', now, 1, 2, b.c, b.v).ok, false); assert.equal(R.collect(s, '甲', now, 1).ok, false);
    q.pos = 0; q.bag = ['pick']; R.roll(s, '乙', now, () => .5, 1); assert.equal(s.tiles[1].biz.end, now, '客人買光'); const c = p.cash; assert.equal(R.collect(s, '甲', now, -1).cost, b.v); assert.equal(p.cash, c + b.v); assert.equal(R.collect(s, '甲', now, 1).ok, false);
    assert.deepEqual(R.crew(s, '甲', 1), { cost: 600, v: 1500 }); assert(R.build(s, '甲', now, 1, 600).ok); assert.equal(s.tiles[1].lv, 2); const b2 = R.batch(s, '甲', 1, 0, now); R.stock(s, '甲', now, 1, 0, b2.c, b2.v); const c2 = p.cash, d = R.deal(s, '乙', 1, now); q.cash = 9e4; q.can = true; assert(R.trade(s, '乙', now, 1, d.cost).ok); assert.equal(p.cash, c2 + d.cost + b2.c); assert.equal(s.tiles[1].biz, undefined);
    { const h = R.batch(s, '甲', R.HOME, 0, now); assert(R.stock(s, '甲', now, R.HOME, 0, h.c, h.v).ok); assert.equal(R.collect(s, '甲', now + H, -1).cost, h.v); const c = p.cash; assert(R.build(s, '甲', now, R.HOME, 1200).ok); assert.equal(p.cash, c - 1200); assert.equal(p.home.v, 3200); assert.equal(R.stock(s, '甲', now, 49, 0, 1, 1).ok, false); }
    const T = R.tasksOf('甲', p, now); assert.equal(T.length, 3); p.task = { d: p.day, c: Object.fromEntries(T.map(t => [t.k, 9])), got: [], z: [] }; const n = p.rolls; for (const j of [0, 1, 2]) assert(R.reward(s, '甲', now, () => .5, j).ok); assert.equal(R.reward(s, '甲', now, () => .5, 1).ok, false); assert.equal(p.rolls, n + 3); assert.equal(R.tasksOf('甲', p, now + 86400000)[0].got, false); assert.equal(R.reward(s, '甲', now, () => .5, 3).ok, false); assert.equal(R.reward(s, '甲', now, () => .5, NaN).ok, false); }
  { for (let h = 0; h < 400; h += 4) { const l = [0, 1, 2, 3, 4, 5].map(g => R.heatAt(g, now + h * H)); assert.equal(l.filter(x => x > 1).length, 2); assert.equal(l.filter(x => x < 1).length, 2); } }
  assert.equal(R.seasonAt(Date.UTC(2027, 0, 10)).id, 'trial'); assert.equal(R.seasonAt(Date.UTC(2027, 0, 20)).id, '2027');
}
console.log('ok');
