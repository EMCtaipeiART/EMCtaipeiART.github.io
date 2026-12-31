// 椅戰到底（辦公室槍戰 3D 版）主程式：第三人稱鏡頭、辦公椅移動、射擊、怪物、光球升級、樓層與魔王、支線任務。
// 企劃書在 fps/PLAN-3D.md；數值都在 config.js。
import { createChain, advanceChain, WINDOW } from './chain.js';
import THREE from './shim.js?v=2';
import { createMob } from '../mobs3d.js?v=10';
import { createGun } from '../guns.js?v=10';
import { music } from '../audio.js?v=10';
import { sfx, unlock, sfxVolume, setSfxVolume } from './sfx.js?v=2';
import { createCoop } from './coop.js?v=2';
import * as C from './config.js?v=6';
import { createFurn, createChair, createCrate, createLitter, createTurret, createDrone, createStaple, createElevator } from './furniture-mobs.js?v=2';
import { buildFloor, collide, blocked, outside } from './world.js?v=11';
import { createPerson } from './people.js?v=6';
import { createStore, myModel } from './save.js?v=8';
import { createUI } from './ui.js?v=10';
import { createGfx } from './gfx.js?v=2';
import { GFX_LEVELS, GFX_NAMES, gfxLevel, setGfxLevel } from './gfx-level.js';

const T = THREE, $ = id => document.getElementById(id), R = C.ROAD;
const Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const TOUCH = matchMedia('(pointer: coarse)').matches || Q.get('touch') === '1';
if (TOUCH) document.body.classList.add('touch');
const dark = () => document.documentElement.getAttribute('data-theme') !== 'light';
const store = createStore();
const MODEL = myModel(store.who === '_guest' ? '' : store.who);   // 登入帳號的 3D 人物；null＝代班假人
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ───────── 畫面 ─────────
const GFX = gfxLevel();
const renderer = new T.WebGLRenderer({ antialias: GFX === 'low' && !TOUCH, powerPreference: 'high-performance' });
let pixelMax = GFX === 'high' ? (TOUCH ? 1.5 : 1.75) : GFX === 'mid' ? 1.25 : 1;
renderer.setPixelRatio(Math.min(devicePixelRatio, pixelMax));
$('view').append(renderer.domElement);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .1, 140);
const gfx = createGfx(renderer, scene, camera);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 1 ? 74 : 62; camera.updateProjectionMatrix(); gfx.resize(w, h, renderer.getPixelRatio()); }
addEventListener('resize', resize); resize();
const fxRoot = new T.Group(); scene.add(fxRoot);

// 共用材質
const basic = (color, o = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...o });
/** 會發光的特效（子彈、火花、光束、光球）：顏色調亮超過 1，後製泛光才抓得到 */
const glow = (color, o = {}) => { const m = basic(color, o); if (GFX !== 'low') m.color.multiplyScalar(4.5); return m; };
/** 讓物件投影＋接受陰影 */
const shade = o => { if (GFX !== 'low') o.traverse(c => { if (c.isMesh && !c.material?.transparent) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const shadowMat = basic(0x000000, { transparent: true, opacity: GFX === 'low' ? .28 : .16, depthWrite: false });
const shadowGeo = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const blob = r => { const m = new T.Mesh(shadowGeo, shadowMat); m.scale.setScalar(r); m.position.y = .02; m.renderOrder = 1; return m; };

// ───────── 樓層 ─────────
let world = null;
function setFloor(i) {
  if (world) { scene.remove(world.group); world.dispose(); }
  const f = C.FLOORS[i];
  // 合作房固定地形，避免不同存檔造成碰撞不同步。
  world = buildFloor(f.id, i, !!S && !S.coop && store.get().runs % 2 === 1);
  scene.add(world.group);
  world.gates[1].set(false);   // 小魔王區出口一開始關著
  gfx.setAtmosphere(f.bg[dark() ? 0 : 1]);
}

// ───────── 玩家 ─────────
// 俯仰：負的往上看、正的往下看；瞄準跟著俯仰上下（2026-12-13 使用者回報「準心被鎖定範圍，無法上下瞄準」）
const PITCH = [-.6, .4];
const aimElev = p => p < 0 ? -p : -p * .75;   // 俯仰換成瞄準仰角：往上最多約 34°、往下約 17°（再低準心會被自己的頭擋住）
const P = { x: 0, z: 8, y: 0, g: 0, vy: 0, vx: 0, vz: 0, yaw: Math.PI, pitch: .2, hp: 120, max: 120, shield: 0, iframe: 0, dashT: 0, dashCd: 0, skillCd: 0, spinT: 0, rocketT: 0, slam: false, ult: 0, fireCd: 0, beam: 0, hurtT: 0, kick: 0, onGround: true, dead: false };
let avatar = null;   // { group, chair, person, gun, sides }
function makeRig(chairId, weapon) {   // 椅子＋槍（自己和隊友共用）
  const group = new T.Group(), chair = createChair(C.CHAIRS[chairId] ? chairId : 'std', C.CHAIRS[chairId]?.color), seat = new T.Group();
  group.add(chair.group, blob(.62));
  chair.top.add(seat);
  const gun = createGun(weapon, { tier: 0 }); gun.scale.setScalar(.5); gun.rotation.y = Math.PI; gun.position.set(-.02, .98, .5); seat.add(gun);
  return { group, chair, seat, gun, person: null, sides: {}, weapon, chairId };
}
async function buildAvatar(chairId, weapon) {
  if (avatar) scene.remove(avatar.group);
  const av = makeRig(chairId, weapon);
  avatar = av; scene.add(shade(av.group));
  await av.chair.ready; if (avatar !== av) return av;
  try { av.person = await createPerson(MODEL || '', .62); if (avatar === av) av.seat.add(shade(av.person.group)); }
  catch (e) { console.warn('3D 人物載入失敗', MODEL, e); }
  return av;
}
function setMainGun(id, tier) {
  const old = avatar.gun, g = createGun(id, { tier }); g.scale.copy(old.scale); g.rotation.copy(old.rotation); g.position.copy(old.position);
  avatar.seat.remove(old); avatar.seat.add(shade(g)); avatar.gun = g;
}
function addSideGun(id) {
  if (avatar.sides[id]) return;
  const n = Object.keys(avatar.sides).length, g = createGun(id, { tier: 0 });
  g.scale.setScalar(.36); g.position.set(n ? -.42 : .42, 1.42, -.42);
  avatar.chair.top.add(shade(g)); avatar.sides[id] = g;
}

// ───────── 局內狀態 ─────────
let S = null;   // 這一局
const keys = new Set();
function newRun(o = {}) {
  const sv = store.get(), kit = C.CHAIRS[sv.chair].kit;
  S = {
    chain: createChain(),
    mode: 'play', floor: 0, t: 0, real: 0, chair: sv.chair, kit, weapon: sv.weapon, skill: sv.skill, mast: sv.mast[sv.weapon] || 0,
    ot: o.coop ? o.ot : sv.otSel, n: o.coop ? o.n : 1, coop: !!o.coop, host: !o.coop || o.host, rank: C.rankOf(sv.exp).rank,
    lv: 1, xp: 0, pending: 0, up: { lv: {}, sides: {}, weapon: sv.weapon, evolved: false }, rerolls: 1 + (sv.equip.includes('reroll') ? 2 : 0),
    perks: sv.equip.slice(), revive: sv.equip.includes('revive'), chairUp: { ...sv.up },
    st: { dmg: 0, kills: 0, taken: 0, heal: 0, rev: 0, down: 0 }, rvLeft: C.REVIVE.perFloor,
    spawnAcc: 0, stage: 0, mini: false, boss: null, bossDone: false, elevator: null, elevT: 0,
    quest: null, questsDone: 0, nextQuest: 30, kills: 0, elites: 0, minis: 0, bosses: 0, floorsClear: 0,
    buffs: { frenzy: 0, lock: 0 }, turretT: 6, shieldT: 4, auto: TOUCH,
  };
  if (S.perks.includes('headstart')) S.pending += 2;
  if (S.perks.includes('otpay')) S.otpay = true;
}

/** 由升級、角色、椅子永久升級算出目前數值 */
function stats() {
  const L = S.up.lv, ch = S.kit, up = S.chairUp, w = C.WEAPONS[S.weapon], ev = S.up.evolved, pk = id => S.perks.includes(id);
  const part = id => C.CHAIR_UP[id].per * (up[id] || 0), gear = (1 + part('arm')) * (1 + C.MASTERY.per * S.mast);
  const frenzy = S.buffs.frenzy > 0, lock = S.buffs.lock > 0;
  const power = (1 + .2 * (L.dmg || 0)) * (1 + .55 * S.floor) * (1 + part('arm'));
  return {
    dmg: w.dmg * gear * (1 + .2 * (L.dmg || 0)) * (ev ? 1.6 : 1) * (frenzy ? 1.4 : 1) * (lock ? 1.8 : 1),
    rate: w.rate * (1 + .12 * (L.rate || 0)) * (ch === 'frenzy' ? 1.12 : 1) * (frenzy ? 1.6 : 1) * (ev ? 1.2 : 1),
    multi: (L.multi || 0) + (ev ? 1 : 0), pierce: (L.pierce || 0) + (w.pierce || 1),
    crit: .05 + .07 * (L.crit || 0) + part('head') + (ch === 'lock' ? .1 : 0) + (lock ? .25 : 0),
    max: Math.round(C.PLAYER.hp * (1 + part('seat')) * (1 + .15 * (L.hp || 0)) * (ch === 'quake' ? 1.25 : 1)),
    regen: C.PLAYER.regen + (L.regen || 0) + (ch === 'tea' ? 2 : 0),
    speed: C.PLAYER.speed * (1 + C.CHAIR_UP.wheel.per * (up.wheel || 0)) * (1 + .06 * (L.speed || 0)),
    magnet: C.PLAYER.magnet * (1 + .3 * (L.magnet || 0)) * (ch === 'broadcast' ? 1.4 : 1) * (pk('tidy') ? 1.3 : 1),
    skillCd: C.CHAIR_SKILLS[S.skill].cd * (1 - C.CHAIR_UP.lift.per * (up.lift || 0)) * (1 - .1 * (L.cool || 0)),
    dashCd: C.PLAYER.dashCd * (1 - C.CHAIR_UP.lift.per * (up.lift || 0)) * (1 - .08 * (L.cool || 0)),
    skillDmg: (1 + C.CHAIR_UP.back.per * (up.back || 0)) * power,
    power, turret: ch === 'engineer' ? 1.3 : 1, xpMul: (pk('study') ? 1.15 : 1) * (1 + part('pouch')) * (S.coop && S.mentor ? 1.1 : 1),
    taken: (1 - part('base')) * (pk('thick') ? .9 : 1),
  };
}
let ST = null;

// ───────── 輸入 ─────────
const ui = createUI({ store, model: MODEL, onStart: () => startRun(), onPick: pickUpgrade, onReroll: reroll, onResume: resume, onQuit: () => { if (S?.coop) coop.leave(); endRun(false, true); }, onMenu: toMenu, onPreview: previewAvatar, onSpend: () => syncGold(1500), onBoard: () => chairCloud({ state: 'lobby' }), inCoop: () => coop.on });
// 音量（設定卡片）：背景音樂與音效分開調
{
  const mv = $('volMusic'), sv = $('volSfx');
  if (mv) { mv.value = Math.round(music.vol * 100); mv.oninput = () => { music.set(mv.value / 100); music.start(); }; }
  if (sv) { sv.value = Math.round(sfxVolume() * 100); sv.oninput = () => { setSfxVolume(sv.value / 100); sfx.click(); }; }
}
let locked = false, mouseDown = false, dragLook = null;
const canvas = renderer.domElement;
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase(); keys.add(k);
  if (!S || S.mode !== 'play') { if (k === 'escape' && S?.mode === 'pause') resume(); return; }
  if (k === ' ') { jump(); e.preventDefault(); }
  if (k === 'shift') dash();
  if (k === 'e') chairSkill();
  if (k === 'q') ultimate();
  if (k === 'f') { S.auto = !S.auto; banner(S.auto ? '自動射擊：開' : '自動射擊：關', '', 1); }
  if (k === 'escape' || k === 'p') pause();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); mouseDown = false; if (S?.mode === 'play') pause(); });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (!locked && S?.mode === 'play' && !TOUCH) pause(); });
canvas.addEventListener('mousedown', e => {
  if (TOUCH || !S || S.mode !== 'play') return;
  if (!locked) { canvas.requestPointerLock?.(); dragLook = { x: e.clientX, y: e.clientY }; }
  if (e.button === 0) mouseDown = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; dragLook = null; });
addEventListener('mousemove', e => {
  if (TOUCH || !S || S.mode !== 'play') return;
  let dx = 0, dy = 0;
  if (locked) { dx = e.movementX; dy = e.movementY; }
  else if (dragLook) { dx = e.clientX - dragLook.x; dy = e.clientY - dragLook.y; dragLook = { x: e.clientX, y: e.clientY }; }
  P.yaw -= dx * .0028; P.pitch = clamp(P.pitch + dy * .0022, PITCH[0], PITCH[1]);
});
// 觸控：左半邊搖桿、右半邊轉向
const joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, look = { id: null, x: 0, y: 0 };
canvas.addEventListener('touchstart', e => {
  if (!S || S.mode !== 'play') return;
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * .45 && joy.id === null) { joy.id = t.identifier; joy.x = t.clientX; joy.y = t.clientY; joy.dx = joy.dy = 0; const j = $('joy'); j.style.left = t.clientX + 'px'; j.style.top = t.clientY + 'px'; j.classList.add('on'); }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { const dx = t.clientX - joy.x, dy = t.clientY - joy.y, l = Math.hypot(dx, dy), m = Math.min(l, 55) / (l || 1); joy.dx = dx * m / 55; joy.dy = dy * m / 55; $('joy').firstElementChild.style.transform = `translate(${dx * m}px,${dy * m}px)`; }
    if (t.identifier === look.id) { P.yaw -= (t.clientX - look.x) * .0062; P.pitch = clamp(P.pitch + (t.clientY - look.y) * .004, PITCH[0], PITCH[1]); look.x = t.clientX; look.y = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
const touchEnd = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.dx = joy.dy = 0; $('joy').classList.remove('on'); $('joy').firstElementChild.style.transform = ''; } if (t.identifier === look.id) look.id = null; } };
canvas.addEventListener('touchend', touchEnd); canvas.addEventListener('touchcancel', touchEnd);
const press = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (S?.mode === 'play') fn(); });
press('bJump', () => jump()); press('bDash', () => dash()); press('bSkill', () => chairSkill()); press('bUlt', () => ultimate());
$('bPause').addEventListener('click', () => pause());

// ───────── 特效 ─────────
const ringGeo = new T.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), discGeo = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const fx = [];
function ring(x, z, r, color, life = .45, y = .05) {
  const m = new T.Mesh(ringGeo, basic(color, { transparent: true, opacity: .9, depthWrite: false }));
  m.position.set(x, y, z); fxRoot.add(m); fx.push({ m, t: 0, life, r, kind: 'ring' });
}
function warn(x, z, r, time, color = 0xe8323f) {   // 紅圈預警：time 秒後爆
  const g = new T.Group(), a = new T.Mesh(discGeo, basic(color, { transparent: true, opacity: .2, depthWrite: false })), b = new T.Mesh(ringGeo, basic(color, { transparent: true, opacity: .85, depthWrite: false })), c = new T.Mesh(discGeo, basic(color, { transparent: true, opacity: .35, depthWrite: false }));
  g.add(a, b, c); g.position.set(x, .04, z); g.scale.setScalar(r); fxRoot.add(g);
  const w = { m: g, inner: c, t: 0, life: time, kind: 'warn' }; fx.push(w); return w;
}
const sparkGeo = new T.BoxGeometry(.12, .12, .12), sparkMats = new Map();
const sparkMat = c => { if (!sparkMats.has(c)) sparkMats.set(c, glow(c)); return sparkMats.get(c); };
let sparkCount = 0;
function sparks(x, y, z, color, n = 6, speed = 5) {
  for (let i = 0; i < n && sparkCount < 160; i++) {
    const m = new T.Mesh(sparkGeo, sparkMat(color)), a = Math.random() * 6.283, v = speed * rnd(.3, 1);
    m.position.set(x, y, z); fxRoot.add(m); sparkCount++;
    fx.push({ m, t: 0, life: rnd(.25, .5), kind: 'spark', v: [Math.cos(a) * v, rnd(1, 1 + speed * .7), Math.sin(a) * v] });
  }
}
const boltSeg = new T.BoxGeometry(.05, .05, 1), boltMats = new Map();
const boltMat = c => { if (!boltMats.has(c)) boltMats.set(c, glow(c)); return boltMats.get(c); };
function bolt(a, b, color = 0x9fe8ff) {   // 電擊連鎖
  const pts = [new T.Vector3(...a)];
  for (let i = 1; i < 6; i++) { const k = i / 6; pts.push(new T.Vector3(a[0] + (b[0] - a[0]) * k + rnd(-.25, .25), a[1] + (b[1] - a[1]) * k + rnd(-.25, .25), a[2] + (b[2] - a[2]) * k + rnd(-.25, .25))); }
  pts.push(new T.Vector3(...b));
  const g = new T.Group(), mt = boltMat(color);   // 粗一點的發光線段，泛光才抓得到
  for (let i = 1; i < pts.length; i++) { const a2 = pts[i - 1], b2 = pts[i], seg = new T.Mesh(boltSeg, mt); seg.position.copy(a2).lerp(b2, .5); seg.lookAt(b2); seg.scale.set(1, 1, a2.distanceTo(b2)); g.add(seg); }
  fxRoot.add(g); fx.push({ m: g, t: 0, life: .16, kind: 'bolt' });
}
function stepFx(dt) {
  zapBudget = Math.max(0, zapBudget - dt * 30);
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; const k = f.t / f.life;
    if (f.kind === 'ring') { f.m.scale.setScalar(f.r * (.3 + .7 * Math.min(1, k * 1.6))); f.m.material.opacity = .9 * (1 - k); }
    else if (f.kind === 'warn') { f.inner.scale.setScalar(Math.min(1, k)); }
    else if (f.kind === 'spark') { f.v[1] -= 18 * dt; f.m.position.x += f.v[0] * dt; f.m.position.y = Math.max(.05, f.m.position.y + f.v[1] * dt); f.m.position.z += f.v[2] * dt; f.m.scale.setScalar(1 - k); }
    else if (f.kind === 'line') f.m.material.opacity = 1 - k;
    else if (f.kind === 'bolt') f.m.children.forEach(c => { c.scale.x = c.scale.y = 1 - k * .8; });
    if (k >= 1) {
      fxRoot.remove(f.m);
      if (f.kind === 'spark' || f.kind === 'bolt') { if (f.kind === 'spark') sparkCount--; }
      else f.m.traverse(o => { if (o.material && o.material !== shadowMat) o.material.dispose(); if (o.geometry && f.kind === 'line') o.geometry.dispose(); });
      fx.splice(i, 1);
    }
  }
}
// 傷害數字（DOM）
const nums = [], numLayer = $('nums'), v3 = new T.Vector3();
function num(x, y, z, val, cls = '') {
  if (nums.length > 36) { const o = nums.shift(); o.el.remove(); }
  const el = document.createElement('b'); el.className = cls; el.textContent = typeof val === 'number' ? Math.round(val) : val; numLayer.append(el);
  nums.push({ el, x: x + rnd(-.3, .3), y, z: z + rnd(-.3, .3), t: 0 });
}
function stepNums(dt) {
  const w = innerWidth, h = innerHeight;
  for (let i = nums.length - 1; i >= 0; i--) {
    const n = nums[i]; n.t += dt;
    if (n.t > .75) { n.el.remove(); nums.splice(i, 1); continue; }
    v3.set(n.x, n.y + n.t * 1.4, n.z).project(camera);
    if (v3.z > 1) { n.el.style.opacity = 0; continue; }
    n.el.style.transform = `translate(${(v3.x * .5 + .5) * w}px,${(-v3.y * .5 + .5) * h}px) translate(-50%,-50%) scale(${n.t < .1 ? 1.3 : 1})`;
    n.el.style.opacity = n.t > .5 ? (.75 - n.t) * 4 : 1;
  }
}
let bannerT = 0;
function banner(text, small = '', time = 2.2) { $('banner').innerHTML = text + (small ? `<small>${small}</small>` : ''); $('banner').classList.add('show'); bannerT = time; }

