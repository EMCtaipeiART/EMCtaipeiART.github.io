// 山頂老夜市四款遊戲共用的畫布底座：載圖、畫面大小、迴圈、暫停、倒數開場。遊戲本身只要給 update／draw／指標事件。
import { image } from './who.js?v=19';
import { play } from './sound.js?v=19';
import { makeFx, rnd } from './fx.js?v=19';
export const W = 390;
/** 進遊戲前才載圖；失敗可以重按 */
export function loader(dir, files, art) { let p = null; return () => (p ||= Promise.all(files.map(async f => { art[f.split('/').pop()] = await image(`./art${f[0] === '/' ? f : `/${dir}/${f}`}.webp?v=1`); })).catch(e => { p = null; throw e; })); }
/** o：{ g 規則, update(dt), draw(), resize(), ev 事件表, down/move/up(x, y, id, 是否觸控), key(code, 按下?), ready 開場字, end 結束後停留秒 } */
export function stage(canvas, o, hooks, opt = {}) {
  const c = canvas.getContext('2d', { alpha: false }), fx = makeFx(c, W), s = { c, fx, H: 780, k: 1, t: 0, count: opt.fast ? .01 : 1.5, done: 0 }; let raf = 0, last = 0, paused = false, sent = false;
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); s.k = canvas.width / W; s.H = canvas.height / s.k; o.resize?.(); }
  Object.assign(o, { s }); size();
  function update(dt) {
    s.t += dt; fx.update(dt); if (s.count > 0) { if ((s.count -= dt) <= 0) { play('go'); fx.say(W / 2, s.H * .44, o.ready, { size: 54, big: 1 }); } } else o.g.update(dt);
    for (const e of o.g.ev.splice(0)) { o.ev[e.k]?.(e); if (e.k === 'over') play('over'); } o.update?.(dt); hooks.frame?.(o.g);
    if (o.g.over && (s.done += dt) > (o.end || 1.3) && !sent) { sent = true; hooks.over?.(o.g); }
  }
  function draw() { c.setTransform(s.k, 0, 0, s.k, 0, 0); c.imageSmoothingQuality = 'high'; c.save(); if (fx.shake) c.translate(rnd(-fx.shake, fx.shake) * .5, rnd(-fx.shake, fx.shake) * .5); o.draw(); c.restore(); if (fx.flash > 0) { c.globalAlpha = Math.min(.55, fx.flash); c.fillStyle = '#fff2c9'; c.fillRect(0, 0, W, s.H); c.globalAlpha = 1; } }
  function frame(t) { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) { update(dt); draw(); } }
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * s.H, e.pointerId, e.pointerType !== 'mouse']; };
  const down = e => { e.preventDefault(); if (paused || s.count > 0 || o.g.over) return; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} o.down?.(...at(e)); }, move = e => { if (!paused) o.move?.(...at(e)); }, up = e => o.up?.(...at(e)), lost = e => (o.cancel || o.up)?.(...at(e));
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !o.key || paused || s.count > 0 || o.g.over) return; if (o.key(e.code, e.type === 'keydown')) e.preventDefault(); };
  const L = [[canvas, 'pointerdown', down], [canvas, 'pointermove', move], [canvas, 'pointerup', up], [canvas, 'pointercancel', lost], [window, 'keydown', key], [window, 'keyup', key], [window, 'resize', size]]; L.forEach(([t, n, f]) => t.addEventListener(n, f));
  fx.say(W / 2, s.H * .44, '準備', { size: 48, big: 1, life: 1.1 }); play('count'); raf = requestAnimationFrame(t => { last = t; frame(t); });
  return { g: o.g, view: o, pause(v) { paused = v; if (v) o.calm?.(); last = performance.now(); }, get paused() { return paused; }, stop() { cancelAnimationFrame(raf); L.forEach(([t, n, f]) => t.removeEventListener(n, f)); } };
}
/** 蓋滿畫面（以高度為準，左右裁掉） */
export function cover(c, im, H) { const h = Math.max(H, W * im.height / im.width), w = h * im.width / im.height; c.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
export const mid = (c, im, x, y, w, r = 0) => { const h = w * im.height / im.width; c.save(); c.translate(x, y); if (r) c.rotate(r); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); };
