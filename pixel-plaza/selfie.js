/* 凱曜多元宇宙｜自拍（2026-12-29）
   選單「自拍」或按 P 進入：鏡頭移到人物面前，拖曳調整角度、滾輪／雙指／滑桿調整遠近，按快門後閃光、出現一張可存檔分享的照片。
   取景框＝照片範圍（所見即所得）。場景、人物、玩家資料都由 index.html 傳進來（createSelfie 的 api），這裡不直接碰後端。 */
const MIN_D = 1.5, MAX_D = 9, MIN_P = -.06, MAX_P = 1.2;   // 遠近（世界單位）、俯仰角（弧度，正＝從上往下拍）
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const IC = {
  exit:svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  eye:svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  save:svg('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>'),
  share:svg('<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9.5h14V11h-1"/>'),
  copy:svg('<path d="M8.5 8.5h11v11h-11zM15.5 5.5v-1h-11v11h1"/>'),
  story:svg('<circle cx="12" cy="12" r="8.5" stroke-dasharray="3.4 2.6"/><path d="M12 8.5v7M8.5 12h7"/>'),
  again:svg('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>')
};
const CSS = `
html.selfie body>*:not(canvas):not(#selfie):not(#quote):not(script):not(style){display:none!important}
html.selfie body>canvas~canvas{display:none!important}
#selfie{position:fixed;inset:0;z-index:20;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;color:var(--tx);font-family:'Fredoka','Noto Sans TC',system-ui,sans-serif}
#selfie[hidden],#selfie [hidden]{display:none!important}
#selfie.shown .sf-bar,#selfie.shown .sf-frame,#selfie.shown .sf-hint{visibility:hidden}
#selfie.drag{cursor:grabbing}
#selfie button{font:700 15px/1 'Fredoka','Noto Sans TC',system-ui,sans-serif;border:0;cursor:pointer;touch-action:manipulation}
#selfie button:focus-visible,#selfie input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
#selfie svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sf-frame{position:absolute;box-shadow:0 0 0 200vmax rgba(4,16,10,.5);pointer-events:none}
.sf-frame i{position:absolute;width:26px;height:26px;border:0 solid #fff}
.sf-frame i:nth-child(1){left:0;top:0;border-width:4px 0 0 4px}.sf-frame i:nth-child(2){right:0;top:0;border-width:4px 4px 0 0}
.sf-frame i:nth-child(3){left:0;bottom:0;border-width:0 0 4px 4px}.sf-frame i:nth-child(4){right:0;bottom:0;border-width:0 4px 4px 0}
.sf-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:calc(100% - 24px);box-sizing:border-box;padding:8px 14px;font-weight:700;font-size:13px;white-space:nowrap;background:rgba(4,16,10,.78);clip-path:var(--cut-s);transition:opacity .4s}
.sf-hint.off{opacity:0}
.sf-bar{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(430px,calc(100% - 24px));box-sizing:border-box;padding:12px 16px 14px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px 14px;cursor:default;clip-path:var(--cut);background:var(--stripe),linear-gradient(180deg,var(--g2),var(--g1))}
.sf-dist{grid-column:1/-1;display:flex;align-items:center;gap:12px;font-weight:700;font-size:13px}
.sf-dist input{flex:1;min-width:0;height:24px;margin:0;accent-color:var(--ga);cursor:pointer;touch-action:none}
.sf-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 13px;color:var(--tx);background:rgba(255,255,255,.12);clip-path:var(--cut-s);white-space:nowrap}
.sf-btn:hover{background:rgba(255,255,255,.22)}
.sf-btn[aria-pressed=true]{background:var(--ga);color:var(--g0)}
.sf-shot{width:66px;height:66px;border-radius:50%;background:radial-gradient(circle,#fff 0 56%,var(--g1) 58% 66%,#fff 68%);transition:transform .1s}
.sf-shot:hover{transform:scale(1.05)}.sf-shot:active{transform:scale(.92)}
.sf-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.sf-flash.on{animation:sfFlash .5s ease-out}
@keyframes sfFlash{0%{opacity:0}12%{opacity:1}30%{opacity:1}100%{opacity:0}}
.sf-photo{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:16px;box-sizing:border-box;background:rgba(4,16,10,.72);cursor:default}
.sf-photo img{display:block;max-width:min(860px,100%);max-height:calc(100% - 130px);min-height:0;box-shadow:0 18px 50px rgba(0,0,0,.5);-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default;touch-action:auto}
.sf-photo.pop img{animation:sfPop .45s cubic-bezier(.2,.9,.25,1.2) both}
@keyframes sfPop{from{transform:translateY(30px) rotate(-4deg) scale(.82);opacity:0}to{transform:none;opacity:1}}
.sf-x{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));z-index:1;width:44px;height:44px;display:grid;place-items:center;color:#fff;font-size:18px!important}
.sf-acts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;flex:none}
.sf-acts .sf-btn{background:linear-gradient(180deg,var(--g3),var(--g2));padding:0 17px}
.sf-acts .sf-btn:hover{filter:brightness(1.18)}
.sf-acts .sf-btn.main{color:var(--g0);background:linear-gradient(180deg,#ffe08a,#f2b93c)}
.sf-acts .sf-btn:disabled{opacity:.55;cursor:default}
@media (max-width:640px){.sf-acts{display:grid;grid-template-columns:1fr 1fr;width:min(340px,100%)}.sf-out{grid-column:1/-1}.sf-photo img{max-height:calc(100% - 270px)}#selfie button{font-size:14px}}
@media (max-height:480px) and (min-width:560px){
  .sf-bar{left:auto;right:12px;bottom:12px;top:12px;transform:none;width:148px;display:flex;flex-direction:column;justify-content:space-between;padding:12px}
  .sf-dist{flex-direction:column;gap:2px;width:100%}.sf-dist input{width:100%;flex:none}.sf-bar .sf-btn{width:100%}
  .sf-photo{flex-direction:row}.sf-photo img{max-height:100%;max-width:calc(100% - 180px)}.sf-acts{display:flex;flex-direction:column;width:150px}
}
@media (prefers-reduced-motion:reduce){.sf-photo.pop img{animation:none}.sf-flash.on{animation-duration:.9s;animation-timing-function:linear}.sf-shot{transition:none}}
`;