// ───────── 怪物 ─────────
const mobs = [], mobById = new Map();
let mobSeq = 0;
const KINDS = [...Object.keys(C.MOBS), 'crate'];
function spawnMob(kind, x, z, o = {}) {
  const def = C.MOBS[kind], pc = C.pace(S.floor, Math.max(S.t, o.tMin || 0), S.ot, S.n);
  const look = def.model === 'mob' ? createMob(pick(def.files)) : createFurn(pick(def.files));
  const elite = !!o.elite, mini = !!o.mini, boss = !!def.boss;
  let hp = (mini ? C.FLOORS[S.floor].miniHp * pc.hpMul / C.FLOORS[S.floor].hp : def.hp * pc.hpMul * (elite ? C.ELITE.hp : 1));
  if (boss) hp = def.hp * C.FLOORS[S.floor].bossHp * C.overtime(S.ot).hp * C.coop(S.n).boss;
  const size = def.size * (elite ? C.ELITE.size : 1) * (mini ? 1.25 : 1);
  look.root.scale.setScalar(size); look.root.position.set(x, 0, z);
  const sh = blob(def.r * (elite || mini ? 1.5 : 1.15)); sh.position.set(x, .02, z);
  scene.add(shade(look.root), sh);
  const m = { kind, def, look, sh, x, z, y: 0, g: gAt(x, z), vy: 0, kx: 0, kz: 0, hp, max: hp, r: def.r * (elite ? 1.35 : 1) * (mini ? 1.25 : 1), size, speed: def.speed * Math.min(1.3, 1 + S.t / 900) * rnd(.92, 1.08), dmg: def.dmg * pc.dmgMul * (mini ? C.MINI_DMG : elite ? C.ELITE.dmg : 1),
    elite, mini, boss, atk: rnd(.5, 1.5), wind: 0, warn: null, chargeT: 0, cdir: [0, 0], yaw: 0, ph: Math.random() * 6, flash: 0,
    poison: 0, poisonT: 0, poisonDps: 0, burnT: 0, burnDps: 0, chill: 0, frozen: 0, stun: 0, orbitHit: 0, spikeHit: 0, dashHit: -1, crate: false, pattern: 0, patT: 3, phase: 1 };
  if (elite || mini) { m.look.mats[0].emissive?.setHex(0x3a2600); }
  for (const x of m.look.mats) x.transparent = true;
  m.id = o.id ?? ++mobSeq; m.tx = x; m.tz = z;
  mobs.push(m); mobById.set(m.id, m);
  return m;
}
function spawnCrate(x, z, id) {
  const gy = gAt(x, z), g = createCrate(); g.position.set(x, gy, z); scene.add(shade(g));
  const hp = 45 * (1 + S.floor) * C.coop(S.n).hp;
  const m = ({ id: id ?? ++mobSeq, tx: x, tz: z, kind: 'crate', def: { name: '紙箱', xp: 2 }, look: { root: g, mats: [], body: g, lean: g, limbs: [] }, sh: null, x, z, y: 0, g: gy, vy: 0, kx: 0, kz: 0, hp, max: hp, r: .6, size: .8, speed: 0, dmg: 0, crate: true, atk: 0, wind: 0, flash: 0, poison: 0, poisonT: 0, poisonDps: 0, burnT: 0, burnDps: 0, chill: 0, frozen: 0, stun: 0, orbitHit: 0, spikeHit: 0, dashHit: -1, ph: 0, yaw: 0 });
  mobs.push(m); mobById.set(m.id, m); return m;
}
function removeMob(m) {
  scene.remove(m.look.root); if (m.sh) scene.remove(m.sh);
  if (m.warn) { m.warn.t = m.warn.life; m.warn = null; }
  if (!m.crate) m.look.mats.forEach(x => x.dispose());
  const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); mobById.delete(m.id);   // 重複移除時 indexOf=-1，splice(-1) 會誤刪最後一隻、留下不會動也打不到的殘影
}
/** 目前可以活動的 z 範圍：關著的門之間 */
function openRange() {
  let hi = R.z1 - 1.5, lo = R.z0 + 1.5;
  for (const g of world.gates) { if (g.open) continue; if (g.z < P.z || g.z < frontZ()) lo = Math.max(lo, g.z + 1.2); else hi = Math.min(hi, g.z - 1.2); }
  // 隔間門還沒開的房間不生怪（不然怪會堆在門後，一開門整群衝出來）
  const fz = frontZ(); for (const w of world.walls) if (w.z < fz && w.doors.every(d => !d.open)) lo = Math.max(lo, w.z + 1.2);
  return [lo, hi];
}
const frontZ = () => Math.min(...players().map(p => p.z), P.z);   // 走最前面的人（z 越小越前面）
const backZ = () => Math.max(...players().map(p => p.z), P.z);
function free(x, z) { return !world.boxes.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1); }
/** 找一個空位：z 在 [z0, z1] 之間、離玩家至少 minDist */
function freeSpot(minDist = 8, z0, z1) {
  const [lo, hi] = openRange(); z0 = Math.max(lo, z0 ?? lo); z1 = Math.min(hi, z1 ?? hi);
  if (z1 < z0) z1 = Math.min(hi, z0 + 8);   // 前面那段被關著的門擋住：改在門這一側生
  for (let i = 0; i < 30; i++) {
    const x = rnd(-R.hw + 1.5, R.hw - 1.5), z = rnd(Math.min(z0, z1), Math.max(z0, z1));
    if (players().some(p => Math.hypot(x - p.x, z - p.z) < minDist)) continue;
    if (free(x, z)) return [x, z];
  }
  return [0, clamp(P.z - 10, lo, hi)];
}
/** 前方路上的空位（支線道具、紙箱用） */
const aheadSpot = (minDist = 6) => freeSpot(minDist, frontZ() - 28, frontZ() - 8);
function spawnTick(dt) {
  const pc = C.pace(S.floor, S.t, S.ot, S.n), f = C.FLOORS[S.floor], fight = S.stage === 1 || S.stage === 3;
  let rate = pc.perSec * (S.boss ? .4 : fight ? .55 : 1.1);
  if (S.bossDone) rate = 0;
  S.spawnAcc += rate * dt;
  const alive = mobs.filter(m => !m.crate).length;
  while (S.spawnAcc >= 1) {
    S.spawnAcc--;
    if (alive >= pc.alive) { S.spawnAcc = 0; break; }
    const table = { ...f.mobs, ...(pc.late ? f.late : {}) }, total = Object.values(table).reduce((a, b) => a + b, 0);
    let r = Math.random() * total, kind = 'grunt';
    for (const [k, w] of Object.entries(table)) { if ((r -= w) <= 0) { kind = k; break; } }
    let x, z;
    if (fight) {   // 戰區：從兩側的門冒出來
      const [a, b] = S.stage === 1 ? R.mini : R.boss, ds = world.doors.filter(d => d[1] <= a && d[1] >= b), d = ds.length ? pick(ds) : [rnd(-8, 8), (a + b) / 2];
      x = d[0] + rnd(-1, 1); z = d[1] + rnd(-1.5, 1.5);
    } else {   // 道路：大多在某位玩家前方，少數從後面追上來
      const p = pick(players().length ? players() : [ME]), behind = Math.random() < .18;
      [x, z] = behind ? freeSpot(9, p.z + 10, p.z + 16) : freeSpot(9, p.z - R.ahead[1], p.z - R.ahead[0]);
      const loft = C.MOBS[kind].ai === 'range' && Math.random() < .55 && world.decks.find(d => d.h > C.LOFT && (d.z0 + d.z1) / 2 < p.z - 4 && (d.z0 + d.z1) / 2 > p.z - 32 && d.z0 > openRange()[0]);
      if (loft) { x = rnd(loft.x0 + 1, loft.x1 - 1); z = rnd(loft.z0 + 1, loft.z1 - 1); }   // 遠程怪從閣樓上往下打
    }
    spawnMob(kind, x, z, { elite: Math.random() < pc.eliteChance });
  }
  // 被甩在後面太遠的小怪回收（菁英、小魔王、魔王不回收）
  const tail = backZ() + R.despawn;
  for (const m of mobs.slice()) if (!m.crate && !m.boss && !m.mini && !m.elite && m.z > tail) removeMob(m);
}

// ───────── 子彈 ─────────
const bullets = [], shots = [];
const boltGeo = new T.BoxGeometry(.13, .13, .8), bulletMats = new Map();
const bulletMat = c => { if (!bulletMats.has(c)) bulletMats.set(c, glow(c)); return bulletMats.get(c); };
const rocketGeo = new T.SphereGeometry(.2, 10, 8);
const beamMesh = new T.Mesh(new T.CylinderGeometry(.07, .07, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), glow(0xff4fd8, { transparent: true, opacity: .85, depthWrite: false }));
beamMesh.visible = false; scene.add(beamMesh);
const beamCore = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), glow(0xffffff));
beamMesh.add(beamCore);
// 槍的特效隨等級變強（2026-12-13 使用者要求）：0 普通 → 1 變大＋光尾 → 2 槍口火花更亮 → 3 子彈帶電、命中放電 → 4 進化：電弧連鎖
function gunTier() { if (!S) return 0; const L = S.up.lv; return Math.min(4, Math.floor(((L.dmg || 0) + (L.rate || 0) + (L.multi || 0) * 1.5) / 3) + (S.up.evolved ? 1 : 0)); }
const tailGeo = new T.BoxGeometry(.1, .1, 1.8).translate(0, 0, -.95), tailMats = new Map();
const tailMat = (c, t) => { const k = c + ':' + t; if (!tailMats.has(k)) { const m = basic(c, { transparent: true, opacity: .16 + .07 * t, depthWrite: false, blending: T.AdditiveBlending }); if (GFX !== 'low') m.color.multiplyScalar(1.4); tailMats.set(k, m); } return tailMats.get(k); };
const arcGeos = [0, 1, 2].map(() => { const pts = []; for (let i = 0; i <= 6; i++) pts.push(new T.Vector3(rnd(-.22, .22), rnd(-.22, .22), -i * .22)); return new T.BufferGeometry().setFromPoints(pts); });
const arcMat = new T.LineBasicMaterial({ color: 0xbfefff, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
let zapBudget = 0;
function zap(x, y, z, color, n = 3) {   // 命中放電：幾道短電弧往外炸
  if (zapBudget > 10) return; zapBudget++;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = rnd(.6, 1.3); bolt([x, y, z], [x + Math.cos(a) * r, y + rnd(-.3, .7), z + Math.sin(a) * r], i ? color : 0xffffff); }
}
function fireBullet(from, dir, w, o) {
  const kind = w.kind === 'rocket' ? 'rocket' : 'bolt', t = o.tier ?? 0;
  const m = new T.Mesh(kind === 'rocket' ? rocketGeo : boltGeo, bulletMat(o.color ?? w.color));
  m.position.set(...from); m.lookAt(from[0] + dir[0], from[1] + dir[1], from[2] + dir[2]); scene.add(m);
  if (t) {
    m.scale.set(1 + .22 * t, 1 + .22 * t, 1 + .3 * t);
    if (GFX !== 'low' || t >= 3) m.add(new T.Mesh(tailGeo, tailMat(o.color ?? w.color, t)));
    if (t >= 3) { const a = new T.Line(arcGeos[(Math.random() * 3) | 0], arcMat); a.userData.arc = true; m.add(a); }
  }
  bullets.push({ tier: t, m, x: from[0], y: from[1], z: from[2], d: dir, speed: w.speed, life: w.range / w.speed, dmg: o.dmg, pierce: o.pierce ?? 1, hit: new Set(), splash: w.splash ? w.splash * (o.splashMul || 1) : 0, homing: w.homing || 0, knock: w.knock || 0, elem: o.elem !== false, src: o.src || 'main', fake: !!o.fake });
}
const enemyShotGeo = new T.IcosahedronGeometry(.22, 0), enemyShotMat = basic(0xffffff), spikeMat = basic(0x8fe08a), shotInk = basic(0x0b0807, { side: T.BackSide });
function enemyShot(x, y, z, dx, dz, speed, dmg, spike = false) {
  const m = new T.Mesh(enemyShotGeo, spike ? spikeMat : enemyShotMat), ink = new T.Mesh(enemyShotGeo, shotInk); ink.scale.setScalar(1.25); m.add(ink);
  m.position.set(x, y, z); scene.add(m);
  const l = Math.hypot(dx, dz) || 1;
  shots.push({ m, x, y, z, vx: dx / l * speed, vz: dz / l * speed, life: 4, dmg });
  if (NET?.host) NET.ev({ k: 's', x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), sp: speed, d: Math.round(dmg), sk: spike ? 1 : 0 });
}

// 瞄準：從胸口沿著鏡頭俯仰的方向射出（俯仰 0 是水平），準心標在這條線前方 14 公尺（碰到地板或天花板就停在那裡）
const ray = new T.Raycaster(), tmp = new T.Vector3(), gunTip = new T.Vector3(), farPt = new T.Vector3(), crossNdc = new T.Vector2();
function aimRay() {
  const e = aimElev(P.pitch), c = Math.cos(e);
  return { o: [P.x, P.y + P.g + .95, P.z], d: [Math.sin(P.yaw) * c, Math.sin(e), Math.cos(P.yaw) * c] };
}
function aimReach(a, far) {   // 沿瞄準線最多走 far 公尺，碰到地板／天花板就停
  let t = far;
  if (a.d[1] < -1e-3) t = Math.min(t, (a.o[1] - .05) / -a.d[1]);
  if (a.d[1] > 1e-3 && Number.isFinite(world.ceil)) t = Math.min(t, (world.ceil + .5 - a.o[1]) / a.d[1]);
  return Math.max(.5, t);
}
function aimPoint(range) {
  const a = aimRay(), fx = a.d[0], fz = a.d[2], k = aimReach(a, 14);
  farPt.set(a.o[0] + a.d[0] * k, a.o[1] + a.d[1] * k, a.o[2] + a.d[2] * k);
  tmp.copy(farPt).project(camera); crossNdc.set(tmp.x, tmp.y);
  const o = camera.position, d = farPt.clone().sub(o).normalize();
  let best = null, bestScore = Infinity;
  for (const m of mobs) {
    const dist = Math.hypot(m.x - P.x, m.z - P.z); if (dist > range + m.r) continue;
    const cy = (m.g || 0) + (m.crate ? .4 : m.size * .45);
    tmp.set(m.x, cy, m.z);
    const rel = tmp.clone().sub(o), t = rel.dot(d); if (t < 0) continue;
    const off = rel.addScaledVector(d, -t).length();
    if (off < m.r + .45 && t < bestScore && !blocked(P.x, P.z, m.x, m.z, world.boxes)) { bestScore = t; best = { m, p: [m.x, cy, m.z] }; }
  }
  if (best) return best;
  // 自動瞄準：手機、自動射擊、大絕「鎖頭」時，準心附近的怪
  const lock = S.buffs.lock > 0, lim = lock ? 9 : TOUCH ? .32 : S.auto ? .24 : 0;
  if (lim) {
    let score = Infinity;
    for (const m of mobs) {
      const dist = Math.hypot(m.x - P.x, m.z - P.z); if (dist > range) continue;
      const cy = (m.g || 0) + (m.crate ? .4 : m.size * .45);
      tmp.set(m.x, cy, m.z).project(camera);
      if (tmp.z > 1 || (!lock && (Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > 1))) continue;
      const sc = lock ? dist : Math.hypot((tmp.x - crossNdc.x) * camera.aspect, tmp.y - crossNdc.y) + dist * .004;
      if ((lock || sc < lim) && sc < score && !blocked(P.x, P.z, m.x, m.z, world.boxes)) { score = sc; best = { m, p: [m.x, cy, m.z] }; }
    }
    if (best) return best;
  }
  const r = aimReach(a, range);
  return { m: null, p: [a.o[0] + fx * r, a.o[1] + a.d[1] * r, a.o[2] + fz * r] };
}
function placeCross() {
  const el = $('cross'); el.style.left = (crossNdc.x * .5 + .5) * 100 + '%'; el.style.top = (-crossNdc.y * .5 + .5) * 100 + '%';
}
function muzzle(g) { const mz = g.userData.muzzles?.[0] || [0, 0, -.5]; gunTip.set(mz[0], mz[1], mz[2]); g.localToWorld(gunTip); return [gunTip.x, gunTip.y, gunTip.z]; }
function shootMain(dt) {
  P.fireCd -= dt;
  const w = C.WEAPONS[S.weapon], aim = aimPoint(w.range);
  $('cross').classList.toggle('on', !!aim.m); placeCross();
  const want = mouseDown || ((S.auto || TOUCH) && aim.m);
  if (w.kind === 'beam') { beamMesh.visible = false; }
  if (!want || P.spinT > 0) return;
  if (P.fireCd > 0) return;
  P.fireCd = 1 / ST.rate; P.kick = 1;
  const from = muzzle(avatar.gun), dir = norm3(aim.p[0] - from[0], aim.p[1] - from[1], aim.p[2] - from[2]);
  const tier = gunTier();
  sfx.shot(S.weapon); gfx.muzzle(from[0], from[1], from[2], w.color, 1 + tier * .6);
  if (tier >= 2 && Math.random() < .5) sparks(from[0], from[1], from[2], tier >= 3 ? 0x9fe8ff : w.color, tier - 1, 3);
  if (w.kind === 'beam') return beamFire(from, dir, w, ST.dmg * (1 + .2 * ST.multi), 'main', tier);
  const n = 1 + ST.multi, spread = w.kind === 'shotgun' ? 0 : .07;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * spread;
    if (w.kind === 'shotgun') {
      for (let k = 0; k < w.pellets + ST.multi * 2; k++) fireBullet(from, rotY(dir, rnd(-w.cone, w.cone) / 2 + off, rnd(-.06, .06)), w, { dmg: ST.dmg, pierce: 1 + (S.up.lv.pierce || 0), tier: Math.min(tier, k < 3 ? 4 : 1) });
    } else fireBullet(from, rotY(dir, off + rnd(-1, 1) * (w.spread || 0), rnd(-1, 1) * (w.spread || 0) * .5), w, { dmg: ST.dmg, pierce: ST.pierce, color: S.up.evolved ? 0xffe066 : undefined, tier });
  }
}
function beamFire(from, dir, w, dmg, src, tier = 0) {
  const len = w.range, bw = 1 + tier * .45 + (tier >= 3 ? Math.random() * .5 : 0);
  beamMesh.visible = true; beamMesh.position.set(...from); beamMesh.scale.set(bw, bw, len);
  beamCore.material.color.setHex(tier >= 3 && Math.random() < .5 ? 0xbfefff : 0xffffff);
  if (tier >= 3 && Math.random() < .25) { const k = rnd(.2, .9) * len; bolt([from[0] + dir[0] * k, from[1] + dir[1] * k, from[2] + dir[2] * k], [from[0] + dir[0] * k + rnd(-.8, .8), from[1] + rnd(-.4, .6), from[2] + dir[2] * k + rnd(-.8, .8)], 0x9fe8ff); } beamMesh.lookAt(from[0] + dir[0], from[1] + dir[1], from[2] + dir[2]);
  for (const m of mobs.slice()) {
    const dx = m.x - from[0], dz = m.z - from[2], t = dx * dir[0] + dz * dir[2], hl = Math.hypot(dir[0], dir[2]) || 1;
    if (t < 0 || t / hl > len) continue;
    const ox = dx - dir[0] * t / (hl * hl), oz = dz - dir[2] * t / (hl * hl);
    if (Math.hypot(ox, oz) < m.r + .4) hit(m, dmg, { src, elem: true });
  }
}
const norm3 = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function rotY(d, a, up = 0) { const c = Math.cos(a), s = Math.sin(a); return norm3(d[0] * c + d[2] * s, d[1] + up, -d[0] * s + d[2] * c); }

function stepBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (b.homing) {   // 滑鼠雙槍：往附近的怪偏
      let best = null, bd = 9;
      for (const m of mobs) { const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < bd && !b.hit.has(m)) { bd = d; best = m; } }
      if (best) { const want = norm3(best.x - b.x, best.size * .45 - b.y, best.z - b.z), k = Math.min(1, b.homing * dt); b.d = norm3(b.d[0] + (want[0] - b.d[0]) * k, b.d[1] + (want[1] - b.d[1]) * k, b.d[2] + (want[2] - b.d[2]) * k); }
    }
    const px = b.x, pz = b.z, step = b.speed * dt;
    b.x += b.d[0] * step; b.y += b.d[1] * step; b.z += b.d[2] * step; b.life -= dt;
    if (b.tier >= 3) b.m.children.forEach(c => { if (c.userData.arc) c.rotation.z += dt * 30; });
    b.m.position.set(b.x, b.y, b.z); if (b.homing) b.m.lookAt(b.x + b.d[0], b.y + b.d[1], b.z + b.d[2]);
    let dead = b.life <= 0 || b.y < .02 || b.y > (world.ceil ?? Infinity) + .6 || outside(b.x, b.z);
    if (!dead && blocked(px, pz, b.x, b.z, world.boxes)) dead = true;
    if (!dead && !b.fake) for (const m of mobs) {
      if (b.hit.has(m)) continue;
      const top = (m.g || 0) + (m.crate ? 1 : m.size * 1.05 + .3); if (b.y > top + .2 || b.y < (m.g || 0) - .3) continue;
      if (segDist(px, pz, b.x, b.z, m.x, m.z) < m.r + .18) {
        b.hit.add(m);
        if (b.splash) { explode(b.x, b.z, b.splash, b.dmg, b.src); dead = true; break; }
        if (b.knock && !m.boss) { const l = Math.hypot(b.d[0], b.d[2]) || 1; m.kx += b.d[0] / l * b.knock; m.kz += b.d[2] / l * b.knock; }
        hit(m, b.dmg, { src: b.src, elem: b.elem });
        if (b.tier >= 3 && !b.fake) { zap(b.x, b.y, b.z, 0x9fe8ff, b.tier); if (b.tier >= 4 && mobs.includes(m) && Math.random() < .35) { const n2 = mobs.find(x => x !== m && !x.crate && Math.hypot(x.x - m.x, x.z - m.z) < 5); if (n2) { bolt([m.x, m.size * .5 + (m.g || 0), m.z], [n2.x, n2.size * .5 + (n2.g || 0), n2.z], 0xffe066); hit(n2, b.dmg * .3, { src: 'chain', elem: false }); } } }
        else if (b.tier >= 3 && b.fake) zap(b.x, b.y, b.z, 0x9fe8ff, 2);
        if (--b.pierce <= 0) { dead = true; break; }
      }
    }
    if (dead) { if (b.splash && !b.fake && b.hit.size === 0 && b.life > -1) explode(b.x, b.z, b.splash, b.dmg, b.src); scene.remove(b.m); bullets.splice(i, 1); }
  }
}
function segDist(ax, az, bx, bz, px, pz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = clamp(t, 0, 1); return Math.hypot(ax + dx * t - px, az + dz * t - pz); }
function explode(x, z, r, dmg, src = 'main', o = {}) {
  ring(x, z, r, o.color ?? 0xffb14a, .4); sparks(x, .5, z, o.color ?? 0xffb14a, 10, 7); sfx.boom(); gfx.blast(x, z, o.color ?? 0xff9a50, Math.min(1.5, r / 3));
  for (const m of mobs.slice()) { const d = Math.hypot(m.x - x, m.z - z); if (d < r + m.r) { hit(m, dmg * (d < r * .5 ? 1 : .7), { src, elem: o.elem ?? true }); if (o.stun) stunMob(m, o.stun); if (o.push && !m.boss) { const l = d || 1; m.kx += (m.x - x) / l * o.push; m.kz += (m.z - z) / l * o.push; } } }
}

// ───────── 傷害與元素 ─────────
function stunMob(m, t) { if (!mobs.includes(m)) return; m.stun = Math.max(m.stun, m.boss ? t * .4 : t); if (NET && !NET.host) NET.hit(m.id, 0, 0, t); }
function hit(m, dmg, o = {}) {
  if (!mobs.includes(m)) return;
  let crit = false;
  if (o.src !== 'dot' && o.src !== 'remote' && Math.random() < ST.crit) { dmg *= 2; crit = true; }
  if (o.src !== 'remote') { if (P.g > C.LOFT - .05 && !m.crate) dmg *= C.HIGH_GROUND; S.st.dmg += Math.min(dmg, Math.max(0, m.hp)); }   // 站在閣樓上：居高臨下加傷害
  if (NET && !NET.host) {   // 隊友端：傷害送給房主結算，自己先顯示數字
    if (m.frozen > 0) dmg *= 1.25;
    NET.hit(m.id, dmg, o.elem && !m.crate ? 1 : 0, 0);
    m.hp = Math.max(1, m.hp - dmg); m.flash = .08;
    if (o.src !== 'dot') { num(m.x, (m.crate ? .8 : m.size) + .3, m.z, dmg, crit ? 'crit' : ''); sfx.hit(); }
    if (o.elem && !m.crate && S.up.lv.shock && o.src !== 'chain' && Math.random() < .12 + .06 * S.up.lv.shock) {
      const near = mobs.filter(x => x !== m && !x.crate && Math.hypot(x.x - m.x, x.z - m.z) < 6).slice(0, 2 + Math.floor(S.up.lv.shock / 2));
      let from = [m.x, m.size * .5, m.z]; for (const x of near) { const to = [x.x, x.size * .5, x.z]; bolt(from, to); from = to; hit(x, dmg * .6, { src: 'chain', elem: false }); }
    }
    return;
  }
  if (m.frozen > 0) dmg *= 1.25;
  m.lastBy = o.src === 'remote' ? o.by : (NET ? coop.id : -1);
  m.hp -= dmg; m.flash = .08;
  if (o.src !== 'dot') { num(m.x, (m.crate ? .8 : m.size) + .3, m.z, dmg, crit ? 'crit' : ''); sfx.hit(); }
  else { m.dotAcc = (m.dotAcc || 0) + dmg; if (S.real > (m.dotAt || 0)) { m.dotAt = S.real + .45; num(m.x, m.size + .2, m.z, m.dotAcc, 'dot'); m.dotAcc = 0; } }
  const L = o.el || S.up.lv, base = o.bd || ST.dmg;   // 隊友打的：用隊友的元素等級與武器傷害
  if (o.elem && !m.crate) {
    if (L.poison) { m.poison = Math.min(5, m.poison + 1); m.poisonT = 3; m.poisonDps = Math.max(m.poisonDps, base * .15 * L.poison); }
    if (L.fire && Math.random() < .15 + .07 * L.fire) { m.burnT = 2.5; m.burnDps = Math.max(m.burnDps, base * .35 * L.fire); }
    if (L.ice) { m.chill += .07 * L.ice; if (m.chill >= 1) { m.chill = 0; m.frozen = m.boss ? .6 : 1.6; sparks(m.x, m.size * .5, m.z, 0x9fe8ff, 6, 3); } }
    if (L.shock && o.src !== 'chain' && o.src !== 'remote' && Math.random() < .12 + .06 * L.shock) {
      const n = 2 + Math.floor(L.shock / 2), near = mobs.filter(x => x !== m && !x.crate && Math.hypot(x.x - m.x, x.z - m.z) < 6).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z)).slice(0, n);
      let from = [m.x, m.size * .5, m.z];
      for (const x of near) { const to = [x.x, x.size * .5, x.z]; bolt(from, to); from = to; hit(x, dmg * .6, { src: 'chain', elem: false }); }
    }
  }
  if (m.hp <= 0) kill(m);
}
function personalKill() {
  S.st.kills++;
  if (P.dead) return;
  if (advanceChain(S.chain, S.real)) {
    P.dashCd = 0;
    P.ult = Math.min(C.PLAYER.ultMax, P.ult + C.PLAYER.ultMax * .05);
  }
}

function drawChain() {
  const box = $('chain'), c = S.chain, left = c.until - S.real;
  box.hidden = left <= 0 || P.dead;
  if (box.hidden) return;
  if (box.dataset.count !== String(c.count)) {
    box.dataset.count = c.count;
    box.querySelector('strong').textContent = c.count + ' 連擊';
    box.classList.toggle('bonus', c.count % 5 === 0);
    box.querySelector('span').textContent = c.count % 5 ? '再 ' + (5 - c.count % 5) + ' 擊回充' : '衝刺就緒 ・ 大絕 +5%';
  }
  box.querySelector('i').style.transform = 'scaleX(' + left / WINDOW + ')';
}

function kill(m) {
  if (!mobs.includes(m)) return;
  const xp = m.def.xp * (m.elite ? C.ELITE.xp : 1) * (m.mini ? 3 : 1);
  if (NET?.host) NET.ev({ k: 'k', id: m.id, x: +m.x.toFixed(1), z: +m.z.toFixed(1), xp, by: m.lastBy ?? -1, ...(m.crate ? { c: 1 } : {}) });
  if (!m.crate && (!NET || (NET.host ? m.lastBy === coop.id : m.killBy === coop.id))) personalKill();
  dropOrbs(m.x, m.z, xp);
  sparks(m.x, m.size * .5, m.z, m.boss ? 0xffd166 : 0xffffff, m.boss ? 30 : 7, m.boss ? 9 : 5);
  if (m.burnT > 0 && !m.crate) for (const x of mobs) if (x !== m && Math.hypot(x.x - m.x, x.z - m.z) < 2.6) { x.burnT = 2.5; x.burnDps = Math.max(x.burnDps, m.burnDps * .8); }
  if (m.crate) { if (m.id >= ROADCRATE) dropPack(m); else if (!NET || NET.host) questProgress('crates'); removeMob(m); return; }
  sfx.kill();
  S.kills++; P.ult = Math.min(C.PLAYER.ultMax, P.ult + C.PLAYER.ultPerKill * (m.elite ? 5 : 1) * (m.boss ? 0 : 1));
  if (m.elite) S.elites++;
  if (m.mini) { S.minis++; banner('小魔王倒下了！', '掉了一大堆經驗', 2); }
  if (m.boss) bossDown();
  removeMob(m);
}

// ───────── 光球（經驗）─────────
const ORB_MAX = 700, orbGeo = new T.OctahedronGeometry(.17), orbMesh = new T.InstancedMesh(orbGeo, glow(0x5fe08a), ORB_MAX);
orbMesh.count = 0; orbMesh.frustumCulled = false; scene.add(orbMesh);
const bigOrbMesh = new T.InstancedMesh(new T.OctahedronGeometry(.3), glow(0xffd166), 80); bigOrbMesh.count = 0; bigOrbMesh.frustumCulled = false; scene.add(bigOrbMesh);
const orbs = [], mtx = new T.Matrix4(), q4 = new T.Quaternion(), s4 = new T.Vector3(1, 1, 1);
function dropOrbs(x, z, xp) {
  let left = xp;
  while (left > 0) {
    const big = left >= 10, v = big ? 10 : Math.min(left, left >= 3 ? 3 : 1);
    left -= v;
    if (orbs.length >= ORB_MAX) { const o = orbs[Math.random() * orbs.length | 0]; o.v += v; continue; }
    const a = Math.random() * 6.283, r = xp > 3 ? rnd(.3, 2) : rnd(0, .5);
    orbs.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: .4, v, big, chase: false, sp: 0, ph: Math.random() * 6 });
  }
}
// ───────── 沿路紙箱與小補包 ─────────
// 道路段兩側擺著紙箱，打破有一半機會掉小補包（回 12% 血）。紙箱每層數量固定，不會無限回血。
// 紙箱 id 從 ROADCRATE 起算，房主和隊友用 id 決定掉不掉，每個人各撿各的。
const ROADCRATE = 900000, packs = [];
const packGeo = new T.BoxGeometry(.42, .3, .42), crossA = new T.BoxGeometry(.3, .32, .09), crossB = new T.BoxGeometry(.09, .32, .3);
function placeRoadCrates() {
  if (NET && !NET.host) return;
  let i = 0;
  for (const [a, b] of [[R.start - 10, R.mini[0] + 4], [R.mini[1] - 4, R.boss[0] + 4]]) for (let z = a; z > b; z -= 9, i++) {
    const side = i % 2 ? 1 : -1;
    for (let k = 0; k < 6; k++) { const x = side * (R.hw - 1.4 - k * 1.1), zz = z - k * .7; if (free(x, zz) && !world.walls.some(w => Math.abs(zz - w.z) < 2.2)) { spawnCrate(x, zz, ROADCRATE + S.floor * 1000 + i); break; } }
  }
  // 平台與閣樓上的補給箱：一定掉補包，還多一把經驗（爬上去才拿得到）
  world.decks.forEach((d, j) => spawnCrate((d.x0 + d.x1) / 2 + (d.x0 < 0 ? -.6 : .6), (d.z0 + d.z1) / 2, ROADCRATE + S.floor * 1000 + 500 + j));
}
function dropPack(m) {
  const supply = m.id % 1000 >= 500;
  if (supply) { dropOrbs(m.x, m.z, 6 + S.floor * 3); banner('補給箱', '高處的補給：補包＋一把經驗', 1.4); }
  if (!supply && ((m.id * 37) % 100) >= 70) return;
  const g = new T.Group(); g.add(new T.Mesh(packGeo, basic(0xffffff)), new T.Mesh(crossA, glow(0xff3d6e)), new T.Mesh(crossB, glow(0xff3d6e)));
  g.position.set(m.x, .35 + gAt(m.x, m.z), m.z); scene.add(g); packs.push({ g, x: m.x, z: m.z, t: 0 });
}
function stepPacks(dt) {
  for (let i = packs.length - 1; i >= 0; i--) {
    const k = packs[i]; k.t += dt; k.g.rotation.y += dt * 2; k.g.position.y = .35 + Math.sin(k.t * 3) * .08 + gAt(k.x, k.z);
    if (!P.dead && Math.hypot(k.x - P.x, k.z - P.z) < 1.3) {
      scene.remove(k.g); packs.splice(i, 1);
      const before = P.hp; P.hp = Math.min(P.max, P.hp + P.max * .18); S.st.heal += P.hp - before; num(P.x, 1.8, P.z, '+' + Math.round(P.hp - before), 'dot'); sfx.orb();
    }
  }
}
function stepOrbs(dt) {
  let n = 0, nb = 0; const t = S.real;
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i], dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz);
    if (!o.chase && d < ST.magnet) o.chase = true;
    if (o.chase) { o.sp = Math.min(22, o.sp + 40 * dt); const k = Math.min(d, o.sp * dt) / (d || 1); o.x += dx * k; o.z += dz * k; }
    if (d < .7) { gainXp(o.v); orbs.splice(i, 1); sfx.orb(); continue; }
  }
  for (const o of orbs) {
    const y = .35 + Math.sin(t * 3 + o.ph) * .1 + (o.chase ? P.g : gAt(o.x, o.z));
    q4.setFromAxisAngle(T.Object3D.DEFAULT_UP, t * 2 + o.ph); mtx.compose(tmp.set(o.x, y, o.z), q4, s4);
    if (o.big && nb < 80) bigOrbMesh.setMatrixAt(nb++, mtx); else if (n < ORB_MAX) orbMesh.setMatrixAt(n++, mtx);
  }
  orbMesh.count = n; bigOrbMesh.count = nb; orbMesh.instanceMatrix.needsUpdate = true; bigOrbMesh.instanceMatrix.needsUpdate = true;
}
let xpBlink = 0;
function gainXp(v) {
  S.xp += v * ST.xpMul; xpBlink = .1;
  while (S.xp >= C.xpNeed(S.lv)) { S.xp -= C.xpNeed(S.lv); S.lv++; S.pending++; }
}

// ───────── 升級 ─────────
let offer = null;
function openLevelUp() {
  S.mode = 'levelup'; keys.clear(); mouseDown = false;
  if (document.pointerLockElement) document.exitPointerLock();
  offer = roll(); bannerT = 0; $('banner').classList.remove('show');
  if (S.coop) S.choosing = 8;   // 多人時世界不會停：選卡期間無敵，最多 8 秒
  $('luCoop').hidden = !S.coop; if (S.coop) $('luCoop').textContent = '多人模式：選卡期間無敵、不會被打，8 秒內沒選會自動選第一張';
  sfx.levelup();
  ui.levelUp(offer, S.up, S.lv, S.rerolls);
}
const roll = () => C.rollUpgrades(S.up, Math.random, S.perks.includes('lucky') ? 4 : 3);
function reroll() { if (S.rerolls <= 0) return; S.rerolls--; offer = roll(); ui.levelUp(offer, S.up, S.lv, S.rerolls); }
function pickUpgrade(id) {
  if (!S || S.mode !== 'levelup') return;
  S.pending--;
  if (id === 'heal') P.hp = Math.min(P.max, P.hp + P.max * .3);
  else if (id.startsWith('side:')) { const w = id.slice(5); S.up.sides[w] = (S.up.sides[w] || 0) + 1; addSideGun(w); }
  else {
    S.up.lv[id] = (S.up.lv[id] || 0) + 1;
    if (id === 'hp') { const old = P.max; ST = stats(); P.max = ST.max; P.hp = Math.min(P.max, P.hp + (P.max - old) + P.max * .2); }
    if (id === 'spikes') avatar.chair.spikes.visible = true;
    if (id === 'orbit') buildOrbit();
    if (id === 'drone') buildDrones();
  }
  if (C.canEvolve(S.up)) { S.up.evolved = true; setMainGun(S.weapon, 3); banner(C.WEAPONS[S.weapon].name + ' 進化！', '傷害 ×1.6、多一發、射速再提高', 3); sfx.clear(); }
  ST = stats(); P.max = ST.max; P.hp = Math.min(P.hp, P.max);
  if (S.pending > 0) { offer = roll(); ui.levelUp(offer, S.up, S.lv, S.rerolls); }
  else { ui.closeLevelUp(); S.mode = 'play'; S.choosing = 0; }
}

