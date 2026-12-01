// 黑線框立體造型工具：頂點色零件＋反向外殼烘進同一個網格（一組零件只要一次繪製），
// 臉和文字畫在同一張貼紙圖集上。怪物（mobs3d.js）與武器（guns.js）共用。
const T = window.THREE;
export const INK = '#08140e';
export const FONT = '"Noto Sans TC","PingFang TC",system-ui,sans-serif';

let ramp = null;
export function toonMaterial() {
  if (!ramp) {
    ramp = new T.DataTexture(new Uint8Array([150, 200, 235, 255]), 4, 1, T.LuminanceFormat);
    ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  }
  return new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
}

// ───────── 幾何（都用實際尺寸建立，中心在原點）─────────
function roundedBox(w, h, d, r) {
  r = Math.min(r, w * .45, h * .45, d * .45);
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  const lane = (v, size) => { const i = Math.round((v / size + .5) * 3), half = size / 2; return [-half, -half + r, half - r, half][i]; };
  const v = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(lane(p.getX(i), w), lane(p.getY(i), h), lane(p.getZ(i), d));
    q.set(T.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), T.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), T.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(q);
    if (v.lengthSq() > 1e-10) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r); }
    v.add(q); p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const G = {
  box: (w, h, d, r = .04) => roundedBox(w, h, d, r),
  ball(rx, ry = rx, rz = rx, ws, hs) {
    const big = Math.max(rx, ry, rz);   // 小球少切幾面，怪一多才跑得順
    return new T.SphereGeometry(1, ws || (big < .05 ? 8 : big < .1 ? 11 : 18), hs || (big < .05 ? 6 : big < .1 ? 8 : 12)).scale(rx, ry, rz);
  },
  cyl: (rt, rb, h, s = 18) => new T.CylinderGeometry(rt, rb, h, s),
  cone: (r, h, s = 12) => new T.ConeGeometry(r, h, s),
  torus: (r, t, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 6, r > .15 ? 24 : 16, arc),
  tube: (points, r, seg = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a => new T.Vector3(...a))), seg, r, r > .04 ? 8 : 6, false),
  /** 平面外形擠出成有厚度的片（翅膀、盾、領帶、刀刃…） */
  slab(points, depth = .08) {
    const s = new T.Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -depth / 2); return g;
  },
};

/** 一組會一起動的零件；add() 累積，geometry() 併成一個含外框的網格 */
export class Part {
  constructor(edge = .018) { this.edge = edge; this.pos = []; this.nor = []; this.col = []; }
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(...(o.s || [1, 1, 1])));
    g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, c = new T.Color(color);
    for (let i = 0; i < P.length; i += 3) { this.pos.push(P[i], P[i + 1], P[i + 2]); this.nor.push(N[i], N[i + 1], N[i + 2]); this.col.push(c.r, c.g, c.b); }
    const edge = o.edge ?? this.edge;
    if (edge > 0) this.hull(P, N, edge);
    g.dispose(); geo.dispose();
    return this;
  }
  // 外殼：同位置頂點用平均法線外推（硬邊也不裂），三角形反向，只看得到背面那一圈
  hull(P, N, t) {
    const key = i => `${Math.round(P[i] * 2000)},${Math.round(P[i + 1] * 2000)},${Math.round(P[i + 2] * 2000)}`;
    const weld = new Map();
    for (let i = 0; i < P.length; i += 3) {
      const k = key(i); let w = weld.get(k); if (!w) weld.set(k, w = { s: new T.Vector3(), list: [] });
      const n = new T.Vector3(N[i], N[i + 1], N[i + 2]); w.s.add(n); w.list.push(n);
    }
    for (const w of weld.values()) {
      if (w.s.lengthSq() < 1e-8) w.s.copy(w.list[0]);
      w.s.normalize();
      let min = 1; for (const n of w.list) min = Math.min(min, w.s.dot(n));
      w.s.multiplyScalar(t / Math.max(.55, min));
    }
    const ink = new T.Color(INK);
    for (let i = 0; i < P.length; i += 9) for (const at of [i, i + 6, i + 3]) {
      const o = weld.get(key(at)).s;
      this.pos.push(P[at] + o.x, P[at + 1] + o.y, P[at + 2] + o.z); this.nor.push(-N[at], -N[at + 1], -N[at + 2]); this.col.push(ink.r, ink.g, ink.b);
    }
  }
  get empty() { return !this.pos.length; }
  /** origin：轉動支點（腿、手），幾何會平移讓支點落在原點 */
  geometry(origin) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    if (origin) g.translate(-origin[0], -origin[1], -origin[2]);
    g.computeBoundingSphere(); return g;
  }
}

