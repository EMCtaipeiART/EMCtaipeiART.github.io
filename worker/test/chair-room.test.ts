import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const stub = (name: string) => (env.MINIGAME_BOARD as any).getByName(name);

describe('椅戰到底公開房間', () => {
  it('房主開房後大廳看得到，關房後消失；別人不能用房號蓋掉', async () => {
    const s = stub('chair-room-a');
    await s.chairRoom({ op: 'open', room: 'ABC234', key: 'k1aaaaaaaa', n: 1, ot: 2, state: 'wait', host: 'Machi' });
    let r = await s.chairRoom({});
    expect(r.body.rooms).toEqual([{ room: 'ABC234', host: 'Machi', n: 1, ot: 2, state: 'wait' }]);
    const bad = await s.chairRoom({ op: 'close', room: 'ABC234', key: 'other00000' });
    expect(bad.status).toBe(409);
    await s.chairRoom({ op: 'open', room: 'ABC234', key: 'k1aaaaaaaa', n: 3, state: 'play', host: '未登入' });
    r = await s.chairRoom({});
    expect(r.body.rooms[0]).toMatchObject({ n: 3, state: 'play', host: '訪客' });
    await s.chairRoom({ op: 'close', room: 'ABC234', key: 'k1aaaaaaaa' });
    r = await s.chairRoom({});
    expect(r.body.rooms).toEqual([]);
  });
  it('壞房號不登記', async () => {
    const r = await stub('chair-room-b').chairRoom({ op: 'open', room: 'MQ<1', key: 'k1aaaaaaaa' });
    expect(r.status).toBe(400);
  });
});
