/* 小遊戲遊玩紀錄：回報「哪一款、玩了多久」給後台統計。用法：<script src="../assets/play-log.js?v=1" data-game="kart"></script>
   只有畫面看得到、而且 60 秒內有操作才計時；登入同仁由伺服器用登入憑證認人，沒登入的只送一組隨機裝置碼（訪客）。
   回報失敗一律安靜略過，不影響遊戲。只在正式網站執行，本機預覽不會送。 */
(function () {
  'use strict';
  var script = document.currentScript, game = script && script.getAttribute('data-game');
  if (!game || !/(^|\.)emc-art\.com$|^emctaipeiart\.github\.io$/.test(location.hostname)) return;
  var API = 'https://machi-design-api.machi-chen.workers.dev/minigames/play';
  var IDLE = 60000, FIRST = 5, EVERY = 30, NEW_AFTER = 30 * 60000;
  var sid = '', secs = 0, sent = 0, known = null, lastInput = 0, lastTick = Date.now();

  /* 一個頁面裡有好幾款遊戲（年貨大街）：換遊戲時呼叫 playLogGame(代號)，各款的時間分開算；同一次來訪再回到同一款會接著累計 */
  var kept = {};
  window.playLogGame = function (name) {
    if (!name || name === game) return;
    send(); kept[game] = { sid: sid, secs: secs, sent: sent, known: known }; game = name;
    var k = kept[name] || { sid: sid && hex(), secs: 0, sent: 0, known: null }; sid = k.sid; secs = k.secs; sent = k.sent; known = k.known;
  };

  function hex() { var out = '', a = crypto.getRandomValues(new Uint8Array(16)); for (var i = 0; i < 16; i++) out += ('0' + a[i].toString(16)).slice(-2); return out; }
  function device() {
    try { var d = localStorage.getItem('playLogDevice'); if (!/^[0-9a-f]{32}$/.test(d || '')) { d = hex(); localStorage.setItem('playLogDevice', d); } return d; }
    catch (e) { return device.once || (device.once = hex()); }
  }
  function token() {
    try {
      if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return '';
      var h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
      if (h && h.token && Date.now() - Number(h.at) < 86400000) return h.token;
      return localStorage.getItem('designRequestEditorToken') || sessionStorage.getItem('designRequestEditorToken') || '';
    } catch (e) { return ''; }
  }
  function send() {
    var total = Math.floor(secs), mine = sid, t = token();
    if (total < FIRST || total === sent) return;
    sent = total;
    var body = { sid: mine, game: game, device: device(), secs: total, touch: matchMedia('(pointer:coarse)').matches };
    if (t && t !== known) body.token = t;   // 認過人之後就不必每次都帶憑證
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), keepalive: true })
      .then(function (r) { if (r.ok && mine === sid) known = t; }).catch(function () {});
  }
  function input() {
    var now = Date.now();
    if (!sid || now - lastInput > NEW_AFTER) { send(); kept = {}; sid = hex(); secs = 0; sent = 0; known = null; }   // 離開很久再回來算另一次
    lastInput = now;
  }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'touchmove'].forEach(function (n) { addEventListener(n, input, { passive: true, capture: true }); });
  setInterval(function () {
    var now = Date.now(), gap = now - lastTick; lastTick = now;
    if (!sid || document.hidden || now - lastInput > IDLE) return;
    secs += Math.min(gap, 2000) / 1000;   // 電腦睡眠或分頁被暫停的時間不算
    if (secs >= FIRST && (!sent || secs - sent >= EVERY)) send();
  }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) send(); });
  addEventListener('pagehide', send);
})();
