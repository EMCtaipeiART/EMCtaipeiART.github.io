// 連線：沿用辦公室對決的中繼房間（房主 id 0、訪客 1～3）。這裡只管連線，訊息內容由 game.js 處理。
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const WS_BASE = (LOCAL && new URLSearchParams(location.search).get('ws')) || 'wss://machi-design-api.machi-chen.workers.dev/duel';
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const genCode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');

function connect(room, role) {
  return new Promise(done => {
    let ws; try { ws = new WebSocket(`${WS_BASE}?room=${room}&role=${role}`); } catch (e) { done({ code: 1006 }); return; }
    let settled = false; const fin = v => { if (!settled) { settled = true; clearTimeout(t); done(v); } };
    const t = setTimeout(() => { try { ws.close(); } catch (e) {} fin({ code: 1006 }); }, 8000);
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hosted') fin({ ws, role: 'host', id: 0, ids: [], room }); else if (m.t === 'ready') fin({ ws, role: 'guest', id: m.i, ids: m.ids || [0], room }); };
    ws.onclose = e => fin({ code: e.code || 1006 });
    ws.onerror = () => {};
  });
}

let attempt = 0;
export const cancel = () => { attempt++; };
/** 快速配對：依序看公開房間，有房主就加入，沒有就自己當房主 */
export async function quick() {
  const my = ++attempt;
  for (let slot = 1; slot <= 6; slot++) {
    const room = 'MQ' + String(slot).padStart(4, '0');
    for (let tries = 0; tries < 3; tries++) {
      let r = await connect(room, 'guest');
      if (my !== attempt) { r.ws?.close(); return null; }
      if (r.ws) return r;
      if (r.code === 4404) {
        await new Promise(x => setTimeout(x, Math.random() * 250));
        r = await connect(room, 'host');
        if (my !== attempt) { r.ws?.close(); return null; }
        if (r.ws) return r;
        if (r.code === 4409) continue;
      }
      break;
    }
  }
  return my === attempt ? { error: '目前連不上或房間都滿了，稍後再試' } : null;
}
export async function create() {
  const my = ++attempt;
  for (let i = 0; i < 4; i++) {
    const r = await connect(genCode(), 'host');
    if (my !== attempt) { r.ws?.close(); return null; }
    if (r.ws) return r;
    if (r.code !== 4409) break;
  }
  return { error: '建立房間失敗，稍後再試' };
}
export async function join(code) {
  const my = ++attempt, r = await connect(code, 'guest');
  if (my !== attempt) { r.ws?.close(); return null; }
  if (r.ws) return r;
  return { error: r.code === 4404 ? '找不到這個房間（房主不在）' : r.code === 4409 ? '這個房間已經滿了或已經開打' : '連線失敗，稍後再試' };
}
/** 把連好的 socket 包起來 */
export function open(r, onMessage, onLost) {
  const link = { role: r.role, id: r.id, room: r.room, ids: r.ids, ws: r.ws };
  link.send = o => { if (link.ws.readyState === 1) { try { link.ws.send(JSON.stringify(o)); } catch (e) {} } };
  const ping = setInterval(() => link.send({ t: 'p' }), 15000);
  r.ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') onMessage(m); };
  r.ws.onclose = () => { clearInterval(ping); onLost(); };
  link.close = () => { clearInterval(ping); r.ws.onclose = r.ws.onmessage = null; try { r.ws.close(1000); } catch (e) {} };
  return link;
}
