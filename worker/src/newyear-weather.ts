/** 走春牧羊的天氣：台北現在的天氣。所有人共用一份，只放記憶體，不寫檔。
 *  天氣、日出日落：Open-Meteo（免金鑰，10 分鐘更新）。颱風：災防科技中心公開警報裡的氣象署颱風警報（30 分鐘更新），陸上警戒有列到臺北才算颱風天。
 *  送出去的只有台北的座標，沒有任何使用者資料。 */
export type SkyKind = 'sun' | 'part' | 'gray' | 'fog' | 'rain' | 'heavy' | 'storm' | 'typhoon';
/** k 種類、t 溫度、rise／set 日出日落（當天第幾分鐘）、ty 颱風名字、at 什麼時候查的 */
export type Sky = { k: SkyKind; t: number; rise: number; set: number; ty?: string; at: number };
const MIN = 60_000, METEO = 'https://api.open-meteo.com/v1/forecast?latitude=25.05&longitude=121.54&current=temperature_2m,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=Asia%2FTaipei&forecast_days=1', ALERT = 'https://alerts.ncdr.nat.gov.tw/RssAtomFeed.ashx?AlertType=5';

/** WMO 天氣代碼 → 遊戲裡的天氣 */
export function skyKind(code: number): SkyKind {
  if (code >= 95) return 'storm'; if ([65, 67, 75, 82, 86].includes(code)) return 'heavy'; if (code >= 51) return 'rain'; if (code === 45 || code === 48) return 'fog'; return code >= 3 ? 'gray' : code === 2 ? 'part' : 'sun';
}
/** 「2026/10/22 下午 12:30:00」→ 毫秒 */
const when = (s: string) => { const m = /(\d+)\/(\d+)\/(\d+) (上午|下午) (\d+):(\d+)/.exec(s); return m ? Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[5]! % 12 + (m[4] === '下午' ? 12 : 0) - 8, +m[6]!) : 0; };
/** 現在台北有沒有陸上颱風警報：每個颱風只看最新一報，沒有回空字串 */
export function typhoonIn(xml: string, now: number): string {
  const last = new Map<string, { from: number; to: number; name: string; land: string; end: boolean }>();
  for (const e of xml.split('<entry>').slice(1)) {
    const pick = (t: string) => new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(e)?.[1] || '', body = pick('summary'), m = /^\s*[\d-]*?(SEA|LAND|END)(\d{1,2})[A-Z-]+([一-龥]+)/.exec(body); if (!m) continue;
    const from = when(pick('cap:effective')), old = last.get(m[2]!); if (from > now || (old && old.from > from)) continue;
    last.set(m[2]!, { from, to: when(pick('cap:expires')), name: m[3]!, land: /陸上：([^。]*)。/.exec(body)?.[1] || '', end: m[1] === 'END' || pick('cap:msgType') === 'Cancel' });
  }
  for (const q of last.values()) if (!q.end && q.to > now && /[臺台]北|[臺台]灣各地區|全[臺台]|北部地區/.test(q.land)) return q.name; return '';
}
const day = (s: unknown, d: number) => { const m = /T(\d+):(\d+)/.exec(String(s)); return m ? +m[1]! * 60 + +m[2]! : d; };
let sky: Sky | null = null, tried = 0, alert = { ty: '', at: 0 }, busy: Promise<void> | null = null;
async function load(now: number, get: typeof fetch) {
  const ask = async (u: string) => { const r = await get(u, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(String(r.status)); return r; };
  await Promise.all([
    ask(METEO).then(r => r.json()).then(j => { const q = j as { current: { temperature_2m: number; weather_code: number; wind_speed_10m: number }; daily: { sunrise: string[]; sunset: string[] } }, c = q.current; if (!Number.isFinite(c.temperature_2m) || !Number.isFinite(c.weather_code)) throw new Error('empty'); sky = { k: skyKind(c.weather_code), t: Math.round(c.temperature_2m), rise: day(q.daily.sunrise[0], 360), set: day(q.daily.sunset[0], 1080), at: now }; }).catch(() => {}),
    now - alert.at < 30 * MIN ? null : ask(ALERT).then(r => r.text()).then(x => { if (!x.includes('<feed')) throw new Error('empty'); alert = { ty: typhoonIn(x, now), at: now }; }).catch(() => { if (now - alert.at > 6 * 60 * MIN) alert.ty = ''; }),
  ]);
}
/** 查不到就用上一次的，超過 3 小時就當作不知道（前台照一般晴天） */
export async function taipeiSky(now: number, get: typeof fetch = fetch): Promise<Sky | null> {
  if (now - tried > (sky && now - sky.at < 20 * MIN ? 10 : 2) * MIN && !busy) { tried = now; busy = load(now, get).finally(() => { busy = null; }); }
  if (busy && (!sky || now - sky.at > 60 * MIN)) await busy;
  if (!sky || now - sky.at > 180 * MIN) return alert.ty ? { k: 'typhoon', t: NaN, rise: 360, set: 1080, ty: alert.ty, at: now } : null;
  return alert.ty ? { ...sky, k: 'typhoon', ty: alert.ty } : sky;
}
export const skyReset = () => { sky = null; tried = 0; alert = { ty: '', at: 0 }; };
