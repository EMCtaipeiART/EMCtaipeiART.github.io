// DJ 台的跳舞音樂：播放時背景音樂先停，播完接回去；音量與靜音跟著左下角的音樂控制。
// 三首舞曲：url 有填就播音檔（放在 pixel-plaza/ 底下），沒填就用 WebAudio 現場合成。換成 Suno 的歌只要填 url，要播完整首就填 ms（毫秒）。
export const DJ_TRACKS = [
  {name:'午夜 House', url:'', ms:0, bpm:124, style:'house'},
  {name:'放克迪斯可', url:'', bpm:116, style:'funk'},
  {name:'倒數電子舞曲', url:'', bpm:128, style:'edm'}
];
export const DJ_MS = 45000;   // 一次播多久
const FADE = 1.2, hz = n => 440 * Math.pow(2, (n - 69) / 12);

export function createDj({bgm, heard}){   // heard()：這個人現在聽不聽得到（同一層樓、沒有開小遊戲）
  let ctx = null, master = null, noise = null, song = null, timer = 0;
  function audio(){
    if (ctx) return ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return ctx;
  }
  function tone(out, type, f, t, len, vol, cut, glide){ const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + len * .6); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); let n = o; if (cut) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(Math.max(200, cut * .35), t + len); n = o.connect(q); } n.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03); }
  function hiss(out, t, len, vol, freq, type = 'highpass'){ const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(q); q.connect(g); g.connect(out); s.start(t); s.stop(t + len); }
  const kick = (o, t, v = .95) => tone(o, 'sine', 150, t, .3, v, 0, 42), clap = (o, t, v = .4) => hiss(o, t, .16, v, 1500, 'bandpass'), hat = (o, t, v = .16, l = .05) => hiss(o, t, l, v, 7500);
  // 每一拍切 16 分音符；bar＝第幾小節。前四小節鋪陳、之後全開，每八小節休息半小節再進來
  function step(style, out, i, t, spb){
    const s = i % 16, bar = Math.floor(i / 16), full = bar >= 2, gap = bar % 8 === 7 && s >= 8, chords = {house:[[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 65]], funk:[[52, 59, 62, 67], [57, 61, 64, 67], [52, 59, 62, 67], [59, 62, 66, 69]], edm:[[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]}[style], c = chords[bar % 4], root = c[0] - 24;
    if (!gap && s % 4 === 0) kick(out, t); if (s % 8 === 4) clap(out, t); if (gap && s % 2 === 0) clap(out, t, .12 + (s - 8) * .035);
    if (style === 'house') { if (s % 4 === 2) hat(out, t, .2, .11); else if (full) hat(out, t, .07); if ([3, 6, 11, 14].includes(s)) c.forEach(n => tone(out, 'sawtooth', hz(n), t, .2, .055, full ? 2600 : 900)); if ([2, 5, 7, 10, 13, 15].includes(s)) tone(out, 'triangle', hz(root + (s === 7 || s === 15 ? 12 : 0)), t, spb * .24, .5, 700); if (full && [0, 6, 12].includes(s)) tone(out, 'sine', hz(c[(bar + s / 6) % 4 | 0] + 12), t, .35, .11); }
    else if (style === 'funk') { hat(out, t, s % 4 === 2 ? .2 : .08, s % 4 === 2 ? .09 : .04); const B = {0:0, 3:12, 4:0, 6:10, 7:12, 10:0, 11:3, 12:5, 14:7}; if (s in B) tone(out, 'sawtooth', hz(root + B[s]), t, spb * .2, .34, 1100); if ([2, 3, 6, 9, 11, 14].includes(s)) c.slice(1).forEach(n => tone(out, 'square', hz(n + 12), t, .07, .042, 3600)); if (full && bar % 2 && [0, 3, 6, 8, 11].includes(s)) tone(out, 'sawtooth', hz([76, 74, 71, 74, 67][[0, 3, 6, 8, 11].indexOf(s)]), t, .16, .1, 3000); }
    else { hat(out, t, s % 4 === 2 ? .22 : .06, s % 4 === 2 ? .1 : .035); if (s % 4) tone(out, 'sawtooth', hz(root), t, spb * .22, .3, 650); if (full && [0, 3, 6, 8, 11, 14].includes(s)) c.forEach(n => { tone(out, 'sawtooth', hz(n + 12), t, .24, .05, 5200); tone(out, 'sawtooth', hz(n + 12) * 1.007, t, .24, .05, 5200); }); if ([0, 3, 6, 10, 12].includes(s)) tone(out, 'square', hz([76, 79, 76, 74, 72][[0, 3, 6, 10, 12].indexOf(s)]), t, .18, full ? .075 : .05, 3200); }
  }
  const level = () => { if (!song || bgm.muted || !heard()) return 0; const now = performance.now(); return bgm.vol * Math.max(0, Math.min(1, (now - song.at) / 300, (song.end - now) / (FADE * 1000))); };
  function drop(s){ if (s.el) { s.el.pause(); s.el.src = ''; } if (s.out) { s.out.gain.setTargetAtTime(0, ctx.currentTime, .04); setTimeout(() => s.out.disconnect(), 400); } }
  function tick(){
    if (!song) return; if (performance.now() >= song.end) { stop(); return; }
    if (bgm.playing && heard()) bgm.pause(); else if (!heard() && song.near !== false && !document.getElementById('expFrame')) bgm.resume(); song.near = heard();   // 走到另一層樓：聽回背景音樂
    const v = level(); if (song.el) song.el.volume = Math.min(1, v * 1.15); if (song.out) { song.out.gain.setTargetAtTime(v * 1.1, ctx.currentTime, .05); const spb = 60 / song.t.bpm; if (song.next < ctx.currentTime - .5) song.next = ctx.currentTime + .05; while (song.next < ctx.currentTime + .35) { step(song.t.style, song.out, song.i++, song.next, spb); song.next += spb / 4; } }
  }
  function synth(s){ if (!audio()) return; ctx.resume().catch(() => {}); s.out = ctx.createGain(); s.out.gain.value = 0; s.out.connect(master); s.next = ctx.currentTime + .08; s.i = 0; }
  function play(n){
    const t = DJ_TRACKS[n % DJ_TRACKS.length]; if (song) drop(song); const now = performance.now(), s = song = {t, at:now, end:now + (t.ms || DJ_MS)};
    if (t.url) { s.el = new Audio(t.url); s.el.volume = 0; s.el.play().catch(() => { if (song === s && !s.out) { s.el = null; synth(s); } }); } else synth(s);
    if (heard()) bgm.pause(); clearInterval(timer); timer = setInterval(tick, 100); tick();
  }
  function stop(){ if (!song) return; const s = song; song = null; clearInterval(timer); drop(s); if (!document.getElementById('expFrame')) bgm.resume(); }
  return {play, stop, get playing(){ return song && song.t.name; }, get level(){ return level(); }, get ctx(){ return ctx; }, get out(){ return song && song.out; }};
}