// ───────── 環繞物：訂書針、無人機、砲台 ─────────
let staples = [], drones = [], turrets = [];
function buildOrbit() { staples.forEach(s => scene.remove(s)); staples = []; for (let i = 0; i < (S.up.lv.orbit || 0) + 1; i++) { const s = createStaple(); scene.add(s); staples.push(s); } }
function buildDrones() { drones.forEach(d => scene.remove(d.m)); drones = []; const n = (S.up.lv.drone || 0) >= 3 ? 2 : 1; for (let i = 0; i < n; i++) { const m = createDrone(); scene.add(m); drones.push({ m, cd: i * .25, x: P.x, z: P.z }); } }
function placeTurret(x, z, life, mul = 1) { const m = createTurret(); m.position.set(x, 0, z); scene.add(shade(m)); turrets.push({ m, x, z, life, cd: 0, mul }); ring(x, z, 1.4, 0x6fb2ff, .4); }
function nearest(x, z, range) { let best = null, bd = range; for (const m of mobs) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd && !blocked(x, z, m.x, m.z, world.boxes)) { bd = d; best = m; } } return best; }
function stepHelpers(dt) {
  const L = S.up.lv;
  if (L.orbit) {
    const n = staples.length, r = 2.4, sp = 3.2;
    staples.forEach((s, i) => { const a = S.real * sp + i / n * 6.283; s.position.set(P.x + Math.cos(a) * r, .7 + P.y + P.g, P.z + Math.sin(a) * r); s.rotation.y = -a; });
    for (const m of mobs) {
      if (m.orbitHit > S.real) continue;
      for (const s of staples) if (Math.hypot(m.x - s.position.x, m.z - s.position.z) < m.r + .45) { hit(m, 16 * Math.sqrt(L.orbit) * ST.power, { src: 'orbit', elem: false }); m.orbitHit = S.real + .35; break; }
    }
  }
  if (L.drone) drones.forEach((d, i) => {
    const a = S.real * 1.3 + i * 3.14, tx = P.x + Math.cos(a) * 1.4, tz = P.z + Math.sin(a) * 1.4;
    d.x += (tx - d.x) * Math.min(1, dt * 5); d.z += (tz - d.z) * Math.min(1, dt * 5);
    d.m.position.set(d.x, 2.3 + P.y + P.g + Math.sin(S.real * 4 + i) * .1, d.z);
    d.cd -= dt;
    const tgt = nearest(d.x, d.z, 15);
    if (tgt) { d.m.rotation.y = Math.atan2(tgt.x - d.x, tgt.z - d.z); if (d.cd <= 0) { d.cd = .55 - .05 * L.drone; const from = [d.x, d.m.position.y - .1, d.z]; fireBullet(from, norm3(tgt.x - d.x, tgt.size * .45 - from[1], tgt.z - d.z), { speed: 50, range: 18 }, { dmg: 9 * (1 + .35 * L.drone) * ST.power, color: 0x5fe08a, src: 'drone' }); } }
  });
  if (L.turret) { S.turretT -= dt; if (S.turretT <= 0) { S.turretT = Math.max(5, 12 - L.turret * 1.5); placeTurret(P.x + rnd(-1.5, 1.5), P.z + rnd(-1.5, 1.5), 9, 1); } }
  for (let i = turrets.length - 1; i >= 0; i--) {
    const t = turrets[i]; t.life -= dt; t.cd -= dt;
    if (t.life <= 0) { scene.remove(t.m); turrets.splice(i, 1); continue; }
    const tgt = nearest(t.x, t.z, 17);
    if (tgt) { t.m.rotation.y = Math.atan2(tgt.x - t.x, tgt.z - t.z); if (t.cd <= 0) { t.cd = .25; const from = [t.x, .86, t.z]; fireBullet(from, norm3(tgt.x - t.x, tgt.size * .45 - .86, tgt.z - t.z), { speed: 45, range: 18 }, { dmg: 8 * (1 + .3 * (L.turret || 0)) * ST.power * ST.turret * t.mul, color: 0x6fb2ff, src: 'turret' }); } }
  }
  // 副武器：自動打最近的怪
  for (const [id, lv] of Object.entries(S.up.sides)) {
    const w = C.WEAPONS[id], g = avatar.sides[id]; if (!g) continue;
    g.userData.cd = (g.userData.cd || 0) - dt;
    const tgt = nearest(P.x, P.z, w.range * .9); if (!tgt) continue;
    const wp = new T.Vector3(); g.getWorldPosition(wp);
    const want = Math.atan2(tgt.x - wp.x, tgt.z - wp.z) - avatar.chair.top.rotation.y - avatar.group.rotation.y;
    g.rotation.y = want + Math.PI;
    if (g.userData.cd > 0) continue;
    g.userData.cd = 1 / (w.rate * .8);
    const dmg = w.dmg * C.SIDE_MUL * (1 + C.SIDE_LV * (lv - 1)) * ST.power, from = muzzle(g), dir = norm3(tgt.x - from[0], tgt.size * .45 - from[1], tgt.z - from[2]);
    if (w.kind === 'beam') { for (const m of mobs.slice()) if (segDist(from[0], from[2], from[0] + dir[0] * w.range, from[2] + dir[2] * w.range, m.x, m.z) < m.r + .3) hit(m, dmg, { src: 'side', elem: true }); bolt(from, [from[0] + dir[0] * w.range * .8, from[1], from[2] + dir[2] * w.range * .8], w.color); continue; }
    if (w.kind === 'shotgun') { for (let k = 0; k < w.pellets; k++) fireBullet(from, rotY(dir, rnd(-w.cone, w.cone) / 2), w, { dmg, src: 'side' }); continue; }
    fireBullet(from, dir, w, { dmg, pierce: w.pierce || 1, src: 'side' });
  }
  // 尖刺椅背：碰到就痛
  if (L.spikes) for (const m of mobs) { if (m.spikeHit > S.real) continue; if (Math.hypot(m.x - P.x, m.z - P.z) < m.r + C.PLAYER.radius + .3) { hit(m, 25 * L.spikes * ST.power * .5, { src: 'spike', elem: false }); m.spikeHit = S.real + .5; } }
  // 公文夾護盾
  if (L.shield) { S.shieldT -= dt; if (S.shieldT <= 0) { S.shieldT = 12 - L.shield; P.shield = Math.min(P.max * .6, P.shield + (10 + 6 * L.shield) * (1 + S.floor * .5)); } }
}

// ───────── 椅子動作 ─────────
function jump() { if (P.onGround && P.rocketT <= 0) { P.vy = C.PLAYER.jump; P.onGround = false; sfx.jump(); } }
function dash() {
  if (P.dashCd > 0 || P.rocketT > 0) return;
  let mx = 0, mz = 0; const inp = moveInput(); mx = inp[0]; mz = inp[1];
  if (!mx && !mz) { mx = Math.sin(P.yaw); mz = Math.cos(P.yaw); }
  const l = Math.hypot(mx, mz); P.vx = mx / l * C.PLAYER.dash; P.vz = mz / l * C.PLAYER.dash;
  P.dashT = C.PLAYER.dashTime; P.iframe = Math.max(P.iframe, C.PLAYER.iframe); P.dashCd = ST.dashCd; P.dashId = (P.dashId || 0) + 1;
  ring(P.x, P.z, 1.2, 0xffffff, .3); sfx.dash();
}
function chairSkill() {
  if (P.skillCd > 0) return;
  P.skillCd = ST.skillCd; sfx.skill();
  if (S.skill === 'spin') { P.spinT = 2; ring(P.x, P.z, 3.5, 0xffd166, .5); }
  else if (S.skill === 'rocket') { P.rocketT = .8; P.iframe = Math.max(P.iframe, .9); P.vx = Math.sin(P.yaw) * 17; P.vz = Math.cos(P.yaw) * 17; }
  else { P.vy = 10.5; P.onGround = false; P.slam = true; }
}
function ultimate() {
  if (P.ult < C.PLAYER.ultMax) return;
  P.ult = 0; sfx.ult(); const U = C.CHAIRS[S.chair].ult;
  banner(U.n + '！', U.d, 1.6);
  const pw = ST.skillDmg, k = S.kit;
  if (k === 'frenzy') S.buffs.frenzy = 8;
  else if (k === 'quake') { explode(P.x, P.z, 8, 260 * pw, 'ult', { stun: 2, color: 0x3fa7ff, push: 6, elem: false }); P.shield = Math.min(P.max * .6, P.shield + P.max * .2); }
  else if (k === 'lock') S.buffs.lock = 7;
  else if (k === 'tea') { P.hp = P.max; P.shield = Math.max(P.shield, P.max * .6); ring(P.x, P.z, 3, 0x5fe08a, .6); if (NET) NET.send({ t: 'tea' }); }
  else if (k === 'broadcast') { for (const m of mobs.slice()) stunMob(m, 2.5); P.shield = Math.min(P.max * .6, P.shield + P.max * .4); ring(P.x, P.z, 20, 0xc78bff, .9); }
  else { placeTurret(P.x + 1.5, P.z, 12, 3); placeTurret(P.x - 1.5, P.z, 12, 3); }
  ST = stats();
}

// ───────── 玩家移動、受傷 ─────────
function moveInput() {
  let f = 0, s = 0;
  if (keys.has('w') || keys.has('arrowup')) f++; if (keys.has('s') || keys.has('arrowdown')) f--;
  if (keys.has('d') || keys.has('arrowright')) s++; if (keys.has('a') || keys.has('arrowleft')) s--;
  if (joy.id !== null) { f = -joy.dy; s = joy.dx; }
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  if (DEBUG && window.TPS?.bot) {   // 自動玩家：遠離怪群、繞圈、去撿光球
    let ax = 0, az = 0;
    for (const m of mobs) { const dx = P.x - m.x, dz = P.z - m.z, d2 = dx * dx + dz * dz + .1; if (d2 < 64) { ax += dx / d2; az += dz / d2; } }
    const o = orbs.reduce((b, x) => { const d = Math.hypot(x.x - P.x, x.z - P.z); return d < b.d ? { d, x } : b; }, { d: 12, x: null }).x;
    const fight = S.stage === 1 || S.stage === 3, ar = S.stage === 1 ? R.mini : R.boss, cz = (ar[0] + ar[1]) / 2;   // 道路上往前走，戰區裡繞圈
    let vx = ax * 6 + (fight ? -(P.z - cz) * .03 : 0) + (o ? (o.x - P.x) * .08 : 0), vz = az * 6 + (fight ? P.x * .03 : -.9) + (o ? (o.z - P.z) * .08 : 0);
    if (S.elevator && !orbs.length) { const ex = S.elevator.x - P.x, ez = S.elevator.z - P.z, el = Math.hypot(ex, ez) || 1; return [ex / el, ez / el]; }
    if (fight) { vx -= P.x * .02; vz -= (P.z - cz) * .02; }
    else {
      const [tx, tz] = via(P.x, P.z, 0, P.z - 12), dl = Math.hypot(tx - P.x, tz - P.z) || 1; vx += (tx - P.x) / dl * 1.2; vz += (tz - P.z) / dl * 1.2 + .9;
      const B = window.TPS.botS ||= { z: P.z, t: 0, side: 0, sideT: 0 };   // 卡住（被家具擋）就往旁邊繞一下
      if (P.z < B.z - .8) { B.z = P.z; B.t = 0; } else if ((B.t += 1 / 60) > 1.2 && B.sideT <= 0) { B.side = Math.random() < .5 ? -1 : 1; B.sideT = 1.3; B.t = 0; B.z = P.z; }
      if (B.sideT > 0) { B.sideT -= 1 / 60; vx += B.side * 3; vz += 1.2; }
    }
    const L = Math.hypot(vx, vz) || 1; return [vx / L, vz / L];
  }
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
  return [fx * f + rx * s, fz * f + rz * s];
}
function stepPads(dt) {
  const kind = C.FLOORS[S.floor].id;
  for (const pad of world.pads) {
    pad.marker.visible = S.real >= pad.ready;
    if (!pad.marker.visible) continue;
    const near = Math.hypot(P.x - pad.x, P.z - pad.z) <= 1.45;
    if (kind === 'server') {
      pad.hold = near && P.onGround ? pad.hold + dt : 0;
      pad.progress.scale.x = Math.max(.01, Math.min(1, pad.hold / 1.2));
      if (pad.hold < 1.2) continue;
      pad.hold = 0; P.skillCd = 0; P.ult = Math.min(C.PLAYER.ultMax, P.ult + C.PLAYER.ultMax * .25);
    } else if (kind === 'roof') {
      if (!near || P.y < .65 || Math.abs(P.z - pad.z) > .75) continue;
      const gain = Math.min(P.max - P.hp, P.max * .12);
      P.hp += gain; S.st.heal += gain; P.iframe = Math.max(P.iframe, 1.8);
    } else if (!near || !P.onGround) continue;
    else if (kind === 'garage') { world.boostUntil = S.real + 3; P.dashCd = 0; }
    else if (kind === 'works') { P.vy = 11; P.onGround = false; P.slam = true; sfx.jump(); }
    else if (S.floor === 0) {
      if (P.ult >= C.PLAYER.ultMax) continue;
      P.ult = Math.min(C.PLAYER.ultMax, P.ult + C.PLAYER.ultMax * .2);
    } else if (S.floor === 1) {
      if (P.hp >= P.max) continue;
      const gain = Math.min(P.max - P.hp, P.max * .18);
      P.hp += gain; S.st.heal += gain;
    } else {
      if (P.shield >= P.max * .6) continue;
      P.shield = Math.min(P.max * .6, P.shield + P.max * .15);
    }
    pad.ready = S.real + ({ garage: 7, works: 8, server: 18, roof: 14 }[kind] || 24);
    pad.marker.visible = false;
    ring(pad.x, pad.z, 2.5, pad.accent);
    num(P.x, 1.9, P.z, pad.perk, 'dot');
    sfx.orb();
  }
}

function stepPlayer(dt) {
  const [mx, mz] = moveInput();
  if (P.dashT > 0) P.dashT -= dt;
  else if (P.rocketT > 0) {
    P.rocketT -= dt; P.vx = Math.sin(P.yaw) * 17; P.vz = Math.cos(P.yaw) * 17;
    if (S.real % .05 < dt) sparks(P.x - Math.sin(P.yaw), .5, P.z - Math.cos(P.yaw), 0xff8a3d, 2, 2);
    const hitM = mobs.find(m => Math.hypot(m.x - P.x, m.z - P.z) < m.r + .9);
    if (hitM || P.rocketT <= 0) { P.rocketT = 0; explode(P.x + Math.sin(P.yaw), P.z + Math.cos(P.yaw), 4.2, 170 * ST.skillDmg, 'skill', { push: 8, elem: false }); P.vx *= .2; P.vz *= .2; }
  } else {
    const boost = world.boostUntil > S.real ? 1.65 : 1;
    const sp = ST.speed * boost * (P.spinT > 0 ? .8 : 1);
    P.vx += mx * C.PLAYER.accel * boost * dt; P.vz += mz * C.PLAYER.accel * boost * dt;
    const drag = Math.exp(-C.PLAYER.drag * dt * (mx || mz ? 1 : 1.5)); P.vx *= drag; P.vz *= drag;
    const v = Math.hypot(P.vx, P.vz); if (v > sp) { P.vx *= sp / v; P.vz *= sp / v; }
  }
  let [nx, nz] = collide(P.x + P.vx * dt, P.z + P.vz * dt, C.PLAYER.radius, world.boxes, P.y + P.g, b => b.deck && P.y + P.g >= b.h - C.STEP);
  if (Math.abs(nx - (P.x + P.vx * dt)) > 1e-4) P.vx *= .3; if (Math.abs(nz - (P.z + P.vz * dt)) > 1e-4) P.vz *= .3;
  // 高低差：斜坡跟著走、低平台直接踩上去、太高（斜坡側面）就擋住；走出平台邊緣會掉下去
  let ng = gAt(nx, nz);
  if (ng > P.g + C.STEP + .05 && P.y + P.g < ng - .05) { nx = P.x; nz = P.z; ng = P.g; P.vx *= .3; P.vz *= .3; }
  P.x = nx; P.z = nz;
  if (ng !== P.g) {
    const abs = P.y + P.g;
    if (P.onGround && ng < P.g && P.g - ng < .35) P.g = ng;   // 下斜坡
    else if (P.onGround && ng > P.g) P.g = ng;   // 上斜坡、踩上低平台
    else { P.g = ng; P.y = abs - ng; if (P.y > .01 && P.onGround) { P.onGround = false; P.vy = 0; } if (P.y < 0) P.y = 0; }
  }
  // 跳躍、砸地
  if (!P.onGround) {
    P.vy -= C.PLAYER.gravity * (C.FLOORS[S.floor].id === 'roof' && !P.slam ? .6 : 1) * (P.slam && P.vy < 0 ? 2.4 : 1) * dt; P.y += P.vy * dt;
    if (P.y <= 0) {
      P.y = 0; P.vy = 0; P.onGround = true;
      if (P.slam) { P.slam = false; explode(P.x, P.z, 6.5, 150 * ST.skillDmg, 'skill', { stun: 1.5, color: 0xffd166, push: 5, elem: false }); ring(P.x, P.z, 7.5, 0xffffff, .5); }
    }
  }
  // 旋轉攻擊
  if (P.spinT > 0) {
    P.spinT -= dt;
    for (const m of mobs.slice()) { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < 3.5 + m.r) { hit(m, 60 * ST.skillDmg * dt, { src: 'dot', elem: false }); if (!m.boss && d > .1) { m.kx += (m.x - P.x) / d * 10 * dt; m.kz += (m.z - P.z) / d * 10 * dt; } } }
  }
  // 衝刺穿過的尖刺傷害
  if (P.dashT > 0 && S.up.lv.spikes) for (const m of mobs) if (m.dashHit !== P.dashId && Math.hypot(m.x - P.x, m.z - P.z) < m.r + 1) { m.dashHit = P.dashId; hit(m, 40 * S.up.lv.spikes * ST.power * .5, { src: 'spike', elem: false }); }
  P.iframe -= dt; P.dashCd -= dt; P.skillCd -= dt; P.hurtT -= dt; P.kick = Math.max(0, P.kick - dt * 8);
  if (P.hurtT < -3) P.hp = Math.min(P.max, P.hp + ST.regen * dt);
  for (const k of Object.keys(S.buffs)) S.buffs[k] = Math.max(0, S.buffs[k] - dt);
}
// 怪物的目標：多人時找最近、還活著的玩家（房主端才會用到隊友）
function players() {
  const a = []; if (!P.dead) a.push({ id: -1, x: P.x, z: P.z, y: P.y, g: P.g, vx: P.vx, vz: P.vz });
  if (NET) for (const r of NET.peers.values()) if (!r.dead && r.ready) a.push({ id: r.id, x: r.x, z: r.z, y: r.j || 0, g: r.g || 0, vx: r.vx, vz: r.vz });
  return a;
}
const ME = { id: -1, get x() { return P.x; }, get z() { return P.z; }, get y() { return P.y; }, get g() { return P.g; }, get vx() { return P.vx; }, get vz() { return P.vz; } };
function targetOf(m) {
  if (!NET) return ME;
  if (!m.tg || (m.tgT -= 1 / 60) <= 0) {
    m.tgT = .5; let best = null, bd = Infinity;
    for (const p of players()) { const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; best = p; } }
    m.tg = best ? best.id : -1;
  }
  if (m.tg < 0) return ME;
  const r = NET.peers.get(m.tg); return r && !r.dead ? r : ME;
}
function hurtTarget(tg, dmg, x, z) { if (tg.id < 0) hurtPlayer(dmg, x, z); else NET.hurt(tg.id, dmg, x, z); }
function hurtArea(x, z, r, dmg, sx, sz, hy = 1.1) { for (const p of players()) if (Math.hypot(p.x - x, p.z - z) < r && p.y < hy) hurtTarget(p, dmg, sx, sz); }
function hurtPlayer(dmg, x, z) {
  if (P.iframe > 0 || P.dead || S.choosing > 0 || DEBUG && window.TPS?.god) return;
  dmg *= ST.taken;
  if (P.spinT > 0) dmg *= .5;
  if (P.shield > 0) { const a = Math.min(P.shield, dmg); P.shield -= a; dmg -= a; }
  S.st.taken += Math.max(0, Math.min(dmg, P.hp)); P.hp -= dmg; P.hurtT = 0; P.iframe = .25;
  if (dmg > 0) { num(P.x, 1.8, P.z, dmg, 'me'); sfx.hurt(); $('hurt').style.opacity = .9; setTimeout(() => $('hurt').style.opacity = 0, 160); }
  if (x !== undefined) { const d = Math.hypot(P.x - x, P.z - z) || 1; P.vx += (P.x - x) / d * 5; P.vz += (P.z - z) / d * 5; }
  if (P.hp <= 0) {
    if (S.revive) { S.revive = false; P.hp = P.max * .5; P.iframe = 2; explode(P.x, P.z, 6, 0, 'ult', { push: 12, elem: false }); banner('代理人上場！', '復活一次', 2); return; }
    P.dead = true; sfx.die(); S.st.down++;
    if (S.coop) { banner('你倒下了', S.rvLeft > 0 ? `隊友站到你旁邊 ${C.REVIVE.secs} 秒就能把你扶起來` : '這層樓已經沒有扶起次數了，撐到下一層樓會被救回來', 3); NET.checkWipe(); return; }
    setTimeout(() => endRun(false), 900);
  }
}

