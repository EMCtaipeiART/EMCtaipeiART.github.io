// 純顯示層：乾淨色塊、反殼與靜態合批。不建立或修改碰撞。
import { artURL, loadArt } from './art.js?v=5';
import { OBSTACLES, DOORS } from './data.js';
const T = window.THREE;

export function createArtLibrary(renderer) {
  const textures = new Map(), materials = new Map();
  function texture(kind, id, key) {
    const url = artURL(kind, id, key);
    if (!textures.has(url)) textures.set(url, loadArt(kind, id, key).then(im => {
      if (!im) return null;
      const source = im;
      const pot = n => 2 ** Math.ceil(Math.log2(n));
      const c = document.createElement('canvas'); c.width = pot(source.width); c.height = pot(source.height);
      c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
      const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter;
      t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return t;
    }));
    return textures.get(url);
  }
  function material(id, color = 0xffffff, opts = {}, kind = 'scene', key) {
    const cacheKey = JSON.stringify([id, color, opts, kind, key]);
    if (materials.has(cacheKey)) return materials.get(cacheKey);
    const { unlit, ...rest } = opts;
    const m = new (unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ color, ...rest });
    if (rest.transparent) m.opacity = 0;
    texture(kind, id, key).then(t => {
      if (!t) return;
      m.map = t; m.color.set(0xffffff); m.opacity = rest.opacity ?? 1; m.needsUpdate = true; m.userData.loaded = true;
    });
    materials.set(cacheKey, m); return m;
  }
  return { texture, material };
}

// 反殼跟本體一起依材質合批；每個可見性群組的黑框只需一個 draw call。
function batch(group) {
  group.updateMatrixWorld(true);
  const inverse = new T.Matrix4().copy(group.matrixWorld).invert(), byMat = new Map();
  group.traverse(child => {
    if (!child.isMesh) return;
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld));
    if (!byMat.has(child.material)) byMat.set(child.material, { position:[], normal:[], uv:[] });
    const arrays = byMat.get(child.material);
    for (const k in arrays) for (const n of g.attributes[k].array) arrays[k].push(n);
    g.dispose();
  });
  group.clear();
  for (const [mat, arrays] of byMat) {
    const g = new T.BufferGeometry();
    for (const k in arrays) g.setAttribute(k, new T.Float32BufferAttribute(arrays[k], k === 'uv' ? 2 : 3));
    g.computeBoundingSphere(); group.add(new T.Mesh(g, mat));
  }
}

