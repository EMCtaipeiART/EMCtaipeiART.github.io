/* 系統共用的確認／輸入／提示視窗與載入畫面（取代瀏覽器原生 confirm／prompt／alert）。
 * 用法：
 *   if (!await emcUI.confirm('確定刪除？', { danger: true, okText: '刪除' })) return;
 *   const name = await emcUI.prompt('新名稱', { value: '舊名稱' });   // 取消回傳 null
 *   await emcUI.alert('已完成');
 *   await emcUI.loading(fetchSomething(), '資料讀取中…');              // 回傳原本的結果，失敗照樣丟出
 *   const done = emcUI.showLoading('刪除中…'); try { ... } finally { done(); }
 */
(function (global) {
  'use strict';
  if (global.emcUI) return;
  var doc = global.document;

  var CSS = [
    '.emcui-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,24,16,.48);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif}',
    '.emcui-box{width:min(420px,100%);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:20px;border-radius:14px;border:1px solid #cfe3d7;background:#fff;color:#14251c;box-shadow:0 20px 50px rgba(5,30,18,.28)}',
    '.emcui-title{margin:0 0 8px;font-size:16px;font-weight:700;line-height:1.4}',
    '.emcui-msg{margin:0;font-size:14px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.emcui-input{width:100%;box-sizing:border-box;margin-top:14px;padding:10px 12px;border-radius:8px;border:1px solid #b9d3c4;background:#fff;color:inherit;font:inherit;font-size:14px}',
    '.emcui-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}',
    '.emcui-btn{min-height:38px;min-width:84px;padding:8px 16px;border-radius:8px;border:1px solid #b9d3c4;background:#fff;color:#14251c;font:inherit;font-size:14px;font-weight:600;cursor:pointer}',
    '.emcui-btn.is-ok{border-color:#12874f;background:#12874f;color:#fff}',
    '.emcui-btn.is-danger{border-color:#c53030;background:#c53030;color:#fff}',
    '.emcui-btn:focus-visible,.emcui-input:focus-visible{outline:3px solid #5fd699;outline-offset:2px}',
    '.emcui-load{z-index:2147482000;background:rgba(8,24,16,.30)}',
    '.emcui-load-box{display:flex;align-items:center;gap:14px;padding:16px 22px;border-radius:12px;border:1px solid #cfe3d7;background:#fff;color:#14251c;font-size:14px;font-weight:600;box-shadow:0 16px 40px rgba(5,30,18,.24)}',
    '.emcui-spin{width:24px;height:24px;flex:0 0 24px;border-radius:50%;border:3px solid #cde8da;border-top-color:#12874f;animation:emcuiSpin .8s linear infinite}',
    '@keyframes emcuiSpin{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.emcui-spin{animation-duration:2.4s}}',
    'html[data-theme="dark"] .emcui-box,html[data-theme="dark"] .emcui-load-box{background:#163a2a;color:#eafff2;border-color:#2f6b4f}',
    'html[data-theme="dark"] .emcui-input,html[data-theme="dark"] .emcui-btn{background:#1d4a36;color:#eafff2;border-color:#4f9a74}',
    'html[data-theme="dark"] .emcui-btn.is-ok{background:#12874f;border-color:#5fe08a}',
    'html[data-theme="dark"] .emcui-btn.is-danger{background:#c53030;border-color:#ff9a9a}'
  ].join('');

  function ensureStyle() {
    if (doc.getElementById('emcuiStyle')) return;
    var style = doc.createElement('style');
    style.id = 'emcuiStyle';
    style.textContent = CSS;
    (doc.head || doc.documentElement).appendChild(style);
  }
  function el(tag, className, textContent) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (textContent != null) node.textContent = textContent;
    return node;
  }

  /* 一次只顯示一個視窗；同時呼叫時排隊。 */
  var tail = Promise.resolve();
  function open(kind, message, options) {
    var run = function () { return render(kind, message, options || {}); };
    var result = tail.then(run, run);
    tail = result.catch(function () {});
    return result;
  }

  function render(kind, message, options) {
    ensureStyle();
    return new Promise(function (resolve) {
      var previous = doc.activeElement;
      var text = String(message == null ? '' : message);
      var danger = options.danger != null ? Boolean(options.danger) : /刪除|移除|清除|清空|永久|無法復原|下架/.test(text);
      var back = el('div', 'emcui-back');
      var box = el('div', 'emcui-box');
      box.setAttribute('role', kind === 'prompt' ? 'dialog' : 'alertdialog');
      box.setAttribute('aria-modal', 'true');
      var title = el('h2', 'emcui-title', options.title || (kind === 'confirm' ? (danger ? '請確認刪除或移除' : '請確認') : kind === 'prompt' ? '請輸入' : '提示'));
      title.id = 'emcuiTitle';
      box.setAttribute('aria-labelledby', title.id);
      box.appendChild(title);
      box.appendChild(el('p', 'emcui-msg', text));
      var input = null;
      if (kind === 'prompt') {
        input = el('input', 'emcui-input');
        input.type = options.type || 'text';
        input.value = options.value == null ? '' : String(options.value);
        if (options.placeholder) input.placeholder = options.placeholder;
        input.setAttribute('aria-label', text || '輸入內容');
        box.appendChild(input);
      }
      var actions = el('div', 'emcui-actions');
      var cancel = null;
      if (kind !== 'alert') {
        cancel = el('button', 'emcui-btn', options.cancelText || '取消');
        cancel.type = 'button';
        actions.appendChild(cancel);
      }
      var ok = el('button', 'emcui-btn ' + (danger && kind === 'confirm' ? 'is-danger' : 'is-ok'), options.okText || '確定');
      ok.type = 'button';
      actions.appendChild(ok);
      box.appendChild(actions);
      back.appendChild(box);

      var settled = false;
      function done(accepted) {
        if (settled) return;
        settled = true;
        doc.removeEventListener('keydown', onKey, true);
        back.remove();
        try { if (previous && previous.focus) previous.focus({ preventScroll: true }); } catch (e) {}
        if (kind === 'confirm') resolve(accepted);
        else if (kind === 'prompt') resolve(accepted ? input.value : null);
        else resolve(undefined);
      }
      function onKey(event) {
        /* 視窗開著時，按鍵不往下傳給頁面（避免 Esc／Enter 同時觸發背後的表單） */
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); done(false); return; }
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          done(doc.activeElement !== cancel);
          return;
        }
        if (event.key === 'Tab') {
          var items = [input, cancel, ok].filter(Boolean);
          var index = items.indexOf(doc.activeElement);
          var next = (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
          event.preventDefault();
          items[next].focus();
        }
      }
      ok.addEventListener('click', function (event) { event.stopPropagation(); done(true); });
      if (cancel) cancel.addEventListener('click', function (event) { event.stopPropagation(); done(false); });
      /* 點擊不往外傳，避免頁面的「點外面就關閉」把背後的面板關掉 */
      ['click', 'mousedown', 'pointerdown', 'touchstart'].forEach(function (type) {
        back.addEventListener(type, function (event) { event.stopPropagation(); });
      });
      doc.addEventListener('keydown', onKey, true);
      (doc.body || doc.documentElement).appendChild(back);
      /* 危險操作預設停在「取消」，避免手滑按 Enter 就刪掉 */
      var target = input || (danger && cancel ? cancel : ok);
      target.focus();
      if (input) input.select();
    });
  }

  var loads = [];
  var overlay = null, label = null, timer = 0;
  function paint() {
    if (!loads.length) {
      clearTimeout(timer); timer = 0;
      if (overlay) { overlay.remove(); overlay = null; label = null; }
      return;
    }
    var message = loads[loads.length - 1].message;
    if (overlay) { label.textContent = message; return; }
    if (timer) return;
    /* 很快就完成的讀取不閃一下載入畫面 */
    timer = setTimeout(function () {
      timer = 0;
      if (!loads.length || overlay) return;
      ensureStyle();
      overlay = el('div', 'emcui-back emcui-load');
      var box = el('div', 'emcui-load-box');
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      box.appendChild(el('span', 'emcui-spin'));
      label = el('span', '', loads[loads.length - 1].message);
      box.appendChild(label);
      overlay.appendChild(box);
      overlay.addEventListener('click', function (event) { event.stopPropagation(); });
      (doc.body || doc.documentElement).appendChild(overlay);
    }, 180);
  }
  function showLoading(message) {
    var item = { message: message || '資料處理中…' };
    loads.push(item);
    paint();
    return function () {
      var index = loads.indexOf(item);
      if (index < 0) return;
      loads.splice(index, 1);
      paint();
    };
  }
  function loading(task, message) {
    var done = showLoading(message);
    var promise;
    try { promise = Promise.resolve(typeof task === 'function' ? task() : task); }
    catch (error) { done(); return Promise.reject(error); }
    return promise.then(function (value) { done(); return value; }, function (error) { done(); throw error; });
  }

  global.emcUI = {
    confirm: function (message, options) { return open('confirm', message, options); },
    prompt: function (message, options) { return open('prompt', message, options); },
    alert: function (message, options) { return open('alert', message, options); },
    loading: loading,
    showLoading: showLoading
  };
})(window);
