// 走春牧羊的音效：配合特效的錄音檔（sfx/*.m4a），爆開的時間對準畫面爆開的那一格。
// 還沒下載好或播不出來時，退回 sound.js 即時合成的聲音。按鈕、羊叫聲仍用 sound.js。
import { audio, isOn, play } from './sound.js?v=20';
import { duck } from './music.js?v=22';
const V = new URL(import.meta.url).searchParams.get('v') || '';
/** at 檔案裡第幾秒爆開（tools/herd-sfx-cut.py 會印出來）、vol 音量、or 沒載到時的替代聲音 */
const CUE = {
  legend: { at: .78, or: 'fever' }, rare: { at: .73, or: 'charm' }, fanl: { at: .05, vol: .8 }, fanr: { at: .06, vol: .8 },
  wood: { at: .21 }, fire: { at: .08 }, water: { at: .07 }, earth: { at: .1 }, metal: { at: .18 },
  hit: { at: .01, or: 'pop' }, pot: { at: 1.24, or: 'drop' }, leap: { at: .01 }, item: { at: .68, or: 'saved' }, star: { at: .05, or: 'charm' },
  fuse: { at: .83, or: 'charm' }, rise: { at: .71, or: 'saved' }, bloom: { at: .38, or: 'saved' },
  grab: { at: .01, or: 'charm' }, loot: { at: .13, or: 'fever' }, sow: { at: .01, or: 'land' }, feed: { at: .01, or: 'land' }, greet: { at: .02, or: 'saved' },
};
const SMALL = ['sow', 'feed', 'grab', 'greet', 'pot', 'leap', 'hit', 'item', 'star', 'loot'], got = {}, live = new Set(); let bus = null;
/** 下載並解開；聲音關著就不抓 */
function load(n) {
  const a = audio(); if (!a || !isOn() || got[n]) return got[n]?.done; const q = got[n] = { buf: null };
  return q.done = fetch(`sfx/${n}.m4a?v=${V}`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => { q.buf = b; }).catch(() => { delete got[n]; });
}
export const warm = (...l) => { for (const n of l) if (CUE[n]) load(n); };
/** 進遊戲後先抓常用的短音，再慢慢抓其他的 */
export async function ready() { for (const n of [...SMALL, ...Object.keys(CUE)]) await load(n); }
function out() { const a = audio(); if (!bus) { bus = a.createGain(); const c = a.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 4; const o = a.createGain(); o.gain.value = .66; bus.connect(c); c.connect(o); o.connect(a.destination); } bus.gain.value = isOn() ? .85 : 0; return bus; }
/** wait 秒後爆開；scene 表示屬於登場畫面，關掉畫面時跟著收掉 */
export function cue(n, wait = 0, { vol = 1, rate = 1, scene = false } = {}) {
  const a = audio(), m = CUE[n], b = got[n]?.buf; if (!a || !isOn() || document.hidden || window.emcPower?.quiet) return;
  if (!b || a.state !== 'running') { load(n); if (m.or) setTimeout(() => play(m.or), wait * 1000); return; }
  const s = a.createBufferSource(), g = a.createGain(), at = a.currentTime + wait - m.at / rate, t = Math.max(a.currentTime, at), skip = (t - at) * rate; s.buffer = b; s.playbackRate.value = rate;
  const v = vol * (m.vol || 1); g.gain.setValueAtTime(skip > .01 ? 0 : v, t); if (skip > .01) g.gain.linearRampToValueAtTime(v, t + .012); s.connect(g); g.connect(out()); s.start(t, skip);
  const o = { n, s, g, scene, hit: at + m.at / rate }; live.add(o); s.onended = () => live.delete(o);
}
// 切走：正在播的音效到此為止，回來不要接著放尾巴（配樂會接著播）
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const o of live) { try { o.g.disconnect(); o.s.stop(); } catch (e) {} live.delete(o); } });
/** 登場畫面關掉：聲音快速收小 */
export function hush(sec = .3) { const a = audio(); for (const o of live) if (o.scene) { const t = a.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + sec); try { o.s.stop(t + sec + .02); } catch (e) {} live.delete(o); } if (a) duck(1, 0); }
/** 重要的時刻：配樂先讓開 */
export const hold = (to, sec) => { if (isOn()) duck(to, sec); };
addEventListener('herdsound', () => setTimeout(() => { if (bus) bus.gain.value = isOn() ? .85 : 0; if (isOn()) ready(); }));
export const state = () => ({ loaded: Object.keys(got).filter(n => got[n].buf), live: [...live].map(o => [o.n, o.hit]) });
export const buffer = n => got[n]?.buf;
