/* 遊戲幣（和平台幣分開）：各小遊戲共用的領取與提示。伺服器決定發多少，這裡只負責回報與顯示。 */
(function () {
  'use strict';
  var API = 'https://machi-design-api.machi-chen.workers.dev/api';
  function token() {
    try {
      if (localStorage.getItem('designRequestEditorLoggedOut') === '1') return '';
      var h = JSON.parse(localStorage.getItem('pixelViewerHandoff') || 'null');
      if (h && h.token && Date.now() - Number(h.at) < 86400000) return h.token;
      return localStorage.getItem('designRequestEditorToken') || sessionStorage.getItem('designRequestEditorToken') || '';
    } catch (e) { return ''; }
  }
  var el = null, timer = 0;
  function toast(text) {
    if (!el) {
      el = document.createElement('div'); el.id = 'gameGoldToast'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;top:calc(86px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9999;width:max-content;max-width:calc(100% - 32px);padding:8px 16px;border:3px solid #000;border-radius:99px;background:#ffd166;color:#3a2600;font:900 14px/1.5 "Noto Sans TC","PingFang TC",system-ui,sans-serif;text-align:center;pointer-events:none;transition:opacity .25s;opacity:0';
    }
    if (!el.isConnected) document.body.appendChild(el);
    el.textContent = text; el.style.opacity = '1';
    clearTimeout(timer); timer = setTimeout(function () { el.style.opacity = '0'; }, 4500);
  }
  /* gold＝伺服器回傳的 { awarded, balance, today, cap }；沒有登入時提醒登入 */
  function show(gold) {
    if (!gold) { if (!token()) toast('登入設計需求系統後，玩遊戲可以領遊戲幣'); return; }
    var n = function (v) { return Number(v).toLocaleString('en-US'); };
    if (gold.awarded > 0) toast('遊戲幣 +' + n(gold.awarded) + '・目前 ' + n(gold.balance));
    else if (gold.today >= gold.cap) toast('今天的遊戲幣已領滿 ' + n(gold.cap) + '，明天再來');
  }
  function claim(game, data) {
    if (!token()) { show(); return Promise.resolve(null); }
    var body = Object.assign({ action: 'gameGold', op: 'claim', game: game, matchId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), token: token() }, data);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok) show(j); else toast('這場沒有領到遊戲幣：' + (j.error || '請稍後再試')); return j; })
      .catch(function () { toast('遊戲幣暫時連不上'); return null; });
  }
  window.GameGold = { token: token, show: show, claim: claim };
})();
