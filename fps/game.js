// 主程式：輸入、玩家、技能、畫面介面、商店、連線合作。
// 怪物與波數由「房主」計算（單人時自己就是房主），每個人各自控制自己的角色、血量與開槍。
import * as D from './data.js?v=7';
import { artImage, preloadLoadout, preloadAllArt } from './art.js?v=7';
import { Horde, fireWeapon, procHits, explode, nearestMob, assistTarget, angleTo, dirOf, wrapAngle, moveCircle, blocked, rayLength, applySnapshot } from './sim.js?v=7';
import { createView, skinList, cloudReady, loadAtlas } from './view.js?v=7';
import { createShop } from './shop.js?v=7';
import { el, setArtLabel, coinLabel, gemLabel, weaponLabel, skillIcons } from './ui.js?v=7';
import { sfx, say, music, unlock, opts, setOpt } from './audio.js?v=7';
import * as store from './store.js?v=7';
import * as net from './net.js?v=7';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const { WEAPONS, PLAYER, MON, MAX_LV, WAVES, SKILL_KEYS, fmt } = D;
const NET_V = 3;   // 連線訊息格式版本（章節制）
const touch = matchMedia('(pointer:coarse)').matches, embed = Q.has('embed');
const VIEW = ['top', 'fps'].includes(Q.get('view')) ? Q.get('view') : touch ? 'top' : 'fps';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let loadingLoadout = '', loadedLoadout = '';
function prepareLoadout(save) {
  const key = [save.w, ...Object.values(save.sl)].join('/');
  if (loadingLoadout === key) return;
  loadingLoadout = key;
  // 開始按鈕等已裝備圖示解碼；網路異常時仍可使用文字介面進場。
  Promise.race([preloadLoadout(save.w, save.sl), new Promise(resolve => setTimeout(resolve, 6000))]).then(() => {
    if (loadingLoadout !== key) return;
    loadedLoadout = key; drawStartButton();
  });
}
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
document.documentElement.dataset.view = VIEW;
document.documentElement.classList.toggle('touch', touch);

const view = createView($('c3'));
view.setMode(VIEW);

// ───────── 主題（跟網站左側的深色／淺色按鈕）─────────
function applyTheme() {
  const t = read('designRequestThemeV1', '');
  const dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  view.setTheme(dark);
}
applyTheme();
addEventListener('storage', e => { if (e.key === 'designRequestThemeV1') applyTheme(); });
addEventListener('message', e => { if (e.origin === location.origin && e.data?.type === 'pixelOfficeTheme') setTimeout(applyTheme, 30); });

// ───────── 外觀與名字 ─────────
const NICK_KEY = 'emcFpsNick', SKIN_KEY = 'emcFpsSkin';
const cleanName = s => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12);
const myName = () => cleanName(read(NICK_KEY, '')) || store.me.name || '同事';
const mySkin = () => { const c = read(SKIN_KEY, ''), list = skinList(); return list.includes(c) ? c : list.includes(store.me.name) ? store.me.name : 'Noise'; };
let autoFire = read('emcFpsAuto', '1') === '1';
let sens = clamp(num(read('emcFpsSens', '1'), 1), .3, 2.5);

// ───────── 狀態 ─────────
const G = {
  screen: 'menu', link: null, peers: new Map(), host: true, myId: 0,
  horde: null, netMobs: [], zones: [], ch: 1, wave: 0, left: 0, brk: 0, endT: 0, result: null,
  rockets: [], spits: [], slams: [], heals: [], run: { coins: 0, gems: 0, kills: 0 },
  hitQueue: new Map(), evQueue: [], sendT: 0, snapT: 0, pick: 0, cleared: false,
};
const keys = {}, joy = { x: 0, y: 0 };
let mouseDown = false, locked = false, lockFail = false;
const myMax = () => D.maxHp(store.getSave());
const talent = id => D.talentMul(store.getSave(), id);
/** 某一顆技能鈕目前裝的招式與等級 */
function slotSkill(k) { const save = store.getSave(), s = D.skillOf(save.sl[k]); return { ...s, lv: save.sk[s.ref] || 1 }; }
const newPlayer = () => ({ x: 0, z: 3, yaw: 0, pitch: -.06, aim: 0, hp: myMax(), dead: false, downT: 0, revT: 0, since: 9, inv: 0, shield: 0, shieldT: 0, cd: { e: 0, s: 0 }, ult: 0, buffs: [], dash: null, cool: 0, moving: false, firing: false });
let me = newPlayer();
const mobs = () => (G.host ? G.horde?.mobs : G.netMobs) || [];
const inRoom = () => !!G.link;
const playing = () => G.screen === 'play';
const overlayOpen = () => ['shop', 'pause', 'over', 'board', 'menu'].some(id => !$(id).hidden);
const paused = () => playing() && !inRoom() && overlayOpen();   // 單人打開任何面板就暫停

function mods() {
  const m = { spd: 1, rate: 1, dmg: 1, lock: false };
  for (const b of me.buffs) { if (b.k === 'lock') m.lock = true; else m[b.k] *= b.v; }
  return m;
}
function buff(k, v, t, id) { me.buffs = me.buffs.filter(b => b.id !== id || b.k !== k); me.buffs.push({ k, v, t, id }); }

// ───────── 訊息與提示 ─────────
let bannerT = 0, toastT = 0;
function banner(title, sub = '', dur = 2.2) { $('bnT').textContent = title; $('bnS').textContent = sub; $('banner').classList.add('on'); bannerT = dur; }
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); toastT = 2.2; }
const floatText = (x, y, z, t, c, s, art) => view.text(x, y, z, t, c, s, .9, art);

// ───────── 開局與結束 ─────────
const waveTitle = () => `第 ${G.ch} 章・${D.chapterName(G.ch)}`;
function startRun(ch, asHost) {
  G.screen = 'play'; G.host = asHost;
  G.horde = asHost ? new Horde({ emit: e => G.evQueue.push(e) }) : null;
  G.netMobs = []; G.zones = []; G.rockets.forEach(r => r.ball.remove()); G.spits.forEach(s => s.ball.remove());
  G.rockets = []; G.spits = []; G.slams = []; G.heals = []; G.hitQueue.clear(); G.evQueue = [];
  G.ch = ch; G.wave = 0; G.left = 0; G.brk = 3; G.endT = 0; G.result = null; G.cleared = false; G.run = { coins: 0, gems: 0, kills: 0 };
  me = newPlayer();
  me.x = (G.myId % 2 ? 1.8 : -1.8) * (inRoom() ? 1 : 0); me.z = 3 + (G.myId > 1 ? 2 : 0);
  for (const p of G.peers.values()) Object.assign(p, { dead: false, hp: p.mx, seen: performance.now(), s: null });
  view.clear();
  G.horde?.start(ch);
  for (const id of ['menu', 'over', 'shop', 'pause', 'board']) $(id).hidden = true;
  $('hud').hidden = false;
  $('weaponTag').dataset.key = '';
  setupSkillButtons();
  banner(waveTitle(), `打完 ${WAVES} 波、擊倒魔王就通關。${VIEW === 'top' ? '拖曳左半邊移動，角色會自動開火' : '滑鼠瞄準，靠近準心的怪會自動鎖定開火'}`, 2.8);
  say('go');
  if (VIEW === 'fps' && !touch) askLock();
}
function toMenu() {
  G.screen = 'menu'; G.horde = null; G.netMobs = []; G.zones = []; G.endT = 0;
  releaseLock(); view.clear();
  $('hud').hidden = true; $('lock').hidden = true;
  for (const id of ['over', 'shop', 'pause', 'board']) $(id).hidden = true;
  $('menu').hidden = false;
  drawMenu();
}
/** 結算畫面。r＝{ win, first, bonus, bonusGems, wave } */
function showResult(r) {
  if (G.screen !== 'play') return;
  G.screen = 'over'; G.endT = 0;
  releaseLock();
  const save = store.getSave();
  store.setSave({ ...save, at: Date.now() }, false); store.sync();
  $('ovTitle').textContent = r.win ? (r.first ? `第 ${G.ch} 章首次通關！` : `第 ${G.ch} 章通關！`) : '被怪物淹沒了';
  $('over').classList.toggle('win', r.win);
  $('ovWave').textContent = r.win ? `${WAVES}／${WAVES}` : `${r.wave}／${WAVES}`;
  $('ovKills').textContent = G.run.kills; $('ovCoins').textContent = fmt(G.run.coins); $('ovGems').textContent = G.run.gems;
  const bonus = $('ovBonus'); bonus.hidden = !r.win;
  if (r.win) {
    bonus.replaceChildren(el('b', '', r.first ? '首次通關獎勵' : '通關獎勵'), coinLabel(r.bonus));
    if (r.bonusGems) bonus.append(gemLabel(r.bonusGems));
    if (r.first) bonus.append(el('span', '', `第 ${save.ch + 1} 章開放了`));
  }
  const canNext = r.win && G.ch <= save.ch;
  $('ovTip').textContent = r.win ? (canNext ? `下一章建議武器 Lv${D.recommendedLv(G.ch + 1)} 以上。` : '要自己打過前一章，才能解鎖更後面的章節。') : loseTip(save);
  G.pick = canNext ? G.ch + 1 : Math.min(G.ch, save.ch + 1);
  const host = !inRoom() || G.host;
  $('ovNext').hidden = !host || !canNext; $('ovNext').textContent = `挑戰第 ${G.ch + 1} 章`;
  const again = $('ovAgain'); again.hidden = !host; again.textContent = r.win ? '再打這一章' : '再試一次';
  again.classList.toggle('main', !canNext);
  $('ovWait').hidden = host;
  $('ovMenu').textContent = inRoom() ? '離開房間' : '回主選單';
  $('over').hidden = false; $('shop').hidden = true; $('pause').hidden = true;
}
function loseTip(save) {
  const lv = save.lv[save.w];
  if (D.coins(save) >= D.upgradeCost(lv) && D.upgradeGems(lv) <= D.gemsLeft(save)) return '身上的金幣夠升級武器了，升完再來會輕鬆很多。';
  if (D.upgradeGems(lv) > D.gemsLeft(save)) return '突破需要魔王結晶：回前面的章節打魔王、或解每日任務。';
  if (lv < D.recommendedLv(G.ch)) return `這一章建議武器 Lv${D.recommendedLv(G.ch)}，回前面章節賺金幣再回來。`;
  return '一邊後退一邊開火，紅圈出現時快閃開；也可以試試別的技能搭配。';
}

