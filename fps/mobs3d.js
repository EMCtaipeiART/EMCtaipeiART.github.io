// 怪物的立體造型（黑線框），照遠征隊原畫的角色做：名稱與 data.js 的 files 一致。
// 座標：腳底在原點、高約 1、正面朝 +Z。身體、左腳、右腳各一個網格，臉和文字是一張貼紙。
import { G, Part, Decals, toonMaterial, face, label, oval, poly, INK } from './kit.js?v=10';
const T = window.THREE;
const H = Math.PI / 2, PI = Math.PI;
const BLACK = 0x2b2633, WHITE = 0xfffdf6, GOLD = 0xffc933, METAL = 0xc3cddd, STEEL = 0x8d99b3, PURPLE = 0xa23be0, LILAC = 0xc9a2ff, RED = 0xe8323f, SKIN = 0xffcfa6;

// ───────── 共用零件 ─────────
/** 圓弧面貼紙（球面／圓筒面） */
const ballPatch = (rx, ry, rz, w = 2, h = 1.5, up = 0) => new T.SphereGeometry(1, 24, 16, H - w / 2, w, H - h / 2 - up, h).scale(rx * 1.015, ry * 1.015, rz * 1.015);
const tubePatch = (rt, rb, h, arc = 2.2) => new T.CylinderGeometry(rt * 1.015, rb * 1.015, h, 24, 1, true, -arc / 2, arc);
/** 兩條腿：hip 高度、左右間距 x；各自以髖部為支點擺動 */
function legs(c, x, hip, color, shoe, r = .035, foot = .085) {
  c.hip = hip;
  [c.L, c.R].forEach((P, i) => {
    const s = i ? 1 : -1;
    P.add(G.tube([[s * x * .8, hip, 0], [s * x, hip * .55, .01], [s * x, .07, 0]], r, 10), color);
    P.add(G.ball(foot, foot * .62, foot * 1.4), shoe, { p: [s * x, foot * .6, foot * .55] });
  });
}
/** 手臂：肩→手，末端是手套 */
function arm(P, points, color, glove = SKIN, r = .035, hand = .065) {
  P.add(G.tube(points, r, 12), color);
  const [x, y, z] = points[points.length - 1];
  P.add(G.ball(hand), glove, { p: [x, y, z] });
  for (let i = -1; i <= 1; i++) P.add(G.ball(hand * .4), glove, { p: [x + i * hand * .55, y + hand * .75, z + hand * .2], edge: .01 });
}
function horn(P, x, y, z, s, color = RED, size = 1) {
  P.add(G.cone(.07 * size, .17 * size), color, { p: [x, y, z], r: [0, 0, -s * .45] });
}
function wing(P, x, y, z, s, color, size = 1) {
  const pts = [[0, 0], [.14, .17], [.32, .2], [.27, .07], [.31, -.03], [.18, -.02], [.17, -.13], [.07, -.07]].map(([a, b]) => [a * s * size, b * size]);
  P.add(G.slab(s > 0 ? pts : pts.reverse(), .045), color, { p: [x, y, z] });
}
/** 飄浮怪的尾巴：一串越來越小的球 */
function wisp(P, color, y = .3, sway = .13, r = .15) {
  const pts = [[0, y, -.02], [sway, y * .68, 0], [-sway * .5, y * .4, .02], [sway * .5, y * .12, .04]];
  const curve = new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a)));
  for (let i = 0; i <= 7; i++) { const p = curve.getPoint(i / 7), k = r * (1 - i / 8.4); P.add(G.ball(k, k * .85, k * .8, 12, 8), color, { p: p.toArray(), edge: .014 }); }
}
function paper(P, x, y, z, rz = 0, color = WHITE) {
  for (let i = 0; i < 3; i++) P.add(G.box(.17, .22, .022, .006), i === 2 ? color : 0xe9e4d4, { p: [x + i * .012, y - i * .008, z + i * .022], r: [0, 0, rz + (i - 1) * .09], edge: .012 });
}
function pen(P, x, y, z, rz, color = RED) {
  const d = k => [x - Math.sin(rz) * k, y + Math.cos(rz) * k, z];
  P.add(G.cyl(.032, .032, .27), color, { p: [x, y, z], r: [0, 0, rz] });
  P.add(G.cone(.032, .075), METAL, { p: d(-.17), r: [0, 0, rz + PI] });
  P.add(G.cyl(.037, .037, .045), GOLD, { p: d(.09), r: [0, 0, rz] });
}
function windowHead(c, x, y, z, w, text, tilt = 0, color = PURPLE) {
  c.P.add(G.box(w, w * .74, .13, .035), color, { p: [x, y, z], r: [0, 0, tilt] });
  c.D.add(w * .9, w * .66, (g, W, Hh) => {
    g.fillStyle = '#efe0ff'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh * .3);
    label(g, text, W * .42, Hh * .16, Hh * .2, '#2a1238', { max: W * .75 }); oval(g, W * .9, Hh * .15, Hh * .08, Hh * .08, '#ff4a5e', 2);
    g.translate(0, Hh * .3); face(g, W, Hh * .7, { eyes: 'angry', mouth: 'teeth', iris: '#ff9d00', blush: '' });
  }, { p: [x, y, z + .07], r: [0, 0, tilt], res: 420 });
}

