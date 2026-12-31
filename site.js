  (()=>{
    'use strict';
    const API='https://machi-design-api.machi-chen.workers.dev/api';
    const DESIGNERS=['Anna','Noise','Amber','Machi','Leona'];// 預設＝後台設計列表的輪值順序（平面1>影音1>平面2>平面3>平面4）；讀到資料庫後會依「新專案輪值」重排（applyDesignerOrder）
    function applyDesignerOrder(){
      try{
        const base=DESIGNERS.slice(),rank=n=>{const r=state.settings.find(x=>String(x['名字']||'').trim().toLowerCase()===n.toLowerCase());return [Number(r&&r['新專案輪值'])||99,r&&String(r['組別']||'').trim()==='影音'?1:0]};
        const next=base.slice().sort((a,b)=>{const x=rank(a),y=rank(b);return x[0]-y[0]||x[1]-y[1]||base.indexOf(a)-base.indexOf(b)});
        if(next.some((n,i)=>n!==DESIGNERS[i]))DESIGNERS.splice(0,DESIGNERS.length,...next);
      }catch(err){}
    }
    const SHORT_HEADS=new Set(['Machi','Noise']); // 男生頭像圖只到下巴，顯示比例要另外調
    const STATUS_TEXT={present:'在座工作中',overtime:'加班中',lunch:'用餐中',meeting:'開會中',leave:'休假中',offwork:'已下班',toilet:'去廁所',abroad:'出國中',out:'公出工作中'};
    const WORKING=new Set(['present','overtime']);
    /* 狀態：顯示名稱、配色 class。「未執行」＝資料庫的「未開始」。 */
    const ST={'未開始':{label:'未執行',cls:'st-todo'},'執行中':{label:'執行中',cls:'st-doing'},'過稿中':{label:'過稿中',cls:'st-review'},'修改中':{label:'修改中',cls:'st-revise'},'已完成':{label:'已完成',cls:'st-done'},'暫停中':{label:'暫停中',cls:'st-pause'}};
    const COLUMNS=[
      {key:'todo',title:'未執行',color:'var(--st-todo)',status:'未開始'},
      {key:'doing',title:'執行中',color:'var(--st-doing)',status:'執行中'},
      {key:'revise',title:'修改中',color:'var(--st-revise)',status:'修改中'},
      {key:'review',title:'過稿中',color:'var(--st-review)',status:'過稿中'},
      {key:'done',title:'已完成',color:'var(--st-done)',status:'已完成'},
      {key:'pause',title:'暫停中',color:'var(--st-pause)',status:'暫停中'}
    ];
    const PLATFORMS=['Facebook','Instagram','Line','其他平台'];
    const PLATFORM_SPECS={Facebook:'1:1，1200 x 1200px',Instagram:'4:5，1080 x 1350px',Line:'1:1，1040 x 1040px'};
    const DEFAULT_CC=['machi.chen@emctaipei.com','anna.hsu@emctaipei.com','amber.tian@emctaipei.com','leona.chen@emctaipei.com','eric.fu@emctaipei.com'];
    const RECIPIENT_NAMES={Machi:'陳柏政',Anna:'許芷芸',Karl:'李卡爾',Noise:'Noise',Amber:'Amber Tian',Leona:'陳家蓁'};
    const LATEST_PAGE=12,COLUMN_PAGE=10;
    /* 專案頁狀態欄順序：設計師可拖曳欄位標題調整；個人偏好，記在這台電腦（localStorage）與帳號（設定表「專案欄位順序」） */
    /* 首頁綠底漸層：全站共用（管理者與 Machi 可編輯，存在後端，所有人包含未登入都看得到）。
       預設「依節慶日期自動換」，每個節慶只保留一週：萬聖節 10/25–10/31、聖誕節 12/19–12/25、跨年 12/26–1/1、新年（農曆，除夕到初五）、情人節 2/8–2/14、端午與中秋（節日前 5 天到後 1 天）；
       其他日子用 base 配色（沒設定就是預設綠）。也可以改成固定一組（fixed）。 */
    const HERO_KEY='v5HeroCfg',HERO_DEFAULT='#2bbf4c|#0f8f61|#0a5a3d';
    const HERO_FESTS=[['','無節慶',''],['halloween','萬聖節','#3b1c6e|#160a29|#050507'],['xmas','聖誕節','#e8493e|#b3202a|#650e19'],['nye','跨年','#6950b7|#302364|#100d30'],['cny','新年（農曆）','#ff4d3d|#c4161c|#7a0c10'],['valentine','情人節','#ff9ec0|#e8588e|#9c2a5c'],['duanwu','端午節','#8fcf7a|#3f9a5a|#1c5a3a'],['midautumn','中秋節','#2f4f94|#17305f|#0a1536']];
    const HERO_PRESETS=[['預設綠','#2bbf4c|#0f8f61|#0a5a3d'],['海洋藍','#4aa8ff|#1f6fd1|#123a7a'],['薰衣草','#b79cff|#7a55d6|#3f2a8a'],['夕陽橘','#ffb15c|#f07a22|#a8420f'],['玫瑰粉','#ff8fb1|#e0457a|#8e1f4a'],['石墨灰','#8b97a3|#4a5560|#222a31']];
    const HERO_CNY={2026:'2026-02-17',2027:'2027-02-06',2028:'2028-01-26',2029:'2029-02-13',2030:'2030-02-03',2031:'2031-01-23',2032:'2032-02-11',2033:'2033-01-31',2034:'2034-02-19',2035:'2035-02-08',2036:'2036-01-28',2037:'2037-02-15',2038:'2038-02-04',2039:'2039-01-24',2040:'2040-02-12'};
    const HERO_DUANWU={2026:'2026-06-19',2027:'2027-06-09',2028:'2028-05-28',2029:'2029-06-16',2030:'2030-06-05',2031:'2031-06-24',2032:'2032-06-12',2033:'2033-06-01',2034:'2034-06-20',2035:'2035-06-10'};
    const HERO_ZHONGQIU={2026:'2026-09-25',2027:'2027-09-15',2028:'2028-10-03',2029:'2029-09-22',2030:'2030-09-12',2031:'2031-10-01',2032:'2032-09-19',2033:'2033-09-08',2034:'2034-09-27',2035:'2035-09-16'};
    const heroValid=v=>{const p=String(v||'').toLowerCase().split('|');return (p.length===3||(p.length===4&&HERO_FESTS.some(f=>f[0]&&f[0]===p[3])))&&p.slice(0,3).every(x=>/^#[0-9a-f]{6}$/.test(x))};
    let heroFrameOn=true;/* 節慶頭像框（萬聖節、聖誕節、跨年）：編輯背景可以關掉 */
    function applyHeroBg(v){const h=document.documentElement,st=h.style;if(heroValid(v)){const p=String(v).toLowerCase().split('|');st.setProperty('--hero-a',p[0]);st.setProperty('--hero-b',p[1]);st.setProperty('--hero-c',p[2]);if(p[3])h.setAttribute('data-hero-fest',p[3]);else h.removeAttribute('data-hero-fest');if(p[3]&&heroFrameOn)h.setAttribute('data-hero-frame','1');else h.removeAttribute('data-hero-frame');heroScene(HERO_FESTS.some(f=>f[0]&&f[0]===p[3]),p[3])}else{['--hero-a','--hero-b','--hero-c'].forEach(k=>st.removeProperty(k));h.removeAttribute('data-hero-fest');h.removeAttribute('data-hero-frame');heroScene(false,'')}}
    /* 統一 Fluent 3D emoji：四個主物件與兩個景深配件，中央保留操作空間。 */
    const HERO_EMOJI={
      halloween:['jack-o-lantern','ghost','balloon-purple','bat','balloon-orange','sparkles'],
      xmas:['christmas_tree','snowman','wrapped_gift','bell','snowflake','star'],
      nye:['party_popper','bottle_with_popping_cork','balloon-purple','balloon-white','star','sparkles'],
      cny:['custom-lion','fireworks','firecracker','wrapped_gift','star','sparkles'],
      valentine:['red_heart','teddy_bear','love_letter','rose','sparkling_heart','sparkles'],
      duanwu:['custom-zongzi','dragon_face','herb','canoe','leafy_green','sparkles'],
      midautumn:['full_moon_face','rabbit','moon_cake','red_paper_lantern','star','sparkles']
    };
    // 台北日曆年：1 月慶祝當年，其餘月份（含手動套用）迎接下一年。
    function heroNYEYear(dateMs=Date.now()){
      const d=new Date(dateMs+8*3600000);return d.getUTCFullYear()+(d.getUTCMonth()===0?0:1);
    }
    function heroNYEScene(sc){
      // 兩翼有中央遮罩；年份另留上方專區，不穿過標題、表單或頭像。
      const wings=document.createElement('div');wings.className='nye-wings';
      while(sc.firstChild)wings.appendChild(sc.firstChild);
      sc.appendChild(wings);
      wings.insertAdjacentHTML('beforeend','<div class="nye-fireworks">'+Array.from({length:7},(_,i)=>'<div class="nye-firework nye-firework-'+i+'" style="--burst-delay:'+(-Math.random()*6).toFixed(2)+'s;--burst-duration:'+(3.4+Math.random()*2.8).toFixed(2)+'s"><div class="nye-burst"></div><div class="nye-trail"></div></div>').join('')+'</div><div class="nye-confetti">'+Array.from({length:24},(_,i)=>'<i style="--x:'+(i%2?83+(i*7%16):1+(i*7%16))+'%;--y:'+((i*29+5)%96)+'%;--delay:'+(-i*.83)+'s;--fall:'+(7+i%5)+'s;--turn:'+(i*47)+'deg"></i>').join('')+'</div>');
      /* 繁星：鋪滿整片夜空（含中央，場景在內容後面），大小、亮度、閃爍節奏各自不同 */
      sc.insertAdjacentHTML('afterbegin','<div class="nye-stars">'+Array.from({length:90},(_,i)=>'<i'+(i%11?'':' class="big"')+' style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*96).toFixed(1)+'%;--s:'+(1+Math.random()*1.8).toFixed(1)+'px;--t:'+(2+Math.random()*3.5).toFixed(1)+'s;--d:'+(-Math.random()*5).toFixed(1)+'s"></i>').join('')+'</div>');
      /* 煙火：每次綻放前隨機換顏色、大小與左右兩側的位置（綻放週期起點是透明的，看不到跳動） */
      const fwColors=['#ffd36b','#ff5fa8','#4fe3ff','#b98cff','#63f59a','#ff7a4d','#ff4d5e','#6f9bff','#fff1c9'],rnd=(a,b)=>a+Math.random()*(b-a);
      wings.querySelectorAll('.nye-firework').forEach((fw,i)=>{const shuffle=()=>{const narrow=matchMedia('(max-width:720px)').matches,side=i%2?'right':'left';fw.style.setProperty('--fw',fwColors[Math.floor(Math.random()*fwColors.length)]);fw.style.width=Math.round(narrow?rnd(120,190):rnd(130,330))+'px';fw.style.left=fw.style.right=fw.style.bottom='auto';fw.style[side]=narrow?Math.round(rnd(-80,-35))+'px':rnd(-5,15).toFixed(1)+'%';fw.style.top=rnd(-8,62).toFixed(1)+'%'};shuffle();fw.querySelector('.nye-burst').addEventListener('animationiteration',shuffle)});
      sc.insertAdjacentHTML('beforeend','<div class="nye-midnight"><span class="nye-kicker">THE MIDNIGHT CELEBRATION</span><strong class="nye-year">'+heroNYEYear()+'</strong><div class="nye-countdown" aria-live="off"></div></div>');
    }
    function heroNYECountdown(sc){
      const clock=sc.querySelector('.nye-countdown'),year=sc.querySelector('.nye-year');
      const reduced=matchMedia('(prefers-reduced-motion:reduce)');
      const units=['時','分','秒','毫秒']; // 天數併入時數（1 天 2 小時＝26 時）
      clock.innerHTML=units.map(unit=>'<div class="nye-unit"><span class="nye-flap">'+['top','bottom','fold-top','fold-bottom'].map(part=>'<span class="nye-half nye-'+part+'"><span></span></span>').join('')+'</span><span class="nye-unit-label">'+unit+'</span></div>').join('');
      const cards=Array.from(clock.querySelectorAll('.nye-flap'));
      const labels=clock.querySelectorAll('.nye-unit-label');
      cards[3].classList.add('nye-flap-ms');
      let timer=0,done=false,visible=true;
      const finish=e=>{if(e.animationName==='nyeFlipBottom'){const card=e.target.parentElement;card.querySelector('.nye-bottom > span').textContent=card.dataset.value;card.classList.remove('is-flipping')}};
      clock.addEventListener('animationend',finish);
      function render(animate){
        const now=Date.now(),d=new Date(now+8*3600000),celebrating=d.getUTCMonth()===0;
        const targetYear=heroNYEYear(now);
        if(year.textContent!==String(targetYear))year.textContent=targetYear;
        // 絕對時間重算，避免背景分頁節流與跨年時負數／跳到下一年。
        const left=Math.max(0,Date.UTC(targetYear,0,1)-8*3600000-now),seconds=Math.floor(left/1000);
        const values=celebrating?['新','年','快','樂']:[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60,Math.floor(left%1000/10)].map(n=>String(n).padStart(2,'0')); // 毫秒只取前兩位
        done=celebrating;
        clock.classList.toggle('is-celebrating',celebrating);
        cards.forEach((card,i)=>{
          const value=values[i],old=card.dataset.value;
          const label=celebrating?'':units[i];if(labels[i].textContent!==label)labels[i].textContent=label;
          if(value===old&&animate)return;
          card.classList.remove('is-flipping');
          const faces=card.querySelectorAll('.nye-half > span');
          faces[0].textContent=value;faces[1].textContent=value;
          faces[2].textContent=old===undefined?value:old;faces[3].textContent=value;
          card.dataset.value=value;
          if(animate&&!reduced.matches&&old!==undefined&&old!==value){
            faces[1].textContent=old; // 舊牌下半部保持可見，直到新牌落下。
            void card.offsetWidth; // 重新啟動這張牌；靜止的牌不重畫動畫。
            card.classList.add('is-flipping');
          }
        });
      }
      // 毫秒牌約每 0.07 秒翻一張；跨年後或倒數不在畫面上時降為每秒一次，省電。
      const wait=()=>done||!visible?1000-Date.now()%1000:70;
      function tick(){
        clearTimeout(timer);render(true);
        timer=setTimeout(tick,wait());
      }
      function sync(){
        clearTimeout(timer);render(false);
        if(!document.hidden)timer=setTimeout(tick,wait());
      }
      const seen=new IntersectionObserver(es=>{const v=es[es.length-1].isIntersecting;if(v!==visible){visible=v;sync()}});
      seen.observe(clock);
      document.addEventListener('visibilitychange',sync);
      reduced.addEventListener('change',sync);
      sync();
      return ()=>{clearTimeout(timer);seen.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);clock.removeEventListener('animationend',finish)};
    }
    let heroSceneCleanup=()=>{};
    function heroScene(on,fest){
      const hero=document.querySelector('.hero');if(!hero)return;
      const previous=hero.querySelector('.hero-scene');
      if(on&&previous&&previous.dataset.fest===fest){if(fest==='nye')previous.querySelector('.nye-year').textContent=heroNYEYear();return;}
      heroSceneCleanup();heroSceneCleanup=()=>{};if(previous)previous.remove();
      if(!on)return;
      const sc=document.createElement('div');sc.className='hero-scene';sc.dataset.fest=fest;sc.setAttribute('aria-hidden','true');
      const items=HERO_EMOJI[fest]||[];
      sc.innerHTML='<div class="hf-aura"></div><div class="hf-halo hf-halo-left"></div><div class="hf-halo hf-halo-right"></div>'+items.map((name,i)=>'<div class="he he-'+i+'" style="--delay:'+(-i*1.4)+'s;--duration:'+(6+i*.7)+'s;--depth:'+(i<2?20:i<4?12:6)+'"><div class="he-float"><img src="'+(name.startsWith('nye/')?'assets/festival/'+name+'.webp':name.startsWith('custom-')?'assets/festival/custom/'+name+'.webp':'assets/festival/fluent3d/'+name+'.webp')+'" alt="" decoding="async" draggable="false"></div></div>').join('')+'<div class="hf-dust">'+Array.from({length:18},(_,i)=>'<i style="--x:'+((i*37+11)%100)+'%;--y:'+((i*23+7)%100)+'%;--delay:'+(-i*.7)+'s"></i>').join('')+'</div>';
      if(fest==='nye')heroNYEScene(sc);
      hero.prepend(sc);sc.querySelectorAll('img').forEach(i=>{i.fetchPriority='high';const ok=()=>i.classList.add('ld');if(i.complete&&i.naturalWidth)ok();else{i.addEventListener('load',ok,{once:true});i.addEventListener('error',ok,{once:true})}});
      const cleanupCountdown=fest==='nye'?heroNYECountdown(sc):()=>{};
      const motion=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');let raf=0;
      const move=e=>{if(!motion.matches||raf)return;const x=e.clientX,y=e.clientY;raf=requestAnimationFrame(()=>{raf=0;const r=hero.getBoundingClientRect();sc.style.setProperty('--mx',((x-r.left)/r.width-.5)*2);sc.style.setProperty('--my',((y-r.top)/r.height-.5)*2)})};
      const reset=()=>{sc.style.setProperty('--mx',0);sc.style.setProperty('--my',0)};
      hero.addEventListener('pointermove',move,{passive:true});hero.addEventListener('pointerleave',reset);motion.addEventListener('change',reset);
      heroSceneCleanup=()=>{cleanupCountdown();cancelAnimationFrame(raf);hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',reset);motion.removeEventListener('change',reset)};
    }
    function heroFestOn(dateMs){
      const d=new Date(dateMs+8*3600000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,day=d.getUTCDate(),md=m*100+day,DAY=86400000;
      if(md>=1025&&md<=1031)return 'halloween';
      if(md>=1219&&md<=1225)return 'xmas';
      if(md>=1226||md===101)return 'nye';
      for(const yy of [y-1,y,y+1]){const c=HERO_CNY[yy];if(!c)continue;const cms=Date.parse(c+'T00:00:00Z'),now=Date.UTC(y,m-1,day);if(now>=cms-1*DAY&&now<=cms+5*DAY)return 'cny'}
      if(md>=208&&md<=214)return 'valentine';
      for(const [tbl,name] of [[HERO_DUANWU,'duanwu'],[HERO_ZHONGQIU,'midautumn']]){const c=tbl[y];if(!c)continue;const cms=Date.parse(c+'T00:00:00Z'),now=Date.UTC(y,m-1,day);if(now>=cms-5*DAY&&now<=cms+1*DAY)return name}
      return '';
    }
    function heroFestLabel(f){const x=HERO_FESTS.find(z=>z[0]===f);return x?x[1]:''}
    const heroCfgClean=c=>({auto:!c||c.auto!==false,base:heroValid(c&&c.base)&&String(c.base).split('|').length===3?String(c.base).toLowerCase():'',fixed:heroValid(c&&c.fixed)?String(c.fixed).toLowerCase():''});
    function heroValueFor(cfg,dateMs){
      const c=heroCfgClean(cfg);
      if(!c.auto)return c.fixed;
      const f=heroFestOn(dateMs==null?Date.now():dateMs);
      if(f){const x=HERO_FESTS.find(z=>z[0]===f);return x[2]+'|'+f}
      return c.base;
    }
    const loadHeroCfg=()=>{try{return JSON.parse(localStorage.getItem(HERO_KEY)||'null')}catch(err){return null}};
    let heroCfg=loadHeroCfg();
    try{localStorage.removeItem('v5HeroBg')}catch(err){}
    const paintHero=()=>{heroFrameOn=!(heroCfg&&heroCfg.frame===false);applyHeroBg(heroValueFor(heroCfg))};
    paintHero();
    async function pullHeroCfg(){
      try{const res=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'getHeroConfig',editorToken:session().token}),cache:'no-store'});const j=await res.json();
        if(j&&j.ok){heroCfg=j.config||null;try{if(j.config)localStorage.setItem(HERO_KEY,JSON.stringify(j.config));else localStorage.removeItem(HERO_KEY)}catch(err){}paintHero()}}catch(err){}
    }
    const heroCanEdit=()=>loggedIn()&&(isAdminAcct()||isMachiUser());
    function syncHeroEdit(){document.body.classList.toggle('can-hero-edit',heroCanEdit())}
    function openHeroEditor(){
      if(document.getElementById('heroModal')||!heroCanEdit())return;
      const cfg=heroCfgClean(heroCfg),before=heroValueFor(heroCfg);
      let auto=cfg.auto,fest=(cfg.fixed.split('|')[3])||'';
      let baseV=cfg.base||HERO_DEFAULT,fixedV=(cfg.fixed&&cfg.fixed.split('|').slice(0,3).join('|'))||HERO_DEFAULT;
      const back=document.createElement('div');back.id='heroModal';back.className='nc-back';
      const grad=v=>{const p=v.split('|');return 'radial-gradient(120px 60px at 50% -10%,'+p[0]+' 0%,'+p[1]+' 45%,'+p[2]+' 100%)'};
      const nowFest=heroFestOn(Date.now());
      back.innerHTML='<div class="nc-card" role="dialog" aria-modal="true" aria-label="編輯首頁背景" style="width:min(500px,100%)"><div class="nc-head"><div><h3>編輯首頁背景</h3><p>全站共用，所有人看到的都一樣；只有管理者與 Machi 可以編輯。</p></div></div><div class="nc-body"><div class="hb-modes"><label class="hb-auto"><input type="radio" name="hbMode" value="auto"'+(auto?' checked':'')+'> 自動：依節慶日期切換</label><label class="hb-auto"><input type="radio" name="hbMode" value="manual"'+(auto?'':' checked')+'> 手動：自己指定主題（立刻生效，不看日期）</label></div><p class="set-note" id="hbAutoNote"></p><div id="hbFestBox"><b class="hb-lb">手動指定的節慶主題</b><div class="hb-fest">'+HERO_FESTS.map(f=>'<button type="button" class="hb-chip" data-fest="'+f[0]+'">'+f[1]+'</button>').join('')+'</div></div><b class="hb-lb" id="hbColorLb"></b><div class="hb-pre">'+HERO_PRESETS.map(p=>'<button type="button" class="hb-sw" data-hb="'+p[1]+'" title="'+p[0]+'" style="background:'+grad(p[1])+'"></button>').join('')+'</div><div class="hb-prev" id="hbPrev"></div><div class="hb-row"><label>中心<input type="color" id="hbA"></label><label>中間<input type="color" id="hbB"></label><label>邊緣<input type="color" id="hbC"></label></div><label class="hb-auto" style="margin-top:12px"><input type="checkbox" id="hbFrame"'+(heroFrameOn?' checked':'')+'> 節慶頭像框：首頁頭像框一起換成節慶框（萬聖節幽靈框、聖誕節四款、跨年四款）</label><p class="set-note" style="margin-top:10px">節慶 3D emoji 會緩慢漂浮，搭配柔光與微光粒子；電腦另有滑鼠視差，減少動態模式會停止動畫。</p></div><div class="nc-foot"><button type="button" class="btn" data-hb-act="reset" style="margin-right:auto">恢復預設</button><button type="button" class="btn" data-hb-act="cancel">取消</button><button type="button" class="btn primary" data-hb-act="save">儲存</button></div></div>';
      const q=id=>back.querySelector('#'+id),colors=()=>[q('hbA').value,q('hbB').value,q('hbC').value].join('|');
      const setColors=v=>{const p=v.split('|');q('hbA').value=p[0];q('hbB').value=p[1];q('hbC').value=p[2]};
      const stash=()=>{if(auto)baseV=colors();else fixedV=colors()};
      const preview=()=>{if(auto){const f=nowFest;if(f){const x=HERO_FESTS.find(z=>z[0]===f);return x[2]+'|'+f}return colors()}return colors()+(fest?'|'+fest:'')};
      const refresh=()=>{
        q('hbFestBox').style.display=auto?'none':'';
        q('hbColorLb').textContent=auto?'非節慶日子的配色（預設綠）':'配色';
        q('hbAutoNote').textContent=auto?'節慶期間（每個節慶一週）自動換成：萬聖節 10/25–10/31、聖誕節 12/19–12/25、跨年 12/26–1/1、新年（農曆，除夕到初五）、情人節 2/8–2/14、端午節與中秋節（節日前 5 天到後 1 天）。'+(nowFest?'目前正在「'+heroFestLabel(nowFest)+'」期間，首頁會顯示節慶主題。':'目前不在節慶期間，首頁用下方配色。'):'手動模式：首頁一直使用下方選的主題與配色（可選「無節慶」只換配色），不會依日期變動；要回到自動時再切回「自動」。';
        const v=preview();q('hbPrev').style.background=grad(v);heroFrameOn=q('hbFrame').checked;applyHeroBg(v);
        back.querySelectorAll('.hb-sw').forEach(x=>x.classList.toggle('on',(auto||!fest)&&x.dataset.hb.toLowerCase()===colors().toLowerCase()));
        back.querySelectorAll('.hb-chip').forEach(x=>x.classList.toggle('on',x.dataset.fest===fest));
      };
      setColors(auto?baseV:fixedV);refresh();
      back.addEventListener('change',e=>{if(e.target.name==='hbMode'){stash();auto=e.target.value==='auto';setColors(auto?baseV:fixedV);refresh()}});
      back.addEventListener('input',e=>{if(e.target.type==='color'){stash();refresh()}});
      back.addEventListener('change',e=>{if(e.target.id==='hbFrame')refresh()});
      back.addEventListener('click',async e=>{
        const fe=e.target.closest('.hb-chip');if(fe){fest=fe.dataset.fest;const f=HERO_FESTS.find(x=>x[0]===fest);setColors(fest&&f?f[2]:HERO_DEFAULT);stash();refresh();return}
        const sw=e.target.closest('.hb-sw');if(sw){if(!auto)fest='';setColors(sw.dataset.hb);stash();refresh();return}
        const act=e.target.closest('[data-hb-act]');if(!act&&e.target!==back)return;
        const k=act?act.dataset.hbAct:'cancel';
        if(k==='save'){
          stash();act.disabled=true;
          const next={auto,base:baseV.toLowerCase()===HERO_DEFAULT?'':baseV.toLowerCase(),fixed:auto?'':(fixedV+(fest?'|'+fest:'')).toLowerCase(),frame:q('hbFrame').checked};
          try{const res=await api('saveHeroConfig',next);heroCfg=res.config||next;try{localStorage.setItem(HERO_KEY,JSON.stringify(heroCfg))}catch(err){}paintHero();back.remove();toast('已儲存首頁背景（全站生效）')}
          catch(err){act.disabled=false;toast('儲存失敗：'+(err.message||err),true)}
          return}
        if(k==='reset'){auto=true;fest='';baseV=HERO_DEFAULT;fixedV=HERO_DEFAULT;back.querySelector('input[name=hbMode][value=auto]').checked=true;setColors(HERO_DEFAULT);refresh();return}
        heroFrameOn=!(heroCfg&&heroCfg.frame===false);applyHeroBg(before);back.remove();
      });
      document.body.appendChild(back);
    }
    document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#heroEdit'))openHeroEditor()});
    setTimeout(()=>{if(session().token)pullHeroCfg();syncHeroEdit()},0);
    setInterval(()=>{if(!document.hidden&&session().token){pullHeroCfg()}},30*60*1000);
    const COL_ORDER_KEY='v5ColOrder',COL_STATUSES=COLUMNS.map(c=>c.status);
    let colOrderSynced=null;
    const cleanColOrder=list=>{const seen=new Set();return (Array.isArray(list)?list:[]).filter(s=>COL_STATUSES.includes(s)&&!seen.has(s)&&seen.add(s))};
    function loadColOrder(){try{return cleanColOrder(JSON.parse(localStorage.getItem(COL_ORDER_KEY)||'[]'))}catch(err){return []}}
    function orderedColumns(){
      const order=isDesignerSession()?(state.colOrder||(state.colOrder=loadColOrder())):[];
      if(!order.length)return COLUMNS.slice();
      const idx=new Map(order.map((s,i)=>[s,i]));
      return COLUMNS.slice().sort((a,b)=>(idx.has(a.status)?idx.get(a.status):99)-(idx.has(b.status)?idx.get(b.status):99));
    }
    async function pushColOrder(){
      if(!loggedIn())return;const snap=JSON.stringify(state.colOrder||[]);if(snap===colOrderSynced)return;
      try{await api('saveUserSettings',{account:selfAccount(),settings:{columnOrder:state.colOrder||[]}});colOrderSynced=snap}catch(err){}
    }
    function applyCloudColOrder(raw){
      const cloud=cleanColOrder(String(raw||'').split(/\s*[,，]\s*/));
      if(cloud.length){const changed=JSON.stringify(cloud)!==JSON.stringify(state.colOrder||loadColOrder());state.colOrder=cloud;colOrderSynced=JSON.stringify(cloud);try{localStorage.setItem(COL_ORDER_KEY,JSON.stringify(cloud))}catch(err){}if(changed&&state.view==='projects')renderProjects()}
      else{const local=state.colOrder||loadColOrder();colOrderSynced='[]';if(local.length){state.colOrder=local;pushColOrder()}}
    }
    function moveColumn(from,to,after){
      const cur=orderedColumns().map(c=>c.status).filter(s=>s!==from),at=cur.indexOf(to);if(at<0)return;
      cur.splice(at+(after?1:0),0,from);state.colOrder=cur;
      try{localStorage.setItem(COL_ORDER_KEY,JSON.stringify(cur))}catch(err){}
      renderProjects();pushColOrder();
    }
    /* 卡牌文字可以選取複製：設計師的卡牌是 draggable（拖到別的狀態欄），瀏覽器會把「在文字上按住拖曳」當成拖卡牌而不是選字。
       在文字上按下滑鼠時暫時關掉 draggable，讓文字能反白；按在卡牌空白處、狀態膠囊、頭像等地方仍然可以拖曳換狀態 */
    document.addEventListener('mousedown',e=>{
      const c=e.target.closest?.('div.card[data-dragok]');if(!c)return;
      const onText=Boolean(e.target.closest('.card-title,.id-pill,.client-pill,.ci-type,.ci-date,.ci-detail,.card-qty,.card-detail,.progress-label'))&&!e.target.closest('button,a,select,input,textarea');
      c.draggable=!onText;
    },true);
    document.addEventListener('dragstart',e=>{const h=e.target.closest?.('.column-head[draggable="true"]');if(!h)return;state.stDrag=h.closest('.column').dataset.status;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','col:'+state.stDrag)}catch(err){}h.closest('.column').classList.add('col-dragging')});
    document.addEventListener('dragover',e=>{if(!state.stDrag)return;const col=e.target.closest?.('.column[data-status]');if(!col)return;e.preventDefault();document.querySelectorAll('.column.col-over-l,.column.col-over-r').forEach(x=>{if(x!==col)x.classList.remove('col-over-l','col-over-r')});const r=col.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;col.classList.toggle('col-over-r',after);col.classList.toggle('col-over-l',!after)});
    document.addEventListener('drop',e=>{if(!state.stDrag)return;const col=e.target.closest?.('.column[data-status]');const from=state.stDrag;state.stDrag=null;document.querySelectorAll('.column.col-dragging,.column.col-over-l,.column.col-over-r').forEach(x=>x.classList.remove('col-dragging','col-over-l','col-over-r'));if(!col||col.dataset.status===from)return;e.preventDefault();const r=col.getBoundingClientRect();moveColumn(from,col.dataset.status,e.clientX>r.left+r.width/2)});
    document.addEventListener('dragend',()=>{if(!state.stDrag)return;state.stDrag=null;document.querySelectorAll('.column.col-dragging,.column.col-over-l,.column.col-over-r').forEach(x=>x.classList.remove('col-dragging','col-over-l','col-over-r'))});
    const $=id=>document.getElementById(id);
    const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const norm=value=>String(value||'').trim().toLowerCase();
    const state={
      rows:[],localRows:new Map(),settings:[],avatars:new Map(),customers:[],weights:[],mods:new Map(),people:{},levelConfig:null,archive:null,archiveLoading:false,
      loaded:false,view:'board',query:'',latestLimit:LATEST_PAGE,layouts:(()=>{const rd=k=>{try{return localStorage.getItem(k)}catch(err){return null}},old=rd('v5Layout'),pick=k=>{const v=rd(k)||old;return v==='list'?'list':'grid'};return {home:pick('v5LayoutHome'),projects:pick('v5LayoutProjects')}})(),
      /* 首頁「最新案件列表」與專案頁各自記住網格／列表，不再互相連動（沿用舊的單一設定當作兩邊的初始值） */
      get layout(){return this.layouts[this.view==='projects'?'projects':'home']},set layout(v){this.layouts[this.view==='projects'?'projects':'home']=v==='list'?'list':'grid'},sort:'desc',filtersHome:(()=>{const f={months:new Set(),statuses:new Set(),designers:new Set()};try{let raw=localStorage.getItem('v5Filters');if(localStorage.getItem('v5FiltersV')!=='4'){raw=null;localStorage.setItem('v5FiltersV','4');localStorage.removeItem('v5FiltersProjects');window.__filtReset=true;window.__monthsAllReset=true}const a=JSON.parse(raw||'null');if(a)for(const k of Object.keys(f))if(Array.isArray(a[k]))a[k].forEach(v=>f[k].add(String(v)));}catch(err){}return f})(),_fp:null,
      /* 首頁「最新案件列表」與專案頁各自一份篩選（月份／狀態／設計人），不再互相連動；雲端同步沿用在首頁那份（filtersHome），專案頁的只記在這個瀏覽器 */
      get filtersProjects(){if(!this._fp){const f={months:new Set(),statuses:new Set(),designers:new Set()};let raw=null;try{raw=localStorage.getItem('v5FiltersProjects')}catch(err){}if(raw){try{const a=JSON.parse(raw);for(const k of Object.keys(f))if(Array.isArray(a[k]))a[k].forEach(v=>f[k].add(String(v)))}catch(err){}}else for(const k of Object.keys(f))this.filtersHome[k].forEach(v=>f[k].add(v));this._fp=f}return this._fp},
      get filters(){return this.view==='projects'?this.filtersProjects:this.filtersHome},filterOpen:false,loginMenu:false,pendingStart:'',editing:false,editRow:null,saving:false,edits:new Map(),limits:{todo:COLUMN_PAGE,doing:COLUMN_PAGE,review:COLUMN_PAGE,revise:COLUMN_PAGE,done:COLUMN_PAGE,pause:COLUMN_PAGE},boardCols:(()=>{try{const n=+localStorage.getItem('v5BoardCols');return n>=1&&n<=4?n:3}catch(err){return 3}})(),home:'board',sortKey:'id',sortDir:'desc',lb:[],lbList:null,lbIdx:0,cols:null,colsOpen:false,colDrag:'',plistLimit:50,drag:null,pendingMove:null,
      selImg:new Set(),form:null,mail:null,detailId:'',gmail:null,signature:null,officeLoaded:false,syncText:''
    };

    /* ---------- 登入（與 index.html 共用 localStorage） ---------- */
    function sessionValue(key){try{if(localStorage.getItem('designRequestEditorLoggedOut')==='1'||sessionStorage.getItem('designRequestEditorLoggedOut')==='1')return '';return localStorage.getItem(key)||sessionStorage.getItem(key)||''}catch(err){return ''}}
    const session=()=>({token:sessionValue('designRequestEditorToken'),user:sessionValue('designRequestEditorUser'),name:sessionValue('designRequestEditorDisplayName')||sessionValue('designRequestEditorUser'),account:sessionValue('designRequestEditorAccount')});
    const loggedIn=()=>{const s=session();return Boolean(s.token&&(s.user||s.name))};
    /* 使用者等待後端時顯示載入畫面；清單外的動作（背景同步、心跳、樂觀更新的 update）不顯示。 */
    const BUSY_TEXT={
      刪除中:['delete','deleteAssignment','deleteCalMemo','deleteModificationRecord','deleteNotebookItem','deleteShortLink','deleteShortLinks','removeCaseDesignImage'],
      取消中:['cancelScheduledMail'],
      傳送中:['reportIssue','replyIssueReport'],
      /* 只有「下一步一定要等結果」的才遮畫面；其他存檔列在 BG_SAVE，在背景做 */
      儲存中:['addCustomer'],
      資料讀取中:['designCalendar','listShortLinks','searchGmailThreads']
    };
    const BG_SAVE=['add','batchAdd','addModificationRecord','updateModificationConfirm','saveAssignment','saveCalMemo','saveCustomerSettings','saveDutyOverride','saveHeroConfig','saveNotebookCategoryOrder','saveNotebookItem','savePixelHours','createShortLink','createShortLinksBatch','updateShortLink','moveCaseDesignImages','moveNotebookItem','ownerConfirmCases','updateIssueReportStatus','bookDutyMeetings','bindExistingThread'];
    /* 背景存檔：不遮畫面，上方小標籤顯示進度，做完之前關頁面會先提醒 */
    let bgSaves=0;
    /* 正在背景寄送的信（草稿物件）：寄完前同一件案件不能再開一封，避免重複寄出 */
    const outbox=new Set();
    const mailBusy=id=>[...outbox].some(d=>(d.ids||[d.id]).map(String).includes(String(id)));
    function blockIfSending(id){if(!mailBusy(id))return false;toast(`案件 ${caseNo(id)} 的信還在寄送中，寄完再操作`);return true}
    function paintSaveBadge(){
      let el=document.getElementById('bgSaveBadge');
      if(!el){if(!bgSaves)return;el=document.createElement('div');el.id='bgSaveBadge';el.className='bg-save';el.setAttribute('role','status');el.innerHTML='<span class="bg-save-spin" aria-hidden="true"></span><span class="bg-save-text"></span>';document.body.appendChild(el)}
      el.querySelector('.bg-save-text').textContent=outbox.size?'信件寄送中…':'背景儲存中…';el.hidden=!bgSaves;
    }
    const inBackground=task=>{bgSaves++;paintSaveBadge();return Promise.resolve(task).finally(()=>{bgSaves--;paintSaveBadge()})};
    window.addEventListener('beforeunload',e=>{if(bgSaves){e.preventDefault();e.returnValue=''}});
    function api(action,payload={},{quiet=false}={}){
      const text=!quiet&&Object.keys(BUSY_TEXT).find(k=>BUSY_TEXT[k].includes(action));
      const task=apiRequest(action,payload);
      if(!quiet&&BG_SAVE.includes(action))return inBackground(task);
      return text&&window.emcUI?window.emcUI.loading(task,text+'…'):task;
    }
    async function apiRequest(action,payload={}){
      const token=session().token;if(!token&&!['login','googleLogin'].includes(action))throw new Error('請先登入才能查看');
      const res=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,...payload,editorToken:token}),cache:'no-store'});
      const data=await res.json();
      if(token&&token!==session().token)throw new Error('登入狀態已變更');
      if(!data||data.ok===false){const err=new Error(data?.error||'操作失敗');err.reason=data?.reason;if(token&&['TOKEN_EXPIRED','ACCOUNT_DISABLED'].includes(err.reason))clearSession(err.reason);throw err}
      return data;
    }
    function toast(message,error=false){const el=$('toast');el.textContent=message;el.classList.toggle('error',error);el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),error?5200:3200)}

    /* ---------- 日期（台北時間） ---------- */
    const DAY=86400000;
    const ymd=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${String(d.getUTCDate()).padStart(2,'0')}`};
    function taipeiParts(){return Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]))}
    function taipeiToday(){const p=taipeiParts();return Date.UTC(+p.year,+p.month-1,+p.day)}
    /** 填需求的預設開始日：台北時間 18:00 以後算隔天（跟現行系統同一套規則）。 */
    function defaultStart(){const p=taipeiParts();return Date.UTC(+p.year,+p.month-1,+p.day)+(+p.hour>=18?DAY:0)}
    function parseDay(value){const m=String(value||'').match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN}
    /** 目前這輪修改的預計收到日：取最新未確認的一輪；修改中但都已確認時沿用最新一輪，避免退回原結束日。 */
    function revisionDue(row){
      const status=String(row['狀態']||'').trim();
      if(status==='已完成')return null;
      const list=(state.mods&&state.mods.get&&state.mods.get(String(row['案件編號']))||[]).filter(m=>(+m['修改次數']||0)>0&&!Number.isNaN(parseDay(m['修改日期']))).sort((a,b)=>(+b['修改次數']||0)-(+a['修改次數']||0));
      const hit=list.find(m=>!String(m['確認修正日']||'').trim())||(status==='修改中'?list[0]:null);
      return hit?{round:+hit['修改次數']||0,ms:parseDay(hit['修改日期']),created:parseDay(hit['建立日期'])}:null;
    }
    /** 倒數與進度：最後一天 99%，第一天約 1/總天數，逾期維持 99% 並標紅。 */
    function schedule(row){
      let start=parseDay(row['開始日期']),end=parseDay(row['結束日期']);const today=taipeiToday();
      if(String(row['狀態']||'').trim()==='修改中'){
        /* 修改中：用修改紀錄的「預計收到日」當截止日，不再拿原本的結束日（早就過了）算逾期 */
        const rev=revisionDue(row);
        if(rev){end=rev.ms;start=Number.isNaN(rev.created)?today:rev.created}
      }
      if(Number.isNaN(end))return {remaining:null,percent:0,late:false,total:null};
      const remaining=Math.round((end-today)/DAY);
      const total=Number.isNaN(start)?null:Math.max(1,Math.round((end-start)/DAY)+1);
      let percent=0;
      if(remaining<=0)percent=99;
      else if(total)percent=Math.max(0,Math.min(99,Math.round((1-remaining/total)*100)));
      return {remaining,percent,late:remaining<0,total};
    }
    function countdownText(s){if(s.remaining===null)return '未填結束日';if(s.remaining<0)return `已逾期 ${-s.remaining} 天`;if(s.remaining===0)return '今天截止';return `倒數 ${s.remaining} 天`}

    /* ---------- 頭像 ---------- */
    function buildAvatarMap(settingsRows){
      const map=new Map();
      for(const row of settingsRows||[]){const url=String(row['頭像連結']||'').trim();if(!/^https?:\/\//.test(url))continue;for(const key of [row['名字'],row['顯示名'],row['帳號']])if(norm(key))map.set(norm(key),url)}
      return map;
    }
    /* 企劃／專案同仁完成「個人形象」後的頭像快照（設計師用像素大頭，不走這裡） */
    /* 企劃／專案同仁在元宇宙裡的名字是設定表的「名字」（登入顯示名可能不同） */
    function staffCanonicalName(){try{const s=session(),me=[s.account,s.user,s.name].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);const row=(state.settings||[]).find(r=>!/^(設計部|測試員)$/.test(String(r['部門']||'').replace(/^凱曜/,'').trim())&&me.some(v=>v===String(r['帳號']||'').toLowerCase()||v===String(r['名字']||'').toLowerCase()||v===String(r['顯示名']||'').toLowerCase()));return row?String(row['名字']||''):''}catch(err){return ''}}
    function personaSnapAvatar(name){try{const snap=state.avatarSnap||{},want=new Set([norm(name)].filter(Boolean));if(!want.size)return '';/* 顯示名與設定表的「名字」可能不同（例如 Jerry Chang／張鈞皓）：把同一列設定的名字、顯示名都當成可比對的名字 */let row=(state.settings||[]).find(r=>[r['名字'],r['顯示名'],String(r['帳號']||'').split('@')[0]].some(v=>norm(v)===norm(name)));/* 案件裡常只填英文名（Emily、Andrea）：全公司只有一位同名時才對得上 */if(!row){const first=v=>norm(String(v||'').trim().split(/[\s.@]+/)[0]),hits=(state.settings||[]).filter(r=>[r['顯示名'],r['帳號']].some(v=>first(v)&&first(v)===norm(name)));if(hits.length===1)row=hits[0]}if(row)[row['名字'],row['顯示名']].forEach(v=>{if(norm(v))want.add(norm(v))});const key=Object.keys(snap).find(k=>want.has(norm(k))&&!['leona','amber','noise','anna','machi'].includes(norm(k)));return key?snapUrl(key):''}catch(err){return ''}}
    function personAvatar(name){const email=(String(name||'').match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)||[''])[0].toLowerCase();return personaSnapAvatar(name)||state.avatars.get(norm(name))||(email&&state.avatars.get(email))||''}
    function initial(name){const text=String(name||'').replace(/<[^>]*>/g,'').trim();return text?[...text][0].toUpperCase():'?'}
    /* 上次的像素頭像先拿來顯示（只存圖），等隱藏辦公室算好再換成最新的，避免進站幾秒顯示舊頭像 */
    try{const c=JSON.parse(localStorage.getItem('v5PixAvCache')||'null');if(c&&typeof c==='object'&&!state.pixAvatars){const o={};Object.keys(c).forEach(k=>{if(/^data:image\/png/.test(c[k]||''))o[k]={img:c[k],message:'',music:null,status:'',story:{count:0,unread:false}}});if(Object.keys(o).length)state.pixAvatars=o}}catch(err){}
    const pixImg=name=>{const k=Object.keys(state.pixAvatars||{}).find(n=>norm(n)===norm(name));const v=k&&state.pixAvatars[k];return v&&/^(data:image\/png|https:\/\/machi-design-api\.)/.test(v.img||'')?v.img:''};
    function headImg(name){const px=pixImg(name);if(px)return `<img class="head pix" src="${px}" alt="">`;return `<img class="head${SHORT_HEADS.has(name)?' is-short':''}" src="assets/v5/heads/${esc(name)}.webp" alt="">`}
    function faceHtml(name,role){
      const label=`${role}：${name||'未填'}`;
      if(role==='設計負責人'&&DESIGNERS.includes(String(name||'').trim()))return `<span class="face is-designer" title="${esc(label)}">${headImg(String(name).trim())}</span>`;
      const url=personAvatar(name);
      return `<span class="face" title="${esc(label)}">${url?`<img src="${esc(url)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.replaceWith(document.createTextNode('${esc(initial(name))}'))">`:esc(initial(name))}</span>`;
    }

    /* ---------- 設計師列 ---------- */
    function designerCases(name){const c={'未開始':0,'執行中':0,'過稿中':0,'修改中':0,'已完成':0};/* 團隊案量是全體共用的數字，不受檢視者的客戶別權限影響 */for(const r of allRowsRaw())if(norm(r['設計負責人'])===norm(name)&&r['狀態'] in c)c[r['狀態']]++;return c}
    function levelInfo(name){
      const cfg=state.levelConfig||{steps:[1,10,20,30,40,50],videoMembers:['Noise'],titles:{graphic:['改稿見習生','對齊強迫症','客戶翻譯機','一稿過傳說','打回重做剋星','final_真的最終版'],video:['時間軸迷途者','轉場收集家','渲染等待者','一剪入魂','爆款製造機','導演剪輯版之神']}};
      if(!state.archive)return null;
      const score=state.archive[name]||0,level=Math.floor(Math.sqrt(score/10))+1,current=10*(level-1)**2,next=10*level**2;
      const group=(cfg.videoMembers||[]).includes(name)?'video':'graphic',list=(cfg.titles&&cfg.titles[group])||[];
      let title=list[0]||'';(cfg.steps||[]).forEach((step,i)=>{if(level>=step&&list[i])title=list[i]});
      return {level,title,score,progress:Math.max(0,Math.min(100,(score-current)/(next-current)*100)),remaining:Math.max(0,next-score)};
    }
    /** 等級分數＝2023 年起已完成案件的加權（沒加權用數量，再沒有算 1），跟像素辦公室同一套算法與資料來源。 */
    async function ensureArchive(){
      if(state.archive||state.archiveLoading)return;state.archiveLoading=true;
      /* 等級先用上次記下的分數立刻顯示，再讀只有幾百 bytes 的 designer_levels.json 更新；讀不到才退回下載整份歷史快照。 */
      try{const c=JSON.parse(localStorage.getItem('v5Levels')||'null');if(c&&typeof c==='object'){state.archive=Object.fromEntries(DESIGNERS.map(n=>[n,Number(c[n])||0]));renderTeam()}}catch(err){}
      try{
        const payload=(await api('sessionDataFile',{file:'designer_levels'})).data;
        const scores=payload.scores||{};const totals=Object.fromEntries(DESIGNERS.map(n=>[n,Number(scores[n.toLowerCase()])||0]));
        state.archive=totals;try{localStorage.setItem('v5Levels',JSON.stringify(totals))}catch(err){}
        state.archiveLoading=false;renderTeam();return;
      }catch(err){}
      try{
        const payload=(await api('sessionDataFile',{file:'database_archive'})).data;
        const totals=Object.fromEntries(DESIGNERS.map(n=>[n,0])),nameMap=Object.fromEntries(DESIGNERS.map(n=>[n.toLowerCase(),n]));
        const num=v=>{const n=Number(String(v??'').trim());return String(v??'').trim()!==''&&Number.isFinite(n)?n:null};
        const year=row=>{for(const k of ['開始日期','結束日期','填單時間','時間標記']){const m=String(row[k]||'').match(/(20\d{2})/);if(m)return +m[1]}const m=String(row['案件編號']||'').match(/^(\d{2})/);return m?2000+ +m[1]:0};
        for(const row of payload.rows||[]){const name=nameMap[norm(row['設計負責人'])];if(!name||String(row['狀態']||'').trim()!=='已完成'||year(row)<2023)continue;const w=num(row['加權']),q=num(row['數量']);totals[name]+=w!==null?w:q!==null?q:1}
        state.archive=totals;
      }catch(err){console.warn('等級資料讀取失敗',err)}
      state.archiveLoading=false;renderTeam();
    }
    /* 工作負載：進行中（未開始／執行中／過稿中／修改中）案件的「加權」加總，和設計部平均比較 */
    function designerLoad(name){
      const act=new Set(['未開始','執行中','過稿中','修改中']),sum=new Map(),w=r=>{const n=Number(String(r['加權']??'').trim());return Number.isFinite(n)&&n>0?n:(Number(r['數量'])>0?Number(r['數量']):1)};
      for(const r of allRowsRaw()){if(!act.has(String(r['狀態']||'').trim()))continue;const d=String(r['設計負責人']||'').trim();if(d)sum.set(d,(sum.get(d)||0)+w(r))}
      const grpOf=n=>{const r=(state.settings||[]).find(x=>String(x['顯示名']||x['名字']||'').trim()===n);const g=String(r&&r['組別']||'').trim();return g==='影音'||(!g&&n==='Noise')?'影音':'平面'};const mates=DESIGNERS.filter(n=>grpOf(n)===grpOf(name)),team=mates.map(n=>sum.get(n)||0),solo=mates.length<2,avg=solo?0:team.reduce((a,b)=>a+b,0)/team.length,mine=sum.get(name)||0,ratio=avg?mine/avg:0,grp=grpOf(name);
      const lv=!mine?['空檔','#64748b']:solo?(mine<=6?['輕鬆','#16a34a']:mine<=14?['適中','#2563eb']:mine<=22?['偏高','#d97706']:['滿載','#dc2626']):ratio<0.6?['輕鬆','#16a34a']:ratio<1.2?['適中','#2563eb']:ratio<1.6?['偏高','#d97706']:['滿載','#dc2626'];
      return {mine,avg,grp,solo,max:solo?22:Math.max(...team,1),label:lv[0],color:lv[1]};
    }
    function hoverCardHtml(name){
      const c=designerCases(name),lv=levelInfo(name),p=state.people[name],status=p?.status;
      const fmt=n=>Number(n).toLocaleString('zh-TW',{maximumFractionDigits:1});
      return `<div class="hover-card" role="tooltip">
        <div class="hc-head"><span class="hc-name">${esc(name)}</span><span class="hc-level">${lv?`Lv.${lv.level}`:'Lv.…'}</span></div>
        <div class="hc-title">${lv?esc(lv.title):'等級讀取中…'}</div>
        <div class="hc-xp"><span style="width:${lv?lv.progress.toFixed(1):0}%"></span></div>
        <div class="hc-xp-text">${lv?`${fmt(lv.score)} 分 · 距 Lv.${lv.level+1} 還差 ${fmt(lv.remaining)} 分`:'&nbsp;'}</div>
        <div class="hc-section">目前案量</div>
        <div class="hc-counts">${Object.entries(c).filter(([k])=>k!=='已完成').map(([k,v])=>`<div class="hc-count ${(ST[k]||{}).cls||''}"><b>${v}</b><small>${k==='未開始'?'未執行':k}</small></div>`).join('')}</div>
        ${(()=>{const l=designerLoad(name),f=n=>Number(n).toLocaleString('zh-TW',{maximumFractionDigits:1});return `<div class="hc-section">工作負載 <b class="hc-load-tag" style="color:${l.color}">${l.label}</b></div><div class="hc-xp hc-load"><span style="width:${Math.min(100,l.mine/l.max*100).toFixed(1)}%;background:${l.color}"></span></div><div class="hc-xp-text">進行中加權 ${f(l.mine)}・${l.solo?l.grp+'組（無同組可比，用固定參考值）':l.grp+'組平均 '+f(l.avg)}</div>`})()}
        <button type="button" class="hc-uni" data-universe>進入多元宇宙 →</button>
        ${status?`<div class="hc-status">狀態：${esc(STATUS_TEXT[status]||status)}${p.message?`｜「${esc(p.message)}」`:''}</div>`:''}
      </div>`;
    }
    function renderTeam(){
      if(!session().token){$('team').innerHTML='';return}
      const team=$('team'),openName=team.querySelector('.member.is-open')?.dataset.name||'';
      const anySay=DESIGNERS.some(n=>{const q=state.people[n],st=q&&q.status||'',aw=Boolean(st)&&!WORKING.has(st),z=state.pixAvatars&&state.pixAvatars[n];return !aw&&z&&z.message});
      team.innerHTML=DESIGNERS.map(name=>{
        const p=state.people[name],status=p?.status||'',away=Boolean(status)&&!WORKING.has(status); // 還沒讀到狀態就只顯示頭像，不假裝在座
        const pa=state.pixAvatars&&state.pixAvatars[name],face=away?`<img class="status-icon" src="assets/v5/status/${esc(status)}.webp" alt="">`:(pa&&/^(data:image\/png|https:\/\/machi-design-api\.)/.test(pa.img||'')?`<img class="head pix" src="${pa.img}" alt="">`:headImg(name));
        const say=!away&&pa&&pa.message?`<span class="member-say" title="${esc(pa.message)}"><span class="ms-win"><span class="ms-track">${esc(pa.message)}</span></span></span>`:'',tune=!away&&pa&&pa.music&&/^https:\/\//.test(pa.music.url||'')?`<button type="button" class="member-music${state.musicNow===name?' is-playing':''}" data-music="${esc(name)}" data-music-url="${esc(pa.music.url)}" title="點一下播放／暫停：${esc(pa.music.title||'分享音樂')}"><span class="mm-ic" aria-hidden="true">${musicIcon(state.musicNow===name,state.musicLoading===name)}</span><span class="mm-win"><span class="mm-track">♪ ${esc(pa.music.title||'分享音樂')}</span></span></button>`:'';
        const stBadge=pa&&pa.story&&pa.story.count?`<span class="story-badge${pa.story.unread?' is-new':''}" data-story="${esc(name)}" role="button" tabindex="0" title="限時動態（${pa.story.count}）" aria-label="${esc(name)} 的限時動態"><svg viewBox="0 0 24 20" aria-hidden="true"><path d="M4 1h16a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 4v-4H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="12" cy="8" r="1.4"/><circle cx="16.5" cy="8" r="1.4"/></svg></span>`:'';
        const newProjectTag=name===DESIGNERS[0]?'<button type="button" class="new-project-tag" aria-label="新專案找我：開始填寫設計需求">新專案找我</button>':'';
        const badge=(stBadge)+(status==='overtime'?`<span class="avatar-badge" aria-hidden="true"><img src="assets/v5/status/overtime.webp" alt=""></span>`:'');
        return `<li class="member${away?' is-away':''}${openName===name?' is-open':''}" data-name="${esc(name)}">
          ${say||(anySay?'<span class="member-say-ph"></span>':'')}<div class="av-wrap"><button type="button" class="avatar-btn" aria-label="${esc(name)}${STATUS_TEXT[status]?'，'+esc(STATUS_TEXT[status]):''}" aria-haspopup="true"><span class="avatar-clip">${face}</span>${badge}</button>${newProjectTag}${tune}</div>
          <span class="member-name">${esc(name)}</span>
          <span class="member-status">${esc(STATUS_TEXT[status]||(state.officeLoaded?'':'狀態讀取中…'))}</span>
          ${hoverCardHtml(name)}
        </li>`;
      }).join('')+`<li class="member" data-universe>
          ${anySay?'<span class="member-say-ph"></span>':''}<button type="button" class="avatar-btn avatar-plus" id="universeOpen" aria-label="凱躍多元宇宙：開啟像素辦公室"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          <span class="member-name">凱躍多元宇宙</span>
          <span class="member-status">像素辦公室</span>
        </li>`;
    }
    const musicIcon=(on,loading)=>loading?'<svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="12.5" cy="8" r="1.3"/></svg>':on?'<svg viewBox="0 0 16 16"><rect x="4.5" y="4.5" width="2.2" height="7" rx=".6"/><rect x="9.3" y="4.5" width="2.2" height="7" rx=".6"/></svg>':'<svg viewBox="0 0 16 16"><path d="M6.2 4.8v6.4L11.3 8z"/></svg>';
    function marqueeTeam(){document.querySelectorAll('.member-music .mm-track,.member-say .ms-track').forEach(t=>{const w=t.classList.contains('mm-track')?48:t.parentElement.clientWidth,d=t.scrollWidth-w;if(d>2){t.style.setProperty('--md',d+'px');t.style.setProperty('--mt',Math.max(4,d/28+2)+'s');t.classList.add('is-marquee')}else t.classList.remove('is-marquee')})}
    {const o=renderTeam;renderTeam=function(){o.apply(this,arguments);setTimeout(marqueeTeam,60)}}
    /* 點卡牌：卡牌往下展開顯示完整內容（含修改紀錄），再點一次收起 */
    state.openCases=new Set();
    /* 卡牌展開：項目細節（未執行＝新增按鈕；其他狀態＝可編輯，設計師才能改） */
    /* 發信／回信／串接、編輯、刪除：原本是卡牌右上角三個圓形圖示，現在放在展開後的「項目細節」下面，並寫出中文 */
    function cardActsHtml(row){
      const ed=isDesignerSession();noModBtn=true;try{
      return [["mail",ed],["actions",ed]].map(([k,e])=>COL_DEFS.find(c=>c.key===k).cell(row,e).split("<td>").join("").split("</td>").join("")).join("").replace(/<span class="lt-dash">-<\/span>/g,"").trim();}finally{noModBtn=false}
    }
    function addCardDetailItems(box,row){
      const host=box.querySelector('.card-detail')||box,ed=isDesignerSession(),todo=String(row['狀態']||'').trim()==='未開始';
      const items=String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(Boolean);
      const actsHtml=cardActsHtml(row);
      if(!items.length&&!ed&&!actsHtml)return;
      const chips=items.map(d=>'<span class="lt-detail" title="'+esc(d)+'">'+esc(detailChipText(row,d))+'</span>').join('');
      const btn=ed?'<button type="button" class="cd-add" data-edit="details">'+(todo&&!items.length?'＋ 新增項目細節':items.length?'編輯':'＋ 新增項目細節')+'</button>':'';
      const el=document.createElement('div');el.className='cd-items';el.innerHTML='<b>項目細節</b><div class="cd-chips">'+chips+btn+'</div>';
      host.insertBefore(el,host.firstChild);
      if(actsHtml){const a=document.createElement('div');a.className='cd-acts';a.innerHTML=actsHtml;host.insertBefore(a,el.nextSibling)}
    }
    function fillCardDetail(card){
      const id=card.dataset.case,row=allRows().find(r=>idKey(r)===id);if(!row)return;
      let box=card.querySelector(':scope > .card-detail-box');if(!box){box=document.createElement('div');box.className='card-detail-box';card.appendChild(box)}
      renderDetail(box,row);addCardDetailItems(box,row);card.classList.add('is-open');card.setAttribute('aria-expanded','true');
    }
    function toggleCardOpen(card){
      const id=card.dataset.case;
      if(state.openCases.has(id)){state.openCases.delete(id);card.classList.remove('is-open');card.removeAttribute('aria-expanded');card.querySelector(':scope > .card-detail-box')?.remove();scheduleEqualize();return}
      // 一次只展開一張：先收起其他已展開的卡牌
      document.querySelectorAll('div.card.is-open').forEach(o=>{if(o!==card){o.classList.remove('is-open');o.removeAttribute('aria-expanded');o.querySelector(':scope > .card-detail-box')?.remove()}});
      state.openCases.clear();state.openCases.add(id);fillCardDetail(card);scheduleEqualize();
    }
    document.addEventListener('click',e=>{const cd=e.target.closest?.('.card-detail');if(cd){const c=cd.closest('[data-case]');if(c)state.detailId=c.dataset.case}},true);
    /* 同一排的卡牌高度統一（依該排最高的那張），下排（頭像／數量）靠底部對齊；展開中的卡牌不參與，免得把旁邊撐高 */
    function equalizeCards(){
      document.querySelectorAll('.latest-grid,.board.five .cards').forEach(g=>{ /* 專案頁一欄裡並排的卡牌（一欄／兩欄設定）也一樣：同一排切齊最高的那張，落單的那張維持原高度 */
        const cards=[...g.querySelectorAll(':scope > div.card')];cards.forEach(c=>{c.style.minHeight=''});
        const rows=new Map();
        cards.forEach(c=>{if(c.classList.contains('is-open'))return;const k=c.offsetTop;if(!rows.has(k))rows.set(k,[]);rows.get(k).push(c)});
        rows.forEach(list=>{const h=Math.max(...list.map(c=>c.offsetHeight));list.forEach(c=>{c.style.minHeight=h+'px'})});
      });
      fitBoardColumns();
    }
    /* 網格狀態欄：高度限制在「前五張卡牌」，更多的往下藏起來；欄內往下滑（接近底部時自動載入更多） */
    const BOARD_VISIBLE_CARDS=4;
    function boardFade(g){
      const clipped=g.classList.contains('is-clipped');
      g.classList.toggle('fade-b',clipped&&g.scrollTop+g.clientHeight<g.scrollHeight-2);
      g.classList.toggle('fade-t',clipped&&g.scrollTop>2);
      /* 還有幾張沒看到：欄底的小膠囊提示，點一下往下捲 */
      let more=g.nextElementSibling;if(!more||!more.classList.contains('col-more')){more=document.createElement('div');more.className='col-more';more.innerHTML='<button type="button" class="col-more-btn" aria-label="往下看更多卡牌" title="往下還有卡牌"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg></button>';g.after(more)}
      const hid=clipped?[...g.querySelectorAll(':scope > div.card')].filter(c=>c.offsetTop+c.offsetHeight>g.scrollTop+g.clientHeight+6).length:0;
      more.hidden=!hid;
    }
    function fitBoardColumns(){
      document.querySelectorAll('.board.five .cards').forEach(g=>{
        if(g.querySelector(':scope > div.card.is-open')){boardFade(g);return} // 有展開的卡牌時先不重算，免得高度跳動
        const cards=[...g.querySelectorAll(':scope > div.card')];
        g.style.maxHeight='';g.classList.remove('is-clipped');
        if(cards.length>BOARD_VISIBLE_CARDS){
          const fifth=cards[BOARD_VISIBLE_CARDS-1],rowTop=fifth.offsetTop,rowBottom=Math.max(...cards.filter(c=>c.offsetTop===rowTop).map(c=>c.offsetTop+c.offsetHeight));
          g.style.maxHeight=(rowBottom+30)+'px';g.classList.add('is-clipped');
        }
        boardFade(g);
      });
      clearTimeout(window.__flipT);window.__flipT=setTimeout(()=>{try{setupFlipReveal()}catch(e){}},80); /* 欄高度定下來之後才建立捲動進場的 observer */
    }
    document.addEventListener('click',e=>{const t=e.target.closest?.('[data-m-col]');if(!t)return;state.mCol=t.dataset.mCol;document.querySelectorAll('.m-col-tab').forEach(b=>{const on=b===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});applyMCol();try{playCardEnter()}catch(err){}});
    function applyMCol(){document.querySelectorAll('.board.five .column').forEach(col=>col.classList.toggle('m-on',col.dataset.status===state.mCol))}
    document.addEventListener('click',e=>{const b=e.target.closest?.('.col-more-btn');if(!b)return;const g=b.closest('.col-more')?.previousElementSibling;if(g)g.scrollBy({top:Math.round(g.clientHeight*.75),behavior:'smooth'})});
    document.addEventListener('scroll',e=>{
      const g=e.target;if(!g||!g.classList||!g.classList.contains('cards')||!g.closest('.board.five'))return;
      boardFade(g);
      if(g.scrollTop+g.clientHeight>=g.scrollHeight-140){const more=g.closest('.column')?.querySelector('[data-more]');if(more&&!more.dataset.auto){more.dataset.auto='1';more.click()}}
    },true);
    window.addEventListener('resize',()=>fitBoardColumns());
    /* 重畫看板前記下每欄捲到哪裡，重畫後還原（背景刷新、載入更多都不會讓欄位跳回最上面） */
    function keepBoardScroll(fn,self,args){
      const keep={};document.querySelectorAll('.board.five .column[data-status]').forEach(c=>{const g=c.querySelector('.cards');if(g)keep[c.dataset.status]=g.scrollTop});
      const listLeft=$('listWrap')?.scrollLeft||0;
      const r=fn.apply(self,args);
      if(listLeft&&$('listWrap'))queueMicrotask(()=>{const w=$('listWrap');if(w)w.scrollLeft=listLeft});
      document.querySelectorAll('.board.five .column[data-status]').forEach(c=>{const g=c.querySelector('.cards');if(g&&keep[c.dataset.status])g.scrollTop=keep[c.dataset.status]});
      return r;
    }
    function scheduleEqualize(){setTimeout(equalizeCards,0);setTimeout(equalizeCards,250);setTimeout(equalizeCards,900)}
    window.addEventListener('resize',()=>scheduleEqualize());
    function restoreOpenCards(){
      if(!state.openCases.size)return;
      document.querySelectorAll('div.card[data-case]').forEach(c=>{if(state.openCases.has(c.dataset.case))fillCardDetail(c)});
    }
    function setOpen(member,open){document.querySelectorAll('.member.is-open').forEach(el=>{if(el!==member)el.classList.remove('is-open')});if(member)member.classList.toggle('is-open',open);if(open)ensureArchive()}
    function bindTeam(){
      const team=$('team');
      team.addEventListener('mouseover',e=>{const m=e.target.closest('.member[data-name]');if(e.target.closest('.member-music,.new-project-tag'))return;if(m&&!m.classList.contains('is-open'))setOpen(m,true)});
      team.addEventListener('mouseleave',()=>setOpen(null,false));
      team.addEventListener('mouseout',e=>{const m=e.target.closest('.member[data-name]');if(m&&!m.contains(e.relatedTarget))m.classList.remove('is-open')});
      team.addEventListener('focusin',e=>{if(e.target.closest('.new-project-tag'))return;const m=e.target.closest('.member[data-name]');if(m)setOpen(m,true)});
      team.addEventListener('focusout',e=>{const m=e.target.closest('.member[data-name]');if(m&&!m.contains(e.relatedTarget))m.classList.remove('is-open')});
      team.addEventListener('click',e=>{
        if(e.target.closest('.new-project-tag')){
          e.stopPropagation();setOpen(null,false);
          if(syncFormClosed()){openErp();return}
          if(!loggedIn()){toast('請先登入才能新增設計需求',true);startLogin();return}
          if(!acc('request.create',true)){toast('此帳號沒有新增需求的權限',true);return}
          csOpen(true,true);
          const slot=$('promptSlot')||$('prompt');
          window.scrollTo({top:Math.max(0,slot.getBoundingClientRect().top+window.scrollY-24),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
          toast('請先選擇客戶別，馬上開始填寫「新專案」需求');return;
        }
        const sb=e.target.closest('[data-story]');
        if(sb){storyOpen(sb.dataset.story);return}
        const mu=e.target.closest('[data-music]');
        if(mu&&e.target.closest('.mm-win')&&(mu.classList.contains('is-playing')||(mu.dataset.armed&&Date.now()-Number(mu.dataset.armed)<15000))){mu.dataset.armed='';window.open(mu.dataset.musicUrl,'_blank','noopener');return}
        if(mu&&e.target.closest('.mm-win'))mu.dataset.armed=String(Date.now());
        if(mu){const br=document.getElementById('avatarBridge');if(br&&br.contentWindow)br.contentWindow.postMessage({type:'pixelOfficeToggleMusic',name:mu.dataset.music},location.origin);else window.open(mu.dataset.musicUrl,'_blank','noopener');return}
        if(e.target.closest('[data-universe]')){openUniverse();return}
        const m=e.target.closest('.member[data-name]');
        /* 點頭像框直接進多元宇宙（滑鼠移上去仍會顯示名片）；沒有 hover 的觸控裝置維持原本「點一下開名片」 */
        if(m&&e.target.closest('.avatar-btn')){if(window.matchMedia&&(matchMedia('(hover:hover)').matches||matchMedia('(any-hover:hover)').matches)||m.classList.contains('is-open')){openUniverse();return}setOpen(m,true)}
      });
      document.addEventListener('keydown',e=>{if(e.key==='Escape'){setOpen(null,false);closeUniverse()}});
    }
    /* 首頁「最新」與專案列表：捲到底部（按鈕快進入畫面）就自動載入下一批，不用再按「顯示更多」 */
    let autoMoreBusy=0;
    function autoMore(){
      if(autoMoreBusy||document.hidden||(state.view!=='board'&&state.view!=='projects'))return;
      const b=document.querySelector('.more-btn[data-more="latest"],.more-btn[data-more="plist"]');if(!b)return;
      if(b.getBoundingClientRect().top<innerHeight+240){autoMoreBusy=1;setTimeout(()=>{autoMoreBusy=0},400);b.click()}
    }
    window.addEventListener('scroll',()=>{if(!autoMoreBusy)autoMore()},{passive:true});
    /* 手機：畫面太小，多元宇宙改開新分頁（全螢幕）；新分頁用 window.opener 跟本頁要登入身分。被擋住就退回站內顯示。 */
    function designerCanonicalName(){try{const s=session(),vals=[s.user,s.account,s.name].map(v=>norm(v)).filter(Boolean);return DESIGNERS.find(d=>vals.some(x=>x===norm(d)||x.startsWith(norm(d)+' ')||x.split(/[@\s._-]/)[0]===norm(d)))||''}catch(err){return ''}}
    function viewerPayload(){return {type:'pixelOfficeViewer',aliases:loggedIn()?[session().name,session().user,session().account].filter(Boolean):[],name:loggedIn()?(staffCanonicalName()||designerCanonicalName()||session().name||session().user):'',token:loggedIn()?session().token:'',staff:loggedIn()&&!isDesignerByName()&&!isAdminUser()&&!isMachiUser()&&!/^(設計部|測試員)?$/.test(String(sessionDept()||'').trim()),monitor:loggedIn()&&(isAdminUser()||isMachiUser())}}
    /* 登入交接資料常保持新鮮：登入狀態下每次載入與每 20 分鐘寫一次（手機重新整理多元宇宙分頁時才還認得出自己） */
    /* 手機：左右滑動切換主要頁面（首頁→專案→行事曆…，順序同底部選單）。避開輸入框、橫向可捲動區域（看板欄、表格）、地圖／iframe、彈出視窗與螢幕邊緣（系統返回手勢） */
    (function(){
      const phone=()=>matchMedia('(max-width:720px)').matches&&matchMedia('(pointer:coarse)').matches;
      let t0=null;
      const blocked=el=>{
        if(!el||!el.closest)return true;
        if(el.closest('input,textarea,select,[contenteditable="true"],canvas,iframe,video,.rail,dialog,.nc-back,.modal,[role="dialog"],#cellPop,.login-menu,.cal-grid,.gantt,.hp-card'))return true;
        for(let n=el;n&&n!==document.body;n=n.parentElement){const cs=getComputedStyle(n);if(/(auto|scroll)/.test(cs.overflowX)&&n.scrollWidth>n.clientWidth+4)return true}
        return false;
      };
      document.addEventListener('touchstart',e=>{
        t0=null;if(!phone()||e.touches.length!==1)return;
        const t=e.touches[0];if(t.clientX<28||t.clientX>innerWidth-28)return;
        if(blocked(e.target)||document.querySelector('.nc-back:not([hidden]),dialog[open]'))return;
        t0={x:t.clientX,y:t.clientY,at:Date.now()};
      },{passive:true});
      document.addEventListener('touchend',e=>{
        if(!t0)return;const t=e.changedTouches[0],dx=t.clientX-t0.x,dy=t.clientY-t0.y,dt=Date.now()-t0.at;t0=null;
        if(Math.abs(dx)<90||Math.abs(dx)<Math.abs(dy)*2||dt>800)return;
        if(String(getSelection&&getSelection())!=='')return;
        const items=[...document.querySelectorAll('.rail .rail-item[data-nav],.rail .rail-item[data-ext]')].filter(b=>b.offsetParent!==null);
        const i=items.findIndex(b=>b.classList.contains('is-active'));if(i<0)return;
        const next=items[i+(dx<0?1:-1)];if(!next)return;
        next.click();
      },{passive:true});
    })();
    function stashViewer(){try{if(loggedIn())localStorage.setItem('pixelViewerHandoff',JSON.stringify(Object.assign({at:Date.now()},viewerPayload())))}catch(err){}}
    setTimeout(stashViewer,1500);setInterval(stashViewer,20*60*1000);
    function openUniverseTab(){try{localStorage.setItem('pixelViewerHandoff',JSON.stringify(Object.assign({at:Date.now()},viewerPayload())));}catch(err){}try{if(!(matchMedia('(max-width:720px)').matches&&matchMedia('(hover:none)').matches))return false;const edit=canEditUniverse(),w=window.open('pixel-plaza/'+(edit?'?clean=1&cs=.78&v=121&t=':'?clean=1&ro=1&cs=.78&v=121&t=')+Math.floor(Date.now()/300000),'_blank');return Boolean(w)}catch(err){return false}}
    function openUniverse(){if(openUniverseTab())return;state.uniEdit=canEditUniverse();state.form=null;state.mail=null;state.editing=false;show('universe')}
    function closeUniverse(){const u=$('universe');if(u&&!u.hidden)u.hidden=true}
    const UNI_URL='pixel-plaza/';
    const canEditUniverse=()=>loggedIn();/* 全體同仁都能建立角色、有自己的座位，也能進編輯版 */
    /* 上下班時段設定（管理者與 Machi）：可整組關閉時間規則（假日／下班／加班／沒心跳自動下班都不套用），方便測試手動狀態 */
    async function openHoursEditor(){
      if(document.getElementById('hoursModal')||!(loggedIn()&&(isAdminUser()||isMachiUser())))return;
      let cfg;try{cfg=(await api('getPixelHours',{})).config}catch(err){toast('讀取失敗：'+(err.message||err),true);return}
      const hrs=[['dayStart','上班開始（用餐／離席判斷用；加班固定 19:00～隔天 06:00）'],['lunchStart','午休開始'],['lunchEnd','午休結束'],['workEnd','下班（之後沒心跳＝下班）'],['overtimeStart','加班開始']];
      const back=document.createElement('div');back.id='hoursModal';back.className='nc-back';
      back.innerHTML='<div class="nc-card" role="dialog" aria-modal="true" aria-label="上下班設定" style="width:min(440px,100%)"><div class="nc-head"><div><h3>上下班時段設定</h3><p>全站共用，只有管理者與 Machi 可以改。數字是台北時間的整點（0–23）。</p></div></div><div class="nc-body"><label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-bottom:10px"><input type="checkbox" id="hrOn"> 套用上下班時段規則</label><label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-bottom:6px"><input type="checkbox" id="hrRooms"> 行事曆有會議時，人物依會議室（A～D）入座</label><p class="muted" style="font-size:12px;margin:0 0 10px">會議活動的地點、標題或說明寫「會議室 B」、「A會議室」等就會入座；沒寫會議室的維持原本的「開會中」。</p><p class="muted" id="hrNote" style="font-size:12px;margin:0 0 10px"></p><div style="display:grid;grid-template-columns:1fr 80px;gap:8px;align-items:center">'+hrs.map(h=>'<label for="hr_'+h[0]+'">'+h[1]+'</label><input type="number" min="0" max="23" id="hr_'+h[0]+'" style="padding:6px;border:1px solid var(--line,#ccd);border-radius:8px">').join('')+'</div></div><div class="nc-foot"><button type="button" class="btn" data-hr-act="cancel">取消</button><button type="button" class="btn primary" data-hr-act="save">儲存</button></div></div>';
      const q=id=>back.querySelector('#'+id),note=()=>{q('hrNote').textContent=q('hrOn').checked?'依下面的時段判斷在座／用餐／加班／下班；假日與國定假日一律下班。':'已關閉：不判斷假日、加班與下班，沒有心跳也不會自動變下班，手動點的狀態會一直保留（測試用）。'};
      q('hrOn').checked=cfg.enabled!==false;q('hrRooms').checked=cfg.meetingRooms!==false;hrs.forEach(h=>{q('hr_'+h[0]).value=cfg[h[0]]});note();
      back.addEventListener('change',e=>{if(e.target.id==='hrOn')note()});
      back.addEventListener('click',async e=>{
        const act=e.target.closest('[data-hr-act]');if(!act&&e.target!==back)return;
        if(act&&act.dataset.hrAct==='save'){
          act.disabled=true;const body={enabled:q('hrOn').checked,meetingRooms:q('hrRooms').checked};hrs.forEach(h=>{body[h[0]]=Number(q('hr_'+h[0]).value)});
          try{const res=await api('savePixelHours',body);const c=res.config||body;back.remove();toast(c.enabled?'已儲存上下班時段':'已關閉上下班時段規則（測試用）');
            const fr=$('uniFrame');if(fr)fr.src=fr.src.replace(/&t=\d+/,'&t='+Date.now())}
          catch(err){act.disabled=false;toast('儲存失敗：'+(err.message||err),true)}
          return}
        back.remove();
      });
      document.body.appendChild(back);
    }
    document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-uni-hours]'))openHoursEditor()});
    /* 全員上班／全員下班：同一個按鈕來回切換（2026-10-25）。標籤＝按下去會變成的狀態。 */
    let uniForce='';
    const uniAllWorkLabel=()=>uniForce==='work'?'全員下班':'全員上班';
    function syncAllWorkBtn(){const b=document.querySelector('[data-uni-allwork]');if(b)b.textContent=uniAllWorkLabel()}
    async function loadAllWorkBtn(){try{const r=await api('getPixelHours',{});uniForce=r.force||'';syncAllWorkBtn()}catch(err){}}
    document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-uni-allwork]');if(!b)return;
      const mode=uniForce==='work'?'off':'work';
      b.disabled=true;try{const r=await api('pixelOfficeAllWork',{mode});uniForce=mode;syncAllWorkBtn();toast(mode==='work'?'全員上班':'全員下班');const fr=$('uniFrame');if(fr)fr.src=fr.src.replace(/&t=d+/,'&t='+Date.now())}catch(err){toast('失敗：'+(err.message||err),true)}b.disabled=false});
    /* ---------- 出氣擂台（元宇宙小遊戲）：在原視窗執行（內嵌 vent-arena 遊戲），左側功能列保留 ---------- */
    function renderArenaPage(){
      $('stage').innerHTML='<div class="arena-page"><iframe id="arenaFrame" class="arena-frame" src="vent-arena/index.html?embed=1&theme='+(document.documentElement.dataset.theme==='dark'?'dark':'light')+'&t='+Date.now()+'" title="出氣擂台" allow="autoplay"></iframe></div>';
      fitArenaFrame();[150,600,1500].forEach(t=>setTimeout(()=>{try{fitArenaFrame()}catch(err){}},t));
    }
    /* 像素辦公室隱藏小視窗送來的「全身正面快照」：存起來，轉給出氣擂台（遊戲開啟時也會來要） */
    window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.type==='pixelUniverseClose'){const cb=document.querySelector('[data-uni-close]');if(cb)cb.click();return}if(e.origin!==location.origin||!e.data)return;
      if(e.data.type==='pixelOfficeBodies'&&e.data.list){state.pixBodies=Object.assign(state.pixBodies||{},e.data.list);const f=$('arenaFrame');try{f&&f.contentWindow&&f.contentWindow.postMessage({type:'ventArenaBodies',list:e.data.list},location.origin)}catch(err){}}
      else if(e.data.type==='ventArenaBodiesRequest'){const f=$('arenaFrame');if(f&&e.source===f.contentWindow&&state.pixBodies){try{e.source.postMessage({type:'ventArenaBodies',list:state.pixBodies},location.origin)}catch(err){}}}
    });
    function fitArenaFrame(){const f=$('arenaFrame');if(!f)return;const top=f.getBoundingClientRect().top;f.style.height=Math.max(520,innerHeight-top-(innerWidth<=720?96:0))+'px'}
    window.addEventListener('resize',()=>{try{fitArenaFrame()}catch(err){}});
    /* 遊戲裡的「返回元宇宙」：在系統內開啟時由主站切回元宇宙頁（不要在 iframe 裡再開一份像素辦公室） */
    window.addEventListener('message',e=>{const f=$('arenaFrame');if(e.origin===location.origin&&e.data&&e.data.type==='ventArenaBack'&&f&&e.source===f.contentWindow)openUniverse()});
    document.addEventListener('click',e=>{
      if(e.target.closest?.('[data-uni-floor]')){floorTransition(state.uniFloor===4?5:4,'','view');return}/* 右上角按鈕只切換畫面，人物不跟著移動（2026-10-28）；要上下樓走進電梯 */
      if(e.target.closest?.('[data-uni-minigames]')){try{$('uniFrame').contentWindow.postMessage({type:'pixelOfficeMiniGames'},location.origin)}catch(err){}return}
      if(e.target.closest?.('[data-arena-back]')){openUniverse()}
    });
    /* 電梯過場（2026-10-26）：兩片電梯門關上、顯示樓層、換頁、再打開。在像素辦公室走進電梯，或按「四樓／回五樓」都會播。 */
    function uniFrameSrc(floor){const edit=Boolean(state.uniEdit)&&canEditUniverse(),t=Math.floor(Date.now()/300000);return floor===4?UNI_URL+'?clean=1&cs=.78&floor=4'+(state.uniView?'&view=1':'&hero='+encodeURIComponent(state.uniHero||(typeof viewerPayload==='function'?viewerPayload().name:'')||''))+(edit?'':'&ro=1')+'&v=121&t='+t:UNI_URL+(edit?'?clean=1&cs=.78&v=121&t='+t:'?clean=1&ro=1&cs=.78&v=121&t='+t);}
    /* 右上角樓層按鈕一律指定「我本人」（不是目前操控的人物）；走進電梯才是那個人物下樓／上樓 */
    function ownUniName(){try{return String((typeof viewerPayload==='function'?viewerPayload().name:'')||'')}catch(err){return ''}}
    function floorTransition(to,hero,viaElevator){
      const wrap=document.querySelector('.uni-wrap'),fr=$('uniFrame');if(!wrap||!fr||state.uniFloorBusy||state.uniFloor===to||(to!==4&&to!==5))return;
      state.uniFloorBusy=true;const fx=document.createElement('div');fx.className='uni-elev-fx';fx.innerHTML='<i class="l"></i><i class="r"></i><b>'+to+'F</b>';wrap.appendChild(fx);
      requestAnimationFrame(()=>requestAnimationFrame(()=>fx.classList.add('close')));
      state.uniView=viaElevator==='view';if(to===5&&!viaElevator){try{fr.contentWindow.postMessage({type:'pixelOfficeLeaveFloor4',only:hero||''},location.origin)}catch(err){}}/* 先讓四樓告訴後端「我回五樓了」，五樓的人才看得到他出現 */
      if(hero)state.uniHero=hero;setTimeout(()=>{state.uniFloor=to;try{sessionStorage.setItem('uniFloor',String(to));sessionStorage.removeItem('f4pos');sessionStorage.setItem('uniView',state.uniView?'1':'');if(state.uniHero)sessionStorage.setItem('uniHero',state.uniHero)}catch(err){}fr.src=uniFrameSrc(to);const btn=document.querySelector('[data-uni-floor]');if(btn)btn.textContent=to===4?'回五樓':'四樓';fx.classList.add('show');},650);
      setTimeout(()=>{fx.classList.add('open');},1900);
      setTimeout(()=>{fx.remove();state.uniFloorBusy=false;},2700);
    }
    window.addEventListener('message',e=>{const f=$('uniFrame');if(e.origin===location.origin&&e.data&&e.data.type==='pixelOfficeFloor'&&f&&e.source===f.contentWindow)floorTransition(Number(e.data.floor)===4?4:5,String(e.data.name||''),true)});
    function renderUniversePage(){
      if(state.uniFloor===undefined){try{state.uniFloor=Number(sessionStorage.getItem('uniFloor'))===4?4:5;state.uniHero=sessionStorage.getItem('uniHero')||state.uniHero;state.uniView=sessionStorage.getItem('uniView')==='1'}catch(err){state.uniFloor=5}}/* 重新整理後停留在原本的樓層 */
      const edit=Boolean(state.uniEdit)&&canEditUniverse(),src=uniFrameSrc(state.uniFloor===4?4:5);
      $('stage').innerHTML='<div class="uni-page is-edit"><button type="button" data-uni-close hidden aria-hidden="true" tabindex="-1"></button><div class="uni-wrap"><iframe class="uni-frame" id="uniFrame" src="'+src+'" title="設計部即時狀態（像素辦公室）" allow="clipboard-write"></iframe><div class="uni-loading" id="uniLoading" role="status" aria-live="polite"><span class="uni-spin" aria-hidden="true"></span><b>正在進入凱曜多元宇宙…</b><small>載入像素辦公室</small></div></div></div>';
      watchUniLoading();loadAllWorkBtn();fitUniFrame();[120,500,1200,2500].forEach(t=>setTimeout(()=>{try{fitUniFrame()}catch(err){}},t));{const f=$('uniFrame');if(f)f.addEventListener('load',()=>{try{fitUniFrame()}catch(err){}});}
    }
    /* 電腦版：整頁鎖定在一個畫面——iframe 高度＝視窗剩下的高度，標題與右上按鈕、右下＋／－一直看得到；場景用滑鼠按住拖曳平移，不靠滾輪 */
    function fitUniFrame(){const fr=$('uniFrame');if(!fr||!matchMedia('(min-width:721px)').matches)return;window.scrollTo(0,0);fr.style.aspectRatio='auto';fr.style.minHeight='0';fr.style.height=Math.max(320,window.innerHeight-fr.getBoundingClientRect().top)+'px';}
    window.addEventListener('resize',()=>{try{fitUniFrame()}catch(err){}});
    /* 進入多元宇宙的過場：蓋住還在載入的像素辦公室，場景準備好（或最久 10 秒）就淡出 */
    function watchUniLoading(){
      const fr=$('uniFrame'),ov=$('uniLoading');if(!fr||!ov)return;
      const t0=Date.now();let done=false;
      const finish=()=>{if(done)return;done=true;clearInterval(iv);ov.classList.add('is-done');setTimeout(()=>ov.remove(),500);setTimeout(()=>{try{snapshotEveryone(0)}catch(err){}},3500)};
      const ready=()=>{try{const d=fr.contentDocument,l=d&&d.getElementById('loading');return Boolean(d&&d.readyState==='complete'&&l&&l.hidden)}catch(err){return false}};
      const iv=setInterval(()=>{if(state.view!=='universe'||!document.body.contains(ov)){done=true;clearInterval(iv);return}const age=Date.now()-t0;if((ready()&&age>700)||age>10000)setTimeout(finish,250)},150);
    }
    /* 管理者與 Machi 進元宇宙（編輯）時，順便把「快照與目前造型不一致」的人更新（請遊戲算每個人的頭像，再逐一問後端） */
    /* 頭像快照核對的日誌：console 看得到，也留在瀏覽器（localStorage 'pixelSnapLog'，最近 80 筆），哪個環節出問題一看就知道 */
    function snapLog(step,info){
      const row={t:new Date().toLocaleTimeString('zh-TW',{hour12:false}),step,...(info&&typeof info==='object'?info:{v:info})};
      try{console.info('[頭像快照]',step,info||'')}catch(err){}
      try{const a=JSON.parse(localStorage.getItem('pixelSnapLog')||'[]');a.push(row);localStorage.setItem('pixelSnapLog',JSON.stringify(a.slice(-80)))}catch(err){}
    }
    window.pixelSnapLog=()=>{try{return JSON.parse(localStorage.getItem('pixelSnapLog')||'[]')}catch(err){return []}};
    let snapAllBusy=false;
    function snapshotEveryone(tries){
      return;   /* 2026-11-02 停用：3D 元宇宙不再回報造型快照，頭像快照改由角色工坊「確認上線／設為預設」時一次存好；留著會一直跳出「遊戲畫面還沒準備好」 */
      const fr=$('uniFrame'),isMgr=loggedIn()&&(isAdminUser()||isMachiUser()||(typeof ownDesignerName==='function'&&ownDesignerName()==='Machi'));
      if(!fr||snapAllBusy||(!tries&&Date.now()-(state.snapAllAt||0)<30000)||!state.uniEdit||!isMgr){if(isMgr||tries)snapLog('略過核對',{frame:Boolean(fr),busy:snapAllBusy,edit:Boolean(state.uniEdit),manager:isMgr,throttled:!tries&&Date.now()-(state.snapAllAt||0)<30000});return}
      snapLog('開始核對',{tries:tries||0});
      snapAllBusy=true;state.snapAllAt=Date.now();let fin=false;
      const done=list=>{if(fin)return;fin=true;snapAllBusy=false;window.removeEventListener('message',onMsg);clearTimeout(t);
        snapLog('遊戲回報',{count:list?list.length:null,names:list?list.map(x=>x.who).join('、'):''});
        if(!list){if((tries||0)<4)setTimeout(()=>snapshotEveryone((tries||0)+1),4000);else toast('頭像快照核對：遊戲畫面還沒準備好（造型圖沒載完），稍後再進一次元宇宙',true);return}
        (async()=>{const res={saved:[],same:[],fail:[]};for(const item of list){if(!item||!item.who||!item.lookKey)continue;let r='fail:未知';try{r=await uploadAvatarSnapshot({who:item.who,lookKey:item.lookKey,png:item.png,target:item.who})}catch(err){r='fail:'+err}snapLog('上傳結果',{who:item.who,result:r,key:String(item.lookKey).slice(0,30),png:String(item.png||'').length});if(r==='saved')res.saved.push(item.who);else if(r==='same')res.same.push(item.who);else res.fail.push(item.who+'（'+String(r||'').replace(/^fail:/,'')+'）');}
          snapLog('核對完成',{saved:res.saved.length,same:res.same.length,fail:res.fail.length});
          toast('頭像快照核對：更新 '+res.saved.length+' 位'+(res.saved.length?'（'+res.saved.join('、')+'）':'')+'，原本一致 '+res.same.length+' 位'+(res.fail.length?'，失敗 '+res.fail.length+' 位：'+res.fail.join('；'):''),res.fail.length>0);})();};
      const onMsg=e=>{if(e.origin===location.origin&&e.data&&e.data.type==='pixelOfficeSnapshotAllDone'&&e.source===fr.contentWindow)done(e.data.list||null)};
      const t=setTimeout(()=>done(null),6000);window.addEventListener('message',onMsg);
      try{fr.contentWindow.postMessage({type:'pixelOfficeSnapshotAll'},location.origin)}catch(err){done(null)}
    }
    function openPendingStory(){const n=state.pendingStory;state.pendingStory='';const fr=$('uniFrame');if(!n||!fr)return;fr.addEventListener('load',()=>setTimeout(()=>{try{fr.contentWindow.postMessage({type:'pixelOfficeOpenStory',name:n},location.origin)}catch(err){}},1800),{once:true})}
    /* 元宇宙編輯頁播放限時動態時，把遊戲框放大成整個視窗（滿版），看完還原 */
    window.addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.type!=='pixelOfficeStoryState')return;const fr=$('uniFrame');if(!fr)return;fr.style.cssText=e.data.open?'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;z-index:2000;background:#000;border-radius:0;margin:0':''});
    /* 頭像快照在背景上傳：遊戲只在本機算好造型代碼與圖片，關閉畫面不用等網路；上傳成功才記下「這個造型已存過」 */
    async function uploadAvatarSnapshot(p){
      try{
        const token=session().token,post=body=>fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),cache:'no-store'}).then(r=>r.json());
        const base={action:'pixelOfficeAvatarSnapshot',token,lookKey:p.lookKey};if(p.target){base.target=p.target;try{const raw=String(p.png||'').replace(/^data:image\/png;base64,/,''),buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));base.hash=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}catch(err){}}
        const r=await post(base);if(!r||!r.ok)return 'fail:'+((r&&r.error)||'無回應');
        let saved=false;if(r.need){if(p.target)snapLog('伺服器要求補圖',{who:p.target,why:r.why,stored:r.stored,got:r.got});const r2=await post({...base,png:p.png});if(!r2||!r2.ok)return 'fail:'+((r2&&r2.error)||'無回應');saved=true}
        if(!p.target){try{localStorage.setItem('pixelSnap:'+p.who,p.lookKey)}catch(err){}}
        if(typeof refreshAvatarSnapshots==='function')refreshAvatarSnapshots();
        return saved?'saved':'same'
      }catch(err){return 'fail:'+(err&&err.message||err)}
    }
    document.addEventListener('click',e=>{if(e.target.closest?.('[data-uni-close]')){
      const go=()=>{state.uniEdit=false;state.home='board';show('board')},fr=$('uniFrame');
      /* 關閉編輯中的元宇宙：先請遊戲把本人目前造型的頭像存成快照（存過的造型不必重拍），完成（最多等 3.5 秒）再關 */
      if(fr&&state.uniEdit&&loggedIn()){let fin=false;const finish=payload=>{if(fin)return;fin=true;window.removeEventListener('message',onMsg);clearTimeout(t);go();if(payload&&payload.lookKey&&payload.png)uploadAvatarSnapshot(payload)},onMsg=ev=>{if(ev.origin===location.origin&&ev.data&&ev.data.type==='pixelOfficeSnapshotDone')finish(ev.data)},t=setTimeout(finish,1500);window.addEventListener('message',onMsg);try{fr.contentWindow.postMessage({type:'pixelOfficeSnapshot'},location.origin)}catch(err){finish()}return}
      go();return}});
    document.addEventListener('click',e=>{if(e.target.closest?.('[data-uni-edit]')){if(!canEditUniverse()){toast('請用設計師帳號登入後再編輯',true);return}state.uniEdit=!state.uniEdit;renderUniversePage()}});
    /* 選完造型就先把頭像快照存起來（不必等關閉多元宇宙）；首頁、側邊欄直接用快照，進元宇宙也不會先跳舊造型 */
    let lookSnapTimer=0;
    window.addEventListener('message',e=>{const fr=$('uniFrame');if(e.origin!==location.origin||!e.data||e.data.type!=='pixelOfficeLookChanged'||!fr||e.source!==fr.contentWindow||!loggedIn())return;
      clearTimeout(lookSnapTimer);lookSnapTimer=setTimeout(()=>{let fin=false;const finish=p=>{if(fin)return;fin=true;window.removeEventListener('message',onMsg);clearTimeout(t);if(p&&p.lookKey&&p.png)uploadAvatarSnapshot(p)},onMsg=ev=>{if(ev.origin===location.origin&&ev.data&&ev.data.type==='pixelOfficeSnapshotDone')finish(ev.data)},t=setTimeout(finish,2500);window.addEventListener('message',onMsg);try{fr.contentWindow.postMessage({type:'pixelOfficeSnapshot'},location.origin)}catch(err){finish()}},600)});
    window.addEventListener('message',e=>{if(e.origin!==location.origin||!e.data)return;
      if(e.data.type==='pixelOfficeOpenArena'){const fr=$('uniFrame');if(fr&&e.source===fr.contentWindow){show('arena');return}}
      if(e.data.type==='pixelOfficeViewerRequest'){setTimeout(()=>{try{snapshotEveryone(0)}catch(err){}},5000);try{e.source.postMessage(viewerPayload(),location.origin)}catch(err){}}
      if(e.data.type==='pixelOfficeThemeRequest'){try{e.source.postMessage({type:'pixelOfficeTheme',theme:document.documentElement.dataset.theme==='dark'?'dark':'light'},location.origin)}catch(err){}}});
    $('universeClose').addEventListener('click',closeUniverse);
    $('universe').addEventListener('click',e=>{if(e.target.id==='universe')closeUniverse()});

    /* ---------- 客戶別／設計師／種類／階段 ---------- */
    function parseList(value){
      if(Array.isArray(value))return value.map(v=>String(v||'').trim()).filter(Boolean);
      const raw=String(value||'').trim();if(!raw)return [];
      try{const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed.map(v=>String(v||'').trim()).filter(Boolean)}catch(err){}
      return raw.split(/\s*,\s*|，|、|\r?\n/).map(v=>v.trim()).filter(Boolean);
    }
    const customerRow=name=>state.customers.find(r=>String(r['客戶別']||'').trim()===String(name||'').trim());
    function sortCustomers(rows){
      const collator=new Intl.Collator('zh-Hant-u-co-stroke');
      return [...rows].sort((a,b)=>{const ra=String(a['排序']??'').trim(),rb=String(b['排序']??'').trim(),ha=ra!==''&&Number.isFinite(+ra),hb=rb!==''&&Number.isFinite(+rb);if(ha&&hb)return +ra-+rb||collator.compare(a['客戶別'],b['客戶別']);if(ha!==hb)return ha?-1:1;return collator.compare(a['客戶別'],b['客戶別'])});
    }
    function designerNames(){
      const list=state.settings.filter(r=>!isHiddenPerson(r)&&/^(平面|影音)$/.test(String(r['組別']||'').trim())&&String(r['名字']||'').trim()&&String(r['設計師顯示']||'v').toLowerCase()!=='x').map(r=>String(r['名字']).trim());
      return list.length?[...new Set(list)]:[...DESIGNERS];
    }
    /* 設計種類由設計負責人的「組別」自動決定（平面組＝平面、影音組＝影音）；填單畫面不再顯示設計種類，後台仍照常記錄 */
    function typeOfDesigner(name){const n=String(name||'').trim();if(!n)return '';const r=state.settings.find(x=>String(x['名字']||'').trim()===n&&/^(平面|影音)$/.test(String(x['組別']||'').trim()));return r?String(r['組別']).trim():''}
    function syncTypeFromDesigner(r){
      if(!r||r.newProj)return false;
      const t=typeOfDesigner(r.designer);if(!t||t===r.type)return false;
      r.type=t;if(!stagesFor(t).includes(r.stage))r.stage=defaultStage(t);r.sub='';r.subReason='';return true;
    }
    const designTypes=()=>{const t=[...new Set(state.weights.map(r=>String(r['設計種類']||'').trim()).filter(Boolean))];return t.length?t:['平面','影音']};
    const stagesFor=type=>[...new Set(state.weights.filter(r=>String(r['設計種類']||'').trim()===type&&String(r['狀態']||'').trim()!=='下架').map(r=>String(r['階段']||'').trim()).filter(Boolean))];
    function defaultDesignerFor(client){const row=customerRow(client),names=designerNames(),c=row?parseList(row['設計負責人']).filter(n=>names.includes(n)):[];return c[0]||''}
    /** 新案件輪替：同組（平面／影音）裡「新專案輪值」最小的設計師是下一位；有替代設計師時，實際接案的人排到最後（跟後端 applyRotation 同一套）。 */
    function rotationOrder(type){
      const grp=type==='影音'?'影音':'平面';
      return state.settings.filter(r=>!isHiddenPerson(r)&&String(r['組別']||'').trim()===grp&&String(r['名字']||'').trim()&&String(r['設計師顯示']||'v').toLowerCase()!=='x')
        .sort((a,b)=>(Number(a['新專案輪值'])||99)-(Number(b['新專案輪值'])||99)||String(a['名字']).localeCompare(String(b['名字']),'zh-Hant')).map(r=>String(r['名字']).trim());
    }
    function applyRotationPlan(f){
      const orders={};
      for(const r of [f,...(f.extra||[])]){
        if(!r.newProj){r.rot='';r.sub='';r.subReason='';continue}
        const g=r.type==='影音'?'影音':'平面',list=orders[g]||(orders[g]=rotationOrder(g));
        r.rot=list[0]||'';
        if(r.sub&&(r.sub===r.rot||!list.includes(r.sub)))r.sub='';
        r.designer=r.sub||r.rot;
        if(r.designer){const i=list.indexOf(r.designer);if(i>=0){list.splice(i,1);list.push(r.designer)}}
      }
    }
    /** 「新開專案」＝剛用「新增客戶別」建立的客戶別（只限這次開著系統期間）：階段預設「提案」、負責人走輪替表。既有客戶別維持原本流程（階段新製、設計負責人自選）。 */
    const newClientSet=new Set();
    const isNewClient=c=>Boolean(c)&&newClientSet.has(c);
    const newStage=(type,isNew)=>isNew&&stagesFor(type).includes('提案')?'提案':defaultStage(type);
    /** 帳號設定勾了「隱藏人物」的測試人員：不出現在填單、寄件與負責人名單 */
    function isHiddenPerson(r){return /^(x|v|true|1)$/i.test(String(r&&r['隱藏人物']||'').trim())}
    function designerEmail(name){const row=state.settings.find(r=>norm(r['名字'])===norm(name)||norm(r['顯示名'])===norm(name)),account=String(row?.['帳號']||'').trim();return account||(name?`${String(name).replace(/\s+/g,'').toLowerCase()}@emctaipei.com`:'')}
    function recipientFor(name){const display=RECIPIENT_NAMES[name]||name,email=designerEmail(name);return display&&email?`${display} <${email}>`:email}
    const emailOf=text=>(String(text||'').match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)||[''])[0].toLowerCase();
    /* 副本只有信箱時，用設定表（帳號→名字）補上人名，寄出的信才會顯示「人名 <信箱>」而不是裸信箱 */
    function withName(entry){
      const e=String(entry||'').trim();if(!e||/</.test(e))return e;
      const email=emailOf(e);if(!email||email!==e.toLowerCase())return e;
      const row=(state.settings||[]).find(r=>String(r['帳號']||'').trim().toLowerCase()===email);
      const key=row&&String(row['名字']||'').trim(),name=row&&((key&&RECIPIENT_NAMES[key])||String(row['顯示名']||'').trim()||key);
      return name?`${name} <${email}>`:e;
    }
    const withNames=list=>String(list||'').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(withName).filter(Boolean).join(', ');
    function ccFor(client,designer){
      const row=customerRow(client),raw=row?.['預設信箱'],unset=raw===undefined||raw===null||String(raw).trim()==='';
      const base=(unset?[...DEFAULT_CC]:parseList(raw)).map(entry=>emailOf(entry)?withName(entry):recipientFor(entry)).filter(Boolean);
      const toEmail=emailOf(recipientFor(designer)),seen=new Set();
      return base.filter(item=>{const key=emailOf(item)||item.toLowerCase();if(key===toEmail||seen.has(key))return false;seen.add(key);return true});
    }

    /* ---------- 案件列表 ---------- */
    const statusOf=row=>ST[String(row['狀態']||'').trim()]||{label:String(row['狀態']||'未設定'),cls:'st-none'};
    function allRowsRaw(){const ids=new Set(state.rows.map(r=>String(r['案件編號'])));const local=[...state.localRows.values()].filter(r=>!ids.has(String(r['案件編號'])));const hide=new Set((state.delReq||[]).map(r=>String(r['案件編號'])));return [...local,...state.rows].filter(r=>!hide.has(String(r['案件編號'])))}
    function allRows(){return allRowsRaw().filter(r=>canViewCustomerCases(r['客戶別'])||ownerMatches(r))}
    const caseNo=id=>/^\d{8}$/.test(String(id))?'設計D'+id:String(id);
    const caseUrl=id=>`https://emc-art.com/?case=${encodeURIComponent(id)}`;
    var deepCase=(()=>{try{const raw=new URLSearchParams(location.search).get('case'),m=String(raw||'').trim().match(/^(?:設計)?D?(\d{8})$/i);if(m)sessionStorage.setItem('v5Case',m[1]);return sessionStorage.getItem('v5Case')||''}catch(e){return ''}})();
    function syncCaseUrl(view){try{const u=new URL(location.href),want=view==='detail'?String(state.detailId||''):deepCase;if((u.searchParams.get('case')||'')===want)return;if(want)u.searchParams.set('case',want);else u.searchParams.delete('case');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch(e){}}
    function openDeepCase(){
      if(!deepCase||!state.loaded||!loggedIn())return false;
      const id=deepCase;deepCase='';try{sessionStorage.removeItem('v5Case')}catch(e){}
      if(!allRows().some(r=>idKey(r)===id)){toast(`找不到案件 ${caseNo(id)}（可能已刪除或移到歷史資料庫）`,true);syncCaseUrl(state.view);return false}
      state.restored=true;state.detailId=id;state.editing=false;show('detail');return true;
    }
    const idKey=row=>String(row['案件編號']||'');
    const byNewest=(a,b)=>idKey(b).localeCompare(idKey(a),'zh-Hant',{numeric:true});
    const STATUS_RANK=Object.fromEntries(['未開始','執行中','修改中','過稿中','已完成','暫停中'].map((k,i)=>[k,i]));
    const SORT_VAL={id:r=>idKey(r),month:r=>r['月份']||monthKey(r),client:r=>String(r['客戶別']||''),project:r=>String(r['專案名稱']||''),qty:r=>+r['數量']||0,designer:r=>String(r['設計負責人']||''),status:r=>STATUS_RANK[String(r['狀態']||'').trim()]??99,details:r=>String(r['項目細節']||''),rev:r=>revisionCount(r),owner:r=>String(r['專案負責人']||''),type:r=>String(r['設計種類']||r['設計類型']||''),stage:r=>String(r['階段']||''),start:r=>{const v=parseDay(r['開始日期']);return Number.isNaN(v)?-1:v},end:r=>{const v=parseDay(r['結束日期']);return Number.isNaN(v)?-1:v},mail:r=>String(r['Gmail信件串ID']||'').trim()?1:0};
    const collator=new Intl.Collator('zh-Hant',{numeric:true});
    /** 網格一律新到舊；列表依表頭點選的欄位排序（預設案件編號新到舊）。 */
    const sortedLatest=rows=>{
      const k=state.layout==='list'&&state.sortKey&&SORT_VAL[state.sortKey]?state.sortKey:'id',dir=state.layout==='list'?state.sortDir:'desc',f=SORT_VAL[k],m=dir==='asc'?1:-1;
      return [...rows].sort((a,b)=>{const x=f(a),y=f(b),c=typeof x==='number'&&typeof y==='number'?x-y:collator.compare(String(x),String(y));return c*m||byNewest(a,b)});
    };
    const sortMark=k=>`<span class="sort-mark${state.sortKey===k?' on':''}">${state.sortKey===k?(state.sortDir==='asc'?'▲':'▼'):'↕'}</span>`;
    function toggleSort(key){
      if(!SORT_VAL[key])return;
      if(state.sortKey!==key){state.sortKey=key;state.sortDir='asc'}
      else if(state.sortDir==='asc')state.sortDir='desc';
      else{state.sortKey='id';state.sortDir='desc'}
      rerenderList();
    }
    function matches(row){const q=norm(state.query);if(!q)return true;return ['案件編號','客戶別','專案名稱','專案負責人','設計負責人'].some(k=>norm(k==='案件編號'?caseNo(row[k]||''):row[k]).includes(q))}
    function typeClass(row){const v=/影音/.test(String(row['設計種類']||row['設計類型']||'')),st=String(row['階段']||'').trim();return v?(st==='再製'?'ci-v-re':st==='新製'?'ci-video':'ci-video'):(st==='再製'?'ci-g-re':'')}
    function cdClass(s,status){if(['過稿中','已完成','暫停中'].includes(status)||s.remaining===null)return '';return s.remaining<0?'cd-late':s.remaining===0?'cd-today':s.remaining<=2?'cd-soon':'cd-ok'}
    const barStyle=p=>`width:${p}%;background-size:${p>0?(10000/p).toFixed(1):100}% 100%`;
    const dueTimeOf=row=>{const m=String(row['收稿時間']||'').match(/(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,'0')+':'+m[2]:''};
    const dueLabel=row=>{const t=dueTimeOf(row);return t?t+' 前':''};
    function shortRange(row){const a=parseDay(row['開始日期']),b=parseDay(row['結束日期']),f=ms=>ymd(ms).slice(5);return Number.isNaN(a)&&Number.isNaN(b)?'未填時間':`${Number.isNaN(a)?'?':f(a)} ~ ${Number.isNaN(b)?'?':f(b)}`}
    function cardPeopleHtml(row){
      const names=value=>[...new Map(String(value||'').split(/[,，、]/).map(n=>n.trim()).filter(Boolean).map(n=>[norm(n),n])).values()];
      const owners=names(row['專案負責人']),designers=names(row['設計負責人']);
      const shared=owners.filter(n=>designers.some(d=>norm(d)===norm(n)));
      const groups=[
        ['專案＋設計',shared,'設計負責人'],
        ['專案',owners.filter(n=>!shared.some(s=>norm(s)===norm(n))),'專案負責人'],
        ['設計',designers.filter(n=>!shared.some(s=>norm(s)===norm(n))),'設計負責人']
      ];
      return groups.filter(([,people])=>people.length).map(([role,people,avatarRole])=>{
        const fullName=people.join('、');
        return `<span class="card-person">${faceHtml(people[0],avatarRole)}<span class="card-person-role">${role}</span><span class="card-person-name" title="${esc(fullName)}">${esc(fullName)}</span></span>`;
      }).join('');
    }
    /** 專案名稱前的小標籤：新專案（填單時選了「這是新專案」）、急件（開始～結束的上班天數少於 3 天；已完成／暫停中不再提示） */
    function projFlags(row){
      const st=String(row['狀態']||'').trim(),isNew=String(row['新專案']||'').trim()!=='',a=parseDay(row['開始日期']),b=parseDay(row['結束日期']);
      return {isNew,urgent:!Number.isNaN(a)&&!Number.isNaN(b)&&b>=a&&!['已完成','暫停中'].includes(st)&&rangeDays(a,b)<3,urgent2:!Number.isNaN(a)&&!Number.isNaN(b)&&b>=a&&!['已完成','暫停中'].includes(st)&&rangeDays(a,b)<=1};
    }
    /** 信件標題裡的標籤（排在案件編號後面、客戶別前面）：✨新專案、🔥急件；多筆合併時只要有一筆符合就帶。 */
    function mailSubjectTags(rows){
      const list=(Array.isArray(rows)?rows:[rows]).map(projFlags),t=[];
      if(list.some(f=>f.isNew))t.push('✨新專案');
      if(list.some(f=>f.urgent2))t.push('🔥🔥急急件');else if(list.some(f=>f.urgent))t.push('🔥急件');
      return t.length?t.join(' ')+'｜':'';
    }
    function projTagsHtml(row){
      const {isNew,urgent,urgent2}=projFlags(row);
      return (isNew?'<span class="pj-tag is-new" title="新專案（設計負責人依輪替順位指定）">新專案✨</span>':'')+(urgent2?'<span class="pj-tag is-urgent" title="工作天不到 1 天">急急件🔥🔥</span>':urgent?'<span class="pj-tag is-urgent" title="工作天少於 3 天">急件🔥</span>':'');
    }
    function revDueHtml(row,cls){
      const rev=revisionDue(row);if(!rev)return '';
      const late=String(row['狀態']||'').trim()==='修改中'&&rev.ms<taipeiToday(),n=rev.round<=10?NUM_ZH[rev.round]:rev.round;
      return `<span class="${cls} rev-due${late?' is-late':''}" title="第 ${rev.round} 輪修改的預計收到日">${n}修 ${esc(ymd(rev.ms).slice(5))}</span>`;
    }
    function cardHtml(row,inColumn){
      const s=schedule(row),st=statusOf(row),id=idKey(row),qty=String(row['數量']||'').trim(),status=String(row['狀態']||'').trim(),isDoing=['執行中','修改中'].includes(status);
      const late=s.late&&!['過稿中','已完成','暫停中'].includes(status);
      const canDrag=state.dragOn&&inColumn;
      return `<div role="button" tabindex="0" class="card ${st.cls}"${canDrag?' draggable="true" data-dragok="1"':''} data-case="${esc(id)}" aria-label="${esc(caseNo(id))} ${esc(row['專案名稱']||'')}，${esc(st.label)}">
        <div class="card-top"><span class="id-pill">${esc(caseNo(id))}</span><span class="card-meta client-pill" title="客戶別">${esc(row['客戶別']||'未填客戶別')}</span>${late?'<span class="chip late">逾期</span>':''}<span class="card-acts">${(status==='已完成'&&String(row['加權']||'').trim()!==''&&!Number.isNaN(+row['加權']))?`<span class="score-badge" title="此案件獲得的加權分數">+${esc(+row['加權'])}</span>`:''}${isDesignerSession()&&canListEditRow(row)?`<span class="lt-status card-status lt-edit ${st.cls}" data-edit="status" data-row-id="${esc(id)}" role="button" tabindex="0" title="點選切換狀態">${esc(st.label)}</span>`:`<span class="lt-status card-status ${st.cls}">${esc(st.label)}</span>`}</span></div>
        <h3 class="card-title">${projTagsHtml(row)}${esc(row['專案名稱']||'未填專案名稱')}</h3>
        <div class="card-info"><span class="ci-type ${typeClass(row)}">${esc([row['設計種類']||row['設計類型'],row['階段']].filter(Boolean).join('／')||'未填種類')}</span><span class="ci-date">${esc(shortRange(row))}</span>${revDueHtml(row,'ci-rev')}${dueTimeOf(row)?`<span class="ci-due" title="需在這個時間前收到稿件">${esc(dueLabel(row))}</span>`:''}${String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(Boolean).map(d=>`<span class="ci-detail">${esc(detailChipText(row,d))}</span>`).join('')}</div>
        ${isDoing&&!inColumn?`<div class="progress${s.late?' is-late':''}"><div class="progress-label"><span>進度</span><span>${s.percent}%</span></div><div class="progress-track"><span style="${barStyle(s.percent)}"></span></div></div>`:''}
        <div class="card-foot">
          <span class="faces card-people">${cardPeopleHtml(row)}</span>
          <span class="card-qtywrap">${(status==='過稿中'&&revisionCount(row)>=0)?`<button type="button" class="lt-rev lt-edit${revisionCount(row)===0?' is-draft':''}${revisionCount(row)>0&&hasPendingMod(row)?' revision-pending':''}" data-rev-open="${esc(id)}" title="快速查看修改紀錄">${revisionCount(row)===0?'初稿':`${revisionCount(row)<=10?NUM_ZH[revisionCount(row)]:revisionCount(row)}修`}</button>`:''}<span class="card-qty">數量 ${esc(qty||'-')}</span></span>${modBtnHtml(row,'card-mod')}
        </div>
      </div>`;
    }
    const STATUS_FILTER=['未開始','執行中','過稿中','修改中','已完成','暫停中'];
    function monthKey(r){const ms=parseDay(r['開始日期']);return Number.isNaN(ms)?'':ymd(ms).slice(0,7)}
    const statusFilterOn=()=>state.view!=='projects'; /* 專案頁的篩選器不提供「案件狀態」（狀態就是欄位），舊的狀態篩選一律不套用 */
    const filterCount=()=>(state.view==='projects'?gridStatusHide().size:0)+state.filters.months.size+(statusFilterOn()?state.filters.statuses.size:0)+state.filters.designers.size;
    function passFilters(r){const f=state.filters;return (!f.months.size||f.months.has(monthKey(r)))&&(!statusFilterOn()||!f.statuses.size||f.statuses.has(String(r['狀態']||'').trim()))&&(!f.designers.size||f.designers.has(String(r['設計負責人']||'').trim()))}
    function filterPopHtml(){
      const f=state.filters,months=[...new Set(allRows().map(monthKey).filter(Boolean))].sort().reverse();
      const group=(title,key,items,scroll)=>`<div><h4>${title}</h4><div class="chips"${scroll?' style="max-height:132px;overflow:auto"':''}>${items.map(([v,l])=>`<label${key==='statuses'&&ST[v]?` class="${ST[v].cls}"`:key==='months'?' class="mon"':key==='designers'?` class="dsg" style="--dc:${DC_COLORS[v]||'#7b8a83'}"`:''}><input type="checkbox" data-filter="${key}" value="${esc(v)}"${!f[key].size||f[key].has(v)?' checked':''}>${esc(l)}</label>`).join('')}</div></div>`;
      return `<div class="filter-pop" role="dialog" aria-label="篩選案件">${group('月份','months',months.map(m=>[m,m]),true)}${statusFilterOn()?group('案件狀態','statuses',STATUS_FILTER.map(k=>[k,ST[k].label])):''}${group('設計人','designers',designerNames().map(n=>[n,n]))}${state.view==='projects'?`<div><h4>顯示的狀態欄位（勾選＝顯示，取消勾選整欄隱藏，網格與列表都適用）</h4><div class="chips">${COLUMNS.map(c=>`<label${ST[c.status]?` class="${ST[c.status].cls}"`:''}><input type="checkbox" data-grid-status="${c.status}"${gridStatusHide().has(c.status)?'':' checked'}>${c.title}</label>`).join('')}</div><div style="margin-top:8px;display:flex;gap:6px"><button type="button" class="mini-btn" data-grid-none>全部隱藏</button><button type="button" class="mini-btn" data-grid-reset>全部顯示</button></div></div>`:''}<div class="filter-foot"><span style="font-size:12px;color:var(--muted);font-weight:700">可複選；沒勾選＝不限</span><button type="button" data-filter-clear>恢復預設</button></div></div>`;
    }
    const NUM_ZH=['零','一','二','三','四','五','六','七','八','九','十'];
    function revisionCount(r){const mods=state.mods.get(idKey(r))||[];const nums=mods.map(m=>+m['修改次數']||0);const fromRow=+r['修改次數']||0;return mods.length||fromRow?Math.max(0,fromRow,...nums):-1}
    function hasPendingMod(r){return (state.mods.get(idKey(r))||[]).some(m=>(+m['修改次數']||0)>0&&!String(m['確認修正日']||'').trim())}
    function revisionPill(r,ed){const n=revisionCount(r),id=esc(idKey(r)),pend=n>0&&hasPendingMod(r)?' revision-pending':'';if(n<0)return ed?`<button type="button" class="lt-rev-add" data-rev-open="${id}" title="新增修改紀錄" aria-label="新增修改紀錄">+</button>`:'<span class="lt-dash">-</span>';const label=n===0?'初稿':`${n<=10?NUM_ZH[n]:n}修`;return ed?`<button type="button" class="lt-rev${n===0?' is-draft':''}${pend} lt-edit" data-rev-open="${id}" title="${pend?'有尚未確認的修改需求，':''}查看／新增修改紀錄">${label}</button>`:`<button type="button" class="lt-rev${n===0?' is-draft':''}${pend} lt-edit" data-rev-open="${id}" title="${pend?'有尚未確認的修改需求，':''}查看修改紀錄">${label}</button>`}
    const COL_DEFS=[
      {key:'id',label:'案件編號',cell:r=>`<td class="lt-id lt-link" data-case="${esc(idKey(r))}" tabindex="0">${esc(caseNo(idKey(r)))}</td>`},
      {key:'month',label:'月份',cell:r=>`<td>${esc(r['月份']||monthKey(r))}</td>`},
      {key:'client',label:'客戶別',cell:r=>`<td class="lt-link" data-case="${esc(idKey(r))}" tabindex="0">${esc(r['客戶別'])}</td>`},
      {key:'project',label:'專案名稱',cell:r=>`<td class="l lt-link" data-case="${esc(idKey(r))}" tabindex="0" title="${esc(r['專案名稱'])}"><span class="lt-proj">${projTagsHtml(r)}${esc(r['專案名稱'])}</span>${dueTimeOf(r)?`<span class="ci-due lt-due-inline" title="需在這個時間前收到稿件">${esc(dueLabel(r))}</span>`:''}</td>`},
      {key:'qty',label:'數量',cell:r=>`<td class="lt-qty">${esc(r['數量'])}</td>`},
      {key:'designer',label:'設計負責人',cell:(r,ed)=>`<td><span class="lt-name${ed?' lt-edit':''}"${ed?' data-edit="designer"':''}>${esc(r['設計負責人']||'-')}</span></td>`},
      {key:'status',label:'狀態',cell:(r,ed)=>{const st=statusOf(r);return `<td><span class="lt-status ${st.cls}${ed?' lt-edit':''}"${ed?' data-edit="status"':''}>${esc(st.label)}</span></td>`}},
      {key:'details',label:'項目細節',cell:(r,ed)=>{const d=String(r['項目細節']||'').trim();return `<td>${d||ed?`<span class="lt-detail${ed?' lt-edit':''}"${ed?' data-edit="details"':''} title="${esc(d)}">${esc(d?String(d).split(/\s*[,，、]\s*/).filter(Boolean).map(n=>detailChipText(r,n)).join(', '):'選擇')}</span>`:'<span class="lt-dash">-</span>'}</td>`}},
      {key:'rev',label:'修改',cell:(r,ed)=>`<td>${revisionPill(r,ed)}</td>`},
      {key:'owner',label:'專案負責人',cell:r=>`<td><span class="lt-name">${esc(r['專案負責人'])}</span></td>`},
      {key:'type',label:'設計類型',cell:(r,ed)=>{const t=String(r['設計種類']||r['設計類型']||'').trim();return `<td><span class="lt-type lt-type-${esc(t)}${ed?' lt-edit':''}"${ed?' data-edit="type"':''}>${esc(t)}</span></td>`}},
      {key:'stage',label:'階段',cell:(r,ed)=>{const g=String(r['階段']||'').trim();return `<td><span class="lt-stage lt-stage-${esc(g)}${ed?' lt-edit':''}"${ed?' data-edit="stage"':''}>${esc(g||'選擇')}</span></td>`}},
      {key:'start',label:'開始',cell:r=>`<td class="lt-date">${esc(slashNice(r['開始日期']))}</td>`},
      {key:'end',label:'結束',cell:r=>`<td class="lt-date">${esc(slashNice(r['結束日期']))}${dueTimeOf(r)?`<span class="lt-due">${esc(dueLabel(r))}</span>`:''}${revDueHtml(r,'lt-rev-due')}</td>`},
      {key:'mail',label:'信件',cell:(r,ed)=>{if(!loggedIn())return '<td></td>';if(!canMailRow(r))return '<td><span class="lt-dash">-</span></td>';const id=esc(idKey(r)),has=String(r['Gmail信件串ID']||'').trim(),both=ed&&!has&&(isMachiUser()||isAdminAcct()),act=has?'reply':(both?'mailchoice':(ed?'bind':'send')),label=has?'回信':(both?'串接／發信':(ed?'串接':'發信')),icon=has?ICON_REPLY:(ed?ICON_LINK:ICON_MAIL);return `<td><button type="button" class="lt-act lt-act-mail" data-row-act="${act}" data-id="${id}">${icon}<span>${label}</span></button>${(()=>{const sn=schedFor(idKey(r)).length;return sn?`<button type="button" class="lt-act lt-act-sched" data-row-act="sched" data-id="${id}" title="這個案件有 ${sn} 封待寄出的排程信件，點這裡編輯或取消">⏰<span>已排程${sn>1?' '+sn:''}</span></button>`:''})()}</td>`}},
      {key:'actions',label:'內容',cell:(r,ed)=>{const id=esc(idKey(r)),okEdit=loggedIn()&&canEditRow(r),okDel=loggedIn()&&canDeleteRow(r);if(!loggedIn())return '<td></td>';const modBtn=modBtnHtml(r,'lt-act lt-act-mod');if(!okEdit&&!okDel&&!modBtn)return '<td><span class="lt-dash">-</span></td>';return `<td><span class="lt-acts">${modBtn}${okEdit?`<button type="button" class="lt-act lt-act-edit" data-row-act="edit" data-id="${id}">${ICON_EDIT}<span>編輯</span></button>`:''}${((ed||plannerDeleteUser())&&okDel)?`<button type="button" class="lt-act lt-act-del" data-row-act="delete" data-id="${id}">${ICON_TRASH}<span>刪除</span></button>`:''}</span></td>`}}
    ];
    const ICON_LINK='<svg viewBox="0 0 24 24"><path d="M9.5 14.5 14.5 9.5M8 16l-1.6 1.6a3.2 3.2 0 0 1-4.5-4.5L6.6 8.4M16 8l1.6-1.6a3.2 3.2 0 0 1 4.5 4.5L17.4 15.6"/></svg>',ICON_REPLY='<svg viewBox="0 0 24 24"><path d="M10 8V4l-7 7 7 7v-4c5 0 8 1.5 11 6-1-6-4-11-11-12z"/></svg>',ICON_MAIL='<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',ICON_EDIT='<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/></svg>',ICON_TRASH='<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
    const COL_WIDTH={id:110,month:84,client:120,project:300,qty:72,designer:130,status:116,details:200,rev:96,owner:140,type:104,stage:104,start:116,end:116,mail:120,actions:200};
    const COL_DEFAULT=['id','client','project','qty','designer','status','details','rev','owner','type','stage','start','end','mail','actions'];
    function loadCols(){
      const all=COL_DEFS.map(c=>c.key);let order=null,hidden=null;
      try{const saved=JSON.parse(localStorage.getItem('v5ListCols')||'null');if(saved){order=saved.order;hidden=saved.hidden}}catch(err){}
      order=(Array.isArray(order)?order.filter(k=>all.includes(k)):[]);for(const k of all)if(!order.includes(k))order.push(k);
      let widths={};try{const sv=JSON.parse(localStorage.getItem('v5ListCols')||'null');if(sv&&sv.widths&&typeof sv.widths==='object')widths=sv.widths}catch(err){}
      return {order,widths,hidden:new Set(Array.isArray(hidden)?hidden:all.filter(k=>!COL_DEFAULT.includes(k)))};
    }
    function saveCols(){try{localStorage.setItem('v5ListCols',JSON.stringify({order:state.cols.order,hidden:[...state.cols.hidden],widths:state.cols.widths||{}}))}catch(err){}}
    function ensureCols(){if(!state.cols)state.cols=loadCols()}
    const ICON_TL='<svg viewBox="0 0 24 24"><path d="M3.5 6.5h10M7.5 12h12M5.5 17.5h8"/><path d="M3.5 3.5v17"/></svg>';
    const ICON_GRID='<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',ICON_LIST='<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',ICON_COLS='<svg viewBox="0 0 24 24"><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9.5 4v16M15 4v16"/></svg>';
    /** 網格／列表／欄位：只留圖示、搭成同一組（欄位只在列表排列時出現） */
    const GRID_FIELDS=[['id','案件編號'],['client','客戶別'],['type','設計種類／階段'],['date','日期'],['detail','項目細節'],['progress','進度條'],['faces','負責人頭像'],['rev','修改膠囊'],['qty','數量'],['acts','右上按鈕']];
    function gridStatusHide(){if(!state.gridStatus){let a=[];try{a=JSON.parse(localStorage.getItem('v5GridStatus')||'[]')}catch(err){}state.gridStatus=new Set(Array.isArray(a)?a:[])}return state.gridStatus}
    function gridHide(){if(!state.gridHide){let a=[];try{a=JSON.parse(localStorage.getItem('v5GridHide')||'[]')}catch(err){}state.gridHide=new Set(Array.isArray(a)?a:[])}return state.gridHide}
    function layoutGroupHtml(){
      ensureCols();const list=state.layout==='list',gh=gridHide();GRID_FIELDS.forEach(([k])=>document.body.classList.toggle('gh-'+k,gh.has(k)));
      return `<div class="filter-wrap cols-wrap"><div class="seg-btns icon-only" role="group" aria-label="排列方式"><button type="button" data-layout="grid" class="${!list?'on':''}" aria-pressed="${!list}" title="網格排列" aria-label="網格排列">${ICON_GRID}</button><button type="button" data-layout="list" class="${list?'on':''}" aria-pressed="${list}" title="列表排列" aria-label="列表排列">${ICON_LIST}</button>${(list&&state.view==='projects')?`<button type="button" data-tl-toggle class="${timelineOn()?'on':''}" aria-pressed="${timelineOn()}" title="${timelineOn()?'隱藏':'顯示'}時間軸" aria-label="時間軸">${ICON_TL}</button>`:''}${(list||state.view==='projects')?`<button type="button" data-cols-toggle class="${state.colsOpen?'on':''}" aria-expanded="${state.colsOpen}" title="顯示／隱藏欄位" aria-label="欄位">${ICON_COLS}</button>`:''}</div>${!list&&state.view==='projects'&&state.colsOpen?`<div class="filter-pop" role="dialog" aria-label="顯示欄位"><div><h4>每列顯示幾欄</h4><div class="seg-btns bc-seg" role="group" aria-label="每列欄數">${[['1','一欄'],['2','兩欄'],['3','三欄'],['4','四欄']].map(([n,l])=>`<button type="button" data-board-cols="${n}" class="${state.boardCols===+n?'on':''}" aria-pressed="${state.boardCols===+n}">${l}</button>`).join('')}</div></div></div>`:''}${list?`${state.colsOpen?`<div class="filter-pop" role="dialog" aria-label="顯示欄位"><div><h4>顯示的欄位（勾選＝顯示；表頭可拖移排序、點表頭排序、拖邊線調寬）</h4><div class="chips">${COL_DEFS.map(c=>`<label><input type="checkbox" data-col-show="${c.key}"${state.cols.hidden.has(c.key)?'':' checked'}>${c.label}</label>`).join('')}</div></div><div class="filter-foot"><span></span><button type="button" data-cols-reset>還原預設</button></div></div>`:''}`:''}</div>`;
    }
    /* ---------- 時間軸（舊網站案件列表右側的甘特式時間表） ---------- */
    const TL_HOLIDAYS=new Map([['2026-01-01','元旦'],['2026-02-14','春節連假'],['2026-02-15','春節連假'],['2026-02-16','除夕'],['2026-02-17','春節'],['2026-02-18','春節'],['2026-02-19','春節'],['2026-02-20','春節連假'],['2026-02-21','春節連假'],['2026-02-27','和平紀念日補假'],['2026-02-28','和平紀念日'],['2026-04-03','兒童節補假'],['2026-04-04','兒童節'],['2026-04-05','清明節'],['2026-04-06','清明節補假'],['2026-05-01','勞動節'],['2026-06-19','端午節'],['2026-09-25','中秋節'],['2026-09-28','教師節'],['2026-10-09','國慶日補假'],['2026-10-10','國慶日'],['2026-10-25','光復節'],['2026-10-26','光復節補假'],['2026-12-25','行憲紀念日'],['2027-01-01','元旦'],['2027-02-04','小年夜'],['2027-02-05','除夕'],['2027-02-06','春節'],['2027-02-07','春節'],['2027-02-08','春節'],['2027-02-09','春節補假'],['2027-02-10','春節補假'],['2027-02-28','和平紀念日'],['2027-03-01','和平紀念日補假'],['2027-04-04','兒童節'],['2027-04-05','清明節'],['2027-04-06','兒童節補假'],['2027-04-30','勞動節補假'],['2027-05-01','勞動節'],['2027-06-09','端午節'],['2027-09-15','中秋節'],['2027-09-28','教師節'],['2027-10-10','國慶日'],['2027-10-11','國慶日補假'],['2027-10-25','光復節'],['2027-12-24','行憲紀念日補假'],['2027-12-25','行憲紀念日'],['2027-12-31','開國紀念日補假']]);
    const TL_DAY_W=44,TL_WEEK=['日','一','二','三','四','五','六'];
    const timelineOn=()=>{if(state.timeline===undefined){try{state.timeline=localStorage.getItem('v5Timeline')!=='0'}catch(err){state.timeline=true}}return state.timeline};
    function timelineHtml(rows){
      const D=86400000,today=taipeiToday();
      const items=rows.map(r=>{const s=parseDay(r['開始日期']),e=parseDay(r['結束日期']);return {r,s,e:Number.isNaN(e)?s:Math.max(s,e),ok:!Number.isNaN(s)}});
      const dated=items.filter(x=>x.ok);
      if(!dated.length)return '<div class="tl-panel" id="tlPanel"><div class="tl-empty">目前案件沒有可顯示的日期</div></div>';
      const min=Math.min(...dated.map(x=>x.s)),max=Math.max(...dated.map(x=>x.e)),n=Math.max(1,Math.round((max-min)/D)+1),total=n*TL_DAY_W,pc=i=>i/n*100;
      const todayIdx=Math.round((today-min)/D),todayIn=todayIdx>=0&&todayIdx<n;
      let bands='',labels='',ticks='';
      for(let i=0;i<n;i++){
        const ms=min+i*D,d=new Date(ms),hol=d.getUTCDay()===0||d.getUTCDay()===6||TL_HOLIDAYS.has(ymd(ms).replace(/\//g,'-'));
        if(hol)bands+=`<span class="tl-band hol" style="left:${pc(i)}%;width:${pc(1)}%"></span>`;
        const isT=todayIn&&i===todayIdx;
        labels+=`<span class="tl-label${isT?' is-today':''}" style="left:${pc(i+.5)}%"><span>${isT?'今天':`${d.getUTCMonth()+1}/${d.getUTCDate()}`}</span><span>${TL_WEEK[d.getUTCDay()]}</span></span>`;
      }
      if(todayIn)bands+=`<span class="tl-band today" style="left:${pc(todayIdx)}%;width:${pc(1)}%"></span>`;
      const icon=r=>{const st=String(r['狀態']||'').trim();if(!['未開始','執行中'].includes(st))return '';const s=parseDay(r['開始日期']),e=parseDay(r['結束日期']);if(Number.isNaN(s)||Number.isNaN(e))return '';const dur=Math.max(1,Math.round((e-s)/D)+1),left=Math.round((e-today)/D);return dur<=3?'🔥 ':left===1?'⚠️ ':''};
      const body=items.map((x,i)=>{
        const cls=i%2?'even':'odd',r=x.r,id=idKey(r);
        if(!x.ok)return `<div class="tl-row ${cls}" title="${esc(caseNo(id))}"></div>`;
        const a=Math.max(0,Math.round((x.s-min)/D)),b=Math.max(a,Math.round((x.e-min)/D)),label=`${icon(r)}${r['專案名稱']||''}`;
        return `<div class="tl-row ${cls}" title="${esc(caseNo(id))} ${esc(r['客戶別']||'')} ${esc(label)}"><div class="tl-bar ${statusOf(r).cls}" data-case="${esc(id)}" role="button" tabindex="0" style="left:${pc(a)}%;width:${Math.max(pc(1),pc(b-a+1))}%"><span class="tl-name">${esc(label)}</span></div></div>`;
      }).join('');
      return `<div class="tl-panel" id="tlPanel"><div class="tl-scroll" id="tlScroll" data-today="${todayIn?todayIdx:-1}"><div class="tl-inner" style="width:${total}px;--day:${TL_DAY_W}px"><div class="tl-bands">${bands}</div><div class="tl-scale">${labels}</div>${body}</div></div></div>`;
    }
    function syncTl(){
      const wrap=$('listWrap'),sc=$('tlScroll');if(!wrap||!sc)return;
      const th=wrap.querySelector('thead tr'),trs=wrap.querySelectorAll('tbody tr'),scale=sc.querySelector('.tl-scale'),rows=sc.querySelectorAll('.tl-row');
      if(th&&scale)scale.style.height=th.getBoundingClientRect().height+'px';
      trs.forEach((tr,i)=>{if(rows[i])rows[i].style.height=tr.getBoundingClientRect().height+'px'});
      const split=$('caseSplit'),tbl=wrap.querySelector('table');
      if(split&&tbl){const total=split.getBoundingClientRect().width-8;let list=state.tlList?state.tlList:Math.min(tbl.getBoundingClientRect().width+2,total-300);list=Math.max(Math.min(360,total-240),Math.min(total-240,list));split.style.setProperty('--tl-list',list+'px');split.style.setProperty('--tl-w',(total-list)+'px')}
      if(sc.dataset.ready!=='1'){
        sc.dataset.ready='1';
        const t=+sc.dataset.today;
        sc.scrollLeft=state.tlLeft!==undefined&&state.tlLeft!==null?state.tlLeft:(t>=0?Math.max(0,Math.round(t*TL_DAY_W+TL_DAY_W/2-sc.clientWidth/4)):0);
      }
    }
    window.addEventListener('resize',()=>{if($('tlScroll'))syncTl()});
    document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.id==='tlScroll')state.tlLeft=t.scrollLeft},true);
    /* 時間軸：按住拖曳左右捲動、中間邊線拖曳調整寬度 */
    (()=>{let g=null,rz=null;
      document.addEventListener('mousedown',e=>{
        if(e.button!==0)return;
        const h=e.target.closest?.('#tlResizer');
        if(h){const split=h.parentElement,rect=split.getBoundingClientRect();rz={split,rect};e.preventDefault();document.body.style.userSelect='none';return}
        const sc=e.target.closest?.('#tlScroll');if(!sc)return;
        g={sc,x:e.clientX,left:sc.scrollLeft,moved:false};
      });
      document.addEventListener('mousemove',e=>{
        if(rz){const total=rz.rect.width-8,w=Math.max(240,Math.min(total-360,rz.rect.right-e.clientX));rz.split.style.setProperty('--tl-w',w+'px');rz.split.style.setProperty('--tl-list',(total-w)+'px');state.tlList=total-w;return}
        if(!g)return;const dx=e.clientX-g.x;if(!g.moved&&Math.abs(dx)<5)return;g.moved=true;g.sc.classList.add('is-dragging');g.sc.scrollLeft=g.left-dx;e.preventDefault();
      });
      document.addEventListener('mouseup',()=>{
        if(rz){rz=null;document.body.style.userSelect='';syncTl();return}
        if(!g)return;if(g.moved){window.__v5Grabbed=true;setTimeout(()=>{window.__v5Grabbed=false},0)}g.sc.classList.remove('is-dragging');g=null;
      });
    })();
    document.addEventListener('click',e=>{const t=e.target.closest?.('[data-tl-toggle]');if(!t)return;state.timeline=!timelineOn();try{localStorage.setItem('v5Timeline',state.timeline?'1':'0')}catch(err){}rerenderList()});
    function listTableHtml(rows){
      ensureCols();
      const defs=state.cols.order.map(k=>COL_DEFS.find(c=>c.key===k)).filter(c=>c&&!state.cols.hidden.has(c.key)&&(loggedIn()||(c.key!=='mail'&&c.key!=='actions'))),ed=isDesignerSession();
      const body=rows.map(r=>`<tr data-row-id="${esc(idKey(r))}">${defs.map(c=>c.cell(r,ed&&canListEditRow(r))).join('')}</tr>`).join('');
      const wOf=k=>Math.max(50,+(state.cols.widths||{})[k]||COL_WIDTH[k]||120),total=defs.reduce((n,c)=>n+wOf(c.key),0);
      const tableHtml=`<div class="list-wrap" id="listWrap"><table class="list-table" style="width:${total}px"><colgroup>${defs.map(c=>`<col data-col-w="${c.key}" style="width:${wOf(c.key)}px">`).join('')}</colgroup><thead><tr>${defs.map(c=>`<th draggable="true" data-col="${c.key}" title="點選排序；拖移可調整欄位順序；拖曳右側邊線可調整寬度">${c.label}${SORT_VAL[c.key]?sortMark(c.key):''}<span class="col-resize" data-resize="${c.key}" draggable="false"></span></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
      if(state.view!=='projects'||!timelineOn())return tableHtml;
      queueMicrotask(syncTl); /* 畫面還沒畫出來前就對齊列高與寬度，重畫時不會先跳一下 */
      return `<div class="case-split" id="caseSplit">${tableHtml}<div class="tl-resizer" id="tlResizer" title="拖曳調整時間軸寬度"></div>${timelineHtml(rows)}</div>`;
    }
    function renderBoard(){
      const stage=$('stage');
      if(!state.loaded){stage.innerHTML=`<div class="latest-grid">${'<div class="skeleton"></div>'.repeat(6)}</div>`;return}
      const rows=allRows().filter(matches).filter(passFilters),latest=sortedLatest(rows),shown=latest.slice(0,state.latestLimit);
      const hadFocus=document.activeElement?.id==='boardSearch',n=filterCount();
      const latestBody=!shown.length?'<div class="empty">沒有符合的案件</div>':state.layout==='list'?listTableHtml(shown):`<div class="latest-grid">${shown.map(r=>cardHtml(r,false)).join('')}</div>`;
      stage.innerHTML=`
        <div class="section-head">
          <div><h2>最新案件列表</h2></div>
          <div class="section-tools">
            <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input id="boardSearch" type="search" placeholder="搜尋編號、客戶、專案、負責人" value="${esc(state.query)}" aria-label="搜尋案件"></label>
            ${layoutGroupHtml()}
            <div class="filter-wrap"><button type="button" class="tool-btn${n?' on':''}" data-filter-toggle aria-expanded="${state.filterOpen}"><svg viewBox="0 0 24 24"><path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8z"/></svg>篩選${n?`（${n}）`:''}</button>${state.filterOpen?filterPopHtml():''}</div>
            
            <span class="board-sync">${esc(state.syncText)}</span>
          </div>
        </div>
        <section class="latest" aria-label="最新案件">
          ${latestBody}
          ${latest.length>shown.length?`<button type="button" class="more-btn" data-more="latest">顯示更多（還有 ${latest.length-shown.length} 筆）</button>`:''}
        </section>
        `;
      if(hadFocus){const input=$('boardSearch');input.focus();input.setSelectionRange(input.value.length,input.value.length)}
      setTimeout(setupHomeReveal,160);setTimeout(setupListReveal,160);
    }

    /* ---------- 檢視切換 ---------- */
    function refreshView(){if(state.view==='projects')renderProjects();else if(state.view==='board')renderBoard();else if(state.view==='detail')renderDetail();else if(state.view==='owner')renderOwnerPage();else if(state.view==='issues')renderIssuesPage(true)}
    async function applyChange(id,payload,headers,local){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      const old=Object.fromEntries(Object.keys(local).map(k=>[k,row[k]]));
      applyLocalEdit(id,local);refreshView();
      try{await api('update',{id,row:{id,...payload},forceHeaders:headers,writeHeaders:headers});toast(`案件 ${caseNo(id)} 已更新`)}
      catch(err){applyLocalEdit(id,old);state.edits.delete(id);refreshView();toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再操作':`更新失敗，已還原：${err.message}`,true)}
    }
    /* 列表中的膠囊直接編輯（設計師） */
    const fullUrl=url=>String(url).replace(/=w\d+(-h\d+)?$/,'')+'=w1800';
    function lbShow(){const list=state.lbList,i=state.lbIdx,it=list[i];$('lbImg').src=fullUrl(it.url);$('lbImg').referrerPolicy='no-referrer';$('lbCap').innerHTML=`${i+1} / ${list.length}${it.fileName?`｜${esc(it.fileName)}`:''}｜<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">開啟原圖</a>`;document.querySelectorAll('.lb-prev,.lb-next').forEach(b=>{b.hidden=list.length<2})}
    function lbOpen(listIdx,i){const list=state.lb[listIdx];if(!list||!list.length)return;state.lbList=list;state.lbIdx=i;$('lightbox').hidden=false;lbShow()}
    function lbStep(d){const n=state.lbList.length;state.lbIdx=(state.lbIdx+d+n)%n;lbShow()}
    function lbClose(){$('lightbox').hidden=true;$('lbImg').removeAttribute('src');state.lbList=null}
    document.addEventListener('keydown',e=>{if($('lightbox').hidden)return;if(e.key==='Escape'){lbClose();e.stopPropagation()}else if(e.key==='ArrowLeft')lbStep(-1);else if(e.key==='ArrowRight')lbStep(1)},true);
    /* 修改紀錄設計圖：停留放大預覽（沿用舊網站）、點擊開啟原圖 */
    let hpAnchor=null;
    function hpElement(){let p=$('designImageHoverPreview');if(p)return p;p=document.createElement('div');p.id='designImageHoverPreview';p.className='design-image-hover-preview';p.hidden=true;p.setAttribute('aria-hidden','true');p.innerHTML='<div class="design-image-hover-preview-media"><img alt="" decoding="async"></div><span class="design-image-hover-preview-name"></span>';document.body.appendChild(p);return p}
    function hpPosition(x,y){const p=$('designImageHoverPreview');if(!p||p.hidden)return;const m=12,g=16,w=p.offsetWidth,h=p.offsetHeight;let l=x+g,t=y+g;if(l+w>innerWidth-m)l=x-w-g;if(t+h>innerHeight-m)t=y-h-g;p.style.left=Math.max(m,Math.min(l,innerWidth-w-m))+'px';p.style.top=Math.max(m,Math.min(t,innerHeight-h-m))+'px'}
    function hpShow(a,x,y){const url=a.href||a.querySelector('img')?.src;if(!url)return;const p=hpElement(),img=p.querySelector('img'),name=p.querySelector('.design-image-hover-preview-name'),label=String(a.dataset.previewLabel||'設計圖').trim();hpAnchor=a;if(img.dataset.url!==url){img.dataset.url=url;img.src=url}img.alt=label;name.textContent=label;p.hidden=false;hpPosition(x,y);requestAnimationFrame(()=>p.classList.add('is-visible'))}
    function hpHide(a){if(a&&a!==hpAnchor)return;hpAnchor=null;const p=$('designImageHoverPreview');if(!p)return;p.classList.remove('is-visible');p.hidden=true}
    document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const a=e.target.closest?.('[data-design-image-hover-preview]');if(!a||a.contains(e.relatedTarget))return;hpShow(a,e.clientX,e.clientY)});
    document.addEventListener('pointermove',e=>{if(hpAnchor&&hpAnchor.contains(e.target))hpPosition(e.clientX,e.clientY)});
    document.addEventListener('pointerout',e=>{const a=e.target.closest?.('[data-design-image-hover-preview]');if(a&&!a.contains(e.relatedTarget))hpHide(a)});
    document.addEventListener('focusin',e=>{const a=e.target.closest?.('[data-design-image-hover-preview]');if(a){const r=a.getBoundingClientRect();hpShow(a,r.right,r.top)}});
    document.addEventListener('focusout',e=>{const a=e.target.closest?.('[data-design-image-hover-preview]');if(a)hpHide(a)});
    /* 手機：點修改紀錄的設計圖改用頁內的大圖檢視（可左右切換、點關閉），不再另開新分頁；電腦維持點擊開啟原圖 */
    document.addEventListener('click',e=>{const a=e.target.closest?.('a.design-image-preview-link');if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;if(!(matchMedia('(max-width:700px)').matches||matchMedia('(pointer:coarse)').matches))return;const box=a.closest('.thumbs')||a.parentElement,links=[...box.querySelectorAll('a.design-image-preview-link')],list=links.map(x=>({url:x.getAttribute('href'),fileName:x.dataset.previewLabel||''}));if(!list.length||!$('lightbox'))return;e.preventDefault();e.stopPropagation();state.lbList=list;state.lbIdx=Math.max(0,links.indexOf(a));$('lightbox').hidden=false;lbShow()},true);
    function closeCellPop(){const p=$('cellPop');if(p){p.hidden=true;p.innerHTML=''}state.cellEdit=null}
    function openCellPop(el){
      const tr=el.closest('[data-row-id]'),id=tr?tr.dataset.rowId:state.detailId,row=allRows().find(r=>idKey(r)===id),field=el.dataset.edit;if(!row)return;
      const pop=$('cellPop');let html='';
      const cur=k=>String(row[k]||'').trim(),opt=(attr,v,on,extra='')=>`<button type="button" class="option${extra}${on?' active':''}" ${attr}="${esc(v)}"><span>${esc(extra?ST[v]?.label||v:v)}</span>${on?'<b>✓</b>':''}</button>`;
      if(field==='status')html=`<h3>修改狀態</h3><div class="option-list">${STATUS_FILTER.map(k=>opt('data-cp-status',k,k===cur('狀態'),' status-option '+(k==='暫停中'?'st-pause':ST[k].cls))).join('')}</div>`;
      else if(field==='designer')html=`<h3>修改設計負責人</h3><div class="option-list">${designerNames().map(n=>opt('data-cp-designer',n,n===cur('設計負責人'))).join('')}</div>`;
      else if(field==='type')html=`<h3>修改設計類型</h3><div class="option-list">${designTypes().map(n=>opt('data-cp-type',n,n===(cur('設計種類')||cur('設計類型')))).join('')}</div>`;
      else if(field==='stage'){const type=cur('設計種類')||cur('設計類型');html=`<h3>修改階段</h3><div class="option-list">${stagesFor(type).map(n=>opt('data-cp-stage',n,n===cur('階段'))).join('')||'<div class="empty">此種類沒有可選階段</div>'}</div>`}
      else if(field==='details'){const chosen=new Set(cur('項目細節').split(/\s*[,，、]\s*/).filter(Boolean)),opts=detailOptionsFor(row);for(const c of chosen)if(!opts.includes(c))opts.push(c);html=`<h3>修改項目細節</h3><div class="option-list">${detailPickHtml(opts,chosen,row)||'<div class="empty">此種類與階段沒有項目細節選項</div>'}</div><p class="dq-hint">案件共 ${esc(row['數量']||'')} 件。只勾一項＝全部件數；勾兩項以上時，用下拉分配各項件數（加總自動維持 ${esc(row['數量']||'')} 件）；若每個項目都做了全部件數，請勾下方「每個項目都做了全部」。 <a href="tutorial/item-qty.webm" target="_blank" rel="noopener">看教學影片（有聲音）</a></p><div class="popover-actions"><button type="button" data-cp-close>關閉</button><button type="button" data-cp-details>套用</button></div>`}
      pop.innerHTML=html;pop.hidden=false;state.cellEdit={id,field};if(field==='details')dqInit(pop,row);
      const r=el.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
      pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
      pop.style.top=(r.bottom+8+h>innerHeight?Math.max(8,r.top-h-8):r.bottom+8)+'px';
    }
    /* 篩選條件同步到雲端（設定表 篩選月份／篩選狀態／篩選姓名），手機與電腦共用；本機 localStorage 仍當快取 */
    /* 篩選條件雲端同步：首頁「最新案件列表」（filters）與專案頁（projectFilters）各存一份在帳號設定，各自同步、互不影響 */
    const filtArr=f=>JSON.stringify([[...f.months].sort(),[...f.statuses].sort(),[...f.designers].sort()]);
    const FILT={
      home:{synced:null,ls:'v5Filters',cloud:'filters',get f(){return state.filtersHome}},
      projects:{synced:null,ls:'v5FiltersProjects',cloud:'projectFilters',get f(){return state.filtersProjects}}
    };
    const filtSnap=k=>filtArr(FILT[k].f);
    let filtTimer=0,filtPulledAt=0;
    const filtDirty=()=>Object.keys(FILT).some(k=>FILT[k].synced!==null&&filtSnap(k)!==FILT[k].synced);
    function saveFilters(){
      try{for(const k of Object.keys(FILT)){if(k==='projects'&&!state._fp)continue;const f=FILT[k].f;localStorage.setItem(FILT[k].ls,JSON.stringify({months:[...f.months],statuses:[...f.statuses],designers:[...f.designers]}))}}catch(err){}
      if(!loggedIn()||!filtDirty())return;
      clearTimeout(filtTimer);filtTimer=setTimeout(pushFilters,800)}
    async function pushFilters(){
      if(!loggedIn())return;
      const settings={},sent=[];
      for(const k of Object.keys(FILT)){
        if(FILT[k].synced===null)continue;const snap=filtSnap(k);if(snap===FILT[k].synced)continue;
        const f=FILT[k].f;settings[FILT[k].cloud]={month:[...f.months],status:[...f.statuses],designer:[...f.designers]};sent.push([k,snap])}
      if(!sent.length)return;
      try{await api('saveUserSettings',{account:selfAccount(),settings});sent.forEach(([k,snap])=>{FILT[k].synced=snap})}catch(err){}}
    async function pullFilters(force){
      if(!loggedIn())return;if(!force&&Date.now()-filtPulledAt<20000)return;filtPulledAt=Date.now();
      try{
        const data=await api('getUserSettings',{account:selfAccount()}),st=data.settings||{};try{applyCloudColOrder(st.columnOrder||st['專案欄位順序'])}catch(err){}try{applyCloudTheme(String(st.theme||''))}catch(err){}try{if(typeof st.assistantEnabled==='boolean'){const want=!st.assistantEnabled?'off':typeof st.assistantPick==='string'?st.assistantPick:assistantPick(),now=assistantOn()?assistantPick():'off';if(want!==now)setAssistantPref(want,false)}}catch(err){}
        const sp=v=>String(v||'').split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean);
        let applied=false,needPush=false;
        const monthsReset=Boolean(window.__monthsAllReset);
        for(const k of Object.keys(FILT)){
          const fl=st[FILT[k].cloud]||{},cloud={months:monthsReset?[]:sp(fl.month),statuses:sp(fl.status),designers:sp(fl.designer)};
          const has=cloud.months.length||cloud.statuses.length||cloud.designers.length,cs=filtArr({months:cloud.months,statuses:cloud.statuses,designers:cloud.designers});
          const apply=()=>{const f=FILT[k].f;f.months=new Set(cloud.months);f.statuses=new Set(cloud.statuses);f.designers=new Set(cloud.designers);FILT[k].synced=filtSnap(k);try{localStorage.setItem(FILT[k].ls,JSON.stringify(cloud))}catch(e){}applied=true};
          if(FILT[k].synced===null){
            /* 第一次連線：雲端有設定就以雲端為準；雲端是空的就把這台的條件上傳 */
            if(k==='home'&&window.__filtReset){window.__filtReset=false;FILT[k].synced=cs;needPush=true;continue}
            if(has)apply();
            else{FILT[k].synced=filtArr({months:[],statuses:[],designers:[]});if(filtSnap(k)!==FILT[k].synced)needPush=true}
            continue}
          if(filtSnap(k)!==FILT[k].synced)continue; /* 本機有尚未上傳的變更，不覆蓋 */
          if(cs!==FILT[k].synced&&!document.querySelector('.filter-pop'))apply();
        }
        if(applied&&!document.querySelector('.filter-pop')){if(state.view==='projects')renderProjects();else if(state.view==='board')renderBoard()}
        if(monthsReset){window.__monthsAllReset=false;needPush=true}
        if(needPush){saveFilters();pushFilters()}
      }catch(err){}}
    function rerenderList(){saveFilters();if(state.view==='projects')renderProjects();else renderBoard()}
    const RAIL_EXT=[
      {k:'issues',label:'問題',title:'問題回報',ok:()=>!loggedIn()||acc('issue.report',true)||acc('issue.manage',isAdminAcct()),svg:'<path d="M12 3.5 2.8 19.5h18.4zM12 10v4.5M12 17.2h.01"/>'},
      {k:'links',label:'短網址',title:'短網址',ok:()=>loggedIn(),svg:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'},
      {k:'calendar',label:'行事曆',title:'設計部行事曆',ok:()=>dcAllowed(),svg:'<rect x="3.5" y="5" width="17" height="15" rx="2.4"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'},
      {k:'wall',label:'作品牆',title:'作品牆',ok:()=>loggedIn(),svg:'<rect x="3.5" y="3.5" width="7" height="9" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="5.5" rx="1.6"/><rect x="13.5" y="12" width="7" height="8.5" rx="1.6"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.6"/>'},
      {k:'notes',label:'記事本',title:'記事本（設計部資源）',ok:()=>loggedIn()&&(hasDesignerRole()||isAdminAcct()||isMachiUser()),svg:'<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14A1.5 1.5 0 0 1 17 20.5H6zM6 3.5v17M9.5 8h5.5M9.5 12h5.5M9.5 16h3.5"/>'},
      {k:'assign',label:'分配',title:'專案分配（客戶別）',ok:()=>loggedIn()&&(hasDesignerRole()||isAdminAcct()||isMachiUser()),svg:'<circle cx="8" cy="8" r="2.6"/><circle cx="17" cy="9" r="2.1"/><path d="M3.5 18c.4-3 2.2-4.6 4.5-4.6s4.1 1.6 4.5 4.6M14 17.5c.3-2.2 1.5-3.4 3.2-3.4s2.9 1.2 3.3 3.4"/>'},
      {k:'owner',label:'進度',title:'您的案件進度',ok:()=>loggedIn()&&(isAdminAcct()||!(/設計/.test(sessionDept())||isDesignerSession())),svg:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.4 2.6 2.6 5-5.6"/>'},
      {k:'outfit',label:'角色',title:'建立角色・座位・平台幣',ok:()=>loggedIn()&&outfitAllowed(),svg:'<path d="M8.5 4 3.5 7l2 3.5L8 9.4V20h8V9.4l2.5 1.1 2-3.5-5-3c-.4 1.3-1.9 2.2-3.5 2.2S8.9 5.3 8.5 4z"/>'},
      {k:'dashboard',label:'儀表板',title:'設計儀表板',ok:()=>loggedIn()&&acc('page.dashboard',hasDesignerRole()),svg:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'},
      {k:'lunch',label:'午餐地圖',title:'凱曜午餐探險隊（map.emc-art.com）',ok:()=>loggedIn(),svg:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'},
      {k:'archive',menu:true,label:'歷史庫',title:'歷史資料庫管理',ok:()=>loggedIn()&&acc('page.archive',isAdminAcct()||isMachi0())&&acc('archive.edit',isAdminAcct()||isMachi0()),svg:'<path d="M3.5 7.5h17v3h-17zM5 10.5V19h14v-8.5M10 14h4"/>'},
      {k:'dbadmin',menu:true,label:'資料庫',title:'資料庫後台',ok:()=>loggedIn()&&acc('page.database_admin',isAdminAcct()||isMachi0())&&acc('database.manage',isAdminAcct()||isMachi0()),svg:'<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6"/>'},
    ];
    const isMachi0=()=>String(session().user||'').trim()==='Machi'||norm(session().name)==='machi'||norm(session().user)==='machi.chen@emctaipei.com';
    function renderRailExtra(){const box=$('railExtra');if(!box)return;const mk=list=>list.map(x=>{const n=x.k==='owner'?ownerRows().length+delReviewCount():0,dot=x.k==='issues'&&issUnread&&loggedIn()&&isIssueManager()?issUnread:0;return `<button type="button" class="rail-item${(x.k==='owner'&&state.view==='owner')||(x.k==='issues'&&state.view==='issues')||(x.k==='links'&&state.view==='links')||(x.k==='wall'&&state.view==='wall')||(x.k==='notes'&&state.view==='notes')||(x.k==='assign'&&state.view==='assign')||(x.k==='calendar'&&state.view==='calendar')||(x.k==='outfit'&&state.view==='outfit')?' is-active':''}" data-ext="${x.k}" title="${x.title}${n?`（${n}）`:''}${dot?`（${dot} 筆新回報）`:''}" aria-label="${x.title}${dot?`，有 ${dot} 筆新回報`:''}"><svg viewBox="0 0 24 24">${x.svg}</svg>${x.label}${n?`<span class="rail-badge">${n>99?'99+':n}</span>`:''}${dot?'<span class="rail-dot"></span>':''}</button>`}).join('');const on=RAIL_EXT.filter(x=>!x.menu&&x.ok()),html=mk(on.filter(x=>x.k!=='issues')),html2=mk(on.filter(x=>x.k==='issues')),box2=$('railBottom');if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}if(box2&&box2.dataset.h!==html2){box2.dataset.h=html2;box2.innerHTML=html2}const st=document.querySelector('[data-nav="settings"]');if(st)st.hidden=loggedIn()&&!acc('profile.edit',true)}
    /* ---------- 作品牆：設計師備份的圖片素材，Pinterest 式瀑布流（隨機排序），點圖看案件細節 ---------- */
    const WALL_IMG=/\.(png|jpe?g|gif|webp|bmp|avif)$/i,WALL_PAGE=36;
    function wallBuild(){
      /* 作品牆不看客戶別權限：每位登入者都能瀏覽全部作品（案件細節仍受原本權限限制） */const ok=new Map(allRowsRaw().map(r=>[idKey(r),r])),seen=new Set(),items=[];
      for(const [id,recs] of state.mods){
        const row=ok.get(id);if(!row)continue;
        for(const rec of recs){
          let list=[];try{list=JSON.parse(rec['圖片連結']||'[]')}catch(err){}
          if(!Array.isArray(list))continue;
          for(const im of list){
            const url=String(im&&im.url||''),name=String(im&&im.fileName||'');
            if(!/^https?:\/\//.test(url)||!(WALL_IMG.test(name)||WALL_IMG.test(url.split('?')[0]))||seen.has(url))continue;
            seen.add(url);
            items.push({id,row,name,thumb:url.replace(/=w\d+$/,'=w480'),full:url.replace(/=w\d+$/,'=w1600'),round:+rec['修改次數']||0,date:String(rec['圖片更新時間']||rec['修改日期']||rec['建立日期']||'').slice(0,10)});
          }
        }
      }
      /* 歷史作品索引（data/works/20YY.json，由 scripts/works_upload.mjs 產生）：不在目前資料庫的歷史案件，用索引內的欄位組出簡易案件資料 */
      const base=u=>String(u).replace(/=w\d+$/,''),have=new Set(items.map(i=>base(i.full)));
      for(const idx of state.worksIdx||[]){
        const tpl=String(idx.imageUrl||'');
        for(const w of idx.items||[]){
          const row=ok.get(w.caseId)||{'案件編號':w.caseId,'客戶別':w.client,'專案名稱':w.project,'設計種類':w.type,'設計負責人':w.designer,'開始日期':w.start,'狀態':'已完成'};
          for(const im of w.imgs||[]){
            if(!/^[\w-]{10,}$/.test(im.id||''))continue;
            const full=tpl.replace('{id}',im.id).replace('{size}','1600');
            if(have.has(base(full)))continue;have.add(base(full));
            items.push({id:w.caseId,row,name:String(im.name||''),thumb:tpl.replace('{id}',im.id).replace('{size}','480'),full,round:0,date:String(idx.generatedAt||'').slice(0,10),hist:!ok.has(w.caseId)});
          }
        }
      }
      return items;
    }
    const WALL_INDEX_YEARS=[2026];
    function wallLoadIndex(){
      if(state.worksIdx!==undefined)return;state.worksIdx=null;
      Promise.all(WALL_INDEX_YEARS.map(y=>api('sessionDataFile',{file:'works/'+y}).then(r=>r.data).catch(()=>null))).then(list=>{
        state.worksIdx=list.filter(Boolean);
        if(state.worksIdx.length&&state.view==='wall'){state.wallItems=wallShuffle(wallBuild());renderWallPage()}
      });
    }
    function wallShuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
    function renderWallPage(){
      if(!loggedIn()){$('stage').innerHTML='<div class="page"><h2 class="page-title">作品牆</h2><p class="page-sub">請先登入後再瀏覽作品牆。</p></div>';return}
      if(!state.wallItems){state.wallItems=wallShuffle(wallBuild());state.wallShown=0;state.wallDesigner=''}wallLoadIndex();
      const designers=[...new Set(state.wallItems.map(i=>String(i.row['設計負責人']||'').trim()).filter(Boolean))];
      $('stage').innerHTML='<div class="page wall-page"><div class="page-top"><div><h2 class="page-title">作品牆</h2><p class="page-sub">設計師備份的圖片素材，隨機排列；點圖片查看案件細節。</p></div><div class="wall-tools"><select id="wallDesigner" aria-label="依設計師篩選"><option value="">全部設計師</option>'+designers.map(n=>'<option'+(n===state.wallDesigner?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select><button type="button" class="btn" data-wall-shuffle>重新排序</button><span class="wall-count" id="wallCount"></span></div></div><div class="wall-cols" id="wallCols"></div><div class="wall-more" id="wallMore"></div></div>';
      wallLayout();
    }
    function wallList(){return state.wallItems.filter(i=>!state.wallDesigner||String(i.row['設計負責人']||'').trim()===state.wallDesigner)}
    function wallLayout(){
      const box=$('wallCols');if(!box)return;
      const w=box.clientWidth||innerWidth,n=Math.max(2,Math.min(6,Math.floor(w/230)));
      box.innerHTML=Array.from({length:n},()=>'<div class="wall-col"></div>').join('');
      state.wallShown=0;wallMore();
    }
    function wallMore(){
      const box=$('wallCols');if(!box||state.view!=='wall')return;
      const list=wallList(),cols=[...box.children],slice=list.slice(state.wallShown,state.wallShown+WALL_PAGE);
      slice.forEach((it,k)=>{
        const col=cols.reduce((a,b)=>b.offsetHeight<a.offsetHeight?b:a,cols[0]),idx=state.wallShown+k;
        const fig=document.createElement('figure');fig.className='wall-item';fig.dataset.wall=String(idx);fig.tabIndex=0;fig.setAttribute('role','button');
        fig.innerHTML='<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="'+esc(it.name)+'" src="'+esc(it.thumb)+'"><figcaption><b>'+esc(caseNo(it.id))+'</b><span>'+esc((it.row['客戶別']||'')+' '+(it.row['專案名稱']||''))+'</span></figcaption>';
        const img=fig.querySelector('img');img.addEventListener('load',()=>fig.classList.add('is-in'));img.addEventListener('error',()=>fig.remove());
        col.appendChild(fig);
      });
      state.wallShown+=slice.length;
      const c=$('wallCount');if(c)c.textContent=list.length.toLocaleString('zh-TW')+' 張';
      const more=$('wallMore');if(more){more.textContent=state.wallShown<list.length?'':(list.length?'已經到底了':'目前沒有可顯示的圖片');wallObserve()}
    }
    function wallObserve(){
      const more=$('wallMore');if(!more||!('IntersectionObserver' in window))return;
      if(state.wallIO)state.wallIO.disconnect();
      state.wallIO=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&state.view==='wall'){const list=wallList();if(state.wallShown<list.length)wallMore()}},{rootMargin:'600px'});
      state.wallIO.observe(more);
    }
    function wallOpen(i){
      const list=wallList(),it=list[i];if(!it)return;state.wallIdx=i;
      let m=$('wallModal');if(!m){m=document.createElement('div');m.id='wallModal';m.className='wall-modal';document.body.appendChild(m)}
      const r=it.row,st=statusOf(r),kv=(k,v)=>v?'<div class="wm-kv"><span>'+k+'</span><b>'+v+'</b></div>':'';
      const roundLabel=it.round===0?'初稿':(it.round<=10?NUM_ZH[it.round]:it.round)+'修';
      m.innerHTML='<div class="wm-bg" data-wall-close></div><div class="wm-card" role="dialog" aria-modal="true"><button type="button" class="wm-x" data-wall-close aria-label="關閉">×</button><div class="wm-img"><button type="button" class="wm-nav wm-prev" data-wall-step="-1" aria-label="上一張">‹</button><img referrerpolicy="no-referrer" alt="'+esc(it.name)+'" src="'+esc(it.full)+'"><button type="button" class="wm-nav wm-next" data-wall-step="1" aria-label="下一張">›</button></div><div class="wm-info"><h3>'+esc((r['客戶別']||'')+'｜'+(r['專案名稱']||''))+'</h3>'
        +kv('案件編號',esc(caseNo(it.id)))+kv('狀態','<span class="lt-status '+st.cls+'">'+esc(st.label)+'</span>')+kv('設計種類／階段',esc([r['設計種類']||r['設計類型'],r['階段']].filter(Boolean).join('／')))+kv('設計負責人',esc(r['設計負責人']||''))+kv('專案負責人',esc(r['專案負責人']||''))+kv('版次',esc(roundLabel))+kv('數量',esc(r['數量']||''))+kv('開始～結束',esc([r['開始日期'],r['結束日期']].filter(Boolean).join(' ～ ')))+kv('備份日期',esc(it.date))+kv('檔名',esc(it.name))
        +'<div class="wm-acts">'+((!it.hist&&(canViewCustomerCases(r['客戶別'])||ownerMatches(r)))?'<button type="button" class="btn primary" data-wall-case="'+esc(it.id)+'">查看案件</button>':'')+'<a class="btn" href="'+esc(it.full)+'" target="_blank" rel="noopener noreferrer">開啟原圖</a></div></div></div>';
      m.hidden=false;document.body.classList.add('wall-lock');
    }
    function wallClose(){const m=$('wallModal');if(m)m.hidden=true;document.body.classList.remove('wall-lock')}
    function wallStep(d){const n=wallList().length;if(!n)return;wallOpen((state.wallIdx+d+n)%n)}
    document.addEventListener('click',e=>{
      const t=e.target;if(!t.closest)return;
      const fig=t.closest('[data-wall]');if(fig){wallOpen(+fig.dataset.wall);return}
      if(t.closest('[data-wall-close]')){wallClose();return}
      const st=t.closest('[data-wall-step]');if(st){wallStep(+st.dataset.wallStep);return}
      const cs=t.closest('[data-wall-case]');if(cs){const id=cs.dataset.wallCase;wallClose();state.detailId=id;state.editing=false;show('detail');return}
      if(t.closest('[data-wall-shuffle]')){state.wallItems=wallShuffle(wallBuild());wallLayout();return}
    });
    document.addEventListener('change',e=>{if(e.target&&e.target.id==='wallDesigner'){state.wallDesigner=e.target.value;wallLayout()}});
    document.addEventListener('keydown',e=>{const m=$('wallModal');if(m&&!m.hidden){if(e.key==='Escape')wallClose();else if(e.key==='ArrowRight')wallStep(1);else if(e.key==='ArrowLeft')wallStep(-1)}else if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.wall!==undefined)wallOpen(+e.target.dataset.wall)});
    window.addEventListener('resize',()=>{if(state.view==='wall'){clearTimeout(state.wallRz);state.wallRz=setTimeout(()=>{const box=$('wallCols');if(box){const n=Math.max(2,Math.min(6,Math.floor((box.clientWidth||innerWidth)/230)));if(n!==box.children.length)wallLayout()}},250)}});
    /* ---------- 深淺模式：左側欄按鈕切換；記在這台電腦（localStorage）與帳號（設定表「深淺模式」） ---------- */
    const THEME_KEY='designRequestThemeV1';
    const THEME_SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>';
    const THEME_MOON='<svg viewBox="0 0 24 24"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
    const currentTheme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
    let themeSynced=null;
    function updateThemeBtn(){const b=$('themeBtn');if(!b)return;const dark=currentTheme()==='dark';b.innerHTML=(dark?THEME_SUN:THEME_MOON)+(dark?'淺色':'深色');b.title=dark?'切換成淺色模式':'切換成深色模式'}
    function broadcastTheme(){sendOutfitTheme();const msg={type:'pixelOfficeTheme',theme:currentTheme()};['uniFrame','avatarBridge','arenaFrame'].forEach(id=>{const f=$(id);try{f&&f.contentWindow&&f.contentWindow.postMessage(msg,location.origin)}catch(err){}})}
    function applyTheme(t,fromCloud){
      const theme=t==='dark'?'dark':'light';document.documentElement.dataset.theme=theme;
      try{localStorage.setItem(THEME_KEY,theme)}catch(err){}
      updateThemeBtn();broadcastTheme();if(!fromCloud)pushTheme();
    }
    async function pushTheme(){
      if(!loggedIn())return;const t=currentTheme();if(t===themeSynced)return;
      try{await api('saveUserSettings',{account:selfAccount(),settings:{theme:t}});themeSynced=t}catch(err){}
    }
    function applyCloudTheme(raw){
      const cloud=raw==='dark'||raw==='light'?raw:'';
      if(cloud){themeSynced=cloud;if(cloud!==currentTheme())applyTheme(cloud,true)}
      else{themeSynced='';if(currentTheme()==='dark')pushTheme()}
    }
    document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-theme-toggle]'))applyTheme(currentTheme()==='dark'?'light':'dark')});
    updateThemeBtn();
    /* 服裝生成器（另一個網站）內嵌在右側：登入 token 與目前的深淺模式放在網址 # 後面（不會送到伺服器），之後切換深淺模式用 postMessage 同步 */
    /* 角色頁開放給全體凱曜同仁（登入即可使用） */
    const outfitAllowed=()=>loggedIn();
    const OUTFIT_ORIGIN='https://emc-ai-stage-classifier.machi-chen.workers.dev';
    function renderOutfitPage(){
      const t=session().token;if(!t||!outfitAllowed()){show(state.home||'board');return}
      $('stage').innerHTML='<div class="outfit-page"><iframe class="outfit-frame" id="outfitFrame" scrolling="no" title="AI 服裝生成器" allow="clipboard-write; autoplay; fullscreen" src="'+OUTFIT_ORIGIN+'/outfit#embed=1&theme='+currentTheme()+'&t='+encodeURIComponent(t)+'"></iframe></div>';
    }
    /* 服裝頁（iframe）會回報內容高度：把 iframe 撐到那麼高，整頁由這一層捲動，左右空白處也能滑 */
    /* 個人形象完成（頭像快照已存）：重新載入一次，頭像框就會換成新的 */
    window.addEventListener('message',e=>{if(e.origin===OUTFIT_ORIGIN&&e.data&&e.data.type==='emcPersonaDone')setTimeout(()=>location.reload(),800)});
    /* 服裝頁（iframe）要求捲回它的頂端：外層捲到 iframe 上緣（留出上方固定列的高度） */
    window.addEventListener('message',e=>{if(e.origin!==OUTFIT_ORIGIN||!e.data||e.data.type!=='emcOutfitScroll')return;const f=$('outfitFrame');if(!f)return;const top=f.getBoundingClientRect().top+window.scrollY+(Number(e.data.y)||0)-96;window.scrollTo({top:Math.max(0,top),behavior:'smooth'})});
    window.addEventListener('message',e=>{if(e.origin!==OUTFIT_ORIGIN||!e.data||e.data.type!=='emcOpenUniverse')return;openUniverse()});   /* 角色頁（iframe）裡的「進入多元宇宙／在元宇宙看」按鈕 */
    window.addEventListener('message',e=>{if(e.origin!==OUTFIT_ORIGIN||!e.data||e.data.type!=='emcOutfitFullscreen')return;const f=$('outfitFrame');if(!f)return;if(e.data.on){if(!f.dataset.full){f.dataset.prevStyle=f.getAttribute('style')||'';f.dataset.prevScroll=String(window.scrollY)}f.dataset.full='1';f.style.cssText+=';position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;background:#000;border:0';document.documentElement.style.overflow='hidden'}else if(f.dataset.full){delete f.dataset.full;f.setAttribute('style',f.dataset.prevStyle||'');document.documentElement.style.overflow='';window.scrollTo(0,Number(f.dataset.prevScroll)||0)}});   // 角色頁的影片「假全螢幕」（iPhone 不支援元素全螢幕）：把整個角色頁撐滿視窗
    window.addEventListener('message',e=>{if(e.origin!==OUTFIT_ORIGIN||!e.data||e.data.type!=='emcOutfitHeight')return;const f=$('outfitFrame'),h=Math.round(Number(e.data.height)||0);if(f&&f.dataset.full)return;if(f&&h>200)f.style.height=h+'px'});
    function sendOutfitTheme(){const f=$('outfitFrame');try{f&&f.contentWindow&&f.contentWindow.postMessage({type:'emcTheme',theme:currentTheme()},OUTFIT_ORIGIN)}catch(err){}}
    /* ---------- 記事本：設計部常用的工具、素材網站、廠商資訊（卡片式、可新增／編輯／刪除／調整順序）。
       資料存在後端（Worker 資料庫，不進公開的 GitHub）；登入且是設計部／管理者才讀得到。密碼預設遮住，按眼睛顯示、按複製直接複製 ---------- */
    const NB_LABELS=['網址','種類','帳號','密碼','使用信箱','購買方式','備註','所屬公司','會員','項目','預約方式','預約格式','姓名','信箱','手機','公司名稱','公司電話','地址'];
    const nbIsUrl=v=>/^https?:\/\/\S+$/i.test(String(v||'').trim());
    const nbCopyIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5.5 15.5v-9a2 2 0 0 1 2-2h9"/></svg>';
    function nbCategories(){
      const seen=[];for(const i of state.nb.items)if(!seen.includes(i.category))seen.push(i.category);
      const order=state.nb.catOrder||[];
      return seen.map((c,i)=>[c,i]).sort((a,b)=>{const x=order.indexOf(a[0]),y=order.indexOf(b[0]);return (x<0?999:x)-(y<0?999:y)||a[1]-b[1]}).map(p=>p[0]);
    }
    function nbMatches(it,q){if(!q)return true;const hay=[it.title,it.section,it.category,...it.fields.filter(f=>!f.secret).flatMap(f=>[f.label,f.value])].join(' ').toLowerCase();return hay.includes(q)}
    function nbFieldHtml(f){
      const label='<dt>'+esc(f.label)+'</dt>';
      if(f.secret)return '<div class="nb-row">'+label+'<dd><span class="nb-secret" data-secret="'+esc(f.value)+'"><span class="nb-dots">••••••••</span><button type="button" class="nb-mini" data-nb-eye title="顯示／隱藏" aria-label="顯示或隱藏密碼">顯示</button><button type="button" class="nb-mini" data-nb-copy="'+esc(f.value)+'" title="複製" aria-label="複製密碼">複製</button></span></dd></div>';
      const val=nbIsUrl(f.value)?'<a href="'+esc(f.value)+'" target="_blank" rel="noopener noreferrer">'+esc(f.value.replace(/^https?:\/\//i,'').replace(/\/$/,''))+'</a>':esc(f.value);
      return '<div class="nb-row">'+label+'<dd><span class="nb-val">'+val+'</span><button type="button" class="nb-ic" data-nb-copy="'+esc(f.value)+'" title="複製" aria-label="複製'+esc(f.label)+'">'+nbCopyIcon+'</button></dd></div>';
    }
    function nbCardHtml(it){
      const when=it.updatedAt?new Date(it.updatedAt).toLocaleDateString('zh-TW'):'';
      return '<article class="nb-card" data-nb-id="'+esc(it.id)+'"><header><h4 class="nb-title" title="'+esc(it.title)+'">'+esc(it.title)+'</h4><span class="nb-tools"><button type="button" class="nb-ic" data-nb-move="-1" title="往前移" aria-label="往前移">‹</button><button type="button" class="nb-ic" data-nb-move="1" title="往後移" aria-label="往後移">›</button><button type="button" class="nb-btn" data-nb-edit>編輯</button><button type="button" class="nb-btn nb-del" data-nb-del>刪除</button></span></header>'
        +(it.fields.length?'<dl class="nb-fields">'+it.fields.map(nbFieldHtml).join('')+'</dl>':'<p class="nb-empty">還沒有欄位，按「編輯」新增。</p>')
        +'<footer class="nb-foot">'+esc([it.updatedBy,when].filter(Boolean).join('・'))+'</footer></article>';
    }
    function nbBodyHtml(){
      const nb=state.nb,q=String(nb.q||'').trim().toLowerCase();
      const catRank=nbCategories(),items=nb.items.filter(i=>(nb.cat==='all'||i.category===nb.cat)&&nbMatches(i,q)).map((i,k)=>[i,k]).sort((x,y)=>catRank.indexOf(x[0].category)-catRank.indexOf(y[0].category)||x[1]-y[1]).map(p=>p[0]);
      if(!nb.items.length)return '<div class="nb-hint">'+(nb.seedError?'<div class="notice error" role="alert">'+esc(nb.seedError)+'</div>':'<p>還沒有資料。</p>')+'<button type="button" class="btn primary" data-nb-new>＋ 新增第一張卡片</button></div>';
      if(!items.length)return '<div class="nb-hint"><p>沒有符合「'+esc(nb.q)+'」的卡片。</p></div>';
      const groups=[];for(const it of items){const key=(nb.cat==='all'?it.category+' / ':'')+(it.section||'未分區');let g=groups.find(x=>x.key===key);if(!g){g={key,list:[]};groups.push(g)}g.list.push(it)}
      return groups.map(g=>'<section class="nb-sec"><h3>'+esc(g.key)+'<small>'+g.list.length+'</small></h3><div class="nb-grid">'+g.list.map(nbCardHtml).join('')+'</div></section>').join('');
    }
    function nbPaint(){
      const stage=$('stage'),nb=state.nb;if(state.view!=='notes'||!nb)return;
      const cats=nbCategories();
      stage.innerHTML='<div class="page notes-page"><div class="page-top"><div><h2 class="page-title">記事本</h2><p class="page-sub">設計部常用的工具、素材網站與廠商資訊。密碼預設遮住。</p></div><div class="wall-tools"><label class="search nb-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input id="nbSearch" type="search" placeholder="搜尋名稱、網址、帳號…" value="'+esc(nb.q||'')+'" aria-label="搜尋記事本"></label><button type="button" class="btn primary" data-nb-new>＋ 新增</button></div></div>'
        +'<div class="nt-tabs" role="tablist"><button type="button" role="tab" class="nt-tab'+(nb.cat==='all'?' on':'')+'" data-nb-cat="all" draggable="false">全部<small>'+nb.items.length+'</small></button>'+cats.map(c=>'<button type="button" role="tab" draggable="true" title="拖曳可調整順序" class="nt-tab'+(nb.cat===c?' on':'')+'" data-nb-cat="'+esc(c)+'">'+esc(c)+'<small>'+nb.items.filter(i=>i.category===c).length+'</small></button>').join('')+'</div>'
        +'<div id="nbBody">'+nbBodyHtml()+'</div></div>';
    }
    const AS_DESIGNERS=['Machi','Anna','Amber','Leona','Noise'];
    const AS_ALIAS={kingston:'金士頓',保誠:'保誠人壽','新光(金控)':'新光人壽',新光金控:'新光人壽'};
    const asKey=n=>{const k=String(n||'').toLowerCase().replace(/[\s　]+/g,'');return AS_ALIAS[k]||k};
    function asOwnerNames(){const m=new Map();for(const r of state.settings||[]){const acc=canonAcc(r['帳號']);if(isHiddenPerson(r))continue;if(acc.includes('@'))m.set(acc,String(r['顯示名']||r['名字']||'').trim()||acc.split('@')[0])}return m}
    const AS_NICK={david:'廖秦葦',allen:'李明庭'};
    const asNick=t=>String(t||'').replace(/[A-Za-z]+/g,w=>AS_NICK[w.toLowerCase()]||w);
    function asSysRow(client){const k=asKey(client);return (state.customers||[]).find(r=>asKey(r['客戶別'])===k)||null}
    function asOwners(row,names){const out={groups:[],people:[]};if(!row)return out;for(const rule of parseList(row['專案負責人'])){const m=String(rule).match(/^(department|group):(.+)$/i);if(m){if(m[1].toLowerCase()==='group'&&!/測試/.test(m[2]))out.groups.push(m[2].trim())}else{const acc=canonAcc(rule);if(acc)out.people.push(names.get(acc)||acc.split('@')[0])}}return out}
    function asVol(text){return String(text||'').split(/\n/).map(l=>l.trim()).filter(Boolean).map(l=>l.replace(/^社群(?=\s*[｜|])/,'社群貼文').replace(/\s*[｜|]\s*/,'　'))}
    function asEdit(id,pre){
      const st=state.as,it=id?st.items.find(x=>x.id===id):null,v=it||Object.assign({designer:AS_DESIGNERS[0],team:'',client:'',monthly:'',note:''},pre||{});
      const back=document.createElement('div');back.className='nc-back';
      const clients=(state.customers||[]).map(r=>String(r['客戶別']||'').trim()).filter(Boolean);
      back.innerHTML='<div class="nc-card as-form" role="dialog" aria-modal="true" style="width:min(520px,100%)"><div class="nc-head"><div><h3>'+(it?'編輯分配':'新增分配')+'</h3></div></div><div class="nc-body"><label>客戶別（系統內的客戶別）</label><input id="asC" list="asCl" maxlength="60" value="'+esc(v.client)+'"><datalist id="asCl">'+clients.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><label>負責設計師</label><select id="asD">'+AS_DESIGNERS.map(n=>'<option'+(n===v.designer?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select><label>專案所屬（試算表原文，僅供對照；實際以系統的專案負責人為準）</label><input id="asT" maxlength="80" value="'+esc(v.team)+'"><label>每月維運量（例：社群 ｜ 4-6 篇起/月）</label><textarea id="asM" rows="3" maxlength="500">'+esc(v.monthly)+'</textarea><label>備註</label><textarea id="asN" rows="3" maxlength="1000">'+esc(v.note)+'</textarea></div><div class="nc-foot">'+(it?'<button type="button" class="btn" data-x="del" style="margin-right:auto">刪除</button>':'')+'<button type="button" class="btn" data-x="no">取消</button><button type="button" class="btn primary" data-x="ok">儲存</button></div></div>';
      back.addEventListener('click',async e=>{
        const a=e.target.closest&&e.target.closest('[data-x]');if(!a&&e.target!==back)return;
        if(!a||a.dataset.x==='no'){back.remove();return}
        if(a.dataset.x==='del'){if(!await emcUI.confirm('刪除「'+it.client+'」（'+it.designer+'）這筆分配？',{danger:true,okText:'刪除'}))return;if(!back.isConnected||!state.as.items.some(x=>x.id===id))return;try{const d=await api('deleteAssignment',{id});st.items=d.items||[];const sr0=asSysRow(it.client);if(sr0)await asSysDesigners(it.client,parseList(sr0['設計負責人']).filter(n=>n!==it.designer));back.remove();toast('已刪除');asPaint()}catch(err){toast('刪除失敗：'+(err.message||err),true)}return}
        const g=k=>back.querySelector('#'+k).value.trim(),client=g('asC');if(!client){toast('請填寫客戶別',true);return}
        a.disabled=true;
        try{let d=await api('saveAssignment',{id:id||'',designer:g('asD'),client,team:g('asT'),monthly:g('asM'),note:g('asN')});for(const h of (d.items||[]).filter(x=>x.designer==='隱藏'&&asKey(x.client)===asKey(client)))d=await api('deleteAssignment',{id:h.id});st.items=d.items||[];{const sr1=asSysRow(client);if(sr1){const cur=parseList(sr1['設計負責人']);await asSysDesigners(client,cur.includes(g('asD'))?cur:cur.concat(g('asD')))}}back.remove();toast('已儲存');asPaint()}catch(err){a.disabled=false;toast('儲存失敗：'+(err.message||err),true)}
      });
      document.body.appendChild(back);
    }
    /* 專案分配的負責設計師也要同步回系統的「客戶別」設定（設計負責人），新案預設設計師才會跟著變 */
    async function asSysDesigners(client,next){
      const sr=asSysRow(client);if(!sr)return;
      const ok=designerNames(),cur=parseList(sr['設計負責人']).filter(n=>ok.includes(n)),want=next.filter(n=>ok.includes(n)),nm=String(sr['客戶別']||'').trim();
      if([...cur].sort().join('|')===[...want].sort().join('|'))return;
      const res=await api('saveCustomerSettings',{customer:nm,designers:want});
      if(res.customer)state.customers=sortCustomers([...state.customers.filter(r=>String(r['客戶別']||'').trim()!==nm),res.customer]);
    }
    async function asRowDel(name){
      const st=state.as,k=asKey(name),mine=st.items.filter(x=>asKey(x.client)===k);
      const sys=Boolean(asSysRow(name));
      if(!await emcUI.confirm('從專案分配表移除「'+name+'」？'+(sys?'（只是不再顯示在這張表，系統的客戶別設定不會被刪除）':''),{danger:true,okText:'移除'}))return;if(state.as!==st||!mine.every(x=>st.items.some(y=>y.id===x.id)))return;
      try{let d;for(const x of mine)d=await api('deleteAssignment',{id:x.id});if(sys)d=await api('saveAssignment',{designer:'隱藏',client:name});st.items=(d&&d.items)||st.items.filter(x=>asKey(x.client)!==k);toast('已移除');asPaint()}catch(err){toast('刪除失敗：'+(err.message||err),true)}
    }
    function asRowEdit(name){
      const st=state.as,k=asKey(name),mine=st.items.filter(x=>asKey(x.client)===k),sr=asSysRow(name),sysD=sr?parseList(sr['設計負責人']):[],names=asOwnerNames();
      const man=mine.find(x=>String(x.team||'').charAt(0)==='@'),cur=man?man.team.slice(1).split('、').map(x=>x.trim()).filter(Boolean):(()=>{const o=asOwners(sr,names);return o.groups.concat(o.people)})();
      const groups=[...new Set([...(state.settings||[]).map(r=>String(r['組別']||'').trim()).filter(g=>g&&!/測試|^(平面|影音)$/.test(g)).map(g=>/組$/.test(g)?g:g+'組'),...(state.customers||[]).flatMap(r=>parseList(r['專案負責人'])).map(x=>String(x).match(/^group:(.+)$/i)).filter(Boolean).map(m=>m[1].trim()).filter(g=>!/測試/.test(g)),...cur.filter(n=>/組$/.test(n))])].sort((a,b)=>a.localeCompare(b,['en','zh-Hant']));
      const people=[...new Set([...names.values(),...cur.filter(n=>!/組$/.test(n))])].sort((a,b)=>a.localeCompare(b,['en','zh-Hant']));
      const sysClients=(state.customers||[]).map(r=>String(r['客戶別']||'').trim()).filter(Boolean).sort((a,b)=>a.localeCompare(b,['en','zh-Hant']));
      const back=document.createElement('div');back.className='nc-back';
      const chk=(list,val,cls)=>list.map(n=>'<label><input type="checkbox" class="'+cls+'" value="'+esc(n)+'"'+(val.includes(n)?' checked':'')+'>'+esc(n)+'</label>').join('');
      back.innerHTML='<div class="nc-card as-form" role="dialog" aria-modal="true" style="width:min(520px,100%)"><div class="nc-head"><div><h3>編輯客戶別分配</h3></div></div><div class="nc-body"><label>客戶別（對應系統）</label><select id="asC">'+(sysClients.includes(name)?'':'<option value="'+esc(name)+'" selected>'+esc(name)+'（請選擇對應的客戶別）</option>')+sysClients.map(n=>'<option'+(n===name?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select><label>專案負責人／組別（可複選）</label><div class="as-chk as-scroll"><b>組別</b>'+chk(groups,cur,'asG')+'</div><div class="as-chk as-scroll"><b>人員</b>'+chk(people,cur,'asP')+'</div><label>負責設計師</label><div class="as-chk">'+AS_DESIGNERS.map(d=>'<label><input type="checkbox" class="asD" value="'+d+'"'+(mine.some(x=>x.designer===d)||sysD.includes(d)?' checked':'')+'>'+d+'</label>').join('')+'</div></div><div class="nc-foot"><button type="button" class="btn" data-x="no">取消</button><button type="button" class="btn primary" data-x="ok">儲存</button></div></div>';
      back.addEventListener('click',async e=>{
        const a=e.target.closest&&e.target.closest('[data-x]');if(!a&&e.target!==back)return;
        if(!a||a.dataset.x==='no'){back.remove();return}
        const client=back.querySelector('#asC').value.trim(),own=[...back.querySelectorAll('.asG:checked,.asP:checked')].map(i=>i.value),tm=own.length?'@'+own.join('、'):'',on=[...back.querySelectorAll('.asD:checked')].map(i=>i.value);
        if(!client){toast('請選擇客戶別',true);return}
        a.disabled=true;
        try{let d;
          for(const x of mine)if(!on.includes(x.designer))d=await api('deleteAssignment',{id:x.id});
          for(const dn of on){const e0=mine.find(x=>x.designer===dn);d=await api('saveAssignment',{id:e0?e0.id:'',designer:dn,client,team:tm,monthly:e0?e0.monthly:'',note:e0?e0.note:''})}
          if(d)st.items=d.items||st.items;
          await asSysDesigners(client,on);
          back.remove();toast('已儲存');asPaint()}
        catch(err){a.disabled=false;toast('儲存失敗：'+(err.message||err),true)}
      });
      document.body.appendChild(back);
    }
    function asPaint(){
      const st=state.as,stage=$('stage');if(state.view!=='assign'||!st)return;
      const names=asOwnerNames(),items=st.items.filter(x=>AS_DESIGNERS.includes(x.designer)),hid=new Set(st.items.filter(x=>x.designer==='隱藏').map(x=>asKey(x.client)));
      const sys=(state.customers||[]).map(r=>String(r['客戶別']||'').trim()).filter(Boolean);
      const clients=[],seen=new Set();
      for(const n of sys){const k=asKey(n);if(!seen.has(k)){seen.add(k);clients.push({name:n,sys:true})}}
      for(const x of items){const k=asKey(x.client);if(!seen.has(k)){seen.add(k);clients.push({name:x.client,sys:false})}}
      clients.sort((a,b)=>new Intl.Collator(['en','zh-Hant'],{sensitivity:'base'}).compare(a.name,b.name));
      const q=st.q.trim().toLowerCase();
      const cols=st.who==='all'?AS_DESIGNERS:[st.who];
      const rows=clients.map(c=>{
        const k=asKey(c.name),sr=asSysRow(c.name),mine=items.filter(x=>asKey(x.client)===k),own=asOwners(sr,names),sysD=sr?parseList(sr['設計負責人']):[];
        return {c,k,sr,mine,own,sysD};
      }).filter(r=>!hid.has(r.k)&&(r.mine.length||r.sysD.length)&&(st.who==='all'||r.mine.some(x=>x.designer===st.who)||r.sysD.includes(st.who))).filter(r=>!q||(r.c.name+' '+r.own.groups.join(' ')+' '+r.own.people.join(' ')+' '+r.mine.map(x=>x.team+' '+x.monthly+' '+x.note+' '+x.designer).join(' ')+' '+r.sysD.join(' ')).toLowerCase().includes(q));
      const cnt=n=>clients.filter(c=>items.some(x=>x.designer===n&&asKey(x.client)===asKey(c.name))).length;
      const chips='<button type="button" class="as-chip'+(st.who==='all'?' on':'')+'" data-as-who="all">全部</button>'+AS_DESIGNERS.map(n=>'<button type="button" class="as-chip'+(st.who===n?' on':'')+'" style="--c:'+dcColor(n)+'" data-as-who="'+n+'">'+n+'<small>'+cnt(n)+'</small></button>').join('');
      const cell=(r,d)=>{
        const e=r.mine.find(x=>x.designer===d),inSys=r.sysD.includes(d);
        if(!e&&!inSys)return '<td class="as-empty"><button type="button" class="as-plus" title="分配給 '+d+'" data-as-new="'+esc(r.c.name)+'" data-as-d="'+d+'">＋</button></td>';
        return '<td class="as-on" style="--c:'+dcColor(d)+'"><button type="button" class="as-cellb" title="'+esc(e?[e.monthly,e.note].filter(Boolean).join(String.fromCharCode(10)):'系統客戶別設定的設計負責人')+'" '+(e?'data-as-edit="'+e.id+'"':'data-as-new="'+esc(r.c.name)+'" data-as-d="'+d+'"')+'><span class="as-dot">●負責</span></button></td>';
      };
      const manualOf=r=>{const m=r.mine.find(x=>String(x.team||'').charAt(0)==='@');return m?m.team.slice(1).split('、').map(x=>x.trim()).filter(Boolean):null};
      const ownerCell=r=>{const man=manualOf(r),t=[...new Set(r.mine.map(x=>x.team).filter(x=>x&&x.charAt(0)!=='@'))],groups=man?man.filter(n=>/組$/.test(n)):r.own.groups,people=man?man.filter(n=>!/組$/.test(n)):r.own.people,pp=people.join('、'),full=groups.concat(pp?[pp]:[]).join('　')||asNick(t.join('；'));return '<td class="as-own" title="'+esc(full)+'">'+groups.map(g=>'<span class="as-grp">'+esc(g)+'</span>').join('')+(pp?'<span class="as-pp">'+esc(pp)+'</span>':'')+(!groups.length&&!pp?'<span class="as-pp as-mute">'+(t.length?esc(asNick(t.join('；'))):'—')+'</span>':'')+'</td>'};
      const head='<tr><th class="as-cl">客戶別</th><th class="as-ow">專案負責人／組別</th>'+cols.map(d=>{const l=designerLoad(d);return '<th style="--c:'+dcColor(d)+'" title="進行中加權 '+l.mine+'">'+d+'<small class="as-load" style="color:'+l.color+'">'+l.label+'</small></th>'}).join('')+'</tr>';
      const body=rows.map(r=>'<tr><th class="as-cl"><div class="as-rowt"><span title="'+esc(r.c.name)+'">'+esc(r.c.name)+'</span><span class="as-tools"><button type="button" data-as-row="'+esc(r.c.name)+'">編輯</button><button type="button" data-as-rowdel="'+esc(r.c.name)+'">刪除</button></span></div>'+'</th>'+ownerCell(r)+cols.map(d=>cell(r,d)).join('')+'</tr>').join('');
      const cardsHtml=rows.map(r=>{const man=manualOf(r),groups=man?man.filter(n=>/組$/.test(n)):r.own.groups,people=man?man.filter(n=>!/組$/.test(n)):r.own.people,t=[...new Set(r.mine.map(x=>x.team).filter(x=>x&&x.charAt(0)!=='@'))],own=groups.concat(people).join('、')||asNick(t.join('；'))||'—',chipsD=AS_DESIGNERS.filter(d=>r.mine.some(x=>x.designer===d)||r.sysD.includes(d));return '<div class="as-mcard"><div class="as-mtop"><b>'+esc(r.c.name)+'</b><span class="as-tools"><button type="button" data-as-row="'+esc(r.c.name)+'">編輯</button><button type="button" data-as-rowdel="'+esc(r.c.name)+'">刪除</button></span></div><div class="as-mown">'+esc(own)+'</div><div class="as-mwho">'+(chipsD.map(d=>{const e=r.mine.find(x=>x.designer===d);return '<button type="button" class="as-mchip" style="--c:'+dcColor(d)+'" '+(e?'data-as-edit="'+e.id+'"':'data-as-new="'+esc(r.c.name)+'" data-as-d="'+d+'"')+'>●'+d+'</button>'}).join('')||'<span class="as-mown">尚未分配</span>')+'<button type="button" class="as-mchip as-madd" data-as-new="'+esc(r.c.name)+'" data-as-d="'+AS_DESIGNERS[0]+'">＋</button></div></div>'}).join('');
      const first=stage.querySelector('#asQ'),keep=first&&document.activeElement===first;
      stage.innerHTML='<div class="page as-page"><div class="page-top"><div><h2 class="page-title">專案分配</h2><p class="page-sub">客戶別對照專案負責人與各設計師的每月維運量。新進專案請找 Eric 分配，已執行過的專案維持該員製作。點格子可編輯，點＋可分配給該設計師。</p>'+(()=>{const g=AS_DESIGNERS.filter(n=>n!=='Noise').map(n=>({n,l:designerLoad(n)})).sort((a,b)=>a.l.mine-b.l.mine)[0];return g?'<p class="as-hint">目前負載：'+AS_DESIGNERS.map(n=>{const l=designerLoad(n);return '<b style="color:'+l.color+'">'+n+' '+l.label+'</b>'}).join('・')+'。新進平面案建議先看 <b>'+g.n+'</b>（進行中加權 '+Number(g.l.mine).toLocaleString('zh-TW',{maximumFractionDigits:1})+'）。</p>':''})()+'</div><div class="page-actions"><button type="button" class="btn primary" data-as-add>＋ 新增分配</button></div></div><div class="as-bar"><label class="search nb-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input id="asQ" type="search" placeholder="搜尋客戶、負責人、備註…" value="'+esc(st.q)+'"></label>'+chips+'</div>'+(body?'<div class="as-wrap"><table class="as-tbl"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div><div class="as-cards">'+cardsHtml+'</div>':'<p class="page-sub">'+(st.items.length?'沒有符合的項目。':esc(st.seedError||'目前沒有資料。'))+'</p>')+'</div>';
      if(keep){const i=stage.querySelector('#asQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)}
    }
    async function renderAssignPage(){
      const stage=$('stage');
      if(!loggedIn()){stage.innerHTML='<div class="page"><h2 class="page-title">專案分配</h2><p class="page-sub">請先登入後再查看。</p></div>';return}
      if(!state.as)state.as={items:[],who:'all',mode:'designer',q:'',seedError:'',loaded:false};
      if(state.as.loaded){asPaint();return}
      stage.innerHTML='<div class="page as-page"><div class="page-top"><div><h2 class="page-title">專案分配</h2><p class="page-sub">正在讀取…（第一次使用會先匯入試算表，約需幾秒）</p></div></div></div>';
      try{const d=await emcUI.loading(api('getAssignments',{}),'讀取中…');state.as.items=d.items||[];state.as.seedError=d.seedError||'';state.as.loaded=true;asPaint()}
      catch(err){if(state.view==='assign')stage.innerHTML='<div class="page as-page"><div class="page-top"><div><h2 class="page-title">專案分配</h2></div></div><div class="notice error" role="alert">'+esc(/權限/.test(err.message||'')?'此帳號沒有查看專案分配的權限（限設計部與管理者）。':'讀取失敗：'+(err.message||err))+'</div></div>'}
    }
    document.addEventListener('click',async e=>{
      const st=state.as;if(state.view!=='assign'||!st||!e.target.closest)return;const t=e.target;
      let b;
      if((b=t.closest('[data-as-who]'))){st.who=b.dataset.asWho;asPaint();return}
      if(t.closest('[data-as-add]')){asEdit('');return}
      if((b=t.closest('[data-as-edit]'))){asEdit(b.dataset.asEdit);return}
      if((b=t.closest('[data-as-del]'))){const it=st.items.find(x=>x.id===b.dataset.asDel);if(!it||!await emcUI.confirm('刪除「'+it.client+'」（'+it.designer+'）這筆分配？',{danger:true,okText:'刪除'}))return;if(state.as!==st||!st.items.some(x=>x.id===it.id))return;api('deleteAssignment',{id:it.id}).then(d=>{st.items=d.items||[];asPaint();toast('已刪除')}).catch(err=>toast('刪除失敗：'+(err.message||err),true));return}
      if((b=t.closest('[data-as-row]'))){asRowEdit(b.dataset.asRow);return}
      if((b=t.closest('[data-as-rowdel]'))){asRowDel(b.dataset.asRowdel);return}
      if((b=t.closest('[data-as-new]'))){asEdit('',{client:b.dataset.asNew,designer:b.dataset.asD});return}
    });
    document.addEventListener('input',e=>{const i=e.target;if(i&&i.id==='asQ'&&state.as&&state.view==='assign'){state.as.q=i.value;asPaint()}});
    async function renderNotesPage(){
      const stage=$('stage');
      if(!loggedIn()){stage.innerHTML='<div class="page"><h2 class="page-title">記事本</h2><p class="page-sub">請先登入後再查看。</p></div>';return}
      if(!state.nb)state.nb={items:[],cat:'all',q:'',seedError:'',loaded:false};
      if(state.nb.loaded){nbPaint();return}
      stage.innerHTML='<div class="page notes-page"><div class="page-top"><div><h2 class="page-title">記事本</h2><p class="page-sub">正在讀取…（第一次使用會先匯入舊資料，約需幾秒）</p></div></div></div>';
      try{const data=await emcUI.loading(api('getNotebook',{}),'讀取中…');state.nb.items=data.items||[];state.nb.catOrder=data.categoryOrder||[];state.nb.seedError=data.seedError||'';state.nb.loaded=true;nbPaint()}
      catch(err){if(state.view==='notes')stage.innerHTML='<div class="page notes-page"><div class="page-top"><div><h2 class="page-title">記事本</h2></div></div><div class="notice error" role="alert">'+esc(/權限/.test(err.message||'')?'此帳號沒有查看記事本的權限（限設計部與管理者）。':'讀取失敗：'+(err.message||err))+'</div><div class="form-actions"><button type="button" class="btn" data-nb-reload>重新讀取</button></div></div>'}
    }
    function nbFieldRow(f){
      f=f||{label:'',value:'',secret:false};
      return '<div class="nbf-row"><input class="input nbf-label" list="nbLabels" placeholder="項目（例如：帳號）" value="'+esc(f.label)+'" maxlength="40"><textarea class="input nbf-value'+(f.secret?' is-secret':'')+'" rows="1" placeholder="內容" maxlength="2000">'+esc(f.value)+'</textarea><label class="nbf-sec" title="勾選後預設遮住"><input type="checkbox" class="nbf-secret"'+(f.secret?' checked':'')+'>遮住</label><button type="button" class="nb-ic nbf-x" data-nbf-del title="移除這個欄位" aria-label="移除欄位">×</button></div>';
    }
    function nbOpenEditor(id){
      state.nbSeq=(state.nbSeq||0)+1;
      const nb=state.nb,it=id?nb.items.find(i=>i.id===id):null,cats=nbCategories();
      const cat=it?it.category:(nb.cat!=='all'?nb.cat:(cats[0]||'AI 工具與素材'));
      const sections=[...new Set(nb.items.filter(i=>i.category===cat).map(i=>i.section).filter(Boolean))];
      let m=$('nbModal');if(!m){m=document.createElement('div');m.id='nbModal';m.className='nb-modal';document.body.appendChild(m)}
      const rows=(it?it.fields:[{label:'網址',value:'',secret:false},{label:'帳號',value:'',secret:false},{label:'密碼',value:'',secret:true}]).map(nbFieldRow).join('');
      m.dataset.id=it?it.id:'';
      m.innerHTML='<div class="nb-bg" data-nb-close></div><div class="nb-dialog" role="dialog" aria-modal="true" aria-label="'+(it?'編輯':'新增')+'記事本卡片"><h3>'+(it?'編輯卡片':'新增卡片')+'</h3>'
        +'<div class="nbm-grid"><label class="field"><span class="label">分類</span><input class="input" id="nbCat" list="nbCats" value="'+esc(cat)+'" maxlength="40" placeholder="例如：AI 工具與素材"></label><label class="field"><span class="label">區塊</span><input class="input" id="nbSec" list="nbSecs" value="'+esc(it?it.section:'')+'" maxlength="60" placeholder="例如：購買素材（目前使用中）"></label></div>'
        +'<label class="field"><span class="label">名稱</span><input class="input" id="nbTitle" value="'+esc(it?it.title:'')+'" maxlength="80" placeholder="例如：Shutterstock"></label>'
        +'<datalist id="nbCats">'+cats.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist><datalist id="nbSecs">'+sections.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist><datalist id="nbLabels">'+NB_LABELS.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist>'
        +'<div class="nbf-head"><b>欄位</b><button type="button" class="nb-btn" data-nbf-add>＋ 新增欄位</button></div><div id="nbFields" class="nbf-list">'+rows+'</div>'
        +'<div class="nb-actions"><button type="button" class="btn" data-nb-close>取消</button><button type="button" class="btn primary" data-nb-save>儲存</button></div></div>';
      m.hidden=false;document.body.classList.add('wall-lock');setTimeout(()=>$('nbTitle')&&$('nbTitle').focus(),50);
    }
    function nbCloseEditor(){const m=$('nbModal');if(m)m.hidden=true;document.body.classList.remove('wall-lock')}
    async function nbSave(btn){
      const m=$('nbModal');if(!m)return;
      const fields=[...m.querySelectorAll('.nbf-row')].map(r=>({label:r.querySelector('.nbf-label').value.trim(),value:r.querySelector('.nbf-value').value.trim(),secret:r.querySelector('.nbf-secret').checked})).filter(f=>f.label&&f.value);
      const item={id:m.dataset.id||undefined,category:$('nbCat').value.trim(),section:$('nbSec').value.trim(),title:$('nbTitle').value.trim(),fields};
      if(!item.title){toast('請填寫名稱',true);return}if(!item.category){toast('請填寫分類',true);return}
      btn.disabled=true;const seq=state.nbSeq;
      try{const data=await api('saveNotebookItem',{item});state.nb.items=data.items||state.nb.items;if(state.nbSeq===seq){if(state.nb.cat!=='all'&&item.category!==state.nb.cat)state.nb.cat=item.category;nbCloseEditor()}nbPaint();toast('已儲存')}
      catch(err){toast(`「${item.title}」儲存失敗：`+(err.message||err),true);btn.disabled=false}
    }
    document.addEventListener('click',async e=>{
      const t=e.target;if(!t.closest||!state.nb)return;
      const cat=t.closest('[data-nb-cat]');if(cat){state.nb.cat=cat.dataset.nbCat;nbPaint();return}
      if(t.closest('[data-nb-reload]')){state.nb.loaded=false;renderNotesPage();return}
      if(t.closest('[data-nb-new]')){nbOpenEditor('');return}
      const card=t.closest('[data-nb-id]');
      if(card&&t.closest('[data-nb-edit]')){nbOpenEditor(card.dataset.nbId);return}
      if(card&&t.closest('[data-nb-del]')){const it=state.nb.items.find(i=>i.id===card.dataset.nbId);if(it&&await emcUI.confirm('確定刪除「'+it.title+'」？刪除後無法復原。',{danger:true,okText:'刪除'})&&state.nb&&state.nb.items.some(x=>x.id===it.id))api('deleteNotebookItem',{id:it.id}).then(d=>{state.nb.items=d.items||[];nbPaint();toast('已刪除')}).catch(err=>toast('刪除失敗：'+(err.message||err),true));return}
      const mv=card&&t.closest('[data-nb-move]');if(mv){api('moveNotebookItem',{id:card.dataset.nbId,dir:+mv.dataset.nbMove}).then(d=>{state.nb.items=d.items||state.nb.items;nbPaint()}).catch(err=>toast('移動失敗：'+(err.message||err),true));return}
      const eye=t.closest('[data-nb-eye]');if(eye){const w=eye.closest('.nb-secret'),d=w.querySelector('.nb-dots'),on=w.classList.toggle('is-open');d.textContent=on?w.dataset.secret:'••••••••';eye.textContent=on?'隱藏':'顯示';return}
      const cp=t.closest('[data-nb-copy]');if(cp){const v=cp.dataset.nbCopy;(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>toast('已複製')).catch(()=>toast('無法複製，請手動選取',true));return}
      if(t.closest('[data-nb-close]')){nbCloseEditor();return}
      const sv=t.closest('[data-nb-save]');if(sv){nbSave(sv);return}
      if(t.closest('[data-nbf-add]')){$('nbFields').insertAdjacentHTML('beforeend',nbFieldRow());$('nbFields').lastElementChild.querySelector('.nbf-label').focus();return}
      const xd=t.closest('[data-nbf-del]');if(xd){xd.closest('.nbf-row').remove();return}
    });
    document.addEventListener('input',e=>{
      const t=e.target;if(!t||!t.id&&!t.classList)return;
      if(t.id==='nbSearch'&&state.nb){state.nb.q=t.value;clearTimeout(state.nbT);state.nbT=setTimeout(()=>{const b=$('nbBody');if(b)b.innerHTML=nbBodyHtml()},150);return}
      if(t.classList&&t.classList.contains('nbf-value')){t.style.height='auto';t.style.height=Math.min(160,t.scrollHeight)+'px'}
    });
    document.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('nbf-secret')){const v=t.closest('.nbf-row').querySelector('.nbf-value');v.classList.toggle('is-secret',t.checked)}});
    /* 分類頁籤拖曳排序（全體共用，存在後端）；「全部」固定在最前面 */
    document.addEventListener('dragstart',e=>{const tab=e.target.closest&&e.target.closest('.nt-tab[data-nb-cat]');if(!tab||tab.dataset.nbCat==='all'||!state.nb)return;state.nb.dragCat=tab.dataset.nbCat;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','cat:'+tab.dataset.nbCat)}catch(err){}tab.classList.add('is-dragging')});
    document.addEventListener('dragover',e=>{if(!state.nb||!state.nb.dragCat)return;const tab=e.target.closest&&e.target.closest('.nt-tab[data-nb-cat]');if(!tab||tab.dataset.nbCat==='all')return;e.preventDefault();document.querySelectorAll('.nt-tab.drop-l,.nt-tab.drop-r').forEach(x=>{if(x!==tab)x.classList.remove('drop-l','drop-r')});const r=tab.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;tab.classList.toggle('drop-r',after);tab.classList.toggle('drop-l',!after)});
    document.addEventListener('drop',e=>{
      if(!state.nb||!state.nb.dragCat)return;const from=state.nb.dragCat;state.nb.dragCat=null;
      const tab=e.target.closest&&e.target.closest('.nt-tab[data-nb-cat]');document.querySelectorAll('.nt-tab.is-dragging,.nt-tab.drop-l,.nt-tab.drop-r').forEach(x=>x.classList.remove('is-dragging','drop-l','drop-r'));
      if(!tab||tab.dataset.nbCat==='all'||tab.dataset.nbCat===from)return;e.preventDefault();
      const r=tab.getBoundingClientRect(),after=e.clientX>r.left+r.width/2,order=nbCategories().filter(c=>c!==from),at=order.indexOf(tab.dataset.nbCat);
      order.splice(at+(after?1:0),0,from);state.nb.catOrder=order;nbPaint();
      api('saveNotebookCategoryOrder',{order}).catch(err=>toast('分類順序儲存失敗：'+(err.message||err),true));
    });
    document.addEventListener('dragend',()=>{if(state.nb)state.nb.dragCat=null;document.querySelectorAll('.nt-tab.is-dragging,.nt-tab.drop-l,.nt-tab.drop-r').forEach(x=>x.classList.remove('is-dragging','drop-l','drop-r'))});
    document.addEventListener('keydown',e=>{const m=$('nbModal');if(m&&!m.hidden&&e.key==='Escape')nbCloseEditor()});
    async function openExt(k){
      if(k==='issues'&&!loggedIn()){toast('請先登入後再回報問題',true);startLogin();return}
      if(k==='reloadall'){if(!await emcUI.confirm('發布更新？線上的人會在不打斷填寫的情況下自動重新整理，沒上線的人上線後也會自動更新。'))return;if(window.__relBusy)return;window.__relBusy=true;setTimeout(()=>{window.__relBusy=false},30000);api('forceReload').then(r=>{if(r.throttled){toast('剛剛已經發布過更新了，請 30 秒後再按');return}toast(`已發布更新：${r.sent} 個連線收到通知，沒上線的人上線後會自動更新`);relSet(r.release);setTimeout(()=>forceReloadNow(r.release),1500)}).catch(e=>toast(e.message,true));return}
      if(k==='owner'){openOwner();return}
      if(k==='calendar'){state.form=null;state.mail=null;state.editing=false;closeCal();show('calendar');return}
      if(k==='assign'){state.form=null;state.mail=null;state.editing=false;closeCal();show('assign');return}
      if(k==='notes'){state.form=null;state.mail=null;state.editing=false;closeCal();show('notes');return}
      if(k==='wall'){state.form=null;state.mail=null;state.editing=false;closeCal();state.wallItems=null;show('wall');return}
      if(k==='links'){state.form=null;state.mail=null;state.editing=false;closeCal();show('links');return}
      if(k==='issues'){state.form=null;state.mail=null;state.editing=false;closeCal();show('issues');return}
      if(k==='dashboard'){const s0=session();try{localStorage.setItem('designDashboardIdentityV1',JSON.stringify({designer:s0.user,account:selfAccount(),group:sessionValue('designRequestEditorGroup'),authToken:s0.token,returnUrl:location.href,updatedAt:Date.now()}))}catch(err){}const u=new URL('https://emc-art.com/design_dashboard');u.searchParams.set('designer',s0.user||s0.name||'');window.open(u.toString(),'_blank','noopener');return}
      if(k==='lunch'){const s0=session();let h='';try{h='#ds='+btoa(unescape(encodeURIComponent(JSON.stringify({t:s0.token,u:s0.user||s0.name})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(err){}window.open('https://map.emc-art.com/'+h,'_blank','noopener');return}
      if(k==='archive'){window.open('database_archive_admin.html','_blank','noopener');return}
      /* 服裝生成器在另一個網站：登入 token 放在網址 # 後面（不會送到伺服器，對方頁面收下後立刻從網址拿掉） */
      if(k==='outfit'){if(!session().token){toast('請先登入');return}if(!outfitAllowed()){toast('請先登入');return}state.form=null;state.mail=null;state.editing=false;closeCal();show('outfit');return}
      if(k==='dbadmin'){window.open('json_database_admin.html','_blank','noopener')}
    }
    function updateRail(){syncHeroEdit();renderRailExtra();try{updateProjBadge()}catch(e){}setTimeout(()=>{try{if(innerWidth<=720){const a=document.querySelector('.rail .is-active');if(a)a.scrollIntoView({inline:'center',block:'nearest'})}}catch(err){}},0);const active=state.view==='settings'?'settings':state.view==='projects'?'projects':(['board','form','mail','detail','universe','arena'].includes(state.view)?(state.home==='projects'&&state.view!=='form'&&state.view!=='mail'?'projects':'board'):'');document.querySelectorAll('[data-nav]').forEach(b=>{const on=b.dataset.nav===active;b.classList.toggle('is-active',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
    const KEEP_VIEWS=['universe','arena','projects','calendar','assign','notes','wall','issues','links'];
    /* 2027/1/1（台北）起設計需求改由管理系統（ERP）填寫：首頁「開始填寫」改開管理系統；之前只顯示預告 */
    const FORM_CLOSE_AT=Date.parse('2027-01-01T00:00:00+08:00'),ERP_URL='https://manage.emctaipei.com/dashboard',FORM_CLOSED_TEXT='設計需求已改到「管理系統」填寫。';
    const formClosed=()=>Date.now()>=FORM_CLOSE_AT;
    const openErp=()=>window.open(ERP_URL,'_blank','noopener');
    function syncFormClosed(){
      if(!formClosed())return false;
      const bar=$('prompt'),note=$('formNotice');
      if(bar&&!bar.classList.contains('is-erp')){bar.classList.add('is-erp');bar.insertAdjacentHTML('beforeend',`<a class="erp-only prompt-go" href="${ERP_URL}" target="_blank" rel="noopener">前往填單</a>`);if(note)note.hidden=true;if($('promptHint'))$('promptHint').hidden=true}
      return true;
    }
    setTimeout(syncFormClosed,0);setInterval(syncFormClosed,30000);
    /* 跨年煙火大秀：台北 2027/1/1 00:00～24:00，首頁上方整片狂放煙火（蓋過文字，不擋點擊）。網址加 ?fireworks=1 可提前試看。 */
    const FINALE_FROM=Date.parse('2027-01-01T00:00:00+08:00'),FINALE_TO=FINALE_FROM+86400000;
    const finalePreview=new URLSearchParams(location.search).get('fireworks')==='1';
    let finaleStop=null;
    function fireworkShow(hero){
      const cv=document.createElement('canvas');cv.className='nye-finale';cv.setAttribute('aria-hidden','true');
      cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
      hero.appendChild(cv);
      const g=cv.getContext('2d'),colors=['#ffd36b','#ff5fa8','#4fe3ff','#b98cff','#63f59a','#ff7a4d','#ff4d5e','#6f9bff','#fff1c9'];
      const rnd=(a,b)=>a+Math.random()*(b-a),pick=()=>colors[Math.random()*colors.length|0];
      let w=0,h=0,raf=0,last=0,next=0,rockets=[],sparks=[],words=[],wordWait=.6,wordAt=0;
      function size(){const d=Math.min(devicePixelRatio||1,2);w=hero.clientWidth;h=hero.clientHeight;cv.width=w*d;cv.height=h*d;g.setTransform(d,0,0,d,0,0)}
      function launch(){const ty=rnd(h*.08,h*.62);rockets.push({x:rnd(w*.05,w*.95),y:h,vx:rnd(-40,40),vy:-Math.sqrt(2*520*(h-ty)),c:pick()})}
      function burst(r){
        const narrow=w<720,n=narrow?85:150,power=rnd(narrow?120:180,narrow?250:380),c2=Math.random()<.5?pick():r.c,ring=Math.random()<.25;
        for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=ring?power*rnd(.92,1):power*Math.sqrt(Math.random());sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:i%3?r.c:c2,t:0,life:rnd(.9,1.8),s:rnd(.6,1.5)})}
        sparks.push({x:r.x,y:r.y,vx:0,vy:0,c:'#fff',t:0,life:.16,s:narrow?6:9});
        if(sparks.length>3600)sparks.splice(0,sparks.length-3600);
      }
      /* 煙火字：把文字畫在看不見的畫布上取點，火花從中心炸開排成字，停一下再散落。
         左右兩側輪流出現，大小、高低、傾斜都隨機，不排整齊。 */
      const WORDS=[['2027'],['HAPPY','NEW YEAR'],['新年快樂'],['2027'],['HAPPY','2027']];
      function spell(){
        /* 中央內容約佔左右各 330px：字只能待在兩側剩下的空間；窄螢幕沒有側欄，改縮在左右上角 */
        const side=wordAt++%2,zone=w/2-330,corner=zone<110,box=corner?Math.min(104,w*.27):Math.min(zone-24,rnd(120,220));
        let lines=WORDS[Math.random()*WORDS.length|0];if(corner)lines=lines.flatMap(t=>t==='新年快樂'?['新年','快樂']:t.split(' '));
        const off=document.createElement('canvas'),o=off.getContext('2d',{willReadFrequently:true}),font=px=>'900 '+px+'px "Arial Black","PingFang TC","Noto Sans TC",sans-serif';
        o.font=font(100);const widest=Math.max(...lines.map(t=>o.measureText(t).width));
        const px=Math.floor(Math.min(100*box*.9/widest,74)),lh=px*1.1;
        off.width=Math.ceil(widest*px/100+8);off.height=Math.ceil(lh*lines.length+8);
        o.font=font(px);o.textAlign='center';o.textBaseline='middle';o.fillStyle='#fff';
        lines.forEach((t,n)=>o.fillText(t,off.width/2,4+lh*(n+.5)));
        const data=o.getImageData(0,0,off.width,off.height).data,step=Math.max(2,Math.round(px/24)),color=colors[Math.random()*(colors.length-1)|0],pts=[];
        for(let y=0;y<off.height;y+=step)for(let x=0;x<off.width;x+=step)if(data[(y*off.width+x)*4+3]>128)pts.push({tx:x-off.width/2,ty:y-off.height/2,dx:rnd(-16,16),dy:rnd(-6,34),c:Math.random()<.18?'#fff':color});
        const half=off.width/2+8,far=Math.max(half,(corner?box:zone)-half),x=rnd(half,far),cy=corner?rnd(off.height/2+4,Math.max(off.height/2+4,h*.17)):rnd(off.height/2+24,Math.max(off.height/2+24,h*.7));
        words.push({pts,t:0,cx:side?w-x:x,cy,a:rnd(-.2,.2),r:Math.max(.8,step*.38),hold:rnd(1.6,2.6)});
      }
      function drawWords(dt){
        wordWait-=dt;if(wordWait<=0&&words.length<(w<720?2:3)){spell();wordWait=rnd(.5,1.3)}
        words=words.filter(word=>{
          word.t+=dt;const grow=1-Math.pow(1-Math.min(1,word.t/.55),3),fall=Math.max(0,word.t-word.hold);
          if(fall>=.9)return false;
          const cos=Math.cos(word.a),sin=Math.sin(word.a),at=q=>[word.cx+(q.tx*cos-q.ty*sin)*grow+q.dx*fall,word.cy+(q.tx*sin+q.ty*cos)*grow+q.dy*fall+80*fall*fall];
          g.globalAlpha=1-fall/.9;
          g.fillStyle='rgba(14,8,48,.6)';g.beginPath();for(const q of word.pts){const [x,y]=at(q);g.moveTo(x+word.r*2,y);g.arc(x,y,word.r*2,0,7)}g.fill();
          for(const q of word.pts){const [x,y]=at(q);g.fillStyle=q.c;g.beginPath();g.arc(x,y,word.r*(Math.random()<.04?1.8:1),0,7);g.fill()}
          g.globalAlpha=1;return true;
        });
      }
      function frame(now){
        raf=requestAnimationFrame(frame);
        const dt=Math.min(.05,(now-(last||now))/1000);last=now;
        if(w!==hero.clientWidth||h!==hero.clientHeight)size();
        if(!w||!h)return;
        g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+Math.min(1,dt*11)+')';g.fillRect(0,0,w,h);
        g.globalCompositeOperation='lighter';
        next-=dt;if(next<=0){const volley=Math.random()<.18?4:1;for(let i=0;i<volley;i++)launch();next=rnd(.18,.45)}
        rockets=rockets.filter(r=>{r.x+=r.vx*dt;r.y+=r.vy*dt;r.vy+=520*dt;g.fillStyle=r.c;g.beginPath();g.arc(r.x,r.y,1.4,0,7);g.fill();if(r.vy<-20)return true;burst(r);return false});
        sparks=sparks.filter(p=>{p.t+=dt;if(p.t>=p.life)return false;const k=Math.pow(.18,dt);p.vx*=k;p.vy=p.vy*k+90*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=Math.min(p.s>4?.22:1,(1-p.t/p.life)*1.6);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.s,0,7);g.fill();return true});
        g.globalAlpha=1;
        g.globalCompositeOperation='source-over';drawWords(dt);
      }
      const play=()=>{cancelAnimationFrame(raf);last=0;if(!document.hidden)raf=requestAnimationFrame(frame)};
      document.addEventListener('visibilitychange',play);
      size();for(let i=0;i<6;i++)launch();play();
      return ()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',play);cv.remove()};
    }
    function syncFinale(){
      const hero=document.querySelector('.hero'),now=Date.now();
      const on=Boolean(hero)&&(finalePreview||(now>=FINALE_FROM&&now<FINALE_TO))&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
      if(on&&!finaleStop)finaleStop=fireworkShow(hero);
      else if(!on&&finaleStop){finaleStop();finaleStop=null}
    }
    setTimeout(syncFinale,0);setInterval(syncFinale,1000);
    function show(view){if(view==='form'&&syncFormClosed()){toast(FORM_CLOSED_TEXT,true);state.form=null;if(state.view!=='login')return;view='board'}if(view!=='login'&&!session().token){state.back=view;view='login'}const pv=state.view;try{if(state.restored)sessionStorage.setItem('v5LastView',KEEP_VIEWS.includes(view)?view:'')}catch(err){}if(view==='universe')setTimeout(openPendingStory,0);state.tlLeft=null;if(view==='universe'||pv==='universe'||view==='form'||view==='mail'||view==='arena'||pv==='arena'){window.scrollTo(0,0)}if(view==='board'&&pv!=='board'){window.scrollTo(0,0);/* 回首頁：綠底收成只剩下拉列，畫面停在「最新案件列表」標題 */setTimeout(()=>{$('team')?.classList.add('is-collapsed');setTimeout(()=>{const h=document.querySelector('.section-head');if(h&&state.view==='board')window.scrollTo(0,Math.max(0,h.getBoundingClientRect().top+window.scrollY-86))},560)},0)}else if(view==='board'){$('team')?.classList.remove('is-collapsed')}
      if((view==='projects'||view==='board')&&pv!==view)state.cardEnter=true;
      state.view=view;syncCaseUrl(view);
      document.body.classList.toggle('no-hero',view==='arena'||view==='projects'||view==='login'||view==='settings'||view==='thread'||view==='owner'||view==='issues'||view==='links'||view==='wall'||view==='notes'||view==='assign'||view==='calendar'||view==='outfit'||(view==='detail'&&state.home==='projects')||(innerWidth<=720&&view!=='board'&&view!=='universe'));
      document.body.classList.toggle('uni-collapse',view==='universe'||view==='form'||view==='mail');document.body.classList.toggle('uni-on',view==='universe');document.body.classList.toggle('arena-on',view==='arena');$('stage').classList.toggle('wide',view==='arena'||view==='projects'||view==='wall'||view==='notes'||view==='assign'||view==='calendar');$('stage').classList.toggle('full',view==='outfit');$('stage').closest('.stage-wrap')?.classList.toggle('uni',view==='universe');
      if(view==='board')renderBoard();else if(view==='projects')renderProjects();else if(view==='login')renderLoginPage();else if(view==='settings')renderSettings();else if(view==='thread')renderThreadPage();else if(view==='owner')renderOwnerPage();else if(view==='issues')renderIssuesPage();else if(view==='links')renderLinksPage();else if(view==='wall')renderWallPage();else if(view==='notes')renderNotesPage();else if(view==='assign')renderAssignPage();else if(view==='calendar'){renderCalendarPage();dcLoad(false);dcMemoLoad()}else if(view==='outfit')renderOutfitPage();else if(view==='universe')renderUniversePage();else if(view==='arena')renderArenaPage();else if(view==='form')renderForm();else if(view==='mail')renderMail();else if(view==='sched')renderSchedPage();else if(view==='detail')renderDetail();
      updateRail();try{annSync()}catch(e){}
      if(['board','projects','sched'].includes(view))refreshSched(view==='sched');
      if(view==='projects'||view==='login'||view==='settings'||view==='thread'||view==='owner'||view==='issues'||view==='links'||view==='wall'||view==='notes'||view==='assign'||view==='calendar'||view==='outfit'||view==='universe')window.scrollTo({top:0,behavior:'smooth'});else $('stage').scrollIntoView({behavior:'smooth',block:'start'});
    }
    function backToBoard(){const ret=state.ownerReturn;state.ownerReturn=false;state.form=null;state.mail=null;state.detailId='';state.editing=false;state.editRow=null;closeCal();show(ret?'owner':state.home)}

    /* ---------- 專案頁：五個狀態欄，設計師可拖移卡牌改狀態 ---------- */
    /* ---------- 帳號權限／客戶別權限（沿用舊網站 assets/access-control.js） ---------- */
    const acc=(key,fb=true)=>{const a=window.MachiAccess;if(!a||!a.state.loaded)return fb;return a.can(key)};
    const accRole=()=>window.MachiAccess&&window.MachiAccess.state&&window.MachiAccess.state.loaded?String(window.MachiAccess.state.role||''):'';
    const hasDesignerRole=()=>['設計師','管理者'].includes(accRole())||['平面','影音','管理者'].includes(sessionValue('designRequestEditorGroup'));
    const isAdminAcct=()=>loggedIn()&&(accRole()==='管理者'||sessionValue('designRequestEditorGroup')==='管理者'||permissionRole()==='管理者');
    const isDesignerByName=()=>{const s=session();return loggedIn()&&(['平面','影音'].includes(sessionValue('designRequestEditorGroup'))||DESIGNERS.some(n=>[s.name,s.user].some(v=>norm(v)===norm(n)||norm(v).startsWith(norm(n)+' ')||norm(v).split(/[@\s]/)[0]===norm(n))))};
    const isDesignerSession=()=>loggedIn()&&acc('request.status',isDesignerByName());
    const normGroup=g=>String(g||'').trim().replace(/組$/,'');
    const editRules=name=>{const row=customerRow(name);return row?parseList(row['專案負責人']):[]};
    function editRuleMatches(rule,account,dept,group){
      const v=String(rule||'').trim(),m=v.match(/^(department|group):(.+)$/i);
      if(!m)return canonAcc(v)===canonAcc(account);
      const kind=m[1].toLowerCase(),t=m[2].trim();
      if(kind==='department')return t==='設計部'?(dept==='設計部'||['平面','影音'].includes(normGroup(group))):dept===t;
      return group===t||(normGroup(group)===normGroup(t)&&Boolean(normGroup(t)));
    }
    const isEditableYear=r=>{const m=String(r['開始日期']||r['填單時間']||'').match(/(\d{4})/);const y=m?+m[1]:new Date().getFullYear();return y>=new Date().getFullYear()};
    function customerEditAllowed(r){
      const rules=editRules(r['客戶別']);if(!rules.length)return null;
      if(isAdminAcct())return true;
      const account=selfAccount();
      return Boolean(account)&&rules.some(rule=>editRuleMatches(rule,account,sessionDept(),sessionRawGroup()));
    }
    const canEditRow=r=>{if(!isEditableYear(r))return false;const c=customerEditAllowed(r);return c!==null?c:acc('request.edit',hasDesignerRole())};
    /* 專案部、企劃部的同仁（不是設計師）也能申請刪除案件；實際刪除仍要管理者在「進度」頁確認 */
    const plannerDeleteUser=()=>loggedIn()&&/專案|企劃|呈鈺/.test(String(sessionDept()||'')+' '+String(sessionRawGroup()||''));
    const canDeleteRow=r=>{if(!isEditableYear(r))return false;const c=customerEditAllowed(r);return c!==null?c:acc('request.delete',false)};
    const canMailRow=r=>{const c=customerEditAllowed(r);return c!==null?c:acc('request.mail',true)};
    /* 專案部／企劃部（或案件的專案負責人、管理者）在網格與列表直接「填寫修改」：沿用「填寫修改需求信」流程（記錄進修改紀錄並寄給設計師） */
    const canDirectMod=()=>loggedIn()&&(isDesignerSession()||isAdminUser()||isMachiUser())&&acc('modification.create',true);
    const canFileMod=r=>loggedIn()&&['過稿中','修改中'].includes(String(r['狀態']||'').trim())&&(canDirectMod()||acc('request.mail',true));
    let noModBtn=false;/* 卡片展開區（cardActsHtml）不再重複放修改按鈕：卡片右下已經有一顆 */
    const modBtnHtml=(r,cls)=>canFileMod(r)&&!noModBtn?(canDirectMod()?`<button type="button" class="${cls}" data-row-act="modify-direct" data-id="${esc(idKey(r))}" title="直接記錄進修改紀錄（不寄信）">新增修改</button>`:`<button type="button" class="${cls}" data-row-act="modify" data-id="${esc(idKey(r))}" title="填寫修改需求（會記錄進修改紀錄並寄信給設計師）">填寫修改</button>`):'';
    const canListEditRow=r=>acc('request.status',hasDesignerRole())&&isEditableYear(r);
    function canViewCustomerCases(name){
      if(!loggedIn()||isAdminAcct())return true;
      const row=customerRow(name),list=row?parseList(row['部門組別']):[],visible=list.length?list:['企劃部','設計部'];
      const account=selfAccount(),dept=String(sessionDept()||'').trim(),group=String(sessionRawGroup()||sessionValue('designRequestEditorGroup')||'').trim();
      const designDept=visible.includes('設計部')&&(dept==='設計部'||['平面','影音'].includes(normGroup(group)));
      return designDept||(Boolean(account)&&visible.some(v=>canonAcc(v)===account))||(Boolean(dept)&&visible.includes(dept))||(Boolean(group)&&visible.includes(group));
    }
    function detailOptionsFor(row){
      const type=String(row['設計種類']||row['設計類型']||'').trim(),stage=String(row['階段']||'').trim();
      return [...new Set(state.weights.filter(r=>String(r['設計種類']||'').trim()===type&&String(r['階段']||'').trim()===stage&&String(r['狀態']||'').trim()!=='下架').map(r=>String(r['項目細節']||'').trim()).filter(Boolean))];
    }
    /* 項目細節各自的數量（「項目數量」欄，JSON）：沒填的項目沿用案件總數量 */
    function detailQtyOf(row){let o={};try{o=JSON.parse(String(row['項目數量']||'{}'))}catch(e){}return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}
    function detailChipText(row,name){const items=String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(x=>x&&x!=='急件'),m=detailQtyOf(row),q=m[name];return items.length<2||!items.every(x=>m[x]!==undefined)||q===undefined?name:name+'×'+q}
    function detailPickHtml(opts,chosen,row,wrapCls){
      return opts.map(o=>'<label class="option dq-opt '+(wrapCls||'')+'"><input type="checkbox" value="'+esc(o)+'"'+(chosen.has(o)?' checked':'')+'><span class="dq-name">'+esc(o)+'</span>'+(o==='急件'?'':'<span class="dq-qty"><select class="dq-input" data-dq="'+esc(o)+'" aria-label="'+esc(o)+' 件數"></select><small>件</small></span>')+'</label>').join('')+'<label class="dq-all-wrap" hidden><input type="checkbox" class="dq-all"><span>每個項目都做了全部 '+esc(row['數量']||'')+' 件（同一批件數重複施作，例如前置設計＋輸出完稿各做 '+esc(row['數量']||'')+' 件；分數＝件數×各項權重加總）</span></label>';
    }
    /* 數量下拉：只勾 1 項＝全部件數（鎖定）；勾 2 項以上＝各項件數加總必須等於案件總數量，改一項其他項自動補齊 */
    function dqCheckedItems(root){return [...root.querySelectorAll('.dq-opt')].filter(l=>l.querySelector('input[type=checkbox]').checked&&l.querySelector('.dq-input'))}
    function dqBalance(vals,pinnedIdx,total){
      const n=vals.length;vals=vals.map(v=>Math.max(1,Math.round(v)||1));
      let diff=total-vals.reduce((a,b)=>a+b,0);
      const order=[...Array(n).keys()].filter(i=>i!==pinnedIdx);if(!order.length)return vals;
      for(let k=0;diff!==0&&k<10000;k++){
        const i=diff>0?order[k%order.length]:order[order.length-1-(k%order.length)];
        if(diff>0){vals[i]++;diff--}else if(vals[i]>1){vals[i]--;diff++}else if(order.every(j=>vals[j]<=1))break;
      }
      return vals;
    }
    function dqRender(root,total,vals){
      const items=dqCheckedItems(root),k=items.length,max=Math.max(1,total-(k-1)),tg=root.querySelector('.dq-all'),allMode=Boolean(tg&&tg.checked&&k>=2);
      const wrap=root.querySelector('.dq-all-wrap');if(wrap)wrap.hidden=k<2;
      root.querySelectorAll('.dq-opt').forEach(l=>{const sel=l.querySelector('.dq-input');if(!sel)return;
        const idx=items.indexOf(l);
        if(idx<0){sel.innerHTML='<option value="">-</option>';sel.disabled=false;sel.value='';return}
        const full=k===1||allMode,lim=full?total:max,v=full?total:vals[idx];
        sel.innerHTML=Array.from({length:lim},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('');
        sel.value=String(v);sel.disabled=full;
      });
    }
    function dqInit(root,row){
      const total=Number(row['數量'])||0;root._dqTotal=total;
      if(total<1){root.querySelectorAll('.dq-qty').forEach(x=>x.style.display='none');return}
      const items=dqCheckedItems(root),k=items.length,saved=detailQtyOf(row);
      let vals;const tg=root.querySelector('.dq-all');
      if(k>=2){
        const ok=items.every(l=>saved[l.querySelector('input').value]!==undefined);
        if(tg)tg.checked=!ok;
        vals=ok?items.map(l=>Number(saved[l.querySelector('input').value])):items.map((_,i)=>Math.floor(total/k)+(i<total%k?1:0));
        vals=dqBalance(vals,-1,total);
      }else vals=[total];
      dqRender(root,total,vals);
    }
    function dqOnChange(root,changed){
      const total=root._dqTotal||0;if(total<1)return;
      const items=dqCheckedItems(root),k=items.length;
      const tg=root.querySelector('.dq-all');if(tg&&k<2)tg.checked=false;
      if(tg&&changed&&changed.classList&&changed.classList.contains('dq-all')&&!tg.checked&&k>=2){dqRender(root,total,dqBalance(items.map((_,i)=>Math.floor(total/k)+(i<total%k?1:0)),-1,total));return}
      if(tg&&tg.checked&&k>=2){dqRender(root,total,items.map(()=>total));return}
      const prev=items.map(l=>Number(l.querySelector('.dq-input').value)||0);
      let vals,pin=-1;
      if(k<2)vals=[total];
      else{
        if(changed&&changed.matches('.dq-input'))pin=items.indexOf(changed.closest('.dq-opt'));
        const fresh=pin<0&&(prev.some(v=>!v)||items.some(l=>l.querySelector('.dq-input').disabled));
        if(fresh)vals=dqBalance(items.map((_,i)=>Math.floor(total/k)+(i<total%k?1:0)),-1,total);
        else{
          vals=prev.map((v,i)=>v||(Math.floor(total/k)));
          if(pin>=0)vals[pin]=Math.min(Math.max(1,vals[pin]),total-(k-1));
          vals=dqBalance(vals,pin,total);
        }
      }
      dqRender(root,total,vals);
    }
    function readDetailPick(root,row){
      const names=[],qty={};let k=0;
      root.querySelectorAll('.dq-opt').forEach(l=>{const c=l.querySelector('input[type=checkbox]');if(!c||!c.checked)return;names.push(c.value);const q=l.querySelector('.dq-input');if(q){k++;qty[c.value]=Number(q.value)||0}});
      const tg=root.querySelector('.dq-all');
      return {details:names.join(', '),detailQty:(k>=2&&!(tg&&tg.checked)&&Object.values(qty).every(v=>v>0))?JSON.stringify(qty):''};
    }
    /* 點沒勾選的項目旁邊的件數下拉：自動勾選該項目，並直接展開下拉（整個膠囊都是按鈕範圍） */
    document.addEventListener('mousedown',e=>{
      const q=e.target.closest&&e.target.closest('.dq-qty');if(!q)return;
      const l=q.closest('.dq-opt'),c=l&&l.querySelector('input[type=checkbox]');if(!c||c.checked)return;
      if(!l.closest('#cellPop,#dmList'))return;
      e.preventDefault();c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));
      const sel=l.querySelector('select');setTimeout(()=>{if(!sel||sel.disabled)return;sel.focus();try{sel.showPicker()}catch(err){}},0);
    });
    document.addEventListener('change',e=>{const c=e.target;if(!c||!c.matches)return;
      if(c.matches('.dq-opt input[type=checkbox], .dq-opt select.dq-input, .dq-all')){const root=c.closest('#cellPop,#dmList');if(root)dqOnChange(root,c)}});
    /* 右上角的 Google 信箱／行事曆小圖示：新開分頁；有登入就帶 authuser 直接開對應帳號 */
    function googleLinksHtml(withAi){
      const acct=String(selfAccount()||'').trim(),au=/@/.test(acct)?'?authuser='+encodeURIComponent(acct):'';
      return '<span class="g-links"><a class="g-link" href="https://mail.google.com/mail/'+au+'" target="_blank" rel="noopener" title="開啟 Gmail" aria-label="開啟 Gmail"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></a><a class="g-link" href="https://calendar.google.com/calendar/'+(au?'u/0/r'+au:'')+'" target="_blank" rel="noopener" title="開啟 Google 行事曆" aria-label="開啟 Google 行事曆"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg></a>'+(withAi?'<a class="g-link" href="https://chatgpt.com" target="_blank" rel="noopener" title="前往 ChatGPT" aria-label="前往 ChatGPT"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 10h8M8 13h5"/></svg></a><a class="g-link" href="https://www.magnific.com/app" target="_blank" rel="noopener" title="前往 Magnific" aria-label="前往 Magnific"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/><path d="M19 3v4M17 5h4"/></svg></a>':'')+'</span>';
    }
    function renderProjects(){
      const stage=$('stage');
      if(!state.loaded){stage.innerHTML=`<div class="latest-grid">${'<div class="skeleton"></div>'.repeat(6)}</div>`;return}
      state.dragOn=isDesignerSession();
      const rows=allRows().filter(matches).filter(passFilters).filter(r=>!gridStatusHide().has(String(r['狀態']||'').trim())),n=filterCount();
      const tabInfo=[];
      const cols=orderedColumns().filter(c=>state.layout==='list'||!gridStatusHide().has(c.status)).map(column=>{
        const list=rows.filter(r=>String(r['狀態']||'').trim()===column.status).sort((a,b)=>{if(column.status==='過稿中'){const P=v=>{const m=String(v||'').match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);return m?Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)):NaN},t=r=>{let v=NaN;for(const m of (state.mods.get(idKey(r))||[]))for(const f of ['建立日期','圖片更新時間']){const w=P(m[f]);if(!Number.isNaN(w)&&(Number.isNaN(v)||w>v))v=w}if(Number.isNaN(v))v=P(r['繳交時間']);return Number.isNaN(v)?-Infinity:v},x=t(a),y=t(b);return x===y?byNewest(a,b):x>y?-1:1}/* 過稿中：依「最近一次修改」的時間（修改紀錄的建立／圖片更新時間，沒有紀錄才用繳交時間），最新的在最上面 */
if(['已完成','暫停中'].includes(column.status))return byNewest(a,b);const e=r=>{const v=parseDay(r['結束日期']);return Number.isNaN(v)?Infinity:v},x=e(a),y=e(b);return x===y?byNewest(a,b):x<y?-1:1});
        const limit=(state.query||n)?list.length:state.limits[column.key],visible=list.slice(0,limit);
        tabInfo.push({status:column.status,title:column.title,color:column.color,count:list.length});
        return `<section class="column" data-status="${column.status}" aria-label="${column.title}">
          <div class="column-head"${state.dragOn&&state.layout!=='list'?' draggable="true" title="拖曳可調整欄位順序"':''}><span class="column-dot" style="background:${column.color}"></span><span class="column-title">${column.title}</span><span class="column-count">${list.length} 筆</span></div>
          <div class="column-bar" style="background:${column.color}"></div>
          <div class="cards">${visible.length?visible.map(r=>cardHtml(r,true)).join(''):`<div class="empty">${state.query||n?'沒有符合的案件':'目前沒有案件'}</div>`}</div>
          ${list.length>visible.length?`<button type="button" class="more-btn" data-more="${column.key}">顯示更多（還有 ${list.length-visible.length} 筆）</button>`:''}
        </section>`;
      }).join('');
      if(!tabInfo.some(t=>t.status===state.mCol))state.mCol=(tabInfo.find(t=>t.count)||tabInfo[0]||{}).status||'';
      const mTabs=state.layout==='list'||!tabInfo.length?'':`<div class="m-col-tabs" role="tablist">${tabInfo.map(t=>`<button type="button" role="tab" class="m-col-tab${t.status===state.mCol?' on':''}" data-m-col="${esc(t.status)}" aria-selected="${t.status===state.mCol}"><i style="background:${t.color}"></i>${esc(t.title)}<b>${t.count}</b></button>`).join('')}</div>`;
      const hadFocus=document.activeElement?.id==='boardSearch';
      stage.innerHTML=`<div class="section-head"><div><h2>專案列表</h2></div><div class="section-tools">
          ${googleLinksHtml(true)}
          <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input id="boardSearch" type="search" placeholder="搜尋編號、客戶、專案、負責人" value="${esc(state.query)}" aria-label="搜尋案件"></label>
          ${layoutGroupHtml()}
          <div class="filter-wrap"><button type="button" class="tool-btn${n?' on':''}" data-filter-toggle aria-expanded="${state.filterOpen}"><svg viewBox="0 0 24 24"><path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8z"/></svg>篩選${n?`（${n}）`:''}</button>${state.filterOpen?filterPopHtml():''}</div>
          
          <span class="board-sync">${esc(state.syncText)}</span></div></div>
        ${state.layout==='list'?'':`<p class="drag-note">${state.dragOn?'把卡牌拖到其他欄就能改狀態；拖到「執行中」會讓你選擇項目細節。':'只有設計師登入後才能拖移卡牌改狀態；點卡牌可查看詳情。'}</p>`}
        ${mTabs}${state.layout==='list'?plistHtml(rows):`<div class="board five bc${state.boardCols}" data-mcol="${esc(state.mCol||'')}">${cols||'<div class="empty" style="grid-column:1/-1">已隱藏所有狀態欄位，請從右上角的欄位按鈕勾選要顯示的欄位。</div>'}</div>`}`;
      if(hadFocus){const input=$('boardSearch');input.focus();input.setSelectionRange(input.value.length,input.value.length)}
      applyMCol();playCardEnter();setTimeout(setupFlipReveal,380);setTimeout(setupListReveal,160);
    }
    /** 欄內卡牌的捲動進場：離開視窗的卡牌先沉到原來的那一側（往下捲＝上方卡牌留在上面、往回捲＝下方留在下面），
     *  再次靠近時由那一側滑回來（快進慢收，同時進來的依序延遲）。每欄一個 observer，重畫看板時重建。 */
    const flipObs=[];
    function setupFlipReveal(){
      flipObs.splice(0).forEach(o=>o.disconnect());
      if(state.view!=='projects'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
      document.querySelectorAll('.board.five .cards').forEach(g=>{
        const cards=[...g.querySelectorAll(':scope > div.card')];if(cards.length<2)return;
        const obs=new IntersectionObserver(es=>{
          let n=0;
          for(const e of es){
            const c=e.target;
            if(e.isIntersecting){
              if(!c.classList.contains('flip-wait'))continue;
              c.style.transitionDelay=(n++*80)+'ms';c.classList.add('flip-in');
              clearTimeout(c._fl);c._fl=setTimeout(()=>{c.classList.remove('flip-wait','flip-in','from-top');c.style.transitionDelay=''},1100+n*80);
            }else{
              const root=e.rootBounds;if(!root)continue;
              clearTimeout(c._fl);c.style.transitionDelay='';
              c.classList.remove('flip-in');
              c.classList.toggle('from-top',e.boundingClientRect.top<root.top);
              c.classList.add('flip-wait');
            }
          }
        },{root:g,rootMargin:'-36px 0px -70px 0px',threshold:0});
        cards.forEach(c=>obs.observe(c));
        flipObs.push(obs);
      });
    }
    /** 進入專案頁的卡牌進場：由上到下、由左到右依序淡入上浮，帶一道淡淡的掃光；只在「從別頁進來」播一次，篩選、拖移、背景更新不會重播。 */
    function playCardEnter(){
      if(!state.cardEnter||state.view!=='projects')return;
      const board=document.querySelector('.board.five');if(!board)return;
      state.cardEnter=false;
      if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      let i=0;board.querySelectorAll('.cards').forEach((col)=>col.querySelectorAll('.card').forEach((c,j)=>{c.style.setProperty('--ci',String(Math.min(j*4+i,18)))}),i++);
      board.classList.add('is-entering');setTimeout(()=>board.classList.remove('is-entering'),1700);
    }
    /** 首頁最新案件（卡牌網格）：進頁依序滑入；捲動時離開視窗的卡牌沉回原側、靠近再滑回來（跟專案頁同一套）。 */
    const homeObs=[];
    function setupHomeReveal(){
      homeObs.splice(0).forEach(o=>o.disconnect());
      if(state.view!=='board'||state.layout==='list')return;
      const grid=document.querySelector('.latest-grid');if(!grid||grid.querySelector('.skeleton'))return;
      if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const cards=[...grid.querySelectorAll(':scope > div.card')];if(!cards.length)return;
      if(state.cardEnter){state.cardEnter=false;cards.slice(0,12).forEach((c,i)=>c.style.setProperty('--ci',String(i)));grid.classList.add('is-entering');setTimeout(()=>grid.classList.remove('is-entering'),1700)}
      const obs=new IntersectionObserver(es=>{
        let n=0;
        for(const e of es){
          const c=e.target;
          if(e.isIntersecting){
            if(!c.classList.contains('flip-wait'))continue;
            /* 同一排的卡牌一張接一張出現（每張晚 150ms）：往下捲 1、2、3，往上捲 3、2、1 */
            const top0=c.offsetTop,mates=cards.filter(x=>x.offsetTop===top0),col=mates.indexOf(c),order=c.classList.contains('from-top')?mates.length-1-col:col,dl=order*150; /* 往下捲 1、2、3；往上捲（從上方進來）倒過來 3、2、1 */
            c.style.transitionDelay=dl+'ms';c.classList.add('flip-in');
            clearTimeout(c._fl);c._fl=setTimeout(()=>{c.classList.remove('flip-wait','flip-in','from-top');c.style.transitionDelay=''},1200+dl);
          }else{
            const rb=e.rootBounds||{top:0};
            clearTimeout(c._fl);c.style.transitionDelay='';c.classList.remove('flip-in');
            c.classList.toggle('from-top',e.boundingClientRect.top<rb.top);c.classList.add('flip-wait');
          }
        }
      },{root:null,rootMargin:'-20px 0px -60px 0px',threshold:0});
      cards.forEach(c=>obs.observe(c));homeObs.push(obs);
    }
    /** 列表（表格）模式的同一套動態：進頁時前幾列依序滑入；往下捲，離開視窗的列沉回原來那一側，靠近時由該側滑回來（由小到大、快進慢收）。 */
    const listObs=[];
    function setupListReveal(){
      listObs.splice(0).forEach(o=>o.disconnect());
      if(!(state.view==='projects'||state.view==='board')||state.layout!=='list')return;
      const table=document.querySelector('.list-table');if(!table)return;
      if($('caseSplit')){state.cardEnter=false;return} /* 有時間軸時不做列的進出場動畫：只有表格會位移，跟右側時間軸錯開、捲動時一直跳 */
      if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const rows=[...table.querySelectorAll('tbody > tr')];if(!rows.length)return;
      if(state.cardEnter){state.cardEnter=false;rows.slice(0,16).forEach((r,i)=>r.style.setProperty('--ri',String(i)));table.classList.add('is-entering');setTimeout(()=>table.classList.remove('is-entering'),1500)}
      const wrap=$('listWrap'),root=wrap&&wrap.clientHeight<innerHeight-100&&wrap.scrollHeight>wrap.clientHeight+40?wrap:null; /* 列表自己有捲軸才用它當 root，否則跟著頁面捲 */
      const obs=new IntersectionObserver(es=>{
        let n=0;
        for(const e of es){
          const r=e.target;
          if(e.isIntersecting){
            if(!r.classList.contains('lr-wait'))continue;
            r.style.transitionDelay=(n++*45)+'ms';r.classList.add('lr-in');
            clearTimeout(r._fl);r._fl=setTimeout(()=>{r.classList.remove('lr-wait','lr-in','from-top');r.style.transitionDelay=''},1000+n*45);
          }else{
            const rb=e.rootBounds||{top:0};
            clearTimeout(r._fl);r.style.transitionDelay='';r.classList.remove('lr-in');
            r.classList.toggle('from-top',e.boundingClientRect.top<rb.top);
            r.classList.add('lr-wait');
          }
        }
      },{root,rootMargin:'-40px 0px -30px 0px',threshold:0});
      rows.forEach(r=>obs.observe(r));listObs.push(obs);
    }
    function plistHtml(rows){const all=sortedLatest(rows),shown=all.slice(0,state.plistLimit);return shown.length?listTableHtml(shown)+(all.length>shown.length?`<button type="button" class="more-btn" data-more="plist">顯示更多（還有 ${all.length-shown.length} 筆）</button>`:''):'<div class="empty">沒有符合的案件</div>'}
    async function applyMove(id,status,details,detailQty){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      const payload={id,status},headers=['案件狀態'];
      if(details!==undefined){payload.details=details;payload.detailQty=detailQty||'';headers.push('項目細節','項目數量','加權')}
      const old={'狀態':row['狀態'],'項目細節':row['項目細節'],'項目數量':row['項目數量']};
      const local={'狀態':status};if(details!==undefined){local['項目細節']=details;local['項目數量']=detailQty||''}
      applyLocalEdit(id,local);refreshView();
      try{await api('update',{id,row:payload,forceHeaders:headers,writeHeaders:headers});toast(`案件 ${caseNo(id)} 已改為「${ST[status]?.label||status}」`)}
      catch(err){applyLocalEdit(id,old);state.edits.delete(id);refreshView();toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再操作':`狀態更新失敗，已還原：${err.message}`,true)}
    }
    function moveCase(id,status){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      const from=String(row['狀態']||'').trim();if(from===status)return;
      if(!isDesignerSession()){toast('只有設計師可以拖移改狀態',true);return}
      if(status==='執行中'){
        const options=detailOptionsFor(row),chosen=new Set(String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(Boolean));
        for(const c of chosen)if(!options.includes(c))options.push(c);
        state.pendingMove={id,status};
        $('dmSub').textContent=`${id}｜${row['專案名稱']||''}（${[row['設計種類']||row['設計類型'],row['階段']].filter(Boolean).join('／')}）：可複選，確認後狀態改為「執行中」。`;
        $('dmList').innerHTML=options.length?detailPickHtml(options,chosen,row,'dm-opt')+'<p class="dq-hint">案件共 '+esc(row['數量']||'')+' 件。只勾一項＝全部；勾兩項以上時用下拉分配各項件數（加總自動維持 '+esc(row['數量']||'')+' 件）；若每個項目都做了全部件數，請勾下方「每個項目都做了全部」。 <a href="tutorial/item-qty.webm" target="_blank" rel="noopener">看教學影片（有聲音）</a></p>':'<div class="empty">這個種類與階段沒有項目細節選項，直接確認即可。</div>';
        dqInit($('dmList'),row);$('detailModal').hidden=false;return;
      }
      applyMove(id,status);
    }
    /* 表頭右側邊線拖曳調整欄寬 */
    (()=>{let r=null;
      document.addEventListener('mousedown',e=>{const h=e.target.closest?.('.col-resize');if(!h||e.button!==0)return;e.preventDefault();e.stopPropagation();ensureCols();const k=h.dataset.resize,col=document.querySelector(`col[data-col-w="${k}"]`);r={k,x:e.clientX,w:col?col.offsetWidth:(COL_WIDTH[k]||120),col,table:h.closest('table')};document.body.classList.add('is-col-resizing')},true);
      document.addEventListener('mousemove',e=>{if(!r)return;const w=Math.max(50,Math.round(r.w+e.clientX-r.x));r.col.style.width=w+'px';state.cols.widths=state.cols.widths||{};state.cols.widths[r.k]=w;r.table.style.width=[...r.table.querySelectorAll('col')].reduce((n,c)=>n+(parseFloat(c.style.width)||0),0)+'px'});
      document.addEventListener('mouseup',()=>{if(!r)return;r=null;document.body.classList.remove('is-col-resizing');saveCols();window.__v5Grabbed=true;setTimeout(()=>{window.__v5Grabbed=false},0)});
    })();
    /* 整張列表可用滑鼠左鍵按住拖拉（橫向捲動列表、縱向捲動頁面） */
    (()=>{let g=null;
      document.addEventListener('mousedown',e=>{if(e.button!==0)return;const wrap=e.target.closest?.('#listWrap');if(!wrap||e.target.closest('th,[data-edit],input,select,button,a,.col-resize'))return;g={wrap,x:e.clientX,y:e.clientY,left:wrap.scrollLeft,top:window.scrollY,moved:false}});
      document.addEventListener('mousemove',e=>{if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.moved&&Math.abs(dx)+Math.abs(dy)<6)return;g.moved=true;g.wrap.classList.add('is-grabbing');g.wrap.scrollLeft=g.left-dx;window.scrollTo(window.scrollX,g.top-dy);e.preventDefault()});
      document.addEventListener('mouseup',()=>{if(!g)return;if(g.moved){window.__v5Grabbed=true;setTimeout(()=>{window.__v5Grabbed=false},0)}g.wrap.classList.remove('is-grabbing');g=null});
    })();
    /* 修改紀錄：設計師在列表點「＋」或修改膠囊，新增下一輪修改紀錄（Worker addModificationRecord） */
    const todayInput=()=>{const p=taipeiParts();return `${p.year}-${p.month}-${p.day}`};
    /** 修改需求信預設的「預計收到日」：下一個上班日（跳過週末與國定假日） */
    function nextWorkdayInput(){let ms=taipeiToday()+DAY;for(let i=0;i<14;i++,ms+=DAY){const wd=new Date(ms).getUTCDay();if(wd!==0&&wd!==6&&!TL_HOLIDAYS.has(ymd(ms).replace(/\//g,'-')))break}return ymd(ms).replace(/\//g,'-')}
    function stripSig(text){const v=String(text||''),m=v.match(/(^|\n)[\s​]*--[\s​]*(\n|$)/);if(!m)return v.trim();const b=v.slice(0,m.index).trim();return b||v.trim()}
    function linkify(text,links){
      const src=String(text||''),c=[];let L=links;if(typeof L==='string'){try{L=JSON.parse(L||'[]')}catch{L=[]}}
      const safe=u=>{try{const p=new URL(String(u||''));return /^https?:$/.test(p.protocol)?p.toString():''}catch{return ''}};
      let from=0;(Array.isArray(L)?L:[]).forEach(l=>{const t=String(l?.text||''),u=safe(l?.url);if(!t||!u)return;let a=src.indexOf(t,from);if(a<0)a=src.indexOf(t);if(a<0)return;c.push({a,b:a+t.length,t,u,p:0});from=a+t.length});
      for(const m of src.matchAll(/https?:\/\/[^\s　-〿！-／：-＠［-｀｛-･]+/g)){let t=m[0];while(t&&/[.,;:!?)\]'"]/.test(t[t.length-1]))t=t.slice(0,-1);const u=safe(t);if(t&&u)c.push({a:m.index,b:m.index+t.length,t,u,p:1})}
      c.sort((x,y)=>x.a-y.a||x.p-y.p);let out='',pos=0;
      for(const k of c){if(k.a<pos)continue;out+=esc(src.slice(pos,k.a))+'<a href="'+esc(k.u)+'" target="_blank" rel="noopener noreferrer">'+esc(k.t)+'</a>';pos=k.b}
      return (out+esc(src.slice(pos))).replace(/\n/g,'<br>');
    }
    const selKey=(n,url)=>n+'::'+url;
    function selItems(){return [...state.selImg].map(k=>{const i=k.indexOf('::');return {round:Number(k.slice(0,i))||0,url:k.slice(i+2)}})}
    function selBarUpdate(){
      const n=state.selImg.size,bar=$('mmSelBar');if(!bar)return;bar.hidden=!n;
      const c=$('mmSelCount');if(c)c.textContent=n?`已選取 ${n} 張`:'';
      const total=document.querySelectorAll('#mmList .rev-sel').length,all=$('mmSelAll');if(all){all.checked=total>0&&n===total;all.indeterminate=n>0&&n<total}
    }
    async function afterImgChange(ids){
      for(const x of ids)await refreshMods(x).catch(()=>{});
      const ml=$('mmList');if(ml&&state.modId)ml.innerHTML=modListHtml(state.modId);selBarUpdate();refreshView();
    }
    async function removeSelectedImages(){
      const id=state.modId,items=selItems();if(!id||!items.length)return;
      if(!await emcUI.confirm(`確定要從系統紀錄移除這 ${items.length} 張設計圖嗎？\n（Google Drive 原始檔案不會被刪除）`,{danger:true,okText:'移除'}))return;if(state.modId!==id||!items.every(it=>state.selImg.has(selKey(it.round,it.url))))return;
      const btn=$('mmSelDel');if(btn)btn.disabled=true;let done=0,failed=0,last='';
      for(const it of items){toast(`刪除圖片中...${done+failed}/${items.length}`);try{await api('removeCaseDesignImage',{caseId:id,round:it.round,url:it.url});state.selImg.delete(selKey(it.round,it.url));done++}catch(err){failed++;last=err.message}}
      toast(failed?`已移除 ${done} 張，${failed} 張失敗：${last}`:`已移除 ${done} 張設計圖`,Boolean(failed));
      await afterImgChange([id]);
    }
    function openMovePicker(){
      const id=state.modId,items=selItems();if(!id||!items.length)return;
      const recs=(state.mods.get(id)||[]).slice().sort((a,b)=>(+a['修改次數']||0)-(+b['修改次數']||0)),src=new Set(items.map(i=>i.round));
      const opts=recs.map(r=>{const n=+r['修改次數']||0,dis=src.size===1&&src.has(n);return `<button type="button" class="option reply-opt" data-mv-round="${n}"${dis?' disabled':''}><span>${esc(roundLabel(n))}</span><small>${dis?'選取的圖片已經在這一輪':`目前 ${imageList(r).length} 張`}</small></button>`}).join('');
      const crossRound=src.size===1?[...src][0]:0;
      state.mvCtx={id,crossRound};
      $('drTitle').textContent=`移動 ${items.length} 張設計圖到`;$('drSub').textContent='只會改變這幾張圖在修改紀錄裡屬於哪一輪，Google Drive 上的原始檔案不會被搬動或刪除。';
      $('drBody').innerHTML=`<div class="option-list reply-list">${opts||'<div class="empty">這個案件目前沒有其他修改輪次</div>'}</div><h4 class="mv-h">移到其他案件（${esc(roundLabel(crossRound))}）</h4><div class="mv-row"><input class="input" id="mvCase" placeholder="輸入案件編號，例如 26090185"><button type="button" class="btn primary" data-mv-case>移動</button></div>`;
      state.drChoice=null;$('drModal').hidden=false;
    }
    async function moveSelectedImages(toRound,toCaseId=''){
      const id=state.modId;if(!id)return;const cross=Boolean(toCaseId)&&String(toCaseId)!==String(id);
      const items=selItems().filter(i=>cross||i.round!==toRound);if(!items.length){toast('選取的圖片已經在這一輪了',true);return}
      const label=cross?`案件 ${toCaseId} 的${roundLabel(toRound)}`:roundLabel(toRound);
      $('drModal').hidden=true;
      if(!await emcUI.confirm(`確定要把這 ${items.length} 張設計圖移到「${label}」的修改紀錄嗎？${cross?'\n（這幾張圖會從原案件的紀錄移除；目標案件沒有初稿時會自動建立，狀態改為「過稿中」）':''}\n（Google Drive 原始檔案不會被搬動或刪除）`))return;if(state.modId!==id||!items.every(it=>state.selImg.has(selKey(it.round,it.url))))return;
      if(state.movingImages){toast('上一次移動還在處理中，請稍候',true);return}
      state.movingImages=true;toast('移動圖片中...');
      try{
        const data=await api('moveCaseDesignImages',{caseId:id,toRound,...(cross?{toCaseId:String(toCaseId).trim()}:{}),images:items});
        items.forEach(it=>state.selImg.delete(selKey(it.round,it.url)));
        const moved=Number(data?.moved)||items.length,skipped=Number(data?.skipped)||0;
        toast(`已把 ${moved} 張設計圖移到${label}${skipped?`（${skipped} 張略過，可能已經在那一輪）`:''}`);
        await afterImgChange(cross?[id,String(toCaseId).trim()]:[id]);
        if(cross)loadDatabase(true,true).catch(()=>{});
      }catch(err){toast(`移動圖片失敗：${err.message}`,true)}
      finally{state.movingImages=false}
    }
    /* 修改紀錄的新增／刪除／補圖／刪圖：設計師與管理者（含 Machi）都可以 */
    const canModEdit=()=>loggedIn()&&(isDesignerSession()||isAdminUser()||isMachiUser());
    function modListHtml(id){
      const mods=(state.mods.get(id)||[]).slice().sort((a,b)=>(+b['修改次數']||0)-(+a['修改次數']||0));
      const canImg=canModEdit()&&mods.some(m=>imageList(m).length);
      const bar=canImg?`<div class="mm-selbar" id="mmSelBar"${state.selImg.size?'':' hidden'}><label class="mm-selall"><input type="checkbox" id="mmSelAll"><span>全選</span></label><span id="mmSelCount"></span><button type="button" class="btn" id="mmSelMove" data-sel="move">移動到…</button><button type="button" class="btn mm-seldel" id="mmSelDel" data-sel="delete">刪除已選取</button></div>`:'';
      return bar+(mods.length?mods.map(m=>{const n=+m['修改次數']||0,done=Boolean(String(m['確認修正日']||'').trim()),cb=(n>0&&isDesignerSession()&&acc('modification.confirm',true))?`<button type="button" class="rev-confirm${done?' is-done':''}" data-rev-confirm="${n}" title="${done?'取消確認修正日':'確認修正完成'}" aria-label="${done?'取消確認修正':'確認修正完成'}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.2 8.2 3 3L12.8 4.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:'';const ab=canModEdit()?`<button type="button" class="rev-addimg" data-rev-addimg="${n}" title="手動補上這一輪的設計圖">＋ 補圖</button>`:'',dl=canModEdit()?`<button type="button" class="rev-del" data-rev-del="${n}" title="刪除這一輪修改紀錄" aria-label="刪除這一輪修改紀錄"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8M7 7v3.5M9 7v3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>`:'';return `<div class="rev"><div class="rev-head"><span class="lt-rev${n===0?' is-draft':''}">${n===0?'初稿':`${n<=10?NUM_ZH[n]:n}修`}</span><span class="rev-meta${done?' is-ok':''}">${m['修改日期']&&n>0?'預計收到 ':''}${esc(m['修改日期']||'')}${m['修改人']?`｜${esc(m['修改人'])}（填寫）`:''}</span>${m['確認修正日']&&n>0?`<span class="rev-confirmed" title="設計師確認這一輪已修正完成">✓ 設計師已確認修正 ${esc(m['確認修正日'])}</span>`:''}${ab}${cb}${dl}</div><div class="rev-text">${linkify(stripSig(m['修改內容']||''),m['修改內容連結'])}</div>${(()=>{const imgs=shownImages(m);return imgs.length?`<div class="thumbs">${imgs.slice(0,60).map(i=>{const a=`<a class="design-image-preview-link${i.unsent?' is-unsent':''}" href="${esc(i.url)}" target="_blank" rel="noopener noreferrer" title="${esc(i.fileName||'設計圖')}${i.unsent?'（尚未發信，14 天內沒寄出會自動清除）':''}｜停留可放大預覽，點擊開啟原圖" data-design-image-hover-preview data-preview-label="${esc(i.fileName||'設計圖')}"><img src="${esc(thumbUrl(i.url))}" alt="${esc(i.fileName||'設計圖')}" loading="lazy" referrerpolicy="no-referrer"><span class="design-image-expand-icon" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M6 3H3v3M10 3h3v3M6 13H3v-3M10 13h3v-3"/></svg></span></a>`;if(!canImg)return a;const key=selKey(n,i.url);return `<span class="tw"><input type="checkbox" class="rev-sel" data-sel-key="${esc(key)}"${state.selImg.has(key)?' checked':''} aria-label="選取這張圖片">${a}</span>`}).join('')}</div>`:''})()}</div>`}).join(''):'<div class="empty">還沒有修改紀錄</div>');
    }
    function openModModal(id){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      if(state.modId!==id)state.selImg.clear();state.modId=id;const mods=(state.mods.get(id)||[]).slice().sort((a,b)=>(+b['修改次數']||0)-(+a['修改次數']||0));
      $('mmSub').textContent=`${id}｜${row['專案名稱']||''}`;
      $('mmList').innerHTML=modListHtml(id);
      const f=$('mmForm');const kept=modDrafts.get(id);f.elements.modifyDate.value=kept?kept.date:todayInput();f.elements.content.value=kept?kept.content:'';f.hidden=true;$('mmToggle').hidden=!(canModEdit()&&acc('modification.create',true)&&(()=>{const r0=allRows().find(r=>idKey(r)===id);return r0?canEditRow(r0):true})());$('modModal').hidden=false;
    }
    function closeModModal(){$('modModal').hidden=true;state.modId=''}
    /* 背景存檔失敗時保留打過的內容，重開同一件案件會帶回來 */
    const modDrafts=new Map();
    async function submitMod(){
      const id=state.modId,f=$('mmForm'),row=allRows().find(r=>idKey(r)===id);if(!id||!row)return;
      const date=f.elements.modifyDate.value,content=f.elements.content.value.trim();if(!date||!content){toast('請填寫預計收到日與修改內容',true);return}
      if(!loggedIn()){toast('請先登入',true);return}
      const btn=$('mmSubmit');btn.disabled=true;btn.textContent='寫入中…';
      try{
        const modifier=session().name||session().user,data=await api('addModificationRecord',{record:{caseId:id,modifyDate:date,content,modifier,targetImages:[]}});
        const count=Number(data.count)||((state.mods.get(id)||[]).reduce((n,m)=>Math.max(n,+m['修改次數']||0),0)+1);
        if(!data.deduplicated){const list=state.mods.get(id)||[];list.push({'案件編號':id,'修改次數':String(count),'修改日期':date,'修改內容':content,'修改人':data.record?.['修改人']||modifier});state.mods.set(id,list);applyLocalEdit(id,{'修改次數':String(count)})}
        if(data.statusChanged&&data.status)applyLocalEdit(id,{'狀態':data.status});
        modDrafts.delete(id);if(state.modId===id)closeModModal();refreshView();toast(`已新增 ${caseNo(id)} 第 ${count} 輪修改紀錄`);
      }catch(err){modDrafts.set(id,{date,content});toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再操作':`新增失敗：${err.message}`,true)}
      btn.disabled=false;btn.textContent='新增修改紀錄';
    }
    function closeDetailModal(){$('detailModal').hidden=true;state.pendingMove=null}
    document.addEventListener('dragstart',e=>{const th=e.target.closest?.('th[data-col]');if(th){state.colDrag=th.dataset.col;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',th.dataset.col)}catch(err){}th.classList.add('col-dragging');return}const c=e.target.closest?.('.card[draggable="true"]');if(!c)return;state.drag=c.dataset.case;c.classList.add('dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',state.drag)}catch(err){}});
    document.addEventListener('dragend',e=>{if(state.colDrag){state.colDrag='';document.querySelectorAll('th.col-dragging,th.col-over').forEach(x=>x.classList.remove('col-dragging','col-over'))}e.target.closest?.('.card')?.classList.remove('dragging');document.querySelectorAll('.column.drop-ok').forEach(c=>c.classList.remove('drop-ok'));state.drag=null});
    document.addEventListener('dragover',e=>{const th=e.target.closest?.('th[data-col]');if(th&&state.colDrag){e.preventDefault();document.querySelectorAll('th.col-over').forEach(x=>{if(x!==th)x.classList.remove('col-over')});th.classList.add('col-over');return}const col=e.target.closest?.('.column[data-status]');if(col&&state.drag){e.preventDefault();document.querySelectorAll('.column.drop-ok').forEach(c=>{if(c!==col)c.classList.remove('drop-ok')});col.classList.add('drop-ok')}});
    document.addEventListener('drop',e=>{const th=e.target.closest?.('th[data-col]');if(th&&state.colDrag){e.preventDefault();const from=state.colDrag,to=th.dataset.col;state.colDrag='';if(from!==to){const order=state.cols.order.filter(k=>k!==from);order.splice(order.indexOf(to)+(state.cols.order.indexOf(from)<state.cols.order.indexOf(to)?1:0),0,from);state.cols.order=order;saveCols();rerenderList()}return}const col=e.target.closest?.('.column[data-status]');if(!col||!state.drag)return;e.preventDefault();col.classList.remove('drop-ok');const id=state.drag;state.drag=null;moveCase(id,col.dataset.status)});

    /* ---------- 日期區間選擇（旅遊網站式）：主表單、批次每一筆、編輯各自一個 ---------- */
    const WEEK=['日','一','二','三','四','五','六'];
    const cal={open:false,key:'',anchor:0,start:NaN,end:NaN,picking:false,hover:NaN};
    function rowOf(key){const f=state.form;if(key==='main')return f;if(key==='edit')return state.editRow;return f?f.extra[+key]:null}
    const rowEl=key=>document.querySelector(`[data-row="${key}"]`);
    function monthHtml(offset){
      const base=new Date(cal.anchor),date=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+offset,1)),today=taipeiToday();
      const rangeEnd=!Number.isNaN(cal.end)?cal.end:(cal.picking&&!Number.isNaN(cal.hover)&&cal.hover>=cal.start?cal.hover:NaN);
      const y=date.getUTCFullYear(),m=date.getUTCMonth(),lead=date.getUTCDay(),days=new Date(Date.UTC(y,m+1,0)).getUTCDate(),cells=[];
      for(let i=0;i<lead;i++)cells.push('<span class="cal-day out"></span>');
      for(let d=1;d<=days;d++){
        const ms=Date.UTC(y,m,d),cls=['cal-day'];
        if(ms<today)cls.push('past');if(ms===today)cls.push('today');
        const wd=new Date(ms).getUTCDay(),hn=TL_HOLIDAYS.get(ymd(ms).replace(/\//g,'-'));
        if(hn)cls.push('hol');else if(wd===0||wd===6)cls.push('wkend');
        if(ms===cal.start)cls.push('range-start');if(!Number.isNaN(rangeEnd)&&ms===rangeEnd)cls.push('range-end');
        if(!Number.isNaN(cal.start)&&!Number.isNaN(rangeEnd)&&ms>cal.start&&ms<rangeEnd)cls.push('in-range');
        cells.push(`<button type="button" class="${cls.join(' ')}" data-day="${ms}" aria-label="${ymd(ms)}${hn?' '+hn:(wd===0||wd===6?' 週末':'')}"${hn?` title="${esc(hn)}"`:''}><span>${d}</span>${hn?`<i class="cal-hn">${esc(hn.replace(/補假|連假/,'').slice(0,3))}</i>`:''}</button>`);
      }
      return `<div class="cal-month"><div class="cal-head"><button type="button" class="cal-nav${offset===0?' show':''}" data-cal-nav="-1" aria-label="上個月">‹</button><span>${y} 年 ${m+1} 月</span><button type="button" class="cal-nav${offset===1?' show':''}" data-cal-nav="1" aria-label="下個月">›</button></div><div class="cal-week">${WEEK.map(w=>`<span>${w}</span>`).join('')}</div><div class="cal-days">${cells.join('')}</div></div>`;
    }
    const rangeAll=(s,e)=>(Number.isNaN(s)||Number.isNaN(e))?0:Math.round((e-s)/DAY)+1;
    const rangeDays=(s,e)=>{if(Number.isNaN(s)||Number.isNaN(e))return 0;let n=0;for(let ms=s;ms<=e;ms+=DAY){const wd=new Date(ms).getUTCDay();if(wd!==0&&wd!==6&&!TL_HOLIDAYS.has(ymd(ms).replace(/\//g,'-')))n++}return n};
    const rangeNote=(s,e)=>{const a=rangeAll(s,e),w=rangeDays(s,e);return a&&a!==w?`${w} 個工作天，已扣 ${a-w} 天假日`:`${w} 天`};
    function renderCal(){
      const pop=rowEl(cal.key)?.querySelector('[data-cal-pop]');if(!pop)return;
      const summary=Number.isNaN(cal.start)?'選擇開始與結束日期':Number.isNaN(cal.end)?`${ymd(cal.start)} → 選擇結束日期`:`${ymd(cal.start)} → ${ymd(cal.end)}（${rangeNote(cal.start,cal.end)}）`;
      pop.innerHTML=`<div class="cal-months">${monthHtml(0)}${monthHtml(1)}</div><div class="cal-legend"><span class="cal-lg wk">週末</span><span class="cal-lg hd">國定假日／補假</span></div><div class="cal-foot"><span class="cal-summary">${esc(summary)}</span><span><button type="button" class="btn" data-cal-clear>清除</button> <button type="button" class="btn primary" data-cal-done>完成</button></span></div>`;
    }
    function updateRangeButtons(){
      document.querySelectorAll('[data-row]').forEach(el=>{
        const r=rowOf(el.dataset.row),text=el.querySelector('[data-range-text]'),days=el.querySelector('[data-range-days]');if(!r||!text)return;
        text.textContent=Number.isNaN(r.start)?'選擇開始與結束日期':`${ymd(r.start)} → ${Number.isNaN(r.end)?'選擇結束日期':ymd(r.end)}`;
        days.textContent=rangeAll(r.start,r.end)?`共 ${rangeNote(r.start,r.end)}`:'';
      });
    }
    function openCal(key){
      closeCal();const r=rowOf(key);if(!r)return;
      cal.open=true;cal.key=key;cal.start=r.start;cal.end=r.end;cal.picking=false;cal.hover=NaN;
      const d=new Date(Number.isNaN(r.start)?taipeiToday():r.start);cal.anchor=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
      const el=rowEl(key);el.querySelector('[data-cal-pop]').hidden=false;el.querySelector('[data-range-btn]').setAttribute('aria-expanded','true');renderCal();
    }
    function closeCal(){cal.open=false;document.querySelectorAll('[data-cal-pop]').forEach(p=>{p.hidden=true});document.querySelectorAll('[data-range-btn]').forEach(b=>b.setAttribute('aria-expanded','false'))}
    function pickDay(ms){
      if(!cal.picking||Number.isNaN(cal.start)||ms<cal.start){cal.start=ms;cal.end=NaN;cal.picking=true}else{cal.end=ms;cal.picking=false}
      const r=rowOf(cal.key);r.start=cal.start;r.end=cal.end;updateRangeButtons();renderCal();
      if(!cal.picking&&!Number.isNaN(cal.end))setTimeout(closeCal,180);
    }

    /* ---------- 案件欄位（主表單、批次每一筆、編輯共用同一組欄位，跟現行系統一致） ---------- */
    const SUPP_GROUPS=[['brief','設計簡報'],['asset','客戶素材'],['reference','參考範例'],['other','其他']];
    const SUPP_KEYS=['briefNote','briefUrl','assetNote','assetUrl','referenceNote','referenceUrl','otherNote','otherUrl'];
    const blankSupp=()=>Object.fromEntries(SUPP_KEYS.map(k=>[k,'']));
    const clientNames=()=>sortCustomers(state.customers).map(r=>String(r['客戶別']||'').trim()).filter(Boolean);
    const defaultStage=type=>stagesFor(type).includes('新製')?'新製':'';
    /* 專案負責人：管理者與設計部人員可自行填寫，其他人固定為登入者本人 */
    const ownerSelf=()=>{const s=session();return s.name||s.user||''};
    const ownerLocked=()=>loggedIn()&&!isAdminUser()&&!isMachiUser()&&!(SET_LOCKED_DEPT.test(sessionDept())||isDesignerSession());
    function newRow(o={}){const start=defaultStart(),types=designTypes(),type=(!o.newProj&&typeOfDesigner(o.designer))||o.type||(types.includes('平面')?'平面':types[0]);return {client:'',project:'',owner:'',qty:'1',dueTime:'',designer:'',start,end:start,platforms:[],supp:blankSupp(),designerTouched:false,sub:'',subReason:'',rot:'',newProj:false,stage:newStage(type,Boolean(o.newProj)),...o,type}}
    const copyRow=r=>({...r,platforms:[...r.platforms],supp:{...r.supp}});
    /** 批次新增下一筆：沿用上一筆的所有欄位值（含專案名稱、客戶別、負責人、設計種類、階段、數量、日期、設計負責人、
     * 使用平台、補充資料）；替代設計師與原因每一筆各自決定，不沿用。 */
    const inheritRow=r=>newRow({client:r.client,project:r.project,owner:r.owner,designer:r.designer,type:r.type,stage:r.stage,qty:r.qty,dueTime:r.dueTime,start:r.start,end:r.end,platforms:[...r.platforms],supp:{...r.supp},designerTouched:r.designerTouched,newProj:r.newProj});
    /** 新專案：從首頁「新專案找我」進來、或客戶別是剛新增的，預設打開「新專案」（設計負責人依輪替順位自動指定、可選替代設計師並寫原因）；填單頁可以自己切換。 */
    function newForm(client){const s=session(),np=Boolean(state.startAsNew)||isNewClient(client);state.startAsNew=false;return {...newRow({client,owner:s.name||s.user||'',designer:defaultDesignerFor(client),newProj:np}),batch:false,extra:[],busy:false}}
    /** 階段選單：有「新製」與「再製」時，最後加上「AI判斷(beta)」（跟現行系統一致）。 */
    function stageOptions(type,selected){
      const list=stagesFor(type);
      return '<option value="">請選擇</option>'+list.map(s=>`<option value="${esc(s)}"${s===selected?' selected':''}>${esc(s)}</option>`).join('')+(list.includes('新製')&&list.includes('再製')?'<option value="__ai__">AI判斷(beta)</option>':'');
    }
    function rotationFields(r,key){
      const list=rotationOrder(r.type),others=list.filter(n=>n!==r.rot),types=designTypes();
      return `<div class="field c2"><span class="label">輪替組別 <b>*</b></span><div class="seg" role="radiogroup" aria-label="輪替組別">${types.map(t=>`<label><input type="radio" name="type-${key}" data-f="type" value="${esc(t)}"${t===r.type?' checked':''}>${esc(t)}</label>`).join('')}</div></div>
        <div class="field c2"><span class="label">設計負責人（輪替順位第一）</span><input class="input is-locked" value="${esc(r.rot||'無可輪替的設計師')}" readonly tabindex="-1" aria-label="設計負責人" title="依「${esc(r.type==='影音'?'影音':'平面')}輪替表」自動指定，不能更改"></div>
        <div class="field c2"><span class="label">替代設計師（選填）</span><select data-f="sub" aria-label="替代設計師"><option value="">不替代</option>${others.map(n=>`<option value="${esc(n)}"${n===r.sub?' selected':''}>${esc(n)}</option>`).join('')}</select></div>
        ${r.sub?`<div class="field c4"><span class="label">替代原因 <b>*</b></span><input class="input" data-f="subReason" value="${esc(r.subReason)}" placeholder="例如：${esc(r.rot)} 出國／繁忙" autocomplete="off" aria-label="替代原因"><div class="np-chips" role="group" aria-label="常用原因">${['出國','休假','繁忙／案量已滿','支援其他專案'].map(t=>`<button type="button" class="np-chip" data-np-reason="${esc(t)}" data-np-key="${esc(key)}">${esc(t)}</button>`).join('')}</div></div>`:''}`;
    }
    function rowHtml(r,key,opt={}){
      const names=designerNames(),types=designTypes(),clients=clientNames(),shownClients=!r.client||clients.includes(r.client)?clients:[r.client,...clients];
      return `<div class="${opt.batch?'batch-row':'form-grid'}" data-row="${key}">
        ${opt.title?`<h5><span>${esc(opt.title)}</span>${opt.removable?`<button type="button" class="batch-del" data-batch-del="${key}">移除這一筆</button>`:''}</h5>`:''}
        ${key==='edit'?'':`<div class="field c6 np-row"><label class="np-toggle${r.newProj?' is-on':''}"><input type="checkbox" data-f="newProj"${r.newProj?' checked':''}><span class="np-ico" aria-hidden="true">✨</span><span><b>這是新專案</b><small>${r.newProj?'設計負責人依輪替順位自動指定，也可以選替代設計師並寫原因':'打開後，設計負責人會依輪替順位自動指定（輪替表會往後排）'}</small></span></label></div>`}
        <div class="field c2"><span class="label">客戶別 <b>*</b></span><select data-f="client" aria-label="客戶別">${shownClients.map(n=>`<option value="${esc(n)}"${n===r.client?' selected':''}>${esc(n)}</option>`).join('')}<option value="__new__">+ 新增客戶別</option></select></div>
        <div class="field c4"><span class="label">專案名稱 <b>*</b></span><input class="input" data-f="project" value="${esc(r.project)}" placeholder="例如：10月社群貼文＿新品上市" autocomplete="off" aria-label="專案名稱"></div>
        <div class="field c2"><span class="label">專案負責人 <b>*</b></span><input class="input${ownerLocked()?' is-locked':''}" data-f="owner" value="${esc(ownerLocked()?ownerSelf():r.owner)}" autocomplete="off" aria-label="專案負責人"${ownerLocked()?' readonly tabindex="-1" title="專案負責人固定為登入者本人"':''}></div>
        ${key==='edit'?`<div class="field c2"><span class="label">設計種類 <b>*</b></span><div class="seg" role="radiogroup" aria-label="設計種類">${types.map(t=>`<label><input type="radio" name="type-${key}" data-f="type" value="${esc(t)}"${t===r.type?' checked':''}>${esc(t)}</label>`).join('')}</div></div>`:''}
        <div class="field c2"><span class="label">階段 <b>*</b></span><select data-f="stage" aria-label="階段">${stageOptions(r.type,r.stage)}</select></div>
        ${key==='edit'||!r.newProj?`<div class="field c2"><span class="label">設計負責人 <b>*</b></span><select data-f="designer" aria-label="設計負責人"><option value="">請選擇</option>${(!r.designer||names.includes(r.designer)?names:[r.designer,...names]).map(n=>`<option value="${esc(n)}"${n===r.designer?' selected':''}>${esc(n)}</option>`).join('')}</select></div>`:rotationFields(r,key)}
        <div class="field c2"><span class="label">數量 <b>*</b></span><input class="input" data-f="qty" value="${esc(r.qty)}" inputmode="numeric" autocomplete="off" aria-label="數量"></div>
        ${opt.status?`<div class="field c2"><span class="label">案件狀態</span><select data-f="status" aria-label="案件狀態">${STATUS_FILTER.map(k=>`<option value="${k}"${k===r.status?' selected':''}>${esc(ST[k].label)}</option>`).join('')}</select></div>`:''}
        <div class="field c4 range"><span class="label">開始／結束時間 <b>*</b></span>
          <button type="button" class="range-btn" data-range-btn aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.4"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span class="range-text" data-range-text></span><span class="range-days" data-range-days></span></button>
          <div class="cal" data-cal-pop role="dialog" aria-label="選擇開始與結束日期" hidden></div>
        </div>
        <div class="field c2"><span class="label">幾點前收到稿件（選填）</span><input class="input" type="time" step="900" data-f="dueTime" value="${esc(r.dueTime||'')}" aria-label="幾點前收到稿件"></div>
        <div class="field c6"><span class="label">使用平台（可複選）</span><div class="seg">${PLATFORMS.map(p=>`<label><input type="checkbox" data-f="platform" value="${esc(p)}"${r.platforms.includes(p)?' checked':''}>${esc(p)}</label>`).join('')}</div></div>
        <details class="supp"${Object.values(r.supp).some(Boolean)?' open':''}><summary>補充資料（選填）</summary><div class="supp-grid">
          ${SUPP_GROUPS.map(([k,label])=>`<div class="supp-item"><span class="label">${label}</span><input class="input" data-f="${k}Note" value="${esc(r.supp[k+'Note'])}" placeholder="${label}說明" autocomplete="off"><input class="input" data-f="${k}Url" value="${esc(r.supp[k+'Url'])}" placeholder="${label}連結（https://…）" inputmode="url" autocomplete="off"></div>`).join('')}
        </div></details>
      </div>`;
    }
    function readRows(){
      document.querySelectorAll('[data-rowform] [data-row]').forEach(el=>{
        const r=rowOf(el.dataset.row);if(!r)return;
        el.querySelectorAll('[data-f]').forEach(input=>{
          const k=input.dataset.f;
          if(k==='platform')return;
          if(k==='newProj'){r.newProj=input.checked;return}
          if(k==='type'){if(input.checked)r.type=input.value;return}
          if(SUPP_KEYS.includes(k)){r.supp[k]=input.value.trim();return}
          if(input.value==='__ai__'||input.value==='__new__')return;
          r[k]=String(input.value).trim();
        });
        r.platforms=[...el.querySelectorAll('[data-f="platform"]:checked')].map(i=>i.value);
        if(el.dataset.row!=='edit')syncTypeFromDesigner(r);
      });
    }
    const readRowsSafe=()=>{try{readRows()}catch(err){}};
    const rerender=()=>{if(state.view==='form')renderForm();else if(state.view==='detail')renderDetail()};

    /* ---------- 新增案件：填寫頁 ---------- */
    function renderForm(){
      const f=state.form,stage=$('stage');if(!f){backToBoard();return}
      applyRotationPlan(f);
      const ok=loggedIn();
      stage.innerHTML=`<div class="page">
        <div class="page-top"><button type="button" class="back-btn" data-act="back">← 返回案件列表</button><div><h2 class="page-title">新增設計需求</h2><p class="page-sub">填完按「送出並撰寫信件」，案件建立後會直接進入信件編輯。</p></div></div>
        ${ok?'':'<div class="notice error" role="alert">尚未登入，無法新增案件。請先點左下角的登入頭像登入。</div>'}
        <form id="requestForm" data-rowform novalidate>
          ${rowHtml(f,'main',{})}
          ${f.batch?`<div class="batch-box" style="margin-top:18px"><h4>批次新增</h4><p>上面是第 1 筆，下面每一筆都有完整欄位。「往下套用」會把最後一筆的資料複製成新的一筆；每筆案件會各寄一封信。</p>
            ${f.extra.map((row,i)=>rowHtml(row,String(i),{batch:true,title:`批次新增第 ${i+2} 筆`,removable:true})).join('')}
            <div class="batch-actions"><button type="button" class="btn" data-act="batch-copy">往下套用</button><button type="button" class="btn ghost" data-act="batch-add">＋ 新增空白一筆</button></div></div>`:''}
          <div class="form-actions">
            <button type="submit" class="btn primary" id="submitBtn"${ok&&!f.busy?'':' disabled'}>${f.busy?'送出中…':(f.batch?`送出 ${1+f.extra.length} 筆並撰寫信件`:'送出並撰寫信件')}</button>
            <button type="button" class="btn" id="submitScheduleBtn" data-act="submit-schedule"${ok&&!f.busy?'':' disabled'} title="先建立案件，接著在信件頁挑寄出時間，時間到由系統自動寄出">⏰ ${f.batch?'送出並排程寄信':'送出並排程寄信'}</button>
            <button type="button" class="btn ghost" data-act="batch">${f.batch?'取消批次':'＋ 批次新增'}</button>
            <button type="button" class="btn" data-act="back">取消</button>
          </div>
        </form>
      </div>`;
      updateRangeButtons();
    }
    function validateRow(r,label){
      const missing=[],p=label?`${label}`:'';
      for(const [k,name] of [['client','客戶別'],['project','專案名稱'],['owner','專案負責人'],['type','設計種類'],['stage','階段'],['qty','數量'],['designer','設計負責人']])if(!String(r[k]||'').trim())missing.push(p+name);
      if(Number.isNaN(r.start)||Number.isNaN(r.end))missing.push(p+'開始／結束時間');
      if(r.sub&&String(r.subReason||'').trim().length<2)missing.push(p+'替代原因');
      if(missing.length)return `請補齊資料：${missing.join('、')}`;
      if(!/^[0-9]+$/.test(String(r.qty)))return `${p}數量請使用阿拉伯數字 0-9`;
      for(const key of ['briefUrl','assetUrl','referenceUrl','otherUrl'])if(r.supp[key]&&!/^https?:\/\//i.test(r.supp[key]))return `${p}補充資料連結要以 http:// 或 https:// 開頭`;
      if(r.end<r.start)return `${p}結束時間不能早於開始時間`;
      return '';
    }
    function validateForm(){const f=state.form;return validateRow(f,f.extra.length?'第 1 筆':'')||f.extra.map((r,i)=>validateRow(r,`第 ${i+2} 筆`)).find(Boolean)||''}
    const platformText=r=>PLATFORMS.filter(p=>r.platforms.includes(p)).join(', ');
    const rowHeaders=r=>({'新專案':r.newProj?'v':'','客戶別':r.client,'專案名稱':r.project,'專案負責人':ownerLocked()?ownerSelf():r.owner,'設計種類':r.type,'階段':r.stage,'數量':String(r.qty),'收稿時間':String(r.dueTime||''),'開始日期':ymd(r.start),'結束日期':ymd(r.end),'設計負責人':r.designer,'使用平台':platformText(r),
      '設計簡報說明':r.supp.briefNote,'設計簡報連結':r.supp.briefUrl,'客戶素材說明':r.supp.assetNote,'客戶素材連結':r.supp.assetUrl,'參考範例說明':r.supp.referenceNote,'參考範例連結':r.supp.referenceUrl,'其他說明':r.supp.otherNote,'其他連結':r.supp.otherUrl});
    const FORM_HEADERS=['客戶別','專案名稱','專案負責人','設計類型','階段','數量','開始日期','結束日期','設計負責人','使用平台','設計簡報說明','設計簡報連結','客戶素材說明','客戶素材連結','參考範例說明','參考範例連結','其他說明','其他連結'];
    /** Worker 的 add／batchAdd／update 吃前台的欄位 key（跟現行系統 formWriteRow 一致）。 */
    const payloadRow=r=>({...(rangeDays(r.start,r.end)>0&&rangeDays(r.start,r.end)<3?{details:'急件'}:{}),newProject:Boolean(r.newProj),client:r.client,project:r.project,owner:ownerLocked()?ownerSelf():r.owner,type:r.type,stage:r.stage,qty:r.qty,dueTime:String(r.dueTime||'').trim(),start:ymd(r.start),end:ymd(r.end),designer:r.designer,expectedDesigner:r.rot,replacement:r.sub||'',reason:r.sub?String(r.subReason||'').trim():'',platforms:platformText(r),...r.supp});
    async function submitForm(opts={}){
      readRowsSafe();const f=state.form;if(!f||f.busy)return;
      applyRotationPlan(f);
      if(!loggedIn()){toast('請先登入',true);startLogin();return}
      const problem=validateForm();if(problem){toast(problem,true);return}
      f.busy=true;renderForm();
      const items=[f,...f.extra];
      const requestId=crypto.randomUUID?crypto.randomUUID():`v5-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const stayed=()=>state.view==='form'&&state.form===f;
      try{
        const rows=items.map(item=>({...payloadRow(item),status:'未開始'}));
        const data=items.length>1?await api('batchAdd',{requestId,rows}):await api('add',{requestId,row:rows[0]});
        const created=(items.length>1?data.rows:[data.row]).filter(Boolean);
        if(!created.length||created.some(r=>!/^\d{8}$/.test(String(r.id||''))))throw new Error('寫入完成但沒有取得案件編號，請重新整理確認');
        const drafts=created.map((r,i)=>{const id=String(r.id),item=items[i]||items[0],header={...rowHeaders(item),'案件編號':id,'狀態':'未開始','填單時間':ymd(taipeiToday())};state.localRows.set(id,header);return {id,row:header}});
        toast(`已新增 ${drafts.length} 筆案件：${drafts.map(d=>caseNo(d.id)).join('、')}`);try{loadDatabase(true,true)}catch(e){}
        if(!stayed()){
          if(state.view==='mail'||state.view==='form'||!await emcUI.confirm(`案件 ${drafts.map(d=>caseNo(d.id)).join('、')} 已建立。要現在撰寫信件嗎？`,{okText:'撰寫信件',cancelText:'稍後再寄'}))return;
        }
        startMail(drafts,{schedule:Boolean(opts.schedule)});
      }catch(err){
        f.busy=false;const message=/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新點左下角頭像登入後再送出':`新增失敗：${err.message}`;
        if(stayed()){renderForm();toast(message,true);return}
        toast(message,true);
        if(await emcUI.confirm(`${message}\n要回到剛才填寫的內容嗎？`,{okText:'回到填寫內容',cancelText:'放棄'})){state.form=f;show('form');renderForm()}
      }
    }

    /* ---------- AI 判斷階段（沿用現行系統的 AI 判定服務） ---------- */
    const AI_API=(()=>{const online='https://emc-ai-stage-classifier.machi-chen.workers.dev';if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))return online;try{return localStorage.getItem('emcAiStageApiOverride')||online}catch(err){return online}})();
    const AI_MAX_FILES=3,AI_MAX_BYTES=10*1024*1024;
    const ai={files:[],slides:'',view:'input',result:null,error:'',key:'',urls:[]};
    function openAi(key){Object.assign(ai,{files:[],slides:'',view:'input',result:null,error:'',key});renderAi();$('aiModal').hidden=false}
    function closeAi(){$('aiModal').hidden=true;ai.files=[];ai.urls.forEach(u=>URL.revokeObjectURL(u));ai.urls=[]}
    function renderAi(){
      const body=$('aiBody');ai.urls.forEach(u=>URL.revokeObjectURL(u));ai.urls=ai.files.map(f=>URL.createObjectURL(f));
      const err=ai.error?`<p class="ai-err" role="alert">${esc(ai.error)}</p>`:'';
      if(ai.view==='loading'){body.innerHTML='<div class="ai-loading"><div><span class="spin"></span>AI 分析中，約需 20–60 秒…</div><small>可以先不要關閉這個視窗</small></div>';return}
      if(ai.view==='result'&&ai.result){
        const r=ai.result,tone=r.stage==='新製'?'':r.stage==='再製'?'is-rework':'is-unknown',tasks=(r.tasks||[]).map(t=>`<li>${esc(t)}</li>`).join(''),missing=(r.missing||[]).map(t=>`<li>${esc(t)}</li>`).join('');
        const fill=s=>`<button type="button" class="btn${r.stage===s?' primary':''}" data-ai-fill="${esc(s)}">填入「${esc(s)}」${r.stage===s?'（AI 建議）':''}</button>`;
        body.innerHTML=`<div class="ai-verdict ${tone}"><div class="ai-verdict-head"><span>AI 判定：${esc(r.stage)}</span><small>信心度 ${Number(r.confidence)||0}%</small></div><p>${esc(r.reason)}</p></div>
          ${tasks?`<div class="ai-detail"><b>辨識到的工作內容</b><ul style="margin:4px 0 0;padding-left:20px">${tasks}</ul></div>`:''}
          ${r.basis?`<div class="ai-detail"><b>判斷依據</b>${esc(r.basis)}</div>`:''}
          ${missing?`<div class="ai-detail"><b>建議補充</b><ul style="margin:4px 0 0;padding-left:20px">${missing}</ul></div>`:''}
          <div class="ai-actions"><button type="button" class="btn" data-ai-restart>重新判斷</button>${fill('再製')}${fill('新製')}</div>`;
        return;
      }
      body.innerHTML=`<div class="ai-drop" data-ai-drop tabindex="0" role="button" aria-label="上傳需求單截圖"><b>上傳截圖（首選）</b><span>點擊選擇、拖曳或直接貼上；最多 ${AI_MAX_FILES} 張，每張 10MB 內</span><input type="file" hidden multiple accept="image/png,image/jpeg,image/webp" data-ai-file></div>
        ${ai.urls.length?`<div class="ai-prev">${ai.urls.map((u,i)=>`<div><img src="${esc(u)}" alt="截圖 ${i+1}"><button type="button" data-ai-remove="${i}" aria-label="移除截圖 ${i+1}">×</button></div>`).join('')}</div>`:''}
        <div class="field" style="margin-top:12px"><span class="label">公開 Google Slides（沒有截圖時使用）</span><input class="input" data-ai-slides value="${esc(ai.slides)}" placeholder="貼上 docs.google.com/presentation 連結"></div>
        ${err}<div class="ai-actions"><button type="button" class="btn" data-ai-close>取消</button><button type="button" class="btn primary" data-ai-run>開始 AI 分析</button></div>`;
    }
    function addAiFiles(list){
      const incoming=[...list].filter(f=>/^image\/(png|jpeg|webp)$/.test(f.type)),big=incoming.filter(f=>f.size>AI_MAX_BYTES);
      ai.files=[...ai.files,...incoming.filter(f=>f.size<=AI_MAX_BYTES)].slice(0,AI_MAX_FILES);
      ai.error=big.length?'有截圖超過 10MB，已略過。':(!incoming.length&&list.length?'只支援 PNG、JPG、WebP 圖片。':'');renderAi();
    }
    async function runAi(){
      ai.slides=String(document.querySelector('[data-ai-slides]')?.value||'').trim();
      if(!ai.files.length&&!ai.slides){ai.error='請上傳截圖，或貼上公開的 Google Slides 連結。';renderAi();return}
      ai.view='loading';ai.error='';renderAi();
      try{
        const form=new FormData();form.set('slidesUrl',ai.slides);ai.files.forEach(f=>form.append('images',f));
        const headers={};const token=session().token;if(token)headers['X-EMC-Editor-Token']=token;
        const res=await fetch(`${AI_API}/api/analyze`,{method:'POST',headers,body:form});
        const raw=await res.text();let payload={};try{payload=raw?JSON.parse(raw):{}}catch(err){throw new Error(res.status===413?'附件太大，請壓縮截圖後再試。':`AI 判定服務回應異常（${res.status}）`)}
        if(res.status===401)throw new Error(payload.error||'AI 判定需要登入，請先登入後再試');
        if(!res.ok)throw new Error(payload.error||`AI 判定服務回應失敗（${res.status}）`);
        ai.result=payload;ai.view='result';
      }catch(err){ai.error=err.message||'分析失敗，請稍後再試。';ai.view='input'}
      renderAi();
    }
    function applyAiStage(stage){readRowsSafe();const r=rowOf(ai.key);if(r)r.stage=stage;closeAi();rerender();toast(`階段已填入「${stage}」`)}

    /* ---------- 新增後：信件編輯（不用彈窗） ---------- */
    function supplementHtml(note,url){const label=String(note||url||'').trim(),href=String(url||'').trim();if(!label)return '';return /^https?:\/\//i.test(href)?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:esc(label)}
    function mailBodyHtml(row,srcRows){
      const platforms=String(row['使用平台']||'').split(/\s*,\s*/).filter(Boolean),specs=platforms.map(p=>PLATFORM_SPECS[p]).filter(Boolean).join('；');
      const info=[['大標',''],['數量',row['數量']],['尺寸規格',specs],['是否印刷','是/否'],['使用平台',platforms.join(', ')],['交件日期',row['結束日期']]];
      /* 合併寄信時（srcRows＝被合併的每一筆案件）：每一筆的補充資料都要帶進信裡，相同的合併成一個 */
      const suppOf=(nk,uk)=>{const rs=srcRows&&srcRows.length?srcRows:[row],seen=new Set(),out=[];for(const r of rs){const n=String(r[nk]||'').trim(),u=String(r[uk]||'').trim(),k=n+'|'+u;if((!n&&!u)||seen.has(k))continue;seen.add(k);out.push(supplementHtml(n,u))}return out.join('、')};
      const supp=[['A','設計簡報','設計簡報說明','設計簡報連結'],['B','客戶素材','客戶素材說明','客戶素材連結'],['C','參考範例','參考範例說明','參考範例連結'],['D','其他','其他說明','其他連結']];
      return [`Hi ${esc(row['設計負責人']||'設計負責人')},`,'','來信提供此篇貼文下方資訊列，設計需求如下。','',' ・ 設計項目：',` ・ 需求描述：${esc(row['專案名稱'])}`,' ・ 相關資訊：',
        ...info.map(([label,value],i)=>`　　　${i+1}. ${label}：${esc(value)}`),'',' ・ 補充資料：',...supp.map(([k,label,nk,uk])=>`　　　${k}. ${label}：${suppOf(nk,uk)}`),'',...(srcRows&&srcRows.length?srcRows:[row]).map(r=>` ・ 案件連結：<a href="${caseUrl(idKey(r))}">${caseUrl(idKey(r))}</a>`)].join('<br>');
    }
    function startRowMail(id,reply){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      if(!loggedIn()){toast('請先登入後再寄信',true);startLogin();return}
      if(blockIfSending(id))return;
      const d={id,row,to:recipientFor(row['設計負責人']),cc:ccFor(row['客戶別'],row['設計負責人']).join(', '),subject:`${reply?'Re: ':''}【${caseNo(id)}】${reply?'':mailSubjectTags(row)}${row['客戶別']}_${row['專案名稱']}`,body:reply?'<br>':mailBodyHtml(row),sent:false,reply:Boolean(reply),existing:true};
      state.mail={drafts:[d],index:0,sending:false,sentCount:0,gmailChecked:false,candidates:reply?[]:mergeCandidates(row)};state.form=null;show('mail');loadGmailContext();
    }
    /** 同一個客戶別、同一位設計師、還沒寄過需求信的其他案件：開新案件時沒有馬上寄信的，現在可以在編輯器裡勾選併成一封。 */
    function mergeCandidates(row){
      const id=idKey(row),client=norm(row['客戶別']),designer=norm(row['設計負責人']);
      return allRows().filter(r=>idKey(r)!==id&&norm(r['客戶別'])===client&&norm(r['設計負責人'])===designer&&!String(r['Gmail信件串ID']||'').trim()&&!['已完成','暫停中','已取消'].includes(String(r['狀態']||'').trim())&&canMailRow(r))
        .sort((a,b)=>idKey(a).localeCompare(idKey(b))).slice(0,30);
    }
    function mailDraftFor(row){const id=idKey(row);return {id,row,to:recipientFor(row['設計負責人']),cc:ccFor(row['客戶別'],row['設計負責人']).join(', '),subject:`【${caseNo(id)}】${mailSubjectTags(row)}${row['客戶別']}_${row['專案名稱']}`,body:mailBodyHtml(row),sent:false,reply:false,existing:true}}
    function mergeExtra(){
      saveMailDraft();const m=state.mail,picks=[...document.querySelectorAll('[data-merge-extra]:checked')].map(i=>i.dataset.mergeExtra);
      if(!picks.length){toast('請勾選要一起寄出的案件',true);return}
      const base=m.drafts[m.index];if(!base||base.reply||base.ids||base.sent||base.sending)return;
      const extras=(m.candidates||[]).filter(r=>picks.includes(idKey(r))).map(mailDraftFor);if(!extras.length)return;
      m.candidates=(m.candidates||[]).filter(r=>!picks.includes(idKey(r)));
      m.drafts.splice(m.index+1,0,...extras);
      mergeDrafts([base,...extras]);
    }
    async function deleteCase(id){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      const final=isAdminUser();
      if(!await emcUI.confirm(final?`確定刪除案件 ${caseNo(id)}？\n\n此動作無法復原（包含這個案件的修改紀錄）。`:`確定刪除案件 ${caseNo(id)}？`,{danger:true,okText:'刪除'}))return;if(!allRows().includes(row)||isAdminUser()!==final)return;
      if(final){
        const idx=state.rows.indexOf(row),local=state.localRows.get(id);
        if(idx>=0)state.rows.splice(idx,1);state.localRows.delete(id);refreshView();
        try{await api('delete',{id});toast(`案件 ${caseNo(id)} 已刪除`)}
        catch(err){if(idx>=0)state.rows.splice(Math.min(idx,state.rows.length),0,row);if(local)state.localRows.set(id,local);refreshView();toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再操作':`刪除失敗，已還原：${err.message}`,true)}
        return;
      }
      state.delReq=state.delReq||[];const req={'案件編號':id,'申請人帳號':selfAccount(),'申請人':session().name||session().user||'','申請時間':new Date().toISOString(),'案件摘要':`${row['客戶別']||''}_${row['專案名稱']||''}｜${row['設計負責人']||''}｜${row['狀態']||''}`};
      state.delReq.push(req);refreshView();
      try{const res=await api('delete',{id});if(res&&res.pending===false)state.delReq=state.delReq.filter(r=>r!==req);toast(`案件 ${caseNo(id)} 已刪除`)}
      catch(err){state.delReq=state.delReq.filter(r=>r!==req);refreshView();toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再操作':`刪除失敗：${err.message}`,true)}
    }
    /* 管理者在「進度」頁審核待刪除的案件：勾選後「確定刪除」直接刪除，或「還原」讓案件重新顯示 */
    const delReviewCount=()=>(isAdminUser()||isMachiUser())?(state.delReq||[]).length:0;
    function delReviewHtml(){
      if(!(isAdminUser()||isMachiUser())||!(state.delReq||[]).length)return '';
      const items=state.delReq.map(r=>{const id=esc(String(r['案件編號']));return `<label class="del-item"><input type="checkbox" data-del-check value="${id}"><span class="del-main"><b>${caseNo(id)}</b> ${esc(r['案件摘要']||'')}</span><span class="del-meta">${esc(r['申請人']||r['申請人帳號']||'')}・${esc(String(r['申請時間']||'').slice(0,16).replace('T',' '))}</span></label>`}).join('');
      return `<section class="del-review" id="delReview"><div class="del-head"><h3>待刪除審核（${state.delReq.length}）</h3><p>這些案件已被申請刪除，目前先隱藏中。勾選後可以確定刪除（無法復原），或還原。</p></div><div class="del-list">${items}</div><div class="form-actions"><button type="button" class="btn danger" data-del-confirm>確定刪除</button><button type="button" class="btn" data-del-restore>還原</button></div></section>`;
    }
    async function delReviewRun(kind){
      const ids=[...document.querySelectorAll('#delReview [data-del-check]:checked')].map(i=>i.value);
      if(!ids.length){toast('請先勾選案件',true);return}
      if(kind==='confirm'&&!await emcUI.confirm(`確定永久刪除這 ${ids.length} 個案件？\n\n此動作無法復原（包含這些案件的修改紀錄）。`,{danger:true,okText:'刪除'}))return;if(kind==='confirm'&&!ids.every(id=>(state.delReq||[]).some(r=>String(r['案件編號'])===id)))return;
      try{
        await api(kind==='confirm'?'confirmDeleteCases':'rejectDeleteCases',{ids});
        state.delReq=(state.delReq||[]).filter(r=>!ids.includes(String(r['案件編號'])));
        if(kind==='confirm')for(const id of ids){const k=state.rows.findIndex(r=>idKey(r)===id);if(k>=0)state.rows.splice(k,1);state.localRows.delete(id)}
        toast(kind==='confirm'?`已刪除 ${ids.length} 個案件`:`已還原 ${ids.length} 個案件`);refreshView();if(state.view==='owner')renderOwnerPage()
      }catch(err){toast(`處理失敗：${err.message}`,true)}
    }
    document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-del-confirm],[data-del-restore]');if(!c)return;delReviewRun(c.hasAttribute('data-del-confirm')?'confirm':'restore')});
    /* 背景載入（Gmail 狀態、信件串）完成後重畫信件編輯器：保留捲動位置、游標與焦點，避免打字到一半畫面跳掉 */
    function renderMailKeep(){
      const ed=$('mBody'),act=document.activeElement,sx=window.scrollX,sy=window.scrollY;
      let edOff=null,fid='',fs=0,fe=0;
      if(ed&&act&&ed.contains(act)||ed&&act===ed){const sel=getSelection();if(sel.rangeCount&&ed.contains(sel.anchorNode)){const r=document.createRange();r.selectNodeContents(ed);r.setEnd(sel.anchorNode,sel.anchorOffset);edOff=r.toString().length}}
      else if(act&&act.id&&/^(mSubject|mModDate)$/.test(act.id)){fid=act.id;try{fs=act.selectionStart;fe=act.selectionEnd}catch(e){}}
      renderMail();
      window.scrollTo(sx,sy);
      const ne=$('mBody');
      if(edOff!==null&&ne){ne.focus({preventScroll:true});const w=document.createTreeWalker(ne,NodeFilter.SHOW_TEXT);let left=edOff,n,placed=false;while((n=w.nextNode())){if(left<=n.length){const r=document.createRange();r.setStart(n,left);r.collapse(true);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);placed=true;break}left-=n.length}if(!placed){const r=document.createRange();r.selectNodeContents(ne);r.collapse(false);const sel=getSelection();sel.removeAllRanges();sel.addRange(r)}}
      else if(fid){const el=$(fid);if(el){el.focus({preventScroll:true});try{el.setSelectionRange(fs,fe)}catch(e){}}}
      window.scrollTo(sx,sy);
    }
    /* 預計收到日：一鍵選常用日期＋自選日期＋即時說明（設計師依這天倒數） */
    const DUE_WEEK=['日','一','二','三','四','五','六'];
    function dueIsWork(ms){const wd=new Date(ms).getUTCDay();return wd!==0&&wd!==6&&!TL_HOLIDAYS.has(ymd(ms).replace(/\//g,'-'))}
    function dueQuick(){
      const t=taipeiToday(),out=[],seen=new Set(),add=(label,ms)=>{const v=ymd(ms).replace(/\//g,'-');if(!seen.has(v)){seen.add(v);out.push([label,v])}};
      if(dueIsWork(t))add('今天',t);
      let ms=t+DAY,n=0;for(let k=0;k<14&&n<2;k++,ms+=DAY){if(dueIsWork(ms)){add(n===0?'下一個上班日':'再下一天',ms);n++}}
      const dow=new Date(t).getUTCDay();let m=t+(((8-dow)%7)||7)*DAY;while(!dueIsWork(m))m+=DAY;add('下週一',m);
      return out;
    }
    function dueSummary(v){
      if(!v)return '<span class="due-sum warn">請選擇預計收到日，沒填會被當成已逾期</span>';
      const ms=Date.parse(v+'T00:00:00Z'),days=Math.round((ms-taipeiToday())/DAY),w=DUE_WEEK[new Date(ms).getUTCDay()];
      const when=days<0?'已過期 '+(-days)+' 天':days===0?'就是今天':days===1?'明天':days+' 天後';
      return '<span class="due-sum'+(days<0?' warn':'')+'">'+esc(v.slice(5).replace('-','/'))+'（週'+w+'）· '+when+'，設計師依這天倒數</span>';
    }
    function dueBoxHtml(d){
      const cur=d.modDate||(d.modDate=nextWorkdayInput());
      return '<div class="due-box"><div class="due-title">預計收到日<small>希望設計師哪一天交出修改稿</small></div><div class="sch-chips">'+dueQuick().map(([l,v])=>'<button type="button" class="sch-chip'+(v===cur?' on':'')+'" data-due-chip="'+v+'">'+l+'<small>'+v.slice(5).replace('-','/')+'</small></button>').join('')+'<label class="due-other">其他日期 <input id="mModDate" type="date" value="'+esc(cur)+'" aria-label="預計收到日"></label></div><div id="dueSummary">'+dueSummary(cur)+'</div></div>';
    }
    function dueSet(v){const md=$('mModDate');if(md&&md.value!==v)md.value=v;document.querySelectorAll('[data-due-chip]').forEach(b=>b.classList.toggle('on',b.dataset.dueChip===v));const el=$('dueSummary');if(el)el.innerHTML=dueSummary(v)}
    document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-due-chip]');if(c&&state.view==='mail')dueSet(c.dataset.dueChip)});
    document.addEventListener('input',e=>{if(e.target&&e.target.id==='mModDate'&&state.view==='mail')dueSet(e.target.value)});
    function startMail(drafts,{schedule=false}={}){
      state.mail={drafts:drafts.map(d=>({scheduleOpen:schedule,id:d.id,row:d.row,to:recipientFor(d.row['設計負責人']),cc:ccFor(d.row['客戶別'],d.row['設計負責人']).join(', '),subject:`【${caseNo(d.id)}】${mailSubjectTags(d.row)}${d.row['客戶別']}_${d.row['專案名稱']}`,body:mailBodyHtml(d.row),sent:false})),index:0,sending:false,sentCount:0,gmailChecked:false};
      state.form=null;show('mail');loadGmailContext();
    }
    async function loadGmailContext(){
      try{const [status,sig]=await Promise.all([api('gmailStatus'),api('getGmailSignature').catch(()=>({signature:''})),loadUserSettings(false).catch(()=>{})]);state.gmail={connected:Boolean(status.connected),address:status.gmailAddress||''};state.gmailSignature=sig.signature||'';state.signature=(st2.presets[st2.presetDefault]?.html)||sig.signature||''}
      catch(err){state.gmail={connected:false,address:'',error:err.message};state.signature=''}
      if(state.mail)state.mail.gmailChecked=true;
      if(state.view==='mail'){saveMailDraft();renderMailKeep()}
    }

    /* ---------- 設定頁：個人設定、信件範本、簽名檔設定、客戶設定（沿用舊網站，寫入同一份後台資料） ---------- */
    const SET_LOCKED_DEPT=/設計部/;
    const st2={loaded:false,loading:false,error:'',display:'',avatar:'',nicknames:[],templates:[],tplDefault:0,presets:[],presetDefault:0,custCurrent:'',custDrafts:new Map(),open:{profile:true,templates:false,nicknames:false,signatures:false,customers:false,groups:new Set()},busy:''};
    const selfAccount=()=>{const s=session();const a=String(s.account||s.user||'').trim().toLowerCase();return a.includes('@')?a:(a?`${a}@emctaipei.com`:'')};
    const canonAcc=v=>{const a=String(v||'').trim().toLowerCase();return !a||a.startsWith('local:')?a:(a.includes('@')?a:`${a}@emctaipei.com`)};
    /* 目前上架的小幫手角色。角色不是永久的（之後會因為熱門話題或時事換角色；下架的封存在 assistant-characters/）；換角色只改這個物件（與 Worker 的 assistant-character.ts）：
       id（換一個新的，頭像旁就會對每位同事顯示 NEW 標籤）、launched（上架日）、名字、頭像、自我介紹；眼皮與嘴的位置用 vars（CSS 變數 --lid-top／--lid-h／--lid-w／--lid-l／--lid-r／--lid-color／--mouth-l／--mouth-t／--mouth-w／--mouth-h）調整。 */
    const ASSISTANT_CHARACTERS=[
      {id:'pet-calico-2026-11',launched:'2026-11-24',name:'坂本龍喵',sub:'辦公室三花貓輪值',img:'assets/xiaohua.webp',
        intro:'喵～我是坂本龍喵，住在五樓的三花貓，趁午休來輪值幫設計部的忙！我能查案量、找案件、介紹系統功能，也會分享新公告。點我就能問～',vars:{'--lid-color':'#f3e3cf','--lid-l':'32.3%','--lid-r':'57.2%','--lid-w':'11.5%','--lid-top':'38.5%','--lid-h':'12.5%','--mouth-l':'45%','--mouth-t':'56.5%','--mouth-w':'10%','--mouth-h':'5%'}}
      ,{id:'pet-beige-2026-11',launched:'2026-11-24',name:'咪咪喵',sub:'辦公室米貓輪值',img:'assets/xiaomai.webp',
        intro:'喵嗚～我是咪咪喵，住在四樓的米色虎斑貓，睡飽了就來輪值幫設計部的忙！我能查案量、找案件、介紹系統功能，也會分享新公告。點我就能問～',vars:{'--lid-color':'#ecd1a8','--lid-l':'27.3%','--lid-r':'57.3%','--lid-w':'13%','--lid-top':'39.5%','--lid-h':'13.5%','--mouth-l':'45.5%','--mouth-t':'55.5%','--mouth-w':'9%','--mouth-h':'4.5%'}}
      ,{id:'pet-dachs-2026-11',launched:'2026-11-24',name:'腸汪',sub:'辦公室小狗輪值',img:'assets/xiaozong.webp',
        intro:'汪汪！我是腸汪，住在四樓的長耳小狗，搖著尾巴來輪值幫設計部的忙！我能查案量、找案件、介紹系統功能，也會分享新公告。點我就能問～',vars:{'--lid-color':'#d9965a','--lid-l':'34%','--lid-r':'59%','--lid-w':'7%','--lid-top':'41.5%','--lid-h':'7.5%','--mouth-l':'46%','--mouth-t':'58%','--mouth-w':'8%','--mouth-h':'4.5%'}}
      ,{id:'pet-samoyed-2026-11',launched:'2026-11-24',name:'北泡泡',sub:'辦公室薩摩耶輪值',img:'assets/xiaoxue.webp',
        intro:'汪～我是北泡泡，住在五樓的白色薩摩耶，笑嘻嘻地來輪值幫設計部的忙！我能查案量、找案件、介紹系統功能，也會分享新公告。點我就能問～',vars:{'--lid-color':'#fff3f0','--lid-l':'34.8%','--lid-r':'58%','--lid-w':'6.5%','--lid-top':'36%','--lid-h':'7%','--mouth-l':'43.8%','--mouth-t':'50%','--mouth-w':'12.5%','--mouth-h':'8%'}}
    ];
    /* 多位角色隨機出現（四隻辦公室寵物）：每次開啟／重新整理頁面就重新抽一位；同一次載入內不會換人（對話只存在頁面記憶體，重新整理本來就會清掉）；NEW 標籤各角色分開計算 */
    let ASSISTANT_CHARACTER=ASSISTANT_CHARACTERS[Math.floor(Math.random()*ASSISTANT_CHARACTERS.length)];
    const NEW_DAYS=14;/* 新角色上架後，頭像旁的 NEW 標籤最多顯示幾天（Worker assistant-character.ts 的 newDays 同步） */
    /* 右下角小幫手（個人設定）：隨機輪替（預設）／指定一位常駐／關閉；本機先記一份讓切換立即生效，同時寫進雲端個人設定跨裝置同步 */
    const assistantOn=()=>{try{return localStorage.getItem('assistantEnabledV1:'+selfAccount())!=='0'}catch(err){return true}};
    /* 指定常駐的角色 id；沒指定（隨機）或指定的角色已下架時回傳空字串 */
    const assistantPick=()=>{try{const v=localStorage.getItem('assistantPickV1:'+selfAccount())||'';return ASSISTANT_CHARACTERS.some(c=>c.id===v)?v:''}catch(err){return ''}};
    /* value：'' 隨機、角色 id 常駐、'off' 關閉 */
    function setAssistantPref(value,sync){
      const on=value!=='off',pick=on?value:'';
      try{localStorage.setItem('assistantEnabledV1:'+selfAccount(),on?'1':'0');if(on)localStorage.setItem('assistantPickV1:'+selfAccount(),pick)}catch(err){}
      try{window.__asRefresh&&window.__asRefresh()}catch(err){}
      if(sync!==false)api('saveUserSettings',{account:selfAccount(),settings:{assistantEnabled:on,assistantPick:pick}}).catch(()=>{});
    }
    const sessionDept=()=>sessionValue('designRequestEditorDepartment');
    const sessionRawGroup=()=>sessionValue('designRequestEditorRawGroup');
    function permissionRole(){const acc=selfAccount();const row=(state.permissions||[]).find(r=>canonAcc(r['帳號'])===acc);return String(row?.['角色範本']||'').trim()}
    const isAdminUser=()=>permissionRole()==='管理者';
    const isMachiUser=()=>String(session().user||'').trim()==='Machi'||norm(session().name)==='machi';
    const canUseCustomerSettings=()=>isAdminUser()||isMachiUser()||/企劃部|專案部|呈鈺顧問/.test(sessionDept());
    /* 五位設計師（含 Machi）：頭像固定綁像素辦公室的像素大頭、顯示名固定，避免與像素辦公室、案件、信件聯絡人聯動出錯 */
    const ownDesignerName=()=>{const s=session();if(!loggedIn())return '';return DESIGNERS.find(n=>[s.name,s.user].some(v=>norm(v)===norm(n)||norm(v).split(/[@\s]/)[0]===norm(n)))||''};
    const nameLocked=()=>Boolean(ownDesignerName())||(!isAdminUser()&&!isMachiUser()&&(SET_LOCKED_DEPT.test(sessionDept())||isDesignerSession()));
    function normTemplates(value,def){
      let src=value;if(typeof src==='string'){try{src=JSON.parse(src||'{}')}catch(e){src={}}}
      const entries=Array.isArray(src)?src.map(i=>[String(i?.name||'').trim(),String(i?.content||i?.text||'').trim()]):(src&&typeof src==='object'?Object.entries(src).map(([k,v])=>[String(k).trim(),String(v??'').trim()]):[]);
      const list=entries.filter(([,c])=>c).slice(0,80),idx=Math.max(0,list.findIndex(([n])=>n===String(def||'').trim()));
      return {items:list.map(([,c])=>({html:c})),def:idx};
    }
    function normNicknames(value){
      let src=value;if(typeof src==='string'){try{src=JSON.parse(src||'[]')}catch(e){src=[]}}
      return (Array.isArray(src)?src:[]).map(i=>({name:String(i?.name||'').trim(),nickname:String(i?.nickname||'').trim()})).filter(i=>i.name&&i.nickname).slice(0,200);
    }
    function normPresets(value,def){
      let src=value;if(typeof src==='string'){try{src=JSON.parse(src||'{}')}catch(e){src={}}}
      const list=(src&&typeof src==='object'&&!Array.isArray(src)?Object.entries(src):[]).map(([n,c])=>({name:String(n).trim(),html:String(c??'').trim()})).filter(p=>p.name&&p.html).slice(0,40);
      const idx=Math.max(0,list.findIndex(p=>p.name===String(def||'').trim()));return {items:list,def:idx};
    }
    async function loadUserSettings(force){
      if(!loggedIn())return;
      if(st2.loaded&&!force)return;if(st2.loading)return;st2.loading=true;st2.error='';
      try{
        const data=await api('getUserSettings',{account:selfAccount()}),set=data.settings||{};
        const t=normTemplates(set.replyTemplates??set['回信範本設定'],set.replyTemplateDefault??set['預設回信範本']);
        const p=normPresets(set.signaturePresets??set['簽名檔清單'],set.signaturePresetDefault??set['預設簽名檔']);
        st2.nicknames=normNicknames(set.nicknameMap??set['稱呼對照']);
        st2.templates=t.items;st2.tplDefault=t.def;st2.presets=p.items;st2.presetDefault=p.def;
        st2.display=String(set.displayName??set['顯示名']??session().name??'').trim();st2.avatar=String(set.avatar??set['頭像連結']??'').trim();
        st2.loaded=true;
      }catch(err){st2.error=err.message||'讀取設定失敗'}
      st2.loading=false;
      if(state.view==='settings')renderSettings();
    }
    /* 編輯器工具列（沿用舊網站樣式：圖示按鈕、文字大小／字型選單、顏色圓點） */
    const SV=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
    const ICO={nas:SV('<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H10l2 2.2h6.5A1.5 1.5 0 0 1 20 9.7v7.8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/>'),undo:SV('<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5h9a6 6 0 0 1 0 12H9"/>'),redo:SV('<path d="m15 14 4.5-4.5L15 5"/><path d="M19.5 9.5h-9a6 6 0 0 0 0 12H15"/>'),
      left:SV('<path d="M4 6h16M4 12h10M4 18h13"/>'),center:SV('<path d="M4 6h16M7 12h10M5.5 18h13"/>'),right:SV('<path d="M4 6h16M10 12h10M7 18h13"/>'),
      ul:SV('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>'),ol:SV('<path d="M10 6h10M10 12h10M10 18h10M4 5l1.2-.8V9M3.8 14.5h2.4L3.8 17.5h2.5"/>'),
      link:SV('<path d="M9.5 14.5 14.5 9.5M8 16l-1.6 1.6a3.2 3.2 0 0 1-4.5-4.5L6.6 8.4M16 8l1.6-1.6a3.2 3.2 0 0 1 4.5 4.5L17.4 15.6"/>'),
      tpl:SV('<path d="M6 3.5h9l3 3V20H6zM9 10h6M9 14h6M9 18h4"/>'),sig:SV('<path d="M3.5 16c1.6-4.2 3.1-7.4 4.6-7.4s.6 5.3 2.1 5.3 2.2-6.1 3.7-6.1 1 6.1 2.5 6.1 1.7-2.9 3.2-2.9" stroke-linecap="round"/>'),
      img:SV('<path d="M4 5.5h16v13H4zM7 15l3.1-3.3 2.6 2.5 2.2-2.1 3.1 3.2M15.8 9h.1"/>'),att:SV('<path d="M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>')};
    function barHtml(attr,{mail=false,sigOn=false,ins=false}={}){
      const b=(cmd,title,inner,cls='')=>`<button type="button" class="tool${cls}" ${attr}="${cmd}" title="${title}" aria-label="${title}">${inner}</button>`,sep='<span class="tool-sep"></span>';
      const colorKey=mail?'data-rc-color':'data-sc-color';
      return b('undo','復原（⌘Z）',ICO.undo)+b('redo','重做（⌘⇧Z）',ICO.redo)+sep
        +b('size','文字大小','<span class="tool-lab">tT</span>')+b('font','字型','<span class="tool-lab">字</span>')+sep
        +b('bold','粗體（⌘B）','<b>B</b>')+b('italic','斜體（⌘I）','<i>I</i>')+b('underline','底線（⌘U）','<u>U</u>')+sep
        +b('justifyLeft','靠左對齊',ICO.left)+b('justifyCenter','置中對齊',ICO.center)+b('justifyRight','靠右對齊',ICO.right)+(mail?b('insertUnorderedList','項目符號',ICO.ul)+b('insertOrderedList','編號清單',ICO.ol):'')+sep
        +`<span class="rc-color-wrap"><button type="button" class="tool" ${attr}="colorToggle" title="文字顏色" aria-label="文字顏色"><span class="rc-dot"></span></button><span class="rc-colors"${mail?' id="rcColors"':''} hidden>${[['背景顏色','bg'],['文字顏色','tx']].map(([title,k])=>`<span class="rc-group"><span class="rc-title">${title}</span><span class="rc-grid">${RC_COLORS.map(c=>`<button type="button" class="rc-c" ${colorKey}="${c}" data-rc-kind="${k}" style="background:${c};--chk:${rcCheck(c)}" title="${c}" aria-label="${k==='bg'?'背景':'文字'} ${c}"></button>`).join('')}</span></span>`).join('')}</span></span>`
        +b('link','插入超連結（⌘K）',ICO.link)
        +(ins?sep+b('ins1','插入 {收件人名}：套用範本時會自動換成收件人的名字','插入收件人名',' tool-text')+b('ins2','插入 {項目細節}：套用範本時會自動換成這個案件的項目細節','插入項目細節',' tool-text'):'')
        +(mail?sep+b('template','插入信件範本',ICO.tpl)+b('signature','插入簽名檔',ICO.sig,sigOn?' on':'')+b('image','上傳照片',ICO.img)+b('attach','附加檔案',ICO.att)+b('nas','插入 NAS 路徑（粗體）',ICO.nas):'');
    }
    const miniTools=(ins=false)=>`<div class="mini-tools" role="toolbar">${barHtml('data-sc',{ins})}</div>`;
    const SIZES=[['小','2'],['正常','3'],['大','5'],['特大','6']],FONTS=[['預設字型',''],['微軟正黑體','Microsoft JhengHei'],['新細明體','PMingLiU'],['標楷體','DFKai-SB'],['Arial','Arial'],['Georgia','Georgia'],['Courier New','Courier New']];
    function openFmtMenu(kind,btn){
      document.getElementById('rcPick')?.remove();
      const list=kind==='size'?SIZES:FONTS,pop=document.createElement('div');pop.id='rcPick';pop.className='rc-pick small';
      pop.innerHTML=list.map(([l,v])=>`<button type="button" data-fmt-menu="${kind}:${esc(v)}"${kind==='font'&&v?` style="font-family:'${esc(v)}'"`:''}><b>${esc(l)}</b></button>`).join('');
      document.body.appendChild(pop);const r=btn.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,r.left))+'px';pop.style.top=(r.bottom+6)+'px';
    }
    document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='setAssistant')return;setAssistantPref(t.value);const c=ASSISTANT_CHARACTERS.find(x=>x.id===t.value);toast(t.value==='off'?'右下角小幫手已關閉':c?'右下角小幫手固定為'+c.name:'右下角小幫手改為隨機輪替')});
    const assistantOptions=()=>{const cur=assistantOn()?assistantPick():'off',opt=(v,l)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;return opt('','隨機輪替（預設）')+ASSISTANT_CHARACTERS.map(c=>opt(c.id,c.name+'常駐（'+c.sub+'）')).join('')+opt('off','關閉小幫手')};
    const sectionOpen=k=>st2.open[k]?' open':'';
    function profileHtml(){
      const own=ownDesignerName(),name=own||session().name||session().user,locked=nameLocked(),snapAv=own?'':(personaSnapAvatar(name)||personaSnapAvatar(session().user)||''),url=snapAv||(locked?(pixImg(name)||personAvatar(name)):(st2.avatar||personAvatar(name)));/* snapAv：已用「服裝」頁建立的個人形象快照當頭像，就不再提供上傳照片更換 */
      return `<details class="set-card" data-set-sec="profile"${sectionOpen('profile')}><summary><b>個人設定</b><span>頭像與顯示名稱</span></summary>
        <div class="set-body"><div class="set-profile"><span class="set-avatar">${url?`<img src="${esc(url)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:esc(initial(name))}</span>
        <div class="set-fields"><label class="field"><span class="label">顯示名</span><input class="input${locked?' is-locked':''}" id="setDisplayName" maxlength="40" value="${esc(own||st2.display||name)}"${locked?' readonly disabled aria-disabled="true"':''}></label><small>${locked?'此名稱會顯示在帳號選單、案件與信件聯絡人中，已與像素辦公室綁定，不能自行修改。':'此名稱會顯示在帳號選單、案件與信件聯絡人中。'}</small></div></div>
        ${snapAv?'<p class="set-note">頭像使用你在「服裝」頁建立的個人形象快照，不能上傳照片更換。</p>':locked?'<p class="set-note">頭像固定使用像素辦公室的像素大頭，顯示名也已綁定，不能自行更換或修改。</p>':'<div class="set-actions"><button type="button" class="btn" data-avatar-upload>上傳／更換頭像</button></div>'}
        <div class="set-fields" style="margin-top:14px"><label class="field"><span class="label">右下角小幫手</span><select class="input" id="setAssistant">${assistantOptions()}</select></label><small>可以隨機輪替、指定一位常駐，或整個關閉（關閉後不會出現圖示和氣泡）。選好立即生效。</small></div>
        <div class="set-actions">${locked?'':`<button type="button" class="btn primary" data-set-save="profile"${st2.busy==='profile'?' disabled':''}>${st2.busy==='profile'?'儲存中…':'儲存'}</button>`}</div></div></details>`;
    }
    function templatesHtml(){
      return `<details class="set-card" data-set-sec="templates"${sectionOpen('templates')}><summary><b>信件範本</b><span>新增常用內容並指定一筆預設範本；可在信件編輯器中隨時插入。</span></summary><div class="set-body">
        ${st2.templates.map((t,i)=>`<div class="tpl-row" data-tpl-row="${i}"><div class="tpl-head"><b>範本 ${i+1}</b><label class="tpl-default"><input type="radio" name="tplDefault" value="${i}"${i===st2.tplDefault?' checked':''}>設為預設</label><button type="button" class="tpl-del" data-tpl-del="${i}" aria-label="刪除這筆範本" title="刪除">×</button></div>${miniTools(true)}<div class="editor mini-editor" contenteditable="true" data-tpl-editor>${t.html}</div></div>`).join('')||'<p class="set-note">還沒有範本。</p>'}
        <div class="set-actions"><button type="button" class="btn add-pill" data-tpl-add>＋ 新增範本</button><button type="button" class="btn primary" data-set-save="templates"${st2.busy==='templates'?' disabled':''}>${st2.busy==='templates'?'儲存中…':'儲存'}</button></div></div></details>`;
    }
    function nicknamesHtml(){
      const owners=[...new Set(allRows().map(r=>String(r['專案負責人']||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
      const rowHtml=(n,i)=>`<div class="nick-row" data-nick-row="${i}"><input class="input" data-nick-name list="nickOwners" maxlength="40" placeholder="案件上的全名，例如：Lorraine Luo" value="${esc(n.name)}"><span class="nick-arrow" aria-hidden="true">→</span><input class="input" data-nick-nick maxlength="40" placeholder="回信要用的稱呼，例如：Lorraine" value="${esc(n.nickname)}"><button type="button" class="tpl-del" data-nick-del="${i}" aria-label="刪除這筆對照">✕</button></div>`;
      return `<details class="set-card" data-set-sec="nicknames"${sectionOpen('nicknames')}><summary><b>稱呼對照</b><span>回信範本裡的「{收件人名}」預設是案件上「專案負責人」的全名；在這裡設定某些人要改用暱稱，之後回信會自動換成暱稱（只影響你自己的回信）。</span></summary><div class="set-body">
        <datalist id="nickOwners">${owners.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>
        ${st2.nicknames.length?st2.nicknames.map(rowHtml).join(''):'<p class="ai-sub">還沒有對照。按下方「新增對照」，左邊填案件上的全名（可從建議清單選），右邊填想用的稱呼。</p>'}
        <div class="set-actions"><button type="button" class="btn add-pill" data-nick-add>＋ 新增對照</button><button type="button" class="btn primary" data-set-save="nicknames"${st2.busy==='nicknames'?' disabled':''}>${st2.busy==='nicknames'?'儲存中…':'儲存'}</button></div></div></details>`;
    }
    function signaturesHtml(){
      return `<details class="set-card" data-set-sec="signatures"${sectionOpen('signatures')}><summary><b>簽名檔設定</b><span>自訂多組命名簽名檔（例如「正常」「休假」），指定一筆預設值；信件編輯器開啟時會自動帶入預設簽名檔，也可以用「插入簽名檔」改選其他組。</span></summary><div class="set-body">
        ${st2.presets.map((p,i)=>`<div class="tpl-row" data-sig-row="${i}"><div class="tpl-head"><input class="input" data-sig-name maxlength="80" placeholder="簽名檔名稱，例如：休假" value="${esc(p.name)}"><label class="tpl-default"><input type="radio" name="sigDefault" value="${i}"${i===st2.presetDefault?' checked':''}>設為預設</label><button type="button" class="tpl-del" data-sig-del="${i}" aria-label="刪除這組簽名檔" title="刪除">×</button></div>${miniTools()}<div class="editor mini-editor" contenteditable="true" data-sig-editor>${p.html}</div></div>`).join('')||'<p class="set-note">還沒有簽名檔；沒有設定時會使用 Gmail 帳號本身的簽名。</p>'}
        <div class="set-actions"><button type="button" class="btn add-pill" data-sig-add>＋ 新增簽名檔</button><button type="button" class="btn primary" data-set-save="signatures"${st2.busy==='signatures'?' disabled':''}>${st2.busy==='signatures'?'儲存中…':'儲存'}</button></div></div></details>`;
    }
    /* 客戶設定 */
    const isGroupRule=r=>/^(department|group):/i.test(String(r||'').trim());
    const hiddenUnit=/測試/;
    function custNames(){
      if(!canUseCustomerSettings())return [];
      const acc=selfAccount(),dept=sessionDept(),grp=sessionRawGroup(),admin=isAdminUser()||isMachiUser();
      const match=rule=>{const m=String(rule||'').trim().match(/^(department|group):(.+)$/i);if(!m)return canonAcc(rule)===acc;const kind=m[1].toLowerCase(),t=m[2].trim();return kind==='department'?(t==='設計部'?(dept==='設計部'||['平面','影音'].includes(grp)):dept===t):(grp===t)};
      return state.customers.filter(r=>admin||parseList(r['專案負責人']).some(match)).map(r=>String(r['客戶別']||'').trim()).filter(Boolean);
    }
    function custStored(name){
      const row=customerRow(name)||{},rules=parseList(row['專案負責人']),raw=row['預設信箱'],unset=raw===undefined||raw===null||String(raw).trim()==='';
      return {rules:rules.filter(isGroupRule),owners:rules.filter(r=>!isGroupRule(r)).map(canonAcc).filter(Boolean),mails:unset?[...DEFAULT_CC]:parseList(raw),designers:parseList(row['設計負責人']).filter(n=>designerNames().includes(n))};
    }
    const custValues=name=>{const d=st2.custDrafts.get(name);return d?{rules:[...d.rules],owners:[...d.owners],mails:[...d.mails],designers:[...d.designers]}:custStored(name)};
    function orgTree(rules){
      const settings=state.settings.filter(r=>r['帳號']),disabled=new Set((state.permissions||[]).filter(r=>String(r['狀態']||'').trim()==='停用').map(r=>canonAcc(r['帳號'])));
      const flat=['企劃部','設計部','負責人'],departments=new Map();
      const node=(map,label,rule)=>{if(!map.has(label))map.set(label,{label,rule,members:[],children:new Map()});return map.get(label)};
      for(const row of settings){
        const account=canonAcc(row['帳號']);if(!account.includes('@')||disabled.has(account))continue;
        let dept=String(row['部門']||'').trim();const group=String(row['組別']||'').trim();
        if(hiddenUnit.test(dept)||hiddenUnit.test(group))continue;
        if(['平面','影音'].includes(group))dept='設計部';if(!dept)dept='其他';
        const m={account,name:String(row['顯示名']||row['名字']||'').trim()||account};
        const top=node(departments,dept,dept==='其他'?'':`department:${dept}`);
        if(group&&!flat.includes(dept))node(top.children,group,`group:${group}`).members.push(m);else top.members.push(m);
      }
      const rep=new Set();departments.forEach(n=>{rep.add(n.rule);n.children.forEach(c=>rep.add(c.rule))});
      rules.filter(r=>!rep.has(r)&&!hiddenUnit.test(r)).forEach(r=>node(departments,r.slice(r.indexOf(':')+1),r));
      const by=(a,b)=>String(a.name||a.label).localeCompare(String(b.name||b.label),'zh-Hant'),rank=l=>{const i=flat.indexOf(l);return i<0?flat.length:i};
      const fin=n=>({...n,members:[...n.members].sort(by),children:[...n.children.values()].sort(by).map(fin)});
      return [...departments.values()].sort((a,b)=>rank(a.label)-rank(b.label)||by(a,b)).map(fin);
    }
    function mailContacts(extra){
      const seen=new Set(),list=[],add=(name,email,group)=>{const e=String(email||'').trim().toLowerCase();if(!e||seen.has(e))return;seen.add(e);list.push({name:name||e,email:e,group:group||'其他'})};
      for(const r of state.settings){const acc=canonAcc(r['帳號']);if(!acc.includes('@'))continue;const dept=String(r['部門']||'').trim(),grp=String(r['組別']||'').trim();if(hiddenUnit.test(dept)||hiddenUnit.test(grp)||isHiddenPerson(r))continue;add(String(r['顯示名']||r['名字']||'').trim(),acc,grp||dept)}
      for(const entry of extra){const e=emailOf(entry);if(e)add(String(entry).replace(/\s*<.*?>\s*/,'').trim(),e,'其他')}
      return list;
    }
    function ownerNodeHtml(n,ctx,depth=0){
      const ruleOn=Boolean(n.rule)&&ctx.rules.has(n.rule),cov=ctx.parentCovered||ruleOn;
      const head=n.rule?`<label class="cu-all" onclick="event.stopPropagation()"><input type="checkbox" data-cu-rule="${esc(n.rule)}"${cov?' checked':''}${ctx.parentCovered?' disabled':''}>全選</label>`:'';
      const members=n.members.map(m=>{const locked=m.account===ctx.self,on=cov||locked||ctx.owners.has(m.account);return `<label class="cu-check${locked?' is-locked':''}" title="${esc(m.account)}"><input type="checkbox" data-cu-owner="${esc(m.account)}"${on?' checked':''}${locked||cov?' disabled':''}><span>${esc(m.name)}</span></label>`}).join('');
      const kids=n.children.map(c=>ownerNodeHtml(c,{...ctx,parentCovered:cov},depth+1)).join('');
      const key=`o:${n.label}`,open=st2.open.groups.has(key)||ruleOn;
      return `<details class="cu-group${depth?' nested':''}" data-cu-key="${esc(key)}"${open?' open':''}><summary><span>${esc(n.label)}</span>${head}</summary>${members?`<div class="cu-checks">${members}</div>`:''}${kids}${!members&&!kids?'<p class="set-note">目前沒有成員；勾選「全選」後，之後加入的人員會自動取得權限。</p>':''}</details>`;
    }
    function customersHtml(){
      if(!canUseCustomerSettings())return '';
      const names=custNames();
      if(!names.includes(st2.custCurrent))st2.custCurrent=names[0]||'';
      let body='<p class="set-note">你目前沒有任何客戶別的權限。</p>';
      if(st2.custCurrent){
        const v=custValues(st2.custCurrent),self=selfAccount(),tree=orgTree(v.rules);
        const listed=new Set(tree.flatMap(n=>[...n.members,...n.children.flatMap(c=>c.members)]).map(m=>m.account));
        const orphans=v.owners.filter(a=>!listed.has(a)&&a!==self).map(a=>({account:a,name:a}));if(self&&!listed.has(self))orphans.unshift({account:self,name:session().name||self});
        if(orphans.length){const o=tree.find(n=>n.label==='其他');if(o)o.members.push(...orphans);else tree.push({label:'其他',rule:'',members:orphans,children:[]})}
        const ctx={rules:new Set(v.rules),owners:new Set(v.owners),self,parentCovered:false};
        const mailSet=new Set(v.mails.map(emailOf).filter(Boolean)),contacts=mailContacts(v.mails),groups=new Map();
        for(const c of contacts){if(!groups.has(c.group))groups.set(c.group,[]);groups.get(c.group).push(c)}
        const dset=new Set(v.designers);
        body=`<div class="cu-block"><b>權限設定</b><small>勾選的人可以編輯、刪除這個客戶別的案件並寄信。部門或組別按「全選」會套用整個單位，之後新加入的成員也會自動取得權限（與資料庫後台相同）。</small>${tree.map(n=>ownerNodeHtml(n,ctx)).join('')}</div>
          <div class="cu-block"><b>預設信箱</b><small>填完案件後，信件編輯器會自動把勾選的人放進副本（收件的設計師本人會自動略過）。</small>${[...groups.entries()].map(([label,items])=>{const sel=items.filter(c=>mailSet.has(c.email)).length,key=`m:${label}`;return `<details class="cu-group" data-cu-key="${esc(key)}"${st2.open.groups.has(key)||sel?' open':''}><summary><span>${esc(label)}（已選 ${sel}）</span><label class="cu-all" onclick="event.stopPropagation()"><input type="checkbox" data-cu-mail-all="${esc(label)}"${sel===items.length?' checked':''}>全選</label></summary><div class="cu-checks">${items.map(c=>`<label class="cu-check" title="${esc(c.email)}"><input type="checkbox" data-cu-mail="${esc(c.email)}"${mailSet.has(c.email)?' checked':''}><span>${esc(c.name)}</span></label>`).join('')}</div></details>`}).join('')}</div>
          <div class="cu-block"><b>喜愛設定</b><small>前台填單選到這個客戶別時，會自動帶入第一位勾選的設計師。</small><div class="cu-checks">${designerNames().map(n=>`<label class="cu-check"><input type="checkbox" data-cu-designer="${esc(n)}"${dset.has(n)?' checked':''}><span>${esc(n)}</span></label>`).join('')}</div></div>`;
      }
      return `<details class="set-card" data-set-sec="customers"${sectionOpen('customers')}><summary><b>客戶設定</b><span>調整你負責的客戶別：誰也能編輯與寄信、預設副本信箱、喜愛的設計師。</span></summary><div class="set-body">
        <label class="field" style="max-width:320px"><span class="label">客戶別</span><select id="custSelect">${names.map(n=>`<option value="${esc(n)}"${n===st2.custCurrent?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
        <div id="custBody">${body}</div>
        <div class="set-actions"><button type="button" class="btn primary" data-set-save="customers"${st2.busy==='customers'?' disabled':''}>${st2.busy==='customers'?'儲存中…':'儲存'}</button></div></div></details>`;
    }
    function renderSettings(){
      const stage=$('stage');
      if(!loggedIn()){stage.innerHTML=`<div class="page"><h2 class="page-title">設定</h2><div class="notice error" role="alert">請先登入後再使用設定。</div><div class="form-actions"><button type="button" class="btn primary" data-lp-open>登入</button></div></div>`;return}
      if(!st2.loaded){stage.innerHTML=`<div class="page"><h2 class="page-title">設定</h2>${st2.error?`<div class="notice error" role="alert">${esc(st2.error)}</div><div class="form-actions"><button type="button" class="btn" data-set-reload>重新讀取</button></div>`:'<div class="notice">正在讀取你的設定…</div>'}</div>`;if(!st2.error)loadUserSettings();return}
      stage.innerHTML=`<div class="page"><div class="page-top"><div><h2 class="page-title">設定</h2><p class="page-sub">這裡的內容與現行系統的「個人設定」是同一份資料，儲存後兩邊都會更新。</p></div></div>${gmailCardHtml()}${notifyCardHtml()}${profileHtml()}${templatesHtml()}${nicknamesHtml()}${signaturesHtml()}${customersHtml()}<p class="set-status" id="setStatus" role="status"></p></div>`;
    }
    /* 讀取畫面上的編輯內容回 state（切換、新增、刪除前呼叫） */
    function captureSettings(){
      const root=$('stage');if(state.view!=='settings')return;
      const dn=$('setDisplayName');if(dn)st2.display=dn.value;
      const tplRows=[...root.querySelectorAll('[data-tpl-row]')];if(tplRows.length||root.querySelector('[data-set-sec="templates"]')){st2.templates=tplRows.map(r=>({html:r.querySelector('[data-tpl-editor]').innerHTML.trim()}));const c=root.querySelector('input[name="tplDefault"]:checked');if(c)st2.tplDefault=+c.value}
      const nickRows=[...root.querySelectorAll('[data-nick-row]')];if(nickRows.length||root.querySelector('[data-set-sec="nicknames"]'))st2.nicknames=nickRows.map(r=>({name:r.querySelector('[data-nick-name]').value.trim(),nickname:r.querySelector('[data-nick-nick]').value.trim()}));
      const sigRows=[...root.querySelectorAll('[data-sig-row]')];if(sigRows.length||root.querySelector('[data-set-sec="signatures"]')){st2.presets=sigRows.map(r=>({name:r.querySelector('[data-sig-name]').value.trim(),html:r.querySelector('[data-sig-editor]').innerHTML.trim()}));const c=root.querySelector('input[name="sigDefault"]:checked');if(c)st2.presetDefault=+c.value}
      root.querySelectorAll('details[data-set-sec]').forEach(d=>{st2.open[d.dataset.setSec]=d.open});
      root.querySelectorAll('details[data-cu-key]').forEach(d=>{d.open?st2.open.groups.add(d.dataset.cuKey):st2.open.groups.delete(d.dataset.cuKey)});
    }
    function captureCustomerDraft(){
      const body=$('custBody'),name=st2.custCurrent;if(!body||!name||!body.querySelector('[data-cu-owner],[data-cu-mail],[data-cu-designer]'))return;
      const stored=custStored(name),self=selfAccount(),prev=custValues(name);
      const rules=new Set([...stored.rules.filter(r=>hiddenUnit.test(r)),...[...body.querySelectorAll('[data-cu-rule]')].filter(i=>i.checked&&!i.disabled).map(i=>i.dataset.cuRule)]);
      // 被上層規則涵蓋而 disabled 的子規則保留原本的選擇狀態
      [...body.querySelectorAll('[data-cu-rule]')].filter(i=>i.disabled&&prev.rules.includes(i.dataset.cuRule)).forEach(i=>rules.add(i.dataset.cuRule));
      const owners=new Set([...[...body.querySelectorAll('[data-cu-owner]')].filter(i=>i.checked&&!i.disabled).map(i=>i.dataset.cuOwner),...prev.owners.filter(a=>body.querySelector(`[data-cu-owner="${CSS.escape(a)}"]`)?.disabled),...(self?[self]:[])]);
      const mails=[...body.querySelectorAll('[data-cu-mail]:checked')].map(i=>i.dataset.cuMail);
      const picked=[...body.querySelectorAll('[data-cu-designer]:checked')].map(i=>i.dataset.cuDesigner);
      const designers=[...stored.designers.filter(d=>picked.includes(d)),...picked.filter(d=>!stored.designers.includes(d))];
      st2.custDrafts.set(name,{rules:[...rules],owners:[...owners],mails,designers});
    }
    const sameSet=(a,b)=>{const l=new Set(a),r=new Set(b);return l.size===r.size&&[...l].every(v=>r.has(v))};
    function setStatus(msg,err){const el=$('setStatus');if(el){el.textContent=msg;el.style.color=err?'#b42318':'var(--muted)'}toast(msg,err)}
    async function saveSettingsSection(section){
      captureSettings();
      if(st2.busy)return;
      let settings=null,label='';
      if(section==='profile'){
        const name=st2.display.trim();if(!name){toast('請輸入顯示名',true);return}
        settings={displayName:name};label='顯示名';
      }else if(section==='templates'){
        const templates=st2.templates.slice(),defaultTemplate=templates[st2.tplDefault],items=templates.filter(t=>t.html.replace(/<[^>]*>|&nbsp;/g,'').trim());
        if(items.length!==templates.length&&!await emcUI.confirm('有空白的範本，儲存時會略過這些空白範本。要繼續嗎？'))return;if(st2.busy||state.view!=='settings'||st2.templates.length!==templates.length||!templates.every((t,i)=>st2.templates[i]===t))return;
        const map={};items.forEach((t,i)=>{map[`範本 ${i+1}`]=t.html});
        const defIdx=Math.max(0,items.indexOf(defaultTemplate));
        settings={replyTemplates:map,replyTemplateDefault:items.length?`範本 ${defIdx+1}`:''};label=`${items.length} 筆信件範本`;
      }else if(section==='nicknames'){
        const rows=st2.nicknames.filter(n=>n.name||n.nickname);
        if(rows.some(n=>!n.name||!n.nickname)){toast('每一筆對照都要同時填「全名」和「稱呼」',true);return}
        const keys=rows.map(n=>nickKey(n.name));
        if(new Set(keys).size!==keys.length){toast('同一個全名只能設定一個稱呼，請刪掉重複的',true);return}
        settings={nicknameMap:rows.map(n=>({name:n.name,nickname:n.nickname}))};label=`${rows.length} 筆稱呼對照`;
      }else if(section==='signatures'){
        const items=st2.presets.filter(p=>p.html.replace(/<[^>]*>|&nbsp;/g,'').trim());
        if(items.some(p=>!p.name)){toast('請替每一組簽名檔命名',true);return}
        if(new Set(items.map(p=>p.name)).size!==items.length){toast('簽名檔名稱不能重複',true);return}
        const map=Object.fromEntries(items.map(p=>[p.name,p.html])),def=st2.presets[st2.presetDefault];
        settings={signaturePresets:map,signaturePresetDefault:def&&map[def.name]?def.name:(items[0]?.name||'')};label=`${items.length} 組簽名檔`;
      }
      st2.busy=section;renderSettings();
      try{
        if(section==='customers'){
          captureCustomerDraft();const self=selfAccount();let saved=0;
          for(const [name,draft] of [...st2.custDrafts.entries()]){
            const stored=custStored(name),payload={customer:name},w=l=>l.filter(a=>a!==self);
            if(!sameSet(w(draft.owners),w(stored.owners)))payload.owners=draft.owners;
            if(!sameSet(draft.rules,stored.rules))payload.rules=draft.rules;
            if(!sameSet(draft.mails.map(emailOf),stored.mails.map(emailOf)))payload.mails=draft.mails;
            if(draft.designers.join('\n')!==stored.designers.join('\n'))payload.designers=draft.designers;
            if(!('owners' in payload||'rules' in payload||'mails' in payload||'designers' in payload)){st2.custDrafts.delete(name);continue}
            const sent=JSON.stringify(draft),res=await api('saveCustomerSettings',payload);
            if(res.customer)state.customers=sortCustomers([...state.customers.filter(r=>String(r['客戶別']||'').trim()!==name),res.customer]);
            if(JSON.stringify(st2.custDrafts.get(name))===sent)st2.custDrafts.delete(name);if(!res.unchanged)saved++;
          }
          st2.busy='';if(state.view==='settings')renderSettings();setStatus(saved?`已儲存 ${saved} 個客戶設定`:'客戶設定沒有變更');return;
        }
        const data=await api('saveUserSettings',{account:selfAccount(),settings}),saved=data.settings||{};
        if(section==='nicknames')st2.nicknames=normNicknames(saved.nicknameMap??saved['稱呼對照']);
        if(section==='profile'){
          const nm=String(saved.displayName??saved['顯示名']??'').trim();if(!nm||nm!==settings.displayName)throw new Error('後端未回傳已儲存的顯示名');
          try{localStorage.setItem('designRequestEditorDisplayName',nm);sessionStorage.setItem('designRequestEditorDisplayName',nm)}catch(e){}
          st2.display=nm;renderLogin();
        }
        st2.busy='';if(state.view==='settings')renderSettings();setStatus(`已儲存${label}`);
      }catch(err){st2.busy='';if(state.view==='settings')renderSettings();setStatus(`儲存失敗：${err.message}`,true)}
    }
    /* 事件：設定頁 */
    document.addEventListener('mousedown',e=>{if(e.target.closest?.('.mini-tools button,[data-sc-ins],.mini-tools .rc-c,#rcPick button'))e.preventDefault()});
    document.addEventListener('click',async e=>{
      const t=e.target;if(state.view!=='settings')return;
      const sc=t.closest('[data-sc]')?.dataset.sc;
      if(sc){
        const wrap=t.closest('.tpl-row'),ed=wrap?.querySelector('.mini-editor');if(!ed)return;
        if(sc==='colorToggle'){const p=wrap.querySelector('.rc-colors');p.hidden=!p.hidden;return}
        if(sc==='size'||sc==='font'){openFmtMenu(sc,t.closest('[data-sc]'));return}
        if(sc==='ins1'||sc==='ins2'){ed.focus();document.execCommand('insertText',false,sc==='ins1'?'{收件人名}':'{項目細節}');return}
        ed.focus();
        if(sc==='link'){const sel=window.getSelection(),range=sel&&sel.rangeCount?sel.getRangeAt(0).cloneRange():null;const url=await emcUI.prompt('連結網址（https://…）');if(!ed.isConnected||state.view!=='settings'||!range||!ed.contains(range.commonAncestorContainer))return;ed.focus();sel.removeAllRanges();sel.addRange(range);if(url&&/^https?:\/\//i.test(url))document.execCommand('createLink',false,url);return}
        document.execCommand(sc,false,null);return;
      }
      const col=t.closest('[data-sc-color]');if(col){applyEditorColor(col.dataset.rcKind==='bg'?'bg':'tx',col.dataset.scColor);col.closest('.rc-colors').hidden=true;return}
      const ins=t.closest('[data-sc-ins]');if(ins){const ed=ins.closest('.tpl-row').querySelector('.mini-editor');ed.focus();document.execCommand('insertText',false,ins.dataset.scIns);return}
      const save=t.closest('[data-set-save]');if(save){saveSettingsSection(save.dataset.setSave);return}
      if(t.closest('[data-tpl-add]')){captureSettings();st2.templates.push({html:''});renderSettings();return}
      const td=t.closest('[data-tpl-del]');if(td){captureSettings();st2.templates.splice(+td.dataset.tplDel,1);if(st2.tplDefault>=st2.templates.length)st2.tplDefault=0;renderSettings();return}
      if(t.closest('[data-nick-add]')){captureSettings();st2.nicknames.push({name:'',nickname:''});st2.open.nicknames=true;renderSettings();return}
      const nd=t.closest('[data-nick-del]');if(nd){captureSettings();st2.nicknames.splice(+nd.dataset.nickDel,1);renderSettings();return}
      if(t.closest('[data-sig-add]')){captureSettings();st2.presets.push({name:'',html:''});renderSettings();return}
      const sd=t.closest('[data-sig-del]');if(sd){captureSettings();st2.presets.splice(+sd.dataset.sigDel,1);if(st2.presetDefault>=st2.presets.length)st2.presetDefault=0;renderSettings();return}
      if(t.closest('[data-set-reload]')){st2.error='';loadUserSettings(true);renderSettings();return}
      if(t.closest('[data-lp-open]')){startLogin();return}
    });
    document.addEventListener('change',e=>{
      const t=e.target;if(state.view!=='settings')return;
      if(t.id==='custSelect'){captureCustomerDraft();captureSettings();st2.custCurrent=t.value;renderSettings();return}
      if(t.matches?.('[data-cu-rule],[data-cu-owner],[data-cu-mail],[data-cu-designer],[data-cu-mail-all]')){
        const body=$('custBody');
        if(t.matches('[data-cu-mail-all]')){t.closest('details').querySelectorAll('[data-cu-mail]').forEach(b=>{b.checked=t.checked})}
        captureCustomerDraft();captureSettings();renderSettings();
      }
    });
    document.addEventListener('paste',e=>{const ed=e.target.closest?.('.mini-editor');if(!ed)return;/* 保留貼上的格式（例如從 Word／Google 文件貼簽名檔） */});


    /* ---------- 回信：串接既有信件串／回信方式（修改需求信、設計師回覆信、一般回信、直接讀信）——比照舊網站 ---------- */
    const SAFE_TAGS=new Set(['A','B','I','U','S','STRONG','EM','BR','P','DIV','SPAN','UL','OL','LI','TABLE','THEAD','TBODY','TFOOT','TR','TD','TH','IMG','BLOCKQUOTE','H1','H2','H3','H4','H5','H6','FONT','HR','PRE','CODE','SMALL','SUP','SUB','CENTER']);
    const DROP_TAGS=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','LINK','META','BASE','TITLE','NOSCRIPT','SVG','MATH','VIDEO','AUDIO','INPUT','BUTTON','TEXTAREA','SELECT']);
    /** 信件內容一律先經過這個白名單過濾才放進畫面（Worker 不做淨化）。 */
    function sanitizeMailHtml(html,images=[]){
      const doc=new DOMParser().parseFromString(`<body>${String(html||'')}</body>`,'text/html'),cidMap=new Map((images||[]).filter(i=>i&&i.contentId&&/^data:image\//i.test(i.dataUrl||'')).map(i=>[i.contentId,i.dataUrl]));
      const walk=node=>{
        for(const child of [...node.childNodes]){
          if(child.nodeType===8){child.remove();continue}
          if(child.nodeType!==1)continue;
          const tag=child.tagName;
          if(DROP_TAGS.has(tag)){child.remove();continue}
          walk(child);
          if(!SAFE_TAGS.has(tag)){child.replaceWith(...child.childNodes);continue}
          for(const attr of [...child.attributes]){
            const name=attr.name.toLowerCase(),val=attr.value;
            if(name.startsWith('on')||name==='srcdoc'){child.removeAttribute(attr.name);continue}
            if(name==='href'){if(!/^(https?:|mailto:|tel:)/i.test(val.trim()))child.removeAttribute(attr.name);continue}
            if(name==='src'){
              const cid=val.match(/^cid:(.+)$/i);
              if(cid&&cidMap.has(cid[1].replace(/^<|>$/g,'')))child.setAttribute('src',cidMap.get(cid[1].replace(/^<|>$/g,'')));
              else if(!/^data:image\//i.test(val)&&!/^https?:/i.test(val))child.removeAttribute('src');
              continue;
            }
            if(name==='style'){const clean=val.split(';').filter(d=>d.trim()&&!/url\s*\(|expression|behavior|position\s*:\s*(fixed|absolute)/i.test(d)).join(';');clean?child.setAttribute('style',clean):child.removeAttribute('style');continue}
            if(!['alt','title','width','height','colspan','rowspan','align','valign','color','face','size','target','rel','border','cellpadding','cellspacing','bgcolor','dir'].includes(name))child.removeAttribute(attr.name);
          }
          if(tag==='A'&&(/^tel:/i.test(child.getAttribute('href')||'')||/(^|s)[+(]?d[ds()#-+]{6,}$/.test((child.textContent||'').trim())||/[縣市區路街巷號樓]/.test(child.textContent||'')&&/d/.test(child.textContent||''))){child.replaceWith(...child.childNodes);continue}
          if(tag==='A'){child.setAttribute('target','_blank');child.setAttribute('rel','noopener noreferrer')}
          if(tag==='IMG'){child.setAttribute('referrerpolicy','no-referrer');child.setAttribute('loading','lazy')}
        }
      };
      walk(doc.body);return doc.body.innerHTML;
    }
    function parseAddrs(str){
      return String(str||'').split(/,(?![^<]*>)/).map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^"?(.*?)"?\s*<([^>]+)>$/);const email=m?m[2]:x,name=(m&&m[1].trim())||email.replace(/@.*$/,'');return {name,email}});
    }
    const addrHtml=str=>parseAddrs(str).map(a=>`<u class="th-name" title="${esc(a.email)}">${esc(a.name)}</u>`).join('、');
    function threadMessageHtml(m,open,i){
      const th=state.thread,isOpen=th.open&&th.open[i]!==undefined?th.open[i]:open;
      const used=new Set(),html=m.bodyHtml?sanitizeMailHtml(m.bodyHtml,m.images):`<pre class="th-pre">${esc(m.bodyText||m.snippet||'')}</pre>`;
      (m.images||[]).forEach(im=>{if(im.contentId&&String(m.bodyHtml||'').includes(`cid:${im.contentId}`))used.add(im.contentId)});
      const extra=(m.images||[]).filter(im=>!used.has(im.contentId)&&/^data:image\//i.test(im.dataUrl||'')).map(im=>`<img class="th-img" src="${esc(im.dataUrl)}" alt="">`).join('');
      return `<div class="th-card${isOpen?' open':''}" data-th="${i}"><div class="th-head"><span class="th-meta-line"><span class="th-k">寄件人：</span>${addrHtml(m.from)||'（未知）'} <span class="th-k">收件人：</span>${addrHtml(m.to)||'-'}${m.cc?` <span class="th-k">副本人：</span>${addrHtml(m.cc)}`:''} <span class="th-date">${esc(m.date||'')}</span></span><button type="button" class="th-toggle" data-th-toggle="${i}">${isOpen?'收合':'展開'}</button></div>${isOpen?`<div class="th-body">${html}${extra?`<div class="th-imgs">${extra}</div>`:''}</div>`:''}</div>`;
    }
    /* 退信通知的寄件人（mailer-daemon／postmaster）不是真的收件人 */
    const isBounceAddr=v=>/(?:^|[<\s])(?:mailer-daemon|postmaster)@/i.test(String(v||''));
    function threadPanelHtml(readOnly){
      const th=state.thread;if(!th)return '';
      if(th.loading)return '<div class="thread-cards"><div class="notice">正在讀取信件串…</div></div>';
      if(th.error)return `<div class="thread-cards"><div class="notice error" role="alert">讀取信件串失敗：${esc(th.error)}${/Gmail|授權|SCOPE/i.test(th.error)?' <button type="button" class="btn primary" data-gmail-connect style="margin-left:6px">串接 Gmail</button>':''}<button type="button" class="btn" data-thread-retry="${esc(th.id)}" style="margin-left:6px">重新讀取</button>${th.fallback?`<br>收件人先帶入 ${esc(th.fallback)}，沒有帶入副本，寄出前請確認。`:''}</div></div>`;
      const msgs=th.messages||[];
      const bounced=msgs.some(m=>isBounceAddr(m.from));
      return `<div class="thread-cards" aria-label="Gmail 信件串">${th.light?`<div class="notice">為了順利讀取，信件串裡的圖片沒有載入。<button type="button" class="btn" data-thread-retry="${esc(th.id)}" style="margin-left:6px">重新讀取</button></div>`:''}${bounced?'<div class="notice error" role="alert">這條信件串裡有退信通知，先前可能有信沒送達。展開「Mail Delivery」那封可以看是哪個信箱、什麼原因。</div>':''}${msgs.map((m,i)=>threadMessageHtml(m,readOnly?i===0:false,i)).join('')||'<div class="empty">沒有信件</div>'}</div>`;
    }
    /* 讀信件串：連線中斷（Safari 顯示 Load failed）時自動再試兩次，重試不抓圖片，比較快也比較不會再斷。
     * 後端明確拒絕（有 reason，例如沒權限）就不重試。讀取不會寄信也不會改資料，重試是安全的。 */
    async function fetchThread(id,signatureCandidates){
      let last;
      for(const wait of [0,800,2500]){
        if(wait)await new Promise(r=>setTimeout(r,wait));
        try{const data=await api('getCaseMailThread',{caseId:id,signatureCandidates,...(wait?{skipImages:true}:{})});return {...data,light:Boolean(wait&&data.imagesSkipped)}}
        catch(err){last=err;if(err.reason||!loggedIn())break}
      }
      throw last instanceof TypeError?new Error('連線中斷，已自動重試仍讀不到'):last;
    }
    /* 信件串讀不到時的備用收件人：設計師回信給專案負責人、修改需求給設計負責人；設定表找不到信箱就留空，不猜 */
    function replyFallbackTo(d){
      const name=norm(d.row[d.mode==='modification'?'設計負責人':'專案負責人']);if(!name)return '';
      const hits=(state.settings||[]).filter(r=>[r['名字'],r['顯示名']].some(v=>norm(v)===name)&&emailOf(r['帳號']));
      return hits.length===1?withName(emailOf(hits[0]['帳號'])):'';
    }
    document.addEventListener('click',e=>{const b=e.target.closest?.('[data-thread-retry]');if(!b)return;const mail=state.view==='mail'&&state.mail;if(mail)saveMailDraft();loadThread(b.dataset.threadRetry,Boolean(mail));if(mail)showThreadInPlace(false);else if(state.view==='thread')renderThreadPage()});
    async function loadThread(id,applyReply){
      const mine=state.thread={id,loading:true,messages:[],error:''};let applied=false;
      try{
        const sigs=[state.signature,state.gmailSignature,...st2.presets.map(p=>p.html)].filter(Boolean);
        const data=await fetchThread(id,sigs);if(state.thread!==mine)return;
        state.thread={id,loading:false,messages:data.messages||[],suggestedTo:withNames(data.suggestedTo),suggestedCc:withNames(data.suggestedCc),replyFrom:data.replyFrom||'',light:data.light,error:''};
        if(applyReply&&state.mail){if(state.view==='mail')saveMailDraft();const d=state.mail.drafts[state.mail.index];if(d&&d.reply&&d.id===id){if(d.toFallback){if(state.thread.suggestedTo&&d.to===d.toFallback){d.to='';document.querySelectorAll('[data-chip-field="to"] [data-entry]').forEach(x=>x.remove())}d.toFallback=''}if(!d.to&&state.thread.suggestedTo)d.to=state.thread.suggestedTo;if(!d.cc&&state.thread.suggestedCc)d.cc=state.thread.suggestedCc;applied=true}}
      }catch(err){
        if(state.thread!==mine)return;
        state.thread={id,loading:false,messages:[],error:err.message||'讀取失敗'};
        if(applyReply&&state.mail){
          if(state.view==='mail')saveMailDraft();
          const d=state.mail.drafts[state.mail.index];
          if(d&&d.reply&&d.id===id&&!d.sent&&!d.sending){if(!d.to){const to=replyFallbackTo(d);if(to){d.to=d.toFallback=to;applied=true}}if(d.toFallback&&d.to===d.toFallback)state.thread.fallback=d.toFallback}
        }
      }
      if(state.view==='mail'&&state.mail){if(!showThreadInPlace(applied)){if(!applied)saveMailDraft();renderMailKeep()}}
      else if(state.view==='thread')renderThreadPage();
    }
    /* 信件串晚一點才到：只換信件串區塊、補上建議收件人，不重畫編輯框（打字中、注音組字中都不受影響） */
    function showThreadInPlace(applied){
      const box=document.querySelector('#stage .thread-cards'),ed=$('mBody'),d=state.mail.drafts[state.mail.index];
      if(!box||!ed||ed.__d!==d)return false;
      const typing=document.activeElement===ed,top=ed.getBoundingClientRect().top;
      box.outerHTML=threadPanelHtml(false);
      if(applied)for(const f of ['to','cc']){
        const input=document.querySelector(`[data-chip-input="${f}"]`);if(!input||readChips(f).length)continue;
        for(const entry of splitEntries(d[f]).map(x=>x.trim()).filter(Boolean))input.insertAdjacentHTML('beforebegin',chipHtml(entry));
        collapseChips(f);
      }
      if(typing)window.scrollBy(0,ed.getBoundingClientRect().top-top);
      return true;
    }
    function renderThreadPage(){
      const row=allRows().find(r=>idKey(r)===state.thread?.id);
      $('stage').innerHTML=`<div class="page"><div class="page-top"><button type="button" class="back-btn" data-act="back">← 返回案件列表</button><div><h2 class="page-title">讀信</h2><p class="page-sub">${esc(state.thread?.id||'')}｜${esc(row?.['專案名稱']||'')}（唯讀，預設展開首封信）</p></div></div>${threadPanelHtml(true)}</div>`;
    }
    async function openReadThread(id){state.form=null;state.mail=null;state.thread={id,loading:true,messages:[]};show('thread');loadThread(id,false)}
    /* 稱呼對照（個人設定）：案件上的全名 → 回信時要用的暱稱。比對不分大小寫與空白，沒對到就維持原本的名字。 */
    const nickKey=v=>String(v||'').replace(/<[^>]*>|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig,'').replace(/\s+/g,' ').trim().toLowerCase();
    function greetingName(n){
      const raw=String(n||'設計負責人').trim(),key=nickKey(raw);
      const hit=key&&st2.nicknames.find(i=>nickKey(i.name)===key);
      return hit?hit.nickname:raw;
    }
    function designerReplyBody(row,dr){
      const t=st2.templates[st2.tplDefault],details=String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(x=>x&&x!=='急件'&&x!=='急急件').join('、'),name=greetingName(row['專案負責人']);
      let html=t?t.html.replace(/\{收件人名\}/g,esc(name)).replace(/\{項目細節\}/g,esc(details)):'Hi '+esc(name)+',<br><br>附上社群貼文內容，<br>再煩請查收，謝謝。';
      return html+'<br><br>'+drPlaceholders(dr);
    }
    async function startReply(id,mode,opts){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      if(!loggedIn()){toast('請先登入後再回信',true);startLogin();return}
      if(blockIfSending(id))return;
      if(mode==='designer'&&!opts){openDrChooser(id);return}
      if(!st2.loaded&&loggedIn()){try{await loadUserSettings()}catch(err){}for(let i=0;i<30&&st2.loading;i++)await new Promise(r=>setTimeout(r,100))}
      const unsentImgs=Array.isArray(opts&&opts.unsentImgs)?opts.unsentImgs:[];
      const dr=mode==='designer'?{round:opts.round,skip:Boolean(opts.skip),folders:opts.folders||[],fileFolders:{},later:Boolean(opts.later),unsentImgs,pending:!opts.later&&!unsentImgs.length,baseUrls:new Set(((state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===opts.round)?imageList((state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===opts.round)):[]).map(i=>i.url))}:null;
      const tplT=st2.templates[st2.tplDefault],tplBody=nm=>tplT?tplT.html.replace(/\{收件人名\}/g,esc(nm)).replace(/\{項目細節\}/g,esc(String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(x=>x&&x!=='急件'&&x!=='急急件').join('、'))):'',body=mode==='modification'?(tplBody(greetingName(row['設計負責人']))||'Hi '+esc(greetingName(row['設計負責人']))+',<br><br>'):mode==='designer'?designerReplyBody(row,dr):(tplBody(greetingName(row['專案負責人']))||'<br>');
      const d={id,row,to:'',cc:'',subject:'Re: 【'+caseNo(id)+'】'+row['客戶別']+'_'+row['專案名稱'],body,sent:false,reply:true,mode,existing:true,dr};
      state.mail={drafts:[d],index:0,sending:false,sentCount:0,gmailChecked:false};state.form=null;if(dr)drLive.set(`${id}|${dr.round}`,d);show('mail');loadGmailContext();loadThread(id,true);
    }
    /* ---------- 已排程的信件：找回、編輯、取消 ---------- */
    const sched={items:[],loaded:false,at:0,loading:false,caseId:''};
    const schedFor=id=>sched.items.filter(i=>(i.caseIds||[]).includes(String(id)));
    const schedSignature=items=>items.map(i=>`${i.id}@${i.scheduledAt}`).join('|');
    async function refreshSched(force){
      if(!loggedIn()||sched.loading)return;
      if(!force&&Date.now()-sched.at<30000)return;
      sched.loading=true;const before=schedSignature(sched.items);
      try{const data=await api('listPendingScheduledMail');sched.items=Array.isArray(data.items)?data.items:[];sched.loaded=true;sched.at=Date.now()}
      catch(err){/* 讀不到就維持現狀，不打擾使用者 */}
      sched.loading=false;
      if(state.view==='sched')renderSchedPage();
      else if((state.view==='board'||state.view==='projects')&&schedSignature(sched.items)!==before)rerenderList();
    }
    function openSchedPage(id){state.form=null;state.mail=null;sched.caseId=String(id);show('sched')}
    const schedTime=ms=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(Number(ms)));
    const schedLocalInput=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(Number(ms))).replace(' ','T');
    function renderSchedPage(){
      const stage=$('stage'),id=sched.caseId,items=schedFor(id),row=allRows().find(r=>idKey(r)===id);
      const list=(sched.loading&&!sched.loaded)?'<div class="notice">讀取中…</div>':items.length?`<div class="sched-list">${items.map(i=>`<div class="sched-item"><div class="sched-main"><b>${esc(schedTime(i.scheduledAt))}</b> 寄出　<span class="sched-kind">${i.kind==='reply'?'回覆信':'發信'}</span><div class="sched-sub">收件人：${esc(i.to)}${i.subject?`<br>主旨：${esc(i.subject)}`:''}${i.requestedBy?`<br>排程人：${esc(i.requestedBy)}`:''}</div></div><div class="sched-acts"><button type="button" class="btn primary" data-sched="edit" data-sid="${esc(i.id)}">編輯</button><button type="button" class="btn" data-sched="cancel" data-sid="${esc(i.id)}">取消排程</button></div></div>`).join('')}</div>`:'<div class="notice">這個案件目前沒有待寄出的排程信件。</div>';
      stage.innerHTML=`<div class="page"><div class="page-top"><div><h2 class="page-title">已排程的信件</h2><p class="page-sub">案件 ${esc(caseNo(id))}${row?`・${esc(row['客戶別']||'')}_${esc(row['專案名稱']||'')}`:''}。時間到系統會自動寄出；寄出前都可以編輯或取消。</p></div></div>${list}<div class="form-actions"><button type="button" class="btn" data-sched="back">回案件列表</button></div></div>`;
    }
    async function cancelSched(sid){
      if([...outbox].some(d=>d.editSchedId===String(sid))){toast('這封排程的修改還在儲存中，存完再操作');return}
      if(!await emcUI.confirm('確定要取消這封排程信件嗎？取消後不會寄出，也無法復原。',{danger:true,okText:'取消排程'}))return;
      try{await api('cancelScheduledMail',{id:sid});toast('已取消排程，這封信不會寄出')}catch(err){toast(`取消失敗：${err.message}`,true)}
      await refreshSched(true);
    }
    async function editSched(sid){
      try{
        const data=await api('getScheduledMail',{id:sid}),item=data.item||{},id=String(item.caseId||''),row=allRows().find(r=>idKey(r)===id);
        if(!row){toast('找不到這封排程對應的案件',true);return}
        if(blockIfSending(id))return;
        const reply=item.kind==='reply',images={},box=document.createElement('div');
        box.innerHTML=String(item.bodyHtml||'');
        (item.inlineImages||[]).forEach(im=>{images[im.contentId]={contentId:im.contentId,fileName:im.fileName||'照片',mimeType:im.mimeType,base64:im.base64}});
        box.querySelectorAll('img').forEach(img=>{const m=/^cid:(.+)$/.exec(img.getAttribute('src')||''),im=m&&images[m[1]];if(!im)return;img.dataset.gmailInlineImageId=im.contentId;img.src=`data:${im.mimeType};base64,${im.base64}`});
        const sig=String(item.signatureHtml||'').trim();
        if(sig)box.insertAdjacentHTML('beforeend',`<div class="v5-sig">${sig}</div>`);
        const d={id,row,to:item.to||'',cc:item.cc||'',subject:reply?`Re: 【${caseNo(id)}】${row['客戶別']}_${row['專案名稱']}`:(item.subject||''),body:box.innerHTML,images,
          attachments:(item.attachments||[]).map(a=>({fileName:a.fileName,mimeType:a.mimeType,base64:a.base64,size:Math.floor(String(a.base64||'').length*3/4)})),
          sigInserted:Boolean(sig),sent:false,reply,mode:'general',existing:true,scheduleOpen:true,scheduledAt:schedLocalInput(item.scheduledAt),editSchedId:String(sid)};
        state.mail={drafts:[d],index:0,sending:false,sentCount:0,gmailChecked:false};state.form=null;show('mail');loadGmailContext();if(reply)loadThread(id,true);
      }catch(err){toast(`無法開啟這封排程：${err.message}`,true);await refreshSched(true)}
    }
    function openReplyChooser(id,anchor){
      const pop=$('cellPop');state.cellEdit={id,field:'reply'};
      const opt=(m,label,desc)=>`<button type="button" class="option reply-opt" data-reply-method="${m}"><span>${label}</span><small>${desc}</small></button>`;
      pop.innerHTML=`<h3>回信方式</h3><div class="option-list reply-list">${opt('modification','填寫修改需求信','撰寫這次的修改需求，內容會自動記錄進「修改紀錄」，並帶動輪次跳到一修／二修…')}${opt('designer','設計師回覆信','先選擇 NAS 資料夾或電腦檔案，備份後直接帶入設計圖與 NAS 路徑')}${opt('general','一般回信','直接開啟信件編輯器，內容手動填寫')}${opt('read','直接讀信','只閱讀這條信件串，預設展開首封信')}</div>`;
      pop.hidden=false;
      const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
      pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
      pop.style.top=(r.bottom+8+h>innerHeight?Math.max(8,r.top-h-8):r.bottom+8)+'px';
    }
    /* 設計師帳號的 Machi／管理者：案件還沒有信件串時，可以選擇「串接既有信件」或「發新信」 */
    function openMailChoice(id,anchor){
      const pop=$('cellPop');state.cellEdit={id,field:'mailchoice'};
      const opt=(m,label,desc)=>`<button type="button" class="option reply-opt" data-mail-choice="${m}"><span>${label}</span><small>${desc}</small></button>`;
      pop.innerHTML=`<h3>這個案件要…</h3><div class="option-list reply-list">${opt('bind','串接既有信件','這個案件的信已經寄過了，把 Gmail 裡既有的信件串綁到這個案件')}${opt('send','發送需求信','用系統開啟信件編輯器，寄出這個案件的需求信（可合併同客戶的其他案件）')}</div><button type="button" class="btn" data-cp-close style="margin-top:10px">取消</button>`;
      pop.hidden=false;
      const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
      pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
      pop.style.top=(r.bottom+8+h>innerHeight?Math.max(8,r.top-h-8):r.bottom+8)+'px';
    }
    /* 串接既有信件串（設計部：案件沒有 Gmail 信件串時） */
    document.addEventListener('click',e=>{
      const tg=e.target.closest?.('[data-th-toggle]');if(!tg)return;
      const i=+tg.dataset.thToggle,th=state.thread;if(!th)return;th.open=th.open||{};
      const card=tg.closest('.th-card'),cur=card.classList.contains('open');th.open[i]=!cur;
      if(state.view==='mail'){saveMailDraft();renderMail()}else renderThreadPage();
    });
    const bind={id:'',query:'',loading:false,threads:[],error:'',manual:false};
    function openBindModal(id){
      if(!loggedIn()){toast('請先登入',true);startLogin();return}
      Object.assign(bind,{id,query:id,loading:true,threads:[],error:'',manual:false});$('bindModal').hidden=false;renderBind();runBindSearch(id,id);
    }
    function closeBindModal(){$('bindModal').hidden=true}
    async function runBindSearch(id,query){
      bind.query=query;bind.loading=true;bind.error='';renderBind();
      try{const data=await api('searchGmailThreads',{caseId:id,query});bind.threads=Array.isArray(data.threads)?data.threads:[]}catch(err){bind.error=err.message||'搜尋失敗'}
      bind.loading=false;renderBind();
    }
    function renderBind(){
      const body=$('bindBody');
      if(bind.manual){body.innerHTML=`<p class="ai-sub">到 Gmail 開啟那封信 → 右上角「更多」（⋮）→「顯示原始內容」，複製「Message-ID」貼在下面。</p><form id="bindManualForm" class="mm-form"><input class="input" name="mid" placeholder="例如：<abc123@mail.gmail.com>" required><div class="ai-actions"><button type="button" class="btn" data-bind="back">返回搜尋</button><button type="submit" class="btn primary">綁定</button></div></form>`;return}
      const list=bind.loading?'<p class="ai-sub">正在搜尋「'+esc(bind.query)+'」…</p>':bind.error?`<div class="notice error">搜尋失敗：${esc(bind.error)}</div>`:bind.threads.length?`<div class="option-list reply-list">${bind.threads.map(t=>`<button type="button" class="option reply-opt" data-bind-thread="${esc(t.threadId)}"><span>${esc(t.subject||'（沒有主旨）')}</span><small>${esc(t.from||'未知寄件人')}${t.date?`｜${esc(t.date)}`:''}${t.count?`｜符合 ${esc(t.count)} 封`:''}</small></button>`).join('')}</div>`:`<p class="ai-sub">沒有找到符合「${esc(bind.query)}」的信件，可以換個關鍵字重新搜尋，或改用手動輸入 Message-ID。</p>`;
      body.innerHTML=`<p class="ai-sub">用你登入帳號的 Gmail 搜尋往來信件，點選要串接的信件串即可。</p><div class="bind-search"><input class="input" id="bindQuery" value="${esc(bind.query)}" placeholder="搜尋關鍵字（案件編號、專案名稱…）"><button type="button" class="btn" data-bind="search">搜尋</button></div>${list}<div class="ai-actions"><button type="button" class="btn" data-bind="manual">手動輸入 Message-ID</button><button type="button" class="btn" data-bind="close">關閉</button></div>`;
    }
    const binding=new Set();
    async function doBind(payload){
      const id=bind.id;if(binding.has(id)){toast('這件案件正在串接中，請稍候');return}
      binding.add(id);
      try{
        const data=await api('bindExistingThread',{caseId:id,...payload});
        applyLocalEdit(id,{'Gmail信件串ID':data.threadId||payload.threadId||'bound'});
        if(bind.id===id)closeBindModal();refreshView();toast(`${caseNo(id)} 已成功串接既有信件串，現在可以直接回信了`);
      }catch(err){toast(`${caseNo(id)} 串接失敗：${err.message}`,true)}
      finally{binding.delete(id)}
    }
    document.addEventListener('click',e=>{
      const t=e.target;
      const mc=t.closest('[data-mail-choice]')?.dataset.mailChoice;
      if(mc&&state.cellEdit?.field==='mailchoice'){const id=state.cellEdit.id;closeCellPop();if(mc==='bind')openBindModal(id);else startRowMail(id,false);return}
      const rm=t.closest('[data-reply-method]')?.dataset.replyMethod;
      if(rm&&state.cellEdit?.field==='reply'){const id=state.cellEdit.id;closeCellPop();if(rm==='read')openReadThread(id);else if(rm==='designer')openDrChooser(id);else startReply(id,rm);return}
      const bt=t.closest('[data-bind-thread]');if(bt){doBind({threadId:bt.dataset.bindThread});return}
      const ba=t.closest('[data-bind]')?.dataset.bind;
      if(ba==='close'||t.id==='bindModal'){closeBindModal();return}
      if(ba==='search'){runBindSearch(bind.id,($('bindQuery')?.value||'').trim()||bind.id);return}
      if(ba==='manual'){bind.manual=true;renderBind();return}
      if(ba==='back'){bind.manual=false;renderBind();return}
    });
    document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bindQuery'){e.preventDefault();runBindSearch(bind.id,e.target.value.trim()||bind.id)}});
    document.addEventListener('submit',e=>{if(e.target.id==='bindManualForm'){e.preventDefault();doBind({messageId:String(e.target.elements.mid.value||'').trim()})}});

    /* 選擇聯絡人（收件人／副本） */
    const cp={target:'to',q:''};
    function contactEmailsIn(field){return new Set(readChips(field).map(e=>emailOf(e)))}
    function renderContacts(){
      const body=$('contactBody');if(!body)return;
      const have=contactEmailsIn(cp.target),q=norm(cp.q),all=mailContacts([...readChips(cp.target)]);
      const groups=new Map();for(const c of all){if(q&&!norm(c.name+c.email+c.group).includes(q))continue;if(!groups.has(c.group))groups.set(c.group,[]);groups.get(c.group).push(c)}
      body.innerHTML=`<input class="input" id="contactSearch" type="search" placeholder="搜尋姓名或信箱" value="${esc(cp.q)}" autocomplete="off">${[...groups.entries()].map(([label,items])=>{const sel=items.filter(c=>have.has(c.email)).length;return `<details class="cu-group" open><summary><span>${esc(label)}（已選 ${sel}）</span><label class="cu-all" onclick="event.stopPropagation()"><input type="checkbox" data-ct-all="${esc(label)}"${sel===items.length?' checked':''}>全選</label></summary><div class="cu-checks">${items.map(c=>`<label class="cu-check" title="${esc(c.email)}"><input type="checkbox" data-ct="${esc(c.email)}" data-ct-name="${esc(c.name)}"${have.has(c.email)?' checked':''}><span>${esc(c.name)}</span></label>`).join('')}</div></details>`}).join('')||'<p class="set-note">沒有符合的聯絡人</p>'}`;
      const s=$('contactSearch');if(s&&document.activeElement===document.body){/* keep */}
    }
    function setChip(field,email,name,on){
      const box=document.querySelector(`[data-chip-field="${field}"]`),input=box.querySelector('[data-chip-input]');
      const existing=[...box.querySelectorAll('[data-entry]')].find(c=>emailOf(c.dataset.entry)===email);
      if(on&&!existing)input.insertAdjacentHTML('beforebegin',chipHtml(`${name} <${email}>`));
      if(!on&&existing)existing.remove();
      collapseChips(field);
    }
    function collapseChips(field){
      const box=document.querySelector(`[data-chip-field="${field}"]`);if(!box)return;
      const chips=[...box.querySelectorAll('.chip-r')],limit=3,more=box.querySelector('.chip-more');
      const expanded=box.dataset.expanded==='1';
      chips.forEach((c,i)=>c.classList.toggle('is-hidden',!expanded&&i>=limit));
      if(chips.length>limit){const label=expanded?'收合':`+${chips.length-limit} 位`;if(more)more.textContent=label;else box.querySelector('[data-chip-input]').insertAdjacentHTML('beforebegin',`<button type="button" class="chip-more" data-chip-more="${field}">${label}</button>`)}
      else more?.remove();
    }
    function openContactPicker(field){cp.target=field;cp.q='';$('contactTitle').textContent=field==='to'?'選擇收件人':'選擇副本';renderContacts();$('contactModal').hidden=false}
    function closeContactPicker(){$('contactModal').hidden=true;collapseChips('to');collapseChips('cc')}
    document.addEventListener('click',e=>{
      const t=e.target;
      const pb=t.closest('[data-pick-contact]');if(pb){openContactPicker(pb.dataset.pickContact);return}
      const mb=t.closest('[data-chip-more]');if(mb){const box=document.querySelector(`[data-chip-field="${mb.dataset.chipMore}"]`);box.dataset.expanded=box.dataset.expanded==='1'?'0':'1';collapseChips(mb.dataset.chipMore);return}
      if(t.closest('[data-contact-close]')||t.id==='contactModal'){closeContactPicker();return}
    });
    document.addEventListener('change',e=>{
      const t=e.target;
      if(t.matches?.('[data-ct]')){setChip(cp.target,t.dataset.ct,t.dataset.ctName,t.checked);renderContacts();return}
      if(t.matches?.('[data-ct-all]')){t.closest('details').querySelectorAll('[data-ct]').forEach(b=>{if(b.checked!==t.checked)setChip(cp.target,b.dataset.ct,b.dataset.ctName,t.checked)});renderContacts()}
    });
    const contactSearchRun=t=>{cp.q=t.value;const pos=t.selectionStart;renderContacts();const s=$('contactSearch');s.focus();s.setSelectionRange(pos,pos)};
    /* 輸入法組字中不重畫（搜尋框會被換掉，組字視窗消失）；組字結束再搜尋 */
    document.addEventListener('input',e=>{if(e.target.id==='contactSearch'&&!e.isComposing)contactSearchRun(e.target)});
    document.addEventListener('compositionend',e=>{if(e.target.id==='contactSearch')contactSearchRun(e.target)},true);
    /* ---------- 信件編輯器（沿用舊系統功能：收件人標籤、完整工具列、插入照片／附件／簽名檔、指定排程、合併信件、上一封／下一封） ---------- */
    /* 文字與背景顏色：比照 Gmail／舊版網站，左邊「背景顏色」（螢光筆）、右邊「文字顏色」，兩邊用同一組 64 色 */
    const RC_COLORS=[
      '#000000','#434343','#666666','#999999','#cccccc','#d9d9d9','#efefef','#ffffff',
      '#ff0000','#ff9900','#ffff00','#00ff00','#00ffff','#0000ff','#9900ff','#ff00ff',
      '#f4cccc','#fce5cd','#fff2cc','#d9ead3','#d0e0e3','#c9daf8','#d9d2e9','#ead1dc',
      '#ea9999','#f9cb9c','#ffe599','#b6d7a8','#a2c4c9','#9fc5e8','#b4a7d6','#d5a6bd',
      '#e06666','#f6b26b','#ffd966','#93c47d','#76a5af','#6fa8dc','#8e7cc3','#c27ba0',
      '#cc0000','#e69138','#f1c232','#6aa84f','#45818e','#3d85c6','#674ea7','#a64d79',
      '#990000','#b45f06','#bf9000','#38761d','#134f5c','#0b5394','#351c75','#741b47',
      '#660000','#783f04','#7f6000','#274e13','#0c343d','#073763','#20124d','#4c1130'];
    const rcCheck=hex=>{const v=parseInt(hex.slice(1),16),r=(v>>16)&255,g=(v>>8)&255,b=v&255;return (.299*r+.587*g+.114*b)>175?'#111':'#fff'};
    /* 套色：選取範圍若跨過 contenteditable=false 的區塊（設計圖／NAS 路徑），Chromium 會回報成功卻沒改內容，所以依唯讀區塊切開再分段套用（沿用舊版寫法） */
    function applyEditorColor(kind,color){
      const sel=window.getSelection();if(!sel.rangeCount)return;
      const original=sel.getRangeAt(0).cloneRange(),start=original.startContainer.nodeType===1?original.startContainer:original.startContainer.parentElement;
      const editor=start&&start.closest('[contenteditable="true"]');
      const run=()=>{if(kind==='bg'){if(!document.execCommand('hiliteColor',false,color))document.execCommand('backColor',false,color)}else document.execCommand('foreColor',false,color)};
      if(!editor||!editor.contains(original.endContainer)){run();return}
      const ranges=[],remaining=original.cloneRange();
      const locked=[...editor.querySelectorAll('[contenteditable="false"]')].filter(n=>!n.parentElement.closest('[contenteditable="false"]'));
      for(const node of locked){
        if(!remaining.intersectsNode(node))continue;
        const before=remaining.cloneRange();before.setEndBefore(node);if(!before.collapsed)ranges.push(before);
        if(node.contains(remaining.endContainer)){remaining.collapse(false);break}
        remaining.setStartAfter(node);
      }
      if(!remaining.collapsed||original.collapsed)ranges.push(remaining);
      for(const range of ranges.reverse()){sel.removeAllRanges();sel.addRange(range);run()}
    }
    const IMG_TYPES=new Set(['image/jpeg','image/png','image/webp','image/gif']);
    const splitEntries=text=>String(text||'').split(/[,;，；]\s*(?![^<]*>)/).map(x=>x.trim()).filter(Boolean);
    const entryLabel=entry=>{const m=entry.match(/^(.*?)\s*<([^>]+)>$/);return m&&m[1].trim()?`${m[1].trim()}`:entry};
    const validEntry=entry=>/[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/.test(entry);
    const chipHtml=entry=>`<span class="chip-r" data-entry="${esc(entry)}" title="${esc(entry)}">${esc(entryLabel(entry))}<button type="button" data-chip-del aria-label="移除">×</button></span>`;
    function chipFieldHtml(field,list,placeholder){return `<div class="chip-field" data-chip-field="${field}">${list.map(chipHtml).join('')}<input data-chip-input="${field}" placeholder="${placeholder}" autocomplete="off" inputmode="email"></div>`}
    function commitChipInput(input){
      const field=input.closest('[data-chip-field]');let ok=true;
      for(const raw of splitEntries(input.value)){const entry=raw.trim();if(!validEntry(entry)){ok=false;continue}
        const have=[...field.querySelectorAll('[data-entry]')].some(c=>c.dataset.entry.toLowerCase()===entry.toLowerCase());
        if(!have)input.insertAdjacentHTML('beforebegin',chipHtml(entry))}
      input.value=ok?'':input.value;return ok;
    }
    const readChips=field=>[...document.querySelectorAll(`[data-chip-field="${field}"] [data-entry]`)].map(c=>c.dataset.entry);
    let mailRange=null;
    const newCid=()=>`v5img${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}@emc`;
    function saveMailRange(){const sel=getSelection(),ed=$('mBody');if(sel&&sel.rangeCount&&ed&&ed.contains(sel.anchorNode))mailRange=sel.getRangeAt(0).cloneRange()}
    function restoreMailRange(){const ed=$('mBody');ed.focus();const sel=getSelection();let r=mailRange;if(!r||!ed.contains(r.startContainer)||!ed.contains(r.endContainer)){r=document.createRange();r.selectNodeContents(ed);r.collapse(false)}sel.removeAllRanges();sel.addRange(r)}
    const fileToBase64=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(new Error(`${file.name} 讀取失敗`));r.readAsDataURL(file)});
    function fmtSize(n){return n>=1048576?`${(n/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(n/1024))} KB`}
    /* ---------- 信件內文圖片：點圖片出現大小選單（小／中／大／最適大小／原始大小／移除）、拖曳圖片換位置、從電腦拖圖進來 ---------- */
    const MAIL_IMG_SIZES=[{key:'small',label:'小',width:160},{key:'medium',label:'中',width:320},{key:'large',label:'大',width:480},{key:'fit',label:'最適大小'},{key:'original',label:'原始大小'}];
    let imgMenu=null,imgTarget=null,imgDragged=null,imgCaret=null;
    function setMailImgWidth(img,size){
      let w='';
      if(size==='fit')w='100%';else if(size==='original')w=img.naturalWidth?`${img.naturalWidth}px`:'';else if(Number(size)>0)w=`${Math.round(Number(size))}px`;
      if(!w)return;
      img.style.width=w;img.style.maxWidth='100%';img.style.height='auto';
      if(/px$/.test(w))img.setAttribute('width',String(parseInt(w,10)));else img.removeAttribute('width');
    }
    function mailImgSizeKey(img){
      const w=String(img.style.width||'');if(w==='100%')return 'fit';
      const px=parseInt(w,10),preset=MAIL_IMG_SIZES.find(x=>x.width===px);
      return preset?preset.key:(px&&px===img.naturalWidth?'original':'');
    }
    function imgMenuEl(){
      if(imgMenu)return imgMenu;
      const m=document.createElement('div');m.className='rc-img-menu';m.setAttribute('role','toolbar');m.setAttribute('aria-label','圖片大小');m.hidden=true;
      m.innerHTML=MAIL_IMG_SIZES.map(x=>`<button type="button" data-img-size="${x.key}">${x.label}</button>`).join('')+'<span class="rc-img-div" aria-hidden="true"></span><button type="button" data-img-size="remove" class="rm">移除</button>';
      m.addEventListener('mousedown',e=>e.preventDefault());
      m.addEventListener('click',e=>{
        const b=e.target.closest('[data-img-size]'),img=imgTarget;
        if(!b||!img||!img.isConnected){imgMenuClose();return}
        const key=b.dataset.imgSize,ed=$('mBody');
        if(key==='remove'){imgMenuClose();img.remove();if(ed)ed.focus();saveMailDraft();return}
        const sz=MAIL_IMG_SIZES.find(x=>x.key===key);setMailImgWidth(img,sz&&sz.width?sz.width:key);imgMenuPlace(img);imgMenuMark(img);saveMailDraft();
      });
      document.body.appendChild(m);imgMenu=m;return m;
    }
    function imgMenuMark(img){const k=mailImgSizeKey(img);imgMenu&&imgMenu.querySelectorAll('[data-img-size]').forEach(b=>b.classList.toggle('on',b.dataset.imgSize===k))}
    function imgMenuPlace(img){
      const m=imgMenuEl(),r=img.getBoundingClientRect(),g=8;m.hidden=false;
      const w=m.offsetWidth,h=m.offsetHeight,left=Math.max(g,Math.min(r.left,innerWidth-w-g)),below=r.bottom+6,top=below+h<=innerHeight-g?below:Math.max(g,r.top-h-6);
      m.style.left=`${Math.round(left)}px`;m.style.top=`${Math.round(top)}px`;
    }
    function imgMenuOpen(img){
      document.querySelectorAll('#mBody img.is-image-selected').forEach(x=>{if(x!==img)x.classList.remove('is-image-selected')});
      imgTarget=img;img.classList.add('is-image-selected');
      const r=document.createRange();r.selectNode(img);const sel=getSelection();sel.removeAllRanges();sel.addRange(r); // 選取整張圖，按倒退鍵／Delete 就能刪除
      imgMenuPlace(img);imgMenuMark(img);
    }
    function imgMenuClose(){if(imgMenu)imgMenu.hidden=true;if(imgTarget)imgTarget.classList.remove('is-image-selected');imgTarget=null}
    function imgDropRange(ed,x,y){
      let r=null;
      if(document.caretRangeFromPoint)r=document.caretRangeFromPoint(x,y);
      else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(p){r=document.createRange();r.setStart(p.offsetNode,p.offset);r.collapse(true)}}
      if(!r||!ed.contains(r.commonAncestorContainer))return null;
      const el=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
      if(el&&el.closest('[contenteditable="false"]'))return null; // 不能放進設計圖／NAS 路徑等唯讀區塊
      return r;
    }
    function imgCaretShow(range){
      if(!imgCaret){imgCaret=document.createElement('div');imgCaret.className='rc-img-caret';document.body.appendChild(imgCaret)}
      const rects=range.getClientRects(),rect=rects.length?rects[0]:(range.startContainer.nodeType===1?range.startContainer.getBoundingClientRect():null);
      if(!rect){imgCaretHide();return}
      imgCaret.style.left=`${Math.round(rect.left)}px`;imgCaret.style.top=`${Math.round(rect.top)}px`;imgCaret.style.height=`${Math.max(18,Math.round(rect.height))}px`;imgCaret.hidden=false;
    }
    function imgCaretHide(){if(imgCaret)imgCaret.hidden=true}
    document.addEventListener('click',e=>{
      const ed=e.target.closest?.('#mBody');
      if(ed&&ed.getAttribute('contenteditable')==='true'){const img=e.target.closest('img');if(img&&ed.contains(img)){imgMenuOpen(img);return}}
      if(!e.target.closest?.('.rc-img-menu'))imgMenuClose();
    });
    document.addEventListener('keydown',e=>{if(imgTarget&&!['Shift','Meta','Control','Alt'].includes(e.key))imgMenuClose()},true);
    window.addEventListener('scroll',()=>{if(imgTarget)imgMenuPlace(imgTarget)},true);
    window.addEventListener('resize',()=>{if(imgTarget)imgMenuPlace(imgTarget)});
    document.addEventListener('dragstart',e=>{
      const ed=e.target.closest?.('#mBody'),img=e.target.closest?.('img');
      if(!ed||!img||!ed.contains(img))return;
      imgMenuClose();imgDragged={img,ed};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','')}catch(err){}
    });
    document.addEventListener('dragend',()=>{imgDragged=null;imgCaretHide();const ed=$('mBody');if(ed)ed.classList.remove('is-image-dragover')});
    document.addEventListener('dragover',e=>{
      const ed=e.target.closest?.('#mBody');if(!ed||ed.getAttribute('contenteditable')!=='true')return;
      if(imgDragged&&imgDragged.ed===ed){ // 先判斷是不是自己的圖在拖：瀏覽器拖圖片時也會帶 Files，走外部檔案那段會多複製一張
        const r=imgDropRange(ed,e.clientX,e.clientY);if(!r){imgCaretHide();return}
        e.preventDefault();e.dataTransfer.dropEffect='move';imgCaretShow(r);return;
      }
      if([...(e.dataTransfer?.types||[])].includes('Files')){e.preventDefault();ed.classList.add('is-image-dragover')}
    });
    document.addEventListener('dragleave',e=>{const ed=e.target.closest?.('#mBody');if(ed&&!ed.contains(e.relatedTarget)){ed.classList.remove('is-image-dragover');imgCaretHide()}});
    document.addEventListener('drop',e=>{
      const ed=e.target.closest?.('#mBody');if(!ed||ed.getAttribute('contenteditable')!=='true')return;
      ed.classList.remove('is-image-dragover');imgCaretHide();
      if(imgDragged&&imgDragged.ed===ed){
        e.preventDefault();const img=imgDragged.img;imgDragged=null;
        const r=imgDropRange(ed,e.clientX,e.clientY);if(!r||img.contains(r.startContainer))return;
        r.insertNode(img);ed.focus();saveMailDraft();return;
      }
      const files=[...(e.dataTransfer?.files||[])].filter(f=>f.type.startsWith('image/'));
      if(!files.length)return;
      e.preventDefault();
      const r=imgDropRange(ed,e.clientX,e.clientY);if(r){mailRange=r.cloneRange()}
      insertMailImages(files);
    });
    /** 放進信件的圖片先縮小：最長邊 1600px、JPEG 品質 82（跟 NAS 備份的縮圖同一個尺寸等級）；GIF 保留動畫不處理，
     * 本來就夠小的（≤900KB 且最長邊 ≤1600px）原樣放入。透明背景的 PNG 縮小後會以白底呈現。解不開的圖回傳 null 走原檔。 */
    async function shrinkMailImage(file){
      if(file.type==='image/gif')return null;
      const url=URL.createObjectURL(file);
      try{
        const img=await new Promise((ok,bad)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>bad(new Error('decode'));i.src=url});
        const w=img.naturalWidth,h=img.naturalHeight,scale=Math.min(1,1600/Math.max(w,h));
        if(!w||!h||(scale===1&&file.size<=900*1024))return null;
        const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale));
        const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(img,0,0,cv.width,cv.height);
        const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.82));
        if(!blob||(scale===1&&blob.size>=file.size))return null;
        return {blob,fileName:(file.name||'照片').replace(/\.[^.\/]+$/,'')+'.jpg'};
      }catch(e){return null}finally{URL.revokeObjectURL(url)}
    }
    async function insertMailImages(files){
      const m=state.mail,d=m.drafts[m.index];d.images=d.images||{};let added=0;
      for(const file of [...files]){
        if(!IMG_TYPES.has(file.type)){toast(`${file.name}：照片僅支援 JPG、PNG、WebP、GIF`,true);continue}
        if(file.size>40*1024*1024){toast(`${file.name} 超過 40 MB，請先壓縮後再放入`,true);continue}
        const small=await shrinkMailImage(file),use=small?small.blob:file,name=small?small.fileName:(file.name||'照片');
        if(use.size>8*1024*1024){toast(`${file.name} 超過 8 MB，請壓縮後再放入`,true);continue}
        const dataUrl=await fileToBase64(use),id=newCid(),mime=small?'image/jpeg':file.type;
        d.images[id]={contentId:id,fileName:name,mimeType:mime,base64:dataUrl.slice(dataUrl.indexOf(',')+1)};
        restoreMailRange();document.execCommand('insertHTML',false,`<img src="${dataUrl}" alt="${esc(name)}" data-gmail-inline-image-id="${id}" style="width:320px;max-width:100%">`);saveMailRange();added++;
      }
      if(added)toast(`已放入 ${added} 張照片（寄出時以內嵌方式附上）`);
    }
    async function addMailAttachments(files){
      const m=state.mail,d=m.drafts[m.index];d.attachments=d.attachments||[];
      let total=d.attachments.reduce((n,a)=>n+a.size,0);
      for(const file of [...files]){
        if(file.size>15*1024*1024){toast(`${file.name} 超過 15 MB，請改用雲端連結分享`,true);continue}
        if(total+file.size>15*1024*1024){toast('附加檔案總量不可超過 15 MB',true);break}
        const dataUrl=await fileToBase64(file);total+=file.size;
        d.attachments.push({fileName:file.name,mimeType:file.type||'application/octet-stream',size:file.size,base64:dataUrl.slice(dataUrl.indexOf(',')+1)});
      }
      saveMailDraft();renderMail();
    }
    function saveMailDraft(){
      const m=state.mail;if(!m)return '';const d=m.drafts[m.index],ed=$('mBody');if(!ed)return '';
      let bad='';
      for(const f of ['to','cc']){const input=document.querySelector(`[data-chip-input="${f}"]`);if(input&&input.value.trim()&&!commitChipInput(input))bad=`${f==='to'?'收件人':'副本'}「${input.value.trim()}」不是有效的信箱`}
      d.to=readChips('to').join(', ');d.cc=readChips('cc').join(', ');d.subject=$('mSubject').value.trim();{const md=$('mModDate');if(md)d.modDate=md.value}d.body=ed.innerHTML;
      d.sigInserted=Boolean(ed.querySelector('.v5-sig'));
      const sch=$('mSchedule');if(sch)d.scheduledAt=sch.value||d.scheduledAt||'';
      return bad;
    }
    const toIso=local=>`${String(local).slice(0,16)}:00+08:00`;
    function mailMinLocal(){const t=new Date(Date.now()+3*60000);return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t).replace(' ','T')}
    /* ---------- 排程時間選擇：常用時間一鍵選、日期＋時分下拉、即時顯示「將於…寄出」 ---------- */
    const SCH_WEEK=['日','一','二','三','四','五','六'];
    const taipeiNowLocal=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
    const schFake=local=>Date.parse(`${local}:00Z`),schLocal=ms=>new Date(ms).toISOString().slice(0,16);
    function schedulePresets(){
      const now=schFake(taipeiNowLocal()),day=86400000,at=(n,hm)=>`${schLocal(now+n*day).slice(0,10)}T${hm}`,dow=new Date(now).getUTCDay(),toMon=((8-dow)%7)||7;
      return [['1 小時後',schLocal(Math.ceil((now+3600000)/300000)*300000)],['今天 17:00',at(0,'17:00')],['明天 09:00',at(1,'09:00')],['明天 14:00',at(1,'14:00')],['下週一 09:00',at(toMon,'09:00')]]
        .filter(([,v])=>schFake(v)>=now+4*60000);
    }
    function schedSummary(local){
      if(!local)return {text:'請選擇寄出時間：點上面的常用時間，或自己挑日期與時間',cls:'empty'};
      const t=schFake(local),now=schFake(taipeiNowLocal());
      if(t<now+3*60000)return {text:'這個時間已經過了或太近，請選 3 分鐘以後的時間',cls:'warn'};
      const [y,m,d]=local.slice(0,10).split('-'),w=SCH_WEEK[new Date(t).getUTCDay()],diff=Math.round((schFake(local.slice(0,10)+'T00:00')-schFake(taipeiNowLocal().slice(0,10)+'T00:00'))/86400000);
      const rel=diff===0?'（今天）':diff===1?'（明天）':diff===2?'（後天）':'';
      return {text:`將於 ${y}/${m}/${d}（週${w}）${local.slice(11)} 寄出${rel}，時間到系統會自動寄出`,cls:''};
    }
    function schedulePickerHtml(d){
      const cur=d.scheduledAt||'',date=cur.slice(0,10),hh=cur.slice(11,13),mm=cur.slice(14,16),sum=schedSummary(cur),today=taipeiNowLocal().slice(0,10);
      const opt=(v,label,sel)=>`<option value="${v}"${sel?' selected':''}>${label}</option>`;
      const hours=[opt('','時',!hh),...Array.from({length:24},(_,i)=>{const v=String(i).padStart(2,'0');return opt(v,v,v===hh)})].join('');
      const mins=[opt('','分',!mm),...Array.from({length:12},(_,i)=>{const v=String(i*5).padStart(2,'0');return opt(v,v,v===mm)}),...(mm&&+mm%5?[opt(mm,mm,true)]:[])].join('');
      return `<div class="schedule-row sch2"><div class="sch-title">寄出時間（台北時間）</div>
        <div class="sch-chips">${schedulePresets().map(([label,v])=>`<button type="button" class="sch-chip${v===cur?' on':''}" data-sch-chip="${v}">${label}</button>`).join('')}</div>
        <div class="sch-pick"><input type="date" id="mSchDate" min="${today}" value="${esc(date)}" aria-label="日期"><select id="mSchHour" aria-label="時">${hours}</select><span>：</span><select id="mSchMin" aria-label="分">${mins}</select></div>
        <div class="sch-summary ${sum.cls}" id="mSchSummary" aria-live="polite">${esc(sum.text)}</div>
        <input type="hidden" id="mSchedule" value="${esc(cur)}">
        <div>${d.editSchedId?'':'<button type="button" class="btn" data-mail="schedule-clear">取消排程</button> '}<span class="sch-note">排程信由系統保管，時間到才寄出，不會出現在 Gmail 草稿匣。</span></div></div>`;
    }
    function setScheduleLocal(local){
      const m=state.mail,d=m&&m.drafts[m.index];if(!d)return;
      d.scheduledAt=local;
      const hid=$('mSchedule');if(hid)hid.value=local;
      const dt=$('mSchDate'),hr=$('mSchHour'),mn=$('mSchMin');
      if(dt)dt.value=local.slice(0,10);if(hr)hr.value=local.slice(11,13);
      if(mn){if(local&&![...mn.options].some(o=>o.value===local.slice(14,16)))mn.add(new Option(local.slice(14,16),local.slice(14,16)));mn.value=local.slice(14,16)}
      const sum=schedSummary(local),el=$('mSchSummary');if(el){el.textContent=sum.text;el.className='sch-summary '+sum.cls}
      document.querySelectorAll('[data-sch-chip]').forEach(b=>b.classList.toggle('on',b.dataset.schChip===local));
      const send=$('sendBtn');if(send&&!d.editSchedId&&!d.sending&&!d.sent&&!(d.dr&&d.dr.pending))send.textContent=local?'排程寄出':'寄出信件';
    }
    document.addEventListener('click',e=>{const c=e.target.closest?.('[data-sch-chip]');if(c&&state.view==='mail')setScheduleLocal(c.dataset.schChip)});
    document.addEventListener('change',e=>{
      if(state.view!=='mail'||!['mSchDate','mSchHour','mSchMin'].includes(e.target.id))return;
      const date=$('mSchDate').value;let hh=$('mSchHour').value,mm=$('mSchMin').value;
      if(!date){setScheduleLocal('');return}
      if(!hh&&!mm){hh='09';mm='00'}else{hh=hh||'09';mm=mm||'00'}
      setScheduleLocal(`${date}T${hh}:${mm}`);
    });
    /* ---------- 信件自動暫存（只存在這台瀏覽器，14 天）：打字就存，同一封信再打開時帶回，寄出後清掉。
     * 貼上／備份帶進來的內嵌圖片不暫存（太大），排程信的修改不暫存。 ---------- */
    const MD_PREFIX='v5MailDraft:',MD_TTL=14*86400000,MD_DYNAMIC=['#v5DrImages','#v5DrNas','#v5DrVideo'];
    const mdKey=d=>MD_PREFIX+[session().account||session().user||'',d.reply?(d.mode||'reply'):'new',(d.ids||[d.id]).join(','),d.dr?d.dr.round:''].join('|');
    const mdDrop=d=>{try{localStorage.removeItem(mdKey(d))}catch(e){}};
    /* 設計師回覆信的圖片／NAS／影片路徑區塊是這次備份即時產生的，用目前的內容蓋掉暫存裡的舊區塊 */
    function mdMerge(savedHtml,currentHtml){
      const a=document.createElement('div'),b=document.createElement('div');a.innerHTML=savedHtml;b.innerHTML=currentHtml;
      for(const sel of MD_DYNAMIC){const to=a.querySelector(sel),from=b.querySelector(sel);if(to&&from)to.replaceWith(from);else if(to)to.remove()}
      return a.innerHTML;
    }
    function mdWrite(){
      const m=state.mail,ed=$('mBody');if(state.view!=='mail'||!m||!ed)return;
      const d=m.drafts[m.index];if(!d||ed.__d!==d||d.sent||d.sending||d.editSchedId)return;
      const box=document.createElement('template');box.innerHTML=ed.innerHTML;
      box.content.querySelectorAll('img[data-gmail-inline-image-id],img[src^="data:"],img[src^="blob:"],.dr-up').forEach(x=>x.remove());
      const md=$('mModDate'),sub=$('mSubject');
      try{localStorage.setItem(mdKey(d),JSON.stringify({t:Date.now(),to:readChips('to').join(', '),cc:readChips('cc').join(', '),subject:sub?sub.value:d.subject,modDate:md?md.value:(d.modDate||''),body:box.innerHTML}))}catch(e){}
    }
    function mdRestore(d){
      if(d.mdChecked||d.editSchedId||d.sent||d.sending)return;d.mdChecked=true;
      let v=null;try{v=JSON.parse(localStorage.getItem(mdKey(d))||'null')}catch(e){}
      if(!v||!v.body)return;if(Date.now()-v.t>MD_TTL){mdDrop(d);return}
      d.mdDefaults={to:d.to,cc:d.cc,subject:d.subject,modDate:d.modDate,body:d.body,sigInserted:d.sigInserted};
      const real=x=>splitEntries(x||'').filter(e=>!isBounceAddr(e)).join(', ');d.to=real(v.to)||d.to;d.cc=real(v.cc)||d.cc;d.subject=v.subject||d.subject;if(v.modDate)d.modDate=v.modDate;
      d.body=mdMerge(v.body,d.body);d.sigInserted=d.body.includes('v5-sig');d.mdAt=v.t;
    }
    function mdReset(){
      const m=state.mail,d=m&&m.drafts[m.index],ed=$('mBody');if(!d||!d.mdDefaults||!ed)return;
      const body=mdMerge(d.mdDefaults.body,ed.innerHTML);
      Object.assign(d,d.mdDefaults,{body,mdDefaults:null,mdAt:0});mdDrop(d);ed.__d=null;renderMail();toast('已改回預設內容');
    }
    document.addEventListener('input',e=>{if(state.view==='mail'&&e.target.closest&&e.target.closest('#stage'))mdWrite()});
    /* 移除收件人、插入簽名檔等用點的操作不會觸發 input：點完後補存一次（只在這封已經暫存過時） */
    document.addEventListener('click',e=>{if(state.view!=='mail'||!e.target.closest||!e.target.closest('#stage')||e.target.closest('[data-mail="draft-reset"]'))return;setTimeout(()=>{const m=state.mail,d=m&&m.drafts[m.index];try{if(d&&localStorage.getItem(mdKey(d)))mdWrite()}catch(err){}},0)});
    function renderMail(){
      const m=state.mail,stage=$('stage');if(!m){backToBoard();return;}
      /* 重畫前先把編輯框裡已打的字存回目前這封草稿（背景備份完成等非使用者動作觸發重畫時，不會把文字洗回預設內容） */
      {const o=$('mBody');if(o&&o.__d&&!o.__d.sending&&m.drafts.includes(o.__d)&&!o.__d.sent&&o.getAttribute('contenteditable')==='true')o.__d.body=o.innerHTML}
      setTimeout(()=>{collapseChips('to');collapseChips('cc')},0);
      mdRestore(m.drafts[m.index]);
      const d=m.drafts[m.index],total=m.drafts.length,g=state.gmail,locked=d.sent||d.sending;
            const gmailNotice=!m.gmailChecked?'<div class="notice">正在確認 Gmail 連線…</div>'
        :!g?.connected?`<div class="notice error" role="alert">${g?.error?`無法確認 Gmail 連線狀態：${esc(g.error)}。`:'您的帳號尚未連接 Gmail，現在無法從系統寄信。'}<button type="button" class="btn primary" data-gmail-connect style="margin-left:6px">串接 Gmail</button>　連接完成後即可寄信；也可以先按「略過，回案件列表」。</div>`:'';
      const canMerge=total>1&&m.drafts.every(x=>!x.reply)&&m.drafts.some(x=>!x.sent&&!x.ids);
      const mergedAny=m.drafts.some(x=>x.ids);
      const cand=(m.candidates||[]),extraPanel=cand.length&&!d.reply&&!d.ids&&!d.sent?`<details class="merge-panel" open><summary>合併其他還沒寄信的案件（${cand.length}）</summary><p>同一個客戶別、同一位設計師、還沒寄過需求信的案件；勾選後會和這封信併成一封寄出，專案名稱併在一起、數量加總。</p>${cand.map(r=>`<label class="merge-row"><input type="checkbox" data-merge-extra="${esc(idKey(r))}">${esc(idKey(r))}｜${esc(r['專案名稱']||'')}（數量 ${esc(r['數量']||'')}）</label>`).join('')}<div class="merge-actions"><button type="button" class="btn" data-mail="merge-extra">合併勾選的案件</button></div></details>`:'';
      const mergePanel=extraPanel+((canMerge||mergedAny)?`<details class="merge-panel"><summary>合併信件</summary><p>同一個專案被拆成多筆案件時，勾選要打包成一封寄出的案件；專案名稱會併在一起、數量加總。</p>${m.drafts.filter(x=>!x.sent&&!x.ids&&!x.reply).map(x=>`<label class="merge-row"><input type="checkbox" data-merge="${esc(x.id)}">${esc(caseNo(x.id))}｜${esc(x.row['專案名稱']||'')}（數量 ${esc(x.row['數量']||'')}）</label>`).join('')}<div class="merge-actions"><button type="button" class="btn" data-mail="merge">合併勾選的案件</button>${mergedAny?'<button type="button" class="btn" data-mail="unmerge">取消合併</button>':''}</div></details>`:'');
      const tb=(cmd,title,label,extra='')=>`<button type="button" class="tool${extra}" data-rc="${cmd}" title="${title}" aria-label="${title}">${label}</button>`;
      const sigShown=!d.sigInserted&&state.signature;
      const nowMin=mailMinLocal();
      stage.innerHTML=`<div class="page">
        <div class="page-top"><div><h2 class="page-title">撰寫需求信件</h2><p class="page-sub">${d.reply?`${d.mode==='modification'?'填寫修改需求信':d.mode==='designer'?'設計師回覆信':'一般回信'}：回覆案件 ${esc(caseNo(d.id))} 的 Gmail 信件串。${d.mode==='modification'?'寄出後內容會自動記錄進「修改紀錄」。':''}`:d.ids?`合併 ${d.ids.length} 筆案件（${esc(d.ids.map(caseNo).join('、'))}）為一封信。`:d.existing?`案件 ${esc(caseNo(d.id))}：確認收件人與內容後寄出。`:`案件 ${esc(caseNo(d.id))} 已建立。確認收件人與內容後寄出，會回到案件列表。`}</p></div></div>
        ${d.editSchedId?`<div class="notice">正在編輯「已排程」的信件（原本會在 ${esc(d.scheduledAt.replace('T',' '))} 寄出）。改好後按「儲存排程修改」才會更新；按「放棄修改」不會動到原本的排程。</div>`:(!d.sent&&schedFor(d.id).length?`<div class="notice">這個案件已有 ${schedFor(d.id).length} 封排程中的信件（時間到會自動寄出）。<button type="button" class="btn" data-mail="sched-open" style="margin-left:6px">查看／編輯／取消</button>（目前這封還沒寄的內容不會保留）</div>`:'')}
        ${gmailNotice}
        ${d.reply?threadPanelHtml(false):''}
        <div id="drNotice">${drNoticeHtml(d)}</div>
        ${(d.dr&&d.mode==='designer'&&!d.sent)?`<section class="dr-nas" aria-label="NAS 路徑"><div class="dr-nas-head"><b>NAS 路徑</b><button type="button" class="btn" data-mail="dr-track">${nasTrackLabel(d.id)?'更換／追加':'補上 NAS 路徑'}</button></div>${nasTrackItems(d.id)}</section>`:''}
        ${drClassifyHtml(d)}
        <div class="queue-bar"><span class="queue-step">${total>1?`第 ${m.index+1} / ${total} 封`:'1 封'}</span>${d.sent?`<span class="pill st-done">${d.scheduledDone?'已排程':'這封已寄出'}</span>`:d.sending?'<span class="pill">寄送中…</span>':''}${total>1?`<button type="button" class="btn" data-mail="prev"${m.index===0?' disabled':''}>上一封</button><button type="button" class="btn" data-mail="next"${m.index===total-1?' disabled':''}>下一封</button>`:''}</div>
        ${mergePanel}
        <div class="mail-head">
          <div class="mail-row"><span>寄件人</span><div class="static">${esc(g?.address||'（Gmail 連接後顯示）')}</div></div>
          <div class="mail-row has-pick"><span>收件人</span>${chipFieldHtml('to',splitEntries(d.to),'輸入信箱後按 Enter')}<button type="button" class="pick-btn" data-pick-contact="to">選擇聯絡人</button></div>
          <div class="mail-row has-pick"><span>副本</span>${chipFieldHtml('cc',splitEntries(d.cc),'可手動輸入信箱')}<button type="button" class="pick-btn" data-pick-contact="cc">選擇聯絡人</button></div>
          <div class="mail-row"><span>主旨</span><input id="mSubject" value="${esc(d.subject)}" autocomplete="off" aria-label="主旨"></div>
          ${(d.reply&&d.mode==='modification')?dueBoxHtml(d):''}
        </div>
        <div class="editor-tools rich" role="toolbar" aria-label="格式">
          ${barHtml('data-rc',{mail:true,sigOn:d.sigInserted})}
          <input type="file" id="mImgInput" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden><input type="file" id="mAttInput" multiple hidden>
        </div>
        <div class="editor" id="mBody" contenteditable="${locked?'false':'true'}" role="textbox" aria-multiline="true" aria-label="信件內容">${d.body}</div>
        ${(d.attachments&&d.attachments.length)?`<div class="att-list">${d.attachments.map((a,i)=>`<span class="att"><span>📎 ${esc(a.fileName)}（${fmtSize(a.size)}）</span><button type="button" data-att-del="${i}" aria-label="移除附件">×</button></span>`).join('')}</div>`:''}
        ${sigShown?`<div class="signature"><span class="signature-label">簽名檔（寄出時自動附上；也可按工具列「簽名檔」放進內文指定位置）</span>${state.signature}</div>`:''}
        ${d.scheduleOpen?schedulePickerHtml(d):''}
        <div class="form-actions mail-actions">
          <button type="button" class="btn primary" id="sendBtn" data-mail="send"${(!g?.connected||d.sending||d.sent)?' disabled':''}>${d.sending?'寄送中…':(d.editSchedId?'儲存排程修改':d.scheduleOpen&&d.scheduledAt?'排程寄出':(total>1?(m.drafts.filter(x=>!x.sent&&!x.sending).length===1?'寄出這封並完成':'寄出這封，下一封'):'寄出信件'))}</button>
          ${d.editSchedId?'<button type="button" class="btn" data-mail="sched-abort">放棄修改，回已排程清單</button>':`<button type="button" class="btn" data-mail="schedule-toggle"${locked?' disabled':''}>${d.scheduleOpen?'立即寄出':'指定排程時間'}</button>`}
          ${d.editSchedId?'':'<button type="button" class="btn" data-mail="skip">略過，回案件列表</button>'}
        </div>
      </div>`;
      {const ne=$('mBody');if(ne){ne.__d=d;if(d.mdAt&&!locked)ne.insertAdjacentHTML('beforebegin',`<div class="notice">已還原 ${new Date(d.mdAt).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})} 未寄出的內容（圖片不暫存）。<button type="button" class="btn" data-mail="draft-reset" style="margin-left:8px">改回預設內容</button></div>`)}}
    }
    function prepareBody(d){
      const div=document.createElement('div');div.innerHTML=d.body;const used=[];
      div.querySelectorAll('.v5-sig').forEach(el=>el.removeAttribute('class'));
      div.querySelectorAll('img[data-gmail-inline-image-id]').forEach(img=>{const id=img.dataset.gmailInlineImageId,it=(d.images||{})[id];if(!it){img.remove();return}img.setAttribute('src',`cid:${id}`);img.removeAttribute('data-gmail-inline-image-id');used.push({contentId:id,fileName:it.fileName,mimeType:it.mimeType,base64:it.base64})});
      return {bodyHtml:div.innerHTML,inlineImages:used};
    }
    function htmlToPlain(html){const div=document.createElement('div');div.innerHTML=String(html||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|h[1-6]|tr)>/gi,'\n');return (div.textContent||'').replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim()}
    /* 修改紀錄只留內文：去掉開頭的「Hi 名字,」稱呼（單獨一行，或同一行後面接內文） */
    function stripGreeting(t){
      let v=String(t||'');
      v=v.replace(/^\s*(?:Hi|Hello|Dear|哈囉|您好)[ \t]*[^,，\n]{0,40}[,，:：]?[ \t]*(?:\n+|$)/i,'');
      v=v.replace(/^\s*(?:Hi|Hello|Dear)[ \t]+[^,，\n]{1,40}[,，][ \t]*(?=\S)/i,'');
      return v.replace(/^\s+/,'');
    }
    async function recordModificationFromReply(d,bodyHtml){
      const content=stripGreeting(stripSig(htmlToPlain(bodyHtml))).trim();if(!content)return;
      const div=document.createElement('div');div.innerHTML=bodyHtml;
      const links=[...div.querySelectorAll('a[href]')].map(a=>({text:(a.textContent||'').trim(),url:a.getAttribute('href')})).filter(l=>l.text&&/^https?:/i.test(l.url)&&content.includes(l.text));
      try{
        const modifier=session().name||session().user,data=await api('addModificationRecord',{record:{caseId:d.id,modifyDate:d.modDate||nextWorkdayInput(),content,links,modifier,targetImages:[]}},{quiet:true});
        const count=Number(data.count)||((state.mods.get(d.id)||[]).reduce((n,m)=>Math.max(n,+m['修改次數']||0),0)+1);
        if(!data.deduplicated){const list=state.mods.get(d.id)||[];list.push({'案件編號':d.id,'修改次數':String(count),'修改日期':d.modDate||nextWorkdayInput(),'修改內容':content,'修改人':modifier});state.mods.set(d.id,list);applyLocalEdit(d.id,{'修改次數':String(count)})}
        if(data.statusChanged&&data.status)applyLocalEdit(d.id,{'狀態':data.status});
        toast(`已記錄進修改紀錄（第 ${count} 輪）`);refreshView();
      }catch(err){toast(`信已寄出，但寫入修改紀錄失敗：${err.message}`,true)}
    }
    /* 寄信在背景進行：按下寄出就離開這封（下一封或回列表），寄完用提示告知；失敗會帶回原信，內容不會掉 */
    async function sendCurrent(){
      const m=state.mail;if(!m)return;
      {const cur=m.drafts[m.index];if(!cur||cur.sending||cur.sent)return}
      const bad=saveMailDraft();if(bad){toast(bad,true);return}
      const d=m.drafts[m.index];
      if(!d.to){toast('請填寫收件人',true);return}if(!d.subject){toast('請填寫主旨',true);return}if(d.reply&&d.mode==='modification'&&!d.modDate){toast('請填寫預計收到日',true);return}
      if(d.scheduleOpen&&!d.scheduledAt){toast('請選擇排程寄出時間',true);return}
      if(d.scheduleOpen&&schedSummary(d.scheduledAt).cls==='warn'){toast('排程時間已經過了或太近，請選 3 分鐘以後的時間',true);return}
      const ids=d.ids||[d.id];if(ids.some(blockIfSending))return;
      if(d.dr&&d.dr.pending){const t=document.createElement('div');t.innerHTML=d.body;t.querySelectorAll('.dr-up').forEach(x=>x.remove());d.body=t.innerHTML}
      let bodyHtml,inlineImages,base;
      try{
        ({bodyHtml,inlineImages}=prepareBody(d));
        const signatureHtml=d.sigInserted?'':(state.signature||''),attachments=(d.attachments||[]).map(a=>({fileName:a.fileName,mimeType:a.mimeType,base64:a.base64}));
        base={to:d.to,cc:d.cc,bodyHtml,signatureHtml,inlineImages,attachments};
      }catch(err){toast(`寄信失敗：${err.message}`,true);return}
      const schedMsg=`已排程於 ${String(d.scheduledAt||'').replace('T',' ')} 寄出。要修改或取消，請到案件列表該案件旁的「已排程」按鈕`;
      d.sending=true;outbox.add(d);
      inBackground((async()=>{
        try{
          if(d.editSchedId){
            await api('updateScheduledMail',{id:d.editSchedId,...base,subject:d.reply?'':d.subject,scheduledAt:toIso(d.scheduledAt)});
            d.sent=true;toast('已儲存排程修改');refreshSched(true);return;
          }
          if(d.scheduleOpen&&d.scheduledAt){
            const scheduledAt=toIso(d.scheduledAt);
            if(d.reply){await api('scheduleCaseReply',{caseId:d.id,...base,scheduledAt});if(d.mode==='modification')inBackground(recordModificationFromReply(d,bodyHtml))}
            else await api('scheduleCaseMail',{caseId:ids[0],caseIds:ids,...base,subject:d.subject,scheduledAt});
            d.scheduledDone=true;
          }else if(d.reply){const sentReply=await api('replyCaseMail',{caseId:d.id,...base});d.unthreaded=sentReply.threaded===false;if(d.mode==='modification')inBackground(recordModificationFromReply(d,bodyHtml))}
          else await api('sendCaseMail',{caseId:ids[0],caseIds:ids,...base,subject:d.subject});
          d.sent=true;m.sentCount++;mdDrop(d);
          if(d.reply&&d.mode==='designer')inBackground(afterDesignerSend(d,inlineImages));
          else if(d.reply&&!d.scheduledDone&&isDesignerSession()){const r0=allRows().find(r=>idKey(r)===d.id),st0=String(r0&&r0['狀態']||'').trim();if(d.mode==='modification'){if(st0&&st0!=='修改中'&&st0!=='暫停中')applyMove(d.id,'修改中')}else if(st0==='執行中'||st0==='修改中'){if(st0==='修改中')inBackground(markLatestRoundDone(d.id));applyMove(d.id,'過稿中')}}
          if(d.scheduledDone){refreshSched(true);toast(schedMsg)}else toast(d.unthreaded?`已寄出 ${ids.join('、')}，但沒有接回原本的信件串，在你的 Gmail 會是另一封信`:`已寄出 ${ids.join('、')}`,Boolean(d.unthreaded));
        }catch(err){d.sending=false;outbox.delete(d);mailFailed(d,m,ids,err)}
        finally{d.sending=false;outbox.delete(d);if(state.view==='mail'&&state.mail&&state.mail.drafts[state.mail.index]===d&&d.sent)renderMail()}
      })());
      if(d.editSchedId){state.mail=null;openSchedPage(d.id);return}
      const next=m.drafts.findIndex(x=>!x.sent&&!x.sending);
      if(next>=0){m.index=next;renderMail();toast(`${ids.join('、')} 寄送中，請繼續下一封`)}else{finishMail();toast(`${ids.join('、')} 寄送中，完成後會通知你`)}
    }
    /* 背景寄送失敗：跳提示，按確定回到那封信（正在寫別封就併進同一個佇列，兩邊內容都保留） */
    async function mailFailed(d,m,ids,err){
      toast(`寄信失敗：${err.message}`,true);
      await emcUI.alert(`案件 ${ids.map(caseNo).join('、')} 的信寄送失敗：${err.message}\n信件內容已保留，按「確定」回到這封信。`);
      if(d.sent||d.sending)return;
      if(state.view==='mail')saveMailDraft();else if(state.view==='form')readRowsSafe();
      const box=state.mail||m;if(!box.drafts.includes(d))box.drafts.push(d);
      box.index=box.drafts.indexOf(d);state.mail=box;
      if(state.view==='mail')renderMail();else show('mail');
      loadGmailContext();if(d.reply)loadThread(d.id,false);
    }
    function mergeSelected(){
      saveMailDraft();const m=state.mail,picks=[...document.querySelectorAll('[data-merge]:checked')].map(i=>i.dataset.merge);
      if(picks.length<2){toast('請勾選至少 2 筆案件',true);return}
      const sel=m.drafts.filter(x=>picks.includes(x.id)&&!x.sent&&!x.sending&&!x.reply&&!x.ids);if(sel.length<2)return;
      mergeDrafts(sel);
    }
    function mergeDrafts(sel){
      const m=state.mail;
      const names=[...new Set(sel.map(x=>String(x.row['專案名稱']||'').trim()).filter(Boolean))],qty=sel.reduce((n,x)=>n+(+x.row['數量']||0),0),ids=sel.map(x=>x.id);
      const row={...sel[0].row,'專案名稱':names.join('、'),'數量':String(qty)};
      const merged={id:ids[0],ids,row,to:sel[0].to,cc:sel[0].cc,subject:`【${ids.map(caseNo).join('、')}】${mailSubjectTags(sel.map(x=>x.row))}${row['客戶別']}_${names.join('、')}`,body:mailBodyHtml(row,sel.map(x=>x.row)),sent:false,merged:sel};
      const at=m.drafts.indexOf(sel[0]);m.drafts=m.drafts.filter(x=>!sel.includes(x));m.drafts.splice(at,0,merged);m.index=at;renderMail();toast(`已合併 ${ids.length} 筆案件為一封信`);
    }
    function unmergeCurrent(){
      saveMailDraft();const m=state.mail,d=m.drafts[m.index];const target=d.ids?d:m.drafts.find(x=>x.ids);if(!target||target.sent||target.sending)return;
      const at=m.drafts.indexOf(target);m.drafts.splice(at,1,...target.merged);m.index=at;renderMail();toast('已取消合併');
    }
    function finishMail(){state.mail=null;show(state.home)}
    /* 編輯器：工具列、選取範圍記憶、貼上圖片、收件人標籤 */
    document.addEventListener('mousedown',e=>{if(e.target.closest?.('.editor-tools.rich button'))e.preventDefault()});
    document.addEventListener('selectionchange',()=>{if(state.view==='mail')saveMailRange()});
    document.addEventListener('paste',e=>{const ed=e.target.closest?.('#mBody');if(!ed)return;const files=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));if(files.length){e.preventDefault();insertMailImages(files)}});
    document.addEventListener('keydown',e=>{
      const input=e.target.closest?.('[data-chip-input]');if(!input)return;
      if(e.key==='Enter'||e.key===','||e.key===';'||e.key==='，'){e.preventDefault();if(!commitChipInput(input))toast('請輸入有效的信箱',true)}
      else if(e.key==='Backspace'&&!input.value){const last=input.previousElementSibling;if(last&&last.dataset.entry)last.remove()}
    });
    /* ---------- 收件人／副本：輸入時顯示信箱建議（打 ma 就跳出 machi.chen@… 供點選） ---------- */
    const sg={field:'',input:null,items:[],idx:-1};
    function suggestPool(){
      const pool=mailContacts([...readChips('to'),...readChips('cc')]),seen=new Set(pool.map(c=>c.email));
      for(const r of state.rows){const raw=String(r['專案負責人']||'');const m=raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);if(!m)continue;const e=m[0].toLowerCase();if(seen.has(e))continue;seen.add(e);pool.push({name:raw.replace(/<.*?>|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig,'').replace(/[@()（）\s]+$/,'').trim()||e,email:e,group:'專案負責人'})}
      return pool;
    }
    function suggestClose(){const el=$('rcSuggest');if(el)el.remove();sg.items=[];sg.idx=-1}
    function suggestRender(){
      const input=sg.input;if(!input||!document.contains(input)){suggestClose();return}
      const q=norm(input.value).replace(/^.*<|>$/g,'');if(!q){suggestClose();return}
      const have=contactEmailsIn(sg.field);
      sg.items=suggestPool().filter(c=>!have.has(c.email)&&norm(`${c.name} ${c.email} ${c.group}`).includes(q))
        .sort((a,b)=>(a.email.startsWith(q)||norm(a.name).startsWith(q)?0:1)-(b.email.startsWith(q)||norm(b.name).startsWith(q)?0:1)).slice(0,8);
      let el=$('rcSuggest');
      if(!sg.items.length){suggestClose();return}
      if(sg.idx>=sg.items.length||sg.idx<0)sg.idx=0;
      if(!el){el=document.createElement('div');el.id='rcSuggest';el.className='rc-suggest';el.setAttribute('role','listbox');document.body.appendChild(el)}
      el.innerHTML=sg.items.map((c,i)=>`<button type="button" role="option" class="${i===sg.idx?'on':''}" data-sg="${i}"><b>${esc(c.name)}</b><small>${esc(c.email)}${c.group&&c.group!=='其他'?`・${esc(c.group)}`:''}</small></button>`).join('');
      const box=input.closest('[data-chip-field]')||input,r=box.getBoundingClientRect();
      el.style.left=Math.max(8,Math.min(innerWidth-300,r.left))+'px';el.style.top=(r.bottom+4)+'px';el.style.minWidth=Math.min(320,Math.max(240,r.width))+'px';
    }
    function suggestPick(i){
      const c=sg.items[i],input=sg.input;if(!c||!input)return;
      setChip(sg.field,c.email,c.name,true);input.value='';suggestClose();input.focus();
    }
    document.addEventListener('input',e=>{
      const input=e.target.closest?.('[data-chip-input]');if(!input||e.isComposing)return;
      sg.field=input.dataset.chipInput;sg.input=input;sg.idx=0;suggestRender();
    });
    document.addEventListener('compositionend',e=>{const input=e.target.closest?.('[data-chip-input]');if(!input)return;sg.field=input.dataset.chipInput;sg.input=input;sg.idx=0;suggestRender()},true);
    document.addEventListener('keydown',e=>{
      const input=e.target.closest?.('[data-chip-input]');if(!input||!$('rcSuggest')||e.isComposing)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();sg.idx=(sg.idx+(e.key==='ArrowDown'?1:-1)+sg.items.length)%sg.items.length;suggestRender();return}
      if((e.key==='Enter'||e.key==='Tab')&&sg.idx>=0&&sg.items[sg.idx]){e.preventDefault();e.stopPropagation();suggestPick(sg.idx);return}
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();suggestClose()}
    },true);
    document.addEventListener('mousedown',e=>{const b=e.target.closest?.('#rcSuggest [data-sg]');if(b){e.preventDefault();suggestPick(+b.dataset.sg)}});
    document.addEventListener('focusin',e=>{if(!e.target.closest?.('[data-chip-input]'))suggestClose()});
    window.addEventListener('resize',suggestClose);
    document.addEventListener('focusout',e=>{const input=e.target.closest?.('[data-chip-input]');if(!input)return;suggestClose();if(input.value.trim())commitChipInput(input)});
    document.addEventListener('change',async e=>{
      const t=e.target;
      if(t.id==='mImgInput'){await insertMailImages(t.files);t.value=''}
      if(t.id==='mAttInput'){await addMailAttachments(t.files);t.value=''}
    });
    function insertSignatureHtml(html){
      const ed=$('mBody');restoreMailRange();const box=document.createElement('div');box.className='v5-sig';box.innerHTML=html;
      const sel=getSelection(),rg=sel.rangeCount?sel.getRangeAt(0):null;if(rg){rg.deleteContents();rg.insertNode(box)}else ed.appendChild(box);saveMailDraft();renderMail();
    }
    const stripHtml=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
    function closePicker(){document.getElementById('rcPick')?.remove()}
    function openPicker(kind,btn){
      closePicker();if(!btn)return;
      const items=kind==='template'?st2.templates.map((t,i)=>({label:`範本 ${i+1}${i===st2.tplDefault?'（預設）':''}`,sub:stripHtml(t.html).slice(0,46)})):st2.presets.map((p,i)=>({label:`${p.name}${i===st2.presetDefault?'（預設）':''}`,sub:''}));
      const pop=document.createElement('div');pop.id='rcPick';pop.className='rc-pick';
      pop.innerHTML=items.map((it,i)=>`<button type="button" data-pick="${kind}:${i}"><b>${esc(it.label)}</b>${it.sub?`<small>${esc(it.sub)}</small>`:''}</button>`).join('')||`<div class="empty">尚未設定${kind==='template'?'信件範本':'簽名檔'}，請到左側「設定」新增。</div>`;
      document.body.appendChild(pop);const r=btn.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,r.left))+'px';pop.style.top=(r.bottom+6)+'px';
    }
    function applyPick(kind,i){
      closePicker();const m=state.mail,d=m.drafts[m.index];
      if(kind==='signature'){const p=st2.presets[i];if(p)insertSignatureHtml(p.html);return}
      const t=st2.templates[i];if(!t)return;
      const first=document.querySelector('[data-chip-field="to"] [data-entry]')?.dataset.entry||'',nm=greetingName((entryLabel(first)||'').replace(/@.*$/,'')||'您好'),details=String(d.row['項目細節']||'').split(/\s*[,，、]\s*/).filter(x=>x&&x!=='急件'&&x!=='急急件').join('、');
      const html=t.html.replace(/\{收件人名\}/g,esc(nm)).replace(/\{項目細節\}/g,esc(details));
      restoreMailRange();document.execCommand('insertHTML',false,html);saveMailRange();toast('已插入信件範本');
    }
    async function runRichCmd(cmd){
      const ed=$('mBody');if(!ed||ed.getAttribute('contenteditable')!=='true')return;
      if(cmd==='colorToggle'){$('rcColors').hidden=!$('rcColors').hidden;return}
      if(cmd==='size'||cmd==='font'){openFmtMenu(cmd,document.querySelector(`[data-rc="${cmd}"]`));return}
      if(cmd==='image'){$('mImgInput').click();return}
      if(cmd==='attach'){$('mAttInput').click();return}
      if(cmd==='nas'){saveMailRange();const m=state.mail,d=m&&m.drafts[m.index];nasOpen({id:d?d.id:'',purpose:'insert',mode:'insert'});nas.range=mailRange?mailRange.cloneRange():null;return}
      restoreMailRange();
      if(cmd==='link'){saveMailRange();const range=mailRange&&mailRange.cloneRange(),mail=state.mail;const url=await emcUI.prompt('連結網址（https://…）');if(!ed.isConnected||state.mail!==mail||!range||!ed.contains(range.commonAncestorContainer))return;ed.focus();const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);if(url&&/^https?:\/\//i.test(url))document.execCommand('createLink',false,url);saveMailRange();return}
      if(cmd==='template'){openPicker('template',document.querySelector('[data-rc="template"]'));return}
      if(cmd==='signature'){
        const has=ed.querySelector('.v5-sig');
        if(has){has.remove();saveMailDraft();renderMail();return}
        if(st2.presets.length>1){openPicker('signature',document.querySelector('[data-rc="signature"]'));return}
        const html=st2.presets[0]?.html||state.signature||state.gmailSignature;
        if(!html){toast('尚未設定簽名檔（可到左側「設定」新增，或使用 Gmail 帳號本身的簽名）',true);return}
        insertSignatureHtml(html);return;
      }
      document.execCommand(cmd,false,null);saveMailRange();
    }

    /* ---------- 修改紀錄：確認修正完成／設計師回覆信（NAS 與電腦上傳）---------- */
    async function setConfirm(id,n,on,options){
      const rec=(state.mods.get(id)||[]).find(m=>(+m['修改次數']||0)===n);if(!rec)return false;
      const old=rec['確認修正日'],date=on?ymd(taipeiToday()):'';rec['確認修正日']=date;
      try{const data=await api('updateModificationConfirm',{record:{caseId:id,count:n,confirmedDate:date}},options);rec['確認修正日']=(data.record&&(data.record['確認修正日']??data.record.confirmedDate))??date;return true}
      catch(err){rec['確認修正日']=old;throw err}
    }
    async function refreshMods(id){
      try{
        const data=await api('listModificationRecords',{ids:[id]});
        const rows=(Array.isArray(data.rows)?data.rows:[]).map(r=>r['案件編號']!==undefined?r:{'案件編號':r.caseId,'修改次數':r.count,'建立日期':r.created,'修改日期':r.date,'修改內容':r.content,'修改人':r.modifier,'確認修正日':r.confirmedDate,'圖片連結':typeof r.images==='string'?r.images:JSON.stringify(r.images||[]),'修改內容連結':typeof r.links==='string'?r.links:JSON.stringify(r.links||[])}).filter(r=>String(r['案件編號']||'')===id);
        if(rows.length)state.mods.set(id,rows);
      }catch(err){}
    }
    const roundOf=id=>(state.mods.get(id)||[]).reduce((n,m)=>Math.max(n,+m['修改次數']||0),0);
    const roundLabel=n=>n===0?'初稿':`${n<=10?NUM_ZH[n]:n}修`;
    const uuid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const showBadge=(id,text)=>{const b=$(id);if(!b)return;if(text)b.querySelector('span').textContent=text;b.hidden=false};
    const hideBadge=id=>{const b=$(id);if(b)b.hidden=true};

    /* NAS 資料夾選擇器（與舊網站同一套：彈出視窗＋postMessage） */
    const NAS_MGR='http://iMac.local:8877',NAS_HOSTS=['http://localhost:8877',NAS_MGR],NAS_TOKEN='120236a2365606d65af445934e413e02033df8ba15912fa7',NAS_MEM='machiNasFolderPickerHost',NAS_STORE='v5NasFolders';
    const UPLOAD_PAGE='https://script.google.com/macros/s/AKfycbzgK-0G-MQ1xk3veoI19aFWgkRA6jvsMvFa2TPC8jax9sDf5GUCXUT9h-iqwu0VZDjZ/exec';
    const nas={nonce:'',id:'',round:0,purpose:'case',afterReply:false,skip:false,backing:false,timer:0,readyHost:'',readyTimer:0,range:null};
    function nasHostOrder(){let rem='';try{const s=JSON.parse(localStorage.getItem(NAS_MEM)||'null');if(s&&Date.now()-Number(s.at||0)<864e5)rem=String(s.host||'')}catch(e){}return rem&&NAS_HOSTS.includes(rem)?[rem,...NAS_HOSTS.filter(h=>h!==rem)]:[...NAS_HOSTS]}
    function nasUrl(p){const u=new URL(NAS_MGR+'/picker');if(p.caseId)u.searchParams.set('caseId',p.caseId);u.searchParams.set('token',NAS_TOKEN);u.searchParams.set('nonce',p.nonce);u.searchParams.set('origin',location.origin);for(const k of ['mode','path','keyword','folders'])if(p[k])u.searchParams.set(k,p[k]);return u}
    const nasForHost=(url,host)=>{const n=new URL(host);n.pathname=url.pathname;n.search=url.search;return n};
    function nasClearWatch(){if(nas.timer){clearInterval(nas.timer);nas.timer=0}nas.backing=false}
    function nasPopup(url,quiet){
      const hosts=nasHostOrder();clearTimeout(nas.readyTimer);nas.readyHost='';
      /* quiet：沿用路徑只是背景作業，視窗開成小小一個擠在螢幕右下角，並立刻把焦點還給本頁。 */
      const w=quiet?200:520,h=quiet?100:640,l=quiet?Math.max(0,screen.width-w-4):Math.max(0,Math.round((screen.width-w)/2)),t=quiet?Math.max(0,screen.height-h-4):Math.max(0,Math.round((screen.height-h)/2)),win=window.open(nasForHost(url,hosts[0]).toString(),'machiNasFolderPicker',`width=${w},height=${h},left=${l},top=${t}`);
      if(!win)return win;
      if(quiet){try{win.blur();window.focus()}catch(e){}}
      const tryHost=i=>{clearTimeout(nas.readyTimer);nas.readyTimer=setTimeout(()=>{if(nas.readyHost||win.closed)return;const next=i+1;if(next>=hosts.length){toast('連不到 NAS 資料夾選擇器（你的電腦與管理者電腦都沒有回應），請改用電腦檔案上傳',true);return}window.open(nasForHost(url,hosts[next]).toString(),'machiNasFolderPicker');tryHost(next)},2500)};
      tryHost(0);return win;
    }
    function nasWatch(win,nonce){
      nasClearWatch();let ms=0;
      nas.timer=setInterval(()=>{
        ms+=1000;if(nas.nonce!==nonce){nasClearWatch();return}
        if(win.closed){const was=nas.backing,id=nas.id,round=nas.round,reply=nas.afterReply;nasClearWatch();nas.nonce='';nas.afterReply=false;nas.skip=false;hideBadge('nasBadge');if(was&&id&&reply)drFinish(id,round,{}).catch(()=>{});toast(was?'NAS 資料夾備份視窗已意外關閉，備份可能未完成，請重新確認':'NAS 資料夾選擇視窗已關閉，尚未選擇資料夾（如果剛剛那個分頁顯示連不上網站，可改用「電腦上傳」）',true);return}
        if(ms===20000&&!nas.backing)toast('還在等待 NAS 資料夾選擇結果...如果新分頁顯示連不上網站，請關閉分頁改用「電腦上傳」',true);
      },1000);
    }
    function nasOpen({id='',round=0,mode='',folders=null,purpose='case',afterReply=false,skip=false,supp=false}={}){
      nasClearWatch();Object.assign(nas,{nonce:uuid(),id,round,purpose,supp:Boolean(supp),afterReply,skip:Boolean(afterReply&&skip)});
      const p={caseId:id,nonce:nas.nonce,mode};
      if(mode==='reuse'&&folders&&folders.length){p.path=folders[0].path;p.keyword=folders[0].keyword||'';p.folders=JSON.stringify(folders)}
      const win=nasPopup(nasUrl(p),mode==='reuse');
      if(!win){toast('瀏覽器封鎖了新視窗，請允許彈出視窗後再試一次',true);nas.nonce='';return}
      toast(mode==='reuse'?'正在沿用 NAS 路徑並抓取最新圖片...':'請在新分頁選擇 NAS 資料夾，選好後會自動回到這裡...');
      nasWatch(win,nas.nonce);
    }
    const nasStoreGet=()=>{try{return JSON.parse(localStorage.getItem(NAS_STORE)||'{}')}catch(e){return {}}};
    function caseNasFolders(id,row){
      let a=row&&(row.designImageFolders||row['設計圖資料夾清單']);if(typeof a==='string'){try{a=JSON.parse(a)}catch(e){a=null}}
      const l=Array.isArray(a)?a.map(i=>{const o={path:String(i&&i.path||'').trim(),keyword:String(i&&i.keyword||'').trim()};if(i&&Array.isArray(i.pin)&&i.pin.length)o.pin=i.pin;if(i&&Array.isArray(i.skip)&&i.skip.length)o.skip=i.skip;if(i&&i.pinOnly===true)o.pinOnly=true;return o}).filter(i=>i.path):[];
      if(l.length)return l;
      const st=nasStoreGet()[id];if(Array.isArray(st)&&st.length)return st;
      const p=String(row&&(row.designImageFolderUrl||row['設計圖資料夾連結'])||'').trim();return p?[{path:p,keyword:String(row.designImageFolderKeyword||row['設計圖檔名關鍵字']||'').trim()}]:[];
    }
    function saveCaseNas(id,ok){
      const old=caseNasFolders(id,allRows().find(r=>idKey(r)===id)),list=ok.map(f=>{const o={path:f.path,keyword:f.keyword||''},prev=old.find(x=>x.path===f.path);if(prev){if(prev.pin)o.pin=prev.pin;if(prev.skip)o.skip=prev.skip;if(prev.pinOnly)o.pinOnly=true}const sk=[...new Set([...(o.skip||[]),...(Array.isArray(f.skip)?f.skip:[])])];if(sk.length)o.skip=sk;return o}),st=nasStoreGet();st[id]=list;try{localStorage.setItem(NAS_STORE,JSON.stringify(st))}catch(e){}
      api('update',{id,row:{id,designImageFolderUrl:list[0].path,designImageFolderKeyword:list[0].keyword,designImageFolders:JSON.stringify(list)},forceHeaders:[],writeHeaders:[]}).catch(err=>toast(`NAS 資料夾已備份，但寫入案件設定失敗：${err.message}`,true));
    }
    function insertNasPath(path,range){
      const ed=$('mBody');if(!ed)return;mailRange=range||mailRange;restoreMailRange();
      document.execCommand('insertHTML',false,`<b>${esc(path)}</b>&nbsp;`);saveMailRange();
    }

    /* 補上／更換 NAS 路徑（隨時可用）：只記錄路徑與關鍵字、不備份，之後該資料夾裡修改過的圖由爬蟲自動追蹤到後續輪次。
     * 入口：案件詳情頁、設計師回覆信編輯器。電腦上傳時案件沒有 NAS 路徑，事後用它補記。 */
    const nasTrackItems=id=>{const l=caseNasFolders(id,allRows().find(r=>idKey(r)===id));return l.length?`<ul class="dr-nas-list">${l.map(i=>`<li><span class="dr-nas-path">${esc(i.path)}</span>${i.keyword?`<span class="dr-nas-kw">關鍵字 ${esc(i.keyword)}</span>`:''}</li>`).join('')}</ul>`:'<p class="dr-nas-none">尚未指定</p>'};
    const nasTrackLabel=id=>{const l=caseNasFolders(id,allRows().find(r=>idKey(r)===id));return l.length?l.map(i=>i.path+(i.keyword?`（關鍵字：${i.keyword}）`:'')).join('、'):''};
    function nasTrackOpen(id,round){
      if(!loggedIn()){toast('請先登入',true);startLogin();return}
      if(!acc('media.manage',false)){toast('此帳號沒有管理案件設計圖的權限',true);return}
      nasOpen({id,round:round||0,mode:'track',afterReply:false});
    }

    /* 合併信件的設計師回覆：把這封回信的檔案分給各個專案（案件）。寄出、備份完成後，自動把圖搬到各自專案的這一輪（NAS 追蹤也跟著搬）。 */
    function drSiblings(id){
      const row=allRows().find(r=>idKey(r)===id),th=String(row&&row['Gmail信件串ID']||'').trim();if(!th)return [];
      const list=allRows().filter(r=>String(r['Gmail信件串ID']||'').trim()===th).sort((a,b)=>idKey(a).localeCompare(idKey(b)));
      return list.length>1?list:[];
    }
    const isVideoName=n=>/\.(mp4|mov|m4v)$/i.test(String(n||''));
    function drFileNames(d){
      const names=[],add=n=>{n=String(n||'').trim();if(n&&!names.includes(n))names.push(n)};
      try{const box=document.createElement('div');box.innerHTML=d.body||'';box.querySelectorAll('#v5DrImages img,img[data-gmail-inline-image-id]').forEach(im=>add(im.getAttribute('alt')))}catch(e){}
      const rec=d.dr&&(state.mods.get(d.id)||[]).find(x=>(+x['修改次數']||0)===d.dr.round);
      if(rec)imageList(rec).forEach(i=>{if(isVideoName(i.fileName))add(i.fileName)});
      return names;
    }
    function drThumbs(d){
      const m=new Map();try{const box=document.createElement('div');box.innerHTML=d.body||'';box.querySelectorAll('img').forEach(im=>{const n=String(im.getAttribute('alt')||'').trim(),src=im.getAttribute('src')||'';if(n&&src&&!m.has(n))m.set(n,src)})}catch(e){}
      return m;
    }
    function drClassifyHtml(d){
      if(!d.dr||d.mode!=='designer'||d.sent||d.sending)return '';
      const sib=drSiblings(d.id);if(sib.length<2)return '';
      const names=drFileNames(d),thumbs=drThumbs(d);
      const assign=d.dr.assign||(d.dr.assign={});
      const opts=nm=>sib.map(r=>{const k=idKey(r);return `<option value="${esc(k)}"${(assign[nm]||d.id)===k?' selected':''}>${esc(k+'｜'+(r['專案名稱']||''))}</option>`}).join('');
      const rows=names.length?names.map(nm=>`<div class="dr-cls-row">${thumbs.get(nm)?`<img class="dr-cls-thumb" src="${esc(thumbs.get(nm))}" alt="">`:`<span class="dr-cls-thumb is-none">${isVideoName(nm)?'影片':'圖'}</span>`}<span class="dr-cls-name" title="${esc(nm)}">${esc(nm)}</span><select class="input" data-dr-assign="${esc(nm)}" aria-label="${esc(nm)} 屬於哪個專案">${opts(nm)}</select></div>`).join(''):'<div class="dr-cls-empty">圖片備份完成、放進信件後，這裡會列出每個檔案。</div>';
      const moved=names.filter(nm=>(assign[nm]||d.id)!==d.id).length;
      return `<section class="dr-cls" aria-label="合併信件分類"><div class="dr-cls-head"><div><b>合併信件分類</b><span>這封信同時回覆 ${sib.length} 個專案，預設全部歸在 ${esc(caseNo(d.id))}。</span></div><button type="button" class="btn${d.dr.clsOk?'':' primary'}" data-mail="dr-cls-ok">${d.dr.clsOk?'已確認 ✓':'分類確認'}</button></div>
        <div class="dr-cls-list">${rows}</div>
        <div class="dr-cls-foot" id="drClsState">${d.dr.clsOk?`已確認：${moved?`${moved} 個檔案會在寄出、備份完成後搬到所選專案（NAS 之後的修改也跟著歸過去）`:'全部歸在 '+esc(d.id)+'，不會搬移'}`:'選好後按「分類確認」；沒按也會依目前的選擇歸類。'}</div></section>`;
    }
    function drClassifySummary(d){
      const sib=drSiblings(d.id),assign=(d.dr&&d.dr.assign)||{},groups=new Map();
      for(const nm of drFileNames(d)){const k=assign[nm]||d.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(nm)}
      return [...groups].map(([k,list])=>{const r=sib.find(x=>idKey(x)===k);return `${k} ${r&&r['專案名稱']||''}：${list.length} 個`}).join('；');
    }
    /* 按「略過」放棄這封回信：這次回信已經備份進系統的圖片（不在開始回信前的清單裡）保留雲端備份、註記為「尚未發信」，
     * 等下次設計師重新開啟回信時自動帶入；備份還在跑就等它跑完再註記。 */
    async function drDiscard(d){
      if(!d||!d.dr||d.sent||d.sending||d.dr.discarding)return;const dr=d.dr;dr.discarding=true;dr.cancelled=true;
      const id=d.id,round=dr.round;
      try{
        if(dr.pending){toast('已取消回信；背景備份完成後會將這次備份的圖片註記為「尚未發信」');for(let i=0;i<360&&dr.pending;i++)await new Promise(r=>setTimeout(r,500))}
        await refreshMods(id).catch(()=>{});
        const rec=(state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===round),base=dr.baseUrls||new Set();
        const fresh=rec?imageList(rec).filter(i=>!base.has(i.url)):[];
        if(fresh.length){
          await inBackground(api('markCaseDesignImagesUnsent',{caseId:id,round,urls:fresh.map(i=>i.url),unsent:true},{quiet:true}));
          await refreshMods(id).catch(()=>{});refreshView();
          toast(`已將這次備份的 ${fresh.length} 張圖片註記為「尚未發信」，下次開啟回信時會自動帶入`);
        }
      }catch(err){toast(`註記尚未發信圖片失敗：${err.message}`,true)}
      drLive.delete(`${id}|${round}`);
    }
    /* 把分類寫進後台（各案件的 NAS 追蹤設定）：之後回信與爬蟲都照這份歸檔，不會再亂分配 */
    async function drSaveClassification(d){
      if(!d.dr||drSiblings(d.id).length<2)return;
      const assign=d.dr.assign||{},all={};for(const nm of drFileNames(d))all[nm]=assign[nm]||d.id;
      if(!Object.keys(all).length)return;
      await api('classifyCaseFiles',{caseId:d.id,assignments:all});
      loadDatabase(true,true).catch(()=>{});
    }
    async function drDistribute(d,round){
      const assign=(d.dr&&d.dr.assign)||{},moves=new Map();
      for(const [nm,t] of Object.entries(assign))if(t&&t!==d.id){if(!moves.has(t))moves.set(t,[]);moves.get(t).push(nm)}
      if(!moves.size||round===null||round===undefined)return;
      await refreshMods(d.id).catch(()=>{});
      const rec=(state.mods.get(d.id)||[]).find(x=>(+x['修改次數']||0)===round),imgs=rec?imageList(rec):[];
      const base=n=>String(n||'').replace(/\.[^./\\]+$/,'').toLowerCase();
      let done=0,fail=[];
      for(const [t,names] of moves){
        const items=[];for(const nm of names){const hit=imgs.find(i=>i.fileName===nm)||imgs.find(i=>base(i.fileName)===base(nm));if(hit&&!items.some(x=>x.url===hit.url))items.push({round,url:hit.url})}
        if(!items.length){fail.push(`${t}（找不到備份的檔案）`);continue}
        try{const r=await api('moveCaseDesignImages',{caseId:d.id,toCaseId:t,toRound:round,images:items},{quiet:true});done+=Number(r&&r.moved)||items.length}catch(err){fail.push(`${t}：${err.message}`)}
      }
      await refreshMods(d.id).catch(()=>{});for(const t of moves.keys())await refreshMods(t).catch(()=>{});
      loadDatabase(true,true).catch(()=>{});
      toast(fail.length?`已把 ${done} 個檔案歸到各專案；失敗：${fail.join('；')}`:`已把 ${done} 個檔案歸到各自的專案`,Boolean(fail.length));
    }
    /* 設計師回覆信：先選圖片來源，再直接進信件編輯器 */
    const drLive=new Map();
    const drNasHtml=folders=>folders.length?`<br> NAS路徑${folders.length>1?`（共 ${folders.length} 個資料夾）`:''}`+folders.map(p=>`<br><b>${esc(p)}</b>`).join(''):'';
    function drPlaceholders(dr){if(dr.later)return `<div id="v5DrImages"></div><div id="v5DrNas">${drNasHtml(dr.folders)}</div><div id="v5DrVideo"></div>`;if(dr.unsentImgs&&dr.unsentImgs.length){const imgHtml=dr.skip?'':dr.unsentImgs.map(i=>`<img src="${esc(i.url)}" alt="${esc(i.fileName||'設計圖')}" style="width:180px;max-width:100%"> `).join(''),vids=dr.unsentImgs.map(i=>String(i.fileName||'').trim()).filter(n=>/\.(mp4|mov|m4v)$/i.test(n)).map(n=>{const p=dr.folders&&dr.folders.length===1?dr.folders[0]:'';return p?`${p}/${n}`:''}).filter(Boolean),vidHtml=vids.length?`<br> 影片路徑${vids.length>1?`（共 ${vids.length} 支）`:''}`+vids.map(v=>`<br><b>${esc(v)}</b>`).join(''):'';return `<div id="v5DrImages">${imgHtml}</div><div id="v5DrNas">${drNasHtml(dr.folders)}</div><div id="v5DrVideo">${vidHtml}</div>`}return `<div id="v5DrImages"><span class="dr-up">　${dr.skip?'圖片備份中，這次不會放進信件...':'圖片上傳中...'}</span></div><div id="v5DrNas">${drNasHtml(dr.folders)}</div><div id="v5DrVideo"></div>`}
    /* 圖片備份狀態提示：只更新提示區，不重畫整個編輯頁（重畫會讓打字中的編輯框跳開）。備份期間也可以直接寄出。 */
    function drNoticeHtml(d){
      if(!d||!d.dr||!d.dr.pending)return '';
      return d.dr.early&&d.dr.early.size?'<div class="notice">圖片已先放進信件，雲端備份在背景進行；現在就可以寄出，備份不會中斷（請先不要關閉這個頁面）。</div>':'<div class="notice">圖片備份中，不影響打字。現在寄出的信不會帶圖片，備份完成後圖片會自動寫進修改紀錄（請先不要關閉這個頁面）；也可以等圖片出現在信裡再寄。</div>';
    }
    function drRefreshUi(d){
      const m=state.mail;if(!(state.view==='mail'&&m&&m.drafts[m.index]===d))return;
      const box=$('drNotice');if(box)box.innerHTML=drNoticeHtml(d);
      const bt=$('sendBtn');if(bt&&!d.sending&&!d.sent&&!(d.dr&&d.dr.pending)&&bt.textContent==='圖片上傳中…')bt.textContent='寄出信件';
    }
    function drMutate(d,fn){
      const live=state.view==='mail'&&state.mail&&state.mail.drafts[state.mail.index]===d&&$('mBody');
      const root=live?$('mBody'):(()=>{const x=document.createElement('div');x.innerHTML=d.body;return x})();
      fn(root);if(!live)d.body=root.innerHTML;
    }
    function openDrChooser(id,suppRound){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      if(!loggedIn()){toast('請先登入後再回信',true);startLogin();return}
      if(!acc('media.manage',false)){toast('此帳號沒有管理案件設計圖的權限',true);return}
      const supp=suppRound!==undefined,round=supp?suppRound:roundOf(id),reuse=caseNasFolders(id,row);
      const rec0=(state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===round),unsentImgs=supp?[]:(rec0?imageList(rec0).filter(i=>i.unsent):[]);
      state.drChoice={id,round,reuse,supp,unsentImgs};$('drTitle').textContent=supp?'補上設計圖':'設計圖上傳方式';
      $('drSub').textContent=`${id}｜${row['專案名稱']||''}｜${roundLabel(round)}`;
      $('drBody').innerHTML=`${supp?'':'<label class="designer-reply-skip-images"><input type="checkbox" id="drSkip"><span><b>信件編輯不同步圖片</b><small>圖片照常備份到修改紀錄，信件裡只放 NAS 路徑，適合素材很多張、不想全部塞進信件時</small></span></label>'}<div class="option-list reply-list">${unsentImgs.length?`<button type="button" class="option reply-opt" data-dr-src="unsent"><span>帶入上次未發信的圖片（${unsentImgs.length} 張）</span><small>直接使用上次取消回信時已備份在雲端的 ${unsentImgs.length} 張圖片，立即開啟信件編輯器（不需重新上傳）</small></button>`:''}${reuse.length?`<button type="button" class="option reply-opt" data-dr-src="same"><span>同上次路徑</span><small>沿用 ${esc(reuse.map(i=>i.path).join('、'))} 與原本的檔名關鍵字，立即抓取這一輪最新修改圖${supp?'，補進這一輪的修改紀錄':''}</small></button>`:''}<button type="button" class="option reply-opt" data-dr-src="nas"><span>選擇 NAS 資料夾</span><small>立即備份資料夾內目前的圖片／影片，之後同一資料夾有新圖也會自動追蹤上傳，直到案件離開過稿中；下一步會請你填寫檔名關鍵字</small></button>${supp?'':'<button type="button" class="option reply-opt" data-dr-src="later"><span>稍後備份（在家／沒連 NAS）</span><small>不用連線：只填 NAS 路徑與檔名關鍵字，信先寫、先寄出；之後公司電腦的背景程式會依這個路徑自動把圖備份進這一輪，並持續追蹤後續修改</small></button>'}<button type="button" class="option reply-opt" data-dr-src="upload"><span>電腦上傳</span><small>NAS 連線中斷、選擇器沒開時的備援：從電腦挑選圖片／影片上傳這一輪的設計圖。這種方式不會記錄 NAS 路徑，之後可隨時用「補上 NAS 路徑」補記，讓後續修改圖自動追蹤</small></button></div>`;
      const chk=$('drSkip');if(chk){try{chk.checked=localStorage.getItem('drSkipPref')==='1'}catch(e){}chk.addEventListener('change',()=>{try{localStorage.setItem('drSkipPref',chk.checked?'1':'')}catch(e){}})}
      $('drModal').hidden=false;
      setTimeout(()=>{const first=document.querySelector('#drBody [data-dr-src]');if(first)first.focus()},0);
    }
    /* 稍後備份：在家也能用——只登記 NAS 路徑＋關鍵字（寫進案件資料，不需要連到 NAS），信照常寫、寄出；
     * 案件變成過稿中後，公司任何一台連得到 NAS 的電腦的背景程式會依這個路徑補抓圖片並追蹤後續修改。 */
    function drLaterForm(){
      const c=state.drChoice;if(!c)return;
      const old=(c.reuse&&c.reuse[0])||{path:'',keyword:''};
      $('drTitle').textContent='稍後備份：填寫 NAS 路徑';
      $('drBody').innerHTML=`<div class="field"><span class="label">NAS 資料夾路徑 <b>*</b></span><input class="input" id="drLaterPath" value="${esc(old.path||'')}" placeholder="例如：專案企劃部/執行中/客戶名/社群貼文/2026/11月" autocomplete="off"><small class="muted">從「設計部」分享根目錄之後開始寫，用 / 分隔；不確定就到公司再用「補上 NAS 路徑」更正</small></div><div class="field"><span class="label">檔名關鍵字（建議填）</span><input class="input" id="drLaterKw" value="${esc(old.keyword||'')}" placeholder="例如：261118_" autocomplete="off"><small class="muted">只抓檔名含這段文字的檔案，避免抓到同資料夾其他案件</small></div><div class="merge-actions"><button type="button" class="btn primary" data-dr-later-go>確認，開始寫信</button><button type="button" class="btn" data-dr-later-back>返回</button></div>`;
      setTimeout(()=>$('drLaterPath')&&$('drLaterPath').focus(),0);
    }
    function openDrEditor(id,o){
      const m=state.mail,cur=m&&m.drafts[m.index];
      if(cur&&cur.reply&&cur.mode==='designer'&&cur.id===id&&cur.dr&&cur.dr.round===o.round&&state.view==='mail'){
        if(o.folders&&o.folders.length){cur.dr.folders=o.folders;drMutate(cur,r=>{const b=r.querySelector('#v5DrNas');if(b){b.innerHTML=drNasHtml(o.folders)}})}
        return;
      }
      startReply(id,'designer',{round:o.round,skip:o.skip,folders:o.folders||[]});
    }
    /* NAS 備份最慢的是存進 Google Drive，但壓好的小檔一兩秒就有了：選擇器把小檔先送過來，直接當信件內嵌圖片（cid）放進
     * 回覆信，設計師馬上看到圖、可以邊等備份邊寫信；Drive 備份照常在背景完成（drFinish 才解除等待並補上沒放進來的圖）。
     * 這些圖已經由 NAS 備份存進修改紀錄，寄出時不再備份第二次（見 afterDesignerSend 的 nasIds）。 */
    const DR_EARLY_MAX_BYTES=12*1024*1024,DR_MAX_IMAGES=30;
    function drEarlyPreviews(id,items,tries=0){
      const m=state.mail,d=m&&m.drafts.find(x=>x.reply&&x.mode==='designer'&&x.dr&&x.id===id);
      // 備份一開始才呼叫 openDrEditor，信件草稿可能還在建（要先讀個人設定），晚一點再試。
      if(!d){if(tries<20)setTimeout(()=>drEarlyPreviews(id,items,tries+1),300);return}
      const dr=d.dr;if(dr.skip||!dr.pending)return;
      d.images=d.images||{};dr.early=dr.early||new Set();dr.nasIds=dr.nasIds||new Set();
      let total=Object.values(d.images).reduce((n,i)=>n+Math.floor(String(i.base64||'').length*3/4),0);
      const fresh=[];
      /* 影片的截圖預覽帶有它所在的 NAS 資料夾：不必等備份完成，馬上把「影片路徑」寫進信件 */
      let vidNew=false;dr.earlyVideos=dr.earlyVideos||[];
      for(const raw of Array.isArray(items)?items:[]){
        const vn=String(raw&&raw.fileName||'').trim(),vf=String(raw&&raw.folder||'').trim();
        if(vn&&vf&&isVideoName(vn)&&!dr.earlyVideos.includes(vn)){dr.fileFolders[vn]=vf;dr.earlyVideos.push(vn);vidNew=true}
      }
      if(vidNew)drMutate(d,root=>{
        const vb=root.querySelector('#v5DrVideo');if(!vb)return;
        const vids=dr.earlyVideos.map(n=>{const p=dr.fileFolders[n];return p?`${p}/${n}`:''}).filter(Boolean);
        if(vids.length)vb.innerHTML=`<br> 影片路徑${vids.length>1?`（共 ${vids.length} 支）`:''}`+vids.map(v=>`<br><b>${esc(v)}</b>`).join('');
      });
      for(const raw of Array.isArray(items)?items:[]){
        const fileName=String(raw&&raw.fileName||'').trim(),base64=String(raw&&raw.base64||'').replace(/\s+/g,''),mimeType=String(raw&&raw.mimeType||'').toLowerCase();
        if(!fileName||!base64||!IMG_TYPES.has(mimeType)||dr.early.has(fileName))continue;
        const size=Math.floor(base64.length*3/4);
        if(Object.keys(d.images).length>=DR_MAX_IMAGES||total+size>DR_EARLY_MAX_BYTES)continue;
        const cid=newCid();d.images[cid]={contentId:cid,fileName,mimeType,base64};dr.early.add(fileName);dr.nasIds.add(cid);total+=size;fresh.push({cid,fileName,mimeType,base64});
      }
      if(!fresh.length){if(vidNew&&state.view==='mail'&&state.mail.drafts[state.mail.index]===d){saveMailDraft();drRefreshUi(d)}return}
      drMutate(d,root=>{
        const box=root.querySelector('#v5DrImages');if(!box)return;
        const ph=box.querySelector('.dr-up');
        for(const f of fresh){
          const im=document.createElement('img');im.src=`data:${f.mimeType};base64,${f.base64}`;im.alt=f.fileName;im.dataset.gmailInlineImageId=f.cid;im.setAttribute('style','width:180px;max-width:100%');
          box.insertBefore(im,ph||null);box.insertBefore(document.createTextNode(' '),ph||null);
        }
        if(ph)ph.remove();
      });
      if(state.view==='mail'&&state.mail.drafts[state.mail.index]===d){saveMailDraft();drRefreshUi(d)}
    }
    async function drFinish(id,round,{folders=null,fileFolders=null,skip=null}={}){
      await refreshMods(id);
      const m=state.mail,d=(m&&m.drafts.find(x=>x.reply&&x.mode==='designer'&&x.id===id&&x.dr))||drLive.get(`${id}|${round}`);if(!d)return;
      const dr=d.dr;if(folders&&folders.length)dr.folders=folders;if(fileFolders)dr.fileFolders=fileFolders;if(skip!==null&&skip!==undefined)dr.skip=skip;
      const rec=(state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===round),imgs=rec?imageList(rec):[];
      drMutate(d,root=>{
        const box=root.querySelector('#v5DrImages');
        if(box){const early=dr.early&&dr.early.size?dr.early:null;if(early)box.querySelector('.dr-up')?.remove();else box.innerHTML='';if(!dr.skip)imgs.filter(i=>!early||!early.has(String(i.fileName||''))).forEach(i=>{const im=document.createElement('img');im.src=i.url;im.alt=i.fileName||'設計圖';im.setAttribute('style','width:180px;max-width:100%');box.appendChild(im);box.appendChild(document.createTextNode(' '))});if(!box.querySelector('img'))box.remove()}
        const nb=root.querySelector('#v5DrNas');if(nb&&dr.folders.length)nb.innerHTML=drNasHtml(dr.folders);
        const vb=root.querySelector('#v5DrVideo');
        if(vb){const vids=imgs.map(i=>String(i.fileName||'').trim()).filter(n=>/\.(mp4|mov|m4v)$/i.test(n)).map(n=>{const p=dr.fileFolders[n]||(dr.folders.length===1?dr.folders[0]:'');return p?`${p}/${n}`:''}).filter(Boolean);
          if(vids.length)vb.innerHTML=`<br> 影片路徑${vids.length>1?`（共 ${vids.length} 支）`:''}`+vids.map(v=>`<br><b>${esc(v)}</b>`).join('');else vb.remove()}
      });
      dr.pending=false;drLive.delete(`${id}|${round}`);
      if(state.view==='mail'&&m&&m.drafts[m.index]===d){saveMailDraft();drRefreshUi(d)}
    }
    /* 修改中用一般回覆寄出：把最新一輪尚未確認的修改標記為已修改（同設計師回覆的做法） */
    async function markLatestRoundDone(id){try{const list=state.mods.get(id)||[],last=list.reduce((m,x)=>Math.max(m,+x['修改次數']||0),0);if(last<=0)return;const rec=list.find(x=>(+x['修改次數']||0)===last);if(rec&&!String(rec['確認修正日']||'').trim())await setConfirm(id,last,true,{quiet:true})}catch(err){toast(`自動標記修改完成失敗：${err.message}`,true)}}
    /* 補圖（不回信）：圖已備份進修改紀錄＝這一輪已交稿，修改輪次一律打勾確認（舊輪次也算）；
     * 補的是最新一輪時再比照設計師回覆信寄出，狀態改「過稿中」（已完成／暫停中的案件不動）。沒有任何圖片時都不動。 */
    async function afterSuppBackup(id,round){
      const list=state.mods.get(id)||[],last=list.reduce((n,x)=>Math.max(n,+x['修改次數']||0),0);
      const rec=list.find(x=>(+x['修改次數']||0)===round);if(!rec||!imageList(rec).length)return;
      const row=allRows().find(r=>idKey(r)===id),st=String(row&&row['狀態']||'').trim();
      if(row&&round>=last&&!['過稿中','已完成','暫停中'].includes(st))applyMove(id,'過稿中');
      if(round>0&&!String(rec['確認修正日']||'').trim())await setConfirm(id,round,true,{quiet:true}).catch(err=>toast(`圖片已備份，但自動勾選修改完成確認失敗：${err.message}`,true));
      refreshView();
    }
    async function afterDesignerSend(d,imgs){
      const round=d.dr?d.dr.round:null;
      { /* 狀態先改（不等圖片備份與確認標記，那些比較慢），案件馬上變「過稿中」 */
        const row0=allRows().find(r=>idKey(r)===d.id);if(row0&&String(row0['狀態']||'').trim()!=='過稿中')applyMove(d.id,'過稿中');
      }
      /* 備份還在背景進行就先寄出（有預覽圖時允許）：輪次確認要等資料庫有這一輪紀錄，所以等備份完成再做（最久 3 分鐘）。 */
      if(d.dr&&d.dr.pending){toast('信已寄出，圖片備份仍在背景進行，請先不要關閉頁面');for(let i=0;i<360&&d.dr.pending;i++)await new Promise(r=>setTimeout(r,500))}
      try{const nasIds=(d.dr&&d.dr.nasIds)||new Set();imgs=imgs.filter(i=>!nasIds.has(i.contentId));if(imgs.length&&round!==null){await api('backupReplyInlineImages',{caseId:d.id,round,images:imgs.filter(i=>i.base64&&/^image\//.test(i.mimeType||'')).map(i=>({fileName:i.fileName||'照片',mimeType:i.mimeType,base64:i.base64}))});await refreshMods(d.id)}}catch(err){toast(`信已寄出，但信件照片備份至修改紀錄失敗：${err.message}`,true)}
      try{await drSaveClassification(d)}catch(err){toast(`分類寫入後台失敗：${err.message}`,true)}
      try{await drDistribute(d,round)}catch(err){toast(`歸類到各專案失敗：${err.message}`,true)}
      if(round!==null&&round!==undefined){try{await inBackground(api('markCaseDesignImagesUnsent',{caseId:d.id,round,unsent:false},{quiet:true}));await refreshMods(d.id).catch(()=>{})}catch(err){}}
      if(round>0){try{const rec=(state.mods.get(d.id)||[]).find(x=>(+x['修改次數']||0)===round);if(rec&&!String(rec['確認修正日']||'').trim())await setConfirm(d.id,round,true,{quiet:true})}catch(err){toast(`自動標記${roundLabel(round)}設計完成確認失敗：${err.message}`,true)}}
      refreshView();
    }

    /* 電腦檔案上傳（Apps Script 上傳頁，放在 iframe 內） */
    const up={nonce:'',id:'',round:0,skip:false,afterReply:true,inflight:false,last:null};
    function openDrUpload(id,round,skip,supp){
      const row=allRows().find(r=>idKey(r)===id);if(!row)return;
      Object.assign(up,{nonce:uuid(),id,round,skip,supp:Boolean(supp),avatar:false,inflight:false,last:null});
      const start=parseDay(row['開始日期']),dt=isNaN(start)?null:new Date(start),url=new URL(UPLOAD_PAGE);
      url.searchParams.set('mode','case-design');url.searchParams.set('caseId',id);url.searchParams.set('round',String(round));url.searchParams.set('designer',row['設計負責人']||'');url.searchParams.set('client',row['客戶別']||'');
      url.searchParams.set('year',dt?String(dt.getUTCFullYear()):'');url.searchParams.set('month',dt?String(dt.getUTCMonth()+1).padStart(2,'0'):'');url.searchParams.set('closeNonce',up.nonce);
      url.hash=new URLSearchParams({token:session().token}).toString();
      $('upTitle').textContent=`${id}．${roundLabel(round)}設計圖上傳`;
      const fr=$('upFrame');fr.credentialless=true;fr.referrerPolicy='no-referrer';fr.src=url.toString();$('upModal').hidden=false;
    }
    function openAvatarUpload(){
      if(!loggedIn()||nameLocked())return;
      if(personaSnapAvatar(session().name||session().user)||personaSnapAvatar(session().user)){toast('頭像使用個人形象快照，不能上傳照片更換');return}
      Object.assign(up,{nonce:uuid(),id:'',round:0,skip:false,inflight:false,last:null,avatar:true});
      const url=new URL(UPLOAD_PAGE);url.searchParams.set('mode','user');url.searchParams.set('account',selfAccount());url.searchParams.set('closeNonce',up.nonce);
      url.hash=new URLSearchParams({token:session().token}).toString();
      $('upTitle').textContent='設定我的頭像';
      const fr=$('upFrame');fr.credentialless=true;fr.referrerPolicy='no-referrer';fr.src=url.toString();$('upModal').hidden=false;
    }
    function closeUp(){up.avatar=false;const fr=$('upFrame');$('upModal').hidden=true;if(fr)fr.src='about:blank';hideBadge('upBadge');up.nonce='';up.inflight=false}
    window.addEventListener('message',ev=>{
      const data=ev.data;if(!data||typeof data!=='object'||typeof data.type!=='string')return;
      if(data.type==='machi-nas-folder-picker-ready'){clearTimeout(nas.readyTimer);nas.readyHost=String(data.host||ev.origin||'');if(nas.readyHost)try{localStorage.setItem(NAS_MEM,JSON.stringify({host:nas.readyHost,at:Date.now()}))}catch(e){}return}
      if(data.type==='machi-user-avatar-updated'){
        if(!up.nonce||!up.avatar||data.closeNonce!==up.nonce)return;
        const u=String(data.imageUrl||data.url||'').trim();closeUp();if(u.startsWith('http'))st2.avatar=u;
        toast('頭像已更新');loadUserSettings(true).then(()=>{renderLogin();if(state.view==='settings')renderSettings()});renderLogin();if(state.view==='settings')renderSettings();return;
      }
      if(data.type==='machi-case-design-upload-progress'){
        if(!up.nonce||data.closeNonce!==up.nonce)return;
        const done=Number(data.done)||0,total=Number(data.total)||0,was=up.inflight;up.inflight=true;
        if(!was){$('upModal').hidden=true;if(!up.supp)openDrEditor(up.id,{folders:[],round:up.round,skip:up.skip})}
        showBadge('upBadge',`設計圖上傳中 ${done}/${total}${data.currentFileName?`：${data.currentFileName}`:''}`);return;
      }
      if(data.type==='machi-case-design-images-updated'){
        if(!up.nonce||data.closeNonce!==up.nonce)return;
        const id=String(data.caseId||up.id),count=Number(data.count)||0,failed=Number(data.failedCount)||0,round=up.round,skip=up.skip;
        const wasSupp=up.supp;closeUp();toast(failed?`已上傳 ${count} 張，${failed} 張失敗，請檢查後重新上傳`:`已上傳 ${count} 張設計圖`,Boolean(failed));
        if(wasSupp){refreshMods(id).then(async()=>{if(count)await afterSuppBackup(id,round);const ml=$('mmList');if(ml&&state.modId===id)ml.innerHTML=modListHtml(id);refreshView()}).catch(()=>{});return}
        openDrEditor(id,{folders:[],round,skip});
        drFinish(id,round,{skip}).then(()=>{if(count&&round>0){const rec=(state.mods.get(id)||[]).find(x=>(+x['修改次數']||0)===round);if(rec&&!String(rec['確認修正日']||'').trim())setConfirm(id,round,true,{quiet:true}).then(refreshView).catch(()=>{})}}).catch(err=>toast(`圖片已上傳成功，但自動帶入信件失敗：${err.message}`,true));
        return;
      }
      if(data.type==='machi-nas-folder-backup-started'){
        if(!nas.nonce||data.nonce!==nas.nonce)return;
        nas.backing=true;showBadge('nasBadge','NAS 資料夾備份中，可以繼續操作頁面其他地方...');
        const paths=(Array.isArray(data.paths)&&data.paths.length?data.paths:[data.path]).map(p=>String(p||'').trim()).filter(Boolean);
        if(nas.afterReply&&nas.id)openDrEditor(nas.id,{folders:paths,round:nas.round,skip:nas.skip});return;
      }
      if(data.type==='machi-nas-folder-previews'){
        if(!nas.nonce||data.nonce!==nas.nonce)return;
        if(nas.afterReply&&!nas.skip&&nas.id&&String(data.caseId||'')===String(nas.id))drEarlyPreviews(nas.id,data.items);
        return;
      }
      if(data.type==='machi-nas-folder-selected'){
        if(!nas.nonce||data.nonce!==nas.nonce)return;
        const {purpose,id,afterReply,skip,round,range,supp}=nas;nas.nonce='';nasClearWatch();hideBadge('nasBadge');nas.purpose='case';nas.afterReply=false;nas.skip=false;nas.range=null;
        if(purpose==='insert'){const p=String(data.path||'').trim();if(!p){toast('未選擇任何資料夾',true);return}insertNasPath(p,range);toast('已插入 NAS 路徑');return}
        const folders=Array.isArray(data.folders)?data.folders:(data.path?[{path:data.path,keyword:data.keyword||''}]:[]);
        if(!folders.length){toast('未選擇任何資料夾',true);return}
        const ok=folders.filter(f=>f.ok!==false),failed=folders.length-ok.length;
        if(!ok.length){const why=data.error||(folders.find(f=>f.error)||{}).error;toast(why?`NAS 備份失敗：${why}`:`全部 ${folders.length} 個資料夾都設定失敗，請重新選擇`,true);return}
        if(data.trackOnly){
          if(!ok.some(f=>String(f.path||'').trim())){toast('請先點進要追蹤的資料夾',true);return}
          saveCaseNas(id,ok);
          const paths=ok.map(f=>String(f.path||'').trim()).filter(Boolean),d=state.mail&&state.mail.drafts.find(x=>x.reply&&x.mode==='designer'&&x.id===id&&x.dr);
          if(d){d.dr.folders=paths;drMutate(d,r=>{const b=r.querySelector('#v5DrNas');if(b)b.innerHTML=drNasHtml(paths)});if(state.view==='mail'){saveMailDraft();renderMail()}}
          if(state.view==='detail')renderDetail();
          toast('已記錄 NAS 路徑，之後這個資料夾裡修改過的圖會自動追蹤備份到後續輪次');return;
        }
        saveCaseNas(id,ok);
        const ff={};for(const f of ok){const p=String(f.path||'').trim();if(!p)continue;for(const n of (Array.isArray(f.backup&&f.backup.uploadedFiles)?f.backup.uploadedFiles:[])){const nm=String(n||'').trim();if(nm&&!ff[nm])ff[nm]=p}}
        toast(String(data.summary||'').trim()||(failed?`已設定 ${ok.length} 個 NAS 來源資料夾（${failed} 個備份失敗，已略過）`:'已設定 NAS 來源資料夾'));
        if(afterReply&&id)drFinish(id,round,{folders:ok.map(f=>f.path||'').filter(Boolean),fileFolders:ff,skip}).catch(err=>toast(`NAS 備份已完成，但自動帶入回信編輯器失敗：${err.message}`,true));
        else if(id)refreshMods(id).then(async()=>{if(supp)await afterSuppBackup(id,round);const ml=$('mmList');if(ml&&state.modId===id)ml.innerHTML=modListHtml(id);refreshView()});
        return;
      }
    });
    document.addEventListener('click',async e=>{
      const t=e.target;
      const src=t.closest?.('[data-dr-src]')?.dataset.drSrc;
      if(src&&state.drChoice){
        if(src==='later'){drLaterForm();return}
        const {id,round,reuse,unsentImgs}=state.drChoice,skip=Boolean($('drSkip')&&$('drSkip').checked);state.drChoice0=state.drChoice;$('drModal').hidden=true;state.drChoice=null;
        const supp=Boolean(state.drChoice0&&state.drChoice0.supp);
        if(src==='unsent')startReply(id,'designer',{round,skip,folders:reuse.map(i=>i.path).filter(Boolean),unsentImgs});
        else if(src==='nas')nasOpen({id,round,afterReply:!supp,skip,supp});
        else if(src==='same')nasOpen({id,round,mode:'reuse',folders:reuse,afterReply:!supp,skip,supp});
        else openDrUpload(id,round,skip,supp);
        return;
      }
      if(t.closest?.('[data-dr-later-back]')&&state.drChoice){const c=state.drChoice;openDrChooser(c.id,c.supp?c.round:undefined);return}
      if(t.closest?.('[data-dr-later-go]')&&state.drChoice){
        const choice=state.drChoice,path=String($('drLaterPath').value||'').trim().replace(/\\+/g,'/').replace(/^\/+|\/+$/g,''),kw=String($('drLaterKw').value||'').trim();
        if(!path){toast('請填寫 NAS 資料夾路徑',true);return}
        if(!kw&&!await emcUI.confirm('沒有填檔名關鍵字，資料夾內所有檔案都會被當成這個案件的圖，同資料夾若有其他案件的檔案會被誤抓。仍要繼續嗎？'))return;if(state.drChoice!==choice||!$('drModal')||$('drModal').hidden)return;
        const {id,round}=state.drChoice;$('drModal').hidden=true;state.drChoice=null;
        saveCaseNas(id,[{path,keyword:kw}]);
        startReply(id,'designer',{round,skip:true,later:true,folders:[path]});
        toast('已登記 NAS 路徑；信寄出後，公司電腦的背景程式會自動補備份圖片');
        return;
      }
      if(t.closest?.('[data-dr-close]')||t.id==='drModal'){$('drModal').hidden=true;state.drChoice=null;return}
      if(t.closest?.('[data-avatar-upload]')){openAvatarUpload();return}
      if(t.closest?.('[data-up="min"]')){$('upModal').hidden=true;if(up.nonce)showBadge('upBadge','設計圖上傳視窗已縮小（點此還原）');return}
      if(t.closest?.('[data-up="close"]')){const nonce=up.nonce;if(up.inflight&&!await emcUI.confirm('上傳進行中，確定要關閉嗎？已上傳成功的圖片會保留。'))return;if(up.nonce!==nonce||!$('upModal')||$('upModal').hidden)return;closeUp();return}
      if(t.closest?.('#upBadge')&&up.nonce&&!up.inflight){$('upModal').hidden=false;hideBadge('upBadge');return}
      if(t.matches?.('.rev-sel')){const k=t.dataset.selKey;if(t.checked)state.selImg.add(k);else state.selImg.delete(k);selBarUpdate();return}
      if(t.id==='mmSelAll'){document.querySelectorAll('#mmList .rev-sel').forEach(b=>{b.checked=t.checked;if(t.checked)state.selImg.add(b.dataset.selKey);else state.selImg.delete(b.dataset.selKey)});selBarUpdate();return}
      const sa=t.closest?.('[data-sel]');if(sa){if(sa.dataset.sel==='delete')removeSelectedImages();else openMovePicker();return}
      const mvr=t.closest?.('[data-mv-round]');if(mvr){moveSelectedImages(Number(mvr.dataset.mvRound)||0);return}
      if(t.closest?.('[data-mv-case]')){const v=String($('mvCase')&&$('mvCase').value.replace(/^\s*設計D/i,'')||'').trim();if(v)moveSelectedImages(state.mvCtx?state.mvCtx.crossRound:0,v);return}
      const ra=t.closest?.('[data-rev-addimg]');if(ra){openDrChooser(state.modId,+ra.dataset.revAddimg);return}
      const npc=t.closest?.('[data-np-reason]');
      if(npc){const box=npc.closest('[data-row]'),inp=box?.querySelector('[data-f="subReason"]');if(inp){inp.value=npc.dataset.npReason;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.focus()}return}
      const rd=t.closest?.('[data-rev-del]');
      if(rd){
        const inModal=Boolean(rd.closest('#mmList')),id=inModal?state.modId:(rd.closest('[data-case]')?.dataset.case||state.detailId||state.modId),n=+rd.dataset.revDel;if(!id)return;
        if(!await emcUI.confirm(`確定要刪除 ${id} 的「${roundLabel(n)}」修改紀錄嗎？\n\n只會刪除這一輪的修改紀錄（文字與圖片關聯），案件本身不會被刪除；Google Drive 原始檔案不會被刪除，其他輪次的編號不變。`,{danger:true,okText:'刪除'}))return;if(!rd.isConnected||(inModal&&state.modId!==id))return;
        rd.disabled=true;
        api('deleteModificationRecord',{record:{caseId:id,count:n}}).then(()=>{state.mods.set(id,(state.mods.get(id)||[]).filter(m=>(+m['修改次數']||0)!==n));const ml=$('mmList');if(inModal&&ml)ml.innerHTML=modListHtml(id);if(state.view==='detail'&&state.detailId===id){try{renderDetail()}catch(e){}}refreshView();loadDatabase(true,true).catch(()=>{});toast(`已刪除 ${caseNo(id)} 的${roundLabel(n)}修改紀錄（案件本身不受影響）`)}).catch(err=>{rd.disabled=false;toast(`刪除失敗：${err.message}`,true)});
        return;
      }
      const rc=t.closest?.('[data-rev-confirm]');
      if(rc){
        const id=state.modId,n=+rc.dataset.revConfirm,done=rc.classList.contains('is-done');rc.disabled=true;
        setConfirm(id,n,!done).then(()=>{if(state.modId===id)$('mmList').innerHTML=modListHtml(id);refreshView();toast(done?`已取消 ${caseNo(id)} ${roundLabel(n)} 修正確認`:`已確認 ${caseNo(id)} ${roundLabel(n)} 修正完成`)}).catch(err=>{rc.disabled=false;toast(`${done?'取消確認':'確認修正完成'}失敗：${err.message}`,true)});
        return;
      }
      if(t.closest?.('[data-mm="toggle"]')){const f=$('mmForm');f.hidden=false;$('mmToggle').hidden=true;f.scrollIntoView({block:'nearest'});setTimeout(()=>f.elements.content.focus(),50);return}
    });

    /* ---------- 您的案件進度（專案負責人確認過稿中案件完成） ---------- */
    const ownerMatches=r=>{
      if(!loggedIn())return false;
      const raw=String(r['專案負責人']||'').trim(),owner=norm(raw.startsWith('@')?raw:raw),email=norm((raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[''])[0]);
      const s=session(),me=[s.user,s.name].map(norm).filter(Boolean),acct=selfAccount();
      return Boolean((owner&&me.some(n=>n===owner))||(owner&&acct&&owner===acct)||(email&&acct&&email===acct));
    };

    /* 補充資料只開放給：設計部、企劃部、填單的專案負責人本人，以及同一組的組員（例如 Celine 填單，Celine 組的人都看得到）；其他人隱藏 */
    function settingsFor(value){
      const raw=String(value||'').trim();if(!raw)return null;
      const email=(raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[''])[0],plain=raw.replace(/[（(].*?[）)]/g,'').trim();
      const keys=[raw,plain,email].map(norm).filter(Boolean);
      return state.settings.find(x=>[x['名字'],x['顯示名'],x['帳號']].some(v=>keys.includes(norm(v))))||null;
    }
    function ownerGroupOf(row){
      const raw=String(row['專案負責人']||'').trim(),hit=settingsFor(raw);
      if(hit&&String(hit['組別']||'').trim())return String(hit['組別']).trim();
      const plain=norm(raw.replace(/[（(].*?[）)]/g,'')),g=state.settings.map(x=>String(x['組別']||'').trim()).find(v=>v&&plain&&norm(v.replace(/組$/,''))===plain);
      return g||'';
    }
    function canSeeSupp(row){
      if(!loggedIn())return false;
      if(isAdminAcct()||isMachiUser())return true;
      const dept=String(sessionDept()||'').trim();
      if(/設計部|企劃部/.test(dept)||hasDesignerRole()||isDesignerSession())return true;
      if(ownerMatches(row))return true;
      const mine=settingsFor(selfAccount())||settingsFor(session().name||session().user),myGroup=String((mine&&mine['組別'])||sessionRawGroup()||'').trim(),og=ownerGroupOf(row);
      if(og&&myGroup&&norm(og)===norm(myGroup))return true;
      const leader=norm(og.replace(/組$/,'')),me=[session().name,session().user].map(norm);
      return Boolean(leader&&me.includes(leader));
    }

    /* ---------- 專案通知：設計師的新案件／新修改需求、提出需求者收到設計師回覆（過稿中）；用紅點數字顯示在左側「專案」，點開後標出該案件 ---------- */
    const NT_LABEL={new:'新案件',mod:'新修改需求',reply:'設計師已回覆'};
    function designerMatches(r){
      if(!loggedIn())return false;const s=session(),me=[s.user,s.name,String(selfAccount()||'').split('@')[0]].map(norm).filter(Boolean);
      return String(r['設計負責人']||'').split(/[,，、;；s]+/).map(norm).filter(Boolean).some(n=>me.includes(n));
    }
    function notifItems(){
      if(!loggedIn()||!state.loaded)return [];const out=[],asDesigner=isDesignerSession();
      for(const r of allRowsRaw()){
        const id=idKey(r),st=String(r['狀態']||'').trim();
        if(asDesigner&&designerMatches(r)){
          if(st==='未開始')out.push({key:'new:'+id,id,type:'new'});
          else if(hasPendingMod(r)||st==='修改中'){const n=(state.mods.get(id)||[]).filter(m=>!String(m['確認修正日']||'').trim()).reduce((a,m)=>Math.max(a,+m['修改次數']||0),0);if(hasPendingMod(r)||n)out.push({key:'mod:'+id+':'+n,id,type:'mod'})}
        }
        if(st==='過稿中'&&ownerMatches(r)){const ms=state.mods.get(id)||[];const last=ms.reduce((a,m)=>String(m['圖片更新時間']||'')>a?String(m['圖片更新時間']||''):a,'');out.push({key:'reply:'+id+':'+roundOf(id)+':'+last,id,type:'reply'})}
      }
      return out;
    }
    const seenKey=()=>'v5Seen:'+(selfAccount()||session().user||'');
    const seenSet=()=>{try{const a=JSON.parse(localStorage.getItem(seenKey())||'null');return new Set(Array.isArray(a)?a:[])}catch(e){return new Set()}};
    const unseenItems=()=>{const sn=seenSet();return notifItems().filter(x=>!sn.has(x.key))};
    function updateProjBadge(){
      const b=document.querySelector('[data-nav="projects"]');if(!b)return;const n=unseenItems().length;let el=b.querySelector('.rail-badge');
      if(!n){el?.remove();return}
      if(!el){el=document.createElement('span');el.className='rail-badge';b.appendChild(el)}
      el.textContent=n>99?'99+':String(n);b.title='專案（'+n+' 則新通知）';
    }
    function markNotifSeen(){try{const cur=notifItems().map(x=>x.key),sn=seenSet();cur.forEach(k=>sn.add(k));localStorage.setItem(seenKey(),JSON.stringify([...sn].slice(-400)))}catch(e){}}
    function applyHl(){
      if(state.view!=='projects'||!state.hl||!state.hl.size)return;let first=null;
      for(const [id,label] of state.hl){const el=document.querySelector('[data-case="'+CSS.escape(id)+'"],[data-row-id="'+CSS.escape(id)+'"]');if(!el)continue;el.classList.add('is-notify');el.setAttribute('data-nt',label);const ct=el.querySelector('.card-top');if(ct)ct.setAttribute('data-nt',label);if(!first)first=el}
      if(first&&!state.hlScrolled){state.hlScrolled=true;first.scrollIntoView({block:'center',behavior:'smooth'})}
    }
    document.addEventListener('click',e=>{const el=e.target.closest?.('.is-notify');if(!el||!state.hl)return;const id=el.dataset.case||el.dataset.rowId;state.hl.delete(id);el.classList.remove('is-notify');el.removeAttribute('data-nt')},true);
    const ntKnown=new Set();
    function showNtToast(items){
      let reg=$('ntRegion');if(!reg){reg=document.createElement('div');reg.id='ntRegion';reg.className='nt-toast-region';reg.setAttribute('aria-live','polite');document.body.appendChild(reg)}
      const x=items[0],r=allRowsRaw().find(r=>idKey(r)===x.id)||{};
      const t=document.createElement('div');t.className='nt-toast';t.setAttribute('role','status');
      t.innerHTML='<span class="nt-ic">🔔</span><div><span class="nt-eb">'+esc(NT_LABEL[x.type])+'</span><span class="nt-ti">'+esc(x.id+' '+(r['專案名稱']||''))+'</span><div class="nt-me">'+esc((r['客戶別']||'')+(items.length>1?'　另有 '+(items.length-1)+' 則新通知':'　點此查看'))+'</div></div><button type="button" class="nt-x" aria-label="關閉">×</button>';
      const kill=()=>{t.classList.remove('is-visible');setTimeout(()=>t.remove(),320)};
      t.addEventListener('click',e=>{if(e.target.closest('.nt-x')){kill();return}kill();document.querySelector('[data-nav="projects"]')?.click()});
      reg.appendChild(t);requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('is-visible')));setTimeout(kill,9000);
    }
    /* 系統通知（瀏覽器／手機的通知中心）：使用者在「設定」自己開啟，分頁在背景或畫面隱藏時才跳，避免和網站內的提示重複 */
    const bnOn=()=>{try{return localStorage.getItem('v5BrowserNotify')==='1'&&typeof Notification!=='undefined'&&Notification.permission==='granted'}catch(e){return false}};
    function sysNotify(items){
      if(!bnOn()||!document.hidden||!items.length)return;
      try{const x=items[0],r=allRowsRaw().find(r=>idKey(r)===x.id)||{},n=new Notification('EMC 設計需求：'+NT_LABEL[x.type],{body:(x.id+' '+(r['客戶別']||'')+'_'+(r['專案名稱']||'')).slice(0,80)+(items.length>1?'　另有 '+(items.length-1)+' 則':''),tag:'emc-nt',icon:'assets/EMC_design_logo.svg'});n.onclick=()=>{window.focus();n.close();document.querySelector('[data-nav="projects"]')?.click()}}catch(e){}
    }
    function notifyCardHtml(){
      const sup=typeof Notification!=='undefined',on=bnOn(),perm=sup?Notification.permission:'unsupported';
      return '<div class="set-card gm-card"><div class="gm-row"><div><b>系統通知</b><p class="page-sub">'+(!sup?'這個瀏覽器不支援系統通知（iPhone 需先「加入主畫面」才支援）。':perm==='denied'?'瀏覽器已封鎖通知，請到瀏覽器的網站設定把通知改成允許。':on?'已開啟：被指派新案、有修改需求或收到回信時，會在背景用系統通知提醒你。':'開啟後，被指派新案、有修改需求或收到回信時，即使網站在背景也會用系統通知提醒你。')+'</p></div>'+(sup&&perm!=='denied'?'<button type="button" class="btn'+(on?'':' primary')+'" data-bn-toggle>'+(on?'關閉通知':'開啟通知')+'</button>':'')+'</div></div>';
    }
    document.addEventListener('click',async e=>{
      if(!e.target.closest||!e.target.closest('[data-bn-toggle]'))return;
      try{if(bnOn()){localStorage.setItem('v5BrowserNotify','0');toast('已關閉系統通知')}else{const p=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(p==='granted'){localStorage.setItem('v5BrowserNotify','1');toast('已開啟系統通知');try{new Notification('EMC 設計需求',{body:'通知已開啟',icon:'assets/EMC_design_logo.svg'})}catch(err){}}else toast('沒有取得通知權限',true)}}catch(err){toast('無法設定通知',true)}
      if(state.view==='settings')renderSettings();
    });
    /* 管理者／Machi：有新的「回報中」問題回報時跳提示（每 3 分鐘背景讀一次；第一次只記下現有的，不會一次跳一堆舊的） */
    const issSeenKey=()=>'v5IssueSeen:'+(selfAccount()||session().user||'');
    let issNtAt=0,issNtBusy=false;
    async function checkIssueNotify(force){
      if(!loggedIn()||!(isIssueManager()||acc('issue.report',true))||issNtBusy||document.hidden)return;
      if(!force&&Date.now()-issNtAt<180000)return;
      issNtBusy=true;issNtAt=Date.now();
      try{
        const data=await api('listIssueReports'),list=(Array.isArray(data.reports)?data.reports:[]).map(r=>normIssue(r));
        if(!issues.loaded||state.view==='issues'){issues.list=list;issues.loaded=true}
        {const s0=session(),me=new Set([s0.name,s0.user,selfAccount()].map(x=>String(x||'').trim()).filter(Boolean)),rk=r=>'r:'+r.rowNumber+':'+r['回覆時間'],mine=list.filter(r=>r['管理者回覆']&&me.has(String(r['姓名']).trim())),k2='v5IssueReplySeen:'+(selfAccount()||s0.user||'');
          let seen2=null;try{seen2=JSON.parse(localStorage.getItem(k2)||'null')}catch(e){}
          const save2=()=>{try{localStorage.setItem(k2,JSON.stringify(mine.map(rk).slice(-400)))}catch(e){}};
          if(!Array.isArray(seen2))save2();
          else{const fresh2=mine.filter(r=>!seen2.includes(rk(r)));
            if(fresh2.length&&state.view!=='issues'){showIssueReplyToast(fresh2);if(bnOn()&&document.hidden){try{new Notification('EMC 設計需求：管理者回覆了你的問題回報',{body:fresh2[0]['管理者回覆'].slice(0,80),tag:'emc-issue-reply',icon:'assets/EMC_design_logo.svg'})}catch(e){}}}
            if(fresh2.length)save2()}}
        if(!isIssueManager())return;
        updateIssueDot(list);
        const keys=list.filter(r=>r['狀態']==='回報中').map(r=>'i:'+r.rowNumber+':'+r['時間']);
        let seen=null;try{seen=JSON.parse(localStorage.getItem(issSeenKey())||'null')}catch(e){}
        if(!Array.isArray(seen)){try{localStorage.setItem(issSeenKey(),JSON.stringify(keys))}catch(e){}return}
        const fresh=list.filter(r=>r['狀態']==='回報中'&&!seen.includes('i:'+r.rowNumber+':'+r['時間']));
        if(!fresh.length)return;
        if(state.view==='issues'){markIssuesSeen(list);if(issues.loaded)renderIssuesPage(true);return}
        showIssueToast(fresh);
        if(bnOn()&&document.hidden){try{new Notification('EMC 設計需求：新問題回報',{body:fresh[0]['內容'].slice(0,80),tag:'emc-issue',icon:'assets/EMC_design_logo.svg'})}catch(e){}}
        markIssuesSeen(list);
      }catch(e){}finally{issNtBusy=false}
    }
    /* 左側「問題」選單紅點：管理者有「回報中」且還沒打開問題回報頁看過的回報就亮；打開該頁就熄 */
    const issViewedKey=()=>'v5IssueViewed:'+(selfAccount()||session().user||'');
    const issKey=r=>'i:'+r.rowNumber+':'+r['時間'];
    let issUnread=0;
    function updateIssueDot(list){
      const open=list.filter(r=>r['狀態']==='回報中').map(issKey);
      if(state.view==='issues'){try{localStorage.setItem(issViewedKey(),JSON.stringify(open.slice(-400)))}catch(e){}}
      let seen=[];try{seen=JSON.parse(localStorage.getItem(issViewedKey())||'[]')}catch(e){}
      if(!Array.isArray(seen))seen=[];
      const n=open.filter(k=>!seen.includes(k)).length;
      if(n!==issUnread){issUnread=n;renderRailExtra()}
    }
    function markIssuesSeen(list){try{localStorage.setItem(issSeenKey(),JSON.stringify(list.filter(r=>r['狀態']==='回報中').map(r=>'i:'+r.rowNumber+':'+r['時間']).slice(-400)))}catch(e){}}
    function showIssueReplyToast(items){
      let reg=$('ntRegion');if(!reg){reg=document.createElement('div');reg.id='ntRegion';reg.className='nt-toast-region';reg.setAttribute('aria-live','polite');document.body.appendChild(reg)}
      const x=items[0],t=document.createElement('div');t.className='nt-toast';t.setAttribute('role','status');
      t.innerHTML='<span class="nt-ic">💬</span><div><span class="nt-eb">管理者回覆了你的問題回報</span><span class="nt-ti">'+esc(x['管理者回覆'].slice(0,40))+'</span><div class="nt-me">'+(items.length>1?'另有 '+(items.length-1)+' 則　':'')+'點此查看</div></div><button type="button" class="nt-x" aria-label="關閉">×</button>';
      const kill=()=>{t.classList.remove('is-visible');setTimeout(()=>t.remove(),320)};
      t.addEventListener('click',e=>{if(e.target.closest('.nt-x')){kill();return}kill();document.querySelector('[data-ext="issues"]')?.click()});
      reg.appendChild(t);requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('is-visible')));setTimeout(kill,12000);
    }
    function showIssueToast(items){
      let reg=$('ntRegion');if(!reg){reg=document.createElement('div');reg.id='ntRegion';reg.className='nt-toast-region';reg.setAttribute('aria-live','polite');document.body.appendChild(reg)}
      const x=items[0],t=document.createElement('div');t.className='nt-toast';t.setAttribute('role','status');
      t.innerHTML='<span class="nt-ic">🛠</span><div><span class="nt-eb">新問題回報</span><span class="nt-ti">'+esc((x['姓名']||'未登入')+'：'+x['內容'].slice(0,40))+'</span><div class="nt-me">'+(items.length>1?'另有 '+(items.length-1)+' 則　':'')+'點此查看</div></div><button type="button" class="nt-x" aria-label="關閉">×</button>';
      const kill=()=>{t.classList.remove('is-visible');setTimeout(()=>t.remove(),320)};
      t.addEventListener('click',e=>{if(e.target.closest('.nt-x')){kill();return}kill();document.querySelector('[data-ext="issues"]')?.click()});
      reg.appendChild(t);requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('is-visible')));setTimeout(kill,12000);
    }
    function checkNtToast(){
      checkIssueNotify();
      try{const fresh=unseenItems().filter(x=>!ntKnown.has(x.key));fresh.forEach(x=>ntKnown.add(x.key));const byHelper=Boolean(window.__asNotice&&window.__asNotice(fresh));if(fresh.length&&!byHelper&&state.view!=='projects')showNtToast(fresh);if(fresh.length)sysNotify(fresh)}catch(e){}
    }
    function openNotify(){
      const items=unseenItems();if(!items.length)return;
      state.hl=new Map();state.hlScrolled=false;for(const x of items)state.hl.set(x.id,state.hl.has(x.id)?state.hl.get(x.id)+'＋'+NT_LABEL[x.type]:NT_LABEL[x.type]);
      markNotifSeen();updateProjBadge();try{window.__asRefresh&&window.__asRefresh()}catch(e){}
      const c={};items.forEach(x=>{c[x.type]=(c[x.type]||0)+1});
      toast(Object.keys(NT_LABEL).filter(k=>c[k]).map(k=>NT_LABEL[k]+' '+c[k]+' 件').join('、'));
      applyHl();
    }
    const ownerRows=()=>loggedIn()?allRowsRaw().filter(r=>String(r['狀態']||'').trim()==='過稿中'&&ownerMatches(r)).sort(byNewest):[];
    const ownerDayKey=()=>`v5OwnerProgressDay:${selfAccount()||session().user||''}`;
    function ownerMenuLabel(){const n=ownerRows().length;return n?`您的案件進度（${n}）`:'您的案件進度'}
    function ownerItemsHtml(items){
      return items.length?items.map(r=>{const id=esc(idKey(r));return `<div class="op-item"><label class="op-check"><input type="checkbox" data-op-check value="${id}"><span class="op-main"><b>${esc(r['客戶別']||'未填客戶')}｜${esc(r['專案名稱']||'未填專案')}</b><small>${id}｜設計師 ${esc(r['設計負責人']||'未指定')}｜${esc(r['開始日期']||'-')}-${esc(r['結束日期']||'-')}</small><span class="op-label">客戶已確認完成</span></span></label><button type="button" class="op-btn" data-op-detail="${id}">查看詳情</button><button type="button" class="op-btn warn" data-op-modify="${id}">需要修改</button></div>`}).join(''):'<div class="empty">目前沒有過稿中的案件需要確認</div>';
    }
    /* 「您的案件進度」整頁的搜尋：編號、客戶別、專案名稱、設計師、日期 */
    function ownerFilter(items){
      const q=String(state.ownerQuery||'').trim().toLowerCase();if(!q)return items;
      return items.filter(r=>[idKey(r),r['客戶別'],r['專案名稱'],r['設計負責人'],r['開始日期'],r['結束日期']].some(v=>String(v||'').toLowerCase().includes(q)));
    }
    document.addEventListener('input',e=>{
      if(!e.target||e.target.id!=='ownerSearch'||state.view!=='owner')return;
      state.ownerQuery=e.target.value;const list=$('opPList');if(!list)return;
      const keep=new Set([...list.querySelectorAll('[data-op-check]:checked')].map(i=>i.value));
      const shown=ownerFilter(ownerRows());
      list.innerHTML=shown.length?ownerItemsHtml(shown):'<div class="empty">沒有符合的案件</div>';
      list.querySelectorAll('[data-op-check]').forEach(i=>{if(keep.has(i.value))i.checked=true});syncOwnerSel();
    });
    const ownerSubText=n=>n?`您有 ${n} 個案件正在過稿中。客戶確認完成的請勾選，按「確認送出」會直接改為已完成；客戶要調整的請按「需要修改」填寫修改需求。`:'';
    /* 彈窗版（只有每天第一次進站的提醒使用）與整頁版（左側「進度」）共用同一份清單 */
    function renderOwnerList(){
      const items=ownerRows();
      $('opSub').textContent=ownerSubText(items.length);$('opList').innerHTML=ownerItemsHtml(items);syncOwnerSel();
    }
    function renderOwnerPage(){
      const stage=$('stage');
      if(!loggedIn()){stage.innerHTML='<div class="page"><h2 class="page-title">您的案件進度</h2><div class="notice error" role="alert">請先登入後再查看案件進度。</div><div class="form-actions"><button type="button" class="btn primary" data-lp-open>登入</button></div></div>';return}
      const items=ownerRows();
      stage.innerHTML=`<div class="page">${delReviewHtml()}<div class="page-top"><div><h2 class="page-title">您的案件進度</h2><p class="page-sub">${esc(ownerSubText(items.length)||'目前沒有過稿中的案件需要確認。')}</p></div><label class="search owner-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input id="ownerSearch" type="search" placeholder="搜尋編號、客戶、專案、設計師" value="${esc(state.ownerQuery||'')}" aria-label="搜尋案件進度"></label></div><div class="op-list op-page-list" id="opPList">${ownerItemsHtml(ownerFilter(items))}</div><div class="form-actions"><button type="button" class="btn primary" id="opPSubmit" disabled>確認送出</button></div></div>`;
      syncOwnerSel();
    }
    function syncOwnerSel(){
      const root=state.view==='owner'?$('opPList'):$('opList'),b=state.view==='owner'?$('opPSubmit'):$('opSubmit');if(!root||!b)return;
      const checks=[...root.querySelectorAll('[data-op-check]')];checks.forEach(i=>i.closest('.op-item')?.classList.toggle('is-checked',i.checked));
      const n=checks.filter(i=>i.checked).length;b.disabled=!n;b.textContent=n?`確認送出（${n}）`:'確認送出';
    }
    function openOwner(auto){
      if(!loggedIn()){startLogin();return}
      if(auto!==true){closeOwner();show('owner');return}
      renderOwnerList();
      try{localStorage.setItem(ownerDayKey(),ymd(taipeiToday()))}catch(err){}
      $('ownerModal').hidden=false;
    }
    const closeOwner=()=>{$('ownerModal').hidden=true};
    async function submitOwner(){
      const page=state.view==='owner',root=page?$('opPList'):$('opList'),b=page?$('opPSubmit'):$('opSubmit');
      const ids=[...root.querySelectorAll('[data-op-check]:checked')].map(i=>i.value);if(!ids.length)return;
      b.disabled=true;b.textContent='送出中…';
      try{
        const data=await api('ownerConfirmCases',{caseIds:ids});
        const done=new Map((data.rows||[]).map(x=>[String(x.id),x]));
        done.forEach((x,id)=>applyLocalEdit(id,{'狀態':'已完成'}));
        if(done.size)refreshView();
        const skipped=data.skipped||[];
        toast(skipped.length?`已完成 ${done.size} 筆，${skipped.length} 筆未變更：${skipped.map(x=>`${x.id}（${x.reason}）`).join('、')}`:`已確認 ${done.size} 筆案件完成`,Boolean(skipped.length&&!done.size));
        if(page){if(state.view==='owner')renderOwnerPage()}else{renderOwnerList();if(!ownerRows().length)closeOwner()}
        renderRailExtra();
      }catch(err){toast(`確認失敗：${err.message}`,true);syncOwnerSel()}
    }
    function maybeOwnerDaily(attempt=0){
      if(attempt>30||window.__v5OwnerShown)return;
      if(!state.loaded||!loggedIn()){setTimeout(()=>maybeOwnerDaily(attempt+1),2000);return}
      window.__v5OwnerShown=true;
      let seen='';try{seen=localStorage.getItem(ownerDayKey())||''}catch(err){}
      if(seen===ymd(taipeiToday())||!ownerRows().length)return;
      if(state.view==='login'||state.view==='mail'||state.view==='form'||state.view==='owner'){return}
      openOwner(true);
    }
    setTimeout(()=>maybeOwnerDaily(),1500);
    setInterval(()=>{try{if(!document.hidden&&state.loaded)renderRailExtra()}catch(err){}},30000);
    document.addEventListener('click',e=>{
      const t=e.target;
      if(t.closest('[data-op-close]')||t.id==='ownerModal'){closeOwner();return}
      if(t.closest('[data-op-page]')){closeOwner();show('owner');return}
      if(t.closest('#opSubmit')||t.closest('#opPSubmit')){submitOwner();return}
      const d=t.closest('[data-op-detail]');if(d){closeOwner();state.ownerReturn=true;state.detailId=d.dataset.opDetail;state.editing=false;show('detail');return}
      const m=t.closest('[data-op-modify]');
      if(m){
        const id=m.dataset.opModify,r=allRows().find(x=>idKey(x)===id);if(!r)return;
        if(!acc('request.mail',true)){toast('此帳號沒有回信權限',true);return}
        if(!String(r['Gmail信件串ID']||'').trim()){toast('這個案件還沒有透過系統寄出過需求信，請到案件列表使用「發信」',true);return}
        closeOwner();startReply(id,'modification');return;
      }
    });
    document.addEventListener('change',e=>{if(e.target.matches?.('[data-op-check]'))syncOwnerSel()});

    /* ---------- 問題回報（整頁；沿用舊網站的回報列表、狀態管理與送出） ---------- */
    const ISSUE_STATUSES=['回報中','評估中','處理中','已完成','已否決'];
    const issues={list:[],loading:false,loaded:false,error:'',draft:{c:'',s:''}};
    const isIssueManager=()=>acc('issue.manage',isAdminAcct());
    const normIssue=(r,n)=>{const st=ISSUE_STATUSES.includes(String(r['狀態']||'').trim())?String(r['狀態']).trim():'回報中';return {rowNumber:Number(r.rowNumber||n)||0,'姓名':String(r['姓名']||''),'時間':String(r['時間']||''),'內容':String(r['內容']||''),'修改建議':String(r['修改建議']||''),'狀態':st,'狀態更改時間':String(r['狀態更改時間']||r[st]||r['時間']||''),'管理者回覆':String(r['管理者回覆']||''),'回覆時間':String(r['回覆時間']||'')}};
    async function loadIssues(force){
      if(issues.loading||(issues.loaded&&!force))return;
      issues.loading=true;issues.error='';if(state.view==='issues')renderIssuesPage();
      try{const data=await api('listIssueReports');issues.list=(Array.isArray(data.reports)?data.reports:[]).map(r=>normIssue(r));issues.loaded=true}
      catch(err){issues.error=err.message||'讀取失敗'}
      issues.loading=false;if(state.view==='issues'){try{const s0=session(),me=new Set([s0.name,s0.user,selfAccount()].map(x=>String(x||'').trim()).filter(Boolean));localStorage.setItem('v5IssueReplySeen:'+(selfAccount()||s0.user||''),JSON.stringify(issues.list.filter(r=>r['管理者回覆']&&me.has(String(r['姓名']).trim())).map(r=>'r:'+r.rowNumber+':'+r['回覆時間']).slice(-400)))}catch(e){}renderIssuesPage(true);if(isIssueManager()&&issues.loaded)markIssuesSeen(issues.list)}
    }
    function replyHtml(r,mgr){
      if(mgr)return `<div class="issue-reply is-edit"><label class="issue-meta">管理者回覆${r['回覆時間']?'（'+esc(r['回覆時間'])+'）':''}</label><textarea class="input" maxlength="500" data-issue-reply-text="${r.rowNumber}" placeholder="寫下處理說明或回覆，儲存後回報人看得到" rows="2">${esc(r['管理者回覆'])}</textarea><button type="button" class="btn" data-issue-reply="${r.rowNumber}">儲存回覆</button></div>`;
      return r['管理者回覆']?`<div class="issue-reply"><b>管理者回覆</b>${r['回覆時間']?' <span class="issue-meta">'+esc(r['回覆時間'])+'</span>':''}<div>${esc(r['管理者回覆'])}</div></div>`:'';
    }
    async function saveIssueReply(btn){
      if(!isIssueManager()){toast('此帳號沒有回覆的權限',true);return}
      const n=Number(btn.dataset.issueReply),r=issues.list.find(x=>x.rowNumber===n),ta=document.querySelector('[data-issue-reply-text="'+n+'"]');if(!r||!ta)return;
      btn.disabled=true;btn.textContent='儲存中…';
      try{const data=await api('replyIssueReport',{rowNumber:n,reply:ta.value.trim()});Object.assign(r,normIssue(data.row||{...r,'管理者回覆':ta.value.trim()},n));toast('回覆已儲存')}
      catch(err){toast('回覆儲存失敗：'+err.message,true)}
      renderIssuesPage(true);
    }
    function issuesListHtml(){
      if(issues.loading&&!issues.list.length)return '<div class="empty">載入中...</div>';
      if(issues.error&&!issues.list.length)return `<div class="empty">列表載入失敗：${esc(issues.error)}　<button type="button" class="btn" data-issue-reload>重新讀取</button></div>`;
      if(!issues.list.length)return '<div class="empty">目前尚無回報</div>';
      const mgr=isIssueManager();
      return issues.list.map(r=>{
        const st=r['狀態'],ctl=mgr?`<select class="issue-status issue-st-${st}" data-issue-row="${r.rowNumber}" aria-label="回報狀態">${ISSUE_STATUSES.map(o=>`<option value="${o}"${o===st?' selected':''}>${o}</option>`).join('')}</select>`:`<span class="issue-status issue-st-${st}">${esc(st)}</span>`;
        return `<article class="issue-item"><div class="issue-main"><div class="issue-content">${esc(r['內容'])}</div><div class="issue-meta">回報時間：${esc(r['時間']||'-')}${r['姓名']?` ・ ${esc(r['姓名'])}`:''}</div><div class="issue-meta">修改建議：${esc(r['修改建議']||'無')}</div>${replyHtml(r,mgr)}</div><div class="issue-side">${ctl}<div class="issue-meta">狀態更改時間：${esc(r['狀態更改時間']||r['時間']||'-')}</div></div></article>`;
      }).join('');
    }
    function renderIssuesPage(keepForm){
      if(issues.loaded&&state.view==='issues'&&isIssueManager())updateIssueDot(issues.list);
      const stage=$('stage');
      let draft=issues.draft;if(keepForm||$('issueForm')){const f=$('issueForm');if(f)draft={c:f.elements.content.value,s:f.elements.suggestion.value}}
      const canReport=loggedIn()&&acc('issue.report',true);
      stage.innerHTML=`<div class="page"><div class="page-top"><div><h2 class="page-title">問題回報${issues.list.length?` <small style="font-weight:700;color:var(--muted)">(${issues.list.length})</small>`:''}</h2><p class="page-sub">回報使用上遇到的問題或建議；管理者可以更新處理狀態。</p></div></div>
        ${canReport?`<form class="issue-form" id="issueForm"><label class="field"><span class="label">內容 <b>*</b></span><textarea class="input" name="content" maxlength="300" placeholder="請描述遇到的問題" required style="padding:10px 14px;min-height:100px">${esc(draft.c)}</textarea><span class="issue-count" data-issue-count="content">${draft.c.length}/300</span></label><label class="field"><span class="label">修改建議 <small>（選填）</small></span><textarea class="input" name="suggestion" maxlength="300" placeholder="希望怎麼調整或改善" style="padding:10px 14px;min-height:100px">${esc(draft.s)}</textarea><span class="issue-count" data-issue-count="suggestion">${draft.s.length}/300</span></label><div class="form-actions"><button type="submit" class="btn primary" id="issueSubmit">送出</button></div></form>`:'<div class="notice">此帳號沒有新增問題回報的權限。</div>'}
        <h3 class="issue-list-title">回報列表</h3><div class="issue-list" id="issueList">${issuesListHtml()}</div></div>`;
      if(!issues.loaded&&!issues.loading&&!issues.error)loadIssues();
    }
    async function submitIssue(form){
      const content=form.elements.content.value.trim(),suggestion=form.elements.suggestion.value.trim();
      if(!content){toast('請填寫問題內容',true);return}
      if(!loggedIn()){toast('請先登入後再回報問題',true);startLogin();return}
      if(!acc('issue.report',true)){toast('此帳號沒有新增問題回報的權限',true);return}
      issues.draft={c:content,s:suggestion};
      const s=session(),reporter=s.name||s.user||selfAccount()||'未登入',b=$('issueSubmit');b.disabled=true;b.textContent='送出中…';
      try{
        const data=await api('reportIssue',{report:{name:reporter,content,suggestion}});
        if(data.row){const c=normIssue(data.row,data.rowNumber);issues.list=[c,...issues.list.filter(x=>x.rowNumber!==c.rowNumber)]}else issues.loaded=false;
        toast('問題回報已送出，謝謝回報');issues.draft={c:'',s:''};form.reset();renderIssuesPage();if(!issues.loaded)loadIssues(true);
      }catch(err){toast(`問題回報送出失敗：${err.message}`,true);b.disabled=false;b.textContent='送出'}
    }
    async function changeIssueStatus(sel){
      if(!acc('issue.manage',isAdminAcct())){toast('此帳號沒有更新問題狀態的權限',true);return}
      const n=Number(sel.dataset.issueRow),r=issues.list.find(x=>x.rowNumber===n);if(!r||sel.value===r['狀態'])return;
      const prev={...r};r['狀態']=sel.value;renderIssuesPage(true);
      try{const data=await api('updateIssueReportStatus',{rowNumber:n,status:sel.value});Object.assign(r,normIssue(data.row||{...r},n));toast(`回報狀態已更新為${r['狀態']}`)}
      catch(err){Object.assign(r,prev);toast(`回報狀態寫入失敗，已還原：${err.message}`,true)}
      if(state.view==='issues')renderIssuesPage(true);
    }
    document.addEventListener('submit',e=>{if(e.target.id==='issueForm'){e.preventDefault();submitIssue(e.target)}});
    document.addEventListener('input',e=>{const t=e.target;if(t.closest&&t.closest('#issueForm')&&t.name){const c=document.querySelector(`[data-issue-count="${t.name}"]`);if(c)c.textContent=`${t.value.length}/300`}});
    document.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('[data-issue-row]'))changeIssueStatus(t)});
    document.addEventListener('click',e=>{const rb=e.target.closest&&e.target.closest('[data-issue-reply]');if(rb){saveIssueReply(rb);return}if(e.target.closest&&e.target.closest('[data-issue-reload]')){issues.error='';loadIssues(true)}});


    /* ---------- 短網址（左側欄「短網址」：建立、命名、自訂短碼、編輯、刪除） ---------- */
    const links={list:[],loading:false,loaded:false,error:'',editing:'',editDraft:null,project:'',query:'',selected:new Set(),creating:false,saving:false,batch:{open:false,text:'',p:'',np:'',v:'group',us:'',um:'',uc:'',busy:false,result:null}};
    /* 短網址用主站網域 emc-art.com/<短碼>：DNS 走 Cloudflare 代理時由 Worker 直接 302 並計點擊，否則由 404.html 轉址；go.emc-art.com 舊連結仍有效 */
    const SHORT_BASE=()=>'https://emc-art.com/';
    const SHORT_CODE_RE=/^(?:[A-Za-z0-9\u3400-\u9fff\uf900-\ufaff]{2,32})$/;
    const validShortCode=c=>SHORT_CODE_RE.test(c)&&(/[\u3400-\u9fff\uf900-\ufaff]/.test(c)||c.length>=3);
    const shortFull=c=>SHORT_BASE()+c;   /* 複製與連結都用中文原字（不轉成 %E5%A4… 的編碼，瀏覽器開啟時會自己處理） */
    async function loadLinks(force){
      if(links.loading||(links.loaded&&!force))return;
      links.loading=true;links.error='';if(state.view==='links')renderLinksPage(true);
      try{const data=await api('listShortLinks');links.list=Array.isArray(data.links)?data.links:[];links.loaded=true}
      catch(err){links.error=err.message||'讀取失敗'}
      links.loading=false;if(state.view==='links')renderLinksPage(true);
    }
    const linkProjects=()=>{const set=new Set(links.list.map(l=>l.project).filter(Boolean));return [...set].sort((a,b)=>a.localeCompare(b,'zh-Hant'))};
    // 選項加上前綴，避免真實分類名稱與「新增分類」控制值撞名；API 仍只接收分類名稱。
    const linkReadDraft=f=>({n:f.elements.name.value,c:f.elements.code.value,u:f.elements.url.value,p:f.elements.project.value,np:f.elements.newProject.value,v:f.elements.visibility.value,us:f.elements.utmSource.value,um:f.elements.utmMedium.value,uc:f.elements.utmCampaign.value});
    const linkProjectValue=f=>f.elements.project.value==='new'?f.elements.newProject.value.trim():f.elements.project.value.replace(/^project:/,'').trim();
    const LINK_VIS=[['group','同組別','同組別的同事與管理者看得到'],['all','全部登入者','所有登入的同事都看得到'],['self','僅自己','只有你與管理者看得到']];
    const linkVisLabel=v=>({group:'同組別',all:'全部登入者',self:'僅自己'}[v]||'同組別');
    const linkVisCode=v=>({'全部':'all','僅自己':'self'}[v]||'group');
    const linkUtmValues=f=>({utmSource:f.elements.utmSource.value.trim(),utmMedium:f.elements.utmMedium.value.trim(),utmCampaign:f.elements.utmCampaign.value.trim()});
    function linkUtmField(draft,id){
      const has=draft.us||draft.um||draft.uc;
      return `<details class="field link-wide link-utm"${has?' open':''}><summary>UTM 追蹤參數 <small>（選填，轉址時自動加到目的網址，供 GA 辨識來源）</small></summary><div class="link-utm-grid"><label class="field"><span class="label">來源 utm_source</span><input class="input" name="utmSource" maxlength="100" list="${id}Src" autocomplete="off" placeholder="例如：line" value="${esc(draft.us||'')}"><datalist id="${id}Src"><option value="facebook"><option value="instagram"><option value="line"><option value="edm"><option value="google"><option value="youtube"></datalist></label><label class="field"><span class="label">媒介 utm_medium</span><input class="input" name="utmMedium" maxlength="100" list="${id}Med" autocomplete="off" placeholder="例如：social" value="${esc(draft.um||'')}"><datalist id="${id}Med"><option value="social"><option value="cpc"><option value="email"><option value="banner"><option value="qrcode"></datalist></label><label class="field"><span class="label">活動 utm_campaign</span><input class="input" name="utmCampaign" maxlength="100" autocomplete="off" placeholder="例如：summer_2026" value="${esc(draft.uc||'')}"></label></div><p class="link-hint">目的網址已經有的 utm 參數不會被覆蓋。</p></details>`;
    }
    function linkVisibilityField(draft,id){
      const sel=draft.v||'group';
      return linkUtmField(draft,id)+`<div class="field link-visibility"><label class="label" for="${id}">誰看得到</label><div class="link-select-wrap"><select class="input link-select" id="${id}" name="visibility">${LINK_VIS.map(([k,n,d])=>`<option value="${k}"${k===sel?' selected':''} title="${d}">${n}</option>`).join('')}</select>${linkIcon('chevron')}</div></div>`;
    }
    function linkProjectField(draft,id){
      const projects=linkProjects(),selected=draft.p||'',isNew=selected==='new';
      if(selected.startsWith('project:')&&!projects.includes(selected.slice(8)))projects.push(selected.slice(8));
      projects.sort((a,b)=>a.localeCompare(b,'zh-Hant'));
      return `<div class="field link-project"><label class="label" for="${id}">專案分類</label><div class="link-select-wrap"><select class="input link-select" id="${id}" name="project" data-link-project aria-controls="${id}New" aria-expanded="${isNew}"><option value="">未分類</option>${projects.map(n=>`<option value="${esc('project:'+n)}"${selected==='project:'+n?' selected':''}>${esc(n)}</option>`).join('')}<option value="new"${isNew?' selected':''}>＋新增分類</option></select>${linkIcon('chevron')}</div><label class="field link-new-project" id="${id}New"${isNew?'':' hidden'}><span class="label">新分類名稱 <small>（最多 60 字）</small></span><input class="input" name="newProject" maxlength="60" value="${esc(draft.np||'')}" placeholder="輸入新分類名稱"${isNew?' required':' disabled'}></label></div>`;
    }
    function linkIcon(kind){
      const paths={copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',edit:'<path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',delete:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',chevron:'<path d="m6 9 6 6 6-6"/>'};
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[kind]||''}</svg>`;
    }
    function linkCodeField(value,editing){
      return `<label class="field link-wide"><span class="label">${editing?'短碼':'自訂短碼'} <small>（英文、數字、中文；英數至少 3 碼，中文至少 2 字${editing?'':'；選填'}）</small></span><span class="link-code-row"><span class="link-base">${esc(SHORT_BASE())}</span><input class="input" name="code" maxlength="32" pattern="[A-Za-z0-9\u3400-\u9fff\uf900-\ufaff]{2,32}"${editing?' required':''} autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${editing?'夏季活動2026':'留空自動產生，例如：夏季活動2026'}" value="${esc(value)}"></span></label>`;
    }
    function linkCardHtml(l){
      const full=SHORT_BASE()+l.code,fullHref=shortFull(l.code);
      if(links.editing===l.code){
        const draft=links.editDraft&&links.editDraft.key===l.code?links.editDraft:{n:l.name||'',p:l.project?'project:'+l.project:'',np:'',v:linkVisCode(l.visibility),us:l.utmSource||'',um:l.utmMedium||'',uc:l.utmCampaign||'',c:l.code,u:l.url};
        return `<form class="link-item link-edit" data-link-edit="${esc(l.code)}"><div class="link-section-head link-wide"><h3>編輯短網址</h3><span class="link-hint">儲存後立即更新</span></div><label class="field"><span class="label">名稱</span><input class="input" name="name" maxlength="60" value="${esc(draft.n)}" placeholder="例如：夏季活動素材"></label>${linkProjectField(draft,'linkEditProject')}${linkVisibilityField(draft,'linkEditVisibility')}${linkCodeField(draft.c,true)}<label class="field link-wide"><span class="label">原始網址 <b>*</b></span><input class="input" name="url" type="url" value="${esc(draft.u)}" required></label><div class="link-form-actions link-wide"><button type="button" class="btn link-btn" data-link-cancel>取消</button><button type="submit" class="btn link-btn link-btn-primary"${links.saving?' disabled':''}>${links.saving?'儲存中…':'儲存變更'}</button></div></form>`;
      }
      return `<article class="link-item"><div class="link-main"><div class="link-card-heading">${l.canEdit?`<label class="link-check" title="選取"><input type="checkbox" data-link-sel="${esc(l.code)}"${links.selected.has(l.code)?' checked':''} aria-label="選取 ${esc(l.name||l.code)}"></label>`:''}<h3 class="link-name">${esc(l.name||l.code)}</h3><span class="link-tag${l.project?'':' link-tag-none'}">${esc(l.project||'未分類')}</span><span class="link-tag link-tag-vis link-vis-${linkVisCode(l.visibility)}">${linkVisLabel(linkVisCode(l.visibility))}</span></div><a class="link-short" href="${esc(fullHref)}" target="_blank" rel="noopener">${esc(full)}</a><div class="link-meta link-destination" title="${esc(l.url)}">原始網址 · ${esc(l.url)}</div>${l.utmSource||l.utmMedium||l.utmCampaign?`<div class="link-meta link-utm-line">UTM · ${[l.utmSource,l.utmMedium,l.utmCampaign].map(v=>v?esc(v):'—').join(' / ')}</div>`:''}<div class="link-meta">${esc(l.owner||'')}${l.group?` ・ ${esc(l.group)}`:''}${l.owner?' · ':''}${l.updatedAt?'更新於 ':'建立於 '}${esc(l.updatedAt||l.createdAt||'')}</div></div><div class="link-clicks" title="${l.lastClickAt?`最後點擊：${esc(l.lastClickAt)}`:'尚無點擊'}"><b>${Number(l.clicks||0).toLocaleString('zh-TW')}</b><span>累計點擊</span><i class="link-uniq" title="同一個訪客（IP＋瀏覽器）只算一次；上線前的舊點擊沒有訪客紀錄"><b>${Number(l.uniqueClicks||0).toLocaleString('zh-TW')}</b><span>不重複點擊</span></i></div><div class="link-actions"><button type="button" class="btn link-btn link-btn-copy" data-link-copy="${esc(l.code)}">${linkIcon('copy')}複製</button>${l.canEdit?`<button type="button" class="btn link-btn link-btn-edit" data-link-editbtn="${esc(l.code)}">${linkIcon('edit')}編輯</button><button type="button" class="btn link-btn link-btn-delete" data-link-del="${esc(l.code)}">${linkIcon('delete')}刪除</button>`:''}</div></article>`;
    }
    /* 搜尋：名稱、短碼／完整短網址、原始網址、專案、建立者、組別、UTM；空白分隔的多個關鍵字要全部符合 */
    const linkSearchWords=()=>String(links.query||'').normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
    function linkMatches(l,words){
      const hay=[l.name,SHORT_BASE()+l.code,l.url,l.project,l.owner,l.group,l.utmSource,l.utmMedium,l.utmCampaign].map(v=>String(v||'')).join('\n').normalize('NFKC').toLowerCase();
      return words.every(w=>hay.includes(w));
    }
    const linkVisible=()=>{const words=linkSearchWords();return links.list.filter(l=>(!links.project||(links.project==='__none'?!l.project:l.project===links.project))&&(!words.length||linkMatches(l,words)))};
    function refreshLinkList(){
      const list=$('linkList');if(!list)return;
      list.innerHTML=linksListHtml();
      const bulk=$('linkBulkWrap');if(bulk)bulk.innerHTML=linkBulkHtml();
      const n=$('linkCount');if(n)n.textContent=`${linkVisible().length} 筆`;
    }
    const linkEditable=()=>linkVisible().filter(l=>l.canEdit);
    function linkBulkHtml(){
      const ed=linkEditable();if(!ed.length)return '';
      const n=ed.filter(l=>links.selected.has(l.code)).length;
      return `<div class="link-bulk" id="linkBulk"><label class="link-check link-check-all"><input type="checkbox" data-link-selall${n&&n===ed.length?' checked':''}> <span>全選（${ed.length}）</span></label><span class="link-hint" data-link-selcount>${n?`已選 ${n} 筆`:'勾選後可一次刪除多筆'}</span><button type="button" class="btn link-btn link-btn-delete" data-link-delsel${n?'':' disabled'}>${linkIcon('delete')}刪除選取${n?`（${n}）`:''}</button></div>`;
    }
    function updateLinkBulk(){
      const box=$('linkBulk');if(!box)return;
      const ed=linkEditable(),n=ed.filter(l=>links.selected.has(l.code)).length;
      const all=box.querySelector('[data-link-selall]');if(all){all.checked=!!n&&n===ed.length;all.indeterminate=!!n&&n<ed.length}
      box.querySelector('[data-link-selcount]').textContent=n?`已選 ${n} 筆`:'勾選後可一次刪除多筆';
      const b=box.querySelector('[data-link-delsel]');b.disabled=!n;b.innerHTML=`${linkIcon('delete')}刪除選取${n?`（${n}）`:''}`;
    }
    function linksListHtml(){
      if(links.loading&&!links.list.length)return '<div class="empty">載入中...</div>';
      if(links.error&&!links.list.length)return `<div class="empty">列表載入失敗：${esc(links.error)}　<button type="button" class="btn" data-link-reload>重新讀取</button></div>`;
      if(!links.list.length)return '<div class="empty">還沒有短網址</div>';
      const shown=linkVisible(),searching=linkSearchWords().length>0;if(!shown.length)return `<div class="empty">${searching?'找不到符合的短網址':'這個分類沒有短網址'}</div>`;
      const gk=l=>(l.owner||'')+'|'+(l.createdAt||''),cnt={};shown.forEach(l=>{cnt[gk(l)]=(cnt[gk(l)]||0)+1});
      const done={};
      return shown.map(l=>{const k=gk(l);if(searching||!l.createdAt||cnt[k]<2)return linkCardHtml(l);if(done[k])return '';done[k]=1;return linkGroupHtml(k,shown.filter(x=>gk(x)===k))}).join('');
    }
    const linkGroupLine=l=>(l.name?l.name+' ':'')+shortFull(l.code);
    function linkGroupHtml(key,items){
      const open=!(links.groupClosed&&links.groupClosed.has(key)),head=items[0],canEdit=items.every(l=>l.canEdit);
      if(links.groupEdit===key){
        const text=links.groupDraft!=null?links.groupDraft:items.map(l=>(l.name?l.name+' ':'')+l.url).join(String.fromCharCode(10));
        return `<form class="link-item link-group link-edit" data-group-edit="${esc(key)}"><div class="link-section-head link-wide"><h3>編輯整包（${items.length} 筆）</h3><span class="link-hint">每行對應一筆，格式「名稱 原始網址」，行數需相同</span></div><textarea class="input link-batch-text link-wide" name="gtext" rows="${Math.min(items.length+2,16)}" spellcheck="false">${esc(text)}</textarea><div class="link-form-actions link-wide"><button type="submit" class="btn primary link-btn">儲存整包</button><button type="button" class="btn link-btn" data-group-cancel>取消</button></div></form>`;
      }
      return `<article class="link-item link-group" data-group="${esc(key)}"><div class="link-main"><div class="link-card-heading"><h3 class="link-name">批次建立 ${items.length} 筆</h3><span class="link-tag">${esc(head.project||'未分類')}</span><span class="link-tag link-tag-vis link-vis-${linkVisCode(head.visibility)}">${linkVisLabel(linkVisCode(head.visibility))}</span></div><div class="link-meta">${esc(head.owner||'')} · ${esc(head.createdAt)}</div>${open?`<ol class="link-batch-list link-group-rows"><li class="link-group-head" aria-hidden="true"><span>短網址</span><span>名稱／原始網址</span><span>累計點擊</span><span>不重複點擊</span></li>${items.map(l=>`<li><b><a href="${esc(shortFull(l.code))}" target="_blank" rel="noopener">${esc(SHORT_BASE()+l.code)}</a></b><span class="link-group-dest" title="${esc(l.url)}">${esc(l.name||'')} → ${esc(l.url)}</span><span class="link-num link-num-total" title="${l.lastClickAt?`最後點擊：${esc(l.lastClickAt)}`:'尚無點擊'}">${Number(l.clicks||0).toLocaleString('zh-TW')}</span><span class="link-num link-num-uniq">${Number(l.uniqueClicks||0).toLocaleString('zh-TW')}</span></li>`).join('')}</ol>`:''}</div><div class="link-clicks" title="${items.length} 筆合計"><b>${items.reduce((t,l)=>t+Number(l.clicks||0),0).toLocaleString('zh-TW')}</b><span>累計點擊</span><i class="link-uniq" title="各筆不重複點擊的合計"><b>${items.reduce((t,l)=>t+Number(l.uniqueClicks||0),0).toLocaleString('zh-TW')}</b><span>不重複點擊</span></i></div><div class="link-actions"><button type="button" class="btn link-btn link-btn-copy" data-group-copy="${esc(key)}">複製整包</button><button type="button" class="btn link-btn" data-group-toggle="${esc(key)}">${open?'收合':'展開'}</button>${canEdit?`<button type="button" class="btn link-btn" data-group-editbtn="${esc(key)}">編輯整包</button><button type="button" class="btn link-btn" data-group-del="${esc(key)}">刪除整包</button>`:''}</div></article>`;
    }
    const linkGroupItems=key=>links.list.filter(l=>l.createdAt&&(l.owner||'')+'|'+l.createdAt===key);
    async function saveLinkGroup(form){
      const key=form.dataset.groupEdit,items=linkGroupItems(key),lines=parseBatchLines(form.elements.gtext.value);
      links.groupDraft=form.elements.gtext.value;
      if(lines.length!==items.length){toast(`行數需為 ${items.length} 行（目前 ${lines.length} 行）`,true);return}
      if(links.saving)return;links.saving=true;const b=form.querySelector('[type=submit]');b.disabled=true;b.textContent='儲存中…';
      try{
        for(let i=0;i<items.length;i++){
          const l=items[i],n=lines[i];if(n.name===(l.name||'')&&n.url===l.url)continue;
          const data=await api('updateShortLink',{code:l.code,newCode:l.code,name:n.name,project:l.project||'',visibility:linkVisCode(l.visibility),url:n.url});
          links.list=links.list.map(x=>x.code===l.code?data.link:x);
        }
        links.groupEdit='';links.groupDraft=null;links.saving=false;toast('整包已更新');if(state.view==='links')renderLinksPage(true);
      }catch(err){links.saving=false;toast(`儲存失敗：${err.message}`,true);if(state.view==='links')renderLinksPage(true)}
    }
    /* 批次：每行一個網址，可在網址前或後加名稱（例如「夏季素材 https://…」）；逗號、Tab 也行 */
    function parseBatchLines(raw){
      return String(raw||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(line=>{
        const m=line.match(/https?:\/\/[^\s,，\t]+/i);
        if(!m)return {url:line,name:'',before:'',after:''};
        const name=(line.slice(0,m.index)+' '+line.slice(m.index+m[0].length)).replace(/[,，\t]+/g,' ').replace(/\s+/g,' ').trim();
        return {url:m[0],name,before:line.slice(0,m.index),after:line.slice(m.index+m[0].length)};
      });
    }
    function linkBatchHtml(){
      const b=links.batch,r=b.result,n=parseBatchLines(b.text).length;
      const res=r?`<div class="link-batch-result"><div class="link-section-head"><h3>已建立 ${r.created.length} 筆${r.failed.length?`，${r.failed.length} 筆失敗`:''}</h3><span><button type="button" class="btn link-btn link-btn-copy" data-batch-copy>複製全部（含名稱）</button> <button type="button" class="btn link-btn" data-batch-clear>清除結果</button></span></div>${r.created.length?`<ol class="link-batch-list">${r.created.map(l=>`<li><b>${esc(SHORT_BASE()+l.code)}</b><span title="${esc(l.url)}">${esc(l.name||l.url)}</span></li>`).join('')}</ol>`:''}${r.failed.length?`<ul class="link-batch-fail">${r.failed.map(f=>`<li>第 ${f.index+1} 行：${esc(f.error)}　<small>${esc(f.url)}</small></li>`).join('')}</ul>`:''}</div>`:'';
      return `<section class="link-batch" id="linkBatchBox"><form class="link-form link-batch-form" id="linkBatchForm"><div class="link-section-head link-wide"><h3>建立批次短網址</h3><span class="link-hint">一次貼上大量網址，每行一筆</span></div><label class="field link-wide"><span class="label">網址清單 <small>（每行一個；可在網址前面或後面加名稱，最多 200 筆）</small></span><textarea class="input link-batch-text" name="batchText" rows="8" spellcheck="false" placeholder="https://example.com/a&#10;夏季素材 https://example.com/b&#10;https://example.com/c 秋季素材">${esc(b.text)}</textarea></label>${linkProjectField({p:b.p,np:b.np},'linkBatchProject')}${linkVisibilityField({v:b.v},'linkBatchVisibility')}<div class="link-form-actions link-wide"><span class="link-hint" id="linkBatchCount">${n?`偵測到 ${n} 筆`:'短碼會自動產生'}</span><button type="submit" class="btn link-btn link-btn-primary" id="linkBatchSubmit"${b.busy?' disabled':''}>${b.busy?'建立中…':'批次建立'}</button></div></form>${res}</section>`;
    }
    function renderLinksPage(keepForm){
      const stage=$('stage');
      const bf=$('linkBatchForm');if(keepForm&&bf){Object.assign(links.batch,{text:bf.elements.batchText.value,p:bf.elements.project.value,np:bf.elements.newProject.value,v:bf.elements.visibility.value,us:bf.elements.utmSource.value,um:bf.elements.utmMedium.value,uc:bf.elements.utmCampaign.value});const bx=$('linkBatchBox');if(bx)links.batch.open=bx.open}
      const f=$('linkForm'),draft=keepForm&&f?linkReadDraft(f):{n:'',c:'',u:'',p:'',np:'',v:'group',us:'',um:'',uc:''};
      const edit=stage.querySelector('[data-link-edit]');
      if(keepForm&&edit&&edit.dataset.linkEdit===links.editing)links.editDraft={key:links.editing,...linkReadDraft(edit)};
      if(!links.editing)links.editDraft=null;
      stage.innerHTML=`<div class="page link-page"><div class="page-top"><div><h2 class="page-title">短網址 <span class="link-total">${links.list.length}</span></h2><p class="page-sub">讓每個連結更好分享。自訂名稱、整理專案，隨時掌握點擊成效。短網址列表只有同組別的同事（與管理者）看得到。</p></div></div>
        <form class="link-form" id="linkForm"><div class="link-section-head link-wide"><h3>建立短網址</h3><span class="link-hint">建立後自動複製連結</span></div><label class="field link-wide"><span class="label">原始網址 <b>*</b></span><input class="input" name="url" type="url" required placeholder="https://example.com/very-long-link" value="${esc(draft.u)}"></label><label class="field"><span class="label">名稱 <small>（選填，方便辨識）</small></span><input class="input" name="name" maxlength="60" placeholder="例如：夏季活動素材" value="${esc(draft.n)}"></label>${linkProjectField(draft,'linkCreateProject')}${linkVisibilityField(draft,'linkCreateVisibility')}${linkCodeField(draft.c,false)}<div class="link-form-actions link-wide"><span class="link-hint">建立者與管理者可以編輯或刪除</span><button type="submit" class="btn link-btn link-btn-primary" id="linkSubmit"${links.creating?' disabled':''}>${links.creating?'建立中…':'建立短網址'}</button></div></form>
        ${linkBatchHtml()}
        <div class="link-filter"><h3 class="link-list-title">短網址列表 <span class="link-hint" id="linkCount">${linkVisible().length} 筆</span></h3><div class="link-search"><input class="input" type="search" id="linkSearch" placeholder="搜尋名稱、短碼、網址、專案、建立者" aria-label="搜尋短網址" autocomplete="off" spellcheck="false" value="${esc(links.query)}"></div><div class="link-filter-field"><label for="linkProjectFilter">專案篩選</label><div class="link-select-wrap"><select class="input link-select" id="linkProjectFilter"><option value="">全部專案</option>${[...new Set(links.list.map(l=>l.project).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-Hant')).map(n=>`<option value="${esc(n)}"${links.project===n?' selected':''}>${esc(n)}（${links.list.filter(l=>l.project===n).length}）</option>`).join('')}<option value="__none"${links.project==='__none'?' selected':''}>未分類（${links.list.filter(l=>!l.project).length}）</option></select>${linkIcon('chevron')}</div></div></div><div id="linkBulkWrap">${linkBulkHtml()}</div><div class="link-list" id="linkList">${linksListHtml()}</div></div>`;
      if(!links.loaded&&!links.loading&&!links.error)loadLinks();
    }
    async function copyText(t){try{await navigator.clipboard.writeText(t)}catch(err){const i=document.createElement('input');i.value=t;document.body.appendChild(i);i.select();document.execCommand('copy');i.remove()}}
    async function submitLink(form){
      const url=form.elements.url.value.trim(),name=form.elements.name.value.trim(),project=linkProjectValue(form),code=form.elements.code.value.trim();
      if(code&&!validShortCode(code)){toast('短碼只能使用英文、數字與中文；英數至少 3 碼（含中文至少 2 個字），最多 32 個字',true);return}
      if(links.creating)return;
      if(form.elements.project.value==='new'&&!project){toast('請輸入新分類名稱',true);form.elements.newProject.focus();return}
      links.creating=true;const b=$('linkSubmit');b.disabled=true;b.textContent='建立中…';
      try{
        const data=await api('createShortLink',{url,name,code,project,visibility:form.elements.visibility.value,...linkUtmValues(form)});
        links.list=[data.link,...links.list.filter(x=>x.code!==data.link.code)];
        await copyText(shortFull(data.link.code));links.creating=false;toast('短網址已建立並複製到剪貼簿');if(state.view==='links')renderLinksPage();
      }catch(err){links.creating=false;toast(`建立失敗：${err.message}`,true);if(state.view==='links')renderLinksPage(true)}
    }
    async function submitBatch(form){
      if(links.batch.busy)return;
      const items=parseBatchLines(form.elements.batchText.value),project=linkProjectValue(form);
      if(!items.length){toast('請貼上至少一個網址',true);return}
      if(items.length>200){toast('一次最多 200 筆，請分批貼上',true);return}
      if(form.elements.project.value==='new'&&!project){toast('請輸入新分類名稱',true);form.elements.newProject.focus();return}
      Object.assign(links.batch,{text:form.elements.batchText.value,p:form.elements.project.value,np:form.elements.newProject.value,v:form.elements.visibility.value,us:form.elements.utmSource.value,um:form.elements.utmMedium.value,uc:form.elements.utmCampaign.value,busy:true,open:true});
      renderLinksPage(false);
      try{
        const data=await api('createShortLinksBatch',{items,project,visibility:form.elements.visibility.value,...linkUtmValues(form)});
        links.list=[...data.created,...links.list];
        const bad=new Set(data.failed.map(f=>f.index));
        /* 複製內容＝原本那一行，只把網址換成短網址，前後文字（名稱、備註）原樣保留 */
        const lines=items.filter((_,i)=>!bad.has(i)).map((it,i)=>`${it.before}${shortFull(data.created[i].code)}${it.after}`.trim());
        links.batch.result={created:data.created,failed:data.failed,lines};
        if(!data.failed.length)links.batch.text='';
        else links.batch.text=data.failed.map(f=>items[f.index]).map(i=>`${i.name?i.name+' ':''}${i.url}`).join('\n');
        if(data.created.length)await copyText(links.batch.result.lines.join('\n'));
        toast(data.created.length?`已建立 ${data.created.length} 筆，內容（含名稱與短網址）已複製到剪貼簿`:'沒有成功建立任何短網址',!data.created.length);
      }catch(err){toast(`批次建立失敗：${err.message}`,true)}
      links.batch.busy=false;if(state.view==='links')renderLinksPage(false);
    }
    async function saveLinkEdit(form){
      if(links.saving)return;
      const old=form.dataset.linkEdit,code=form.elements.code.value.trim(),project=linkProjectValue(form);
      if(form.elements.project.value==='new'&&!project){toast('請輸入新分類名稱',true);form.elements.newProject.focus();return}
      if(!validShortCode(code)){toast('短碼只能使用英文、數字與中文；英數至少 3 碼（含中文至少 2 個字），最多 32 個字',true);return}
      links.saving=true;const b=form.querySelector('[type=submit]');b.disabled=true;b.textContent='儲存中…';
      try{
        const data=await api('updateShortLink',{code:old,newCode:code,name:form.elements.name.value.trim(),project,visibility:form.elements.visibility.value,...linkUtmValues(form),url:form.elements.url.value.trim()});
        links.list=links.list.map(x=>x.code===old?data.link:x);links.editing='';links.saving=false;toast('短網址已更新');if(state.view==='links')renderLinksPage(true);
      }catch(err){links.saving=false;toast(`儲存失敗：${err.message}`,true);if(state.view==='links')renderLinksPage(true)}
    }
    /* 刪除採「先從畫面移除、背景寫入」：伺服器要把資料庫寫回 GitHub 需要幾秒，失敗再還原 */
    async function deleteLinks(codes,label){
      codes=[...new Set(codes)].filter(c=>links.list.some(x=>x.code===c));if(!codes.length)return;
      const text=codes.length===1?`確定要刪除短網址「${label||codes[0]}」？刪除後這個短網址會失效。`:`確定要刪除選取的 ${codes.length} 筆短網址？刪除後這些短網址會失效。`;
      if(!await emcUI.confirm(text,{danger:true,okText:'刪除'}))return;codes=codes.filter(c=>links.list.some(x=>x.code===c));if(!codes.length)return;
      const removed=links.list.filter(x=>codes.includes(x.code));
      links.list=links.list.filter(x=>!codes.includes(x.code));codes.forEach(c=>links.selected.delete(c));
      if(state.view==='links')renderLinksPage(true);
      try{
        const data=codes.length===1?await api('deleteShortLink',{code:codes[0]}).then(()=>({deleted:codes,skipped:[]})):await api('deleteShortLinks',{codes});
        if(data.skipped&&data.skipped.length){links.list=[...removed.filter(x=>data.skipped.includes(x.code)),...links.list];toast(`已刪除 ${data.deleted.length} 筆；${data.skipped.length} 筆不是你建立的，未刪除`,true)}
        else toast(codes.length===1?'短網址已刪除':`已刪除 ${codes.length} 筆短網址`);
      }catch(err){links.list=[...removed,...links.list];toast(`刪除失敗，已還原：${err.message}`,true)}
      if(state.view==='links')renderLinksPage(true);
    }
    const deleteLink=code=>deleteLinks([code],(links.list.find(x=>x.code===code)||{}).name);
    document.addEventListener('input',e=>{if(e.target.id==='linkSearch'){links.query=e.target.value;refreshLinkList()}});
    document.addEventListener('input',e=>{if(e.target.name==='batchText'){const c=$('linkBatchCount');if(c){const n=parseBatchLines(e.target.value).length;c.textContent=n?`偵測到 ${n} 筆`:'短碼會自動產生'}}});
    document.addEventListener('submit',e=>{if(e.target.id==='linkBatchForm'){e.preventDefault();submitBatch(e.target)}else if(e.target.dataset.groupEdit!==undefined){e.preventDefault();saveLinkGroup(e.target)}else if(e.target.id==='linkForm'){e.preventDefault();submitLink(e.target)}else if(e.target.dataset&&e.target.dataset.linkEdit){e.preventDefault();saveLinkEdit(e.target)}});
    document.addEventListener('change',e=>{
      if(e.target.matches&&e.target.matches('[data-link-sel]')){const c=e.target.dataset.linkSel;e.target.checked?links.selected.add(c):links.selected.delete(c);updateLinkBulk();return}
      if(e.target.matches&&e.target.matches('[data-link-selall]')){linkEditable().forEach(l=>e.target.checked?links.selected.add(l.code):links.selected.delete(l.code));document.querySelectorAll('[data-link-sel]').forEach(i=>{i.checked=links.selected.has(i.dataset.linkSel)});updateLinkBulk();return}
      if(e.target.id==='linkProjectFilter'){links.project=e.target.value;renderLinksPage(true)}
      else if(e.target.matches('[data-link-project]')){
        const isNew=e.target.value==='new',field=e.target.closest('.link-project'),input=field.querySelector('[name=newProject]');
        field.querySelector('.link-new-project').hidden=!isNew;input.disabled=!isNew;input.required=isNew;e.target.setAttribute('aria-expanded',String(isNew));
        if(isNew)input.focus();
      }
    });
    document.addEventListener('click',e=>{
      const t=e.target.closest&&e.target.closest('[data-link-delsel],[data-group-copy],[data-group-toggle],[data-group-editbtn],[data-group-del],[data-group-cancel],[data-batch-copy],[data-batch-clear],[data-link-copy],[data-link-editbtn],[data-link-del],[data-link-cancel],[data-link-reload]');if(!t||t.disabled)return;
      if(t.hasAttribute('data-link-delsel')){deleteLinks(linkEditable().filter(l=>links.selected.has(l.code)).map(l=>l.code));return}
      if(t.dataset.groupCopy){const it=linkGroupItems(t.dataset.groupCopy);copyText(it.map(linkGroupLine).join(String.fromCharCode(10))).then(()=>toast(`已複製整包（${it.length} 筆）`));return}
      if(t.dataset.groupToggle){links.groupClosed=links.groupClosed||new Set();const k=t.dataset.groupToggle;links.groupClosed.has(k)?links.groupClosed.delete(k):links.groupClosed.add(k);renderLinksPage(true);return}
      if(t.dataset.groupEditbtn){links.groupEdit=t.dataset.groupEditbtn;links.groupDraft=null;renderLinksPage(true);return}
      if(t.hasAttribute('data-group-cancel')){links.groupEdit='';links.groupDraft=null;renderLinksPage(true);return}
      if(t.dataset.groupDel){const it=linkGroupItems(t.dataset.groupDel);deleteLinks(it.map(l=>l.code),`這一整包 ${it.length} 筆`);return}
      if(t.hasAttribute('data-batch-copy')){const r=links.batch.result;if(r)copyText((r.lines||r.created.map(l=>shortFull(l.code))).join('\n')).then(()=>toast('已複製全部內容（含名稱與短網址）'));return}
      if(t.hasAttribute('data-batch-clear')){links.batch.result=null;renderLinksPage(true);return}
      if(t.dataset.linkCopy){copyText(shortFull(t.dataset.linkCopy)).then(()=>toast('已複製短網址'))}
      else if(t.dataset.linkEditbtn!==undefined){links.editing=t.dataset.linkEditbtn;renderLinksPage(true)}
      else if(t.dataset.linkDel){deleteLink(t.dataset.linkDel)}
      else if(t.hasAttribute('data-link-cancel')){links.editing='';renderLinksPage(true)}
      else if(t.hasAttribute('data-link-reload')){links.error='';loadLinks(true)}
    });

    /* ---------- Gmail 串接（沿用舊網站：彈出視窗授權＋後台 gmailOauthConnect） ---------- */
    const GMAIL_CLIENT_ID='910684492076-ehgnu9u5sbgir0lm6pscdlaj0vgcsrpu.apps.googleusercontent.com',GMAIL_CHANNEL='machi-gmail-oauth-v1',GMAIL_ORIGIN='https://emc-art.com';
    const GMAIL_SCOPE='email https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.settings.basic https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.readonly';
    let gmailChannel=null,gmailPopup=null;
    const b64u=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    function ensureGmailChannel(){if(gmailChannel||!('BroadcastChannel' in window))return;gmailChannel=new BroadcastChannel(GMAIL_CHANNEL);gmailChannel.onmessage=ev=>applyGmailResult(ev.data).catch(err=>toast(`Gmail 連接失敗：${err.message}`,true))}
    async function startGmailConnect(withCalendarWrite){
      if(!loggedIn()){toast('請先登入後再連接 Gmail',true);startLogin();return}
      if(!acc('request.mail',true)){toast('此帳號沒有發送信件權限',true);return}
      try{
        const st=`machi_gmail_connect_${Date.now()}_${Math.random().toString(36).slice(2)}`,verifier=b64u(crypto.getRandomValues(new Uint8Array(32))),challenge=b64u(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
        sessionStorage.setItem('designRequestGmailConnectState',st);sessionStorage.setItem('designRequestGmailConnectVerifier',verifier);
        ensureGmailChannel();
        const p=new URLSearchParams({client_id:GMAIL_CLIENT_ID,redirect_uri:GMAIL_ORIGIN,response_type:'code',access_type:'offline',prompt:'consent',scope:GMAIL_SCOPE+(withCalendarWrite===true?' https://www.googleapis.com/auth/calendar.events':''),include_granted_scopes:'true',state:st,code_challenge:challenge,code_challenge_method:'S256'});
        const w=520,h=720;
        gmailPopup=window.open(`https://accounts.google.com/o/oauth2/v2/auth?${p}`,'machiGmailConnect',`popup=yes,width=${w},height=${h},left=${Math.max(0,Math.round((screen.width-w)/2))},top=${Math.max(0,Math.round((screen.height-h)/2))},resizable=yes,scrollbars=yes`);
        if(!gmailPopup){toast('瀏覽器封鎖了新視窗，請允許彈出視窗後再試一次',true);return}
        toast('請在新視窗完成 Gmail 連接授權...');
      }catch(err){toast(`無法開始 Gmail 連接：${err.message}`,true)}
    }
    async function applyGmailResult(r){
      if(!r||r.type!=='machi-gmail-oauth-result')return;
      const saved=sessionStorage.getItem('designRequestGmailConnectState')||'',verifier=sessionStorage.getItem('designRequestGmailConnectVerifier')||'';
      sessionStorage.removeItem('designRequestGmailConnectState');sessionStorage.removeItem('designRequestGmailConnectVerifier');
      try{gmailPopup&&gmailPopup.close&&gmailPopup.close()}catch(err){}gmailPopup=null;
      if(!saved||String(r.state||'')!==saved){toast('Gmail 連接失敗：state 不一致，請重新連接',true);return}
      if(r.error){toast(`Gmail 連接失敗：${r.errorDescription||r.error}`,true);return}
      if(!r.code){toast('Gmail 連接失敗：沒有取得授權碼',true);return}
      toast('Gmail 連接中...');
      const data=await api('gmailOauthConnect',{code:r.code,codeVerifier:verifier,redirectUri:GMAIL_ORIGIN});
      state.gmail={connected:true,address:data.gmailAddress||''};
      toast(`已連接 Gmail：${data.gmailAddress||''}`);
      try{await loadGmailContext()}catch(err){}
      if(state.view==='mail'){saveMailDraft();renderMail()}else if(state.view==='settings')renderSettings();
    }
    ensureGmailChannel();
    document.addEventListener('click',e=>{if(e.target.closest?.('[data-gmail-connect]')){e.preventDefault();startGmailConnect()}});
    function gmailCardHtml(){
      const g=state.gmail;
      if(!g&&!state.gmailLoading){state.gmailLoading=true;api('gmailStatus').then(s=>{state.gmail={connected:Boolean(s.connected),address:s.gmailAddress||''}}).catch(err=>{state.gmail={connected:false,address:'',error:err.message}}).finally(()=>{state.gmailLoading=false;if(state.view==='settings')renderSettings()})}
      return `<div class="set-card gm-card"><div class="gm-row"><div><b>Gmail 連接</b><p class="page-sub">${!g?'正在確認連接狀態…':g.connected?`已連接：${esc(g.address||'')}`:'尚未連接。連接後才能從系統寄信、回信與讀取信件串。'}</p></div><button type="button" class="btn${g&&g.connected?'':' primary'}" data-gmail-connect>${g&&g.connected?'重新授權':'串接 Gmail'}</button></div></div>`;
    }

    /* ---------- 案件詳情（直接在頁面展開，不用彈窗） ---------- */
    const slashNice=v=>{const ms=parseDay(v);return Number.isNaN(ms)?String(v||'-'):ymd(ms)};
    const imageList=row=>{try{const list=JSON.parse(row['圖片連結']||'[]');return Array.isArray(list)?list.filter(i=>i&&/^https?:\/\//.test(i.url||'')):[]}catch(err){return []}};
    /* 取消回信後保留在雲端的圖片（unsent）：只有設計部／管理者看得到並標示「尚未發信」，其他人（專案負責人、客戶端）不顯示 */
    const shownImages=row=>imageList(row).filter(i=>!i.unsent||canModEdit());
    const thumbUrl=url=>String(url).replace(/=w\d+(-h\d+)?$/,'')+'=w300';
    function editRowFrom(row){
      return newRow({client:String(row['客戶別']||''),project:String(row['專案名稱']||''),owner:String(row['專案負責人']||''),type:String(row['設計種類']||row['設計類型']||'')||undefined,stage:String(row['階段']||''),qty:String(row['數量']||''),dueTime:dueTimeOf(row),designer:String(row['設計負責人']||''),
        start:parseDay(row['開始日期']),end:parseDay(row['結束日期']),platforms:String(row['使用平台']||'').split(/\s*,\s*/).filter(Boolean),designerTouched:true,status:String(row['狀態']||'未開始').trim(),
        supp:{briefNote:row['設計簡報說明']||'',briefUrl:row['設計簡報連結']||'',assetNote:row['客戶素材說明']||'',assetUrl:row['客戶素材連結']||'',referenceNote:row['參考範例說明']||'',referenceUrl:row['參考範例連結']||'',otherNote:row['其他說明']||'',otherUrl:row['其他連結']||''}});
    }
    function startEdit(from){
      if(!loggedIn()){toast('請先登入後再編輯案件',true);startLogin();return}
      const row=allRows().find(r=>idKey(r)===state.detailId);if(!row)return;
      state.editFrom=from||'detail';state.editRow=editRowFrom(row);state.editing=true;renderDetail();
    }
    function cancelEdit(){state.editing=false;state.editRow=null;closeCal();if(state.editFrom==='list'){state.editFrom='';backToBoard();return}renderDetail()}
    function applyLocalEdit(id,headers){
      const target=state.rows.find(r=>idKey(r)===id)||state.localRows.get(id);
      if(target)Object.assign(target,headers);
      state.edits.set(id,{headers,at:Date.now()});
    }
    async function saveEdit(){
      readRowsSafe();const r=state.editRow,id=state.detailId,orig=allRows().find(x=>idKey(x)===id);if(!r||!orig||state.saving)return;
      if(!loggedIn()){toast('請先登入',true);startLogin();return}
      const problem=validateRow(r,'');if(problem){toast(problem,true);return}
      const statusChanged=r.status&&r.status!==String(orig['狀態']||'').trim(),payload={...payloadRow(r)};delete payload.details; /* 急件細節只在新增時自動帶；編輯送 details 會被當成改項目細節而要求 request.status 權限 */
      if(statusChanged)payload.status=r.status;
      const headers=[...FORM_HEADERS,...(statusChanged?['案件狀態']:[])];
      state.saving=true;renderDetail();
      try{
        await api('update',{id,row:{id,...payload},forceHeaders:headers,writeHeaders:headers});
        const local={...rowHeaders(r)};if(statusChanged)local['狀態']=r.status;
        applyLocalEdit(id,local);
        state.editing=false;state.editRow=null;state.saving=false;toast(`案件 ${caseNo(id)} 已更新`);if(state.editFrom==='list'){state.editFrom='';backToBoard()}else renderDetail();
      }catch(err){
        state.saving=false;renderDetail();
        toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新點左下角頭像登入後再儲存':`更新失敗：${err.message}`,true);
      }
    }
    function renderEdit(row){
      const stage=$('stage'),r=state.editRow,id=idKey(row);
      stage.innerHTML=`<div class="page">
        <div class="page-top"><button type="button" class="back-btn" data-act="cancel-edit">← 取消編輯</button><div><h2 class="page-title">編輯案件 <span class="id-pill" style="font-size:13px;vertical-align:middle">${esc(caseNo(id))}</span></h2><p class="page-sub">修改後按「儲存」，會直接更新資料庫；圖片與修改紀錄請到現行系統處理。</p></div></div>
        <form id="editForm" data-rowform novalidate>
          ${rowHtml(r,'edit',{status:true})}
          <div class="form-actions"><button type="submit" class="btn primary"${state.saving?' disabled':''}>${state.saving?'儲存中…':'儲存'}</button><button type="button" class="btn" data-act="cancel-edit">取消</button></div>
        </form>
      </div>`;
      updateRangeButtons();
    }
    function renderDetail(target,inlineRow){
      const row=inlineRow||allRows().find(r=>idKey(r)===state.detailId),stage=target||$('stage');if(!row){backToBoard();return}
      if(!target&&state.editing&&state.editRow){renderEdit(row);return}
      if(!target)state.lb=[];else state.lb=state.lb||[];
      const st=statusOf(row),s=schedule(row),status=String(row['狀態']||'').trim(),mods=(state.mods.get(idKey(row))||[]).slice().sort((a,b)=>(+b['修改次數']||0)-(+a['修改次數']||0));
      const ed=isDesignerSession(),editAttr=f=>ed?` lt-edit" data-edit="${f}`:'';
      const kv=(label,value,raw)=>`<div class="kv"><dt>${label}</dt><dd>${raw?value:esc(value||'-')}</dd></div>`;
      const person=(name,role)=>`<span class="person">${faceHtml(name,role)}<span>${esc(name||'未填')}</span></span>`;
      const supp=[['設計簡報','設計簡報說明','設計簡報連結'],['客戶素材','客戶素材說明','客戶素材連結'],['參考範例','參考範例說明','參考範例連結'],['其他','其他說明','其他連結']].filter(([,n,u])=>(row[n]||row[u])&&canSeeSupp(row));
      stage.innerHTML=`<div class="page">
        <div class="page-top"><button type="button" class="back-btn" data-act="back">← 返回案件列表</button><button type="button" class="btn" data-act="copy-case" data-id="${esc(idKey(row))}">複製案件連結</button></div>
        <div class="detail-head"><div><div class="card-top" style="margin-bottom:6px"><span class="id-pill">${esc(caseNo(idKey(row)))}</span><span class="client-text">${esc(row['客戶別']||'')}</span></div><h2 class="page-title">${projTagsHtml(row)}${esc(row['專案名稱']||'未填專案名稱')}</h2></div><div class="edit-actions"><span class="lt-status ${st.cls}${editAttr('status')}">${esc(st.label)}</span><span class="detail-acts">${["mail","actions"].map(k=>COL_DEFS.find(c=>c.key===k).cell(row,ed).replace(/^<td>|<\/td>$/g,"")).join("")}</span></div></div>
        ${['執行中','修改中'].includes(status)?`<div class="progress${s.late?' is-late':''}" style="max-width:420px"><div class="progress-label"><span>進度</span><span>${s.percent}%｜${esc(countdownText(s))}</span></div><div class="progress-track"><span style="${barStyle(s.percent)}"></span></div></div>`:''}
        <dl class="detail-grid">
          ${kv('專案負責人',person(row['專案負責人'],'專案負責人'),true)}${kv('設計負責人',person(row['設計負責人'],'設計負責人'),true)}${kv('設計種類／階段',`<span class="dp-wrap">${(()=>{const t=String(row['設計類型']||row['設計種類']||'').trim(),g=String(row['階段']||'').trim();return (t||ed?`<span class="lt-type lt-type-${esc(t)}${editAttr('type')}">${esc(t||'選擇')}</span>`:'')+(g||ed?`<span class="lt-stage lt-stage-${esc(g)}${editAttr('stage')}">${esc(g||'選擇')}</span>`:'')||'-'})()}</span>`,true)}
          ${kv('開始日期',slashNice(row['開始日期']))}${kv('結束日期',`${slashNice(row['結束日期'])}${dueTimeOf(row)?' '+dueLabel(row):''}${status==='修改中'&&revisionDue(row)?'':`（${countdownText(s)}）`}`)}${revisionDue(row)?kv('修改預計收到日',`${ymd(revisionDue(row).ms)}${status==='修改中'?`（${countdownText(s)}）`:''}`):''}${kv('數量',row['數量'])}
          ${loggedIn()&&acc('media.manage',false)?kv('NAS 路徑',`<span>${esc(nasTrackLabel(idKey(row))||'尚未指定')}</span> <button type="button" class="btn" data-act="nas-track" data-id="${esc(idKey(row))}" style="min-height:32px;padding:0 12px;margin-left:6px">${nasTrackLabel(idKey(row))?'更換／追加':'補上 NAS 路徑'}</button>`,true):''}
          ${kv('使用平台',row['使用平台'])}${kv('填單時間',row['填單時間'])}${kv('項目細節',`<span class="dp-wrap${editAttr('details')}">${(()=>{const items=String(row['項目細節']||'').split(/\s*[,，、]\s*/).filter(Boolean);return items.length?items.map(d=>`<span class="lt-detail" title="${esc(d)}">${esc(detailChipText(row,d))}</span>`).join(''):(ed?'<span class="lt-detail">選擇</span>':'<span class="lt-dash">-</span>')})()}</span>`,true)}
        </dl>
        ${supp.length?`<div class="detail-sec"><h3>補充資料</h3><div class="supp-list">${supp.map(([label,n,u])=>`<div class="supp-row"><b>${label}</b><span>${/^https?:\/\//i.test(row[u]||'')?`<a href="${esc(row[u])}" target="_blank" rel="noopener noreferrer">${esc(row[n]||row[u])}</a>`:esc(row[n]||row[u])}</span></div>`).join('')}</div></div>`:''}
        <div class="detail-sec"><h3>修改紀錄</h3>${mods.length?mods.map(mod=>{const no=+mod['修改次數']||0,imgs=shownImages(mod),li=(state.lb.push(imgs),state.lb.length-1);return `<div class="rev"><div class="rev-head"><span class="rev-no">${no===0?'初稿':`第 ${no} 輪修改`}</span><span class="rev-meta">${mod['修改日期']&&no>0?'預計收到 ':''}${esc(mod['修改日期']||mod['建立日期']||'')}${mod['修改人']?`｜${esc(mod['修改人'])}（填寫）`:''}</span>${mod['確認修正日']&&no>0?`<span class="rev-confirmed" title="設計師確認這一輪已修正完成">✓ 設計師已確認修正 ${esc(mod['確認修正日'])}</span>`:''}${canModEdit()?`<button type="button" class="rev-del" data-rev-del="${no}" title="刪除這一輪修改紀錄" aria-label="刪除這一輪修改紀錄"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8M7 7v3.5M9 7v3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>`:''}</div><div class="rev-text">${linkify(stripSig(mod['修改內容']||''),mod['修改內容連結'])}</div>${imgs.length?`<div class="thumbs">${imgs.slice(0,24).map((i,n)=>`<a class="design-image-preview-link${i.unsent?' is-unsent':''}" href="${esc(i.url)}" target="_blank" rel="noopener noreferrer" title="${esc(i.fileName||'設計圖')}${i.unsent?'（尚未發信，14 天內沒寄出會自動清除）':''}｜停留可放大預覽，點擊開啟原圖" data-design-image-hover-preview data-preview-label="${esc(i.fileName||'設計圖')}" aria-label="放大預覽 ${esc(i.fileName||'設計圖')}，點擊開啟原圖"><img src="${esc(thumbUrl(i.url))}" alt="${esc(i.fileName||'設計圖')}" loading="lazy" referrerpolicy="no-referrer"><span class="design-image-expand-icon" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M6 3H3v3M10 3h3v3M6 13H3v-3M10 13h3v-3"/></svg></span></a>`).join('')}</div>`:''}</div>`}).join(''):'<div class="empty">還沒有修改紀錄</div>'}</div>
      </div>`;
      if(target){target.querySelectorAll('.page-top,.detail-head,.progress,.detail-grid,.detail-actions').forEach(n=>n.remove());target.querySelector('.page')?.classList.replace('page','card-detail')}
    }

    /* ---------- 登入（沿用現行系統的登入：開新視窗到 index.html 完成，共用同一份登入狀態） ---------- */
    const SESSION_KEYS=['designRequestEditorUser','designRequestEditorDisplayName','designRequestEditorAccount','designRequestEditorToken','designRequestEditorGroup','designRequestEditorDepartment','designRequestEditorRawGroup'];
    const GOOGLE_CLIENT_ID='501170620928-dh3e431763b4ah8crq7kirmsu8m17bdj.apps.googleusercontent.com',GOOGLE_ORIGIN='https://emc-art.com',GOOGLE_CHANNEL='machi-google-oauth-v1';
    const login={error:'',busy:false,showPw:false,state:'',channel:null};
    function startLogin(){if(state.view!=='login')state.back=state.view;login.error='';login.busy=false;login.pwBusy=false;show('login')}
    function renderLoginPage(){
      setTimeout(mountGoogle,0);
      $('stage').innerHTML=`<div class="login-page">
        <img class="lp-logo" src="assets/EMC_design_logo.svg" alt="EMC 設計部">
        <h2>登入設計需求系統</h2><p class="lp-sub">請先登入才能查看。<br>請使用公司帳號登入（@emctaipei.com；呈鈺顧問用 @jadeit.cc）</p>
        ${isStandaloneApp()?(login.busy?'<div class="gsi-slot" id="gsiBtn"><div class="lp-note">登入中…</div></div>':'<button type="button" class="lp-google" data-lp="google">使用 Google 帳號登入</button><div id="gsiBtn" hidden></div>'):`<div class="gsi-slot" id="gsiBtn">${login.busy?'<div class="lp-note">登入中…</div>':''}</div>`}
        <button type="button" class="lp-toggle" data-lp="google">Google 按鈕沒反應？改用彈出視窗登入</button>
        <button type="button" class="lp-toggle" data-lp="toggle">${login.showPw?'收起密碼登入':'改用密碼登入'}</button>
        ${login.showPw?`<form class="lp-form" id="pwForm"><input class="input" name="password" type="password" placeholder="請輸入密碼" autocomplete="current-password" required><button type="submit" class="btn primary"${login.pwBusy?' disabled':''}>${login.pwBusy?'登入中…':'登入'}</button></form>`:''}
        ${login.error?`<div class="lp-error" role="alert">${esc(login.error)}</div>`:''}
        <p class="lp-note">登入狀態與現行系統共用。<br><a href="#" data-lp="cancel">先不登入，返回</a></p>
      </div>`;
    }
    document.addEventListener('machi:access-change',()=>{try{updateRail();if(state.loaded)refreshView()}catch(err){}});
    const refreshAccess=()=>{try{return window.MachiAccess&&window.MachiAccess.refresh()}catch(err){}};
    function saveSession(data){
      const st=data.settings||{},display=st.displayName||st['顯示名']||st.name||st['名字']||st['設計師名字']||data.user;
      const put={designRequestEditorUser:data.user,designRequestEditorDisplayName:display,designRequestEditorAccount:data.account||data.email||'',designRequestEditorToken:data.token,designRequestEditorGroup:st.designType||st['設計類型']||st.designGroup||'',designRequestEditorDepartment:st.department||st['部門']||'',designRequestEditorRawGroup:st.group||st['組別']||''};
      try{localStorage.setItem('v5SessionBackup',JSON.stringify(put));localStorage.removeItem('designRequestEditorLoggedOut');sessionStorage.removeItem('designRequestEditorLoggedOut');for(const [k,v] of Object.entries(put)){if(v){localStorage.setItem(k,v);sessionStorage.setItem(k,v)}else{localStorage.removeItem(k);sessionStorage.removeItem(k)}}}catch(err){}
    }
    function finishLogin(data){
      if(!data||!data.token||!data.user)throw new Error(data?.error||'登入沒有完成驗證');
      saveSession(data);refreshAccess();login.busy=false;login.pwBusy=false;login.error='';
      afterLogin();
    }
    const isStandaloneApp=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(err){return false}};
    /* 整頁跳轉登入回來：網址 #id_token=...&state=...，state 要跟出發前存的一致才採用 */
    async function handleRedirectLogin(){
      try{
        const h=new URLSearchParams(location.hash.replace(/^#/,'')),tok=h.get('id_token')||'',st=h.get('state')||'',err=h.get('error')||'';
        if(!(tok||err)||!st.startsWith('v5_login_'))return;
        let saved=null;try{saved=JSON.parse(localStorage.getItem('v5GoogleRedirect')||'null')}catch(e){}
        history.replaceState(null,'',location.pathname+location.search);
        if(!saved||saved.state!==st||Date.now()-Number(saved.at)>15*60*1000)return;
        try{localStorage.removeItem('v5GoogleRedirect')}catch(e){}
        if(err){login.error=h.get('error_description')||err;startLogin();return}
        login.busy=true;login.error='';if(state.view!=='login')startLogin();
        await googleCredential(tok);
        /* 從小遊戲的「創建自己的人物」來登入的：登入好就回到那個遊戲（assets/player-gate.js） */
        const back=String(saved.back||'');if(loggedIn()&&/^\/(office-merge|heads|newyear)\//.test(back))location.replace(back);
      }catch(e){login.busy=false}
    }
    setTimeout(handleRedirectLogin,700);
    async function googleStart(){
      if(location.origin!==GOOGLE_ORIGIN){login.error='Google 登入只能在正式網站（emctaipeiart.github.io）使用，本機測試請改用帳號密碼。';renderLoginPage();return}
      const st=`v5_login_${Date.now()}_${Math.random().toString(36).slice(2)}`,nonce=`v5_nonce_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      login.state=st;
      /* 加到主畫面的 App（standalone）：彈出視窗在 iOS 會跑到另一個瀏覽環境，結果傳不回來（要重試好幾次、最後跳 401）；改成整頁跳轉去 Google，回來後在同一個畫面完成登入 */
      if(isStandaloneApp()){try{localStorage.setItem('v5GoogleRedirect',JSON.stringify({state:st,at:Date.now()}))}catch(err){}const rp=new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:GOOGLE_ORIGIN,response_type:'id_token',scope:'openid email profile',prompt:'select_account',state:st,nonce});location.href='https://accounts.google.com/o/oauth2/v2/auth?'+rp;return}
      if(!login.channel&&'BroadcastChannel' in window){login.channel=new BroadcastChannel(GOOGLE_CHANNEL);login.channel.onmessage=ev=>googleResult(ev.data)}
      const params=new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:GOOGLE_ORIGIN,response_type:'id_token',scope:'openid email profile',prompt:'select_account',state:st,nonce});
      const win=window.open(`https://accounts.google.com/o/oauth2/v2/auth?${params}`,'machiGoogleLogin','popup=yes,width=520,height=720');
      if(!win){login.error='瀏覽器擋住了彈出視窗，請允許本網站的彈出視窗後再試一次。';renderLoginPage();return}
      login.busy=true;login.error='';renderLoginPage();
      clearInterval(login.watch);login.watch=setInterval(()=>{if(win.closed||!login.busy){clearInterval(login.watch);if(login.busy&&state.view==='login'){login.busy=false;login.state='';renderLoginPage();mountGoogle()}else login.busy=false}},800);
    }
    async function googleResult(r){
      if(!r||r.type!=='machi-google-oauth-result'||!login.state)return;
      if(r.state!==login.state){return}
      login.state='';
      if(r.error){login.busy=false;login.error=r.errorDescription||r.error;if(state.view==='login')renderLoginPage();return}
      try{finishLogin(await api('googleLogin',{credential:r.idToken||''}))}
      catch(err){login.busy=false;login.error=`登入失敗：${err.message}`;if(state.view==='login')renderLoginPage()}
    }
    async function passwordLogin(form){
      const password=String(form.elements.password.value||'');
      if(!password){login.error='請輸入密碼。';renderLoginPage();return}
      login.pwBusy=true;login.error='';renderLoginPage();
      try{finishLogin(await api('login',{account:'machi.chen@emctaipei.com',password}))}
      catch(err){login.pwBusy=false;login.busy=false;login.error=`登入失敗：${err.message}`;renderLoginPage()}
    }
    /* Google 登入：優先用頁面內的 Google 按鈕（不會跳到舊網站），失敗再用彈出視窗 */
    let gsiReady=false;
    function mountGoogle(){
      const slot=$('gsiBtn');if(!slot||login.busy)return;
      if(isStandaloneApp())return;
      const go=()=>{
        try{
          if(!gsiReady){google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:r=>googleCredential(r.credential),ux_mode:'popup',auto_select:false});gsiReady=true}
          slot.innerHTML='';google.accounts.id.renderButton(slot,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'signin_with',locale:'zh-TW',width:Math.min(340,slot.clientWidth||340)});
        }catch(err){slot.innerHTML='<div class="lp-note">Google 登入元件載入失敗，請使用下方的彈出視窗登入。</div>'}
      };
      if(window.google&&google.accounts&&google.accounts.id){go();return}
      let tag=document.getElementById('gsiScript');
      if(!tag){tag=document.createElement('script');tag.id='gsiScript';tag.src='https://accounts.google.com/gsi/client';tag.async=true;document.head.appendChild(tag)}
      tag.addEventListener('load',go,{once:true});tag.addEventListener('error',()=>{slot.innerHTML='<div class="lp-note">Google 登入元件載入失敗，請使用下方的彈出視窗登入。</div>'},{once:true});
    }
    async function googleCredential(credential){
      login.busy=true;login.error='';if(state.view==='login')renderLoginPage();
      try{finishLogin(await api('googleLogin',{credential:credential||''}))}
      catch(err){login.busy=false;login.error=`登入失敗：${err.message}`;if(state.view==='login'){renderLoginPage();mountGoogle()}}
    }
    function renderLogin(){
      const box=$('railLogin');if(!box)return;
      const s=session(),on=loggedIn(),name=s.name||s.user,url=on?(pixImg(name)||pixImg(s.user)||personAvatar(name)||personAvatar(s.user)||personAvatar(s.account)):'';
      const face=on?(url?`<img src="${esc(url)}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('${esc(initial(name))}'))">`:esc(initial(name))):'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.9-3.6 3.8-5.5 7.5-5.5s6.6 1.9 7.5 5.5"/></svg>';
      const menuHtml=state.loginMenu&&on?`<div class="login-menu" role="menu"><b>${esc(name)}</b><small>${esc(s.account||s.user||'')}</small>${acc('profile.edit',true)?'<button type="button" data-login="settings" role="menuitem">個人設定</button>':''}<button type="button" data-login="tour" role="menuitem">全站導覽</button><button type="button" data-gmail-connect role="menuitem">串接 Gmail</button>${RAIL_EXT.filter(x=>x.menu&&x.ok()).map(x=>`<button type="button" data-login="ext" data-ext-key="${x.k}" role="menuitem">${x.title}</button>`).join('')}${isAdminAcct()?'<button type="button" data-login="reloadall" role="menuitem">全員重整</button>':''}<button type="button" data-login="logout" role="menuitem">登出</button></div>`:'',mobile=matchMedia('(max-width:720px)').matches;
      box.innerHTML=`<button type="button" class="login-avatar${on?' is-in':''}" data-login="toggle" aria-haspopup="true" aria-label="${on?`${esc(name)}，帳號選單`:'登入'}">${face}</button><span class="login-label">${on?esc(name):'登入'}</span>`;
      /* 手機：下方選單列是可橫向捲動的容器，裡面的選單會被它的堆疊層與裁切影響（登出按鈕被壓在下面點不到），所以改掛在 body 最外層、層級最高 */
      let host=document.getElementById('loginMenuHost');
      if(menuHtml){if(!host){host=document.createElement('div');host.id='loginMenuHost';document.body.appendChild(host)}host.innerHTML=menuHtml}else if(host)host.remove();
      $('promptHint').textContent=on?'':'登入後才能新增設計需求（點左下角頭像登入）';
    }
    function clearSession(reason){
      if(!session().token&&state.view==='login'&&!state.activeToken)return;
      try{localStorage.removeItem('v5SessionBackup');SESSION_KEYS.forEach(k=>{localStorage.removeItem(k);sessionStorage.removeItem(k)});localStorage.setItem('designRequestEditorLoggedOut','1');sessionStorage.setItem('designRequestEditorLoggedOut','1');['v5Levels','v5PixAvCache','v5AvSnapMap','designDashboardIdentityV1'].forEach(k=>localStorage.removeItem(k))}catch(err){}
      if(state.view!=='login')state.back=state.view;document.dispatchEvent(new Event('machi:logout'));state.activeToken='';Object.assign(state,{rows:[],settings:[],customers:[],weights:[],permissions:[],annRows:[],delReq:[],people:{},avatars:new Map(),mods:new Map(),archive:null,levelConfig:null,worksIdx:undefined,wallItems:null,pixAvatars:null,avatarSnap:null,officeJson:'',officeLoaded2:false,dbRev:0,dbStamp:undefined,loaded:true,form:null,mail:null,thread:null,editRow:null,editing:false,loginMenu:false});
      state.localRows.clear();state.edits.clear();state.lb=[];issues.list=[];issues.loaded=false;links.list=[];links.loaded=false;dcCal.cache.clear();sched.items=[];sched.loaded=false;Object.assign(st2,{loaded:false,display:'',avatar:'',nicknames:[],templates:[],presets:[]});document.getElementById('asHelper')?.remove();
      document.querySelectorAll('dialog[open]').forEach(el=>el.close());document.querySelectorAll('.modal,.nc-back,.ai-modal').forEach(el=>{el.hidden=true});
      $('team').innerHTML='';fillClients();refreshAccess();renderLogin();show('login');
      if(reason)toast(reason==='ACCOUNT_DISABLED'?'帳號已停用，請聯絡管理者':'登入已過期，請重新登入',true);
    }
    async function logout(){
      const token=session().token;clearSession();toast('已登出');
      if(token)try{await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'logout',editorToken:token}),cache:'no-store'})}catch(err){}
    }
    async function afterLogin(){
      if(!loggedIn()){if(state.view!=='login')clearSession();return}
      const token=session().token;if(state.activeToken===token)return;state.activeToken=token;
      state.loginMenu=false;renderLogin();updateRail();FILT.home.synced=null;FILT.projects.synced=null;
      await loadDatabase();if(token!==session().token)return;
      document.dispatchEvent(new Event('visibilitychange'));loadOffice();pullHeroCfg();pullFilters(true);refreshAccess();
      const back=state.back;state.back='';if(state.view==='login')show(back&&!['login','form','mail','thread'].includes(back)?back:state.home);
      toast(`已登入：${session().name||session().user}`);setTimeout(dutyRemind,1500);
      if(state.pendingStart){const client=state.pendingStart;state.pendingStart='';state.form=newForm(client);show('form')}
    }
    window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.type==='v5-login')afterLogin()});
    window.addEventListener('storage',e=>{if(['v5LoginDone','designRequestEditorToken','designRequestEditorLoggedOut'].includes(e.key)){if(e.key==='designRequestEditorLoggedOut'&&e.newValue!=='1')return;if(e.key==='designRequestEditorToken'&&e.newValue&&localStorage.getItem('designRequestEditorLoggedOut')!=='1')sessionStorage.removeItem('designRequestEditorLoggedOut');if(!session().token)clearSession();else afterLogin()}});

    /* ---------- 新增客戶別（跟現行系統同一個用法：輸入名稱，Worker 建立） ---------- */
    /* ---------- 設計部行事曆 ---------- */
    const DC_COLORS={Machi:'#3f9b53',Anna:'#e0719a',Amber:'#e5a13a',Leona:'#8a6fd6',Noise:'#3d8fd6'};
    const dcColor=n=>DC_COLORS[n]||'#7b8a83';
    /* 值日生輪值：每月一位，順序 Leona → Anna → Machi → Noise → Amber 循環（2026 年 10 月是 Leona，11 月 Anna，12 月 Machi，1 月 Noise，2 月 Amber，之後依此類推）。
       值日生負責安排當月兩場「【設計部雙週會】N月上／下_案例分享」：第 2、第 4 個星期三 14:00–15:00，需 BOOKING 會議室 H，並 TAG 六位成員。 */
    const DUTY_ORDER=['Leona','Anna','Machi','Noise','Amber'],DUTY_BASE=2026*12+9,DUTY_TAGS=['Eric','Machi','Anna','Noise','Amber','Leona'];
    const dutyOf=(y,m)=>DUTY_ORDER[(((y*12+m-DUTY_BASE)%5)+5)%5];
    /* 手動替換：值日生（或管理者）可把當月換成別人，全體共用，存在後端 */
    const dutyOver={};let dutyOverLoaded=0,dutyOverBusy=0;
    const dutyWho=(y,m)=>{const o=dutyOver[y+'-'+String(m+1).padStart(2,'0')];return o&&DUTY_ORDER.includes(o.who)?o.who:dutyOf(y,m)};
    async function dutyLoadOver(force){if(dutyOverLoaded&&!force)return;try{const d=await api('getDutyOverrides',{});Object.keys(dutyOver).forEach(k=>delete dutyOver[k]);Object.assign(dutyOver,d.overrides||{});dutyOverLoaded=1}catch(err){}}
    const dutyNthWed=(y,m,n)=>Date.UTC(y,m,1+((3-new Date(Date.UTC(y,m,1)).getUTCDay()+7)%7)+(n-1)*7);
    const dutyMeetings=(y,m)=>[{part:'上',ms:dutyNthWed(y,m,2),title:'【設計部雙週會】'+(m+1)+'月上_案例分享'},{part:'下',ms:dutyNthWed(y,m,4),title:'【設計部雙週會】'+(m+1)+'月下_案例分享'}];
    const dutyDay=ms=>{const d=new Date(ms);return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+'（三）'};
    const dutyNeed='14:00–15:00・會議室 H・ '+DUTY_TAGS.join('、');
    /* 每月 1 號上午 9 點後，後端自動用值日生自己的 Google 行事曆建立兩場雙週會並邀請會議室 H 與六位成員；結果存在後端，這裡顯示 */
    const dutyCache={},dutyBusy={};
    const dutyMonthKey=(y,m)=>y+'-'+String(m+1).padStart(2,'0');
    async function dutyFetch(mk){try{const d=await api('getDutyBooking',{month:mk});dutyCache[mk]=d.state||null}catch(err){if(dutyCache[mk]===undefined)dutyCache[mk]=null}}
    function dutyBookHtml(y,m,who,me){
      const mk=dutyMonthKey(y,m),st=dutyCache[mk],isDuty=me&&me===who,canBook=isDuty||isAdminAcct()||isMachiUser();
      if(st===undefined&&!dutyBusy[mk]){dutyBusy[mk]=1;dutyFetch(mk).then(()=>{if(state.view==='calendar')renderCalendarPage()})}
      let line;
      if(st===undefined)line='<span class="dc-bk-wait">讀取預約狀態…</span>';
      else if(!st)line='<span class="dc-bk-none">尚未預約。每月 1 號上午 9 點後，系統會自動替值日生預約會議室 H 並建立兩場雙週會。</span>';
      else{
        const items=(st.results||[]).map(r=>'<span class="dc-bk-item '+(r.status==='failed'?'bad':'ok')+'">'+(r.status==='failed'?'✕':'✓')+' '+esc(r.date.slice(5).replace('-','/'))+(r.link?' <a href="'+esc(r.link)+'" target="_blank" rel="noopener noreferrer">開啟</a>':'')+(r.note?'<small>'+esc(r.note)+'</small>':'')+'</span>').join('');
        line='<span class="dc-bk-'+(st.status==='done'?'ok':'bad')+'">'+(st.status==='done'?'✓ ':'⚠ ')+esc(st.message||'')+(st.who&&st.who!==who?'（先前由 '+esc(st.who)+' 預約）':'')+'</span>'+(items?'<span class="dc-bk-items">'+items+'</span>':'');
      }
      const btns=canBook?'<span class="dc-bk-btns"><button type="button" class="btn" data-duty-book="'+mk+'">'+(st&&st.status==='done'?'重新檢查／補建':'立即預約會議室 H')+'</button>'+(isDuty&&st&&st.status==='needs-auth'?'<button type="button" class="btn primary" data-duty-auth>授權 Google 行事曆</button>':'')+'</span>':'';
      return '<div class="dc-bk"><b>會議室 H 預約</b>'+line+btns+'</div>';
    }
    let dutyPickOpen=false,dutyBooking=false;
    function dutyBarHtml(){
      if(!dutyOverLoaded&&!dutyOverBusy){dutyOverBusy=1;dutyLoadOver().then(()=>{if(state.view==='calendar')renderCalendarPage()})}
      const y=dcCal.y,m=dcCal.m,who=dutyWho(y,m),meets=dutyMeetings(y,m),me=ownDesignerName();
      const mkey=dutyMonthKey(y,m),over=dutyOver[mkey],rot=dutyOf(y,m),canSwap=(me&&(me===who||me===rot))||isAdminAcct()||isMachiUser();
      const months=Array.from({length:5},(_,i)=>{const d=new Date(Date.UTC(y,m+i,1)),w=dutyWho(d.getUTCFullYear(),d.getUTCMonth());return '<'+(i===0&&canSwap?'button type="button" data-duty-pick title="點此選擇職代"':'span')+' class="dc-duty-m'+(i===0?' cur':'')+'" style="--c:'+dcColor(w)+'"><b>'+(d.getUTCMonth()+1)+'月</b>'+esc(w)+(i===0&&canSwap?' ▾':'')+'</'+(i===0&&canSwap?'button':'span')+'>'}).join('');
      const pick=canSwap&&dutyPickOpen?'<div class="dc-duty-strip dc-duty-pick"><span class="dc-duty-lbl">'+(m+1)+' 月職代：</span>'+DUTY_ORDER.map(n=>'<button type="button" class="dc-duty-m'+(n===who?' cur':'')+'" style="--c:'+dcColor(n)+'"'+(n===who?' disabled':' data-duty-swap="'+mkey+'" data-duty-to="'+n+'"')+'><b>'+n+'</b>'+(n===rot?'原輪值':'')+'</button>').join('')+(over?'<button type="button" class="dc-duty-m" data-duty-swap-clear="'+mkey+'">恢復輪值</button>':'')+'</div>':'';
      const strip='<div class="dc-duty-strip" aria-label="輪值表">'+months+'</div>'+pick;
      return '<div class="dc-dutybar"><div class="dc-duty-head"><span class="dc-duty-ico">值日</span><div><b>'+(m+1)+' 月值日生：<span class="dc-duty-name" style="color:'+dcColor(who)+'">'+esc(who)+'</span></b>'+(me&&me===who?'<em class="dc-duty-me">就是你</em>':'')+'<small>'+(over?'已手動替換（原輪值 '+esc(rot)+'，由 '+esc(over.by)+' 換）・':'')+'每月 1 號提醒值日生，並自動預約兩場雙週會</small></div></div>'+strip
        +'<div class="dc-duty-list">'+meets.map(x=>'<div class="dc-duty-meet"><b>'+dutyDay(x.ms)+'</b><span>'+esc(x.title)+'</span><small>'+esc(dutyNeed)+'</small></div>').join('')+'</div>'
        +dutyBookHtml(y,m,who,me)
        +'</div>';
    }
    async function dutyRemind(testMs){
      if(!loggedIn())return;const me=ownDesignerName();if(!me)return;
      await dutyLoadOver();
      const t=testMs||taipeiToday(),d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth(),mk=dutyMonthKey(y,m),over=dutyOver[mk];
      const swapKey=over?'v5DutySwapSeen:'+mk+':'+over.at+':'+me:'';let swapSeen=true;try{swapSeen=!swapKey||Boolean(localStorage.getItem(swapKey))}catch(err){}
      const swappedIn=Boolean(over&&over.who===me&&!swapSeen),normal=d.getUTCDate()===1&&dutyWho(y,m)===me;
      if(!normal&&!swappedIn)return;
      const key='v5DutyRemind:'+y+'-'+(m+1)+':'+me;try{if(normal&&!swappedIn&&!testMs&&localStorage.getItem(key))return}catch(err){}
      if(document.getElementById('dutyModal'))return;
      const meets=dutyMeetings(y,m),back=document.createElement('div');back.id='dutyModal';back.className='nc-back';
      back.innerHTML='<div class="nc-card" role="dialog" aria-modal="true" aria-label="值日生提醒" style="width:min(560px,100%)"><div class="nc-head"><span class="nc-ico" style="font-size:20px">📅</span><div><h3>'+(m+1)+' 月值日生提醒</h3><p>'+(swappedIn?esc(over.by)+' 把 '+(m+1)+' 月的值日生換成你（'+esc(me)+'）。':'這個月輪到你（'+esc(me)+'）當值日生。')+'系統會用你的 Google 行事曆自動預約會議室 H 並建立兩場雙週會：</p></div></div>'
        +'<div class="nc-body"><div id="dutyBookState" class="dc-bk" style="margin-bottom:12px"></div>'+meets.map(x=>'<div class="dc-duty-meet" style="margin-bottom:10px"><b>'+dutyDay(x.ms)+'</b><span>'+esc(x.title)+'</span><small>'+esc(dutyNeed)+'</small></div>').join('')+'<p class="page-sub" style="margin:6px 0 0">第 2、第 4 個星期三下午兩點到三點，會議室 H，參加：'+esc(DUTY_TAGS.join('、'))+'。</p></div>'
        +'<div class="nc-foot"><button type="button" class="btn" data-duty="ok">我知道了</button><button type="button" class="btn primary" data-duty="cal">前往行事曆</button></div></div>';
      back.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-duty]');if(!a&&e.target!==back)return;try{localStorage.setItem(key,'1');if(swapKey)localStorage.setItem(swapKey,'1')}catch(err){}back.remove();if(a&&a.dataset.duty==='cal'){state.form=null;state.mail=null;state.editing=false;closeCal();dcCal.y=y;dcCal.m=m;dcCal.sel=dcKey(Date.UTC(y,m,1));show('calendar');dcLoad(false)}});
      document.body.appendChild(back);
      const paint=()=>{const box=back.querySelector('#dutyBookState');if(box)box.innerHTML=dutyBookHtml(y,m,me,me).replace(/^<div class="dc-bk">|<\/div>$/g,'')};
      dutyCache[mk]=undefined;dutyFetch(mk).then(paint);paint();
    }
    document.addEventListener('click',async e=>{
      if(e.target.closest&&e.target.closest('[data-duty-pick]')){dutyPickOpen=!dutyPickOpen;renderCalendarPage();return}
      const sw=e.target.closest&&e.target.closest('[data-duty-swap],[data-duty-swap-clear]');
      if(sw){
        const clear=sw.hasAttribute('data-duty-swap-clear'),mk=clear?sw.dataset.dutySwapClear:sw.dataset.dutySwap,mm=mk.match(/^(\d+)-(\d+)$/),y=+mm[1],m=+mm[2]-1;
        const to=clear?dutyOf(y,m):sw.dataset.dutyTo;
        if(!to||(!clear&&to===dutyWho(y,m))){toast('請選擇要換成的設計師');return}
        if(!await emcUI.confirm(clear?'恢復成原輪值的 '+to+'？':'確定把 '+(m+1)+' 月值日生換成 '+to+'？換人後新的值日生登入時會收到提醒；如果本月會議已經預約過，系統不會自動重建。'))return;if(!sw.isConnected||state.view!=='calendar')return;
        sw.disabled=true;
        api('saveDutyOverride',{month:mk,who:to}).then(d=>{Object.keys(dutyOver).forEach(k=>delete dutyOver[k]);Object.assign(dutyOver,d.overrides||{});dutyOverLoaded=1;dutyPickOpen=false;delete dutyCache[mk];dutyBusy[mk]=0;toast('值日生已'+(clear?'恢復為':'換成')+' '+d.who);if(state.view==='calendar')renderCalendarPage()}).catch(err=>{toast('替換失敗：'+(err.message||err),true);sw.disabled=false});
        return;
      }
      const book=e.target.closest&&e.target.closest('[data-duty-book]');
      if(book){
        const mk=book.dataset.dutyBook;if(!await emcUI.confirm('將使用值日生的 Google 行事曆，建立 '+mk.replace('-','年')+'月的兩場「【設計部雙週會】」（第 2、第 4 個星期三 14:00–15:00），並寄出邀請給會議室 H 與 Eric、Machi、Anna、Noise、Amber、Leona。已建立過的不會重複。確定要預約嗎？'))return;if(!book.isConnected||state.view!=='calendar')return;
        if(dutyBooking){toast('會議正在預約中，請稍候');return}
        dutyBooking=true;book.disabled=true;book.textContent='預約中…（約需 10 秒）';
        api('bookDutyMeetings',{month:mk}).finally(()=>{dutyBooking=false}).then(d=>{dutyCache[mk]=d.state;toast(d.state.status==='done'?'已預約會議室 H 並建立雙週會':d.state.message,d.state.status!=='done');if(state.view==='calendar')renderCalendarPage();const box=document.getElementById('dutyBookState');if(box){const m=mk.match(/^(\d+)-(\d+)$/);box.innerHTML=dutyBookHtml(+m[1],+m[2]-1,ownDesignerName(),ownDesignerName()).replace(/^<div class="dc-bk">|<\/div>$/g,'')}}).catch(err=>{toast('預約失敗：'+(err.message||err),true);book.disabled=false;book.textContent='立即預約會議室 H'});
        return;
      }
      if(e.target.closest&&e.target.closest('[data-duty-auth]')){toast('請在新視窗授權，並勾選允許「查看、編輯、建立與刪除行事曆活動」');startGmailConnect(true)}
    });
    const DC_STATUS_COLOR={'未開始':['未執行','#d64550'],'執行中':['執行中','#e5b020'],'修改中':['修改中','#f08a24']};
    const dcCal=state.cal={y:0,m:0,sel:'',mode:'cal',sets:{cal:new Set(),due:new Set()},hidden:null,cache:new Map(),loading:false,error:''};
    const dcAllowed=()=>loggedIn()&&(/設計/.test(sessionDept())||isDesignerSession()||isAdminAcct());
    /* 行事曆便條（MEMO）：誰、哪天、哪個時段、內容，可勾選成待辦事項；存在 Worker（calMemos） */
    const dcMemo={list:[],loaded:false,busy:false,editId:null,draft:null};
    async function dcMemoLoad(){if(dcMemo.busy||dcMemo.loaded)return;dcMemo.busy=true;try{dcMemo.list=(await api('getCalMemos',{})).memos||[];dcMemo.loaded=true}catch(err){toast('便條讀取失敗：'+(err.message||err),true)}dcMemo.busy=false;if(state.view==='calendar')renderCalendarPage()}
    const dcMemosOn=k=>dcMemo.list.filter(m=>m.day===k&&!dcCal.hidden.has(m.who)).sort((a,b)=>(a.start||'99').localeCompare(b.start||'99')||a.at-b.at);
    const dcPad=n=>String(n).padStart(2,'0');
    const dcKey=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}-${dcPad(d.getUTCMonth()+1)}-${dcPad(d.getUTCDate())}`};
    const dcTime=ms=>{const d=new Date(ms+8*3600000);return `${dcPad(d.getUTCHours())}:${dcPad(d.getUTCMinutes())}`};
    function dcRange(){const first=Date.UTC(dcCal.y,dcCal.m,1),start=first-new Date(first).getUTCDay()*DAY,last=Date.UTC(dcCal.y,dcCal.m+1,0),end=last+(6-new Date(last).getUTCDay())*DAY;return {start,end}}
    /* 案件交期：「未開始（未執行）」與「執行中」的案件，從開始日到結束日的每個上班日都標在該設計師身上；結束日那天標「交」。 */
    const DC_ACTIVE=new Set(['未開始','執行中','修改中']);
    function dcDeadlinesOn(dayMs){
      const key=dcKey(dayMs),names=Object.keys(DC_COLORS),wd=new Date(dayMs).getUTCDay(),out=[];
      if(wd===0||wd===6||TL_HOLIDAYS.has(key))return out;
      for(const r of allRowsRaw()){
        const st=String(r['狀態']||'').trim();if(!DC_ACTIVE.has(st))continue;
        const a=parseDay(r['開始日期']),b=parseDay(r['結束日期']);if(Number.isNaN(b)||dayMs>b||(!Number.isNaN(a)&&dayMs<a))continue;
        const who=names.filter(n=>String(r['設計負責人']||'').split(/[,，、;；\s]+/).some(x=>norm(x)===norm(n)));
        for(const w of who){if(dcCal.hidden.has(w))continue;out.push({color:DC_STATUS_COLOR[st][1],who:w,title:`${idKey(r)} ${String(r['客戶別']||'').trim()}｜${String(r['專案名稱']||'').trim()}`,status:DC_STATUS_COLOR[st][0],isEnd:dayMs===b,period:`${Number.isNaN(a)?'?':ymd(a).slice(5)} – ${ymd(b).slice(5)}`,kind:'due',allDay:true,start:0,end:0})}
      }
      return out.sort((x,y)=>Number(y.isEnd)-Number(x.isEnd)||x.who.localeCompare(y.who));
    }
    function dcEventsOn(dayMs){if(dcCal.mode==='due')return dcDeadlinesOn(dayMs);const a=dayMs-8*3600000,b=a+DAY,data=dcCal.cache.get(dcRangeKey())?.data;if(!data)return [];return data.events.filter(e=>!dcCal.hidden.has(e.who)&&e.end>a&&e.start<b&&(e.end>e.start||e.start>=a))}
    const dcRangeKey=()=>{const r=dcRange();return `${dcKey(r.start)}|${dcKey(r.end)}`};
    async function dcLoad(force){
      const r=dcRange(),key=dcRangeKey(),hit=dcCal.cache.get(key);
      if(dcCal.mode==='due'){renderCalendarPage();return}
      if(hit&&!force&&Date.now()-hit.at<120000){renderCalendarPage();return}
      dcCal.loading=true;dcCal.error='';renderCalendarPage();
      try{const data=await api('designCalendar',{from:dcKey(r.start),to:dcKey(r.end)});dcCal.cache.set(key,{at:Date.now(),data})}
      catch(err){dcCal.error=err.message||'行事曆讀取失敗'}
      dcCal.loading=false;if(state.view==='calendar')renderCalendarPage();
    }
    function renderCalendarPage(){
      if(!dcAllowed()){$('stage').innerHTML='<div class="page"><h2 class="page-title">行事曆</h2><p class="page-sub">行事曆僅限設計部人員使用，請先登入。</p></div>';return}
      if(!dcCal.init){dcCal.init=true;const me=ownDesignerName();if(me&&DC_COLORS[me])Object.keys(DC_COLORS).forEach(n=>{if(n!==me)dcCal.sets.due.add(n)});dcCal.hidden=dcCal.sets[dcCal.mode]}
      if(!dcCal.y){const t=taipeiToday(),d=new Date(t);dcCal.y=d.getUTCFullYear();dcCal.m=d.getUTCMonth();dcCal.sel=dcKey(t)}
      const today=dcKey(taipeiToday()),r=dcRange(),data=dcCal.cache.get(dcRangeKey())?.data;
      const names=data?.designers||Object.keys(DC_COLORS);
      let cells='';for(const w of ['日','一','二','三','四','五','六'])cells+=`<div class="dc-dow">${w}</div>`;
      for(let ms=r.start;ms<=r.end;ms+=DAY){
        const k=dcKey(ms),d=new Date(ms),inMonth=d.getUTCMonth()===dcCal.m,wd=d.getUTCDay(),hn=TL_HOLIDAYS.get(k),evs=dcEventsOn(ms),shown=evs.slice(0,3);
        cells+=`<button type="button" class="dc-day${inMonth?'':' out'}${wd===0||wd===6||hn?' off':''}${k===today?' today':''}${k===dcCal.sel?' sel':''}" data-dc-day="${k}"><span><span class="dc-n">${d.getUTCDate()}</span>${hn?`<span class="dc-hol">${esc(hn)}</span>`:''}<span class="dc-memo-add" role="button" tabindex="0" data-dc-memo-add="${k}" title="在這天新增便條">＋📝</span></span>${(()=>{const mt=dutyMeetings(d.getUTCFullYear(),d.getUTCMonth()).find(x=>x.ms===ms);return mt?`<span class="dc-duty-tag" title="${esc(mt.title+'｜值日生 '+dutyWho(d.getUTCFullYear(),d.getUTCMonth())+'｜'+dutyNeed)}">雙週會・值日 ${esc(dutyWho(d.getUTCFullYear(),d.getUTCMonth()))}</span>`:''})()}${shown.map(e=>`<span class="dc-ev${e.kind==='leave'?' leave':''}${e.isEnd?' end':''}" style="--c:${e.color||dcColor(e.who)}" title="${esc(e.who+'｜'+e.title+(e.room?'｜會議室 '+e.room:''))}">${e.kind==='leave'?'休 ':''}${e.isEnd?'交 ':''}${e.kind==='due'&&Object.keys(DC_COLORS).filter(n=>!dcCal.hidden.has(n)).length<2?'':esc(e.who)+' '}${esc(e.title)}${e.room?` 〔${esc(e.room)}室〕`:''}</span>`).join('')}${evs.length>3?`<span class="dc-more">+${evs.length-3} 更多</span>`:''}</button>`;
      }
      const sel=dcCal.sel,selMs=Date.parse(sel+'T00:00:00Z'),selEvs=Number.isNaN(selMs)?[]:dcEventsOn(selMs);
      const dutyMt=Number.isNaN(selMs)?null:dutyMeetings(new Date(selMs).getUTCFullYear(),new Date(selMs).getUTCMonth()).find(x=>x.ms===selMs),dutyBlock=dutyMt?`<div class="dc-row" style="--c:${dcColor(dutyWho(new Date(selMs).getUTCFullYear(),new Date(selMs).getUTCMonth()))}"><span class="dc-dot"></span><div><b>${esc(dutyMt.title)}</b><small>值日生 ${esc(dutyWho(new Date(selMs).getUTCFullYear(),new Date(selMs).getUTCMonth()))}・${esc(dutyNeed)}</small></div></div>`:'';
      const detail=`<div class="dc-detail"><h4>${esc(sel.replace(/-/g,'/'))}${TL_HOLIDAYS.get(sel)?`　${esc(TL_HOLIDAYS.get(sel))}`:''}</h4>${dutyBlock}${selEvs.length?selEvs.map(e=>`<div class="dc-row" style="--c:${e.color||dcColor(e.who)}"><span class="dc-dot"></span><div><b>${esc(e.who)}｜${esc(e.title)}</b><small>${e.kind==='due'?`${e.isEnd?'今天交件・':''}${esc(e.status)}・期間 ${esc(e.period)}`:''}${e.kind==='leave'?'休假・':''}${e.kind==='due'?'':e.allDay?'整天':(dcKey(e.start+8*3600000)!==dcKey(e.end-1+8*3600000)?'跨日':`${dcTime(e.start)}–${dcTime(e.end)}`)}${e.room?`・會議室 ${esc(e.room)}`:''}${e.free?'・顯示為空閒':''}</small></div></div>`).join(''):(dutyBlock?'':'<p class="page-sub" style="margin:0">這一天沒有行程。</p>')}</div>`;
      /* 時段行程：8:00–20:00 每小時一格，列出落在該時段的會議／便條；今天標出「現在」那一格 */
      const tlData=dcCal.cache.get(dcRangeKey())?.data,tlEvs=Number.isNaN(selMs)||!tlData?[]:tlData.events.filter(e=>!dcCal.hidden.has(e.who)&&e.end>selMs-8*3600000&&e.start<selMs+16*3600000);
      const nowTp=new Date(Date.now()+8*3600000),nowH=nowTp.getUTCHours(),isToday=sel===today;
      const memoChip=m=>`<span class="dc-ev memo${m.done?' done':''}" style="--c:${dcColor(m.who)}">📝 ${esc((m.by||m.who)?(m.by||m.who)+' ':'')}${esc(m.text.slice(0,40))}${m.todo?(m.done?' ✓':' ☐'):''}</span>`;
      const slotRows=(()=>{let out='';for(let h=8;h<20;h++){const a=selMs-8*3600000+h*3600000,b=a+3600000;
        const es=tlEvs.filter(e=>!e.allDay&&e.kind!=='leave'&&e.end>a&&e.start<b),ms3=[];
        out+=`<div class="dc-slot${isToday&&h===nowH?' now':''}"><span class="dc-slot-t">${dcPad(h)}:00${isToday&&h===nowH?'<em>現在</em>':''}</span><div class="dc-slot-b">${es.map(e=>`<span class="dc-ev" style="--c:${e.color||dcColor(e.who)}">${esc(e.who)} ${esc(e.title)}${e.room?` 〔${esc(e.room)}室〕`:''}<i>${dcTime(e.start)}–${dcTime(e.end)}</i></span>`).join('')}${es.length||ms3.length?'':'<span class="dc-slot-empty">—</span>'}</div></div>`}
        return out})();
      const allDayEs=tlEvs.filter(e=>e.allDay||e.kind==='leave'),noTime=[];
      const timeline=`<div class="dc-timeline"><h4>${esc(sel.replace(/-/g,'/'))} ${TL_HOLIDAYS.get(sel)?`　${esc(TL_HOLIDAYS.get(sel))}`:''}${isToday?'（現在 '+dcPad(nowH)+':'+dcPad(nowTp.getUTCMinutes())+'）':''}</h4>${dutyBlock}${allDayEs.length||noTime.length?`<div class="dc-slot"><span class="dc-slot-t">整天</span><div class="dc-slot-b">${allDayEs.map(e=>`<span class="dc-ev${e.kind==='leave'?' leave':''}" style="--c:${e.color||dcColor(e.who)}">${e.kind==='leave'?'休 ':''}${esc(e.who)} ${esc(e.title)}</span>`).join('')}</div></div>`:''}${slotRows}</div>`;
      const warn=dcCal.mode==='due'?[]:[dcCal.error?`讀取失敗：${esc(dcCal.error)}`:'',data?.unreadable?.length?`${esc(data.unreadable.join('、'))} 的 Google 行事曆讀不到（可能沒有分享或授權失效）`:'',data&&data.femas===false?'人資系統假單暫時讀不到，只顯示 Google 行事曆上的休假':''].filter(Boolean);
      $('stage').innerHTML=`<div class="page wide-cal"><div class="page-top"><div><h2 class="page-title">行事曆</h2><p class="page-sub">設計部五位設計師串聯的 Google 行事曆與人資系統假單。</p></div><div style="margin-left:auto">${googleLinksHtml()}</div></div>
        ${dutyBarHtml()}
        <div class="dc-top"><div class="dc-nav"><button type="button" class="btn" data-dc="prev" aria-label="上個月">‹</button><button type="button" class="btn" data-dc="today">今天</button><button type="button" class="btn" data-dc="next" aria-label="下個月">›</button></div><h3>${dcCal.y} 年 ${dcCal.m+1} 月</h3>${dcCal.loading?'<span class="page-sub" style="margin:0">讀取中…</span>':'<button type="button" class="btn" data-dc="refresh">重新整理</button>'}</div>
        <div class="dc-legend"><span class="dc-mode" role="radiogroup" aria-label="顯示內容"><button type="button" class="dc-chip${dcCal.mode==='cal'?'':' off'}" style="--c:var(--brand)" data-dc-mode="cal"><i></i>行程與請假</button><button type="button" class="dc-chip${dcCal.mode==='due'?'':' off'}" style="--c:#d64550" data-dc-mode="due" title="未執行與執行中的案件，從開始日標到交件日"><i></i>案件交期</button></span>${(()=>{const me=ownDesignerName();const all=dcCal.hidden.size===0;return me&&DC_COLORS[me]?`<button type="button" class="dc-chip" style="--c:var(--muted)" data-dc-who-all="${all?'me':'all'}">${all?'只看我':'顯示全部'}</button>`:`<button type="button" class="dc-chip" style="--c:var(--muted)" data-dc-who-all="all">顯示全部</button>`})()}${names.map(n=>`<button type="button" class="dc-chip${dcCal.hidden.has(n)?' off':''}" style="--c:${dcColor(n)}" data-dc-who="${esc(n)}"><i></i>${esc(n)}</button>`).join('')}</div>
        ${dcCal.mode==='due'?`<div class="dc-legend">${Object.values(DC_STATUS_COLOR).map(([n,c])=>`<span class="dc-chip" style="--c:${c};cursor:default"><i></i>${n}</span>`).join('')}<span class="dc-chip" style="--c:var(--muted);cursor:default">「交」＝當天交件</span></div>`:''}<div class="dc-gridwrap"><div class="dc-grid">${cells}</div><div class="dc-notes"></div></div>${warn.length?`<p class="dc-note">${warn.join('；')}</p>`:''}${dcCal.mode==='due'?detail:timeline}</div>`;
      dcPlaceNotes();
    }
    /* 便利貼浮在月曆上方一層：位置存成「相對於日期格」的比例（x、y），拖到別天就換日期。
       右側有 ✎ 編輯（直接在便利貼上打字）與 ✕ 刪除；日期格的「＋」直接貼一張新的。 */
    function dcPlaceNotes(){
      const layer=document.querySelector('.dc-notes');if(!layer)return;
      const byDay=new Map(),all=dcMemo.draft?[...dcMemo.list,dcMemo.draft]:dcMemo.list;
      all.forEach(m=>{if(m!==dcMemo.draft&&dcCal.hidden.has(m.who))return;if(!byDay.has(m.day))byDay.set(m.day,[]);byDay.get(m.day).push(m)});
      let h='';
      document.querySelectorAll('.dc-day').forEach(cell=>{const list=byDay.get(cell.dataset.dcDay);if(!list)return;
        list.sort((a,b)=>(a.at||Infinity)-(b.at||Infinity)).forEach((m,i)=>{
          const cw=cell.offsetWidth,ch=cell.offsetHeight,w=Math.max(64,cw-12),fx=m.x==null?.04:m.x,fy=m.y==null?Math.min(.36+i*.2,.9):m.y,rot=m.id==='new'?0:(((m.id.charCodeAt(0)+m.id.charCodeAt(1))%5)-2)*.9,editing=dcMemo.editId===m.id;
          const body=editing
            ?`<textarea rows="3" maxlength="1000" placeholder="寫點什麼…" data-dc-ntext>${esc(m.text||'')}</textarea><label class="dc-note-todo"><input type="checkbox" data-dc-ntodo${m.todo?' checked':''}> 待辦</label><span class="dc-note-btns"><button type="button" data-dc-nsave>儲存</button><button type="button" data-dc-ncancel>取消</button></span>`
            :`${m.todo?`<input type="checkbox" class="dc-note-chk" data-dc-ndone${m.done?' checked':''} aria-label="完成"> `:''}${esc(m.text)}<i>${esc(m.by||m.who||'')}</i><span class="dc-note-tools"><button type="button" data-dc-nedit aria-label="編輯">✎</button><button type="button" data-dc-ndel aria-label="刪除">✕</button></span>`;
          h+=`<div class="dc-note${m.done?' done':''}${editing?' editing':''}" data-dc-note="${esc(m.id)}" style="left:${cell.offsetLeft+fx*cw}px;top:${cell.offsetTop+fy*ch}px;width:${editing?Math.max(w,150):w}px;--r:${rot}deg">${body}</div>`});
      });
      layer.innerHTML=h;
      if(dcMemo.editId)layer.querySelector('[data-dc-ntext]')?.focus();
    }
    window.addEventListener('resize',()=>{if(state.view==='calendar')dcPlaceNotes()});
    const dcNoteById=id=>id==='new'?dcMemo.draft:dcMemo.list.find(x=>x.id===id);
    const dcMemoSaving=new Set();
    /* 背景存檔：只收掉剛存的那張便條，期間在編輯的另一張保留打到一半的字 */
    const dcMemoSave=m=>{
      const key=m.id||'new',draft=dcMemo.draft,mark=m.id||draft;
      if(dcMemoSaving.has(mark)){toast('這張便條正在儲存中');return}
      dcMemoSaving.add(mark);
      return api('saveCalMemo',m).then(d=>{
        dcMemo.list=d.memos||[];
        if(key==='new'){if(dcMemo.draft===draft){dcMemo.draft=null;if(dcMemo.editId==='new')dcMemo.editId=null}}else if(dcMemo.editId===key)dcMemo.editId=null;
        const box=dcMemo.editId&&document.querySelector('.dc-notes [data-dc-ntext]'),typed=box?box.value:null;
        dcPlaceNotes();
        const next=typed!==null&&document.querySelector('.dc-notes [data-dc-ntext]');if(next)next.value=typed;
      }).catch(err=>toast('便條儲存失敗：'+(err.message||err),true)).finally(()=>dcMemoSaving.delete(mark));
    };
    document.addEventListener('pointerdown',e=>{
      if(state.view!=='calendar')return;const n=e.target.closest?.('[data-dc-note]');if(!n)return;
      if(e.target.closest('textarea,input,button,label')||dcMemo.editId===n.dataset.dcNote)return;
      const m=dcNoteById(n.dataset.dcNote);if(!m||m.id==='new')return;
      e.preventDefault();const sx=e.clientX,sy=e.clientY,l0=parseFloat(n.style.left),t0=parseFloat(n.style.top);let moved=false;
      const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;if(!moved&&Math.hypot(dx,dy)<5)return;moved=true;n.classList.add('lift');n.style.left=(l0+dx)+'px';n.style.top=(t0+dy)+'px'};
      const up=()=>{
        document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);n.classList.remove('lift');
        if(!moved)return;
        const nr=n.getBoundingClientRect();n.style.pointerEvents='none';
        const hit=document.elementFromPoint(nr.left+nr.width/2,nr.top+20)?.closest?.('[data-dc-day]');n.style.pointerEvents='';
        const cell=hit||document.querySelector('[data-dc-day="'+m.day+'"]'),cr=cell.getBoundingClientRect();
        Object.assign(m,{day:cell.dataset.dcDay,x:+((nr.left-cr.left)/cr.width).toFixed(3),y:+((nr.top-cr.top)/cr.height).toFixed(3)});
        dcPlaceNotes();
        api('saveCalMemo',m).then(d=>{dcMemo.list=d.memos||dcMemo.list}).catch(err=>{toast('便利貼位置儲存失敗：'+(err.message||err),true);dcMemo.loaded=false;dcMemoLoad()});
      };
      document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
    });
    document.addEventListener('click',async e=>{
      if(state.view!=='calendar')return;
      const t=sel=>e.target.closest?.(sel),note=t('[data-dc-note]'),m=note&&dcNoteById(note.dataset.dcNote);
      if(note&&m){
        if(t('[data-dc-nedit]')){dcMemo.editId=m.id;dcPlaceNotes();return}
        if(t('[data-dc-ndel]')){if(await emcUI.confirm('刪除這張便條？',{danger:true,okText:'刪除'})&&note.isConnected&&state.view==='calendar'&&dcNoteById(m.id)===m)api('deleteCalMemo',{id:m.id}).then(d=>{dcMemo.list=d.memos||[];dcPlaceNotes()}).catch(err=>toast('刪除失敗：'+(err.message||err),true));return}
        if(t('[data-dc-ndone]')){dcMemoSave({...m,done:t('[data-dc-ndone]').checked});return}
        if(t('[data-dc-ncancel]')){dcMemo.editId=null;dcMemo.draft=null;dcPlaceNotes();return}
        if(t('[data-dc-nsave]')){const txt=note.querySelector('[data-dc-ntext]').value.trim();if(!txt){toast('便條內容不能空白',true);return}dcMemoSave({...m,id:m.id==='new'?'':m.id,text:txt,todo:note.querySelector('[data-dc-ntodo]').checked});return}
        return;
      }
      const addM=t('[data-dc-memo-add]');if(addM){dcCal.sel=addM.dataset.dcMemoAdd;dcMemo.draft={id:'new',day:dcCal.sel,text:'',todo:false,done:false};dcMemo.editId='new';renderCalendarPage();return}
      const day=e.target.closest?.('[data-dc-day]'),who=e.target.closest?.('[data-dc-who]'),act=e.target.closest?.('[data-dc]')?.dataset.dc;
      if(day){dcCal.sel=day.dataset.dcDay;renderCalendarPage();setTimeout(()=>document.querySelector('.dc-detail')?.scrollIntoView({behavior:'smooth',block:'nearest'}),40);return}
      const allBtn=e.target.closest?.('[data-dc-who-all]');if(allBtn){const me=ownDesignerName();dcCal.hidden.clear();if(allBtn.dataset.dcWhoAll==='me'&&me)Object.keys(DC_COLORS).forEach(n=>{if(n!==me)dcCal.hidden.add(n)});renderCalendarPage();return}
      const mode=e.target.closest?.('[data-dc-mode]');if(mode){dcCal.mode=mode.dataset.dcMode;dcCal.hidden=dcCal.sets[dcCal.mode];renderCalendarPage();if(dcCal.mode==='cal')dcLoad(false);return}
      if(who){const n=who.dataset.dcWho;dcCal.hidden.has(n)?dcCal.hidden.delete(n):dcCal.hidden.add(n);renderCalendarPage();return}
      if(!act)return;
      if(act==='prev'||act==='next'){const d=new Date(Date.UTC(dcCal.y,dcCal.m+(act==='next'?1:-1),1));dcCal.y=d.getUTCFullYear();dcCal.m=d.getUTCMonth();dcCal.sel=dcKey(d.getTime());dcLoad(false);return}
      if(act==='today'){const t=taipeiToday(),d=new Date(t);dcCal.y=d.getUTCFullYear();dcCal.m=d.getUTCMonth();dcCal.sel=dcKey(t);dcLoad(false);setTimeout(()=>document.querySelector('.dc-day.today')?.scrollIntoView({block:'center',behavior:'smooth'}),60);return}
      if(act==='refresh')dcLoad(true);
    });
    /* ---------- 系統公告：首頁下方圓角提示條；按「查看內容」或「關閉」都寫入查看紀錄，之後不再顯示 ---------- */
    const annDate=v=>{const m=String(v??'').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);return m?m[1]+m[2].padStart(2,'0')+m[3].padStart(2,'0'):''};
    const annVer=v=>{const m=String(v??'').match(/(\d+)(?:\.(\d+))?/);return m?[Number(m[1]),m[2]?Number('0.'+m[2]):0]:[0,0]};
    function annLatest(){
      const rows=(state.annRows||[]).filter(r=>/^(?:啟用|發布|公開|v|true|1|yes)$/i.test(String(r['是否啟用']||'').trim())&&String(r['公告版本']||'').trim()&&String(r['公告內容']||'').trim());
      rows.sort((a,b)=>annDate(a['發布時間']).localeCompare(annDate(b['發布時間']))||annVer(a['公告版本'])[0]-annVer(b['公告版本'])[0]||annVer(a['公告版本'])[1]-annVer(b['公告版本'])[1]);
      return rows.at(-1)||null;
    }
    const annInline=t=>esc(String(t||'').replace(/\\$/,'')).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|tutorial\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    function annMarkdown(value){
      const html=[];let para=[],list=[];
      const fp=()=>{if(para.length){html.push(`<p>${para.map(annInline).join('<br>')}</p>`);para=[]}},fl=()=>{if(list.length){html.push(`<ul>${list.map(i=>`<li>${annInline(i)}</li>`).join('')}</ul>`);list=[]}};
      for(const raw of String(value||'').replace(/\r\n?/g,'\n').split('\n')){const line=raw.trim();if(!line){fp();fl();continue}
        const vd=line.match(/^@video\(((?:tutorial|assets)\/[\w./%-]+\.(?:webm|mp4))\)$/);if(vd){fp();fl();html.push(`<video class="ann-video" controls playsinline preload="metadata" src="${esc(vd[1])}"></video>`);continue}
        const h=line.match(/^(#{1,3})\s+(.+)$/);if(h){fp();fl();html.push(`<h${h[1].length}>${annInline(h[2])}</h${h[1].length}>`);continue}
        const li=line.match(/^[-*]\s+(.+)$/);if(li){fp();list.push(li[1]);continue}
        fl();para.push(line)}
      fp();fl();return html.join('');
    }
    const annDismissed=()=>{try{return localStorage.getItem('v5AnnDismissed')||''}catch(e){return ''}};
    function annRead(row){const me=selfAccount();if(!me)return false;try{return JSON.parse(row['已讀紀錄']||'[]').some(x=>String(x.account||'').toLowerCase()===me)}catch(e){return false}}
    function annSync(){
      let bar=document.getElementById('annBar');
      const row=annLatest(),show=Boolean(row&&loggedIn()&&['board','projects'].includes(state.view)&&annDismissed()!==String(row['公告版本'])&&!annRead(row));
      if(!show){if(bar)bar.hidden=true;return}
      if(/Chrome|Chromium|Edg\//.test(navigator.userAgent)&&!/iPhone|iPad|iPod|CriOS|EdgiOS/.test(navigator.userAgent))document.documentElement.classList.add('ann-refract');
      if(!document.getElementById('annGlassSvg'))document.body.insertAdjacentHTML('beforeend','<svg id="annGlassSvg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="annGlass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.01" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="90" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
      if(!bar){bar=document.createElement('div');bar.id='annBar';bar.className='ann-bar';bar.setAttribute('role','status');document.body.appendChild(bar)}
      const ver=String(row['公告版本']).trim();
      if(bar.dataset.v!==ver){bar.dataset.v=ver;bar.innerHTML=`<span class="ann-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></span><div class="ann-txt"><b>有最新公告通知</b><span>${esc(String(row['公告標題']||ver))}</span></div><button type="button" class="btn primary" data-ann="open">查看內容</button><button type="button" class="ann-x" data-ann="close">關閉</button>`}
      bar.hidden=false;
    }
    function annMark(row){
      const ver=String(row['公告版本']).trim();try{localStorage.setItem('v5AnnDismissed',ver)}catch(e){}
      const bar=document.getElementById('annBar');if(bar)bar.hidden=true;
      api('markSystemAnnouncementRead',{version:ver}).catch(()=>{});
    }
    function annOpen(row){
      annMark(row);
      let m=document.getElementById('annModal');if(m)m.remove();
      m=document.createElement('div');m.id='annModal';m.className='nc-back';
      m.innerHTML=`<div class="nc-card ann-glass" role="dialog" aria-modal="true" aria-label="系統公告" style="width:min(640px,100%)"><div class="nc-head"><span class="nc-ico" style="font-size:20px">📢</span><div><h3>${esc(String(row['公告標題']||row['公告版本']))}</h3><p>${esc([row['公告版本'],row['發布時間']].filter(Boolean).join(' ｜ '))}</p></div></div><div class="ann-body">${annMarkdown(row['公告內容'])}</div><div class="nc-foot"><button type="button" class="btn primary" data-ann="done">我知道了</button></div></div>`;
      document.body.appendChild(m);
    }
    document.addEventListener('click',e=>{
      const a=e.target.closest?.('[data-ann]')?.dataset.ann;
      if(a==='done'){document.getElementById('annModal')?.remove();return}
      if(!a)return;const row=annLatest();if(!row)return;
      if(a==='open')annOpen(row);else if(a==='close')annMark(row);
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('annModal')?.remove()});
    function newCustomerDialog(){
      return new Promise(resolve=>{
        const back=document.createElement('div');back.className='nc-back';
        back.innerHTML=`<form class="nc-card" role="dialog" aria-modal="true" aria-label="新增客戶別"><div class="nc-head"><span class="nc-ico">＋</span><div><h3>新增客戶別</h3><p>建立後就能直接用它填寫設計需求</p></div></div>
          <div class="nc-body"><label for="ncName">客戶別名稱</label><input class="nc-input" id="ncName" maxlength="40" autocomplete="off" placeholder="例如：品牌名稱（最多 40 字）"><div class="nc-err" id="ncErr" role="alert"></div></div>
          <div class="nc-foot"><button type="button" class="btn" data-nc="cancel">取消</button><button type="submit" class="btn primary" data-nc="ok">建立客戶別</button></div></form>`;
        document.body.appendChild(back);
        const input=back.querySelector('#ncName'),err=back.querySelector('#ncErr'),form=back.querySelector('form');
        let composing=false;input.addEventListener('compositionstart',()=>{composing=true});input.addEventListener('compositionend',()=>{composing=false});
        const done=v=>{document.removeEventListener('keydown',onKey,true);back.remove();resolve(v)};
        const onKey=e=>{if(e.key==='Escape'&&!composing){e.preventDefault();done('')}};
        document.addEventListener('keydown',onKey,true);
        back.addEventListener('mousedown',e=>{if(e.target===back)done('')});
        back.querySelector('[data-nc="cancel"]').onclick=()=>done('');
        form.addEventListener('submit',e=>{e.preventDefault();if(composing)return;const name=input.value.trim();
          if(!name){err.textContent='請輸入客戶別名稱';input.focus();return}
          if(clientNames().some(n=>norm(n)===norm(name))){err.textContent='這個客戶別已經存在，直接從清單選擇即可';input.focus();return}
          done(name)});
        input.addEventListener('input',()=>{err.textContent=''});
        setTimeout(()=>input.focus(),30);
      });
    }
    async function addCustomerFlow(){
      if(!loggedIn()){toast('請先登入後再新增客戶別',true);startLogin();return ''}
      const name=await newCustomerDialog();if(!name)return '';
      try{
        const res=await api('addCustomer',{name});
        const row=res.customer||{'客戶別':name,'專案負責人':'[]','設計負責人':'[]','部門組別':'[]'};
        state.customers=sortCustomers([...state.customers.filter(r=>String(r['客戶別']||'').trim()!==name),row]);
        newClientSet.add(name);fillClients();toast(`已新增客戶別「${name}」`);return name;
      }catch(err){toast(/TOKEN|過期|請先登入/.test(`${err.reason||''}${err.message}`)?'登入已過期，請重新登入後再新增客戶別':`新增客戶別失敗：${err.message}`,true);return ''}
    }

    /* ---------- 事件 ---------- */
    document.addEventListener('click',e=>{
      const t=e.target;
      if(state.loginMenu&&!t.closest('.rail-login')&&!t.closest('.login-menu')){state.loginMenu=false;renderLogin()}
      if(state.filterOpen&&!t.closest('.filter-wrap:not(.cols-wrap)')){state.filterOpen=false;if(state.view==='board')renderBoard();if(state.view==='projects')renderProjects()}
      const lbA=t.closest('[data-lb-act]')?.dataset.lbAct;if(lbA){lbA==='close'?lbClose():lbStep(lbA==='next'?1:-1);return}
      if(t.id==='lightbox'||(!t.closest('#lbImg,a,button')&&t.closest('#lightbox'))){lbClose();return}
      const lbT=t.closest('[data-lb]');if(lbT){e.preventDefault();lbOpen(+lbT.dataset.lb,+lbT.dataset.i);return}
      if(window.__v5Grabbed){window.__v5Grabbed=false;e.preventDefault();e.stopPropagation();return}
      if(state.cellEdit&&!t.closest('#cellPop')&&!t.closest('[data-edit]'))closeCellPop();
      if(state.colsOpen&&!t.closest('.cols-wrap')){state.colsOpen=false;rerenderList()}
      const cpS=t.closest('[data-cp-status]');if(cpS){const id=state.cellEdit.id;closeCellPop();moveCase(id,cpS.dataset.cpStatus);return}
      const cpD=t.closest('[data-cp-designer]');if(cpD){const id=state.cellEdit.id,v=cpD.dataset.cpDesigner;closeCellPop();applyChange(id,{designer:v},['設計負責人'],{'設計負責人':v});return}
      if(t.closest('[data-cp-close]')){closeCellPop();return}
      const cpT=t.closest('[data-cp-type]');if(cpT){const id=state.cellEdit.id,v=cpT.dataset.cpType,row=allRows().find(r=>idKey(r)===id),cur=String(row['階段']||'').trim(),stage=stagesFor(v).includes(cur)?cur:defaultStage(v);closeCellPop();applyChange(id,{type:v,stage},['設計類型','階段','加權'],{'設計種類':v,'設計類型':v,'階段':stage});return}
      const cpG=t.closest('[data-cp-stage]');if(cpG){const id=state.cellEdit.id,v=cpG.dataset.cpStage;closeCellPop();applyChange(id,{stage:v},['階段','加權'],{'階段':v});return}
      if(t.closest('[data-cp-details]')){const id=state.cellEdit.id,row0=allRows().find(r=>idKey(r)===id),pk=readDetailPick(document.getElementById('cellPop'),row0||{}),v=pk.details,dq=pk.detailQty;closeCellPop();const auto=v&&String(row0?.['狀態']||'').trim()==='未開始';
        if(auto){applyChange(id,{details:v,detailQty:dq,status:'執行中'},['項目細節','項目數量','加權','案件狀態'],{'項目細節':v,'項目數量':dq,'狀態':'執行中'});toast('已選擇項目細節，狀態自動改為「執行中」')}else applyChange(id,{details:v,detailQty:dq},['項目細節','項目數量','加權'],{'項目細節':v,'項目數量':dq});return}
      const revOpen=t.closest('[data-rev-open]');if(revOpen){openModModal(revOpen.dataset.revOpen);return}
      if(t.closest('[data-mm="close"]')||t.id==='modModal'){closeModModal();return}
      const rowAct=t.closest('[data-row-act]');if(rowAct){const id=rowAct.dataset.id,a=rowAct.dataset.rowAct;if(a==='reply')openReplyChooser(id,rowAct);else if(a==='modify')startReply(id,'modification');else if(a==='modify-direct'){openModModal(id);const f=$('mmForm');if(f){f.hidden=false;$('mmToggle').hidden=true;setTimeout(()=>f.elements.content.focus(),80)}}else if(a==='bind')openBindModal(id);else if(a==='mailchoice')openMailChoice(id,rowAct);else if(a==='sched')openSchedPage(id);else if(a==='send')startRowMail(id,false);else if(a==='edit'){if(!loggedIn()){toast('請先登入後再編輯案件',true);startLogin();return}{const r0=allRows().find(r=>idKey(r)===id);if(r0&&!canEditRow(r0)){toast('此帳號沒有編輯這個案件的權限',true);return}}const from=state.view==='detail'?'detail':'list';state.detailId=id;state.editing=false;show('detail');startEdit(from)}else if(a==='delete'){const r0=allRows().find(r=>idKey(r)===id);if(r0&&!canDeleteRow(r0)){toast('此帳號沒有刪除案件的權限',true);return}deleteCase(id)}return}
      const editEl=t.closest('[data-edit]');if(editEl&&isDesignerSession()){const r0=allRows().find(r=>idKey(r)===(editEl.closest('[data-row-id]')?editEl.closest('[data-row-id]').dataset.rowId:state.detailId));if(r0&&!canListEditRow(r0)){toast('此帳號沒有修改這個案件的權限',true);return}openCellPop(editEl);return}
      if(t.closest('[data-cols-toggle]')){state.colsOpen=!state.colsOpen;if(state.colsOpen)state.filterOpen=false;rerenderList();return}
      const bc=t.closest('[data-board-cols]');if(bc){state.boardCols=+bc.dataset.boardCols;try{localStorage.setItem('v5BoardCols',String(state.boardCols))}catch(err){}rerenderList();return}
      if(t.closest('[data-grid-none]')){const gh=gridStatusHide();COLUMNS.forEach(c=>gh.add(c.status));try{localStorage.setItem('v5GridStatus',JSON.stringify([...gh]))}catch(err){}rerenderList();return}
      if(t.closest('[data-grid-reset]')){gridStatusHide().clear();try{localStorage.setItem('v5GridStatus','[]')}catch(err){}rerenderList();return}
      if(t.closest('[data-cols-reset]')){state.cols={order:COL_DEFS.map(c=>c.key),widths:{},hidden:new Set(COL_DEFS.map(c=>c.key).filter(k=>!COL_DEFAULT.includes(k)))};saveCols();rerenderList();return}
      const ext=t.closest('[data-ext]')?.dataset.ext;if(ext){openExt(ext);return}
      const nav=t.closest('[data-nav]')?.dataset.nav;if(nav==='settings'){state.form=null;state.mail=null;state.editing=false;closeCal();show('settings');return}
      if(nav){state.home=nav;state.form=null;state.mail=null;state.editing=false;closeCal();state.hl=null;show(nav);if(nav==='projects')openNotify();return}
      const dm=t.closest('[data-dm]')?.dataset.dm;
      if(dm==='cancel'){closeDetailModal();return}
      if(dm==='ok'){const pm=state.pendingMove;if(pm){const rw=allRows().find(x=>idKey(x)===pm.id),pk=readDetailPick($('dmList'),rw||{}),picked=pk.details;closeDetailModal();const parts=picked.split(', ').filter(Boolean);{const fl=rw&&projFlags(rw);if(fl&&fl.urgent&&!parts.includes('急件'))parts.push('急件')}applyMove(pm.id,pm.status,parts.join(', '),pk.detailQty)}return}
      const lp=t.closest('[data-lp]')?.dataset.lp;
      if(lp==='google'){googleStart();return}
      if(lp==='toggle'){login.showPw=!login.showPw;renderLoginPage();return}
      if(lp==='cancel'){e.preventDefault();show(state.back&&state.back!=='login'&&state.back!=='form'?state.back:state.home);return}
      const loginAct=t.closest('[data-login]')?.dataset.login;
      if(loginAct==='toggle'){if(loggedIn()){state.loginMenu=!state.loginMenu;renderLogin()}else startLogin();return}
      if(loginAct==='owner'){state.loginMenu=false;renderLogin();openOwner();return}
      if(loginAct==='tour'){state.loginMenu=false;renderLogin();siteTour.start();return}
      if(loginAct==='settings'){state.loginMenu=false;renderLogin();state.form=null;state.mail=null;state.editing=false;closeCal();show('settings');return}
      if(loginAct==='ext'){const k=t.closest('[data-ext-key]')?.dataset.extKey;state.loginMenu=false;renderLogin();if(k)openExt(k);return}
      if(loginAct==='reloadall'){state.loginMenu=false;renderLogin();openExt('reloadall');return}
      if(loginAct==='logout'){logout();return}
      if(t.closest('[data-ai-close]')||t.id==='aiModal'){closeAi();return}
      if(t.closest('[data-ai-run]')){runAi();return}
      if(t.closest('[data-ai-restart]')){ai.view='input';ai.result=null;renderAi();return}
      const aiFill=t.closest('[data-ai-fill]');if(aiFill){applyAiStage(aiFill.dataset.aiFill);return}
      const aiRemove=t.closest('[data-ai-remove]');if(aiRemove){ai.files.splice(+aiRemove.dataset.aiRemove,1);renderAi();return}
      if(t.closest('[data-ai-drop]')){document.querySelector('[data-ai-file]')?.click();return}
      const layout=t.closest('[data-layout]');if(layout){state.layout=layout.dataset.layout;try{localStorage.setItem(state.view==='projects'?'v5LayoutProjects':'v5LayoutHome',state.layout)}catch(err){}rerenderList();return}
      const thSort=t.closest('th[data-col]');if(thSort&&!t.closest('.col-resize')&&state.view!=='settings'){toggleSort(thSort.dataset.col);return}
      if(t.closest('[data-filter-toggle]')){state.filterOpen=!state.filterOpen;if(state.filterOpen)state.colsOpen=false;rerenderList();return}
      if(t.closest('[data-filter-clear]')){if(state.view==='projects'){gridStatusHide().clear();try{localStorage.setItem('v5GridStatus','[]')}catch(err){}}state.filters.months.clear();state.filters.statuses.clear();state.filters.designers.clear();{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));state.filters.months.add(p.year+'/'+p.month)}state.latestLimit=LATEST_PAGE;rerenderList();return}
      const card=t.closest('[data-case]');if(card&&(state.view==='board'||state.view==='projects')){const sel=getSelection();if(sel&&!sel.isCollapsed&&String(sel).trim()&&card.contains(sel.anchorNode))return;/* 剛選取文字（拖曳反白、雙擊選字）放開滑鼠不要把卡牌展開／收合 */if(t.closest('.card-detail')&&t.closest('a,button,input,select,textarea,[data-lb],[data-edit]'))return;if(card.matches('div.card')){toggleCardOpen(card);return}state.detailId=card.dataset.case;state.editing=false;show('detail');return}
      const more=t.closest('[data-more]');if(more){const k=more.dataset.more;if(k==='latest')state.latestLimit+=LATEST_PAGE;else if(k==='plist')state.plistLimit+=50;else state.limits[k]+=COLUMN_PAGE;const y0=window.scrollY;rerenderList();if(k==='latest'||k==='plist'){window.scrollTo(0,y0);requestAnimationFrame(()=>window.scrollTo(0,y0))} /* 載入下一批會整頁重畫，先記住捲動位置再還原，畫面不會突然跳回去 */setTimeout(autoMore,350);return}
      const act=t.closest('[data-act]')?.dataset.act;
      if(act==='back'){backToBoard();return}
      if(act==='copy-case'){const url=caseUrl(t.closest('[data-act]').dataset.id);navigator.clipboard.writeText(url).then(()=>toast('已複製案件連結'),()=>toast(url));return}
      if(act==='edit'){startEdit();return}
      if(act==='cancel-edit'){cancelEdit();return}
      if(act==='batch'){readRowsSafe();const f=state.form;f.batch=!f.batch;if(f.batch&&!f.extra.length)f.extra.push(inheritRow(f));if(!f.batch)f.extra=[];renderForm();return}
      if(act==='batch-add'){readRowsSafe();const f=state.form;f.extra.push(inheritRow(f.extra.length?f.extra[f.extra.length-1]:f));renderForm();return}
      if(act==='submit-schedule'){submitForm({schedule:true});return}
      if(act==='nas-track'){nasTrackOpen(t.closest('[data-act]').dataset.id,roundOf(t.closest('[data-act]').dataset.id));return}
      if(act==='batch-copy'){readRowsSafe();const f=state.form,last=f.extra.length?f.extra[f.extra.length-1]:f;f.extra.push(copyRow(last));renderForm();toast(`已把第 ${f.extra.length} 筆的資料套用到第 ${f.extra.length+1} 筆`);return}
      const del=t.closest('[data-batch-del]');if(del){readRowsSafe();state.form.extra.splice(+del.dataset.batchDel,1);if(!state.form.extra.length)state.form.batch=false;renderForm();return}
      const rangeBtn=t.closest('[data-range-btn]');if(rangeBtn){const key=rangeBtn.closest('[data-row]').dataset.row;(cal.open&&cal.key===key)?closeCal():openCal(key);return}
      const calNav=t.closest('[data-cal-nav]');if(calNav){const d=new Date(cal.anchor);cal.anchor=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+(+calNav.dataset.calNav),1);renderCal();return}
      const day=t.closest('[data-day]');if(day){pickDay(+day.dataset.day);return}
      if(t.closest('[data-cal-clear]')){cal.start=NaN;cal.end=NaN;cal.picking=false;const r=rowOf(cal.key);r.start=NaN;r.end=NaN;updateRangeButtons();renderCal();return}
      if(t.closest('[data-cal-done]')){closeCal();return}
      if(cal.open&&!t.closest('.range'))closeCal();
      const mail=t.closest('[data-mail]')?.dataset.mail;
      if(mail==='sched-open'){saveMailDraft();openSchedPage(state.mail.drafts[state.mail.index].id);return}
      if(mail==='sched-abort'){const sid=state.mail.drafts[state.mail.index].id;state.mail=null;openSchedPage(sid);return}
      const sc=t.closest('[data-sched]');if(sc){const k=sc.dataset.sched;if(k==='edit')editSched(sc.dataset.sid);else if(k==='cancel')cancelSched(sc.dataset.sid);else if(k==='back')backToBoard();return}
      if(mail==='draft-reset'){mdReset();return}
      if(mail==='dr-cls-ok'){const d=state.mail.drafts[state.mail.index];saveMailDraft();if(d.dr){d.dr.clsOk=true;toast('分類已確認：'+drClassifySummary(d))}renderMail();return}
      if(mail==='dr-track'){const d=state.mail.drafts[state.mail.index];saveMailDraft();nasTrackOpen(d.id,d.dr?d.dr.round:0);return}
      if(mail==='send'){sendCurrent();return}
      if(mail==='skip'){saveMailDraft();const m=state.mail;for(const x of (m0=>m0?m0.drafts:[])(state.mail))if(x.dr&&x.mode==='designer'&&!x.sent&&!x.sending)drDiscard(x);toast(m&&m.sentCount?`已寄出 ${m.sentCount} 封；其餘案件已建立，可稍後補寄`:'案件已建立，信件稍後再寄');state.mail=null;show(state.home);return}
      if(mail==='prev'||mail==='next'){saveMailDraft();state.mail.index+=mail==='next'?1:-1;renderMail();return}
      if(mail==='merge'){mergeSelected();return}
      if(mail==='merge-extra'){mergeExtra();return}
      if(mail==='unmerge'){unmergeCurrent();return}
      if(mail==='dr-skip'){const d=state.mail.drafts[state.mail.index];if(d.dr){d.dr.pending=false;drMutate(d,r=>{r.querySelector('.dr-up')?.parentElement?.remove()});saveMailDraft();renderMail()}return}
      if(mail==='schedule-toggle'){saveMailDraft();const d=state.mail.drafts[state.mail.index];d.scheduleOpen=!d.scheduleOpen;renderMail();return}
      if(mail==='schedule-clear'){saveMailDraft();const d=state.mail.drafts[state.mail.index];d.scheduledAt='';d.scheduleOpen=false;renderMail();return}
      const fm=t.closest('[data-fmt-menu]')?.dataset.fmtMenu;if(fm){const [k,v]=[fm.slice(0,fm.indexOf(':')),fm.slice(fm.indexOf(':')+1)];document.getElementById('rcPick')?.remove();if(state.view==='mail')restoreMailRange();if(k==='size')document.execCommand('fontSize',false,v||'3');else if(v)document.execCommand('fontName',false,v);else document.execCommand('removeFormat',false,null);if(state.view==='mail')saveMailRange();return}
      const pick=t.closest('[data-pick]')?.dataset.pick;if(pick){const [k,i]=pick.split(':');applyPick(k,+i);return}
      if(!t.closest('#rcPick')&&!t.closest('[data-rc="template"],[data-rc="signature"],[data-rc="size"],[data-rc="font"],[data-sc="size"],[data-sc="font"]'))closePicker();
      const rc=t.closest('[data-rc]')?.dataset.rc;if(rc){runRichCmd(rc);return}
      const rcBtn=t.closest('[data-rc-color]'),rcColor=rcBtn?.dataset.rcColor;if(rcColor){restoreMailRange();applyEditorColor(rcBtn.dataset.rcKind==='bg'?'bg':'tx',rcColor);saveMailRange();$('rcColors').hidden=true;return}
      const attDel=t.closest('[data-att-del]');if(attDel){saveMailDraft();const d=state.mail.drafts[state.mail.index];d.attachments.splice(+attDel.dataset.attDel,1);renderMail();return}
      const chipDel=t.closest('[data-chip-del]');if(chipDel){chipDel.closest('.chip-r').remove();return}
      if(state.view==='mail'&&$('rcColors')&&!$('rcColors').hidden&&!t.closest('.rc-color-wrap'))$('rcColors').hidden=true;
    });
    document.addEventListener('mousemove',e=>{if(!cal.open||!cal.picking)return;const day=e.target.closest?.('[data-day]');if(!day)return;const ms=+day.dataset.day;if(ms!==cal.hover){cal.hover=ms;renderCal()}});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){if(cal.open)closeCal();if(!$('aiModal').hidden)closeAi();if(state.filterOpen){state.filterOpen=false;rerenderList()}if(!$('detailModal').hidden)closeDetailModal();if(!$('modModal').hidden)closeModModal();if(state.cellEdit)closeCellPop();if(state.colsOpen){state.colsOpen=false;rerenderList()}}
      if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('td[data-case],div.card[data-case],.card-status[data-edit]')){e.preventDefault();e.target.click()}
    });
    document.addEventListener('paste',e=>{if($('aiModal').hidden||ai.view!=='input')return;const files=[...(e.clipboardData?.files||[])];if(files.length){e.preventDefault();addAiFiles(files)}});
    document.addEventListener('dragover',e=>{if(e.target.closest?.('[data-ai-drop]')){e.preventDefault();e.target.closest('[data-ai-drop]').classList.add('over')}});
    document.addEventListener('dragleave',e=>{e.target.closest?.('[data-ai-drop]')?.classList.remove('over')});
    document.addEventListener('drop',e=>{const zone=e.target.closest?.('[data-ai-drop]');if(zone){e.preventDefault();zone.classList.remove('over');addAiFiles(e.dataTransfer.files)}});
    let searchTimer=0,searchComposing=false;
    document.addEventListener('compositionstart',e=>{if(e.target.id==='boardSearch'){searchComposing=true;clearTimeout(searchTimer)}},true);
    document.addEventListener('compositionend',e=>{const t=e.target;if(t.id!=='boardSearch')return;searchComposing=false;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.query=t.value.trim();rerenderList()},60)},true);
    document.addEventListener('input',e=>{
      const t=e.target;
      /* 輸入法組字中（Windows 注音／新酵／倉頡常見）不能重畫列表：搜尋框會被換掉，組字視窗跟著消失，造成「能打字、不能選字」。等組字結束（compositionend）再搜尋 */
      if(t.id==='boardSearch'){if(e.isComposing||searchComposing)return;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.query=t.value.trim();rerenderList()},160)}
      if(t.dataset?.f==='qty')t.value=t.value.replace(/[^0-9]/g,'');
    });
    document.addEventListener('change',async e=>{
      const t=e.target;
      if(t.matches?.('[data-grid-status]')){const gh=gridStatusHide();t.checked?gh.delete(t.dataset.gridStatus):gh.add(t.dataset.gridStatus);try{localStorage.setItem('v5GridStatus',JSON.stringify([...gh]))}catch(err){}state.latestLimit=LATEST_PAGE;rerenderList();return}
      if(t.matches?.('[data-col-show]')){ensureCols();t.checked?state.cols.hidden.delete(t.dataset.colShow):state.cols.hidden.add(t.dataset.colShow);if(state.cols.hidden.size>=COL_DEFS.length)state.cols.hidden.delete('id');saveCols();rerenderList();return}
      if(t.matches?.('[data-ai-file]')){addAiFiles(t.files);return}
      if(t.matches?.('[data-filter]')){const key=t.dataset.filter,set=state.filters[key];{const all=[...document.querySelectorAll('[data-filter="'+key+'"]')].map(i=>i.value);if(!set.size)all.forEach(v=>set.add(v));t.checked?set.add(t.value):set.delete(t.value);if(set.size>=all.length||!set.size)set.clear()}state.latestLimit=LATEST_PAGE;rerenderList();return}
      if(t.id==='clientSelect'){
        let created=false;
        if(t.value==='__new__'){const name=await addCustomerFlow();t.value=name;created=Boolean(name)}
        t.classList.toggle('is-empty',!t.value);$('promptGo').disabled=!t.value;csSync();
        if(created)$('prompt').requestSubmit();/* 新增完客戶別直接進入填單 */
        return;
      }
      const rowBox=t.closest?.('[data-row]');if(!rowBox||!(state.view==='form'||state.editing))return;
      const key=rowBox.dataset.row,r=rowOf(key),field=t.dataset?.f;if(!r)return;
      if(field==='client'){
        readRowsSafe();
        if(t.value==='__new__'){const name=await addCustomerFlow();r.client=name||r.client}else r.client=t.value;
        if(key!=='edit'){
          if(isNewClient(r.client))r.newProj=true;
          r.stage=newStage(r.type,r.newProj);r.sub='';r.subReason='';
          if(!r.newProj&&(!r.designerTouched||!r.designer)){r.designer=defaultDesignerFor(r.client);toast(r.designer?`設計負責人已依客戶別設定帶入：${r.designer}`:'這個客戶別沒有設定偏好設計師，請自行選擇')}
        }
        rerender();return;
      }
      if(field==='designer'){r.designerTouched=true;const before=r.type;readRowsSafe();if(r.type!==before)rerender();return}
      if(field==='sub'){readRowsSafe();r.sub=t.value;if(!r.sub)r.subReason='';rerender();return}
      if(field==='type'){readRowsSafe();r.type=t.value;r.stage=key==='edit'?defaultStage(r.type):newStage(r.type,r.newProj);r.sub='';r.subReason='';rerender();return}
      if(field==='newProj'){readRowsSafe();r.newProj=t.checked;r.sub='';r.subReason='';r.stage=newStage(r.type,r.newProj);if(!r.newProj&&(!r.designerTouched||!r.designer))r.designer=defaultDesignerFor(r.client);rerender();return}
      if(field==='stage'&&t.value==='__ai__'){t.value=r.stage||'';readRowsSafe();openAi(key);return}
    });
    document.addEventListener('submit',e=>{
      if(e.target.id==='pwForm'){e.preventDefault();passwordLogin(e.target);return}
      if(e.target.id==='requestForm'){e.preventDefault();if(syncFormClosed()){toast(FORM_CLOSED_TEXT,true);openErp();return}submitForm()}
      if(e.target.id==='editForm'){e.preventDefault();saveEdit()}
      if(e.target.id==='mmForm'){e.preventDefault();submitMod()}
      if(e.target.id==='prompt'){
        e.preventDefault();const client=$('clientSelect').value;if(!client||client==='__new__')return;
        if(!loggedIn()){state.pendingStart=client;toast('請先登入才能新增設計需求',true);startLogin();return}
        if(!acc('request.create',true)){toast('此帳號沒有新增需求的權限',true);return}
        state.startAsNew=Boolean(csState.pickedAsNew);csState.pickedAsNew=false;
        state.form=newForm(client);show('form');
      }
    });

    /* ---------- 資料 ---------- */
    async function loadDatabase(background,viaWorker){
      if(!session().token)return;
      try{
        const request=api('sessionDatabase',background&&state.dbRev?{since:state.dbRev}:{});
        /* 手上還沒有資料時（剛登入、重新整理）顯示載入畫面；有資料後的更新與輪詢不打擾 */
        const result=await (state.rows&&state.rows.length?request:emcUI.loading(request,'資料讀取中…'));
        if(result.unchanged)return;
        const db=result.database;if(!db)throw new Error('資料庫回應不完整');
        const t=db.tables||{};
        const rev=Number(db.revision)||0,stamp0=String(db.updatedAt||'');
        if(background&&state.dbStamp!==undefined){if(rev<state.dbRev||(rev===state.dbRev&&stamp0===state.dbStamp))return}
        state.dbRev=rev;state.dbStamp=stamp0;
        state.rows=(t.database?.rows||[]).filter(r=>r&&r['案件編號']);for(const r of state.rows)if(r['狀態']==='已取消')r['狀態']='暫停中';/* 「已取消」已併入「暫停中」；後端遷移完成前先在畫面上一併當成暫停中 */{const prevDel=(state.delReq||[]).length;state.delReq=(t['刪除申請']?.rows||[]).filter(r=>r&&r['案件編號']);if(state.delReq.length>prevDel&&delReviewCount())setTimeout(()=>{try{toast(`有 ${state.delReq.length} 件案件待刪除審核（進度頁）`)}catch(e){}},400);try{updateRail();if(state.view==='owner')renderOwnerPage()}catch(e){}}
        state.permissions=t['帳號權限']?.rows||[];state.settings=t['設定']?.rows||[];applyDesignerOrder();state.avatars=buildAvatarMap(state.settings);
        state.customers=t['客戶別']?.rows||[];state.weights=t['加權計分標準']?.rows||[];
        state.mods=new Map();for(const r of t['修改統計表']?.rows||[]){const k=String(r['案件編號']||'');if(!state.mods.has(k))state.mods.set(k,[]);state.mods.get(k).push(r)}
        for(const [id,edit] of [...state.edits]){if(Date.now()-edit.at>10*60*1000){state.edits.delete(id);continue}const hit=state.rows.find(r=>String(r['案件編號'])===id);if(hit)Object.assign(hit,edit.headers)} // 剛編輯完、db.json 還沒更新時，先保留本機的修改
        const dbIds=new Set(state.rows.map(r=>String(r['案件編號'])));for(const id of [...state.localRows.keys()])if(dbIds.has(id))state.localRows.delete(id); // db.json 已經包含剛建立的案件，就不用本機暫存
        state.annRows=t['系統公告欄']?.rows||[];
        state.loaded=true;
        const stamp=new Date(db.updatedAt||Date.now());
        state.syncText=`資料更新：${stamp.toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}`;
        fillClients();try{updateProjBadge()}catch(e){}checkNtToast();
      }catch(err){if(!session().token)return;console.warn('案件資料讀取失敗',err);if(background)return;state.loaded=true;state.syncText='案件資料讀取失敗，請重新整理'}
      if(background&&bgBusy()){state.dirty=true;return}
      state.dirty=false;
      keepScroll(()=>{if(state.view==='board')renderBoard();else if(state.view==='projects')renderProjects()});renderTeam();renderLogin();try{annSync()}catch(e){}
      if(!openDeepCase()&&!state.restored){state.restored=true;try{const v=sessionStorage.getItem('v5LastView');if(v&&KEEP_VIEWS.includes(v)&&!(v==='universe'&&matchMedia('(max-width:720px)').matches&&matchMedia('(hover:none)').matches)&&loggedIn()&&state.view==='board'){state.form=null;state.mail=null;state.editing=false;if(v==='projects'){state.home='projects';show('projects')}else if(v==='universe')openUniverse();else if(v==='arena')show('arena');else openExt(v)}}catch(err){}}
    }
    function fillClients(){
      const select=$('clientSelect'),keep=select.value;
      select.innerHTML='<option value="">選擇客戶別，開始新增設計需求…</option>'+sortCustomers(state.customers).map(r=>String(r['客戶別']||'').trim()).filter(Boolean).map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')+'<option value="__new__">+ 新增客戶別</option>';
      select.value=keep;select.classList.toggle('is-empty',!select.value);$('promptGo').disabled=!select.value;csSync();
    }
    /* 首頁客戶別選單：自訂下拉（可搜尋、有縮寫圖示），底層仍是 #clientSelect，原本的流程不變 */
    const csHue=n=>{let h=0;for(const ch of String(n))h=(h*31+ch.charCodeAt(0))%360;return h};
    const csState={idx:0,items:[],startOnPick:false};
    function csSync(){
      const sel=$('clientSelect'),label=$('csLabel'),tr=$('csTrigger');if(!sel||!label||!tr)return;
      const text=sel.value&&sel.value!=='__new__'?sel.value:'選擇客戶別，開始新增設計需求…';
      label.textContent=text;tr.classList.toggle('is-empty',!sel.value||sel.value==='__new__');
    }
    function csRender(){
      const sel=$('clientSelect'),list=$('csList');if(!sel||!list)return;
      const q=norm($('csSearch').value),opts=[...sel.options].filter(o=>o.value&&o.value!=='__new__').map(o=>o.value).filter(v=>!q||norm(v).includes(q));
      csState.items=opts;if(csState.idx>=opts.length)csState.idx=Math.max(0,opts.length-1);
      list.innerHTML=(opts.length?opts.map((v,i)=>`<button type="button" role="option" class="cs-item${v===sel.value?' is-sel':''}${i===csState.idx?' on':''}" data-cs-v="${esc(v)}" aria-selected="${v===sel.value}"><span class="cs-ico" >${esc([...v][0]||'?').toUpperCase()}</span><span class="cs-name">${esc(v)}</span><svg class="cs-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join(''):'<div class="cs-empty">沒有符合的客戶別</div>')
        +([...sel.options].some(o=>o.value==='__new__')&&!q?'<button type="button" class="cs-item cs-new" data-cs-v="__new__"><span class="cs-ico">＋</span><span class="cs-name">新增客戶別</span></button>':'');
      list.querySelector('.cs-item.on')?.scrollIntoView({block:'nearest'});
    }
    function csOpen(open,startOnPick=false){
      const pop=$('csPop'),tr=$('csTrigger');if(!pop||!tr)return;
      csState.startOnPick=open&&startOnPick;
      pop.hidden=!open;tr.setAttribute('aria-expanded',String(open));
      if(open){const sel=$('clientSelect');$('csSearch').value='';csState.idx=Math.max(0,[...sel.options].filter(o=>o.value&&o.value!=='__new__').findIndex(o=>o.value===sel.value));csRender();setTimeout(()=>{if(!pop.hidden)$('csSearch').focus({preventScroll:startOnPick})},30)}
    }
    function csPick(v){
      const sel=$('clientSelect'),startOnPick=csState.startOnPick;csOpen(false);if(!sel||!v)return;
      sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}));csSync();setTimeout(csSync,400);$('csTrigger').focus();
      if(startOnPick&&v!=='__new__'){csState.pickedAsNew=true;$('prompt').requestSubmit()}/* 標籤入口選完即填單；新增客戶沿用 change 的送出流程 */
    }
    document.addEventListener('click',e=>{
      if(e.target.closest?.('#csTrigger')){csOpen($('csPop').hidden);return}
      const it=e.target.closest?.('[data-cs-v]');if(it){csPick(it.dataset.csV);return}
      if(!e.target.closest?.('#csPop'))csOpen(false);
    });
    document.addEventListener('input',e=>{if(e.target.id==='csSearch'&&!e.isComposing){csState.idx=0;csRender()}});
    document.addEventListener('compositionend',e=>{if(e.target.id==='csSearch'){csState.idx=0;csRender()}},true);
    document.addEventListener('keydown',e=>{
      const pop=$('csPop');if(!pop)return;
      if(e.target.id==='csTrigger'&&pop.hidden&&['ArrowDown','Enter',' '].includes(e.key)){e.preventDefault();csOpen(true);return}
      if(pop.hidden||!e.target.closest?.('#csPop,#csTrigger'))return;
      if(e.key==='Escape'){e.preventDefault();csOpen(false);$('csTrigger').focus();return}
      if(e.isComposing)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=csState.items.length;if(n){csState.idx=(csState.idx+(e.key==='ArrowDown'?1:-1)+n)%n;csRender()}return}
      if(e.key==='Enter'){e.preventDefault();const v=csState.items[csState.idx];if(v)csPick(v)}
    });
    /* 對話框／音樂／限時動態直接用首頁自己讀到的辦公室狀態，不用等隱藏辦公室載完（頭像圖仍由它提供） */
    /* 關閉元宇宙時存的頭像快照：網址帶版本，換造型存了新快照就換新網址；有快照就直接用，不必等隱藏的像素辦公室畫出來 */
    const snapUrl=name=>{const v=state.avatarSnap&&state.avatarSnap[name];return v?API.replace(/\/api\/?$/,'')+'/avatar/'+encodeURIComponent(name)+'?v='+v:''};
    function applySnapshots(){if(!state.pixAvatars)state.pixAvatars={};for(const name of Object.keys(state.avatarSnap||{})){const u=snapUrl(name);if(!u)continue;const e=state.pixAvatars[name]||(state.pixAvatars[name]={img:'',message:'',music:null,status:'',story:{count:0,unread:false}});e.img=u}}/* 有快照就一律用快照（不再被遊戲即時畫的頭像蓋掉，否則大頭會在快照與即時圖之間跳來跳去） */
    try{const m=JSON.parse(localStorage.getItem('v5AvSnapMap')||'null');if(m&&typeof m==='object'&&!state.avatarSnap){state.avatarSnap=m;applySnapshots()}}catch(err){}/* 上次的快照版本清單：一進站就能用快照圖，不用等網路 */
    /* ---------- 限時動態播放器：首頁點頭像上的氣泡直接看（原本靠隱藏的 2D 元宇宙播放，那個視窗停用後就點不開了） ---------- */
    let sty=null;
    const storySeenSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('pixel-story-seen')||'[]'))}catch(e){return new Set()}};
    const storyList=()=>(state.stories||[]).filter(x=>x.name===sty.name&&(!x.expiresAt||x.expiresAt>Date.now()));
    function storyOpen(name){
      const list=(state.stories||[]).filter(x=>x.name===name&&(!x.expiresAt||x.expiresAt>Date.now()));
      if(!list.length){toast('這則限時動態已經下架了');return}
      storyClose();
      const seen=storySeenSet(),el=document.createElement('div');el.id='storyView';el.className='sty';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',name+' 的限時動態');
      el.innerHTML='<div class="sty-box"><div class="sty-prog"></div><div class="sty-top"><b>'+esc(name)+'</b><button type="button" data-sty="mute" hidden>開聲音</button><button type="button" data-sty="close" aria-label="關閉">✕</button></div><div class="sty-media"></div><button type="button" class="sty-nav is-prev" data-sty="prev" aria-label="上一則">‹</button><button type="button" class="sty-nav is-next" data-sty="next" aria-label="下一則">›</button><div class="sty-comments"></div><form class="sty-bar"><button type="button" data-sty="like">❤ <span>0</span></button><input type="text" maxlength="80" placeholder="留言給對方…" aria-label="留言" autocomplete="off"><button type="submit">送出</button></form></div>';
      document.body.appendChild(el);
      sty={el,name,id:(list.find(x=>!seen.has(x.id))||list[0]).id,elapsed:0,paused:false,ready:false,muted:true,last:Date.now(),timer:setInterval(storyTick,100)};
      el.addEventListener('click',e=>{
        if(e.target===el){storyClose();return}
        /* 點畫面：左半 −5 秒、右半 +5 秒、中間暫停／播放；最左右兩側不動作（那裡是換上下一則的箭頭） */
        const box=e.target.closest('.sty-media');
        if(box){const r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;if(sty.paused)storyToggle();else if(x<.13||x>.87)return;else if(x<.38)storySkip(-5);else if(x>.62)storySkip(5);else storyToggle();return}
        const act=e.target.closest('[data-sty]')?.dataset.sty;if(!act)return;
        if(act==='close')storyClose();else if(act==='prev'){if(storyHas(-1))storyStep(-1)}else if(act==='next'){if(storyHas(1))storyStep(1)}
        else if(act==='mute'){sty.muted=!sty.muted;const v=el.querySelector('video');if(v)v.muted=sty.muted;e.target.textContent=sty.muted?'開聲音':'靜音'}
        else if(act==='like')storySend('pixelOfficeStoryReact',{});
      });
      el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const input=el.querySelector('input'),body=input.value.trim();if(!body)return;input.value='';storySend('pixelOfficeStoryComment',{text:body}).then(ok=>{if(!ok)input.value=body})});
      /* 上方進度條：按住拖拉調整進度；點到別則的那一格就切過去 */
      const prog=el.querySelector('.sty-prog'),drag=e=>{const seg=[...prog.children].find(i=>i.dataset.id===sty.id);if(!seg)return;const r=seg.getBoundingClientRect();storySeek(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*storyDuration())};
      prog.addEventListener('pointerdown',e=>{const hit=e.target.closest('i');if(hit&&hit.dataset.id!==sty.id){sty.id=hit.dataset.id;storyShow();return}sty.seeking=true;prog.setPointerCapture(e.pointerId);drag(e)});
      prog.addEventListener('pointermove',e=>{if(sty&&sty.seeking)drag(e)});
      ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>prog.addEventListener(ev,()=>{if(sty&&sty.seeking){sty.seeking=false;sty.last=Date.now()}}));
      storyShow();
    }
    /* 看過的圖片／影片整個元素留著，再點同一則不用重新載入（最多留 12 則） */
    const storyCache=new Map();
    function storyMedia(item){
      let m=storyCache.get(item.id);
      if(m&&!m.dataset.failed){storyCache.delete(item.id);storyCache.set(item.id,m);return m}
      const isVid=item.mediaType==='video';m=document.createElement(isVid?'video':'img');
      const current=()=>sty&&sty.media===m,ready=()=>{m.dataset.ready='1';if(current()){sty.ready=true;sty.last=Date.now();m.parentNode&&m.parentNode.classList.remove('is-loading')}};
      if(isVid){m.playsInline=true;m.preload='auto';['loadeddata','canplay','playing','seeked'].forEach(ev=>m.addEventListener(ev,ready));m.addEventListener('waiting',()=>{if(current())m.parentNode.classList.add('is-loading')});m.addEventListener('ended',()=>{if(current()&&!sty.paused&&!sty.seeking)storyStep(1)})}else{m.alt='';m.onload=ready}
      m.onerror=()=>{m.dataset.failed='1';if(current()){const box=m.parentNode;box.classList.remove('is-loading');box.textContent='載入失敗'}};
      m.src=new URL(item.imageUrl,API).href;storyCache.set(item.id,m);
      if(storyCache.size>12){const old=storyCache.keys().next().value;storyCache.delete(old)}
      return m;
    }
    function storyDuration(){const v=sty.media;return v&&v.tagName==='VIDEO'?(v.duration&&isFinite(v.duration)?v.duration:30):6}
    function storySeek(t){const d=storyDuration(),v=sty.media;sty.elapsed=Math.max(0,Math.min(t,d-.05));if(v.tagName==='VIDEO')v.currentTime=sty.elapsed;sty.last=Date.now();storyProgress()}
    function storySkip(sec){storySeek((sty.media.tagName==='VIDEO'?sty.media.currentTime:sty.elapsed)+sec);const f=sty.el.querySelector('.sty-flash');if(!f)return;f.textContent=(sec>0?'+':'−')+Math.abs(sec)+' 秒';f.className='sty-flash '+(sec>0?'r':'l');f.hidden=false;clearTimeout(storySkip.t);storySkip.t=setTimeout(()=>{f.hidden=true},600)}
    function storyToggle(){sty.paused=!sty.paused;sty.last=Date.now();const v=sty.media;if(v.tagName==='VIDEO'){if(sty.paused)v.pause();else v.play().catch(()=>{})}sty.el.querySelector('.sty-media').classList.toggle('is-paused',sty.paused)}
    function storyHas(dir){const list=storyList(),i=list.findIndex(x=>x.id===sty.id)+dir;return i>=0&&i<list.length}
    function storyProgress(){
      const ratio=sty.elapsed/storyDuration();let past=true;
      sty.el.querySelectorAll('.sty-prog i').forEach(seg=>{const cur=seg.dataset.id===sty.id;if(cur)past=false;seg.firstChild.style.width=(cur?Math.min(1,ratio)*100:past?100:0)+'%'});
    }
    function storyShow(){
      const list=storyList(),item=list.find(x=>x.id===sty.id);if(!item){storyClose();return}
      if(sty.media&&sty.media.pause)sty.media.pause();
      const isVid=item.mediaType==='video',box=sty.el.querySelector('.sty-media'),media=storyMedia(item),flash=document.createElement('span');
      sty.media=media;sty.elapsed=0;sty.paused=false;sty.seeking=false;sty.ready=media.dataset.ready==='1';sty.last=Date.now();
      flash.className='sty-flash';flash.hidden=true;
      box.className='sty-media'+(sty.ready?'':' is-loading');box.replaceChildren(media,flash);
      if(isVid){media.muted=sty.muted;if(media.currentTime)media.currentTime=0;media.play().catch(()=>{})}
      {const next=list[list.findIndex(x=>x.id===item.id)+1];if(next)storyMedia(next)}
      sty.el.querySelector('[data-sty="prev"]').hidden=!storyHas(-1);sty.el.querySelector('[data-sty="next"]').hidden=!storyHas(1);
      sty.el.querySelector('[data-sty="mute"]').hidden=!isVid;
      sty.el.querySelector('.sty-prog').innerHTML=list.map(x=>'<i data-id="'+esc(x.id)+'"><b></b></i>').join('');
      storyRefresh();
      const seen=storySeenSet();seen.add(item.id);try{localStorage.setItem('pixel-story-seen',JSON.stringify([...seen].slice(-200)))}catch(e){}
      api('pixelOfficeStoryView',{id:item.id},{quiet:true}).catch(()=>{});
    }
    function storyRefresh(){
      const item=storyList().find(x=>x.id===sty.id);if(!item)return;
      const me=String(session().user||String(session().account||'').split('@')[0]),likes=item.likes||[],like=sty.el.querySelector('[data-sty="like"]');
      like.classList.toggle('on',likes.includes(me));like.title=likes.length?'按讚：'+likes.join('、'):'按讚';like.querySelector('span').textContent=likes.length;
      sty.el.querySelector('.sty-comments').innerHTML=(item.comments||[]).map(c=>'<p><strong>'+esc(c.name)+'</strong> '+esc(c.text)+'</p>').join('');
    }
    async function storySend(action,payload){
      try{const data=await api(action,{id:sty.id,...payload},{quiet:true});if(Array.isArray(data.stories))state.stories=data.stories;if(sty)storyRefresh();return true}
      catch(err){toast(err.message||'送出失敗',true);return false}
    }
    function storyTick(){
      if(!sty)return;const now=Date.now(),dt=(now-sty.last)/1000;sty.last=now;
      const v=sty.media,isVid=v&&v.tagName==='VIDEO',typing=document.activeElement===sty.el.querySelector('input');
      if(sty.seeking)return;
      if(isVid)sty.elapsed=v.currentTime;else if(sty.ready&&!sty.paused&&!typing)sty.elapsed+=dt;
      storyProgress();
      if(!isVid&&sty.elapsed>=6)storyStep(1);
    }
    function storyStep(dir){const list=storyList(),i=list.findIndex(x=>x.id===sty.id)+dir;if(i>=list.length){storyClose();return}sty.id=list[Math.max(0,i)].id;storyShow()}
    function storyClose(){
      if(!sty)return;clearInterval(sty.timer);if(sty.media&&sty.media.pause)sty.media.pause();sty.el.remove();const name=sty.name;sty=null;
      const seen=storySeenSet(),e=state.pixAvatars&&state.pixAvatars[name];if(e&&e.story){e.story.unread=(state.stories||[]).some(x=>x.name===name&&!seen.has(x.id));renderTeam()}
    }
    /* 滑鼠移到（或手指碰到）頭像上的限動圖示就先開始載，點開時比較不用等 */
    ['pointerover','pointerdown'].forEach(ev=>document.addEventListener(ev,e=>{const b=e.target.closest?.('.story-badge[data-story]');if(!b)return;const list=(state.stories||[]).filter(x=>x.name===b.dataset.story&&(!x.expiresAt||x.expiresAt>Date.now()));if(!list.length)return;const seen=storySeenSet();storyMedia(list.find(x=>!seen.has(x.id))||list[0])},{passive:true}));
    document.addEventListener('keydown',e=>{
      if(sty){if(e.key==='Escape')storyClose();else if(e.target.tagName!=='INPUT'&&e.key==='ArrowRight'){if(storyHas(1))storyStep(1)}else if(e.target.tagName!=='INPUT'&&e.key==='ArrowLeft'){if(storyHas(-1))storyStep(-1)}return}
      if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.story-badge[data-story]')){e.preventDefault();storyOpen(e.target.dataset.story)}
    });
    function mergeOfficeIntoAvatars(data){
      try{
        state.pixAvatars=state.pixAvatars||{};let seen=new Set();try{seen=new Set(JSON.parse(localStorage.getItem('pixel-story-seen')||'[]'))}catch(e){}
        const now=Date.now(),st=(data.stories||[]).filter(x=>x&&(!x.expiresAt||x.expiresAt>now));
        (data.people||[]).forEach(p=>{
          const e=state.pixAvatars[p.name]||(state.pixAvatars[p.name]={img:'',message:'',music:null,status:'',story:{count:0,unread:false}}),mine=st.filter(x=>x.name===p.name);
          e.message=p.message||'';e.music=p.music&&p.music.url?{url:p.music.url,title:p.music.title||''}:null;e.status=p.status||'';
          e.story={count:mine.length,unread:mine.some(x=>!seen.has(x.id))};
        });
        state.stories=st;
        applySnapshots();
      }catch(err){}
    }
    async function loadOffice(){
      if(!session().token)return;
      try{
        const data=await api('pixelOfficeState');state.officeLoaded=true;
        if(data&&data.ok){const snapBefore=JSON.stringify(state.avatarSnap||{});state.avatarSnap=data.avatars||state.avatarSnap||{};try{localStorage.setItem('v5AvSnapMap',JSON.stringify(state.avatarSnap))}catch(err){}if(JSON.stringify(state.avatarSnap)!==snapBefore){try{renderLogin()}catch(err){}/* 個人形象快照到了：側邊欄頭像跟著換 */try{applySnapshots();if(state.loaded){if(state.view==='detail'){if(!state.editing)keepScroll(refreshView)}else if(state.view==='board'||state.view==='projects'){if(bgBusy())state.dirty=true;else keepScroll(refreshView)}}}catch(err){}/* 卡牌比快照清單先畫好時，清單到了要重畫，頭像才不會停在字首 */}const oj=JSON.stringify([data.people,data.levels]);if(oj===state.officeJson&&state.officeLoaded2)return;state.officeJson=oj;state.officeLoaded2=true;state.people=Object.fromEntries((data.people||[]).map(p=>[p.name,p]));mergeOfficeIntoAvatars(data);if(data.levels&&data.levels.ok)state.levelConfig=data.levels;renderTeam()}
      }catch(err){console.warn('像素辦公室狀態讀取失敗',err);if(!state.officeLoaded){state.officeLoaded=true;renderTeam()}}
    }

    /* 往下滾動時，客戶別下拉列固定在畫面上方 */
    (()=>{const slot=$('promptSlot'),bar=$('prompt'),band=$('stickBand');function stick(){if(document.body.classList.contains('no-hero')){band.classList.remove('show');bar.classList.remove('is-stuck');slot.style.height='';return}const stuck=bar.classList.contains('is-stuck'),top=slot.getBoundingClientRect().top;if(!stuck&&top<12){slot.style.height=bar.offsetHeight+'px';bar.classList.add('is-stuck')}else if(stuck&&top>=12){bar.classList.remove('is-stuck');slot.style.height=''}if(bar.classList.contains('is-stuck')){const r=slot.getBoundingClientRect();bar.style.left=r.left+'px';bar.style.width=r.width+'px'}else{bar.style.left='';bar.style.width=''}band.classList.toggle('show',bar.classList.contains('is-stuck'))}window.addEventListener('scroll',stick,{passive:true});window.addEventListener('resize',stick)})();
    /* 往下滾動收合設計師頭像，往上滾動再展開 */
    (()=>{let last=window.scrollY,lock=0,up=0;/* 往上滑要累積距離才算（慢慢滑每次事件只動幾 px，單次比較永遠不夠），回到頂端附近一定展開；鎖定期間也要更新位置，不然解鎖後第一次比較會失準 */window.addEventListener('scroll',()=>{const y=window.scrollY;if(state.view!=='board'){last=y;up=0;return}const team=$('team');if(!team){last=y;return}const d=y-last;last=y;if(Date.now()<lock){up=0;return}if(d>0)up=0;else up-=d;const col=team.classList.contains('is-collapsed');if(!col&&d>6&&y>60){team.classList.add('is-collapsed');lock=Date.now()+450;up=0}else if(col&&(up>24||y<=60)){team.classList.remove('is-collapsed');lock=Date.now()+450;up=0}},{passive:true})})();
    /* 登入資料被其他分頁／舊網站清掉時（沒有明確登出），從備份還原 */
    try{if(!session().token&&localStorage.getItem('designRequestEditorLoggedOut')!=='1'&&sessionStorage.getItem('designRequestEditorLoggedOut')!=='1'){const bk=JSON.parse(localStorage.getItem('v5SessionBackup')||'null');if(bk&&bk.designRequestEditorToken)for(const [k,v] of Object.entries(bk)){if(v){localStorage.setItem(k,v);sessionStorage.setItem(k,v)}}}}catch(err){}
    bindTeam();renderLogin();
    if(session().token){afterLogin()}else{state.loaded=true;show('login')}
    /* 即時推送：後端（Durable Object）用 WebSocket 通知「人物狀態／對話框／音樂／限時動態有變」，收到就馬上重讀。
       連線正常時備援輪詢拉長到 5 分鐘；斷線（或瀏覽器不支援）就維持每 60 秒。 */
    let officeTick=0;
    /* 夜間減量時段（台北 20:00～隔天 08:00）：後端免費額度每天 08:00 重置，這段時間降低背景輪詢頻率 */
    const quietHours=()=>{const h=new Date(Date.now()+8*3600000).getUTCHours();return h>=20||h<8};
    setInterval(()=>{if(document.hidden)return;officeTick+=1;if(quietHours()?officeTick%5===0:(!state.pushOk||officeTick%5===0))loadOffice()},60000);
    /* 全員重整：管理者按下後伺服器記一個「版本號」。每台瀏覽器記住自己已更新到哪一版；
       連上線／切回分頁／收到推送時比對，落後就更新。正在填表、寫信、上傳、輸入中的人先不打斷，改顯示提示條，空下來自動更新。 */
    const relGet=()=>{try{return Number(localStorage.getItem('appReleaseSeen'))||0}catch(e){return 0}};
    const relSet=v=>{try{localStorage.setItem('appReleaseSeen',String(v))}catch(e){}};
    let relPending=0,relTimer=0;
    function relBusy(){return state.view==='form'||state.view==='mail'||state.view==='thread'||state.editing||Boolean(state.drag)||Date.now()-lastInputAt<20000||Boolean(document.querySelector('.ai-modal:not([hidden]),.cell-pop:not([hidden]),.rc-pick'))||Boolean(nas.timer||nas.backing)}
    function forceReloadNow(rel){
      relSet(rel||relPending);
      try{const u=new URL(location.href);u.searchParams.set('_r',Date.now());location.replace(u.toString())}catch(e){location.reload()}
    }
    function relBanner(show){
      let el=document.getElementById('relBanner');
      if(!show){el?.remove();return}
      if(!el){el=document.createElement('div');el.id='relBanner';el.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;background:#17211d;color:#fff;padding:10px 16px;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.35);font-size:14px;font-weight:700;display:flex;gap:12px;align-items:center';el.innerHTML='<span>系統有新版本，你填完後會自動更新</span><button type="button" style="border:0;border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;background:#4a9f4d;color:#fff;cursor:pointer">立即更新</button>';el.querySelector('button').onclick=()=>forceReloadNow();document.body.appendChild(el)}
    }
    function relCheck(rel){
      if(!rel||rel<=relGet())return;
      relPending=rel;
      if(!relBusy()){relBanner(false);try{toast('系統已更新，正在重新整理…')}catch(e){}setTimeout(()=>forceReloadNow(),900);return}
      relBanner(true);clearTimeout(relTimer);relTimer=setTimeout(()=>relCheck(relPending),10000);
    }
    async function relPoll(){try{const r=await api('releaseInfo');const cur=relGet();if(!cur){relSet(r.release||0);return}relCheck(r.release)}catch(e){}}
    setTimeout(relPoll,2500);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)relPoll()});
    setInterval(()=>{if(!document.hidden)relPoll()},300000);
    (function pixelPush(){
      if(!('WebSocket' in window))return;
      let ws=null,pingT=0,retry=0;
      document.addEventListener('machi:logout',()=>{if(ws)ws.close();clearInterval(pingT)});
      const url=API.replace(/^http/i,'ws').replace(/\/api\/?$/,'')+'/ws';
      function connect(){
        if(!session().token||ws&&ws.readyState<=1)return;
        try{ws=new WebSocket(url)}catch(err){return}
        ws.onopen=()=>{retry=0;state.pushOk=true;clearInterval(pingT);pingT=setInterval(()=>{try{if(ws.readyState===1)ws.send('ping')}catch(err){}},25000);/* 斷線期間漏掉的更新（例如分頁在背景、電腦睡眠）重連後馬上補抓；分頁在背景也持續 ping，避免連線被閒置斷掉 */loadDatabase(true,true)};
        ws.onmessage=e=>{let m=null;try{m=JSON.parse(e.data)}catch(err){return}if(m&&m.type==='reload'){relCheck(Number(m.rel)||0);return}if(m&&m.type==='db'){if((Number(m.rev)||0)>(state.dbRev||0))loadDatabase(true,true);return}if(m&&m.type==='pixel'&&m.v!==state.pushV){state.pushV=m.v;loadOffice()}};
        ws.onclose=()=>{state.pushOk=false;clearInterval(pingT);setTimeout(connect,Math.min(30000,1000*Math.pow(2,retry++)))};
        ws.onerror=()=>{try{ws.close()}catch(err){}};
      }
      connect();
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!ws||ws.readyState>1)connect();else loadOffice()}});
    })();
    /* 背景刷新同舊網站：每 6 秒問一次（內容沒變走 304、沒有新版本就不動畫面）；打字、開著視窗／選單、編輯中、分頁在背景時暫停重畫 */
    let dbTick=0,lastInputAt=0;['keydown','input','compositionupdate'].forEach(ev=>document.addEventListener(ev,()=>{lastInputAt=Date.now()},true));
    let lastScrollAt=0;window.addEventListener('scroll',()=>{lastScrollAt=Date.now()},{passive:true,capture:true});
    /* 背景重畫（同步到新資料）會整區換掉卡牌，先記住整頁與各欄的捲動位置，重畫完再還原，避免看到一半被拉回頂端 */
    function keepScroll(fn){const y=window.scrollY,inner=[...document.querySelectorAll('#stage .cards,#stage .list-wrap,#stage .table-wrap')].map(el=>[el,el.scrollTop,el.scrollLeft]);fn();const back=()=>{if(Math.abs(window.scrollY-y)>1)window.scrollTo(0,y);inner.forEach(([el,t,l])=>{if(document.contains(el)){el.scrollTop=t;el.scrollLeft=l}})};back();requestAnimationFrame(()=>{back();requestAnimationFrame(back)})}
    function bgBusy(){return document.hidden||Date.now()-lastInputAt<1500||Date.now()-lastScrollAt<1200||Boolean(document.querySelector('.ai-modal:not([hidden]),.cell-pop:not([hidden]),.filter-pop,.rc-pick'))||state.editing||Boolean(state.drag)||Boolean(state.colDrag)||(state.view!=='board'&&state.view!=='projects')}
    setInterval(()=>{if(document.hidden)return;if(state.dirty&&!bgBusy()){state.dirty=false;keepScroll(()=>{if(state.view==='board')renderBoard();else if(state.view==='projects')renderProjects()});renderTeam()}dbTick=(dbTick+1)%15;if(quietHours()?((state.pushOk?dbTick===0:dbTick%5===0)):(!state.pushOk||dbTick%3===0))loadDatabase(true)},8000);
    document.addEventListener('change',e=>{const sel=e.target.closest&&e.target.closest('[data-dr-assign]');if(!sel||!state.mail)return;const d=state.mail.drafts[state.mail.index];if(!d||!d.dr)return;(d.dr.assign||(d.dr.assign={}))[sel.dataset.drAssign]=sel.value;d.dr.clsOk=false;const st=$('drClsState');if(st)st.textContent='選好後按「分類確認」；沒按也會依目前的選擇歸類。';const bt=document.querySelector('[data-mail="dr-cls-ok"]');if(bt){bt.textContent='分類確認';bt.classList.add('primary')}});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){loadOffice();renderLogin();pullFilters();loadDatabase(true,true)}});
    /* 分頁在背景時瀏覽器會把計時器與連線降速甚至暫停，系統通知（修改需求、新案、回信）可能晚好幾小時才跳；已開啟系統通知時，背景每分鐘輕量問一次版本號（沒變就不下載）。 */
    setInterval(()=>{try{if(document.hidden&&state.loaded&&loggedIn()&&bnOn())loadDatabase(true)}catch(err){}},60000);
    setTimeout(()=>pullFilters(true),600);
    {const o=renderProjects;renderProjects=function(){keepBoardScroll(o,this,arguments);try{applyHl()}catch(e){}try{restoreOpenCards()}catch(e){}scheduleEqualize()}}
    {const o=renderBoard;renderBoard=function(){keepBoardScroll(o,this,arguments);try{restoreOpenCards()}catch(e){}scheduleEqualize()}}
    /* 隱藏的像素辦公室小視窗：把每個人的造型頭像（帽子、眼鏡、耳機）、對話與分享的音樂傳回來，顯示在上方頭像框 */
    window.addEventListener('message',e=>{if(!session().token||e.origin!==location.origin||!e.data||e.data.type!=='pixelOfficeAvatars'||!e.data.list)return;const snapOf=k=>Boolean(state.avatarSnap&&state.avatarSnap[k]),j=JSON.stringify(Object.fromEntries(Object.entries(e.data.list).map(([k,v])=>[k,snapOf(k)?{...v,img:''}:v])));if(j===state.pixAvatarsJson)return;const ik=Object.entries(e.data.list).map(([k,v])=>snapOf(k)?'snap':(v.img||'').length+':'+(v.img||'').slice(-24)).join('|'),imgChanged=ik!==state.pixImgKey;state.pixImgKey=ik;state.pixAvatarsJson=j;state.pixAvatars=e.data.list;applySnapshots();try{const o={};Object.keys(e.data.list).forEach(k=>{const v=e.data.list[k];if(v&&/^data:image\/png/.test(v.img||''))o[k]=v.img});localStorage.setItem('v5PixAvCache',JSON.stringify(o))}catch(err){}if(!document.querySelector('.member.is-open'))renderTeam();if(imgChanged){try{renderLogin()}catch(err){}try{if(state.view==='settings'&&ownDesignerName())renderSettings()}catch(err){}if(state.view==='board'||state.view==='projects'){if(typeof bgBusy==='function'&&bgBusy())state.dirty=true;else keepScroll(refreshView)}}});
    window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.type==='pixelOfficeStoryClosed'){const br=document.getElementById('avatarBridge');if(br)br.style.cssText='position:fixed;width:320px;height:120px;right:0;bottom:0;border:0;opacity:.01;pointer-events:none;z-index:-1'}});
    window.addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.type!=='pixelOfficeMusicState')return;state.musicNow=String(e.data.playing||'');state.musicLoading=String(e.data.loading||'');clearTimeout(state.musicWarn);if(state.musicLoading)state.musicWarn=setTimeout(()=>{if(state.musicLoading&&!state.musicNow)toast('瀏覽器擋住了自動播放，請再點一次音樂框')},3500);document.querySelectorAll('.member-music').forEach(b=>{const on=b.dataset.music===state.musicNow,ld=b.dataset.music===state.musicLoading;b.classList.toggle('is-playing',on);const ic=b.querySelector('.mm-ic');if(ic)ic.innerHTML=musicIcon(on,ld)})});
    window.addEventListener('load',()=>setTimeout(ensureArchive,200));/* 等級資料很小，進站就先讀，不等到滑過頭像才開始 */
    const AVATAR_BRIDGE_PAUSED=true;/* 頭像快照暫停掃描：首頁頭像依目前狀態用預設，不再載入隱藏的 2D 頭像橋接 iframe（要恢復就改成 false） */
    window.addEventListener('load',()=>setTimeout(function mk(){if(AVATAR_BRIDGE_PAUSED)return;if(document.getElementById('avatarBridge'))return;if(document.getElementById('uniLoading')){setTimeout(mk,800);return}/* 正在進入多元宇宙時先不開這個隱藏的第二份像素辦公室，免得跟主畫面搶頻寬 */const f=document.createElement('iframe');f.id='avatarBridge';f.title='設計師頭像';f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;width:320px;height:120px;right:0;bottom:0;border:0;opacity:.01;pointer-events:none;z-index:-1';f.src='archive/EMC-ART-Pixel-Office-2D/dist/?avatars=1&v=33&t='+Math.floor(Date.now()/300000)+'';document.body.appendChild(f)},300));
    /* ---------- 全站導覽（新手指引）：聚光燈逐步介紹左側選單與常用功能；只介紹「目前看得到」的項目 ---------- */
    const siteTour=(()=>{
      const STEPS=[
        Date.now()>=Date.parse('2027-01-01T00:00:00+08:00')?{id:'form',sel:'#promptSlot',t:'填需求改到管理系統',d:'按「開始填寫」會開啟管理系統。首頁下方仍可以看設計師、案量與最新公告。'}:{id:'form',sel:'#promptSlot',t:'從這裡開始填需求',d:'選客戶別，按「開始填寫」就能新增設計需求。首頁下方可以看設計師、案量與最新公告。'},
        {id:'board',sel:'[data-nav="board"]',t:'首頁',d:'隨時按這裡回到首頁：填需求、看設計師頭像與目前案量。'},
        {id:'projects',sel:'[data-nav="projects"]',t:'專案',d:'所有案件的清單與看板，可以搜尋、篩選，點進案件看詳細內容、修改紀錄與信件。'},
        {id:'links',sel:'[data-ext="links"]',t:'短網址',d:'把很長的網址縮短，方便分享給客戶或同事。'},
        {id:'calendar',sel:'[data-ext="calendar"]',t:'設計部行事曆',d:'看設計師的會議、請假、出差與值日生。'},
        {id:'wall',sel:'[data-ext="wall"]',t:'作品牆',d:'瀏覽設計部完成的作品。'},
        {id:'notes',sel:'[data-ext="notes"]',t:'記事本',d:'設計部的共用資源與筆記。'},
        {id:'assign',sel:'[data-ext="assign"]',t:'專案分配',d:'看每個客戶別由哪位設計師負責。'},
        {id:'owner',sel:'[data-ext="owner"]',t:'您的案件進度',d:'追蹤自己的案件進度，並在這裡確認過稿。'},
        {id:'outfit',sel:'[data-ext="outfit"]',t:'建立角色',d:'用 AI 做出自己的像素分身，出現在多元宇宙的辦公室，也能選座位、看平台幣。'},
        {id:'dashboard',sel:'[data-ext="dashboard"]',t:'設計儀表板',d:'設計部的案量與工作負載統計。'},
        {id:'lunch',sel:'[data-ext="lunch"]',t:'午餐地圖',d:'凱曜午餐探險隊：不知道吃什麼就來這裡。'},
        {id:'issues',sel:'[data-ext="issues"]',t:'問題回報',d:'系統有問題或想要的功能，都可以在這裡告訴我們。'},
        {id:'theme',sel:'#themeBtn',t:'深色／淺色',d:'切換整個網站的深淺模式，小遊戲也會跟著變。'},
        {id:'account',sel:'#railLogin',t:'帳號選單',d:'點頭像可以進個人設定（也能關掉小幫手）、串接 Gmail，或再次開啟這個導覽。'},
        {id:'helper',sel:'#asHelper .as-fab',t:'有問題就問小幫手',d:'右下角的小幫手可以查案量、找案件、問系統怎麼用。'}
      ];
      const KEY=()=>{const s=session();return 'siteTourSeenV1:'+String(s.account||s.user||s.name||'guest')};
      const markSeen=()=>{try{localStorage.setItem(KEY(),'1')}catch(e){}};
      const seen=()=>{try{return localStorage.getItem(KEY())==='1'}catch(e){return true}};
      const visible=el=>{if(!el)return false;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return r.width>4&&r.height>4&&cs.display!=='none'&&cs.visibility!=='hidden'};
      let list=[],idx=0,root=null,hole=null,card=null,single=false;
      const teardown=()=>{if(root){root.remove();root=null}document.removeEventListener('keydown',onKey,true);removeEventListener('resize',place);removeEventListener('scroll',place,true);document.getElementById('tourOffer')?.remove()};
      const close=()=>{if(!single)markSeen();teardown()};
      function onKey(e){if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowRight'||e.key==='Enter'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}}
      function go(d){const n=idx+d;if(n<0)return;if(n>=list.length){close();return}idx=n;render()}
      function place(){
        if(!root)return;const st=list[idx],el=document.querySelector(st.sel);if(!visible(el)){return}
        const r=el.getBoundingClientRect(),pad=6,vw=innerWidth,vh=innerHeight;
        hole.style.cssText='left:'+(r.left-pad)+'px;top:'+(r.top-pad)+'px;width:'+(r.width+pad*2)+'px;height:'+(r.height+pad*2)+'px';
        const cw=Math.min(320,vw-24),ch=card.offsetHeight||170;let left,top;
        if(vw<=720){left=(vw-cw)/2;top=r.top>vh/2?Math.max(12,r.top-ch-18):Math.min(vh-ch-12,r.bottom+18)}
        else if(r.left+r.width/2<vw*0.35){left=Math.min(vw-cw-12,r.right+pad+16);top=r.top+r.height/2-ch/2}
        else{left=r.left+r.width/2-cw/2;top=r.top>vh/2?r.top-ch-18:r.bottom+18}
        card.style.width=cw+'px';card.style.left=Math.max(12,Math.min(vw-cw-12,left))+'px';card.style.top=Math.max(12,Math.min(vh-ch-12,top))+'px';
      }
      function render(){
        const st=list[idx],el=document.querySelector(st.sel);
        if(!visible(el)){go(1);return}
        el.scrollIntoView({block:'center',inline:'nearest'});
        const last=idx===list.length-1;
        card.innerHTML='<div class="tour-step">'+(idx+1)+' / '+list.length+'</div><h4>'+esc(st.t)+'</h4><p>'+esc(st.d)+'</p><div class="tour-btns"><button type="button" data-tour="skip" class="tour-skip">'+(last?'':'跳過')+'</button><span>'+(idx>0?'<button type="button" data-tour="prev">上一步</button>':'')+'<button type="button" data-tour="next" class="tour-next">'+(last?(single?'知道了':'完成'):'下一步')+'</button></span></div>';
        requestAnimationFrame(()=>{place();setTimeout(place,260)});
      }
      function start(only){
        teardown();single=Boolean(only);
        list=STEPS.filter(x=>(!only||x.id===only)&&visible(document.querySelector(x.sel)));
        if(!list.length)return false;
        idx=0;root=document.createElement('div');root.className='tour-root';root.setAttribute('role','dialog');root.setAttribute('aria-label','全站導覽');
        root.innerHTML='<div class="tour-block"></div><div class="tour-hole"></div><div class="tour-card" tabindex="-1"></div>';
        document.body.appendChild(root);hole=root.querySelector('.tour-hole');card=root.querySelector('.tour-card');
        root.addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(b){const a=b.dataset.tour;if(a==='next')go(1);else if(a==='prev')go(-1);else close();return}if(e.target.classList.contains('tour-block'))close()});
        document.addEventListener('keydown',onKey,true);addEventListener('resize',place);addEventListener('scroll',place,true);
        render();return true;
      }
      /* 第一次登入：先問一聲，不強迫；按「不用了」或看完都不再打擾（localStorage，依帳號） */
      function offer(){
        if(seen()||document.getElementById('tourOffer')||root)return;
        const o=document.createElement('div');o.id='tourOffer';o.className='tour-offer';
        o.innerHTML='<b>第一次來嗎？</b><span>花 1 分鐘看看全站有什麼。</span><button type="button" data-o="go" class="tour-next">開始導覽</button><button type="button" data-o="no">不用了</button>';
        o.addEventListener('click',e=>{const a=e.target.closest('[data-o]')?.dataset.o;if(!a)return;if(a==='go'){o.remove();start()}else{markSeen();o.remove()}});
        document.body.appendChild(o);
      }
      let tries=0;
      (function wait(){if(++tries>40)return;if(!loggedIn()||document.getElementById('uniLoading')||state.view!=='board'){setTimeout(wait,1500);return}setTimeout(offer,1500)})();
      try{if(/[?&]tour=1/.test(location.search))addEventListener('load',()=>setTimeout(start,1800))}catch(e){}
      /* 小幫手「前往」按鈕：直接開啟頁面，不給網址 */
      const GO={universe:{t:'多元宇宙'},projects:{t:'專案',sel:'[data-nav="projects"]'},links:{t:'短網址',sel:'[data-ext="links"]'},calendar:{t:'設計部行事曆',sel:'[data-ext="calendar"]'},wall:{t:'作品牆',sel:'[data-ext="wall"]'},notes:{t:'記事本',sel:'[data-ext="notes"]'},assign:{t:'專案分配',sel:'[data-ext="assign"]'},owner:{t:'您的案件進度',sel:'[data-ext="owner"]'},outfit:{t:'建立角色',sel:'[data-ext="outfit"]'},dashboard:{t:'設計儀表板',sel:'[data-ext="dashboard"]'},lunch:{t:'午餐地圖',sel:'[data-ext="lunch"]'},issues:{t:'問題回報',sel:'[data-ext="issues"]'},tut_qty:{t:'教學影片：分開填各項件數',href:'tutorial/item-qty.html'}};
      const goTo=id=>{if(id==='universe'){openUniverse();return true}if(GO[id]&&GO[id].href){window.open(GO[id].href,'_blank','noopener');return true}const g=GO[id],el=g&&g.sel&&document.querySelector(g.sel);if(!el||!visible(el))return false;el.click();return true};
      return {start,offer,goTo,goLabel:id=>GO[id]?GO[id].t:'',labelOf:id=>{const x=STEPS.find(y=>y.id===id);return x?x.t:''}};
    })();
    /* ---------- 小幫手 ---------- */
    /* 登入後固定在右下角的對話小幫手（第一期：每日招呼、案量查詢、案件追蹤、新功能公告、問答紀錄）。
       對話只留在頁面記憶體；問答紀錄與額度由後端存在 Durable Object，不寫進 JSON 快照。
       造型之後要換，只要改 .as-avatar 的背景圖（CSS 變數 --as-avatar-img），元件不用動。 */
    const asHelper=(()=>{
      const S={hasNew:false,fabShown:false,enter:false,canUsage:false,acct:'',open:false,min:false,msgs:[],busy:false,tired:false,ann:null,today:null,day:'',farewell:false,loadedFor:'',tix:null,tixNote:null};
      const tpDay=()=>{const p=taipeiParts();return `${p.year}-${p.month}-${p.day}`};
      const kAlert=()=>'assistantAlertV1:'+S.acct;
      const kGreet=()=>'assistantGreetedV1:'+S.acct,kClose=()=>'assistantClosedV1:'+S.acct;
      const lsGet=k=>{try{return localStorage.getItem(k)||''}catch(err){return ''}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(err){}};
      const mkFace=()=>'<span class="as-face"><img class="as-face-img" src="'+ASSISTANT_CHARACTER.img+'" alt="" draggable="false">'+(ASSISTANT_CHARACTER.still?'':'<i class="as-lid l"></i><i class="as-lid r"></i><i class="as-mouth"></i>')+'</span>';
      let FACE=mkFace();
      const SVG_X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      const SVG_SEND='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3-6.5L4 12z"/></svg>';
      function root(){
        let el=document.getElementById('asHelper');
        if(!el){el=document.createElement('div');el.id='asHelper';el.className='as-root';Object.entries(ASSISTANT_CHARACTER.vars||{}).forEach(([k,v])=>el.style.setProperty(k,v));document.body.appendChild(el);
          el.addEventListener('click',onClick);el.addEventListener('submit',onSubmit)}
        return el;
      }
      /* 今日截稿與急件的提醒文字；沒有就回傳 null */
      function urgentAlertText(){
        const t=S.today||{},due=Array.isArray(t.dueToday)?t.dueToday:[],urg=Array.isArray(t.urgent)?t.urgent:[];
        if(!due.length&&!urg.length)return null;
        const md=v=>String(v||'').replace(/^\d{4}[\/.-]0?(\d{1,2})[\/.-]0?(\d{1,2}).*$/,'$1/$2');
        const line=c=>'・'+caseNo(c.案件編號||'')+' '+(c.專案名稱||'未填專案名稱');
        const out=[];
        if(due.length)out.push('⏰ 今天截稿（'+due.length+' 案）：\n'+due.map(line).join('\n'));
        if(urg.length)out.push('🔥 急件（'+urg.length+' 案）：\n'+urg.map(c=>line(c)+'（'+md(c.開始日期)+'～'+md(c.結束日期)+(c.urgent2?'，急急件':'')+'）').join('\n'));
        return {text:out.join('\n\n'),sig:[...due,...urg].map(c=>c.案件編號).join(',')};
      }
      function greetText(){
        const hr=+taipeiParts().hour,hello=hr<11?'早安':hr<18?'午安':'晚安',name=session().name||session().user||'';
        const t=S.today||{},parts=[];
        if(t.pendingReply>0)parts.push(`${t.pendingReply} 案等你回信`);
        if(t.dueSoon>0)parts.push(`你設計的 ${t.dueSoon} 案 3 天內截稿`);
        if(t.dueSoonOwner>0)parts.push(`你提出的 ${t.dueSoonOwner} 案 3 天內交稿`);
        if(t.newToday>0)parts.push(`今天新進 ${t.newToday} 案`);
        return `${hello}，${name}！`+(parts.length?`今天有 ${parts.join('、')}。`:(urgentAlertText()?'有幾件今天要留意的事：':'今天目前沒有急著處理的事，可以喘口氣～'));
      }
      /* 小幫手回答裡的案件編號（8 位數字）變成可點的連結，點了直接跳到看板上的那張卡片 */
      function linkCases(h,role){return role==='assistant'?h.replace(/(^|[^\d])(\d{8})(?!\d)/g,(x,p,id)=>p+'<a href="#" class="as-case" data-as-case="'+id+'">'+id+'</a>'):h}
      function jumpToCase(id){
        S.open=false;render();
        state.detailId=id;state.editing=false;show('detail');
      }
      function msgHtml(m,i){
        const fb=m.role==='assistant'&&m.logId?(m.fb==null?`<span class="as-fb"><button type="button" data-as-fb="1" data-i="${i}">有幫助</button><button type="button" data-as-fb="0" data-i="${i}">沒幫助</button></span>`:`<span class="as-fb as-fb-done">${m.fb?'謝謝回饋':'收到，我會改進'}</span>`):'';
        const gd=m.role==='assistant'&&Array.isArray(m.guides)?m.guides.filter(g=>siteTour.labelOf(g)).slice(0,2).map(g=>`<button type="button" class="as-guide" data-as-guide="${esc(g)}">帶我去看：${esc(siteTour.labelOf(g))}</button>`).join(''):'';
        const gt=m.role==='assistant'&&Array.isArray(m.goto)?m.goto.filter(g=>siteTour.goLabel(g)).slice(0,2).map(g=>`<button type="button" class="as-guide as-go" data-as-go="${esc(g)}">前往：${esc(siteTour.goLabel(g))}</button>`).join(''):'';
        return `<div class="as-msg ${m.role==='user'?'as-me':'as-bot'}${m.fresh?' as-in':''}"><div class="as-bubble">${m.html?m.html:linkCases(esc(m.content).replace(/\n/g,'<br>'),m.role)}</div>${(gd||gt)?`<div class="as-guides">${gt}${gd}</div>`:''}${fb}</div>`;
      }
      /* 電量用完（今天額度用盡）時，頭像換成充電中的電池：外框、三格電量依序充滿、閃電跳動（動畫在 site.css 的 .as-batt） */
      const BATTERY='<span class="as-batt" role="img" aria-label="充電中"><svg viewBox="0 0 64 64" aria-hidden="true"><rect class="as-batt-cap" x="25" y="4" width="14" height="6" rx="2"/><rect class="as-batt-body" x="16" y="9" width="32" height="50" rx="7"/><rect class="as-batt-cell c1" x="21" y="43" width="22" height="11" rx="2.5"/><rect class="as-batt-cell c2" x="21" y="30" width="22" height="11" rx="2.5"/><rect class="as-batt-cell c3" x="21" y="17" width="22" height="11" rx="2.5"/><path class="as-batt-bolt" d="M35 20 25 36h7l-3 12 11-18h-7z"/></svg></span>';
      const faceHtml=()=>S.tired?BATTERY:FACE;
      /* 換成另一位角色（輪替或個人設定指定常駐） */
      function applyCharacter(next){
        const el=document.getElementById('asHelper');
        if(el)Object.keys(ASSISTANT_CHARACTER.vars||{}).forEach(k=>el.style.removeProperty(k));
        ASSISTANT_CHARACTER=next;FACE=mkFace();HELLO_INTRO=next.intro;hello.seen=false;
        if(el)Object.entries(next.vars||{}).forEach(([k,v])=>el.style.setProperty(k,v));
      }
      function applyPick(){
        const id=loggedIn()?assistantPick():'';if(!id||id===ASSISTANT_CHARACTER.id)return;
        hideHello(0);applyCharacter(ASSISTANT_CHARACTERS.find(c=>c.id===id));
      }
      /* 固定的小遊戲入口：帶上登入者的名字，遊戲的闖關榜才認得 */
      /* 午餐探險隊（map.emc-art.com）：帶登入資訊過去，和左側選單的「午餐地圖」同一種做法 */
      function lunchUrl(){let h='';try{const s0=session();h='#ds='+btoa(unescape(encodeURIComponent(JSON.stringify({t:s0.token,u:s0.user||s0.name})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(err){}return 'https://map.emc-art.com/'+h}
      function mergeUrl(){let n='';try{n=String(viewerPayload().name||'')}catch(err){}return 'office-merge/'+(n?'?me='+encodeURIComponent(n):'')}
      /* 小幫手視窗的「小遊戲」下拉選單：翻身記固定第一，其他依上線時間新到舊（新增小遊戲時照上線日插到翻身記後面）。
         和元宇宙小遊戲選單（pixel-plaza 的 EXP_GAMES）同一批遊戲；一樣開新分頁、帶 ?me= 登入者名字 */
      const AS_GAMES=[
        {k:'merge',t:'辦公室翻身記',u:'office-merge/'},/* 2026-11-28 */
        {k:'heads',t:'頭頭是道',u:'heads/'},/* 2026-12-17 */
        {k:'herd',t:'走春牧羊',u:'newyear/herd.html'},/* 2026-12-30 */
        /* 以下 2026-12-30 起先隱藏（網址照常能玩）；拿掉 off 就會再出現 */
        {k:'toss',t:'辦公室丟鼠大賽',u:'mouse-toss/',off:1},/* 2026-12-04 */
        {k:'fps',t:'椅戰到底',u:'fps/',off:1},/* 2026-11-15 */
        {k:'kart',t:'辦公椅甩尾王',u:'kart/',off:1},/* 2026-11-14 */
        {k:'duel',t:'辦公室對決',u:'duel/',off:1},/* 2026-11-13 */
        {k:'hoops',t:'廢紙投籃 3D',u:'hoops3d/',off:1},/* 2026-11-13 */
        {k:'deadline',t:'截稿倒數 2',u:'deadline/',off:1},/* 2026-11-13 */
        {k:'exp',t:'設計部遠征隊',u:'expedition/',off:1}/* 2026-11-13 */
      ];
      function gameUrl(g){if(g.k==='merge')return mergeUrl();let n='';try{n=String(viewerPayload().name||'')}catch(err){}return g.u+(n?'?me='+encodeURIComponent(n):'')}
      function gamesMenuHtml(){return `<div class="as-games${S.gamesOpen?' open':''}"><button type="button" class="as-merge as-games-btn" data-as="games" aria-haspopup="true" aria-expanded="${S.gamesOpen?'true':'false'}">小遊戲<i class="as-caret" aria-hidden="true"></i></button>${S.gamesOpen?`<div class="as-games-menu" role="menu">${AS_GAMES.filter(g=>!g.off).map(g=>`<a role="menuitem" class="as-game is-${g.k}" data-as-game="${g.k}" href="${esc(gameUrl(g))}" target="_blank" rel="noopener">${esc(g.t)}</a>`).join('')}</div>`:''}</div>`}
      /* ---------- 案件通知：設計師收到新需求／新修改、提出需求的專案或企劃收到設計師回覆（和左側「專案」紅點同一份判斷與已讀紀錄） ---------- */
      const noticeLine=x=>{const r=allRowsRaw().find(r=>idKey(r)===x.id)||{};return NT_LABEL[x.type]+'　'+x.id+' '+[r['客戶別'],r['專案名稱']].filter(Boolean).join('_')};
      function noticeHtml(items){
        if(!items.length)return '';
        const lines=items.slice(0,4).map(x=>`<button type="button" class="as-nt-row" data-as="nt-case" data-nt-key="${esc(x.key)}" data-nt-id="${esc(x.id)}">${esc(noticeLine(x))}</button>`).join('');
        return `<div class="as-ann as-nt"><b>${items.length} 則案件通知</b>${lines}${items.length>4?`<span>另有 ${items.length-4} 則</span>`:''}<div class="as-ann-acts"><button type="button" class="as-btn primary" data-as="nt-go">去看看</button><button type="button" class="as-btn" data-as="nt-ok">知道了</button></div></div>`;
      }
      function goNotice(){S.open=false;render();document.querySelector('[data-nav="projects"]')?.click()}
      function markOneSeen(key){try{const sn=seenSet();sn.add(key);localStorage.setItem(seenKey(),JSON.stringify([...sn].slice(-400)))}catch(e){}updateProjBadge()}
      /* 有新通知時：重畫紅點數字，視窗沒開就彈出氣泡。回傳 false 代表小幫手關閉了，交回原本的右上角提示 */
      window.__asNotice=fresh=>{
        if(!loggedIn()||!assistantOn())return false;
        render();
        if(fresh.length&&!S.open)presentHello({tag:NT_LABEL[fresh[0].type],text:noticeLine(fresh[0])+(fresh.length>1?'　另有 '+(fresh.length-1)+' 則':''),act:'notice'},14000);
        return true;
      };
      function render(){
        if(!loggedIn()||!assistantOn()){const el=document.getElementById('asHelper');if(el)el.remove();const h=document.getElementById('asHello');if(h)h.remove();S.fabShown=false;return}
        applyPick();
        const el=root(),nt=unseenItems(),count=nt.length+((S.tix&&S.tix.n)||0),unread=Boolean(S.ann)&&!count;
        if(!S.open){
          const drop=S.fabShown?'':' as-drop';S.fabShown=true;
          el.innerHTML=`<button type="button" class="as-fab${drop}" data-as="open" aria-label="開啟${ASSISTANT_CHARACTER.name}" title="${ASSISTANT_CHARACTER.name}"><span class="as-avatar">${faceHtml()}</span>${count?`<i class="as-count" aria-label="${count} 則新通知">${count>9?'9+':count}</i>`:''}${unread?'<i class="as-dot" aria-label="有新公告"></i>':''}${S.hasNew&&!S.tired?'<i class="as-new" aria-label="有新內容">NEW</i>':''}</button>`;
          return;
        }
        S.fabShown=false;const enter=S.enter?' as-enter':'';S.enter=false;
        const chips=!S.tired&&!S.farewell&&!S.msgs.some(m=>m.role==='user')?`<div class="as-chips">${['這個月接了幾案','今天要做哪些事','多元宇宙是什麼'].map(t=>`<button type="button" class="as-chip" data-as-chip="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:'';
        const annHtml=S.ann?`<div class="as-ann"><b>新功能公告</b><span>${esc(S.ann.title||S.ann.version)}</span><div class="as-ann-acts"><button type="button" class="as-btn primary" data-as="ann-go">帶我去看</button><button type="button" class="as-btn" data-as="ann-ok">知道了</button></div></div>`:'';
        const tixHtml=S.tixNote?`<div class="as-ann as-tix"><b>收到新冷卻券</b><span>${esc((S.tixNote.from.length?S.tixNote.from.join('、')+' ':'')+'送了你 '+S.tixNote.n+' 張「30 分鐘消除冷卻券」。每張保留 7 天，到辦公室翻身記點正在冷卻的產生器就能使用。')}</span><div class="as-ann-acts"><a class="as-btn primary" href="${esc(mergeUrl())}" target="_blank" rel="noopener">去用券</a><button type="button" class="as-btn" data-as="tix-ok">知道了</button></div></div>`:'';
        const body=S.farewell?`<div class="as-msg as-bot"><div class="as-bubble">好喔，那我晚點再回來～</div></div>`:S.msgs.map(msgHtml).join('')+(S.busy?'<div class="as-msg as-bot"><div class="as-bubble as-think">思考中<i></i><i></i><i></i></div></div>':'');
        const oldB=document.getElementById('asBody'),keepTop=oldB?oldB.scrollTop:0,sig=S.msgs.length+'|'+S.busy+'|'+S.farewell,sameSig=oldB&&S._sig===sig;S._sig=sig;
        el.innerHTML=`<section class="as-panel${enter}" role="dialog" aria-label="${ASSISTANT_CHARACTER.name}，${ASSISTANT_CHARACTER.sub}"><header class="as-head"><span class="as-avatar sm">${faceHtml()}</span><div class="as-title"><b>${esc(ASSISTANT_CHARACTER.name)}</b><small>${esc(S.tired?'充電中…明天見':ASSISTANT_CHARACTER.sub)}</small></div>${S.canUsage?'<button type="button" class="as-usage" data-as="usage">用量</button>':''}<button type="button" class="as-x" data-as="close" aria-label="關閉小幫手">${SVG_X}</button></header>
          <div class="as-body" id="asBody">${noticeHtml(nt)}${tixHtml}${annHtml}${body}${chips}</div>
          <div class="as-links">${gamesMenuHtml()}<a class="as-lunch" href="${esc(lunchUrl())}" target="_blank" rel="noopener">午餐探險隊</a></div>
          <form class="as-form"><input id="asInput" type="text" maxlength="500" autocomplete="off" placeholder="${S.tired?'明天再來找我':'問我案量、找案件…'}" ${S.tired||S.busy||S.farewell?'disabled':''}><button type="submit" class="as-send" aria-label="送出" ${S.tired||S.busy||S.farewell?'disabled':''}>${SVG_SEND}</button></form></section>`;
        S.msgs.forEach(m=>{m.fresh=false});
        const b=document.getElementById('asBody');if(b){if(sameSig)b.scrollTop=keepTop;/* 只是重畫（沒有新訊息）：留在原本的位置，不要被卷回去 */else if(b.scrollTo)b.scrollTo({top:b.scrollHeight,behavior:'smooth'});else b.scrollTop=b.scrollHeight}
      }
      /* 小黃的表情：眨眼與說話都是疊在頭像上的小圖層（.as-lid、.as-mouth），之後有 Codex 補的眼閉／張嘴圖，只要換 FACE 的內容 */
      let talkT=0;
      function talk(ms){const el=document.getElementById('asHelper');if(!el)return;el.classList.add('talk');clearTimeout(talkT);talkT=setTimeout(()=>el.classList.remove('talk'),Math.max(600,ms||1200))}
      (function life(){const blink=()=>{const el=document.getElementById('asHelper');if(el){el.classList.add('blink');setTimeout(()=>el.classList.remove('blink'),160)}setTimeout(blink,2200+Math.random()*3800)};setTimeout(blink,1500)})();
      function openPanel(focus){S.open=true;S.enter=true;hideHello(0);markMet();if(S.tix&&S.tix.n){S.tixNote=S.tix;S.tix=null;api('officeMergeTicket',{op:'seen'},{quiet:true}).catch(()=>{})}render();if(focus)setTimeout(()=>document.getElementById('asInput')?.focus(),30)}
      function closePanel(){
        if(S.farewell)return;
        S.farewell=true;S.gamesOpen=false;render();
        setTimeout(()=>{S.farewell=false;S.open=false;lsSet(kClose(),tpDay());render()},1500);
      }
      async function load(){
        S.loadedFor=S.acct;
        try{
          const r=await api('assistantToday');
          S.canUsage=Boolean(isAdminUser()||isMachiUser());
          api('officeMergeTicket',{op:'status'},{quiet:true}).then(t=>{if(t.fresh>0&&!S.open){S.tix={n:t.fresh,from:t.freshFrom||[]};render()}}).catch(()=>{});S.today=r.today||null;S.ann=r.announcement||null;S.tired=Boolean(r.quota&&r.quota.tired);S.day=r.day||tpDay();
        }catch(err){render();return}/* 後端還沒部署或暫時連不上：不招呼、不顯示 */
        const day=tpDay();
        /* 今日截稿／急件：每天、每組案件只主動提醒一次，直接跳出對話框（就算今天已經關過） */
        const alertMsg=urgentAlertText();
        if(alertMsg){
          const sig=day+'|'+alertMsg.sig;
          if(lsGet(kAlert())!==sig){lsSet(kAlert(),sig);lsSet(kGreet(),day);S.msgs.push({role:'assistant',content:greetText()});S.msgs.push({role:'assistant',content:alertMsg.text,fresh:true});S.open=true;setTimeout(()=>talk(2200),400);render();return}
        }
        if(lsGet(kGreet())!==day){
          lsSet(kGreet(),day);
          S.msgs.push({role:'assistant',content:greetText()});setTimeout(()=>talk(1800),400);
          if(S.tired)S.msgs.push({role:'assistant',content:'今天的電量用光了，明天充飽再見！'});
          if(lsGet(kClose())!==day)S.open=true;
        }else if(S.tired&&!S.msgs.length){S.msgs.push({role:'assistant',content:'今天的電量用光了，明天充飽再見！'})}
        render();
      }
      async function send(text){
        const q=String(text||'').trim().slice(0,500);if(!q||S.busy||S.tired)return;
        const history=S.msgs.filter(m=>m.content).slice(-6).map(m=>({role:m.role,content:m.content}));
        S.msgs.push({role:'user',content:q,fresh:true});S.busy=true;render();
        try{
          const r=await api('assistantChat',{message:q,history,character:ASSISTANT_CHARACTER.id});
          S.msgs.push({role:'assistant',content:r.reply||'……',guides:Array.isArray(r.guides)?r.guides:[],goto:Array.isArray(r.goto)?r.goto:[],logId:r.logId||null,fb:null,fresh:true});talk(400+String(r.reply||'').length*45);
          if(r.quota&&r.quota.tired)S.tired=true;
        }catch(err){S.msgs.push({role:'assistant',content:'小幫手剛剛打了個盹，請再問一次！'})}
        S.busy=false;render();
        setTimeout(()=>document.getElementById('asInput')?.focus(),30);
      }
      async function showUsage(){
        if(S.busy)return;S.busy=true;render();
        try{
          const r=await api('assistantUsage',{days:7}),fmt=v=>Number(v).toLocaleString('zh-TW');
          const days=(r.days||[]).filter(d=>d.questions).reverse();
          let h='<div class="as-usage-box"><div class="as-u-title">近 7 天用量<small>每人每天上限 '+fmt(r.dailyLimit)+'</small></div>';
          if(!days.length)h+='<div class="as-u-empty">近 7 天都沒有人提問</div>';
          for(const d of days){
            const tags=[d.helpful?'<b class="u-ok">有幫助 '+d.helpful+'</b>':'',d.unhelpful?'<b class="u-bad">沒幫助 '+d.unhelpful+'</b>':'',d.notFound?'<b class="u-warn">查不到 '+d.notFound+'</b>':'',d.tired?'<b class="u-warn">累了 '+d.tired+'</b>':''].join('');
            h+='<div class="as-u-day"><div class="as-u-head"><span>'+esc(d.day.slice(5))+'</span><span class="n">'+d.questions+' 題</span><span class="n">'+fmt(d.tokens)+'</span></div>'+(tags?'<div class="as-u-tags">'+tags+'</div>':'');
            for(const x of d.accounts)h+='<div class="as-u-row"><span class="nm">'+esc(x.user||x.account)+'</span><span class="n">'+x.questions+' 題</span><span class="n">'+fmt(x.tokens)+'</span></div>';
            h+='</div>';
          }
          S.msgs.push({role:'assistant',content:'近 7 天用量',html:h+'</div>'});
        }catch(err){S.msgs.push({role:'assistant',content:'讀取用量失敗：'+(err.message||'請稍後再試')})}
        S.busy=false;render();
      }
      function annRowFor(ver){const rows=state.annRows||[];return rows.find(r=>String(r['公告版本']||'').trim()===String(ver||'').trim())||annLatest()}
      function onClick(e){
        if(S.gamesOpen&&!e.target.closest('.as-games-btn')){S.gamesOpen=false;const gm=e.target.closest('[data-as-game]');if(gm){setTimeout(render,0);return}render()}
        const cs=e.target.closest('[data-as-case]');if(cs){e.preventDefault();jumpToCase(cs.dataset.asCase);return}
        const a=e.target.closest('[data-as]');
        if(a){
          const k=a.dataset.as;
          if(k==='open'){openPanel(true);return}
          if(k==='close'){closePanel();return}
          if(k==='nt-go'){goNotice();return}
          if(k==='nt-ok'){markNotifSeen();updateProjBadge();render();return}
          if(k==='nt-case'){markOneSeen(a.dataset.ntKey);jumpToCase(a.dataset.ntId);return}
          if(k==='tix-ok'){S.tixNote=null;render();return}
          if(k==='games'){S.gamesOpen=!S.gamesOpen;render();return}
          if(k==='usage'){showUsage();return}
          if(k==='ann-go'||k==='ann-ok'){
            const ann=S.ann;S.ann=null;
            const row=ann?annRowFor(ann.version):null;
            if(k==='ann-go'&&row)annOpen(row);/* annOpen 內部已呼叫 markSystemAnnouncementRead */
            else if(ann)api('markSystemAnnouncementRead',{version:ann.version}).catch(()=>{});
            try{if(ann)localStorage.setItem('v5AnnDismissed',String(ann.version))}catch(err){}
            const bar=document.getElementById('annBar');if(k==='ann-ok'&&bar)bar.hidden=true;
            render();return;
          }
        }
        const chip=e.target.closest('[data-as-chip]');if(chip){send(chip.dataset.asChip);return}
        const gg=e.target.closest('[data-as-go]');
        if(gg){if(!siteTour.goTo(gg.dataset.asGo)){S.msgs.push({role:'assistant',content:'這個頁面你目前的畫面打不開喔（可能是權限或手機版沒有入口）。',fresh:true});render()}else if(matchMedia('(max-width:720px)').matches){S.min=true;render()}return}
        const gb=e.target.closest('[data-as-guide]');
        if(gb){if(matchMedia('(max-width:720px)').matches){S.min=true;render()}if(!siteTour.start(gb.dataset.asGuide)){S.min=false;S.msgs.push({role:'assistant',content:'這個項目你目前的畫面看不到喔（可能是權限或手機版沒有這個入口）。',fresh:true});render()}return}
        const f=e.target.closest('[data-as-fb]');
        if(f){const m=S.msgs[+f.dataset.i];if(!m||!m.logId||m.fb!=null)return;m.fb=f.dataset.asFb==='1';render();api('assistantFeedback',{logId:m.logId,helpful:m.fb}).catch(()=>{})}
      }
      function onSubmit(e){e.preventDefault();const inp=document.getElementById('asInput');if(!inp)return;const v=inp.value;inp.value='';send(v)}
      function sync(){
        const acct=loggedIn()?(selfAccount()||session().user):'';
        if(acct!==S.acct){Object.assign(S,{acct,open:false,msgs:[],busy:false,tired:false,ann:null,today:null,farewell:false,loadedFor:''});render()}
        if(acct&&assistantOn()&&S.loadedFor!==acct&&state.loaded)load();
        updateNew();
      }
      /* 滑鼠移到小黃身上：彈出自我介紹／新功能／新聞話題小氣泡（內容是現成的，不呼叫 AI、不花 token；新聞每 3 小時由後端更新） */
      let HELLO_INTRO=ASSISTANT_CHARACTER.intro;
      const HELLO_TIPS=['多元宇宙裡有 4 隻寵物：坂本龍喵、咪咪喵、北泡泡、腸汪，可以摸摸、餵點心喔。','元宇宙五樓的倉庫有 7 個小遊戲入口，點一下就能玩，像是辦公室賽車、丟鼠大賽。','想換個心情？出氣擂台有 8 種道具可以打，連擊越多倍率越高。','角色工坊可以用 AI 生出自己的元宇宙人物，第一個人物免費。','案件寄信可以「排程」，選好時間按送出就會自動寄。','首頁設計師頭像滑過去，可以看到等級、稱號和工作負載。','午餐不知道吃什麼？左側選單有「午餐地圖」。','行事曆有會議時，元宇宙裡的人物會自己走進會議室。'];
      const hello={deck:null,idx:-1,seen:false,tickerP:null,hideT:0,showT:0};
      const helloEl=()=>{let el=document.getElementById('asHello');if(!el){el=document.createElement('div');el.id='asHello';el.className='as-hello';el.hidden=true;document.body.appendChild(el);
        el.addEventListener('mouseenter',()=>clearTimeout(hello.hideT));el.addEventListener('mouseleave',()=>hideHello(500));
        el.addEventListener('click',e=>{const a=e.target.closest('[data-hello]');if(!a)return;const k=a.dataset.hello;if(k==='close'){hideHello(0)}else if(k==='chat'){hideHello(0);openPanel(true)}else if(k==='notice'){hideHello(0);goNotice()}else if(k==='ann'){const row=annLatest();hideHello(0);if(row)annOpen(row)}})}return el};
      function hideHello(ms){clearTimeout(hello.hideT);hello.hideT=setTimeout(()=>{const el=document.getElementById('asHello');if(el)el.classList.remove('show')},ms)}
      function loadTicker(){if(!hello.tickerP)hello.tickerAt=Date.now(),hello.tickerP=api('assistantTicker').then(r=>({items:Array.isArray(r.items)?r.items:[],tips:Array.isArray(r.tips)&&r.tips.length?r.tips:HELLO_TIPS,updates:Array.isArray(r.updates)?r.updates:[]})).catch(()=>({items:[],tips:HELLO_TIPS,updates:[]}));return hello.tickerP}
      /* 午餐探險隊推廣（2026-12-03）：滑過氣泡一直會出現，主動彈出每天最多一次，推到 2026-12-31 為止 */
      function lunchPromo(){
        if(tpDay()>'2026-12-31')return null;
        return{id:'promo:lunch:'+tpDay(),tag:'午餐探險隊',text:'今天吃什麼？來午餐探險隊抽籤，評分、評論、回報問題各 +2 平台幣，上傳照片每張 +4！',src:'點這裡前往 map.emc-art.com',link:'https://map.emc-art.com/'};
      }
      function buildDeck(t){
        const d=[],row=annLatest(),design=t.items.filter(i=>i.topic==='design'),tech=t.items.filter(i=>i.topic!=='design'),tips=[...t.tips].sort(()=>Math.random()-.5);
        {const pr=lunchPromo();if(pr)d.push({tag:pr.tag,text:pr.text,src:pr.src,link:pr.link})}
        if(row)d.push({tag:'最新公告',text:String(row['公告標題']||row['公告版本']||'').slice(0,60),act:'ann'});
        (t.updates||[]).slice(0,2).forEach(u=>d.push({tag:'系統更新',text:String(u).slice(0,70),act:'chat'}));
        const n=Math.max(design.length,tech.length,tips.length);
        for(let i=0;i<n;i++){
          if(design[i])d.push({tag:'設計新聞',text:design[i].title,src:design[i].source,link:design[i].link});
          if(tips[i])d.push({tag:'你知道嗎',text:tips[i]});
          if(tech[i])d.push({tag:'科技新聞',text:tech[i].title,src:tech[i].source,link:tech[i].link});
        }
        return d;
      }
      /* 把一張卡片畫成氣泡並彈出（滑過與主動彈出共用） */
      function presentHello(card,ms){
        const fab=document.querySelector('#asHelper .as-fab');if(!fab)return;
        const el=helloEl(),r=fab.getBoundingClientRect();
        const cta=card.act==='notice'?'<button type="button" data-hello="notice">去看看</button>':card.act==='ann'?'<button type="button" data-hello="ann">帶我去看</button>':card.link?`<a href="${esc(card.link)}" target="_blank" rel="noopener noreferrer">看全文</a>`:'';
        el.innerHTML=`<button type="button" class="as-hello-x" data-hello="close" aria-label="關閉">${SVG_X}</button><span class="as-hello-tag">${esc(card.tag)}</span><p>${esc(card.text)}</p><div class="as-hello-foot">${card.src?`<small>${esc(card.src)}</small>`:'<small></small>'}<span>${cta}<button type="button" data-hello="chat">問問${esc(ASSISTANT_CHARACTER.name)}</button></span></div><a class="as-merge in-hello" href="${esc(mergeUrl())}" target="_blank" rel="noopener">辦公室翻身記</a>`;
        el.style.right=Math.max(8,innerWidth-r.right)+'px';el.style.bottom=Math.max(8,innerHeight-r.top+12)+'px';
        el.hidden=false;void el.offsetWidth;el.classList.add('show');
        clearTimeout(hello.hideT);talk(1800);hideHello(ms);
      }
      async function showHello(){
        if(S.open||S.farewell||document.getElementById('asHelper')?.classList.contains('away'))return;
        const fab=document.querySelector('#asHelper .as-fab');if(!fab)return;
        let card;
        if(S.tired){card={tag:'充電中',text:'我今天的電量用完了，正在充電中……明天充飽再來幫你！'}}
        else if(!hello.seen){hello.seen=true;card={tag:'自我介紹',text:HELLO_INTRO,act:'chat'}}
        else{
          if(!hello.deck){hello.deck=buildDeck(await loadTicker());hello.idx=-1}
          if(!hello.deck.length)hello.deck=buildDeck({items:[],tips:HELLO_TIPS});
          hello.idx=(hello.idx+1)%hello.deck.length;card=hello.deck[hello.idx];
          if(hello.idx===hello.deck.length-1)hello.deck=null;/* 一輪播完再重新洗牌（也會拿到新的新聞） */
        }
        if(!document.querySelector('#asHelper .as-fab:hover')&&!document.querySelector('#asHello:hover'))return;/* 等待新聞期間滑鼠已離開就不彈 */
        presentHello(card,card.link?7000:5500);
      }
      /* 主動彈出：有新公告、系統更新、設計相關或時事新聞時，不必滑過去也會自己跳出來一下（同一則只彈一次；每天最多 6 次；聊天視窗開著、分頁在背景、正在捲動、電量用完時不彈） */
      const AUTO_SEEN='assistantTopicSeenV1',AUTO_DAY='assistantAutoDayV1',AUTO_MAX=6;
      const autoSeen=()=>{try{return new Set(JSON.parse(localStorage.getItem(AUTO_SEEN)||'[]'))}catch(err){return new Set()}};
      const autoMark=id=>{try{localStorage.setItem(AUTO_SEEN,JSON.stringify([...autoSeen(),id].slice(-80)))}catch(err){}};
      const autoCount=()=>{try{const o=JSON.parse(localStorage.getItem(AUTO_DAY)||'{}');return o.d===tpDay()?Number(o.n)||0:0}catch(err){return 0}};
      const autoBump=()=>{try{localStorage.setItem(AUTO_DAY,JSON.stringify({d:tpDay(),n:autoCount()+1}))}catch(err){}};
      /* 候選主題（依優先順序）：未讀公告（首頁提示條沒顯示時）→ 設計新聞 → 系統更新 → 科技新聞 */
      function topicCandidates(t){
        const row=annLatest(),cands=[],annBar=document.getElementById('annBar');
        {const pr=lunchPromo();if(pr)cands.push({id:pr.id,tag:pr.tag,text:pr.text,src:pr.src,link:pr.link})}
        if(row&&!annRead(row)&&(!annBar||annBar.hidden))cands.push({id:'ann:'+String(row['公告版本']||''),tag:'最新公告',text:String(row['公告標題']||row['公告版本']||'').slice(0,60),act:'ann'});
        t.items.filter(i=>i.topic==='design').forEach(i=>cands.push({id:'n:'+(i.link||i.title),tag:'設計新聞',text:i.title,src:i.source,link:i.link}));
        (t.updates||[]).slice(0,2).forEach(u=>cands.push({id:'u:'+u,tag:'系統更新',text:String(u).slice(0,70),act:'chat'}));
        t.items.filter(i=>i.topic!=='design').forEach(i=>cands.push({id:'n:'+(i.link||i.title),tag:'科技新聞',text:i.title,src:i.source,link:i.link}));
        return cands;
      }
      /* 頭像旁的 NEW 標籤＝這是「新上架的角色」：該角色上架後 NEW_DAYS 天內、而且這位同事還沒點開過聊天視窗時顯示（時不時閃動一下）；
         每換一個新角色（新的 id）所有人都會再看到一次。點開聊天視窗就記下「認識過了」（本機 assistantMetV1:<帳號>）；電量用完、關閉小幫手時不顯示。 */
      const metKey=()=>'assistantMetV1:'+selfAccount();
      const metSet=()=>{try{return new Set(JSON.parse(localStorage.getItem(metKey())||'[]'))}catch(err){return new Set()}};
      function isNewCharacter(){
        const launched=Date.parse(ASSISTANT_CHARACTER.launched+'T00:00:00+08:00');
        const fresh=!Number.isFinite(launched)||Date.now()-launched<NEW_DAYS*86400000;
        return fresh&&!metSet().has(ASSISTANT_CHARACTER.id);
      }
      function updateNew(){
        const v=Boolean(loggedIn()&&assistantOn()&&!S.tired&&isNewCharacter());
        if(v!==S.hasNew){S.hasNew=v;if(!S.open)render()}
      }
      function markMet(){
        try{localStorage.setItem(metKey(),JSON.stringify([...metSet(),ASSISTANT_CHARACTER.id].slice(-20)))}catch(err){}
        S.hasNew=false;
      }
      /* 小幫手自己輪替：頭像開著不動時，每 20～40 分鐘翻轉換成另一位（不會太頻繁）；聊天視窗開著、思考中、已經跟他聊過、介紹氣泡顯示中、分頁在背景都不換，改 2 分鐘後再試 */
      function swapCharacter(){
        const retry=ms=>setTimeout(swapCharacter,ms);
        if(assistantPick())return retry(120000);/* 指定常駐：不輪替 */
        const ok=!(S.open||S.farewell||S.busy||S.tired||document.hidden||!loggedIn()||!assistantOn()||S.msgs.some(m=>m.role==='user'));
        const el=document.getElementById('asHelper'),fab=el&&el.querySelector('.as-fab'),shown=document.getElementById('asHello');
        if(!ok||!el||!fab||el.classList.contains('away')||(shown&&shown.classList.contains('show')))return retry(120000);
        const pool=ASSISTANT_CHARACTERS.filter(c=>c.id!==ASSISTANT_CHARACTER.id);
        if(!pool.length)return;
        const next=pool[Math.floor(Math.random()*pool.length)];
        fab.classList.add('as-flip-out');
        setTimeout(()=>{
          if(!assistantPick())applyCharacter(next);
          updateNew();render();
          const f=document.querySelector('#asHelper .as-fab');
          if(f){f.classList.add('as-flip-in');setTimeout(()=>f.classList.remove('as-flip-in'),600)}
          retry((20+Math.random()*20)*60000);
        },380);
      }
      setTimeout(swapCharacter,(20+Math.random()*20)*60000);
      async function autoHello(){
        if(S.open||S.farewell||S.tired||document.hidden||!loggedIn()||!assistantOn())return;
        const root=document.getElementById('asHelper');if(!root||root.classList.contains('away'))return;
        const shown=document.getElementById('asHello');if(shown&&shown.classList.contains('show'))return;
        if(autoCount()>=AUTO_MAX)return;
        const t=await loadTicker(),seen=autoSeen(),pick=topicCandidates(t).find(c=>c.id&&!seen.has(c.id));if(!pick)return;
        if(S.open||document.hidden)return;/* 等新聞回來的期間使用者可能已經打開聊天視窗 */
        autoMark(pick.id);autoBump();presentHello(pick,14000);
      }
      setTimeout(autoHello,9000);
      setInterval(()=>{if(Date.now()-(hello.tickerAt||0)>3600000)hello.tickerP=null;autoHello()},9*60*1000);
      document.addEventListener('mouseover',e=>{
        const fab=e.target.closest&&e.target.closest('#asHelper .as-fab');if(!fab||!matchMedia('(hover:hover)').matches)return;
        clearTimeout(hello.showT);hello.showT=setTimeout(showHello,320);
      });
      document.addEventListener('mouseout',e=>{const fab=e.target.closest&&e.target.closest('#asHelper .as-fab');if(fab){clearTimeout(hello.showT);hideHello(900)}});
      let scrollT=0;
      addEventListener('scroll',e=>{
        if(S.open||(e.target&&e.target.closest&&e.target.closest('#asHelper')))return;
        const el=document.getElementById('asHelper');if(!el)return;
        el.classList.add('away');hideHello(0);clearTimeout(scrollT);scrollT=setTimeout(()=>el.classList.remove('away'),520);
      },{capture:true,passive:true});
      window.__asRefresh=()=>{sync();applyPick();updateNew();render()};
      setInterval(sync,2000);setTimeout(sync,800);
      return {send,state:S};
    })();
    window.__v5=state; // 方便除錯
  })();
  