// ───────── 戰鬥事件（房主產生，每個人各自處理）─────────
const reward = list => {
  for (const m of list) { toast(`每日任務完成：${m.name}（+${fmt(m.coins)} 金幣、+${m.gems} 結晶）`); G.run.coins += m.coins; G.run.gems += m.gems; sfx.buy(); }
};
function onEvent(e) {
  const save = store.getSave();
  if (e.t === 'wave') {
    G.wave = e.n; G.cleared = false;
    const fresh = (e.fresh || []).map(id => MON[id]?.name).filter(Boolean);
    if (e.boss) { banner('魔王來了！', '看到地上的紅圈就快跑開', 3); sfx.boss(); }
    else { banner(`第 ${e.n}／${WAVES} 波`, fresh.length ? `新怪物：${fresh.join('、')}` : '', 2); sfx.wave(); }
  } else if (e.t === 'clear') {
    const w = clamp(num(e.n, 1) | 0, 1, WAVES), at = D.rewardChapter(save, G.ch);
    const bonus = Math.round(D.waveBonus(at, w) * talent('coin'));
    G.run.coins += bonus; G.brk = D.BREAK; G.cleared = w < WAVES;
    store.setSave({ ...save, earned: save.earned + bonus, best: Math.max(save.best, (G.ch - 1) * WAVES + w), at: Date.now() });
    revive(1); me.hp = myMax();
    if (w < WAVES) { banner(`第 ${w} 波清除！`, `獎勵 +${fmt(bonus)} 金幣，血量回滿`, 2.6); sfx.clear(); }
  } else if (e.t === 'chapter') {
    const done = D.clearChapter(save, G.ch, num(e.secs, 1)), daily = D.progressDaily(done.save, { c: 1 });
    store.setSave(daily.save);
    G.run.coins += done.coins; G.run.gems += done.gems; reward(daily.done);
    G.result = { win: true, first: done.first, bonus: done.coins, bonusGems: done.gems, wave: WAVES }; G.endT = 2.6;
    banner('章節通關！', `${D.chapterName(G.ch)}`, 2.6); sfx.clear(); say('kill');
  } else if (e.t === 'kill') {
    const mine = e.by === G.myId, at = D.rewardChapter(save, G.ch), w = clamp(num(e.w, 1) | 0, 1, WAVES);
    const def = MON[e.kind] || MON.grunt, big = def.id === 'boss' || e.elite;
    const coin = Math.round(D.coinFor(def.id, e.elite, at, w) * talent('coin')), gems = def.id === 'boss' ? D.bossGems(at) : 0;
    const daily = D.progressDaily({ ...save, earned: save.earned + coin, gems: save.gems + gems, kills: save.kills + (mine ? 1 : 0) }, { k: 1, b: def.id === 'boss' ? 1 : 0 });
    G.run.coins += coin; G.run.gems += gems; if (mine) G.run.kills++;
    store.setSave(daily.save, false); reward(daily.done);
    view.burst(e.x, def.size * .45, e.z, e.elite ? 0xffd166 : 0xffffff, big ? 22 : 7, big ? 8 : 5);
    view.loot(e.x, def.size * .45, e.z, big);
    floatText(e.x, def.size * .8 + .4, e.z, `+${fmt(coin)}`, '#ffd166', big ? 1.5 : .85, ['coin']);
    sfx.kill(); $('coinBox').classList.remove('pop'); void $('coinBox').offsetWidth; $('coinBox').classList.add('pop');
    if (gems) { banner('魔王倒下！', `+${fmt(coin)} 金幣、+${gems} 魔王結晶`, 2.4); floatText(e.x, def.size + 1.4, e.z, `+${gems} 結晶`, '#e3c2ff', 1.7, ['gem']); view.shake(.8); sfx.boom(); }
  } else if (e.t === 'spawn') view.ring(e.x, e.z, e.boss ? 4 : 1.6, 0xff5a4a, .5);
  else if (e.t === 'atk') { if (e.to === G.myId) { const m = mobs().find(o => o.id === e.id); damage(e.d, m); } }
  else if (e.t === 'spit') G.spits.push({ x: num(e.x), z: num(e.z), vx: num(e.vx), vz: num(e.vz), d: num(e.d), life: 2.2, ball: view.ball(0xff1f3d, .34, null, null, true) });
  else if (e.t === 'slam') { G.slams.push({ x: num(e.x), z: num(e.z), r: num(e.r, 3), wait: num(e.wait, 1.5), d: num(e.d) }); view.warn(num(e.x), num(e.z), num(e.r, 3), num(e.wait, 1.5)); }
  else if (e.t === 'boom') { view.ring(e.x, e.z, e.r, e.c, .5); view.burst(e.x, .6, e.z, e.c, Math.min(26, 8 + e.r * 3), 7); sfx.boom(); if (Math.hypot(e.x - me.x, e.z - me.z) < e.r + 6) view.shake(.35); }
  else if (e.t === 'zap') view.tracer(e.x, 1.3, e.z, e.tx, 1, e.tz, e.c, .09, .14);
  else if (e.t === 'over') showResult({ win: false, wave: clamp(num(e.wave, 1) | 0, 1, WAVES) });
}

// ───────── 自己的角色 ─────────
function damage(d, from) {
  if (me.dead || me.inv > 0 || !playing()) return;
  d = Math.max(0, num(d));
  if (me.shield > 0) { const a = Math.min(me.shield, d); me.shield -= a; d -= a; }
  me.hp -= d; me.since = 0;
  if (d > 0) {
    sfx.hurt(); view.shake(.25);
    $('hurt').classList.add('on'); setTimeout(() => $('hurt').classList.remove('on'), 120);
    if (from && VIEW === 'fps') { const i = $('hurtDir'); i.style.transform = `rotate(${-wrapAngle(angleTo(me.x, me.z, from.x, from.z) - me.yaw)}rad)`; i.classList.remove('on'); void i.offsetWidth; i.classList.add('on'); }
  }
  if (me.hp > 0 && me.hp < myMax() * .3) say('low_hp');
  if (me.hp <= 0) {
    me.hp = 0; me.dead = true; me.downT = PLAYER.downTime; me.revT = 0; me.buffs = []; me.dash = null;
    sfx.die(); say('you_died');
    if (inRoom()) banner('你倒下了', '隊友靠近就能救你', 2.2);
  }
}
function revive(frac) {
  if (!me.dead) return;
  me.dead = false; me.hp = Math.round(myMax() * frac); me.inv = 2.5;
  view.ring(me.x, me.z, 2.5, 0x5fe08a, .6); say('revived');
}
/** 回血：frac＝最大血量的幾成 */
function heal(frac) { if (!me.dead) me.hp = Math.min(myMax(), me.hp + myMax() * frac); }

function moveInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
  let z = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  if (VIEW === 'fps') { const c = Math.cos(me.yaw), s = Math.sin(me.yaw); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return [x, z];
}
function stats() { const s = store.getSave(); return D.weaponStats(s.w, s.lv[s.w] || 1); }
const ultRate = () => talent('ult') * D.skillCharge(slotSkill('q').lv);

function updateMe(dt) {
  const m = mods();
  for (const b of me.buffs) b.t -= dt;
  me.buffs = me.buffs.filter(b => b.t > 0);
  me.inv = Math.max(0, me.inv - dt); me.since += dt;
  if ((me.shieldT -= dt) <= 0) me.shield = 0;
  for (const k of ['e', 's']) me.cd[k] = Math.max(0, me.cd[k] - dt);
  if (me.dead) {
    me.firing = me.moving = false;
    if (!inRoom()) return;
    const helper = [...G.peers.values()].some(p => p.s && !p.dead && Math.hypot(p.x - me.x, p.z - me.z) < PLAYER.reviveRange);
    me.revT = helper ? me.revT + dt : Math.max(0, me.revT - dt);
    me.downT -= dt;
    if (me.revT >= PLAYER.reviveTime || me.downT <= 0) revive(.5);
    return;
  }
  const had = me.ult;
  me.ult = Math.min(100, me.ult + dt * .6 * ultRate());
  if (me.ult >= 100 && had < 100) say('ult_ready');
  if (me.since > PLAYER.regenDelay) heal(PLAYER.regen / PLAYER.hp * talent('regen') * dt);
  // 移動
  const [ix, iz] = moveInput(), len = Math.hypot(ix, iz);
  me.moving = len > .1;
  if (me.dash) {
    moveCircle(me, me.dash.vx * dt, me.dash.vz * dt, PLAYER.radius);
    if ((me.dash.t -= dt) <= 0) me.dash = null;
  } else if (me.moving) { const v = PLAYER.speed * talent('spd') * m.spd; moveCircle(me, ix * v * dt, iz * v * dt, PLAYER.radius); }
  // 補血區
  for (const h of G.heals) { const src = h.follow === undefined ? h : h.follow === G.myId ? me : G.peers.get(h.follow) || h; if (Math.hypot(src.x - me.x, src.z - me.z) < h.r) heal(h.hps * dt); }
  // 瞄準與開火
  const st = stats(), list = mobs();
  let target = null, aim;
  if (VIEW === 'top') {
    target = nearestMob(me.x, me.z, list, st.range - .5);
    aim = target ? angleTo(me.x, me.z, target.x, target.z) : me.moving ? angleTo(0, 0, ix, iz) : me.aim;
    me.firing = !!target;
  } else {
    target = assistTarget(me.x, me.z, me.yaw, list, st.range, m.lock ? 1.1 : .16);
    if (!target && m.lock) target = nearestMob(me.x, me.z, list, st.range);
    aim = target ? angleTo(me.x, me.z, target.x, target.z) : me.yaw;
    me.firing = mouseDown || keys.Space || (autoFire && !!target);
  }
  me.aim = aim;
  me.cool -= dt;
  if (me.firing && me.cool <= 0) {
    me.cool = Math.max(me.cool, -dt) + 1 / (st.rate * m.rate);
    const r = fireWeapon(st, me, aim, list, { target, mul: m.dmg });
    shotFx(G.myId, me.x, me.z, aim, st, r.shots, target);
    sfx.shot(st.id);
    if (r.rocket) addRocket({ ...r.rocket, st }, true);
    applyHits(procHits(r.hits, st));
  } else if (!me.firing) me.cool = Math.max(0, me.cool);
}
function shotFx(id, x, z, aim, st, shots, target) {
  view.kick(id, G.myId);
  const [mx, my, mz] = view.muzzle(id, G.myId, x, z, aim);
  if (st.kind === 'rocket') return;
  // 光束固定上限，不然滿級雷射會糊住整個畫面；突破只讓子彈稍微粗一點
  const width = (st.kind === 'beam' ? Math.min(.16, st.width * .45) : st.kind === 'pierce' ? .13 : st.kind === 'shotgun' ? .045 : .07) * (1 + Math.min(5, st.tier) * .06);
  const dur = st.kind === 'beam' ? Math.max(.07, 1.1 / st.rate) : st.kind === 'pierce' ? .16 : .06;
  // 第一人稱自己的子彈貼著鏡頭，同樣粗細看起來大好幾倍
  const near = VIEW === 'fps' && id === G.myId;
  for (const s of shots) {
    const [dx, dz] = dirOf(s.a);
    view.tracer(mx, my, mz, x + dx * Math.max(1.4, s.len), near ? 1.15 : 1, z + dz * Math.max(1.4, s.len), st.color, near && st.kind === 'beam' ? width * .5 : width, dur);
    if (s.hit) view.burst(x + dx * s.len, 1, z + dz * s.len, st.color, 2, 2.5);
  }
}
const dmgText = new Map();
function applyHits(hits) {
  if (!hits.length) return;
  const list = mobs();
  const per = 75 * D.waveInfo(G.ch, Math.max(1, G.wave)).hpMul;   // 打掉多少「第 1 章血量」算充能
  for (const h of hits) {
    const mob = list.find(o => o.id === h.id);
    if (!mob) continue;
    me.ult = Math.min(100, me.ult + Math.min(h.dmg, mob.hp) / per * ultRate());
    const t = dmgText.get(h.id) || { n: 0, t: .22 };
    t.n += h.dmg; t.crit ||= h.crit; t.x = mob.x; t.z = mob.z; t.y = MON[mob.kind].size * (mob.elite ? 1.3 : 1) * .75; dmgText.set(h.id, t);
  }
  sfx.hit();
  const x = $('xh'); x.classList.add('hit'); clearTimeout(applyHits.t); applyHits.t = setTimeout(() => x.classList.remove('hit'), 90);
  if (G.host) G.horde?.hit(hits, G.myId);
  else for (const h of hits) {   // 訪客：攢起來一起送給房主
    const q = G.hitQueue.get(h.id) || [h.id, 0, 0, 0, 0]; q[1] += h.dmg; q[2] += h.kx; q[3] += h.kz; q[4] = Math.max(q[4], h.pop || 0); G.hitQueue.set(h.id, q);
    const mob = list.find(o => o.id === h.id); if (mob) mob.hp = Math.max(1, mob.hp - h.dmg);
  }
}
function addRocket(r, mine) {
  const origin = mine && VIEW === 'fps' ? view.muzzle(G.myId, G.myId, r.x, r.z, me.aim) : null;
  const st = r.st, color = st.color;
  G.rockets.push({ ...r, mine, color, ball: view.ball(color, .22, origin, [r.x, 1.1, r.z]) });
}
function stepProjectiles(dt) {
  for (let i = G.rockets.length - 1; i >= 0; i--) {
    const r = G.rockets[i], go = Math.min(r.left, r.speed * dt);
    r.x += r.dx * go; r.z += r.dz * go; r.left -= go; r.ball.move(r.x, 1.1, r.z);
    const hit = mobs().some(m => Math.hypot(m.x - r.x, m.z - r.z) < m.r + .2);
    if (r.left > .01 && !hit) continue;
    r.ball.remove(); G.rockets.splice(i, 1);
    const blast = (x, z) => { view.ring(x, z, r.splash, r.color, .4); view.burst(x, .8, z, r.color, 14, 7); sfx.boom(); if (r.mine) applyHits(procHits(explode(x, z, r.splash, r.dmg, mobs()), r.st)); };
    blast(r.x, r.z);
    if (r.repeat) { const x = r.x, z = r.z; setTimeout(() => { if (playing()) blast(x, z); }, 320); }
  }
  for (let i = G.spits.length - 1; i >= 0; i--) {
    const s = G.spits[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; s.ball.move(s.x, 1.1, s.z);
    const hit = !me.dead && Math.hypot(s.x - me.x, s.z - me.z) < .75;
    if (hit) damage(s.d, { x: s.x - s.vx, z: s.z - s.vz });
    if (hit || s.life <= 0 || blocked(s.x, s.z, .05) && rayLength(s.x, s.z, 1, 0, .05) < .05) { s.ball.remove(); G.spits.splice(i, 1); }
  }
  for (let i = G.slams.length - 1; i >= 0; i--) {
    const s = G.slams[i];
    if ((s.wait -= dt) > 0) continue;
    G.slams.splice(i, 1); view.ring(s.x, s.z, s.r * 1.15, 0xff5a4a, .4); view.burst(s.x, .3, s.z, 0xff5a4a, 18, 7); sfx.boom();
    if (Math.hypot(s.x - me.x, s.z - me.z) < s.r) damage(s.d, s);
  }
  for (let i = G.heals.length - 1; i >= 0; i--) if ((G.heals[i].t -= dt) <= 0) G.heals.splice(i, 1);
  for (const [id, t] of dmgText) if ((t.t -= dt) <= 0) { floatText(t.x, t.y, t.z, fmt(t.n) + (t.crit ? '！' : ''), t.crit ? '#ffd166' : '#ffffff', t.crit ? .8 : .55); dmgText.delete(id); }
}

// ───────── 技能 ─────────
function useSkill(slot) {
  if (!playing() || paused() || me.dead) return;
  const save = store.getSave(), s = slotSkill(slot), q = slot === 'q';
  if (q ? me.ult < 100 : me.cd[slot] > 0) { if (q) toast(`大招充能 ${Math.floor(me.ult)}%`); return; }
  if (q) me.ult = 0; else me.cd[slot] = s.def.cd * D.skillCdMul(s.lv);
  const target = nearestMob(me.x, me.z, mobs(), 18);
  const [ix, iz] = moveInput(), moving = Math.hypot(ix, iz) > .1;
  const a = VIEW === 'fps' ? me.yaw : moving ? angleTo(0, 0, ix, iz) : me.aim;
  // 傷害跟著手上武器的等級走，招式等級再加成
  const c = { pk: s.pk, k: s.k, l: s.lv, x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +a.toFixed(3), m: +(D.powerMul(save.lv[save.w] || 1) * D.skillDamage(s.lv)).toPrecision(6) };
  if (target) { c.tx = +target.x.toFixed(2); c.tz = +target.z.toFixed(2); }
  selfSkill(c, [ix, iz], moving);
  applyCast(c, G.myId);
  G.link?.send({ t: 'c', ...c });
}
/** 只作用在施放者自己身上的效果 */
function selfSkill(c, [ix, iz], moving) {
  const id = c.pk + '.' + c.k, boost = D.skillBoost(c.l);
  const dash = (dx, dz, len, t) => { me.dash = { vx: dx * len / t, vz: dz * len / t, t }; };
  const [ax, az] = dirOf(c.a);
  if (id === 'noise.e') { const [dx, dz] = moving ? [ix, iz] : [ax, az]; dash(dx, dz, 7, .24); me.inv = Math.max(me.inv, .35); }
  else if (id === 'noise.s') { buff('spd', 1.4, 6 * boost, 'coffee'); buff('rate', 1.3, 6 * boost, 'coffee'); }
  else if (id === 'noise.q') { buff('rate', 1.6, 8 * boost, 'rage'); buff('dmg', 1.4, 8 * boost, 'rage'); }
  else if (id === 'machi.s') { dash(ax, az, 9, .35); me.inv = Math.max(me.inv, .6); heal(.4); }
  else if (id === 'anna.e') { const [dx, dz] = moving ? [-ix, -iz] : [-ax, -az]; dash(dx, dz, 7, .3); me.inv = Math.max(me.inv, .4); heal(.125 * boost); }
  else if (id === 'anna.q') { buff('lock', 1, 6 * boost, 'lock'); buff('dmg', 1.8, 6 * boost, 'lock'); }
  else if (id === 'leona.e') heal(.15 * boost);
  else if (id === 'leona.s') {
    const mate = [...G.peers.values()].filter(p => p.s && !p.dead).sort((p, q) => p.hp / p.mx - q.hp / q.mx)[0];
    let spot = null;
    if (mate) spot = [mate.x + .9, mate.z + .4];
    else {   // 挑一個離怪最遠的點
      let best = -1;
      for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, x = me.x + Math.cos(t) * 10, z = me.z + Math.sin(t) * 10; if (blocked(x, z, .6)) continue; const near = Math.min(30, ...mobs().map(m => Math.hypot(m.x - x, m.z - z))); if (near > best) { best = near; spot = [x, z]; } }
    }
    if (spot && !blocked(spot[0], spot[1], PLAYER.radius)) { view.ring(me.x, me.z, 1.5, 0x5ef0a4); [me.x, me.z] = spot; }
    me.inv = 2.5; heal(.3 * boost);
  }
}
/** 每個人收到施放時都會跑：特效、對自己的補助、（房主）對怪物的效果 */
function applyCast(c, by) {
  const def = D.skillOf(c.pk + '.' + c.k)?.def;
  if (!def) return;
  const id = c.pk + '.' + c.k, boost = D.skillBoost(clamp(num(c.l, 1), 1, D.SKILL_MAX)), near = r => Math.hypot(c.x - me.x, c.z - me.z) < r;
  floatText(c.x, 3.6, c.z, def.n, c.k === 'q' ? '#ffd166' : '#eafff2', c.k === 'q' ? 1.35 : 1, ['skill', c.pk, c.k]);
  view.ring(c.x, c.z, c.k === 'q' ? 5 : 2, c.k === 'q' ? 0xffd166 : 0x5fe08a, c.k === 'q' ? .7 : .4);
  sfx.skill();
  if (id === 'machi.e') G.heals.push({ x: c.x, z: c.z, r: 3.6, hps: .075 * boost, t: 6 * boost });
  else if (id === 'machi.q') view.shake(.7);
  else if (id === 'amber.e') G.heals.push({ x: c.x, z: c.z, r: 7, hps: .09 * boost, t: 5 * boost, follow: by });
  else if (id === 'amber.s') { if (near(12)) { buff('spd', 1.3, 6 * boost, 'cheer'); buff('rate', 1.25, 6 * boost, 'cheer'); } view.ring(c.x, c.z, 12, 0xffd166, .6); }
  else if (id === 'amber.q') { revive(1); me.hp = myMax(); view.ring(me.x, me.z, 3, 0x5fe08a, .7); }
  else if (id === 'leona.q') { revive(.6); me.shield = myMax() * .5 * boost; me.shieldT = 8; view.ring(me.x, me.z, 3, 0xffd166, .7); }
  if (G.host) G.horde?.cast(c, by);
}

