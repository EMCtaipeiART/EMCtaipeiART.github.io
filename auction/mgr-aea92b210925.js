(()=>{
  const {img,esc,api,fmt,when,toast,token}=AU;
  const $=id=>document.getElementById(id);
  let report=null,users=null,userEdit=null,d=null,tab='items',editing=null,newMode='redeem',bidsOf=null;
  const STATUS={draft:['草稿','gray'],live:['上架中','green'],ended:['已結束','gray'],cancelled:['已取消','red']};
  const OSTATUS={pending:['待領取','amber'],expired:['逾期未領','red'],redeemed:['已領取',''],cancelled:['已取消','gray']};
  const MAIL={sent:'已寄出',failed:'寄送失敗','no-email':'無信箱',skipped:'未設定寄信','':'—'};
  const badge=([t,c])=>`<span class="badge ${c==='green'?'':c}">${t}</span>`;
  async function load(){
    if(!token()){$('view').innerHTML='';$('view').appendChild(AU.loginBox(load,'請登入（需要管理者權限）'));return}
    try{d=await api('auctionAdminList');if(tab==='users')users=await api('auctionUserList');if(tab==='report'&&!report)report=await api('auctionReport',{});render()}catch(e){$('view').innerHTML=`<div class="gate"><h2>${esc(e.message)}</h2></div>`}
  }
  const field=(k,label,v,type='text',extra='')=>`<label>${label}<input name="${k}" type="${type}" value="${esc(v??'')}" ${extra}></label>`;
  function form(it){
    const x=it||{},df=d.defaults,mode=it?it.mode:newMode,lock=mode==='bid'&&x.bidCount>0;
    return `<div class="panel"><h2>${it?'編輯':'新增'}福利品${lock?'（已有人出價，價格與時間鎖定）':''}</h2><form class="pad form" id="f">
    <label>類型<select name="mode" id="modeSel" ${it?'disabled':''}><option value="redeem" ${mode==='redeem'?'selected':''}>兌換制（每人每月 ${d.monthlyLimit} 次，先到先得）</option><option value="bid" ${mode==='bid'?'selected':''}>競標制（用平台幣出價）</option></select></label>
    ${field('title','品名',x.title,'text','required maxlength=60')}${field('category','分類（選填）',x.category,'text','maxlength=20')}
    <div class="wide"><span style="font-size:13px;font-weight:500;color:var(--ink2)">照片</span>
    <div class="upl"><div class="thumb" id="thumb" style="${x.image?`background-image:url('${esc(img(x.image))}')`:''}">${x.image?'':'尚未上傳'}</div>
    <div style="display:flex;flex-direction:column;gap:8px"><input type="hidden" name="image" id="imgVal" value="${esc(x.image||'')}"><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn" style="cursor:pointer">選擇照片<input type="file" id="imgFile" accept="image/*" hidden></label><button class="btn" type="button" id="imgClear">移除</button></div><small id="imgMsg">JPG／PNG／WebP，會自動壓縮</small></div></div></div>
    <label class="wide">說明<textarea name="description" maxlength="1000">${esc(x.description||'')}</textarea></label>
    ${mode==='redeem'?`${field('stock','可兌換數量（份）',x.stock??df.stock,'number','min=0')}${field('cost','每次兌換需平台幣（點，0＝免費）',x.cost??df.cost,'number','min=0')}`:
    `${field('qty','競標件數（截標時出價最高的前幾位得標）',x.qty??1,'number',lock?'disabled':'min=1 max=200')}${field('startPrice','起標價（點）',x.startPrice??df.startPrice,'number',lock?'disabled':'min=1')}${field('step','每次加價（點）',x.step??df.step,'number',lock?'disabled':'min=1')}${field('cap','最高價（點，不會立刻得標，截標才排序）',x.cap??df.cap,'number',lock?'disabled':'min=1')}${field('durationH','競標時數（小時）',x.durationH??df.durationH,'number',lock?'disabled':'min=1')}`}
    ${field('redeemDays','取得兌換碼後的領取期限（天）',x.redeemDays??df.redeemDays,'number','min=1')}${field('deadlineDate','領取截止日（選填；填了就以這天 23:59 為準）',x.deadline?new Date(x.deadline+8*3600000).toISOString().slice(0,10):'','date')}${field('redeemNote','領取方式（例：行政櫃台 10:00–17:00）',x.redeemNote,'text','maxlength=300')}
    ${mode==='bid'&&(!it||x.status==='draft')?field('startAt','預約開始時間（空白＝按上架立刻開始）','','datetime-local'):''}
    <label class="wide" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="confirmed" style="width:auto;height:auto" ${x.confirmed?'checked':''}> 已確認這不是借測／待退／指定用途的公關品（上架前必須勾選）</label>
    <div class="wide" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="submit" data-pub="0">儲存${it&&it.status!=='draft'?'':'為草稿'}</button>${!it||x.status==='draft'?'<button class="btn pri" type="submit" data-pub="1">儲存並上架</button>':''}<button class="btn" type="button" id="cancelEdit">取消編輯</button></div></form></div>`;
  }
  function render(){
    document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
    const v=$('view');
    if(tab==='items'){
      const rows=d.items.map(it=>`<tr><td><b>${esc(it.title)}</b><br><small style="color:var(--muted)">${esc(it.category)}</small></td><td>${it.mode==='redeem'?'<span class="badge">兌換制</span>':'<span class="badge blue">競標制</span>'}</td><td>${badge(STATUS[it.status])}${it.phase==='upcoming'?' 預約中':''}</td>
      <td>${it.mode==='redeem'?`${it.cost?fmt(it.cost)+' 點':'免費'}／剩 ${it.stock} 份／第 ${it.round} 輪`:`${it.qty>1?it.qty+' 件｜':''}${fmt(it.startPrice)} / +${fmt(it.step)} / 封頂 ${fmt(it.cap)}<br><small>${it.bidCount?'最高 '+fmt(it.current)+'（榜上：'+esc(it.leader)+'）・'+it.bidCount+' 筆出價':'尚無出價'}</small>`}</td><td>${it.mode==='bid'&&it.endAt?when(it.endAt):'—'}</td>
      <td><div style="display:flex;gap:4px;flex-wrap:wrap">${it.status==='draft'||it.status==='live'||(it.mode==='redeem'&&it.status==='ended')?`<button class="btn sm" data-edit="${esc(it.id)}">編輯</button>`:''}${it.status==='draft'?`<button class="btn sm pri" data-pub="${esc(it.id)}">上架</button><button class="btn sm warn" data-del="${esc(it.id)}">刪除</button>`:''}${it.status==='live'&&it.mode==='redeem'&&it.round<3?`<button class="btn sm" data-round="${esc(it.id)}">開放第 ${it.round+1} 輪</button>`:''}${it.status==='live'&&it.mode==='bid'?`<button class="btn sm" data-end="${esc(it.id)}">提早結標</button>`:''}${it.status==='live'?`<button class="btn sm warn" data-cancel="${esc(it.id)}">下架</button>`:''}${it.mode==='bid'&&it.bidCount?`<button class="btn sm" data-bids="${esc(it.id)}">出價紀錄</button>`:''}</div></td></tr>`).join('');
      v.innerHTML=(editing!==null?form(editing===0?null:d.items.find(i=>i.id===editing)):'<div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-new="redeem">＋ 新增兌換品</button><button class="btn" data-new="bid">＋ 新增競標品</button></div>')+
      `<div class="panel"><h2>全部福利品（${d.items.length}）</h2>${d.items.length?`<table><tr><th>品項</th><th>類型</th><th>狀態</th><th>設定</th><th>結標時間</th><th>操作</th></tr>${rows}</table>`:'<div class="empty">還沒有福利品，按上方按鈕新增</div>'}</div>`+
      (bidsOf?`<div class="panel"><h2>出價紀錄</h2><table><tr><th>時間</th><th>出價者</th><th>帳號</th><th>點數</th><th>狀態</th></tr>${bidsOf.map(b=>`<tr><td>${when(b.at)}</td><td>${esc(b.holder)}</td><td>${esc(b.account)}</td><td>${fmt(b.amount)}</td><td>${({active:'出價中',won:'得標',standby:'候補第 '+(b.rank||'?')+' 順位',skipped:'遞補略過',refunded:'已退回'})[b.status]||b.status}</td></tr>`).join('')}</table></div>`:'');
    }else if(tab==='redeem'){
      v.innerHTML=`<div class="panel"><h2>輸入兌換碼領取核銷</h2><div class="pad" style="display:flex;gap:8px;flex-wrap:wrap"><input id="code" placeholder="8 碼兌換碼" maxlength="8" style="max-width:240px;text-transform:uppercase"><button class="btn pri" id="doRedeem">核銷</button></div></div>
      <div class="panel"><h2>兌換／得標訂單（${d.orders.length}）</h2>${d.orders.length?`<table><tr><th>同仁</th><th>品項</th><th>點數</th><th>兌換碼</th><th>狀態</th><th>通知信</th><th>操作</th></tr>${d.orders.map(o=>`<tr><td>${esc(o.holder)}<br><small style="color:var(--muted)">${esc(o.email)}</small></td><td>${esc(o.title)}</td><td>${o.price?fmt(o.price):'免費'}</td><td class="code" style="font-size:14px;letter-spacing:2px">${esc(o.code)}</td><td>${badge(OSTATUS[o.status])}<br><small style="color:var(--muted)">${o.status==='redeemed'?when(o.redeemedAt)+'／'+esc(o.redeemedBy):'期限 '+when(o.redeemUntil)}${o.note?'<br>'+esc(o.note):''}</small></td><td>${MAIL[o.mailStatus]||esc(o.mailStatus)}</td><td><div style="display:flex;gap:4px;flex-wrap:wrap">${o.rawStatus==='pending'?`<button class="btn sm pri" data-redeem="${esc(o.code)}">核銷</button><button class="btn sm" data-ext="${esc(o.id)}">延長</button><button class="btn sm" data-resend="${esc(o.id)}">重寄信</button><button class="btn sm warn" data-ocancel="${esc(o.id)}">取消退款</button>`:''}</div></td></tr>`).join('')}</table>`:'<div class="empty">還沒有訂單</div>'}</div>`;
    }else if(tab==='users'){
      if(!users){v.innerHTML='<div class="empty">讀取中…</div>';return}
      const redeemItems=d.items.filter(i=>i.mode==='redeem'&&i.status==='live'&&i.stock>0);
      const e=userEdit?users.users.find(u=>u.holder===userEdit):null;
      v.innerHTML=(e?`<div class="panel"><h2>調整「${esc(e.holder)}」</h2><form class="pad form" id="uf"><input type="hidden" name="holder" value="${esc(e.holder)}">
        <label>每月兌換額度（留空＝使用全站預設 ${users.globalLimit} 次）<input name="limit" type="number" min="0" max="100" value="${e.override??''}"></label>
        <label>本月加贈（可填負數扣減；僅本月有效）<input name="bonus" type="number" min="-100" max="100" value="${e.bonus}"></label>
        <label class="wide" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="blocked" style="width:auto;height:auto" ${e.blocked?'checked':''}> 暫停參與（不能兌換、也不能競標）</label>
        <label class="wide">暫停原因（暫停時必填，同仁會看到）<input name="note" maxlength="60" value="${esc(e.note)}"></label>
        <div class="wide" style="display:flex;gap:8px"><button class="btn pri" type="submit">儲存</button><button class="btn" type="button" id="uCancel">取消</button></div></form></div>`:'')+
      `<div class="panel"><h2>手動發放兌換品（免費、不佔每月次數、不受暫停影響）</h2><div class="pad form"><label>同仁<select id="gHolder">${users.users.map(u=>`<option>${esc(u.holder)}</option>`).join('')}</select></label><label>兌換品<select id="gItem">${redeemItems.length?redeemItems.map(i=>`<option value="${esc(i.id)}">${esc(i.title)}（剩 ${i.stock}）</option>`).join(''):'<option value="">沒有可發放的兌換品</option>'}</select></label><div style="display:flex;align-items:flex-end"><button class="btn pri" id="doGrant" ${redeemItems.length?'':'disabled'}>發放並寄通知</button></div></div></div>
      <div class="panel"><h2>同仁額度與權限（全站預設每月 ${users.globalLimit} 次）</h2><table><tr><th>同仁</th><th>本月已用 / 額度</th><th>狀態</th><th>操作</th></tr>${users.users.map(u=>`<tr><td><b>${esc(u.holder)}</b><br><small style="color:var(--muted)">${esc(u.account)}</small></td><td>${u.used} / ${u.limit}${u.override!==null?' <span class="badge blue">自訂 '+u.override+'</span>':''}${u.bonus?' <span class="badge amber">本月 '+(u.bonus>0?'+':'')+u.bonus+'</span>':''}</td><td>${u.blocked?'<span class="badge red">已暫停</span><br><small>'+esc(u.note)+'</small>':'<span class="badge">正常</span>'}</td><td><button class="btn sm" data-uedit="${esc(u.holder)}">調整額度／權限</button></td></tr>`).join('')}</table></div>`;
    }else if(tab==='report'){
      if(!report){v.innerHTML='<div class="empty">讀取中…</div>';return}
      const r=report,c=r.coins,depts=Object.entries(r.byDept);
      v.innerHTML=`<div class="panel"><h2>試行報表（${esc(r.month)}）</h2><div class="pad"><div class="form"><label>月份<input id="repMonth" type="month" value="${esc(r.month)}"></label><div style="display:flex;align-items:flex-end"><button class="btn" id="repGo">查詢</button></div></div></div></div>
      <div class="panel"><h2>平台幣是否花掉（轉帳不算）</h2><table><tr><th>本月發放</th><th>出價扣款</th><th>退回</th><th>實際花掉</th></tr><tr><td>${fmt(c.granted)}</td><td>${fmt(Math.abs(c.hold))}</td><td>${fmt(c.refund)}</td><td><b>${fmt(c.spent)}</b></td></tr></table></div>
      <div class="panel"><h2>參與是否公平（各部門）</h2><table><tr><th>部門</th><th>人數</th><th>出價人數</th><th>領取／得標人數</th></tr>${depts.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v.headcount}</td><td>${v.bidders}</td><td>${v.claimers}</td></tr>`).join('')}</table></div>
      <div class="panel"><h2>領取／得標是否集中</h2><div class="pad">本月共 ${r.orders.total} 筆；最多的人佔 <b>${r.topShare}%</b>${r.winnerTop.length?'（'+r.winnerTop.map(x=>esc(x.holder)+' '+x.count).join('、')+'）':''}。<br><small style="color:var(--muted)">狀態：${Object.entries(r.orders.byStatus).map(([k,v])=>(OSTATUS[k]?OSTATUS[k][0]:k)+' '+v).join('、')||'—'}</small></div></div>
      <div class="panel"><h2>庫存</h2>${r.stock.length?`<table><tr><th>品項</th><th>類型</th><th>狀態</th><th>剩餘</th></tr>${r.stock.map(x=>`<tr><td>${esc(x.title)}</td><td>${x.mode==='redeem'?'兌換制':'競標制'}</td><td>${STATUS[x.status]?STATUS[x.status][0]:x.status}</td><td>${x.mode==='redeem'?x.stock+' 份':x.qty+' 件'}</td></tr>`).join('')}</table>`:'<div class="empty">沒有上架或草稿中的品項</div>'}</div>
      <div class="panel"><h2>帳務檢查</h2><div class="pad">${r.chain&&r.chain.ok?'<span class="badge">平台幣帳本鏈完整</span>':'<span class="badge red">帳本鏈異常，請先停開新標並通知工程</span>'}</div></div>`;
    }else{
      v.innerHTML=passPanel()+`<div class="panel"><h2>停開新標</h2><div class="pad"><div class="note">庫存缺口或帳務異常時先暫停：暫停期間不能上架新品項（草稿可先存），已在進行的不受影響。目前：<b>${d.paused?'已暫停':'正常'}</b></div><p><button class="btn ${d.paused?'pri':'warn'}" id="togglePause">${d.paused?'恢復開新標':'暫停開新標'}</button></p></div></div>
      <div class="panel"><h2>每月全員發放平台幣</h2><div class="pad"><div class="note">開啟後，每月 1 日起（台北時間）自動發給每位同仁（停權者不發），同月不重複。預設關閉。</div><div class="form"><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="wEnabled" style="width:auto;height:auto" ${d.welfare.enabled?'checked':''}> 啟用每月發放</label><label>每人每月點數<input id="wAmount" type="number" min="0" max="1000" value="${d.welfare.amount}"></label></div><p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="saveWelfare">儲存</button><button class="btn" id="grantNow">立即補發本月（已發過的不重複）</button></p></div></div>
      <div class="panel"><h2>兌換制：每人每月次數</h2><div class="pad"><div class="note">所有兌換制福利品共用同一份額度，每月 1 日（台北時間）重新計算；取消兌換會把次數還給同仁。競標制不受此限制。</div><div class="form"><label>每人每月可兌換次數<input id="limit" type="number" min="0" max="100" value="${d.monthlyLimit}"></label></div><p><button class="btn pri" id="saveLimit">儲存次數</button></p></div></div>
      <div class="panel"><h2>通知信設定</h2><div class="pad"><div class="note">得標、兌換成功、被超標都會從 <b>welfare@emc-art.com</b> 寄信（與團購站相同的 Brevo／Resend 服務，Worker 需有 <code>BREVO_API_KEY</code> 或 <code>RESEND_API_KEY</code>）。同仁隨時可在前台「我的福利品」看兌換碼，也能在「兌換核銷」按「重寄信」補寄。</div>
      <p><button class="btn" id="testMail">寄測試信給我</button></p>
      <details><summary style="cursor:pointer;color:var(--muted)">備援：Gmail 寄件信箱（一般不用填）</summary><div class="form" style="margin-top:10px"><label>Gmail 帳號（尚未設定寄信服務時才使用）<input id="mailAcc" value="${esc(d.mailAccount)}"></label></div><p><button class="btn" id="saveMail">儲存備援信箱</button></p></details></div></div>`;
    }
  }
  let passes=null;
  function passPanel(){
    if(!passes)return '<div class="panel"><h2>福利品密碼</h2><div class="empty">讀取中…</div></div>';
    const e=passEdit===null?null:(passEdit==='new'?{id:'',name:'',level:'user'}:passes.find(g=>g.id===passEdit));
    return `<div class="panel"><h2>福利品密碼（進站登入以外，也能直接輸入密碼）</h2><div class="pad"><div class="note">每組密碼有名稱與權限：<b>管理者</b>可進後台，<b>一般</b>只能出價與兌換（身分名稱＝這組的名稱）。密碼只存雜湊，看不到原文，忘記請直接重設；密碼身分只能用在福利品，登入後 12 小時失效。</div>
    ${passes.length?`<table><tr><th>名稱</th><th>權限</th><th>操作</th></tr>${passes.map(g=>`<tr><td><b>${esc(g.name)}</b></td><td>${g.level==='admin'?'<span class="badge amber">管理者</span>':'<span class="badge">一般</span>'}</td><td><div style="display:flex;gap:4px"><button class="btn sm" data-pedit="${esc(g.id)}">編輯／重設密碼</button><button class="btn sm warn" data-pdel="${esc(g.id)}">刪除</button></div></td></tr>`).join('')}</table>`:'<div class="empty">還沒有密碼，按下方新增</div>'}
    ${e?`<form class="form" id="pf" style="margin-top:14px"><input type="hidden" name="pid" value="${esc(e.id)}"><label>名稱<input name="name" maxlength="20" required value="${esc(e.name)}"></label><label>權限<select name="level"><option value="user" ${e.level==='user'?'selected':''}>一般（可出價兌換）</option><option value="admin" ${e.level==='admin'?'selected':''}>管理者（可進後台）</option></select></label><label class="wide">${e.id?'新密碼（留空＝不改）':'密碼（至少 6 個字元）'}<input name="password" type="text" autocomplete="off" ${e.id?'':'required'}></label><div class="wide" style="display:flex;gap:8px"><button class="btn pri" type="submit">儲存</button><button class="btn" type="button" id="pCancel">取消</button></div></form>`:'<p style="margin-top:12px"><button class="btn pri" id="pNew">＋ 新增一組密碼</button></p>'}</div></div>`;
  }
  let passEdit=null;
  async function loadPasses(){passes=(await api('auctionPassList')).groups;render()}
  async function run(fn,ok){try{const r=await fn();if(ok)toast(typeof ok==='function'?ok(r):ok);await load();return r}catch(e){toast(e.message,1)}}
  async function shrink(file){
    const url=URL.createObjectURL(file),im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('無法讀取這張圖片'));i.src=url});
    const k=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
    for(const q of [.85,.7,.55]){const u=c.toDataURL('image/jpeg',q);if(u.length<1_100_000)return u}
    throw new Error('圖片太大，請換一張');
  }
  document.addEventListener('change',async ev=>{
    if(ev.target.id==='imgFile'&&ev.target.files[0]){
      const msg=$('imgMsg');msg.textContent='上傳中…';
      try{const r=await api('auctionImageUpload',{dataUrl:await shrink(ev.target.files[0])});$('imgVal').value=r.image;$('thumb').style.backgroundImage=`url('${img(r.image)}')`;$('thumb').textContent='';msg.textContent='已上傳（儲存後生效）'}
      catch(e){msg.textContent=e.message;toast(e.message,1)}
      return}if(ev.target.id==='modeSel'){newMode=ev.target.value;render()}});
  document.addEventListener('click',async ev=>{
    const t=ev.target.closest('[data-t]');if(t){tab=t.dataset.t;if(tab==='users'){users=null;render();users=await api('auctionUserList').catch(e=>(toast(e.message,1),null));}if(tab==='settings')loadPasses().catch(e=>toast(e.message,1));if(tab==='report'){report=null;render();report=await api('auctionReport',{}).catch(e=>(toast(e.message,1),null))}render();return}
    if(ev.target.closest('[data-uedit]')){userEdit=ev.target.closest('[data-uedit]').dataset.uedit;render();scrollTo(0,0);return}
    if(ev.target.closest('#uCancel')){userEdit=null;render();return}
    if(ev.target.closest('#doGrant')){const holder=$('gHolder').value,itemId=$('gItem').value;if(itemId&&confirm('確定發放給 '+holder+'？將產生兌換碼並寄通知信。'))run(async()=>{const r=await api('auctionGrant',{holder,itemId});users=await api('auctionUserList');return r},r=>'已發放，兌換碼 '+r.code);return}
    const g=a=>ev.target.closest(`[${a}]`)?.getAttribute(a);
    if(g('data-new')){newMode=g('data-new');editing=0;render();return}
    if(ev.target.closest('#imgClear')){$('imgVal').value='';$('thumb').style.backgroundImage='';$('thumb').textContent='尚未上傳';return}
    if(ev.target.closest('#cancelEdit')){editing=null;render();return}
    let id;
    if(id=g('data-edit')){editing=id;render();scrollTo(0,0);return}
    if(id=g('data-pub')){if(ev.target.closest('form'))return;const it=d.items.find(i=>i.id===id);if(!it.confirmed&&!confirm('上架前請確認：這不是借測／待退／指定用途的公關品。確定要上架嗎？'))return;return run(()=>api('auctionAdminSave',{...it,id,publish:true,confirmed:true}),'已上架')}
    if(id=g('data-del')){if(confirm('刪除這份草稿？'))run(()=>api('auctionAdminDelete',{id}),'已刪除');return}
    if(id=g('data-end')){if(confirm('提早結標？將依目前出價排序，前幾名得標、其餘退回。'))run(()=>api('auctionAdminEndNow',{id}),r=>r.won?`已結標，${r.winners} 位得標並已通知`:'已結標（無人出價）');return}
    if(id=g('data-cancel')){if(confirm('下架這件福利品？競標中所有出價者的平台幣會全額退回（已兌換的訂單不受影響）。'))run(()=>api('auctionAdminCancel',{id}),'已下架');return}
    if(id=g('data-bids')){const r=await api('auctionAdminBids',{itemId:id}).catch(e=>toast(e.message,1));if(r){bidsOf=r.bids;render()}return}
    if(g('data-redeem')){const c=g('data-redeem');if(confirm('確認交付商品並核銷兌換碼 '+c+'？'))run(()=>api('auctionRedeem',{code:c}),'已核銷');return}
    if(ev.target.closest('#doRedeem')){const c=$('code').value.trim();if(c)run(()=>api('auctionRedeem',{code:c}),r=>`已核銷：${r.order.holder}／${r.order.title}`);return}
    if(id=g('data-ext')){const days=prompt('延長幾天？','7');if(days)run(()=>api('auctionOrderExtend',{orderId:id,days:+days}),'已延長');return}
    if(id=g('data-resend')){run(()=>api('auctionOrderResend',{orderId:id}),r=>'通知信：'+(MAIL[r.mailStatus]||r.mailStatus));return}
    if(id=g('data-ocancel')){const reason=prompt('取消原因（款項全額退回，兌換制的次數與庫存一併回復）：');if(reason)run(()=>api('auctionOrderCancel',{orderId:id,reason}),'已取消並退款');return}
    if(id=g('data-round')){if(confirm('開放下一輪？每人可多領 1 件（仍受每月次數限制）。'))run(()=>api('auctionOpenRound',{id}),r=>'已開放第 '+r.round+' 輪');return}
    if(ev.target.closest('#pNew')){passEdit='new';render();return}
    if(g('data-pedit')){passEdit=g('data-pedit');render();return}
    if(ev.target.closest('#pCancel')){passEdit=null;render();return}
    if(g('data-pdel')){if(confirm('刪除這組密碼？使用這組密碼登入的人會立刻失效。'))run(async()=>{await api('auctionPassDelete',{id:g('data-pdel')});await loadPasses()},'已刪除');return}
    if(ev.target.closest('#togglePause')){run(()=>api('auctionSetPaused',{paused:!d.paused}),'已更新');return}
    if(ev.target.closest('#saveWelfare')){run(()=>api('auctionSetWelfare',{enabled:$('wEnabled').checked,amount:+$('wAmount').value}),'已儲存');return}
    if(ev.target.closest('#grantNow')){if(confirm('立即發放本月平台幣給所有同仁（已發過的不重複）？'))run(()=>api('auctionGrantMonthly',{}),r=>`已發給 ${r.granted} 人，略過 ${r.skipped} 人`);return}
    if(ev.target.closest('#repGo')){report=await api('auctionReport',{month:$('repMonth').value}).catch(e=>(toast(e.message,1),report));render();return}
    if(ev.target.closest('#saveLimit')){run(()=>api('auctionSetLimit',{limit:+$('limit').value}),'已儲存');return}
    if(ev.target.closest('#testMail')){run(()=>api('auctionSetMail',{account:d.mailAccount,test:true}),r=>'測試信：'+(MAIL[r.test]||r.test));return}
    if(ev.target.closest('#saveMail')){run(()=>api('auctionSetMail',{account:$('mailAcc').value.trim()}),'已儲存')}
  });
  document.addEventListener('submit',async ev=>{
    if(ev.target.getAttribute('id')==='pf'){ev.preventDefault();const fd=Object.fromEntries(new FormData(ev.target).entries());fd.id=fd.pid;await run(async()=>{await api('auctionPassSave',fd);passEdit=null;await loadPasses()},'已儲存');return}
    if(ev.target.id==='uf'){ev.preventDefault();const fd=Object.fromEntries(new FormData(ev.target).entries());await run(async()=>{const r=await api('auctionUserSet',{holder:fd.holder,limit:fd.limit,bonus:+fd.bonus||0,blocked:fd.blocked==='on',note:fd.note||''});users=await api('auctionUserList');userEdit=null;return r},'已儲存');return}
    if(ev.target.id!=='f')return;ev.preventDefault();
    const fd=Object.fromEntries(new FormData(ev.target).entries());
    const it=editing?d.items.find(i=>i.id===editing):null;
    const body={...(it?{mode:it.mode,qty:it.qty,startPrice:it.startPrice,step:it.step,cap:it.cap,durationH:it.durationH}:{mode:newMode}),...fd,id:it?it.id:'',publish:ev.submitter?.dataset.pub==='1'};
    if(it)body.mode=it.mode;
    body.confirmed=fd.confirmed==='on';body.deadline=fd.deadlineDate?new Date(fd.deadlineDate+'T23:59:59+08:00').getTime():0;delete body.deadlineDate;
    if(fd.startAt)body.startAt=new Date(fd.startAt).getTime();else delete body.startAt;
    const r=await run(()=>api('auctionAdminSave',body),r=>r.note||(body.publish?'已上架':'已儲存'));
    if(r)editing=null,render();
  });
  load();
})();
