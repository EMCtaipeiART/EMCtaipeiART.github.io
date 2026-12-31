import { describe, expect, it } from 'vitest';
import { herdBuy, herdCount, herdFade, herdFolkFor, herdPost, herdGreet, herdMark, herdNew, herdPass, herdRegions, herdRide, herdSync, herdTrail, type HerdFolk, type HerdLand } from '../src/newyear-herd';
import { World } from '../../newyear/herd-rules.js';
const { START } = World;
import CITY from '../../newyear/city/all.js';
import { plan } from '../../newyear/herd-nav.js';
import { BREEDS, KINDS, unpack, untally } from '../../newyear/herd-breeds.js';
import { balls, passEnd, CARDS, CARGO, cardAt, cargo, FIRST_TRIP, FIELD, fieldInfo, FIELDLIST, YARD, indexOf, regionOf, slotAt, CELL, STOPS, exitOf, bloomsIn, hourOf, BLOOM_FROM } from '../../newyear/herd-rules.js';

const T0 = Date.UTC(2027, 0, 20, 2);
describe('年貨大街：走春牧羊', () => {
  it('散步紀錄：公尺數照時間設上限，走到目標能領，同事看得到累積', () => {
    const p = herdNew(T0), folk: HerdFolk = {}; const r = herdSync(p, '甲', { seq: 1, walk: 0, real: 620, acts: [{ k: 'goal', i: 0 }, { k: 'goal', i: 1 }] }, {}, T0 + 600000); expect(p.foot).toMatchObject({ m: 620, a: 620, got: [0] }); expect(p.cake).toBe(1); expect(r.error).toBeTruthy();
    herdSync(p, '甲', { seq: 2, walk: 0, real: 1e9 }, {}, T0 + 610000); expect(p.foot!.a).toBeLessThan(600 * 2.3 + 60);
    const q = herdNew(T0); herdSync(q, '乙', { seq: 1, walk: 0 }, {}, T0 + 300000); herdSync(q, '乙', { seq: 2, walk: 0, real: 320, away: 38400 }, {}, T0 + 301000); expect(q.foot!.a).toBe(320); expect(q.walk).toBe(38400); herdMark(folk, '甲', p, T0); expect(folk['甲'].k![2]).toBe(Math.round(p.foot!.a));
  });
  it('真實走路：沒走到的路也讓花盆長大，超過走路速度的部分不算', () => {
    const p = herdNew(T0); herdSync(p, '甲', { seq: 1, walk: 0, away: 24000 }, {}, T0 + 300000); expect(p.walk).toBe(24000);
    herdSync(p, '甲', { seq: 2, walk: 0, away: 1e9 }, {}, T0 + 310000); expect(p.walk).toBeLessThan(310 * 2.3 * 120 + 1000);
    herdSync(p, '甲', { seq: 3, walk: 0, away: -5 }, {}, T0 + 320000); expect(p.walk).toBeGreaterThanOrEqual(24000);
  });
  it('走路讓花盆長大、重送不重算、別的裝置擋下', () => {
    const p = herdNew(T0), lands = {}; expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'plant', i: 0, b: 'plum' }] }, lands, T0 + 1000)).toMatchObject({ ok: true, dirty: true });
    herdSync(p, '甲', { seq: 2, walk: 99999, x: p.x, y: p.y }, lands, T0 + 11000); expect(p.walk).toBeLessThan(3200); const w = p.walk;
    expect(herdSync(p, '甲', { seq: 2, walk: 500 }, lands, T0 + 12000)).toMatchObject({ ok: true, dirty: false }); expect(p.walk).toBe(w); expect(herdSync(p, '甲', { seq: 9 }, lands, T0 + 12000).ok).toBe(false);
    herdSync(p, '甲', { seq: 3, walk: 5000, x: p.x, y: p.y, acts: [{ k: 'pull', i: 0 }] }, lands, T0 + 60000); expect(p.sheep.plum).toBe(2);
  });
  it('附近的毛球撿得到、遠的和撿過的不行', () => {
    const p = herdNew(T0), near = balls(p.x - 900, p.y - 900, p.x + 900, p.y + 900, slotAt(T0), [])[0]; expect(near).toBeTruthy();
    const far = balls(p.x + 9000, p.y - 2000, p.x + 13000, p.y + 2000, slotAt(T0), [])[0];
    const r = herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'pick', id: near.id }, { k: 'pick', id: near.id }, { k: 'pick', id: far.id }] }, {}, T0 + 5000); expect(r.error).toBeTruthy(); expect(p.got).toEqual([near.id]);
  });
  it('花種在共用土地上，記誰種了幾朵；太遠、太多、亂送都擋', () => {
    const p = herdNew(T0), lands: Record<string, HerdLand> = {}, gi = Math.floor(p.x / CELL) + 4, gj = Math.floor(p.y / CELL) + 3, k = regionOf(gi, gj), i = indexOf(gi, gj);
    const r = herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, sown: { [k]: { [i]: 'a'.repeat(25), [i + 1]: 'b'.repeat(25) }, '20,14': { 1: 'a'.repeat(25) }, bad: {} } }, lands, T0 + 1000);
    expect(r.changed).toEqual([k]); expect(p.blooms).toBeLessThanOrEqual(30); expect(lands[k].who['甲']).toBe(p.blooms); expect(herdRegions(['-30,0', '14,14', '14,14', '__proto__'])).toEqual(['14,14']);
  });
  it('景點大花：花力照走的路給上限，兩個人合力種開，走近才收得到', () => {
    const a = herdNew(T0), b = herdNew(T0), g: Record<string, number[]> = {}, isle = { n: 1e9, t: [] as number[] }, run = (p: typeof a, me: string, seq: number, walk: number, more: object, t: number) => herdSync(p, me, { seq, walk, x: p.x, y: p.y, ...more }, {}, t, isle, g);
    expect(run(a, '甲', 1, 0, { grand: { 0: 9999, 7: 50, 999: 5, x: 5 } }, T0 + 1000).grown).toBe(true); expect(g).toEqual({ 0: [0, 30, 0, 0] }); expect(run(a, '甲', 2, 0, { grand: { 0: -5 }, acts: [{ k: 'grand', i: 0, r: 0 }] }, T0 + 2000)).toMatchObject({ grown: false, error: '這朵大花已經謝了' });
    let t = T0; for (let n = 3; !g[0][2]; n++) { t += 12000; run(n % 2 ? a : b, '甲', (n % 2 ? a : b).seq + 1, 2000, { grand: { 0: 400 } }, t); expect(n).toBeLessThan(20); } expect(g[0][1]).toBe(2000); expect(g[0][3]).toBe(2);
    expect(run(a, '甲', a.seq + 1, 0, { acts: [{ k: 'grand', i: 0, r: 1 }] }, t).error).toBe('這朵大花已經謝了'); expect(run(a, '甲', a.seq + 1, 0, { acts: [{ k: 'grand', i: 0, r: 0 }] }, t).error).toBeUndefined(); expect(a.cake).toBe(2); expect(run(a, '甲', a.seq + 1, 0, { acts: [{ k: 'grand', i: 0, r: 0 }] }, t).error).toBe('這朵大花收過了');
    b.x += 5000; expect(run(b, '乙', b.seq + 1, 0, { x: b.x, acts: [{ k: 'grand', i: 0, r: 0 }] }, t).error).toBe('景點太遠了');
  });
  it('公園花田：花力照走的路給上限，要在公園裡，長到了才收得到', () => {
    const i = FIELDLIST[0] as number, f = fieldInfo(i), a = herdNew(T0), g: Record<string, number[]> = {}, isle = { n: 1e9, t: [] as number[] }, run = (walk: number, more: object, t: number) => herdSync(a, '甲', { seq: a.seq + 1, walk, x: a.x, y: a.y, ...more }, {}, t, isle, {}, g);
    const away = herdNew(T0); away.x += 9000; expect(herdSync(away, '乙', { seq: 1, walk: 0, field: { [i]: 50 } }, {}, T0 + 1000, isle, {}, g).tilled).toBe(false); a.x = f.x; a.y = f.y;
    expect(run(0, { field: { [i]: 9999, 999: 5, x: 5 }, acts: [{ k: 'field', i, r: 0, s: 0 }] }, T0 + 1000)).toMatchObject({ tilled: true, error: '花田還沒長到這個階段' }); expect(g).toEqual({ [i]: [0, 30, 0, 0] });
    let t = T0; for (let n = 0; !g[i][2]; n++) { t += 12000; run(2000, { field: { [i]: 900 } }, t); expect(n).toBeLessThan(40); } expect(run(0, { acts: [0, 1, 2].map(s => ({ k: 'field', i, r: 0, s })) }, t).error).toBeUndefined(); expect(a.plot![i][2]).toBe(7); expect(run(0, { acts: [{ k: 'field', i, r: 0, s: 2 }] }, t).error).toBe('這份收過了'); expect(run(0, { acts: [{ k: 'field', i, r: 0, s: 2 }] }, t + FIELD.ms).error).toBe('花田還沒長到這個階段');
  });
  it('花開 7 天就謝，澆水或補種重新算；誰種幾朵和總數不變', () => {
    const p = herdNew(T0), D = 86400000, isle = { n: 100, t: [] as number[] }, gi = Math.floor(p.x / CELL) + 4, gj = Math.floor(p.y / CELL) + 3, k = regionOf(gi, gj), i = indexOf(gi, gj), l: HerdLand = { c: {}, who: {} }, lands = { [k]: l };
    const run = (q: typeof p, more: object, t: number) => herdSync(q, '甲', { seq: q.seq + 1, walk: 500, x: q.x, y: q.y, ...more }, lands, t, isle);
    expect(run(p, { sown: { [k]: { [i]: 'a'.repeat(25) } } }, T0 + 1000).changed).toEqual([k]); const n = bloomsIn(l.c[i]) as number; expect(n).toBeGreaterThan(0); expect(l.t![i]).toBe(hourOf(T0 + 1000)); const total = isle.n;
    expect(herdFade(l, T0 + 6.9 * D)).toBe(0); const b = herdNew(T0 + 6 * D); b.x = p.x; b.y = p.y; expect(run(b, { wet: { [k]: [i] } }, T0 + 6 * D).changed).toEqual([k]); expect(b.blooms).toBe(Math.min(10, n));
    expect(herdFade(l, T0 + 12.9 * D)).toBe(0); expect(l.c[i]).toBeTruthy(); expect(herdFade(l, T0 + 13.1 * D)).toBe(1); expect(l.c[i]).toBeUndefined(); expect(l.t![i]).toBeUndefined(); expect(l.who['甲']).toBe(n); expect(isle.n).toBe(total); expect(p.blooms).toBe(n);
    const old: HerdLand = { c: { 5: 'a'.repeat(25) }, who: {} }, from = (BLOOM_FROM as number) * 3600000; expect(herdFade(old, from + 6.9 * D)).toBe(0); expect(herdFade(old, from + 7.1 * D)).toBe(1);   // 以前種的從規則上線那時算起
  });
  it('搭捷運：在站旁邊才能搭，還有霧的站不行，到站後從新位置存檔', () => {
    const p = herdNew(T0), stop = (n: string) => STOPS.get(n)!, home = stop('中山國中'), isle = { n: 500000, t: [] as number[] }; expect(herdRide(p, stop('台北101').i, isle).error).toBe('走到捷運站旁邊再搭車'); Object.assign(p, exitOf(home)); const walk = p.walk;
    expect(herdRide(p, stop('北投').i, isle).error).toBe('這一站還有霧，過不去'); expect(herdRide(p, 'x', isle).error).toBeTruthy(); expect(herdRide(p, home.i, isle).error).toBe('你已經在這一站了'); expect(herdRide(p, stop('台北101').i, isle).error).toBeUndefined();
    expect(Math.hypot(p.x - stop('台北101').x, p.y - stop('台北101').y)).toBeLessThan(900); expect(p.walk).toBe(walk); const at = [p.x, p.y]; expect(herdSync(p, '甲', { seq: 1, walk: 0, x: START.x, y: START.y + 60 }, {}, T0 + 1000, isle).ok).toBe(true); expect([p.x, p.y]).toEqual(at);
  });
  it('派羊搬貨：遠的擋下，收貨只給一次遊戲幣', () => {
    const p = herdNew(T0), at = (n: number) => cargo(Math.floor(START.x / YARD) + n, Math.floor(START.y / YARD), slotAt(T0)), b = at(0)!; let far = null as ReturnType<typeof cargo>; for (let n = 4; !far; n++) far = at(n);
    expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'send', id: far.id, t: { white: 3 } }] }, {}, T0 + 1000).error).toBe('貨物太遠了'); p.x = Math.round(b.x); p.y = Math.round(b.y);
    expect(herdSync(p, '甲', { seq: 2, walk: 0, x: p.x, y: p.y, acts: [{ k: 'send', id: b.id, t: { white: 3 } }, { k: 'claim', id: b.id }] }, {}, T0 + 2000)).toMatchObject({ error: '羊還在路上', gold: [] });
    const q = { seq: 3, walk: 0, x: p.x, y: p.y, acts: [{ k: 'claim', id: b.id }] }; expect(herdSync(p, '甲', q, {}, T0 + 3000 + FIRST_TRIP).gold).toEqual([[b.id, 50]]); expect(herdSync(p, '甲', q, {}, T0 + 4000 + FIRST_TRIP).gold).toEqual([]);
  });
  it('新的羊：地方、節氣、生肖存得進同事名單，也打得到招呼', () => {
    const a = herdNew(T0), b = herdNew(T0), folk: HerdFolk = {}; b.sheep = Object.fromEntries((KINDS as string[]).map((k, i) => [k, i + 1])); b.out = { t18: 2, z12: 1, panda: 1 }; herdMark(folk, '乙', b, T0); herdMark(folk, '甲', a, T0); const f = JSON.parse(JSON.stringify(folk['乙']));
    expect(untally(f.s)).toEqual(b.sheep); expect((unpack(f.f) as string[]).sort()).toEqual(['panda', 't18', 't18', 'z12']); expect(JSON.stringify(f).length).toBeLessThan(700); expect(['panda', 't18', 'z12']).toContain(herdGreet(a, '甲', '乙', b, folk, T0).ball);
  });
  it('同事：看得到走到哪、每天打一次招呼，兩邊各有禮物', () => {
    const a = herdNew(T0), b = herdNew(T0), folk: HerdFolk = {}; herdMark(folk, '甲', a, T0); herdMark(folk, '乙', b, T0); expect(Object.keys(herdFolkFor(folk, '甲', []))).toEqual(['乙']); expect(herdFolkFor(folk, '甲', ['乙'])).toEqual({}); expect(folk['乙'].f).toHaveLength(5);
    const before = Object.values(a.bag).reduce((x, y) => x + y, 0); expect(herdGreet(a, '甲', '乙', b, folk, T0).ball).toBeTruthy(); expect(Object.values(a.bag).reduce((x, y) => x + y, 0)).toBe(before + 1); expect(b).toMatchObject({ cake: 1, mail: [{ n: '甲', cake: 1 }] });
    expect(herdGreet(a, '甲', '乙', b, folk, T0).error).toBeTruthy(); expect(herdGreet(a, '甲', '乙', b, folk, T0 + 86400000).error).toBeUndefined(); expect(herdGreet(a, '甲', 'constructor', b, folk, T0).error).toBeTruthy(); expect(herdGreet(a, '甲', '甲', a, folk, T0).error).toBeTruthy();
    folk['乙'].x += 9000; expect(herdGreet(a, '甲', '乙', b, folk, T0 + 2 * 86400000).error).toBe('走近一點再打招呼'); for (let n = 0; n < 6; n++) { const c = herdNew(T0); folk['乙'] = { ...folk['乙'], x: c.x }; herdGreet(c, '丙' + n, '乙', b, folk, T0 + 3 * 86400000); } expect(b.treat?.n).toBe(3); expect(b.mail).toHaveLength(8);
    herdSync(b, '乙', { seq: 1, walk: 0, acts: [{ k: 'read', n: 7 }] }, {}, T0 + 1000); expect(b.mail).toHaveLength(1); herdMark(folk, '丁', herdNew(T0), T0 + 20 * 86400000); expect(Object.keys(folk)).toEqual(['丁']);
  });
  it('開放新區：花夠多才散霧，霧裡不能去也不能撿', () => {
    const p = herdNew(T0), lands: Record<string, HerdLand> = {}, isle = { n: 7999, t: [] as number[] }, gi = Math.floor(p.x / CELL) + 4, gj = Math.floor(p.y / CELL) + 3, k = regionOf(gi, gj), x = p.x;
    expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'area', s: 1 }] }, lands, T0 + 1000, isle).error).toBe('這一區還沒開放');
    herdSync(p, '甲', { seq: 2, walk: 0, x: p.x, y: p.y, sown: { [k]: { [indexOf(gi, gj)]: 'a'.repeat(25) } } }, lands, T0 + 2000, isle); expect(isle.n).toBe(7999 + p.blooms); expect(isle.t[1]).toBe(T0 + 2000); expect(herdCount(Object.values(lands)).n).toBe(p.blooms);
    herdSync(p, '甲', { seq: 3, walk: 0, x: p.x, y: p.y, acts: [{ k: 'area', s: 1 }] }, lands, T0 + 3000, isle); expect(p.cake).toBe(2); expect(p.area).toBe(1);
    p.x = x + 7300; herdSync(p, '甲', { seq: 4, walk: 5000, x: x + 9500, y: p.y }, lands, T0 + 120000, isle); expect(p.x).toBeLessThan(x + 8500); p.x = x + 12000; herdSync(p, '甲', { seq: 5, walk: 0, x: x + 12000, y: p.y }, lands, T0 + 130000, isle); expect(p.x).toBe(x);
  });
  it('明信片：走到景點才拿得到，寄給同事兩邊都有，每天有上限', () => {
    const p = herdNew(T0), o = herdNew(T0); let id = '', far = ''; for (let i = 0; i < 80; i++) for (let j = 0; j < 80; j++) { const b = cardAt(i, j, T0) as { x: number; y: number } | null; if (!b) continue; const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < 300) id = `${i},${j}`; else if (d > 9000) far = `${i},${j}`; } expect(id).toBeTruthy();
    const r = herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'card', id: far }, { k: 'card', id }] }, {}, T0 + 1000); expect(r.error).toBe('景點太遠了'); expect(Object.keys(p.cards || {})).toHaveLength(1); const c = Object.keys(p.cards || {})[0], folk = { 乙: { x: 0, y: 0, at: T0, f: '0' } } as HerdFolk;
    expect(herdPost(p, '甲', '乙', undefined, folk, c, 0, T0).error).toBeTruthy(); expect(herdPost(p, '甲', '甲', o, folk, c, 0, T0).error).toBeTruthy(); expect(herdPost(p, '甲', '乙', o, folk, 'constructor', 0, T0).error).toBeTruthy(); expect(herdPost(p, '甲', '乙', o, folk, c, 99, T0).error).toBeTruthy();
    expect(herdPost(p, '甲', '乙', o, folk, c, 2, T0).error).toBeUndefined(); expect(p.cards).toHaveProperty(c); expect(o.cards).toHaveProperty(c); expect(o.letters?.[0]).toMatchObject({ n: '甲', c, w: 2 }); expect(o.mail?.[0]).toMatchObject({ n: '甲', cake: 0, c, w: 2 }); expect(herdPost(p, '甲', '乙', o, folk, c, 1, T0).error).toBe('今天寄給對方了');
    for (let n = 0; n < 4; n++) { folk['丙' + n] = folk.乙; expect(herdPost(p, '甲', '丙' + n, herdNew(T0), folk, c, 0, T0).error).toBeUndefined(); } folk.丁 = folk.乙; expect(herdPost(p, '甲', '丁', herdNew(T0), folk, c, 0, T0).error).toBe('每天最多寄 5 張'); expect(herdPost(p, '甲', '丁', herdNew(T0), folk, c, 0, T0 + 86400000).error).toBeUndefined();
  });
  it('商城：同一個編號不重複扣，裝扮同事看得到，祝福明信片不會變成對方的收藏', () => {
    const p = herdNew(T0), q = herdNew(T0), folk: HerdFolk = {};
    expect(herdBuy(p, 100, 'cake', '', 'abcdefgh01', T0)).toMatchObject({ price: 0, error: expect.stringContaining('遊戲幣不夠') });
    expect(herdBuy(p, 1000, 'cake', '', 'abcdefgh01', T0)).toEqual({ price: 150 }); expect(herdBuy(p, 850, 'cake', '', 'abcdefgh01', T0)).toEqual({ price: 0 }); expect(p.cake).toBe(1);
    expect(herdBuy(p, 1000, 'cake', '', '../x', T0).error).toBeTruthy(); expect(herdBuy(p, 9999, 'hat', '', 'abcdefgh02', T0).price).toBe(2000);
    herdMark(folk, 'A', p, T0); herdMark(folk, 'B', q, T0); expect(folk.A.o).toEqual({ h: 'hat' }); expect(folk.B.o).toBeUndefined();
    expect(herdPost(p, 'A', 'B', q, folk, 'luck-gold', 0, T0).error).toBeTruthy(); expect(herdPost(p, 'A', 'B', q, folk, 'scarf', 0, T0).error).toBeTruthy();
    herdBuy(p, 9999, 'luck-gold', '', 'abcdefgh03', T0); expect(herdPost(p, 'A', 'B', q, folk, 'luck-gold', 0, T0)).toEqual({}); expect(q.cards?.['luck-gold']).toBeUndefined(); expect(q.letters?.[0]).toMatchObject({ n: 'A', c: 'luck-gold' });
    const r = herdSync(p, 'A', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'wear', s: 'h', g: '' }, { k: 'wear', s: 'n', g: 'scarf' }] }, {}, T0 + 1000); expect(r.error).toBe('還沒有這個裝扮'); expect(p.wear).toEqual({ h: '' });
  });
  it('澆花：同事種的算進自己的花數，同一塊每天一次，自己剛種的和太遠的不算', () => {
    const p = herdNew(T0), gi = Math.floor(p.x / CELL) + 4, gj = Math.floor(p.y / CELL) + 3, k = regionOf(gi, gj), i = indexOf(gi, gj), isle = { n: 100, t: [] as number[] }, far = '1,1', lands: Record<string, HerdLand> = { [k]: { c: { [i]: 'aaaa' + '.'.repeat(21) }, who: {} }, [far]: { c: { 5: 'a'.repeat(25) }, who: {} } };
    herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, wet: { [k]: [i, i, 999, '3', i + 1], [far]: [5], __proto__x: [1] } }, lands, T0 + 1000, isle); expect(p.blooms).toBe(4); expect(isle.n).toBe(100);
    herdSync(p, '甲', { seq: 2, walk: 0, x: p.x, y: p.y, wet: { [k]: [i] } }, lands, T0 + 2000, isle); expect(p.blooms).toBe(4);
    const j = i % 16 < 15 ? i + 1 : i - 1; herdSync(p, '甲', { seq: 3, walk: 0, x: p.x, y: p.y, wet: { [k]: [j] }, sown: { [k]: { [j]: 'a'.repeat(25) } } }, lands, T0 + 3000, isle); const n = p.blooms; expect(n).toBeGreaterThan(4); expect(isle.n).toBe(100 + n - 4);
    herdSync(p, '甲', { seq: 4, walk: 0, x: p.x, y: p.y, wet: { [k]: [j] } }, lands, T0 + 4000, isle); expect(p.blooms).toBe(n);
    herdSync(p, '甲', { seq: 5, walk: 0, x: p.x, y: p.y, wet: { [k]: [i, j] } }, lands, T0 + 86400000, isle); expect(p.blooms).toBe(n + 4 + Math.min(10, n - 4));
    const all = Object.fromEntries(Array.from({ length: 256 }, (_, q) => [q, 'a'.repeat(25)])), q = herdNew(T0); herdSync(q, '乙', { seq: 1, walk: 0, x: q.x, y: q.y, wet: { [k]: Array.from({ length: 256 }, (_, z) => z) } }, { [k]: { c: all, who: {} } }, T0 + 1000, isle); expect(q.blooms).toBe(150);
  });

  it('每日任務：這次走的路算進去，獎金只發一次，沒做完不發', () => {
    const p = herdNew(T0); let seq = 0; const go = (walk: number, acts: unknown[], at: number) => herdSync(p, '甲', { seq: ++seq, walk, x: p.x, y: p.y, acts }, {}, at);
    expect(go(0, [{ k: 'task', i: 0 }], T0 + 1000).gold).toEqual([]); for (let n = 1; n <= 4; n++) go(30000, [], T0 + n * 180000);
    expect(p.day!.w).toBe(0); p.blooms = 5000; p.water = { d: p.day!.d, n: 500, c: {} } as never; const at = T0 + 800000, r = go(0, [{ k: 'task', i: 0 }, { k: 'task', i: 0 }], at);
    expect(r.gold).toEqual([[`task-${p.day!.d}-0`, 100]]); expect(p.cake).toBe(1); expect(go(0, [{ k: 'task', i: 0 }], at + 1000).gold).toEqual([]);
    go(0, [], at + 86400000); expect(p.day!.got).toEqual([]);
  });

  it('導航一日券：用到當天晚上 12:00，每週最多 3 張，不自動再扣，重按不多扣', () => {
    const D = 86400000, H = 3600000, MON = Date.UTC(2027, 0, 3, 16), p = herdNew(MON) as any, buy = (at: number, gold = 99999, from = p.pass?.until || 0, to: unknown = passEnd(p, at), price = 10000) => herdPass(p, gold, from, to, price, at);   // MON：台北 2027-01-04 週一 00:00
    expect(buy(MON, 9999)).toMatchObject({ price: 0, error: '遊戲幣不夠，還差 1' }); expect(buy(MON, 99999, 0, null).price).toBe(0); expect(buy(MON, 99999, 0, MON + D, 5000).price).toBe(0); expect(buy(MON + D, 99999, 0, MON + D).price).toBe(0); expect(p.pass).toBeUndefined();
    expect(buy(MON + 23 * H)).toEqual({ price: 10000 }); expect(p.pass).toMatchObject({ until: MON + D, n: 1 }); expect(buy(MON + 23 * H, 99999, 0, MON + D)).toEqual({ price: 0 }); expect(p.pass.n).toBe(1);
    expect(buy(MON + 23 * H).price).toBe(10000); expect(p.pass.until).toBe(MON + 2 * D); expect(buy(MON + 5 * D).price).toBe(10000); expect(p.pass).toMatchObject({ until: MON + 6 * D, n: 3 });
    expect(buy(MON + 7 * D - 1)).toEqual({ price: 0, error: '這個禮拜的 3 張買完了，下週一再買' }); expect(p.pass.until).toBe(MON + 6 * D); expect(buy(MON + 7 * D).price).toBe(10000); expect(p.pass).toMatchObject({ until: MON + 8 * D, n: 1 });
    p.pass = { until: MON + 20 * D + 5 * H, auto: true }; expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y }, {}, MON + 9 * D).ok).toBe(true); expect(p.pass.until).toBe(MON + 20 * D + 5 * H); expect(buy(MON + 9 * D).price).toBe(10000); expect(p.pass.until).toBe(MON + 22 * D);
  });
  it('導航：有一日券才能開始，離線走的路照時間給上限，沒在導航或過期就不算', () => {
    const p = herdNew(T0), go = (seq: number, body: object, at: number, isle?: { n: number; t: number[] }) => herdSync(p, '甲', { seq, walk: 0, x: p.x, y: p.y, ...body }, {}, at, isle), H = 3600000, nav = (l: unknown[], on = true) => ({ acts: [{ k: 'nav', l, on }] });
    expect(go(1, nav([1, 2]), T0 + 1000).error).toBe('買了導航一日券才能用'); p.pass = { until: T0 + 30 * 86400000 }; expect(go(2, nav([1, 2, 2, 3]), T0 + 2000).error).toBeUndefined(); expect(p.nav).toEqual({ l: [1, 2, 3], on: true });
    expect(go(3, nav([99999]), T0 + 3000).error).toBe('找不到這個景點'); expect(go(4, nav(Array.from({ length: 11 }, (_, i) => i)), T0 + 4000).error).toContain('最多'); expect(go(5, nav([600]), T0 + 5000, { n: 0, t: [] }).error).toBe('有景點還沒開放');
    go(6, { trek: 1e9 }, T0 + 5000 + 60000); expect(p.walk).toBeGreaterThan(9000); expect(p.walk).toBeLessThan(11500); let w = p.walk; go(7, { trek: 1e12 }, T0 + 99 * H); expect(p.walk - w).toBeLessThan(12 * 3600 * 172 * 1.06); w = p.walk;
    go(8, { ...nav([1], false) }, T0 + 99 * H + 1000); go(9, { trek: 5000 }, T0 + 100 * H); expect(p.walk).toBeLessThan(w + 400); w = p.walk;
    go(10, nav([1]), T0 + 101 * H); p.pass!.until = T0 + 101 * H; go(11, { trek: 50000 }, T0 + 105 * H); expect(p.walk).toBe(w); go(12, nav([]), T0 + 106 * H); expect(p.nav).toBeNull();
  });
});

