// 前端與 Worker 共用。前八個稱號、家具代號不可改順序。
export const furniture = [
  ['desk_beige_front','橡木書桌',44], ['chair_white','奶油座椅',20], ['plant_pot','綠葉盆栽',16],
  ['bookcase_black','藏書櫃',28], ['rug','編織地毯',42], ['clock','掛鐘',12],
  ['bookshelf_black_small','矮書架',26,1], ['chair_black','主管椅',21,3],
  ['desk_white','白橡桌',36,5], ['pantry_counter','咖啡吧',34,10], ['fridge','小冰箱',24,15],
  ['toolcabinet_red','紅色邊櫃',24,20], ['desk_white_L','轉角工作桌',40,30],
  ['pillar_cabinet','收納高櫃',24,40], ['desk_black','墨色書桌',40,50],
  ['meeting_table_black_4','四人會議桌',38,65], ['fridge_double','雙門冰箱',26,80],
  ['meeting_table_white_U','白色會議桌',42,100],
  ['painting','山景掛畫',22,0,1], ['rug2','海洋地毯',42,0,4], ['lamp','琥珀吊燈',14,0,8],
  ['painting2','夕陽掛畫',23,0,13], ['rug3','玫瑰地毯',40,0,20], ['lamp2','星夜吊燈',15,0,26],
  ['painting3','極光掛畫',24,0,32], ['rug4','皇家地毯',44,0,39], ['lamp3','翡翠吊燈',15,0,46],
  ['cup','年度金盃',17,0,52]
];
export const limit = 32;
export const collectible = k => typeof k === 'string' && /^[stimdw][1-9]$/.test(k);
export const unlocked = (s,f) => (s.chapter || 0) >= (f[3] || 0) && (s.desk?.yearStep || 0) >= (f[4] || 0)*3;
export const clamp = (v,min,max) => Math.min(max,Math.max(min,Math.round(v)));
export function safeLayout(layout, display) {
  if (!Array.isArray(layout)) return null;
  return layout.slice(0,limit).flatMap(p => {
    if (!Array.isArray(p) || p.length !== 5) return [];
    const [id,x,y,size,flip] = p;
    if (!(Number.isInteger(id) && furniture[id] || collectible(id) && (id==='s1'||display.includes(id)))) return [];
    if (![x,y,size].every(Number.isFinite)) return [];
    return [[id,clamp(x,0,1000),clamp(y,0,1000),clamp(size,55,150),flip===1?1:0]];
  });
}
export function badges(s) {
  const d = s.desk || {}, seen = s.seen || {}, count = d.display?.length || 0;
  const list = [
    ['職場新人','加入辦公室',true], ['接單達人','完成 100 張訂單',s.done>=100],
    ['跨部門高手','解鎖全部物品線',s.lines?.length===6],
    ['創意總監','通過 5 次主管考驗',d.passed>=5], ['週週有約','完成 4 週委託',d.weeks>=4],
    ['收藏家','取得 8 款擺飾',count>=8],
    ['翻身傳奇','完成 150 關',s.chapter>=150], ['神祕合夥人','做出任一最高階合成道具',[11,13,17,19,8,9].some(i=>!!seen['x'+i])]
  ];
  function series(value,unit,goals,names) {
    goals.forEach((n,i)=>list.push([names[i],unit+' '+Math.min(value||0,n)+' / '+n,value>=n]));
  }
  series(s.chapter,'通關',[1,5,10,25,50,75,100,125],['初試身手','試用期滿','專案主辦','部門新星','資深組長','營運經理','百關王者','首席顧問']);
  series(s.done,'訂單',[10,50,250,500,1000,1500],['跑腿小幫手','效率之星','交付專家','王牌業務','千單大師','金牌合夥人']);
  series(d.weeks,'每週委託',[1,8,13,26,39,52],['週報新人','穩定輸出','季度之星','半年拍檔','全勤尖兵','週年夥伴']);
  series(d.passed,'主管考驗',[1,10,15],['主管賞識','難題剋星','董事會之光']);
  series(count,'擺飾',[3,15,30,45,52],['小小策展人','風格買手','典藏達人','藝術鑑賞家','博物館長']);
  series(d.designBest,'布置種類',[3,6,10,16,24],['空間新手','陳列師','居家達人','室內設計師','空間魔法師']);
  series(d.themes?.length,'主題購入',[1,4],['換裝玩家','風格大師']);
  series(Array.from({length:24},(_,i)=>seen['x'+(i+1)]).filter(Boolean).length,'合成圖鑑',[1,6,12,18,24],['發明新秀','機械師','創客','研發長','全能發明家']);
  series(Math.floor((d.yearStep||0)/3),'年度專案',[1,4,8,13,20,26,32,39,46,52],['揭幕人','月度企劃','實戰派','春日策展人','團隊核心','盛夏製作人','創意領隊','金秋主理人','壓軸嘉賓','年度傳奇']);
  for (const [i,line] of [...'stimdw'].entries()) list.push([['文具控','甜點主廚','科技玩家','簡報高手','美術總監','福利委員'][i],'解鎖第 9 階 '+['文具','茶水','IT','會議','設計','福利'][i],!!seen[line+9]]);
  return list;
}
