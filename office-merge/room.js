import { furniture, limit, clamp, unlocked } from './gallery.js?v=12';
import { nameOf } from './logic.js?v=12';
import { extras, accents, normal, special, desktopOf, safeDesk, seatOf, padOf } from './desk-items.js?v=12';
import { bust, onFaces } from './chars.js';

const $ = id => document.getElementById(id);
const line = k => Array.from({length:9},(_,i)=>k+(i+1));
const categories = [
  ['精選',['f02','t3','s4','i4','i3','m50','m35','s3','f25','t4','d4','t6',5,2,4,'i5']],
  ['文具',[...line('s'),...line('d'),'m40','f46','f26','m33','m34','f39']],
  ['茶點',[...line('t'),'m35','m37','f27','f34','f49']],
  ['科技',[...line('i'),...line('m')]],
  ['生活',['f02','f20','f25','f38','m50',...line('w'),...accents]],
  ['合成',Array.from({length:24},(_,i)=>'x'+(i+1))],
  ['收藏',[]],['圖層',[]]
];
const meta = id => {
  if(typeof id==='number') {
    const [src,name,width]=furniture[id];
    return [src,name,src.startsWith('rug')?32:width];
  }
  const label=extras[id]||nameOf({line:id[0],lv:+id.slice(1)});
  return [id,label,({i4:23,i3:11,f02:17,s4:18,m50:17})[id] || 14];
};
const presets = [
  ['專注工作',1,0,null],
  ['午茶時光',0,2,[['m35',80,80,105,0],['t5',340,780,105,0],['t4',880,100,130,0],['f27',660,860,124,0],['f02',490,0,90,0],['t1',75,930,68,0]]],
  ['創意工作',2,1,[['d4',70,60,114,0],['d5',276,810,106,0],['s4',490,470,129,0],['s2',621,700,70,1],['f02',929,35,108,0],['m40',836,966,90,0]]],
  ['會議模式',1,3,[['m50',73,57,105,0],['m33',327,750,121,0],['m3',575,830,85,0],['i5',774,255,120,0],['t3',954,760,78,0]]]
];
const pads=['原木','薄荷','莓果','靛藍','焦糖'];
function art(id) {
  if(Object.hasOwn(extras,id)) return `<img src="../pixel-plaza/dex/${id[0]==='f'?'floor':'meeting'}/${id}.png" alt="${extras[id]}">`;

  const [src,name] = meta(id);
  if (typeof id==='string') return `<img src="items/${src}.png" alt="${name}">`;
  const kind = src.replace(/[0-9]/g,'');
  if (['rug','clock','lamp','painting','cup'].includes(kind)) return `<i class="shape ${kind} ${src}" aria-label="${name}"></i>`;
  return `<img src="furniture/${src}.png" alt="${name}">`;
}
function position([id,x,y,size,flip]) {
  return `left:${x/10}%;top:${y/10}%;width:${meta(id)[2]*size/100}%;transform:translate(-${x/10}%,-${y/10}%);--flip:${flip?-1:1}`;
}
function pieces(layout) {
  return layout.map((p,i)=>`<div class="fixture" data-index="${i}" style="${position(p)}">${art(p[0])}</div>`).join('');
}
const scene = (layout,owner,seat,pad) => `<div class="loft" data-seat="${seat}" data-pad="${pad}">
  <div class="seat"><img class="deskOwner" data-owner="${owner}" src="${bust(owner)}" alt="${owner}"></div>
  <div class="woodTop"><i></i></div><div class="fixtures">${pieces(layout)}</div></div>`;
onFaces(()=>document.querySelectorAll('.deskOwner').forEach(el=>{el.src=bust(el.dataset.owner);}));
export function furnished(d,owner,title,theme) {
  return `<div class="suite">${scene(desktopOf(d),owner,seatOf(d),padOf(d))}<div class="nameplate"><b>${owner} · ${title}</b><small>${theme}</small></div></div>`;
}

