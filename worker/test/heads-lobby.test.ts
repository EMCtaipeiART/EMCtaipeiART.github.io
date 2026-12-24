import { describe, expect, it } from 'vitest';
import { LOBBY_TTL, lobbyList, lobbyWait, type LobbyEntry } from '../src/heads-lobby';

describe('頭頭是道 等待名單', () => {
  it('登記、只看同模式的別人、過期自動消失', () => {
    const m = new Map<string, LobbyEntry>(), now = 1_000_000;
    expect(lobbyWait(m, 'Machi', { room: 'bad' }, now)).toBe('房間不正確');
    expect(lobbyWait(m, 'Machi', { room: 'HABC12', kind: 'classic', main: 'Machi', lv: 3 }, now)).toBe('');
    expect(lobbyWait(m, 'Anna', { room: 'HXYZ34', kind: 'stage', stage: 7, diff: 'hell' }, now)).toBe('');
    expect(lobbyList(m, 'Leona', 'classic', now).map(e => e.name)).toEqual(['Machi']);
    expect(lobbyList(m, 'Machi', 'classic', now)).toHaveLength(0);
    const st = lobbyList(m, 'Leona', 'stage', now)[0];
    expect([st.stage, st.diff]).toEqual([7, 'hell']);
    expect(lobbyList(m, 'Leona', 'classic', now + LOBBY_TTL + 1)).toHaveLength(0);
  });
});
