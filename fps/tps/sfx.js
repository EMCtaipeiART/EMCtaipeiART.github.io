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
    fetch(new URL(`./sfx/${n}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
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

/** 播一個音檔；gap＝同一個音最短間隔（毫秒），v＝音量，rate＝隨機音高範圍 */
function play(n, { gap = 0, v = 1, rate = 0, fallback } = {}) {
  const now = performance.now();
  if (gap && now - (last[n] || 0) < gap) return; last[n] = now;
  if (!vol) return;
  const b = buf[n];
  if (!b || !AC) { fallback?.(); return; }
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; if (rate) s.playbackRate.value = 1 + (Math.random() * 2 - 1) * rate;
  g.gain.value = v; s.connect(g); g.connect(master); s.start();
}
const SHOT_VOL = { stapler: .45, shotgun: .7, ruler: .6, phone: .65, laser: .35, mouse: .35 };
export const sfx = {
  shot(id = 'stapler') { const k = SHOT_VOL[id] ? id : 'stapler'; play('shot_' + k, { gap: k === 'laser' ? 110 : 65, v: SHOT_VOL[k], rate: .06, fallback: () => synth.shot(id) }); },
  hit() { play('hit', { gap: 70, v: .35, rate: .1, fallback: synth.hit }); },
  kill() { play('kill', { gap: 60, v: .4, rate: .12, fallback: synth.kill }); },
  boom() { play('boom', { gap: 90, v: .7, rate: .05, fallback: synth.boom }); },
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
