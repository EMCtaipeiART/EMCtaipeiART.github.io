// 配樂（Machi 用 Suno 做的，music/*.m4a，AAC）。TRACKS＝[循環起點秒, 循環終點秒]，由 tools/newyear-bgm.py 產生；前奏只播一次，之後在這兩點之間無縫循環。
// 用 AudioBufferSource 而不是 <audio>：循環點要準到取樣，手機上 <audio> 接不起來。解碼後很佔記憶體，所以只留正在播的那一首。
import { audio, isOn } from './sound.js?v=19';
const TRACKS = { hall: [43.5833, 130.6386], rain: [2.5774, 28.1711], sheep: [9.4273, 43.7202], beast: [20.5331, 47.1914], grab: [21.3404, 142.7888], dish: [35.8951, 130.5381], tile: [21.0685, 155.7974], day: [4.4889, 151.5313], night: [4.6382, 164.6355] };
const BORROW = { pin: 'sheep', poke: 'rain', ring: 'grab', scoop: 'sheep', rich: 'hall' };                                    // 還沒有自己的曲子：先借用
const VOL = .34, HURRY = 1.07, files = {};
let cur = null, want = { name: null }, turn = 0;
const nameOf = k => BORROW[k] || k;
const file = n => files[n] ||= fetch(`./music/${n}.m4a?v=1`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => { delete files[n]; throw e; });
/** 先下載，不解碼（打開遊戲說明時叫一次，按開始就不用等） */
export const warm = k => { if (isOn()) file(nameOf(k)).catch(() => {}); };
const place = () => { if (!cur?.src) return 0; const [a, b] = cur.loop, p = cur.at + (audio().currentTime - cur.since) * cur.rate; return p < b ? p : a + (p - a) % (b - a); };
function fade(v, sec) { const g = cur.gain.gain, t = audio().currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec); }
function halt(sec = .5) { if (!cur?.src) return; cur.at = place(); fade(0, sec); try { cur.src.stop(audio().currentTime + sec + .02); } catch (e) {} cur.src = null; }
function roll() {
  const a = audio(), s = a.createBufferSource(), g = a.createGain(); s.buffer = cur.buf; s.loop = true; [s.loopStart, s.loopEnd] = cur.loop; s.playbackRate.value = cur.rate; g.gain.value = 0;
  s.connect(g); g.connect(a.destination); s.start(0, cur.at); Object.assign(cur, { src: s, gain: g, since: a.currentTime });
}
async function sync(restart) {
  const a = audio(), my = ++turn, n = want.name, live = n && isOn() && !want.stop && !document.hidden;
  if (!a || !live) return halt(.25);
  if (cur && cur.name !== n) { halt(.6); cur = null; }
  if (!cur) {
    let buf; try { buf = await a.decodeAudioData((await file(n)).slice(0)); } catch (e) { return; }
    if (my !== turn) return; cur = { name: n, buf, loop: TRACKS[n], at: 0, rate: 1, src: null };
  } else if (restart) { halt(.2); cur.at = 0; }
  const rate = want.hurry ? HURRY : 1; if (rate !== cur.rate) { if (cur.src) { cur.at = place(); cur.since = a.currentTime; cur.src.playbackRate.value = rate; } cur.rate = rate; }
  if (!cur.src) roll(); fade(VOL * (want.soft ? .5 : 1), .6);
}
/** 換到某個畫面的狀態：k＝hall／各遊戲；stop＝暫停、soft＝結算時小聲、hurry＝最後倒數加快、fresh＝新的一場從頭播 */
export function scene(k, { stop = false, soft = false, hurry = false, fresh = false } = {}) {
  const w = { name: nameOf(k), stop, soft, hurry }; if (!fresh && JSON.stringify(w) === JSON.stringify(want)) return; want = w; sync(fresh && w.name !== 'hall');
}
/** 重要音效響起時先讓開：音量降到 to 倍，sec 秒後慢慢回來 */
export function duck(to, sec) { if (!cur?.src) return; const g = cur.gain.gain, t = audio().currentTime, v = VOL * (want.soft ? .5 : 1); g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * to, t + .2); g.setValueAtTime(v * to, t + .2 + sec); g.linearRampToValueAtTime(v, t + 1.2 + sec); }
/** 聲音開關、第一次碰畫面、切回分頁時重新對齊 */
export const refresh = () => sync();
document.addEventListener('visibilitychange', () => sync());
export const state = () => ({ name: cur?.name || null, on: !!cur?.src, at: place(), rate: cur?.rate, ctx: audio()?.state, vol: cur?.gain?.gain.value });
