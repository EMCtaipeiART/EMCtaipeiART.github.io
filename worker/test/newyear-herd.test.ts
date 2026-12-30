import { describe, expect, it } from 'vitest';
import { herdNew, herdRegions, herdSync, type HerdLand } from '../src/newyear-herd';
import { START } from '../../newyear/herd-map.js';
import { balls, cargo, FIRST_TRIP, YARD, indexOf, regionOf, slotAt, CELL } from '../../newyear/herd-rules.js';

const T0 = Date.UTC(2027, 0, 20, 2);
describe('年貨大街：走春牧羊', () => {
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
    expect(r.changed).toEqual([k]); expect(p.blooms).toBeLessThanOrEqual(30); expect(lands[k].who['甲']).toBe(p.blooms); expect(herdRegions(['0,0', '14,14', '14,14', '__proto__'])).toEqual(['14,14']);
  });
  it('派羊搬貨：遠的擋下，收貨只給一次遊戲幣', () => {
    const p = herdNew(T0), at = (n: number) => cargo(Math.floor(START.x / YARD) + n, Math.floor(START.y / YARD), slotAt(T0)), b = at(0)!; let far = null as ReturnType<typeof cargo>; for (let n = 4; !far; n++) far = at(n);
    expect(herdSync(p, '甲', { seq: 1, walk: 0, x: p.x, y: p.y, acts: [{ k: 'send', id: far.id, t: { white: 3 } }] }, {}, T0 + 1000).error).toBe('貨物太遠了'); p.x = Math.round(b.x); p.y = Math.round(b.y);
    expect(herdSync(p, '甲', { seq: 2, walk: 0, x: p.x, y: p.y, acts: [{ k: 'send', id: b.id, t: { white: 3 } }, { k: 'claim', id: b.id }] }, {}, T0 + 2000)).toMatchObject({ error: '羊還在路上', gold: [] });
    const q = { seq: 3, walk: 0, x: p.x, y: p.y, acts: [{ k: 'claim', id: b.id }] }; expect(herdSync(p, '甲', q, {}, T0 + 3000 + FIRST_TRIP).gold).toEqual([[b.id, 30]]); expect(herdSync(p, '甲', q, {}, T0 + 4000 + FIRST_TRIP).gold).toEqual([]);
  });
});