// ───────── 連線合作 ─────────
const loadout = s => ({ w: s.w, lv: s.lv[s.w] || 1, sl: SKILL_KEYS.map(k => s.sl[k]), mx: D.maxHp(s) });
const hello = to => { G.link?.send({ t: 'hi', v: NET_V, to, nm: myName(), sk: mySkin(), ...loadout(store.getSave()) }); };
function peerLook(p, m) {
  if (typeof m.nm === 'string') p.name = cleanName(m.nm) || '同事';
  if (typeof m.sk === 'string') p.skin = skinList().includes(m.sk) ? m.sk : '透明人';
  if (WEAPONS[m.w]) p.w = m.w;
  if (Array.isArray(m.sl)) { const sl = m.sl.slice(0, 3).filter(r => D.skillOf(r)); if (sl.length === 3) p.sl = sl; }
  p.lv = clamp(num(m.lv, p.lv || 1) | 0, 1, MAX_LV);
  p.mx = clamp(num(m.mx, p.mx), 1, 1e6);
}
function peer(id) {
  let p = G.peers.get(id);
  if (!p) { p = { id, name: '連線中…', skin: '透明人', w: 'stapler', lv: 1, sl: ['noise.e', 'noise.s', 'noise.q'], x: 0, z: 3, a: 0, hp: PLAYER.hp, mx: PLAYER.hp, dead: false, cool: 0, ready: false, s: null, seen: performance.now() }; G.peers.set(id, p); }
  return p;
}
function onMessage(m) {
  const from = m.i;
  if (m.t === 'join' || (m.t === 'ready' && G.link.role === 'host')) { peer(m.i); hello(m.i); drawLobby(); return; }
  if (m.t === 'gone') {
    if (from === 0) { leaveRoom('房主離開了，房間結束'); return; }
    const p = G.peers.get(from); if (p) { G.peers.delete(from); if (playing()) toast(`${p.name} 離開了`); drawLobby(); }
    return;
  }
  if (typeof from !== 'number') return;
  const p = peer(from);
  p.seen = performance.now();
  if (m.t === 'hi') {
    if (m.v !== NET_V) { toast('有人的遊戲版本不同，請雙方重新整理頁面'); return; }
    const first = !p.ready; p.ready = true; peerLook(p, m); if (first && m.to === undefined) hello(from); drawLobby();
  } else if (m.t === 's') {
    p.s = { x: clamp(num(m.x), -D.ARENA, D.ARENA), z: clamp(num(m.z), -D.ARENA, D.ARENA), a: num(m.a) };
    if (G.screen !== 'play' || Math.hypot(p.s.x - p.x, p.s.z - p.z) > 6) { p.x = p.s.x; p.z = p.s.z; }
    p.hp = num(m.hp); p.dead = !!m.d; p.f = !!m.f; p.inv = !!m.n; p.shield = !!m.sh; peerLook(p, m);
  } else if (m.t === 'c') { if (playing() && D.skillOf(m.pk + '.' + m.k)) applyCast({ pk: m.pk, k: m.k, l: clamp(num(m.l, 1) | 0, 1, D.SKILL_MAX), x: num(m.x), z: num(m.z), a: num(m.a), m: clamp(num(m.m, 1), 1, 1e15), tx: m.tx === undefined ? undefined : num(m.tx), tz: m.tz === undefined ? undefined : num(m.tz) }, from); }
  else if (m.t === 'h' && G.host) { if (Array.isArray(m.l)) G.horde?.hit(m.l.slice(0, 80).map(h => ({ id: h[0], dmg: clamp(num(h[1]), 0, 1e18), kx: num(h[2]), kz: num(h[3]), pop: clamp(num(h[4]), 0, 1e18) })), from); }
  else if (from === 0 && !G.host) {
    if (m.t === 'st') { if (m.v !== NET_V) { toast('房主的遊戲版本不同，請雙方重新整理頁面'); return; } startRun(clamp(num(m.ch, 1) | 0, 1, D.MAX_CH), false); hello(); }
    else if (m.t === 'm' && playing()) { G.netMobs = applySnapshot(G.netMobs, m.ms || []); G.zones = (m.zs || []).map(z => [z[0], z[1] / 10, z[2] / 10, z[3]]); G.wave = clamp(num(m.w) | 0, 0, WAVES); G.left = m.left; G.brk = m.brk; }
    else if (m.t === 'ev') for (const e of m.l || []) onEvent(e);
    else if (m.t === 'lobby') { toMenu(); }
  }
}
async function enter(kind, code) {
  unlock(); setNetBusy(true, kind === 'quick' ? '配對中…' : kind === 'create' ? '建立房間中…' : '加入中…');
  const r = await (kind === 'quick' ? net.quick() : kind === 'create' ? net.create() : net.join(code));
  if (!r) return;
  if (r.error) { setNetBusy(false, r.error); return; }
  G.link = net.open(r, onMessage, () => leaveRoom('房間連線中斷了'));
  G.myId = r.id; G.host = r.role === 'host'; G.peers.clear();
  for (const id of r.ids) if (id !== r.id) peer(id);
  hello();
  setNetBusy(true, ''); drawLobby(); drawMenu();
}
function leaveRoom(msg = '') {
  const was = G.link; G.link = null; net.cancel(); was?.close();
  G.peers.clear(); G.myId = 0; G.host = true;
  setNetBusy(false, msg);
  if (G.screen !== 'menu') toMenu(); else drawMenu();
  if (msg && was) toast(msg);
  drawLobby();
}
function setNetBusy(busy, msg) {
  for (const id of ['qmB', 'mkB', 'joinB', 'joinIn']) $(id).disabled = busy;
  $('netCancel').hidden = !busy;
  if (msg !== undefined) $('netSt').textContent = msg;
}
function drawLobby() {
  const box = $('lobby'); box.replaceChildren();
  $('share').hidden = !(G.link && G.link.role === 'host' && !G.link.room.startsWith('MQ'));
  if (G.link) { $('shCode').textContent = G.link.room; }
  if (!G.link) { drawStartButton(); return; }
  const mine = loadout(store.getSave());
  const rows = [{ id: G.myId, name: myName() + '（你）', skin: mySkin(), ...mine }, ...[...G.peers.values()]].sort((a, b) => a.id - b.id);
  for (const p of rows) {
    const row = el('div', 'mate');
    row.append(el('b', '', (p.id === 0 ? '房主・' : '') + p.name), weaponLabel(p), skillIcons(p.sl));
    box.append(row);
  }
  $('netSt').textContent = G.link.role === 'host' ? (rows.length < 2 ? '等朋友加入（最多 4 人），也可以先開始' : `${rows.length} 人到齊就按「開始合作」`) : '已加入房間，等房主開始';
  drawStartButton();
}
function drawStartButton() {
  const b = $('startB'), guest = G.link && G.link.role === 'guest';
  const loading = loadedLoadout !== loadingLoadout || !loadedLoadout;
  b.textContent = loading ? '裝備載入中…' : guest ? '等房主開始…' : `${G.link ? '合作挑戰' : '挑戰'}第 ${G.pick} 章`;
  b.disabled = !!guest || loading; b.setAttribute('aria-busy', String(loading));
  $('soloNote').hidden = !!G.link;
}
function hostStart(ch) {
  if (inRoom()) G.link.send({ t: 'st', v: NET_V, ch });
  startRun(ch, true);
}
function netSend(dt) {
  if (!inRoom()) { G.evQueue.length = 0; return; }
  if ((G.sendT -= dt) <= 0) {
    G.sendT = .08;
    const s = store.getSave();
    G.link.send({ t: 's', x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.aim.toFixed(2), hp: Math.round(me.hp), d: me.dead ? 1 : 0, f: me.firing ? 1 : 0, n: me.inv > 0 ? 1 : 0, sh: me.shield > 0 ? 1 : 0, ...loadout(s) });
    if (!G.host && G.hitQueue.size) { G.link.send({ t: 'h', to: 0, l: [...G.hitQueue.values()].map(q => [q[0], Math.round(q[1] * 10) / 10, Math.round(q[2]), Math.round(q[3]), Math.round(q[4])]) }); G.hitQueue.clear(); }
  }
  if (G.host && G.horde && (G.snapT -= dt) <= 0) { G.snapT = .1; G.link.send({ t: 'm', ...G.horde.snapshot() }); }
}

