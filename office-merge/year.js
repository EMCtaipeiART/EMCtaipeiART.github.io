import { findNeed, refill } from './logic.js?v=12';
import { furniture } from './gallery.js?v=12';

export const chapters = [
  ['新創基地','新人的名牌牆','第一場晨會','迎新下午茶','工位大改造','靈感便條牆','午休讀書角','無紙化提案','部門交換日','週五咖啡館','失物招領站','同事專訪','品牌提案夜','春日開放日'],
  ['城市巡展','河畔快閃店','移動咖啡車','街角速寫課','城市攝影展','屋頂電影院','親子體驗營','夜市聯名攤','文具交換會','雨天備案','仲夏音樂會','巡展紀錄片','海邊工作坊','夏日閉幕派對'],
  ['設計研究所','色彩實驗室','人體工學週','無障礙動線','智慧節能站','逆向腦力激盪','品牌聲音庫','廢材再生展','模組辦公室','遠距協作室','空拍取景日','客戶試用會','設計師論壇','秋季成果展'],
  ['全球總部','海外迎賓禮','跨時區晨會','多語簡報室','客製樣品間','供應商大會','公益義賣','旗艦展示間','全球直播夜','尾牙彩排週','年度人氣獎','品牌時光膠囊','新總部落成','週年榮耀盛典']
];
const week = t => Math.floor((t+28800000-345600000)/604800000);
export function annual(s,now=Date.now()) {
  const step=s.desk?.yearStep || 0, index=Math.floor(step/3), phase=step%3;
  const start=s.desk?.startWeek ?? week(now);
  const open=Math.min(52,Math.max(1,week(now)-start+1));
  if(index>=52) return {complete:true,step,open};
  const season=Math.floor(index/13), chapter=chapters[season];
  // 各季逐步使用新部門，開局兩條線就能完成第一季的第一案。
  const lines='stimdw'.slice(0,Math.min(6,2+Math.floor(index/2)));
  const a=(index+phase)%lines.length, b=(a+1+index%(lines.length-1))%lines.length;
  const need=[{line:lines[a],lv:2+season+phase},{line:lines[b],lv:3+season+index%2}];
  const prize=index===0?'s9':index===48?'w9':'stimdw'[index%6]+(1+Math.floor(index/6));
  const extra=furniture.find(f=>f[4]===index+1)?.[1];
  const locked=index>=open;
  const missing=need.find(n=>!s.lines.includes(n.line))?.line;
  return {step,index,phase,open,locked,missing,need,prize,extra,season:chapter[0],name:chapter[index%13+1],
    stage:['提案','打樣','展出'][phase],ready:!locked&&!missing&&!!findNeed(s,{need}),energy:phase===2?15:5};
}
export function finishStage(s,step,now=Date.now()) {
  const p=annual(s,now);
  if(!p.ready || p.step!==step) return false;
  const used=findNeed(s,p);
  for(const pos of used) (pos.a==='slot'?s.slots:s.cells)[pos.i]=null;
  const d=s.desk ||= {};
  d.startWeek ??= week(now);
  d.yearStep=step+1;
  if(p.phase===2 && !d.display?.includes(p.prize)) (d.display ||= []).push(p.prize);
  refill(s,now); s.energy+=p.energy;
  return true;
}

export function roadmap(s) {
  const completed=Math.floor((s.desk?.yearStep||0)/3);
  return '<details class="roadmap"><summary>全年計畫 · 已完成 '+completed+' / 52</summary>'+
    chapters.map(([season,...names],q)=>'<h3>'+season+'</h3>'+names.map((name,i)=>{
      const n=q*13+i+1, extra=furniture.find(f=>f[4]===n);
      return '<div class="'+(n<=completed?'past':n===completed+1?'current':'')+'"><b>'+(n<=completed?'✓ ':n+' ')+name+'</b><span>'+(extra?'解鎖 '+extra[1]:'')+'</span></div>';
    }).join('')).join('')+'</details>';
}
