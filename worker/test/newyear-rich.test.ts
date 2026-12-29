import { describe, expect, it } from 'vitest';
import { richAct, richNew, richView } from '../src/newyear-rich';

const T0 = Date.UTC(2027, 0, 20, 2), half = () => 0.4;      // 台北 2027/1/20 10:00；0.4 → 兩顆都是 3（雙同點）
describe('年貨大街：年貨大亨', () => {
  it('擲骰、開店、重送不多扣、名字隱藏', () => {
    const s = richNew(T0); expect(s.season).toBe('2027'); expect(richAct(s, '甲', 'open', {}, T0, half).ok).toBe(true); const cash = s.players['甲'].cash;
    const a = richAct(s, '甲', 'roll', { seq: 1 }, T0, half); expect(a).toMatchObject({ ok: true, gold: { target: 20 } }); expect(s.players['甲']).toMatchObject({ pos: 6, seq: 1, rolls: 6 });
    const again = richAct(s, '甲', 'roll', { seq: 1 }, T0, half); expect(again).toMatchObject({ ok: true, dirty: false }); expect(again.ev).toEqual(a.ev); expect(s.players['甲'].plays).toBe(1);
    expect(richAct(s, '甲', 'roll', { seq: 9 }, T0, half).ok).toBe(false);
    expect(richAct(s, '甲', 'buy', { i: 6, cost: 1 }, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'buy', { i: 6, cost: 1200 }, T0, half)).toMatchObject({ ok: true, deal: { k: 'buy' } }); expect(s.players['甲'].cash).toBe(cash - 1200);
    richAct(s, '乙', 'open', {}, T0, half); richAct(s, '乙', 'roll', { seq: 1 }, T0, half); expect(s.players['甲'].news.length + (s.log.some(e => e.k === 'beast') ? 1 : 0)).toBeGreaterThan(0);
    const v = richView(s, '乙', ['甲'], T0); expect(JSON.stringify(v)).not.toContain('甲'); expect(v.tiles[6]).toMatchObject({ o: '同事', lv: 1 }); expect(richView(s, '', [], T0)).toMatchObject({ you: null, rows: [{}, {}] });
  });
  it('結算後不能擲，前面的人領得到獎；試玩季沒有', () => {
    const s = richNew(T0), end = Date.UTC(2027, 1, 5, 10) + 1; richAct(s, '甲', 'open', {}, T0, half); s.players['甲'].plays = 12;
    expect(richAct(s, '甲', 'claim', {}, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'roll', { seq: 1 }, end, half).ok).toBe(false); expect(richAct(s, '甲', 'claim', {}, end, half)).toMatchObject({ ok: true, prize: 3000 });
    expect(richView(s, '甲', [], end)).toMatchObject({ season: { over: true }, you: { prize: 3000 } }); expect(richNew(Date.UTC(2027, 0, 5)).season).toBe('trial');
  });
});