// ───────── 一格 ─────────
function step(dt) {
  if (playing() && !paused()) {
    updateMe(dt);
    stepProjectiles(dt);
    const now = performance.now();
    if (G.host && G.horde) {
      const list = [{ id: G.myId, x: me.x, z: me.z, dead: me.dead }];
      for (const p of G.peers.values()) if (p.s && now - p.seen < 5000) list.push({ id: p.id, x: p.x, z: p.z, dead: p.dead });
      G.horde.step(dt, list);
      G.wave = G.horde.wave; G.left = G.horde.left; G.brk = Math.ceil(G.horde.breakT || 0);
      G.zones = G.horde.zones.map(o => [o.type, o.x, o.z, o.r]);
    } else {
      const k = Math.min(1, dt * 12);
      for (const m of G.netMobs) { m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; }
    }
    // 隊友：位置平滑、開火特效
    for (const p of G.peers.values()) {
      if (!p.s) continue;
      const px = p.x, pz = p.z, k = Math.min(1, dt * 14);
      p.x += (p.s.x - p.x) * k; p.z += (p.s.z - p.z) * k; p.a = p.s.a;
      p.moving = Math.hypot(p.x - px, p.z - pz) > dt;
      if (p.f && !p.dead && (p.cool -= dt) <= 0) {
        const st = D.weaponStats(p.w, p.lv); p.cool = 1 / st.rate;
        const r = fireWeapon(st, p, p.a, mobs(), { target: nearestMob(p.x, p.z, mobs(), st.range) });
        shotFx(p.id, p.x, p.z, p.a, st, r.shots);
        if (r.rocket) addRocket({ ...r.rocket, st }, false);
      }
    }
    // 事件
    const events = G.evQueue.splice(0);
    if (events.length && inRoom() && G.host) for (let i = 0; i < events.length; i += 18) G.link.send({ t: 'ev', l: events.slice(i, i + 18) });
    for (const e of events) onEvent(e);
    netSend(dt);
    if (G.endT > 0 && (G.endT -= dt) <= 0) showResult(G.result);   // 通關後讓特效跑完再結算
  } else if (inRoom() && G.screen !== 'menu') netSend(dt);
}
function drawFrame(dt) {
  const save = store.getSave(), list = [];
  if (G.screen !== 'menu') {
    list.push({ id: G.myId, x: me.x, z: me.z, a: me.aim, skin: mySkin(), w: save.w, lv: save.lv[save.w] || 1, name: myName(), mx: myMax(), hp: me.hp, dead: me.dead, moving: me.moving, inv: me.inv > 0, shield: me.shield > 0 });
    for (const p of G.peers.values()) if (p.s) list.push(p);
  }
  const idle = G.screen === 'menu', t = performance.now() / 12000;
  view.render({
    cam: idle ? { x: Math.sin(t) * 6, z: Math.cos(t) * 6, yaw: t + Math.PI, pitch: -.1, hideGun: true } : { x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, moving: me.moving && !paused(), dead: me.dead },
    weapon: save.w, tier: D.tierOf(save.lv[save.w] || 1), mobs: idle ? [] : mobs(), players: list, selfId: G.myId, zones: G.zones,
  }, paused() ? 0 : dt);
}

