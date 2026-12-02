// 大廳：看得到每個人的進度與身上的裝備；有人開著房間可以直接加入。
import * as D from './data.js?v=10';
import { artImage } from './art.js?v=10';
import { el, weaponLabel, skillIcons, lvText } from './ui.js?v=10';
import { skinList, loadAtlas } from './view.js?v=10';

const { WEAPONS, TALENTS, fmt } = D;
const $ = id => document.getElementById(id);

// ───────── 頭像：角色圖的第一格裁出頭肩 ─────────
const faces = new Map();
function faceCanvas(skin) {
  const c = el('canvas', 'face'); c.width = c.height = 120;
  const paint = src => c.getContext('2d').drawImage(src, 0, 0);
  let f = faces.get(skin);
  if (!f) {
    f = { done: null, wait: [] }; faces.set(skin, f);
    loadAtlas(skin, false, im => {
      const s = im.height, out = el('canvas'); out.width = out.height = 120;
      out.getContext('2d').drawImage(im, s * 40 / 240, 0, s * 160 / 240, s * 160 / 240, 0, 0, 120, 120);
      f.done = out; f.wait.splice(0).forEach(fn => fn(out));
    });
  }
  if (f.done) paint(f.done); else f.wait.push(paint);
  return c;
}
/** 選過的角色 → 和帳號同名的角色 → 透明人 */
const skinOf = row => { const list = skinList(); return list.includes(row.face) ? row.face : list.includes(row.nick) ? row.nick : '透明人'; };

/** 自己的資料用這台裝置的最新紀錄蓋掉伺服器上的舊資料 */
function myRow(save, nick, face) {
  return { nick, face, ch: save.ch, t: save.t, kills: save.kills, w: save.w, lv: save.lv[save.w] || 1, sl: D.SKILL_KEYS.map(k => save.sl[k]), arms: save.lv, sk: save.sk, tal: save.tal, packs: save.packs, mine: true, online: true };
}
/** 把伺服器給的一列整理成畫面一定畫得出來的樣子 */
function tidy(r) {
  const w = Object.hasOwn(WEAPONS, r.w) ? r.w : 'stapler';
  const sl = Array.isArray(r.sl) ? r.sl.filter(x => D.skillOf(x)) : [];
  return { ...r, nick: String(r.nick || '同事'), w, lv: Math.max(1, r.lv | 0), sl, arms: r.arms || { [w]: r.lv || 1 }, sk: r.sk || {}, tal: r.tal || {} };
}

