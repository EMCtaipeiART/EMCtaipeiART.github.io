// 椅戰到底的 6 張椅子：fps/tps/chairs-src/*.sculta → fps/tps/models/chairs/*.glb
//   node tools/build-chairs.mjs <sculta-3d 套件資料夾> [std exec …]
//   （先在空資料夾 npm pack sculta-3d@0.6.0 --ignore-scripts 再解開；MIT 授權，建模不用連網）
// 每張椅子的零件合併成 base（腳座）與 top（椅身）各兩個網格：soft（一般材質）、metal（金屬），顏色存在頂點上；
// 黑色外框照 fps/kit.js 的 Part.hull 做法：外推＋三角形反向，直接併進 soft。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'fps/tps/chairs-src'), OUT = path.join(ROOT, 'fps/tps/models/chairs');
const EDGE = .014;                      // 外框厚度（公尺）
const THIN = { net_h: 0, net_v: 0, stripes: 0, buttons: .008, rims: .006, piping: .006, driver: .008, wrench: .006, wrenchhead: .006, badge: .008, lever: .008, hubs: .006 };   // 細零件：外框薄一點或不描
const INK = [.012, .012, .018];

// ── 讀 GLB ──
const mul = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o.push(s); } return o; };
function trs(n) {
  if (n.matrix) return n.matrix;
  const t = n.translation || [0, 0, 0], [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
function readGlb(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), out = [];
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], A = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], o = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    if (v.byteStride && v.byteStride !== n * A.BYTES_PER_ELEMENT) throw Error('不支援交錯的頂點資料');
    return new A(bin.buffer.slice(o, o + a.count * n * A.BYTES_PER_ELEMENT));
  };
  const walk = (i, m, group) => {
    const n = j.nodes[i], w = mul(m, trs(n));
    if (n.mesh == null && !group) group = n.name;
    if (n.mesh != null) for (const p of j.meshes[n.mesh].primitives) {
      const P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), pos = new Float32Array(P.length), nor = new Float32Array(P.length);
      for (let k = 0; k < P.length; k += 3) {
        for (let r = 0; r < 3; r++) { pos[k + r] = w[r] * P[k] + w[4 + r] * P[k + 1] + w[8 + r] * P[k + 2] + w[12 + r]; nor[k + r] = w[r] * N[k] + w[4 + r] * N[k + 1] + w[8 + r] * N[k + 2]; }
        const l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; for (let r = 0; r < 3; r++) nor[k + r] /= l;
      }
      out.push({ name: n.name, group, mat: j.materials[p.material], pos, nor, idx: p.indices != null ? acc(p.indices) : Uint32Array.from({ length: P.length / 3 }, (_, q) => q) });
    }
    for (const c of n.children || []) walk(c, w, group);
  };
  for (const i of j.scenes[j.scene || 0].nodes) walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], null);
  return out;
}

// ── 合併＋外框 ──
const bucket = () => ({ pos: [], nor: [], col: [], idx: [] });
function addMesh(b, m) {
  const at = b.pos.length / 3, c = m.mat.pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
  b.pos.push(...m.pos); b.nor.push(...m.nor);
  for (let i = 0; i < m.pos.length / 3; i++) b.col.push(c[0], c[1], c[2]);
  for (const i of m.idx) b.idx.push(at + i);
}
function addHull(b, m, t) {
  const weld = new Map(), ref = [];
  for (let i = 0; i < m.pos.length; i += 3) {
    const k = [0, 1, 2].map(r => Math.round(m.pos[i + r] * 5000)).join();
    let w = weld.get(k); if (!w) weld.set(k, w = { p: [m.pos[i], m.pos[i + 1], m.pos[i + 2]], s: [0, 0, 0], list: [] });
    const n = [m.nor[i], m.nor[i + 1], m.nor[i + 2]];
    if (!w.list.some(q => q[0] * n[0] + q[1] * n[1] + q[2] * n[2] > .999)) { w.list.push(n); for (let r = 0; r < 3; r++) w.s[r] += n[r]; }
    ref.push(w);
  }
  for (const w of weld.values()) {
    let l = Math.hypot(...w.s); if (l < 1e-4) { w.s = w.list[0]; l = 1; }
    const s = w.s.map(v => v / l), min = Math.min(1, ...w.list.map(n => n[0] * s[0] + n[1] * s[1] + n[2] * s[2])), k = t / Math.max(.55, min);
    // 外框高度最低 .003：滾輪外框不要陷進地板
    w.i = b.pos.length / 3; b.pos.push(...w.p.map((v, r) => r === 1 ? Math.max(.003, v + s[r] * k) : v + s[r] * k)); b.nor.push(...s.map(v => -v)); b.col.push(...INK);
  }
  for (let i = 0; i < m.idx.length; i += 3) { const [a, c, d] = [ref[m.idx[i]].i, ref[m.idx[i + 1]].i, ref[m.idx[i + 2]].i]; if (a !== c && c !== d && a !== d) b.idx.push(a, d, c); }
}

