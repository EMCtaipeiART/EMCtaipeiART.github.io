import { describe, expect, it } from 'vitest';
import { pixelOfficeMergeStreak, pixelOfficeStreakCalendar } from '../src/database-coordinator';

const at = (date: string) => Date.parse(date + 'T04:00:00Z');

describe('連續上線日曆', () => {
  it('週一的上一個上班日是上週五，週末不是上班日', () => {
    expect(pixelOfficeStreakCalendar(at('2026-11-30'))).toEqual({ today: '2026-11-30', workday: true, prev: '2026-11-27' });
    expect(pixelOfficeStreakCalendar(at('2026-11-28'))).toEqual({ today: '2026-11-28', workday: false, prev: '2026-11-27' });
  });
  it('國定假日不是上班日，隔天的上一個上班日要跳過它', () => {
    expect(pixelOfficeStreakCalendar(at('2026-10-09')).workday).toBe(false);
    expect(pixelOfficeStreakCalendar(at('2026-10-12'))).toEqual({ today: '2026-10-12', workday: true, prev: '2026-10-08' });
  });
});

describe('連續上線天數以伺服器為準', () => {
  it('同一天多台裝置、回報天數再大，都只算一次', () => {
    let state: Record<string, unknown> = { streak: 3, streakAt: '20261204' };
    state = { ...state, ...pixelOfficeMergeStreak(state, 0, at('2026-12-07')) };
    expect(state.streak).toBe(4);
    state = { ...state, ...pixelOfficeMergeStreak(state, 5, at('2026-12-07')) };   // 另一台裝置先拿到 4 又自己 +1 回報 5
    state = { ...state, ...pixelOfficeMergeStreak(state, 99, at('2026-12-07')) };
    expect(state.streak).toBe(4);
    expect(state.streakAt).toBe('20261207');
  });
  it('斷掉後從 1 開始；週末不加也不斷', () => {
    expect(pixelOfficeMergeStreak({ streak: 9, streakAt: '20261201' }, 20, at('2026-12-07')).streak).toBe(1);
    expect(pixelOfficeMergeStreak({ streak: 9, streakAt: '20261204' }, 20, at('2026-12-05')).streak).toBe(9);
    expect(pixelOfficeMergeStreak({}, 30, at('2026-12-07')).streak).toBe(1);
  });
  it('舊資料的 YYYY-MM-DD 日期也接得上', () => {
    expect(pixelOfficeMergeStreak({ streak: 2, streakAt: '2026-12-04' }, 0, at('2026-12-07')).streak).toBe(3);
  });
});
