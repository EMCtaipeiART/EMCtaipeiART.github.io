import { describe, expect, it } from 'vitest';
import { GAME_GOLD_DAILY_CAP, readWallet, syncGold } from '../src/game-gold';

describe('頭頭是道 遊戲幣同步', () => {
  it('不併入舊餘額、賺的算進每日上限、同一批重送不重複', () => {
    const now = Date.UTC(2026, 11, 17, 4);
    const wallet = readWallet(undefined, now);
    const first = syncGold(wallet, 'heads', { id: 'abc123', earn: 300, spend: 0, first: 999_999 }, now);
    expect(first.awarded).toBe(300);
    expect(wallet.balance).toBe(300);
    expect(wallet.today).toBe(300);
    const again = syncGold(wallet, 'heads', { id: 'abc123', earn: 300, spend: 100, first: 999_999 }, now);
    expect(again.awarded).toBe(0);
    expect(wallet.balance).toBe(200);
    const big = syncGold(wallet, 'heads', { id: 'def456', earn: 99_999, spend: 0, first: 0 }, now);
    expect(big.capped).toBe(true);
    expect(wallet.today).toBe(GAME_GOLD_DAILY_CAP);
  });
});
