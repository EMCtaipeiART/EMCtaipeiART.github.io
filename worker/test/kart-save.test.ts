import { describe, expect, it } from 'vitest';
import { cleanKartSave, kartPower } from '../src/kart-save';

describe('kart save', () => {
  it('accepts a first save that has no wallet batch yet', () => {
    for (const raw of [{}, null, { v: 3, coins: 191, st: { races: 2, best: 12000, drift: 20000 } }, { gold: {} }, { gold: null }]) {
      expect(() => cleanKartSave(raw)).not.toThrow();
      expect(cleanKartSave(raw).gold).toBeUndefined();
    }
    expect(cleanKartSave({ st: { drift: 40000 } }).st.drift).toBe(40000);
    expect(kartPower(cleanKartSave({}))).toBe(100);
  });
  it('keeps a valid wallet batch', () => {
    expect(cleanKartSave({ gold: { id: 'abc123def', earn: 5, spend: 1, shown: 9, first: 0 } }).gold).toEqual({ id: 'abc123def', earn: 5, spend: 1, shown: 9, first: 0 });
  });
});

describe('kart chairs', () => {
  it('keeps bought chairs and rejects unknown ones', () => {
    const s = cleanKartSave({ chairs: ['throne', 'hack', 'throne'], chair: 'throne' });
    expect(s.chairs).toEqual(['mesh', 'race', 'shell', 'throne']);
    expect(s.chair).toBe('throne');
    expect(kartPower(s)).toBe(120);
    expect(cleanKartSave({ chair: 'rocket' }).chair).toBe('mesh');
  });
});

describe('kart career', () => {
  it('converts old upgrade levels once and clamps stars', () => {
    const old = cleanKartSave({ up: { spd: 5, acc: 2 } });
    expect(old.up.spd).toBe(15);
    expect(old.up.acc).toBe(6);
    expect(cleanKartSave(old).up.spd).toBe(15);
    const s = cleanKartSave({ uv: 2, up: { spd: 99 }, stars: { s1: 9, s12: 2, s13: 3, hack: 1 } });
    expect(s.up.spd).toBe(20);
    expect(s.stars).toEqual({ s1: 3, s12: 2 });
    expect(kartPower(s)).toBe(100 + 400 + 150);
  });
});
