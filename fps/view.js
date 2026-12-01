// 畫面：three.js 場景。手機用俯視角（top），電腦用第一人稱（fps），同一份場景兩種鏡頭。
import { MON, WEAPONS, PACKS, PLAYER } from './data.js';
import { dirOf, wrapAngle } from './sim.js';
import { artURL, loadArt } from './art.js?v=4';

import { createArtLibrary, buildOffice } from './scene-art.js?v=4';
import { createViewmodel } from './viewmodel.js?v=4';

const THREE = window.THREE;
const ANGLES = 12, CHAR_SCALE = { Leona: 1.1, 廖秦葦: 1.18 };
const CHAR_API = 'https://emc-ai-stage-classifier.machi-chen.workers.dev/api/public/characters';   // 與元宇宙／辦公室對決同一份最新角色
let cloud = {}, cloudWalks = {};
export const cloudReady = (async () => {
  try { const r = await fetch(CHAR_API, { signal: AbortSignal.timeout(5000) }); if (r.ok) { const j = await r.json(); cloud = j.characters || {}; cloudWalks = j.walks || {}; } } catch (e) {}
})();
const SKIN_BASE = ['透明人', 'Machi', 'Anna', 'Leona', 'Amber', 'Noise', '余采馨', '吳冠賢', '廖秦葦', '李明庭', '王藍庭', '鄭筱舢', '黎子瑄'];
export const skinList = () => { const o = SKIN_BASE.slice(); for (const k of Object.keys(cloud)) if (k !== '設計測試組' && !o.includes(k)) o.push(k); return o; };
export function loadAtlas(name, walk, done) {
  cloudReady.then(() => {
    const v = (walk ? cloudWalks : cloud)[name];
    const local = '../pixel-plaza/' + (walk ? 'sprites-walk-hd/' : 'sprites-hd/') + encodeURIComponent(name) + '.webp';
    const im = new Image(); let fell = !v;
    im.crossOrigin = 'anonymous';
    im.onload = () => done(im);
    im.onerror = () => { if (!fell) { fell = true; im.removeAttribute('crossorigin'); im.src = local; } };
    im.src = v ? `${CHAR_API}/${encodeURIComponent(name)}/${walk ? 'walk-hd.png' : 'atlas-hd.png'}?v=${v}` : local;
  });
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
const textCache = new Map();
function textTex(text, color, w = 256, h = 64, font = 40, art) {
  const key = text + '|' + color + '|' + w + '|' + (art ? artURL(...art) : '');
  let t = textCache.get(key);
  if (t) return t;
  let badge = null;
  const draw = g => {
    g.clearRect(0, 0, w, h);
    const pad = art ? h : 0, center = pad + (w - pad) / 2;
    if (badge) g.drawImage(badge, 2, 2, h - 4, h - 4);
    g.font = `900 ${font}px "Noto Sans TC","PingFang TC",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = font * .22; g.strokeStyle = '#04150c'; g.strokeText(text, center, h / 2, w - pad - 8); g.fillStyle = color; g.fillText(text, center, h / 2, w - pad - 8);
  };
  t = canvasTex(w, h, draw);
  if (art) loadArt(...art).then(im => {
    // 非同步完成後重畫；已淘汰的 texture 不再更新，也不畫未通過 CORS 的圖片。
    if (!im || textCache.get(key) !== t) return;
    badge = im; draw(t.image.getContext('2d')); t.needsUpdate = true;
  });
  textCache.set(key, t);
  if (textCache.size > 160) { const [k, old] = textCache.entries().next().value; textCache.delete(k); old.dispose(); }
  return t;
}

const THEMES = { dark: { sky: 0x0b1d15 }, light: { sky: 0xeaf5ee } };

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 16 / 9, .05, 160);
  camera.rotation.order = 'YXZ'; scene.add(camera);
  scene.fog = new THREE.Fog(0x1f4a35, 30, 90);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a8a78, .75), ambient = new THREE.AmbientLight(0xffffff, .45);
  const sun = new THREE.DirectionalLight(0xfff2dc, .35); sun.position.set(8, 30, 14); scene.add(hemi, ambient, sun);
  const mesh = (g, m) => new THREE.Mesh(g, m), lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), basic = o => new THREE.MeshBasicMaterial(o);
  let mode = 'top', theme = THEMES.dark;

  const edgeMat = new THREE.LineBasicMaterial({ color: 0x526552, transparent: true, opacity: .35 });
  const art = createArtLibrary(renderer);
  const starTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,245,1)'); r.addColorStop(.18, 'rgba(255,235,180,.9)'); r.addColorStop(.5, 'rgba(255,190,100,.25)'); r.addColorStop(1, 'rgba(255,140,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const shadowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.65)'); r.addColorStop(.45, 'rgba(0,0,0,.32)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const office = buildOffice(scene, art, starTex, shadowTex);
  function setTheme(dark) {
    theme = dark ? THEMES.dark : THEMES.light;
    scene.background = new THREE.Color(theme.sky); scene.fog.color.set(theme.sky);
    hemi.color.set(dark ? 0xc4e7df : 0xfff9e7); hemi.groundColor.set(dark ? 0x244c3b : 0x85a88e);
    hemi.intensity = dark ? .75 : .55; ambient.intensity = dark ? .4 : .35;
    sun.color.set(dark ? 0xffd394 : 0xfff1ce); sun.intensity = dark ? .35 : .25;
    office.setTheme(dark);
  }

  // ───────── 怪物 ─────────
  const monTex = {};
  function texOfMon(file) {
    if (monTex[file]) return monTex[file];
    const t = new THREE.Texture(); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = '../expedition/monsters/' + file + '.webp';
    return monTex[file] = t;
  }
  const shadowGeo = new THREE.PlaneGeometry(1, 1), shadowMat = basic({ map: shadowTex, transparent: true, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(.8, 1, 32);
  const flat = (geo, mat) => { const m = mesh(geo, mat); m.rotation.x = -Math.PI / 2; return m; };
  const bar = (color, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, fog: false })); s.renderOrder = order; return s; };
  const mobs = new Map();
  function syncMobs(list, dt, now) {
    const seen = new Set();
    for (const m of list) {
      seen.add(m.id);
      const d = MON[m.kind], size = d.size * (m.elite ? 1.3 : 1) * (mode === 'fps' ? 1.15 : 1.2);
      let o = mobs.get(m.id);
      if (!o) {
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: texOfMon(d.files[(m.v || 0) % d.files.length]), transparent: true, alphaTest: .15 }));
        spr.center.set(.5, 0);
        const sh = flat(shadowGeo, shadowMat); sh.scale.set(size, size, 1);
        const bg = bar(0x06140d, 5), fg = bar(m.kind === 'boss' ? 0xff7a2e : m.elite ? 0xffd166 : 0xff4f46, 6);
        scene.add(spr, sh, bg, fg);
        let aura = null;
        if (m.elite || m.kind === 'boss') { aura = flat(ringGeo, basic({ color: m.elite ? 0xffd166 : 0xff5a4a, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })); aura.scale.setScalar(m.r * 1.25); scene.add(aura); }
        o = { spr, sh, bg, fg, aura, born: 0, px: m.x, pz: m.z, ph: Math.random() * 6, flash: 0, hp: m.hp };
        mobs.set(m.id, o);
      }
      o.born = Math.min(1, o.born + dt * 4);
      if (m.hp < o.hp - .01) o.flash = .09;
      o.hp = m.hp; o.flash -= dt;
      const moving = Math.hypot(m.x - o.px, m.z - o.pz) > dt * .4; o.px = m.x; o.pz = m.z;
      if (moving && !(m.stun > 0)) o.ph += dt * d.speed * 4;
      const hop = Math.abs(Math.sin(o.ph)) * .14 * size, sq = 1 + Math.sin(o.ph * 2) * .04;
      o.spr.position.set(m.x, hop, m.z); o.spr.scale.set(size * o.born / sq, size * o.born * sq, 1);
      o.spr.material.color.setHex(o.flash > 0 ? 0xff6a5a : m.stun > 0 ? 0x9fd8ff : m.slow > 0 ? 0xbfe4ff : m.mark > 0 ? 0xff9ad2 : m.elite ? 0xffe29a : 0xffffff);
      o.sh.position.set(m.x, .025, m.z);
      if (o.aura) { o.aura.position.set(m.x, .04, m.z); o.aura.material.opacity = .55 + Math.sin(now * 6) * .3; }
      const f = Math.max(0, Math.min(1, m.hp / m.max)), show = f < .999 || m.kind === 'boss' || m.elite, bw = size * .75, by = size + .22;
      o.bg.visible = o.fg.visible = show;
      if (show) {
        // 第一人稱貼臉時血條跟著縮小，才不會蓋住半個畫面
        const near = mode === 'fps' ? Math.max(.25, Math.min(1, Math.hypot(m.x - camera.position.x, m.z - camera.position.z) / 8)) : 1;
        o.bg.position.set(m.x, by, m.z); o.bg.scale.set((bw + .08) * near, .2 * near, 1);
        o.fg.position.set(m.x, by, m.z); o.fg.scale.set(Math.max(.001, bw * f * near), .12 * near, 1); o.fg.center.set(.5 / Math.max(.001, f), .5);
      }
    }
    for (const [id, o] of mobs) if (!seen.has(id)) removeMob(id, o);
  }
  function removeMob(id, o) {
    scene.remove(o.spr, o.sh, o.bg, o.fg); o.spr.material.dispose(); o.bg.material.dispose(); o.fg.material.dispose();
    if (o.aura) { scene.remove(o.aura); o.aura.material.dispose(); }
    mobs.delete(id);
  }

  // ───────── 槍（手上拿的模型；每把外形和顏色都不同，隊友一眼看得出來）─────────
  const gunModels = new Map();
  function gunModel(id) {
    if (gunModels.has(id)) return gunModels.get(id).clone(true);
    const g = new THREE.Group();
    const add = (geo, c, x, y, z, rx = 0) => { const o = mesh(geo, new THREE.MeshPhongMaterial({ color: c, specular: 0xffedc1, shininess: 45 })); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat)); return o; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, l) => new THREE.CylinderGeometry(r, r, l, 10), flatZ = Math.PI / 2;
    if (id === 'stapler') { add(B(.16, .12, .56), 0xe8307a, 0, .02, -.1); add(B(.13, .05, .46), 0xff7ab0, 0, .11, -.1); add(B(.13, .06, .5), 0x2b2d3a, 0, -.07, -.1); add(C(.04, .3), 0xaab3c2, 0, .02, -.52, flatZ); add(B(.07, .2, .1), 0x2b2d3a, 0, -.19, .08); }
    else if (id === 'mouse') for (const x of [-.12, .12]) { const m = add(new THREE.SphereGeometry(.1, 12, 8), 0xeef6ff, x, 0, -.05); m.scale.set(.9, .65, 1.6); add(C(.03, .34), 0x3aa8ff, x, 0, -.34, flatZ); }
    else if (id === 'shotgun') { add(B(.42, .07, .5), 0x23262f, 0, 0, -.12); for (let r = 0; r < 4; r++) add(B(.36, .035, .065), r % 2 ? 0xffd166 : 0xeef0f4, 0, .05, -.31 + r * .12); for (const x of [-.1, .1]) add(C(.035, .5), 0x6b7488, x, -.01, -.55, flatZ); }
    else if (id === 'ruler') { add(B(.07, .07, 1.35), 0xf2c14e, 0, .03, -.42); add(C(.055, .34), 0x1b241f, 0, .15, -.2, flatZ); add(B(.08, .16, .2), 0x1b241f, 0, -.08, .1); }
    else if (id === 'phone') { add(C(.15, .7), 0x1c9a7a, 0, .02, -.25, flatZ); add(C(.18, .12), 0x6ff0c0, 0, .02, -.64, flatZ); add(B(.12, .1, .26), 0x16241d, 0, .2, -.12); }
    else { add(C(.065, .62), 0x2a2036, 0, 0, -.22, flatZ); add(C(.09, .12), 0xff4fd8, 0, 0, -.58, flatZ); add(new THREE.SphereGeometry(.06, 10, 8), 0xffb4ee, 0, 0, -.68); add(B(.05, .06, .16), 0xffd166, 0, .1, -.15); }
    gunModels.set(id, g); return g.clone(true);
  }

  // ───────── 玩家 ─────────
  const players = new Map();
  function syncPlayers(list, dt, selfId, now) {
    const seen = new Set();
    for (const p of list) {
      seen.add(p.id);
      let o = players.get(p.id);
      if (o && o.skin !== p.skin) { removePlayer(p.id, o); o = null; }
      if (!o) {
        const mkTex = rows => { const t = new THREE.Texture(); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.repeat.set(1 / ANGLES, 1 / rows); return t; };
        const stand = mkTex(1), walk = mkTex(2);
        loadAtlas(p.skin, false, im => { stand.image = im; stand.needsUpdate = true; });
        loadAtlas(p.skin, true, im => { walk.image = im; walk.needsUpdate = true; });
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: stand, transparent: true, alphaTest: .4 }));
        spr.center.set(.5, .02);
        const sh = flat(shadowGeo, shadowMat); sh.scale.set(1.3, 1.3, 1);
        const ring = flat(ringGeo, basic({ color: p.id === selfId ? 0xffd166 : 0x5fe08a, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide })); ring.scale.setScalar(.78);
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, fog: false })); tag.renderOrder = 8;
        const bg = bar(0x06140d, 9), fg = bar(0x5fe08a, 10);
        scene.add(spr, sh, ring, tag, bg, fg);
        o = { skin: p.skin, spr, sh, ring, tag, bg, fg, stand, walk, gun: null, w: '', tagKey: '', ph: 0, yaw: p.a, kick: 0 };
        players.set(p.id, o);
      }
      const self = p.id === selfId, hidden = self && mode === 'fps', k = CHAR_SCALE[p.skin] || 1;
      if (o.w !== p.w) { if (o.gun) scene.remove(o.gun); o.w = p.w; o.gun = gunModel(p.w); o.gun.scale.setScalar(1.25); scene.add(o.gun); }
      o.yaw += wrapAngle(p.a - o.yaw) * Math.min(1, dt * 12);
      o.kick = Math.max(0, o.kick - dt * 7);
      const toCam = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), rel = wrapAngle(o.yaw + Math.PI - toCam);
      const col = ((Math.round(rel / (Math.PI * 2) * ANGLES) % ANGLES) + ANGLES) % ANGLES;
      if (p.moving && !p.dead) o.ph += dt * 11; else o.ph = 0;
      const step = Math.floor(o.ph) % 4, useWalk = step % 2 === 1 && o.walk.image;
      const map = useWalk ? o.walk : o.stand; map.offset.set(col / ANGLES, useWalk && step === 1 ? .5 : 0);
      if (o.spr.material.map !== map) { o.spr.material.map = map; o.spr.material.needsUpdate = true; }
      o.spr.position.set(p.x, 0, p.z); o.spr.scale.set(2.2 * k, (p.dead ? .9 : 2.2) * k, 1);
      o.spr.material.opacity = p.dead ? .5 : p.inv ? .55 + Math.sin(now * 20) * .25 : 1;
      o.spr.material.color.setHex(p.dead ? 0x8899aa : p.shield ? 0xfff0b0 : 0xffffff);
      o.sh.position.set(p.x, .03, p.z); o.ring.position.set(p.x, .045, p.z);
      const [fx, fz] = dirOf(o.yaw);
      o.gun.position.set(p.x + fx * (.62 - o.kick * .18) - fz * .34, .95 * k, p.z + fz * (.62 - o.kick * .18) + fx * .34);
      o.gun.rotation.y = o.yaw;
      o.spr.visible = o.sh.visible = o.ring.visible = !hidden;
      o.gun.visible = !hidden && !p.dead;
      const label = !self;
      o.tag.visible = o.bg.visible = o.fg.visible = label;
      if (label) {
        const w = WEAPONS[p.w], pk = PACKS[p.pk], key = [p.name, p.w, p.lv, p.pk, p.dead].join('|');
        if (o.tagKey !== key) {
          o.tagKey = key; o.tag.material.map?.dispose();
          o.tag.material.map = canvasTex(384, 104, (g, cw) => {
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#04150c';
            const line = (t, y, size, color) => { g.font = `900 ${size}px "Noto Sans TC","PingFang TC",system-ui,sans-serif`; g.lineWidth = 8; g.strokeText(t, cw / 2, y, cw - 10); g.fillStyle = color; g.fillText(t, cw / 2, y, cw - 10); };
            line(p.dead ? '倒下了！靠近救他' : p.name, 28, 38, p.dead ? '#ff9d8f' : '#eafff2');
            line(`${w.name} Lv${p.lv}・${pk.name}`, 76, 30, '#ffd166');
          });
          o.tag.material.needsUpdate = true;
        }
        const high = mode === 'top', big = high ? 1.35 : 1;   // 俯視時高度被壓扁，名牌要掛高一點、大一點
        o.tag.position.set(p.x, (high ? 5 : 3.15) * k, p.z); o.tag.scale.set(3.1 * big, .84 * big, 1);
        const f = Math.max(0, Math.min(1, p.hp / (p.mx || PLAYER.hp)));
        o.bg.position.set(p.x, (high ? 3.5 : 2.55) * k, p.z); o.bg.scale.set(1.38, .18, 1);
        o.fg.position.copy(o.bg.position); o.fg.scale.set(Math.max(.001, 1.3 * f), .1, 1); o.fg.center.set(.5 / Math.max(.001, f), .5);
      }
    }
    for (const [id, o] of players) if (!seen.has(id)) removePlayer(id, o);
  }
  function removePlayer(id, o) {
    scene.remove(o.spr, o.sh, o.ring, o.tag, o.bg, o.fg); if (o.gun) scene.remove(o.gun);
    o.stand.dispose(); o.walk.dispose(); o.tag.material.map?.dispose();
    for (const obj of [o.spr, o.ring, o.tag, o.bg, o.fg]) obj.material.dispose();
    players.delete(id);
  }

  // ───────── 第一人稱手持槍 ─────────
  const viewmodel = createViewmodel(art, starTex);
  function kick(id, selfId) { if (id === selfId) viewmodel.kick(); const o = players.get(id); if (o) o.kick = 1; }

  // ───────── 特效 ─────────
  const fx = [];
  const add = (obj, dur, update) => { scene.add(obj); fx.push({ obj, t: 0, dur, update }); if (fx.length > 260) drop(0); };
  function drop(i) { const f = fx[i]; scene.remove(f.obj); f.obj.material?.dispose(); if (f.own) f.obj.geometry?.dispose(); fx.splice(i, 1); }
  const tracerGeo = new THREE.BoxGeometry(1, 1, 1);
  /** 從 (x0,y0,z0) 到 (x1,y1,z1) 的光束 */
  function tracer(x0, y0, z0, x1, y1, z1, color, width = .05, dur = .07) {
    const m = mesh(tracerGeo, basic({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
    if (len < .05) { m.material.dispose(); return; }
    m.position.set(x0 + dx / 2, y0 + dy / 2, z0 + dz / 2); m.lookAt(x1, y1, z1); m.scale.set(width, width, len);
    add(m, dur, k => { m.material.opacity = 1 - k * k; });
    const halo = mesh(tracerGeo, basic({ color, map: starTex, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(m.position); halo.quaternion.copy(m.quaternion); halo.scale.set(width * 4, width * 4, len);
    add(halo, dur, k => { halo.material.opacity = .5 * (1 - k); });
  }
  /** 槍口位置 */
  function muzzle(id, selfId, x, z, a) {
    if (id === selfId && mode === 'fps') { camera.updateMatrixWorld(true); const v = viewmodel.muzzle(camera); return [v.x, v.y, v.z]; }
    const [dx, dz] = dirOf(a); return [x + dx * 1.15 - dz * .34, 1.0, z + dz * 1.15 + dx * .34];
  }
  function burst(x, y, z, color, n = 8, speed = 5) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .75), vy = 1 + Math.random() * speed * .7;
      m.scale.setScalar(.25); m.position.set(x, y, z);
      add(m, .45 + Math.random() * .25, (k, t) => { m.position.set(x + Math.cos(a) * v * t, Math.max(.07, y + vy * t - 8 * t * t), z + Math.sin(a) * v * t); m.material.opacity = 1 - k; m.rotation.x = m.rotation.y = t * 9; });
    }
  }
  const runeTex = canvasTex(128, 128, g => {
    g.strokeStyle = '#fff6c9'; g.lineWidth = 3;
    for (const r of [48,58,62]) { g.beginPath(); g.arc(64,64,r,0,Math.PI*2); g.stroke(); }
    for (let i=0;i<24;i++) { const a=i*Math.PI/12; g.save(); g.translate(64,64); g.rotate(a); g.fillStyle='#fff'; g.fillRect(50,-2,i%3 ? 6 : 12,4); g.restore(); }
  });
  const debrisGeo = new THREE.PlaneGeometry(1,1);
  let coinTex = null; art.texture('coin').then(t => { coinTex = t; });
  function loot(x,y,z,big = false) {
    const n = big ? 16 : 8;
    for (let i=0;i<n;i++) {
      const coin = i % 3 === 0 && coinTex;
      const mat = coin ? new THREE.SpriteMaterial({ map: coinTex, transparent:true, depthWrite:false }) : basic({ color:i%2 ? 0xfff3d2 : 0xd0e8da, transparent:true, side:THREE.DoubleSide, depthWrite:false });
      const o = coin ? new THREE.Sprite(mat) : mesh(debrisGeo,mat), a = Math.random()*Math.PI*2, v=2+Math.random()*3, vy=3+Math.random()*3;
      o.scale.set(coin ? .45 : .22,coin ? .45 : .32,1);
      add(o,.8+Math.random()*.4,(k,t) => { o.position.set(x+Math.cos(a)*v*t,Math.max(.06,y+vy*t-6*t*t),z+Math.sin(a)*v*t); if(coin) { o.material.rotation=t*5; o.scale.x=.45*(.3+Math.abs(Math.cos(t*9))*.7); } else o.rotation.set(t*6,t*8,t*4); mat.opacity=Math.min(1,(1-k)*3); });
    }
  }
  function ring(x, z, r, color, dur = .45) {
    const m = flat(ringGeo, basic({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, map: runeTex })); m.position.set(x, .09, z);
    add(m, dur, k => { m.scale.setScalar(Math.max(.05, r * Math.min(1, .15 + k * 1.2))); m.material.opacity = 1 - k; });
  }
  const discGeo = new THREE.CircleGeometry(1, 40);
  /** 魔王重擊的預警紅圈 */
  function warn(x, z, r, dur) {
    const outer = flat(ringGeo, basic({ color: 0xff3b2e, transparent: true, depthWrite: false, side: THREE.DoubleSide })); outer.position.set(x, .11, z); outer.scale.setScalar(r);
    outer.material.map = runeTex; outer.material.blending = THREE.AdditiveBlending; outer.material.needsUpdate = true;
    add(outer, dur, k => { outer.rotation.z = k * .6; outer.material.opacity = .65 + Math.sin(k * 45) * .3; });
    const fill = flat(discGeo, basic({ color: 0xff3b2e, transparent: true, opacity: .35, depthWrite: false })); fill.position.set(x, .1, z);
    add(fill, dur, k => { fill.scale.setScalar(Math.max(.05, r * k)); });
  }
  function text(x, y, z, str, color, size = 1, dur = .9, art) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(str, color, art ? 384 : 256, art ? 96 : 64, art ? 46 : 40, art), transparent: true, depthTest: false, fog: false }));
    s.renderOrder = 15; s.scale.set(2.4 * size, .6 * size, 1); const jx = (Math.random() - .5) * .6;
    add(s, dur, k => { s.position.set(x + jx, y + k * 1.4, z); s.material.opacity = k > .65 ? (1 - k) / .35 : 1; });
  }
  // 飛行中的東西（榴彈、怪物丟的紙團）
  const ballGeo = new THREE.SphereGeometry(1, 10, 8);
  const ballEdgeGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.06, 0));
  function ball(color, r, origin = null, anchor = null) {
    const m = mesh(ballGeo, basic({ color })); m.scale.setScalar(r);
    m.add(new THREE.LineSegments(ballEdgeGeo, edgeMat));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map:starTex, color, transparent:true, opacity:.6, depthWrite:false, blending:THREE.AdditiveBlending }));
    halo.scale.setScalar(4); m.add(halo); scene.add(m);
    const offset = origin && anchor ? origin.map((v,i) => v-anchor[i]) : null;
    if (origin) m.position.set(...origin);
    return {
      move(x,y,z) {
        // 只調整最初 3m 的視覺起點；碰撞與爆炸仍使用原本模擬座標。
        const k = offset ? Math.max(0,1-Math.hypot(x-anchor[0],z-anchor[2])/3) : 0;
        m.position.set(x+(offset?.[0] || 0)*k,y+(offset?.[1] || 0)*k,z+(offset?.[2] || 0)*k);
      },
      remove() { scene.remove(m); m.material.dispose(); halo.material.dispose(); },
    };
  }
  // 技能留在場上的東西
  const zonePool = [];
  const badge = type => {
    const [pk, key] = { mine: ['copy','s'], turret: ['build','e'], clone: ['copy','q'], decoy: ['copy','e'] }[type] || ['copy','e'];
    const mat = new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false });
    art.texture('skill', pk, key).then(t => { if (t) { mat.map = t; mat.opacity = 1; mat.needsUpdate = true; } });
    return new THREE.Sprite(mat);
  };
  const zoneTemplates = new Map();
  function zoneObj(type, r) {
    const key = `${type}/${r}`;
    if (zoneTemplates.has(key)) return zoneTemplates.get(key).clone(true);
    const g = new THREE.Group();
    const area = (color, o = .22) => { const d = flat(discGeo, basic({ color, transparent: true, opacity: o, depthWrite: false })); d.scale.setScalar(r); d.position.y = .06; g.add(d); const e = flat(ringGeo, basic({ color, map: runeTex, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); e.scale.setScalar(r); e.position.y = .07; g.add(e); };
    if (type === 'bubble') { area(0x5fe08a, .18); g.add(mesh(new THREE.SphereGeometry(r, 24, 12, 0, 6.3, 0, Math.PI / 2), basic({ color: 0x8dffc0, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }))); }
    else if (type === 'chill') area(0x9fe8ff);
    else if (type === 'mine') { const m = mesh(new THREE.CylinderGeometry(.35, .42, .18, 12), lam(0xff5fa2)); m.position.y = .1; g.add(m); const s = badge('mine'); s.position.y = .6; s.scale.set(.6, .6, 1); g.add(s); }
    else if (type === 'turret') { const base = mesh(new THREE.CylinderGeometry(.35, .5, .8, 10), lam(0x4a6a5a)); base.position.y = .4; g.add(base); const s = badge('turret'); s.position.y = 1.3; s.scale.set(1.2, 1.2, 1); g.add(s); }
    else { const s = badge(type); s.center.set(.5, 0); s.scale.set(1.8, 1.8, 1); g.add(s); }
    zoneTemplates.set(key, g); return g.clone(true);
  }
  function syncZones(zs) {
    for (let i = 0; i < Math.max(zs.length, zonePool.length); i++) {
      const z = zs[i], o = zonePool[i];
      if (!z) { if (o) o.g.visible = false; continue; }
      const key = z[0] + z[3];
      if (!o || o.key !== key) { if (o) scene.remove(o.g); zonePool[i] = { key, g: zoneObj(z[0], z[3]) }; scene.add(zonePool[i].g); }
      zonePool[i].g.visible = true; zonePool[i].g.position.set(z[1], 0, z[2]);
    }
  }

  // ───────── 鏡頭與繪製 ─────────
  let width = 1, height = 1, shake = 0, bob = 0;
  function resize(w, h) { width = w; height = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); viewmodel.resize(w, h); }
  function setMode(m) {
    mode = m;
    const top = m === 'top';
    camera.fov = top ? 45 : 78; camera.updateProjectionMatrix();
    office.setMode(top);
  }
  function placeCamera(cam, dt, now) {
    shake = Math.max(0, shake - dt * 3);
    const sx = (Math.random() - .5) * shake * .35, sz = (Math.random() - .5) * shake * .35;
    if (mode === 'top') {
      // 直拿手機左右至少看得到 13 公尺，橫的至少看得到固定高度
      const dist = Math.max(21, 13 / (.828 * camera.aspect)), tilt = 1.03;
      camera.position.set(cam.x + sx, Math.sin(tilt) * dist, cam.z + Math.cos(tilt) * dist + sz);
      camera.rotation.set(-tilt, 0, 0);
      scene.fog.near = dist + 14; scene.fog.far = dist + 60;
    } else {
      bob += dt * (cam.moving ? 10 : 0);
      camera.position.set(cam.x + sx * .4, (cam.dead ? .5 : 1.6) + (cam.moving ? Math.sin(bob) * .04 : 0), cam.z + sz * .4);
      camera.rotation.set(cam.pitch, cam.yaw, cam.dead ? .5 : 0);
      scene.fog.near = 26; scene.fog.far = 80;
    }
    viewmodel.update(cam, mode, dt, now);
  }
  function render(state, dt) {
    const now = performance.now() / 1000;
    if (state.weapon) viewmodel.setGun(state.weapon);
    placeCamera(state.cam, dt, now);
    syncMobs(state.mobs, dt, now);
    syncPlayers(state.players, dt, state.selfId, now);
    syncZones(state.zones);
    office.update(now);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.dur) drop(i); else f.update(f.t / f.dur, f.t); }
    renderer.autoClear = true; renderer.render(scene, camera);
    viewmodel.render(renderer);
  }
  function clear() {
    for (const [id, o] of mobs) removeMob(id, o);
    for (const [id, o] of players) removePlayer(id, o);
    syncZones([]);
    while (fx.length) drop(0);
  }
  return { render, resize, setMode, setTheme, clear, loot, tracer, muzzle, kick, burst, ring, warn, text, ball, shake: v => { shake = Math.min(1, Math.max(shake, v)); }, get mode() { return mode; }, camera, renderer, size: () => [width, height] };
}