// ───────── 怪物 AI ─────────
// ───────── 貢獻統計、扶起隊友、隊友血條 ─────────
const statArr = () => { const t = S.st; return [Math.round(t.dmg), t.kills, Math.round(t.taken), Math.round(t.heal), t.rev, t.down]; };
const statObj = a => ({ dmg: +a[0] || 0, kills: +a[1] || 0, taken: +a[2] || 0, heal: +a[3] || 0, rev: +a[4] || 0, down: +a[5] || 0 });
function teamRows() {
  if (!S) return [];
  const rows = [{ name: store.who === '_guest' ? '你' : store.who, me: true, st: statObj(statArr()) }];
  if (NET) for (const r of NET.peers.values()) rows.push({ name: r.name, me: false, st: statObj(r.st || []) });
  rows.forEach(x => { x.score = C.contribution(x.st); });
  const total = rows.reduce((a, x) => a + x.score, 0) || 1;
  rows.forEach(x => { x.pct = Math.round(x.score / total * 100); });
  return rows.sort((a, b) => b.score - a.score);
}
const isMvp = () => { const t = teamRows(); return t.length > 1 && t[0].me && t[0].score > t[1].score; };
let teamT = 0;
function stepTeam(dt) {
  if (!NET) return;
  // 扶起：站在倒下的隊友旁邊 REVIVE.secs 秒（不用按鍵，手機也好操作）
  let near = null;
  for (const r of NET.peers.values()) {
    if (r.dead && r.fl === S.floor && r.rl > 0 && !P.dead && Math.hypot(r.x - P.x, r.z - P.z) < C.REVIVE.range) { r.rvT = (r.rvT || 0) + dt; near = r; }
    else r.rvT = Math.max(0, (r.rvT || 0) - dt * 2);
    if (r.rvT >= C.REVIVE.secs) { r.rvT = 0; coop.send({ t: 'rv', to: r.id }); S.st.rev++; banner('扶起 ' + r.name + '！', '貢獻值 +40', 1.6); ring(r.x, r.z, 2.4, 0x5fe08a, .7); }
  }
  const tip = $('reviveTip');
  if (near) { tip.hidden = false; tip.querySelector('b').textContent = '扶起 ' + near.name; tip.querySelector('i').style.width = Math.min(100, near.rvT / C.REVIVE.secs * 100) + '%'; }
  else tip.hidden = !P.dead;
  if (!near && P.dead) { tip.querySelector('b').textContent = S.rvLeft > 0 ? '等隊友過來扶你' : '撐到下一層樓就會被救回來'; tip.querySelector('i').style.width = '0%'; }
  if ((teamT -= dt) > 0) return; teamT = .15;
  const box = $('team'); box.hidden = false;
  const peers = [...NET.peers.values()];
  if (box.children.length !== peers.length) box.innerHTML = peers.map(() => '<div class="tm"><b></b><span><i></i></span><em></em></div>').join('');
  peers.forEach((r, k) => {
    const el = box.children[k], pct = Math.max(0, Math.min(100, r.hp / (r.max || 1) * 100));
    el.querySelector('b').textContent = r.name; el.querySelector('i').style.width = (r.dead ? 0 : pct) + '%';
    el.classList.toggle('down', !!r.dead); el.classList.toggle('low', !r.dead && pct < 35); el.classList.toggle('away', r.fl !== S.floor);
    el.querySelector('em').textContent = r.dead ? (r.rvT > 0 ? `扶起中 ${Math.ceil(C.REVIVE.secs - r.rvT)}s` : r.rl > 0 ? '倒下・去扶他' : '倒下') : Math.round(r.hp);
  });
}

// ───────── 高低差 ─────────
const gAt = (x, z) => world ? C.groundAt(world.decks, x, z) : 0;
function loftOf(x, z) { return world.decks.find(d => d.h > C.LOFT && ((x >= d.x0 - .3 && x <= d.x1 + .3 && z >= d.z0 - .3 && z <= d.z1 + .3) || [d.ramp, d.ramp2].some(r => r && C.rampAt(r, d.h, x, z) >= 0))); }
function rampEnd(d, high) {   // 斜坡的坡底（往上走的入口）或坡頂
  const r = d.ramp, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  if (r.dir === '-z') return high ? [cx, r.z0 - .6] : [cx, r.z1 - .3];
  if (r.dir === '+z') return high ? [cx, r.z1 + .6] : [cx, r.z0 + .3];
  if (r.dir === '-x') return high ? [r.x0 - .6, cz] : [r.x1 - .3, cz];
  return high ? [r.x1 + .6, cz] : [r.x0 + .3, cz];
}
function leapUp(m, tg) {
  const d = loftOf(tg.x, tg.z); if (!d) return;
  const x = clamp(m.x, d.x0 + 1.2, d.x1 - 1.2), z = clamp(m.z, d.z0 + 1.2, d.z1 - 1.2);
  if (Math.hypot(x - m.x, z - m.z) > 2.6) return;   // 離平台邊太遠就不跳
  sparks(m.x, .3 + m.g, m.z, 0xffffff, 6, 4); m.x = x; m.z = z; m.g = d.h; m.loftT = 0; ring(x, z, 1.2, 0xffd166, .3, d.h + .05);
}
function segHits(d, x0, z0, x1, z1, pad = .35) {   // 線段有沒有穿過平台（外擴 pad）
  const a0 = d.x0 - pad, a1 = d.x1 + pad, b0 = d.z0 - pad, b1 = d.z1 + pad; let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, q] of [[-dx, x0 - a0], [dx, a1 - x0], [-dz, z0 - b0], [dz, b1 - z0]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; } const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 > t1) return false; }
  return true;
}
function around(d, x, z, tx, tz) {   // 被平台擋住就先走到最近的轉角
  if (!segHits(d, x, z, tx, tz)) return [tx, tz];
  let best = [tx, tz], bd = 1e9;
  for (const cx of [d.x0 - 1.1, d.x1 + 1.1]) for (const cz of [d.z0 - 1.1, d.z1 + 1.1]) {
    if (Math.abs(cx) > R.hw - .6 || Math.hypot(cx - x, cz - z) < 1) continue;
    if (segHits(d, x, z, cx, cz, .5)) continue;
    const c = Math.hypot(cx - x, cz - z) + Math.hypot(tx - cx, tz - cz); if (c < bd) { bd = c; best = [cx, cz]; }
  }
  return best;
}
function viaLoft(x, z, g, tx, tz, tg) {   // 閣樓上下要走斜坡
  const onRamp = d => d.ramp && C.rampAt(d.ramp, d.h, x, z) >= 0;
  if (tg > C.LOFT && g < tg - 1) {
    const d = loftOf(tx, tz); if (!d || onRamp(d)) return null;
    const lo = rampEnd(d, false); if (Math.hypot(lo[0] - x, lo[1] - z) < 1.3) return rampEnd(d, true);   // 到坡底就往坡頂走
    return around(d, x, z, lo[0], lo[1]);
  }
  if (g > C.LOFT && tg < g - 1) { const d = loftOf(x, z); if (d && !onRamp(d)) return rampEnd(d, true); }
  for (const d of world.decks) if (d.h > C.LOFT && g < d.h - 1 && segHits(d, x, z, tx, tz, .4)) return around(d, x, z, tx, tz);   // 平地上被閣樓擋住
  return null;
}

// ───────── 隔間門與繞路 ─────────
function stepDoors(dt) {   // 有人走近就開，開了就不再關（每台各自用玩家位置判斷，結果一致）
  for (const w of world.walls) for (const d of w.doors) {
    if (!d.open && players().some(p => Math.hypot(p.x - d.x, p.z - d.z) < 5)) { d.setOpen(); sfx.dash(); }
    d.step(dt);
  }
}
function via(x, z, tx, tz) {   // 目標隔著牆就先走到最近的門；在長隔板兩側就繞到隔板盡頭
  for (const w of world.walls) {
    if ((z - w.z) * (tz - w.z) < 0) {
      let best = null, bd = 1e9; for (const d of w.doors) { const c = Math.abs(d.x - x) + Math.abs(d.x - tx) * .5; if (c < bd) { bd = c; best = d; } }
      if (!best) break;
      if (Math.abs(z - w.z) < .9 && Math.abs(x - best.x) < R.doorW / 2 - .3) return [best.x, tz < z ? z - 2 : z + 2];   // 已在門口：直接穿過
      return [best.x, w.z + (z > w.z ? 1.1 : -1.1)];
    }
    const sp = w.spine; if (!sp || x * tx >= 0) continue;
    const inS = v => v <= sp[0] + .3 && v >= sp[1] - .3;
    const end = sp[1] - 1.4;   // 隔板的開口在遠離隔間牆的那一端
    if (inS(z)) return [x, end];
    if (inS(tz) && Math.abs(x - tx) > 1.5) return [tx, end];
  }
  return [tx, tz];
}

// 關著的安全門不能穿過（2026-12-13 使用者回報：擊退把小魔王打到封鎖區外，回不來也打不到）。
// 擊退、爆炸推開、衝撞、怪物互相推擠都在這之前算完；門很薄，推力一大或被擠進門板裡，碰撞會把怪推到門的另一邊，
// 所以每隻怪都保持在這一幀開始時的那一側。保險：戰鬥中小魔王／魔王不知為何還是在戰區外，就直接拉回區內。
function fenceMobs() {
  const shut = world.gates.filter(g => !g.open), ar = S.stage === 1 ? R.mini : S.stage === 3 ? R.boss : null;
  for (const m of mobs) {
    if (m.crate) continue;
    const pad = m.r + .3;
    for (const g of shut) {
      const side = Math.sign((m.pz ?? m.z) - g.z) || Math.sign(m.z - g.z) || 1;
      if ((m.z - g.z) * side < pad) { m.z = g.z + side * pad; if (m.kz * side < 0) m.kz = 0; }
    }
    if (ar && ((S.stage === 1 && m.mini) || (S.stage === 3 && m.boss)) && (m.z > ar[0] || m.z < ar[1])) pullBack(m, ar);
  }
}
function pullBack(m, [a, b]) {
  const pad = m.r + .5, z = clamp(m.z, b + pad, a - pad);
  let [x, nz] = [clamp(m.x, -R.hw + pad, R.hw - pad), z];
  if (!free(x, nz)) { for (let i = 0; i < 20; i++) { const tx = rnd(-R.hw + pad, R.hw - pad), tz = rnd(b + pad, a - pad); if (free(tx, tz)) { x = tx; nz = tz; break; } } }
  sparks(m.x, m.size * .5 + (m.g || 0), m.z, 0xff3d6e, 10, 5);
  m.x = x; m.z = nz; m.pz = nz; m.kx = m.kz = 0; m.g = gAt(x, nz); m.chargeT = 0;
  ring(x, nz, m.r + 1, 0xff3d6e, .5);
}
function stepMobs(dt) {
  const pr = C.PLAYER.radius;
  for (const m of mobs) m.pz = m.z;   // 記住這一幀開始時在安全門的哪一側（fenceMobs 用）
  for (const m of mobs.slice()) {
    if (!mobs.includes(m)) continue;
    // 持續傷害
    if (m.poisonT > 0) { m.poisonT -= dt; hit(m, m.poison * m.poisonDps * dt, { src: 'dot' }); if (m.poisonT <= 0) m.poison = 0; if (!mobs.includes(m)) continue; }
    if (m.burnT > 0) { m.burnT -= dt; hit(m, m.burnDps * dt, { src: 'dot' }); if (!mobs.includes(m)) continue; }
    m.flash -= dt; m.stun -= dt; m.frozen -= dt; m.chill = Math.max(0, m.chill - dt * .12);
    const look = m.look;
    if (m.crate) { look.root.rotation.y += dt * .3; continue; }
    const tg = targetOf(m), [lx, lz] = viaLoft(m.x, m.z, m.g, tg.x, tg.z, tg.g || 0) || [tg.x, tg.z], [wx, wz] = via(m.x, m.z, lx, lz), ddx = wx - m.x, ddz = wz - m.z, dd = Math.hypot(ddx, ddz) || 1, around = wx !== tg.x || wz !== tg.z;
    const dx = tg.x - m.x, dz = tg.z - m.z, dist = Math.hypot(dx, dz) || 1, still = m.stun > 0 || m.frozen > 0;
    const slow = 1 - Math.min(.6, m.chill * .6);
    let vx = 0, vz = 0;
    if (!still) {
      const ai = m.def.ai;
      if (ai === 'boss') bossAI(m, dt, dist, dx, dz, tg);
      else if (ai === 'range') {
        const want = m.def.range * .7;
        if (around) { vx = ddx / dd; vz = ddz / dd; } else if (dist > want + 1) { vx = dx / dist; vz = dz / dist; } else if (dist < want - 2) { vx = -dx / dist * .6; vz = -dz / dist * .6; }
        m.atk -= dt;
        if (m.atk <= 0 && dist < m.def.range + 2 && !blocked(m.x, m.z, tg.x, tg.z, world.boxes)) { m.atk = rnd(2.2, 3); const lead = .25; enemyShot(m.x, m.size * .6, m.z, dx + tg.vx * lead, dz + tg.vz * lead, m.kind === 'cactus' ? 13 : 11, m.dmg, m.kind === 'cactus'); }
      } else if (ai === 'charge') {
        if (m.chargeT > 0) { m.chargeT -= dt; vx = m.cdir[0] * 3.4; vz = m.cdir[1] * 3.4; if (dist < m.r + pr + .3 && !m.chargeHit) { m.chargeHit = true; hurtTarget(tg, m.dmg * 1.4, m.x, m.z); } }
        else if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) { m.chargeT = .6; m.chargeHit = false; m.cdir = [dx / dist, dz / dist]; if (m.warn) { m.warn.t = m.warn.life; m.warn = null; } } }
        else { vx = around ? ddx / dd : dx / dist; vz = around ? ddz / dd : dz / dist; m.atk -= dt; if (!around && m.atk <= 0 && dist < 8) { m.wind = .7; m.atk = 3; m.warn = warn(m.x + dx / dist * 3, m.z + dz / dist * 3, 1.2, .7); } }
      } else {   // chase／tank：靠近後蓄力近戰
        const reach = m.r + pr + (m.def.ai === 'tank' ? 1 : .55);
        if (m.wind > 0) {
          m.wind -= dt;
          if (m.wind <= 0) {
            if (m.warn) { m.warn.t = m.warn.life; m.warn = null; }
            const area = m.def.ai === 'tank' ? 2.2 * m.size / m.def.size : reach + .4;
            hurtArea(m.wx, m.wz, area, m.dmg, m.x, m.z);
            if (m.def.ai === 'tank') ring(m.wx, m.wz, area, 0xe8323f, .3);
          }
        } else {
          if (around) { vx = ddx / dd; vz = ddz / dd; } else if (dist > reach * .8) { vx = dx / dist; vz = dz / dist; }
          m.atk -= dt;
          if (m.atk <= 0 && dist < reach) {
            m.atk = m.def.ai === 'tank' ? 2 : 1.2; m.wind = C.WINDUP * (m.def.ai === 'tank' ? 1.5 : 1);
            const area = m.def.ai === 'tank' ? 2.2 * m.size / m.def.size : reach + .4;
            m.wx = m.def.ai === 'tank' ? m.x + dx / dist * 1.2 : m.x; m.wz = m.def.ai === 'tank' ? m.z + dz / dist * 1.2 : m.z;
            m.warn = warn(m.wx, m.wz, m.def.ai === 'tank' ? area : .9, m.wind);
          }
        }
      }
    }
    const sp = m.speed * slow * (m.wind > 0 && m.def.ai !== 'charge' ? .15 : 1);
    m.kx *= Math.exp(-dt * 6); m.kz *= Math.exp(-dt * 6);
    if (m.sideT > 0) { m.sideT -= dt; const px = -vz * m.side, pz = vx * m.side; vx = vx * .35 + px; vz = vz * .35 + pz; }   // 被家具卡住：先往旁邊繞
    let nx = m.x + (vx * sp + m.kx) * dt, nz = m.z + (vz * sp + m.kz) * dt;
    const wantD = Math.hypot(nx - m.x, nz - m.z), ox = m.x, oz = m.z;
    [nx, nz] = collide(nx, nz, m.r, world.boxes, m.g, b => b.deck && (!b.loft || m.g >= b.h - C.STEP));
    m.g += (gAt(nx, nz) - m.g) * Math.min(1, dt * 12);
    if (wantD > .01 && Math.hypot(nx - ox, nz - oz) < wantD * .3) {
      m.stuckT = (m.stuckT || 0) + dt; m.loftT = (m.loftT || 0) + dt;
      if (m.stuckT > .3 && !(m.sideT > 0)) { m.side = Math.random() < .5 ? -1 : 1; m.sideT = .7 + Math.random() * .5; m.stuckT = 0; }
      if (m.loftT > 2.2 && (tg.g || 0) > C.LOFT && !m.boss) leapUp(m, tg);   // 卡在閣樓下太久：直接跳上去
    } else { m.stuckT = 0; m.loftT = Math.max(0, (m.loftT || 0) - dt * .5); }
    m.x = nx; m.z = nz;
    if (m.warn && m.def.ai !== 'charge' && m.def.ai !== 'tank') m.warn.m.position.set(m.x, .04, m.z);
    // 動畫
    const moving = (vx || vz) && !still;
    if (moving) m.yaw += wrap(Math.atan2(vx, vz) - m.yaw) * Math.min(1, dt * 10);
    else if (!still) m.yaw += wrap(Math.atan2(dx, dz) - m.yaw) * Math.min(1, dt * 6);
    m.ph += dt * (moving ? 9 * slow : 2);
    const step = Math.sin(m.ph);
    look.root.position.set(m.x, (m.g || 0) + (look.float ? (.06 + Math.sin(m.ph * .5) * .04) * m.size : Math.abs(step) * .05 * m.size), m.z);
    look.body.rotation.set(moving && look.float ? .12 : 0, m.yaw, moving ? step * .07 : 0);
    look.limbs.forEach((leg, i) => { if (leg) leg.rotation.x = moving ? step * (i ? -.75 : .75) : 0; });
    const winding = m.wind > 0;
    look.root.scale.setScalar(m.size * (winding ? 1 + .08 * Math.sin(S.real * 40) : 1));
    if (m.sh) m.sh.position.set(m.x, .02, m.z);
    // 擋在鏡頭和玩家中間的怪變半透明
    const cx = camera.position.x, cz = camera.position.z, px = P.x - cx, pz = P.z - cz, pl = Math.hypot(px, pz) || 1, t = ((m.x - cx) * px + (m.z - cz) * pz) / pl;
    const fade = t > 0 && t < pl - .3 && Math.abs((m.x - cx) * pz - (m.z - cz) * px) / pl < m.r + .9 ? .35 : 1;
    for (const x of look.mats) x.opacity += (fade - x.opacity) * Math.min(1, dt * 12);
    const mat = look.mats[0];
    if (mat.color) mat.color.setHex(m.flash > 0 ? 0xffb0a8 : m.frozen > 0 ? 0x9fe8ff : m.stun > 0 ? 0xffe28a : m.poison > 0 ? 0xc6ff9e : m.burnT > 0 ? 0xffb070 : m.chill > .3 ? 0xc8eeff : 0xffffff);
    if (mat.emissive) mat.emissive.setHex(m.flash > 0 ? 0x8a1a10 : winding ? 0x5a0008 : (m.elite || m.mini) ? 0x3a2600 : 0);
  }
  // 互相推開
  for (let i = 0; i < mobs.length; i++) for (let j = i + 1; j < mobs.length; j++) {
    const a = mobs[i], b = mobs[j]; if (a.crate && b.crate) continue;
    const dx = b.x - a.x, dz = b.z - a.z, r = a.r + b.r, d2 = dx * dx + dz * dz;
    if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d * .5; const wa = a.boss || a.crate ? 0 : b.boss || b.crate ? 1 : .5, wb = 1 - wa; a.x -= dx * k * wa * 2; a.z -= dz * k * wa * 2; b.x += dx * k * wb * 2; b.z += dz * k * wb * 2; }
  }
  fenceMobs();
  // 敵方子彈
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 6;
    let dead = s.life <= 0 || outside(s.x, s.z) || blocked(s.x - s.vx * dt, s.z - s.vz * dt, s.x, s.z, world.boxes);
    if (!dead && Math.hypot(s.x - P.x, s.z - P.z) < .75 && P.y < 1.2) { hurtPlayer(s.dmg); dead = true; }
    if (!dead && P.spinT > 0 && Math.hypot(s.x - P.x, s.z - P.z) < 3) { dead = true; sparks(s.x, s.y, s.z, 0xffffff, 3, 3); }
    if (dead) { scene.remove(s.m); shots.splice(i, 1); }
  }
}

