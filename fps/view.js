// 畫面：three.js 場景。手機用俯視角（top），電腦用第一人稱（fps），同一份場景兩種鏡頭。
import { ARENA, OBSTACLES, DOORS, MON, WEAPONS, PACKS, PLAYER } from './data.js';
import { dirOf, wrapAngle } from './sim.js';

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
function textTex(text, color, w = 256, h = 64, font = 40) {
  const key = text + '|' + color + '|' + w;
  let t = textCache.get(key);
  if (t) return t;
  t = canvasTex(w, h, g => {
    g.font = `900 ${font}px "Noto Sans TC","PingFang TC",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = font * .22; g.strokeStyle = '#04150c'; g.strokeText(text, w / 2, h / 2, w - 8); g.fillStyle = color; g.fillText(text, w / 2, h / 2, w - 8);
  });
  textCache.set(key, t);
  if (textCache.size > 160) { const [k, old] = textCache.entries().next().value; textCache.delete(k); old.dispose(); }
  return t;
}

const THEMES = {
  dark: { sky: 0x1f4a35, floorA: '#24543d', floorB: '#295e45', line: 'rgba(160,255,200,.14)', wall: 0x6fa98a, desk: 0xd9b98a, cabinet: 0x9fb3a8, sofa: 0x8b6ad9, pillar: 0xdff2e7 },
  // 淺色模式燈光調弱，材質才不會整片發白
  light: { sky: 0xcfeadb, floorA: '#aed8c0', floorB: '#a2cfb5', line: 'rgba(10,80,45,.22)', wall: 0x8fc2a8, desk: 0xd4ab77, cabinet: 0x9bb5a9, sofa: 0x9674d8, pillar: 0xe4f2ea, light: .68 },
};

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 16 / 9, .05, 160);
  camera.rotation.order = 'YXZ'; scene.add(camera);
  scene.fog = new THREE.Fog(0x1f4a35, 30, 90);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a8a78, .75), ambient = new THREE.AmbientLight(0xffffff, .45);
  const sun = new THREE.DirectionalLight(0xfff2dc, .35); sun.position.set(8, 30, 14); scene.add(hemi, ambient, sun);
  const mesh = (g, m) => new THREE.Mesh(g, m), lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), basic = o => new THREE.MeshBasicMaterial(o);
  let mode = 'top', theme = THEMES.dark;

  // ───────── 場地 ─────────
  const floorMat = lam(0xffffff);
  const floor = mesh(new THREE.PlaneGeometry(ARENA * 2, ARENA * 2), floorMat); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const tint = { wall: [], desk: [], cabinet: [], sofa: [], pillar: [] };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x04150c });
  function box(kind, x, y, z, w, h, d, parent = scene) {
    const g = new THREE.BoxGeometry(w, h, d), m = mesh(g, lam(0xffffff));
    m.position.set(x, y + h / 2, z); parent.add(m);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat));
    tint[kind]?.push(m.material);
    return m;
  }
  const walls = new THREE.Group(); scene.add(walls);
  for (const [x, z, w, d] of [[0, -ARENA - .5, ARENA * 2 + 2, 1], [0, ARENA + .5, ARENA * 2 + 2, 1], [-ARENA - .5, 0, 1, ARENA * 2], [ARENA + .5, 0, 1, ARENA * 2]]) box('wall', x, 0, z, w, 4, d, walls);
  const pillars = new THREE.Group(); scene.add(pillars);
  const screenTex = canvasTex(64, 40, g => { const gr = g.createLinearGradient(0, 0, 64, 40); gr.addColorStop(0, '#2f7bff'); gr.addColorStop(1, '#17c3d9'); g.fillStyle = gr; g.fillRect(0, 0, 64, 40); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(6, 7 + i * 8, 24 + (i * 13) % 26, 3); });
  for (const b of OBSTACLES) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
    if (b.kind === 'pillar') {
      box('pillar', x, 0, z, w, b.h, d, pillars);
      const band = mesh(new THREE.BoxGeometry(w + .06, .35, d + .06), lam(0xffb23e)); band.position.set(x, 1, z); pillars.add(band);
    } else {
      box(b.kind, x, 0, z, w, b.h, d);
      if (b.kind === 'desk') for (const side of [-.28, .28]) {
        const alongX = w > d, mx = x + (alongX ? side * w : 0), mz = z + (alongX ? 0 : side * d);
        const mon = mesh(new THREE.BoxGeometry(alongX ? .8 : .08, .48, alongX ? .08 : .8), lam(0x15201a)); mon.position.set(mx, b.h + .34, mz); scene.add(mon);
        const scr = mesh(new THREE.PlaneGeometry(.7, .4), basic({ map: screenTex, side: THREE.DoubleSide }));
        scr.position.set(mx + (alongX ? 0 : (x > 0 ? -.05 : .05)), b.h + .34, mz + (alongX ? (z > 0 ? -.05 : .05) : 0)); scr.rotation.y = alongX ? 0 : Math.PI / 2; scene.add(scr);
      }
    }
  }
  // 怪物出生門
  const portals = DOORS.map(([x, z]) => {
    const disc = mesh(new THREE.RingGeometry(.7, 1.5, 28), basic({ color: 0xff5a4a, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(x, .02, z); scene.add(disc); return disc;
  });
  // 天花板燈（第一人稱才顯示）
  const lamps = new THREE.Group(); scene.add(lamps);
  for (let x = -16; x <= 16; x += 16) for (let z = -16; z <= 16; z += 16) { const p = mesh(new THREE.PlaneGeometry(4, 1.2), basic({ color: 0xf4fff8, fog: false })); p.rotation.x = Math.PI / 2; p.position.set(x, 6, z); lamps.add(p); }
  // 牆上標語
  for (const [txt, x, z, ry] of [['今天也要打怪下班', 0, -ARENA + .03, 0], ['截稿前清場', 0, ARENA - .03, Math.PI], ['怪物退散', -ARENA + .03, 0, Math.PI / 2], ['加班費用金幣付', ARENA - .03, 0, -Math.PI / 2]]) {
    const t = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0b1d15'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5fe08a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#eafff2'; g.font = '900 46px "Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); });
    const p = mesh(new THREE.PlaneGeometry(8, 1.5), basic({ map: t })); p.position.set(x, 2.8, z); p.rotation.y = ry; walls.add(p); p.userData.sign = true;
  }

  function setTheme(dark) {
    theme = dark ? THEMES.dark : THEMES.light;
    scene.background = new THREE.Color(theme.sky); scene.fog.color.set(theme.sky);
    const k = theme.light || 1; hemi.intensity = .75 * k; ambient.intensity = .45 * k; sun.intensity = .35 * k;
    for (const k in tint) for (const m of tint[k]) m.color.set(theme[k]);
    floorMat.map?.dispose();
    floorMat.map = canvasTex(1024, 1024, (g, w) => {
      const n = ARENA, s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? theme.floorA : theme.floorB; g.fillRect(i * s, j * s, s + 1, s + 1); }
      g.strokeStyle = theme.line; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
      g.lineWidth = 8; g.beginPath(); g.arc(w / 2, w / 2, w * .1, 0, 7); g.stroke();
    });
    floorMat.needsUpdate = true;
  }

  // ───────── 怪物 ─────────
  const monTex = {};
  function texOfMon(file) {
    if (monTex[file]) return monTex[file];
    const t = new THREE.Texture(); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = '../expedition/monsters/' + file + '.webp';
    return monTex[file] = t;
  }
  const shadowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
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
        o.bg.position.set(m.x, by, m.z); o.bg.scale.set(bw + .08, .2, 1);
        o.fg.position.set(m.x, by, m.z); o.fg.scale.set(Math.max(.001, bw * f), .12, 1); o.fg.center.set(.5 / Math.max(.001, f), .5);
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
  function gunModel(id) {
    const g = new THREE.Group();
    const add = (geo, c, x, y, z, rx = 0) => { const o = mesh(geo, lam(c)); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat)); return o; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, l) => new THREE.CylinderGeometry(r, r, l, 10), flatZ = Math.PI / 2;
    if (id === 'stapler') { add(B(.16, .12, .56), 0xe8307a, 0, .02, -.1); add(B(.13, .05, .46), 0xff7ab0, 0, .11, -.1); add(B(.13, .06, .5), 0x2b2d3a, 0, -.07, -.1); add(C(.04, .3), 0xaab3c2, 0, .02, -.52, flatZ); add(B(.07, .2, .1), 0x2b2d3a, 0, -.19, .08); }
    else if (id === 'mouse') for (const x of [-.12, .12]) { const m = add(new THREE.SphereGeometry(.1, 12, 8), 0xeef6ff, x, 0, -.05); m.scale.set(.9, .65, 1.6); add(C(.03, .34), 0x3aa8ff, x, 0, -.34, flatZ); }
    else if (id === 'shotgun') { add(B(.42, .07, .5), 0x23262f, 0, 0, -.12); for (let r = 0; r < 4; r++) add(B(.36, .035, .065), r % 2 ? 0xffd166 : 0xeef0f4, 0, .05, -.31 + r * .12); for (const x of [-.1, .1]) add(C(.035, .5), 0x6b7488, x, -.01, -.55, flatZ); }
    else if (id === 'ruler') { add(B(.07, .07, 1.35), 0xf2c14e, 0, .03, -.42); add(C(.055, .34), 0x1b241f, 0, .15, -.2, flatZ); add(B(.08, .16, .2), 0x1b241f, 0, -.08, .1); }
    else if (id === 'phone') { add(C(.15, .7), 0x1c9a7a, 0, .02, -.25, flatZ); add(C(.18, .12), 0x6ff0c0, 0, .02, -.64, flatZ); add(B(.12, .1, .26), 0x16241d, 0, .2, -.12); }
    else { add(C(.065, .62), 0x2a2036, 0, 0, -.22, flatZ); add(C(.09, .12), 0xff4fd8, 0, 0, -.58, flatZ); add(new THREE.SphereGeometry(.06, 10, 8), 0xffb4ee, 0, 0, -.68); add(B(.05, .06, .16), 0xffd166, 0, .1, -.15); }
    return g;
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
            line(`${w.icon} ${w.name} Lv${p.lv}  ${pk.icon}`, 76, 30, '#ffd166');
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
    o.stand.dispose(); o.walk.dispose(); o.tag.material.map?.dispose(); players.delete(id);
  }

  // ───────── 第一人稱手持槍 ─────────
  // 手上的槍畫在另一層（清掉深度後再畫一次），才不會插進牆裡，也不會透視到自己的背面
  const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(60, 16 / 9, .05, 10);
  vmScene.add(new THREE.HemisphereLight(0xffffff, 0x6a8a78, .75), new THREE.AmbientLight(0xffffff, .45));
  const vm = new THREE.Group(); vmScene.add(vm);
  let vmGun = null, vmId = '', vmKick = 0, bob = 0;
  const starTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,235,1)'); r.addColorStop(.35, 'rgba(255,210,100,.85)'); r.addColorStop(1, 'rgba(255,140,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthTest: false, blending: THREE.AdditiveBlending })); flash.renderOrder = 30; flash.position.set(.34, -.26, -1.4); flash.scale.set(.34, .34, 1); flash.visible = false; camera.add(flash);
  let flashT = 0;
  function setViewGun(id) {
    if (vmId === id) return;
    if (vmGun) vm.remove(vmGun);
    vmId = id; vmGun = gunModel(id); vm.add(vmGun);
    const hand = mesh(new THREE.BoxGeometry(.13, .12, .34), lam(0xf0c49a)); hand.position.set(.02, -.2, .22); hand.rotation.x = .35; vmGun.add(hand);
  }
  function kick(id, selfId) { if (id === selfId) { vmKick = Math.min(1, vmKick + .55); flashT = .05; } const o = players.get(id); if (o) o.kick = 1; }

  // ───────── 特效 ─────────
  const fx = [];
  const add = (obj, dur, update) => { scene.add(obj); fx.push({ obj, t: 0, dur, update }); if (fx.length > 260) drop(0); };
  function drop(i) { const f = fx[i]; scene.remove(f.obj); f.obj.material?.dispose(); if (f.own) f.obj.geometry?.dispose(); fx.splice(i, 1); }
  const tracerGeo = new THREE.BoxGeometry(1, 1, 1);
  /** 從 (x0,y0,z0) 到 (x1,y1,z1) 的光束 */
  function tracer(x0, y0, z0, x1, y1, z1, color, width = .05, dur = .07) {
    const m = mesh(tracerGeo, basic({ color, transparent: true, depthWrite: false }));
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
    if (len < .05) return;
    m.position.set(x0 + dx / 2, y0 + dy / 2, z0 + dz / 2); m.lookAt(x1, y1, z1); m.scale.set(width, width, len);
    add(m, dur, k => { m.material.opacity = 1 - k * k; });
  }
  /** 槍口位置 */
  function muzzle(id, selfId, x, z, a) {
    if (id === selfId && mode === 'fps') { camera.updateMatrixWorld(true); const v = flash.getWorldPosition(new THREE.Vector3()); return [v.x, v.y, v.z]; }
    const [dx, dz] = dirOf(a); return [x + dx * 1.15 - dz * .34, 1.0, z + dz * 1.15 + dx * .34];
  }
  const sparkGeo = new THREE.BoxGeometry(.13, .13, .13);
  function burst(x, y, z, color, n = 8, speed = 5) {
    for (let i = 0; i < n; i++) {
      const m = mesh(sparkGeo, basic({ color, transparent: true })), a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .75), vy = 1 + Math.random() * speed * .7;
      m.position.set(x, y, z);
      add(m, .45 + Math.random() * .25, (k, t) => { m.position.set(x + Math.cos(a) * v * t, Math.max(.07, y + vy * t - 8 * t * t), z + Math.sin(a) * v * t); m.material.opacity = 1 - k; m.rotation.x = m.rotation.y = t * 9; });
    }
  }
  function ring(x, z, r, color, dur = .45) {
    const m = flat(ringGeo, basic({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, .09, z);
    add(m, dur, k => { m.scale.setScalar(Math.max(.05, r * Math.min(1, .15 + k * 1.2))); m.material.opacity = 1 - k; });
  }
  const discGeo = new THREE.CircleGeometry(1, 40);
  /** 魔王重擊的預警紅圈 */
  function warn(x, z, r, dur) {
    const outer = flat(ringGeo, basic({ color: 0xff3b2e, transparent: true, depthWrite: false, side: THREE.DoubleSide })); outer.position.set(x, .11, z); outer.scale.setScalar(r);
    add(outer, dur, () => {});
    const fill = flat(discGeo, basic({ color: 0xff3b2e, transparent: true, opacity: .35, depthWrite: false })); fill.position.set(x, .1, z);
    add(fill, dur, k => { fill.scale.setScalar(Math.max(.05, r * k)); });
  }
  function text(x, y, z, str, color, size = 1, dur = .9) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(str, color), transparent: true, depthTest: false, fog: false }));
    s.renderOrder = 15; s.scale.set(2.4 * size, .6 * size, 1); const jx = (Math.random() - .5) * .6;
    add(s, dur, k => { s.position.set(x + jx, y + k * 1.4, z); s.material.opacity = k > .65 ? (1 - k) / .35 : 1; });
  }
  // 飛行中的東西（榴彈、怪物丟的紙團）
  const ballGeo = new THREE.SphereGeometry(1, 10, 8);
  function ball(color, r) { const m = mesh(ballGeo, basic({ color })); m.scale.setScalar(r); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.06, 0)), edgeMat)); scene.add(m); return { move: (x, y, z) => m.position.set(x, y, z), remove: () => { scene.remove(m); m.material.dispose(); } }; }
  // 技能留在場上的東西
  const zonePool = [];
  const emoji = ch => new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(96, 96, g => { g.font = '70px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 48, 54); }), transparent: true }));
  function zoneObj(type, r) {
    const g = new THREE.Group();
    const area = (color, o = .22) => { const d = flat(discGeo, basic({ color, transparent: true, opacity: o, depthWrite: false })); d.scale.setScalar(r); d.position.y = .06; g.add(d); const e = flat(ringGeo, basic({ color, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide })); e.scale.setScalar(r); e.position.y = .07; g.add(e); };
    if (type === 'bubble') { area(0x5fe08a, .18); g.add(mesh(new THREE.SphereGeometry(r, 24, 12, 0, 6.3, 0, Math.PI / 2), basic({ color: 0x8dffc0, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }))); }
    else if (type === 'chill') area(0x9fe8ff);
    else if (type === 'mine') { const m = mesh(new THREE.CylinderGeometry(.35, .42, .18, 12), lam(0xff5fa2)); m.position.y = .1; g.add(m); const s = emoji('🎉'); s.position.y = .6; s.scale.set(.6, .6, 1); g.add(s); }
    else if (type === 'turret') { const base = mesh(new THREE.CylinderGeometry(.35, .5, .8, 10), lam(0x4a6a5a)); base.position.y = .4; g.add(base); const s = emoji('📽️'); s.position.y = 1.3; s.scale.set(1.2, 1.2, 1); g.add(s); }
    else { const s = emoji(type === 'clone' ? '🧑‍💻' : '👥'); s.center.set(.5, 0); s.scale.set(1.8, 1.8, 1); g.add(s); }
    return g;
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
  let width = 1, height = 1, shake = 0;
  function resize(w, h) { width = w; height = h; renderer.setSize(w, h, false); camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
  function setMode(m) {
    mode = m;
    const top = m === 'top';
    camera.fov = top ? 45 : 78; camera.updateProjectionMatrix();
    walls.scale.y = top ? .22 : 1; pillars.scale.y = top ? .6 : 1; lamps.visible = !top;
    for (const c of walls.children) if (c.userData.sign) c.visible = !top;
    vm.visible = !top;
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
    vmKick = Math.max(0, vmKick - dt * 8); flashT -= dt;
    const narrow = Math.min(1, vmCam.aspect / 1.2);   // 直拿時槍往中間收，才不會跑出畫面
    vm.position.set(.4 * narrow + Math.sin(bob * .5) * .008, -.34 + Math.abs(Math.sin(bob)) * .012, -.92 + vmKick * .09); vm.scale.setScalar(.72); flash.position.x = .4 * narrow * .96; flash.position.y = -.28;
    vm.rotation.x = vmKick * .07;
    flash.visible = mode === 'fps' && flashT > 0 && !cam.dead; flash.material.rotation = now * 40;
    if (vmGun) vm.visible = mode === 'fps' && !cam.dead && !cam.hideGun;
  }
  function render(state, dt) {
    const now = performance.now() / 1000;
    placeCamera(state.cam, dt, now);
    if (state.weapon) setViewGun(state.weapon);
    syncMobs(state.mobs, dt, now);
    syncPlayers(state.players, dt, state.selfId, now);
    syncZones(state.zones);
    for (const p of portals) p.material.opacity = .35 + Math.sin(now * 3 + p.position.x) * .2;
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.dur) drop(i); else f.update(f.t / f.dur, f.t); }
    renderer.autoClear = true; renderer.render(scene, camera);
    if (mode === 'fps' && vm.visible) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmScene, vmCam); }
  }
  function clear() {
    for (const [id, o] of mobs) removeMob(id, o);
    for (const [id, o] of players) removePlayer(id, o);
    syncZones([]);
    while (fx.length) drop(0);
  }
  return { render, resize, setMode, setTheme, clear, tracer, muzzle, kick, burst, ring, warn, text, ball, shake: v => { shake = Math.min(1, Math.max(shake, v)); }, get mode() { return mode; }, camera, renderer, size: () => [width, height] };
}
