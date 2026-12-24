/* 頭頭是道雙人連線：沿用辦公室對決的中繼房間（Worker /duel，房主 id 0、訪客 id 1）。這裡只管連線，訊息內容由 index.html 處理。
   頭頭是道雙人：房間碼 HC／HS 開頭是快速配對（經典對戰／闖關雙打分開），H 開頭是自己開房；房間只開 2 人（size=2）。 */
(function () {
  'use strict';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var BASE = (LOCAL && new URLSearchParams(location.search).get('ws')) || 'wss://machi-design-api.machi-chen.workers.dev/duel';
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var genCode = function () { return 'H' + Array.from({ length: 5 }, function () { return ALPHA[Math.floor(Math.random() * ALPHA.length)]; }).join(''); };
  var attempt = 0;
  function connect(room, role) {
    var size = role === 'host' ? '&size=2' : '';
    return new Promise(function (done) {
      var ws; try { ws = new WebSocket(BASE + '?room=' + room + '&role=' + role + size); } catch (e) { done({ code: 1006 }); return; }
      var settled = false, timer = setTimeout(function () { try { ws.close(); } catch (e) {} fin({ code: 1006 }); }, 8000);
      function fin(v) { if (!settled) { settled = true; clearTimeout(timer); done(v); } }
      ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hosted') fin({ ws: ws, role: 'host', room: room }); else if (m.t === 'ready') fin({ ws: ws, role: 'guest', room: room }); };
      ws.onclose = function (e) { fin({ code: e.code || 1006 }); };
      ws.onerror = function () {};
    });
  }
  var drop = function (r) { if (r && r.ws) r.ws.close(); };
  /* 快速配對：依序看公開房間，有房主就加入，沒有就自己當房主 */
  async function quick(kind) {
    var my = ++attempt;
    for (var slot = 1; slot <= 8; slot++) {
      var room = (kind === 'stage' ? 'HS' : 'HC') + String(slot).padStart(4, '0');
      for (var tries = 0; tries < 3; tries++) {
        var r = await connect(room, 'guest');
        if (my !== attempt) { drop(r); return null; }
        if (r.ws) return r;
        if (r.code === 4404) {
          await new Promise(function (x) { setTimeout(x, Math.random() * 250); });
          r = await connect(room, 'host');
          if (my !== attempt) { drop(r); return null; }
          if (r.ws) return r;
          if (r.code === 4409) continue;
        }
        break;
      }
    }
    return my === attempt ? { error: '目前連不上或房間都滿了，稍後再試' } : null;
  }
  async function create() {
    var my = ++attempt;
    for (var i = 0; i < 4; i++) {
      var r = await connect(genCode(), 'host');
      if (my !== attempt) { drop(r); return null; }
      if (r.ws) return r;
      if (r.code !== 4409) break;
    }
    return { error: '建立房間失敗，稍後再試' };
  }
  async function join(code) {
    var my = ++attempt, r = await connect(code, 'guest');
    if (my !== attempt) { drop(r); return null; }
    if (r.ws) return r;
    return { error: r.code === 4404 ? '找不到這個房間（房主不在）' : r.code === 4409 ? '這個房間已經滿了或已經開打' : '連線失敗，稍後再試' };
  }
  /* 把連好的 socket 包起來 */
  function open(r, onMessage, onLost) {
    var ws = r.ws, ping = setInterval(function () { link.send({ t: 'p' }); }, 15000);
    var link = {
      role: r.role, room: r.room,
      send: function (o) { if (ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch (e) {} } },
      close: function () { clearInterval(ping); ws.onclose = ws.onmessage = null; try { ws.close(1000); } catch (e) {} }
    };
    ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') onMessage(m); };
    ws.onclose = function () { clearInterval(ping); onLost(); };
    return link;
  }
  window.HeadsNet = { quick: quick, create: create, join: join, open: open, cancel: function () { attempt++; } };
})();
