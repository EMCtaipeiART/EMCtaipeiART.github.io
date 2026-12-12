// 介面：主選單（主武器、椅子、椅子技能、加班難度）、椅子工坊（零件、椅子、武器與熟練、技能、Perk）、升級三選一、暫停、結算。
// 人物會自動套用登入帳號，所以選單不再選角色。花費都是小遊戲共用的遊戲幣，解鎖與升級上限看職級。
import * as C from './config.js?v=3';
import { sfx } from './sfx.js?v=2';
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const KIND_NAME = { weapon: '武器', element: '元素', orbit: '環繞', chair: '椅子', body: '生存', side: '副武器', evolve: '進化' };
const nf = v => Number(v).toLocaleString('en-US');
const hex = c => '#' + c.toString(16).padStart(6, '0');

export function createUI(h) {
  const { store } = h;
  const save = () => store.get(), set = s => store.set(s);
  const rankNow = () => C.rankOf(save().exp);
  const lockTag = r => `<em class="lockTag">職級 ${r} 解鎖</em>`;

  function drawMenu() {
    const s = save(), R = rankNow();
    $('who').textContent = store.who === '_guest' ? '訪客（沒登入：紀錄只存在這台裝置，也領不到遊戲幣）' : `${store.who}${h.model ? '' : '（還沒有 3D 人物，先坐代班假人）'}`;
    $('menuCoins').textContent = nf(s.coins);
    $('rankName').textContent = `職級 ${R.rank}・${C.rankTitle(R.rank)}`;
    $('rankExp').textContent = R.need ? `年資 ${nf(R.into)} / ${nf(R.need)}` : '已達最高職級';
    $('rankBar').style.width = (R.need ? R.into / R.need * 100 : 100) + '%';
    const weps = $('weps'); weps.innerHTML = '';
    for (const id of C.WEAPON_IDS) {
      const w = C.WEAPONS[id], own = s.weapons.includes(id), ml = s.mast[id] || 0;
      const b = el('button', (id === s.weapon ? 'on' : '') + (own ? '' : ' lock'), own ? w.name + (ml ? `<small>熟練 ${ml}</small>` : '') : `${w.name}<small>${R.rank >= w.rank ? '工坊購買' : '職級 ' + w.rank}</small>`);
      b.type = 'button'; b.title = w.desc;
      b.onclick = () => { if (!own) return openShop('wep'); set({ ...save(), weapon: id }); drawMenu(); h.onPreview(); };
      weps.append(b);
    }
    const chairs = $('chairs'); chairs.innerHTML = '';
    for (const id of C.CHAIR_IDS) {
      const c = C.CHAIRS[id], own = s.chairs.includes(id), b = el('button', (id === s.chair ? 'on' : '') + (own ? '' : ' lock'));
      b.type = 'button';
      const sw = el('i', 'sw'); sw.style.background = hex(c.color);
      b.append(sw, el('div', '', `<b>${c.name}</b><span>${c.passive}<br>大絕：${c.ult.n}</span>${own ? '' : R.rank >= c.rank ? '<em class="lockTag">工坊購買</em>' : lockTag(c.rank)}`));
      b.onclick = () => { if (!own) return openShop('chair'); set({ ...save(), chair: id }); drawMenu(); h.onPreview(); };
      chairs.append(b);
    }
    const sk = $('skills'); sk.innerHTML = '';
    for (const [id, k] of Object.entries(C.CHAIR_SKILLS)) {
      const own = s.skills.includes(id), b = el('button', (id === s.skill ? 'on' : '') + (own ? '' : ' lock'), own ? k.name : `${k.name}<small>${R.rank >= k.rank ? '工坊購買' : '職級 ' + k.rank}</small>`);
      b.type = 'button'; b.title = k.desc;
      b.onclick = () => { if (!own) return openShop('skill'); set({ ...save(), skill: id }); drawMenu(); };
      sk.append(b);
    }
    const ot = $('otLine'); ot.innerHTML = '';
    if (s.ot > 0) {
      ot.append(el('span', '', '加班難度'));
      const sel = el('select'); sel.id = 'otSel';
      for (let i = 0; i <= s.ot; i++) { const o = el('option', '', i ? `加班 ${i}（怪物血量 +${Math.round(18 * i)}%、遊戲幣 +${8 * i}%、年資 +${10 * i}%）` : '正常上班'); o.value = i; if (i === s.otSel) o.selected = true; sel.append(o); }
      sel.onchange = () => { set({ ...save(), otSel: +sel.value }); };
      ot.append(sel);
    } else ot.append(el('span', 'muted', '打通 3 層樓後開放「加班難度」，越難拿越多遊戲幣與年資'));
    $('perkLine').textContent = s.equip.length ? '帶著的 Perk：' + s.equip.map(p => C.PERKS[p].name).join('、') : `Perk 欄位 ${s.slots} 格（在椅子工坊購買、裝備）`;
  }

  // ───── 椅子工坊 ─────
  let tab = 'up';
  function openShop(t = tab) { tab = t; $('shop').hidden = false; drawShop(); }
  function buy(cost, next) {
    const s = save(); if (s.coins < cost) { sfx.no(); return; }
    set({ ...next, coins: s.coins - cost }); sfx.buy(); drawShop(); drawMenu(); h.onSpend?.();
  }
  function drawShop() {
    const s = save(), R = rankNow(), list = $('shopList'); list.innerHTML = ''; $('shopCoins').textContent = nf(s.coins);
    $('shopRank').textContent = `職級 ${R.rank}・${C.rankTitle(R.rank)}`;
    for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.t === tab);
    const coin = c => `<span class="coin">${nf(c)}</span>`;
    const item = (title, desc, pips, max, btn, on, cls = '', cap = 0) => {
      const row = el('div', 'item'), d = el('div', '', `<b>${title}</b><span>${desc}</span>`);
      if (max) { const p = el('div', 'pips' + (max > 10 ? ' fine' : '')); for (let i = 0; i < max; i++) p.append(el('i', i < pips ? 'on' : cap && i >= cap ? 'cap' : '')); d.append(p); }
      const b = el('button', cls, btn); b.type = 'button'; if (!on) b.disabled = true; else b.onclick = on;
      row.append(d, b); list.append(row);
    };
    const locked = r => `職級 ${r}`;
    if (tab === 'up') {
      const cap = C.partCap(R.rank);
      list.append(el('p', 'note', `零件目前最多升到 ${cap} 級（職級越高上限越高，職級 54 全開）`));
      for (const [id, u] of Object.entries(C.CHAIR_UP)) {
        const l = s.up[id] || 0, cost = C.upCost(l), max = l >= u.max, capped = l >= cap;
        const val = id === 'head' ? (u.per * 100 * l).toFixed(1) : Math.round(u.per * 100 * l);
        item(`${u.name}<small> Lv ${l}</small>`, `${u.label} +${val}%`, l, u.max, max ? '已滿級' : capped ? '需要更高職級' : coin(cost), max || capped ? null : () => buy(cost, { ...s, up: { ...s.up, [id]: l + 1 } }), '', cap);
      }
    }
    if (tab === 'chair') for (const id of C.CHAIR_IDS) {
      const c = C.CHAIRS[id], own = s.chairs.includes(id), ok = R.rank >= c.rank;
      item(c.name, `${c.passive}・大絕「${c.ult.n}」：${c.ult.d}`, 0, 0, own ? (s.chair === id ? '使用中' : '換上') : ok ? coin(c.price) : locked(c.rank), own ? (s.chair === id ? null : () => { set({ ...s, chair: id }); drawShop(); drawMenu(); h.onPreview(); }) : ok ? () => buy(c.price, { ...s, chairs: [...s.chairs, id], chair: id }) : null, own ? 'ghost' : '');
    }
    if (tab === 'wep') {
      const cap = C.mastCap(R.rank);
      list.append(el('p', 'note', `武器熟練度每級傷害 +${C.MASTERY.per * 100}%，目前最多 ${cap} 級`));
      for (const id of C.WEAPON_IDS) {
        const w = C.WEAPONS[id], own = s.weapons.includes(id), ok = R.rank >= w.rank, ml = s.mast[id] || 0;
        if (!own) { item(w.name, w.desc, 0, 0, ok ? coin(w.price) : locked(w.rank), ok ? () => buy(w.price, { ...s, weapons: [...s.weapons, id], weapon: id }) : null); continue; }
        const cost = C.mastCost(ml), max = ml >= C.MASTERY.max, capped = ml >= cap;
        item(`${w.name}<small> 熟練 ${ml}</small>${s.weapon === id ? '<small>（使用中）</small>' : ''}`, `${w.desc}・傷害 +${Math.round(ml * C.MASTERY.per * 100)}%`, ml, C.MASTERY.max, max ? '已滿級' : capped ? '需要更高職級' : coin(cost), max || capped ? null : () => buy(cost, { ...s, mast: { ...s.mast, [id]: ml + 1 } }), '', cap);
      }
    }
    if (tab === 'skill') for (const [id, k] of Object.entries(C.CHAIR_SKILLS)) {
      const own = s.skills.includes(id), ok = R.rank >= k.rank;
      item(k.name, `${k.desc}（冷卻 ${k.cd} 秒）`, 0, 0, own ? (s.skill === id ? '使用中' : '裝備') : ok ? coin(k.price) : locked(k.rank), own ? (s.skill === id ? null : () => { set({ ...s, skill: id }); drawShop(); drawMenu(); }) : ok ? () => buy(k.price, { ...s, skills: [...s.skills, id], skill: id }) : null, own ? 'ghost' : '');
    }
    if (tab === 'perk') {
      const next = C.SLOTS[s.slots];
      if (next) item(`第 ${s.slots + 1} 格 Perk 欄位`, '多帶一個 Perk 進場', 0, 0, R.rank >= next.rank ? coin(next.price) : locked(next.rank), R.rank >= next.rank ? () => buy(next.price, { ...s, slots: s.slots + 1 }) : null);
      for (const [id, p] of Object.entries(C.PERKS)) {
        const own = s.perks.includes(id), on = s.equip.includes(id), ok = R.rank >= p.rank;
        if (!own) item(p.name, p.desc, 0, 0, ok ? coin(p.price) : locked(p.rank), ok ? () => buy(p.price, { ...s, perks: [...s.perks, id] }) : null);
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
  $('helpBtn').onclick = () => { $('help').hidden = false; h.onHelp?.(); };
  $('helpX').onclick = () => { $('help').hidden = true; };
  $('go').onclick = () => h.onStart();
  $('again').onclick = () => { $('result').hidden = true; if (h.inCoop?.()) h.onMenu(); else h.onStart(); };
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
    b.append(el('span', '', `${C.CHAIRS[S.chair].name}・${C.WEAPONS[S.weapon].name}${S.up.evolved ? '（進化）' : ''}`));
    for (const [id, l] of Object.entries(S.up.lv)) b.append(el('span', '', `${C.UPGRADES[id].name} ${l}`));
    for (const [id, l] of Object.entries(S.up.sides)) b.append(el('span', '', `${C.WEAPONS[id].name} ${l}`));
    $('pauseCoop').hidden = !S.coop;
  }
  function result(r) {
    $('result').hidden = false;
    $('resTitle').textContent = r.win ? '準時下班！全部攻克' : r.quit ? (r.reason || '提早下班') : '被工作淹沒了';
    const m = Math.floor(r.time / 60), s = Math.floor(r.time % 60);
    $('resBody').innerHTML = `打到：<b>${r.floor}</b>${r.ot ? `（加班 ${r.ot}）` : ''}${r.coop ? `・${r.n} 人合作` : ''}<br>攻克樓層：<b>${r.floors}</b> / 3<br>等級：<b>Lv ${r.lv}</b>・擊倒：<b>${nf(r.kills)}</b><br>時間：<b>${m} 分 ${s} 秒</b><br>遊戲幣：<span class="coin">+${nf(r.coins)}</span>${r.logged ? '' : '（沒登入，只存在這台裝置）'}<br>年資：<b>+${nf(r.exp)}</b>`
      + (r.rankUp ? `<div class="up">升上職級 ${r.rankUp}・${C.rankTitle(r.rankUp)}！工坊有新東西可以解鎖</div>` : '')
      + (r.newOt ? `<div class="up">開放加班難度 ${r.newOt}</div>` : '');
    $('again').textContent = r.coop ? '回到房間' : '再來一局';
  }
  return {
    showMenu() { drawMenu(); $('menu').hidden = false; },
    refresh() { if (!$('menu').hidden) drawMenu(); if (!$('shop').hidden) drawShop(); },
    hideMenu() { $('menu').hidden = true; $('shop').hidden = true; $('help').hidden = true; },
    levelUp, closeLevelUp() { $('levelup').hidden = true; }, pause, closePause() { $('pause').hidden = true; }, result,
  };
}
