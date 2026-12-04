/* 道具資料與雲端背包。背包、數量、上場清單只存在雲端（要登入），價格以伺服器回傳為準（worker/src/mouse-toss.ts）。 */
(function () {
  'use strict';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = (LOCAL && new URLSearchParams(location.search).get('api')) || 'https://machi-design-api.machi-chen.workers.dev/api';
  var ITEMS = {
    snack: { n: '零食包（福委時間）', s: '零食包', c: 0xff6b5e, d: '8 秒內對手丟來的全變成零食，接到就補血 8。快去接！' },
    shield: { n: '公文夾護盾', s: '護盾', c: 0x4f9dff, d: '擋下接下來 2 次攻擊，不扣血也不被纏住' },
    homing: { n: '藍牙追蹤滑鼠', s: '追蹤', c: 0x38d6c4, d: '下 3 發會拐彎追著對手跑' },
    triple: { n: '滑鼠三件組', s: '三連', c: 0xc08cff, d: '下 3 次出手一次丟三隻' },
    freeze: { n: '冷氣開太強', s: '冷氣', c: 0xbfeaff, d: '對手 5 秒手腳凍僵：走得慢、丟得也慢' },
    report: { n: '打小報告', s: '小報告', c: 0xffd166, d: '老闆馬上衝來巡視，而且只抓對手' }
  };
  var state = { loaded: false, busy: false, stock: {}, load: [], balance: 0, prices: {}, loadMax: 3, error: '' };
  var listeners = [], pending = [], flushing = false;
  var token = function () { return window.GameGold ? window.GameGold.token() : ''; };
  var notify = function () { listeners.forEach(function (fn) { fn(); }); };
  var newId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 9); };

  function post(body) {
    body.action = 'mouseTossShop'; body.token = token();
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(10000) }).then(function (r) { return r.json(); });
  }
  function take(j) {
    if (j && j.stock) {
      state.stock = j.stock; state.load = j.load || []; state.balance = j.balance || 0; state.prices = j.prices || {}; state.loadMax = j.loadMax || 3; state.loaded = true;
      pending.forEach(function (u) { if (state.stock[u.item] > 0) state.stock[u.item]--; });   // 還沒送達的使用先扣著
    }
    state.error = j && j.ok ? '' : (j && j.error) || '商店暫時連不上';
    notify();
    return j;
  }
  function call(body) {
    if (!token()) { state.error = ''; notify(); return Promise.resolve(null); }
    state.busy = true; notify();
    return post(body).then(function (j) { state.busy = false; return take(j); }).catch(function () { state.busy = false; state.error = '商店暫時連不上'; notify(); return null; });
  }
  /* 使用道具：畫面先扣，雲端用同一個編號送到成功為止 */
  function flush() {
    if (flushing || !pending.length) return;
    flushing = true;
    var u = pending[0];
    post({ op: 'use', item: u.item, useId: u.id }).then(function (j) {
      flushing = false; pending.shift();
      if (!pending.length) take(j);
      flush();
    }).catch(function () { flushing = false; setTimeout(flush, 4000); });
  }
  window.TossShop = {
    ITEMS: ITEMS, icon: function (id) { return 'icons/' + id + '.webp'; }, state: state, logged: function () { return !!token(); },
    onChange: function (fn) { listeners.push(fn); },
    refresh: function () { return call({ op: 'status' }); },
    buy: function (item, qty) { return call({ op: 'buy', item: item, qty: qty, requestId: newId() }); },
    toggle: function (item) {
      var load = state.load.indexOf(item) >= 0 ? state.load.filter(function (x) { return x !== item; }) : state.load.concat(item);
      return call({ op: 'equip', load: load });
    },
    use: function (item) { if (state.stock[item] > 0) state.stock[item]--; pending.push({ item: item, id: newId() }); notify(); flush(); },
    /* 紙箱破掉時挑一個帶上場、而且扣掉場上還沒撿的之後仍有存貨的道具 */
    pick: function (onField) {
      var list = state.load.filter(function (id) { return (state.stock[id] || 0) - (onField[id] || 0) > 0; });
      return list.length ? list[Math.random() * list.length | 0] : '';
    }
  };
})();
