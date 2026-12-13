// Static geometry shares the floor's material batches. Interactions are local to each player.
export function buildDistrict({ T, B, M, mat, kind, group, solid, pads, accent, perk, alternate }) {
  const H = Math.PI / 2;
  const box = (...args) => B.box(...args);
  const sphere = (key, x, y, z, scale) => B.add(key, new T.SphereGeometry(1, 10, 7), [x, y, z], [0, 0, 0], scale);
  const garage = kind === 'garage', server = kind === 'server', roof = kind === 'roof';
  if (roof) {
    M.grass = mat({ color: 0x76b35d, roughness: 1 });
    M.bloom = mat({ color: 0xffb3ce, roughness: .9 });
  }
  for (const sign of [-1, 1]) {
    if (garage || server) {
      box('wall', sign * 11.1, 2.6, -66, .2, 5.2, 160);
      box('trim', sign * 10.96, 1.9, -66, .1, .22, 160);
      box('trim', sign * 2.6, .016, -66, .08, .012, 160);
    }
    if (roof) {
      box('grass', sign * 7.5, .012, -66, 7, .02, 160);
      box('oak', sign * 10.8, .95, -66, .18, .13, 160);
      for (let z = 12; z > -146; z -= 4) box('oak', sign * 10.8, .48, z, .14, 1, .14);
    }
    if (kind === 'works') {
      for (const y of [1, 3, 5]) box('orange', sign * 10.6, y, -66, .14, .14, 160);
      for (let z = 12; z > -146; z -= 5) {
        box('alu', sign * 10.6, 2.6, z, .15, 5.2, .15);
        box('alu', sign * 10.6, 2.6, z - 2.5, .1, .1, 7, { rot: [.78, 0, 0] });
      }
    }
  }
  const rows = [-3, -21, -47, -59, -74, -93, -112, -126, -138];
  rows.forEach((z, i) => {
    for (const sign of [-1, 1]) {
      const x = sign * (server ? 6 : 7.8);
      if (garage) {
        box('white', x, .02, z + 2, 5.8, .015, .12);
        box('dark', x, .49, z, 4.6, .78, 2, { r: .16 });
        box(['blueBody', 'white', 'redBody'][i % 3], x, .82, z, 4.55, .54, 2.04, { r: .14 });
        box('plastic', x, 1.23, z, 2.6, .72, 1.86, { r: .2 });
        for (const s of [-1, 1]) {
          box('lamp', x - sign * 2.29, .8, z + s * .66, .06, .19, .46);
          for (const t of [-1, 1]) B.add('plastic', new T.CylinderGeometry(.38, .38, .25, 12), [x + t * 1.45, .38, z + s], [H, 0, 0]);
        }
        solid(x, z, 4.6, 2.2, 1.6);
      } else if (server) {
        box('plastic', x, 1.85, z, 2.2, 3.7, 4.2);
        box('trim', x, 3.55, z, 2.24, .08, 4.24);
        for (let j = 0; j < 9; j++) {
          box('navy', x, .32 + j * .35, z + 2.12, 2, .29, .06);
          box(j % 3 ? 'trim' : 'gold', x - .72, .32 + j * .35, z + 2.16, .24, .07, .04);
          box('trim', x - sign * 1.12, .32 + j * .35, z, .05, .04, 3.8);
        }
        solid(x, z, 2.2, 4.2, 3.7, true);
      } else if (roof) {
        box('oak', x, .35, z, 2.8, .7, 2.8);
        box('leaf', x, .75, z, 2.9, .3, 2.9);
        box('oak', x, 2, z, .44, 3.2, .44);
        for (const k of [-1, 0, 1]) sphere((i + sign) % 2 ? 'leaf' : 'bloom', x + k, 3.9 - Math.abs(k) * .75, z, [1.65, 1.45, 1.7]);
        solid(x, z, 2.8, 2.8, .95); solid(x, z, .5, .5, 4, true);
      } else {
        if ((z === -21 && sign > 0) || (z === -93 && sign < 0)) continue;
        for (let j = 0; j < 4; j++) box('oak', x, .17 + j * .33, z, 3.6, .28, 1.7);
        solid(x, z, 3.6, 1.7, 1.32);
        for (const dx of [-1, 1]) {
          B.add('orange', new T.CylinderGeometry(.07, .34, .85, 10), [x + dx, .425, z + 1.5]);
          B.add('white', new T.CylinderGeometry(.16, .2, .13, 10), [x + dx, .48, z + 1.5]);
        }
      }
    }
  });
  for (const [i, z] of [-2, -22, -53, -76, -94, -112, -132].entries()) {
    const x = i ? (i % 2 ? 1 : -1) * (alternate ? -1 : 1) * (kind === 'works' ? 1.2 : 2.7) : 0;
    const marker = new T.Group();
    const glow = new T.MeshBasicMaterial({ color: accent, toneMapped: false });
    function add(geo, dx, y, angle = 0) {
      const mesh = new T.Mesh(geo, glow);
      mesh.position.set(dx, y, 0); mesh.rotation.y = angle; marker.add(mesh); return mesh;
    }
    let progress;
    if (roof) {
      add(new T.TorusGeometry(1.35, .088, 8, 36), 0, 2.35);
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6;
        add(new T.SphereGeometry(.18, 8, 6), 1.42 * Math.cos(a), 2.35 + 1.42 * Math.sin(a));
      }
    } else if (server) {
      add(new T.TorusGeometry(1.45, .07, 6, 36), 0, .02).rotation.x = H;
      progress = add(new T.BoxGeometry(2.3, .08, .34), 0, .05); progress.scale.x = .01;
    } else {
      box('plastic', x, .04, z, 3, .06, 3);
      for (const s of [-1, 1]) for (const dz of [-.7, .3]) {
        add(new T.BoxGeometry(1.35, .045, .28), s * .53, .055, -s * .58).position.z = dz;
      }
      if (!garage) for (const s of [-1, 1]) box('orange', x + s * 1.5, .12, z, .14, .24, 3);
    }
    marker.position.set(x, .06, z); group.add(marker);
    pads.push({ x, z, marker, accent, perk, ready: 0, progress, hold: 0 });
  }
}
