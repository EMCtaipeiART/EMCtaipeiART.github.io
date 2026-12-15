/* 福利品競標：共用（API、登入 token、深淺色、格式化）。深淺色跟網站左側按鈕（localStorage designRequestThemeV1）。 */
(()=>{
  const API='https://machi-design-api.machi-chen.workers.dev/api';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const token=()=>{try{if(localStorage.getItem('designRequestEditorLoggedOut')==='1'||sessionStorage.getItem('designRequestEditorLoggedOut')==='1')return '';return localStorage.getItem('designRequestEditorToken')||''}catch(e){return ''}};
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

  /* 在本頁直接用 Google 信箱登入（不跳回首頁）：用 Google 官方按鈕，回來的憑證交給後端 googleLogin，存成與主站相同的登入資料。 */
  const GCID='501170620928-dh3e431763b4ah8crq7kirmsu8m17bdj.apps.googleusercontent.com';
  function saveLogin(d){
    const st=d.settings||{},put={designRequestEditorUser:d.user,designRequestEditorDisplayName:st.displayName||st['顯示名']||st.name||st['名字']||d.user,designRequestEditorAccount:d.account||d.email||'',designRequestEditorToken:d.token,designRequestEditorGroup:st.designType||st['設計類型']||st.designGroup||'',designRequestEditorDepartment:st.department||st['部門']||'',designRequestEditorRawGroup:st.group||st['組別']||''};
    try{localStorage.setItem('v5SessionBackup',JSON.stringify(put));localStorage.removeItem('designRequestEditorLoggedOut');sessionStorage.removeItem('designRequestEditorLoggedOut');for(const [k,v] of Object.entries(put)){if(v){localStorage.setItem(k,v);sessionStorage.setItem(k,v)}else{localStorage.removeItem(k);sessionStorage.removeItem(k)}}}catch(e){}
  }
  function googleLogin(slot,onDone){
    const go=()=>{try{
      google.accounts.id.initialize({client_id:GCID,ux_mode:'popup',auto_select:false,callback:async r=>{try{const d=await api('googleLogin',{credential:r.credential||''});if(!d.token)throw new Error(d.error||'登入沒有完成');saveLogin(d);onDone()}catch(e){toast('登入失敗：'+e.message,1)}}});
      slot.innerHTML='';google.accounts.id.renderButton(slot,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'signin_with',locale:'zh-TW',width:280});
    }catch(e){slot.innerHTML='<small>Google 登入元件載入失敗，請重新整理再試</small>'}};
    if(window.google&&google.accounts&&google.accounts.id)return go();
    let t=document.getElementById('gsiScript');if(!t){t=document.createElement('script');t.id='gsiScript';t.src='https://accounts.google.com/gsi/client';t.async=true;document.head.appendChild(t)}
    t.addEventListener('load',go,{once:true});
  }
  window.AU={img,API,esc,token,api,fmt,when,left,toast,googleLogin};
})();
