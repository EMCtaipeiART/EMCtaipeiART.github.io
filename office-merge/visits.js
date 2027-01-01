import { visitOffice, me, canUseEnergy } from './cloud.js?v=14';
import { face } from './chars.js';
import { nameOf } from './logic.js?v=13';

const $ = id => document.getElementById(id);
const time = at => new Date(at).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hour12:false});
const nav = `<nav><button data-list="board">本週人氣</button><button data-list="visitors">今日訪客</button></nav>`;

export function initVisits({openPanel, onLikes = () => {}, deskScene, claimEnergy, titles, ranked}) {
  let seq = 0;
  // 參觀時記住從哪裡來（大廳排行榜或名單）與要切換的同事順序
  let trip = {from: 'board', order: []};
  $('panel').addEventListener('close',()=>seq++);
  function show(title, html) {
    openPanel(title, `<div id="visits">${html}</div>`);
    $('panel').scrollTop = 0;
  }
  function list(d, tab) {
    const weekly = tab === 'board';
    const rows = d[tab].map(({who,count,at},i) => {
      const rank = weekly ? d.board.findIndex(r=>r.count===count)+1 : i+1;
      return `<button class="visitor" data-visit="${who}" ${who===me?'disabled':''}>
        <b>${rank}</b><img src="${face(who)}" alt="">${who}${who===me?'（我）':''}
        <small>${weekly?'♥ '+count:time(at)} ${who===me?'':'›'}</small></button>`;
    }).join('');
    return `${nav}<p>${weekly?'每週一歸零 · 每天可為每位同事按一次讚':'只列今天首次來訪時間 · 僅你可見'}</p>
      ${rows || (weekly?'本週還沒有人收到讚，來送出第一顆愛心吧！':'今天還沒有同事來訪。')}
      <p>點名字參觀，對方會看到你的名字。<br>每日前 5 位不同同事各送 2 能量。</p>`;
  }
  function steps(owner) {
    const order = trip.order.filter(n => n && n !== me);
    const i = order.indexOf(owner);
    if (order.length < 2 || i < 0) return '';
    const prev = order[(i - 1 + order.length) % order.length], next = order[(i + 1) % order.length];
    return `<div class="steps"><button data-step="${prev}" aria-label="上一位：${prev}">‹ ${prev}</button>
      <span>${i + 1} / ${order.length}</span><button data-step="${next}" aria-label="下一位：${next}">${next} ›</button></div>`;
  }
  function room(d) {
    const r = d.room, liked = d.liked.includes(r.owner);
    const count = d.board.find(v=>v.who===r.owner)?.count || 0;
    const ornaments = r.display.map(code => `<img src="items/${code}.png" alt="${nameOf({line:code[0],lv:+code[1]})}">`).join('');
    const earned = titles().filter((_,i)=>r.earned[i]).map(([title])=>`<span>★ ${title}</span>`).join('');
    const back = trip.from === 'home' ? '返回排行榜' : trip.from === 'visitors' ? '返回今日訪客' : '返回本週人氣';
    return `<div class="trip"><button data-back>‹ ${back}</button></div>${steps(r.owner)}
      <div data-room="${r.theme}">${deskScene(r,r.owner)}</div>
      <button class="heart" data-like="${r.owner}" ${liked?'disabled':''}>♥ ${liked?'今天已按讚':'送一個讚'} · 本週 ${count}</button>
      <p>${d.bonus?'拜訪獎勵 +2 能量':'今天已拜訪'} · 今日獎勵 ${Math.min(5,d.visited.length)} / 5</p>
      <h3>桌面收藏 · ${r.display.length}</h3><div class="shelf">${ornaments || '還在收集第一件擺飾'}</div>
      <h3>已解鎖成就</h3><div class="medals">${earned}</div>${trip.from === 'home' ? '' : nav}`;
  }
  async function go(op='status',to='',tab='board') {
    const id = ++seq;
    const title = to ? to+' 的辦公桌' : '同事辦公桌';
    show(title,'正在開門…');
    try {
      const d = await visitOffice(op,to);
      if (d.bonus) claimEnergy();
      onLikes(d.liked.length);
      if (id !== seq || !$('panel').open) return;
      if (!d.room) trip = {from: tab, order: d[tab].map(v => v.who)};
      show(title,d.room ? room(d) : list(d,tab));
      $('visits').querySelector('[data-list="'+tab+'"]')?.setAttribute('aria-pressed',String(!d.room));
    } catch (err) {
      if (id !== seq || !$('panel').open) return;
      show(title,'<p role="status"></p>'+(canUseEnergy()?nav:''));
      $('visits').querySelector('p').textContent = err.message || '暫時無法參觀，請稍後再試。';
    }
  }
  $('bVisits').onclick = ()=>go();
  $('home').addEventListener('keydown',e=>{
    if (e.target.matches('[data-visit]') && ['Enter',' '].includes(e.key)) { e.preventDefault(); e.target.click(); }
  });
  for (const el of [$('home'),$('panelBody')]) el.addEventListener('click',e=>{
    const b=e.target.closest('[data-visit],[data-like],[data-list],[data-step],[data-back]');
    if (!b || b.disabled) return;
    const {visit,like,list,step}=b.dataset;
    if ('back' in b.dataset) { if (trip.from === 'home') $('panel').close(); else go('status','',trip.from); return; }
    if (visit && el === $('home')) trip = {from: 'home', order: ranked()};
    if (visit || step) go('visit',visit || step);
    else if (like) go('like',like);
    else go('status','',list);
  });
}
