// 音效：全部用 WebAudio 即時合成（不用音檔）。play(name, n)；n＝連線長度，越長音越高。
let ac = null, on = true;
export const setSound = v => { on = Boolean(v); };
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, type = 'sine', vol = .18, at = 0, slide = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const note = i => 523.25 * 2 ** (SCALE[Math.min(SCALE.length - 1, i)] / 12);
export function play(name, n = 0) {
  if (!on) return;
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
