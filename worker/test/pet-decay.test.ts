import { describe, expect, it } from 'vitest';
import { pixelPetDecay } from '../src/database-coordinator';

const at = (d: string) => Date.parse(d + 'T12:00:00+08:00');
describe('寵物感情下降', () => {
  it('隔一個上班日內不扣', () => { expect(pixelPetDecay(50, at('2026-12-14'), at('2026-12-15'), 3)).toBe(50); });
  it('週末不算', () => { expect(pixelPetDecay(50, at('2026-12-18'), at('2026-12-21'), 3)).toBe(50); });
  it('一週沒照顧扣 4 天', () => { expect(pixelPetDecay(50, at('2026-12-14'), at('2026-12-21'), 3)).toBe(38); });
  it('不會變負數', () => { expect(pixelPetDecay(5, at('2026-12-14'), at('2027-03-01'), 3)).toBe(0); });
  it('沒有紀錄時間的舊資料從改制日起算', () => { expect(pixelPetDecay(50, 0, at('2026-12-11'), 3)).toBe(50); });
});