describe('走春牧羊離線導航的收穫', () => {
  it('照走過的路種花、撿毛球，籃子滿了不撿，重送不會多算；沒在導航或路線不是從原地開始就沒有', () => {
    const T1 = Date.UTC(2026, 11, 31, 4), H = 3600000, isle = { n: 1e9, t: [] as number[] }, p = herdNew(T1); p.pass = { until: T1 + 30 * 86400000 }; herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'nav', l: [1, 2], on: true }] }, {}, T1 + 1000, isle);
    const far = World.toRoad(p.x + 9000, p.y, 6000) as { x: number; y: number }, path = [[p.x, p.y]]; let at = { x: p.x, y: p.y }; for (let i = 0; i < 400; i++) { const q = World.stride(at.x, at.y, Math.sign(far.x - at.x) * .9, Math.sin(i / 20) * .4, 30) as [number, number] | null; if (!q) break; at = { x: q[0], y: q[1] }; path.push([...q]); }
    const len = path.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0); expect(len).toBeGreaterThan(300);
    const back = path.concat([...path].reverse()), body = { seq: 2, walk: 0, trek: len * 2, path: back, x: p.x, y: p.y }, twin = structuredClone(p), regions = herdTrail(p, back, T1 + H); expect(regions.length).toBeGreaterThan(0);
    const lands: Record<string, any> = {}, was = isle.n, r = herdSync(p, '甲', body, lands, T1 + H, isle); expect(r.error).toBeUndefined(); expect(p.went!.n).toBeGreaterThan(5); expect(p.blooms).toBe(p.went!.n + p.went!.w); expect(isle.n - was).toBe(p.went!.n);
    const all = Object.values(lands).reduce((a, l) => a + Object.values(l.c as Record<string, string>).join('').replace(/\./g, '').length, 0); expect(all).toBe(p.went!.n); expect(r.changed.every(k => regions.includes(k))).toBe(true); expect(Object.values(lands).reduce((a, l) => a + (l.who['甲'] || 0), 0)).toBe(all);
    const n = p.blooms; expect(herdSync(p, '甲', body, lands, T1 + H + 1, isle).dirty).toBe(false); expect(p.blooms).toBe(n);
    const off = structuredClone(twin); off.nav!.on = false; herdSync(off, '甲', body, {}, T1 + H, isle); expect(off.went).toBeUndefined(); const gap = structuredClone(twin); herdSync(gap, '甲', { ...body, path: back.map(q => [q[0] + 5000, q[1]]) }, {}, T1 + H, isle); expect(gap.went).toBeUndefined();
    const soon = structuredClone(twin); herdSync(soon, '甲', body, {}, T1 + 1200, isle); expect(soon.went?.n || 0).toBeLessThan(10); for (const bad of [[['a', 1], [2, 3]], 'x', [[1, NaN]], [[p.x, p.y]]]) expect(herdTrail(twin, bad, T1 + H)).toEqual([]);
  });
});

