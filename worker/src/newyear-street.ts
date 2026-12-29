/** 年貨大街「誰在線上」：每支手機定時回報自己在大街還是在玩哪一款。
 *  只放在 Durable Object 記憶體，不寫檔、不留紀錄；重啟就清空，前端下一次回報會自己補上。
 *  名字只給登入的人看，沒登入只拿得到人數（和其他遊戲的線上名單同一個規矩）。 */
export type StreetSpot = { at: string; wait: boolean; seen: number };
export const STREET_TTL = 50_000;
const PLACES = ['hall', 'rain', 'sheep', 'beast', 'grab', 'dish', 'tile', 'pin', 'poke', 'ring', 'scoop', 'rich'];

export function streetBeat(map: Map<string, StreetSpot>, me: string, payload: Record<string, unknown>, hidden: string[], now: number) {
  for (const [name, spot] of map) if (now - spot.seen > STREET_TTL) map.delete(name);
  if (me && payload.op === 'bye') map.delete(me);
  else if (me) {
    const at = PLACES.includes(String(payload.at)) ? String(payload.at) : 'hall';
    map.set(me, { at, wait: payload.wait === true && (at === 'grab' || at === 'dish'), seen: now });
  }
  const others = [...map].filter(([name]) => name !== me && !hidden.includes(name));
  return { count: others.length + (me && map.has(me) ? 1 : 0), people: me ? others.map(([name, s]) => ({ name, at: s.at, ...(s.wait ? { wait: true } : {}) })) : [] };
}
