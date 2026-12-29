// 節慶場景共用的造型工具（跨年、過年用；聖誕版 xmas.js 有自己的一份）：
// 每種道具合併成「本體＋黑外框」兩個幾何，用 InstancedMesh 重複擺放，每種只花 2 個 draw call。
import * as THREE from 'three';
import {mergeGeometries} from '../character-studio/vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../character-studio/vendor/RoundedBoxGeometry.js';

const EDGE = .018;   // 黑色外框粗細（世界單位）

// 材質：依顏色與形狀決定 [粗糙度, 金屬感]，寫進頂點，整組道具仍然只用一個材質（不增加 draw call）
const METAL = {0xffc733:.24, 0xd98a1a:.28, 0xffc93c:.24, 0xffdc6a:.26, 0xe0a030:.3, 0xc9cfe0:.18, 0xffd04a:.24}, GLASS = {0x2c8a55:.07, 0xe9f4ff:.05, 0xffe08a:.1}, WOOD = [0x8a5a34, 0x5d3a20, 0xa8703c];
const finish = (color, shape) => color in METAL ? [METAL[color], .92] : color in GLASS ? [GLASS[color], 0] : WOOD.includes(color) ? [.62, 0] : [shape === 'ball' ? .24 : shape === 'cyl' ? .34 : .42, 0];

