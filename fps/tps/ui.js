// 介面：主選單（角色、武器、椅子技能）、椅子工坊（永久升級、解鎖、Perk）、升級三選一、暫停、結算。
import * as C from './config.js';
import { sfx } from '../audio.js?v=10';
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const face = name => `../pixel-plaza/sprites-hd/${encodeURIComponent(name)}.webp`;
const KIND_NAME = { weapon: '武器', element: '元素', orbit: '環繞', chair: '椅子', body: '生存', side: '副武器', evolve: '進化' };

export function createUI(h) {
  const { store } = h;
  const save = () => store.get(), set = s => store.set(s);

  function drawMenu() {
    const s = save();
    $('who').textContent = store.who === '_guest' ? '訪客（紀錄只存在這台裝置）' : store.who;
    $('menuCoins').textContent = s.coins;
    const chars = $('chars'); chars.innerHTML = '';
    for (const id of C.CHAR_IDS) {
      const c = C.CHARS[id], b = el('button', id === s.char ? 'on' : '');
      b.type = 'button';
      const f = el('i', 'face'); f.style.backgroundImage = `url("${face(id)}")`;
      b.append(f, el('div', '', `<b>${id}</b><span>${c.passive}<br>大絕：${c.ult.n}</span>`));
      b.onclick = () => { set({ ...save(), char: id }); drawMenu(); h.onPreview(); };
      chars.append(b);
    }
    const weps = $('weps'); weps.innerHTML = '';
    for (const id of C.WEAPON_IDS) {
      const w = C.WEAPONS[id], own = s.weapons.includes(id), b = el('button', (id === s.weapon ? 'on' : '') + (own ? '' : ' lock'), own ? w.name : `${w.name}（工坊解鎖）`);
      b.type = 'button'; b.title = w.desc;
      b.onclick = () => { if (!own) return openShop('wep'); set({ ...save(), weapon: id }); drawMenu(); h.onPreview(); };
      weps.append(b);
    }
    const sk = $('skills'); sk.innerHTML = '';
    for (const [id, k] of Object.entries(C.CHAIR_SKILLS)) {
      const own = s.skills.includes(id), b = el('button', (id === s.skill ? 'on' : '') + (own ? '' : ' lock'), own ? k.name : `${k.name}（工坊解鎖）`);
      b.type = 'button'; b.title = k.desc;
      b.onclick = () => { if (!own) return openShop('skill'); set({ ...save(), skill: id }); drawMenu(); };
      sk.append(b);
    }
    $('perkLine').textContent = s.equip.length ? '帶著的 Perk：' + s.equip.map(p => C.PERKS[p].name).join('、') : `Perk 欄位 ${s.slots} 格（在椅子工坊購買、裝備）`;
  }

  // ───── 椅子工坊 ─────
  let tab = 'up';
  function openShop(t = tab) { tab = t; $('shop').hidden = false; drawShop(); }
  function buy(cost, next) { const s = save(); if (s.coins < cost) { sfx.no(); return; } set({ ...next, coins: s.coins - cost }); sfx.buy(); drawShop(); drawMenu(); }
  function drawShop() {
    const s = save(), list = $('shopList'); list.innerHTML = ''; $('shopCoins').textContent = s.coins;
    for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.t === tab);
    const item = (title, desc, pips, max, btn, on, cls = '') => {
      const row = el('div', 'item'), d = el('div', '', `<b>${title}</b><span>${desc}</span>`);
      if (max) { const p = el('div', 'pips'); for (let i = 0; i < max; i++) p.append(el('i', i < pips ? 'on' : '')); d.append(p); }
      const b = el('button', cls, btn); b.type = 'button'; if (!on) b.disabled = true; else b.onclick = on;
      row.append(d, b); list.append(row);
    };
    if (tab === 'up') for (const [id, u] of Object.entries(C.CHAIR_UP)) {
      const l = s.up[id] || 0, cost = C.upCost(l), max = l >= u.max;
      item(u.name, `${u.label} +${Math.round(u.per * 100 * l)}%（每級 +${Math.round(u.per * 100)}%）`, l, u.max, max ? '已滿級' : `<span class="coin">${cost}</span>`, max ? null : () => buy(cost, { ...s, up: { ...s.up, [id]: l + 1 } }));
    }
    if (tab === 'wep') for (const id of C.WEAPON_IDS) {
      const w = C.WEAPONS[id], own = s.weapons.includes(id);
      item(w.name, w.desc, 0, 0, own ? (s.weapon === id ? '使用中' : '裝備') : `<span class="coin">${w.price}</span>`, own ? (s.weapon === id ? null : () => { set({ ...s, weapon: id }); drawShop(); drawMenu(); h.onPreview(); }) : () => buy(w.price, { ...s, weapons: [...s.weapons, id], weapon: id }), own ? 'ghost' : '');
    }
    if (tab === 'skill') for (const [id, k] of Object.entries(C.CHAIR_SKILLS)) {
      const own = s.skills.includes(id);
      item(k.name, `${k.desc}（冷卻 ${k.cd} 秒）`, 0, 0, own ? (s.skill === id ? '使用中' : '裝備') : `<span class="coin">${k.price}</span>`, own ? (s.skill === id ? null : () => { set({ ...s, skill: id }); drawShop(); drawMenu(); }) : () => buy(k.price, { ...s, skills: [...s.skills, id], skill: id }), own ? 'ghost' : '');
    }
    if (tab === 'perk') {
      if (s.slots < 2) item('第二格 Perk 欄位', '同時帶兩個 Perk 進場', 0, 0, `<span class="coin">${C.SLOT_PRICE}</span>`, () => buy(C.SLOT_PRICE, { ...s, slots: 2 }));
      for (const [id, p] of Object.entries(C.PERKS)) {
        const own = s.perks.includes(id), on = s.equip.includes(id);
        if (!own) item(p.name, p.desc, 0, 0, `<span class="coin">${p.price}</span>`, () => buy(p.price, { ...s, perks: [...s.perks, id] }));
        else item(p.name + (on ? '（已帶上）' : ''), p.desc, 0, 0, on ? '卸下' : '帶上', () => {
          let eq = s.equip.filter(x => x !== id);
          if (!on) { eq.push(id); if (eq.length > s.slots) eq = eq.slice(-s.slots); }
          set({ ...s, equip: eq }); drawShop(); drawMenu();
        }, 'ghost');
      }
    }
  }
  $('shopTabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { tab = t; drawShop(); } };
  $('shopX').onclick = () => { $('shop').hidden = true; };
  $('shopBtn').onclick = () => openShop();
  $('helpBtn').onclick = () => { $('help').hidden = false; };
  $('helpX').onclick = () => { $('help').hidden = true; };
  $('go').onclick = () => h.onStart();
  $('again').onclick = () => { $('result').hidden = true; h.onStart(); };
  $('toMenu').onclick = () => { $('result').hidden = true; h.onMenu(); };
  $('resume').onclick = () => h.onResume();
  $('quit').onclick = () => { $('pause').hidden = true; h.onQuit(); };
  $('reroll').onclick = () => h.onReroll();
  addEventListener('keydown', e => {
    if ($('levelup').hidden) return;
    const n = +e.key; if (n >= 1 && n <= 3) { const b = $('luCards').children[n - 1]; b?.click(); }
    if (e.key.toLowerCase() === 'r') h.onReroll();
  });

  // ───── 升級三選一 ─────
  function cardInfo(id, st) {
    if (id === 'heal') return { kind: 'body', name: '便當補給', d: '回 30% 血', l: 0, max: 0 };
    if (id.startsWith('side:')) {
      const w = id.slice(5), l = st.sides[w] || 0;
      return { kind: 'side', name: (l ? '' : '加裝 ') + C.WEAPONS[w].name, d: l ? `副武器火力 +${C.SIDE_LV * 100}%` : `掛在椅背上自動射擊（${C.WEAPONS[w].desc}）`, l, max: 5 };
    }
    const u = C.UPGRADES[id], l = st.lv[id] || 0;
    return { kind: u.kind, name: u.name, d: u.d(l + 1), l, max: u.max };
  }
  let lockUntil = 0;
  function levelUp(offer, st, lv, rerolls) {
    $('levelup').hidden = false; $('luLv').textContent = `Lv ${lv}`;
    const box = $('luCards'); box.innerHTML = '';
    lockUntil = performance.now() + 350;   // 避免連點誤選
    offer.forEach((id, i) => {
      const c = cardInfo(id, st), b = el('button'); b.type = 'button';
      const color = C.KIND_COLOR[c.kind];
      b.style.setProperty('--kc', color);
      b.append(el('span', 'tag', KIND_NAME[c.kind]), el('b', '', c.name), el('span', '', c.d));
      if (id === 'dmg' || id === 'rate') { const o = id === 'dmg' ? 'rate' : 'dmg'; if ((st.lv[id] || 0) + 1 >= C.UPGRADES[id].max && (st.lv[o] || 0) >= C.UPGRADES[o].max && !st.evolved) b.append(el('em', '', '選了就會進化！')); }
      if (c.max) { const p = el('div', 'pips'); for (let k = 0; k < c.max; k++) p.append(el('i', k < c.l ? 'on' : k === c.l ? 'new' : '')); b.append(p); }
      b.querySelector('.tag').style.background = color;
      b.onclick = () => { if (performance.now() < lockUntil) return; h.onPick(id); };
      box.append(b);
    });
    $('rerollN').textContent = rerolls; $('reroll').disabled = rerolls <= 0;
  }
  function pause(S) {
    $('pause').hidden = false;
    const b = $('pauseBuild'); b.innerHTML = '';
    b.append(el('span', '', `${S.char}・${C.WEAPONS[S.weapon].name}${S.up.evolved ? '（進化）' : ''}`));
    for (const [id, l] of Object.entries(S.up.lv)) b.append(el('span', '', `${C.UPGRADES[id].name} ${l}`));
    for (const [id, l] of Object.entries(S.up.sides)) b.append(el('span', '', `${C.WEAPONS[id].name} ${l}`));
  }
  function result(r) {
    $('result').hidden = false;
    $('resTitle').textContent = r.win ? '準時下班！全部攻克' : r.quit ? '提早下班' : '被工作淹沒了';
    const m = Math.floor(r.time / 60), s = Math.floor(r.time % 60);
    $('resBody').innerHTML = `打到：<b>${r.floor}</b><br>攻克樓層：<b>${r.floors}</b> / 3<br>等級：<b>Lv ${r.lv}</b>・擊倒：<b>${r.kills}</b><br>時間：<b>${m} 分 ${s} 秒</b><br>拿到金幣：<span class="coin">${r.coins}</span>（回選單在椅子工坊使用）`;
  }
  return {
    showMenu() { drawMenu(); $('menu').hidden = false; },
    hideMenu() { $('menu').hidden = true; $('shop').hidden = true; $('help').hidden = true; },
    levelUp, closeLevelUp() { $('levelup').hidden = true; }, pause, closePause() { $('pause').hidden = true; }, result,
  };
}
