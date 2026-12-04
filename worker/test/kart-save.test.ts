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
