import { describe, expect, it } from 'vitest';
import { cleanChairProf } from '../src/minigame-board';

describe('椅戰到底 public profile', () => {
  it('clamps values and rejects bad ids', () => {
    const p = cleanChairProf({ rank: 99, chair: '<b>', weapon: 'laser', power: -5, best: 9, hist: [{ dmg: 1e12, n: 9, win: 1 }] });
    expect(p.rank).toBe(60);
    expect(p.chair).toBe('std');
    expect(p.weapon).toBe('laser');
    expect(p.power).toBe(0);
    expect(p.best).toBe(3);
    expect(p.hist[0].dmg).toBe(1e8);
    expect(p.hist[0].n).toBe(4);
  });
  it('keeps server-side history and best values when the client omits them', () => {
    const prev = cleanChairProf({ mvp: 3, dmgBest: 5000, hist: [{ at: 1, win: 1, fl: 3, dmg: 5000, k: 80, mvp: 1, n: 2, s: 600 }] });
    const next = cleanChairProf({ mvp: 0, dmgBest: 10 }, prev);
    expect(next.mvp).toBe(3);
    expect(next.dmgBest).toBe(5000);
    expect(next.hist).toHaveLength(1);
  });
});
