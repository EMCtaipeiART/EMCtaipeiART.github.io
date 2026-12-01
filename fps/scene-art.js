// 純顯示層：貼圖池、尺寸 UV、靜態佈景。不得新增碰撞物。
import { artURL, loadArt } from './art.js?v=4';
import { OBSTACLES, DOORS } from './data.js';
const T = window.THREE;

export function createArtLibrary(renderer) {
  const textures = new Map(), materials = new Map(), geometries = new Map();
  function texture(kind, id, key) {
    const url = artURL(kind, id, key);
    if (!textures.has(url)) textures.set(url, loadArt(kind, id, key).then(im => {
      if (!im) return null;
      // 640 / 768 / 515 等來源只在記憶體轉 POT，原檔不變；WebGL1 亦可 mipmap / repeat。
      const pot = n => 2 ** Math.ceil(Math.log2(n));
      let source = im;
      if (pot(im.width) !== im.width || pot(im.height) !== im.height) {
        source = document.createElement('canvas'); source.width = pot(im.width); source.height = pot(im.height);
        source.getContext('2d').drawImage(im, 0, 0, source.width, source.height);
      }
      const t = new T.Texture(source); t.wrapS = t.wrapT = T.RepeatWrapping;
      t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
      t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
      return t;
    }));
    return textures.get(url);
  }
  function material(id, color = 0xffffff, opts = {}, kind = 'scene', key) {
    const cacheKey = JSON.stringify([id, color, opts, kind, key]);
    if (materials.has(cacheKey)) return materials.get(cacheKey);
    const { unlit, ...rest } = opts;
    const m = new (unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ color, ...rest });
    // 未載入時保留底色；透明立牌／手持圖不顯示實心矩形。
    if (rest.transparent) m.opacity = 0;
    texture(kind, id, key).then(t => {
      if (!t) return;
      m.map = t; m.color.set(0xffffff); m.opacity = rest.opacity ?? 1; m.needsUpdate = true;
      m.userData.loaded = true;
      m.userData.onLoad?.();
    });
    materials.set(cacheKey, m); return m;
  }
  // BoxGeometry 六面分別按真實世界長寬換 UV，不把同張書櫃／木紋拉扁。
  function boxGeo(w, h, d, tileW = 1, tileH = tileW, topW = tileW, topD = tileH) {
    const key = [w, h, d, tileW, tileH, topW, topD].join('/');
    if (geometries.has(key)) return geometries.get(key);
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const at = f * 4 + i, top = f === 2 || f === 3;
      uv.setXY(at, uv.getX(at) * (top ? w / topW : (f < 2 ? d : w) / tileW), uv.getY(at) * (top ? d / topD : h / tileH));
    }
    geometries.set(key, g); return g;
  }
  return { texture, material, boxGeo };
}

// 同材質的靜態網格合批；保留牆／柱／天花板各自的可見性及縮放。
function batch(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map();
  for (const child of [...group.children]) {
    if (!child.isMesh) continue;
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrix);
    const parts = Array.isArray(child.material) ? g.groups : [{ start:0, count:g.attributes.position.count, materialIndex:0 }];
    for (const part of parts) {
      const mat = Array.isArray(child.material) ? child.material[part.materialIndex] : child.material;
      if (!byMat.has(mat)) byMat.set(mat, { position:[], normal:[], uv:[] });
      const arrays = byMat.get(mat);
      for (const k in arrays) {
        const attr = g.attributes[k], start = part.start * attr.itemSize, end = (part.start + part.count) * attr.itemSize;
        for (let i=start;i<end;i++) arrays[k].push(attr.array[i]);
      }
    }
    group.remove(child); g.dispose();
  }
  for (const [mat, arrays] of byMat) {
    const g = new T.BufferGeometry();
    for (const k in arrays) g.setAttribute(k, new T.Float32BufferAttribute(arrays[k], k === 'uv' ? 2 : 3));
    group.add(new T.Mesh(g, mat));
  }
}