// ───────── 魔王 ─────────
function spawnBoss() {
  const f = C.FLOORS[S.floor], [x, z] = [0, R.boss[1] + 8];
  const m = spawnMob(f.boss, x, z, {}); S.boss = m; m.patT = 3;
  $('bossbar').hidden = false; $('bossName').textContent = C.MOBS[f.boss].name + (S.floor === C.FLOORS.length - 1 ? '・最終形態' : '');
  banner('魔王登場！', C.MOBS[f.boss].name, 2.5); sfx.boss();
  ring(x, z, 6, 0xe8323f, .8);
}
function bossAI(m, dt, dist, dx, dz, tg = ME) {
  const phases = C.FLOORS[S.floor].bossPhases || 2, ratio = m.hp / m.max;
  const ph = ratio < 1 / 3 && phases >= 3 ? 3 : ratio < .55 ? 2 : 1;
  if (ph > m.phase) { m.phase = ph; banner(ph === 2 ? '魔王生氣了！' : '魔王暴走了！', '攻擊更快、更兇', 2); for (let i = 0; i < 4 + ph * 2; i++) { const a = i / (4 + ph * 2) * 6.283; spawnMob('grunt', clamp(m.x + Math.cos(a) * 3, -R.hw + 1, R.hw - 1), clamp(m.z + Math.sin(a) * 3, R.boss[1] + 1, R.boss[0] - 1), {}); } }
  const fast = 1 + (m.phase - 1) * .35;
  // 慢慢逼近
  if (m.chargeT > 0) {
    m.chargeT -= dt; m.x += m.cdir[0] * 13 * dt; m.z += m.cdir[1] * 13 * dt;
    if (!m.chargeHit && dist < m.r + 1) { m.chargeHit = true; hurtTarget(tg, m.dmg * 1.3, m.x, m.z); }
    return;
  }
  if (dist > 4) { const sp = m.speed * fast * dt; m.x += dx / dist * sp; m.z += dz / dist * sp; }
  m.patT -= dt * fast;
  if (m.patT > 0) return;
  const list = m.kind === 'copier' ? ['ring', 'charge', 'fan', 'summon', 'slam'] : ['slam', 'fan', 'ring', 'summon', 'slam'];
  const pat = list[m.pattern++ % list.length];
  m.patT = pat === 'summon' ? 4.5 : 3.2;
  if (pat === 'slam') {   // 紅圈重擊：玩家腳下＋前進方向
    const n = 2 + m.phase;
    for (let i = 0; i < n; i++) { const x = tg.x + (i ? tg.vx * .5 * i + rnd(-3, 3) : 0), z = tg.z + (i ? tg.vz * .5 * i + rnd(-3, 3) : 0); slamWarn(x, z, m.dmg); if (NET) NET.ev({ k: 'w', x: +x.toFixed(1), z: +z.toFixed(1), d: Math.round(m.dmg) }); }
  } else if (pat === 'ring') {
    const n = 14 + m.phase * 4;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.pattern; enemyShot(m.x, 1, m.z, Math.cos(a), Math.sin(a), 8, m.dmg * .5); }
  } else if (pat === 'fan') {
    const base = Math.atan2(dz, dx), n = 5 + m.phase * 2;
    for (let k = 0; k < 2; k++) setTimeout(() => { if (!mobs.includes(m)) return; for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .16; enemyShot(m.x, 1.2, m.z, Math.cos(a), Math.sin(a), 12, m.dmg * .45); } }, k * 450);
  } else if (pat === 'summon') {
    const kinds = m.kind === 'copier' ? ['chair', 'chair', 'grunt'] : ['runner', 'grunt', 'trash'];
    for (let i = 0; i < 3 + m.phase * 2; i++) { const a = Math.random() * 6.283; spawnMob(pick(kinds), clamp(m.x + Math.cos(a) * 3, -R.hw + 1, R.hw - 1), clamp(m.z + Math.sin(a) * 3, R.boss[1] + 1, R.boss[0] - 1), {}); }
    ring(m.x, m.z, 4, 0xc78bff, .5);
  } else if (pat === 'charge') {
    m.cdir = [dx / dist, dz / dist]; m.chargeHit = false;
    const w = warn(m.x + m.cdir[0] * 5, m.z + m.cdir[1] * 5, 2, .9); w.onEnd = () => { if (mobs.includes(m)) m.chargeT = .9; };
  }
}
function slamWarn(x, z, dmg) {   // 魔王紅圈：每個玩家各自判定自己有沒有被砸到
  const w = warn(x, z, 2.4, 1.1); w.onEnd = () => { ring(x, z, 2.4, 0xe8323f, .3); sparks(x, .3, z, 0xff8a7a, 6, 5); if (Math.hypot(P.x - x, P.z - z) < 2.6 && P.y < 1.2) hurtPlayer(dmg, x, z); };
}
function bossDown() {
  if (S.bossDone) return;
  S.bosses++; S.boss = null; S.bossDone = true; $('bossbar').hidden = true;
  sfx.clear(); setTimeout(() => orbs.forEach(o => { o.chase = true; }), 1200);
  for (const x of mobs.slice()) if (!x.crate) { sparks(x.x, .5, x.z, 0xffffff, 4, 4); dropOrbs(x.x, x.z, 1); removeMob(x); }
  for (const s of shots.splice(0)) scene.remove(s.m);
  S.floorsClear++;
  if (S.floor >= C.FLOORS.length - 1) { banner('全部樓層攻克！', '準時下班！', 3); const run = S; setTimeout(() => { if (S === run) endRun(true); }, 2600); return; }
  S.stage = 4; banner('下一站・' + C.FLOORS[S.floor + 1].name, S.coop ? '撿完光球後，任何一位走進盡頭的電梯就一起前往下一區' : '撿完光球後走進盡頭的電梯', 3.2);
  const e = createElevator(); e.position.set(0, 0, R.z0 + .3); scene.add(shade(e));
  const pad = new T.Mesh(discGeo, basic(0x5fe08a, { transparent: true, opacity: .45, depthWrite: false })); pad.scale.setScalar(1.8); pad.position.set(0, .05, R.z0 + 2.4); scene.add(pad);
  S.elevator = { e, pad, x: 0, z: R.z0 + 2.4 };
}
function stepFloor(dt) {
  if (NET && !NET.host) return stepFloorGuest(dt);
  if (!S.bossDone) S.t += dt;
  stepStage();
  if (S.boss) $('bossFill').style.width = Math.max(0, S.boss.hp / S.boss.max * 100) + '%';
  else if (!S.bossDone) { const mini = mobs.find(m => m.mini); $('bossbar').hidden = !mini; if (mini) { $('bossName').textContent = '小魔王・菁英' + mini.def.name; $('bossFill').style.width = Math.max(0, mini.hp / mini.max * 100) + '%'; } }
  if (S.elevator) {
    S.elevator.pad.material.opacity = .35 + Math.sin(S.real * 5) * .15;
    if (players().some(p => Math.hypot(p.x - S.elevator.x, p.z - S.elevator.z) < 1.9)) { S.elevT += dt; if (S.elevT > 1.2) { if (NET) NET.send({ t: 'fl' }); nextFloor(); } } else S.elevT = 0;
  }
  // 支線
  if (!S.quest && (S.stage === 0 || S.stage === 2) && S.t >= S.nextQuest && frontZ() - 30 > (S.stage === 0 ? R.mini[0] : R.boss[0])) { startQuest(S.coop || S.stage === 2 ? 'crates' : pick(['crates', 'litter'])); S.nextQuest = S.t + 55; }
  if (S.quest) stepQuest(dt);
}
// ───────── 道路關流程 ─────────
// 0 道路一 →（有人走進小魔王區）1 小魔王戰：入口關門 → 打倒小魔王開門 → 2 道路二 →（走進魔王區）3 魔王戰 → 4 電梯
function setStage(st, quiet) {
  if (st === S.stage) return;
  S.stage = st; const g = world.gates;
  g[0].set(st !== 1); g[1].set(st >= 2); g[2].set(st < 3);
  if (st === 1 || st === 3) {   // 還在戰區外的人被拉進來
    const [a] = st === 1 ? R.mini : R.boss;
    if (P.z > a - 1.5) { P.z = a - 4; P.x = clamp(P.x, -R.hw + 2, R.hw - 2); P.vx = P.vz = 0; ring(P.x, P.z, 1.4, 0xff3d6e, .5); }
    for (const m of mobs.slice()) if (!m.crate && !m.mini && !m.boss && m.z > a + .5) removeMob(m);   // 門外的小怪清掉
    if (S.quest) endQuest(false, true);
  }
  if (quiet) return;
  if (st === 1) { banner('小魔王戰！', '門關上了，打倒小魔王才能繼續往前', 2.4); sfx.boss(); }
  if (st === 2) { banner('門開了！', '繼續往前推進，前面是魔王區', 2.4); sfx.wave(); }
  if (st === 3) { banner('魔王戰！', '門關上了，打倒魔王才能搭電梯', 2.4); }
}
function stepStage() {
  if (S.stage === 0 && frontZ() < R.mini[0] - 3) {
    setStage(1);
    const m = spawnMob(C.FLOORS[S.floor].mini, 0, R.mini[1] + 7, { elite: true, mini: true, tMin: R.miniT });
    S.mini = true; banner('小魔王出現！', '菁英' + m.def.name, 2.2);
  } else if (S.stage === 1 && S.mini && !mobs.some(m => m.mini)) setStage(2);
  else if (S.stage === 2 && frontZ() < R.boss[0] - 3) { setStage(3); spawnBoss(); }
}
function stepFloorGuest(dt) {   // 隊友端：時間、魔王、小魔王都跟著房主的畫面
  if (S.boss && !mobs.includes(S.boss)) S.boss = null;
  if (!S.boss) S.boss = mobs.find(m => m.boss) || null;
  if (S.boss) { $('bossbar').hidden = false; $('bossName').textContent = S.boss.def.name + (S.floor === C.FLOORS.length - 1 ? '・最終形態' : ''); $('bossFill').style.width = Math.max(0, S.boss.hp / S.boss.max * 100) + '%'; }
  else if (!S.bossDone) { const mini = mobs.find(m => m.mini); $('bossbar').hidden = !mini; if (mini) { $('bossName').textContent = '小魔王・菁英' + mini.def.name; $('bossFill').style.width = Math.max(0, mini.hp / mini.max * 100) + '%'; } }
  if (S.elevator) S.elevator.pad.material.opacity = .35 + Math.sin(S.real * 5) * .15;
  if (S.quest) stepQuest(dt);
}
async function nextFloor() {
  if (!S || S.floor >= C.FLOORS.length - 1 || S.mode === 'transition' || S.mode === 'result') return;
  const keepMode = S.mode;
  S.mode = 'transition'; $('fade').classList.add('on');
  await new Promise(r => setTimeout(r, 550));
  clearField();
  P.slam = false; P.vy = 0; P.dashT = P.rocketT = 0;
  S.floor++; S.t = 0; S.stage = 0; S.mini = false; S.boss = null; S.bossDone = false; S.spawnAcc = 0; S.nextQuest = 30; S.elevT = 0;
  setFloor(S.floor); placeRoadCrates(); P.x = (NET ? (NET.slot - 1.5) * 1.6 : 0); P.z = R.start; P.y = 0; P.g = 0; P.onGround = true; P.vx = P.vz = 0; P.yaw = Math.PI;
  S.rvLeft = C.REVIVE.perFloor;
  const revived = P.dead; if (P.dead) { P.dead = false; P.hp = P.max * .5; P.iframe = 2; }
  else P.hp = Math.min(P.max, P.hp + P.max * (S.otpay ? .5 : .3));
  ST = stats();
  $('floorName').textContent = C.FLOORS[S.floor].name;
  $('fade').classList.remove('on'); S.mode = keepMode === 'transition' ? 'play' : keepMode === 'levelup' || keepMode === 'pause' ? keepMode : 'play';
  banner(C.FLOORS[S.floor].name, C.FLOORS[S.floor].hint || (revived ? '隊友把你救回來了（一半血）' : `回了 ${S.otpay ? 50 : 30}% 血，往前推進到魔王區`), 4); sfx.wave();
}
function clearField() {
  for (const m of mobs.slice()) removeMob(m);
  for (const b of bullets.splice(0)) scene.remove(b.m);
  for (const s of shots.splice(0)) scene.remove(s.m);
  for (const t of turrets.splice(0)) scene.remove(t.m);
  orbs.length = 0;
  for (const k of packs.splice(0)) scene.remove(k.g);
  for (const f of fx.splice(0)) fxRoot.remove(f.m); sparkCount = 0;
  if (S?.elevator) { scene.remove(S.elevator.e, S.elevator.pad); S.elevator = null; }
  if (S?.quest) endQuest(false, true);
  beamMesh.visible = false;
}

// ───────── 支線任務 ─────────
function startQuest(id, at) {
  if (S.quest) endQuest(false, true);
  const q = { id, def: C.QUESTS[id], n: 0, t: C.QUESTS[id].time, items: [] };
  S.quest = q;
  const guest = NET && !NET.host;
  if (NET?.host) NET.ev({ k: 'q', id, s: 'go' });
  if (id === 'crates' && !guest) for (let i = 0; i < 5; i++) { const [x, z] = aheadSpot(6); spawnCrate(x, z); }
  if (id === 'litter') for (let i = 0; i < 8; i++) { const [x, z] = aheadSpot(5), m = createLitter(); m.position.set(x, .2, z); scene.add(m); q.items.push(m); }
  banner('支線任務：' + q.def.name, '完成可得：' + q.def.reward, 2);
  $('quest').hidden = false; $('quest').className = ''; $('questName').textContent = q.def.name;
}
function questProgress(id) { if (S.quest?.id === id) { S.quest.n++; if (NET?.host && id === 'crates') NET.ev({ k: 'q', id, s: 'n', n: S.quest.n }); if (S.quest.n >= S.quest.def.goal) endQuest(true); } }
function stepQuest(dt) {
  const q = S.quest; q.t -= dt;
  if (NET && !NET.host && q.id === 'crates') { q.t = Math.max(q.t, .5); }   // 紙箱任務由房主判定成功或失敗
  if (q.id === 'litter') for (let i = q.items.length - 1; i >= 0; i--) { const m = q.items[i]; m.rotation.y += dt * 2; if (Math.hypot(m.position.x - P.x, m.position.z - P.z) < 1.3) { scene.remove(m); q.items.splice(i, 1); sfx.buy(); questProgress('litter'); if (!S.quest) return; } }
  const text = q.def.d(q.n);
  $('questText').textContent = text; $('questTime').style.width = Math.max(0, q.t / q.def.time * 100) + '%';
  if (q.t <= 0) endQuest(false);
}
function endQuest(ok, silent = false) {
  const q = S.quest; if (!q) return; S.quest = null;
  if (NET?.host && !silent && q.id === 'crates') NET.ev({ k: 'q', id: q.id, s: ok ? 'ok' : 'no' });
  for (const m of q.items) scene.remove(m);
  if (q.id === 'crates') for (const m of mobs.filter(x => x.crate)) removeMob(m);
  if (!silent) {
    if (ok) {
      S.questsDone++; sfx.clear();
      if (q.id === 'crates') { S.pending++; banner('任務完成！', '免費升一級', 2); }
      if (q.id === 'litter') { P.hp = Math.min(P.max, P.hp + P.max * .5); banner('任務完成！', '回了一半血', 2); }
    } else banner('支線任務失敗', '', 1.5);
  }
  $('quest').className = ok ? 'done' : 'fail';
  setTimeout(() => { if (!S?.quest) $('quest').hidden = true; }, silent ? 0 : 1800);
}