export function createLobby({ store, myName, mySkin, canJoin, join }) {
  let open = null;   // 詳細資料正在看誰
  function players() {
    const { rows, live } = store.getLobby(), save = store.getSave();
    const list = (rows || []).map(tidy);
    const name = store.me.name, at = list.findIndex(r => r.nick === name);
    if (name && at >= 0) list[at] = { ...list[at], ...myRow(save, name, mySkin()), rank: list[at].rank };
    else list.push({ ...myRow(save, name || myName(), mySkin()), guest: !name });
    return { list, live, rows };
  }
  /** 開著房間的人排最前面，再來是自己，其他照名次 */
  const order = list => [...list].sort((a, b) => !!b.room - !!a.room || !!b.mine - !!a.mine || (a.rank || 999) - (b.rank || 999));
  const progress = r => r.ch ? `通過第 ${r.ch} 章` : '挑戰第 1 章中';
  const statusText = r => r.guest ? '沒登入' : r.room ? '開房中' : r.online ? '在線' : '';

  function head(r) {
    const box = el('span', 'who');
    const face = el('span', 'face-box' + (r.online && !r.mine ? ' online' : '')); face.append(faceCanvas(skinOf(r)));
    if (r.rank) face.append(el('i', 'no', String(r.rank)));
    const text = el('span', 'who-text');
    const name = el('b', '', r.nick); if (r.mine) name.append(el('em', '', '你'));
    text.append(name, el('small', '', progress(r)));
    const state = statusText(r); if (state && !(r.mine && !r.guest)) text.append(el('small', 'state', state));
    box.append(face, text);
    return box;
  }
  const kit = r => { const box = el('span', 'kit'); box.append(weaponLabel(r), skillIcons(r.sl)); return box; };
  const joinButton = r => {
    const b = el('button', 'btn gold join', '加入'); b.type = 'button';
    b.onclick = () => { $('board').hidden = true; join(r.room); };
    return b;
  };
  function card(r) {
    const wrap = el('div', 'pc' + (r.mine ? ' mine' : '') + (r.room ? ' hosting' : ''));
    const b = el('button', 'pc-main'); b.type = 'button'; b.append(head(r), kit(r));
    b.setAttribute('aria-label', `${r.nick}，${progress(r)}，${WEAPONS[r.w].name} 等級 ${r.lv}，查看詳細裝備`);
    b.onclick = () => show(r.nick);
    wrap.append(b);
    if (r.room && !r.mine && canJoin()) wrap.append(joinButton(r));
    return wrap;
  }

  function detail(r) {
    const box = el('div', 'detail');
    const back = el('button', 'btn ghost back', '‹ 回大廳名單'); back.type = 'button'; back.onclick = () => show('');
    const top = el('div', 'detail-top'); top.append(head(r));
    if (r.room && !r.mine && canJoin()) top.append(joinButton(r));
    const facts = el('p', 'sub', [r.t ? `最快通關 ${Math.floor(r.t / 60)}:${String(r.t % 60).padStart(2, '0')}` : '', `累計打倒 ${fmt(r.kills || 0)} 隻`, r.ch ? `下一個挑戰第 ${r.ch + 1} 章` : ''].filter(Boolean).join('・'));
    box.append(back, top, facts);
    const section = (title, items) => { if (!items.length) return; const s = el('div', 'detail-sec'), g = el('div', 'detail-grid'); g.append(...items); s.append(el('b', 'box-title', title), g); box.append(s); };
    const item = (art, name, sub, on) => { const it = el('div', 'gear' + (on ? ' on' : '')), t = el('span'); t.append(el('b', '', name), el('small', '', sub)); it.append(art, t); return it; };
    section('身上的技能', r.sl.map(ref => { const s = D.skillOf(ref); return item(artImage('skill', s.pk, s.k), s.def.n, `${s.k === 'q' ? '大招' : '招式'} Lv${r.sk[ref] || 1}${s.def.st ? `・${s.def.st.map(x => D.STATUS[x].n).join('、')}` : ''}`); }));
    section('擁有的武器', Object.keys(WEAPONS).filter(id => r.arms[id]).map(id => item(artImage('weapon', id), WEAPONS[id].name, lvText(r.arms[id]) + (id === r.w ? '・使用中' : ''), id === r.w)));
    section('能力', Object.entries(TALENTS).filter(([id]) => r.tal[id]).map(([id, t]) => item(artImage('talent', id), t.name, `Lv${r.tal[id]}・${t.label} +${Math.round(t.per * r.tal[id] * 100)}%`)));
    return box;
  }

  function draw() {
    const { list, live, rows } = players(), sorted = order(list);
    const online = list.filter(r => r.online && !r.mine).length;
    $('hallNote').textContent = rows === null ? '讀取中…' : rows === false ? '暫時讀不到大家的資料' : live ? (online ? `${online} 位同事在線` : `${list.length} 位玩家`) : '登入網站可看誰在線上';
    // 內容沒變就不重畫，名單捲到哪裡不會跳掉
    const key = JSON.stringify([sorted, canJoin(), skinList().length]);
    if ($('hallList').dataset.key !== key) { $('hallList').dataset.key = key; $('hallList').replaceChildren(...sorted.map(card)); }
    if ($('board').hidden) return;
    const who = open && list.find(r => r.nick === open);
    const boardKey = key + '|' + (open || '');
    if ($('boardList').dataset.key === boardKey) return;
    $('boardList').dataset.key = boardKey;
    $('boardTitle').textContent = who ? '玩家裝備' : '大廳';
    if (who) { $('boardList').replaceChildren(detail(who)); return; }
    const ranked = [...list].sort((a, b) => (a.rank || 999) - (b.rank || 999));
    $('boardList').replaceChildren(el('p', 'sub', '照通過的章節、通關時間排名；點一個人看他的全部裝備。'), ...ranked.map(card));
  }
  /** 打開完整名單；nick 有值就直接看那個人 */
  function show(nick = '') { open = nick; $('board').hidden = false; $('boardList').dataset.key = ''; draw(); $('board').scrollTop = 0; }
  const close = () => { $('board').hidden = true; open = ''; };
  return { draw, show, close };
}
