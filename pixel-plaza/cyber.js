// 跨年場景露台外的賽博龐克城市：霓虹大樓（窗戶、燈條、屋頂線都由著色器畫）、招牌、全息投影、飛行車。
// 純背景：沒有碰撞、不能點；位置只由固定亂數與伺服器時間決定，每個人看到一樣。
import * as THREE from 'three';
import {mergeGeometries} from '../character-studio/vendor/BufferGeometryUtils.js';

const STREET = 5.4;   // 露台與第一排大樓之間留一條街，給飛行車走
const NEON = ['#19e6ff', '#ff2fa0', '#ffb52e', '#8f5bff', '#2dffb0'];
const TALL = ['深夜拉麵', '字體專賣', '截稿飯店', '靈感當鋪', '過稿大樓', '圖層診所', '珍奶二四', '加班戲院'];
const WIDE = [['HAPPY', '2027'], ['改稿', '到此為止'], ['EMC', 'NEO TAIPEI'], ['最終版', 'v27 FINAL']];

export function createCyber({add, canvasTex, FONT, decks, small, still}){   // decks：[[x0, x1, z0, z1], …] 每層樓露台外緣
  let seed = 2027; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const plain = m => { m.userData.noMask = m.userData.noShift = true; add(m); return m; };

  // ---------- 大樓：一整批合併成一個網格 ----------
  const uni = {time:{value:0}, day:{value:0}, haze:{value:new THREE.Color()}};
  const cityMat = new THREE.ShaderMaterial({uniforms:uni,
    vertexShader:`attribute vec4 face; attribute vec4 info; varying vec4 vF, vI; varying vec3 vP; varying float vUp;
      void main(){ vF = face; vI = info; vP = position; vUp = normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader:`uniform float time, day; uniform vec3 haze; varying vec4 vF, vI; varying vec3 vP; varying float vUp;
      float h1(vec2 p){ p = fract(p * vec2(.1031, .1030) + .137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
      vec3 neon(float k){ k = floor(fract(k) * 5.0); return k < 1.0 ? vec3(.02, .78, 1.0) : k < 2.0 ? vec3(1.0, .05, .36) : k < 3.0 ? vec3(1.0, .42, .05) : k < 4.0 ? vec3(.3, .12, 1.0) : vec3(.05, 1.0, .45); }
      float box(vec2 f, vec2 a, vec2 b){ vec2 w = fwidth(f) + .001, s = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return s.x * s.y; }
      void main(){
        float kind = vI.x, s = vI.y, far = vI.z; vec2 e = vec2(vF.z - abs(vF.x), vF.w - abs(vF.y));   // e：離這一面邊緣多遠
        vec3 a = neon(s), b = neon(s * 7.7 + .37), wall = mix(vec3(.010, .014, .040), vec3(.032, .018, .075), fract(s * 13.0)) * (1.0 + day * 2.6), c = wall;
        if (vUp > .5) {   // 屋頂：深色鋼板＋邊緣霓虹線
          vec2 g = abs(fract(vF.xy / .62) - .5); c = wall * (2.1 - .9 * step(.45, max(g.x, g.y)));
          if (kind < 4.0) { float r = min(e.x, e.y); c += a * (box(vec2(r, .5), vec2(.05, 0.0), vec2(.12, 1.0)) * 1.5 + exp(-r * 5.5) * .28);
            if (fract(s * 31.0) > .66) { float d = length(vF.xy); c += b * box(vec2(d, .5), vec2(.42, 0.0), vec2(.5, 1.0)) * 1.1; } }
        } else if (kind < 4.0) {
          float v = vP.y + 40.0, u = vF.x + 20.0, top = e.y; c *= .8 + .5 * smoothstep(-9.0, 3.0, vP.y);
          if (kind < 1.0) { vec2 q = vec2(u / .3, v / .36), id = floor(q); float r = h1(id + s * 91.0), on = step(r, .42); vec3 w = r < .2 ? a : r < .32 ? vec3(1.0, .62, .26) : b; float fl = r > .4 ? .55 + .45 * sin(time * 2.0 + r * 900.0) : 1.0; c += box(fract(q), vec2(.2, .22), vec2(.8, .74)) * mix(wall * 1.4, w * .8 * fl, on); }
          else if (kind < 2.0) { float row = floor(v / .5), sg = h1(vec2(floor((u + row * .37) / 1.1), row) + s * 57.0); c += box(vec2(fract(v / .5), .5), vec2(.3, 0.0), vec2(.62, 1.0)) * (sg < .55 ? mix(a, vec3(.7, .85, 1.0), .25) * .75 : sg < .66 ? b * .9 : wall * 1.5); }
          else if (kind < 3.0) { float col = floor(u / .56), run = fract(v * .07 - time * .11 + h1(vec2(col, s * 40.0))); c += box(vec2(fract(u / .56), .5), vec2(.38, 0.0), vec2(.56, 1.0)) * mix(a, b, step(.7, h1(vec2(col, 3.0 + s)))) * (.22 + 1.1 * smoothstep(.72, 1.0, run)); vec2 q = vec2(u / .56, v / .3); c += box(fract(q), vec2(.64, .3), vec2(.94, .7)) * step(h1(floor(q) + s * 33.0), .3) * vec3(1.0, .7, .36) * .55; }
          else { vec2 q = vec2(u / .95, v / .7), f = abs(fract(q) - .5); c *= 1.35 - .8 * step(.465, max(f.x, f.y)); float r = h1(floor(q) + s * 71.0); c += box(fract(q), vec2(.18, .3), vec2(.82, .46)) * step(r, .3) * (r < .15 ? a : b) * .95; }
          if (fract(s * 17.0) > .45) c += a * box(vec2(e.x, .5), vec2(.03, 0.0), vec2(.09, 1.0)) * 1.3;   // 轉角燈條
          c += a * box(vec2(top, .5), vec2(.03, 0.0), vec2(.1, 1.0)) * 1.4 + a * exp(-top * 2.6) * .1;
        } else if (kind > 4.5) c = a * (.35 + .65 * step(.5, fract(time * .5 + s)));   // 天線警示燈
        else c = wall * 1.7;
        float low = smoothstep(-3.0, -17.0, vP.y); c = mix(c, haze, max(low * .82, far * .5));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`});
  const parts = [], box = (x, z, w, d, y0, y1, kind, s, far) => { const g = new THREE.BoxGeometry(w, y1 - y0, d), uv = g.attributes.uv, f = new Float32Array(96), n = new Float32Array(96);
    for (let i = 0; i < 24; i++) { const k = i >> 2, W = k < 2 ? d : w, H = k === 2 || k === 3 ? d : y1 - y0; f.set([(uv.getX(i) - .5) * W, (uv.getY(i) - .5) * H, W / 2, H / 2], i * 4); n.set([kind, s, far, 0], i * 4); }
    g.setAttribute('face', new THREE.BufferAttribute(f, 4)); g.setAttribute('info', new THREE.BufferAttribute(n, 4)); g.deleteAttribute('uv'); g.translate(x, (y0 + y1) / 2, z); parts.push(g); };
  const FOOT = -20, spots = [], holo = [];
  decks.forEach(([x0, x1, z0, z1], f) => {
    for (let gx = x0 - 30; gx <= x1 + 30; gx += 5) for (let gz = z0 - 38; gz <= z1 + 18; gz += 5.2) {
      const x = gx + (rnd() - .5) * 1.1, z = gz + (rnd() - .5) * 1.1, w = 2.7 + rnd() * 1.4, d = 2.6 + rnd() * 1.2, r = rnd(), s = rnd(), kind = Math.floor(rnd() * 4), pick = rnd();
      if (x > x0 - STREET - w / 2 && x < x1 + STREET + w / 2 && z > z0 - STREET - d / 2 && z < z1 + STREET + d / 2) continue;
      const north = Math.max(0, z0 - STREET - z), south = z > z1, out = Math.max(x0 - x, x - x1, z0 - z, 0), far = Math.min(1, Math.max(0, out - 12) / 30);
      const top = south ? -8 + r * 3.5 : north ? -2.6 + north * .2 + r * 4.4 : -4.6 + Math.max(0, out - 8) * .16 + r * 3.4;   // 北邊越遠越高，南邊壓低不擋鏡頭
      const tiers = 1 + Math.floor(pick * 2.99); let y = top, tw = w, td = d;
      box(x, z, w, d, FOOT, top, kind, s, far);
      for (let i = 1; i < tiers && !south; i++) { const h = .8 + rnd() * 1.5; tw *= .7; td *= .7; box(x, z, tw, td, y, y + h, (kind + i) % 4, s, far); y += h; }
      if (rnd() < .55 && !south) { const h = .9 + rnd() * 1.6; box(x + tw * .2, z - td * .2, .07, .07, y, y + h, 4, s, far); box(x + tw * .2, z - td * .2, .16, .16, y + h, y + h + .16, 5, s, far); }
      if (rnd() < .7) for (const q of [-.28, .1]) box(x + q * tw, z + td * .24, tw * .22, td * .2, y, y + .26, 4, s, far);
      if (!south && out < 26) spots.push({x, z, w, d, top, y, tiers, out, f, front:z + d / 2});
    }
  });
  const city = plain(new THREE.Mesh(mergeGeometries(parts), cityMat)); city.frustumCulled = false;
  // 街底的光：讓大樓之間看起來有深度
  const street = new THREE.MeshBasicMaterial({color:0xff2fa0}); decks.forEach(([x0, x1, z0, z1]) => { const m = plain(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 76, z1 - z0 + 76).rotateX(-Math.PI / 2), street)); m.position.set((x0 + x1) / 2, -19, (z0 + z1) / 2 - 8); });

  // ---------- 霓虹招牌：八面直招＋四面大看板，共用一張貼圖 ----------
  const signTex = canvasTex(1024, 1024, g => {
    const glow = (text, x, y, size, color) => { g.font = '900 ' + size + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 26; g.fillStyle = color; g.fillText(text, x, y); g.shadowBlur = 8; g.fillStyle = '#fff'; g.globalAlpha = .82; g.fillText(text, x, y); g.globalAlpha = 1; g.shadowBlur = 0; };
    const frame = (x, y, w, h, color) => { g.fillStyle = '#0c0a24'; g.fillRect(x, y, w, h); g.shadowColor = color; g.shadowBlur = 16; g.strokeStyle = color; g.lineWidth = 7; g.strokeRect(x + 11, y + 11, w - 22, h - 22); g.shadowBlur = 0; };
    TALL.forEach((t, i) => { const c = NEON[i % 5]; frame(i * 128, 0, 128, 512, c); [...t].forEach((ch, j) => glow(ch, i * 128 + 64, 76 + j * 120, 88, NEON[(i + (j ? 0 : 1)) % 5])); });
    WIDE.forEach(([a, b], i) => { const x = i % 2 * 512, y = 512 + (i >> 1) * 256, c = NEON[(i * 2 + 1) % 5], c2 = NEON[(i * 2 + 2) % 5]; frame(x, y, 512, 256, c); for (let k = 0; k < 256; k += 6) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(x + 16, y + k, 480, 2); } glow(a, x + 256, y + 82, 84, c2); glow(b, x + 256, y + 176, b.length > 7 ? 64 : 86, c); }); });
  const signs = [], poles = [], plane = (w, h, x, y, z, u0, v0, u1, v1) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); g.translate(x, y, z); signs.push(g); };
  const taken = []; const nT = [0, 3], nW = [0, 1], used = [], fresh = (i, n, p) => { for (let k = 0; k < n; k++, i++) if (!used.some(u => u.n === n && u.i === i % n && Math.hypot(u.x - p.x, u.z - p.z) < 22)) break; used.push({n, i:i % n, x:p.x, z:p.z}); return i % n; };   // 附近不出現同一面招牌
  for (const p of spots.sort((a, b) => a.out - b.out)) { if (taken.some(q => q.f === p.f && Math.hypot(q.x - p.x, q.z - p.z) < 6.5)) continue; taken.push(p);
    if (p.tiers === 1 && (nT[p.f] + nW[p.f]) % 2) { const i = fresh(nW[p.f]++, 4, p), y = p.top + 1.55, x = p.x, z = p.front - .4; plane(3.7, 1.85, x, y, z, i % 2 * .5, .25 - (i >> 1) * .25, i % 2 * .5 + .5, .5 - (i >> 1) * .25); for (const q of [-1.3, 1.3]) poles.push(new THREE.BoxGeometry(.1, 1.1, .1).translate(x + q, p.top + .4, z - .12)); poles.push(new THREE.BoxGeometry(3.8, 1.95, .1).translate(x, y, z - .07)); }
    else { const i = fresh(nT[p.f]++, 8, p), up = p.out < 14 ? 1.5 : -1.2, x = p.x + p.w * .5 - .1, y = p.top + up, z = p.front + .14; plane(1, 4, x, y, z, i / 8, .5, (i + 1) / 8, 1); poles.push(new THREE.BoxGeometry(1.08, 4.08, .12).translate(x, y, z - .08)); } }
  const signMat = new THREE.MeshBasicMaterial({map:signTex, toneMapped:false}); plain(new THREE.Mesh(mergeGeometries(signs), signMat)); plain(new THREE.Mesh(mergeGeometries(poles), new THREE.MeshBasicMaterial({color:0x17133a})));

  // ---------- 全息投影：錦鯉繞著露台游、2027 光環 ----------
  const holoMat = map => new THREE.MeshBasicMaterial({map, transparent:true, opacity:.85, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, toneMapped:false});
  const scan = (g, w, h) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.32)'; for (let y = 0; y < h; y += 7) g.fillRect(0, y, w, 2); g.globalCompositeOperation = 'source-over'; };
  const koiTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ff2fa0'); gr.addColorStop(.45, '#ff8a4a'); gr.addColorStop(1, '#19e6ff'); g.fillStyle = gr; g.globalAlpha = .92;
    const body = () => { g.beginPath(); g.moveTo(478, 128); g.bezierCurveTo(440, 62, 300, 52, 150, 116); g.bezierCurveTo(110, 92, 70, 40, 22, 34); g.bezierCurveTo(52, 82, 62, 106, 66, 130); g.bezierCurveTo(60, 160, 46, 190, 18, 226); g.bezierCurveTo(76, 214, 116, 168, 150, 142); g.bezierCurveTo(300, 206, 440, 194, 478, 128); g.closePath(); };
    body(); g.fill(); for (const [a, b, c, d, e, f] of [[340, 74, 300, 8, 214, 26], [350, 184, 330, 246, 250, 238]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.quadraticCurveTo(e + 20, (b + f) / 2, e + 6, b + (b < 128 ? 6 : -6)); g.fill(); }
    g.globalAlpha = .95; g.lineWidth = 5; g.strokeStyle = '#eaffff'; body(); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,.6)'; for (let x = 180; x < 390; x += 26) for (let y = 92; y < 172; y += 22) { g.beginPath(); g.arc(x + (y % 44 ? 12 : 0), y, 13, -1.4, 1.4); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(436, 112, 10, 0, 7); g.fill(); scan(g, w, h); });
  const ringTex = canvasTex(2048, 128, (g, w, h) => { g.font = '900 92px ' + FONT; g.textBaseline = 'middle'; g.textAlign = 'center'; g.shadowBlur = 14; ['2027', 'HAPPY NEW YEAR', '新年快樂', 'NEO TAIPEI'].forEach((t, i) => { g.fillStyle = g.shadowColor = NEON[[0, 1, 0, 1][i]]; g.fillText(t, [150, 720, 1290, 1770][i], h / 2 + 4, 700); }); g.shadowBlur = 0; g.fillStyle = '#19e6ff'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); scan(g, w, h); });
  decks.forEach(([x0, x1, z0], f) => { const mid = (x0 + x1) / 2;
    for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(7.4, 3.7, 18, 1).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), m = plain(new THREE.Mesh(g, holoMat(koiTex))); m.material.blending = THREE.NormalBlending; m.renderOrder = 4; holo.push({m, koi:true, lane:f, i, base:g.attributes.position.array.slice()}); }
    const m = plain(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.5, 48, 1, true), holoMat(ringTex))); m.renderOrder = 4; m.material.side = THREE.FrontSide; m.position.set(mid, 2.6, z0 - 6.5); holo.push({m, ph:f}); });

  // ---------- 飛行車：沿著露台外的街道和高空航道繞圈 ----------
  const tint = (g, c, a = 1) => { const n = g.attributes.position.count, q = new THREE.Color(c), v = new Float32Array(n * 4); for (let i = 0; i < n; i++) v.set([q.r, q.g, q.b, a], i * 4); g.setAttribute('color', new THREE.BufferAttribute(v, 4)); g.deleteAttribute('uv'); return g; }, bx = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const carGeo = mergeGeometries([bx(.62, .2, 1.3, 0, 0, 0, 0x5a4fd0), bx(.5, .18, .62, 0, .18, -.06, 0x1b6f9c), bx(.52, .04, .5, 0, .28, -.06, 0xb9a8ff), bx(.16, .08, .06, -.2, .01, .66, 0xffffff), bx(.16, .08, .06, .2, .01, .66, 0xffffff), bx(.56, .07, .06, 0, .03, -.66, 0xff2350), bx(.68, .04, 1.1, 0, -.12, 0, 0x19e6ff)]);
  const trailGeo = (() => { const g = new THREE.PlaneGeometry(.6, 4.4).rotateX(-Math.PI / 2).translate(0, .02, -2.8), v = new Float32Array(16); for (let i = 0; i < 4; i++) v.set([1, 1, 1, g.attributes.position.getZ(i) > -2 ? .85 : 0], i * 4); g.setAttribute('color', new THREE.BufferAttribute(v, 4)); return g; })();
  const LANES = decks.flatMap(([x0, x1, z0, z1]) => [[2, -.5, 1, 4.2], [3.8, -2.2, -1, 5.2], [11, 4.4, 1, 6.4]].map(([o, y, dir, v]) => { const a = x0 - o, b = x1 + o, c = z0 - o, d = z1 + o; return {P:[[a, c], [b, c], [b, d], [a, d]], L:[b - a, d - c, b - a, d - c], len:2 * (b - a + d - c), y, dir, v}; }));
  const PER = small ? 9 : 16, cars = new THREE.InstancedMesh(carGeo, new THREE.MeshBasicMaterial({vertexColors:true, toneMapped:false}), LANES.length * PER), trails = new THREE.InstancedMesh(trailGeo, new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, toneMapped:false}), LANES.length * PER);
  for (const m of [cars, trails]) { m.frustumCulled = false; plain(m); } const gaps = Array.from({length:LANES.length * PER}, () => (rnd() - .5) * .7); { const c = new THREE.Color(); for (let i = 0; i < trails.count; i++) trails.setColorAt(i, c.set(NEON[Math.floor(rnd() * 5)])); }
  const o = new THREE.Object3D();
  const along = (l, s) => { s = (s % l.len + l.len) % l.len; let q = 0; while (q < 3 && s > l.L[q]) s -= l.L[q++];   // 沿航道走 s 的位置與方向；轉角提早轉向並切內側
    const L = l.L[q], [ax, az] = l.P[q], [bx, bz] = l.P[(q + 1) % 4], R = 2.2, u = s / L; let x = ax + (bx - ax) * u, z = az + (bz - az) * u, h = Math.atan2(bx - ax, bz - az);
    const cut = (k, [tx, tz], fx, fz, dir) => { const ex = tx - fx, ez = tz - fz, m = Math.hypot(ex, ez); h -= dir * k * Math.PI / 2; x += ex / m * k * k * R; z += ez / m * k * k * R; };
    if (L - s < R) cut((1 - (L - s) / R) / 2, l.P[(q + 2) % 4], bx, bz, 1); else if (s < R) cut((1 - s / R) / 2, l.P[(q + 3) % 4], ax, az, -1); return [x, z, h]; };
  function drive(T){ LANES.forEach((l, k) => { for (let i = 0; i < PER; i++) { const n = k * PER + i, [x, z, h] = along(l, (i + gaps[n]) / PER * l.len + T * l.v * l.dir);
      o.position.set(x, l.y + Math.sin(T * 1.3 + n) * .12, z); o.rotation.set(0, h + (l.dir < 0 ? Math.PI : 0), 0); o.updateMatrix(); cars.setMatrixAt(n, o.matrix); trails.setMatrixAt(n, o.matrix); } }); cars.instanceMatrix.needsUpdate = trails.instanceMatrix.needsUpdate = true; }
  function swim(T){ for (const h of holo) { if (!h.koi) { h.m.rotation.y = -T * .22 + h.ph; h.m.position.y = 2.6 + Math.sin(T * .6 + h.ph) * .25; continue; }
      const l = LANES[h.lane * 3 + 1], [x, z, a] = along(l, (h.i / 3 + .04) * l.len + T * 1.5), w = T * .8 + h.i * 2; h.m.position.set(x + Math.cos(a) * Math.sin(w) * .5, 1.7 + Math.sin(T * .7 + h.i) * .4, z - Math.sin(a) * Math.sin(w) * .5); h.m.rotation.y = a + Math.cos(w) * .16;
      const p = h.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = h.base[i * 3 + 2]; p.setX(i, h.base[i * 3] + Math.sin(T * 3.2 + f * .9) * .16 * (1.4 - f / 3.7)); } p.needsUpdate = true; h.m.material.opacity = .8 + .14 * Math.sin(T * 1.7 + h.i); } }
  let first = true;
  return {
    theme(dark){ uni.day.value = dark ? 0 : 1; uni.haze.value.set(dark ? 0x5a1a8c : 0xc04a9c); street.color.set(dark ? 0xa81f86 : 0xff6aa8); first = true; },
    update(t){ if (still && !first) return; first = false; const T = still ? 40 : t / 1000 % 36000; uni.time.value = T % 600; drive(T); swim(T); }
  };
}