export function buildOffice(scene, art, glowTex, shadowTex) {
  const solid = new T.Group(), walls = new T.Group(), pillars = new T.Group(), ceiling = new T.Group();
  scene.add(solid, walls, pillars, ceiling);
  const plane = new T.PlaneGeometry(1, 1), unit = new T.BoxGeometry(1, 1, 1);
  const plain = new Map();
  const paint = c => { if (!plain.has(c)) plain.set(c, new T.MeshLambertMaterial({ color: c })); return plain.get(c); };
  const put = (g, m, x, y, z, parent = solid) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
  const cube = (x, y, z, w, h, d, m, parent = solid) => { const o = put(unit, m, x, y + h / 2, z, parent); o.scale.set(w, h, d); return o; };
  const tile = (id, w, h, d, x, y, z, tw, th, parent = solid, topId = id, topW = tw, topD = th) => {
    const side = art.material(id, 0x42735a), top = art.material(topId, 0x42735a);
    return put(art.boxGeo(w, h, d, tw, th, topW, topD), [side, side, top, top, side, side], x, y + h / 2, z, parent);
  };
  const shadow = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: .65, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  function ao(x, z, w, d, y = .018) { const o = put(plane, shadow, x, y, z); o.rotation.x = -Math.PI / 2; o.scale.set(w + .8, d + .8, 1); }
  const floorMat = art.material('floor', 0x24543d);
  const floorGeo = new T.PlaneGeometry(144, 144), uv = floorGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 18);
  const floor = put(floorGeo, floorMat, 0, -.015, 0); floor.rotation.x = -Math.PI / 2;
  const darkWall = art.material('wall_dark', 0x163a2a), lightWall = art.material('wall_light', 0xd0e8da);
  const wallMeshes = [];
  const neon = new T.MeshBasicMaterial({ color:0x70f4c5, transparent:true, opacity:.6 });
  for (const [x, z, w, d] of [[0,-24.5,50,1],[0,24.5,50,1],[-24.5,0,1,48],[24.5,0,1,48]]) {
    // 每張壁畫固定世界比例 21:9，6m 高 / 14m 寬。
    const o = put(art.boxGeo(w, 6, d, 14, 6), darkWall, x, 3, z, walls); wallMeshes.push(o);
    cube(x, 0, z, w + .04, .16, d + .04, paint(0x77552d), walls);
    cube(x, 5.86, z, w + .06, .14, d + .06, paint(0x5c3d22), walls);
    cube(x, 1.7, z, w + .08, .025, d + .08, neon, walls);
    ao(x, z, w + 1.6, d + 1.6);
  }
  const cg = new T.PlaneGeometry(48, 48), cuv = cg.attributes.uv;
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * 8, cuv.getY(i) * 8);
  const roof = put(cg, art.material('ceiling', 0x163a2a), 0, 6, 0, ceiling); roof.rotation.x = Math.PI / 2;
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 64;
  const ctx = sc.getContext('2d'); ctx.fillStyle = '#133f49'; ctx.fillRect(0,0,128,64);
  ctx.fillStyle = '#51c9c4'; ctx.fillRect(3,3,122,7); ctx.fillStyle = '#eaffd6';
  for (let i=0;i<5;i++) ctx.fillRect(8,18+i*8,40+(i*17)%50,3);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(97,22,18,28);
  const screen = new T.MeshBasicMaterial({ map:new T.CanvasTexture(sc), side:T.DoubleSide });
  // 櫃子頂面蓋一片素色木板（正面貼圖鋪在頂面會很怪）
  function lid(x, y, z, w, d) { cube(x, y - .01, z, w + .04, .09, d + .04, paint(0x9a6a3c)); }
  for (const b of OBSTACLES) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
    ao(x, z, w, d);
    if (b.kind === 'desk') {
      const along = w > d, len = Math.max(w, d), depth = Math.min(w, d);
      // 桌腳、抽屜與桌面全部落在原有碰撞範圍內。
      for (const s of [-1, 1]) {
        const px = x + (along ? s * (w / 2 - .45) : 0), pz = z + (along ? 0 : s * (d / 2 - .45));
        tile('desk_side', along ? .8 : w * .9, b.h - .12, along ? d * .9 : .8, px, 0, pz, (b.h - .12) * 1.5, b.h - .12);
        cube(px, 0, pz, along ? .7 : w * .8, .08, along ? d * .8 : .7, paint(0x654b34));
      }
      const desk = tile('desk_side', len, .12, depth, x, b.h - .12, z, 1.8, 1.2, solid, 'desk_top', depth * 1.5, depth);
      desk.rotation.y = along ? 0 : Math.PI / 2;
      for (const s of [-.24, .24]) {
        const px = x + (along ? s * w : 0), pz = z + (along ? 0 : s * d);
        cube(px, b.h, pz, .18, .18, .18, paint(0x6f8580));
        cube(px, b.h + .16, pz, along ? .8 : .08, .45, along ? .08 : .8, paint(0x193e35));
        const monitor = put(plane, screen, px + (along ? 0 : -.045), b.h + .39, pz + (along ? .045 : 0));
        monitor.scale.set(.72, .37, 1); monitor.rotation.y = along ? 0 : -Math.PI / 2;
        cube(px, b.h, pz + (along ? .32 : 0), along ? .65 : .22, .025, along ? .22 : .65, paint(0xc2d0b3));
      }
    } else if (b.kind === 'sofa') {
      tile('sofa', w, b.h * .62, d, x, 0, z, 1.5, 1.5);
      tile('sofa', w, b.h * .38, .25, x, b.h * .62, z + .45, 1.5, 1.5);
      for (const s of [-1,1]) tile('sofa', .24, b.h, d, x + s * (w / 2 - .12), 0, z, 1.5, 1.5);
    } else if (b.kind === 'pillar') tile('pillar', w, b.h, d, x, 0, z, b.h * 2 / 3, b.h, pillars, 'floor');
    else {
      tile('cabinet', w, b.h, d, x, 0, z, b.h, b.h);
      lid(x, b.h, z, w, d);
      prop(x > 0 ? 'p_printer' : 'p_boxes', x, b.h + .08, z, 1.25);
    }
  }
  function prop(id, x, y, z, h) {
    const m = art.material(id, 0xffffff, { transparent: true, alphaTest: .08, side: T.DoubleSide });
    const o = put(plane, m, x, y + h / 2, z); o.scale.set(h, h, 1); o.rotation.y = x > 0 ? -.35 : .35;
    ao(x, z, h * .65, h * .45, y + .02);
  }
  // 所有落地立牌都在競技場外（|x| 或 |z| >= 27）；不佔通道、出生門或玩家可走空間。
  for (const s of [-1,1]) for (const a of [-19,-8,8,19]) {
    prop(a < 0 ? 'p_plant' : 'p_cooler', s * 28, 0, a, 3.2);
    prop(a < 0 ? 'p_chair' : 'p_boxes', a, 0, s * 28, 2.7);
    tile('cabinet', 3.2, 2.6, 1.6, s * 32, 0, a, 2.6, 2.6);
    lid(s * 32, 2.6, a, 3.2, 1.6);
  }
  const lightPools = new T.Group(); scene.add(lightPools);
  const warm = new T.MeshBasicMaterial({ map: glowTex, color: 0xffce76, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false });
  const cool = warm.clone(); cool.color.set(0x49e2ca); cool.opacity = .12;
  for (const x of [-16,0,16]) for (const z of [-16,0,16]) {
    const o = put(plane, warm, x, .026, z, lightPools); o.rotation.x = -Math.PI / 2; o.scale.set(11, 8, 1);
  }
  for (const s of [-1,1]) for (const z of [-16,0,16]) {
    const o = put(plane, cool, s * 21, .03, z, lightPools); o.rotation.x = -Math.PI / 2; o.rotation.z = s * .32; o.scale.set(5, 9, 1);
  }
  const portalMat = art.material('portal', 0xffffff, { unlit: true, transparent: true, depthWrite: false, side: T.DoubleSide });
  const portals = DOORS.map(([x,z]) => { const o = put(plane, portalMat, x, .045, z); o.rotation.x = -Math.PI / 2; o.scale.set(3.2,3.2,1); return o; });
  // 一個 Points draw call，固定 48 顆循環粒子，沒有持續分配。
  const positions = new Float32Array(DOORS.length * 6 * 3), particlesGeo = new T.BufferGeometry();
  particlesGeo.setAttribute('position', new T.BufferAttribute(positions, 3));
  const particles = new T.Points(particlesGeo, new T.PointsMaterial({ map: glowTex, color: 0xd68bff, size: .2, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); particles.frustumCulled = false; scene.add(particles);
  // 只合批不需動畫的物件；法陣保留獨立 transform。
  for (const p of portals) solid.remove(p);
  batch(solid); batch(lightPools); batch(pillars);
  for (const p of portals) scene.add(p);
  let isDark = true;
  function setTheme(dark) {
    isDark = dark;
    const paintFloor = () => floorMat.color.set(floorMat.userData.loaded ? (isDark ? 0x74ab8c : 0xd5ebd6) : (isDark ? 0x24543d : 0xaed8c0));
      paintFloor();
    floorMat.userData.onLoad = paintFloor;
    for (const o of wallMeshes) o.material = dark ? darkWall : lightWall;
    neon.opacity = dark ? .6 : .15;
    warm.opacity = dark ? .19 : .08; cool.opacity = dark ? .16 : .05;
  }
  return {
    setTheme,
    setMode(top) { walls.scale.y = top ? .14 : 1; pillars.scale.y = top ? .6 : 1; ceiling.visible = !top; },
    update(now) {
      for (const p of portals) p.rotation.z = now * .16;
      if (portalMat.userData.loaded) portalMat.opacity = .8 + Math.sin(now * 2.3) * .17;
      for (let i = 0; i < positions.length / 3; i++) {
        const [x,z] = DOORS[Math.floor(i / 6)], a = i * 2.4 + now * .3, t = (now * .35 + i * .167) % 1;
        positions[i * 3] = x + Math.cos(a) * (1 - t) * 1.2;
        positions[i * 3 + 1] = .15 + t * 2.8;
        positions[i * 3 + 2] = z + Math.sin(a) * (1 - t) * 1.2;
      }
      particlesGeo.attributes.position.needsUpdate = true;
    },
  };
}
