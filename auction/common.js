/* 福利品競標：共用（API、登入 token、深淺色、格式化）。深淺色跟網站左側按鈕（localStorage designRequestThemeV1）。 */
(()=>{
  const API='https://machi-design-api.machi-chen.workers.dev/api';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const token=()=>{try{if(localStorage.getItem('designRequestEditorLoggedOut')==='1'||sessionStorage.getItem('designRequestEditorLoggedOut')==='1')return '';return localStorage.getItem('designRequestEditorToken')||localStorage.getItem('auctionPassToken')||''}catch(e){return ''}};
  async function api(action,payload={}){
    const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,...payload,editorToken:token()}),cache:'no-store'});
    const d=await r.json();
    if(!d||d.ok===false)throw new Error(d?.error||'操作失敗');
    return d;
  }
  const fmt=n=>(Math.round(Number(n||0)*10)/10).toLocaleString('zh-TW',{maximumFractionDigits:1});
  const when=ms=>ms?new Date(ms).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
  const left=ms=>{if(ms<=0)return '已結束';const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} 天 ${h} 小時`:h?`${h} 小時 ${m} 分`:`${m} 分 ${s%60} 秒`};
  const setTheme=()=>{let t='light';try{t=localStorage.getItem('designRequestThemeV1')==='dark'?'dark':'light'}catch(e){}document.documentElement.dataset.theme=t};
  setTheme();addEventListener('storage',setTheme);addEventListener('message',e=>{if(e.data&&e.data.type==='pixelOfficeTheme')setTheme()});
  const toast=(msg,bad)=>{const t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),3600)};
  const img=v=>v&&v.startsWith('img:')?API+'-image?id='+encodeURIComponent(v.slice(4)):v||'';

  /* 福利品密碼登入：進站登入（主站）或直接輸入密碼；密碼身分只能用在福利品。 */
  function loginBox(onDone,title){
    const d=document.createElement('div');d.className='panel';
    d.innerHTML=`<div class="pad" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap"><div><b>${title||'登入後才能出價與兌換'}</b><br><small style="color:var(--muted)">可進站登入，或直接輸入福利品密碼</small></div><form style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="password" name="pw" placeholder="福利品密碼" autocomplete="current-password" style="width:180px"><button class="btn pri" type="submit">登入</button><a class="btn" href="../">進站登入</a></form></div>`;
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();const pw=e.target.pw.value;if(!pw)return;try{const r=await api('auctionPassLogin',{password:pw});localStorage.setItem('auctionPassToken',r.token);localStorage.setItem('auctionPassName',r.name+(r.level==='admin'?'（管理者）':''));onDone()}catch(x){toast(x.message,1)}};
    return d;
  }
  async function passLogout(){try{await api('auctionPassLogout')}catch(e){}localStorage.removeItem('auctionPassToken');localStorage.removeItem('auctionPassName');location.reload()}
  window.AU={img,API,esc,token,api,fmt,when,left,toast,loginBox,passLogout};
})();
