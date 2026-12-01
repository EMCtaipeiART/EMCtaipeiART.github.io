// 第一人稱美術層：像素座標構圖；HUD 保留區與槍口座標共用同一份 transform。
const T = window.THREE;
const MUZZLES = {
  stapler: [[.14,.24]], mouse: [[.39,.22],[.61,.22]], shotgun: [[.17,.16]],
  ruler: [[.09,.14]], phone: [[.12,.22]], laser: [[.12,.15]],
};
export function createViewmodel(art, glowTex) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(0,1,1,0,.1,10);
  camera.position.z = 2;
  const gun = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({ transparent:true, opacity:0 }));
  scene.add(gun);
  const flashes = [0,1].map(() => {
    const s = new T.Sprite(new T.SpriteMaterial({ map:glowTex, color:0xffe5a1, transparent:true, blending:T.AdditiveBlending, depthTest:false, depthWrite:false }));
    s.position.z = .2; scene.add(s); return s;
  });
  let id = '', kick = 0, flashT = 0, bob = 0, swap = 0, width = 1, height = 1, active = false, shot = 0;
  let rect = { x:0,y:0,size:1 };
  function resize(w,h) { width=w; height=h; camera.right=w; camera.top=h; camera.updateProjectionMatrix(); }
  function setGun(next) {
    if (id === next) return;
    id = next; swap = 1;
    const color = { mouse:0x7fe3ff, phone:0x6ff0c0, laser:0xff4fd8 }[id] || 0xffe5a1;
    for (const s of flashes) s.material.color.set(color);
    gun.material = art.material('vm_' + id, 0xffffff, { unlit:true, transparent:true, depthTest:false, depthWrite:false });
  }
  function update(cam, mode, dt, now) {
    active = mode === 'fps' && !cam.dead && !cam.hideGun;
    scene.visible = active;
    kick = Math.max(0,kick - dt * 8); swap = Math.max(0,swap - dt * 5); flashT -= dt;
    if (cam.moving) bob += dt * 10;
    const portrait = width <= 700 && height > width, short = height <= 520;
    // 手臂貼齊下緣。桌機技能移到左下；手機保留右側操作，槍縮進控制鈕之間。
    let size, x;
    if (portrait) {
      size = Math.max(64, Math.min(width - 272, height * .26));
      x = id === 'mouse' ? (width - size) / 2 : width - 112 - size;
    } else if (short || matchMedia('(pointer:coarse)').matches) {
      size = Math.min(height * (id === 'mouse' ? .33 : .47), width * .25, 300);
      x = id === 'mouse' ? (width - size) / 2 : Math.max(180, width - 280 - size);
    } else {
      size = Math.min(height * (id === 'mouse' ? .42 : .47), width * .32, 440);
      x = id === 'mouse' ? (width - size) / 2 : width - size - 20;
    }
    const y = 0;
    const swayX = Math.sin(bob * .5) * (cam.moving ? 2 : .4), swayY = Math.abs(Math.sin(bob)) * (cam.moving ? 3 : .5);
    rect = { x:x+swayX, y:y-swayY-kick*size*.035-swap*size*.2, size };
    gun.position.set(rect.x+size/2,rect.y+size/2,0); gun.scale.set(size,size,1);
    const coords = MUZZLES[id] || MUZZLES.stapler;
    coords.forEach(([u,v],i) => {
      flashes[i].position.set(rect.x+u*size,rect.y+(1-v)*size,.2);
      flashes[i].scale.setScalar(size * (.12+kick*.09)); flashes[i].material.rotation = now * 28;
    });
    flashes.forEach((s,i) => { s.visible = active && gun.material.userData.loaded === true && flashT > 0 && i === shot % coords.length; });

  }
  return {
    resize, setGun, update,
    kick() { kick=Math.min(1,kick+.55); flashT=.06; shot++; },
    muzzle(worldCamera) {
      // 與實際繪製的像素槍口一致，投射到距鏡頭 1.2m 的平面。
      const coords = MUZZLES[id] || MUZZLES.stapler, [u,vv] = coords[shot % coords.length];
      const muzzle = { x:rect.x+u*rect.size, y:rect.y+(1-vv)*rect.size };
      const v = new T.Vector3(muzzle.x / width * 2 - 1, muzzle.y / height * 2 - 1, .5).unproject(worldCamera);
      const ray = v.sub(worldCamera.position).normalize(), forward = new T.Vector3(); worldCamera.getWorldDirection(forward);
      return ray.multiplyScalar(1.2 / Math.max(.1,ray.dot(forward))).add(worldCamera.position);
    },
    render(renderer) { if (active) { renderer.autoClear=false; renderer.clearDepth(); renderer.render(scene,camera); } },
  };
}
