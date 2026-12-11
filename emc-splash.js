/* 設計儀表板與資料庫後台的載入緩衝畫面（樣式同首頁 index.html 的 #emcSplash）。
   要放在 <body> 開頭；資料畫出來（或出現登入畫面）後淡出，最多顯示 20 秒。 */
(()=>{
const quotes=[
  '這不是做不好，是客戶還沒想好。',
  '改一下很簡單。簡單的是嘴巴，不是滑鼠。',
  '設計師每天都在做兩件事：找靈感，跟找昨天的版本。',
  '客戶說：隨便發揮。五分鐘後：跟我想的不一樣。',
  'Ctrl + Z 是我的心理醫生。',
  '真正的設計流程：初稿 → 修改 → 再修改 → 再再修改 → 還是第一版最好。',
  '不是沒有創意，是需求一直在進化。',
  '設計沒有對錯，只有最後點頭的人。',
  '我不是在發呆，我在等 Illustrator 回應。',
  '今天不是加班，只是明天提早開始。',
  '設計不是沒做好，只是預算先做完了。',
  '客戶說改一下，我的一天就沒了。',
  '這版一定過，我昨天也是這樣想。',
  '今天最大的成就，就是檔案沒有壞掉。',
  '不是我做得慢，是電腦在思考人生。',
  '靈感來得很快，需求改得更快。',
  '每天都在排版，每天都在懷疑人生。',
  '設計師最常聽到的一句話：感覺不對。',
  '字不是不能再大，只是快比標題還大。',
  '圖不是不能再放，只是快放到隔壁版面了。',
  '「logo 再大一點」是設計師聽過最長的一句話。',
  '存檔是信仰，另存新檔是保險，備份是奇蹟。',
  '客戶的「很簡單」，通常是設計師的「三個晚上」。',
  '最終版、最終版2、真正最終版，我們是專業的。',
  '設計師的視力是 1.0，對齊的標準是 0.1 px。',
  '字型沒有錯，是你還沒看到它被換掉的樣子。',
  '留白不是偷懶，是客戶看不到的功夫。',
  '靈感都在洗澡、通勤和快睡著的時候來。',
  '每一個「先這樣」，後面都跟著一個「再改一下」。',
  '顏色看起來不一樣，是因為螢幕沒有校色，不是我。',
  '檔案名稱越長，越代表它經歷過越多修改。',
  '把它放大一點，再放大一點，好，現在太大了。',
  '客戶的直覺是對的，只是跟上一次不一樣。',
  '印出來的顏色，永遠比螢幕上的更有個性。',
  '靈感偶爾離線，咖啡不能。',
  '沒有不能改的設計，只有不想再改的設計師。',
  '「我們參考這個風格」，後面通常附著三十張不同風格的圖。',
  '做設計最浪漫的一刻，是客戶說：「就這版吧。」',
  'Ctrl + S 按一千次，還是不夠安心。',
  'Deadline 是最好的靈感，也是最壞的朋友。',
  '今天的目標：讓所有圖層都有名字。',
  '下班前最危險的一句話：「欸，可以順便…」',
  '最危險的一句話：我只有一個小修改。',
  'Adobe 沒有當掉，我反而有點不習慣。',
  '人生沒有 Ctrl + Z，幸好設計軟體有。',
  '今天不是沒效率，是需求一直在更新。',
  '設計沒有極限，修改次數也沒有。',
  '排版五分鐘，找字型兩小時。',
  '好的設計需要時間，客戶需要今天。',
  '每個專案都有截止日，也都有新的截止日。',
  '我以為快完成了，直到收到新的需求。'
];
const style=document.createElement('style');
style.textContent="#emcSplash{position:fixed;inset:0;z-index:2147483647;background:#159E31;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;transition:opacity .45s ease,visibility .45s}\n#emcSplash.is-done{opacity:0;visibility:hidden;pointer-events:none}\n#emcSplash .emc-splash-stage{position:relative;width:128px;height:150px;display:flex;align-items:flex-end;justify-content:center}\n#emcSplash .emc-splash-logo{width:112px;height:112px;overflow:visible;display:block;transform-origin:50% 100%;animation:emcSplashHop 1.1s cubic-bezier(.3,0,.4,1) infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.18))}\n#emcSplash .emc-splash-shadow{position:absolute;bottom:-8px;left:50%;width:84px;height:12px;margin-left:-42px;border-radius:50%;background:rgba(0,0,0,.22);filter:blur(3px);animation:emcSplashShadow 1.1s cubic-bezier(.3,0,.4,1) infinite}\n#emcSplash .emc-splash-quote{width:min(520px,82vw);min-height:3em;margin:0;text-align:center;color:rgba(255,255,255,.92);font-size:15px;font-weight:600;line-height:1.6;letter-spacing:.02em;transition:opacity .25s ease}\n#emcSplash .emc-splash-quote.is-fading{opacity:0}\n#emcSplash .emc-splash-bar{width:min(220px,56vw);height:6px;border-radius:999px;background:rgba(255,255,255,.28);overflow:hidden}\n#emcSplash .emc-splash-fill{width:100%;height:100%;border-radius:inherit;background:#fff;transform:scaleX(0);transform-origin:left center;transition:transform .35s ease-out}\n/* 小老鼠式跳躍：蹲下蓄力 → 彈起拉長 → 頂點 → 落地壓扁 → 小回彈 */\n@keyframes emcSplashHop{\n  0%{transform:translateY(0) scale(1.1,.88)}\n  16%{transform:translateY(0) scale(1.14,.84)}\n  38%{transform:translateY(-34px) scale(.92,1.1) rotate(-4deg)}\n  52%{transform:translateY(-40px) scale(.97,1.03) rotate(0deg)}\n  70%{transform:translateY(-12px) scale(.96,1.06) rotate(4deg)}\n  84%{transform:translateY(0) scale(1.14,.84)}\n  92%{transform:translateY(-4px) scale(.98,1.03)}\n  100%{transform:translateY(0) scale(1.1,.88)}\n}\n@keyframes emcSplashShadow{0%,16%,84%,100%{transform:scaleX(1);opacity:.9}45%{transform:scaleX(.6);opacity:.4}}\n@media (prefers-reduced-motion:reduce){#emcSplash .emc-splash-logo,#emcSplash .emc-splash-shadow{animation:none}}\n";
document.head.appendChild(style);
const splash=document.createElement('div');
splash.id='emcSplash';splash.setAttribute('role','status');splash.setAttribute('aria-label','載入中');
splash.innerHTML="<div class=\"emc-splash-stage\"><span class=\"emc-splash-shadow\"></span><svg class=\"emc-splash-logo\" viewBox=\"0 0 93.62 100\" width=\"112\" height=\"112\" fill=\"#fff\" aria-hidden=\"true\"><path d=\"M93.19,50.98c-.53-3.8-1.56-7.5-3.06-11.06-.24-.57-.49-1.13-.75-1.68-2.18-4.63-5.13-8.81-8.78-12.46-.1-.1-.19-.19-.29-.29-4.02-3.95-8.68-7.06-13.85-9.25-5.32-2.25-10.95-3.43-16.76-3.5-.19,0-.38,0-.56,0h-29.82,0s0,0,0,0l2.1,5.88c1.47,4.12,5.37,6.86,9.74,6.86h17.98c8.48,0,16.46,3.3,22.45,9.3,1.09,1.09,2.08,2.24,2.99,3.44,2.84,3.79,4.78,8.12,5.7,12.74.41,2.04.61,4.14.61,6.26v.09c0,2.17-.22,4.31-.64,6.39-.94,4.62-2.89,8.96-5.75,12.74-.89,1.18-1.88,2.31-2.94,3.38-6.01,6.01-14.01,9.33-22.52,9.33H0v.04h46.57v.04s.68,1.87.68,1.87c2.5,7.02,10.27,10.64,17.26,8.04.63-.23,1.26-.48,1.88-.74,5.16-2.18,9.81-5.28,13.82-9.2.12-.11.24-.23.35-.35,3.63-3.63,6.57-7.79,8.76-12.4.28-.58.54-1.18.8-1.78,1.49-3.53,2.51-7.2,3.05-10.97.3-2.1.45-4.24.45-6.39v-.09c0-2.11-.15-4.2-.44-6.26Z\"/><path d=\"M49.72,76.47c7.7-.57,14.15-5.73,16.63-12.74.7-1.99,1.08-4.13,1.08-6.35s-.39-4.39-1.1-6.39c-2.56-7.2-9.3-12.43-17.29-12.74-.25-.01-.51-.01-.76-.01H0v.03h28.4l2.09,5.86c1.47,4.12,5.37,6.86,9.74,6.86h8.05c.13,0,.26,0,.38.01,3.35.2,6.02,2.99,6.02,6.39s-2.45,5.96-5.6,6.35c-.26.03-.53.05-.8.05h-10.78l2.08,5.83c1.47,4.12,5.37,6.86,9.74,6.86h.4Z\"/><path d=\"M39.83,12.74h0S0,12.75,0,12.75V0h7.31c4.47,0,8.45,2.81,9.95,7.02l2.04,5.73h20.52Z\"/><path d=\"M39.83,38.22v.03H0v-12.75h16.57c4.37,0,8.27,2.75,9.74,6.86l2.09,5.85h11.44Z\"/><path d=\"M0,63.75v-12.75h25.66c4.37,0,8.27,2.75,9.74,6.86l2.09,5.86L0,63.75Z\"/><path d=\"M0,89.25v-12.75h34.75c4.37,0,8.27,2.75,9.74,6.86l2.09,5.85L0,89.25Z\"/><polygon points=\"0 25.73 12.75 25.73 12.75 89.47 .04 89.47 0 25.73\"/></svg></div><div class=\"emc-splash-bar\"><div class=\"emc-splash-fill\"></div></div><p class=\"emc-splash-quote\"></p>";
document.body.prepend(splash);
const fill=splash.querySelector('.emc-splash-fill'),quote=splash.querySelector('.emc-splash-quote');
const pick=()=>{quote.textContent=quotes[Math.floor(Math.random()*quotes.length)]};
pick();const quoteTimer=setInterval(pick,4000);
let progress=0;const started=performance.now();
const ready=()=>{
  if(document.readyState==='loading')return false;
  const loading=document.getElementById('loading');
  if(loading)return !loading.classList.contains('show');
  const gate=document.getElementById('loginGate'),app=document.getElementById('app'),view=document.getElementById('view');
  if(gate&&!gate.hidden)return true;
  return Boolean(app&&!app.hidden&&view&&view.childElementCount)
};
const timer=setInterval(()=>{
  const elapsed=performance.now()-started;
  if(elapsed<700||(!ready()&&elapsed<20000)){progress+=(0.9-progress)*0.045;fill.style.transform='scaleX('+progress.toFixed(3)+')';return}
  clearInterval(timer);clearInterval(quoteTimer);fill.style.transform='scaleX(1)';
  setTimeout(()=>{splash.classList.add('is-done');setTimeout(()=>splash.remove(),600)},300)
},120);
})();