export function editRoom(s,owner,openPanel,commit,back) {
  const d=s.desk||{};
  let layout=desktopOf(d), selected=layout.length-1, tab=0, drag=null, seat=seatOf(d), pad=padOf(d);
  let preset=1;
  const history=[];
  const remember=()=>{ history.push(structuredClone({layout,seat,pad})); if(history.length>50) history.shift(); };
  openPanel('布置我的辦公桌',`<div id="decorator">${scene(layout,owner,seat,pad)}
    <div class="settingsRow"><button data-do="seat"></button><button data-do="pad"></button><button data-do="clear">清空桌面</button></div>
    <div class="tools"><button data-do="undo">復原</button><button data-do="shrink">縮小</button><button data-do="grow">放大</button><button data-do="flip">翻面</button><button data-do="up">置頂</button><button data-do="down">置底</button><button data-do="remove">收回</button></div>
    <div class="editLine"><b id="selection"></b><span id="capacity"></span></div>
    <div class="trays">${categories.map(([label],i)=>`<button data-tray="${i}">${label}</button>`).join('')}</div>
    <div id="catalog"></div><div class="editActions"><button data-do="cancel">取消</button><button data-do="reset">換範本</button><button data-do="save">儲存布置</button></div></div>`);
  const root=$('decorator'), field=root.querySelector('.fixtures');
  $('panel').scrollTop=0;
  function select(i) {
    selected=i;
    [...field.children].forEach((el,j)=>el.classList.toggle('picked',j===i));
    const p=layout[i];
    $('selection').textContent=p ? meta(p[0])[1]+' · '+p[3]+'% · 拖曳移動' : '點下方物件放在桌上';
    $('capacity').textContent=layout.length+' / '+limit;
    for (const b of root.querySelectorAll('.tools button')) b.disabled=b.dataset.do==='undo'?!history.length:!p;
  }
  function draw() {
    field.innerHTML=pieces(layout);select(selected);
    for(const b of root.querySelectorAll('[data-tray]')) b.setAttribute('aria-pressed',+b.dataset.tray===tab);
    const loft=root.querySelector('.loft');
    loft.dataset.seat=seat;loft.dataset.pad=pad;
    root.querySelector('[data-do=seat]').textContent='座位 · '+['左','中','右'][seat]+' ↻';
    root.querySelector('[data-do=pad]').textContent='桌墊 · '+pads[pad]+' ↻';
    root.querySelector('[data-do=reset]').textContent='範本 · '+presets[preset][0];
    const layer=tab===7;
    const ids=layer?layout.map(p=>p[0]).reverse():tab===6?(d.display||[]).filter(normal):categories[tab][1];
    $('catalog').innerHTML=ids.map((id,i)=>{
      const f=meta(id);
      let hint='';
      if(!layer && typeof id==='number' && !unlocked(s,furniture[id])) hint='年度 '+furniture[id][4]+' 週';
      if(!layer && !s.seen[id] && !d.display?.includes(id) && (special(id)||normal(id)&&+id[1]>5)) hint='圖鑑解鎖';
      const label=layer?'第 '+(ids.length-i)+' 層':f[1];
      return `<button ${layer?'data-layer="'+(ids.length-1-i)+'"':'data-add="'+id+'"'} ${hint?'disabled':''} title="${f[1]}"><span>${art(id)}</span>${label}${hint?'<small>'+hint+'</small>':''}</button>`;
    }).join('') || `<small>${layer?'桌面還是空的。':'完成專案或每週委託就能獲得收藏。'}</small>`;
  }
  field.onpointerdown=e=>{
    const el=e.target.closest('.fixture');
    if(!el||drag||e.button!==0)return;
    e.preventDefault();select(+el.dataset.index);
    const p=layout[selected], rect=field.getBoundingClientRect();
    drag={el,id:e.pointerId,x:e.clientX,y:e.clientY,sx:p[1],sy:p[2],w:rect.width-el.offsetWidth,h:rect.height-el.offsetHeight};
    field.setPointerCapture(e.pointerId);
  };
  field.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved){ if(Math.hypot(dx,dy)<3)return;remember();drag.moved=true; }
    const p=layout[selected];
    p[1]=clamp(drag.sx+1000*dx/Math.max(1,drag.w),0,1000);
    p[2]=clamp(drag.sy+1000*dy/Math.max(1,drag.h),0,1000);
    drag.el.style.cssText=position(p);
  };
  field.onlostpointercapture=field.onpointerup=field.onpointercancel=e=>{
    if(drag?.id===e.pointerId){drag=null;select(selected);}
  };
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||drag)return;
    const a=b.dataset, action=a.do, p=layout[selected];
    if(action==='cancel')return back();
    if(action==='save')return commit(safeDesk(layout),seat,pad);
    if(a.layer!==undefined)return select(+a.layer);
    if(a.tray!==undefined){tab=+a.tray;draw();$('catalog').scrollTop=0;return;}
    if(action==='undo'){({layout,seat,pad}=history.pop());selected=layout.length-1;}
    else if(action==='seat'){remember();seat=(seat+1)%3;}
    else if(action==='pad'){remember();pad=(pad+1)%pads.length;}
    else if(action==='clear'){remember();layout=[];selected=-1;}
    else if(a.add!==undefined) {
      if(layout.length>=limit){$('selection').textContent='已放滿，請先收回一件';return;}
      remember();layout.push([/^\d+$/.test(a.add)?+a.add:a.add,500,500,100,0]);selected=layout.length-1;
    } else if(action==='reset'){
      remember();
      const [,nextSeat,nextPad,list]=presets[preset];
      seat=nextSeat;pad=nextPad;layout=list?structuredClone(list):desktopOf({show:d.show});
      selected=layout.length-1;preset=(preset+1)%presets.length;
    }
    else if(p) {
      remember();
      if(action==='flip') p[4]=1-p[4];
      if(action==='grow'||action==='shrink') p[3]=clamp(p[3]+(action==='grow'?10:-10),55,150);
      if(['remove','up','down'].includes(action)){
        layout.splice(selected,1);
        if(action==='up')layout.push(p);
        if(action==='down')layout.unshift(p);
        selected=action==='down'?0:layout.length-1;
      }
    }
    draw();
  };
  draw();
}
