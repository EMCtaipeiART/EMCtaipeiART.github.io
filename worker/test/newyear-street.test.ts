import { describe, expect, it } from 'vitest';
import { STREET_TTL, streetBeat, type StreetSpot } from '../src/newyear-street';

describe('年貨大街 誰在線上', () => {
  it('看得到別人在哪一款，看不到自己；沒登入只有人數', () => {
    const m = new Map<string, StreetSpot>(), t = 1_000_000;
    streetBeat(m, 'Machi', { at: 'hall' }, [], t); streetBeat(m, 'Anna', { at: 'grab', wait: true }, [], t); streetBeat(m, 'Leona', { at: 'beast', wait: true }, [], t);
    expect(streetBeat(m, 'Machi', { at: 'hall' }, [], t)).toEqual({ count: 3, people: [{ name: 'Anna', at: 'grab', wait: true }, { name: 'Leona', at: 'beast' }] });
    expect(streetBeat(m, '', { at: 'tile' }, [], t)).toEqual({ count: 3, people: [] });
    expect(m.size).toBe(3);
  });
  it('換遊戲、離開、逾時、隱藏名單、亂填的地點', () => {
    const m = new Map<string, StreetSpot>(), t = 1_000_000;
    streetBeat(m, 'Anna', { at: 'rain' }, [], t); streetBeat(m, 'Anna', { at: '<b>' }, [], t);
    expect(streetBeat(m, 'Machi', {}, [], t).people).toEqual([{ name: 'Anna', at: 'hall' }]);
    expect(streetBeat(m, 'Machi', {}, ['Anna'], t)).toEqual({ count: 1, people: [] });
    streetBeat(m, 'Anna', { op: 'bye' }, [], t); expect(m.has('Anna')).toBe(false);
    streetBeat(m, 'Anna', { at: 'dish' }, [], t); expect(streetBeat(m, 'Machi', {}, [], t + STREET_TTL + 1).people).toEqual([]);
  });
});