// ───────── 造型 ─────────
const BUILD = {
  note(c) {
    for (let i = 0; i < 3; i++) c.P.add(G.box(.68, .66, .075, .018), i === 2 ? 0xffe23d : i ? 0xf5c21f : 0xe9a915, { p: [(i - 1) * .035, .58 - (i - 1) * .012, (i - 1) * .075], r: [0, 0, (i - 1) * -.045] });
    c.P.add(G.slab([[0, 0], [.17, 0], [0, -.17]], .03), 0xfff4a0, { p: [-.28, .87, .13], r: [0, 0, -.05] });
    c.D.add(.64, .62, (g, W, Hh) => {
      label(g, '急件', W * .56, Hh * .16, Hh * .22, '#d8131f', { tilt: -.08 });
      g.save(); g.translate(W * .06, Hh * .26); face(g, W * .88, Hh * .52, { eyes: 'angry', mouth: 'shout' }); g.restore();
      label(g, '小改一下', W * .5, Hh * .87, Hh * .16, '#d8131f', { tilt: -.06 });
    }, { p: [.035, .565, .117], r: [0, 0, -.045], res: 400 });
    arm(c.P, [[-.34, .52, .04], [-.46, .5, .1], [-.46, .66, .14]], BLACK, GOLD);
    pen(c.P, -.47, .74, .18, .35);
    arm(c.P, [[.36, .5, .04], [.47, .42, .08], [.48, .3, .12]], BLACK, GOLD);
    legs(c, .17, .3, BLACK, RED);
  },
  client_note(c) {
    c.P.add(G.cyl(.37, .37, .2, 36), 0xffae0f, { p: [0, .6, 0], r: [H, 0, 0] });
    c.P.add(G.torus(.34, .045), GOLD, { p: [0, .6, .09] });
    c.D.add(.56, .5, (g, W, Hh) => face(g, W, Hh, { eyes: 'worried', mouth: 'fangs', iris: '#3a1a08', sweat: true }), { p: [0, .62, .106] });
    for (const s of [-1, 1]) { horn(c.P, s * .23, .97, 0, s); wing(c.P, s * .34, .64, -.06, s, RED); }
    c.P.add(G.tube([[.12, .3, -.1], [.38, .2, -.14], [.42, .38, -.1]], .025, 14), RED); horn(c.P, .43, .44, -.1, -1, RED, .65);
    for (const s of [-1, 1]) arm(c.P, [[s * .34, .5, .03], [s * .36, .36, .18], [s * .13, .37, .22]], 0xffae0f, 0xffe7b8);
    c.P.add(G.box(.3, .17, .025, .008), 0x8fd06a, { p: [0, .38, .24], r: [0, 0, -.08] });
    c.D.add(.27, .14, (g, W, Hh) => { g.strokeStyle = '#2c6b2a'; g.lineWidth = 5; g.strokeRect(7, 7, W - 14, Hh - 14); label(g, '10', W / 2, Hh / 2, Hh * .6, '#2c6b2a'); }, { p: [0, .38, .255], r: [0, 0, -.08] });
    legs(c, .15, .27, GOLD, RED, .045, .095);
  },
  rush_note(c) {
    for (let i = 0; i < 3; i++) c.P.add(G.box(.66, .64, .055, .015), i === 2 ? 0xfff4e4 : 0xe7cdb4, { p: [(i - 1) * .025, .55, (i - 1) * .055], r: [0, 0, (i - 1) * -.04] });
    c.P.add(G.box(.7, .15, .2, .04), RED, { p: [0, .9, 0], r: [0, 0, -.04] });
    for (const x of [-.17, .17]) c.P.add(G.torus(.065, .018), METAL, { p: [x, .99, .02] });
    for (let i = 0; i < 5; i++) c.P.add(G.slab([[0, 0], [.13, 0], [.06, -.08 - (i % 2) * .04]], .05), 0xfff4e4, { p: [-.32 + i * .128, .245, .05] });
    c.D.add(.6, .58, (g, W, Hh) => {
      label(g, '急', W * .5, Hh * .2, Hh * .36, '#d8131f', { tilt: -.06 });
      g.save(); g.translate(W * .05, Hh * .4); face(g, W * .9, Hh * .55, { eyes: 'angry', mouth: 'shout', sweat: true }); g.restore();
    }, { p: [.025, .53, .086], r: [0, 0, -.04], res: 400 });
    for (const s of [-1, 1]) arm(c.P, [[s * .34, .5, .02], [s * .47, .44, .08], [s * .46, s < 0 ? .62 : .32, .15]], BLACK, WHITE);
    legs(c, .16, .27, BLACK, RED, .038, .1);
  },
  upload_note(c) {
    const BLUE = 0x1f83ff, path = [[-.34, .86, 0], [-.08, .9, .02], [.2, .8, .02], [.16, .62, .05], [-.16, .55, .05], [-.2, .37, .02], [.05, .27, 0], [.34, .33, 0]];
    c.P.add(G.tube(path, .09, 60), BLUE);
    const curve = new T.CatmullRomCurve3(path.map(a => new T.Vector3(...a)));
    for (let i = 1; i < 8; i++) { const p = curve.getPoint(i / 8), t = curve.getTangent(i / 8), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), t), e = new T.Euler().setFromQuaternion(q); c.P.add(G.torus(.092, .012), 0x8fd0ff, { p: p.toArray(), r: [e.x, e.y, e.z], edge: 0 }); }
    for (const [x, y, s] of [[-.4, .85, -1], [.41, .34, 1]]) {
      c.P.add(G.box(.12, .2, .18, .035), 0x1560d0, { p: [x, y, 0] });
      c.P.add(G.box(.15, .17, .15, .02), 0xe6f4ff, { p: [x + s * .12, y, 0] });
      for (let i = 0; i < 4; i++) c.P.add(G.box(.07, .018, .025, .004), GOLD, { p: [x + s * .15, y - .05 + i * .033, .085], edge: .006 });
    }
    // 臉長在上段的管子上
    c.P.add(G.ball(.19, .17, .13), BLUE, { p: [.12, .76, .06] });
    c.D.add(.3, .26, (g, W, Hh) => face(g, W, Hh, { eyes: 'worried', mouth: 'shout', iris: '#08224a', sweat: true, blush: '#9fd8ff' }), { geo: ballPatch(.19, .17, .13, 2.1, 1.8), p: [.12, .76, .06] });
    legs(c, .15, .27, BLUE, 0x3d9bff, .032, .09);
  },
  meeting_note(c) {
    c.P.add(G.cyl(.3, .23, .56, 24), 0xf1d9bd, { p: [0, .59, 0] });
    c.P.add(G.cyl(.292, .245, .23, 24), 0xb9773a, { p: [0, .46, 0] });
    for (let i = 0; i < 7; i++) c.P.add(G.box(.015, .21, .02, .004), 0x8e5320, { p: [Math.sin((i - 3) * .27) * .27, .46, Math.cos((i - 3) * .27) * .27], r: [0, (i - 3) * .27, 0], edge: 0 });
    c.P.add(G.cyl(.34, .34, .075, 28), 0x56301c, { p: [0, .9, 0] });
    c.P.add(G.cyl(.27, .31, .07, 28), 0x6e4128, { p: [0, .96, 0] });
    for (let i = 0; i < 3; i++) c.P.add(G.ball(.045 - i * .007), WHITE, { p: [.04 * Math.sin(i * 2.4), 1.07 + i * .08, 0], edge: .01 });
    c.D.add(.4, .28, (g, W, Hh) => face(g, W, Hh, { eyes: 'sleepy', mouth: 'fangs', iris: '#3a1a08', blush: '' }), { geo: tubePatch(.3, .272, .28, 1.9), p: [0, .73, 0] });
    for (const s of [-1, 1]) { horn(c.P, s * .27, 1, 0, s, 0xa8322a, .9); wing(c.P, s * .27, .64, -.08, s, 0x8e2e2a, 1.05); arm(c.P, [[s * .27, .56, .02], [s * .41, .47, .08], [s * .4, .34, .14]], 0x4a2a1a, 0xf1d9bd); }
    c.P.add(G.tube([[.05, .33, -.18], [.3, .18, -.2], [.4, .3, -.16]], .022, 14), 0x4a2a1a); horn(c.P, .42, .36, -.16, -1, 0xa8322a, .6);
    legs(c, .13, .33, 0x4a2a1a, 0x56301c, .04, .085);
  },

  clone(c) {
    c.float = true;
    c.P.add(G.ball(.4, .33, .27, 28, 18), PURPLE, { p: [0, .65, 0] });
    c.P.add(G.slab([[0, .1], [-.27, -.22], [.14, -.04]], .12), PURPLE, { p: [-.13, .39, 0] });
    c.P.add(G.ball(.09, .035, .02), 0xe2a8ff, { p: [-.17, .88, .2], r: [0, -.4, .5], edge: 0 });
    c.D.add(.5, .4, (g, W, Hh) => face(g, W, Hh, { eyes: 'sly', mouth: 'grin', iris: '#6a1c9c' }), { geo: ballPatch(.4, .33, .27, 2, 1.55), p: [0, .65, 0] });
    arm(c.P, [[-.37, .57, .05], [-.49, .56, .12], [-.49, .7, .14]], PURPLE, PURPLE, .045, .07);
    c.P.add(G.cyl(.025, .025, .13), PURPLE, { p: [-.49, .82, .16] });
    paper(c.P, .36, .52, .2, -.22);
    c.P.add(G.box(.07, .025, .02, .004), 0xff6fb4, { p: [.36, .55, .28], r: [0, 0, -.2] }); c.P.add(G.box(.07, .025, .02, .004), 0x4fd6ff, { p: [.4, .46, .28], r: [0, 0, -.2] });
    arm(c.P, [[.37, .5, .05], [.5, .42, .1], [.43, .42, .24]], PURPLE, PURPLE, .045, .07);
    for (const [x, y, col, ch] of [[-.3, 1.08, GOLD, '!'], [.36, 1.03, GOLD, '?'], [-.12, 1.12, LILAC, '?']]) {
      c.D.add(.13, .19, (g, W, Hh) => label(g, ch, W / 2, Hh / 2, Hh * .86, col === GOLD ? '#ffc400' : '#b45cff', { line: Hh * .16 }), { p: [x, y, .02], res: 460 });
    }
    c.P.add(G.ball(.07, .09, .05), 0x7c1fb8, { p: [.02, .27, 0] });
  },
  client_clone(c) {
    c.float = true;
    c.P.add(G.slab([[-.16, .3], [-.42, .06], [-.34, -.28], [-.12, -.12], [.12, -.12], [.34, -.28], [.42, .06], [.16, .3]], .08), 0x8e1f45, { p: [0, .58, -.1] });
    for (const s of [-1, 1]) c.P.add(G.tube([[s * .16, .86, -.05], [s * .42, .65, -.05], [s * .34, .3, -.05]], .02, 14), GOLD);
    c.P.add(G.box(.36, .34, .17, .08), 0xfbeee2, { p: [0, .87, 0] });
    c.P.add(G.cyl(.065, .065, .42), 0xe9d2c4, { p: [0, 1.06, 0], r: [0, 0, H] });
    c.D.add(.32, .31, (g, W, Hh) => { label(g, 'QUOTATION', W / 2, Hh * .13, Hh * .13, '#6b2a2a', { max: W * .95 }); g.translate(0, Hh * .26); face(g, W, Hh * .72, { eyes: 'sly', mouth: 'fangs', iris: '#c2122f' }); }, { p: [0, .86, .09], res: 440 });
    c.P.add(G.box(.3, .44, .07, .02), 0xfff6ee, { p: [0, .47, .04], r: [0, 0, .04] });
    c.D.add(.27, .4, (g, W, Hh) => { ['128,000', '98,000', '76,000', '59,000', '49,800'].forEach((t, i) => { const y = Hh * (.12 + i * .19); label(g, t, W / 2, y, Hh * .13, '#5a2030'); g.strokeStyle = '#e0202f'; g.lineWidth = 4; if (i < 4) { g.beginPath(); g.moveTo(W * .12, y + 5); g.lineTo(W * .88, y - 6); g.stroke(); } }); }, { p: [0, .47, .08], r: [0, 0, .04], res: 420 });
    for (const s of [-1, 1]) arm(c.P, [[s * .16, .68, .05], [s * .34, .6, .12], [s * .38, s < 0 ? .56 : .76, .16]], 0x8e1f45, WHITE, .045, .055);
    pen(c.P, -.4, .64, .2, .3);
    wisp(c.P, 0xe6dcff, .22, .15, .13);
  },
  rush_clone(c) {
    c.float = true;
    const sheets = [[-.25, .62, .35, 0xff8fc4], [.25, .62, -.35, 0x6fd6ff], [-.3, .48, .8, 0xffc24a], [.3, .48, -.8, 0xb98cff]];
    for (const [x, y, rz, col] of sheets) c.P.add(G.box(.22, .38, .035, .008), col, { p: [x, y, -.08], r: [0, 0, rz] });
    c.P.add(G.box(.4, .5, .09, .02), WHITE, { p: [0, .65, .02], r: [0, 0, -.06] });
    c.D.add(.36, .46, (g, W, Hh) => {
      const sky = g.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, '#8fd8ff'); sky.addColorStop(.55, '#ffd0a0'); sky.addColorStop(.75, '#ff8a6a'); sky.addColorStop(1, '#2fb8d8'); g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
      oval(g, W * .72, Hh * .62, W * .13, W * .13, '#ffe45a');
      g.strokeStyle = '#6a3a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(W * .18, Hh * .95); g.quadraticCurveTo(W * .14, Hh * .75, W * .24, Hh * .62); g.stroke();
      for (const a of [-2.7, -1.9, -1, -.2]) { g.strokeStyle = '#1f8a4a'; g.beginPath(); g.moveTo(W * .24, Hh * .62); g.lineTo(W * .24 + Math.cos(a) * W * .22, Hh * .62 + Math.sin(a) * W * .16); g.stroke(); }
      face(g, W, Hh * .6, { eyes: 'sly', mouth: 'grin', iris: '#6a1c9c' });
    }, { p: [0, .65, .07], r: [0, 0, -.06], res: 420 });
    c.P.add(G.cyl(.34, .34, .035, 28), 0xf6d58a, { p: [0, .92, 0], r: [.1, 0, -.12] });
    c.P.add(G.ball(.19, .13, .17), 0xf6d58a, { p: [.02, .95, 0] });
    c.P.add(G.torus(.17, .025), 0xe8327a, { p: [.015, .945, 0], r: [H + .1, -.1, 0] });
    for (let i = 0; i < 5; i++) { const a = i * PI * .4; c.P.add(G.ball(.05, .05, .025), RED, { p: [.23 + Math.cos(a) * .055, .98 + Math.sin(a) * .055, .17], edge: .01 }); }
    c.P.add(G.ball(.032), GOLD, { p: [.23, .98, .2], edge: .008 });
    for (const s of [-1, 1]) arm(c.P, [[s * .2, .56, .05], [s * .4, .48, .14], [s * .45, .62, .18]], 0xff9fc8, SKIN, .03, .055);
    wisp(c.P, 0xff9a55, .3, .16, .15);
  },
  upload_clone(c) {
    c.float = true;
    c.P.add(G.box(.54, .62, .13, .045), 0xf4b6ff, { p: [0, .64, 0], r: [0, 0, -.07] });
    c.P.add(G.box(.54, .12, .15, .035), 0x4a68e8, { p: [.019, .9, 0], r: [0, 0, -.07] });
    c.P.add(G.box(.09, .09, .05, .018), RED, { p: [.24, .895, .09], r: [0, 0, -.07] });
    c.D.add(.07, .07, (g, W, Hh) => label(g, '×', W / 2, Hh / 2, Hh * 1.1, '#fff'), { p: [.241, .894, .12], r: [0, 0, -.07] });
    c.D.add(.48, .46, (g, W, Hh) => {
      g.fillStyle = '#ffe3ff'; g.fillRect(0, 0, W, Hh); face(g, W, Hh * .62, { eyes: 'sly', mouth: 'grin', iris: '#5a1c9c' });
      poly(g, [[W * .26, Hh * .62], [W * .44, Hh * .95], [W * .08, Hh * .95]], '#ffd21f', 4); label(g, '!', W * .26, Hh * .84, Hh * .2, INK);
      oval(g, W * .72, Hh * .8, Hh * .17, Hh * .17, '#ff3550', 4); label(g, '×', W * .72, Hh * .8, Hh * .3, '#fff');
    }, { p: [-.006, .59, .072], r: [0, 0, -.07], res: 420 });
    for (const s of [-1, 1]) arm(c.P, [[s * .26, .55, .02], [s * .45, .5, .1], [s * .44, .68, .15]], 0xc45ae8, LILAC, .045, .065);
    wisp(c.P, 0xd45cf0, .32, .15, .16);
  },

  meeting(c) {
    // 會議桌怪：桌面上一圈螢幕頭，桌子底下是西裝身體
    c.P.add(G.box(.6, .3, .36, .1), 0x6a3f8e, { p: [0, .34, 0] });
    c.P.add(G.cyl(.56, .5, .1, 32), 0xc8682a, { p: [0, .54, 0], s: [1, 1, .62] });
    c.D.add(.5, .27, (g, W, Hh) => face(g, W, Hh, { eyes: 'evil', mouth: 'teeth', iris: '#ffb000', blush: '' }), { p: [0, .37, .185] });
    c.P.add(G.slab([[-.05, 0], [.05, 0], [.09, -.18], [0, -.27], [-.09, -.18]], .05), RED, { p: [0, .26, .22] });
    for (const s of [-1, 1]) {
      c.P.add(G.box(.2, .34, .12, .05), 0x8e5cc8, { p: [s * .55, .55, -.2], r: [0, -s * .5, 0] });
      c.P.add(G.box(.13, .018, .1, .004), STEEL, { p: [s * .32, .6, .1], r: [0, s * .35, 0], edge: .01 });
      c.P.add(G.box(.13, .1, .015, .004), 0x6a78a0, { p: [s * .32, .655, .045], r: [-.2, s * .35, 0], edge: .01 });
      arm(c.P, [[s * .3, .36, .08], [s * .54, .28, .14], [s * .4, .3, .3]], 0x6a3f8e, SKIN, .065, .085);
    }
    c.P.add(G.cyl(.065, .055, .11), WHITE, { p: [.16, .65, .12] }); c.P.add(G.torus(.035, .012), WHITE, { p: [.235, .65, .12] });
    c.P.add(G.ball(.11, .045, .08), BLACK, { p: [-.06, .62, .08] });
    [[-.46, .84, .22], [-.24, 1, -.2], [0, 1.1, 0], [.25, 1, .2], [.47, .84, -.22]].forEach(([x, y, tilt], i) => {
      c.P.add(G.tube([[x * .35, .58, -.12], [x * .55, y * .82, -.16], [x, y - .06, -.07]], .035, 16), LILAC);
      windowHead(c, x, y, -.04 + (i % 2) * .02, .23, '會議', tilt);
    });
    legs(c, .2, .2, 0x4a2a66, 0x5a2e22, .075, .11);
  },

  armor(c) {
    c.P.add(G.box(.46, .36, .34, .07), METAL, { p: [0, .45, 0] });
    c.P.add(G.box(.4, .34, .3, .06), 0xe4e0d4, { p: [0, .82, 0] });
    c.P.add(G.box(.4, .08, .32, .02), 0x4a68b8, { p: [0, 1.02, -.01] });
    c.P.add(G.box(.06, .05, .03, .01), RED, { p: [.15, 1.02, .16] });
    c.D.add(.31, .24, (g, W, Hh) => { g.fillStyle = '#8fe8d4'; g.fillRect(0, 0, W, Hh); face(g, W, Hh, { eyes: 'bored', mouth: 'flat', iris: '#143c34', blush: '' }); }, { p: [0, .82, .157] });
    c.P.add(G.box(.22, .1, .03, .01), 0xf6ecd0, { p: [0, .47, .18] });
    c.D.add(.2, .085, (g, W, Hh) => label(g, '舊版_v1', W / 2, Hh / 2, Hh * .68, '#2a2418', { max: W * .96 }), { p: [0, .47, .2], res: 460 });
    for (const s of [-1, 1]) { c.P.add(G.ball(.16, .15, .16), STEEL, { p: [s * .35, .6, 0] }); arm(c.P, [[s * .37, .56, .02], [s * .48, .42, .1], [s * .45, .29, .2]], STEEL, METAL, .075, .1); c.P.add(G.box(.14, .05, .2, .015), GOLD, { p: [s * .22, 1, -.1], r: [0, 0, s * -.3] }); }
    const shield = [[-.2, .2], [.2, .2], [.2, -.05], [0, -.28], [-.2, -.05]];
    c.P.add(G.slab(shield, .075), 0xaab4ca, { p: [-.43, .4, .31], r: [0, .12, .05] });
    c.D.add(.3, .17, (g, W, Hh) => { g.strokeStyle = '#c8101c'; g.lineWidth = 7; g.strokeRect(6, 6, W - 12, Hh - 12); label(g, '已淘汰', W / 2, Hh / 2, Hh * .55, '#c8101c', { max: W * .86 }); }, { p: [-.428, .4, .355], r: [0, .12, -.1], res: 420 });
    legs(c, .17, .29, STEEL, 0x667090, .085, .125);
  },
  client_armor(c) {
    c.P.add(G.box(.56, .74, .28, .07), 0x4a4658, { p: [0, .65, 0] });
    c.P.add(G.box(.44, .2, .05, .02), 0xd6f0b0, { p: [0, .87, .14] });
    c.D.add(.4, .16, (g, W, Hh) => label(g, '3000', W / 2, Hh / 2, Hh * .9, '#1d3a1a'), { p: [0, .87, .17] });
    c.D.add(.4, .16, (g, W, Hh) => face(g, W, Hh * 1.25, { eyes: 'angry', mouth: 'none', iris: '#c2122f', blush: '' }), { p: [0, .71, .145] });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
      const x = -.17 + k * .113, y = .57 - r * .095, col = k === 3 ? 0x8a8498 : r === 2 && k === 2 ? 0xff9a1f : 0xf4ead6;
      c.P.add(G.box(.085, .068, .06, .018), col, { p: [x, y, .145], edge: .01 });
      c.D.add(.06, .05, (g, W, Hh) => label(g, '789÷456×12=+'[r * 4 + k], W / 2, Hh / 2, Hh * .85, col === 0x8a8498 ? '#fff' : '#2a1a10'), { p: [x, y, .178] });
    }
    for (const s of [-1, 1]) { c.P.add(G.ball(.14, .12, .15), 0x4a4658, { p: [s * .37, .72, 0] }); c.P.add(G.torus(.115, .022), GOLD, { p: [s * .37, .73, 0], r: [H, 0, 0] }); arm(c.P, [[s * .38, .68, .02], [s * .5, .52, .1], [s * .48, .42, .2]], 0x3a3648, 0xcdb6a0, .065, .085); }
    for (const s of [-1, 1]) c.P.add(G.slab([[-.035, 0], [.035, 0], [.012, .44], [-.005, .44]], .03), METAL, { p: [-.5, .56, .24 + s * .018], r: [0, 0, s * .22] });
    c.P.add(G.ball(.03), GOLD, { p: [-.5, .57, .29] });
    for (const s of [-1, 1]) c.P.add(G.torus(.065, .022), RED, { p: [-.5 + s * .075, .43, .25] });
    legs(c, .17, .3, 0x3a3648, 0x2e2a3a, .075, .12);
    for (const P of [c.L, c.R]) { const s = P === c.L ? -1 : 1; P.add(G.torus(.09, .018), GOLD, { p: [s * .17, .13, .02], r: [H, 0, 0] }); }
  },
  rush_armor(c) {
    c.P.add(G.box(.76, .54, .36, .13), 0x8a2fc8, { p: [0, .52, 0] });
    for (const x of [-.27, .27]) c.P.add(G.box(.055, .5, .385, .015), 0x6a1fa0, { p: [x, .52, 0], edge: .008 });
    c.P.add(G.torus(.14, .032, PI), 0x4a3a5e, { p: [0, .78, 0] });
    for (const x of [-.09, .09]) c.P.add(G.cyl(.022, .022, .24), METAL, { p: [x - .16, .93, -.14] }); c.P.add(G.box(.3, .06, .07, .025), 0x4a3a5e, { p: [-.16, 1.06, -.14] });
    c.D.add(.46, .38, (g, W, Hh) => face(g, W, Hh, { eyes: 'evil', mouth: 'teeth', iris: '#ffc400', white: '#fff3a0', blush: '' }), { p: [0, .5, .187] });
    const stickers = [[-.23, .72, '✈', '#2f8fff', -.25], [.22, .72, '✈', '#ff4a5e', .3], [.27, .34, '✿', '#2fc878', -.15], [-.28, .33, '★', '#ffb000', .2]];
    for (const [x, y, ch, col, t] of stickers) c.D.add(.13, .11, (g, W, Hh) => { g.fillStyle = '#fffdf0'; g.fillRect(3, 3, W - 6, Hh - 6); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(3, 3, W - 6, Hh - 6); label(g, ch, W / 2, Hh / 2, Hh * .72, col); }, { p: [x, y, .19], r: [0, 0, t] });
    for (const s of [-1, 1]) arm(c.P, [[s * .38, .56, .02], [s * .55, .46, .1], [s * .5, .36, .22]], 0x6a1fa0, WHITE, .05, .085);
    c.hip = .27;
    [c.L, c.R].forEach((P, i) => { const s = i ? 1 : -1; P.add(G.box(.1, .13, .12, .025), STEEL, { p: [s * .23, .2, 0] }); P.add(G.cyl(.11, .11, .1, 22), BLACK, { p: [s * .23, .11, .02], r: [0, 0, H] }); P.add(G.cyl(.05, .05, .115), 0xffa01f, { p: [s * .23, .11, .02], r: [0, 0, H] }); });
  },
  upload_armor(c) {
    c.P.add(G.box(.58, .5, .38, .09), 0x3b4058, { p: [0, .6, 0] });
    c.P.add(G.box(.5, .13, .06, .02), 0x262a3e, { p: [0, .46, .19] });
    for (let i = 0; i < 5; i++) { const x = -.18 + i * .09; c.P.add(G.box(.065, .055, .04, .01), GOLD, { p: [x, .47, .225], edge: .008 }); c.P.add(G.tube([[x, .45, .22], [x * 1.1, .33, .26], [x * 1.5, .3, .12]], .017, 12), 0x1f9bff, { edge: .008 }); }
    c.D.add(.46, .3, (g, W, Hh) => { for (const s of [0, 1]) { const x = s ? W * .62 : W * .08; ['#ff4a4a', '#ffd21f', '#4aff8a'].forEach((col, i) => { g.fillStyle = col; g.fillRect(x + i * W * .1, Hh * .06, W * .08, Hh * .12); }); } g.translate(0, Hh * .14); face(g, W, Hh * .86, { eyes: 'evil', mouth: 'teeth', iris: '#ff2a2a', blush: '' }); }, { p: [0, .68, .197] });
    c.P.add(G.cyl(.05, .05, .035), 0x35d8ff, { p: [0, .83, .19], r: [H, 0, 0] });
    for (const s of [-1, 1]) {
      c.P.add(G.cone(.065, .34), 0x2a2e42, { p: [s * .2, 1.02, -.03], r: [0, 0, -s * .3] });
      for (const k of [0, 1]) c.P.add(G.torus(.04 - k * .014, .014), GOLD, { p: [s * (.22 + k * .028), 1.05 + k * .09, -.03], r: [H, s * -.3, 0], edge: .006 });
      c.P.add(G.ball(.15, .14, .15), 0x4a5070, { p: [s * .4, .66, 0] });
      c.P.add(G.tube([[s * .22, .78, -.18], [s * .5, .86, -.12], [s * .47, .62, 0]], .022, 14), GOLD);
      arm(c.P, [[s * .42, .62, .02], [s * .53, .45, .1], [s * .46, .32, .22]], 0x3b4058, STEEL, .085, .11);
    }
    legs(c, .19, .33, 0x3b4058, 0x2a2e42, .09, .13);
  },
  meeting_armor(c) {
    c.P.add(G.box(.6, .42, .52, .09), 0xd2c9bc, { p: [0, .62, -.02] });
    for (let i = 0; i < 5; i++) c.P.add(G.box(.025, .2, .025, .008), 0x5a5468, { p: [.305, .64, -.2 + i * .08], edge: .006 });
    c.P.add(G.box(.46, .08, .4, .03), 0x8a8498, { p: [0, .85, -.04] });
    c.P.add(G.cyl(.18, .2, .17, 28), 0x4a4658, { p: [-.04, .66, .27], r: [H, 0, 0] });
    c.P.add(G.torus(.17, .035), 0xff9a1f, { p: [-.04, .66, .36] });
    c.D.add(.27, .27, (g, W, Hh) => { oval(g, W / 2, Hh / 2, W * .47, Hh * .47, '#2a1808'); oval(g, W / 2, Hh / 2, W * .36, Hh * .36, '#ffb400'); oval(g, W / 2, Hh / 2, W * .13, Hh * .26, INK); oval(g, W * .36, Hh * .33, W * .08, Hh * .08, '#fff'); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, Hh * .1); g.lineTo(W, Hh * .34); g.stroke(); }, { p: [-.04, .66, .365] });
    c.D.add(.4, .15, (g, W, Hh) => { g.translate(0, -Hh * .85); face(g, W, Hh * 2, { eyes: 'bored', mouth: 'teeth', white: 'rgba(0,0,0,0)', iris: 'rgba(0,0,0,0)', blush: '' }); }, { p: [-.02, .47, .247] });
    c.P.add(G.tube([[.26, .84, .05], [.42, .68, .2], [.36, .45, .26], [.46, .36, .1]], .032, 24), 0xff8a1f);
    c.P.add(G.box(.09, .11, .07, .02), 0xff8a1f, { p: [.35, .45, .29] });
    for (const [x, y, rz] of [[.21, .88, -.75], [.27, .78, -1.2], [-.31, .87, .75]]) c.P.add(G.box(.03, .11, .02, .008), 0xfff07a, { p: [x, y, .36], r: [0, 0, rz], edge: .01 });
    c.hip = .3;
    [c.L, c.R].forEach((P, i) => {
      const s = i ? 1 : -1;
      P.add(G.box(.22, .27, .68, .12), 0x3a3648, { p: [s * .28, .19, 0] });
      for (let k = 0; k < 3; k++) { P.add(G.cyl(.085, .085, .05), STEEL, { p: [s * .405, .17, -.21 + k * .21], r: [0, 0, H] }); P.add(G.cyl(.035, .035, .07), 0xff9a1f, { p: [s * .41, .17, -.21 + k * .21], r: [0, 0, H] }); }
      for (let k = 0; k < 5; k++) P.add(G.box(.23, .025, .05, .008), 0x5a5468, { p: [s * .28, .325, -.26 + k * .13], edge: .006 });
    });
    c.P.add(G.box(.4, .14, .46, .04), 0x6a6478, { p: [0, .36, -.04] });
  },

  hydra(c) {
    c.P.add(G.box(.74, .4, .4, .08), PURPLE, { p: [0, .35, 0] });
    c.P.add(G.box(.3, .09, .36, .025), GOLD, { p: [-.2, .57, -.02] });
    c.D.add(.66, .34, (g, W, Hh) => {
      g.fillStyle = '#fff'; g.fillRect(W * .02, Hh * .02, W * .96, Hh * .2); g.fillStyle = '#d6c4ff'; g.fillRect(W * .02, Hh * .24, W * .2, Hh * .74);
      label(g, '← → ↑', W * .12, Hh * .13, Hh * .14, '#3a2066'); oval(g, W * .92, Hh * .12, Hh * .08, Hh * .08, '#ff4a5e', 2);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#ffd21f'; g.fillRect(W * .05, Hh * (.3 + i * .17), W * .07, Hh * .11); }
      g.translate(W * .2, Hh * .2); face(g, W * .8, Hh * .82, { eyes: 'evil', mouth: 'teeth', white: '#ffe14a', iris: '#ff5a00', blush: '' });
    }, { p: [0, .35, .205], res: 420 });
    ['.psd', '.ai', '.pdf'].forEach((t, i) => {
      const x = -.15 + i * .15, col = ['#2f8fff', '#ff9a1f', '#ff4a5e'][i];
      c.P.add(G.box(.12, .13, .05, .018), WHITE, { p: [x, .13, .25] });
      c.D.add(.11, .12, (g, W, Hh) => { g.fillStyle = col; g.fillRect(2, Hh * .5, W - 4, Hh * .44); label(g, t, W / 2, Hh * .72, Hh * .32, '#fff', { max: W * .9 }); }, { p: [x, .13, .28] });
    });
    for (const s of [-1, 1]) {
      c.P.add(G.tube([[s * .3, .3, .05], [s * .48, .22, .1], [s * .45, .08, .18]], .085, 14), 0x8a2fc8);
      c.P.add(G.ball(.12, .075, .13), 0x8a2fc8, { p: [s * .45, .07, .2] });
      for (let i = -1; i <= 1; i++) c.P.add(G.cone(.028, .085), WHITE, { p: [s * .45 + i * .065, .05, .32], r: [H, 0, 0], edge: .008 });
    }
    [[-.52, .75, 'final', .24], [-.3, .98, 'final2', .14], [0, 1.1, '最新版', 0], [.3, .98, '真的最終版', -.14], [.52, .75, '以這版為準', -.24]].forEach(([x, y, t, tilt], i) => {
      const pts = [[x * .28, .52, -.08], [x * .3, y * .72, -.2 + (i % 2) * .06], [x * .8, y * .8, -.12], [x, y - .07, -.06]];
      c.P.add(G.tube(pts, .052, 24), 0xb86bf0);
      const curve = new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a)));
      for (let k = 1; k < 5; k++) { const p = curve.getPoint(k / 5.4), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), curve.getTangent(k / 5.4)), e = new T.Euler().setFromQuaternion(q); c.P.add(G.torus(.054, .008), 0x6a1fa0, { p: p.toArray(), r: [e.x, e.y, e.z], edge: 0 }); }
      windowHead(c, x, y, .01 + (i % 2) * .03, .27, t, tilt);
    });
    c.hip = .14;
    [c.L, c.R].forEach((P, i) => { const s = i ? 1 : -1; P.add(G.ball(.14, .09, .17), 0x6a1fa0, { p: [s * .24, .08, -.08] }); });
  },
};