// ───────── 鏡頭 ─────────
const camPos = new T.Vector3(), camLook = new T.Vector3();
function stepCamera(dt, snap = false) {
  const pitch = .3 + P.pitch, top = world.ceil ?? Infinity;
  let dist = TOUCH && innerWidth < innerHeight ? 9.6 : 8;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
  const pivot = new T.Vector3(P.x + rx * .55, Math.min(P.y + P.g + 1.75, top - .3), P.z + rz * .55);
  const dir = new T.Vector3(fx * Math.cos(pitch), -Math.sin(pitch), fz * Math.cos(pitch));
  // 室內鏡頭不能高過天花板（2026-12-13「一直被天花板遮擋」）、也不能鑽到地板下：沿著視線把鏡頭拉近，
  // 俯仰角不變，準心才能跟著上下瞄（2026-12-13「準心被鎖定範圍」）；拉到 4.5 公尺還不夠才壓在天花板下
  const sp = Math.sin(pitch);
  if (sp > 0 && pivot.y + sp * dist > top) dist = Math.max(4.5, (top - pivot.y) / sp);
  if (sp < 0 && pivot.y + sp * dist < .6) dist = Math.max(3, (pivot.y - .6) / -sp);
  const want = pivot.clone().addScaledVector(dir, -dist);
  if (want.y > top) want.y = top;
  // 隔間牆擋住就把鏡頭拉到牆前（門開著也一樣：鏡頭穿過去會被門楣擋住）
  const seg = want.clone().sub(pivot), len = seg.length() || 1;
  let keep = 1;
  if (Math.abs(seg.z) > 1e-4) for (const w of world.walls) {
    const t = (w.z - pivot.z) / seg.z; if (t <= 0 || t >= 1) continue;
    keep = Math.min(keep, t - .45 / Math.abs(seg.z));
  }
  // 高的柱子擋住視線也拉近
  for (let i = 1; i <= 24 && i / 24 < keep; i++) {
    const k = i / 24, x = pivot.x + seg.x * k, y = pivot.y + seg.y * k, z = pivot.z + seg.z * k;
    if (world.boxes.some(b => b.tall && !b.door && y < b.h + .3 && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35)) { keep = Math.min(keep, k - 1 / 24 - .3 / len); break; }
  }
  if (keep < 1) want.lerpVectors(pivot, want, Math.max(.02, keep));
  want.x = clamp(want.x, -R.hw + .7, R.hw - .7); want.z = clamp(want.z, R.z0 + .7, R.z1 - .7);
  // 鏡頭被牆或柱子逼近時改成往上拉、往下看，不讓旁邊的怪塞滿畫面（室內最高到天花板下）
  const full = dist * Math.cos(pitch), got = Math.hypot(want.x - pivot.x, want.z - pivot.z);
  if (got < full) want.y += Math.min(4, (full - got) * .55);
  want.y = clamp(want.y, .6, top);
  const k = snap ? 1 : 1 - Math.exp(-dt * 18);
  camPos.lerp(want, k); camera.position.copy(camPos);
  const near = clamp(got / full, 0, 1); camLook.copy(pivot).addScaledVector(dir, 1.5 + 4.5 * near); camLook.y += 1.1 * near - .6 * (1 - near); camera.lookAt(camLook);
  fadeOverhead(pivot, dt, snap);
}
// 吊牌、吊燈、吊環：鏡頭靠近或擋在鏡頭和人物之間的視線上，就把那一件淡出
const ovQ = new T.Vector3();
function fadeOverhead(pivot, dt, snap) {
  const cp = camera.position, rate = snap ? 1 : 1 - Math.exp(-dt * 14);
  for (const o of world.overhead || []) {
    let d = 9;
    if (o.box.distanceToPoint(cp) < 6) for (let i = 0; i <= 8 && d > 0; i++) d = Math.min(d, o.dist(ovQ.lerpVectors(cp, pivot, i / 8)));
    const want = clamp((d - .25) / 1.25, 0, 1), f = o.fade + (want - o.fade) * rate;
    if (f === o.fade && o.g.visible === f > .02) continue;
    o.fade = Math.abs(f - want) < .005 ? want : f; o.g.visible = o.fade > .02;
    for (const m of o.mats) { m.opacity = o.fade; m.depthWrite = o.fade > .98; }
  }
}

// ───────── 玩家模型動作 ─────────
function stepAvatar(dt) {
  const g = avatar.group, ch = avatar.chair;
  g.position.set(P.x, P.y + P.g, P.z);
  const v = Math.hypot(P.vx, P.vz);
  if (v > .5) ch.base.rotation.y += wrap(Math.atan2(P.vx, P.vz) - ch.base.rotation.y) * Math.min(1, dt * 8);
  const spin = P.spinT > 0;
  if (spin) ch.top.rotation.y += dt * 22;
  else ch.top.rotation.y += wrap(P.yaw - ch.top.rotation.y) * Math.min(1, dt * 20);
  // 依移動方向微傾（滾輪滑行感）
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), fwd = (P.vx * fx + P.vz * fz) / 8, side = (P.vx * fz - P.vz * fx) / 8;
  ch.top.rotation.x = clamp(-fwd * .12, -.15, .15); ch.top.rotation.z = clamp(side * .15, -.18, .18);
  if (P.rocketT > 0) ch.top.rotation.x = -.35;
  if (avatar.person) avatar.person.pose({ dt, fire: P.kick, spin: spin ? 1 : 0, lean: P.rocketT > 0 ? -.6 : fwd * .3, pitch: P.pitch, hurt: P.hurtT > -.2 ? .4 : 0, aim: spin ? .2 : 1 });
  avatar.gun.position.z = .5 - P.kick * .05;
  g.visible = !(P.iframe > 0 && P.hurtT > -.3 && Math.floor(S.real * 20) % 2);
}

// ───────── HUD ─────────
let hudT = 0;
function stepHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = .05;
  $('hpFill').style.width = Math.max(0, P.hp / P.max * 100) + '%';
  $('shFill').style.width = Math.min(100, P.shield / P.max * 100) + '%';
  $('hpText').textContent = Math.ceil(Math.max(0, P.hp)) + (P.shield > 1 ? ` +${Math.round(P.shield)}` : '');
  $('xp').firstElementChild.style.width = Math.min(100, S.xp / C.xpNeed(S.lv) * 100) + '%';
  $('lv').textContent = 'Lv ' + S.lv;
  const goal = S.stage === 0 ? R.mini[0] : S.stage === 2 ? R.boss[0] : null;
  $('time').textContent = goal !== null ? `${Math.max(0, Math.ceil(P.z - goal))}m` : S.stage === 1 ? '小魔王' : S.stage === 3 ? '魔王' : '電梯';
  $('goalTag').textContent = S.stage === 0 ? '距離小魔王區' : S.stage === 2 ? '距離魔王區' : S.stage === 4 ? '走到盡頭' : '戰鬥中';
  $('clock').classList.toggle('boss', S.stage === 1 || S.stage === 3);
  drawChain();
  $('killN').textContent = S.kills;
  const cd = (el, v, max) => { const on = v > 0; el.style.setProperty('--p', on ? Math.min(1, v / max) : 0); el.dataset.s = on ? Math.ceil(v) : ''; el.parentElement.classList.toggle('cooling', on); };
  cd($('bDash').querySelector('.cd'), P.dashCd, ST.dashCd); cd($('bSkill').querySelector('.cd'), P.skillCd, ST.skillCd);
  $('bUlt').querySelector('circle:not(.bg)').style.strokeDashoffset = 113 * (1 - P.ult / C.PLAYER.ultMax);
  $('bUlt').classList.toggle('ready', P.ult >= C.PLAYER.ultMax);
  if (bannerT > 0) { bannerT -= .05; if (bannerT <= 0) $('banner').classList.remove('show'); }
}

// ───────── 遊戲幣（小遊戲共用錢包）─────────
// 存檔的 coins 是錢包鏡像：賺的、花的先記在 save.gold 這一批，同步後換成伺服器餘額（翻身記、賽車同一套）。
const goldWallet = window.GameGold ? window.GameGold.wallet({
  game: 'chair', getSave: () => store.get(), send: window.GameGold.post,
  persist: () => { store.persist(); ui.refresh(); },
  onReply: r => { if (r.capped) window.GameGold.show({ awarded: 0, balance: r.balance, today: r.today, cap: r.cap }); ui.refresh(); },
}) : null;
let goldTimer = 0;
const syncGold = (delay = 0) => { if (!goldWallet) return; clearTimeout(goldTimer); goldTimer = setTimeout(() => goldWallet.sync(), delay); };

// ───────── 大廳戰績與線上玩家（Worker /minigames/chairsave）─────────
const CHAIR_API = ((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && Q.get('api')) || 'https://machi-design-api.machi-chen.workers.dev') + '/minigames/chairsave';
let board = null, boardT = 0;
const powerNow = () => { const sv = store.get(); return C.powerOf(sv, C.rankOf(sv.exp).rank); };
function chairProf() { const sv = store.get(); return { rank: C.rankOf(sv.exp).rank, chair: sv.chair, weapon: sv.weapon, power: powerNow(), runs: sv.runs, wins: sv.wins, best: sv.best, kills: sv.kills, ot: sv.ot }; }
// 登入時順便同步養成存檔：送出這台裝置的存檔，伺服器和雲端那份合併（只增不減）後回傳，再併回本機。
// 所以換一台裝置打開，會先拿到雲端的進度；舊裝置的較低進度也不會蓋掉雲端。
function chairCloud(opt = {}) {
  const { again, ...extra } = opt, token = window.GameGold?.token?.() || '';
  const req = token ? fetch(CHAIR_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ token, prof: chairProf(), save: store.cloud(), ...extra }), cache: 'no-store' })
    : fetch(CHAIR_API, { cache: 'no-store' });
  return req.then(r => r.json()).then(j => {
    if (j && j.ok) {
      const changed = j.save && store.merge(j.save);
      if (changed) { ui.refresh(); if (!S) previewAvatar().catch(() => {}); if (!again && !S) setTimeout(() => chairCloud({ state: 'lobby', again: 1 }), 400); }   // 本機剛拿到較新的進度：重報一次戰力
      board = j; ui.board(board, powerNow());
    }
    return j;
  }).catch(() => { if (!board) ui.board({ fail: true }, powerNow()); return null; });
}
// 在大廳買東西、換裝備後，稍等一下就把存檔送上雲端（一局結束另外會送）
let saveT = 0;
const pushSave = () => { if (S || !window.GameGold?.token?.()) return; clearTimeout(saveT); saveT = setTimeout(() => chairCloud({ state: 'lobby' }), 2000); };
{ const set = store.set; store.set = next => { const r = set(next); pushSave(); return r; }; }
// 停在大廳時每 60 秒回報一次（線上名單 150 秒沒回報就消失）
setInterval(() => { if (!S && !document.hidden && !$('menu').hidden) chairCloud({ state: 'lobby' }); }, 60000);
addEventListener('pagehide', () => { const token = window.GameGold?.token?.(); if (token) navigator.sendBeacon?.(CHAIR_API, new Blob([JSON.stringify({ token, prof: chairProf(), state: 'bye' })], { type: 'text/plain;charset=UTF-8' })); });

// ───────── 多人合作 ─────────
let NET = null;   // 一局進行中的連線狀態：{ host, slot, peers, ev(), hit(), hurt(), send() }
const coop = createCoop({
  me: () => { const sv = store.get(); return { name: store.who === '_guest' ? '訪客' : store.who, model: MODEL, chair: sv.chair, weapon: sv.weapon, rank: C.rankOf(sv.exp).rank, mentor: sv.equip.includes('mentor') ? 1 : 0 }; },
  ot: () => store.get().otSel, token: () => window.GameGold?.token?.() || '',
  onStart: o => { $('coop').hidden = true; startRun({ coop: true, ...o }); },
  onMsg: m => netMsg(m),
  onLost: (reason, inRun) => { if (inRun && S && S.mode !== 'result') { banner('連線中斷', reason, 3); endRun(false, true, reason); } },
});
function makeNet(o) {
  const peers = new Map(), events = [], hits = new Map();
  let sendT = 0, snapT = 0, hitT = 0, stT = 0;
  const ids = [0, ...o.ids].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  const net = {
    host: o.host, peers, slot: Math.max(0, ids.indexOf(coop.id)),
    send: m => coop.send(m),
    ev(e) { if (net.host) events.push(e); },
    hit(id, dmg, elem, stun) { const h = hits.get(id) || [id, 0, 0, 0]; h[1] += dmg; h[2] |= elem; h[3] = Math.max(h[3], stun); hits.set(id, h); },
    hurt(to, d, x, z) { coop.send({ t: 'hu', to, d: Math.round(d), x: +(+x).toFixed(1), z: +(+z).toFixed(1) }); },
    checkWipe() { if (net.host && P.dead && [...peers.values()].every(r => r.dead)) { coop.send({ t: 'end' }); setTimeout(() => endRun(false), 900); } },
    tick(dt) {
      sendT -= dt; snapT -= dt; hitT -= dt;
      if (sendT <= 0) { sendT = 1 / 12; coop.send({ t: 'p', x: +P.x.toFixed(2), z: +P.z.toFixed(2), y: +(P.y + P.g).toFixed(2), j: +P.y.toFixed(2), g: +P.g.toFixed(2), yaw: +P.yaw.toFixed(2), pi: +P.pitch.toFixed(2), vx: +P.vx.toFixed(1), vz: +P.vz.toFixed(1), hp: Math.round(P.hp), mx: Math.round(P.max), d: P.dead ? 1 : 0, f: P.kick > .5 ? 1 : 0, w: S.weapon, pt: gunTier(), sp: P.spinT > 0 ? 1 : 0, fl: S.floor, rl: S.rvLeft, ...((stT = (stT + 1) % 12) === 0 ? { s: statArr() } : {}) }); }
      if (net.host && snapT <= 0) {
        snapT = .1;
        const m = [];
        for (const x of mobs) m.push(x.id, KINDS.indexOf(x.kind), Math.round(x.x * 10), Math.round(x.z * 10), Math.max(1, Math.round(x.hp / x.max * 1000)), (x.elite ? 1 : 0) | (x.mini ? 2 : 0) | (x.wind > 0 ? 4 : 0) | (x.frozen > 0 ? 8 : 0) | (x.stun > 0 ? 16 : 0) | (x.poison > 0 || x.burnT > 0 ? 32 : 0));
        coop.send({ t: 'w', tm: Math.round(S.t * 10), fl: S.floor, sg: S.stage, cleared: S.bossDone, m });
      }
      if (net.host && events.length) { while (events.length) { const chunk = []; let size = 0; while (events.length && size < 3000) { const e = events.shift(); size += JSON.stringify(e).length + 1; chunk.push(e); } coop.send({ t: 'e', l: chunk }); } }
      if (!net.host && hitT <= 0 && hits.size) {
        hitT = .1; const L = S.up.lv;
        coop.send({ t: 'h', bd: Math.round(ST.dmg * 10) / 10, el: [L.poison || 0, L.fire || 0, L.ice || 0, L.shock || 0], l: [...hits.values()].map(h => [h[0], Math.round(h[1] * 10) / 10, h[2], h[3]]) });
        hits.clear();
      }
      for (const r of peers.values()) stepRemote(r, dt);
    },
  };
  for (const id of ids) if (id !== coop.id) { const info = coop.roster.get(id) || {}; peers.set(id, makeRemote(id, info)); }
  return net;
}
// 隊友的椅子與人物
function makeRemote(id, info) {
  const r = { id, name: info.name || '隊友', x: 0, z: 10, y: 0, yaw: Math.PI, vx: 0, vz: 0, tx: 0, tz: 10, ty: 0, tyaw: Math.PI, hp: 1, max: 1, dead: false, ready: false, f: 0, fireT: 0, weapon: info.weapon || 'stapler', av: null, label: null, fl: 0 };
  const av = makeRig(info.chair || 'std', r.weapon); r.av = av; scene.add(shade(av.group));
  createPerson(info.model || '', .62).then(p => { av.person = p; av.seat.add(shade(p.group)); }).catch(() => {});
  const lb = document.createElement('div'); lb.className = 'mate'; lb.innerHTML = `<b></b><i><u></u></i>`; lb.firstChild.textContent = r.name; numLayer.append(lb); r.label = lb;
  return r;
}
function dropRemote(r) { scene.remove(r.av.group); r.label?.remove(); }
function stepRemote(r, dt) {
  const k = Math.min(1, dt * 12);
  r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k; r.y += (r.ty - r.y) * k; r.yaw += wrap(r.tyaw - r.yaw) * k;
  const g = r.av.group, ch = r.av.chair, here = r.fl === S.floor;
  g.visible = here; g.position.set(r.x, r.y, r.z);
  if (Math.hypot(r.vx, r.vz) > .5) ch.base.rotation.y += wrap(Math.atan2(r.vx, r.vz) - ch.base.rotation.y) * Math.min(1, dt * 8);
  if (r.sp) ch.top.rotation.y += dt * 22; else ch.top.rotation.y += wrap(r.yaw - ch.top.rotation.y) * Math.min(1, dt * 20);
  ch.top.rotation.z = r.dead ? 1.1 : 0;
  if (r.av.person) r.av.person.pose({ dt, pitch: r.pi || 0, fire: r.f ? 1 : 0, spin: r.sp ? 1 : 0, aim: r.dead ? .2 : 1 });
  // 看得到的子彈（只是畫面，傷害由各自回報）
  r.fireT -= dt;
  if (r.f && !r.dead && here && r.fireT <= 0) {
    const w = C.WEAPONS[r.weapon] || C.WEAPONS.stapler; r.fireT = Math.max(.08, 1 / w.rate);
    const e = aimElev(r.pi || 0), c = Math.cos(e), from = muzzle(r.av.gun), dir = [Math.sin(r.yaw) * c, Math.sin(e), Math.cos(r.yaw) * c];
    if (w.kind !== 'beam') fireBullet(from, dir, w, { dmg: 0, fake: true, tier: r.pt | 0 });
    gfx.muzzle(from[0], from[1], from[2], w.color, 1 + (r.pt | 0) * .6);
  }
  // 名牌與血條
  v3.set(r.x, r.y + 2.3, r.z).project(camera);
  const on = here && v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1;
  r.label.style.display = on ? '' : 'none';
  if (on) { r.label.style.transform = `translate(${(v3.x * .5 + .5) * innerWidth}px,${(-v3.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`; r.label.classList.toggle('down', r.dead); r.label.querySelector('u').style.width = Math.max(0, r.hp / r.max * 100) + '%'; }
}
function netMsg(m) {
  if (!S || !NET) return;
  const i = Number(m.i), r = NET.peers.get(i);
  if (m.t === 'sx' && r && Array.isArray(m.s)) { r.st = m.s; if (S.mode === 'result') ui.stats(teamRows()); return; }
  if (S.mode === 'result') return;
  if (m.t === 'rv' && m.to === coop.id && r) {   // 隊友把我扶起來
    if (P.dead && S.rvLeft > 0) { S.rvLeft--; P.dead = false; P.hp = P.max * C.REVIVE.hp; P.iframe = 2.5; ring(P.x, P.z, 2.4, 0x5fe08a, .7); sfx.levelup(); banner(r.name + ' 把你扶起來了', `回到 ${Math.round(C.REVIVE.hp * 100)}% 血，這層樓還能被扶 ${S.rvLeft} 次`, 2.2); }
    return;
  }
  if (m.t === 'gone') { if (r) { dropRemote(r); NET.peers.delete(i); NET.checkWipe(); } return; }
  if (m.t === 'p' && r) {
    r.tx = +m.x || 0; r.tz = +m.z || 0; r.ty = +m.y || 0; r.j = +m.j || 0; r.g = +m.g || 0; r.tyaw = +m.yaw || 0; r.pi = +m.pi || 0; r.vx = +m.vx || 0; r.vz = +m.vz || 0; r.hp = +m.hp || 0; r.max = +m.mx || 1; r.f = m.f; r.pt = m.pt | 0; r.sp = m.sp; r.rl = m.rl | 0; if (Array.isArray(m.s)) r.st = m.s; r.fl = m.fl | 0;
    if (!r.ready) { r.x = r.tx; r.z = r.tz; r.ready = true; }
    if (m.w && m.w !== r.weapon && C.WEAPONS[m.w]) { r.weapon = m.w; }
    const was = r.dead; r.dead = !!m.d; if (!was && r.dead) { banner(r.name + ' 倒下了', r.rl > 0 ? `站到他旁邊 ${C.REVIVE.secs} 秒就能扶起來` : '撐到下一層樓就能救回來', 2); NET.checkWipe(); }
    return;
  }
  if (m.t === 'tea' && r && !P.dead) { P.hp = Math.min(P.max, P.hp + P.max * .35); ring(P.x, P.z, 2.4, 0x5fe08a, .6); banner(r.name + ' 請大家喝茶', '回了 35% 血', 1.6); return; }
  if (NET.host) {
    if (m.t === 'h' && Array.isArray(m.l)) {
      const el = Array.isArray(m.el) ? { poison: m.el[0] | 0, fire: m.el[1] | 0, ice: m.el[2] | 0, shock: m.el[3] | 0 } : null, bd = Math.min(5000, +m.bd || 0);
      for (const h of m.l.slice(0, 200)) { const x = mobById.get(h[0]); if (!x) continue; const d = Math.min(1e5, Math.max(0, +h[1] || 0)); if (h[3]) stunMob(x, Math.min(3, +h[3])); if (d) hit(x, d, { src: 'remote', elem: !!h[2], el, bd, by: i }); }
    }
    return;
  }
  // 以下是隊友端收到房主的訊息
  if (m.t === 'w' && Array.isArray(m.m)) return applySnap(m);
  if (m.t === 'e' && Array.isArray(m.l)) { for (const e of m.l) netEvent(e); return; }
  if (m.t === 'hu' && m.to === coop.id) return hurtPlayer(+m.d || 0, +m.x, +m.z);
  if (m.t === 'fl') return nextFloor();
  if (m.t === 'end') return setTimeout(() => endRun(false), 600);
}
function applySnap(w) {
  if ((w.fl | 0) !== S.floor) return;
  S.t = (w.tm | 0) / 10;
  // 快照可能早於擊倒事件抵達。即使魔王已從清單移除，仍須同步電梯和結算。
  if (w.cleared && !S.bossDone) bossDown();
  if (w.sg !== undefined && (w.sg | 0) !== S.stage) { if ((w.sg | 0) < 4) setStage(w.sg | 0); else S.stage = 4; }
  const seen = new Set(), a = w.m;
  for (let k = 0; k + 5 < a.length; k += 6) {
    const id = a[k], kind = KINDS[a[k + 1]], x = a[k + 2] / 10, z = a[k + 3] / 10, f = a[k + 5];
    if (!kind) continue;
    let m = mobById.get(id);
    if (!m) {
      if (S.bossDone && kind !== 'crate') continue;
      m = kind === 'crate' ? spawnCrate(x, z, id) : spawnMob(kind, x, z, { id, elite: f & 1, mini: f & 2 });
      if (m.mini) { banner('小魔王出現！', '菁英' + m.def.name, 2.2); sfx.boss(); }
      if (m.boss) { S.boss = m; banner('魔王登場！', m.def.name, 2.5); sfx.boss(); ring(x, z, 6, 0xe8323f, .8); }
    }
    seen.add(id); m.tx = x; m.tz = z; m.hp = m.max * a[k + 4] / 1000;
    m.wind = f & 4 ? .2 : 0; m.frozen = f & 8 ? .2 : 0; m.stun = f & 16 ? .2 : 0; m.poison = f & 32 ? 1 : 0;
  }
  for (const m of mobs.slice()) if (!seen.has(m.id)) removeMob(m);
}
function netEvent(e) {
  if (e.k === 's') return enemyShot(+e.x, +e.y, +e.z, +e.dx, +e.dz, +e.sp, +e.d, !!e.sk);
  if (e.k === 'w') return slamWarn(+e.x, +e.z, +e.d);
  if (e.k === 'k') {
    const m = mobById.get(e.id);
    if (m) { m.x = e.x; m.z = e.z; m.killBy = e.by; kill(m); }
    else { dropOrbs(+e.x, +e.z, +e.xp || 1); if (!e.c) { S.kills++; if (e.by === coop.id) personalKill(); } }
    return;
  }
  if (e.k === 'q') {
    if (e.s === 'go') startQuest(e.id, e.x !== undefined ? [+e.x, +e.z] : undefined);
    else if (e.s === 'n' && S.quest?.id === e.id) S.quest.n = e.n | 0;
    else if ((e.s === 'ok' || e.s === 'no') && S.quest?.id === e.id) endQuest(e.s === 'ok');
  }
}
function stepMobsGuest(dt) {   // 隊友端：怪物位置跟著房主的快照，自己只做內插與動畫
  for (const m of mobs) {
    m.flash -= dt;
    if (m.crate) { m.look.root.rotation.y += dt * .3; continue; }
    const px = m.x, pz = m.z, k = Math.min(1, dt * 10);
    m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.g = (m.g || 0) + (gAt(m.x, m.z) - (m.g || 0)) * k;
    const vx = (m.x - px) / (dt || 1), vz = (m.z - pz) / (dt || 1), moving = Math.hypot(vx, vz) > .4;
    if (moving) m.yaw += wrap(Math.atan2(vx, vz) - m.yaw) * Math.min(1, dt * 10);
    m.ph += dt * (moving ? 9 : 2);
    const look = m.look, step = Math.sin(m.ph);
    look.root.position.set(m.x, (m.g || 0) + (look.float ? (.06 + Math.sin(m.ph * .5) * .04) * m.size : Math.abs(step) * .05 * m.size), m.z);
    look.body.rotation.set(0, m.yaw, moving ? step * .07 : 0);
    look.limbs.forEach((leg, i) => { if (leg) leg.rotation.x = moving ? step * (i ? -.75 : .75) : 0; });
    look.root.scale.setScalar(m.size * (m.wind > 0 ? 1 + .08 * Math.sin(S.real * 40) : 1));
    if (m.sh) m.sh.position.set(m.x, .02, m.z);
    const mat = look.mats[0];
    if (mat?.color) mat.color.setHex(m.flash > 0 ? 0xffb0a8 : m.frozen > 0 ? 0x9fe8ff : m.stun > 0 ? 0xffe28a : m.poison > 0 ? 0xc6ff9e : 0xffffff);
    if (mat?.emissive) mat.emissive.setHex(m.flash > 0 ? 0x8a1a10 : m.wind > 0 ? 0x5a0008 : (m.elite || m.mini) ? 0x3a2600 : 0);
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 6;
    let dead = s.life <= 0 || outside(s.x, s.z) || blocked(s.x - s.vx * dt, s.z - s.vz * dt, s.x, s.z, world.boxes);
    if (!dead && Math.hypot(s.x - P.x, s.z - P.z) < .75 && P.y < 1.2) { hurtPlayer(s.dmg); dead = true; }
    if (!dead && P.spinT > 0 && Math.hypot(s.x - P.x, s.z - P.z) < 3) dead = true;
    if (dead) { scene.remove(s.m); shots.splice(i, 1); }
  }
}