// ── 寫 GLB（法線 int8、顏色 uint16，省一半大小）──
function writeGlb(file, groups) {
  const j = { asset: { version: '2.0', generator: 'tools/build-chairs.mjs' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [{ name: 'soft' }, { name: 'metal' }], accessors: [], bufferViews: [], buffers: [{}], extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'] }, bufs = []; let off = 0;
  const put = (arr, comp, type, count, extra = {}, stride) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4;
    j.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(stride ? { byteStride: stride } : {}) }); bufs.push(b, Buffer.alloc(pad)); off += b.length + pad;
    j.accessors.push({ bufferView: j.bufferViews.length - 1, componentType: comp, count, type, ...extra }); return j.accessors.length - 1;
  };
  let tri = 0;
  for (const [name, set] of Object.entries(groups)) {
    const kids = [];
    ['soft', 'metal'].forEach((kind, material) => {
      const b = set[kind]; if (!b.idx.length) return;
      const n = b.pos.length / 3, nor = new Int8Array(n * 4), col = new Uint16Array(n * 4), min = [9, 9, 9], max = [-9, -9, -9];
      if (b.nor.length !== b.pos.length || b.col.length !== b.pos.length) throw Error('頂點資料長度不一致：' + name);
      if (n > 65535) throw Error('頂點太多：' + name);
      for (let i = 0; i < n; i++) { for (let r = 0; r < 3; r++) { const v = b.pos[i * 3 + r]; if (v < min[r]) min[r] = v; if (v > max[r]) max[r] = v; nor[i * 4 + r] = Math.round(b.nor[i * 3 + r] * 127); col[i * 4 + r] = Math.round(b.col[i * 3 + r] * 65535); } col[i * 4 + 3] = 65535; }
      const f = v => Math.fround(v);
      const attributes = { POSITION: put(new Float32Array(b.pos), 5126, 'VEC3', n, { min: min.map(f), max: max.map(f) }), NORMAL: put(nor, 5120, 'VEC3', n, { normalized: true }, 4), COLOR_0: put(col, 5123, 'VEC4', n, { normalized: true }, 8) };
      j.meshes.push({ name: name + '_' + kind, primitives: [{ attributes, indices: put(new Uint16Array(b.idx), 5123, 'SCALAR', b.idx.length), material }] });
      j.nodes.push({ name: name + '_' + kind, mesh: j.meshes.length - 1 }); kids.push(j.nodes.length - 1); tri += b.idx.length / 3;
    });
    j.nodes.push({ name, children: kids }); j.scenes[0].nodes.push(j.nodes.length - 1);
  }
  j.buffers[0].byteLength = off;
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), bh = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + off, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16);
  bh.writeUInt32LE(off, 0); bh.write('BIN\0', 4);
  fs.writeFileSync(file, Buffer.concat([head, js, bh, ...bufs])); return tri;
}

const [pkg, ...only] = process.argv.slice(2);
if (!pkg) { console.error('用法：node tools/build-chairs.mjs <sculta-3d 套件資料夾> [椅子…]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chairs-')), common = fs.readFileSync(path.join(SRC, '_common.sculta'), 'utf8');
for (const id of only.length ? only : ['std', 'exec', 'gamer', 'sofa', 'mesh', 'stool']) {
  const src = path.join(tmp, id + '.sculta'), raw = path.join(tmp, id + '.glb');
  fs.writeFileSync(src, common + fs.readFileSync(path.join(SRC, id + '.sculta'), 'utf8'));
  execFileSync(process.execPath, [path.join(pkg, 'bin/sculta.mjs'), 'eval', '--scene', '--out', raw, src], { stdio: ['ignore', 'ignore', 'inherit'] });
  const groups = { base: { soft: bucket(), metal: bucket() }, top: { soft: bucket(), metal: bucket() } };
  for (const m of readGlb(raw)) {
    const g = groups[m.group]; if (!g) throw Error(`${id}：零件 ${m.name} 沒有放進 base／top 群組`);
    addMesh((m.mat.pbrMetallicRoughness.metallicFactor ?? 1) > .5 ? g.metal : g.soft, m);
    const t = THIN[m.name] ?? EDGE; if (t) addHull(g.soft, m, t);
  }
  const f = path.join(OUT, id + '.glb'), tri = writeGlb(f, groups);
  console.log(id.padEnd(6), Math.round(fs.statSync(f).size / 1024) + ' KB', tri + ' 個三角形');
}
fs.rmSync(tmp, { recursive: true });