const cache = new Map();
function template(file) {
  if (!cache.has(file)) {
    const c = { P: new Part(.017), L: new Part(.017), R: new Part(.017), D: new Decals(1024), hip: .25, float: false };
    (BUILD[file] || BUILD.note)(c);
    cache.set(file, {
      body: c.P.geometry(), left: c.L.empty ? null : c.L.geometry([0, c.hip, 0]), right: c.R.empty ? null : c.R.geometry([0, c.hip, 0]),
      decals: c.D.empty ? null : c.D.build(), hip: c.hip, float: c.float,
    });
  }
  return cache.get(file);
}
export const MOB_FILES = Object.keys(BUILD);
let shared = null;
/** 一隻怪：root 放位置與大小，root > lean（俯視時往鏡頭仰）> body（轉向與步態） */
export function createMob(file) {
  const t = template(file);
  shared ||= toonMaterial();
  const mat = shared.clone();   // 每隻自己的材質：受傷閃紅、凍結變色
  const root = new T.Group(), lean = new T.Group(), body = new T.Group();
  root.add(lean); lean.add(body);
  body.add(new T.Mesh(t.body, mat));
  const limbs = [t.left, t.right].map(g => { if (!g) return null; const m = new T.Mesh(g, mat); m.position.y = t.hip; body.add(m); return m; });
  const mats = [mat];
  if (t.decals) {
    const decal = new T.MeshBasicMaterial({ map: t.decals.map, transparent: true, alphaTest: .35 });
    body.add(new T.Mesh(t.decals.geometry, decal)); mats.push(decal);
  }
  return { root, lean, body, limbs, mats, float: t.float };
}
