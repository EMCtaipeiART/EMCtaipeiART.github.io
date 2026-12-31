// 音效：WebAudio 即時合成，經過一點殘響讓聲音不乾。配樂在 music.js。
let ac, out, on = true, woke = false; try { on = localStorage.getItem('newyearSound') !== '0'; } catch (e) {}
export const isOn = () => on, audio = () => ac;
export function toggle() { on = !on; try { localStorage.setItem('newyearSound', on ? '1' : '0'); } catch (e) {} if (out) out.gain.value = on ? .8 : 0; return on; }
export function unlock() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .8 : 0;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    const len = ac.sampleRate * 1.1, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    const rv = ac.createConvolver(), rg = ac.createGain(); rv.buffer = b; rg.gain.value = .22; out.connect(rv); rv.connect(rg); rg.connect(comp);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
const P = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = i => 587.33 * 2 ** (P[Math.min(P.length - 1, i)] / 12);
// 撥弦：基音＋兩個泛音快速衰減，像古箏
function pluck(f, vol = .2, at = 0, dur = .5) {
  const t = ac.currentTime + at;
  [[1, 1], [2.003, .42], [3.01, .16]].forEach(([m, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * m, t + .04);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + dur / m ** .5); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); });
}
function noise(dur, vol, f, at = 0, q = 1, type = 'bandpass') {
  const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  n.buffer = b; n.connect(fl); fl.connect(g); g.connect(out); n.start(t);
}
function drum(vol = .6, at = 0, f = 130) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(48, t + .16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g); g.connect(out); o.start(t); o.stop(t + .4); noise(.03, vol * .3, 900, at); }
function gong(vol = .3) { const t = ac.currentTime; [196, 247, 311, 415, 523].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (i + 1.4), t + .02 + i * .012); g.gain.exponentialRampToValueAtTime(.001, t + 2 - i * .2); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.1); }); noise(.3, vol * .3, 3000); }
// 羊叫：鋸齒波加抖音，過兩個母音共鳴
function baa(p = 1) {
  const t = ac.currentTime + .03, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), d = .3 + Math.random() * .1, f = 390 * p * (.94 + Math.random() * .12);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .92, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + .07); o.frequency.linearRampToValueAtTime(f * .88, t + d); l.frequency.value = 17; lg.gain.value = f * .05; l.connect(lg); lg.connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .04); g.gain.setValueAtTime(.1, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d);
  [[820, 1], [1750, .6]].forEach(([q, v]) => { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = 4; bg.gain.value = v; o.connect(b); b.connect(bg); bg.connect(g); });
  g.connect(out); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05);
}
// 年獸低吼：兩個走音的鋸齒波加低頻雜音
function roar(d = .9, v = .3) {
  const t = ac.currentTime, fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(300, t); fl.frequency.linearRampToValueAtTime(1100, t + d * .35); fl.frequency.linearRampToValueAtTime(220, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .07); g.gain.exponentialRampToValueAtTime(.001, t + d); fl.connect(g); g.connect(out);
  for (const f of [71, 95.5]) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + d); l.frequency.value = 27; lg.gain.value = 13; l.connect(lg); lg.connect(o.frequency); o.connect(fl); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); }
  noise(d * .8, v * .5, 420, .03, .6);
}
export function play(k, n = 0) {
  if (!on || window.emcPower?.quiet) return; unlock(); if (!ac || ac.state === 'closed') return; if (ac.state === 'running') woke = true; else if (woke) return;   // 引擎停著時不排音效，不然會積到恢復的瞬間一起響；第一次碰畫面還在啟動的那次例外
  ({
    // 麻將：牌敲牌的脆響、碰牌、洗牌
    tile: () => { noise(.035, .3, 3300, 0, 1.6); noise(.05, .2, 1500, .012, 1.2); pluck(hz(Math.min(10, n)) * 2, .05, .01, .16); }, thud: () => { noise(.05, .16, 480, 0, .9); },
    pong: () => { for (let i = 0; i < 3; i++) noise(.03, .3, 2600 + i * 500, i * .028, 1.6); [0, 2, 4].forEach((j, i) => pluck(hz(Math.min(10, j + n)), .17, .03 + i * .045, .6)); drum(.3, .02, 160); },
    shuffle: () => { for (let i = 0; i < 22; i++) noise(.03 + Math.random() * .03, .08 + Math.random() * .16, 1700 + Math.random() * 2400, i * .034 + Math.random() * .03, 1.5); },
    roar: () => roar(), growl: () => roar(.5, .17), whoosh: () => noise(.3, .28, 900, 0, .7), toss: () => { noise(.12, .1, 2200, 0, .8); pluck(hz(n % 11), .07, 0, .2); }, ready: () => { gong(.26); pluck(hz(7), .15, .1); pluck(hz(10), .15, .2, .8); },
    pop: () => { for (let i = 0; i < 3; i++) noise(.05, .26, 1300 + Math.random() * 1800, i * .035, .8); }, boom: () => { drum(.75, 0, 120); noise(.3, .34, 500, 0, .5); noise(.12, .25, 2400, .03, .7); },
    baa: () => baa(n || 1), land: () => { drum(.34, 0, 170); noise(.09, .1, 600, 0, .7); }, wind: () => { noise(.9, .3, 700, 0, 1.4); noise(.7, .2, 1300, .15, 2); },
    red: () => { pluck(hz(n % 11), .17); noise(.05, .05, 4200); },
    gold: () => { [4, 7, 10].forEach((i, j) => pluck(hz(i), .16, j * .05, .7)); },
    coin: () => { pluck(1760, .09, 0, .25); pluck(2349, .08, .05, .3); },
    boss: () => { gong(.22); [2, 5, 9].forEach((i, j) => pluck(hz(i), .16, .08 + j * .07)); },
    overtime: () => { drum(.5, 0, 90); pluck(220, .18, .05); pluck(207, .18, .22, .8); },
    cracker: () => { for (let i = 0; i < 11; i++) noise(.05 + Math.random() * .05, .34, 1200 + Math.random() * 2400, i * .045 + Math.random() * .02, .7); drum(.5, 0, 110); },
    paper: () => { noise(.16, .3, 2600, 0, .6); drum(.25, .02, 160); },
    bill: () => { noise(.12, .2, 3600, 0, .8); pluck(311, .14, .03); },
    charm: () => { pluck(hz(5), .18); pluck(hz(8), .18, .09, .9); },
    fever: () => { gong(.32); [0, 2, 4, 5, 7, 9, 10].forEach((i, j) => pluck(hz(i), .17, j * .06, .8)); [0, .18, .36, .45, .54].forEach(a => drum(.45, a)); },
    drop: () => pluck(hz(Math.min(10, n)), .14, 0, .28),
    saved: () => { [5, 7, 9].forEach((i, j) => pluck(hz(i), .17, j * .06, .8)); for (let i = 0; i < 5; i++) pluck(1900 + Math.random() * 900, .05, i * .04, .2); },
    lose: () => { [6, 4, 2, 0].forEach((i, j) => pluck(hz(i) / 2, .13, j * .06, .3)); noise(.2, .16, 900, 0, .5); },
    tick: () => { drum(.4, 0, n <= 3 ? 190 : 150); }, count: () => { drum(.7); }, go: () => { gong(.3); drum(.7); },
    ask: () => { pluck(hz(7), .16); pluck(hz(4), .16, .13); pluck(hz(8), .16, .28, .7); }, askOk: () => { [2, 4, 5, 8].forEach((i, j) => pluck(hz(i), .16, j * .07)); }, askBad: () => { pluck(294, .18); pluck(277, .18, .16, .7); },
    over: () => { gong(.36); [9, 7, 5, 4, 2, 0].forEach((i, j) => pluck(hz(i), .15, .2 + j * .1, .9)); }, tap: () => pluck(880, .1, 0, .2), full: () => {}, dep: () => noise(.18, .14, 700, 0, .6),
  })[k]?.();
}
