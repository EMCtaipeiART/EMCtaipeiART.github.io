(()=>{
  const {img,esc,api,fmt,when,left,toast,token,googleLogin}=AU;
  let data=null,mine=null,tab='all';
  const $=id=>document.getElementById(id);
  const GIFT='<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/></svg>';
  const gate=m=>{$('view').innerHTML=`<div class="gate"><h2>${esc(m)}</h2><div id="gBtn" style="display:flex;justify-content:center;margin-top:12px"></div></div>`;googleLogin($('gBtn'),load)};
  async function load(){
    try{
      data=await api('auctionList');if(!data.guest&&$('gLogin'))$('gLogin').remove();
      if(tab==='mine')mine=await api('auctionMine');
      $('wallet').textContent=data.wallet?fmt(data.balance)+' 點':(data.guest?'訪客瀏覽':'無帳戶');
      const q=data.quota;$('quotaChip').hidden=!data.wallet;$('quota').textContent=`${q.used} / ${q.limit} 次`;
      document.getElementById('adminLink').hidden=!data.admin;
      if(data.guest&&!window.__gt){window.__gt=1;toast('目前為訪客瀏覽，登入後才能出價與兌換')}
      if(data.blocked)toast('你的福利品參與權限已被暫停，如有疑問請洽管理者',1);
      const d=data.defaults;
      $('rule').innerHTML=`<b>兌換專區：</b>每人每月有 <b>${q.limit}</b> 次免費兌換額度（每月 1 日重新計算）；也可用 ${data.pointPrice||5} 點平台幣加購，每件每人每月最多 3 組（次數＋加購，或 3 組全用點數、不扣次數）。<br><b>競標專區：</b>${d.startPrice} 點起標、每次加價 ${d.step} 點（共 ${Math.round((d.cap-d.startPrice)/d.step)+1} 階，最高 ${d.cap} 點）；出價時先扣平台幣、加價只扣差額，截標時依出價高低排序，同價者最久沒得標的人優先；沒得標的全額退回並列為候補，得標者逾期未領會退幣並依序通知候補。實際條件以每件標示為準。`;
      render();
      if(data.guest)showGuestLogin();
    }catch(e){gate(e.message)}
  }
  function showGuestLogin(){
    const v=$('view');if($('gLogin'))return;
    const box=document.createElement('div');box.id='gLogin';box.className='panel';box.innerHTML='<div class="pad" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap"><div><b>登入後才能出價與兌換</b><br><small style="color:var(--muted)">使用公司 Google 信箱直接登入，不會離開本頁</small></div><div id="gBtn2"></div></div>';
    v.parentNode.insertBefore(box,v);googleLogin($('gBtn2'),load);
  }
  function redeemCard(it){
    const out=it.phase==='soldout'||it.status==='ended',noQuota=data.quota.used>=data.quota.limit,capped=it.myClaims>=it.round;
    const room=(it.pointMax||3)-(it.myMonth||0),dis=out||!data.wallet||data.blocked||room<1,noFree=noQuota||capped;
    return `<div class="card ${out?'dim':''}"><div class="pic" style="${it.image?`background-image:url('${esc(img(it.image))}')`:''}">${it.image?'':GIFT}<span class="tag">兌換</span></div>
    <div class="body"><h3>${esc(it.title)}</h3><div class="desc">${esc(it.description)}</div>
    <div class="price"><b>${it.cost?fmt(it.cost):'免費'}</b><span>${it.cost?'點／次':''}</span></div>
    <div class="meta"><span>${out?'<span class="badge gray">已兌完</span>':`剩餘 <b>${it.stock}</b> 份`}</span>${it.category?`<span class="badge">${esc(it.category)}</span>`:''}</div>
    <div class="meta"><span>第 ${it.round} 輪：每人限領 ${it.round} 件${it.myClaims?`（你已領 ${it.myClaims}）`:''}</span>${it.deadline?`<span>領取至 ${when(it.deadline).slice(0,10)}</span>`:''}</div>
    ${it.redeemNote?`<div class="meta">領取：${esc(it.redeemNote)}</div>`:''}
    <div class="pay"><div class="row"><select data-sets="${esc(it.id)}" ${room<1?'disabled':''}>${Array.from({length:Math.max(room,1)},(_,i)=>`<option value="${i+1}">${i+1} 組</option>`).join('')}</select><span>兌換組數</span></div>
    <label class="chk"><input type="checkbox" data-pts="${esc(it.id)}" ${noFree?'checked':''}><span>全部用 ${data.pointPrice||5} 點兌換（不用次數）</span></label>
    <small>${it.myMonth?`你本月已兌換 ${it.myMonth} 組，最多還能再兌換 ${Math.max(room,0)} 組。`:''}預設第 1 組用次數，多選的組數每組 ${data.pointPrice||5} 點；每人每月同品項最多 3 組</small></div>
    <button class="btn pri block" data-rd="${esc(it.id)}" ${dis?'disabled':''}>${out?'已兌完':room<1?'本月已達 3 組上限':'立即兌換'}</button></div></div>`;
  }
  function bidCard(it){
    const open=it.phase==='open',multi=it.qty>1,steps=Math.round((it.cap-it.startPrice)/it.step)+1;
    const shown=it.iAmLeader?it.myBid:(it.current||it.startPrice);
    const cur=shown?Math.round((shown-it.startPrice)/it.step)+1:0;
    const ladder=Array.from({length:Math.min(steps,12)},(_,i)=>`<i class="${i<cur?'on':''}"></i>`).join('');
    const state=it.status==='ended'?(it.winner?`<span class="badge amber">已得標：${esc(it.winner)}</span>`:'<span class="badge gray">流標</span>'):it.phase==='upcoming'?'<span class="badge blue">即將開始</span>':it.iAmLeader?`<span class="badge">你已出價 ${fmt(it.myBid)} 點（截標前可加價）</span>`:it.bidCount?'<span class="badge amber">有人出價</span>':'<span class="badge gray">尚無人出價</span>';
    const label=it.iAmLeader?'你的出價':(it.current?'目前最高':'起標');
        const amts=[];for(let a=it.iAmLeader?it.nextBid:it.startPrice;a<=it.cap;a+=it.step)amts.push(a);
    const btn=open?(it.iAmLeader&&!amts.length?`<button class="btn block" disabled>已出到最高 ${fmt(it.myBid)} 點</button>`:`<div style="display:flex;gap:8px"><select class="btn" data-amt="${esc(it.id)}" ${data.wallet&&!data.blocked?'':'disabled'}>${amts.map(a=>`<option value="${a}">${fmt(a)} 點</option>`).join('')}</select><button class="btn pri" style="flex:1" data-bid="${esc(it.id)}" ${data.wallet&&!data.blocked?'':'disabled'}>${it.iAmLeader?'加價':'出價'}</button></div>`):'';
    return `<div class="card ${it.iAmLeader?'lead':''} ${it.status==='ended'?'dim':''}"><div class="pic" style="${it.image?`background-image:url('${esc(img(it.image))}')`:''}">${it.image?'':GIFT}<span class="tag bid">競標${multi?`・${it.qty} 件`:''}</span></div>
    <div class="body"><h3>${esc(it.title)}</h3><div class="desc">${esc(it.description)}</div>
    <div class="price"><b>${fmt(shown||it.startPrice)}</b><span>點｜${label}・封頂 ${fmt(it.cap)}</span></div><div class="ladder">${ladder}</div>
    ${multi&&it.status==='live'?`<div class="meta"><span>共 <b>${it.qty}</b> 件，截標時出價最高的前 ${it.qty} 位得標</span><span>榜上 <b>${it.inBoard}</b> 人</span></div>`:''}
    <div class="meta"><span>${state}</span><span data-end="${it.endAt}" data-start="${it.startAt}">${it.status==='live'?'':'結束於 '+when(it.endAt)}</span></div>${it.redeemNote?`<div class="meta">領取：${esc(it.redeemNote)}</div>`:''}${btn}</div></div>`;
  }
  const STATUS={pending:'<span class="badge amber">待領取</span>',expired:'<span class="badge red">已逾期</span>',redeemed:'<span class="badge">已領取</span>',cancelled:'<span class="badge gray">已取消</span>'};
  function render(){
    document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
    const v=$('view');
    if(tab==='mine'){
      const o=mine?.orders||[],b=mine?.bids||[];
      v.innerHTML=`<div class="panel"><h2>我的兌換碼</h2>${o.length?`<table><tr><th>品項</th><th>點數</th><th>兌換碼</th><th>狀態</th></tr>${o.map(x=>`<tr><td>${esc(x.title)}</td><td>${x.price?fmt(x.price):'免費'}</td><td class="code">${x.rawStatus==='pending'?esc(x.code):'—'}</td><td>${STATUS[x.status]||''}<br><small style="color:var(--muted)">${x.status==='pending'?'請於 '+when(x.redeemUntil)+' 前向管理者出示':x.status==='redeemed'?when(x.redeemedAt):x.status==='cancelled'?'款項已退回':'請洽管理者'}</small></td></tr>`).join('')}</table>`:'<div class="empty">還沒有兌換或得標紀錄</div>'}</div>
      <div class="panel"><h2>我的出價紀錄</h2>${b.length?`<table><tr><th>時間</th><th>品項</th><th>出價</th><th>狀態</th></tr>${b.map(x=>`<tr><td>${when(x.at)}</td><td>${esc(x.title)}</td><td>${fmt(x.amount)}</td><td>${({active:'出價中（已先扣款）',won:'已得標',standby:`未得標，已退回・候補第 ${x.rank||'?'} 順位`,skipped:'候補遞補時略過（已退回）',refunded:'已退回'})[x.status]||''}</td></tr>`).join('')}</table>`:'<div class="empty">還沒有出價</div>'}</div>`;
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
      const sets=+document.querySelector(`[data-sets="${it.id}"]`).value,pts=document.querySelector(`[data-pts="${it.id}"]`).checked,pp=data.pointPrice||5;
      const cost=(pts?sets*pp:(it.cost||0)+(sets-1)*pp);
      if(!confirm(`確定兌換「${it.title}」${sets} 組？\n${pts?`全部用點數，不使用次數，共扣 ${cost} 點。`:`第 1 組使用本月 1 次兌換額度（本月剩 ${data.quota.limit-data.quota.used} 次）${sets>1?`，其餘 ${sets-1} 組每組 ${pp} 點`:''}，共扣 ${cost} 點。`}`))return;
      r.disabled=true;
      try{const res=await api('auctionRedeemNow',{itemId:it.id,sets,usePoints:pts});toast(`兌換成功！兌換碼 ${(res.codes||[res.code]).join('、')}（也已寄到信箱，可在「我的福利品」查看）`)}catch(e){toast(e.message,1)}
      await load();return}
    const b=ev.target.closest('[data-bid]');if(!b)return;
    const it=data.items.find(x=>x.id===b.dataset.bid);if(!it)return;
    const amt=+document.querySelector(`[data-amt="${it.id}"]`).value;
    if(!confirm(`確定以 ${fmt(amt)} 點${it.iAmLeader?'加價':'競標'}「${it.title}」？\n出價會先從你的平台幣扣款（加價只扣差額）；截標時沒得標會全額退回。截標前不會立刻得標。`))return;
    b.disabled=true;
    try{await api('auctionBid',{itemId:it.id,amount:amt});toast('出價成功，款項已先扣除')}catch(e){toast(e.message,1)}
    await load();
  });
  setInterval(tick,1000);setInterval(()=>{if(!document.hidden&&document.activeElement?.tagName!=='SELECT')load()},20000);
  load();
})();
