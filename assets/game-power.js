/* 小遊戲共用省電模組（2026-12-29）。每款遊戲在 <head> 最前面載入（要比遊戲程式早），之後呼叫 emcPower.rate(函式) 告訴它現在需要幾格。
   1. 畫面更新：高更新率螢幕最多約 60 格；rate() 回傳 30 就是半速（選單、暫停、結算），剛操作過的 3 秒內一律全速，按鈕不會鈍。
   2. 切到背景或鎖屏：音樂與聲音引擎停掉，回來接著播；遊戲自己在背景時喊停的不會被叫醒。<script data-audio="touch"> 表示只在手機這樣做。
      切換時不能有雜音：每個聲音引擎的出口都加一道總音量閘門，切走時在同一個動作裡收小、等它真的收完、停住（手機一切走就會凍結網頁，不能靠計時器晚點再停）；
      切回來先等手機把喇叭接好才啟動，再靜音把沒播完的殘音放掉，慢慢放大。
      切走期間和剛回來時觸發的音效一律不播（emcPower.quiet），不然會積著，引擎一醒就一次放出來，聽起來像電子爆音。
   3. 音樂按了靜音：真的停下來，不再偷偷播。 */
(function () {
  if (window.emcPower) return;
  var me = document.currentScript, touchOnly = me && me.dataset.audio === 'touch', bgStop = !touchOnly || matchMedia('(pointer:coarse)').matches;
  // ── 畫面更新 ──
  var raf = window.requestAnimationFrame.bind(window), queue = new Map(), id = 0, armed = false, last = 0, tick = 0, gaps = [], hz = 60, want = null, touched = performance.now(), div = 1;
  function pump(t) {
    armed = false; var d = t - last; last = t;
    if (d > 2 && d < 100) { gaps.push(d); if (gaps.length >= 31) { gaps.sort(function (a, b) { return a - b; }); hz = 1000 / gaps[15]; gaps = []; } }
    var fps = 60; if (want) try { fps = want() || 60; } catch (e) {}
    if (fps >= 20 && performance.now() - touched < 3000) fps = 60;
    div = Math.max(1, Math.floor(hz / fps + .1));
    if (++tick < div) { arm(); return; }
    tick = 0; var run = queue; queue = new Map();
    run.forEach(function (f, k) { if (gone.has(k)) return; try { f(t); } catch (e) { setTimeout(function () { throw e; }); } });
    gone.clear();
  }
  var gone = new Set();
  function arm() { if (!armed) { armed = true; raf(pump); } }
  window.requestAnimationFrame = function (f) { queue.set(++id, f); arm(); return id; };
  window.cancelAnimationFrame = function (k) { if (!queue.delete(k)) gone.add(k); };
  ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown'].forEach(function (k) { addEventListener(k, function () { touched = performance.now(); }, { capture: true, passive: true }); });
  // ── 聲音 ──
  var ctxs = [], slept = new Set(), media = new Set(), held = new Map(), P = HTMLMediaElement.prototype, play = P.play, pause = P.pause, off = function () { return bgStop && document.hidden; }, backAt = -1e9, SETTLE = 400, shutAt = -1e9, quiet = function () { return off() || performance.now() - backAt < SETTLE + 750; };
  ['AudioContext', 'webkitAudioContext'].forEach(function (n) {
    var A = window[n]; if (!A || A.emc) return;
    var B = class extends A { constructor() { super(...arguments); ctxs.push(this); door(this, super.destination); } get destination() { return this.emcGate || super.destination; } resume() { if (off()) { slept.add(this); return Promise.resolve(); } var w = SETTLE - (performance.now() - backAt), me = this; if (w <= 0) return super.resume(); slept.add(me); return new Promise(function (ok, no) { setTimeout(function () { if (off() || me.state === 'closed') ok(); else A.prototype.resume.call(me).then(ok, no); }, w); }); } };
    B.emc = 1; window[n] = B;
  });
  // 安靜期間開始的短音效馬上停掉（照樣會觸發 ended）；循環的、很長的配樂和持續發聲的引擎聲不動
  (function () {
    var S = window.AudioBufferSourceNode, O = window.OscillatorNode; if (!S || !O) return; var mute = new WeakSet();
    [S, O].forEach(function (N) {
      var start = N.prototype.start, stop = N.prototype.stop;
      N.prototype.start = function () { var r = start.apply(this, arguments), n = this; if (!quiet()) return r; if (n.buffer) { if (!n.loop && n.buffer.duration < 8) stop.call(n, n.context.currentTime); } else { mute.add(n); setTimeout(function () { mute.delete(n); }); } return r; };
      N.prototype.stop = function (t) { return mute.has(this) ? stop.call(this, this.context.currentTime) : stop.apply(this, arguments); };
    });
  })();
  // 閘門：遊戲接到 destination 的聲音都會先經過 emcGate
  function door(c, real) {
    try { var g = c.createGain(); g.connect(real); c.emcGate = g; } catch (e) { return; }
    c.addEventListener('statechange', function () {
      if (c.state === 'running') open(c);
      else if (c.state !== 'closed' && (document.hidden || c.state === 'interrupted')) { c.emcShut = true; var v = g.gain, t = c.currentTime; v.cancelScheduledValues(t); v.setValueAtTime(0, t); }   // 引擎已經停了：恢復後的第一格就要是靜音
    });
  }
  function shut(c) { if (!c.emcGate || c.state === 'closed' || c.emcShut) return; var v = c.emcGate.gain, t = c.currentTime; c.emcShut = true; shutAt = performance.now(); v.cancelScheduledValues(t); v.setValueAtTime(v.value, t); v.linearRampToValueAtTime(0, t + .025); }
  // 全部收小並等收完才返回：聲音在另一條執行緒上跑，這裡停 70 毫秒它照樣會收完
  function hush() { var on = ctxs.filter(function (c) { return c.state === 'running'; }); on.forEach(shut); if (on.length) while (performance.now() - shutAt < 70); }
  function open(c) { if (!c.emcShut || c.state !== 'running' || off()) return; var v = c.emcGate.gain, t = c.currentTime; c.emcShut = false; v.cancelScheduledValues(t); v.setValueAtTime(0, t); v.setValueAtTime(0, t + .35); v.linearRampToValueAtTime(1, t + .7); }
  function hold(a, why) { held.set(a, why); pause.call(a); }
  function mute(a) { if (a.muted && !a.paused && a.tagName === 'AUDIO') hold(a, 'mute'); }
  P.play = function () {
    var a = this; held.delete(a);
    if (!media.has(a)) {
      media.add(a); if (a.tagName === 'AUDIO') {
        a.addEventListener('playing', function () { setTimeout(function () { mute(a); }, 300); });
        a.addEventListener('volumechange', function () { if (a.muted) mute(a); else if (held.get(a) === 'mute' && !off()) a.play().catch(function () {}); });
      }
    }
    if (off() && a.tagName === 'AUDIO') { held.set(a, 'hide'); return Promise.resolve(); }
    return play.call(a);
  };
  P.pause = function () { held.delete(this); return pause.call(this); };
  function wake() { slept.forEach(function (c) { if (c.state === 'closed') { slept.delete(c); return; } var p = c.resume(); if (p) p.then(function () { slept.delete(c); open(c); }).catch(function () {}); }); }
  document.addEventListener('visibilitychange', function () {
    if (!bgStop) return;
    if (document.hidden) {
      hush();   // 一定要先收音再停播放器：播放器接在聲音引擎上時，先停會硬切出爆音
      media.forEach(function (a) { if (!a.paused && a.tagName === 'AUDIO') hold(a, 'hide'); });
      ctxs.forEach(function (c) { if (c.state === 'closed') return; if (c.state !== 'suspended') { slept.add(c); c.suspend().catch(function () {}); } });
    } else { last = 0; touched = backAt = performance.now(); wake(); setTimeout(function () { if (!off()) held.forEach(function (why, a) { if (why === 'hide') a.play().catch(function () {}); }); }, SETTLE); }
  });
  // 手機打開分頁列或往上滑時，網頁會先失去焦點才被切走：這時就先收小，不必等到最後一刻。結果沒切走就放回來
  if (bgStop && matchMedia('(pointer:coarse)').matches) addEventListener('blur', function () { ctxs.forEach(function (c) { if (c.state === 'running') shut(c); }); setTimeout(function () { ctxs.forEach(open); }, 1200); });
  addEventListener('pagehide', hush); addEventListener('pageshow', function (e) { if (e.persisted) { backAt = performance.now(); wake(); ctxs.forEach(open); } });   // 直接換到另一頁
  addEventListener('pointerdown', function () { if (slept.size && !document.hidden) wake(); }, true);   // iPhone 有時要碰一下畫面才准恢復聲音
  window.emcPower = { rate: function (f) { want = f; }, get slowed() { return div > Math.max(1, Math.floor(hz / 60 + .1)); }, get quiet() { return quiet(); }, get idle() { return performance.now() - touched; }, get info() { return { hz: Math.round(hz), div: div, slept: slept.size, held: held.size }; } };
})();
