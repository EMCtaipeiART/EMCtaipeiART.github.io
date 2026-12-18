// 音效：全部用 WebAudio 即時合成（不用音檔）。play(name, n)；n＝連線長度，越長音越高。
// 設定（首頁與暫停視窗的「設定」）：音效、音樂各自音量 0～1 與開關
let ac = null, on = true, sfxVol = 1, musOn = true, musVol = 1;
export function setAudio(o) {
  on = Boolean(o.sfxOn); sfxVol = clamp01(o.sfx); musVol = clamp01(o.mus);
  const was = musOn; musOn = Boolean(o.musOn);
  if (!musOn) { if (was) stopMusic(); }
  else if (want && !cur) music(want, { restart: false });
  else if (cur) fadeTo(tracks[cur], (VOL[cur] || BASE) * musVol);
}
const clamp01 = v => Math.max(0, Math.min(1, Number.isFinite(+v) ? +v : 1));
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, type = 'sine', vol = .18, at = 0, slide = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * sfxVol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const note = i => 523.25 * 2 ** (SCALE[Math.min(SCALE.length - 1, i)] / 12);
export function play(name, n = 0) {
  if (!on || sfxVol <= 0) return;
  switch (name) {
    case 'pick': tone(note(n), .09, 'triangle', .14); break;
    case 'clear': tone(note(Math.min(13, n)), .16, 'sine', .16); tone(note(Math.min(13, n)) * 1.5, .18, 'sine', .1, .05); break;
    case 'pop': tone(320, .18, 'sine', .22, 0, 2.4); break;
    case 'bubble': tone(880, .12, 'sine', .12, 0, 1.6); break;
    case 'skill': [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), .2, 'triangle', .14, i * .06)); break;
    case 'magic': [12, 16, 19, 24].forEach((s, i) => tone(523 * 2 ** (s / 12), .14, 'sine', .1, i * .04)); break;
    case 'fever': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(392 * 2 ** (s / 12), .16, 'square', .06, i * .05)); break;
    case 'end': tone(660, .3, 'triangle', .16); tone(440, .45, 'triangle', .16, .25); break;
    case 'tap': tone(700, .06, 'triangle', .1); break;
    case 'gacha': [0, 7, 12, 19, 24].forEach((s, i) => tone(440 * 2 ** (s / 12), .22, 'triangle', .13, i * .09)); break;
    case 'tick': tone(1200, .04, 'square', .05); break;
    case 'beat': tone(110, .16, 'sine', .4, 0, .55); tone(95, .2, 'sine', .3, .17, .55); break;
    case 'warn': tone(880, .14, 'square', .09); tone(110, .2, 'sine', .4, 0, .5); break;
    case 'go': [0, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), .16, 'square', .08, i * .05)); break;
    case 'card': tone(660, .1, 'triangle', .12); tone(990, .14, 'triangle', .1, .06); break;
  }
}
export const unlock = () => ctx();

// ---- 背景音樂（Machi 用 Suno 做的，heads/music/*.m4a，AAC 96k）----
// 用 <audio> 串流＋WebAudio 增益做淡入淡出（iOS 不能直接改 audio.volume）；只載入要播的那首，首頁不放音樂省電。
const VOL = { fever: .42, result: .45 }, BASE = .34, FADE = .6;
const tracks = {}; let cur = null, want = null;
function track(name) {
  if (tracks[name]) return tracks[name];
  const a = ctx(); if (!a) return null;
  const el = new Audio(`./music/${name}.m4a?v=1`); el.preload = 'auto'; el.loop = name !== 'result'; el.setAttribute('playsinline', '');
  const g = a.createGain(); g.gain.value = 0;
  try { a.createMediaElementSource(el).connect(g); g.connect(a.destination); } catch (e) { return null; }
  return (tracks[name] = { el, g });
}
function fadeTo(t, v) { const a = ctx(); if (!a || !t) return; const now = a.currentTime; t.g.gain.cancelScheduledValues(now); t.g.gain.setValueAtTime(t.g.gain.value, now); t.g.gain.linearRampToValueAtTime(v, now + FADE); }
/** 換音樂：name＝null 表示停；restart:false 從上次停下的地方接著播（Fever 結束回到原曲） */
export function music(name, { restart = true } = {}) {
  want = name;
  if (cur && cur !== name) { const old = tracks[cur], n = cur; fadeTo(old, 0); setTimeout(() => { if (cur !== n) old.el.pause(); }, FADE * 1000 + 50); }
  cur = null;
  if (!name || !musOn) return;
  const t = track(name); if (!t) return;
  cur = name;
  if (restart) try { t.el.currentTime = 0; } catch (e) {}
  t.el.play().catch(() => {});
  fadeTo(t, (VOL[name] || BASE) * musVol);
}
export function stopMusic() { const w = want; music(null); want = w; }
export function pauseMusic(p) { const t = cur && tracks[cur]; if (!t) return; if (p) t.el.pause(); else t.el.play().catch(() => {}); }
