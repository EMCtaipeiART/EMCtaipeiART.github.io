import { env, runInDurableObject, SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { pixelFrame } from '../src/pixel-ws';

async function open() {
  const res = await SELF.fetch('https://example.com/relay', { headers: { Upgrade: 'websocket' } });
  const ws = res.webSocket!; ws.accept();
  const got: Record<string, unknown>[] = [];
  ws.addEventListener('message', e => got.push(JSON.parse(String(e.data))));
  return { ws, got };
}
const settle = () => new Promise(ok => setTimeout(ok, 150));

describe('即時轉送站', () => {
  it('沒確認身分的連線不能送位置；確認過的轉給其他人、不回給自己', async () => {
    const a = await open(), b = await open();
    a.ws.send(JSON.stringify({ t: 'p', fx: 1, fy: 2, d: 'up' }));
    a.ws.send(JSON.stringify({ t: 'hello', name: 'Machi', token: 'bad' }));
    await settle();
    expect(a.got).toEqual([{ t: 'hi', ok: false }]);
    expect(b.got).toEqual([]);
    await runInDurableObject(env.PIXEL_RELAY.getByName('pixel-wnam'), async (_o, state) => { state.getWebSockets()[0].serializeAttachment({ name: 'Machi' }); state.getWebSockets()[1].serializeAttachment({ name: 'Machi' }); });
    a.ws.send(JSON.stringify({ t: 'p', fx: 10, fy: 20, d: 'left' }));
    await settle();
    expect(b.got).toMatchObject([{ t: 'p', n: 'Machi', fx: 10, fy: 20, d: 'left' }]);
    expect(a.got).toHaveLength(1);
    a.ws.close(); b.ws.close();
  });
  it('限速與格式', () => {
    const gate = {};
    expect(pixelFrame({ t: 'p', fx: 1, fy: 2 }, 'A', 1000, gate)).toContain('"n":"A"');
    expect(pixelFrame({ t: 'p', fx: 1, fy: 2 }, 'A', 1010, gate)).toBe('');
    expect(pixelFrame({ t: 'dance', on: false, beat: 0 }, 'A', 1010, gate)).toContain('dance');
    expect(pixelFrame({ t: 'x' }, 'A', 2000, gate)).toBe('');
  });
});
