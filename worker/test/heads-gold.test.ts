import { describe, expect, it } from 'vitest';
import { GAME_GOLD_DAILY_CAP, HEADS_DAILY_SANITY, readWallet, syncGold } from '../src/game-gold';

describe('頭頭是道 遊戲幣同步', () => {
  it('不併入舊餘額、不佔小遊戲每日上限（自己一天 30,000）、同一批重送不重複', () => {
    const now = Date.UTC(2026, 11, 17, 4);
    const wallet = readWallet(undefined, now);
    const first = syncGold(wallet, 'heads', { id: 'abc123', earn: 300, spend: 0, first: 999_999 }, now);
    expect(first.awarded).toBe(300);
    expect(wallet.balance).toBe(300);
    expect(wallet.today).toBe(0);   // 2026-12-20 起頭頭是道不算進小遊戲每日 5,000 上限
    expect(wallet.headsToday).toBe(300);
    const again = syncGold(wallet, 'heads', { id: 'abc123', earn: 300, spend: 100, first: 999_999 }, now);
    expect(again.awarded).toBe(0);
    expect(wallet.balance).toBe(200);
    const big = syncGold(wallet, 'heads', { id: 'def456', earn: 8_000, spend: 0, first: 0 }, now);
    expect(big.awarded).toBe(8_000);   // 超過 5,000 也照領
    expect(big.capped).toBe(false);
    const huge = syncGold(wallet, 'heads', { id: 'ghi789', earn: HEADS_DAILY_SANITY, spend: 0, first: 0 }, now);
    expect(huge.capped).toBe(true);
    expect(wallet.headsToday).toBe(HEADS_DAILY_SANITY);
    expect(wallet.today).toBe(0);
    expect(HEADS_DAILY_SANITY).toBe(30_000);
    expect(syncGold(wallet, 'kart', { id: 'k1', earn: 99_999, spend: 0, first: 0 }, now).awarded).toBe(GAME_GOLD_DAILY_CAP);   // 其他小遊戲照舊
  });
});
