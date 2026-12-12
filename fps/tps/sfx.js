// 音效：Higgsfield 生成的短音檔（fps/tps/sfx/*.mp3，單聲道約 2～18KB）。
// 用 WebAudio 預先解碼、可同時重疊播放；檔案還沒載到或載入失敗時，退回舊版程式合成的音效（../audio.js）。
import { sfx as synth, unlock as unlockSynth } from '../audio.js?v=10';

const NAMES = ['shot_stapler', 'shot_shotgun', 'shot_ruler', 'shot_phone', 'shot_laser', 'shot_mouse', 'hit', 'kill', 'boom', 'hurt', 'die', 'wave', 'boss', 'clear', 'skill', 'dash', 'jump', 'levelup', 'orb', 'buy', 'no', 'click', 'ult'];
const KEY = 'emcChairSfxVol';
let AC = null, master = null, loading = false;
const buf = {}, last = {};
let vol = (() => { try { const v = parseFloat(localStorage.getItem(KEY)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : .8; } catch (e) { return .8; } })();

function load() {
  if (loading || !AC) return; loading = true;
  for (const n of NAMES) {
    fetch(new URL(`./sfx/${n}.mp3?v=2`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).then(b => { buf[n] = b; }).catch(() => {});
  }
}
export function unlock() {
  unlockSynth();
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = vol; master.connect(AC.destination); }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { return; }
  load();
}
export const sfxVolume = () => vol;
export function setSfxVolume(v) { vol = Math.max(0, Math.min(1, v)); if (master) master.gain.value = vol; try { localStorage.setItem(KEY, String(vol)); } catch (e) {} }

let shotBus = null;
/** 槍聲專用通道：低通（去掉刺耳高頻）＋壓縮（連射疊音時壓住峰值） */
function bus() {
  if (shotBus || !AC) return shotBus || master;
  try {
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = .5;
    const cp = AC.createDynamicsCompressor(); cp.threshold.value = -24; cp.knee.value = 12; cp.ratio.value = 6; cp.attack.value = .002; cp.release.value = .12;
    const g = AC.createGain(); g.gain.value = .8;
    lp.connect(cp); cp.connect(g); g.connect(master); shotBus = lp;
  } catch (e) { shotBus = master; }
  return shotBus;
}
const voices = {};
/** 播一個音檔；gap＝同一個音最短間隔（毫秒），v＝音量，jit＝音量隨機幅度，rate＝隨機音高範圍，max＝同時最多幾個，to＝輸出通道 */
function play(n, { gap = 0, v = 1, jit = 0, rate = 0, max = 0, to, fallback } = {}) {
  const now = performance.now();
  if (gap && now - (last[n] || 0) < gap) return; last[n] = now;
  if (!vol) return;
  const b = buf[n];
  if (!b || !AC) { fallback?.(); return; }
  if (max && (voices[n] || 0) >= max) return;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; if (rate) s.playbackRate.value = 1 + (Math.random() * 2 - 1) * rate;
  g.gain.value = v * (1 - Math.random() * jit); s.connect(g); g.connect(to || master);
  voices[n] = (voices[n] || 0) + 1; s.onended = () => { voices[n]--; };
  s.start();
}
// 槍聲音量（2026-12-12 使用者說太吵，整體調降約一半；連射武器更小、間隔拉長、同時最多 2 聲）
const SHOT = {
  stapler: { v: .2, gap: 120, max: 2 },
  shotgun: { v: .34, gap: 0, max: 2 },
  ruler: { v: .3, gap: 0, max: 2 },
  phone: { v: .32, gap: 0, max: 2 },
  laser: { v: .12, gap: 180, max: 1 },
  mouse: { v: .14, gap: 140, max: 2 },
};
export const sfx = {
  shot(id = 'stapler') { const k = SHOT[id] ? id : 'stapler', o = SHOT[k]; play('shot_' + k, { ...o, jit: .3, rate: .08, to: bus(), fallback: () => synth.shot(id) }); },
  hit() { play('hit', { gap: 90, v: .28, jit: .25, max: 3, rate: .1, fallback: synth.hit }); },
  kill() { play('kill', { gap: 60, v: .4, rate: .12, fallback: synth.kill }); },
  boom() { play('boom', { gap: 120, v: .5, max: 2, rate: .05, fallback: synth.boom }); },
  hurt() { play('hurt', { gap: 220, v: .7, fallback: synth.hurt }); },
  die() { play('die', { v: .8, fallback: synth.die }); },
  wave() { play('wave', { gap: 400, v: .7, fallback: synth.wave }); },
  boss() { play('boss', { gap: 800, v: .8, fallback: synth.boss }); },
  clear() { play('clear', { gap: 400, v: .7, fallback: synth.clear }); },
  skill() { play('skill', { gap: 150, v: .7, fallback: synth.skill }); },
  dash() { play('dash', { gap: 150, v: .6, fallback: synth.skill }); },
  jump() { play('jump', { gap: 150, v: .55, fallback: synth.skill }); },
  levelup() { play('levelup', { gap: 300, v: .7, fallback: synth.wave }); },
  orb() { play('orb', { gap: 45, v: .22, rate: .15 }); },
  buy() { play('buy', { gap: 100, v: .6, fallback: synth.buy }); },
  no() { play('no', { gap: 150, v: .5, fallback: synth.no }); },
  click() { play('click', { gap: 40, v: .45 }); },
  ult() { play('ult', { gap: 300, v: .8, fallback: synth.clear }); },
};
