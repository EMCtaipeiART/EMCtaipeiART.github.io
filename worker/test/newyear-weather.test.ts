import { beforeEach, describe, expect, it } from 'vitest';
import champi from './fixtures/typhoon-champi.xml?raw';
import { skyKind, skyReset, taipeiSky, typhoonIn } from '../src/newyear-weather';

const at = (d: number, h: number, m = 0) => Date.UTC(2026, 9, d, h - 8, m), meteo = (code: number, t = 16.6) => ({ current: { temperature_2m: t, weather_code: code, wind_speed_10m: 3 }, daily: { sunrise: ['2026-12-31T06:38'], sunset: ['2026-12-31T17:14'] } });
const net = (o: { code?: number; xml?: string; down?: boolean; calls?: string[] }) => (async (u: string) => { o.calls?.push(u); if (o.down) throw new Error('down'); return u.includes('open-meteo') ? Response.json(meteo(o.code ?? 0)) : new Response(o.xml ?? '<feed></feed>'); }) as unknown as typeof fetch;
describe('走春牧羊的天氣', () => {
  beforeEach(skyReset);
  it('天氣代碼分類', () => { expect([0, 1, 2, 3, 45, 51, 61, 63, 65, 80, 82, 95, 99].map(skyKind)).toEqual(['sun', 'sun', 'part', 'gray', 'fog', 'rain', 'rain', 'rain', 'heavy', 'rain', 'heavy', 'storm', 'storm']); });
  it('颱風天只看台北有沒有在陸上警戒裡（2026 年 10 月薔琵的真實警報）', () => {
    expect(typhoonIn(champi, at(22, 9))).toBe('');          // 只有海上警報
    expect(typhoonIn(champi, at(22, 15))).toBe('');         // 陸上警報，還沒有台北
    expect(typhoonIn(champi, at(22, 18))).toBe('薔琵');     // 臺灣各地區
    expect(typhoonIn(champi, at(23, 0, 30))).toBe('薔琵');  // 上午 12 點那一報
    expect(typhoonIn(champi, at(24, 13, 30))).toBe('薔琵'); // 列出臺北
    expect(typhoonIn(champi, at(24, 15))).toBe('');         // 陸上解除，剩海上
    expect(typhoonIn(champi, at(24, 21))).toBe(''); expect(typhoonIn(champi, at(30, 9))).toBe(''); expect(typhoonIn('', at(30, 9))).toBe('');
  });
  it('查一次大家共用 10 分鐘；斷線用上一次的，太久就當作不知道', async () => {
    const T = at(30, 12), calls: string[] = []; const s = await taipeiSky(T, net({ code: 61, calls })); expect(s).toMatchObject({ k: 'rain', t: 17, rise: 398, set: 1034 }); await taipeiSky(T + 300000, net({ code: 0, calls })); expect(calls.length).toBe(2); expect(calls.join()).not.toMatch(/token|@/);
    expect((await taipeiSky(T + 70 * 60000, net({ down: true })))?.k).toBe('rain'); expect(await taipeiSky(T + 200 * 60000, net({ down: true }))).toBeNull(); expect((await taipeiSky(T + 210 * 60000, net({ code: 3 })))?.k).toBe('gray');
  });
  it('颱風警報蓋過一般天氣', async () => { expect(await taipeiSky(at(23, 9), net({ code: 63, xml: champi }))).toMatchObject({ k: 'typhoon', ty: '薔琵', t: 17 }); });
});
