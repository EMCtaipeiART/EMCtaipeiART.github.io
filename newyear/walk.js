// 大街可以往上滑：下面是年貨大街，穿過雲海是山頂老夜市。自己的人物會跟著捲動沿路走上去。
import { loadAtlas } from './who.js?v=22';
import { roadX } from './street.js?v=22';
const $ = id => document.getElementById(id), H = 1.7684; let box, me, cv, art = null, face = -1, at = 0, idle = 0, up;
const cq = () => box.clientWidth / 100, max = () => box.scrollHeight - box.clientHeight, low = () => max() - box.scrollTop;          // low：離街口多遠（px）
function turn(f) { if (!art || f === face) return; face = f; const a = art.height, g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, 240, 240); g.drawImage(art, a * Math.min(f, Math.round(art.width / a) - 1), 0, a, a, 0, 0, 240, 240); }
function put() {
  if (!box.clientWidth) return; const l = Math.max(0, low()), t = l / Math.max(1, max()), b = l / cq() + 25 + 95 * t, y = 100 - b / H, w = y > 78 ? 15 : Math.max(11.5, 15 - (78 - y) * .08);
  me.style.transform = `translate(${roadX(y).toFixed(2)}cqw,${(-b).toFixed(2)}cqw)`; me.style.setProperty('--w', w.toFixed(2) + 'cqw'); me.style.opacity = y < 77 && y > 65 ? 0 : 1; me.classList.toggle('fly', y < 14 && y > -10);
  const high = t > .45; $('hall').classList.toggle('away', l > 26); if (up.dataset.high !== String(high)) { up.dataset.high = high; up.innerHTML = high ? '<i>↓</i>回街口' : '<i>↑</i>山頂老夜市'; }
}
export function openWalk(name) {
  box = $('walk'); me = $('me'); cv = me.querySelector('canvas'); up = $('up'); loadAtlas(name).then(a => { art = a; turn(0); });
  const back = () => { box.scrollTop = max() - at; put(); }; back();
  box.addEventListener('scroll', () => { if (!box.clientWidth) return; const l = low(), d = l - at; at = l; put(); if (Math.abs(d) > .5) { turn(d > 0 ? 6 : 0); me.classList.add('walk'); clearTimeout(idle); idle = setTimeout(() => { me.classList.remove('walk'); turn(0); }, 160); } }, { passive: true });
  addEventListener('resize', back); new MutationObserver(() => { if (!$('hall').hidden) back(); }).observe($('hall'), { attributes: true, attributeFilter: ['hidden'] });   // 藏起來時瀏覽器會把捲動歸零，回來要放回原位
  up.onclick = () => box.scrollTo({ top: up.dataset.high === 'true' ? max() : 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