// ───────── 畫面資訊 ─────────
function setupSkillButtons() {
  const save = store.getSave();
  void preloadLoadout(save.w, save.sl);
  for (const k of SKILL_KEYS) {
    const s = slotSkill(k), b = $('sk-' + k); b.querySelector('.ic').replaceChildren(artImage('skill', s.pk, s.k));
    b.querySelector('.nm').textContent = s.def.n; b.title = s.def.d;
    b.setAttribute('aria-label', `${k === 's' ? 'Shift' : k.toUpperCase()}：${s.def.n}，${s.def.d}`);
  }
}
let hudT = 0;
function updateHud(dt) {
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on');
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (G.screen !== 'play' || (hudT -= dt) > 0) return;
  hudT = .08;
  const save = store.getSave(), st = stats(), m = mods();
  $('chN').textContent = G.ch; $('waveN').textContent = `${Math.max(1, G.wave)}／${WAVES}`;
  $('waveLeft').textContent = G.endT > 0 ? '通關！' : G.brk > 0 ? `下一波 ${G.brk} 秒` : `剩 ${G.left} 隻`;
  $('coinN').textContent = fmt(D.coins(save)); $('gemN').textContent = fmt(D.gemsLeft(save));
  const f = clamp(me.hp / myMax(), 0, 1);
  $('hpFill').style.width = f * 100 + '%'; $('hpN').textContent = Math.ceil(me.hp) + (me.shield > 0 ? ` ＋${Math.ceil(me.shield)}` : '');
  $('hpBox').classList.toggle('low', f < .3);
  $('lowhp').style.opacity = me.dead ? .8 : f < .4 ? (1 - f / .4) * .7 : 0;
  const key = save.w + save.lv[save.w] + [m.rate, m.dmg].join();
  if ($('weaponTag').dataset.key !== key) { $('weaponTag').dataset.key = key; setArtLabel($('weaponTag'), 'weapon', save.w, `${st.name} Lv${st.lv}${st.tier ? ` ★${st.tier}` : ''}${m.dmg > 1 || m.rate > 1 ? '・強化中' : ''}`); }
  for (const k of SKILL_KEYS) {
    const s = slotSkill(k), b = $('sk-' + k), cd = k === 'q' ? 0 : me.cd[k];
    const p = k === 'q' ? 1 - me.ult / 100 : cd / (s.def.cd * D.skillCdMul(s.lv)), ready = p <= 0 && !me.dead;
    b.style.setProperty('--p', clamp(p, 0, 1)); b.classList.toggle('ready', ready);
    b.querySelector('.ct').textContent = k === 'q' ? (me.ult >= 100 ? '' : Math.floor(me.ult) + '%') : cd > 0 ? Math.ceil(cd) : '';
  }
  const rest = G.cleared && G.brk > 0 && !me.dead && !G.endT;
  $('breakBox').hidden = !rest; $('skipB').hidden = !G.host;
  $('downBox').hidden = !me.dead || !inRoom();
  if (me.dead) $('downText').textContent = me.revT > 0 ? `救援中… ${Math.ceil(PLAYER.reviveTime - me.revT)}` : `倒下了：${Math.ceil(me.downT)} 秒後自己站起來`;
  const team = $('team'); team.hidden = !G.peers.size;
  if (G.peers.size) {
    // 只有顯示內容改變才重建名單，避免每個 HUD tick 替換已解碼的圖片。
    const teamKey = JSON.stringify([...G.peers.values()].filter(p => p.s).map(p => [p.id, p.name, p.w, p.lv, p.sl, p.dead, Math.ceil(p.hp), p.mx]));
    if (team.dataset.key !== teamKey) {
      team.dataset.key = teamKey;
      team.replaceChildren(...[...G.peers.values()].filter(p => p.s).map(p => {
        const row = el('div', 'tm' + (p.dead ? ' dead' : ''));
        const bar = el('i'), fill = el('u'); fill.style.width = clamp(p.hp / p.mx, 0, 1) * 100 + '%'; bar.append(fill);
        row.append(el('b', '', p.name), weaponLabel(p), skillIcons(p.sl), bar);
        return row;
      }));
    }
  }
  if (VIEW === 'fps') drawRadar();
}
function drawRadar() {
  const c = $('radar'), g = c.getContext('2d'), w = c.width, r = w / 2, range = 24;
  g.clearRect(0, 0, w, w); g.save(); g.translate(r, r);
  const light = document.documentElement.dataset.theme === 'light';
  g.fillStyle = light ? '#d0e8da' : '#2f6b4f'; g.beginPath(); g.arc(0, 0, r - 2, 0, 7); g.fill(); g.strokeStyle = '#08140e'; g.lineWidth = 4; g.stroke(); g.clip();
  g.rotate(me.yaw);
  const dot = (x, z, color, size) => { let dx = (x - me.x) / range * r, dz = (z - me.z) / range * r; const l = Math.hypot(dx, dz); if (l > r - 7) { dx *= (r - 7) / l; dz *= (r - 7) / l; } g.fillStyle = color; g.beginPath(); g.arc(dx, dz, size, 0, 7); g.fill(); };
  for (const m of mobs()) dot(m.x, m.z, m.kind === 'boss' ? '#ff9a2e' : m.elite ? '#ffd166' : '#ff5a4a', m.kind === 'boss' ? 9 : 4.5);
  for (const p of G.peers.values()) if (p.s) dot(p.x, p.z, '#7fe3ff', 6);
  g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r, r - 9); g.lineTo(r + 6, r + 6); g.lineTo(r - 6, r + 6); g.fill();
}

