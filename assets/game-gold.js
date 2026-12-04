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
  /* 翻身記、賽車有自己的金幣：存檔裡的 coins 是雲端錢包的鏡像。
     save.gold 記著「這一批賺了多少、花了多少」，送上伺服器後換成錢包餘額，並開新的一批。 */
  function newId() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(-14); }
  var whole = function (v) { return Math.max(0, Math.floor(Number(v) || 0)); };
  function absorb(save) {
    var coins = whole(save.coins), g = save.gold;
    if (!g || !g.id) { g = save.gold = { id: newId(), earn: 0, spend: 0, shown: coins, first: coins }; return g; }
    var d = coins - whole(g.shown);
    if (d > 0) g.earn = whole(g.earn) + d; else g.spend = whole(g.spend) - d;
    g.shown = coins;
    return g;
  }
  /* sent＝送出去那一刻的批次；balance＝伺服器錢包餘額。回傳存檔有沒有需要記下的變化 */
  function settle(save, sent, balance) {
    if (!save.gold || save.gold.id !== sent.id) return false;   // 途中換了存檔：下次再對
    var g = absorb(save), earn = Math.max(0, g.earn - sent.earn), spend = Math.max(0, g.spend - sent.spend);
    var coins = Math.max(0, whole(balance) + earn - spend);
    if (!sent.earn && !sent.spend && !sent.first && coins === whole(save.coins)) return false;
    save.gold = { id: newId(), earn: earn, spend: spend, shown: coins, first: 0 };
    save.coins = coins;
    return true;
  }
  /* options：game（merge／kart）、getSave()、persist(changed)、send(body) 回傳伺服器 JSON、onReply(reply) */
  function wallet(options) {
    var chain = Promise.resolve(null);
    function once() {
      var save = options.getSave(), g = absorb(save);
      var sent = { id: g.id, earn: g.earn, spend: g.spend, first: g.first };
      options.persist(false);   // 先記下這一批的編號，斷線重送才不會重複算
      return options.send({ action: 'gameGold', op: 'sync', game: options.game, batch: sent.id, earn: sent.earn, spend: sent.spend, first: sent.first })
        .then(function (r) {
          if (!r || !r.ok) return null;
          if (settle(options.getSave(), sent, r.balance)) options.persist(true);
          if (options.onReply) options.onReply(r);
          return r;
        });
    }
    return { sync: function () { chain = chain.then(once).catch(function () { return null; }); return chain; } };
  }
  function post(body) {
    body.token = token();
    if (!body.token) return Promise.resolve(null);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), cache: 'no-store' }).then(function (r) { return r.json(); });
  }
  window.GameGold = { token: token, show: show, claim: claim, absorb: absorb, settle: settle, wallet: wallet, post: post };
})();