/** 貼紙圖集：每個造型一張，臉、文字、螢幕畫面都畫在上面 */
export class Decals {
  constructor(size = 512) {
    this.size = size; this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d'); this.x = 2; this.y = 2; this.row = 0; this.pos = []; this.uv = [];
  }
  /** w,h 為造型座標尺寸；o.geo 可換成曲面（uv 0~1） */
  add(w, h, draw, o = {}) {
    let pw = Math.round(w * (o.res || 360)), ph = Math.round(h * (o.res || 360));
    const fit = Math.min(1, (this.size - 4) / pw, 240 / ph); pw = Math.max(8, Math.round(pw * fit)); ph = Math.max(8, Math.round(ph * fit));
    if (this.x + pw + 2 > this.size) { this.x = 2; this.y += this.row + 4; this.row = 0; }
    if (this.y + ph + 2 > this.size) { console.warn('貼紙圖集放不下'); return this; }
    const g = this.ctx; g.save(); g.translate(this.x, this.y); g.beginPath(); g.rect(0, 0, pw, ph); g.clip(); g.lineJoin = g.lineCap = 'round'; draw(g, pw, ph); g.restore();
    const geo0 = o.geo || new T.PlaneGeometry(w, h), geo = geo0.index ? geo0.toNonIndexed() : geo0.clone();
    geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(1, 1, 1)));
    const P = geo.attributes.position.array, U = geo.attributes.uv.array;
    for (const n of P) this.pos.push(n);
    for (let i = 0; i < U.length; i += 2) this.uv.push((this.x + U[i] * pw) / this.size, 1 - (this.y + (1 - U[i + 1]) * ph) / this.size);
    this.x += pw + 4; this.row = Math.max(this.row, ph);
    geo.dispose(); geo0.dispose(); return this;
  }
  get empty() { return !this.pos.length; }
  build() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    geometry.computeBoundingSphere();
    const map = new T.CanvasTexture(this.canvas); map.minFilter = T.LinearMipmapLinearFilter; map.anisotropy = 4;
    return { geometry, map };
  }
}

// ───────── 畫在貼紙上的東西 ─────────
export function oval(g, x, y, rx, ry, fill, line = 0, stroke = INK) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = stroke; g.stroke(); }
}
export function poly(g, pts, fill, line = 0, stroke = INK) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = stroke; g.stroke(); }
}
export function label(g, text, x, y, size, color, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.tilt || 0);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.line) { g.lineWidth = o.line; g.strokeStyle = o.stroke || INK; g.strokeText(text, 0, 0, o.max); }
  g.fillStyle = color; g.fillText(text, 0, 0, o.max); g.restore();
}
/**
 * 一張臉，畫滿 W×H。
 * eyes：angry｜sly｜worried｜sleepy｜bored｜evil；mouth：shout｜grin｜fangs｜flat｜frown｜teeth｜none
 */