// ───────── 一局流程 ─────────
let prevSkill = null;
async function startRun(o = {}) {
  unlock(); music.start();
  if (NET) { for (const r of NET.peers.values()) dropRemote(r); NET = null; }
  newRun(o);
  if (o.coop) { NET = makeNet(o); S.mentor = store.get().equip.includes('mentor') || [...coop.roster.values()].some(p => p.mentor); }
  ui.hideMenu(); $('result').hidden = true; $('loading').classList.remove('gone'); $('loadText').textContent = '準備辦公椅…';
  clearField(); mobSeq = 0;
  S.floor = 0; setFloor(0); placeRoadCrates();
  await buildAvatar(S.chair, S.weapon);
  staples.forEach(s => scene.remove(s)); staples = []; drones.forEach(d => scene.remove(d.m)); drones = [];
  ST = stats(); P.max = ST.max; P.hp = P.max; P.shield = 0; P.x = NET ? (NET.slot - 1.5) * 1.6 : 0; P.z = R.start; P.y = 0; P.g = 0; P.vx = P.vz = P.vy = 0; P.yaw = Math.PI; P.pitch = 0; P.ult = S.perks.includes('refill') ? C.PLAYER.ultMax / 2 : 0; P.dead = false; P.iframe = 1; P.dashCd = P.skillCd = 0; P.spinT = P.rocketT = 0; P.slam = false; P.onGround = true;
  $('skillName').textContent = C.CHAIR_SKILLS[S.skill].name.slice(0, 2);
  $('floorName').textContent = C.FLOORS[0].name + (S.ot ? `・加班 ${S.ot}` : '') + (S.coop ? `・${S.n} 人` : ''); $('bossbar').hidden = true; $('quest').hidden = true;
  $('hud').hidden = false; $('hint').hidden = TOUCH;
  stepCamera(0, true);
  $('loading').classList.add('gone');
  banner(C.FLOORS[0].name, S.coop ? `${S.n} 人合作：一起往前推進，怪物更多、更硬` : '往前推進！走到戰區打倒小魔王', 2.6);
  if (!TOUCH) setTimeout(() => { $('hint').hidden = true; }, 9000);
  S.mode = 'play'; last = performance.now(); chairCloud({ state: 'play' });
}
function pause() {
  if (!S || S.mode !== 'play') return;
  S.mode = 'pause'; keys.clear(); mouseDown = false; if (!S.coop) music.pause();
  if (document.pointerLockElement) document.exitPointerLock();
  ui.pause(S, C);
}
function resume() { if (!S || S.mode !== 'pause') return; ui.closePause(); S.mode = 'play'; music.resume(); last = performance.now(); if (!TOUCH) canvas.requestPointerLock?.(); }
function endRun(win, quit = false, reason = '') {
  if (!S || S.mode === 'result') return;
  S.mode = 'result'; if (document.pointerLockElement) document.exitPointerLock();
  ui.closeLevelUp(); ui.closePause(); offer = null; S.pending = 0; S.choosing = 0;
  if (NET) coop.send({ t: 'sx', s: statArr() });   // 魔王倒下後剛好升級時，選卡畫面會蓋住結算、回選單後也關不掉
  const r = { kills: S.kills, elites: S.elites, minis: S.minis, bosses: S.bosses, floors: S.floorsClear, quests: S.questsDone, win };
  const sv = store.get(), coins = C.runCoins(r, S.perks.includes('greed'), S.ot);
  const exp = Math.round(C.runExp(r, S.ot) * (sv.equip.includes('senior') ? 1.15 : 1));
  const before = C.rankOf(sv.exp).rank, after = C.rankOf(sv.exp + exp).rank;
  const ot = win && S.ot >= sv.ot && sv.ot < C.OT_MAX ? sv.ot + 1 : sv.ot;   // 打贏目前最高的加班難度，開下一級
  store.set({ ...sv, coins: sv.coins + coins, earned: sv.earned + coins, exp: sv.exp + exp, ot, best: Math.max(sv.best, S.floorsClear), wins: sv.wins + (win ? 1 : 0), kills: sv.kills + S.kills, runs: sv.runs + 1, coopRuns: sv.coopRuns + (S.coop ? 1 : 0) });
  syncGold(300);
  if (win) sfx.clear();
  setTimeout(() => { if (S?.mode === 'result') ui.stats(teamRows()); }, 0);
  chairCloud({ run: { win, fl: S.floorsClear, dmg: Math.round(S.st.dmg), k: S.st.kills, mvp: isMvp() ? 1 : 0, n: S.n, s: Math.round(S.real) }, state: 'lobby' });
  ui.result({ bestChain: S.chain.best, bonuses: S.chain.bonuses, win, quit, reason, floor: C.FLOORS[S.floor].name, lv: S.lv, kills: S.kills, coins, exp, rankUp: after > before ? after : 0, newOt: ot > sv.ot ? ot : 0, time: S.real, floors: S.floorsClear, coop: S.coop, n: S.n, ot: S.ot, logged: !!window.GameGold?.token() });
}
function toMenu() {
  clearField(); S = null; offer = null; $('hud').hidden = true; ui.closeLevelUp(); ui.closePause(); $('result').hidden = true;
  if (NET) { for (const r of NET.peers.values()) dropRemote(r); NET = null; }
  if (coop.on) { coop.reopen(); coop.refresh(); }
  ui.showMenu(); chairCloud({ state: 'lobby' });
  setFloor(0); previewAvatar();
  if (coop.on) $('coop').hidden = false;
}
async function previewAvatar() {
  const sv = store.get();
  if (avatar?.chairId === sv.chair && avatar?.weapon === sv.weapon) return;
  await buildAvatar(sv.chair, sv.weapon);
  if (coop.on) coop.refresh();
}

// ───────── 主迴圈 ─────────
let last = performance.now(), slowFrames = 0, menuT = 0;
window.emcPower?.rate(() => !S || (!S.coop && S.mode !== 'play') ? 30 : 60);   // 省電：沒在玩的畫面半速
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (DEBUG && window.TPS?.bot && S) {   // 測試用自動玩家：轉向最近的怪、自動選第一張卡
    if (S.mode === 'levelup' && offer) pickUpgrade(offer[0]);
    const m = nearest(P.x, P.z, 40); if (m) P.yaw = Math.atan2(m.x - P.x, m.z - P.z); mouseDown = true;
    if (P.skillCd <= 0 && mobs.length > 8) chairSkill(); if (P.ult >= C.PLAYER.ultMax) ultimate();
  }
  // 多人時選卡與暫停不會讓世界停下來
  const live = S && (S.mode === 'play' || (S.coop && (S.mode === 'levelup' || S.mode === 'pause')));
  if (live) {
    const acting = S.mode === 'play' && !P.dead;
    S.real += dt;
    ST = stats();
    if (S.choosing > 0) { S.choosing -= dt; if (S.mode === 'levelup') $('luCoop').textContent = `多人模式：選卡期間無敵、不會被打，${Math.ceil(S.choosing)} 秒內沒選會自動選第一張`; if (S.choosing <= 0 && S.mode === 'levelup' && offer) pickUpgrade(offer[0]); }
    if (acting) { stepPlayer(dt); stepPads(dt); shootMain(dt); } else { P.kick = 0; beamMesh.visible = false; }
    if (!NET || NET.host) { spawnTick(dt); stepMobs(dt); } else stepMobsGuest(dt);
    stepBullets(dt);
    if (!P.dead) { stepHelpers(dt); stepOrbs(dt); } stepPacks(dt); stepDoors(dt); stepTeam(dt); $('highTag').hidden = !(P.g > C.LOFT - .05 && !P.dead);
    stepFloor(dt);
    for (const f of fx) if (f.kind === 'warn' && f.onEnd && f.t + dt >= f.life) { const cb = f.onEnd; f.onEnd = null; cb(); }
    stepFx(dt);
    stepAvatar(dt);
    stepCamera(dt);
    stepHud(dt);
    NET?.tick(dt);
    if (S.pending > 0 && S.mode === 'play' && !P.dead) openLevelUp();
  } else if (!S && avatar) {   // 選單：椅子在場中轉
    menuT += dt;
    avatar.group.position.set(0, 0, R.start); avatar.chair.top.rotation.y = Math.sin(menuT * .5) * .6 + .3; avatar.chair.base.rotation.y = 0; avatar.group.visible = true;
    if (avatar.person) avatar.person.pose({ dt, aim: 1 });
    const w = innerWidth > innerHeight && innerWidth > 700, a = .55 + Math.sin(menuT * .2) * .15;
    camera.position.set(Math.sin(a) * 3.6, 1.6, R.start + Math.cos(a) * 3.6); const rx = -Math.cos(a), rz = Math.sin(a), off = w ? 1.85 : 0; camera.lookAt(rx * off, .8, R.start + rz * off);
  } else if (S && (S.mode === 'levelup' || S.mode === 'pause' || S.mode === 'result')) { stepNums(0); }
  if (live) stepNums(dt);
  gfx.follow(avatar ? avatar.group.position.x : 0, avatar ? avatar.group.position.z : 0); gfx.tick(dt);
  if (world?.skyline) world.skyline.position.set(camera.position.x, -12, camera.position.z);
  gfx.render();
  // 太慢就先關環境遮蔽，再降解析度
  if (dt > 1 / 38 && !window.emcPower?.slowed) { if (++slowFrames > 90) { if (!gfx.degrade() && pixelMax > .8) { pixelMax -= .25; renderer.setPixelRatio(Math.min(devicePixelRatio, pixelMax)); resize(); } slowFrames = 0; } } else slowFrames = Math.max(0, slowFrames - 1);
}

// ───────── 畫質切換（選單）─────────
{ const b = $('gfxBtn'); if (b) { b.textContent = '畫質：' + GFX_NAMES[GFX]; b.onclick = () => { setGfxLevel(GFX_LEVELS[(GFX_LEVELS.indexOf(GFX) + 1) % 3]); location.reload(); }; } }

// ───────── 開始 ─────────
(async () => {
  setFloor(0);
  try { await previewAvatar(); } catch (e) { console.warn(e); }
  $('loading').classList.add('gone');
  ui.showMenu(); chairCloud({ state: "lobby" });
  requestAnimationFrame(frame);
  syncGold(0);   // 進來先對一次遊戲幣餘額
  // 第一次點畫面就開始播背景音樂（瀏覽器規定要先有使用者操作）；選單按鈕有點擊音
  addEventListener('pointerdown', () => { unlock(); music.start(); }, { once: true });
  document.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#btns')) sfx.click(); });
  $('coopBtn').onclick = () => { $('coop').hidden = false; coop.draw(); coop.list(); };
  $('coopX').onclick = () => { $('coop').hidden = true; };
  $('coopGo').onclick = () => coop.start(store.get().otSel);
  addEventListener('visibilitychange', () => { if (document.hidden) { music.pause(); syncGold(0); } else if (S?.mode === 'play' || !S) music.resume();
    // 切回分頁：在別款遊戲賺花的遊戲幣、大廳戰績馬上更新；正在打的那局不動
    if (!document.hidden && !S) { syncGold(0); if (!$('menu').hidden) chairCloud({ state: 'lobby' }); }
  });
  if (/[?&]embed=1/.test(location.search)) $('backLink').onclick = e => { e.preventDefault(); parent.postMessage({ type: 'expeditionExit' }, location.origin); };
})();

if (DEBUG) window.TPS = {
  scene, gfx, renderer, coop, get NET() { return NET; }, store, startRun, endRun,
  get S() { return S; }, P, mobs, camera, bullets, get god() { return this._god; }, _god: false,
  skip(sec) { S.t += sec; }, lv(n = 1) { S.pending += n; }, boss() { if (S.stage < 2) { for (const m of mobs.slice()) if (m.mini) removeMob(m); S.mini = true; setStage(2, true); } P.z = R.boss[0] - 4; }, mini() { P.z = R.mini[0] - 4; }, stage() { return S.stage; }, quest(id) { startQuest(id); }, floor() { nextFloor(); },
  killAll() { for (const m of mobs.slice()) if (!m.boss) kill(m); }, killBoss() { const m = mobs.find(x => x.boss); if (m) kill(m); }, hurt(d) { hurtPlayer(d); }, ult() { P.ult = C.PLAYER.ultMax; }, set fire(v) { mouseDown = v; }, pick(i = 0) { if (offer) pickUpgrade(offer[i]); }, cast(k) { ({ e: chairSkill, q: ultimate, j: jump, d: dash })[k](); }, set yaw(v) { P.yaw = v; }, get world() { return world; }, packs, via, viaLoft, fireBullet, zap, gunTier, pause() { pause(); },
};