export function buildOffice(scene, art, glowTex, shadowTex) {
  const solid = new T.Group(), walls = new T.Group(), pillars = new T.Group(), ceiling = new T.Group();
  solid.name = 'office-floor-furniture'; walls.name = 'office-arcades'; pillars.name = 'office-pillars'; ceiling.name = 'office-skylight';
  scene.add(solid, walls, pillars, ceiling);
  const ramp = new T.DataTexture(new Uint8Array([155, 196, 228, 255]), 4, 1, T.LuminanceFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  const toon = c => new T.MeshToonMaterial({ color:c, gradientMap:ramp });
  const M = {
    cream:toon(0xfff4d9), mint:toon(0xc8f1d8), jade:toon(0x55d8a1), leaf:toon(0x6beb9d),
    gold:toon(0xffc938), red:toon(0xe8426a), ink:new T.MeshBasicMaterial({color:0x08140e}),
    white:new T.MeshBasicMaterial({color:0xfff5d9}), blue:toon(0x83dcdf),
    wall:toon(0xa5d4b8), trim:toon(0x4f9a74),
    outline:new T.MeshBasicMaterial({color:0x08140e,side:T.BackSide}),
  };
  const plane = new T.PlaneGeometry(1,1), unit = new T.BoxGeometry(1,1,1);
  const sphere = new T.SphereGeometry(1,10,6), cylinder = new T.CylinderGeometry(1,1,1,12);
  const geos = new Map();
  // 投影到圓角盒；同位置頂點共用解析法線，角落不會因硬邊法線外擴裂開。
  function rounded(w,h,d) {
    const key = [w,h,d].join('/'); if (geos.has(key)) return geos.get(key);
    const g = new T.BoxGeometry(w,h,d,2,2,2), p = g.attributes.position, n = g.attributes.normal;
    const r = Math.min(.075,w*.16,h*.22,d*.16), v = new T.Vector3(), q = new T.Vector3();
    for (let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i); q.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));
      v.sub(q).normalize(); n.setXYZ(i,v.x,v.y,v.z); v.multiplyScalar(r).add(q); p.setXYZ(i,v.x,v.y,v.z);
    }
    geos.set(key,g); return g;
  }
  function put(g,m,x,y,z,parent=solid,sx=1,sy=1,sz=1,edge=true,ry=0,rx=0) {
    const o = new T.Mesh(g,m); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.set(rx,ry,0); parent.add(o);
    if (edge) {
      g.computeBoundingBox(); const size = new T.Vector3(); g.boundingBox.getSize(size);
      const hull = new T.Mesh(g,M.outline); hull.position.copy(o.position); hull.rotation.copy(o.rotation);
      const t = .022; // 固定世界厚度，盒子逐軸放大，不以分離的面法線推開。
      hull.scale.set(sx+2*t/size.x,sy+2*t/size.y,sz+2*t/size.z); parent.add(hull);
    }
    return o;
  }
  function box(x,y,z,w,h,d,m,parent=solid,round=false) {
    return round ? put(rounded(w,h,d),m,x,y+h/2,z,parent) : put(unit,m,x,y+h/2,z,parent,w,h,d);
  }
  function flat(g,m,x,y,z,w,d,parent=solid) { return put(g,m,x,y,z,parent,w,d,1,false,0,-Math.PI/2); }
  const shadow = new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.28,depthWrite:false});
  const ao = (x,z,w,d) => flat(plane,shadow,x,.012,z,w+.5,d+.5);
  // 程式石材：大塊面、細接縫與鑲金拼花，沒有照片或噪聲貼圖。
  const fc = document.createElement('canvas'); fc.width = fc.height = 2048;
  const floorTex = new T.CanvasTexture(fc); floorTex.anisotropy = 4;
  const floorMat = new T.MeshBasicMaterial({map:floorTex});
  flat(plane,floorMat,0,-.012,0,48,48);
  flat(plane,M.mint,0,-.06,0,160,160);
  // 俯視角看得到場外：菱形鋪面的露台、金色緣石與花圃，避免角落一片空白。
  const rim = new T.Group(); rim.name = 'office-terrace'; rim.visible = false; scene.add(rim);
  const tc = document.createElement('canvas'); tc.width = tc.height = 256;
  const terraceTex = new T.CanvasTexture(tc); terraceTex.wrapS = terraceTex.wrapT = T.RepeatWrapping; terraceTex.repeat.set(24,24); terraceTex.anisotropy = 4;
  flat(plane,new T.MeshBasicMaterial({map:terraceTex}),0,-.035,0,144,144,rim);
  function paintTerrace(dark) {
    const g = tc.getContext('2d');
    g.fillStyle = dark ? '#2f9e72' : '#aee3c6'; g.fillRect(0,0,256,256);
    const diamond = (cx,cy,r,fill) => { g.beginPath(); g.moveTo(cx,cy-r); g.lineTo(cx+r,cy); g.lineTo(cx,cy+r); g.lineTo(cx-r,cy); g.closePath(); g.fillStyle=fill; g.fill(); g.lineWidth=4; g.strokeStyle=dark?'#14553c':'#5fb890'; g.stroke(); };
    diamond(128,128,116,dark?'#3dbb89':'#c9f0da'); diamond(128,128,30,'#ffd45c');
    for (const [x,y] of [[0,0],[256,0],[0,256],[256,256]]) diamond(x,y,30,dark?'#e0446a':'#f58aa4');
    terraceTex.needsUpdate = true;
  }
  for (const s of [-1,1]) {
    box(s*24.42,0,0,.62,.34,49.5,M.gold,rim); box(0,0,s*24.42,48.2,.34,.62,M.gold,rim);
    for (const t of [-1,1]) { box(s*24.55,0,t*24.55,1.2,.9,1.2,M.cream,rim); put(sphere,M.red,s*24.55,1.2,t*24.55,rim,.46,.46,.46); }
  }
  for (const s of [-1,1]) for (const k of [-18,-12,-6,6,12,18]) {
    for (const [x,z] of [[k,s*26.6],[s*28.6,k]]) {
      box(x,0,z,1.9,.42,1.9,M.cream,rim);
      for (let i=0;i<4;i++) { const a=i*Math.PI/2+.5; put(sphere,i%2?M.leaf:M.jade,x+Math.cos(a)*.42,.68,z+Math.sin(a)*.42,rim,.55,.42,.55); }
      put(sphere,k%12?M.red:M.gold,x,1.06,z,rim,.3,.26,.3);
    }
  }
  function paintFloor(dark) {
    const g = fc.getContext('2d'), s = 256;
    g.fillStyle = dark ? '#bfeed4' : '#fff6e2'; g.fillRect(0,0,2048,2048);
    for(let z=0;z<8;z++) for(let x=0;x<8;x++) {
      g.fillStyle = (x+z)%2 ? (dark?'#c9f2da':'#fffaf0') : (dark?'#8fddb8':'#d9f3e4');
      g.fillRect(x*s,z*s,s,s); g.strokeStyle = dark?'#e8c66a':'#e9cf86'; g.lineWidth=4; g.strokeRect(x*s,z*s,s,s);
      // 寬而柔的石面光澤，不用雜訊／密集紋理。
      const sh=g.createLinearGradient(x*s,z*s,x*s+s,z*s+s); sh.addColorStop(0,'#ffffff70'); sh.addColorStop(.5,'#ffffff00'); sh.addColorStop(1,'#ffffff30');
      g.fillStyle=sh; g.fillRect(x*s+4,z*s+4,s-8,s-8);
    }
    // 十字紅毯與金邊
    const carpet = dark?'#e0446a':'#f0587c', edge = '#ffcf4a';
    for (const [x,y,w,h] of [[914,0,220,2048],[0,914,2048,220]]) { g.fillStyle=carpet; g.fillRect(x,y,w,h); }
    g.fillStyle=edge;
    for (const k of [914,1112]) { for (const [x,y,w,h] of [[k,0,22,914],[k,1134,22,914],[0,k,914,22],[1134,k,914,22]]) g.fillRect(x,y,w,h); }
    g.strokeStyle='#1d3a2c'; g.lineWidth=5; g.strokeRect(58,58,1932,1932); g.strokeStyle='#ffcf4a'; g.lineWidth=18; g.strokeRect(76,76,1896,1896);
    g.save();g.translate(1024,1024);
    const disc=(r,fill,line=0,col='#1d3a2c')=>{g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(line){g.lineWidth=line;g.strokeStyle=col;g.stroke();}};
    disc(310,'#ffd45c',6); disc(278,carpet,5); disc(236,dark?'#a8ecc8':'#fff4d6',5);
    g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,r=i%2?86:216;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fillStyle='#ffd45c';g.fill();g.strokeStyle='#8a5a08';g.lineWidth=5;g.stroke();
    disc(74,'#1fa866',6);
    g.fillStyle='#fff8d8';g.font='900 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('EMC',0,3);g.restore();floorTex.needsUpdate=true;
  }
  // 拱窗內是程式天空／城市；每扇窗共用一張高解析 canvas。
  const skyCanvas=document.createElement('canvas'); skyCanvas.width=skyCanvas.height=1024;
  const skyTex=new T.CanvasTexture(skyCanvas); const skyMat=new T.MeshBasicMaterial({map:skyTex,side:T.DoubleSide,fog:false});
  function paintSky(dark) {
    const g=skyCanvas.getContext('2d'), grad=g.createLinearGradient(0,0,0,1024);
    grad.addColorStop(0,dark?'#2f6fd0':'#3fb4ff');grad.addColorStop(.55,dark?'#b46ad8':'#9fe2ff');grad.addColorStop(1,dark?'#ffd08a':'#fff2c8');g.fillStyle=grad;g.fillRect(0,0,1024,1024);
    g.fillStyle='#fff6c9';g.beginPath();g.arc(770,215,82,0,Math.PI*2);g.fill();
    if(dark){g.fillStyle='#fff';for(let i=0;i<40;i++){const x=(i*277)%1000+10,y=(i*131)%430+20,r=2+(i%3);g.beginPath();g.moveTo(x,y-r*3);g.lineTo(x+r,y-r);g.lineTo(x+r*3,y);g.lineTo(x+r,y+r);g.lineTo(x,y+r*3);g.lineTo(x-r,y+r);g.lineTo(x-r*3,y);g.lineTo(x-r,y-r);g.fill();}}
    else for(const [x,y,k] of [[170,200,1],[440,330,.75],[880,430,.9]]){g.fillStyle='#fff';g.beginPath();for(const [dx,dy,r] of [[-70,10,42],[-20,-20,60],[45,-5,50],[90,18,32],[0,22,48]]){g.moveTo(x+dx*k+r*k,y+dy*k);g.arc(x+dx*k,y+dy*k,r*k,0,Math.PI*2);}g.fill();}
    const tones=dark?['#5a4ec0','#2f9fb8','#7a54c8','#2fb890']:['#7fd0e8','#8fe0c0','#a8c4ff','#ffc4a0'];
    for(let i=0;i<13;i++){const x=i*86-20,h=170+(i*97)%330;g.fillStyle=tones[i%4];g.fillRect(x,1024-h,74,h);g.strokeStyle='#143a30';g.lineWidth=5;g.strokeRect(x,1024-h,74,h);g.fillStyle='#ffd45c';g.fillRect(x+26,1024-h-24,22,24);g.strokeRect(x+26,1024-h-24,22,24);g.fillStyle=dark?'#fff0a0':'#ffffff';for(let y=1046-h;y<1000;y+=38)for(let k=0;k<3;k++)g.fillRect(x+12+k*20,y,10,18);}
    skyTex.needsUpdate=true;
  }
  // 抬頭看到的天空穹頂
  const domeCanvas=document.createElement('canvas'); domeCanvas.width=1024; domeCanvas.height=512;
  const domeTex=new T.CanvasTexture(domeCanvas);
  const dome=new T.Mesh(new T.SphereGeometry(110,32,16,0,Math.PI*2,0,Math.PI*.56),new T.MeshBasicMaterial({map:domeTex,side:T.BackSide,fog:false,depthWrite:false}));
  dome.renderOrder=-1; scene.add(dome);
  function paintDome(dark) {
    const g=domeCanvas.getContext('2d'), grad=g.createLinearGradient(0,0,0,460);
    grad.addColorStop(0,dark?'#1b4fb0':'#2f9dff');grad.addColorStop(.55,dark?'#8a56d0':'#82d6ff');grad.addColorStop(1,dark?'#ffcf8a':'#fff1c4');g.fillStyle=grad;g.fillRect(0,0,1024,512);
    if(dark){g.fillStyle='#fff';for(let i=0;i<110;i++){const x=(i*263)%1024,y=(i*71)%300,r=i%9?1.6:4.5;g.beginPath();g.moveTo(x,y-r*2);g.lineTo(x+r*.6,y);g.lineTo(x,y+r*2);g.lineTo(x-r*.6,y);g.fill();}}
    for(let i=0;i<9;i++){const x=i*118+30,y=250+(i*53)%110,k=.55+(i%3)*.22;g.fillStyle=dark?'#e8b8f0':'#ffffff';g.beginPath();for(const [dx,dy,r] of [[-60,8,26],[-20,-14,38],[30,-4,32],[66,12,20],[0,14,30]]){g.moveTo(x+dx*k+r*k,y+dy*k);g.ellipse(x+dx*k,y+dy*k,r*k,r*k*.8,0,0,Math.PI*2);}g.fill();}
    domeTex.needsUpdate=true;
  }
  const archShape=new T.Shape();archShape.moveTo(-3.55,0);archShape.lineTo(3.55,0);archShape.lineTo(3.55,5.1);archShape.absarc(0,5.1,3.55,0,Math.PI,false);archShape.closePath();
  const archGeo=new T.ShapeGeometry(archShape,20), uv=archGeo.attributes.uv, ap=archGeo.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(ap.getX(i)+3.55)/7.1,ap.getY(i)/8.65);
  const archFrame=new T.TorusGeometry(3.65,.13,6,24,Math.PI);
  const bannerShape=new T.Shape();[[-.75,2.1],[.75,2.1],[.75,-1.5],[0,-2.1],[-.75,-1.5]].forEach(([x,y],i)=>i?bannerShape.lineTo(x,y):bannerShape.moveTo(x,y));
  const bannerGeo=new T.ExtrudeGeometry(bannerShape,{depth:.1,bevelEnabled:false}), gem=new T.OctahedronGeometry(1,0);
  for(let side=0;side<4;side++) {
    const group=new T.Group();group.rotation.y=side*Math.PI/2;walls.add(group);
    box(0,0,-24.55,49,.65,1,M.cream,group);box(0,.57,-24.5,49,.12,1.08,M.gold,group);
    box(0,10,-24.55,49,1.1,1,M.wall,group);box(0,9.92,-24.48,49,.16,1.15,M.gold,group);
    for(const x of [-20,-12,-4,4,12,20]) {
      put(archGeo,skyMat,x,.68,-24.43,group,1,1,1,false);
      put(archFrame,M.gold,x,5.78,-24.24,group);
      for(const s of [-1,1])box(x+s*3.65,.64,-24.24,.22,5.15,.25,M.gold,group);
      box(x,.7,-24.17,.085,8.4,.1,M.trim,group);
      box(x,5.72,-24.18,7.1,.09,.12,M.trim,group);
    }
    for(const x of [-24,-16,-8,0,8,16,24]) {
      box(x,.6,-24.55,.65,9.4,1,M.cream,group);
      box(x,.7,-24.45,.9,.3,1.2,M.gold,group);box(x,9.45,-24.45,.95,.4,1.2,M.gold,group);
    }
    for(const x of [-16,0,16]) {
      box(x,9.05,-23.82,1.75,.16,.2,M.gold,group);
      put(bannerGeo,M.gold,x,6.9,-23.86,group,1.1,1.04,.6);
      put(bannerGeo,M.red,x,6.95,-23.78,group,.92,.94,.6);
      put(gem,M.gold,x,7.25,-23.69,group,.42,.5,.16);
    }
  }
  // 高處桁架與懸浮燈環，中央露出天空；俯視時整組隱藏。
  const ringGeo=new T.TorusGeometry(1,.045,6,48);
  for(const [x,z,r,y] of [[0,0,6,9.8],[-15,-15,2.6,8.7],[15,-15,2.6,8.7],[-15,15,2.6,8.7],[15,15,2.6,8.7]]) {
    put(ringGeo,M.gold,x,y,z,ceiling,r,r,r,true,0,Math.PI/2);
    put(ringGeo,M.white,x,y-.13,z,ceiling,r*.97,r*.97,r*.97,false,0,Math.PI/2);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;put(sphere,M.white,x+Math.cos(a)*r,y-.5,z+Math.sin(a)*r,ceiling,.14,.3,.14);}
  }
  for(const x of [-24,-12,0,12,24]) {
    box(x,11.2,0,.15,.18,48,M.cream,ceiling);
    box(0,11.2,x,48,.18,.15,M.cream,ceiling);
  }
  // 所有家具維持 OBSTACLES 原外接矩形與高度；小配件也留在其投影範圍。
  for(const b of OBSTACLES) {
    const w=b.x1-b.x0,d=b.z1-b.z0,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
    ao(x,z,w,d);
    if(b.kind==='pillar') {
      box(x,0,z,w,.2,d,M.gold,pillars,true);box(x,.2,z,w-.16,b.h-.4,d-.16,M.cream,pillars,true);box(x,b.h-.2,z,w,.2,d,M.gold,pillars,true);
      for(const s of [-1,1]) {
        box(x+s*(w/2-.07),.5,z,.05,b.h-1,d-.5,M.gold,pillars);box(x+s*(w/2-.045),.6,z,.05,b.h-1.2,d-.66,M.red,pillars);
        box(x,.5,z+s*(d/2-.07),w-.5,b.h-1,.05,M.gold,pillars);box(x,.6,z+s*(d/2-.045),w-.66,b.h-1.2,.05,M.red,pillars);
        put(gem,M.gold,x+s*(w/2-.02),b.h*.58,z,pillars,.1,.36,.28);put(gem,M.gold,x,b.h*.58,z+s*(d/2-.02),pillars,.28,.36,.1);
      }
    } else if(b.kind==='desk') {
      const along=w>d;
      for(const s of [-1,1])box(x+(along?s*(w/2-.4):0),0,z+(along?0:s*(d/2-.4)),along?.68:w-.18,b.h-.12,along?d-.18:.68,M.jade,solid,true);
      box(x,b.h-.14,z,w,.14,d,M.cream,solid,true);
      box(x,b.h-.2,z,w-.02,.055,d-.02,M.gold);
      for(const s of [-.24,.24]) {
        const px=x+(along?s*w:0),pz=z+(along?0:s*d);
        box(px,b.h,pz,.14,.15,.14,M.gold);
        box(px,b.h+.13,pz,along?.72:.09,.4,along?.09:.72,M.ink,solid,true);
        box(px+(along?0:-.055),b.h+.17,pz+(along?.055:0),along?.62:.012,.3,along?.012:.62,M.blue);
        box(px,b.h,pz+(along?.35:0),along?.62:.2,.025,along?.2:.62,M.mint);
      }
    } else if(b.kind==='sofa') {
      box(x,0,z,w,.15,d,M.gold,solid,true);
      box(x,.15,z,w-.08,.28,d-.08,M.jade,solid,true);
      box(x,.4,z+d/2-.13,w-.1,b.h-.4,.26,M.jade,solid,true);
      for(const s of [-1,1])box(x+s*(w/2-.14),.15,z,.28,b.h-.15,d-.04,M.mint,solid,true);
      for(const s of [-1,0,1])box(x+s*(w-.65)/3,.4,z-.1,(w-.68)/3-.035,.09,d-.4,M.mint,solid,true);
    } else {
      box(x,0,z,w,b.h,d,M.jade,solid,true);box(x,b.h-.13,z,w,.13,d,M.cream,solid,true);
      for(const s of [-1,1]) {box(x+s*w*.24,.16,z+d/2-.025,w*.44,b.h-.36,.04,M.mint);box(x+s*.16,.48,z+d/2,.055,.18,.035,M.gold);}
      // 立體印表機、紙張與狀態燈（取代 p_printer）。
      box(x,b.h,z,1.05,.42,.8,M.cream,solid,true);box(x,b.h+.42,z+.04,.9,.09,.65,M.jade,solid,true);
      box(x,b.h+.16,z+.405,.7,.07,.018,M.ink);box(x,b.h+.22,z+.48,.55,.025,.3,M.white);
      box(x+.35,b.h+.35,z+.415,.07,.04,.018,M.blue);
    }
  }
  // 盆栽、飲水機全在邊界外，不製造可穿透的場內障礙。
  for(const side of [-1,1])for(const z of [-18,-6,6,18]) {
    const x=side*26;
    if(z<0) {
      put(cylinder,M.cream,x,.45,z,solid,.55,.9,.55);put(cylinder,M.gold,x,.88,z,solid,.59,.12,.59);
      box(x,.9,z,.1,1.6,.1,M.gold);
      for(let i=0;i<5;i++){const a=i*2.4;put(sphere,i%2?M.leaf:M.jade,x+Math.cos(a)*.38,1.4+i*.22,z+Math.sin(a)*.38,solid,.5,.45,.34);}
    }else{
      box(x,0,z,1,1.8,.9,M.cream,solid,true);box(x,.65,z+.46,.65,.75,.04,M.jade);
      put(cylinder,M.blue,x,2.13,z,solid,.4,.66,.4);box(x-.15,1.17,z+.54,.12,.12,.18,M.gold);box(x+.15,1.17,z+.54,.12,.12,.18,M.blue);
    }
  }
  // 門在原座標：貼地法陣以一般混合和深色底圈保持亮底對比。
  const portalGroup=new T.Group();portalGroup.name='office-portals';scene.add(portalGroup);
  const rune=new T.RingGeometry(.85,1,40), portalMat=new T.MeshBasicMaterial({color:0xce62ff,side:T.DoubleSide});
  for(const [x,z] of DOORS) {
    flat(new T.RingGeometry(.8,1.06,40),M.ink,x,.025,z,1.55,1.55,portalGroup);
    flat(rune,portalMat,x,.03,z,1.55,1.55,portalGroup);
    flat(rune,M.gold,x,.035,z,1.14,1.14,portalGroup);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const o=flat(plane,M.ink,x+Math.cos(a)*1.3,.04,z+Math.sin(a)*1.3,.15,.15,portalGroup);o.rotation.z=a;}
  }
  const reflectionMat=new T.MeshBasicMaterial({map:glowTex,color:0xfff2c1,transparent:true,opacity:.2,depthWrite:false});
  for(const x of [-18,0,18])for(const z of [-18,0,18])flat(plane,reflectionMat,x,.008,z,5,8);
  const positions=new Float32Array(48*3), particlesGeo=new T.BufferGeometry();particlesGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const particles=new T.Points(particlesGeo,new T.PointsMaterial({color:0xffd166,size:.09,transparent:true,opacity:.85,depthWrite:false}));particles.frustumCulled=false;scene.add(particles);
  for(const group of [solid,walls,pillars,ceiling,portalGroup,rim])batch(group);
  // 合批後來源幾何不再被使用；清掉暫時共用池。
  for(const g of new Set([plane,unit,sphere,cylinder,archGeo,archFrame,ringGeo,rune,bannerGeo,gem,...geos.values()]))g.dispose();
  return {
    setTheme(dark) {
      paintFloor(dark);paintSky(dark);paintDome(dark);paintTerrace(dark);
      M.wall.color.set(dark?0x2fae7a:0x9fe0c0);M.trim.color.set(dark?0x2f8a64:0x5fb890);
      M.jade.color.set(dark?0x1fd08a:0x3fd89c);M.mint.color.set(dark?0xa8f0cc:0xd4f7e2);
    },
    setMode(top) {rim.visible=top;walls.visible=!top;ceiling.visible=!top;dome.visible=!top;pillars.scale.y=top?.6:1;},
    update(now) {
      portalMat.color.setHSL(.79+Math.sin(now*.7)*.018,.85,.62);
      for(let i=0;i<48;i++){const [x,z]=DOORS[Math.floor(i/6)],a=i*2.4+now*.15,t=(now*.16+i*.167)%1;positions[i*3]=x+Math.cos(a)*1.1;positions[i*3+1]=.15+t*3;positions[i*3+2]=z+Math.sin(a)*1.1;}
      particlesGeo.attributes.position.needsUpdate=true;
    },
  };
}
