// 載入時在記憶體畫剪影外框；圖檔不變。圖集每格分開處理，避免方向／步態串色。
const cache = new WeakMap();
export function outlineImage(image, columns = 1, rows = 1, ratio = .008) {
  const key = `${columns}/${rows}/${ratio}`;
  if (!cache.has(image)) cache.set(image,new Map());
  if (cache.get(image).has(key)) return cache.get(image).get(key);
  const output=document.createElement('canvas');output.width=image.width;output.height=image.height;
  const out=output.getContext('2d'), w=image.width/columns,h=image.height/rows;
  const cell=document.createElement('canvas');cell.width=w;cell.height=h;
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;
  const g=cell.getContext('2d'),m=mask.getContext('2d'),r=Math.max(2,Math.round(Math.min(w,h)*ratio));
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++) {
    g.clearRect(0,0,w,h);m.clearRect(0,0,w,h);
    m.globalCompositeOperation='source-over';m.drawImage(image,x*w,y*h,w,h,0,0,w,h);
    m.globalCompositeOperation='source-in';m.fillStyle='#08140e';m.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;g.drawImage(mask,Math.cos(a)*r,Math.sin(a)*r);}
    g.drawImage(image,x*w,y*h,w,h,0,0,w,h);out.drawImage(cell,x*w,y*h);
  }
  cache.get(image).set(key,output);return output;
}