// ───────── 主選單 ─────────
const maxPick = save => Math.min(D.MAX_CH, save.ch + 1);
function drawMenu() {
  const save = store.getSave(), w = WEAPONS[save.w], lv = save.lv[save.w], tier = D.tierOf(lv);
  $('mCoins').textContent = fmt(D.coins(save)); $('mGems').textContent = fmt(D.gemsLeft(save)); $('mStatus').textContent = store.getStatus();
  $('mBest').textContent = save.ch ? `已通過第 ${save.ch} 章・累計打倒 ${fmt(save.kills)} 隻` : '還沒通過任何一章';
  prepareLoadout(save);
  setArtLabel($('mWeapon'), 'weapon', save.w, w.name); $('mWeaponSub').textContent = `Lv${lv}${tier ? ` ★${tier}` : ''}・火力 ${fmt(D.weaponDps(save.w, lv))}`;
  $('mSkills').replaceChildren(skillIcons(SKILL_KEYS.map(k => save.sl[k])));
  $('mSkillSub').textContent = SKILL_KEYS.map(k => slotSkill(k).def.n).join('・');
  $('skinName').textContent = mySkin(); drawPortrait(mySkin());
  // 章節：沒選過就停在下一個要打的章節
  if (!G.pick || G.pick > maxPick(save)) G.pick = maxPick(save);
  const guest = inRoom() && !G.host, ch = G.pick, first = ch > save.ch;
  $('chapter').hidden = guest;
  $('chTitle').textContent = `第 ${ch} 章・${D.chapterName(ch)}`;
  $('chInfo').textContent = `建議武器 Lv${D.recommendedLv(ch)} 以上・${WAVES} 波＋魔王`;
  $('chReward').replaceChildren(el('span', '', first ? '首次通關' : '通關獎勵'), coinLabel(Math.round(D.chapterBonus(ch, first) * talent('coin'))), gemLabel((first ? D.firstGems(ch) : 0) + D.bossGems(ch)));
  $('chPrev').disabled = ch <= 1; $('chNext').disabled = ch >= maxPick(save);
  drawDaily(save);
  drawStartButton();
}
function drawDaily(save) {
  const d = D.dailyOf(save);
  const done = D.MISSIONS.filter((m, i) => d.got & (1 << i)).length;
  $('dailySum').textContent = `每日任務 ${done}／${D.MISSIONS.length}`;
  $('dailyList').replaceChildren(...D.MISSIONS.map((m, i) => {
    const got = !!(d.got & (1 << i)), v = got ? m.goal : Math.min(m.goal, d[m.key]);
    const row = el('div', 'mission' + (got ? ' done' : ''));
    const bar = el('i'), fill = el('u'); fill.style.width = v / m.goal * 100 + '%'; bar.append(fill);
    const prize = el('span', 'prize'); if (got) prize.textContent = '已領取'; else prize.append(coinLabel(D.missionCoins(save, m)), gemLabel(m.gems));
    row.append(el('b', '', m.name), el('small', '', `${v}／${m.goal}`), bar, prize);
    return row;
  }));
}
function pickChapter(d) { G.pick = clamp(G.pick + d, 1, maxPick(store.getSave())); drawMenu(); }
let portraitSkin = '';
function drawPortrait(name) {
  if (portraitSkin === name) return;
  portraitSkin = name;
  const c = $('portrait'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  loadAtlas(name, false, im => { if (portraitSkin !== name) return; const s = im.height; g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, s, s, 0, 0, c.width, c.height); });
}
function changeSkin(d) {
  const list = skinList(), i = (list.indexOf(mySkin()) + d + list.length) % list.length;
  write(SKIN_KEY, list[i]); drawMenu(); hello(); drawLobby();
}

// ───────── 商店 ─────────
const shop = createShop({
  store, sfx, toast, touch,
  /** 買了東西或換裝之後 */
  changed(before) {
    const after = store.getSave();
    if (playing()) {
      if (SKILL_KEYS.some(k => before.sl[k] !== after.sl[k])) { me.cd = { e: 2, s: 2 }; me.ult = Math.min(me.ult, 50); }
      if (after.tal.hp !== before.tal.hp && !me.dead) me.hp += D.maxHp(after) - D.maxHp(before);
    }
    setupSkillButtons(); drawMenu(); hello(); drawLobby();
  },
});
function openShop(tab) { releaseLock(); mouseDown = false; $('pause').hidden = true; shop.open(tab); }
function closeShop() {
  $('shop').hidden = true;
  if (G.screen === 'menu') drawMenu();
  else if (playing()) { setupSkillButtons(); if (VIEW === 'fps' && !touch) askLock(); }
}

// ───────── 排行榜、暫停、設定 ─────────
async function openBoard() {
  $('board').hidden = false;
  const body = $('boardList'); body.replaceChildren(el('p', 'empty', '讀取中…'));
  try {
    const rows = await store.leaderboard();
    if (!rows.length) { body.replaceChildren(el('p', 'empty', '章節制新榜還沒有人，登入網站後通關第 1 章就會出現。')); return; }
    body.replaceChildren(...rows.map((r, i) => {
      const row = el('div', 'rank' + (r.nick === store.me.name ? ' mine' : ''));
      const kit = el('small', 'rank-loadout');
      const sl = Array.isArray(r.sl) ? r.sl.filter(x => D.skillOf(x)) : [];
      kit.append(weaponLabel({ w: WEAPONS[r.w] ? r.w : 'stapler', lv: r.lv }), skillIcons(sl));
      row.append(el('i', '', String(i + 1)), el('b', '', r.nick), el('span', '', `第 ${r.ch} 章${r.t ? `・${Math.floor(r.t / 60)}:${String(r.t % 60).padStart(2, '0')}` : ''}`), kit);
      return row;
    }));
  } catch (e) { body.replaceChildren(el('p', 'empty', '排行榜暫時讀不到，稍後再試。')); }
}
function openPause() { if (!playing() || !$('shop').hidden || G.endT > 0) return; releaseLock(); mouseDown = false; $('pauseTitle').textContent = inRoom() ? '選單（連線中，遊戲不暫停）' : '暫停'; $('pause').hidden = false; }
function closePause() { $('pause').hidden = true; if (playing() && VIEW === 'fps' && !touch) askLock(); }
const goBack = () => {
  store.sync(true); leaveRoom(''); releaseLock();
  if (embed) { parent.postMessage({ type: 'expeditionExit' }, location.origin); return; }
  if (history.length > 1) history.back(); else location.href = '../';
};