export function festKit({scene, outlineMat, HULL_LAYER, FLAT, U, seed:seed0, renderer, soft = []}){   // soft：不要亮面的顏色（羊毛、皮膚、布）
  const fine = matchMedia('(pointer: coarse)').matches ? 1 : 1.25, round = (n, r = 1) => n < 8 ? n : r < .09 ? 8 : Math.round(Math.max(n, 14) * fine);   // 圓形的面數；手機少一點
  let seed = seed0; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const add = o => { o.userData.noShift = true; scene.add(o); return o; };
  const paint = (geo, color, shape) => { const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3), q = new Float32Array(n * 2), [rough, metal] = soft.includes(color) ? [.95, 0] : finish(color, shape); for (let i = 0; i < n; i++) { c.toArray(a, i * 3); q[i * 2] = rough; q[i * 2 + 1] = metal; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('pbr', new THREE.BufferAttribute(q, 2)); return g; };
  const strip = g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o; };
  function kit(){
    const body = [], line = [];
    const put = (list, g, x, y, z, rx, ry, rz) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(g); };
    // make(t)：傳回幾何，t＝外框要往外長多少
    const part = (make, color, x = 0, y = 0, z = 0, edge = true, rx = 0, ry = 0, rz = 0, shape = '') => { put(body, paint(make(0), color, shape), x, y, z, rx, ry, rz); if (edge) put(line, strip(make(EDGE)), x, y, z, rx, ry, rz); };
    return {part,
      box:(w, h, d, color, x, y, z, edge = true, rx = 0, ry = 0, rz = 0) => part(t => !t && Math.min(w, h, d) > .07 && Math.max(w, h, d) > .25 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(.045, Math.min(w, h, d) * .3)) : new THREE.BoxGeometry(w + 2 * t, h + 2 * t, d + 2 * t), color, x, y, z, edge, rx, ry, rz),
      cyl:(r0, r1, h, color, x, y, z, edge = true, seg = 12, rx = 0, ry = 0, rz = 0) => part(t => new THREE.CylinderGeometry(r0 + t, r1 + t, h + 2 * t, round(seg, Math.max(r0, r1)), 1, Math.max(r0, r1) < .03 && !t), color, x, y, z, edge, rx, ry, rz, 'cyl'),
      cone:(r, h, color, x, y, z, edge = true, seg = 10, rx = 0, ry = 0, rz = 0) => part(t => new THREE.ConeGeometry(r + t * 1.3, h + t * 2.6, round(seg, r)), color, x, y, z, edge, rx, ry, rz, 'cyl'),
      ball:(r, color, x, y, z, edge = true, sy = 1) => part(t => { const g = new THREE.SphereGeometry(r + t, r > .2 ? round(16) : r > .09 ? 12 : 8, r > .2 ? round(14) - 4 : r > .09 ? 8 : 6); g.scale(1, sy, 1); return g; }, color, x, y, z, edge, 0, 0, 0, 'ball'),
      torus:(r, tube, color, x, y, z, edge = true, rx = 0) => part(t => new THREE.TorusGeometry(r, tube + t, 7, 24), color, x, y, z, edge, rx, 0, 0, 'cyl'),
      done:() => ({body:mergeGeometries(body), line:line.length ? mergeGeometries(line) : null})};
  }
  const solidMat = FLAT ? new THREE.MeshLambertMaterial({vertexColors:true}) : new THREE.MeshStandardMaterial({vertexColors:true, roughness:.6, metalness:.05});
  // 節慶用的環境反射：幾盞柔光箱＋粉、藍、金色光，讓金屬、玻璃、氣球有乾淨的高光
  let env = null;
  if (!FLAT && renderer) { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), panel = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k), side:THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({color:0xa79db8, side:THREE.BackSide}))); panel(-10, 20, 12, 13, 7, 0xfff4e2, 7); panel(13, 16, 14, 4, 12, 0xffffff, 5); panel(0, 26, -8, 22, 5, 0xffffff, 3); panel(-22, 5, 4, 5, 14, 0xff9ccb, 2.4); panel(22, 5, -4, 5, 14, 0x8fd8ff, 2.4); panel(0, 4, 24, 20, 3, 0xffd9a0, 2);
    env = pm.fromScene(es, .02).texture; pm.dispose(); solidMat.envMap = env; solidMat.envMapIntensity = .55;
    solidMat.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 pbr; varying vec2 vPbr; varying float vLow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPbr = pbr; vLow = position.y;');
      s.fragmentShader = 'varying vec2 vPbr; varying float vLow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(.74, 1., smoothstep(-.02, .5, vLow)) * mix(1., 1.3, vPbr.y);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPbr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;').replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.12));\n#include <opaque_fragment>'); };   // vLow：靠近地面的地方暗一點，物件才會「站」在地上
  }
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
        const geo = new THREE.IcosahedronGeometry(.07, 1), col = new THREE.Color();
        const mats = groups.filter(g => g.length).map(list => { const mat = new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false}), m = new THREE.InstancedMesh(geo, mat, list.length);
          list.forEach(([x, y, z, s, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col.set(c)); }); m.userData.noMask = true; m.computeBoundingSphere(); add(m); return mat; });
        const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({color:wireColor}))).userData.noMask = true;
        return ms => mats.forEach((m, i) => m.color.setScalar(ms == null ? 1.3 : 1.05 + .7 * Math.pow(Math.max(0, Math.sin(ms / 620 + i * Math.PI * 2 / 3)), 2)));
      }};
  }

  // ---------- 彩紙：一池小紙片，用完就回收 ----------
  function confetti(max, colors, geo, mat){   // geo／mat：改撒別的小東西（例如金元寶）
    const m = new THREE.InstancedMesh(geo || new THREE.PlaneGeometry(.13, .08), mat || new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), max), P = []; let next = 0, live = 0;
    m.frustumCulled = false; m.userData.noMask = true; const col = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) { m.setMatrixAt(i, zero); m.setColorAt(i, col.set(colors[i % colors.length])); P.push({life:0}); }
    m.visible = false; add(m);
    return {
      burst(x, y, z, count, {speed = 4, up = 5, spread = 1} = {}){ for (let i = 0; i < count; i++) { const a = Math.random() * 6.283, v = Math.random() * speed, p = P[next]; next = (next + 1) % max;
        Object.assign(p, {x:x + (Math.random() - .5) * spread * .4, y, z:z + (Math.random() - .5) * spread * .4, vx:Math.cos(a) * v, vz:Math.sin(a) * v, vy:up * (.5 + Math.random() * .7), r:Math.random() * 6, w:3 + Math.random() * 7, life:2.6 + Math.random() * 1.2}); } m.visible = true; live = 4; },
      step(dt){ if (live <= 0) { m.visible = false; return; } live -= dt;
        P.forEach((p, i) => { if (p.life <= 0) return; p.life -= dt; const drag = Math.exp(-dt * 2.2); p.vx *= drag; p.vz *= drag; p.vy = Math.max(-1.5, p.vy - 9 * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(.03, p.y + p.vy * dt); if (p.y > .04) p.r += p.w * dt;
          if (p.life <= 0) { m.setMatrixAt(i, zero); return; } dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.y > .04 ? p.r : geo ? 0 : Math.PI / 2, p.r * .7, 0); dummy.scale.setScalar(Math.min(1, p.life * 2)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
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
  return {rnd, add, kit, env, solidMat, scatter, piece, hitBox, loopOf, walker, walkers, moveWalkers, pause, lights, confetti, fireworks, dummy};
}
