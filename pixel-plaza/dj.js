// DJ 台的跳舞音樂：播放時背景音樂先停，播完接回去；音量與靜音跟著左下角的音樂控制。
// 加歌：音檔放在 pixel-plaza/ 底下，在 DJ_TRACKS 多寫一筆（ms＝播多久，毫秒）；有兩首以上時，點 DJ 台會換下一首。
export const DJ_TRACKS = [
  {name:'New Year Countdown', url:'dj-countdown.m4a', ms:60000}
];
export const DJ_STOP = 99;   // 互動代號 dj 的 v：第幾首；99＝關掉音樂
const FADE = 1.2;

export function createDj({bgm, heard}){   // heard()：這個人現在聽不聽得到（同一層樓、沒有開小遊戲）
  // 整頁共用一個播放器，第一次點畫面時先解鎖；不然 iPhone 不讓「別人點的歌」自己播出來
  const el = new Audio(); el.preload = 'none'; let song = null, timer = 0;
  const unlock = () => { ['pointerup', 'keydown'].forEach(e => removeEventListener(e, unlock, true)); if (song) return; el.muted = true; el.play().then(() => { if (!song) { el.pause(); el.currentTime = 0; } }).catch(() => {}); };
  const arm = () => { el.src = DJ_TRACKS[0].url; ['pointerup', 'keydown'].forEach(e => addEventListener(e, unlock, true)); };   // 只有跨年場景才載入音檔
  const level = () => { if (!song || bgm.muted || !heard()) return 0; const now = performance.now(); return bgm.vol * Math.max(0, Math.min(1, (now - song.at) / 300, (song.end - now) / (FADE * 1000))); };
  const back = () => { if (!document.getElementById('expFrame')) bgm.resume(); };
  function tick(){
    if (!song) return; if (performance.now() >= song.end) { stop(); return; }
    if (bgm.playing && heard()) bgm.pause(); else if (!heard() && song.near !== false) back(); song.near = heard();   // 走到另一層樓：聽回背景音樂
    const v = level(); el.volume = Math.min(1, v * 1.15); el.muted = v === 0;
  }
  function play(n){
    const t = DJ_TRACKS[n % DJ_TRACKS.length], now = performance.now(); song = {t, at:now, end:now + t.ms};
    if (!el.src.endsWith(t.url)) el.src = t.url; el.currentTime = 0; el.volume = 0; el.play().catch(() => {});
    if (heard()) bgm.pause(); clearInterval(timer); timer = setInterval(tick, 100); tick();
  }
  function stop(){ if (!song) return; song = null; clearInterval(timer); el.pause(); back(); }
  return {play, stop, arm, el, get playing(){ return song && song.t.name; }, get level(){ return level(); }};
}
