// 多人合作闖關：沿用辦公室對決的中繼房間（fps/net.js，房主 id 0、訪客 1～3，最多 4 人）。
// 房間預設公開：房主每 10 秒向 Worker（/minigames/chairroom）回報，連線大廳列出所有公開房間；勾「私人房間」就不登記，只能輸入房號加入。
// 這裡只管連線、名單和大廳畫面；戰鬥訊息由 game.js 處理（房主算怪物，其他人回報自己的位置與傷害）。
import * as net from '../net.js?v=10';

const $ = id => document.getElementById(id);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const ROOM_API = ((LOCAL && new URLSearchParams(location.search).get('api')) || 'https://machi-design-api.machi-chen.workers.dev') + '/minigames/chairroom';
const post = body => fetch(ROOM_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), cache: 'no-store' }).then(r => r.json()).catch(() => null);
const esc = s => String(s || '').replace(/[<>&"]/g, '');

/**
 * h.me() → { name, model, chair, weapon, rank }
 * h.onStart({ ot, n, ids }) 房主按開始；h.onMsg(m) 戰鬥訊息；h.onLost(reason) 斷線或房主離開
 */
export function createCoop(h) {
  let link = null, busy = false, inRun = false, status = '', pub = true, rooms = null, beatT = 0, listT = 0;
  const key = Math.random().toString(36).slice(2, 12).padEnd(10, '0');   // 只有開房的這個分頁能更新或關掉自己的公開房間
  // 公開房間：開房、人數變動、開打／回房間時馬上回報，之後每 10 秒一次（30 秒沒回報 Worker 就拿掉）
  function beat(op = 'open') {
    clearTimeout(beatT);
    if (!link || link.role !== 'host' || !pub) return;
    const room = link.room;
    post({ op, room, key, n: api.n, ot: h.ot?.() || 0, state: inRun ? 'play' : 'wait', token: h.token?.() || '' });
    if (op === 'open') beatT = setTimeout(() => beat(), 10000);
  }
  function unlist(room) { clearTimeout(beatT); if (pub && room) post({ op: 'close', room, key }); }
  addEventListener('pagehide', () => { if (link?.role === 'host' && pub) navigator.sendBeacon?.(ROOM_API, new Blob([JSON.stringify({ op: 'close', room: link.room, key })], { type: 'text/plain;charset=UTF-8' })); });
  async function list() {
    clearTimeout(listT);
    const box = $('coop'); if (!box || box.hidden || link) return;
    const j = await fetch(ROOM_API, { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    rooms = j && j.ok ? j.rooms : (rooms || 'fail'); drawRooms();
    listT = setTimeout(list, 5000);
  }
  function drawRooms() {
    const ul = $('coopRooms'); if (!ul) return;
    ul.innerHTML = '';
    if (!rooms) { ul.innerHTML = '<li class="empty">讀取中…</li>'; return; }
    if (rooms === 'fail') { ul.innerHTML = '<li class="empty">暫時讀不到房間列表，可以直接開房或輸入房號</li>'; return; }
    if (!rooms.length) { ul.innerHTML = '<li class="empty">目前沒有公開房間，開一間等大家加入吧</li>'; return; }
    for (const r of rooms) {
      const li = document.createElement('li'), full = r.n >= 4, play = r.state === 'play';
      li.innerHTML = `<b>${esc(r.host)} 的房間</b><span>${r.n}/4 人${r.ot ? `・加班 ${r.ot}` : ''}${play ? '・<em>戰鬥中</em>' : ''}</span>`;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = play ? '戰鬥中' : full ? '已滿' : '加入'; b.disabled = play || full || busy;
      b.onclick = () => api.connect('join', r.room);
      li.append(b); ul.append(li);
    }
  }
  const roster = new Map();   // id → { name, model, chair, weapon, rank }
  const hi = to => link?.send({ t: 'hi', ...h.me(), ...(to === undefined ? {} : { to }) });
  const api = {
    get on() { return !!link; }, get host() { return link?.role === 'host'; }, get id() { return link ? link.id : 0; }, get room() { return link?.room || ''; },
    get n() { return link ? roster.size + 1 : 1; }, get ids() { return [...roster.keys()]; }, roster,
    get inRun() { return inRun; }, set inRun(v) { inRun = v; },
    send(o) { link?.send(o); },
    async connect(kind, code) {
      if (busy || link) return; busy = true; status = '連線中…'; draw();
      if (kind === 'create') pub = !$('coopPrivate')?.checked;
      let r;
      if (kind === 'quick') {   // 快速配對：先找等人中的公開房間，都進不去就自己開一間公開房
        const j = await fetch(ROOM_API, { cache: 'no-store' }).then(x => x.json()).catch(() => null);
        for (const o of (j?.rooms || []).filter(o => o.state === 'wait' && o.n < 4)) { r = await net.join(o.room); if (!r || r.ws) break; }
        if (r === null) { busy = false; status = ''; draw(); return; }
        if (!r || !r.ws) { pub = true; r = await net.create(); }
      } else r = kind === 'create' ? await net.create() : await net.join(String(code || '').trim().toUpperCase());
      busy = false;
      if (!r) { status = ''; draw(); return; }
      if (r.error) { status = r.error; draw(); return; }
      link = net.open(r, onMessage, () => lost('連線中斷了'));
      roster.clear(); status = link.role === 'host' ? '房間開好了，等隊友加入（最多 4 人）' : '已加入房間';
      hi(); draw(); beat();
    },
    leave() { if (link) { if (link.role === 'host') unlist(link.room); try { link.close(); } catch (e) {} } link = null; roster.clear(); inRun = false; status = ''; draw(); },
    start(ot) {
      if (!api.host || inRun) return;
      const o = { t: 'st', ot, n: api.n, ids: api.ids };
      link.send(o); inRun = true; beat(); h.onStart({ ot, n: o.n, ids: o.ids, host: true });
    },
    reopen() { if (api.host) link.send({ t: 'open' }); inRun = false; draw(); beat(); },
    list,
    refresh() { if (link) hi(); draw(); },
    draw,
  };
  function lost(reason) {
    const was = inRun; if (link?.role === 'host') unlist(link.room); link = null; roster.clear(); inRun = false; status = reason; draw();
    h.onLost(reason, was);
  }
  function onMessage(m) {
    const i = Number(m.i);
    if (m.t === 'ready' || m.t === 'join') { if (Number.isInteger(i) && i !== api.id) hi(i); return; }   // 新隊友進來：把自己的資料寄給他
    if (m.t === 'hi') {
      if (!Number.isInteger(i) || i === api.id) return;
      roster.set(i, { name: esc(m.name).slice(0, 12) || ('隊友' + i), model: esc(m.model) || null, chair: esc(m.chair), weapon: esc(m.weapon), rank: Math.max(1, Math.min(60, m.rank | 0)) });
      draw(); beat(); h.onRoster?.(); return;
    }
    if (m.t === 'gone') {
      if (i === 0 && !api.host) return lost('房主離開了');
      roster.delete(i); draw(); beat(); h.onMsg({ t: 'gone', i }); return;
    }
    if (m.t === 'st') { if (i !== 0) return; inRun = true; draw(); h.onStart({ ot: Math.max(0, Math.min(20, m.ot | 0)), n: m.n | 0 || roster.size + 1, ids: m.ids || [], host: false }); return; }
    if (m.t === 'open') { inRun = false; draw(); return; }
    h.onMsg(m);
  }
  // ───── 大廳畫面（#coop 卡片）─────
  function draw() {
    const box = $('coop'); if (!box) return;
    const me = h.me(), on = !!link;
    $('coopIdle').hidden = on; $('coopRoom').hidden = !on;
    $('coopStatus').textContent = busy ? '連線中…' : status;
    if (!on) { drawRooms(); if (!busy) list(); return; }
    $('coopCode').textContent = link.room.startsWith('MQ') ? '快速配對房' : link.room;
    $('coopKind').textContent = link.role !== 'host' ? '' : pub ? '公開房間・大廳看得到' : '私人房間・只能用房號加入';
    const ml = $('coopList'); ml.innerHTML = '';
    const row = (p, tag) => { const li = document.createElement('li'); li.innerHTML = `<b>${esc(p.name)}</b><span>${tag}</span>`; ml.append(li); };
    row(me, (api.host ? '房主・' : '') + '職級 ' + me.rank);
    for (const [id, p] of roster) row(p, (id === 0 ? '房主・' : '') + '職級 ' + p.rank);
    $('coopGo').hidden = !api.host; $('coopGo').disabled = inRun;
    $('coopWait').hidden = api.host;
    $('coopScale').textContent = `目前 ${api.n} 人：怪物數量與血量會跟著人數提高，魔王血量另外加`;
  }
  $('coopQuick').onclick = () => api.connect('quick');
  $('coopCreate').onclick = () => api.connect('create');
  $('coopJoin').onclick = () => { const c = $('coopInput').value; if (c.trim().length >= 4) api.connect('join', c); };
  $('coopLeave').onclick = () => api.leave();
  return api;
}
