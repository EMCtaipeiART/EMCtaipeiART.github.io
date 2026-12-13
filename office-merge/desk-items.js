// 伺服器與客戶端共用桌面格式。舊房間的 layout 獨立保留。
export const extras = {
  f02:'多肉盆栽', f20:'清潔布', f25:'壓力球', f26:'傳真紙', f27:'三明治', f34:'御飯糰',
  f38:'識別證掛繩', f39:'名片', f46:'彩色標籤', f49:'可樂果', m33:'會議夾', m34:'名片盒',
  m35:'馬克杯', m37:'保溫杯', m40:'膠帶台', m50:'勿擾立牌'
};
export const accents = [2,4,5,18,19,20,21,22,23,24,25,26,27];
export const normal = code => typeof code==='string' && /^[stimdw][1-9]$/.test(code);
export const special = code => typeof code==='string' && /^x([1-9]|1[0-9]|2[0-4])$/.test(code);
export const valid = id => accents.includes(id) || normal(id) || special(id) || (typeof id==='string' && Object.hasOwn(extras,id));
export const seatOf = d => [0,1,2].includes(d.seat) ? d.seat : 1;
export const padOf = d => [0,1,2,3,4].includes(d.pad) ? d.pad : 0;
const bound = (n,min,max)=>Math.max(min,Math.min(max,Math.round(n)));
export function safeDesk(raw) {
  if (!Array.isArray(raw)) return null;
  return raw.slice(0,32).flatMap(p=>{
    if (!Array.isArray(p)||p.length!==5) return [];
    const [id,x,y,size,flip]=p;
    if(!valid(id)||![x,y,size].every(Number.isFinite))return [];
    return [[id,bound(x,0,1000),bound(y,0,1000),bound(size,55,150),flip===1?1:0]];
  });
}
export function desktopOf(d) {
  const saved=safeDesk(d.desktop);
  if(saved) return saved;
  if(Array.isArray(d.layout)) {
    // 改為桌上物件，保留舊收藏的位置和前後順序。
    const keep=safeDesk(d.layout);
    if(keep.length) return keep;
  }
  return [['f02',35,50,116,0],['s4',236,614,105,0],['i4',515,755,126,0],
    ['i3',704,826,78,0],['t3',926,76,110,0],[normal(d.show)?d.show:'s3',878,902,84,0]];
}
