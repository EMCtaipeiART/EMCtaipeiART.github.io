/** 3D 辦公室的即時轉送站（位置、跳舞、升級特效），只轉發不寫資料。
 *
 *  為什麼另外開一個物件：台灣連到本 Worker 的入口常在美國西岸（SJC），而主資料物件在亞洲，位置訊息要
 *  台灣→美西→亞洲→美西→台灣，單程約 0.3 秒。轉送站放在入口旁（locationHint: wnam），少掉跨太平洋那一趟。
 *  身分仍由主資料物件確認（每條連線只在 hello 時問一次）。 */
import { DurableObject } from 'cloudflare:workers';
import { pixelFrame, type PixelGate } from './pixel-ws';

export const PIXEL_RELAY_NAME = 'pixel-wnam';

export class PixelRelay extends DurableObject<Env> {
  private gates = new WeakMap<WebSocket, PixelGate>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string' || message.length > 400) return;
    let m: Record<string, unknown>;
    try { const v = JSON.parse(message); if (!v || typeof v !== 'object') return; m = v as Record<string, unknown>; } catch { return; }
    if (m.t === 'hello') {
      const name = String(m.name ?? '').trim();
      let ok = false;
      try { ok = await this.env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }).pixelRelayIdentify(name, String(m.token ?? '')); } catch { ok = false; }
      try { ws.serializeAttachment(ok ? { name } : {}); ws.send(JSON.stringify({ t: 'hi', ok })); } catch { /* 連線已斷 */ }
      return;
    }
    let who = '';
    try { who = String((ws.deserializeAttachment() as { name?: string } | null)?.name ?? ''); } catch { who = ''; }
    if (!who) return;
    let gate = this.gates.get(ws);
    if (!gate) this.gates.set(ws, gate = {});
    const out = pixelFrame(m, who, Date.now(), gate);
    if (out) for (const socket of this.ctx.getWebSockets()) { if (socket === ws) continue; try { socket.send(out); } catch { /* 已失效 */ } }
  }

  webSocketClose(ws: WebSocket, code: number): void { try { ws.close(code >= 1000 && code < 5000 && code !== 1005 && code !== 1006 ? code : 1000); } catch { /* 已關閉 */ } }

  webSocketError(ws: WebSocket): void { try { ws.close(1011); } catch { /* 已關閉 */ } }
}
