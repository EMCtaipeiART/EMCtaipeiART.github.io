// 節慶場景共用的造型工具（跨年、過年用；聖誕版 xmas.js 有自己的一份）：
// 每種道具合併成「本體＋黑外框」兩個幾何，用 InstancedMesh 重複擺放，每種只花 2 個 draw call。
import * as THREE from 'three';
import {mergeGeometries} from '../character-studio/vendor/BufferGeometryUtils.js';

const EDGE = .018;   // 黑色外框粗細（世界單位）

export function festKit({scene, outlineMat, HULL_LAYER, FLAT, U, seed:seed0}){
  let seed = seed0; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const add = o => { o.userData.noShift = true; scene.add(o); return o; };
  const paint = (geo, color) => { const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const strip = g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o; };
  function kit(){
    const body = [], line = [];
    const put = (list, g, x, y, z, rx, ry, rz) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(g); };
    // make(t)：傳回幾何，t＝外框要往外長多少
    const part = (make, color, x = 0, y = 0, z = 0, edge = true, rx = 0, ry = 0, rz = 0) => { put(body, paint(make(0), color), x, y, z, rx, ry, rz); if (edge) put(line, strip(make(EDGE)), x, y, z, rx, ry, rz); };
    return {part,
      box:(w, h, d, color, x, y, z, edge = true, rx = 0, ry = 0, rz = 0) => part(t => new THREE.BoxGeometry(w + 2 * t, h + 2 * t, d + 2 * t), color, x, y, z, edge, rx, ry, rz),
      cyl:(r0, r1, h, color, x, y, z, edge = true, seg = 12, rx = 0, ry = 0, rz = 0) => part(t => new THREE.CylinderGeometry(r0 + t, r1 + t, h + 2 * t, seg), color, x, y, z, edge, rx, ry, rz),
      cone:(r, h, color, x, y, z, edge = true, seg = 10, rx = 0, ry = 0, rz = 0) => part(t => new THREE.ConeGeometry(r + t * 1.3, h + t * 2.6, seg), color, x, y, z, edge, rx, ry, rz),
      ball:(r, color, x, y, z, edge = true, sy = 1) => part(t => { const g = new THREE.SphereGeometry(r + t, 14, 10); g.scale(1, sy, 1); return g; }, color, x, y, z, edge),
      torus:(r, tube, color, x, y, z, edge = true, rx = 0) => part(t => new THREE.TorusGeometry(r, tube + t, 7, 20), color, x, y, z, edge, rx),
      done:() => ({body:mergeGeometries(body), line:line.length ? mergeGeometries(line) : null})};
  }
  const solidMat = FLAT ? new THREE.MeshLambertMaterial({vertexColors:true}) : new THREE.MeshStandardMaterial({vertexColors:true, roughness:.6, metalness:.05});
  const dummy = new THREE.Object3D();
  function scatter(k, list, shadow = true){   // list：[x, y, z, 大小, 轉角]（世界座標）
    if (!list.length) return;
    for (const [geo, mat, isLine] of [[k.body, solidMat, false], [k.line, outlineMat, true]]) {
      if (!geo) continue; const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, s = 1, r = 0], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      if (isLine) m.layers.set(HULL_LAYER); else { m.castShadow = shadow && !FLAT; m.receiveShadow = !FLAT; }
      m.computeBoundingSphere(); add(m);
    }
  }
  const piece = (parent, k, x = 0, y = 0, z = 0, mat = solidMat) => { const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.Mesh(k.body, mat); m.castShadow = !FLAT; g.add(m); if (k.line) { const l = new THREE.Mesh(k.line, outlineMat); l.layers.set(HULL_LAYER); g.add(l); } parent.add(g); return g; };
  // 透明的點選範圍（比模型大一點，手機也點得到）
  const hitBox = (parent, w, h, d, x = 0, y = h / 2, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({transparent:true, opacity:0, depthWrite:false})); m.position.set(x, y, z); m.userData.noMask = m.userData.noShift = true; m.userData.pickRoot = parent; parent.add(m); return m; };

  // ---------- 沿路線繞圈的東西：位置只看伺服器時間，每個人看到一樣；純外觀、沒有碰撞 ----------
  const walkers = [], at = new THREE.Vector3();
  const loopOf = (pts, ox = 0) => { const P = pts.map(([x, y]) => [(x + ox) * U, y * U]), L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); return {P, L, len:L.reduce((a, b) => a + b, 0)}; };
  function walker(g, route, speed, offset, pose, shy = true){ g.traverse(o => { o.userData.noShift = o.userData.noMask = true; }); add(g); const w = {g, route, speed, offset, pose, shy, ox:0, oz:0, hold:0, lag:0}; walkers.push(w); return w; }
  function moveWalkers(t, folk){
    for (const w of walkers) {
      if (w.hold) { if (t < w.hold) { w.pose(t); continue; } w.lag += w.speed * w.held; w.hold = 0; }   // 停在原地一下，再從同一個位置接著走，之後稍微加快追回進度（晚進來的人看到的位置才會一樣）
      if (w.lag > 0) w.lag = Math.max(0, w.lag - w.speed * .3 * Math.min(.1, Math.max(0, t - (w.t || t)))); w.t = t;
      const {P, L, len} = w.route; let d = ((t * w.speed + w.offset - w.lag) % len + len) % len, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; }
      const p = P[i], q = P[(i + 1) % P.length], f = d / L[i], dx = (q[0] - p[0]) / L[i], dz = (q[1] - p[1]) / L[i];
      at.set(p[0] + (q[0] - p[0]) * f, 0, p[1] + (q[1] - p[1]) * f);
      let sx = 0, sz = 0;   // 靠近人物時往旁邊讓一下（只影響自己畫面）
      if (w.shy) for (const c of folk) { if (!c.holder.visible || c.ride != null) continue; const ex = at.x - c.holder.position.x, ez = at.z - c.holder.position.z, near = 1.3 - Math.hypot(ex, ez); if (near > 0) { const side = (ex * -dz + ez * dx) >= 0 ? 1 : -1; sx += -dz * side * near * .8; sz += dx * side * near * .8; } }
      w.ox += (Math.max(-.8, Math.min(.8, sx)) - w.ox) * .08; w.oz += (Math.max(-.8, Math.min(.8, sz)) - w.oz) * .08;
      w.g.position.set(at.x + w.ox, 0, at.z + w.oz);
      const turn = Math.atan2(dx, dz) - w.g.rotation.y; w.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * .14;
      w.pose(t);
    }
  }
  const pause = (w, t, dur) => { w.hold = t + dur; w.held = dur; };

  // ---------- 串燈：燈泡分三組輪流明暗（InstancedMesh），電線是一條 LineSegments ----------
  function lights(colors, wireColor){
    const groups = [[], [], []], wire = []; let n = 0;
    const bulb = (x, y, z, s = 1) => { groups[n % 3].push([x, y, z, s, colors[n % colors.length]]); n++; };
    return {bulb,
      strand(ax, ay, az, bx, by, bz, sag, gap){   // 兩點之間垂一段燈串
        const len = Math.hypot(bx - ax, by - ay, bz - az), k = Math.max(2, Math.round(len / gap)); let px = ax, py = ay, pz = az;
        for (let i = 1; i <= k; i++) { const t = i / k, x = ax + (bx - ax) * t, y = ay + (by - ay) * t - Math.sin(t * Math.PI) * sag, z = az + (bz - az) * t; wire.push(px, py, pz, x, y, z); px = x; py = y; pz = z; if (i < k) bulb(x, y - .06, z); }
        bulb(bx, by - .02, bz);
      },
      done(){
        const geo = new THREE.IcosahedronGeometry(.07, 0), col = new THREE.Color();
        const mats = groups.filter(g => g.length).map(list => { const mat = new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false}), m = new THREE.InstancedMesh(geo, mat, list.length);
          list.forEach(([x, y, z, s, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col.set(c)); }); m.userData.noMask = true; m.computeBoundingSphere(); add(m); return mat; });
        const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({color:wireColor}))).userData.noMask = true;
        return ms => mats.forEach((m, i) => m.color.setScalar(ms == null ? 1.3 : 1.05 + .7 * Math.pow(Math.max(0, Math.sin(ms / 620 + i * Math.PI * 2 / 3)), 2)));
      }};
  }

  // ---------- 彩紙：一池小紙片，用完就回收 ----------
  function confetti(max, colors){
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .08), new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), max), P = []; let next = 0, live = 0;
    m.frustumCulled = false; m.userData.noMask = true; const col = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) { m.setMatrixAt(i, zero); m.setColorAt(i, col.set(colors[i % colors.length])); P.push({life:0}); }
    m.visible = false; add(m);
    return {
      burst(x, y, z, count, {speed = 4, up = 5, spread = 1} = {}){ for (let i = 0; i < count; i++) { const a = Math.random() * 6.283, v = Math.random() * speed, p = P[next]; next = (next + 1) % max;
        Object.assign(p, {x:x + (Math.random() - .5) * spread * .4, y, z:z + (Math.random() - .5) * spread * .4, vx:Math.cos(a) * v, vz:Math.sin(a) * v, vy:up * (.5 + Math.random() * .7), r:Math.random() * 6, w:3 + Math.random() * 7, life:2.6 + Math.random() * 1.2}); } m.visible = true; live = 4; },
      step(dt){ if (live <= 0) { m.visible = false; return; } live -= dt;
        P.forEach((p, i) => { if (p.life <= 0) return; p.life -= dt; const drag = Math.exp(-dt * 2.2); p.vx *= drag; p.vz *= drag; p.vy = Math.max(-1.5, p.vy - 9 * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(.03, p.y + p.vy * dt); if (p.y > .04) p.r += p.w * dt;
          if (p.life <= 0) { m.setMatrixAt(i, zero); return; } dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.y > .04 ? p.r : Math.PI / 2, p.r * .7, 0); dummy.scale.setScalar(Math.min(1, p.life * 2)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
        m.instanceMatrix.needsUpdate = true; }};
  }

  // ---------- 煙火：一池光點，爆開後往下墜、淡出（不閃爍） ----------
  function fireworks(max){
    const pos = new Float32Array(max * 3), col = new Float32Array(max * 4), P = Array.from({length:max}, () => ({life:0})); let next = 0, live = 0;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));   // 第四個值是透明度，淡出用
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({size:.42, map:new THREE.CanvasTexture(cv), vertexColors:true, transparent:true, depthWrite:false, toneMapped:false})); pts.frustumCulled = false; pts.visible = false; pts.userData.noMask = true; add(pts);
    const c = new THREE.Color();
    return {
      burst(x, y, z, color, {n = 90, speed = 5, life = 1.7, up = 0, ring = false, r = Math.random} = {}){ for (let i = 0; i < n; i++) { const p = P[next]; next = (next + 1) % max; const a = r() * 6.283, h = ring ? (r() - .5) * .25 : r() * 2 - 1, q = Math.sqrt(1 - h * h), v = speed * (ring ? 1 : .55 + r() * .5); c.set(r() < .18 ? 0xffffff : color);
        Object.assign(p, {x, y, z, vx:Math.cos(a) * q * v, vy:h * v + up, vz:Math.sin(a) * q * v, life:life * (.7 + r() * .4), full:life, r:c.r, g:c.g, b:c.b}); } live = Math.max(live, life + .8); pts.visible = true; },
      step(dt){ if (live <= 0) { pts.visible = false; return; } live -= dt; const drag = Math.exp(-dt * 1.7);
        P.forEach((p, i) => { if (p.life <= 0) { col[i * 4 + 3] = 0; return; } p.life -= dt; p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = Math.min(1, Math.max(0, p.life / p.full * 1.8)); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = k; });
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; }};
  }
  return {rnd, add, kit, solidMat, scatter, piece, hitBox, loopOf, walker, walkers, moveWalkers, pause, lights, confetti, fireworks, dummy};
}
