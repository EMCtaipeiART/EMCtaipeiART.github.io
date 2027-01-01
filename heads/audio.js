// 音效：主要的用錄音檔（sfx/*.m4a，2027-01-01 Higgsfield 生成，tools/pack-sfx.py 裁切），其他小聲音用 WebAudio 即時合成。play(name, n)；n＝連線長度，越長音越高。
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
/** 錄音檔：f 檔名、v 音量、or 還沒載好時的替代合成音、gap 同一種最短間隔（秒）、rate 依 n 變音高 */
const FILES = {
  palready: { v: 1, or: 'magic' }, palduo: { v: 1, or: 'skill' }, meow: { v: .8, or: 'meow' }, slap: { v: 1, or: 'stamp' }, stretch: { v: .9, or: 'whoosh' }, bark: { v: .8, or: 'bark' }, cloud: { v: .9, or: 'puff' }, bondup: { v: .9, or: 'gacha' },
  enter: { v: .7, or: 'thud' }, tell: { v: .8, or: 'warn' }, hitme: { v: .75, or: 'thud', gap: .3 }, break: { f: 'brk', v: .9, or: 'break' }, down: { v: .9, or: 'boom' },
  popn: { v: .34, or: 'popn', gap: .03, rate: n => Math.min(1.7, .9 + n * .05) }, big: { v: .8, or: 'boom', gap: .2 }, pop: { v: .7, or: 'pop', gap: .05 }, fever: { v: .9, or: 'fever' }, coin: { v: .3, or: 'coin', gap: .04, rate: n => 1 + n % 4 * .06 },
  win: { v: .9, or: 'gacha' }, lose: { v: .9, or: 'lose' }, reveal: { v: .9, or: 'gacha' },
};
const got = {}, lastAt = {}; let V = '1';
function load(name) {
  const a = ac; if (!a || got[name]) return got[name]?.done; const q = got[name] = { buf: null };
  return q.done = fetch(`./sfx/${FILES[name].f || name}.m4a?v=${V}`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => { q.buf = b; }).catch(() => { setTimeout(() => { delete got[name]; }, 8000); });
}
/** 第一次碰畫面後在背景把音效抓好（約 270 KB，一個接一個，不跟畫面搶網路） */
let warmed = false;
async function warm() { if (warmed || !on || !ac) return; warmed = true; for (const n of Object.keys(FILES)) await load(n); }
function sample(name, n) {
  const m = FILES[name], a = ctx(); if (!m || !a) return false; if (window.emcPower?.quiet) return true;
  const b = got[name]?.buf; if (!b) { load(name); return false; }
  const t = a.currentTime; if (t - (lastAt[name] ?? -9) < (m.gap || .06)) return true; lastAt[name] = t;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; if (m.rate) s.playbackRate.value = m.rate(n); g.gain.value = m.v * sfxVol; s.connect(g); g.connect(a.destination); s.start(t); return true;
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const note = i => 523.25 * 2 ** (SCALE[Math.min(SCALE.length - 1, i)] / 12);
export function play(name, n = 0) {
  if (!on || sfxVol <= 0) return;
  if (FILES[name]) { if (sample(name, n)) { if (name === 'popn') tone(note(Math.min(13, n - 1)) / 2, .09, 'sine', .07); return; } name = FILES[name].or; }   // 報數的音階留著，疊在爆開聲底下
  switch (name) {
    case 'pick': tone(note(n), .09, 'triangle', .14); break;
    case 'clear': tone(note(Math.min(13, n)), .16, 'sine', .16); tone(note(Math.min(13, n)) * 1.5, .18, 'sine', .1, .05); break;
    case 'popn': tone(note(Math.min(13, n - 1)) / 2, .09, 'sine', .13); break;   // 一顆顆爆開，音一路往上。所有會同時響的音效都用同一個音階（note），不然會互相走音
    case 'combo': { const f = note(Math.min(13, n - 1)); tone(f, .1, 'triangle', .08); tone(f * 2, .12, 'sine', .04, .04); break; }
    case 'comboUp': [0, 4, 7, 12, 16].forEach((s, i) => tone(523.25 * 2 ** (s / 12), .18, 'triangle', .1, i * .05)); break;
    case 'coin': tone(note(5 + n % 3), .05, 'sine', .05); tone(note(7 + n % 3), .12, 'sine', .05, .045); break;
    case 'pop': tone(320, .18, 'sine', .22, 0, 2.4); break;
    case 'bubble': tone(880, .12, 'sine', .12, 0, 1.6); break;
    case 'skill': [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), .2, 'triangle', .14, i * .06)); break;
    case 'magic': [12, 16, 19, 24].forEach((s, i) => tone(523 * 2 ** (s / 12), .14, 'sine', .1, i * .04)); break;
    case 'fever': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(392 * 2 ** (s / 12), .16, 'square', .06, i * .05)); break;
    case 'end': tone(660, .3, 'triangle', .16); tone(440, .45, 'triangle', .16, .25); break;
    case 'lose': [7, 5, 3].forEach((s, i) => tone(392 * 2 ** (s / 12), .24, 'triangle', .15, i * .22)); tone(392, .7, 'triangle', .16, .66, .82); break;   // 闖關失敗：往下掉的四個音
    case 'tap': tone(700, .06, 'triangle', .1); break;
    case 'gacha': [0, 7, 12, 19, 24].forEach((s, i) => tone(440 * 2 ** (s / 12), .22, 'triangle', .13, i * .09)); break;
    case 'tick': tone(1200, .04, 'square', .05); break;
    case 'beat': tone(1046.5, .05, 'triangle', .1); tone(784, .07, 'triangle', .08, .18); break;   // 最後 10 秒：清脆的滴答（原本是 110Hz 低音，手機喇叭聽起來像怪聲）
    case 'warn': tone(784, .13, 'triangle', .15); tone(523.25, .22, 'triangle', .15, .12); break;
    case 'go': [0, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), .16, 'square', .08, i * .05)); break;
    // 招式（每位的聲音不同）
    case 'stamp': tone(165, .2, 'sine', .3, 0, .5); tone(82, .24, 'triangle', .2, .01, .6); break;
    case 'boom': tone(180, .35, 'sine', .45, 0, .3); tone(420, .16, 'triangle', .14, 0, .4); break;
    case 'stop': tone(392 * 2 ** (n * 4 / 12), .14, 'square', .08); tone(180, .1, 'sine', .25, 0, .6); break;
    case 'laser': tone(1800, .3, 'sawtooth', .05, 0, .25); tone(900, .35, 'sine', .12, 0, 2); break;
    case 'rewind': for (let i = 0; i < 8; i++) tone(500 + i * 130, .07, 'square', .04, i * .11, .6); break;
    case 'off': tone(900, .3, 'sine', .14, 0, .1); tone(260, .4, 'triangle', .14, .32, 3); break;
    case 'ice': tone(note(4 + n % 9) * 2, .2, 'sine', .1); tone(note(6 + n % 7) * 3, .12, 'sine', .05, .04); break;
    case 'shatter': [2600, 3400, 2100, 3900, 1700].forEach((f, i) => tone(f, .12, 'triangle', .06, i * .025, .7)); break;
    case 'puff': tone(220 + Math.min(16, n) * 34, .12, 'sine', .18, 0, 1.35); break;
    case 'horn': tone(392, .4, 'sawtooth', .07); tone(494, .4, 'sawtooth', .06); tone(588, .3, 'sawtooth', .05, .1); break;
    case 'zap': tone(1400, .14, 'sawtooth', .06, 0, .2); tone(2300, .1, 'square', .03, .03, .3); break;
    case 'whistle': tone(1180, .16, 'square', .05); tone(1180, .4, 'square', .05, .2); tone(940, .4, 'square', .04, .2); break;
    case 'pour': tone(500 + (n || Math.random() * 6) * 40, .09, 'sine', .08, 0, 1.5); break;
    case 'step': tone(160 + n * 22, .1, 'sawtooth', .07, 0, 1.4); tone(90, .1, 'sine', .3, 0, .6); break;
    case 'sing': [0, 4, 7, 12].forEach(s => tone(440 * 2 ** (s / 12), .7, 'triangle', .07, .05)); break;
    case 'scan': tone(300, .5, 'sawtooth', .03, 0, 3); tone(1200, .5, 'sine', .05, 0, 1.4); break;
    case 'paper': [0, .06, .12].forEach(d => tone(2400, .05, 'square', .025, d, .5)); break;
    case 'slash': tone(3200, .16, 'sawtooth', .05, 0, .12); tone(1900, .2, 'triangle', .1, .02, .3); break;
    case 'whoosh': tone(700, .16, 'sine', .12, 0, .3); break;
    case 'meow': tone(620, .16, 'triangle', .14, 0, 1.6); tone(990, .3, 'triangle', .12, .15, .6); break;
    case 'bark': tone(330, .1, 'sawtooth', .1, 0, .6); tone(360, .12, 'sawtooth', .1, .17, .55); break;
    // 怪物的進場與招式
    case 'thud': tone(150, .22, 'sine', .4, 0, .45); tone(300, .08, 'triangle', .12, 0, .5); break;
    case 'alarm': for (let i = 0; i < 6; i++) tone(i % 2 ? 1568 : 1318, .06, 'triangle', .11, i * .07); break;
    case 'fire': tone(260, .5, 'sawtooth', .06, 0, .35); tone(520, .35, 'triangle', .12, 0, .3); break;
    case 'squish': tone(300, .16, 'sine', .2, 0, .5); tone(520, .12, 'sine', .1, .08, 1.7); break;
    case 'lock': tone(1046, .05, 'triangle', .14); tone(698, .1, 'triangle', .14, .07); break;
    case 'break': [0, 5, 12].forEach((s, i) => tone(784 * 2 ** (s / 12), .14, 'triangle', .14, i * .05)); tone(2600, .12, 'triangle', .05, 0, .6); break;
    case 'card': tone(660, .1, 'triangle', .12); tone(990, .14, 'triangle', .1, .06); break;
  }
}
export const unlock = () => { const a = ctx(); warm(); return a; };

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