describe('走春牧羊離線導航要拿什麼', () => {
  const T1 = Date.UTC(2026, 11, 31, 4), H = 3600000, at = (World.SPOTS as Array<{ i: number; n: string; x: number; y: number }>).slice(0, 200).map(q => q.i);
  const walk = (roam: object | null, fix: (p: any) => void = () => {}) => {
    const p = herdNew(T1) as any; for (const [k, d] of Object.entries(CITY)) World.addTile(k, d); Object.assign(p, { sheep: { gold: 6, plum: 10, white: 10 }, sent: 150, pulled: 500, pass: { until: T1 + 99 * H, auto: true }, nav: { l: [1], on: true }, seen: ['white'] }); fix(p);
    if (roam) expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'roam', o: roam }] }, {}, T1, { n: 1e9, t: [] }).error).toBeUndefined(); else p.seq = 1;
    const path = plan({ x: p.x, y: p.y }, at.slice(0, 10), () => false).flatMap((q: any) => q.l || []).map((q: number[]) => q.map(Math.round)), r = herdSync(p, '甲', { seq: 2, walk: 0, trek: 1e9, path, x: p.x, y: p.y }, {}, T1 + 6 * H, { n: 1e9, t: [] }); return { p, r, w: p.went };
  };
  it('預設都拿：明信片有每天上限，貨物有隊伍上限，滿了先收回來的，遊戲幣交給錢包', () => {
    const { p, r, w } = walk(null); expect(r.error).toBeUndefined(); expect(w.c.length).toBeGreaterThan(0); expect(p.spots.l.length).toBeLessThanOrEqual(8); const sent = Object.values(w.s as Record<string, number>).reduce((a, b) => a + b, 0), took = Object.values(w.k as Record<string, number>).reduce((a, b) => a + b, 0);
    expect(sent).toBeGreaterThan(5); expect(p.trips.length).toBe(sent - took); expect(p.trips.length).toBeLessThanOrEqual(5); expect(p.sent).toBe(150 + sent); expect(r.gold.reduce((a, q) => a + q[1], 0)).toBe(w.gold);
  });
  it('只撿傳說、只拿沒拿過的明信片、只搬指定類型；不拿就完全不拿', () => {
    const all = walk(null, p => { p.cards = Object.fromEntries(Object.keys(CARDS).map(k => [k, 1])); }); expect(all.w.c.length).toBeGreaterThan(0); const none = walk({ ball: 3, card: 'new', load: ['gold'] }, p => { p.cards = Object.fromEntries(Object.keys(CARDS).map(k => [k, 1])); });
    expect(none.w.c).toEqual([]); expect(Object.keys(none.w.s).length).toBeGreaterThan(0); for (const c of Object.keys(none.w.s)) expect((CARGO as any)[c].gold).toBeGreaterThan(0);
    const off = walk({ ball: 3, card: 'off', load: [] }); expect(off.w.c).toEqual([]); expect(off.w.s).toEqual({}); expect(off.p.trips || []).toEqual([]); for (const b of Object.keys(off.w.b)) expect((BREEDS as any)[b].tier).toBe(3);
    const top = walk({ ball: 0, card: 'off', load: ['top'] }, p => { p.sent = 300; }); for (const c of Object.keys(top.w.s)) expect((CARGO as any)[c].rare).toBeGreaterThan(0);
  });
  it('亂填的設定不收', () => { const p = herdNew(T1) as any; let n = 0; for (const o of [null, { ball: 9, card: 'all', load: null }, { ball: 0, card: 'x', load: null }, { ball: 0, card: 'all', load: ['constructor'] }, { ball: 0, card: 'all', load: 'gold' }]) expect(herdSync(p, '甲', { seq: ++n, walk: 0, x: p.x, y: p.y, acts: [{ k: 'roam', o }] }, {}, T1 + n * 1000).error).toBe('設定不正確'); expect(p.roam).toBeUndefined(); });
});
