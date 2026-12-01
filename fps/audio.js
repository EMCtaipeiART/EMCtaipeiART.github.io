// 音效（程式合成）、語音播報（fps/voice/ 的音檔，賽車與足球也共用）與背景音樂。
const MUSIC_KEY = 'emcBgmV1';   // 音量設定三款遊戲共用
const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

export const opts = { sfx: read('emcFpsSfx', '1') === '1', voice: read('emcFpsVoice', '1') === '1' };
export function setOpt(name, on) { opts[name] = on; write(name === 'sfx' ? 'emcFpsSfx' : 'emcFpsVoice', on ? '1' : '0'); }

let AC = null, noiseBuf = null;
export function unlock() {
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {}
  music.start();
}
function tone(f, d, type = 'sine', vol = .1, f2 = 0, delay = 0) {
  if (!AC || !opts.sfx) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, vol, f0 = 3000, f1 = 300) {
  if (!AC || !opts.sfx) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime;
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + d);
}
const last = {};
const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };

export const sfx = {
  shot(id) {
    if (!gate('shot', 65)) return;
    if (id === 'shotgun') { noise(.2, .26, 2500, 200); tone(90, .18, 'square', .06, 40); }
    else if (id === 'ruler') { noise(.25, .24, 4000, 200); tone(140, .22, 'sawtooth', .07, 40); }
    else if (id === 'phone') { noise(.2, .2, 1500, 150); tone(160, .18, 'sawtooth', .07, 60); }
    else if (id === 'laser') { tone(880, .07, 'sawtooth', .025, 660); }
    else { noise(.06, .11, 4200, 700); tone(320, .045, 'square', .025, 130); }
  },
  hit() { if (gate('hit', 70)) tone(1600, .04, 'square', .03, 1200); },
  kill() { if (gate('kill', 60)) { tone(988, .08, 'triangle', .09); tone(1319, .16, 'triangle', .09, 0, .06); } },
  boom() { if (gate('boom', 90)) { noise(.45, .3, 900, 60); tone(70, .4, 'sine', .16, 30); } },
  hurt() { if (gate('hurt', 220)) { tone(180, .14, 'sawtooth', .1, 70); noise(.1, .1, 900, 200); } },
  die() { tone(392, .2, 'sawtooth', .12, 196); tone(196, .5, 'sawtooth', .12, 80, .18); },
  wave() { [392, 523, 659].forEach((f, i) => tone(f, .16, 'triangle', .13, 0, i * .11)); },
  boss() { [196, 185, 196, 147].forEach((f, i) => tone(f, .3, 'sawtooth', .13, 0, i * .22)); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .13, 0, i * .09)); },
  skill() { tone(440, .18, 'triangle', .13, 880); noise(.2, .1, 3000, 800); },
  buy() { tone(784, .08, 'square', .07); tone(1175, .18, 'triangle', .1, 0, .07); },
  no() { tone(200, .12, 'square', .08, 140); },
};

const VOICE_DIR = 'voice/';
const voiceCache = {}; let voiceCur = null;
export function say(file) {
  if (!opts.voice) return;
  try {
    const a = voiceCache[file] || (voiceCache[file] = new Audio(VOICE_DIR + file + '.mp3'));
    if (voiceCur && voiceCur !== a) voiceCur.pause();
    voiceCur = a; a.currentTime = 0; a.volume = .9; a.play().catch(() => {});
  } catch (e) {}
}

export const music = (() => {
  let st = {}; try { st = JSON.parse(read(MUSIC_KEY, '{}')); } catch (e) {}
  let vol = typeof st.vol === 'number' ? st.vol : .3, muted = !!st.muted, el = null, started = false;
  const apply = () => { if (el) { el.volume = muted ? 0 : vol; el.muted = muted; } };
  return {
    start() {
      if (started) return;
      if (!el) { el = new Audio('bgm-mellow.m4a'); el.loop = true; el.preload = 'auto'; apply(); }
      started = true; el.play().catch(() => { started = false; });
    },
    pause() { el?.pause(); },
    resume() { if (started) el.play().catch(() => {}); },
    get vol() { return muted ? 0 : vol; },
    set(v) { vol = Math.max(0, Math.min(1, v)); muted = vol === 0; write(MUSIC_KEY, JSON.stringify({ vol, muted })); apply(); },
  };
})();