export function face(g, W, H, o = {}) {
  const { eyes = 'angry', mouth = 'shout', white = '#ffffff', iris = '#4a1f12', blush = '#ff7a8a' } = o;
  const u = Math.min(W / 100, H / 70), cx = W / 2, cy = H / 2;
  g.save(); g.translate(cx, cy); g.scale(u, u);
  const ey = mouth === 'none' ? 2 : -9;
  for (const s of [-1, 1]) {
    const x = s * 22;
    if (eyes === 'sleepy') {
      oval(g, x, ey, 13, 11, white, 3); oval(g, x, ey + 4, 5, 5, iris);
      g.fillStyle = '#c98a6a'; g.beginPath(); g.ellipse(x, ey, 13, 11, 0, Math.PI, Math.PI * 2); g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - 13, ey); g.lineTo(x + 13, ey); g.stroke();
      g.strokeStyle = '#7a3a66'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, ey + 4, 14, .5, 2.6); g.stroke();
    } else if (eyes === 'bored') {
      oval(g, x, ey, 9, 7, iris, 0); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - 12, ey - 6); g.lineTo(x + 12, ey - 6); g.stroke();
    } else {
      oval(g, x, ey, 13, eyes === 'worried' ? 15 : 13, white, 3.5);
      oval(g, x - s * 2, ey + 2, 7, 8, iris); oval(g, x - s * 2, ey + 2, 3.2, 4, INK); oval(g, x - s * 2 - 2.5, ey - 2, 2.6, 2.6, '#fff');
      g.lineWidth = 6; g.strokeStyle = INK; g.beginPath();
      if (eyes === 'angry' || eyes === 'evil') { g.moveTo(x + s * 15, ey - 20); g.lineTo(x - s * 13, ey - 9); }
      else if (eyes === 'sly') { g.moveTo(x + s * 14, ey - (s > 0 ? 22 : 16)); g.lineTo(x - s * 12, ey - (s > 0 ? 16 : 11)); }
      else { g.moveTo(x + s * 14, ey - 17); g.lineTo(x - s * 11, ey - 24); }
      g.stroke();
    }
  }
  if (blush) { g.globalAlpha = .55; for (const s of [-1, 1]) oval(g, s * 38, 8, 7, 4, blush); g.globalAlpha = 1; }
  const my = 19;
  if (mouth === 'shout') { g.beginPath(); g.moveTo(-15, my + 11); g.quadraticCurveTo(-13, my - 9, 0, my - 9); g.quadraticCurveTo(13, my - 9, 15, my + 11); g.quadraticCurveTo(0, my + 4, -15, my + 11); g.closePath(); g.fillStyle = '#8c1c24'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); oval(g, 0, my + 3, 8, 3.5, '#ff7a7a'); }
  else if (mouth === 'grin' || mouth === 'fangs') {
    g.beginPath(); g.moveTo(-20, my - 5); g.quadraticCurveTo(0, my + 3, 20, my - 5); g.quadraticCurveTo(12, my + 15, 0, my + 14); g.quadraticCurveTo(-12, my + 15, -20, my - 5); g.closePath(); g.fillStyle = '#8c1c3a'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
    if (mouth === 'fangs') for (const s of [-1, 1]) poly(g, [[s * 12, my - 2], [s * 4, my], [s * 8, my + 8]], '#fff', 1.8);
    else oval(g, 3, my + 8, 8, 3.5, '#ff7aa0');
  } else if (mouth === 'teeth') {
    poly(g, [[-30, my - 8], [30, my - 8], [24, my + 13], [-24, my + 13]], '#5a0f1c', 3.5);
    for (let i = 0; i < 6; i++) { const x = -27 + i * 9; poly(g, [[x, my - 7], [x + 9, my - 7], [x + 4.5, my + 2]], '#fff', 1.6); }
    for (let i = 0; i < 5; i++) { const x = -21 + i * 8.4; poly(g, [[x, my + 12], [x + 8.4, my + 12], [x + 4.2, my + 4]], '#fff', 1.6); }
  } else if (mouth === 'flat' || mouth === 'frown') { g.lineWidth = 4.5; g.strokeStyle = INK; g.beginPath(); if (mouth === 'flat') { g.moveTo(-10, my); g.lineTo(10, my); } else { g.moveTo(-14, my + 7); g.quadraticCurveTo(0, my - 8, 14, my + 7); } g.stroke(); }
  if (o.sweat) for (const [x, y] of [[-40, -16], [41, -8]]) { g.beginPath(); g.moveTo(x, y - 9); g.quadraticCurveTo(x + 8, y + 5, x, y + 6); g.quadraticCurveTo(x - 8, y + 5, x, y - 9); g.fillStyle = '#7fd8ff'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
  g.restore();
}
