(()=>{
  const {img,esc,api,fmt,when,left,toast,token}=AU;
  let data=null,mine=null,tab='all';
  const $=id=>document.getElementById(id);
  const GIFT='<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/></svg>';
  const gate=m=>{$('view').innerHTML=`<div class="gate"><h2>${esc(m)}</h2><a class="btn pri" href="../">前往登入</a></div>`};
  async function load(){
    if(!token()){gate('請先登入設計需求系統');return}
    try{
      data=await api('auctionList');
      if(tab==='mine')mine=await api('auctionMine');
      $('wallet').textContent=data.wallet?fmt(data.balance)+' 點':'無帳戶';
      const q=data.quota;$('quotaChip').hidden=!data.wallet;$('quota').textContent=`${q.used} / ${q.limit} 次`;
      document.getElementById('adminLink').hidden=!data.admin;
      if(data.blocked)toast('你的福利品參與權限已被暫停，如有疑問請洽管理者',1);
      const d=data.defaults;
      $('rule').innerHTML=`<b>兌換專區：</b>每人每月最多兌換 <b>${q.limit}</b> 次（每月 1 日重新計算），按下兌換立即取得兌換碼。<br><b>競標專區：</b>${d.startPrice} 點起標、每次加價 ${d.step} 點、出到封頂價立刻得標；出價時先扣平台幣，被超標會全額退回。實際條件以每件標示為準。`;
      render();
    }catch(e){gate(e.message)}
  }
  function redeemCard(it){
    const out=it.phase==='soldout'||it.status==='ended',noQuota=data.quota.used>=data.quota.limit;
    const dis=out||!data.wallet||noQuota;
    return `<div class="card ${out?'dim':''}"><div class="pic" style="${it.image?`background-image:url('${esc(img(it.image))}')`:''}">${it.image?'':GIFT}<span class="tag">兌換</span></div>
    <div class="body"><h3>${esc(it.title)}</h3><div class="desc">${esc(it.description)}</div>
    <div class="price"><b>${it.cost?fmt(it.cost):'免費'}</b><span>${it.cost?'點／次':''}</span></div>
    <div class="meta"><span>${out?'<span class="badge gray">已兌完</span>':`剩餘 <b>${it.stock}</b> 份`}</span>${it.category?`<span class="badge">${esc(it.category)}</span>`:''}</div>
    ${it.redeemNote?`<div class="meta">領取：${esc(it.redeemNote)}</div>`:''}
    <button class="btn pri block" data-rd="${esc(it.id)}" ${dis?'disabled':''}>${out?'已兌完':noQuota?'本月次數已用完':'立即兌換'}</button></div></div>`;
  }
  function bidCard(it){
    const open=it.phase==='open',multi=it.qty>1,steps=Math.round((it.cap-it.startPrice)/it.step)+1;
    const shown=it.iAmLeader?it.myBid:(multi||!it.current?it.nextBid:it.current);
    const cur=shown?Math.round((shown-it.startPrice)/it.step)+1:0;
    const ladder=Array.from({length:Math.min(steps,12)},(_,i)=>`<i class="${i<cur?'on':''}"></i>`).join('');
    const state=it.status==='ended'?(it.winner?`<span class="badge amber">已得標：${esc(it.winner)}</span>`:'<span class="badge gray">流標</span>'):it.phase==='upcoming'?'<span class="badge blue">即將開始</span>':it.iAmLeader?`<span class="badge">你在榜上（${fmt(it.myBid)} 點）</span>`:it.bidCount?'<span class="badge amber">有人出價</span>':'<span class="badge gray">尚無人出價</span>';
    const label=multi?(it.iAmLeader?'你的出價':(it.inBoard>=it.slotsLeft?'目前進榜價':'起標')):(it.current?'目前最高':'起標');
    const canRaise=it.iAmLeader&&multi&&it.nextBid>it.myBid;
    const btn=open?`<button class="btn pri block" data-bid="${esc(it.id)}" ${data.wallet&&(!it.iAmLeader||canRaise)?'':'disabled'}>${it.iAmLeader?(canRaise?`加價到 ${fmt(it.nextBid)} 點`:'目前最高價'):`出價 ${fmt(it.nextBid)} 點${it.nextBid>=it.cap?'（直接得標）':''}`}</button>`:'';
    return `<div class="card ${it.iAmLeader?'lead':''} ${it.status==='ended'?'dim':''}"><div class="pic" style="${it.image?`background-image:url('${esc(img(it.image))}')`:''}">${it.image?'':GIFT}<span class="tag bid">競標${multi?`・${it.qty} 件`:''}</span></div>
    <div class="body"><h3>${esc(it.title)}</h3><div class="desc">${esc(it.description)}</div>
    <div class="price"><b>${fmt(shown||it.startPrice)}</b><span>點｜${label}・封頂 ${fmt(it.cap)}</span></div><div class="ladder">${ladder}</div>
    ${multi&&it.status==='live'?`<div class="meta"><span>共 <b>${it.qty}</b> 件，出價最高的前 ${it.qty} 位得標</span><span>榜上 <b>${it.inBoard}</b> 人</span></div>`:''}
    <div class="meta"><span>${state}</span><span data-end="${it.endAt}" data-start="${it.startAt}">${it.status==='live'?'':'結束於 '+when(it.endAt)}</span></div>${it.redeemNote?`<div class="meta">領取：${esc(it.redeemNote)}</div>`:''}${btn}</div></div>`;
  }
  const STATUS={pending:'<span class="badge amber">待領取</span>',expired:'<span class="badge red">已逾期</span>',redeemed:'<span class="badge">已領取</span>',cancelled:'<span class="badge gray">已取消</span>'};
  function render(){
    document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
    const v=$('view');
    if(tab==='mine'){
      const o=mine?.orders||[],b=mine?.bids||[];
      v.innerHTML=`<div class="panel"><h2>我的兌換碼</h2>${o.length?`<table><tr><th>品項</th><th>點數</th><th>兌換碼</th><th>狀態</th></tr>${o.map(x=>`<tr><td>${esc(x.title)}</td><td>${x.price?fmt(x.price):'免費'}</td><td class="code">${x.rawStatus==='pending'?esc(x.code):'—'}</td><td>${STATUS[x.status]||''}<br><small style="color:var(--muted)">${x.status==='pending'?'請於 '+when(x.redeemUntil)+' 前向管理者出示':x.status==='redeemed'?when(x.redeemedAt):x.status==='cancelled'?'款項已退回':'請洽管理者'}</small></td></tr>`).join('')}</table>`:'<div class="empty">還沒有兌換或得標紀錄</div>'}</div>
      <div class="panel"><h2>我的出價紀錄</h2>${b.length?`<table><tr><th>時間</th><th>品項</th><th>出價</th><th>狀態</th></tr>${b.map(x=>`<tr><td>${when(x.at)}</td><td>${esc(x.title)}</td><td>${fmt(x.amount)}</td><td>${{active:'目前最高',outbid:'已被超標（已退回）',won:'已得標',refunded:'已取消退回'}[x.status]||''}</td></tr>`).join('')}</table>`:'<div class="empty">還沒有出價</div>'}</div>`;
      return;
    }
    const list=(data.items||[]).filter(i=>tab==='all'||i.mode===tab);
    v.innerHTML=list.length?`<div class="grid">${list.map(i=>i.mode==='redeem'?redeemCard(i):bidCard(i)).join('')}</div>`:'<div class="empty">目前沒有福利品</div>';
    tick();
  }
  function tick(){document.querySelectorAll('[data-end]').forEach(e=>{const end=+e.dataset.end,st=+e.dataset.start;if(!end||e.textContent.startsWith('結束'))return;const n=Date.now();e.textContent=n<st?`${left(st-n)} 後開始`:`剩 ${left(end-n)}`;if(end<=n&&n-end<2500)setTimeout(load,1500)})}
  document.addEventListener('click',async ev=>{
    const t=ev.target.closest('[data-t]');if(t){tab=t.dataset.t;if(tab==='mine')mine=await api('auctionMine').catch(e=>(toast(e.message,1),null));render();return}
    const r=ev.target.closest('[data-rd]');
    if(r){const it=data.items.find(x=>x.id===r.dataset.rd);if(!it)return;
      if(!confirm(`確定兌換「${it.title}」？${it.cost?`\n將扣除平台幣 ${it.cost} 點，`:'\n'}並使用本月 1 次兌換額度（本月剩 ${data.quota.limit-data.quota.used} 次）。`))return;
      r.disabled=true;
      try{const res=await api('auctionRedeemNow',{itemId:it.id});toast(`兌換成功！兌換碼 ${res.code}（也已寄到信箱，可在「我的福利品」查看）`)}catch(e){toast(e.message,1)}
      await load();return}
    const b=ev.target.closest('[data-bid]');if(!b)return;
    const it=data.items.find(x=>x.id===b.dataset.bid);if(!it)return;
    if(!confirm(`確定以 ${fmt(it.nextBid)} 點${it.iAmLeader?'加價':'競標'}「${it.title}」？\n出價會先從你的平台幣扣款（加價時原出價先退回），被擠出榜時全額退回。${it.nextBid>=it.cap?'\n這是封頂價，出價後立即得標。':''}`))return;
    b.disabled=true;
    try{const res=await api('auctionBid',{itemId:it.id,amount:it.nextBid});toast(res.won?`恭喜得標！兌換碼 ${res.code}（也可在「我的福利品」查看）`:'出價成功')}catch(e){toast(e.message,1)}
    await load();
  });
  setInterval(tick,1000);setInterval(()=>{if(!document.hidden)load()},20000);
  load();
})();
