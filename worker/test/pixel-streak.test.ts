import { describe, expect, it } from 'vitest';
import { pixelOfficeStreakCalendar } from '../src/database-coordinator';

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
