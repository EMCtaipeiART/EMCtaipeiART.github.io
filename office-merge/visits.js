import { visitOffice, me, canUseEnergy } from './cloud.js?v=12';
import { face } from './chars.js';
import { nameOf } from './logic.js?v=12';

const $ = id => document.getElementById(id);
const time = at => new Date(at).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hour12:false});
const nav = `<nav><button data-list="board">本週人氣</button><button data-list="visitors">今日訪客</button></nav>`;

export function initVisits({openPanel, deskScene, claimEnergy, titles}) {
  let seq = 0;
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
  function room(d) {
    const r = d.room, liked = d.liked.includes(r.owner);
    const count = d.board.find(v=>v.who===r.owner)?.count || 0;
    const ornaments = r.display.map(code => `<img src="items/${code}.png" alt="${nameOf({line:code[0],lv:+code[1]})}">`).join('');
    const earned = titles().filter((_,i)=>r.earned[i]).map(([title])=>`<span>★ ${title}</span>`).join('');
    return `<div data-room="${r.theme}">${deskScene(r,r.owner)}</div>
      <button class="heart" data-like="${r.owner}" ${liked?'disabled':''}>♥ ${liked?'今天已按讚':'送一個讚'} · 本週 ${count}</button>
      <p>${d.bonus?'拜訪獎勵 +2 能量':'今天已拜訪'} · 今日獎勵 ${Math.min(5,d.visited.length)} / 5</p>
      <h3>桌面收藏 · ${r.display.length}</h3><div class="shelf">${ornaments || '還在收集第一件擺飾'}</div>
      <h3>已解鎖成就</h3><div class="medals">${earned}</div>${nav}`;
  }
  async function go(op='status',to='',tab='board') {
    const id = ++seq;
    const title = to ? to+' 的辦公桌' : '同事辦公桌';
    show(title,'正在開門…');
    try {
      const d = await visitOffice(op,to);
      if (d.bonus) claimEnergy();
      if (id !== seq || !$('panel').open) return;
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
    const b=e.target.closest('[data-visit],[data-like],[data-list]');
    if (!b || b.disabled) return;
    const {visit,like,list}=b.dataset;
    if (visit) go('visit',visit);
    else if (like) go('like',like);
    else go('status','',list);
  });
}
