import { describe, expect, it } from 'vitest';
import { CHAL_TTL, challengesFor, createChallenge, prune, replyChallenge, type HeadsChallenge } from '../src/heads-challenge';

describe('頭頭是道 挑戰書', () => {
  const now = Date.UTC(2026, 11, 24, 4);
  it('發起：只限經典、不能挑戰自己、要有分數、每人最多 10 張', () => {
    const list: HeadsChallenge[] = [];
    expect(createChallenge(list, 'Machi', { to: 'Machi', score: 100 }, now, 'a')).toBe('不能挑戰自己');
    expect(createChallenge(list, 'Machi', { score: 0 }, now, 'a')).toBe('這局沒有分數');
    const c = createChallenge(list, 'Machi', { to: 'Anna', score: 90000, gold: 90, mode: 'stage', stage: 9 }, now, 'a') as HeadsChallenge;
    expect(c.mode).toBe('classic');
    expect(c.stage).toBe(0);
    expect(c.gold).toBe(90);
    for (let i = 0; i < 10; i++) list.push({ ...c, id: 'x' + i });
    expect(typeof createChallenge(list, 'Machi', { score: 5 }, now, 'b')).toBe('string');
  });
  it('應戰：只收一位，指定對象才能應戰，自己不能應戰', () => {
    const c = createChallenge([], 'Machi', { to: 'Anna', score: 90000, gold: 90 }, now, 'a') as HeadsChallenge;
    expect(replyChallenge(c, 'Machi', { score: 1 }, now)).toBe('這是你自己發的挑戰書');
    expect(replyChallenge(c, 'Leona', { score: 1 }, now)).toBe('這張挑戰書不是給你的');
    expect(challengesFor([c], 'Anna').incoming).toHaveLength(1);
    expect(replyChallenge(c, 'Anna', { score: 70000, gold: 70 }, now)).toBe('');
    expect(replyChallenge(c, 'Anna', { score: 1 }, now)).toBe('你已經應戰過了');
    const open = createChallenge([], 'Machi', { score: 5 }, now, 'b') as HeadsChallenge;
    replyChallenge(open, 'Anna', { score: 6 }, now);
    expect(replyChallenge(open, 'Leona', { score: 7 }, now)).toBe('已經有人應戰過這張挑戰書了');
    const v = challengesFor([c, open], 'Anna');
    expect(v.incoming).toHaveLength(0);
    expect(v.answered).toHaveLength(2);
    expect(challengesFor([c, open], 'Machi').mine).toHaveLength(2);
  });
  it('7 天後清掉', () => {
    const c = createChallenge([], 'Machi', { score: 5 }, now, 'a') as HeadsChallenge;
    expect(prune([c], now + CHAL_TTL - 1)).toHaveLength(1);
    expect(prune([c], now + CHAL_TTL)).toHaveLength(0);
  });
});
