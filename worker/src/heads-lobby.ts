// 頭頭是道雙人「等待名單」（2026-12-24 Machi：即時對戰不要房間碼，畫面直接列出誰在等、按連線就玩）。
// 打開雙人視窗的人會自己開一個中繼房間（DuelRoom）並登記在這裡；別人按「連線」就用名單上的房間碼加入。
// 只放在 Durable Object 記憶體：短暫狀態，DO 重啟就清空，前端每 8 秒會重新登記。
export interface LobbyEntry { name: string; main: string; lv: number; kind: 'classic' | 'stage'; room: string; stage: number; diff: string; at: number }
export const LOBBY_TTL = 25_000;
const name12 = (v: unknown) => String(v ?? '').trim().slice(0, 12);

export function lobbyPrune(map: Map<string, LobbyEntry>, now: number) {
  for (const [k, v] of map) if (now - v.at > LOBBY_TTL) map.delete(k);
}
export function lobbyWait(map: Map<string, LobbyEntry>, me: string, p: Record<string, unknown>, now: number): string {
  const room = String(p.room ?? '').toUpperCase();
  if (!/^H[A-Z0-9]{5}$/.test(room)) return '房間不正確';
  const diff = ['easy', 'normal', 'hell'].includes(String(p.diff)) ? String(p.diff) : 'easy';
  map.set(me, { name: me, main: name12(p.main), lv: Math.max(1, Math.min(99, Math.floor(Number(p.lv)) || 1)),
    kind: p.kind === 'stage' ? 'stage' : 'classic', room, stage: Math.max(1, Math.min(200, Math.floor(Number(p.stage)) || 1)), diff, at: now });
  if (map.size > 200) { const oldest = [...map.values()].sort((a, b) => a.at - b.at)[0]; map.delete(oldest.name); }
  return '';
}
/** 同一種模式、不是自己、最新的在前 */
export function lobbyList(map: Map<string, LobbyEntry>, me: string, kind: unknown, now: number): LobbyEntry[] {
  lobbyPrune(map, now);
  const k = kind === 'stage' ? 'stage' : 'classic';
  return [...map.values()].filter(e => e.kind === k && e.name !== me).sort((a, b) => b.at - a.at).slice(0, 30);
}
