// 第一人稱手上的立體武器：獨立的前景場景疊在畫面上。位置用螢幕像素配置，避開準心與操作鈕。
import { createGun } from './guns.js?v=10';
import { tierLook } from './data.js?v=10';
const T = window.THREE;
const FOV = 34, DEPTH = 3.2;
// 每把槍在畫面上的相對大小
const SCALE = { stapler: 1, mouse: .95, shotgun: .95, ruler: .86, phone: .92, laser: 1.08 };

export function createViewmodel(glowTex) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 16 / 9, .1, 12);
  const key = new T.DirectionalLight(0xfff1d6, .45); key.position.set(-2, 4, 3);
  scene.add(new T.HemisphereLight(0xffffff, 0x9fcdb2, .36), new T.AmbientLight(0xffffff, .34), key);
  const holder = new T.Group(); scene.add(holder);
  const flashes = [0, 1].map(() => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffe5a1, transparent: true, depthTest: false, depthWrite: false }));
    scene.add(s); return s;
  });
  let id = '', tier = 0, layout = '', gun = null, kick = 0, flashT = 0, bob = 0, swap = 0, width = 1, height = 1, active = false, shot = 0;
  function resize(w, h) { width = w; height = h; camera.aspect = w / h; camera.updateProjectionMatrix(); layout = ''; }
  function setGun(next, nextTier = 0) {
    if (id === next && tier === nextTier) return;
    id = next; tier = nextTier; swap = 1; layout = '';
    const color = tierLook(tier)?.color || { mouse: 0x7fe3ff, phone: 0x9dffe6, laser: 0xff7ae6 }[id] || 0xffe5a1;
    for (const s of flashes) s.material.color.set(color);
  }
  /** 螢幕像素（左下原點）→ 前景場景座標 */
  function at(px, py, depth = DEPTH) {
    const halfH = Math.tan(FOV * Math.PI / 360) * depth;
    return new T.Vector3((px / width * 2 - 1) * halfH * camera.aspect, (py / height * 2 - 1) * halfH, -depth);
  }
  function frame() {
    const portrait = width <= 700 && height > width, small = height <= 520 || matchMedia('(pointer:coarse)').matches;
    // size：槍身（長度 1）大約佔的像素
    if (portrait) { const size = Math.min(width * .46, height * .24); return { size, x: width * .6, y: size * .62 }; }
    if (small) { const size = Math.min(height * .46, width * .24, 300); return { size, x: width - Math.max(250, size * 1.15), y: size * .46 }; }
    const size = Math.min(height * .42, width * .27, 400); return { size, x: width - size * .82, y: size * .42 };
  }
  function update(cam, mode, dt, now) {
    active = mode === 'fps' && !cam.dead && !cam.hideGun && !!id;
    scene.visible = active;
    if (!id) return;
    const f = frame(), unit = f.size / height * 2 * Math.tan(FOV * Math.PI / 360) * DEPTH * (SCALE[id] || 1);
    // 雙槍分在準心兩側
    const spread = id === 'mouse' ? Math.min(width * .2, f.size * 1.05) / f.size : .14;
    const nextLayout = `${id}/${spread.toFixed(2)}/${tier}`;
    if (layout !== nextLayout) {
      layout = nextLayout; if (gun) holder.remove(gun);
      gun = createGun(id, { hands: true, spread: id === 'mouse' ? +spread.toFixed(2) : .14, tier }); holder.add(gun);
    }
    kick = Math.max(0, kick - dt * 8); swap = Math.max(0, swap - dt * 5); flashT -= dt;
    if (cam.moving) bob += dt * 10;
    const swayX = Math.sin(bob * .5) * (cam.moving ? 4 : .6), swayY = Math.abs(Math.sin(bob)) * (cam.moving ? 6 : 1);
    const px = (id === 'mouse' ? width / 2 : f.x) + swayX, py = f.y - swayY - swap * f.size * .5;
    holder.position.copy(at(px, py)); holder.position.z += kick * unit * .12;
    holder.scale.setScalar(unit);
    if (id === 'mouse') holder.rotation.set(.16 + kick * .12, 0, 0);
    else holder.rotation.set(.12 + kick * .16 - swap * .5, .38, .04);
    holder.updateMatrixWorld(true);
    const muzzles = gun.userData.muzzles;
    flashes.forEach((s, i) => {
      s.visible = active && flashT > 0 && i === shot % muzzles.length;
      if (muzzles[i]) s.position.fromArray(muzzles[i]).applyMatrix4(holder.matrixWorld);
      // 雷射是連續射擊，槍口閃光一直亮著，要收小才看得到前面的怪
      s.scale.setScalar(unit * (.34 + kick * .24) * (id === 'laser' ? .6 : 1)); s.material.rotation = now * 28;
    });
  }
  return {
    resize, setGun, update,
    kick() { kick = Math.min(1, kick + .55); flashT = .06; shot++; },
    /** 目前這一發的槍口，換算到世界鏡頭前 1.2m 的平面（曳光彈起點） */
    muzzle(worldCamera) {
      const v = new T.Vector3(.4, -.4, .5);
      if (gun) {
        const list = gun.userData.muzzles;
        camera.updateMatrixWorld(true); holder.updateMatrixWorld(true);
        v.fromArray(list[shot % list.length]).applyMatrix4(holder.matrixWorld).project(camera); v.z = .5;
      }
      v.unproject(worldCamera);
      const ray = v.sub(worldCamera.position).normalize(), forward = new T.Vector3(); worldCamera.getWorldDirection(forward);
      return ray.multiplyScalar(1.2 / Math.max(.1, ray.dot(forward))).add(worldCamera.position);
    },
    render(renderer) { if (active) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); } },
  };
}