export function createSelfie(api){
  const {THREE, camera, scene, renderer} = api;
  let on = false, busy = false, root = null, ui = null, me = null, face0 = 0, yaw0 = 0, url = '', shot = null, hintT = 0;
  const v = {yaw:0, pitch:.2, dist:3.2}, cur = {yaw:0, pitch:.2, dist:3.2, y:1.3}, at = new THREE.Vector3(), rect = {x:0, y:0, w:1, h:1};
  let lookCam = true, base = 0, riding = false;   // base：坐在會動的坐騎上時，角度跟著坐騎轉，鏡頭才會一直在人物前面

  function build(){
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'selfie'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '自拍');
    root.innerHTML = '<div class="sf-frame"><i></i><i></i><i></i><i></i></div><div class="sf-hint"></div>'
      + '<div class="sf-bar"><label class="sf-dist"><span>近</span><input type="range" min="0" max="100" aria-label="遠近"><span>遠</span></label>'
      + '<button type="button" class="sf-btn" data-a="exit">' + IC.exit + '離開</button><button type="button" class="sf-shot" data-a="shot" aria-label="拍照"></button><button type="button" class="sf-btn" data-a="look" aria-pressed="true">' + IC.eye + '看鏡頭</button></div>'
      + '<div class="sf-photo" hidden><button type="button" class="px-x sf-x" data-a="exit" title="離開自拍" aria-label="離開自拍">✕</button><img alt="自拍照片"><div class="sf-acts"><button type="button" class="sf-btn main" data-a="save">' + IC.save + '存檔</button><button type="button" class="sf-btn main" data-a="share"></button><button type="button" class="sf-btn" data-a="story">' + IC.story + '發限時動態</button><button type="button" class="sf-btn" data-a="again">' + IC.again + '再拍一張</button><button type="button" class="sf-btn sf-out" data-a="exit">' + IC.exit + '離開</button></div></div><div class="sf-flash"></div>';
    document.body.appendChild(root);
    const q = s => root.querySelector(s);
    ui = {frame:q('.sf-frame'), hint:q('.sf-hint'), bar:q('.sf-bar'), range:q('input'), look:q('[data-a=look]'), shot:q('[data-a=shot]'), photo:q('.sf-photo'), img:q('img'), save:q('[data-a=save]'), share:q('[data-a=share]'), story:q('[data-a=story]'), flash:q('.sf-flash')};
    const acts = {exit:close, shot:shoot, look:() => setLook(!lookCam), save, share, story, again};
    root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acts[b.dataset.a](); });
    ui.range.oninput = () => { v.dist = MIN_D * Math.pow(MAX_D / MIN_D, ui.range.value / 100); };
    // 拖曳＝角度，雙指＝遠近（控制列與照片上不算）
    const pts = new Map(); let pinch = 0;
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    root.addEventListener('pointerdown', e => { if (e.target.closest('.sf-bar,.sf-photo')) return; pts.set(e.pointerId, {x:e.clientX, y:e.clientY}); try { root.setPointerCapture(e.pointerId); } catch (err) {} root.classList.add('drag'); if (pts.size === 2) pinch = gap(); });
    root.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; hintOff();
      if (pts.size >= 2) { const g = gap(); setDist(v.dist * pinch / g); pinch = g; return; }
      v.yaw -= dx * .0075; v.pitch = clamp(v.pitch + dy * .005, MIN_P, MAX_P);
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size === 2) pinch = gap(); if (!pts.size) root.classList.remove('drag'); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('lostpointercapture', up);
    root.addEventListener('wheel', e => { e.preventDefault(); if (ui.photo.hidden) { setDist(v.dist * Math.exp(clamp(e.deltaY, -120, 120) * .0015)); hintOff(); } }, {passive:false});
    root.addEventListener('contextmenu', e => { if (e.target !== ui.img) e.preventDefault(); });
    addEventListener('resize', () => { if (on) layout(); });
  }
  const hintOff = () => { clearTimeout(hintT); ui.hint.classList.add('off'); };
  function setDist(d){ v.dist = clamp(d, MIN_D, MAX_D); ui.range.value = Math.round(Math.log(v.dist / MIN_D) / Math.log(MAX_D / MIN_D) * 100); }
  function setLook(b){ lookCam = b; ui.look.setAttribute('aria-pressed', String(b)); if (me) { me.selfie = b; if (!b && me.sitting) me.face = face0; } }

  // 取景框：扣掉控制列後置中；鏡頭中心用 setViewOffset 移到框的中心
  function layout(){
    const W = innerWidth, H = innerHeight, b = ui.bar.getBoundingClientRect(), side = b.height > H * .7, aw = (side ? b.left : W) - 32, ah = (side ? H : b.top) - (side ? 24 : 60), r = aw > ah ? 3 / 2 : 3 / 4;
    rect.w = Math.round(Math.min(aw, ah * r)); rect.h = Math.round(rect.w / r); rect.x = Math.round(16 + (aw - rect.w) / 2); rect.y = Math.round((side ? 12 : 48) + (ah - rect.h) / 2);
    Object.assign(ui.frame.style, {left:rect.x + 'px', top:rect.y + 'px', width:rect.w + 'px', height:rect.h + 'px'});
    camera.setViewOffset(W, H, W / 2 - (rect.x + rect.w / 2), H / 2 - (rect.y + rect.h / 2), W, H);
  }

  // 一進來先挑一個沒被櫃子、螢幕擋住的角度：從人物正面開始，往兩側找
  const ray = new THREE.Raycaster();
  function clearYaw(start){
    const p = me.holder.position, from = new THREE.Vector3(p.x, me.sitting ? .95 : 1.25, p.z), to = new THREE.Vector3();
    const solid = o => { for (let n = o; n; n = n.parent) { if (n === me.holder || !n.visible) return false; } const m = Array.isArray(o.material) ? o.material[0] : o.material; return Boolean(m && !m.transparent && m.visible !== false); };
    for (const d of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2, -2, 2.6, -2.6]) {
      place(to, start + d, v.pitch, v.dist, me.sitting ? 1.05 : 1.3, p); const sx = Math.cos(start + d) * .5, sz = -Math.sin(start + d) * .5;   // 臉的左、中、右三條視線都要通
      try { if ([0, 1, -1].every(k => { const a = from.clone(); a.x += sx * k; a.y += p.y; a.z += sz * k; const dir = to.clone().sub(a), len = dir.length(); ray.camera = camera; ray.near = .1; ray.far = len; ray.set(a, dir.normalize()); return !ray.intersectObjects(scene.children, true).some(h => h.object.isMesh && solid(h.object)); })) return start + d; } catch (e) { return start; }
    }
    return start;
  }
  function place(out, yaw, pitch, dist, y, p){ const c = Math.cos(pitch); return out.set(p.x + Math.sin(yaw) * c * dist, Math.max(.3, p.y + y + Math.sin(pitch) * dist), p.z + Math.cos(yaw) * c * dist); }

  function open(){
    if (on) return; const c = api.ready(); if (!c) return;
    if (!root) build();
    on = true; me = c; face0 = c.face; yaw0 = api.getYaw(); v.pitch = c.sitting ? .32 : .2; root.hidden = false; again(); setDist(innerHeight > innerWidth ? 4.2 : 3.2); setLook(true);
    riding = c.ride != null; base = riding ? c.face : 0; v.yaw = clearYaw(c.sitting ? c.sitting.face : c.face) - base;
    const d = camera.position.clone().sub(c.holder.position); cur.yaw = v.yaw + wrap(Math.atan2(d.x, d.z) - base - v.yaw); cur.dist = d.length(); cur.pitch = Math.asin(clamp(d.y / cur.dist, -1, 1)); cur.y = 1;   // 從目前的鏡頭位置滑過去
    document.documentElement.classList.add('selfie'); layout();
    ui.hint.textContent = matchMedia('(pointer:coarse)').matches ? '單指拖曳調角度・雙指調遠近' : '拖曳調角度・滾輪調遠近・空白鍵拍照'; ui.hint.classList.remove('off'); clearTimeout(hintT); hintT = setTimeout(hintOff, 6000);
    if (document.fonts) { document.fonts.load('700 40px Fredoka'); }
  }
  function close(){
    if (!on) return; on = false; busy = false; drop(); root.hidden = true; document.documentElement.classList.remove('selfie'); camera.clearViewOffset(); api.setYaw(yaw0);
    if (me) { me.selfie = false; if (me.sitting) me.face = face0; } me = null;
  }

  // 每幀由主迴圈呼叫；回傳 true＝鏡頭由自拍接手
  function step(dt){
    if (!on) return false;
    if (api.player() !== me || !me.holder.visible) { close(); return false; }
    if (riding !== (me.ride != null)) { riding = !riding; const b = riding ? me.face : 0; v.yaw += base - b; cur.yaw += base - b; base = b; }   // 中途上下坐騎：畫面角度不跳
    const k = 1 - Math.pow(.0008, dt), ty = clamp(1.62 - (v.dist - MIN_D) * .13, 1.05, 1.62);   // 近拍對準臉，拉遠對準全身
    cur.yaw += (v.yaw - cur.yaw) * k; cur.pitch += (v.pitch - cur.pitch) * k; cur.dist += (v.dist - cur.dist) * k; cur.y += (ty - (me.sitting ? .25 : 0) - cur.y) * k;
    aim();
    if (lookCam && !riding && !(me.sitting && me.m3d)) me.face = wrap(cur.yaw);   // 立體人物坐著時只轉頭（index.html 的 m3d.update）
    return true;
  }

  // 把鏡頭擺到人物前面。坐騎在每幀後段才移動人物，所以主迴圈畫圖前會再叫一次，鏡頭才不會慢半拍
  function aim(){
    if (!on || !me) return; if (riding) base = me.face; const p = me.holder.position, yaw = cur.yaw + base;
    api.setYaw(wrap(yaw)); place(camera.position, yaw, cur.pitch, cur.dist, cur.y, p); camera.lookAt(at.set(p.x, p.y + cur.y, p.z));
  }

  function click(){   // 喀喳：兩聲短促的快門
    try {
      const A = api.audio || (api.audio = new (window.AudioContext || window.webkitAudioContext)()); A.resume(); const t0 = A.currentTime + .01;
      for (const [t, f, g] of [[0, 2600, .5], [.085, 1500, .38]]) {
        const n = Math.floor(A.sampleRate * .05), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 7);
        const s = A.createBufferSource(), bp = A.createBiquadFilter(), v = A.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = .8; v.gain.value = g; s.connect(bp).connect(v).connect(A.destination); s.start(t0 + t);
      }
    } catch (e) {}
  }

  async function shoot(){
    if (busy || !on || !ui.photo.hidden) return; busy = true; hintOff(); click();
    ui.flash.classList.remove('on'); void ui.flash.offsetWidth; ui.flash.classList.add('on');
    try {
      const land = rect.w > rect.h, w = land ? 1500 : 1200, h = land ? 1000 : 1600, M = 46, FOOT = 150, cv = document.createElement('canvas'); cv.width = w + M * 2; cv.height = h + M + FOOT;
      const g = cv.getContext('2d'); g.fillStyle = '#fffdf7'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high';
      api.capture(w / rect.w, src => { const k = src.width / innerWidth; g.drawImage(src, rect.x * k, rect.y * k, rect.w * k, rect.h * k, M, M, w, h); });
      const now = new Date(), T = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Taipei', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(now).reduce((o, p) => (o[p.type] = p.value, o), {});
      const F = "'Fredoka','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif", y = h + M + FOOT / 2 + 2; g.textBaseline = 'middle';
      g.fillStyle = '#0b3d1e'; g.font = '700 50px ' + F; g.fillText(me.name, M + 6, y - 24); g.fillStyle = '#4a7660'; g.font = '600 30px ' + F; g.fillText('凱曜多元宇宙 ' + api.floor(me) + 'F', M + 6, y + 30);
      g.textAlign = 'right'; g.fillStyle = '#0b6a2b'; g.font = '700 44px ' + F; g.fillText('EMC Office', cv.width - M - 6, y - 24); g.fillStyle = '#4a7660'; g.font = '600 30px ' + F; g.fillText(T.year + '.' + T.month + '.' + T.day + ' ' + T.hour + ':' + T.minute, cv.width - M - 6, y + 30);
      const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('照片產生失敗')), 'image/jpeg', .93));
      if (!on) return;
      shot = {cv, file:new File([blob], 'EMC自拍_' + me.name + '_' + T.year + T.month + T.day + '-' + T.hour + T.minute + '.jpg', {type:'image/jpeg'})}; url = URL.createObjectURL(blob); ui.img.src = url;
      let native = false; try { native = Boolean(navigator.canShare && navigator.canShare({files:[shot.file]})); } catch (e) {}
      ui.share.dataset.way = native ? 'share' : 'copy'; ui.share.innerHTML = native ? IC.share + '分享' : IC.copy + '複製照片'; ui.share.hidden = !native && !(navigator.clipboard && window.ClipboardItem);
      ui.story.hidden = !api.canStory(); ui.story.disabled = false;
      try { await ui.img.decode(); } catch (e) {} await new Promise(r => setTimeout(r, 180));   // 閃光退下時照片剛好出現
      if (!on) return;
      ui.photo.hidden = false; root.classList.add('shown'); ui.photo.classList.remove('pop'); void ui.photo.offsetWidth; ui.photo.classList.add('pop'); ui.save.focus({preventScroll:true});
    } catch (e) { console.warn('自拍失敗', e); api.toast('照片產生失敗，請再拍一次'); } finally { busy = false; }
  }
  function drop(){ if (url) URL.revokeObjectURL(url); url = ''; shot = null; ui.img.removeAttribute('src'); ui.photo.hidden = true; root.classList.remove('shown'); }
  function again(){ drop(); if (on) ui.shot.focus({preventScroll:true}); }
  function save(){ if (!shot) return; const a = document.createElement('a'); a.href = url; a.download = shot.file.name; document.body.appendChild(a); a.click(); a.remove(); api.toast('照片已存檔'); }
  async function share(){
    if (!shot) return;
    if (ui.share.dataset.way === 'share') { try { await navigator.share({files:[shot.file]}); } catch (e) { if (e && e.name !== 'AbortError') api.toast('這個裝置無法直接分享，請先存檔'); } return; }
    const cv = shot.cv; try { await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('png')), 'image/png'))})]); api.toast('已複製照片，可以直接貼到聊天視窗'); } catch (e) { api.toast('瀏覽器不允許複製照片，請改用存檔'); }
  }
  async function story(){ if (!shot) return; ui.story.disabled = true; await api.story(shot.file); if (on) ui.story.disabled = false; }

  // 自拍時鍵盤只給自拍用（看照片時 Esc 一樣直接離開）：方向鍵／WASD 調角度、＋－調遠近、空白鍵拍照、Esc 離開
  addEventListener('keydown', e => {
    if (!on || e.ctrlKey || e.metaKey || e.altKey) return; const photo = !ui.photo.hidden;
    if (e.key === 'Tab') { e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    e.stopImmediatePropagation();
    if (photo || e.target === ui.range) return;
    const S = .12, k = e.code, onBtn = e.target.closest && e.target.closest('button:not(.sf-shot)');
    if ((k === 'Space' || k === 'Enter') && !onBtn) { e.preventDefault(); if (!e.repeat) shoot(); return; }
    if (k === 'ArrowLeft' || k === 'KeyA') v.yaw -= S; else if (k === 'ArrowRight' || k === 'KeyD') v.yaw += S;
    else if (k === 'ArrowUp' || k === 'KeyW') v.pitch = clamp(v.pitch + S * .6, MIN_P, MAX_P); else if (k === 'ArrowDown' || k === 'KeyS') v.pitch = clamp(v.pitch - S * .6, MIN_P, MAX_P);
    else if (e.key === '+' || e.key === '=') setDist(v.dist * .9); else if (e.key === '-') setDist(v.dist / .9); else return;
    e.preventDefault(); hintOff();
  }, true);
  return {open, close, step, aim, get on(){ return on; }, get pitch(){ return cur.pitch; }, view:v};
}
