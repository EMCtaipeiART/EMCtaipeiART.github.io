// 商店：武器升級與突破、技能搭配與升級、用結晶解鎖能力。規則都在 data.js 的 shop()。
import * as D from './data.js?v=10';
import { artImage } from './art.js?v=10';
import { el, coinLabel, gemLabel, lvText, statusTag } from './ui.js?v=10';

const { WEAPONS, PACKS, TALENTS, STATUS, SKILL_KEYS, TIER_LV, SKILL_MAX, fmt } = D;
const RANKS = ['單體', '群體', '射程'];
const $ = id => document.getElementById(id);
const hex = c => '#' + c.toString(16).padStart(6, '0');

export function createShop({ store, sfx, toast, touch, changed }) {
  let tab = 'weapon';
  const slotName = k => k === 'q' ? '大招' : touch ? (k === 'e' ? '招式 1' : '招式 2') : k === 'e' ? 'E' : 'Shift';

  function act(action, id, arg) {
    const before = store.getSave(), next = D.shop(before, action, id, arg);
    if (typeof next === 'string') { sfx.no(); toast(next); return; }
    store.setSave(next);
    if (D.coins(next) !== D.coins(before) || D.gemsLeft(next) !== D.gemsLeft(before)) sfx.buy();
    if (action === 'upgrade' && D.tierOf(next.lv[id]) > D.tierOf(before.lv[id])) {
      const tier = D.tierOf(next.lv[id]);
      sfx.clear(); toast(`突破成功！${WEAPONS[id].name} ★${tier} ${D.tierLook(tier).name}`);
    }
    changed(before); draw();
  }
  function button(label, cls, fn, { disabled = false, cost, gems } = {}) {
    const b = el('button', 'btn ' + cls, label); b.type = 'button'; b.disabled = disabled; b.onclick = fn;
    if (cost !== undefined) b.append(' ', coinLabel(cost));
    if (gems) b.append(' ', gemLabel(gems));
    return b;
  }
  const header = (art, title, sub, state) => {
    const head = el('div', 'ih'), text = el('div');
    text.append(el('b', '', title), el('small', '', sub), el('em', 'item-state', state)); head.append(art, text);
    return head;
  };

  function weaponCard(save, money, gems, [id, w]) {
    const lv = save.lv[id] || 0, using = save.w === id, tier = D.tierOf(lv || 1), look = D.tierLook(tier);
    const card = el('div', 'item kind-weapon' + (using ? ' using' : '') + (lv ? '' : ' locked') + (look ? ' tiered' : ''));
    if (look) card.style.setProperty('--tier', hex(look.color));
    card.append(header(artImage('weapon', id, undefined, '', 'big'), w.name, lv ? lvText(lv) + (look ? `　${look.name}` : '') : '尚未購買', using ? '裝備中' : lv ? '已擁有' : '未擁有'));
    card.append(el('p', '', w.desc));
    // 這一階的 10 格進度
    const meter = el('div', 'meter');
    for (let i = 1; i <= TIER_LV; i++) meter.append(el('i', (lv && tier * TIER_LV + i <= lv ? 'on' : '') + (i === TIER_LV || (!tier && i === 5) ? ' star' : '')));
    const at = lv || 1, per = n => fmt(D.weaponStats(id, n).dmg);
    const dps = el('p', 'dps', `${w.kind === 'shotgun' ? '每顆' : '每發'}傷害 ${per(at)}${lv && lv < D.MAX_LV ? ` → 升級後 ${per(lv + 1)}` : ''}`);
    // 三項強弱各 5 顆，和這把怕什麼狀態
    const ratings = el('div', 'ratings');
    RANKS.forEach((name, i) => {
      const row = el('span'), dots = el('u'); for (let n = 0; n < 5; n++) dots.append(el('i', n < w.rank[i] ? 'on' : ''));
      dots.setAttribute('aria-label', `${w.rank[i]}／5`); row.append(el('b', '', name), dots); ratings.append(row);
    });
    const ready = D.comboRefs(id, save.sl).map(ref => D.skillOf(ref).def.n);
    const combo = el('div', 'combo-box' + (ready.length ? ' ready' : ''));
    const line = el('span', ''); line.append('打', statusTag(w.combo.on), `的怪 傷害 +${Math.round(w.combo.bonus * 100)}%`);
    combo.append(line, el('small', '', ready.length ? `目前搭配可觸發：${ready.join('、')}` : `目前三招都上不了「${STATUS[w.combo.on].n}」，到「技能」換一招`));
    const perks = el('p', 'miles', tier ? `★${tier} 效果：${D.tierPerk(tier)}` : `Lv5 ${w.m5}　Lv${TIER_LV} ${w.m10}`);
    const nextAt = (tier + 1) * TIER_LV;
    const goal = el('p', 'miles', `Lv${nextAt} 之後可突破 ★${tier + 1}：換外型、傷害大增、${D.tierPerk(tier + 1)}`);
    card.append(ratings, combo, meter, dps, perks, goal);
    const acts = el('div', 'acts');
    if (!lv) acts.append(button('購買', 'gold', () => act('weapon', id), { disabled: money < w.price, cost: w.price }));
    else {
      acts.append(button(using ? '使用中' : '裝備', using ? 'ghost' : '', () => act('weapon', id), { disabled: using }));
      const cost = D.upgradeCost(lv), need = D.upgradeGems(lv);
      if (lv >= D.MAX_LV) acts.append(button('已滿級', 'ghost', null, { disabled: true }));
      else if (need) acts.append(button(`突破 ★${tier + 1}`, 'gold', () => act('upgrade', id), { disabled: money < cost || gems < need, cost, gems: need }));
      else {
        acts.append(button('升級', 'gold', () => act('upgrade', id), { disabled: money < cost, cost }));
        if ((lv + 1) % TIER_LV && money >= cost + D.upgradeCost(lv + 1)) acts.append(button('連升', 'combo', () => act('upgrade', id, 'max')));
      }
      if (need && gems < need) goal.textContent = `還差 ${need - gems} 顆魔王結晶才能突破（打魔王、首次通關、每日任務可以拿）`;
    }
    card.append(acts);
    return card;
  }

  function loadoutBox(save) {
    const box = el('div', 'loadout-box'); box.append(el('b', 'box-title', '目前的三顆技能鈕（可跨技能包自由搭配）'));
    const row = el('div', 'slots');
    for (const k of SKILL_KEYS) {
      const s = D.skillOf(save.sl[k]), cell = el('div', 'slot-now');
      const text = el('div'); text.append(el('small', '', slotName(k)), el('b', '', s.def.n), el('span', '', `Lv${save.sk[s.ref] || 1}`));
      const tags = el('p', 'tags'); for (const id of s.def.st || []) tags.append(statusTag(id, id === WEAPONS[save.w].combo.on));
      text.append(tags); cell.append(artImage('skill', s.pk, s.k), text); row.append(cell);
    }
    const on = WEAPONS[save.w].combo.on, ready = D.comboRefs(save.w, save.sl).map(ref => D.skillOf(ref).def.n);
    box.append(row, el('p', 'combo-note', ready.length ? `聯動：${ready.join('、')}上「${STATUS[on].n}」→ ${WEAPONS[save.w].name}傷害 +${Math.round(WEAPONS[save.w].combo.bonus * 100)}%` : `手上的${WEAPONS[save.w].name}怕「${STATUS[on].n}」，裝一招能上${STATUS[on].n}的技能會強很多`));
    return box;
  }
  function packCard(save, money, [id, p]) {
    const own = save.packs.includes(id), card = el('div', 'item kind-pack' + (own ? '' : ' locked'));
    const worn = SKILL_KEYS.filter(k => D.skillOf(save.sl[k]).pk === id).length;
    card.append(header(artImage('pack', id, undefined, '', 'big'), p.name, p.desc, !own ? '未擁有' : worn ? `裝備 ${worn} 招` : '已擁有'));
    const list = el('ul');
    for (const k of SKILL_KEYS) {
      const ref = `${id}.${k}`, def = p[k], lv = save.sk[ref] || 1, li = el('li');
      const info = el('div', 'skill-info');
      const name = el('b', '', def.n); name.append(el('em', '', (k === 'q' ? '大招' : '招式') + (own ? ` Lv${lv}` : '')));
      const tags = el('p', 'tags'); for (const st of def.st || []) tags.append(statusTag(st, st === WEAPONS[save.w].combo.on));
      info.append(name, el('span', '', def.d), tags, el('span', 'now', D.skillSummary(ref, lv)));
      li.append(artImage('skill', id, k, '', 'skill-preview'), info);
      if (own) {
        const acts = el('div', 'skill-acts');
        for (const slot of k === 'q' ? ['q'] : ['e', 's']) {
          const on = save.sl[slot] === ref, b = button(on ? `${slotName(slot)} 使用中` : `放 ${slotName(slot)}`, on ? 'on' : '', () => act('slot', ref, slot), { disabled: on });
          acts.append(b);
        }
        const cost = D.skillCost(lv);
        acts.append(lv >= SKILL_MAX ? button('已滿級', 'ghost', null, { disabled: true }) : button('升級', 'gold', () => act('skill', ref), { disabled: money < cost, cost }));
        li.append(acts);
      }
      list.append(li);
    }
    card.append(list);
    const acts = el('div', 'acts');
    acts.append(!own ? button('購買技能包', 'gold', () => act('pack', id), { disabled: money < p.price, cost: p.price }) : button(worn === 3 ? '整套使用中' : '整套裝備', worn === 3 ? 'ghost' : '', () => act('pack', id), { disabled: worn === 3 }));
    card.append(acts);
    return card;
  }

  function talentCard(save, gems, [id, t]) {
    const lv = save.tal[id] || 0, card = el('div', 'item talent kind-talent' + (lv ? '' : ' locked'));
    const pct = n => `${t.label} +${Math.round(t.per * n * 100)}%`;
    card.append(header(artImage('talent', id, undefined, '', 'big'), t.name, `Lv${lv}／${t.max}`, lv ? '已解鎖' : '未解鎖'));
    card.append(el('p', 'dps', lv >= t.max ? pct(lv) : `${lv ? pct(lv) : `${t.label} +0%`} → +${Math.round(t.per * (lv + 1) * 100)}%`));
    const meter = el('div', 'meter slim'); meter.append(el('u')); meter.firstChild.style.width = lv / t.max * 100 + '%'; card.append(meter);
    const acts = el('div', 'acts'), need = D.talentCost(lv);
    acts.append(lv >= t.max ? button('已滿級', 'ghost', null, { disabled: true }) : button(lv ? '升級' : '解鎖', 'gold', () => act('talent', id), { disabled: gems < need, gems: need }));
    card.append(acts);
    return card;
  }

  function draw() {
    const save = store.getSave(), money = D.coins(save), gems = D.gemsLeft(save);
    $('shopCoins').textContent = fmt(money); $('shopGems').textContent = fmt(gems);
    document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const nodes = tab === 'weapon' ? Object.entries(WEAPONS).map(e => weaponCard(save, money, gems, e))
      : tab === 'skill' ? [loadoutBox(save), ...Object.entries(PACKS).map(e => packCard(save, money, e))]
        : [el('p', 'shop-note', '魔王結晶：打倒魔王、首次通關、每日任務可以拿到。解鎖的能力永久有效。'), ...Object.entries(TALENTS).map(e => talentCard(save, gems, e))];
    $('shopList').replaceChildren(...nodes);
  }
  function open(next) {
    if (next) tab = next;
    $('shop').hidden = false; draw();
  }
  document.querySelectorAll('#shopTabs button').forEach(b => { b.onclick = () => { tab = b.dataset.t; draw(); $('shop').scrollTop = 0; }; });
  return { open, draw };
}
