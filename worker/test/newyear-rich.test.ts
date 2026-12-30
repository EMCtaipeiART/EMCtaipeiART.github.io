import { describe, expect, it } from 'vitest';
import { batch } from '../../newyear/rich-rules.js';
import { richAct, richNew, richView, type RichState } from '../src/newyear-rich';

const T0 = Date.UTC(2027, 0, 20, 2), half = () => 0.4;      // 台北 2027/1/20 10:00；0.4 → 兩顆都是 3（雙同點）
describe('年貨大街：年貨大亨', () => {
  it('擲骰、開店、重送不多扣、名字隱藏', () => {
    const s = richNew(T0); expect(s.season).toBe('2027'); expect(richAct(s, '甲', 'open', {}, T0, half).ok).toBe(true); const cash = s.players['甲'].cash;
    const a = richAct(s, '甲', 'roll', { seq: 1 }, T0, half); expect(a).toMatchObject({ ok: true, gold: { target: 20 } }); expect(s.players['甲']).toMatchObject({ pos: 6, seq: 1, rolls: 10 });
    const again = richAct(s, '甲', 'roll', { seq: 1 }, T0, half); expect(again).toMatchObject({ ok: true, dirty: false }); expect(again.ev).toEqual(a.ev); expect(s.players['甲'].plays).toBe(1);
    expect(richAct(s, '甲', 'roll', { seq: 9 }, T0, half).ok).toBe(false);
    expect(richAct(s, '甲', 'buy', { i: 6, cost: 1 }, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'buy', { i: 6, cost: 1080 }, T0, half)).toMatchObject({ ok: true, deal: { k: 'buy' } }); expect(s.players['甲'].cash).toBe(cash - 1080);
    richAct(s, '乙', 'open', {}, T0, half); richAct(s, '乙', 'roll', { seq: 1 }, T0, half); expect(s.players['甲'].news.length + (s.log.some(e => e.k === 'beast') ? 1 : 0)).toBeGreaterThan(0);
    const v = richView(s, '乙', ['甲'], T0); expect(JSON.stringify(v)).not.toContain('甲'); expect(v.tiles[6]).toMatchObject({ o: '同事', lv: 1 }); expect(richView(s, '', [], T0)).toMatchObject({ you: null, rows: [{}, {}] });
  });
  it('結算後不能擲，前面的人領得到獎；試玩季沒有', () => {
    const s = richNew(T0), end = Date.UTC(2027, 1, 5, 10) + 1; richAct(s, '甲', 'open', {}, T0, half); s.players['甲'].plays = 12;
    expect(richAct(s, '甲', 'claim', {}, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'roll', { seq: 1 }, end, half).ok).toBe(false); expect(richAct(s, '甲', 'claim', {}, end, half)).toMatchObject({ ok: true, prize: 3000 });
    expect(richView(s, '甲', [], end)).toMatchObject({ season: { over: true }, you: { prize: 3000 } }); expect(richNew(Date.UTC(2027, 0, 5)).season).toBe('trial');
  });
  it('舊的 26 站棋盤換成新地圖：店、現金、骰子都留著', () => {
    const s = richNew(T0); s.tiles = Array(26).fill(null); s.tiles[25] = { o: '甲', lv: 2, v: 6000, at: T0, end: T0 + 9e7 }; delete (s as Partial<RichState>).blocks;
    s.players['甲'] = { cash: 1234, pos: 25, rolls: 3, day: Math.floor((T0 + 288e5) / 864e5), seq: 7, last: [], can: true, guard: 1, laps: 2, toll: 5, plays: 7, today: 2, news: [], bless: 0 } as never;
    const v = richView(s, '甲', [], T0); expect(v.tiles).toHaveLength(48); expect(v.tiles[42]).toMatchObject({ o: '甲', lv: 2, mine: true }); expect(v.you).toMatchObject({ cash: 1234, pos: 42, rolls: 6, bag: ['pick', 'block'] });
    expect(richAct(s, '甲', 'roll', { seq: 8, step: 3 }, T0, half)).toMatchObject({ ok: true }); expect(s.players['甲']).toMatchObject({ bag: ['block'], rolls: 5, pos: 45 }); expect(richAct(s, '甲', 'roll', { seq: 9, step: 3 }, T0, half).ok).toBe(false);
  });
  it('擲筊重送不多擲、渡船、買道具、路障黏住別人', () => {
    const s = richNew(T0); for (const n of ['甲', '乙']) richAct(s, n, 'open', {}, T0, half); const p = s.players['甲']; p.pos = 15; p.act = { k: 'cup', n: 0, v: 0, t: 0 };
    const c0 = p.cash; expect(richAct(s, '甲', 'cup', { t: 1 }, T0, half).ev![0]).toMatchObject({ r: 'yes', n: 1 }); const again = richAct(s, '甲', 'cup', { t: 1 }, T0, () => .9); expect(again.ev![0]).toMatchObject({ r: 'yes', n: 1 });
    richAct(s, '甲', 'cup', { go: false }, T0, half); expect(p.cash).toBeGreaterThan(c0); expect(richAct(s, '甲', 'cup', { t: 2 }, T0, half).ok).toBe(false);
    p.pos = 12; p.act = { k: 'ferry' }; expect(richAct(s, '甲', 'ferry', {}, T0, half).ok).toBe(true); expect(p.pos).toBe(38); expect(richAct(s, '甲', 'ferry', {}, T0, half).ok).toBe(false);
    p.pos = 5; p.act = { k: 'store' }; expect(richAct(s, '甲', 'store', { id: 'block', cost: 480 }, T0, half)).toMatchObject({ ok: true }); expect(richAct(s, '甲', 'use', { id: 'block', i: 3 }, T0, half).ok).toBe(true); expect(richView(s, '乙', ['甲'], T0).blocks).toEqual([{ i: 3, o: '同事' }]);
    richAct(s, '乙', 'roll', { seq: 1 }, T0, half); expect(s.players['乙'].pos).toBe(3); expect(s.blocks).toEqual({}); expect(p.news.find(e => e.k === 'stop')).toMatchObject({ i: 3 });
  });
  it('顧店、任務領骰子、只看棋盤也會補骰子；別人看不到你的貨', () => {
    const s = richNew(T0), H = 3600000; for (const n of ['甲', '乙']) richAct(s, n, 'open', {}, T0, half); const p = s.players['甲']; p.rolls = 0; expect(richView(s, '甲', [], T0 + 2.5 * H).you).toMatchObject({ rolls: 2, next: T0 + 3 * H, home: { lv: 1, v: 2000 } });
    s.tiles[1] = { o: '甲', lv: 1, v: 1000, at: T0, end: T0 + 48 * H }; expect(richAct(s, '甲', 'stock', { i: 1, m: 0, cost: 1, v: 1 }, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'stock', { i: 1, m: 9, cost: 1, v: 1 }, T0, half).ok).toBe(false);
    const q = batch(s, '甲', 1, 0, T0)!; expect(richAct(s, '甲', 'stock', { i: 1, m: 0, cost: q.c, v: q.v }, T0, half)).toMatchObject({ ok: true, deal: { k: 'stock' } }); expect(richView(s, '甲', [], T0).tiles[1]).toHaveProperty('biz'); expect(richView(s, '乙', [], T0).tiles[1]).not.toHaveProperty('biz');
    expect(richAct(s, '甲', 'collect', { i: -1 }, T0, half).ok).toBe(false); expect(richAct(s, '甲', 'collect', { i: -1 }, T0 + H, half)).toMatchObject({ ok: true, deal: { k: 'collect', cost: q.v } }); expect(richAct(s, '甲', 'build', { i: 48, cost: 1200 }, T0 + H, half).ok).toBe(true); expect(p.home).toMatchObject({ lv: 2, v: 3200 });
    expect(richAct(s, '甲', 'reward', { i: 0 }, T0 + H, half).ok).toBe(false); for (const k of ['roll', 'zone', 'lap']) p.task!.c[k] = 9; const n = p.rolls; expect(richAct(s, '甲', 'reward', { i: 0 }, T0 + H, half).ok).toBe(true); expect(p.rolls).toBe(n + 1); expect(richAct(s, '甲', 'reward', { i: 0 }, T0 + H, half).ok).toBe(false);
  });
});
