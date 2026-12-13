import { furniture, safeLayout, limit, clamp, collectible, unlocked } from './gallery.js?v=11';
import { nameOf } from './logic.js?v=11';
import { face } from './chars.js';

const $ = id => document.getElementById(id);
const meta = id => typeof id === 'number' ? furniture[id] : [id,nameOf({line:id[0],lv:+id[1]}),12];
const initial = d => [[4,490,935,128,0],[3,10,580,112,0],[5,945,90,90,0],[2,937,730,113,0],[1,500,550,110,0],[0,500,825,119,0],[collectible(d.show)?d.show:'s1',370,663,74,0]];
const layoutOf = d => safeLayout(d.layout,d.display || []) ?? initial(d);

function art(id) {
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
const scene = layout => `<div class="loft"><div class="vista"><i></i></div><div class="parquet"></div><div class="fixtures">${pieces(layout)}</div></div>`;
export function furnished(d,owner,title,theme) {
  return `<div class="suite">${scene(layoutOf(d))}<div class="nameplate"><img src="${face(owner)}" alt="">${title}<small>${theme}</small></div></div>`;
}

export function editRoom(s,openPanel,commit,back) {
  const d=s.desk||{};
  let layout=layoutOf(d), selected=layout.length-1, tab=0, drag=null;
  const history=[];
  const remember=()=>{ history.push(structuredClone(layout)); if(history.length>50) history.shift(); };
  openPanel('布置辦公室',`<div id="decorator">${scene(layout)}
    <div class="tools"><button data-do="undo">復原</button><button data-do="shrink">縮小</button><button data-do="grow">放大</button><button data-do="flip">翻面</button><button data-do="up">置頂</button><button data-do="down">置底</button><button data-do="remove">收回</button></div>
    <div class="editLine"><b id="selection"></b><span id="capacity"></span></div>
    <div class="trays"><button data-tray="0">家具</button><button data-tray="1">收藏</button><button data-tray="2">圖層</button></div>
    <div id="catalog"></div><div class="editActions"><button data-do="cancel">取消</button><button data-do="reset">還原預設</button><button data-do="save">儲存布置</button></div></div>`);
  const root=$('decorator'), field=root.querySelector('.fixtures');
  $('panel').scrollTop=0;
  function select(i) {
    selected=i;
    [...field.children].forEach((el,j)=>el.classList.toggle('picked',j===i));
    const p=layout[i];
    $('selection').textContent=p ? meta(p[0])[1]+' · '+p[3]+'% · 拖曳移動' : '點下方物件加入房間';
    $('capacity').textContent=layout.length+' / '+limit;
    for (const b of root.querySelectorAll('.tools button')) b.disabled=b.dataset.do==='undo'?!history.length:!p;
  }
  function draw() {
    field.innerHTML=pieces(layout);select(selected);
    for(const b of root.querySelectorAll('[data-tray]')) b.setAttribute('aria-pressed',+b.dataset.tray===tab);
    const ids=tab===0?furniture.map((_,i)=>i):tab===1?[...new Set(['s1',...(d.display||[]).filter(collectible)])]:layout.map(p=>p[0]).reverse();
    $('catalog').innerHTML=ids.map((id,i)=>{
      const f=meta(id), locked=typeof id==='number'&&!unlocked(s,f);
      const label=locked?(f[4]?'年度 '+f[4]+' 週':'通過 '+f[3]+' 關'):tab===2?'第 '+(ids.length-i)+' 層':f[1];
      return `<button ${tab===2?'data-layer="'+(ids.length-1-i)+'"':'data-add="'+id+'"'} ${locked?'disabled':''} title="${f[1]}"><span>${art(id)}</span>${label}</button>`;
    }).join('') || '房間還是空的。';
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
    if(action==='save')return commit(safeLayout(layout,d.display||[]));
    if(a.layer!==undefined)return select(+a.layer);
    if(a.tray!==undefined){tab=+a.tray;draw();$('catalog').scrollTop=0;return;}
    if(action==='undo'){layout=history.pop();selected=layout.length-1;}
    else if(a.add!==undefined) {
      if(layout.length>=limit){$('selection').textContent='已放滿，請先收回一件';return;}
      remember();layout.push([collectible(a.add)?a.add:+a.add,500,500,100,0]);selected=layout.length-1;
    } else if(action==='reset'){remember();layout=initial(d);selected=layout.length-1;}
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