// ───────── 輸入 ─────────
// 瀏覽器只准在使用者點擊時鎖滑鼠（訪客收到開始訊號、按 Esc 後立刻繼續都會失敗），
// 失敗就顯示「點一下開始瞄準」；從來沒鎖成功、點了兩次也不行，才改成按住拖曳轉視角
let everLocked = false, lockClick = false, lockFails = 0;
function askLock(byClick = false) {
  $('lock').hidden = lockFail;
  if (lockFail) return;
  lockClick = byClick;
  try { const p = $('c3').requestPointerLock?.(); p?.catch?.(() => {}); } catch (e) {}
}
function releaseLock() { $('lock').hidden = true; try { if (document.pointerLockElement) { releaseLock.own = true; document.exitPointerLock(); } } catch (e) {} }
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === $('c3');
  if (locked) { $('lock').hidden = true; lockFail = false; everLocked = true; lockFails = 0; }
  else if (releaseLock.own) releaseLock.own = false;
  else if (playing() && !overlayOpen()) openPause();
});
document.addEventListener('pointerlockerror', () => {
  if (!everLocked && lockClick && ++lockFails >= 2) { lockFail = true; $('lock').hidden = true; toast('無法鎖定滑鼠：按住左鍵拖曳可以轉視角'); }
  else if (playing() && !overlayOpen()) $('lock').hidden = false;
});
$('lock').onclick = () => { unlock(); askLock(true); };
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true; if (e.repeat) return; unlock();
  if (!playing()) { if (e.code === 'Escape' && !$('shop').hidden) closeShop(); return; }
  if (e.code === 'KeyE') useSkill('e');
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') useSkill('s');
  else if (e.code === 'KeyQ') useSkill('q');
  else if (e.code === 'KeyB') { if ($('shop').hidden) openShop(); else closeShop(); }
  else if (e.code === 'KeyP') { if ($('pause').hidden) openPause(); else closePause(); }
  else if (e.code === 'Escape') { if (!$('shop').hidden) closeShop(); else if (!$('pause').hidden) closePause(); else openPause(); }
  else if (e.code === 'Enter' && G.host && $('shop').hidden) G.horde?.skip();
});
addEventListener('keyup', e => { keys[e.code] = false; });
const releaseAll = () => { for (const k in keys) keys[k] = false; mouseDown = false; endStick(); };
addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { music.resume(); return; }
  releaseAll(); music.pause(); store.sync(true);
  if (playing() && !inRoom() && $('shop').hidden) openPause();
});
$('c3').addEventListener('mousedown', e => {
  if (touch || !playing() || VIEW !== 'fps' || e.button !== 0) return;
  unlock(); mouseDown = true;
  if (!locked && !lockFail) askLock(true);
});
addEventListener('mouseup', () => { mouseDown = false; });
addEventListener('mousemove', e => {
  if (VIEW !== 'fps' || !playing() || !(locked || (lockFail && mouseDown))) return;
  me.yaw = wrapAngle(me.yaw - e.movementX * .0022 * sens); me.pitch = clamp(me.pitch - e.movementY * .0022 * sens, -1.2, 1.2);
});
$('c3').addEventListener('contextmenu', e => e.preventDefault());
// 手機：左半邊任何地方按下去就出現搖桿；第一人稱的右半邊拖曳轉視角
const pad = $('pad'), stick = $('stick'), knob = stick.firstElementChild;
let stickId = null, ox = 0, oy = 0, lookId = null, lx = 0, ly = 0;
function endStick() { stickId = null; joy.x = joy.y = 0; stick.classList.remove('on'); knob.style.transform = ''; stick.style.left = stick.style.top = ''; }
pad.addEventListener('pointerdown', e => {
  e.preventDefault(); unlock();
  if (VIEW === 'fps' && e.clientX > innerWidth * .5) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
  else if (stickId === null) { stickId = e.pointerId; ox = e.clientX; oy = e.clientY; stick.classList.add('on'); stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; }
  try { pad.setPointerCapture(e.pointerId); } catch (x) {}
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId === stickId) {
    let dx = (e.clientX - ox) / 48, dy = (e.clientY - oy) / 48; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
  } else if (e.pointerId === lookId) { me.yaw = wrapAngle(me.yaw - (e.clientX - lx) * .0055 * sens); me.pitch = clamp(me.pitch - (e.clientY - ly) * .004 * sens, -1.2, 1.2); lx = e.clientX; ly = e.clientY; }
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, e => { if (e.pointerId === stickId) endStick(); if (e.pointerId === lookId) lookId = null; });
for (const k of SKILL_KEYS) {
  const button = $('sk-' + k);
  button.addEventListener('pointerdown', e => {
    e.preventDefault(); unlock(); useSkill(k);
    button.classList.add('pressed'); clearTimeout(button.pressTimer);
    button.pressTimer = setTimeout(() => button.classList.remove('pressed'), 140);
  });
  button.addEventListener('click', e => { if (e.detail === 0) { unlock(); useSkill(k); } });
}

// ───────── 按鈕 ─────────
$('startB').onclick = () => { unlock(); if (inRoom() && !G.host) return; hostStart(G.pick); };
$('chPrev').onclick = () => pickChapter(-1); $('chNext').onclick = () => pickChapter(1);
$('exitB').onclick = goBack;
$('shopB').onclick = () => openShop('weapon'); $('mWeaponB').onclick = () => openShop('weapon'); $('mSkillB').onclick = () => openShop('skill'); $('talentB').onclick = () => openShop('talent');
$('boardB').onclick = openBoard; $('boardX').onclick = () => { $('board').hidden = true; };
$('shopX').onclick = closeShop;
$('skinPrev').onclick = () => changeSkin(-1); $('skinNext').onclick = () => changeSkin(1);
{ const nick = $('nickIn'); nick.value = read(NICK_KEY, ''); nick.placeholder = store.me.name || '同事'; nick.oninput = () => write(NICK_KEY, cleanName(nick.value)); nick.onchange = () => { hello(); drawLobby(); }; }
$('coopB').onclick = () => { $('netBox').hidden = !$('netBox').hidden; if (!$('netBox').hidden) setTimeout(() => $('netBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30); else if (inRoom()) leaveRoom(''); };
$('qmB').onclick = () => enter('quick'); $('mkB').onclick = () => enter('create');
$('joinB').onclick = () => { const c = $('joinIn').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) { $('netSt').textContent = '房間碼是 6 個字'; return; } enter('join', c); };
$('joinIn').onkeydown = e => { if (e.key === 'Enter') $('joinB').click(); };
$('netCancel').onclick = () => leaveRoom('');
$('cpLink').onclick = async () => {
  const link = location.origin + location.pathname + '?room=' + G.link?.room;
  try { await navigator.clipboard.writeText(link); toast('邀請連結已複製'); } catch (e) { $('netSt').textContent = link; }
};
$('pauseB').onclick = openPause; $('resumeB').onclick = closePause; $('hudShopB').onclick = () => openShop(); $('breakShopB').onclick = () => openShop(); $('pauseShopB').onclick = () => openShop();
$('skipB').onclick = () => { G.horde?.skip(); if (VIEW === 'fps' && !touch) askLock(); };
$('quitB').onclick = () => { store.sync(); if (inRoom()) leaveRoom(''); else toMenu(); };
$('ovAgain').onclick = () => hostStart(G.ch);
$('ovNext').onclick = () => hostStart(G.pick);
$('ovShop').onclick = () => openShop();
$('ovMenu').onclick = () => { if (inRoom()) leaveRoom(''); else toMenu(); };
{
  const music$ = $('optMusic'), sfx$ = $('optSfx'), voice$ = $('optVoice'), auto$ = $('optAuto'), sens$ = $('optSens');
  music$.value = Math.round(music.vol * 100); music$.oninput = () => music.set(music$.value / 100);
  sfx$.checked = opts.sfx; sfx$.onchange = () => setOpt('sfx', sfx$.checked);
  voice$.checked = opts.voice; voice$.onchange = () => setOpt('voice', voice$.checked);
  auto$.checked = autoFire; auto$.onchange = () => { autoFire = auto$.checked; write('emcFpsAuto', autoFire ? '1' : '0'); };
  sens$.value = Math.round(sens * 100); sens$.oninput = () => { sens = sens$.value / 100; write('emcFpsSens', String(sens)); };
}
for (const id of ['menu', 'shop', 'pause', 'over', 'board']) $(id).addEventListener('pointerdown', unlock);
addEventListener('pagehide', () => store.sync(true));

store.onChange(() => { if (G.screen === 'menu') drawMenu(); if (!$('shop').hidden) shop.draw(); });
function resize() { view.resize(Math.max(280, innerWidth), Math.max(240, innerHeight)); }
addEventListener('resize', resize); resize();
cloudReady.then(() => { portraitSkin = ''; drawMenu(); hello(); });
$('menuHero').prepend(artImage('cover', undefined, undefined, '', 'cover-art'));
$('menuHero').querySelector('h1').append(artImage('scene', 'logo', undefined, '', 'menu-logo'));
document.querySelectorAll('.coin').forEach(node => node.prepend(artImage('coin')));
document.querySelectorAll('.gem').forEach(node => node.prepend(artImage('gem')));
$('ovCoins').before(artImage('coin', undefined, undefined, '', 'result-coin'));
$('ovGems').before(artImage('gem', undefined, undefined, '', 'result-coin'));
setupSkillButtons(); drawMenu();
void preloadAllArt();
store.sync();
{ const room = (Q.get('room') || '').toUpperCase(); if (/^[A-Z0-9]{6}$/.test(room)) { $('netBox').hidden = false; $('joinIn').value = room; $('netSt').textContent = `受邀加入房間 ${room}：按「加入」`; $('joinB').classList.add('pulse'); } }

let before = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - before) / 1000)); before = now;
  step(dt); updateHud(dt); drawFrame(dt);
}
requestAnimationFrame(frame);
// 房主切到別的視窗時，瀏覽器會停掉畫面更新；連線中改用計時器讓怪物繼續動
setInterval(() => { if (document.hidden && inRoom() && playing()) { const now = performance.now(); let left = Math.min(1, (now - before) / 1000); before = now; while (left > 0) { step(Math.min(.05, left)); left -= .05; } } }, 100);

if (Q.has('debug')) window.FPS = {
  G, D, get me() { return me; }, mobs, store, view, step, useSkill, openShop, onEvent, hostStart, showResult, drawMenu,
  run(seconds, dt = .05) { for (let t = 0; t < seconds; t += dt) { step(dt); updateHud(dt); } drawFrame(dt); },
  draw() { hudT = 0; updateHud(.1); drawFrame(.016); },
};
