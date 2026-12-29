import { env, runInDurableObject, SELF } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';

const NOON = Date.UTC(2026, 11, 24, 4, 0, 0);   // 台北 2026-12-24 12:00
const T = { now: NOON };
const stub = () => (env.MINIGAME_BOARD as any).getByName('playlog');
const inst = <R>(fn: (i: any) => R | Promise<R>) => (runInDurableObject as any)(stub(), (i: any) => fn(i)) as Promise<R>;
const id = (c: string) => c.repeat(32);
const beat = (sid: string, game: string, secs: number, account = '', device = id('d')) => stub().playBeat({ beat: { sid: id(sid), game, device, secs, touch: false }, account, ip: '10.0.0.1' });
const stats = (req: Record<string, unknown> = {}) => stub().playStats({ days: 7, ...req }) as Promise<any>;

beforeEach(async () => { T.now = NOON; await inst(i => { i.clock = () => T.now; i.sql().exec('DELETE FROM plays'); }); });

describe('play log', () => {
  it('同一段心跳只留最大的時長，灌水被真實經過時間擋住', async () => {
    expect((await beat('1', 'kart', 10, 'Anna')).status).toBe(200);
    T.now += 30_000; await beat('1', 'kart', 40);
    expect((await stats()).total).toMatchObject({ plays: 1, secs: 40, staff: 1, guests: 0 });
    await beat('1', 'kart', 9000); await beat('1', 'kart', 5);
    expect((await stats()).total.secs).toBe(55);
    await beat('2', 'kart', 9000);
    expect((await stats()).recent[0].secs).toBeLessThanOrEqual(90);
  });
  it('同仁與訪客分開，登入者不留裝置碼', async () => {
    await beat('1', 'merge', 60, 'Anna'); await beat('2', 'merge', 30); await beat('3', 'kart', 20); await beat('4', 'kart', 20, '', id('e'));
    const all = await stats();
    expect(all.total).toMatchObject({ plays: 4, players: 3, staff: 1, guests: 2, secs: 130 });
    expect(all.people[0]).toMatchObject({ name: 'Anna', guest: false, secs: 60 });
    expect(all.people[1]).toMatchObject({ name: '訪客 #dddd', guest: true, secs: 50, games: [{ id: 'merge', secs: 30, plays: 1 }, { id: 'kart', secs: 20, plays: 1 }] });
    expect(JSON.stringify(all)).not.toContain(id('d'));
    expect(await inst(i => i.sql().exec("SELECT device FROM plays WHERE account = 'Anna'").one().device)).toBe('');
    expect((await stats({ who: 'guest' })).total).toMatchObject({ players: 2, staff: 0 });
    expect((await stats({ game: 'kart' })).total).toMatchObject({ plays: 2, secs: 40 });
  });
  it('人氣排行、台北日期、時段與隔天回來玩', async () => {
    T.now = NOON - 86_400_000; await beat('1', 'kart', 60, 'Anna');
    T.now = Date.UTC(2026, 11, 23, 17, 0, 0); await beat('2', 'kart', 60, 'Anna');   // 台北 12/24 01:00
    T.now = NOON; await beat('3', 'kart', 60, 'Leona'); await beat('4', 'merge', 60, 'Leona');
    const s = await stats();
    expect(s.games[0]).toMatchObject({ id: 'kart', score: 100, players: 2, plays: 3, returning: 1 });
    expect(s.games[1]).toMatchObject({ id: 'merge', players: 1, returning: 0 });
    expect(s.daily).toHaveLength(7);
    expect(s.daily.at(-1)).toMatchObject({ day: '2026-12-24', plays: 3 });
    expect(s.daily.at(-2)).toMatchObject({ day: '2026-12-23', plays: 1 });
    expect(s.hours[0].plays).toBe(1);
    const today = await stats({ days: 1 });
    expect(today.total.plays).toBe(3); expect(today.previous.plays).toBe(1);
  });
  it('年貨大街每一款分開，也能合起來看', async () => {
    await beat('1', 'newyear', 20, 'Anna'); await beat('2', 'ny-pin', 40, 'Anna'); await beat('3', 'ny-ring', 30, 'Leona'); await beat('4', 'kart', 50, 'Leona');
    const s = await stats(); expect(s.games.find((g: any) => g.id === 'ny-pin')).toMatchObject({ title: '年貨大街・綿羊彈珠台', secs: 40, plays: 1 }); expect(s.groups).toEqual({ 'ny-all': '年貨大街（全部）' });
    expect((await stats({ game: 'ny-ring' })).total).toMatchObject({ plays: 1, secs: 30 });
    expect((await stats({ game: 'ny-all' })).total).toMatchObject({ plays: 3, secs: 90, players: 2 });
  });
  it('擋掉不認得的遊戲與格式；一年後清掉', async () => {
    expect((await beat('1', 'hack', 10)).status).toBe(400);
    expect((await beat('1', 'toString', 10)).status).toBe(400);
    expect((await stub().playBeat({ beat: { sid: 'x', game: 'kart', secs: 5 }, account: '', ip: '' })).status).toBe(400);
    await beat('1', 'kart', 10);
    T.now += 366 * 86_400_000; await inst(i => i.purge());
    expect((await stats({ days: 365 })).since).toBe(0);
  });
  it('HTTP：訪客可以回報，假 token 只算訪客；統計要管理者', async () => {
    const post = (path: string, body: unknown) => SELF.fetch('https://x.test' + path, { method: 'POST', headers: { Origin: 'https://emc-art.com' }, body: JSON.stringify(body) });
    const r = await post('/minigames/play', { sid: id('a'), device: id('b'), game: 'heads', secs: 12, token: 'fake', account: 'Machi' });
    expect(r.status).toBe(200);
    expect((await stats()).total).toMatchObject({ staff: 0, guests: 1, secs: 12 });
    expect(await (await post('/api', { action: 'gamePlayStats', days: 7 })).json()).toMatchObject({ ok: false });
  });
});
