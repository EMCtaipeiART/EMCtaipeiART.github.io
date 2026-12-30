/* 小遊戲入口：訪客、或還沒有人物角色的同事，開遊戲時先選「用訪客繼續玩」或「創建自己的人物」。
   登入、上傳照片、等待製作、換上新角色都在同一個視窗完成；製作走設計系統「角色」頁的同一套流程（/outfit/quick）。
   用法：<script src="../assets/player-gate.js?v=1"></script>，放在遊戲主程式之前。已經有角色的人完全不會看到，也不多連線。 */
(function () {
  'use strict';
  var API = 'https://machi-design-api.machi-chen.workers.dev/api', OUTFIT = 'https://emc-ai-stage-classifier.machi-chen.workers.dev';
  var CLIENT = '501170620928-dh3e431763b4ah8crq7kirmsu8m17bdj.apps.googleusercontent.com', SITE = 'https://emc-art.com';
  var CACHE = 'plazaCloudChars', SKIP = 'playerGateSkip', MAKING = 'playerGateMaking', BACK = '#make-character', GHOST = '透明人';
  // 不在雲端清單、但網站內建有角色圖的同事
  var BUILTIN = ['Amber', 'Anna', 'Leona', 'Machi', 'Noise', '余采馨', '傅思凱', '古晟如', '吳冠賢', '周鈴真', '廖秦葦', '朱祖翎', '李明庭', '王穗紜', '王藍庭', '設計測試組', '謝榕', '鄭筱舢', '陳雅筠', '黎子瑄'];
  var query = new URLSearchParams(location.search), base = new URL('.', document.currentScript.src).href;
  var ls = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var ss = function (k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var get = function (k) { return ls(k) || ss(k); };
  var parse = function (k) { try { return JSON.parse(ls(k) || 'null'); } catch (e) { return null; } };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var signedIn = function () { return ls('designRequestEditorLoggedOut') !== '1' && Boolean(get('designRequestEditorToken')); };
  function handoff() { var h = parse('pixelViewerHandoff'); return h && Date.now() - Number(h.at) < 86400000 ? h : null; }
  function token() { var h = handoff(); return ls('designRequestEditorLoggedOut') === '1' ? '' : (h && h.token) || get('designRequestEditorToken'); }
  /* 這位玩家可能的名字（和各遊戲認人的順序一樣）；空的＝訪客 */
  function names() {
    var me = query.get('me'), h = handoff();
    var l = me ? [me] : h && h.name ? [String(h.name)] : signedIn() ? [get('designRequestEditorDisplayName'), get('designRequestEditorUser')] : [];
    return l.filter(function (n) { return n && n !== GHOST; });
  }
  function owns(list, chars) {
    var all = BUILTIN.concat(Object.keys(chars || {})).map(function (n) { return n.toLowerCase(); });
    return list.some(function (n) { return all.indexOf(n.toLowerCase()) >= 0; });
  }
  /* 最新的人物清單；連不到回傳 null（這時不打擾玩家） */
  function fetchChars() {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 7000);
    return fetch(OUTFIT + '/api/public/characters', { signal: stop.signal, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.characters) return null;
      try { localStorage.setItem(CACHE, JSON.stringify(j)); } catch (e) {}
      return j.characters;
    }).catch(function () { return null; }).finally(function () { clearTimeout(t); });
  }

  var CSS = '#pgate{--bg:#f6fcf8;--card:#fff;--line:#bfe0cd;--ink:#0d2a1c;--sub:#4a7660;--soft:#e3f4ea;--go:#1c9a52;--go2:#35bd6e;border:0;padding:0;margin:auto;width:min(430px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border-radius:28px;background:var(--bg);color:var(--ink);overflow:hidden;box-shadow:0 24px 70px #04180d80;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;line-height:1.5;text-align:left;touch-action:manipulation}'
    + '#pgate[data-theme=dark]{--bg:#0f2a1e;--card:#163a2a;--line:#2f6b4f;--ink:#eafff2;--sub:#9cc5ae;--soft:#1d4a36;--go:#1f9d57;--go2:#37c375}'
    + '#pgate[open]{display:block;animation:pgin .28s cubic-bezier(.2,1.2,.4,1)}@keyframes pgin{from{opacity:0;transform:translateY(18px) scale(.97)}}#pgate::backdrop{background:#04180d9c;backdrop-filter:blur(3px)}'
    + '#pgate *{box-sizing:border-box}#pgate h2,#pgate p{margin:0}#pgate button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;letter-spacing:0;text-shadow:none}'
    + '#pgate .pg-in{padding:24px 18px 18px;overflow:auto;max-height:calc(100dvh - 24px);touch-action:pan-y}#pgate h2{font-size:22px;font-weight:900;text-align:center;line-height:1.35}#pgate .pg-sub{text-align:center;color:var(--sub);font-size:14px;margin:4px 0 16px}'
    + '#pgate .pg-card{display:grid;grid-template-columns:104px 1fr;gap:12px;align-items:center;width:100%;min-height:118px;padding:10px 16px 10px 10px;border-radius:22px;border:2px solid var(--line);background:var(--card);text-align:left;margin:0 0 12px;box-shadow:none;transition:transform .12s,border-color .12s}#pgate .pg-card:hover{border-color:var(--go)}#pgate .pg-card:active{transform:scale(.98)}#pgate:focus{outline:none}#pgate :focus-visible{outline:3px solid #ffb52e;outline-offset:2px}'
    + '#pgate .pg-card b{display:block;font-size:18px;font-weight:900;line-height:1.35}#pgate .pg-card small{display:block;font-size:13px;color:var(--sub);margin-top:3px;line-height:1.5}#pgate .pg-card.main{background:linear-gradient(var(--go2),var(--go));border-color:transparent;color:#fff}#pgate .pg-card.main small{color:#fff}'
    + '#pgate .pg-pic{position:relative;width:104px;height:94px;border-radius:16px;background:var(--soft);overflow:hidden}#pgate .main .pg-pic{background:#ffffff38}#pgate .pg-pic img{position:absolute;object-fit:contain;width:50px;height:50px;top:5px}#pgate .pg-pic img:nth-child(1){left:3px}#pgate .pg-pic img:nth-child(2){right:3px}#pgate .pg-pic.trio img:nth-child(3){left:23px;top:33px;width:58px;height:58px}#pgate .pg-pic.one img{left:14px;top:9px;width:76px;height:76px}'
    + '#pgate .pg-link{display:block;margin:2px auto 0;border:0;background:none;padding:10px 14px;font-size:14px;font-weight:700;color:var(--go);box-shadow:none}#pgate[data-theme=dark] .pg-link{color:#7fe8a8}'
    + '#pgate .pg-slot{min-height:48px;display:grid;place-items:center;margin:6px 0 4px}#pgate .pg-btn{display:block;width:100%;min-height:50px;border:0;border-radius:99px;background:linear-gradient(var(--go2),var(--go));color:#fff;font-weight:900;font-size:16px;box-shadow:none}#pgate .pg-err{background:#ffe9e6;color:#a3261a;border-radius:14px;padding:9px 13px;font-size:13.5px;margin:10px 0 0}#pgate .pg-note{font-size:13px;color:var(--sub);text-align:center;margin-top:10px}'
    + '#pgate.frame{width:min(480px,calc(100vw - 16px));height:min(760px,calc(100dvh - 16px));max-height:none}#pgate .pg-bar{display:flex;align-items:center;height:54px;padding:0 8px 0 20px;border-bottom:1.5px solid var(--line)}#pgate .pg-bar b{flex:1;font-size:17px;font-weight:900}#pgate .pg-x{width:42px;height:42px;border:0;border-radius:50%;background:none;position:relative;box-shadow:none;padding:0}#pgate .pg-x:before,#pgate .pg-x:after{content:"";position:absolute;left:12px;top:19.5px;width:18px;height:3px;border-radius:3px;background:currentColor;transform:rotate(45deg)}#pgate .pg-x:after{transform:rotate(-45deg)}#pgate .pg-x.min:before{transform:none}#pgate .pg-x.min:after{display:none}'
    + '#pgate iframe{display:block;width:100%;height:calc(100% - 54px);border:0;background:var(--bg)}'
    + '#pgpill{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 16px 6px 12px;border:2px solid #fff;border-radius:99px;background:linear-gradient(#35bd6e,#1c9a52);color:#fff;font:800 14px/1.3 "Noto Sans TC","PingFang TC",sans-serif;white-space:nowrap;box-shadow:0 6px 20px #04180d66;cursor:pointer;text-shadow:none;letter-spacing:0;width:auto;margin:0}#pgpill i{width:16px;height:16px;border-radius:50%;border:3px solid #ffffff66;border-top-color:#fff;animation:pgspin 1s linear infinite}#pgpill.hot{background:linear-gradient(#ffb93e,#ef7f12);animation:pgbeat 1.2s infinite}#pgpill.hot i{display:none}@keyframes pgspin{to{transform:rotate(360deg)}}@keyframes pgbeat{50%{transform:translateX(-50%) scale(1.06)}}@media(prefers-reduced-motion:reduce){#pgate[open],#pgpill.hot{animation:none}#pgpill i{animation-duration:3s}}';

  var dlg = null, frame = null, pill = null, state = { state: 'idle' }, changed = false, pillTimer = 0;
  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function build() {
    if (dlg) return;
    var css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
    dlg = document.createElement('dialog'); dlg.id = 'pgate'; dlg.setAttribute('aria-label', '選擇人物');
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); if (frame) closeFrame(); });
    // 遊戲在 window 上聽手勢與按鍵：視窗裡的操作不要傳出去
    ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup', 'wheel', 'click'].forEach(function (t) { dlg.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    document.body.appendChild(dlg);
    new MutationObserver(function () { dlg.dataset.theme = theme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // 遊戲自己的首頁也是最上層視窗：它比較晚開時，把這個視窗重新放回最上面
    new MutationObserver(function (l) { if (dlg.open && l.some(function (m) { return m.target !== dlg && m.target.nodeName === 'DIALOG' && m.target.open; })) { dlg.close(); dlg.showModal(); } }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  }
  function show(html) {
    build(); dlg.dataset.theme = theme(); dlg.className = '';
    if (frame) { frame.remove(); frame = null; }
    dlg.innerHTML = '<div class="pg-in">' + html + '</div>';
    if (!dlg.open) dlg.showModal();
    dlg.focus();
  }
  function on(sel, fn) { var el = dlg.querySelector(sel); if (el) el.onclick = fn; }
  function reload(name) {
    var u = new URL(location.href); u.hash = '';
    if (name && u.searchParams.has('me')) u.searchParams.set('me', name);
    if (u.href === location.href) location.reload(); else location.replace(u.href);
  }
  function done() { try { sessionStorage.setItem(SKIP, '1'); } catch (e) {} if (changed) reload(); else dlg.close(); }
  var head = function (n) { return '<img src="' + base + '../heads/plush/' + encodeURIComponent(n) + '.webp" alt="">'; };

  function choose() {
    var who = names()[0] || '', tok = token(), making = Date.now() - Number(ls(MAKING) || 0) < 7 * 86400000;
    show('<h2>要用哪個人物玩？</h2><p class="pg-sub">' + (who ? esc(who) + '，你還沒有自己的人物' : '你現在是訪客') + '</p>'
      + '<button class="pg-card main" data-g="make"><span class="pg-pic trio">' + head('謝榕') + head('吳冠賢') + head('Leona') + '</span><span><b>' + (making ? '接著做我的人物' : '創建自己的人物') + '</b><small>' + (making ? '上次做到一半，從停下的地方繼續' : '上傳一張照片，幾分鐘就做好；第一個免費') + '</small></span></button>'
      + '<button class="pg-card" data-g="guest"><span class="pg-pic one">' + head(GHOST) + '</span><span><b>繼續使用訪客</b><small>' + (who && tok ? '先用訪客的樣子玩，成績一樣記在你名下' : '馬上開始，進度只存在這台裝置') + '</small></span></button>'
      + (tok ? '' : '<button class="pg-link" data-g="login">我已經有人物，登入就好</button>'));
    on('[data-g=guest]', done); on('[data-g=make]', make); on('[data-g=login]', function () { signIn('登入後就會換上你的人物'); });
  }
  function make() { if (token()) openFrame(); else signIn('人物會存在你的帳號，之後每款遊戲都能用'); }

  // ---- 登入：和設計需求系統共用同一份登入 ----
  var standalone = function () { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } };
  function signIn(why, error) {
    var app = /\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
    show('<h2>先登入公司帳號</h2><p class="pg-sub">' + why + '</p><div class="pg-slot">' + (standalone() ? '<button class="pg-btn" data-g="go">使用 Google 帳號登入</button>' : '載入中…') + '</div>'
      + (error ? '<p class="pg-err" role="alert">' + esc(error) + '</p>' : '')
      + '<p class="pg-note">' + (app ? '在 LINE 或臉書裡面打不開 Google 登入，請改用 Safari 或 Chrome 開這個遊戲' : '用 @emctaipei.com 或 @jadeit.cc 的信箱') + '</p><button class="pg-link" data-g="back">返回</button>');
    on('[data-g=back]', choose); on('[data-g=go]', redirect);
    if (standalone()) return;
    var slot = dlg.querySelector('.pg-slot'), bad = function () { slot.innerHTML = '<button class="pg-btn">使用 Google 帳號登入</button>'; slot.firstChild.onclick = redirect; };
    var go = function () {
      try {
        google.accounts.id.initialize({ client_id: CLIENT, callback: function (r) { credential(r.credential, why); }, ux_mode: 'popup', auto_select: false });
        slot.innerHTML = ''; google.accounts.id.renderButton(slot, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'zh-TW', width: Math.min(320, slot.clientWidth || 320) });
      } catch (e) { bad(); }
    };
    if (window.google && google.accounts && google.accounts.id) { go(); return; }
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = go; s.onerror = bad; document.head.appendChild(s);
  }
  /* 加到主畫面的 App 不能用彈出視窗：整頁去 Google，回到網站首頁完成登入後再送回這個遊戲（site.js handleRedirectLogin） */
  function redirect() {
    if (location.origin !== SITE) { signIn('', '請從 emc-art.com 開啟遊戲再登入'); return; }
    var rnd = function () { return Date.now() + '_' + Math.random().toString(36).slice(2); }, st = 'v5_login_' + rnd();
    try { localStorage.setItem('v5GoogleRedirect', JSON.stringify({ state: st, at: Date.now(), back: location.pathname + location.search + BACK })); } catch (e) {}
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENT, redirect_uri: SITE, response_type: 'id_token', scope: 'openid email profile', prompt: 'select_account', state: st, nonce: 'v5_nonce_' + rnd() });
  }
  function credential(value, why) {
    show('<h2>登入中…</h2><p class="pg-sub">請稍等一下</p>');
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, cache: 'no-store', body: JSON.stringify({ action: 'googleLogin', credential: value || '' }) }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok || !d.token || !d.user) throw new Error(d.error || '登入沒有完成');
      saveSession(d); changed = true;
      return afterSignIn();
    }).catch(function (e) { signIn(why, '登入失敗：' + e.message); });
  }
  function saveSession(d) {   // 欄位和 site.js 的 saveSession 一樣
    var st = d.settings || {}, put = { designRequestEditorUser: d.user, designRequestEditorDisplayName: st.displayName || st['顯示名'] || st.name || st['名字'] || st['設計師名字'] || d.user, designRequestEditorAccount: d.account || d.email || '', designRequestEditorToken: d.token, designRequestEditorGroup: st.designType || st['設計類型'] || st.designGroup || '', designRequestEditorDepartment: st.department || st['部門'] || '', designRequestEditorRawGroup: st.group || st['組別'] || '' };
    try {
      localStorage.setItem('v5SessionBackup', JSON.stringify(put));
      [localStorage, sessionStorage].forEach(function (s) { s.removeItem('designRequestEditorLoggedOut'); Object.keys(put).forEach(function (k) { if (put[k]) s.setItem(k, put[k]); else s.removeItem(k); }); });
      localStorage.removeItem('pixelViewerHandoff');   // 換成剛登入的人，不沿用元宇宙帶來的舊身分
    } catch (e) {}
  }
  function afterSignIn() {
    if (query.has('me')) { query.set('me', get('designRequestEditorUser')); history.replaceState(null, '', location.pathname + '?' + query); }
    return fetchChars().then(function (c) { if (owns([get('designRequestEditorDisplayName'), get('designRequestEditorUser')].filter(Boolean), c)) reload(); else openFrame(); });
  }

  // ---- 製作：角色頁的簡單版，嵌在同一個視窗 ----
  function openFrame() {
    build(); clearInterval(pillTimer); if (pill) pill.remove();
    dlg.dataset.theme = theme(); dlg.className = 'frame';
    if (!frame) {
      state = { state: 'idle' };
      dlg.innerHTML = '<div class="pg-bar"><b>創建我的人物</b><button class="pg-x" aria-label="關閉"></button></div>';
      frame = document.createElement('iframe'); frame.title = '創建我的人物'; frame.src = OUTFIT + '/outfit/quick#theme=' + theme() + '&t=' + encodeURIComponent(token());
      dlg.appendChild(frame); on('.pg-x', closeFrame);
    }
    if (!dlg.open) dlg.showModal();
  }
  /* 製作中關掉＝縮小：視窗裡的頁面要留著才會繼續做 */
  function closeFrame() {
    if (state.state === 'making' || state.state === 'ask') { minimize(); return; }
    if (state.state === 'ready') { finish(); return; }
    choose();
  }
  function minimize() {
    if (!frame) return;
    try { sessionStorage.setItem(SKIP, '1'); } catch (e) {}
    dlg.close();
    if (!pill) { pill = document.createElement('button'); pill.id = 'pgpill'; pill.type = 'button'; ['pointerdown', 'touchstart', 'mousedown'].forEach(function (t) { pill.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); }); pill.addEventListener('click', function (e) { e.stopPropagation(); openFrame(); }); }
    paintPill(); clearInterval(pillTimer); pillTimer = setInterval(placePill, 700); placePill();
  }
  function placePill() {   // 遊戲開著最上層視窗時，要放進那個視窗才看得到、按得到
    var open = [].slice.call(document.querySelectorAll('dialog[open]')).filter(function (d) { return d !== dlg; }).pop(), home = open || document.body;
    if (pill.parentNode !== home) home.appendChild(pill);
  }
  function paintPill() {
    if (!pill) return;
    pill.className = state.state === 'making' ? '' : 'hot';
    pill.innerHTML = '<i></i>' + (state.state === 'ready' ? '人物做好了，換上' : state.state === 'ask' ? '草稿畫好了，看一下' : state.state === 'making' ? '人物製作中' + (state.pct ? ' ' + Math.round(state.pct) + '%' : '') : '人物製作停住了，看一下');
  }
  function finish() {
    try { localStorage.removeItem(MAKING); } catch (e) {}
    var name = String(state.name || get('designRequestEditorUser'));
    fetchChars().then(function (c) {
      if (!c || !c[name]) try { var j = parse(CACHE) || {}; j.characters = j.characters || {}; j.characters[name] = Date.now(); localStorage.setItem(CACHE, JSON.stringify(j)); } catch (e) {}   // 清單還沒更新：先記下來
      reload(name);
    });
  }
  addEventListener('message', function (e) {
    if (!frame || e.origin !== OUTFIT || e.source !== frame.contentWindow || !e.data || e.data.type !== 'emcQuick') return;
    var d = e.data;
    if (d.state === 'minimize') { minimize(); return; }
    if (d.state === 'use') { finish(); return; }
    if (d.state === 'login') { signIn('登入過期了，重新登入後接著做'); return; }
    state = d;
    try { if (d.state === 'making' || d.state === 'ask') localStorage.setItem(MAKING, Date.now()); if (d.state === 'ready') localStorage.removeItem(MAKING); } catch (x) {}
    var x = dlg.querySelector('.pg-x'); if (x) { var m = d.state === 'making' || d.state === 'ask'; x.classList.toggle('min', m); x.setAttribute('aria-label', m ? '縮小，先回去玩' : '關閉'); }
    paintPill();
  });

  window.playerGate = { open: function () { choose(); } };

  // ---- 開場判斷 ----
  function start() {
    if (location.hash === BACK) { history.replaceState(null, '', location.pathname + location.search); if (signedIn()) { changed = true; afterSignIn(); return; } }
    if (ss(SKIP)) return;
    var who = names(), cached = parse(CACHE);
    if (!who.length) { choose(); return; }
    if (owns(who, cached && cached.characters)) return;
    fetchChars().then(function (c) {
      if (!c) return;   // 清單連不上：不擋人
      if (!owns(who, c)) { choose(); return; }
      // 新同事已經有角色、這台裝置第一次知道：重開一次讓遊戲認得
      if (parse(CACHE) && !ss('playerGateSeen')) { try { sessionStorage.setItem('playerGateSeen', '1'); reload(); } catch (e) {} }
    });
  }
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
