// 連線房間：沿用辦公室對決的中繼（Worker /duel，房主 id 0、訪客 1～3）。這裡只管連線，內容由各遊戲處理。
// 房間碼第一個字是遊戲（G 搶紅包、Y 年夜飯搶菜），第二、三個字是 Q0 的是快速配對，其餘是自己開房。
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), BASE = (LOCAL && new URLSearchParams(location.search).get('ws')) || 'wss://machi-design-api.machi-chen.workers.dev/duel';
const ALPHA = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789', code = tag => tag + Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
let attempt = 0;
const wait = ms => new Promise(ok => setTimeout(ok, ms)), drop = r => r.ws?.close();
export const cancel = () => { attempt++; };
export const cleanCode = s => { const m = String(s || '').toUpperCase().match(/[GY][A-Z0-9]{5}/); return m ? m[0] : ''; };
function connect(room, role) {
  return new Promise(done => {
    let ws, settled = false; try { ws = new WebSocket(`${BASE}?room=${room}&role=${role}${role === 'host' ? '&size=4' : ''}`); } catch (e) { done({ code: 1006 }); return; }
    const fin = v => { if (!settled) { settled = true; clearTimeout(timer); done(v); } }, timer = setTimeout(() => { fin({ code: 1006 }); try { ws.close(); } catch (e) {} }, 8000);
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hosted') fin({ ws, room, host: true, id: 0 }); else if (m.t === 'ready') fin({ ws, room, host: false, id: m.i }); };
    ws.onclose = e => fin({ code: e.code || 1006 });
  });
}
/** 快速配對：依序看公開房間，有房主就加入，沒有就自己當房主 */
export async function quick(tag) {
  const my = ++attempt;
  for (let slot = 1; slot <= 8; slot++) {
    const room = tag + 'Q' + String(slot).padStart(4, '0');
    for (let tries = 0; tries < 3; tries++) {
      let r = await connect(room, 'guest'); if (my !== attempt) { drop(r); return null; } if (r.ws) return r;
      if (r.code === 1006) return { error: '連不上連線伺服器，稍後再試' };
      if (r.code !== 4404) break;
      await wait(Math.random() * 250); r = await connect(room, 'host'); if (my !== attempt) { drop(r); return null; } if (r.ws) return r; if (r.code !== 4409) break;
    }
  }
  return my === attempt ? { error: '目前房間都滿了，稍後再試' } : null;
}
export async function create(tag) {
  const my = ++attempt;
  for (let i = 0; i < 4; i++) { const r = await connect(code(tag), 'host'); if (my !== attempt) { drop(r); return null; } if (r.ws) return r; if (r.code !== 4409) break; }
  return { error: '建立房間失敗，稍後再試' };
}
export async function join(room) {
  const my = ++attempt, r = await connect(room, 'guest'); if (my !== attempt) { drop(r); return null; } if (r.ws) return r;
  return { error: r.code === 4404 ? '找不到這個房間（房主不在）' : r.code === 4409 ? '這個房間滿了或已經開打' : '連線失敗，稍後再試' };
}
/** 把連好的 socket 包起來；換手給遊戲時改 link.on／link.lost 就好 */
export function open(r) {
  const ws = r.ws, link = { room: r.room, host: r.host, id: r.id, public: r.room.slice(1, 3) === 'Q0', on: null, lost: null, dead: false,
    send(o) { if (ws.readyState === 1) try { ws.send(JSON.stringify(o)); } catch (e) {} },
    close() { link.dead = true; clearInterval(ping); ws.onclose = ws.onmessage = null; try { ws.close(1000); } catch (e) {} } };
  const ping = setInterval(() => link.send({ t: 'p' }), 15000);
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') link.on?.(m); };
  ws.onclose = () => { clearInterval(ping); if (!link.dead) { link.dead = true; link.lost?.(); } };
  return link;
}
